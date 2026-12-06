# Linux 子系统结构审核

> **状态：拓扑图已撤下。** 本页记录待核对的子系统范围；当前不提供图形稿。

[查看子系统结构事实与指标边界](ascii-review.md)

核对范围包含 Scheduler / CPU、Memory / VM、VFS / Filesystem、Block I/O、Networking、IRQ / SoftIRQ。具体结构事实、指标范围和 procfs 边界分别记录在[结构核对说明](ascii-review.md)、[存储与网络说明](architecture-review.md)和[指标归属表](metric-ownership.md)。

未来拓扑图的节点只表示资源、设备、组件或数据容器；有向连线只表示数据类型和流向，不表示操作步骤。通用结构不代表当前设备实例拓扑，也不代表 ProcFace 能直接观测其容量或活动。
