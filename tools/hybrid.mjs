import '../js/even.js';
import { pieces } from './pieces.mjs';

// "Gas or hybrid?": the cheapest hybrid of a model next to the gas version closest to it, and from how many miles a year the hybrid costs less to own.
// tools/car-page.mjs puts it on the page of every model whose hybrid has costs of its own in data/ownership.json. js/even.js moves it.
const MILES = { min: 5000, max: 50000, step: 500 }, SURE = 80000;

// The two versions and the sums between them. Nothing when the model has no such hybrid.
export function engines({ F, V }, c, d) {
  const h = c.also?.[0]; if (!h) return null;
  const at = (f, t) => f.trims[t.id] ?? f.trims.all, l = V.sale(d), mine = l.find(t => t.id === h.version), plain = t => t.name.replace(/\s*\bHybrid\b/, '').trim(), body = t => /Hatchback/.test(t.name);
  // What only one of two versions has. A feature nobody has confirmed for the other one doesn't count.
  const only = (a, b) => (d.features || []).filter(f => at(f, a) === 'standard' && ['none', 'option'].includes(at(f, b)));
  // The gas version with the same name comes first, then the one with the fewest differences, where an open question counts half. Another cab or body would be another car.
  const gap = (a, b) => (d.features || []).reduce((n, f) => n + (at(f, a) !== 'standard' || at(f, b) === 'standard' ? 0 : at(f, b) ? 1 : .5), 0), far = t => (plain(t) === plain(mine) ? 0 : 100) + gap(mine, t) + gap(t, mine) + (t.drive === mine.drive ? 0 : 2);
  const near = l.filter(t => t.powertrain === 'gas' && V.cab(t) === V.cab(mine) && body(t) === body(mine)).sort((x, y) => far(x) - far(y) || y.price - x.price)[0]; if (!near) return null;
  const g = globalThis.Explore.variant(c.base || c, d, near.id), sum = (x, miles) => F.perMile(x, { ...F.BASE, miles })?.all; if (sum(g, 10000) == null || sum(h, 10000) == null) return null;
  const line = x => { const [p, q] = [10000, 20000].map(m => sum(x, m)), b = (q - p) / 10000; return { a: p - b * 10000, b }; }, gas = line(g), hybrid = line(h), even = gas.b > hybrid.b ? Math.max(0, (hybrid.a - gas.a) / (gas.b - hybrid.b)) : Infinity;
  // Where the hybrid costs at least $300 more over five years, apart from its price.
  const [p, q] = [g, h].map(x => F.perMile(x)), but = [['lost', 'loses more value'], ['insurance', 'costs more to insure'], ['upkeep', 'needs more upkeep']].filter(([k]) => q[k] - p[k] >= 300).map(x => x[1]);
  return { g, h, near, mine, but, gas, hybrid, even, more: h.price - g.price, saves: (F.fuelCost(g) - F.fuelCost(h)) / F.BASE.miles, extra: [only(near, mine), only(mine, near)] };
}

// The two as names, and how the hybrid does in one short sentence.
const called = ({ S }, d, e) => { const [g, h] = [e.near, e.mine].map(t => S.called(d, t)); return [g, `${g} with gas`, /Hybrid/.test(h) ? h : `${h} Hybrid`]; };
const short$ = e => e.even <= MILES.max ? `The hybrid pays off from ${(Math.round(e.even / 1000) * 1000).toLocaleString('en-US')} miles a year.` : e.even > SURE ? 'The gas version costs less at any mileage.' : 'The gas version costs less for most people.';
// What the dial needs: both versions' totals and what to say about them.
const pair$ = ({ F, S, U }, e, names) => { const { g, h } = e; return { gas: { name: names[1], ...e.gas }, hybrid: { name: names[2], ...e.hybrid }, more: e.more, saves: e.saves, but: e.but.length && S.and(e.but), ...(e.saves * F.BASE.miles < 1 && { other: `Both get ${U.mpg(h.mpg)}. What the hybrid adds is ${h.drive === g.drive ? '' : `${F.DRIVE[h.drive]} and `}more power: ${h.hp} hp instead of ${g.hp}.` }) }; };

// Beside our pick: what it costs over five years next to the other engine. Where the hybrid takes long to pay for itself, it says what the money buys instead.
export function payback(kit, c, d, id) {
  const e = d && engines(kit, c, d), t = e && d.trims.find(t => t.id === id); if (!t) return '';
  const { g, h, even } = e, at = `${(Math.round(even / 1000) * 1000).toLocaleString('en-US')} miles a year`, more = [[h.mpg - g.mpg, 'more miles to the gallon'], [h.hp - g.hp, 'more horsepower']].filter(([n]) => n >= 2).map(([n, what]) => `${n} ${what}`);
  if (t.powertrain !== 'hybrid') return even > MILES.max ? `This one costs less to own than the hybrid, ${even > SURE ? 'however much you drive' : 'for most people'}.` : `The hybrid costs less to own only from about ${at}.`;
  return even <= 15000 ? `The hybrid costs less to own than the gas version from about ${at}.` : `The gas version costs less to own, ${even <= MILES.max ? `unless you drive about ${at} or more` : even > SURE ? 'however much you drive' : 'unless you drive far more than most people'}.${more.length ? ` What the hybrid gives you for the money is ${kit.S.and(more)}.` : ''}`;
}

// For the question box (js/ask.js): "Is the hybrid worth it?"
export function hybridAnswer(kit, c, d) {
  const e = d && engines(kit, c, d); if (!e) return null; const miles = kit.F.BASE.miles, [say, back] = globalThis.Even.say(pair$(kit, e, called(kit, d, e)), miles); return [short$(e), `At ${miles.toLocaleString('en-US')} miles ${say[0].toLowerCase()}${say.slice(1)} ${back}`, 'hybrid'];
}

export function hybridPart(kit, c, root) {
  const { F, S, U, OWN, esc, usd, src, deep, cap } = kit, { text, near$ } = pieces(kit), { Even } = globalThis, d = deep[c.id], e = engines(kit, c, d); if (!e) return '';
  const { g, h, extra } = e, names = called(kit, d, e), named = names.slice(1), two = pair$(kit, e, names);
  const start = F.BASE.miles, n = x => x.toLocaleString('en-US'), never = e.even > MILES.max, at = Math.min(1, Math.max(0, (e.even - MILES.min) / (MILES.max - MILES.min))), [say, back] = Even.say(two, start), pair = [g, h];
  // A line of the table. It is left out where the two are alike, or where one of the figures isn't known.
  const row = (t, get, f) => { const l = pair.map(get); return l.some(x => x == null) || l[0] === l[1] ? '' : `<tr><th scope="row">${t}</th>${l.map(x => `<td>${f(x)}</td>`).join('')}</tr>`; };
  const has = l => l.length ? esc(cap(S.and(l.map(f => S.low(S.plain(f)))))) : '<span class="none">Nothing more</span>';
  const TITLE = { lost: 'What it will be worth', insurance: 'Insurance', upkeep: 'Service, repairs and tires' }, how = k => { const [t, to] = F.why(h, F.perMile(h), k, OWN); return `<li>${TITLE[k]}<span>${text(t)}${src(to) ? ` Source: ${src(to)}` : ''}</span></li>`; };
  const table = `<table class="t-two"><thead><tr><td></td>${named.map(t => `<th scope="col">${text(t)}</th>`).join('')}</tr></thead><tbody><tr><th scope="row">Five years to own</th><td id="eGas">${near$(Even.total(two.gas, start))}</td><td id="eHybrid">${near$(Even.total(two.hybrid, start))}</td></tr>
${row('Price before delivery', x => x.price, usd)}${row('Gas mileage', x => x.mpg, U.mpg)}${row('Power', x => x.hp, x => `${x} hp`)}${row('Drive', x => x.drive, x => cap(F.DRIVE[x]))}${row('Trunk', x => c.type === 'Truck' ? null : x.cargo, U.vol)}${row('Tows up to', x => x.tow, U.lb)}${extra.some(l => l.length) ? `<tr><th scope="row">Only this one has</th>${extra.map(l => `<td>${has(l)}</td>`).join('')}</tr>` : ''}</tbody></table>`;
  return `<section class="sec tint" id="hybrid"><div class="open"><h2 data-rise>Gas or hybrid?</h2><p class="sub">${short$(e)}</p></div>
<div class="e-two"><div class="e-dial"><label for="eMiles">Miles you drive a year</label><output id="eOut" for="eMiles">${n(start)}</output><div class="e-road" style="--even:${never ? 2 : at.toFixed(4)}"><input type="range" id="eMiles" min="${MILES.min}" max="${MILES.max}" step="${MILES.step}" value="${start}" data-two="${esc(JSON.stringify(two))}">${never ? '' : '<p>Hybrid costs less</p>'}</div><p class="e-say" id="eSay" aria-live="polite">${text(say)}</p><p id="eBack">${text(back)}</p></div>
<div>${table}<p class="acts"><a class="btn" href="${root}showroom.html#${c.id}/features/${esc(h.version)}">See the hybrid on the car</a></p></div></div>
<p class="note">The ${text(names[0])} is the gas version closest to the ${text(named[1])}, the cheapest hybrid. The totals are estimates: lost value, delivery, loan interest, gas at $${F.BASE.gas} a gallon, insurance and upkeep.</p>
<details class="more"><summary>How we worked out the hybrid’s costs</summary><ul class="why">${['lost', 'insurance', 'upkeep'].map(how).join('')}</ul></details></section>`;
}
