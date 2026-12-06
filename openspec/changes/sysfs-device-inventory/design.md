# Design

## Context

参见 [proposal.md](proposal.md) 的动机和 [daemon/frontend delta specs](specs/) 的可观察行为。现有性能采集以 `/proc/diskstats` 的 major:minor、名称和累计计数为输入；子系统图定义在独立前端中，daemon 不提供图结构。sysfs 在裁剪版设备上可能未挂载或不完整，因此设备发现是增强能力，不是 daemon 启动条件。

## Goals / Non-Goals

**Goals:**

- 让前端获得有界、可刷新的块设备 inventory，并把设备元数据与现有 diskstats entity 稳定关联。
- 使用明确的 sysfs ABI 关系，不从设备名、总线推测或指标值反推拓扑。
- 保持旧客户端可用，sysfs 故障与慢扫描不阻塞指标采样。

**Non-Goals:**

- 不扫描所有 Linux 设备类别；首版只发现块设备与分区。
- 不获取序列号、WWN、挂载文件内容、SMART 数据或设备专用调试接口。
- 不把 sysfs 设备树或 slaves/holders 关系解释为每个 I/O 实际经过的因果路径。
- 不改变 CLI 的 procfs 采集能力或 `/proc/diskstats` 指标语义。

## Decisions

- **发现来源**：从固定的 `/sys/block` 入口遍历块设备，读取标准 `dev`、`size`、`partition` 等只读属性；以 `slaves/` 和 `holders/` 中可解析的链接记录块设备 stacking 关系。目录和链接目标必须解析/约束在 `/sys` 下，不接受请求传入路径。未提供属性时保留未知，不按名称猜类型。
- **procfs 降级**：sysfs 不可用时，从最近 `/proc/diskstats` 快照建立仅含 major:minor 和 kernel name 的实体清单。该清单的 `type` 和拓扑为 unknown；不能用 diskstats 名称推断物理设备、分区或父子关系。
- **身份与连接**：inventory 的稳定设备键采用 major:minor。和 `/proc/diskstats` 同一 major:minor 的 entity 才能关联 `disk.*`；display name 可随设备重命名，不能作为主键。分区父级与 block stacking 使用不同的关系类型。
- **服务接口**：新增受现有 Bearer 鉴权/CORS 中间件保护的 `GET /api/v1/devices`，返回 `status`、`observed_uptime_s`、`devices`、`relations` 和诊断摘要。`/api/v1/capabilities` 增加 inventory available/status/refresh interval。接口故障以有状态的 200 快照报告能力不足，认证失败仍沿用统一 401 行为。新字段对 v1 客户端保持向后兼容。
- **刷新**：daemon 启动后立即做一次扫描，默认每 10 秒刷新；`--device-scan-interval` 可设为 1 到 3600 秒。sysfs 遍历在有界后台任务中执行，单轮超时/失败只令 inventory 状态 degraded/partial，不阻塞主采样、HTTP 请求或 SSE。每轮最多接纳 4096 个设备实体，inventory 响应限制为 1 MiB；超限时返回已读部分并标记 incomplete，不静默声称完整。
- **前端更新**：前端连接成功和重连后拉取一次 `/api/v1/devices`，之后按 capabilities 的 refresh interval 有界轮询。设备出现/消失只更新 Physical Devices 区，不重置指标历史、SSE 或 Trace。拓扑关系用独立的关系视觉；只有经由既有 metric source 确认的性能指标才绑定到设备节点。
- **数据最小化**：API 只暴露 kernel name、major:minor、可读扇区数、类型、来源、状态及规范化关系；不返回原始 sysfs 路径、序列号、WWN 或任意属性文件内容。inventory 只在 RAM 中保留当前快照。

替代方案：仅解析 `/proc/diskstats` 最简单，但不能识别分区和明确 stacking 关系；调用 `lsblk`/udev 依赖设备上的外部命令和服务；按设备名规则分类不可靠。因此选择固定 sysfs ABI 读取并保留 procfs-only 降级。

## Risks / Trade-offs

- [sysfs 属性与链接因内核/驱动配置不同而缺失] → 字段逐项可选，状态标记 partial/unknown；缺字段不失败整个扫描。
- [设备热拔插发生在扫描期间] → 扫描按快照语义处理；遇到 ENOENT 的条目跳过并标记 partial，下轮重建完整快照。
- [设备名或 major:minor 在重启/重连后变化] → 每个快照更新 metadata；major:minor 只在当前启动/设备生命周期内用于联结，不作为跨启动持久 ID。
- [父子设备结构容易被误读成性能因果] → API 和 UI 分别标识 `partition_of`、`slave_of`、`held_by`，图例说明它们是内核暴露的结构关系，不表示每次 I/O 的实际路径。
- [大型设备清单造成额外资源使用] → 固定根目录、单轮超时、实体数量和响应大小上限；超限显式 incomplete，不扩大采样线程预算。

## Migration Plan

1. 先实现只读 inventory 模型、能力状态和 `/api/v1/devices`，保留现有 API 字段与指标协议。
2. 前端独立接入 snapshot，sysfs 不可用时保持现有 procfs 设备展示。
3. 若新接口出现问题，可停止调用 `/api/v1/devices` 或回退前端文件；核心采集和既有 API 无需迁移或清理设备端数据。
