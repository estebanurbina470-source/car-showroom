// My plan: the cars people save on this device. This part runs on every page: the hearts, the count in the header, the note after saving, and the phone menu.
// tools/build-pages.mjs writes the hearts with `button`. The list has a page of its own, My plan, see js/plan.js.
globalThis.Shortlist = (() => {
  const KEY = 'goodmile.shortlist', MAX = 6, NOTE = 140, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4C5.7 16 3 12.7 3 9.3 3 6.6 5.1 4.6 7.6 4.6c1.7 0 3.3.9 4.4 2.5 1.1-1.6 2.7-2.5 4.4-2.5 2.5 0 4.6 2 4.6 4.7 0 3.4-2.7 6.7-9 11.1z"/></svg>';
  const button = (id, name, word) => `<button type="button" class="save${word ? ' word' : ''}" data-save="${esc(id)}" data-name="${esc(name)}" aria-pressed="false" aria-label="Save the ${esc(name)}">${HEART}${word ? '<span>Save</span>' : ''}</button>`;
  // Text from outside, such as a link someone sent: one line, not too long.
  const text = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, n) : '', isId = s => typeof s === 'string' && /^[a-z0-9-]{2,40}$/.test(s);
  if (typeof document === 'undefined') return { button, HEART };

  // { cars: [{ id, w: a note, v: the version, x: { ins, loan }: example offers from the page monthly/ }], fav: the plan's own car, name, key: the list's own mark in links, got: [{ n: name, id, w }] picks that came back }
  let mem = null; const fresh = () => ({ cars: [], fav: '', name: '', key: '', got: [] });
  function clean(o) {
    const l = fresh(), seen = new Set(); if (!o || typeof o !== 'object') return l;
    for (const c of Array.isArray(o.cars) ? o.cars : []) if (isId(c?.id) && !seen.has(c.id) && l.cars.length < MAX) { seen.add(c.id); const x = {}; for (const k of ['ins', 'loan']) if ([0, 1, 2].includes(c.x?.[k])) x[k] = c.x[k]; l.cars.push({ id: c.id, w: text(c.w, NOTE), v: isId(c.v) ? c.v : '', x }); }
    l.fav = seen.has(o.fav) ? o.fav : ''; l.name = text(o.name, 24); l.key = isId(o.key) ? o.key : ''; l.got = (Array.isArray(o.got) ? o.got : []).filter(g => isId(g?.id)).slice(-8).map(g => ({ n: text(g.n, 24), id: g.id, w: text(g.w, NOTE) })); return l;
  }
  const load = () => { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return clean(mem); } };
  // False when the browser keeps nothing, so the list lasts only until the page closes.
  const save = l => { mem = l; let kept = true; try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { kept = false; } paint(); return kept; };

  function paint(root = document) {
    const l = load(), n = l.cars.length;
    for (const b of root.querySelectorAll('[data-save]')) { const on = l.cars.some(c => c.id === b.dataset.save), w = b.querySelector('span'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${on ? 'Saved' : 'Save'} the ${b.dataset.name}`); if (w) w.textContent = on ? 'Saved' : 'Save'; }
    for (const a of document.querySelectorAll('.kept')) { const b = a.querySelector('b'); b.hidden = !n; b.textContent = n; if (n) a.setAttribute('aria-label', `My plan, ${n} ${n === 1 ? 'car' : 'cars'}`); else a.removeAttribute('aria-label'); }
  }
  let note = null, timer = 0;
  function tell(words, act, link) {
    note ??= document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast', role: 'status' })); note.innerHTML = `<p>${esc(words)}</p>${link ? `<a href="${esc(document.querySelector('.kept')?.getAttribute('href') || 'plan/')}">See my plan</a>` : act ? `<button type="button">${esc(act[0])}</button>` : ''}`;
    if (act) note.querySelector('button').onclick = () => { act[1](); note.classList.remove('on'); }; note.getBoundingClientRect(); note.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => note.classList.remove('on'), 6000);
  }
  function toggle(id, name) {
    const l = load(), i = l.cars.findIndex(c => c.id === id);
    if (i >= 0) { const was = clean(l); l.cars.splice(i, 1); if (l.fav === id) l.fav = ''; save(l); tell(`${name} removed.`, ['Undo', () => { save(was); document.dispatchEvent(new Event('shortlist')); }]); }
    else if (l.cars.length >= MAX) return tell(`Your plan holds ${MAX} cars. Remove one to add another.`, null, true);
    else { l.cars.push({ id, w: '' }); const kept = save(l); tell(kept ? `${name} saved.` : `${name} saved until you close this page.`, null, true); }
    document.dispatchEvent(new Event('shortlist'));
  }
  // The page monthly/ saves a car as it stands there. The first car saved this way leads the plan, unless another one was chosen for it.
  function keep(id, name, v, x) {
    const l = load(), c = l.cars.find(c => c.id === id); if (!c && l.cars.length >= MAX) { tell(`Your plan holds ${MAX} cars. Remove one to add another.`, null, true); return false; }
    if (c) Object.assign(c, { v, x: { ...x } }); else l.cars.push({ id, w: '', v, x: { ...x } }); if (!l.fav) l.fav = id; const kept = save(l); tell(`${name} ${c ? 'updated' : 'saved'}${kept ? '' : ' until you close this page'}.`, null, true); document.dispatchEvent(new Event('shortlist')); return true;
  }
  // Saving makes the heart beat once, and the number at "My plan" with it.
  const beat = o => { if (o && !matchMedia('(prefers-reduced-motion:reduce)').matches) o.animate?.([{ transform: 'scale(.8)' }, { transform: 'scale(1.18)', offset: .5 }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.23,1,.32,1)' }); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-save]'); if (b) { e.preventDefault(); toggle(b.dataset.save, b.dataset.name); if (b.getAttribute('aria-pressed') === 'true') for (const o of [b.querySelector('svg'), ...document.querySelectorAll('.kept b')]) beat(o); }
  });
  addEventListener('storage', e => { if (e.key === KEY) { paint(); document.dispatchEvent(new Event('shortlist')); } }); addEventListener('pageshow', () => paint()); paint();
  return { button, HEART, MAX, NOTE, text, isId, load, save, paint, tell, toggle, keep };
})();
