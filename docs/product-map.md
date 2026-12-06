# ProcFace 功能地图

> **用途**：这是给人快速理解产品和当前工作的入口，不取代 OpenSpec。功能行为以已核准的 `openspec/specs/` 为准；提议中的改动以对应 change 为准。状态依据仓库任务清单，不能单凭文档校验或 change 百分比视为发布验收。
>
> **更新时间：2026-10-19**

## 产品长什么样

```mermaid
flowchart LR
    Procfs[(Linux procfs)] --> Core[采集核心\nRust · 能力探测 · 计数器差分]
    Core --> CLI[CLI\n采样 · 可读导出]
    Core --> Daemon[Daemon\n有界内存 · 鉴权 · API v1]
    Core --> Trace[单进程 Trace\n显式 PID · 诊断构建]
    Daemon --> API[实时流 / 历史窗口 / 导出 / Prometheus]
    API --> Web[独立单体 HTML]
    Web --> Charts[指标图表]
    Web --> Top[进程列表]
    Web --> TraceUI[Trace 视图]
    Web --> Topology[Linux 子系统结构图]
    Web --> Mirror[Mirror procfs]
    Web --> BrowserDB[(浏览器本地历史与导出)]
    Charts --> BrowserDB
    Top --> BrowserDB
    TraceUI --> BrowserDB
```

## 功能状态

状态含义：**已有**表示仓库有实现且对应任务已勾选；**待验证**表示实现任务存在，但目标设备或最终验收未完成；**待讨论/审核**表示不应进入实现；**提案**表示尚未实施。

| 功能区 | 你可以把它理解为 | 当前状态 | 规格 / 代码入口 |
| --- | --- | --- | --- |
| 采集核心 | 读取 procfs，统一指标、单位、实体、状态和速率 | P0 已实现；ARM/RISC-V 等目标板验证待完成 | [指标规格](../openspec/specs/metrics/spec.md) · [采集实现](../src/collector.rs) |
| CLI | 单次/持续采样，输出 table、TSV、JSON、JSONL | v1 foundation 任务基本完成；以最终构建验证为准 | [CLI 规格](../openspec/specs/cli/spec.md) · [使用指南](usage.md) |
| Daemon/API | 后台采样，向网页和脚本提供实时与短期数据 | v1 基础已实现；目标板资源实测仍待完成 | [Daemon 规格](../openspec/specs/daemon/spec.md) · [使用指南](usage.md) |
| 系统指标 | CPU、内存/VM、磁盘、网络、负载、压力与中断 | P0 主干已有；P1 网络协议/socket 扩展是待实施提案 | [procfs 指标目录](../openspec/specs/metrics/procfs-catalog.md) |
| 进程列表 | 类 top 的轻量全量进程样本，前端筛选、排序和分页 | 基础行为列入 v1 foundation；目标设备开销待测 | [Daemon 进程规则](../openspec/specs/daemon/spec.md) |
| 单进程 Trace | 选定一个 PID，独立采集其扩展信息 | v1 主线含 Trace；旧独立 change 与主线范围重叠，需整理 | [Trace change](../openspec/changes/process-deep-trace/proposal.md) · [v1 主线任务](../openspec/changes/procface-v1-foundation/tasks.md) |
| 前端图表与历史 | SSE 实时图表、断链标记、浏览器存储和本地导出 | 基础功能已有；浏览器性能上限仍是提案 | [前端规格](../openspec/specs/frontend/spec.md) · [性能预算提案](../openspec/changes/frontend-render-performance-budget/proposal.md) |
| 子系统结构说明 | 用 Linux 正式组件和路径解释指标归属 | **待核对文字内容**；图稿已撤下，先核对组件层次、数据流、资源和指标观测边界 | [审核总览](topology/README.md) · [结构说明](topology/ascii-review.md) |
| Mirror procfs | 用文件树浏览采集能力和叶子指标 | 属于前端性能预算 change 的计划项，尚未实施 | [性能预算任务](../openspec/changes/frontend-render-performance-budget/tasks.md) |
| 发布、安全与架构验证 | 签名网页、鉴权、release/diagnostic 区分、目标架构 | 软件与网页主线任务多数已勾选；架构和内存目标板实测待完成 | [v1 主线](../openspec/changes/procface-v1-foundation/proposal.md) · [验证记录](verification-2026-09-28.md) |

## 现在在做什么

**当前焦点：先让你审核 Linux 子系统结构，不做新的功能实现。**

1. 核对六个子系统的正式组件层次、数据流向、资源类型和 procfs 观测边界。
2. 先修正文档中的结构误读和指标归属，不产出图稿。
3. 结构说明审核完成后，再单独决定是否制作图稿；当前现有前端拓扑实现不视为正式结构定义。

审核回执在 [子系统结构说明](topology/ascii-review.md) 顶部；逐项指标落点在 [指标归属表](topology/metric-ownership.md)。

## OpenSpec 变更看板

仓库有 8 个 active change。它们是变更记录，不是 8 个并行的产品主线。下面按是否应继续单独实施来分组；不自动删除或归档任何 change。

| 分组 | Change | 任务 | 人话说明 |
| --- | --- | ---: | --- |
| **当前主线** | [procface-v1-foundation](../openspec/changes/procface-v1-foundation/proposal.md) | 50/53（94%） | 首个可运行产品主线；剩余重点是目标板兼容和资源实测。 |
| **接近收尾** | [stream-performance-budget](../openspec/changes/stream-performance-budget/proposal.md) | 7/8（88%） | daemon/流传输观测已实现，最后一项是整体验证。 |
| **等待你审核** | [frontend-subsystem-flow-diagrams](../openspec/changes/frontend-subsystem-flow-diagrams/proposal.md) | 6/11（55%） | 先审结构和指标归属；当前讨论落在调度器结构，存储图已补 LIO/nvmet。 |
| **待实施提案** | [frontend-render-performance-budget](../openspec/changes/frontend-render-performance-budget/proposal.md) | 0/14 | 前端实体多、图多时的渲染与内存上限，含 Mirror procfs。 |
| **待实施提案** | [p1-network-protocol-metrics](../openspec/changes/p1-network-protocol-metrics/proposal.md) | 0/11 | 增加 SNMP/netstat/socket 协议统计。 |
| **范围重叠，需先整理** | [process-deep-trace](../openspec/changes/process-deep-trace/proposal.md) | 0/10 | 与 v1 foundation 的 Trace 任务重复；先确认主线是否已覆盖，再决定归档或补缺。 |
| **范围/方案过时，需先整理** | [procfs-coverage-daemon-ui](../openspec/changes/procfs-coverage-daemon-ui/proposal.md) | 0/19 | 早期宽范围 daemon/UI 草案；与 v1 主线重叠，且部分安全和交付约定已变化。 |
| **实现方案冲突，需先整理** | [bootstrap-procfs-cli](../openspec/changes/bootstrap-procfs-cli/proposal.md) | 0/14 | 早期任务仍写 BusyBox shell/awk 采集，与当前 Rust 二进制方案冲突，不应作为独立实现指令。 |

百分比只表示 `tasks.md` 勾选比例，不代表功能成熟度、代码覆盖率或设备验收结果。整理旧 change 前先对照 v1 foundation，不丢弃其独有约束。

## 规格该去哪看

- 当前能力域：[CLI](../openspec/specs/cli/spec.md) · [Daemon](../openspec/specs/daemon/spec.md) · [Metrics](../openspec/specs/metrics/spec.md) · [Frontend](../openspec/specs/frontend/spec.md)
- OpenSpec 变更列表：运行 `openspec list --changes`
- 规格目录只有 `collector` 当前使用 OpenSpec 可识别的 `Requirement` 结构；CLI、daemon、metrics、frontend 的正文虽有人类可读的行为定义，但 dashboard 显示 0 requirements。要让可视工具准确统计，后续需在不改变语义的前提下整理这些规格格式。
- [OpenSpec 入口说明](../openspec/README.md)
