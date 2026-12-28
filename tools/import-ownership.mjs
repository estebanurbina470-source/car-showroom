// Copies what each car costs to keep into data/ownership.json: what it is still worth, insurance, and service with repairs and tires.
// Usage: node tools/import-ownership.mjs path/to/ownership.json
// Hybrids of gas models have figures of their own, filed under the gas model. How an estimate was made is said in the pages' own words, so a new kind of explanation stops the import until it has some.
import { readFileSync, writeFileSync } from 'node:fs';
import '../js/facts.js';
const top = new URL('..', import.meta.url), load = f => JSON.parse(readFileSync(f)), d = load(process.argv[2]), cars = load(new URL('data/cars.json', top)), { short } = globalThis.Facts, bad = [];
const NONE = 'We found no figure for this hybrid. ', more = f => { const n = Math.round((f - 1) * 1000) / 10; return n ? ` plus ${n}%` : ''; }, TOLD = [
  [/^The gas figure, times [\d.]+: Insure\.com gives (\$[\d,]+) for the (.+) and (\$[\d,]+) for the (.+)\.$/, (a, n, b, m) => `It is the gas version’s figure, moved by the gap Insure.com finds between the two: ${a} for the ${n}, ${b} for the ${m}.`],
  [/^No figure found\. The gas figure, times ([\d.]+), the (average )?step from gas to hybrid for the (.+)\.$/, (f, avg, who) => `${NONE}This is the gas version’s figure${more(f)}, the ${avg || ''}step from gas to hybrid for the ${who}.`],
  [/^Insurance\.com gives (\$[\d,]+) on its hybrid page, where every figure runs about 20% above the page used for the other cars.*Divided by 1\.2 so the cars compare\.$/, a => `Insurance.com gives ${a} on its hybrid page, where every figure runs about 20% above the page we use for the other cars. We divided it by 1.2 so the cars compare.`],
  [/^The gas figure, times [\d.]+, the ratio of Kelley Blue Book's 5-year service and repair costs for the \d+ hybrid \((\$[\d,]+)\) and gas version \((\$[\d,]+)\)\.( The gas figure is itself an average of similar cars\.)?$/, (a, b, avg) => `It is the gas version’s figure, moved by the gap Kelley Blue Book finds between the two over five years: ${a} for the hybrid, ${b} for the gas version.${avg || ''}`],
  [/^No figure found\. The same as the gas (.+)\.$/, n => `${NONE}This is the gas ${n}’s.`],
  [/^The gas figure, times [\d.]+, the ratio of Edmunds' 5-year service and repair costs for the \d+ (.+?) hybrid \((\$[\d,]+)\) and (.+?) gas version \((\$[\d,]+)\)(, both with all-wheel drive)?\.$/, (t, a, u, b, awd) => `It is the gas version’s figure, moved by the gap Edmunds finds between the two over five years: ${a} for the ${t} hybrid, ${b} for the ${u} with the gas engine${awd || ''}.`],
  [/^The 5-year figure is published\. The 7 and 10 year ones are the gas figures, lowered by the same share as at 5 years\.$/, () => 'The source gives 5 years only for this hybrid. For 7 and 10 years we lowered the gas version’s figures by the same share as at 5 years.'],
  [/^No figure found for this hybrid, which is new\. The gas figures, times ([\d.]+), the step from gas to hybrid for the (.+?)\. /, (f, who) => `This hybrid is new, so nobody has published a figure. We lowered the gas version’s by ${Math.round((1 - f) * 100)}%, the step from gas to hybrid for the ${who}.`],
];
const told = (who, s) => { for (const [re, say] of TOLD) { const m = re.exec(s); if (m) return say(...m.slice(1)); } bad.push(`${who}: no words yet for "${s}"`); };
const url = (who, u) => { if (!/^https:\/\//.test(u || '')) bad.push(`${who}: no source`); return u; }, num = (who, n, lo, hi) => { if (!(n >= lo && n <= hi)) bad.push(`${who}: ${n} is out of range`); return n; };
const base = (id, r) => { const l = [5, 7, 10].map(y => num(`${id}, worth after ${y} years`, r.left?.[y], 10, 90)); if (l[0] < l[1] || l[1] < l[2]) bad.push(`${id}: it can’t gain value`); return { left: r.left, leftSrc: url(`${id}, value`, r.leftSrc), ...(r.leftGuess && { leftGuess: r.leftGuess }), insurance: num(`${id}, insurance`, r.insurance, 1000, 6000), upkeep: num(`${id}, upkeep`, r.upkeep, 3, 20) }; };
const list = a => a.join(', ').replace(/, ([^,]*)$/, ' and $1'), out = { note: 'What a car costs to keep. left: percent of its new price it is still worth after 5, 7 and 10 years. insurance: dollars a year. upkeep: cents a mile for service, repairs and tires over the first 5 years. leftGuess: years worked out from similar cars. ...Read: which version was read. ...How: how an estimate was made. hybrids: the hybrid versions of gas models, under the gas model; version is the cheapest one.', checked: d.checked, insuranceSrc: url('insurance', d.insuranceSrc), cars: {}, hybrids: {} };
for (const c of cars) {
  const r = d.cars[c.id]; if (!r) { bad.push(`nothing about ${c.id}`); continue; }
  out.cars[c.id] = { ...base(c.id, r), ...(r.upkeepGuess ? { upkeepHow: `the average of the ${list(r.upkeepFrom.map(i => short(cars.find(o => o.id === i))))}` } : { upkeepRead: r.upkeepRead, upkeepSrc: url(`${c.id}, upkeep`, r.upkeepSrc) }) }; if (!r.upkeepGuess && !r.upkeepRead) bad.push(`${c.id}: which version was read for its upkeep?`);
}
for (const [id, r] of Object.entries(d.hybrids || {})) {
  const c = cars.find(c => c.id === r.gas); if (!c) { bad.push(`${id}: no car called ${r.gas}`); continue; } const t = load(new URL(`data/deep/${c.id}.json`, top)).trims.find(t => t.id === r.startsAt); if (!/^hybrid$/i.test(t?.powertrain)) bad.push(`${id}: ${r.startsAt} is no hybrid version`);
  out.hybrids[c.id] = { version: r.startsAt, ...base(id, r), ...(r.leftFrom && { leftHow: told(id, r.leftFrom) }), insuranceHow: told(id, r.insuranceFrom), insuranceSrc: url(`${id}, insurance`, r.insuranceSrc), ...(r.upkeepGuess ? { upkeepHow: told(id, r.upkeepFrom) } : { upkeepRead: r.upkeepFrom.replace(/^Edmunds, |\.$/g, '') }), upkeepSrc: url(`${id}, upkeep`, r.upkeepSrc) };
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
writeFileSync(new URL('data/ownership.json', top), JSON.stringify(out) + '\n'); console.log(`${Object.keys(out.cars).length} cars and ${Object.keys(out.hybrids).length} hybrids, checked ${d.checked}`);
