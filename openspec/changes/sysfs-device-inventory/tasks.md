# Tasks

## 1. 只读设备清单

- [ ] 1.1 实现固定 `/sys/block` 范围的只读解析，识别块设备、分区、major:minor、扇区数及明确的 slaves/holders 关系；用 sysfs fixture 测试并验证关系类型不混淆
- [ ] 1.2 将 inventory 与 `/proc/diskstats` 按 major:minor 关联；测试重命名、无匹配项和重复/缺失属性场景，确认指标只绑定匹配实体
- [ ] 1.3 实现 sysfs 不存在、不可读、扫描中条目消失及超限时的降级结果；运行测试确认 procfs 设备仍可用且状态标记正确

## 2. Daemon API 与资源边界

- [ ] 2.1 新增受 Bearer 鉴权保护的 `GET /api/v1/devices` 和 capabilities inventory 状态；API 测试验证认证、schema、uptime 和 completeness 字段
- [ ] 2.2 实现启动扫描、后台周期刷新与 `--device-scan-interval` 1..3600 秒参数；测试默认 10 秒及边界值校验
- [ ] 2.3 执行扫描实体数 4096 与序列化响应 1 MiB 上限；测试超限时返回子集并标记 incomplete
- [ ] 2.4 将扫描隔离在有界后台任务；通过慢扫描测试确认采样、HTTP 和 SSE 不被阻塞

## 3. 前端存储图

- [ ] 3.1 接入 devices snapshot 和 capabilities 状态，在 Physical Devices 区动态显示块设备与分区；前端测试验证 major:minor 绑定及无 sysfs 时的 procfs 降级展示
- [ ] 3.2 用不同视觉关系表示分区、slaves 和 holders；截图/DOM 测试确认结构关系不会绘制为有向 I/O 流或暗示活动值
- [ ] 3.3 处理刷新、设备增删和 partial 状态；测试确认更新设备清单不重置历史、SSE 或 Trace

## 4. 集成验证与文档

- [ ] 4.1 在无 sysfs、部分 sysfs 和完整 sysfs fixture 下运行 daemon/API/前端集成测试，确认 procfs 采集路径持续可用
- [ ] 4.2 更新设备清单 API 文档与存储拓扑数据来源说明；检查文档与 major:minor、数据关系语义及状态字段一致
- [ ] 4.3 运行相关 Rust、前端回归测试和 `openspec validate sysfs-device-inventory --strict`，确认新旧 change 规格均通过校验
