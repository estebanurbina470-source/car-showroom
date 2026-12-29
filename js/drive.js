// "Watch it drive": the glass car pulls away, goes down the highway, brakes and waits at a red light (js/works.js calls it, tools/road.mjs has the words).
// The car stays where it is. The road comes toward it, its wheels turn, the wind runs over its roof, and light falls on it: green and red from the traffic light, red from its own brakes.
// Everything on the ground has its place in meters, from the middle of the car: x toward its tail, z toward the side we see. The numbers on .i-see, written down with each picture by tools/see-works.mjs, turn that into a place on the picture. It moves at about a third of real speed, so that the eye can follow.
const Drive = (() => {
  const W = 1680, H = 1000, still = matchMedia('(prefers-reduced-motion:reduce)'), lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = k => (k = lim(k), k * k * (3 - 2 * k));
  const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) }), LANE = 1.75, FAST = 10;
  // Small lines and grains on the asphalt, the same ones each time
  let seed = 7; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647, GRIT = Array.from({ length: 84 }, () => ({ x: any() * 14, z: (any() * 2 - 1) * 3.4, long: .1 + any() * .45, wide: .006 + any() * .012, a: .05 + any() * .22 }));

  return see => {
    const pic = see.querySelector('.i-pic'), img = pic.querySelector('img'), many = k => see.dataset[k].split(',').map(l => l.split(' ').map(Number)), [[a, b, c, d, e, f, g, h, long, wide]] = many('road'), [tail] = many('tail'), air = many('air'), [edge] = many('edge'), k = img.naturalWidth / W, nose = -long / 2;
    const at = (x, z) => { const n = g * x + h * z + 1; return [(a * x + b * z + c) / n, (d * x + e * z + f) / n]; };
    const shape = p => { const o = new Path2D(); for (let i = 0; i < p.length; i += 2) o[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); o.closePath(); return o; }, frame = () => { const o = new Path2D(); o.rect(-W, -H, W * 3, H * 3); return o; };
    const car = shape(edge), around = frame(), glass = frame(); around.addPath(car); // around: all but the car. glass: all but its two wheels on this side
    const put = (o, x, y, w, h) => { o.style.cssText += `;left:${x / W * 100}%;top:${y / H * 100}%;width:${w / W * 100}%;height:${h / H * 100}%`; return o; }, span = (cls, ...in$) => { const o = Object.assign(document.createElement('span'), { className: cls }); o.append(...in$); return o; };

    // The road is drawn on a canvas of its own, as light that is added to the picture.
    const road = sheet(W, H), ink = road.getContext('2d'); road.className = 'i-road'; let q = 1; const fit = () => { q = Math.min(W, pic.clientWidth * Math.min(devicePixelRatio, 1.6)) / W || 1; const w = Math.ceil(W * q); if (w === road.width) return false; road.width = w; road.height = Math.ceil(H * q); return true; };

    // The two rims on this side are cut out of the picture and turn, dark and lit. At speed they give way to the same rim turned through a whole circle.
    const lit = pic.querySelector('canvas[data-i=wheels]'), [lx, ly] = lit ? ['left', 'top'].map((s, i) => parseFloat(lit.style[s]) / 100 * [W, H][i]) : [], hole = lit && Object.assign(sheet(lit.width, lit.height), { className: lit.className }), cutter = hole?.getContext('2d'); if (lit) { hole.dataset.i = 'wheels'; hole.style.cssText = lit.style.cssText; cutter.drawImage(lit, 0, 0); }
    const rims = many('rims').map(([cx, cy, ux, uy, vx, vy]) => {
      const w = Math.hypot(ux, vx) * 2 + 8, h = Math.hypot(uy, vy) * 2 + 8, x = cx - w / 2, y = cy - h / 2, area = ux * vy - vx * uy;
      // A turn in the plane of the wheel, as the picture shows that plane
      const turn = r => { const C = Math.cos(r), S = Math.sin(r), p = ux * C + vx * S, o = vx * C - ux * S, m = uy * C + vy * S, n = vy * C - uy * S; return [(p * vy - o * uy) / area, (m * vy - n * uy) / area, (o * ux - p * vx) / area, (n * ux - m * vx) / area]; };
      const ring = (g, X, Y, r = 1) => { g.setTransform(ux * k, uy * k, vx * k, vy * k, (cx - X) * k, (cy - Y) * k); g.beginPath(); g.arc(0, 0, r, 0, 7); g.setTransform(1, 0, 0, 1, 0, 0); };
      const cut = (from, X, Y) => { const o = sheet(w * k, h * k), g = o.getContext('2d', { willReadFrequently: true }); ring(g, x, y); g.clip(); g.drawImage(from, (X - x) * k, (Y - y) * k); return o; };
      const spun = from => { const o = sheet(from.width, from.height), g = o.getContext('2d'); for (let i = 0; i < 40; i++) { g.globalAlpha = 1 / (i + 1); g.setTransform(...turn(i / 40 * Math.PI * 2), o.width / 2, o.height / 2); g.drawImage(from, -o.width / 2, -o.height / 2); } return o; };
      // The brake disc that glows between the spokes: brightest where the picture is dark
      const dark = cut(img, 0, 0), hot = sheet(dark.width, dark.height); { const g = hot.getContext('2d'), s = dark.getContext('2d').getImageData(0, 0, dark.width, dark.height).data, o = g.createImageData(dark.width, dark.height); for (let i = 0; i < s.length; i += 4) { const n = i / 4, X = (n % dark.width) / k - w / 2, Y = (n / dark.width | 0) / k - h / 2, r = Math.hypot((X * vy - Y * vx) / area, (Y * ux - X * uy) / area), warm = lim((r - .3) / .45); o.data[i] = 255; o.data[i + 1] = 62 + 96 * warm; o.data[i + 2] = 20 + 32 * warm; o.data[i + 3] = 255 * lim((r - .24) / .12) * lim((.88 - r) / .13) * Math.max(.12, 1 - (s[i] + s[i + 1] + s[i + 2]) / 150); } g.putImageData(o, 0, 0); }
      const moves = [], fast = [], add = (o, l) => { l.push(put(o, x, y, w, h)); return o; };
      img.after(add(span('i-rim', spun(dark)), []), add(span('i-rim', dark), moves));
      if (lit) { ring(cutter, lx, ly); cutter.globalCompositeOperation = 'destination-out'; cutter.fill(); cutter.globalCompositeOperation = 'source-over'; const own = cut(lit, lx, ly), blur = spun(own); for (const o of [own, blur]) { o.dataset.i = 'wheels'; o.className = lit.className; } pic.append(add(span('i-glow', blur), fast), add(span('i-glow', own), moves)); }
      const heat = add(span('i-heat', hot), []); pic.append(heat); const tire = new Path2D(); for (let i = 0; i <= 40; i++) { const r = i / 40 * Math.PI * 2, s = 1.45; tire[i ? 'lineTo' : 'moveTo'](cx + (ux * Math.cos(r) + vx * Math.sin(r)) * s, cy + (uy * Math.cos(r) + vy * Math.sin(r)) * s); } glass.addPath(tire);
      return { moves, fast, heat, turn };
    });
    if (lit) lit.replaceWith(hole); pic.append(road);

    // Drawing. A strip on the ground, a pool of light on it, and lines of wind
    const strip = (x0, x1, z0, z1, a) => { if (a < .005) return; ink.globalAlpha = a; ink.beginPath(); ink.moveTo(...at(x0, z0)); ink.lineTo(...at(x1, z0)); ink.lineTo(...at(x1, z1)); ink.lineTo(...at(x0, z1)); ink.fill(); }, near = (x, z) => lim(1 - Math.hypot(x / 6.2, z / 5.2) ** 2.2);
    const round = (g, R, rgb, a, mid = .5) => { const o = ink.createRadialGradient(0, 0, 0, 0, 0, R); o.addColorStop(0, `rgba(${rgb},${a})`); o.addColorStop(.35, `rgba(${rgb},${a * mid})`); o.addColorStop(1, `rgba(${rgb},0)`); ink.globalAlpha = 1; ink.fillStyle = o; ink.fillRect(-R, -R, R * 2, R * 2); };
    const pool = (x, z, R, rgb, a) => { if (a < .005) return; const [X, Y] = at(x, z), [p, q$] = at(x + .5, z), [r, s] = at(x, z + .5); ink.save(); ink.transform((p - X) * 2, (q$ - Y) * 2, (r - X) * 2, (s - Y) * 2, X, Y); round(ink, R, rgb, a); ink.restore(); }, lamp = (x, y, R, rgb, a) => { if (a < .005) return; ink.save(); ink.translate(x, y); round(ink, R, rgb, a, .24); ink.restore(); };
    const wind = air.map((l, n) => { const p = []; let s = 0; for (let i = 0; i < l.length; i += 2) { if (i) s += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); p.push([l[i], l[i + 1], s]); } return { p, s, n }; }), on = ({ p }, s) => { let i = 1; while (i < p.length - 1 && p[i][2] < s) i++; const [x, y, u] = p[i - 1], [X, Y, v] = p[i], k = lim((s - u) / (v - u || 1)); return [x + (X - x) * k, y + (Y - y) * k]; };

    let name = '', once = false, t = 0, v = 0, first = 0, way = 0, ang = 0, blow = 0, ahead = null, cut = null, seen = true, held = false, raf = 0, last = 0, most = 1; // ahead: how far it still is to the line at the traffic light, negative once it lies behind
    const now = { show: 0, red: 0, green: 0, lamp: 0, heat: 0, wind: 0 }, goal = { ...now };

    function draw() {
      const go = lim(v / 1.6), show = now.show; ink.setTransform(q, 0, 0, q, 0, 0); ink.globalAlpha = 1; ink.clearRect(0, 0, W, H);
      const ground = k => { ink.fillStyle = '#e9f1f5';
        for (let i = -3; i < 4; i++) { const x = (way % 4) + i * 4 - 1, more = Math.min(.8, v * .04); for (const [z, a] of [[LANE, .6], [-LANE, .42]]) for (let j = 0; j < 5; j++) { const p = x + .3 * j - (j ? 0 : more), r = x + .3 * (j + 1) + (j < 4 ? 0 : more); strip(p, r, z - .055, z + .055, a * k * near((p + r) / 2, z) * (1 - .3 * v / FAST)); } }
        for (const o of GRIT) { const x = (o.x + way) % 14 - 7, l = o.long / 2 + v * .055; strip(x - l, x + l, o.z - o.wide, o.z + o.wide, o.a * k * near(x, o.z) * (.12 + .88 * go)); }
        if (ahead !== null) { const x = nose - .5 - ahead; ink.fillStyle = '#f2f6f8'; for (let j = 0; j < 8; j++) { const z = -1.6 + j * .4; strip(x - .17, x + .17, z, z + .4, .62 * k * near(x, z)); } } };
      ink.save(); ink.clip(around, 'evenodd'); ground(show); ink.restore(); ink.save(); ink.clip(car); ink.clip(glass, 'evenodd'); ground(show * .26); ink.restore();
      pool(nose - .5 - Math.max(0, ahead || 0) * .5, .2, 2.7, '255,40,28', now.red * .5 * show); pool(nose - .5, .2, 2.7, '40,226,138', now.green * .42 * show); pool(long / 2 + .6, .1, 1.9, '255,30,20', now.lamp * .5 * show); lamp(tail[0], tail[1], 90 + tail[2], '255,60,44', now.lamp * show);
      if (now.wind > .01) { ink.lineCap = 'round'; ink.strokeStyle = '#dcebf3'; for (const l of wind) { ink.lineWidth = 1.4; ink.globalAlpha = .1 * now.wind; ink.beginPath(); l.p.forEach(([x, y], i) => ink[i ? 'lineTo' : 'moveTo'](x, y)); ink.stroke(); for (let j = 0; j < 3; j++) { const T = l.s + 420, s = (blow * 620 + j * T / 3 + l.n * 170) % T, n = 9; for (let i = 0; i < n; i++) { const p = s - i * 34, r = p - 34; if (r < 0 || p > l.s) continue; ink.lineWidth = 2.6 - i * .18; ink.globalAlpha = now.wind * .8 * (1 - i / n) ** 1.6 * soft(r / 160) * soft((l.s - p) / 200); ink.beginPath(); ink.moveTo(...on(l, p)); ink.lineTo(...on(l, r)); ink.stroke(); } } } }
      const quick = lim((v - 2.5) / 5); for (const r of rims) { const m = `matrix(${r.turn(ang).map(n => n.toFixed(4)).join()},0,0)`; for (const o of r.moves) { o.style.transform = m; o.style.opacity = 1 - quick * .86; } for (const o of r.fast) o.style.opacity = quick; r.heat.style.transform = m; r.heat.style.opacity = now.heat; }
    }

    // What has to be true before a moment begins. If it is not, the road fades out, changes and comes back.
    const START = { away: [() => v < .2 && ahead !== null && Math.abs(ahead) < .2, () => { v = 0; ahead = 0; now.red = 1; now.green = 0; }], cruise: [() => true], brake: [() => v > 7, () => { v = FAST; ahead = null; }], stop: [() => v < .2 && ahead !== null && Math.abs(ahead) < .2, () => { v = 0; ahead = 0; }] };
    const begin = () => { t = 0; first = v; if (name === 'brake') ahead = first * .4 + first * 1.65; };
    const set = o => Object.assign(goal, { red: 0, green: 0, lamp: 0, heat: 0, wind: 0 }, o), slow = (k, rate, dt) => { now[k] += (goal[k] - now[k]) * (1 - Math.exp(-rate * dt)); };
    function step(dt) {
      if (cut) { now.show -= dt / .2; if (now.show <= 0) { now.show = 0; cut(); cut = null; begin(); } return; } t += dt; goal.show = 1;
      if (name === 'away') { v = 3.6 * soft((t - .6) / 2.8); set({ red: t < .5, green: t >= .5 && lim(1 + (ahead ?? -9) / 4) }); }
      else if (name === 'cruise') { v += (FAST - v) * (1 - Math.exp(-dt * 1.3)); set({ wind: lim((v - 4) / 4) }); }
      else if (name === 'brake') { v = t < .4 ? first : Math.max(0, first * (1 - (t - .4) / 3.3)); set({ lamp: t > .3, heat: t > .4 && (v ? most * lim((t - .4) / 1.8) : most * .5), red: lim(1 - (ahead ?? 9) / 6) }); if (!v) ahead = 0; if (t > 6 && !once) again(); }
      else if (name === 'stop') { v = 0; set({ red: 1, lamp: .55 }); }
      way += v * dt; ang += v / .36 * dt; blow += dt * lim(v / FAST, .3); if (ahead !== null && (ahead -= v * dt) < -9) ahead = null; if (name === 'brake' && ahead < 0) ahead = 0;
      slow('show', 5, dt); slow('red', 7, dt); slow('green', 7, dt); slow('lamp', 14, dt); slow('heat', name === 'brake' ? 4 : 1.2, dt); slow('wind', 2.5, dt);
      see.classList.toggle('i-still', v < .05 && name !== 'stop');
    }
    const again = () => { cut = START[name][1]; }, tick = dt => { step(dt); draw(); }, loop = n => { raf = 0; if (!name || !seen || held || !see.isConnected) return; tick(lim((n - last) / 1000, 0, .05)); last = n; raf = requestAnimationFrame(loop); }, wake = () => { if (raf || !name || !seen || held || still.matches || Drive.rest) return; last = performance.now(); raf = requestAnimationFrame(loop); };
    fit(); if ('ResizeObserver' in window) new ResizeObserver(() => { if (fit() && name) draw(); }).observe(pic); if ('IntersectionObserver' in window) new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; wake(); }).observe(see);
    // Who asked for less movement sees each moment as one picture.
    const PICTURE = { away: { v: 1.6, ahead: -1.5, green: .8 }, cruise: { v: FAST, ahead: null, wind: 1 }, brake: { v: 1.6, ahead: 1, lamp: 1, heat: 1, red: .7 }, stop: { v: 0, ahead: 0, red: 1, lamp: .55 } };
    return see.drive = {
      // hot: how much the brakes do, 1 where they do all of it. play: the next moment follows by itself.
      to(id, { hot = 1, play = false } = {}) {
        most = +hot; once = play; pic.classList.add('i-moves'); if (id === name) return; const fresh = !name; name = id; cut = null;
        if (still.matches) { const { v: s, ahead: l, ...o } = PICTURE[id]; v = s; ahead = l; way = 1.2; Object.assign(now, { show: 1, red: 0, green: 0, lamp: 0, heat: 0, wind: 0 }, o); now.heat *= most; draw(); return; }
        if (fresh) { now.show = 0; if (START[id][1]) START[id][1](); begin(); } else if (START[id][0]()) begin(); else again(); wake();
      },
      off() { if (!name) return; name = ''; cut = null; v = 0; ahead = null; ang = 0; for (const k in now) now[k] = 0; draw(); pic.classList.remove('i-moves'); see.classList.remove('i-still'); },
      hold(on) { held = on; wake(); }, // everything stands still until it goes on
      tick, get state() { return { name, t, v, ahead, ...now }; },
    };
  };
})();
