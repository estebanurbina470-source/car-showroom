import { card, slug } from './cards.mjs';
import { FIRST, TYPES } from './home-page.mjs';
import { isKind } from './wall.mjs';
import { pieces } from './pieces.mjs';
import { twin } from './hybrid.mjs';

// A page for every brand (cars/toyota/) and for every body type (cars/suvs/). It shows their cars at once, each with its photo, its price and what it takes a month, and below them where to go from here.
// On a body type with many cars, one slider keeps the list within a budget, by the price or by the monthly cost (js/group.js). The look is css/cards.css.

// The body types: the heading, the kind it stands for (tools/wall.mjs), and what one of them is called. The hybrids are a list of their own: every car that can be had as one, with that version's name, price and mileage.
const KIND = { suvs: ['SUVs', 't', 'SUV'], trucks: ['Trucks', 't', 'Truck'], sedans: ['Sedans', 't', 'Sedan'], 'three-rows': ['SUVs with three rows', 'r', '3'], electric: ['Electric cars', 'f', 'Electric'], hybrids: ['Hybrids'] };
const SORTS = [['s', 'Best selling'], ['p', 'Lowest price'], ['m', 'Lowest monthly cost']], MANY = 6; // from this many cars on, a list has a budget and an order to choose
// Two brands write their name as their logo, so there it stands alone. All logos stand in the middle of the capital letters beside them.
const WORD = { GMC: [.74, 0], Jeep: [.96, -.22] }, logo = (src, b, tall) => { const [h, y] = WORD[b] || [tall * .8, .36 - tall * .4]; return `<img class="gp-mark" src="${src}" alt="${WORD[b] ? b : ''}" style="height:${+h.toFixed(3)}em;vertical-align:${+y.toFixed(3)}em">${WORD[b] ? '' : b}`; };
const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>';

export function groupPages(kit) {
  const { F, V, CARS, ALSO, OPEN, SALES, SITE, BRANDS, BEST, LOGOS, TALL, deep, verdicts, spoken, coming, esc, usd, name, short, page, some, loan, list: list_ } = kit, { text } = pieces(kit), root = '../../', month = c => { const m = F.month(c); return m.missing.length ? null : m.all; }; // nothing where a part of it isn't known, so that no list or budget takes a car for cheaper than it is
  const sold = l => [...l].sort((a, b) => SALES.cars[b.id] - SALES.cars[a.id]), cars = n => `${n} ${n > 1 ? 'cars' : 'car'}`, from = l => usd(Math.min(...l.map(c => c.price))), base = c => c.kin ? CARS.find(o => o.id === c.id) : c, plug = c => c.also?.[0] || OPEN.find(o => o.id === c.id);

  // A few facts about a car, in one line: what it is, where the page doesn't say so already, then what people ask for first.
  const pulls = c => Math.max(c.tow || 0, ...(c.pulls || []).map(p => p.tow)), kind = c => `${c.fuel === 'Electric' ? 'Electric ' : /ybrid/.test(c.fuel) ? 'Hybrid ' : c.type === 'SUV' && c.seats > 5 ? 'Three-row ' : ''}${c.type === 'Truck' ? 'truck' : c.type === 'Sedan' ? 'sedan' : 'SUV'}`.replace(/^[a-z]/, x => x.toUpperCase());
  const fuel = c => c.fuel === 'Electric' ? c.range && `${c.range} miles of range` : c.mpg && `${c.mpg} mpg${plug(c)?.mpg - c.mpg > 1 ? `, ${plug(c).mpg} as a hybrid` : ''}`, facts = (c, first) => text([first, c.type !== 'Truck' && `${c.seats} seats`, c.type === 'Truck' && pulls(c) && `tows up to ${pulls(c).toLocaleString('en-US')} lb`, fuel(c)].filter(Boolean).join(', ').replace(/^[a-z]/, x => x.toUpperCase()));
  // The hybrid of a gas model says what the gas version closest to it does.
  const gas = c => { const d = c.kin && deep[c.id], t = d && twin({ V }, d, d.trims.find(t => t.id === c.version)); return t && globalThis.Explore.variant(base(c).base || base(c), d, t.id).mpg; }, mixed = c => { const g = gas(c); return text([c.type, c.mpg && `${c.mpg} mpg${g ? `, ${g === c.mpg ? 'the same as' : `${g} for`} the gas version` : ''}`].filter(Boolean).join(', ')); };

  // Every version of a car with its price and its month, cheapest first, so that a budget can say how far up it reaches. Left out where the file prices a pickup with a smaller cab than the car on the card.
  const range = c => { const d = deep[c.id], own = base(c), l = !d ? [] : V.sale(d).filter(t => !c.kin || t.powertrain === d.trims.find(t => t.id === c.version).powertrain); return l.length > 1 && l[0].price === c.price ? l.map(t => { const v = globalThis.Explore.variant(own.base || own, d, t.id); return [t.price, c.own === null || t.powertrain === 'hybrid' && own.fuel === 'Gas' && !own.ownHybrid ? null : month(v), V.called(t)]; }) : []; };

  // The cards. A few cars get large ones, and a single one stands beside its words.
  const wide = n => n === 1 ? '(max-width:899px) 118vw, (max-width:1680px) 66vw, 1080px' : n === 2 || n === 4 ? '(max-width:719px) 118vw, (max-width:1680px) 54vw, 880px' : n < 4 ? '(max-width:719px) 118vw, (max-width:1023px) 58vw, (max-width:1680px) 37vw, 600px' : '(max-width:719px) 62vw, (max-width:1023px) 58vw, (max-width:1680px) 37vw, 600px';
  const list = (l, { id = '', title = name, line, to = c => `../${c.id}/${c.kin ? '#hybrid' : ''}`, n = l.length, say, late } = {}) => `<ul class="sf${n < 5 && n !== 3 ? ` of-${n}` : ''}${n < 5 ? ' few' : ''}"${id && ` id="${id}"`}>${l.map((c, i) => card(kit, c, root, { to: to(c), title: title(c), line: line(c), say: say ? text(spoken(c)?.short || '') : '', act: n === 1 && say ? `See the ${esc(short(c))}` : '', sizes: wide(n), lazy: late || i > 2 })).join('')}</ul>`;
  // Where to go from here: a word for each place, in rows.
  const rows = l => `<dl class="gp-more">${l.filter(r => r[1].length).map(([t, to]) => `<div><dt>${t}</dt><dd>${to.map(([n, u]) => `<a href="${u}">${text(n)}</a>`).join('')}</dd></div>`).join('')}</dl>`;
  const makes = not => [...[...FIRST, ...BRANDS.filter(b => b.cars && !FIRST.includes(b.name)).map(b => b.name)].filter(b => b !== not).map(b => [b, `../${slug(b)}/`]), ['All brands', `${root}#brands`]], types = not => TYPES.filter(t => t[1] !== not).map(([t, to]) => [t, `../${to}/`]);
  const note = l => `<p class="note">Prices are for the cheapest version, before delivery and tax. The monthly cost is our estimate for the US: ${loan}, and ${F.far(F.BASE.miles)} a year. Delivery is in it. Sales tax and registration are not.${gaps(l).note} <a href="${root}numbers/">Where our numbers come from</a>. ${some.replace('{{root}}', root)}</p>`;
  const next = `<section class="sec tint"><div class="two"><div><h2>Stuck between two?</h2><p class="sub">See them side by side.</p><p class="acts"><a class="btn main" href="${root}compare/">Compare any two</a></p></div><div><h2>Not sure yet?</h2><p class="sub">Tell us how you’ll use it.</p><p class="acts"><a class="btn" href="${root}help/">Help me choose</a></p></div></div></section>`;
  // Above the cards: what the monthly cost is. With a monthly budget (js/group.js) it also names the cars that a budget can't count. The note at the end says for every car what is missing and why.
  const gaps = l => { const g = l.filter(c => F.month(c).missing.length), dry = g.filter(c => F.month(c).missing.join() === 'gas'), un = g.filter(c => !dry.includes(c)), the = l => text(list_(l.map(short))), its = l => l.length > 1 ? 'their' : 'its';
    return { open: [dry.length && `the ${the(dry)}: ${its(dry)} official mileage isn’t out yet`, un.length && `the ${the(un)}: nobody has published ${its(un)} insurance and upkeep`].filter(Boolean), note: [dry.length && ` The monthly cost of the ${the(dry)} leaves out gas: no official mileage yet.`, un.length && ` Nobody has published the insurance and upkeep of the ${the(un)} yet.`].filter(Boolean).join('') }; };
  const tell = (l, many) => { const { open } = gaps(l); return `<p class="gp-tell">Monthly cost is the loan, insurance, gas and upkeep together.${many && open.length ? `<span id="open" hidden> A monthly budget can’t count ${open.join(', nor ')}.</span>` : ''}</p>`; };
  // New and coming cars, those on sale first. The ones we already have a page for are not among them.
  const ahead = (l, call) => l.filter(c => !CARS.some(o => o.id === c.carId && o.year >= (c.year || 9999) && c.kind !== 'new version')).map(c => [call(c), `${root}coming/#${c.id}`]);
  const up = `<a class="gp-up" href="../">${BACK}All cars</a>`, out = [];

  // The brands
  for (const b of BRANDS.filter(b => b.cars)) {
    const l = sold(CARS.filter(c => c.make === b.name)), n = l.length, one = n === 1 && l[0], near = one ? F.rivals(one, CARS).filter(c => c.make !== b.name).slice(0, 3) : [];
    out.push([slug(b.name), page({ path: `cars/${slug(b.name)}/`, title: `${b.name}: every new ${n > 1 ? 'model' : `${short(l[0])}`} we cover, with its price and monthly cost`, about: `${n > 1 ? `${n} new ${b.name} models` : `The new ${name(l[0])}`} with photos, prices from ${from(l)} and what ${n > 1 ? 'each' : 'it'} really costs a month: the loan, insurance, gas and upkeep.`, styles: ['look', 'cards'],
      body: `<section class="gp">${up}<div class="gp-h"><h1>${LOGOS ? logo(`${root}pictures/brands/${slug(b.name)}.svg`, b.name, TALL[b.name] || 1) : esc(b.name)}</h1><p class="sub">${cars(n)}, from ${from(l)}.</p></div>${tell(l)}
${list(l, { title: short, line: c => facts(c, kind(c)), say: n < 3 })}${near.length ? `<h2 class="gp-near">Close to the ${esc(short(one))}</h2>${list(near, { line: c => facts(c, ''), late: true })}` : ''}
${rows([[`New from ${esc(b.name)}`, ahead(coming.brand(b.name), c => `${c.model}, ${coming.soon(c)}`)], ['Other brands', makes(b.name)], ['Body types', types()]])}${note([...l, ...near])}</section>
${next}` })]);
  }

  // The body types
  for (const [to, [h, k, v]] of Object.entries(KIND)) {
    const mix = to === 'hybrids', l = sold(mix ? [...CARS.filter(c => /ybrid/.test(c.fuel)), ...ALSO, ...OPEN] : CARS.filter(c => isKind(c, k, v))), n = l.length, many = n >= MANY, ends = (of, step) => { const all = l.map(of).filter(Boolean); return [Math.min(...all), Math.max(...all)].map(n => Math.ceil(n / step) * step); };
    const data = { n: h, by: { p: [...ends(c => c.price, 1000), 1000], m: [...ends(month, 25), 25] }, l: l.map(c => [c.price, month(c), range(c)]) }, first = BEST.GUIDES.map(g => [g, BEST.run(g, CARS).picks.slice(0, 3).filter(p => l.some(c => c.id === p.c.id && !!c.kin === !!p.c.kin)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([g]) => g);
    const bar = `<div class="gp-bar" id="bar" hidden><div class="tabs" id="by" role="group" aria-label="Your budget"><button type="button" data-by="p" aria-pressed="true">Price</button><button type="button" data-by="m" aria-pressed="false">Monthly cost</button></div><div class="gp-to"><input type="range" id="to" aria-label="The most it may cost"><p><output id="most" for="to"></output> <span id="fits" role="status"></span></p></div><label class="gp-sort"><span>Sort<i> by</i></span><select id="sort">${SORTS.map(([s, t]) => `<option value="${s}">${t}</option>`).join('')}</select></label></div>`;
    out.push([to, page({ path: `cars/${to}/`, title: `${h}: ${n} new ones by price and monthly cost`, about: `${n} new ${/^[A-Z]{2}/.test(h) ? h : h.toLowerCase()} from ${from(l)}, with photos, prices and what each one really costs a month: the loan, insurance, gas and upkeep.`, styles: ['look', 'cards'],
      body: `<section class="gp">${up}<div class="gp-h"><h1>${h}</h1><p class="sub">${cars(n)}, from ${from(l)}.</p></div>${many ? bar : ''}${tell(l, many)}
${list(l, { id: 'cars', line: mix ? mixed : c => facts(c, '') })}
${rows([[`All ${n} at once`, mix ? [] : [['Inside', `../#inside/${to}`], ['X-ray', `../#x-ray/${to}`], ['Safety', `../#safety/${to}`]]], ['New and coming', [...ahead(coming.order('us').filter(c => coming.is(c, v || 'hybrid') && coming.when(c, 'us')[0] !== '9'), c => `${c.make} ${c.model}${coming.soon(c) === 'on sale now' ? '' : `, ${coming.soon(c)}`}`).slice(0, 6), ['All of them', `${root}coming/`]]], ['The best for', first.map(g => [g.by[0].toUpperCase() + g.by.slice(1), `${root}best/${g.id}/`])], ['Other types', types(to)], ['Brands', makes()]])}${note(l)}</section>
${next}`, scripts: many ? `<script type="application/json" id="list">${JSON.stringify(data).replace(/</g, '\\u003c')}</script><script src="${root}js/group.js"></script>` : '' })]);
  }
  return out;
}
