// What changes the monthly cost from one buyer to the next: sales tax and insurance by state, insurance by age, and loan rates by credit score.
//   node tools/import-states.mjs <by-state.json>  →  data/states.json
// The table is kept by whoever collects the data, with the source and the state of the check beside every figure. This takes what the pages use, in short keys:
//   n name · t state rate in percent · l average local rate (null: there is one, and nobody has confirmed it for cars) · first: local tax counts only up to that price · extra: dollars on top
//   max, min, add: dollars · over: [price, rate] a higher rate on the whole price above it · dc: the table of the District of Columbia · rule, note: in words · td: 1 where a trade-in lowers the taxed price · s: sources
//   i: [insurance against the US average, lowest source, highest source] · ok: whether those sources are close to each other · is: their sources
import { readFileSync, writeFileSync } from 'fs';

const [, , from] = process.argv; if (!from) { console.error('node tools/import-states.mjs <by-state.json>'); process.exit(1); }
const raw = JSON.parse(readFileSync(from)), stop = t => { console.error(t); process.exit(1); }, num = (v, what, lo, hi) => typeof v === 'number' && v >= lo && v <= hi ? v : stop(`${what}: ${v} is not a number between ${lo} and ${hi}`), used = new Set(), keys = l => (l || []).map(k => (raw.sources[k] || stop(`No source called ${k}`), used.add(k), k));
const drop = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)));

const states = Object.fromEntries(Object.entries(raw.states).map(([id, { name, tax, insurance: ins }]) => {
  const r = tax.rule || {}, l = tax.local || {}, tier = r.tiers?.find(t => t.above), table = r.table;
  // Every source of the tax, the state's own page first.
  const src = [...new Set([...keys(r.src), ...keys(l.src), ...keys(tax.src)])];
  if (tax.stateRate == null && !table) stop(`${name}: no rate and no table`);
  if (l.applies && l.averageRate === 0) stop(`${name}: local tax applies, and its average is 0`);
  if (r.tiers && tier?.appliesTo !== 'whole price') stop(`${name}: a rate for part of the price is new here, see js/facts.js`);
  return [id, drop({
    n: name, t: tax.stateRate == null ? undefined : num(tax.stateRate, name, 0, 15), l: l.applies ? l.averageRate == null ? null : num(l.averageRate, name, 0, 10) : 0, first: l.limit?.firstDollars, extra: l.limit?.extraDollars,
    max: r.maxDollars, min: r.minDollars, add: r.addDollars, over: tier && [tier.above, tier.rate], dc: table?.rows.map(x => x.rates), td: tax.tradeInLowersTax === true ? 1 : undefined, rule: r.text, note: l.applies && (l.averageRate == null || l.limit) ? l.note : undefined, s: src,
    i: [num(ins.vsUS, name, .3, 3), num(ins.low, name, .3, 3), num(ins.high, name, .3, 3)], ok: ins.status === 'Confirmed' ? 1 : 0, is: keys(ins.src).length ? keys(ins.src) : undefined,
  })];
}));
if (Object.keys(states).length !== 51) stop(`${Object.keys(states).length} states, not 51`);
const ages = raw.insuranceByAge.rows.map(r => [num(r.age, 'age', 14, 100), num(r.vsAge40, `age ${r.age}`, .5, 6)]).sort((a, b) => a[0] - b[0]), loans = raw.loanRates.tiers.map(t => [...t.score.split(' to ').map(Number), num(t.rate, t.score, 0, 40)]).sort((a, b) => b[0] - a[0]);
keys(raw.insuranceByAge.src); keys(raw.loanRates.src);
const out = { checked: raw.checked, states, ages, ageSrc: raw.insuranceByAge.src, loans, average: num(raw.loanRates.average, 'the average rate', 0, 40), quarter: raw.loanRates.quarter, loanSrc: raw.loanRates.src, sources: Object.fromEntries([...used].map(k => [k, [raw.sources[k].title, encodeURI(decodeURI(raw.sources[k].url))]])) };
writeFileSync(new URL('../data/states.json', import.meta.url), JSON.stringify(out));
console.log(`${Object.keys(states).length} states, ${ages.length} ages, ${loans.length} credit scores written (${raw.checked})`);
