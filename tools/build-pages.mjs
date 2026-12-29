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
import '../js/help.js';
import '../js/duel.js';
import '../js/load.js';
import { carPage } from './car-page.mjs';
import { cabinArt, cabinAsk } from './cabin.mjs';
import { wall, quartet } from './wall.mjs';
import { pairPage } from './pair-page.mjs';
import { comparePage } from './compare-page.mjs';
import { pairData } from './both.mjs';
import { sizes, scale } from './size.mjs';
import { trimsPage } from './trims-page.mjs';
import { listPage } from './list-page.mjs';
import { bestPage } from './best-page.mjs';
import { soonPage, coming, aged } from './soon-page.mjs';
import { helpPage } from './help-page.mjs';
import { keptPage } from './kept-page.mjs';
import { companyPages, COMPANY } from './company-pages.mjs';
import { drawn, learnPage, lesson } from './learn-page.mjs';
import { terms } from './words.mjs';
import { fitPage, band, loader, trunkData } from './fit-page.mjs';
import { answers, range, gear } from './answers.mjs';
import { pieces } from './pieces.mjs';
import { hybridAnswer } from './hybrid.mjs';
import { ownersSay } from './owners.mjs';
const F = globalThis.Facts, top = new URL('../', import.meta.url), load = f => JSON.parse(readFileSync(new URL(f, top), 'utf8'));
const CARS = load('data/cars.json'), RECALLS = load('data/recalls.json'), OWN = load('data/ownership.json'), SITE = load('data/site.json'), U = F.units(false), M = F.units(true); F.owned(CARS, OWN); const CRASH = load('data/crash.json'); F.crashed(CARS, CRASH);
// A car with a deep file shows the figures of its confirmed version, as the showroom does.
for (const id of load('data/deep/index.json')) { const i = CARS.findIndex(c => c.id === id), d = i >= 0 && load(`data/deep/${id}.json`), t = d && (globalThis.Versions.match(d, CARS[i]) || globalThis.Versions.like(d, CARS[i])); if (t) CARS[i] = globalThis.Explore.variant(CARS[i], d, t.id); }
const crash = c => c.stars ? null : [['front', c.crash?.frontal], ['side', c.crash?.side], ['rollover', c.crash?.rollover]].filter(t => t[1]).map(([t, n]) => `${t} ${n} of 5`).join(', ');
const byId = id => CARS.find(c => c.id === id);
const has = f => existsSync(new URL(f, top)), MEDIA = load('data/media.json'), TRIMS = has('data/trim-photos.json') ? load('data/trim-photos.json') : {}, NEW = load('data/launches.json'), url = SITE.url.replace(/\/+$/, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const { usd, name, short } = F, pairPath = p => `compare/${p.map(F.key).join('-vs-')}/`, list = a => a.join(', ').replace(/, ([^,]*)$/, ' and $1');
const and = (v, f) => v == null ? '<span class="soft">Not listed</span>' : f(v), host = u => new URL(u).hostname.replace('www.', ''), src = u => /^https:\/\//.test(u || '') ? `<a href="${esc(u)}">${esc(host(u))}</a>` : '';
const picture = (kind, id) => has(`pictures/${kind}/${id}.jpg`) ? `pictures/${kind}/${id}.jpg` : null;
// A car's picture stands on the showroom's floor: a real photo where data/media.json names one, with its maker credited beside it and on the photo credits page, or else a drawing.
const DRAWN = 'Drawn at real size, not the real styling', photo = c => MEDIA[c.id]?.photo, PHOTOS = CARS.filter(photo), solid = c => !!MEDIA[c.id]?.solid, link = (t, u) => u ? `<a href="${esc(u)}">${esc(t)}</a>` : esc(t);
for (const { photo: p } of Object.values(MEDIA)) if (p) { p.shows = F.whole(p.shows); p.license = F.whole(p.license); }
// The licenses ask for a word when a photo was changed (`changes` in the list): the line says "edited", and the page credits/ says how.
// A page about a new design may have to make do with a photo from before it. The line under the photo then says so (`then`).
const OLDER = {}; for (const l of NEW.launches) { const c = CARS.find(c => c.id === l.carId && c.year === l.year && c.model === l.model), m = c && MEDIA[c.id]; if (m) for (const [k, p] of [['front', m.photo], ['back', m.views?.back], ['inside', m.views?.cabin]]) { const old = p && aged(l, p, k); if (old) { p.then = old; (OLDER[c.id] ??= {})[k] = old; } } }
// Our cars face left. A photo whose car faces right is never mirrored: its maker's lettering would read backwards. It only rolls the other way.
const RIGHT = (l => l.length ? `img:is(${l.map(id => `[src*="/${id}.webp"]`)}){--fwd:-1}` : '')(Object.keys(MEDIA).filter(id => MEDIA[id].faces === 'right'));
const credit = (c, then, p = photo(c)) => p?.credit ? `${esc(F.shows(p))}. ${esc(p.credit)}` : p ? `${esc(F.shows(p, then ?? p.then))}. Photo: ${link(p.by, p.link)}, ${link(p.license, p.terms)}${p.changes ? ', edited' : ''}` : esc(MEDIA[c.id]?.credit || DRAWN);
const notes = cs => [...new Set(cs.map(c => credit(c)))].sort((a, b) => (a === DRAWN) - (b === DRAWN)).map(t => t === DRAWN ? `${cs.every(c => credit(c) === DRAWN) ? 'Cars are drawn' : 'Other cars are drawn'} at real size, not the real styling.` : F.whole(`${t}.`)).join(' ');
// The light behind a car takes a hint of its paint: the same hue, very light and never strong. Black, white and gray cars keep the plain light of the studio. (OKLCH, so that every paint comes out equally light.)
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, un = v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055))).toString(16).padStart(2, '0');
const sky = (c, paint = MEDIA[c.id]?.hex) => {
  const hex = /^#[0-9a-f]{6}$/i.exec(paint)?.[0]; if (!hex) return ''; const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16)));
  const [l, m, s] = [[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]].map(k => Math.cbrt(k[0] * r + k[1] * g + k[2] * b)), A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s, C = Math.hypot(A, B); if (C < .012) return '';
  const k = Math.min(A > Math.abs(B) * .7 ? .015 : .022, C * .4) / C, [x, y, L] = [A * k, B * k, .9], /* red gets less, or it turns pink */ [p, q, t] = [L + .3963377774 * x + .2158037573 * y, L - .1055613458 * x - .0638541728 * y, L - .0894841775 * x - 1.291485548 * y].map(v => v ** 3);
  return `#${[4.0767416621 * p - 3.3077115913 * q + .2309699292 * t, -1.2684380046 * p + 2.6097574011 * q - .3413193965 * t, -.0041960863 * p - .7034186147 * q + 1.707614701 * t].map(un).join('')}`;
};
const skies = p => (l => l && ` style="${l}"`)(p.map((c, i) => sky(c) && `--sky${i ? 2 : ''}:${sky(c)}`).filter(Boolean).join(';'));
// Large pictures are for wide and sharp screens. `sizes` says how wide the picture gets on the page.
const still = (c, root, sizes, lazy) => { const at = `${root}pictures/cars/`; return `<img src="${at}${c.id}.webp"${MEDIA[c.id]?.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" sizes="${sizes}"` : ''} width="1100" height="630" alt="${esc(name(c))}"${lazy ? ' loading="lazy"' : ''}>`; }, cap = t => t[0].toUpperCase() + t.slice(1);
// A scene from the life of each kind of buyer: data/scenes.json says what it shows and which part stays in view. The pictures themselves (pictures/scenes/) are laid in before building; without them the car that comes first stands there.
const SCENES = load('data/scenes.json'), LIT = has('pictures/scenes/families-tall.webp'), AI = 'The scenes on this page were made with AI. They don’t show real people or places.';
// `narrow` is the screen width up to which the tall cut is shown instead of the wide one.
const scene = (id, c, root, sizes, { alt = '', narrow = 899, lazy = true, more = '' } = {}) => { const at = `${root}pictures/scenes/${id}-`, img = (src, w, h, set = '') => `<img src="${at}${src}.webp"${set} width="${w}" height="${h}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''}${more}>`; return !LIT ? still(c, root, sizes || '66vw', lazy) : sizes ? `<picture><source media="(max-width:${narrow}px)" srcset="${at}tall.webp">${img(1600, 1600, 1067, ` srcset="${at}1600.webp 1600w, ${at}2400.webp 2400w" sizes="${sizes}" style="object-position:${SCENES[id].at}"`)}</picture>` : img('tall', 960, 1200); };
// One header and one footer for every page. The logo is icons/logo-on-dark.svg; its lettering is drawn, so a new company name needs a new file.
const brand = (root, both) => `<a class="brand" href="${root || './'}"><img${both ? ' class="d"' : ''} src="${root}icons/logo-on-dark.svg" width="471" height="106" alt="${esc(SITE.name)}">${both ? `<img class="l" src="${root}icons/logo-on-light.svg" width="471" height="106" alt="">` : ''}</a>`;
// The same places on every page, each with the pages that belong to it. js/list.js counts the saved cars.
const NAV = [['Find my car', 'help/', /^(help|best|fit)\//], ['Compare', 'compare/', /^compare\//], ['Every car', 'cars/', /^cars\/|^showroom/], ['How cars work', 'learn/', /^learn\//], ['Coming soon', 'coming/', /^coming\//]], { HEART, button: heart } = globalThis.Shortlist;
const links = (root, at, l = NAV) => l.map(([t, to, re]) => `<a href="${root}${to}"${at === to ? ' aria-current="page"' : re?.test(at) ? ' aria-current="true"' : ''}>${t}</a>`).join('');
// "Find my car" is one place with three ways to go about it. Each of their pages names all three above its heading, and so does the footer.
const FINDS = [['Help me choose', 'help/'], ['Best for you', 'best/', /^best\/./], ['Will it fit?', 'fit/']], finds = (root, at) => `<nav class="tabs finds" aria-label="Ways to find a car">${links(root, at, FINDS)}</nav>\n`;
const head = (root, at, day) => `<header class="site-head${day ? ' day' : ''}"><div class="in">${brand(root, true)}<nav aria-label="Site">${links(root, at)}</nav><a class="kept" href="${root}shortlist/" aria-label="Shortlist"${at === 'shortlist/' ? ' aria-current="page"' : ''}>${HEART}<span>Shortlist</span><b hidden></b></a>${/^(index\.html)?$/.test(at) ? '' : `<a class="seek" href="${root || './'}#q" aria-label="Ask about a car"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.6" cy="10.6" r="6.1"/><path d="m15.2 15.2 4.8 4.8"/></svg></a>`}</div></header>`;

// On phones and small tablets the five main places stand in a bar at the bottom, and the header keeps the logo and the way to the question box.
const DOCK = [['Home', '', /^(index\.html)?$/, '<path d="M4 11.2 12 4.4l8 6.8v7.9a.9.9 0 0 1-.9.9h-4.6v-5.6h-5V20H4.9a.9.9 0 0 1-.9-.9Z"/>'], ['Find my car', 'help/', NAV[0][2], '<circle cx="12" cy="12" r="8.3"/><path d="m15.7 8.3-2.2 5.2-5.2 2.2 2.2-5.2Z"/>'], ['Compare', 'compare/', /^compare\//, '<path d="M7.6 4.8 4 8.4 7.6 12M4 8.4h13.5M16.4 12 20 15.6l-3.6 3.6M20 15.6H6.5"/>'], ['Cars', 'cars/', /^(cars|coming)\/|^showroom/, '<path d="M5 16.3H3.6v-3.5l2.5-.8 2-3.9a1.6 1.6 0 0 1 1.4-.9h4.9c.5 0 1 .2 1.3.6l3.3 4 1.6.5a1.2 1.2 0 0 1 .8 1.1v2.9H19M9.2 16.3h5.6M6.3 12h12.5"/><circle cx="7.1" cy="16.4" r="2.05"/><circle cx="16.9" cy="16.4" r="2.05"/>']];
const dock = (root, path) => { const now = (to, re) => re.test(path) ? ` aria-current="${path === to || !to ? 'page' : 'true'}"` : ''; return `<nav class="dock" aria-label="Main">${DOCK.map(([t, to, re, d]) => `<a href="${root + to || './'}"${now(to, re)}><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>${t}</a>`).join('')}<a class="kept" href="${root}shortlist/" aria-label="Shortlist"${now('shortlist/', /^shortlist\//)}>${HEART}Shortlist<b hidden></b></a></nav>`; };
const end = (root, at) => `<footer class="site-foot">${brand(root)}<p class="big" data-rise>Every number shows where it came from.</p><p class="plan">Here now: research on ${CARS.length} new cars. Planned: insurance, car loans and cars for sale, each only with the right licenses and partners in place.</p><nav aria-label="Footer">${links(root, at, [...FINDS, ...NAV.slice(1)])}<a href="${root}shortlist/">Shortlist</a>${links(root, at, COMPANY)}${PHOTOS.length || LIT ? `<a href="${root}credits/">Photo credits</a>` : ''}</nav><p>${esc(SITE.name)} is a car research site. It is not a lender, insurer, broker or dealer, and it does not offer loans, insurance or cars for sale. Costs shown are estimates, not offers. Car and brand names belong to their owners, who do not sponsor ${esc(SITE.name)}.</p></footer>`;

// In every sentence of a page, what belongs together stays on one line (F.whole). Labels of a word or two are left alone: they stand in narrow places.
// The photographs. The first one on a page comes before anything else, and the first two where cars stand in pairs.
// One that is wider than the screen would have a phone fetch the large file. It gets the small one, which is there in half the time, and js/look.js puts the sharp one in its place once the page stands (data-sharp).
const photos = (html, path) => { let n = /fetchpriority="high"/.test(html) ? 0 : /^(compare\/.*|cars\/)$/.test(path) ? 2 : 1; return html.replace(/<img [^>]*?pictures\/cars\/[^>]*>/g, m => { if (n && !/loading="lazy"|data-src=/.test(m)) { n--; m = m.replace('<img ', '<img fetchpriority="high" '); } return m.replace(/ sizes="([^"]*)"/, (all, s) => { const w = +(/(?:^|\) )(\d+)vw/.exec(s) || [])[1]; return w > 94 ? ` sizes="(max-width:440px) 83vw, ${s}"${w > 105 ? ` data-sharp="${s}"` : ''}` : all; }); }); };
const tidy = html => html.replace(/<(script|style|textarea)\b[^]*?<\/\1>|<[^>]*>|[^<]+/g, m => m[0] === '<' || m.length < 26 ? m : F.whole(m));
function page({ path, title, about, share, data, body, scripts = '', styles, more = '', early = '', main = true }) {
  // A value that was never filled in would stand there for everyone to read, so the page is not written.
  const gap = `${title} ${about} ${body.replace(/<script\b[^]*?<\/script>/g, '')}`.match(/.{0,60}(\$\{|\bundefined\b|\bNaN\b|\[object ).{0,40}/); if (gap) throw new Error(`${path}: a value is missing in "${gap[0]}"`);
  body = photos(body, path); const root = '../'.repeat(path.split('/').filter(Boolean).length - (/\.html$/.test(path) ? 1 : 0)), here = url && `${url}/${path}`, img = share && url && `${url}/${share}`;
  return `<!DOCTYPE html>
<html lang="en" data-site="${esc(SITE.name)}"><head><meta charset="utf-8">
<title>${esc(title)}</title>${early}
<meta name="description" content="${esc(about)}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0b0c0c">
${here ? `<link rel="canonical" href="${esc(here)}">\n<meta property="og:url" content="${esc(here)}">\n` : ''}<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(SITE.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}">
${img ? `<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">\n` : ''}<link rel="preload" as="font" type="font/woff2" href="${root}vendor/gm-sans/gm-sans.woff2" crossorigin>
<style>@view-transition{navigation:auto}${RIGHT}</style>${styles.map(f => `<link rel="stylesheet" href="${root}css/${f}.css">`).join('')}<link rel="icon" href="${root}icons/favicon.svg" type="image/svg+xml">${more}
${data ? `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n` : ''}</head><body>
${head(root, path, !/^(?!.*\bdawn\b).*\b(night|lit)\b/.test(body.match(/class="([^"]*)"/)?.[1] || ''))}
${main ? `<main>${tidy(body)}</main>\n${tidy(end(root))}\n${dock(root, path)}` : tidy(body)}
<script src="${root}js/list.js"></script><script src="${root}js/look.js"></script>${scripts}</body></html>
`;
}
const about = c => ({ '@type': 'Car', name: `${c.year} ${name(c)}`, brand: { '@type': 'Brand', name: c.make }, model: c.model, vehicleModelDate: String(c.year), vehicleConfiguration: c.trim, bodyType: { SUV: 'SUV', Sedan: 'Sedan', Truck: 'Pickup truck' }[c.type], fuelType: c.fuel, seatingCapacity: c.seats, vehicleEngine: { '@type': 'EngineSpecification', ...(c.engine && { name: c.engine }), enginePower: { '@type': 'QuantitativeValue', value: c.hp, unitText: 'hp' } }, ...Object.fromEntries([['depth', c.len], ['width', c.wid], ['height', c.hgt]].map(([k, v]) => [k, { '@type': 'QuantitativeValue', value: v, unitCode: 'INH' }])) });
const versus = (a, b, root) => root + F.beside(a, b, ADDR);

const V = globalThis.Versions, T = globalThis.Trims, DEEP = Object.fromEntries((has('data/deep/index.json') ? load('data/deep/index.json') : []).map(id => [id, load(`data/deep/${id}.json`)]));
for (const d of ['learn', 'help', 'fit', 'cars', 'compare', 'best', 'shortlist', 'coming']) rmSync(new URL(d + '/', top), { recursive: true, force: true });
const out = (path, html) => { mkdirSync(new URL(path, top), { recursive: true }); writeFileSync(new URL(path + 'index.html', top), html); };

// Best cars by type of buyer, ranked by js/best.js: the figures it needs beyond those of the car's row, and where each car comes in the first three.
const BEST = globalThis.Best, SMALL = load('data/small.json'), at = (v, id) => v && typeof v === 'object' ? v[id] ?? v.all : v, wheels4 = t => /AWD|4WD/.test(t.drive || '');
// 1 when the cheapest version has the feature, or the cheapest one that does. Nothing when a cheaper version might have it too.
const got = (d, l, re) => { const s = l.map(t => { const v = (d.features || []).filter(f => re.test(f.name)).map(f => at(f.trims, t.id)); return ['standard', 'option', 'none'].find(x => v.includes(x)); }), i = s.indexOf('standard'); return i < 0 || s.slice(0, i).includes(undefined) ? undefined : i ? [V.called(l[i]), l[i].price] : 1; };
// This site shows pickups with four doors. Some files price the smaller cab instead, and name the four-door price in their note: "With four doors the SR starts at $34,385 ($37,585 with 4WD) and the SR5 at $38,225 ($41,425)."
const doors = d => /\bfour (?:full )?doors\b.*?(?:\.(?=\s)|$)/.exec(d.note || '')?.[0] || '', small = (d, t) => new RegExp(`\\b${t.name}(?: (?:is|at|starts at))? \\$([\\d,]+)(?: \\(\\$([\\d,]+))?`).exec(doors(d)), crew = (d, t) => { const m = small(d, t), n = m && (wheels4(t) ? m[2] : m[1]); return n ? +n.replace(',', '') : null; };
// The cheapest version that drives all its wheels. `is` holds the figures it has instead of those in the car's row, because the snow list is about that version.
const four$ = (c, d, t, name = V.called(t), more = ['legR', 'cargo', 'stars']) => { const v = globalThis.Explore.variant(c.base || c, d, t.id); return { price: t.price, name, id: t.id, is: { version: t.id, ...Object.fromEntries(['clear', 'mpg', 'city', 'hwy', 'range', ...more].filter(k => v[k] !== c[k]).map(k => [k, v[k] ?? null])) } }; };
// `cell` is a car's place in pictures/cars/small.webp, `ends` its nose and tail in its own picture (tools/small-cars.py).
CARS.forEach((c, i) => { c.cell = i; c.ends = SMALL.cars[c.id]; c.high = +(SMALL.tall[c.id][1] - SMALL.tall[c.id][0]).toFixed(3); });
for (const c of CARS) {
  const d = DEEP[c.id], l = d ? V.sale(d) : [], own = d && (V.match(d, c.base || c)), same = t => !own ? c.type !== 'Truck' || !small(d, t) : V.cab(t) === V.cab(own), full = t => !own && crew(d, t), a = d && !V.loose(d) && l.filter(t => wheels4(t) && (same(t) || full(t))).sort((p, q) => (full(p) || p.price) - (full(q) || q.price))[0], leg = d && (d.specs || []).find(s => s.key === 'rearLeg')?.values;
  c.awd = /All|Four/.test(c.drive) ? { price: c.price, name: c.trim } : a ? full(a) ? { ...four$(c, d, a, `${V.called(a)} four-door`, []), price: full(a) } : four$(c, d, a) : null;
  if (!c.awd && l.some(wheels4)) c.awdUnpriced = 1;
  c.pulls = l.filter(t => t.tow && (same(t) || full(t) || own && at(leg, t.id))).map(t => ({ price: full(t) || t.price, tow: t.tow, name: full(t) === c.price ? c.trim : V.called(t) + (full(t) ? ' four-door' : ''), by: t.powertrain, ...(!same(t) && own && { leg: at(leg, t.id) }) }));
  if (c.tow && !c.pulls.some(t => t.price === c.price)) c.pulls.push({ price: c.price, tow: c.tow, name: c.trim }); c.pulls.sort((a, b) => a.price - b.price);
  if (d) c.get = { blind: got(d, l, /^Blind spot monitor/), cruise: got(d, l, /^Adaptive cruise/), warm: got(d, l.filter(wheels4), /^Heated front seats/) };
}
// The cheapest hybrid of a gas model stands beside it as a car of its own name, in the rankings and side by side, once data/ownership.json knows what it costs to keep.
// Its version with all wheels driven and its towing limits are its own, so the snow and towing lists can say what each engine costs.
const plain$ = s => s.replace(/\s*\bHybrid\b/, '').trim(), bare$ = t => plain$(V.called(t));
for (const c of CARS) {
  const d = DEEP[c.id], t = c.ownHybrid && V.sale(d).find(t => t.id === c.ownHybrid.version); if (!t) continue; const h = globalThis.Explore.variant(c.base || c, d, t.id), kin = V.sale(d).filter(o => o.powertrain === t.powertrain), all4 = kin.find(wheels4), pulls = c.pulls.filter(p => p.by === t.powertrain).map(p => ({ ...p, name: plain$(p.name) }));
  c.pulls = c.pulls.filter(p => p.by !== t.powertrain);
  c.also = [Object.assign(h, { kin: c.model, model: `${c.model} Hybrid`, trim: bare$(t), cell: c.cell, ends: c.ends, high: c.high, awd: !all4 ? null : wheels4(t) ? { price: h.price, name: bare$(t) } : four$(h, d, all4, bare$(all4)), pulls, get: { blind: got(d, kin, /^Blind spot monitor/), cruise: got(d, kin, /^Adaptive cruise/), warm: got(d, kin.filter(wheels4), /^Heated front seats/) } })];
}
for (const c of CARS) for (const p of [c, ...(c.also || [])].flatMap(c => c.pulls)) delete p.by;
// The pairs with a page of their own, as cars and as addresses. A hybrid is named with `-hybrid` after its model.
const ALSO = CARS.flatMap(c => c.also || []), PAIRS = load('data/pairs.json').map(p => p.map(k => [...CARS, ...ALSO].find(c => F.key(c) === k))).filter(p => p.every(Boolean)), ADDR = PAIRS.map(p => p.map(F.key));
const TOPS = {}; for (const g of BEST.GUIDES) BEST.run(g, CARS).picks.slice(0, 3).forEach((p, i) => (TOPS[p.c.id] ??= []).push([i, g, p.c]));

// Whether a car suits a kind of buyer: its place in that ranking, or the first rule it misses.
const PLACE = ['first', 'second', 'third'], ORDER = BEST.GUIDES.map(g => [g, BEST.run(g, CARS)]);
// "15.1 cu ft of trunk. The list asks for 30.": the words that both share are said once.
const short$ = (q, c, x) => {
  const but = q.but(c, x), a = BEST.say(q, x).replace(/^Rated to tow /, '').replace(/^Under/, 'under').split(' '), b = but.split(' '); if (q.id === 'awd') return `${but}.`; if (q.id === 'len') return `It is ${but} for this list.`; if (q.id === 'crash') return `${but}. The list asks for 5 stars.`; if (q.id === 'back') return `${but}. The list asks for Good or Acceptable.`;
  while (a.length > 1 && a.at(-1) === b.at(-1)) { a.pop(); b.pop(); } return `${but}. The list asks for ${a.join(' ').replace(/ of$/, '')}.`;
};
const asFor = c => Object.fromEntries(ORDER.map(([g, r]) => {
  const i = r.picks.findIndex(p => p.c.id === c.id), top = r.picks[0], in$ = r.field.find(f => f.c.id === c.id).c, miss = r.on.find(q => q.ok(in$, r.x) !== true), n = r.picks.length, cost = p => `${usd(p.v)} ${g.rank.unit}`, first = t => ` The ${name(top.c)} comes first, at ${t}.`;
  return [`for ${g.id}`, i >= 0 ? [r.picks[i].c.kin ? `The hybrid ${PLACE[i] ? `comes ${PLACE[i]}` : 'is'} on our list for ${g.by}.` : PLACE[i] ? `It comes ${PLACE[i]} on our list for ${g.by}.` : `It’s on our list for ${g.by}.`, `${i > 2 ? `Number ${i + 1} of ${n}, at ` : ''}${cost(r.picks[i])}${i ? `.${first(usd(top.v))}` : `, the lowest of the ${n} that fit.`}`, `best:${g.id}`] : [`It isn’t on our list for ${g.by}.`, `${miss ? short$(miss, in$, r.x) : 'A figure we need isn’t published.'}${first(cost(top))}`, `best:${g.id}`]];
}));
// What the front page's question box can say about each car, in one file for each maker.
const OWNERS = load('data/owners.json');
const SAY = {}; for (const c of CARS) { const mix = hybridAnswer({ F, V, S: globalThis.Steps, U }, c, DEEP[c.id]); (SAY[c.id.split('-')[0]] ??= {})[c.id] = { say: { ...answers(c, { cars: CARS, recalls: RECALLS, deep: DEEP[c.id], said: ownersSay(OWNERS.cars[c.id]) }), ...cabinAsk({ V, S: globalThis.Steps, U, deep: DEEP, usd, short, MEDIA }, c, cabinArt({ MEDIA, deep: DEEP }, c)), ...(mix && { mix }), ...asFor(c) }, ...(DEEP[c.id] && { range: range(DEEP[c.id]) }) }; }
mkdirSync(new URL('cars/', top), { recursive: true }); for (const [m, l] of Object.entries(SAY)) writeFileSync(new URL(`cars/answers-${m}.json`, top), JSON.stringify(l)); writeFileSync(new URL('cars/features.json', top), JSON.stringify(gear(Object.fromEntries(CARS.filter(c => DEEP[c.id]).map(c => [c.id, DEEP[c.id]])))));

// What the pages in their own files need from here.
// Some verdicts describe the hybrid. Where the gas version stands on its own, with its own price and mileage, it has its own words (data/words.json).
const WORDS = load('data/words.json'), spoken = c => { const v = VERDICTS[c.id]; return v && c.also ? { ...v, ...WORDS.gas[c.id] } : v; };
const TOP = load('data/top.json'), VERDICTS = has('data/verdicts.json') ? load('data/verdicts.json') : {}, above = Object.fromEntries(CARS.map(c => { const t = MEDIA[c.id]?.top; return [c.id, t ? { size: [c.len * .0254 / (t.fill || 1), t.size[1]], src: Object.values(t.paints)[0] } : TOP[c.id]]; }));
// What a buyer in Canada has to know before reading the prices: trims without one, and prices that may have moved since.
const open$ = d => (d.gaps || []).flatMap(g => /^Canadian prices of/.test(g) ? [` We haven’t found ${esc(g)}`] : g.split(/(?<=\.) /).filter(s => /may have gone up/.test(s)).map(s => ` ${esc(s)}`)).join('');
const KIT = { F, V, T, day: F.day, or: a => a.join(', ').replace(/, ([^,]*)$/, ' or $1'), MEDIA, trimPhotos: TRIMS, open$, S: globalThis.Steps, Signs: globalThis.Signs, U, M, CARS, ALSO, OWN, SITE, PAIRS, ADDR, esc, usd, name, short, list, cap, and, src, link, finds, still, scene, SCENES, scenic: LIT && AI, tapped: LIT && ['who', 'use'].every(n => has(`pictures/scenes/${n}.webp`)) && AI, // the two sheets with the answers of Help me choose
  heart, credit, notes, photo, sky, skies, solid, versus, pairPath, crash, about, page, picture, top: above, tall: SMALL.tall, backs: SMALL.back || {}, verdicts: VERDICTS, spoken, deep: DEEP, places: TOPS, recallData: RECALLS, crashData: CRASH, owners: OWNERS, parts: load('data/parts.json'), works: has('data/works.json') ? load('data/works.json') : {}, crashView: has('data/crash-view.json') ? load('data/crash-view.json') : {}, idle: load('data/stop-start.json') };
const TRUNKS = load('data/trunks.json');
writeFileSync(new URL('cars/sizes.json', top), JSON.stringify(sizes(KIT))); // for the showroom (js/size.js)
KIT.coming = coming(KIT, NEW); KIT.loaded = loader(KIT, TRUNKS, CRASH);
for (const c of CARS) out(`cars/${c.id}/`, carPage(KIT, c));

for (const [id, d] of Object.entries(DEEP)) out(`cars/${id}/trims/`, trimsPage(KIT, byId(id), d));

for (const p of PAIRS) out(pairPath(p), pairPage(KIT, p));

// Best cars by type of buyer: one page each.
for (const g of BEST.GUIDES) out(`best/${g.id}/`, bestPage(KIT, g));

// The way in: a photograph for every kind of buyer, with the car that comes first for them (css/who.css). On best/ the first five are wide on a computer; on the front page all nine are small, so they fit one screen.
const whole = t => esc(t).replace(/(\w)-(\w)/g, '$1-\u2060$2'), WHO = root => `<ul class="tiles${LIT ? '' : ' drawn'}">${BEST.GUIDES.map((g, i) => { const c = BEST.run(g, CARS).picks[0].c; return `<li><a href="${root}best/${g.id}/" data-car="${c.id}">${scene(g.id, c, root, !root ? '' : i < 2 ? '50vw' : i < 5 ? '34vw' : '', { lazy: !root || i > 1, more: root ? ` fetchpriority="${i ? 'low' : 'high'}"` : '' })}<span><b>${whole(g.who)}</b><small>${esc(name(c))}</small></span></a></li>`; }).join('')}</ul>`;
out('best/', page({ path: 'best/', title: `Best new cars for every kind of buyer`, about: `The best new cars for families, first-time buyers, taxi drivers, long commutes, snow, towing and more, ranked by what they cost and how they measure.`, styles: ['look', 'who'],
  body: `<section class="who whole">${finds('../', 'best/')}<h1>Who’s it for?</h1><p class="sub">Pick one. We rank all ${CARS.length} cars for it.</p>
${WHO('../')}${LIT ? `<p class="note">${AI}</p>` : ''}</section>${band('../')}` }));

// The shortlist: the page people send to each other. js/shortlist.js fills it with the cars saved on the device, or with the ones in the link.
out('shortlist/', keptPage({ ...KIT, BEST, sold: load('data/best.json') }));

// The front page. Its script (js/front.js) gets every figure from here, so nothing is written twice.
const some = PHOTOS.length ? `${PHOTOS.length < CARS.length ? 'Photos and drawings show' : 'Photos show'} the model, not always the version named. <a href="{{root}}credits/">Photo credits</a>.` : notes(CARS);
const SALES = load('data/sales.json'), FRONT = 'manifest.webmanifest', LOGOS = has('pictures/brands/toyota.svg'), LOAN = { down: F.BASE.down, months: F.BASE.months, apr: F.BASE.apr }, loan = `${usd(LOAN.down)} down, ${LOAN.months} months at ${LOAN.apr}%`, rav = byId('toyota-rav4');
// All-wheel drive: 1 when it is standard, or the cheapest version that has it, where we know the versions.
// The figures on a car's card for the home page. `aw` is 1 where all its wheels are driven, otherwise what changes with the cheapest version that drives them all.
const figures = c => ({ p: c.price, d: c.dest ?? 0, mpg: c.mpg ?? null, mi: c.fuel === 'Electric' ? c.range ?? null : null, hp: c.hp, s: c.seats, c: c.cargo ?? null, l: c.legR ?? null, tow: c.tow ?? null, cl: c.clear ?? null, o: Math.round(F.perMile(c)?.all || 0) || null, ins: c.own?.insurance ?? null, k: Math.round(c.own?.left?.[5] || 0) || null });
const driven = c => {
  if (/All|Four/.test(c.drive)) return 1; const d = DEEP[c.id], a = c.awd; if (!a) return 0;
  const own = figures(c), it = a.id && figures(globalThis.Explore.variant(c.base || c, d, a.id)); return { ...(it && Object.fromEntries(Object.entries(it).filter(([k, x]) => x !== own[k]))), p: a.price, v: a.name, ...(c.kin && { u: a.id }) };
};
// Where a car stands in its picture: its middle in front of the light, and long trucks a little smaller, so both ends stay on the screen. With its roof and the road given, a tall car is made smaller too.
const placed = ([nose, tail], [roof, road] = []) => { const s = Math.min(1, .93 / 1.46 / (tail - nose), roof ? .53 / (road - roof) : 1); return `--fit:${s.toFixed(3)};--dx:${((-.007 - ((nose + tail) / 2 - .465) * s) * 100).toFixed(2)}%`; };
KIT.placed = placed; KIT.stands = SMALL;
const card = c => ({ id: F.key(c), ...(c.kin && { i: c.id, u: c.version, v: c.trim }), at: placed(c.ends), e: [...c.ends, c.high], b: c.make, n: c.model, y: c.year, t: c.type, f: c.fuel, len: c.len, st: c.stars ?? null, ...figures(c), aw: driven(c), ...(photo(c) ? { ph: { by: photo(c).by, link: photo(c).link, license: photo(c).license, terms: photo(c).terms, says: F.shows(photo(c)), ...(photo(c).changes && { cut: 1 }) } } : MEDIA[c.id]?.credit && { credit: MEDIA[c.id].credit }), ...(MEDIA[c.id]?.big && { big: 1 }), ...(sky(c) && { sky: sky(c) }), ...(DEEP[c.id] && !c.kin && { nt: V.sale(DEEP[c.id]).length }), ...(solid(c) && { solid: 1 }) });
const line = `${SITE.name}: compare new cars and see what each one really costs`, sum = `Buying a car? Ask us first. Compare ${CARS.length} new cars by price, size, gas mileage and what they cost to own, with a source behind every number.`;
// Three ways in at the end of the front page: the showroom, a trunk to load, and what is coming. The first has one strong picture of the RAV4 where there is one (`close` in data/media.json).
const NEAR = MEDIA[rav.id]?.close, way = (to, title, sub, does, picture, more = '') => `<a class="way${more}" href="${to}"><h2>${title}<span class="sub">${sub}</span></h2><b class="btn">${does}</b>${picture}</a>`;
const ways = `<section class="ways" aria-label="More to try">${way(`showroom.html#${rav.id}`, `The ${esc(rav.model)}, up close.`, `Turn it, look inside, see all ${V.sale(DEEP[rav.id]).length} trims.`, 'Open the showroom', `${NEAR ? `<picture><source media="(max-width:599px)" srcset="${NEAR.tall}"><img src="${NEAR.wide}" width="2400" height="1350" loading="lazy" alt="${esc(NEAR.alt)}"></picture>` : still(rav, '', '(max-width:899px) 120vw, 66vw', true)}<small>${credit(rav).replace(/<[^>]+>/g, '')}</small>`, ` night first${NEAR ? '' : ' drawn'}`)}
${way('fit/', 'Will it fit my life?', 'Load any trunk with your own things.', 'Load a trunk', '<img src="pictures/trunk.webp" width="1928" height="1280" loading="lazy" alt="">')}
${way('coming/', 'New and coming soon', `${NEW.launches.length} new cars, and when they arrive.`, 'See what’s next', '<img src="pictures/cars/cover-suv.webp" width="1100" height="630" loading="lazy" alt="">', ' night')}</section>`;
// Each part of the front page says in one line what it needs to. The rest of the small print stands in one place at its end.
const FROM = link(new URL(SALES.source).hostname.replace('www.', ''), SALES.source), print = `<section class="sec u-end" id="about"><details class="more"><summary>About these numbers and photos</summary><p>Best sellers: new cars sold in ${SALES.where} in ${SALES.year} (${FROM}). For pickups every size counts, not only the one shown.</p><p>Prices are for the cheapest version, before delivery. A monthly payment covers the price and delivery, with ${loan}. Tax and insurance are not included.</p><p>${drawn(KIT)}</p><p>${some.replace('{{root}}', '')}</p></details></section>`;
const icons = root => `<link rel="manifest" href="${root}${FRONT}"><link rel="apple-touch-icon" href="${root}icons/icon-180.png">`, fill = (html, o) => Object.entries(o).reduce((t, [k, v]) => t.replaceAll(`{{${k}}}`, () => v), html).replaceAll('GoodMile', esc(SITE.name)).trim();
const WALLS = wall({ ...KIT, has }, '../'); // every cabin and every glass car at once, on cars/
writeFileSync(new URL('index.html', top), page({ path: '', title: line, about: sum, styles: ['look', 'parts', 'works', 'front', 'who'],
  more: `${icons('')}<link rel="preload" as="image" href="pictures/room/studio-wide-night.webp" media="(min-width:900px),(min-width:761px) and (orientation:landscape)"><link rel="preload" as="image" href="pictures/room/studio-tall-night.webp" media="(max-width:760px),(max-width:899px) and (orientation:portrait)"><meta name="claude:search" content="The front page of a car research site, set in a dark showroom. A curved carousel of car brands opens into each brand's cars, with prices and key facts. An ask box answers plain questions such as an SUV under 30,000 dollars with a big trunk. Below are the ten best sellers, a photograph for every kind of buyer, a price finder, two cars side by side with a reason to pick each, a glass car that shows how gas, hybrid and electric cars work, ${WALLS.seat ? 'four real cabins that show knobs or a screen, ' : ''}and ways into a 3D showroom, a trunk to load and the cars that are coming. Also a car comparison and car finder.">`,
  body: fill(readFileSync(new URL('pages/home.html', top), 'utf8'), { two: PAIRS[0].map((c, i) => pieces(KIT).swap(c, i ? 'Second car' : 'First car', i ? 'or ' : '')).join(' '), who: WHO('') + (LIT ? `<p class="note">${AI}</p>` : ''), learn: lesson(KIT, '', 'learn/#', 'h2'), inside: quartet(KIT, WALLS.seat), ways, print, sales: FROM, loan, count: CARS.length, month: SITE.month, first: still(rav, '', '(max-width:760px) 142vw, (max-width:899px) and (orientation:portrait) 142vw, 79vw').replace('<img ', `<img fetchpriority="high" style="${placed(rav.ends)}" `) }),
  scripts: `<script type="application/json" id="data">${JSON.stringify({ brands: load('data/brands.json'), cars: CARS.map(card), also: ALSO.map(card), best: load('data/best.json'), loan: LOAN, pairs: ADDR, lead: F.LEAD, walls: Object.keys(WALLS).map(k => ({ seat: 'inside', glass: 'x-ray' })[k]), logos: LOGOS, who: Object.fromEntries(BEST.GUIDES.map(g => { const r = BEST.run(g, CARS); return [g.id, { h: g.h, win: g.win, ...(!g.rank.sure && { unit: g.rank.unit }), l: r.picks.map(p => [F.key(p.c), Math.round(p.v), ...(g.ver ? [g.ver(p.c, r.x)] : [])]) }]; })) }).replace(/</g, '\\u003c')}</script><script src="js/load.js"></script><script src="js/carry.js"></script><script src="js/ask.js"></script><script src="js/wall.js"></script><script src="js/duel.js"></script><script src="js/works.js"></script><script src="js/front.js"></script>` }));

out('help/', helpPage({ ...KIT, some, brands: load('data/brands.json').map(b => ({ name: b.name, ...(b.soon && { soon: b.soon }) })) }));
out('fit/', fitPage({ ...KIT, DATA: TRUNKS, CRASH })); writeFileSync(new URL('fit/data.json', top), JSON.stringify(trunkData(KIT, TRUNKS, CRASH)));
out('coming/', soonPage(KIT, NEW));
// Who we are, where the numbers come from, how we make money.
out('learn/', learnPage({ ...KIT, sold: load('data/sales.json').cars, sizes: TOP }));
writeFileSync(new URL('learn/words.json', top), JSON.stringify(terms(KIT))); // what the question box answers about words
for (const [path, html] of Object.entries(companyPages(KIT, { BEST, RECALLS, TRUNKS, INFO: load('data/company.json') }))) out(path, html);
out('compare/', comparePage({ ...KIT, some }));
// What the story about any two cars needs (js/both.js)
writeFileSync(new URL('compare/two.json', top), JSON.stringify(pairData(KIT)));
out('cars/', listPage({ ...KIT, SALES, some, loan, walls: WALLS }));

// The road from the driver's seat, with and without a feature (js/seat.js), stands over the car from above where its pictures are there.
const SEATS = has('pictures/seat') ? readdirSync(new URL('pictures/seat/', top)).filter(f => f.endsWith('-low.webp')).map(f => f.slice(0, -9)) : [], SEAT = SEATS.length ? `<div id="getsSeat" data-has="${SEATS.join(' ')}" hidden></div><button type="button" id="getsEye" hidden></button>` : '';

// Photo credits: who took each picture, under which license, and what was changed. The page exists only when there are such photos.
rmSync(new URL('credits/', top), { recursive: true, force: true });
const made = p => p.changes ? `. ${p.changes[0].toUpperCase()}${esc(p.changes.slice(1))}` : '';
if (PHOTOS.length || LIT) out('credits/', page({ path: 'credits/', title: `Photo credits`, about: `Who took the car photos on ${SITE.name}, and under which license.`, styles: ['look', 'parts', 'sheet'],
  body: `<section class="sec first"><div class="open"><h1>Photo credits</h1><p class="sub">Shared for free by the people who took them.</p></div><ul class="taken">${[...PHOTOS, ...NEW.launches.filter(photo)].map((c, i) => { const p = photo(c); return `<li><i>${still(c, '../', '(max-width:760px) 120vw, 600px', i > 5)}</i><b>${esc(name(c))}</b><span>${esc(p.shows.replace(/,$/, ''))}</span><span>${link(p.by, p.link)}, ${link(p.license, p.terms)}${made(p)}</span>${[['back', 'From behind'], ['cabin', 'Inside']].map(([k, t]) => { const v = MEDIA[c.id].views?.[k]; return v ? `<span>${t}: ${esc(v.shows.replace(/,$/, ''))}, ${link(v.by, v.link)}, ${link(v.license, v.terms)}${made(v)}</span>` : ''; }).join('')}</li>`; }).join('')}</ul><p class="note">We took each car out of its background, put it in our showroom, dimmed the light and the windows, and blanked the number plate. In the photos from inside we adjusted light and color, blurred the view outside and took out paper tags. Our versions may be reused under the same license.</p></section>${LIT ? `<section class="sec tint"><div class="open"><h2 data-rise>The scenes</h2><p class="sub">Made with AI. No real people or places.</p></div><p class="note">They stand beside each kind of buyer, on the home page and on our lists.${SEATS.length ? ' The night road in the showroom’s features is one too.' : ''}</p></section>` : ''}` }));

// The showroom: one car, stop by stop, then the tools that need 3D. A car we have a photograph of opens with it (js/face.js), so it is on the page before anything else loads.
// `stands`: nose, tail, roof and tires in each photograph. Until 3D is ready a picture of the solid car stands in its place (`stand` in data/media.json), unless another car or paint was asked for.
const STAND = MEDIA[rav.id]?.stand, REAL = CARS.filter(c => photo(c) && MEDIA[c.id].big && !solid(c)), FIRST = STAND ? rav : [...REAL].sort((a, b) => (SALES.cars[b.id] || 0) - (SALES.cars[a.id] || 0))[0] || rav, STAY = `${STAND ? `<img class="stay" fetchpriority="high" src="${STAND.src}" srcset="${STAND.src} 1100w, ${STAND.big} 2200w" sizes="(max-width:760px) 142vw, 99vw" width="1100" height="630" alt="">` : ''}<div id="face"></div><script>{ let s = {}; try { s = JSON.parse(localStorage.getItem('car-showroom-v2')) || {}; } catch {} const all = location.hash.slice(1).split('/')[0] || (s.cars?.length ? s.cars : ['${FIRST.id}']).join('--'), id = all.split('.')[0], root = document.documentElement; if (all !== '${rav.id}' || s.chose?.[all]) root.classList.add('other'); self.called = ${JSON.stringify(Object.fromEntries(CARS.map(c => [c.id, name(c)])))}[all]; if (called) root.classList.add('called');
  self.stands = ${JSON.stringify(Object.fromEntries(REAL.map(c => [c.id, [...SMALL.cars[c.id], ...SMALL.tall[c.id], ...(SMALL.dash?.[c.id] ? [SMALL.dash[c.id]] : [])]])))}; self.older = ${JSON.stringify(OLDER)}; self.turns = ${JSON.stringify(Object.fromEntries(REAL.filter(c => MEDIA[c.id].turn).map(c => [c.id, [MEDIA[c.id].turn.still, MEDIA[c.id].turn.pose, ...MEDIA[c.id].turn.box]])))}; self.sits = ${JSON.stringify(CARS.filter(c => cabinArt(KIT, c)).map(c => c.id))}; const at = stands[id], all4 = turns[id], box = document.getElementById('face'), pic = 'pictures/cars/', put = (e, l) => ['--n', '--t', '--a', '--z'].forEach((k, i) => e.style.setProperty(k, l[i]));
  if (at && !all.includes('--')) { put(box, at); root.classList.add('shot'); box.innerHTML = all4 ? \`<figure class="on c-turn" data-face="turn" data-car="\${id}"><img fetchpriority="high" style="transform:\${all4[1]}" src="\${all4[0]}" width="1200" height="630" alt=""></figure>\` : \`<figure class="on" data-face="front" data-car="\${id}"><img fetchpriority="high" src="\${pic}\${id}.webp" srcset="\${pic}\${id}.webp 1100w, \${pic}big/\${id}.webp 2200w" sizes="(max-width:760px) 165vw, 99vw" width="1100" height="630" alt=""></figure>\`; if (all4) put(box.firstChild, all4.slice(2)); } }</script>`;
// Parts that moved to a car's own page keep their old addresses: `showroom.html#toyota-rav4/which/awd` leads there before anything else loads, and `js/app.js` asks the same when the address changes.
const MOVED = `<script>self.moved = h => { const [cars, part, ...more] = h.slice(1).split('/'), to = { which: 'which', money: 'cost', cost: 'cost', safety: 'safety', owners: 'owners', verdict: 'verdict', facts: 'facts' }[part], l = cars.split('--'), [id, v] = l[0].split('.'); if (!to || !id) return ''; if (l.length > 1) return \`compare/#\${l.slice(0, 2).join('--')}/\${to}\`; const say = /which|cost/.test(to) && (more[0] || v); return \`cars/\${id}/#\${to}\${say ? '/' + say : ''}\`; }; { const to = moved(location.hash); if (to) { document.documentElement.hidden = true; location.replace(to); } }</script>`;
// What the end of the showroom says first about each car: our verdict in a line, the trim we'd get, and what its owners report most.
const TOLD = Object.fromEntries(CARS.map(c => { const v = spoken(c), p = v?.pick.US, cab = p?.cab?.split(',')[0], said = OWNERS.cars[c.id]?.problems || []; return [c.id, { v: v?.short || '', p: p ? ` We’d get the ${p.name}${cab ? ` ${cab}` : ''}, for ${usd(p.price)}.` : '', o: said.length ? said.slice(0, 2).map(p => `${p.title}.`).join(' ') : 'Too early to see a pattern.' }]; }));
// What js/app.js asks for first travels beside the scripts, so that a car's name, price and paints don't wait for them.
const SOONER = ['cars', 'media', 'recalls', 'ownership', 'pairs', 'crash', 'deep/index'].map(f => `<link rel="preload" as="fetch" crossorigin href="data/${f}.json">`).join('');
writeFileSync(new URL('showroom.html', top), page({ path: 'showroom.html', early: MOVED, title: `The ${SITE.name} showroom: explore a car part by part`, about: 'Walk around a car in 3D and tap any part for its facts: size, engine, seats, trunk, safety and what it costs to own.', styles: ['look', 'parts', 'works', 'hall', 'floor', 'gets', ...(CARS.some(c => MEDIA[c.id]?.turn || MEDIA[c.id]?.walk) ? ['walk'] : [])], more: icons('') + SOONER, main: false,
  body: `<main>\n${fill(readFileSync(new URL('pages/showroom.html', top), 'utf8'), { first: esc(name(FIRST)), car: FIRST.id, stay: STAY, called: `<script>if (self.called) { const h = document.getElementById('hi'); h.textContent = called; h.style.setProperty('--long', called.length); }</script>`, seat: SEAT, tall: globalThis.Size.tall, scale: scale(KIT, 'The car’s'),
    model: solid(rav) ? `<p>The ${esc(name(rav))} is measured from photos of the real car and turns in 3D. ${esc(MEDIA[rav.id].credit)}. Its right side is a mirror image of its left side.</p>` : '' }).replace(/(<dialog[^]*)$/, '</main>\n' + end('', 'showroom.html') + '\n' + dock('', 'showroom.html') + '\n$1')}`,
  scripts: `<script type="application/json" id="told">${JSON.stringify(TOLD).replace(/</g, '\\u003c')}</script>` + ['vendor/three.min', 'vendor/Reflector', 'vendor/GLTFLoader', 'js/facts', 'js/body', 'js/showroom', 'js/solid', 'js/studio', 'js/garage', 'js/card', 'js/panels', 'js/explore', 'js/signs', 'js/versions', 'js/steps', 'js/inside', 'js/extras', 'js/scenes', 'js/tags', 'js/pick', 'js/coat', ...(SEAT ? ['js/seat'] : []), 'js/gets', 'js/podium', 'js/cabin', 'js/reel', 'js/drive', 'js/works', 'js/turn', 'js/face', 'js/size', 'js/app'].map(f => `<script src="${f}.js"></script>`).join('') }));
const app = new URL('manifest.webmanifest', top); writeFileSync(app, JSON.stringify({ ...JSON.parse(readFileSync(app, 'utf8')), name: SITE.name, short_name: SITE.name }, null, 2) + '\n');
const paths = ['', 'learn/', 'help/', 'fit/', 'best/', ...BEST.GUIDES.map(g => `best/${g.id}/`), 'compare/', 'cars/', 'coming/', ...COMPANY.map(l => l[1]), 'showroom.html', ...CARS.map(c => `cars/${c.id}/`), ...PAIRS.map(pairPath)];
if (url) writeFileSync(new URL('sitemap.xml', top), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `<url><loc>${esc(`${url}/${p}`)}</loc></url>`).join('\n')}\n</urlset>\n`); else rmSync(new URL('sitemap.xml', top), { force: true });
writeFileSync(new URL('robots.txt', top), `User-agent: *\nAllow: /\n${url ? `Sitemap: ${url}/sitemap.xml\n` : ''}`);
console.log(`${CARS.length} car pages, ${PAIRS.length} comparison pages${url ? ', site map' : '. Add the web address to data/site.json for the site map and link pictures'}`);
