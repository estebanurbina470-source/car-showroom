// The hall for drawn cars: a round dark room with a finned wall, a line of green light at its foot, a polished floor, the name in lights, camera and motion.
const Showroom = (() => {
  const T = THREE, ICE = 0xffffff, ROOT = new URL('../', document.currentScript.src).href;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ease = t => 1 - (1 - t) ** 3, inOut = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

  function open(host, { onFrame = () => {}, onTurn = () => {} } = {}) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    let ratio = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.75 : 2); gl.setPixelRatio(ratio);
    gl.outputEncoding = T.sRGBEncoding; gl.localClippingEnabled = true;
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
    host.prepend(gl.domElement);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 120), BG = 0x040505;
    scene.background = new T.Color(BG).convertSRGBToLinear();

    // The same room as the pictures on the other pages: upright fins lit from above, tall light tubes between some of them, green light at the foot.
    const ROOM = 12.5, FINS = 336, TUBES = 4, turn = { value: 0 }, eye = { value: new T.Vector3() };
    // Reflections come from a small copy of it, lit like a photo studio: one large soft lamp overhead, and a ring of soft light at window height that is brightest toward the four corners, so the sides carry one long highlight from wherever you look.
    const room = new T.Scene(), lamp = (w, h, f) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; const m = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * w + i) * 4; m.data[p] = m.data[p + 1] = m.data[p + 2] = 255 * f(i / w, 1 - j / (h - 1)); m.data[p + 3] = 255; } x.putImageData(m, 0, 0); return new T.CanvasTexture(c); };
    const put = (geo, y, k, c, map = null) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide, map, color: new T.Color(k * c[0], k * c[1], k * c[2]), ...(map && { blending: T.AdditiveBlending, depthWrite: false }) })); m.position.y = y; room.add(m); }, tube = (r, h) => new T.CylinderGeometry(r, r, h, 96, 1, true);
    put(new T.SphereGeometry(40, 32, 24), 0, .012, [1, 1, 1]); put(tube(ROOM, 4.6), 2.3, .034, [1, .92, .83]); put(tube(ROOM - .2, .07), .05, 1.6, [.06, 1, .52]); put(new T.CircleGeometry(ROOM, 48).rotateX(Math.PI / 2), -.02, .022, [1, 1, 1]);
    put(new T.PlaneGeometry(7.5, 3.4).rotateX(Math.PI / 2), 4.6, 9, [.98, .99, 1], lamp(128, 64, (x, y) => smooth(0, .2, Math.min(x, 1 - x)) * smooth(0, .3, Math.min(y, 1 - y)))); put(tube(9.5, 1.5), 1.9, 5.4, [.97, .985, 1], lamp(512, 64, (x, y) => (.22 + .78 * Math.sin(x * Math.PI * 4) ** 2) * smooth(0, .3, y) * smooth(1, .6, y)));
    { const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .004).texture; pm.dispose(); }

    const sun = new T.DirectionalLight(0xf2fbff, .75); sun.position.set(-1.5, 12, 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 20 }); scene.add(sun);

    // Polished concrete: faint clouds in its tone, more mirror at low angles. A mirror image is sharp where a tire or the wall touches the floor and softens the higher up it goes.
    const base = T.Reflector.ReflectorShader, foot = { value: new T.Vector4(0, 0, 2.3, .95) }, frameSize = { value: new T.Vector2(1, 1) };
    const floor = new T.Reflector(new T.CircleGeometry(60, 96), { textureWidth: innerWidth < 760 ? 640 : 1024, textureHeight: innerWidth < 760 ? 640 : 1024, clipBias: .001, multisample: 4, type: T.HalfFloatType, shader: {
      uniforms: { ...T.UniformsUtils.clone(base.uniforms), dim: { value: 1 }, green: { value: 1 }, turn, foot, frameSize, eye },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 at; void main(){ vUv = textureMatrix * vec4(position, 1.); at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float dim, green, turn; uniform vec2 frameSize; uniform vec3 eye; uniform vec4 foot; varying vec4 vUv; varying vec2 at;
        float dot1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float wave(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(dot1(i), dot1(i + vec2(1., 0.)), f.x), mix(dot1(i + vec2(0., 1.)), dot1(i + 1.), f.x), f.y); }
        void main(){
          vec2 q = mat2(cos(turn), sin(turn), sin(turn), -cos(turn)) * at + 40., uv = vUv.xy / vUv.w; float r = length(at), cloud = wave(q * .6) * .5 + wave(q * 1.4 + 7.) * .3 + wave(q * 3.3 + 3.) * .2;
          vec3 v = normalize(eye - vec3(at.x, 0., -at.y)); float back = smoothstep(-.1, .4, dot(vec2(at.x, -at.y) / max(r, .01), -normalize(v.xz))), near = min(length(max(abs(vec2(at.x, -at.y) - foot.xy) - foot.zw, 0.)), mix(9., max(0., ROOMf - r), back)), high = min(near * v.y / max(.05, length(v.xz)) * 2.2, 1.4);
          vec2 wide = (vec2(.0009, .0014) + vec2(.0085, .024) * high) * (.7 + .6 * cloud) * vec2(frameSize.y / frameSize.x, 1.); float lod = max(0., log2(wide.y * TEXf / 3.)), spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, w = 0.; vec3 c = vec3(0.);
          for (int i = 0; i < 14; i++) { float k = (float(i) + .5) / 14., t = spin + float(i) * 2.39996, g = 1.25 - k; c += min(texture2DLodEXT(tDiffuse, uv + vec2(cos(t), sin(t)) * sqrt(k) * wide, lod).rgb, vec3(4.)) * g; w += g; }
          vec3 stone = vec3(.0125, .0128, .013) * (.6 + .8 * cloud) + vec3(.040, .0405, .041) * (.7 + .6 * cloud) * dim * exp(-r * r / 40.) + vec3(.003, .10, .048) * green * back * exp((min(r, ROOMf) - ROOMf) * 1.7);
          gl_FragColor = vec4(stone + c / w * (.05 + .95 * pow(1. - clamp(v.y, 0., 1.), 5.)) * (.8 + .4 * cloud), 1.);
        }`.replaceAll('ROOMf', ROOM.toFixed(2)).replace('TEXf', (innerWidth < 760 ? 640 : 1024).toFixed(1)) } });
    Object.assign(floor.material.uniforms, { turn, foot, frameSize, eye });
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const shade = new T.Mesh(new T.CircleGeometry(12, 48), new T.ShadowMaterial({ opacity: .55 })); shade.rotation.x = -Math.PI / 2; shade.position.y = .002; shade.receiveShadow = true; scene.add(shade);

    // A photo of the car stands in the hall: the floor mirrors it, and a soft shadow holds it down. The photo itself is drawn on top by trip.js, so its colors stay true.
    const guests = new T.Group(); guests.visible = false; scene.add(guests);
    const stain = (() => {
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 640; c.height = 320; const box = (l, w, blur, a) => { x.filter = `blur(${blur}px)`; x.fillStyle = `rgba(0,0,0,${a})`; x.beginPath(); x.roundRect(320 - l * 50, 160 - w * 50, l * 100, w * 100, 40); x.fill(); };
      box(4.7, 2.0, 30, .75); box(4.3, 1.72, 13, .8); x.filter = 'blur(5px)'; x.fillStyle = '#000'; for (const a of [-1.345, 1.345]) for (const b of [-.8, .8]) { x.beginPath(); x.ellipse(320 + a * 100, 160 + b * 100, 26, 15, 0, 0, 7); x.fill(); }
      const m = new T.Mesh(new T.PlaneGeometry(6.4, 3.2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, color: 0 })); m.position.y = .008; m.visible = false; scene.add(m); return m;
    })();

    // Looking between two fins, the view line meets the next fin's side or the panel behind, so the wall has real depth as the camera moves.
    const wallM = new T.ShaderMaterial({ side: T.BackSide, uniforms: { k: { value: 1 }, green: { value: 1 }, turn, eye }, vertexShader: 'varying vec3 at; void main(){ at = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }', fragmentShader: `uniform float k, green, turn; uniform vec3 eye; varying vec3 at;
      void main(){
        const float R = ${ROOM.toFixed(2)}, P = ${(Math.PI * 2 * ROOM / FINS).toFixed(5)}, W = .112, D = .24; float a = atan(at.z, at.x), b = a - turn, s = b * R + (W + P) * .5, x = mod(s, P), h = at.y, py = fwidth(h), px = min(length(vec2(dFdx(at.x), dFdx(at.z))) + length(vec2(dFdy(at.x), dFdy(at.z))), P);
        vec3 v = normalize(at - eye), out1 = vec3(cos(a), 0., sin(a)), along = vec3(-sin(a), 0., cos(a)); float t = dot(v, along) / max(.05, dot(v, out1)), hit = max(0., t > 0. ? (P - x) / max(t, .0001) : (W - x) / min(t, -.0001)), side = step(hit, D);
        float front = smoothstep(0., px, x) * (1. - smoothstep(W - px, W, x)), far = smoothstep(.35, 1., px / P), deep = mix(.05, .55 * (1. - hit / D * .75), side), face = mix(mix(deep, 1., front), .55, far);
        float lamp = smoothstep(4.62, 3.9, h) * (.34 + .66 * exp((h - 3.9) * .5)), q = (fract(b / 6.28318 * ${TUBES}.) - .5) * 6.28318 / ${TUBES}. * R, by = exp(-abs(q) * 3.4) * smoothstep(4.6, 4.4, h);
        vec3 c = vec3(.0016) + face * (vec3(.060, .0545, .0485) * lamp + vec3(.15, .138, .12) * by + vec3(.002, .034, .017) * green * exp(-h * 3.4));
        c = mix(c, vec3(4.4, 4.05, 3.6), (1. - smoothstep(.024, .024 + px, abs(q))) * step(.07, h) * step(h, 4.55)); c *= mix(.06, 1., smoothstep(4.66, 4.6, h));
        c = mix(c, vec3(1., 3.9, 2.35) * green, smoothstep(.012, .012 + py, h) * (1. - smoothstep(.05, .05 + py, h))); gl_FragColor = vec4(c * k, 1.); }` });
    const wall = new T.Mesh(new T.CylinderGeometry(ROOM, ROOM, 9, 192, 1, true), wallM); wall.position.y = 4.5; scene.add(wall);

    // The name in lights, always behind the car.
    const nc = document.createElement('canvas'); nc.width = 2048; nc.height = 512;
    const nameTex = new T.CanvasTexture(nc); nameTex.encoding = T.sRGBEncoding; nameTex.anisotropy = 8;
    const screen = new T.Mesh(new T.PlaneGeometry(4, 1), new T.MeshBasicMaterial({ map: nameTex, transparent: true, depthWrite: false, opacity: 0 })); screen.renderOrder = -5; scene.add(screen);
    function write(text) {
      const x = nc.getContext('2d'); x.clearRect(0, 0, 2048, 512); x.fillStyle = '#d9dcda'; x.shadowColor = '#fff0d8b0'; x.shadowBlur = 46; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      let s = 380; const set = () => { x.font = `800 ${s}px Overpass, Arial, sans-serif` }; set();
      s = Math.min(s, s * 1860 / x.measureText(text).width); set(); x.fillText(text, 1024, 420); nameTex.needsUpdate = true;
    }

    // The picture is drawn with real light levels first, then bright parts spill over a little, like in a camera.
    const half = { type: T.HalfFloatType }, full = new T.WebGLRenderTarget(4, 4, { ...half, samples: 4 }), small = [0, 1, 2, 3].map(() => new T.WebGLRenderTarget(4, 4, half)), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(); quad.frustumCulled = false; qs.add(quad);
    const pass = (u, f) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 p; uniform sampler2D t; ' + f });
    const pick = pass({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform vec2 d; vec3 hot(vec2 q){ vec3 c = min(texture2D(t, q).rgb, vec3(12.)); return c * smoothstep(1.7, 3.8, max(c.r, max(c.g, c.b))); } void main(){ gl_FragColor = vec4((hot(p + d) + hot(p - d) + hot(p + vec2(d.x, -d.y)) + hot(p + vec2(-d.x, d.y))) / 4., 1.); }'), blur = pass({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform vec2 d; void main(){ vec3 c = texture2D(t, p).rgb * .1964; for (int i = 1; i < 5; i++) { float k = i == 1 ? .1747 : i == 2 ? .1209 : i == 3 ? .0655 : .0405; c += (texture2D(t, p + d * float(i)).rgb + texture2D(t, p - d * float(i)).rgb) * k; } gl_FragColor = vec4(c, 1.); }');
    const final = pass({ t: { value: full.texture }, a: { value: small[0].texture }, b: { value: small[2].texture }, power: { value: 1 }, srgb: { value: 1 } }, `uniform sampler2D a, b; uniform float power, srgb;
      vec3 film(vec3 v){ v = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * v; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * v, 0., 1.); }
      void main(){ vec3 c = texture2D(t, p).rgb + texture2D(a, p).rgb * .22 + texture2D(b, p).rgb * .3; vec2 q = p - .5; c = film(c * power / .6 * (1. - .55 * dot(q, q))); c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.; gl_FragColor = vec4(c, 1.); }`);
    // The mirror image is copied without its over-bright dots, so the softened versions the floor shows stay clean.
    { const look = floor.onBeforeRender, raw = floor.getRenderTarget(), tidy = pass({ t: { value: raw.texture } }, 'void main(){ gl_FragColor = vec4(clamp(texture2D(t, p).rgb, 0., 6.), 1.); }'), soft = new T.WebGLRenderTarget(raw.width, raw.height, { ...half, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); floor.material.uniforms.tDiffuse.value = soft.texture;
      floor.onBeforeRender = (...a) => { guests.visible = true; look(...a); guests.visible = false; const to = gl.getRenderTarget(), on = gl.shadowMap.enabled; gl.shadowMap.enabled = false; quad.material = tidy; gl.setRenderTarget(soft); gl.render(qs, flat); gl.shadowMap.enabled = on; gl.setRenderTarget(to); }; }
    let exposure = 1;
    function draw(camera, w, h, out = null) { // w, h in real pixels, drawn into the lower left of the canvas, or into out
      w = Math.max(8, Math.floor(w)); h = Math.max(8, Math.floor(h)); if (full.width !== w || full.height !== h) { full.setSize(w, h); small.forEach((s, i) => s.setSize(Math.max(2, w >> (i < 2 ? 2 : 4)), Math.max(2, h >> (i < 2 ? 2 : 4)))); }
      const go = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(qs, flat); }; eye.value.copy(camera.position); gl.setRenderTarget(full); gl.render(scene, camera);
      const auto = gl.shadowMap.enabled; gl.shadowMap.enabled = false; pick.uniforms.t.value = full.texture; pick.uniforms.d.value.set(1 / w, 1 / h); go(pick, small[0]);
      for (const [i, j] of [[0, 1], [2, 3]]) { const { width: sw, height: sh } = small[i]; blur.uniforms.t.value = small[0].texture; blur.uniforms.d.value.set(1.2 / sw, 0); go(blur, small[j]); blur.uniforms.t.value = small[j].texture; blur.uniforms.d.value.set(0, 1.2 / sh); go(blur, small[i]); }
      final.uniforms.power.value = exposure; const r = gl.getPixelRatio(); if (!out) { gl.setRenderTarget(null); gl.setViewport(0, 0, w / r, h / r); } go(final, out); if (!out) gl.setViewport(0, 0, gl.domElement.width / r, gl.domElement.height / r); gl.setRenderTarget(null); gl.shadowMap.enabled = auto;
    }

    const LENS = 28; let trip = null, from = null, look = 0, lean = [0, 0, 0];
    let items = [], opt = { overlay: false, open: false, lights: false, measure: false, spin: true, row: false, xray: false, aid: '', side: 0, seat: '' };
    let yaw = -.9, pitch = .06, zoom = 1, goal = { yaw: .72, pitch: .085 }, power = calm.matches ? 1 : 0, sun0 = 1, shift = 0, far = 14, lift = 0, target = new T.Vector3(0, .7, 0), closeUp = 1, focus = new T.Vector3(), aim = new T.Vector3();
    let turned = 0, stale = false, raf = 0, last = 0, ticking = false, visible = true, idle = false, dirty = true, rest = 0, slow = 0, tweens = [], label = '', drag = null;
    const v = new T.Vector3(), sm = new T.Matrix4();

    const wake = () => { dirty = true; if (!raf && visible && !idle && !document.hidden) { if (!ticking) last = 0; raf = requestAnimationFrame(tick); } };
    const tween = (sec, fn, curve = ease, wait = 0) => new Promise(done => { if (calm.matches || !visible) { fn(1); done(); wake(); return; } tweens.push({ at: -wait, sec, fn, curve, done }); wake(); });

    function place(jump) {
      const n = items.length; if (!n) return;
      const gap = .8, across = items.reduce((s, i) => s + (opt.row ? i.car.L : i.car.W) + gap, -gap), maxL = Math.max(...items.map(i => i.car.L)); let at = -across / 2;
      items.forEach(it => { const s = opt.row ? it.car.L : it.car.W, c = at + s / 2; at += s + gap; it.goal.set(opt.row && !opt.overlay ? c : (it.car.L - maxL) / 2, 0, opt.overlay || opt.row ? 0 : c); if (jump || it.fresh) { it.car.root.position.copy(it.goal); it.fresh = false; } });
    }

    // Distance at which every car fits the free part of the picture.
    function need(y, p, aspect, padX, padY) {
      const dir = new T.Vector3(-Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)), f = dir.clone().negate(), right = new T.Vector3(-f.z, 0, f.x).normalize(), up = new T.Vector3().crossVectors(right, f), th = Math.tan(LENS * Math.PI / 360);
      const bb = new T.Box3(); items.forEach(({ car, goal: g }) => { bb.expandByPoint(v.set(g.x - car.L / 2, 0, g.z - car.W / 2)); bb.expandByPoint(v.set(g.x + car.L / 2, car.H + (opt.open ? car.lift || 0 : 0), g.z + car.W / 2)); });
      const c = bb.isEmpty() ? new T.Vector3(0, .7, 0) : bb.getCenter(new T.Vector3()); let d = 6;
      items.forEach(({ car, goal: g }) => { for (const a of [-1, 1]) for (const h of [0, car.H + (opt.open ? car.lift || 0 : 0)]) for (const b of [-1, 1]) { v.set(g.x + a * car.L / 2, h, g.z + b * car.W / 2).sub(c); const z = v.dot(f); d = Math.max(d, Math.abs(v.dot(right)) / th / aspect / padX - z, Math.abs(v.dot(up)) / th / padY - z); } });
      return { dir, c, d };
    }

    // Whatever wakes the hall while it is drawing keeps its clock running, so slow devices stay in time.
    function tick(t) { ticking = true; beat(t); ticking = false; }
    function beat(t) {
      raf = 0; const gapMs = last ? t - last : 16, dt = Math.min(.25, gapMs / 1000); last = t; dirty = false;
      let busy = tweens.length > 0;
      tweens = tweens.filter(w => { w.at += dt; if (w.at < 0) return true; const k = Math.min(1, w.at / w.sec); w.fn(w.curve(k)); if (k === 1) w.done(); return k < 1; });
      const k = calm.matches ? 1 : 1 - Math.exp(-dt * 5.5), near = (a, b, e = .0006) => { if (Math.abs(b - a) < e) return b; busy = true; return mix(a, b, k); };
      rest = Math.max(0, rest - dt);
      if (opt.spin && !trip && !drag && !calm.matches && !opt.row && turned < Math.PI * 2) { busy = true; if (!rest) { goal.yaw += dt * .13; turned += dt * .13; } } // One full turn, then the picture rests to save battery
      closeUp = near(closeUp, zoom); focus.set(near(focus.x, aim.x), near(focus.y, aim.y), 0); yaw = near(yaw, goal.yaw); pitch = near(pitch, goal.pitch);
      let shadows = false;
      for (const it of items) {
        const p = it.car.root.position, x0 = p.x; p.x = it.drive ? it.goal.x + it.drive : near(p.x, it.goal.x); p.z = near(p.z, it.goal.z); if (p.x !== x0) { it.car.roll?.(p.x - x0); shadows = true; } if (p.z !== it.goal.z) shadows = true;
        const o = trip ? trip.open : near(it.open, opt.open ? 1 : 0), g = trip ? trip.ghost : near(it.ghost, it.see || opt.xray ? 1 : 0), l = near(it.lamps, trip ? Math.max(trip.lamps, it.beam || 0) : opt.lights ? 1 : it.beam || 0), aid = trip ? trip.aid : opt.aid; if (it.aid !== aid) { it.aid = aid; it.stale = true; }
        if (o !== it.open || g !== it.ghost || l !== it.lamps || it.stale) { Object.assign(it, { open: o, ghost: g, lamps: l, stale: false }); it.car.look({ open: o, ghost: g, lamps: l, works: !!opt.xray || !!trip?.works, aid }); shadows = true; }
      }
      sun0 = near(sun0, trip ? trip.sun : opt.lights ? .22 : 1); ruled = near(ruled, (trip ? trip.measure : opt.measure) ? 1 : 0, .004); streaks(dt); if (from) { from.k -= dt / .7; busy = true; if (from.k <= 0) from = null; } if (trip && !drag && look && (trip.inside || trip.rush > .02)) look = near(Math.atan2(Math.sin(look), Math.cos(look)), 0);
      if (shadows) { gl.shadowMap.needsUpdate = true; stand(); }
      if (stale) resize(); frame(dt); stay(dt); measure(); light(); draw(cam, gl.domElement.width, gl.domElement.height);
      onFrame(project, items, { yaw, busy, eye: cam.position });
      // Drop resolution on devices that can't keep up.
      if (gapMs > 45 && gapMs < 400) { if (++slow > 24 && ratio > 1) { ratio = Math.max(1, ratio * .75); slow = 0; size(); } } else slow = Math.max(0, slow - 1);
      if ((busy || dirty) && !raf && visible && !idle && !document.hidden) raf = requestAnimationFrame(tick);
    }
    // Thin lines that measure each car: along its side, across its end and up to its roof.
    const ink = new T.MeshBasicMaterial({ color: new T.Color(.55, .60, .575), transparent: true, depthWrite: false }), rule = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), ink, 36); let ruled = 0; rule.frustumCulled = rule.visible = false; scene.add(rule);
    function measure() {
      rule.visible = ruled > .01; ink.opacity = ruled; if (!rule.visible) return; let n = 0; const t = .011, k = .18, s = Math.cos(yaw) >= 0 ? 1 : -1, e = Math.sin(yaw) >= 0 ? -1 : 1;
      for (const { car: { L, W, H, root: { position: p } } } of items.slice(0, 4)) { const z = s * (W / 2 + .3), x = e * (L / 2 + .3), q = -e * (L / 2 + .22);
        for (const [a, b, c, l, h, w] of [[0, .01, z, L, t, t], [-L / 2, .01, z, t, t, k], [L / 2, .01, z, t, t, k], [x, .01, 0, t, t, W], [x, .01, -W / 2, k, t, t], [x, .01, W / 2, k, t, t], [q, H / 2, 0, t, H, t], [q, H, 0, k, t, t], [q, .01, 0, k, t, t]]) rule.setMatrixAt(n++, sm.makeScale(l, h, w).setPosition(p.x + a, b, p.z + c)); }
      rule.count = n; rule.instanceMatrix.needsUpdate = true;
    }
    // Where the cars stand on the floor, for the mirror image.
    function stand() { const b = [9, 9, -9, -9]; for (const { car } of items) { const p = car.root.position; b[0] = Math.min(b[0], p.x - car.L / 2); b[1] = Math.min(b[1], p.z - car.W / 2); b[2] = Math.max(b[2], p.x + car.L / 2); b[3] = Math.max(b[3], p.z + car.W / 2); } if (items.length) foot.value.set((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2 - .1, (b[3] - b[1]) / 2 - .08); }
    // Sitting inside: the camera stays at the driver's or a passenger's eyes and only turns.
    let sit = 0;
    function inside() {
      const it = items[0], e = opt.seat && items.length === 1 && it?.car.eyes?.[opt.seat], W = host.clientWidth, H = host.clientHeight; if (!e) { if (sit) { sit = 0; items.forEach(o => o.car.sit?.(false)); cam.fov = LENS; cam.near = .1; cam.updateProjectionMatrix(); } return false; }
      if (!sit) { sit = 1; cam.near = .03; it.car.sit(true); } const lens = W < H ? 86 : 68; if (cam.fov !== lens) { cam.fov = lens; cam.updateProjectionMatrix(); }
      const r = it.car.root.position; cam.position.set(r.x + e[0], e[1], r.z + e[2]); cam.lookAt(cam.position.x + Math.sin(yaw) * Math.cos(pitch), cam.position.y - Math.sin(pitch), cam.position.z - Math.cos(yaw) * Math.cos(pitch));
      cam.setViewOffset(W, H, W * (W < 760 ? 0 : opt.side), 0, W, H); screen.visible = false; return true;
    }
    // Streaks of green light rush past while the camera moves, and one soft light runs along the body.
    const SN = 46, streak = new T.InstancedMesh(new T.BoxGeometry(1, .012, .012), new T.MeshBasicMaterial({ color: new T.Color(.16, 1.5, .85), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }), SN), seeds = Array.from({ length: SN }, (_, i) => ({ x: (i * 7.31) % 26 - 13, y: .03 + ((i * 3.7) % 10) / 10 * 2.6, z: (i % 2 ? 1 : -1) * (1.9 + ((i * 5.13) % 10) / 10 * 4.4), l: 1.2 + (i * 1.7) % 3.4, v: 5 + (i * 2.3) % 7 })); streak.frustumCulled = false; streak.visible = false; scene.add(streak);
    const sweep = new T.PointLight(0xdffcf0, 0, 7, 2); scene.add(sweep); let rush = 0;
    function streaks(dt) {
      rush = mix(rush, trip ? trip.rush : 0, 1 - Math.exp(-dt * 4)); if (rush < .004) rush = 0; streak.visible = rush > 0 && !trip?.inside; streak.material.opacity = rush * .75; if (rush) dirty = true;
      if (streak.visible) { seeds.forEach((s, i) => { s.x += s.v * dt * (.4 + rush); if (s.x > 14) s.x -= 28; sm.makeScale(s.l * (.5 + rush), 1, 1).setPosition(s.x, s.y, s.z); streak.setMatrixAt(i, sm); }); streak.instanceMatrix.needsUpdate = true; }
      const L = items[0]?.car.L || 4; sweep.intensity = trip ? trip.inside ? .55 * (1 - trip.open) : 1.6 * rush : 0; if (trip?.inside) sweep.position.set(items[0]?.car.root.position.x || 0, 1.35, 0); else sweep.position.set(Math.sin(last * .0011) * L * .7, 2.1, 1.9);
    }
    const p3 = new T.Vector3(), a3 = new T.Vector3();
    function riding() {
      if (!trip || items.length !== 1) return false; const W = host.clientWidth, H = host.clientHeight, it = items[0], phone = W < 760, k = from ? ease(clamp(from.k, 0, 1)) : 0; p3.set(...trip.pos); a3.set(...trip.aim); const lag = it.car.root.position.x * trip.follow * (1 - (trip.stand || 0)); p3.x += lag; a3.x += lag;
      if (trip.stand) { const o = p3.clone().sub(a3), t = trip.stand; o.applyAxisAngle(cam.up, t * (.36 * Math.tanh(look / .36) + lean[0])); o.y += t * lean[1] * o.length(); o.multiplyScalar(1 + t * lean[2]); p3.copy(a3).add(o); if (p3.y < .25) p3.y = .25; }
      if (look && !(trip.stand > .5)) { const o = trip.inside ? a3.clone().sub(p3) : p3.clone().sub(a3); o.applyAxisAngle(cam.up, look); if (trip.inside) a3.copy(p3).add(o); else p3.copy(a3).add(o); }
      if (k) { p3.lerp(from.pos, k); a3.lerp(from.aim, k); } p3.y = Math.max(.12, p3.y); cam.position.copy(p3); cam.lookAt(a3); const wideIn = trip.fov > 40 && phone ? 1.18 : 1, fov = mix(trip.fov * wideIn, from?.fov ?? 0, k); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; } cam.near = trip.fov > 30 ? .03 : .1; cam.updateProjectionMatrix();
      yaw = Math.atan2(-(p3.x - a3.x), p3.z - a3.z); const rear = look && !trip.inside ? smooth(.3, -.8, Math.sin(yaw)) * (phone ? .05 : .09) : 0; /* turned around, the near end is on the right */ cam.setViewOffset(W, H, W * (trip.off[0] + rear), H * trip.off[1], W, H); it.car.sit?.(trip.inside > .5); it.car.root.visible = !trip.photo; screen.visible = trip.hello > .01 && !!label && !(phone && H < 600); if (screen.visible) { screen.material.opacity = trip.hello * .8; screen.rotation.y = -yaw; screen.scale.setScalar((phone ? 3.7 : 5.8) / 4); screen.position.set(Math.sin(yaw) * 8, phone && H > 720 ? 2.78 : 2.5, -Math.cos(yaw) * 8); } return true;
    }
    function frame(dt) {
      if (riding() || inside()) return;
      const W = host.clientWidth, H = host.clientHeight, phone = W < 760, n = need(yaw, pitch, W / H, phone ? .92 : opt.side ? .54 : .66, opt.open ? .72 : phone ? .74 : .62);
      const s = calm.matches ? 1 : 1 - Math.exp(-dt * 7.7); far = mix(far, n.d, s); target.lerp(n.c, s); if (Math.abs(far - n.d) > .004 || target.distanceTo(n.c) > .002) dirty = true;
      const d = far / closeUp, eye = v.copy(target).add(focus).clone(); cam.position.copy(eye).addScaledVector(n.dir, d); cam.position.y = Math.max(.12, cam.position.y); cam.lookAt(eye);
      shift = mix(shift, phone ? 0 : opt.side, s); if (Math.abs(shift - (phone ? 0 : opt.side)) > .001) dirty = true; cam.setViewOffset(W, H, W * shift, phone ? items.length === 1 && !opt.side && !calm.matches ? H * (opt.up ?? .07) : 0 : H * .035, W, H);
      screen.position.set(target.x + Math.sin(yaw) * 8, phone && H > 720 ? 2.78 : 2.5, target.z - Math.cos(yaw) * 8); screen.rotation.y = -yaw; screen.visible = !!label && !(phone && items.length === 1 && !calm.matches) && !opt.open && !opt.side && !opt.xray; screen.scale.setScalar((phone ? 3.7 : 5.8) / 4);
    }
    // The room keeps its place in the picture while the car turns in it, so two light tubes frame every view. Seen from inside the car, it stands still.
    let grip = 1; const ray = new T.Vector3();
    function stay(dt, eyes = cam) {
      if (trip?.inside || sit) { grip = 0; return; } if (grip < 1) { grip = calm.matches ? 1 : Math.min(1, grip + dt / .8); dirty = true; }
      eyes.updateMatrixWorld(); ray.set(0, 0, .5).unproject(eyes).sub(eyes.position); const { x, z } = eyes.position, a = ray.x ** 2 + ray.z ** 2, b = x * ray.x + z * ray.z; if (a < 1e-9) return;
      const k = (Math.sqrt(Math.max(0, b * b + a * (ROOM * ROOM - x * x - z * z))) - b) / a, d = Math.atan2(z + ray.z * k, x + ray.x * k) - turn.value; turn.value += Math.atan2(Math.sin(d), Math.cos(d)) * grip;
    }
    // Power runs 0 to 1 while the hall switches on.
    function light() {
      const p = power, day = (sun0 - .22) / .78, dim = mix(.2, 1, day) * clamp((p - .25) * 1.8, 0, 1);
      exposure = clamp(p * 1.3 - .3, .02, 1) * mix(.45, 1.02, day); floor.material.uniforms.dim.value = p * mix(.4, 1, day); wallM.uniforms.k.value = mix(.25, 1, dim); wallM.uniforms.green.value = floor.material.uniforms.green.value = clamp(p * 3, 0, 1); sun.intensity = .9 * p * dim;
    }
    const project = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * host.clientWidth, (1 - v.y) / 2 * host.clientHeight, v.z < 1]; };
    function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; frameSize.value.set(w, h); stale = true; cam.aspect = w / h; cam.updateProjectionMatrix(); wake(); }
    // The canvas gets its new size right before it is drawn again, so it never shows empty.
    function resize() { stale = false; gl.setPixelRatio(ratio); gl.setSize(host.clientWidth, host.clientHeight, false); }
    const sizer = new ResizeObserver(size); sizer.observe(host);
    const watcher = new IntersectionObserver(e => { visible = e.at(-1).intersectionRatio > .01; if (!visible) { tweens.forEach(w => { w.fn(1); w.done(); }); tweens = []; } wake(); }, { threshold: [0, .011] }); watcher.observe(host);
    document.addEventListener('visibilitychange', wake);

    host.addEventListener('pointerdown', e => { if (idle || e.target.closest('button,a,select,input')) return; drag = [e.clientX, e.clientY]; host.setPointerCapture(e.pointerId); });
    host.addEventListener('pointermove', e => { if (!drag) return; if (trip) { look += (e.clientX - drag[0]) * (trip.inside ? .003 : -.0062); if (trip.inside) look = clamp(look, -1.2, 1.2); drag = [e.clientX, e.clientY]; wake(); return; } goal.yaw += (e.clientX - drag[0]) * (opt.seat ? -.004 : .007); goal.pitch = clamp(goal.pitch + (e.clientY - drag[1]) * .004 * (opt.seat ? -1 : 1), opt.seat ? -.6 : .015, opt.seat ? .9 : 1.45); drag = [e.clientX, e.clientY]; rest = 5; onTurn(); wake(); });
    for (const n of ['pointerup', 'pointercancel']) host.addEventListener(n, () => { drag = null; });
    host.addEventListener('keydown', e => { if (idle || e.target !== host) return; const m = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (!m) return; e.preventDefault(); goal.yaw += m[0]; goal.pitch = clamp(goal.pitch + m[1], .015, 1.45); rest = 5; onTurn(); wake(); });

    // A new car drives in with its headlights on and brakes to a stop.
    function arrive(it, wait) {
      if (calm.matches || !visible) return; it.drive = 13; it.lamps = 1; it.stale = true;
      tween(2.3, k => { it.drive = 13 * (1 - k) ** 1.7; it.beam = 1 - smooth(.75, 1, k); }, t => t, wait).then(() => { it.drive = it.beam = 0; wake(); });
    }

    return {
      // list: [{ id, spec, paint, model? }]
      async cars(list) {
        const old = items; let fresh = 0; turned = 0;
        items = list.map(l => { const i = old.findIndex(o => o.id === l.id); if (i >= 0 && old[i].spec === l.spec) return old.splice(i, 1)[0]; const swap = i >= 0; const car = l.model || CarBody.build(l.spec, l.paint); scene.add(car.root); const it = { id: l.id, spec: l.spec, car, goal: new T.Vector3(), open: 0, ghost: 0, lamps: 0, stale: true, fresh: true }; it.wait = swap ? 0 : .15 + .25 * fresh++; return it; });
        old.forEach(o => { scene.remove(o.car.root); o.car.dispose(); });
        list.forEach((l, i) => items[i].car.paint(l.paint, l.extra)); this.set({});
        items.filter(i => i.wait).forEach(i => { arrive(i, i.wait); i.wait = 0; });
      },
      set(o) {
        if (o.spin && !opt.spin) turned = 0; Object.assign(opt, o); const bulk = i => i.car.L * i.car.H, small = Math.min(...items.map(bulk));
        // Laid over each other, the smallest car stays solid and the others turn see-through.
        items.forEach(i => { i.stale = true; i.see = opt.overlay && items.length > 1 && bulk(i) > small; }); place(calm.matches); gl.shadowMap.needsUpdate = true; wake();
      },
      name(text) { if (text === label) return; label = text; const m = screen.material; tween(.2, k => { m.opacity = Math.min(m.opacity, .34 * (1 - k)); }).then(() => { write(text); tween(.7, k => { m.opacity = .34 * k; }); }); },
      // The ride owns the camera while it runs; null hands it back at the same spot.
      get look() { return trip ? look : 0; },
      get camera() { return cam; }, get turn() { return yaw; }, get power() { return power; }, get drawing() { return !!raf; }, get riding() { return !!trip; },
      // Photos standing in the hall: { mesh, spin, alpha }. `lean` adds a small turn, tilt and distance to the camera.
      guests(list) { let a = 0; for (const c of [...guests.children]) if (!list.some(g => g.mesh === c)) guests.remove(c); for (const g of list) { if (g.mesh.parent !== guests) guests.add(g.mesh); const u = g.mesh.material.uniforms; u.spin.value = g.spin; u.alpha.value = g.alpha; u.level.value = g.level; if (g.alpha >= a) { a = g.alpha; stain.rotation.y = g.spin; } } stain.visible = a > .01; stain.material.opacity = a; },
      lean(l) { if (l.every((v, i) => Math.abs(v - lean[i]) < .0002)) return; lean = l; wake(); },
      // `up`: how far the car moves up in the free view on a phone, to clear what covers the lower half.
      ride(s, up) {
        if (!s) opt.up = up; if (s && !trip) { const d = new T.Vector3(); cam.getWorldDirection(d); from = { k: calm.matches || !turned && !opt.side ? 0 : 1, pos: cam.position.clone(), aim: cam.position.clone().addScaledVector(d, Math.max(2, cam.position.distanceTo(target))), fov: cam.fov }; if (!from.k) from = null; look = 0; }
        if (!s && trip) { from = null; screen.material.opacity = .34; items.forEach(i => { i.car.root.visible = true; }); cam.fov = LENS; cam.near = .1; items.forEach(i => { i.car.sit?.(false); i.stale = true; }); cam.updateProjectionMatrix(); if (!opt.side) { this.view(.72, .085); yaw = goal.yaw; pitch = goal.pitch; closeUp = 1; focus.set(0, 0, 0); shift = 0; const n = need(yaw, pitch, host.clientWidth / host.clientHeight, host.clientWidth < 760 ? .92 : .66, host.clientWidth < 760 ? .74 : .62); far = n.d; target.copy(n.c); rest = 3; } }
        trip = s; wake();
      },
      // Finishes anything still moving, for pictures and tests.
      settle() { tweens.forEach(w => { w.fn(1); w.done(); }); tweens = []; from = null; wake(); },
      model: () => items.length === 1 ? items[0].car : null,
      // Where the outside camera stands for a turn, tilt and closeness, as `shot` would place it.
      orbit(y, p, close, x, up, lifted) { const was = opt.open; opt.open = !!lifted; const W = host.clientWidth, H = host.clientHeight, phone = W < 760, n = need(y, p, W / H, phone ? .92 : .66, lifted ? .72 : phone ? .74 : .62); opt.open = was; const aim = n.c.clone().add(v.set(x * (items[0]?.car.L || 4) / 2, up, 0)), pos = aim.clone().addScaledVector(n.dir, n.d / close); pos.y = Math.max(.12, pos.y); return { pos: pos.toArray(), aim: aim.toArray(), fov: LENS }; },
      // Fades the picture back in after the camera jumps inside or out.
      cut() { const c = gl.domElement; if (calm.matches) return; c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' }); yaw = goal.yaw; pitch = goal.pitch; closeUp = zoom; focus.set(aim.x, aim.y, 0); wake(); },
      // Writes the name again once the typeface has loaded.
      rename() { write(label); wake(); },
      view(y, p) { const turn = Math.PI * 2; goal.yaw = y + Math.round((goal.yaw - y) / turn) * turn; goal.pitch = p; zoom = 1; aim.set(0, 0, 0); rest = 7; wake(); },
      // Close-up: x runs from nose (-1) to tail (1), up is in meters.
      shot(y, p, close = 1, x = 0, up = 0) { this.view(y, p); zoom = close; aim.set(x * (items[0]?.car.L || 4) / 2, up, 0); rest = 60; wake(); },
      // The lights come up, unless a picture of the lit hall was on the screen already.
      start(lit) { if (lit) { power = 1; this.settle(); requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add('live'))); return Promise.resolve(); } host.classList.add('live'); return tween(2.1, k => { power = k; }, t => t); },
      // Turns to the other end of the car: its back, or its front again. It stays that way until you scroll on.
      face() { const from = Math.atan2(Math.sin(look), Math.cos(look)), to = Math.sin(yaw) < 0 ? 0 : .94 + (yaw + look); tween(1.5, k => { if (!drag) look = mix(from, to, k); }, t => t * t * (3 - 2 * t)); },
      // Steps aside for the studio, or takes over again.
      rest(on) { idle = on; gl.domElement.hidden = on; if (on) { cancelAnimationFrame(raf); raf = 0; drag = null; } else wake(); },
      get options() { return opt; },
      // Small still of one car from one angle, drawn off screen.
      still(id, y, p, canvas, scale = 1) {
        const it = items.find(i => i.id === id); if (!it) return false; const seen = it.car.root.visible, stained = stain.visible; it.car.root.visible = true; stain.visible = false; const w = canvas.width, h = canvas.height, keep = items, o = it.goal.clone(), was = it.car.root.position.clone(), state = [opt, power, sun0];
        const rt = this.rt ??= new T.WebGLRenderTarget(w, h); if (rt.width !== w) rt.setSize(w, h);
        const hide = [...keep.filter(i => i !== it).map(i => i.car.root), screen, streak, rule], c2 = cam.clone(); hide.forEach(x => { x.visible = false; });
        it.goal.set(0, 0, 0); it.car.root.position.set(0, 0, 0); items = [it]; opt = { ...opt, open: false }; it.car.look({ open: 0, ghost: 0, lamps: 0 }); power = 1; sun0 = 1; light(); gl.shadowMap.needsUpdate = true;
        const n = need(y, p, w / h, .9, .8); c2.clearViewOffset(); c2.fov = LENS; c2.near = .1; c2.aspect = w / h; c2.updateProjectionMatrix(); c2.position.copy(n.c).addScaledVector(n.dir, n.d / scale); c2.lookAt(n.c);
        const t1 = turn.value; stand(); stay(9, c2); draw(c2, w, h, rt); turn.value = t1; const px = new Uint8Array(w * h * 4); gl.readRenderTargetPixels(rt, 0, 0, w, h, px); gl.setRenderTarget(null);
        const x = canvas.getContext('2d'), im = x.createImageData(w, h); for (let r = 0; r < h; r++) im.data.set(px.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4); x.putImageData(im, 0, 0);
        hide.forEach(e => { e.visible = true; }); streak.visible = rush > 0; rule.visible = ruled > .01; it.car.root.visible = seen; stain.visible = stained; items = keep; it.goal.copy(o); it.car.root.position.copy(was); stand(); [opt, power, sun0] = state; it.car.look({ open: it.open, ghost: it.ghost, lamps: it.lamps }); light(); gl.shadowMap.needsUpdate = true; wake(); return true;
      },
      // Draws cars on display into another canvas inside a scene of its own (the garage). Returns a projector, or null while a car is loading.
      stage(canvas, { extra, spots, yaw: y, pitch: p, size: [sx, sz, sy] }) {
        const use = spots.map(s => [items.find(i => i.id === s.id), s]); if (use.some(u => !u[0])) return null;
        const cw = canvas.clientWidth, ch = canvas.clientHeight, k = Math.min(1, host.clientWidth / cw, host.clientHeight / ch), w = Math.floor(cw * k), h = Math.floor(ch * k); if (w < 2 || h < 2) return null;
        const state = [opt, power, sun0], was = use.map(([i]) => i.car.root.position.clone()), there = use.map(([i]) => i.car.root.visible), hide = [floor, stain, wall, streak, screen, rule, ...items.filter(i => !use.some(u => u[0] === i)).map(i => i.car.root)], shown = hide.map(x => x.visible); hide.forEach(x => { x.visible = false; }); use.forEach(([i]) => { i.car.root.visible = true; });
        use.forEach(([i, s]) => { const x0 = i.at ?? s.x; i.car.roll?.(s.x - x0); i.at = s.x; i.car.root.position.set(s.x, 0, s.z); i.car.look({ open: 0, ghost: 0, lamps: 0 }); }); scene.add(extra); opt = { ...opt, open: false }; power = 1; sun0 = 1; light(); gl.shadowMap.needsUpdate = true;
        const c2 = new T.PerspectiveCamera(28, w / h, .1, 120), dir = new T.Vector3(-Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)), f = dir.clone().negate(), right = new T.Vector3(-f.z, 0, f.x).normalize(), up = new T.Vector3().crossVectors(right, f), th = Math.tan(14 * Math.PI / 180), mid = new T.Vector3(0, sy * .42, 0); let d = 4;
        for (const a of [-1, 1]) for (const b of [0, 1]) for (const c of [-1, 1]) { v.set(a * sx / 2, b * sy, c * sz / 2).sub(mid); const z = v.dot(f); d = Math.max(d, Math.abs(v.dot(right)) / th / (w / h) / .9 - z, Math.abs(v.dot(up)) / th / .88 - z); }
        c2.position.copy(mid).addScaledVector(dir, d); c2.lookAt(mid); c2.updateMatrixWorld();
        draw(c2, w * ratio, h * ratio);
        const pw = Math.floor(w * ratio), ph = Math.floor(h * ratio); if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; } canvas.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height - ph, pw, ph, 0, 0, pw, ph);
        scene.remove(extra); hide.forEach((x, i) => { x.visible = shown[i]; }); [opt, power, sun0] = state; use.forEach(([i], n) => { i.car.root.position.copy(was[n]); i.car.root.visible = there[n]; i.car.look({ open: i.open, ghost: i.ghost, lamps: i.lamps }); }); light(); gl.shadowMap.needsUpdate = true;
        if (visible) { draw(cam, gl.domElement.width, gl.domElement.height); wake(); }
        return (x, yy, z) => { v.set(x, yy, z).project(c2); return [(v.x + 1) / 2 * cw, (1 - v.y) / 2 * ch]; };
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
      // Where people sit and where the parts are, from the car's size, so the ride works for a model as well.
      const W = spec.wid * .0254, H = spec.hgt * .0254, truck = spec.type === 'Truck', eyes = { front: [-.02 * L, H * .72, W * .2], ...(spec.seats > 3 && { rear: [L * (truck ? .1 : .17), H * .72, -W * .18] }) }, at = (x, y, z, n) => [[x * L / 2, y * H, z * W / 2], n], points = { power: at(-.7, .62, 0, [0, 1, 0]), cargo: at(.85, .6, 0, [1, .2, 0]), underneath: at(0, .1, 1, [0, 0, 1]), safety: at(-.35, .9, 0, [-.5, 1, 0]), wheels: at(-.6, .25, 1, [0, 0, 1]) };
      done({ root, L, W, H, eyes, points, fixedPaint: true, paint() {}, look({ ghost = 0 }) { mats.forEach(m => { m.opacity = 1 - ghost * .7; m.transparent = ghost > .01; }); }, dispose() { o.traverse(m => m.geometry?.dispose()); mats.forEach(m => m.dispose()); } });
    }, undefined, fail));
  }
  return { open, model };
})();
