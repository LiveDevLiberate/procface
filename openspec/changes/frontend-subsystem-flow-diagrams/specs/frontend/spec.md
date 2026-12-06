# Spec Delta

## MODIFIED Requirements

### Requirement: Linux 子系统性能数据流图

前端 MUST 提供 Linux 子系统级性能概览，并允许进入单个子系统的分层结构图。概览只显示子系统状态和少量摘要指标；子系统图 MUST 使用节点表示有 procfs 数据来源的实体或数据结构，并用有方向连线表示这些实体之间有依据的数据流向。每个节点 MUST 标注对应的 procfs 来源、统计范围和当前采集状态。指标 MUST 按系统、CPU、IRQ、网络接口或块设备等统计范围放在对应节点或旁侧汇总区域；只有接口本身有直接计数时，连线才显示数值。子系统图的节点、连线和旁侧汇总 MUST NOT 绑定或显示任何单进程指标；`process.*`、`trace.*` 及其他以 PID/TID 为统计范围的指标仅属于独立的进程/Trace 视图。没有对应 procfs 指标或明确只读元数据的用户空间操作、内核内部结构 MUST NOT 作为节点、队列符号或占位内容加入图中；不得借用上下游指标充当自身或接口吞吐。

ASCII 审核稿和最终子系统图中的实体/数据结构 MUST 对应到 procfs 可读取的指标或明确的只读元数据，并标注数据来源、统计范围与实现状态。性能指标 MUST 来自 procfs；运行时块设备、分区及 sysfs 明确导出的设备关系 MAY 使用只读 sysfs inventory 元数据。没有对应数据来源的内核内部结构 MUST NOT 作为节点、队列符号或占位内容加入图中。procfs/sysfs 元数据与性能指标 MUST 明确区分；只读文件可提供元数据不代表它能提供性能计数。

子系统图中的组件、子功能、设备或数据结构可以嵌套，但每个节点 MUST 对应 procfs 可读取指标或明确只读元数据。存储图的运行时块设备、分区及其 sysfs 明确导出的关系 MAY 由只读 sysfs inventory 提供；其他运行时属性仅在存在明确数据源时才能显示。内核版本、配置、驱动及运行时选择仅在 procfs 或明确只读元数据提供对应数据时才能作为图中分支；无对应来源的内部结构 MUST NOT 为了补全 Linux 架构而加入。静态结构 MUST NOT 被解释为当前设备已启用该组件或路径。

#### Scenario: 总览显示子系统
- **WHEN** 前端已完成 capabilities 协商并收到系统样本
- **THEN** 前端显示可用的 Scheduler、Memory、VFS/Filesystem、Block I/O、Networking 和 IRQ/SoftIRQ 子系统入口，并为不可用子系统显示状态原因；进程/Trace 保持独立入口

#### Scenario: 进入子系统图
- **WHEN** 用户选择 Networking 子系统
- **THEN** 前端打开 Networking 数据流图，显示网络组件节点、组件内部指标和组件间接口指标，并保留总览与历史会话状态

#### Scenario: Trace 与子系统图同时运行
- **WHEN** 单 PID Trace 正在运行，且用户进入任意子系统图
- **THEN** 子系统图的节点、连线、旁侧汇总和详情只使用非单进程指标；Trace 继续采集，其数据只在独立进程/Trace 视图显示

#### Scenario: 存储图只包含 procfs 可识别实体
- **WHEN** 存储子系统的内部结构没有对应 procfs 指标或只读元数据
- **THEN** 该结构不得作为节点或占位内容出现；`/proc/diskstats` 和 `/proc/net/dev` 的数据只归属各自块设备或网络接口，不得标成 target、namespace、LUN 或中间接口指标

### Requirement: 前端静态图定义

组件、连线、布局、显示名称和 metric ID 绑定 MUST 由单体 HTML 前端静态维护。daemon MUST NOT 提供或解释组件图定义；前端 MUST 只使用统一 metrics schema 中的 metric、entity、unit 和 status 填充图形。

六张子系统图 MUST 共用结构图例：圆角矩形表示组件或设备、连续矩形表示队列，链表、集合/位图、映射/索引、树与环形描述符队列各有统一且可区分的符号。只有 procfs 明确提供该队列、链表或映射对应数据时才能加入相应符号；符号 MUST NOT 暗示 procfs 未提供的容量、占用或活动值。

图中的关键 Linux 术语 MUST 提供简短的上下文解释，并链接到中英双语静态术语专题页。解释 MUST 覆盖术语在图中所指的组件或结构、它与相邻组件的关系，以及相关 procfs 数据能否直接观测该对象；不得将关联指标误写为组件自身指标。术语说明 MUST 支持鼠标 hover、键盘 focus 和触屏操作，hover 不得成为唯一访问方式。完整实现细节放在专题页，不得用长段落挤占结构图节点。

存储图 MUST 体现接近 Linux storage stack 参考图的内部结构细节，包括 VFS/文件系统、页缓存、块层及适用时的设备映射、驱动和物理设备；LIO（SCSI target）与 `nvmet`（NVMe target）MUST 作为不同 target 分支表达，并按传输和后端条件展开。图必须区分直接指标与相邻层的相关指标；后端设备或网络接口的计数不得被标成 target 自身计数。其他子系统图也 MUST 按各自正式 Linux 结构展开，不要求复制存储子系统的层次。

#### Scenario: 后端不提供架构图
- **WHEN** daemon 只返回标准指标和 capabilities，不返回架构图描述
- **THEN** 前端仍能渲染内置子系统图，并根据可用 metric 显示数据或状态占位

#### Scenario: 新增前端图布局
- **WHEN** 发布新版本前端增加 VFS 子系统图布局
- **THEN** 不需要升级 daemon 或修改 API，只要绑定的 metric ID 在兼容范围内即可运行

#### Scenario: 查看图中术语解释
- **WHEN** 用户 hover、键盘聚焦或触屏点击子系统图中的关键术语
- **THEN** 前端显示简短上下文解释和专题页链接；该交互不改变图形位置、采集连接、历史数据或 Trace 状态

#### Scenario: 阅读术语专题说明
- **WHEN** 用户打开术语专题页
- **THEN** 用户可切换中英文说明，并查看术语对应组件的结构职责、相关数据路径和 procfs 可观测边界

### Requirement: 节点和接口指标状态

图中绑定指标的节点或连线 MUST 显示当前值、单位和状态；绑定多个指标时 MUST 显示摘要值并允许查看详情。没有对应 procfs 数据来源的结构不得出现在图中，也不得用“未直接观测”占位；已有数据来源但当前不可读或不支持的指标，才显示 `unsupported`、`permission_denied`、`parse_error`、`stale`、`discontinuity`、`exited` 或 `incomplete` 等状态。缺失值不得渲染为零。图例 MUST 说明颜色含义，颜色不能是唯一状态信息。

#### Scenario: 块设备吞吐归属
- **WHEN** Block I/O 图收到某块设备实体的 `disk.read_bytes_per_second` 和 `disk.write_bytes_per_second`
- **THEN** 对应设备节点显示吞吐值和 bytes/second 单位，点击后显示该实体的短期趋势；没有 procfs 数据来源的 VFS-to-Block 内部路径不作为节点、连线或“未直接观测”占位加入图中

#### Scenario: 指标不支持
- **WHEN** 组件绑定的 metric 状态为 `unsupported`
- **THEN** 组件保留在图中但显示 unsupported 和原因，不显示伪造的数值或零值

### Requirement: 静态图交互与资源边界

图形 MUST 内嵌在单体 HTML 中，不依赖 CDN、图形库或 daemon 新接口。前端 MUST 支持节点/连线选择、返回子系统总览、缩放或等价的可读性操作，并复用现有 IndexedDB、断链 gap、历史导出和 SSE 订阅。切换图形视图不得停止采样、清除历史或停止 Trace。

术语专题页 MUST 作为静态文档随文档站发布；术语的简短解释 MUST 随单体 HTML 内嵌，离线打开时仍可查看，不得要求前端联网获取提示内容。文档链接可在新标签页打开，不得中断 daemon 连接或清除前端会话状态。

#### Scenario: 图形视图切换
- **WHEN** 用户从子系统图切换到指标图表或 Trace
- **THEN** 当前 SSE 连接、普通历史和活动 Trace 保持不变，返回数据流图时保留上次视图位置或默认布局

#### Scenario: 单体 HTML 离线打开
- **WHEN** 用户直接打开下载的单体 HTML
- **THEN** 图形布局、节点名称、图例和无数据占位可以正常显示；只有连接 daemon 和实时值需要网络访问
