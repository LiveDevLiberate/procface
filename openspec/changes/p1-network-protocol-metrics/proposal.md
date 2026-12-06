# Proposal

## Why

当前 ProcFace 的 P1 网络能力接口只探测 `/proc/net/snmp` 和 `/proc/net/sockstat` 是否可读，不能提供协议错误、连接资源和 socket 使用量。嵌入式设备的网络性能问题无法仅靠 `/proc/net/dev` 定位，因此现在补齐低成本、只读、可能力探测的协议指标。

## What Changes

- 增加 `/proc/net/snmp` 和 `/proc/net/netstat` 的双行表解析，发布稳定的协议累计计数器及基于 uptime 的速率。
- 增加 `/proc/net/sockstat` 和可选 `/proc/net/sockstat6` 的 socket 数量、内存和协议资源指标。
- 将协议和 socket 纳入显式采集组、capabilities、紧凑 metric catalog、JSON/JSONL/TSV、Prometheus 和前端指标选择。
- 对缺失文件、表头和值列不匹配、非法数值、计数器回退使用既有状态，不阻塞其他采集组。
- 保持 API v1、现有样本字段、动态实体字典和默认系统采集策略不变。

## Capabilities

### New Capabilities

无。协议指标属于现有指标能力的扩展。

### Modified Capabilities

- `metrics`: 扩展 P1 网络协议和 socket 指标的可采集范围、状态和映射。

## Impact

- 代码：`src/parsers.rs`、`src/collector.rs`、`src/compact.rs`、`src/daemon.rs` 及对应测试。
- 接口：新增稳定 metric ID、能力组及 Prometheus 样本；不修改 API 主版本。
- 前端：复用现有指标选择和图表，不增加新的页面或网络请求。
- 依赖：不增加 Cargo 依赖，不调用 BusyBox 或外部 sysstat 命令。
