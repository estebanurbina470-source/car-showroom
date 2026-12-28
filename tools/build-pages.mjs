// Writes every page of the site: the front page, the 3D showroom, the list of cars, one page per car and one per popular pair.
// The site's name comes from data/site.json. Private pictures (brand logos, a car's own photos) are used only where the files are present.
// Usage: node tools/build-pages.mjs   (after import-cars.mjs; see data/site.json and data/pairs.json)
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import '../js/facts.js';
import '../js/explore.js';
import '../js/versions.js';
import '../js/signs.js';
import '../js/steps.js';
import '../js/trims.js';
import '../js/best.js';
import '../js/list.js';
import { carPage } from './car-page.mjs';
import { pairPage } from './pair-page.mjs';
import { trimsPage } from './trims-page.mjs';
import { listPage } from './list-page.mjs';
import { bestPage } from './best-page.mjs';
import { soonPage, soonRow, coming } from './soon-page.mjs';
import { keptPage } from './kept-page.mjs';
import { answers, range } from './answers.mjs';
const F = globalThis.Facts, top = new URL('../', import.meta.url), load = f => JSON.parse(readFileSync(new URL(f, top), 'utf8'));
const CARS = load('data/cars.json'), RECALLS = load('data/recalls.json'), OWN = load('data/ownership.json'), SITE = load('data/site.json'), U = F.units(false), M = F.units(true); for (const c of CARS) c.own = OWN.cars[c.id];
// A car with a deep file shows the figures of its confirmed version, as the showroom does.
for (const id of load('data/deep/index.json')) { const i = CARS.findIndex(c => c.id === id), d = i >= 0 && load(`data/deep/${id}.json`), t = d && globalThis.Versions.match(d, CARS[i]); if (t) CARS[i] = globalThis.Explore.variant(CARS[i], d, t.id); }
const crash = c => c.stars ? null : [['front', c.crash?.frontal], ['side', c.crash?.side], ['rollover', c.crash?.rollover]].filter(t => t[1]).map(([t, n]) => `${t} ${n} of 5`).join(', ');
const byId = id => CARS.find(c => c.id === id);
const has = f => existsSync(new URL(f, top)), MEDIA = load('data/media.json'), PAIRS = load('data/pairs.json').map(p => p.map(byId)).filter(p => p.every(Boolean)), url = SITE.url.replace(/\/+$/, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const { usd, name, short } = F, pairPath = p => `compare/${p.map(c => c.id).join('-vs-')}/`, list = a => a.join(', ').replace(/, ([^,]*)$/, ' and $1');
const and = (v, f) => v == null ? '<span class="soft">Not listed</span>' : f(v), host = u => new URL(u).hostname.replace('www.', ''), src = u => /^https:\/\//.test(u || '') ? `<a href="${esc(u)}">${esc(host(u))}</a>` : '';
const picture = (kind, id) => has(`pictures/${kind}/${id}.jpg`) ? `pictures/${kind}/${id}.jpg` : null;
// A car's picture stands on the showroom's floor: a real photo where data/media.json names one, with its maker credited beside it and on the photo credits page, or else a drawing.
const DRAWN = 'Drawn at real size, not the real styling', photo = c => MEDIA[c.id]?.photo, PHOTOS = CARS.filter(photo), solid = c => !!MEDIA[c.id]?.solid, link = (t, u) => u ? `<a href="${esc(u)}">${esc(t)}</a>` : esc(t);
const credit = c => { const p = photo(c); return p ? `${esc(p.shows)} shown. Photo: ${link(p.by, p.link)}, ${link(p.license, p.terms)}` : esc(MEDIA[c.id]?.credit || DRAWN); };
const notes = cs => [...new Set(cs.map(credit))].sort((a, b) => (a === DRAWN) - (b === DRAWN)).map(t => t === DRAWN ? `${cs.every(c => credit(c) === DRAWN) ? 'Cars are drawn' : 'Other cars are drawn'} at real size, not the real styling.` : `${t}.`).join(' ');
// Large pictures are for wide and sharp screens. `sizes` says how wide the picture gets on the page.
const still = (c, root, sizes, lazy) => { const at = `${root}pictures/cars/`; return `<img src="${at}${c.id}.webp"${MEDIA[c.id]?.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" sizes="${sizes}"` : ''} width="1100" height="630" alt="${esc(name(c))}"${lazy ? ' loading="lazy"' : ''}>`; }, cap = t => t[0].toUpperCase() + t.slice(1);
// One header and one footer for every page. The logo is icons/logo-on-dark.svg; its lettering is drawn, so a new company name needs a new file.
const brand = (root, both) => `<a class="brand" href="${root || './'}"><img${both ? ' class="d"' : ''} src="${root}icons/logo-on-dark.svg" width="471" height="106" alt="${esc(SITE.name)}">${both ? `<img class="l" src="${root}icons/logo-on-light.svg" width="471" height="106" alt="">` : ''}</a>`;
// The same links on every page. Small screens keep them in a menu. js/list.js counts the saved cars.
const NAV = [['Best for you', 'best/'], ['Find by price', '#find'], ['Side by side', '#duel'], ['Every car', 'cars/'], ['Coming soon', 'coming/']], { HEART, button: heart } = globalThis.Shortlist;
const links = (root, at) => NAV.map(([t, to]) => `<a href="${root}${to}"${at === to ? ' aria-current="page"' : ''}>${t}</a>`).join('');
const head = (root, at) => `<header class="site-head"><div class="in">${brand(root, true)}<nav aria-label="Site">${links(root, at)}</nav><a class="kept" href="${root}shortlist/" aria-label="Shortlist"${at === 'shortlist/' ? ' aria-current="page"' : ''}>${HEART}<span>Shortlist</span><b hidden></b></a><details class="menu"><summary aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16"/><path d="M4 16h16"/></svg></summary><nav aria-label="Menu">${links(root, at)}</nav></details></div></header>`;

const end = root => `<footer class="site-foot">${brand(root)}<p class="big" data-rise>Every number shows where it came from.</p><p class="plan">Here now: research on ${CARS.length} new cars. Planned: insurance, car loans and cars for sale, each only with the right licenses and partners in place.</p><nav aria-label="Footer">${links(root)}<a href="${root}shortlist/">Shortlist</a>${PHOTOS.length ? `<a href="${root}credits/">Photo credits</a>` : ''}</nav><p>${esc(SITE.name)} is a car research site. It is not a lender, insurer, broker or dealer, and it does not offer loans, insurance or cars for sale. Costs shown are estimates, not offers. Car and brand names belong to their owners, who do not sponsor ${esc(SITE.name)}.</p></footer>`;

function page({ path, title, about, share, data, body, scripts = '', styles, more = '', main = true }) {
  const root = '../'.repeat(path.split('/').filter(Boolean).length - (/\.html$/.test(path) ? 1 : 0)), here = url && `${url}/${path}`, img = share && url && `${url}/${share}`;
  return `<!DOCTYPE html>
<html lang="en" data-site="${esc(SITE.name)}"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0b0c0c">
${here ? `<link rel="canonical" href="${esc(here)}">\n<meta property="og:url" content="${esc(here)}">\n` : ''}<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(SITE.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}">
${img ? `<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">\n` : ''}<link rel="preload" as="font" type="font/woff2" href="${root}vendor/mona-sans/mona-sans.woff2" crossorigin>
${styles.map(f => `<link rel="stylesheet" href="${root}css/${f}.css">`).join('')}<link rel="icon" href="${root}icons/favicon.svg" type="image/svg+xml">${more}
${data ? `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n` : ''}</head><body>
${head(root, path)}
${main ? `<main>${body}</main>\n${end(root)}` : body}
<script src="${root}js/list.js"></script><script src="${root}js/look.js"></script>${scripts}</body></html>
`;
}
const about = c => ({ '@type': 'Car', name: `${c.year} ${name(c)}`, brand: { '@type': 'Brand', name: c.make }, model: c.model, vehicleModelDate: String(c.year), vehicleConfiguration: c.trim, bodyType: { SUV: 'SUV', Sedan: 'Sedan', Truck: 'Pickup truck' }[c.type], fuelType: c.fuel, seatingCapacity: c.seats, vehicleEngine: { '@type': 'EngineSpecification', ...(c.engine && { name: c.engine }), enginePower: { '@type': 'QuantitativeValue', value: c.hp, unitText: 'hp' } }, ...Object.fromEntries([['depth', c.len], ['width', c.wid], ['height', c.hgt]].map(([k, v]) => [k, { '@type': 'QuantitativeValue', value: v, unitCode: 'INH' }])) });
const versus = (a, b, root) => { const p = PAIRS.find(p => p.includes(a) && p.includes(b)); return p ? root + pairPath(p) : `${root}showroom.html#${a.id}--${b.id}`; };
const assume = `${F.BASE.miles.toLocaleString('en-US')} miles a year, gas at $${F.BASE.gas} a gallon, power at ${F.BASE.power}¢ per kWh, and a ${F.BASE.months}-month loan at ${F.BASE.apr}% with ${usd(F.BASE.down)} down`;

const V = globalThis.Versions, T = globalThis.Trims, DEEP = Object.fromEntries((has('data/deep/index.json') ? load('data/deep/index.json') : []).map(id => [id, load(`data/deep/${id}.json`)]));
for (const d of ['cars', 'compare', 'best', 'shortlist', 'coming']) rmSync(new URL(d + '/', top), { recursive: true, force: true });
const out = (path, html) => { mkdirSync(new URL(path, top), { recursive: true }); writeFileSync(new URL(path + 'index.html', top), html); };

// Best cars by type of buyer, ranked by js/best.js: the figures it needs beyond those of the car's row, and where each car comes in the first three.
const BEST = globalThis.Best, SMALL = load('data/small.json'), at = (v, id) => v && typeof v === 'object' ? v[id] ?? v.all : v, wheels4 = t => /AWD|4WD/.test(t.drive || '');
// 1 when the cheapest version has the feature, or the cheapest one that does. Nothing when a cheaper version might have it too.
const got = (d, l, re) => { const s = l.map(t => { const v = (d.features || []).filter(f => re.test(f.name)).map(f => at(f.trims, t.id)); return ['standard', 'option', 'none'].find(x => v.includes(x)); }), i = s.indexOf('standard'); return i < 0 || s.slice(0, i).includes(undefined) ? undefined : i ? [V.called(l[i]), l[i].price] : 1; };
// This site shows pickups with four doors. Some files price the smaller cab instead, and name the four-door price in their note.
const crew = (d, t) => +new RegExp(`\\b${t.name} (?:also comes with four doors )?from \\$([\\d,]+)`).exec(d.note || '')?.[1].replace(',', '') || null, small = (d, t) => new RegExp(`\\b${t.name}\\b`).test(d.note || '');
// `cell` is a car's place in pictures/cars/small.webp, `ends` its nose and tail in its own picture (tools/small-cars.py).
CARS.forEach((c, i) => { c.cell = i; c.ends = SMALL.cars[c.id]; });
for (const c of CARS) {
  const d = DEEP[c.id], l = d ? V.sale(d) : [], own = d && (V.match(d, c.base || c)), same = t => !own ? c.type !== 'Truck' || !small(d, t) : V.cab(t) === V.cab(own), a = d && !V.loose(d) && l.find(t => wheels4(t) && same(t)), leg = d && (d.specs || []).find(s => s.key === 'rearLeg')?.values;
  c.awd = /All|Four/.test(c.drive) ? { price: c.price, name: c.trim } : a ? { price: a.price, name: V.called(a) } : null;
  if (!c.awd && l.some(wheels4)) c.awdUnpriced = 1;
  c.pulls = l.filter(t => t.tow && (same(t) || !own && crew(d, t) || own && at(leg, t.id))).map(t => ({ price: !own && crew(d, t) || t.price, tow: t.tow, name: V.called(t) + (!own && crew(d, t) ? ' four-door' : ''), ...(!same(t) && own && { leg: at(leg, t.id) }) }));
  if (c.tow && !c.pulls.some(t => t.price === c.price)) c.pulls.push({ price: c.price, tow: c.tow, name: c.trim }); c.pulls.sort((a, b) => a.price - b.price);
  if (d) c.get = { blind: got(d, l, /^Blind spot monitor/), cruise: got(d, l, /^Adaptive cruise/), warm: got(d, l.filter(wheels4), /^Heated front seats/) };
}
const TOPS = {}; for (const g of BEST.GUIDES) BEST.run(g, CARS).picks.slice(0, 3).forEach((p, i) => (TOPS[p.c.id] ??= []).push([i, g]));

// Whether a car suits a kind of buyer: its place in that ranking, or the first rule it misses.
const PLACE = ['first', 'second', 'third'], ORDER = BEST.GUIDES.map(g => [g, BEST.run(g, CARS)]);
// "15.1 cu ft of trunk. The list asks for 30.": the words that both share are said once.
const short$ = (q, c, x) => {
  const but = q.but(c, x), a = BEST.say(q, x).replace(/^Rated to tow /, '').replace(/^Under/, 'under').split(' '), b = but.split(' '); if (q.id === 'awd') return `${but}.`; if (q.id === 'len') return `It is ${but} for this list.`; if (q.id === 'crash') return `${but}. The list asks for 5 stars.`;
  while (a.length > 1 && a.at(-1) === b.at(-1)) { a.pop(); b.pop(); } return `${but}. The list asks for ${a.join(' ').replace(/ of$/, '')}.`;
};
const asFor = c => Object.fromEntries(ORDER.map(([g, r]) => {
  const i = r.picks.findIndex(p => p.c === c), top = r.picks[0], miss = r.on.find(q => q.ok(c, r.x) !== true), n = r.picks.length, cost = p => `${usd(p.v)} ${g.rank.unit}`, first = t => ` The ${name(top.c)} comes first, at ${t}.`;
  return [`for ${g.id}`, i >= 0 ? [PLACE[i] ? `It comes ${PLACE[i]} on our list for ${g.by}.` : `It’s on our list for ${g.by}.`, `${i > 2 ? `Number ${i + 1} of ${n}, at ` : ''}${cost(r.picks[i])}${i ? `.${first(usd(top.v))}` : `, the lowest of the ${n} that fit.`}`, `best:${g.id}`] : [`It isn’t on our list for ${g.by}.`, `${miss ? short$(miss, c, r.x) : 'A figure we need isn’t published.'}${first(cost(top))}`, `best:${g.id}`]];
}));
// What the front page's question box can say about each car.
for (const c of CARS) { mkdirSync(new URL(`cars/${c.id}/`, top), { recursive: true }); writeFileSync(new URL(`cars/${c.id}/answers.json`, top), JSON.stringify({ say: { ...answers(c, { cars: CARS, recalls: RECALLS, deep: DEEP[c.id] }), ...asFor(c) }, ...(DEEP[c.id] && { range: range(DEEP[c.id]) }) })); }

// What the pages in their own files need from here.
const TOP = load('data/top.json'), VERDICTS = has('data/verdicts.json') ? load('data/verdicts.json') : {}, above = Object.fromEntries(CARS.map(c => { const t = MEDIA[c.id]?.top; return [c.id, t ? { size: [c.len * .0254 / (t.fill || 1), t.size[1]], src: Object.values(t.paints)[0] } : TOP[c.id]]; }));
// What a buyer in Canada has to know before reading the prices: trims without one, and prices that may have moved since.
const open$ = d => (d.gaps || []).flatMap(g => /^Canadian prices of/.test(g) ? [` We haven’t found ${esc(g)}`] : g.split(/(?<=\.) /).filter(s => /may have gone up/.test(s)).map(s => ` ${esc(s)}`)).join('');
const KIT = { F, V, T, day: F.day, or: a => a.join(', ').replace(/, ([^,]*)$/, ' or $1'), MEDIA, open$, S: globalThis.Steps, Signs: globalThis.Signs, U, M, CARS, OWN, SITE, PAIRS, esc, usd, name, short, list, cap, and, src, link, still, heart, credit, notes, photo, solid, versus, pairPath, crash, about, page, picture, top: above, verdicts: VERDICTS, deep: DEEP, places: TOPS, recallData: RECALLS, assume: `With ${assume}` };
const NEW = load('data/launches.json'); KIT.coming = coming(KIT, NEW);
for (const c of CARS) out(`cars/${c.id}/`, carPage(KIT, c));

for (const [id, d] of Object.entries(DEEP)) out(`cars/${id}/trims/`, trimsPage(KIT, byId(id), d));

for (const p of PAIRS) out(pairPath(p), pairPage(KIT, p));

// Best cars by type of buyer: one page each.
for (const g of BEST.GUIDES) out(`best/${g.id}/`, bestPage(KIT, g));

// The way in: every kind of buyer, with the car that comes first for them.
const WHO = root => { const l = BEST.GUIDES.map(g => [g, BEST.run(g, CARS).picks[0].c]), on = i => i ? '' : ' class="on"'; return `<div class="who" id="who"><ul>${l.map(([g, c], i) => `<li><a href="${root}best/${g.id}/"${on(i)} data-i="${i}"><span>${esc(g.who)}<small>${esc(name(c))}</small></span><i>${still(c, root, '150px', true)}</i></a></li>`).join('')}</ul><div class="view" aria-hidden="true">${l.map(([g, c], i) => still(c, root, '(max-width:1320px) 62vw, 820px', true).replace('<img ', `<img${on(i)} data-i="${i}" `)).join('')}${l.map(([g, c], i) => `<p${on(i)} data-i="${i}"><b>${esc(name(c))}</b>${esc(g.win)}</p>`).join('')}</div></div>`; };
out('best/', page({ path: 'best/', title: `Best new cars for every kind of buyer`, about: `The best new cars for families, first-time buyers, taxi drivers, long commutes, snow, towing and more, ranked by what they cost and how they measure.`, styles: ['look', 'who'],
  body: `<section class="sec first"><div class="open"><h1>Who’s it for?</h1><p class="lead">Pick the closest one. We rank all ${CARS.length} cars for it, and you can change the rules.</p></div>${WHO('../')}</section>`, scripts: '<script src="../js/who.js"></script>' }));

// The shortlist: the page people send to each other. js/shortlist.js fills it with the cars saved on the device, or with the ones in the link.
out('shortlist/', keptPage({ ...KIT, BEST, sold: load('data/best.json') }));

// The front page. Its script (js/front.js) gets every figure from here, so nothing is written twice.
const some = PHOTOS.length ? `${PHOTOS.length < CARS.length ? 'Photos and drawings show' : 'Photos show'} the model, not always the version named. <a href="{{root}}credits/">Photo credits</a>.` : notes(CARS);
const FRONT = 'manifest.webmanifest', LOGOS = has('pictures/brands/toyota.svg'), LOAN = { down: F.BASE.down, months: F.BASE.months, apr: F.BASE.apr }, loan = `${usd(LOAN.down)} down, ${LOAN.months} months at ${LOAN.apr}%`, rav = byId('toyota-rav4');
// All-wheel drive: 1 when it is standard, or the cheapest version that has it, where we know the versions.
const driven = c => !c.awd ? 0 : /All|Four/.test(c.drive) ? 1 : [c.awd.price, c.awd.name];
const card = c => ({ id: c.id, e: c.ends, b: c.make, n: c.model, y: c.year, p: c.price, d: c.dest ?? 0, mpg: c.mpg ?? null, mi: c.fuel === 'Electric' ? c.range ?? null : null, hp: c.hp, s: c.seats, t: c.type, f: c.fuel, c: c.cargo ?? null, l: c.legR ?? null, tow: c.tow ?? null, len: c.len, cl: c.clear ?? null, st: c.stars ?? null, o: Math.round(F.perMile(c)?.all || 0) || null, i: c.own?.insurance ?? null, k: Math.round(c.own?.left?.[5] || 0) || null, aw: driven(c), ...(photo(c) ? { ph: photo(c) } : MEDIA[c.id]?.credit && { credit: MEDIA[c.id].credit }), ...(MEDIA[c.id]?.big && { big: 1 }), ...(DEEP[c.id] && { nt: V.sale(DEEP[c.id]).length }), ...(solid(c) && { solid: 1 }) });
const line = `${SITE.name}: compare new cars and see what each one really costs`, sum = `Buying a car? Ask us first. Compare ${CARS.length} new cars by price, size, gas mileage and what they cost to own, with a source behind every number.`;
// The ride around one car, where finished pictures of it exist (data/media.json names their folder). It comes between the dark first screen and the light pages.
const FILM = MEDIA[rav.id]?.film && has(MEDIA[rav.id].film + 'film.json') ? load(MEDIA[rav.id].film + 'film.json') : null, crv = byId('honda-cr-v');
const ride = !FILM ? '' : (() => {
  const says = [['Length', `${rav.len} in long`, `A common parking space is 18 feet long. You have about ${Math.round((216 - rav.len) / 12)} feet left over.`], ['Height', `${rav.hgt} in tall`, `It clears a common 7-foot garage door by about ${Math.floor(84 - rav.hgt)} inches.`, 'up'], ['Wheelbase', `${rav.wb} in apart`, `From front wheels to rear wheels${Math.abs(rav.wb - crv.wb) < 1 ? ', almost the same as a CR-V' : ''}. A longer gap usually means a calmer ride.`]];
  const facts = [['Gas mileage', rav.mpg, 'mpg'], ['Power', rav.hp, 'hp'], ['Seats', rav.seats, '']].map(([t, v, u]) => `<div><dt>${t}</dt><dd>${v}${u && ` <small>${u}</small>`}</dd></div>`).join(''), { dims, ...film } = FILM;
  return `<section class="ride night" id="ride" data-clear="all" aria-label="The ${esc(name(rav))}, up close"><div class="deck" id="deck"><canvas id="film" role="img" aria-label="A blue ${esc(name(rav))} in a dark studio. As you scroll, the view moves around the car and daylight comes up."></canvas>
<div class="words r0" data-in="0" data-out=".15"><h2>One car, up close.</h2><p class="from">Scroll to walk around the ${esc(rav.model)}.</p></div>
<div class="words r1" data-in=".3" data-out=".47"><h2>${esc(name(rav))}</h2><p class="from">${rav.year}, from ${usd(rav.price)} before delivery</p><div class="acts"><a class="btn main" href="showroom.html#${rav.id}">Turn it yourself</a><a class="btn" href="cars/${rav.id}/">All its facts</a></div></div>
<div class="r1b" data-in=".3" data-out=".47"><div class="paints" id="coats" role="group" aria-label="Paint"><span id="coatName">${esc(film.paints[0][0])}</span>${film.paints.map(([n, c], i) => `<button type="button" aria-label="${esc(n)}" aria-pressed="${!i}"><i style="background:${c}"></i></button>`).join('')}</div><dl class="key">${facts}</dl></div>
<div class="words r2" data-in=".9" data-out="2"><h2 id="dimh"></h2><p id="dimp"></p><div class="tabs" id="dimt" role="group" aria-label="Measure">${says.map(([t], i) => `<button type="button" aria-pressed="${!i}">${t}</button>`).join('')}</div></div><svg id="dims" data-in=".9" data-out="2" aria-hidden="true"></svg>
<p class="credit">${credit(rav)}</p></div></section><script type="application/json" id="film-data">${JSON.stringify({ dir: MEDIA[rav.id].film, ...film, points: dims, says }).replace(/</g, '\\u003c')}</script>\n`;
})();
const icons = root => `<link rel="manifest" href="${root}${FRONT}"><link rel="apple-touch-icon" href="${root}icons/icon-180.png">`, fill = (html, o) => Object.entries(o).reduce((t, [k, v]) => t.replaceAll(`{{${k}}}`, () => v), html).replaceAll('GoodMile', esc(SITE.name)).trim();
writeFileSync(new URL('index.html', top), page({ path: '', title: line, about: sum, styles: ['look', 'parts', 'front', 'who', ...(ride ? ['ride'] : [])],
  more: `${icons('')}<link rel="preload" as="image" href="pictures/room/studio-wide-night.webp" media="(min-width:761px)"><link rel="preload" as="image" href="pictures/room/studio-tall-night.webp" media="(max-width:760px)"><meta name="claude:search" content="The front page of a car research site, set in a dark showroom. A curved carousel of car brands opens into each brand's cars, with prices and key facts. An ask box answers plain questions such as an SUV under 30,000 dollars with a big trunk. Below are a price finder, two cars side by side with a reason to pick each, and best sellers. Also a car comparison and car finder.">`,
  body: fill(readFileSync(new URL('pages/home.html', top), 'utf8'), { ride, who: WHO(''), soon: soonRow(KIT, NEW), loan, count: CARS.length, month: SITE.month, first: still(rav, '', '(max-width:760px) 142vw, 79vw').replace('<img ', '<img fetchpriority="high" '), pictures: some.replace('{{root}}', '') }),
  scripts: `<script type="application/json" id="data">${JSON.stringify({ brands: load('data/brands.json'), cars: CARS.map(card), best: load('data/best.json'), loan: LOAN, pairs: PAIRS.map(p => p.map(c => c.id)), logos: LOGOS, who: Object.fromEntries(BEST.GUIDES.map(g => { const r = BEST.run(g, CARS); return [g.id, { h: g.h, win: g.win, ...(!g.rank.sure && { unit: g.rank.unit }), l: r.picks.map(p => [p.c.id, Math.round(p.v), ...(g.ver ? [g.ver(p.c, r.x)] : [])]) }]; })) }).replace(/</g, '\\u003c')}</script><script src="js/ask.js"></script><script src="js/wall.js"></script><script src="js/front.js"></script><script src="js/who.js"></script>${ride && '<script src="vendor/lenis/lenis.min.js"></script><script src="js/ride.js"></script>'}` }));

out('coming/', soonPage(KIT, NEW));
out('cars/', listPage({ ...KIT, SALES: load('data/sales.json'), some, loan }));

// Photo credits: who took each picture, under which license, and what was changed. The page exists only when there are such photos.
rmSync(new URL('credits/', top), { recursive: true, force: true });
if (PHOTOS.length) out('credits/', page({ path: 'credits/', title: `Photo credits`, about: `Who took the car photos on ${SITE.name}, and under which license.`, styles: ['look', 'parts', 'sheet'],
  body: `<section class="sec first"><div class="open"><h1>Photo credits</h1><p class="lead">These photos were shared for free by the people who took them. Thank you.</p></div><ul class="taken">${PHOTOS.map((c, i) => { const p = photo(c); return `<li><i>${still(c, '../', '(max-width:760px) 120vw, 600px', i > 5)}</i><b>${esc(name(c))}</b><span>${esc(p.shows)}</span><span>${link(p.by, p.link)}, ${link(p.license, p.terms)}</span></li>`; }).join('')}</ul><p class="note">We cut out each car, put it in our showroom, dimmed the light and the windows, and blanked the number plate. Our versions may be reused under the same license.</p></section>` }));

// The showroom: one car in 3D, stop by stop, then the tools that need it.
writeFileSync(new URL('showroom.html', top), page({ path: 'showroom.html', title: `The ${SITE.name} showroom: explore a car part by part`, about: 'Walk around a car in 3D and tap any part for its facts: size, engine, seats, trunk, safety and what it costs to own.', styles: ['look', 'parts', 'hall', 'floor', 'gets'], more: icons(''), main: false,
  body: `<main>\n${fill(readFileSync(new URL('pages/showroom.html', top), 'utf8'), { first: esc(name(rav)),
    model: solid(rav) ? `<p>The ${esc(name(rav))} is measured from photos of the real car and turns in 3D. ${esc(MEDIA[rav.id].credit)}. Its right side is a mirror image of its left side.</p>` : '' }).replace(/(<dialog[^]*)$/, '</main>\n' + end('') + '\n$1')}`,
  scripts: ['vendor/three.min', 'vendor/Reflector', 'vendor/GLTFLoader', 'js/facts', 'js/body', 'js/showroom', 'js/solid', 'js/studio', 'js/garage', 'js/card', 'js/panels', 'js/explore', 'js/versions', 'js/signs', 'js/steps', 'js/inside', 'js/scenes', 'js/tags', 'js/gets', 'js/relief', 'js/trip', 'js/app'].map(f => `<script src="${f}.js"></script>`).join('') }));
const app = new URL('manifest.webmanifest', top); writeFileSync(app, JSON.stringify({ ...JSON.parse(readFileSync(app, 'utf8')), name: SITE.name, short_name: SITE.name }, null, 2) + '\n');
const paths = ['', 'best/', ...BEST.GUIDES.map(g => `best/${g.id}/`), 'cars/', 'showroom.html', ...CARS.map(c => `cars/${c.id}/`), ...PAIRS.map(pairPath)];
if (url) writeFileSync(new URL('sitemap.xml', top), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `<url><loc>${esc(`${url}/${p}`)}</loc></url>`).join('\n')}\n</urlset>\n`); else rmSync(new URL('sitemap.xml', top), { force: true });
writeFileSync(new URL('robots.txt', top), `User-agent: *\nAllow: /\n${url ? `Sitemap: ${url}/sitemap.xml\n` : ''}`);
console.log(`${CARS.length} car pages, ${PAIRS.length} comparison pages${url ? ', site map' : '. Add the web address to data/site.json for the site map and link pictures'}`);
