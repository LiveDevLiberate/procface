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

前端 MUST 通过 `@media (prefers-color-scheme: dark)` 与浅色默认值显式定义双主题 CSS Token，不得仅依赖系统默认 `Canvas` / `CanvasText` 与单一固定 hex 语义色。所有正文与关键读数对比度 SHOULD 达到 WCAG AA（≥ 4.5:1），警告（`--warn`）与错误/断链（`--err`）MUST 语义分离。

#### 推荐色板 Token

| Token | Dark 模式 | Light 模式 | 用途 |
| --- | --- | --- | --- |
| `--bg` | `#080a0f` | `#eceff4` | 页面最底层画布 |
| `--surface` | `#0e121a` | `#ffffff` | 面板、网格单元、表格表面 |
| `--surface-2` | `#141924` | `#f8fafc` | 工具栏、警告单元微强调底色 |
| `--hairline` | `rgba(255,255,255,0.08)` | `rgba(15,23,42,0.11)` | `1px` 网格拼缝与表格分割线 |
| `--hairline-strong` | `rgba(255,255,255,0.14)` | `rgba(15,23,42,0.22)` | 输入框、下拉框、快捷键徽章边框 |
| `--text` | `#e2e8f0` | `#0f172a` | 主文本、核心指标数值 |
| `--text-dim` | `#94a3b8` | `#475569` | 次要标签、表头、路径文本 |
| `--text-mute` | `#64748b` | `#64748b` | 坐标刻度、极值范围、快捷键提示 |
| `--ok` | `#22c55e` | `#15803d` | 健康连接、正常子系统、`R` 运行态 |
| `--warn` | `#f59e0b` | `#b45309` | 降级（`partial`/`incomplete`）、警告边框 |
| `--err` | `#ef4444` | `#dc2626` | 断链、未恢复 gap、错误状态 |

### Requirement: 极限高密度单屏布局与网格零间隙

前端总览视图 MUST 采用高密度紧凑栅格，最大化单屏同屏可见信息量（参考基准分辨率 `1280×820`）：

1. **顶部 Chrome 收束为两条紧凑栏**：
   - **顶栏（`24px`）**：品牌标识、版本、`LIVE` 状态、构建模式徽章、`host` / `dt` / `up` 关键遥测与右侧无边框快捷键动作（`[c] 连接配置`、`[h] 历史/导出`、`[d] 断开`、`lang`）。
   - **导航与健康状态合并栏（`22px`）**：左侧为视图 Tab（带 `2px solid var(--accent)` 激活底线），右侧为 `health`、`gaps`、`recovery`、活跃序列与时间窗摘要。
2. **`1px` Hairline 拼缝网格**：
   - 子系统概览（6 栏）与指标趋势图网格（推荐 4 列多行）MUST 取消卡片外间距，使用 `gap: 1px; background: var(--hairline)` 形成连续发丝级拼缝网格。
   - 仅当子系统处于降级/异常状态时，为其单元格附加 `1px` 警示内描边（`--warn` / `--err`）。
3. **紧凑字阶与行高**：
   - 基础字号为 `11px`（全局 `line-height: 1.25`），核心指标数值 `15px` bold，辅助刻度与范围 `9px ~ 9.5px`。
   - 进程表行高收紧至 `17px ~ 18px`，并保留 `position: sticky` 表头与隔行微弱斑马纹。

### Requirement: 子系统语义色相与图表信息整合

1. **按子系统区分曲线色相**：
   - `cpu` / `sched`：`#38bdf8`（Dark）/ `#0284c7`（Light）
   - `load`：`#f59e0b`（Dark）/ `#b45309`（Light）
   - `mem`：`#2dd4bf`（Dark）/ `#0f766e`（Light）
   - `disk` / `block`：`#a78bfa`（Dark）/ `#6d28d9`（Light）
   - `net`：`#4ade80`（Dark）/ `#15803d`（Light）
   - `irq`：`#fb923c`（Dark）/ `#c2410c`（Light）
2. **子系统概览格**：每格 MUST 在紧凑空间内同时展示子系统名、状态符号、主读数、迷你 Sparkline（约 `48×15px`）及 1–2 项关键次指标（如 `load`、`avail`、`in_flight`）。
3. **趋势图单元**：标题行 MUST 整合指标名、区间极值（`min–max`）、高对比当前值与无边框操作（`png · ×`）；绘图区附带 `0` / `50%` / `max` 虚线参考线与微透明区域填充（约 `13%`），断链 gap 保持半透明红区且不跨 gap 插值。

### Requirement: 进程表与键盘交互细节

1. **进程表高密度列与迷你进度条**：在标准宽屏下直接展示 `PID`、`NAME`、`USER`、`ST`（`R` 状态高亮）、`CPU %`（内嵌 `htop/btop` 风格迷你进度条）、`MEM %`、`RSS`、`IO R/W`、`THR`、`COMMAND` 与无边框 `[trace]` 动作；受限于渲染预算时，仍遵守有界 DOM 与虚拟化/截断上限。
2. **去按钮框化与交互态**：高频表格动作与顶栏动作去掉默认实线按钮外框，仅保留文本/快捷键语法；下拉框、输入框与底部快捷键提示保留 `1px solid var(--hairline-strong)` 细框；全站交互控件 MUST 补齐 `:hover` 与直角 `:focus-visible` 样式，破坏性操作 hover 时使用 `--err` 警示。
