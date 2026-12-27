// A real car in 3D, measured from a front and a rear photo of it. The photos give the material of every dot; the light comes from the showroom.
const Solid = (() => {
  const T = THREE;
  // What the room looks like from any point in it, `b` = how much a surface softens what it mirrors. Room space: camera at +z, wall at -z.
  const ROOM = `uniform mat3 turn; uniform float power, glow, day; uniform vec3 eye;
    float soft(float d, float h, float s){ return smoothstep(h + s, h - s, abs(d)); }
    vec3 wall(float h, float az, float b){ float up = max(h, 0.); return vec3(1., .995, .985) * (.040 + .075 * exp(-pow((up - 1.6) / 2.6, 2.)) * (.72 + .28 * cos(az * 1.6))); }
    vec3 env(vec3 p, vec3 r, float b){ float flat_ = max(length(r.xz), .04), el = r.y / flat_, az = atan(r.x, -r.z); vec3 c;
      float far = mix(9., 6.4, smoothstep(-.2, .6, cos(az)));
      if (r.y < 0.) { float h = -p.y / r.y * flat_, g = exp(-h * .35); vec3 up = wall(-(el * (far - h)), az, b + .06); float f = .05 + .75 * pow(1. - min(1., -r.y / sqrt(1. + el * el)), 5.); c = mix(up * f + vec3(.018), up, smoothstep(far - .4, far + .4, h)); c += vec3(.05) * exp(-h * h * .1); }
      else c = wall(p.y + el * far, az, b);
      float blend = smoothstep(-.02 - b * .5, .02 + b * .5, r.y); 
      // the big soft lamp and its light frame hang over the car
      float t = (4.4 - p.y) / max(r.y, .015); vec2 q = abs(p.xz + r.xz * t); float s = .25 + b * t * 1.5, fade = smoothstep(26., 5., t); vec2 g = 1. - smoothstep(vec2(2.0, .35) - s * .3, vec2(4.1, 2.35) + s, q);
      c += vec3(1., .985, .96) * 3.6 * g.x * g.y * fade * step(0., r.y);
      // two tall soft lamps beside the camera, for the sides
      vec2 a = vec2(az, atan(el)); float k = 1. + b; c += vec3(.86, .94, 1.) * 1.5 * exp(-pow((abs(a.x + 1.75)) / (.50 * k), 4.)) * exp(-pow((a.y - .22) / (.24 * k), 4.)); c += vec3(1., .985, .96) * 1.4 * exp(-pow((abs(a.x - 1.45)) / (.62 * k), 4.)) * exp(-pow((a.y - .24) / (.26 * k), 4.));
      // by day the whole studio is white: brighter overhead, a little darker on the floor
      if (day > .001) c = mix(c, vec3(.80, .805, .81) * (mix(.07, .42, smoothstep(-.10 - b * .7, .06 + b * .7, r.y)) + 1.05 * smoothstep(.12 - b * .5, .62 + b, r.y)) + vec3(1.6) * g.x * g.y * fade * step(0., r.y), day);
      return c * power; }
    // Light falling on a matte dot: from the lamp above (blocked where the car is in the way), from around, and from the two soft lamps.
    vec3 light(vec3 n, float up, float around){ float a = max(0., dot(n, normalize(vec3(-.95, .28, .18)))), b = max(0., dot(n, normalize(vec3(.92, .28, -.02)))), f = max(0., dot(n, normalize(vec3(.1, .35, 1.)))); return power * mix(vec3(1., .985, .96) * 3.1 * up + around * (vec3(.045, .046, .046) * (1.3 + n.y) + vec3(.86, .94, 1.) * .32 * a + vec3(1., .985, .96) * .30 * b + vec3(.9, .96, 1.) * .14 * f), (vec3(.25, .254, .26) + vec3(.22) * n.y + vec3(.20) * a + vec3(.05) * b) * mix(.2, 1., around) + vec3(.55) * up, day); }
    vec3 film(vec3 v){ v = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * v; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * v, 0., 1.); }
    vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
    vec3 screen(vec3 c){ c = film(c / .6); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }`;
  const BODY_V = `attribute vec4 seen; attribute vec2 lit; attribute float kind; uniform vec3 e0, F0, R0, U0, e1, F1, R1, U1; uniform vec4 lens0, lens1; centroid varying vec4 vs, ab, cd; centroid varying vec3 p, n; centroid varying vec2 vl; varying float vk;
    vec2 at(vec3 q, vec3 e, vec3 F, vec3 R, vec3 U, vec4 l){ vec3 d = q - e; float z = dot(d, F); return vec2((1200. + l.x * dot(d, R) / z - l.y) / l.w, (675. - l.x * dot(d, U) / z - l.z)); }
    void main(){ vec3 m = vec3(position.xy, -position.z); ab = vec4(at(position, e0, F0, R0, U0, lens0), at(position, e1, F1, R1, U1, lens1)); cd = vec4(at(m, e0, F0, R0, U0, lens0), at(m, e1, F1, R1, U1, lens1)); vs = seen; vl = lit; vk = kind; p = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const BODY_F = ROOM + `uniform sampler2D col, msk; uniform vec4 near; uniform vec3 paint, shine; uniform float high, lamps, tail, raw, crown, solidity; centroid varying vec4 vs, ab, cd; centroid varying vec3 p, n; centroid varying vec2 vl; varying float vk;
    vec2 spot(vec2 a, float row){ return vec2(a.x, 1. - (clamp(a.y, 1., high - 1.) + row * high) / (high * 2.)); }
    void main(){ vec4 w = max(vs, 0.) * near; vec2 a = spot(ab.xy, 0.), b = spot(ab.zw, 1.), c = spot(cd.xy, 0.), d = spot(cd.zw, 1.); float s = w.x + w.y + w.z + w.w; w /= max(s, 1e-6);
      vec3 c0 = lin(texture2D(col, a).rgb), c1 = lin(texture2D(col, b).rgb), c2 = lin(texture2D(col, c).rgb), c3 = lin(texture2D(col, d).rgb), C = c0 * w.x + c1 * w.y + c2 * w.z + c3 * w.w, K = texture2D(msk, a).rgb * w.x + texture2D(msk, b).rgb * w.y + texture2D(msk, c).rgb * w.z + texture2D(msk, d).rgb * w.w;
      // glass shows one photo at a time, so the seats behind it never double
      vec4 o1 = pow(w, vec4(5.)); vec3 S = (c0 * o1.x + c1 * o1.y + c2 * o1.z + c3 * o1.w) / max(o1.x + o1.y + o1.z + o1.w, 1e-6); S /= 1. + max(0., max(S.r, max(S.g, S.b)) - .045) * 18.; C = mix(C, S, clamp(1. - K.r * 2., 0., 1.)); // the studio seen through the windows was white; this room is dark
      // where no photo looks: plain paint on top, black underneath
      float blind = 1. - smoothstep(.0, .06, max(max(vs.x, vs.y), max(vs.z, vs.w))), top = smoothstep(.86, 1., p.y) * step(vk, .5); C = mix(C, mix(vec3(.004), vec3(.667), top), blind); K = mix(K, vec3(.5 + .5 * top, .5, 0.), blind);
      float roof = smoothstep(1.47, 1.53, p.y) * smoothstep(.80, .92, normalize(n).y) * step(vk, .5); C = mix(C, vec3(.667), roof); K = mix(K, vec3(1., .5, 0.), roof);
      C = mix(C, min(C, vec3(.045, .046, .047)), smoothstep(1.05, 1.11, p.y) * (1. - clamp(abs(K.r - .5) * 2.6 - .3, 0., 1.)) * (1. - smoothstep(.02, .10, K.b)));
      float m = clamp(K.r * 2. - 1., 0., 1.), glass = clamp(1. - K.r * 2., 0., 1.), under = smoothstep(.20, .30, p.y);
      vec3 N = normalize(mix(normalize(n), normalize(vec3(-.17 + .21 * p.x, 1., .263 * p.z)), roof)); float h = max(length(N.xz), 1e-3), up = atan(N.y, h) + (K.g - .5) * .4189 * m; vec3 M = vec3(N.xz / h * cos(up), sin(up)).xzy; float lift = M.y - N.y; M = normalize(turn * M); vec3 P = turn * p, V = normalize(turn * (eye - p)), R = reflect(-V, M); float nv = clamp(dot(M, V), 0., 1.), fr = pow(1. - max(nv, .12), 5.);
      float over = max(0., vl.x * .6 + lift * .30), ao = vl.y; vec3 L = light(M, over, ao); float open_ = smoothstep(.05, .55, ao);
      // paint: colored flakes under a clear coat
      float cap = crown * smoothstep(1.500, 1.512, p.y); vec3 pt = mix(paint, vec3(.004), cap), sh = mix(shine, vec3(.012), cap); vec3 body = pt * C.r * 1.5 * L * .95 + sh * C.r * 1.5 * (env(P, R, .34) * .75 + L * .25) * open_ ; float coat = .045 + .955 * fr; vec3 gloss = env(P, R, .026 + .16 * smoothstep(.34, .06, nv)) * min(coat, .9) * open_ * clamp(C.r * 1.6, 0., 1.);
      // plastic, metal and rubber keep their own color; glass is dark and mirrors the room
      vec3 trim = C * (L * 1.05 + .02 * power) + env(P, R, .22) * (.030 + .28 * fr) * open_ * (.35 + .65 * smoothstep(.0, .06, C.g)); vec3 g = env(P, R, .008); g /= 1. + g * .9; vec3 pane = C * .42 * (L * .5 + .16 * power) + g * (.05 + .80 * fr) * open_;
      vec3 o = mix(mix(trim, pane, glass), body + gloss, m); float front = step(p.x, 0.); vec3 lit_ = mix(vec3(3.4, .10, .05) * tail, vec3(13., 14., 15.) * lamps, front); o = mix(o, lit_ * (.25 + .75 * C) + o * .3, smoothstep(.22, .7, K.b) * clamp(mix(tail, lamps, front) * 4., 0., 1.)); o *= mix(.12, 1., under);
      if (raw > .5) { if (raw < 1.5) o = M * .5 + .5; else if (raw < 2.5) o = C; else if (raw < 3.5) o = vec3(m, glass, K.b); else if (raw < 4.5) o = env(P, R, .01); else if (raw < 5.5) o = L; else o = vs.xyz; gl_FragColor = vec4(raw < 1.5 || raw > 5.5 ? o : pow(o, vec3(1. / 2.2)), 1.); return; }
      gl_FragColor = vec4(OUT(o), TOP); if (solidity < 1.) gl_FragColor.a = solidity; }`;
  const WHEEL_V = `attribute vec4 tone; centroid varying vec3 p, n, q; varying vec4 t; uniform mat4 hub; void main(){ q = position; t = tone; vec4 w = hub * vec4(position, 1.); p = w.xyz; n = mat3(hub) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const WHEEL_F = ROOM + `uniform sampler2D face; uniform vec3 fit; uniform float solidity; centroid varying vec3 p, n, q; varying vec4 t;
    void main(){ float kind = floor(t.w * 255. + .5), r = length(q.xy); vec3 N = normalize(turn * n), P = turn * p, V = normalize(turn * (eye - p)), R = reflect(-V, N), C; float side = abs(p.z), deep = smoothstep(.62, .96, side), arch = p.y > 1.3 ? 1. : mix(.16, 1., smoothstep(.98, .42, p.y) * deep), fr = pow(1. - clamp(dot(N, V), 0., 1.), 5.);
      float sheen = .05, b = .28; if (kind < .5) { C = lin(texture2D(face, vec2(fit.y + q.x * fit.x, 1. - fit.z + q.y * fit.x)).rgb); C *= mix(1., 1.15, step(r, .2515)); sheen = r < .2515 ? .06 : .03; } else { C = pow(t.rgb, vec3(2.2)); if (kind < 1.5) { float a = atan(q.y, q.x), z = q.z; float groove = 0.; for (int i = 0; i < 4; i++) groove = max(groove, smoothstep(.0055, .0035, abs(z - (-.052 + .0373 * float(i) * 1.02)))); float cut = smoothstep(.10, .04, abs(fract(a * 11.14 + z * 3.) - .5)) * smoothstep(.028, .05, abs(z - .004)); C *= (1. - .85 * groove * step(.36, r)) * (1. - .5 * cut * step(.355, r)); sheen = .03; } if (kind > 2.5) { sheen = .14; b = .3; C *= .4; /* the brake disc sits in the wheel's shade */ } if (p.y > 1.3) sheen = .012; }
      vec3 L = light(N, max(0., N.y * .10 + .05) * arch, arch); vec3 o = C * L * 1.15 + env(P, R, b) * (sheen + (1. - sheen) * .35 * fr) * arch * mix(vec3(1.), C * 3., step(2.5, kind)); gl_FragColor = vec4(OUT(o), TOP); if (solidity < 1.) gl_FragColor.a = solidity; }`;

  // A car's files are read once, however many rooms show it.
  const files = {};
  function read(base) {
    const image = u => new Promise((ok, no) => new T.TextureLoader().load(base + u, t => { t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.encoding = T.LinearEncoding; ok(t); }, undefined, no));
    return files[base] ??= Promise.all([fetch(base + 'car.json').then(r => r.json()), fetch(base + 'mesh.json').then(r => r.json()).then(t => Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer), image('col.webp'), image('msk.webp'), image('wheel.webp')]).catch(e => { delete files[base]; throw e; });
  }
  // Soft shadow on the floor under a car, 6.4 by 3.2 meters: wide and faint, then tight around the sills and tires.
  function shadow() {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 640; c.height = 320; const box = (l, w, blur, a) => { x.filter = `blur(${blur}px)`; x.fillStyle = `rgba(0,0,0,${a})`; x.beginPath(); x.roundRect(320 - l * 50, 160 - w * 50, l * 100, w * 100, 34); x.fill(); };
    box(5.1, 2.35, 34, .5); box(4.5, 1.86, 15, .72); box(4.2, 1.6, 7, .6); x.filter = 'blur(4px)'; x.fillStyle = '#000'; for (const a of [-1.345, 1.345]) for (const b of [-.79, .79]) { x.beginPath(); x.ellipse(320 + a * 100, 160 + b * 100, 24, 14, 0, 0, 7); x.fill(); } return new T.CanvasTexture(c);
  }
  async function load(base, { out = 'screen' } = {}) {
    const [info, buf, col, msk, face] = await read(base);
    const [nv, nt, wv, wt] = new Uint32Array(buf, 0, 4); let o = 16; const take = (A, n) => { const a = new A(buf, o, n); o += Math.ceil(a.byteLength / 4) * 4; return a; };
    const P = take(Int16Array, nv * 3), N = take(Int16Array, nv * 4), W = take(Uint8Array, nv * 4), Li = take(Uint8Array, nv * 2), I = nv > 65535 ? take(Uint32Array, nt * 3) : take(Uint16Array, nt * 3);
    // Plates, emblems and badges only read the right way around in the photo itself, so its mirror image stays off the middle of the nose and the tail.
    const ramp = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, side = (x, y, z, nx) => [1 - ramp(-x, 1.75, 2) * ramp(-nx, .3, .6) * (1 - ramp(z, y < .5 ? .72 : .4, y < .5 ? .9 : .64)), 1 - ramp(x, 1.7, 1.95) * ramp(nx, .3, .6) * (1 - ramp(z, .76, .88))];
    // the right half is the left half in a mirror
    const pos = new Float32Array(nv * 6), nor = new Float32Array(nv * 6), seen = new Uint8Array(nv * 8), lit = new Uint8Array(nv * 4), kind = new Float32Array(nv * 2), idx = new Uint32Array(nt * 6), k = info.scale / 32767;
    for (let i = 0; i < nv; i++) { const mid = Math.abs(P[i * 3 + 2]) * k < .004; for (const s of [0, 1]) { const j = i + s * nv, z = s ? -1 : 1; pos[j * 3] = P[i * 3] * k; pos[j * 3 + 1] = P[i * 3 + 1] * k; pos[j * 3 + 2] = (mid ? -.002 : P[i * 3 + 2] * k) * z; /* the halves reach a little across the middle, so nothing shows between them */ nor[j * 3] = N[i * 4] / 32767; nor[j * 3 + 1] = N[i * 4 + 1] / 32767; nor[j * 3 + 2] = mid ? 0 : N[i * 4 + 2] / 32767 * z; /* along the middle both halves face the same way */ const ends = side(P[i * 3] * k, P[i * 3 + 1] * k, Math.abs(P[i * 3 + 2] * k), N[i * 4] / 32767); for (let q = 0; q < 4; q++) { const w = W[i * 4 + (s ? (q + 2) % 4 : q)], m = W[i * 4 + (s ? q : (q + 2) % 4)]; seen[j * 4 + q] = (mid ? Math.max(w, m) : w) * (q === 2 ? ends[0] : q === 3 ? ends[1] : 1); } /* and a photo sees the middle equally well from either half */ lit[j * 2] = Li[i * 2]; lit[j * 2 + 1] = Li[i * 2 + 1]; kind[j] = N[i * 4 + 3] > 9 ? 1 : 0; } }
    for (let i = 0; i < nt; i++) { const [a, b, c] = [I[i * 3], I[i * 3 + 1], I[i * 3 + 2]]; idx.set([a, b, c], i * 3); idx.set([a + nv, c + nv, b + nv], (i + nt) * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('seen', new T.BufferAttribute(seen, 4, true)); g.setAttribute('lit', new T.BufferAttribute(lit, 2, true)); g.setAttribute('kind', new T.BufferAttribute(kind, 1)); g.setIndex(new T.BufferAttribute(idx, 1));
    const v3 = a => ({ value: new T.Vector3(...a) }), [A, B] = info.views, room = { solidity: { value: 1 }, turn: { value: new T.Matrix3() }, power: { value: 1 }, glow: { value: 0 }, day: { value: 0 }, eye: { value: new T.Vector3(0, 1, 9) } };
    const lens = v => ({ value: new T.Vector4(v.f, v.box[0], v.box[1], info.size[0]) }), u = { ...room, col: { value: col }, msk: { value: msk }, near: { value: new T.Vector4(1, 1, 1, 1) }, paint: { value: new T.Color() }, shine: { value: new T.Color() }, high: { value: info.size[1] }, lamps: { value: 0 }, tail: { value: 0 }, raw: { value: 0 }, crown: { value: 0 }, e0: v3(A.eye), F0: v3(A.F), R0: v3(A.R), U0: v3(A.U), lens0: lens(A), e1: v3(B.eye), F1: v3(B.F), R1: v3(B.R), U1: v3(B.U), lens1: lens(B) };
    const def = { OUT: out === 'screen' ? 'screen' : '', TOP: out === 'screen' ? '1.' : '.05 + p.y * .45' }, mat = (uniforms, vertexShader, fragmentShader) => new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, defines: def, side: T.DoubleSide, extensions: { derivatives: true } });
    const group = new T.Group(), body = new T.Mesh(g, mat(u, BODY_V, BODY_F)); group.add(body); body.frustumCulled = false;
    const wp = take(Int16Array, wv * 3), wn = take(Int8Array, wv * 4), wk = take(Uint8Array, wv * 4), wi = take(Uint16Array, wt * 3), wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(Float32Array.from(wp, x => x * k), 3)); wg.setAttribute('normal', new T.BufferAttribute(Float32Array.from({ length: wv * 3 }, (_, i) => wn[(i / 3 | 0) * 4 + i % 3] / 127), 3)); wg.setAttribute('tone', new T.BufferAttribute(new Uint8Array(wk), 4, true)); wg.setIndex(new T.BufferAttribute(new Uint16Array(wi), 1));
    const wheels = []; for (const x of info.wheels.x) for (const s of [1, -1]) { const m = new T.Mesh(wg, mat({ ...room, face: { value: face }, fit: v3(info.wheels.uv), hub: { value: new T.Matrix4() } }, WHEEL_V, WHEEL_F)); m.position.set(x, info.wheels.y, info.wheels.z * s); m.rotation.y = s > 0 ? 0 : Math.PI; m.userData.s = s; m.frustumCulled = false; wheels.push(m); group.add(m); }
    // Roof rails: a slim dark bar along each edge, following the roof and coming down to it at both ends
    const rails = new T.BufferGeometry(); { const x0 = -.16, x1 = 1.56, n = 40, top = Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; let y = 0; for (let j = 0; j < nv; j++) if (Math.abs(pos[j * 3] - x) < .05 && Math.abs(pos[j * 3 + 2] - .585) < .035 && nor[j * 3 + 1] > .5) y = Math.max(y, pos[j * 3 + 1]); return y; }), q = [], ix = [], S = [[-.013, -.03], [-.014, .006], [-.007, .014], [.007, .014], [.014, .006], [.013, -.03]];
      for (let i = 0; i <= n; i++) { const t = i / n, y = (top[Math.max(0, i - 1)] + top[i] + top[Math.min(n, i + 1)]) / 3 + .024 * Math.min(1, Math.min(t, 1 - t) / .06) ** .5 - .006; for (const [a, b] of S) q.push(x0 + (x1 - x0) * t, y + b, .592 + a); if (i < n) for (let k = 0; k < 6; k++) { const a = i * 6 + k, b = i * 6 + (k + 1) % 6; ix.push(a, a + 6, b, b, a + 6, b + 6); } }
      rails.setAttribute('position', new T.Float32BufferAttribute(q, 3)); rails.setIndex(ix); rails.computeVertexNormals(); rails.setAttribute('tone', new T.BufferAttribute(new Uint8Array(q.length / 3 * 4).map((_, i) => i % 4 === 3 ? 2 : 34), 4, true)); }
    for (const s of [1, -1]) { const m = new T.Mesh(rails, mat({ ...room, face: { value: face }, fit: v3(info.wheels.uv), hub: { value: new T.Matrix4() } }, WHEEL_V, WHEEL_F)); m.scale.z = s; m.userData.rail = true; m.frustumCulled = false; wheels.push(m); group.add(m); }
    // While it fades, only the surface nearest the camera shows: first its depth is laid down, then its color.
    const depth = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }), under = [body, ...wheels].map(m => { const d = new T.Mesh(m.geometry, depth); d.frustumCulled = false; d.renderOrder = -1; d.visible = false; m.add(d); return d; });
    let rolled = 0; const flat = v => Math.hypot(v.x, v.z) || 1;
    // A paint without measurements of its own, from its color on the page.
    const coat = hex => { const c = new T.Color(hex).convertSRGBToLinear().toArray(); return { base: c.map(x => x * .72), shine: c.map(x => x * .3 + .01) }; };
    const car = { group, info, uniforms: u, wheels,
      wear(name, blackRoof) { const p = info.paints?.[name] || coat(name); this.paint(p.base, p.shine, blackRoof); },
      paint(rgb, shine = [0, 0, 0], blackRoof) { u.paint.value.setRGB(...rgb); u.shine.value.setRGB(...shine); u.crown.value = blackRoof ? 1 : 0; },
      fade(k) { if (k === room.solidity.value) return; room.solidity.value = k; for (const m of [body, ...wheels]) { m.material.transparent = k < 1; m.material.needsUpdate = false; } under.forEach(d => { d.visible = k < 1; }); group.visible = k > .004; }, lamps(front, tail = front) { u.lamps.value = front; u.tail.value = tail; }, roll(x) { rolled += x / .3675; },
      // Call before each picture: where the camera is, and how the room is turned around the car.
      update(camera, turn) {
        group.updateMatrixWorld(); const inv = new T.Matrix4().copy(group.matrixWorld).invert(), e = u.eye.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv); u.turn.value.setFromMatrix4(new T.Matrix4().makeRotationY(turn));
        const d = [e.x / flat(e), e.z / flat(e)], k = (x, z) => { const l = Math.hypot(x, z), a = Math.acos(Math.min(1, Math.max(-1, (x * d[0] + z * d[1]) / l))); return Math.exp(-((a / .5) ** 2)) + .004 * Math.exp(-a); }; u.near.value.set(k(A.eye[0], A.eye[2]), k(B.eye[0], B.eye[2]), k(A.eye[0], -A.eye[2]), k(B.eye[0], -B.eye[2]));
        for (const w of wheels) { if (!w.userData.rail) w.rotation.z = (w.userData.s > 0 ? 1 : -1) * rolled; w.updateMatrix(); w.material.uniforms.hub.value.copy(w.matrix); }
      },
      dispose() { g.dispose(); wg.dispose(); rails.dispose(); [col, msk, face].forEach(t => t.dispose()); depth.dispose(); body.material.dispose(); wheels.forEach(w => w.material.dispose()); } };
    car.paint([.111, .094, .092], [.15, .143, .142]); return car;
  }
  return { load, shadow, ROOM };
})();
