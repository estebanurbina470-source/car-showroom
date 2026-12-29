// A real car that turns under the finger: photographs taken all around it, and between two of them pictures worked out from both.
// The file: { "a": the degrees of each picture (0 front, 90 left side, 180 back), "real": which of them are photographs, "f": the pictures, WebP in base64 }. The pictures are read while they come, so the car can turn a little as soon as the first ones are there.
// Unpacked they need a lot of room. Only those near the one on the screen are kept, and they are unpacked just ahead of the turn.
// Seen from the front a car is narrow, from the side it is long. `fit` has the middle and the size of the car for each direction, so that it stays in the middle and fills the same room; `floor`: how far down the picture it stands.
// Turn.open(box, { src, fit, floor, still (a picture of the same car, there at once), at (degrees to begin with), sway (turn it a little once it can, to show that it turns), few (read only the pictures for that small turn, a fifth of them, until `more` is called), told (degrees, is it a photograph) }) → { to, key, more, hold (element, when it may), rest, wake, ready, stop, angle }
const Turn = (() => {
  const KEEP = 44, mod = a => (a % 360 + 360) % 360, gap = (a, b) => mod(b - a + 180) - 180, bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), soft = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;

  async function read(src, over, head, one) {
    const r = await fetch(src); if (!r.ok) throw Error(r.status); if (!r.body?.getReader) { const j = await r.json(); head(j); j.f.forEach(one); return; }
    const from = r.body.getReader(), text = new TextDecoder(); let rest = '', begun = false;
    for (;;) {
      const { done, value } = await from.read(); if (over()) { from.cancel().catch(() => {}); return; } if (done) return; rest += text.decode(value, { stream: true });
      if (!begun) { const i = rest.search(/"f":\s*\[/); if (i < 0) continue; head(JSON.parse(`${rest.slice(0, i).replace(/,\s*$/, '')}}`)); rest = rest.slice(rest.indexOf('[', i) + 1); begun = true; }
      for (let a, b; (a = rest.indexOf('"')) >= 0 && (b = rest.indexOf('"', a + 1)) > 0; rest = rest.slice(b + 1)) one(rest.slice(a + 1, b));
    }
  }

  function open(box, { src, fit, floor = .65, still, at = 34, sway = false, few = false, told = () => {} }) {
    const cv = document.createElement('canvas'), cx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)'), pics = [], kept = new Map(), busy = new Set();
    let a = null, real = [], ang = at, vel = 0, aim = null, on = -1, was = -1, dir = 1, raf = 0, last = 0, wish = null, over = false, full = false, held = false, first = 1e9; const here = () => full || pics.length > first; /* it stands still until the picture it stands there with has come */ cv.setAttribute('aria-hidden', 'true'); cv.style.transformOrigin = `50% ${floor * 100}%`; box.append(cv);
    const pose = v => { if (!fit) return; const n = fit.length, x = mod(v) / 360 * n, i = Math.floor(x), t = x - i, a = fit[i % n], b = fit[(i + 1) % n], z = a[1] + (b[1] - a[1]) * t; cv.style.transform = `translate(${((.5 - a[0] - (b[0] - a[0]) * t) * z * 100).toFixed(2)}%) scale(${z.toFixed(3)})`; };
    const near = v => { let b = 0, m = 999; for (let i = 0; i < pics.length; i++) { const d = Math.abs(gap(a[i], v)); if (d < m) { m = d; b = i; } } return b; };
    // Until all pictures are there the car turns only as far as they reach, and goes on from there when it was sent further.
    const reach = v => { if (full || !pics.length) return mod(v); const hi = a[pics.length - 1], w = v > 270 ? v - 360 : v; return Math.min(hi, Math.max(0, w)); };
    const put = p => { cx.clearRect(0, 0, cv.width, cv.height); cx.imageSmoothingQuality = 'high'; cx.drawImage(p, 0, 0, cv.width, cv.height); };
    function size() { const w = Math.max(2, Math.min(1200, Math.round(box.clientWidth * Math.min(devicePixelRatio || 1, 2)))); if (cv.width === w || box.clientWidth < 2) return; cv.width = w; cv.height = Math.round(w * .525); for (const p of kept.values()) p.close?.(); kept.clear(); on = -1; draw(); }
    function unpack(i) {
      if (!pics[i] || kept.has(i) || busy.has(i) || busy.size > 5) return; busy.add(i); const w = cv.width, h = cv.height, plain = () => new Promise((yes, no) => { const m = new Image(), u = URL.createObjectURL(pics[i]); m.onload = () => { URL.revokeObjectURL(u); yes(m); }; m.onerror = no; m.src = u; });
      (self.createImageBitmap ? createImageBitmap(pics[i], { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }).catch(() => createImageBitmap(pics[i])).catch(plain) : plain()).then(p => {
        busy.delete(i); if (over || w !== cv.width) { p.close?.(); if (!over) draw(); return; } kept.set(i, p);
        if (kept.size > KEEP) { let far = -1, m = -1; for (const k of kept.keys()) { const d = Math.abs(gap(a[k], ang)); if (d > m) { m = d; far = k; } } kept.get(far).close?.(); kept.delete(far); }
        draw();
      }).catch(() => busy.delete(i));
    }
    function draw() {
      if (over || !here() || cv.width < 3) return; const n = a.length, i = near(ang), step = k => (i + k + n) % n; let j = -1; for (let d = 0; d < 5 && j < 0; d++) for (const k of [step(d * dir), step(-d * dir)]) if (kept.has(k)) { j = k; break; }
      if (j >= 0 && j !== on) { put(kept.get(j)); pose(a[j]); if (on < 0) box.classList.add('live'); on = j; } unpack(i); for (let d = 1; d <= 14; d++) unpack(step(d * dir)); for (let d = 1; d <= 5; d++) unpack(step(-d * dir));
      if (i !== was) { was = i; told(ang, real.includes(i)); }
    }
    // Lets go of the car: it rolls on a little, or goes to where it was sent.
    function tick(t) {
      const dt = Math.min(40, last ? t - last : 16); last = t;
      if (aim) { aim.t += dt; const k = Math.min(1, aim.t / aim.ms), v = aim.from + aim.by * aim.way(k); dir = Math.sign(v - aim.was) || dir; aim.was = v; ang = reach(v); if (k >= 1) aim = null; }
      else { const v = reach(ang + vel * dt); if (!full && v === ang) vel = 0; ang = v; vel *= .9955 ** dt; if (Math.abs(vel) < .006) vel = 0; dir = Math.sign(vel) || dir; }
      draw(); raf = !over && (aim || vel) ? requestAnimationFrame(tick) : 0;
    }
    const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }, send = (by, ms, way = soft) => { vel = 0; aim = { from: ang, by, ms, way, t: 0, was: ang }; dir = Math.sign(by) || dir; go(); };
    const to = v => { const by = gap(ang, v); held = true; wish = full || !by ? null : v; if (Math.abs(by) < .05 || !here()) return; if (calm.matches) { aim = null; vel = 0; dir = Math.sign(by); ang = reach(v); draw(); } else send(by, 480 + Math.abs(by) * 5); };
    // The finger holds the side of the car that faces you: a third of the picture's width is about 70 degrees.
    function hold(el, when, used = () => {}, tap = () => {}) {
      let id = null, x = 0, far = 0, past = []; const per = () => -57.3 / (.27 * box.clientWidth);
      const down = e => { if (e.button || id !== null || !here() || !when() || e.target.closest('a,button')) return; id = e.pointerId; x = e.clientX; far = 0; past = [[e.timeStamp, x]]; vel = 0; aim = wish = null; held = true; try { el.setPointerCapture(id); } catch {} };
      const move = e => { if (e.pointerId !== id) return; const d = (e.clientX - x) * per(); x = e.clientX; past.push([e.timeStamp, x]); while (past.length > 2 && e.timeStamp - past[0][0] > 90) past.shift(); if (far < 6 && (far += Math.abs(e.movementX || d / 2)) >= 6) used(); if (d) { dir = Math.sign(d); ang = reach(ang + d); draw(); } };
      const up = e => { if (e.pointerId !== id) return; id = null; if (far < 6 && e.type === 'pointerup') return tap(); const [t0, x0] = past[0], [t1, x1] = past.at(-1); if (e.type === 'pointerup' && t1 - t0 > 10 && e.timeStamp - t1 < 60 && !calm.matches) { vel = Math.max(-.3, Math.min(.3, (x1 - x0) / (t1 - t0) * per())); go(); } };
      const all = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]]; for (const [n, f] of all) el.addEventListener(n, f); undo.push(() => { for (const [n, f] of all) el.removeEventListener(n, f); });
    }
    const undo = [], look = new ResizeObserver(size); look.observe(box);
    let less = few, reading = false; const enough = () => less && a && a[pics.length - 1] > at + 34;
    const take = () => { let k = 0; reading = true; return read(src, () => over || enough(), j => { a = j.a; real = j.real; first = a.reduce((b, x, i) => Math.abs(gap(x, at)) < Math.abs(gap(a[b], at)) ? i : b, 0); }, s => {
      if (k++ < pics.length) return; pics.push(new Blob([bytes(s)], { type: 'image/webp' })); const n = pics.length; if (n === first + 1) { if (wish !== null) to(wish); size(); draw(); }
      // Two thirds of the way to the side are there: a small turn and back again says that it can be turned.
      if (sway && !held && !calm.matches && a[n - 1] > at + 34 && a[n - 2] <= at + 34) send(1, 3400, k => 26 * Math.sin(Math.PI * soft(k)));
    }).then(() => { reading = false; if (over || enough()) return; if (!a || pics.length !== a.length) throw Error('part of it is missing'); full = true; size(); draw(); if (wish !== null) to(wish); }); };
    let ready = take();
    if (still) { const m = new Image(); m.src = still; m.decode().then(() => { if (!over && on < 0) { size(); put(m); pose(at); box.classList.add('live'); } }).catch(() => {}); }
    return { to, hold, get ready() { return ready; }, more() { if (less) { less = false; if (!reading) ready = take(); } return ready; }, nudge() { if (here() && !calm.matches) send(1, 1500, k => 20 * Math.sin(Math.PI * soft(k))); }, rest() { vel = 0; aim = null; for (const [k, p] of kept) if (k !== on) { p.close?.(); kept.delete(k); } }, wake: draw, key(by) { if (!here()) return; held = true; aim = wish = null; vel = 0; dir = by < 0 ? -1 : 1; const n = pics.length, i = near(ang) + by; ang = a[full ? (i + a.length) % a.length : Math.max(0, Math.min(n - 1, i))]; draw(); }, get angle() { return ang; }, get shown() { return on; }, get count() { return pics.length; }, stop() { over = true; cancelAnimationFrame(raf); look.disconnect(); undo.forEach(f => f()); for (const p of kept.values()) p.close?.(); kept.clear(); cv.remove(); } };
  }
  return { open, gap };
})();
globalThis.Turn = Turn;
