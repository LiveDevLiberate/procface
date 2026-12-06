import fs from 'node:fs';

const outDir = 'docs/topology';
const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const commonStyle = `
  .bg{fill:#f7f9fb}.band{fill:#fff;stroke:#d5dfe5;stroke-width:1.4}.rule{stroke:#d5dfe5;stroke-width:1}
  .title{font:700 28px 'Microsoft YaHei','Noto Sans CJK SC',sans-serif;fill:#172b38}.sub{font:13px 'Microsoft YaHei','Noto Sans CJK SC',sans-serif;fill:#526573}
  .layer{font:700 14px 'Microsoft YaHei','Noto Sans CJK SC',sans-serif;fill:#426070}.number{font:700 12px Consolas,monospace;fill:#77909d}
  .component{fill:#fff;stroke:#4f7d8b;stroke-width:1.6}.device{fill:#eef2fb;stroke:#626db2;stroke-width:1.6}.observed{fill:#edf8f4;stroke:#25856e;stroke-width:1.8}.unseen{fill:#f5f7f8;stroke:#9aaab2;stroke-width:1.5;stroke-dasharray:6 4}
  .component,.device,.observed,.unseen{rx:16px;ry:16px}.nested{fill:#fff;stroke:#9aaab2;stroke-width:1.1;rx:10px;ry:10px}
  .name{font:700 16px 'Microsoft YaHei','Noto Sans CJK SC',sans-serif;fill:#19313d}.detail{font:11px 'Microsoft YaHei','Noto Sans CJK SC',sans-serif;fill:#59707b}.metric{font:11px Consolas,'Microsoft YaHei',monospace;fill:#1d5f55}.small{font:11px 'Microsoft YaHei','Noto Sans CJK SC',sans-serif;fill:#526573}.tag{font:700 11px 'Microsoft YaHei','Noto Sans CJK SC',sans-serif;fill:#647782}
  .path{fill:none;stroke:#657787;stroke-width:2;marker-end:url(#arrow)}.optional{stroke-dasharray:7 5}.return{stroke:#738c9b;stroke-dasharray:4 4}.label{font:11px 'Microsoft YaHei','Noto Sans CJK SC',sans-serif;fill:#496173}
  .queue{fill:#fff;stroke:#a6681f;stroke-width:1.4}.qcell{fill:#fff3dc;stroke:#a6681f;stroke-width:1}.list{fill:none;stroke:#5862a8;stroke-width:1.7}.set{fill:#f4f0fb;stroke:#7956a6;stroke-width:1.4}.map{fill:#eef5fb;stroke:#37759a;stroke-width:1.4}.tree{fill:#f1f7ed;stroke:#50824a;stroke-width:1.4}.ring{fill:#fff4eb;stroke:#bd6b32;stroke-width:1.5}.legendTitle{font:700 12px 'Microsoft YaHei','Noto Sans CJK SC',sans-serif;fill:#344b57}
`;

const marker = '<marker id="arrow" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0 0 L8 4.5 L0 9" fill="none" stroke="#657787" stroke-width="1.4"/></marker>';

function header(title, subtitle, height) {
  return `<rect class="bg" width="1600" height="${height}"/><rect x="34" y="27" width="5" height="38" fill="#25856e"/><text x="55" y="55" class="title">${esc(title)}</text><text x="55" y="82" class="sub">${esc(subtitle)}</text><text x="1565" y="46" class="tag" text-anchor="end">PROCFACE / STRUCTURE REVIEW</text><text x="1565" y="70" class="small" text-anchor="end">数值仅显示在直接观测边界</text><line x1="34" y1="101" x2="1566" y2="101" class="rule"/>`;
}

function band(y, number, title, height = 132) {
  return `<rect x="34" y="${y}" width="1070" height="${height}" class="band"/><text x="55" y="${y + 29}" class="number">${number}</text><text x="55" y="${y + 54}" class="layer">${esc(title)}</text>`;
}

function box(x, y, w, h, title, detail, type = 'component', metrics = []) {
  const metricText = metrics.map((m, i) => `<text x="${x + 18}" y="${y + h - 15 - (metrics.length - 1 - i) * 15}" class="metric">${esc(m)}</text>`).join('');
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${type}"/><text x="${x + 18}" y="${y + 28}" class="name">${esc(title)}</text><text x="${x + 18}" y="${y + 49}" class="detail">${esc(detail)}</text>${metricText}`;
}

function arrow(x1, y1, x2, y2, label = '', optional = false, returnPath = false) {
  const mid = Math.round((x1 + x2) / 2);
  return `<path d="M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}" class="path${optional ? ' optional' : ''}${returnPath ? ' return' : ''}"/>${label ? `<text x="${mid}" y="${Math.min(y1, y2) - 8}" text-anchor="middle" class="label">${esc(label)}</text>` : ''}`;
}

function symbol(kind, x, y, label) {
  if (kind === 'queue') return `<g transform="translate(${x} ${y})"><rect width="112" height="18" class="qcell"/><rect x="0" y="22" width="112" height="18" class="qcell"/><rect x="0" y="44" width="112" height="18" class="qcell"/><text x="122" y="43" class="small">${esc(label)}</text></g>`;
  if (kind === 'list') return `<g transform="translate(${x} ${y})"><circle cx="12" cy="18" r="8" class="list"/><circle cx="54" cy="18" r="8" class="list"/><circle cx="96" cy="18" r="8" class="list"/><path d="M20 18h26M62 18h26" class="list"/><text x="122" y="22" class="small">${esc(label)}</text></g>`;
  if (kind === 'set') return `<g transform="translate(${x} ${y})"><rect width="102" height="42" rx="9" class="set"/><circle cx="21" cy="21" r="5" fill="#7956a6"/><circle cx="51" cy="21" r="5" fill="#7956a6"/><circle cx="81" cy="21" r="5" fill="#7956a6"/><text x="112" y="26" class="small">${esc(label)}</text></g>`;
  if (kind === 'map') return `<g transform="translate(${x} ${y})"><rect width="108" height="42" rx="9" class="map"/><text x="14" y="26" class="small">k → v</text><text x="120" y="26" class="small">${esc(label)}</text></g>`;
  if (kind === 'tree') return `<g transform="translate(${x} ${y})"><circle cx="54" cy="8" r="7" class="tree"/><circle cx="25" cy="37" r="7" class="tree"/><circle cx="83" cy="37" r="7" class="tree"/><path d="M49 14L30 31M59 14L78 31" class="tree"/><text x="108" y="28" class="small">${esc(label)}</text></g>`;
  if (kind === 'ring') return `<g transform="translate(${x} ${y})"><path d="M22 40 A34 34 0 1 1 86 40" class="ring" fill="none"/><rect x="22" y="27" width="18" height="14" class="qcell"/><rect x="46" y="27" width="18" height="14" class="qcell"/><rect x="70" y="27" width="18" height="14" class="qcell"/><text x="104" y="34" class="small">${esc(label)}</text></g>`;
  return '';
}

function legend(y) {
  return `<rect x="1135" y="${y}" width="430" height="240" class="band"/><text x="1155" y="${y + 28}" class="legendTitle">统一结构图例</text>${box(1155, y + 44, 150, 45, '组件 / 设备', '圆角矩形', 'component')}${symbol('queue', 1155, y + 101, 'Q 队列')}${symbol('list', 1155, y + 171, 'L 链表')}${symbol('set', 1350, y + 101, 'S 集合 / 位图')}${symbol('map', 1350, y + 154, 'M 映射 / 索引')}${symbol('tree', 1350, y + 207, 'T 树 / 有序树')}${symbol('ring', 1155, y + 213, 'R 环形描述符')}`;
}

function footer(y) {
  return `<text x="55" y="${y}" class="small">实线：可能路径；虚线：条件分支或内核配置相关。Q/L/S/M/T/R 只表示结构，不表示容量、深度、占用或命中率。</text><text x="55" y="${y + 21}" class="small">未直接观测的节点和接口保持结构占位；缺失、unsupported、permission_denied、stale 与 incomplete 由前端状态单独表达。</text>`;
}

function svg(title, subtitle, height, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${height}" viewBox="0 0 1600 ${height}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(subtitle)}</desc><defs>${marker}<style>${commonStyle}</style></defs>${header(title, subtitle, height)}${body}</svg>\n`;
}

const diagrams = {
  'scheduler-cpu.svg': svg('Linux Scheduler / CPU · 结构与指标归属', '任务唤醒进入 CPU 本地调度结构，经调度选择后运行；只有 /proc/stat、/proc/loadavg 和 CPU pressure 提供直接指标。', 720,
    band(124, '01', '任务与调度结构') +
    box(250, 158, 250, 70, '任务集合', 'wakeup / yield / block', 'unseen') +
    symbol('set', 520, 166, 'S runnable 集合') + symbol('tree', 520, 210, 'T 调度顺序') +
    box(760, 158, 240, 70, 'CPU-local runqueue', '每 CPU 的调度上下文', 'unseen') +
    arrow(500, 192, 750, 192, '唤醒 / 阻塞') +
    band(276, '02', '选择、切换与逻辑 CPU') +
    box(250, 310, 250, 70, 'pick next', '选择下一个任务', 'unseen') +
    box(600, 310, 250, 70, 'context switch', '调度切换', 'observed', ['cpu.context_switches*']) +
    box(950, 310, 150, 70, 'logical CPU', '执行上下文', 'observed', ['cpu.*']) +
    arrow(500, 345, 590, 345) + arrow(850, 345, 940, 345, '运行') + arrow(1025, 390, 500, 390, 'yield / preempt', false, true) +
    band(428, '03', '直接观测边界') +
    box(250, 461, 250, 72, '系统调度活动', '系统汇总，不是队列深度', 'observed', ['cpu.running', 'cpu.blocked', 'load.*']) +
    box(600, 461, 250, 72, 'CPU 时间分布', 'system 或 cpuN entity', 'observed', ['cpu.usage', 'cpu.user/system']) +
    box(950, 461, 150, 72, 'CPU pressure', '可选 /proc/pressure/cpu', 'observed', ['pressure.*']) +
    legend(124) + footer(628)),

  'memory-vm.svg': svg('Linux Memory / VM · 结构与指标归属', '页表、页缓存、回收和 buddy 分配器构成内存路径；/proc 只提供全局存量和 VM 事件。', 850,
    band(124, '01', '地址空间与页缓存') +
    box(250, 158, 250, 70, '地址空间', '访问虚拟地址', 'unseen') + symbol('map', 525, 165, 'M VA → PTE') +
    box(820, 158, 250, 70, 'resident page / folio', '驻留页', 'unseen') + arrow(500, 193, 810, 193, 'page-table lookup') +
    box(250, 240, 250, 70, 'file-backed mapping', '文件映射', 'unseen') + symbol('map', 525, 247, 'M file,index → page') + arrow(500, 275, 810, 275, 'cache lookup', true) +
    band(336, '02', '分配、回收与换页') +
    box(250, 370, 250, 72, 'anonymous allocation', '匿名页', 'unseen') +
    box(600, 370, 250, 72, 'per-CPU page set', 'CPU 本地页集合', 'unseen') + symbol('set', 870, 378, 'S pages') +
    box(1120, 370, 100, 72, 'zone', '物理区', 'unseen') + arrow(500, 406, 590, 406) + arrow(850, 406, 1110, 406, 'free / alloc') +
    symbol('list', 600, 470, 'L buddy free areas by order') +
    box(250, 510, 250, 72, 'reclaim', '回收候选', 'unseen') + symbol('set', 525, 518, 'S reclaim candidates') +
    box(850, 510, 250, 72, 'swap in / out', '换页路径', 'unseen') + arrow(500, 546, 840, 546, 'reclaim / swap', true) +
    band(608, '03', '直接观测边界') +
    box(250, 642, 250, 82, '物理内存汇总', '全系统存量', 'observed', ['memory.*']) +
    box(600, 642, 250, 82, 'VM 事件', '全系统计数差分', 'observed', ['vm.faults*', 'vm.page/swap_*']) +
    box(950, 642, 250, 82, 'memory pressure', '可选 PSI', 'observed', ['pressure.* entity=memory']) +
    legend(124) + footer(790)),

  'vfs-filesystem.svg': svg('Linux VFS / Filesystem · 结构与指标归属', '路径查找和文件数据路径分开；VFS、挂载点和具体文件系统没有当前直接吞吐指标。', 820,
    band(124, '01', '路径查找') +
    box(250, 158, 220, 70, 'open / stat', '路径操作', 'unseen') + box(580, 158, 250, 70, 'VFS path walk', '目录与挂载分派', 'unseen') +
    symbol('tree', 850, 165, 'T mount topology') + symbol('map', 850, 214, 'M name → dentry') + arrow(470, 193, 570, 193) +
    band(276, '02', '文件数据路径') +
    box(250, 310, 220, 70, 'file operations', 'read / write / mmap', 'unseen') + box(580, 310, 250, 70, 'filesystem instance', 'ext4 / f2fs / tmpfs ...', 'unseen') +
    box(930, 310, 170, 70, 'address_space', '文件页映射', 'unseen') + symbol('map', 1125, 315, 'M offset → folio') + arrow(470, 345, 570, 345) + arrow(830, 345, 920, 345) +
    box(250, 405, 220, 70, 'page cache', 'cached / dirty / writeback', 'observed', ['memory.cached_bytes', 'memory.dirty_bytes']) +
    box(580, 405, 220, 70, 'cache hit', '返回页缓存', 'unseen') + box(930, 405, 170, 70, 'bio', '仅块后端条件路径', 'unseen') + arrow(470, 440, 570, 440, 'cache lookup') + arrow(800, 440, 920, 440, 'cache miss / writeback', true) +
    band(510, '03', '后端分支与边界') +
    box(250, 545, 220, 72, 'direct I/O', '绕过页缓存', 'unseen') + box(580, 545, 220, 72, 'non-block backend', 'tmpfs / NFS 等', 'unseen') + box(930, 545, 170, 72, 'Block I/O', '独立子系统图', 'unseen') + arrow(470, 581, 920, 581, 'bio', true) + arrow(800, 581, 910, 581, 'other backend', true) +
    box(250, 650, 300, 70, '系统页缓存旁注', '只表示全系统存量，不是 VFS 吞吐', 'observed', ['memory.cached/dirty/writeback']) +
    legend(124) + footer(765)),

  'block-io.svg': svg('Linux Block I/O · 结构与指标归属', '逻辑块设备、blk-mq 软件/硬件队列、驱动和设备形成可能路径；diskstats 数值只贴被统计设备实体。', 850,
    band(124, '01', '逻辑块设备与映射') +
    box(250, 158, 230, 72, 'bio source', 'filesystem / swap / raw block', 'unseen') + box(570, 158, 230, 72, 'logical block device', '独立 diskstats entity', 'observed', ['disk.*']) +
    box(900, 158, 200, 72, 'dm / md mapping', '可选叠层', 'unseen') + symbol('map', 1120, 163, 'M sector → target') + arrow(480, 194, 560, 194) +
    band(276, '02', 'blk-mq 请求路径') +
    symbol('map', 250, 315, 'M CPU → HW context') + symbol('queue', 570, 300, 'Q software staging') + symbol('queue', 900, 300, 'Q hardware dispatch') + arrow(480, 335, 560, 335, 'submit') + arrow(680, 335, 890, 335, 'dispatch', true) +
    symbol('list', 570, 415, 'L retry list when busy') + box(900, 405, 200, 72, 'driver', '设备驱动', 'unseen') + arrow(680, 450, 890, 450, 'retry', true) +
    band(520, '03', '设备侧') +
    symbol('ring', 250, 570, 'R descriptor ring') + box(570, 550, 230, 82, 'device / partition', '被统计实体', 'device', ['disk.read/write_*', 'disk.io_time_*', 'disk.in_flight']) + box(900, 550, 200, 82, 'I/O pressure', '系统旁侧 PSI', 'observed', ['pressure.* entity=io']) + arrow(480, 590, 560, 590, 'driver submit') +
    box(250, 680, 300, 72, 'completion', '反向完成路径', 'unseen') + arrow(900, 632, 560, 716, 'complete', false, true) +
    legend(124) + footer(795)),

  'network-stack.svg': svg('Linux Networking · 结构与指标归属', 'TX 向下、RX 向上；接口统计来自 /proc/net/dev，协议、qdisc、NAPI 和 ring 只作为结构。', 920,
    band(124, '01', 'Socket 与协议栈') +
    box(250, 158, 230, 72, 'socket', '发送 / 接收缓冲', 'unseen') + box(570, 158, 230, 72, 'TCP / UDP', '传输层', 'unseen') + box(900, 158, 200, 72, 'IP / route', '网络层', 'unseen') + arrow(480, 194, 560, 194, 'TX') + arrow(800, 194, 890, 194) + symbol('map', 1120, 165, 'M dst → route') +
    band(276, '02', '接口与驱动') +
    box(250, 310, 230, 72, 'qdisc', '可能为 noqueue', 'unseen') + symbol('queue', 520, 295, 'Q interface queue') + box(850, 310, 230, 72, 'net_device', '同一接口 entity', 'observed', ['network.rx/tx_*']) + arrow(480, 346, 510, 346, 'TX', true) + arrow(650, 346, 840, 346) +
    symbol('ring', 250, 435, 'R driver / DMA ring') + box(570, 425, 230, 72, 'driver / NAPI', 'RX poll or TX submit', 'unseen') + box(900, 425, 180, 72, 'link', '物理 / 虚拟', 'device') + arrow(480, 470, 560, 470, 'TX/RX', true) + arrow(800, 470, 890, 470) +
    band(548, '03', '接收返回与旁侧观测') +
    box(250, 582, 230, 72, 'L2 demux', 'bridge / VLAN / packet socket', 'unseen') + box(570, 582, 230, 72, 'IP local delivery', '或 forwarding', 'unseen') + box(900, 582, 180, 72, 'socket RX', '返回应用', 'unseen') + arrow(890, 615, 810, 615, 'RX', false, true) + arrow(560, 615, 490, 615, 'RX', false, true) +
    box(250, 700, 230, 72, 'softirq side', 'NET_RX / NET_TX', 'observed', ['softirq.*']) + box(570, 700, 230, 72, 'IRQ side', 'IRQ + CPU', 'observed', ['interrupts.*']) + box(900, 700, 180, 72, 'CPU time', '执行上下文', 'observed', ['cpu.irq/softirq']) +
    legend(124) + footer(865)),

  'irq-softirq.svg': svg('Linux IRQ / SoftIRQ · 结构与指标归属', '硬中断、softirq 和延迟处理构成事件路径；procfs 分别提供 IRQ+CPU 和类型+CPU 计数，不能推断设备关联。', 820,
    band(124, '01', '硬中断入口') +
    box(250, 158, 220, 72, 'device event', '设备事件，来源不确定', 'unseen') + symbol('map', 510, 165, 'M HW IRQ → Linux IRQ') + box(850, 158, 220, 72, 'irq_desc', 'IRQ 描述符', 'unseen') + arrow(470, 194, 840, 194, 'conditional') +
    band(276, '02', 'handler 与 softirq') +
    symbol('list', 250, 318, 'L actions / shared handlers') + box(570, 310, 220, 72, 'hardirq on CPU', '处理上下文', 'observed', ['interrupts.count*']) + symbol('set', 850, 318, 'S pending softirq bits') + arrow(470, 345, 560, 345) + arrow(790, 345, 840, 345, 'defer', true) +
    band(428, '03', 'softirq 执行与统计边界') +
    symbol('map', 250, 470, 'M type → action') + box(570, 462, 220, 72, 'softirq on CPU', '类型 + CPU', 'observed', ['softirq.count*']) + box(850, 462, 220, 72, 'ksoftirqd', '延迟执行', 'unseen') + arrow(470, 497, 560, 497) + arrow(790, 497, 840, 497, 'deferred', true) +
    box(250, 585, 220, 72, 'CPU IRQ time', '系统或 cpuN', 'observed', ['cpu.irq', 'cpu.softirq']) + box(570, 585, 220, 72, 'availability', '来源能力', 'observed', ['interrupts/softirq.available']) + box(850, 585, 220, 72, 'no inferred link', '不归因到设备或网卡', 'unseen') +
    legend(124) + footer(765))
};

fs.mkdirSync(outDir, { recursive: true });
for (const [name, content] of Object.entries(diagrams)) fs.writeFileSync(`${outDir}/${name}`, content);
console.log(`wrote ${Object.keys(diagrams).length} subsystem SVGs`);
