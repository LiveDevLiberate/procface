# Linux 子系统结构事实与指标边界

> **状态：文档核对中。** 所有拓扑图和 ASCII 图块已撤下。本文件只保留结构事实、指标归属和观测边界，不代表最终图稿。

**后续 ASCII 稿约束：** 只纳入能对应到 procfs 可读取指标或只读元数据的实体/数据结构，并注明 procfs 路径、数据类型、统计范围和当前实现状态。无对应 procfs 数据的内核内部结构不画、不作为占位节点；有向连线只表达已纳入实体间的数据流向，不标注动作。

本文件核对 Linux 通用结构，不描述 ProcFace 从设备自动发现的实例拓扑。范围包括 Scheduler / CPU、Memory / VM、VFS / Filesystem、Block I/O、Networking、IRQ / SoftIRQ；进程/Trace 是独立视图，不纳入这些系统级资源指标归属。完整字段归属见 [metric-ownership.md](metric-ownership.md) 和 [metric-taxonomy.tsv](metric-taxonomy.tsv)。

## 审核回执

下表是文档核对清单，不是图稿审核回执。每项保持待核对，直至内容确认。

| 子系统 | 审核范围 | 当前状态 |
| --- | --- | --- |
| Scheduler / CPU | 唤醒与 CPU 选择、每 CPU `rq` 内各调度类结构、抢占/切换、调度域迁移及指标统计边界 | 待审核 |
| Memory / VM | 页表、页缓存索引、buddy 链表、回收集合、swap 条件路径及全局指标边界 | 待审核 |
| VFS / Filesystem | path walk、mount tree、dentry 映射、address space、buffered/direct I/O 和非块后端分支 | 待审核 |
| Block I/O | LIO / `nvmet` target 分支、逻辑/叠层设备、blk-mq 软件/硬件队列、retry 链表、驱动 ring 与 `disk.*` 实体归属 | 待审核 |
| Networking | TX/RX、Socket、协议、路由映射、qdisc、net_device、NAPI、ring 及旁侧 IRQ/softirq | 待审核 |
| IRQ / SoftIRQ | IRQ domain 映射、handler 链表、pending 位图、类型映射、CPU 执行路径及禁止推断的关联 | 待审核 |

核对结论写入本表后，再决定是否需要新的拓扑图稿。单进程和 Trace 指标不参与这些系统级资源的归属。

## 跨子系统关系

文件系统可能不是块设备后端；换页和页缓存可能通过块层，网络接收可能经 IRQ/NAPI，也可能走轮询、虚拟接口或其他旁路。Scheduler / CPU 提供执行上下文，不是数据包或 bio 的固定中继资源。

## 1. Scheduler / CPU

`rq` 是每 CPU 的调度容器，不是单个 FIFO。每 CPU runqueue、调度类和调度域的具体结构依内核版本、配置与运行时策略而变；当前规划的 Linux 最低版本为 4.19，但这不表示后续描述的内部结构在所有目标内核上完全相同。唤醒时选择目标 CPU，跨 CPU 平衡和迁移另走调度域路径。调度类还包括 stop 类；较新内核可选 `sched_ext`。`SCHED_IDLE` 策略属于 fair 类，不等于每 CPU idle task。调度类顺序与具体可用类应按目标内核版本核对，不能只依据 `/proc` 指标推断。

当前指标目录不记录内核编译时启用的调度器功能。`/proc/config.gz` 只有在内核配置启用相应选项时才存在，不能作为所有目标设备的保证；模块是否加载和运行时是否使用某种调度路径也不能替代编译配置。若要覆盖编译功能，需单独定义来源、权限、缺失语义和展示方式。

`cpu.running` 和 `load.running` 是全系统可运行线程汇总，不是某个 CPU `rq` 的长度；`cpu.blocked` 统计等待 I/O 的任务，不代表所有睡眠任务；`load.1m` 也不是当前队列深度。`cpu.context_switches*`、`cpu.forks*` 是系统事件计数，不能归到某个 CPU 的一次切换或任务创建；`/proc/stat` 的 `processes` 统计自启动以来创建的进程和线程，不只由 `fork()` 创建。`cpu.*` 的 CPU 时间分类可归属到相同 CPU entity 或系统总计，CPU PSI 仅作系统旁注。目前没有 per-rq 深度、各调度类运行时间、唤醒到运行延迟或迁移次数的直接指标，也不能从这些汇总值反推。EEVDF 从 Linux 6.6 起用于 fair class；目标内核的调度细节须按版本核对。[CFS 与调度类](https://docs.kernel.org/scheduler/sched-design-CFS.html)、[EEVDF](https://docs.kernel.org/scheduler/sched-eevdf.html)、[调度域](https://docs.kernel.org/scheduler/sched-domains.html)、[/proc/stat](https://docs.kernel.org/filesystems/proc.html)。

## 2. Memory / VM

页表映射、文件页缓存索引和空闲页链表是结构，当前没有对应长度/命中率。`memory.cached_bytes`、`memory.dirty_bytes` 和 `memory.writeback_bytes` 是全系统存量，不能填入一个文件映射；`vm.faults*` 也不能归给某一条分支。页缓存以文件索引查找缓存页，现代内核常用 folio/XArray；较旧内核的内部表示可能不同。buddy 分配器按 order 管理空闲区域。[页缓存](https://docs.kernel.org/mm/page_cache.html)、[物理内存](https://docs.kernel.org/mm/physical_memory.html)。

## 3. VFS / Filesystem

路径查找与已打开文件的数据操作是不同入口，不强制串联。`mountinfo` 可列出 daemon 所在 mount namespace 可见的挂载实例及文件系统类型；`/proc/filesystems` 列出已注册类型，两者语义不能混为一张“当前挂载清单”。dentry cache、mount tree 和文件页缓存确有查找结构，但当前 ProcFace 没有 VFS、单文件系统、挂载点或这些映射的吞吐/命中率。`bio` 只代表本地块后端的条件路径；tmpfs、网络文件系统等不能硬接到块设备。[VFS](https://docs.kernel.org/filesystems/vfs.html)、[路径查找](https://docs.kernel.org/filesystems/path-lookup.html)。

## 4. Block I/O

虚拟/叠层设备与下层实体可能各自出现在 `/proc/diskstats`，不能由名称推断父子关系或相加。软件暂存队列是条件路径；硬件派发上下文是块层概念，驱动 ring 又是设备特定结构。blk-mq 文档明确描述软件/硬件队列及无法派发时的链表。`disk.in_flight` 是被统计设备的在途 I/O，不是任何 `Q` 或 `L` 的深度。`disk.read_*` 和 `disk.write_*` 只贴对应设备实体，不贴 bio、队列或 VFS-to-Block 连线。[blk-mq](https://docs.kernel.org/block/blk-mq.html)、[diskstats](https://docs.kernel.org/admin-guide/iostats.html)。

LIO 是 SCSI target 路径，`nvmet` 是 NVMe target 路径；二者是可选服务端入口，不是普通文件 I/O 的必经层。LIO 的 fabric、target core 和 backstore 类型，以及 nvmet 的 transport、core、subsystem/namespace 都应作为可嵌套结构表达；后端路径依配置分支。`tcm_loop` 与 `nvmet-loop` 是本机回环路径，不属于远端网络 transport。`/proc/diskstats` 只给块设备实体计数，`/proc/net/dev` 只给网络接口计数，均不能归因到 target、LUN、namespace 或其内部连线。进程 `/proc/PID/io` 也不能替代内核 target 计数。模块是否加载、target 是否配置、当前流量是否经过该路径是三种不同事实，静态图不能据此声称运行时实例已启用。[LIO target 配置](https://docs.kernel.org/target/scripts.html)、[NVMe target 配置接口](https://github.com/torvalds/linux/tree/master/drivers/nvme/target)。

## 5. Networking

RX/TX 是同一个接口的两个方向；`/proc/net/dev` 不能测 socket、IP、qdisc、NAPI 或 ring 的内部吞吐，也不能证明它们属于哪个进程。qdisc 可为 `noqueue`；物理网卡、virtio、veth 和 loopback 不能共用一条固定的 ring/IRQ 路径。协议和 socket 的 P1 指标仍只是待实现提案。[NAPI](https://docs.kernel.org/networking/napi.html)、[网络扩展](https://docs.kernel.org/networking/scaling.html)、[接口统计](https://docs.kernel.org/networking/statistics.html)。

## 6. IRQ / SoftIRQ

IRQ domain 的映射、IRQ action 链表及 pending 位图是结构；当前没有它们的大小或关联关系指标。一次 IRQ 不等于一次同类型 softirq，也无法把 NET_RX 计数归给某个网络接口。某些设备或虚拟路径不经硬件中断路径。[generic IRQ](https://docs.kernel.org/core-api/genericirq.html)、[IRQ domain](https://docs.kernel.org/core-api/irq/irq-domain.html)。

## 指标绑定审查

| 子系统 | 可关联实时数值的位置 | 仅结构、不得填数值的位置 |
| --- | --- | --- |
| Scheduler / CPU | `cpu.*` 的 CPU 时间字段贴相同 CPU entity 或总计；`load.*`、调度全局字段及 CPU PSI 放旁侧 | CPU 选择、各调度类的队列/树、调度域、pick-next 和切换箭头 |
| Memory / VM | `memory.*`、`vm.*`、memory PSI 放系统旁侧 | 页表、页缓存映射、buddy 链表、单次 fault/换页箭头 |
| VFS / Filesystem | 全系统缓存/脏页存量可作注明范围的旁注 | dcache、inode、文件系统实例、buffered/direct I/O 连线 |
| Block I/O | `disk.*` 贴相同块设备 entity；I/O PSI 放系统旁侧 | 设备映射、blk-mq 各队列/链表、驱动、连接线 |
| Networking | `network.*` 贴相同接口 entity；IRQ/softirq 仅旁注 | socket、协议、qdisc、NAPI、ring、连接线 |
| IRQ / SoftIRQ | IRQ+CPU、类型+CPU 的计数贴各自节点；CPU 时间贴 CPU/旁侧 | IRQ-to-softirq、IRQ-to-device、网络接口关联线 |

现有 `web/procface-web.html` 中的拓扑模型尚未按本轮文档核对结果确认，不应视为正式结构定义。后续如重新绘图，必须避免把进程聚合值放入系统级子系统、把设备计数绑定到中间连线，或将 runqueue 简化为 FIFO。
