import { pieces } from './pieces.mjs';
import { hybridPart, payback } from './hybrid.mjs';
import { ownersPart } from './owners.mjs';
import { watchPart } from './watch.mjs';
import { trimFacts, whichPart } from './which.mjs';
import { costPart } from './cost.mjs';

// One car's page: whether to buy it, which trim to get, where it stands among its own kind, and every fact with its source.
// tools/build-pages.mjs calls it once per car. The look is css/sheet.css; js/sheet.js marks the part on screen, switches country and names the marks on the scales; js/pick.js moves the list of trims and the cost.
export function carPage(kit, c) {
  const { F, V, S, Signs, U, M, CARS, OWN, SITE, PAIRS, MEDIA, esc, usd, name, short, list, cap, and, src, link, still, heart, credit, versus, about, page, picture, top, verdicts, spoken, deep, places } = kit, { text, icons, six, sign, near$, nth, num, linked, measures, scale, garage, calls, rated, tested, award, institute } = pieces(kit);
  const root = '../../', full = `${c.year} ${name(c)}`, v = verdicts[c.id], d = deep[c.id], k = F.cost(c), own = F.perMile(c), ev = c.fuel === 'Electric', all = d ? V.sale(d) : [], T = d && V.table(d), hall = `${root}showroom.html#${c.id}`, north = d ? V.canada(d) : { list: [] }, near = F.rivals(c, CARS).slice(0, 4), kinds = F.KINDS[c.type];

  // The first screen: the car, what we think of it in one line, what it costs.
  const miles = ev ? ['Range', and(c.range, U.dist)] : ['Gas mileage', c.mpg ? U.mpg(c.mpg) : '<span class="none">Not published yet</span>'];
  // Three figures say enough here: the first three that are published.
  const keys = [miles, ['Back seat', and(c.legR, v => U.len(v))], c.type === 'Truck' ? ['Tows up to', and(c.tow, U.lb)] : ['Trunk', and(c.cargo, U.vol)], ['Crash rating', c.stars ? `${c.stars} of 5` : '<span class="none">Not rated yet</span>'], own ? ['Five years to own, about', near$(own.all)] : ['Power', `${c.hp} hp`]].filter(([, n]) => !/class="(none|soft)"/.test(n)).slice(0, 3);
  const wide = (.137 + .00253 * c.len).toFixed(3), look = more => `<figure class="c-pic" style="--f:${wide};--k:${((c.len / 190) ** .6).toFixed(3)};--c:${c.type === 'Truck' ? 44.2 : 45.7}%;--s:${+(c.ends[1] - c.ends[0]).toFixed(3)};--e:${+(1 - c.ends[1]).toFixed(3)}">${still(c, root, `(max-width:899px) ${Math.round(94 / wide)}vw, (max-width:1680px) ${Math.round(56 / wide)}vw, ${Math.round(941 / wide)}px`)}${more}</figure>`, hero = `<section class="c-top" id="top"><div class="c-say"><h1 style="--n:${Math.max(8, ...c.model.split(/[ -]/).map(w => w.length))}"><small>${c.year} ${esc(c.make)}</small> ${text(c.model)}</h1>${v ? `<p class="lead">${text(spoken(c).short)}</p>` : ''}</div>
${look('')}
<div class="c-buy"><p><b>${usd(c.price)}</b> for the ${esc(c.trim)}, before delivery and tax. About ${usd(k.pay)} a month.</p><p class="acts"><a class="btn main" href="${hall}">Walk around it</a>${all.length > 1 ? `<a class="btn" href="trims/">All ${all.length} trims</a>` : ''}${heart(c.id, name(c))}</p></div>
<dl class="c-key">${keys.map(([t, n]) => `<div><dt>${t}</dt><dd>${num(n)}</dd></div>`).join('')}</dl><p class="c-by">${credit(c)}</p></section>`;

  // A version we don't describe yet, for people who may want to wait for it.
  const N = kit.coming, l = N.next(c), soon = l ? `<div class="v-next"><img src="${root}${N.cover(N.shape(l))}" width="1100" height="630" alt="" loading="lazy"><div><h3>${text(N.says(l))}</h3><p>${text(l.new.slice(0, 2).join(' '))}</p><p class="acts"><a class="btn" href="${root}coming/#${l.id}">What we know about it</a></p></div><dl>${[['us', 'United States'], ['ca', 'Canada']].map(([k, t]) => `<div><dt>${t}</dt><dd>${text(l.arrival[k]?.text || 'No date yet')}</dd></div>`).join('')}</dl></div>` : '';

  // Should you buy it? Both answers get the same room.
  const [skip, ...then] = v ? v.skip.split(/(?<=[.!?]) (?=[A-Z])/) : [], say = s => text(s).replace(/^(Buy it if|Skip it if)/, '<b>$1</b>'), rows = l => `<ul class="why">${l.map(s => `<li>${linked(c, s, root)}</li>`).join('')}</ul>`, first = (places[c.id] || []).slice().sort((a, b) => a[0] - b[0]);
  const verdict = v ? `<section class="sec tint" id="verdict"><h2 data-rise>Should you buy it?</h2><div class="v-two"><div><p class="v-say">${say(v.for)}</p></div><div><p class="v-say">${say(skip)}</p>${then.length ? `<p class="v-then">${linked(c, then.join(' '), root)}</p>` : ''}</div><div><h3>What’s good</h3>${rows(v.best)}</div><div><h3>What’s not</h3>${rows(v.drawbacks)}</div></div>
<p class="note">${text(v.basis)} Checked ${esc(F.day(v.checked))}.${first.length ? ` On our lists it comes ${list(first.map(([i, g, e]) => `${['first', 'second', 'third'][i]} for <a href="${root}best/${g.id}/">${esc(g.by)}</a>${e.kin ? ' as a hybrid' : ''}`))}.` : ''}</p>${soon}</section>` : '';

  // The trim to get, in each country we have one for.
  const land = (key, p) => {
    const cad = key === 'CA' ? 'C' : '', t = d.trims.find(o => o.id === p.trim), base = all[0], got = key === 'US' && t ? (t === base ? { base: 1, add: S.step(d, t, null, U).add } : S.step(d, t, base, U)) : null, add = got ? [...got.add].sort((a, b) => a.rank - b.rank) : [], few = add.slice(0, 12), years = key === 'US' ? payback(kit, c, d, p.trim) : '';
    const how = [p.cab, { FWD: 'Front-wheel drive', RWD: 'Rear-wheel drive', AWD: 'All-wheel drive', '4WD': 'Four-wheel drive' }[p.drive]].filter(Boolean).join('. ');
    return `<div class="p-land" data-land="${key}"${key === 'US' ? '' : ' hidden'}><div class="two"><div><h2>Get the <span>${esc(p.name)}</span></h2><p class="p-cash"><b>${cad}${usd(p.price)}</b><span>${how ? `${esc(how)}. ` : ''}${p.withDelivery ? `${cad}${usd(p.withDelivery)} with delivery${p.feesIncluded ? ' and fees' : ''}, before tax.` : 'Before delivery and tax.'}</span></p><p class="acts">${key === 'US' ? `<a class="btn main" href="${hall}/features/${esc(p.trim)}">See it on the car</a><a class="btn" href="trims/">Every trim and spec</a>` : `<a class="btn main" href="trims/#canada">Every Canadian trim</a>`}</p></div>
<div><p class="p-why">${text(p.why)}</p>${p.saveInstead || p.more || years ? `<dl class="p-also">${years ? `<div><dt>Over five years</dt><dd>${text(years)} <a href="#hybrid">See the sums</a></dd></div>` : ''}${p.saveInstead ? `<div><dt>To spend less</dt><dd>${text(p.saveInstead.replace(/^Want to spend less\? /, ''))}</dd></div>` : ''}${p.more ? `<div><dt>To add</dt><dd>${text(p.more)}</dd></div>` : ''}</dl>` : ''}</div></div>
${few.length ? `<div class="p-gets"><h3>${got.base ? `What every ${text(short(c))} comes with` : `What it has over the ${esc(S.called(d, base))}`}</h3>${icons(few)}${add.length > few.length ? `<p class="note">And ${add.length - few.length} more. <a href="${hall}/features/${esc(p.trim)}">See them all on the car</a>.</p>` : ''}</div>` : ''}</div>`;
  };
  const lands = v && d ? ['US', 'CA'].filter(x => v.pick[x]) : [], pick = lands.length ? `<section class="sec" id="trims">${lands.length > 1 ? `<div class="tabs" role="group" aria-label="Country"><button type="button" data-to="US" aria-pressed="true">United States</button><button type="button" data-to="CA" aria-pressed="false">Canada</button></div>` : ''}${lands.map(x => land(x, v.pick[x])).join('')}</section>` : '';
  // All trims in one list, with ticks for what you want, and what the one on show costs to own.
  const D = trimFacts(kit, c, d), table = d ? whichPart(kit, c, d, D, root, { first: !pick }) : '';

  const mix = hybridPart(kit, c, root);

  // Every car of its kind as a mark on a scale.
  const group = [c, ...F.mates(c, CARS)], seen = measures(c).map(m => {
    const [t, low, get, dir, f, w] = m, my = get(c), s = scale([c], m, group); if (!s) return null; const n = s.l.length, rank = 1 + s.l.filter(o => (o[1] - my) * dir > 0).length, same = s.l.filter(o => o[1] === my).length, last = n - rank - same + 2, end = Math.ceil(n / 5), off = rank + (same - 1) / 2 - (n + 1) / 2, mid = Math.abs(off) <= Math.max(.5, n * .1);
    return { t, low, my: f(my), html: s.html, good: rank <= end, bad: last <= end, say: rank === 1 ? `${same > 1 ? 'Shares the' : 'The'} ${w[0]} of ${n}` : last === 1 ? `The ${w[1]} of ${n}` : mid ? `In the middle of ${n}` : off < 0 ? `${nth(rank)} ${w[0]} of ${n}` : `${nth(last)} ${w[1]} of ${n}`, best: rank === 1 ? '' : `<a href="${versus(c, s.best[0], root)}">${esc(`${cap(w[0])}: ${name(s.best[0]).length > 18 ? short(s.best[0]) : name(s.best[0])}`)}<span>, ${esc(f(s.best[1]))}</span></a>` };
  }).filter(Boolean), up = seen.filter(s => s.good).map(s => s.low), down = seen.filter(s => s.bad).map(s => s.low);
  // The two lists in one short sentence: as many of each as 45 letters hold, at least one of both, the first ones first.
  const SHORT = { 'gas mileage': 'gas', 'five-year cost': 'cost', 'back seat room': 'back seat room', 'easy parking': 'parking' }, brief = (a, b) => {
    if (!a.length && !b.length) return 'In the middle on everything we measure.'; let i = a.length, k = b.length; const say = () => [i && `Strong on ${list(a.slice(0, i).map(s => SHORT[s] || s))}.`, k && `Weak on ${list(b.slice(0, k).map(s => SHORT[s] || s))}.`].filter(Boolean).join(' ');
    while (say().length > 45 && (i > 1 || k > 1)) if (i > 1 && (i >= k || k < 2)) i--; else k--; return say();
  };
  const stands = seen.length ? `<section class="sec" id="stands"><div class="open"><h2 data-rise>Against ${group.length - 1} other ${kinds}</h2><p class="sub">${brief(up, down)}</p></div><ol class="ranks">${seen.map(s => `<li><h3>${s.t}</h3><p class="r-my">${num(s.my)}</p>${s.html}<p class="r-say"><b>${s.say}</b>${s.best}</p></li>`).join('')}</ol><p class="note">Each mark is one of the other ${kinds} on this site, at the cheapest version we list. Further right is better. <span class="by-mouse">Point at a mark to see which car it is.</span>${seen.some(s => s.t === 'Five years to own') ? ` The five-year cost is our estimate for ${F.far(F.BASE.miles)} a year.` : ''}</p></section>` : '';

  // Safety: what the government and the institute found, what every version has, and the recalls in both countries.
  const feats = d?.features?.length ? S.sorted(d).filter(f => S.kind(f) === 'safety') : [], on = (f, t) => f.trims[t.id] ?? f.trims.all, seen$ = f => all.map(t => on(f, t)).filter(Boolean), every = feats.filter(f => all.every(t => on(f, t) === 'standard')), partly = feats.filter(f => !every.includes(f) && seen$(f).length && seen$(f).every(s => s === 'standard')), some = feats.filter(f => !every.includes(f) && !partly.includes(f) && seen$(f).some(s => s !== 'none')), ca = kit.recallData.canada;
  // Which trims have it, in a few words: the cheapest one that comes with it, and a cheaper one that offers it for extra money.
  const where = f => { const has = all.find(t => on(f, t) === 'standard'), pay = all.find(t => on(f, t) === 'option'), at = t => `${text(S.called(d, t))}, ${usd(t.price)}`; return every.includes(f) ? `On every ${text(short(c))}.` : partly.includes(f) ? `Confirmed on ${seen$(f).length} of ${all.length} versions so far.` : !has ? `For extra money on the ${at(pay)}.` : `Cheapest with it: ${at(has)}.${pay && pay.price < has.price ? ` Extra on the ${text(S.called(d, pay))}.` : ''}`; };
  const unsure = ['Automatic emergency braking', 'Lane keeping help', 'Blind spot monitor', 'Rear cross-traffic alert', 'Adaptive cruise control', 'Automatic high beams'].filter(n => { const f = feats.find(f => f.name === n); return !f || !seen$(f).length; });
  const safety = `<section class="sec tint" id="safety"><h2 data-rise>How safe is it?</h2><div class="s-two">${rated(c)}${tested(c)}${award(c)}</div>
${institute(c)}
${every.length + partly.length + some.length ? watchPart(kit, pieces(kit), c, root, kit.parts[c.id], [['every-one', `On every ${text(short(c))}`, every], ['partly', 'Confirmed so far', partly], ['some', 'Only on some trims, or for extra money', some]].filter(l => l[2].length), where, f => `${hall}/features/${(all.find(t => on(f, t) === 'standard') || all.find(t => on(f, t) === 'option')).id}/${S.slug(f.name)}`, unsure) : ''}
<div class="s-rec">${calls(c)}</div><p class="note">A recall covers some cars of a model, not all of them, and the repair is free. More recalls does not mean a less safe car.${ca ? ` ${esc(ca.licence)}` : ''}</p></section>`;

  // What its owners report to the US safety agency, on a see-through drawing.
  const said = ownersPart(kit, c, root);

  // Three common garages, drawn from above at one scale with the car in them.
  const size = `<section class="sec" id="size"><div class="open"><h2 data-rise>Will it fit?</h2><p class="sub">Three common garages, drawn to scale.</p></div>${top[c.id] ? `<ul class="g3">${F.GARAGES.map(g => garage(c, g, root)).join('')}</ul>` : ''}<dl class="c-key z-key">${[['Length', c.len], ['Width without mirrors', c.wid], ['Height', c.hgt]].map(([t, n]) => `<div><dt>${t}</dt><dd>${num(U.len(n))}</dd><dd class="too">${M.len(n)}</dd></div>`).join('')}</dl><p class="acts"><a class="btn" href="${hall}/garage">Measure it against your own garage</a></p>${kit.loaded(c, root)}</section>`;

  // What it costs to own, every part of it on one scale, with the visitor's own numbers beside it.
  const cost = costPart(kit, [c], { tint: true, trims: D.trims.map(t => [t.i, t.cab ? `${t.cab[0]}, ${usd(t.cab[1])}` : `${t.n}, ${usd(t.p)}`]) });

  // What a towing or cargo figure depends on, in the words of the trims file.
  const told = (k, re) => { const n = d?.specs?.find(s => s.key === k)?.note; return n && re.test(n) ? `<small>${text(n.split(/(?<=\.) (?=[A-Z])/).slice(0, 2).join(' '))}</small>` : ''; };
  // The best limit we know, where the version of this page has none.
  const hauls = [...c.pulls].filter(t => t.price < 2 * c.price).sort((a, b) => b.tow - a.tow)[0];
  const facts = [['Engine and driving', [['Version', esc(c.trim)], [ev ? 'Motor' : 'Engine', and(c.engine, esc)], ['Power', `${c.hp} hp${c.torque ? `, ${c.torque} lb-ft` : ''}`], ['Drive', and(F.DRIVE[c.drive], t => cap(esc(t)))], ['Transmission', and(c.trans, esc)], ev ? ['Range', and(c.range, n => `${n} miles (${M.dist(n)})`)] : ['Fuel economy', and(c.mpg, n => `${n} mpg combined${c.city && c.hwy ? `, ${c.city} city, ${c.hwy} highway` : ''} (${M.mpg(n)})`)], ['Towing, up to', c.tow == null && hauls ? `<span class="soft">Not listed for this version</span><small>The ${text(hauls.name)} tows ${U.lb(hauls.tow)}.</small>` : and(c.tow, n => U.lb(n) + told('tow', /brakes|equip|hitch|package/))]]],
    ['Size and room', [['Length', `${U.len(c.len)} (${M.len(c.len)})`], ['Width without mirrors', `${U.len(c.wid)} (${M.len(c.wid)})`], ['Height', `${U.len(c.hgt)} (${M.len(c.hgt)})`], ['Wheelbase', and(c.wb, U.len)], ['Ground clearance', and(c.clear, U.len)], ['Seats', c.seats], ['Legroom', `${and(c.legF, n => `${U.len(n)} front`)}, ${and(c.legR, n => `${U.len(n)} back`)}`], [c.type === 'Truck' ? 'Bed' : 'Cargo', and(c.cargo, n => `${U.vol(n)} ${F.cargoKind(c)}${c.cargo3 ? `, ${U.vol(c.cargo3)} behind the third row` : ''}${c.cargoMax ? `, ${U.vol(c.cargoMax)} at most` : ''}${told('cargo', /front trunk/) || told('cargoMax', /front trunk/)}`)]]],
    ['Warranty and Canada', [['Basic warranty', and(c.warrantyBasic, esc)], ['Engine and transmission', and(c.warrantyPower, esc)], ['Price in Canada', and(c.priceCA, n => `C${usd(n)}${c.priceCANote ? `<small>${esc(c.priceCANote)}</small>` : ''}`)]]]];
  const book = `<section class="sec" id="facts"><h2 data-rise>All the facts</h2><div class="f-cols">${facts.map(([t, l]) => `<div data-fold><h3 data-head>${t}</h3><dl class="tests rest">${l.map(([a, b]) => `<div><dt>${a}</dt><dd><span>${b}</span></dd></div>`).join('')}</dl></div>`).join('')}</div>${c.note ? `<p class="note">${text(c.note)}.</p>` : ''}</section>`;

  // The cars people usually look at next, with the two best reasons to pick them instead.
  const twin = o => c.fuel === 'Hybrid' && PAIRS.find(p => p.includes(c) && p.some(x => x.kin && x.id === o.id))?.find(x => x !== c) || o;
  const pairs = [...CARS.filter(o => o !== c && v && [name(o), short(o)].some(n => new RegExp(`\\b${n.replace(/[^\w ]/g, '.')}\\b`).test(v.skip))), ...PAIRS.filter(p => p.includes(c)).map(p => p.find(o => o !== c)), ...near].map(twin).filter((o, i, l) => l.findIndex(x => x.id === o.id) === i).slice(0, 4), low = s => s[0].toLowerCase() + s.slice(1);
  const next = `<section class="sec tint" id="next"><h2 data-rise>Or one of these?</h2><ul class="n-cars">${pairs.map(o => { const g = F.gaps([c, o], CARS)[1].good.slice(0, 2).map(x => `${x[0]} ${x[1]}`); return `<li><a href="${versus(c, o, root)}"><i>${still(o, root, '(max-width:760px) 92vw, 40vw', true)}</i><b>${esc(name(o))}</b><span>${g.length ? `${cap(g[0])}${g[1] ? `, ${low(g[1])}` : ''}` : `From ${usd(o.price)}`}</span></a></li>`; }).join('')}</ul><p class="note">Pick one to see the two side by side. ${kit.notes([c, ...pairs])}</p>
<details class="more"><summary>Where all of this comes from</summary><dl class="tests">${[['Checked', esc(F.day(c.checked) || SITE.month)], ['Specifications and price', c.src.map(src).join(', ')], ['Delivery charge', src(c.destSrc)], ['Price in Canada', src(c.priceCASrc)], ['Warranty', src(c.warrantySrc)], ['Crash rating and recalls', src('https://www.nhtsa.gov/ratings')], ca && ['Recalls in Canada', src(ca.url)], ['Insurance Institute tests', c.tests && src(c.tests.src)]].filter(r => r && r[1]).map(([t, l]) => `<div><dt>${t}</dt><dd><span>${l}</span></dd></div>`).join('')}</dl></details></section>`;

  // The bar names six parts at most. A phone's list has the other two as well.
  const bar = [verdict && ['verdict', 'Verdict'], (pick || table) && [pick ? 'trims' : 'which', 'Trims'], ['cost', 'Cost'], mix && ['hybrid', 'Gas or hybrid', 1], ['safety', 'Safety'], said && ['owners', 'Owners'], ['size', 'Size'], ['facts', 'Facts'], stands && ['stands', 'Ranking', 1], ['next', 'Other cars', 1]].filter(Boolean);
  // Photographs from edge to edge between the parts, for a car that has them (`wide` in data/media.json: the part each one follows, both cuts and one short sentence).
  const shots = after => (MEDIA[c.id]?.wide || []).filter(w => w.after === after).map(w => `<section class="wide${w.at ? ` ${w.at}` : ''}"><picture><source media="(max-width:899px)" srcset="${root}${w.tall}"><img data-near src="${root}${w.wide}" width="2880" height="1620" loading="lazy" alt="${esc(w.alt)}"></picture><h2 data-rise>${esc(w.h)}<span class="sub">${esc(w.p)}</span></h2><p class="by-line">${credit(c)}</p></section>\n`).join('');
  // What to buy and what it costs come first, then how it is to live with, then the figures and the other cars. Tinted and plain parts take turns, whichever of them a car has.
  let turn = 0; const [should, get, ...rest] = [verdict, pick, shots('verdict'), table, cost, mix, safety, shots('safety'), said, size, book, stands, next].map(s => /^<section class="sec\b/.test(s) ? s.replace(/class="sec( tint)?"/, () => `class="sec${turn++ % 2 ? '' : ' tint'}"`) : s);
  const intro = `${full} ${c.trim}: ${usd(c.price)} before delivery, ${c.range ? `${c.range} miles of range` : c.mpg ? `${c.mpg} mpg combined` : `${c.hp} hp`}, ${c.seats} seats. ${v ? spoken(c).short : 'Real cost, size, garage fit, crash rating and recalls, with sources.'}`;
  return page({
    path: `cars/${c.id}/`, title: `${full}: should you buy it?`, about: intro, share: picture('share', c.id), data: { '@context': 'https://schema.org', ...about(c) }, styles: ['look', 'parts', 'sheet'], scripts: `<script type="application/json" id="car">${JSON.stringify(D).replace(/</g, '\\u003c')}</script>${['sheet', 'facts', 'sums', 'pick'].map(f => `<script src="${root}js/${f}.js"></script>`).join('')}<script>Pick.open(JSON.parse(document.getElementById('car').textContent), '${root}')</script>${mix ? `<script src="${root}js/even.js"></script>` : ''}${/o-two/.test(said) ? `<script src="${root}js/owners.js"></script>` : ''}`,
    // On a computer the car stands on the right for as long as you read the first parts, which pass by on the left (css/sheet.css).
    body: `<div class="beside">${look(`<figcaption>${credit(c)}</figcaption>`)}${hero}\n<nav class="jump" aria-label="On this page"><a href="#top">${text(short(c))}</a>${bar.map(([to, t, more]) => `<a href="#${to}"${more ? ' data-more' : ''}>${t}</a>`).join('')}<a class="go" href="${hall}">Walk around it</a></nav>\n${should}\n${get}</div>\n${rest.filter(Boolean).join('\n')}`,
  });
}
