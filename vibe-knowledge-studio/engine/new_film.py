# -*- coding: utf-8 -*-
"""建一个新片工程：一份能跑起来的 film.js 骨架，一行画面都没有。

  python engine/new_film.py <工程目录> --world C|B|W [--force]

C 夜曲（抽象概念、看不见的机制）· B 寓言（心理和行为机制）· W 白板（教学/流程）。
怎么选见 references/03-visual-system.md。

工程目录里只放 index.html + film.js；引擎（vk.js / vk-kit.js / fonts/）留在本 skill 目录，
由 render.py 内置的小服务器挂到 /engine/ 下，不用往每个工程拷 40MB 字体。
"""
import shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORLD = {
    "C": ("C 夜曲", "night", "night", "night", "章节标 K.chapterMark、片名卡 K.titleNight；字幕带一行英文（en）"),
    "B": ("B 寓言", "flat", "flat", "flat", "仪表 K.gauge、片名卡 K.titleGilt；场景自己画进 fr.look.under"),
    "W": ("W 白板", "white", "flat", "gilt", "页标（自己画）；字幕用深色条；笔迹用 poly 的 k 参数"),
}
SKELETON = """/* ★ 片名 · {name}
 * 这是骨架，一行画面都没有。每一镜照 storyboard.md 现写——文案不同，屏上的东西就不同。
 * 每个场景的函数头上先写一行：这是什么（日常的词）/ 它在干什么（一个动词）/ 观众明白了什么。
 * 事实和出处、哪些是示意，写在这段注释里。
 * 这套外观的常驻元素：{standing}。规格见 references/03-visual-system.md。
 */
(function () {{
'use strict';
const {{ W, H, clamp, lerp, seg, smooth, ss, E, fade, hash, rng, rgba, mix }} = VK;
const K = VKit, P = K.PAL.{pal};

const T = {{ end: 150 }};                                  // 关键时刻集中写在这里，挪动时只改一处
const SUBS = [                                            // 一句字幕一行，和分镜表对着写；{{词}} 金色，{{!词}} 红色
  // {{ a: 0.9, b: 4.4, zh: '……'{en} }},
];

/* 一个场景一个函数，自己管自己的进场和退场（乘一个透明度）。 */
function scene1(fr, t) {{
}}

VK.film({{
  dur: T.end, theme: '{theme}', meta: {{ title: '', drone: 0 }},   // drone 0 = 不做 BGM
  draw(fr, t) {{
    scene1(fr, t);
    // K.chapterMark(fr, t, MARKS, T.end);
    K.subs(fr, t, SUBS, '{subs}');                         // 字幕永远最后画，压在一切之上
  }},
}});
}})();
"""

if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) < 1 or a[0].startswith("-"):
        sys.exit(__doc__)
    proj = Path(a[0]).resolve()
    world = (a[a.index("--world") + 1] if "--world" in a else "C").upper()
    if world not in WORLD:
        sys.exit("--world 只能是 C / B / W")
    proj.mkdir(parents=True, exist_ok=True)
    film = proj / "film.js"
    if film.exists() and "--force" not in a:
        sys.exit(f"{film} 已经存在。要覆盖加 --force")
    name, theme, subs, pal, standing = WORLD[world]
    shutil.copy(ROOT / "engine/index.html", proj / "index.html")
    film.write_text(
        SKELETON.format(name=name, theme=theme, subs=subs, pal=pal, standing=standing,
                        en=", en: '……'" if world == "C" else ""),
        encoding="utf-8", newline="\n")
    render = ROOT / "engine/render.py"
    print(f"建好了：{proj}（{name}）\n"
          f"  预览  python \"{render}\" \"{proj}\" --serve\n"
          f"  拼图  python \"{render}\" \"{proj}\" --sheet 16\n"
          f"  一帧  python \"{render}\" \"{proj}\" --still 8.2\n"
          f"  全片  python \"{render}\" \"{proj}\" --jobs 4\n"
          f"  声音  python {ROOT / 'engine/audio.py'} \"{proj}\"")
