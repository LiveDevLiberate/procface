# Tasks

## 1. 解析与指标模型

- [ ] 1.1 定义 SNMP、netstat、sockstat 和 sockstat6 的稳定字段白名单、metric ID、单位、kind 与未知字段策略，并验证与 `metric-catalog.tsv` 无重复
- [ ] 1.2 实现双行协议表解析和 socket key/value 解析，覆盖空行、重复标签、字段数量不匹配、非法整数和超大整数 fixture
- [ ] 1.3 实现协议/socket counter baseline、uptime 速率、回退 discontinuity 和实体消失处理，运行 Rust 单元测试

## 2. Collector 与输出

- [ ] 2.1 将 protocols、netstat 和 sockets 接入可选采集组与 capabilities，验证文件缺失/权限错误只影响对应组
- [ ] 2.2 接入紧凑 metric catalog、动态字典和统一 JSON/JSONL/TSV，验证未知编号、精度和固定 TSV 列顺序
- [ ] 2.3 接入 Prometheus HELP/TYPE、单位和有限实体 label，验证未启用进程导出时不产生进程高基数序列
- [ ] 2.4 在 CLI 与 daemon current/series/stream/export 中验证组筛选、字段状态和诊断信息一致

## 3. 前端与回归

- [ ] 3.1 在现有指标选择和图表分组中显示协议/socket 指标、单位和 unsupported/parse_error/discontinuity 状态，验证切页与历史不丢失
- [ ] 3.2 增加模拟 procfs、CLI、daemon、compact、Prometheus 和前端紧凑解码回归测试，验证 P0 采样不受 P1 失败影响
- [ ] 3.3 运行 `cargo fmt --all -- --check`、`cargo test --locked --all-features`、`cargo clippy --locked --all-features --all-targets -- -D warnings` 及相关 Python/浏览器测试

## 4. 规格同步

- [ ] 4.1 将验收后的协议/socket 行为同步到 `openspec/specs/metrics/spec.md` 和 `procfs-catalog.md`，并用 `openspec validate p1-network-protocol-metrics --strict` 验证
