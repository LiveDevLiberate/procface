# Spec Delta

## ADDED Requirements

### Requirement: 网络协议计数器必须按表头配对发布

系统 MUST 在 `/proc/net/snmp` 和 `/proc/net/netstat` 存在且被选中的情况下，按同名表头行和值行位置配对解析协议字段。每个字段 MUST 使用稳定的 `protocol.<table>.<field>` metric 名称、`counter` kind 和定义明确的单位，并根据相邻 `/proc/uptime` 计算可用速率。无法配对、字段缺失或数值非法 MUST 发布对应错误状态，不得把值当作零。

#### Scenario: SNMP 表正常
- **WHEN** `/proc/net/snmp` 含匹配的 `Tcp:` 表头和值行
- **THEN** daemon 发布 `protocol.tcp.<field>` 累计值及对应每秒速率，并在 capabilities 列出可用字段

#### Scenario: 表头和值行不匹配
- **WHEN** 表头和值行字段数量不同或值不是非负整数
- **THEN** 受影响字段标记 `parse_error`，CPU、内存、网卡及其他协议字段继续发布

#### Scenario: 计数器回退
- **WHEN** 同一协议字段的新值小于上一轮值
- **THEN** 累计样本标记 `discontinuity`，速率为空且重新建立基线

### Requirement: Socket 资源必须以可选组发布

系统 MUST 在 `/proc/net/sockstat` 或 `/proc/net/sockstat6` 存在且被选中时，发布可识别的 `sockets.<protocol>.<field>` 指标。数量、页数和 bytes MUST 使用各自单位与 gauge/counter kind；IPv4/IPv6 实体 MUST 可区分。文件缺失、权限不足或字段非法 MUST 通过 capabilities 和样本状态表达。

#### Scenario: Socket 文件可用
- **WHEN** `/proc/net/sockstat` 包含 `sockets:`, `TCP:`, `UDP:` 等记录
- **THEN** daemon 发布对应 socket 使用量、协议数量和内存字段，并保留实体区分

#### Scenario: IPv6 文件缺失
- **WHEN** `/proc/net/sockstat6` 不存在
- **THEN** IPv4 socket 指标继续发布，IPv6 能力标记 `unsupported`，不生成零值样本

### Requirement: P1 网络能力必须贯通输出协议

协议和 socket 指标 MUST 出现在 capabilities 的指标组及稳定 metric catalog 中；已采集字段 MUST 可通过现有 CLI、daemon current/series/stream/export、紧凑 JSON 和 Prometheus 输出。TSV 和 CLI MUST 使用既有可读字段顺序与单位规则，Prometheus MUST 使用 `procface_` 前缀、稳定单位和有限实体 label。

#### Scenario: 选择协议组
- **WHEN** 用户通过现有 metrics/group 选择协议或 socket 组
- **THEN** CLI 与 daemon 返回相同规范化样本，且 JSON/JSONL/TSV 的状态和精度一致

#### Scenario: 默认未选择协议组
- **WHEN** 用户未显式启用扩展 P1 组
- **THEN** 现有 P0 默认采样集合和资源预算保持不变，capabilities 仍报告协议组可用性
