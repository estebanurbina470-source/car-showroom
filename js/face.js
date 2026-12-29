// The first screen shows the real car where we have photographs of it: from the front, from behind and inside. "X-ray" turns the lights off and the car to glass (js/works.js). The 3D car waits behind "Turn it in 3D" and is built only when it is wanted.
// The photographs stand on the same floor as the 3D car (css/hall.css). Each one says what exactly it shows and who took it.
// In the cabin a tap on the screen, the wheel or the gear lever says what it is (tools/cabin.mjs). `sits`: the cars we can do that for.
const Face = (() => {
  const OF = { front: m => m.photo, back: m => m.views?.back, inside: m => m.views?.cabin }, NAMES = { front: 'Front', back: 'Back', inside: 'Inside', xray: 'X-ray' };
  const TURN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.500 8.400C19.700 9.200 21 10.500 21 12c0 2.500-4 4.500-9 4.500S3 14.500 3 12s4-4.500 9-4.500h1.500"/><path d="m11 4.700 2.800 2.800L11 10.300"/></svg>';

  // x: { $, esc, car (nothing unless one car has the screen), media, solids (whether this device can do 3D), drawn (the car our glass drawing shows, its gas or its hybrid version, and that version's name), changed, fit (the words under the car have a new height) }
  function open(x) {
    const { $, esc } = x, root = document.documentElement, box = $('face'), row = $('faces'), line = $('shown'), stage = $('stage'), told = $('glass'), seat = $('seat'), sits = c => !!self.sits?.includes(c.id); let at = 'front', id = '', turn = 0, from = null;
    const media = () => { const c = x.car(); return c && x.media(c.id) || {}; }, real = () => { const m = media(); return m.photo && !m.solid && !m.spin ? m : null; };
    // The views there are. A car without photographs of its own still has its inside drawn as glass.
    const list = () => { const m = real(); return !x.car() || media().spin ? [] : [...Object.keys(OF).filter(v => m && OF[v](m)), 'xray']; };
    // What is on the screen: one of these views, the 3D car, or nothing of ours. A new car always starts with its front, or in 3D if we have no photograph of it.
    const view = () => list().length ? x.car().id === id ? at : real() ? 'front' : '3d' : '', on = () => !!view() && view() !== '3d';

    // Two pictures can share one file, one above the other (`half`). A picture that is cut out stands on the floor, any other fills the screen.
    function picture(v) {
      const c = x.car(), of = v === 'xray' ? x.drawn(c).id : '', old = [...box.children].find(f => f.dataset.car === c.id && f.dataset.face === v && (f.dataset.of || '') === of); if (old) return old;
      const f = document.createElement('figure'); f.dataset.car = c.id; f.dataset.face = v; box.append(f); if (of) { for (const o of box.querySelectorAll('.i-glass')) o.dataset.of = 'old'; f.className = 'i-glass i-works'; f.dataset.of = of; f.ready = glass(f, c, of); return f; }
      const m = real(), p = OF[v](m), at = 'pictures/cars/', alt = esc(p.alt || `${p.shows.replace(/,$/, '')} seen from the front`); if (v !== 'front' && !p.cut) { f.className = 'whole'; f.dataset.half = p.half ?? ''; if (v === 'inside') { f.style.setProperty('--dash', self.stands?.[c.id]?.[4] ?? .16); f.style.setProperty('--wheel', p.wheel ?? .2); } }
      const cut = v === 'front' || p.cut, half = cut || p.half == null ? '' : ` data-half="${p.half}"`; f.innerHTML = v === 'front' ? `<img src="${at}${c.id}.webp"${m.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" ${fitted('(max-width:760px) 165vw, 99vw')}` : ''} width="1100" height="630" alt="${alt}">` : `${cut ? '' : `<div class="q-see"${half}>`}<img src="${esc(m.views.src)}" width="1600" height="${p.half == null ? 1067 : 2134}" alt="${alt}">${cut ? '' : '</div>'}`; const im = f.querySelector('img'); f.ready = im.complete ? null : im.decode().catch(() => {}); sharpen(f); return f;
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
    // The one before stays until the next is ready, so the room is never empty in between.
    async function bring(f) {
      const n = ++turn; if (f.ready) await Promise.race([f.ready, new Promise(r => setTimeout(r, 3000))]); if (n !== turn) return; f.offsetWidth; /* so that a picture just added fades in too */ for (const o of box.children) o.classList.toggle('on', o === f);
      setTimeout(() => { for (const o of [...box.children]) if (o.dataset.car !== id || o.dataset.of === 'old') o.remove(); }, 400);
    }
    function set() {
      const l = list(), v = view(), m = real(), c = x.car(); if (l.length) { at = v; id = c.id; } root.classList.toggle('xray', v === 'xray'); root.classList.toggle('sit', v === 'inside' && sits(c));
      row.hidden = !l.length; row.innerHTML = l.map(o => `<button type="button" id="face-${o}" data-face="${o}" aria-pressed="${o === v}">${NAMES[o]}</button>`).join('') + (x.solids() || !m ? `<button type="button" id="face-3d" data-face="3d" aria-pressed="${v === '3d'}"${x.solids() ? ` aria-label="Turn it in 3D">${v === '3d' ? 'Drag to turn it' : `${TURN}<span><span>Turn it in </span>3D</span>`}` : '>Outside'}</button>` : '');
      const p = on() && v !== 'xray' && OF[v](m), of = v === 'xray' && x.drawn(c).trim; line.innerHTML = of ? `<span>Our own drawing<span class="i-of"${of === c.trim ? '' : ' data-other'}>, of the ${esc(Facts.whole(`${Facts.short(c)} ${of}`))}</span>.</span> <span>It shows roughly where things sit.</span>` : p ? `<span>${esc(Facts.shows(p, self.older?.[id]?.[v]))}.</span> <span>Photo: <a href="${esc(p.link)}">${esc(p.by)}</a>, <a href="${esc(p.terms)}">${esc(p.license)}</a>${p.changes ? ', edited' : ''}</span>` : c && !m && !x.media(c.id)?.solid ? 'Drawn at real size, not the real styling' : ''; line.hidden = !line.textContent;
      stage.setAttribute('role', on() ? 'group' : 'application'); stage.setAttribute('aria-label', on() ? `${of ? 'The car drawn as glass' : 'Photographs of the car on display'}. Use the arrow keys for the next view.` : '3D view of the car on display. Drag or use the arrow keys to turn it.');
      if (!on()) return false;
      if (m) ['--n', '--t', '--a', '--z'].forEach((k, i) => box.style.setProperty(k, self.stands?.[id]?.[i] ?? [.1, .8, .16, .76][i])); root.classList.add('shot'); const f = picture(v); bring(f); if (v === 'inside' && sits(c)) cabin(f, c); if (m && l.length > 2) ready(m); return true;
    }
    // The other photographs load once the first one is there. The car of glass loads when someone reaches for it.
    function ready(m) { const f = picture('front').firstElementChild, rest = () => { if (real() === m) list().forEach(v => v !== 'xray' && picture(v)); }; f.complete ? rest() : f.addEventListener('load', rest, { once: true }); }
    function go(v) { if (!list().length || v === view()) return; id = x.car().id; at = v; x.changed(); $(`face-${v}`)?.focus({ preventScroll: true }); }
    // Swiping goes to the next one. The 3D car comes last, and turns with the finger from there on.
    const step = by => { const l = list().length ? [...list(), ...(x.solids() || !real() ? ['3d'] : [])] : [], to = l[l.indexOf(view()) + by]; if (to) go(to); };

    row.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.face); }); row.addEventListener('pointerover', e => { if (e.target.closest('#face-xray')) picture('xray'); });
    stage.addEventListener('pointerdown', e => { from = on() && !e.target.closest('a,button') ? [e.clientX, e.clientY] : null; }); stage.addEventListener('pointercancel', () => { from = null; });
    stage.addEventListener('pointerup', e => { if (!from) return; const [a, b] = [e.clientX - from[0], e.clientY - from[1]]; from = null; if (Math.abs(a) > 36 && Math.abs(a) > Math.abs(b) * 1.5) step(a < 0 ? 1 : -1); });
    stage.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!by || !on() || e.target !== stage) return; e.preventDefault(); e.stopImmediatePropagation(); step(by); stage.focus({ preventScroll: true }); });
    // turned: the 3D car is drawn and takes the screen. day: a picture that fills the screen gets light words on dark, and so does the car of glass.
    return { set, go, turned() { if (!on()) { root.classList.remove('shot'); turn++; } }, get on() { return on(); }, get real() { return !!real(); }, get many() { return !!list().length; }, get day() { const v = view(); return !on() || v === 'front' || v !== 'xray' && !!OF[v](real()).cut; } };
  }
  return { open };
})();
