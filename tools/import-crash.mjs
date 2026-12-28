// Copies the insurance institute's crash test results into data/crash.json, and refuses a car or a result that it doesn't know.
// Usage: node tools/import-crash.mjs path/to/iihs.json
// Results for an older design of a car are left out. What a result does and doesn't cover is said in SAY, because the pages show it. `gas` marks a result with a passenger in back that leaves out the hybrid.
import { readFileSync, writeFileSync } from 'node:fs';
import '../js/facts.js';
const top = new URL('..', import.meta.url), d = JSON.parse(readFileSync(process.argv[2])), cars = JSON.parse(readFileSync(new URL('data/cars.json', top))), F = globalThis.Facts, bad = [], out = {};
const BACK = 'Front crash, moderate overlap';
const SAY = {
  'honda-cr-v': 'Tested with the gas engine.', 'toyota-rav4': 'These are for the hybrid. The plug-in version got Marginal with a passenger in back.', 'toyota-corolla': 'These are for the sedan. The result with a passenger in back is for the gas engine only.',
  'honda-civic': 'These are for the sedan. The hatchback got Good with a passenger in back.', 'subaru-crosstrek': 'The result with a passenger in back is for cars built after November 2026. Earlier ones got Acceptable.', 'kia-telluride': 'The award is for cars built after June 2026. Earlier ones have Marginal headlights.',
  'ford-f-150': 'Tested with four full doors.', 'ram-1500': 'Tested with four full doors.', 'toyota-tundra': 'Tested with four full doors.', 'toyota-tacoma': 'Tested with four full doors.', 'chevrolet-trax': 'These are for the 2026 model. The institute doesn’t list the 2027 yet.',
  'jeep-grand-cherokee': 'The institute’s own pages disagree on the result with a passenger in back, so we leave it out.', 'jeep-wrangler': 'It has no automatic braking for people on foot.', 'subaru-forester': 'The institute doesn’t say whether these cover the hybrid.',
}, GAS = ['honda-cr-v', 'toyota-corolla'], OLD = { 'chevrolet-silverado-1500': 1, 'gmc-sierra-1500': 1 }, UNSURE = { 'jeep-grand-cherokee': [BACK] }, IF = { 'kia-telluride': ' if built after June 2026', 'subaru-crosstrek': ' if built after November 2026' };
for (const [id, r] of Object.entries(d.cars)) {
  const c = cars.find(c => c.id === id); if (!c) { bad.push(`no car called ${id}`); continue; } if (!/^https:\/\/www\.iihs\.org\//.test(r.src)) bad.push(`${id}: no source`);
  if (OLD[id]) { out[id] = { note: `The institute has tested only the older ${r.year} truck, not this new ${c.year} design.`, src: r.src }; continue; }
  if (r.year !== c.year && !SAY[id]) bad.push(`${id}: results for ${r.year}, the site shows the ${c.year}`);
  const ratings = Object.fromEntries(Object.entries(r.ratings).filter(([t, v]) => v && !UNSURE[id]?.includes(t))); for (const [t, v] of Object.entries(ratings)) if (!F.TESTS[t] || !F.grade(v)) bad.push(`${id}: ${t}, ${v}`);
  out[id] = { year: r.year, ...(r.award && { award: r.award + (IF[id] || '') }), ratings, ...(SAY[id] && { note: SAY[id] }), ...(GAS.includes(id) && { gas: 1 }), src: r.src };
}
for (const c of cars) if (!out[c.id]) bad.push(`nothing about ${c.id}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
writeFileSync(new URL('data/crash.json', top), JSON.stringify({ checked: d.checked, about: 'https://www.iihs.org/ratings/about-our-tests/moderate-overlap-front', cars: out }) + '\n');
console.log(`${Object.values(out).filter(r => r.ratings).length} cars with results, ${Object.values(out).filter(r => r.ratings?.[BACK]).length} of them with a passenger in back, checked ${d.checked}`);
