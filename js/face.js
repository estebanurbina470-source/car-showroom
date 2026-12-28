// The first screen shows the real car where we have photographs of it: from the front, from behind and inside. The 3D car waits behind "Turn it in 3D" and is built only when it is wanted.
// The photographs stand on the same floor as the 3D car (css/hall.css). Each one says what exactly it shows and who took it.
const Face = (() => {
  const NAMES = { front: 'Front', back: 'Back', inside: 'Inside' }, OF = { front: m => m.photo, back: m => m.views?.back, inside: m => m.views?.cabin };
  const TURN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.500 8.400C19.700 9.200 21 10.500 21 12c0 2.500-4 4.500-9 4.500S3 14.500 3 12s4-4.500 9-4.500h1.500"/><path d="m11 4.700 2.800 2.800L11 10.300"/></svg>';

  // x: { $, esc, calm, car (nothing unless one car has the screen), media, solids (whether this device can do 3D), changed }
  function open(x) {
    const { $, esc } = x, root = document.documentElement, box = $('face'), row = $('faces'), line = $('shown'), stage = $('stage'); let at = 'front', id = '', turn = 0, from = null;
    const real = () => { const c = x.car(), m = c && x.media(c.id); return m?.photo && !m.solid && !m.spin ? m : null; }, list = m => Object.keys(NAMES).filter(v => OF[v](m));
    // What is on the screen: one of the photographs, the 3D car, or nothing of ours. A new car always starts with its front.
    const view = () => real() ? x.car().id === id ? at : 'front' : '', on = () => !!view() && view() !== '3d';

    // Two pictures can share one file, one above the other (`half`). A picture that is cut out stands on the floor, any other fills the screen.
    function picture(m, v) {
      const c = x.car(), old = [...box.children].find(f => f.dataset.car === c.id && f.dataset.face === v); if (old) return old;
      const p = OF[v](m), f = document.createElement('figure'), at = 'pictures/cars/', alt = esc(p.alt || `${p.shows.replace(/,$/, '')} seen from the front`); f.dataset.car = c.id; f.dataset.face = v; if (v !== 'front' && !p.cut) { f.className = 'whole'; f.dataset.half = p.half ?? ''; if (v === 'inside') { f.style.setProperty('--dash', self.stands?.[c.id]?.[4] ?? .16); f.style.setProperty('--wheel', p.wheel ?? .2); } }
      f.innerHTML = v === 'front' ? `<img src="${at}${c.id}.webp"${m.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" sizes="(max-width:760px) 165vw, 99vw"` : ''} width="1100" height="630" alt="${alt}">` : `<img src="${esc(m.views.src)}" width="1600" height="${p.half == null ? 1067 : 2134}" alt="${alt}">`; box.append(f); return f;
    }
    // The one before stays until the next is ready, so the room is never empty in between.
    async function bring(f) {
      const n = ++turn, im = f.firstElementChild; if (!im.complete) await Promise.race([im.decode().catch(() => {}), new Promise(r => setTimeout(r, 3000))]); if (n !== turn) return; f.offsetWidth; /* so that a picture just added fades in too */ for (const o of box.children) o.classList.toggle('on', o === f);
      setTimeout(() => { for (const o of [...box.children]) if (o.dataset.car !== id) o.remove(); }, 400);
    }
    function set() {
      const m = real(), v = view(), c = m && x.car(); if (m) { at = v; id = c.id; } const l = m ? list(m) : [];
      row.hidden = l.length + x.solids() < 2; row.innerHTML = l.map(o => `<button type="button" id="face-${o}" data-face="${o}" aria-pressed="${o === v}">${l.length > 1 ? NAMES[o] : 'Photo'}</button>`).join('') + (m && x.solids() ? `<button type="button" id="face-3d" data-face="3d" aria-pressed="${v === '3d'}" aria-label="Turn it in 3D">${v === '3d' ? 'Drag to turn it' : `${TURN}Turn it in 3D`}</button>` : '');
      const p = on() && OF[v](m), other = c || x.car(); line.innerHTML = p ? `<span>${esc(Facts.shows(p, self.older?.[id]?.[v]))}.</span> <span>Photo: <a href="${esc(p.link)}">${esc(p.by)}</a>, <a href="${esc(p.terms)}">${esc(p.license)}</a></span>` : other && !x.media(other.id)?.solid ? 'Drawn at real size, not the real styling' : ''; line.hidden = !line.textContent;
      stage.setAttribute('role', p ? 'group' : 'application'); stage.setAttribute('aria-label', p ? 'Photographs of the car on display. Use the arrow keys for the next one.' : '3D view of the car on display. Drag or use the arrow keys to turn it.');
      if (!on()) return false;
      if (m) ['--n', '--t', '--a', '--z'].forEach((k, i) => box.style.setProperty(k, self.stands?.[id]?.[i] ?? [.1, .8, .16, .76][i])); root.classList.add('shot'); bring(picture(m, v)); if (l.length > 1) ready(m); return true;
    }
    // The other views load once the first one is there.
    function ready(m) { const f = picture(m, 'front').firstElementChild, rest = () => { if (real() === m) list(m).forEach(v => picture(m, v)); }; f.complete ? rest() : f.addEventListener('load', rest, { once: true }); }
    function go(v) { if (!real() || v === view()) return; id = x.car().id; at = v; x.changed(); $(`face-${v}`)?.focus({ preventScroll: true }); }
    // Swiping goes to the next one. The 3D car comes last, and turns with the finger from there on.
    const step = by => { const m = real(), l = m ? [...list(m), ...(x.solids() ? ['3d'] : [])] : [], to = l[l.indexOf(view()) + by]; if (to) go(to); };

    row.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.face); });
    stage.addEventListener('pointerdown', e => { from = on() && !e.target.closest('a,button') ? [e.clientX, e.clientY] : null; }); stage.addEventListener('pointercancel', () => { from = null; });
    stage.addEventListener('pointerup', e => { if (!from) return; const [a, b] = [e.clientX - from[0], e.clientY - from[1]]; from = null; if (Math.abs(a) > 36 && Math.abs(a) > Math.abs(b) * 1.5) step(a < 0 ? 1 : -1); });
    stage.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!by || !on() || e.target !== stage) return; e.preventDefault(); e.stopImmediatePropagation(); step(by); stage.focus({ preventScroll: true }); });
    // turned: the 3D car is drawn and takes the screen. day: a picture that fills the screen gets light words on dark.
    return { set, go, turned() { if (!on()) { root.classList.remove('shot'); turn++; } }, get on() { return on(); }, get real() { return !!real(); }, get day() { const p = on() && OF[view()](real()); return !p || view() === 'front' || !!p.cut; } };
  }
  return { open };
})();
