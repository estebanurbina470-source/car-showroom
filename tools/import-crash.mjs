// Copies the insurance institute's crash test results into data/crash.json, and refuses a car or a result that it doesn't know.
// Usage: node tools/import-crash.mjs path/to/iihs.json path/to/parts.json
// parts.json: how each part of each dummy did in the three crashes, read on every car's own page. `belt` is what the institute calls restraints and dummy kinematics, `cushion` head protection, `cabin` structure and safety cage. The corner is tested once on each side, and `decides` names the side with the lower result.
// Results for an older design of a car are left out. What a result does and doesn't cover is said in SAY, because the pages show it.
// Hybrids of gas models: for most the institute doesn't say whether the model's results count (QUIET). HYBRID holds what it says about the others, read on each car's own page on 2026-12-28.
import { readFileSync, writeFileSync } from 'node:fs';
import '../js/facts.js';
const top = new URL('..', import.meta.url), d = JSON.parse(readFileSync(process.argv[2])), PARTS = JSON.parse(readFileSync(process.argv[3])), cars = JSON.parse(readFileSync(new URL('data/cars.json', top))), F = globalThis.Facts, bad = [], out = {};
const BACK = 'Front crash, moderate overlap';
const SAY = {
  'honda-cr-v': 'Tested with the gas engine.', 'toyota-rav4': 'These are for the hybrid. The plug-in version got Marginal with a passenger in back.', 'toyota-corolla': 'These are for the sedan. The institute says the result with a passenger in back doesn’t count for the hybrid.',
  'honda-civic': 'These are for the sedan. The hatchback got Good with a passenger in back.', 'subaru-crosstrek': 'The result with a passenger in back is for cars built after November 2026. Earlier ones got Acceptable. The hybrid has results of its own: Good in every test.', 'kia-telluride': 'The award is for cars built after June 2026. All of those have Good headlights, earlier ones Marginal.',
  'ford-f-150': 'Tested with four full doors.', 'ram-1500': 'Tested with four full doors.', 'toyota-tundra': 'Tested with four full doors.', 'toyota-tacoma': 'Tested with four full doors.', 'chevrolet-trax': 'These are for the 2026 model. The institute doesn’t list the 2027 yet.',
  'jeep-grand-cherokee': 'The institute’s own pages disagree on the result with a passenger in back, so we leave it out.', 'jeep-wrangler': 'It has no automatic braking for people on foot.',
}, QUIET = ['honda-cr-v', 'honda-accord', 'honda-civic', 'hyundai-elantra', 'hyundai-tucson', 'kia-sportage', 'kia-telluride', 'nissan-rogue', 'subaru-forester', 'toyota-grand-highlander', 'toyota-tacoma', 'toyota-tundra'], OLD = { 'chevrolet-silverado-1500': 1, 'gmc-sierra-1500': 1 }, UNSURE = { 'jeep-grand-cherokee': [BACK] }, IF = { 'kia-telluride': ' if built after June 2026', 'subaru-crosstrek': ' if built after November 2026' };
// Results that differ by build date, not by trim: the pages show what the cars with the award got, and SAY tells about the earlier ones. Read on the car's own page on 2026-12-29. [what the list says, what the pages show]
const BUILT = { 'kia-telluride': { Headlights: ['Good or Marginal, by trim', 'Good'] } };
// Which trims have which headlights, read on each car's own page on 2026-12-29: a sentence for the car's page, a few words for the page with every car.
const LIGHTS = {
  'hyundai-tucson': ['Good on the Limited, Acceptable on the SE, SEL and XRT.', 'Good on the Limited'],
  'kia-sportage': ['Good on the SX-Prestige and X-Pro Prestige, Acceptable on the LX, EX, X-Line and SX.', 'Good on the Prestige trims'],
  'mazda-cx-5': ['Good on the Premium Plus, Acceptable on the S, Select, Preferred and Premium.', 'Good on the Premium Plus'],
  'hyundai-ioniq-5': ['Good on the XRT and Limited, Acceptable on the SE and SEL.', 'Good on the XRT and Limited'],
  'toyota-tundra': ['Good from the Platinum up, and on a Limited with the Premium package. Acceptable on the SR, SR5 and any other Limited.', 'Good from the Platinum up'],
  'ford-f-150': ['Good on the XL, STX and XLT, Acceptable on the Lariat, King Ranch and Platinum. The Raptor comes with either.', 'Good on the XL, STX and XLT'],
  'ram-1500': ['Good on the Limited, Tungsten, RHO and TRX, Acceptable on the Tradesman, Big Horn, Laramie and Rebel.', 'Good on the RHO and Limited'],
  'ford-maverick': ['Good on the Lobo, Lariat and Tremor, Acceptable on the XL and XLT.', 'Good from the Lobo up'],
  'jeep-wrangler': ['Marginal with LED lamps and automatic high beams. With any others it got Poor.', 'Marginal at best'],
};
const HYBRID = {
  'toyota-corolla': ({ [BACK]: gas, ...ratings }, r) => ({ year: r.year, ratings, gasBack: gas, note: `These are for the sedan. With a passenger in back the gas version got ${gas}${{ Poor: ', the lowest result', Marginal: ', the second-lowest result' }[gas] || ''}. The institute says that doesn’t count for the hybrid.`, src: 'https://www.iihs.org/ratings/vehicle/toyota/corolla-4-door-sedan/2027' }),
  'subaru-crosstrek': () => ({ year: 2027, award: 'Top Safety Pick+', ratings: { [BACK]: 'Good', 'Front crash, small overlap': 'Good', 'Side crash': 'Good', Headlights: 'Good', 'Avoiding other cars': 'Good', 'Avoiding pedestrians': 'Good', 'Seat belt reminders': 'Good', 'Child seat anchors': 'Good+' }, note: 'These are for the hybrid itself.', src: 'https://www.iihs.org/ratings/vehicle/subaru/crosstrek-hybrid-4-door-wagon/2027' }),
};
const WORD = { G: 'Good', A: 'Acceptable', M: 'Marginal', P: 'Poor' }, worst = (...l) => ['P', 'M', 'A', 'G'].find(v => l.includes(v));
// The three crashes of one car, part by part. Every overall result must be the one that the institute's list gives, and a result that we leave out stays out here too.
const three = (id, ratings) => { const p = PARTS.cars[id]; if (!p) { bad.push(`${id}: nothing about its dummies`); return; } const { src, corner: c, front, side } = p, both = c && [c['driver side'].overall, c['passenger side'].overall], out = { src }; for (const [t, v] of [['Front crash, small overlap', both && worst(...both)], [BACK, front?.overall], ['Side crash', side?.overall]]) if (v && ratings[t] && WORD[v] !== ratings[t]) bad.push(`${id}: ${t} is ${ratings[t]}, but its own page says ${WORD[v]}`); if (c && ratings['Front crash, small overlap']) out.corner = { decides: both[0] !== both[1] && worst(...both) === both[1] ? 'passenger side' : 'driver side', ...c }; if (front && ratings[BACK]) out.front = front; if (side && ratings['Side crash']) out.side = side; return out; };
for (const [id, r] of Object.entries(d.cars)) {
  const c = cars.find(c => c.id === id); if (!c) { bad.push(`no car called ${id}`); continue; } if (!/^https:\/\/www\.iihs\.org\//.test(r.src)) bad.push(`${id}: no source`);
  if (OLD[id]) { out[id] = { note: `The institute has tested only the older ${r.year} truck, not this new ${c.year} design.`, src: r.src }; continue; }
  if (r.year !== c.year && !SAY[id]) bad.push(`${id}: results for ${r.year}, the site shows the ${c.year}`);
  const quiet = QUIET.includes(id), note = [SAY[id], quiet && F.UNSAID].filter(Boolean).join(' '), ratings = Object.fromEntries(Object.entries(r.ratings).filter(([t, v]) => v && !UNSURE[id]?.includes(t))); for (const [t, [was, now]] of Object.entries(BUILT[id] || {})) { if (![was, now].includes(ratings[t])) bad.push(`${id}: ${t} is ${ratings[t]}, look again at which cars it is for`); ratings[t] = now; } for (const [t, v] of Object.entries(ratings)) if (!F.TESTS[t] || !F.grade(v)) bad.push(`${id}: ${t}, ${v}`);
  if (/by trim/.test(ratings.Headlights || '') !== !!LIGHTS[id]) bad.push(`${id}: which trims have which headlights?`);
  out[id] = { year: r.year, ...(r.award && { award: r.award + (IF[id] || '') }), ratings, ...(LIGHTS[id] && { lights: LIGHTS[id] }), parts: three(id, ratings), ...(note && { note }), ...(quiet && { quiet: 1 }), src: r.src, ...(HYBRID[id] && { hybrid: HYBRID[id](ratings, r) }) };
}
for (const c of cars) if (!out[c.id]) bad.push(`nothing about ${c.id}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
writeFileSync(new URL('data/crash.json', top), JSON.stringify({ checked: d.checked, about: 'https://www.iihs.org/ratings/about-our-tests/moderate-overlap-front', cars: out }) + '\n');
console.log(`${Object.values(out).filter(r => r.ratings).length} cars with results, ${Object.values(out).filter(r => r.ratings?.[BACK]).length} of them with a passenger in back, checked ${d.checked}`);
