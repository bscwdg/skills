#!/usr/bin/env python3
"""补齐 engine/fonts/ 下的 4 个字体文件。

index.html 的 8 条 @font-face 固定引用这 4 个文件名：

  VKSerif.ttf        中文宋体（片名、数字、主体字）
  NotoSansSC-VF.ttf  中文黑体（字幕、标签）
  VKLatin.ttf        西文衬线（数字、英文，含意大利体）
  VKMono.ttf         等宽（小标、打字机）

字体属第三方资源，不随仓库分发。本脚本按「系统字体复制 → 公开链接下载」的顺序补齐，
已经存在的文件默认保留（加 --force 覆盖）。任一文件可用即通过校验。
退出码：0 = 4 个字体都可用；1 = 仍有缺失；2 = 参数或目录错误。
"""

from __future__ import annotations

import argparse
import shutil
import sys
import urllib.request
from pathlib import Path

FONT_DIR = Path(__file__).resolve().parent / "fonts"

# 字体文件头（TTF / OTF / TTC / 旧 TrueType），用于拒绝 HTML 错误页或空文件
FONT_MAGIC = (b"\x00\x01\x00\x00", b"OTTO", b"ttcf", b"true", b"typ1")
MIN_BYTES = 20_000

# 每个目标：文件名、用途、可复制的系统字体路径（按平台顺序）、可下载的公开字体（OFL）
TARGETS = [
    {
        "name": "VKSerif.ttf",
        "label": "中文宋体",
        "system": [
            "C:/Windows/Fonts/STSONG.TTF",
            "C:/Windows/Fonts/simsun.ttc",
            "/System/Library/Fonts/Supplemental/Songti.ttc",
            "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc",
            "/usr/share/fonts/opentype/noto/NotoSerifCJKsc-Regular.otf",
            "/usr/share/fonts/truetype/noto/NotoSerifCJK-Regular.ttc",
        ],
        "urls": [
            "https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf",
            "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf",
        ],
    },
    {
        "name": "NotoSansSC-VF.ttf",
        "label": "中文黑体",
        "system": [
            "C:/Windows/Fonts/NotoSansSC-VF.ttf",
            "C:/Windows/Fonts/msyh.ttc",
            "C:/Windows/Fonts/msyhbd.ttc",
            "C:/Windows/Fonts/simhei.ttf",
            "/System/Library/Fonts/PingFang.ttc",
            "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
            "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc",
        ],
        "urls": [
            "https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf",
            "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf",
        ],
    },
    {
        "name": "VKLatin.ttf",
        "label": "西文衬线",
        "system": [
            "C:/Windows/Fonts/georgia.ttf",
            "/System/Library/Fonts/Supplemental/Georgia.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf",
        ],
        "urls": [
            "https://raw.githubusercontent.com/google/fonts/main/ofl/gelasio/Gelasio%5Bwght%5D.ttf",
            "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/gelasio/Gelasio%5Bwght%5D.ttf",
        ],
    },
    {
        "name": "VKMono.ttf",
        "label": "等宽",
        "system": [
            "C:/Windows/Fonts/consola.ttf",
            "/System/Library/Fonts/Menlo.ttc",
            "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
        ],
        "urls": [
            "https://raw.githubusercontent.com/google/fonts/main/ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf",
            "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf",
        ],
    },
]


def fmt_size(num: int) -> str:
    return f"{num / 1_000_000:.1f} MB"


def is_font_file(path: Path) -> bool:
    try:
        if path.stat().st_size < MIN_BYTES:
            return False
        with path.open("rb") as fh:
            return fh.read(4) in FONT_MAGIC
    except OSError:
        return False


def try_system_copy(target: Path, sources: list[str]) -> str | None:
    for src in sources:
        candidate = Path(src)
        if not candidate.is_file():
            continue
        tmp = target.with_suffix(target.suffix + ".part")
        try:
            shutil.copyfile(candidate, tmp)
            if not is_font_file(tmp):
                raise ValueError("不是有效的字体文件")
            tmp.replace(target)
            return src
        except (OSError, ValueError) as exc:
            tmp.unlink(missing_ok=True)
            print(f"      跳过 {src}：{exc}")
    return None


def try_download(target: Path, urls: list[str]) -> str | None:
    for url in urls:
        tmp = target.with_suffix(target.suffix + ".part")
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(request, timeout=90) as response:
                data = response.read()
            if len(data) < MIN_BYTES or data[:4] not in FONT_MAGIC:
                raise ValueError("返回内容不是有效的字体（可能是错误页）")
            tmp.write_bytes(data)
            tmp.replace(target)
            return url
        except Exception as exc:  # 网络错误逐条尝试下一个来源
            tmp.unlink(missing_ok=True)
            print(f"      跳过 {url}：{exc}")
    return None


def main() -> int:
    parser = argparse.ArgumentParser(
        description="补齐 vibe-knowledge-studio 引擎字体（字体不随仓库分发）。",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "示例：\n"
            "  python engine/get_fonts.py            # 缺哪个补哪个\n"
            "  python engine/get_fonts.py --check    # 只检查，不写文件\n"
            "  python engine/get_fonts.py --force    # 全部重新生成\n"
        ),
    )
    parser.add_argument("--dest", type=Path, default=FONT_DIR, help="字体目录，默认 engine/fonts")
    parser.add_argument("--check", action="store_true", help="只检查，不复制不下载")
    parser.add_argument("--force", action="store_true", help="已存在的字体也重新生成")
    parser.add_argument("--offline", action="store_true", help="不联网，只用系统字体")
    args = parser.parse_args()

    dest: Path = args.dest
    try:
        dest.mkdir(parents=True, exist_ok=True)
    except OSError as exc:
        print(f"错误：无法创建字体目录 {dest}：{exc}")
        return 2

    print(f"字体目录：{dest}")
    missing: list[str] = []
    for target_spec in TARGETS:
        name = target_spec["name"]
        target = dest / name
        label = target_spec["label"]
        if target.is_file() and is_font_file(target) and not args.force:
            print(f"  {name:<20} 已有    {fmt_size(target.stat().st_size)}")
            continue
        if args.check:
            print(f"  {name:<20} 缺失（{label}）")
            missing.append(name)
            continue

        print(f"  {name:<20} 生成中（{label}）")
        source = try_system_copy(target, target_spec["system"])
        if source:
            print(f"      来源：系统字体 {source}")
        elif not args.offline:
            source = try_download(target, target_spec["urls"])
            if source:
                print(f"      来源：下载 {source}")
        if source is None:
            print(f"      失败：找不到可用的系统字体，也未能下载")
            missing.append(name)
        else:
            print(f"      完成：{fmt_size(target.stat().st_size)}")

    if missing:
        print(f"\n仍缺 {len(missing)} 个字体：{', '.join(missing)}")
        print("处理：装好系统字体后重跑本脚本；或参考 references/06-engine.md 的字体表用其他替代字体。")
        return 1

    print("\n4 个字体都可用。提示：本目录是第三方字体，不要提交到仓库（.gitignore 已忽略 *.ttf）。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
