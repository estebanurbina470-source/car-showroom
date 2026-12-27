{
  const $ = id => document.getElementById(id), KEY = 'car-showroom-v1';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const PAINTS = [['Glacier white', '#eef1f2'], ['Liquid silver', '#8d979e'], ['Deep black', '#0c0e11'], ['Signal red', '#c20d18'], ['Electric blue', '#0b4fd0'], ['Copper', '#b3541e']];
  const VIEWS = [['Front quarter', .72, .14], ['Front', Math.PI / 2, .06], ['Driver side', 0, .04], ['Rear quarter', -.75, .16], ['Rear', -Math.PI / 2, .08], ['Passenger side', Math.PI, .04], ['Low front', 1.02, .012], ['Overhead', .001, 1.42]];
  const FIELDS = ['miles', 'gas', 'power', 'down', 'apr', 'months', 'max', 'type', 'fuel', 'seats'], TOOLS = ['open', 'lights', 'measure', 'spin', 'line', 'overlay'];
  let film = 0, before = null; // Tour in progress, and the tools to restore after it
  let CARS = [], MEDIA = {}, hall = null, tags = [], shotJob = 0, photo = null;
  let st = { cars: [], slot: 0, paint: {}, on: { spin: true }, f: {}, view: 0, wants: ['price', 'fuel'], metric: false };

  const byId = id => CARS.find(c => c.id === id), usd = n => '$' + Math.round(n).toLocaleString('en-US'), name = c => `${c.make} ${c.model}`, short = c => /^\d/.test(c.model) ? name(c) : c.model;
  const num = id => Math.max(0, parseFloat($(id).value) || 0);
  // Sizes are stored in US units and shown in whichever the visitor picked.
  const U = {
    len: n => st.metric ? Math.round(n * 2.54) + ' cm' : n + ' in', vol: n => st.metric ? Math.round(n * 28.3168).toLocaleString('en-US') + ' L' : n + ' cu ft',
    lb: n => st.metric ? (Math.round(n * .4536 / 5) * 5).toLocaleString('en-US') + ' kg' : n.toLocaleString('en-US') + ' lb', dist: n => st.metric ? Math.round(n * 1.609) + ' km' : n + ' mi',
    mpg: n => st.metric ? (235.215 / n).toFixed(1) + ' L/100 km' : n + ' mpg', kwh: n => st.metric ? (n / 1.609).toFixed(1) + ' kWh per 100 km' : n + ' kWh per 100 miles',
  };
  const miles = () => st.metric ? num('miles') / 1.609 : num('miles'), gallon = () => st.metric ? num('gas') * 3.785 : num('gas');
  const loan = c => { const p = Math.max(0, c.price - num('down')), i = num('apr') / 1200, n = Math.max(1, num('months')); return i ? p * i / (1 - (1 + i) ** -n) : p / n; };
  const fuelCost = c => c.kwh ? miles() * c.kwh / 100 * num('power') / 100 : c.mpg ? miles() / c.mpg * gallon() : null;
  const clean = l => [...new Set(l)].filter(byId).slice(0, 3);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function save() { st.f = { ...Object.fromEntries(FIELDS.map(k => [k, $(k).value])), metric: st.metric }; try { localStorage.setItem(KEY, JSON.stringify(film ? { ...st, on: before } : st)); } catch {} }
  // The address names the cars on display, so a copied link opens the same view.
  function setHash() { const h = '#' + st.cars.join('--'); if (location.hash !== h) location.replace(h); }
  function dress() { for (const id of st.cars) if (st.paint[id] == null) st.paint[id] = [3, 4, 0, 1, 5, 2].find(k => !st.cars.some(o => st.paint[o] === k)) ?? 0; }

  function slots() {
    $('slots').innerHTML = st.cars.map((id, i) => `<div class="slot"><button type="button" id="slot${i}" data-slot="${i}" aria-pressed="${i === st.slot}">${esc(short(byId(id)))}</button>${st.cars.length > 1 ? `<button type="button" id="off${i}" data-off="${i}" aria-label="Remove ${esc(name(byId(id)))}">×</button>` : ''}</div>`).join('') + (st.cars.length < 3 ? `<button type="button" id="add">+ Compare</button>` : '');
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
  function card(fresh) {
    const c = byId(st.cars[st.slot]), keys = [[c.hp, 'horsepower'], c.range ? st.metric ? [Math.round(c.range * 1.609), 'km range'] : [c.range, 'mile range'] : c.mpg ? st.metric ? [+(235.215 / c.mpg).toFixed(1), 'L/100 km'] : [c.mpg, 'mpg combined'] : null, [c.seats, 'seats']].filter(Boolean), real = MEDIA[c.id];
    $('card').innerHTML = `<h2>${esc(name(c))}</h2><p class="trim">${esc(`${c.year} ${c.trim}, ${c.fuel.toLowerCase()}`)}</p><p class="price"><span data-n="${c.price}" data-pre="$">${usd(c.price)}</span></p><div class="keys">${keys.map(k => `<div><b data-n="${k[0]}">${k[0].toLocaleString('en-US')}</b><span>${k[1]}</span></div>`).join('')}</div>` +
      (real?.spin || real?.model ? '' : `<div class="sw" role="group" aria-label="Paint">${PAINTS.map((p, i) => `<button type="button" id="paint${i}" data-paint="${i}" aria-pressed="${st.paint[c.id] === i}" aria-label="${p[0]}" title="${p[0]}"><i style="background:${p[1]}"></i></button>`).join('')}</div>`);
    if (fresh) count($('card'));
  }

  const DRIVE = { Front: 'front-wheel drive', Rear: 'rear-wheel drive', All: 'all-wheel drive', Four: 'four-wheel drive' };
  const ROWS = [
    ['Price before destination', c => c.price, usd, 'low'],
    ['Fuel or charging per year', fuelCost, usd, 'low', c => c.kwh ? U.kwh(c.kwh) : U.mpg(c.mpg) + ' combined'],
    ['Loan payment per month', loan, usd, 'low'],
    ['Loan plus fuel per month', c => fuelCost(c) == null ? null : loan(c) + fuelCost(c) / 12, usd, 'low'],
    ['Electric range', c => c.range, U.dist, 'high', null, c => c.fuel === 'Electric', c => c.fuel === 'Electric' ? 'Not listed' : 'Uses gas'],
    ['Horsepower', c => c.hp, n => n + ' hp', 'high', c => [c.engine, DRIVE[c.drive]].filter(Boolean).join(', ')],
    ['Seats', c => c.seats, String, 'high'],
    ['Rear legroom', c => c.legR, U.len, 'high'],
    ['Cargo with seats up', c => c.cargo, U.vol, 'high', c => c.type === 'Truck' ? 'open bed' : c.type === 'Sedan' ? 'trunk' : /third row/i.test(c.note) ? 'behind third row' : 'behind rear seats'],
    ['Towing, up to', c => c.tow, U.lb, 'high'],
    ['Government crash rating', c => c.stars, n => n + ' of 5 stars', 'high', null, c => c.stars],
    ['Length', c => c.len, U.len, null, c => `${U.len(c.wid)} wide, ${U.len(c.hgt)} tall`],
    ['Price in Canada', c => c.priceCA, n => 'C' + usd(n), 'low', null, c => c.priceCA],
    ['Basic warranty', c => c.warrantyBasic, String, null, null, c => c.warrantyBasic],
  ];
  function numbers() {
    const cs = st.cars.map(byId), n = cs.length; document.documentElement.style.setProperty('--n', n);
    $('cmpTitle').textContent = n > 1 ? 'Side by side' : 'The numbers'; $('rows').className = n > 1 ? '' : 'one'; $('names').hidden = n < 2;
    $('names').innerHTML = cs.map(c => `<div><b>${esc(name(c))}</b><span>${esc(c.year + ' ' + c.trim)}</span></div>`).join('');
    const old = [...document.querySelectorAll('#rows .track i')].map(e => e.style.width);
    $('rows').innerHTML = ROWS.filter(r => !r[5] || cs.some(r[5])).map(([t, get, f, best, sub, , none]) => {
      const vals = cs.map(get), real = vals.filter(v => v != null), top = Math.max(...CARS.map(get).filter(v => typeof v === 'number'), 1), kinds = t.startsWith('Cargo') ? new Set(cs.map(sub)).size : 1;
      const win = best && real.length > 1 && kinds === 1 && new Set(real.map(f)).size > 1 ? f(Math[best === 'low' ? 'min' : 'max'](...real)) : null;
      return `<div class="row"><h3>${t}</h3><div>${cs.map((c, i) => { const v = vals[i]; if (v == null) return `<div class="val"><b class="none">${none ? none(c) : 'Not listed'}</b></div>`; const w = f(v) === win, note = [w ? 'Best here' : '', sub ? sub(c) : ''].filter(Boolean).join(', '); return `<div class="val${w ? ' best' : ''}"><b>${esc(f(v))}</b>${note ? `<small>${esc(note)}</small>` : ''}${typeof v === 'number' ? `<div class="track"><i style="width:${(v / top * 100).toFixed(1)}%"></i></div>` : ''}</div>`; }).join('')}</div></div>`;
    }).join('');
    const bars = [...document.querySelectorAll('#rows .track i')]; if (old.length === bars.length && !calm.matches) bars.forEach((b, i) => { const to = b.style.width; if (old[i] === to) return; b.style.width = old[i]; b.offsetWidth; b.style.width = to; });
  }

  // Plain-language differences: against each other, or one car against the average of its type.
  const GAPS = [
    ['price', c => c.price, -1, 300, d => usd(d), ['less to buy', 'more to buy']],
    ['fuel', fuelCost, -1, 40, d => usd(d), ['less fuel cost a year', 'more fuel cost a year']],
    ['hp', c => c.hp, 1, 8, d => Math.round(d) + ' hp', ['more power', 'less power']],
    ['seats', c => c.seats, 1, 1, d => { const n = Math.round(d); return n + (n > 1 ? ' seats' : ' seat'); }, ['more', 'fewer']],
    ['legR', c => c.legR, 1, 1, d => U.len(+d.toFixed(1)), ['more rear legroom', 'less rear legroom']],
    ['tow', c => c.tow, 1, 250, d => U.lb(Math.round(d / 50) * 50), ['more towing', 'less towing']],
    ['len', c => c.len, -1, 3, d => U.len(+d.toFixed(1)), ['shorter to park', 'longer to park']],
  ];
  function glance() {
    const cs = st.cars.map(byId), solo = cs.length === 1, mates = CARS.filter(c => c.type === cs[0].type && c !== cs[0]), kind = { SUV: 'SUVs', Sedan: 'sedans', Truck: 'pickups' }[cs[0].type] || 'cars';
    const mean = get => { const v = mates.map(get).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b) / v.length : null; };
    $('cmpNote').textContent = solo ? mates.length ? `Against the average of the other ${mates.length} ${kind} here` : '' : 'What sets each one apart';
    $('glance').innerHTML = cs.map(c => {
      const good = [], bad = [];
      for (const [, get, dir, min, f, words] of GAPS) {
        const v = get(c); if (v == null) continue;
        let ref; if (solo) ref = mean(get); else { const o = cs.filter(x => x !== c).map(get); if (o.some(x => x == null)) continue; const best = dir * Math.max(...o.map(x => x * dir)), worst = dir * Math.min(...o.map(x => x * dir)); ref = (v - best) * dir > 0 ? best : (worst - v) * dir > 0 ? worst : v; }
        if (ref == null) continue; const d = (v - ref) * dir; if (Math.abs(d) < min) continue; (d > 0 ? good : bad).push([f(Math.abs(d)), words[d > 0 ? 0 : 1]]);
      }
      const li = (l, k) => l.map(x => `<li class="${k}"><b>${x[0]}</b> ${x[1]}</li>`).join('');
      return `<div><h3>${solo ? '' : esc(name(c))}</h3><ul>${li(good, 'up')}${li(bad, 'down')}${good.length + bad.length ? '' : '<li>No large differences in the listed figures</li>'}</ul></div>`;
    }).join('');
  }

  const WANTS = { price: ['Low price', c => -c.price, c => usd(c.price)], fuel: ['Low fuel cost', c => fuelCost(c) == null ? null : -fuelCost(c), c => usd(fuelCost(c)) + ' fuel a year'], hp: ['Power', c => c.hp, c => c.hp + ' hp'], leg: ['Rear legroom', c => c.legR, c => U.len(c.legR) + ' rear legroom'], cargo: ['Cargo space', c => c.cargo, c => U.vol(c.cargo) + ' cargo'], tow: ['Towing', c => c.tow, c => 'tows ' + U.lb(c.tow)], park: ['Easy to park', c => -c.len, c => U.len(c.len) + ' long'] };
  function match() {
    const pool = CARS.filter(c => c.price <= +$('max').value && (!$('type').value || c.type === $('type').value) && c.fuel.includes($('fuel').value) && c.seats >= +$('seats').value), all = st.wants.reduce((s, _, i) => s + 3 - i, 0);
    // Share of the other cars this one beats, with ties counting half.
    const rank = (c, get) => { const v = get(c); if (v == null) return 0; if (pool.length < 2) return 1; let k = 0; for (const o of pool) if (o !== c) { const w = get(o); k += w == null || v > w ? 1 : v === w ? .5 : 0; } return k / (pool.length - 1); };
    return pool.map(c => ({ c, score: all ? st.wants.reduce((s, w, i) => s + (3 - i) * rank(c, WANTS[w][1]), 0) / all : 0 })).sort((a, b) => b.score - a.score || a.c.price - b.c.price);
  }
  function lineup() {
    $('maxOut').textContent = usd($('max').value);
    $('wants').innerHTML = Object.entries(WANTS).map(([k, w]) => { const i = st.wants.indexOf(k); return `<button type="button" id="want-${k}" data-want="${k}" aria-pressed="${i >= 0}">${i >= 0 ? `<i>${i + 1}</i>` : ''}${w[0]}</button>`; }).join('');
    const out = match(), ranked = st.wants.length > 0 && out.length > 0; $('count').textContent = `${out.length} of ${CARS.length} cars fit`;
    const top = ranked ? out.slice(0, 3) : [];
    $('top3').innerHTML = top.length ? `<div class="podium">${top.map(({ c, score }, i) => `<article class="${i ? '' : 'first'}"><p class="pct"><b>${Math.round(score * 100)}</b> match</p><h3>${esc(name(c))}</h3><p>${esc(`${c.year} ${c.trim}`)}</p><ul>${st.wants.map(w => `<li>${WANTS[w][1](c) == null ? WANTS[w][0] + ' not listed' : WANTS[w][2](c)}</li>`).join('')}</ul><button type="button" id="see-${c.id}" data-see="${c.id}">View in showroom</button></article>`).join('')}</div>${top.length > 1 ? `<button type="button" id="trio" class="play">Compare these ${top.length === 3 ? 'three' : 'two'}</button>` : ''}` : '';
    $('list').innerHTML = out.slice(top.length).map(({ c, score }) => { const f = fuelCost(c), on = st.cars.includes(c.id); return `<li><div><strong>${esc(name(c))}</strong><small>${esc(`${c.year} ${c.trim}`)}</small></div><span>${ranked ? Math.round(score * 100) : '–'}<small>match</small></span><span>${usd(c.price)}<small>price</small></span><span>${f == null ? '–' : usd(f)}<small>fuel a year</small></span><span>${c.hp} hp<small>power</small></span><div class="go"><button type="button" id="see-${c.id}" data-see="${c.id}" aria-label="View ${esc(name(c))}">View</button><button type="button" id="cmp-${c.id}" data-cmp="${c.id}" aria-pressed="${on}" aria-label="Compare ${esc(name(c))}">${on ? 'On display' : 'Compare'}</button></div></li>`; }).join('') || (out.length ? '' : '<li><div><strong>No cars match</strong><small>Raise the price or loosen a filter.</small></div></li>');
  }
  function units() {
    $('metric').setAttribute('aria-pressed', st.metric); $('milesL').textContent = st.metric ? 'Kilometers per year' : 'Miles per year'; $('gasL').textContent = st.metric ? 'Gas, $ per liter' : 'Gas, $ per gallon';
  }

  // A short film of one car. Any touch, click or key ends it.
  function endTour() { if (!film) return; film = 0; Object.assign(st.on, before); $('cap').hidden = true; $('hall').classList.remove('film'); $('tour').textContent = 'Play tour'; slots(); apply(); hall?.view(VIEWS[0][1], VIEWS[0][2]); }
  async function tour() {
    if (!hall) return; if (st.cars.length > 1) { const c = st.cars[st.slot]; change([c], 0); await new Promise(r => setTimeout(r, 1900)); }
    const c = byId(st.cars[0]), id = film = Date.now(), f = fuelCost(c); before = Object.fromEntries(TOOLS.map(k => [k, !!st.on[k]]));
    const base = { open: false, lights: false, measure: false, spin: false, line: false, overlay: false };
    const scenes = [
      [[1.25, .03, 1.75, -.55, -.05], { lights: true }, `${c.hp} hp`, [c.engine, DRIVE[c.drive]].filter(Boolean).join(', ') || c.fuel],
      [[0, .04, 1], { measure: true }, U.len(c.len), 'from nose to tail'],
      [[.5, .3, 1.15], { open: true }, `${c.seats} seats`, c.legR ? `${U.len(c.legR)} of rear legroom` : ''],
      c.cargo && [[-.95, .3, 1.45, .4, .1], { open: true }, U.vol(c.cargo), ROWS.find(r => r[0].startsWith('Cargo'))[4](c) + ' for cargo'],
      c.tow && [[-1.2, .07, 1.6, .5, -.05], { lights: true }, U.lb(c.tow), 'towing, up to'],
      [[.8, .13, 1], {}, usd(c.price), f == null ? 'before destination' : `and about ${usd(f)} a year in ${c.kwh ? 'charging' : 'fuel'}`],
    ].filter(Boolean);
    $('hall').classList.add('film'); $('tour').textContent = 'Stop tour'; $('hall').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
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
      const list = await Promise.all(st.cars.map(async id => { const s = byId(id), url = !models[id] && MEDIA[id]?.model; let model = null; if (url) try { model = await Showroom.model(url, s); } catch { console.warn('Could not load the 3D model for ' + id); } return { id, spec: s, paint: PAINTS[st.paint[id]][1], model }; }));
      if (list.map(l => l.id).join() !== st.cars.join()) return;
      hall.name(st.cars.map(id => short(byId(id))).join('  /  ')); apply(); await hall.cars(spin?.length ? [] : list);
    }
    shots(first ? 2600 : 1900);
  }
  function apply() { hall?.set({ open: !!st.on.open, lights: !!st.on.lights, spin: !!st.on.spin, overlay: !!st.on.overlay && st.cars.length > 1, row: !!st.on.line && st.cars.length > 1 }); }
  function shots(wait) {
    const id = st.cars[st.slot], c = byId(id), stills = MEDIA[id]?.stills, job = ++shotJob; $('angleNote').textContent = stills ? name(c) : `${name(c)}, 3D mockup. Choose one to move there.`;
    if (stills) { $('shots').innerHTML = stills.map(([t, u], i) => `<button type="button" data-view="${i}"><img loading="lazy" src="${esc(u)}" alt="${esc(name(c) + ', ' + t)}"><span>${esc(t)}</span></button>`).join(''); return; }
    if (!$('shots').querySelector('canvas')) $('shots').innerHTML = VIEWS.map((v, i) => `<button type="button" id="view${i}" data-view="${i}"><canvas width="480" height="300"></canvas><span>${v[0]}</span></button>`).join('');
    $('shots').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === st.view));
    if (!hall) return; let i = 0;
    const step = () => { if (job !== shotJob) return; if (hall.busy()) { setTimeout(step, 200); return; } hall.still(id, VIEWS[i][1], VIEWS[i][2], $('shots').querySelectorAll('canvas')[i]); if (++i < VIEWS.length) setTimeout(step, 60); };
    setTimeout(step, calm.matches ? 30 : wait);
  }

  function labels(project, items, { yaw }) {
    const want = [];
    for (const it of items) {
      const c = byId(it.id), p = it.car.root.position, { L, W, H } = it.car; if (!c) continue;
      if (items.length > 1) want.push([project(p.x, H + it.open * (it.car.lift || 0), p.z), name(c), -30]);
      if (st.on.measure) { const s = Math.cos(yaw) >= 0 ? 1 : -1, e = Math.sin(yaw) >= 0 ? -1 : 1; want.push([project(p.x, 0, p.z + s * (W / 2 + .25)), `${U.len(c.len)} long`, 4], [project(p.x + e * (L / 2 + .3), .1, p.z), `${U.len(c.wid)} wide`, 0], [project(p.x - e * L * .12, H, p.z), `${U.len(c.hgt)} tall`, items.length > 1 ? -60 : -30]); }
    }
    while (tags.length < want.length) { const d = document.createElement('div'); d.className = 'tag'; $('stage').append(d); tags.push(d); }
    const Wd = $('stage').clientWidth, Hd = $('stage').clientHeight, used = [];
    tags.forEach((t, i) => { t.hidden = !want[i]; if (!want[i]) return; const [[x0, y0], text, dy] = want[i]; if (t.textContent !== text) { t.textContent = text; t.w = 0; } const w = t.w ||= t.offsetWidth, x = Math.min(Wd - w - 6, Math.max(6, x0 - w / 2)); let y = Math.min(Hd - 32, Math.max(4, y0 + dy)); for (let k = 0; k < 6; k++) { const hit = used.find(u => x < u[0] + u[2] + 6 && u[0] < x + w + 6 && Math.abs(y - u[1]) < 32); if (!hit) break; y = hit[1] + (dy < 0 && hit[1] > 40 ? -33 : 33); } used.push([x, y, w]); t.style.transform = `translate(${x}px,${y}px)`; });
    if (photo) { const s = MEDIA[st.cars[st.slot]].spin, k = ((Math.round(yaw / (Math.PI * 2) * s.length) % s.length) + s.length) % s.length; if (photo.k !== k) { photo.k = k; photo.src = s[k]; } }
  }

  function all(fresh) { st.cars = clean(st.cars); st.slot = Math.min(st.slot, st.cars.length - 1); dress(); setHash(); slots(); card(fresh); units(); numbers(); glance(); lineup(); save(); }
  function change(list, slot) { st.cars = clean(list); st.slot = Math.max(0, Math.min(slot, st.cars.length - 1)); all(true); centre(true); display(); }
  function pick(id) { const at = st.cars.indexOf(id); if (at >= 0) { st.slot = at; all(true); centre(true); shots(100); return; } const l = [...st.cars]; l[st.slot] = id; change(l, st.slot); }
  function step(d) { let i = CARS.findIndex(c => c.id === st.cars[st.slot]); do i = (i + d + CARS.length) % CARS.length; while (st.cars.includes(CARS[i].id) && st.cars.length < CARS.length); pick(CARS[i].id); }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (film && b?.id !== 'tour') endTour(); if (!b) return; const d = b.dataset, id = b.id, smooth = calm.matches ? 'auto' : 'smooth';
    if (d.pick) pick(d.pick);
    else if (d.slot) { st.slot = +d.slot; all(true); centre(true); shots(100); }
    else if (d.off) change(st.cars.filter((_, i) => i !== +d.off), 0);
    else if (d.paint) { const c = st.cars[st.slot]; st.paint[c] = +d.paint; card(); save(); display(); }
    else if (d.view) { st.view = +d.view; $('shots').querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', i === st.view)); const v = VIEWS[st.view]; if (v) hall?.view(v[1], v[2]); $('hall').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); }
    else if (d.see) { if (!st.cars.includes(d.see)) change([d.see], 0); else pick(d.see); $('hall').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); }
    else if (d.cmp) { if (st.cars.includes(d.cmp)) { if (st.cars.length > 1) change(st.cars.filter(c => c !== d.cmp), 0); } else { const l = [...st.cars.slice(0, 2), d.cmp]; change(l, l.length - 1); } }
    else if (d.go) $(d.go).scrollIntoView({ behavior: smooth });
    else if (d.want) { st.wants = st.wants.includes(d.want) ? st.wants.filter(w => w !== d.want) : [...st.wants.slice(0, 2), d.want]; lineup(); save(); }
    else if (id === 'trio') { change(match().slice(0, 3).map(m => m.c.id), 0); $('hall').scrollIntoView({ behavior: smooth }); }
    else if (id === 'tour') film ? endTour() : tour();
    else if (id === 'metric') { const m = miles(), g = gallon(); st.metric = !st.metric; $('miles').value = Math.round(st.metric ? m * 1.609 : m); $('gas').value = (st.metric ? g / 3.785 : g).toFixed(2); all(); apply(); }
    else if (id === 'share') { navigator.clipboard.writeText(location.href).then(() => { b.textContent = 'Link copied'; }, () => { b.textContent = 'Copy the address bar'; }); setTimeout(() => { b.textContent = 'Copy link'; }, 2500); }
    else if (id === 'add') { const c = byId(st.cars[0]), o = CARS.filter(x => !st.cars.includes(x.id)).sort((x, y) => (y.type === c.type) - (x.type === c.type) || Math.abs(x.price - c.price) - Math.abs(y.price - c.price))[0]; change([...st.cars, o.id], st.cars.length); }
    else if (id === 'prev') step(-1); else if (id === 'next') step(1);
    else if (TOOLS.includes(id)) { st.on[id] = !st.on[id]; if (id === 'line' && st.on.line) { st.on.overlay = false; hall?.view(0, .05); } if (id === 'overlay' && st.on.overlay) { st.on.line = false; hall?.view(0, .05); } slots(); apply(); save(); }
    if (id) $(id)?.focus({ preventScroll: true });
  });
  for (const k of FIELDS) $(k).addEventListener('input', () => { numbers(); glance(); lineup(); save(); });
  $('stage').addEventListener('pointerdown', endTour); addEventListener('keydown', e => { if (e.key === 'Escape') endTour(); });
  addEventListener('hashchange', () => { const l = clean(location.hash.slice(1).split('--')); if (l.length && l.join() !== st.cars.join()) change(l, 0); });

  async function start(saved) {
    $('miles').value = 12000; $('gas').value = 3.52; $('share').hidden = self !== top;
    const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.json(); };
    try { [CARS, MEDIA] = await Promise.all([get('data/cars.json'), get('data/media.json').catch(() => ({}))]); } catch { $('card').innerHTML = '<h2>The cars could not be loaded</h2><p>Check your connection and reload the page.</p>'; return; }
    let old = saved; if (!old?.cars) try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (old?.cars) { st = { ...st, ...old }; for (const k of FIELDS) if (old.f?.[k] != null) $(k).value = old.f[k]; st.wants = (Array.isArray(st.wants) ? st.wants : []).filter(w => WANTS[w]).slice(0, 3); }
    const h = clean(location.hash.slice(1).split('--')); if (h.length) { st.cars = h; st.slot = 0; }
    st.cars = clean(st.cars); if (!st.cars.length) st.cars = [byId('toyota-rav4')?.id || CARS[0].id];
    $('src').innerHTML = CARS.map(c => `<li>${esc(name(c))}: ${c.src.filter(u => /^https:\/\//.test(u)).map(u => `<a href="${esc(u)}">${esc(new URL(u).hostname.replace('www.', ''))}</a>`).join(', ')}</li>`).join('');
    try { hall = Showroom.open($('stage'), { onFrame: labels, onTurn: () => { st.view = -1; $('shots').querySelectorAll('[aria-pressed=true]').forEach(b => b.setAttribute('aria-pressed', false)); } }); } catch (e) { console.warn(e); $('stage').textContent = ''; }
    all(true); centre();
    try { await Promise.race([document.fonts.load('600 100px Saira'), new Promise(r => setTimeout(r, 1500))]); } catch {}
    hall?.start(); display(true);
  }
  window.claude?.hot?.snapshot?.(() => st);
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
