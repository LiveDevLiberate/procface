# Design

## Context

当前 `Collector` 已有可选 P1 组、状态枚举、counter baseline、紧凑 metric catalog 和 Prometheus 映射。`protocols` 与 `sockets` 只在 capabilities 中探测，尚未进入采集组；实现必须适应不同内核导出的表字段和 IPv6 文件缺失。

## Goals / Non-Goals

**Goals:**

- 复用现有 `Point`、counter delta、能力探测和组筛选机制。
- 对双行协议表和 key/value socket 表提供确定性解析、错误隔离和稳定 metric ID。
- 让紧凑编码、可读导出、Prometheus 和前端自动获得同一批规范化样本。

**Non-Goals:**

- 不解析连接明细文件 `tcp`、`udp`、`unix`，不统计单连接状态。
- 不加入 `/proc/net/softnet_stat`、网络路由、邻居表或抓包能力。
- 不改变 API v1、默认 P0 采样集合、历史存储策略或前端页面布局。

## Decisions

- **解析器**：新增纯 Rust 解析函数；协议文件按 `Label: header...` 后紧跟 `Label: value...` 配对，socket 文件按行首标签和 `key value` 读取。选择标准库字符串解析，避免新依赖。
- **名称与实体**：协议表标签转为小写稳定片段，metric 使用 `protocol.<table>.<field>`；socket 使用 `sockets.<protocol>.<field>`，IPv6 通过 entity 或协议后缀区分。非法标签跳过并记录诊断，禁止把原始标签拼接为路径。
- **单位**：协议累计字段默认 `events`；socket `inuse/alloc/orphan/tw` 等为 `sockets`，`mem` 页数字段为 `pages`，显式 bytes 字段为 `bytes`。无法从文件语义确定单位的字段不发布为 bytes。
- **能力**：capabilities 区分 `net/snmp`、`net/netstat`、`net/sockstat` 和 `net/sockstat6` 的 `available` 与原因；文件存在不代表字段全部有效。
- **输出**：所有输出继续走统一 `SampleBatch`。新增字段加入 catalog 后才允许紧凑编码；Prometheus 复用已有单位和 label 白名单，避免动态高基数。

## Risks / Trade-offs

- [内核字段会增删] → 未知字段跳过并保留组级诊断；已知字段缺失单独标记 `unsupported`。
- [双行表可能被并发更新] → 一次读取内只接受相邻同标签配对，无法配对则本轮报错，不跨轮拼接。
- [协议字段数量较多] → 只采集稳定白名单，避免默认输出和内存窗口膨胀。
- [IPv6 文件权限不同] → IPv6 单独能力状态，不影响 IPv4 和其他组。

## Migration Plan

先加入解析器与 fixture，再接入可选组和 catalog，最后跑 CLI/daemon/compact/Prometheus 回归。未启用新组的旧客户端不受影响；若字段契约发现问题，在 API v1 内修复前不标记任务完成。
