// The showroom page: choosing cars, the numbers, garage check, sharing and saved settings.
{
  const F = Facts, { usd, name, short, DRIVE } = F, $ = id => document.getElementById(id), KEY = 'car-showroom-v2';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const PAINTS = [['White', '#e6e9e9'], ['Silver', '#b6bbbe'], ['Graphite', '#5c6165'], ['Black', '#0c0e11'], ['Deep red', '#8f1218'], ['Navy blue', '#163a70'], ['Forest green', '#1d5240'], ['Bronze', '#8a6b4a'], ['Light blue', '#3f74a6']];
  // The color each car wears in its picture on the front page. The showroom opens with the same one.
  const WORN = Object.fromEntries(['chevrolet-equinox hyundai-ioniq-5 jeep-grand-cherokee kia-sportage toyota-camry', 'ford-explorer ford-maverick honda-cr-v subaru-outback tesla-model-3 toyota-tundra', 'chevrolet-trax jeep-wrangler nissan-rogue toyota-tacoma', 'gmc-sierra-1500 honda-hr-v ram-1500', 'honda-civic mazda-cx-5 nissan-sentra toyota-grand-highlander', 'chevrolet-traverse ford-f-150 hyundai-tucson toyota-corolla', 'honda-accord kia-telluride subaru-forester', 'chevrolet-silverado-1500 hyundai-elantra subaru-crosstrek', 'tesla-model-y'].flatMap((l, i) => l.split(' ').map(id => [id, i])));
  const FIELDS = ['miles', 'gas', 'power', 'down', 'apr', 'months', 'tax', 'insurance'], TOOLS = ['measure', 'overlay'], VIEWS = { front: [.72, .085], side: [0, .05], back: [-.72, .085] };
  // A car's picture, in the size the screen needs.
  const still = (c, sizes) => `<img src="pictures/cars/${c.id}.webp"${MEDIA[c.id]?.big ? ` srcset="pictures/cars/${c.id}.webp 1100w, pictures/cars/big/${c.id}.webp 2200w" sizes="${sizes}"` : ''} width="1100" height="630" alt="${esc(name(c))}">`;
  let CARS = [], MEDIA = {}, RECALLS = null, OWN = null, PAIRS = [], hall = null, bay = null, stand = null, reel = null, which = null, gets = null, tags = [], photo = null, dim = false;
  let st = { cars: [], slot: 0, paint: {}, chose: {}, version: {}, seat: {}, on: {}, f: {}, rival: '', topic: '', want: [], years: 5, metric: false, garage: { ...F.GARAGES[1][1] }, both: false };

  // Deep files hold every version, color and spec of a car. The version on display takes the car's place in CARS, so every sum follows it.
  const DEEP = {}; let deepIds = [], ex = null, back = 0;
  const load = id => DEEP[id] ??= deepIds.includes(id) ? get(`data/deep/${id}.json`).then(d => { DEEP[id] = d; version(id, st.version[id]); }, () => { DEEP[id] = null; }) : null;
  const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.json(); };
  const deep = id => DEEP[id]?.trims ? DEEP[id] : null;
  function version(id, v) {
    const i = CARS.findIndex(c => c.id === id), d = deep(id); if (i < 0 || !d) return; const old = CARS[i], base = old.base || old, t = Versions.sale(d).find(t => t.id === v) || Versions.match(d, base) || Versions.like(d, base); if (!t) return;
    const was = paintsOf(old)[st.paint[id]]?.[0]; CARS[i] = Explore.variant(base, d, t.id); st.version[id] = t.id; const l = paintsOf(CARS[i]), k = l.findIndex(p => p[0] === was || p[0].startsWith(was + ' with')); if (st.paint[id] != null) st.paint[id] = k >= 0 ? k : Math.min(st.paint[id], l.length - 1); if (st.seat[id] >= seatsOf(CARS[i]).length) st.seat[id] = 0;
  }
  // Real paint names where the car's file has them, otherwise our own six.
  // The car from straight above: the private photo version when there is one, or our own drawing of it in the paint on show (js/coat.js). `at` says where its seats, wheel and axles are; `open` is the same car without its roof, and `black` the one with a black roof.
  // Sizes in meters: length and width of the picture, then of the shadow.
  const top = (c, sizes) => {
    const m = MEDIA[c.id]?.top, own = m || sizes?.[c.id], [l, w] = own?.size || [4.86, 2.38], p = paintsOf(c)[st.paint[c.id] || 0] || PAINTS[1], pic = m ? { src: m.paints[p[0]] || Object.values(m.paints)[0], open: m.open, black: m.paints[p[0].replace(/ with black roof$/, '') + ' with black roof'] || null } : mixed(c, own, p);
    return { ...pic, open: pic.open?.src ? pic.open : pic.open && { src: pic.open, box: [0, 0, l, w] }, at: own?.at, shadow: 'pictures/top/shadow.webp', size: [l, w, l + 1.2, w + 1.2], len: c.len * .0254, wid: c.wid * .0254, truck: c.type === 'Truck', metric: st.metric, hex: p[1], wet: !!deep(c.id)?.features?.some(f => /washer/.test(f.name)) };
  };
  // What the drawing takes: the car itself and, where a second roof color is sold, the car with that roof.
  const mixes = (c, own, p = paintsOf(c)[st.paint[c.id] || 0] || PAINTS[1]) => { const two = own.lid && [p[3] || '#0b0b0d', ...own.lid]; return [[c.id, p[1], p[3] && two], two && [c.id, p[1], two]]; };
  const mix = (c, own) => Promise.all(mixes(c, own).map(a => a && Coat.of(...a))); let mixing = '';
  // Until a new paint is ready the last one stays, or the plain picture in the paint the car opens in.
  function mixed(c, own, p) {
    if (!own?.open) return { src: `pictures/top/${c.id}.webp` }; const [one, two] = mixes(c, own, p), got = Coat.now(...one), roof = two && Coat.now(...two), key = one.join() + two;
    if ((!got || two && !roof) && mixing !== key) { mixing = key; mix(c, own).then(() => { if (mixing === key) { mixing = ''; gets.draw(); } }, () => {}); }
    return { ...(got || Coat.last(c.id) || { src: `pictures/top/${c.id}.webp` }), black: roof?.src };
  }
  const paintsOf = c => { const l = c.version && deep(c.id)?.colors?.filter(p => p.country !== 'CA' && p.trims.includes(c.version)); return l?.length ? l.map(p => [p.name, p.hex, p.adds, p.roof]) : PAINTS; };
  const seatsOf = c => (c.version && deep(c.id)?.interiors?.filter(s => s.country !== 'CA' && s.trims.includes(c.version))) || [];

  const byId = id => CARS.find(c => c.id === id);
  const num = id => Math.max(0, parseFloat($(id).value) || 0);
  let U = F.units(false);
  const miles = () => st.metric ? num('miles') / 1.609 : num('miles'), gallon = () => st.metric ? num('gas') * 3.785 : num('gas');
  const money = () => ({ miles: miles(), gas: gallon(), power: num('power'), down: num('down'), apr: num('apr'), months: Math.max(1, num('months')), tax: $('tax').value.trim() === '' ? null : num('tax'), insurance: $('insurance').value.trim() === '' ? null : num('insurance') });
  const cost = c => { const i = st.cars.indexOf(c.id); return i < 0 ? F.cost(c, money()) : F.costs(st.cars.map(byId), money())[i]; }, fuelCost = c => F.fuelCost(c, money());
  const clean = l => [...new Set(l)].filter(byId).slice(0, 3);
  // The cars in an address. `honda-cr-v.us-sport-fwd` also names a version. Side by side, a car without one is the usual one, not the one this device saw last.
  const named = h => clean(h.split('--').map((t, i, l) => { const [id, v] = t.split('.'); if (byId(id) && (v || l.length > 1 && (!deep(id) || other(id)))) st.version[id] = v || ''; return id; }));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function save() { st.f = { ...Object.fromEntries(FIELDS.map(k => [k, $(k).value])), metric: st.metric }; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} }
  // The version a car is shown as, where it isn't the usual one of its model.
  const other = id => { const c = byId(id), d = deep(id), t = d && c.base && (Versions.match(d, c.base) || Versions.like(d, c.base)); return t && t.id !== c.version ? c.version : ''; }, spelled = ids => ids.map(id => id + (other(id) && `.${other(id)}`)).join('--');
  // The address names the cars on display, so a copied link opens the same view.
  function setHash() { const h = '#' + (st.cars.length > 1 ? spelled(st.cars) : st.cars[0]) + (ex?.part ? '/' + ex.part : ''); if (location.hash !== h) location.replace(h); }
  // The maker's own color that comes closest to the one in the picture.
  const parts = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), apart = (a, b) => { const [p, q] = [parts(a), parts(b)], m = (p[0] + q[0]) / 512; return (2 + m) * (p[0] - q[0]) ** 2 + 4 * (p[1] - q[1]) ** 2 + (3 - m) * (p[2] - q[2]) ** 2; };
  const nearest = (l, id) => { const to = MEDIA[id]?.hex || PAINTS[WORN[id] ?? 1][1]; return l.reduce((b, p, i) => apart(p[1], to) < apart(l[b][1], to) ? i : b, 0); };
  // Next to each other cars get different colors, unless you chose them yourself.
  function dress() {
    const worn = id => paintsOf(byId(id))[st.paint[id]], red = p => /red|ruby/i.test(p?.[0]), same = (a, b) => red(a) && red(b) || a?.[1] === b?.[1];
    st.cars.forEach((id, i) => {
      const l = paintsOf(byId(id)), others = st.cars.slice(0, i), clash = () => others.some(o => same(worn(o), worn(id))); if (st.paint[id] < l.length && (st.chose[id] || !clash())) return;
      const order = [MEDIA[id]?.paint ? Math.max(0, l.findIndex(p => p[0] === MEDIA[id].paint)) : nearest(l, id), ...(l === PAINTS ? [1, 4, 5, 0, 2, 6, 7, 8, 3] : l.keys())]; st.paint[id] = order.find(k => { st.paint[id] = k; return !clash(); }) ?? order[0];
    });
  }

  function slots() {
    const many = st.cars.length > 1; for (const k of TOOLS) $(k).setAttribute('aria-pressed', !!st.on[k]);
    $('hall').classList.toggle('many', many); $('hall').classList.toggle('over', many && !!st.on.overlay); for (const k of ['views', ...TOOLS]) $(k).hidden = !many; $('add').hidden = !many || st.cars.length > 2; for (const k of ['size', 'parts']) $(k).hidden = many; $(many ? 'foot' : 'hall').append($('tools')); // Side by side the tools stand under the cars, otherwise above the car
  }

  // Figures count up when the car changes.
  let counting = 0;
  function count(root) {
    cancelAnimationFrame(counting); if (calm.matches) return;
    const els = [...root.querySelectorAll('[data-n]')].map(e => [e, +e.dataset.n, e.dataset.pre || '']), t0 = performance.now();
    const step = t => { const k = Math.min(1, Math.max(0, t - t0) / 900), e = 1 - (1 - k) ** 3; for (const [el, n, pre] of els) el.textContent = pre + (k === 1 ? n : Math.round(n * e)).toLocaleString('en-US'); if (k < 1) counting = requestAnimationFrame(step); };
    counting = requestAnimationFrame(step);
  }
  // What it costs to own: everything paid over the years you keep it, minus what it is still worth, split into its parts.
  const perMile = c => F.perMile(c, money(), st.years), whole = n => Math.round(n).toLocaleString('en-US'), up = t => t[0].toUpperCase() + t.slice(1);
  function own() {
    const cs = st.cars.map(byId), ks = cs.map(perMile), many = cs.length > 1, known = ks.filter(Boolean), most = Math.max(...known.flatMap(k => k.parts.map(p => p[2]))), rough = p => F.GUESSED.includes(p) && !(p === 'insurance' && money().insurance != null), was = [...document.querySelectorAll('#split .bar i')].map(b => b.style.transform);
    const dist = st.metric ? Math.round(miles() * 1.609) : miles(), span = st.metric ? 'kilometers' : 'miles'; for (const y of F.KEEP) $('y' + y).setAttribute('aria-pressed', st.years === y);
    const story = (c, k) => k ? `<p class="sum">${usd(k.all)}</p><p>to own it for ${st.years} years and ${whole(dist * st.years)} ${span}, after selling it for about ${usd(k.worth)}. That is about ${st.metric ? F.cents(k.all / k.driven / 1.609) + ' a kilometer' : k.text + ' a mile'}.</p>` : `<p class="sum">${usd(c.price)}</p><p>before delivery. We can’t work out the cost of owning it yet, because ${c.dest == null ? 'its delivery charge' : 'its fuel use'} isn’t listed.</p>`;
    const bar = (c, i, p) => { const at = ks[i].parts.find(x => x[0] === p); return `${many ? `<small>${esc(short(c))}</small>` : ''}<div class="bar${rough(p) ? ' rough' : ''}"><i style="transform:scaleX(${(at[2] / most).toFixed(4)})"></i></div>${proof(`o-${p}-${i}`, `data-own="${p}" data-car="${c.id}"`, usd(at[2]), up(at[1]) + (many ? `, ${name(c)}` : ''))}`; };
    const parts = known[0]?.parts.map(([p]) => [p, [...new Set(known.map(k => k.parts.find(x => x[0] === p)?.[1]).filter(Boolean))].join(' or ')]) || [];
    // The largest part stands first. That order stays while you type, and is made again for another car.
    const who = cs.map(c => c.id + (c.version || '')).join(); if (own.who !== who) { own.who = who; own.size = Object.fromEntries(parts.map(([p]) => [p, Math.max(...known.map(k => k.parts.find(x => x[0] === p)?.[2] || 0))])); }
    parts.sort((a, b) => (own.size[b[0]] || 0) - (own.size[a[0]] || 0));
    $('own').innerHTML = cs.map((c, i) => `<div><h3>${esc(name(c))}</h3><p>${esc(`${c.year} ${c.trim}`)}</p>${story(c, ks[i])}</div>`).join('');
    $('split').className = many ? 'split many' : 'split'; $('split').innerHTML = known.length ? `<h3>Where the money goes</h3><ul>${parts.map(([p, t]) => `<li><span>${up(t)}</span>${many ? '<div class="each">' : ''}${cs.map((c, i) => ks[i] ? bar(c, i, p) : '').join('')}${many ? '</div>' : ''}</li>`).join('')}</ul>
      <p>Striped bars are estimates. Tap an amount to see how we got it. Not counted: ${known[0].tax == null ? 'sales tax, ' : ''}registration, parking and dealer fees.</p>` : '';
    // The numbers behind the total in one line, and the total again under the fields, because on a phone it is out of sight while you type.
    const m = money(), fuels = [cs.some(c => c.fuel !== 'Electric') && `gas at $${num('gas').toFixed(2)} a ${st.metric ? 'liter' : 'gallon'}`, cs.some(c => c.kwh) && `power at ${m.power}¢ a kWh`].filter(Boolean);
    $('costNote').textContent = F.whole(`${whole(dist)} ${span} a year, ${fuels.join(', ')}, ${usd(m.down)} down, ${m.months} months at ${m.apr}%.`);
    $('makes').innerHTML = known.length ? `Over ${st.years} years that makes ${Versions.and(cs.map((c, i) => ks[i] && `<b>${usd(ks[i].all)}</b>${many ? ` for the ${esc(short(c))}` : ''}`).filter(Boolean))}.` : '';
    glide('#split .bar i', was);
  }
  // Bars drawn again start from where they were, so a change shows as movement.
  function glide(where, was) {
    const bars = [...document.querySelectorAll(where)]; if (was.length !== bars.length || calm.matches) return;
    const to = bars.map(b => b.style.transform); bars.forEach((b, i) => { if (was[i] !== to[i]) { b.style.transition = 'none'; b.style.transform = was[i]; } }); document.body.offsetWidth; bars.forEach((b, i) => { b.style.transition = ''; b.style.transform = to[i]; });
  }
  // On a small phone a long name needs more room than the strip has: the note about turning, and the car, move up by as much.
  function room() {
    const s = $('hall').querySelector('.strip'), more = SLIM.matches && st.cars.length === 1 ? Math.max(0, Math.round(s.getBoundingClientRect().top - $('hi').getBoundingClientRect().top + 8)) : 0;
    $('hall').style.setProperty('--more', more + 'px'); hall?.set({ up: .07 + more / $('hall').clientHeight * .45 });
  }
  const SLIM = matchMedia('(max-width:760px)'); addEventListener('resize', () => room()); document.fonts?.ready.then(() => { if (st.cars.length) room(); });
  // The first screen is the car itself.
  function hello() {
    const cs = st.cars.map(byId), c = cs[0], solo = cs.length === 1, title = solo ? name(c) : cs.map(c => short(c) + (c.fuel === 'Hybrid' && c.base?.fuel === 'Gas' ? ' Hybrid' : '')).join(', ').replace(/, ([^,]*)$/, ' and $1');
    $('hi').innerHTML = solo ? `<button type="button" data-open="show" aria-haspopup="dialog" aria-label="${esc(title)}. Choose another car">${esc(title)}</button>` : esc(title); $('hi').style.setProperty('--long', title.length); $('onShow').innerHTML = solo ? `${title === short(c) ? '' : `<span>${esc(title.slice(0, -short(c).length)).trim()}&nbsp;</span>`}${esc(short(c))}` : 'The cars'; $('onShow').dataset.name = solo ? title.length > 15 ? short(c) : title : 'The cars';
    $('lead').innerHTML = !solo ? 'Shown at their real size.' : `<span class="yr"${c.trim.length > 21 ? ' data-long' : ''}>${c.year} </span>${deep(c.id) ? `<button type="button" class="ver" data-go="which" aria-label="${esc(c.trim)}, one of ${Versions.sale(deep(c.id)).length} trims. See them all">${esc(c.trim)}</button> ` : esc(c.trim) + ', '}<b>${usd(c.price)}</b> before delivery`; $('hint').textContent = !solo ? '' : !hall ? 'This device can’t show the car in 3D. Every fact and comparison still works.' : 'Drag to turn it';
    $('versusHim').innerHTML = `Compare<span> with ${short(pair()[1]).length > 12 ? '<i>the </i>' : 'the '}${esc(short(pair()[1]))}</span>`; $('keepIt').innerHTML = Shortlist.button(c.id, name(c)); Shortlist.paint($('keepIt')); if (solo) $('swatches').innerHTML = paintChips(); room();
    // Who made the pictures, in one line at the end of the page.
    const by = [...new Set([...new Set([...st.cars, ...pair().map(o => o.id)])].flatMap(id => [MEDIA[id]?.credit, ...Object.values(MEDIA[id]?.parts || {}).map(p => p.credit)]).filter(Boolean))]; $('credits').textContent = by.length ? F.whole(`Pictures: ${by.join('. ')}.`) : ''; $('credits').hidden = !by.length;
  }
  const paintChips = () => { const c = byId(st.cars[0]); return '<div>' + paintsOf(c).map((p, i) => `<button type="button" data-paint="${i}" aria-pressed="${st.paint[c.id] === i}" style="--c:${esc(p[1])}" title="${esc(p[0])}" aria-label="${esc(p[0])}"></button>`).join('') + `</div><span>${esc(paintsOf(c)[st.paint[c.id]][0])}${paintsOf(c)[st.paint[c.id]][2] ? `, adds ${usd(paintsOf(c)[st.paint[c.id]][2])}` : paintsOf(c)[st.paint[c.id]][2] === null ? ', price not confirmed' : ''}</span>`; };
  // Two or three cars: each has its name, price and key numbers under it.
  function card(fresh) {
    const cs = st.cars.map(byId); if (cs.length < 2) { $('card').textContent = ''; return; } const dist = c => c.range ? st.metric ? [Math.round(c.range * 1.609), 'km range'] : [c.range, 'mile range'] : c.mpg ? st.metric ? [+(235.215 / c.mpg).toFixed(1), 'L/100 km'] : [c.mpg, 'mpg'] : null;
    // The better figure stands out, only where every car has one of the same kind and they differ.
    const lead = (all, low) => all.every(k => k && k[1] === all[0][1]) && new Set(all.map(k => k[0])).size > 1 ? Math[low ? 'min' : 'max'](...all.map(k => k[0])) : null, sets = [cs.map(c => [c.hp, 'hp']), cs.map(dist), cs.map(c => [c.seats, 'seats'])], tops = sets.map(s => lead(s, s[0]?.[1] === 'L/100 km')), cheap = lead(cs.map(c => [c.price, '']), true), best = on => on ? ' class="win"' : '';
    $('card').innerHTML = cs.map((c, i) => `<div class="entry"><h2><button type="button" data-solo="${i}" aria-label="Look closer at the ${esc(name(c))}">${esc(name(c))}<i aria-hidden="true"></i></button></h2><p class="price"><span data-n="${c.price}" data-pre="$"${best(c.price === cheap)}>${usd(c.price)}</span></p><p class="trim">${esc(`${c.year} ${c.trim}, ${c.fuel.toLowerCase()}`)}</p><button type="button" class="drop" data-off="${i}" aria-label="Remove the ${esc(name(c))}">Remove</button><div class="keys">${sets.map((s, k) => s[i] && `<div><b data-n="${s[i][0]}"${best(s[i][0] === tops[k])}>${s[i][0].toLocaleString('en-US')}</b><span>${s[i][1]}</span></div>`).filter(Boolean).join('')}</div></div>`).join('');
    if (fresh) count($('card'));
  }

  // One line of the comparison. `field` finds the source; `calc` explains a sum.
  const ROWS = [
    { t: 'Price before delivery', get: c => c.price, f: usd, best: 'low', field: 'price' },
    { t: 'Gas mileage', get: c => c.mpg, f: n => U.mpg(n), best: 'high', show: c => c.mpg, none: c => c.fuel === 'Electric' ? 'Uses no gas' : 'Not listed', field: 'mpg' },
    { t: 'Fuel or charging per year', get: fuelCost, f: usd, best: 'low', sub: c => c.kwh ? U.kwh(c.kwh) : U.mpg(c.mpg) + ' combined', field: 'mpg', calc: c => c.kwh ? `${Math.round(miles()).toLocaleString('en-US')} miles a year at ${c.kwh} kWh per 100 miles and ${num('power')}¢ per kWh.` : `${Math.round(miles()).toLocaleString('en-US')} miles a year at ${c.mpg} mpg and ${'$' + gallon().toFixed(2)} a gallon.` },
    { t: 'Electric range', get: c => c.range, f: n => U.dist(n), best: 'high', show: c => c.fuel === 'Electric', none: c => c.fuel === 'Electric' ? 'Not listed' : 'Uses gas', field: 'range' },
    { t: 'Horsepower', get: c => c.hp, f: n => n + ' hp', best: 'high', sub: c => [c.engine, DRIVE[c.drive]].filter(Boolean).join(', '), field: 'hp' },
    { t: 'Seats', get: c => c.seats, f: String, best: 'high', field: 'seats' },
    { t: 'Rear legroom', get: c => c.legR, f: n => U.len(n), best: 'high', field: 'legR' },
    { t: 'Cargo with seats up', get: c => c.cargo, f: n => U.vol(n), best: 'high', sub: F.cargoKind, field: 'cargo', show: c => c.cargo, none: c => c.type === 'Truck' ? 'Open bed, volume not listed' : 'Not listed' },
    { t: 'Towing, up to', get: c => c.tow, f: n => U.lb(n), best: 'high', field: 'tow' },
    { t: 'Ground clearance', get: c => c.clearance ?? c.clear, f: n => U.len(n), best: 'high', field: 'clear' },
    { t: 'Length', get: c => c.len, f: n => U.len(n), sub: c => `${U.len(c.wid)} wide, ${U.len(c.hgt)} tall`, field: 'len' },
    { t: 'Basic warranty', get: c => c.warrantyBasic, f: String, show: c => c.warrantyBasic, field: 'warrantyBasic' },
    { t: 'Price in Canada', get: c => c.priceCA, f: n => 'C' + usd(n), show: c => c.priceCA, sub: c => c.priceCANote || '', field: 'priceCA' },
    { t: 'Loan payment per month', get: c => cost(c).pay, f: usd, best: 'low', calc: c => { const k = cost(c); return `${usd(k.drive)} (${['price', k.dest != null && 'delivery', k.tax != null && 'sales tax'].filter(Boolean).join(' + ')}) minus ${usd(num('down'))} down, over ${k.months} months at ${num('apr')}%.`; } },
    { t: 'Cost per mile to own', get: c => perMile(c)?.cents, f: n => n < 100 ? n + '¢' : '$' + (n / 100).toFixed(2), best: 'low', none: c => c.dest == null ? 'No delivery charge found yet' : 'Fuel use not listed yet', calc: c => { const k = perMile(c); return `${usd(k.all)} over ${st.years} years and ${Math.round(k.driven).toLocaleString('en-US')} miles: ${k.parts.map(p => `${p[1]} ${usd(p[2])}`).join(', ')}. Lost value, insurance and upkeep are estimates.`; }, from: c => [c.own?.leftSrc, c.own?.insuranceSrc || OWN?.insuranceSrc, OWN?.upkeepSrc] },
  ];
  function numbers() {
    const cs = shown(), n = cs.length; document.documentElement.style.setProperty('--n', st.cars.length); document.documentElement.dataset.n = st.cars.length; $('compare').style.setProperty('--n', n); $('compare').dataset.n = n;
    $('names').innerHTML = cs.map(c => `<div><b>${esc(name(c))}</b><span>${esc(c.year + ' ' + c.trim)}</span></div>`).join('');
    const old = [...document.querySelectorAll('#rows .track i')].map(e => e.style.transform);
    $('rows').innerHTML = ROWS.map((r, k) => {
      if (r.show && !cs.some(r.show)) return ''; const { t, get, f, best, sub, none } = r;
      const vals = cs.map(get), real = vals.filter(v => v != null), top = Math.max(...CARS.map(get).filter(v => typeof v === 'number'), 1), kinds = r.field === 'cargo' ? new Set(cs.map(sub)).size : 1;
      const win = best && real.length > 1 && kinds === 1 && new Set(real.map(f)).size > 1 ? f(Math[best === 'low' ? 'min' : 'max'](...real)) : null;
      return `<div class="row"><h3>${t}</h3><div>${cs.map((c, i) => { const v = vals[i]; if (v == null) return `<div class="val"><b class="none">${none ? none(c) : 'Not listed'}</b></div>`; const w = f(v) === win, note = [w ? 'Best here' : '', sub ? sub(c) : ''].filter(Boolean).join(', '); return `<div class="val${w ? ' best' : ''}${typeof v === 'string' ? ' words' : ''}">${proof(`${k}-${i}`, `data-row="${k}" data-car="${c.id}"`, esc(f(v)), `${t}, ${name(c)}`)}${note ? `<small>${esc(note)}</small>` : ''}${typeof v === 'number' && r.field !== 'priceCA' ? `<div class="track"><i style="transform:scaleX(${(v / top).toFixed(4)})"></i></div>` : ''}</div>`; }).join('')}</div></div>`;
    }).join('');
    glide('#rows .track i', old);
  }
  // A number that opens its receipt.
  const proof = (id, data, text, label) => `<button type="button" class="num" id="n${id}" ${data} aria-haspopup="dialog" aria-label="${esc(label)}: ${text}. Show the source">${text}</button>`;

  function glance() {
    const cs = shown(), out = F.gaps(cs, CARS, money(), U);
    $('glance').innerHTML = cs.map((c, i) => { const { good } = out[i]; return `<div><h3>Choose the\u00a0${esc(short(c))} if…</h3>${good.length ? `<ul class="why">${good.map(g => `<li>${g[2]} <span>${esc(g[0])} ${g[1]}</span></li>`).join('')}</ul>` : `<p>Its listed figures don’t lead ${cs.length > 2 ? 'either car' : 'the other car'} by much. Choose it for how it looks and drives.</p>`}</div>`; }).join('');
  }

  // Side by side works from any car: with one car on display, the other is a rival you can change.
  const pair = () => { const a = byId(st.cars[0]), b = byId(st.cars[1]) || byId(st.rival); return [a, b && b !== a ? b : F.rivals(a, CARS)[0] || CARS.find(c => c !== a)]; }, shown = () => st.cars.length > 1 ? st.cars.map(byId) : pair();
  // Each topic: its row in the table, which way is better, and the answer in words.
  const TOPICS = { Size: ['Length', 0, (w, d) => `The ${w} is ${d} longer.`], 'Back seats': ['Rear legroom', 1, (w, d) => `The ${w} has ${d} more legroom in the back.`], Trunk: ['Cargo with seats up', 1, (w, d) => `The ${w} has ${d} more space for your things.`], Engine: ['Horsepower', 1, (w, d) => `The ${w} has ${d} more.`], Gas: ['Gas mileage', 1, (w, d) => st.metric ? `The ${w} uses less gas.` : `The ${w} goes ${d.replace(' mpg', '')} more miles on each gallon.`], Range: ['Electric range', 1, (w, d) => `The ${w} goes ${d} farther on a full battery.`], 'Off the road': ['Ground clearance', 1, (w, d) => `The ${w} sits ${d} higher.`], Towing: ['Towing, up to', 1, (w, d) => `The ${w} can tow ${d} more.`], Price: ['Price before delivery', -1, (w, d) => `The ${w} costs ${d} less to buy.`], 'Cost to own': ['Cost per mile to own', -1, (w, d) => `The ${w} costs about ${d} less a mile to own.`] };
  function versus(hold) {
    const [a, b] = pair(), at = t => ROWS.find(r => r.t === TOPICS[t][0]), known = t => t === 'Gas' && (a.kwh || b.kwh) || [a, b].every(c => at(t).get(c) != null) && !(t === 'Trunk' && F.cargoRow(a) !== F.cargoRow(b)), volts = a.kwh && b.kwh, fits = t => TOPICS[t] && t !== (volts ? 'Gas' : 'Range'); // Two electric cars compare their range, not their gas
    const topic = fits(st.topic) ? st.topic : [volts ? 'Range' : 'Gas', 'Back seats', 'Engine'].find(known) || 'Size', [title, way, words] = TOPICS[topic], k = ROWS.findIndex(r => r.t === title), r = ROWS[k], v = [a, b].map(r.get), other = (c, not) => CARS.filter(o => o !== not).sort((x, y) => name(x).localeCompare(name(y))).map(o => `<option value="${o.id}"${o === c ? ' selected' : ''}>${esc(name(o))}</option>`).join('');
    $('duelA').innerHTML = other(a, b); $('duelB').innerHTML = other(b, a);
    const trunk = title === 'Cargo with seats up', beds = trunk ? [a, b].filter(c => c.type === 'Truck') : [], kinds = trunk && F.cargoRow(a) !== F.cargoRow(b), miss = [a, b].filter((c, i) => v[i] == null), tie = v[0] != null && v[1] != null && r.f(v[0]) === r.f(v[1]), win = miss.length || kinds || tie ? null : (v[0] - v[1]) * (way || 1) > 0 ? a : b, gap = Math.abs(v[0] - v[1]);
    const say = title === 'Gas mileage' && (a.kwh || b.kwh) ? `The ${short(a.kwh ? a : b)} never needs gas.` : beds.length === 1 ? `The ${short(beds[0])} has an open bed instead of a trunk.` : beds.length && miss.length ? 'Both have an open bed instead of a trunk.' : miss.length ? `We don’t have this figure for the ${miss.map(short).join(' or the ')} yet.` : kinds ? 'These are measured differently, so there is no winner.' : tie ? 'It’s a tie.' : beds.length ? `The ${short(win)} has ${r.f(+gap.toFixed(1))} more room in its bed.` : words(short(win), r.f(+gap.toFixed(1)));
    $('duelSay').textContent = say; $('duelFig').innerHTML = [a, b].map((c, i) => `<div class="${way && win === c ? 'win' : ''}">${v[i] == null ? `<b class="none">${r.none ? r.none(c) : 'Not listed'}</b>` : proof(`d-${i}`, `data-row="${k}" data-car="${c.id}"`, esc(r.f(v[i])), `${title}, ${name(c)}`)}<span>${esc(short(c))}${kinds ? `, ${F.cargoKind(c)}` : ''}</span></div>`).join('');
    const known3 = [a, b].filter(c => MEDIA[c.id]?.solid), told = [a, b].filter(c => MEDIA[c.id]?.credit), page = PAIRS.find(p => p.includes(a.id) && p.includes(b.id));
    $('duelNote').textContent = F.whole(`${[a, b].map(c => `${c.year} ${short(c)} ${c.trim}`).join(' and ')}. ${told.map(c => MEDIA[c.id].credit + '. ').join('')}${told.length > 1 ? '' : told.length ? 'The other car is drawn at real size, not the real styling.' : 'Both cars are drawn at real size, not the real styling.'}`);
    $('topics').innerHTML = Object.keys(TOPICS).filter(fits).map(t => `<button type="button" id="t-${t.replace(/ /g, '')}" data-topic="${t}" aria-pressed="${t === topic}">${t === 'Trunk' && a.type === 'Truck' && b.type === 'Truck' ? 'Bed' : t}</button>`).join('');
    $('both3d').hidden = !!page || !!known3.length; $('both3d').textContent = st.cars.length > 1 ? 'See them in the showroom' : 'Put both in the showroom'; $('full').hidden = !page; if (page) $('full').href = `compare/${page.join('-vs-')}/`;
    const cars = a.id + b.id; if (versus.shown !== cars) { versus.shown = cars; $('duelPic').innerHTML = [a, b].map(c => `<span>${still(c, '(max-width:760px) 86vw, (max-width:1320px) 67vw, 880px')}</span>`).join(''); }
    if (!hold) { const t = $('topics'), p = t.querySelector('[aria-pressed=true]'); if (p) t.scrollLeft = p.offsetLeft - t.clientWidth / 2 + p.offsetWidth / 2; }
  }
  function rival(id, at = 1) { if (st.cars.length > 1) { const l = [...st.cars]; l[at] = id; change(l, st.slot); return; } if (at) { st.rival = id; hello(); numbers(); glance(); versus(); save(); } else { if (!st.rival) st.rival = pair()[1].id; change([id], 0); } }

  // Real cost: every part in view, and anything without a figure named as left out.
  function bill() {
    const cs = st.cars.map(byId), ks = cs.map(cost), most = Math.max(...ks.map(k => k.total)), yrs = +(ks[0].months / 12).toFixed(1);
    $('loanT').textContent = `The ${yrs}-year loan on its own`;
    const PARTS = [['price', 'Price'], ['dest', 'Delivery charge'], ['tax', 'Sales tax'], ['interest', 'Loan interest'], ['fuel', 'Fuel']];
    $('bill').innerHTML = cs.map((c, i) => {
      const k = ks[i], val = (key, v) => key === 'price' || key === 'dest' ? proof(`b-${key}-${i}`, `data-bill="${key}" data-car="${c.id}"`, usd(v), `${key === 'price' ? 'Price' : 'Delivery charge'}, ${name(c)}`) : `<b>${usd(v)}</b>`;
      return `<article><h3>${esc(name(c))}</h3><p class="sum">${usd(k.total)}</p><p class="mon">${usd(k.monthly)} a month${k.fuel == null ? ', before ' + (ks.length > 1 ? 'fuel' : F.hasFuel(c)) : ' with ' + F.hasFuel(c)}</p>
      <div class="stack" style="width:${(k.total / most * 100).toFixed(1)}%" aria-hidden="true">${PARTS.map(([key]) => k[key] ? `<i class="p-${key}" style="flex:${k[key].toFixed(0)}"></i>` : '').join('')}</div>
      <dl>${PARTS.map(([key, label]) => `<div><dt><i class="p-${key}"></i>${key === 'fuel' && c.kwh ? 'Charging' : label}</dt><dd>${k[key] == null ? `<span>${key === 'tax' ? 'Add your rate' : F.absent(c, k, key)}</span>` : val(key, k[key])}</dd></div>`).join('')}</dl></article>`;
    }).join('');
    const gaps = [...new Set(ks.flatMap(k => k.missing))].filter((g, _, l) => g !== 'charging' || !l.includes('fuel')); $('costLeft').textContent = `Not included: ${[...gaps, 'insurance', 'registration', 'dealer fees', 'repairs'].join(', ').replace(/, ([^,]*)$/, ' and $1')}.`;
  }

  // Safety: official ratings and recalls, in plain words and never as a ranking.
  const sentence = s => s ? s[0] + s.slice(1).toLowerCase() : '';
  // The insurance institute's results for the version on show, or for the car where nobody tells the versions apart.
  const institute = c => c.version && deep(c.id)?.safety?.find(s => s.source === 'IIHS' && s.trims.includes(c.version)) || c.tests;
  function safety() {
    const cs = st.cars.map(byId), note = `A recall covers some cars of a model, not all of them, and more recalls doesn’t mean a less safe car. <a href="${esc(/^https:/.test(RECALLS?.vinCheck) ? RECALLS.vinCheck : 'https://www.nhtsa.gov/recalls')}">Check one car by its VIN</a>.`;
    $('safe').innerHTML = cs.map((c, i) => {
      const l = RECALLS?.cars?.[c.id], urgent = l?.some(r => r.doNotDrive || r.parkOutside), crash = !c.stars && [['Front crash', c.crash?.frontal], ['Side crash', c.crash?.side], ['Rollover', c.crash?.rollover]].filter(t => t[1]), tests = institute(c), graded = F.graded(tests?.ratings);
      return `<article><h3>${esc(name(c))}</h3><div>
      <p class="stars">${c.stars ? `<span aria-hidden="true">${'★'.repeat(c.stars)}<i>${'★'.repeat(5 - c.stars)}</i></span>${proof('s-' + i, `data-safe="stars" data-car="${c.id}"`, `${c.stars} of 5 stars`, 'Government crash rating, ' + name(c))}` : crash?.length ? `<b class="none">Government crash tests. No overall rating yet</b>` : `<b class="none">No overall government rating for the ${c.year}${c.type === 'Truck' ? ' in this cab' : ''} yet</b>`}</p>
      ${crash?.length ? `<dl class="tests">${crash.map(([t, n]) => `<div><dt>${t}</dt><dd><span class="stars" aria-hidden="true">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>${proof(`c-${t[0]}-${i}`, `data-safe="crash" data-car="${c.id}"`, `${n} of 5`, `${t}, ${name(c)}`)}</dd></div>`).join('')}</dl>` : ''}
      </div><div><p class="iihs">${c.iihs ? proof('i-' + i, `data-safe="iihs" data-car="${c.id}"`, esc(c.iihs), 'Insurance institute award, ' + name(c)) : `<b>${graded.length ? `No award for ${/\d{4}/.exec(tests.year)?.[0] || c.year}` : 'No results yet'}</b>`}<small>Insurance Institute for Highway Safety. ${esc(tests?.plain ? tests.plain + (c.tests?.quiet && c.fuel === 'Hybrid' ? ` ${F.UNSAID}` : '') : tests?.note || '')}</small></p>
      ${graded.length ? `<div data-fold="tests-${i}"><h4 class="tap" data-head>All ${graded.length} test results</h4><dl class="tests rest">${graded.map(([t, v], j) => `<div><dt>${esc(t)}</dt><dd>${F.bars(v)}${proof(`t-${j}-${i}`, `data-safe="tests" data-car="${c.id}"`, esc(v), `${t}, ${name(c)}`)}</dd></div>`).join('')}</dl></div>` : ''}
      </div><div><p class="rec"><b>${F.whole(esc(F.recallLine(c, RECALLS)))}</b>${urgent ? ' <strong>Includes a warning not to drive or to park outside.</strong>' : ''}${cs.length > 1 ? '' : `<small>${note}</small>`}</p>
      ${l?.length ? l.map(r => `<details><summary>${esc(sentence(String(r.part || 'Recall').split(':').slice(0, 2).join(', ')))}<small>${esc(F.day(r.date))}</small></summary><p>${esc(r.summary)}</p><p>${esc(r.risk)}</p><p>${esc(r.fix)}</p><p>Recall number ${esc(r.id)}</p></details>`).join('') : ''}<p class="acts"><a class="btn" href="cars/${c.id}/#owners">What owners complain about</a></p></div></article>`;
    }).join('');
    $('safeNote').hidden = cs.length < 2; $('safeNote').innerHTML = note; document.dispatchEvent(new Event('folds'));
  }

  // Receipts: where a number comes from.
  const link = u => { try { const l = new URL(u); return l.protocol === 'https:' ? `<li><a href="${esc(u)}">${esc(l.hostname.replace('www.', ''))}</a></li>` : ''; } catch { return ''; } };
  function receipt(b) {
    const d = b.dataset, c = byId(d.car), r = d.row != null ? ROWS[d.row] : null, field = r?.field ?? (d.bill || d.safe);
    let from = c.src, how = r?.calc?.(c) || '';
    if (field === 'dest') { from = [c.destSrc]; how = F.shipping(c); }
    if (field === 'priceCA') { from = [c.priceCASrc]; how = c.priceCANote ? `This price is for: ${c.priceCANote}.` : ''; }
    if (field === 'warrantyBasic') { from = [c.warrantySrc]; how = c.warrantyPower ? `Engine and transmission: ${c.warrantyPower}.` : ''; }
    if (field === 'stars') { from = ['https://www.nhtsa.gov/ratings']; how = 'The US government’s overall rating for this model year and body.'; }
    if (field === 'iihs') { from = ['https://www.iihs.org/ratings']; how = 'Award from the insurance industry’s own crash tests.'; }
    if (field === 'crash' || field === 'tests') { const s = field === 'crash' ? c.crash : institute(c); from = [s.src].flat().map(k => /^https:/.test(k) ? k : deep(c.id).sources.find(o => o.id === k)?.url); how = s.plain || s.note || ''; }
    if (r && !field) from = [...c.src, c.destSrc, ...(r.from?.(c) || [])];
    if (d.own) { const [text, url] = F.why(c, perMile(c), d.own, OWN, money()); how = text; from = [url]; }
    const links = [...new Set(from.filter(Boolean))].map(link).join('');
    $('rcp').innerHTML = `<p class="rt">${esc(d.own ? b.getAttribute('aria-label').split(':')[0] : r ? r.t : { price: 'Price before delivery', dest: 'Delivery charge', stars: 'Government crash rating', iihs: 'Insurance Institute award', crash: `Government test, ${(b.closest('div')?.querySelector('dt')?.textContent || '').toLowerCase()}`, tests: `Insurance Institute, ${(b.closest('div')?.querySelector('dt')?.textContent || '').toLowerCase()}` }[field])}</p><p class="rv">${esc(b.textContent)}</p><p>${esc(`${c.year} ${name(c)} ${c.trim}`)}</p>${how ? `<p>${esc(how)}</p>` : ''}<h3>${r?.calc ? 'Figures from' : 'Source'}</h3>${links ? `<ul>${links}</ul>` : d.own ? '<p>Worked out from your numbers.</p>' : '<p>Source page not recorded yet.</p>'}<p>Checked ${esc(F.day(c.checked) || 'December 2026')}.</p>${c.note && !['dest', 'priceCA', 'warrantyBasic', 'stars', 'iihs', 'crash', 'tests'].includes(field) ? `<p>Note: ${esc(c.note)}.</p>` : ''}`;
    $('receipt').showModal();
  }

  function units() {
    U = F.units(st.metric);
    $('metric').textContent = st.metric ? 'Use US units' : 'Use metric units'; $('milesL').textContent = st.metric ? 'Kilometers per year' : 'Miles per year'; $('gasL').textContent = st.metric ? 'Gas, $ per liter' : 'Gas, $ per gallon';
  }

  const toHall = () => scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });

  // Two rooms answer to the same calls: the studio shows one car that is solid 3D (`solid` in data/media.json), the drawn hall shows every other car and any pair.
  const rooms = {};
  function enter() {
    const kind = st.cars.length === 1 && MEDIA[st.cars[0]]?.solid && rooms.studio !== null ? 'studio' : 'hall', was = hall;
    if (rooms[kind] === undefined) try { rooms[kind] = (kind === 'studio' ? Studio : Showroom).open($('stage'), { onFrame: labels }); } catch (e) { console.warn(e); rooms[kind] = null; if (kind === 'studio') return enter(); }
    hall = rooms[kind]; hall?.dark(dim); if (was && was !== hall) { was.ride(null); was.rest(true); hall?.rest(false); } document.documentElement.dataset.room = kind; return was !== hall;
  }
  // The solid car's paints are known by name. One with a black roof goes by the name of its body.
  const coat = (id, solid) => { const [n, hex, , roof] = paintsOf(byId(id))[st.paint[id]]; return { paint: solid ? n.replace(/ with black roof$/, '') : hex, hex, extra: { roof, seat: seatsOf(byId(id))[st.seat[id] || 0]?.hex } }; };
  // Stage: real photos if this car has a full turn of them, else a 3D model.
  async function display(first) {
    const c = byId(st.cars[st.slot]), spin = st.cars.length === 1 && MEDIA[c.id]?.spin; photo?.remove(); photo = null;
    if (spin?.length) { photo = new Image(); photo.className = 'photo'; photo.alt = `${name(c)}, turning view`; photo.src = spin[0]; $('stage').append(photo); spin.forEach(u => { new Image().src = u; }); }
    const moved = enter();
    if (hall?.solid) {
      const id = st.cars[0]; apply(); try { await hall.cars([{ id, spec: c, solid: MEDIA[id].solid, ...coat(id, true) }]); } catch (e) { console.warn(e); hall.rest(true); rooms.studio = null; hall = null; return display(first); }
      if (st.cars[0] !== id || !hall?.solid) return; park(true); stand?.set(); if (moved) hall.start(true);
    } else if (hall) {
      const list = await Promise.all(st.cars.map(async id => { const s = byId(id), { solid, model: url } = MEDIA[id] || {}; let model = null; try { model = solid ? await Showroom.solid(solid) : url ? await Showroom.model(url, s) : null; } catch { console.warn('Could not load the 3D model for ' + id); } return { id, spec: s, ...coat(id, !!model?.solid), model }; }));
      if (list.map(l => l.id).join() !== st.cars.join()) return;
      apply(); await hall.cars(list); $('stage').classList.toggle('real', !!spin?.length); park(true); stand?.set(); if (moved) hall.start(true);
    } else { $('flatPic')?.remove(); if (!spin?.length) $('stage').insertAdjacentHTML('afterbegin', `<div id="flatPic">${st.cars.map(id => `<span>${still(byId(id), '100vw')}</span>`).join('')}</div>`); } // Without 3D the car's picture stands in the same room
  }
  function apply() { hall?.set({ overlay: !!st.on.overlay && st.cars.length > 1 }); room(); }
  // Puts labels at their points without letting them overlap. A label with no name is hidden.
  function layout(host, tags, want) {
    while (tags.length < want.length) { const d = document.createElement('div'); d.className = 'tag'; host.append(d); tags.push(d); }
    const Wd = host.clientWidth, Hd = host.clientHeight, used = [];
    tags.forEach((t, i) => { t.hidden = !want[i]; if (!want[i]) return; const [[x0, y0], text, dy, tone = ''] = want[i]; t.dataset.tone = tone; if (t.textContent !== text) { t.textContent = text; t.w = 0; } const w = t.w ||= t.offsetWidth, x = Math.min(Wd - w - 6, Math.max(6, x0 - w / 2)); let y = Math.min(Hd - 32, Math.max(4, y0 + dy)); for (let k = 0; k < 6; k++) { const hit = used.find(u => x < u[0] + u[2] + 6 && u[0] < x + w + 6 && Math.abs(y - u[1]) < 32); if (!hit) break; y = hit[1] + (dy < 0 && hit[1] > 40 ? -33 : 33); } used.push([x, y, w]); t.style.transform = `translate(${x}px,${y}px)`; });
  }
  function labels(project, items, { yaw, eye }) {
    const want = [], sizes = stand?.on ? stand.sized && stand.still : st.on.measure && items.length > 1; stand?.mark();
    if (items.length > 1) for (const b of $('views').children) { const on = String(Math.abs(Math.atan2(Math.sin(yaw - VIEWS[b.dataset.view][0]), Math.cos(yaw - VIEWS[b.dataset.view][0]))) < .06); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); } ex?.place(project, items[0], eye, items.length === 1 && !photo);
    for (const it of items) {
      const c = byId(it.id), p = it.car.root.position, { L, W, H } = it.car; if (!c) continue;
      if (items.length > 1 && hall.options.overlay) want.push([project(p.x, H, p.z), name(c), -30]);
      if (sizes) { const s = Math.cos(yaw) >= 0 ? 1 : -1, e = Math.sin(yaw) >= 0 ? -1 : 1; want.push([project(p.x, 0, p.z + s * (W / 2 + .25), it), `${U.len(c.len)} long`, items.length > 1 ? innerWidth < 760 ? 2 : 14 : 4], ...(Math.abs(Math.sin(yaw)) < .3 ? [] : [[project(p.x + e * (L / 2 + .3), .1, p.z, it), `${U.len(c.wid)} wide`, items.length > 1 ? innerWidth < 760 ? 0 : 10 : 0]]), // From straight aside its width can’t be seen
        [project(p.x - e * (L / 2 + .22), H, p.z, it), `${U.len(c.hgt)} tall`, items.length > 1 && innerWidth < 760 ? -25 : -34]); }
    }
    layout($('stage'), tags, want);
    if (photo) { const s = MEDIA[st.cars[st.slot]].spin, k = ((Math.round(yaw / (Math.PI * 2) * s.length) % s.length) + s.length) % s.length; if (photo.k !== k) { photo.k = k; photo.src = s[k]; } }
  }

  // Garage check. Sizes are kept in inches.
  const DIMS = [['len', 'Length inside', 180, 336], ['wid', 'Width inside', 102, 336], ['doorW', 'Door width', 84, 216], ['doorH', 'Door height', 72, 120]], gTags = [];
  const parked = () => st.both && st.cars.length === 2 ? st.cars.map(byId) : [byId(st.cars[st.slot])];
  function garage() {
    const g = st.garage, cs = parked(), res = F.fit(cs, g, U), two = cs.length > 1;
    for (const [k, , lo, hi] of DIMS) { $('g-' + k).value = g[k]; $('g-' + k).setAttribute('aria-valuetext', U.room(g[k])); $('g-' + k).style.setProperty('--p', (g[k] - lo) / (hi - lo) * 100 + '%'); $('o-' + k).textContent = U.room(g[k]); }
    $('presets').innerHTML = F.GARAGES.map(([t, p], i) => `<button type="button" id="gp${i}" data-garage="${i}" aria-pressed="${DIMS.every(([k]) => p[k] === g[k])}">${t}</button>`).join('');
    $('bothL').hidden = st.cars.length !== 2; $('both').checked = st.both; $('bothT').textContent = 'Park both cars side by side';
    $('gVerdict').dataset.level = res.level; $('gVerdict').innerHTML = `<b>${F.VERDICT[res.level]}</b><span>${esc(cs.map(name).join(' and '))}</span>`;
    $('gWhy').innerHTML = res.checks.map(([l, t]) => `<li data-level="${l}">${esc(t)}</li>`).join('');
    const by = [2, 1, 0].map(l => CARS.filter(c => F.fit([c], g).level === l));
    $('gAll').innerHTML = ['Fit with room', 'Tight', 'Don’t fit'].map((t, i) => by[i].length ? `<div data-level="${2 - i}"><h3>${t} <span>${by[i].length}</span></h3><p>${by[i].map(c => `<button type="button" id="gc-${c.id}" data-park="${c.id}" aria-pressed="${cs.includes(c)}">${esc(short(c))}</button>`).join('')}</p></div>` : '').join('');
    return res;
  }
  function park(enter) { const res = garage(); bay?.show(parked(), st.garage, res, enter && res.level >= 0); }
  function gLabels(project, { box, cars, moving }) {
    if (moving) { layout($('gStage'), gTags, []); return; }
    const g = st.garage, res = F.fit(cs0(cars), g, U), want = [], last = cars[cars.length - 1], tail = Math.max(...cars.map(c => c.x + c.L / 2));
    want.push([project((tail + box.L / 2) / 2, .02, last.z), res.back < 0 ? `${U.room(-res.back)} too long` : `${U.room(res.back)} to spare`, res.back < 0 ? 6 : 2, res.checks[0][0]]);
    if (res.side >= 0) want.push([project(last.x - last.L * .1, .4, last.z + last.W / 2 + res.each * .0127), cars.length > 1 ? `${U.room(res.each)} beside and between` : `${U.room(res.each)} each side`, 0, res.checks[3][0]]);
    want.push([project(box.L / 2, box.dh, 0), `Door ${U.room(g.doorW)} by ${U.room(g.doorH)}`, -30, Math.min(res.checks[1][0], res.checks[2][0])]); layout($('gStage'), gTags, want);
  }
  const cs0 = l => l.map(p => p.c);

  // Sharing: a car or a popular pair has its own page; any other set opens in the showroom.
  const framed = self !== top, root = new URL('./', location.href);
  function address(ids = st.cars) {
    if (framed) return ''; const d = ids.length === 1 && deep(ids[0]), v = d && byId(ids[0]).version, picks = d ? [...st.want.filter(k => Versions.wishes(d).includes(k)), ...(v !== Versions.sale(d)[0].id ? [v] : [])] : [];
    if (picks.length) return new URL(`#${ids[0]}/which/${picks.join('.')}`, location.href).href; if (ids.length === 1) return new URL(`cars/${ids[0]}/`, root).href;
    // Several cars: the page about the two of them, or the showroom with every version that isn't the usual one.
    const keys = ids.map(id => { const v = other(id); return !v ? id : v === OWN?.hybrids?.[id]?.version ? `${id}-hybrid` : ''; }), p = PAIRS.find(p => p.length === ids.length && keys.every(k => p.includes(k)));
    return new URL(p ? `compare/${p.join('-vs-')}/` : '#' + spelled(ids), root).href;
  }
  let mark; const logo = () => mark ??= new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'icons/logo-on-dark.svg'; });
  async function picture(ids = st.cars) {
    const cs = ids.map(byId), c = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 });
    try { await Promise.all([document.fonts.load('600 60px "Mona Sans"'), document.fonts.load('500 24px "Mona Sans"')]); } catch {}
    ShareCard.draw(c, cs, { site: document.documentElement.dataset.site, logo: await logo(), gaps: F.gaps(cs, CARS), still: (car, w, h, scale) => { const x = Object.assign(document.createElement('canvas'), { width: w, height: h }); hall?.still(car.id, .78, .1, x, scale); return x; } }); return c;
  }
  async function share() {
    const title = st.cars.map(id => name(byId(id))).join(' vs. '), url = address(), box = $('shareBox'); $('shareTitle').textContent = `Share ${title}`; $('link').value = url; $('linkRow').hidden = !url; $('linkNote').hidden = !!url;
    $('sharePic').replaceChildren(); box.showModal(); const c = await picture(); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Preview picture of ' + title); $('sharePic').replaceChildren(c);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)), file = new File([blob], title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.jpg', { type: 'image/jpeg' });
    $('send').hidden = framed || !navigator.share; $('save').hidden = framed; $('send').onclick = () => navigator.share({ title, url, ...(navigator.canShare?.({ files: [file] }) && { files: [file] }) }).catch(() => {});
    $('save').onclick = () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  }
  // The list of cars, with their pictures: to put another car on display, or to add one next to it.
  function chooser(add) {
    const c = byId(st.cars[0]), free = CARS.filter(o => !st.cars.includes(o.id)).sort((x, y) => name(x).localeCompare(name(y))), near = add ? F.rivals(c, CARS).filter(o => free.includes(o)).slice(0, 4) : [], rest = free.filter(o => !near.includes(o));
    const list = (title, l) => l.length ? `<h3>${title}</h3><div class="pick">${l.map(o => `<button type="button" data-${add ? 'with' : 'show'}="${o.id}"><i>${still(o, '260px').replace('<img ', '<img loading="lazy" ')}</i><b>${esc(name(o))}</b><small>${usd(o.price)}</small></button>`).join('')}</div>` : '';
    $('pickFor').textContent = add ? `Compare the ${short(c)} with` : 'Choose a car'; $('pickFrom').innerHTML = add ? list('Closest rivals', near) + list('All other cars', rest) : [['SUVs', 'SUV'], ['Sedans', 'Sedan'], ['Pickups', 'Truck']].map(([t, k]) => list(t, rest.filter(o => o.type === k))).join(''); $('picker').showModal(); $('picker').scrollTop = 0;
  }

  function all(fresh) { st.cars = clean(st.cars); st.slot = Math.min(st.slot, st.cars.length - 1); dress(); setHash(); units(); slots(); hello(); card(fresh); numbers(); glance(); bill(); own(); safety(); garage(); versus(); which?.draw(); gets?.draw(); save(); const on = byId(st.cars[st.slot]), two = st.cars.length > 1; $('facts').href = $('factsGo').href = `cars/${on.id}/`; $('factsGo').textContent = two ? `${short(on)} facts` : 'All its facts'; $('facts').textContent = two ? `All about the ${short(on)}` : 'All its facts'; $('afterH').textContent = two ? 'More about them' : `More about the ${short(on)}`; reel?.draw(); tabs.forEach(t => { const s = $(t.dataset.go); if (s) t.hidden = s.hidden; if ('pair' in t.dataset) t.toggleAttribute('data-more', !two); }); }
  // Another version of a car takes its place everywhere on the page.
  function wear(id, v) { const from = document.activeElement?.id; if (byId(id).version === v) { which.draw(); gets.draw(); save(); return; } version(id, v); all(); display(); ex.draw(); $(from)?.focus({ preventScroll: true }); }
  // A car that isn't in the version asked for yet.
  const worn = id => deep(id) && st.version[id] !== byId(id).version;
  async function change(list, slot) { st.cars = clean(list); await Promise.all(st.cars.map(load)); for (const id of st.cars.filter(worn)) version(id, st.version[id]); st.slot = Math.max(0, Math.min(slot, st.cars.length - 1)); all(true); ex?.draw(); display(); }
  function pick(id) { const at = st.cars.indexOf(id); if (at >= 0) { st.slot = at; all(true); return; } const l = [...st.cars]; l[st.slot] = id; change(l, st.slot); }

  document.addEventListener('click', e => {
    const dlg = e.target.closest('dialog'); if (dlg) { const r = dlg.getBoundingClientRect(); if (e.target.closest('[data-close]') || e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) { dlg.close(); return; } }
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, id = b.id, smooth = calm.matches ? 'auto' : 'smooth';
    if (d.row != null || d.bill || d.safe || d.own) { receipt(b); return; }
    if (d.part) { explore(d.part); return; }
    if (d.duel != null) { if (d.duel) rival(d.duel); $('compare').scrollIntoView({ behavior: smooth }); return; }
    if (d.topic) { st.topic = d.topic; versus(true); $(id)?.focus({ preventScroll: true }); save(); return; }
    if (d.open) { chooser(d.open === 'add'); return; }
    if (d.version || d.seat || d.every || d.slide || d.by && !d.dim) return;
    if (d.show) { $('picker').close(); change([d.show], 0).then(() => scrollTo({ top: 0, behavior: 'instant' })); }
    else if (d.with) { $('picker').close(); change([...st.cars, d.with], st.cars.length); }
    else if (d.garage) { st.garage = { ...F.GARAGES[d.garage][1] }; park(true); save(); }
    else if (d.dim) { const [k, , lo, hi] = DIMS.find(x => x[0] === d.dim); st.garage[k] = Math.min(hi, Math.max(lo, st.garage[k] + +d.by)); park(); save(); }
    else if (d.park) { pick(d.park); }
    else if (d.off) change(st.cars.filter((_, i) => i !== +d.off), 0);
    else if (d.paint) { const c = st.cars[d.of ?? st.slot]; st.paint[c] = +d.paint; st.chose[c] = true; card(); save(); $('swatches').innerHTML = paintChips(); display(); gets?.draw(); }
    else if (d.years) { st.years = +d.years; own(); numbers(); versus(true); save(); }
    else if (d.go === 'top') toHall();
    else if (d.go) $(d.go).scrollIntoView({ behavior: smooth });
    else if (id === 'dim') { dim = !dim; b.textContent = dim ? 'Lights on' : 'Lights off'; hall?.dark(dim); }
    else if (id === 'size') { const on = !stand.sized; stand.size(on); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Hide size' : 'Show size'; }
    else if (id === 'parts') { b.setAttribute('aria-pressed', $('hall').classList.toggle('named')); ex.name(); }
    else if (id === 'both3d') { if (st.cars.length < 2) change(pair().map(c => c.id), 0).then(toHall); else toHall(); }
    else if (id === 'metric') { const m = miles(), g = gallon(); st.metric = !st.metric; $('miles').value = Math.round(st.metric ? m * 1.609 : m); $('gas').value = (st.metric ? g / 3.785 : g).toFixed(2); all(); apply(); }
    else if (id === 'share') { share(); return; }
    else if (id === 'copy') { navigator.clipboard.writeText($('link').value).then(() => { b.textContent = 'Copied'; }, () => { $('link').select(); b.textContent = 'Copy it by hand'; }); setTimeout(() => { b.textContent = 'Copy link'; }, 2500); return; }
    else if (id === 'add') { chooser(true); return; }
    else if (TOOLS.includes(id)) { st.on[id] = !st.on[id]; if (id === 'overlay' && st.on.overlay) hall?.view(...VIEWS.side); slots(); apply(); save(); }
    else if (d.view) hall?.view(...VIEWS[d.view]);
    else if (d.solo) change([st.cars[d.solo]], 0).then(toHall);
    if (id) $(id)?.focus({ preventScroll: true });
  });
  for (const k of FIELDS) $(k).addEventListener('input', () => { numbers(); glance(); bill(); own(); versus(true); which?.draw(); reel?.draw(); save(); });
  $('duelA').addEventListener('change', e => rival(e.target.value, 0)); $('duelB').addEventListener('change', e => rival(e.target.value));
  for (const [k] of DIMS) $('g-' + k).addEventListener('input', e => { st.garage[k] = +e.target.value; park(); save(); });
  $('both').addEventListener('input', e => { st.both = e.target.checked; park(true); save(); });
  addEventListener('hashchange', () => { const [h, p, x, y] = location.hash.slice(1).split('/'), l = named(h); const go = () => { asked(l[0], p, x); if (p === 'features' && y) gets.show(y); if (p && p !== ex.part && !toSection(p)) explore(p); }; l.length && (l.join() !== st.cars.join() || l.some(worn)) ? change(l, 0).then(go) : go(); });

  // The section bar marks where you are. It names six parts at most: side by side and the garage only when there are two cars. A phone's list always has them.
  const tabs = [...document.querySelectorAll('.jump [data-go]')], spy = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) tabs.forEach(t => { const on = t.dataset.go === (e.target.id === 'hall' ? 'top' : e.target.id); on ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'); if (on) { const bar = t.parentNode; bar.scrollTo({ left: t.offsetLeft - bar.clientWidth / 2 + t.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } }); }, { rootMargin: '-45% 0px -54%' });
  for (const id of ['hall', 'outside', 'inside', 'features', 'which', 'compare', 'safety', 'garage', 'money']) spy.observe($(id));

  // `#toyota-rav4/garage` opens that part of the page.
  // `#toyota-rav4/which/awd.warm` also ticks those wishes and puts on the version that has them.
  // `#toyota-rav4/features/us-xse` puts that trim on, and one more word shows a single feature on it.
  function asked(id, part, words, first) {
    const d = ['which', 'features'].includes(part) && words && deep(id); if (!d) return; let t;
    if (part === 'which') { t = Versions.told(d, words); st.want = t.want; } else t = Versions.sale(d).find(o => o.id === words);
    if (first) version(id, t?.id || st.version[id]); else wear(id, t?.id || byId(id).version);
  }
  // `#toyota-rav4/cargo` shows that picture.
  const toSection = id => { const box = reel.to(id, 'instant') || ['outside', 'inside', 'features', 'which', 'compare', 'safety', 'garage', 'money'].includes(id) && $(id); if (!box || box.hidden) return false; box.scrollIntoView({ behavior: 'instant' }); return true; };

  // The sheet tells about one car, so with several on display the others step out. The picture behind it follows, so both show the same part when it closes.
  async function explore(id) { if (st.cars.length > 1) await change([st.cars[st.slot]], 0); ex.go(id); }

  async function start(saved) {
    $('miles').value = 12000; $('gas').value = 3.52;
    try { [CARS, MEDIA] = await Promise.all([get('data/cars.json'), get('data/media.json').catch(() => ({}))]); let crash; [RECALLS, OWN, PAIRS, crash] = await Promise.all([get('data/recalls.json').catch(() => null), get('data/ownership.json').catch(() => null), get('data/pairs.json').catch(() => []), get('data/crash.json').catch(() => null)]); F.owned(CARS, OWN); F.crashed(CARS, crash); deepIds = await get('data/deep/index.json').catch(() => []); } catch { $('card').innerHTML = '<h2>The cars could not be loaded</h2><p>Check your connection and reload the page.</p>'; return; }
    let old = saved; if (!old?.cars) try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (old?.cars) { st = { ...st, ...old }; if (!F.KEEP.includes(st.years)) st.years = 5; for (const k of FIELDS) if (old.f?.[k] != null) $(k).value = old.f[k]; st.garage = { ...F.GARAGES[1][1], ...Object.fromEntries(DIMS.map(([k, , lo, hi]) => [k, Math.min(hi, Math.max(lo, +st.garage?.[k] || F.GARAGES[1][1][k]))])) }; }
    const [hc, hp, hw, hx] = location.hash.slice(1).split('/'), h = named(hc); if (h.length) { st.cars = h; st.slot = 0; }
    st.cars = clean(st.cars); if (!st.cars.length) st.cars = [byId('toyota-rav4')?.id || CARS[0].id];
    await Promise.all(st.cars.map(load)); asked(st.cars[0], hp, hw, true);
    $('src').innerHTML = CARS.map(c => `<li>${esc(name(c))}: ${c.src.filter(u => /^https:\/\//.test(u)).map(u => `<a href="${esc(u)}">${esc(new URL(u).hostname.replace('www.', ''))}</a>`).join(', ')}</li>`).join('');
    enter(); if (!hall) document.documentElement.classList.add('flat');
    if (hall) bay = Garage.open($('gStage'), { stage: (...a) => hall?.stage(...a) }, gLabels);
    ex = Explore.open({ $, esc, hall: () => hall, car: () => byId(st.cars[st.slot]), cars: () => CARS, deep, units: () => U, fuel: fuelCost, mile: perMile, years: () => st.years, recalls: c => F.recallLine(c, RECALLS), photo: id => MEDIA[st.cars[st.slot]]?.parts?.[id], paints: paintsOf, seats: seatsOf, seat: c => st.seat[c.id] || 0, pickSeat(i) { const id = st.cars[0]; st.seat[id] = i; save(); display(); ex.draw(); $('seat' + i)?.focus({ preventScroll: true }); },
      trim: v => wear(st.cars[st.slot], v), moved(id) { setHash(); if (id) reel.to(id, 'instant'); } });
    stand = Podium.open({ $, calm, hall: () => hall, car: () => byId(st.cars[0]), solo: () => st.cars.length === 1 && !photo });
    reel = Reel.open({ $, esc, calm, car: () => byId(st.cars[st.slot]), facts: id => ex.brief(id), photos: c => MEDIA[c.id]?.parts, around: c => MEDIA[c.id]?.around, spec: key => ex.figure(key) });
    which = Versions.open({ $, esc, deep, car: () => st.cars.map(byId).find(c => deep(c.id)), units: () => U, want: () => st.want, wish(l) { st.want = l; }, pay: c => F.cost(c, money()).pay, money, use: wear });
    gets = Gets.open({ $, esc, calm, deep, car: () => st.cars.map(byId).find(c => deep(c.id)), units: () => U, use: wear, top, ready(c, sizes) { const own = c && !MEDIA[c.id]?.top && sizes[c.id]; return own?.open && Promise.race([mix(c, own).catch(() => {}), new Promise(r => setTimeout(r, 2500))]); } });
    all(true); document.documentElement.classList.add('set'); if (hp === 'features' && hx) gets.show(hx);
    try { await Promise.race([document.fonts.load('600 100px "Mona Sans"'), new Promise(r => setTimeout(r, 1500))]); } catch {}
    const shown = display(true); hall?.start(true); shown.then(() => { if (hp && !toSection(hp)) explore(hp); }); ex.draw();
    // The line that says how to move goes away once you have.
    const moved = () => { $('hall').classList.add('touched'); for (const [on, n] of [[$('stage'), 'pointerdown'], [$('stage'), 'keydown'], [window, 'scroll']]) on.removeEventListener(n, seen); }, seen = e => { if (e.type !== 'scroll' || scrollY > 80) moved(); }; if (hall) for (const [on, n] of [[$('stage'), 'pointerdown'], [$('stage'), 'keydown'], [window, 'scroll']]) on.addEventListener(n, seen, { passive: true });
    window.carSite = { picture, get hall() { return hall; }, stand, reel, show: (ids, paint = {}) => { st.paint = { ...paint }; change(ids, 0); }, still: (id, y, p, w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); hall.still(id, y, p, c); return c; }, ready: ids => ids.every(i => hall?.cars && byId(i)) && !hall.busy() }; // For tools/make-pictures.mjs
  }
  window.claude?.hot?.snapshot?.(() => st);
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
