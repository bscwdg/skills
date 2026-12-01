# vibe-knowledge-studio

把知识拍成片子。一个知识点 → 一条 2–5 分钟、16:9、全画面由代码逐帧画出的知识短片。

- **核心是讲解设计**：给每个概念找一个外行认得出的形象；字幕说什么，屏上就真的发生什么。不是"配图"。
- **声音是人声 + 事件音效**，不做整片 BGM。音效只在动作落点响，≤0.4 秒。
- **能自己改**：拼图 / 单帧 / 转场 / 只渲一段 / 确定性自检，看图改图，不靠"跑完再看"。

## 安装

```bash
pip install playwright numpy scipy Pillow
python -m playwright install
python engine/get_fonts.py        # 首次使用/缺字体时跑（字体不入库）
```

还需要本机已装的 Google Chrome 和 ffmpeg（PATH 里能直接调 `ffmpeg`）。字体是第三方资源，脚本从系统字体复制或下载开源替代。

## 用

对 Agent 说：

```
用 vibe-knowledge-studio 做一条《……》的知识视频
```

它会带你走十步：立题与事实表 → 找形象 → 文案和分镜 → 选外观 → 建工程先做最难一镜 →
前 30 秒 → 铺全片 → 声音 → 对抗检查 → 交付。

或者手动：

```bash
python engine/new_film.py <工程目录> --world C     # C 夜曲 / B 寓言 / W 白板
python engine/render.py <工程目录> --serve          # 预览
python engine/render.py <工程目录> --sheet 16       # 全片拼图
python engine/render.py <工程目录> --still 8.2      # 单帧
python engine/render.py <工程目录> --clip 0 30 head # 只渲 30 秒
python engine/render.py <工程目录> --events         # 音效事件表
python engine/audio.py  <工程目录>                  # 合成音效（零 BGM）
python qc/check.py <工程目录>/renders/final.mp4 --spec
```

## 目录

```
SKILL.md                 # 主文件：铁律 + 十步流程 + 过关标准
references/              # 01 讲解设计 / 02 文案 / 03 外观 / 04 分镜 /
                         # 05 声音 / 06 引擎 / 07 对抗检查 / 08 发布 / 09 事实 / 10 踩坑
engine/                  # vk.js vk-kit.js render.py audio.py new_film.py get_fonts.py fonts/
qc/check.py              # 成片量化体检
templates/               # 分镜表 / 事实表模板
examples/nvidia-gpu/     # 完整样例：《一万个笨工人》149 秒
```

## 样例

`examples/nvidia-gpu/` 是一条做完的片子：《一万个笨工人》——为什么人工智能要买显卡。
149 秒 / 1080p30 / 零 BGM / 27 句字幕、28 镜分镜。含 `storyboard.md`、`facts.md`、`film.js`、`renders/final.mp4`。

## 许可

引擎与脚本来自 `HeyChengC/vibe-knowledge-film`（MIT）。规范文字部分由本工作室整理。
`examples/` 里的成片与文案是本工作室原创，可自由参考，不要当自己的作品发布。
