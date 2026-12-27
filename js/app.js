// The showroom page: choosing cars, the numbers, garage check, sharing and saved settings.
{
  const F = Facts, { usd, name, short, DRIVE } = F, $ = id => document.getElementById(id), KEY = 'car-showroom-v2';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const PAINTS = [['Glacier white', '#eef1f2'], ['Liquid silver', '#8d979e'], ['Deep black', '#0c0e11'], ['Signal red', '#c20d18'], ['Electric blue', '#0b4fd0'], ['Copper', '#b3541e']];
  const VIEWS = [['Front quarter', .72, .085], ['Front', Math.PI / 2, .06], ['Driver side', 0, .04], ['Rear quarter', -.75, .12], ['Rear', -Math.PI / 2, .08], ['Passenger side', Math.PI, .04], ['Low front', 1.02, .012], ['Overhead', .001, 1.42]];
  const FIELDS = ['miles', 'gas', 'power', 'down', 'apr', 'months', 'tax', 'insurance', 'max', 'type', 'fuel', 'seats'], TOOLS = ['open', 'lights', 'measure', 'spin', 'line', 'overlay'];
  let film = 0, before = null; // Tour in progress, and the tools to restore after it
  let CARS = [], MEDIA = {}, RECALLS = null, OWN = null, PAIRS = [], hall = null, bay = null, trip = null, tags = [], shotJob = 0, photo = null;
  let st = { cars: [], slot: 0, paint: {}, chose: {}, version: {}, seat: {}, on: { spin: true }, f: {}, view: 0, wants: [], rival: '', topic: '', sort: 'name', years: 5, metric: false, garage: { ...F.GARAGES[1][1] }, both: false, fits: false };

  // Deep files hold every version, color and spec of a car. The version on display takes the car's place in CARS, so every sum follows it.
  const DEEP = {}; let deepIds = [], ex = null, back = 0;
  const load = id => DEEP[id] ??= deepIds.includes(id) ? get(`data/deep/${id}.json`).then(d => { DEEP[id] = d; version(id, st.version[id]); }, () => { DEEP[id] = null; }) : null;
  const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.json(); };
  const deep = id => DEEP[id]?.trims ? DEEP[id] : null;
  function version(id, v) {
    const i = CARS.findIndex(c => c.id === id), d = deep(id); if (i < 0 || !d) return; const old = CARS[i], base = old.base || old, own = d.trims.filter(t => t.country !== 'CA'), t = own.find(t => t.id === v) || own.find(t => t.price === base.price && base.trim.startsWith(t.name)) || own[0];
    const was = paintsOf(old)[st.paint[id]]?.[0]; CARS[i] = Explore.variant(base, d, t.id); st.version[id] = t.id; const l = paintsOf(CARS[i]), k = l.findIndex(p => p[0] === was || p[0].startsWith(was + ' with')); if (st.paint[id] != null) st.paint[id] = k >= 0 ? k : Math.min(st.paint[id], l.length - 1); if (st.seat[id] >= seatsOf(CARS[i]).length) st.seat[id] = 0;
  }
  // Real paint names where the car's file has them, otherwise our own six.
  const paintsOf = c => { const l = c.version && deep(c.id)?.colors?.filter(p => p.country !== 'CA' && p.trims.includes(c.version)); return l?.length ? l.map(p => [p.name, p.hex, p.adds, p.roof]) : PAINTS; };
  const seatsOf = c => (c.version && deep(c.id)?.interiors?.filter(s => s.country !== 'CA' && s.trims.includes(c.version))) || [];

  const byId = id => CARS.find(c => c.id === id);
  const num = id => Math.max(0, parseFloat($(id).value) || 0);
  let U = F.units(false);
  const miles = () => st.metric ? num('miles') / 1.609 : num('miles'), gallon = () => st.metric ? num('gas') * 3.785 : num('gas');
  const money = () => ({ miles: miles(), gas: gallon(), power: num('power'), down: num('down'), apr: num('apr'), months: Math.max(1, num('months')), tax: $('tax').value.trim() === '' ? null : num('tax'), insurance: $('insurance').value.trim() === '' ? null : num('insurance') });
  const cost = c => { const i = st.cars.indexOf(c.id); return i < 0 ? F.cost(c, money()) : F.costs(st.cars.map(byId), money())[i]; }, fuelCost = c => F.fuelCost(c, money());
  const clean = l => [...new Set(l)].filter(byId).slice(0, 3);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function save() { st.f = { ...Object.fromEntries(FIELDS.map(k => [k, $(k).value])), metric: st.metric }; try { localStorage.setItem(KEY, JSON.stringify(film ? { ...st, on: before } : st)); } catch {} }
  // The address names the cars on display, so a copied link opens the same view.
  // While exploring a car that has photos, the photo of the open part stands in for the drawn car.
  function partPhoto() {
    const box = $('partPhoto'), r = ex?.part && st.cars.length === 1 && MEDIA[st.cars[0]]?.ride, p = r && (r.parts?.[ex.part] || r[{ ownership: 'end', versions: 'end', outside: 'start' }[ex.part] || ex.part]), root = hall?.model()?.root;
    $('hall').classList.toggle('pictured', !!p); box.hidden = !p; if (part3?.cam && !(p?.cam && p.depth)) { hall?.guests([]); if (!trip?.on) hall?.ride(null); } if (root && (p || box.dataset.on)) root.visible = !p; box.dataset.on = p ? 1 : ''; if (!p) { part3 = null; return; } const src = p.colors && trip?.paint ? trip.paint : p.src;
    part3d(p.depth ? { ...p, src, shade: 0 } : null); box.className = p.cut ? 'cut' : 'full'; box.innerHTML = `<img src="${esc(src)}" alt="${esc(p.alt || '')}"${p.cut ? '' : ` style="object-position:${p.x ?? 50}% ${p.y ?? 50}%"`}><a target="_blank" rel="noopener" href="${esc(p.link || '#')}">${esc(p.credit || `Photo: ${p.by}, ${p.license}`)}</a>`; hall?.refresh?.();
  }
  // The same photo in 3D, when it has a depth picture: it turns with the finger and sways a little.
  let relief = null, part3 = null, turn = [0, 0], to = [0, 0], held = null;
  function part3d(p) { part3 = calm.matches ? null : p; to = [0, 0]; if (!part3) return; if (!relief) try { const c = document.createElement('canvas'); relief = Relief.open(c, () => {}); relief.canvas = c; } catch (e) { console.warn(e); return; } relief.load(p); relief.keep([p.src]); requestAnimationFrame(sway); }
  function sway(t) {
    const box = $('partPhoto'), p = part3; if (!p || box.hidden) { part3 = null; return; } if (relief.canvas.parentNode !== box) box.append(relief.canvas); for (const i of [0, 1]) turn[i] += (to[i] - turn[i]) * .12;
    if (p.cam) { stood(p, box); if (!sway.next || sway.next < t) { sway.next = t; requestAnimationFrame(sway); } return; } relief.canvas.style.cssText = '';
    const s = relief.size(p), W = box.clientWidth, H = box.clientHeight; box.classList.toggle('deep', !!s); if (s) { const wide = innerWidth >= 760, k = p.cut ? Math.min(W * .9 / s.w, H * (wide ? .7 : .84) / s.h) : Math.max(W / s.w, H / s.h) * 1.16, w = s.w * k, h = s.h * k; relief.draw([{ p, box: p.cut ? [W / 2, H * (wide ? .54 : .49), w, h] : [W / 2 + (w - W) * (.5 - (p.x ?? 50) / 100), H / 2 + (h - H) * (.5 - (p.y ?? 50) / 100), w, h], turn: [turn[0] * (p.cut ? 1 : .4) + Math.sin(t * .0007) * .04, turn[1] * .5 + Math.cos(t * .0005) * .01], dolly: 0, alpha: 1 }]); }
    if (!sway.next || sway.next < t) { sway.next = t; requestAnimationFrame(sway); }
  }
  // A photo that knows where its camera stood takes the hall's camera there, so the car stands on the floor here too.
  function stood(p, box) {
    const s = relief.size(p), W = $('stage').clientWidth, H = $('stage').clientHeight, w0 = box.clientWidth, h0 = box.clientHeight, wide = innerWidth >= 760, w = Math.min(w0 * .9, h0 * (wide ? .7 : .84) * p.cam.w / p.cam.h), h = w * p.cam.h / p.cam.w, a = box.getBoundingClientRect(), b = $('stage').getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top, now = [p.src, W, H, x, y, w].join();
    box.classList.toggle('deep', !!s); relief.canvas.style.cssText = `inset:auto;left:${-x}px;top:${-y}px;width:${W}px;height:${H}px`;
    if (stood.last !== now || !hall.riding) { stood.last = now; hall.ride({ ...Trip.stand(p.cam, [x + w0 / 2, y + h0 * (wide ? .56 : .5), w, h], W, H), sun: 1, lamps: 0, ghost: 0, open: 0, aid: '', inside: 0, works: false, photo: true, hello: 0, follow: 0, rush: 0 }); }
    if (s && !hall.drawing) drawStood();
  }
  function drawStood() { const p = part3; if (!p?.cam || !relief.has(p) || $('partPhoto').hidden || !hall.riding) return; const g = Trip.guest(p, hall); relief.draw([g]); hall.guests([{ ...g, mesh: relief.size(p).twin }]); }
  $('stage').addEventListener('pointerdown', e => { held = part3 && [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { held = null; }); addEventListener('pointercancel', () => { held = null; });
  $('stage').addEventListener('pointermove', e => { if (!held || !part3) return; to = [Math.max(-.42, Math.min(.42, to[0] + (e.clientX - held[0]) * .0035)), Math.max(-.2, Math.min(.2, to[1] + (e.clientY - held[1]) * .002))]; held = [e.clientX, e.clientY]; });
  function setHash() { const h = '#' + st.cars.join('--') + (ex?.part ? '/' + ex.part : ''); if (location.hash !== h) location.replace(h); }
  // Every car wears a paint, red first. Next to each other cars get different colors, unless you chose them yourself.
  function dress() {
    const worn = id => paintsOf(byId(id))[st.paint[id]], red = p => /red|ruby/i.test(p?.[0]), same = (a, b) => red(a) && red(b) || a?.[1] === b?.[1];
    st.cars.forEach((id, i) => {
      const l = paintsOf(byId(id)), others = st.cars.slice(0, i), clash = () => others.some(o => same(worn(o), worn(id))); if (st.paint[id] < l.length && (st.chose[id] || !clash())) return;
      const order = l === PAINTS ? [3, 4, 0, 1, 5, 2] : [Math.max(0, l.findIndex(red)), ...l.keys()]; st.paint[id] = order.find(k => { st.paint[id] = k; return !clash(); }) ?? order[0];
    });
  }

  function slots() {
    $('slots').innerHTML = st.cars.map((id, i) => `<div class="slot"><button type="button" id="slot${i}" data-slot="${i}" aria-pressed="${i === st.slot}">${esc(short(byId(id)))}</button>${st.cars.length > 1 ? `<button type="button" id="off${i}" data-off="${i}" aria-label="Remove ${esc(name(byId(id)))}">×</button>` : ''}</div>`).join('') + (st.cars.length < 3 ? `<button type="button" id="add" aria-haspopup="dialog">+ Add a car</button>` : '');
    $('dock').innerHTML = CARS.map(c => `<button type="button" id="d-${c.id}" data-pick="${c.id}" aria-pressed="${st.cars[st.slot] === c.id}"><small>${esc(c.make)}</small><b>${esc(c.model)}</b></button>`).join('');
    for (const k of TOOLS) $(k).setAttribute('aria-pressed', !!st.on[k]);
    $('line').hidden = $('overlay').hidden = st.cars.length < 2;
  }
  function centre(smooth) { const b = $('d-' + st.cars[st.slot]), d = $('dock'); if (b) d.scrollTo({ left: b.offsetLeft - d.offsetLeft - (d.clientWidth - b.offsetWidth) / 2, behavior: smooth && !calm.matches ? 'smooth' : 'auto' }); }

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
    const cs = st.cars.map(byId), ks = cs.map(perMile), many = cs.length > 1, known = ks.filter(Boolean), most = Math.max(...known.flatMap(k => k.parts.map(p => p[2]))), rough = p => F.GUESSED.includes(p) && !(p === 'insurance' && money().insurance != null), was = [...document.querySelectorAll('#own .bar i')].map(b => b.style.transform);
    const dist = st.metric ? Math.round(miles() * 1.609) : miles(), span = st.metric ? 'kilometers' : 'miles'; for (const y of F.KEEP) $('y' + y).setAttribute('aria-pressed', st.years === y);
    const story = (c, k) => k ? `<p class="sum">${usd(k.all)}</p><p>to own it for ${st.years} years and ${whole(dist * st.years)} ${span}, after selling it for about ${usd(k.worth)}. That is about ${st.metric ? F.cents(k.all / k.driven / 1.609) + ' a kilometer' : k.text + ' a mile'}.</p>` : `<p class="sum">${usd(c.price)}</p><p>before delivery. We can’t work out the cost of owning it yet, because ${c.dest == null ? 'its delivery charge' : 'its fuel use'} isn’t listed.</p>`;
    const bar = (c, i, p) => { const at = ks[i].parts.find(x => x[0] === p); return `${many ? `<small>${esc(short(c))}</small>` : ''}<div class="bar${rough(p) ? ' rough' : ''}"><i style="transform:scaleX(${(at[2] / most).toFixed(4)})"></i></div>${proof(`o-${p}-${i}`, `data-own="${p}" data-car="${c.id}"`, usd(at[2]), up(at[1]) + (many ? `, ${name(c)}` : ''))}`; };
    const parts = known[0]?.parts.map(([p]) => [p, [...new Set(known.map(k => k.parts.find(x => x[0] === p)?.[1]).filter(Boolean))].join(' or ')]) || [];
    $('own').innerHTML = `<div class="lead">${cs.map((c, i) => `<div><h3>${esc(name(c))}</h3><p>${esc(`${c.year} ${c.trim}`)}</p>${story(c, ks[i])}</div>`).join('')}</div>${known.length ? `<div class="split${many ? ' many' : ''}"><h3>Where the money goes</h3><ul>${parts.map(([p, t]) => `<li><span>${up(t)}</span>${cs.map((c, i) => !ks[i] ? '' : many ? `<div class="each">${bar(c, i, p)}</div>` : bar(c, i, p)).join('')}</li>`).join('')}</ul>
      <p>Striped bars are estimates. Tap an amount to see how we got it. Not counted: ${known[0].tax == null ? 'sales tax, ' : ''}registration, parking and dealer fees.</p></div>` : ''}`;
    glide('#own .bar i', was);
  }
  // Bars drawn again start from where they were, so a change shows as movement.
  function glide(where, was) {
    const bars = [...document.querySelectorAll(where)]; if (was.length !== bars.length || calm.matches) return;
    const to = bars.map(b => b.style.transform); bars.forEach((b, i) => { if (was[i] !== to[i]) { b.style.transition = 'none'; b.style.transform = was[i]; } }); document.body.offsetWidth; bars.forEach((b, i) => { b.style.transition = ''; b.style.transform = to[i]; });
  }
  // The first screen is the car itself.
  function hello() {
    const cs = st.cars.map(byId), c = cs[0], solo = cs.length === 1; $('hi').textContent = solo ? `${c.year} ${name(c)}` : cs.map(short).join(' and ');
    $('lead').innerHTML = !solo ? 'Shown side by side at their real size. Drag to turn them.' : hall && !calm.matches ? 'Tap any part to go there<span class="lead2">, or scroll to go inside</span>.' : 'Every part, explained, with a source behind every number.';
    $('versusHim').textContent = `Compare with the ${short(pair()[1])}`;
  }
  const paintChips = () => { const c = byId(st.cars[0]); return paintsOf(c).map((p, i) => `<button type="button" data-paint="${i}" aria-pressed="${st.paint[c.id] === i}" style="--c:${esc(p[1])}" title="${esc(p[0])}" aria-label="${esc(p[0])}"></button>`).join(''); };
  function card(fresh) {
    const c = byId(st.cars[st.slot]), keys = [[c.hp, 'horsepower'], c.range ? st.metric ? [Math.round(c.range * 1.609), 'km range'] : [c.range, 'mile range'] : c.mpg ? st.metric ? [+(235.215 / c.mpg).toFixed(1), 'L/100 km'] : [c.mpg, 'mpg combined'] : null, [c.seats, 'seats']].filter(Boolean), real = MEDIA[c.id];
    $('card').innerHTML = `<h2>${esc(name(c))}</h2><p class="trim">${esc(`${c.year} ${c.trim}, ${c.fuel.toLowerCase()}`)}</p><p class="price"><span data-n="${c.price}" data-pre="$">${usd(c.price)}</span></p><div class="keys">${keys.map(k => `<div><b data-n="${k[0]}">${k[0].toLocaleString('en-US')}</b><span>${k[1]}</span></div>`).join('')}</div>` +
      (real?.spin || real?.model ? '' : `<div class="sw" role="group" aria-label="Paint">${paintsOf(c).map((p, i) => `<button type="button" id="paint${i}" data-paint="${i}" aria-pressed="${st.paint[c.id] === i}" aria-label="${p[0]}" title="${p[0]}"><i style="background:${p[1]}"></i></button>`).join('')}</div>`);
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
    $('glance').innerHTML = cs.map((c, i) => { const { good } = out[i]; return `<div><h3>Choose the ${esc(short(c))} if…</h3>${good.length ? `<ul class="why">${good.map(g => `<li>${g[2]} <span>${esc(g[0])} ${g[1]}</span></li>`).join('')}</ul>` : `<p>Its listed figures don’t lead ${cs.length > 2 ? 'either car' : 'the other car'} by much. Choose it for how it looks and drives.</p>`}</div>`; }).join('');
  }

  // Side by side works from any car: with one car on display, the other is a rival you can change.
  const pair = () => { const a = byId(st.cars[0]), b = byId(st.cars[1]) || byId(st.rival); return [a, b && b !== a ? b : F.rivals(a, CARS)[0] || CARS.find(c => c !== a)]; }, shown = () => st.cars.length > 1 ? st.cars.map(byId) : pair();
  // Each topic: its row in the table, which way is better, the part to light up, and the answer in words.
  const TOPICS = { Size: ['Length', 0, 'size', (w, d) => `The ${w} is ${d} longer.`], 'Back seats': ['Rear legroom', 1, 'back', (w, d) => `The ${w} has ${d} more legroom in the back.`], Trunk: ['Cargo with seats up', 1, 'trunk', (w, d) => `The ${w} has ${d} more space for your things.`], Engine: ['Horsepower', 1, 'hood', (w, d) => `The ${w} has ${d} more.`], Gas: ['Gas mileage', 1, 'hood', (w, d) => st.metric ? `The ${w} uses less gas.` : `The ${w} goes ${d.replace(' mpg', '')} more miles on each gallon.`], 'Off the road': ['Ground clearance', 1, 'under', (w, d) => `The ${w} sits ${d} higher.`], Towing: ['Towing, up to', 1, 'hitch', (w, d) => `The ${w} can tow ${d} more.`], Price: ['Price before delivery', -1, '', (w, d) => `The ${w} costs ${d} less to buy.`], 'Cost to own': ['Cost per mile to own', -1, '', (w, d) => `The ${w} costs about ${d} less a mile to own.`] };
  function versus(still) {
    const [a, b] = pair(), at = t => ROWS.find(r => r.t === TOPICS[t][0]), known = t => t === 'Gas' && (a.kwh || b.kwh) || [a, b].every(c => at(t).get(c) != null) && !(t === 'Trunk' && F.cargoKind(a) !== F.cargoKind(b));
    const topic = TOPICS[st.topic] ? st.topic : [ABOUT[wants.at(-1)], 'Gas', 'Back seats', 'Engine'].find(t => t && known(t)) || 'Size', [title, way, part, words] = TOPICS[topic], k = ROWS.findIndex(r => r.t === title), r = ROWS[k], v = [a, b].map(r.get), other = (c, not) => CARS.filter(o => o !== not).sort((x, y) => name(x).localeCompare(name(y))).map(o => `<option value="${o.id}"${o === c ? ' selected' : ''}>${esc(name(o))}</option>`).join('');
    $('duelA').innerHTML = other(a, b); $('duelB').innerHTML = other(b, a);
    const trunk = title === 'Cargo with seats up', beds = trunk ? [a, b].filter((c, i) => v[i] == null && c.type === 'Truck') : [], kinds = trunk && F.cargoKind(a) !== F.cargoKind(b), miss = [a, b].filter((c, i) => v[i] == null), tie = v[0] != null && v[1] != null && r.f(v[0]) === r.f(v[1]), win = miss.length || kinds || tie ? null : (v[0] - v[1]) * (way || 1) > 0 ? a : b, gap = Math.abs(v[0] - v[1]);
    const say = title === 'Gas mileage' && (a.kwh || b.kwh) ? a.kwh && b.kwh ? 'Neither one uses gas.' : `The ${short(a.kwh ? a : b)} never needs gas.` : beds.length ? beds.length > 1 ? 'Both have an open bed instead of a trunk.' : `The ${short(beds[0])} has an open bed instead of a trunk.` : miss.length ? `We don’t have this figure for the ${miss.map(short).join(' or the ')} yet.` : kinds ? 'These are measured differently, so there is no winner.' : tie ? 'It’s a tie.' : words(short(win), r.f(+gap.toFixed(1)));
    $('duelSay').textContent = say; $('duelFig').innerHTML = [a, b].map((c, i) => `<div class="${way && win === c ? 'win' : ''}">${v[i] == null ? `<b class="none">${r.none ? r.none(c) : 'Not listed'}</b>` : proof(`d-${i}`, `data-row="${k}" data-car="${c.id}"`, esc(r.f(v[i])), `${title}, ${name(c)}`)}<span>${esc(short(c))}${kinds ? `, ${F.cargoKind(c)}` : ''}</span></div>`).join('');
    $('duelNote').textContent = `${[a, b].map(c => `${c.year} ${short(c)} ${c.trim}`).join(' and ')}. The outlines are generic. Their length and height are real.`;
    $('topics').innerHTML = Object.keys(TOPICS).map(t => `<button type="button" id="t-${t.replace(/ /g, '')}" data-topic="${t}" aria-pressed="${t === topic}">${t}</button>`).join('');
    $('both3d').textContent = st.cars.length > 1 ? 'See them in the showroom' : 'Put both in the showroom'; Duel.draw($('duelPic'), a, b, part, c => `${esc(short(c))}, ${U.len(c.len)} long`);
    if (!still) { const t = $('topics'), p = t.querySelector('[aria-pressed=true]'); if (p) t.scrollLeft = p.offsetLeft - t.clientWidth / 2 + p.offsetWidth / 2; }
  }
  new ResizeObserver(() => { if (CARS.length && st.cars.length) versus(true); }).observe($('duelPic'));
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
  function safety() {
    const cs = st.cars.map(byId);
    $('safe').innerHTML = cs.map((c, i) => {
      const l = RECALLS?.cars?.[c.id], urgent = l?.some(r => r.doNotDrive || r.parkOutside), crash = !c.stars && [['Front crash', c.crash?.frontal], ['Side crash', c.crash?.side], ['Rollover', c.crash?.rollover]].filter(t => t[1]), tests = c.version && deep(c.id)?.safety?.find(s => s.source === 'IIHS' && s.trims.includes(c.version));
      return `<article><h3>${esc(name(c))}</h3><div>
      <p class="stars">${c.stars ? `<span aria-hidden="true">${'★'.repeat(c.stars)}<i>${'★'.repeat(5 - c.stars)}</i></span>${proof('s-' + i, `data-safe="stars" data-car="${c.id}"`, `${c.stars} of 5 stars`, 'Government crash rating, ' + name(c))}` : crash?.length ? `<b class="none">Government crash tests. No overall score yet</b>` : `<b class="none">No overall government rating for the ${c.year}${c.type === 'Truck' ? ' in this cab' : ''} yet</b>`}</p>
      ${crash?.length ? `<dl class="tests">${crash.map(([t, n]) => `<div><dt>${t}</dt><dd><span class="stars" aria-hidden="true">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>${proof(`c-${t[0]}-${i}`, `data-safe="crash" data-car="${c.id}"`, `${n} of 5`, `${t}, ${name(c)}`)}</dd></div>`).join('')}</dl>` : ''}
      </div><div><p class="iihs">${tests && !c.iihs ? `<b>${esc(tests.award || 'No award for ' + (/\d{4}/.exec(tests.year)?.[0] || c.year))}</b><small>Insurance Institute for Highway Safety. ${esc(tests.plain)}</small>` : c.iihs ? `${proof('i-' + i, `data-safe="iihs" data-car="${c.id}"`, esc(c.iihs), 'Insurance institute award, ' + name(c))}<small>Insurance Institute for Highway Safety</small>` : '<span>No Insurance Institute award found</span>'}</p>
      ${tests ? `<dl class="tests">${Object.entries(tests.ratings).map(([t, v], j) => `<div><dt>${esc(t)}</dt><dd>${proof(`t-${j}-${i}`, `data-safe="tests" data-car="${c.id}"`, esc(v), `${t}, ${name(c)}`)}</dd></div>`).join('')}</dl>` : ''}
      </div><div><p class="rec"><b>${esc(F.recallLine(c, RECALLS))}</b>${urgent ? ' <strong>Includes a warning not to drive or to park outside.</strong>' : ''}</p>
      ${l?.length ? l.map(r => `<details><summary>${esc(sentence(String(r.part || 'Recall').split(':').slice(0, 2).join(', ')))}<small>${esc(F.day(r.date))}</small></summary><p>${esc(r.summary)}</p><p>${esc(r.risk)}</p><p>${esc(r.fix)}</p><p>Recall number ${esc(r.id)}</p></details>`).join('') : ''}</div></article>`;
    }).join('');
    $('safeNote').innerHTML = `A recall covers some cars of a model, not all of them, and more recalls doesn’t mean a less safe car. <a href="${esc(/^https:/.test(RECALLS?.vinCheck) ? RECALLS.vinCheck : 'https://www.nhtsa.gov/recalls')}">Check one car by its VIN</a>.`;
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
    if (field === 'crash' || field === 'tests') { const s = field === 'crash' ? c.crash : deep(c.id).safety.find(s => s.source === 'IIHS' && s.trims.includes(c.version)); from = s.src.map(k => deep(c.id).sources.find(o => o.id === k)?.url); how = s.plain; }
    if (r && !field) from = [...c.src, c.destSrc, ...(r.from?.(c) || [])];
    if (d.own) { const [text, url] = F.why(c, perMile(c), d.own, OWN, money()); how = text; from = [url]; }
    const links = [...new Set(from.filter(Boolean))].map(link).join('');
    $('rcp').innerHTML = `<p class="rt">${esc(d.own ? b.getAttribute('aria-label').split(':')[0] : r ? r.t : { price: 'Price before delivery', dest: 'Delivery charge', stars: 'Government crash rating', iihs: 'Insurance Institute award', crash: `Government test, ${(b.closest('div')?.querySelector('dt')?.textContent || '').toLowerCase()}`, tests: `Insurance Institute, ${(b.closest('div')?.querySelector('dt')?.textContent || '').toLowerCase()}` }[field])}</p><p class="rv">${esc(b.textContent)}</p><p>${esc(`${c.year} ${name(c)} ${c.trim}`)}</p>${how ? `<p>${esc(how)}</p>` : ''}<h3>${r?.calc ? 'Figures from' : 'Source'}</h3>${links ? `<ul>${links}</ul>` : d.own ? '<p>Worked out from your numbers.</p>' : '<p>Source page not recorded yet.</p>'}<p>Checked ${esc(F.day(c.checked) || 'December 2026')}.</p>${c.note && !['dest', 'priceCA', 'warrantyBasic', 'stars', 'iihs', 'crash', 'tests'].includes(field) ? `<p>Note: ${esc(c.note)}.</p>` : ''}`;
    $('receipt').showModal();
  }

  // What people ask of a car: its name, the value to rank by (more is better), the figure, and what the figure means.
  const WANTS = { leg: ['Room in the back', c => c.legR, c => U.len(c.legR), 'of rear legroom'], cargo: ['Big trunk', c => c.cargo, c => U.vol(c.cargo), 'of trunk space'], fuel: ['Less gas', c => c.fuel === 'Electric' ? 999 : c.mpg, c => c.fuel === 'Electric' ? 'No gas' : U.mpg(c.mpg), c => c.fuel === 'Electric' ? 'fully electric' : 'combined'], clear: ['Rough roads', c => c.clearance ?? c.clear, c => U.len(c.clearance ?? c.clear), 'above the ground'], park: ['Easy to park', c => -c.len, c => U.len(c.len), 'from end to end'], hp: ['More power', c => c.hp, c => c.hp + ' hp', 'at full power'], tow: ['Towing', c => c.tow, c => U.lb(c.tow), 'towing limit'], price: ['Low price', c => -c.price, c => usd(c.price), 'before delivery'], mile: ['Low cost to own', c => { const k = perMile(c); return k && -k.cents; }, c => perMile(c).text, 'a mile, estimated'] };
  const means = (w, c) => typeof WANTS[w][3] === 'function' ? WANTS[w][3](c) : WANTS[w][3], nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'), SCENES = { leg: ['rear-seats', .1, .1], cargo: ['cargo', -.95, .16], fuel: ['fuel', .72, .085], clear: ['underneath', .35, .012], park: ['safety', .001, 1.42], hp: ['lights', 1.1, .02], tow: ['underneath', -1.15, .06], price: ['end', .5, .1], mile: ['end', .5, .1] };
  // Until you pick your own, the wishes fit the kind of car. One that no car left has a figure for is set aside.
  const GOOD = { SUV: ['cargo', 'fuel'], Sedan: ['leg', 'fuel'], Truck: ['tow', 'hp'] }; let wants = [];
  const ABOUT = { leg: 'Back seats', cargo: 'Trunk', fuel: 'Gas', clear: 'Off the road', park: 'Size', hp: 'Engine', tow: 'Towing', price: 'Price', mile: 'Cost to own' }; // Side by side opens on what you just asked for.
  const POWER = { '': () => true, Gas: c => /Gas|Mild/.test(c.fuel), ybrid: c => /ybrid/.test(c.fuel) && !/Mild/.test(c.fuel), Electric: c => c.fuel === 'Electric' };
  function match() {
    const pool = CARS.filter(c => c.price <= +$('max').value && (!$('type').value || c.type === $('type').value) && POWER[$('fuel').value](c) && c.seats >= +$('seats').value && (!st.fits || F.fit([c], st.garage).level > 0));
    // A place among the cars left, for each wish. Every wish counts the same. A car without a listed figure is left out, because a guess would look better than it is.
    const has = w => pool.filter(c => WANTS[w][1](c) != null), use = (st.wants.length ? st.wants : GOOD[$('type').value] || ['fuel', 'price']).filter(w => !pool.length || has(w).length), place = (c, w) => { const v = WANTS[w][1](c), l = has(w); return { r: 1 + l.filter(o => WANTS[w][1](o) > v).length, n: l.length }; };
    wants = use.length ? use : ['price']; const ok = pool.filter(c => wants.every(w => WANTS[w][1](c) != null)), score = new Map(ok.map(c => [c, wants.reduce((t, w) => { const p = place(c, w); return t + (p.r - 1) / p.n; }, 0)]));
    return { pool, place, has, out: ok.sort((a, b) => score.get(a) - score.get(b) || a.price - b.price), gone: pool.filter(c => !ok.includes(c)) };
  }
  let longList = false; // The other cars stay folded until asked for.
  function lineup() {
    if (!st.typed) $('type').value = byId(st.cars[0]).type; const me = byId(st.cars[st.slot]), { pool, place, has, out, gone } = match(), kind = F.KINDS[$('type').value] || 'cars';
    $('maxOut').textContent = usd($('max').value); $('fits').checked = st.fits;
    $('wants').innerHTML = Object.entries(WANTS).map(([k, w]) => `<button type="button" id="want-${k}" data-want="${k}" aria-pressed="${wants.includes(k)}"${pool.length && !has(k).length ? ' disabled' : ''}>${w[0]}</button>`).join('');
    $('meHead').textContent = `How the ${name(me)} does`; $('ans').innerHTML = wants.map(w => { const v = WANTS[w][1](me), p = v != null && pool.includes(me) ? place(me, w) : null; return `<div><b>${v == null ? 'Not listed' : WANTS[w][2](me)}</b><span>${v == null ? WANTS[w][0].toLowerCase() : means(w, me)}${p ? `, ${p.r === 1 ? 'best' : nth(p.r)} of ${p.n} ${kind}` : ''}</span></div>`; }).join('');
    const at = out.indexOf(me), few = !longList && out.length > 6, row = (c, i) => { const on = c === me; return `<li value="${i + 1}"${on ? ' class="me"' : ''}><span>${i + 1}</span><div><strong>${esc(name(c))}</strong><small>${wants.map(w => WANTS[w][2](c) + (w === 'fuel' && c.fuel === 'Electric' ? '' : ' ' + means(w, c))).join(', ').replace(', No gas', ', no gas')}</small></div><div class="go">${on ? '<small>On display</small>' : `<button type="button" id="see-${c.id}" data-see="${c.id}" aria-label="See the ${esc(name(c))}">See it</button><button type="button" id="cmp-${c.id}" data-duel="${c.id}" aria-label="Compare the ${esc(name(c))}">Compare</button>`}</div></li>`; };
    $('rankT').textContent = `${up(kind)} that fit best`; $('count').textContent = `${out.length} ${out.length === 1 ? 'car' : kind} ranked. Every choice counts the same, and ties go to the lower price.`;
    $('list').innerHTML = (few ? out.slice(0, 5) : out).map(row).join('') + (few && at > 4 ? row(me, at) : '') || `<li><span></span><div><strong>${pool.length ? 'No car has all of these figures listed' : 'No cars match'}</strong><small>${pool.length ? 'Pick something else to rank them by.' : 'Raise the price or loosen a filter.'}</small></div></li>`;
    $('more').hidden = !few; $('more').textContent = `Show all ${out.length}`; $('left').textContent = [!pool.includes(me) && `The ${short(me)} isn’t in this list because of your filters.`, gone.length && `Not ranked, because a figure isn’t listed: ${gone.map(name).join(', ')}.`, wants.includes('cargo') && pool.some(c => c.seats > 5) && 'Trunks of three-row cars are measured behind the third row.'].filter(Boolean).join(' ');
    scene();
  }
  // The picture behind the question shows what you just picked: a photo when the car has one, else the 3D car from a fitting side.
  let sceneOn = false, sceneKey = '';
  function scene() {
    if (!wants.length) return; const w = wants.at(-1), c = byId(st.cars[0]), [stop, yaw, pitch] = SCENES[w], ride = st.cars.length === 1 && MEDIA[c.id]?.ride, p = ride && (ride.needs?.[w] || [ride[stop], ride.parts?.[stop], ride.safety].find(q => q && !q.cut)), key = p ? p.src : [c.id, c.version, st.paint[c.id], w].join(); if (!sceneOn || key === sceneKey) return;
    const box = $('scene'), put = (el, credit) => { sceneKey = key; el.className = 'new'; const old = [...box.children]; box.append(el); setTimeout(() => old.forEach(o => o.remove()), calm.matches ? 0 : 450); $('sceneBy').textContent = credit || ''; };
    if (p) { const i = new Image(); i.alt = ''; i.style.objectPosition = `${p.x ?? 50}% ${p.y ?? 50}%`; i.src = p.src; put(i, p.credit); return; }
    if (!hall) return; const wide = innerWidth >= 760, f = $('find'), v = Object.assign(document.createElement('canvas'), { width: Math.round(f.clientWidth * (wide ? .72 : 1) * Math.min(devicePixelRatio, 1.5)), height: Math.round(f.clientHeight * Math.min(devicePixelRatio, 1.5)) });
    if (hall.busy() || !hall.still(c.id, yaw, pitch, v)) { clearTimeout(scene.t); scene.t = setTimeout(scene, 400); return; } put(v);
  }
  new IntersectionObserver(e => { sceneOn = e.at(-1).isIntersecting; if (sceneOn && st.cars.length) scene(); }, { rootMargin: '60% 0px' }).observe($('find'));

  // Every car, in the order you choose. A car without the figure goes last and says so.
  const SORTS = { name: ['Name', () => 0, c => usd(c.price)], price: ['Lowest price', c => c.price, c => usd(c.price)], ...Object.fromEntries([['fuel', 'Least gas'], ['leg', 'Most rear legroom'], ['cargo', 'Biggest trunk'], ['hp', 'Most power'], ['clear', 'Most ground clearance'], ['mile', 'Lowest cost to own']].map(([w, t]) => [w, [t, c => { const v = WANTS[w][1](c); return v == null ? null : -v; }, c => WANTS[w][2](c) + (w === 'mile' ? ' a mile' : '')]])) };
  function everyCar() {
    const [, get, f] = SORTS[st.sort] || SORTS.name; $('sort').value = st.sort in SORTS ? st.sort : 'name'; const val = new Map(CARS.map(c => [c, get(c)]));
    $('ranked').innerHTML = [...CARS].sort((a, b) => (val.get(a) ?? 1e9) - (val.get(b) ?? 1e9) || name(a).localeCompare(name(b))).map(c => `<li><a href="cars/${c.id}/"><span>${esc(name(c))}</span><b>${val.get(c) == null ? '<small>Not listed</small>' : f(c)}</b></a></li>`).join('');
  }
  function units() {
    U = F.units(st.metric);
    $('metric').setAttribute('aria-pressed', st.metric); $('milesL').textContent = st.metric ? 'Kilometers per year' : 'Miles per year'; $('gasL').textContent = st.metric ? 'Gas, $ per liter' : 'Gas, $ per gallon';
  }

  // The free walk-around waits at the end of the ride.
  const toHall = () => trip?.on ? trip.end() : $('hall').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }), toCar = () => trip?.on ? trip.top() : toHall();

  // A short film of one car. Any touch, click or key ends it.
  function endTour() { if (!film) return; film = 0; Object.assign(st.on, before); $('cap').hidden = true; $('hall').classList.remove('film'); $('tour').textContent = 'Play tour'; slots(); apply(); trip?.set(); hall?.view(VIEWS[0][1], VIEWS[0][2]); }
  async function tour() {
    if (!hall) return; if (st.cars.length > 1) { const c = st.cars[st.slot]; change([c], 0); await new Promise(r => setTimeout(r, 1900)); }
    const c = byId(st.cars[0]), id = film = Date.now(), f = fuelCost(c); before = Object.fromEntries(TOOLS.map(k => [k, !!st.on[k]]));
    const base = { open: false, lights: false, measure: false, spin: false, line: false, overlay: false };
    const scenes = [
      [[1.25, .03, 1.75, -.55, -.05], { lights: true }, `${c.hp} hp`, [c.engine, DRIVE[c.drive]].filter(Boolean).join(', ') || c.fuel],
      [[0, .04, 1], { measure: true }, U.len(c.len), 'from nose to tail'],
      [[.5, .3, 1.15], { open: true }, `${c.seats} seats`, c.legR ? `${U.len(c.legR)} of rear legroom` : ''],
      c.cargo && [[-.95, .3, 1.45, .4, .1], { open: true }, U.vol(c.cargo), F.cargoKind(c) + ' for cargo'],
      c.tow && [[-1.2, .07, 1.6, .5, -.05], { lights: true }, U.lb(c.tow), 'towing, up to'],
      [[.8, .13, 1], {}, usd(c.price), f == null ? 'before delivery' : `and about ${usd(f)} a year in ${c.kwh ? 'charging' : 'fuel'}`],
    ].filter(Boolean);
    $('hall').classList.add('film'); $('tour').textContent = 'Stop tour'; trip.set(); toHall();
    for (const [shot, on, big, small] of scenes) {
      Object.assign(st.on, base, on); apply(); hall.shot(...shot);
      const cap = $('cap'); cap.hidden = false; cap.innerHTML = `<b>${esc(big)}</b><span>${esc(small)}</span>`; cap.style.animation = 'none'; cap.offsetWidth; cap.style.animation = '';
      await new Promise(r => setTimeout(r, 3600)); if (film !== id) return;
    }
    endTour();
  }

  // Stage: real photos if this car has a full turn of them, else a 3D model.
  const models = {};
  async function display(first) {
    const c = byId(st.cars[st.slot]), spin = st.cars.length === 1 && MEDIA[c.id]?.spin; photo?.remove(); photo = null;
    if (spin?.length) { photo = new Image(); photo.className = 'photo'; photo.alt = `${name(c)}, turning view`; photo.src = spin[0]; $('stage').append(photo); spin.forEach(u => { new Image().src = u; }); }
    if (hall) {
      const list = await Promise.all(st.cars.map(async id => { const s = byId(id), url = !models[id] && MEDIA[id]?.model; let model = null; if (url) try { model = await Showroom.model(url, s); } catch { console.warn('Could not load the 3D model for ' + id); } return { id, spec: s, paint: paintsOf(s)[st.paint[id]][1], extra: { roof: paintsOf(s)[st.paint[id]][3], seat: seatsOf(s)[st.seat[id] || 0]?.hex }, model }; }));
      if (list.map(l => l.id).join() !== st.cars.join()) return;
      hall.place(F.setting(c)); hall.name(st.cars.length > 1 ? '' : short(c)); apply(); await hall.cars(list); $('stage').classList.toggle('real', !!spin?.length); park(true); trip?.set(); partPhoto();
    }
    shots(first ? 2600 : 1900);
  }
  function apply() { if (ex?.part) return; hall?.set({ open: !!st.on.open, lights: !!st.on.lights, spin: !!st.on.spin, overlay: !!st.on.overlay && st.cars.length > 1, row: !!st.on.line && st.cars.length > 1 }); }
  function shots(wait) {
    const id = st.cars[st.slot], c = byId(id), stills = MEDIA[id]?.stills, job = ++shotJob; $('angleNote').textContent = stills ? name(c) : `${name(c)}, 3D mockup. Choose one to move there.`;
    if (stills) { $('shots').innerHTML = stills.map(([t, u], i) => `<button type="button" data-view="${i}"><img loading="lazy" src="${esc(u)}" alt="${esc(name(c) + ', ' + t)}"><span>${esc(t)}</span></button>`).join(''); return; }
    if (!$('shots').querySelector('canvas')) $('shots').innerHTML = VIEWS.map((v, i) => `<button type="button" id="view${i}" data-view="${i}"><canvas width="480" height="300"></canvas><span>${v[0]}</span></button>`).join('');
    $('shots').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === st.view));
    if (!hall) return; let i = 0;
    const step = () => { if (job !== shotJob) return; if (hall.busy()) { setTimeout(step, 200); return; } hall.still(id, VIEWS[i][1], VIEWS[i][2], $('shots').querySelectorAll('canvas')[i]); if (++i < VIEWS.length) setTimeout(step, 60); };
    setTimeout(step, calm.matches ? 30 : wait);
  }

  // Puts labels at their points without letting them overlap. A label with no name is hidden.
  function layout(host, tags, want) {
    while (tags.length < want.length) { const d = document.createElement('div'); d.className = 'tag'; host.append(d); tags.push(d); }
    const Wd = host.clientWidth, Hd = host.clientHeight, used = [];
    tags.forEach((t, i) => { t.hidden = !want[i]; if (!want[i]) return; const [[x0, y0], text, dy, tone = ''] = want[i]; t.dataset.tone = tone; if (t.textContent !== text) { t.textContent = text; t.w = 0; } const w = t.w ||= t.offsetWidth, x = Math.min(Wd - w - 6, Math.max(6, x0 - w / 2)); let y = Math.min(Hd - 32, Math.max(4, y0 + dy)); for (let k = 0; k < 6; k++) { const hit = used.find(u => x < u[0] + u[2] + 6 && u[0] < x + w + 6 && Math.abs(y - u[1]) < 32); if (!hit) break; y = hit[1] + (dy < 0 && hit[1] > 40 ? -33 : 33); } used.push([x, y, w]); t.style.transform = `translate(${x}px,${y}px)`; });
  }
  function labels(project, items, { yaw, eye }) {
    const out = trip?.on, at = $('path').querySelector('[aria-current]')?.dataset.stop, want = [], sizes = ex?.part ? hall.options.measure : out && $('hall').classList.contains('riding') ? at === '1' && !trip.photo && Math.abs(trip.at - 1) < .15 : st.on.measure; trip?.mark(project); if (part3?.cam) drawStood(); ex?.place(project, items[0], eye, items.length === 1 && !film && !photo);
    for (const it of items) {
      const c = byId(it.id), p = it.car.root.position, { L, W, H } = it.car; if (!c) continue;
      if (items.length > 1) want.push([project(p.x, H + it.open * (it.car.lift || 0), p.z), name(c), -30]);
      if (sizes) { const s = Math.cos(yaw) >= 0 ? 1 : -1, e = Math.sin(yaw) >= 0 ? -1 : 1; want.push([project(p.x, 0, p.z + s * (W / 2 + .25)), `${U.len(c.len)} long`, 4], [project(p.x + e * (L / 2 + .3), .1, p.z), `${U.len(c.wid)} wide`, 0], [project(p.x - e * L * .12, H, p.z), `${U.len(c.hgt)} tall`, items.length > 1 ? -60 : -30]); }
    }
    layout($('stage'), tags, want);
    if (photo) { const s = MEDIA[st.cars[st.slot]].spin, k = ((Math.round(yaw / (Math.PI * 2) * s.length) % s.length) + s.length) % s.length; if (photo.k !== k) { photo.k = k; photo.src = s[k]; } }
  }

  // Garage check. Sizes are kept in inches.
  const DIMS = [['len', 'Length inside', 180, 336], ['wid', 'Width inside', 102, 336], ['doorW', 'Door width', 84, 216], ['doorH', 'Door height', 72, 120]], gTags = [];
  const parked = () => st.both && st.cars.length === 2 ? st.cars.map(byId) : [byId(st.cars[st.slot])];
  function garage() {
    const g = st.garage, cs = parked(), res = F.fit(cs, g, U), two = cs.length > 1;
    for (const [k] of DIMS) { $('g-' + k).value = g[k]; $('g-' + k).setAttribute('aria-valuetext', U.room(g[k])); $('o-' + k).textContent = U.room(g[k]); }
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
    if (framed) return ''; if (ids.length === 1) return new URL(`cars/${ids[0]}/`, root).href;
    const p = PAIRS.find(p => p.length === ids.length && ids.every(i => p.includes(i))); return p ? new URL(`compare/${p.join('-vs-')}/`, root).href : new URL('#' + ids.join('--'), root).href;
  }
  let mark; const logo = () => mark ??= new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'icons/logo-on-dark.svg'; });
  async function picture(ids = st.cars) {
    const cs = ids.map(byId), c = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 });
    try { await Promise.all([document.fonts.load('800 60px Overpass'), document.fonts.load('600 24px Overpass')]); } catch {}
    ShareCard.draw(c, cs, { site: document.documentElement.dataset.site, logo: await logo(), gaps: F.gaps(cs, CARS), still: (car, w, h, scale) => { const x = Object.assign(document.createElement('canvas'), { width: w, height: h }); hall?.still(car.id, .78, .1, x, scale); return x; } }); return c;
  }
  async function share() {
    const title = st.cars.map(id => name(byId(id))).join(' vs. '), url = address(), box = $('shareBox'); $('shareTitle').textContent = `Share ${title}`; $('link').value = url; $('linkRow').hidden = !url; $('linkNote').hidden = !!url;
    $('sharePic').replaceChildren(); box.showModal(); const c = await picture(); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Preview picture of ' + title); $('sharePic').replaceChildren(c);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)), file = new File([blob], title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.jpg', { type: 'image/jpeg' });
    $('send').hidden = framed || !navigator.share; $('save').hidden = framed; $('send').onclick = () => navigator.share({ title, url, ...(navigator.canShare?.({ files: [file] }) && { files: [file] }) }).catch(() => {});
    $('save').onclick = () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  }
  function chooser() {
    const c = byId(st.cars[0]), free = o => !st.cars.includes(o.id), near = F.rivals(c, CARS).filter(free).slice(0, 4), b = o => `<button type="button" id="with-${o.id}" data-with="${o.id}"><b>${esc(name(o))}</b><small>${usd(o.price)}</small></button>`;
    $('pickFor').textContent = `Compare the ${short(c)} with`; $('pickNear').innerHTML = near.map(b).join(''); $('pickAll').innerHTML = CARS.filter(o => free(o) && !near.includes(o)).sort((x, y) => name(x).localeCompare(name(y))).map(b).join(''); $('picker').showModal();
  }

  function all(fresh) { st.cars = clean(st.cars); st.slot = Math.min(st.slot, st.cars.length - 1); dress(); setHash(); units(); slots(); hello(); card(fresh); numbers(); glance(); bill(); own(); safety(); garage(); lineup(); versus(); everyCar(); save(); document.documentElement.dataset.place = F.setting(byId(st.cars[0])); $('facts').href = `cars/${st.cars[st.slot]}/`; $('facts').textContent = `${short(byId(st.cars[st.slot]))} fact page`; trip?.refresh(); }
  async function change(list, slot) { st.cars = clean(list); await Promise.all(st.cars.map(load)); if (ex?.part && st.cars.length > 1) ex.leave(); st.slot = Math.max(0, Math.min(slot, st.cars.length - 1)); all(true); centre(true); ex?.refresh(); display(); }
  function pick(id) { const at = st.cars.indexOf(id); if (at >= 0) { st.slot = at; all(true); centre(true); shots(100); return; } const l = [...st.cars]; l[st.slot] = id; change(l, st.slot); }
  function step(d) { let i = CARS.findIndex(c => c.id === st.cars[st.slot]); do i = (i + d + CARS.length) % CARS.length; while (st.cars.includes(CARS[i].id) && st.cars.length < CARS.length); pick(CARS[i].id); }

  document.addEventListener('click', e => {
    const dlg = e.target.closest('dialog'); if (dlg && (e.target === dlg || e.target.closest('[data-close]'))) { dlg.close(); return; }
    const b = e.target.closest('button'); if (film && b?.id !== 'tour') endTour(); if (!b) return; const d = b.dataset, id = b.id, smooth = calm.matches ? 'auto' : 'smooth';
    if (d.row != null || d.bill || d.safe || d.own) { receipt(b); return; }
    if (d.part) { if (b.classList.contains('dot') && trip?.to(d.part)) return; explore(d.part, !!d.keep); return; }
    if (d.duel != null) { if (d.duel) rival(d.duel); $('compare').scrollIntoView({ behavior: smooth }); return; }
    if (d.topic) { st.topic = d.topic; versus(true); $(id)?.focus({ preventScroll: true }); save(); return; }
    if (d.hue) return;
    if (d.open === 'add') { chooser(); return; }
    if (d.leave != null) { ex.leave(); $('explore').focus({ preventScroll: true }); return; }
    if (d.version || d.seat) return;
    if (d.pick) pick(d.pick);
    else if (d.with) { $('picker').close(); change([...st.cars, d.with], st.cars.length); }
    else if (d.garage) { st.garage = { ...F.GARAGES[d.garage][1] }; park(true); lineup(); save(); }
    else if (d.dim) { const [k, , lo, hi] = DIMS.find(x => x[0] === d.dim); st.garage[k] = Math.min(hi, Math.max(lo, st.garage[k] + +d.by)); park(); lineup(); save(); }
    else if (d.park) { pick(d.park); }
    else if (d.slot) { st.slot = +d.slot; all(true); centre(true); shots(100); }
    else if (d.off) change(st.cars.filter((_, i) => i !== +d.off), 0);
    else if (d.paint) { const c = st.cars[st.slot]; st.paint[c] = +d.paint; st.chose[c] = true; card(); save(); display(); ex?.draw(); trip?.swatches(); }
    else if (d.view) { st.view = +d.view; $('shots').querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', i === st.view)); const v = VIEWS[st.view]; if (v) hall?.view(v[1], v[2]); toHall(); }
    else if (d.see) { change([d.see], 0).then(toCar); }
    else if (d.years) { st.years = +d.years; own(); numbers(); versus(true); lineup(); everyCar(); ex?.draw(); trip?.refresh(); save(); }
    else if (d.go === 'top') toCar();
    else if (d.go) $(d.go).scrollIntoView({ behavior: smooth });
    else if (d.want) { const on = !wants.includes(d.want); st.wants = on ? [...wants, d.want].slice(-3) : wants.length > 1 ? wants.filter(w => w !== d.want) : wants; if (on) st.topic = ''; lineup(); versus(); save(); }
    else if (id === 'more') { const at = $('list').children.length; longList = true; lineup(); $('list').children[at]?.querySelector('button')?.focus({ preventScroll: true }); return; }
    else if (id === 'allCars') { $('ranked').classList.remove('short'); b.hidden = true; $('ranked').querySelectorAll('a')[10]?.focus({ preventScroll: true }); return; }
    else if (id === 'back') trip?.on ? trip.to('size') : hall?.view(-.75, .12);
    else if (id === 'both3d') { if (st.cars.length < 2) change(pair().map(c => c.id), 0).then(toHall); else toHall(); }
    else if (id === 'tour') film ? endTour() : tour();
    else if (id === 'metric') { const m = miles(), g = gallon(); st.metric = !st.metric; $('miles').value = Math.round(st.metric ? m * 1.609 : m); $('gas').value = (st.metric ? g / 3.785 : g).toFixed(2); all(); apply(); }
    else if (id === 'share') { share(); return; }
    else if (id === 'copy') { navigator.clipboard.writeText($('link').value).then(() => { b.textContent = 'Copied'; }, () => { $('link').select(); b.textContent = 'Copy it by hand'; }); setTimeout(() => { b.textContent = 'Copy link'; }, 2500); return; }
    else if (id === 'add') { chooser(); return; }
    else if (id === 'prev') step(-1); else if (id === 'next') step(1);
    else if (TOOLS.includes(id)) { st.on[id] = !st.on[id]; if (id === 'line' && st.on.line) { st.on.overlay = false; hall?.view(0, .05); } if (id === 'overlay' && st.on.overlay) { st.on.line = false; hall?.view(0, .05); } slots(); apply(); save(); }
    if (id) $(id)?.focus({ preventScroll: true });
  });
  for (const k of FIELDS) $(k).addEventListener('input', () => { if (k === 'type') st.typed = true; numbers(); glance(); bill(); own(); lineup(); versus(true); everyCar(); trip?.refresh(); save(); });
  $('duelA').addEventListener('change', e => rival(e.target.value, 0)); $('duelB').addEventListener('change', e => rival(e.target.value)); $('sort').addEventListener('change', e => { st.sort = e.target.value; everyCar(); save(); });
  for (const [k] of DIMS) $('g-' + k).addEventListener('input', e => { st.garage[k] = +e.target.value; park(); lineup(); save(); });
  $('both').addEventListener('input', e => { st.both = e.target.checked; park(true); save(); }); $('fits').addEventListener('input', e => { st.fits = e.target.checked; lineup(); save(); });
  $('stage').addEventListener('pointerdown', endTour); addEventListener('keydown', e => { if (e.key === 'Escape') { endTour(); if (!document.querySelector('dialog[open]')) ex?.leave(); } });
  addEventListener('hashchange', () => { const [h, p] = location.hash.slice(1).split('/'), l = clean(h.split('--')); if (l.length && l.join() !== st.cars.join()) change(l, 0); if (p && p !== ex.part) explore(p); });

  const quiet = () => { document.documentElement.classList.toggle('still', calm.matches); if (calm.matches) $('track').classList.remove('long'); }; quiet(); calm.addEventListener('change', quiet);

  // The section bar marks where you are.
  const tabs = [...document.querySelectorAll('.jump [data-go]')], spy = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) tabs.forEach(t => { const on = t.dataset.go === (e.target.id === 'track' ? 'top' : e.target.id); on ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'); if (on) { const bar = t.parentNode; bar.scrollTo({ left: t.offsetLeft - bar.clientWidth / 2 + t.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } }); }, { rootMargin: '-45% 0px -54%' });
  for (const id of ['track', 'find', 'compare', 'safety', 'garage', 'money', 'every']) spy.observe($(id));

  // Exploring needs one car in the hall, so the others step out.
  async function explore(id, keep) { endTour(); if (st.cars.length > 1) await change([st.cars[st.slot]], 0); ex.go(id, keep); }

  async function start(saved) {
    $('miles').value = 12000; $('gas').value = 3.52;
    try { [CARS, MEDIA] = await Promise.all([get('data/cars.json'), get('data/media.json').catch(() => ({}))]); [RECALLS, OWN, PAIRS] = await Promise.all([get('data/recalls.json').catch(() => null), get('data/ownership.json').catch(() => null), get('data/pairs.json').catch(() => [])]); for (const c of CARS) c.own = OWN?.cars?.[c.id]; deepIds = await get('data/deep/index.json').catch(() => []); } catch { $('card').innerHTML = '<h2>The cars could not be loaded</h2><p>Check your connection and reload the page.</p>'; return; }
    let old = saved; if (!old?.cars) try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (old?.cars) { st = { ...st, ...old }; if (!F.KEEP.includes(st.years)) st.years = 5; for (const k of FIELDS) if (old.f?.[k] != null) $(k).value = old.f[k]; st.wants = (Array.isArray(st.wants) ? st.wants : []).filter(w => WANTS[w]).slice(0, 3); st.garage = { ...F.GARAGES[1][1], ...Object.fromEntries(DIMS.map(([k, , lo, hi]) => [k, Math.min(hi, Math.max(lo, +st.garage?.[k] || F.GARAGES[1][1][k]))])) }; }
    const [hc, hp] = location.hash.slice(1).split('/'), h = clean(hc.split('--')); if (h.length) { st.cars = h; st.slot = 0; }
    st.cars = clean(st.cars); if (!st.cars.length) st.cars = [byId('toyota-rav4')?.id || CARS[0].id];
    await Promise.all(st.cars.map(load));
    $('src').innerHTML = CARS.map(c => `<li>${esc(name(c))}: ${c.src.filter(u => /^https:\/\//.test(u)).map(u => `<a href="${esc(u)}">${esc(new URL(u).hostname.replace('www.', ''))}</a>`).join(', ')}</li>`).join('');
    try { hall = Showroom.open($('stage'), { onFrame: labels, onTurn: () => { st.view = -1; $('shots').querySelectorAll('[aria-pressed=true]').forEach(b => b.setAttribute('aria-pressed', false)); } }); } catch (e) { console.warn(e); document.documentElement.classList.add('flat'); $('stage').insertAdjacentHTML('beforeend', '<p class="no3d">This device can’t show the 3D view. All the facts, costs and comparisons below still work.</p>'); }
    if (hall) bay = Garage.open($('gStage'), hall, gLabels);
    ex = Explore.open({ $, esc, hall: () => hall, car: () => byId(st.cars[st.slot]), cars: () => CARS, deep, units: () => U, fuel: fuelCost, mile: perMile, years: () => st.years, recalls: c => F.recallLine(c, RECALLS), say: id => st.cars.length === 1 && MEDIA[st.cars[0]]?.ride?.[id]?.say, calm, eyes: () => null, only: () => trip?.on && !ex.part ? trip.parts || [] : null,
      paints: paintsOf, paint: c => st.paint[c.id], seats: seatsOf, seat: c => st.seat[c.id] || 0, pickSeat(i) { const id = st.cars[0]; st.seat[id] = i; save(); display(); ex.draw(); hall?.view(-.75, .42); $('seat' + i)?.focus({ preventScroll: true }); },
      trim(v) { const id = st.cars[st.slot], from = document.activeElement?.id; version(id, v); all(); display(); ex.draw(); $(from)?.focus({ preventScroll: true }); }, enter() { endTour(); back = scrollY; trip.set(); }, leave() { apply(); trip.set(); if (trip.on) { scrollTo({ top: back, behavior: 'instant' }); trip.snap(); } partPhoto(); }, moved() { setHash(); partPhoto(); } });
    trip = Trip.open({ $, esc, calm, hall: () => hall, car: () => byId(st.cars[0]), solo: () => st.cars.length === 1 && !photo, away: () => !!ex.part || !!film, facts: id => ex.brief(id), photos: c => MEDIA[c.id]?.ride, aids: () => ex.aids(), paints: paintChips });
    all(true); centre();
    try { await Promise.race([document.fonts.load('800 100px Overpass'), new Promise(r => setTimeout(r, 1500))]); } catch {}
    document.fonts.load('800 100px Overpass').then(() => hall?.rename(), () => {}); hall?.start(); display(true); ex.draw(); if (hp) explore(hp);
    const go = new URLSearchParams(location.search).get('go'); if (go && $(go)) $(go).scrollIntoView();
    window.carSite = { picture, hall, trip, show: (ids, paint = {}) => { st.paint = { ...paint }; change(ids, 0); }, still: (id, y, p, w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); hall.still(id, y, p, c); return c; }, ready: ids => ids.every(i => hall?.cars && byId(i)) && !hall.busy() }; // For tools/make-pictures.mjs
  }
  window.claude?.hot?.snapshot?.(() => st);
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
