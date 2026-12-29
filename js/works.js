// A car of glass whose parts light up: "How the CR-V works" on a car's page (tools/works.mjs), the X-ray view in the showroom (js/face.js) and "Look inside both" for two cars (js/compare.js).
// A name, its line, the part that glows and the answer are always chosen together.
const Works = (() => {
  // At first everything that brings power to the wheels glows, and dots run along its way.
  const POWER = ['engine', 'gearbox', 'motors', 'battery', 'motor', 'wheels', 'tank'];

  // The road with its four stops (tools/road.mjs). It plays one moment after the other, each long enough to read what it says, until someone taps anything else. go: hears the moment.
  const LAST = [6500, 6500, 7000];
  function road(line, go) {
    const stops = [...line.querySelectorAll('.i-stops button')], ids = stops.map(b => b.dataset.i || b.dataset.go), play = line.querySelector('.i-play'); let timer = 0;
    const halt = () => { clearTimeout(timer); timer = 0; line.classList.remove('i-play-on'); play.setAttribute('aria-pressed', false); line.dispatchEvent(new Event('halt')); };
    const next = i => { const wait = LAST[i]; timer = wait ? setTimeout(() => next(i + 1), wait) : 1; play.setAttribute('aria-pressed', true); go(ids[i]); if (!wait) return halt(); line.style.setProperty('--time', `${wait}ms`); line.classList.add('i-play-on'); line.offsetWidth; line.style.setProperty('--at', i + 1); };
    // The line is filled up to the moment that was chosen.
    const show = id => { const i = ids.indexOf(id); stops.forEach((b, n) => b.setAttribute('aria-pressed', n === i)); line.style.setProperty('--at', Math.max(i, 0)); line.classList.toggle('i-any', i >= 0); };
    return { ids, halt, show, play() { if (timer) halt(); else next(0); }, get plays() { return !!timer; } };
  }

  // boxes: where the pieces stand. The first one holds the picture; the names and the answers may stand somewhere else. told: hears which part is chosen.
  function open(boxes, told) {
    const see = boxes[0].querySelector('.i-see'), pic = see.querySelector('.i-pic'), img = pic.querySelector('img'), every = s => boxes.flatMap(b => [...b.querySelectorAll(s)]), tabs = every('button[data-i][aria-pressed]'), names = tabs.filter(b => b.dataset.lit), stops = tabs.filter(b => 'go' in b.dataset), line = every('.i-route')[0], way = line && road(line, id => pick(id)), W = +img.getAttribute('width'), H = see.querySelector('svg').viewBox.baseVal.height;
    const parts = names.map(b => { const o = see.querySelector(`circle[data-i=${b.dataset.i}]`); return { id: b.dataset.i, cut: b.dataset.lit.split(' ').map(Number), at: ['cx', 'cy'].map(k => +o.getAttribute(k)) }; }); let on = 'all', from = null, ready = false, drive;
    // Every lit part stands in the same picture, below the dark car. Each gets its own small canvas over its place on the car.
    const light = () => { const k = img.naturalWidth / W; if (!k) return; for (const p of parts) { const { id, cut: [x, y, w, h, X, Y] } = p, c = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) }); c.dataset.i = id; c.style.cssText = `left:${x / W * 100}%;top:${y / H * 100}%;width:${w / W * 100}%`; p.ink = c.getContext('2d', { willReadFrequently: true }); p.ink.drawImage(img, X * k, Y * k, w * k, h * k, 0, 0, c.width, c.height); pic.append(c); } ready = true; pic.offsetWidth; /* so that they light up instead of being lit */ paint(); };
    const paint = () => {
      const go = stops.find(b => b.dataset.i === on), { glow = '', dim = '', run = '', back = '', pace } = go?.dataset || {}, has = (l, i) => l.split(' ').includes(i);
      for (const b of boxes) { b.classList.toggle('one', on !== 'all' && !go); b.classList.toggle('i-go', !!go); }
      for (const el of every('[data-i]')) { const i = el.dataset.i, lit = el.tagName === 'CANVAS'; el.classList.toggle('on', i === on || (lit && (on === 'all' ? POWER.includes(i) : has(glow, i) || has(dim, i)))); el.classList.toggle('i-dim', lit && has(dim, i)); el.classList.toggle('i-busy', has(glow, i) || has(dim, i)); }
      for (const b of tabs) b.setAttribute('aria-pressed', b.dataset.i === on);
      // While it drives, the dots run only where the power really goes, and backward when the car brakes.
      for (const p of see.querySelectorAll('.i-flow path')) { const w = p.dataset.w, is = l => has(l, w) || has(l, `${w}.${p.classList.contains('fuel') ? 'fuel' : 'volt'}`); p.classList.toggle('i-on', is(run) || is(back)); p.classList.toggle('i-back', is(back)); } if (go) see.style.setProperty('--pace', `${pace}s`); else see.style.removeProperty('--pace');
      way?.show(on); if (go && ready && typeof Drive === 'function') (drive ||= Drive(see)).to(on, { hot: go.dataset.hot, play: way.plays }); else drive?.off();
    };
    const halt = () => way?.halt();
    const pick = id => { on = id; paint(); told?.(id); }, hint = id => { for (const el of see.querySelectorAll('canvas,button,.i-lines [data-i]')) el.classList.toggle('hint', el.dataset.i === id && id !== on); };
    // Where on the car someone points: the part that shines brightest there. Where two lie over each other, the one whose own point is nearer.
    const under = e => { const r = pic.getBoundingClientRect(), k = img.naturalWidth / W, x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.width * W, reach = 14; let best, most = 0; for (const { id, cut: [a, b, w, h], at, ink } of parts) { if (!ink || x < a || y < b || x > a + w || y > b + h) continue; const d = ink.getImageData((x - a - reach) * k, (y - b - reach) * k, reach * 2 * k, reach * 2 * k).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2]; const v = sum / d.length * 4, near = v / (1 + Math.hypot(x - at[0], y - at[1]) / 300); if (v > 60 && near > most) [best, most] = [id, near]; } return best; };

    for (const b of boxes) b.classList.add('live'); paint(); if (img.complete && img.naturalWidth) light(); else img.addEventListener('load', light, { once: true });
    see.addEventListener('pointerdown', e => { from = e.clientX; });
    // A box that stays while another car takes its place in it no longer listens for this one.
    const tap = e => {
      if (!see.isConnected) { e.currentTarget.removeEventListener('click', tap); return; }
      if (e.target.closest('.i-play')) { way.play(); return; }
      const n = e.target.closest('button[data-i]'), id = n ? n.dataset.i : e.target.closest('.i-see') && Math.abs(e.clientX - (from ?? e.clientX)) < 12 && under(e); if (!id) return; // a swipe over the car chooses nothing
      halt(); hint(); const back = n && !tabs.includes(n) && tabs.find(o => o.dataset.i === on); pick(id === on && id !== 'all' && n ? 'all' : id); if (back) back.focus({ preventScroll: true });
    }; for (const b of boxes) b.addEventListener('click', tap);
    see.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const id = e.target.closest('button')?.dataset.i || under(e); see.classList.toggle('i-over', !!id); hint(id); }); see.addEventListener('pointerleave', () => hint());
    for (const b of names) if (!see.contains(b)) { b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hint(b.dataset.i); }); b.addEventListener('pointerleave', () => hint()); }
    // The dots run only while the car is on the screen.
    if ('IntersectionObserver' in window) { const o = new IntersectionObserver(l => { const near = l.at(-1).isIntersecting; if (!see.isConnected) { o.disconnect(); return; } boxes[0].classList.toggle('run', near); if (!near) halt(); }); o.observe(see); } else boxes[0].classList.add('run');
    return { pick: id => { halt(); pick(id); }, play: () => way.play(), halt, hint, names, stops, get on() { return on; }, get drive() { return drive; } };
  }

  // The photograph of a cabin (tools/cabin.mjs). The same idea, but here the rest goes dark and a ring stands around the part. boxes and told as above.
  function sit(boxes, told) {
    const see = boxes[0].querySelector('.q-see'), svg = see.querySelector('svg'), every = s => boxes.flatMap(b => [...b.querySelectorAll(s)]), names = every('button[data-i][aria-pressed]'), rings = [...svg.querySelectorAll('g')], dots = [...svg.querySelectorAll('circle')].map(o => ({ id: o.dataset.i, x: +o.getAttribute('cx'), y: +o.getAttribute('cy') })), { width: W, height: H } = svg.viewBox.baseVal; let on = 'all', from = null;
    const paint = () => { for (const b of boxes) b.classList.toggle('one', on !== 'all'); for (const el of every('[data-i]')) el.classList.toggle('on', el.dataset.i === on); for (const b of names) b.setAttribute('aria-pressed', b.dataset.i === on); };
    const pick = id => { on = dots.some(o => o.id === id) ? id : 'all'; paint(); told?.(on); }, hint = id => { for (const el of every('[data-i]')) el.classList.toggle('hint', el.dataset.i === id && id !== on); };
    // The part under the finger is the smallest one around it, or else the one whose dot is close by.
    const under = (e, reach) => { const r = svg.getBoundingClientRect(), p = svg.createSVGPoint(); p.x = (e.clientX - r.left) / r.width * W; p.y = (e.clientY - r.top) / r.height * H; const in$ = rings.find(g => g.lastElementChild.isPointInFill(p)); if (in$) return in$.dataset.i; const far = o => Math.hypot(o.x - p.x, o.y - p.y) * r.width / W, [near] = [...dots].sort((a, b) => far(a) - far(b)); return far(near) < reach ? near.id : ''; };

    for (const b of boxes) b.classList.add('live'); paint(); see.addEventListener('pointerdown', e => { from = e.clientX; });
    const tap = e => {
      if (!see.isConnected) { e.currentTarget.removeEventListener('click', tap); return; }
      const n = e.target.closest('button[data-i]'); if (!n && (!e.target.closest('.q-see') || Math.abs(e.clientX - (from ?? e.clientX)) > 12)) return; const id = n ? n.dataset.i : under(e, 40); hint(); pick(id === on ? 'all' : id);
    }; for (const b of boxes) b.addEventListener('click', tap);
    see.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const id = under(e, 18); see.classList.toggle('i-over', !!id); hint(id); }); see.addEventListener('pointerleave', () => hint());
    for (const b of names) { b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hint(b.dataset.i); }); b.addEventListener('pointerleave', () => hint()); }
    return { pick, hint, names, get on() { return on; } };
  }

  // Where the words stand below the car, the answer to a tap can lie under the edge of the screen. Then the page moves up: just as far as it takes, and never so far that `top`, the first thing to tap, leaves it. back: where `top` has left it already, the page comes back to it. Where all of it is in view, nothing moves. The bar at the bottom of a phone goes away when it would cover the answer, and this move doesn't bring it back (js/look.js).
  const bring = (top, bottom, back) => {
    const dock = document.querySelector('.dock'), left = top - document.querySelector('.jump,.e-bar,.site-head').offsetHeight - 8, under = bottom + 18 - innerHeight, by = back && left < -6 ? left : Math.max(0, Math.min(left, under));
    if (dock?.offsetHeight) { dock.led = performance.now() + 1200; if (under - by > -dock.offsetHeight) dock.classList.add('off'); }
    if (Math.abs(by) > 6) scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
  };

  // A photograph that is larger than its frame moves, so that the chosen part comes to the middle of the space that is free in it: [left, top, right, bottom], in pixels of the frame. It always fills that space.
  const glide = (see, id, [l, t, r, b]) => {
    const o = see.querySelector(`circle[data-i=${id}]`), { width: W, height: H } = see.querySelector('svg').viewBox.baseVal, [x, y, w, h] = ['Left', 'Top', 'Width', 'Height'].map(k => see[`offset${k}`]), by = (want, low, high) => Math.round(Math.max(Math.min(low, 0), Math.min(Math.max(high, 0), want)));
    see.style.translate = o ? `${by((l + r) / 2 - x - o.getAttribute('cx') / W * w, r - x - w, l - x)}px ${by((t + b) / 2 - y - o.getAttribute('cy') / H * h, b - y - h, t - y)}px` : '';
  };

  // The same car for another page. It comes from the car's own page, so it is drawn and explained only once. id: a car, or `<car>-hybrid`. root: the way from here to the front page.
  const kept = {}, home = (id, root = '') => `${root}cars/${id.replace(/-hybrid$/, '')}/`, at$ = (id, root, part) => `${home(id, root)}#works${/-hybrid$/.test(id) ? '/hybrid' : ''}${part && part !== 'all' ? `/${part}` : ''}`;
  async function piece(id, root, find) {
    const page = home(id, root), is = (await (kept[page] ||= fetch(page).then(r => { if (!r.ok) throw new Error(`${page} ${r.status}`); return r.text(); }).then(t => new DOMParser().parseFromString(t, 'text/html')).catch(e => { delete kept[page]; throw e; }))).querySelector(find); if (!is) return null;
    const it = document.importNode(is, true), here = u => u.replace(/^(\.\.\/)+/, root); for (const a of it.querySelectorAll('a')) { const h = a.getAttribute('href'); a.setAttribute('href', h[0] === '#' ? page + h : here(h)); }
    const img = it.querySelector('img[src]'); if (img) { img.loading = 'eager'; img.setAttribute('src', here(img.getAttribute('src'))); } return it;
  }
  // The first sentence stands alone, so that a small screen can leave the rest out and lead to it.
  const brief = (o, to) => { const p = o.querySelector(':scope>p'), t = p.textContent, end = t.search(/[.?!] /) + 1 || t.length, rest = Object.assign(document.createElement('span'), { className: 'i-rest', textContent: t.slice(end) }), more = Object.assign(document.createElement('a'), { className: 'i-on', textContent: 'More about it' }); more.href = to; p.replaceChildren(t.slice(0, end), rest, ' ', more); };
  async function part(id, root = '') {
    const it = await piece(id, root, `.i-works[data-id="${id}"]`);
    const all = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Power' }); all.dataset.i = 'all'; all.setAttribute('aria-pressed', true);
    for (const o of it.querySelectorAll('.i-say>*')) { brief(o, at$(id, root, o.dataset.i)); o.querySelector('button')?.remove(); if (o.querySelector('.acts:empty')) o.querySelector('.acts').remove(); }
    return { see: it.querySelector('.i-see'), route: it.querySelector('.i-route'), names: [all, ...it.querySelectorAll('.i-see button')], say: it.querySelector('.i-say'), none: it.querySelector('template').content.children };
  }

  // The cabin of a car for another page, or nothing where we have no photograph of it. The answers look like those of the glass car there.
  async function cabin(id, root = '') {
    const it = await piece(id, root, '.q-in'); if (!it) return null; for (const o of it.querySelectorAll('.q-one')) { o.classList.add('i-one'); brief(o, `${home(id, root)}#cabin/${o.dataset.i}`); }
    return { see: it.querySelector('.q-see'), names: [...it.querySelectorAll('.q-names button')], say: it.querySelector('.q-say'), by: it.querySelector('.q-by'), has: JSON.parse(it.dataset.has || '[]') };
  }

  // On a page of its own: a car's, or "How cars work". An address such as #works/engine opens with that part lit, and #works/hybrid/battery with the hybrid.
  // Where gas, hybrid and electric stand in one place, the switch goes from one to the other, and the part that was chosen stays chosen where the next one has it too.
  const all = document.getElementById('works');
  if (all?.matches('.i-works,.i-kinds')) {
    const more = all.matches('.i-kinds'), cars = more ? [...all.children] : [all], kinds = cars.map(s => s.dataset.kind), each = cars.map(s => open([s])), same = { gearbox: ['motors', 'motor'], motors: ['gearbox', 'motor'], motor: ['motors', 'gearbox'] }, near = () => all.classList.add('i-near'); let at = 0;
    const has = (i, id) => each[i].names.concat(each[i].stops).some(b => b.dataset.i === id), show = (i, id = each[at].on) => { at = i; if (i) near(); cars.forEach((s, n) => { s.inert = n !== i; s.classList.toggle('i-at', n === i); s.classList.toggle('i-under', n < i); }); each[i].pick([id, ...(same[id] || [])].find(id => has(i, id)) || 'all'); each.forEach((o, n) => { if (n !== i && o.stops.some(b => b.dataset.i === o.on)) { o.halt(); setTimeout(() => { if (n !== at) o.pick('all'); }, 450); } }); };
    if (more) {
      all.classList.add('live'); show(0); all.addEventListener('pointerover', e => { if (e.target.closest('[data-kind]:not(section)')) near(); });
      all.addEventListener('click', e => { const b = e.target.closest('.tabs [data-kind]'), i = b ? kinds.indexOf(b.dataset.kind) : at; if (i !== at) { show(i); cars[i].querySelector(`.tabs [data-kind=${kinds[i]}]`).focus({ preventScroll: true }); } });
      if ('IntersectionObserver' in window) { let wait; new IntersectionObserver((l, o) => { clearTimeout(wait); if (l.at(-1).isIntersecting) wait = setTimeout(() => { o.disconnect(); near(); }, 1200); }).observe(cars[0].querySelector('.i-see')); } else near();
    }
    all.addEventListener('click', e => {
      if (!e.target.closest('button,.i-see')) return; const s = cars[at], edge = o => o.getBoundingClientRect(), see = s.querySelector('.i-see'), say = edge(s.querySelector('.i-one.on')), switched = e.target.closest('.tabs'), { top, bottom, height } = edge(see);
      const road = e.target.closest('.i-route'); if (say.top > bottom - 40 || (road && top < 0)) bring(switched ? edge(switched).top : road ? top + height * see.style.getPropertyValue('--y0') - 24 : Math.min(...each[at].names.map(b => edge(b).top)), say.bottom, road);
    });
    const go = () => { const [name, ...rest] = location.hash.slice(1).split('/'), kind = more ? kinds.indexOf(rest[0]) : -1, id = rest[kind < 0 ? 0 : 1]; if (name !== 'works' || !rest.length) return; show(Math.max(kind, 0), id || 'all'); landOn(all); }; go(); addEventListener('hashchange', go);
  }
  // Where the names stand in one row that is wider than the screen, the chosen one comes to its middle.
  const middle = (row, b) => { const r = b.getBoundingClientRect(), o = row.getBoundingClientRect(); row.scrollBy({ left: r.left + r.width / 2 - o.left - o.width / 2, behavior: 'smooth' }); };
  const room = document.getElementById('cabin');
  if (room?.matches('.q-in')) {
    const [see, row] = ['.q-see', '.q-names'].map(s => room.querySelector(s)), edge = o => o.getBoundingClientRect(), it = sit([room], id => { const b = row.querySelector(`[data-i=${id}]`); if (b && row.scrollWidth > row.clientWidth) middle(row, b); });
    room.addEventListener('click', e => { if (!e.target.closest('button,.q-see')) return; const say = edge(room.querySelector('.q-one.on')); if (say.top > edge(see).bottom) bring(edge(see).top, say.bottom); });
    const go = () => { const [name, id] = location.hash.slice(1).split('/'); if (name !== 'cabin' || !id) return; it.pick(id); landOn(room); }; go(); addEventListener('hashchange', go);
  }
  // A glass car for one word: the car, its parts that glow (g), what lies on the road (u, hidden where the car's outline l is), and what is drawn on it (d), all from learn/words.json. tools/shows.mjs says what the drawings are made of.
  // ink: a canvas whose unit is one point of the picture. a: how strongly everything but the car glows. bare: without the car itself.
  const lit = (ink, im, x, a = 1, bare) => {
    const way = (c, l, X = 0) => { c.beginPath(); for (let i = 0; i < l.length; i += 2) c[i ? 'lineTo' : 'moveTo'](l[i] + X, l[i + 1]); }, rgba = (c, k) => c + Math.round(Math.max(0, Math.min(1, k)) * 255).toString(16).padStart(2, '0'), car = (c = ink) => c.drawImage(im, 0, 0, 1680, 1000, 0, 0, 1680, 1000);
    // A part of the car, brighter and with a soft edge. Safari can't blur a canvas, so the edge is the shadow of a shape that stands outside.
    const soft = l => { const o = Object.assign(document.createElement('canvas'), { width: 1680, height: 1000 }), c = o.getContext('2d'); c.shadowColor = '#fff'; c.shadowBlur = 70; c.shadowOffsetX = 4000; way(c, l, -4000); c.fill(); c.shadowColor = 'transparent'; c.globalCompositeOperation = 'source-in'; car(c); return o; };
    const draw = {
      line: (color, width, l, dash) => { way(ink, l); ink.strokeStyle = color; ink.lineWidth = width; ink.setLineDash(dash || []); ink.stroke(); },
      area: (color, k, l, run, end) => { way(ink, l); let f = rgba(color, k); if (run) { f = ink.createLinearGradient(...run); f.addColorStop(0, rgba(color, k)); f.addColorStop(1, rgba(color, end)); } ink.fillStyle = f; ink.fill(); },
      ink: (color, k, l) => { ink.globalCompositeOperation = 'source-over'; draw.area(color, k, l); },
      glow: (color, k, X, Y, r) => { const f = ink.createRadialGradient(X, Y, 0, X, Y, r); f.addColorStop(0, rgba(color, k)); f.addColorStop(.35, rgba(color, k * .4)); f.addColorStop(1, rgba(color, 0)); ink.fillStyle = f; ink.fillRect(X - r, Y - r, r * 2, r * 2); },
      spot: (k, l) => { const o = x.soft ||= soft(l); for (; k > 0; k--) { ink.globalAlpha = a * Math.min(1, k); ink.drawImage(o, 0, 0); } },
      car: (k, size, X, Y) => { ink.save(); ink.translate(X, Y); ink.scale(size, size); ink.globalAlpha = a * k; car(); ink.restore(); },
    }, all = l => { for (const [kind, ...s] of l || []) { ink.globalCompositeOperation = 'lighter'; ink.globalAlpha = a; draw[kind](...s); } ink.setLineDash([]); };
    ink.lineJoin = ink.lineCap = 'round'; ink.globalCompositeOperation = 'source-over'; ink.globalAlpha = 1; if (!bare) car();
    if (x.u) { ink.save(); if (x.l) { way(ink, x.l); ink.closePath(); ink.rect(-9e3, -9e3, 2e4, 2e4); ink.clip('evenodd'); } all(x.u); ink.restore(); }
    ink.globalCompositeOperation = 'lighter'; ink.globalAlpha = a; for (const [X, Y, w, h, u, v] of x.g || []) ink.drawImage(im, u, v, w, h, X, Y, w, h);
    all(x.d); ink.globalAlpha = 1; ink.globalCompositeOperation = 'source-over';
  };
  // The names of what a word shows, each with a line to its place. The box shows this piece of the picture: left, top, width, height. `within` moves names that would leave the box or the screen.
  const tags = (x, [l, t, w, h]) => x.t.map(([n, X, Y, up]) => `<b${up > Y ? ' class="beneath"' : ''} style="left:${((X - l) / w * 100).toFixed(2)}%;top:${((Math.min(Y, up) - t) / h * 100).toFixed(2)}%;height:${(Math.abs(Y - up) / h * 100).toFixed(2)}%"><i>${n}</i></b>`).join('');
  // Where two names stand in each other's way, they part, but each keeps its line.
  const within = (box, l = 0, r = innerWidth) => {
    const all = [...box.querySelectorAll('i')].map(i => { i.style.translate = ''; const { left, right, top, bottom, width } = i.getBoundingClientRect(); return { i, left, right, top, bottom, by: 0, most: width / 2 - 5 }; }).sort((p, q) => p.left + p.right - q.left - q.right), move = (p, d) => { p.by = Math.max(-p.most, Math.min(p.most, p.by + d)); };
    for (let n = 0; n < 8; n++) all.forEach((p, k) => { for (const q of all.slice(k + 1)) { const on = p.right + p.by + 10 - q.left - q.by; if (on > 0 && p.top < q.bottom && q.top < p.bottom) { move(p, -on / 2); move(q, on / 2); } } });
    for (const p of all) { p.by += Math.max(l + 10 - p.left - p.by, Math.min(0, r - 10 - p.right - p.by)); if (Math.abs(p.by) > .5) p.i.style.translate = `${Math.round(p.by)}px`; }
  };
  return { open, road, sit, part, cabin, piece, glide, middle, bring, lit, tags, within, at: at$ };
})();
