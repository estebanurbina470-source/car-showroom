// The showroom page: choosing cars, looking at them, the garage check, side by side, sharing and saved settings. What helps to decide stands on each car's own page, and the end of this one leads there.
{
  const F = Facts, { usd, name, short, DRIVE } = F, $ = id => document.getElementById(id), KEY = 'car-showroom-v2';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const PAINTS = [['White', '#e6e9e9'], ['Silver', '#b6bbbe'], ['Graphite', '#5c6165'], ['Black', '#0c0e11'], ['Deep red', '#8f1218'], ['Navy blue', '#163a70'], ['Forest green', '#1d5240'], ['Bronze', '#8a6b4a'], ['Light blue', '#3f74a6']];
  // The color each car wears in its picture on the front page. The showroom opens with the same one.
  const WORN = Object.fromEntries(['chevrolet-equinox hyundai-ioniq-5 jeep-grand-cherokee kia-sportage toyota-camry', 'ford-explorer ford-maverick honda-cr-v subaru-outback tesla-model-3 toyota-tundra', 'chevrolet-trax jeep-wrangler nissan-rogue toyota-tacoma', 'gmc-sierra-1500 honda-hr-v ram-1500', 'honda-civic mazda-cx-5 nissan-sentra toyota-grand-highlander', 'chevrolet-traverse ford-f-150 hyundai-tucson toyota-corolla', 'honda-accord kia-telluride subaru-forester', 'chevrolet-silverado-1500 hyundai-elantra subaru-crosstrek', 'tesla-model-y'].flatMap((l, i) => l.split(' ').map(id => [id, i])));
  const TOOLS = ['measure', 'overlay'], VIEWS = { front: [.72, .085], side: [0, .05], back: [-.72, .085] };
  // A car's picture, in the size the screen needs.
  const still = (c, sizes) => `<img src="pictures/cars/${c.id}.webp"${MEDIA[c.id]?.big ? ` srcset="pictures/cars/${c.id}.webp 1100w, pictures/cars/big/${c.id}.webp 2200w" sizes="${sizes}"` : ''} width="1100" height="630" alt="${esc(name(c))}">`;
  let CARS = [], MEDIA = {}, RECALLS = null, OWN = null, PAIRS = [], hall = null, bay = null, stand = null, reel = null, sized = null, gets = null, tags = [], photo = null, dim = false, face = null, due = false;
  let st = { cars: [], slot: 0, paint: {}, chose: {}, version: {}, seat: {}, on: {}, rival: '', topic: '', garage: { ...F.GARAGES[1][1] }, both: false };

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
    return { ...pic, open: pic.open?.src ? pic.open : pic.open && { src: pic.open, box: [0, 0, l, w] }, at: own?.at, shadow: 'pictures/top/shadow.webp', size: [l, w, l + 1.2, w + 1.2], len: c.len * .0254, wid: c.wid * .0254, truck: c.type === 'Truck', metric: mine.metric, hex: p[1], wet: !!deep(c.id)?.features?.some(f => /washer/.test(f.name)) };
  };
  // What the drawing takes: the car itself and, where a second roof color is sold, the car with that roof.
  const mixes = (c, own, p = paintsOf(c)[st.paint[c.id] || 0] || PAINTS[1]) => { const two = own.lid && [p[3] || '#0b0b0d', ...own.lid]; return [[c.id, p[1], p[3] && two], two && [c.id, p[1], two]]; };
  const mix = (c, own) => Promise.all(mixes(c, own).map(a => a && Coat.of(...a))); let mixing = '';
  // Until a new paint is ready the last one stays, or the plain picture in the paint the car opens in.
  function mixed(c, own, p) {
    if (!own?.open) return { src: `pictures/top/${c.id}.webp` }; const [one, two] = mixes(c, own, p), got = Coat.now(...one), roof = two && Coat.now(...two), key = one.join() + two;
    if ((!got || two && !roof) && mixing !== key) { mixing = key; mix(c, own).then(() => { if (mixing === key) { mixing = ''; gets.draw(); garage(); } }, () => {}); }
    return { ...(got || Coat.last(c.id) || { src: `pictures/top/${c.id}.webp` }), black: roof?.src };
  }
  const paintsOf = c => { const l = c.version && deep(c.id)?.colors?.filter(p => p.country !== 'CA' && p.trims.includes(c.version)); return l?.length ? l.map(p => [p.name, p.hex, p.adds, p.roof, Steps.old(p)]) : PAINTS; };
  const seatsOf = c => (c.version && deep(c.id)?.interiors?.filter(s => s.country !== 'CA' && s.trims.includes(c.version))) || [];

  const byId = id => CARS.find(c => c.id === id);
  // The visitor's own numbers and units count on every page (js/facts.js). They are changed on a car's own page, beside its cost.
  let mine = F.mine(), U = F.units(mine.metric);
  const cost = c => { const i = st.cars.indexOf(c.id); return i < 0 ? F.cost(c, mine) : F.costs(st.cars.map(byId), mine)[i]; }, fuelCost = c => F.fuelCost(c, mine), perMile = c => F.perMile(c, F.forCar(mine, c), mine.years);
  const clean = l => [...new Set(l)].filter(byId).slice(0, 3);
  // The cars in an address. `honda-cr-v.us-sport-fwd` also names a version. Side by side, a car without one is the usual one, not the one this device saw last.
  const named = h => clean(h.split('--').map((t, i, l) => { const [id, v] = t.split('.'); if (byId(id) && (v || l.length > 1 && (!deep(id) || other(id)))) st.version[id] = v || ''; return id; }));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} }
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
    $('hall').classList.toggle('many', many); $('hall').classList.toggle('over', many && !!st.on.overlay); for (const k of ['views', ...TOOLS]) $(k).hidden = !many; $('add').hidden = !many || st.cars.length > 2; for (const k of ['size', 'parts']) $(k).hidden = many || !!face?.on; $('dim').hidden = !!face?.on; $(many ? 'foot' : 'hall').append($('tools')); // Side by side the tools stand under the cars, otherwise above the car, and only while it is the 3D one
  }

  // Figures count up when the car changes.
  let counting = 0;
  function count(root) {
    cancelAnimationFrame(counting); if (calm.matches) return;
    const els = [...root.querySelectorAll('[data-n]')].map(e => [e, +e.dataset.n, e.dataset.pre || '']), t0 = performance.now();
    const step = t => { const k = Math.min(1, Math.max(0, t - t0) / 900), e = 1 - (1 - k) ** 3; for (const [el, n, pre] of els) el.textContent = pre + (k === 1 ? n : Math.round(n * e)).toLocaleString('en-US'); if (k < 1) counting = requestAnimationFrame(step); };
    counting = requestAnimationFrame(step);
  }
  // Bars drawn again start from where they were, so a change shows as movement.
  function glide(where, was) {
    const bars = [...document.querySelectorAll(where)]; if (was.length !== bars.length || calm.matches) return;
    const to = bars.map(b => b.style.transform); bars.forEach((b, i) => { if (was[i] !== to[i]) { b.style.transition = 'none'; b.style.transform = was[i]; } }); document.body.offsetWidth; bars.forEach((b, i) => { b.style.transition = ''; b.style.transform = to[i]; });
  }
  // On a small phone a long name needs more room than the strip has: the note about turning, and the car, move up by as much. The line under the buttons (--cap) moves it too.
  function room() {
    const s = $('hall').querySelector('.strip'), one = SLIM.matches && st.cars.length === 1, first = $('hi').offsetWidth ? $('hi') : $('seat'), more = one ? Math.max(0, Math.round(s.getBoundingClientRect().top - first.getBoundingClientRect().top + 8)) : 0, cap = one ? parseFloat(getComputedStyle($('hall')).getPropertyValue('--cap')) || 0 : 0;
    $('hall').style.setProperty('--more', more + 'px'); hall?.set({ up: .07 + (more * .45 + cap * .5) / $('hall').clientHeight });
  }
  const SLIM = matchMedia('(max-width:760px)'); addEventListener('resize', () => room()); document.fonts?.ready.then(() => { if (st.cars.length) room(); });
  // The first screen is the car itself.
  function hello() {
    const cs = st.cars.map(byId), c = cs[0], solo = cs.length === 1, title = solo ? name(c) : cs.map(c => short(c) + (c.fuel === 'Hybrid' && c.base?.fuel === 'Gas' ? ' Hybrid' : '')).join(', ').replace(/, ([^,]*)$/, ' and $1');
    $('hi').innerHTML = solo ? `<button type="button" data-open="show" aria-haspopup="dialog" aria-label="${esc(title)}. Choose another car">${esc(title)}</button>` : esc(title); $('hi').style.setProperty('--long', title.length); $('onShow').innerHTML = solo ? `${title === short(c) ? '' : `<span>${esc(title.slice(0, -short(c).length)).trim()}&nbsp;</span>`}${esc(short(c))}` : 'The cars'; $('onShow').dataset.name = solo ? title.length > 15 ? short(c) : title : 'The cars';
    const seen = solo && deep(c.id) && Versions.seen(deep(c.id), (MEDIA[c.id]?.turn || MEDIA[c.id]?.photo)?.shows, deep(c.id).trims.find(t => t.id === c.version)?.name); // the trim in the photograph, where another one is chosen
    $('lead').innerHTML = !solo ? 'Shown at their real size.' : `<span class="yr"${c.trim.length > 21 ? ' data-long' : ''}>${c.year} </span>${deep(c.id) ? `<button type="button" class="ver" data-go="features" aria-label="${esc(c.trim)}, one of ${Versions.sale(deep(c.id)).length} trims. See them all">${esc(c.trim)}\u2060</button> ` : esc(c.trim) + ', '}<b>${usd(c.price)}</b> before delivery${seen ? `<span class="is">.</span> <span class="is">Shown: <a href="#${c.id}.${seen.id}">${esc(seen.name)}</a>, ${seen.price}</span>` : ''}`; $('hint').textContent = !solo || face?.real ? solo && face.turns ? 'Drag to turn it' : '' : rooms.hall === null ? 'This device can’t show the car in 3D. Every fact and comparison still works.' : face?.many ? '' : 'Drag to turn it';
    $('versusHim').innerHTML = `Compare<span> with <i>the </i>${esc(short(pair()[1]))}</span>`; $('versusHim').classList.toggle('long', short(pair()[1]).length > 12); $('keepIt').innerHTML = Shortlist.button(c.id, name(c)); Shortlist.paint($('keepIt')); if (solo) $('swatches').innerHTML = paintChips(); room();
    // Who made the pictures, in one line at the end of the page.
    const by = [...new Set([...new Set([...st.cars, ...pair().map(o => o.id)])].flatMap(id => [MEDIA[id]?.credit, ...Object.values(MEDIA[id]?.parts || {}).map(p => p.credit)]).filter(Boolean))]; $('credits').textContent = by.length ? F.whole(`Pictures: ${by.join('. ')}.`) : ''; $('credits').hidden = !by.length;
  }
  // Beside a photograph no paint is marked: a photograph has the paint it was taken in, and picking one shows it on the 3D car.
  const paintChips = () => {
    const c = byId(st.cars[0]), l = paintsOf(c), seen = face?.on, [paint, , adds, , note = ''] = l[st.paint[c.id]];
    return `<div>${l.map((p, i) => `<button type="button" data-paint="${i}" aria-pressed="${!seen && st.paint[c.id] === i}" style="--c:${esc(p[1])}" title="${esc(p[0])}" aria-label="${esc(p[0])}"></button>`).join('')}</div><span>${seen ? 'Pick a color to see it in 3D' : esc(paint) + (adds ? `, adds ${usd(adds)}${note}` : adds === null ? ', price not confirmed' : '')}</span>`;
  };
  // Two or three cars: each has its name, price and key numbers under it.
  function card(fresh) {
    const cs = st.cars.map(byId); if (cs.length < 2) { $('card').textContent = ''; return; } const dist = c => c.range ? mine.metric ? [Math.round(c.range * 1.609), 'km range'] : [c.range, 'mile range'] : c.mpg ? mine.metric ? [+(235.215 / c.mpg).toFixed(1), 'L/100 km'] : [c.mpg, 'mpg'] : null;
    // The better figure stands out, only where every car has one of the same kind and they differ.
    const lead = (all, low) => all.every(k => k && k[1] === all[0][1]) && new Set(all.map(k => k[0])).size > 1 ? Math[low ? 'min' : 'max'](...all.map(k => k[0])) : null, sets = [cs.map(c => [c.hp, 'hp']), cs.map(dist), cs.map(c => [c.seats, 'seats'])], tops = sets.map(s => lead(s, s[0]?.[1] === 'L/100 km')), cheap = lead(cs.map(c => [c.price, '']), true), best = on => on ? ' class="win"' : '';
    $('card').innerHTML = cs.map((c, i) => `<div class="entry"><h2><button type="button" data-solo="${i}" aria-label="Look closer at the ${esc(name(c))}">${esc(name(c))}<i aria-hidden="true"></i></button></h2><p class="price"><span data-n="${c.price}" data-pre="$"${best(c.price === cheap)}>${usd(c.price)}</span></p><p class="trim">${esc(`${c.year} ${c.trim}, ${c.fuel.toLowerCase()}`)}</p><button type="button" class="drop" data-off="${i}" aria-label="Remove the ${esc(name(c))}">Remove</button><div class="keys">${sets.map((s, k) => s[i] && `<div><b data-n="${s[i][0]}"${best(s[i][0] === tops[k])}>${s[i][0].toLocaleString('en-US')}</b><span>${s[i][1]}</span></div>`).filter(Boolean).join('')}</div></div>`).join('');
    if (fresh) count($('card'));
  }

  // One line of the comparison. `field` finds the source; `calc` explains a sum.
  const ROWS = [
    { t: 'Price before delivery', get: c => c.price, f: usd, best: 'low', field: 'price' },
    { t: 'Gas mileage', get: c => c.mpg, f: n => U.mpg(n), best: 'high', show: c => c.mpg, none: c => c.fuel === 'Electric' ? 'Uses no gas' : 'Not listed', field: 'mpg' },
    { t: 'Fuel or charging per year', get: fuelCost, f: usd, best: 'low', sub: c => c.kwh ? U.kwh(c.kwh) : U.mpg(c.mpg) + ' combined', field: 'mpg', calc: c => `${F.far(mine.miles, mine.metric)} a year at ${c.kwh ? `${U.kwh(c.kwh)} and ${mine.power}¢ per kWh` : `${U.mpg(c.mpg)} and ${F.pump(mine)}`}.` },
    { t: 'Electric range', get: c => c.range, f: n => U.dist(n), best: 'high', show: c => c.fuel === 'Electric', none: c => c.fuel === 'Electric' ? 'Not listed' : 'Uses gas', field: 'range' },
    { t: 'Horsepower', get: c => c.hp, f: n => n + ' hp', best: 'high', sub: c => [c.engine, DRIVE[c.drive]].filter(Boolean).join(', '), field: 'hp' },
    { t: 'Seats', get: c => c.seats, f: String, best: 'high', field: 'seats' },
    { t: 'Rear legroom', get: c => c.legR, f: n => U.len(n), best: 'high', field: 'legR' },
    { t: 'Cargo with seats up', get: c => c.cargo, f: n => U.vol(n), best: 'high', sub: F.cargoKind, field: 'cargo', show: c => c.cargo, none: c => c.type === 'Truck' ? 'Open bed, volume not listed' : 'Not listed' },
    { t: 'Towing, up to', get: c => F.tows(c).lb || null, f: n => U.lb(n), best: 'high', sub: c => !c.tow && F.tows(c).lb ? 'With an extra package' : '', none: c => F.tows(c).no ? 'Not made to tow' : 'Not listed', field: 'tow' },
    { t: 'Ground clearance', get: c => c.clearance ?? c.clear, f: n => U.len(n), best: 'high', field: 'clear' },
    { t: 'Length', get: c => c.len, f: n => U.len(n), sub: c => `${U.len(c.wid)} wide, ${U.len(c.hgt)} tall`, field: 'len' },
    { t: 'Basic warranty', get: c => c.warrantyBasic, f: String, show: c => c.warrantyBasic, field: 'warrantyBasic' },
    { t: 'Price in Canada', get: c => c.priceCA, f: n => 'C' + usd(n), show: c => c.priceCA, sub: c => c.priceCANote || '', field: 'priceCA' },
    { t: 'Loan payment per month', get: c => cost(c).pay, f: usd, best: 'low', calc: c => { const k = cost(c); return `${usd(k.drive)} (${['price', k.dest != null && 'delivery', k.tax != null && 'sales tax'].filter(Boolean).join(' + ')}) minus ${usd(mine.down)} down, over ${k.months} months at ${mine.apr}%.`; } },
    { t: 'Cost per mile to own', get: c => perMile(c)?.cents, f: n => n < 100 ? n + '¢' : '$' + (n / 100).toFixed(2), best: 'low', none: c => c.dest == null ? 'No delivery charge found yet' : 'Fuel use not listed yet', calc: c => { const k = perMile(c); return `${usd(k.all)} over ${mine.years} years and ${F.far(k.driven, mine.metric)}: ${k.parts.map(p => `${p[1]} ${usd(p[2])}`).join(', ')}. Lost value, insurance and upkeep are estimates.`; }, from: c => [c.own?.leftSrc, mine.miles !== F.BASE.miles && OWN?.wornSrc, c.own?.insuranceSrc || OWN?.insuranceSrc, OWN?.upkeepSrc].filter(Boolean) },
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
    // Fuel, the loan and the cost to own follow the visitor's numbers, which are changed beside the cost of these cars.
    const [a, b] = cs, miss = cs.some(c => F.fuelCost(c, mine) == null), said = [!miss && `${F.far(mine.miles, mine.metric)} a year`, !miss && cs.some(c => c.mpg) && `gas at ${F.pump(mine)}`, !miss && cs.some(c => c.kwh) && `power at ${mine.power}¢ per kWh`, `a ${mine.months}-month loan at ${mine.apr}% with ${usd(mine.down)} down`].filter(Boolean);
    $('rowsNote').innerHTML = `${F.whole(`The sums count ${Versions.and(said)}.`)} <a href="${beside(a, b, 'cost')}">Use your own numbers</a>`;
  }
  // A number that opens its receipt.
  const proof = (id, data, text, label) => `<button type="button" class="num" id="n${id}" ${data} aria-haspopup="dialog" aria-label="${esc(label)}: ${text}. Show the source">${text}</button>`;

  function glance() {
    const cs = shown(), out = F.gaps(cs, CARS, mine, U);
    $('glance').innerHTML = cs.map((c, i) => { const { good } = out[i]; return `<div><h3>Choose the\u00a0${esc(short(c))} if…</h3>${good.length ? `<ul class="why">${good.map(g => `<li>${g[2]} <span>${esc(g[0])} ${g[1]}</span></li>`).join('')}</ul>` : `<p>Its listed figures don’t lead ${cs.length > 2 ? 'either car' : 'the other car'} by much. Choose it for how it looks and drives.</p>`}</div>`; }).join('');
  }

  // Side by side works from any car: with one car on display, the other is a rival you can change.
  const pair = () => { const a = byId(st.cars[0]), b = byId(st.cars[1]) || byId(st.rival); return [a, b && b !== a ? b : F.rivals(a, CARS)[0] || CARS.find(c => c !== a)]; }, shown = () => st.cars.length > 1 ? st.cars.map(byId) : pair();
  // Each topic: its row in the table, which way is better, and the answer in words.
  const TOPICS = { Size: ['Length', 0, (w, d) => `The ${w} is ${d} longer.`], 'Back seats': ['Rear legroom', 1, (w, d) => `The ${w} has ${d} more legroom in the back.`], Trunk: ['Cargo with seats up', 1, (w, d) => `The ${w} has ${d} more space for your things.`], Engine: ['Horsepower', 1, (w, d) => `The ${w} has ${d} more.`], Gas: ['Gas mileage', 1, (w, d) => mine.metric ? `The ${w} uses less gas.` : `The ${w} goes ${d.replace(' mpg', '')} more miles on each gallon.`], Range: ['Electric range', 1, (w, d) => `The ${w} goes ${d} farther on a full battery.`], 'Off the road': ['Ground clearance', 1, (w, d) => `The ${w} sits ${d} higher.`], Towing: ['Towing, up to', 1, (w, d) => `The ${w} can tow ${d} more.`], Price: ['Price before delivery', -1, (w, d) => `The ${w} costs ${d} less to buy.`], 'Cost to own': ['Cost per mile to own', -1, (w, d) => `The ${w} costs about ${d} less a mile to own.`] };
  // The page about two cars: their own where they have one, or else compare/ with the two in its address.
  const usual = id => { const v = other(id); return !v ? id : v === OWN?.hybrids?.[id]?.version ? `${id}-hybrid` : ''; }, beside = (a, b, part) => { const k = [a, b].map(c => usual(c.id) || c.id), p = PAIRS.find(p => k.every(id => p.includes(id))); return p ? `compare/${p.join('-vs-')}/` + (part ? `#${part}` : '') : `compare/#${k.join('--')}` + (part ? `/${part}` : ''); };
  function versus(hold) {
    const [a, b] = pair(), at = t => ROWS.find(r => r.t === TOPICS[t][0]), known = t => t === 'Gas' && (a.kwh || b.kwh) || [a, b].every(c => at(t).get(c) != null) && !(t === 'Trunk' && F.cargoRow(a) !== F.cargoRow(b)), volts = a.kwh && b.kwh, fits = t => TOPICS[t] && t !== (volts ? 'Gas' : 'Range'); // Two electric cars compare their range, not their gas
    const topic = fits(st.topic) ? st.topic : [volts ? 'Range' : 'Gas', 'Back seats', 'Engine'].find(known) || 'Size', [title, way, words] = TOPICS[topic], k = ROWS.findIndex(r => r.t === title), r = ROWS[k], v = [a, b].map(r.get), other = (c, not) => CARS.filter(o => o !== not).sort((x, y) => name(x).localeCompare(name(y))).map(o => `<option value="${o.id}"${o === c ? ' selected' : ''}>${esc(name(o))}</option>`).join('');
    $('duelA').innerHTML = other(a, b); $('duelB').innerHTML = other(b, a);
    const trunk = title === 'Cargo with seats up', beds = trunk ? [a, b].filter(c => c.type === 'Truck') : [], kinds = trunk && F.cargoRow(a) !== F.cargoRow(b), miss = [a, b].filter((c, i) => v[i] == null), tie = v[0] != null && v[1] != null && r.f(v[0]) === r.f(v[1]), win = miss.length || kinds || tie ? null : (v[0] - v[1]) * (way || 1) > 0 ? a : b, gap = Math.abs(v[0] - v[1]);
    const say = title === 'Gas mileage' && (a.kwh || b.kwh) ? `The ${short(a.kwh ? a : b)} never needs gas.` : beds.length === 1 ? `The ${short(beds[0])} has an open bed instead of a trunk.` : beds.length && miss.length ? 'Both have an open bed instead of a trunk.' : miss.length ? `We don’t have this figure for the ${miss.map(short).join(' or the ')} yet.` : kinds ? 'These are measured differently, so there is no winner.' : tie ? 'It’s a tie.' : beds.length ? `The ${short(win)} has ${r.f(+gap.toFixed(1))} more room in its bed.` : words(short(win), r.f(+gap.toFixed(1)));
    $('duelSay').textContent = say; $('duelFig').innerHTML = [a, b].map((c, i) => `<div class="${way && win === c ? 'win' : ''}">${v[i] == null ? `<b class="none">${r.none ? r.none(c) : 'Not listed'}</b>` : proof(`d-${i}`, `data-row="${k}" data-car="${c.id}"`, esc(r.f(v[i])), `${title}, ${name(c)}`)}<span>${esc(short(c))}${kinds ? `, ${F.cargoKind(c)}` : ''}</span></div>`).join('');
    const known3 = [a, b].filter(c => MEDIA[c.id]?.solid), told = [a, b].filter(c => MEDIA[c.id]?.credit);
    $('duelNote').textContent = F.whole(`${[a, b].map(c => `${c.year} ${short(c)} ${c.trim}`).join(' and ')}. ${told.map(c => MEDIA[c.id].credit + '. ').join('')}${told.length > 1 ? '' : told.length ? 'The other car is drawn at real size, not the real styling.' : 'Both cars are drawn at real size, not the real styling.'}`);
    $('topics').innerHTML = Object.keys(TOPICS).filter(fits).map(t => `<button type="button" id="t-${t.replace(/ /g, '')}" data-topic="${t}" aria-pressed="${t === topic}">${t === 'Trunk' && a.type === 'Truck' && b.type === 'Truck' ? 'Bed' : t}</button>`).join('');
    $('both3d').hidden = !!known3.length; $('both3d').textContent = st.cars.length > 1 ? 'See them in the showroom' : 'Put both in the showroom'; $('full').href = beside(a, b);
    const cars = a.id + b.id; if (versus.shown !== cars) { versus.shown = cars; $('duelPic').innerHTML = [a, b].map(c => `<span>${still(c, '(max-width:760px) 86vw, (max-width:1320px) 67vw, 880px')}</span>`).join(''); }
    if (!hold) { const t = $('topics'), p = t.querySelector('[aria-pressed=true]'); if (p) t.scrollLeft = p.offsetLeft - t.clientWidth / 2 + p.offsetWidth / 2; }
  }
  function rival(id, at = 1) { if (st.cars.length > 1) { const l = [...st.cars]; l[at] = id; change(l, st.slot); return; } if (at) { st.rival = id; hello(); numbers(); glance(); versus(); save(); } else { if (!st.rival) st.rival = pair()[1].id; change([id], 0); } }

  // The way on: what helps to decide stands on a car's own page. Each question has its first answer here, for the trim on show.
  const SAY = JSON.parse($('told').textContent), YEARS = { 5: 'five', 7: 'seven', 10: 'ten' }, near$ = n => usd(Math.round(n / 100) * 100);
  function leads() {
    const cs = st.cars.map(byId), [a, b] = cs, two = cs.length === 2, all = c => [`All about the ${short(c)}`, SAY[c.id].v, `cars/${c.id}/`], ks = cs.map(perMile), over = `over ${YEARS[mine.years]} years`; let l = cs.map(all);
    if (two) { const d = ks.every(Boolean) && ks[0].all - ks[1].all; l = [['Which one is for you?', 'What each does better, line by line.', beside(a, b)], ['Which costs less to own?', d === false ? 'One figure isn’t published yet.' : Math.abs(d) < F.LEAD.own ? `About the same ${over}.` : `The ${short(d < 0 ? a : b)}, by about ${usd(F.apart(ks[0].all, ks[1].all))} ${over}.`, beside(a, b, 'cost')], ...l]; }
    if (cs.length < 2) {
      const at = `cars/${a.id}/`, sold = deep(a.id) ? Versions.sale(deep(a.id)) : [], on = a.version ? `/${a.version}` : '', [k] = ks, award = a.iihs?.replace(/ if .*/, '');
      l = [['Should you buy it?', SAY[a.id].v, `${at}#verdict`], sold.length > 1 && ['Which trim?', `${sold.length} trims, from ${usd(sold[0].price)} to ${usd(sold.at(-1).price)}.${SAY[a.id].p}`, `${at}#which${on}`],
        ['What does it cost to own?', k ? `About ${near$(k.all)} ${over}.` : `About ${usd(cost(a).pay)} a month for the loan.`, `${at}#cost${on}`],
        ['How safe is it?', F.but(a.tests?.ratings) ? `${a.stars ? `${a.stars} of 5 stars` : 'No overall rating yet'}${F.but(a.tests.ratings)}.` : a.stars ? `${a.stars} of 5 stars from the US government${award ? `, and the ${award} award` : ''}.` : award ? `The ${award} award. No overall government rating yet.` : 'No overall government rating yet.', `${at}#safety`], ['What do owners report?', SAY[a.id].o, `${at}#owners`]].filter(Boolean);
    }
    $('afterH').textContent = cs.length < 2 ? `Before you buy the ${short(a)}` : 'Before you pick one'; $('leads').innerHTML = l.map(([q, s, to]) => `<li><a href="${to}"><b>${esc(q)}</b><span>${F.whole(esc(s))}</span></a></li>`).join('');
    // Beside the trims of the features part: the ticks that find the cheapest one.
  }

  // Receipts: where a number comes from.
  const link = u => { try { const l = new URL(u); return l.protocol === 'https:' ? `<li><a href="${esc(u)}">${esc(l.hostname.replace('www.', ''))}</a></li>` : ''; } catch { return ''; } };
  function receipt(b) {
    const c = byId(b.dataset.car), r = ROWS[b.dataset.row], { field } = r;
    let from = c.src, how = r.calc?.(c) || '';
    if (field === 'priceCA') { from = [c.priceCASrc]; how = c.priceCANote ? `This price is for: ${c.priceCANote}.` : ''; }
    if (field === 'warrantyBasic') { from = [c.warrantySrc]; how = c.warrantyPower ? `Engine and transmission: ${c.warrantyPower}.` : ''; }
    if (!field) from = [...c.src, c.destSrc, ...(r.from?.(c) || [])];
    const links = [...new Set(from.filter(Boolean))].map(link).join('');
    $('rcp').innerHTML = `<p class="rt">${esc(r.t)}</p><p class="rv">${esc(b.textContent)}</p><p>${esc(`${c.year} ${name(c)} ${c.trim}`)}</p>${how ? `<p>${esc(how)}</p>` : ''}<h3>${r.calc ? 'Figures from' : 'Source'}</h3>${links ? `<ul>${links}</ul>` : '<p>Source page not recorded yet.</p>'}<p>Checked ${esc(F.day(c.checked) || 'December 2026')}.</p>${c.note && !['priceCA', 'warrantyBasic'].includes(field) ? `<p>Note: ${esc(c.note)}.</p>` : ''}`;
    $('receipt').showModal();
  }

  function units() { U = F.units(mine.metric); $('metric').textContent = mine.metric ? 'Use US units' : 'Use metric units'; }

  const toHall = () => scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });

  // Two rooms answer to the same calls: the studio shows one car that is solid 3D (`solid` in data/media.json), the drawn hall shows every other car and any pair.
  const rooms = {};
  function enter() {
    const kind = st.cars.length === 1 && MEDIA[st.cars[0]]?.solid && rooms.studio !== null ? 'studio' : 'hall', was = hall;
    if (rooms[kind] === undefined) try { rooms[kind] = (kind === 'studio' ? Studio : Showroom).open($('stage'), { onFrame: labels }); } catch (e) { console.warn(e); rooms[kind] = null; if (kind === 'studio') return enter(); }
    hall = rooms[kind]; hall?.dark(dim); if (was && was !== hall) { was.ride(null); was.rest(true); hall?.rest(false); } document.documentElement.dataset.room = kind; return was !== hall;
  }
  // The solid car's paints are known by name. One with a black roof goes by the name of its body.
  const coat = (id, solid) => { const l = paintsOf(byId(id)), [n, hex, , roof] = l[st.paint[id]] || l[0]; return { paint: solid ? n.replace(/ with black roof$/, '') : hex, hex, extra: { roof, seat: seatsOf(byId(id))[st.seat[id] || 0]?.hex } }; };
  // Stage: photographs of the real car if we have them (js/face.js), a full turn of photos if this car has that, else a 3D model.
  async function display(first) {
    const c = byId(st.cars[st.slot]), spin = st.cars.length === 1 && MEDIA[c.id]?.spin; photo?.remove(); photo = null; $('flatPic')?.remove(); due = true;
    if (face.set()) { stand.mark(face.day); setTimeout(() => { if (face.on) { hall?.rest(true); stand.set(); } }, 300); park(true); return; } // The 3D car stops once it has faded out
    if (spin?.length) { photo = new Image(); photo.className = 'photo'; photo.alt = `${name(c)}, turning view`; photo.src = spin[0]; $('stage').append(photo); spin.forEach(u => { new Image().src = u; }); }
    return build(first);
  }
  // The 3D car. While a photograph has the screen it stays unseen, and is only made once the garage further down comes near.
  async function build(first) {
    due = false; const c = byId(st.cars[st.slot]), spin = st.cars.length === 1 && MEDIA[c.id]?.spin, waits = face.on, moved = enter(); hall?.rest(waits);
    if (!hall) { document.documentElement.classList.add('flat'); if (face.real) { face.go('front'); return; } }
    if (hall?.solid) {
      const id = st.cars[0]; apply(); try { await hall.cars([{ id, spec: c, solid: MEDIA[id].solid, ...coat(id, true) }]); } catch (e) { console.warn(e); hall.rest(true); rooms.studio = null; hall = null; return display(first); }
      if (st.cars[0] !== id || !hall?.solid) return; park(true); stand?.set(); if (moved) hall.start(true); face.turned();
    } else if (hall) {
      const list = await Promise.all(st.cars.map(async id => { const s = byId(id), { solid, model: url } = MEDIA[id] || {}; let model = null; try { model = solid ? await Showroom.solid(solid) : url ? await Showroom.model(url, s) : null; } catch { console.warn('Could not load the 3D model for ' + id); } return { id, spec: s, ...coat(id, !!model?.solid), model }; }));
      if (list.map(l => l.id).join() !== st.cars.join()) return;
      apply(); await hall.cars(list, face.real || first && list.length > 1); $('stage').classList.toggle('real', !!spin?.length); park(!waits); stand?.set(); if (moved) hall.start(true);
      requestAnimationFrame(() => requestAnimationFrame(() => face.turned()));
    } else { $('flatPic')?.remove(); face.turned(); if (!spin?.length) $('stage').insertAdjacentHTML('afterbegin', `<div id="flatPic">${st.cars.map(id => `<span>${still(byId(id), '100vw')}</span>`).join('')}</div>`); } // Without 3D the car's picture stands in the same room
  }
  function apply() { hall?.set({ overlay: !!st.on.overlay && st.cars.length > 1 }); room(); }
  // Puts labels at their points without letting them overlap. A label with no name is hidden.
  function layout(host, tags, want) {
    while (tags.length < want.length) { const d = document.createElement('div'); d.className = 'tag'; host.append(d); tags.push(d); }
    const Wd = host.clientWidth, Hd = host.clientHeight, used = [];
    tags.forEach((t, i) => { t.hidden = !want[i]; if (!want[i]) return; const [[x0, y0], text, dy, tone = ''] = want[i]; t.dataset.tone = tone; if (t.textContent !== text) { t.textContent = text; t.w = 0; } const w = t.w ||= t.offsetWidth, x = Math.min(Wd - w - 6, Math.max(6, x0 - w / 2)); let y = Math.min(Hd - 32, Math.max(4, y0 + dy)); for (let k = 0; k < 6; k++) { const hit = used.find(u => x < u[0] + u[2] + 6 && u[0] < x + w + 6 && Math.abs(y - u[1]) < 32); if (!hit) break; y = hit[1] + (dy < 0 && hit[1] > 40 ? -33 : 33); } used.push([x, y, w]); t.style.transform = `translate(${x}px,${y}px)`; });
  }
  function labels(project, items, { yaw, eye }) {
    const want = [], sizes = stand?.on ? stand.sized && stand.still : st.on.measure && items.length > 1; if (!face.on) stand?.mark();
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

  // Garage check. Sizes are kept in inches. The last number says which of the four checks in F.fit a size decides.
  const DIMS = [['len', 'Length inside', 180, 336, 0], ['wid', 'Width inside', 102, 336, 3], ['doorW', 'Door width', 84, 216, 1], ['doorH', 'Door height', 72, 120, 2]], gTags = [];
  const parked = () => st.both && st.cars.length === 2 ? st.cars.map(byId) : [byId(st.cars[st.slot])];
  const roomy = g => { const l = [g.wid, g.len].map(n => mine.metric ? (n * .0254).toFixed(1) + ' m' : U.room(n)); return (l.every(t => /^[\d.]+ \w+$/.test(t)) ? [l[0].replace(/ .*/, ''), l[1]] : l).join(' by '); };
  // Three garages to tap, from above and at one scale, each with the car in it and its answer. They are drawn again only when the car or its paint changes. The cars come in once the part is near (data/top.json has their sizes from above).
  let plans = null, planned = '';
  function bays(cs) {
    const pics = plans ? cs.map(c => top(c, plans)) : [], key = JSON.stringify([cs.map(c => c.id), pics.map(p => p.src), mine.metric]);
    if (key !== planned) { planned = key; $('presets').innerHTML = F.GARAGES.map(([t, g], i) => { const r = F.fit(cs, g, U); return `<button type="button" id="gp${i}" data-garage="${i}" data-level="${r.level}">${Garage.plan(g, cs, pics, r.each)}<b>${t.replace(' one-car', '')}</b><span>${roomy(g)}</span><em>${r.level === 2 ? 'Fits' : r.word}</em></button>`; }).join(''); }
    F.GARAGES.forEach(([, g], i) => $('gp' + i).setAttribute('aria-pressed', DIMS.every(([k]) => g[k] === st.garage[k])));
  }
  new IntersectionObserver((e, me) => { if (!e[0].isIntersecting) return; me.disconnect(); get('data/top.json').then(j => { plans = j; if (st.cars.length) bays(parked()); }, () => {}); }, { rootMargin: '900px 0px' }).observe($('garage'));
  function garage() {
    const g = st.garage, cs = parked(), res = F.fit(cs, g, U), says = res.checks.filter((c, i) => res.level === 2 ? !(i % 3) : c[0] === res.level).map(c => c[1]); bays(cs);
    for (const [k, , lo, hi, i] of DIMS) { const [level, text] = res.checks[i]; $('g-' + k).value = g[k]; $('g-' + k).setAttribute('aria-valuetext', U.room(g[k])); $('g-' + k).style.setProperty('--p', (g[k] - lo) / (hi - lo) * 100 + '%'); $('o-' + k).textContent = U.room(g[k]); $('w-' + k).textContent = text; $('w-' + k).dataset.level = level; }
    $('bothL').hidden = st.cars.length !== 2; $('both').checked = st.both; $('bothT').textContent = 'Park both cars side by side'; $('gOwnIs').textContent = roomy(g);
    $('gVerdict').dataset.level = res.level; $('gVerdict').textContent = res.word; $('gWhy').innerHTML = F.whole(esc(says.join('. ') + '.'));
    const by = [3, 2, 1, 0].map(k => CARS.filter(c => F.fit([c], g).rank === k)); $('gWhoIs').textContent = `${CARS.length - by[3].length} of ${CARS.length}${by[2].length ? `, ${by[2].length} very tight` : ''}`;
    $('gAll').innerHTML = ['Fit with room', 'Snug', 'Very tight', 'Don’t fit'].map((t, i) => by[i].length ? `<div data-level="${[2, 1, 1, 0][i]}"><h3>${t} <span>${by[i].length}</span></h3><p>${by[i].map(c => `<button type="button" id="gc-${c.id}" data-park="${c.id}" aria-pressed="${cs.includes(c)}">${esc(short(c))}</button>`).join('')}</p></div>` : '').join('');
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
    if (framed) return ''; const [id] = ids, v = ids.length === 1 && other(id); if (ids.length === 1) return new URL(`cars/${id}/` + (v ? `#which/${v}` : ''), root).href;
    // Several cars: the page about the two of them, or the showroom with every version that isn't the usual one.
    const p = PAIRS.find(p => p.length === ids.length && ids.every(id => p.includes(usual(id)))); return new URL(p ? `compare/${p.join('-vs-')}/` : '#' + spelled(ids), root).href;
  }
  let mark; const logo = () => mark ??= new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'icons/logo-on-dark.svg'; });
  async function picture(ids = st.cars) {
    if (due) await build(); const cs = ids.map(byId), c = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 });
    try { await Promise.all([document.fonts.load('450 44px "GM Sans"'), document.fonts.load('420 24px "GM Sans"')]); } catch {}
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

  function all(fresh) { st.cars = clean(st.cars); st.slot = Math.min(st.slot, st.cars.length - 1); dress(); setHash(); units(); slots(); hello(); card(fresh); numbers(); glance(); garage(); versus(); leads(); gets?.draw(); save(); const on = byId(st.cars[st.slot]), two = st.cars.length > 1; $('facts').href = $('factsGo').href = `cars/${on.id}/`; $('factsGo').textContent = two ? `${short(on)} facts` : 'All its facts'; $('facts').hidden = two; reel?.draw(); sized?.draw(); tabs.forEach(t => { const s = $(t.dataset.go); if (s) t.hidden = s.hidden; }); }
  // Another version of a car takes its place everywhere on the page.
  function wear(id, v) { const from = document.activeElement?.id; if (byId(id).version === v) { gets.draw(); save(); return; } version(id, v); all(); display(); ex.draw(); $(from)?.focus({ preventScroll: true }); }
  // A car that isn't in the version asked for yet.
  const worn = id => deep(id) && st.version[id] !== byId(id).version;
  async function change(list, slot) { st.cars = clean(list); await Promise.all(st.cars.map(load)); for (const id of st.cars.filter(worn)) version(id, st.version[id]); st.slot = Math.max(0, Math.min(slot, st.cars.length - 1)); all(true); ex?.draw(); display(); }
  function pick(id) { const at = st.cars.indexOf(id); if (at >= 0) { st.slot = at; all(true); return; } const l = [...st.cars]; l[st.slot] = id; change(l, st.slot); }

  document.addEventListener('click', e => {
    const dlg = e.target.closest('dialog'); if (dlg) { const r = dlg.getBoundingClientRect(); if (e.target.closest('[data-close]') || e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) { dlg.close(); return; } }
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, id = b.id, smooth = calm.matches ? 'auto' : 'smooth';
    if (d.row != null) { receipt(b); return; }
    if (d.wear) { wear(st.cars[st.slot], d.wear); return; }
    if (d.part) { explore(d.part, d.for); return; }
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
    else if (d.paint) { const c = st.cars[d.of ?? st.slot]; st.paint[c] = +d.paint; st.chose[c] = true; if (face.on) { save(); gets?.draw(); face.go('3d'); $('swatches').querySelector(`[data-paint="${d.paint}"]`).focus({ preventScroll: true }); return; } card(); save(); $('swatches').innerHTML = paintChips(); display(); gets?.draw(); }
    else if (d.go === 'top') toHall();
    else if (d.go) $(d.go).scrollIntoView({ behavior: smooth });
    else if (id === 'dim') { dim = !dim; b.textContent = dim ? 'Lights on' : 'Lights off'; hall?.dark(dim); }
    else if (id === 'size') { const on = !stand.sized; stand.size(on); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Hide size' : 'Show size'; }
    else if (id === 'parts') { b.setAttribute('aria-pressed', $('hall').classList.toggle('named')); ex.name(); }
    else if (id === 'both3d') { if (st.cars.length < 2) change(pair().map(c => c.id), 0).then(toHall); else toHall(); }
    else if (id === 'metric') { mine.metric = !mine.metric; F.keep(mine); all(); apply(); }
    else if (id === 'share') { share(); return; }
    else if (id === 'copy') { navigator.clipboard.writeText($('link').value).then(() => { b.textContent = 'Copied'; }, () => { $('link').select(); b.textContent = 'Copy it by hand'; }); setTimeout(() => { b.textContent = 'Copy link'; }, 2500); return; }
    else if (id === 'add') { chooser(true); return; }
    else if (TOOLS.includes(id)) { st.on[id] = !st.on[id]; if (id === 'overlay' && st.on.overlay) hall?.view(...VIEWS.side); slots(); apply(); save(); }
    else if (d.view) hall?.view(...VIEWS[d.view]);
    else if (d.solo) change([st.cars[d.solo]], 0).then(toHall);
    if (id) $(id)?.focus({ preventScroll: true });
  });
  addEventListener('pageshow', e => { if (e.persisted) { mine = F.mine(); all(); apply(); } });
  $('duelA').addEventListener('change', e => rival(e.target.value, 0)); $('duelB').addEventListener('change', e => rival(e.target.value));
  for (const [k] of DIMS) $('g-' + k).addEventListener('input', e => { st.garage[k] = +e.target.value; park(); save(); });
  $('both').addEventListener('input', e => { st.both = e.target.checked; park(true); save(); });
  // `#<car>/xray` and, for a car we have photographs of from every seat, `#<car>/inside/<seat>/<thing>` open on the first screen. Every other name is a part of the page.
  const onStage = p => p === 'xray' || p === 'inside' && st.cars.length === 1 && !!MEDIA[st.cars[0]]?.walk;
  addEventListener('hashchange', () => { const [h, p, x, y] = location.hash.slice(1).split('/'), to = p !== ex.part && moved(location.hash); if (to) { location.href = to; return; } const l = named(h); const go = () => { asked(l[0], p, x); if (p === 'features' && y) gets.show(y); if (onStage(p)) { toHall(); face.go(p, x && [x, y]); } else if (p && p !== ex.part && !toSection(p)) explore(p); }; l.length && (l.join() !== st.cars.join() || l.some(worn)) ? change(l, 0).then(go) : go(); });

  // The section bar marks where you are.
  const tabs = [...document.querySelectorAll('.jump [data-go]')], spy = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) tabs.forEach(t => { const on = t.dataset.go === (e.target.id === 'hall' ? 'top' : e.target.id); on ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'); if (on) { const bar = t.parentNode; bar.scrollTo({ left: t.offsetLeft - bar.clientWidth / 2 + t.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } }); }, { rootMargin: '-45% 0px -54%' });
  for (const id of ['hall', 'outside', 'inside', 'numbers', 'features', 'garage', 'compare', 'after']) spy.observe($(id));

  // `#toyota-rav4/garage` opens that part of the page.
  // `#toyota-rav4/features/us-xse` puts that trim on, and one more word shows a single feature on it.
  // Parts that stand on the car's own page now (`/which`, `/money`, `/safety`) go there before this page loads: `moved` in tools/build-pages.mjs.
  function asked(id, part, words, first) {
    const d = part === 'features' && words && deep(id); if (!d) return; const t = Versions.sale(d).find(o => o.id === words);
    if (first) version(id, t?.id || st.version[id]); else wear(id, t?.id || byId(id).version);
  }
  // `#toyota-rav4/cargo` shows that picture.
  const toSection = id => { const box = reel.to(id, 'instant') || sized.part(id) || ['outside', 'inside', 'numbers', 'features', 'garage', 'compare'].includes(id) && $(id); if (!box || box.hidden) return false; box.scrollIntoView({ behavior: 'instant' }); return true; };

  // The sheet tells about one car: with several on display the one it was asked for, or else the one chosen last. The stage with the numbers follows, so both show the same part when it closes.
  function explore(id, who) { const at = st.cars.indexOf(who); if (at >= 0 && at !== st.slot) { st.slot = at; all(true); } ex.go(id); }

  async function start(saved) {
    if (self.moved(location.hash)) return; // On its way to the car's own page
    try { let crash; const or = (f, none) => get(`data/${f}.json`).catch(() => none); [CARS, MEDIA, RECALLS, OWN, PAIRS, crash, deepIds] = await Promise.all([get('data/cars.json'), or('media', {}), or('recalls', null), or('ownership', null), or('pairs', []), or('crash', null), or('deep/index', [])]); F.owned(CARS, OWN); F.crashed(CARS, crash); } catch { $('card').innerHTML = '<h2>The cars could not be loaded</h2><p>Check your connection and reload the page.</p>'; return; }
    let old = saved; if (!old?.cars) try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (old?.cars) { for (const k in st) if (old[k] != null) st[k] = old[k]; st.garage = { ...F.GARAGES[1][1], ...Object.fromEntries(DIMS.map(([k, , lo, hi]) => [k, Math.min(hi, Math.max(lo, +st.garage?.[k] || F.GARAGES[1][1][k]))])) }; }
    const [hc, hp, hw, hx] = location.hash.slice(1).split('/'), h = named(hc); if (h.length) { st.cars = h; st.slot = 0; }
    st.cars = clean(st.cars); if (!st.cars.length) st.cars = [byId($('hall').dataset.first)?.id || CARS[0].id];
    await Promise.all(st.cars.map(load)); asked(st.cars[0], hp, hw, true);
    $('src').innerHTML = CARS.map(c => `<li>${esc(name(c))}: ${c.src.filter(u => /^https:\/\//.test(u)).map(u => `<a href="${esc(u)}">${esc(new URL(u).hostname.replace('www.', ''))}</a>`).join(', ')}</li>`).join('');
    face = Face.open({ $, esc, car: () => st.cars.length === 1 ? byId(st.cars[0]) : null, media: id => MEDIA[id], solids: () => rooms.hall !== null, drawn(c) { const d = deep(c.id), h = d && c.fuel === 'Hybrid' && c.base && c.base.fuel !== 'Hybrid' && c.base.ownHybrid?.version, t = h ? { id: h } : d && c.base && (Versions.match(d, c.base) || Versions.like(d, c.base)); return { id: h ? `${c.id}-hybrid` : c.id, trim: t ? Explore.variant(c.base, d, t.id).trim : (c.base || c).trim }; }, changed() { slots(); hello(); display(); }, fit: () => room() });
    if (!face.on) { enter(); if (!hall) document.documentElement.classList.add('flat'); }
    bay = Garage.open($('gStage'), { stage(...a) { if (due) { build(); return null; } return hall?.stage(...a); } }, gLabels);
    ex = Explore.open({ $, esc, hall: () => hall, car: () => byId(st.cars[st.slot]), cars: () => CARS, deep, units: () => U, fuel: fuelCost, mile: perMile, years: () => mine.years, recalls: c => F.recallLine(c, RECALLS), photo: id => MEDIA[st.cars[st.slot]]?.parts?.[id], paints: paintsOf, seats: seatsOf, seat: c => st.seat[c.id] || 0, pickSeat(i) { const id = st.cars[st.slot]; st.seat[id] = i; save(); display(); ex.draw(); $('seat' + i)?.focus({ preventScroll: true }); },
      trim: v => wear(st.cars[st.slot], v), moved(id) { setHash(); if (id) reel.to(id, 'instant') || sized.part(id); } });
    stand = Podium.open({ $, calm, hall: () => hall, car: () => byId(st.cars[0]), solo: () => st.cars.length === 1 && !photo && !face.on });
    reel = Reel.open({ $, esc, calm, car: () => byId(st.cars[st.slot]), facts: id => ex.brief(id), photos: c => MEDIA[c.id]?.parts, around: c => MEDIA[c.id]?.around, spec: key => ex.figure(key) });
    // The car's numbers on the car itself, for the version that is on show (js/size.js)
    sized = Size.hall({ box: $('numbers'), get: () => get('cars/sizes.json'), cars: () => st.cars.map(byId), car: () => byId(st.cars[st.slot]), deep, units: () => U, gas: () => mine.gas, power: () => mine.power, parts: () => ['power', 'lights', 'wheels', 'front-seats', 'screen', 'safety'].map(id => ex.brief(id)).filter(Boolean).map(p => [p.id, p.name]) });
    for (const id of ['numbersPick', 'numbersPick2']) $(id).addEventListener('change', e => wear(e.target.dataset.of, e.target.value));
    gets = Gets.open({ $, esc, calm, deep, car: () => st.cars.map(byId).find(c => deep(c.id)), units: () => U, use: wear, top, ready(c, sizes) { const own = c && !MEDIA[c.id]?.top && sizes[c.id]; return own?.open && Promise.race([mix(c, own).catch(() => {}), new Promise(r => setTimeout(r, 2500))]); } });
    all(true); document.documentElement.classList.add('set'); if (hp === 'features' && hx) gets.show(hx);
    try { await Promise.race([document.fonts.load('600 100px "GM Sans"'), new Promise(r => setTimeout(r, 1500))]); } catch {}
    const view = onStage(hp); if (view) face.go(hp, hw && [hw, hx]); const shown = display(true); hall?.start(true); shown.then(() => { if (hp && !view && !toSection(hp)) explore(hp); }); ex.draw();
    // The line that says how to move goes away once you have.
    const moved = () => { $('hall').classList.add('touched'); for (const [on, n] of [[$('stage'), 'pointerdown'], [$('stage'), 'keydown'], [window, 'scroll']]) on.removeEventListener(n, seen); }, seen = e => { if (e.type !== 'scroll' || scrollY > 80) moved(); }; for (const [on, n] of [[$('stage'), 'pointerdown'], [$('stage'), 'keydown'], [window, 'scroll']]) on.addEventListener(n, seen, { passive: true });
    window.carSite = { picture, get hall() { return hall; }, stand, reel, sized, show: (ids, paint = {}) => { st.paint = { ...paint }; change(ids, 0); }, still: (id, y, p, w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); hall.still(id, y, p, c); return c; }, ready: ids => !!hall && ids.every(byId) && !hall.busy() }; // For tools/make-pictures.mjs
  }
  window.claude?.hot?.snapshot?.(() => st);
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
