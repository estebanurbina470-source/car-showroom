// "Will it fit my life?": what you tap goes into the car on show, and the list below says which of the others take it. The rules are in js/load.js, the drawing in js/trunk.js.
// The address keeps the load, so a link opens it again: #<car>/<thing>-<how many>,…/<people>/<child seats>. A thing with a size of its own is own:<length>x<width>x<height>.
{
  const $ = i => document.getElementById(i), D = JSON.parse($('data').textContent), { cars, G, sets } = D, BY = Object.fromEntries(cars.map(c => [c.id, c])), TH = Object.fromEntries(D.things.map(t => [t.id, t])), MOST = 14, ROOT = '../', view = $('view'), OWN = { id: 'own', name: 'Your own thing', one: 'thing you typed in', many: 'things you typed in', color: '#c9a377' };
  const st = {}, order = [...$('car').options].map(o => o.value), cheap = [...cars].sort((a, b) => a.price - b.price); let R = new Map(), job = 0, stage = null, tags = null, top = false, said = '', rows = null;
  const own = (l, w, h) => { const d = [l, w, h].map(v => Math.round(v * 10) / 10).sort((a, b) => b - a); return d.every(v => v >= 1 && v <= 240) ? { ...OWN, d } : null; };
  const parse = s => { const b = new Map(); for (const p of (s || '').split(',')) { const m = /^(own:([\d.]+)x([\d.]+)x([\d.]+)|[\w-]+?)-(\d)$/.exec(p); if (!m || !+m[5]) continue; const t = m[2] ? own(+m[2], +m[3], +m[4]) : TH[m[1]]; if (t) b.set(t.id, [t, +m[5]]); } return b; };
  const write = b => [...b.values()].map(([t, n]) => `${t.id === 'own' ? 'own:' + t.d.join('x') : t.id}-${n}`).join(','), pieces = b => [...b.values()].reduce((a, [t, n]) => a + n * (t.each || 1), 0);
  const set = o => { st.bag = parse(o.bag); st.who = Math.min(8, Math.max(1, o.who || 1)); st.kids = Math.min(3, st.who - 1, Math.max(0, o.kids || 0)); };

  function read() { const [car, bag, who, kids] = decodeURIComponent(location.hash.slice(1)).split('/'); if (!BY[car]) return false; st.car = car; if (bag != null) set({ bag, who: +who, kids: +kids }); return true; }
  const judge = c => Load.judge(c, [...st.bag.values()], st.who, st.kids, G);
  const key = () => `${write(st.bag)}/${st.who}/${st.kids}`;

  // The car on show answers at once, the others a few at a time so that nothing stops.
  function draw(fresh) {
    if (R.key !== key()) { R = new Map(); R.key = key(); } const c = BY[st.car], r = R.get(c.id) || judge(c); R.set(c.id, r); const w = Load.say(r);
    history.replaceState(null, '', `#${st.car}/${key()}`); $('car').value = c.id; const words = `<p class="l-head2">${Facts.whole(Load.esc(w.head))}</p><p class="l-more">${Facts.whole(Load.esc(w.why || w.more))}</p>${w.why ? '<button type="button" class="l-try" disabled>\u00a0</button>' : ''}`; if (words !== said || w.why) $('says').innerHTML = said = words;
    $('says').classList.toggle('no', r.state === 'no'); $('size').innerHTML = Facts.whole(Load.size(r)); $('seat').innerHTML = Load.anchors(c, st.kids); $('seat').hidden = !st.kids; const is = Load.boxIs(r), sum = $('box').querySelector('summary'); sum.children[0].textContent = is[0]; sum.children[1].textContent = is[1]; $('box').hidden = !is[1];
    for (const a of document.querySelectorAll('[data-more]')) a.href = `${ROOT}cars/${c.id}/`; for (const b of document.querySelectorAll('.l-top .save')) { b.dataset.save = c.id; b.dataset.name = c.name; } Shortlist.paint();
    view.setAttribute('aria-label', `${c.name} from behind. ${w.head} ${w.more}`); if (stage) stage.show(r, fresh); else view.innerHTML = Load.plan(r); $('turn').hidden = !stage;
    for (const li of $('things').children) { const n = st.bag.get(li.dataset.id)?.[1] || 0; li.classList.toggle('on', n > 0); li.querySelector('output').textContent = n; } $('who').textContent = st.who; $('kids').textContent = st.kids;
    const o = st.bag.get('own'); $('ownAsk').querySelector('span').textContent = o ? `${o[0].d.join(' × ')} in` : 'Type its size'; sets.forEach((s, i) => $('sets').querySelectorAll('button')[i].setAttribute('aria-pressed', write(parse(s.bag)) === write(st.bag) && s.who === st.who && s.kids === st.kids)); $('crewIs').textContent = Load.crew(st.who, st.kids); $('colors').innerHTML = Load.colors({ items: r.items, left: [] }); inside();
    for (const b of document.querySelectorAll('[data-who]')) b.disabled = st.who + +b.dataset.who < 1 || st.who + +b.dataset.who > 8; for (const b of document.querySelectorAll('[data-kids]')) b.disabled = st.kids + +b.dataset.kids < 0 || st.kids + +b.dataset.kids > Math.min(3, st.who - 1);
    others(++job);
  }
  // What is in the trunk, one row for each kind of thing. The rows stay while only a number changes, so that a finger or a key keeps its place.
  function inside() {
    const b = [...st.bag.values()], k = b.map(([t]) => t.id + t.d).join(), box = $('cart'); $('none').hidden = !!b.length; $('empty').hidden = !b.length;
    if (k !== rows) { rows = k; box.innerHTML = Load.cart(b, D.at); } else b.forEach(([, n], i) => { box.children[i].querySelector('output').textContent = n; });
  }
  // Where nobody can tell for the car on show, its answer names another one: the cheapest that takes the load by its measured trunk, or else by an estimate.
  function instead(done) {
    const b = $('says').querySelector('.l-try:disabled'), l = cheap.map(c => R.get(c.id)); if (!b) return; const r = l.slice(0, done ? l.length : l.findIndex(r => !r)).find(Load.sure) || done && l.find(Load.takes);
    if (r) { b.dataset.car = r.c.id; b.innerHTML = Facts.whole(Load.esc(Load.instead(r))); b.disabled = false; }
    else if (done) { b.previousElementSibling.textContent = Load.say(R.get(st.car)).more; b.remove(); }
  }
  function others(mine) {
    const left = cheap.filter(c => !R.has(c.id)), go = () => { if (mine !== job) return; const t = performance.now(); while (left.length && performance.now() - t < 9) { const c = left.shift(); R.set(c.id, judge(c)); } instead(!left.length); if (left.length) return setTimeout(go); const all = cars.map(c => R.get(c.id)); $('count').textContent = Load.count(all); $('order').textContent = Load.order(all); $('few').innerHTML = Load.few(all, st.car, ROOT); $('lists').innerHTML = Load.lists(all, st.car); fold(); }; go();
  }
  // On a phone each group shows its first six
  const fold = () => { for (const u of $('lists').querySelectorAll('.l-cards')) { const n = u.children.length; if (n > 7) { u.classList.add('few'); u.insertAdjacentHTML('afterend', `<button type="button" class="btn l-rest">Show all ${n}</button>`); } } };

  function add(id, by) {
    const had = st.bag.get(id), t = had?.[0] || TH[id]; if (!t) return; const n = (had?.[1] || 0) + by; if (n < 0 || n > Load.MOST) return;
    if (by > 0 && pieces(st.bag) + (t.each || 1) > MOST) return tell(`We load up to ${MOST} things at once. Take something out first.`); n ? st.bag.set(id, [t, n]) : st.bag.delete(id); draw();
  }
  const tell = t => { $('says').innerHTML = `<p class="l-head2">That’s a full load.</p><p class="l-more">${t}</p>`; said = ''; };

  // A row more or less above must not move the picture someone is tapping
  const still = (e, act) => { const y = e.getBoundingClientRect().top; act(); const d = e.getBoundingClientRect().top - y; if (d) scrollBy({ top: d, behavior: 'instant' }); };
  $('cart').addEventListener('click', e => { const b = e.target.closest('button'), id = b?.closest('li').dataset.id; if (!b) return; add(id, +b.dataset.by); if (!st.bag.has(id)) $('adds').firstElementChild.focus({ preventScroll: true }); });
  $('empty').addEventListener('click', () => { set({ bag: '', who: st.who, kids: st.kids }); $('adds').open = true; draw(); $('adds').firstElementChild.focus({ preventScroll: true }); });
  $('things').addEventListener('click', e => { const b = e.target.closest('button'), li = e.target.closest('li'); if (!b) return; const id = li.dataset.id; if (b.dataset.by) { still(li, () => add(id, +b.dataset.by)); if (!st.bag.has(id)) li.querySelector('.l-add').focus({ preventScroll: true }); } else if (id === 'own') { const f = $('ownForm'); f.hidden = !f.hidden; b.setAttribute('aria-expanded', !f.hidden); if (!f.hidden) f.elements.l.focus(); } else still(li, () => add(id, 1)); });
  $('ownForm').addEventListener('submit', e => { e.preventDefault(); const f = e.target.elements, t = own(...['l', 'w', 'h'].map(k => +f[k].value / +f.u.value)); if (!t) return; if (!st.bag.has('own') && pieces(st.bag) >= MOST) return tell(`We load up to ${MOST} things at once. Take something out first.`); st.bag.set('own', [t, 1]); e.target.hidden = true; $('ownAsk').setAttribute('aria-expanded', 'false'); $('ownAsk').focus({ preventScroll: true }); draw(); });
  document.querySelector('.l-who').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.who) { st.who += +b.dataset.who; st.kids = Math.min(st.kids, st.who - 1); } else st.kids += +b.dataset.kids; draw(); });
  $('sets').addEventListener('click', e => { const s = e.target.closest('button')?.dataset.set; if (s == null) return; set(sets[s]); draw(); });
  const go = id => { st.car = id; draw(true); for (const b of $('all').querySelectorAll('[data-car]')) b.dataset.car === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); };
  $('car').addEventListener('change', e => go(e.target.value));
  $('says').addEventListener('click', e => { const c = e.target.closest('[data-car]'); if (!c) return; if (!e.detail) $('car').focus({ preventScroll: true }); go(c.dataset.car); });
  for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => go(order[(order.indexOf(st.car) + +b.dataset.go + order.length) % order.length]));
  $('all').addEventListener('click', e => { const c = e.target.closest('[data-car]'), m = e.target.closest('.l-rest'); if (m) { m.previousElementSibling.classList.remove('few'); m.remove(); } if (c) { go(c.dataset.car); $('top').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } });
  addEventListener('hashchange', () => { if (read()) draw(true); });

  // The 3D car takes the place of the drawing once everything it needs is here. Where the browser can't show it, the drawing stays.
  // On a phone held upright the car's name stands over the picture, so the car keeps clear of it.
  function open() {
    // The pictures of the single things wait for the car, unless someone gets to them first.
    const rest = () => document.body.classList.add('l-all'); new IntersectionObserver((e, me) => { if (e[0].isIntersecting) { me.disconnect(); rest(); } }, { rootMargin: '0px 0px 160px' }).observe($('cart')); setTimeout(rest, 5000);
    if (typeof Trunk === 'undefined' || typeof THREE === 'undefined') return rest(); const says = document.querySelector('.l-says'), s = Trunk.open(view, { url: `${ROOT}pictures/things.json`, room: () => { const b = view.getBoundingClientRect(), car = says.firstElementChild.getBoundingClientRect(), on = car.top - b.top < 60; return { top: innerWidth > 959 ? 78 : on ? car.bottom - b.top - 14 : 4, bottom: Math.max(0, b.bottom - (on ? $('says') : says).getBoundingClientRect().top) + 8 }; } }); if (!s) return rest();
    s.ready.then(() => {
      view.querySelector('svg')?.remove(); stage = s; view.classList.add('on'); rest(); tags = ['L', 'W', 'H'].map(k => { const e = document.createElement('span'); e.className = 'l-tag'; e.setAttribute('aria-hidden', 'true'); view.append(e); return e; });
      s.drawn = (cam, r) => { const { m, box } = r, a = r.est ? 'about ' : '', y = m.y + box.H * .0254, z = m.W / 2, t = [[box.L + (box.back || 0), [m.s - m.back / 2 + m.L / 2, y, z]], [box.W, [m.e, y, 0]], [box.H, [m.e, m.y + (y - m.y) / 2, -z]]]; t.forEach(([n, p], i) => { const q = s.point(...p), e = tags[i]; e.textContent = `${a}${+n.toFixed(1)} in`; e.hidden = view.clientHeight < 420 || top && i === 2 || r.full; e.style.translate = `${((q.x + 1) / 2 * view.clientWidth).toFixed(1)}px ${((1 - q.y) / 2 * view.clientHeight).toFixed(1)}px`; }); };
      s.el.addEventListener('webglcontextlost', () => { stage = null; view.classList.remove('on'); tags.forEach(e => e.remove()); draw(); }); new ResizeObserver(() => s.size()).observe(view); draw(true);
    }).catch(() => {});
    let from = null; view.addEventListener('pointerdown', e => { if (e.button) return; from = { x: e.clientX, y: e.clientY, a: s.view.a, p: s.view.p }; view.setPointerCapture(e.pointerId); });
    view.addEventListener('pointermove', e => { if (!from) return; s.turn(from.a + (e.clientX - from.x) * -.006, e.pointerType === 'mouse' ? from.p + (e.clientY - from.y) * .005 : from.p, true); face(false); }); for (const k of ['pointerup', 'pointercancel']) view.addEventListener(k, () => { from = null; });
    const face = on => { top = on; $('turn').innerHTML = on ? '<i>From </i>behind' : '<i>From </i>above'; }; $('turn').addEventListener('click', () => { face(!top); top ? s.turn(.0001, 1.5) : s.turn(.62, .5); });
  }
  set(D.now); st.car = D.now.car; read(); draw(true); document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', open) : open();
}
