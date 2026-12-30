import '../js/facts.js';
import '../js/even.js';
import { pieces } from './pieces.mjs';
import { slim } from './cost.mjs';

// "Gas or hybrid?": the cheapest hybrid of a model next to the gas version closest to it, and from how many miles a year the hybrid costs less to own.
// tools/car-page.mjs puts it on the page of every model whose hybrid has costs of its own in data/ownership.json. js/even.js moves it.
const { Even } = globalThis, { MILES, SURE } = Even;

const at = (f, t) => f.trims[t.id] ?? f.trims.all;
// The gas version closest to a hybrid. One with the same name comes first, then the one with the fewest differences, where an open question counts half. Another cab or body would be another car.
export function twin({ V }, d, mine) {
  const plain = t => t.name.replace(/\s*\bHybrid\b/, '').trim(), body = t => /Hatchback/.test(t.name), gap = (a, b) => (d.features || []).reduce((n, f) => n + (at(f, a) !== 'standard' || at(f, b) === 'standard' ? 0 : at(f, b) ? 1 : .5), 0), far = t => (plain(t) === plain(mine) ? 0 : 100) + gap(mine, t) + gap(t, mine) + (t.drive === mine.drive ? 0 : 2);
  return V.sale(d).filter(t => t.powertrain === 'gas' && V.cab(t) === V.cab(mine) && body(t) === body(mine)).sort((x, y) => far(x) - far(y) || y.price - x.price)[0];
}
// The two versions and the sums between them. Nothing when the model has no such hybrid.
export function engines(kit, c, d) {
  const h = c.also?.[0], mine = h && kit.V.sale(d).find(t => t.id === h.version), near = h && twin(kit, d, mine); if (!near) return null;
  // What only one of two versions has. A feature nobody has confirmed for the other one doesn't count.
  const only = (a, b) => (d.features || []).filter(f => at(f, a) === 'standard' && ['none', 'option'].includes(at(f, b)));
  const g = globalThis.Explore.variant(c.base || c, d, near.id), sums = Even.sums(g, h); return sums && { ...sums, g, h, near, mine, extra: [only(near, mine), only(mine, near)] };
}

// The two as names, and what to say of a hybrid that saves no gas.
const called = ({ S }, d, e) => { const [g, h] = [e.near, e.mine].map(t => S.called(d, t)); return [g, `${g} with gas`, /Hybrid/.test(h) ? h : `${h} Hybrid`]; };
const other = ({ F, U }, { g, h, saves }) => saves * F.BASE.miles < 1 ? `Both get ${U.mpg(h.mpg)}. What the hybrid adds is ${h.drive === g.drive ? '' : `${F.DRIVE[h.drive]} and `}more power: ${h.hp} hp instead of ${g.hp}.` : null;

// Beside our pick: what it costs over five years next to the other engine. Where the hybrid takes long to pay for itself, it says what the money buys instead.
export function payback(kit, c, d, id) {
  const e = d && engines(kit, c, d), t = e && d.trims.find(t => t.id === id); if (!t) return '';
  const { g, h, even } = e, at = `${(Math.round(even / 1000) * 1000).toLocaleString('en-US')} miles a year`, more = [[h.mpg - g.mpg, 'more miles to the gallon'], [h.hp - g.hp, 'more horsepower']].filter(([n]) => n >= 2).map(([n, what]) => `${n} ${what}`);
  if (t.powertrain !== 'hybrid') return even > MILES.max ? `This one costs less to own than the hybrid, ${even > SURE ? 'however much you drive' : 'for most people'}.` : `The hybrid costs less to own only from about ${at}.`;
  return even <= 15000 ? `The hybrid costs less to own than the gas version from about ${at}.` : `The gas version costs less to own, ${even <= MILES.max ? `unless you drive about ${at} or more` : even > SURE ? 'however much you drive' : 'unless you drive far more than most people'}.${more.length ? ` What the hybrid gives you for the money is ${kit.S.and(more)}.` : ''}`;
}

// For the question box (js/ask.js): "Is the hybrid worth it?"
export function hybridAnswer(kit, c, d) {
  const e = d && engines(kit, c, d); if (!e) return null; const miles = kit.F.BASE.miles, [say, back] = Even.say(e, called(kit, d, e).slice(1), miles, other(kit, e)); return [Even.short(e), `At ${miles.toLocaleString('en-US')} miles ${say[0].toLowerCase()}${say.slice(1)} ${back}`, 'hybrid'];
}

export function hybridPart(kit, c, root) {
  const { F, S, U, OWN, esc, usd, src, deep, cap } = kit, { text, near$ } = pieces(kit), d = deep[c.id], e = engines(kit, c, d); if (!e) return '';
  const { g, h, extra } = e, names = called(kit, d, e), named = names.slice(1), two = { g: slim(g), h: slim(h), names: named, other: other(kit, e) ?? undefined };
  const start = F.BASE.miles, n = x => x.toLocaleString('en-US'), [say, back] = Even.say(e, named, start, other(kit, e)), pair = [g, h];
  // A line of the table. It is left out where the two are alike, or where one of the figures isn't known.
  const row = (t, get, f) => { const l = pair.map(get); return l.some(x => x == null) || l[0] === l[1] ? '' : `<tr><th scope="row">${t}</th>${l.map(x => `<td>${f(x)}</td>`).join('')}</tr>`; };
  const has = l => l.length ? esc(cap(S.and(l.map(f => S.low(S.plain(f)))))) : '<span class="none">Nothing more</span>';
  const TITLE = { lost: 'What it will be worth', insurance: 'Insurance', upkeep: 'Service, repairs and tires' }, how = k => { const [t, to] = F.why(h, F.perMile(h), k, OWN); return `<li>${TITLE[k]}<span>${text(t)}${src(to) ? ` Source: ${src(to)}` : ''}</span></li>`; };
  const table = `<table class="t-two"><thead><tr><td></td>${named.map(t => `<th scope="col">${text(t)}</th>`).join('')}</tr></thead><tbody><tr><th scope="row">Five years to own</th><td id="eGas">${near$(Even.total(e.gas, start))}</td><td id="eHybrid">${near$(Even.total(e.hybrid, start))}</td></tr>
${row('Price before delivery', x => x.price, usd)}${row('Gas mileage', x => x.mpg, U.mpg)}${row('Power', x => x.hp, x => `${x} hp`)}${row('Drive', x => x.drive, x => cap(F.DRIVE[x]))}${row('Trunk', x => c.type === 'Truck' ? null : x.cargo, U.vol)}${row('Tows up to', x => x.tow, U.lb)}${extra.some(l => l.length) ? `<tr><th scope="row">Only this one has</th>${extra.map(l => `<td>${has(l)}</td>`).join('')}</tr>` : ''}</tbody></table>`;
  return `<section class="sec tint" id="hybrid" data-fold="hybrid"><h2 data-rise data-head>Gas or hybrid?<span class="sub" id="eSub">${Even.short(e)}</span></h2><div class="rest">
<div class="e-two"><div class="e-dial"><label for="eMiles">Miles you drive a year</label><output id="eOut" for="eMiles">${n(start)}</output><div class="e-road" style="--even:${Even.from(e)}"><input type="range" id="eMiles" min="${MILES.min}" max="${MILES.max}" step="${MILES.step}" value="${start}" data-two="${esc(JSON.stringify(two))}"><p id="eFrom"${e.even > MILES.max ? ' hidden' : ''}>Hybrid costs less</p></div><p class="e-say" id="eSay" aria-live="polite">${text(say)}</p><p id="eBack">${text(back)}</p></div>
<div>${table}<p class="acts"><a class="btn" href="${root}showroom.html#${c.id}/features/${esc(h.version)}">See the hybrid on the car</a>${kit.works[F.key(h)] ? `<a class="btn" href="#works/hybrid">See what’s inside it</a>` : `<a class="btn" href="${root}learn/#engine/hybrid">How a hybrid works</a>`}</p></div></div>
<p class="note">The ${text(names[0])} is the gas version closest to the ${text(named[1])}, the cheapest hybrid. The totals are estimates: lost value, delivery, loan interest, gas at <span id="ePump">$${F.BASE.gas.toFixed(2)}</span> a gallon, insurance and upkeep.</p>
<details class="more"><summary>How we worked out the hybrid’s costs</summary><ul class="why">${['lost', 'insurance', 'upkeep'].map(how).join('')}</ul></details></div></section>`;
}
