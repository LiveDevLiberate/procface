# 前端性能评估

## 当前结论

当前页面在系统级默认图表规模下不需要 WebGL。页面使用 Canvas 2D 绘制时间序列、SVG 绘制少量子系统拓扑；拓扑图节点和连线数量固定，主要风险来自实体序列数量、每序列 DOM/canvas、进程行、Trace 字段以及 IndexedDB 写入。

当前实现存在一个明确的最坏路径：`显示全部数值指标` 会把 `points` 中的所有序列加入 `selected`，`render()` 为每个序列创建一个 canvas，并在每次绘制中遍历该序列最多 600 个点。进程列表选择“全部”时也会按结果创建 table row。Mirror procfs 若直接物化整棵树，会产生同类问题，因此必须从设计上懒展开。

## 合成基线

使用当前单体 HTML、Microsoft Edge headless、1280×900、每个序列 600 点、单次 `render()` 的合成场景。该测量不是目标设备验收，只用于暴露数量级：

| 序列数 | 创建 canvas | 页面元素数（图表容器内） | 首次 render 主线程耗时 | JS heap（可用时） |
| ---: | ---: | ---: | ---: | ---: |
| 64 | 64 | 451 | 约 40 ms | 约 3.1 MiB |
| 256 | 256 | 1,795 | 约 116 ms | 约 13.2 MiB |
| 1,000 | 1,000 | 7,003 | 约 685 ms | 约 48.5 MiB |

测试命令通过 `NODE_PATH=tools/node_modules` 临时加载项目已有 Playwright，数据由页面内存合成。真实设备还要加入解码、网络、IndexedDB、字体/布局和浏览器进程开销；因此不能把这些数值当成最低内存保证。

## 资源判断

- **桌面/WSL**：系统指标和有限设备实体通常可用；64 个同时显示的序列是合理的首版目标。
- **低资源浏览器**：256 个序列已接近一次渲染 100 ms 的预算，1,000 个序列会造成明显卡顿和较高内存，不能作为默认视图。
- **进程模式**：后端可以继续采集全部允许进程，前端表格必须虚拟化；否则进程数量直接转化为 DOM 行数。
- **Trace/Mirror**：字段和路径必须按展开状态物化，搜索结果必须有界；不应把所有字段或整棵 `/proc` 树预先建成 DOM。
- **GPU**：GPU 可能帮助部分 Canvas 像素绘制，但不能解决 DOM 创建、JavaScript 解码、序列管理、排序和 IndexedDB。当前证据不足以引入 WebGL；先做有界 canvas、环形历史、降采样、虚拟化和懒加载。只有这些措施后仍在目标浏览器持续超预算，才评估 Worker/OffscreenCanvas/WebGL，并保留无 GPU 回退。

## 首版预算

实现预算已写入 `openspec/changes/frontend-render-performance-budget/design.md`：同时挂载 64 个图表序列、每序列 600 个历史点、进程表 64 个 DOM 行、Trace/Mirror 同时物化 128 个节点；绘制按像素宽度降采样，单次渲染目标不超过 100 ms 或采样间隔的 20%（取较小值）。超过预算时继续接收数据，但进入分页、虚拟化或降级状态，并显示省略数量。

## 已完成验证

`node tools/test_frontend_layout.cjs`、`node tools/test_frontend_topology.cjs` 和 `node tools/test_frontend_compact.cjs` 均通过。通用 `node tools/test_browser.cjs` 需要先运行 `127.0.0.1:8765` 静态服务器；未启动该服务器时得到 `ERR_CONNECTION_REFUSED`，不是页面断言失败。
