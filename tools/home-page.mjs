// The home page has one job: to get someone to a car in one tap, by search, brand or body type. Below that stands one monthly cost as an example. Everything else has a page of its own.
// js/home.js makes the search field work. A question goes to js/answer.js, which comes only when someone turns to the field. The look is css/home.css.

// The twelve brands that stand on the page, best known first. The others open under "All brands".
const FIRST = ['Toyota', 'Ford', 'Chevrolet', 'Honda', 'Hyundai', 'Nissan', 'Kia', 'Subaru', 'Jeep', 'Tesla', 'Ram', 'GMC'];
// The six body types: what they are called, where they lead, the car that stands for each, and what else people call them.
const TYPES = [['SUVs', 'suvs', 'subaru-forester', ['suv', 'crossover', 'crossovers']], ['Trucks', 'trucks', 'toyota-tacoma', ['truck', 'pickup', 'pickups', 'pickup truck', 'pickup trucks']], ['Sedans', 'sedans', 'honda-accord', ['sedan']], ['Three rows', 'three-rows', 'kia-telluride', ['three row', '3 rows', '3 row', 'three row suv', 'three row suvs', '3 row suv', '3 row suvs']], ['Electric', 'electric', 'hyundai-ioniq-5', ['ev', 'evs', 'electric car', 'electric cars']], ['Hybrids', 'hybrids', 'toyota-camry', ['hybrid', 'hybrid car', 'hybrid cars']]];
// Questions that show what the field can do.
export const ASKS = ['SUV under $30,000 with a big trunk', 'What is a CVT?', 'Is the Camry safe?', 'RAV4 or CR-V', 'Which cars have real knobs?', 'Will a stroller fit in the Corolla?'];
// How high each logo stands, in letters, so that wide and tall ones look equally big.
export const TALL = { Toyota: 1.09, Ford: .81, Chevrolet: .76, Honda: 1.16, Hyundai: .95, Nissan: 1.16, Kia: .64, GMC: .59, Subaru: 1.01, Jeep: .84, Tesla: 1.16, Mazda: 1.16, Ram: 1.16, Volkswagen: 1.16, Lexus: 1.13, BMW: 1.16, Buick: 1.16, 'Mercedes-Benz': 1.16, Chrysler: .49, Acura: 1.16, Cadillac: .83, Dodge: .44, Volvo: 1.16, Audi: .78, Lincoln: 1.16, Mitsubishi: 1.16, Genesis: .61, Infiniti: .9, Porsche: 1.16 };
export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export function homePage(kit) {
  const { F, CARS, SALES, SITE, BRANDS, LOGOS, stands, esc, usd, name, still, credit, page, some, loan, icons } = kit, byId = id => CARS.find(c => c.id === id);
  // Where a car stands in its picture: its nose, tail, roof and wheels. With these it is placed by what one sees of it, not by the empty edge of the picture (.body in css/home.css).
  const spot = c => { const [n, t] = stands.cars[c.id], [r, z] = stands.tall[c.id]; return `--nose:${n};--tail:${t};--roof:${r};--road:${z};--ar:${((t - n) / (z - r) / (630 / 1100)).toFixed(3)}`; };
  const hero = byId('honda-cr-v'), mark = b => LOGOS ? `<i><img src="pictures/brands/${slug(b)}.svg" alt="" loading="lazy" style="height:${TALL[b] || 1}em"></i><span>${esc(b)}</span>` : `<b>${esc(b)}</b>`;
  // One month with one car: the loan, the insurance, the gas and the upkeep. The figures are those of its own page, for its cheapest version and our usual numbers.
  const c = byId('ford-explorer'), a = F.BASE, parts = [['Loan payment', F.cost(c).pay], ['Insurance', c.own.insurance / 12], ['Gas', F.fuelCost(c) / 12], ['Upkeep', a.miles * c.own.upkeep / 1200]].map(([t, n]) => [t, Math.round(n)]), sum = parts.reduce((s, p) => s + p[1], 0);
  const body = `<section class="hm" id="top"><div class="hm-say"><h1>Buying a car?<br>Ask us first.</h1>
<form class="hm-ask" id="askf" role="search"><input id="q" type="text" role="combobox" aria-expanded="false" aria-controls="hits" aria-autocomplete="list" aria-label="A car, a brand or a type, or a question about them" placeholder="A car, a brand, a type" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="120"><button type="button" class="hm-no" id="clear" aria-label="Clear" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button><button class="btn main">Search</button><ul id="hits" role="listbox" aria-label="Suggestions" hidden></ul></form>
<p class="hm-hint">Not sure yet? <a href="help/">Help me choose</a></p></div>
<i class="body" style="${spot(hero)}">${still(hero, '', '(max-width:719px) and (orientation:portrait) 146vw, 80vw')}</i><small class="hm-by">${credit(hero)}</small></section>
<div id="answer" hidden></div>
<div id="home"><section class="hm-sec" id="brands"><div class="hm-top"><h2>Pick a brand</h2><a class="btn" id="all" href="cars/">All brands</a></div>
<ul class="hm-brands">${FIRST.map(b => `<li><a href="cars/#${slug(b)}">${mark(b)}</a></li>`).join('')}</ul><ul class="hm-brands" id="rest" hidden></ul></section>
<section class="hm-sec" id="types"><h2>Pick a body type</h2>
<ul class="hm-types">${TYPES.map(([t, to, id]) => `<li><a href="cars/#${to}"><b>${t}</b><i style="${spot(byId(id))}">${still(byId(id), '', '(max-width:719px) 62vw, (max-width:1680px) 37vw, 600px', true)}</i></a></li>`).join('')}</ul><p class="note">${some.replace('{{root}}', '')} <span class="hm-top-by">At the top: ${credit(hero)}.</span></p></section>
<section class="hm-cost night" id="monthly"><div><h2>What will it really cost each month?</h2><p>The payment is only part of it. See the whole number before you go to a dealer.</p><a class="btn main" href="cars/${c.id}/#cost">See my monthly cost</a></div>
<div><p class="hm-of">${esc(name(c))} ${esc(c.trim.replace(/ (RWD|FWD|AWD|4WD|2WD)$/, ''))}, example</p><p class="hm-sum"><strong>${usd(sum)}</strong> a month</p><div class="hm-bar" aria-hidden="true">${parts.map(p => `<i style="flex:${p[1]}"></i>`).join('')}</div><dl>${parts.map(([t, n]) => `<div><dt>${t}</dt><dd>${usd(n)}</dd></div>`).join('')}</dl><p class="hm-fine">An estimate for the US: ${loan}, ${F.far(a.miles)} a year. Delivery is in it. Sales tax and registration are not. <a href="numbers/">Where our numbers come from</a></p></div></section></div>`;
  const data = { cars: [...CARS].sort((x, y) => SALES.cars[y.id] - SALES.cars[x.id]).map(c => [c.id, c.make, c.model, usd(c.price)]), brands: BRANDS.map(b => [b.name, (b.cars || []).length, TALL[b.name] || 1]), types: TYPES.map(([t, to, , also]) => [t, to, also]), first: FIRST, asks: ASKS, logos: LOGOS };
  return page({ path: '', title: `${SITE.name}: compare new cars and see what each one really costs`, about: `Buying a car? Ask us first. Compare ${CARS.length} new cars by price, size, gas mileage and what they cost to own, with a source behind every number.`, styles: ['look', 'home'],
    more: `${icons('')}<meta name="claude:search" content="The home page of a car research site: one headline, a search field that takes a car, a brand, a body type or a plain question such as an SUV under 30,000 dollars with a big trunk, twelve car brands, six body types with photographs, and one example of what a car costs each month. Minimal, white and light grey, large photos. Also a car comparison and car finder.">`, body,
    scripts: `<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script><script src="js/home.js"></script>` });
}
