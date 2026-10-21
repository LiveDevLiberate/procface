import fs from 'node:fs';

const catalog = fs.readFileSync('src/metric-catalog.tsv', 'utf8').trim().split(/\r?\n/).slice(1).map(line => {
  const [id, name] = line.split('\t');
  return { id: Number(id), name };
});
const header = ['id', 'name', 'view', 'subsystem', 'layer', 'component', 'entity_scope', 'device_scope', 'procfs_source', 'direct_observation', 'chart_allowed'];
const row = (metric, view, subsystem, layer, component, entity, device, source, direct = 'yes', chart = 'yes') => [metric.id, metric.name, view, subsystem, layer, component, entity, device, source, direct, chart].join('\t');
const rows = [header.join('\t')];
for (const metric of catalog) {
  const { id, name } = metric;
  if (id <= 2) rows.push(row(metric, 'metadata', 'none', 'sample', 'timebase', 'batch', 'none', '/proc/uptime', 'yes', 'no'));
  else if (id >= 10 && id <= 18) rows.push(row(metric, 'subsystem', 'scheduler', 'logical-cpu', 'cpu-time', 'system_or_cpu', 'none', '/proc/stat', 'yes'));
  else if (id >= 20 && id <= 25) rows.push(row(metric, 'subsystem', 'scheduler', 'system-scheduling', 'scheduler-activity', 'system', 'none', '/proc/stat', 'yes'));
  else if (id >= 40 && id <= 52) rows.push(row(metric, 'subsystem', 'memory', 'physical-memory', 'memory-state', 'system', 'none', '/proc/meminfo', 'yes'));
  else if (id >= 60 && id <= 64) rows.push(row(metric, 'subsystem', 'scheduler', 'load', 'load-average', 'system', 'none', '/proc/loadavg', 'yes'));
  else if (id >= 70 && id <= 81) rows.push(row(metric, 'subsystem', 'memory', 'vm', 'vm-activity', 'system', 'none', '/proc/vmstat', 'yes'));
  else if (id >= 90 && id <= 106) rows.push(row(metric, 'subsystem', 'block', 'block-device', 'block-device-io', 'block_device', 'block_device_or_partition', '/proc/diskstats', 'yes'));
  else if (id === 107) rows.push(row(metric, 'subsystem', 'block', 'availability', 'collector-availability', 'collector', 'none', '/proc/diskstats', 'yes', 'no'));
  else if (id === 108) rows.push(row(metric, 'subsystem', 'network', 'availability', 'collector-availability', 'collector', 'none', '/proc/net/dev', 'yes', 'no'));
  else if (id >= 110 && id <= 125) rows.push(row(metric, 'subsystem', 'network', 'interface', 'net-device-statistics', 'network_interface', 'net_device', '/proc/net/dev', 'yes'));
  else if (id >= 140 && id <= 148) rows.push(row(metric, 'process', 'process', 'basic', 'process-basic', 'pid', 'process', '/proc/<pid>/stat;/proc/<pid>/status;/proc/<pid>/fd', 'yes', 'no'));
  else if (id >= 160 && id <= 173) rows.push(row(metric, 'trace', 'process', 'io', 'process-io', 'pid', 'process', '/proc/<pid>/io', 'yes', 'no'));
  else if (id >= 200 && id <= 220) rows.push(row(metric, 'trace', 'process', 'raw-diagnostic', 'trace-raw', 'pid', 'process', '/proc/<pid>/*', 'yes', 'no'));
  else if (id >= 300 && id <= 309) rows.push(row(metric, 'subsystem', 'resource-pressure', 'pressure', 'pressure-stall', 'resource', 'cpu_or_memory_or_io', '/proc/pressure/{cpu,memory,io}', 'yes'));
  else if (id >= 310 && id <= 312) rows.push(row(metric, 'subsystem', 'irq', 'hardirq', 'irq-statistics', 'irq_cpu', 'none', '/proc/interrupts', 'yes', id === 312 ? 'no' : 'yes'));
  else if (id >= 313 && id <= 315) rows.push(row(metric, 'subsystem', 'irq', 'softirq', 'softirq-statistics', 'softirq_type_cpu', 'none', '/proc/softirqs', 'yes', id === 315 ? 'no' : 'yes'));
  else if (id >= 320 && id <= 335) rows.push(row(metric, 'trace', 'process', 'status', 'process-status', 'pid', 'process', '/proc/<pid>/status', 'yes', 'no'));
  else if (id >= 340 && id <= 353) rows.push(row(metric, 'trace', 'process', 'memory-detail', 'process-memory-detail', 'pid', 'process', '/proc/<pid>/smaps_rollup', 'yes', 'no'));
  else if (id >= 360 && id <= 364) rows.push(row(metric, 'trace', 'process', 'scheduling-detail', 'process-scheduling-detail', 'pid', 'process', '/proc/<pid>/sched', 'yes', 'no'));
  else throw new Error(`unclassified catalog id ${id} ${name}`);
}
fs.mkdirSync('docs/topology', { recursive: true });
fs.writeFileSync('docs/topology/metric-taxonomy.tsv', rows.join('\n') + '\n');
console.log(`wrote ${catalog.length} taxonomy rows`);
