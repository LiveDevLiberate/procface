# ProcFace 高密度 TUI 视觉与布局规范（v3）

## 目的

补充并固化前端单体 HTML（`web/procface-web.html`）的视觉风格、高信息密度布局、色彩语义与控件交互边界，作为后续前端改版与验收依据。

## 约束与原则

1. **纯等宽、零圆角 TUI 美学**：保持单文件离线可运行（无外部字体/图标库/CDN），全局 `border-radius: 0`，`font-variant-numeric: tabular-nums` 全局生效，避免高频数字刷新产生视觉微颤。
2. **极简 Chrome，信息密度优先**：优先把像素让渡给实时指标与进程数据，压缩无意义的留白与粗框线，以 `1px` 发丝级分隔线（Hairline）和表面明度阶梯（`--bg` / `--surface` / `--surface-2`）替代高对比实色边框。
3. **颜色不能作为唯一状态信息**：除颜色外，异常/降级/断链须同时配合符号（`●` / `▲`）、状态文本（`ok` / `partial` / `unrecovered`）或条纹/虚线区域表达。

---

## Requirements

### Requirement: 显式 Light / Dark 双主题高对比度色板

前端 MUST 通过 `@media (prefers-color-scheme: dark)` 与浅色默认值显式定义双主题 CSS Token，不得仅依赖系统默认 `Canvas` / `CanvasText` 与单一固定 hex 语义色。所有正文、辅助标签、交互文本及 hover 文本组合的对比度 MUST 达到 WCAG AA（≥ 4.5:1），输入框/下拉框/按钮/拓扑概览格/快捷键徽章等需辨识的交互边界 MUST 通过 `--control-border` 达到 ≥ 3:1（同时保留 `1px` 线宽与低对比度装饰性 `--hairline` 拼缝）；装饰性分隔线与 disabled 控件不受机械边界规则约束。警告（`--warn`）与错误/断链（`--err`）MUST 语义分离。图形/曲线色（如 Light `--cpu`）与文本强调色（`--accent` / `--cpu-text`）SHOULD 分离定义，以同时保持既定曲线配色方向与文本 ≥ 4.5:1 可读性。

#### 推荐色板 Token

| Token | Dark 模式 | Light 模式 | 用途 |
| --- | --- | --- | --- |
| `--bg` | `#080a0f` | `#eceff4` | 页面最底层画布 |
| `--surface` | `#0e121a` | `#ffffff` | 面板、网格单元、表格表面 |
| `--surface-2` | `#141924` | `#f8fafc` | 工具栏、警告单元微强调底色 |
| `--hairline` | `rgba(255,255,255,0.08)` | `rgba(15,23,42,0.11)` | `1px` 装饰性网格拼缝、表格分割线与次要分隔符，不得作为控件唯一边界 |
| `--hairline-strong` | `rgba(255,255,255,0.14)` | `rgba(15,23,42,0.22)` | 更强的装饰性分隔线、空态虚线框、迷你图基线；不作控件边界 |
| `--control-border` | `#6e7f91` | `#64748b` | 输入框、下拉框、按钮、拓扑概览格、tooltip、快捷键徽章等可交互边界（相对所在背景 ≥ 3:1） |
| `--text` | `#e2e8f0` | `#0f172a` | 主文本、核心指标数值 |
| `--text-dim` | `#94a3b8` | `#475569` | 次要标签、表头、路径文本、footer |
| `--text-mute` | `#94a3b8` | `#526075` | 坐标刻度、极值范围、快捷键提示（normal/hover 均 ≥ 4.5:1） |
| `--accent` | `#38bdf8` | `#1766a6` | 交互文本强调（幽灵按钮、链接、表格动作）与焦点/选中指示 |
| `--cpu-text` | `#38bdf8` | `#1766a6` | CPU 当前数值读数文本（与曲线图形色 `--cpu` 分离） |
| `--ok` | `#22c55e` | `#15803d` | 健康连接、正常子系统、`R` 运行态 |
| `--warn` | `#f59e0b` | `#b45309` | 降级（`partial`/`incomplete`）、警告边框 |
| `--err` | `#f87171` | `#b91c1c` | 断链、未恢复 gap、错误状态与危险操作警示（含 hover 底色组合 ≥ 4.5:1） |
| `--cpu` | `#38bdf8` | `#1766a6` | CPU / 调度曲线 |
| `--load` | `#f59e0b` | `#92400e` | 负载曲线 |
| `--mem` | `#14b8a6` | `#0f766e` | 内存曲线 |
| `--disk` | `#a78bfa` | `#6d28d9` | 磁盘 / 块设备曲线 |
| `--net` | `#16a34a` | `#15803d` | 网络曲线 |
| `--irq` | `#ea580c` | `#c2410c` | 中断曲线 |

#### Token 职责分层

1. `--control-border` 只负责可交互控件边界：输入框、下拉框、基础按钮、拓扑概览格拼缝、tooltip 与 `.kbd`；其相对 `--bg` / `--surface` / `--surface-2` 的对比度 MUST ≥ 3:1。
2. `--hairline` / `--hairline-strong` 只负责装饰：网格拼缝、表格分割线、空态虚线框、迷你图与拓扑内部基线，不承担控件边界职责。
3. `--ok` / `--warn` / `--err` 与 `.state-warn-text` / `.state-error-text` / `.state-empty` 只负责状态；颜色不是唯一载体，必须同时输出符号（`●` / `▲` / `■` / `↔`）或状态文本。disabled 控件保持 `opacity:.55`、`cursor:not-allowed`，不作为边界失败处理；2px 焦点轮廓不能替代正常态控件边界。

#### 主题配对表

目标：同一用途在两主题中相对 `--surface` 的对比度差不超过 `1.5` 倍（按 WCAG 相对亮度计算）。状态色（`--ok` / `--warn` / `--err`）不参与配对目标，优先保证 AA 与状态辨识。

| 用途 | Light（对 `#ffffff`） | Dark（对 `#0e121a`） | 倍数 |
| --- | ---: | ---: | ---: |
| `--accent` / `--cpu-text` | `6.02:1` | `8.75:1` | `1.45` |
| `--cpu` | `6.02:1` | `8.75:1` | `1.45` |
| `--load` | `7.09:1` | `8.73:1` | `1.23` |
| `--mem` | `5.47:1` | `7.53:1` | `1.38` |
| `--disk` | `7.10:1` | `6.89:1` | `1.03` |
| `--net` | `5.02:1` | `5.69:1` | `1.13` |
| `--irq` | `5.18:1` | `5.27:1` | `1.02` |

取舍记录：Light `--load` 由 `#b45309` 加深为 `#92400e`、Light `--net` 保持 `#15803d` 而 Dark `--net` 调整为 `#16a34a`、Dark `--mem` 由 `#2dd4bf` 调整为 `#14b8a6`、Dark `--irq` 由 `#fb923c` 调整为 `#ea580c`；这些调整同时保持各自与 `--surface` 的文本/图形对比度 ≥ 4.5:1 / 3:1，并保留子系统色相区分（负载琥珀、中断橙、网络绿、内存青）。

### Requirement: 极限高密度单屏布局与网格零间隙

前端总览视图 MUST 采用高密度紧凑栅格，最大化单屏同屏可见信息量（参考基准分辨率 `1280×820`）：

1. **顶部 Chrome 收束为两条紧凑栏**：
   - **顶栏（最小 `24px`，控件按 24px 高度可抬升至约 `30px`）**：品牌标识、版本、`LIVE` 状态、构建模式徽章、`host` / `dt` / `up` 关键遥测与右侧无边框快捷键动作（`[c] 连接配置`、`[h] 历史/导出`、`[d] 断开`、`lang`）。
   - **导航与健康状态合并栏（最小 `22px`）**：左侧为视图 Tab（带 `2px solid var(--accent)` 激活底线），右侧为 `health`、`gaps`、`recovery`、活跃序列与时间窗摘要。
2. **`1px` Hairline 拼缝网格**：
   - 子系统概览（6 栏）与指标趋势图网格（推荐 4 列多行）MUST 取消卡片外间距，使用 `gap: 1px; background: var(--hairline)` 形成连续发丝级拼缝网格。
   - 仅当子系统处于降级/异常状态时，为其单元格附加 `1px` 警示内描边（`--warn` / `--err`）。
3. **紧凑字阶与行高**：
   - 基础字号为 `11px`（全局 `line-height: 1.25`），核心指标数值 `15px` bold，辅助刻度与范围 `9px ~ 9.5px`。
   - 进程表行高收紧至 `17px ~ 18px`，并保留 `position: sticky` 表头与隔行微弱斑马纹。

### Requirement: 子系统语义色相与图表信息整合

1. **按子系统区分曲线色相**（以“推荐色板 Token”表为准，不得与本表旧值并存）：
   - `cpu` / `sched`：`#38bdf8`（Dark）/ `#1766a6`（Light）
   - `load`：`#f59e0b`（Dark）/ `#92400e`（Light）
   - `mem`：`#14b8a6`（Dark）/ `#0f766e`（Light）
   - `disk` / `block`：`#a78bfa`（Dark）/ `#6d28d9`（Light）
   - `net`：`#16a34a`（Dark）/ `#15803d`（Light）
   - `irq`：`#ea580c`（Dark）/ `#c2410c`（Light）
2. **子系统概览格**：每格 MUST 在紧凑空间内同时展示子系统名、状态符号、主读数、迷你 Sparkline（约 `48×15px`）及 1–2 项关键次指标（如 `load`、`avail`、`in_flight`）。
3. **趋势图单元**：标题行 MUST 整合指标名、区间极值（`min–max`）、高对比当前值与无边框操作（`png · ×`）；绘图区附带 `0` / `50%` / `max` 虚线参考线与微透明区域填充（约 `13%`），断链 gap 保持半透明红区且不跨 gap 插值。

### Requirement: 进程表与键盘交互细节

1. **进程表高密度列与迷你进度条**：在标准宽屏下直接展示 `PID`、`NAME`、`USER`、`ST`（`R` 状态高亮）、`CPU %`（内嵌 `htop/btop` 风格迷你进度条）、`MEM %`、`RSS`、`IO R/W`、`THR`、`COMMAND` 与无边框 `[trace]` 动作；受限于渲染预算时，仍遵守有界 DOM 与虚拟化/截断上限。
2. **去按钮框化与交互态**：高频表格动作与顶栏动作去掉默认实线按钮外框，仅保留文本/快捷键语法；下拉框、输入框与底部快捷键提示保留 `1px solid var(--control-border)` 细框（对所在背景对比度 ≥ 3:1）；全站交互控件 MUST 补齐 `:hover` 与直角 `:focus-visible` 样式（`2px solid var(--accent)`、`outline-offset: 2px`，破坏性操作为 `--err`，焦点轮廓在双主题下可见且不被滚动容器裁切）；破坏性操作（启用后的 `#disconnect`、`#clearHistory`、图表移除按钮）MUST 使用 `--err` 警示，且 hover 时呈现 `--err` 文本、警示底色与 `1px` 危险边框/内描边。

### Requirement: 控件尺寸、状态文本与图表高度

1. 输入框、下拉框、基础按钮与可聚焦 Tab 的控件高度 MUST 为 `24px`（图表卡片内部紧凑按钮、表格 `[trace]` 动作与 `.kbd` 徽章除外），disabled 控件保持 `opacity:.55` 与 `cursor:not-allowed`。
2. `#message`、`#traceState`、`#processState`、`#historyState` 的状态文本 MUST 统一为 `11px` / `line-height:1.35`；帮助文本、表格数据与 footer 继续维持 `10–10.5px`。
3. 指标图表 Canvas 在桌面 MUST 保持 `102px` 高度；`640px` 以下 MUST 提升为 `120px`，且绘制逻辑按 `canvas.clientHeight` 取高度，min/max/当前值、tooltip、断链带与既有 Canvas 算法保持不变。

### Requirement: 统一空态、忙碌态与警告/错误容器

1. `#charts`、`#processes`、`#traceFields` 为空时 MUST 显示 `.state-empty`：最小高度 `96px`、`1px` 虚线边框（`--hairline-strong`）、`--text-dim` 文本；保留拓扑概览的等待卡片与已有图表的 Canvas 等待框，不重复改造。
2. 连接、历史刷新/回看、Trace 启停进行中 MUST 通过 `data-busy="true"` 表达：容器使用 `2px` 顶部 accent 内阴影静态提示条，行内 span 使用静态 `…` 后缀，不引入持续旋转动画。忙碌态 MUST NOT 通过降低容器 `opacity` 弱化内容；忙碌容器内仍启用的文字对比度 MUST ≥ 4.5:1、可交互控件边界 MUST ≥ 3:1（按实际祖先透明度与背景合成计算），disabled 豁免不适用于忙碌容器内仍可用的控件。断开连接与重新建链 MUST 立即清除 Trace 等旧忙碌标记；过期请求结束（成功或失败）时 MUST NOT 清除之后发起的请求的忙碌标记。
3. 警告/错误 MUST 使用 `.state-warn-text`（`▲` + `--warn`）与 `.state-error-text`（`■` + `--err`）或对应容器变体；文字与符号是必要载体，颜色只作辅助。

### Requirement: 窄屏滚动可发现性

1. 进程表 MUST 保留 `min-width:740px`、拓扑 SVG MUST 保留 `min-width:820px`，横向滚动只发生在容器内，页面级 MUST NOT 出现横向溢出。
2. 两个滚动容器 MUST 可通过键盘聚焦并具备 `role="region"` 与本地化 `aria-label`；当 `scrollWidth` 超过 `clientWidth` 时，显示带 `↔` 前缀的静态滚动提示，不溢出时隐藏。窄屏（≤ `640px`）下进程表与拓扑滚动容器内的焦点 MUST 以真实键盘 `Tab` 遍历验证 `:focus-visible` 轮廓不被滚动容器裁切，且聚焦后元素完整可见。
3. `640px` 以下滚动提示字号 MUST 为 `10.5px`、上间距 `6px`；提示文本随中英切换更新。
