// Builds a 3D car from the spec sheet: length, width, height and wheelbase are the listed ones.
// The styling is our own, one recipe per body type, and not a copy of the real car.
// Real photos or 3D models replace it through data/media.json.
const CarBody = (() => {
  const T = THREE, IN = 0.0254;
  // x runs nose (0) to tail (1) as a share of length; heights are a share of overall height; sill, wheel and corner sizes are meters.
  // hi: hood, belt and deck line. g: windshield base, roof front, roof peak, roof end, rear glass base. front, rear: how far the bumpers lean in, bottom to top.
  const SHAPES = {
    suv: { hi: [[0, .572], [.03, .592], [.12, .632], [.27, .668], [.55, .662], [.85, .69], [1, .672]], g: [.245, .425, .56, .875, .972], roof: .945, end: .945, d: .82, sill: .27, wheel: .37, ax: [.192, .787], clad: 1, nose: [.17, 3.3], tail: [.13, 4],
      front: [[0, .13], [.12, .045], [.28, .012], [.5, 0], [.72, .012], [.88, .04], [1, .075]], rear: [[0, .11], [.14, .03], [.3, 0], [.46, .006], [.56, .05], [.8, .06], [1, .09]] },
    hatch: { hi: [[0, .53], [.03, .56], [.12, .612], [.25, .655], [.55, .66], [.85, .69], [1, .675]], g: [.22, .41, .54, .83, .97], roof: .945, end: .93, d: .79, sill: .22, wheel: .375, ax: [.18, .815], clad: 1, nose: [.2, 2.8], tail: [.15, 3.6],
      front: [[0, .11], [.12, .035], [.28, .008], [.5, 0], [.72, .02], [.88, .055], [1, .1]], rear: [[0, .1], [.14, .03], [.3, 0], [.46, .006], [.56, .045], [.8, .05], [1, .085]] },
    fastback: { hi: [[0, .44], [.03, .47], [.1, .535], [.23, .625], [.55, .65], [.85, .7], [1, .685]], g: [.2, .42, .52, .73, .965], roof: .95, end: .925, d: .79, sill: .22, wheel: .37, ax: [.18, .79], nose: [.23, 2.6], tail: [.17, 3.2],
      front: [[0, .12], [.14, .035], [.3, .005], [.5, 0], [.72, .03], [.88, .09], [1, .16]], rear: [[0, .12], [.14, .04], [.32, 0], [.48, .008], [.58, .05], [.85, .055], [1, .1]] },
    boxy: { hi: [[0, .57], [.025, .597], [.12, .63], [.25, .655], [.55, .652], [.85, .665], [1, .655]], g: [.24, .37, .55, .915, .98], roof: .965, end: .97, d: .86, sill: .29, wheel: .4, ax: [.185, .775], clad: 1, nose: [.15, 3.8], tail: [.11, 4.6],
      front: [[0, .1], [.12, .03], [.28, .004], [.5, 0], [.75, .006], [.9, .02], [1, .05]], rear: [[0, .09], [.14, .025], [.3, 0], [.46, .004], [.55, .035], [.8, .04], [1, .06]] },
    sedan: { hi: [[0, .455], [.03, .485], [.11, .56], [.27, .66], [.55, .672], [.8, .725], [.95, .74], [1, .725]], g: [.255, .43, .53, .655, .84], roof: .95, end: .955, d: .76, sill: .2, wheel: .345, ax: [.19, .775], nose: [.22, 2.7], tail: [.17, 3.4],
      front: [[0, .11], [.14, .035], [.3, .006], [.5, 0], [.72, .025], [.88, .07], [1, .13]], rear: [[0, .11], [.14, .035], [.3, 0], [.46, .008], [.58, .045], [.85, .03], [1, .055]] },
    truck: { hi: [[0, .6], [.02, .625], [.12, .655], [.24, .665], [.55, .655], [1, .65]], g: [.235, .345, .47, .6, .632], roof: .965, end: .965, d: .6, sill: .36, wheel: .42, ax: [.165, .792], clad: 1, bed: [.645, .978], nose: [.11, 4], tail: [.05, 6],
      front: [[0, .08], [.12, .02], [.28, 0], [.5, .004], [.75, .012], [.9, .025], [1, .05]], rear: [[0, .04], [.12, 0], [.3, 0], [.36, .05], [.6, .05], [.9, .05], [1, .06]] },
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

  // Several shapes as one, so a wheel costs one draw instead of thirty.
  function join(list) {
    const pos = [], nor = [], idx = []; let n = 0;
    for (const g of list) { const p = g.attributes.position, m = g.attributes.normal, i = g.index; for (let k = 0; k < p.count; k++) { pos.push(p.getX(k), p.getY(k), p.getZ(k)); nor.push(m.getX(k), m.getY(k), m.getZ(k)); } for (let k = 0, c = i ? i.count : p.count; k < c; k++) idx.push(n + (i ? i.getX(k) : k)); n += p.count; g.dispose(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  }
  const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
  // A box with soft edges: a ball pushed out towards its corners.
  function pad(w, h, d, soft = .3) { const g = new T.SphereGeometry(1, 20, 14), p = g.attributes.position, k = v => Math.sign(v) * Math.abs(v) ** soft; for (let i = 0; i < p.count; i++) p.setXYZ(i, k(p.getX(i)) * w / 2, k(p.getY(i)) * h / 2, k(p.getZ(i)) * d / 2); g.computeVertexNormals(); return g; }

  // The surface of a car is drawn, not modeled: three pictures hold its color, its finish (height, roughness, share of paint) and its lights (white, red, metal).
  function makeSkin(w, h) {
    const cs = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: w, height: h })), xs = cs.map(c => c.getContext('2d', { alpha: false })), hex = v => Math.round(clamp(v, 0, 1) * 255);
    const PAINT = { c: '#808080', high: .5, rough: .3, paint: 1 };
    const styles = ({ c = '#0b0c0d', high = .5, rough = .5, paint = 0, white = 0, red = 0, metal = 0 }) => [c, `rgb(${hex(high)},${hex(rough)},${hex(paint)})`, `rgb(${hex(white)},${hex(red)},${hex(metal)})`];
    const pen = {
      PAINT, fill(p, o) { const s = styles(o); xs.forEach((x, i) => { x.fillStyle = s[i]; x.fill(p); }); },
      line(p, w, o) { const s = styles(o); xs.forEach((x, i) => { x.strokeStyle = s[i]; x.lineWidth = w; x.lineJoin = x.lineCap = o.cap || 'round'; x.stroke(p); }); },
      frame(...m) { xs.forEach(x => x.setTransform(...m)); }, clip(p, fn) { xs.forEach(x => { x.save(); x.clip(p); }); fn(); xs.forEach(x => x.restore()); },
      maps(aniso) { return cs.map((c, i) => { const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = aniso; if (!i) t.encoding = T.sRGBEncoding; return t; }); },
    };
    pen.fill(poly([[0, 0], [w, 0], [w, h], [0, h]]), PAINT); return pen;
  }
  // A closed outline with rounded corners. A third number on a point sets its own corner size.
  function poly(pts, r = 0, open) {
    const p = new Path2D(), n = pts.length; if (open || !r && !pts.some(q => q[2])) { pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (!open) p.closePath(); return p; }
    pts.forEach((q, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], da = Math.hypot(a[0] - q[0], a[1] - q[1]), db = Math.hypot(b[0] - q[0], b[1] - q[1]), k = Math.min(q[2] ?? r, da / 2.1, db / 2.1), s = [q[0] + (a[0] - q[0]) / da * k, q[1] + (a[1] - q[1]) / da * k], e = [q[0] + (b[0] - q[0]) / db * k, q[1] + (b[1] - q[1]) / db * k]; i ? p.lineTo(...s) : p.moveTo(...s); p.quadraticCurveTo(q[0], q[1], ...e); }); p.closePath(); return p;
  }
  const disc = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2); return p; };

  // Paint, trim and lights in one material, reading the three pictures above. Wheel openings are cut here, so their edges stay true circles.
  function skinMaterial(maps, u, cabin) {
    const m = new T.MeshPhysicalMaterial({ map: maps[0], bumpMap: maps[1], roughnessMap: maps[1], metalnessMap: maps[2], bumpScale: .011, metalness: 1, roughness: 1, clearcoat: 1, clearcoatRoughness: .03, side: T.DoubleSide });
    if (cabin) m.defines.CABIN = '';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; uniform vec3 uPaint; uniform float uMetal, uHead, uTail; uniform vec4 uArch, uSit;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec3 kB = texture2D(roughnessMap, vUv).rgb, kC = texture2D(metalnessMap, vUv).rgb;
          #ifdef CABIN
            if (kC.r > .42) discard;
          #else
            if (min(distance(vObj.xy, uArch.xz), distance(vObj.xy, uArch.yz)) < uArch.w) discard;
          #endif
          diffuseColor.rgb = mix(diffuseColor.rgb, uPaint, kB.b);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, mix(.42, .3, uMetal), kB.b);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uMetal, kB.b);\nif (!gl_FrontFacing) { diffuseColor.rgb = mix(vec3(.05, .052, .054), vec3(.42, .41, .39), smoothstep(uSit.y + .2, uSit.y + .34, vObj.y)); roughnessFactor = .95; metalnessFactor = 0.; }\nelse if (uSit.w > .5 && vObj.y > uSit.y - .12 && vObj.x > uSit.x && vObj.x < uSit.z) { diffuseColor.rgb = vec3(.02); roughnessFactor = .9; metalnessFactor = 0.; }')
        .replace('#include <emissivemap_fragment>', `#ifndef CABIN
            if (gl_FrontFacing) totalEmissiveRadiance += vec3(1., .97, .92) * kC.r * uHead;
          #endif
          if (gl_FrontFacing) totalEmissiveRadiance += vec3(1., .035, .025) * kC.g * uTail;`)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= max(kB.b, 1. - smoothstep(.12, .3, roughnessFactor));\nif (!gl_FrontFacing || uSit.w > .5) material.clearcoat = 0.;');
    };
    m.customProgramCacheKey = () => 'skin' + !!cabin; return m;
  }
  // Glass you can see through that still catches the lights: reflections make it solid.
  function glassMaterial(mask) {
    const m = new T.MeshPhysicalMaterial({ color: 0x05080a, metalness: 0, roughness: .03, clearcoat: 1, clearcoatRoughness: 0, transparent: true, depthWrite: false, side: T.FrontSide, envMapIntensity: .32 }); m.defines.USE_UV = '';
    m.onBeforeCompile = s => { s.uniforms.mask = { value: mask }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D mask;').replace('#include <map_fragment>', 'float gl0 = texture2D(mask, vUv).r; if (gl0 < .42) discard; float tint = mix(.9, .5, smoothstep(.7, .95, gl0)) * opacity;').replace('#include <output_fragment>', '#include <output_fragment>\ngl_FragColor.a = clamp(tint + dot(outgoingLight, vec3(.5)) * opacity, 0., 1.);'); };
    m.customProgramCacheKey = () => 'glass'; return m;
  }

  // Wheel, facing +y. Styles: 0 five double spokes, 1 ten blades, 2 six thick spokes, 3 closed-in blades for electric cars.
  const wheelCache = {};
  function wheel(R, style, inch) {
    return wheelCache[[R, style, inch].join('-')] ??= (() => {
      const w = .118, rim = inch ? Math.min(R * .8, inch * .0127 + .008) : R * .735, face = [], side = [], lathe = (p, n = 72) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n);
      const tread = [[rim, -w * .82], [R * .8, -w], [R * .9, -w * 1.03], [R * .965, -w * .97], [R * .993, -w * .8]]; for (const g of [-.5, 0, .5]) tread.push([R, w * (g - .1)], [R - .009, w * (g - .08)], [R - .009, w * (g + .06)], [R, w * (g + .08)]);
      tread.push([R * .993, w * .8], [R * .965, w * .97], [R * .9, w * 1.03], [R * .885, w * 1.045], [R * .87, w * 1.03], [R * .8, w], [rim, w * .82]);
      const tyre = lathe(tread, 80), n = [5, 10, 6, 5][style], pairs = style === 0 ? [-.17, .17] : [0], half = [.026, .017, .05, .085][style], depth = r => w * (.74 - [.42, .36, .3, .22][style] * (1 - r / rim) ** 1.6);
      for (let i = 0; i < n; i++) for (const o of pairs) {
        const top = [], wall = [], M = 16;
        for (let j = 0; j <= M; j++) { const k = j / M, r = R * .1 + (rim * .97 - R * .1) * k, a = i / n * Math.PI * 2 + o * (.25 + .75 * k) + (style === 1 ? .16 * k * k : 0), hw = half * (style === 0 ? 1.15 - .35 * k : style === 3 ? .5 + .9 * k : style === 2 ? 1.1 - .3 * k + .35 * k ** 6 : 1.3 - .4 * k + .5 * k ** 8), y = depth(r), c = Math.cos(a), s = Math.sin(a), p = (u, v) => [c * r - s * u, v, s * r + c * u]; top.push([p(-hw * .8, y), p(0, y + .002), p(hw * .8, y)]); wall.push([p(hw * .79, y - .002), p(hw, y - .012), p(hw * .8, y - .05), p(-hw * .8, y - .05), p(-hw, y - .012), p(-hw * .79, y - .002)]); }
        const sheet = q => grid([...q.keys()], [...q[0].keys()], (u, v) => q[u][v]); face.push(sheet(top)); side.push(sheet(wall));
      }
      face.push(lathe([[rim * .955, w * .76], [rim * .975, w * .84], [rim * 1.005, w * .86], [rim * 1.01, w * .8]]), at(new T.CylinderGeometry(R * .085, R * .1, .02, 28), 0, depth(0) + .012));
      side.push(lathe([[rim * .952, w * .75], [rim * .93, w * .5], [rim * .9, -w * .7]]), at(new T.CylinderGeometry(R * .17, R * .19, .03, 28), 0, depth(0) - .012));
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3; face.push(at(new T.CylinderGeometry(.011, .011, .02, 6), Math.cos(a) * R * .135, depth(0) + .008, Math.sin(a) * R * .135)); }
      const rotor = join([at(new T.CylinderGeometry(R * .53, R * .53, .024, 48), 0, .012), at(new T.CylinderGeometry(R * .27, R * .27, .05, 32), 0, .02)]);
      const cal = new T.Shape(); cal.absarc(0, 0, R * .58, -.5, .5); cal.absarc(0, 0, R * .36, .5, -.5, true); const caliper = new T.ExtrudeGeometry(cal, { depth: .055, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 10 }); caliper.rotateX(-Math.PI / 2); caliper.translate(0, .005, 0);
      const out = { tyre, face: join(face), side: join(side), rotor, caliper }; Object.values(out).forEach(g => { g.userData.keep = true; }); return out;
    })();
  }
  let blobMap; // Soft contact shadow under a car
  const blob = () => blobMap ??= (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(13px)'; x.fillStyle = '#000'; x.fillRect(34, 32, 188, 64); x.fillRect(48, 40, 160, 48); return new T.CanvasTexture(c); })();

  // `sharp` is the width of the drawn surface in pixels: less for a car that is only seen through.
  function build(car, paint, sharp) {
    const kind = shapeOf(car), S = { ...SHAPES[kind], ...car.own }, L = car.len * IN, W = car.wid * IN, H = car.hgt * IN, root = new T.Group();
    const R = S.wheel, wb = car.wb ? car.wb * IN : (S.ax[1] - S.ax[0]) * L, nose = (L - wb) * S.ax[0] / (1 - S.ax[1] + S.ax[0]), axles = [nose, nose + wb], arch = R + .045, ev = car.fuel === 'Electric';
    // A steady number per car picks its wheels, grille and roof, so cars of one type don't look alike.
    const pick = [...(car.id || car.model)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7), of = (n, k) => (pick >>> k) % n;
    let doorsPerSide = 2;
    if (S.bed) { // The cab keeps its real-world length and the bed takes the rest.
      const long = car.own?.cab || (/regular cab/i.test(car.trim) ? 1.5 : /xtra|quad|super ?cab|extended|double cab access/i.test(car.trim) ? 2 : 2.34), a = nose + .42, spot = k => (a + long * k) / L;
      if (long < 1.8) doorsPerSide = 1;
      S.g = [spot(0), spot(.28 * 2.34 / long), spot(.6), spot(1 - (car.own ? .035 : .075) * 2.34 / long), spot(1)]; S.d = S.g[3]; S.bed = [S.g[4] + .013, .978];
      S.hi = [[0, .6], [.02, .625], [S.g[0] * .5, .655], [S.g[0], .667], [.6, .655], [1, .65]];
    }
    const hiF = curve(S.hi), gA = S.g.map(g => g * L), top = x => hiF(x / L) * H, frontIn = curve(S.front), rearIn = curve(S.rear);
    const sideIn = curve(kind === 'boxy' || kind === 'truck' ? [[0, .05], [.12, .012], [.3, .012], [.45, .026], [.62, .02], [.74, 0], [.8, .006], [1, .03]] : [[0, .07], [.13, .02], [.26, .018], [.42, .042], [.6, .026], [.755, 0], [.8, .006], [1, .05]]);

    // The outline seen from above, walked from the middle of the nose to the middle of the tail.
    const ring = []; { const half = W / 2, add = (x, z) => ring.push({ x, z }), [fl, fn] = S.nose, [rl, rn] = S.tail; for (let i = 0; i <= 900; i++) { const a = i / 900 * Math.PI / 2; add(fl * L * (1 - Math.cos(a) ** (2 / fn)), half * Math.sin(a) ** (2 / fn)); } for (let i = 1; i < 200; i++) add(fl * L + (1 - fl - rl) * L * i / 200, half); for (let i = 900; i >= 0; i--) { const a = i / 900 * Math.PI / 2; add(L - rl * L * (1 - Math.cos(a) ** (2 / rn)), half * Math.sin(a) ** (2 / rn)); } }
    let run = 0; ring.forEach((p, i) => { if (i) run += Math.hypot(p.x - ring[i - 1].x, p.z - ring[i - 1].z); p.s = run; }); const SUM = run;
    ring.forEach((p, i) => { const a = ring[Math.max(0, i - 3)], b = ring[Math.min(ring.length - 1, i + 3)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.nx = -(b.z - a.z) / l; p.nz = (b.x - a.x) / l; }); ring[0].nx = -1; ring[0].nz = 0; ring[ring.length - 1].nx = 1; ring[ring.length - 1].nz = 0;
    const seek = (key, v) => { let a = 0, b = ring.length - 1; while (b - a > 1) { const m = a + b >> 1; if (ring[m][key] <= v) a = m; else b = m; } const p = ring[a], q = ring[b], k = clamp((v - p[key]) / (q[key] - p[key] || 1), 0, 1), mid = n => p[n] + (q[n] - p[n]) * k, nx = mid('nx'), nz = mid('nz'), l = Math.hypot(nx, nz); return { x: mid('x'), z: mid('z'), s: mid('s'), nx: nx / l, nz: nz / l }; };
    const along = seek('s', seek('x', L / 2).s).s - L / 2; // On the flat sides, distance along the outline is x plus this
    const low = x => S.sill + .035 * (1 - smooth(0, .5, x)) + .07 * (1 - smooth(0, .6, L - x));
    const flare = x => Math.max(...axles.map(a => Math.exp(-(((x - a) / (arch * 1.3)) ** 4))));
    function skinPoint(s, t) { // t: 0 at the lower edge, 1 at the top edge
      const o = seek('s', s), a = low(o.x), b = top(o.x), y = a + (b - a) * t, f = o.nx < 0 ? o.nx ** 2 : 0, r = o.nx > 0 ? o.nx ** 2 : 0, k = o.nz ** 2, round = .055, d = b - y;
      let inset = f * frontIn(t) + r * rearIn(t) + k * (sideIn(t) + .026 * (1 - flare(o.x)) * (1 - smooth(.62, .95, t)) + .02 * (1 - smooth(0, .9, Math.abs(o.x - axles[1]))) * -smooth(.5, .78, t));
      if (d < round) inset += round - Math.sqrt(Math.max(0, round * round - (round - d) ** 2));
      return [o.x - o.nx * inset, y, Math.max(0, o.z - o.nz * inset)];
    }
    const roofY = curve([[S.g[0], top(gA[0]) / H - .01], [S.g[0] + (S.g[1] - S.g[0]) * .55, (top(gA[0]) / H) + (S.roof - top(gA[0]) / H) * .655], [S.g[1], S.roof], [S.g[2], .986], [S.g[3], S.end], [S.g[4], top(gA[4]) / H - .01]]);

    // --- The drawn surface. Body picture: upper band is the unrolled side, lower band is hood and deck seen from above.
    const yMax = Math.max(...S.hi.map(h => h[1])) * H + .02, yMin = S.sill - .03, px = sharp || (innerWidth < 760 ? 2048 : 3072), K = px / SUM, band = Math.ceil((yMax - yMin) * K), wide = Math.ceil((W / 2 + .02) * K / 2), body = makeSkin(px, band + wide), uvSide = (s, y) => [s * K / px, (yMax - y) * K / (band + wide)], uvTop = (x, z) => [x / L, (band + 2 + z * K / 2) / (band + wide)];
    const { PAINT } = body, GAP = { c: '#020303', high: 0, rough: .9 }, BLACK = { c: '#0a0b0c', rough: .16 }, MATTE = { c: '#17191a', rough: .72 }, DEEP = { c: '#030404', high: .1, rough: .8 }, CHROME = { c: '#d5dadd', high: .62, rough: .14, metal: 1 }, SATIN = { c: '#9da3a6', high: .6, rough: .34, metal: 1 };
    const hF = top(0), aF = low(0), hR = top(L), aR = low(L), F = q => aF + (hF - aF) * q, B = q => aR + (hR - aR) * q, big = kind === 'truck' || kind === 'boxy', box = (x0, y0, x1, y1, r = .01) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r);
    const gap = (p, w = .007) => { body.line(p, w * 2.6, { ...PAINT, high: .42 }); body.line(p, w, GAP); };
    const upper = new Path2D(); upper.rect(0, 0, px, band); body.frame(1, 0, 0, 1, 0, 0); body.clip(upper, () => {
    { // Sides, drawn in car x and height
      body.frame(K, 0, 0, -K, along * K, yMax * K);
      const q = (x, k) => low(x) + (top(x) - low(x)) * k, mid = (gA[1] + S.d * L) / 2 + .015 * L, d0 = axles[0] + arch + .1, d2 = doorsPerSide === 1 ? gA[4] - .07 : S.bed ? gA[4] - .06 : S.d * L, foot = S.clad ? .13 : .085, line = (a, b, n = 24) => steps(a, b, n);
      const rocker = poly([...line(axles[0] - .1, axles[1] + .1).map(x => [x, q(x, foot)]), [axles[1] + .1, 0], [axles[0] - .1, 0]]); body.fill(rocker, S.clad ? MATTE : BLACK); body.line(poly(line(axles[0] + arch, axles[1] - arch).map(x => [x, q(x, foot)]), 0, true), .008, GAP);
      if (S.clad && !big) body.line(poly(line(d0 + .06, axles[1] - arch - .1).map(x => [x, q(x, foot * .45)]), 0, true), .02, SATIN);
      if (S.clad) for (const a of axles) { body.fill(disc(a, R, arch + (big ? .062 : .05)), { ...MATTE, high: .62 }); body.line(disc(a, R, arch + (big ? .062 : .05)), .006, GAP); } else for (const a of axles) body.line(disc(a, R, arch + .012), .022, { ...PAINT, high: .62 });
      // Doors
      const seam = (x, bow, y0 = foot + .015) => poly(line(y0, .995).map(k => [x + bow * Math.sin(k * 2.6), q(x, k)]), 0, true);
      gap(seam(d0, -.02)); if (doorsPerSide > 1) gap(seam(mid, .012));
      const back = axles[1] - arch - .06; if (S.bed || d2 < back) gap(seam(d2, .01)); else gap(poly([[back, q(back, foot)], [back + .01, q(back, .3)], [Math.min(d2, axles[1] - arch * .4), R + arch + .1], [d2 - .01, q(d2, .85)], [d2, q(d2, 1)]].flatMap((p, i, a) => i ? steps(0, 1, 8).map(t => { const o = a[i - 1]; return [o[0] + (p[0] - o[0]) * t, o[1] + (p[1] - o[1]) * t]; }) : [p]), 0, true));
      gap(poly(line(d0, Math.min(back, d2)).map(x => [x, q(x, foot + .015)]), 0, true), .005);
      for (const x of doorsPerSide > 1 ? [mid, d2] : [d2]) { const y = q(x, .8), back = !S.bed && x === d2 ? .13 : 0, a = x - .29 - back, b = x - .07 - back; body.fill(box(a + .02, y - .03, b - .05, y + .028, .02), { ...PAINT, high: .3 }); body.fill(box(a, y - .012, b, y + .014, .012), of(3, 3) ? { ...PAINT, high: .85 } : CHROME); body.line(poly([[a, y - .016], [b, y - .016]], 0, true), .004, GAP); }
      { const x = axles[1] + (S.bed ? -.62 : .3), y = q(x, S.bed ? .74 : .8); body.line(S.bed ? box(x - .08, y - .08, x + .08, y + .08, .03) : disc(x, y, .068), .005, GAP); } // Fuel or charge door
      if (S.bed) gap(poly([[gA[4] + .035, q(gA[4], .1)], [gA[4] + .035, q(gA[4], 1)]], 0, true), .016);
    }
    { // Nose: s runs from the middle of the car outwards
      body.frame(K, 0, 0, -K, 0, yMax * K);
      const edge = W / 2, wrap = seek('x', nose - arch - .1).s, slats = (p, y0, y1, w, n, o) => body.clip(p, () => { for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + .5) / n; body.fill(box(-.1, y - (y1 - y0) / n * .2, w, y + (y1 - y0) / n * .2, .004), o); } });
      const mesh = (p, y0, y1, w, o, r = .03) => body.clip(p, () => { for (let j = 0, y = y0; y < y1 + r; y += r * .87, j++) for (let x = j % 2 * r / 2; x < w + r; x += r) body.fill(poly([0, 1, 2, 3, 4, 5].map(i => [x + r * .43 * Math.sin(i * Math.PI / 3), y + r * .43 * Math.cos(i * Math.PI / 3)])), o); });
      const lamp = (pts, cells, drl) => { const p = poly(pts, .015); body.line(p, .012, GAP); body.fill(p, { c: '#0d1013', high: .3, rough: .08 }); body.clip(p, () => { for (const [x, y, w, h] of cells) { body.fill(box(x - w / 2 - .006, y - h / 2 - .006, x + w / 2 + .006, y + h / 2 + .006, .01), { c: '#3b4044', high: .4, rough: .2, metal: 1 }); body.fill(box(x - w / 2, y - h / 2, x + w / 2, y + h / 2, .008), { c: '#aeb9c2', high: .55, rough: .1, white: .28 }); body.fill(box(x - w * .3, y - h * .22, x + w * .3, y + h * .22, .006), { c: '#eef6ff', high: .6, rough: .1, white: .7 }); } if (drl) body.line(poly(drl, 0, true), .014, { c: '#ffffff', high: .7, rough: .2, white: 1 }); }); };
      body.fill(box(-.1, 0, wrap + .3, F(S.clad ? .17 : .1), .001), S.clad ? MATTE : BLACK); body.line(poly([[0, F(S.clad ? .17 : .1)], [wrap + .3, F(S.clad ? .17 : .1)]], 0, true), .006, GAP);
      const style = of(3, 1);
      if (kind === 'truck' || kind === 'boxy') {
        const gw = edge * .68, y0 = F(.4), y1 = F(.93), g = poly([[-.2, y0 + .02], [gw - .05, y0], [gw, y0 + .05], [gw, y1 - .02], [gw - .03, y1], [-.2, y1]], .025);
        body.line(g, .02, GAP); body.fill(g, DEEP); if (style === 1) mesh(g, y0, y1, gw, { c: '#1a1d1f', high: .5, rough: .3 }, .05); else slats(g, y0, y1, gw - .02, style ? 5 : 3, style ? { ...BLACK, high: .7 } : SATIN); body.line(g, .02, of(2, 4) ? CHROME : { ...BLACK, high: .7 }); body.fill(poly([[-.1, (y0 + y1) / 2 - .035], [gw, (y0 + y1) / 2 - .02], [gw, (y0 + y1) / 2 + .02], [-.1, (y0 + y1) / 2 + .035]]), { ...BLACK, high: .75 });
        const a = gw + .02, b = edge + .09, l0 = F(.62), l1 = F(.92); lamp([[a, l0], [b, l0 + .01], [b + .03, l1 - .01], [a, l1]], [[a + .06, l1 - .06, .07, .05], [a + .15, l1 - .06, .07, .05], [a + .1, l0 + .05, .15, .04]], [[b, l1 - .015], [a + .015, l1 - .015], [a + .015, l0 + .015], [b - .06, l0 + .015]]);
        const lo = poly([[-.2, F(.2)], [edge * .62, F(.2)], [edge * .68, F(.34)], [-.2, F(.34)]], .02); body.fill(lo, DEEP); slats(lo, F(.2), F(.34), edge, 3, { ...MATTE, high: .5 }); body.fill(box(-.2, F(.03), edge * .45, F(.13), .015), SATIN); body.fill(box(edge * .78, F(.24), edge * .95, F(.34), .015), DEEP); body.fill(box(edge * .82, F(.265), edge * .92, F(.315), .01), { c: '#dfe8ee', high: .6, rough: .1, white: .5 });
        if (kind === 'truck') { body.fill(box(edge * .5, F(.045), edge * .6, F(.12), .01), { c: '#8d1512', high: .6, rough: .4 }); }
      } else if (ev) {
        const y = F(.86), b = edge + .2; body.fill(poly([[-.2, y - .035], [edge * .66, y - .035], [edge * .8, y - .075], [b - .06, y - .045], [b + .04, y + .055], [edge * .7, y + .02], [-.2, y + .01]], .012), { c: '#090b0d', high: .4, rough: .08 }); body.line(poly([[-.1, y - .008], [edge * .66, y - .006], [edge * .85, y + .006], [b + .02, y + .043]], 0, true), .013, { c: '#ffffff', high: .6, rough: .2, white: 1 });
        for (const x of [edge * .78, edge * .88, edge * .98]) { body.fill(box(x - .028, y - .045, x + .028, y - .012, .007), { c: '#c5d2dc', high: .6, rough: .08, white: .6 }); }
        const g = poly([[-.2, F(.16)], [edge * .7, F(.16)], [edge * .78, F(.3)], [edge * .62, F(.42)], [-.2, F(.42)]], .03); body.line(g, .01, GAP); body.fill(g, DEEP); mesh(g, F(.16), F(.42), edge, { c: '#191c1e', high: .45, rough: .35 }, .03); body.fill(poly([[edge * .86, F(.2)], [edge * .98, F(.22)], [edge * .98, F(.55)], [edge * .92, F(.55)]], .02), { ...BLACK, high: .3 });
      } else {
        const sedan = kind === 'sedan', gw = edge * (sedan ? .6 : .6), y1 = F(sedan ? .74 : .8), y0 = F(sedan ? .16 : .36), g = poly(sedan ? [[-.2, y0], [edge * .74, y0], [edge * .8, y0 + .05], [gw * .84, y1], [-.2, y1]] : style === 1 ? [[-.2, y0], [gw * .72, y0], [gw * .98, F(.6)], [gw * .9, y1], [-.2, y1]] : [[-.2, y0], [gw * .86, y0], [gw, y0 + .06], [gw * .92, y1], [-.2, y1]], .03);
        body.line(g, .014, GAP); body.fill(g, DEEP); if (style === 0) slats(g, y0, y1, edge, sedan ? 8 : 6, { ...BLACK, high: .7 }); else mesh(g, y0, y1, edge, { c: '#1b1e20', high: .5, rough: .25 }, style === 1 ? .036 : .055); if (of(2, 4)) body.line(g, .009, CHROME);
        const l1 = F(sedan ? .9 : .93), a = edge * .62, b = edge + (sedan ? .3 : .22), up = sedan ? .1 : .05; lamp([[a, l1 - .055], [a + .16, l1 - (sedan ? .1 : .125)], [b - .1, l1 + up - .1], [b, l1 + up], [a + .02, l1 - .012]], [0, 1, 2].map(i => [a + .115 + i * .085, l1 - .062 + i * up * .22, .06, .042]), [[a + .01, l1 - .022], [a + .2, l1 - .012 + up * .25], [b - .015, l1 + up - .012]]);
        body.fill(box(-.2, y1 + .008, a, y1 + .016, .002), GAP); // Thin link from lamp to grille
        if (!sedan) { const lo = poly([[-.2, F(.19)], [edge * .6, F(.19)], [edge * .68, F(.3)], [-.2, F(.3)]], .02); body.fill(lo, DEEP); mesh(lo, F(.19), F(.3), edge, { c: '#191c1e', high: .45 }, .03); body.fill(poly([[-.2, F(.02)], [edge * .5, F(.02)], [edge * .56, F(.13)], [-.2, F(.13)]], .015), SATIN); }
        body.fill(poly(sedan ? [[edge * .9, F(.18)], [edge * 1.02, F(.2)], [edge * 1.02, F(.5)], [edge * .97, F(.52)]] : [[edge * .8, F(.22)], [edge * 1.0, F(.24)], [edge * .98, F(.52)], [edge * .9, F(.55)]], .025), { ...BLACK, high: .25 }); if (car.fog !== false) body.fill(box(edge * .87, F(.3), edge * .95, F(.35), .006), { c: '#e6eef4', high: .6, rough: .1, white: .5 });
      }
    }
    { // Tail: s runs inwards to the middle, so draw from the middle with x turned round
      body.frame(-K, 0, 0, -K, px, yMax * K);
      const edge = W / 2, bump = B(S.clad ? .3 : .2); body.fill(box(-.1, 0, edge + .5, bump, .001), S.clad ? MATTE : BLACK); body.line(poly([[0, bump], [edge + .5, bump]], 0, true), .006, GAP);
      const red = (p, o = {}) => body.fill(p, { c: '#5e0608', high: .6, rough: .1, red: .45, ...o }), hot = (pts, w = .014) => body.line(poly(pts, 0, true), w, { c: '#ff3a33', high: .7, rough: .2, red: 1 });
      const plate = y => { body.fill(box(-.3, y - .1, .27, y + .1, .03), { ...DEEP, high: .2 }); body.fill(box(-.3, y - .075, .152, y + .075, .008), { c: '#e9ebea', high: .55, rough: .5 }); };
      if (S.bed) {
        const a = edge * .8, b = edge + .07, y0 = B(.5), y1 = B(.96), p = box(a, y0, b, y1, .02); body.line(p, .012, GAP); red(p); hot([[b - .03, y1 - .025], [a + .025, y1 - .025], [a + .025, y0 + .025], [b - .03, y0 + .025]]); body.fill(box(a + .05, (y0 + y1) / 2 - .03, b, (y0 + y1) / 2 + .03, .008), { c: '#e8e4e2', high: .6, rough: .1 });
        gap(poly([[0, B(.4)], [a - .02, B(.4)], [a - .02, B(1)]], 0, true), .012); body.fill(box(-.2, B(.82), .13, B(.9), .015), { ...BLACK, high: .25 }); body.line(box(-.2, B(.5), a - .1, B(.74), .03), .012, { ...PAINT, high: .3 });
        body.fill(box(-.2, B(.05), edge + .1, B(.3), .02), SATIN); body.fill(box(.4, B(.27), .8, B(.31), .005), MATTE); plate(B(.18));
      } else {
        const y = B(kind === 'sedan' ? .8 : .8), b = edge + .2, inner = edge * .58, bar = ev || of(2, 5); body.fill(poly([[-.2, y - .02], [inner, y - .025], [inner + .08, y - (big ? .13 : .07)], [b - .05, y - (big ? .1 : .035)], [b + .05, y + .055], [inner, y + .035], [-.2, y + .03]], .015), bar ? { c: '#1c0406', high: .45, rough: .08 } : { ...BLACK, high: .45 });
        red(poly([[inner, y - .022], [inner + .08, y - (big ? .13 : .07)], [b - .05, y - (big ? .1 : .035)], [b + .05, y + .055], [inner, y + .032]], .012)); hot(bar ? [[0, y + .004], [inner, y + .004], [b + .03, y + .038]] : [[inner + .02, y + .012], [b + .03, y + .038]]); hot([[inner + .1, y - (big ? .1 : .048)], [b - .06, y - (big ? .08 : .018)]], .009); if (big) hot([[inner + .025, y + .01], [inner + .085, y - .1]], .012);
        const sd = kind === 'sedan', hw = inner + .03; gap(poly(sd ? [[0, B(.42)], [hw - .06, B(.42)], [hw, B(.5)], [hw, B(1)]] : [[0, B(.36)], [hw - .03, B(.36)], [hw + .02, B(.44)], [hw + .02, B(1)]], 0, true)); body.fill(box(-.2, y - .055, .3, y - .033, .005), { ...BLACK, high: .3 }); plate(B(sd ? .58 : .56));
        body.fill(box(edge * .72, bump + .03, edge * .95, bump + .055, .008), { c: '#7d0d0e', high: .58, rough: .2, red: .15 }); body.fill(poly([[-.2, B(.02)], [edge * .5, B(.02)], [edge * .56, B(.13)], [-.2, B(.13)]], .015), S.clad ? SATIN : { ...MATTE, high: .3 }); if (!ev) for (const x of [edge * .66]) { body.fill(box(x - .06, B(.03), x + .06, B(.11), .02), CHROME); body.fill(box(x - .045, B(.045), x + .045, B(.095), .015), DEEP); }
      }
    }
    });
    { // Hood and deck from above: x along, z outwards
      body.frame(px / L, 0, 0, K / 2, 0, band + 2); const e = W / 2;
      body.fill(box(gA[0] - .05, -.1, gA[0] + .3, e * .86, .02), { ...MATTE, high: .2 }); gap(poly([[seek('z', e * .62).x + .1, e * .62], [axles[0], e * .8], [gA[0] - .08, e * .84], [gA[0] - .045, 0]], 0, true));
      if (S.bed) { body.fill(box(S.bed[0] * L - .01, -.1, S.bed[1] * L + .01, e * .93, .01), { ...MATTE, high: .4 }); for (let i = 0; i < 9; i++) body.line(poly([[S.bed[0] * L, i * .1], [S.bed[1] * L, i * .1]], 0, true), .03, { ...MATTE, high: .55 }); }
      else if (kind === 'sedan') { gap(poly([[gA[4] + .06, 0], [gA[4] + .06, e * .72], [L, e * .72]], 0, true)); }
    }

    // --- Cabin picture: upper half is the side, lower half is windshield, roof and rear glass laid flat.
    const cx = steps(gA[0], gA[4], 150), arc = [0]; cx.forEach((x, i) => { if (i) arc.push(arc[i - 1] + Math.hypot(x - cx[i - 1], (roofY(x / L) - roofY(cx[i - 1] / L)) * H)); }); const flat = arc[150], arcAt = x => { const k = clamp((x - gA[0]) / (gA[4] - gA[0]) * 150, 0, 150), i = Math.min(149, Math.floor(k)); return arc[i] + (arc[i + 1] - arc[i]) * (k - i); };
    const b0 = Math.min(top(gA[0]), top(gA[4])) - .06, long = gA[4] - gA[0], cw = sharp ? 1024 : innerWidth < 760 ? 1024 : 2048, KX = cw / long, KY = 500 / (H - b0 + .02), cab = makeSkin(cw, 1024), KA = cw / flat, KZ = 500 / (W / 2);
    const belt = x => top(x) - .012, rf = x => Math.max(belt(x), roofY(x / L) * H), GLASS = { c: '#05080a', rough: .05, white: 1 }, DARK = { ...GLASS, white: .62 };
    const halfBelt = x => { return Math.min(W / 2 - .075, seek('x', x).z - .085) - (S.bed || kind === 'boxy' ? 0 : .055 * smooth(gA[2], gA[4], x)); }, lean = S.bed || kind === 'boxy' ? .13 : .2;
    const curveIn = (z, x) => .2 * (z / (W / 2)) ** 2 * (1 - smooth(gA[0], gA[1] + .3, x)) - .1 * (z / (W / 2)) ** 2 * smooth(gA[3] - .2, gA[4], x);
    const halfAt = (x, y) => halfBelt(x) * (1 - lean * clamp((y - belt(x)) / (H - top(x)), 0, 1) ** 1.2), fillet = x => Math.min(.075, (rf(x) - belt(x)) * .5);
    const rimOf = x => halfAt(x, rf(x)) - fillet(x);
    const side = (x, v) => { const b = belt(x), r = rf(x), f = fillet(x), y = b + (r - b) * v, d = r - y, z = halfAt(x, y) - (f > 0 && d < f ? f - Math.sqrt(Math.max(0, f * f - (f - d) ** 2)) : 0); return [x + curveIn(z, x), y, z]; };
    const over = (x, v) => { const e = rimOf(x), z = e * (1 - v); return [x + curveIn(z, x), rf(x) + (.028 * smooth(gA[0], gA[1], x) * (1 - smooth(gA[3], gA[4], x)) + .012) * (1 - (1 - v) ** 2), z]; };
    const uvCab = (x, y) => [(x - gA[0]) / long, (H + .01 - y) * KY / 1024], uvOver = (x, z) => [arcAt(x) / flat, (512 + z * KZ) / 1024];
    const open = car.roofGlass === undefined ? !S.bed && !big && of(3, 6) !== 2 : !!car.roofGlass, half = car.roofGlass === 'half', black = kind !== 'truck' && !big && of(2, 7), paneEnd = S.bed ? gA[4] - .05 : kind === 'sedan' || kind === 'fastback' ? S.d * L + (gA[4] - S.d * L) * .45 : gA[3] + (gA[4] - gA[3]) * .25;
    { // Side windows
      cab.frame(KX, 0, 0, -KY, -gA[0] * KX, (H + .01) * KY); const mid = (gA[1] + S.d * L) / 2 + .015 * L, lift = .075;
      const windows = grow => { const a = [], b = []; for (const x of steps(gA[0] + .12, paneEnd, 90)) { const t = rf(x) - lift + grow, u = belt(x) + .035 - grow; if (t > u + .012) { a.push([x, t]); b.push([x, u]); } } const e = a.length - 1; if (!S.bed) { const cutAt = big ? .04 : .26; for (let i = 0; i <= e; i++) if (a[i][0] > paneEnd - cutAt) { const k = (a[i][0] - (paneEnd - cutAt)) / cutAt; a[i][1] -= (a[i][1] - b[i][1]) * (kind === 'sedan' || kind === 'fastback' ? k ** 3 * .75 : k ** 5 * .5); } } return poly([...a, ...b.reverse()]); };
      if (black) cab.fill(poly([[S.d * L - .02, 0], [S.d * L + .06, H + .1], [gA[4] + .1, H + .1], [gA[4] + .1, 0]]), BLACK);
      cab.fill(windows(.028), BLACK); if (of(2, 8) && !S.bed) cab.line(windows(.024), .012, CHROME);
      const pane = windows(0); cab.fill(pane, GLASS); cab.clip(pane, () => { cab.fill(poly([[mid, 0], [mid, H + .1], [L, H + .1], [L, 0]]), DARK); if (doorsPerSide > 1) cab.fill(poly([[mid - .045, 0], [mid - .02, H + .1], [mid + .07, H + .1], [mid + .055, 0]]), BLACK); if (!S.bed && paneEnd - S.d * L > .12) cab.fill(poly([[S.d * L - .03, 0], [S.d * L + .01, H + .1], [S.d * L + .065, H + .1], [S.d * L + .035, 0]]), BLACK); const v = gA[1] - (gA[1] - gA[0]) * .28; if (rf(v) - belt(v) > .2) cab.fill(poly([[v - .012, 0], [v - .012, H], [v + .012, H], [v + .012, 0]]), BLACK); });
    }
    { // Windshield, roof, rear glass
      cab.frame(KA, 0, 0, KZ, 0, 512); const ws = arcAt(gA[1]) + .02, trimEdge = (a, b, inset, n = 30) => { const p = [[a, -.1]]; for (const s of steps(a, b, n)) { let i = 0; while (i < 149 && arc[i + 1] < s) i++; p.push([s, rimOf(cx[i]) - inset]); } p.push([b, -.1]); return poly(p); };
      cab.fill(trimEdge(0, ws, .012), BLACK); cab.fill(trimEdge(.075, ws - .05, .04), { ...GLASS, white: .95 });
      if (open) { cab.fill(trimEdge(ws + .06, half ? ws + (arcAt(gA[3]) - ws) * .42 : arcAt(gA[3]) - .12, .1), { c: '#050708', rough: .05 }); if (!half) cab.line(poly([[ws + (arcAt(gA[3]) - ws) * .48, 0], [ws + (arcAt(gA[3]) - ws) * .48, W * .3]], 0, true), .012, GAP); } else for (const z of [W * .27]) cab.line(poly([[ws + .05, z], [arcAt(gA[3]) - .05, z]], 0, true), .014, { ...PAINT, high: .2 });
      const r0 = arcAt(gA[3]) + (S.bed ? .1 : .12), r1 = flat - (S.bed ? .14 : kind === 'sedan' || kind === 'fastback' ? .04 : .07); cab.fill(trimEdge(r0 - .025, r1 + .025, .035), BLACK); cab.fill(trimEdge(r0, r1, .07), DARK); cab.fill(box(r0 - .09, -.1, r0 - .06, .17, .004), { c: '#5e0608', high: .6, rough: .1, red: .5 });
    }

    // --- Materials
    const u = { uPaint: { value: new T.Color() }, uMetal: { value: .5 }, uHead: { value: 1 }, uTail: { value: 1 }, uArch: { value: new T.Vector4(axles[0] - L / 2, axles[1] - L / 2, R, arch) }, uSit: { value: new T.Vector4(gA[0] - L / 2 + .12, belt(gA[1]), gA[4] - L / 2, 0) } }, uRoof = { ...u, uPaint: { value: new T.Color() }, uMetal: { value: .5 } }, bm = body.maps(8), cm = cab.maps(8);
    const M = {
      paint: skinMaterial(bm, u), roof: skinMaterial(cm, uRoof, true), glass: glassMaterial(cm[2]), solid: new T.MeshPhysicalMaterial({ metalness: .5, roughness: .32, clearcoat: 1, clearcoatRoughness: .03 }),
      trim: new T.MeshStandardMaterial({ color: 0x1a1c1e, roughness: .62, side: T.DoubleSide }), gloss: new T.MeshPhysicalMaterial({ color: 0x08090a, roughness: .15, clearcoat: 1 }), line: new T.MeshBasicMaterial({ color: 0x030404, side: T.DoubleSide }), rubber: new T.MeshStandardMaterial({ color: 0x161718, roughness: .82 }),
      rim: new T.MeshStandardMaterial({ color: 0xd2d6da, metalness: 1, roughness: .2, side: T.DoubleSide }), well: new T.MeshStandardMaterial({ color: of(3, 9) ? 0x1c1e20 : 0x8b9095, metalness: .8, roughness: .35, side: T.DoubleSide }), brake: new T.MeshStandardMaterial({ color: 0x8d9398, metalness: 1, roughness: .32 }), caliper: new T.MeshStandardMaterial({ color: of(3, 9) === 1 ? 0xc0201c : 0x33373a, roughness: .4 }),
      seat: new T.MeshStandardMaterial({ color: of(3, 2) ? 0x55504a : 0x8a7a68, roughness: .7 }), dash: new T.MeshStandardMaterial({ color: 0x1d2022, roughness: .7, side: T.DoubleSide }), panel: new T.MeshBasicMaterial({ color: 0x3f7fa3 }),
      cargo: new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .26, depthWrite: false }), edge: new T.LineBasicMaterial({ color: 0xffffff }), shaft: shaftMaterial(),
      beam: new T.MeshBasicMaterial({ color: 0xfff0d4, transparent: true, map: glow(), blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), under: new T.MeshBasicMaterial({ map: blob(), color: 0x000000, transparent: true, opacity: .92, depthWrite: false }),
    };
    for (const m of [M.trim, M.gloss, M.rubber, M.rim, M.well, M.brake, M.caliper, M.seat, M.dash, M.panel]) m.color.convertSRGBToLinear(); M.rubber.envMapIntensity = .5;
    const add = (g, m, shell) => { const o = new T.Mesh(g, m); o.castShadow = m !== M.glass && m !== M.under; o.userData.shell = !!shell; root.add(o); return o; };

    // --- Body and cabin surfaces, both halves
    function sheet(us, vs, point, uv, flip) {
      const g = grid(us, vs, (a, b) => { const p = point(a, b); return [p[0] - L / 2, p[1], p[2] * flip]; }), t = []; for (const a of us) for (const b of vs) t.push(...uv(a, b)); g.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
      if (flip < 0) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const q = i[k]; i[k] = i[k + 1]; i[k + 1] = q; } } g.computeVertexNormals(); return g;
    }
    // Two sheets that share an edge share its shading, and the middle of the car has no crease.
    function blend(a, ra, rowsA, b, rb, rowsB, n) { const p = a.attributes.normal, q = b.attributes.normal, v = new T.Vector3(); for (let i = 0; i < n; i++) { const j = i * rowsA + ra, k = i * rowsB + rb; v.set(p.getX(j) + q.getX(k), p.getY(j) + q.getY(k), p.getZ(j) + q.getZ(k)).normalize(); p.setXYZ(j, v.x, v.y, v.z); q.setXYZ(k, v.x, v.y, v.z); } }
    const center = g => { const p = g.attributes.position, m = g.attributes.normal, v = new T.Vector3(); for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) < .0008) { v.set(m.getX(i), m.getY(i), 0).normalize(); m.setXYZ(i, v.x, v.y, 0); } };
    let ss = steps(0, SUM, 330); if (S.bed) ss = ss.concat(S.bed.flatMap(b => [b * L + along - .001, b * L + along + .001])).sort((a, b) => a - b);
    const ts = [...steps(0, .68, 22), ...steps(.7, .84, 9), ...steps(.86, 1, 14)], hs = [0, .02, .05, .068, .072, .1, .15, .22, .3, .36, .42, .5, .6, .7, .8, .9, 1], inCab = x => x > gA[0] + .14 && x < gA[4] - (S.bed ? .02 : .1);
    const lid = (s, v) => { const e = skinPoint(s, 1), z = inCab(e[0]) ? e[2] - .16 * v : e[2] * (1 - v), k = e[2] > .001 ? z / e[2] : 0; let y = e[1] + (.03 + .012 * smooth(.2, .8, e[0])) * (1 - k * k) * smooth(0, .35, e[0]) * (S.bed && e[0] > gA[4] ? 0 : 1) + (e[0] < gA[0] + .2 ? .011 * smooth(.66, .56, k) * smooth(.25, .8, e[0]) : 0); if (S.bed && e[0] > S.bed[0] * L && e[0] < S.bed[1] * L && v > .07) y = e[1] - .53; return [e[0], y, z]; };
    const cs = [...steps(0, .8, 10), ...steps(.83, 1, 10)], cv = steps(0, 1, 14);
    for (const f of [1, -1]) {
      const a = sheet(ss, ts, skinPoint, (s, t) => { const x = seek('s', s).x; return uvSide(s, low(x) + (top(x) - low(x)) * t); }, f), b = sheet(ss, hs, lid, (s, v) => { const p = lid(s, v); return uvTop(p[0], p[2]); }, f); blend(a, ts.length - 1, ts.length, b, 0, hs.length, ss.length); center(a); center(b); add(a, M.paint, true); add(b, M.paint, true);
      const c = sheet(cx, cs, side, (x, v) => uvCab(x, belt(x) + (rf(x) - belt(x)) * v), f), d = sheet(cx, cv, over, (x, v) => uvOver(x, rimOf(x) * (1 - v)), f); blend(c, cs.length - 1, cs.length, d, 0, cv.length, cx.length); center(d); add(c, M.roof, true); add(d, M.roof, true); for (const g of [c, d]) { const o = add(g, M.glass, true); o.renderOrder = 3; }
    }

    // --- Parts added on: mirrors, rails, spoiler, fin, wipers
    const spot = (x, y) => { const s = x + along, a = low(x), b = top(x); return skinPoint(s, clamp((y - a) / (b - a), 0, 1)); };
    for (const f of [1, -1]) {
      const x = gA[0] + (gA[1] - gA[0]) * .62, y = belt(x), z = halfAt(x, y + .05), m = big ? 1.2 : 1;
      add(at(pad(.12 * m, .135 * m, .19 * m, .55), x - L / 2 + .02, y + .13, f * (z + .17), 0, f * -.12), M.solid, true); add(at(pad(.1 * m, .05, .17 * m, .5), x - L / 2 + .02, y + .068, f * (z + .15)), M.gloss, true); add(at(pad(.06, .03, .16, .6), x - L / 2 + .02, y + .05, f * (z + .04), f * -.25), M.gloss, true); add(at(pad(.006, .1 * m, .15 * m, .5), x - L / 2 + .08, y + .13, f * (z + .17), 0, f * -.12), M.rim, true);
      if (car.rails ?? (car.type === 'SUV' && kind !== 'fastback' && !(ev && of(2, 3)))) { const pts = steps(gA[1] + .16, gA[3] - .06, 16).map((q, i) => { const p = over(q, .1); return new T.Vector3(p[0] - L / 2, p[1] + (i % 16 ? .038 : .004), f * p[2]); }); add(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', .2), 60, .013, 10), of(2, 4) ? M.rim : M.gloss, true); }
      { const p = over(gA[0] + .1, f > 0 ? .25 : .95), q = over(gA[0] + .22, f > 0 ? .86 : .35), v = p => new T.Vector3(p[0] - L / 2 - .012, p[1] + .012, p[2] * (f > 0 ? 1 : -1)), c = new T.LineCurve3(v(p), v(q)); add(new T.TubeGeometry(c, 1, .008, 6), M.gloss, true); }
    }
    if (!S.bed && kind !== 'sedan') { const g = grid(steps(-1, 1, 24), steps(0, 1, 5), (z, k) => { const e = rimOf(gA[3]) * .99, p = over(gA[3] - .06, 1 - Math.abs(z)); return [p[0] - L / 2 + k * (.2 - .05 * z * z), p[1] + .016 - k * .02 - (k > .9 ? .018 : 0), z * e]; }); add(g, black || big ? M.gloss : M.solid, true).material.side = T.DoubleSide; }
    if (!S.bed) { const p = over(gA[3] - .22, 1); add(at(pad(.15, .06, .035, .8), p[0] - L / 2, p[1] + .025, 0), M.gloss, true); }

    // --- Underneath, wheel wells, wheels
    const tub = add(new T.BoxGeometry(L * .84, .1, W * .72), M.trim); tub.position.set(0, S.sill + .03, 0);
    const wells = []; for (const a of axles) for (const f of [1, -1]) { const o = add(at(new T.CylinderGeometry(arch + .012, arch + .012, .45, 44, 1, true, Math.PI * .42, Math.PI * 1.16), a - L / 2, R, f * (W / 2 - .255), Math.PI / 2, 0, 0), M.line, true); wells.push(o); const back = add(at(new T.CircleGeometry(arch + .012, 32, 0, Math.PI), a - L / 2, R, f * (W / 2 - .47), 0, f < 0 ? Math.PI : 0), M.line, true); wells.push(back); }
    const parts = wheel(R, kind === 'truck' || kind === 'boxy' ? [2, 0][of(2, 10)] : ev ? 3 : of(2, 10), car.wheelIn), spinners = [], wheels = [];
    for (const a of axles) for (const s of [1, -1]) {
      const g = new T.Group(), spin = new T.Group(); g.position.set(a - L / 2, R, s * (W / 2 - .155)); g.rotation.x = s * Math.PI / 2; g.add(spin); const put = (geo, m, to = spin) => { const o = new T.Mesh(geo, m); o.castShadow = true; to.add(o); return o; };
      put(parts.tyre, M.rubber); put(parts.face, M.rim); put(parts.side, M.well); put(parts.rotor, M.brake); put(parts.caliper, M.caliper, g).rotation.y = s > 0 ? .4 : -.4; spin.rotation.y = of(7, 4) * .2; spinners.push([spin, s]); root.add(g); wheels.push(g);
    }
    const shadow = add(new T.PlaneGeometry(L * 1.36, W * 2), M.under); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .0045; shadow.renderOrder = -1;

    // --- Inside: dash, wheel, seats, and a box holding the listed cargo volume.
    const cabinIn = new T.Group(), inside = new T.Group(); root.add(cabinIn, inside);
    const floor = S.sill + .1, seatW = W * .25, cabStart = gA[1] - L / 2, rows = rowsOf(car.seats), pitch = rows.length > 2 ? .84 : kind === 'truck' ? .98 : .86, soft = [], dark = [], wIn = (halfBelt(gA[2]) - .06) * 2, yB = belt(gA[1]);
    let back = 0;
    rows.forEach((n, i) => {
      const x = cabStart + .3 + i * pitch, y = floor + (car.type === 'Sedan' ? .2 : .3);
      for (let k = 0; k < n; k++) { const z = n === 2 ? (k ? 1 : -1) * W * .2 : (k - 1) * seatW * 1.02, w = n === 2 ? seatW : seatW * .97; soft.push(at(pad(.52, .16, w, .45), x, y, z, 0, 0, .08), at(pad(.15, .6, w * .92, .5), x + .27, y + .32, z, 0, 0, -.2), at(pad(.1, .17, w * .5, .55), x + .36, y + .69, z, 0, 0, -.2)); }
      back = x + .42;
    });
    const dx = gA[0] - L / 2 + (gA[1] - gA[0]) * .62, light = [], cards = [], cloth = [], front = dx + .3, top0 = yB - .015, zw = W * .2;
    // Dashboard: one outline swept across the car, bulging a little in front of the driver.
    const dashLine = curve([[0, 0], [.18, .012], [.42, .012], [.5, -.005], [.56, -.05], [.62, -.1], [.78, -.17], [1, -.36]]), dashX = curve([[0, -.55], [.18, -.3], [.42, -.04], [.5, .0], [.56, .012], [.62, 0], [.78, -.05], [1, -.16]]);
    dark.push(grid(steps(-1, 1, 40), steps(0, 1, 44), (z, k) => [front + dashX(k) + .03 * Math.exp(-(((z * wIn / 2 - zw) / .2) ** 2)) * (k > .3 ? 1 : 0) - .05 * z ** 4, top0 + dashLine(k) + .035 * Math.exp(-(((z * wIn / 2 - zw) / .19) ** 2)) * smooth(.2, .45, k) * (1 - smooth(.5, .56, k)), z * wIn / 2]));
    light.push(at(pad(.012, .012, wIn * .94, .4), front + .012, top0 - .078, 0)); // A thin bright line under the top pad
    const vent = (z, w) => { dark.push(at(pad(.02, .07, w, .35), front + .008, top0 - .125, z)); for (let i = 0; i < 4; i++) light.push(at(new T.BoxGeometry(.012, .003, w * .86), front + .018, top0 - .1 - i * .016, z)); }; vent(wIn / 2 - .11, .13); vent(-wIn / 2 + .11, .13); vent(0, .3);
    // Steering wheel, tilted towards the driver
    const helm = [at(new T.TorusGeometry(.182, .0165, 14, 56), 0, 0, 0), at(pad(.13, .1, .05, .6), 0, -.005, .01), at(pad(.19, .034, .022, .5), -.09, 0, 0), at(pad(.19, .034, .022, .5), .09, 0, 0), at(pad(.05, .16, .022, .5), 0, -.09, 0)], wheelIn = join(helm); at(wheelIn, 0, 0, 0, -.38, 0, 0); at(wheelIn, front + .27, top0 - .085, zw, 0, Math.PI / 2, 0); dark.push(wheelIn, at(new T.CylinderGeometry(.03, .045, .28, 14), front + .12, top0 - .14, zw, 0, 0, 1.25));
    // Console between the seats: tray, shifter, cup holders, armrest
    const cons = front + .1, cy0 = floor + .3; dark.push(at(pad(.95, .3, .25, .3), cons + .5, cy0 - .13, 0), at(pad(.34, .07, .22, .4), cons + .83, cy0 + .06, 0), at(pad(.035, .11, .045, .5), cons + .32, cy0 + .07, .03)); light.push(at(new T.TorusGeometry(.042, .004, 8, 32), cons + .53, cy0 + .022, .055, Math.PI / 2), at(new T.TorusGeometry(.042, .004, 8, 32), cons + .53, cy0 + .022, -.055, Math.PI / 2), at(pad(.03, .012, .03, .5), cons + .32, cy0 + .13, .03)); cloth.push(at(new T.CylinderGeometry(.04, .036, .012, 24), cons + .53, cy0 + .018, .055), at(new T.CylinderGeometry(.04, .036, .012, 24), cons + .53, cy0 + .018, -.055));
    const mid = (gA[1] + S.d * L) / 2 + .015 * L;
    for (const f of [1, -1]) for (const [a, b] of doorsPerSide > 1 ? [[gA[0] + .3, mid], [mid, S.d * L]] : [[gA[0] + .3, S.d * L]]) { // Door panels with an armrest and a handle
      const x = (a + b) / 2 - L / 2, w = b - a - .02, h = yB - floor + .02; cards.push(grid(steps(-1, 1, 12), steps(0, 1, 14), (u, v) => [x + u * w / 2, floor - .02 + v * h, f * (wIn / 2 + .03 - .05 * smooth(.45, .6, v) * (1 - smooth(.62, .8, v)) - .02 * (1 - smooth(0, .4, v)) + .035 * smooth(.9, 1, v))])); cards.push(at(pad(w * .5, .05, .09, .4), x + w * .06, floor + h * .6, f * (wIn / 2 - .045))); light.push(at(pad(.11, .018, .012, .5), x - w * .26, floor + h * .8, f * (wIn / 2 + .012)), at(pad(w * .86, .006, .006, .5), x, floor + h * .7, f * (wIn / 2 + .002))); }
    cloth.push(at(new T.BoxGeometry((S.bed ? gA[4] : L * .93) - gA[0] - .1, .03, wIn + .04), (gA[0] + .1 + (S.bed ? gA[4] : L * .93)) / 2 - L / 2, floor - .02, 0)); dark.push(at(pad(.02, .055, .24, .5), gA[1] - L / 2 - .1, roofY(S.g[1] * .97 + S.g[0] * .03) * H - .13, 0));
    // Screens: the middle one at its listed size when we have it
    const inch = car.screenIn || 10, sw = inch * IN * .9, sh = sw * .5, face = Object.assign(document.createElement('canvas'), { width: 1024, height: 896 }), fx = face.getContext('2d');
    { const g = fx.createLinearGradient(0, 0, 1024, 512); g.addColorStop(0, '#0d2430'); g.addColorStop(1, '#07130f'); fx.fillStyle = g; fx.fillRect(0, 0, 1024, 512); fx.lineCap = 'round'; for (const [w, c] of [[30, '#1d3d47'], [14, '#2b5863']]) { fx.strokeStyle = c; fx.lineWidth = w; for (const p of [[360, 0, 470, 300, 420, 512], [360, 190, 700, 160, 1024, 260], [520, 512, 640, 260, 900, 0], [360, 400, 760, 420, 1024, 380]]) { fx.beginPath(); fx.moveTo(p[0], p[1]); fx.quadraticCurveTo(p[2], p[3], p[4], p[5]); fx.stroke(); } } fx.strokeStyle = '#3fd0a0'; fx.lineWidth = 16; fx.beginPath(); fx.moveTo(520, 512); fx.quadraticCurveTo(640, 260, 900, 0); fx.stroke(); fx.fillStyle = '#fff'; fx.beginPath(); fx.arc(634, 290, 20, 0, 7); fx.fill(); fx.fillStyle = '#0a1519e8'; fx.fillRect(0, 0, 330, 512); fx.fillStyle = '#fff'; fx.font = '800 92px Overpass, Arial, sans-serif'; fx.fillText('9:41', 36, 118); fx.font = '600 34px Overpass, Arial, sans-serif'; fx.fillStyle = '#b4bcb9'; fx.fillText(car.screenIn ? inch + ' in screen' : 'Screen', 36, 180); ['Maps', 'Phone', 'Music'].forEach((t, i) => { fx.fillStyle = i ? '#1a2a2f' : '#0b7f5e'; fx.beginPath(); fx.roundRect(30, 230 + i * 86, 270, 70, 20); fx.fill(); fx.fillStyle = '#fff'; fx.fillText(t, 58, 277 + i * 86); }); }
    { fx.save(); fx.beginPath(); fx.rect(0, 512, 1024, 384); fx.clip(); fx.fillStyle = '#07100f'; fx.fillRect(0, 512, 1024, 384); fx.restore(); for (const [x, big, small, k] of [[250, '0', 'mph', 0], [774, 'P', 'Parked', 1]]) { fx.lineWidth = 16; fx.strokeStyle = '#22333a'; fx.beginPath(); fx.arc(x, 712, 138, 2.4, 7.02); fx.stroke(); if (k) { fx.strokeStyle = '#3fd0a0'; fx.beginPath(); fx.arc(x, 712, 138, 2.4, 5.6); fx.stroke(); } fx.textAlign = 'center'; fx.fillStyle = '#fff'; fx.font = '800 124px Overpass, Arial, sans-serif'; fx.fillText(big, x, 748); fx.fillStyle = '#b4bcb9'; fx.font = '600 36px Overpass, Arial, sans-serif'; fx.fillText(small, x, 800); } }
    const faceTex = new T.CanvasTexture(face); faceTex.encoding = T.sRGBEncoding; faceTex.anisotropy = 8; M.panel.map = faceTex; M.panel.color.set(0xffffff);
    const slab = (w, h, x, y, z, turn) => { dark.push(at(pad(.018, h + .022, w + .022, .22), x - .012, y, z, 0, turn, .12)); return at(new T.PlaneGeometry(w, h), x, y, z, 0, 0, 0); }, lay = (w, h, x, y, z, turn) => { slab(w, h, x, y, z, turn); const g = new T.PlaneGeometry(w, h); g.rotateY(Math.PI / 2); g.rotateZ(.12); g.rotateY(turn); g.translate(x, y, z); return g; };
    const main = lay(sw, sh, front + .035, top0 + sh * .42, -.02, -.1), dial = lay(.27, .1, front + .05, top0 + .055, zw, 0); for (const [g, y0, h] of [[main, 384 / 896, 512 / 896], [dial, 0, 384 / 896]]) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, y0 + uv.getY(i) * h); }
    // Seats get side cushions
    rows.forEach((n, i) => { if (n !== 2) return; const x = cabStart + .3 + i * pitch, y = floor + (car.type === 'Sedan' ? .2 : .3); for (const z of [zw, -zw]) for (const e of [1, -1]) soft.push(at(pad(.4, .1, .07, .6), x - .02, y + .07, z + e * seatW * .43, 0, 0, .08), at(pad(.12, .42, .07, .6), x + .2, y + .32, z + e * seatW * .41, 0, 0, -.2)); });
    M.cloth = new T.MeshLambertMaterial({ color: 0x0c0d0e, side: T.DoubleSide }); M.bright = new T.MeshStandardMaterial({ color: 0xb9c0c2, metalness: .9, roughness: .3 }); M.card = M.dash.clone();
    const doorsIn = new T.Mesh(join(cards), M.card); for (const [g, m] of [[join(soft), M.seat], [join(dark), M.dash], [join(cloth), M.cloth], [join(light), M.bright], [main, M.panel], [dial, M.panel]]) cabinIn.add(new T.Mesh(g, m)); cabinIn.add(doorsIn);
    const eyeAt = i => { const x = cabStart + .3 + i * pitch, y = floor + (car.type === 'Sedan' ? .2 : .3); return [x + (i ? .16 : .2), Math.min(y + .7, roofY(clamp((x + .1 + L / 2) / L, 0, 1)) * H - .17), i ? -zw * .9 : zw]; }, eyes = { front: eyeAt(0), rear: rows.length > 1 && doorsPerSide > 1 ? eyeAt(1) : null };
    const vol = (car.cargo || 0) * .0283168; let cwd = W * .6, ch, cl, cy, cxp;
    if (S.bed) { cwd = W * .8; ch = .52; cl = vol / cwd / ch; cy = top(S.bed[0] * L) - .27; cxp = S.bed[0] * L - L / 2 + .04 + cl / 2; }
    else if (car.type === 'Sedan') { ch = .42; cl = vol / cwd / ch; cy = floor + .4; cxp = L / 2 - .2 - cl / 2; }
    else { ch = .82; cl = vol / cwd / ch; cy = floor + .12 + ch / 2; cxp = Math.min(back + .05 + cl / 2, L / 2 - .1 - cl / 2); }
    if (vol) { const crate = new T.Mesh(new T.BoxGeometry(cl, ch, cwd), M.cargo); crate.position.set(cxp, cy, 0); crate.add(new T.LineSegments(new T.EdgesGeometry(crate.geometry), M.edge)); inside.add(crate); inside.userData.crate = crate; }

    // Seen through the body: where the power comes from, simplified. A hybrid battery is drawn only where the car's own file says it sits.
    const works = new T.Group(); works.visible = false; root.add(works);
    { const part = (g, color, k = .55) => { const m = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .4, metalness: .3 }); m.color.convertSRGBToLinear(); m.emissive.convertSRGBToLinear(); M['works' + Object.keys(M).length] = m; works.add(new T.Mesh(g, m)); }, a0 = axles[0] - L / 2, a1 = axles[1] - L / 2, awd = !/front|rear/i.test(car.drive || 'front'), rearOnly = /rear/i.test(car.drive || ''), y = R + .02, bat = car.layout?.battery;
      const motor = x => join([at(new T.CylinderGeometry(.15, .15, .34, 28), x, y, 0, Math.PI / 2), at(new T.CylinderGeometry(.022, .022, W * .72, 12), x, y, 0, Math.PI / 2)]);
      if (ev) { part(at(pad(wb * .74, .13, W * .74, .2), (a0 + a1) / 2, S.sill + .02, 0), 0x3fd0a0, .5); if (rearOnly || awd) part(motor(a1), 0xffffff, .25); if (!rearOnly) part(motor(a0), 0xffffff, .25); }
      else {
        const block = [at(pad(.5, .34, .62, .3), a0 - .02, y + .22, -.1), at(pad(.4, .16, .5, .3), a0 - .02, y + .46, -.1), at(pad(.4, .34, .38, .4), a0 + .02, y + .08, .36)]; for (let i = 0; i < 4; i++) block.push(at(new T.CylinderGeometry(.035, .035, .1, 12), a0 - .02, y + .57, -.28 + i * .12)); if (!rearOnly) block.push(at(new T.CylinderGeometry(.022, .022, W * .72, 12), a0, y, 0, Math.PI / 2)); part(join(block), 0xff5a36, .35);
        if (S.bed || rearOnly || (awd && !/hybrid/i.test(car.fuel))) part(join([at(new T.CylinderGeometry(.035, .035, wb * .86, 12), (a0 + a1) / 2, y - .03, 0, 0, 0, Math.PI / 2), at(pad(.26, .24, .3, .7), a1, y, 0), at(new T.CylinderGeometry(.022, .022, W * .72, 12), a1, y, 0, Math.PI / 2)]), 0x9aa5a1, .2);
        if (awd && /hybrid/i.test(car.fuel) && car.layout?.rearMotor) part(motor(a1), 0xffffff, .3);
        if (bat) part(at(pad(bat === 'floor' ? wb * .6 : .42, .16, W * .56, .25), bat === 'floor' ? (a0 + a1) / 2 : bat === 'cargo' ? a1 + .3 : a1 - .72, S.sill + .13, 0), 0x3fd0a0, .55); } }

    // Where the driver aids look, drawn flat on the floor.
    const aids = new T.Group(); aids.visible = false; root.add(aids);
    const fan = (key, x, z, r, from, to, color) => { const m = new T.MeshBasicMaterial({ color, transparent: true, opacity: .46, depthWrite: false, side: T.DoubleSide }); M['aid' + key + z] = m; const g = new T.RingGeometry(.35, r, 40, 1, from, to - from), o = new T.Mesh(g.rotateX(-Math.PI / 2), m); o.position.set(x, .02, z); o.userData.key = key; aids.add(o); };
    fan('front', -L / 2 + .2, 0, 5.2, Math.PI - .34, Math.PI + .34, 0x2f7df6); for (const f of [1, -1]) fan('blind', L / 2 - .5, f * W * .46, 3.4, f > 0 ? -1.25 : .55, f > 0 ? -.55 : 1.25, 0x2f7df6); fan('rear', L / 2 - .2, 0, 2.6, -.5, .5, 0x2f7df6);

    if (car.clearance) { const h = car.clearance * IN, m = new T.MeshBasicMaterial({ color: 0x2f7df6, transparent: true, opacity: .34, depthWrite: false }); M.aidgap = m; const o = new T.Mesh(new T.BoxGeometry(wb - R * 2.3, h, W * .86), m); o.position.set((axles[0] + axles[1]) / 2 - L / 2, h / 2, 0); o.userData.key = 'gap'; aids.add(o); }

    // Points people can tap: place, and the way that place faces.
    const lampAt = skinPoint(W * .43, .88), gate = L / 2 - .12, points = {
      power: [[(nose * .92) - L / 2, top(nose * .92) + .05, 0], [-.35, .9, 0]], wheels: [[axles[0] - L / 2, R, W / 2 - .02], [0, 0, 1]], lights: [[lampAt[0] - L / 2, lampAt[1], lampAt[2]], [-.8, .1, .45]],
      'front-seats': [[cabStart + .42, belt(gA[1]) + .2, halfBelt(gA[1]) + .02], [0, .1, 1]], screen: [[dx - .02, belt(gA[0]) + .16, -W * .14], [-.7, .6, 0]], cargo: S.bed ? [[(S.bed[0] + S.bed[1]) / 2 * L - L / 2, top(L * .8) - .1, 0], [.3, .9, 0]] : [[gate - .1, belt(gA[4]) + (kind === 'sedan' ? .1 : .16), W * .12], [.9, .3, 0]],
      safety: [[gA[1] - L / 2 - .08, roofY(S.g[1]) * H + .02, 0], [-.4, .8, 0]], size: [[.12, S.sill + .3, W / 2], [0, 0, 1]], outside: [[gA[3] - L / 2 - .1, H + .02, 0], [.2, .9, 0]], underneath: [[axles[1] - L / 2 - R - .4, S.sill, W / 2 - .03], [0, -.2, 1]],
    }; if (rows.length > 1) points['rear-seats'] = [[cabStart + .3 + pitch + .1, belt(gA[2]) + .2, halfBelt(gA[2]) + .02], [0, .1, 1]];

    // Headlight pools for the night view.
    const beam = new T.Group(); beam.position.set(-L / 2, .012, 0); root.add(beam);
    for (const z of [1, -1]) { const o = new T.Mesh(new T.PlaneGeometry(4.6, 1.7), M.beam); o.rotation.x = -Math.PI / 2; o.position.set(-1.9, 0, z * W * .3); beam.add(o); const c = new T.Mesh(new T.ConeGeometry(.75, 4.2, 32, 1, true), M.shaft); c.rotation.z = -Math.PI / 2; c.position.set(-2.0, hF * .84, z * W * .38); beam.add(c); }

    const shell = []; root.traverse(o => { if (o.userData.shell) shell.push(o); });
    const solid = [M.paint, M.roof, M.solid, M.gloss, M.trim, M.line];
    const now = { open: 0, ghost: 0, lamps: 0, aid: '' };
    if (car.rimHex) { M.rim.color.set(car.rimHex).convertSRGBToLinear(); M.rim.metalness = .85; M.rim.roughness = .3; }
    const coat = (c, extra = {}) => { u.uPaint.value.set(c).convertSRGBToLinear(); const { r, g, b } = u.uPaint.value, l = Math.max(r, g, b), grey = l - Math.min(r, g, b) < .08; u.uMetal.value = grey ? (l > .6 ? .08 : l < .03 ? .3 : .75) : .45; M.solid.color.copy(u.uPaint.value); M.solid.metalness = u.uMetal.value; uRoof.uPaint.value.copy(u.uPaint.value); uRoof.uMetal.value = u.uMetal.value; if (extra.roof) { uRoof.uPaint.value.set(extra.roof).convertSRGBToLinear(); uRoof.uMetal.value = .3; } if (extra.seat) M.seat.color.set(extra.seat).convertSRGBToLinear(); }; coat(paint);
    return {
      root, L, W, H, lift: .95, points, eyes, paint: coat,
      // For a car seen through (js/trunk.js): its wheels, its shadow, the arches, and where the roof, the rails and the back of the cab are.
      frame: { wheels, shadow, shell, arch: u.uArch.value, bed: S.bed && [S.bed[0] * L - L / 2, S.bed[1] * L - L / 2], cab: gA.map(x => x - L / 2), roof: x => roofY(clamp((x + L / 2) / L, 0, 1)) * H, top: x => top(clamp(x + L / 2, 0, L)), sill: S.sill, wide: x => halfBelt(clamp(x + L / 2, gA[0], gA[4])), fit: { root: cabinIn, floor, wide: wIn, dash: front, top: top0, side: zw, door: [(gA[0] + .3 + mid) / 2 - L / 2, (mid - gA[0] - .3) / 2] } },
      roll: d => { for (const [g, s] of spinners) g.rotation.y += s * d / R; },
      // Each value runs from 0 to 1: body lifted off, see-through, headlights.
      sit(on) { u.uSit.value.w = on ? 1 : 0; },
      look(next) {
        Object.assign(now, next); const { open, ghost, lamps } = now, k = Math.max(open * .86, ghost * .72);
        shell.forEach(o => { o.position.y = (o.userData.y ??= o.position.y) + open * .95; if (o.material !== M.glass) o.castShadow = k < .4; });
        for (const m of solid) { m.opacity = 1 - k; const t = k > .01; if (m.transparent !== t) { m.transparent = t; m.depthWrite = !t; m.needsUpdate = true; } } M.glass.opacity = 1 - k; M.glass.visible = ghost < .5; tub.visible = ghost < .5;
        works.visible = ghost > .05 && !!now.works; aids.visible = !!now.aid; for (const a of aids.children) a.visible = now.aid.includes(a.userData.key);
        inside.visible = open > .02; if (inside.userData.crate) inside.userData.crate.visible = open > .75; cabinIn.visible = ghost < .5; doorsIn.visible = open < .05; wells.forEach(w => { w.visible = open < .02 && ghost < .3; });
        beam.visible = lamps > .01; M.beam.opacity = lamps * .5; M.shaft.uniforms.power.value = lamps * .5; u.uHead.value = 1.1 + lamps * 7; u.uTail.value = .9 + lamps * 3.5;
      },
      dispose() { root.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); Object.values(M).forEach(m => m.dispose()); [...bm, ...cm, faceTex].forEach(t => t.dispose()); },
    };
  }

  return { build };
})();
