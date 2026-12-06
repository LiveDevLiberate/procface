# Spec Delta

## ADDED Requirements

### Requirement: Storage graph runtime device inventory

存储子系统图 MUST 在 Physical Devices 区按 daemon 返回的 inventory 显示当前可发现的块设备和分区。设备标识和 `disk.*` 指标 MUST 以 major:minor 身份关联；显示名称只作标签，不得作为唯一关联键。图 MUST 区分块设备与分区，并只呈现 inventory 明确提供的设备关系。

设备父级关系、分区关系和块设备 stacking 关系 MUST 采用不同的关系类型或视觉表示。设备树/包含关系 MUST NOT 被解释为 I/O 数据流；只有数据流本身有依据时，才可使用有向数据流箭头。结构关系 MUST NOT 暗示对应设备有非零 I/O 活动。

当 inventory 不可用或部分可用时，前端 MUST 保留仍可从 procfs 样本识别的块设备实体，并清楚标记类型/拓扑未知或部分缺失；不得根据名称推断父子关系或物理/虚拟属性，也不得将缺失元数据显示为零值指标。

#### Scenario: 显示已发现块设备
- **WHEN** daemon 返回有效的 sysfs inventory 和对应 diskstats entity
- **THEN** 前端在 Physical Devices 区显示该块设备及其 diskstats 指标，使用 major:minor 绑定指标

#### Scenario: 显示分区和映射关系
- **WHEN** inventory 提供分区关系或显式的 slaves/holders 关系
- **THEN** 前端以可区分的关系样式展示，且不把这些结构关系误画为 I/O 数据流

#### Scenario: sysfs inventory 不可用
- **WHEN** daemon 报告 sysfs inventory unsupported 或 permission_denied，但 procfs 样本中存在块设备
- **THEN** 前端仍显示 procfs 块设备实体及其直接指标，并将设备类型和拓扑标为未知

#### Scenario: sysfs inventory 部分可用
- **WHEN** daemon 返回 partial inventory
- **THEN** 前端显示可用设备和关系，并标记数据不完整；未发现的设备或关系不得补猜
