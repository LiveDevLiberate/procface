# 子系统结构核对：存储与网络

本文件核对存储与网络结构中的组件关系、数据流和指标边界。它不是内核调用栈、运行时自动发现的设备拓扑，也不能把所有 Linux 配置压成一条固定路径。存储基准场景是**本地块文件系统上的普通文件 I/O**；网络基准场景是**本机 TCP/UDP Socket 收发**。其他路径应作为条件分支单独说明，或明确标为未覆盖。

## 常见结构误读（历史图稿问题）

1. 存储图把“文件系统 → 页缓存 → 块层”画成固定串联。实际缓冲 I/O 使用文件的 `address_space`/页缓存，缓存未命中、脏页回写仍要通过文件系统的相应操作组织 I/O；direct I/O 则绕过通常的页缓存路径。页缓存不是独立替代文件系统的一站。
2. “页缓存 → 回写”不能表示所有缓存访问。只有脏数据等需要写出时才有写回；回写可异步发生，与触发该脏页的进程时间上分离。
3. 旧图的“上层请求队列 → 虚拟设备 → 下层请求队列”把设备叠层与 blk-mq 队列混为一谈。块设备可以叠加映射，映射后的 I/O 进入下层设备；**在具体设备的 blk-mq 中**，软件暂存队列是条件路径，硬件派发队列是另一种队列。`disk.in_flight` 不是这两个队列的深度。
4. 旧图把 `/proc/diskstats` 只放在最底部物理设备。它按**块设备实体**统计，实体可能是分区、虚拟块设备或下层设备；不应把这些实体默认相加或从名字推断父子关系。
5. 网络图把所有 RX 都画成“设备 → NAPI → IP → TCP/UDP → Socket”。这是本地交付的一个常见分支。桥接、IP 转发、AF_PACKET、虚拟接口、XDP 等可能绕开其中若干节点；并非每包都有 Socket 终点。
6. 网络图缺少驱动和网络层之间的二层接收分派，以及 TX 从 IP 到邻居/二层封装、qdisc、接口发送的关系。Netfilter 也不是一个处于固定单点的方框。
7. `/proc/net/dev` 只提供接口级计数。它不能给 TCP、IP、qdisc、NAPI、DMA ring 或特定进程的箭头标吞吐；`/proc/softirqs` 的 `NET_RX`/`NET_TX` 仍是按类型和 CPU 汇总。

## 存储数据路径的适用范围

以下说明针对本地块文件系统上的普通文件数据路径。tmpfs、网络文件系统、原始块设备访问和不同驱动模型不共享同一条完整路径。具体内核版本、文件系统和驱动会改变中间实现，不应把某个具体函数视为所有设备的必经点。

指标落点：`memory.cached_bytes`、`memory.dirty_bytes`、`memory.writeback_bytes` 和 `vm.*` 是系统级值；每一个 `disk.*` 属于相应**块设备实体**，可分别统计虚拟层和下层设备，但当前 ProcFace 无法可靠建立二者映射。`pressure.*` (`entity=io`) 也是系统资源压力，不属于某块设备。procfs 未提供统计的 VFS-to-Block 内部接口不进入 ASCII 图。单 PID 的 `process.io.*` 只放在独立进程/Trace 视图，不进入存储子系统图。

## SCSI / NVMe target 分支

Linux Storage Stack 参考图中的 LIO 与 `nvmet` 是两种不同协议的存储 target 服务端路径，不属于普通应用访问本地文件时必经的层。当前通用 procfs 采集没有 target/LUN/namespace 级性能计数，因此这些内部 target 结构不进入本项目的 ASCII 指标图：

两者应作为依配置启用的可选结构。LIO 需区分远端 fabric 前端、本机 `tcm_loop`、target core 与 `fileio`、`iblock`、`pscsi` 等后端；`nvmet` 需区分远端 transport、本机 `nvmet-loop`、target core 与 namespace 后端。procfs 不能提供通用的 target/LUN/namespace 命令数、字节数、延迟或队列深度。`/proc/diskstats` 只统计其块设备 entity，`/proc/net/dev` 只统计其网络接口 entity；二者不能反向归因到某个 LIO/nvmet target。`/proc/modules` 即使能看到模块名，也只能说明模块加载，不能证明 target 已配置或正在承载 I/O。

## 网络数据流的适用范围

RX 的二层分派可能进入桥接，IP 层可能进入转发，两者都不必进入本地 Socket。AF_PACKET、XDP、隧道、虚拟设备和环回还有不同旁路；描述数据路径时应将其标为条件分支或未覆盖路径。qdisc 可能采用 `noqueue` 等形式，不能假定每个接口都有实际排队行为。

指标落点：`network.rx_*` 和 `network.tx_*` 都属于 `/proc/net/dev` 中**同一个接口实体**。RX/TX 方向可分开展示，但不得画成两块不同设备。`softirq.count_per_second` 的 `NET_RX`/`NET_TX` 与 `interrupts.count_per_second` 是 IRQ/CPU 范围的数据；不能对应到某个接口或 NAPI 实例。协议统计虽有 procfs 候选来源，但尚未实现，不进入当前图稿。

## 绘图约束

- 节点表示资源、设备、组件或数据容器；不表示动作。
- 有向连线只表示数据流向，并标明数据类型；连线不能借用上下游指标值。
- 实线表示基准数据路径，虚线表示条件数据路径。
- 圆角矩形可嵌套表示已确认的包含关系；结构不代表设备当前已启用或被采集器发现。
- 队列等数据结构符号只表示类型，不表示容量、占用或活动。

依据：[VFS](https://docs.kernel.org/filesystems/vfs.html)、[Page Cache](https://docs.kernel.org/mm/page_cache.html)、[blk-mq](https://docs.kernel.org/block/blk-mq.html)、[diskstats 字段](https://docs.kernel.org/admin-guide/iostats.html)、[NAPI](https://docs.kernel.org/networking/napi.html)、[网络接收扩展](https://docs.kernel.org/networking/scaling.html)、[Linux Bridge](https://docs.kernel.org/networking/bridge.html)、[网络接口统计](https://docs.kernel.org/networking/statistics.html)。
