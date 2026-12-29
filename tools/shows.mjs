// What a word shows on the glass car besides the parts that glow: a length, a region of the car, a place on it, a load, or where a driver aid looks.
// Places are in meters from the middle of the car: x toward its tail, y up, z toward the side that we see. The eleven numbers of `eye` (data/crash-view.json) turn them into places on the picture of the car, which is 1680 by 1000 points.
// A drawing is a list of ['area', color, strength, points, (from, to, strength there)], ['line', color, width, points, (dash)], ['ink', color, strength, points] for something that covers what is behind it,
// ['spot', strength, points], which makes the car itself brighter there, ['glow', color, strength, x, y, radius], and ['car', strength, size, x, y]: the same picture once more, somewhere else on the road. js/works.js draws them (`lit`).
const WHITE = '#ffffff', BLUE = '#5ca4ff', AMBER = '#ffb340', RED = '#ff4a35', PAPER = '#eef1f2', INK = '#1b2124';

const hull = l => { const s = [...l].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const h = []; for (const p of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(s), ...half(s.reverse())]; };

export function bench(view, art) {
  const [a, b, c, d, e, f, g, h, i, j, k] = view.eye, [L, B, H] = view.size, r1 = n => Math.round(n * 10) / 10, deep = (x, y, z) => i * x + j * y + k * z + 1;
  const P = (x, y, z) => { const w = deep(x, y, z); return [r1((a * x + b * y + c * z + d) / w), r1((e * x + f * y + g * z + h) / w)]; }, at = l => l.map(p => P(...p));
  // The middle of a wheel that we see, from the middle of its rim on the picture
  const hub = ([X, Y]) => { const z = B / 2 - .03, A = X * i - a, C = X * j - b, E = c * z + d - X * (k * z + 1), D = Y * i - e, F = Y * j - f, G = g * z + h - Y * (k * z + 1), det = A * F - C * D; return [(E * F - C * G) / det, (A * G - E * D) / det, z]; };
  const s = {
    P, L, B, H, nose: -L / 2, tail: L / 2, wheels: art.rims.map(hub),
    line: (color, width, l, dash) => ['line', color, width, at(l).flat(), ...(dash ? [dash] : [])],
    area: (color, strength, l, fall) => ['area', color, strength, at(l).flat(), ...(fall ? [at(fall.slice(0, 2)).flat(), fall[2]] : [])],
    ink: (color, l) => ['ink', color, 1, at(l).flat()],
    spot: (strength, l) => ['spot', strength, hull(at(l)).flat()],
    ring: (color, width, p, r) => { const [X, Y] = P(...p), n = 28; return ['line', color, width, Array.from({ length: n + 1 }, (_, m) => [r1(X + r * Math.cos(m / n * 2 * Math.PI)), r1(Y + r * Math.sin(m / n * 2 * Math.PI))]).flat()]; },
    glow: (color, strength, p, r) => ['glow', color, strength, ...P(...p), r],
    // An arrow through places in space, with its head on the picture
    arrow: (color, width, l, size = 26) => { const q = at(l), [X, Y] = q.at(-1), [u, v] = q.at(-2), t = Math.atan2(Y - v, X - u); return [['line', color, width, q.flat()], ['line', color, width, [.5, -.5].flatMap((o, n) => { const p = [r1(X - size * Math.cos(t + o)), r1(Y - size * Math.sin(t + o))]; return n ? [X, Y, ...p] : [...p, X, Y]; })]]; },
    // The same car at another place on the road
    twin: (strength, x, z) => { const y = .6, k = deep(0, y, 0) / deep(x, y, z), [X, Y] = P(x, y, z), [U, V] = P(0, y, 0); return ['car', strength, Math.round(k * 1000) / 1000, r1(X - k * U), r1(Y - k * V)]; },
    // Its tail light, which is a place on the picture
    lamp: ([, , k, X, Y], strength, r) => ['glow', RED, strength, r1(X + k * art.tail[0]), r1(Y + k * art.tail[1]), r],
    box: (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap(x => [y0, y1].flatMap(y => [z0, z1].map(z => [x, y, z]))),
  };
  return s;
}

// A length on the road beside the car, from one place to another
const length = (s, x0, x1, z = s.B / 2 + .34) => [s.line(WHITE, 3.4, [[x0, 0, z], [x1, 0, z]]), ...[x0, x1].map(x => s.line(WHITE, 3.4, [[x, 0, z - .16], [x, 0, z + .16]]))];
// The label in the window of a new car. `on`: how far down the line stands that the word is about.
const label = (s, on, x = .5, w = .5) => { const q = (u, v) => { const y = 1.52 - v * .46; return [x + (u - .5) * w, y, s.B / 2 - .12 - (y - 1) * .34]; }, row = (v, u0, u1, h = .055) => [q(u0, v), q(u1, v), q(u1, v + h), q(u0, v + h)]; return [s.ink(PAPER, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)]), s.ink(AMBER, row(on - .035, .05, .95, .13)), ...[[.1, .1, .54], [.1, .68, .9], [.28, .1, .8], [.38, .1, .66], [.54, .1, .5], [.54, .68, .9], [.68, .1, .42], [.68, .68, .9], [.84, .1, .4], [.84, .62, .9]].map(([v, a, b]) => s.ink(INK, row(v, a, b)))]; };
// The road: the broken lines of the lane
const lane = (s, x0, x1, l = [-1.85, 1.85]) => l.flatMap(z => Array.from({ length: Math.ceil((x1 - x0) / 3.4) }, (_, n) => { const x = x0 + n * 3.4; return s.area(WHITE, .34, [[x, 0, z - .06], [x + 1.5, 0, z - .06], [x + 1.5, 0, z + .06], [x, 0, z + .06]]); }));
// What the car watches ahead, with three waves in it. R: how far, in meters
const watch = (s, R, wide = .2) => { const w = d => .14 + d * wide, n = s.nose; return [s.area(BLUE, .72, [[n - .02, .4, -.14], [n - .02, .4, .14], [n - R, .25, w(R)], [n - R, .25, -w(R)]], [[n, .4, 0], [n - R, .25, 0], .1]), ...[.34, .62, .9].map(k => { const d = R * k; return s.line(BLUE, 3.4, [-1, -.5, 0, .5, 1].map(z => [n - d + d * .035 * z * z, .3, w(d) * z])); })]; };
// A plain car of lines that drives across, toward us
const crossing = (s, x, z) => { const side = [[2.2, .32], [2.2, .78], [1.35, .94], [.6, 1.42], [-.95, 1.45], [-1.75, 1], [-2.2, .92], [-2.2, .32]], w = u => u > 1.2 ? .62 : .86, at = (n, k) => { const [l, y] = side[n]; return [x + k * w(y), y, z + l]; }, face = l => s.area(WHITE, .1, l), n = side.length; return [...side.map((_, m) => { const o = (m + 1) % n; return face([at(m, -1), at(o, -1), at(o, 1), at(m, 1)]); }), ...[-1, 1].map(k => s.line(WHITE, 2.4, [...side.map((_, m) => at(m, k)), at(0, k)])), ...side.map((_, m) => s.line(WHITE, 2, [at(m, -1), at(m, 1)]))]; };
const trailer = s => { const x0 = s.tail + 1.25, x1 = x0 + 3.2, y0 = .5, y1 = 2.05, w = 1, ring = y => [[x0, y, -w], [x1, y, -w], [x1, y, w], [x0, y, w], [x0, y, -w]], xm = (x0 + x1) / 2 + .2; return [s.area(WHITE, .07, ring(y1)), s.area(WHITE, .09, [[x0, y0, w], [x1, y0, w], [x1, y1, w], [x0, y1, w]]), s.area(WHITE, .05, [[x0, y0, -w], [x0, y0, w], [x0, y1, w], [x0, y1, -w]]), s.line(WHITE, 2.8, ring(y0)), s.line(WHITE, 2.8, ring(y1)), ...[[x0, -w], [x1, -w], [x1, w], [x0, w]].map(([x, z]) => s.line(WHITE, 2.8, [[x, y0, z], [x, y1, z]])), s.line(WHITE, 4, [[x0, y0, -.7], [s.tail + .1, y0, 0], [x0, y0, .7]]), ...[xm - .42, xm + .42].map(x => s.line(WHITE, 3, Array.from({ length: 25 }, (_, n) => [x + .34 * Math.cos(n / 12 * Math.PI), .34 + .34 * Math.sin(n / 12 * Math.PI), w + .04])))]; };

// By the id of the word: the car, and what is drawn on it: d over the car, u on the road, where the car hides it. t: names, with the place they point to and how high above it (or, with a minus, how far below it) they stand.
// v: the piece of the plane to draw where the picture of the car isn't enough: left, top, right, bottom. All of it is shown, unless e names what has to be seen: 'car' for the car with its names, or left, right, top, bottom.
const AHEAD = [-1700, -200, 1900, 1450], AROUND = [-450, -300, 3050, 1330], BEHIND = [-450, -700, 2750, 1050];
export const SHOWS = {
  wheelbase: ['ford-f-150', s => { const [f, r] = s.wheels, z = s.B / 2 + .34; return { d: [...length(s, f[0], r[0]), ...[f, r].flatMap(w => [s.line(WHITE, 1.8, [w, [w[0], 0, w[2]], [w[0], 0, z]], [5, 6]), s.ring(WHITE, 2.4, w, 11)])], t: [['Wheelbase', s.P((f[0] + r[0]) / 2, 0, z), -60]] }; }],
  cab: ['ford-f-150', s => ({ d: [s.spot(1.4, [...s.box(-.75, .62, .66, 1.15, -.84, .84), ...s.box(-.3, .6, 1.84, 1.86, -.6, .6)])], t: [['Cab', s.P(.1, 1.9, 0), 70]] })],
  bed: ['ford-f-150', s => { const x0 = 1.14, x1 = 2.86, w = .86, lo = .72, up = 1.26, four = [[x0, -w], [x1, -w], [x1, w], [x0, w]], ring = y => [...four, four[0]].map(([x, z]) => [x, y, z]); return { d: [s.spot(.8, s.box(x0 + .1, x1, lo, up, -w, w)), s.area(WHITE, .14, ring(lo)), s.line(WHITE, 3, ring(up)), s.line(WHITE, 1.6, ring(lo)), ...four.map(([x, z]) => s.line(WHITE, 1.6, [[x, lo, z], [x, up, z]]))], t: [['Bed', s.P((x0 + x1) / 2, up, -w), 80]] }; }],
  'apple-carplay-android-auto': ['honda-cr-v', s => { const q = (x, y, z, h, w, lean) => [[x, y, z - w], [x, y, z + w], [x + lean, y + h, z + w], [x + lean, y + h, z - w]], scr = q(-.46, .96, 0, .17, .15, .03), tel = q(-.02, .6, .02, .02, .05, .16); return { d: [s.area(BLUE, .85, scr), s.line(WHITE, 2.4, [...scr, scr[0]]), s.area(BLUE, .85, tel), s.line(WHITE, 2, [...tel, tel[0]]), s.line(BLUE, 3.6, Array.from({ length: 13 }, (_, n) => { const k = n / 12; return [-.4 + .36 * k, 1.06 - .42 * k + .16 * Math.sin(Math.PI * k), .01]; }), [2, 11])], t: [['Screen', s.P(-.44, 1.13, 0), 200], ['Your phone', s.P(.1, .62, .02), 370]] }; }],
  msrp: ['toyota-rav4', (s, k) => ({ d: label(s, .1), t: [[`MSRP ${k.usd(k.by('toyota-rav4').price)}`, s.P(.5, 1.5, s.B / 2 - .27), 190]] })],
  'delivery-charge': ['toyota-rav4', (s, k) => ({ d: label(s, .54), t: [[`Delivery ${k.usd(k.by('toyota-rav4').dest)}`, s.P(.42, 1.26, s.B / 2 - .2), 250]] })],
  trim: ['honda-cr-v', s => ({ d: [s.ring(WHITE, 2.6, s.wheels[0], 66)], t: [['Screen', s.P(-.44, 1.1, 0), 210], ['Roof', s.P(.1, s.H, 0), 120], ['Seats', s.P(.95, 1.05, 0), 270], ['Wheels', s.P(...s.wheels[0]), -110]] })],
  vin: ['honda-cr-v', s => ({ d: [s.ink(PAPER, [[-.7, .97, .5], [-.7, .97, .74], [-.64, .99, .74], [-.64, .99, .5]]), s.ring(WHITE, 2.6, [-.67, .98, .62], 34)], t: [['VIN', s.P(-.67, .98, .62), 330]] })],
  recall: ['honda-cr-v', s => ({ d: [s.ring(WHITE, 2.6, s.wheels[0], 34), s.ring(WHITE, 2.6, [-.12, .86, .38], 34), s.ring(WHITE, 2.6, [.52, .95, .62], 30)], t: [['Airbags', s.P(-.12, .86, .38), 300], ['Seat belts', s.P(.52, .95, .62), 330], ['Brakes', s.P(...s.wheels[0]), -110]] })],
  payload: ['ford-f-150', s => ({ v: [0, -210, 1680, 1000], e: 'car', d: [[2, 1.45, 0], [.05, 1.62, .38], [.62, 1.62, .38]].flatMap(([x, y, z], n) => s.arrow(AMBER, 6, [[x, y + .72, z], [x, n ? y - .3 : .95, z]])), t: [['People', s.P(.33, 2.34, .38), 24], ['Things', s.P(2, 2.17, 0), 24]] })],
  'towing-capacity': ['ford-f-150', s => ({ v: [0, -400, 2420, 1100], e: [135, s.P(s.tail + 4.5, 1, 1)[0] + 20, s.P(s.tail + 2.8, 2.05, 0)[1] - 100, 850], u: trailer(s), t: [['The trailer', s.P(s.tail + 2.8, 2.05, 0), 100]] })],
  'tongue-weight': ['ford-f-150', s => ({ v: [0, -170, 1680, 1000], e: 'car', d: s.arrow(AMBER, 7, [[s.tail + .22, 1.75, 0], [s.tail + .22, .72, 0]], 30), t: [['The trailer’s nose', s.P(s.tail + .22, 1.78, 0), 60]] })],
  'adaptive-cruise': ['subaru-crosstrek', s => { const g = 2.6, z = s.B / 2 + .5; return { v: AHEAD, e: [-1240, 1450, 100, 1240], u: [...lane(s, -14, 6), s.twin(.85, -s.L - g, 0), ...watch(s, g - .05), ...length(s, s.nose - g, s.nose, z)], t: [['It keeps this distance', s.P(s.nose - g / 2, 0, z), -90]] }; }],
  'emergency-braking': ['subaru-crosstrek', s => { const g = 1.9, o = s.twin(.85, -s.L - g, 0); return { v: AHEAD, e: [-1080, 1450, 100, 1180], u: [...lane(s, -14, 6), o, ...watch(s, g - .05), s.lamp(o, .9, 170)], d: s.wheels.flatMap(w => [s.ring(RED, 5, w, 42), s.glow(RED, .5, w, 110)]), t: [['It brakes', s.P(...s.wheels[0]), -130]] }; }],
  'lane-keeping': ['subaru-crosstrek', s => { const z = s.B / 2 + .14; return { v: AHEAD, e: [-960, 1450, 100, 1210], u: [...lane(s, -14, 6, [z - 3.7]), s.area(BLUE, .95, [[-14, 0, z - .07], [8, 0, z - .07], [8, 0, z + .07], [-14, 0, z + .07]]), s.area(BLUE, .3, [[-14, 0, z - .35], [8, 0, z - .35], [8, 0, z + .35], [-14, 0, z + .35]]), ...s.arrow(WHITE, 7, Array.from({ length: 9 }, (_, n) => { const k = n / 8; return [s.nose - .3 - 4 * k, 0, .5 - 1.35 * k * k]; }), 40)], t: [['Too close', s.P(s.nose - 1.2, 0, z), -120]] }; }],
  'lane-centering': ['subaru-crosstrek', s => ({ v: AHEAD, e: [-1000, 1450, 100, 1230], u: [...[-1.85, 1.85].map(z => s.area(BLUE, .95, [[-14, 0, z - .07], [8, 0, z - .07], [8, 0, z + .07], [-14, 0, z + .07]])), s.area(BLUE, .16, [[-14, 0, -1.85], [8, 0, -1.85], [8, 0, 1.85], [-14, 0, 1.85]], [[s.nose, 0, 0], [-8, 0, 0], .3]), ...s.arrow(WHITE, 7, [[s.nose - .3, 0, 0], [s.nose - 4.2, 0, 0]], 40)], t: [['The middle of the lane', s.P(s.nose - 2, 0, 0), 330]] })],
  'blind-spot-monitor': ['subaru-crosstrek', s => ({ v: AROUND, e: [190, 2560, 100, 1130], u: [...lane(s, -8, 12), ...[-1, 1].map(k => s.area(BLUE, .5, [[.3, .02, k * (s.B / 2 + .2)], [4.4, .02, k * (s.B / 2 + .2)], [4.9, .02, k * (s.B / 2 + 2.8)], [.3, .02, k * (s.B / 2 + 2.4)]])), s.twin(.8, 4, 3.4)], t: [['You can’t see this car', s.P(1.6, 0, s.B / 2 + 1.6), -230]] })],
  'rear-cross-traffic': ['subaru-crosstrek', s => ({ v: BEHIND, e: [190, 2280, -390, 870], u: [...[-1, 1].map(k => s.area(BLUE, .6, [[s.tail + .1, .3, k * .4], [s.tail + .5, .3, k * 7], [s.tail + 3.4, .3, k * 7], [s.tail + .7, .3, k * .4]], [[s.tail + .4, .3, 0], [s.tail + 1.8, .3, k * 7], .12])), ...crossing(s, s.tail + 1.7, -4.1)], t: [['Coming from the side', s.P(s.tail + 1.7, 1.5, -4.1), 60]] })],
};
