// The see-through car in the dark, for "How it works" on a car's page (tools/works.mjs). Runs in a page that tools/see-works.mjs opens, after draw.js.
// The skin shows only where it bends away, the machine inside is dim, and a part that is lit glows: amber for gas, blue for electricity, white for the rest.
// Every picture is the average of many, each with its lamps and its camera moved a little. Lit parts are drawn alone on black, and the page lays them over the dark car with `mix-blend-mode:screen`.
See.dark = async (things, w, h) => {
  const { M, works, V, clamp } = See, T = THREE, gl = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(17, w / h, 1, 60), car = new T.Group(), kit = await Trunk.models(things), ctx = gl.getContext(), lin = c => new T.Color(c).convertSRGBToLinear();
  gl.setPixelRatio(1); gl.setSize(w, h, false); gl.outputEncoding = T.sRGBEncoding; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.setClearColor(0x000000, 1); scene.add(cam, car);
  { // A dark studio: a wide lamp above, long ones behind and at the side, so that edges catch light
    const s = new T.Scene(), lamp = (w, h, x, y, z, k, c = [1, 1, 1]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c[0] * k, c[1] * k, c[2] * k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.BoxGeometry(30, 16, 30), new T.MeshBasicMaterial({ color: new T.Color(.045, .05, .055), side: T.BackSide }))); lamp(12, 3, 0, 7.6, -2, 2.4, [.92, .97, 1]); lamp(3, 9, 13, 3, -8, 3, [.86, .94, 1]); lamp(3, 8, -13, 2, 8, 1.4, [1, .97, .92]); const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(s, .02).texture; p.dispose();
  }
  const lamp = c => { const l = new T.DirectionalLight(c, 1); l.castShadow = true; l.shadow.mapSize.setScalar(1024); l.shadow.bias = -.0006; l.shadow.normalBias = .01; Object.assign(l.shadow.camera, { left: -3.3, right: 3.3, top: 2.2, bottom: -2.2, near: 1, far: 14 }); scene.add(l, l.target); return l; }, key = lamp('#fff'), sky = lamp('#d8e8f2');
  // What things are made of here: darker than in daylight. The seats and the dashboard step back most of all.
  for (const [k, [c, r, m]] of Object.entries({ alu: ['#7d868a', .5, .6], light: ['#858e92', .5, .4], steel: ['#7b858a', .36, .85], dark: ['#33393c', .55, .2], black: ['#1d2123', .6, 0], rubber: ['#17191a', .7, 0], pipe: ['#6d6a66', .4, .8], cable: ['#6d6052', .55, 0], cell: ['#4d565a', .5, .4], panel: ['#15181a', .85, 0] })) Object.assign(M[k], { color: lin(c), roughness: r, metalness: m });
  const flat = c => new T.MeshBasicMaterial({ color: c, toneMapped: false }), white = flat(0xffffff), black = flat(0x000000), seat = new T.MeshStandardMaterial({ color: lin('#2b3134'), roughness: .85, vertexColors: true, envMapIntensity: .7 });
  // A lit part is drawn in plain grey first. Its light and shade then become a glow, from deep in the shade to hot in the light.
  const GREY = new T.MeshStandardMaterial({ color: lin('#b9bcbd'), roughness: .48, envMapIntensity: .55 }), RAMP = { fuel: [[0, 66, 24, 0], [.2, 168, 74, 4], [.45, 240, 138, 24], [.72, 255, 188, 84], [1, 255, 240, 206]], volt: [[0, 4, 20, 78], [.2, 18, 66, 188], [.45, 48, 126, 250], [.72, 128, 184, 255], [1, 226, 240, 255]], plain: [[0, 34, 43, 49], [.2, 94, 112, 122], [.45, 166, 186, 197], [.72, 218, 230, 237], [1, 255, 255, 255]] };
  const glow = (kind, v) => { const r = RAMP[kind]; let i = 1; while (i < r.length - 1 && v > r[i][0]) i++; const a = r[i - 1], b = r[i], k = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map(c => a[c] + (b[c] - a[c]) * k); };
  // The skin of the car (textures of js/body.js: tM.b is paint, tW holds the lamps, the tail lights and the chrome)
  const SKIN = `uniform sampler2D tM, tW; uniform vec4 arch; uniform vec3 belt; uniform float skin; varying vec2 vUv; varying vec3 vN, vE, vO, vB; varying float vD;
    void main(){ float paint = 1., pane = 0.; vec3 w = vec3(0.); if (skin > .5) { if (skin < 1.5 && abs(vO.z) > belt.z - .28 && min(distance(vO.xy, arch.xz), distance(vO.xy, arch.yz)) < arch.w) discard; // the floor of a pickup's bed runs through between its wheel wells
      paint = texture2D(tM, vUv).b; w = texture2D(tW, vUv).rgb; }
      vec3 b = normalize(vB); if (skin < 1.5 && b.y > .25 && vO.x > belt.x && vO.x < belt.y && abs(vO.z) < belt.z) discard; // the body goes on under the windows, where nobody can see it in a real car
      vec3 n = normalize(vN), e = normalize(vE), r = reflect(-e, n); float f = 1. - abs(dot(n, e)), rim = pow(f, 2.8) * mix(.35, 1., smoothstep(-.75, .05, b.y)), soft = pow(f, 1.2), glass = skin > 1.5 ? smoothstep(.4, .6, w.r) : 0., line = (1. - max(paint, glass)) * (1. - w.b) * (1. - .62 * step(.9, b.y)), sky = smoothstep(.55, .98, r.y) * .075 + smoothstep(.74, .82, r.y) * smoothstep(-.5, .1, r.x) * .05, lamp = skin < 1.5 ? w.r : 0.; rim *= 1. - .62 * glass;
      gl_FragColor = vec4(vec3(.62, .75, .84) * (rim * 1.05 + soft * .03 + sky + line * (.075 + rim * .3) + w.b * (.16 + sky * 2.)) + vec3(.82, .93, 1.) * lamp * .95 + vec3(1., .10, .05) * w.g * .6, 1.); }`;
  // A pool of light on the floor that is gone before the floor ends
  const pool = (() => { const c = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), g = c.getContext('2d'), k = g.createRadialGradient(256, 256, 0, 256, 256, 256); [[0, 128], [.25, 108], [.45, 70], [.65, 34], [.82, 10], [.95, 0], [1, 0]].forEach(([at, v]) => k.addColorStop(at, `rgb(${v},${Math.round(v * 1.06)},${Math.round(v * 1.1)})`)); g.fillStyle = k; g.fillRect(0, 0, 512, 512); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; const o = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ map: t })); o.rotation.x = -Math.PI / 2; o.position.y = -.004; o.receiveShadow = true; scene.add(o); return o; })();
  let body = null, all = null, P = {}, q = null, skins = [], mirror = false;

  function build(shape, is) {
    if (body) { car.remove(body.root, all); body.dispose(); all.traverse(o => o.geometry && !o.geometry.userData.keep && o.geometry.dispose()); skins.forEach(o => o.material.dispose()); } q = shape; body = CarBody.build(q, '#dfe3e4', 2048); skins = []; const f = body.frame, fit = f.fit, W = body.W, L = body.L, truck = q.type === 'Truck'; pool.scale.set(L * 1.75, W * 2.7, 1);
    for (const o of [...body.root.children]) { if (f.wheels.includes(o)) continue; const m = o.material; if (!o.isMesh || !f.shell.includes(o) || m.isMeshBasicMaterial || m.transparent) { body.root.remove(o); continue; }
      o.material = new T.ShaderMaterial({ vertexShader: Trunk.GLASS.vertexShader, fragmentShader: SKIN, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tM: { value: m.bumpMap }, tW: { value: m.metalnessMap }, arch: { value: f.arch }, belt: { value: V(f.cab[0] + .04, q.type === 'SUV' ? 9 : f.cab[4] - .02, W / 2 - .1) }, skin: { value: m.map ? (m.defines.CABIN === '' ? 2 : 1) : 0 } } }); o.castShadow = false; o.renderOrder = 5; skins.push(o); }
    f.wheels.forEach(o => o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; if (m.parent === o) m.material = M.dark; else if (m.material.color && !m.material.userData.dim) { m.material.userData.dim = true; m.material.color.multiplyScalar(.62); } })); car.add(body.root);
    const made = works(body, q, is); all = made.all; P = made.P; const { one, two } = made.seats; car.add(all);
    const add = (name, id, x, y, z, k = 1, lean = 0) => { const o = new T.Mesh(kit.geo[id], seat); o.rotation.order = 'YXZ'; o.rotation.y = Math.PI / 2; o.rotation.x = lean; o.scale.x = k; o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; const g = new T.Group(); g.add(o); all.add(g); (P[name] ||= []).push(g); }, low = fit.floor, wide = Math.min(W - .34, 1.62), k = wide / (53 * See.IN), sedan = q.type === 'Sedan';
    const row = (name, x, y, tall = 1) => { for (const [id, at] of [['1', -16.7], ['2', 9.8]]) { const z = at * See.IN * k; add(name, 'cush' + id, x - .03, y - .15, z, k); add(name, 'back' + id, x - .03, y - .13, z, k, tall < 1 ? .2 : .13); P[name].at(-1).children[0].scale.y = tall; } };
    for (const s of [1, -1]) add(s > 0 ? 'driver' : 'front-seat', 'front', one, low + (sedan ? .08 : .16), s * W * .205); if (f.cab[4] - f.cab[1] > 1.35 || !truck) row('row2', two, low + (sedan ? .2 : .36), sedan ? .9 : 1); if (is.rows === 3) row('row3', two + .8, low + .4); aim();
  }
  // The car fills the picture, seen from its front left and a little from above
  function aim(a = Math.PI - 1.02, p = .48) {
    const P = [], L = body.L / 2, W = body.W / 2; for (const x of [-L, L]) for (const z of [-W, W]) for (const y of [0, body.frame.top(x)]) P.push(V(x, y, z)); for (const x of [body.frame.cab[1], body.frame.cab[3]]) for (const z of [-W * .8, W * .8]) P.push(V(x, body.H, z)); const F = V(Math.cos(a) * Math.cos(p), Math.sin(p), Math.sin(a) * Math.cos(p)); let c = V(0, .7, 0), r = 14;
    for (let i = 0; i < 14; i++) { cam.position.copy(c).addScaledVector(F, r); cam.lookAt(c); cam.clearViewOffset(); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const v of P) { const n = v.clone().project(cam); x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); } const X = V(1, 0, 0).applyQuaternion(cam.quaternion), Y = V(0, 1, 0).applyQuaternion(cam.quaternion), t = Math.tan(cam.fov * Math.PI / 360) * r; c.addScaledVector(X, (x0 + x1) / 2 * t * cam.aspect).addScaledVector(Y, ((y0 + y1) / 2) * t); r *= Math.max((x1 - x0) / 2 / .9, (y1 - y0) / 2 / .84); }
    scene.updateMatrixWorld(true);
  }
  const at = v => { const p = v.clone().project(cam); return [Math.round((p.x + 1) / 2 * w), Math.round((1 - p.y) / 2 * h)]; };
  // The pieces of a part, by the names of draw.js. The rims of the wheels are `wheels-front` and `wheels-rear`.
  const meshes = names => { const l = []; for (const n of names) if (/^wheels-/.test(n)) body.frame.wheels.filter(o => (n === 'wheels-front') === o.position.x < 0).forEach(o => o.traverse(m => { if (m.isMesh && m.parent !== o && m.material.metalness > .3) l.push(m); })); else for (const g of P[n] || []) g.traverse(m => { if (m.isMesh && m.geometry.attributes.position && !See.WAVE.includes(m.material)) l.push(m); }); return l; };
  const middle = (...names) => { const b = new T.Box3(); for (const m of meshes(names)) b.expandByObject(m); return b.getCenter(V()); }, core = name => new T.Box3().setFromObject(meshes([name])[0]).getCenter(V()); // of the whole, and of its first and largest piece, without pipes and cables

  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  // Many pictures as one, or a piece of it: `cut` is [x, y, wide, high]
  function take(n, cut = [0, 0, w, h]) {
    const [X, Yt, W, H] = cut, Y = h - Yt - H, buf = new Uint8Array(W * H * 4), sum = new Float32Array(W * H * 3), out = new Float32Array(W * H * 3); gl.setScissorTest(true); gl.setScissor(X, Y, W, H);
    for (let i = 0; i < n; i++) { const [u, v, s, t, x, y] = [2, 3, 5, 7, 11, 13].map(b => halton(i + 1, b)), a = u * Math.PI * 2, r = Math.sqrt(v) * 1.5, e = Math.sqrt(s) * .96, d = t * Math.PI * 2; key.intensity = .55; sky.intensity = .95; key.position.set(-2.4 + Math.cos(a) * r, 6.2, 2.8 + Math.sin(a) * r); sky.position.set(Math.cos(d) * e, Math.sqrt(1.02 - e * e) + .08, Math.sin(d) * e).multiplyScalar(7); cam.setViewOffset(w, h, x - .5, y - .5, w, h); if (mirror) { car.scale.y = -1; car.rotation.set((u - .5) * .05, 0, (v - .5) * .05); }
      gl.render(scene, cam); ctx.readPixels(X, Y, W, H, ctx.RGBA, ctx.UNSIGNED_BYTE, buf); for (let j = 0, k = 0; j < buf.length; j += 4, k += 3) { sum[k] += buf[j]; sum[k + 1] += buf[j + 1]; sum[k + 2] += buf[j + 2]; } }
    cam.clearViewOffset(); gl.setScissorTest(false); for (let y = 0; y < H; y++) for (let x = 0; x < W * 3; x++) out[(H - 1 - y) * W * 3 + x] = sum[y * W * 3 + x] / n; return out;
  }
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), picture = (px, W, H) => { const c = canvas(W, H), d = new ImageData(W, H); for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) d.data[i * 4 + k] = px[i * 3 + k]; d.data[i * 4 + 3] = 255; } c.getContext('2d').putImageData(d, 0, 0); return c; };
  const soft = (px, W, H, r) => { const c = canvas(W, H), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.filter = `blur(${r}px)`; g.drawImage(picture(px, W, H), 0, 0); return g.getImageData(0, 0, W, H).data; };

  // The dark car on a floor that mirrors it a little: less sharp the higher a thing is, and fading away from the car
  function dark(n) {
    const px = take(n), swap = [], hide = []; scene.traverse(o => { if (o.isMesh && o !== pool) { if (skins.includes(o)) { hide.push(o); o.visible = false; } else { swap.push([o, o.material]); o.material = black; } } }); const m = pool.material; pool.material = white; const free = take(4); pool.material = m; pool.visible = false; hide.forEach(o => { o.visible = true; }); swap.forEach(([o, m]) => { o.material = m; });
    mirror = true; const im = take(n); mirror = false; car.rotation.set(0, 0, 0); car.scale.y = 1; pool.visible = true; scene.updateMatrixWorld(true);
    const s = soft(im, w, h, w / 900), L = body.L / 2 * .94, W = body.W / 2 * .94, feet = [[-L, -W], [L, -W], [L, W], [-L, W]].map(([x, z]) => at(V(x, 0, z)));
    const off = (x, y) => { let d = 1e9, inside = true, sign = 0; for (let i = 0; i < 4; i++) { const [ax, ay] = feet[i], [bx, by] = feet[(i + 1) % 4], ux = bx - ax, uy = by - ay, k = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy), 0, 1), c = Math.sign(ux * (y - ay) - uy * (x - ax)); d = Math.min(d, Math.hypot(x - ax - ux * k, y - ay - uy * k)); if (sign && c && c !== sign) inside = false; sign ||= c; } return inside ? 0 : d; };
    for (let i = 0; i < w * h; i++) { const f = free[i * 3] / 255; if (!f) continue; const k = f * .34 * Math.exp(-off(i % w, i / w | 0) / (w * .055)); for (let c = 0; c < 3; c++) px[i * 3 + c] = Math.min(255, px[i * 3 + c] + s[i * 4 + c] * k); }
    const hot = new Float32Array(px.length); for (let i = 0; i < px.length; i += 3) { const k = clamp((Math.max(px[i], px[i + 1], px[i + 2]) - 170) / 60, 0, 1); for (let c = 0; c < 3; c++) hot[i + c] = px[i + c] * k; } const g = soft(hot, w, h, w / 220), G = soft(hot, w, h, w / 60); for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) px[i * 3 + c] = Math.min(255, px[i * 3 + c] + g[i * 4 + c] * .5 + G[i * 4 + c] * .9);
    // Seven brightest steps from black become black, so that the picture's edges vanish on the page
    for (let i = 0; i < px.length; i++) px[i] = px[i] < 7 ? Math.max(0, (px[i] - 2) * 1.4) : px[i]; return px;
  }

  // One part lit, alone on black: weaker where something stands before it, with its glow around it
  function lit(names, kind, n) {
    const list = meshes(names), mine = new Set(list), hidden = [], on = [], see = (o, v) => { hidden.push([o, o.visible]); o.visible = v; }, swap = (o, m) => { on.push([o, o.material]); o.material = m; }; if (!list.length) throw Error(`${q.id}: nothing here is called ${names}`);
    for (const o of list) for (let g = o; g; g = g.parent) if (!g.visible) see(g, true);
    const b = new T.Box3(), v = V(); let x0 = w, x1 = 0, y0 = h, y1 = 0; for (const o of list) { o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox); for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld).project(cam); x0 = Math.min(x0, (v.x + 1) / 2 * w); x1 = Math.max(x1, (v.x + 1) / 2 * w); y0 = Math.min(y0, (1 - v.y) / 2 * h); y1 = Math.max(y1, (1 - v.y) / 2 * h); } }
    const pad = Math.round(w / 13); x0 = Math.max(0, Math.floor(x0) - pad); y0 = Math.max(0, Math.floor(y0) - pad); const cut = [x0, y0, Math.min(w, Math.ceil(x1) + pad) - x0, Math.min(h, Math.ceil(y1) + pad) - y0], [, , W, H] = cut, others = []; scene.traverse(o => { if (o.isMesh && o.geometry.attributes.position && !mine.has(o)) others.push(o); });
    // What of it can be seen (white, everything else black), all of it, and its light and shade. `faint` pieces are like mist.
    for (const o of others) if (skins.includes(o)) see(o, false); else swap(o, black); for (const o of list) { swap(o, white); if (o.userData.faint) see(o, false); } const seen = take(4, cut); for (const o of others) see(o, false); const whole = take(4, cut), mist = list.filter(o => o.userData.faint); let fog = null; if (mist.length) { mist.forEach(o => see(o, true)); list.forEach(o => { if (!o.userData.faint) see(o, false); }); fog = take(4, cut); list.forEach(o => see(o, !o.userData.faint)); } for (const o of list) o.material = GREY; const own = take(n, cut);
    hidden.reverse().forEach(([o, v]) => { o.visible = v; }); on.reverse().forEach(([o, m]) => { o.material = m; });
    // Its whole range of light, from its darkest to its brightest place. Most of it keeps its color, only the brightest edges turn hot.
    const l = i => own[i] * .3 + own[i + 1] * .59 + own[i + 2] * .11, some = []; for (let i = 0; i < own.length; i += 21) if (whole[i] > 250) some.push(l(i)); some.sort((a, b) => a - b); const lo = some[some.length * .04 | 0] || 0, hi = Math.max(lo + 40, some[some.length * .9 | 0] || 255), table = Array.from({ length: 512 }, (_, i) => glow(kind, i / 511));
    for (let i = 0; i < own.length; i += 3) { const v = (l(i) - lo) / (hi - lo), k = v < 1 ? .07 + v * .57 : .64 + (1 - Math.exp(1 - v)) * .5, c = table[clamp(Math.round(k * 511), 0, 511)], on = whole[i] ? 1 : 0; own[i] = c[0] * on; own[i + 1] = c[1] * on; own[i + 2] = c[2] * on; }
    const near = soft(own, W, H, w / 150), far = soft(own, W, H, w / 40), out = new Float32Array(W * H * 3); for (let i = 0; i < W * H; i++) { const j = i * 3, m = whole[j] / 255, k = m ? (Math.min(m, seen[j] / 255) + m) / 2 / m : 0, f = fog ? fog[j] / 255 * .22 : 0; for (let c = 0; c < 3; c++) out[j + c] = clamp(own[j + c] * k + near[i * 4 + c] * .14 + far[i * 4 + c] * .34 + RAMP[kind][2][c + 1] * f - 2.5, 0, 255); }
    let l0 = W, l1 = -1, t0 = H, t1 = -1; for (let i = 0; i < W * H; i++) if (out[i * 3] + out[i * 3 + 1] + out[i * 3 + 2] > 3) { const X = i % W, Y = i / W | 0; l0 = Math.min(l0, X); l1 = Math.max(l1, X); t0 = Math.min(t0, Y); t1 = Math.max(t1, Y); }
    const w1 = l1 - l0 + 1, h1 = t1 - t0 + 1, px = new Float32Array(w1 * h1 * 3); for (let Y = 0; Y < h1; Y++) px.set(out.subarray(((t0 + Y) * W + l0) * 3, ((t0 + Y) * W + l0 + w1) * 3), Y * w1 * 3); return { cut: [x0 + l0, y0 + t0, w1, h1], px };
  }

  // The parts with a name on the page: what lights up for each, in which color, and the point its line leads to
  function parts(is) {
    const f = body.frame, [a0, a1, R] = [f.arch.x, f.arch.y, f.arch.z], W = body.W, near = x => V(x, R, W / 2 - .02), mix = is.mix, ev = is.engine === 'none', front = !ev && (is.engine === 'across' || is.engine === 'flat' || is.four), back = !front || is.four || is.aft || is.engine === 'flat', o = {};
    if (!ev) { o.engine = [['engine', 'engine-top', 'plugs', 'pump'], 'fuel', middle('engine')]; if (is.disc) { o.motor = [['stator', 'power'], 'volt', middle('stator')]; o.gearbox = [['gearbox'], 'plain', middle('gearbox')]; } else if (mix) o.motors = [['gearbox', 'power', 'motor-rear'], 'volt', middle('gearbox')]; else o.gearbox = [['gearbox'], 'fuel', middle('gearbox')]; if (mix) o.battery = [['pack'], 'volt', core('pack')]; }
    else { o.battery = [['pack'], 'volt', core('pack')]; o.motor = [['motor'], 'volt', middle('motor')]; }
    o.wheels = [[...(front ? ['front-axle', 'wheels-front'] : []), ...(back ? ['case', 'drive', 'rear-axle', 'wheels-rear'] : [])], mix ? 'plain' : ev ? 'volt' : 'fuel', near(front ? a0 : a1)];
    if (!ev) o.tank = [['tank'], 'fuel', core('tank')]; if (is.port) o.port = [['port'], 'volt', meshes(['port'])[1].getWorldPosition(V())]; if (P.frame) o.frame = [['frame'], 'plain', V(body.L * (q.type === 'Truck' ? .27 : .33), middle('frame').y, W * .235)]; if (P.hitch) o.hitch = [['hitch'], 'plain', V(body.L / 2 + .02, R + .05, 0)];
    o.steering = [['steering', 'wheel'], 'plain', P.wheel[0].getWorldPosition(V())]; if (is.gap) o.gap = [['gap'], 'plain', V((a0 + a1) / 2, is.gap / 2, W / 2 - .18)]; return o;
  }
  // The way of the power through the car, as lines on the picture: gas from the tank, electricity from the battery, and what both make of it
  function flow(is) {
    const f = body.frame, [a0, a1, R] = [f.arch.x, f.arch.y, f.arch.z], s = f.sill, W = body.W, hub = (x, e) => V(x, R, e * (W / 2 - .12)), out = [], line = (k, ...p) => out.push([k, new T.CatmullRomCurve3(p, false, 'catmullrom', .22).getPoints(p.length * 7).map(at).filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 5)]), M = is.engine, both = is.mix ? 'both' : M === 'none' ? 'volt' : 'fuel';
    const pair = (x, z, from) => { for (const e of [1, -1]) line(both, ...from, V(x, R, z), hub(x, e)); };
    if (M === 'none') { const B = core('pack'), m = middle('motor'); line('volt', V(B.x - .7, s + .08, .1), V(B.x + .5, s + .08, .1), V(a1 - .3, R + .02, .1), m); pair(a1, .02, []); return out; }
    const K = core('tank'), E = middle('engine'), G = middle('gearbox'), S = is.disc ? middle('stator') : G, D = V(a0, R, G.z); line('fuel', K, V(K.x - .5, s + .02, K.z * .7 + .1), V(a0 + .75, s + .04, .3), V(E.x + .3, E.y - .08, E.z + .12), E);
    if (is.mix) { const B = core('pack'); line('volt', B, V(B.x - .4, s + .01, B.z * .8 + .06), V(a0 + .7, s + .04, .12), V(S.x + .2, S.y + .05, S.z), S); if (is.aft) { line('volt', B, V(B.x + .4, s + .03, .1), V(a1 - .3, R + .02, .1), middle('motor-rear')); for (const e of [1, -1]) line('volt', V(a1, R, .02), hub(a1, e)); } }
    line(both === 'both' ? 'fuel' : both, E, S); if (is.disc) line(both, S, G); if (M === 'across') { pair(a0, G.z, [G]); if (is.four) pair(a1, 0, [D, V(a0 + .3, R, .02), V(a1 - .2, R, 0)]); }
    else if (M === 'flat') { pair(a0, 0, [V(E.x + .2, E.y, 0)]); pair(a1, 0, [G, V(a1 - .2, R, 0)]); } else { pair(a1, 0, [G, V(a1 - .25, R + .01, 0)]); if (is.four) pair(a0, .12, [V(G.x + .25, G.y, .2), V(a0 + .25, R, .2)]); } return out;
  }

  // Where everything is, without a picture: the point each name's line leads to, the way of the power, and the car's outline as a list of corners.
  function places(is) {
    const swap = [], on = new Uint8Array(w * h), px = new Uint8Array(w * h * 4); scene.traverse(o => { if (o.isMesh && o !== pool) { swap.push([o, o.material]); o.material = white; } }); pool.visible = false; gl.render(scene, cam); ctx.readPixels(0, 0, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, px); pool.visible = true; swap.forEach(([o, m]) => { o.material = m; });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) on[(h - 1 - y) * w + x] = px[(y * w + x) * 4] > 127; return { at: Object.fromEntries(Object.entries(parts(is)).map(([n, [, , v]]) => [n, at(v)])), flow: flow(is), line: See.trace(on, w, h) };
  }
  const where = (shape, is) => (build(shape, is), places(is));

  // The whole picture: the dark car, and below it every part lit, side by side. The page cuts them out again and lays each over its place.
  function sheet(shape, is, n) {
    build(shape, is); const { at, ...rest } = places(is), base = dark(n), tiles = Object.entries(parts(is)).map(([name, [names, kind]]) => ({ name, kind, at: at[name], ...lit(names, kind, n) })), rows = []; let y = h;
    for (const t of [...tiles].sort((a, b) => b.cut[3] - a.cut[3])) { const [, , W, H] = t.cut; let r = rows.find(r => r.x + W <= w); if (!r) { rows.push(r = { x: 0, y }); y += H; } t.from = [r.x, r.y]; r.x += W; } const c = canvas(w, y), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, y); g.drawImage(picture(base, w, h), 0, 0); for (const t of tiles) g.drawImage(picture(t.px, t.cut[2], t.cut[3]), ...t.from);
    return { canvas: c, w, h, tall: y, parts: Object.fromEntries(tiles.map(t => [t.name, { kind: t.kind, at: t.at, box: t.cut, from: t.from }])), ...rest };
  }
  return { sheet, where };
};
