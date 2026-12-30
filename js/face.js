// The first screen shows the real car where we have photographs of it: from the front, from behind and inside. "X-ray" turns the lights off and the car to glass (js/works.js). The 3D car waits behind "Turn it in 3D" and is built only when it is wanted.
// The photographs stand on the same floor as the 3D car (css/hall.css). Each one says what exactly it shows and who took it.
// Of a few cars we have photographs from all around (`turn` in the media list): these open with the real car that turns under the finger (js/turn.js), a tap turns it to its next side, and one switch leads from the outside to the inside and to the glass car. Where we have photographs from every seat (`walk`), Inside is the room you look around in (js/walk.js); its names and words come from the car's own page.
// In the cabin a tap on the screen, the wheel or the gear lever says what it is (tools/cabin.mjs). `sits`: the cars we can do that for.
const Face = (() => {
  const OF = { front: m => m.photo, back: m => m.views?.back, inside: m => m.walk || m.views?.cabin }, NAMES = { front: 'Front', back: 'Back', turn: 'Outside', inside: 'Inside', xray: 'X-ray' }, STOPS = ['front', 'side', 'back'];
  const TURN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.500 8.400C19.700 9.200 21 10.500 21 12c0 2.500-4 4.500-9 4.500S3 14.500 3 12s4-4.500 9-4.500h1.500"/><path d="m11 4.700 2.800 2.800L11 10.300"/></svg>';

  // x: { $, esc, car (nothing unless one car has the screen), media, solids (whether this device can do 3D), drawn (the car our glass drawing shows, its gas or its hybrid version, and that version's name), changed, fit (the words under the car have a new height) }
  function open(x) {
    const { $, esc } = x, root = document.documentElement, box = $('face'), row = $('faces'), line = $('shown'), stage = $('stage'), told = $('glass'), seat = $('seat'), sits = c => !!self.sits?.includes(c.id); const lost = new Set(), roams = () => { const m = real(); return m?.walk && view() === 'inside' ? m.walk : null; }; let at = 'front', id = '', turn = 0, from = null, want = null, asked = null;
    const media = () => { const c = x.car(); return c && x.media(c.id) || {}; }, real = () => { const m = media(); return m.photo && !m.solid && !m.spin ? m : null; }, round = () => { const c = x.car(), t = real()?.turn; return t && self.Turn && !lost.has(c.id) ? t : null; };
    // The views there are. A car without photographs of its own still has its inside drawn as glass.
    const list = () => { const m = real(); return !x.car() || media().spin ? [] : [...(round() ? ['turn'] : []), ...Object.keys(OF).filter(v => m && OF[v](m) && (v === 'inside' || !round())), 'xray']; };
    // What is on the screen: one of these views, the 3D car, or nothing of ours. A new car always starts with the first of them, or in 3D if we have no photograph of it.
    const view = () => list().length ? x.car().id === id && (at === '3d' || list().includes(at)) ? at : real() ? list()[0] : '3d' : '', on = () => !!view() && view() !== '3d';

    // Two pictures can share one file, one above the other (`half`). A picture that is cut out stands on the floor, any other fills the screen.
    function picture(v) {
      const c = x.car(), of = v === 'xray' ? x.drawn(c).id : '', old = [...box.children].find(f => f.dataset.car === c.id && f.dataset.face === v && (f.dataset.of || '') === of); if (old) return old;
      const f = document.createElement('figure'); f.dataset.car = c.id; f.dataset.face = v; box.append(f); if (of) { for (const o of box.querySelectorAll('.i-glass')) o.dataset.of = 'old'; f.className = 'i-glass i-works'; f.dataset.of = of; f.ready = glass(f, c, of); return f; }
      if (v === 'turn') { const t = round(); f.className = 'c-turn'; ['--n', '--t', '--a', '--z'].forEach((k, i) => f.style.setProperty(k, t.box[i])); f.innerHTML = `<img style="transform:${t.pose}" src="${esc(t.still)}" width="1200" height="630" alt="${esc(t.shows)}, a real one that turns">`; f.ready = f.firstChild.decode().catch(() => {}); return f; }
      if (v === 'inside' && real().walk) { f.className = 'wk wk-hall'; f.ready = roam(f, c); return f; }
      const m = real(), p = OF[v](m), at = 'pictures/cars/', alt = esc(p.alt || `${p.shows.replace(/,$/, '')} seen from the front`); if (v !== 'front' && !p.cut) { f.className = 'whole'; f.dataset.half = p.half ?? ''; if (v === 'inside') { f.style.setProperty('--dash', self.stands?.[c.id]?.[4] ?? .16); f.style.setProperty('--wheel', p.wheel ?? .2); } }
      const cut = v === 'front' || p.cut, half = cut || p.half == null ? '' : ` data-half="${p.half}"`; f.innerHTML = v === 'front' ? `<img src="${at}${c.id}.webp"${m.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" ${fitted('(max-width:760px) 165vw, 99vw')}` : ''} width="1100" height="630" alt="${alt}">` : `${cut ? '' : `<div class="q-see"${half}>`}<img src="${esc(m.views.src)}" width="1600" height="${p.half == null ? 1067 : 2134}" alt="${alt}">${cut ? '' : '</div>'}`; const im = f.querySelector('img'); f.ready = im.complete ? null : im.decode().catch(() => {}); sharpen(f); return f;
    }
    // The whole screen turns it, and a tap to its next side. If its pictures don't come, the usual photographs take its place.
    const next = v => { const s = round().stops, on = a => ((a - v) % 360 + 360) % 360, l = STOPS.map(k => s[k]).filter(a => on(a) > 8 && on(a) < 352); return l.reduce((a, b) => on(b) < on(a) ? b : a); };
    function spin(f, c, t) {
      if (f.turn) { f.turn.wake(); return; } const it = f.turn = Turn.open(f, { src: t.src, fit: t.fit, floor: t.floor, at: t.stops.front, sway: true });
      it.hold(stage, () => view() === 'turn' && x.car()?.id === c.id, () => {}, () => it.to(next(it.angle))); it.ready.catch(() => { lost.add(c.id); it.stop(); if (f.isConnected && x.car()?.id === c.id) x.changed(); f.remove(); });
    }
    // On a phone held sideways the names stand below the screen. After a tap on one the page goes back up to the picture.
    const up = f => { const r = f.getBoundingClientRect(); if (r.top < -60 && r.bottom < innerHeight * .75) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' }); };
    // The car of glass, the names of its parts and what each one is. A phone shows the first sentence of an answer and leads to the rest.
    async function glass(f, c, of) {
      const [names, say] = told.children, page = Works.at(of); names.replaceChildren(); say.replaceChildren();
      try {
        const g = await Works.part(of); if (!f.isConnected || f.dataset.of !== of || x.car()?.id !== c.id) return;
        // The first name of the row lets the car drive, one moment after the other, and says which one it is.
        const drive = Object.assign(document.createElement('button'), { type: 'button', className: 'i-drive', innerHTML: `${g.route.querySelector('.i-play').innerHTML}<span>Drive</span>` }), plays = on => drive.setAttribute('aria-pressed', on); plays(false); drive.onclick = () => it.play(); g.route.addEventListener('halt', () => plays(false));
        names.replaceChildren(drive, ...g.names); say.replaceChildren(...g.say.children); f.append(g.see, g.route); await f.querySelector('img').decode().catch(() => {}); const it = Works.open([f, told], i => { const go = it.stops.find(b => b.dataset.i === i); drive.lastChild.textContent = go ? go.textContent : 'Drive'; if (go) plays(true); Works.middle(names, go ? drive : names.querySelector(`[data-i=${i}]`)); up(f); });
      } catch { say.innerHTML = `<div class="i-one on"><h3>That didn’t load</h3><p>Check your connection and try again, or see it on <a href="${page}">the car’s own page</a>.</p></div>`; told.classList.add('live'); f.remove(); }
      x.fit();
    }
    // What there is to see in the cabin. The part that was tapped moves to the middle of the room that the words and the buttons leave.
    async function cabin(f, c) {
      if (seat.of === f) return; seat.of = f; const [names, say] = seat.children, see = f.querySelector('.q-see'); names.replaceChildren(); say.replaceChildren(); let on;
      const free = () => { const r = f.getBoundingClientRect(), s = say.getBoundingClientRect(), top = document.querySelector('.site-head').offsetHeight + 8, low = row.getBoundingClientRect().top - r.top - 10; return s.right - r.left < r.width * .6 && s.top - r.top < low ? [s.right - r.left + 24, top, r.width, low] : [0, top, r.width, Math.min(low, s.top - r.top - 14)]; };
      try {
        const g = await Works.cabin(c.id); if (!f.isConnected || seat.of !== f) return; names.replaceChildren(...g.names); say.replaceChildren(...g.say.children); see.append(g.see.querySelector('svg'));
        const move = () => { if (on) Works.glide(see, on.on, free()); }; on = Works.sit([f, seat], i => { Works.middle(names, names.querySelector(`[data-i=${i}]`)); move(); up(f); }); new ResizeObserver(move).observe(f);
      } catch { say.innerHTML = '<div class="i-one on"><h3>That didn’t load</h3><p>Check your connection and try again.</p></div>'; seat.of = null; }
      x.fit();
    }
    // Looking around inside, seat by seat. An address may ask for a place, or for one thing in it.
    const reach = () => asked ??= self.script('js/walk.js').then(() => self.walkCabin || self.script('js/walk-view.js')).catch(e => { asked = null; throw e; });
    const words = id => Works.piece(id, '', 'template[data-walk]'), early = id => { Promise.all([words(id), reach()]).then(([k]) => { const it = JSON.parse(k.dataset.walk); Walk.fetch(it.src, it.places.length); }).catch(() => {}); };
    async function roam(f, c) {
      seat.of = f; const [names, say] = seat.children; names.replaceChildren(); say.replaceChildren(); seat.classList.add('one');
      try {
        const [kept] = await Promise.all([words(c.id), reach()]); if (!f.isConnected || seat.of !== f) return;
        const it = JSON.parse(kept.dataset.walk), part = document.importNode(kept.content, true), see = part.querySelector('.wk-see'); names.replaceChildren(...part.querySelector('.wk-names').children); say.replaceChildren(...part.querySelector('.wk-say').children); for (const o of say.children) o.classList.add('i-one'); f.append(see);
        const spot = ([a, b]) => { const i = Math.max(0, it.places.findIndex(p => p.id === a)); return [i, it.places[i].dots.findIndex(d => d.id === b)]; }, [i, k] = spot(want || []); want = null;
        f.room = Walk.open({ see, names, say }, it, { start: i, told: () => up(f), over: () => document.querySelector('.site-head .brand') }); if (k >= 0) f.room.look(i, k); f.room.find = l => { const [i, k] = spot(l); f.room.go(i); if (k >= 0) f.room.look(i, k); };
      } catch { say.innerHTML = `<div class="i-one on"><h3>That didn’t load</h3><p>Check your connection and try again, or see it on <a href="cars/${c.id}/#inside">the car’s own page</a>.</p></div>`; seat.of = null; f.remove(); }
      x.fit();
    }
    // The one before stays until the next is ready, so the room is never empty in between.
    async function bring(f) {
      const n = ++turn; if (f.ready) await Promise.race([f.ready, new Promise(r => setTimeout(r, 3000))]); if (n !== turn) return; f.offsetWidth; /* so that a picture just added fades in too */ for (const o of box.children) o.classList.toggle('on', o === f);
      setTimeout(() => { for (const o of [...box.children]) if (o.dataset.car !== id || o.dataset.of === 'old') { o.turn?.stop(); o.room?.stop(); o.remove(); } }, 400);
    }
    function set() {
      const l = list(), v = view(), m = real(), c = x.car(); if (l.length) { at = v; id = c.id; } const less = root.matches('.xray,.sit') && v !== 'xray' && v !== 'inside'; root.classList.toggle('xray', v === 'xray'); root.classList.toggle('sit', v === 'inside' && (sits(c) || !!m.walk)); root.classList.toggle('roam', !!roams()); root.classList.toggle('round', v === 'turn'); for (const f of box.children) { if (f.turn && (v !== 'turn' || f.dataset.car !== c.id)) f.turn.rest(); if (f.room && (v !== 'inside' || f.dataset.car !== c.id)) f.room.out(); }
      row.hidden = !l.length; const t = round(), names = l.map(o => `<button type="button" id="face-${o}" data-face="${o}" aria-pressed="${o === v}">${NAMES[o]}</button>`).join(''); row.innerHTML = (t ? `<div class="wk-flip">${names}</div>` : names) + ((x.solids() || !m) && (!t || v === '3d') ? `<button type="button" id="face-3d" data-face="3d" aria-pressed="${v === '3d'}"${x.solids() ? ` aria-label="Turn it in 3D">${v === '3d' ? 'Drag to turn it' : `${TURN}<span><span>Turn it in </span>3D</span>`}` : '>Outside'}</button>` : '');
      const p = on() && v !== 'xray' && v !== 'turn' && !roams() && OF[v](m), w = roams(), of = v === 'xray' && x.drawn(c).trim; line.innerHTML = of ? `<span>Our own drawing<span class="i-of"${of === c.trim ? '' : ' data-other'}>, of the ${esc(Facts.whole(`${Facts.short(c)} ${of}`))}</span>.</span> <span>It shows roughly where things sit.</span>` : v === 'turn' ? `<span>${esc(Facts.whole(t.shows))} shown, turned by eight real photos.</span> <span>Photos: <a href="${esc(t.link)}">${esc(t.by.split(',')[0])}</a>. Between them it’s calculated.</span>` : w ? `<span>${esc(Facts.whole(w.shows))} shown. The depth is calculated.</span> <span>Photos: <a href="${esc(w.link)}">${esc(w.by)}</a></span>` : p ? `<span>${esc(Facts.shows(p, self.older?.[id]?.[v]))}.</span> <span>Photo: <a href="${esc(p.link)}">${esc(p.by)}</a>, <a href="${esc(p.terms)}">${esc(p.license)}</a>${p.changes ? ', edited' : ''}</span>` : c && !m && !x.media(c.id)?.solid ? 'Drawn at real size, not the real styling' : ''; line.hidden = !line.textContent; if (less) x.fit(); /* the words of the X-ray took more room */
      stage.setAttribute('role', on() && v !== 'turn' ? 'group' : 'application'); stage.setAttribute('aria-label', v === 'turn' ? 'A real car, photographed all around. Drag or use the arrow keys to turn it.' : on() ? `${of ? 'The car drawn as glass' : 'Photographs of the car on display'}. Use the arrow keys for the next view.` : '3D view of the car on display. Drag or use the arrow keys to turn it.');
      if (!on()) return false;
      if (m) ['--n', '--t', '--a', '--z'].forEach((k, i) => box.style.setProperty(k, self.stands?.[id]?.[i] ?? [.1, .8, .16, .76][i])); root.classList.add('shot'); const f = picture(v); bring(f); if (v === 'turn') spin(f, c, t); if (v === 'inside' && !w && sits(c)) cabin(f, c); if (m && l.length > 2 && !t) ready(m); return true;
    }
    // The other photographs load once the first one is there. The car of glass loads when someone reaches for it.
    function ready(m) { const f = picture('front').firstElementChild, rest = () => { if (real() === m) list().forEach(v => v !== 'xray' && picture(v)); }; f.complete ? rest() : f.addEventListener('load', rest, { once: true }); }
    // place: a seat and one thing in it, for a car you can look around in
    function go(v, place) {
      if (!list().length) return; if (!list().includes(v) && v !== '3d') v = list()[0]; if (v === 'inside') want = place; if (v !== view()) { id = x.car().id; at = v; x.changed(); }
      if (place && v === 'inside') { const f = [...box.children].find(f => f.room && f.dataset.car === id); if (f) { f.room.find(place); want = null; } } $(`face-${v}`)?.focus({ preventScroll: true });
    }
    // Swiping goes to the next one. The 3D car comes last, and turns with the finger from there on.
    const step = by => { const l = list().length ? [...list(), ...((x.solids() || !real()) && !round() ? ['3d'] : [])] : [], to = l[l.indexOf(view()) + by]; if (to) go(to); };

    row.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.face); }); for (const n of ['pointerover', 'pointerdown', 'focusin']) row.addEventListener(n, e => { if (e.target.closest('#face-xray')) { if (n === 'pointerover') picture('xray'); } else if (!asked && e.target.closest('#face-inside') && real()?.walk) early(x.car().id); });
    stage.addEventListener('pointerdown', e => { from = on() && view() !== 'turn' && !roams() && !e.target.closest('a,button') ? [e.clientX, e.clientY] : null; }); stage.addEventListener('pointercancel', () => { from = null; });
    stage.addEventListener('pointerup', e => { if (!from) return; const [a, b] = [e.clientX - from[0], e.clientY - from[1]]; from = null; if (Math.abs(a) > 36 && Math.abs(a) > Math.abs(b) * 1.5) step(a < 0 ? 1 : -1); });
    stage.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!by || !on() || e.target !== stage) return; e.preventDefault(); e.stopImmediatePropagation(); if (view() === 'turn') { [...box.children].find(f => f.classList.contains('on'))?.turn?.key(-by * (e.shiftKey ? 5 : 1)); return; } step(by); stage.focus({ preventScroll: true }); });
    // turned: the 3D car is drawn and takes the screen. day: a picture that fills the screen gets light words on dark, and so does the car of glass.
    return { set, go, turned() { if (!on()) { root.classList.remove('shot'); turn++; } }, get on() { return on(); }, get real() { return !!real(); }, get many() { return !!list().length; }, get turns() { return view() === 'turn'; }, get day() { const v = view(); return !on() || v === 'front' || v === 'turn' || v !== 'xray' && !!OF[v](real()).cut; } };
  }
  return { open };
})();
