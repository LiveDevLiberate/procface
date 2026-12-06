import fs from 'node:fs';

const path = 'docs/topology/ascii-review.md';
const text = fs.readFileSync(path, 'utf8');
const errors = [];

const requiredHeadings = [
  '## 统一符号',
  '## 全局关系',
  '## 1. Scheduler / CPU',
  '## 2. Memory / VM',
  '## 3. VFS / Filesystem',
  '## 4. Block I/O',
  '## 5. Networking',
  '## 6. IRQ / SoftIRQ',
  '## 指标绑定审查',
];
for (const heading of requiredHeadings) {
  if (!text.includes(heading)) errors.push(`missing heading: ${heading}`);
}

for (const symbol of ['Q[ ][ ][ ]', 'L(o)->(o)', 'S{a,b,c}', 'M{k=>v}', 'T<root/...>', 'R[ ][ ][ ](wrap)']) {
  if (!text.includes(symbol)) errors.push(`missing symbol: ${symbol}`);
}

for (const phrase of [
  '审核状态：待用户审核',
  '不使用 PID/TID 指标',
  'disk.in_flight` 是被统计设备的在途 I/O，不是任何 `Q` 或 `L` 的深度',
  '不贴 bio、队列或 VFS-to-Block 连线',
  '`/proc/net/dev` 不能测 socket、IP、qdisc、NAPI 或 ring',
  '无法把 NET_RX 计数归给某个网络接口',
]) {
  if (!text.includes(phrase)) errors.push(`missing boundary rule: ${phrase}`);
}

if (/process\.\*.*进入对应子系统图|process\.\*.*子系统图.*显示/.test(text)) {
  errors.push('process metrics appear to be admitted into subsystem diagrams');
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`ascii review valid: ${requiredHeadings.length} headings, 6 structure symbols, boundary rules present`);
