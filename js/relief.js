// Photos with depth. A photo comes with a second, gray picture that says how near each point is (white is nearest).
// The photo is laid over a fine net bent to that depth, so the camera can really turn and move a little inside it.
const Relief = (() => {
  const T = window.THREE, COLS = 460;
  const VERT = `uniform sampler2D depth; uniform vec4 box; uniform vec2 turn, range, screen; uniform float dolly; varying vec2 v;
    void main() {
      v = uv; float d = texture2D(depth, uv).r, z = 1. / mix(1. / range.y, 1. / range.x, d);
      vec3 p = vec3((uv - .5) * box.zw * z / screen.y, 1. - z); // where the point stands, with the lens one step away from the middle distance
      float a = cos(turn.x), b = sin(turn.x); p = vec3(a * p.x + b * p.z, p.y, a * p.z - b * p.x); a = cos(turn.y); b = sin(turn.y); p = vec3(p.x, a * p.y - b * p.z, a * p.z + b * p.y);
      float w = 1. - p.z - dolly; vec2 c = vec2(box.x, screen.y - box.y) / screen.y, s = p.xy; gl_Position = vec4(((c * w + s) * vec2(screen.y / screen.x, 1.) * 2. - w), w * .5 - .04, w);
    }`;
  const FRAG = `uniform sampler2D photo; uniform float alpha, shade; uniform vec2 screen; uniform float ratio; varying vec2 v;
    void main() {
      vec4 c = texture2D(photo, v); if (c.a < .03) discard; float y = gl_FragCoord.y / (screen.y * ratio), g = max(smoothstep(.76, 1., y) * .72, smoothstep(.5, 0., y) * .9);
      gl_FragColor = vec4(c.rgb * mix(.94, .86 * (1. - g), shade), c.a * alpha);
    }`;
  // onLoad is called whenever a photo becomes ready to draw.
  function open(canvas, onLoad) {
    const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); gl.autoClear = false; gl.outputEncoding = T.LinearEncoding;
    const scene = new T.Scene(), cam = new T.Camera(), ready = new Map(), wait = new Set(); let W = 0, H = 0;
    const picture = src => new Promise((ok, no) => new T.TextureLoader().load(src, t => { t.minFilter = T.LinearFilter; t.generateMipmaps = false; ok(t); }, undefined, no));
    async function load(p) {
      if (ready.has(p.src) || wait.has(p.src)) return; wait.add(p.src);
      try {
        const [photo, depth] = await Promise.all([picture(p.src), picture(p.depth)]), size = photo.image, m = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: T.DoubleSide, uniforms: { photo: { value: photo }, depth: { value: depth }, box: { value: new T.Vector4() }, turn: { value: new T.Vector2() }, range: { value: new T.Vector2(...(p.range || (p.cut ? [.84, 1.2] : [.62, 1.9]))) }, screen: { value: new T.Vector2() }, dolly: { value: 0 }, alpha: { value: 1 }, shade: { value: p.shade ?? (p.cut ? 0 : 1) }, ratio: { value: 1 } } });
        const net = new T.Mesh(new T.PlaneGeometry(1, 1, COLS, Math.round(COLS * size.height / size.width)), m); net.frustumCulled = false; net.visible = false; scene.add(net); ready.set(p.src, { net, m, w: size.width, h: size.height, drop() { scene.remove(net); net.geometry.dispose(); m.dispose(); photo.dispose(); depth.dispose(); } }); onLoad();
      } catch { console.warn('Could not load the depth picture for ' + p.src); } finally { wait.delete(p.src); }
    }
    return {
      load, has: p => ready.has(p.src), size: p => ready.get(p.src),
      // Frees every photo that is not in the list.
      keep(list) { for (const [k, r] of ready) if (!list.includes(k)) { r.drop(); ready.delete(k); } },
      // Draws { p, box: [middle x, middle y, width, height] in pixels, turn: [side, up], dolly, alpha } from back to front.
      draw(list) {
        const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; const dpr = Math.min(devicePixelRatio || 1, 2); if (w !== W || h !== H || gl.getPixelRatio() !== dpr) { W = w; H = h; gl.setPixelRatio(dpr); gl.setSize(w, h, false); } gl.clear();
        for (const o of list) { const r = ready.get(o.p.src); if (!r || o.alpha <= .004) continue; const u = r.m.uniforms; u.box.value.set(...o.box); u.turn.value.set(...o.turn); u.dolly.value = o.dolly; u.alpha.value = o.alpha; u.screen.value.set(W, H); u.ratio.value = dpr; r.net.visible = true; gl.clearDepth(); gl.render(scene, cam); r.net.visible = false; }
      },
      close() { for (const r of ready.values()) r.drop(); ready.clear(); gl.dispose(); },
    };
  }
  return { open };
})();
