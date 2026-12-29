// The car on the first screen. It stands on one line just above the words, turns with your finger, and turns to its side when you ask for its size.
// Works in both rooms: the studio (a car that is solid 3D) and the drawn hall. The page scrolls on under it like any other page.
const Podium = (() => {
  // The first view and the measured one. o: camera [turn, tilt, closeness, place along the car, height], `phone` where the screen is small.
  const HALL = [{ o: [.93, .045, 1, 0, 0], lamps: .25 }, { o: [.001, .045, .94, 0, 0] }], STUDIO = [{ o: [.93, .045, 1, 0, 0], phone: [.93, .045, 1.1, 0, 0] }, { o: [.001, .04, .94, 0, 0], phone: [.001, .04, .8, 0, 0] }];
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * t * (t * (6 * t - 15) + 10), TIME = 1100;

  // x: { $, calm, hall, car, solo }
  function open(x) {
    const { $, calm } = x, box = $('hall'), strip = $('strip'); let on = false, views = [], body = null, size = '', at = 0, from = 0, goal = 0, t0 = 0, raf = 0, day = null;
    const sign = () => [innerWidth, innerHeight, x.car().id, x.car().version].join();
    function plan() {
      const hall = x.hall(), b = hall?.model(); if (!b) return false; body = b; size = sign();
      views = (hall.solid ? STUDIO : HALL).map(v => ({ lamps: 0, ...v, ...hall.orbit(...(innerWidth < 760 && v.phone || v.o)) })); for (const v of views) { const [a, b, c] = v.pos.map((p, i) => p - v.aim[i]), r = Math.hypot(a, b, c); v.polar = [Math.atan2(-a, c), Math.asin(b / r), r]; stand(v); }
      return true;
    }
    // How far the picture moves up so that the car stands just above the words. A car too tall for the space is seen through a wider lens.
    function stand(v) {
      const aside = strip.offsetWidth < box.clientWidth - 2 /* on a phone held sideways the words stand beside the car */, see = aside ? $('stage') : box, W = see.clientWidth, H = see.clientHeight, low = aside ? H - 52 : H - strip.offsetHeight, high = aside ? 40 : innerWidth <= 760 ? 60 : 72, c = new THREE.PerspectiveCamera(v.fov, W / H, .1, 100), p = new THREE.Vector3(); c.position.set(...v.pos); c.lookAt(...v.aim); c.updateMatrixWorld(); let top = Infinity, foot = -Infinity;
      for (const a of [-1, 1]) for (const h of [0, 1]) for (const b of [-1, 1]) { const y = (1 - p.set(a * body.L / 2, h * body.H, b * body.W / 2).project(c).y) / 2 * H; top = Math.min(top, y); foot = Math.max(foot, y); }
      const much = (foot - top) / (low - high - H * .05); if (much > 1.005) { v.fov = 2 * Math.atan(Math.tan(v.fov * Math.PI / 360) * much) * 180 / Math.PI; return stand(v); }
      v.off = [0, (foot - Math.min(low - H * .035, (high + low + foot - top) / 2 + H * .012)) / H];
    }
    // From one view to the other the camera walks around the car, so the car never jumps or changes size on the way.
    function pose(t) {
      const [a, b] = views, one = k => mix(a[k], b[k], t), all = k => a[k].map((v, i) => mix(v, b[k][i], t)), [y, p, r] = all('polar'), aim = all('aim');
      return { pos: [aim[0] - Math.sin(y) * Math.cos(p) * r, aim[1] + Math.sin(p) * r, aim[2] + Math.cos(y) * Math.cos(p) * r], aim, fov: one('fov'), off: all('off'), lamps: one('lamps'), sun: 1, day: 1, ghost: 0, open: 0, aid: '', inside: 0, works: false, measure: t > .5, follow: 0, keep: true };
    }
    const wake = () => { if (!raf && on) raf = requestAnimationFrame(step); };
    function step(t) {
      raf = 0; if (!on || document.hidden) return; if ((size !== sign() || x.hall()?.model() !== body) && !plan()) return wake();
      const k = calm.matches ? 1 : clamp((t - t0) / TIME, 0, 1); at = mix(from, goal, ease(k)); x.hall().ride({ ...pose(at), rush: k < 1 ? 1 : 0 }); if (k < 1) wake();
    }
    // Takes the car, or lets it go when two or three of them stand side by side.
    function set() { const was = on; on = x.solo() && !!x.hall(); if (!on) { if (was) x.hall()?.ride(null); goal = at = from = 0; return; } size = ''; wake(); }
    // The words turn dark while there is daylight.
    function mark(d = (x.hall()?.day ?? 1) > .5) { if (d !== day) { day = d; box.classList.toggle('dawn', d); document.dispatchEvent(new Event('look')); } }
    addEventListener('resize', () => { if (on) { size = ''; wake(); } }); document.addEventListener('visibilitychange', wake);
    return { set, mark, get on() { return on; }, get sized() { return on && goal === 1; }, get still() { return at === goal; }, size(v) { if (!on || +v === goal) return; from = at; goal = +v; t0 = performance.now(); wake(); } };
  }
  return { open };
})();
