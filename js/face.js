// The first screen shows the real car where we have photographs of it: from the front, from behind and inside. "X-ray" turns the lights off and the car to glass (js/works.js). The 3D car waits behind "Turn it in 3D" and is built only when it is wanted.
// The photographs stand on the same floor as the 3D car (css/hall.css). Each one says what exactly it shows and who took it.
const Face = (() => {
  const OF = { front: m => m.photo, back: m => m.views?.back, inside: m => m.views?.cabin }, NAMES = { front: 'Front', back: 'Back', inside: 'Inside', xray: 'X-ray' };
  const TURN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.500 8.400C19.700 9.200 21 10.500 21 12c0 2.500-4 4.500-9 4.500S3 14.500 3 12s4-4.500 9-4.500h1.500"/><path d="m11 4.700 2.800 2.800L11 10.300"/></svg>';

  // x: { $, esc, car (nothing unless one car has the screen), media, solids (whether this device can do 3D), drawn (the car our glass drawing shows, its gas or its hybrid version, and that version's name), changed, fit (the words under the car have a new height) }
  function open(x) {
    const { $, esc } = x, root = document.documentElement, box = $('face'), row = $('faces'), line = $('shown'), stage = $('stage'), told = $('glass'); let at = 'front', id = '', turn = 0, from = null;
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
      f.innerHTML = v === 'front' ? `<img src="${at}${c.id}.webp"${m.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" sizes="(max-width:760px) 165vw, 99vw"` : ''} width="1100" height="630" alt="${alt}">` : `<img src="${esc(m.views.src)}" width="1600" height="${p.half == null ? 1067 : 2134}" alt="${alt}">`; const im = f.firstElementChild; f.ready = im.complete ? null : im.decode().catch(() => {}); return f;
    }
    // The car of glass, the names of its parts and what each one is. A phone shows the first sentence of an answer and leads to the rest.
    async function glass(f, c, of) {
      const [names, say] = told.children, page = Works.at(of); names.replaceChildren(); say.replaceChildren();
      try {
        const g = await Works.part(of); if (!f.isConnected || f.dataset.of !== of || x.car()?.id !== c.id) return;
        names.replaceChildren(...g.names); say.replaceChildren(...g.say.children); f.append(g.see); await f.querySelector('img').decode().catch(() => {}); Works.open([f, told], i => Works.middle(names, names.querySelector(`[data-i=${i}]`)));
      } catch { say.innerHTML = `<div class="i-one on"><h3>That didn’t load</h3><p>Check your connection and try again, or see it on <a href="${page}">the car’s own page</a>.</p></div>`; told.classList.add('live'); f.remove(); }
      x.fit();
    }
    // The one before stays until the next is ready, so the room is never empty in between.
    async function bring(f) {
      const n = ++turn; if (f.ready) await Promise.race([f.ready, new Promise(r => setTimeout(r, 3000))]); if (n !== turn) return; f.offsetWidth; /* so that a picture just added fades in too */ for (const o of box.children) o.classList.toggle('on', o === f);
      setTimeout(() => { for (const o of [...box.children]) if (o.dataset.car !== id || o.dataset.of === 'old') o.remove(); }, 400);
    }
    function set() {
      const l = list(), v = view(), m = real(), c = x.car(); if (l.length) { at = v; id = c.id; } root.classList.toggle('xray', v === 'xray');
      row.hidden = !l.length; row.innerHTML = l.map(o => `<button type="button" id="face-${o}" data-face="${o}" aria-pressed="${o === v}">${NAMES[o]}</button>`).join('') + (x.solids() || !m ? `<button type="button" id="face-3d" data-face="3d" aria-pressed="${v === '3d'}"${x.solids() ? ` aria-label="Turn it in 3D">${v === '3d' ? 'Drag to turn it' : `${TURN}<span><span>Turn it in </span>3D</span>`}` : '>Outside'}</button>` : '');
      const p = on() && v !== 'xray' && OF[v](m), of = v === 'xray' && x.drawn(c).trim; line.innerHTML = of ? `<span>Our own drawing<span class="i-of"${of === c.trim ? '' : ' data-other'}>, of the ${esc(Facts.whole(`${Facts.short(c)} ${of}`))}</span>.</span> <span>It shows roughly where things sit.</span>` : p ? `<span>${esc(Facts.shows(p, self.older?.[id]?.[v]))}.</span> <span>Photo: <a href="${esc(p.link)}">${esc(p.by)}</a>, <a href="${esc(p.terms)}">${esc(p.license)}</a>${p.changes ? ', edited' : ''}</span>` : c && !m && !x.media(c.id)?.solid ? 'Drawn at real size, not the real styling' : ''; line.hidden = !line.textContent;
      stage.setAttribute('role', on() ? 'group' : 'application'); stage.setAttribute('aria-label', on() ? `${of ? 'The car drawn as glass' : 'Photographs of the car on display'}. Use the arrow keys for the next view.` : '3D view of the car on display. Drag or use the arrow keys to turn it.');
      if (!on()) return false;
      if (m) ['--n', '--t', '--a', '--z'].forEach((k, i) => box.style.setProperty(k, self.stands?.[id]?.[i] ?? [.1, .8, .16, .76][i])); root.classList.add('shot'); bring(picture(v)); if (m && l.length > 2) ready(m); return true;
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
