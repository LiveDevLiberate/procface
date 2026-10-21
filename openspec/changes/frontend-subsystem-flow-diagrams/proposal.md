# Proposal

## Why

当前前端以指标卡片和时间序列为主，用户仍需自行把指标映射到 Linux 子系统和数据流。借鉴 profiler 的组件/接口性能图，在不增加 daemon 架构知识的前提下，让开发者能够按子系统观察组件内部指标和组件之间的接口指标。

## What Changes

- 在总览中增加 Linux 子系统摘要入口；进程/Trace 保持独立视图，不进入子系统图指标绑定。
- 为每个子系统提供独立的正式 Linux 结构图，内部层次深入到接近 Linux storage stack 参考图的组件、子功能、设备、前后端和条件路径；节点显示归属该组件的指标，仅有直接接口计数时连线才显示数值。
- 对内核版本、配置、驱动或运行时选择导致的可选分支明确标注条件；静态结构不表示目标设备或模块当前已启用。
- 保留无法从 procfs 直接观测的正式组件，并明确标记观测边界；不得将相邻设备或网络接口指标冒充为组件或接口自身指标。
- 使用前端内置的静态图定义和稳定 metric ID 绑定，不新增 daemon 架构图 API。
- 使用单体 HTML 内嵌 SVG/CSS/JavaScript 实现缩放、节点/连线选择、状态颜色和指标详情。
- 对 unsupported、permission_denied、stale、discontinuity 和缺失绑定提供明确显示。

## Capabilities

### New Capabilities

无。该能力属于独立前端的现有展示能力。

### Modified Capabilities

- `frontend`: 增加 Linux 子系统概览和组件数据流图要求。

## Impact

- 影响 `web/procface-web.html` 及前端浏览器测试。
- 不修改 daemon、API v1、采集器、紧凑协议或指标命名。
- 不增加外部 JavaScript/CSS 依赖；图形采用单体 HTML 内嵌 SVG。
