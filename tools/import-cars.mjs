// Turns the car table into data/cars.json, the file the site reads.
// Usage: node tools/import-cars.mjs path/to/table.psv
// A table is text with one car per line and columns split by |. Blank cells show as "Not listed".
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('../data/', import.meta.url);
const TEXT = new Set(['make', 'model', 'trim', 'type', 'fuel', 'drive', 'engine', 'trans', 'note', 'src', 'iihs', 'warrantyBasic', 'warrantyPower']);
const NEED = ['make', 'model', 'type', 'fuel', 'price', 'hp', 'len', 'wid', 'hgt', 'seats'];
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const read = f => {
  const [head, ...rows] = readFileSync(f, 'utf8').trim().split(/\r?\n/).map(l => l.split('|'));
  return rows.map((r, n) => {
    if (r.length !== head.length) { console.error(`${f}, line ${n + 2}: ${r.length} columns, expected ${head.length}`); process.exit(1); }
    const c = {};
    head.forEach((k, i) => { const v = (r[i] ?? '').trim(); if (v) c[k] = TEXT.has(k) ? v : Number(v.replace(/[$,]/g, '')); });
    c.id = slug(`${c.make} ${c.model}`); c.src = (c.src ?? '').split(/\s+/).filter(Boolean);
    return c;
  });
};
const main = read(process.argv[2]), extra = read(new URL('extra-cars.psv', here));
// Extra rows add cars the table lacks, fill its blank cells, and replace a two-door work truck with a crew cab.
const cars = main.map(c => { const e = extra.find(e => e.id === c.id); return !e ? c : /Regular Cab/.test(c.trim) && e.price ? e : { ...e, ...c, src: [...c.src, ...e.src] }; });
for (const e of extra) if (!cars.some(c => c.id === e.id)) cars.push(e);
const bad = cars.flatMap(c => [
  ...NEED.filter(k => c[k] == null).map(k => `${c.id}: missing ${k}`),
  ...Object.entries(c).filter(([, v]) => Number.isNaN(v)).map(([k]) => `${c.id}: ${k} is not a number`),
]);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
writeFileSync(new URL('cars.json', here), '[\n' + cars.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(`${cars.length} cars written`);
