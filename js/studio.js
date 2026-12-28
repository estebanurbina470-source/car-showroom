// The showroom for a real car: a rendered picture of the empty room, laid back over its own floor and wall, with the solid car standing and turning in it.
// It answers to the same calls as Showroom (js/showroom.js), so the ride and the explorer work in both.
const Studio = (() => {
  const T = THREE, ROOT = new URL('../', document.currentScript.src).href;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - t) ** 3, smooth = t => t * t * (3 - 2 * t);
  // Where the room's pictures were taken from, and how: [picture, width of view in degrees, width / height, how far the horizon sits below the middle].
  // Each file holds the room twice: at night, lit from above, and in daylight. The two are mixed.
  const EYE = [0, 1.35, 13], PLATE = { wide: ['room-wide.webp', 52, 2, .045], tall: ['room-tall.webp', 26, 1080 / 2040, .02] }, RAD = 17, BACK = 6.4, FAR = 13, MID = .74, LAMP = .93 - Math.PI / 6;

  function open(host, { onFrame = () => {}, onTurn = () => {}, pictures = ROOT + 'pictures/room/' } = {}) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = innerWidth < 760;
    const gl = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); let ratio = Math.min(devicePixelRatio || 1, 2); gl.setPixelRatio(ratio); gl.outputEncoding = T.LinearEncoding; gl.autoClear = true; host.prepend(gl.domElement);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, .3, 80), under = new T.Scene(), HALF = { type: T.HalfFloatType };
    const full = new T.WebGLRenderTarget(4, 4, { ...HALF, samples: 4 }), mirror = new T.WebGLRenderTarget(4, 4, { ...HALF, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), soft = [0, 1, 2, 3].map(() => new T.WebGLRenderTarget(4, 4, HALF));

    // The room: floor and wall show the picture from where it was taken; the car's mirror image and shadow are added to the floor.
    const tex = u => new Promise(ok => new T.TextureLoader().load(u, t => { t.encoding = T.LinearEncoding; t.generateMipmaps = false; t.minFilter = T.LinearFilter; ok(t); }, undefined, () => ok(null)));
    const U = { plate: { value: null }, view: { value: new T.Vector3() }, cut: { value: new T.Vector4() }, level: { value: 1 }, day: { value: 0 }, mir: { value: mirror.texture }, stain: { value: null }, turn: { value: new T.Vector2(1, 0) }, px: { value: new T.Vector2(1, 1) }, eye: { value: cam.position }, beam: { value: 0 }, hold: { value: 0 }, };
    // Light levels become a picture the way film does it. At night that happens once, at the end. By day it happens where each thing is drawn, so its edges come out smooth against the bright room.
    const FILM = `vec3 film(vec3 v){ v = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * v; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * v, 0., 1.); }`;
    const PIC = FILM + `uniform sampler2D plate; uniform vec3 view; uniform vec4 cut; uniform float level, day; uniform vec2 turn; varying vec3 at;
      vec3 shot(vec2 q){ vec3 y = pow(texture2D(plate, q).rgb, vec3(2.2)); return y / max(1. - y, .01); }
      // cut: how much of the file one picture takes, and where the second one starts
      vec3 room(vec3 p, float a, float b){ vec3 d = p - vec3(${EYE.map(x => x.toFixed(3)).join(',')}); float z = max(-d.z, .5); vec2 q = vec2(.5 + d.x / z * view.x, .5 + d.y / z * view.y - view.z); q = clamp(q, .003, .997) * cut.xy; return mix(shot(q + vec2(0., cut.w)) * a, shot(q + vec2(cut.z, 0.)) * b, day); }
      vec3 shot_(vec3 c){ return mix(c, film(c / .6), day); }
      // Lamps at the foot of the round wall. They keep their place around the car, so they pass behind it as it turns: a glow at night, a softer one by day.
      float lamps(vec3 p){ float d = (mod(atan(p.x, -p.z) + atan(turn.y, turn.x) - ${LAMP.toFixed(3)}, ${(Math.PI / 3).toFixed(5)}) - ${(Math.PI / 6).toFixed(5)}) * 6.6, w = 1.25 + p.y * .4; return exp(-d * d / (w * w)) * 1.25 / w * exp(-p.y * .3) * smoothstep(0., .9, p.y); }
      vec3 glow(vec3 c, float g, float y){ return mix(c + vec3(1., .985, .96) * g * .28 * min(1., level * 2.7), c * mix(1., .6 + g * 1.35, smoothstep(0., 1.8, y)), day); }`;
    const V = 'varying vec3 at; varying vec4 scr; void main(){ vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; scr = gl_Position; }';
    const floor = new T.Mesh(new T.PlaneGeometry(60, 40).rotateX(-Math.PI / 2).translate(0, 0, 8), new T.ShaderMaterial({ extensions: { shaderTextureLOD: true }, uniforms: U, vertexShader: V, fragmentShader: PIC + `uniform sampler2D mir, stain; uniform vec2 px; uniform vec3 eye; uniform float beam, hold; varying vec4 scr;
      float rnd(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      void main(){ vec3 c = room(at, level, 1.); vec2 car = vec2(at.x * turn.x - at.z * turn.y, at.x * turn.y + at.z * turn.x), s = car / vec2(6.4, 3.2) + .5; float dark = all(greaterThan(s, vec2(0.))) && all(lessThan(s, vec2(1.))) ? texture2D(stain, vec2(s.x, 1. - s.y)).a : 0.;
        vec3 v = normalize(eye - at); float f = .04 + .96 * pow(1. - clamp(v.y, 0., 1.), 5.);
        vec2 uv = scr.xy / scr.w * .5 + .5; float a0 = rnd(gl_FragCoord.xy) * 6.2832, h = 0.; for (int i = 0; i < 5; i++) h = max(h, texture2D(mir, uv + vec2(0., float(i) * .010)).a); h = max(0., h - 1.) * 2.1; /* the picture's alpha is 1 where the car is, plus its height above the floor: the higher, the softer */ vec4 m = vec4(0.); float n = 0.; vec2 r = vec2(.0010 + .0085 * h, .0016 + .026 * h) * vec2(px.y / px.x, 1.); float lod = max(0., log2(r.y * px.y * .5 / 3.));
        for (int i = 0; i < 14; i++) { float k = (float(i) + .5) / 14., t = a0 + float(i) * 2.39996; vec4 q = texture2DLodEXT(mir, uv + vec2(cos(t), sin(t)) * sqrt(k) * r, lod); float w = 1.25 - k; q.a = min(1., q.a / (1. + h / 2.1)); m += vec4(min(q.rgb, vec3(mix(2.9, .4, day))), q.a) * w; n += w; } m /= n;
        // the lamps' mirror image: where the line of sight meets the wall once the floor has sent it back up
        vec2 o = vec2(at.x, at.z - ${(RAD - BACK).toFixed(2)}), d = -v.xz; float q = dot(o, d), l = dot(d, d), s1 = (-q + sqrt(max(0., q * q - l * (dot(o, o) - ${(RAD * RAD).toFixed(1)})))) / l;
        float held = m.a; vec3 up = vec3(at.x + d.x * s1, v.y * s1, at.z + d.y * s1); c = mix(c, glow(c, lamps(up), up.y), f * (1. - held * hold)); c = shot_(c * (1. - min(1., dark * 1.25) * .96 * day * hold)); c = c * (1. - held * mix(.42, .10, day) * hold) + m.rgb * f * hold * mix(.5, .55, day); c *= 1. - dark * .94 * (1. - day) * hold;
        // light from the headlights, lying on the floor ahead of the nose
        vec2 b = vec2(-car.x - 2.35, car.y); if (beam > .001 && b.x > -.4) { float w = .75 + max(b.x, 0.) * .32, g = exp(-pow((abs(b.y) - .42) / w, 2.)) * smoothstep(-.3, 1.3, b.x) * exp(-max(b.x - .8, 0.) * .42); c += vec3(.62, .72, .80) * g * beam * .34; }
        gl_FragColor = vec4(c, 1.); }` }));
    const wall = (() => { const n = 64, p = [], ix = []; for (let i = 0; i <= n; i++) { const t = (i / n - .5) * 2.7, x = RAD * Math.sin(t), z = -(BACK - RAD * (1 - Math.cos(t))); p.push(x, 0, z, x, 7, z); if (i < n) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix);
      return new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U, vertexShader: V, fragmentShader: PIC + 'varying vec4 scr; void main(){ gl_FragColor = vec4(shot_(glow(room(at, level, 1.), lamps(at), at.y)), 1.); }' })); })();
    const lid = new T.Mesh(new T.PlaneGeometry(60, 40).rotateX(Math.PI / 2).translate(0, 6.9, 8), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U, vertexShader: V, fragmentShader: PIC + 'varying vec4 scr; void main(){ gl_FragColor = vec4(shot_(room(at, level, 1.)), 1.); }' })); for (const m of [floor, wall, lid]) { m.frustumCulled = false; scene.add(m); }
    U.stain.value = Solid.shadow();

    // Thin lines that measure the car: along its side, across its end and up to its roof.
    const rule = new T.Group(), ink = new T.MeshBasicMaterial({ color: new T.Color(.55, .60, .575), transparent: true, depthWrite: false }), rods = Array.from({ length: 9 }, () => { const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), ink); m.frustumCulled = false; rule.add(m); return m; }); rule.visible = false; scene.add(rule);
    function measure() {
      const { L, W: B, H: C } = it.car, t = .011, s = Math.cos(yaw) >= 0 ? 1 : -1, e = Math.sin(yaw) >= 0 ? -1 : 1, z = s * (B / 2 + .3), x = e * (L / 2 + .3), q = -e * (L / 2 + .22), k = .09;
      [[0, .01, z, L, t, t], [-L / 2, .01, z, t, t, k * 2], [L / 2, .01, z, t, t, k * 2], [x, .01, 0, t, t, B], [x, .01, -B / 2, k * 2, t, t], [x, .01, B / 2, k * 2, t, t], [q, C / 2, 0, t, C, t], [q, C, 0, k * 2, t, t], [q, .01, 0, k * 2, t, t]].forEach(([a, b, c, l, h, w], i) => { rods[i].position.set(a, b, c); rods[i].scale.set(l, h, w); });
      for (const i of [3, 4, 5]) rods[i].visible = Math.abs(Math.sin(yaw)) >= .3; /* seen from straight aside the width tells nothing */ rule.rotation.y = yaw; rule.visible = ruled > .01; ink.opacity = ruled; ink.color.setRGB(...[.55, .60, .575].map((v, i) => v + ([.005, .006, .007][i] - v) * noon)); // dark lines by day
    }

    // The picture is made with real light levels, then bright parts spill over a little and the whole is developed like film.
    const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(); quad.frustumCulled = false; qs.add(quad);
    const pass = (uniforms, f) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 p; uniform sampler2D t; ' + f });
    const pick = pass({ t: { value: full.texture } }, 'void main(){ vec3 c = min(texture2D(t, p).rgb, vec3(8.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.75, 2.2, l), 1.); }'), blur = pass({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform vec2 d; void main(){ vec3 c = texture2D(t, p).rgb * .1964; for (int i = 1; i < 5; i++) { float k = i == 1 ? .1747 : i == 2 ? .1209 : i == 3 ? .0655 : .0405; c += (texture2D(t, p + d * float(i)).rgb + texture2D(t, p - d * float(i)).rgb) * k; } gl_FragColor = vec4(c, 1.); }');
    const final = pass({ t: { value: full.texture }, a: { value: soft[0].texture }, b: { value: soft[2].texture }, power: { value: 1 }, spill: { value: 1 }, time: { value: 0 }, day: { value: 0 }, sharp: { value: new T.Vector2() } }, FILM + `uniform sampler2D a, b; uniform float power, time, spill, day; uniform vec2 sharp;
      void main(){ vec3 c = texture2D(t, p).rgb, n = (texture2D(t, p + vec2(sharp.x, 0.)).rgb + texture2D(t, p - vec2(sharp.x, 0.)).rgb + texture2D(t, p + vec2(0., sharp.y)).rgb + texture2D(t, p - vec2(0., sharp.y)).rgb) * .25; c = max(c + clamp(c - n, -.06, .06) * .35, 0.); c += (texture2D(a, p).rgb * .16 + texture2D(b, p).rgb * .24) * spill * (1. - .9 * day); vec2 q = p - .5; c *= power * (1. - mix(.75, .10, day) * dot(q, q)); c = mix(film(c / .6), min(c, 1.), day);
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); float g = fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - .5; c += g * .014 * (1. - .6 * c.g); gl_FragColor = vec4(c, 1.); }`);
    let W = 1, H = 1, plate = '', plates = {}, stale = false;
    function choose() { const want = W / H < .8 ? 'tall' : 'wide'; if (plate === want) return; plate = want; const [file, deg, asp, low] = PLATE[want], k = 1 / (2 * Math.tan(deg * Math.PI / 360)); U.view.value.set(k, k * asp, low * asp); want === 'wide' ? U.cut.value.set(1, .5, 0, .5) : U.cut.value.set(.5, 1, .5, 0); (plates[want] ??= tex(pictures + file)).then(t => { if (plate === want && t) { U.plate.value = t; ready(); wake(); } }); }
    function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; W = w; H = h; stale = true; choose(); wake(); }
    // The canvas gets its new size right before it is drawn again, so it never shows empty.
    function resize() { stale = false; gl.setPixelRatio(ratio); gl.setSize(W, H, false); const a = Math.floor(W * ratio), b = Math.floor(H * ratio); full.setSize(a, b); mirror.setSize(...[a, b].map(n => Math.ceil(n / 32) * 16)); /* halves evenly, so its smaller copies keep every thin bright line as the car turns */ soft.forEach((s, i) => s.setSize(Math.max(2, a >> (i < 2 ? 2 : 4)), Math.max(2, b >> (i < 2 ? 2 : 4)))); U.px.value.set(a, b); final.uniforms.sharp.value.set(1 / a, 1 / b); }

    // One car: the solid model plus what the ride and the explorer need to know about it
    let it = null, bay = null, opt = { lights: false, side: 0, seat: '', aid: '', measure: false }, power = calm.matches ? 1 : 0, asked = false, lamps = 0, sun = 1, trip = null, look = 0, fling = 0, lean = [0, 0, 0], hover = [0, 0], point = [0, 0], tweens = [], raf = 0, last = 0, ticking = false, visible = true, dirty = true, drag = null, yaw = .93, swing = 0, off0 = 0, noon = 1, ruled = 0, show = 1, shown = false, idle = false, leap = false, slow = 0, rest = { yaw: .93, pitch: .045, close: 1, x: 0, up: 0 }, now = { ...rest }, off = [0, 0], guests = [];
    const v = new T.Vector3(), w3 = new T.Vector3(), wake = () => { dirty = true; if (!raf && visible && !idle && !document.hidden) { if (!ticking) last = 0; raf = requestAnimationFrame(tick); } };
    const tween = (sec, fn, curve = ease) => new Promise(done => { if (calm.matches || !visible) { fn(1); done(); wake(); return; } tweens.push({ at: 0, sec, fn, curve, done }); wake(); });
    function ready() { if (shown || !it || !U.plate.value) return; shown = true; for (const f of waiting) f(); waiting = []; }
    let waiting = [];
    // How wide the camera's view must be for the car to fit the free part of the picture.
    function fit(y, phone) { const w = Math.abs(Math.cos(y)) * it.car.L + Math.abs(Math.sin(y)) * it.car.W, aspect = W / H, share = phone ? .83 /* seen from the side it still fits, however it is turned */ : !trip && opt.side ? .47 : .64; return 2 * Math.atan(Math.max(w / share / aspect, it.car.H / (phone ? .5 : .52)) / 2 / FAR) * 180 / Math.PI; }
    const orbit = (y, p, close = 1, x = 0, up = 0) => { const phone = W < 760, fov = 2 * Math.atan(Math.tan(fit(y, phone) * Math.PI / 360) / close) * 180 / Math.PI; return { pos: [-Math.sin(y) * Math.cos(p) * FAR, MID + Math.sin(p) * FAR, Math.cos(y) * Math.cos(p) * FAR], aim: [x * it.car.L / 2, MID + up, 0], fov, orbit: [y, p, Math.log(FAR), Math.log(H / 2 / Math.tan(fov * Math.PI / 360))] }; };

    // Whatever wakes the hall while it is drawing keeps its clock running, so slow devices stay in time.
    function tick(t) { ticking = true; beat(t); ticking = false; }
    function beat(t) {
      raf = 0; const gap = last ? t - last : 16, dt = Math.min(.25, gap / 1000); last = t; dirty = false; let busy = tweens.length > 0; tweens = tweens.filter(w => { w.at += dt; const k = Math.min(1, w.at / w.sec); w.fn(w.curve(k)); if (k === 1) w.done(); return k < 1; });
      const k = calm.matches || leap ? 1 : 1 - Math.exp(-dt * 5.5), near = (a, b, e = .0005) => { if (Math.abs(b - a) < e) return b; busy = true; return mix(a, b, k); };
      if (!drag && fling) { look += fling * dt; fling *= Math.exp(-dt * 2.6); busy = true; if (Math.abs(fling) < .02) fling = 0; }
      if (trip && !drag && look && trip.rush > .02) { fling = 0; look = near(Math.atan2(Math.sin(look), Math.cos(look)), 0, .001); }
      for (const i of [0, 1]) hover[i] = near(hover[i], point[i], .001); for (const q in rest) now[q] = near(now[q], rest[q]); lamps = near(lamps, Math.max(off0 /* with the room dark, the car's own lights come on */, trip ? trip.lamps : opt.lights ? 1 : 0)); sun = near(sun, trip ? trip.sun ?? 1 : opt.lights ? .42 : 1); noon = near(noon, off0 ? 0 : trip ? trip.day ?? 1 : opt.lights ? 0 : 1, .002); ruled = near(ruled, (trip ? trip.measure : opt.measure) ? 1 : 0, .004); show = trip ? trip.show ?? (trip.photo ? 0 : 1) : 1;
      leap = false; if (!it) return; if (stale) resize(); frame(); draw(null, full.width, full.height); onFrame(project, [it], { yaw, busy, eye: carEye() });
      if (gap > 45 && gap < 400) { if (++slow > 20 && ratio > 1) { ratio = Math.max(1, ratio * .75); slow = 0; size(); } } else slow = Math.max(0, slow - 1);
      if ((busy || dirty) && !raf && visible && !idle && !document.hidden) raf = requestAnimationFrame(tick);
    }
    const carEye = () => v.copy(cam.position).applyAxisAngle(cam.up, -yaw).clone();
    // The car turns, the camera only rises, closes in and pans: the room was photographed from there.
    function frame() {
      const s = trip || { ...orbit(now.yaw, now.pitch, now.close, now.x, now.up), off: [W < 760 ? 0 : opt.side, W < 760 && !opt.side ? .06 : 0] }, [px, py, pz] = s.pos; yaw = Math.atan2(-px, pz) + look + swing + lean[0] * (trip ? 1 : 0); const r = Math.hypot(px, pz) * (1 + lean[2]), c = Math.cos(yaw), q = Math.sin(yaw), [ax, ay, az] = s.aim;
      cam.position.set(hover[0] * .55, clamp(py + lean[1] * 6 - hover[1] * .28, .28, 4.5), r); cam.lookAt(ax * c + az * q + hover[0] * .12, ay, -ax * q + az * c); cam.fov = s.fov; cam.aspect = W / H; cam.updateMatrixWorld(); let side = s.off[0];
      // On a phone the car takes up the whole width. Seen from the side it is longer, so the view opens a little, and however it is turned it stays in the middle.
      if (W < 760 && s.keep) { let lo = 1, hi = -1; const { L, W: wide, H: high } = it.car; cam.clearViewOffset(); for (const a of [-.49, .49]) for (const b of [-.46, .46]) { const X = v.set(a * L, high * .4, b * wide).applyAxisAngle(cam.up, yaw).project(cam).x; lo = Math.min(lo, X); hi = Math.max(hi, X); } const much = Math.max(1, (hi - lo) / 2 / .91); cam.fov = 2 * Math.atan(Math.tan(s.fov * Math.PI / 360) * much) * 180 / Math.PI; side += (hi + lo) / 4 / much; }
      cam.setViewOffset(W, H, W * side, H * s.off[1], W, H);
      // The picture starts just before the nearest floor in view, which keeps thin parts from flickering through each other.
      v.set(0, -1, .5).unproject(cam).sub(cam.position); const down = -v.y, ahead = v.dot(cam.getWorldDirection(w3)); cam.near = clamp(down > 0 ? .8 * cam.position.y * ahead / down : 8, .3, 8); cam.updateProjectionMatrix();
    }
    function draw(out, w, h) {
      const lit = mix(.16, 1, clamp((sun - .22) / .78, 0, 1)) * smooth(clamp(power * 1.4 - .25, 0, 1)), beams = Math.max(lamps, 0) * clamp(power * 3, 0, 1) * (1 - noon * .8), car = it.solid, u = car.uniforms; U.level.value = lit; U.day.value = u.day.value = noon * clamp(power * 2 - 1, 0, 1); U.turn.value.set(Math.cos(yaw), Math.sin(yaw)); U.beam.value = beams; car.lamps(beams, beams * .8); final.uniforms.day.value = U.day.value; const seen = it.car.root.visible = show > .004, ghost = guests.reduce((m, g) => Math.max(m, g.alpha), 0); car.fade(show); U.hold.value = Math.max(show, ghost); measure();
      car.group.rotation.y = yaw; car.group.updateMatrixWorld(); u.power.value = lit + .004;
      // the floor's mirror image: the same car upside down, seen by the same camera
      const auto = gl.shadowMap.enabled; under.add(car.group); car.group.scale.y = -1; car.update(cam, yaw); if (guests.length) { for (const g of guests) { under.add(g.mesh); g.mesh.scale.y = -1; g.mesh.rotation.y = yaw; } car.group.visible = seen; } rule.visible = false; gl.setClearColor(0, 0); gl.setRenderTarget(mirror); gl.clear(); if (seen || guests.length) gl.render(under, cam); for (const g of guests) under.remove(g.mesh); car.group.visible = seen; rule.visible = ruled > .01;
      car.group.scale.y = 1; car.update(cam, yaw); if (seen) scene.add(car.group); else under.remove(car.group); gl.setClearColor(0x050606, 1); gl.setRenderTarget(full); gl.render(scene, cam);
      const go = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(qs, flat); }; go(pick, soft[0]); for (const [i, j] of [[0, 1], [2, 3]]) { const { width: a, height: b } = soft[i]; blur.uniforms.t.value = soft[0].texture; blur.uniforms.d.value.set(1.2 / a, 0); go(blur, soft[j]); blur.uniforms.t.value = soft[j].texture; blur.uniforms.d.value.set(0, 1.2 / b); go(blur, soft[i]); }
      final.uniforms.time.value = calm.matches ? 0 : (last * .06) % 61; gl.setRenderTarget(out); go(final, out); gl.setRenderTarget(null); gl.shadowMap.enabled = auto;
    }
    const project = (x, y, z) => { v.set(x, y, z).applyAxisAngle(cam.up, yaw).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z < 1]; };

    new ResizeObserver(size).observe(host); new IntersectionObserver(e => { visible = e.at(-1).intersectionRatio > .01; if (!visible) { tweens.forEach(w => { w.fn(1); w.done(); }); tweens = []; } wake(); }, { threshold: [0, .011] }).observe(host); document.addEventListener('visibilitychange', wake);
    host.addEventListener('pointerdown', e => { if (idle || e.target.closest('button,a,select,input')) return; drag = [e.clientX, e.clientY, performance.now()]; fling = 0; host.setPointerCapture(e.pointerId); });
    host.addEventListener('pointermove', e => { if (idle) return; if (e.pointerType === 'mouse') { const b = host.getBoundingClientRect(); point = calm.matches ? [0, 0] : [(e.clientX - b.left) / b.width - .5, (e.clientY - b.top) / b.height - .5]; } if (!drag) { if (!calm.matches) wake(); return; } const d = (e.clientX - drag[0]) * .0062, dt = Math.max(8, performance.now() - drag[2]); if (trip) look += d; else { rest.yaw += d; now.yaw += d; rest.pitch = clamp(rest.pitch + (e.clientY - drag[1]) * .0006, .01, .16); } fling = trip && !calm.matches ? mix(fling, d / dt * 1000, .5) : 0; drag = [e.clientX, e.clientY, performance.now()]; onTurn(); wake(); });
    for (const n of ['pointerup', 'pointercancel']) host.addEventListener(n, () => { drag = null; wake(); });
    host.addEventListener('keydown', e => { if (idle || e.target !== host) return; const m = { ArrowLeft: -.3, ArrowRight: .3 }[e.key]; if (!m) return; e.preventDefault(); if (trip) look += m; else rest.yaw += m; onTurn(); wake(); });


    const api = {
      solid: true, EYE,
      async cars([l]) { if (it?.id === l.id) { it.car.paint(l.paint, l.extra); wake(); return; } const s = await Solid.load(l.solid), i = s.info, P = i.points || {}; const car = { root: s.group, L: i.length, W: i.width, H: i.height, eyes: i.eyes, points: P, paint: (c, extra) => { s.wear(c, !!extra?.roof); wake(); }, look() {}, sit() {}, roll: x => s.roll(x), dispose: () => s.dispose() }; if (it) it.solid.dispose(); it = { id: l.id, spec: l.spec, solid: s, car, goal: new T.Vector3(), open: 0, ghost: 0, lamps: 0 }; car.paint(l.paint, l.extra); size(); it.at = undefined; ready(); wake(); },
      set(o) { Object.assign(opt, o); wake(); }, /* The studio stands in daylight until someone turns the lights off */ dark(v) { off0 = +v; wake(); }, get day() { return noon; },
      get look() { return trip ? look : 0; }, set look(x) { look = x; wake(); }, get camera() { return cam; }, get turn() { return yaw; }, get power() { return power; }, get drawing() { return !!raf; }, get riding() { return !!trip; }, get options() { return opt; }, get items() { return it ? [it] : []; },
      guests(list) { if (!list.length && !guests.length) return; guests = list; for (const g of list) { const u = g.mesh.material.uniforms; u.spin.value = g.spin; u.alpha.value = g.alpha; u.level.value = g.level; } wake(); }, lean(l) { if (l.every((x, i) => Math.abs(x - lean[i]) < .0002)) return; lean = l; wake(); },
      ride(s) { if (!s && trip) { if (!asked) rest = { ...rest, yaw: .93, pitch: .045, close: 1, x: 0, up: 0 }; now = { ...rest }; look = 0; } if (s && !trip) look = 0; asked = false; trip = s; wake(); },
      settle() { tweens.forEach(w => { w.fn(1); w.done(); }); tweens = []; fling = 0; leap = true; wake(); }, model: () => it?.car || null, orbit, refresh: wake,
      cut() { if (!calm.matches) gl.domElement.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' }); now = { ...rest }; wake(); },
      view(y, p) { asked = true; rest = { yaw: y + Math.round((rest.yaw - y) / (Math.PI * 2)) * Math.PI * 2, pitch: clamp(p, .01, .16), close: 1, x: 0, up: 0 }; wake(); }, shot(y, p, close = 1, x = 0, up = 0) { if (W < 760 && close < 1.3) close = Math.min(close, .97); this.view(y, p); Object.assign(rest, { close, x, up: up - .0 }); wake(); },
      // Appears once everything has loaded, then turns a little to show that it can.
      start() { return new Promise(ok => { const go = () => { power = 1; wake(); requestAnimationFrame(() => requestAnimationFrame(() => { host.classList.add('live'); ok(); if (!calm.matches) setTimeout(() => { if (!drag && !look) tween(3.2, k => { swing = drag || look ? 0 : -.34 * Math.sin(Math.PI * 2 * k) * (1 - k * .55); }, t => t * t * (3 - 2 * t)); }, 700); })); }; shown ? go() : waiting.push(go); }); },
      // Turns to the other end of the car: its back, or its front again. It stays that way until you scroll on.
      face() { const from = Math.atan2(Math.sin(look), Math.cos(look)), to = Math.sin(yaw) < 0 ? 0 : -.94 - (yaw - look); fling = 0; tween(1.5, k => { if (!drag) look = mix(from, to, k); }, t => t * t * (3 - 2 * t)); },
      // Steps aside for the other hall, or takes over again.
      rest(on) { idle = on; gl.domElement.hidden = on; if (on) { cancelAnimationFrame(raf); raf = 0; drag = null; } else size(); },
      // A picture of the car from one angle, drawn into another canvas.
      still(id, y, p, canvas, scale = 1) {
        if (!it || it.id !== id || !shown || W < 2) return false; if (stale) resize(); const a = canvas.width / canvas.height, w = Math.min(1, a / (W / H)), h = Math.min(1, W / H / a), was = [trip, look, lean, hover, power, sun, lamps, noon, ruled, show, swing, guests], wide = Math.abs(Math.cos(y)) * it.car.L + Math.abs(Math.sin(y)) * it.car.W;
        const tall = Math.max(wide / .84 / a, it.car.H / .7) / h / scale; p = clamp(p, .01, .3); [trip, look, lean, hover, power, sun, lamps, noon, ruled, show, swing, guests] = [{ pos: [-Math.sin(y) * Math.cos(p) * FAR, MID + Math.sin(p) * FAR, Math.cos(y) * Math.cos(p) * FAR], aim: [0, MID - .02, 0], fov: 2 * Math.atan(tall / 2 / FAR) * 180 / Math.PI, off: [0, 0] }, 0, [0, 0, 0], [0, 0], 1, 1, 0, 0, 0, 1, 0, []];
        frame(); draw(null); canvas.getContext('2d').drawImage(gl.domElement, gl.domElement.width * (1 - w) / 2, gl.domElement.height * (1 - h) / 2, gl.domElement.width * w, gl.domElement.height * h, 0, 0, canvas.width, canvas.height);
        [trip, look, lean, hover, power, sun, lamps, noon, ruled, show, swing, guests] = was; frame(); draw(null); wake(); return true;
      },
      // The car in a scene of its own (the garage), drawn into another canvas. Returns a projector, or null while the car is loading.
      stage(canvas, { extra, spots: [at], yaw: y, pitch: p, size: [sx, sz, sy] }) {
        if (!it || it.id !== at.id || !shown) return null; const cw = canvas.clientWidth, ch = canvas.clientHeight, k = Math.min(1, W / cw, H / ch), w = Math.floor(cw * k * ratio), h = Math.floor(ch * k * ratio); if (w < 2 || h < 2) return null;
        const b = bay ??= (() => { const scene = new T.Scene(), lamp = new T.DirectionalLight(0xffffff, .55), shade = new T.Mesh(new T.PlaneGeometry(6.4, 3.2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: U.stain.value, transparent: true, depthWrite: false })); lamp.position.set(2, 6, 3); scene.add(lamp, new T.AmbientLight(0xffffff, .5), shade); return { scene, shade, rt: new T.WebGLRenderTarget(4, 4, { ...HALF, samples: 4 }) }; })(); b.rt.setSize(w, h);
        const c2 = new T.PerspectiveCamera(28, cw / ch, .1, 120), dir = new T.Vector3(-Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)), f = dir.clone().negate(), right = new T.Vector3(-f.z, 0, f.x).normalize(), up = new T.Vector3().crossVectors(right, f), th = Math.tan(14 * Math.PI / 180), mid = new T.Vector3(0, sy * .42, 0); let d = 4;
        for (const i of [-1, 1]) for (const j of [0, 1]) for (const l of [-1, 1]) { v.set(i * sx / 2, j * sy, l * sz / 2).sub(mid); const z = v.dot(f); d = Math.max(d, Math.abs(v.dot(right)) / th / (cw / ch) / .9 - z, Math.abs(v.dot(up)) / th / .88 - z); }
        c2.near = Math.max(.1, d - Math.hypot(sx, sy, sz) / 2 - .5); c2.updateProjectionMatrix(); c2.position.copy(mid).addScaledVector(dir, d); c2.lookAt(mid); c2.updateMatrixWorld();
        const car = it.solid, g = car.group; car.roll(at.x - (it.at ?? at.x)); it.at = at.x; car.fade(1); car.lamps(0, 0); car.uniforms.power.value = 1; g.rotation.y = 0; g.scale.y = 1; g.position.set(at.x, 0, at.z); g.visible = true; b.shade.position.set(at.x, .006, at.z); b.scene.add(g, extra); g.updateMatrixWorld(); car.update(c2, y); gl.setClearColor(0, 1); gl.setRenderTarget(b.rt); gl.render(b.scene, c2); b.scene.remove(extra, g); g.position.set(0, 0, 0);
        const u = final.uniforms; u.t.value = b.rt.texture; u.spill.value = 0; u.sharp.value.set(1 / w, 1 / h); quad.material = final; gl.setRenderTarget(null); gl.setViewport(0, 0, w / ratio, h / ratio); gl.render(qs, flat); gl.setViewport(0, 0, W, H); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } canvas.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height - h, w, h, 0, 0, w, h);
        u.t.value = full.texture; u.spill.value = 1; u.sharp.value.set(1 / full.width, 1 / full.height); if (visible) { frame(); draw(null); wake(); }
        return (x, q, z) => { v.set(x, q, z).project(c2); return [(v.x + 1) / 2 * cw, (1 - v.y) / 2 * ch]; };
      },
      busy: () => tweens.length > 0 || !shown,
    };
    size(); return api;
  }
  return { open };
})();
