// Turns the car table into data/cars.json and data/recalls.json, the files the site reads.
// Usage: node tools/import-cars.mjs path/to/table.psv [path/to/recalls.json]   (a recalls-canada.json next to it is read as well)
// A table is text with one car per line and columns split by |. Blank cells show as "Not listed".
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import '../js/facts.js';
import '../js/versions.js';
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
// The trims file is checked trim by trim, most of it against the maker's own sheet. Where it has a figure for the very trim of the row, the row takes it, so every page says the same.
// With three rows of seats the row's cargo space is the one behind the third. The number of seats stays the most that fit, which can cost extra.
const SAME = { hp: 'hp', torque: 'torque', mpgCity: 'city', mpgHwy: 'hwy', mpg: 'mpg', tank: 'tank', length: 'len', width: 'wid', height: 'hgt', wheelbase: 'wb', clearance: 'clear', frontLeg: 'legF', rearLeg: 'legR', cargo: 'cargo', cargoMax: 'cargoMax', weight: 'weight', tow: 'tow', payload: 'payload' };
// What the table's note says about a borrowed figure goes once the trim's own figures are in: [the words, the figures they are about, what is left to say].
const BORROWED = [[/Towing and payload are maximums for this engine, not this exact cab/, ['tow', 'payload']], [/Size is from gmauthority\.com/, ['len', 'wid', 'hgt']], [/Legroom is from (?=the AT4)/, ['legF'], 'Rear legroom is from '], [/Height and rear legroom are from another crew cab trim, fuel economy from the quad cab with the same engine/, ['hgt', 'legR', 'mpg']], [/; power, fuel economy, towing and tank are from that version/, ['hp', 'mpg', 'tow', 'tank']], [/2027 prices; size, weight and fuel economy are 2026 figures/, ['len', 'weight', 'mpg']], [/[^.]* (is|are) listed separately/, []]];
for (const c of cars) {
  const f = new URL(`deep/${c.id}.json`, here), d = existsSync(f) && JSON.parse(readFileSync(f, 'utf8')), t = d && d.year === c.year && globalThis.Versions.match(d, c); if (!t) continue;
  const spec = k => { const v = (d.specs || []).find(s => s.key === k)?.values, n = v && (v[t.id] ?? v.all); return typeof n === 'number' ? n : null; }, third = spec('cargo3'), own = new Set();
  for (const [k, to] of Object.entries(SAME)) { const n = k === 'cargo' && c.seats > 5 ? third : spec(k) ?? (typeof t[k] === 'number' ? t[k] : null); if (n != null) { c[to] = n; own.add(to); } }
  for (const [words, need, left = ''] of BORROWED) if (c.note && need.every(k => own.has(k))) c.note = c.note.replace(words, left).replace(/^[. ]+|(?<=\.)[. ]*(?=\.)/g, '').replace(/[. ]+$/, '').replace(/\.\s*\./g, '.');
  if (!c.note) delete c.note;
}
// Where a car's trims file has Canadian prices for the same model year, the row takes the cheapest from it, so every page says the same.
// Some files know only special versions so far, and say so. Those would make the car look far dearer than it is, so they are left alone.
for (const c of cars) {
  const f = new URL(`deep/${c.id}.json`, here), d = existsSync(f) && JSON.parse(readFileSync(f, 'utf8')); if (!d || d.year !== c.year || (d.gaps || []).some(g => /^Canadian prices of the regular versions/.test(g))) continue;
  const [t] = globalThis.Versions.canada(d).list; if (!t) continue;
  c.priceCA = t.price; c.priceCASrc = d.sources.find(s => s.id === t.src[0]).url;
  c.priceCANote = `${(d.gaps || []).some(g => /Canadian source gives no model year/.test(g)) ? '' : `${d.year} `}${globalThis.Versions.called(t)}, ${t.feesIncluded ? 'delivery and fees included' : t.dest ? `plus C$${t.dest.toLocaleString('en-US')} delivery and fees` : 'plus delivery'}`;
}
writeFileSync(new URL('cars.json', here), '[\n' + cars.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(`${cars.length} cars written`);

// Recalls for the model year on show. A missing car means not checked; an empty list means none were found.
if (process.argv[3]) {
  const r = JSON.parse(readFileSync(process.argv[3], 'utf8')), out = {};
  for (const c of cars) { const l = r.cars[c.id]?.[c.year]; if (l) out[c.id] = l.map(({ id, date, part, summary, risk, fix, doNotDrive, parkOutside }) => ({ id, date, part, summary, risk, fix, ...(doNotDrive && { doNotDrive }), ...(parkOutside && { parkOutside }) })); }
  // Transport Canada's list, when it lies next to the American one. Its license asks for a sentence wherever the list is shown.
  const f = join(dirname(process.argv[3]), 'recalls-canada.json'), n = existsSync(f) && JSON.parse(readFileSync(f, 'utf8')), north = {};
  if (n) for (const c of cars) { const l = n.cars[c.id]?.[c.year]; if (l) north[c.id] = l.map(({ id, date, issue, risk, fix, text }) => ({ id, date, summary: issue || text, risk: risk || '', fix: fix || '' })); }
  writeFileSync(new URL('recalls.json', here), JSON.stringify({ checked: r.retrieved, source: r.source, vinCheck: r.vinCheck, cars: out, ...(n && { canada: { checked: n.retrieved, source: n.source, url: n.url, licence: /Say: (.*)$/.exec(n.licence)[1], vinCheck: n.checkVin, cars: north } }) }, null, 1) + '\n');
  console.log(`Recalls written for ${Object.keys(out).length} cars`);
}
