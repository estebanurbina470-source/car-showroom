import { slug } from './cards.mjs';
import { walkPart, walkFlip } from './walk.mjs';
import { pickWords } from './pick.mjs';
import { pieces } from './pieces.mjs';
import { point } from './points.mjs';
import { hybridPart, payback } from './hybrid.mjs';
import { ownersPart } from './owners.mjs';
import { watchPart } from './watch.mjs';
import { trimFacts, whichPart } from './which.mjs';
import { photosPart } from './photos.mjs';
import { costPart } from './cost.mjs';
import { means } from './means.mjs';
import { worksPart } from './works.mjs';
import { cabinPart } from './cabin.mjs';
import { crashPart } from './crash.mjs';
import { sizePart } from './size.mjs';
import { storyPart, storyButton, storyData } from './story.mjs';

// One car's page: whether to buy it, which trim to get, where it stands among its own kind, and every fact with its source.
// tools/build-pages.mjs calls it once per car. The look is css/sheet.css; js/sheet.js marks the part on screen, switches country and names the marks on the scales; js/pick.js moves the list of trims and the cost.
export function carPage(kit, c) {
  const { F, V, S, Signs, U, M, CARS, OWN, SITE, PAIRS, MEDIA, esc, usd, name, short, list, cap, and, src, link, still, heart, credit, versus, about, page, picture, verdicts, spoken, deep, places } = kit, { text, icons, sign, near$, nth, num, linked, measures, scale, calls, rated, crashes, stars } = pieces(kit);
  const root = '../../', low = s => s[0].toLowerCase() + s.slice(1), full = `${c.year} ${name(c)}`, v = verdicts[c.id], d = deep[c.id], k = F.cost(c), own = F.perMile(c), ev = c.fuel === 'Electric', all = d ? V.sale(d) : [], T = d && V.table(d), hall = `${root}showroom.html#${c.id}`, north = d ? V.canada(d) : { list: [] }, near = F.rivals(c, CARS).slice(0, 4), kinds = F.KINDS[c.type];

  // The first screen: the car, what we think of it in one line, what it costs.
  const miles = ev ? ['Range', and(c.range, U.dist)] : ['Gas mileage', c.mpg ? U.mpg(c.mpg) : '<span class="none">Not published yet</span>'];
  // Three figures say enough here: the first three that are published.
  const keys = [miles, ['Back seat', and(c.legR, v => U.len(v))], c.type === 'Truck' ? ['Tows up to', and(c.tow, U.lb)] : ['Trunk', and(c.cargo, U.vol)], [`Crash rating${F.weak(c.tests?.ratings) && `<br>${F.weak(c.tests.ratings)}`}`, c.stars ? `${c.stars} of 5` : '<span class="none">Not rated yet</span>'], own ? ['Five years to own, about', near$(own.all)] : ['Power', `${c.hp} hp`]].filter(([, n]) => !/class="(none|soft)"/.test(n)).slice(0, 3);
  const story = storyPart(kit, c, root); // the car in one minute
  // The same car from behind, where we have a photograph of it: as large as from the front, on the same spot. On a computer it takes the place of the front while what's good about the car passes by (js/sheet.js), on smaller screens it stands above that.
  const V2 = MEDIA[c.id]?.views, rear = V2?.back?.cut && kit.backs[c.id], round = rear && (() => {
    const [l, r, roof, road] = rear, [a, b] = kit.tall[c.id], fix = n => +n.toFixed(4), wide_ = c.ends[1] - c.ends[0], z = Math.min((b - a) * .5727 / ((road - roof) * .6669), wide_ / (r - l)), half = V2.back.half;
    return { say: credit(c, '', V2.back), style: `--z:${fix(z)};--x:${fix(wide_ / 2 - z * (1 - (l + r) / 2))};--y:${fix((1 - b) * .5727 - .133 - z * (1 - road) * .6669)};--m:${fix((l + r) / 2)};--t:${roof};--b:${road}`, img: at => `<span class="c-back"${half == null ? '' : ` data-half="${half}"`}><img ${at}="${root}${V2.src}" width="1600" height="${half == null ? 1067 : 2134}" alt="${esc(`${name(c)} from behind`)}"${at === 'src' ? ' loading="lazy"' : ''}></span>` };
  })();
  // Of some cars we have photographs from all around: that car turns under the finger (js/turn.js, js/sheet.js). `box` says where it stands in its pictures while it turns once around. Its still stands there until they come, and the one-minute story keeps the usual photograph.
  const real = MEDIA[c.id]?.turn, at = ([n, a, t, z]) => `--n:${n};--a:${a};--t:${t};--z:${z}`, walk = walkPart(kit, c, root), flip = walk ? walkFlip : '', spin = real && { by: link(real.by.split(',')[0], real.link), still: (o, alt, more) => `<img${more} src="${root}${o.still}" style="transform:${o.pose}" width="1200" height="630" alt="${esc(alt)}">` };
  const lookAt = (more, first) => `<figure class="c-pic c-real" style="${at([real.box[0], real.box[1], real.box[2], real.box[3]])};--k:${((c.len / 190) ** .6).toFixed(3)}"><span class="c-turn"${first ? ` data-turn="${esc(JSON.stringify({ src: real.src, fit: real.fit, floor: real.floor, front: real.stops.front, back: real.stops.back }))}"` : ''}>${spin.still(real, name(c), ' fetchpriority="high"')}<span class="c-drag" aria-hidden="true">Drag to turn it</span></span>${first ? '' : flip}${more}</figure>`;
  // Which trim the picture shows, beside the price, where that is another one's.
  const stood = V.seen(deep[c.id], (real || MEDIA[c.id]?.photo)?.shows, V.match(deep[c.id], c)?.name);
  const told_ = real && `${esc(F.whole(real.shows))} shown, turned by eight real photos. Photos: ${spin.by}. Between them it’s calculated.`;
  const wide = (.137 + .00253 * c.len).toFixed(3), look = (more, too = '') => `<figure class="c-pic" style="${too}--f:${wide};--k:${((c.len / 190) ** .6).toFixed(3)};--c:${c.type === 'Truck' ? 44.2 : 45.7}%;--s:${+(c.ends[1] - c.ends[0]).toFixed(3)};--e:${+(1 - c.ends[1]).toFixed(3)};--roof:${+(kit.tall[c.id] || [.1])[0].toFixed(3)}">${still(c, root, `(max-width:899px) ${Math.round(94 / wide)}vw, (max-width:1680px) ${Math.round(56 / wide)}vw, ${Math.round(941 / wide)}px`)}${more}</figure>`, hero = `<section class="c-top" id="top"><div class="c-say"><h1 style="--n:${Math.max(8, ...c.model.split(/[ -]/).map(w => w.length))}"><small>${c.year} <a href="../${slug(c.make)}/">${esc(c.make)}</a></small> ${text(c.model)}</h1>${v ? `<p class="lead">${text(spoken(c).short)}</p>` : ''}${storyButton(story, kit, walk)}${flip}</div>
${walk ? `<template data-walk="${esc(JSON.stringify(walk.it))}">${walk.html}</template>` : ''}${real ? lookAt(`<template>${still(c, root, '90vw')}</template>`, true) : look('')}
<div class="c-buy"><p><b>${usd(c.price)}${stood ? ` <small>Shown: ${esc(stood.name)}, ${stood.price}</small>` : ''}</b> for the ${esc(c.trim)}, before delivery and tax. <a href="${root}monthly/#${c.id}/${c.version}">Monthly cost ${F.months(F.month(c))}</a>.</p><p class="acts"><a class="btn main" href="${hall}">Walk around it</a>${all.length > 1 ? `<a class="btn" href="trims/">All ${all.length} trims</a>` : ''}${heart(c.id, name(c))}</p></div>
<dl class="c-key">${keys.map(([t, n]) => `<div><dt>${t}</dt><dd>${num(n)}</dd></div>`).join('')}</dl><p class="c-by">${told_ || credit(c)}</p></section>`;

  // A version we don't describe yet, for people who may want to wait for it.
  const N = kit.coming, l = N.next(c), when = l && (l.arrival.us?.text || (l.arrival.ca ? `Canada: ${low(l.arrival.ca.text)}` : 'No date yet')).split(/(?<=\.) /)[0], soon = l ? `<div class="v-later" data-fold="later"><h3 class="tap" data-head>${text(N.says(l))}<span class="gist">${text(when)}</span></h3><div class="v-next rest"><img src="${root}${N.cover(N.shape(l))}" width="1100" height="630" alt="" loading="lazy"><div><h3>${text(N.says(l))}</h3><p>${text(l.new.slice(0, 2).join(' '))}</p><p class="acts"><a class="btn" href="${root}coming/#${l.id}">What we know about it</a></p></div><dl>${[['us', 'United States'], ['ca', 'Canada']].map(([k, t]) => `<div><dt>${t}</dt><dd>${text(l.arrival[k]?.text || 'No date yet')}</dd></div>`).join('')}</dl></div></div>` : '';

  // Should you buy it? Both answers get the same room.
  const [skip, ...then] = v ? v.skip.split(/(?<=[.!?]) (?=[A-Z])/) : [], say = s => text(s).replace(/^(Buy it if|Skip it if)/, '<b>$1</b>'), rows = (l, bad) => `<ul class="why">${l.map(s => `<li>${point(Signs, s, bad)}<p>${linked(c, s, root)}</p></li>`).join('')}</ul>`, first = (places[c.id] || []).slice().sort((a, b) => a[0] - b[0]);
  const verdict = v ? `<section class="sec tint" id="verdict"><h2 data-rise>Should you buy it?</h2><div class="v-two"><div><p class="v-say">${say(v.for)}</p></div><div><p class="v-say">${say(skip)}</p>${then.length ? `<p class="v-then">${linked(c, then.join(' '), root)}</p>` : ''}</div>${real ? `<figure class="v-back v-real" style="${at(real.rear.box)}"><span class="c-turn">${spin.still(real.rear, `${name(c)} from behind`, ' loading="lazy"')}</span><figcaption>${esc(F.whole(real.shows))} shown. Photo: ${spin.by}</figcaption></figure>` : round ? `<figure class="v-back" style="--f:${wide};--k:${((c.len / 190) ** .6).toFixed(3)};${round.style}">${round.img('src')}<figcaption>${round.say}</figcaption></figure>` : ''}<div id="good"><h3>What’s good</h3>${rows(v.best)}</div><div><h3>What’s not</h3>${rows(v.drawbacks, true)}</div></div>
<p class="note">${text(v.basis)} Checked ${esc(F.day(v.checked))}.${first.length ? ` On our lists it comes ${list(first.map(([i, g, e]) => `${['first', 'second', 'third'][i]} for <a href="${root}best/${g.id}/">${esc(g.by)}</a>${e.kin ? ' as a hybrid' : ''}`))}.` : ''}</p>${soon}</section>` : '';

  // The trim to get, in each country we have one for.
  const land = (key, p) => {
    const cad = key === 'CA' ? 'C' : '', t = d.trims.find(o => o.id === p.trim), got = key === 'US' && t ? pickWords(kit, d, t, p) : null, add = got ? got.add : [], few = add.slice(0, 12), years = key === 'US' ? payback(kit, c, d, p.trim) : '';
    const how = [p.cab, { FWD: 'Front-wheel drive', RWD: 'Rear-wheel drive', AWD: 'All-wheel drive', '4WD': 'Four-wheel drive' }[p.drive]].filter(Boolean).join('. ');
    // What this version adds, as pictures: a phone shows the six that matter most, and a tap brings the others.
    const long = few.length > 8, gets = few.length ? `<div class="p-gets${long ? ' s-six" data-fold="gets' : ''}"><h3>${got.base ? `What every ${text(short(c))} comes with` : 'What that gets you'}</h3>${icons(few, long ? 6 : few.length)}${add.length > few.length ? `<p class="note${long ? ' rest' : ''}">And ${add.length - few.length} more. <a href="${hall}/features/${esc(p.trim)}">See them all on the car</a>.</p>` : ''}${long ? `<p class="tap" data-head><span class="when-shut">${add.length - 6} more</span><span class="when-open">Show fewer</span></p>` : ''}</div>
` : '';
    // The cheaper version and what four driven wheels cost, for the line that a phone shows of them
    const less = /(The [^.?]+?) (?:at|costs|starts at) (\$\d+(?:,\d{3})*(?: with delivery)?)/i.exec(p.saveInstead || ''), plus = /((?:all|four)-wheel drive)( adds| for| means the .+? at) (\$\d+(?:,\d{3})*)/i.exec(p.more || '');
    const brief = [less ? `${cap(less[1])} costs ${less[2]}.` : /already the lowest price/.test(p.saveInstead) && 'It’s already the cheapest one.', plus && `${cap(plus[1])} ${/means/.test(plus[2]) ? 'starts at' : 'adds'} ${plus[3]}.`].filter(Boolean).join(' ');
    return `<div class="p-land" data-land="${key}"${key === 'US' ? '' : ' hidden'}><div class="two"><div><h2>Get the <span>${esc(p.name)}</span></h2><p class="p-cash"><b>${cad}${usd(p.price)}</b><span>${how ? `${esc(how)}. ` : ''}${p.withDelivery ? `${cad}${usd(p.withDelivery)} with delivery${p.feesIncluded ? ' and fees' : ''}, before tax.` : 'Before delivery and tax.'}</span></p><p class="acts">${key === 'US' ? `<a class="btn main" href="${hall}/features/${esc(p.trim)}">See it on the car</a><a class="btn" href="trims/">All ${all.length} trims</a>` : `<a class="btn main" href="trims/#canada">Every Canadian trim</a>`}</p></div>
<div><p class="p-why">${text(got ? got.say : p.why)}</p></div></div>
${gets}${p.saveInstead || p.more || years ? `<div class="p-too" data-fold="also"><h3 class="tap" data-head>${p.saveInstead && p.more ? 'To spend less, or to add' : p.saveInstead ? 'To spend less' : p.more ? 'To add' : 'Over five years'}${brief ? `<span class="gist">${text(brief)}</span>` : ''}</h3><dl class="p-also rest">${years ? `<div><dt>Over five years</dt><dd>${text(years)} <a href="#hybrid">See the sums</a></dd></div>` : ''}${p.saveInstead ? `<div><dt>To spend less</dt><dd>${text(p.saveInstead.replace(/^Want to spend less\? /, ''))}</dd></div>` : ''}${p.more ? `<div><dt>To add</dt><dd>${text(p.more)}</dd></div>` : ''}</dl></div>` : ''}</div>`;
  };
  const lands = v && d ? ['US', 'CA'].filter(x => v.pick[x]) : [], pick = lands.length ? `<section class="sec" id="trims">${lands.length > 1 ? `<div class="tabs" role="group" aria-label="Country"><button type="button" data-to="US" aria-pressed="true">United States</button><button type="button" data-to="CA" aria-pressed="false">Canada</button></div>` : ''}${lands.map(x => land(x, v.pick[x])).join('')}</section>` : '';
  // All trims in one list, with ticks for what you want, and what the one on show costs to own.
  const D = trimFacts(kit, c, d), table = d ? whichPart(kit, c, d, D, root, { first: !pick }) : '';

  // Its trims in photographs, where we have some.
  const shown = photosPart(kit, c, d, root);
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
  const stands = seen.length ? `<section class="sec" id="stands" data-fold="stands"><h2 data-rise data-head>Against ${group.length - 1} other ${kinds}<span class="sub">${brief(up, down)}</span></h2><div class="rest"><ol class="ranks">${seen.map(s => `<li><h3>${s.t}</h3><p class="r-my">${num(s.my)}</p>${s.html}<p class="r-say"><b>${s.say}</b>${s.best}</p></li>`).join('')}</ol><p class="note">Each mark is one of the other ${kinds} on this site, at the cheapest version we list. Further right is better. <span class="by-mouse">Point at a mark to see which car it is.</span>${seen.some(s => s.t === 'Five years to own') ? ` The five-year cost is our estimate for ${F.far(F.BASE.miles)} a year.` : ''}</p></div></section>` : '';

  // Safety: what the government and the institute found, what every version has, and the recalls in both countries.
  const feats = d?.features?.length ? S.sorted(d).filter(f => S.kind(f) === 'safety') : [], on = (f, t) => f.trims[t.id] ?? f.trims.all, seen$ = f => all.map(t => on(f, t)).filter(Boolean), every = feats.filter(f => all.every(t => on(f, t) === 'standard')), partly = feats.filter(f => !every.includes(f) && seen$(f).length && seen$(f).every(s => s === 'standard')), some = feats.filter(f => !every.includes(f) && !partly.includes(f) && seen$(f).some(s => s !== 'none')), ca = kit.recallData.canada;
  // Which trims have it, in a few words: the cheapest one that comes with it, and a cheaper one that offers it for extra money.
  const where = f => { const has = all.find(t => on(f, t) === 'standard'), pay = all.find(t => on(f, t) === 'option'), at = t => `${text(S.called(d, t))}, ${usd(t.price)}`; return every.includes(f) ? `On every ${text(short(c))}.` : partly.includes(f) ? `Confirmed on ${seen$(f).length} of ${all.length} versions so far.` : !has ? `For extra money on the ${at(pay)}.` : `Cheapest with it: ${at(has)}.${pay && pay.price < has.price ? ` Extra on the ${text(S.called(d, pay))}.` : ''}`; };
  const unsure = ['Automatic emergency braking', 'Lane keeping help', 'Blind spot monitor', 'Rear cross-traffic alert', 'Adaptive cruise control', 'Automatic high beams'].filter(n => { const f = feats.find(f => f.name === n); return !f || !seen$(f).length; });
  // The institute's tests on the glass car, in the dark, where it has tested this one. The two others keep a light part with the little there is to say.
  const crash = crashPart(kit, c, root, stars(c));
  const safety = `<section class="sec tint" id="${crash ? 'watch' : 'safety'}">${crash ? '' : `<h2 data-rise>How safe is it?</h2><div class="s-two">${rated(c)}${crashes(c)}</div>`}
${every.length + partly.length + some.length ? watchPart(kit, pieces(kit), c, root, kit.parts[c.id], [['every-one', `On every ${text(short(c))}`, every], ['partly', 'Confirmed so far', partly], ['some', 'Only on some trims, or for extra money', some]].filter(l => l[2].length), where, f => `${hall}/features/${(all.find(t => on(f, t) === 'standard') || all.find(t => on(f, t) === 'option')).id}/${S.slug(f.name)}`, unsure, crash && 'h2') : ''}
<div class="s-rec">${calls(c)}</div></section>`;

  // What its owners report to the US safety agency, on a see-through drawing.
  const said = ownersPart(kit, c, root);

  // Its numbers on the car itself, in the dark.
  const size = sizePart(kit, c, root);

  // What it costs to own: the car on its costs, and the visitor's own numbers.
  const cost = costPart(kit, [c], root, { tint: true, trims: D.trims.map(t => [t.i, t.cab ? `${t.cab[0]}, ${usd(t.cab[1])}` : `${t.n}, ${usd(t.p)}`]) });

  // What a towing or cargo figure depends on, in the words of the trims file.
  const told = (k, re) => { const n = d?.specs?.find(s => s.key === k)?.note; return n && re.test(n) ? `<small>${text(n.split(/(?<=\.) (?=[A-Z])/).slice(0, 2).join(' '))}</small>` : ''; };
  // The best limit we know, where the version of this page has none.
  const hauls = [...c.pulls].filter(t => t.price < 2 * c.price).sort((a, b) => b.tow - a.tow)[0];
  const facts = [['Engine and driving', [['Version', esc(c.trim)], [ev ? 'Motor' : 'Engine', and(c.engine, esc)], ['Power', `${c.hp} hp${c.torque ? `, ${c.torque} lb-ft` : ''}`], ['Drive', and(F.DRIVE[c.drive], t => cap(esc(t)))], ['Transmission', and(c.trans, esc)], ev ? ['Range', and(c.range, n => `${n} miles (${M.dist(n)})`)] : ['Fuel economy', and(c.mpg, n => `${n} mpg combined${c.city && c.hwy ? `, ${c.city} city, ${c.hwy} highway` : ''} (${M.mpg(n)})`)], ['Towing, up to', c.tow == null && hauls ? `<span class="soft">Not listed for this version</span><small>The ${text(hauls.name)} tows ${U.lb(hauls.tow)}.</small>` : c.tow ? U.lb(c.tow) + told('tow', /brakes|equip|hitch|package/) : c.towSays ? `${F.tows(c).lb || F.tows(c).no ? F.tows(c).big : '<span class="soft">Not confirmed</span>'}<small>${text(F.tows(c).say)} ${link('Source', c.towSays.src)}</small>` : and(null)]]],
    ['Size and room', [['Length', `${U.len(c.len)} (${M.len(c.len)})`], ['Width without mirrors', `${U.len(c.wid)} (${M.len(c.wid)})`], ['Height', `${U.len(c.hgt)} (${M.len(c.hgt)})`], ['Wheelbase', and(c.wb, U.len)], ['Ground clearance', and(c.clear, U.len)], ['Seats', c.seats], ['Legroom', `${and(c.legF, n => `${U.len(n)} front`)}, ${and(c.legR, n => `${U.len(n)} back`)}`], [c.type === 'Truck' ? 'Bed' : 'Cargo', and(c.cargo, n => `${U.vol(n)} ${F.cargoKind(c)}${c.cargo3 ? `, ${U.vol(c.cargo3)} behind the third row` : ''}${c.cargoMax ? `, ${U.vol(c.cargoMax)} at most` : ''}${told('cargo', /front trunk/) || told('cargoMax', /front trunk/)}`)]]],
    ['Warranty and Canada', [['Basic warranty', and(c.warrantyBasic, esc)], ['Engine and transmission', and(c.warrantyPower, esc)], ['Price in Canada', and(c.priceCA, n => `C${usd(n)}${c.priceCANote ? `<small>${esc(c.priceCANote)}</small>` : ''}`)]]]];
  const tells = means(kit, c, root);
  const gist = [`${c.hp} hp, ${c.range ? `${c.range} miles of range` : c.mpg ? U.mpg(c.mpg) : F.DRIVE[c.drive]}`, `${U.len(c.len)} long, ${c.seats} seats`, c.warrantyBasic ? `${esc(c.warrantyBasic).replace('yr / ', 'years or ').replace(/ mi$/, ' miles')} of basic warranty` : c.priceCA ? `From C${usd(c.priceCA)} in Canada` : ''], under = /^Cargo/.test(c.note) ? 1 : 0;
  const book = `<section class="sec" id="facts"><h2 data-rise>All the facts</h2><p class="sub">Tap a line to see what it means.</p><div class="f-cols">${facts.map(([t, l], i) => `<div data-fold="facts-${i}"><h3 data-head>${t}${gist[i] ? `<span class="gist">${text(gist[i])}</span>` : ''}</h3><div class="rest"><p class="note f-tip">Tap a line to see what it means.</p><ul class="f-list">${l.map(([a, b]) => { const say = tells[a]; return `<li>${say ? `<details><summary><span>${a}</span><b>${b}</b></summary><p>${say}</p></details>` : `<div><span>${a}</span><b>${b}</b></div>`}</li>`; }).join('')}</ul>${c.note && i === under ? `<p class="note">${text(c.note)}.</p>` : ''}</div></div>`).join('')}</div></section>`;

  // The cars people usually look at next, with the two best reasons to pick them instead.
  const twin = o => c.fuel === 'Hybrid' && PAIRS.find(p => p.includes(c) && p.some(x => x.kin && x.id === o.id))?.find(x => x !== c) || o;
  const pairs = [...CARS.filter(o => o !== c && v && [name(o), short(o)].some(n => new RegExp(`\\b${n.replace(/[^\w ]/g, '.')}\\b`).test(v.skip))), ...PAIRS.filter(p => p.includes(c)).map(p => p.find(o => o !== c)), ...near].map(twin).filter((o, i, l) => l.findIndex(x => x.id === o.id) === i).slice(0, 4);
  const next = `<section class="sec tint" id="next"><h2 data-rise>Or one of these?<span class="sub">Pick one to see both side by side.</span></h2><ul class="n-cars">${pairs.map(o => { const g = F.gaps([c, o], CARS)[1].good.slice(0, 2).map(x => `${x[0]} ${x[1]}`); return `<li><a href="${versus(c, o, root)}"><i>${still(o, root, '(max-width:760px) 92vw, 40vw', true)}</i><b>${esc(name(o))}</b><span>${g.length ? `${cap(g[0])}${g[1] ? `, ${low(g[1])}` : ''}` : `From ${usd(o.price)}`}</span></a></li>`; }).join('')}</ul><div class="c-shots" data-fold="shots"><h3 class="tap" data-head>About these pictures</h3><p class="note rest">${kit.notes([c, ...pairs])}</p></div>
<details class="more"><summary>Where all of this comes from</summary><dl class="tests">${[['Checked', esc(F.day(c.checked) || SITE.month)], ['Specifications and price', c.src.map(src).join(', ')], ['Delivery charge', src(c.destSrc)], ['Price in Canada', src(c.priceCASrc)], ['Warranty', src(c.warrantySrc)], ['Crash rating and recalls', src('https://www.nhtsa.gov/ratings')], ca && ['Recalls in Canada', src(ca.url)], ['Insurance Institute tests', c.tests && src(c.tests.src)]].filter(r => r && r[1]).map(([t, l]) => `<div><dt>${t}</dt><dd><span>${l}</span></dd></div>`).join('')}</dl>${ca ? `<p class="note">${esc(ca.licence)}</p>` : ''}</details></section>`;

  // How this car works, as glass in the dark: right after the verdict and the trim to get, and before what it costs.
  const works = worksPart(kit, c, root);
  // Then what is in front of you once you sit in it, on the photograph of its cabin.
  const cabin = cabinPart(kit, c, root)?.replace(' id="cabin"', walk ? ' id="cabin" data-in="inside"' : ' id="cabin"');

  // The bar names seven parts at most. A phone's list has the others as well, and there the trim we would get and the tool that finds yours each have a name of their own.
  const bar = [verdict && ['verdict', 'Verdict'], (pick || table) && [pick ? 'trims' : 'which', 'Trims', 0, pick && 'Our pick'], works && ['works', 'How it works'], ...(walk ? [['inside', 'Inside'], cabin && ['cabin', 'Screen and controls', 1]] : [cabin && ['cabin', 'Inside']]), shown && ['photos', 'Trims in photos', 1], pick && table && ['which', 'Find your trim', 1], ['cost', 'Cost'], mix && ['hybrid', 'Gas or hybrid', 1], ['safety', 'Safety'], said && ['owners', 'Owners'], size && ['size', 'Numbers', works && 1], ['facts', 'Facts'], stands && ['stands', 'Ranking', 1], ['next', 'Other cars', 1]].filter(Boolean);
  // Photographs from edge to edge between the parts, for a car that has them (`wide` in data/media.json: the part each one follows, both cuts and one short sentence).
  const shots = after => (MEDIA[c.id]?.wide || []).filter(w => w.after === after).map(w => `<section class="wide${w.at ? ` ${w.at}` : ''}"><picture><source media="(max-width:899px)" srcset="${root}${w.tall}"><img data-near src="${root}${w.wide}" width="2880" height="1620" loading="lazy" alt="${esc(w.alt)}"></picture><h2 data-rise>${esc(w.h)}<span class="sub">${esc(w.p)}</span></h2><p class="by-line">${credit(c)}</p></section>\n`).join('');
  // What to buy and what it costs come first, then how it is to live with, then the figures and the other cars. Tinted and plain parts take turns, whichever of them a car has.
  // On a phone the parts behind one line lie on the ground of the part or the line before them, so there the turns are others (`flip`).
  const along = [mix, book, stands]; let turn = 0, phone = -1; const [should, get, ...rest] = [verdict, pick, shown, shots('verdict'), works, cabin, table, cost, mix, crash, safety, shots('safety'), said, size, book, stands, next].map(s => /^<section class="sec\b/.test(s) ? s.replace(/class="sec( tint)?"/, () => { if (!along.includes(s)) phone++; const wide = turn++ % 2; return `class="sec${wide ? '' : ' tint'}${wide === phone % 2 ? '' : ' flip'}"`; }) : s);
  const intro = `${full} ${c.trim}: ${usd(c.price)} before delivery, ${c.range ? `${c.range} miles of range` : c.mpg ? `${c.mpg} mpg combined` : `${c.hp} hp`}, ${c.seats} seats. ${v ? spoken(c).short : 'Real cost, size, garage fit, crash rating and recalls, with sources.'}`;
  return page({
    path: `cars/${c.id}/`, title: `${full}: should you buy it?`, about: intro, share: picture('share', c.id), data: { '@context': 'https://schema.org', ...about(c) }, styles: ['look', 'parts', 'sheet', ...(works ? ['works'] : []), ...(walk ? ['walk'] : [])], scripts: `${storyData(story)}<script type="application/json" id="car">${JSON.stringify(D).replace(/</g, '\\u003c')}</script>${[...(story ? ['film'] : []), 'sheet', 'facts', 'sums', 'pick'].map(f => `<script src="${root}js/${f}.js"></script>`).join('')}<script>Pick.open(JSON.parse(document.getElementById('car').textContent), '${root}')</script>${mix ? `<script src="${root}js/even.js"></script>` : ''}${/o-two/.test(said) ? `<script src="${root}js/owners.js"></script>` : ''}${works ? `<script src="${root}js/drive.js"></script><script src="${root}js/works.js"></script>` : ''}${crash ? `<script src="${root}js/crash.js"></script>` : ''}${shown ? `<script src="${root}js/photos.js"></script>` : ''}`,
    // On a computer the car stands on the right for as long as you read the first parts, which pass by on the left (css/sheet.css).
    body: `<div class="beside"${kit.sky(c, real?.hex) && ` style="--sky:${kit.sky(c, real?.hex)}"`}>${real ? lookAt(`<figcaption>${told_}</figcaption>`) : look(`${round ? round.img('data-src') : ''}<figcaption>${credit(c)}</figcaption>${round ? `<figcaption>${round.say}</figcaption>` : ''}`, round ? `${round.style};` : '')}${hero}\n<nav class="jump" aria-label="On this page"><a href="#top">${text(short(c))}</a>${bar.map(([to, t, more, name]) => `<a href="#${to}"${more ? ' data-more' : ''}${name ? ` data-name="${name}"` : ''}>${t}</a>`).join('')}<a class="go" href="${hall}">Walk around it</a></nav>\n${should}\n${get}</div>\n${rest.filter(Boolean).join('\n')}`,
  });
}
