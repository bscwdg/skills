# 引擎：一张 1920×1080 的 Canvas，一个 `seek(t)`

**每一帧只由时间 t 决定**：没有时间线对象、没有补间库、没有跨帧状态。
这是"能只渲一段、只截几帧、乱序截、并行渲"的前提，也是"同帧重渲必须一致"的前提。

```
engine/
  vk.js        核心：时间/数学/颜色、Frame（画线画字画光）、三套底、出帧（辉光+颗粒+暗角）
  vk-kit.js    每条片都用的件：字幕、片名卡、章标、仪表、数轴、骰子、点阵成字
  index.html   页面模板（new_film.py 会拷进工程）
  render.py    逐帧截图 → ffmpeg；也负责静帧、拼图、转场图、事件表、预览、确定性自检
  audio.py     按事件表合成音效；可选人声轨；可选极淡底噪
  new_film.py  建工程
  get_fonts.py 字体缺了就下
  fonts/
```

工程目录里只有 `index.html` + `film.js`。引擎由 `render.py` 内置的小服务器挂到 `/engine/` 下，
所以不用把 20MB 字体拷进每个工程，也不会踩 `file://` 的跨目录限制。

## API

```js
VK.film({
  dur, theme: 'night'|'flat'|'white',
  bloom: 0.55, grain: 0.045,          // 可选：辉光强度 / 颗粒强度
  meta: { title, drone: 0, noise: [[a,b,k]], silence: [[a,b]] },
  draw(fr, t) { ... }
});
```

`fr` 的常用方法：

| 方法 | 作用 |
|---|---|
| `fr.g({a, at, rot, s, add, blend, blur, clip}, fn)` | 包一层变换/透明度/混合/模糊画一组东西 |
| `fr.layer({a, s, cx, cy, blur}, fn)` | 先画到临时画布再整体合成：整组一起淡入、一起缩放 |
| `fr.line / rect / circle / ellipse / arc / poly(pts,{k})` | 基本形；`poly` 的 `k` 让线"长出来" |
| `fr.text / layout / chars` | 文字；`chars` 可以逐字给颜色/透明度 |
| `fr.glow / spark / comet / flash` | 光；`spark`＝小白核 + 大色晕，参考片就这么画 |
| `fr.sfx(t, name, {dur})` | 登记一个音效事件（只在 `--events` 时收集） |
| `fr.look` | 本帧可改的出帧参数：`bloom`、`grain`、`undergo`、`post` |

`render.py --still <t> --nosubs` 会把 `window.NOSUBS` 打开，字幕层不画——出封面/海报用。

`VK` 导出：`W,H,clamp,lerp,seg,smooth,ss,E,fade,hash,rng,noise1,rgba,mix,film,scene,BG,FONTS,fontOf,vignette`。

**两个最常用的时间函数**：

```js
const k = ss(t, a, b);          // 平滑地 0→1（进场）
const k = fade(t, a, b, .6, .6) // a 起点亮起，b 前 .6 秒暗下（停留包络）
seg(t, a, b)                    // 线性进度 0..1（进度条、扫描）
```

## 出帧

`draw` 画的是**内容层**（透明背景）。`vk.js` 出帧时：

1. 先画底（渐变 + 星点/插画 + 暗角）；
2. 叠内容层；
3. 内容层缩小到 1/4 → 模糊两档 → `lighter` 叠回两次（这就是辉光）；
4. 一层极淡的胶片颗粒（`overlay` 混合，按帧号取随机）；
5. 全幅后期（`look.post`）：闪白、噪点、泛黄。

**辉光不要开满**：夜空题材 `0.5–0.7`；有大块亮面（纸、白墙、雪）时降到 `0.2–0.3`，否则整片发白糊掉。
这是实测最容易翻车的一项。

## 性能

- 单路 1080p PNG 截图约 **3–6 帧/秒**；3 分钟片子单路 15–20 分钟。
- `--jobs 4` 约快 3 倍（分 4 段并行再无损拼）。
- 所以顺序永远是：**先 `--sheet` 看拼图 → 再 `--clip` 渲一段 → 最后才渲全片**。
- 会拖慢的写法：全幅 `blur`、每帧重建 `Path2D`、`shadowBlur` 大面积使用。`fr.layer` 每次要清一张 1920×1080 临时画布，能不用就不用。

## 写法约定

```js
/* 一个场景一个函数，自己管自己的进场和退场 */
function s3(fr, t, lt) {
  const a = ss(lt, 0, .8) * (1 - ss(lt, 13.8, 14.3));   // 自己淡入淡出
  if (a <= 0) return;
  ...
}
```

- **场景之间不许空档**：前一场的 fade-out 结束时间要 ≥ 后一场的起点（差 0.3–0.6 秒是好的交叠）。
- 常驻元素（章标、尺子、字幕）在最外层 `draw` 里**最后画**。
- 长片按章拆文件：`ch1.js` 之类挂到 `window.CH`，`film.js` 调用；`index.html` 里加 `<script>`。
- 随机一律 `hash(i)` / `rng(seed)`，**禁止 `Math.random()`**（`--det` 会抓）。

## 字体

`index.html` 里 8 条 `@font-face` 指向 `engine/fonts/`：

| 家族 | 用途 | 缺字体时 |
|---|---|---|
| `VK Serif` | 中文宋体（片名、数字、主体字） | `python engine/get_fonts.py`，或用系统 `STSONG.TTF` / `simsun.ttc` |
| `VK Sans` | 中文黑体（字幕、标签） | Noto Sans SC |
| `VK Latin` | 西文衬线（数字、英文副题，含意大利体） | Cormorant Garamond / Georgia |
| `VK Lora` | 英文字幕的意大利体 | Lora Italic |
| `VK Mono` / `VK Type` | 等宽小标 / 打字机 | JetBrains Mono / Courier Prime |

Windows 上直接拿系统字体也能跑（我们就是这么做的），只损失字重层次：宋体只有一档，用字号和字距做层次。

## 坑（按踩到频率排序）

1. **字体没加载完就截图** → 前几帧是默认字体。必须等 `document.fonts.ready`（`vk.js` 已处理）。
2. **以 0 为原点缩放**：`fr.g({s:1.8})` 会把坐标一起放大 1.8 倍，物体会飞出画面。要绕某点缩放用 `fr.layer({s, cx, cy})`。
3. **字幕被图形压住**：纵向 80% 以下不许有主体，宁可缩主体。
4. **同一个 glow 每帧叠加**：一个循环里对同一点调 `glow` 六次，辉光会爆。每帧每点只调一次。
5. **淡出后没有 `return`**：`a<=0` 时还继续画，会在别的场景里留残影。
6. **`--det` 报 not deterministic**：多半是用了 `Math.random()`、`Date`、或者读了一个跨帧变量。
7. **Windows 路径**：`render.py` 用内置 http server（不走 `file://`），所以字体能加载；但工程目录不要放在含 `#`/`%` 的路径里。
8. **ffmpeg 没有 libx264**：脚本会回退 `libopenh264`（码率模式），画质会掉一点。
