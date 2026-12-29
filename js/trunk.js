// The see-through car with your things in it. The body is the car of js/body.js in glass, sized from its measurements. The seats and the things are models at their real size (pictures/things.json).
// It draws what js/load.js worked out: a place in the trunk is in inches, x across, y from the front towards the tailgate, z up.
const Trunk = (() => {
  const T = THREE, IN = .0254, PAPER = 0xf7f8f8, still = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => 1 - (1 - t) ** 3;
  // How the glass looks: clear where a car has paint or a window, darker at its edges, with the drawn seams and lamps showing. The tailgate is left out, and so is the lid of a sedan; a thin line runs around the opening.
  const GLASS = {
    extensions: { derivatives: true },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vE, vO, vB; varying float vD; void main(){ vUv = uv; vO = position; vB = normal; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); vE = -p.xyz; vD = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform sampler2D tC, tM, tW; uniform vec4 arch, cut; uniform vec2 far; uniform vec3 belt; uniform float show, skin, lid; varying vec2 vUv; varying vec3 vN, vE, vO, vB; varying float vD;
      void main(){
        float paint = 0., red = 0., white = 0., line = 0.; vec3 c = vec3(.09, .11, .12);
        if (skin > .5) { if (skin < 1.5 && min(distance(vO.xy, arch.xz), distance(vO.xy, arch.yz)) < arch.w) discard; paint = texture2D(tM, vUv).b; vec3 w = texture2D(tW, vUv).rgb; red = w.g; white = w.r; c = texture2D(tC, vUv).rgb; }
        vec3 b = normalize(vB); if (skin < 1.5 && b.y > .25 && vO.x > belt.x && vO.x < belt.y && abs(vO.z) < belt.z) discard; // the body goes on under the windows, where nobody can see it in a real car
        if (lid > .5) { // cut: from which x, from which height, up to which height, how far to each side
          float d = min(min(vO.x - cut.x, vO.y - cut.y), min(cut.z - vO.y, cut.w - abs(vO.z))); if (lid < 1.5) d = min(d, (b.x - .46) * .3);
          if (d > 0.) discard; line = 1. - smoothstep(1.2, 2.4, -d / max(fwidth(d), 1e-5));
        }
        vec3 n = normalize(vN), e = normalize(vE); float f = 1. - abs(dot(n, e)), rim = pow(f, 3.), pane = skin > 1.5 ? smoothstep(.4, .6, white) : 0.; white = skin > 1.5 ? 0. : white;
        vec3 r = reflect(-e, n); float sky = smoothstep(.35, .95, r.y) * .07 + smoothstep(.72, .8, r.y) * smoothstep(-.5, .1, r.x) * .08;
        float clear = max(paint, pane), a = mix(skin > 1.5 ? .15 : .2, .03, clear) + rim * mix(.3, .42, clear); vec3 ink = mix(c * .55 + .05, vec3(.33, .38, .41), clear);
        ink = mix(ink, vec3(.74, .07, .06), red); a = mix(a, .8, red); ink = mix(ink, vec3(1.), white * .8);
        ink = mix(ink, vec3(.16, .19, .2), line); a = mix(a, .75, line);
        float A = a + sky - a * sky; vec3 k = (ink * a * (1. - sky) + vec3(sky)) / max(A, .001);
        gl_FragColor = vec4(k, A * show * (1. - smoothstep(far.x, far.y, vD)));
      }`,
  };
  // A model as tools/pack-things.mjs wrote it. Every triangle shares an edge with one before it or starts anew (h), names its third corner by how long ago it was new (x, 0: now), and a new corner is a small step (p, u, a) from where the edge suggests it.
  const unpack = m => {
    const num = s => Uint16Array.from(s, c => (c = c.charCodeAt(0)) - (c > 92 ? 36 : 35)), step = v => v & 1 ? -(v + 1) / 2 : v / 2, [h, x, a] = [m.h, m.x, m.a].map(num), p = m.p.map(num), u = m.u.map(num), n = m.n, P = new Int32Array(n * 3), U = new Int32Array(n * 3), i = new Uint16Array(h.length * 3), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let hi = 0, r = 0;
    const corner = (e0, e1, e2) => {
      const v = x[r++]; if (v) return hi - v; const k = hi++ * 3, near = e0 >= 0, by = near ? e1 * 3 : k - 3;
      for (let j = 0; j < 3; j++) { P[k + j] = step(p[j][k / 3]) + (near ? P[e0 * 3 + j] + P[e1 * 3 + j] - P[e2 * 3 + j] : k ? P[k - 3 + j] : 0); U[k + j] = step((j < 2 ? u[j] : a)[k / 3]) + (by >= 0 ? U[by + j] : 0); pos[k + j] = P[k + j] * m.s * IN; col[k + j] = 0; }
      let s = U[k] / 63, t = U[k + 1] / 63; const z = 1 - Math.abs(s) - Math.abs(t); if (z < 0) [s, t] = [(1 - Math.abs(t)) * (s < 0 ? -1 : 1), (1 - Math.abs(s)) * (t < 0 ? -1 : 1)]; const l = Math.hypot(s, t, z) || 1; nor[k] = s / l; nor[k + 1] = t / l; nor[k + 2] = z / l; col.fill(.28 + .72 * Math.min(1, U[k + 2] / 31.75), k, k + 3); return k / 3;
    };
    h.forEach((how, t) => { const o = t * 3, e = how < 3 ? how : (how - 4) % 3, f = (t - 1 - (how < 3 ? 0 : (how - 4 - e) / 3)) * 3; if (how === 3) for (let j = 0; j < 3; j++) i[o + j] = corner(-1); else { i[o] = i[f + (e + 1) % 3]; i[o + 1] = i[f + e]; i[o + 2] = corner(i[o], i[o + 1], i[f + (e + 2) % 3]); } });
    return { pos, nor, col, i };
  };
  let files; const models = url => files ??= fetch(url).then(r => r.json()).then(d => {
    const mats = d.materials.map(([, r, g, b, rough, metal]) => { const m = new T.MeshStandardMaterial({ color: new T.Color(r, g, b), roughness: rough, metalness: metal, vertexColors: true, envMapIntensity: metal ? 1.15 : 1 }); return m; }), out = {};
    const at = Object.fromEntries(d.materials.map((m, i) => [m[0], mats[i]]));
    for (const [id, m] of Object.entries(d.models)) {
      const { pos, nor, col, i } = unpack(m);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(i, 1)); m.g.forEach(([mat, a, c]) => g.addGroup(a, c, mat)); g.userData.keep = true; out[id] = g;
    }
    return { mats, at, geo: out };
  });

  function open(stage, { url, room = () => ({ top: 0, bottom: 0 }), small = innerWidth < 760 } = {}) {
    let gl; try { gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / Math.max(1, stage.clientWidth * stage.clientHeight)))); gl.outputEncoding = T.sRGBEncoding; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.setClearColor(PAPER, 1); stage.prepend(gl.domElement); gl.domElement.setAttribute('aria-hidden', 'true');
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .3, 40); scene.fog = new T.Fog(PAPER, 6, 12);
    { // A white studio with three large lamps
      const s = new T.Scene(), lamp = (w, h, x, y, z, k, c = [1, 1, 1]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c[0] * k, c[1] * k, c[2] * k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
      s.add(new T.Mesh(new T.BoxGeometry(30, 16, 30), new T.MeshBasicMaterial({ color: new T.Color(.52, .54, .55), side: T.BackSide }))); lamp(14, 7, 1, 7.6, 0, 4.2); lamp(4, 9, 13, 2, 7, 2.6, [1, .98, .95]); lamp(4, 9, 2, 2, -14, 2.2, [.94, .97, 1]); lamp(26, 26, 0, -7.9, 0, .5);
      const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(s, .02).texture; p.dispose();
    }
    const key = new T.DirectionalLight(0xffffff, 1.5); key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1024 : 2048); key.shadow.radius = 4; key.shadow.bias = -.0004; key.shadow.normalBias = .012; Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 9 }); scene.add(key, key.target);
    const std = (c, r = .8, m = 0, more) => new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: r, metalness: m, ...more });
    // Carpet: fine grain, so that a dark floor is not a flat color
    const grain = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128); let s = 3; for (let i = 0; i < d.data.length; i += 4) { s = s * 16807 % 2147483647; const v = 150 + s / 2147483647 * 105; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(7, 7); t.anisotropy = 8; return t; })();
    const M = { floor: std('#3b4042', .97, 0, { map: grain }), wall: std('#33383a', .95, 0, { map: grain }), sill: std('#b9bfc1', .35, .75), pan: std('#c9cecf', .7), bed: std('#2a2e30', .8), blue: new T.MeshBasicMaterial({ color: new T.Color(0x2f7df6).convertSRGBToLinear(), toneMapped: false, fog: false, transparent: true, opacity: .85 }), shade: new T.ShadowMaterial({ opacity: .16 }) };
    const ground = new T.Mesh(new T.PlaneGeometry(8, 8), M.shade); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    let kit = null, car = null, body = null, glass = [], inner = null, load = new T.Group(), out = new T.Group(), space = null, now = null, moves = [], raf = 0, born = 0, goal = null, from = null, went = 0; const things = new Map(), view = { a: .62, p: .5, r: 0, x: 0, y: 0, z: 0 }; scene.add(load, out);
    const rounded = (w, h, d, r) => { r = Math.min(r, w / 2 - .001, d / 2 - .001); const s = new T.Shape(), a = w / 2, b = d / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const e = Math.min(.012, h / 3), g = new T.ExtrudeGeometry(s, { depth: h - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 3, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.translate(0, -h + e, 0); return g; }; // its top is at 0
    const put = (to, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    const model = id => { const o = new T.Mesh(kit.geo[id], kit.mats); o.castShadow = o.receiveShadow = true; return o; };
    // A wheel housing: an arch over the wheel, as wide as it reaches into the trunk, with a round edge. Its open end is at z = 0.
    const hump = (long, wide, high) => {
      const e = Math.min(.05, wide * .6), n = 36, rows = [[0, 0], [0, -(wide - e) / 2], [0, -(wide - e)]], p = [], ix = []; for (let i = 1; i <= 7; i++) { const t = i / 7 * Math.PI / 2; rows.push([e * (1 - Math.cos(t)), -(wide - e) - e * Math.sin(t)]); } rows.push([e + (high - e) * .5, -wide], [high - .001, -wide]);
      for (const [inset, z] of rows) for (let i = 0; i <= n; i++) { const t = Math.PI * (1 - i / n), c = Math.cos(t), k = 1 - inset / high; p.push(Math.sign(c) * Math.abs(c) ** .74 * long / 2 * k, Math.sin(t) ** .74 * high * k, z); }
      for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new T.BufferGeometry(), uv = []; for (let i = 0; i < p.length; i += 3) uv.push(p[i] + p[i + 2], p[i + 1] - p[i + 2]); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
    };

    // Where the trunk is in this car. `s` is where its floor starts, behind the seat that stays up, and `e` where it ends.
    function measure(r) {
      const { c, box } = r, f = body.frame, q = c.shape; const W = box.W * IN, L = box.L * IN; let e, y, half;
      if (q.type === 'Truck') { e = f.bed[1] - .03; y = f.top(f.bed[0] + .1) - box.H * IN - .01; half = Math.min(body.W / 2 - .1, (c.wide || c.W + 14) * IN / 2); }
      else if (q.type === 'Sedan') { e = body.L / 2 - .2; y = f.top(e - L / 2) - .075 - box.H * IN; half = Math.min(body.W / 2 - .13, W / 2 + .2); }
      else { e = body.L / 2 - .17; y = clamp(f.roof(e - L * .6) - .085 - box.H * IN, .56, .84); half = Math.min(body.W / 2 - .13, W / 2 + .2); }
      return { s: e - L, e, y: Math.max(y, .4), W, L, half, back: (box.back || 0) * IN };
    }
    const world = (m, b, dy = 0) => [m.s - m.back + (b.y + b.Y) / 2 * IN, m.y + (b.z + b.Z) / 2 * IN + dy, ((b.x + b.X) / 2) * IN - m.W / 2];
    // Turns a thing so that its sides lie as the rules put it. Its model has the longest side along x, the shortest up and the middle one along z.
    function pose(b) {
      const d = b.t.d, q = new T.Quaternion(); if (b.turn != null) return q.setFromAxisAngle(new T.Vector3(0, 1, 0), (b.turn - 90) * Math.PI / 180);
      const goal = [b.Y - b.y, b.Z - b.z, b.X - b.x], own = [d[0], b.t.up ? d[2] : d[2], d[1]], ax = [null, null, null], used = new Set(), near = (i, j) => Math.abs(own[i] - goal[j]) < .06;
      for (const i of [1, 0, 2]) { const j = near(i, i) && !used.has(i) ? i : [0, 1, 2].find(j => !used.has(j) && near(i, j)); ax[i] = j; used.add(j); }
      const v = j => new T.Vector3(+(j === 0), +(j === 1), +(j === 2)), X = v(ax[0]), Y = v(ax[1]), Z = new T.Vector3().crossVectors(X, Y); return q.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z));
    }

    function shell(q) {
      if (body) { scene.remove(body.root); glass.forEach(o => o.material.dispose()); body.dispose(); } glass = [];
      body = CarBody.build(q, '#dfe3e4', small ? 1024 : 1536); const f = body.frame, keep = new Set([...f.wheels, f.shadow]);
      for (const o of [...body.root.children]) {
        if (keep.has(o)) continue; const m = o.material;
        if (!o.isMesh || !f.shell.includes(o) || m.isMeshBasicMaterial || m.transparent) { body.root.remove(o); if (o.isMesh) o.geometry.dispose(); continue; }
        const skin = m.map ? (m.defines.CABIN === '' ? 2 : 1) : 0; o.material = new T.ShaderMaterial({ ...GLASS, transparent: true, depthWrite: false, side: T.FrontSide, uniforms: { tC: { value: m.map }, tM: { value: m.bumpMap }, tW: { value: m.metalnessMap }, arch: { value: f.arch }, cut: { value: new T.Vector4() }, belt: { value: new T.Vector3(f.cab[0] + .04, q.type === 'Sedan' || q.type === 'Truck' ? f.cab[4] - .02 : 9, body.W / 2 - .1) }, lid: { value: 0 }, far: { value: new T.Vector2(5, 8) }, show: { value: 1 }, skin: { value: skin } } }); o.castShadow = false; o.renderOrder = 5; glass.push(o);
      }
      f.shadow.material.opacity = .4; f.wheels.forEach(w => w.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; })); scene.add(body.root); car = q; born = performance.now();
    }

    // The seats, the floor and the sides of the trunk
    function inside(r) {
      if (inner) { scene.remove(inner); inner.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); } inner = new T.Group(); scene.add(inner);
      const m = measure(r), { c, fold, box, third } = r, q = c.shape, truck = q.type === 'Truck', f = body.frame, wide = Math.min(body.W - .34, 1.62); now = { ...r, m };
      const pan = truck ? [f.cab[0] + .2, f.cab[4] - .06] : [f.cab[0] + .15, m.s + .06], floor = f.sill + .06; put(inner, rounded(pan[1] - pan[0], .05, body.W - .32, .12), M.pan, (pan[0] + pan[1]) / 2, floor + .02, 0);
      const row = (x, y, n, down = 0) => { // a bench in two parts; `down` is the share of it that is folded
        const k = wide / (53 * IN), low = y - .15; for (const [id, w, at, sh] of [['1', 19.6, -16.7, .4], ['2', 33.4, 9.8, .6]]) { const flat = down === 1 || down === sh, B = model('back' + id), C = model('cush' + id); for (const o of [B, C]) { o.scale.set(k, 1, 1); o.rotation.order = 'YXZ'; o.rotation.y = Math.PI / 2; }
          const z = at * IN * k * (down === .6 ? -1 : 1); C.position.set(x - .03, low - (flat ? .12 : 0), z); B.position.set(x - .03 - (flat ? .02 : 0), flat ? y - .085 : low + .02, z); B.rotation.x = flat ? -Math.PI / 2 : .13; inner.add(B, C); } };
      const house = (long, wide, high, mat, s) => { const o = put(inner, hump(long, wide, high), mat, f.arch.y, m.y - .006, s * m.half); if (s < 0) o.rotation.y = Math.PI; };
      // Child seats: behind the driver, behind the passenger, then in the middle
      const small = (x, y, n) => { for (let i = 0; i < Math.min(n || 0, 3); i++) { const o = model('child-seat'); o.rotation.y = Math.PI / 2; o.position.set(x - .4, y + .36, [.36, -.36, 0][i] * wide / 1.36); inner.add(o); } };
      const front = x => { for (const s of [1, -1]) { const o = model('front'); o.rotation.y = Math.PI / 2; o.position.set(x, floor + .16, s * body.W * .205); inner.add(o); } };
      if (truck) {
        const back = f.cab[4] - .26, two = f.cab[4] - f.cab[1] > 1.35; if (two) { row(back, floor + .36, 3); front(back - .92); small(back, floor + .36, r.kids); } else front(back);
        // The bed, at the size its maker gives
        const deep = box.H * IN, L = m.e - m.s; const o = put(inner, rounded(L, .05, m.half * 2, .03), M.bed, (m.s + m.e) / 2, m.y, 0); for (let i = -7; i <= 7; i++) put(inner, new T.BoxGeometry(L - .04, .008, .035), M.bed, (m.s + m.e) / 2, m.y + .004, i * m.half * 2 / 15.4);
        for (const s of [1, -1]) { put(inner, new T.BoxGeometry(L, deep, .03), M.bed, (m.s + m.e) / 2, m.y + deep / 2, s * (m.half + .015)); const w = m.half - m.W / 2; if (w > .03) house(Math.min(.95, L * .55), w, .23, M.bed, s); }
        put(inner, new T.BoxGeometry(.03, deep, m.half * 2), M.bed, m.s - .015, m.y + deep / 2, 0);
      } else {
        const last = third ? m.s - (c.L ?? box.L3full ?? 48) * IN + m.L : m.s; if (third) row(m.s, m.y, 3); const second = third ? last : m.s; row(second, m.y + (third ? .02 : 0), 3, fold); front(second - .86); small(second, m.y, r.kids);
        const L = m.L, w = m.half * 2; put(inner, rounded(L + .03, .05, w, .05), M.floor, m.s + L / 2, m.y, 0); if (m.back && fold < 1) 0;
        const over = f.arch.z * 2 + .05 - m.y, long = Math.min(1, 2 * Math.sqrt(Math.max(.04, f.arch.w ** 2 - Math.max(0, m.y - f.arch.z) ** 2)) + .22); for (const s of [1, -1]) house(long, Math.max(.05, m.half - m.W / 2), Math.max(.17, over), M.floor, s);
        put(inner, rounded(.05, .022, w * .94, .01), M.sill, m.e + .012, m.y + .006, 0);
      }
        if (space) { scene.remove(space); space.children.forEach(o => o.geometry.dispose()); } space = new T.Group(); scene.add(space);
      const lines = (x0, x1, z0, z1) => { const y0 = m.y + .004, h = box.H * IN - .004, t = .0036, bar = (a, b, c, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(a, b, c), M.blue); o.position.set(x, y, z); space.add(o); }; for (const y of [y0, y0 + h]) { for (const z of [z0, z1]) bar(x1 - x0, t, t, (x0 + x1) / 2, y, z); for (const x of [x0, x1]) bar(t, t, z1 - z0, x, y, (z0 + z1) / 2); } for (const x of [x0, x1]) for (const z of [z0, z1]) bar(t, h, t, x, y0 + h / 2, z); };
      lines(m.s, m.e, -m.W / 2, m.W / 2); if (m.back) lines(m.s - m.back, m.s, -m.W / 2, fold === 1 ? m.W / 2 : m.W * (fold - .5));
      key.position.set(m.s + 1.2, 5.6, 2.2); key.target.position.set(m.s + .2, .4, 0); ground.visible = !!r.left.length; ground.position.set(m.e, .002, -body.W / 2 - 4.3);
      // What stands open: the tailgate from the floor of the trunk to the roof, or a sedan's lid from behind the rear window
      const lid = truck ? 0 : q.type === 'Sedan' ? 2 : 1, cut = lid === 2 ? [f.cab[4] + .05, m.y + box.H * IN * .62, 9, m.half + .06] : [m.s, m.y + .012, f.roof(m.e - .25) - .07, 9]; for (const o of glass) { o.material.uniforms.lid.value = lid; o.material.uniforms.cut.value.set(...cut); } return m;
    }

    function carry(r, fresh) {
      const m = now.m, t = performance.now(), seen = new Set(), n = {}; let i = 0;
      const set = (b, pos, quat, where) => { const k = b.t.id + '#' + (n[b.t.id] = (n[b.t.id] || 0) + 1); let o = things.get(k); seen.add(k); if (!o) { o = b.t.id === 'own' ? own(b.t) : model(b.t.id === 'crateL' ? 'crateM' : b.t.id); if (b.t.id === 'crateL') o.scale.set(42 / 36, 30 / 25, 28 / 23); things.set(k, o); o.userData = { from: pos.clone().add(new T.Vector3(0, .22, 0)), turn: quat.clone(), new: 1 }; o.visible = still; } else o.userData = { from: o.position.clone(), turn: o.quaternion.clone(), new: 0 };
        if (o.parent !== where) where.add(o); Object.assign(o.userData, { pos, quat, at: t + (o.userData.new ? 90 : 0) + i++ * 35 }); moves.push(o); if (still || fresh) { o.position.copy(pos); o.quaternion.copy(quat); o.visible = true; } };
      moves = []; for (const b of [...r.put].sort((a, b) => a.z - b.z)) set(b, new T.Vector3(...world(m, b)), pose(b), load);
      // What stays home stands on the ground beside the car
      const up = new T.Quaternion().setFromEuler(new T.Euler(0, .5, Math.PI / 2)), flat = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2 - .22), along = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), .06), out4 = [...r.left].sort((a, b) => b.d[0] - a.d[0]).slice(0, 4); let far = -body.W / 2 - .16, x = m.e - .1, deep = 0;
      for (const t of out4) { const d = t.d, stands = t.id === 'golf', long = !stands && d[0] > 40, w = (stands ? 14 : long ? d[1] : d[0]) * IN, l = (stands ? 14 : long ? d[0] : d[1]) * IN; if (!long && deep && x + l > m.e + 1) { x = m.e - .1; far -= deep + .1; deep = 0; }
        set({ t }, new T.Vector3(long ? m.e + .12 - l / 2 : x + l / 2, (stands ? d[0] : d[2]) * IN / 2 + .004, far - w / 2), stands ? up : long ? along : flat, out); if (long) far -= w + .1; else { deep = Math.max(deep, w); x += l + .12; } }
      for (const [k, o] of things) if (!seen.has(k)) { o.parent.remove(o); if (!o.geometry.userData.keep) o.geometry.dispose(); things.delete(k); } if (still || fresh) moves = [];
    }
    const own = t => { const g = new T.BoxGeometry(t.d[0] * IN, t.d[2] * IN, t.d[1] * IN), o = new T.Mesh(g, std('#c9a377', .9)); o.castShadow = o.receiveShadow = true; return o; };

    // The camera stands where the trunk, the tail of the car, the load and what stays home all fit in the picture
    function aim(jump, a = view.a, p = view.p) {
      const m = now.m, f = body.frame, w = stage.clientWidth || 1, h = stage.clientHeight || 1, P = [], box = (x0, x1, y0, y1, z0, z1) => { for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) P.push([x, y, z]); }, W = body.W / 2, L = body.L / 2, R = f.arch.z; cam.aspect = w / h; gl.setSize(w, h, false); cam.updateProjectionMatrix();
      box(m.s - m.back * .6, m.e, m.y, m.y + now.box.H * IN + .06, -m.W / 2, m.W / 2); box(L - .35, L - .04, .32, m.y + .1, -W, W); box(f.arch.y - R, f.arch.y + R, .06, R * 2, W - .1, W);
      const S = new T.Box3(), v = new T.Vector3(); for (const o of things.values()) { const { pos, quat } = o.userData, g = o.geometry; g.boundingBox || g.computeBoundingBox(); S.makeEmpty(); for (const x of [g.boundingBox.min.x, g.boundingBox.max.x]) for (const y of [g.boundingBox.min.y, g.boundingBox.max.y]) for (const z of [g.boundingBox.min.z, g.boundingBox.max.z]) S.expandByPoint(v.set(x, y, z).multiply(o.scale).applyQuaternion(quat).add(pos)); box(S.min.x, S.max.x, S.min.y, S.max.y, S.min.z, S.max.z); }
      const F = [Math.cos(a) * Math.cos(p), Math.sin(p), Math.sin(a) * Math.cos(p)], X = [Math.sin(a), 0, -Math.cos(a)], Y = [-Math.cos(a) * Math.sin(p), Math.cos(p), -Math.sin(a) * Math.sin(p)], t = Math.tan(cam.fov * Math.PI / 360), free = room(), high = Math.max(80, h - free.top - free.bottom), tx = t * cam.aspect * .92, ty = t * .94 * high / h, dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; let c = [m.s, m.y, 0], r = 4;
      for (let i = 0; i < 12; i++) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of P) { const d = [q[0] - c[0], q[1] - c[1], q[2] - c[2]], k = Math.max(.3, r - dot(d, F)), x = dot(d, X) / k, y = dot(d, Y) / k; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const u = (x0 + x1) / 2 * r, w = (y0 + y1) / 2 * r; c = c.map((v, j) => v + X[j] * u + Y[j] * w); r *= Math.max((x1 - x0) / 2 / tx, (y1 - y0) / 2 / ty); }
      { let x1 = -9, x0 = 9; for (const q of P) { const d = [q[0] - c[0], q[1] - c[1], q[2] - c[2]], x = dot(d, X) / Math.max(.3, r - dot(d, F)); x1 = Math.max(x1, x); x0 = Math.min(x0, x); } const spare = Math.max(0, 1 - (x1 - x0) / 2 / tx); cam.setViewOffset(w, h, -w / 2 * spare * .62 * Math.cos(p) * Math.max(0, Math.sin(a + .3)), h / 2 - (free.top + high / 2), w, h); }
      goal = { a, p, x: c[0], y: c[1], z: c[2], r }; if (jump || still || !view.r) { Object.assign(view, goal); goal = null; } else { from = { ...view }; went = performance.now(); }
    }
    function draw(t) {
      raf = 0; if (!now) return; let busy = false; for (const o of moves) { const u = clamp((t - o.userData.at) / 280, 0, 1), e = ease(u), d = o.userData; if (u > 0) { o.visible = true; o.position.lerpVectors(d.from, d.pos, e); o.quaternion.slerpQuaternions(d.turn, d.quat, e); } if (u < 1) busy = true; } if (!busy) moves = [];
      if (goal) { const u = clamp((t - went) / 300, 0, 1), e = ease(u); for (const k of ['a', 'p', 'x', 'y', 'z', 'r']) view[k] = from[k] + (goal[k] - from[k]) * e; if (u < 1) busy = true; else goal = null; }
      const g = clamp((t - born) / 260, 0, 1); if (g < 1) busy = true; const { a, p, r } = view, k = [r + .9, r + 2.5]; for (const o of glass) { o.material.uniforms.show.value = still ? 1 : g; o.material.uniforms.far.value.set(...k); } scene.fog.near = k[0]; scene.fog.far = k[1];
      cam.position.set(view.x + Math.cos(a) * Math.cos(p) * r, view.y + Math.sin(p) * r, view.z + Math.sin(a) * Math.cos(p) * r); cam.lookAt(view.x, view.y, view.z); gl.shadowMap.needsUpdate = true; gl.render(scene, cam); api.drawn?.(cam, now); if (busy) kick();
    }
    const kick = () => { raf ||= requestAnimationFrame(draw); };
    const api = {
      ready: models(url).then(k => { kit = k; }), view, kick, el: gl.domElement,
      show(r, fresh) { const q = r.c.shape, other = car !== q; if (other) shell(q); inside(r); carry(r, fresh || other); aim(fresh || other); kick(); },
      size() { if (now) { aim(true); kick(); } }, // Turns the car, at once under a finger or softly by itself
      turn(a, p, hold) { a = clamp(a, -1.25, 1.5); p = clamp(p, .12, 1.5); if (hold) { goal = null; view.a = a; view.p = p; } else aim(false, a, p); kick(); }, now: () => now, point: (x, y, z) => new T.Vector3(x, y, z).project(cam), draw: () => draw(performance.now() + 1e4),
    };
    return api;
  }
  return { open, models, GLASS };
})();
