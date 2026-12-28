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
    // the same curve backwards: by day a photo leaves the studio just as it went in
    vec3 unfilm(vec3 c){ c = mat3(.643038, .0592687, .0059619, .311187, .931436, .063929, .0457755, .00929492, .930118) * clamp(c, 0., .94); vec3 a = 1. - .983729 * c, b = .0245786 - .432951 * c, d = .000090537 + .238081 * c; return max(mat3(1.76474, -.147028, -.0363368, -.675778, 1.16025, -.162436, -.0889633, -.0132237, 1.19877) * ((sqrt(b * b + 4. * a * d) - b) / (2. * a)), 0.); }
    vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
    vec3 screen(vec3 c){ c = film(c / .6); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }`;
  // Where a point of the car lies in the front photo and in the rear photo.
  const VIEWS = `uniform vec3 e0, F0, R0, U0, e1, F1, R1, U1; uniform vec4 lens0, lens1;
    vec2 at(vec3 q, vec3 e, vec3 F, vec3 R, vec3 U, vec4 l){ vec3 d = q - e; float z = dot(d, F); return vec2((1200. + l.x * dot(d, R) / z - l.y) / l.w, (675. - l.x * dot(d, U) / z - l.z)); }
    vec4 both(vec3 q){ return vec4(at(q, e0, F0, R0, U0, lens0), at(q, e1, F1, R1, U1, lens1)); }`;
  const PHOTO = `uniform sampler2D look; uniform float high, gain; // gain: 0 where the room is already developed by day, else how far it will be turned up when it is
    vec3 noon(vec3 c){ return gain > 0. ? unfilm(c) * .6 / gain : c; }
    vec2 spot(vec2 a, float row){ return vec2(a.x, 1. - (clamp(a.y, 1., high - 1.) + row * high) / (high * 2.)); }
    vec3 shown(vec2 q){ return lin(texture2D(look, q).rgb); }`;
  const BODY_V = VIEWS + `attribute vec4 seen; attribute vec2 lit; attribute float kind; centroid varying vec4 vs, ab, cd; centroid varying vec3 p, n; centroid varying vec2 vl; varying float vk;
    void main(){ ab = both(position); cd = both(vec3(position.xy, -position.z)); vs = seen; vl = lit; vk = kind; p = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  // The body shows the photos themselves. Every dot takes the photo that looks at it from nearest to where the camera is, so from where a photo was taken you see that photo.
  // `look` is the car photographed in black, `light` how much light fell on its paint: together they give the car in any paint, the way it would have been photographed.
  const BODY_F = ROOM + PHOTO + `uniform sampler2D light_, marks; uniform vec4 near, signs[4], arches, part; uniform vec2 away; uniform vec3 k0, k1, k2, k3, e0, e1; uniform vec2 panes; uniform float lamps, tail, crown, solidity, raw; centroid varying vec4 vs, ab, cd; centroid varying vec3 p, n; centroid varying vec2 vl; varying float vk;
    float fell(vec2 q){ return pow(texture2D(light_, q).g, 1.8) * 1.2; }
    // Behind its mirror the front photo shows the mirror. A copy without it lies in a corner of the picture, for the glass and the door that come out from behind it as the car turns.
    float bare(vec2 q){ vec2 t = min(q - part.xy, part.zw - q) * vec2(high * 2., 1.); return clamp(min(t.x, t.y) / 3., 0., 1.) * step(vk, .5); }
    void main(){ vec2 da = normalize(e0.xz), db = normalize(e1.xz); vec4 side = p.x * vec4(da.x, db.x, da.x, db.x) + p.z * vec4(da.y, db.y, -da.y, -db.y), w = max(vs, 0.) * near * exp(side * 1.6); vec3 N0 = normalize(n), V0 = normalize(eye - p);
      // plates and letters only read the right way around in the photo itself, never in its mirror image
      float own = 0.; for (int i = 0; i < 4; i++) { vec4 b = signs[i]; float x = sign(b.x); own = max(own, step(.2, n.x * x) * smoothstep(.03, 0., max(abs(p.z) - b.y, abs(p.y - abs(b.x)) - b.z))); } w.zw *= 1. - own * .9999;
      float s = w.x + w.y + w.z + w.w; w /= max(s, 1e-9); vec4 o = pow(w, vec4(3.5)); o /= max(o.x + o.y + o.z + o.w, 1e-9);
      vec2 a = spot(ab.xy, 0.), b = spot(ab.zw, 1.), c = spot(cd.xy, 0.), d = spot(cd.zw, 1.), m0 = texture2D(marks, a).rg, m1 = texture2D(marks, b).rg, m2 = texture2D(marks, c).rg, m3 = texture2D(marks, d).rg; float ba = bare(ab.xy), bc = bare(cd.xy); vec2 a2 = spot(ab.xy + away, 0.), c4 = spot(cd.xy + away, 0.); vec3 c0 = mix(shown(a), shown(a2), ba), c1 = shown(b), c2 = mix(shown(c), shown(c4), bc), c3 = shown(d);
      // the side windows are darker in the front photo than in the rear one, so one is brought toward the other as the car turns
      float pane = (m0.r * o.x + m1.r * o.y + m2.r * o.z + m3.r * o.w) * smoothstep(.45, .7, abs(N0.z)) * step(vk, .5), f = (near.x + near.z) / (near.x + near.y + near.z + near.w), aim = mix(panes.y, panes.x, smoothstep(.1, .9, f)); vec2 bring = mix(vec2(1.), aim / panes, pane); c0 *= bring.x; c2 *= bring.x; c1 *= bring.y; c3 *= bring.y;
      vec3 C = c0 * o.x + c1 * o.y + c2 * o.z + c3 * o.w; float E = mix(fell(a), fell(a2), ba) * o.x + fell(b) * o.y + mix(fell(c), fell(c4), bc) * o.z + fell(d) * o.w, G = m0.g * o.x + m1.g * o.y + m2.g * o.z + m3.g * o.w;
      // where no photo looks: paint on top, black underneath and inside the wheel arches
      float none = 1. - smoothstep(.0, .05, max(max(vs.x, vs.y), max(vs.z, vs.w))), roof = smoothstep(1.575, 1.605, p.y) * smoothstep(.90, .96, N0.y) * smoothstep(.10, .24, dot(N0, V0)) * step(vk, .5), top = max(roof, none * smoothstep(.86, 1., p.y) * step(vk, .5)); none = max(none, roof); C = mix(C, vec3(.012), none); E = mix(E, .62 * top, none);
      float hub = min(length(p.xy - arches.xz), length(p.xy - arches.yz)), well = smoothstep(arches.w, arches.w - .02, hub) * smoothstep(.922, .906, abs(p.z)); C = mix(C, min(C, vec3(.004)), well); E *= 1. - well;
      float cap = crown * smoothstep(1.500, 1.512, p.y), l = dot(C, vec3(.2126, .7152, .0722)); vec3 lit_ = max(C + (k0 * E + k1 * E * E + k2 * E * l + k3 * E * exp(-6. * E)) * (1. - cap), 0.);
      if (raw > .5) lit_ = raw < 1.5 ? o.xyz : raw < 2.5 ? C : raw < 3.5 ? vec3(E) : raw < 4.5 ? vs.xyz : raw < 5.5 ? N0 * .5 + .5 : vec3(pane, G, none);
      // lights off: only the lamp overhead is left, so what faces up keeps its light and the sides sink into the dark
      vec3 N = normalize(turn * N0), P = turn * p, V = normalize(turn * V0); float dusk = (.20 + .62 * vl.x * smoothstep(-.1, .6, N0.y) + .16 * max(0., N0.y)) * mix(.55, 1., vl.y), fr = pow(1. - clamp(dot(N, V), 0., 1.), 4.);
      vec3 night = unfilm(min(lit_, .82)) * .6 * dusk + env(P, reflect(-V, N), .12) * (.02 + .34 * fr) * vl.y * .6 * clamp(E * 4. + pane + top, .1, 1.); night += mix(vec3(3.4, .09, .04) * tail, vec3(7., 7.6, 8.2) * lamps, step(p.x, 0.)) * G;
      gl_FragColor = vec4(mix(night * power, noon(lit_), day), .05 + p.y * .45); if (solidity < 1.) gl_FragColor.a = solidity; }`;
  // The wheels are round, so they can roll: their faces come from a photo taken straight on. While they stand still, the two photos of the car show on them too.
  const WHEEL_V = VIEWS + `attribute vec4 tone; centroid varying vec3 p, n, q; centroid varying vec4 ab; varying vec4 t; uniform mat4 hub; void main(){ q = position; t = tone; vec4 w = hub * vec4(position, 1.); p = w.xyz; n = mat3(hub) * normal; ab = both(vec3(p.xy, abs(p.z))); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const WHEEL_F = ROOM + PHOTO + `uniform sampler2D face; uniform vec3 fit; uniform vec4 near; uniform float solidity, still; centroid varying vec3 p, n, q; centroid varying vec4 ab; varying vec4 t;
    void main(){ float kind = floor(t.w * 255. + .5), r = length(q.xy); vec3 N0 = normalize(n), N = normalize(turn * N0), P = turn * p, V = normalize(turn * (eye - p)), C; float out_ = abs(p.z), arch = p.y > 1.3 ? 1. : mix(.25, 1., smoothstep(.98, .42, p.y) * smoothstep(.62, .96, out_)), fr = pow(1. - clamp(dot(N, V), 0., 1.), 5.);
      if (kind < .5) C = lin(texture2D(face, vec2(fit.y + q.x * fit.x, 1. - fit.z + q.y * fit.x)).rgb) * mix(.42, .74, step(r, .2515));
      else { C = pow(t.rgb, vec3(2.2)) * (kind > 2.5 ? .35 : .8); if (kind < 1.5) { float a = atan(q.y, q.x), groove = 0.; for (int i = 0; i < 4; i++) groove = max(groove, smoothstep(.0055, .0035, abs(q.z - (-.052 + .0373 * float(i) * 1.02)))); float cut = smoothstep(.10, .04, abs(fract(a * 11.14 + q.z * 3.) - .5)) * smoothstep(.028, .05, abs(q.z - .004)); C *= (1. - .85 * groove * step(.36, r)) * (1. - .5 * cut * step(.355, r)); } }
      if (kind > 1.5 && kind < 2.5 && p.y > 1.3) C += .03 * smoothstep(.5, 1., N0.y);
      C *= arch; vec2 k = smoothstep(vec2(.62), vec2(.95), p.z > 0. ? near.xy : near.zw) * still * step(kind, 1.5) * smoothstep(.0, .25, max(N0.z * sign(p.z), abs(N0.x))) * step(p.y, 1.3); C = mix(C, shown(spot(ab.xy, 0.)), k.x); C = mix(C, shown(spot(ab.zw, 1.)), k.y);
      vec3 night = unfilm(min(C, .82)) * .6 * (.22 + .4 * max(0., N0.y)) + env(P, reflect(-V, N), .28) * (.012 + .3 * fr) * arch * .5; gl_FragColor = vec4(mix(night * power, noon(C), day), .05 + p.y * .45); if (solidity < 1.) gl_FragColor.a = solidity; }`;

  // A car's files are read once, however many rooms show it.
  const files = {};
  function read(base) {
    const image = u => new Promise((ok, no) => new T.TextureLoader().load(base + u, t => { t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.encoding = T.LinearEncoding; ok(t); }, undefined, no));
    return files[base] ??= Promise.all([fetch(base + 'car.json').then(r => r.json()), fetch(base + 'mesh.json').then(r => r.json()).then(t => Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer), image('look.webp'), image('light.webp'), image('marks.webp'), image('wheel.webp')]).catch(e => { delete files[base]; throw e; });
  }
  // Soft shadow on the floor under a car, 6.4 by 3.2 meters: wide and faint, then tight around the sills and tires.
  function shadow() {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 640; c.height = 320; const box = (l, w, blur, a) => { x.filter = `blur(${blur}px)`; x.fillStyle = `rgba(0,0,0,${a})`; x.beginPath(); x.roundRect(320 - l * 50, 160 - w * 50, l * 100, w * 100, 34); x.fill(); };
    box(5.1, 2.35, 34, .5); box(4.5, 1.86, 15, .72); box(4.2, 1.6, 7, .6); x.filter = 'blur(4px)'; x.fillStyle = '#000'; for (const a of [-1.345, 1.345]) for (const b of [-.79, .79]) { x.beginPath(); x.ellipse(320 + a * 100, 160 + b * 100, 24, 14, 0, 0, 7); x.fill(); } return new T.CanvasTexture(c);
  }
  async function load(base) {
    const [info, buf, look, light, marks, face] = await read(base);
    const [nv, nt, wv, wt] = new Uint32Array(buf, 0, 4); let o = 16; const take = (A, n) => { const a = new A(buf, o, n); o += Math.ceil(a.byteLength / 4) * 4; return a; };
    const P = take(Int16Array, nv * 3), N = take(Int16Array, nv * 4), W = take(Uint8Array, nv * 4), Li = take(Uint8Array, nv * 2), I = nv > 65535 ? take(Uint32Array, nt * 3) : take(Uint16Array, nt * 3);
    // the right half is the left half in a mirror
    const pos = new Float32Array(nv * 6), nor = new Float32Array(nv * 6), seen = new Uint8Array(nv * 8), lit = new Uint8Array(nv * 4), kind = new Float32Array(nv * 2), idx = new Uint32Array(nt * 6), k = info.scale / 32767;
    for (let i = 0; i < nv; i++) { const mid = Math.abs(P[i * 3 + 2]) * k < .004; for (const s of [0, 1]) { const j = i + s * nv, z = s ? -1 : 1; pos[j * 3] = P[i * 3] * k; pos[j * 3 + 1] = P[i * 3 + 1] * k; pos[j * 3 + 2] = (mid ? -.002 : P[i * 3 + 2] * k) * z; /* the halves reach a little across the middle, so nothing shows between them */ nor[j * 3] = N[i * 4] / 32767; nor[j * 3 + 1] = N[i * 4 + 1] / 32767; nor[j * 3 + 2] = mid ? 0 : N[i * 4 + 2] / 32767 * z; /* along the middle both halves face the same way */ for (let q = 0; q < 4; q++) { const w = W[i * 4 + (s ? (q + 2) % 4 : q)], m = W[i * 4 + (s ? q : (q + 2) % 4)]; seen[j * 4 + q] = (mid ? Math.max(w, m) : w); } /* and a photo sees the middle equally well from either half */ lit[j * 2] = Li[i * 2]; lit[j * 2 + 1] = Li[i * 2 + 1]; kind[j] = N[i * 4 + 3] > 9 ? 1 : 0; } }
    for (let i = 0; i < nt; i++) { const [a, b, c] = [I[i * 3], I[i * 3 + 1], I[i * 3 + 2]]; idx.set([a, b, c], i * 3); idx.set([a + nv, c + nv, b + nv], (i + nt) * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('seen', new T.BufferAttribute(seen, 4, true)); g.setAttribute('lit', new T.BufferAttribute(lit, 2, true)); g.setAttribute('kind', new T.BufferAttribute(kind, 1)); g.setIndex(new T.BufferAttribute(idx, 1));
    const v3 = a => ({ value: new T.Vector3(...a) }), [A, B] = info.views, room = { solidity: { value: 1 }, turn: { value: new T.Matrix3() }, power: { value: 1 }, glow: { value: 0 }, day: { value: 0 }, eye: { value: new T.Vector3(0, 1, 9) } };
    const lens = v => ({ value: new T.Vector4(v.f, v.box[0], v.box[1], info.size[0]) }), u = { ...room, look: { value: look }, light_: { value: light }, marks: { value: marks }, signs: { value: [0, 1, 2, 3].map(i => new T.Vector4(...(info.signs[i] || [1, -9, -9]), 0)) }, arches: { value: new T.Vector4(...info.wheels.x, info.wheels.y, info.wheels.arch) }, panes: { value: new T.Vector2(...info.panes) }, part: { value: new T.Vector4(info.spare[0] / info.size[0], info.spare[1], info.spare[2] / info.size[0], info.spare[3]) }, away: { value: new T.Vector2(info.spare[4] / info.size[0], info.spare[5]) }, gain: { value: 0 }, still: { value: 1 }, k0: v3([0, 0, 0]), k1: v3([0, 0, 0]), k2: v3([0, 0, 0]), k3: v3([0, 0, 0]), near: { value: new T.Vector4(1, 1, 1, 1) }, high: { value: info.size[1] }, lamps: { value: 0 }, tail: { value: 0 }, raw: { value: 0 }, crown: { value: 0 }, e0: v3(A.eye), F0: v3(A.F), R0: v3(A.R), U0: v3(A.U), lens0: lens(A), e1: v3(B.eye), F1: v3(B.F), R1: v3(B.R), U1: v3(B.U), lens1: lens(B) };
    const mat = (uniforms, vertexShader, fragmentShader) => new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: T.DoubleSide });
    const group = new T.Group(), body = new T.Mesh(g, mat(u, BODY_V, BODY_F)); group.add(body); body.frustumCulled = false;
    const wp = take(Int16Array, wv * 3), wn = take(Int8Array, wv * 4), wk = take(Uint8Array, wv * 4), wi = take(Uint16Array, wt * 3), wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(Float32Array.from(wp, x => x * k), 3)); wg.setAttribute('normal', new T.BufferAttribute(Float32Array.from({ length: wv * 3 }, (_, i) => wn[(i / 3 | 0) * 4 + i % 3] / 127), 3)); wg.setAttribute('tone', new T.BufferAttribute(new Uint8Array(wk), 4, true)); wg.setIndex(new T.BufferAttribute(new Uint16Array(wi), 1));
    const wheels = []; for (const x of info.wheels.x) for (const s of [1, -1]) { const m = new T.Mesh(wg, mat({ ...u, face: { value: face }, fit: v3(info.wheels.uv), hub: { value: new T.Matrix4() } }, WHEEL_V, WHEEL_F)); m.position.set(x, info.wheels.y, info.wheels.z * s); m.rotation.y = s > 0 ? 0 : Math.PI; m.userData.s = s; m.frustumCulled = false; wheels.push(m); group.add(m); }
    // Roof rails: a slim dark bar along each edge that rises out of the roof and sinks back into it
    const rails = new T.BufferGeometry(); { const x0 = -.22, x1 = 1.62, n = 48, over = Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; let y = 0; for (let j = 0; j < nv; j++) if (Math.abs(pos[j * 3] - x) < .05 && Math.abs(pos[j * 3 + 2] - .585) < .035 && nor[j * 3 + 1] > .5) y = Math.max(y, pos[j * 3 + 1]); return y; }), top = over.map((_, i) => { let a = 0, b = 0; for (let k = -6; k <= 6; k++) { const v = over[i + k], w = 7 - Math.abs(k); if (v) { a += v * w; b += w; } } return a / b; }), q = [], ix = [], S = [[-.011, -.03], [-.012, 0], [-.006, .010], [.006, .010], [.012, 0], [.011, -.03]];
      for (let i = 0; i <= n; i++) { const t = i / n, e = Math.min(1, Math.min(t, 1 - t) / .16), y = top[i] - .012 + .024 * e * (2 - e); for (const [a, b] of S) q.push(x0 + (x1 - x0) * t, y + b, .592 + a * (.45 + .55 * e)); if (i < n) for (let k = 0; k < 6; k++) { const a = i * 6 + k, b = i * 6 + (k + 1) % 6; ix.push(a, a + 6, b, b, a + 6, b + 6); } }
      rails.setAttribute('position', new T.Float32BufferAttribute(q, 3)); rails.setIndex(ix); rails.computeVertexNormals(); rails.setAttribute('tone', new T.BufferAttribute(new Uint8Array(q.length / 3 * 4).map((_, i) => i % 4 === 3 ? 2 : 34), 4, true)); }
    for (const s of [1, -1]) { const m = new T.Mesh(rails, mat({ ...u, face: { value: face }, fit: v3(info.wheels.uv), hub: { value: new T.Matrix4() } }, WHEEL_V, WHEEL_F)); m.scale.z = s; m.userData.rail = true; m.frustumCulled = false; wheels.push(m); group.add(m); }
    // While it fades, only the surface nearest the camera shows: first its depth is laid down, then its color.
    const depth = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }), under = [body, ...wheels].map(m => { const d = new T.Mesh(m.geometry, depth); d.frustumCulled = false; d.renderOrder = -1; d.visible = false; m.add(d); return d; });
    let rolled = 0; const flat = v => Math.hypot(v.x, v.z) || 1;
    // A paint is twelve numbers: how each of its three colors answers to the light. One that was never photographed gets them from its color on the page.
    const coat = hex => new T.Color(hex).convertSRGBToLinear().toArray().map(x => [x * .85, x * .12, x * .1, 0]);
    const car = { group, info, uniforms: u, wheels,
      wear(name, blackRoof) { const c = info.coats[name] || coat(name); [u.k0, u.k1, u.k2, u.k3].forEach((k, i) => k.value.set(c[0][i], c[1][i], c[2][i])); u.crown.value = blackRoof ? 1 : 0; },
      fade(k) { if (k === room.solidity.value) return; room.solidity.value = k; for (const m of [body, ...wheels]) { m.material.transparent = k < 1; m.material.needsUpdate = false; } under.forEach(d => { d.visible = k < 1; }); group.visible = k > .004; }, lamps(front, tail = front) { u.lamps.value = front; u.tail.value = tail; }, roll(x) { rolled += x / .3675; u.still.value = rolled ? 0 : 1; },
      // Call before each picture: where the camera is, and how the room is turned around the car.
      update(camera, turn) {
        group.updateMatrixWorld(); const inv = new T.Matrix4().copy(group.matrixWorld).invert(), e = u.eye.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv); u.turn.value.setFromMatrix4(new T.Matrix4().makeRotationY(turn));
        const d = [e.x / flat(e), e.z / flat(e)], k = (x, z) => { const l = Math.hypot(x, z), a = Math.acos(Math.min(1, Math.max(-1, (x * d[0] + z * d[1]) / l))); return Math.exp(-((a / .5) ** 2)) + .004 * Math.exp(-a); }; u.near.value.set(k(A.eye[0], A.eye[2]), k(B.eye[0], B.eye[2]), k(A.eye[0], -A.eye[2]), k(B.eye[0], -B.eye[2]));
        for (const w of wheels) { if (!w.userData.rail) w.rotation.z = (w.userData.s > 0 ? 1 : -1) * rolled; w.updateMatrix(); w.material.uniforms.hub.value.copy(w.matrix); }
      },
      dispose() { g.dispose(); wg.dispose(); rails.dispose(); [look, light, marks, face].forEach(t => t.dispose()); depth.dispose(); body.material.dispose(); wheels.forEach(w => w.material.dispose()); } };
    return car;
  }
  return { load, shadow, ROOM };
})();
