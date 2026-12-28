// Checks one car's deep file and copies it to data/deep/, where the showroom reads it.
// Usage: node tools/import-deep.mjs path/to/toyota-rav4-2027.json [more files]
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
const dir = new URL('../data/deep/', import.meta.url), cars = JSON.parse(readFileSync(new URL('../data/cars.json', import.meta.url)));
const PARTS = ['power', 'wheels', 'lights', 'outside', 'front-seats', 'rear-seats', 'screen', 'cargo', 'safety', 'size', 'underneath', 'ownership'], STATES = ['standard', 'option', 'none'];
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Figures found after a car's file was made, each with its source. They fill what the file leaves open. With `instead`, the maker's own sheet replaces what the file says.
const FOUND = JSON.parse(readFileSync(new URL('../data/found.json', import.meta.url)));
mkdirSync(dir, { recursive: true });
for (const f of process.argv.slice(2)) {
  const d = JSON.parse(readFileSync(f)), id = slug(`${d.make} ${d.model}`), bad = [], trims = new Set(d.trims.map(t => t.id)), sources = new Set(d.sources.map(s => s.id));
  if (!cars.some(c => c.id === id)) bad.push(`${id} is not in data/cars.json`);
  for (const s of d.sources) if (!/^https:\/\//.test(s.url)) bad.push(`source ${s.id} has no https address`);
  for (const t of d.trims) if (!(t.price > 0)) bad.push(`version ${t.id} has no price`);
  for (const n of FOUND.filter(n => n.car === id)) {
    const r = d.specs.find(s => s.key === n.key); if (n.instead) Object.assign(r, { values: {}, src: [], note: undefined }); for (const [t, v] of Object.entries(n.values)) r.values[t] ??= v;
    if (!sources.has(n.source.id)) { sources.add(n.source.id); d.sources.push(n.source); } r.src = [...new Set([...r.src, n.source.id])]; r.note = [r.note, n.note].filter(Boolean).join(' ') || undefined;
  }
  const check = (what, r, by) => { if (!r.src?.length) bad.push(`${what} has no source`); for (const s of r.src || []) if (!sources.has(s)) bad.push(`${what} names an unknown source, ${s}`); for (const t of Array.isArray(by) ? by : Object.keys(by || {})) if (t !== 'all' && !trims.has(t)) bad.push(`${what} names an unknown version, ${t}`); };
  for (const s of d.specs) { check(s.label, s, s.values); if (!PARTS.includes(s.part)) bad.push(`${s.label} is on an unknown part, ${s.part}`); }
  for (const s of d.features) { check(s.name, s, s.trims); if (!PARTS.includes(s.part)) bad.push(`${s.name} is on an unknown part, ${s.part}`); for (const v of Object.values(s.trims)) if (!STATES.includes(v)) bad.push(`${s.name} has an unknown state, ${v}`); }
  for (const k of ['colors', 'interiors', 'wheels', 'packages']) for (const r of d[k] || []) check(r.name, r, r.trims);
  for (const r of [...(d.colors || []), ...(d.interiors || []), ...(d.wheels || [])]) if (!/^#[0-9a-f]{6}$/i.test(r.hex)) bad.push(`${r.name} has no screen color`);
  if (bad.length) { console.error(`${f} was not imported:\n- ${[...new Set(bad)].join('\n- ')}`); process.exit(1); }
  // The law in the United States and Canada has asked for a backup camera on every new car since May 2018, so a version without an answer has one.
  for (const s of d.features) if (/^backup camera$/i.test(s.name) && !s.trims.all) for (const t of d.trims) s.trims[t.id] ??= 'standard';
  delete d.format; delete d.parts; for (const r of [...(d.interiors || []), ...(d.wheels || [])]) delete r.hexKind;
  writeFileSync(new URL(`${id}.json`, dir), JSON.stringify(d) + '\n'); console.log(`${id}: ${d.trims.length} versions, ${d.specs.length} specs, ${d.features.length} features`);
}
writeFileSync(new URL('index.json', dir), JSON.stringify(readdirSync(dir).filter(f => f !== 'index.json').map(f => f.replace('.json', ''))) + '\n');
