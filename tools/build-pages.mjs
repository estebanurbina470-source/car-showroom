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
const FONT = '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Overpass:wght@400..900&display=swap">';
const brand = (root, both) => `<a class="brand" href="${root || './'}"><img${both ? ' class="d"' : ''} src="${root}icons/logo-on-dark.svg" width="471" height="106" alt="${esc(SITE.name)}">${both ? `<img class="l" src="${root}icons/logo-on-light.svg" width="471" height="106" alt="">` : ''}</a>`;
// The same links on every page. Small screens keep them in a menu. js/list.js counts the saved cars.
const NAV = [['Best for you', 'best/'], ['Find by price', '#find'], ['Side by side', '#duel'], ['Every car', 'cars/']], { HEART, button: heart } = globalThis.Shortlist;
const links = (root, at) => NAV.map(([t, to]) => `<a href="${root}${to}"${at === to ? ' aria-current="page"' : ''}>${t}</a>`).join('');
const head = (root, at, look) => `<header class="site-head"><div class="in">${brand(root, look)}<nav aria-label="Site">${links(root, at)}</nav><a class="kept" href="${root}shortlist/" aria-label="Shortlist"${at === 'shortlist/' ? ' aria-current="page"' : ''}>${HEART}<span>Shortlist</span><b hidden></b></a><details class="menu"><summary aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16"/><path d="M4 16h16"/></svg></summary><nav aria-label="Menu">${links(root, at)}</nav></details></div></header>`;
const foot = root => `<footer class="site-foot"><div class="in"><div class="gr">${brand(root)}</div><p>${esc(SITE.name)} is a car research site. It is not a lender, insurer, broker or dealer, and it does not offer loans, insurance or cars for sale. Costs shown are estimates, not offers. Car and brand names belong to their owners, who do not sponsor ${esc(SITE.name)}.${PHOTOS.length ? ` <a href="${root}credits/">Photo credits</a>` : ''}</p></div></footer>`;

const end = root => `<footer class="site-foot">${brand(root)}<p class="big" data-rise>Every number shows where it came from.</p><p class="plan">Here now: research on ${CARS.length} new cars. Planned: insurance, car loans and cars for sale, each only with the right licenses and partners in place.</p><nav aria-label="Footer">${links(root)}<a href="${root}shortlist/">Shortlist</a>${PHOTOS.length ? `<a href="${root}credits/">Photo credits</a>` : ''}</nav><p>${esc(SITE.name)} is a car research site. It is not a lender, insurer, broker or dealer, and it does not offer loans, insurance or cars for sale. Costs shown are estimates, not offers. Car and brand names belong to their owners, who do not sponsor ${esc(SITE.name)}.</p></footer>`;

function page({ look, path, title, about, share, data, body, scripts = '', styles = ['site', 'brand', 'page'], cls = '', more = '', main = true }) {
  const root = '../'.repeat(path.split('/').filter(Boolean).length - (/\.html$/.test(path) ? 1 : 0)), here = url && `${url}/${path}`, img = share && url && `${url}/${share}`;
  return `<!DOCTYPE html>
<html lang="en" data-site="${esc(SITE.name)}"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0b0c0c">
${here ? `<link rel="canonical" href="${esc(here)}">\n<meta property="og:url" content="${esc(here)}">\n` : ''}<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(SITE.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}">
${img ? `<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">\n` : ''}${look ? `<link rel="preload" as="font" type="font/woff2" href="${root}vendor/mona-sans/mona-sans.woff2" crossorigin>` : FONT}
${styles.map(f => `<link rel="stylesheet" href="${root}css/${f}.css">`).join('')}<link rel="icon" href="${root}icons/favicon.svg" type="image/svg+xml">${more}
${data ? `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n` : ''}</head><body${cls && ` class="${cls}"`}>
${head(root, path, look)}
${main ? `<main>${body}</main>\n${look ? end(root) : foot(root)}` : body}
<script src="${root}js/list.js"></script>${look ? `<script src="${root}js/look.js"></script>` : ''}${scripts}</body></html>
`;
}
const about = c => ({ '@type': 'Car', name: `${c.year} ${name(c)}`, brand: { '@type': 'Brand', name: c.make }, model: c.model, vehicleModelDate: String(c.year), vehicleConfiguration: c.trim, bodyType: { SUV: 'SUV', Sedan: 'Sedan', Truck: 'Pickup truck' }[c.type], fuelType: c.fuel, seatingCapacity: c.seats, vehicleEngine: { '@type': 'EngineSpecification', ...(c.engine && { name: c.engine }), enginePower: { '@type': 'QuantitativeValue', value: c.hp, unitText: 'hp' } }, ...Object.fromEntries([['depth', c.len], ['width', c.wid], ['height', c.hgt]].map(([k, v]) => [k, { '@type': 'QuantitativeValue', value: v, unitCode: 'INH' }])) });
// The government scores each crash test on its own; the overall rating comes only when all are done.
const stars = c => { const t = [['Front crash', c.crash?.frontal], ['Side crash', c.crash?.side], ['Rollover', c.crash?.rollover]].filter(x => x[1]); return t.length ? `<dl class="stars">${t.map(([n, v]) => `<div><dt>${n}</dt><dd><span aria-hidden="true">${'★'.repeat(v)}<i>${'★'.repeat(5 - v)}</i></span> ${v} of 5</dd></div>`).join('')}</dl>` : ''; };
const versus = (a, b, root) => { const p = PAIRS.find(p => p.includes(a) && p.includes(b)); return p ? root + pairPath(p) : `${root}showroom.html#${a.id}--${b.id}`; };
const garageRows = cs => F.GARAGES.map(([t, g]) => `<tr><th>${t}<small class="soft"> ${U.room(g.len)} by ${U.room(g.wid)}, door ${U.room(g.doorW)} by ${U.room(g.doorH)}</small></th>${cs.map(c => { const r = F.fit([c], g); return `<td>${F.VERDICT[r.level]}<small>${esc(r.checks.filter(k => k[0] === r.level).slice(0, r.level === 2 ? 1 : 2).map(k => k[1]).join('. '))}</small></td>`; }).join('')}</tr>`).join('');
const recalls = c => { const l = RECALLS.cars[c.id]; return `<p>${esc(F.recallLine(c, RECALLS))}. A recall covers some cars of a model, not all of them. <a href="https://www.nhtsa.gov/recalls">Check one car by its VIN</a>.</p>${l?.length ? `<ul class="plain">${l.map(r => `<li>${esc(F.day(r.date))}: ${esc(r.summary)} <span>${esc(r.risk)} ${esc(String(r.fix).split(/\.\s*Owner notification/)[0])}. Recall ${esc(r.id)}.</span></li>`).join('')}</ul>` : ''}`; };
const assume = `${F.BASE.miles.toLocaleString('en-US')} miles a year, gas at $${F.BASE.gas} a gallon, power at ${F.BASE.power}¢ per kWh, and a ${F.BASE.months}-month loan at ${F.BASE.apr}% with ${usd(F.BASE.down)} down`;
const costRows = cs => { const k = F.costs(cs); return [['Price before delivery', 'price'], ['Delivery charge', 'dest'], ['Loan interest', 'interest'], ['Fuel or charging', 'fuel'], ['Total over the loan', 'total'], ['Each month, loan and fuel', 'monthly']].map(([t, f]) => `<tr><th>${t}</th>${k.map((x, i) => `<td>${x[f] == null ? `<span class="soft">${F.absent(cs[i], x, f)}</span>` : usd(x[f])}${(f === 'total' || f === 'monthly') && x.fuel == null ? '<small>Without fuel</small>' : ''}</td>`).join('')}</tr>`).join(''); };

const pm = c => { const k = F.perMile(c); return k ? `<section class="cost1" id="cost"><div><h2>What it costs to own</h2><p class="fig">${usd(k.all)}</p><p class="soft">over ${k.years} years, about ${k.text} a mile</p></div><table class="cpm"><caption>That is for ${k.years} years and ${k.driven.toLocaleString('en-US')} miles, after selling it for about ${usd(k.worth)}. Not counted: sales tax, registration, parking and dealer fees.</caption><tbody>${k.parts.map(([p, t, v]) => { const [how, link] = F.why(c, k, p, OWN); return `<tr><th>${t[0].toUpperCase() + t.slice(1)}${F.GUESSED.includes(p) ? '<small class="soft"> Estimate</small>' : ''}<small class="soft">${esc(how)}${src(link) ? ` Source: ${src(link)}` : ''}</small></th><td>${usd(v)}</td></tr>`; }).join('')}</tbody></table></section>` : `<p class="soft" id="cost">No cost per mile yet, because its ${c.dest == null ? 'delivery charge' : 'fuel use'} isn’t listed.</p>`; };
// Every version of a car in one table: a row per line, a price per way of driving, and what it adds in plain words.
const V = globalThis.Versions, T = globalThis.Trims, DEEP = Object.fromEntries((has('data/deep/index.json') ? load('data/deep/index.json') : []).map(id => [id, load(`data/deep/${id}.json`)]));
const versions = c => {
  const d = DEEP[c.id]; if (!d) return ''; const all = V.sale(d), G = V.table(d);
  return `<section><h2>All ${all.length} trims</h2><table class="trims"><caption>Before delivery, tax and options. <a href="../../showroom.html#${c.id}/which">Find the cheapest one with what you want</a>.</caption><thead><tr><td></td>${G.cols.map(k => `<th scope="col">${esc(k)}</th>`).join('')}</tr></thead><tbody>${G.rows.map(r => `<tr><th scope="row"><b>${esc(r.name)}</b><small>${esc(r.adds)}</small></th>${r.cells.map((t, i) => t ? `<td data-k="${esc(G.cols[i])}">${usd(t.price)}</td>` : '<td class="none"></td>').join('')}</tr>`).join('')}</tbody></table><p class="go"><a href="trims/">Every spec, trim by trim</a></p><p class="soft">Checked ${esc(F.day(d.checked))}. Source: ${V.links(d, all.flatMap(t => t.src)).map(([h, u]) => `<a href="${esc(u)}">${esc(h)}</a>`).join(', ')}</p></section>`;
};
for (const d of ['cars', 'compare', 'best', 'shortlist']) rmSync(new URL(d + '/', top), { recursive: true, force: true });
const out = (path, html) => { mkdirSync(new URL(path, top), { recursive: true }); writeFileSync(new URL(path + 'index.html', top), html); };

// Best cars by type of buyer, ranked by js/best.js: the figures it needs beyond those of the car's row, and where each car comes in the first three.
const BEST = globalThis.Best, at = (v, id) => v && typeof v === 'object' ? v[id] ?? v.all : v, wheels4 = t => /AWD|4WD/.test(t.drive || '');
// 1 when the cheapest version has the feature, or the cheapest one that does. Nothing when a cheaper version might have it too.
const got = (d, l, re) => { const s = l.map(t => { const v = (d.features || []).filter(f => re.test(f.name)).map(f => at(f.trims, t.id)); return ['standard', 'option', 'none'].find(x => v.includes(x)); }), i = s.indexOf('standard'); return i < 0 || s.slice(0, i).includes(undefined) ? undefined : i ? [V.called(l[i]), l[i].price] : 1; };
// This site shows pickups with four doors. Some files price the smaller cab instead, and name the four-door price in their note.
const crew = (d, t) => +new RegExp(`\\b${t.name} (?:also comes with four doors )?from \\$([\\d,]+)`).exec(d.note || '')?.[1].replace(',', '') || null, small = (d, t) => new RegExp(`\\b${t.name}\\b`).test(d.note || '');
for (const c of CARS) {
  const d = DEEP[c.id], l = d ? V.sale(d) : [], own = d && (V.match(d, c.base || c)), same = t => !own ? c.type !== 'Truck' || !small(d, t) : V.cab(t) === V.cab(own), a = d && !V.loose(d) && l.find(t => wheels4(t) && same(t)), leg = d && (d.specs || []).find(s => s.key === 'rearLeg')?.values;
  c.awd = /All|Four/.test(c.drive) ? { price: c.price, name: c.trim } : a ? { price: a.price, name: V.called(a) } : null;
  if (!c.awd && l.some(wheels4)) c.awdUnpriced = 1;
  c.pulls = l.filter(t => t.tow && (same(t) || !own && crew(d, t) || own && at(leg, t.id))).map(t => ({ price: !own && crew(d, t) || t.price, tow: t.tow, name: V.called(t) + (!own && crew(d, t) ? ' four-door' : ''), ...(!same(t) && own && { leg: at(leg, t.id) }) }));
  if (c.tow && !c.pulls.some(t => t.price === c.price)) c.pulls.push({ price: c.price, tow: c.tow, name: c.trim }); c.pulls.sort((a, b) => a.price - b.price);
  if (d) c.get = { blind: got(d, l, /^Blind spot monitor/), cruise: got(d, l, /^Adaptive cruise/), warm: got(d, l.filter(wheels4), /^Heated front seats/) };
}
const TOPS = {}; for (const g of BEST.GUIDES) BEST.run(g, CARS).picks.slice(0, 3).forEach((p, i) => (TOPS[p.c.id] ??= []).push([i, g]));
const suits = c => TOPS[c.id] ? `<p class="suits">Of ${CARS.length} cars, it is ${list([...TOPS[c.id]].sort((a, b) => a[0] - b[0]).map(([i, g]) => `number ${i + 1} for <a href="../../best/${g.id}/">${esc(g.by)}</a>`))}.</p>` : '';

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
const KIT = { F, V, T, open$, S: globalThis.Steps, Signs: globalThis.Signs, U, M, CARS, OWN, SITE, PAIRS, esc, usd, name, short, list, cap, and, src, link, still, heart, credit, notes, photo, solid, versus, pairPath, crash, recalls, about, page, picture, top: above, verdicts: VERDICTS, deep: DEEP, places: TOPS, recallData: RECALLS, assume: `With ${assume}` };
for (const c of CARS) out(`cars/${c.id}/`, carPage(KIT, c));

for (const [id, d] of Object.entries(DEEP)) out(`cars/${id}/trims/`, trimsPage(KIT, byId(id), d));

for (const p of PAIRS) out(pairPath(p), pairPage(KIT, p));

// Best cars by type of buyer: one page each. The page holds the whole ranking; js/guide.js reorders it when someone moves the dial.
// The part of a car's row that the ranking needs in the browser.
const lean = c => ({ ...Object.fromEntries('id make model year trim type fuel price dest seats stars legF legR headF cargo cargoMid cargo3 mpg city hwy kwh range clear len turn awd pulls get'.split(' ').filter(k => c[k] != null).map(k => [k, c[k]])), ...(F.cargoRow(c) === 3 && { note: 'third row' }), ...(c.own && { own: { left: { 5: c.own.left?.[5] }, insurance: c.own.insurance, upkeep: c.own.upkeep } }), ...(MEDIA[c.id]?.big && { big: 1 }) });
const tick = (g, q, x) => q.fixed ? `<span data-rule="${q.id}"><i></i><b>${esc(BEST.say(q, x))}</b></span>` : `<button type="button" data-rule="${q.id}" aria-pressed="${!x.off.includes(q.id)}"><i></i><b>${esc(BEST.say(q, x))}</b></button>`;
for (const g of BEST.GUIDES) {
  const root = '../../', r = BEST.run(g, CARS), { x, picks } = r, three = picks.slice(0, 3), d = g.dial, t = BEST.turn(r, CARS), path = `best/${g.id}/`, few = picks.length > 7 ? 6 : picks.length;
  out(path, page({
    path, title: `${g.h}: ${picks.length} picks from ${CARS.length} new cars`, share: picture('share', three[0].c.id), styles: ['site', 'brand', 'page', 'best'],
    about: `${g.h}, ranked: ${list(three.map(p => `${name(p.c)}, ${usd(p.v)}`))} ${g.rank.unit}. See why, change the rules to match your life, and check the sources.`,
    data: { '@context': 'https://schema.org', '@type': 'ItemList', name: g.h, itemListOrder: 'https://schema.org/ItemListOrderAscending', itemListElement: picks.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: about(p.c) })) },
    body: `<section class="lineup"><div class="ground"></div><i></i><div class="in"><h1>${esc(g.h)}</h1><p>${esc(g.lead)}</p></div><div class="pods" id="pods">${three.map((p, i) => `<a class="pod" data-id="${p.c.id}" data-r="${i + 1}" href="${root}cars/${p.c.id}/">${still(p.c, root, '(max-width:760px) 152vw, 78vw')}</a>`).join('')}</div><ol class="trio" id="trio">${three.map((p, i) => `<li><b>${esc(name(p.c))}</b><span>${usd(p.v)}${i ? '' : ` ${g.rank.unit}`}</span></li>`).join('')}</ol></section>
<div class="w"><div class="dials"><div><label for="dial">${esc(d.say)}<output id="dialOut" for="dial">${esc(d.show(d.at))}</output></label><input type="range" id="dial" min="${d.min}" max="${d.max}" step="${d.step}" value="${d.at}" aria-valuetext="${esc(d.tell(d.at))}"><p id="turn">${t ? `${t[2] > 0 ? 'From' : 'Down to'} ${esc(d.tell(t[0]))}, first place goes to the ${esc(name(t[1]))}.` : ''}</p></div>
<div><div class="rules" id="rules" role="group" aria-label="What the car has to have">${g.rules.map(q => tick(g, q, x)).join('')}</div>${g.road ? `<div class="chips" role="group" aria-label="Where an electric car charges"><button type="button" data-road="0" aria-pressed="true">Electric cars charge at home</button><button type="button" data-road="1" aria-pressed="false">On the road</button></div>` : ''}<p id="count" role="status">${picks.length} of ${CARS.length} cars ${picks.length === 1 ? 'has' : 'have'} all of this.</p></div></div>
<ol class="rank" id="rank">${picks.slice(0, few).map((p, i) => BEST.row(i, r, { root, pic: c => still(c, root, '263px', i > 1), save: c => heart(c.id, name(c)) })).join('')}</ol><div class="go"><a id="both" href="${versus(three[0].c, three[1].c, root)}">${esc(short(three[0].c))} or ${esc(short(three[1].c))}, side by side</a><button type="button" class="rest" id="rest"${few === picks.length ? ' hidden' : ''}>Show the other ${picks.length - few}</button></div>
<section class="near" id="near"${r.near.length ? '' : ' hidden'}><h2>Just missed</h2><ul id="missed">${BEST.missed(r, root)}</ul></section></div>
<section class="light"><div class="in"><div><h2>How we picked</h2><p>We checked every car on this site against the same rules. A car whose figure nobody has published doesn’t pass.</p><p>${esc(g.rank.how)}</p>${g.rank.sure ? '' : `<p><small>${g.id === 'taxi-and-ride-share' ? '' : `${F.BASE.miles.toLocaleString('en-US')} miles a year unless you move the dial. `}Gas at $${F.BASE.gas} a gallon and power at ${F.BASE.power}¢ per kWh. These costs are estimates. Each car’s page shows how we work them out.</small></p>`}</div><ol class="funnel" id="funnel">${BEST.funnel(r)}</ol></div></section>
<div class="w">${g.tips.length ? `<section><h2>Good to know</h2><ul class="tips">${g.tips.map(([s, u]) => `<li>${esc(s)}${u ? `<a href="${esc(u)}">${esc(host(u))}</a>` : ''}</li>`).join('')}</ul></section>` : ''}
<section><h2>Other kinds of buyers</h2><ul class="links">${BEST.GUIDES.filter(o => o !== g).map(o => `<li><a href="../${o.id}/">${esc(o.who)}</a></li>`).join('')}</ul></section></div>`,
    scripts: `<script type="application/json" id="data">${JSON.stringify({ id: g.id, root, cars: CARS.map(lean), pairs: PAIRS.map(p => p.map(c => c.id)) }).replace(/</g, '\\u003c')}</script>${['facts', 'best', 'guide'].map(f => `<script src="${root}js/${f}.js"></script>`).join('')}`,
  }));
}

// The way in: every kind of buyer, with the car that comes first for them.
const WHO = root => { const l = BEST.GUIDES.map(g => [g, BEST.run(g, CARS).picks[0].c]), on = i => i ? '' : ' class="on"'; return `<div class="who" id="who"><ul>${l.map(([g, c], i) => `<li><a href="${root}best/${g.id}/"${on(i)} data-i="${i}"><span>${esc(g.who)}<small>${esc(name(c))}</small></span><i>${still(c, root, '150px', true)}</i></a></li>`).join('')}</ul><div class="view" aria-hidden="true">${l.map(([g, c], i) => still(c, root, '(max-width:1320px) 62vw, 820px', true).replace('<img ', `<img${on(i)} data-i="${i}" `)).join('')}${l.map(([g, c], i) => `<p${on(i)} data-i="${i}"><b>${esc(name(c))}</b>${esc(g.win)}</p>`).join('')}</div></div>`; };
out('best/', page({ path: 'best/', title: `Best new cars for every kind of buyer`, about: `The best new cars for families, first-time buyers, taxi drivers, long commutes, snow, towing and more, ranked by what they cost and how they measure.`, look: true, styles: ['look', 'who'],
  body: `<section class="sec first"><div class="open"><h1>Who’s it for?</h1><p class="lead">Pick the closest one. We rank all ${CARS.length} cars for it, and you can change the rules.</p></div>${WHO('../')}</section>`, scripts: '<script src="../js/who.js"></script>' }));

// The shortlist: the page people send to each other. js/shortlist.js fills it with the cars saved on the device, or with the ones in the link.
const month = c => Math.round(F.cost(c).pay), KEPT = [['Price', 'price', -1], ['Loan, each month', 'month', -1], ['To own, five years', 'own', -1], ['Gas mileage', 'gas', 1], ['Rear legroom', 'leg', 1], ['Trunk', 'trunk', 1], ['Seats', 'seats', 1], ['Crash rating', 'stars', 1], ['Towing, up to', 'tow', 1], ['Length', 'len', 0]];
// [figure, how it reads, what it may be compared with, a word under it]
const kept = c => ({ id: c.id, n: name(c), s: short(c), t: c.trim, ...(MEDIA[c.id]?.big && { big: 1 }), near: F.rivals(c, CARS).slice(0, 6).map(o => o.id), v: Object.fromEntries(Object.entries({ price: [c.price, usd(c.price)], month: [month(c), usd(month(c))], own: F.perMile(c) && [Math.round(F.perMile(c).all), usd(F.perMile(c).all), '', 'Estimate'], gas: c.kwh ? c.range && [c.range, `${c.range} mi`, 'electric', 'Electric, on one charge'] : c.mpg && [c.mpg, `${c.mpg} mpg`], leg: c.legR && [c.legR, `${c.legR} in`], trunk: c.type === 'Truck' ? [0, 'Open bed', 'bed'] : c.cargo && [c.cargo, `${c.cargo} cu ft`, String(F.cargoRow(c)), cap(F.cargoKind(c))], seats: [c.seats, String(c.seats)], stars: c.stars ? [c.stars, `${c.stars} of 5`] : [0, 'Not rated yet', 'none'], tow: c.tow && [c.tow, U.lb(c.tow)], len: [c.len, BEST.feet(c.len)] }).filter(e => e[1])) });
out('shortlist/', page({ path: 'shortlist/', title: 'Your shortlist', about: `The cars you saved on ${SITE.name}, side by side. Send the list to someone, and they can pick a favorite and send it back.`, styles: ['site', 'brand', 'page', 'list'],
  body: `<section class="lot empty" id="none"><div class="yard"><i></i></div><div class="in"><h1>Nothing saved yet</h1><p>Tap the heart on any car to keep it here. Then send the list to whoever is choosing with you.</p><div class="go"><a href="../cars/">See every car</a><a href="../best/">Best for you</a></div><div class="add"><span>The three best sellers:</span>${load('data/best.json').slice(0, 3).map(b => heart(b.id, name(byId(b.id)), true).replace('<span>Save</span>', `<span>${esc(name(byId(b.id)))}</span>`).replace('data-save', 'data-add')).join('')}</div></div></section>
<section class="lot" id="some" hidden><div class="in"><h1 id="title" tabindex="-1">Your shortlist</h1><p id="lead" role="status"></p><div class="go" id="go"></div></div><div class="yard"><i></i><div class="roll" id="roll" tabindex="0" role="region" aria-label="Saved cars, side by side"><table id="table"></table></div></div><div class="in"><div class="add" id="more" hidden></div></div></section>
<div class="w"><p class="soft" id="fine">The better figure is green. Prices are for the version named, before delivery. The loan: price and delivery, ${usd(F.BASE.down)} down, ${F.BASE.months} months at ${F.BASE.apr}%.</p></div>
<section class="mail" id="send" hidden><div class="in"><div><h2 id="sendH">Send it to someone</h2><p id="sendP"></p></div><div><label for="name" id="nameL"></label><input id="name" maxlength="24" autocomplete="given-name"><div id="whyBox"><label for="why">Why that one?</label><input id="why" maxlength="140"></div><div class="acts"><button type="button" id="main"></button><button type="button" id="copy">Copy the link</button><button type="button" id="peek"></button><button type="button" id="keep">Save these cars to my shortlist</button></div><p id="told" role="status"></p><div id="out" hidden><label for="url">The link</label><input id="url" readonly></div></div></div></section>`,
  scripts: `<script type="application/json" id="data">${JSON.stringify({ rows: KEPT, cars: CARS.map(kept) }).replace(/</g, '\\u003c')}</script><script src="../js/shortlist.js"></script>` }));

// The front page. Its script (js/front.js) gets every figure from here, so nothing is written twice.
const some = PHOTOS.length ? `${PHOTOS.length < CARS.length ? 'Photos and drawings show' : 'Photos show'} the model, not always the version named. <a href="{{root}}credits/">Photo credits</a>.` : notes(CARS);
const FRONT = 'manifest.webmanifest', LOGOS = has('pictures/brands/toyota.svg'), LOAN = { down: F.BASE.down, months: F.BASE.months, apr: F.BASE.apr }, loan = `${usd(LOAN.down)} down, ${LOAN.months} months at ${LOAN.apr}%`, rav = byId('toyota-rav4');
// All-wheel drive: 1 when it is standard, or the cheapest version that has it, where we know the versions.
const driven = c => !c.awd ? 0 : /All|Four/.test(c.drive) ? 1 : [c.awd.price, c.awd.name];
const card = c => ({ id: c.id, b: c.make, n: c.model, y: c.year, p: c.price, d: c.dest ?? 0, mpg: c.mpg ?? null, mi: c.fuel === 'Electric' ? c.range ?? null : null, hp: c.hp, s: c.seats, t: c.type, f: c.fuel, c: c.cargo ?? null, l: c.legR ?? null, tow: c.tow ?? null, len: c.len, cl: c.clear ?? null, st: c.stars ?? null, o: Math.round(F.perMile(c)?.all || 0) || null, i: c.own?.insurance ?? null, k: Math.round(c.own?.left?.[5] || 0) || null, aw: driven(c), ...(photo(c) ? { ph: photo(c) } : MEDIA[c.id]?.credit && { credit: MEDIA[c.id].credit }), ...(MEDIA[c.id]?.big && { big: 1 }), ...(DEEP[c.id] && { nt: V.sale(DEEP[c.id]).length }), ...(solid(c) && { solid: 1 }) });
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
writeFileSync(new URL('index.html', top), page({ look: true, path: '', title: line, about: sum, styles: ['look', 'parts', 'front', 'who', ...(ride ? ['ride'] : [])],
  more: `${icons('')}<link rel="preload" as="image" href="pictures/room/studio-wide-night.webp" media="(min-width:761px)"><link rel="preload" as="image" href="pictures/room/studio-tall-night.webp" media="(max-width:760px)"><meta name="claude:search" content="The front page of a car research site, set in a dark showroom. A curved carousel of car brands opens into each brand's cars, with prices and key facts. An ask box answers plain questions such as an SUV under 30,000 dollars with a big trunk. Below are a price finder, two cars side by side with a reason to pick each, and best sellers. Also a car comparison and car finder.">`,
  body: fill(readFileSync(new URL('pages/home.html', top), 'utf8'), { ride, who: WHO(''), loan, count: CARS.length, month: SITE.month, first: still(rav, '', '(max-width:760px) 142vw, 79vw').replace('<img ', '<img fetchpriority="high" '), pictures: some.replace('{{root}}', '') }),
  scripts: `<script type="application/json" id="data">${JSON.stringify({ brands: load('data/brands.json'), cars: CARS.map(card), best: load('data/best.json'), loan: LOAN, pairs: PAIRS.map(p => p.map(c => c.id)), logos: LOGOS, who: Object.fromEntries(BEST.GUIDES.map(g => { const r = BEST.run(g, CARS); return [g.id, { h: g.h, win: g.win, ...(!g.rank.sure && { unit: g.rank.unit }), l: r.picks.map(p => [p.c.id, Math.round(p.v), ...(g.ver ? [g.ver(p.c, r.x)] : [])]) }]; })) }).replace(/</g, '\\u003c')}</script><script src="js/ask.js"></script><script src="js/front.js"></script><script src="js/who.js"></script>${ride && '<script src="vendor/lenis/lenis.min.js"></script><script src="js/ride.js"></script>'}` }));

out('cars/', listPage({ ...KIT, SALES: load('data/sales.json'), some, loan }));

// Photo credits: who took each picture, under which license, and what was changed. The page exists only when there are such photos.
rmSync(new URL('credits/', top), { recursive: true, force: true });
if (PHOTOS.length) out('credits/', page({ path: 'credits/', title: `Photo credits`, about: `Who took the car photos on ${SITE.name}, and under which license.`,
  body: `<div class="w all"><h1>Photo credits</h1><p class="soft">These photos were shared for free by the people who took them. We cut out the car, put it in our showroom, dimmed the light and the windows, and blanked the number plate. Our versions may be reused under the same license.</p>
<ul class="grid">${PHOTOS.map((c, i) => { const p = photo(c); return `<li><i>${still(c, '../', '(max-width:760px) 66vw, 420px', i > 3)}</i><b>${esc(name(c))}</b><span>${esc(p.shows)}</span><span>${link(p.by, p.link)}, ${link(p.license, p.terms)}</span></li>`; }).join('')}</ul></div>` }));

// The showroom: one car in 3D, stop by stop, then the tools that need it.
writeFileSync(new URL('showroom.html', top), page({ path: 'showroom.html', title: `The ${SITE.name} showroom: explore a car part by part`, about: 'Walk around a car in 3D and tap any part for its facts: size, engine, seats, trunk, safety and what it costs to own.', look: true, styles: ['look', 'parts', 'hall', 'floor', 'gets'], more: icons(''), main: false,
  body: `<main>\n${fill(readFileSync(new URL('pages/showroom.html', top), 'utf8'), { first: esc(name(rav)),
    model: solid(rav) ? `<p>The ${esc(name(rav))} is measured from photos of the real car and turns in 3D. ${esc(MEDIA[rav.id].credit)}. Its right side is a mirror image of its left side.</p>` : '' }).replace(/(<dialog[^]*)$/, '</main>\n' + end('') + '\n$1')}`,
  scripts: ['vendor/three.min', 'vendor/Reflector', 'vendor/GLTFLoader', 'js/facts', 'js/body', 'js/showroom', 'js/solid', 'js/studio', 'js/garage', 'js/card', 'js/panels', 'js/explore', 'js/versions', 'js/signs', 'js/steps', 'js/inside', 'js/scenes', 'js/tags', 'js/gets', 'js/relief', 'js/trip', 'js/app'].map(f => `<script src="${f}.js"></script>`).join('') }));
const app = new URL('manifest.webmanifest', top); writeFileSync(app, JSON.stringify({ ...JSON.parse(readFileSync(app, 'utf8')), name: SITE.name, short_name: SITE.name }, null, 2) + '\n');
const paths = ['', 'best/', ...BEST.GUIDES.map(g => `best/${g.id}/`), 'cars/', 'showroom.html', ...CARS.map(c => `cars/${c.id}/`), ...PAIRS.map(pairPath)];
if (url) writeFileSync(new URL('sitemap.xml', top), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `<url><loc>${esc(`${url}/${p}`)}</loc></url>`).join('\n')}\n</urlset>\n`); else rmSync(new URL('sitemap.xml', top), { force: true });
writeFileSync(new URL('robots.txt', top), `User-agent: *\nAllow: /\n${url ? `Sitemap: ${url}/sitemap.xml\n` : ''}`);
console.log(`${CARS.length} car pages, ${PAIRS.length} comparison pages${url ? ', site map' : '. Add the web address to data/site.json for the site map and link pictures'}`);
