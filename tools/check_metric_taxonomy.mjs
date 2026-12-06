import fs from 'node:fs';

const catalogPath = 'src/metric-catalog.tsv';
const taxonomyPath = 'docs/topology/metric-taxonomy.tsv';
const catalog = fs.readFileSync(catalogPath, 'utf8').trim().split(/\r?\n/).slice(1).map(line => {
  const [id, name, unit, kind] = line.split('\t');
  return { id: Number(id), name, unit, kind };
});
const lines = fs.readFileSync(taxonomyPath, 'utf8').trim().split(/\r?\n/);
const header = lines.shift().split('\t');
const rows = new Map(lines.map(line => {
  const values = line.split('\t');
  return [Number(values[0]), Object.fromEntries(header.map((key, i) => [key, values[i] ?? '']))];
}));
const errors = [];
if (header.join('\t') !== 'id\tname\tview\tsubsystem\tlayer\tcomponent\tentity_scope\tdevice_scope\tprocfs_source\tdirect_observation\tchart_allowed') {
  errors.push('taxonomy header mismatch');
}
for (const metric of catalog) {
  const row = rows.get(metric.id);
  if (!row) { errors.push(`missing taxonomy id ${metric.id}`); continue; }
  if (row.name !== metric.name) errors.push(`name mismatch id ${metric.id}: ${row.name} != ${metric.name}`);
  if (!row.view || !row.subsystem || !row.layer || !row.component || !row.entity_scope || !row.procfs_source) errors.push(`incomplete taxonomy id ${metric.id}`);
  if (row.view === 'subsystem' && /(^|\.)process\.|^trace\.|pid|tid/i.test(`${metric.name} ${row.entity_scope}`)) errors.push(`process metric in subsystem view id ${metric.id}`);
  if (row.view === 'subsystem' && row.direct_observation === 'no' && row.chart_allowed === 'yes') errors.push(`unobserved metric marked chartable id ${metric.id}`);
  if (metric.id >= 10 && metric.id <= 18 && (row.entity_scope !== 'system_or_cpu' || row.component !== 'cpu-time')) errors.push(`CPU time scope mismatch id ${metric.id}`);
  if (metric.id >= 20 && metric.id <= 25 && (row.entity_scope !== 'system' || row.component !== 'scheduler-activity')) errors.push(`system scheduler scope mismatch id ${metric.id}`);
}
for (const id of rows.keys()) if (!catalog.some(metric => metric.id === id)) errors.push(`extra taxonomy id ${id}`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`metric taxonomy covers ${catalog.length} catalog rows`);
