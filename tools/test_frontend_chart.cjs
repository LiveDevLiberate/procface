// 验证 Canvas 趋势图优化：Y 轴自适应刻度、右锚点对数 X 轴、Hover Tooltip、触屏点击、Min-Max 降采样与 64 图性能预算。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');

(async () => {
  const server = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(fs.readFileSync('web/procface-web.html'));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ channel: process.env.PROCFACE_BROWSER_CHANNEL || 'msedge', headless: true });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 825 }, deviceScaleFactor: 2, colorScheme: 'dark' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.waitForFunction(() => db !== null);

    // 1. 构造 300s 窗口多类型指标（百分比、二进制速率、单值、空值、断链）及 600 点降采样测试
    const metricsCheck = await page.evaluate(async () => {
      base = 'http://192.0.2.10:9387';
      session = 'chart-test';
      viewSession = base + '|' + session;
      connected = true;
      $('connectionConfig').open = false;

      const N = 300;
      const baseTs = 1764400000;
      for (let i = 1; i <= N; i++) {
        const cpu = 20 + 25 * Math.sin(i / 18) + (i > 285 ? 18 * Math.sin((i - 285) * 1.4) : 0);
        const rx = 12 * 1048576 + (i === 40 ? 30 * 1048576 : 4 * 1048576 * Math.cos(i / 14));
        const load = i >= 120 && i <= 145 ? null : 0.6 + 0.4 * Math.sin(i / 25);
        const samples = [
          { session_id: session, sequence: i, uptime_s: i, timestamp_unix: baseTs + i, metric: 'cpu.usage', entity: 'cpu', value: Math.max(0, Math.min(100, cpu)), unit: 'percent', kind: 'gauge', status: 'ok' },
          { session_id: session, sequence: i, uptime_s: i, timestamp_unix: baseTs + i, metric: 'network.rx_bytes_per_second', entity: 'eth0', value: rx, unit: 'bytes/second', kind: 'gauge', status: 'ok' },
          { session_id: session, sequence: i, uptime_s: i, timestamp_unix: baseTs + i, metric: 'load.1m', entity: 'system', value: load, unit: 'tasks', kind: 'gauge', status: load == null ? 'discontinuity' : 'ok' },
        ];
        if (i === N) {
          samples.push({ session_id: session, sequence: i, uptime_s: i, timestamp_unix: baseTs + i, metric: 'pressure.full.avg10', entity: 'cpu', value: 0.42, unit: 'percent', kind: 'gauge', status: 'ok' });
        }
        plotBatch({ group: 'system', sequence: i, samples });
      }
      gaps.push({ id: 'g1', session: viewSession, from_uptime: 120, to_uptime: 145, recovered: false });
      selected.push('pressure.full.avg10|cpu');
      render();

      const cpuCard = chartNodes.get('cpu.usage|cpu');
      const netCard = chartNodes.get('network.rx_bytes_per_second|eth0');
      const singleCard = chartNodes.get('pressure.full.avg10|cpu');
      const yScaleNet = chartYScale(Math.min(...points.get('network.rx_bytes_per_second|eth0').map(p => p.y)), Math.max(...points.get('network.rx_bytes_per_second|eth0').map(p => p.y)), 'bytes/second', 4);
      const xTicks = buildLogXTicks(cpuCard._plot.xspan, cpuCard._plot.x0, cpuCard._plot.x1, cpuCard._plot.plotW, cpuCard._plot.k);

      // 验证降采样后保留尖峰且点数受限于 plotW * 4
      const dense = Array.from({ length: 600 }, (_, i) => [cpuCard._plot.x1 - (Math.log1p((600 - i) / 10) / Math.log1p(60)) * cpuCard._plot.plotW, i === 50 ? 5 : 80]);
      const ds = downsampleMinMax(dense);

      return {
        canvasHeight: cpuCard.querySelector('canvas').clientHeight,
        noDomAxis: cpuCard.querySelector('.chart-axis') === null,
        netMinMaxText: netCard.querySelector('.chart-minmax').textContent,
        netTopTick: yScaleNet.ticks.at(-1).label,
        xTickLabels: xTicks.map(t => t.label),
        xTickRightMostPx: xTicks.at(-1).px,
        xTickLeftMostPx: xTicks[0].px,
        plotW: cpuCard._plot.plotW,
        singleVal: singleCard.querySelector('.chart-cur').textContent,
        dsCount: ds.length,
        dsHasSpike: ds.some(pt => pt[1] === 5),
      };
    });

    assert.equal(metricsCheck.canvasHeight, 102);
    assert.equal(metricsCheck.noDomAxis, true);
    assert.match(metricsCheck.netMinMaxText, /M–\d+(\.\d+)?M\/s/);
    assert.match(metricsCheck.netTopTick, /M\/s$/);
    assert.deepEqual(metricsCheck.xTickLabels, ['-5m', '-2m', '-30s', '-10s', '0s']);
    assert.equal(metricsCheck.dsHasSpike, true);
    assert(metricsCheck.dsCount < 600, 'Min-Max downsampling should compress 600 dense points');

    // 2. 验证右侧 Hover Tooltip 显示 & 靠右自动左翻 + 离开隐藏
    const cpuCanvas = page.locator('#charts .chart').first().locator('canvas');
    const box = await cpuCanvas.boundingBox();
    assert(box && box.height === 102);
    await page.mouse.move(box.x + box.width - 20, box.y + box.height / 2);
    const hoverRight = await page.evaluate(() => {
      const card = chartNodes.get('cpu.usage|cpu');
      const tt = card._tooltip;
      const cRect = card.querySelector('canvas').getBoundingClientRect();
      const tRect = tt.getBoundingClientRect();
      return {
        display: getComputedStyle(tt).display,
        time: tt.querySelector('.tt-time').textContent,
        val: tt.querySelector('.tt-val').textContent,
        insideRight: tRect.right <= cRect.right + 1,
        insideLeft: tRect.left >= cRect.left,
      };
    });
    assert.equal(hoverRight.display, 'block');
    assert.match(hoverRight.time, /^\d{2}:\d{2}:\d{2} · -\d+s|0s$/);
    assert.match(hoverRight.val, /%$/);
    assert.equal(hoverRight.insideRight, true);
    assert.equal(hoverRight.insideLeft, true);

    await page.mouse.move(box.x + 2, box.y + 2);
    const hoverLeft = await page.evaluate(() => getComputedStyle(chartNodes.get('cpu.usage|cpu')._tooltip).display);
    assert.equal(hoverLeft, 'none');

    // 3. 验证触屏 tap-to-inspect 及二次点击取消
    await page.evaluate(() => {
      const card = chartNodes.get('cpu.usage|cpu');
      const canvas = card.querySelector('canvas');
      const r = canvas.getBoundingClientRect();
      canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: r.left + r.width - 30, clientY: r.top + 40 }));
    });
    assert.equal(await page.evaluate(() => getComputedStyle(chartNodes.get('cpu.usage|cpu')._tooltip).display), 'block');
    await page.evaluate(() => {
      const card = chartNodes.get('cpu.usage|cpu');
      const canvas = card.querySelector('canvas');
      const r = canvas.getBoundingClientRect();
      canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: r.left + r.width - 30, clientY: r.top + 40 }));
    });
    assert.equal(await page.evaluate(() => getComputedStyle(chartNodes.get('cpu.usage|cpu')._tooltip).display), 'none');

    // 4. 验证 64 图并发满载渲染预算 <= 100ms
    const perfResult = await page.evaluate(() => {
      resetView();
      for (let m = 0; m < 64; m++) {
        const key = `custom.m${m}|dev0`;
        const arr = [];
        for (let i = 1; i <= 600; i++) arr.push({ x: i, y: (i * (m + 1)) % 100, unit: 'percent', status: 'ok', sequence: i });
        points.set(key, arr);
        selected.push(key);
      }
      render(); // 首次创建 DOM
      const t0 = performance.now();
      render(); // 稳态重绘 64 张 600 点图表
      const elapsed = performance.now() - t0;
      return { count: chartNodes.size, elapsed };
    });
    assert.equal(perfResult.count, 64);
    assert(perfResult.elapsed < 100, `64 charts steady render took ${perfResult.elapsed.toFixed(2)}ms (>= 100ms)`);

    assert.deepEqual(errors, []);
    console.log(`Canvas 趋势图验证通过：102px 布局、log X 轴(${metricsCheck.xTickLabels.join('/')})、Hover/触屏、Min-Max 降采样与 64 图重绘 ${perfResult.elapsed.toFixed(1)}ms。`);
  } finally {
    await browser.close();
    await new Promise(r => server.close(r));
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
