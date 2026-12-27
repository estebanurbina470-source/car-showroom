// Turns the car table into data/cars.json and data/recalls.json, the files the site reads.
// Usage: node tools/import-cars.mjs path/to/table.psv [path/to/recalls.json]
// A table is text with one car per line and columns split by |. Blank cells show as "Not listed".
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('../data/', import.meta.url);
const TEXT = new Set(['make', 'model', 'trim', 'type', 'fuel', 'drive', 'engine', 'trans', 'note', 'src', 'iihs', 'warrantyBasic', 'warrantyPower', 'priceCANote', 'checked', 'destSrc', 'priceCASrc', 'warrantySrc']);
const RENAME = { destination: 'dest', destinationSrc: 'destSrc' };
const NEED = ['make', 'model', 'type', 'fuel', 'price', 'hp', 'len', 'wid', 'hgt', 'seats'];
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const read = f => {
  const [head, ...rows] = readFileSync(f, 'utf8').trim().split(/\r?\n/).map(l => l.split('|'));
  return rows.map((r, n) => {
    if (r.length !== head.length) { console.error(`${f}, line ${n + 2}: ${r.length} columns, expected ${head.length}`); process.exit(1); }
    const c = {};
    head.forEach((h, i) => { const k = RENAME[h] || h, v = (r[i] ?? '').trim(); if (v) c[k] = TEXT.has(k) ? v : Number(v.replace(/[$,]/g, '')); });
    c.id = slug(`${c.make} ${c.model}`); c.src = (c.src ?? '').split(/\s+/).filter(Boolean);
    return c;
  });
};
const main = read(process.argv[2]), extra = read(new URL('extra-cars.psv', here));
// Extra rows add cars the table lacks and fill its blank cells. Their delivery charges win, because each was checked against a page about that exact model.
const all = main.map(c => { const e = extra.find(e => e.id === c.id); return e ? { ...e, ...c, ...(e.dest && { dest: e.dest, destSrc: e.destSrc }), src: [...new Set([...c.src, ...e.src])] } : c; });
for (const e of extra) if (!all.some(c => c.id === e.id)) all.push(e);
const wrong = all.flatMap(c => Object.entries(c).filter(([, v]) => Number.isNaN(v)).map(([k]) => `${c.id}: ${k} is not a number`));
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
// The site draws every car at real size, so a car without its measurements waits. Work vans have no 3D shape yet.
const cars = all.filter(c => { const gaps = NEED.filter(k => c[k] == null); if (c.type === 'Van') gaps.push('a van shape'); if (gaps.length) console.warn(`Left out ${c.id}: needs ${gaps.join(', ')}`); return !gaps.length; });
writeFileSync(new URL('cars.json', here), '[\n' + cars.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(`${cars.length} cars written`);

// Recalls for the model year on show. A missing car means not checked; an empty list means none were found.
if (process.argv[3]) {
  const r = JSON.parse(readFileSync(process.argv[3], 'utf8')), out = {};
  for (const c of cars) { const l = r.cars[c.id]?.[c.year]; if (l) out[c.id] = l.map(({ id, date, part, summary, risk, fix, doNotDrive, parkOutside }) => ({ id, date, part, summary, risk, fix, ...(doNotDrive && { doNotDrive }), ...(parkOutside && { parkOutside }) })); }
  writeFileSync(new URL('recalls.json', here), JSON.stringify({ checked: r.retrieved, source: r.source, vinCheck: r.vinCheck, cars: out }, null, 1) + '\n');
  console.log(`Recalls written for ${Object.keys(out).length} cars`);
}
