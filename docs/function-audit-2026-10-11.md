# 功能盘点（2026-10-11）

基于主仓库 `36aad02` 的代码和 OpenSpec 盘点。本文记录实现覆盖与后续顺序，不代替规格、不表示发布验收完成。主仓库工作树在盘点开始时干净。

## 当前能力

| 部分 | 已实现 | 覆盖边界与后续工作 |
|---|---|---|
| CLI | sample、capabilities、trace、daemon；table/TSV/JSON/JSONL；用户/PID 范围；uptime、可选 Unix 时间；human、colors | 已有原生命令，不需要新增 sysstat 格式兼容层 |
| daemon | token、显式 CORS、API v1、SSE、短期字节/时间有界窗口、chunked 导出、Prometheus、性能状态 | 真实目标板与多浏览器网络限制留到后期验收 |
| P0 指标 | CPU、时间、负载、基础内存/VM、磁盘、网卡和普通进程 | 实现了 P0 最小集合，未覆盖 procfs 调研目录的全部字段 |
| P1 指标 | PSI、interrupts、softirqs，含速率和错误状态 | 协议、socket 等仍有缺口，见下表 |
| Trace | 单活动 PID、独立 worker、PID/starttime 身份、basic/extended/diagnostic；结构化 status、smaps_rollup、sched、io、FD 数量和线程 stat | statm/schedstat/limits/cgroup 等主要是原始文本；线程目前只有 stat 与少量派生字段；不能称为所有进程字段已结构化 |
| 前端 | 中英双语、三标签页、指标选择、进程排序筛选、Trace、IndexedDB、断链恢复/gap、可读导出、PNG | 通用数值图表可复用；后续指标仍需检查分组、单位和缺失状态展示 |
| SQLite | 可选构建、诊断构建包含、显式开启、滚动淘汰、独立写入、错误隔离和退出 flush | 不作为新增指标的前置依赖 |

代码入口：`src/cli.rs`、`src/collector.rs`、`src/parsers.rs`、`src/p1.rs`、`src/trace.rs`、`src/daemon.rs`、`src/compact.rs`、`web/procface-web.html`。

## 指标缺口

| 来源 | 当前状态 | 建议顺序 |
|---|---|---|
| `/proc/net/snmp` | capabilities 仅检测可读性；没有解析器或可选采集组 | 下一项，协议计数器与 gauge 分类 |
| `/proc/net/netstat` | 尚未接入 | 与 snmp 一起做，复用双行配对解析 |
| `/proc/net/sockstat`、`sockstat6` | 前者仅可读性探测；没有资源指标采集 | 与协议指标一起做，数量/页数/字节明确区分 |
| `/proc/net/softnet_stat` | 尚未接入 | 网络输入队列诊断的后续补充 |
| `/proc/meminfo` | 11 个原始字段及内存/Swap 使用率 | 补充 Active/Inactive、匿名/共享、页表、内核栈、提交量、HugePages 等；不能统一假定全部为 KiB |
| `/proc/vmstat` | 6 个基础累计字段和速率 | 补充回收、扫描、OOM、THP 等；根据字段语义定义单位 |
| `/proc/diskstats` | 基础读写、in_flight、io_time、weighted_io_time | 补充合并、discard、flush，缺少可选尾字段应为 unsupported |
| `/proc/net/dev` | 收发 bytes/packets/errors/dropped | 补充 fifo/frame/compressed/multicast/collisions/carrier |
| `/proc/swaps` | 尚无解析/采集 | 后续补充设备级 swap；内存组已有总量与使用率 |
| file-nr、dentry-state、PTY 数量 | 尚未接入 | 后续系统资源组 |

`protocols` 和 `sockets` 虽出现在 capabilities 中，却不在 `Collector::GROUPS` 中，因此“文件存在”不等于“该组可采集”。下一项应同时修正能力表达，避免前端误判。

## Trace 待补与待核查

- 将高价值原始文本继续结构化，优先 statm、schedstat、limits；保持原始信息可查看，并记录成本与敏感级别。
- 线程扩展到 status/io 等前，先明确线程实体与字段命名，避免把 TID 无限制嵌入指标名。
- 核查预算跳过、线程目录读取失败及单线程读取失败的完整性：当前部分路径只追加 diagnostics，需要验证每个缺失字段与 `complete` 是否足以表达覆盖不足。该项是代码审查发现的核查点，尚未完成针对性回归。
- 继续保持只读白名单；不因“全量”要求读取 mem、pagemap 或写入 clear_refs。

## OpenSpec 状态

| Change | 盘点结果 |
|---|---|
| `procface-v1-foundation` | 50/53 勾选；余项为静态入口验证、四架构运行验证、目标板资源测量 |
| `stream-performance-budget` | 7/8 勾选；剩余任务要求完整回归，本次局部回归不足以勾选 |
| `bootstrap-procfs-cli` | 早期 ash/awk 计划，已被 Rust 方向取代；不能继续照该实现形式开发 |
| `procfs-coverage-daemon-ui` | 早期宽范围计划，大量行为已在 foundation 实现；未勾选不等于未实现 |
| `process-deep-trace` | 早期 Trace 计划，与 foundation/P1 有重叠；目录覆盖、API 及禁读边界应对照最终规格重新核查 |

本次不批量勾选、不归档旧 change；历史计划需逐条协调，避免抹掉尚未取得的验证证据。

## 本次验证

- WSL Ubuntu-24.04：`cargo test --locked --all-features`，23 项测试通过。
- Windows Edge 无头浏览器：`node tools/test_frontend_layout.cjs` 通过，覆盖三页、节点保持、历史、中英切换与存储禁用。
- Windows Edge 无头浏览器：`node tools/test_frontend_compact.cjs` 通过，覆盖紧凑数据、进程展开、u64、Trace 和 IndexedDB 独立解码。

本次未重跑完整 HTTP/Trace/背压/发布套件，也未在目标板验证，不能据此宣称全部功能已验收。

## 下一步

1. 为 P1 网络协议与 socket 资源建立独立 change，固定可选采集组、字段语义、错误状态和紧凑目录规则。
2. 实现 snmp/netstat/sockstat/sockstat6，贯通 CLI、daemon、紧凑导出、Prometheus 和前端指标选择，增加缺失/非法字段/计数器回退测试。
3. 补充内存/VM/磁盘字段，再完善 Trace 结构化与读取失败完整性。
4. 功能完善后进行资源优化、目标设备兼容和发布验收。
