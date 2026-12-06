# Proposal

## Why

存储结构图的 Physical Devices 区域目前只能显示静态示例，无法反映目标设备实际向 Linux 块层注册了哪些设备和分区。`/proc/diskstats` 能提供设备计数，却不能表达可靠的设备映射；只读读取 sysfs 可补充内核导出的设备清单和显式关系，同时让 procfs 继续作为性能指标来源。

## What Changes

- daemon 可选只读读取 sysfs 块设备目录，生成块设备和分区 inventory；sysfs 未挂载、缺字段或无权限时不影响 procfs 采集和服务启动。
- 以 major:minor 将 inventory 设备与 `/proc/diskstats` 实体关联；只给匹配实体绑定 `disk.*` 指标。
- 仅发布 sysfs 明确导出的分区、`slaves`、`holders` 关系；设备父子层级不自动解释为 I/O 数据流。
- 前端在存储图 Physical Devices 区显示运行时块设备；缺少 sysfs inventory 时仍可显示 procfs 发现的设备实体，并说明拓扑关系不可用。
- inventory 只保留内存快照，不写设备持久化；不读取序列号、WWN、文件系统内容或任意用户路径。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `daemon`: 增加可选的 sysfs 块设备 inventory、受鉴权的只读 API 和降级行为。
- `frontend`: 在存储图 Physical Devices 区呈现动态块设备、分区和已确认的映射关系，并区分设备层级与 I/O 数据流。

## Impact

- 影响 daemon 的设备发现模块、`/api/v1` 只读接口、能力状态和前端存储图动态设备节点。
- CLI 的 procfs 采集与 TSV/JSON 输出不依赖 sysfs；不改变 API 主版本、现有指标 ID、`/proc/diskstats` 语义或默认持久化策略。
- 目标设备未挂载 sysfs 时仍可使用原有 procfs 性能采集；仅缺少设备类型与映射拓扑。
