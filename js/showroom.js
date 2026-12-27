// The hall: light ring, columns, mirror floor, name screen, camera and motion.
const Showroom = (() => {
  const T = THREE, ICE = 0x9deeff;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - (1 - t) ** 3, inOut = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

  function open(host, { onFrame = () => {}, onTurn = () => {} } = {}) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    let ratio = Math.min(devicePixelRatio || 1, 2); gl.setPixelRatio(ratio);
    gl.outputEncoding = T.sRGBEncoding; gl.toneMapping = T.ACESFilmicToneMapping; gl.localClippingEnabled = true;
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
    host.prepend(gl.domElement);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 120), BG = 0x06080b;
    scene.background = new T.Color(BG).convertSRGBToLinear();

    // Reflections come from a small copy of the hall's lights.
    const room = new T.Scene(); room.background = new T.Color(.02, .024, .03);
    const glow = (geo, k, x, y, z, look) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: new T.Color(k * .93, k * .98, k), side: T.DoubleSide })); m.position.set(x, y, z); if (look) m.lookAt(0, .6, 0); room.add(m); };
    const halo = new T.RingGeometry(3.1, 3.9, 64); halo.rotateX(Math.PI / 2); glow(halo, 15, 0, 6, 0);
    glow(new T.CircleGeometry(2.6, 40).rotateX(Math.PI / 2), 1.7, 0, 6.2, 0);
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; glow(new T.PlaneGeometry(.35, 4.2), 5, Math.cos(a) * 11, 2.9, Math.sin(a) * 11, true); }
    glow(new T.PlaneGeometry(12, 1.6), 3.2, 0, 4, 10, true); glow(new T.PlaneGeometry(12, 1.6), 3.2, 0, 4, -10, true);
    glow(new T.PlaneGeometry(60, 60).rotateX(Math.PI / 2), .03, 0, -3, 0);
    const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .008).texture;

    const sun = new T.DirectionalLight(0xf2fbff, .75); sun.position.set(-1.5, 12, 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 20 }); scene.add(sun);

    // Mirror floor: softer with distance from the car, fading into the dark at the edge.
    const base = T.Reflector.ReflectorShader;
    const floor = new T.Reflector(new T.CircleGeometry(24, 64), { textureWidth: innerWidth < 760 ? 640 : 1024, textureHeight: innerWidth < 760 ? 640 : 1024, clipBias: .001, multisample: 2, shader: {
      uniforms: { ...T.UniformsUtils.clone(base.uniforms), dim: { value: 1 }, bg: { value: scene.background } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 at; void main(){ vUv = textureMatrix * vec4(position, 1.); at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float dim; uniform vec3 bg; varying vec4 vUv; varying vec2 at;
        void main(){ vec2 uv = vUv.xy / vUv.w; vec3 c = vec3(0.); float r = length(at), s = .0016 + .0002 * r, w = 0.;
          for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float k = 1. / (1. + float(i * i + j * j)); c += min(texture2D(tDiffuse, uv + vec2(float(i), float(j) * 1.8) * s).rgb, vec3(3.)) * k; w += k; }
          float edge = 1. - smoothstep(9., 23., r);
          vec3 pool = vec3(.045, .054, .064) * dim * exp(-r * r / 34.);
          gl_FragColor = vec4(mix(bg, c / w * .42 + pool + bg * .4, edge), 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` } });
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const shade = new T.Mesh(new T.CircleGeometry(12, 48), new T.ShadowMaterial({ opacity: .55 })); shade.rotation.x = -Math.PI / 2; shade.position.y = .002; shade.receiveShadow = true; scene.add(shade);

    // Lights you can see.
    const lit = (k = 1) => new T.MeshBasicMaterial({ color: new T.Color(.86 * k, .96 * k, k), toneMapped: false });
    const ring = new T.Mesh(new T.TorusGeometry(4.6, .045, 10, 160), lit()), ring2 = new T.Mesh(new T.TorusGeometry(6.4, .02, 8, 160), lit(.7));
    ring.rotation.x = ring2.rotation.x = Math.PI / 2; ring.position.y = 4.5; ring2.position.y = 5.3; scene.add(ring, ring2);
    const columns = [], colGeo = new T.BoxGeometry(.045, 5.2, .045);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, m = new T.Mesh(colGeo, lit()); m.position.set(Math.cos(a) * 13.5, 2.6, Math.sin(a) * 13.5); scene.add(m); columns.push(m); }

    // Platform: an edge light and a turntable scale.
    const deck = new T.Group(); deck.position.y = .006; scene.add(deck);
    const edgeM = new T.MeshBasicMaterial({ color: ICE, toneMapped: false, transparent: true, opacity: .95 });
    const rim = new T.Mesh(new T.RingGeometry(.994, 1, 200), edgeM), marks = []; rim.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 180; i++) { const a = i / 180 * Math.PI * 2, r = i % 15 ? .975 : .945; marks.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(a) * .987, 0, Math.sin(a) * .987); }
    const ticks = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(marks, 3)), new T.LineBasicMaterial({ color: ICE, transparent: true, opacity: .5, toneMapped: false }));
    deck.add(rim, ticks);

    // Name screen at the back of the hall, always behind the car.
    const nc = document.createElement('canvas'); nc.width = 2048; nc.height = 512;
    const nameTex = new T.CanvasTexture(nc); nameTex.encoding = T.sRGBEncoding; nameTex.anisotropy = 8;
    const screen = new T.Mesh(new T.PlaneGeometry(4, 1), new T.MeshBasicMaterial({ map: nameTex, transparent: true, toneMapped: false, depthWrite: false, opacity: 0 })); screen.renderOrder = -5; scene.add(screen);
    function write(text) {
      const x = nc.getContext('2d'); x.clearRect(0, 0, 2048, 512); x.fillStyle = '#e9fbff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      let s = 430; const set = () => { x.font = `600 ${s}px Saira, "Arial Narrow", sans-serif`; try { x.fontStretch = 'expanded'; } catch {} }; set();
      s = Math.min(s, s * 1980 / x.measureText(text).width); set(); x.fillText(text, 1024, 470); nameTex.needsUpdate = true;
    }

    // Scan line used when a car arrives.
    const beamTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); return new T.CanvasTexture(c); })();
    const makeScan = () => { const g = new T.Group(), p = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: ICE, map: beamTex, transparent: true, opacity: .32, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false })), l = new T.Mesh(new T.BoxGeometry(.02, .02, 1), new T.MeshBasicMaterial({ color: 0xe5fbff, toneMapped: false })); p.rotation.y = Math.PI / 2; p.position.y = .5; l.position.y = .01; g.add(p, l); return g; };

    let items = [], opt = { overlay: false, open: false, lights: false, measure: false, spin: true, row: false };
    let yaw = -.9, pitch = .13, zoom = 1, goal = { yaw: .72, pitch: .15 }, power = calm.matches ? 1 : 0, sun0 = 1, wide = 3.2, far = 14, lift = 0, target = new T.Vector3(0, .7, 0), closeUp = 1, focus = new T.Vector3(), aim = new T.Vector3();
    let raf = 0, last = 0, visible = true, dirty = true, rest = 0, slow = 0, tweens = [], label = '', drag = null;
    const v = new T.Vector3();

    const wake = () => { dirty = true; if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
    const tween = (sec, fn, curve = ease, wait = 0) => new Promise(done => { if (calm.matches) { fn(1); done(); wake(); return; } tweens.push({ at: -wait, sec, fn, curve, done }); wake(); });

    function place(jump) {
      const n = items.length; if (!n) return;
      const gap = .8, across = items.reduce((s, i) => s + (opt.row ? i.car.L : i.car.W) + gap, -gap), maxL = Math.max(...items.map(i => i.car.L)); let at = -across / 2;
      items.forEach(it => { const s = opt.row ? it.car.L : it.car.W, c = at + s / 2; at += s + gap; it.goal.set(opt.row && !opt.overlay ? c : (it.car.L - maxL) / 2, 0, opt.overlay || opt.row ? 0 : c); if (jump || it.fresh) { it.car.root.position.copy(it.goal); it.fresh = false; } });
    }

    // Distance at which every car fits the free part of the picture.
    function need(y, p, aspect, padX, padY) {
      const dir = new T.Vector3(-Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)), f = dir.clone().negate(), right = new T.Vector3(-f.z, 0, f.x).normalize(), up = new T.Vector3().crossVectors(right, f), th = Math.tan(cam.fov * Math.PI / 360);
      const bb = new T.Box3(); items.forEach(({ car, goal: g }) => { bb.expandByPoint(v.set(g.x - car.L / 2, 0, g.z - car.W / 2)); bb.expandByPoint(v.set(g.x + car.L / 2, car.H + (opt.open ? car.lift || 0 : 0), g.z + car.W / 2)); });
      const c = bb.isEmpty() ? new T.Vector3(0, .7, 0) : bb.getCenter(new T.Vector3()); let d = 6;
      items.forEach(({ car, goal: g }) => { for (const a of [-1, 1]) for (const h of [0, car.H + (opt.open ? car.lift || 0 : 0)]) for (const b of [-1, 1]) { v.set(g.x + a * car.L / 2, h, g.z + b * car.W / 2).sub(c); const z = v.dot(f); d = Math.max(d, Math.abs(v.dot(right)) / th / aspect / padX - z, Math.abs(v.dot(up)) / th / padY - z); } });
      return { dir, c, d };
    }

    function tick(t) {
      raf = 0; const gapMs = last ? t - last : 16, dt = Math.min(.05, gapMs / 1000); last = t; dirty = false;
      let busy = tweens.length > 0;
      tweens = tweens.filter(w => { w.at += dt; if (w.at < 0) return true; const k = Math.min(1, w.at / w.sec); w.fn(w.curve(k)); if (k === 1) w.done(); return k < 1; });
      const k = calm.matches ? 1 : 1 - Math.exp(-dt * 5.5), near = (a, b, e = .0006) => { if (Math.abs(b - a) < e) return b; busy = true; return mix(a, b, k); };
      rest = Math.max(0, rest - dt);
      if (opt.spin && !drag && !calm.matches && !opt.row) { busy = true; if (!rest) goal.yaw += dt * .13; }
      closeUp = near(closeUp, zoom); focus.set(near(focus.x, aim.x), near(focus.y, aim.y), 0); yaw = near(yaw, goal.yaw); pitch = near(pitch, goal.pitch);
      let shadows = false;
      for (const it of items) {
        const p = it.car.root.position, x0 = p.x; p.x = near(p.x, it.goal.x); p.z = near(p.z, it.goal.z); if (p.x !== x0) { it.car.roll?.(p.x - x0); shadows = true; } if (p.z !== it.goal.z) shadows = true;
        const o = near(it.open, opt.open ? 1 : 0), g = near(it.ghost, it.see ? 1 : 0), l = near(it.lamps, opt.lights ? 1 : 0);
        if (o !== it.open || g !== it.ghost || l !== it.lamps || it.stale) { Object.assign(it, { open: o, ghost: g, lamps: l, stale: false }); it.car.look({ open: o, ghost: g, lamps: l }); shadows = true; }
      }
      sun0 = near(sun0, opt.lights ? .22 : 1);
      if (shadows) gl.shadowMap.needsUpdate = true;
      frame(); light(); gl.render(scene, cam);
      onFrame(project, items, { yaw, busy });
      // Drop resolution on devices that can't keep up.
      if (gapMs > 45 && gapMs < 400) { if (++slow > 24 && ratio > 1) { ratio = Math.max(1, ratio * .75); slow = 0; gl.setPixelRatio(ratio); size(); } } else slow = Math.max(0, slow - 1);
      if ((busy || dirty) && visible && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function frame() {
      const W = host.clientWidth, H = host.clientHeight, phone = W < 760, n = need(yaw, pitch, W / H, phone ? .92 : .66, opt.open ? .72 : phone ? .74 : .62);
      const s = calm.matches ? 1 : .12; far = mix(far, n.d, s); target.lerp(n.c, s); if (Math.abs(far - n.d) > .004 || target.distanceTo(n.c) > .002) dirty = true;
      const d = far / closeUp, eye = v.copy(target).add(focus).clone(); cam.position.copy(eye).addScaledVector(n.dir, d); cam.position.y = Math.max(.12, cam.position.y); cam.lookAt(eye);
      cam.setViewOffset(W, H, 0, phone ? 0 : H * .035, W, H);
      const r = items.length ? Math.max(...items.map(i => Math.hypot(Math.abs(i.goal.x) + i.car.L / 2, Math.abs(i.goal.z) + i.car.W / 2))) + .55 : 3.2; wide = mix(wide, r, s); deck.scale.setScalar(wide);
      columns.forEach(c => { c.visible = -c.position.x * Math.sin(yaw) + c.position.z * Math.cos(yaw) < 6; }); // Keep the camera's side of the hall clear
      ring.visible = ring2.visible = cam.position.y < 4.3;
      const back = 7.5, width = Math.min(15, (d + back) * 2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * (phone ? .96 : .74));
      screen.position.set(target.x + Math.sin(yaw) * back, 0, target.z - Math.cos(yaw) * back); screen.rotation.y = -yaw; screen.scale.setScalar(width / 4); screen.position.y = width / 8 + (phone ? 1.1 : .55);
    }
    // Power runs 0 to 1 while the hall switches on, column by column.
    function light() {
      const p = power, dim = mix(.3, 1, (sun0 - .22) / .78), set = (m, on) => m.material.color.setRGB(.86 * on, .96 * on, on);
      set(ring, clamp((p - .45) * 4, 0, 1) * dim); set(ring2, clamp((p - .6) * 4, 0, 1) * .7 * dim);
      columns.forEach((c, i) => { const o = Math.min(i, 28 - i) / 14, on = clamp((p - o * .55) * 6, 0, 1); set(c, on * .8 * dim); });
      gl.toneMappingExposure = clamp(p * 1.3 - .3, .02, 1) * mix(.42, 1.12, (sun0 - .22) / .78); floor.material.uniforms.dim.value = p; sun.intensity = .75 * p * dim;
      edgeM.opacity = .95 * clamp(p * 2 - .6, 0, 1); ticks.material.opacity = .5 * clamp(p * 2 - .8, 0, 1);
    }
    const project = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * host.clientWidth, (1 - v.y) / 2 * host.clientHeight, v.z < 1]; };
    function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); wake(); }
    const sizer = new ResizeObserver(size); sizer.observe(host);
    const watcher = new IntersectionObserver(e => { visible = e[0].isIntersecting; wake(); }); watcher.observe(host);
    document.addEventListener('visibilitychange', wake);

    host.addEventListener('pointerdown', e => { if (e.target.closest('button,a,select,input')) return; drag = [e.clientX, e.clientY]; host.setPointerCapture(e.pointerId); });
    host.addEventListener('pointermove', e => { if (!drag) return; goal.yaw -= (e.clientX - drag[0]) * .007; goal.pitch = clamp(goal.pitch + (e.clientY - drag[1]) * .004, .015, 1.45); drag = [e.clientX, e.clientY]; rest = 5; onTurn(); wake(); });
    for (const n of ['pointerup', 'pointercancel']) host.addEventListener(n, () => { drag = null; });
    host.addEventListener('keydown', e => { if (e.target !== host) return; const m = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (!m) return; e.preventDefault(); goal.yaw += m[0]; goal.pitch = clamp(goal.pitch + m[1], .015, 1.45); rest = 5; onTurn(); wake(); });

    function arrive(it, wait) {
      const { car } = it, bar = makeScan(); if (calm.matches || !car.scan) return;
      bar.scale.set(1, car.H * 1.15, car.W * 1.25); scene.add(bar); car.scan(-99);
      tween(1.5, k => { const p = car.root.position, x = mix(p.x - car.L / 2 - .15, p.x + car.L / 2 + .15, k); car.scan(x); bar.position.set(x, 0, p.z); gl.shadowMap.needsUpdate = true; }, inOut, wait).then(() => { car.scan(null); scene.remove(bar); wake(); });
    }

    return {
      // list: [{ id, spec, paint, model? }]
      async cars(list) {
        const old = items; let fresh = 0;
        items = list.map(l => { const i = old.findIndex(o => o.id === l.id); if (i >= 0) return old.splice(i, 1)[0]; const car = l.model || CarBody.build(l.spec, l.paint); scene.add(car.root); const it = { id: l.id, car, goal: new T.Vector3(), open: 0, ghost: 0, lamps: 0, stale: true, fresh: true }; it.wait = .15 + .25 * fresh++; return it; });
        old.forEach(o => { scene.remove(o.car.root); o.car.dispose(); });
        list.forEach((l, i) => items[i].car.paint(l.paint)); this.set({});
        items.filter(i => i.wait).forEach(i => { arrive(i, i.wait); i.wait = 0; });
      },
      set(o) {
        Object.assign(opt, o); const bulk = i => i.car.L * i.car.H, small = Math.min(...items.map(bulk));
        // Laid over each other, the smallest car stays solid and the others turn see-through.
        items.forEach(i => { i.see = opt.overlay && items.length > 1 && bulk(i) > small; }); place(calm.matches); gl.shadowMap.needsUpdate = true; wake();
      },
      name(text) { if (text === label) return; label = text; const m = screen.material; tween(.2, k => { m.opacity = Math.min(m.opacity, .5 * (1 - k)); }).then(() => { write(text); tween(.7, k => { m.opacity = .5 * k; }); }); },
      rename() { write(label); wake(); },
      view(y, p) { const turn = Math.PI * 2; goal.yaw = y + Math.round((goal.yaw - y) / turn) * turn; goal.pitch = p; zoom = 1; aim.set(0, 0, 0); rest = 7; wake(); },
      // Close-up: x runs from nose (-1) to tail (1), up is in meters.
      shot(y, p, close = 1, x = 0, up = 0) { this.view(y, p); zoom = close; aim.set(x * (items[0]?.car.L || 4) / 2, up, 0); rest = 60; wake(); },
      start() { return tween(2.1, k => { power = k; }, t => t); },
      get options() { return opt; },
      // Small still of one car from one angle, drawn off screen.
      still(id, y, p, canvas) {
        const it = items.find(i => i.id === id); if (!it) return; const w = canvas.width, h = canvas.height, keep = items, o = it.goal.clone(), was = it.car.root.position.clone(), state = [opt, power, sun0];
        const rt = this.rt ??= new T.WebGLRenderTarget(w, h, { samples: 4, encoding: T.sRGBEncoding }); if (rt.width !== w) rt.setSize(w, h);
        const hide = [...keep.filter(i => i !== it).map(i => i.car.root), screen, deck, ...(p > 1 ? [ring, ring2] : [])], c2 = cam.clone(); hide.forEach(x => { x.visible = false; });
        it.goal.set(0, 0, 0); it.car.root.position.set(0, 0, 0); items = [it]; opt = { ...opt, open: false }; it.car.look({ open: 0, ghost: 0, lamps: 0 }); power = 1; sun0 = 1; light(); gl.shadowMap.needsUpdate = true;
        const n = need(y, p, w / h, .9, .8); c2.clearViewOffset(); c2.aspect = w / h; c2.updateProjectionMatrix(); c2.position.copy(n.c).addScaledVector(n.dir, n.d); c2.lookAt(n.c);
        gl.setRenderTarget(rt); gl.render(scene, c2); const px = new Uint8Array(w * h * 4); gl.readRenderTargetPixels(rt, 0, 0, w, h, px); gl.setRenderTarget(null);
        const x = canvas.getContext('2d'), im = x.createImageData(w, h); for (let r = 0; r < h; r++) im.data.set(px.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4); x.putImageData(im, 0, 0);
        hide.forEach(e => { e.visible = true; }); items = keep; it.goal.copy(o); it.car.root.position.copy(was); [opt, power, sun0] = state; it.car.look({ open: it.open, ghost: it.ghost, lamps: it.lamps }); light(); gl.shadowMap.needsUpdate = true; wake();
      },
      busy: () => tweens.length > 0,
    };
  }

  // A real 3D model (.glb) in place of the generic body, scaled to the listed length.
  function model(url, spec) {
    return new Promise((done, fail) => new T.GLTFLoader().load(url, g => {
      const root = new T.Group(), o = g.scene, L = spec.len * .0254, bb = new T.Box3().setFromObject(o), s = bb.getSize(new T.Vector3());
      if (s.z > s.x) o.rotation.y = Math.PI / 2; o.scale.multiplyScalar(L / Math.max(s.x, s.z)); bb.setFromObject(o); const c = bb.getCenter(new T.Vector3()); o.position.sub(new T.Vector3(c.x, bb.min.y, c.z));
      const mats = new Set(); o.traverse(m => { if (m.isMesh) { m.castShadow = true; mats.add(m.material); } }); root.add(o);
      done({ root, L, W: spec.wid * .0254, H: spec.hgt * .0254, fixedPaint: true, paint() {}, look({ ghost = 0 }) { mats.forEach(m => { m.opacity = 1 - ghost * .7; m.transparent = ghost > .01; }); }, dispose() { o.traverse(m => m.geometry?.dispose()); mats.forEach(m => m.dispose()); } });
    }, undefined, fail));
  }
  return { open, model };
})();
