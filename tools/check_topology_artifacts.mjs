import fs from 'node:fs';

const files = [
  'scheduler-cpu.svg',
  'memory-vm.svg',
  'vfs-filesystem.svg',
  'block-io.svg',
  'network-stack.svg',
  'irq-softirq.svg'
];
const errors = [];
for (const name of files) {
  const path = `docs/topology/${name}`;
  if (!fs.existsSync(path)) { errors.push(`missing ${path}`); continue; }
  const text = fs.readFileSync(path, 'utf8');
  if (!text.startsWith('<svg ') || !text.includes('统一结构图例')) errors.push(`${name}: invalid SVG or missing legend`);
  if (/process\.|trace\.|@process|\bPID\b|\bTID\b|<pid>|<tid>/i.test(text)) errors.push(`${name}: process/TID content is forbidden in subsystem diagrams`);
  for (const klass of ['component', 'unseen', 'observed']) if (!text.includes(`class="${klass}"`)) errors.push(`${name}: missing ${klass} role`);
  for (const label of ['Q 队列', 'L 链表', 'S 集合 / 位图', 'M 映射 / 索引', 'T 树 / 有序树', 'R 环形描述符']) if (!text.includes(label)) errors.push(`${name}: missing ${label} legend`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`topology artifacts valid: ${files.length} subsystem SVGs`);
