# -*- coding: utf-8 -*-
"""出封面三画幅（版式常量按画幅写死，不许用比例缩放推导）。

  python qc/cover.py <底图.png> <输出目录> --title "一万个笨工人" --sub "为什么人工智能要买显卡" \
         --tag "VIBE 知识大赏" [--kicker "英伟达 · 1993–2024"]

输出：cover_3x4.png (1080×1440) / cover_16x9.png (1920×1080) / cover_1x1.png (1080×1080)
底图用 `render.py --still <t>` 出的一帧（1920×1080），不要手 P。
"""
import argparse, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ENGINE = Path(__file__).resolve().parent.parent / "engine" / "fonts"
CJK = ENGINE / "VKSerif.ttf"
SANS = ENGINE / "NotoSansSC-VF.ttf"

# 每个画幅一套常量：(画幅, 片名字号, 行距, 副题字号, 边距, 断行)
LAYOUTS = {
    "3x4": dict(size=(1080, 1440), title=104, lead=112, sub=34, margin=80, lines=2),
    "16x9": dict(size=(1920, 1080), title=118, lead=126, sub=38, margin=96, lines=1),
    "1x1": dict(size=(1080, 1080), title=96, lead=104, sub=32, margin=84, lines=2),
}


def load(path, size, dy=0.0):
    """cover 裁切；dy 是纵向偏移比例（不同画幅取不同的一块，别做镜像——底图里有字）"""
    im = Image.open(path).convert("RGB")
    w, h = im.size
    tw, th = size
    s = max(tw / w, th / h)
    im = im.resize((int(w * s) + 1, int(h * s) + 1), Image.LANCZOS)
    x0 = (im.width - tw) // 2
    y0 = int((im.height - th) / 2 * (1 + dy))
    y0 = max(0, min(im.height - th, y0))
    return im.crop((x0, y0, x0 + tw, y0 + th))


def font(path, size):
    try:
        return ImageFont.truetype(str(path), size)
    except Exception:
        return ImageFont.load_default()


def draw_spaced(d, xy, text, f, fill, tracking=0.0, anchor="la"):
    """PIL 没有字距，逐字画出来。"""
    x, y = xy
    if tracking == 0:
        d.text((x, y), text, font=f, fill=fill, anchor=anchor)
        return
    # 先量总宽，再逐字排
    widths = [d.textlength(ch, font=f) for ch in text]
    total = sum(widths) + tracking * (len(text) - 1)
    if anchor[0] == "m":
        x -= total / 2
    for ch, w in zip(text, widths):
        d.text((x, y), ch, font=f, fill=fill)
        x += w + tracking


def wrap(text, n):
    out, line = [], ""
    for ch in text:
        line += ch
        if len(line) >= n:
            out.append(line); line = ""
    if line:
        out.append(line)
    return out


def build(frame_png, outdir, title, sub, tag, kicker, key, seed_shift=False):
    L = LAYOUTS[key]
    W, H = L["size"]
    bg = load(frame_png, (W, H), dy=(0.0 if not seed_shift else -0.10))
    d = ImageDraw.Draw(bg, "RGBA")

    m = L["margin"]
    tf = font(CJK, L["title"])
    sf = font(SANS, L["sub"])
    kf = font(SANS, 26)
    gf = font(SANS, 22)

    # 顶部小标：垫一块暗底，压住底图里原有的角落元素
    tw_ = sum(d.textlength(ch, font=kf) for ch in tag) + 6 * (len(tag) - 1)
    d.rounded_rectangle([m - 16, m - 14, m + tw_ + 18, m + 42], radius=4, fill=(4, 6, 12, 225))
    draw_spaced(d, (m, m), tag, kf, (200, 214, 226, 210), tracking=6)
    d.line([(m, m + 46), (m + 64, m + 46)], fill=(200, 214, 226, 110))

    # 片名：按画幅断行（语义断，不拆词）
    body = title
    if L["lines"] == 1:
        rows = [body]
    else:
        if len(body) <= L["lines"]:
            rows = [body]
        else:
            cut = (len(body) + 1) // 2
            rows = [body[:cut], body[cut:]]
    base_y = H - m - L["sub"] * 2 - 30 - L["lead"] * len(rows)

    # 压暗：文字区一条实底的暗带 + 其上方的渐变过渡（保证任何底图上字都读得出来）
    band = base_y - (78 if kicker else 56)
    for i in range(H):
        if i >= band:
            a = 236
        else:
            k = max(0.0, (i / max(1, band) - 0.42) / 0.58) ** 1.5
            a = int(200 * k)
        d.line([(0, i), (W, i)], fill=(4, 6, 12, a))

    if kicker:
        draw_spaced(d, (m, base_y - 52), kicker, gf, (248, 216, 147, 210), tracking=3)
        base_y -= 22
    for i, r in enumerate(rows):
        draw_spaced(d, (m, base_y + i * L["lead"]), r, tf, (248, 249, 248, 255), tracking=-2)
    d.line([(m, base_y + len(rows) * L["lead"] + 8), (m + 96, base_y + len(rows) * L["lead"] + 8)],
           fill=(248, 216, 147, 170))
    draw_spaced(d, (m, base_y + len(rows) * L["lead"] + 26), sub, sf, (210, 216, 222, 225), tracking=2)

    path = Path(outdir) / f"cover_{key}.png"
    bg.save(path, "PNG")
    return path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frame")
    ap.add_argument("outdir")
    ap.add_argument("--title", required=True)
    ap.add_argument("--sub", default="")
    ap.add_argument("--tag", default="VIBE 知识大赏")
    ap.add_argument("--kicker", default="")
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    Path(a.outdir).mkdir(parents=True, exist_ok=True)
    keys = [a.only] if a.only else ["3x4", "16x9", "1x1"]
    for i, k in enumerate(keys):
        print(build(a.frame, a.outdir, a.title, a.sub, a.tag, a.kicker, k, seed_shift=(i > 0)))


if __name__ == "__main__":
    main()
