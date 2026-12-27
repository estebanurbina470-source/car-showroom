// The ride on the front page: finished pictures of one car, drawn on a canvas as the page scrolls. The page gets this part only where such pictures exist (see README).
// #film-data holds what tools/build-pages.mjs collected: where the pictures are, how many, the paints, and the car's real points for the measuring lines.
{
  const $ = i => document.getElementById(i), { dir, packs, count: N, rest: REST, side: SIDE, size, paints, points, says } = JSON.parse($('film-data').textContent), phone = matchMedia('(max-width:760px)'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ride = $('ride'), deck = $('deck'), film = $('film'), pen = film.getContext('2d'), row = document.createElement('canvas'), rowPen = row.getContext('2d'), veil = document.createElement('canvas'), veilPen = veil.getContext('2d'); row.width = veil.width = 48; row.height = 1; veil.height = 32;
  let set = '', shots = [], coats = [], want = 0, near = false, now = 0, goal = 0, raf = 0, last = '', box = null, paint = 0, was = 0, wear = 0, turn = 1;

  // Pictures: the first one, then every eighth, fourth, second, all. The ride works early and gets smoother.
  // A copy of the site that may hold only so many files keeps them in a few packs: JSON files with the pictures as text.
  const got = {}, open = f => got[f] ??= fetch(dir + f).then(r => r.json()), url = async n => { const k = set + n, p = packs?.find(p => p[1].includes(k)); return p ? URL.createObjectURL(new Blob([Uint8Array.from(atob((await open(p[0]))[k]), c => c.charCodeAt(0))], { type: 'image/webp' })) : `${dir}${k}.webp`; };
  const ready = im => im?.complete && im.naturalWidth;
  function load() {
    const m = phone.matches ? 'p' : 'c'; if (m === set || !near) return; set = m; shots = []; coats = []; last = ''; place();
    const get = i => new Promise(ok => { if (shots[i]) return ok(); const im = shots[i] = new Image; im.onload = im.onerror = () => { if (set === m) draw(); ok(); }; url(String(i).padStart(2, '0')).then(u => { im.src = u; }, ok); });
    (async () => { await get(0); for (const s of calm ? [REST, N - 1] : [8, 4, 2, 1]) { const l = []; for (let i = calm ? s : 0; i < (calm ? s + 1 : N); i += s || 1) l.push(i); while (l.length) { await Promise.all(l.splice(0, 6).map(get)); if (set !== m) return; } } })();
  }
  const coat = n => { if (!n) return shots[REST]; if (!coats[n]) { const im = coats[n] = new Image; im.onload = go; url('-paint' + n).then(u => { im.src = u; }, () => {}); } return coats[n]; };

  // Where the picture lies in the window. The car always fits; where the picture ends, its wall and floor run on.
  function place() {
    if (!set) return; const w = deck.clientWidth, h = deck.clientHeight, [W, H] = size[set], d = Math.min(devicePixelRatio || 1, 2, 2600 / w), k = set === 'p' ? w / W : Math.max(Math.min(h / H, w / (W * .74)), w / W), iw = W * k, ih = H * k;
    box = { w, h, x: (w - iw) / 2, y: set === 'p' ? Math.min(.26 * w, Math.max(-.12 * w, h - 1.71 * w)) : (h - ih) * .45, iw, ih, d }; film.width = Math.round(w * d); film.height = Math.round(h * d); last = '';
  }
  function put(im, alpha) {
    const { w, h, x, y, iw, ih } = box, low = y + ih, run = (sy, sh) => { rowPen.drawImage(im, 0, sy, im.naturalWidth, sh, 0, 0, 48, 1); return row; }; pen.globalAlpha = alpha;
    if (y > 0) pen.drawImage(run(0, 6), x, 0, iw, y + 1); pen.drawImage(im, x, y, iw, ih); if (low >= h) return;
    run(im.naturalHeight - 10, 10); veilPen.globalCompositeOperation = 'copy'; veilPen.drawImage(row, 0, 0, 48, 32); veilPen.globalCompositeOperation = 'destination-in'; const g = veilPen.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); veilPen.fillStyle = g; veilPen.fillRect(0, 0, 48, 32);
    pen.drawImage(veil, x, low - ih * .16, iw, ih * .16); pen.drawImage(row, x, low - 1, iw, h - low + 1);
  }
  function draw() {
    let i = want; for (let d = 0; d < N && !ready(shots[i]); d++) i = ready(shots[want - d]) ? want - d : ready(shots[want + d]) ? want + d : i; if (!ready(shots[i])) return;
    const key = [i, wear.toFixed(3), turn.toFixed(3), paint].join(); if (key === last) return; last = key; const { w, h, d } = box; pen.setTransform(d, 0, 0, d, 0, 0); put(shots[i], 1);
    if (wear > .004) { if (turn < 1 && ready(coat(was))) put(coat(was), wear); if (ready(coat(paint))) put(coat(paint), wear * turn); }
    // The floor is darker under white words, until daylight comes.
    pen.globalAlpha = 1 - Math.max(0, (i - SIDE) / (N - 1 - SIDE)); if (pen.globalAlpha > .01) { const top = set === 'p' ? .42 : .55, g = pen.createLinearGradient(0, h * top, 0, h); g.addColorStop(0, '#0b0c0d00'); g.addColorStop(1, set === 'p' ? '#0b0c0dc0' : '#0b0c0d99'); pen.fillStyle = g; pen.fillRect(0, h * top, w, h); }
  }

  // Paint: finished pictures of the resting view, one per color.
  $('coats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const l = [...$('coats').querySelectorAll('button')], n = l.indexOf(b); if (n === paint) return; was = paint; paint = n; turn = calm ? 1 : 0; l.forEach((x, i) => x.setAttribute('aria-pressed', i === n)); $('coatName').textContent = paints[n][0]; coat(n); go(); });

  // Measuring lines, tied to the car's real points in the last picture.
  let dim = 0; const spot = ([x, y]) => [box.x + x * box.iw, box.y + y * box.ih];
  function measure() {
    $('dimh').textContent = says[dim][1]; $('dimp').textContent = says[dim][2]; if (!box) return; const [p, q] = points[set][dim].map(spot), up = says[dim][3] === 'up', t = 7, g = up ? set === 'p' ? 14 : 26 : 22, A = up ? [p[0] + g, p[1]] : [p[0], p[1] + g], B = up ? [p[0] + g, q[1]] : [q[0], q[1] + g], cap = p => up ? `M${p[0] - t} ${p[1]}h${2 * t}` : `M${p[0]} ${p[1] - t}v${2 * t}`;
    $('dims').innerHTML = `<path d="${cap(A)}"/><path d="${cap(B)}"/><path class="m" pathLength="1" d="M${A}L${B}"/>`;
  }
  $('dimt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const l = [...$('dimt').children]; dim = l.indexOf(b); l.forEach((x, i) => x.setAttribute('aria-pressed', i === dim)); measure(); });

  // Scroll to picture. The ride lingers where there is something to read.
  const layers = [...ride.querySelectorAll('[data-in]')].map(e => [e, +e.dataset.in, +e.dataset.out]), curve = [[0, 0], [.05, 0], [.3, REST], [.48, REST], [.7, SIDE], [.88, N - 1], [1, N - 1]];
  const frame = p => { if (calm) return p < .62 ? REST : N - 1; for (let i = 1; i < curve.length; i++) if (p <= curve[i][0]) { const [x0, y0] = curve[i - 1], [x1, y1] = curve[i]; return Math.round(y0 + (y1 - y0) * (p - x0) / (x1 - x0 || 1)); } return N - 1; };
  function at(p) {
    want = frame(p); if (near && box) draw();
    for (const [e, a, b] of layers) { const on = p >= a && p <= b; if (on !== e.classList.contains('on')) { e.classList.toggle('on', on); if (on && e.id === 'dims') measure(); } e.classList.toggle('past', p > b); }
    const dawn = p > .8; if (dawn !== ride.classList.contains('dawn')) { ride.classList.toggle('dawn', dawn); document.dispatchEvent(new Event('look')); }
  }
  // The picture follows the scroll with a short glide, so a stepped mouse wheel looks smooth too. Paint comes and goes the same way.
  const near0 = (v, to, k, e) => Math.abs(to - v) < e ? to : v + (to - v) * (calm ? 1 : k);
  const step = () => { raf = 0; now = near0(now, goal, .22, .0004); const rest = frame(now) === REST && (paint || turn < 1) ? 1 : 0; wear = near0(wear, rest, .2, .01); if (ready(coat(paint))) turn = near0(turn, 1, .14, .01); at(now); if (now !== goal || wear !== rest || (turn < 1 && ready(coat(paint)))) go(); }, go = () => { raf ||= requestAnimationFrame(step); };
  const read = () => { const r = ride.getBoundingClientRect(); goal = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); if (goal !== now) go(); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !near) { near = true; load(); at(now); } }, { rootMargin: '100% 0px' }).observe(ride);
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', () => { load(); place(); draw(); measure(); read(); }); measure(); read(); at(0);
  // Smooth wheel scrolling for mice, only on the page with the ride (Lenis, MIT license).
  if (!calm && matchMedia('(hover:hover)').matches && globalThis.Lenis) new Lenis({ lerp: .12, autoRaf: true, anchors: true });
}
