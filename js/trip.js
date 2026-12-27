// The ride: scrolling carries the camera along one unbroken path around, into and through the car.
// Works for any car: the path is worked out from the car's own size, windows and seats.
const Trip = (() => {
  // o: outside camera [turn, tilt, closeness, place along the car, height]. in: a camera inside, from `spots`. part: whose facts the card shows.
  // The rest is what the hall does there. A key without a part is only passed through.
  const KEYS = [
    { id: 'start', name: 'Outside', o: [1.0, .03, 1.12, 0, .3], phone: [.86, .03, 1.02, 0, .1], sun: 1, lamps: .25, side: .2 },
    { id: 'size', name: 'Size', part: 'size', o: [.001, .045, .84, 0, 0], measure: true, quiet: true },
    { id: 'power', name: 'Engine', part: 'power', o: [1.0, .26, 1.5, -.42, .05], ghost: 1, spot: 'power', rise: .5 },
    { id: 'lights', name: 'Lights', part: 'lights', o: [1.05, .05, 2, -.8, .05], phone: [1.05, .05, 1.7, -.7, .05], sun: .4, lamps: 1, spot: 'lights' },
    { id: 'wheels', name: 'Wheels', part: 'wheels', o: [.35, .05, 2, -.5, -.25], spot: 'wheels', rise: .28 },
    { o: [Math.PI / 2, .34, 2.1, -.3, .55], ghost: .5 },
    { id: 'front-seats', name: 'Front seats', part: 'front-seats', in: 'dash' },
    { in: 'mid' },
    { in: 'turn' },
    { id: 'screen', name: 'Screen', part: 'screen', in: 'driver' },
    { id: 'rear-seats', name: 'Back seats', part: 'rear-seats', in: 'back' },
    { in: 'out', open: .5, ghost: .8 },
    { id: 'cargo', name: 'Trunk', part: 'cargo', o: [-1.0, .3, 1.45, .45, .1], open: 1, spot: 'cargo', rise: .8 },
    { id: 'underneath', name: 'Off the road', part: 'underneath', o: [.3, .02, 1.4, -.05, -.25], aid: 'gap', spot: 'underneath', below: true },
    { id: 'safety', name: 'Safety', part: 'safety', o: [.95, .5, .8, -.1, .1], aid: 'safety', sun: .7, spot: 'safety', rise: .7 },
    { id: 'end', name: 'Cost', part: 'ownership', last: true, o: [.72, .085, 1, 0, 0], side: 0 },
  ];
  // A solid car (js/solid.js) turns on the spot in the studio, so its stops look at it from around, never from above or inside. Photos show the rest.
  const SOLID = {
    start: { o: [.93, .045, 1, 0, 0], phone: [.93, .045, 1, 0, 0], sun: 1, lamps: 0, side: .15 }, size: { o: [.001, .04, .92, 0, 0], phone: [.001, .04, .88, 0, 0], side: .15 },
    lights: { o: [.86, .03, 2.5, -.52, .16], phone: [.86, .03, 1.9, -.5, .1], sun: .34, lamps: 1, spot: null }, wheels: { o: [.4, .02, 2.5, -.5, -.3], phone: [.4, .02, 1.9, -.5, -.3], sun: 1, spot: null, quiet: true },
    safety: { o: [.93, .08, 1, 0, 0], aid: '' }, end: { o: [-.94, .045, 1, 0, 0], phone: [-.94, .045, .95, 0, 0], sun: .8, lamps: 1, side: .13 },
  };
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
    const { $, esc, calm } = x, track = $('track'), hallBox = $('hall'), cards = $('stops'), line = $('path'), figure = $('figure'), plates = $('plates');
    let keys = [], stops = [], at = 0, now = -1, raf = 0, car = null, info = [], cabin = 0, size = '', on = false, last = 0, shots = [], hue = 0, relief = null, drift = 0, flow = 0, hover = [0, 0], point = [0, 0], near = '', began = false, walk = 1, tick = 0;
    const live = () => x.solo() && !calm.matches && !!x.hall();
    // Places inside the car, from its seats and dashboard.
    function spots(b) {
      const f = b.eyes.front, r = b.eyes.rear, roof = f[1] + .1;
      return { dash: { pos: [f[0] - .5, f[1] - .04, .0], aim: [f[0] + .75, f[1] - .42, 0], fov: 74 }, mid: { pos: [f[0] + .02, f[1] - .02, .02], aim: [f[0] + 1.1, f[1] - .4, -.35], fov: 74 }, turn: { pos: [f[0] + .32, f[1] - .02, .04], aim: [f[0] + .25, f[1] - .4, -1.3], fov: 74 }, driver: { pos: [f[0] + .3, f[1] - .03, f[2] * .12], aim: [f[0] - .9, f[1] - .36, f[2] * .05], fov: 60 },
        ...(r && { back: { pos: [r[0] + .02, r[1] - .02, r[2] * .5], aim: [r[0] - 1.2, r[1] - .42, r[2] * .2], fov: 74 }, out: { pos: [Math.max(r[0] + .75, b.L / 2 - .5), roof + .12, 0], aim: [r[0] - .6, roof - .5, 0], fov: 56 } }) };
    }
    function plan() {
      const b = x.hall()?.model(), c = x.car(); const seen = !!b?.eyes; if (!seen && live()) return false; const inside = seen ? spots(b) : { dash: 1, driver: 1, back: 1 }, have = p => !p || x.facts(p), solid = !!x.hall()?.solid, photos = x.photos?.(c) || {}; keys = (solid ? KEYS.filter(k => k.id && (photos[k.id] || SOLID[k.id])).map(k => ({ ...k, ...SOLID[k.id] })) : KEYS).filter(k => (k.o || inside[k.in]) && have(k.part)).map(k => ({ sun: 1, lamps: 0, ghost: 0, open: 0, aid: '', ...k, ...(!seen ? {} : k.o ? x.hall().orbit(...(innerWidth < 760 && k.phone || k.o), k.open) : inside[k.in]) }));
      car = b; cabin = keys.findIndex(k => k.in); if (cabin < 0) cabin = keys.length; stops = keys.map((k, i) => k.id ? i : -1).filter(i => i >= 0); info = stops.map(i => keys[i].part ? x.facts(keys[i].part) : null); size = innerWidth + 'x' + innerHeight + c.id + c.version;
      // Real photos, when the car has them (data/media.json, `ride`): one per stop, either a car cut out of its background or a picture that fills the screen.
      const ride = photos, paints = live() && ride.colors || []; hue = clamp(hue, 0, Math.max(0, paints.length - 1)); shots = stops.map(i => { const p = ride[keys[i].id] || ride.parts?.[keys[i].id]; return p ? { ...p, ...(innerWidth < 760 && p.phone), ...(p.colors && paints[hue] && { src: paints[hue].src }) } : null; }); track.classList.toggle('photo', shots.some(Boolean));
      // A photo that knows where its camera stood is shown from exactly there, so it stands on the hall's own floor.
      stops.forEach((i, n) => { const p = shots[n], c = p?.cam; keys[i].room = !!p?.cut; if (!c || !live()) return; Object.assign(keys[i], stand(c, frame(p, c.w, c.h), hallBox.clientWidth, hallBox.clientHeight), { ...(p.sun != null && { sun: p.sun }) }); });
      cards.innerHTML = stops.map((i, n) => { const s = info[n]; return s ? `<article data-n="${n}"${keys[i].last ? ' class="last"' : ''}><h2>${esc(s.name)}</h2><p class="fig${keys[i].spot || keys[i].last || keys[i].quiet ? ' hid' : ''}">${esc(s.big[0])} <span>${esc(s.big[1])}</span></p>${s.picture || `<p>${esc(live() && shots[n]?.say || s.plain)}</p>`}${s.picture ? '' : `<dl>${s.rows.map(r => `<div><dt>${esc(r.name)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}</dl>`}${keys[i].last ? '<div class="acts"><button type="button" class="play go" data-part="versions">Versions</button><button type="button" data-duel="">Compare</button><button type="button" data-go="money">Your numbers</button></div>' : `<button type="button" class="play" data-part="${s.id}">Every spec here</button>`}</article>` : ''; }).join('');
      // On a phone the facts cover the lower half. The car stands in the middle of the space above them, and a photo fills that space instead of the whole screen, so most of it shows.
      if (innerWidth < 760 && live()) stops.forEach((i, n) => { const p = shots[n], H = hallBox.clientHeight; let e = cards.querySelector(`[data-n="${n}"]`), y = 0; while (e && e !== hallBox) { y += e.offsetTop; e = e.offsetParent; } if (y < 200) return; keys[i].up = clamp(.47 - y / H / 2, .05, .24); if (p && !p.cut) p.free = Math.min(H, y + 34); });
      plates.innerHTML = shots.map((p, n) => p ? `<div data-n="${n}" class="${p.cut ? 'cut' : 'full'}" style="${p.free ? `--free:${p.free}px;` : ''}--x:${p.x ?? 50}%;--y:${p.y ?? 50}%;--zx:${p.zx ?? p.x ?? 50}%;--zy:${p.zy ?? p.y ?? 50}%;--z:${p.zoom ?? 1};--w:${p.w ?? 1}"><img src="${esc(p.src)}" alt="${esc(p.alt || '')}"${n > 1 ? ' loading="lazy"' : ''}>${p.cut ? `<img class="mirror" src="${esc(p.src)}" alt="">` : ''}</div>` : '').join('') + (shots.some(p => p?.credit || p?.by) || solid ? '<a class="credit" target="_blank" rel="noopener"></a>' : '');
      if (shots.some(p => p?.depth) && !relief) try { const c = document.createElement('canvas'); relief = Relief.open(c, afloat); relief.canvas = c; } catch (e) { console.warn(e); }
      if (relief) plates.append(relief.canvas); near = ''; afloat();
      line.innerHTML = stops.map((i, n) => `<button type="button" data-stop="${n}">${info[n]?.name || keys[i].name}</button>`).join('') + '<button type="button" data-go="compare" class="next">Side by side</button>'; now = -1; swatches();
      // Cars have different numbers of stops, so keep the same place on the ride when its length changes.
      const was = run(), y = -track.getBoundingClientRect().top; track.style.setProperty('--stops', stops.length); const len = run(); if (on && was > 0 && len !== was && y > 0 && y <= was + 2) scrollTo({ top: scrollY - y + y / was * len, behavior: 'instant' });
      return true;
    }
    const shift = k => (k.side ?? (k.part ? k.in ? .1 : .15 : 0)) * clamp((innerWidth / innerHeight - .6) * 1.7, .25, 1); // On an upright tablet the car stays nearer the middle
    const offset = k => k.off || (innerWidth < 760 ? [0, k.in ? 0 : k.up ?? .1] : [-shift(k), 0]);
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
      return { pos, aim: [0, 1, 2].map(q => flow('aim', q)), fov, sun: one('sun'), lamps: one('lamps'), ghost: one('ghost'), open: one('open'), aid: near.aid === 'safety' ? x.aids() : near.aid, room: near.room, measure: near.measure, inside: near.in ? 1 : 0, works: i < cabin, stand: mix(u.stand || 0, w.stand || 0, t), off: [0, 1].map(q => mix(offset(u)[q], offset(w)[q], t)) };
    }
    function step(t) {
      raf = 0; if (!on || document.hidden) return; const dt = Math.min(.25, (t - last) / 1000 || .016); last = t; if (size !== innerWidth + 'x' + innerHeight + x.car().id + x.car().version || x.hall().model() !== car) if (!plan()) { wake(); return; }
      const g = held(goal()), gap = g - at, was = at; at = Math.abs(gap) < .0008 ? g : at + clamp(gap * (1 - Math.exp(-dt * 6)), -dt * 2.2, dt * 2.2); const n = Math.round(at), end = at > stops.length - 1.004;
      const seen = shots[clamp(Math.round(at), 0, stops.length - 1)]; if (shots.some(Boolean)) develop(seen); const h = x.hall(), stay = h.solid || seen; if (end && !stay) h.ride(null, keys[stops.at(-1)].up); else h.ride({ ...pose(Math.min(at, stops.length - 1)), photo: !!seen, show: body(), hello: 1 - ease(clamp(at * 2.4, 0, 1)), follow: clamp(at, 0, 1), rush: clamp(Math.abs(at - was) / dt * .9, 0, 1) });
      if (n !== now) { now = n; cards.querySelectorAll('article').forEach(a => { const hit = +a.dataset.n === n; a.classList.toggle('on', hit); a.inert = !hit; }); line.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('done', i <= n); i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); }); const b = line.children[n]; if (b) line.scrollTo({ left: b.offsetLeft - line.clientWidth / 2 + b.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }
      hallBox.classList.toggle('opening', n === 0); hallBox.classList.toggle('moving', Math.abs(at - n) > .06); hallBox.classList.toggle('riding', n < stops.length - 1 || !!stay); line.style.setProperty('--k', at / (stops.length - 1));
      if (at !== g || !end) if (at !== g || at !== was) wake();
    }
    // How solid the car's body is: it dissolves while a photo taken from the same spot, such as the cutaway, stands in its place, or while a phone's photo leaves the floor in view.
    const body = () => shots.reduce((m, p, n) => p?.cam || p?.free ? Math.min(m, 1 - ease(clamp(((p.cam ? .5 : .62) - Math.abs(at - n)) / .3, 0, 1))) : m, 1);
    // Photos with depth are drawn in 3D: the camera turns around the car and moves into the cabin as you scroll, drag or point.
    const frame = (p, w0, h0) => { const W = hallBox.clientWidth, w = (innerWidth < 760 ? W * .96 : Math.min(W * .66, 1150, hallBox.clientHeight * 1.18)) * (p.w ?? 1), h = w * h0 / w0; return [W * (p.x ?? 50) / 100, hallBox.clientHeight * (p.y ?? 50) / 100 - h / 2, w, h]; };
    function place(p) {
      const s = relief.size(p), W = hallBox.clientWidth, H = hallBox.clientHeight, X = (p.x ?? 50) / 100, Y = (p.y ?? 50) / 100; if (p.cut) return frame(p, s.w, s.h);
      const F = p.free || H, k = Math.max(W / s.w, F / s.h) * (p.zoom ?? 1) * 1.16, w = s.w * k, h = s.h * k; return [W / 2 + (w - W) * (.5 - X), F / 2 + (h - F) * (.5 - Y), w, h];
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
        list.push({ p, box: place(p), soft: p.free ? .16 : 0, level: p.light, alpha: over ? 1 : ease(clamp((.66 - Math.abs(k)) / .3, 0, 1)), turn: [k * spin + f * spin * .6 + ((keys[stops[n]].in ? .5 : -.5) * look - hover[0] * .16) * calmer + Math.sin(t * .00055) * .02, (hover[1] * .06) * calmer + Math.cos(t * .0004) * .008], dolly: k > 0 && !(p.cut && next?.cut) ? k * (p.cut ? .75 : .8) : p.cut ? -Math.abs(k) * .12 : Math.max(0, f + .3) * .06 });
      });
      relief.draw(list); hall.guests(guests);
    }
    const afloat = () => { if (!drift && on && relief) drift = requestAnimationFrame(floating); };
    // Moves the photos: the one behind you swells past the camera while the next one comes up out of the dark.
    function develop(p) {
      for (const d of plates.querySelectorAll('[data-n]')) {
        const k = at - d.dataset.n, a = Math.abs(k), show = a < .72; d.hidden = !show; if (!show) continue;
        const p2 = shots[d.dataset.n], full = d.classList.contains('full'), over = k > 0 && shots[+d.dataset.n + 1] && !shots[+d.dataset.n + 1].cut; // A full-screen photo arrives on top of the one before it
        d.style.opacity = over ? 1 : ease(clamp((.66 - a) / .34, 0, 1)); d.style.transform = `scale(${k > 0 ? 1 + k * k * 2.6 : full ? 1 + a * .06 : 1 - Math.min(.5, a) * .24})`; if (p2?.frames) { const F = p2.frames, i = Math.round(((p2.from ?? 0) + (k * .16 - x.hall().look / 6.283)) * F.length), src = F[((i % F.length) + F.length) % F.length]; d.querySelectorAll('img').forEach(m => { if (m.getAttribute('src') !== src) m.src = src; }); }
        d.style.filter = a > .08 ? `blur(${(a * 7).toFixed(1)}px)` : '';
      }
      const c = plates.querySelector('.credit'); if (!c) return; p ||= x.hall().solid && x.credit?.(x.car()); c.hidden = !p; if (p && c.said !== p.src) { c.said = p.src; c.textContent = p.credit || `Photo: ${p.by || 'unknown'}, ${p.license || ''}${p.cut ? ', background removed' : ''}`; p.link ? c.setAttribute('href', p.link) : c.removeAttribute('href'); }
    }
    const wake = () => { afloat(); if (!raf && on) raf = requestAnimationFrame(step); };
    // The headline figure sits on the car itself, at the part it belongs to.
    function mark(project) {
      if (on && relief && shots.some((p, n) => p?.cam && Math.abs(at - n) < .72)) paint(performance.now());
      if (on && shots.some(p => p?.frames)) develop(shots[clamp(Math.round(at), 0, stops.length - 1)]); // a 360 set follows the finger
      const i = stops[now], k = keys[i], s = info[now], spot = k?.last ? (innerWidth < 760 || shots[now]) && [0, 1.1, 0] : k?.spot, show = on && !x.away() && spot && s && Math.abs(at - now) < .2; figure.classList.toggle('on', !!show); if (!show) return;
      const pic = shots[now]; const p = pic ? [0, 0, 0] : typeof spot === 'string' ? car.points[spot]?.[0].map((v, q) => v + (q === 1 ? k.rise || 0 : 0)) : [spot[0], car.H * spot[1], spot[2]]; if (!p) { figure.classList.remove('on'); return; } const [a, b] = pic ? [hallBox.clientWidth * (pic.tx ?? 50) / 100, hallBox.clientHeight * (pic.ty ?? 26) / 100] : project(...p), text = `${esc(s.big[0])}<small>${esc(s.big[1].split('. ')[0])}</small>`; if (figure.said !== text) { figure.said = text; figure.innerHTML = text; } const W = hallBox.clientWidth, half = figure.offsetWidth / 2 + 12;
      figure.style.transform = `translate(${clamp(a, half, W - half).toFixed(1)}px,${Math.max(110, b).toFixed(1)}px) translate(-50%,${k.below ? '35%' : '-130%'})`;
    }
    function set() {
      const was = on, within = track.getBoundingClientRect().bottom > 80; on = live() && !x.away(); track.classList.toggle('long', live() && !x.away()); (live() ? hallBox.insertBefore(cards, figure) : track.after(cards)); if (!on) { hallBox.classList.remove('riding', 'moving'); hallBox.classList.toggle('opening', !live() && x.solo() && !x.away()); /* without motion or 3D the opening stays, standing still */ figure.classList.remove('on'); if (was) { x.hall()?.guests([]); x.hall()?.ride(null); if (within) track.scrollIntoView({ behavior: 'instant' }); } if (!live()) plan(); return; } if (!was) { size = ''; at = NaN; if (began && scrollY < track.offsetTop + 80) scrollTo({ top: track.offsetTop + run(), behavior: 'instant' }); began = true; } if (Number.isNaN(at)) at = plan() ? held(goal()) : 0; last = 0; wake();
    }
    const chips = l => l.map((p, j) => `<button type="button" data-hue="${j}" aria-pressed="${j === hue}" style="--c:${esc(p.hex)}" title="${esc(p.name)}" aria-label="${esc(p.name)}"></button>`).join('');
    function swatches() { const l = live() && x.photos?.(x.car())?.colors; $('swatches').innerHTML = l?.length ? chips(l) : x.paints(); }
    const jump = n => scrollTo({ top: scrollY + track.getBoundingClientRect().top + run() * n / (stops.length - 1), behavior: calm.matches ? 'auto' : 'smooth' });
    line.addEventListener('click', e => { const b = e.target.closest('[data-stop]'); if (b) jump(+b.dataset.stop); });
    hallBox.addEventListener('click', e => { const b = e.target.closest('[data-hue]'); if (!b) return; hue = +b.dataset.hue; const p = x.photos(x.car()), src = p.colors[hue].src; stops.forEach((i, n) => { if (!p[keys[i].id]?.colors) return; shots[n].src = src; plates.querySelectorAll(`[data-n="${n}"] img`).forEach(m => { m.src = src; }); }); hallBox.querySelectorAll('[data-hue]').forEach(o => o.setAttribute('aria-pressed', +o.dataset.hue === hue)); });
    hallBox.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') point = [e.clientX / hallBox.clientWidth - .5, e.clientY / hallBox.clientHeight - .5]; });
    addEventListener('scroll', scrolled, { passive: true }); addEventListener('resize', () => { size = ''; set(); }); document.addEventListener('visibilitychange', wake); calm.addEventListener('change', set);
    return { set, mark, jump, swatches, to(part) { const n = stops.findIndex(i => keys[i].part === part); if (!on || n < 0) return false; jump(n); return true; }, get parts() { return on && now === 0 ? stops.map(i => keys[i].part).filter(p => p && p !== 'size' && p !== 'underneath') : null; }, top(now) { scrollTo({ top: scrollY + track.getBoundingClientRect().top, behavior: now ? 'instant' : calm.matches ? 'auto' : 'smooth' }); if (now) this.snap(); }, snap() { at = held(goal()); flow = goal(); walk = 0; wake(); }, run, end: () => { if (on) jump(stops.length - 1); }, refresh() { size = ''; set(); }, get on() { return on; }, get at() { return at; }, get paint() { const p = live() && x.photos?.(x.car())?.colors; return p?.[hue]?.src || ''; }, get photo() { return !!shots[now]; } };
  }
  return { open, stand, guest };
})();
