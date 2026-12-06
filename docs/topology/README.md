# ProcFace 子系统结构审核

> **状态：文档核对中。** 拓扑图已撤下；当前仅核对 Linux 结构事实、数据类型、资源归属和 procfs 观测边界。

审核入口：

1. [子系统结构事实与指标边界](ascii-review.md)
2. [指标归属、层次与数据流边界](metric-ownership.md)
3. [逐项静态指标分类表](metric-taxonomy.tsv)
4. [存储与网络结构核对说明](architecture-review.md)

存储栈图稿：[基于 Linux Storage Stack Diagram v6.9 的 ProcFace 观测审核图](linux-storage-stack-procface-review.svg)。它保留原结构与数据路径，编号标示 procfs 数据的归属和观测边界，仍待审核，不代表设备运行时拓扑。原图由 Werner Fischer / Thomas-Krenn Wiki 发布，改编图按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 授权；项目代码的 MIT 许可不适用于这份改编图。

核对范围包括 Scheduler / CPU、Memory / VM、VFS / Filesystem、Block I/O、Networking、IRQ / SoftIRQ。单进程和单线程指标不属于这些子系统的系统级资源视图。

审核只纳入有 procfs 数据来源的实体或数据结构，并注明来源、统计范围以及当前是否已实现采集。逐项指标归属见 `metric-taxonomy.tsv`，当前实现与 procfs 候选范围见 `metric-ownership.md`。没有 procfs 数据对应的内部结构不进入 ASCII 审核稿。

后续若重新制作拓扑图，节点只表示资源、设备、组件或数据容器；有向连线只表示数据流向，并标明数据类型。唤醒、调度、提交、完成等动作不作为图节点或连线标签。是否重画及其结构，待文档核对后另行确认。
