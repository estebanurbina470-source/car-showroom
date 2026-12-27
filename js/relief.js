// Photos with depth. A photo comes with a second, gray picture that says how near each point is (white is nearest).
// The photo is laid over a fine net bent to that depth, so the camera can really turn and move a little inside it.
const Relief = (() => {
  const T = window.THREE, COLS = 460;
  // A photo with `cam` (where its camera stood) gets a real place in the hall: every point goes back out along the line it was seen on, to its true distance.
  const PLACE = `uniform vec4 lens; uniform vec2 size, reach; uniform vec3 eye, ahead, right, above; uniform float spin;
    vec3 stand(vec2 u, float d) { float z = 1. / mix(1. / reach.y, 1. / reach.x, d); vec3 p = eye + z * (ahead + right * (u.x * size.x - lens.y) / lens.x + above * (lens.z - (1. - u.y) * size.y) / lens.x); float a = cos(spin), b = sin(spin); return vec3(a * p.x + b * p.z, p.y, a * p.z - b * p.x); }`;
  const VERT = `uniform sampler2D depth; uniform vec4 box; uniform vec2 turn, range, screen; uniform float dolly; uniform mat4 view; varying vec2 v; ${PLACE}
    void main() {
      v = uv; if (lens.x > 0.) { gl_Position = view * vec4(stand(uv, texture2D(depth, uv).r), 1.); return; }
      float d = texture2D(depth, uv).r, z = 1. / mix(1. / range.y, 1. / range.x, d);
      vec3 p = vec3((uv - .5) * box.zw * z / screen.y, 1. - z); // where the point stands, with the lens one step away from the middle distance
      float a = cos(turn.x), b = sin(turn.x); p = vec3(a * p.x + b * p.z, p.y, a * p.z - b * p.x); a = cos(turn.y); b = sin(turn.y); p = vec3(p.x, a * p.y - b * p.z, a * p.z + b * p.y);
      float w = 1. - p.z - dolly; vec2 c = vec2(box.x, screen.y - box.y) / screen.y, s = p.xy; gl_Position = vec4(((c * w + s) * vec2(screen.y / screen.x, 1.) * 2. - w), w * .5 - .04, w);
    }`;
  const FRAG = `uniform sampler2D photo; uniform float alpha, shade, level, soft; uniform vec2 screen; uniform float ratio; varying vec2 v;
    void main() {
      vec4 c = texture2D(photo, v); if (c.a < .03) discard; float y = gl_FragCoord.y / (screen.y * ratio), g = max(smoothstep(.76, 1., y) * .72, smoothstep(.5, 0., y) * .9);
      gl_FragColor = vec4(c.rgb * mix(1., .86 * (1. - g), shade) * level, c.a * alpha * (soft > 0. ? smoothstep(0., soft, v.y) : 1.));
    }`;
  // The same car seen in the polished floor. It is drawn inside the hall, so its color goes back to real light levels first.
  const UNDER = `uniform sampler2D depth; varying vec2 v; varying float up; ${PLACE} void main() { v = uv; vec3 p = stand(uv, texture2D(depth, uv).r); up = p.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const LIGHT = `uniform sampler2D photo; uniform float alpha, level; varying vec2 v; varying float up; void main() { vec4 c = texture2D(photo, v); if (c.a < .5 || up < -.05) discard; gl_FragColor = vec4(pow(c.rgb, vec3(2.2)) * .8 * level, alpha); }`;
  // Turns `cam` from data/media.json into the camera's spot and directions. The car stands at 0, nose toward -x.
  function spot(c) {
    const T = window.THREE, back = new T.Vector3(-Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)), ahead = back.clone().negate(), right = new T.Vector3(-ahead.z, 0, ahead.x).normalize();
    return { eye: new T.Vector3(0, .7, 0).addScaledVector(back, c.away), ahead, right, above: new T.Vector3().crossVectors(right, ahead) };
  }
  // onLoad is called whenever a photo becomes ready to draw.
  function open(canvas, onLoad) {
    const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); gl.autoClear = false; gl.outputEncoding = T.LinearEncoding;
    const scene = new T.Scene(), cam = new T.Camera(), ready = new Map(), wait = new Set(); let W = 0, H = 0;
    const picture = src => new Promise((ok, no) => new T.TextureLoader().load(src, t => { t.minFilter = T.LinearFilter; t.generateMipmaps = false; ok(t); }, undefined, no));
    async function load(p) {
      if (ready.has(p.src) || wait.has(p.src)) return; wait.add(p.src);
      try {
        const [photo, depth] = await Promise.all([picture(p.src), picture(p.depth)]), size = photo.image, c = p.cam, at = c && spot(c), zero = () => new T.Vector3(), room = { lens: { value: new T.Vector4() }, size: { value: new T.Vector2(c?.w, c?.h) }, reach: { value: new T.Vector2(c?.near || 1, c?.far || 2) }, eye: { value: at?.eye || zero() }, ahead: { value: at?.ahead || zero() }, right: { value: at?.right || zero() }, above: { value: at?.above || zero() }, spin: { value: 0 } }, m = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: T.DoubleSide, uniforms: { photo: { value: photo }, depth: { value: depth }, box: { value: new T.Vector4() }, turn: { value: new T.Vector2() }, range: { value: new T.Vector2(...(p.range || (p.cut ? [.84, 1.2] : [.62, 1.9]))) }, screen: { value: new T.Vector2() }, dolly: { value: 0 }, alpha: { value: 1 }, shade: { value: p.shade ?? (p.cut ? 0 : 1) }, soft: { value: 0 }, ratio: { value: 1 }, level: { value: 1 }, view: { value: new T.Matrix4() }, ...room } });
        const net = new T.Mesh(new T.PlaneGeometry(1, 1, COLS, Math.round(COLS * size.height / size.width)), m); net.frustumCulled = false; net.visible = false; scene.add(net);
        const twin = c && new T.Mesh(new T.PlaneGeometry(1, 1, COLS / 2, Math.round(COLS / 2 * size.height / size.width)), new T.ShaderMaterial({ vertexShader: UNDER, fragmentShader: LIGHT, transparent: true, side: T.DoubleSide, uniforms: { ...room, lens: { value: new T.Vector4(c.f, c.cx, c.cy) }, photo: { value: photo }, depth: { value: depth }, alpha: { value: 1 }, level: { value: 1 } } })); if (twin) twin.frustumCulled = false;
        ready.set(p.src, { net, m, twin, w: size.width, h: size.height, drop() { scene.remove(net); net.geometry.dispose(); m.dispose(); twin?.removeFromParent(); twin?.geometry.dispose(); twin?.material.dispose(); photo.dispose(); depth.dispose(); } }); onLoad();
      } catch { console.warn('Could not load the depth picture for ' + p.src); } finally { wait.delete(p.src); }
    }
    return {
      load, has: p => ready.has(p.src), size: p => ready.get(p.src),
      // Frees every photo that is not in the list.
      keep(list) { for (const [k, r] of ready) if (!list.includes(k)) { r.drop(); ready.delete(k); } },
      // Draws { p, view, spin, level, alpha } for a photo standing in the hall, or { p, box: [middle x, middle y, width, height] in pixels, turn: [side, up], dolly, alpha, soft (how much of its lower edge fades out) } from back to front.
      draw(list) {
        const any = list.some(o => ready.has(o.p.src) && o.alpha > .004); canvas.style.visibility = any ? '' : 'hidden'; if (!any) return; // With nothing to show it gets out of the way
        const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; const dpr = Math.min(devicePixelRatio || 1, 2); if (w !== W || h !== H || gl.getPixelRatio() !== dpr) { W = w; H = h; gl.setPixelRatio(dpr); gl.setSize(w, h, false); } gl.clear();
        for (const o of list) { const r = ready.get(o.p.src); if (!r || o.alpha <= .004) continue; const u = r.m.uniforms; if (o.view) { const c = o.p.cam; u.lens.value.set(c.f, c.cx, c.cy, 0); u.view.value.copy(o.view); u.spin.value = o.spin; } else { u.lens.value.x = 0; u.box.value.set(...o.box); u.turn.value.set(...o.turn); u.dolly.value = o.dolly; } u.level.value = o.level ?? 1; u.alpha.value = o.alpha; u.soft.value = o.soft || 0; u.screen.value.set(W, H); u.ratio.value = dpr; r.net.visible = true; gl.clearDepth(); gl.render(scene, cam); r.net.visible = false; }
      },
      close() { for (const r of ready.values()) r.drop(); ready.clear(); gl.dispose(); },
    };
  }
  return { open, spot };
})();
