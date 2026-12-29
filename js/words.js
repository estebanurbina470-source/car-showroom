// The dictionary of "How cars work" (learn/): one picture, one answer, and every word in reach. tools/learn-page.mjs writes the words as a plain list, which stays as it is where scripts are off.
// What a word shows on its car comes from learn/words.json, js/works.js draws it.
const Words = (() => {
  const box = document.getElementById('words'), plain = box?.querySelector('.dw-plain'); if (!plain) return { show: () => false };
  const make = (cls, html = '', tag = 'div') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html }), field = box.querySelector('input'), none = box.querySelector('#none');
  const sets = [...plain.querySelectorAll('.dw-set')], ones = {}, order = [];
  const list = make('dw-list'), say = make('dw-say'), tabs = make('tabs dw-tabs'), see = make('dw-see', '<canvas></canvas><canvas></canvas><div class="dw-names" aria-hidden="true"></div><p class="dw-car"></p>');
  sets.forEach((s, g) => {
    const name = s.querySelector('h3').textContent, l = make('dw-group', `<h3>${name}</h3><ul></ul>`); tabs.append(Object.assign(make('', name, 'button'), { type: 'button' })); tabs.lastChild.dataset.set = g;
    for (const d of s.querySelectorAll('details')) {
      const one = d.querySelector('.dw-one'), id = one.dataset.w, b = Object.assign(make('', d.querySelector('summary').innerHTML, 'button'), { type: 'button' }), li = document.createElement('li'); b.dataset.w = id; b.dataset.set = g; b.setAttribute('aria-pressed', false); li.append(b); l.lastChild.append(li);
      one.prepend(make('', one.dataset.name, 'h3')); one.id = `say-${id}`; ones[id] = one; order.push(b); say.append(one); d.removeAttribute('id');
    }
    list.append(l);
  });
  tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'What the words are about'); list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'All words'); say.setAttribute('aria-live', 'polite');
  plain.replaceWith(tabs, see, list, say); box.classList.add('on');

  const [one, two] = see.querySelectorAll('canvas'), names = see.querySelector('.dw-names'), car = see.querySelector('.dw-car'), row = () => getComputedStyle(tabs).display !== 'none', calm = matchMedia('(prefers-reduced-motion:reduce)').matches, pics = {};
  const pic = id => pics[id] ||= new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { delete pics[id]; no(); }; im.src = `../pictures/works/${id}.webp`; });
  let words, on = '', turn = 0, front = one, room = {};

  // The piece of the picture's plane that the stage shows. A car keeps its size from word to word: it leaves room for the names of all of them.
  const view = (x, W, H) => {
    const [l, r, t, b] = x.v ? x.e : room[x.k || x.c], small = innerWidth < 1000, up = small ? 24 : 30, low = x.t.some(n => n[3] > n[2]) || !x.v ? (small ? 22 : 30) : 6, k = Math.min(W * (small ? .97 : .94) / (r - l), (H - up - low) / (b - t));
    return [(l + r) / 2 - W / k / 2, b - (H - low) / k, W / k, H / k];
  };
  async function draw(id, still) {
    const my = ++turn, x = words?.[id]; if (!x) return; let im; try { im = await pic(x.k || x.c); } catch { return; } if (my !== turn) return;
    const { width: W, height: H } = see.getBoundingClientRect(); if (!W || !H) return; const p = view(x, W, H), ratio = Math.min(devicePixelRatio || 1, 2.5), k = W * ratio / p[2], cv = still ? front : front === one ? two : one;
    cv.width = Math.round(W * ratio); cv.height = Math.round(H * ratio); const ink = cv.getContext('2d'); ink.setTransform(k, 0, 0, k, -p[0] * k, -p[1] * k); Works.lit(ink, im, x);
    if (cv !== front) { front.classList.remove('on'); front = cv; } cv.classList.add('on');
    names.innerHTML = Works.tags(x, p); car.textContent = ones[id].dataset.car; const { left, right } = see.getBoundingClientRect(); Works.within(names, Math.max(0, left), Math.min(innerWidth, right)); if (!still) { names.classList.remove('on'); names.offsetWidth; } names.classList.add('on');
  }
  const press = b => { for (const o of order) o.setAttribute('aria-pressed', o === b); for (const t of tabs.children) t.setAttribute('aria-pressed', t.dataset.set === b.dataset.set); };
  // On a phone the words stand in one row: the pressed one goes to its middle, and so does the name of its group.
  const middle = (l, b, moving) => { const a = l.getBoundingClientRect(), c = b.getBoundingClientRect(); l.scrollBy({ left: c.left + c.width / 2 - a.left - a.width / 2, behavior: moving && !calm ? 'smooth' : 'instant' }); };
  function show(id, moving) {
    const b = order.find(o => o.dataset.w === id); if (!b) return false; if (on) ones[on].classList.remove('on'); on = id; ones[id].classList.add('on'); press(b);
    if (row()) { middle(list, b, moving); middle(tabs, tabs.children[b.dataset.set], moving); } draw(id); return true;
  }
  // The answer to a tap is on the same screen, and the way back leads to the same word.
  const pick = id => { if (!show(id, true)) return; try { history.replaceState(null, '', `#word-${id}`); } catch {} const at = e => e.getBoundingClientRect(), low = Math.max(at(list).bottom, row() ? at(ones[id]).bottom : 0), tall = low - at(tabs).top + 26 > innerHeight - at(document.querySelector('header')).bottom; Works.bring(row() ? tall ? at(see).top + 10 : at(tabs).top : at(see).top, low, true); };
  const next = by => { const l = order.filter(b => !b.parentNode.classList.contains('off')), i = l.findIndex(b => b.dataset.w === on); pick(l[(i + by + l.length) % l.length].dataset.w); };

  list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.w); });
  tabs.addEventListener('click', e => { const t = e.target.closest('button'); if (t) { clear(); pick(order.find(b => b.dataset.set === t.dataset.set).dataset.w); } });
  let from = null; see.addEventListener('pointerdown', e => { from = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; }); see.addEventListener('pointercancel', () => { from = null; });
  see.addEventListener('pointerup', e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; from = null; if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) next(x < 0 ? 1 : -1); });

  // Type a few letters: the word that fits best is shown at once. The others that fit stay, the rest dims (on a phone it leaves the row). People write a word in many ways ("tow limit", "acc"), learn/words.json knows them.
  const fits = (b, q) => {
    const n = b.textContent.toLowerCase(), all = ones[b.dataset.w].dataset.name.toLowerCase(), r = words?.[b.dataset.w].r || '';
    if (n === q || all === q) return 6; if (r && new RegExp(`^(?:${r})$`, 'i').test(q)) return 5; if (n.startsWith(q) || all.startsWith(q)) return 4; if (all.split(/[\s,-]+/).some(w => w.startsWith(q))) return 2; if (q.length > 2 && r.includes(q)) return 1; return q.length > 3 && ones[b.dataset.w].textContent.toLowerCase().includes(q) ? .5 : 0;
  };
  function find() {
    const q = field.value.trim().toLowerCase().replace(/^what(?: does|’s|'s| is)(?: an?| the)? |(?: mean)?\?*$/g, ''), l = order.map(b => [b, q ? fits(b, q) : 1]), best = l.reduce((a, b) => b[1] > a[1] ? b : a);
    for (const [b, n] of l) b.parentNode.classList.toggle('off', !n && !!best[1]); box.classList.toggle('few', !!q && !!best[1]); none.hidden = !!best[1]; if (q && best[1] && best[0].dataset.w !== on) show(best[0].dataset.w); else if (row() && on) middle(list, order.find(b => b.dataset.w === on));
  }
  const clear = () => { if (field.value) { field.value = ''; find(); } };
  field.addEventListener('input', find); field.addEventListener('keydown', e => { if (e.key === 'Enter') { field.blur(); if (on && !none.hidden) return; pick(on); } });

  // The pictures come when someone is near. Without them the words still have their answers.
  const start = async () => { try { const l = await (await fetch('words.json')).json(); words = Object.fromEntries(l.map(x => [x.i, x])); for (const id of Object.keys(ones)) { const x = words[id]; if (x.v) continue; const o = room[x.k || x.c] ||= [1e4, -1e4, 1e4, -1e4], [l, r, t, b] = x.e; Object.assign(o, [Math.min(o[0], l), Math.max(o[1], r), Math.min(o[2], t, ...x.t.map(n => n[3])), Math.max(o[3], b)]); } draw(on); } catch { box.classList.add('bare'); } };
  new IntersectionObserver((l, o) => { if (l.some(e => e.isIntersecting)) { o.disconnect(); start(); } }, { rootMargin: '900px' }).observe(box);
  let last = ''; new ResizeObserver(() => { const now = `${see.clientWidth} ${see.clientHeight}`; if (now === last) return; last = now; if (on) { draw(on, true); if (row()) middle(list, order.find(b => b.dataset.w === on)); } }).observe(see);
  show(order[0].dataset.w);
  return { show, pick };
})();
