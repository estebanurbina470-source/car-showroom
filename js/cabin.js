// Look around inside the car. Each place is one wide photo, hung in front of you at the angle the lens saw, so the picture straightens as you turn towards it, the way a room does.
// The places stand in a circle with a dark post between them: keep turning and you go from the dashboard to the seats, the trunk and back round to the front.
// Nothing is made up: past a photo's edge there is only the dark. Needs WebGL 2; without it the page shows the same photos to swipe.
const Cabin = (() => {
  const { PI, tan, atan, sin, cos, abs, min, max, hypot, exp, sign } = Math, RAD = PI / 180, POST = 5 * RAD, clamp = (v, a, b) => min(b, max(a, v)), ease = t => t * t * t * (10 - 15 * t + 6 * t * t);
  const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
  // For every point of the screen: the direction you look in, then the spot in each of the two photos that this direction meets.
  const FRAG = `#version 300 es
precision highp float;
uniform vec2 size; uniform float far, blur; uniform mat3 turn[2]; uniform vec4 edge[2]; uniform vec2 show[2]; uniform sampler2D a, b; out vec4 color;
vec3 photo(sampler2D t, mat3 m, vec4 e, vec2 s, vec3 ray) {
  vec3 d = m * ray; if (s.x <= 0. || d.z <= .05) return vec3(0.);
  vec2 q = d.xy / d.z, uv = (q - e.xy) / (e.zw - e.xy), into = min(q - e.xy, e.zw - q) / (1. + q * q); // how far inside the photo, as an angle
  if (into.x < -.004) return vec3(0.); float side = smoothstep(-.004, s.y, into.x), end = smoothstep(-.17, .0, into.y), soft = .72 + clamp(-into.y * 40., 0., 40.); // past the top and bottom the last colors run on, softer and darker
  vec2 dx = dFdx(uv) * soft, dy = dFdy(uv) * soft; return textureGrad(t, clamp(vec2(uv.x, 1. - uv.y), .001, .999), vec2(dx.x, -dx.y), vec2(dy.x, -dy.y)).rgb * side * end * s.x;
}
void main() {
  vec2 p = gl_FragCoord.xy - size * .5; vec3 sum = vec3(0.); int n = blur > .0015 ? 14 : 1; float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
  for (int i = 0; i < n; i++) { float w = n > 1 ? ((float(i) + grain) / float(n) - .5) * blur : 0., s = sin(w), c = cos(w); vec3 r = vec3(c * p.x + s * far, p.y, c * far - s * p.x); sum += photo(a, turn[0], edge[0], show[0], r) + photo(b, turn[1], edge[1], show[1], r); }
  vec2 v = p / size; color = vec4(sum / float(n) * (1. - .26 * smoothstep(.12, .6, dot(v, v) * 1.25)), 1.);
}`;
  // From the screen to a photo: turn left or right, look up or down, then allow for how far the photo itself leans, so that upright things stay upright while you turn. Three rows.
  const matrix = (yaw, look, lean) => { const cy = cos(yaw), sy = sin(yaw), cp = cos(look), sp = sin(look), cl = cos(lean), sl = sin(lean), up = [0, cp, sp], fw = [-sy, -cy * sp, cy * cp]; return [[cy, -sy * sp, sy * cp], up.map((v, i) => v * cl - fw[i] * sl), up.map((v, i) => v * sl + fw[i] * cl)]; };

  // The car from above, nose up, with the spot you look from and what you see from there. One unit is 10 centimeters.
  const plan = ([len, wid]) => { const l = len / 2, w = wid / 2, at = (x, y) => `${(x * w).toFixed(1)} ${y.toFixed(1)}`, seat = (x, y, b, d) => `<rect x="${x}" y="${y}" width="${b}" height="${d}" rx="1.3"/>`; return `<svg class="where" viewBox="-19 ${-l - 8} 38 ${len + 17}" aria-hidden="true"><defs><radialGradient id="beam" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="17"><stop offset=".08" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><path class="car" d="M${at(-.66, -l + .9)}Q${at(0, -l - .9)} ${at(.66, -l + .9)}Q${at(.95, -l + 2)} ${at(.98, -l + 6)}L${at(1, -l + 19)}L${at(.99, l - 9)}Q${at(.98, l - 2.4)} ${at(.8, l - 1)}Q${at(0, l + .6)} ${at(-.8, l - 1)}Q${at(-.98, l - 2.4)} ${at(-.99, l - 9)}L${at(-1, -l + 19)}L${at(-.98, -l + 6)}Q${at(-.95, -l + 2)} ${at(-.66, -l + .9)}Z"/><path d="M${at(-.86, -l + 15.4)}Q${at(0, -l + 10.6)} ${at(.86, -l + 15.4)}M${at(-.7, -l + 19.8)}Q${at(0, -l + 17.2)} ${at(.7, -l + 19.8)}M${at(-.8, l - 7.4)}H${(.8 * w).toFixed(1)}"/><g class="seats">${seat(-6.3, -.6, 5.1, 5.8)}${seat(1.2, -.6, 5.1, 5.8)}${seat(-6.7, 8.2, 4.2, 5)}${seat(-2.1, 8.2, 4.2, 5)}${seat(2.5, 8.2, 4.2, 5)}</g><g class="eye"><path fill="url(#beam)"/><circle r="1.5"/></g></svg>`; };

  // x: { stage, places, base, calm, on(place) }
  function open(x) {
    const { stage, places, calm } = x, canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false }); if (!gl) return null;
    const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); } gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries(['size', 'far', 'blur', 'turn', 'edge', 'show', 'a', 'b'].map(n => [n, gl.getUniformLocation(pr, n)])), sharp = gl.getExtension('EXT_texture_filter_anisotropic'); gl.uniform1i(U.a, 0); gl.uniform1i(U.b, 1); canvas.setAttribute('aria-hidden', 'true'); stage.prepend(canvas); const eye = stage.querySelector('.where .eye');

    // Each photo's own numbers: its edges at a distance of one, the same as angles, and how far it leans. `cut` is the part of the width that was kept, from the left.
    const P = places.map(p => { const w = tan(p.wide / 2 * RAD), cut = p.cut || 1, r = w * (2 * cut - 1), h = w * cut * p.size[1] / p.size[0]; return { ...p, l: -w, r, h, left: atan(w), right: atan(r), lean: (p.lean || 0) * RAD }; }), N = P.length;
    let W = 1, H = 1, dpr = 1, now = 0, yaw = 0, tilt = 0, speed = 0, lift = 0, blur = 0, move = null, hop = null, raf = 0, last = 0, shown = false, asleep = true, told = -1, fresh = !calm.matches, seen = false;
    const next = s => hop?.s === s ? hop.i : (now + s + N) % N, span = (i, j, s) => s > 0 ? P[i].right + POST + P[j].left : -(P[i].left + POST + P[j].right); // from the middle of one place to the middle of the next

    // How close the picture has to come so that no corner of the screen looks past the photo. Worked out once per screen size, then smoothed so that the view never jerks.
    const STEP = 2 * RAD, NY = 45, NT = 15;
    const cover = (p, y, q) => { const m = matrix(y, p.lean + q, p.lean), b = m.map(r => r[2]); let f = 0; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const c = m.map(r => r[0] * sx * W / 2 + r[1] * sy * H / 2); for (const [e, k, s] of [[p.r, 0, 1], [p.l, 0, -1], [p.h, 1, 1], [-p.h, 1, -1]]) { const d = s * (e * b[2] - b[k]); f = max(f, d > .02 ? s * (c[k] - e * c[2]) / d : 1e5); } } return f; };
    const smooth = (a, k) => a.map((_, i) => { let s = 0, w = 0; for (let d = -k; d <= k; d++) { const g = 1 + cos(PI * d / (k + 1)); s += a[clamp(i + d, 0, a.length - 1)] * g; w += g; } return s / w; });
    const at = (p, y, q) => { const i = clamp(y / STEP + NY, 0, 2 * NY - .001), j = clamp(q / STEP + NT, 0, 2 * NT - .001), a = i | 0, b = j | 0, u = i - a, v = j - b, T = p.table; return (T[a][b] * (1 - v) + T[a][b + 1] * v) * (1 - u) + (T[a + 1][b] * (1 - v) + T[a + 1][b + 1] * v) * u; };
    function measure() {
      const r = stage.getBoundingClientRect(); if (!r.width || r.width === W && r.height === H) return; W = r.width; H = r.height; dpr = min(devicePixelRatio || 1, W > 1100 ? 2 : 2.5); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); 
      for (const p of P) { const near = p.near = W / 2 / tan(min(W > H ? 22 * RAD : 15 * RAD, (p.left + p.right) * (W > H ? .25 : .16))), raw = Array.from({ length: 2 * NY + 1 }, (_, i) => Array.from({ length: 2 * NT + 1 }, (_, j) => min(near * 1.6, cover(p, (i - NY) * STEP, (j - NT) * STEP)))), rows = raw[0].map((_, j) => smooth(raw.map(r => r[j]), 4)); p.table = raw.map((_, i) => smooth(rows.map(c => c[i]), 3)); p.max = [-1, 1].map(s => { let y = 0; while (abs(y) < 60 * RAD && at(p, y + s * STEP / 4, 0) < near) y += s * STEP / 4; return y; }); }
      wake();
    }
    // Between two places it goes from the one's closest to the other's.
    const zoom = () => { const p = P[now], s = yaw < 0 ? -1 : 1, q = P[next(s)]; return min(p.near + (q.near - p.near) * past(p, q, s), at(p, yaw, tilt)); }, past = (p, q, s) => { const a = abs(p.max[s > 0 ? 1 : 0]), all = abs(span(now, next(s), s)), k = clamp((abs(yaw) - a) / max(.01, all - a - abs(q.max[s > 0 ? 0 : 1])), 0, 1); return k * k * (3 - 2 * k); };
    const rest = () => clamp(yaw, ...P[now].max), room = () => { const p = P[now]; let q = 0; while (q < 24 * RAD && max(at(p, yaw, q + STEP / 2), at(p, yaw, -q - STEP / 2)) < p.near * .98) q += STEP / 2; return q; }; // how far up and down you can look from here

    async function ask(i) {
      const p = P[i]; if (p.asked) return; p.asked = true; const im = new Image(); im.src = x.base + p.src + (W * dpr > 1500 ? '-w' : '-t') + '.webp'; await im.decode().catch(() => {}); if (!im.naturalWidth) { p.asked = false; return; }
      p.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      p.born = performance.now(); if (i === now) { stage.classList.add('ready'); around(); greet(); } wake();
    }
    // It stands turned a little to the left, and swings to the front when you first see it: that shows what it can do.
    const greet = () => { if (!fresh || !seen || !P[now].tex) return; fresh = false; start(-yaw, 1700); }; if (fresh) yaw = -10 * RAD;
    const around = () => { ask(now); if (P[now].tex) { ask((now + 1) % N); ask((now + N - 1) % N); } }, tell = () => { if (told !== now) { told = now; x.on(places[now], now); } };
    // Past the middle of the post you are in the next place.
    function settle() { for (const s of [1, -1]) if (s * yaw > (s > 0 ? P[now].right : P[now].left) + POST / 2) { const j = next(s); yaw -= span(now, j, s); hop = { s: -s, i: now }; now = j; around(); tell(); return; } if (hop && !move && yaw === rest()) hop = null; }

    // On the plan the eye stays where the photo was taken and walks to the next spot while you pass the post.
    function aim(p, q, all, k) { const h = p.head + yaw / RAD, d = ((q.head + (yaw - all) / RAD - h) % 360 + 540) % 360 - 180, half = min(1.2, atan(W / 2 / zoom())), [x0, y0] = p.eye, [x1, y1] = q.eye, e = `${(17 * sin(half)).toFixed(2)} ${(-17 * cos(half)).toFixed(2)}`; eye.setAttribute('transform', `translate(${(x0 + (x1 - x0) * k).toFixed(2)} ${(y0 + (y1 - y0) * k).toFixed(2)}) rotate(${(h + d * k).toFixed(1)})`); eye.firstElementChild.setAttribute('d', `M0 0L-${e}A17 17 0 0 1 ${e}Z`); }

    const lit = (p, t) => p.tex ? clamp((t - p.born) / 260, 0, 1) : 0;
    function draw(t) {
      const s = yaw < 0 ? -1 : 1, j = next(s), two = [[P[now], yaw], [P[j], yaw - span(now, j, s)]], M = [], E = [], S = [];
      two.forEach(([p, y], k) => { const m = matrix(y, p.lean + tilt, p.lean); for (let c = 0; c < 3; c++) M.push(m[0][c], m[1][c], m[2][c]); E.push(p.l, -p.h, p.r, p.h); S.push(abs(y) < 1.9 ? lit(p, t) : 0, p.fade || .05); gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, p.tex || null); });
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.size, canvas.width, canvas.height); gl.uniform1f(U.far, zoom() * canvas.width / W); gl.uniform1f(U.blur, blur); gl.uniformMatrix3fv(U.turn, false, M); gl.uniform4fv(U.edge, E); gl.uniform2fv(U.show, S); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (eye) aim(P[now], P[j], span(now, j, s), past(P[now], P[j], s)); return two.some(([p]) => p.tex && lit(p, t) < 1);
    }

    function frame(t) {
      raf = 0; const dt = clamp((t - last) / 1000, .001, .05); last = t; let more = false; blur = 0;
      if (move) { const k = clamp((t - move.t) / move.ms, 0, 1), e = ease(k), by = (e - move.e) * move.by; yaw += by; tilt += (move.tilt - tilt) * (move.e < 1 ? (e - move.e) / (1 - move.e) : 1); move.e = e; if (!calm.matches) blur = min(.085, abs(by) / dt * .014); if (k < 1) more = true; else move = null; settle(); }
      else if (!held) { // Let go: it runs on a little, and comes back from an edge as if on a soft spring
        yaw += speed * dt; tilt += lift * dt; speed *= exp(-4.2 * dt); lift *= exp(-5 * dt); const off = rest() - yaw, lim = room(), over = abs(tilt) - lim; if (off) { speed *= exp(-14 * dt); yaw += abs(off) < 2e-4 ? off : off * (1 - exp(-9 * dt)); } if (over > 0) tilt -= sign(tilt) * (over < 2e-4 ? over : over * (1 - exp(-9 * dt))); settle(); more = abs(speed) > .004 || abs(lift) > .004 || abs(off) > 2e-4 || over > 2e-4;
      } else settle();
      more = draw(t) || more; if (more && shown) raf = requestAnimationFrame(frame); else asleep = true;
    }
    function wake() { if (raf || !shown) return; if (asleep) { last = performance.now() - 16; asleep = false; } raf = requestAnimationFrame(frame); }
    const start = (by, ms, up = 0) => { fresh = false; speed = lift = 0; move = { t: performance.now(), ms: calm.matches ? 1 : ms, by, e: 0, tilt: up }; wake(); };

    // Turn to a place: the short way round, and past one post only.
    function go(i, how) {
      fresh = false; const d = (i - now + N) % N, s = d <= N / 2 ? 1 : -1; if (!d) { start(-yaw, how === 'instant' ? 1 : 420); return; } ask(i);
      if (calm.matches || how === 'instant' || !P[now].tex) { now = i; yaw = tilt = speed = lift = 0; hop = move = null; around(); tell(); wake(); return; } hop = { s, i }; start(span(now, i, s) - yaw, 900);
    }

    let id = null, held = false, from = null, trail = [], pull = 0, way = 0; // `way`: which way you are turning
    const drag = (dx, dy) => { const f = zoom(); yaw -= atan(dx / f); way = way * .7 - dx * .3; pull += atan(dy / f); const lim = room(), over = abs(pull) - lim; tilt = over > 0 ? sign(pull) * (lim + over * .3) : pull; stage.classList.add('used'); wake(); };
    // Let go between two places and you go to the one you were heading for.
    const drop = () => { held = false; const y = yaw + speed * .2, s = y < 0 ? -1 : 1; if (s * y > s * P[now].max[s > 0 ? 1 : 0] + 6 * RAD) { const on = way * s > 0; start((on ? span(now, next(s), s) : 0) - yaw, 700); } way = 0; wake(); };
    stage.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button,a')) return; id = e.pointerId; from = [e.clientX, e.clientY]; trail = [[e.timeStamp, ...from]]; fresh = false; move = null; speed = lift = 0; pull = tilt; });
    stage.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const [, px, py] = trail.at(-1); if (!held) { if (hypot(e.clientX - from[0], e.clientY - from[1]) < 4) return; held = true; stage.setPointerCapture(id); stage.classList.add('held'); } drag(e.clientX - px, e.clientY - py); trail.push([e.timeStamp, e.clientX, e.clientY]); });
    const up = e => { if (e.pointerId !== id) return; id = null; stage.classList.remove('held'); if (!held) { wake(); return; } const a = trail.find(q => e.timeStamp - q[0] < 90), dt = a ? (e.timeStamp - a[0]) / 1000 : 0, f = zoom(); if (dt > .012 && !calm.matches) { speed = clamp((a[1] - e.clientX) / f / dt, -5, 5); lift = clamp((e.clientY - a[2]) / f / dt, -3, 3); } drop(); }; stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    // Two fingers sideways on a laptop turn it too
    let calmDown = 0; stage.addEventListener('wheel', e => { if (abs(e.deltaX) <= abs(e.deltaY) || e.ctrlKey) return; e.preventDefault(); if (!held) { held = true; fresh = false; move = null; speed = lift = 0; pull = tilt; } drag(-e.deltaX, 0); clearTimeout(calmDown); calmDown = setTimeout(drop, 120); }, { passive: false });
    stage.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!k || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); stage.classList.add('used'); const lim = room(); if (k[0] && k[0] * yaw >= k[0] * P[now].max[k[0] > 0 ? 1 : 0] - .01) { go(next(k[0])); return; } start(clamp(yaw + k[0] * 11 * RAD, ...P[now].max) - yaw, 260, clamp(tilt + k[1] * 7 * RAD, -lim, lim)); });

    new ResizeObserver(measure).observe(stage); measure(); tell(); new IntersectionObserver(l => { shown = l.at(-1).isIntersecting; if (shown) { around(); wake(); } }, { rootMargin: '60% 0px' }).observe(stage); new IntersectionObserver((l, o) => { if (l.at(-1).isIntersecting) { seen = true; o.disconnect(); greet(); } }, { threshold: .6 }).observe(stage);
    return { go, get now() { return now; }, by: s => go(next(s)),
      // For the tests: stand anywhere, and step the clock by hand
      state: () => ({ now, yaw: yaw / RAD, tilt: tilt / RAD, wide: 2 * atan(W / 2 / zoom()) / RAD, max: P[now].max.map(v => v / RAD), room: room() / RAD, ready: !!P[now].tex, all: P.filter(p => p.tex).length, moving: !!move }), set(i, y, q = 0) { fresh = false; now = i; yaw = y * RAD; tilt = q * RAD; move = hop = null; speed = lift = 0; settle(); around(); tell(); }, step(t) { if (raf) { cancelAnimationFrame(raf); raf = 0; } frame(t); return raf ? (cancelAnimationFrame(raf), raf = 0, true) : false; } };
  }
  return { open, plan };
})();
