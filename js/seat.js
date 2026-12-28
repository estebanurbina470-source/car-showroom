// "From the driver's seat": what a feature changes on the road ahead. The same view stands there twice, without the feature and with it. You drag a line across, or let the car show when it steps in by itself.
// The views are pictures made with AI, so only the private copies have them (pictures/seat/); tools/build-pages.mjs writes on the page which ones there are.
globalThis.Seat = (() => {
  const VIEWS = {
    'Automatic high beams': { key: 'night', low: 'Low beams', high: 'High beams', alt: ['A country road through a forest at night, lit by low beams. The road right ahead is bright, the rest is dark.', 'The same road with high beams. The light reaches far ahead and up into the trees, and shows a deer beside the road.'], auto: 'Let the car do it', say: ['Nobody ahead. The car turns the high beams on.', 'Someone is coming. It drops to low beams.', 'They’ve passed. High beams again.'], note: 'The night road is a picture made with AI.' },
  };
  // Where things are in the picture: 2400 by 1350, the end of the road, how high the eye is above it, and how many pixels a meter is at a distance of one meter.
  const W = 2400, H = 1350, END = [1200, 707], EYE = 1.55, F = 2328, AT = [.52, .6];
  // An oncoming car from the front, in meters from its middle and from the road: roof, windshield, fender, bumper and tire, then the same on the other side.
  const HALF = [[.2, 1.64], [.5, 1.61], [.6, 1.54], [.74, 1.14], [.86, 1.05], [.93, .94], [.95, .7], [.94, .4], [.9, .26], [.89, .03], [.86, 0], [.69, 0], [.66, .04], [.65, .22]], SHAPE = [...HALF, ...HALF.map(([m, y]) => [-m, y]).reverse()];
  // Where the line comes to rest at first, as a share of the width: both words still fit on a phone.
  const START = 68;

  function open(box, { calm }) {
    const has = (box.dataset.has || '').split(' '), of = n => { const v = VIEWS[n]; return v && has.includes(v.key) ? v : null; }; let v = null, x = 100, raf = 0, waits = [];
    const $ = s => box.querySelector(s), set = n => { x = Math.min(100, Math.max(0, n)); box.style.setProperty('--x', x + '%'); $('.s-bar').setAttribute('aria-valuenow', Math.round(100 - x)); }, tell = t => { $('.s-say').textContent = t || ''; }, later = (ms, f) => waits.push(setTimeout(f, ms));
    // Moves the line there, fast at first and then slower.
    function slide(to, ms, then) { cancelAnimationFrame(raf); if (calm.matches) { set(to); return then?.(); } const from = x, t0 = performance.now(), step = t => { const q = Math.min(1, (t - t0) / ms), e = 1 - (1 - q) ** 4; set(from + (to - from) * e); if (q < 1) raf = requestAnimationFrame(step); else then?.(); }; raf = requestAnimationFrame(step); }
    function stop() { cancelAnimationFrame(raf); waits.forEach(clearTimeout); waits = []; if (!v) return; box.classList.remove('auto', 'dim'); tell(''); const c = $('canvas'); c.getContext('2d').clearRect(0, 0, c.width, c.height); }

    function show(n) {
      const o = of(n); if (!o) return hide(); if (o === v) return; stop(); v = o; const src = k => `pictures/seat/${o.key}-${k}`, img = (k, alt) => `<img class="s-${k}" src="${src(k)}.webp" srcset="${src(k)}.webp 1200w, ${src(k)}-2400.webp 2400w" sizes="(max-width:899px) 178vw, 62vw" width="${W}" height="${H}" alt="${alt}" draggable="false">`;
      box.innerHTML = `${img('low', o.alt[0])}${img('high', o.alt[1])}<canvas aria-hidden="true"></canvas><div class="s-bar" role="slider" tabindex="0" aria-label="${o.high}" aria-valuemin="0" aria-valuemax="100"><b>${o.low}</b><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5"/></svg></i><b>${o.high}</b></div><p class="s-say" role="status"></p><button type="button" class="s-auto">${o.auto}</button>`;
      box.hidden = false; set(calm.matches ? START : 100); if (!calm.matches) later(500, () => slide(START, 1100));
    }
    function hide() { stop(); v = null; box.hidden = true; box.replaceChildren(); }

    // Someone comes toward us in the other lane: two lamps with their glare, the dark shape of the car behind them, and their light on the road. `near` hears how far away they are.
    function pass(near, done) {
      const c = $('canvas'), g = c.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), w = c.width = Math.round(box.clientWidth * k), h = c.height = Math.round(box.clientHeight * k), s = Math.max(w / W, h / H), ox = (w - W * s) * AT[0], oy = (h - H * s) * AT[1], X = (m, d) => ox + (END[0] + F * m / d) * s, Y = (m, d) => oy + (END[1] + F * (EYE - m) / d) * s;
      const glow = (cx, cy, r, stops, sy = 1) => { g.save(); g.translate(cx, cy); g.scale(1, sy); const a = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [q, t] of stops) a.addColorStop(q, `rgba(255,${t > .6 ? 252 : 244},${t > .6 ? 246 : 226},${t})`); g.fillStyle = a; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };
      const t0 = performance.now(), step = t => {
        const d = 250 - 58 * (t - t0) / 1000; g.clearRect(0, 0, w, h); if (d < 4.6) return done(); near(d); const u = F * s / d, mid = X(-3.35, d), air = 'lighter', px = (m, y) => [mid + m * u, Y(y, d)];
        // The glare in the air stands behind the car. The car itself is a dark shape, because its own lamps are all you see of it at night.
        g.globalCompositeOperation = air; glow(mid, Y(.7, d), 4.6 * u + 34 * k, [[0, .3], [.3, .11], [1, 0]]); g.globalCompositeOperation = 'source-over';
        if (u > 3) { const dark = g.createLinearGradient(0, Y(1.64, d), 0, Y(.7, d)); dark.addColorStop(0, 'rgba(6,7,9,.5)'); dark.addColorStop(1, 'rgba(6,7,9,.97)'); g.fillStyle = dark; g.beginPath(); SHAPE.forEach((p, i) => i ? g.lineTo(...px(...p)) : g.moveTo(...px(...p))); g.fill(); }
        g.globalCompositeOperation = air; glow(mid, Y(0, d) + .6 * u, 2.6 * u + 16 * k, [[0, .34], [.4, .13], [1, 0]], .34);
        for (const e of [-.7, .7]) { const lx = mid + e * u, ly = Y(.68, d), r = .085 * u + 1.1 * k; glow(lx, ly, r * 11 + 6 * k, [[0, .95], [.14, .6], [.36, .2], [.7, .05], [1, 0]]); glow(lx, ly, r * 17 + 12 * k, [[0, .5], [.4, .1], [1, 0]], .08); glow(lx, ly, r * 1.9, [[0, 1], [.6, .95], [1, 0]], .72); }
        g.globalCompositeOperation = 'source-over'; raf = requestAnimationFrame(step);
      }; raf = requestAnimationFrame(step);
    }
    // The whole story once: brights on, someone comes, down, and up again.
    function auto() {
      stop(); const mine = v, dim = on => { box.classList.toggle('dim', on); tell(v.say[on ? 1 : 2]); }, end = () => later(2600, () => { box.classList.remove('auto'); tell(''); set(0); slide(24, 700); });
      box.classList.add('auto'); tell(v.say[0]); if (calm.matches) { set(0); later(2400, () => dim(true)); later(4800, () => { dim(false); end(); }); return; }
      slide(0, 700, () => later(1300, () => { let down = false; pass(d => { if (!down && d < 205) { down = true; dim(true); } }, () => { if (v === mine) { dim(false); end(); } }); }));
    }

    const at = e => { const r = box.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; }; let held = null;
    box.addEventListener('pointerdown', e => { if (e.target.closest('button') || e.button) return; held = e.pointerId; box.setPointerCapture(held); if (box.classList.contains('auto')) set(0); stop(); if (e.pointerType === 'mouse' || Math.abs(at(e) - x) < 14) slide(at(e), 160); });
    box.addEventListener('pointermove', e => { if (e.pointerId === held) { cancelAnimationFrame(raf); set(at(e)); } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(n, () => { held = null; });
    box.addEventListener('keydown', e => { const to = { ArrowLeft: x - 4, ArrowDown: x + 4, ArrowRight: x + 4, ArrowUp: x - 4, Home: 100, End: 0 }[e.key]; if (to == null || !e.target.matches('.s-bar')) return; e.preventDefault(); stop(); set(to); });
    box.addEventListener('click', e => { if (e.target.closest('.s-auto')) { e.stopPropagation(); auto(); } });
    return { of, show, hide };
  }
  return { open };
})();
