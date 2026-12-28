// Copies the list of new and coming cars into data/launches.json, and refuses it when a date or a price has no source.
// Usage: node tools/import-launches.mjs path/to/launches.json
import { readFileSync, writeFileSync } from 'node:fs';
const top = new URL('..', import.meta.url), d = JSON.parse(readFileSync(process.argv[2])), cars = JSON.parse(readFileSync(new URL('data/cars.json', top))), bad = [], STATES = ['on sale', 'arriving', 'coming', 'not planned'];
if (d.format !== 'launches/1') bad.push(`format ${d.format}`);
for (const l of d.launches) {
  const has = s => l.sources.some(x => x.id === s && /^https:/.test(x.url));
  for (const land of ['us', 'ca']) {
    const a = l.arrival[land], p = l.price[land]; if (a && (!STATES.includes(a.state) || !a.text || !has(a.source))) bad.push(`${l.id}: arrival ${land}`); if (p && (!(p.amount > 9000) || !has(p.source))) bad.push(`${l.id}: price ${land}`);
    if (a && a.state !== 'not planned' && a.sort && !/^\d{4}-\d\d$/.test(a.sort)) bad.push(`${l.id}: order ${land}`);
  }
  if (!l.new?.length || !l.checked) bad.push(`${l.id}: nothing new, or never checked`); if (l.carId && !cars.some(c => c.id === l.carId)) bad.push(`${l.id}: no car called ${l.carId}`);
}
if (new Set(d.launches.map(l => l.id)).size !== d.launches.length) bad.push('the same car twice');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
writeFileSync(new URL('data/launches.json', top), JSON.stringify(d) + '\n'); console.log(`${d.launches.length} coming cars, ${d.reveals.length} unveilings, checked ${d.checked}`);
