import { pieces } from './pieces.mjs';
import { months } from './monthly-page.mjs';

// My plan (plan/): the car someone saved with what it costs them each month, what is still an estimate, the page they take to the dealer, their other cars beside it, and the message that sends it all to someone else.
// js/plan.js fills it with the cars saved on the device, or with the ones in a link. This file writes the page as it is before anything is saved. The look is css/plan.css, on top of css/monthly.css.
// [what, its key, which way is better, how the best one is described]
const ROWS = [['Price', 'price', -1, 'has the lowest price'], ['Monthly cost', 'month', -1, 'has the lowest monthly cost'], ['To own, five years', 'own', -1, 'is the cheapest to own'], ['Gas mileage', 'gas', 1, 'uses the least gas'], ['Trunk', 'trunk', 1, 'has the biggest trunk'], ['Rear legroom', 'leg', 1, 'has the most rear legroom'], ['Seats', 'seats', 1, 'seats the most people'], ['Crash rating', 'stars', 1, 'did best in crash tests'], ['Towing, up to', 'tow', 1, 'tows the most'], ['Length', 'len', 0]];
// What people look for on a car first, in this order: the name in our files, and how the page for the dealer calls it.
const WANT = [['Adaptive cruise control'], ['Blind spot monitor'], ['Wireless Apple CarPlay and Android Auto', 'Wireless CarPlay and Android Auto'], ['Keyless entry and push-button start', 'Push-button start'], ['Heated front seats'], ['Power tailgate'], ['360-degree camera'], ['Panoramic glass roof'], ['Power moonroof'], ['Leather seats'], ['Leather-like seats'], ['Heated steering wheel'], ['Cooled front seats'], ['Power driver seat'], ['Two-zone climate control'], ['Remote start'], ['Wireless phone charging'], ['Built-in navigation'], ['Head-up display'], ['Heated rear seats'], ['Premium sound'], ['Rear cross-traffic alert'], ['LED headlights'], ['Tow hitch receiver'], ['Roof rails'], ['Trailer brake controller'], ['Spray-in bed liner'], ['Skid plates']];

export function planPage(kit) {
  const { F, U, V, BEST, CARS, SITE, deep, esc, usd, name, short, cap, heart, page, spoken, coming } = kit, { text } = pieces(kit), root = '../', byId = i => CARS.find(c => c.id === i), D = months(kit), { Monthly: M } = globalThis;
  // The figures of one version that its price and its costs don't tell: [figure, how it reads, what it may be compared with, a word under it]
  const facts = c => { const weak = F.weak(c.tests?.ratings), tow = F.tows(c); return Object.fromEntries(Object.entries({
    gas: c.kwh ? c.range && [c.range, `${c.range} mi`, 'electric', 'Electric, on one charge'] : c.mpg && [c.mpg, `${c.mpg} mpg`], leg: c.legR && [c.legR, `${c.legR} in`],
    trunk: c.type === 'Truck' ? [0, 'Open bed', 'bed'] : c.cargo && [c.cargo, `${c.cargo} cu ft`, String(F.cargoRow(c)), cap(F.cargoKind(c))], seats: c.seats && [c.seats, String(c.seats)],
    stars: weak ? [c.stars || 0, c.stars ? `${c.stars} of 5` : 'Not rated yet', c.stars ? `weak ${c.id}` : 'none', weak] : c.stars ? [c.stars, `${c.stars} of 5`] : [0, 'Not rated yet', 'none'],
    tow: tow.lb ? [tow.lb, U.lb(tow.lb)] : tow.no && [0, 'Not made to tow', 'none'], len: c.len && [c.len, BEST.feet(c.len)] }).filter(e => e[1])); };
  const WHEELS = { Front: 'front-wheel drive', Rear: 'rear-wheel drive', Four: 'all four wheels driven', All: 'all four wheels driven' };
  // A car: what we say of it, the cars closest to it, and for each version its engine, its equipment and the figures in which our file says it differs from the version on the car's card.
  const pack = c => {
    const v = spoken(c), next = coming.next(c), d = deep[c.id], base = c.base || c, own = facts(c), engines = [], by = {}, as = id => { const x = globalThis.Explore.variant(base, d, id); return [x, facts({ ...c, ...x, tests: c.tests, pulls: c.pulls })]; }, usual = as(c.version)[1], bits = (id, how) => WANT.reduce((n, [w], i) => d.features.find(f => f.name === w)?.trims[id] === how ? n + 2 ** i : n, 0);
    for (const t of V.sale(d)) {
      const [x, f] = as(t.id), line = [x.engine, x.hp && `${x.hp} hp`, WHEELS[x.drive]].filter(Boolean).join(', '), other = Object.fromEntries(Object.keys({ ...usual, ...f }).filter(k => k !== 'tow' && k !== 'stars' && JSON.stringify(usual[k]) !== JSON.stringify(f[k])).map(k => [k, f[k] ?? 0]));
      let i = engines.indexOf(line); if (i < 0) i = engines.push(line) - 1; by[t.id] = [i, bits(t.id, 'standard').toString(36), bits(t.id, 'option').toString(36), ...(Object.keys(other).length ? [other] : [])];
    }
    return { s: short(c), y: c.year, w: +(c.ends[1] - c.ends[0]).toFixed(3), near: F.rivals(c, CARS).slice(0, 6).map(o => o.id), ...(v && { say: v.short }), ...(next && { next: [coming.says(next), next.id] }), engines, f: own, by };
  };
  const X = { rows: ROWS, want: WANT.map(w => w[1] || w[0]), cars: Object.fromEntries(CARS.map(c => [c.id, pack(c)])) };
  const best = kit.sold.slice(0, 3).map(b => byId(b.id)), start = { id: '', v: '', a: { ...F.BASE, years: 5, metric: false, ins: {} }, ex: {} };
  const card = c => { const b = D.cars.find(b => b.id === c.id), m = M.view(D, { ...start, id: c.id, v: c.version }); return `<li><a class="pic" href="${root}cars/${c.id}/" tabindex="-1" aria-hidden="true"><i class="body" style="${b.spot}">${M.pic(b, root, '(max-width:719px) 92vw, 31vw', ' loading="lazy"')}</i></a><h3><a href="${root}cars/${c.id}/">${text(name(c))}</a></h3><p>${esc(m.c.trim)}, ${usd(m.c.price)}</p><p>Monthly cost <b>${m.n}</b>${m.dry ? ' +\u00a0gas' : ''}</p>${heart(c.id, name(c), true)}</li>`; };
  const body = `<section class="pl-none" id="none"><div class="pl-in"><h1 tabindex="-1">My plan</h1><p class="lead">Save a car, and this page keeps what it costs you each month, your quotes, and one page to take to the dealer.</p><p class="acts"><a class="btn main" href="${root}cars/">See every car</a><a class="btn" href="${root}monthly/">Start from the monthly cost</a></p></div>
<h2>Or save a best seller</h2><ul class="pl-cars">${best.map(card).join('')}</ul></section>
<section class="mo pl" id="top" hidden></section>
<div id="turn"><section class="sec" id="left" hidden></section>
<section class="sec tint" id="deal" hidden><div class="pl-deal"><div><h2>Take it to the dealer</h2><p class="lead">Your plan’s numbers, each with an empty line for the dealer’s.</p><p class="acts"><button type="button" class="btn main" id="print" hidden>Print this page</button><button type="button" class="btn" id="copyS">Copy it as text</button></p><p id="toldS" role="status"></p></div><div class="pl-all"><article class="pl-page" id="sheet" tabindex="-1" aria-label="The page for the dealer"></article><button type="button" class="btn" id="whole">Show the whole page</button></div></div></section>
<section class="sec" id="more" hidden></section>
<section class="sec" id="facts" hidden><div class="open"><h2>How they compare</h2><p class="lead" id="wins"></p></div>
<div class="k-table"><div class="k-names" id="names" aria-hidden="true"></div><div class="k-roll" id="roll" tabindex="0" role="region" aria-label="Saved cars, side by side"><table id="table"></table></div></div>
<p class="note">The best figure is black, and so is one just as good. The monthly cost is the loan, insurance, gas or charging, and upkeep.</p></section></div>
<section class="sec tint" id="send" hidden><div class="k-send"><div><h2 id="sendH">Send it to someone</h2><p class="lead" id="sendP"></p></div>
<div><p class="k-mail" id="mail"></p><label for="name" id="nameL"></label><input id="name" maxlength="24" autocomplete="given-name"><div id="whyBox"><label for="why">Why that one?</label><input id="why" maxlength="140"></div><p class="acts"><button type="button" class="btn main" id="main"></button><button type="button" class="btn" id="copy">Copy the message</button><button type="button" class="btn" id="peek"></button><button type="button" class="btn" id="keep">Save these cars to my plan</button></p><p id="told" role="status"></p><div id="out" hidden><label for="url">The link</label><input id="url" readonly></div></div></div></section>
<section class="sec" id="near" hidden></section>`;
  return page({ path: 'plan/', title: 'My plan', about: `The cars you saved on ${SITE.name} and what each one costs you a month. Print one page for the dealer, or send the plan to someone who chooses with you.`, styles: ['look', 'cards', 'monthly', 'plan'], body,
    scripts: `<script type="application/json" id="data">${JSON.stringify({ D, X }).replace(/</g, '\\u003c')}</script><script src="${root}js/facts.js"></script><script src="${root}js/monthly.js"></script><script src="${root}js/plan.js"></script>` });
}
