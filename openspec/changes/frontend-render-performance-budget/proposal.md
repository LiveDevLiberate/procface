# Proposal

## Why

ProcFace 前端同时处理实时图表、进程表、Trace 字段、六张子系统 SVG，以及计划中的 Mirror procfs 树。当前“每个实体序列一个 canvas、每个序列保留 600 点、显示全部指标”没有可执行的渲染上限，实体数量增加时会先耗尽浏览器 CPU、DOM 和内存；需要在继续增加指标前冻结前端资源预算，并用实测数据决定是否需要 GPU 路径。

## What Changes

- 为实时图表、进程表、Trace、子系统拓扑和 Mirror procfs 规定可测量的 DOM、序列、点数、重绘和内存上限。
- 增加前端性能状态和基准场景，区分数据接收、解码、布局、绘制和浏览器本地历史写入成本。
- 图表采用有界序列、环形历史和按像素宽度降采样；进程表、Trace 字段和 Mirror 目录采用懒加载或虚拟化。
- 保持六张静态子系统 SVG 的规模固定；节点和连线不进入通用图表渲染预算。
- 默认继续使用原生 Canvas 2D/SVG。WebGL、OffscreenCanvas 或 Worker 只在目标浏览器实测未达到预算时作为可选优化，不改变 API v1 和单体 HTML 交付。
- “显示全部数值指标”改为受预算约束的分批/虚拟视图，不得一次性创建不受限的 canvas 或 DOM 节点。

## Capabilities

### New Capabilities

无。性能边界属于现有前端能力的行为约束。

### Modified Capabilities

- `frontend`: 增加多实体渲染、Mirror procfs 懒加载和 GPU 选择的性能要求。

## Impact

影响 `web/procface-web.html`、前端浏览器测试、性能基准脚本和中文文档。默认采样间隔、SSE/JSONL/TSV 协议、API v1、daemon 采集策略和静态网页交付保持不变；不新增运行时图形库或设备端依赖。
