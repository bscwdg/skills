/* 《一万个笨工人》 · 为什么人工智能要买显卡
 * 世界：C 夜曲（night）。一条世界线：一块 GPU 卡 → 像素 → 工人 → 矩阵 → 芯片 → 卡阵 → 同一张餐巾纸。
 * 一把尺子：右上「同时算的单位」——全片都在量同一件事：此刻有多少个单元在同时干活。
 * 颜色各一个意思：绿 = 并行硬件；金 = 数字与结论；冰蓝 = 数据/正常；玫红 = 差距与错。
 * 声音：只有事件音（fr.sfx），没有垫乐。drone 0。
 */
(function () {
'use strict';
const { W, H, clamp, lerp, seg, smooth, ss, E, fade, hash, rng, rgba, mix } = VK;
const K = VKit, P = K.PAL.night;
const NV = '#76B900', NVHI = '#B4F03C';

/* ---------------- 字幕 ---------------- */
const SUBS = [
  { a: 0.9,  b: 4.6,  zh: '你买到的是一块{显卡}。', en: 'What you bought is a graphics card.' },
  { a: 5.2,  b: 8.6,  zh: '它却在算一件，当初没人打算让它算的事。', en: 'Yet it now computes something nobody meant it for.' },
  { a: 9.2,  b: 13.6, zh: '1993 年，三个人在圣何塞的一家餐厅里。', en: 'In 1993, three men sat in a diner in San Jose.' },
  { a: 14.4, b: 18.8, zh: '他们要做的，是让屏幕上的光，亮得快一点。', en: 'Their goal: make the light on screen come up faster.' },
  { a: 19.2, b: 23.4, zh: '公司叫 {NVIDIA}，那年它还没有产品。', en: 'The company was NVIDIA. It had no product yet.' },

  { a: 25.2, b: 29.2, zh: '1999 年，第一块{GPU}卖了出去。', en: 'In 1999, the first GPU went on sale.' },
  { a: 29.8, b: 33.8, zh: '一块 1080p 的画面，是 {207 万}个像素。', en: 'One 1080p frame is 2.07 million pixels.' },
  { a: 34.4, b: 38.6, zh: '一个一个画太慢；{一起画}，就快了。', en: 'One by one is slow. All at once is fast.' },

  { a: 39.4, b: 43.6, zh: '一颗 CPU，像一个聪明的博士：什么都会，{一次只做一件}。', en: 'A CPU is a brilliant PhD: it can do anything, one thing at a time.' },
  { a: 44.2, b: 48.6, zh: 'GPU 是一万个笨工人：只会乘加，但{一起做}。', en: 'A GPU is ten thousand fools: only multiply-add, but all at once.' },
  { a: 49.2, b: 53.4, zh: '图形计算的秘密就一句话：{同一句指令}，对一整片像素说一遍。', en: 'Graphics has one trick: one instruction, said to a whole sheet of pixels.' },

  { a: 55.2, b: 59.6, zh: '神经网络的一层，是一次{矩阵乘法}。', en: 'One layer of a neural network is one matrix multiply.' },
  { a: 60.2, b: 64.4, zh: '同一句乘加，对着一整片数字，说一遍。', en: 'The same multiply-add, said to a sheet of numbers.' },
  { a: 65.0, b: 68.8, zh: '这活儿，{显卡已经干了二十年}。', en: 'The graphics card had been doing exactly this for twenty years.' },

  { a: 70.2, b: 74.4, zh: '2006 年，NVIDIA 把这些工人的{说明书}公开了。', en: 'In 2006, NVIDIA published the manual for those workers: CUDA.' },
  { a: 75.0, b: 79.2, zh: '十年里，几乎没人来用。', en: 'For ten years, almost nobody came.' },

  { a: 81.6, b: 86.0, zh: '2012 年，两个学生用{两块游戏显卡}去认一百万张图。', en: 'In 2012, two students used two gaming cards to recognize a million images.' },
  { a: 86.6, b: 90.8, zh: '错误率从 {26%} 掉到 {15.3%}。', en: 'Error fell from 26% to 15.3%.' },
  { a: 91.4, b: 95.4, zh: '全行业那天才明白：这活儿该用显卡干。', en: 'That day the industry learned which chip this work belonged to.' },

  { a: 97.6, b: 101.8, zh: '2024 年 6 月，它成了全球市值最高的公司。', en: 'In June 2024, it became the most valuable company on earth.' },
  { a: 102.6, b: 106.8, zh: '数据中心里的 AI 芯片，{八成}是它的。', en: 'Eighty percent of AI chips in data centers are its.' },
  { a: 107.8, b: 112.2, zh: '一张 H100：{16,896} 个核，旁边贴着内存。', en: 'One H100: 16,896 cores, with memory right beside them.' },
  { a: 113.2, b: 117.8, zh: '但真正的瓶颈，已经不是算，是{把几万张卡连起来}。', en: 'The bottleneck is no longer compute. It is wiring tens of thousands of cards together.' },
  { a: 118.6, b: 122.8, zh: '算力的形状，从来不是一颗芯片，是一张{网}。', en: 'The shape of compute was never a chip. It is a net.' },

  { a: 125.4, b: 129.6, zh: '三十年后，那张餐巾纸上画的还是同一件事。', en: 'Thirty years on, the napkin still draws the same thing.' },
  { a: 130.2, b: 134.4, zh: '不是一个更快的芯片。', en: 'Not a faster chip.' },
  { a: 135.0, b: 139.6, zh: '是一万个笨工人，{同时}做同一件事。', en: 'Ten thousand fools, doing the same thing at the same time.' },
];

/* ---------------- 尺子：同时算的单位 ---------------- */
const RULER = [
  [0, 1], [24.4, 1], [25.4, 2073600], [38.8, 2073600], [39.8, 1], [44.0, 1], [45.4, 10000],
  [54.6, 10000], [55.6, 1048576], [69.8, 1048576], [70.8, 10000], [80.8, 10000],
  [81.8, 1024], [96.4, 1024], [97.4, 16896], [123.0, 16896], [124.8, 0],
];
function rulerValue(t) {
  let v = 0;
  for (let i = 0; i < RULER.length - 1; i++) {
    const [t0, v0] = RULER[i], [t1, v1] = RULER[i + 1];
    if (t >= t1) { v = v1; continue; }
    if (t >= t0) return Math.exp(lerp(Math.log(v0 + 1), Math.log(v1 + 1), E.out3(seg(t, t0, Math.min(t1, t0 + 1.6))))) - 1;
  }
  return v;
}
function fmt(n) { n = Math.round(n); return n >= 10000 ? n.toLocaleString('en-US') : String(n); }
function ruler(fr, t) {
  const a = ss(t, 21.0, 23.0) * (1 - ss(t, 123.0, 125.0));
  if (a <= 0) return;
  const v = rulerValue(t), x = 1812, y = 62;
  fr.text('同时算的单位', x, y, { font: 'mono', size: 13, track: 4, color: '#5E6B77', align: 'r', a: a * .85 });
  fr.text(fmt(v), x, y + 44, { font: 'latinm', size: 44, track: 2, color: P.gold, align: 'r', a, glow: 16, glowA: .32 });
  const wbar = 236, q = clamp(Math.log10(v + 1) / 7.4, 0, 1);
  fr.line(x - wbar, y + 84, x, y + 84, { w: 1, color: '#5E6B77', a: a * .35, cap: 'butt' });
  fr.line(x - wbar, y + 84, x - wbar + wbar * q, y + 84, { w: 2.6, color: q > .76 ? NV : P.gold, a: a * .9, cap: 'butt', glow: 9 });
}

/* ---------------- 小工具 ---------------- */
function countTo(fr, t, a, b, from, to, x, y, o) {
  const k = E.out3(seg(t, a, b)), v = Math.round(lerp(from, to, k));
  const a0 = ss(t, a, a + .3) * (o.a == null ? 1 : o.a);
  fr.text(o.fmt ? o.fmt(v) : String(v), x, y, Object.assign({}, o.text || {}, { a: a0 }));
  return v;
}
/* 一张 16:9 的屏幕 */
function screen(fr, cx, cy, w, h, o) {
  const a = o.a == null ? 1 : o.a;
  if (a > 0) fr.g({ a }, () => {
    fr.rect(cx - w / 2, cy - h / 2, w, h, { fill: '#04070B', r: 5 });
    fr.rect(cx - w / 2, cy - h / 2, w, h, { color: '#1C2A38', w: 1.2, r: 5, a: .8 });
  });
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}
/* 显卡：PCB + 两个风扇 + 金手指 + 发光芯片 */
function card(fr, cx, cy, w, o) {
  const a = o.a == null ? 1 : o.a, s = w / 1100, h = 300 * s; if (a <= 0) return;
  fr.g({ a }, () => {
    fr.rect(cx - w / 2, cy - h / 2, w, h, { fill: '#0D1115', r: 10 * s });
    fr.rect(cx - w / 2, cy - h / 2, w, h, { color: '#28323C', w: 1.4, r: 10 * s, a: .9 });
    fr.rect(cx - w / 2, cy - h / 2, w, 24 * s, { fill: '#151B21', r: 10 * s, a: .95 });
    /* 金手指 */
    fr.rect(cx - w / 2 + 40 * s, cy + h / 2 - 6 * s, 360 * s, 14 * s, { fill: '#6E5C2A', a: .7 });
    for (let i = 0; i < 22; i++) fr.rect(cx - w / 2 + 46 * s + i * 16 * s, cy + h / 2 - 6 * s, 9 * s, 14 * s, { fill: '#C9AE60', a: .28 });
    /* 风扇 */
    for (const dx of [-0.26, 0.18]) {
      const fx = cx + w * dx, fy = cy + 6 * s, R = 84 * s;
      fr.circle(fx, fy, R, { fill: '#080B0E' });
      fr.circle(fx, fy, R, { color: '#333E49', w: 1.2, a: .75 });
      fr.circle(fx, fy, R * .88, { color: '#212A33', w: 1, a: .5 });
      for (let i = 0; i < 11; i++) {
        const an = i / 11 * Math.PI * 2 + (o.spin || 0) * .6;
        fr.line(fx + Math.cos(an) * R * .22, fy + Math.sin(an) * R * .22, fx + Math.cos(an) * R * .82, fy + Math.sin(an) * R * .82, { w: 3 * s, color: '#38434E', a: .7 });
      }
      fr.circle(fx, fy, R * .19, { fill: '#1A2128' });
    }
    /* 中间那块芯片 */
    const cwd = 186 * s, chg = 116 * s, gx = cx + w * 0.005, gy = cy - 6 * s;
    fr.rect(gx - cwd / 2, gy - chg / 2, cwd, chg, { fill: '#0A1206', r: 4 * s });
    fr.rect(gx - cwd / 2, gy - chg / 2, cwd, chg, { fill: rgba(NV, .10), r: 4 * s });
    fr.rect(gx - cwd / 2, gy - chg / 2, cwd, chg, { color: NV, w: 1.5, r: 4 * s, a: .5, glow: 14 });
    fr.text('GPU', gx, gy, { font: 'latinm', size: 32 * s, track: 5, color: NVHI, a: a * .9, glow: 16, glowA: .35 });
    if (o.hint) fr.text(o.hint, gx, gy + chg * .92, { font: 'mono', size: 11 * s, track: 2, color: '#7C8A5A', a: .8 });
  });
}

/* 餐巾纸：米白、微微倾斜、上面是三个方块和一条线 */
function napkin(fr, cx, cy, w, rot, o) {
  const a = o.a == null ? 1 : o.a, h = w * 0.66; if (a <= 0) return;
  fr.g({ a, at: [cx, cy], rot }, () => {
    fr.rect(-w / 2 + 6, -h / 2 + 8, w, h, { fill: '#000000', a: .45, r: 3 });
    fr.rect(-w / 2, -h / 2, w, h, { fill: '#9C9075', r: 3 });
    fr.rect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, { fill: '#B0A488', r: 2 });
    for (let g = 1; g < 6; g++) fr.line(-w / 2 + 10, -h / 2 + g * (h / 6), w / 2 - 10, -h / 2 + g * (h / 6), { w: 1, color: '#8C8168', a: .18, cap: 'butt' });
    fr.line(0, -h / 2 + 8, 0, h / 2 - 8, { w: 1, color: '#B9AD90', a: .5 });
    const ink = '#3A4450';
    for (let i = 0; i < 3; i++) fr.rect(-w * .30 + i * w * .13, -h * .13, w * .082, w * .082, { color: ink, w: 3, a: .95, r: 2 });
    fr.line(-w * .30, h * .10, -w * .02, h * .10, { w: 1.5, color: ink, a: .5, cap: 'butt', dash: [8, 7] });
    fr.poly([[-w * .02, h * .10], [w * .02, h * .045], [w * .06, h * .10]], { color: ink, w: 1.5, a: .55 });
    if (o.mark) fr.arc(-w * .10, -h * .02, w * .26, 0, Math.PI * 2, { color: NV, w: 2.2, a: .5 * o.mark, glow: 10 });
    if (o.note) fr.text('3 → ∞', w * .235, h * .10, { font: 'latini', size: w * .052, color: ink, a: .65 * o.note });
  });
}
/* 网格：cols×rows 个格子 */
function grid(fr, x, y, cols, rows, cw, ch, gap, fn) {
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++)
    fn(i, j, x + i * (cw + gap), y + j * (ch + gap), cw, ch, j * cols + i);
}


/* 一道很淡的光每 11 秒从左扫到右：给长停留段一个持续的微动，不抢主体 */


/* 一道很淡的光每 7 秒从左扫到右：给长停留段一个持续的微动，不抢主体 */
function sweep(fr, t) {
  const period = 7, span = W + 900;
  const px = ((t % period) / period) * span - 450;
  const x = fr.x; x.save(); x.globalCompositeOperation = 'lighter';
  const g = x.createLinearGradient(px - 620, 0, px + 620, 0);
  g.addColorStop(0, 'rgba(140,185,220,0)');
  g.addColorStop(.34, 'rgba(140,185,220,0.022)');
  g.addColorStop(.5, 'rgba(170,208,242,0.062)');
  g.addColorStop(.66, 'rgba(140,185,220,0.022)');
  g.addColorStop(1, 'rgba(140,185,220,0)');
  x.fillStyle = g; x.fillRect(px - 620, 0, 1240, H); x.restore();
}

/* ---------------- 各场 ---------------- */
/* 0 · 钩子：一块卡亮起来 */
function s0(fr, t) {
  const a = 1 - ss(t, 8.4, 9.0);
  const k = ss(t, 0.4, 2.6), spin = E.out3(ss(t, 0.4, 4.0));
  card(fr, W / 2, 500 + (1 - k) * 26, 1080 * lerp(.86, 1, k), { a, spin });
  if (t > 2.0) { const g = ss(t, 2.0, 3.2) * (1 - ss(t, 8.2, 8.8)); fr.glow(W / 2, 494, 300 * g, NV, .18 * g); }
  for (let i = 0; i < 3; i++) {
    const kk = ss(t, 3.2 + i * .5, 5.4 + i * .5) * a;
    fr.line(W / 2 - 500 + i * 12, 618, W / 2 - 500 + i * 12 + 1000 * kk, 618, { w: 1, color: NV, a: .22 * (1 - kk) + .10 });
  }
  if (t > 3.2) fr.sfx(3.2, 'soft', { dur: .35 });
  if (t > 1.6) fr.sfx(1.6, 'tick');
}
/* 1 · 1993 餐厅（侧视：三个人站在桌边，桌上摊着一张餐巾纸） */
function s1(fr, t, lt) {
  const a = ss(lt, 0, 1.0) * (1 - ss(lt, 14.2, 15.9));
  if (a <= 0) return;
  const tableY = 606;
  fr.look.bloom = .24;
  /* 三个人：深色剪影 + 左侧一道轮廓光（不然在暗背景里看不见） */
  const who = [[470, 5.6], [960, 6.6], [1450, 6.0]];
  for (let i = 0; i < 3; i++) {
    const k = ss(lt, .8 + i * .55, 2.0 + i * .55) * a; if (k <= 0) continue;
    const cx = who[i][0], base = 700 + (1 - k) * 22;
    fr.g({ a: k }, () => {
      fr.ellipse(cx + 6, base - 4, 152, 34, { fill: '#05080B', a: .95, a0: Math.PI, a1: Math.PI * 2 });
      fr.rect(cx - 92, base - 206, 184, 210, { fill: '#0B0F14', r: 40 });
      fr.circle(cx, base - 256, 52, { fill: '#0B0F14' });
      /* 边光：一道很细的冷光沿左侧描过去 */
      fr.arc(cx, base - 256, 53, Math.PI * 1.05, Math.PI * 1.55, { color: '#6E8798', w: 1.8, a: .42 });
      fr.line(cx - 62, base - 190, cx - 66, base - 92, { w: 1.5, color: '#6E8798', a: .22, cap: 'butt' });
      fr.line(cx - 92, base - 196, cx - 92, base - 120, { w: 1.2, color: '#6E8798', a: .16, cap: 'butt' });
    });
    fr.text(['黄仁勋', 'Chris', 'Curtis'][i], cx, base + 26, { font: 'sansr', size: 21, track: 4, color: P.label, a: ss(lt, who[i][1], who[i][1] + .8) * a * .7 });
  }
  /* 桌面（盖住下半身） */
  fr.g({ a }, () => {
    fr.rect(-10, tableY, W + 20, H - tableY + 10, { fill: '#0C0905' });
    fr.rect(-10, tableY, W + 20, 7, { fill: '#2E2417', a: .9 });
    fr.line(-10, tableY + 26, W + 10, tableY + 26, { w: 1, color: '#243040', a: .1 });
    for (let i = 0; i < 5; i++) fr.line(0, tableY + 60 + i * 46, W, tableY + 60 + i * 46, { w: 1, color: '#3A2C18', a: .16, cap: 'butt' });
    fr.glow(W / 2, tableY + 170, 820, '#3A2A12', .09);
  });
  /* 餐巾纸躺在桌上 */
  napkin(fr, W / 2 + 10, tableY + 96, 560, -.045, { a, mark: ss(lt, 3.4, 4.6), note: ss(lt, 3.9, 4.8) });
  /* 一杯咖啡：给"餐厅"一个日常的锚 */
  const ck = ss(lt, 1.8, 2.8) * a;
  fr.g({ a: ck }, () => {
    fr.ellipse(1462, tableY + 84, 54, 19, { fill: '#080B0E' });
    fr.rect(1462 - 50, tableY + 84, 100, 74, { fill: '#12171C', r: 6 });
    fr.ellipse(1462, tableY + 158, 50, 16, { fill: '#080B0E' });
    fr.arc(1462 + 60, tableY + 116, 25, Math.PI * 1.5, Math.PI * .5, { color: '#2E3A44', w: 3 });
    fr.ellipse(1462, tableY + 84, 42, 13, { fill: '#2A1D12' });
    fr.glow(1462, tableY + 78, 84, '#6A4A28', .10);
  });
  if (lt > .6) fr.sfx(.6, 'soft', { dur: .3 });
  if (lt > 3.4) fr.sfx(3.4, 'tick');
}
/* 片名卡 */
function title(fr, lt) {
  const a = 1 - ss(lt, 5.2, 5.8);
  if (a <= 0) return;
  fr.rect(0, 0, W, H, { fill: '#03060A', a: .80 * ss(lt, 0, .9) });
  /* 母题：一小片工人格 + 一个博士 */
  const m = ss(lt, 1.2, 3.0);
  fr.line(W / 2 - 330, 218, W / 2 + 330, 218, { w: 1, color: '#7FA8C8', a: .18 * a * m, cap: 'butt' });
  for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) {
    const on = ss(lt, 1.4 + (i + j) * .08, 1.9 + (i + j) * .08);
    fr.rect(W / 2 - 300 + i * 34, 176 + j * 34, 22, 22, { fill: rgba(NV, .06 * on), color: rgba(NV, .55), w: 1, r: 2, a: .5 * m * a });
  }
  fr.circle(W / 2 + 190, 206, 44, { color: P.gold, w: 1.3, a: .62 * m * a, glow: 10 });
  fr.text('1', W / 2 + 190, 206, { font: 'latinm', size: 28, color: P.gold, a: .75 * m * a });
  fr.layer({ a: 1, s: lerp(1.0, 1.012, E.io3(seg(lt, 1.0, 6.0))), cx: W / 2, cy: 430 }, () => {
    K.titleNight(fr, lt, { zh: '一万个笨工人', sub: '为什么人工智能要买显卡', en: 'TEN THOUSAND FOOLS · WHY AI BUYS GRAPHICS CARDS', cy: 462, size: 148, track: 32, a });
  });
  if (lt > 4.2) fr.sfx(4.2, 'chord');
}
/* 2 · 1999 像素：一整片像素亮成一张图 */
function s2(fr, t, lt) {
  const a = ss(lt, 0, .8) * (1 - ss(lt, 13.6, 14.2));
  if (a <= 0) return;
  const sv = screen(fr, W / 2, 452, 1180, 664, { a: a * ss(lt, 2.2, 3.6) * .95 });
  const cols = 36, rows = 20, cw = sv.w / cols, ch = sv.h / rows;
  const lit = seg(lt, 1.9, 8.6);
  grid(fr, sv.x, sv.y, cols, rows, cw - 1.5, ch - 1.5, 1.5, (i, j, x, y, w0, h0, idx) => {
    const u = i / (cols - 1), v = j / (rows - 1);
    /* 一张"照片"：地平线 + 一个落日 */
    const sun = Math.exp(-(((u - .66) ** 2) / .012 + ((v - .34) ** 2) / .020));
    const hills = .18 + .34 * (0.5 + 0.5 * Math.sin(u * 5.2 + 1.2)) * (v > .62 ? 1 : 0);
    const val = clamp(.06 + .72 * sun + hills * (v > .60 ? 1 : 0) + .10 * hash(idx * .7));
    const d = (j / rows) * .75 + (i / cols) * .25;
    const on = clamp((lit - d * 1.0) * 7.0);
    if (on <= .02) { fr.rect(x, y, w0, h0, { fill: '#05090E', a: .5 * a }); return; }
    const c = mix('#0A1A26', v < .42 ? '#F2C879' : '#64E3F6', clamp(val * 1.25));
    fr.rect(x, y, w0, h0, { fill: rgba(c, .25 + .65 * on), a });
  });
  /* 计数 */
  countTo(fr, t, 2.8, 8.8, 0, 2073600, W / 2, 250, { a: a, fmt: v => v.toLocaleString('en-US'), text: { font: 'latinm', size: 46, track: 3, color: P.gold, glow: 14, glowA: .28 } });
  fr.text('个像素', W / 2, 300, { font: 'sansr', size: 22, track: 3, color: P.label, a: a * ss(t, 3.4, 4.4) * .8 });
  /* 先看产品：卡居中，然后退到角落 */
  const mv = E.io3(ss(lt, 2.2, 4.2));
  card(fr, lerp(W / 2, W / 2 + 620, mv), lerp(470, 780, mv), lerp(880, 380, mv), { a: a * lerp(1, .5, mv), spin: lt * .9 });
  if (lt < 2.6) fr.text('1999 · GeForce 256', W / 2, 700, { font: 'mono', size: 18, track: 8, color: P.label, a: a * ss(lt, .9, 1.6) * .8 });
  if (lt > 2.4) fr.sfx(2.4, 'rise', { dur: .5 });
  for (let i = 0; i < 5; i++) fr.sfx(2.9 + i * 1.05, 'tick');
  if (lt > 8.4) fr.sfx(8.4, 'thud');
}
/* 3 · 博士 vs 工人 */
function s3(fr, t, lt) {
  const a = ss(lt, 0, .8) * (1 - ss(lt, 13.8, 14.3));
  if (a <= 0) return;
  /* 左：博士 */
  fr.text('一个博士', 470, 218, { font: 'serifm', size: 32, track: 9, color: P.label, a: a * .95 });
  const dk = ss(lt, .8, 2.0);
  fr.circle(470, 414, 116 * lerp(.82, 1, dk), { fill: rgba(P.gold, .055 * a) });
  fr.circle(470, 414, 116 * lerp(.82, 1, dk), { color: P.gold, w: 1.5, a: .78 * a * dk, glow: 13 });
  fr.text('CPU', 470, 414, { font: 'latinm', size: 40, track: 5, color: P.gold, a: a * dk * .92 });
  for (let i = 0; i < 7; i++) {
    const st = 2.6 + i * 1.05, p = seg(lt, st, st + .9);
    if (lt < st) { fr.rect(470 - 330 - i * 44 - 16, 396, 32, 32, { fill: rgba(P.ice, .10), color: P.ice, w: 1.2, a: .28 * a }); continue; }
    if (p >= 1) continue;
    const x = lerp(470 - 330 - i * 44, 470, E.in3(clamp(p))), y = 414 - Math.sin(p * Math.PI) * 30;
    fr.rect(x - 15, y - 15, 30, 30, { fill: rgba(P.ice, .48), a: a * (1 - p * .3) });
    if (p > .90) fr.circle(470, 414, 116, { color: P.ice, w: 1.6, a: a * (1 - p) * 2.2 });
  }
  /* 右：一万个工人 */
  fr.text('一万个笨工人', 1362, 218, { font: 'serifm', size: 32, track: 9, color: P.label, a: a * .95 });
  const gx0 = 1012, gy0 = 306, cW = 33, cH = 33, cols = 20, rows = 12;
  const wave = seg(lt, 5.2, 7.0);
  grid(fr, gx0, gy0, cols, rows, cW, cH, 3, (i, j, x, y, w0, h0, idx) => {
    const d = (i + j) / (cols + rows) * .8 + hash(idx * 7.3) * .2;
    const on = clamp((wave - d) * 5.0);
    fr.rect(x, y, cW, cH, { fill: '#080E04', a: a * .9 });
    fr.rect(x, y, cW, cH, { color: on > .05 ? rgba(NV, .26 + .30 * on) : '#1A222B', w: 1, r: 2, a: a * (.45 + .55 * on) });
    if (on > .25) fr.rect(x + cW * .36, y + cH * .36, cW * .28, cH * .28, { fill: rgba(NV, .10 + .18 * on), r: 2, a: a * on });
    if (on > .5 && idx % 41 === 0) fr.glow(x + cW / 2, y + cH / 2, 34, NV, .09 * a);
  });
  fr.text('同一句指令', 1362, 760, { font: 'sansm', size: 27, track: 4, color: NVHI, a: a * ss(lt, 6.8, 7.8) * .95, glow: 9, glowA: .28 });
  fr.text('下到每一个格子', 1362, 800, { font: 'sansr', size: 22, track: 3, color: P.label, a: a * ss(lt, 7.4, 8.4) * .8 });
  /* 一句指令：一道水平的光同时扫过整片格子 */
  const beam = seg(lt, 7.0, 8.2);
  if (beam > 0 && beam < 1) {
    const by = gy0 - 10 + (rows * (cH + 3) + 16) * E.io3(beam);
    fr.line(gx0 - 8, by, gx0 + cols * (cW + 3) + 5, by, { w: 2, color: NVHI, a: a * .5, add: true, glow: 14 });
  }
  /* 一个博士一次做一件；同样的活，他做完一件，工人已经做完一万件 */
  fr.text('同样的活', 470, 574, { font: 'sansr', size: 20, track: 2, color: P.label, a: a * .55 });
  fr.text('做完 1 件', 470, 606, { font: 'sansm', size: 22, track: 3, color: P.goldLo, a: a * .8 });
  if (lt > 2.5) fr.sfx(2.5, 'soft', { dur: .3 });
  for (let i = 0; i < 5; i++) fr.sfx(2.9 + i * 1.05, 'tick');
  if (lt > 6.8) fr.sfx(6.8, 'bloom');
}
/* 4 · 矩阵 */
function s4(fr, t, lt) {
  const a = ss(lt, 0, .8) * (1 - ss(lt, 14.4, 14.9));
  if (a <= 0) return;
  const cols = 16, rows = 9, cW = 92, cH = 56, gap = 8;
  const gx0 = W / 2 - (cols * cW + (cols - 1) * gap) / 2, gy0 = 268;
  fr.text('一层神经网络 ＝ 一次矩阵乘法', W / 2, 214, { font: 'serifm', size: 30, track: 6, color: P.label, a: a * .85 });
  const warm = seg(lt, 3.0, 6.2);
  grid(fr, gx0, gy0, cols, rows, cW, cH, gap, (i, j, x, y, w0, h0, idx) => {
    const on = clamp(warm * 1.4 - (i / cols) * .5);
    fr.rect(x, y, w0, h0, { fill: on > .05 ? rgba(NV, .07 + .09 * on) : rgba(P.ice, .028), color: on > .05 ? rgba(NV, .5) : 'rgba(100,227,246,0.18)', w: 1, r: 4, a });
    if (on > .05) {
      const v = hash(idx * 1.7) * .9 + .05;
      fr.text((v * 9.3).toFixed(1), x + w0 / 2, y + h0 / 2, { font: 'mono', size: 17, color: on > .8 ? '#CFEFC0' : P.ice, a: a * (.28 + .58 * on) });
    }
  });
  const sweep = seg(lt, 6.4, 8.8);
  if (sweep > 0 && sweep < 1) {
    const sx = gx0 + (cols * cW + (cols - 1) * gap) * sweep;
    fr.line(sx, gy0 - 18, sx, gy0 + rows * cH + (rows - 1) * gap + 18, { w: 2, color: NVHI, a: a * .65, add: true, glow: 16 });
    fr.text('+ ×', sx + 20, gy0 - 40, { font: 'mono', size: 20, track: 3, color: NVHI, a: a * .8 });
  }
  fr.text('同一句「乘 · 加」', W / 2, 806, { font: 'sansm', size: 29, track: 5, color: NVHI, a: a * ss(lt, 6.6, 7.8) * .95 });
  fr.text('对着一整片数字，说一遍', W / 2, 850, { font: 'sansr', size: 23, track: 3, color: P.label, a: a * ss(lt, 7.6, 8.6) * .82 });
  if (lt > 2.8) fr.sfx(2.8, 'chord');
  if (lt > 6.4) fr.sfx(6.4, 'rise', { dur: .5 });
}
/* 5 · CUDA：把说明书公开 */
function s5(fr, t, lt) {
  const a = ss(lt, 0, .8) * (1 - ss(lt, 10.0, 10.7));
  if (a <= 0) return;
  const open = ss(lt, 1.0, 2.8);
  const cx = W / 2, cy = 470, pw = 430 * lerp(.55, 1, open), ph = 470 * lerp(.7, 1, open);
  fr.text('CUDA  ·  2006', W / 2, 200, { font: 'mono', size: 19, track: 7, color: NV, a: a * ss(lt, 1.4, 2.4) * .9 });
  /* 摊开的手册：两页 */
  for (const s of [-1, 1]) {
    fr.g({ a: a * open, at: [cx + s * pw / 2 * .98, cy] }, () => {
      fr.rect(-pw / 2, -ph / 2, pw, ph, { fill: '#0D1319', r: 3 });
      fr.rect(-pw / 2, -ph / 2, pw, ph, { color: '#33414D', w: 1.2, r: 3, a: .85 });
    });
  }
  fr.line(cx, cy - ph / 2 - 4, cx, cy + ph / 2 + 4, { w: 1.4, color: '#3A4754', a: a * open * .9 });
  /* 左页：一行行代码 */
  for (let i = 0; i < 11; i++) {
    const k = ss(lt, 1.9 + i * .15, 2.6 + i * .15) * a;
    if (k <= 0) continue;
    const indent = hash(i * 3.3) > .62 ? 34 : 0, w0 = (56 + hash(i * 5.1) * 250) * k;
    fr.rect(cx - pw + 56 + indent, cy - ph / 2 + 52 + i * 32, w0, 5, { fill: rgba(i % 5 === 4 ? NV : P.ice, .55), a: .9 });
  }
  /* 右页：工人格子（不只画图） */
  const gx0 = cx + 34, gy0 = cy - 196;
  grid(fr, gx0, gy0, 9, 4, 38, 38, 6, (i, j, x, y, w0, h0, idx) => {
    const on = ss(lt, 3.4 + (i + j) * .09, 3.9 + (i + j) * .09);
    fr.rect(x, y, w0, h0, { fill: '#080E04', a: a * .9 });
    fr.rect(x, y, w0, h0, { color: rgba(NV, .22 + .3 * on), w: 1, r: 2, a: a * (.5 + .5 * on) });
    if (on > .3) fr.rect(x + 13, y + 13, 12, 12, { fill: rgba(NV, .12 + .16 * on), r: 2, a });
  });
  fr.text('不只画图', cx + 34 + 200, cy + 30, { font: 'sansm', size: 25, track: 4, color: NVHI, a: a * ss(lt, 4.4, 5.4) * .9 });
  /* 十年空转：把两页压暗，只留一句话 */
  const dark = ss(lt, 6.8, 8.4);
  if (dark > 0) fr.g({ a: a * dark }, () => {
    fr.rect(cx - pw - 30, cy - ph / 2 - 14, pw * 2 + 60, ph + 28, { fill: '#04060A', a: .93 });
    fr.text('十年', cx, cy - 42, { font: 'serifr', size: 46, track: 12, color: P.label, a: .9 });
    fr.text('几乎没人来用', cx, cy + 40, { font: 'serifr', size: 34, track: 9, color: P.sub, a: .75 });
  });
  if (lt > 1.0) fr.sfx(1.0, 'soft', { dur: .4 });
  if (lt > 3.4) fr.sfx(3.4, 'bloom');
  if (lt > 6.8) fr.sfx(6.8, 'hush', { dur: 2.0 });
}
/* 6 · AlexNet：两块游戏显卡去认图 */
function s6(fr, t, lt) {
  const a = ss(lt, 0, .8) * (1 - ss(lt, 15.4, 15.9));
  if (a <= 0) return;
  fr.text('2012 · ImageNet', W / 2, 196, { font: 'mono', size: 19, track: 7, color: P.label, a: a * ss(lt, .8, 1.8) * .8 });
  /* 两块卡：先大，再退到画面下沿 */
  const mv = E.io3(ss(lt, 2.0, 3.8));
  const cw0 = lerp(520, 300, mv), y0 = lerp(470, 806, mv);
  card(fr, lerp(W / 2 - 300, W / 2 - 300, 1), y0, cw0, { a: a * lerp(1, .75, mv), spin: lt * 1.2 });
  card(fr, lerp(W / 2 + 300, W / 2 + 300, 1), y0, cw0, { a: a * lerp(1, .75, mv), spin: lt * 1.2 + 2 });
  if (lt < 3.4) fr.text('GTX 580 × 2', W / 2, 700 - lt * 6, { font: 'mono', size: 18, track: 8, color: P.label, a: a * ss(lt, .6, 1.4) * .8 * (1 - ss(lt, 2.2, 3.4)) });
  /* 一百万张图：一面墙 */
  const wallA = ss(lt, 1.8, 3.2);
  const gx0 = W / 2 - 620, gy0 = 236, n = 12, m = 5, cw = 96, ch = 64, gap = 8;
  grid(fr, gx0, gy0, n, m, cw, ch, gap, (i, j, x, y, w0, h0, idx) => {
    const on = ss(lt, 1.8 + (i + j) * .05, 2.6 + (i + j) * .05);
    fr.rect(x, y, w0, h0, { fill: rgba('#18222C', .92), color: '#2C3A48', w: 1, r: 3, a: on * a * .9 });
    fr.rect(x + 6, y + 6, w0 - 12, h0 - 22, { fill: rgba('#3A4E60', .30 + .45 * hash(idx * 9.7)), r: 2, a: on * a * .9 });
  });
  /* 错误率：一根真的会掉的条 */
  const barA = ss(lt, 4.4, 5.4);
  const drop = E.out3(seg(lt, 5.4, 9.0));
  const nowV = lerp(26, 15.3, drop);
  const barX = W / 2 - 470, barW = 940, by = 640, bh = 20;
  fr.text('ImageNet 错误率', barX, by - 46, { font: 'sansr', size: 21, track: 3, color: P.label, a: a * barA * .8 });
  fr.line(barX, by, barX + barW, by, { w: 1, color: '#5E6B77', a: a * barA * .25, cap: 'butt' });
  fr.rect(barX, by - bh / 2, barW * .26, bh, { fill: rgba(P.gold, .14), color: rgba(P.gold, .3), w: 1, a: a * barA * .9 });
  fr.rect(barX, by - bh / 2, barW * (nowV / 100), bh, { fill: rgba(P.ice, .16), color: rgba(P.ice, .35), w: 1, a: a * drop * .95 });
  fr.text(nowV.toFixed(1) + '%', barX + barW * (nowV / 100) + 26, by, { font: 'latinm', size: 34, track: 2, color: nowV < 20 ? P.ice : P.gold, a: a * barA, glow: 10, glowA: .3, base: 'middle' });
  /* 绿光扫过图库 = 行业转向 */
  const sw = seg(lt, 9.2, 11.6);
  if (sw > 0 && sw < 1) {
    const sx = gx0 - 40 + (n * (cw + gap) + 40) * sw;
    fr.line(sx, gy0 - 18, sx, gy0 + m * (ch + gap) + 4, { w: 3, color: NVHI, a: a * .45, add: true, glow: 20 });
  }
  if (lt > 1.2) fr.sfx(1.2, 'tick');
  if (lt > 5.2) fr.sfx(5.2, 'rise', { dur: .55 });
  if (lt > 8.8) fr.sfx(8.8, 'thud');
  if (lt > 9.6) fr.sfx(9.6, 'bloom');
}
/* 7 · 现实：市值 / 份额 / H100 / 卡阵 */
function s7(fr, t, lt) {
  const a = ss(lt, 0, .8) * (1 - ss(lt, 26.4, 26.9));
  if (a <= 0) return;
  const part = lt < 5.4 ? 0 : lt < 10.4 ? 1 : lt < 15.4 ? 2 : 3;
  if (part === 0) {
    const k = E.out3(seg(lt, .5, 3.6));
    fr.text('2024 · 6', W / 2, 286, { font: 'mono', size: 19, track: 8, color: P.label, a: a * .78 });
    K.odometer(fr, W / 2 - 268, 470, '000', '334', k, { size: 190, grad: [[0, '#FFF2C9'], [.55, '#F3D092'], [1, '#C79A4C']], a });
    fr.text('万亿美元', W / 2 + 300, 470, { font: 'serifm', size: 42, track: 9, color: P.goldLo, a: a * ss(lt, 1.4, 2.6) * .95 });
    fr.text('全球市值最高 · 2024-06-18', W / 2, 610, { font: 'sansr', size: 22, track: 4, color: P.label, a: a * ss(lt, 2.6, 3.8) * .8 });
    if (lt > .5) fr.sfx(.5, 'rise', { dur: .5 });
    if (lt > 3.6) fr.sfx(3.6, 'thud');
  }
  if (part === 1) {
    const cx = W / 2, cy = 460, R = 156;
    fr.arc(cx, cy, R, -Math.PI / 2, Math.PI * 1.5, { color: '#333D47', w: 9, cap: 'butt', a: a * .75 });
    const k = E.out3(seg(lt, 5.4, 5.9));
    fr.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * .81 * k, { color: NV, w: 11, cap: 'butt', a, glow: 20 });
    fr.text(Math.round(81 * k) + '%', cx, cy - 4, { font: 'latinm', size: 72, track: 2, color: P.gold, a, glow: 16, glowA: .3 });
    fr.text('数据中心 AI 芯片份额', cx, 250, { font: 'sansm', size: 24, track: 4, color: P.label, a: a * ss(lt, 6.0, 7.0) * .85 });
    fr.text('2024', cx, 690, { font: 'mono', size: 14, track: 6, color: '#5E6B77', a: a * .7 });
    if (lt > 6.0) fr.sfx(6.0, 'bloom');
  }
  if (part === 2) {
    const cx = W / 2, cy = 440, dw = 430, dh = 340;
    fr.rect(cx - dw / 2, cy - dh / 2, dw, dh, { fill: '#0A0F06', r: 5, a });
    fr.rect(cx - dw / 2, cy - dh / 2, dw, dh, { color: NV, w: 1.2, r: 5, a: a * .45, glow: 12 });
    const cols = 11, rows = 12, cw = 29, ch = 21;
    grid(fr, cx - (cols * cw + (cols - 1) * 6) / 2, cy - (rows * ch + (rows - 1) * 6) / 2, cols, rows, cw, ch, 6, (i, j, x, y, w0, h0, idx) => {
      const on = ss(lt, 11.8 + (i + j) * .04, 12.6 + (i + j) * .04);
      fr.rect(x, y, w0, h0, { fill: rgba(NV, .02 + .08 * on), color: rgba(NV, .26), w: 1, r: 1, a: a * (.25 + .75 * on) });
    });
    fr.text('H100', cx, cy + dh / 2 + 44, { font: 'mono', size: 20, track: 9, color: NV, a: a * .85 });
    fr.rect(cx + dw / 2 + 18, cy - dh / 2 + 16, 28, dh - 32, { fill: rgba('#26313C', .85), color: '#43525F', w: 1, r: 3, a: a * .85 });
    for (let i = 0; i < 4; i++) fr.text('HBM', cx + dw / 2 + 32, cy - dh / 2 + 70 + i * 76, { font: 'mono', size: 10, track: 2, color: '#869AA8', a: a * .75 });
    countTo(fr, t, 11.4, 13.6, 0, 16896, cx - 190, 246, { a: a, fmt: v => v.toLocaleString('en-US'), text: { font: 'latinm', size: 40, track: 2, color: P.gold, glow: 10, glowA: .22 } });
    fr.text('个 FP32 核', cx - 190 + 120, 288, { font: 'sansr', size: 20, track: 2, color: P.label, a: a * ss(lt, 12.2, 13.2) * .8 });
    if (lt > 11.2) fr.sfx(11.2, 'rise', { dur: .4 });
    if (lt > 13.6) fr.sfx(13.6, 'thud');
  }
  if (part === 3) {
    const k = ss(lt, 15.6, 17.4);
    const cols = 26, rows = 12, cw = 28, ch = 16, gapX = 18, gapY = 14;
    const gx0 = W / 2 - (cols * (cw + gapX) - gapX) / 2, gy0 = 264;
    grid(fr, gx0, gy0, cols, rows, cw, ch, 0, (i, j, x, y, w0, h0, idx) => {
      const px = gx0 + i * (cw + gapX), py = gy0 + j * (ch + gapY);
      const on = ss(lt, 15.6 + hash(idx * 2.3) * 2.2, 16.4 + hash(idx * 2.3) * 2.2) * k;
      fr.rect(px, py, w0, h0, { fill: rgba(NV, .02 + .06 * on), color: rgba(NV, .3), w: 1, r: 1, a: a * (.2 + .8 * on) });
    });
    const p = seg(lt, 17.2, 20.4);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const idx = j * cols + i, x = gx0 + i * (cw + gapX), y = gy0 + j * (ch + gapY);
      const on = clamp(p * 2.4 - hash(idx * 5.9) * .5);
      if (on <= 0) continue;
      if (i < cols - 1) fr.line(x + cw, y + ch / 2, x + cw + gapX, y + ch / 2, { w: 1.7, color: NV, a: a * .55 * on, cap: 'butt', glow: 8 });
      if (j < rows - 1) fr.line(x + cw / 2, y + ch, x + cw / 2, y + ch + gapY, { w: 1.7, color: NV, a: a * .55 * on, cap: 'butt', glow: 8 });
    }
    for (let m = 0; m < 6; m++) {
      const u = (lt * .38 + m / 6) % 1, jj = Math.floor(hash(m * 7.1) * rows), ii = Math.min(cols - 2, Math.floor(u * (cols - 1)));
      const px = gx0 + ii * (cw + gapX) + cw / 2, py = gy0 + jj * (ch + gapY) + ch / 2;
      fr.comet(px, py, 120, 7, NVHI, a * k * .9, 0);
      fr.spark(px, py, 6, NVHI, a * k * .95);
    }
    fr.text('几万张卡 · 一张网', W / 2, 742, { font: 'serifm', size: 28, track: 7, color: P.goldLo, a: a * ss(lt, 18.4, 19.6) * .88 });
    if (lt > 15.4) fr.sfx(15.4, 'soft', { dur: .4 });
    if (lt > 17.2) fr.sfx(17.2, 'rise', { dur: .6 });
    if (lt > 20.4) fr.sfx(20.4, 'hush', { dur: 2.0 });
  }
}
/* 8 · 收尾：同一张餐巾纸 */
function s8(fr, t, lt) {
  const a = ss(lt, 0, 1.0) * (1 - ss(lt, 16.4, 17.6));
  if (a <= 0) return;
  const zoom = lerp(1.85, 1.0, E.out3(ss(lt, 0, 2.8)));
  fr.layer({ a, s: zoom, cx: W / 2, cy: 500 }, () => {
    fr.look.bloom = .22;
    fr.glow(W / 2, 500, 640, '#2A3A1E', .12);
    napkin(fr, W / 2, 500, 700, -.04 + Math.sin(lt * .55) * .008, { a: 1, mark: ss(lt, 1.8, 3.2), note: ss(lt, 2.4, 3.6) });
  });
  /* 纸面上的三个方块长成一片 */
  const grow = seg(lt, 4.0, 8.0);
  if (grow > 0) {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) {
      const d = (i + j) / 14, on = clamp((grow - d * .8) * 4.0);
      if (on <= 0) continue;
      const x = W / 2 - 12 * 46 / 2 + i * 46, y = 120 + j * 46;
      fr.rect(x, y, 32, 32, { fill: rgba(NV, .02 + .06 * on), color: rgba(NV, .42), w: 1, r: 2, a: on * .8 * a });
    }
  }
  if (lt > 1.6) fr.sfx(1.6, 'chord');
  if (lt > 5.6) fr.sfx(5.6, 'bloom');
  if (lt > 8.0) fr.sfx(8.0, 'hush', { dur: 2.2 });
}
/* 9 · 片尾 */
function s9(fr, t, lt) {
  const a = ss(lt, 0, 1.0);
  if (a <= 0) return;
  fr.layer({ a: 1, s: lerp(1.0, 1.008, E.io3(seg(lt, 1.5, 7.0))), cx: W / 2, cy: 380 }, () => {
    K.dustText(fr, '一万个笨工人', W / 2, 376, { font: 'serifl', size: 92, track: 24, color: P.ink, glow: 12, glowA: .24, a: a * .95 }, seg(lt, .3, 2.2), lt);
  });
  fr.line(560, 456, 560 + 800 * ss(lt, 1.4, 2.4), 456, { w: 1, color: '#7FA8C8', a: .28 * a, cap: 'butt' });
  const srcs = ['黄仁勋 / Chris Malachowsky / Curtis Priem，1993 年创立 NVIDIA（圣何塞 Denny\'s）', 'GeForce 256（1999）· CUDA（2006）· AlexNet（2012，Krizhevsky 等）· H100（2022）', '市值与份额：公开报道 2024-06；核数：NVIDIA H100 数据手册'];
  for (let i = 0; i < srcs.length; i++) fr.text(srcs[i], W / 2, 540 + i * 44, { font: 'serifr', size: 23, track: 1, color: P.label, a: ss(lt, 2.6 + i * .5, 3.6 + i * .5) * a * .78 });
  fr.text('示意：规模与比例为说明而压缩；色调为设计选择。', W / 2, 740, { font: 'sansr', size: 20, track: 2, color: '#66707A', a: ss(lt, 4.6, 5.6) * a * .7 });
  if (lt > .3) fr.sfx(.3, 'chord');
  if (lt > 5.8) fr.sfx(5.8, 'hush', { dur: 2.4 });
}
/* ---------------- 时间轴 ---------------- */
const T = { hook: 0, s1: 9.0, title: 14.6, s2: 25.0, s3: 39.2, s4: 54.6, s5: 70.0, s6: 80.6, s7: 96.6, s8: 123.4, s9: 141.0, end: 149.2 };
const MARKS = [
  { t: T.hook, no: '00', zh: '序', en: 'PROLOGUE' },
  { t: T.s2, no: '01', zh: '像 素', en: 'PIXELS' },
  { t: T.s3, no: '02', zh: '工 人', en: 'THE WORKERS' },
  { t: T.s4, no: '03', zh: '矩 阵', en: 'THE MATRIX' },
  { t: T.s5, no: '04', zh: '押 注', en: 'THE BET' },
  { t: T.s7, no: '05', zh: '现 实', en: 'THE PRESENT' },
];

VK.film({
  dur: T.end, theme: 'night', bloom: .55, grain: .05,
  meta: {
    title: '一万个笨工人', drone: 0,
    noise: [], silence: [[122.6, 126.0], [140.2, 145.0]],
  },
  draw(fr, t) {
    s0(fr, t);
    if (t >= T.s1 && t < T.s2) s1(fr, t, t - T.s1);
    if (t >= T.title) title(fr, t - T.title);
    if (t >= T.s2) s2(fr, t, t - T.s2);
    if (t >= T.s3) s3(fr, t, t - T.s3);
    if (t >= T.s4) s4(fr, t, t - T.s4);
    if (t >= T.s5) s5(fr, t, t - T.s5);
    if (t >= T.s6) s6(fr, t, t - T.s6);
    if (t >= T.s7) s7(fr, t, t - T.s7);
    if (t >= T.s8) s8(fr, t, t - T.s8);
    if (t >= T.s9) s9(fr, t, t - T.s9);
    K.chapterMark(fr, t, MARKS, T.s8);
    ruler(fr, t);
    K.subs(fr, t, SUBS, 'night');
  },
});
})();
