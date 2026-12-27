// The walk-around: scrolling moves the camera past the front, the true size, the real cost and the safety record.
const Story = (() => {
  // Camera stops: turn, height, closeness, aim along the car (nose -1, tail 1) and up in meters, headlights, body lift.
  const STOPS = [
    { yaw: 1.2, pitch: .03, close: 1.35, x: -.5, up: -.05, lights: 1, open: 0 },
    { yaw: 0, pitch: .045, close: 1, x: 0, up: 0, lights: 0, open: 0 },
    { yaw: -.85, pitch: .17, close: 1, x: 0, up: 0, lights: 0, open: 0 },
    { yaw: -1.5 + Math.PI * -.55, pitch: .3, close: 1, x: 0, up: 0, lights: 0, open: 1 },
  ];
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);

  function open(host, hall, { facts, current }) {
    const canvas = host.querySelector('canvas'), tags = host.querySelector('.view'), parts = [...host.querySelectorAll('article')], calm = matchMedia('(prefers-reduced-motion: reduce)'), usd = Facts.usd;
    let raf = 0, at = 0, seen = false, active = -1, labels = [];
    const goal = () => { const r = host.getBoundingClientRect(), run = r.height - innerHeight; return run > 0 ? clamp(-r.top / run, 0, 1) * (STOPS.length - 1) : 0; };
    function draw() {
      raf = 0; if (!seen || !hall || calm.matches || document.hidden) return;
      const g = goal(), gap = g - at; at = Math.abs(gap) < .002 ? g : at + gap * .22; const i = Math.min(STOPS.length - 2, Math.floor(at)), t = ease(clamp((at - i - .2) / .6, 0, 1)), a = STOPS[i], b = STOPS[i + 1], k = Object.fromEntries(Object.keys(a).map(n => [n, mix(a[n], b[n], t)]));
      const wide = innerWidth >= 760, c = current(), now = Math.round(g); if (wide) { k.close *= .74; k.side = .17; } else k.close *= .96;
      if (now !== active) { active = now; parts.forEach((p, n) => p.classList.toggle('on', n === now)); }
      const shot = hall.film(canvas, c.id, k), U = facts(c).U, size = clamp(1 - Math.abs(at - 1) * 4, 0, 1) > .5;
      const want = shot && size ? [[shot.at(0, 0, shot.W / 2), U.len(c.len), 10], [shot.at(shot.L * .02, shot.H, 0), U.len(c.hgt), -36]] : [];
      while (labels.length < 2) { const d = document.createElement('div'); d.className = 'tag'; tags.append(d); labels.push(d); }
      labels.forEach((l, n) => { l.hidden = !want[n]; if (want[n]) { const [[x, y], text, dy] = want[n]; l.textContent = text; l.style.transform = `translate(${x}px,${y + dy}px) translateX(-50%)`; } });
      if (at !== g || !shot) wake();
    }
    const wake = () => { if (!raf && seen) raf = requestAnimationFrame(draw); };
    new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { at = goal(); wake(); } }).observe(host);
    addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); document.addEventListener('visibilitychange', wake);
    return {
      wake,
      text(c) {
        const { cost, fit, recalls, U, drive } = facts(c), n = Facts.short(c), set = (i, title, big, lines) => { const p = parts[i]; p.querySelector('h2').textContent = title; p.querySelector('b').textContent = big; p.querySelector('p').textContent = lines; };
        set(0, `Meet the ${n}`, `${c.hp} hp`, [c.engine, drive, c.range ? `${U.dist(c.range)} of range` : c.mpg ? `${U.mpg(c.mpg)} combined` : ''].filter(Boolean).join(', '));
        set(1, 'Its true size', U.len(c.len), `${U.len(c.wid)} wide and ${U.len(c.hgt)} tall. In a standard one-car garage: ${Facts.VERDICT[fit.level].toLowerCase()}.`);
        set(2, 'Its real cost', `${usd(cost.monthly)} a month`, `${usd(cost.total)} over ${cost.months} months, including ${['price', cost.dest != null && 'delivery', cost.tax != null && 'sales tax', 'loan interest', cost.fuel != null && Facts.hasFuel(c)].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1')}. Insurance is not included.`);
        set(3, 'Its safety record', c.stars ? `${c.stars} of 5 stars` : 'Not fully rated yet', `${c.stars ? 'Overall US government crash rating. ' : ''}${recalls}.`); wake();
      },
    };
  }
  return { open };
})();
