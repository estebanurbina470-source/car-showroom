{
  const $ = id => document.getElementById(id), KEY = 'car-showroom-v1';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const PAINTS = [['Glacier white', '#eef1f2'], ['Liquid silver', '#8d979e'], ['Deep black', '#0c0e11'], ['Signal red', '#c20d18'], ['Electric blue', '#0b4fd0'], ['Copper', '#b3541e']];
  const VIEWS = [['Front quarter', .72, .14], ['Front', Math.PI / 2, .06], ['Driver side', 0, .04], ['Rear quarter', -.75, .16], ['Rear', -Math.PI / 2, .08], ['Passenger side', Math.PI, .04], ['Low front', 1.02, .012], ['Overhead', .001, 1.42]];
  const FIELDS = ['miles', 'gas', 'power', 'max', 'type', 'fuel', 'seats', 'sort'], TOOLS = ['open', 'lights', 'measure', 'spin', 'line', 'overlay'];
  let CARS = [], MEDIA = {}, hall = null, tags = [], shotJob = 0, photo = null;
  let st = { cars: [], slot: 0, paint: {}, on: { spin: true }, f: {}, view: 0 };

  const byId = id => CARS.find(c => c.id === id), usd = n => '$' + Math.round(n).toLocaleString('en-US'), name = c => `${c.make} ${c.model}`, short = c => /^\d/.test(c.model) ? name(c) : c.model;
  const num = id => Math.max(0, parseFloat($(id).value) || 0);
  const fuelCost = c => c.kwh ? num('miles') * c.kwh / 100 * num('power') / 100 : c.mpg ? num('miles') / c.mpg * num('gas') : null;
  const clean = l => [...new Set(l)].filter(byId).slice(0, 3);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function save() { st.f = Object.fromEntries(FIELDS.map(k => [k, $(k).value])); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} }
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
    const step = t => { const k = Math.min(1, Math.max(0, t - t0) / 900), e = 1 - (1 - k) ** 3; for (const [el, n, pre] of els) el.textContent = pre + (n % 1 && k === 1 ? n : Math.round(n * e)).toLocaleString('en-US'); if (k < 1) counting = requestAnimationFrame(step); };
    counting = requestAnimationFrame(step);
  }
  function card(fresh) {
    const c = byId(st.cars[st.slot]), keys = [[c.hp, 'horsepower'], c.range ? [c.range, 'mile range'] : c.mpg ? [c.mpg, 'mpg combined'] : null, [c.seats, 'seats']].filter(Boolean), real = MEDIA[c.id];
    $('card').innerHTML = `<h2>${esc(name(c))}</h2><p class="trim">${esc(`${c.year} ${c.trim}, ${c.fuel.toLowerCase()}`)}</p><p class="price"><span data-n="${c.price}" data-pre="$">${usd(c.price)}</span></p><div class="keys">${keys.map(k => `<div><b data-n="${k[0]}">${k[0].toLocaleString('en-US')}</b><span>${k[1]}</span></div>`).join('')}</div>` +
      (real?.spin || real?.model ? '' : `<div class="sw" role="group" aria-label="Paint">${PAINTS.map((p, i) => `<button type="button" id="paint${i}" data-paint="${i}" aria-pressed="${st.paint[c.id] === i}" aria-label="${p[0]}" title="${p[0]}"><i style="background:${p[1]}"></i></button>`).join('')}</div>`);
    if (fresh) count($('card'));
  }

  const DRIVE = { Front: 'front-wheel drive', Rear: 'rear-wheel drive', All: 'all-wheel drive', Four: 'four-wheel drive' };
  const ROWS = [
    ['Price before destination', c => c.price, usd, 'low'],
    ['Fuel or charging per year', fuelCost, usd, 'low', c => c.kwh ? `${c.kwh} kWh per 100 miles` : `${c.mpg} mpg combined`],
    ['Electric range', c => c.range, n => n + ' mi', 'high', null, c => c.fuel === 'Electric', c => c.fuel === 'Electric' ? 'Not listed' : 'Uses gas'],
    ['Horsepower', c => c.hp, n => n + ' hp', 'high', c => [c.engine, DRIVE[c.drive]].filter(Boolean).join(', ')],
    ['Seats', c => c.seats, String, 'high'],
    ['Rear legroom', c => c.legR, n => n + ' in', 'high'],
    ['Cargo with seats up', c => c.cargo, n => n + ' cu ft', 'high', c => c.type === 'Truck' ? 'open bed' : c.type === 'Sedan' ? 'trunk' : /third row/i.test(c.note) ? 'behind third row' : 'behind rear seats'],
    ['Towing, up to', c => c.tow, n => n.toLocaleString('en-US') + ' lb', 'high'],
    ['Government crash rating', c => c.stars, n => n + ' of 5 stars', 'high', null, c => c.stars],
    ['Length', c => c.len, n => n + ' in', null, c => `${c.wid} in wide, ${c.hgt} in tall`],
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
  function lineup() {
    $('maxOut').textContent = usd($('max').value); const s = $('sort').value, key = c => s === 'fuelCost' ? fuelCost(c) ?? 1e9 : s === 'hp' ? -c.hp : c[s];
    const out = CARS.filter(c => c.price <= +$('max').value && (!$('type').value || c.type === $('type').value) && c.fuel.includes($('fuel').value) && c.seats >= +$('seats').value).sort((a, b) => key(a) - key(b));
    $('count').textContent = `${out.length} of ${CARS.length} cars`;
    $('list').innerHTML = out.map(c => { const f = fuelCost(c), on = st.cars.includes(c.id); return `<li><div><strong>${esc(name(c))}</strong><small>${esc(`${c.year} ${c.trim}`)}</small></div><span>${usd(c.price)}<small>price</small></span><span>${f == null ? '–' : usd(f)}<small>fuel a year</small></span><span>${c.hp} hp<small>power</small></span><span>${c.seats}<small>seats</small></span><div class="go"><button type="button" id="see-${c.id}" data-see="${c.id}" aria-label="View ${esc(name(c))}">View</button><button type="button" id="cmp-${c.id}" data-cmp="${c.id}" aria-pressed="${on}" aria-label="Compare ${esc(name(c))}">${on ? 'On display' : 'Compare'}</button></div></li>`; }).join('') || '<li><div><strong>No cars match</strong><small>Raise the price or loosen a filter.</small></div></li>';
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
      if (st.on.measure) { const s = Math.cos(yaw) >= 0 ? 1 : -1, e = Math.sin(yaw) >= 0 ? -1 : 1; want.push([project(p.x, 0, p.z + s * (W / 2 + .25)), `${c.len} in long`, 4], [project(p.x + e * (L / 2 + .3), .1, p.z), `${c.wid} in wide`, 0], [project(p.x - e * L * .12, H, p.z), `${c.hgt} in tall`, items.length > 1 ? -60 : -30]); }
    }
    while (tags.length < want.length) { const d = document.createElement('div'); d.className = 'tag'; $('stage').append(d); tags.push(d); }
    const Wd = $('stage').clientWidth, Hd = $('stage').clientHeight, used = [];
    tags.forEach((t, i) => { t.hidden = !want[i]; if (!want[i]) return; const [[x0, y0], text, dy] = want[i]; if (t.textContent !== text) { t.textContent = text; t.w = 0; } const w = t.w ||= t.offsetWidth, x = Math.min(Wd - w - 6, Math.max(6, x0 - w / 2)); let y = Math.min(Hd - 32, Math.max(4, y0 + dy)); for (let k = 0; k < 6; k++) { const hit = used.find(u => x < u[0] + u[2] + 6 && u[0] < x + w + 6 && Math.abs(y - u[1]) < 32); if (!hit) break; y = hit[1] + (dy < 0 && hit[1] > 40 ? -33 : 33); } used.push([x, y, w]); t.style.transform = `translate(${x}px,${y}px)`; });
    if (photo) { const s = MEDIA[st.cars[st.slot]].spin, k = ((Math.round(yaw / (Math.PI * 2) * s.length) % s.length) + s.length) % s.length; if (photo.k !== k) { photo.k = k; photo.src = s[k]; } }
  }

  function all(fresh) { st.cars = clean(st.cars); st.slot = Math.min(st.slot, st.cars.length - 1); dress(); setHash(); slots(); card(fresh); numbers(); lineup(); save(); }
  function change(list, slot) { st.cars = clean(list); st.slot = Math.max(0, Math.min(slot, st.cars.length - 1)); all(true); centre(true); display(); }
  function pick(id) { const at = st.cars.indexOf(id); if (at >= 0) { st.slot = at; all(true); centre(true); shots(100); return; } const l = [...st.cars]; l[st.slot] = id; change(l, st.slot); }
  function step(d) { let i = CARS.findIndex(c => c.id === st.cars[st.slot]); do i = (i + d + CARS.length) % CARS.length; while (st.cars.includes(CARS[i].id) && st.cars.length < CARS.length); pick(CARS[i].id); }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, id = b.id;
    if (d.pick) pick(d.pick);
    else if (d.slot) { st.slot = +d.slot; all(true); centre(true); shots(100); }
    else if (d.off) change(st.cars.filter((_, i) => i !== +d.off), 0);
    else if (d.paint) { const c = st.cars[st.slot]; st.paint[c] = +d.paint; card(); save(); display(); }
    else if (d.view) { st.view = +d.view; $('shots').querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', i === st.view)); const v = VIEWS[st.view]; if (v) hall?.view(v[1], v[2]); $('hall').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); }
    else if (d.see) { if (!st.cars.includes(d.see)) change([d.see], 0); else pick(d.see); $('hall').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); }
    else if (d.cmp) { if (st.cars.includes(d.cmp)) { if (st.cars.length > 1) change(st.cars.filter(c => c !== d.cmp), 0); } else { const l = [...st.cars.slice(0, 2), d.cmp]; change(l, l.length - 1); } }
    else if (id === 'add') { const c = byId(st.cars[0]), o = CARS.filter(x => !st.cars.includes(x.id)).sort((x, y) => (y.type === c.type) - (x.type === c.type) || Math.abs(x.price - c.price) - Math.abs(y.price - c.price))[0]; change([...st.cars, o.id], st.cars.length); }
    else if (id === 'prev') step(-1); else if (id === 'next') step(1);
    else if (TOOLS.includes(id)) { st.on[id] = !st.on[id]; if (id === 'line' && st.on.line) { st.on.overlay = false; hall?.view(0, .05); } if (id === 'overlay' && st.on.overlay) { st.on.line = false; hall?.view(0, .05); } slots(); apply(); save(); }
    if (id) $(id)?.focus({ preventScroll: true });
  });
  for (const k of FIELDS) $(k).addEventListener('input', () => { numbers(); lineup(); save(); });
  addEventListener('hashchange', () => { const l = clean(location.hash.slice(1).split('--')); if (l.length && l.join() !== st.cars.join()) change(l, 0); });

  async function start(saved) {
    const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.json(); };
    try { [CARS, MEDIA] = await Promise.all([get('data/cars.json'), get('data/media.json').catch(() => ({}))]); } catch { $('card').innerHTML = '<h2>The cars could not be loaded</h2><p>Check your connection and reload the page.</p>'; return; }
    let old = saved; if (!old?.cars) try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (old?.cars) { st = { ...st, ...old }; for (const k of FIELDS) if (old.f?.[k] != null) $(k).value = old.f[k]; }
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
