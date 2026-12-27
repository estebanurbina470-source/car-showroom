// The ride: scrolling carries the camera along one unbroken path around, into and through the car.
// Works for any car: the path is worked out from the car's own size, windows and seats.
const Trip = (() => {
  // o: outside camera [turn, tilt, closeness, place along the car, height]. in: a camera inside, from `spots`. part: whose facts the words give.
  // The rest is what the hall does there. It stands in daylight unless a stop says otherwise. The car keeps nearly the same size at every stop, so the ride stays calm. A key without an id is only passed through.
  const KEYS = [
    { id: 'start', o: [.93, .045, 1, 0, 0], lamps: .25 },
    { id: 'power', part: 'power', o: [1.0, .2, 1.1, -.06, 0], ghost: 1 },
    { id: 'lights', part: 'lights', o: [1.05, .045, 1.1, -.06, 0], day: 0, sun: .45, lamps: 1 },
    { id: 'wheels', part: 'wheels', o: [.38, .035, 1.1, -.04, 0] },
    { id: 'underneath', part: 'underneath', o: [.2, .015, 1.05, 0, 0], aid: 'gap' },
    { o: [Math.PI / 2, .34, 2.1, -.3, .55], ghost: .5 },
    { id: 'front-seats', part: 'front-seats', in: 'dash' },
    { in: 'mid' },
    { in: 'turn' },
    { id: 'screen', part: 'screen', in: 'driver' },
    { id: 'rear-seats', part: 'rear-seats', in: 'back' },
    { in: 'out', open: .5, ghost: .8 },
    { id: 'cargo', part: 'cargo', o: [-1.0, .3, 1.1, .06, 0], open: 1 },
    { id: 'safety', part: 'safety', o: [.95, .42, .84, 0, 0], aid: 'safety' },
    { id: 'size', part: 'size', o: [.001, .045, .94, 0, 0], measure: true },
    { id: 'end', part: 'ownership', last: true, o: [.72, .085, 1, 0, 0] },
  ];
  // A solid car (js/solid.js) turns on the spot in the studio, so its stops look at it from around, never from above or inside. Photos show the rest.
  const SOLID = {
    start: { o: [.93, .045, 1, 0, 0], phone: [.93, .045, .9, 0, 0], lamps: 0 }, size: { o: [.001, .04, .94, 0, 0], phone: [.001, .04, .8, 0, 0] }, lights: { o: [1.02, .03, 1.06, 0, 0], day: 0, sun: .5, lamps: 1 },
    wheels: { o: [.42, .03, 1.06, 0, 0] }, safety: { o: [.93, .08, 1, 0, 0], aid: '' }, end: { o: [-.94, .045, 1, 0, 0], lamps: .6 },
  };
  // The five words under the picture, and the stops inside each.
  const WORDS = { Outside: ['start', 'power', 'lights', 'wheels', 'underneath'], Inside: ['front-seats', 'screen', 'rear-seats', 'cargo'], Safety: ['safety'], Size: ['size'], Cost: ['end'] };
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * t * (t * (6 * t - 15) + 10);

  // Where the hall's camera has to be for a photo to stand on the floor: `box` is the photo on the screen, W by H the hall.
  function stand(c, [X, Y, w, h], W, H) {
    const k = w / c.w; return { pos: Relief.spot(c).eye.toArray(), aim: [0, .7, 0], orbit: [c.yaw, c.pitch, Math.log(c.away), Math.log(c.f * k)], fov: 2 * Math.atan(H / 2 / (c.f * k)) * 180 / Math.PI, off: [.5 - (X - w / 2 + c.cx * k) / W, .5 - (Y - h / 2 + c.cy * k) / H], stand: 1 };
  }
  // The photo as the hall's camera sees it now. It knows one side of the car, so it turns along once the camera has gone far around.
  function guest(p, hall, alpha = 1, level = 1) {
    const d = hall.turn - p.cam.yaw, rel = Math.atan2(Math.sin(d), Math.cos(d)), c = hall.camera, view = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (hall.solid) view.multiply(new THREE.Matrix4().makeRotationY(hall.turn)); return { p, view, spin: .62 * Math.tanh(rel / .62) - rel, alpha, level };
  }

  function open(x) {
    const { $, esc, calm } = x, track = $('track'), hallBox = $('hall'), cards = $('stops'), line = $('path'), plates = $('plates'), strip = $('strip');
    let keys = [], stops = [], at = 0, now = -1, raf = 0, car = null, info = [], cabin = 0, size = '', on = false, last = 0, shots = [], hue = 0, relief = null, drift = 0, flow = 0, hover = [0, 0], point = [0, 0], near = '', began = false, walk = 1, tick = 0, bright = null;
    const live = () => x.solo() && !calm.matches && !!x.hall();
    // Places inside the car, from its seats and dashboard.
    function spots(b) {
      const f = b.eyes.front, r = b.eyes.rear, roof = f[1] + .1;
      return { dash: { pos: [f[0] - .5, f[1] - .04, .0], aim: [f[0] + .75, f[1] - .42, 0], fov: 74 }, mid: { pos: [f[0] + .02, f[1] - .02, .02], aim: [f[0] + 1.1, f[1] - .4, -.35], fov: 74 }, turn: { pos: [f[0] + .32, f[1] - .02, .04], aim: [f[0] + .25, f[1] - .4, -1.3], fov: 74 }, driver: { pos: [f[0] + .3, f[1] - .03, f[2] * .12], aim: [f[0] - .9, f[1] - .36, f[2] * .05], fov: 60 },
        ...(r && { back: { pos: [r[0] + .02, r[1] - .02, r[2] * .5], aim: [r[0] - 1.2, r[1] - .42, r[2] * .2], fov: 74 }, out: { pos: [Math.max(r[0] + .75, b.L / 2 - .5), roof + .12, 0], aim: [r[0] - .6, roof - .5, 0], fov: 56 } }) };
    }
    function plan() {
      const b = x.hall()?.model(), c = x.car(); const seen = !!b?.eyes; if (!seen && live()) return false; const inside = seen ? spots(b) : { dash: 1, driver: 1, back: 1 }, have = p => !p || x.facts(p), solid = !!x.hall()?.solid, photos = x.photos?.(c) || {}; keys = (solid ? KEYS.filter(k => k.id && (photos[k.id] || SOLID[k.id])).map(k => ({ ...k, ...SOLID[k.id] })) : KEYS).filter(k => (k.o || inside[k.in]) && have(k.part)).map(k => ({ sun: 1, lamps: 0, ghost: 0, open: 0, day: 1, aid: '', ...k, ...(!seen ? {} : k.o ? x.hall().orbit(...(innerWidth < 760 && k.phone || k.o), k.open) : inside[k.in]) }));
      car = b; cabin = keys.findIndex(k => k.in); if (cabin < 0) cabin = keys.length; stops = keys.map((k, i) => k.id ? i : -1).filter(i => i >= 0); info = stops.map(i => keys[i].part ? x.facts(keys[i].part) : null); size = innerWidth + 'x' + innerHeight + c.id + c.version;
      // Real photos, when the car has them (data/media.json, `ride`): one per stop, either a car cut out of its background or a picture that fills the screen.
      const ride = photos, paints = live() && ride.colors || []; hue = clamp(hue, 0, Math.max(0, paints.length - 1)); shots = stops.map(i => { const p = ride[keys[i].id] || ride.parts?.[keys[i].id]; return p ? { ...p, ...(innerWidth < 760 && p.phone), ...(p.colors && paints[hue] && { src: paints[hue].src }) } : null; }); track.classList.toggle('photo', shots.some(Boolean));
      // Everything stands on one line just above the words. A photo that knows where its camera stood is shown from exactly there, so it stands on the hall's own floor; a photo that fills the picture ends where the words begin.
      if (live()) { for (const k of keys) k.off = seat(k); stops.forEach((i, n) => { const p = shots[n], c = p?.cam; keys[i].room = !!p?.cut; if (p && !p.cut) p.free = [head(), hallBox.clientHeight - strip.offsetHeight]; if (c) Object.assign(keys[i], stand(c, frame(p, c.w, c.h), hallBox.clientWidth, hallBox.clientHeight)); }); }
      cards.innerHTML = stops.map((i, n) => { const s = info[n], last = keys[i].last, art = live() ? s?.answer : s?.picture; return s ? `<article data-n="${n}"${art && live() ? ' data-side="up"' : ''}><h2 class="hid">${esc(s.name)}</h2><div class="top"><p class="fig${s.big[0].length > 10 ? ' wide' : ''}">${esc(s.big[0])} <span>${esc(s.big[1])}</span></p>${art || ''}</div><div class="more-of">${art && live() ? Panels.flip : `<p>${esc(s.line)}</p>`}<p class="acts">${last ? '<button type="button" class="btn main" data-go="money">Use your own numbers</button>' : s.id === 'safety' ? '<button type="button" class="btn main" data-go="features">See how each feature works</button>' : ''}<button type="button" class="btn" data-part="${s.id}">All details</button></p></div></article>` : ''; }).join('');
      plates.innerHTML = shots.map((p, n) => p ? `<div data-n="${n}" class="${p.cut ? 'cut' : 'full'}" style="--x:${p.x ?? 50}%;--y:${p.y ?? 50}%;--zx:${p.zx ?? p.x ?? 50}%;--zy:${p.zy ?? p.y ?? 50}%;--z:${p.zoom ?? 1};--w:${p.w ?? 1}"><img src="${esc(p.src)}" alt="${esc(p.alt || '')}"${n > 1 ? ' loading="lazy"' : ''}></div>` : '').join('');
      if (shots.some(p => p?.depth) && !relief) try { const c = document.createElement('canvas'); relief = Relief.open(c, afloat); relief.canvas = c; } catch (e) { console.warn(e); }
      if (relief) plates.append(relief.canvas); near = ''; afloat();
      line.innerHTML = Object.entries(WORDS).map(([word, ids]) => { const l = stops.map((i, n) => ids.includes(keys[i].id) ? n : -1).filter(n => n >= 0); return l.length ? `<button type="button" data-stop="${l[0]}" data-last="${l.at(-1)}">${word}<u aria-hidden="true">${'<i></i>'.repeat(l.length)}</u></button>` : ''; }).join(''); now = -1; swatches();
      // Cars have different numbers of stops, so keep the same place on the ride when its length changes.
      const was = run(), y = -track.getBoundingClientRect().top; track.style.setProperty('--stops', stops.length); const len = run(); if (on && was > 0 && len !== was && y > 0 && y <= was + 2) scrollTo({ top: scrollY - y + y / was * len, behavior: 'instant' });
      return true;
    }
    // How far the picture moves up so that the car stands just above the words. A car too tall for the space is seen through a wider lens. Inside, the middle of the view is the middle of the space.
    const head = () => innerWidth <= 760 ? 60 : 72;
    function seat(k) {
      const W = hallBox.clientWidth, H = hallBox.clientHeight, low = H - strip.offsetHeight, high = head(); if (k.in) return [0, (H - high - low) / 2 / H];
      const c = new THREE.PerspectiveCamera(k.fov, W / H, .1, 100), v = new THREE.Vector3(); c.position.set(...k.pos); c.lookAt(...k.aim); c.updateMatrixWorld(); let top = Infinity, foot = -Infinity;
      for (const a of [-1, 1]) for (const h of [0, 1]) for (const b of [-1, 1]) { const y = (1 - v.set(a * car.L / 2, h * car.H, b * car.W / 2).project(c).y) / 2 * H; top = Math.min(top, y); foot = Math.max(foot, y); }
      const much = (foot - top) / (low - high - H * .05); if (much > 1.005) { k.fov = 2 * Math.atan(Math.tan(k.fov * Math.PI / 360) * much) * 180 / Math.PI; if (k.orbit) k.orbit[3] -= Math.log(much); return seat(k); }
      return [0, (foot - Math.min(low - H * .035, (high + low + foot - top) / 2 + H * .012)) / H];
    }
    // Scroll position in stops. Each stop holds still for a while, then the camera moves on.
    const run = () => track.offsetHeight - hallBox.offsetHeight, goal = () => clamp(-track.getBoundingClientRect().top / Math.max(1, run()), 0, 1) * (stops.length - 1);
    // While you scroll, the picture moves between stops. Once you stop scrolling it settles on the nearer one, so there is always something to read.
    let parked = false, settling = 0; const scrolled = () => { parked = false; clearTimeout(settling); settling = setTimeout(() => { parked = true; wake(); }, 160); wake(); };
    const held = g => { if (parked) return Math.round(g); const i = Math.floor(g), t = g - i; return i + clamp((t - .22) / .56, 0, 1); };
    // Position on the path at a distance measured in stops, smooth through the keys that are only passed.
    function pose(g) {
      const n = Math.min(stops.length - 2, Math.floor(g)), a = stops[n], b = stops[n + 1], s = a + ease(g - n) * (b - a), i = Math.min(b - 1, Math.floor(s)), t = s - i, k = j => keys[clamp(j, a, b)], flow = (p, q) => { const p0 = k(i - 1)[p][q], p1 = k(i)[p][q], p2 = k(i + 1)[p][q], p3 = k(i + 2)[p][q]; return .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3); }, u = k(i), w = k(i + 1), one = p => mix(u[p], w[p], t);
      const near = t < .5 ? u : w;
      // Between two photos standing in the hall the camera walks around the car at an even distance, so the car keeps its size.
      let pos = [0, 1, 2].map(q => flow('pos', q)), fov = one('fov'); if (u.orbit && w.orbit) { const [y, p, d, f] = u.orbit.map((v, j) => mix(v, w.orbit[j], t)), D = Math.exp(d); pos = [-Math.sin(y) * Math.cos(p) * D, .7 + Math.sin(p) * D, Math.cos(y) * Math.cos(p) * D]; fov = 2 * Math.atan(hallBox.clientHeight / 2 / Math.exp(f)) * 180 / Math.PI; }
      return { pos, aim: [0, 1, 2].map(q => flow('aim', q)), fov, sun: one('sun'), lamps: one('lamps'), day: one('day'), ghost: one('ghost'), open: one('open'), aid: near.aid === 'safety' ? x.aids() : near.aid, room: near.room, measure: near.measure, inside: near.in ? 1 : 0, works: i < cabin, stand: mix(u.stand || 0, w.stand || 0, t), off: [0, 1].map(q => mix(u.off[q], w.off[q], t)) };
    }
    function step(t) {
      raf = 0; if (!on || document.hidden) return; const dt = Math.min(.25, (t - last) / 1000 || .016); last = t; if (size !== innerWidth + 'x' + innerHeight + x.car().id + x.car().version || x.hall().model() !== car) if (!plan()) { wake(); return; }
      const g = held(goal()), gap = g - at, was = at; at = Math.abs(gap) < .0008 ? g : at + clamp(gap * (1 - Math.exp(-dt * 6)), -dt * 2.2, dt * 2.2); const n = Math.round(at), end = at > stops.length - 1.004;
      const seen = shots[clamp(Math.round(at), 0, stops.length - 1)]; if (shots.some(Boolean)) develop(); x.hall().ride({ ...pose(Math.min(at, stops.length - 1)), photo: !!seen, show: body(), follow: clamp(at, 0, 1), rush: clamp(Math.abs(at - was) / dt * .9, 0, 1) });
      if (n !== now) { now = n; cards.querySelectorAll('article').forEach(a => { const hit = +a.dataset.n === n; a.classList.toggle('on', hit); a.inert = !hit; }); for (const b of line.children) { const from = +b.dataset.stop, here = n >= from && n <= +b.dataset.last; here ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); [...b.lastElementChild.children].forEach((m, i) => m.classList.toggle('on', here && i <= n - from)); } if (n) hallBox.classList.remove('named'); }
      hallBox.classList.toggle('opening', n === 0); hallBox.classList.toggle('moving', Math.abs(at - n) > .06); hallBox.classList.add('riding'); const edge = !!keys[stops[n]].in || !!seen && !seen.cut; hallBox.classList.toggle('edge', edge); hallBox.classList.toggle('lit', !edge && keys[stops[n]].day > .5);
      if (at !== g || at !== was) wake();
    }
    // How solid the car's body is: it dissolves while a photo taken from the same spot, such as the cutaway, stands in its place, or while a photo leaves only the floor in view.
    const body = () => shots.reduce((m, p, n) => p?.cam || p?.free ? Math.min(m, 1 - ease(clamp(((p.cam ? .5 : .62) - Math.abs(at - n)) / .3, 0, 1))) : m, 1);
    // Photos with depth are drawn in 3D: the camera turns around the car and moves into the cabin as you scroll, drag or point.
    const frame = (p, w0, h0) => { const W = hallBox.clientWidth, H = hallBox.clientHeight, low = H - strip.offsetHeight - H * .025, w = Math.min(W * (W < 760 ? .96 : .62), (low - head()) * w0 / h0), h = w * h0 / w0; return [W / 2, low - h / 2, w, h]; };
    function place(p) {
      const s = relief.size(p), W = hallBox.clientWidth, X = (p.x ?? 50) / 100, Y = (p.y ?? 50) / 100; if (p.cut) return frame(p, s.w, s.h);
      const [top, low] = p.free, F = low - top, k = Math.max(W / s.w, F / s.h) * (p.zoom ?? 1) * 1.12, w = s.w * k, h = s.h * k; return [W / 2 + (w - W) * (.5 - X), top + F / 2 + (h - F) * (.5 - Y), w, h];
    }
    function floating(t) {
      drift = 0; if (!on || !relief || document.hidden || hallBox.getBoundingClientRect().bottom < 0) return; const here = clamp(Math.round(at), 0, stops.length - 1), key = here + shots.map(p => p?.src).join();
      if (near !== key) { near = key; const want = [here, here + 1, here - 1].map(n => shots[n]).filter(p => p?.depth); want.forEach(relief.load); relief.keep(shots.filter((p, n) => p && Math.abs(n - here) < 3).map(p => p.src)); }
      flow += (goal() - flow) * .12; if (walk) { walk = shots[0]?.cam ? Math.max(0, walk - Math.min(.05, (t - tick) / 1000) / 3.4) : 0; } tick = t; const hall = x.hall(), stood = shots[here]?.cam, sag = 1 - Math.min(1, Math.abs(at - here) * 2.4); if (stood) hall.lean([(clamp(flow - here, -.5, .5) * .42 - hover[0] * .14) * sag, hover[1] * .025 * sag, here ? 0 : ease(walk) * .5]); for (const i of [0, 1]) hover[i] += (point[i] - hover[i]) * .06; if (shots.some((p, n) => p?.cam && Math.abs(at - n) < .72) && hall.drawing) { drift = requestAnimationFrame(floating); return; } paint(t); if (walk || shots.some((p, n) => p?.depth && Math.abs(at - n) < .8) || Math.abs(goal() - flow) > .002) drift = requestAnimationFrame(floating);
    }
    // Photos standing in the hall use its camera, so they are drawn right after each of its frames. The others only need this.
    function paint(t) {
      const list = [], guests = [], hall = x.hall(), look = hall.look, level = .12 + .88 * clamp(hall.power * 1.5 - .5, 0, 1);
      shots.forEach((p, n) => {
        const k = at - n, d = plates.querySelector(`[data-n="${n}"]`), deep = !!p && relief.has(p); d?.classList.toggle('deep', deep); if (!deep || Math.abs(k) > .72) return;
        if (p.cam) {
          const far = Math.abs(k), next = shots[n + 1], prev = shots[n - 1], join = k > 0 ? next : prev, alpha = k > 0 && join ? join.cam ? 1 - ease(clamp((far - .5) / .07, 0, 1)) : join.cut ? ease(clamp((.6 - far) / .3, 0, 1)) : 1 : join?.cam ? ease(clamp((.57 - far) / .1, 0, 1)) : ease(clamp((.66 - far) / .3, 0, 1));
          const g = guest(p, hall, alpha, level); list.push(g); guests.push({ ...g, mesh: relief.size(p).twin }); return;
        }
        const f = clamp(flow - n, -.6, .6), next = shots[n + 1], over = k > 0 && next && !next.cut, spin = p.spin ?? (p.cut ? -.5 : .14), calmer = 1 - Math.min(1, Math.abs(k) * 1.6);
        list.push({ p, box: place(p), level: p.light, alpha: over ? 1 : ease(clamp((.66 - Math.abs(k)) / .3, 0, 1)), turn: [k * spin + f * spin * .6 + ((keys[stops[n]].in ? .5 : -.5) * look - hover[0] * .16) * calmer + Math.sin(t * .00055) * .02, (hover[1] * .06) * calmer + Math.cos(t * .0004) * .008], dolly: k > 0 && !(p.cut && next?.cut) ? k * (p.cut ? .75 : .8) : p.cut ? -Math.abs(k) * .12 : Math.max(0, f + .3) * .06 });
      });
      relief.draw(list); hall.guests(guests);
    }
    const afloat = () => { if (!drift && on && relief) drift = requestAnimationFrame(floating); };
    // Moves the photos: the one behind you swells past the camera while the next one comes up.
    function develop() {
      for (const d of plates.querySelectorAll('[data-n]')) {
        const k = at - d.dataset.n, a = Math.abs(k), show = a < .72; d.hidden = !show; if (!show) continue;
        const p2 = shots[d.dataset.n], full = d.classList.contains('full'), over = k > 0 && shots[+d.dataset.n + 1] && !shots[+d.dataset.n + 1].cut; // A full-screen photo arrives on top of the one before it
        d.style.opacity = over ? 1 : ease(clamp((.66 - a) / .34, 0, 1)); d.style.transform = `scale(${k > 0 ? 1 + k * k * 2.6 : full ? 1 + a * .06 : 1 - Math.min(.5, a) * .24})`; if (p2?.frames) { const F = p2.frames, i = Math.round(((p2.from ?? 0) + (k * .16 - x.hall().look / 6.283)) * F.length), src = F[((i % F.length) + F.length) % F.length]; d.querySelectorAll('img').forEach(m => { if (m.getAttribute('src') !== src) m.src = src; }); }
        d.style.filter = a > .08 ? `blur(${(a * 7).toFixed(1)}px)` : '';
      }
    }
    const wake = () => { afloat(); if (!raf && on) raf = requestAnimationFrame(step); };
    // After every frame of the hall: photos that stand in it are drawn again, and the words turn dark while there is daylight.
    function mark() {
      if (on && relief && shots.some((p, n) => p?.cam && Math.abs(at - n) < .72)) paint(performance.now());
      if (on && shots.some(p => p?.frames)) develop(); // a 360 set follows the finger
      const day = (x.hall()?.day ?? 1) > .5; if (day !== bright) { bright = day; hallBox.classList.toggle('dawn', day); document.dispatchEvent(new Event('look')); }
    }
    function set() {
      const was = on, within = track.getBoundingClientRect().bottom > 80; on = live() && !x.away(); track.classList.toggle('long', live() && !x.away()); (live() ? strip.insertBefore(cards, strip.lastElementChild) : track.after(cards)); if (!on) { hallBox.classList.remove('riding', 'moving'); hallBox.classList.toggle('opening', !live() && x.solo() && !x.away()); /* without motion or 3D the opening stays, standing still */ if (was) { x.hall()?.guests([]); x.hall()?.ride(null); if (within) track.scrollIntoView({ behavior: 'instant' }); } if (!live()) plan(); return; } if (!was) { size = ''; at = NaN; if (began && scrollY < track.offsetTop + 80) scrollTo({ top: track.offsetTop + run(), behavior: 'instant' }); began = true; } if (Number.isNaN(at)) at = plan() ? held(goal()) : 0; last = 0; wake();
    }
    const chips = l => l.map((p, j) => `<button type="button" data-hue="${j}" aria-pressed="${j === hue}" style="--c:${esc(p.hex)}" title="${esc(p.name)}" aria-label="${esc(p.name)}"></button>`).join('');
    function swatches() { const l = live() && x.photos?.(x.car())?.colors; $('swatches').innerHTML = l?.length ? `<div>${chips(l)}</div><span>${esc(l[hue].name)}</span>` : x.paints(); }
    const jump = n => scrollTo({ top: scrollY + track.getBoundingClientRect().top + run() * n / (stops.length - 1), behavior: calm.matches ? 'auto' : 'smooth' });
    line.addEventListener('click', e => { const b = e.target.closest('[data-stop]'); if (!b) return; const from = +b.dataset.stop; jump(now >= from && now < +b.dataset.last ? now + 1 : from); });
    hallBox.addEventListener('click', e => { const b = e.target.closest('[data-hue]'); if (!b) return; hue = +b.dataset.hue; const p = x.photos(x.car()), src = p.colors[hue].src; stops.forEach((i, n) => { if (!p[keys[i].id]?.colors) return; shots[n].src = src; plates.querySelectorAll(`[data-n="${n}"] img`).forEach(m => { m.src = src; }); }); hallBox.querySelectorAll('[data-hue]').forEach(o => o.setAttribute('aria-pressed', +o.dataset.hue === hue)); });
    hallBox.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') point = [e.clientX / hallBox.clientWidth - .5, e.clientY / hallBox.clientHeight - .5]; });
    addEventListener('scroll', scrolled, { passive: true }); addEventListener('resize', () => { size = ''; set(); }); document.addEventListener('visibilitychange', wake); calm.addEventListener('change', set);
    return { set, mark, jump, swatches, to(part) { const n = stops.findIndex(i => keys[i].part === part); if (!on || n < 0) return false; jump(n); return true; }, get parts() { return on && now === 0 ? stops.map(i => keys[i].part).filter(p => p && p !== 'size' && p !== 'underneath') : null; }, top(now) { scrollTo({ top: scrollY + track.getBoundingClientRect().top, behavior: now ? 'instant' : calm.matches ? 'auto' : 'smooth' }); if (now) this.snap(); }, snap() { at = held(goal()); flow = goal(); walk = 0; wake(); }, run, end: () => { if (on) jump(stops.length - 1); }, refresh() { size = ''; set(); }, get on() { return on; }, get at() { return at; }, get rests() { return Math.abs(at - now) < .15; }, get part() { return on ? keys[stops[now]]?.part : ''; }, get paint() { const p = live() && x.photos?.(x.car())?.colors; return p?.[hue]?.src || ''; }, get photo() { return !!shots[now]; } };
  }
  return { open, stand, guest };
})();
