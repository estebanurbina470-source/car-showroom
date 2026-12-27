// The hall: a round glass pavilion with a landscape outside, lights, polished floor, name in lights, road sign, camera and motion.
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
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 120), BG = 0x06080b;
    scene.background = new T.Color(BG).convertSRGBToLinear();

    // Each kind of car gets its own view through the glass, painted once: sky from horizon to top, sun position, and land. A small photograph of a similar place lights the car.
    const PLACES = {
      electric: { photo: 'coast', sky: ['#ffc9a0', '#d68f8f', '#5d6b94', '#16223c'], haze: '#c98f8a', dark: '#0b1420', sun: .3, land: 'coast', ground: 0x0a0c0f, shine: .8, tint: [.96, .98, 1], turn: 2.2 },
      sedan: { photo: 'city', sky: ['#e6a884', '#84758c', '#36466a', '#101a30'], haze: '#6a6a80', dark: '#090c14', sun: .62, land: 'city', ground: 0x0a0b0e, shine: .5, tint: [.97, .98, 1], turn: 0 },
      suv: { photo: 'hills', sky: ['#fbd6a8', '#d3a284', '#6f8298', '#1f3249'], haze: '#c59c82', dark: '#0c1513', sun: .4, land: 'hills', ground: 0x0b0c0a, shine: .75, tint: [1, .97, .93], turn: 1.2 },
      truck: { photo: 'desert', sky: ['#f7c79a', '#d18f7c', '#7d6e8a', '#262c48'], haze: '#c08a7a', dark: '#1a0f12', sun: .55, land: 'mesas', ground: 0x0e0b0c, shine: .75, tint: [1, .96, .92], turn: .4 },
    }, SPAN = 19, ROOF = 5.6;
    let place0 = '';
    const pano = document.createElement('canvas'), panoTex = new T.CanvasTexture(pano), PW = innerWidth < 760 ? 2048 : 4096, PH = 768; pano.width = PW; pano.height = PH; panoTex.encoding = T.sRGBEncoding; panoTex.wrapS = T.RepeatWrapping; panoTex.repeat.x = 2; panoTex.anisotropy = 8;
    const outside = new T.MeshBasicMaterial({ map: panoTex, side: T.BackSide, depthWrite: false }), around = new T.Mesh(new T.CylinderGeometry(60, 60, 24, 96, 1, true), outside); around.position.y = 9; around.renderOrder = -10; scene.add(around); // from 3 m below to 21 m above the floor
    function paintPlace({ sky, haze, dark, sun, land }) {
      const real = pano.getContext('2d'), spare = Object.assign(document.createElement('canvas'), { width: PW, height: PH }), sx = spare.getContext('2d'); let x = real; const W = PW, H = PH, M = H / 24, low = H - 4.4 * M, k = W / 4096, TAU = Math.PI * 2; let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, mixC = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
      const wave = (u, n, f, salt) => { let v = 0, a = 1, sum = 0; for (let i = 0; i < n; i++) { v += a * Math.sin(u * TAU * Math.round(f * 1.9 ** i) + salt * (i + 1) * 2.4); sum += a; a *= .52; } return v / sum; }; // whole waves, so the picture joins up
      const soften = (px, fn) => { sx.clearRect(0, 0, W, H); x = sx; fn(); x = real; x.filter = `blur(${px * k}px)`; x.drawImage(spare, 0, 0); x.filter = 'none'; }; // Draw many things sharp, then blur them once
      const g = x.createLinearGradient(0, low, 0, 0); sky.forEach((c, i) => g.addColorStop([0, .16, .45, 1][i], c)); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (const dx of [-W, 0, W]) { x.save(); x.translate(sun * W + dx, low - M * .6); x.scale(2.6 * k, 1); const r = x.createRadialGradient(0, 0, 0, 0, 0, 9 * M); r.addColorStop(0, '#fff1d6f0'); r.addColorStop(.12, '#ffdca8a8'); r.addColorStop(.45, '#ffb98040'); r.addColorStop(1, '#ffb98000'); x.fillStyle = r; x.fillRect(-9 * M, -9 * M, 18 * M, 18 * M); x.restore(); }
      soften(5, () => { for (let i = 0; i < 46; i++) { const y = low - (1.4 + rnd() ** 1.6 * 14) * M, cx = rnd() * W, w = (90 + rnd() * 420) * k, h = (.05 + rnd() * .2) * M, near = 1 - Math.min(1, (low - y) / (12 * M)); x.fillStyle = mixC(sky[2], near > .5 ? '#ffd9b8' : '#c9b3c4', .35 + near * .5) + '66'; for (const dx of [-W, 0, W]) { x.beginPath(); x.ellipse(cx + dx, y, w, h, 0, 0, TAU); x.fill(); } } });
      // Far land is pale with haze; each nearer layer is darker, with mist lying at its foot.
      const layer = (depth, h, soft) => soften(soft, () => { const c = mixC(haze, dark, depth), f = x.createLinearGradient(0, low - 5 * M, 0, low + .6 * M); f.addColorStop(0, c); f.addColorStop(1, mixC(c, haze, .42 * (1 - depth) + .12)); x.fillStyle = f; x.beginPath(); x.moveTo(-20, H); for (let i = -20; i <= W + 20; i += 2) x.lineTo(i, low - h(((i + W) % W) / W, i) * M); x.lineTo(W + 20, H); x.fill(); });
      const pines = (u, i, a) => a * Math.abs(((i * .11 / k + Math.sin(i * .013 / k) * 3) % 1 + 1) % 1 - .5) * (1.1 + Math.sin(i * .37 / k) * .6);
      if (land === 'hills') { layer(.12, u => 4.2 + 1.5 * wave(u, 6, 3, 1), 3); layer(.3, u => 3 + 1.3 * wave(u, 6, 4, 2.2), 2.4); layer(.52, (u, i) => 2 + 1.0 * wave(u, 5, 5, 3.1) + pines(u, i, .3), 1.8); layer(.76, (u, i) => 1.15 + .7 * wave(u, 4, 4, 4.4) + pines(u, i, .7), 1.4); layer(.94, (u, i) => .35 + .4 * wave(u, 4, 6, 5.2) + pines(u, i, 1.3), 1.6); }
      if (land === 'mesas') { const table = (u, f, s) => { const v = wave(u, 3, f, s); return clamp((v + .02) * 7, 0, 1) * .72 + clamp((v - .3) * 9, 0, 1) * .28 + .05 * wave(u, 3, 60, s); }; layer(.1, u => 1.2 + 3.1 * table(u, 5, 1), 2.6); layer(.3, u => .8 + 2.9 * table(u, 4, 2.7), 2); layer(.55, u => .6 + 1.5 * table(u, 6, 3.9), 1.8); layer(.8, u => .5 + .5 * wave(u, 6, 5, 4), 1.4); layer(.95, u => .1 + .25 * wave(u, 6, 9, 6), 1.6); }
      if (land === 'coast') { layer(.14, u => 1.9 * Math.max(0, wave(u, 5, 2, 1) + .12) * 2.2, 2.6); layer(.34, u => 1.9 * Math.max(0, wave(u, 5, 3, 3.4) - .12) * 2.4, 2); const w = x.createLinearGradient(0, low, 0, low + 2.4 * M); w.addColorStop(0, mixC(sky[0], sky[2], .35)); w.addColorStop(1, mixC(sky[2], dark, .6)); x.fillStyle = w; x.fillRect(0, low, W, H - low); soften(1.2, () => { for (let i = 0; i < 900; i++) { const y = low + rnd() ** 1.8 * 2.6 * M, px = (sun + (rnd() - .5) * rnd() * 1.1 + 1) % 1 * W; x.fillStyle = `rgba(255,226,190,${.1 + rnd() * .4})`; x.fillRect(px, y, (8 + rnd() * 50) * k, 1.6); } }); }
      if (land === 'city') {
        const towers = (depth, tall, wide, lights, soft) => soften(soft, () => { const c = mixC(haze, dark, depth), spots = []; for (let i = 0; i < W;) { const w = Math.min(W - i, (wide * (.6 + rnd())) * k), h = tall * (.3 + rnd() ** 1.7 * .9) * M, f = x.createLinearGradient(0, low - h, 0, low); f.addColorStop(0, c); f.addColorStop(1, mixC(c, haze, .3 * (1 - depth) + .08)); x.fillStyle = f; x.fillRect(i, low - h, w + 1, H); if (rnd() > .7) x.fillRect(i + w * .3, low - h - .3 * M, w * .4, M); for (let a = i + 5 * k; a < i + w - 5 * k; a += 7 * k) for (let b = low - h + 7; b < low - 4; b += 9) if (rnd() < lights) spots.push([a, b]); i += w + (rnd() < .25 ? rnd() * 40 * k : 0); } for (const [a, b] of spots) { x.fillStyle = `rgba(${rnd() > .3 ? '255,206,140' : '196,220,255'},${.35 + rnd() * .6})`; x.fillRect(a, b, 3.4 * k, 4.4); } });
        towers(.18, 5.2, 60, .1, 2.8); towers(.42, 4.4, 74, .16, 2.2); towers(.7, 3.2, 90, .2, 1.8); layer(.95, u => .25 + .2 * wave(u, 4, 12, 2), 2);
        for (let i = 0; i < 170; i++) { const px = rnd() * W, y = low - (rnd() * 1.1 - .2) * M, r = 4 + rnd() * 9; x.fillStyle = `rgba(${['255,190,120', '255,226,180', '255,96,70', '180,214,255'][Math.floor(rnd() * 4)]},${.18 + rnd() * .4})`; x.beginPath(); x.ellipse(px, y, r * k * .5, r, 0, 0, TAU); x.fill(); } // street lights out of focus
      }
      const f = x.createLinearGradient(0, low + .3 * M, 0, low + 2.6 * M); f.addColorStop(0, mixC(dark, haze, .12) + '00'); f.addColorStop(1, mixC(dark, haze, .1)); x.fillStyle = f; x.fillRect(0, low, W, H - low); panoTex.needsUpdate = true;
    }

    // Reflections come from a small copy of the hall: the view outside, the round ceiling light and the light lines.
    const room = new T.Scene(), sky = new T.Mesh(new T.SphereGeometry(40, 48, 32), new T.MeshBasicMaterial({ side: T.BackSide })), lamps0 = []; room.add(sky);
    const glow = (geo, k, x, y, z) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide })); m.position.set(x, y, z); lamps0.push([m.material.color, k]); room.add(m); return m; };
    glow(new T.CircleGeometry(3.4, 64).rotateX(Math.PI / 2), 5.5, 0, ROOF, 0); glow(new T.RingGeometry(3.4, 30, 64).rotateX(Math.PI / 2), .035, 0, ROOF + .02, 0); glow(new T.CircleGeometry(40, 40).rotateX(Math.PI / 2), .035, 0, -.6, 0);
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, m = glow(new T.PlaneGeometry(9, .16).rotateX(Math.PI / 2), 9, Math.cos(a) * 9.6, ROOF - .05, Math.sin(a) * 9.6); m.rotation.y = -a; }
    glow(new T.PlaneGeometry(11, .5), 4.5, 0, 3.4, 9); glow(new T.PlaneGeometry(11, .5), 4.5, 0, 3.4, -9); glow(new T.PlaneGeometry(5, .22).rotateY(Math.PI / 2), 3.4, -9, 3.6, 0); glow(new T.PlaneGeometry(5, .22).rotateY(Math.PI / 2), 3.4, 9, 3.6, 0);
    const pm = new T.PMREMGenerator(gl); let envMap = null;

    const sun = new T.DirectionalLight(0xf2fbff, .75); sun.position.set(-1.5, 12, 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 20 }); scene.add(sun);

    // Mirror floor: softer with distance from the car, fading into the dark at the edge.
    const base = T.Reflector.ReflectorShader;
    const floor = new T.Reflector(new T.CircleGeometry(SPAN, 96), { textureWidth: innerWidth < 760 ? 640 : 1024, textureHeight: innerWidth < 760 ? 640 : 1024, clipBias: .001, multisample: 4, type: T.HalfFloatType, shader: {
      uniforms: { ...T.UniformsUtils.clone(base.uniforms), dim: { value: 1 }, eye: { value: cam.position } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 at; void main(){ vUv = textureMatrix * vec4(position, 1.); at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float dim; uniform vec3 eye; varying vec4 vUv; varying vec2 at;
        void main(){ vec2 uv = vUv.xy / vUv.w; vec3 c = vec3(0.); float r = length(at), grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5, s = .0016 + .0002 * r, w = 0.;
          for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float k = 1. / (1. + float(i * i + j * j)); c += min(texture2D(tDiffuse, uv + vec2(float(i) + grain, (float(j) + grain) * 1.8) * s).rgb, vec3(6.)) * k; w += k; }
          // Large polished slabs: thin joints, slight differences in tone, more mirror at low angles.
          vec2 slab = at / 2.4, cell = floor(slab), f = abs(fract(slab) - .5); float px = fwidth(slab.x) + fwidth(slab.y), joint = smoothstep(.4965 - px * .5, .4965 + px * .5, max(f.x, f.y)) * (1. - smoothstep(.02, .16, px));
          float tone = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453), low = pow(1. - clamp(normalize(eye - vec3(at.x, 0., -at.y)).y, 0., 1.), 3.);
          vec3 stone = vec3(.021, .022, .024) * (.85 + .3 * tone) + vec3(.06, .063, .068) * dim * exp(-r * r / 46.);
          gl_FragColor = vec4(stone * (1. - joint * .75) + c / w * mix(.16, .62, low) * (1. - joint * .5) * (.93 + .1 * tone), 1.);
        }` } });
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const shade = new T.Mesh(new T.CircleGeometry(12, 48), new T.ShadowMaterial({ opacity: .55 })); shade.rotation.x = -Math.PI / 2; shade.position.y = .002; shade.receiveShadow = true; scene.add(shade);

    // A photo of the car stands in the hall: the floor mirrors it, and a soft shadow holds it down. The photo itself is drawn on top by trip.js, so its colors stay true.
    const guests = new T.Group(); guests.visible = false; scene.add(guests); { const look = floor.onBeforeRender; floor.onBeforeRender = (...a) => { guests.visible = true; const w = wallM.uniforms.k, k = w.value; w.value *= .7; tube.color.multiplyScalar(.28); look(...a); tube.color.multiplyScalar(1 / .28); w.value = k; guests.visible = false; }; }
    const stain = (() => {
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 640; c.height = 320; const box = (l, w, blur, a) => { x.filter = `blur(${blur}px)`; x.fillStyle = `rgba(0,0,0,${a})`; x.beginPath(); x.roundRect(320 - l * 50, 160 - w * 50, l * 100, w * 100, 40); x.fill(); };
      box(4.7, 2.0, 30, .75); box(4.3, 1.72, 13, .8); x.filter = 'blur(5px)'; x.fillStyle = '#000'; for (const a of [-1.345, 1.345]) for (const b of [-.8, .8]) { x.beginPath(); x.ellipse(320 + a * 100, 160 + b * 100, 26, 15, 0, 0, 7); x.fill(); }
      const m = new T.Mesh(new T.PlaneGeometry(6.4, 3.2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, color: 0 })); m.position.y = .008; m.visible = false; scene.add(m); return m;
    })();

    // The room around a photo: a ribbed wall washed with light, a green line at its foot, and a light frame hanging over the car.
    const rig = new T.Group(), ROOM = 11.5; rig.visible = false; scene.add(rig);
    const wallM = new T.ShaderMaterial({ side: T.BackSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 at; void main(){ at = vec2(uv.x * 72.24, position.y + 2.8); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float k; varying vec2 at;
      void main(){ float px = fwidth(at.x), rib = fract(at.x / .24), edge = px / .24, round = mix(.5 + .5 * sin(rib * 6.2832), .5, smoothstep(.15, .6, edge)), panel = abs(fract(at.x / 3.01) - .5) * 3.01;
        float foot = exp(-at.y * 1.05), head = exp(-(5.6 - at.y) * .8), pool = .55 + .45 * cos(at.x / 3.01 * 6.2832);
        vec3 c = vec3(.012, .013, .0135) + (vec3(.62, .69, .67) * foot * .34 + vec3(1., .86, .7) * head * pool * .42) * (.3 + .7 * round);
        float slot = 1. - smoothstep(.022, .022 + px, abs(panel - 1.505)); c = mix(c, vec3(1.5, 1.42, 1.3), slot * step(.35, at.y) * step(at.y, 5.1));
        c += vec3(.03, .62, .36) * (1. - smoothstep(.03, .05, abs(at.y - .07))) * 1.1; gl_FragColor = vec4(c * k, 1.); }` });
    { const w = new T.Mesh(new T.CylinderGeometry(ROOM, ROOM, ROOF, 160, 1, true), wallM); w.position.y = ROOF / 2; rig.add(w); }
    const tube = new T.MeshBasicMaterial(), wire = new T.MeshBasicMaterial({ color: 0x050606 }), halo = new T.Group(); halo.position.y = 2.95; rig.add(halo);
    { const HL = 5.3, HW = 3.1, bar = (x, z, y, m, a, b, c) => { const o = new T.Mesh(new T.BoxGeometry(x, y, z), m); o.position.set(a, b, c); halo.add(o); }; for (const s of [-1, 1]) { bar(HL, .07, .05, tube, 0, 0, s * HW / 2); bar(.07, HW, .05, tube, s * HL / 2, 0, 0); bar(HL + .09, .09, .05, wire, 0, .05, s * HW / 2); bar(.09, HW + .09, .05, wire, s * HL / 2, .05, 0); for (const q of [-1, 1]) bar(.014, .014, ROOF, wire, s * HL * .4, ROOF / 2, q * HW / 2); } }

    // The building: round ceiling light, light lines, dark ceiling, slim posts and beams holding the glass.
    const lit = [], light1 = k => { const m = new T.MeshBasicMaterial({ side: T.DoubleSide }); lit.push([m.color, k]); return m; }, frameM = new T.MeshStandardMaterial({ color: 0x0b0c0d, roughness: .45, metalness: .6 });
    const roof = new T.Group(), posts = []; scene.add(roof); const up = (g, m, y) => { const o = new T.Mesh(g.rotateX(Math.PI / 2), m); o.position.y = y; roof.add(o); return o; };
    const moon = up(new T.CircleGeometry(3.4, 96), light1(1.7), ROOF); up(new T.RingGeometry(3.4, 3.62, 96), new T.MeshBasicMaterial({ color: 0x020202, side: T.DoubleSide }), ROOF - .01); up(new T.RingGeometry(3.6, SPAN + 1.5, 96), new T.MeshStandardMaterial({ color: 0x17191b, roughness: .8, side: T.DoubleSide }), ROOF + .02);
    { const line = light1(2.6), g = new T.PlaneGeometry(9, .07).rotateX(Math.PI / 2); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, m = new T.Mesh(g, line); m.position.set(Math.cos(a) * 9.6, ROOF - .02, Math.sin(a) * 9.6); m.rotation.y = -a; roof.add(m); } }
    for (const [y, h] of [[ROOF - .12, .3], [.06, .12]]) { const o = new T.Mesh(new T.CylinderGeometry(SPAN, SPAN, h, 96, 1, true), frameM.clone()); o.material.side = T.BackSide; o.position.y = y; scene.add(o); }
    { const g = new T.BoxGeometry(.2, ROOF, .07), thin = new T.BoxGeometry(.05, ROOF, .03); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, m = new T.Mesh(i % 4 ? thin : g, frameM); m.position.set(Math.cos(a) * SPAN, ROOF / 2, Math.sin(a) * SPAN); m.rotation.y = -a; scene.add(m); posts.push(m); } }

    // Platform: an edge light and a turntable scale.
    const deck = new T.Group(); deck.position.y = .006; scene.add(deck);
    const edgeM = new T.MeshBasicMaterial({ color: ICE, transparent: true, opacity: .95 });
    const rim = new T.Mesh(new T.RingGeometry(.994, 1, 200), edgeM), marks = []; rim.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 180; i++) { const a = i / 180 * Math.PI * 2, r = i % 15 ? .975 : .945; marks.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(a) * .987, 0, Math.sin(a) * .987); }
    const ticks = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(marks, 3)), new T.LineBasicMaterial({ color: ICE, transparent: true, opacity: .3 }));
    deck.add(rim, ticks);

    // Name screen at the back of the hall, always behind the car.
    const nc = document.createElement('canvas'); nc.width = 2048; nc.height = 512;
    const nameTex = new T.CanvasTexture(nc); nameTex.encoding = T.sRGBEncoding; nameTex.anisotropy = 8;
    const screen = new T.Mesh(new T.PlaneGeometry(4, 1), new T.MeshBasicMaterial({ map: nameTex, transparent: true, depthWrite: false, opacity: 0 })); screen.renderOrder = -5; scene.add(screen);
    function write(text) {
      const x = nc.getContext('2d'); x.clearRect(0, 0, 2048, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      let s = 430; const set = () => { x.font = `800 ${s}px Overpass, Arial, sans-serif` }; set();
      s = Math.min(s, s * 1980 / x.measureText(text).width); set(); x.fillText(text, 1024, 470); nameTex.needsUpdate = true;
    }

    // Road sign with the cost per mile, standing on the floor beside the car.
    const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 768; const signTex = new T.CanvasTexture(sc); signTex.encoding = T.sRGBEncoding; signTex.anisotropy = 8;
    const sign = new T.Group(), SW = 1.36, SH = 1.02; sign.visible = false; scene.add(sign);
    { const q = new T.Shape(), a = SW / 2, b = SH / 2, r = .1; q.moveTo(-a + r, -b); q.lineTo(a - r, -b); q.quadraticCurveTo(a, -b, a, -b + r); q.lineTo(a, b - r); q.quadraticCurveTo(a, b, a - r, b); q.lineTo(-a + r, b); q.quadraticCurveTo(-a, b, -a, b - r); q.lineTo(-a, -b + r); q.quadraticCurveTo(-a, -b, -a + r, -b);
      const face = new T.ShapeGeometry(q, 10), p = face.attributes.position, uv = face.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SW + .5, p.getY(i) / SH + .5);
      const steel = new T.MeshStandardMaterial({ color: 0x8b9294, metalness: 1, roughness: .38 }), put = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; sign.add(o); return o; };
      put(face, new T.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: .5, roughness: .42 }), 0, 1.5, .03); put(new T.ExtrudeGeometry(q, { depth: .02, bevelEnabled: false }), steel, 0, 1.5, .006); for (const x of [-.4, .4]) { put(new T.BoxGeometry(.06, 1.94, .035), steel, x, .97, -.02); put(new T.BoxGeometry(.24, .02, .24), steel, x, .01, -.02); } }
    function letter({ name, value, unit }) {
      const x = sc.getContext('2d'), fit = (t, y, s, w) => { do { x.font = `${w} ${s}px Overpass, Arial, sans-serif`; s -= 4; } while (x.measureText(t).width > 860); x.fillText(t, 512, y); }; x.fillStyle = '#0b7f5e'; x.fillRect(0, 0, 1024, 768); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 20; x.beginPath(); x.roundRect(36, 36, 952, 696, 60); x.stroke(); x.textAlign = 'center';
      fit(name, 178, 92, 700); fit(value, 516, 370, 800); fit(unit, 656, 100, 700); signTex.needsUpdate = true;
    }

    // The picture is drawn with real light levels first, then bright parts spill over a little, like in a camera.
    const half = { type: T.HalfFloatType }, full = new T.WebGLRenderTarget(4, 4, { ...half, samples: 4 }), small = [0, 1, 2, 3].map(() => new T.WebGLRenderTarget(4, 4, half)), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(); quad.frustumCulled = false; qs.add(quad);
    const pass = (u, f) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 p; uniform sampler2D t; ' + f });
    const pick = pass({ t: { value: null } }, 'void main(){ vec3 c = min(texture2D(t, p).rgb, vec3(12.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.1, 2.6, l), 1.); }'), blur = pass({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform vec2 d; void main(){ vec3 c = texture2D(t, p).rgb * .1964; for (int i = 1; i < 5; i++) { float k = i == 1 ? .1747 : i == 2 ? .1209 : i == 3 ? .0655 : .0405; c += (texture2D(t, p + d * float(i)).rgb + texture2D(t, p - d * float(i)).rgb) * k; } gl_FragColor = vec4(c, 1.); }');
    const final = pass({ t: { value: full.texture }, a: { value: small[0].texture }, b: { value: small[2].texture }, power: { value: 1 }, srgb: { value: 1 } }, `uniform sampler2D a, b; uniform float power, srgb;
      vec3 film(vec3 v){ v = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * v; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * v, 0., 1.); }
      void main(){ vec3 c = texture2D(t, p).rgb + texture2D(a, p).rgb * .22 + texture2D(b, p).rgb * .3; vec2 q = p - .5; c = film(c * power / .6 * (1. - .55 * dot(q, q))); c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.; gl_FragColor = vec4(c, 1.); }`);
    let exposure = 1;
    function draw(camera, w, h, out = null) { // w, h in real pixels, drawn into the lower left of the canvas, or into out
      w = Math.max(8, Math.floor(w)); h = Math.max(8, Math.floor(h)); if (full.width !== w || full.height !== h) { full.setSize(w, h); small.forEach((s, i) => s.setSize(Math.max(2, w >> (i < 2 ? 2 : 4)), Math.max(2, h >> (i < 2 ? 2 : 4)))); }
      const go = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(qs, flat); }; gl.setRenderTarget(full); gl.render(scene, camera);
      const auto = gl.shadowMap.enabled; gl.shadowMap.enabled = false; pick.uniforms.t.value = full.texture; go(pick, small[0]);
      for (const [i, j] of [[0, 1], [2, 3]]) { const { width: sw, height: sh } = small[i]; blur.uniforms.t.value = small[0].texture; blur.uniforms.d.value.set(1.2 / sw, 0); go(blur, small[j]); blur.uniforms.t.value = small[j].texture; blur.uniforms.d.value.set(0, 1.2 / sh); go(blur, small[i]); }
      final.uniforms.power.value = exposure; const r = gl.getPixelRatio(); if (!out) { gl.setRenderTarget(null); gl.setViewport(0, 0, w / r, h / r); } go(final, out); if (!out) gl.setViewport(0, 0, gl.domElement.width / r, gl.domElement.height / r); gl.setRenderTarget(null); gl.shadowMap.enabled = auto;
    }

    const photos = {};
    function setPlace(kind) {
      const p = PLACES[kind] || PLACES.electric; place0 = PLACES[kind] ? kind : 'electric'; const mine = place0; scene.background.setHex(p.ground).convertSRGBToLinear();
      const bake = () => { for (const [c, k] of lamps0) c.setRGB(k * p.tint[0], k * p.tint[1], k * p.tint[2]); sky.rotation.y = p.turn; const rt = pm.fromScene(room, .004); envMap?.dispose(); envMap = rt; scene.environment = rt.texture; };
      paintPlace(p); light(); const show = t => { sky.material.map = t; sky.material.color.setScalar(p.shine); sky.material.needsUpdate = true; bake(); wake(); }; sun.color.setRGB(...p.tint);
      if (photos[p.photo]) return show(photos[p.photo]); if (!envMap) { sky.material.color.setScalar(.04); bake(); }
      return new Promise(done => new T.TextureLoader().load(ROOT + 'pictures/place/' + p.photo + '.jpg', t => { t.encoding = T.sRGBEncoding; photos[p.photo] = t; if (place0 === mine) show(t); done(); }, undefined, done));
    }
    const fittings = (camera = cam) => { roof.visible = camera.position.y < ROOF - .3; posts.forEach(c => { c.visible = -c.position.x * Math.sin(yaw) + c.position.z * Math.cos(yaw) < 6; }); }; // Keep the camera's side of the hall clear

    const LENS = 28; let trip = null, from = null, look = 0, lean = [0, 0, 0];
    let items = [], opt = { overlay: false, open: false, lights: false, measure: false, spin: true, row: false, xray: false, aid: '', side: 0, seat: '' };
    let yaw = -.9, pitch = .06, zoom = 1, goal = { yaw: .72, pitch: .085 }, power = calm.matches ? 1 : 0, sun0 = 1, signal = null, shift = 0, wide = 3.2, far = 14, lift = 0, target = new T.Vector3(0, .7, 0), closeUp = 1, focus = new T.Vector3(), aim = new T.Vector3();
    let turned = 0, raf = 0, last = 0, visible = true, dirty = true, rest = 0, slow = 0, tweens = [], label = '', drag = null;
    const v = new T.Vector3();

    const wake = () => { dirty = true; if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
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

    function tick(t) {
      raf = 0; const gapMs = last ? t - last : 16, dt = Math.min(.05, gapMs / 1000); last = t; dirty = false;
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
      sun0 = near(sun0, trip ? trip.sun : opt.lights ? .22 : 1); streaks(dt); if (from) { from.k -= dt / .7; busy = true; if (from.k <= 0) from = null; } if (trip && !drag && look) look = near(look, 0);
      if (shadows) gl.shadowMap.needsUpdate = true;
      frame(); light(); draw(cam, gl.domElement.width, gl.domElement.height);
      onFrame(project, items, { yaw, busy, eye: cam.position });
      // Drop resolution on devices that can't keep up.
      if (gapMs > 45 && gapMs < 400) { if (++slow > 24 && ratio > 1) { ratio = Math.max(1, ratio * .75); slow = 0; gl.setPixelRatio(ratio); size(); } } else slow = Math.max(0, slow - 1);
      if ((busy || dirty) && visible && !document.hidden) raf = requestAnimationFrame(tick);
    }
    // Sitting inside: the camera stays at the driver's or a passenger's eyes and only turns.
    let sit = 0;
    function inside() {
      const it = items[0], e = opt.seat && items.length === 1 && it?.car.eyes?.[opt.seat], W = host.clientWidth, H = host.clientHeight; if (!e) { if (sit) { sit = 0; items.forEach(o => o.car.sit?.(false)); cam.fov = LENS; cam.near = .1; cam.updateProjectionMatrix(); } return false; }
      if (!sit) { sit = 1; cam.near = .03; it.car.sit(true); } const lens = W < H ? 86 : 68; if (cam.fov !== lens) { cam.fov = lens; cam.updateProjectionMatrix(); }
      const r = it.car.root.position; cam.position.set(r.x + e[0], e[1], r.z + e[2]); cam.lookAt(cam.position.x + Math.sin(yaw) * Math.cos(pitch), cam.position.y - Math.sin(pitch), cam.position.z - Math.cos(yaw) * Math.cos(pitch));
      cam.setViewOffset(W, H, W * (W < 760 ? 0 : opt.side), 0, W, H); screen.visible = sign.visible = deck.visible = false; roof.visible = true; posts.forEach(p => { p.visible = true; }); return true;
    }
    // Streaks of green light rush past while the camera moves, and one soft light runs along the body.
    const SN = 46, streak = new T.InstancedMesh(new T.BoxGeometry(1, .012, .012), new T.MeshBasicMaterial({ color: new T.Color(.16, 1.5, .85), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }), SN), seeds = Array.from({ length: SN }, (_, i) => ({ x: (i * 7.31) % 26 - 13, y: .03 + ((i * 3.7) % 10) / 10 * 2.6, z: (i % 2 ? 1 : -1) * (1.9 + ((i * 5.13) % 10) / 10 * 4.4), l: 1.2 + (i * 1.7) % 3.4, v: 5 + (i * 2.3) % 7 })); streak.frustumCulled = false; streak.visible = false; scene.add(streak);
    const sweep = new T.PointLight(0xdffcf0, 0, 7, 2); scene.add(sweep); let rush = 0; const sm = new T.Matrix4();
    function streaks(dt) {
      rush = mix(rush, trip ? trip.rush : 0, 1 - Math.exp(-dt * 4)); if (rush < .004) rush = 0; streak.visible = rush > 0 && !trip?.inside; streak.material.opacity = rush * .75; if (rush) dirty = true;
      if (streak.visible) { seeds.forEach((s, i) => { s.x += s.v * dt * (.4 + rush); if (s.x > 14) s.x -= 28; sm.makeScale(s.l * (.5 + rush), 1, 1).setPosition(s.x, s.y, s.z); streak.setMatrixAt(i, sm); }); streak.instanceMatrix.needsUpdate = true; }
      const L = items[0]?.car.L || 4; sweep.intensity = trip ? trip.inside ? .55 * (1 - trip.open) : 1.6 * rush : 0; if (trip?.inside) sweep.position.set(items[0]?.car.root.position.x || 0, 1.35, 0); else sweep.position.set(Math.sin(last * .0011) * L * .7, 2.1, 1.9);
    }
    const p3 = new T.Vector3(), a3 = new T.Vector3();
    function riding() {
      if (!trip || items.length !== 1) return false; const W = host.clientWidth, H = host.clientHeight, it = items[0], phone = W < 760, k = from ? ease(clamp(from.k, 0, 1)) : 0; p3.set(...trip.pos); if (trip.rush > .02 && !drag) look *= .95; a3.set(...trip.aim); const lag = it.car.root.position.x * trip.follow * (1 - (trip.stand || 0)); p3.x += lag; a3.x += lag;
      if (trip.stand) { const o = p3.clone().sub(a3), t = trip.stand; o.applyAxisAngle(cam.up, t * (.36 * Math.tanh(look / .36) + lean[0])); o.y += t * lean[1] * o.length(); o.multiplyScalar(1 + t * lean[2]); p3.copy(a3).add(o); if (p3.y < .25) p3.y = .25; }
      if (look && !(trip.stand > .5)) { const o = trip.inside ? a3.clone().sub(p3) : p3.clone().sub(a3); o.applyAxisAngle(cam.up, trip.inside ? look : look); if (trip.inside) a3.copy(p3).add(o); else p3.copy(a3).add(o); }
      if (k) { p3.lerp(from.pos, k); a3.lerp(from.aim, k); } p3.y = Math.max(.12, p3.y); cam.position.copy(p3); cam.lookAt(a3); const wideIn = trip.fov > 40 && phone ? 1.18 : 1, fov = mix(trip.fov * wideIn, from?.fov ?? 0, k); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; } cam.near = trip.fov > 30 ? .03 : .1; cam.updateProjectionMatrix();
      cam.setViewOffset(W, H, W * trip.off[0], H * trip.off[1], W, H); yaw = Math.atan2(-(p3.x - a3.x), p3.z - a3.z); it.car.sit?.(trip.inside > .5); it.car.root.visible = !trip.photo; deck.visible = !trip.inside; rig.visible = trip.photo && trip.stand > .01; if (moon) moon.visible = !phone && !rig.visible; sign.visible = false; screen.visible = rig.visible && trip.hello > .01 && !!label; if (screen.visible) { const s = phone ? 3.7 : 5.8; screen.material.opacity = trip.hello * .62; screen.rotation.y = -yaw; screen.scale.setScalar(s / 4); screen.position.set(Math.sin(yaw) * 8, phone ? 2.78 : 2.5, -Math.cos(yaw) * 8); } halo.position.y = phone ? 3.75 : 2.95; roof.visible = true; fittings(); if (trip.inside) { posts.forEach(p => { p.visible = true; }); roof.visible = true; } return true;
    }
    function frame() {
      if (riding()) return; rig.visible = false; if (moon) moon.visible = host.clientWidth >= 760; if (inside()) return; deck.visible = true;
      const W = host.clientWidth, H = host.clientHeight, phone = W < 760, n = need(yaw, pitch, W / H, phone ? .92 : .66, opt.open ? .72 : phone ? .74 : .62);
      const s = calm.matches ? 1 : .12; far = mix(far, n.d, s); target.lerp(n.c, s); if (Math.abs(far - n.d) > .004 || target.distanceTo(n.c) > .002) dirty = true;
      const d = far / closeUp, eye = v.copy(target).add(focus).clone(); cam.position.copy(eye).addScaledVector(n.dir, d); cam.position.y = Math.max(.12, cam.position.y); cam.lookAt(eye);
      shift = mix(shift, phone ? 0 : opt.side, s); if (Math.abs(shift - (phone ? 0 : opt.side)) > .001) dirty = true; cam.setViewOffset(W, H, W * shift, phone ? items.length === 1 && !opt.side && !calm.matches ? H * .07 : 0 : H * .035, W, H);
      const r = items.length ? Math.max(...items.map(i => Math.hypot(Math.abs(i.goal.x) + i.car.L / 2, Math.abs(i.goal.z) + i.car.W / 2))) + .55 : 3.2; wide = mix(wide, r, s); deck.scale.setScalar(wide);
      fittings();
      sign.visible = !!signal && !(phone && items.length === 1 && !calm.matches) && !opt.side && !opt.xray && zoom < 1.1 && !opt.row && !opt.overlay; if (sign.visible) { const a = signal.side, across = a * (phone ? d * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * .62 : Math.min(5.4, d * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * .74)), deep = phone ? 4.5 : 1.6; sign.position.set(target.x + Math.cos(yaw) * across + Math.sin(yaw) * deep, 0, target.z + Math.sin(yaw) * across - Math.cos(yaw) * deep); sign.rotation.y = -yaw - a * .22; sign.scale.setScalar(phone ? 1.5 : 1.22); }
      const back = 7.5, width = Math.min(15, (d + back) * 2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * (phone ? .96 : .42));
      screen.position.set(target.x + Math.sin(yaw) * back, 0, target.z - Math.cos(yaw) * back); screen.rotation.y = -yaw; screen.visible = !!label && !(phone && items.length === 1 && !calm.matches) && !opt.open && !opt.side && !opt.xray && !(phone && sign.visible); screen.scale.setScalar(width / 4); screen.position.y = width / 8 + (phone ? 1.6 : 1.8);
    }
    // Power runs 0 to 1 while the hall switches on.
    function light() {
      const p = power, day = (sun0 - .22) / .78, dim = mix(.2, 1, day) * clamp((p - .25) * 1.8, 0, 1), tint = PLACES[place0]?.tint || [1, 1, 1]; for (const [c, k] of lit) c.setRGB(k * dim * tint[0], k * dim * tint[1], k * dim * tint[2]);
      exposure = clamp(p * 1.3 - .3, .02, 1) * mix(.45, 1.02, day); floor.material.uniforms.dim.value = p * mix(.4, 1, day); wallM.uniforms.k.value = dim; tube.color.setScalar(3.4 * dim); outside.color.setScalar(.62 * clamp(p * 1.6 - .3, 0, 1) * mix(.75, 1, day)); sun.intensity = .9 * p * dim;
      edgeM.opacity = .9 * clamp(p * 2 - .6, 0, 1); ticks.material.opacity = .3 * clamp(p * 2 - .8, 0, 1);
    }
    const project = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * host.clientWidth, (1 - v.y) / 2 * host.clientHeight, v.z < 1]; };
    function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); wake(); }
    const sizer = new ResizeObserver(size); sizer.observe(host);
    const watcher = new IntersectionObserver(e => { visible = e.at(-1).intersectionRatio > .01; if (!visible) { tweens.forEach(w => { w.fn(1); w.done(); }); tweens = []; } wake(); }, { threshold: [0, .011] }); watcher.observe(host);
    document.addEventListener('visibilitychange', wake);

    host.addEventListener('pointerdown', e => { if (e.target.closest('button,a,select,input')) return; drag = [e.clientX, e.clientY]; host.setPointerCapture(e.pointerId); });
    host.addEventListener('pointermove', e => { if (!drag) return; if (trip) { look = clamp(look + (e.clientX - drag[0]) * (trip.inside ? .003 : -.005), -1.2, 1.2); drag = [e.clientX, e.clientY]; wake(); return; } goal.yaw -= (e.clientX - drag[0]) * (opt.seat ? .004 : .007); goal.pitch = clamp(goal.pitch + (e.clientY - drag[1]) * .004 * (opt.seat ? -1 : 1), opt.seat ? -.6 : .015, opt.seat ? .9 : 1.45); drag = [e.clientX, e.clientY]; rest = 5; onTurn(); wake(); });
    for (const n of ['pointerup', 'pointercancel']) host.addEventListener(n, () => { drag = null; });
    host.addEventListener('keydown', e => { if (e.target !== host) return; const m = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (!m) return; e.preventDefault(); goal.yaw += m[0]; goal.pitch = clamp(goal.pitch + m[1], .015, 1.45); rest = 5; onTurn(); wake(); });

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
      ride(s) {
        if (s && !trip) { const d = new T.Vector3(); cam.getWorldDirection(d); from = { k: calm.matches || !turned && !opt.side ? 0 : 1, pos: cam.position.clone(), aim: cam.position.clone().addScaledVector(d, Math.max(2, cam.position.distanceTo(target))), fov: cam.fov }; if (!from.k) from = null; look = 0; }
        if (!s && trip) { from = null; screen.material.opacity = .34; items.forEach(i => { i.car.root.visible = true; }); cam.fov = LENS; cam.near = .1; items.forEach(i => { i.car.sit?.(false); i.stale = true; }); cam.updateProjectionMatrix(); if (!opt.side) { this.view(.72, .085); yaw = goal.yaw; pitch = goal.pitch; closeUp = 1; focus.set(0, 0, 0); shift = 0; const n = need(yaw, pitch, host.clientWidth / host.clientHeight, host.clientWidth < 760 ? .92 : .66, host.clientWidth < 760 ? .74 : .62); far = n.d; target.copy(n.c); rest = 3; } }
        trip = s; if (s) wake(); else wake();
      },
      // Finishes anything still moving, for pictures and tests.
      settle() { tweens.forEach(w => { w.fn(1); w.done(); }); tweens = []; from = null; wake(); },
      model: () => items.length === 1 ? items[0].car : null,
      // Where the outside camera stands for a turn, tilt and closeness, as `shot` would place it.
      orbit(y, p, close, x, up, lifted) { const was = opt.open; opt.open = !!lifted; const W = host.clientWidth, H = host.clientHeight, phone = W < 760, n = need(y, p, W / H, phone ? .92 : .66, lifted ? .72 : phone ? .74 : .62); opt.open = was; const aim = n.c.clone().add(v.set(x * (items[0]?.car.L || 4) / 2, up, 0)), pos = aim.clone().addScaledVector(n.dir, n.d / close); pos.y = Math.max(.12, pos.y); return { pos: pos.toArray(), aim: aim.toArray(), fov: LENS }; },
      // Fades the picture back in after the camera jumps inside or out.
      cut() { const c = gl.domElement; if (calm.matches) return; c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' }); yaw = goal.yaw; pitch = goal.pitch; closeUp = zoom; focus.set(aim.x, aim.y, 0); wake(); },
      place(kind) { if (kind !== place0) { wake(); return setPlace(kind); } },
      // The road sign: { name, value, unit, side } or null. side -1 is left of the car, 1 is right.
      sign(s) { const k = JSON.stringify(s); if (k === JSON.stringify(signal)) return; signal = s; if (s) letter(s); wake(); },
      rename() { if (signal) letter(signal); write(label); wake(); },
      view(y, p) { const turn = Math.PI * 2; goal.yaw = y + Math.round((goal.yaw - y) / turn) * turn; goal.pitch = p; zoom = 1; aim.set(0, 0, 0); rest = 7; wake(); },
      // Close-up: x runs from nose (-1) to tail (1), up is in meters.
      shot(y, p, close = 1, x = 0, up = 0) { this.view(y, p); zoom = close; aim.set(x * (items[0]?.car.L || 4) / 2, up, 0); rest = 60; wake(); },
      start() { return tween(2.1, k => { power = k; }, t => t); },
      get options() { return opt; },
      // Small still of one car from one angle, drawn off screen.
      still(id, y, p, canvas, scale = 1) {
        const it = items.find(i => i.id === id); if (!it) return; const seen = it.car.root.visible, stained = stain.visible; it.car.root.visible = true; stain.visible = false; const w = canvas.width, h = canvas.height, keep = items, o = it.goal.clone(), was = it.car.root.position.clone(), state = [opt, power, sun0];
        const rt = this.rt ??= new T.WebGLRenderTarget(w, h); if (rt.width !== w) rt.setSize(w, h);
        const rigged = rig.visible; rig.visible = false; const hide = [...keep.filter(i => i !== it).map(i => i.car.root), screen, streak, deck, sign, ...(p > 1 ? [roof] : [])], c2 = cam.clone(); hide.forEach(x => { x.visible = false; });
        it.goal.set(0, 0, 0); it.car.root.position.set(0, 0, 0); items = [it]; opt = { ...opt, open: false }; it.car.look({ open: 0, ghost: 0, lamps: 0 }); power = 1; sun0 = 1; light(); gl.shadowMap.needsUpdate = true;
        const n = need(y, p, w / h, .9, .8); c2.clearViewOffset(); c2.fov = LENS; c2.near = .1; c2.aspect = w / h; c2.updateProjectionMatrix(); c2.position.copy(n.c).addScaledVector(n.dir, n.d / scale); c2.lookAt(n.c);
        const y1 = yaw; yaw = y; fittings(c2); draw(c2, w, h, rt); yaw = y1; const px = new Uint8Array(w * h * 4); gl.readRenderTargetPixels(rt, 0, 0, w, h, px); gl.setRenderTarget(null);
        const x = canvas.getContext('2d'), im = x.createImageData(w, h); for (let r = 0; r < h; r++) im.data.set(px.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4); x.putImageData(im, 0, 0);
        hide.forEach(e => { e.visible = true; }); streak.visible = rush > 0; it.car.root.visible = seen; stain.visible = stained; rig.visible = rigged; items = keep; it.goal.copy(o); it.car.root.position.copy(was); [opt, power, sun0] = state; it.car.look({ open: it.open, ghost: it.ghost, lamps: it.lamps }); light(); gl.shadowMap.needsUpdate = true; wake();
      },
      // Draws cars on display into another canvas inside a scene of its own (the garage). Returns a projector, or null while a car is loading.
      stage(canvas, { extra, spots, yaw: y, pitch: p, size: [sx, sz, sy] }) {
        const use = spots.map(s => [items.find(i => i.id === s.id), s]); if (use.some(u => !u[0])) return null;
        const cw = canvas.clientWidth, ch = canvas.clientHeight, k = Math.min(1, host.clientWidth / cw, host.clientHeight / ch), w = Math.floor(cw * k), h = Math.floor(ch * k); if (w < 2 || h < 2) return null;
        const state = [opt, power, sun0], was = use.map(([i]) => i.car.root.position.clone()), there = use.map(([i]) => i.car.root.visible), hide = [floor, stain, rig, streak, screen, around, deck, sign, roof, ...posts, ...items.filter(i => !use.some(u => u[0] === i)).map(i => i.car.root)], shown = hide.map(x => x.visible); hide.forEach(x => { x.visible = false; }); use.forEach(([i]) => { i.car.root.visible = true; });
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
