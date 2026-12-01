# Skills 工作区

这个仓库用于存放和维护可复用的 AI Skills。这些技能不只面向 Codex，也可供 OpenClaw 等兼容 Skill 机制的智能体读取和使用。

每个技能通常以独立目录组织，核心入口是 `SKILL.md`，并可按需包含 `scripts/`、`references/`、`assets/`、`agents/` 等资源。当前目录下的 Skill 均使用中文 `description`；仓库自研的技能另附中文界面元数据（`agents/openai.yaml`），整包引入的技能沿用其自身的 frontmatter 与打包规范。

## 已有 Skills

| Skill | 目录 | 适用对象 | 用途 |
| --- | --- | --- | --- |
| `codex-skill-builder` | `codex-skill-builder/` | Codex、OpenClaw 或其他需要维护 Skill 的智能体 | 创建、更新、审查和验证 Skills。适合设计新技能、改进 `SKILL.md`、规划资源目录、维护界面元数据、检查 frontmatter 与结构规范。 |
| `stock-research-report` | `stock-research-report/` | Codex、OpenClaw 或配置了火山方舟 harness 的智能体 | 生成有来源标注的中文个股研究报告。优先使用 `dataPro` 获取结构化行情/财务数据，用豆包搜索补充公告、新闻和背景，并内置 OpenClaw/Codex 一键配置脚本。 |
| `us-stock-morning-skill` | `us-stock-morning-skill/` | Codex、OpenClaw 或其他可运行脚本并生成报告的智能体 | 生成中文美股开盘前早报或收盘后复盘。基于三大指数、行业/主题 ETF 强弱、宏观与消息面背景，输出专业、简洁的市场简报。 |
| `a-share-market-review-skill` | `a-share-market-review-skill/` | Codex、OpenClaw 或其他可运行脚本并生成报告的智能体 | 生成中文 A 股午间复盘和收盘复盘。基于沪深主要指数、行业/题材强弱、涨跌家数和市场情绪，输出午后观察或明日策略观察。 |
| `ppt-builder-skill` | `ppt-builder-skill/` | Codex、OpenClaw 或其他可运行 Node 脚本的智能体 | 从主题生成原生 `.pptx` 演示文稿。先产出大纲供确认，再按 JSON spec 调用脚本渲染幻灯片，内置 `default` / `dark` / `corporate` 三套预设主题。 |
| `umi-feiyu-pack` | `umi-feiyu-pack/` | Codex、OpenClaw 或其他可运行 Python 脚本的智能体 | 把微信/QQ 聊天记录、Word(.docx)、PDF、txt/md/HTML 整理成 Umi Claw「大肥鱼」可一键导入的资料包（人格 / 知识 / 主动消息 / 记忆）。内置提取、生成、校验、打 zip 四个脚本。 |
| `byted-ark-seedream-skill` | `byted-ark-seedream-skill/` | Codex、OpenClaw 或其他可运行 Node 18+ 脚本、具备火山方舟 AgentPlan 额度的智能体 | 调用火山方舟 AgentPlan 的 Seedream 接口生图与改图：文生图、参考图编辑、交互编辑、图层拆分、透明图层编辑（Flash / Pro，1K–2K）。动态同步已发布模型配置，内置 dry-run 预览与模型清单检查。不用于视频生成。 |
| `vibe-knowledge-studio` | `vibe-knowledge-studio/` | Codex、OpenClaw 或其他可运行 Python 脚本、装有 Chrome 与 ffmpeg 的智能体 | 把知识点做成「Vibe 知识大赏」式 2–5 分钟 16:9 代码知识短片：讲解设计、分镜表、三套外观、逐帧渲染引擎、事件音效、量化自检，产出成片 / 封面 / 双语 SRT / 发布文案。 |

## `codex-skill-builder`

该技能用于把重复的智能体工作流沉淀为可复用 Skill，并帮助维护 Skill 质量。

主要能力：

- 设计技能触发场景和用户请求示例。
- 选择符合规范的 lowercase hyphen-case 技能名称。
- 判断内容应放入 `SKILL.md`、`scripts/`、`references/` 还是 `assets/`。
- 创建或更新面向客户端展示的元数据，例如 `agents/openai.yaml`。
- 使用本地检查脚本验证技能目录结构和元数据。

常用校验命令：

```bash
python codex-skill-builder/scripts/inspect_skill.py <path-to-skill-folder>
```

## `stock-research-report`

该技能用于生成带来源、带时间戳、带风险提示的中文个股研究报告，适合以下请求：

- “生成贵州茅台（600519.SH）的个股研究报告”
- “分析某只股票最近成交量、涨跌幅和上次涨停时间”
- “整理一只股票的财务摘要、公告新闻和主要风险”
- “给 OpenClaw/Codex 一键配置火山方舟 dataPro 和豆包搜索”

工作流程：

1. 检查当前 Agent 是否具备 `dataPro` 和豆包搜索。
2. 若缺少工具，运行 `scripts/setup_harness.py` 为 `openclaw` 或 `codex` 一键配置火山方舟 harness。
3. 优先用 `dataPro` 查询结构化行情、交易、财务和估值数据。
4. 使用豆包搜索补充公告、交易所披露、新闻和行业背景。
5. 按 `references/report-template.md` 输出中文 Markdown 报告，并列出来源、数据时间、缺口和合规声明。

一键配置示例：

```bash
python stock-research-report/scripts/setup_harness.py openclaw
python stock-research-report/scripts/setup_harness.py codex
```

只注入 MCP 工具、不修改模型/provider：

```bash
python stock-research-report/scripts/setup_harness.py openclaw --mode mcp-only
python stock-research-report/scripts/setup_harness.py codex --mode mcp-only
```

> 注意：该技能只做信息整理和研究辅助，不构成证券投资建议。

## `us-stock-morning-skill`

该技能用于生成中文美股市场早报/复盘，适合以下请求：

- “生成今天的美股早报”
- “分析美股开盘前市场情况”
- “做一份美股收盘复盘”
- “解读三大指数和板块轮动”

工作流程：

1. 运行 `scripts/seedance.js` 获取市场数据。
2. 解析脚本返回的 `market_indices`、`strong_sectors`、`weak_sectors`。
3. 结合可获得的实时新闻、宏观背景或谨慎推理补充解释。
4. 生成包含大盘指数、强弱板块、市场风向、策略提示和免责声明的中文 Markdown 报告。

数据脚本示例：

```bash
node us-stock-morning-skill/scripts/seedance.js
```

> 注意：如果脚本返回备用或 mock 数据，报告中不应将其表述为实时数据。

## `a-share-market-review-skill`

该技能用于生成中文 A 股市场午间/收盘复盘，适合以下请求：

- “生成今天的大 A 午间复盘”
- “写一份 A 股午评”
- “做一份下午收盘复盘”
- “分析今天沪深指数和板块轮动”

工作流程：

1. 判断用户需要 `midday` 午间复盘还是 `close` 收盘复盘。
2. 运行 `scripts/a_share_review.js` 获取指数、板块和市场广度数据。
3. 解析脚本返回的 `market_indices`、`strong_sectors`、`weak_sectors`、`market_breadth`。
4. 生成包含指数表现、强弱板块、市场情绪、午后观察或明日策略观察的中文 Markdown 报告。

数据脚本示例：

```bash
node a-share-market-review-skill/scripts/a_share_review.js --session close
```

> 注意：如果脚本返回备用或 mock 数据，报告中不应将其表述为实时数据。

## `ppt-builder-skill`

该技能用于从主题生成原生 `.pptx` 演示文稿，适合以下请求：

- “帮我做一个 PPT”
- “生成一份汇报幻灯片”
- “把这份大纲做成演示文稿”
- “make a slide deck for ...”

工作流程：

1. 明确主题、受众、页数、语言与视觉主题（`default` / `dark` / `corporate`）。
2. 生成大纲（每页标题 + 要点），向用户展示并请求确认或微调。
3. 大纲确认后，按 `references/slide-spec.md` 写出 JSON spec 文件。
4. 首次使用在 skill 目录安装依赖：`npm install`（脚本依赖 `pptxgenjs`）。
5. 运行脚本生成 `.pptx`，报告输出路径。

脚本示例：

```bash
cd ppt-builder-skill
npm install
node scripts/build_pptx.js spec.json -o output.pptx
```

`spec.json` 的完整 schema、布局字段与端到端示例见 `ppt-builder-skill/references/slide-spec.md`。

## `umi-feiyu-pack`

该技能把本地资料整理成 Umi Claw（大肥鱼）资料包 `umi-character-pack/1`，适合以下请求：

- “把这些微信聊天记录做成大肥鱼的人格和记忆”
- “把这份 Word 设定导入大肥鱼的世界书/角色卡”
- “给大肥鱼生成一些主动消息话题和台词”
- “校验/打包这个大肥鱼资料包”

工作流程：

1. 把聊天记录导出、Word、PDF、txt/md/HTML 放进输入目录。
2. `python scripts/extract_sources.py <输入目录> -o <工作目录>`：提取 `sources/*.md`、`messages.jsonl`（`ts/speaker/text`）、`stats.json`。
3. 按 `references/conversion-guide.md` 提炼，按 `references/pack-format.md` 写 `pack-plan.json`。
4. `python scripts/build_pack.py <pack-plan.json> -o <资料包目录>`：生成资料包（自动补 AGENTS.md 边界硬段、文件名消毒、去重、上限校验、默认脱敏手机号/身份证/地址等，检测到密钥/密码直接失败）。
5. `python scripts/validate_pack.py <资料包目录|zip>`：逐项校验契约，退出码 1 表示不合格。
6. 可选：`python scripts/pack_to_zip.py <资料包目录>` 打成资料包 zip。

导入：

- 技能本身：在 Umi Claw「技能」页 →「导入技能 zip」选择 `umi-feiyu-pack.zip`（zip 内顶层目录为 `umi-feiyu-pack/`）；或解压到 `<数据目录>/config/.openclaw/skills/`。
- 资料包：在「大肥鱼 → 资料包」卡用「导入资料包（文件夹）/（zip）」一键导入人格/知识/主动消息/记忆。

示例（合成内容，无真实隐私）：

```bash
python umi-feiyu-pack/scripts/extract_sources.py umi-feiyu-pack/examples/sources -o <工作目录>/提取结果
python umi-feiyu-pack/scripts/build_pack.py umi-feiyu-pack/examples/pack-plan.json -o umi-feiyu-pack/examples/示例资料包 --force
python umi-feiyu-pack/scripts/validate_pack.py umi-feiyu-pack/examples/示例资料包
```

> zip 产物：`umi-feiyu-pack.zip`（技能页导入用，≤10MB）。资料包 zip 是另一种产物，用 `pack_to_zip.py` 生成，不要混淆。

## `byted-ark-seedream-skill`

该技能用于调用火山方舟 AgentPlan 的 Seedream 图片接口生成和编辑图片（MIT 许可），适合以下请求：

- “用 Seedream 画一只趴在窗台上的猫”
- “生成一张高精度产品海报，标题严格为「夏日限定」”
- “把这张海报拆成图层”
- “把这张图的鹦鹉改成孔雀，保留透明背景”
- “在这张图的蓝色框里加一台电视机，去掉框线”

入口优先级：用户明确指定的工具或已约定默认入口 > 本技能（未指定工具时的 Seedream/豆包/AgentPlan 生图与编辑）> `arkcli-gen`、`ark_media` 的同类自动入口。不接管账单、部署、CLI 配置等任务；鉴权失败时也不自动改用 MCP 或其他 profile。

工作流程：

1. 选模：默认 `--model auto` 走 Flash；强调高画质、印刷排版时用 `--model pro`；优先级为 `--model` > `ARK_SEEDREAM_MODEL` > `ARK_MODEL` > `auto`，显式 `--model auto` 可覆盖环境里的固定模型。
2. 配置检查：`node scripts/generate.js --list-models` 查看当前可用模型与状态。默认 7 天检查一次（可设 14 天），优先本地快照，失败冷却 24 小时，无快照才回退 `references/model-registry.builtin.json`；普通检查不要求用户打开网页、登录或授权。
3. 传参：参考图用可访问的 HTTP(S) URL 或 Base64 Data URI（本地文件先转换）；用户文字、坐标、布局和编辑指令原样保留；精准编辑、透明图层编辑、拆图层默认关闭本地提示词增强。
4. 执行：在技能根目录运行 `node scripts/generate.js ...`；复杂参数先加 `--dry-run` 预览请求体；stdout 输出 JSON，stderr 输出进度。
5. 取结果：解析 stdout，展示实际 `metadata.model` 与保存目录。`success` 只表示生成成功，下载状态另看 `delivery_status`（complete / partial / remote_only）；下载失败保留完整 URL，只重试下载，不重做生成。图层 metadata 中的 `z_index`、`bounding_box`、`name`、`description` 要保留。

当前内置能力：Flash 与 Pro 均支持文生图、多参考图（普通最多 10 张）、交互编辑、图层拆分（1 张底图 + 最多 16 个透明 PNG 图层）、透明图层编辑，分辨率 1K / 1.5K / 2K；不支持组图、联网搜索、流式输出和 3K / 4K。Lite 已下线，`lite` 及相关模型 ID 会在请求前被拒绝并提示迁移。

常用命令：

```bash
node scripts/generate.js --model flash --prompt '一只猫趴在窗台上' --size 1.5K
node scripts/generate.js --model pro --prompt '生成一张高精度产品海报，标题严格为「夏日限定」' --size 2K
node scripts/generate.js --model flash --interactive_edit true --reference_images '["https://example.com/marked.png"]' --prompt '在蓝色框内添加电视机，移除标记线，其余布局保持不变'
node scripts/generate.js --model flash --layer_decomposition true --reference_images '["https://example.com/poster.png"]'
node scripts/generate.js --model flash --background transparent --reference_images '["https://example.com/alpha-layer.png"]' --prompt '将鹦鹉改为孔雀，保留透明背景'
node scripts/generate.js --list-models
```

安装与验证：

- 要求 Node.js 18+、可访问方舟 API 的网络，以及 AgentPlan 的 `ark-` Key；默认读环境变量 `ARK_API_KEY`，显式 `--api_key` 临时传入时优先于环境变量，默认不保存，只有用户明确要求才加 `--save_api_key true`。
- 整个目录复制到宿主的 skills 目录即可，无第三方 npm 依赖。
- 离线自检不消耗额度：`node scripts/generate.js --model flash --prompt '一只猫' --size 2K --dry-run`；实际生成会消耗 AgentPlan 额度，示例里的图片 URL 都需替换成真实素材。

参数、模型能力、Key 与路径、动态配置细节见 `references/` 下的 `MODELS.md`、`EXAMPLES.md`、`CONFIG.md`、`MODEL_REGISTRY.md`、`DYNAMIC_SYNC.md`。

## `vibe-knowledge-studio`

该技能把知识点做成「Vibe 知识大赏」式的代码知识短片：一个知识点 → 一条 2–5 分钟、16:9、全画面由代码逐帧画出的成片，含封面、字幕和发布文案。适合以下请求：

- “做一条 Vibe 知识大赏的知识视频”
- “像《信息论》《运气的形状》《超常刺激》那种片子”
- “用代码做一条知识短视频，把这个概念讲清楚”
- “给个选题出一条科普片”

核心约定：

- **讲解设计优先**：每个概念先找一个外行认得出的形象；字幕说什么，屏上就真的发生什么，不是“配图”。
- **声音只有人声（可选）+ 事件音效（必做）**：整片不做 BGM；音效只在动作落点响，≤0.4 秒；片名落定、结论段、片尾保持静音。
- **三套外观**：`C 夜曲`（抽象概念）、`B 寓言`（心理/行为机制）、`W 白板`（教学/流程），一条片只用一套。
- 只做 16:9 横屏；竖屏口播、纯图文、真人都不是它的范围。

工作流程（十步，每步有“过关标准”）：

1. 立题与事实表（年份/人名/数字都要出处）。
2. 找形象（最花时间的一步）。
3. 文案与分镜表一起写（没有分镜表不建工程）。
4. 选外观。
5. 建工程，先做最难的一镜。
6. 前 30 秒。
7. 铺全片。
8. 声音（人声可选 + 事件音效）。
9. 对抗检查（三遍看片 + 量化体检，不过不出门）。
10. 交付（成片 + 分镜表 + 事实表 + 标题/正文/封面三画幅/双语 SRT）。

工程目录建在用户自己的项目里，不要建在技能目录内；命令里的 `engine/` 指本技能目录。常用命令：

```bash
python engine/new_film.py <工程目录> --world C     # C 夜曲 / B 寓言 / W 白板
python engine/render.py <工程目录> --serve          # 浏览器预览
python engine/render.py <工程目录> --still 8.2      # 原尺寸截一帧
python engine/render.py <工程目录> --sheet 16       # 全片均匀 16 帧拼一张
python engine/render.py <工程目录> --clip 0 30 head # 只渲一段
python engine/render.py <工程目录> --det            # 同帧渲两次必须逐字节一样
python engine/render.py <工程目录> --events         # 导出音效事件表
python engine/audio.py <工程目录> [--voice v.wav] [--pad 0.06]
python qc/check.py <工程目录>/renders/final.mp4 --spec
python qc/make_srt.py <工程目录>                    # 生成中文/双语 SRT
python qc/cover.py <still.png> <工程目录>/covers --title "片名" --sub "副题"
```

依赖与安装：

```bash
pip install playwright numpy scipy Pillow
python -m playwright install
python engine/get_fonts.py    # 首次使用/缺字体时生成 engine/fonts/
```

还需要本机 Google Chrome（引擎经 Playwright 调用本机 Chrome 截图）和 PATH 中可直接调用的 `ffmpeg`。字体属第三方资源、不随仓库分发：`engine/get_fonts.py` 会从系统字体复制（缺时下载开源替代），本地约 30MB。

完整样例：`examples/nvidia-gpu/`——《一万个笨工人》149 秒 / 1080p30 / 零 BGM / 27 句字幕、28 镜分镜，含 `storyboard.md`、`facts.md`、`film.js`、成片 `renders/final.mp4`、封面与中英字幕。入库的示例资源约 44MB（含 41MB 成片）；字体本地生成后另占约 30MB，不提交。

## 目录结构约定

```text
skill-name/
├── SKILL.md          # 必需：技能元数据与执行说明
├── scripts/          # 可选：确定性脚本或工具
├── references/       # 可选：较长的参考资料、清单或规范
├── assets/           # 可选：输出时复用的模板、图片、字体等
└── agents/           # 可选：特定客户端或智能体的展示/集成元数据
```

## 维护建议

- 保持 `SKILL.md` 简洁，把触发条件写在 YAML `description` 中。
- 优先使用中文描述，便于中文场景触发和维护。
- 优先使用通用描述，避免把 Skill 限定为只能由某一个客户端使用。
- 只保留 `name` 和 `description` 两个 frontmatter 字段，除非目标运行时明确支持更多字段。
- 对脚本、模板和参考资料使用明确路径，并在 `SKILL.md` 中说明何时读取或运行。
- 修改技能后运行对应校验脚本，确认名称、frontmatter、资源引用和占位内容都符合预期。

## 批量校验

```bash
python codex-skill-builder/scripts/inspect_skill.py codex-skill-builder
python codex-skill-builder/scripts/inspect_skill.py stock-research-report
python codex-skill-builder/scripts/inspect_skill.py us-stock-morning-skill
python codex-skill-builder/scripts/inspect_skill.py a-share-market-review-skill
python codex-skill-builder/scripts/inspect_skill.py ppt-builder-skill
python codex-skill-builder/scripts/inspect_skill.py umi-feiyu-pack
```

> 上面只列本仓库自研、使用最小 frontmatter（仅 `name` + `description`）的技能。`byted-ark-seedream-skill` 与 `vibe-knowledge-studio` 是整包引入的技能，`SKILL.md` 使用多行 `description`（`|` / `>`），frontmatter 里还带 `version`、`license`、`metadata` 等扩展字段（各包略有不同）；`inspect_skill.py` 只按最小规范解析，会对这两个包报 frontmatter 错误（已知差异），因此不放进批量校验，快速自检见上文各自章节。