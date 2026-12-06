# 前端规格

## 目的

提供独立发布的极简静态网页，用于连接 ProcFace daemon 实时分析。网页不要求随 daemon 部署，设备不负责保存网页历史，浏览器负责当前会话数据。

## Requirements

### Requirement: 极简视图

UI MUST 只提供三类主要视图：

1. 指标图表：当前值、单位、时间戳和短期趋势；
2. 类似 top 的可排序表：当前用户进程或选定实体；
3. 显式选择 PID 后的单进程详情视图。

首版 MUST NOT 提供 dashboard builder、告警中心、账号系统、日志查看器或任意查询编辑器。

### Requirement: 本地会话历史

前端 MUST 使用 IndexedDB 或等价的浏览器本地存储保存会话样本。daemon 不得依赖长期内存历史。历史按设备和会话隔离。

### Requirement: 断链标记

前端 MUST 记录连接、断开和重连事件。图表 MUST 显示断链间隔，不得跨断链插值。导出文件 MUST 保留断链标记和时间戳。

### Requirement: 导出

前端 MUST 将选定的本地数据导出为 TSV、CSV 和 JSON。导出在浏览器/开发机本地完成，不触发设备写文件。

### Requirement: 鉴权

网页 MUST 在读取设备数据前请求 token，并通过 `Authorization: Bearer <token>` 发送。token MUST 只保存在页面内存中，不得进入 URL、IndexedDB、导出文件或日志。

### Requirement: 静态交付

UI MUST 不依赖 CDN、运行时包管理器、外部字体或其他网络服务；唯一网络依赖是用户配置的 ProcFace API。前端作为独立单体 HTML 文件从项目 GitHub 发布，网页启动时 MUST 允许用户填写 daemon IP、端口和 token。daemon 不负责提供网页文件。GitHub 发布文件 MUST 将 HTML、CSS、JavaScript 和图表逻辑全部内嵌，下载后可离线打开。

### Requirement: 外部监控兼容

Grafana 等外部监控系统 SHOULD 通过 daemon 的 Prometheus `/metrics` 端点接入。ProcFace 前端不依赖 Grafana，也不要求设备运行 Prometheus。

### Requirement: 进程数据展示

前端 MUST 对后端提供的进程样本执行用户筛选、PID 筛选、CPU/内存/I/O 排序和 Top 数量截断；默认显示前 16 个进程。线程展开由前端控制。后端只负责按照采集范围读取和推送原始进程样本。

### Requirement: 实时连接

前端 MUST 使用 /api/v1/stream 的 SSE 接收实时样本，断线后 MUST 自动重连并记录断链区间。前端不得使用原生 EventSource 拼接 token 到 URL；应使用可设置 Authorization header 的 fetch 流式实现。

### Requirement: Linux 子系统性能数据流图

前端 MUST 提供 Linux 子系统级性能概览，并允许进入单个子系统的分层结构图。概览只显示子系统状态和少量摘要指标；子系统图 MUST 使用节点表示有 procfs 数据来源的实体或数据结构，并用有方向连线表示这些实体之间有依据的数据流向。每个节点 MUST 标注对应的 procfs 来源、统计范围和当前采集状态。指标 MUST 按系统、CPU、IRQ、网络接口或块设备等统计范围放在对应节点或旁侧汇总区域；只有接口本身有直接计数时，连线才显示数值。子系统图的节点、连线和旁侧汇总 MUST NOT 绑定或显示任何单进程指标；`process.*`、`trace.*` 及其他以 PID/TID 为统计范围的指标仅属于独立的进程/Trace 视图。没有对应 procfs 指标或明确只读元数据的用户空间操作、内核内部结构 MUST NOT 作为节点、队列符号或占位内容加入图中；不得借用上下游指标充当自身或接口吞吐。

ASCII 审核稿和最终子系统图中的实体/数据结构 MUST 对应到 procfs 可读取的指标或明确的只读 procfs 元数据，并标注数据来源、统计范围与实现状态。没有对应 procfs 数据的内核内部结构 MUST NOT 作为节点、队列符号或占位内容加入图中。procfs 元数据（例如挂载清单）与性能指标 MUST 明确区分；只读文件可提供元数据不代表它能提供性能计数。

首版 MUST 提供 Scheduler、Memory、VFS/Filesystem、Block I/O、Networking 和 IRQ/SoftIRQ 六个子系统入口；进程/Trace 保持独立入口。不可用子系统仍须保留入口并显示等待、缺失或具体状态原因。用户进入子系统图后，必须能够返回总览，且切换不得停止 SSE、清除 IndexedDB 历史或停止 Trace。

### Requirement: 前端静态图定义

组件、连线、布局、显示名称和 metric ID 绑定 MUST 由单体 HTML 前端静态维护。daemon MUST NOT 提供或解释组件图定义；前端 MUST 只使用统一 metrics schema 中的 metric、entity、unit 和 status 填充图形。新增或调整图布局不得要求 daemon 或 API 增加架构图接口。

六张子系统图 MUST 共用结构图例：圆角矩形表示组件或设备、连续矩形表示队列，链表、集合/位图、映射/索引、树与环形描述符队列各有统一且可区分的符号。只有 procfs 明确提供该队列、链表或映射对应数据时才能加入相应符号；符号 MUST NOT 暗示 procfs 未提供的容量、占用或活动值。

### Requirement: 节点和接口指标状态

图中绑定指标的节点或连线 MUST 显示当前值、单位和状态；绑定多个指标时 MUST 显示摘要值并允许点击查看既有指标图表。没有对应 procfs 数据来源的结构不得出现在图中，也不得用“未直接观测”占位；已有数据来源但当前不可读或不支持的指标，才显示 `unsupported`、`permission_denied`、`parse_error`、`stale`、`discontinuity`、`exited` 或 `incomplete` 等状态。缺失值不得渲染为零。图例 MUST 说明颜色含义，颜色不能是唯一状态信息。

### Requirement: 静态图交互与资源边界

图形 MUST 内嵌在单体 HTML 中，不依赖 CDN、图形库或 daemon 新接口。前端 MUST 支持节点和连线的鼠标及键盘选择、返回子系统总览，并复用现有历史、断链 gap、导出和 SSE 订阅。离线打开 HTML 时，布局、节点名称、图例和无数据占位必须可用；只有 daemon 连接和实时值需要网络访问。




### Requirement: Schema compatibility

前端 MUST 按 metrics 规格解析统一样本 schema，并根据 `status` 显示 unsupported、permission_denied、parse_error、exited、stale 和 discontinuity。前端不得把缺失值转换为零，也不得跨 discontinuity 或断链区间插值。

### Requirement: API version negotiation

单体 HTML MUST 在连接前读取 `/api/v1/capabilities`，比较自身支持的 API 主版本范围与 daemon 返回的 `api_compatibility.min_major`/`max_major`。仅当两个范围有交集且包含 daemon 当前 `api_version` 时才允许继续请求；版本不兼容时 MUST 禁止后续数据请求，并显示当前 daemon 版本、前端版本和推荐匹配版本；前端不得尝试猜测字段或降级解析未知主版本。

前端 MUST 在单体 HTML 中声明 `supported_api_major_min` 和 `supported_api_major_max`。协商成功后，所有请求固定使用协商出的 `/api/v<major>/` 路径；协商失败时不得尝试其他主版本或猜测字段。

### Requirement: 前端必须让 P1 指标和 Trace 可分析

前端 MUST 展示 PSI、中断和 softirq 的可用时间序列，并在状态异常时显示 unsupported、permission_denied、stale、discontinuity 或 incomplete。Trace 页面 MUST 将结构化字段按内存、调度、I/O、文件描述符和线程分组，并与总览图表共享 uptime 时间轴。前端 MUST 保留现有历史 IndexedDB、断链 gap、不跨 gap 连线、导出和 Trace 重连停止行为。

### Requirement: Bounded history status

前端 MUST 显示 daemon 返回的实际历史窗口跨度、淘汰或超大批次造成的 gap，以及普通采集或 trace 批次的 `complete` 状态。`history_seconds` 只能作为窗口上限展示，不得显示为已保证的历史时长。当最新批次因字节预算无法进入历史缓存但仍通过实时旁路发布时，前端 MUST 明确标记“实时已接收、历史未保存”，不得把该批次伪装成可回看的连续历史。

#### Scenario: 总览发现压力后进入 Trace
- **WHEN** 用户在 PSI 或中断图表发现异常并从进程列表选择 PID
- **THEN** 前端切换到 Trace，保留总览历史，并显示该 PID 在相同 uptime 区间的 CPU、内存和 I/O 数据

#### Scenario: Trace 字段部分不可读
- **WHEN** 某个结构化字段状态为 permission_denied 或 skipped_expensive
- **THEN** 前端在对应分组显示状态原因，不把字段渲染为零，并继续显示其他分组

#### Scenario: 时间线存在断链
- **WHEN** SSE 序号缺失或 series 超出 daemon 窗口
- **THEN** 系统和 Trace 图表保留 gap 标记，曲线不跨 gap 插值，历史导出包含断链记录
