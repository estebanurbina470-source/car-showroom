// The see-through car seen exactly from its side, for "What do its numbers mean?" (tools/size.mjs, js/size.js). Runs after people.js, dark.js and crash.js.
// Everything here is at one scale: K points of the picture are a meter, near and far. So a length that the page draws over the picture is true to the car.
// What is true: length, height, wheelbase, clearance, the size of the tires where we know them, the length of a pickup's bed, and how far the people sit from each other and from the roof (the published legroom and headroom). The rest of the shape is our own drawing.
See.side = studio => {
  const T = THREE, { V, clamp } = See, S = studio.inner, C = See.crash(studio), { w, h, cam, scene, kit } = S, IN = .0254, mix = (a, b, k) => a + (b - a) * k, LOW = .1;
  let K = 480; // LOW: how much of the picture is below the ground, in meters
  // A camera so far away that it draws no perspective
  function aim(k = K) { K = k; const half = h / 2 / K, r = half / Math.tan(.25 * Math.PI / 180), c = V(0, half - LOW, 0); cam.fov = .5; cam.near = r - 9; cam.far = r + 9; cam.position.copy(c).add(V(0, 0, r)); cam.lookAt(c); cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); scene.updateMatrixWorld(true); }
  const move = (l, x, y) => { for (const g of l || []) { g.position.x += x; g.position.y += y; } }, bounds = l => { const b = new T.Box3(); for (const g of l || []) { g.updateMatrixWorld(true); g.traverse(m => { if (m.isMesh && m.visible) b.expandByObject(m); }); } return b; };

  // The lowest part of the car hangs exactly as high as its published clearance.
  function hang(clear) { const { P } = S, at = clear * IN; for (const n of ['exhaust', 'engine', 'gearbox', 'tank', 'pack', 'power', 'front-axle', 'rear-axle', 'motor', 'motor-rear']) { const l = P[n]; if (!l?.length) continue; const y = bounds(l).min.y; if (y < at + .006 || n === (P.exhaust ? 'exhaust' : 'pack')) move(l, 0, at - y + (n === (P.exhaust ? 'exhaust' : 'pack') ? 0 : .006)); } scene.updateMatrixWorld(true); }

  // Where people sit. Legroom is measured from ten inches behind the hip to the heel, and headroom from the hip to the roof, plus four inches (SAE J1100), with the front seats all the way back.
  function cabin(q, m) {
    const { body, P } = S, f = body.frame, fit = f.fit, [c0, c1] = f.cab, truck = q.type === 'Truck', sedan = q.type === 'Sedan', floor = Math.min(fit.floor, (m.clear ? m.clear * IN : f.sill) + .1), HEEL = .09, GAP = .16;
    const lid = x => (x < c1 ? mix(f.top(c0), f.roof(c1), clamp((x - c0) / (c1 - c0), 0, 1)) : f.roof(x)) - .055, up = head => ((head ?? (sedan ? 37.6 : 39.4)) * IN - .1016), hipY = (x, head) => lid(x + up(head) * .139) - up(head) * .99, reach = (leg, y) => { const d = leg * IN - .254, v = y - floor - HEEL; return Math.sqrt(Math.max(.04, d * d - v * v)); };
    const seat = P.driver[0].children[0].position, back = P.row2 && bounds([P.row2[2]]), was = { one: V(seat.x - .15, seat.y + .3, seat.z), two: back && V(back.max.x - .155, back.max.y + .07, 16.7 * IN * Math.min(body.W - .34, 1.62) / (53 * IN)) };
    // From the back wall or the trunk forward where its length is known, or from the pedals backward: how far they are behind the front axle depends on how the engine lies.
    const axle = f.arch.x, ped0 = axle + (truck ? .85 : m.along ? .86 : .7), solve = one => { const oneY = clamp(hipY(one, m.headF), floor + .19, floor + .5); return { one, oneY, ped: one - reach(m.legF ?? 41.5, oneY) }; }, second = x => clamp(hipY(x, m.headR), floor + .22, floor + .52), ahead = () => { let one = ped0 + .75; for (let i = 0; i < 6; i++) { const s = solve(one); one += ped0 - s.ped; } return solve(one); };
    let two = null, twoY = 0, a; if (m.trunk != null && m.legR) { two = m.trunk - (truck ? .34 : .27); twoY = second(two); a = solve(two - GAP - reach(m.legR, twoY)); if (a.ped < axle + .5) a = ahead(); } else { a = ahead(); if (m.legR) { two = a.one + .87; for (let i = 0; i < 8; i++) { twoY = second(two); two = a.one + GAP + reach(m.legR, twoY); } } }
    const dx = a.one - was.one.x; move(P.driver, dx, a.oneY - was.one.y); move(P['front-seat'], dx, a.oneY - was.one.y); if (P.row2 && two != null) move(P.row2, two - was.two.x, twoY - was.two.y); let three = null; if (P.row3 && two != null) { three = two + (m.leg3 ? GAP - .06 + reach(m.leg3, twoY) : .84); move(P.row3, three - (was.two.x + .8), twoY + .02 - (was.two.y + .04)); }
    // The dashboard and the wheel follow the driver, the pedals the heel.
    const go = clamp(a.ped + .02 - (fit.dash - .04), -.34, .12); for (const n of ['dash', 'steering', 'wheel', 'small', 'camera']) move(P[n], go, 0); for (const n of ['pedals', 'gas']) move(P[n], a.ped - .1 - (c0 + .16), 0);
    scene.updateMatrixWorld(true); return { floor, lid, one: V(a.one, a.oneY, was.one.z), two: two != null && was.two ? V(two, twoY, was.two.z) : null, three, ped: a.ped, wheel: P.wheel[0].getWorldPosition(V()), spare: a.ped - ped0 };
  }
  // k: how tall they are, 1 is 5 feet 9
  const from = (v, x, y, z) => v.clone().add(V(x, y, z)), dress = p => { delete p.belt; return Object.values(p).flat(); };
  function driver(c, k = 1) { const { one, wheel, floor, ped } = c, tilt = .38, rim = (a, d = .02) => V(wheel.x - Math.sin(tilt) * Math.sin(a) * .184 + d, wheel.y + Math.cos(tilt) * Math.sin(a) * .184, one.z + Math.cos(a) * .184); return See.person({ k, plain: true, hip: one, lean: .36, curl: .22, nod: .001, hands: [rim(.35), rim(Math.PI - .35)], feet: [V(ped + .02, floor + .015, one.z + .12), V(ped - .03, floor + .03, one.z - .1)], anchor: V(one.x + .4, one.y + .6, one.z + .2) }); }
  // The passenger sits with the back against the seat and the heels as far forward as the legroom goes. Whoever is too tall for the roof leans further back, up to a point.
  function rider(c, m, k = 1) {
    const { two, floor, lid } = c, leg = m.legR * IN - .254, v = two.y - floor - .088 * k, far = Math.sqrt(Math.max(.04, leg * leg - v * v)), x = Math.min(far, .62 * k), feet = [V(two.x - x - .055 * k, floor, two.z + .1), V(two.x - x - .055 * k + .05, floor, two.z - .1)];
    const sit = lean => See.person({ k, plain: true, hip: two, lean, curl: .2, nod: .001, hands: [from(two, -.3 * k, .12, .1), from(two, -.3 * k, .12, -.1)], elbow: V(.3, -1, .8), feet, anchor: V(two.x + .4, two.y + .6, two.z + .2) }), high = p => { const b = new T.Box3(); for (const o of p.head) { o.updateMatrixWorld(true); b.expandByObject(o); } return { over: b.max.y - lid((b.min.x + b.max.x) / 2), top: b.max.y, x: (b.min.x + b.max.x) / 2 }; };
    let p, lean = .34, over; for (; ; lean += .05) { p = sit(lean); over = high(p); if (over.over < 0 || lean > .56) break; Object.values(p).flat().forEach(o => o.geometry.dispose()); } return { p, lean, ...over };
  }
  // The things in the trunk, as js/load.js put them. s: where its floor starts, e: where it ends, y: how high it is
  function trunk(q, box) { const { body } = S, f = body.frame, W = box.W * IN, L = box.L * IN; let e, y; if (q.type === 'Truck') { e = f.bed[1] - .03; y = f.top(f.bed[0] + .1) - box.H * IN - .01; } else if (q.type === 'Sedan' && q.shape !== 'hatch') { e = body.L / 2 - .16; y = f.top(e - L / 2) - .075 - box.H * IN; } else { e = body.L / 2 - .17; y = clamp(f.roof(e - L * .6) - .085 - box.H * IN, .56, .84); } return { s: e - L, e, y: Math.max(y, .4), W, L, H: box.H * IN }; }
  const pose = b => { const d = b.t.d, goal = [b.Y - b.y, b.Z - b.z, b.X - b.x], own = [d[0], d[2], d[1]], ax = [null, null, null], used = new Set(), near = (i, j) => Math.abs(own[i] - goal[j]) < .06; for (const i of [1, 0, 2]) { const j = near(i, i) && !used.has(i) ? i : [0, 1, 2].find(j => !used.has(j) && near(i, j)); ax[i] = j; used.add(j); } const v = j => V(+(j === 0), +(j === 1), +(j === 2)), X = v(ax[0]), Y = v(ax[1]); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, V().crossVectors(X, Y))); };
  const things = (t, put) => put.map(b => { const o = new T.Mesh(kit.geo[b.t.id], kit.mats); o.position.set(t.s + (b.y + b.Y) / 2 * IN, t.y + (b.z + b.Z) / 2 * IN, (b.x + b.X) / 2 * IN - t.W / 2); o.quaternion.copy(pose(b)); o.castShadow = o.receiveShadow = true; return o; });

  // A part of the car alone on black, as it is: the rest is not there. `lit` colors it like a lit part of dark.js.
  function only(list, n, lit) {
    const mine = new Set(), old = []; for (const g of list) g.traverse(o => mine.add(o)); scene.traverse(o => { if (o.isMesh && !mine.has(o)) { old.push([o, o.visible]); o.visible = false; } }); const up = []; for (const g of list) for (let o = g; o; o = o.parent) if (!o.visible) { up.push(o); o.visible = true; }
    const b = new T.Box3(); for (const g of list) b.expandByObject(g); const x0 = Math.max(0, Math.floor(w / 2 + b.min.x * K) - 8), x1 = Math.min(w, Math.ceil(w / 2 + b.max.x * K) + 8), y0 = Math.max(0, Math.floor(h - (LOW + b.max.y) * K) - 8), y1 = Math.min(h, Math.ceil(h - (LOW + Math.max(0, b.min.y)) * K) + 8), cut = [x0, y0, x1 - x0, y1 - y0], px = S.take(n, cut);
    old.forEach(([o, v]) => { o.visible = v; }); up.forEach(o => { o.visible = false; }); if (lit) for (let i = 0; i < px.length; i += 3) { const v = clamp((px[i] * .3 + px[i + 1] * .5 + px[i + 2] * .2) / 120, 0, 1); for (let c = 0; c < 3; c++) px[i + c] = Math.min(255, 255 * lit[c] * v ** .62); } return { cut, px };
  }
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

  // One car as a sheet of pieces: the car without its wheels, and beside it everything that the page puts in or takes away.
  // m: { clear, legF, legR, headF, headR, leg3, trunk (true where its length is known), along, volt }; packs: how js/load.js packs one suitcase, two, three …; rows: the same number in tidy rows, `rows(n)`; heights: how tall the passengers are
  function sheet(q, is, m, packs, box, { n = 24, few = 12, heights = [.913, 1, 1.087], rows } = {}) {
    const f = S.body.frame, truck = q.type === 'Truck', t = box && trunk(q, box), wheels = f.wheels; if (m.clear) hang(m.clear); S.pool.scale.setScalar(.001); // the page draws the ground
    const cab = cabin(q, { ...m, trunk: truck ? f.cab[4] - .02 : m.trunk && t ? t.s : null }), P = S.P, r3 = P.row3 || [];
    // The length of a trunk that nobody measured is what stands behind the seat.
    let bags = t; if (t && !truck && !m.trunk && cab.two) bags = { ...t, s: Math.max(cab.two.x + .27, t.e - t.L - .4) };
    const parts = {}, keep = (name, o) => { if (o) parts[name] = o; };
    r3.forEach(g => { g.visible = false; }); keep('car', { cut: [0, 0, w, h], px: S.dark(n, [0, 0, w, h], [...wheels]) });
    for (const [name, front] of [['front', true], ['rear', false]]) { const o = only(wheels.filter(o => (o.position.x < 0) === front), n); for (let i = 0; i < o.px.length; i++) o.px[i] = Math.min(255, o.px[i] * 1.7); keep(name, o); } r3.forEach(g => { g.visible = true; }); if (r3.length) keep('third', only(r3, few));
    // How high it is inside at a place behind the seat: under the roof, the rear window or the lid of a trunk
    const inside = u => (u < f.cab[4] ? f.roof(u) : f.top(u)) - .05;
    const say = {}; keep('driver', C.alone({ a: dress(driver(cab)) }, n, { through: .62 }).a);
    if (cab.two) heights.forEach((k, i) => { const r = rider(cab, m, k); say['p' + i] = { over: +r.over.toFixed(3), top: +r.top.toFixed(3), x: +r.x.toFixed(3), lean: +r.lean.toFixed(2) }; keep('p' + i, C.alone({ a: dress(r.p) }, n, { through: .78 }).a); });
    // As many of them as stay under the roof and the glass
    if (!truck && bags) say.poke = packs.map(l => +Math.max(...l.flatMap(b => [b.y, b.Y].map(n => bags.y + b.Z * IN - inside(bags.s + n * IN) - .05))).toFixed(3)).join(' ');
    const under = l => l.every(b => [b.y, b.Y].every(n => bags.y + b.Z * IN <= inside(bags.s + n * IN) + .035)), most = truck || !bags ? null : [...packs].reverse().find(under), best = most && ((rows?.(most.length) || []).find(under) || most); if (best) keep('bags', C.alone({ a: things(bags, best) }, n, { through: .72 }).a);
    const store = m.volt ? P.pack : P.tank; if (store?.length) keep('store', only(store, few, rgb(m.volt ? '#6cb0ff' : '#ffb347')));
    // What hangs lowest under a car with an engine, a little brighter than the rest: the page shows it above the curb
    if (!m.volt && P.exhaust?.length) { const o = only(P.exhaust, few); for (let i = 0; i < o.px.length; i++) o.px[i] = Math.min(255, o.px[i] * 1.9); keep('low', o); }
    const hitch = P.hitch?.length ? bounds(P.hitch) : null, st = store?.length ? bounds(store) : null, five = v => +v.toFixed(3), leg = (hip, len) => { if (!hip || !len) return null; const d = len * IN - .254, y = hip.y - cab.floor - .09, x = Math.sqrt(Math.max(.04, d * d - y * y)); return [hip.x + x / d * .254, hip.y + y / d * .254, hip.x - x, hip.y - y].map(five); }, head = (hip, len) => { if (!hip || !len) return null; const d = len * IN - .1016; return [hip.x, hip.y, hip.x + d * .139, hip.y + d * .99].map(five); };
    const low = Object.entries(P).filter(([k, l]) => l.length && !['gap', 'port'].includes(k)).map(([k, l]) => [k, bounds(l).min.y]).sort((a, b) => a[1] - b[1])[0];
    return { parts, view: { L: five(S.body.L), H: five(S.body.H), ax: [f.arch.x, f.arch.y, f.arch.z].map(five), floor: five(cab.floor), hip: [cab.one, cab.two].map(v => v && [five(v.x), five(v.y)]), legF: leg(cab.one, m.legF), leg: leg(cab.two, m.legR), head: head(cab.two, m.headR), trunk: bags && [bags.s, bags.e, bags.y, bags.y + bags.H].map(five), ...(best && { bags: best.length, seen: seen(best) }), ...(bags && !truck && { lid: Array.from({ length: 13 }, (_, i) => { const u = mix(bags.s, bags.e, i / 12); return [five(u), five(Math.max(bags.y + .1, inside(u)))]; }) }), ...(truck && { bed: [f.bed[0], f.bed[1], f.top(f.bed[0] + .1)].map(five) }), store: st && [st.min.x, st.max.x, st.min.y, st.max.y].map(five), hitch: hitch && [five(hitch.max.x), five((hitch.min.y + hitch.max.y) / 2)] }, say: { ...say, spare: five(cab.spare), low: low && [low[0], +(low[1] / IN).toFixed(1)], gap: bags && cab.two ? five(bags.s - cab.two.x - .27) : null } };
  }
  // How many of them can be seen from the side: at least a quarter of each, with those nearer to us in front of it
  const seen = l => l.filter(b => { let n = 0; for (let i = 0; i < 100; i++) { const y = mix(b.y, b.Y, (i % 10 + .5) / 10), z = mix(b.z, b.Z, (Math.floor(i / 10) + .5) / 10); if (!l.some(o => o !== b && o.x > b.x + 1 && y > o.y && y < o.Y && z > o.z && z < o.Z)) n++; } return n > 24; }).length;
  // The pieces beside each other on one picture
  function lay({ car, ...rest }) {
    const list = Object.entries(rest).sort((a, b) => b[1].cut[3] - a[1].cut[3]), at = { car: [0, 0, ...car.cut.slice(2), ...car.cut.slice(0, 2)] }, W = car.cut[2]; let x = 0, y = car.cut[3] + 2, row = 0; for (const [n, { cut }] of list) { if (x + cut[2] > W) { x = 0; y += row + 2; row = 0; } at[n] = [x, y, cut[2], cut[3], cut[0], cut[1]]; x += cut[2] + 2; row = Math.max(row, cut[3]); }
    const c = S.canvas(W, y + row), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); for (const [n, { cut, px }] of Object.entries({ car, ...rest })) g.drawImage(S.picture(px, cut[2], cut[3]), at[n][0], at[n][1]); return { canvas: c, at };
  }
  // The edge of the body without its wheels, wipers and antenna, for a second car that stands behind the first: corners in steps of 2 mm from the middle of the car and up from the ground
  function line() {
    const f = S.body.frame, on = new Uint8Array(w * h), px = new Uint8Array(w * h * 4), old = [], gl = S.gl, mine = new Set(S.skins.filter(o => { const s = new T.Box3().setFromObject(o).getSize(V()); return s.x > 1; })); scene.traverse(o => { if (!o.isMesh) return; old.push([o, o.visible, o.material]); if (mine.has(o)) { o.material = S.white; for (let p = o; p; p = p.parent) p.visible = true; } else o.visible = false; }); const was = gl.toneMapping; gl.toneMapping = T.NoToneMapping; gl.render(scene, cam); gl.toneMapping = was;
    const g = gl.getContext(); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); old.forEach(([o, v, m]) => { o.visible = v; o.material = m; }); const { x: a0, y: a1, z: R, w: r } = f.arch;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x + .5 - w / 2) / K, Y = (y + .5) / K - LOW; on[(h - 1 - y) * w + x] = px[(y * w + x) * 4] > 127 && Math.min(Math.hypot(X - a0, Y - R), Math.hypot(X - a1, Y - R)) > r; }
    const l = See.trace(on, w, h); return Array.from({ length: l.length / 2 }, (_, i) => [Math.round((l[i * 2] + .5 - w / 2) / K * 500), Math.round(((h - l[i * 2 + 1] - .5) / K - LOW) * 500)]).flat();
  }
  return { aim, sheet, lay, trunk, line, get K() { return K; }, LOW };
};
