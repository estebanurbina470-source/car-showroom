// Draws a generic car whose outside size matches the spec sheet.
// The styling is made up: one body recipe per shape, not a copy of the real car.
// Real photos or 3D models replace it through data/media.json.
const CarBody = (() => {
  const T = THREE, IN = 0.0254;
  // x runs nose (0) to tail (1) as a share of length; heights are a share of overall height.
  const SHAPES = {
    suv: { hi: [[0, .5], [.04, .565], [.25, .635], [.55, .635], [.85, .665], [1, .64]], g: [.235, .415, .6, .865, .975], roof: .95, d: .845, sill: .25, wheel: .365, ax: [.192, .787], clad: 1 },
    hatch: { hi: [[0, .5], [.04, .565], [.23, .64], [.55, .645], [.85, .665], [1, .64]], g: [.21, .405, .57, .82, .97], roof: .94, d: .79, sill: .21, wheel: .365, ax: [.18, .815], clad: 1 },
    fastback: { hi: [[0, .44], [.05, .52], [.22, .62], [.55, .645], [.85, .69], [1, .66]], g: [.19, .42, .53, .74, .965], roof: .955, d: .8, sill: .2, wheel: .36, ax: [.18, .79] },
    boxy: { hi: [[0, .54], [.03, .6], [.25, .645], [.55, .64], [.85, .65], [1, .64]], g: [.24, .375, .6, .9, .98], roof: .97, d: .885, sill: .26, wheel: .39, ax: [.185, .775], clad: 1 },
    sedan: { hi: [[0, .42], [.05, .5], [.26, .635], [.55, .655], [.8, .7], [.96, .715], [1, .68]], g: [.25, .43, .53, .69, .875], roof: .95, d: .775, sill: .175, wheel: .335, ax: [.19, .775] },
    truck: { hi: [[0, .54], [.02, .6], [.24, .64], [.55, .635], [1, .635]], g: [.235, .345, .47, .6, .632], roof: .97, d: .6, sill: .34, wheel: .42, ax: [.165, .792], clad: 1, bed: [.645, .978] },
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // Monotone cubic through points, so outlines never overshoot.
  function curve(p) {
    const n = p.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return x => {
      x = clamp(x, p[0][0], p[n - 1][0]);
      let i = 0; while (i < n - 2 && x > p[i + 1][0]) i++;
      const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  }
  function grid(us, vs, fn) {
    const pos = [], idx = [], w = vs.length;
    for (const u of us) for (const v of vs) pos.push(...fn(u, v));
    for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < w - 1; j++) {
      const a = i * w + j, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

  // A headlight beam that fades with distance and towards its edge.
  const shaftMaterial = () => new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { power: { value: 1 } },
    vertexShader: 'varying float d; varying vec3 n, e; void main(){ d = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float power; varying float d; varying vec3 n, e; void main(){ float k = pow(abs(dot(n, e)), 2.) * pow(d, 2.2) * .3 * power; gl_FragColor = vec4(vec3(.86, .95, 1.) * k, 1.); }',
  });
  let glowMap;
  function glow() {
    if (glowMap) return glowMap;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.4, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return glowMap = new T.CanvasTexture(c);
  }

  const shapeOf = c => c.shape || (c.type === 'Truck' ? 'truck' : c.type === 'Sedan' ? 'sedan' : c.make === 'Tesla' ? 'fastback' : c.fuel === 'Electric' ? 'hatch' : c.len > 192 || c.model === 'Wrangler' ? 'boxy' : 'suv');
  const rowsOf = n => ({ 2: [2], 3: [3], 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [2, 3, 2], 8: [2, 3, 3] })[n] || [2, 3];

  function build(car, paint) {
    const kind = shapeOf(car), S = { ...SHAPES[kind] }, L = car.len * IN, W = car.wid * IN, H = car.hgt * IN, root = new T.Group();
    const hiF = curve(S.hi), R = S.wheel, wb = car.wb ? car.wb * IN : (S.ax[1] - S.ax[0]) * L, nose = (L - wb) * S.ax[0] / (1 - S.ax[1] + S.ax[0]), axles = [nose, nose + wb], arch = R + .05;
    let doorsPerSide = 2;
    if (S.bed) { // The cab keeps its real-world length and the bed takes the rest.
      const long = /regular cab/i.test(car.trim) ? 1.5 : /xtra|quad|super ?cab|extended|double cab access/i.test(car.trim) ? 2 : 2.34, a = nose + .42, at = k => (a + long * k) / L;
      if (long === 1.5) doorsPerSide = 1;
      S.g = [at(0), at(.28 * 2.34 / long), at(.6), at(1 - .075 * 2.34 / long), at(1)]; S.d = S.g[3]; S.bed = [S.g[4] + .013, .978];
      S.hi = [[0, .54], [.02, .6], [S.g[0], .64], [.6, .635], [1, .635]];
    }
    const ev = car.fuel === 'Electric';
    const M = {
      paint: new T.MeshPhysicalMaterial({ color: paint, metalness: .55, roughness: .34, clearcoat: 1, clearcoatRoughness: .02, side: T.DoubleSide }),
      glass: new T.MeshPhysicalMaterial({ color: 0x0d1216, metalness: .1, roughness: .06, clearcoat: 1, side: T.DoubleSide }),
      trim: new T.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .75, side: T.DoubleSide }),
      line: new T.MeshBasicMaterial({ color: 0x08090a, side: T.DoubleSide }),
      rubber: new T.MeshStandardMaterial({ color: 0x151515, roughness: .9 }),
      rim: new T.MeshStandardMaterial({ color: 0xb9bec4, metalness: .95, roughness: .22 }),
      brake: new T.MeshStandardMaterial({ color: 0x6b7076, metalness: .9, roughness: .4 }),
      caliper: new T.MeshStandardMaterial({ color: 0xd0201c, roughness: .4 }),
      drl: new T.MeshBasicMaterial({ color: 0xeafaff, side: T.DoubleSide, toneMapped: false }),
      head: new T.MeshStandardMaterial({ color: 0xa9b8c4, emissive: 0xfff3d6, emissiveIntensity: .08, roughness: .15, side: T.DoubleSide }),
      tail: new T.MeshStandardMaterial({ color: 0xa30d12, emissive: 0xff1a1a, emissiveIntensity: .15, roughness: .2, side: T.DoubleSide }),
      seat: new T.MeshStandardMaterial({ color: 0x3a3d42, roughness: .8 }),
      cargo: new T.MeshBasicMaterial({ color: 0x9deeff, transparent: true, opacity: .3, depthWrite: false, toneMapped: false }),
      edge: new T.LineBasicMaterial({ color: 0xc9f6ff, toneMapped: false }),
      shaft: shaftMaterial(),
      beam: new T.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, map: glow(), toneMapped: false, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }),
    };
    // Colors above are written as screen colors; the renderer works in linear light.
    for (const m of Object.values(M)) if (m.color) { m.color.convertSRGBToLinear(); if (m.isMeshStandardMaterial) m.envMapIntensity = m === M.trim || m === M.rubber ? .3 : 1; }
    const add = (g, m, shell) => { const o = new T.Mesh(g, m); o.castShadow = true; o.userData.shell = !!shell; root.add(o); return o; };

    // Seen from above, the body rounds off at nose and tail.
    const plan = x => {
      const end = (d, r, n) => d >= r ? 1 : Math.pow(Math.max(0, 1 - Math.pow(1 - d / r, n)), 1 / n);
      return W / 2 * end(x, .85, 3.1) * end(L - x, .6, 3.6);
    };
    const lo = x => { let y = S.sill + .05 * (1 - smooth(0, .5, x)) + .07 * (1 - smooth(0, .5, L - x)); for (const a of axles) { const q = arch * arch - (x - a) ** 2; if (q > 0) y = Math.max(y, R + Math.sqrt(q)); } return y; };
    const top = x => hiF(x / L) * H;
    const ref = .64 * H;
    const lean = (x, y) => { const q = (y - S.sill) / (ref - S.sill), k = .2 * Math.max(0, q - .5) ** 1.5 + .12 * Math.max(0, .3 - q); return k * (1 - smooth(0, .8, x)) - k * .7 * (1 - smooth(0, .6, L - x)); };
    const body = (x, v, side) => {
      const a = lo(x), b = top(x), w = plan(x), r = Math.min(.07, w);
      if (v <= 1) {
        const y = a + (b - a) * v, q = clamp((y - S.sill) / (ref - S.sill), 0, 1.1);
        let z = w * (1 - .07 * (1 - q) ** 3 - .035 * q * q * q + .02 * Math.exp(-(((q - .76) / .07) ** 2)) - .022 * Math.exp(-(((q - .36) / .16) ** 2)) * smooth(.9, 1.6, x) * smooth(.9, 1.6, L - x));
        const d = b - y; if (d < r) z -= r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2));
        return [x + lean(x, y) - L / 2, y, z * side];
      }
      const s = v - 1, z = Math.max(0, w * .965 - r) * (1 - s);
      let y = b + (.035 * (1 - (1 - s) ** 2) + .006 * Math.exp(-(((s - .4) / .12) ** 2)) * smooth(.25, .7, x)) * smooth(0, .3, x);
      if (S.bed && x > S.bed[0] * L && x < S.bed[1] * L && s > .07) y = b - .53;
      return [x + lean(x, b) - L / 2, y, z * side];
    };
    const warp = (a, b, n) => { const f = x => Math.acos(1 - 2 * x / L) / Math.PI; return steps(f(a), f(b), n).map(t => L * (1 - Math.cos(Math.PI * t)) / 2); };
    const lift = (fn, off, side) => (x, v) => {
      const e = .004, p = fn(x, v, side), a = fn(Math.min(L, x + e), v, side), b = fn(x, Math.max(0, v - e), side);
      const n = new T.Vector3(a[0] - p[0], a[1] - p[1], a[2] - p[2]).cross(new T.Vector3(b[0] - p[0], b[1] - p[1], b[2] - p[2])).normalize();
      if (Math.abs(p[2]) < .02 && (x < .02 || x > L - .02) && v <= 1) n.set(x < .02 ? -1 : 1, 0, 0);
      const out = new T.Vector3(p[0] - clamp(p[0], -L / 2 + 1, L / 2 - 1), v > 1 ? 1 : 0, p[2]);
      if (n.dot(out) < 0) n.negate();
      return [p[0] + n.x * off, p[1] + n.y * off, p[2] + n.z * off];
    };
    const both = (us, vs, fn, off, m, shell) => { for (const s of [1, -1]) add(grid(us, vs, off ? lift(fn, off, s) : (x, v) => fn(x, v, s)), m, shell); };

    let xs = warp(0, L, 340);
    if (S.bed) xs = xs.concat(S.bed.flatMap(b => [b * L - .001, b * L + .001])).sort((a, b) => a - b);
    const vs = [...steps(0, .82, 22), ...steps(.84, 1, 12), ...steps(1.015, 2, 14)];
    if (S.bed) vs.push(1.069, 1.071), vs.sort((a, b) => a - b);
    both(xs, vs, body, 0, M.paint, true);
    if (S.clad) both(warp(.03, L - .03, 260), steps(0, .16, 5), body, .008, M.trim, true);
    else both(warp(axles[0] + arch, axles[1] - arch, 40), steps(0, .09, 3), body, .006, M.trim, true);

    // Nose and tail. The nose face covers roughly the first few centimetres of length.
    const lampTop = kind === 'boxy' || kind === 'truck' ? .93 : .88, lampH = kind === 'boxy' || kind === 'truck' ? .24 : .13;
    both(warp(.014, .32, 30), steps(lampTop - lampH, lampTop, 8), body, .006, M.trim, true);
    both(warp(.02, .3, 26), steps(lampTop - .026, lampTop - .006, 2), body, .012, M.drl, true);
    for (const [u, w] of [[.045, .05], [.125, .07]]) both(warp(u, u + w, 8), steps(lampTop - lampH * .82, lampTop - .045, 4), body, .012, M.head, true);
    if (ev) both(warp(0, .02, 22), steps(lampTop - .022, lampTop - .01, 2), body, .01, M.drl, true);
    else {
      both(warp(0, .013, 22), steps(.4, lampTop - .03, 12), body, .007, M.trim, true);
      for (let i = 0; i < 5; i++) { const v = .45 + i * (lampTop - .52) / 4; both(warp(0, .012, 22), [v, v + .012], body, .015, M.brake, true); }
    }
    both(warp(0, .07, 26), steps(.1, ev ? .24 : .3, 6), body, .01, M.trim, true);
    both(warp(L - .24, L - .012, 26), steps(.74, .885, 7), body, .006, M.trim, true);
    both(warp(L - .22, L - .012, 26), steps(.845, .87, 2), body, .012, M.tail, true);
    both(warp(L - .16, L - .012, 26), steps(.765, .8, 2), body, .012, M.tail, true);
    if (!S.bed) both(warp(L - .012, L, 20), steps(.845, .87, 2), body, .012, M.tail, true);
    both(warp(L - .05, L, 20), steps(.06, .26, 5), body, .01, M.trim, true);
    const plate = add(new T.BoxGeometry(.012, .15, .31), new T.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .5 }), true);
    { const p = body(L - .0001, .55, 1); plate.position.set(L / 2 - .004 + (p[0] - (L / 2)), p[1], 0); }

    // Door gaps and handles.
    const gA = S.g.map(g => g * L), mid = (gA[1] + S.d * L) / 2 + .02 * L;
    const doors = doorsPerSide === 1 ? [axles[0] + arch + .07, gA[4] - .06] : [axles[0] + arch + .09, mid, Math.min(axles[1] - arch * .35, S.d * L)], last = doors[doors.length - 1];
    for (const x of doors) both([x - .004, x + .004], steps(.03, .985, 24), body, .003, M.line, true);
    both(warp(doors[0], last, 30), [.028, .038], body, .003, M.line, true);
    for (const x of doors.slice(1).map(d => d - .25)) both(steps(x, x + .17, 5), steps(.795, .83, 3), body, .022, M.paint, true);

    // Cabin.
    const roofY = curve([[S.g[0], top(gA[0]) / H - .012], [S.g[1], S.roof], [S.g[2], .985], [S.g[3], S.roof - .005], [S.g[4], top(gA[4]) / H - .012]]);
    const cabin = (x, v, side) => {
      const b = top(x) - .015, r = Math.max(b, roofY(x / L) * H), base = Math.min(W / 2 * .93, plan(x) * .955 - .015);
      const half = y => base * (1 - .2 * clamp((y - b) / (H - ref), 0, 1) ** 1.15);
      const bend = z => .2 * (z / (W / 2)) ** 2 * (1 - smooth(gA[0], gA[1] + .3, x)) - .1 * (z / (W / 2)) ** 2 * smooth(gA[3] - .2, gA[4], x);
      if (v <= 1) { const y = b + (r - b) * v, z = half(y); return [x + bend(z) - L / 2, y, z * side]; }
      const s = v - 1, z = half(r) * (1 - s);
      return [x + bend(z) - L / 2, r + .03 * (1 - (1 - s) ** 2) * smooth(gA[0], gA[1], x) * (1 - smooth(gA[3], gA[4], x)), z * side];
    };
    const cx = steps(gA[0], gA[4], 110);
    both(cx, [...steps(0, 1, 16), ...steps(1.02, 2, 12)], cabin, 0, M.glass, true);
    both(steps(gA[0] + .02, gA[4] - .01, 100), [...steps(.93, 1, 3), ...steps(1.01, 1.075, 3)], cabin, .009, M.paint, true);
    both(steps(gA[1] + .02, gA[3], 60), steps(1.06, 2, 12), cabin, .009, M.paint, true);
    both(steps(S.d * L, gA[4] - .005, 24), steps(0, 1, 14), cabin, .009, M.paint, true);
    if (doorsPerSide > 1) both(steps(mid - .035, mid + .035, 3), steps(0, .95, 12), cabin, .006, M.trim, true);
    both(steps(gA[0] + .1, S.d * L, 60), steps(0, .045, 2), cabin, .008, M.trim, true);
    if (car.type === 'SUV' && kind !== 'fastback') {
      both(steps(gA[3] - .02, gA[3] + .1, 6), steps(1.05, 2, 8), cabin, .02, M.paint, true);
      if (!ev) for (const s of [1, -1]) { const c = new T.CatmullRomCurve3(steps(gA[1] + .25, gA[3] - .15, 12).map((x, i) => { const p = cabin(x, 1.1, s); return new T.Vector3(p[0], p[1] + (i % 12 ? .032 : .004), p[2]); })); add(new T.TubeGeometry(c, 40, .014, 8), M.trim, true); }
    }
    for (const s of [1, -1]) {
      const m = add(new T.SphereGeometry(1, 24, 16), M.paint, true), p = cabin(gA[0] + (gA[1] - gA[0]) * .72, .12, s);
      m.scale.set(.07, .075, .115); m.position.set(p[0], p[1] + .05, p[2] + s * .13);
    }

    // Floor and wheels.
    const tub = add(new T.BoxGeometry(L * .9, .16, W * .7), M.trim); tub.position.set(0, S.sill + .07, 0);
    const wells = [];
    for (const a of axles) { const w = add(new T.BoxGeometry(arch * 1.94, arch * .8, W * .62), M.line, true); w.position.set(a - L / 2, Math.min(R + arch * .38, S.bed ? top(a) - .56 - arch * .4 : 9), 0); wells.push(w); }
    const tyreW = .225, prof = [[R * .68, -tyreW / 2], [R * .93, -tyreW / 2], [R * .985, -tyreW * .4], [R, -tyreW * .25], [R, tyreW * .25], [R * .985, tyreW * .4], [R * .93, tyreW / 2], [R * .68, tyreW / 2]].map(p => new T.Vector2(...p));
    const tyre = new T.LatheGeometry(prof, 56), spinners = [], n = kind === 'truck' ? 6 : kind === 'sedan' ? 10 : 7;
    const face = new T.Shape(); face.absarc(0, 0, R * .7, 0, Math.PI * 2);
    for (let i = 0; i < n; i++) { // Openings between the spokes
      const t = i / n * Math.PI * 2, g = Math.PI / n, h = new T.Path(), at = (rad, a) => [Math.cos(t + a) * R * rad, Math.sin(t + a) * R * rad];
      h.moveTo(...at(.22, -g * .3)); h.lineTo(...at(.6, -g * .74)); h.quadraticCurveTo(...at(.66, -g * .7), ...at(.655, -g * .5)); h.absarc(0, 0, R * .655, t - g * .5, t + g * .5, false); h.quadraticCurveTo(...at(.66, g * .7), ...at(.6, g * .74)); h.lineTo(...at(.22, g * .3)); h.closePath(); face.holes.push(h);
    }
    const rimGeo = new T.ExtrudeGeometry(face, { depth: .022, bevelEnabled: true, bevelThickness: .008, bevelSize: .006, bevelSegments: 2, curveSegments: 40 });
    const barrel = new T.CylinderGeometry(R * .7, R * .66, .17, 40, 1, true), disc = new T.CylinderGeometry(R * .5, R * .5, .02, 40), cap = new T.CylinderGeometry(R * .09, R * .1, .02, 20), cal = new T.BoxGeometry(R * .22, .05, R * .5);
    for (const a of axles) for (const s of [1, -1]) {
      const g = new T.Group(), spin = new T.Group(); g.position.set(a - L / 2, R, s * (W / 2 - tyreW / 2 - .015)); g.rotation.x = s * Math.PI / 2; g.add(spin);
      const put = (geo, m, y, to = spin) => { const o = new T.Mesh(geo, m); o.position.y = y; o.castShadow = true; to.add(o); return o; };
      put(tyre, M.rubber, 0); put(rimGeo, M.rim, tyreW / 2 - .03).rotation.x = -Math.PI / 2; put(barrel, M.trim, 0); put(disc, M.brake, .02); put(cap, M.rim, tyreW / 2 + .008);
      put(cal, M.caliper, .03, g).position.x = R * .42;
      spinners.push([spin, s]); root.add(g);
    }

    // Inside: seats, and a box holding the listed cargo volume.
    const inside = new T.Group(); root.add(inside);
    const floor = S.sill + .14, seatW = W * .235, box = (w, h, d, x, y, z, m, tilt = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.z = tilt; inside.add(o); return o; };
    const cabStart = gA[1] - L / 2, rows = rowsOf(car.seats);
    const pitch = rows.length > 2 ? .84 : kind === 'truck' ? .98 : .86;
    let back = 0;
    rows.forEach((n, i) => {
      const x = cabStart + .28 + i * pitch, y = floor + (car.type === 'Sedan' ? .16 : .26);
      for (let k = 0; k < n; k++) {
        const z = n === 2 ? (k ? 1 : -1) * W * .19 : (k - 1) * seatW * 1.03, w = n === 2 ? seatW * 1.1 : seatW * .96;
        box(.48, .13, w, x, y, z, M.seat, .08); box(.12, .54, w * .94, x + .27, y + .3, z, M.seat, -.2); box(.08, .15, w * .5, x + .35, y + .65, z, M.seat, -.2);
      }
      back = x + .42;
    });
    const vol = (car.cargo || 0) * .0283168; let cw = W * .6, ch, cl, cy, cxp;
    if (S.bed) { cw = W * .8; ch = .52; cl = vol / cw / ch; cy = top(S.bed[0] * L) - .27; cxp = S.bed[0] * L - L / 2 + .04 + cl / 2; }
    else if (car.type === 'Sedan') { ch = .42; cl = vol / cw / ch; cy = floor + .4; cxp = L / 2 - .2 - cl / 2; }
    else { ch = .82; cl = vol / cw / ch; cy = floor + .16 + ch / 2; cxp = Math.min(back + .05 + cl / 2, L / 2 - .1 - cl / 2); }
    if (vol) { const crate = box(cl, ch, cw, cxp, cy, 0, M.cargo);
    crate.add(new T.LineSegments(new T.EdgesGeometry(crate.geometry), M.edge)); }

    // Headlight pools for the night view.
    const beam = new T.Group(); beam.position.set(-L / 2, .012, 0); root.add(beam);
    for (const z of [1, -1]) { const o = new T.Mesh(new T.PlaneGeometry(4.6, 1.7), M.beam); o.rotation.x = -Math.PI / 2; o.position.set(-1.9, 0, z * W * .3); beam.add(o); }
    for (const z of [1, -1]) { const c = new T.Mesh(new T.ConeGeometry(.75, 4.2, 32, 1, true), M.shaft); c.rotation.z = -Math.PI / 2; c.position.set(-2.05, .62 * top(.2), z * W * .34); beam.add(c); }

    const shell = []; root.traverse(o => { if (o.userData.shell) shell.push(o); });
    const cut = new T.Plane(new T.Vector3(1, 0, 0), 1e3), solid = [M.paint, M.glass, M.trim, M.line];
    for (const m of Object.values(M)) if (!m.isShaderMaterial) m.clippingPlanes = [cut];
    // The same body as points of light, shown ahead of the scan line while a car arrives.
    const dots = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: 0x9deeff, size: .014, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    { const p = []; shell.slice(0, 2).concat(shell.filter(o => o.material === M.glass)).forEach(o => { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 5) p.push(a.getX(i), a.getY(i), a.getZ(i)); }); dots.geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3)); }
    const uncut = new T.Plane(new T.Vector3(-1, 0, 0), 1e3); dots.material.clippingPlanes = [uncut]; dots.visible = false; root.add(dots);
    const now = { open: 0, ghost: 0, lamps: 0 };
    return {
      root, L, W, H, lift: .95,
      paint: c => M.paint.color.set(c).convertSRGBToLinear(),
      roll: d => { for (const [g, s] of spinners) g.rotation.y += s * d / R; },
      // Everything behind x (in the hall) is solid; ahead of it is only dots. null ends the scan.
      scan(x) { dots.visible = x != null; cut.constant = x == null ? 1e3 : x; uncut.constant = -(x ?? 0); if (x != null) { cut.normal.set(-1, 0, 0); uncut.normal.set(1, 0, 0); } },
      // Each value runs from 0 to 1: body lifted off, see-through, headlights.
      look(next) {
        Object.assign(now, next); const { open, ghost, lamps } = now, k = Math.max(open * .86, ghost * .72);
        shell.forEach(o => { o.position.y = (o.userData.y ??= o.position.y) + open * .95; o.castShadow = k < .4; });
        for (const m of solid) { m.opacity = 1 - k; const t = k > .01; if (m.transparent !== t) { m.transparent = t; m.depthWrite = !t; m.needsUpdate = true; } }
        inside.visible = open > .02; wells.forEach(w => { w.visible = open < .02; });
        beam.visible = lamps > .01; M.beam.opacity = lamps * .8; M.shaft.uniforms.power.value = lamps; M.head.emissiveIntensity = .08 + lamps * 6; M.tail.emissiveIntensity = .5 + lamps * 3;
      },
      dispose() { root.traverse(o => { o.geometry?.dispose(); }); Object.values(M).forEach(m => m.dispose()); dots.material.dispose(); },
    };
  }

  return { build };
})();
