// The ride: scrolling carries the camera along one unbroken path around, into and through the car.
// Works for any car: the path is worked out from the car's own size, windows and seats.
const Trip = (() => {
  // o: outside camera [turn, tilt, closeness, place along the car, height]. in: a camera inside, from `spots`. part: whose facts the card shows.
  // The rest is what the hall does there. A key without a part is only passed through.
  const KEYS = [
    { id: 'start', name: 'Start', o: [1.0, .03, 1.12, 0, .3], sun: .34, lamps: 1, side: .2 },
    { id: 'size', name: 'Size', part: 'size', o: [0, .045, .84, 0, 0], sun: .8, measure: true, spot: [0, 1.14, 0] },
    { id: 'power', name: 'Engine', part: 'power', o: [1.0, .26, 1.5, -.42, .05], ghost: 1, spot: 'power' },
    { o: [Math.PI / 2, .34, 2.1, -.3, .55], ghost: .5 },
    { id: 'front-seats', name: 'Front seats', part: 'front-seats', in: 'dash' },
    { in: 'mid' },
    { in: 'turn' },
    { id: 'screen', name: 'Screen', part: 'screen', in: 'driver' },
    { id: 'rear-seats', name: 'Back seats', part: 'rear-seats', in: 'back' },
    { in: 'out', open: .5 },
    { id: 'cargo', name: 'Trunk', part: 'cargo', o: [-1.0, .3, 1.45, .45, .1], open: 1, spot: 'cargo' },
    { id: 'underneath', name: 'Ground', part: 'underneath', o: [.3, .02, 1.4, -.05, -.25], aid: 'gap', sun: .8, spot: 'underneath' },
    { id: 'safety', name: 'Safety', part: 'safety', o: [.95, .5, .8, -.1, .1], aid: 'safety', sun: .5, spot: 'safety' },
    { id: 'end', name: 'Cost', part: 'ownership', last: true, o: [.72, .085, 1, 0, 0], side: 0 },
  ];
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * t * (t * (6 * t - 15) + 10);

  function open(x) {
    const { $, esc, calm } = x, track = $('track'), hallBox = $('hall'), cards = $('stops'), line = $('path'), figure = $('figure');
    let keys = [], stops = [], at = 0, now = -1, raf = 0, car = null, info = [], size = '', on = false, last = 0, began = false;
    const live = () => x.solo() && !calm.matches && !!x.hall();
    // Places inside the car, from its seats and dashboard.
    function spots(b) {
      const f = b.eyes.front, r = b.eyes.rear, roof = f[1] + .1;
      return { dash: { pos: [f[0] - .5, f[1] - .04, .0], aim: [f[0] + .75, f[1] - .42, 0], fov: 74 }, mid: { pos: [f[0] + .02, f[1] - .02, .02], aim: [f[0] + 1.1, f[1] - .4, -.35], fov: 74 }, turn: { pos: [f[0] + .32, f[1] - .02, .04], aim: [f[0] + .25, f[1] - .4, -1.3], fov: 74 }, driver: { pos: [f[0] + .3, f[1] - .03, f[2] * .12], aim: [f[0] - .9, f[1] - .36, f[2] * .05], fov: 60 },
        ...(r && { back: { pos: [r[0] + .02, r[1] - .02, r[2] * .5], aim: [r[0] - 1.2, r[1] - .42, r[2] * .2], fov: 74 }, out: { pos: [Math.max(r[0] + .75, b.L / 2 - .5), roof + .12, 0], aim: [r[0] - .6, roof - .5, 0], fov: 56 } }) };
    }
    function plan() {
      const b = x.hall()?.model(), c = x.car(); const seen = !!b?.eyes; if (!seen && live()) return false; const inside = seen ? spots(b) : { dash: 1, driver: 1, back: 1 }, have = p => !p || x.facts(p); keys = KEYS.filter(k => (k.o || inside[k.in]) && have(k.part)).map(k => ({ sun: 1, lamps: 0, ghost: 0, open: 0, aid: '', ...k, ...(!seen ? {} : k.o ? x.hall().orbit(...k.o, k.open) : inside[k.in]) }));
      car = b; stops = keys.map((k, i) => k.id ? i : -1).filter(i => i >= 0); info = stops.map(i => keys[i].part ? x.facts(keys[i].part) : null); size = innerWidth + 'x' + innerHeight + c.id + c.version;
      cards.innerHTML = stops.map((i, n) => { const s = info[n]; return s ? `<article data-n="${n}"${keys[i].last ? ' class="last"' : ''}><h2>${esc(s.name)}</h2><p class="fig${keys[i].spot ? ' hid' : ''}">${esc(s.big[0])} <span>${esc(s.big[1])}</span></p><p>${esc(s.plain)}</p><dl>${s.rows.map(r => `<div><dt>${esc(r.name)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}</dl>${keys[i].last ? '<div class="acts"><button type="button" class="play go" data-part="versions">Versions and colors</button><button type="button" data-open="add">Compare</button><button type="button" data-go="money">Your numbers</button></div>' : `<button type="button" class="play" data-part="${s.id}">Every spec here</button>`}</article>` : ''; }).join('');
      line.innerHTML = `<i><u></u></i>${stops.map((i, n) => `<button type="button" data-stop="${n}"><span>${keys[i].name}</span></button>`).join('')}`; now = -1;
      // Cars have different numbers of stops, so keep the same place on the ride when its length changes.
      const was = run(), y = -track.getBoundingClientRect().top; track.style.setProperty('--stops', stops.length); const len = run(); if (on && was > 0 && len !== was && y > 0 && y <= was + 2) scrollTo({ top: scrollY - y + y / was * len, behavior: 'instant' });
      return true;
    }
    const shift = k => k.side ?? (k.part ? k.in ? .1 : .15 : 0);
    // Scroll position in stops. Each stop holds still for a while, then the camera moves on.
    const run = () => track.offsetHeight - hallBox.offsetHeight, goal = () => clamp(-track.getBoundingClientRect().top / Math.max(1, run()), 0, 1) * (stops.length - 1);
    const held = g => { const i = Math.floor(g), t = g - i; return i + clamp((t - .16) / .68, 0, 1); };
    // Position on the path at a distance measured in stops, smooth through the keys that are only passed.
    function pose(g) {
      const n = Math.min(stops.length - 2, Math.floor(g)), a = stops[n], b = stops[n + 1], s = a + ease(g - n) * (b - a), i = Math.min(b - 1, Math.floor(s)), t = s - i, k = j => keys[clamp(j, a, b)], flow = (p, q) => { const p0 = k(i - 1)[p][q], p1 = k(i)[p][q], p2 = k(i + 1)[p][q], p3 = k(i + 2)[p][q]; return .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3); }, u = k(i), w = k(i + 1), one = p => mix(u[p], w[p], t);
      const near = t < .5 ? u : w; return { pos: [0, 1, 2].map(q => flow('pos', q)), aim: [0, 1, 2].map(q => flow('aim', q)), fov: one('fov'), sun: one('sun'), lamps: one('lamps'), ghost: one('ghost'), open: one('open'), aid: near.aid === 'safety' ? x.aids() : near.aid, inside: near.in ? 1 : 0, side: mix(shift(u), shift(w), t) };
    }
    function step(t) {
      raf = 0; if (!on || document.hidden) return; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (size !== innerWidth + 'x' + innerHeight + x.car().id + x.car().version || x.hall().model() !== car) if (!plan()) { wake(); return; }
      const g = held(goal()), gap = g - at, was = at; at = Math.abs(gap) < .0008 ? g : at + clamp(gap * (1 - Math.exp(-dt * 6)), -dt * 2.2, dt * 2.2); const n = Math.round(goal()), end = at > stops.length - 1.004;
      if (end) x.hall().ride(null); else x.hall().ride({ ...pose(at), follow: clamp(at, 0, 1), rush: clamp(Math.abs(at - was) / dt * .9, 0, 1) });
      if (n !== now) { now = n; cards.querySelectorAll('article').forEach(a => { const hit = +a.dataset.n === n; a.classList.toggle('on', hit); a.inert = !hit; }); line.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('done', i <= n); i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); }); }
      hallBox.classList.toggle('opening', n === 0); hallBox.classList.toggle('riding', n < stops.length - 1); line.style.setProperty('--k', at / (stops.length - 1));
      if (at !== g || !end) if (at !== g || at !== was) wake();
    }
    const wake = () => { if (!raf && on) raf = requestAnimationFrame(step); };
    // The headline figure sits on the car itself, at the part it belongs to.
    function mark(project) {
      const i = stops[now], k = keys[i], s = info[now], show = on && !x.away() && k?.spot && s && Math.abs(at - now) < .2; figure.classList.toggle('on', !!show); if (!show) return;
      const p = typeof k.spot === 'string' ? car.points[k.spot]?.[0] : [k.spot[0], car.H * k.spot[1], k.spot[2]]; if (!p) { figure.classList.remove('on'); return; } const [a, b] = project(...p), text = `${esc(s.big[0])}<small>${esc(s.big[1].split('. ')[0])}</small>`; if (figure.said !== text) { figure.said = text; figure.innerHTML = text; } const W = hallBox.clientWidth, half = figure.offsetWidth / 2 + 12;
      figure.style.transform = `translate(${clamp(a, half, W - half).toFixed(1)}px,${Math.max(110, b).toFixed(1)}px) translate(-50%,-130%)`;
    }
    function set() {
      const was = on, within = track.getBoundingClientRect().bottom > 80; on = live() && !x.away(); track.classList.toggle('long', live() && !x.away()); (live() ? hallBox.insertBefore(cards, figure) : track.after(cards)); if (!on) { hallBox.classList.remove('riding', 'opening'); figure.classList.remove('on'); if (was) { x.hall()?.ride(null); if (within) track.scrollIntoView({ behavior: 'instant' }); } if (!live()) plan(); return; } if (!was) { size = ''; at = NaN; if (began && scrollY < track.offsetTop + 80) scrollTo({ top: track.offsetTop + run(), behavior: 'instant' }); began = true; } if (Number.isNaN(at)) at = plan() ? held(goal()) : 0; last = 0; wake();
    }
    const jump = n => scrollTo({ top: scrollY + track.getBoundingClientRect().top + run() * n / (stops.length - 1), behavior: calm.matches ? 'auto' : 'smooth' });
    line.addEventListener('click', e => { const b = e.target.closest('[data-stop]'); if (b) jump(+b.dataset.stop); });
    addEventListener('scroll', wake, { passive: true }); addEventListener('resize', () => { size = ''; set(); }); document.addEventListener('visibilitychange', wake); calm.addEventListener('change', set);
    return { set, mark, jump, snap() { at = held(goal()); wake(); }, run, end: () => { if (on) jump(stops.length - 1); }, refresh() { size = ''; set(); }, get on() { return on; }, get at() { return at; } };
  }
  return { open };
})();
