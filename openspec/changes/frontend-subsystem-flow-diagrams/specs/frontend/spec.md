# Spec Delta

## ADDED Requirements

### Requirement: Linux 子系统性能数据流图

前端 MUST 提供 Linux 子系统级性能概览，并允许进入单个子系统的分层结构图。概览只显示子系统状态和少量摘要指标；子系统图 MUST 使用节点表示正式 Linux 组件、使用有方向连线表示可能的数据路径。指标 MUST 按系统、CPU、IRQ、网络接口或块设备等统计范围放在对应节点或旁侧汇总区域；只有接口本身有直接计数时，连线才显示数值。子系统图的节点、连线、旁侧汇总和详情跳转 MUST NOT 绑定或显示任何单进程指标；`process.*`、`trace.*` 及其他以 PID/TID 为统计范围的指标仅属于独立的进程/Trace 视图。图中可以有表示用户空间的结构节点，但不得在该节点填入单进程数值。未直接观测的结构层不得借用上下游指标充当自身或接口吞吐。

子系统图 MUST 展开到能表达真实 Linux 内部组件层次和数据路径的细节，结构深度以 Linux storage stack 参考图为准，不得停留在“应用、子系统、设备”的抽象概览。组件、子功能、设备和后端关系可以嵌套；内核版本、配置、驱动及运行时选择相关的分支 MUST 标记为可选或条件路径。静态结构 MUST NOT 被解释为当前设备已启用该组件或路径。

#### Scenario: 总览显示子系统
- **WHEN** 前端已完成 capabilities 协商并收到系统样本
- **THEN** 前端显示可用的 Scheduler、Memory、VFS/Filesystem、Block I/O、Networking 和 IRQ/SoftIRQ 子系统入口，并为不可用子系统显示状态原因；进程/Trace 保持独立入口

#### Scenario: 进入子系统图
- **WHEN** 用户选择 Networking 子系统
- **THEN** 前端打开 Networking 数据流图，显示网络组件节点、组件内部指标和组件间接口指标，并保留总览与历史会话状态

#### Scenario: Trace 与子系统图同时运行
- **WHEN** 单 PID Trace 正在运行，且用户进入任意子系统图
- **THEN** 子系统图的节点、连线、旁侧汇总和详情只使用非单进程指标；Trace 继续采集，其数据只在独立进程/Trace 视图显示

#### Scenario: 存储图展示 target 子系统和观测边界
- **WHEN** 存储子系统图包含 LIO、`nvmet`、文件系统后端、块设备后端或网络传输分支
- **THEN** 前端按正式组件关系展示对应的传输入口、target core、后端与下游路径，并标明条件分支；无 procfs 直接指标的 LIO/`nvmet` 组件标为“未直接观测”，不得把 `/proc/diskstats` 或 `/proc/net/dev` 的值显示成 target、namespace、LUN 或中间接口指标

### Requirement: 前端静态图定义

组件、连线、布局、显示名称和 metric ID 绑定 MUST 由单体 HTML 前端静态维护。daemon MUST NOT 提供或解释组件图定义；前端 MUST 只使用统一 metrics schema 中的 metric、entity、unit 和 status 填充图形。

六张子系统图 MUST 共用结构图例：圆角矩形表示组件或设备、连续矩形表示队列，链表、集合/位图、映射/索引、树与环形描述符队列各有统一且可区分的符号。图例 MUST 说明符号仅表示结构；没有直接指标的队列、链表或映射不得显示推算的容量、占用或活动值。

存储图 MUST 体现接近 Linux storage stack 参考图的内部结构细节，包括 VFS/文件系统、页缓存、块层及适用时的设备映射、驱动和物理设备；LIO（SCSI target）与 `nvmet`（NVMe target）MUST 作为不同 target 分支表达，并按传输和后端条件展开。图必须区分直接指标与相邻层的相关指标；后端设备或网络接口的计数不得被标成 target 自身计数。其他子系统图也 MUST 按各自正式 Linux 结构展开，不要求复制存储子系统的层次。

#### Scenario: 后端不提供架构图
- **WHEN** daemon 只返回标准指标和 capabilities，不返回架构图描述
- **THEN** 前端仍能渲染内置子系统图，并根据可用 metric 显示数据或状态占位

#### Scenario: 新增前端图布局
- **WHEN** 发布新版本前端增加 VFS 子系统图布局
- **THEN** 不需要升级 daemon 或修改 API，只要绑定的 metric ID 在兼容范围内即可运行

### Requirement: 节点和接口指标状态

图中绑定指标的节点或连线 MUST 显示当前值、单位和状态；绑定多个指标时 MUST 显示摘要值并允许查看详情。无直接指标的正式结构节点或连线 MUST 标明“未直接观测”，不能将其误报为采集状态 `unsupported`。已有指标的 unsupported、permission_denied、parse_error、stale、discontinuity、exited 和 incomplete MUST 使用可区分的文字或颜色状态，缺失值不得渲染为零。图例 MUST 说明颜色含义，颜色不能是唯一状态信息。

#### Scenario: 块设备吞吐归属
- **WHEN** Block I/O 图收到某块设备实体的 `disk.read_bytes_per_second` 和 `disk.write_bytes_per_second`
- **THEN** 对应设备节点显示吞吐值和 bytes/second 单位，点击后显示该实体的短期趋势；VFS-to-Block 连线仅表示结构路径并标明未直接观测

#### Scenario: 指标不支持
- **WHEN** 组件绑定的 metric 状态为 `unsupported`
- **THEN** 组件保留在图中但显示 unsupported 和原因，不显示伪造的数值或零值

### Requirement: 静态图交互与资源边界

图形 MUST 内嵌在单体 HTML 中，不依赖 CDN、图形库或 daemon 新接口。前端 MUST 支持节点/连线选择、返回子系统总览、缩放或等价的可读性操作，并复用现有 IndexedDB、断链 gap、历史导出和 SSE 订阅。切换图形视图不得停止采样、清除历史或停止 Trace。

#### Scenario: 图形视图切换
- **WHEN** 用户从子系统图切换到指标图表或 Trace
- **THEN** 当前 SSE 连接、普通历史和活动 Trace 保持不变，返回数据流图时保留上次视图位置或默认布局

#### Scenario: 单体 HTML 离线打开
- **WHEN** 用户直接打开下载的单体 HTML
- **THEN** 图形布局、节点名称、图例和无数据占位可以正常显示；只有连接 daemon 和实时值需要网络访问
