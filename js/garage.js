// A see-through garage drawn at real size around the car, using the hall's renderer.
const Garage = (() => {
  const T = THREE, IN = .0254, TINT = [0xff6f61, 0xffc46b, 0xf1f3f3], EDGE = 0x5d6264; // Too small, tight, fits. Only a problem gets a color.

  // Where each car stands, in inches from the middle: nose in, a foot from the back wall when there is room, and the same space beside and between. Two cars that are too wide together stand door to door and reach through the walls.
  function spots(list, g, each) { const free = Math.max(0, each); let z = -Math.max(g.wid, list.reduce((s, c) => s + c.wid, 0)) / 2; return list.map(c => { const gap = Math.max(0, Math.min(12, (g.len - c.len) / 2)); z += free + c.wid / 2; const at = z; z += c.wid / 2; return { x: gap + c.len / 2 - g.len / 2, z: at }; }); }

  // The garage from straight above, back wall on top. `pics` are the cars from above, each with its size in meters and the nose to the left.
  const WALL = 5, n = v => +v.toFixed(1);
  function plan(g, list, pics, each) {
    const w = g.wid + WALL * 2, h = g.len + WALL * 2, jamb = (w - g.doorW) / 2, m = WALL / 2;
    const cars = pics.length ? spots(list, g, each).map((s, i) => { const [l, b] = pics[i].size.map(v => v / IN); return `<image href="${pics[i].src}" x="${n(-l / 2)}" y="${n(-b / 2)}" width="${n(l)}" height="${n(b)}" transform="translate(${n(w / 2 + s.z)} ${n(h / 2 + s.x)}) rotate(90)"/>`; }).join('') : '';
    return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="floor" d="M${m} ${m}H${w - m}V${h - m}H${m}Z"/><path class="door" d="M${jamb} ${h - m}H${w - jamb}"/>${cars}<path class="wall" d="M${jamb} ${h - m}H${m}V${m}H${w - m}V${h - m}H${w - jamb}"/></svg>`;
  }

  // x runs from the back wall (-) to the door (+); z across.
  function build(g, levels, spill) {
    const root = new T.Group(), L = g.len * IN, W = g.wid * IN, dw = Math.min(g.doorW, g.wid) * IN, dh = g.doorH * IN, H = Math.max(96, g.doorH + 12) * IN, made = [], walls = [];
    const add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); made.push(geo, mat); root.add(m); return m; };
    const glow = color => new T.MeshBasicMaterial({ color, toneMapped: false }), pane = o => new T.MeshBasicMaterial({ color: 0xc9cdce, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, toneMapped: false });
    const bar = (sx, sy, sz, color, x, y, z) => add(new T.BoxGeometry(sx, sy, sz), glow(color), x, y, z), t = .025;
    add(new T.PlaneGeometry(L, W).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x26292a, roughness: .9, metalness: 0, envMapIntensity: .3 }), 0, 0, 0);
    // Walls name the direction they face, so the ones nearest the camera can be hidden.
    const wall = (geo, x, y, z, nx, nz) => walls.push([add(geo, pane(.13), x, y, z), nx, nz]);
    wall(new T.PlaneGeometry(W, H).rotateY(Math.PI / 2), -L / 2, H / 2, 0, -1, 0);
    wall(new T.PlaneGeometry(L, H), 0, H / 2, -W / 2, 0, -1); wall(new T.PlaneGeometry(L, H), 0, H / 2, W / 2, 0, 1);
    const cheek = (W - dw) / 2; if (cheek > .01) for (const s of [-1, 1]) add(new T.PlaneGeometry(cheek, H).rotateY(Math.PI / 2), pane(.1), L / 2, H / 2, s * (dw + cheek) / 2);
    add(new T.PlaneGeometry(dw, H - dh).rotateY(Math.PI / 2), pane(.1), L / 2, (H + dh) / 2, 0);
    const length = TINT[levels[0]], door = TINT[Math.min(levels[1], levels[2])], width = TINT[levels[3]];
    for (const s of [-1, 1]) { bar(L, t, t, length, 0, .012, s * W / 2); bar(t, dh, t * 1.6, door, L / 2, dh / 2, s * dw / 2); bar(t * .5, H, t * .5, EDGE, -L / 2, H / 2, s * W / 2); bar(L, t * .5, t * .5, EDGE, 0, H, s * W / 2); }
    bar(t, t, W, width, -L / 2, .012, 0); bar(t, t * 1.6, dw, door, L / 2, dh, 0); bar(t * .5, t * .5, W, EDGE, -L / 2, H, 0); bar(t * .5, t * .5, W, EDGE, L / 2, H, 0);
    if (spill > 0) add(new T.PlaneGeometry(spill, W).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: TINT[0], transparent: true, opacity: .35, depthWrite: false, toneMapped: false }), L / 2 + spill / 2, .02, 0);
    made.forEach(m => m.color?.convertSRGBToLinear()); // Both rooms draw in light, not in screen colors
    return { root, L, W, H, dh, dw, face(yaw) { for (const [m, nx, nz] of walls) m.visible = -Math.sin(yaw) * nx + Math.cos(yaw) * nz < .05; }, dispose: () => made.forEach(x => x.dispose()) };
  }

  // host holds the canvas; onDraw(project, scene) places the labels.
  function open(host, hall, onDraw) {
    const canvas = host.querySelector('canvas'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    let box = null, cars = [], yaw = -.62, pitch = .42, drive = 1, raf = 0, last = 0, seen = false, drag = null, tries = 0;
    const draw = t => {
      raf = 0; if (!box || !seen || document.hidden) return; const dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t; if (drive < 1) drive = calm.matches ? 1 : Math.min(1, drive + dt / 1.5);
      const e = 1 - (1 - drive) ** 3; box.face(yaw);
      const project = hall.stage(canvas, { extra: box.root, yaw, pitch, size: [box.L, box.W, box.H], spots: cars.map(c => ({ id: c.id, x: c.x + (1 - e) * 7, z: c.z })) });
      if (project) { tries = 0; onDraw(project, { box, cars, moving: drive < 1 }); } else if (++tries < 200) { wake(); return; } // The car may still be loading
      if (drive < 1) wake();
    };
    const wake = () => { if (!raf) { raf = requestAnimationFrame(draw); } };
    new IntersectionObserver(e => { const was = seen; seen = e[0].isIntersecting; last = 0; if (seen && !was) { wake(); } }, { threshold: .05 }).observe(host);
    new ResizeObserver(() => wake()).observe(host); document.addEventListener('visibilitychange', wake);
    host.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; host.setPointerCapture(e.pointerId); });
    host.addEventListener('pointermove', e => { if (!drag) return; yaw += (e.clientX - drag[0]) * .007; pitch = Math.min(1.5, Math.max(.05, pitch + (e.clientY - drag[1]) * .005)); drag = [e.clientX, e.clientY]; wake(); });
    for (const n of ['pointerup', 'pointercancel']) host.addEventListener(n, () => { drag = null; });
    host.addEventListener('keydown', e => { const m = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (!m) return; e.preventDefault(); yaw += m[0]; pitch = Math.min(1.5, Math.max(.05, pitch + m[1])); wake(); });
    return {
      show(list, g, result, enter) {
        box?.dispose(); const longest = Math.max(...list.map(c => c.len)); box = build(g, result.checks.map(c => c[0]), Math.max(0, longest - g.len) * IN);
        cars = spots(list, g, result.each).map((s, i) => { const c = list[i]; return { id: c.id, c, x: s.x * IN, z: s.z * IN, L: c.len * IN, W: c.wid * IN, H: c.hgt * IN }; });
        if (enter) { drive = 0; last = 0; } tries = 0; wake();
      },
      wake,
    };
  }
  return { open, plan };
})();
