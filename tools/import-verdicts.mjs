// Copies our verdict on each car, and the trim we would buy, into data/verdicts.json and data/picks.json. The prices are checked against the trims, because the words quote them.
// Usage: node tools/import-verdicts.mjs path/to/verdicts
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const from = process.argv[2], top = new URL('..', import.meta.url), cars = JSON.parse(readFileSync(new URL('data/cars.json', top))), all = {}, odd = [];
// A few words that can be read two ways. "That adds 278 horsepower instead of 228" sounds like 278 more.
const plain = v => JSON.parse(JSON.stringify(v).replace(/That adds (?=\d+ horsepower instead of)/g, 'That gets you '));
for (const f of readdirSync(from).filter(f => /-\d{4}\.json$/.test(f)).sort()) {
  const v = plain(JSON.parse(readFileSync(`${from}/${f}`))), id = v.id.replace(/-\d{4}$/, ''), file = new URL(`data/deep/${id}.json`, top); if (!cars.some(c => c.id === id) || v.status !== 'ready') { console.log(`${id}: left out`); continue; }
  const trims = existsSync(file) ? JSON.parse(readFileSync(file)).trims : [], price = i => trims.find(t => t.id === i)?.price;
  for (const [land, p] of Object.entries(v.pick)) { const n = price(p.trim); if (n == null) odd.push(`${id}: its pick, ${p.trim}, is not one of its trims`); else if (!p.cab && land === 'US' && n !== p.price) odd.push(`${id}: its pick costs $${n}, not $${p.price}`); }
  for (const s of v.stepUps || []) if (price(s.trim) == null) odd.push(`${id}: a step up, ${s.trim}, is not one of its trims`);
  all[id] = { checked: v.checked, basis: v.basis, ...v.verdict, pick: v.pick, stepUps: v.stepUps || [] };
}
writeFileSync(new URL('data/verdicts.json', top), JSON.stringify(all) + '\n'); writeFileSync(new URL('data/picks.json', top), JSON.stringify(Object.fromEntries(Object.entries(all).filter(([, v]) => v.pick.US).map(([id, v]) => [id, v.pick.US.trim]))) + '\n'); // the showroom only needs to know which trim it is console.log(`${Object.keys(all).length} verdicts${odd.length ? '\n- ' + odd.join('\n- ') : ''}`);
const none = cars.filter(c => !all[c.id]).map(c => c.id); if (none.length) console.log('No verdict yet: ' + none.join(', '));
