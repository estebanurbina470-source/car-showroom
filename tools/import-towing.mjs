// Puts what makers say about towing into data/cars.json (`towSays`), only for the cars whose own row has no towing number. js/facts.js `tows` turns it into words. Run it after tools/import-cars.mjs, which writes that file anew.
// Usage: node tools/import-towing.mjs path/to/towing-says.json
// The sentences are ours, in our own words. A car that is missing there, or null, means nobody confirmed anything.
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../data/cars.json', import.meta.url), given = JSON.parse(readFileSync(process.argv[2], 'utf8')), cars = JSON.parse(readFileSync(file, 'utf8'));
// What a car's page says. year: the model year of the manual that was read
const SAY = {
  'honda-civic': y => `Honda’s ${y} manual says it is not designed to tow a trailer.`,
  'honda-hr-v': y => `Honda’s ${y} manual says it is not designed to tow a trailer and can’t do it safely.`,
  'honda-accord': y => `Honda’s ${y} manual says it is not designed to tow a trailer, and that no hitch should be fitted.`,
  'chevrolet-trax': y => `An owner reports that the ${y} manual says so. We could not read the manual ourselves.`,
  'hyundai-ioniq-5': y => `Hyundai’s ${y} manual covers towing only for cars with the long-range battery, and gives no figure there.`,
  'tesla-model-3': () => 'Only with Tesla’s $1,300 towing package, which the Performance can’t have.',
};
// The version the number is not for, and what is said of that one
const NOT = { 'tesla-model-3': ['Performance', 'Tesla doesn’t offer its towing package for the Performance.'] };
let n = 0; for (const c of cars) delete c.towSays;
for (const [id, o] of Object.entries(given)) {
  const c = cars.find(c => c.id === id); if (!c) { console.error(`No car ${id}`); process.exit(1); } if (!o || c.tow) continue;
  if (!SAY[id]) { console.error(`${id}: write a sentence for it in this file`); process.exit(1); }
  c.towSays = { ...(o.answer === 'not-designed' && { no: true }), ...(o.lb && { lb: o.lb, ...(o.lbNoBrakes && { light: o.lbNoBrakes }) }), say: SAY[id](o.year), ...(NOT[id] && { not: NOT[id] }), src: o.src }; n++;
}
writeFileSync(file, '[\n' + cars.map(c => JSON.stringify(c)).join(',\n') + '\n]\n'); console.log(`${n} cars written`);
