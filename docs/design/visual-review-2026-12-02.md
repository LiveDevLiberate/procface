# ProcFace 前端视觉 rework 与可访问性复核报告（2026-12-02）

> **时效声明**：本报告基于返工后的 `web/procface-web.html` 与 `openspec/specs/frontend/visual-spec.md` 在真实无头浏览器（Edge / Chromium via Playwright）中的 DOM 渲染与 `getComputedStyle` 合成实测编写。**历史报告 `docs/design/visual-review-2026-11-25.md` 已过时并予以保留归档，不再作为当前 UI 的评审依据。**

---

## 1. 返工修复项与 M1–M3 逐项判定

针对上一轮驳回结论，本次在 `web/procface-web.html` 与 `openspec/specs/frontend/visual-spec.md` 完成 3 项定向返工，按 M1–M3 逐项判定如下：

| 审核项 | 要求基准 | 本轮修改位置（`file:line / selector`） | 复核结论 |
| --- | --- | --- | --- |
| **M1. 文本与 hover 对比度** | 双主题所有实际正文、辅助文本、幽灵按钮、CPU 读数及 hover 状态文本/底色组合 **≥ 4.5:1**；优先分离曲线图形色与文本强调色 | - `web/procface-web.html:19-25`（Light `--text-mute: #526075`、`--err: #b91c1c`、`--accent: #0369a1`、`--cpu: #0284c7`、`--cpu-text: #0369a1`）<br>- `web/procface-web.html:48-54`（Dark `--text-mute: #7d8fa8`、`--err: #f87171`、`--cpu: #38bdf8`、`--cpu-text: #38bdf8`）<br>- `web/procface-web.html:1062,1076-1078,1354`（`themeColors().cpuText` 与 `metricTextColor()` 分离 CPU 曲线色与读数文本色） | ✅ **通过**<br>Light 最低 `4.78:1`（`td[data-st=R]` on `--zebra`）/ `4.80:1`（`.topology-status[data-status=warn]` on `--surface-2`）；Dark 最低 `5.00:1`（幽灵按钮 `[ ]` hover on `--surface-hover`）；其余均在 `5.33:1`–`17.85:1` 之间。`--cpu` 曲线保留 `#0284c7` / `#38bdf8` 既定色相 |
| **M1. 交互边界对比度** | 输入框、下拉框、快捷键徽章、实框按钮及危险 hover 边框对比度 **≥ 3.0:1**；保留 `1px` 线宽与低对比度装饰性 `--hairline` 拼缝，并同步更新视觉规范 | - `web/procface-web.html:16`（Light `--hairline-strong: rgba(15,23,42,0.50)`）<br>- `web/procface-web.html:45`（Dark `--hairline-strong: rgba(255,255,255,0.38)`）<br>- `web/procface-web.html:129`（`.sep` 改用 `--hairline`，避免随 `--hairline-strong` 同步变深）<br>- `openspec/specs/frontend/visual-spec.md:19,29,32-37,68` | ✅ **通过**<br>Light 交互边框实测 `3.30:1`（on `--bg`）– `3.41:1`（on `--surface`），hover 边框 `5.42:1`–`5.54:1`；Dark 交互边框实测 `3.50:1`（on `--bg`）– `3.57:1`（on `--surface`），hover 边框 `5.82:1`–`7.70:1`。`1px` 网格/表格拼缝仍保持 `--hairline`（`0.11` / `0.08`） |
| **M3. 危险操作态与键盘焦点** | 启用后的 `#disconnect`、`#clearHistory`、`.chart-close` 呈现明确危险警示与 hover 危险边框/底色；全站交互控件 `:focus-visible` 为可见直角轮廓且不被容器裁切 | - `web/procface-web.html:114-121`（`.btn-danger` 默认 `--err`，hover 增加 `--badge-warn-bg` + `border-color: var(--err)` + `[ ]` `--err`，`:focus-visible` 使用 `--err` 轮廓）<br>- `web/procface-web.html:478-479`（`.chart .chart-close:hover` 增加 `box-shadow: inset 0 0 0 1px var(--err)`，`:focus-visible` 使用 `--err` 轮廓）<br>- `web/procface-web.html:544`（`th:nth-child(9){width:20ch;text-align:right}`，修正进程表操作列在 `1280×820` 下向右溢出 `.scroll` 导致 `.tbl-act` 焦点右轮廓被裁切的问题）<br>- `web/procface-web.html:629`（`#disconnect` 补充 `btn-danger` 类） | ✅ **通过**<br>`#disconnect` / `#clearHistory` / `.chart-close` 常态与 hover 均具备 `--err` 文本、hover 危险底色与 `1px` 危险边界；11 类可聚焦控件（含进程表 `.tbl-act`）在 Light/Dark 与中英界面下均触发 `outline: 1px solid`（`outline-offset: -1px`），所有 `overflow` 祖先边界校验 `clipped === false` |

---

## 2. 双主题 Normal / Hover 文本对比度实测表

> **采集方法**：使用 Playwright 分别在 `prefers-color-scheme: light` 与 `dark`（1280×820，`deviceScaleFactor: 2`）下挂载已连接与历史会话示例样本，逐元素回溯父链 `getComputedStyle(el).backgroundColor` 做 Alpha 合成得到真实 `bg`，再计算 `color` 与 `bg` 的 WCAG 2.1 相对亮度比值。

### 2.1 Light 主题

| 状态 | 元素 / Selector | 语义说明 | fg 色值 | 合成 bg 色值 | 改前比值 | 实测比值 | 判定 (≥ 4.5) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Normal | `#refreshHistory` | 幽灵按钮正文 (`--accent`) | `#0369a1` | `#ffffff` (`--surface`) | 4.10:1 | **5.93:1** | ✅ |
| Normal | `#refreshHistory::before` | 幽灵按钮 `[ ]` 括号 (`--text-mute`) | `#526075` | `#ffffff` (`--surface`) | 4.76:1 | **6.39:1** | ✅ |
| Normal | `.chart:nth-of-type(1) .chart-cur` | CPU 当前读数 (`--cpu-text`) | `#0369a1` | `#ffffff` (`--surface`) | 4.10:1 | **5.93:1** | ✅ |
| Normal | `.chart-minmax` / `#version` | 图表极值 / 版本号 (`--text-mute`) | `#526075` | `#ffffff` (`--surface`) | 4.76:1 | **6.39:1** | ✅ |
| Normal | `.footbar` | 底部快捷键说明 (`--text-mute`) | `#526075` | `#eceff4` (`--bg`) | 4.13:1 | **5.54:1** | ✅ |
| Normal | `thead th` | 进程表头 (`--text-mute` on `--surface-2`) | `#526075` | `#f8fafc` (`--surface-2`) | 4.55:1 | **6.10:1** | ✅ |
| Normal | `#disconnect` / `#clearHistory` / `#gapState.err` | 危险按钮常态 / 未恢复 gap (`--err`) | `#b91c1c` | `#ffffff` (`--surface`) | 4.83:1 | **6.47:1** | ✅ |
| Normal | `#connection[data-state=ok]` | 实时连接成功 (`--ok`) | `#15803d` | `#ffffff` (`--surface`) | 5.02:1 | **5.02:1** | ✅ |
| Normal | `.topology-card[data-status=warn] .topology-status` | 子系统降级状态 (`--warn`) | `#b45309` | `#f8fafc` (`--surface-2`) | 4.80:1 | **4.80:1** | ✅ |
| Normal | `#processes td[data-st=R]` | 进程 `R` 运行态 (`--ok` on `--zebra`) | `#15803d` | `#f9f9fa` (`--zebra`) | 4.78:1 | **4.78:1** | ✅ |
| Normal | `.tbl-act` | 表格 `[选择 Trace]` 动作 (`--accent`) | `#0369a1` | `#ffffff` (`--surface`) | 4.10:1 | **5.93:1** | ✅ |
| Hover | `#refreshHistory:hover` | 幽灵按钮 hover 文本 (`--text`) | `#0f172a` | `#f1f5f9` (`--surface-hover`) | 16.30:1 | **16.30:1** | ✅ |
| Hover | `#refreshHistory:hover::before` | 幽灵按钮 hover `[ ]` 括号 (`--text-mute`) | `#526075` | `#f1f5f9` (`--surface-hover`) | 4.34:1 | **5.83:1** | ✅ |
| Hover | `#connect:hover` | 实框按钮 hover 文本 (`--text`) | `#0f172a` | `#f1f5f9` (`--surface-hover`) | 16.30:1 | **16.30:1** | ✅ |
| Hover | `#disconnect:hover` | 危险断开 hover (`--err` on `--badge-warn-bg`) | `#b91c1c` | `#fce9e9` | 4.14:1 | **5.54:1** | ✅ |
| Hover | `#clearHistory:hover` | 危险清除历史 hover (`--err` on `--badge-warn-bg`) | `#b91c1c` | `#fce9e9` | 4.14:1 | **5.54:1** | ✅ |
| Hover | `.chart .chart-close:hover` | 移除图表 `×` hover (`--err` on `--badge-warn-bg`) | `#b91c1c` | `#fce9e9` | 4.14:1 | **5.54:1** | ✅ |
| Hover | `.tbl-act:hover` | 表格动作 hover (`--text`) | `#0f172a` | `#f1f5f9` (`--surface-hover`) | 16.30:1 | **16.30:1** | ✅ |

### 2.2 Dark 主题

| 状态 | 元素 / Selector | 语义说明 | fg 色值 | 合成 bg 色值 | 改前比值 | 实测比值 | 判定 (≥ 4.5) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Normal | `#refreshHistory` | 幽灵按钮正文 (`--accent`) | `#38bdf8` | `#0e121a` (`--surface`) | 8.75:1 | **8.75:1** | ✅ |
| Normal | `#refreshHistory::before` | 幽灵按钮 `[ ]` 括号 (`--text-mute`) | `#7d8fa8` | `#0e121a` (`--surface`) | 3.94:1 | **5.68:1** | ✅ |
| Normal | `.chart:nth-of-type(1) .chart-cur` | CPU 当前读数 (`--cpu-text`) | `#38bdf8` | `#0e121a` (`--surface`) | 8.75:1 | **8.75:1** | ✅ |
| Normal | `.chart-minmax` / `#version` | 图表极值 / 版本号 (`--text-mute`) | `#7d8fa8` | `#0e121a` (`--surface`) | 3.94:1 | **5.68:1** | ✅ |
| Normal | `.footbar` | 底部快捷键说明 (`--text-mute`) | `#7d8fa8` | `#080a0f` (`--bg`) | 4.16:1 | **6.00:1** | ✅ |
| Normal | `thead th` | 进程表头 (`--text-mute` on `--surface-2`) | `#7d8fa8` | `#141924` (`--surface-2`) | 3.70:1 | **5.33:1** | ✅ |
| Normal | `#disconnect` / `#clearHistory` / `#gapState.err` | 危险按钮常态 / 未恢复 gap (`--err`) | `#f87171` | `#0e121a` (`--surface`) | 4.98:1 | **6.78:1** | ✅ |
| Normal | `#connection[data-state=ok]` | 实时连接成功 (`--ok`) | `#22c55e` | `#0e121a` (`--surface`) | 8.23:1 | **8.23:1** | ✅ |
| Normal | `.topology-card[data-status=warn] .topology-status` | 子系统降级状态 (`--warn`) | `#f59e0b` | `#141924` (`--surface-2`) | 8.19:1 | **8.19:1** | ✅ |
| Normal | `#processes td[data-st=R]` | 进程 `R` 运行态 (`--ok` on `--zebra`) | `#22c55e` | `#14181f` (`--zebra`) | 7.83:1 | **7.83:1** | ✅ |
| Normal | `.tbl-act` | 表格 `[选择 Trace]` 动作 (`--accent`) | `#38bdf8` | `#0e121a` (`--surface`) | 8.75:1 | **8.75:1** | ✅ |
| Hover | `#refreshHistory:hover` | 幽灵按钮 hover 文本 (`--text`) | `#e2e8f0` | `#181f2d` (`--surface-hover`) | 13.38:1 | **13.38:1** | ✅ |
| Hover | `#refreshHistory:hover::before` | 幽灵按钮 hover `[ ]` 括号 (`--text-mute`) | `#7d8fa8` | `#181f2d` (`--surface-hover`) | 3.47:1 | **5.00:1** | ✅ |
| Hover | `#connect:hover` | 实框按钮 hover 文本 (`--text`) | `#e2e8f0` | `#181f2d` (`--surface-hover`) | 13.38:1 | **13.38:1** | ✅ |
| Hover | `#disconnect:hover` | 危险断开 hover (`--err` on `--badge-warn-bg`) | `#f87171` | `#321a21` | 4.28:1 | **5.82:1** | ✅ |
| Hover | `#clearHistory:hover` | 危险清除历史 hover (`--err` on `--badge-warn-bg`) | `#f87171` | `#321a21` | 4.28:1 | **5.82:1** | ✅ |
| Hover | `.chart .chart-close:hover` | 移除图表 `×` hover (`--err` on `--badge-warn-bg`) | `#f87171` | `#321a21` | 4.28:1 | **5.82:1** | ✅ |
| Hover | `.tbl-act:hover` | 表格动作 hover (`--text`) | `#e2e8f0` | `#181f2d` (`--surface-hover`) | 13.38:1 | **13.38:1** | ✅ |

> **其余曲线当前读数色值核验**：Light 模式下 `load`（`#b45309` = `5.02:1`）、`mem`（`#0f766e` = `5.47:1`）、`disk`（`#6d28d9` = `7.10:1`）、`net`（`#15803d` = `5.02:1`）、`irq`（`#c2410c` = `5.18:1`）在 `--surface`（`#ffffff`）上均满足 `≥ 4.5:1`；Dark 模式下在 `#0e121a` 上均在 `6.89:1`–`10.76:1` 之间。

---

## 3. 交互边界对比度实测表（WCAG 1.4.11 ≥ 3.0:1）

| 元素 / Selector | 边框宽度 | Light 边框 / 背景 (合成) | Light 改前 | Light 实测 | Dark 边框 / 背景 (合成) | Dark 改前 | Dark 实测 | 判定 (≥ 3.0) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `#address`（输入框） | `1px` | `#7e838f` on `#eceff4` | 1.59:1 | **3.30:1** | `#66676a` on `#080a0f` | 1.42:1 | **3.50:1** | ✅ |
| `#language`（下拉框） | `1px` | `#7e838f` on `#eceff4` | 1.59:1 | **3.30:1** | `#66676a` on `#080a0f` | 1.42:1 | **3.50:1** | ✅ |
| `#historySession`（下拉框） | `1px` | `#7e838f` on `#eceff4` | 1.59:1 | **3.30:1** | `#66676a` on `#080a0f` | 1.42:1 | **3.50:1** | ✅ |
| `.kbd`（快捷键徽章） | `1px` | `#878b95` on `#ffffff` | 1.61:1 | **3.41:1** | `#6a6c71` on `#0e121a` | 1.48:1 | **3.57:1** | ✅ |
| `#connect`（实框按钮常态） | `1px` | `#878b95` on `#ffffff` | 1.61:1 | **3.41:1** | `#6a6c71` on `#0e121a` | 1.48:1 | **3.57:1** | ✅ |
| `#connect:hover`（实框按钮 hover） | `1px` | `#0369a1` on `#f1f5f9` | 3.74:1 | **5.42:1** | `#38bdf8` on `#181f2d` | 7.70:1 | **7.70:1** | ✅ |
| `#disconnect:hover`（危险按钮 hover） | `1px` | `#b91c1c` on `#fce9e9` | 无边框 | **5.54:1** | `#f87171` on `#321a21` | 无边框 | **5.82:1** | ✅ |
| `#clearHistory:hover`（危险按钮 hover） | `1px` | `#b91c1c` on `#fce9e9` | 无边框 | **5.54:1** | `#f87171` on `#321a21` | 无边框 | **5.82:1** | ✅ |

> **装饰性分隔线确认**：页面外框、`.topology-overview`（`gap: 1px`）、`.charts`、`#processes td` 与 `.sep` 均维持 `--hairline`（Light `rgba(15,23,42,0.11)` / Dark `rgba(255,255,255,0.08)`），未发生网格整体变重。

---

## 4. 危险操作态与键盘焦点（`:focus-visible`）审计结论

1. **危险操作态（M3）**：
   - `#disconnect` 在禁用态保持 `opacity: .45` 弱化，连接建立启用后由 `.btn-danger:not(:disabled)` 以 `--err` 清晰标示危险性；hover 时 `#disconnect:hover`、`#clearHistory:hover` 同步呈现 `--err` 文本与括号、`--badge-warn-bg` 警示底色与 `1px solid var(--err)` 危险外框（Light `5.54:1` / Dark `5.82:1`）。
   - 图表卡片关闭按钮 `.chart .chart-close:hover` 通过 `box-shadow: inset 0 0 0 1px var(--err)` 呈现 `1px` 内嵌危险边线（不引发卡片标题栏 1px 高度抖动）。
2. **键盘焦点（`:focus-visible`）**：
   - **更正说明**：上一版报告初稿（`9fd2610`）曾误判 11 类控件全部 `clipped === false`；经复核（`1280×820` 基准视口），当时 `th:nth-child(9){width:13ch}` 导致 `.tbl-act` 横向溢出 `.scroll` 客户区右边界 `1273`（`zh-CN` 约 `1206.64..1277.52`，差值 `-4.52px`；`en` 约 `1206.64..1292.67`，差值 `-19.67px`）。现已在 `web/procface-web.html:544` 将 `th:nth-child(9)` 扩至 `20ch`，并改用沿着全部祖先 `overflowX / overflowY ∈ {hidden, auto, scroll, clip}` 客户区边界（`clientLeft + clientWidth`）的真实裁切断言。
   - **修复后双主题（Light / Dark）`1280×820` 实测数据**（11 类控件均满足 `focusVisible === true`、`outline: 1px solid`、`outline-offset: -1px`，`clipped === false`）：

| 控件 / Selector | 轮廓颜色 (Light / Dark) | 元素横向 rect (`left..right`, px) | 约束边界 (`容器(right)`, px) | 右侧余量差值 (`right - elem.right`) | 判定 (`clipped`) |
| --- | --- | --- | --- | --- | --- |
| `#disconnect` | `#b91c1c` / `#f87171` | `1113.09..1156.00` | `viewport(1280)` | **+124.00 px** | ✅ `false` |
| `#language` | `#0369a1` / `#38bdf8` | `1189.00..1267.00` | `viewport(1280)` | **+13.00 px** | ✅ `false` |
| `#label-overview` | `#0369a1` / `#38bdf8` | `13.00..39.00` | `viewport(1280)` | **+1241.00 px** | ✅ `false` |
| `#connectionConfig summary` | `#0369a1` / `#38bdf8` | `13.00..1267.00` | `viewport(1280)` | **+13.00 px** | ✅ `false` |
| `#address` | `#0369a1` / `#38bdf8` | `55.67..225.67` | `viewport(1280)` | **+1054.33 px** | ✅ `false` |
| `#connect` | `#0369a1` / `#38bdf8` | `443.91..477.91` | `viewport(1280)` | **+802.09 px** | ✅ `false` |
| `#clearHistory` | `#b91c1c` / `#f87171` | `518.08..615.98` | `viewport(1280)` | **+664.02 px** | ✅ `false` |
| `.topology-card` | `#0369a1` / `#38bdf8` | `7.00..217.16` | `viewport(1280)` | **+1062.84 px** | ✅ `false` |
| `.chart button` | `#0369a1` / `#38bdf8` | `281.47..302.17` | `viewport(1280)` | **+977.83 px** | ✅ `false` |
| `.chart .chart-close` | `#b91c1c` / `#f87171` | `304.17..313.75` | `viewport(1280)` | **+966.25 px** | ✅ `false` |
| `.tbl-act` (`zh-CN`) | `#0369a1` / `#38bdf8` | `1196.13..1267.00` | `.scroll(1273.00)` | **+6.00 px** | ✅ `false` |
| `.tbl-act` (`en`) | `#0369a1` / `#38bdf8` | `1180.97..1267.00` | `.scroll(1273.00)` | **+6.00 px** | ✅ `false` |

> Light 与 Dark 模式下上述 11 类控件（含 `.tbl-act` 中/英文）`rect`、`.scroll` 右边界（`1273.00`、`scrollWidth === clientWidth === 1266`）与右侧余量差值（`+6.00 px`）完全一致，均无横向溢出或轮廓裁切。

---

## 5. 双主题实机截图（2026-12-02 返工版本）

### 5.1 默认态总览（Light / Dark）

| Light 默认态（已连接 + 部分样本警告 + 7 张图） | Dark 默认态（已连接 + 部分样本警告 + 7 张图） |
| --- | --- |
| ![Light 默认态](rework-v3-light-overview-2026-12-02.png) | ![Dark 默认态](rework-v3-dark-overview-2026-12-02.png) |

### 5.2 交互态：Focus + 危险 Hover（`#disconnect` 获 `:focus-visible` + `#clearHistory` 处 `:hover`）

| Light Focus + 危险 Hover | Dark Focus + 危险 Hover |
| --- | --- |
| ![Light 交互态](rework-v3-light-states-2026-12-02.png) | ![Dark 交互态](rework-v3-dark-states-2026-12-02.png) |

### 5.3 进程表动作按钮 Focus 态（`.tbl-act:focus-visible` 在 `.scroll` 内未裁切）

| Light 进程表 Focus | Dark 进程表 Focus |
| --- | --- |
| ![Light 进程表 Focus](rework-v3-light-process-2026-12-02.png) | ![Dark 进程表 Focus](rework-v3-dark-process-2026-12-02.png) |

---

## 6. 可复现验证命令与验证范围说明

### 6.1 验证命令

在仓库根目录执行（需先安装 `tools` 下的 Playwright 依赖，仅读取与测试本地 `web/procface-web.html`，无需运行 daemon）：

```bash
npm ci --prefix tools --no-audit --no-fund
NODE_PATH="$PWD/tools/node_modules" node tools/test_frontend_history.cjs
NODE_PATH="$PWD/tools/node_modules" node tools/test_frontend_stream.cjs
NODE_PATH="$PWD/tools/node_modules" node tools/test_frontend_compact.cjs
NODE_PATH="$PWD/tools/node_modules" node tools/test_frontend_layout.cjs
NODE_PATH="$PWD/tools/node_modules" node tools/test_frontend_topology.cjs
NODE_PATH="$PWD/tools/node_modules" node tools/test_frontend_chart.cjs
```

`getComputedStyle` 对比度与 `:focus-visible` 实测命令（单命令无残留文件，在 Light/Dark 双主题下起本地静态 HTTP 服务，注入样本后实测关键文本/边框对比度并校验阈值 `≥ 4.5` / `≥ 3.0` 与 `:focus-visible`）：

```bash
NODE_PATH="$PWD/tools/node_modules" node -e '
const { chromium } = require("playwright"), assert = require("node:assert/strict"), fs = require("node:fs"), http = require("node:http");
const srgb = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = r => 0.2126 * srgb(r[0]) + 0.7152 * srgb(r[1]) + 0.0722 * srgb(r[2]);
const cr = (a, b) => { let l1 = lum(a), l2 = lum(b); if (l1 < l2) [l1, l2] = [l2, l1]; return Number(((l1 + 0.05) / (l2 + 0.05)).toFixed(2)); };
const parse = s => !s || s === "transparent" ? [0,0,0,0] : s.match(/rgba?\(([^)]+)\)/)[1].split(",").map(Number).concat(1).slice(0, 4);
const over = (fg, bg) => { const a = fg[3] ?? 1; return [fg[0]*a + bg[0]*(1-a), fg[1]*a + bg[1]*(1-a), fg[2]*a + bg[2]*(1-a), 1]; };
(async () => {
  const srv = http.createServer((req, res) => { res.setHeader("Content-Type", "text/html; charset=utf-8"); res.end(fs.readFileSync("web/procface-web.html")); });
  await new Promise(r => srv.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({ channel: process.env.PROCFACE_BROWSER_CHANNEL || "msedge", headless: true });
  try {
    for (const scheme of ["light", "dark"]) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 820 }, colorScheme: scheme });
      await page.goto("http://127.0.0.1:" + srv.address().port);
      await page.waitForFunction(() => db !== null);
      await page.evaluate(async () => {
        base = "http://192.0.2.10:9387"; session = "audit"; viewSession = base + "|" + session; connected = true;
        $("connectionConfig").open = true; $("disconnect").disabled = false;
        plotBatch({ group: "system", sequence: 1, samples: [{ session_id: session, sequence: 1, uptime_s: 1, timestamp_unix: 1764400001, metric: "cpu.usage", entity: "cpu", value: 25, unit: "percent", kind: "gauge", status: "ok" }] });
        await ingest({ session_id: session, sequence: 2, uptime_s: 2, group: "process", complete: true, samples: [], processes: [{ identity: { pid: 101, starttime_ticks: 1 }, name: "procface", state: "R", rss_bytes: 18 * 1048576, threads: 4, uid: 1000, cpu_seconds: 12.4, cpu_percent: 4.8 }] });
        gaps.push({ id: "g1", session: viewSession, from_uptime: 1, to_uptime: 2, recovered: false });
        render(); $("version").textContent = "0.1.1";
      });
      const read = sel => page.evaluate(s => {
        const el = document.querySelector(s), cs = getComputedStyle(el), ch = [];
        for (let p = el; p && p.nodeType === 1; p = p.parentElement) ch.push(getComputedStyle(p).backgroundColor);
        return { fg: cs.color, bd: cs.borderTopColor, ch: ch.reverse() };
      }, sel);
      const ratio = async sel => { const d = await read(sel); let bg = [255,255,255,1]; for (const c of d.ch) bg = over(parse(c), bg); return { txt: cr(over(parse(d.fg), bg), bg), bd: cr(over(parse(d.bd), bg), bg) }; };
      const checkFocus = async sel => page.evaluate(s => {
        const el = document.querySelector(s), cs = getComputedStyle(el), r = el.getBoundingClientRect();
        for (let p = el.parentElement; p && p.nodeType === 1; p = p.parentElement) {
          const pcs = getComputedStyle(p), pr = p.getBoundingClientRect();
          if (["hidden","auto","scroll","clip"].includes(pcs.overflowX) && (r.left < pr.left + p.clientLeft - 0.01 || r.right > pr.left + p.clientLeft + p.clientWidth + 0.01)) return false;
          if (["hidden","auto","scroll","clip"].includes(pcs.overflowY) && (r.top < pr.top + p.clientTop - 0.01 || r.bottom > pr.top + p.clientTop + p.clientHeight + 0.01)) return false;
        }
        return el.matches(":focus-visible") && cs.outlineStyle === "solid" && cs.outlineWidth === "1px";
      }, sel);
      for (const s of ["#refreshHistory", ".chart-cur", ".chart-minmax", ".footbar", "#disconnect", "#clearHistory", "#gapState"]) assert((await ratio(s)).txt >= 4.5, `${scheme} ${s} text`);
      for (const s of ["#address", "#language", "#historySession", ".kbd", "#connect"]) assert((await ratio(s)).bd >= 3.0, `${scheme} ${s} border`);
      await page.locator("#clearHistory").hover();
      const ch = await ratio("#clearHistory"); assert(ch.txt >= 4.5 && ch.bd >= 3.0, `${scheme} clearHistory hover`);
      await page.keyboard.press("Tab"); await page.locator("#disconnect").focus();
      assert(await checkFocus("#disconnect"), `${scheme} #disconnect focus`);
      await page.locator("#label-process").click();
      for (const lang of ["zh-CN", "en"]) {
        await page.selectOption("#language", lang);
        await page.keyboard.press("Tab"); await page.locator(".tbl-act").first().focus();
        assert(await checkFocus(".tbl-act"), `${scheme} ${lang} .tbl-act focus clipped`);
      }
      await page.close();
    }
    console.log("visual contrast & focus audit OK");
  } finally { await browser.close(); srv.close(); }
})();
'
```

### 6.2 本次验证覆盖范围与未覆盖说明

- **已覆盖**：
  - `tools/test_frontend_history.cjs`、`tools/test_frontend_stream.cjs`、`tools/test_frontend_compact.cjs`、`tools/test_frontend_layout.cjs`、`tools/test_frontend_topology.cjs`、`tools/test_frontend_chart.cjs` 全部通过（覆盖渲染布局、拓扑交互、历史回看、SSE 流断链、`procconf` 压缩格式、64 张图稳态渲染 `25.3ms`）。
  - Light / Dark 双主题下主要交互控件、按钮（实框/幽灵/危险）、表格表头与状态单元格、图表面板文本与 Canvas 读数文本、快捷键徽章、输入框/下拉框边界、`hover` 与 `:focus-visible` 实际渲染像素合成对比度。
- **未实测说明**：
  - 真实 `procface daemon` 联调握手流与 Trace 展开面板在 `file://` / 高延迟网络下的实时长列表滚动细节未在本轮无头浏览器回归中接入真实 daemon 进程（使用固定样本注入复现前端 DOM/Canvas 渲染状态）。
