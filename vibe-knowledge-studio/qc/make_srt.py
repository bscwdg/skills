# -*- coding: utf-8 -*-
"""从 film.js 的 SUBS 生成字幕文件（不要手写 SRT）。

  python qc/make_srt.py <工程目录>            # → subs/subtitle_cn.srt + subtitle_bilingual.srt
  python qc/make_srt.py <工程目录> --only-cn

规则（见 references/08-publish.md）：
  UTF-8 无 BOM、LF 换行、序号连续、时间码 HH:MM:SS,mmm、中文 ≤20 字、英文不加星号。
"""
import re, sys
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass
from pathlib import Path

SUBS_RE = re.compile(
    r"\{\s*a:\s*(\d+(?:\.\d+)?)\s*,\s*b:\s*(\d+(?:\.\d+)?)\s*,\s*zh:\s*'((?:[^'\\]|\\.)*)'"
    r"(?:\s*,\s*en:\s*'((?:[^'\\]|\\.)*)')?\s*\}",
    re.S)
MARK_RE = re.compile(r"\{!?([^}]*)\}")


def ts(sec):
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def clean(s):
    s = s.replace("\\'", "'").replace("\\n", " ")
    return MARK_RE.sub(r"\1", s).strip()


def main():
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    proj = Path(a[0]).resolve()
    src = (proj / "film.js").read_text(encoding="utf-8")
    body = src[src.index("const SUBS"):src.index("];", src.index("const SUBS"))]
    rows = [m for m in SUBS_RE.finditer(body)]
    if not rows:
        sys.exit("没解析到 SUBS：确认格式是 { a: 0.9, b: 4.6, zh: '…', en: '…' }")

    subs = []
    for m in rows:
        a0, b0, zh = float(m.group(1)), float(m.group(2)), clean(m.group(3))
        en = clean(m.group(4)) if m.group(4) else ""
        subs.append((a0, b0, zh, en))

    # 结构硬规则：时间单调、无重叠
    prev_b = -1
    for a0, b0, zh, _ in subs:
        if a0 <= prev_b - 0.02:
            sys.exit(f"时间重叠：{a0}s 早于上一句结束 {prev_b}s")
        if b0 <= a0:
            sys.exit(f"时间非法：{a0}-{b0}")
        prev_b = b0

    out = proj / "subs"
    out.mkdir(exist_ok=True)

    def write(path, lines):
        buf = []
        for i, (a0, b0, txt) in enumerate(lines, 1):
            buf.append(f"{i}\n{ts(a0)} --> {ts(b0)}\n{txt}\n")
        path.write_text("\n".join(buf), encoding="utf-8", newline="\n")
        return len(lines)

    cn = write(out / "subtitle_cn.srt", [(a0, b0, zh) for a0, b0, zh, _ in subs])
    if "--only-cn" not in a:
        bi = write(out / "subtitle_bilingual.srt",
                   [(a0, b0, zh + ("\n" + en if en else "")) for a0, b0, zh, en in subs])
        print(f"{out / 'subtitle_cn.srt'}  {cn} 条\n{out / 'subtitle_bilingual.srt'}  {bi} 条")
    else:
        print(f"{out / 'subtitle_cn.srt'}  {cn} 条")

    # 交付前四项校验
    long_zh = [(i, len(z)) for i, (_, _, z, _) in enumerate(subs, 1) if len(z) > 28]
    long_en = [(i, len(e)) for i, (_, _, _, e) in enumerate(subs, 1) if e and len(e) > 70]
    if long_zh:
        print("[!] 中文超过 28 字（C 上限；B/W 是 20）：", long_zh)
    if long_en:
        print("[!] 英文超过 70 字符（手机一行放不下）：", long_en)


if __name__ == "__main__":
    main()
