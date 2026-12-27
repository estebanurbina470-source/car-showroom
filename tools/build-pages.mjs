// Writes one plain page per car and per popular pair, so search engines and shared links can read them,
// and puts the site's name from data/site.json on the front page and in the app manifest.
// Usage: node tools/build-pages.mjs   (after import-cars.mjs; see data/site.json and data/pairs.json)
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import '../js/facts.js';
import '../js/explore.js';
const F = globalThis.Facts, top = new URL('../', import.meta.url), load = f => JSON.parse(readFileSync(new URL(f, top), 'utf8'));
const CARS = load('data/cars.json'), RECALLS = load('data/recalls.json'), OWN = load('data/ownership.json'), SITE = load('data/site.json'), U = F.units(false), M = F.units(true); for (const c of CARS) c.own = OWN.cars[c.id];
// A car with a deep file shows the figures of its confirmed version, as the showroom does.
for (const id of load('data/deep/index.json')) { const i = CARS.findIndex(c => c.id === id), d = i >= 0 && load(`data/deep/${id}.json`), own = d && d.trims.filter(t => t.country !== 'CA'), t = own && (own.find(t => t.price === CARS[i].price && CARS[i].trim.startsWith(t.name)) || own[0]); if (t) CARS[i] = globalThis.Explore.variant(CARS[i], d, t.id); }
const crash = c => c.stars ? null : [['front', c.crash?.frontal], ['side', c.crash?.side], ['rollover', c.crash?.rollover]].filter(t => t[1]).map(([t, n]) => `${t} ${n} of 5`).join(', ');
const byId = id => CARS.find(c => c.id === id);
const PAIRS = load('data/pairs.json').map(p => p.map(byId)).filter(p => p.every(Boolean)), url = SITE.url.replace(/\/+$/, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const { usd, name, short } = F, pairPath = p => `compare/${p.map(c => c.id).join('-vs-')}/`, list = a => a.join(', ').replace(/, ([^,]*)$/, ' and $1');
const and = (v, f) => v == null ? '<span class="soft">Not listed</span>' : f(v), host = u => new URL(u).hostname.replace('www.', ''), src = u => /^https:\/\//.test(u || '') ? `<a href="${esc(u)}">${esc(host(u))}</a>` : '';
const picture = (kind, id) => existsSync(new URL(`pictures/${kind}/${id}.jpg`, top)) ? `pictures/${kind}/${id}.jpg` : null;
// One header and one footer for every page. The logo is icons/logo-on-dark.svg; its lettering is drawn, so a new company name needs a new file.
const FONT = '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Overpass:wght@400..900&display=swap">';
const brand = root => `<a class="brand" href="${root || './'}"><img src="${root}icons/logo-on-dark.svg" width="471" height="106" alt="${esc(SITE.name)}"></a>`, NAV = [['Your needs', 'find'], ['Side by side', 'compare'], ['Garage check', 'garage'], ['Cost', 'money'], ['Every car', 'every']];
const head = (root, home) => `<header class="site-head"><div class="in">${brand(root)}<nav aria-label="Site">${NAV.map(([t, id]) => home ? `<button type="button" data-go="${id}">${t}</button>` : `<a href="${root}?go=${id}">${t}</a>`).join('')}${home ? '<button type="button" id="metric" aria-pressed="false">Metric</button><button type="button" id="share" aria-haspopup="dialog">Share</button>' : ''}</nav></div></header>`;
const foot = root => `<footer class="site-foot"><div class="in"><div class="gr">${brand(root)}</div><p>${esc(SITE.name)} is a car research site. It is not a lender, insurer, broker or dealer, and it does not offer loans, insurance or cars for sale. Costs shown are estimates, not offers. Car and brand names belong to their owners, who do not sponsor ${esc(SITE.name)}.</p></div></footer>`;

function page({ path, title, about, share, data, body }) {
  const here = url && `${url}/${path}`, img = share && url && `${url}/${share}`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#111111">
${here ? `<link rel="canonical" href="${esc(here)}">\n<meta property="og:url" content="${esc(here)}">\n` : ''}<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(SITE.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}">
${img ? `<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">\n` : ''}${FONT}
<link rel="stylesheet" href="../../css/site.css"><link rel="stylesheet" href="../../css/brand.css"><link rel="stylesheet" href="../../css/page.css"><link rel="icon" href="../../icons/favicon.svg" type="image/svg+xml">
<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</head><body>
${head('../../')}
<main>${body}</main>
${foot('../../')}
</body></html>
`;
}
const about = c => ({ '@type': 'Car', name: `${c.year} ${name(c)}`, brand: { '@type': 'Brand', name: c.make }, model: c.model, vehicleModelDate: String(c.year), vehicleConfiguration: c.trim, bodyType: { SUV: 'SUV', Sedan: 'Sedan', Truck: 'Pickup truck' }[c.type], fuelType: c.fuel, seatingCapacity: c.seats, vehicleEngine: { '@type': 'EngineSpecification', ...(c.engine && { name: c.engine }), enginePower: { '@type': 'QuantitativeValue', value: c.hp, unitText: 'hp' } }, ...Object.fromEntries([['depth', c.len], ['width', c.wid], ['height', c.hgt]].map(([k, v]) => [k, { '@type': 'QuantitativeValue', value: v, unitCode: 'INH' }])) });
const garageRows = cs => F.GARAGES.map(([t, g]) => `<tr><th>${t}<small class="soft"> ${U.room(g.len)} by ${U.room(g.wid)}, door ${U.room(g.doorW)} by ${U.room(g.doorH)}</small></th>${cs.map(c => { const r = F.fit([c], g); return `<td>${F.VERDICT[r.level]}<small>${esc(r.checks.filter(k => k[0] === r.level).slice(0, r.level === 2 ? 1 : 2).map(k => k[1]).join('. '))}</small></td>`; }).join('')}</tr>`).join('');
const recalls = c => { const l = RECALLS.cars[c.id]; return `<p>${esc(F.recallLine(c, RECALLS))}. A recall covers some cars of a model, not all of them. <a href="https://www.nhtsa.gov/recalls">Check one car by its VIN</a>.</p>${l?.length ? `<ul class="plain">${l.map(r => `<li>${esc(F.day(r.date))}: ${esc(r.summary)} <span>${esc(r.risk)} ${esc(String(r.fix).split(/\.\s*Owner notification/)[0])}. Recall ${esc(r.id)}.</span></li>`).join('')}</ul>` : ''}`; };
const assume = `${F.BASE.miles.toLocaleString('en-US')} miles a year, gas at $${F.BASE.gas} a gallon, power at ${F.BASE.power}¢ per kWh, and a ${F.BASE.months}-month loan at ${F.BASE.apr}% with ${usd(F.BASE.down)} down`;
const costRows = cs => { const k = F.costs(cs); return [['Price before delivery', 'price'], ['Delivery charge', 'dest'], ['Loan interest', 'interest'], ['Fuel or charging', 'fuel'], ['Total over the loan', 'total'], ['Each month, loan and fuel', 'monthly']].map(([t, f]) => `<tr><th>${t}</th>${k.map((x, i) => `<td>${x[f] == null ? `<span class="soft">${F.absent(cs[i], x, f)}</span>` : usd(x[f])}${(f === 'total' || f === 'monthly') && x.fuel == null ? '<small>Without fuel</small>' : ''}</td>`).join('')}</tr>`).join(''); };

const pm = c => { const k = F.perMile(c); return k ? `<section class="cost1"><div><h2>What it costs to own</h2><p class="fig">${usd(k.all)}</p><p class="soft">over ${k.years} years, about ${k.text} a mile</p></div><table class="cpm"><caption>That is for ${k.years} years and ${k.driven.toLocaleString('en-US')} miles, after selling it for about ${usd(k.worth)}. Not counted: sales tax, registration, parking and dealer fees.</caption><tbody>${k.parts.map(([p, t, v]) => { const [how, link] = F.why(c, k, p, OWN); return `<tr><th>${t[0].toUpperCase() + t.slice(1)}${F.GUESSED.includes(p) ? '<small class="soft"> Estimate</small>' : ''}<small class="soft">${esc(how)}${src(link) ? ` Source: ${src(link)}` : ''}</small></th><td>${usd(v)}</td></tr>`; }).join('')}</tbody></table></section>` : `<p class="soft">No cost per mile yet, because its ${c.dest == null ? 'delivery charge' : 'fuel use'} isn’t listed.</p>`; };
for (const d of ['cars', 'compare']) rmSync(new URL(d + '/', top), { recursive: true, force: true });
const out = (path, html) => { mkdirSync(new URL(path, top), { recursive: true }); writeFileSync(new URL(path + 'index.html', top), html); };

for (const c of CARS) {
  const full = `${c.year} ${name(c)}`, k = F.cost(c), kind = F.KINDS[c.type], { good, bad } = F.gaps([c], CARS)[0], n = F.mates(c, CARS).length, hero = picture('hero', c.id), near = F.rivals(c, CARS).slice(0, 4);
  const specs = [['Version', esc(c.trim)], ['Engine', and(c.engine, esc)], ['Power', `${c.hp} hp${c.torque ? `, ${c.torque} lb-ft` : ''}`], ['Drive', and(F.DRIVE[c.drive], esc)], ['Transmission', and(c.trans, esc)], c.fuel === 'Electric' ? ['Range', and(c.range, v => `${v} miles (${M.dist(v)})`)] : ['Fuel economy', and(c.mpg, v => `${v} mpg combined${c.city && c.hwy ? `, ${c.city} city, ${c.hwy} highway` : ''} (${M.mpg(v)})`)], ['Length', `${U.len(c.len)} (${M.len(c.len)})`], ['Width without mirrors', `${U.len(c.wid)} (${M.len(c.wid)})`], ['Height', `${U.len(c.hgt)} (${M.len(c.hgt)})`], ['Wheelbase', and(c.wb, v => U.len(v))], ['Ground clearance', and(c.clear, v => U.len(v))], ['Legroom', `${and(c.legF, v => `${U.len(v)} front`)}, ${and(c.legR, v => `${U.len(v)} rear`)}`], ['Cargo', and(c.cargo, v => `${U.vol(v)} ${F.cargoKind(c)}${c.cargoMax ? `, ${U.vol(c.cargoMax)} at most` : ''}`)], ['Towing, up to', and(c.tow, v => U.lb(v))], ['Seats', c.seats], ['Basic warranty', and(c.warrantyBasic, esc)], ['Engine and transmission warranty', and(c.warrantyPower, esc)], ['Price in Canada', and(c.priceCA, v => `C${usd(v)}${c.priceCANote ? `<small>For: ${esc(c.priceCANote)}</small>` : ''}`)]];
  const intro = `${full} ${c.trim}: ${usd(c.price)} before delivery, ${c.range ? `${c.range} miles of range` : c.mpg ? `${c.mpg} mpg combined` : `${c.hp} hp`}, ${c.seats} seats. Real cost, size, garage fit, crash rating and recalls, with sources.`;
  out(`cars/${c.id}/`, page({
    path: `cars/${c.id}/`, title: `${full}: price, size, real cost and safety`, about: intro, share: picture('share', c.id), data: { '@context': 'https://schema.org', ...about(c) },
    body: `<header class="hero">${hero ? `<img src="../../${hero}" width="1600" height="800" alt="Generic 3D mockup of the ${esc(name(c))} at real size">` : ''}<div class="in"><h1>${esc(full)}</h1><p>${esc(`${c.trim}. ${usd(c.price)} before delivery, tax and options.`)}</p></div></header>
<div class="w"><div class="go"><a href="../../#${c.id}">See it in the showroom</a>${near[0] ? `<a href="../../#${c.id}--${near[0].id}">Compare with the ${esc(short(near[0]))}</a>` : ''}</div>
<dl class="big">${[['Power', c.hp + ' hp'], c.range ? ['Range', U.dist(c.range)] : c.mpg ? ['Fuel economy', U.mpg(c.mpg)] : null, ['Seats', c.seats], ['Length', U.len(c.len)], ['Crash rating', c.stars ? c.stars + ' of 5' : crash(c) ? `<span>${crash(c)[0].toUpperCase() + crash(c).slice(1)}</span>` : '<span>No overall score yet</span>'], ['Each month, loan and fuel', k.fuel == null ? usd(k.monthly) + '<span>before fuel</span>' : usd(k.monthly)]].filter(Boolean).map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>
${n ? `<section><h2>Against other ${kind}</h2><p class="soft">Compared with the average of the ${n} other ${kind} on this site.</p><div class="two">${[['Better than average', good], ['Worse than average', bad]].map(([t, l]) => `<div><h3>${t}</h3>${l.length ? `<ul class="plain">${l.map(g => `<li>${esc(g[0])} ${g[1]}</li>`).join('')}</ul>` : '<p class="soft">Nothing by a wide margin.</p>'}</div>`).join('')}</div></section>` : ''}
<section><h2>Will it fit in a garage?</h2><table><caption>Typical US garage sizes. <a href="../../?go=garage#${c.id}">Check your own garage in 3D</a>.</caption><tbody>${garageRows([c])}</tbody></table></section>
<section><h2>Safety record</h2><p>${c.stars ? `The US government gives it ${c.stars} of 5 stars overall.` : `The US government has no overall rating for this ${c.year} version yet.`}${c.iihs ? ` Insurance Institute for Highway Safety award: ${esc(c.iihs)}.` : ''}</p>${recalls(c)}</section>
${pm(c)}<section><h2>The loan on its own</h2><table><caption>With ${assume}. Not included here: sales tax, insurance, registration, dealer fees and repairs. <a href="../../?go=money#${c.id}">Use your own numbers</a>.</caption><tbody>${costRows([c])}</tbody></table></section>
<section><h2>All the facts</h2><table><tbody>${specs.map(([t, v]) => `<tr><th>${t}</th><td>${v}</td></tr>`).join('')}</tbody></table>${c.note ? `<p class="soft">${esc(c.note)}.</p>` : ''}</section>
<section><h2>Compare it</h2><ul class="links">${[...PAIRS.filter(p => p.includes(c)).map(p => [`../../${pairPath(p)}`, p.map(short).join(' vs. ')]), ...near.filter(o => !PAIRS.some(p => p.includes(c) && p.includes(o))).map(o => [`../../#${c.id}--${o.id}`, `${short(c)} vs. ${short(o)}`])].map(([u, t]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ul></section>
<section><h2>Where this comes from</h2><p>Checked ${esc(F.day(c.checked) || SITE.month)}. The picture is a generic 3D mockup: its size is real, its styling is not.</p><ul class="plain">${[['Specifications and price', c.src.map(src).join(', ')], ['Delivery charge', src(c.destSrc)], ['Price in Canada', src(c.priceCASrc)], ['Warranty', src(c.warrantySrc)], ['Crash rating and recalls', src('https://www.nhtsa.gov/ratings')], c.iihs && ['Insurance Institute award', src('https://www.iihs.org/ratings')]].filter(r => r && r[1]).map(([t, l]) => `<li>${t}: ${l}</li>`).join('')}</ul></section></div>`,
  }));
}

for (const p of PAIRS) {
  const [a, b] = p, title = p.map(name).join(' vs. '), g = F.gaps(p, CARS), ks = F.costs(p), path = pairPath(p), id = p.map(c => c.id).join('-vs-');
  const row = (t, get, f, best, sub) => { const v = p.map(get), lead = best && v.every(x => x != null) && f(v[0]) !== f(v[1]) ? Math[best](...v) : null; return v.every(x => x == null) ? '' : `<tr><th>${t}</th>${p.map((c, i) => `<td>${v[i] == null ? '<span class="soft">Not listed</span>' : v[i] === lead ? `<b>${esc(f(v[i]))}</b>` : esc(f(v[i]))}${sub && v[i] != null ? `<small>${esc(sub(c))}</small>` : ''}</td>`).join('')}</tr>`; };
  const why = i => g[i].good.length ? `<ul class="plain">${g[i].good.map(x => `<li>${x[2]} <span>(${esc(x[0])} ${x[1]})</span></li>`).join('')}</ul>` : '<p class="soft">Its listed figures don’t lead by much. Choose it for how it looks and drives.</p>';
  const gap = Math.abs(ks[0].total - ks[1].total), less = ks[0].total < ks[1].total ? a : b;
  out(path, page({
    path, title: `${title}: which should you choose?`, share: picture('share', id),
    about: `${title} compared: ${p.map((c, i) => `choose the ${short(c)} for ${g[i].good.length ? list(g[i].good.slice(0, 2).map(x => `${x[0]} ${x[1]}`)) : 'its looks and drive'}`).join('; ')}. Real cost, size, garage fit and safety, with sources.`,
    data: { '@context': 'https://schema.org', '@type': 'ItemList', name: title, itemListElement: p.map((c, i) => ({ '@type': 'ListItem', position: i + 1, item: about(c) })) },
    body: `<div class="duo">${p.map(c => { const h = picture('hero', c.id); return h ? `<img src="../../${h}" width="1600" height="800" alt="Generic 3D mockup of the ${esc(name(c))}">` : '<span></span>'; }).join('')}</div>
<div class="w"><section><h1>${esc(title)}</h1><p class="soft">${esc(p.map(c => `${c.year} ${short(c)} ${c.trim}`).join(' and '))}. The better figure is highlighted.</p><div class="go"><a href="../../#${p.map(c => c.id).join('--')}">Compare them in 3D</a></div></section>
<section><h2>Which one is for you?</h2><div class="two">${p.map((c, i) => `<div><h3>Choose the ${esc(short(c))} if…</h3>${why(i)}</div>`).join('')}</div>${gap >= 300 ? `<p>Over a ${F.BASE.months}-month loan, the ${esc(short(less))} costs about ${usd(gap)} less in ${list(['price', ks[0].dest != null && 'delivery', 'loan interest', ks[0].fuel != null && 'fuel'].filter(Boolean))}.${ks[0].fuel == null ? ' Fuel is left out because it isn’t listed for both.' : ''}</p>` : ''}</section>
<section><h2>Side by side</h2><table><thead><tr><td></td>${p.map(c => `<th scope="col">${esc(short(c))}</th>`).join('')}</tr></thead><tbody>${[row('Price before delivery', c => c.price, usd, 'min'), row('Fuel or charging per year', c => F.fuelCost(c), usd, 'min', c => c.kwh ? U.kwh(c.kwh) : U.mpg(c.mpg)), row('Electric range', c => c.range, U.dist, 'max'), row('Power', c => c.hp, v => v + ' hp', 'max', c => c.engine || ''), row('Seats', c => c.seats, String, 'max'), row('Rear legroom', c => c.legR, U.len, 'max'), row('Cargo', c => c.cargo, U.vol, F.cargoKind(a) === F.cargoKind(b) ? 'max' : null, F.cargoKind), row('Towing, up to', c => c.tow, U.lb, 'max'), row('Length', c => c.len, U.len), row('Width without mirrors', c => c.wid, U.len), row('Height', c => c.hgt, U.len), `<tr><th>Crash rating</th>${p.map(c => `<td>${c.stars ? c.stars + ' of 5 stars' : `No overall score yet${crash(c) ? `<small>${crash(c)}</small>` : ''}`}</td>`).join('')}</tr>`, row('Insurance Institute award', c => c.iihs, String), row('Basic warranty', c => c.warrantyBasic, String), row('Price in Canada', c => c.priceCA, v => 'C' + usd(v), null, c => c.priceCANote || ''), row('Cost per mile, estimated', c => F.perMile(c)?.cents, v => F.cents(v / 100), 'min', c => { const k = F.perMile(c); return `${usd(k.all)} over ${k.years} years`; })].join('')}</tbody></table></section>
<section><h2>The loan on its own</h2><table><caption>With ${assume}. Not included here: sales tax, insurance, registration, dealer fees and repairs. <a href="../../?go=money#${p.map(c => c.id).join('--')}">Use your own numbers</a>.</caption><thead><tr><td></td>${p.map(c => `<th scope="col">${esc(short(c))}</th>`).join('')}</tr></thead><tbody>${costRows(p)}</tbody></table></section>
<section><h2>Which fits your garage?</h2><table><caption>Typical US garage sizes. <a href="../../?go=garage#${p.map(c => c.id).join('--')}">Check your own garage in 3D</a>.</caption><thead><tr><td></td>${p.map(c => `<th scope="col">${esc(short(c))}</th>`).join('')}</tr></thead><tbody>${garageRows(p)}</tbody></table></section>
<section><h2>Recalls</h2><div class="two">${p.map(c => `<div><h3>${esc(short(c))}</h3><p>${esc(F.recallLine(c, RECALLS))}.</p></div>`).join('')}</div><p class="soft">More recalls doesn’t mean a less safe car. <a href="https://www.nhtsa.gov/recalls">Check one car by its VIN</a>.</p></section>
<section><h2>More about each</h2><ul class="links">${p.map(c => `<li><a href="../../cars/${c.id}/">${esc(name(c))} facts and sources</a></li>`).join('')}${PAIRS.filter(o => o !== p && o.some(c => p.includes(c))).slice(0, 5).map(o => `<li><a href="../../${pairPath(o)}">${esc(o.map(short).join(' vs. '))}</a></li>`).join('')}</ul></section></div>`,
  }));
}

// The home page comes from pages/home.html, with every car and pair in plain links; the site map does the same once the address is known.
const line = `${SITE.name}: explore your next car, part by part`, sum = 'Look inside new cars in a 3D showroom. Tap any part for its facts, find the cars that fit your needs and compare them side by side, with a source behind every number.';
// Every car by name. The page sorts them another way when asked.
const every = `<ol class="ranked short" id="ranked">${[...CARS].sort((a, b) => name(a).localeCompare(name(b))).map(c => `<li><a href="cars/${c.id}/"><span>${esc(name(c))}</span><b>${usd(c.price)}</b></a></li>`).join('')}</ol><button type="button" class="play" id="allCars">Show all ${CARS.length} cars</button>
<h3>Popular matchups</h3><ul class="cars pairs">${PAIRS.map(p => `<li><a href="${pairPath(p)}">${esc(p.map(short).join(' vs. '))}</a></li>`).join('')}</ul>`;
writeFileSync(new URL('index.html', top), `<!DOCTYPE html>
<html lang="en" data-site="${esc(SITE.name)}"><head><meta charset="utf-8">
<title>${esc(line)}</title>
<meta name="claude:search" content="A virtual car showroom and research tool. Tap any part of a new car to see its facts, walk around it in 3D, say what your next car should be good at and see which ones fit, compare two side by side at true size, read crash ratings and recalls, park it in your own garage and add up what it costs to own. Every number opens its source. Also a car comparison, car finder and loan calculator.">
<meta name="description" content="${sum}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#111111">
${url ? `<link rel="canonical" href="${esc(url)}/">\n<meta property="og:url" content="${esc(url)}/">\n` : ''}<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(SITE.name)}"><meta property="og:title" content="${esc(line)}"><meta property="og:description" content="${sum}">
${FONT}
<link rel="stylesheet" href="css/site.css"><link rel="stylesheet" href="css/brand.css"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="icons/icon-180.png">
</head><body class="over">
${head('', true)}
<main>
${readFileSync(new URL('pages/home.html', top), 'utf8').replaceAll('GoodMile', esc(SITE.name)).replace('{{first}}', () => { const c = CARS.find(c => c.id === 'toyota-rav4'); return esc(`${c.year} ${name(c)}`); }).replace('{{every}}', () => every).replace('{{sorts}}', [['name', 'Name'], ['price', 'Lowest price'], ['fuel', 'Least gas'], ['leg', 'Most rear legroom'], ['cargo', 'Biggest trunk'], ['hp', 'Most power'], ['clear', 'Most ground clearance'], ['mile', 'Lowest cost to own']].map(([v, t]) => `<option value="${v}">${t}</option>`).join('')).trim().replace(/(<dialog[^]*)$/, '</main>\n' + foot('') + '\n$1')}
${['vendor/three.min', 'vendor/Reflector', 'vendor/GLTFLoader', 'js/facts', 'js/body', 'js/showroom', 'js/garage', 'js/card', 'js/panels', 'js/duel', 'js/explore', 'js/relief', 'js/trip', 'js/app'].map(f => `<script src="${f}.js"></script>`).join('')}
</body></html>
`);
const app = new URL('manifest.webmanifest', top); writeFileSync(app, JSON.stringify({ ...JSON.parse(readFileSync(app, 'utf8')), name: SITE.name, short_name: SITE.name }, null, 2) + '\n');
const paths = ['', ...CARS.map(c => `cars/${c.id}/`), ...PAIRS.map(pairPath)];
if (url) writeFileSync(new URL('sitemap.xml', top), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `<url><loc>${esc(`${url}/${p}`)}</loc></url>`).join('\n')}\n</urlset>\n`); else rmSync(new URL('sitemap.xml', top), { force: true });
writeFileSync(new URL('robots.txt', top), `User-agent: *\nAllow: /\n${url ? `Sitemap: ${url}/sitemap.xml\n` : ''}`);
console.log(`${CARS.length} car pages, ${PAIRS.length} comparison pages${url ? ', site map' : '. Add the web address to data/site.json for the site map and link pictures'}`);
