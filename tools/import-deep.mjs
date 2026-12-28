// Checks one car's deep file and copies it to data/deep/, where the showroom reads it.
// Usage: node tools/import-deep.mjs path/to/toyota-rav4-2027.json [more files]
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
const dir = new URL('../data/deep/', import.meta.url), cars = JSON.parse(readFileSync(new URL('../data/cars.json', import.meta.url)));
const PARTS = ['power', 'wheels', 'lights', 'outside', 'front-seats', 'rear-seats', 'screen', 'cargo', 'safety', 'size', 'underneath', 'ownership'], STATES = ['standard', 'option', 'none'];
// Safety features that a car's file leaves out, each looked up on the maker's own page: [state, on which versions, the pages, the names as in the other files].
// Since May 2018 the law in the United States and in Canada has asked for a backup camera on every new car.
const US = t => t.country !== 'CA', PAGES = {
  'camera-us': ['US government, the backup camera rule', 'https://www.federalregister.gov/documents/2014/04/07/2014-07469/federal-motor-vehicle-safety-standards-rear-visibility', '2026-12-28'],
  'camera-ca': ['Government of Canada, the backup camera rule', 'https://gazette.gc.ca/rp-pr/p2/2017/2017-11-15/html/sor-dors231-eng.html', '2026-12-28'],
  'ford-xl': ['Ford, 2027 Maverick XL', 'https://www.ford.com/trucks/maverick/models/xl/', '2026-12-28'], 'ford-xlt': ['Ford, 2027 Maverick XLT', 'https://www.ford.com/trucks/maverick/models/xlt/', '2026-12-28'],
  'ford-lobo': ['Ford, 2027 Maverick Lobo', 'https://www.ford.com/trucks/maverick/models/lobo/', '2026-12-28'], 'ford-lariat': ['Ford, 2027 Maverick Lariat', 'https://www.ford.com/trucks/maverick/models/lariat/', '2026-12-28'], 'ford-tremor': ['Ford, 2027 Maverick Tremor', 'https://www.ford.com/trucks/maverick/models/tremor/', '2026-12-28'],
  'tesla-standard': ['Tesla, what comes standard', 'https://www.tesla.com/support/autopilot', '2026-12-28'], 'tesla-lanes': ['Tesla, Model 3 owner’s manual', 'https://www.tesla.com/ownersmanual/model3/en_nz/GUID-ADA05DFF-963D-477D-9A51-FA8C8F6429F1.html', '2026-12-28'],
};
const SURE = {
  'mazda-cx-5': [['standard', US, ['mazda'], ['Automatic emergency braking', 'Adaptive cruise control', 'Lane keeping help', 'Blind spot monitor', 'Rear cross-traffic alert', 'Safe exit alert', 'Parking sensors with automatic braking', 'Road sign reader']]],
  'ford-maverick': [['standard', US, ['ford-xl', 'ford-xlt', 'ford-lobo', 'ford-lariat', 'ford-tremor'], ['Automatic emergency braking', 'Lane keeping help', 'Automatic high beams']], ['standard', t => /tremor/.test(t.id), ['ford-tremor'], ['Adaptive cruise control', '360-degree camera']], ['option', t => /lobo-awd/.test(t.id), ['ford-lobo'], ['Adaptive cruise control', '360-degree camera']]],
  'tesla-model-3': [['standard', () => true, ['tesla-standard'], ['Automatic emergency braking', 'Adaptive cruise control']], ['standard', () => true, ['tesla-standard', 'tesla-lanes'], ['Lane keeping help']]],
}, PATTERN = ['toyota-rav4', 'honda-cr-v'].flatMap(id => JSON.parse(readFileSync(new URL(`${id}.json`, dir))).features);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
mkdirSync(dir, { recursive: true });
for (const f of process.argv.slice(2)) {
  const d = JSON.parse(readFileSync(f)), id = slug(`${d.make} ${d.model}`), bad = [], trims = new Set(d.trims.map(t => t.id)), sources = new Set(d.sources.map(s => s.id));
  if (!cars.some(c => c.id === id)) bad.push(`${id} is not in data/cars.json`);
  for (const s of d.sources) if (!/^https:\/\//.test(s.url)) bad.push(`source ${s.id} has no https address`);
  for (const t of d.trims) if (!(t.price > 0)) bad.push(`version ${t.id} has no price`);
  const check = (what, r, by) => { if (!r.src?.length) bad.push(`${what} has no source`); for (const s of r.src || []) if (!sources.has(s)) bad.push(`${what} names an unknown source, ${s}`); for (const t of Array.isArray(by) ? by : Object.keys(by || {})) if (t !== 'all' && !trims.has(t)) bad.push(`${what} names an unknown version, ${t}`); };
  for (const s of d.specs) { check(s.label, s, s.values); if (!PARTS.includes(s.part)) bad.push(`${s.label} is on an unknown part, ${s.part}`); }
  for (const s of d.features) { check(s.name, s, s.trims); if (!PARTS.includes(s.part)) bad.push(`${s.name} is on an unknown part, ${s.part}`); for (const v of Object.values(s.trims)) if (!STATES.includes(v)) bad.push(`${s.name} has an unknown state, ${v}`); }
  for (const k of ['colors', 'interiors', 'wheels', 'packages']) for (const r of d[k] || []) check(r.name, r, r.trims);
  for (const r of [...(d.colors || []), ...(d.interiors || []), ...(d.wheels || [])]) if (!/^#[0-9a-f]{6}$/i.test(r.hex)) bad.push(`${r.name} has no screen color`);
  if (bad.length) { console.error(`${f} was not imported:\n- ${[...new Set(bad)].join('\n- ')}`); process.exit(1); }
  // What the law or the maker puts on a car whose file says nothing about it. What the file says goes first.
  const sure = (name, state, on, page) => {
    let f = d.features.find(f => f.name === name); if (f?.trims.all) return; const open = d.trims.filter(t => on(t) && !f?.trims[t.id]).map(t => t.id); if (!open.length) return;
    if (!f) { const like = PATTERN.find(f => f.name === name); d.features.push(f = { group: like.group, name, part: like.part, plain: like.plain, trims: {}, src: [] }); }
    for (const t of open) f.trims[t] = state; for (const k of page) { if (!f.src.includes(k)) f.src.push(k); if (!d.sources.some(s => s.id === k)) d.sources.push({ id: k, title: PAGES[k][0], url: PAGES[k][1], date: PAGES[k][2], kind: 'official' }); }
  };
  const seen = t => d.features.some(f => /^Backup camera/.test(f.name) && (f.trims.all || f.trims[t.id]) === 'standard');
  sure('Backup camera', 'standard', t => US(t) && !seen(t), ['camera-us']); sure('Backup camera', 'standard', t => !US(t) && !seen(t), ['camera-ca']);
  for (const [state, on, page, names] of SURE[id] || []) for (const name of names) sure(name, state, on, page);
  delete d.format; delete d.parts; for (const r of [...(d.interiors || []), ...(d.wheels || [])]) delete r.hexKind;
  writeFileSync(new URL(`${id}.json`, dir), JSON.stringify(d) + '\n'); console.log(`${id}: ${d.trims.length} versions, ${d.specs.length} specs, ${d.features.length} features`);
}
writeFileSync(new URL('index.json', dir), JSON.stringify(readdirSync(dir).filter(f => f !== 'index.json').map(f => f.replace('.json', ''))) + '\n');
