// Will it fit? The rules: what goes into a trunk or a bed, how it lies there, and the words for the answer. Sizes are in inches.
// Shared by tools/fit-page.mjs, which writes the page, js/fit.js, where a visitor loads a car, and js/trunk.js, which draws it.
// A place in a trunk is { x, y, z } to { X, Y, Z }: x across the car, y from the front towards the tailgate, z up.
globalThis.Load = (() => {
  const ROOM = 2, IN_ALL = 9, HUMP = 9, THROUGH = 11, sum = l => l.reduce((a, b) => a + b, 0), list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`, cap = t => t[0].toUpperCase() + t.slice(1), inch = n => `${+n.toFixed(1)}`;
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

  // The ways to turn a thing. One that has to stay upright only turns on the floor.
  const turns = t => { const [a, b, c] = t.d, all = t.up ? [[a, b, c], [b, a, c]] : [[a, b, c], [b, a, c], [a, c, b], [c, a, b], [b, c, a], [c, b, a]]; return all.filter((o, i) => all.findIndex(p => p.join() === o.join()) === i); };
  const big = t => t.d[0] * t.d[1] * t.d[2], hits = (a, b) => a.x < b.X - .01 && a.X > b.x + .01 && a.y < b.Y - .01 && a.Y > b.y + .01 && a.z < b.Z - .01 && a.Z > b.z + .01;

  // A bag lying slantwise ("bar"), seen from above: its middle, its long direction and half its sizes. `turn` is the angle from straight across the car.
  const bar = b => { const r = b.turn * Math.PI / 180; return { cx: (b.x + b.X) / 2, cy: (b.y + b.Y) / 2, ux: Math.cos(r), uy: Math.sin(r), l: b.t.d[0] / 2, w: b.t.d[1] / 2 }; };
  const over = (b, q) => { const { cx, cy, ux, uy, l, w } = q.bar, hx = (b.X - b.x) / 2, hy = (b.Y - b.y) / 2, dx = b.x + hx - cx, dy = b.y + hy - cy; return Math.abs(dx) < hx + ux * l + uy * w - .05 && Math.abs(dy) < hy + uy * l + ux * w - .05 && Math.abs(dx * ux + dy * uy) < l + hx * ux + hy * uy - .05 && Math.abs(dy * ux - dx * uy) < w + hx * uy + hy * ux - .05; };
  // How much of a box stands on it, from 0 to 1. Nothing when its middle hangs over the side.
  const rests = (b, q) => { const { cx, cy, ux, uy, l, w } = q.bar, on = (x, y) => Math.abs((x - cx) * ux + (y - cy) * uy) < l && Math.abs((y - cy) * ux - (x - cx) * uy) < w; if (!on((b.x + b.X) / 2, (b.y + b.Y) / 2)) return 0; let n = 0; for (let i = .5; i < 7; i++) for (let j = .5; j < 7; j++) n += on(b.x + (b.X - b.x) * i / 7, b.y + (b.Y - b.y) * j / 7); return n / 49; };

  // HUMP is how high the wheel housings of a bed are, and THROUGH how high the opening behind the folded seat of a sedan is, where only long flat things go through. Both are our guess, on the safe side.

  // Puts boxes into a space, or gives null. `walls` are the seats that stay up, `bars` the bags that lie there slantwise already. `lean` is how much shorter the space gets above 20 inches, and `from` whether that is at the seats.
  function pack(items, { L, W, H, walls = [], lean = 0, bars = [] }, tries = 90) {
    if (!items.length) return [];
    const wall = sum(walls.map(b => Math.max(0, Math.min(W, b.X) - Math.max(0, b.x)) * Math.max(0, Math.min(L, b.Y) - Math.max(0, b.y)) * H)) + sum(bars.map(b => big(b.t)));
    if (sum(items.map(big)) > L * W * H - wall + 1) return null; for (const b of bars) b.bar ??= bar(b);
    let seed = 7, best = null, low = 1e9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, n = items.length;
    const by = [(p, q) => big(q) - big(p), (p, q) => (p.top || 0) - (q.top || 0) || q.d[0] - p.d[0], (p, q) => q.d[0] * q.d[1] - p.d[0] * p.d[1], (p, q) => q.d[1] - p.d[1]];
    const most = n === 1 ? 2 : Math.min(tries, 24 * n);
    for (let k = 0; k < most; k++) {
      const order = k < 4 ? [...items].sort(by[k]) : items.map(t => [rnd() - (k % 2 ? big(t) / 40000 : 0), t]).sort((a, b) => a[0] - b[0]).map(p => p[1]), put = []; let whole = true;
      const at = [[0, 0, 0], ...walls.flatMap(b => [[0, Math.max(0, b.Y), 0], [Math.max(0, b.x), Math.max(0, b.Y), 0]])];
      for (const t of order) {
        let pick = null, cost = 1e9;
        for (const o of turns(t)) for (const [x, y, z] of bars.length ? [...at, ...beside(bars, o, L, W)] : at) {
          const b = { t, x, y, z, X: x + o[0], Y: y + o[1], Z: z + o[2] };
          if (b.X > W + .01 || b.Z > H + .01 || b.Y > L - (b.Z > 20 ? lean : 0) + .01 || walls.some(w => hits(b, w)) || put.some(p => hits(b, p)) || bars.some(q => b.z < q.Z - .01 && b.Z > q.z + .01 && over(b, q))) continue;
          if (z > 0) { // It has to rest on something flat, and not on a crate
            let on = 0, bad = false; for (const p of put) if (Math.abs(p.Z - z) < .05) { const s = Math.max(0, Math.min(b.X, p.X) - Math.max(x, p.x)) * Math.max(0, Math.min(b.Y, p.Y) - Math.max(y, p.y)); if (s > 0 && p.t.top) bad = true; on += s; }
            if (bad || on < o[0] * o[1] * .7 && !bars.some(q => Math.abs(q.Z - z) < .05 && rests(b, q) > .5)) continue;
          }
          const c = z * 3 + b.Z * 1.2 + b.Y + b.X * .35 + (k > 3 ? rnd() * 14 : 0); if (c < cost) { cost = c; pick = b; }
        }
        if (!pick) { whole = false; break; }
        put.push(pick); const { x, y, z, X, Y, Z } = pick; at.push([X, y, z], [x, Y, z], [x, y, Z], [X, 0, 0], [0, Y, 0]); for (const p of put) at.push([X, p.y, 0], [p.x, Y, 0], [X, p.Y, 0], [p.X, Y, 0]);
      }
      if (!whole) continue;
      const s = Math.max(...put.map(b => b.Z)) * 2 + Math.max(...put.map(b => b.Y)); if (s < low) { low = s; best = put; } if (k > 24) break;
    }
    return best;
  }
  // Where a box can stand with bags lying slantwise: in the other corners, against the sides, and on top of the bags.
  const beside = (bars, o, L, W) => { const r = W - o[0], e = L - o[1], q = bars.at(-1), out = [[r, 0, 0], [0, e, 0], [r, e, 0]]; for (const k of [.2, .35, .5]) out.push([r * k, 0, 0], [r, e * k, 0], [r * (1 - k), e, 0], [0, e * (1 - k), 0]); for (const k of [-.5, 0, .5]) { const x = q.bar.cx + q.bar.ux * q.bar.l * k - o[0] / 2, y = q.bar.cy + q.bar.uy * q.bar.l * k - o[1] / 2; out.push([Math.min(r, Math.max(0, x)), Math.min(e, Math.max(0, y)), q.Z]); } return out.filter(p => p[0] >= 0 && p[1] >= 0); };
  // The angle at which a long bag lies slantwise on a floor, from straight across to straight along. Null when it can't.
  const slant = (L, W, long, wide) => { for (let a = 0; a <= 90; a++) { const r = a * Math.PI / 180; if (long * Math.sin(r) + wide * Math.cos(r) <= L && long * Math.cos(r) + wide * Math.sin(r) <= W) return a; } return null; };

  // One try with a certain space. Long bags that go in neither way lie slantwise at the bottom, or across the wide part by the tailgate, and the rest goes on top or beside.
  function stow(items, s, tries) {
    const all = pack(items, s, tries); if (all) return { put: all };
    const long = items.filter(t => t.d[1] <= 17 && t.d[0] > Math.min(s.L, s.W)), rest = items.filter(t => !long.includes(t)); if (!long.length) return null;
    const h = sum(long.map(t => t.d[2])), deep = Math.max(...long.map(t => t.d[1])), far = Math.max(...long.map(t => t.d[0])), lay = (turn, z) => long.map(t => { const b = { t, turn, x: 0, X: s.W, y: 0, Y: s.L, z, Z: z + t.d[2] }; b.bar = bar(b); z = b.Z; return b; });
    // On top of the rest, from the lowest height at which they lie free. `z` is where they lie without it.
    const above = (turn, z) => { const p = pack(rest, s, tries); if (!p) return null; const low = Math.max(z, ...p.filter(b => over(b, lay(turn, 0)[0])).map(b => b.t.top ? 99 : b.Z)); return low + h <= s.H + .01 ? [...p, ...lay(turn, low)] : null; };
    // In a bed they lie on top of the wheel housings, where it is wider.
    if (s.over) { const a = slant(s.L, s.over, far, deep); if (a != null && HUMP + h <= s.H) { let put = rest.length ? above(a, HUMP) : lay(a, HUMP); if (!put) { const l = lay(a, HUMP), p = pack(rest, { ...s, bars: l }, tries); put = p && [...l, ...p]; } if (put) return { guess: 1, put }; } }
    const free = (s.walls || []).length ? null : slant(s.L, s.W, far, deep);
    if (free != null && h <= s.H) { const l = lay(free, 0), p = pack(rest, { ...s, bars: l }, tries); if (p) return { put: [...l, ...p] }; const put = above(free, 0); if (put) return { put }; }
    // Behind the wheel arches a trunk is wider than between them. How far that part reaches is our guess, so the answer says "should".
    if (s.wide && !(s.walls || []).length && long.every(t => t.d[0] <= s.wide && t.d[1] <= 11) && h <= s.H) { const p = pack(rest, { ...s, L: s.L - deep, lean: 0 }, tries); if (p) { let z = 0; return { guess: 1, put: [...p, ...long.map(t => { const b = { t, turn: 0, x: 0, X: s.W, y: s.L - deep, Y: s.L, z, Z: z + t.d[2] }; z = b.Z; return b; })] }; } }
    return null;
  }

  // Trunks nobody has measured: from the smallest to the largest among the measured ones of the same kind. `share` makes the small end smaller for a car with less volume than any of them.
  function guesses(cars) {
    const out = {}; for (const k of new Set(cars.map(c => c.kind))) {
      const l = cars.filter(c => c.kind === k && c.kind !== 'bed'), of = (f, m) => { const v = l.map(f).filter(x => x != null); return v.length ? m(...v) : null; }, both = f => [of(f, (...v) => v.length > 1 ? Math.min(...v) : v[0] * .95), of(f, Math.max)]; if (!l.length) continue;
      const cu = both(c => c.L && c.W ? c.cu : null); out[k] = { L: both(c => c.L), W: both(c => c.W), H: both(c => c.H), L3: both(c => c.L3), cu };
    }
    return out;
  }
  // The sizes to pack with: small and large end. They are the same where a car was measured.
  function space(c, G) {
    if (c.kind === 'bed') return { lo: { L: c.L, W: c.W, H: c.H + 20, over: c.wide }, hi: null, est: [] }; // Loads may stand out above the rails
    const g = G[c.kind], share = g.cu[0] && c.cu ? Math.min(1, (c.cu / g.cu[0]) ** (1 / 3)) : 1, lo = {}, hi = {}, est = [];
    for (const k of ['L', 'W', 'H', 'L3']) { if (c[k] != null) lo[k] = hi[k] = c[k]; else if (g[k][0] != null && (k !== 'L3' || c.rows > 2)) { lo[k] = g[k][0] * share; hi[k] = g[k][1]; if (k !== 'L3') est.push(k); } }
    // Folding the back seat adds at least 31 inches in every car that was measured both ways.
    for (const s of [lo, hi]) s.down = c.down ?? s.L + (s === lo ? 31 : 36); lo.wide = hi.wide = c.wide;
    return { lo, hi: est.length ? hi : null, est, folds: c.down == null };
  }

  // Which seats have to stay up. A back seat folds in two parts: the smaller one seats one person, the larger one two.
  const folds = back => back <= 0 ? [0, .4, .6, 1] : back === 1 ? [0, .4, .6] : back === 2 ? [0, .4] : [0], RANK = { empty: 0, fits: 1, tight: 2, likely: 3, fold: 4, unsure: 6, no: 7 };

  // The answer for one car. `bag` is [thing, how many] pairs, `who` the number of people, `kids` how many of them sit in a child seat.
  function judge(c, bag, who, kids, G, tries) {
    const items = bag.flatMap(([t, n]) => t.each ? Array.from({ length: n * t.each }, () => t) : Array(n).fill(t)), S = space(c, G), out = { c, items, who, kids, est: S.est.length > 0, fold: 0 };
    if (who > c.seats) return Object.assign(out, { state: 'no', full: true, rank: 9, put: [], left: [], box: S.lo });
    const bed = c.kind === 'bed', third = !bed && c.rows > 2 && who > 5, back = bed ? 0 : who - 2, H = s => ({ lean: bed ? 0 : 2 });
    out.third = third;
    const spaceFor = (s, f, m) => { // m: the room to spare that we ask for on every side
      const L = third ? s.L3 : s.L, long = f ? s.down - s.L : 0, up = f && f < 1 ? [{ x: s.W * f - m / 2, X: s.W + 9, y: -9, Y: long, z: -1, Z: 99 }] : []; if (f && c.kind === 'sedan') up.push({ x: -9, X: s.W + 9, y: -9, Y: long, z: THROUGH, Z: 99 });
      return { L: L + long - m, W: s.W - m, H: s.H - (bed ? 0 : m), wide: f || m ? 0 : s.wide, over: m ? 0 : s.over, lean: bed || f ? 0 : Math.max(m ? 2 : 0, (third ? c.lean3 : c.lean) || 0), walls: up, back: long };
    };
    const done = (state, r, s, f) => Object.assign(out, { state, fold: f, soft: !!(f && S.folds), put: r?.put || [], left: [], box: { L: third ? s.L3 : s.L, W: s.W, H: bed ? c.H : s.H, back: f ? s.down - s.L : 0, down: s.down }, guess: r?.guess, rank: RANK[state] + (f === 1 ? .9 : f ? f : 0) + (out.est ? .05 : 0) });
    if (!items.length) return done('empty', { put: [] }, S.lo, 0);
    const shown = c.shown && items.length <= c.shown.n && items.every(t => t.id === c.shown.id);
    const across = () => ({ put: items.map((t, i) => ({ t, turn: 0, x: 0, X: S.lo.W, y: S.lo.L - 10 * (1 + (i >> 1)), Y: S.lo.L - 10 * (i >> 1), z: i % 2 * t.d[2], Z: (i % 2 + 1) * t.d[2] })) });
    if (!S.est.length || bed) {
      for (const f of bed || third ? [0] : folds(back)) {
        if (f && shown) return Object.assign(done('likely', across(), S.lo, 0), { shown: c.shown });
        let r = stow(items, spaceFor(S.lo, f, ROOM), tries); if (r) return done(f ? 'fold' : r.guess ? 'likely' : 'fits', r, S.lo, f);
        r = stow(items, spaceFor(S.lo, f, 0), tries); if (r) return done(f ? 'fold' : r.guess ? 'likely' : 'tight', r, S.lo, f);
      }
      // Nobody has measured the floor with the seats down: maybe on the large end of what other cars give
      if (S.folds && !bed && !third) { const s = { ...S.lo, down: S.lo.L + 36 }; for (const f of folds(back)) if (f) { const r = stow(items, spaceFor(s, f, 0), tries); if (r) return Object.assign(done('unsure', r, s, f), { flat: 1 }); } }
    } else {
      if (shown && !third) return Object.assign(done('likely', across(), S.lo, 0), { shown: c.shown });
      for (const f of third ? [0] : folds(back)) { const r = stow(items, spaceFor(S.lo, f, 0), tries); if (r) return done(f ? 'fold' : 'likely', r, S.lo, f); }
      for (const f of third ? [0] : folds(back)) { const r = stow(items, spaceFor(S.hi, f, 0), tries); if (r) return done('unsure', r, S.hi, f); }
    }
    // The maker shows more bags in it than we are asked for, and the rest takes less room than the others would
    if (c.shown && !third && items.filter(t => t.id === c.shown.id).length && sum(items.map(big)) <= c.shown.n * big(items.find(t => t.id === c.shown.id)) && items.every(t => t.id === c.shown.id || stow([t], spaceFor(S.lo, 0, 0), 6))) { const own = items.filter(t => t.id === c.shown.id), rest = items.filter(t => t.id !== c.shown.id); const p = pack(rest, spaceFor(S.lo, 0, 0), tries); if (p) { const top = Math.max(0, ...p.map(b => b.Z)); if (own.length <= 2 || top < 1) return Object.assign(done('unsure', { put: [...p, ...own.map((t, i) => ({ t, turn: 0, x: 0, X: S.lo.W, y: S.lo.L - 10, Y: S.lo.L, z: i * t.d[2], Z: (i + 1) * t.d[2] }))] }, S.lo, 0), { shown: c.shown }); } }
    // Something stays out: as few things as possible, and the smallest of those.
    const s = S.hi || S.lo, f = bed || third ? 0 : folds(back).at(-1), sp = spaceFor(s, f, 0), one = items.filter(t => stow([t], sp, 6)), left = items.filter(t => !one.includes(t)), go = l => l.length ? stow(l, sp, Math.min(40, tries || 40)) : { put: [] };
    const kinds = [...new Set(one)].sort((p, q) => big(p) - big(q)), less = (l, k) => { const i = l.indexOf(k); return i < 0 ? null : l.filter((t, j) => j !== i); }; let rest = one, r = left.length ? go(one) : null;
    if (!r) for (const k of kinds) if (r = go(less(one, k))) { rest = less(one, k); left.push(k); break; }
    if (!r) for (const [k, m] of kinds.flatMap((k, i) => kinds.slice(i).map(m => [k, m])).sort((p, q) => big(p[0]) + big(p[1]) - big(q[0]) - big(q[1]))) { const l = less(less(one, k), m); if (l && (r = go(l))) { rest = l; left.push(k, m); break; } }
    if (!r) { rest = [...one].sort((p, q) => big(p) - big(q)); left.push(rest.pop(), rest.pop()); while (rest.length && !(r = go(rest))) left.push(rest.pop()); }
    let g = f; for (const q of bed || third ? [0] : folds(back)) { const t = rest.length ? stow(rest, spaceFor(s, q, 0), tries) : { put: [] }; if (t) { r = t; g = q; break; } } // fold no more than what goes in needs
    done('no', r, s, g); out.left = left.filter(Boolean); return out;
  }

  // Names of what stays out: "the large crate", "two suitcases".
  const named = (l, all = l) => { const n = new Map(); for (const t of l) n.set(t, (n.get(t) || 0) + 1); return list([...n].map(([t, k]) => { const of = all.filter(q => q === t).length, w = WORDS[k] || k; if (t.each) return k === of && k === t.each ? `the ${t.one}` : `${w} ${k > 1 ? 'tires' : 'tire'}`; return of === 1 ? `the ${t.one}` : `${k === of ? 'the ' : ''}${w} ${k > 1 ? t.many : t.one}`; })); };
  // A car with three rows has its last one down unless more than five people ride along: `low`.
  const FOLDED = { .4: 'one back seat folded', .6: 'two back seats folded', 1: 'the back seat folded' }, LOW = { 0: 'the third row folded', .4: 'the third row and one middle seat folded', .6: 'the third row and two middle seats folded', 1: 'both back rows folded' };
  const lowered = r => low(r) ? { 0: 'third row down', .4: 'third row and one seat down', .6: 'third row and two seats down', 1: 'both back rows down' }[r.fold] : FOLDED[r.fold].replace(' folded', ' down').replace('the back', 'back');
  const low = r => r.c.rows > 2 && r.c.kind !== 'bed' && !r.third && !r.full, folded = r => (low(r) ? LOW : FOLDED)[r.fold];
  // The answer in words: a short one for the list, a heading and a sentence for the car on show.
  function say(r) {
    const { c, state, items, fold, est, left, box, third, put } = r, bed = c.kind === 'bed', down = low(r), where = bed ? 'in the bed' : third ? 'behind the third row' : down ? 'behind the second row, with the third one folded' : 'behind the back seat', room = t => `${cap(where)}${down ? ' and' : ', with'} ${t}`, brief = t => down ? `${t}, third row down` : t;
    if (r.full) return { short: `${WORDS[c.seats] ? cap(WORDS[c.seats]) : c.seats} seats`, head: 'Not enough seats.', more: `This one seats ${WORDS[c.seats] || c.seats}.` };
    if (state === 'empty') return { short: 'Empty', head: bed ? 'An empty bed.' : 'An empty trunk.', more: 'Pick something to load.' };
    const tall = bed && put.length ? Math.max(...put.map(b => b.Z)) : 0, over = tall > c.H + 1, strap = bed ? over ? ` It stands ${inch(tall - c.H)} inches above the rails, so tie it down.` : ' It lies in the open, so tie it down.' : '';
    const flat = put.filter(b => b.turn == null), spare = flat.length === put.length ? box.L + box.back - Math.max(0, ...flat.map(b => b.Y)) : null, free = spare >= 3 && !fold ? ` ${Math.floor(spare)} inches of floor stay free.` : '';
    if (state === 'fits') return { short: brief('Fits'), head: 'It all fits.', more: `${room('room to spare')}.${bed ? strap : free}` };
    if (state === 'tight') return { short: brief('Just fits'), head: 'It fits, just.', more: `${room(`less than ${ROOM} inches to spare`)}. Try it before you buy.${strap}` };
    if (state === 'likely') return { short: brief('Should fit'), head: 'It should all fit.', more: r.shown ? r.shown.say : r.guess && !est ? bed ? 'Long bags lie slantwise over the wheel housings.' + strap : `Long bags go across, by the tailgate, where the trunk is ${inch(c.wide)} inches wide.` : `${cap(where)}. This trunk is an estimate, so try it before you buy.` };
    if (state === 'fold') return { short: `Fits, ${lowered(r)}`, head: est || r.soft ? `It should fit with ${folded(r)}.` : `It fits with ${folded(r)}.`, more: fold === 1 ? 'Nobody can sit in back then.' : `${r.who > 2 ? `Room for the ${WORDS[r.who]} of you is left.` : 'Someone can still sit in back.'}` };
    if (state === 'unsure') return { short: 'We can’t tell', head: 'We can’t tell.', more: `${r.flat ? 'Nobody has published how long the floor is with a seat folded' : r.shown ? `${r.shown.say} With more than that, nobody says` : 'Nobody has published the size of this trunk'}, and it would be close. Bring your things to the test drive.`, why: r.flat ? 'Its floor with a seat folded isn’t published.' : r.shown ? r.shown.say : 'The size of its trunk isn’t published.' };
    const it = named(left, items), one = left.length === 1, whole = left.length === items.length;
    return { short: whole ? one ? 'Doesn’t fit' : 'None of it fits' : `All but ${it}`, head: whole ? one ? 'It doesn’t fit.' : 'None of it fits.' : `All but ${it}.`, more: whole ? `${cap(one && !left[0].each ? `${it} is too big` : `${it} are too big`)} for this ${bed ? 'bed' : 'trunk'}${bed || third || fold !== 1 ? r.who > 2 && !bed ? ` with ${WORDS[r.who]} on board` : '' : ', even with the seats folded'}.` : `Everything else goes in${fold || down ? ` with ${folded(r)}` : ''}.` };
  }

  // The trunk from above, to one scale for every car: the front of the car is on the left.
  function plan(r, { k = 2, span = 84, tall = 72, label = '' } = {}) {
    const { c, put, box, fold } = r, bed = c.kind === 'bed', x = v => +(v * k).toFixed(1), back = box.back || 0, L = box.L + back, W = box.W, side = 5.5, y0 = (tall - W) / 2, x0 = 13, q = [];
    const rect = (a, b, w, h, cls, rx = 2, more = '') => `<rect x="${x(a)}" y="${x(b)}" width="${x(w)}" height="${x(h)}" rx="${rx}"${cls ? ` class="${cls}"` : ''}${more}/>`;
    q.push(rect(x0 - (bed ? 1 : 0), y0 - side, L + (bed ? 2 : 1), W + side * 2, r.est ? 'o e' : 'o', 6));
    if (bed) { const m = Math.min(L * .5, 36), a = x0 + L * .32; for (const s of [y0 - side, y0 + W]) q.push(rect(a, s, m, side, 'w', 4)); q.push(rect(0, y0 - side, 10, W + side * 2, 's', 5)); }
    else {
      for (const s of [y0 - side, y0 + W]) q.push(rect(x0 + back, s, box.L * .6, side, 'w', 4));
      const seat = (a, b, down) => down ? rect(x0, y0 - side + a * (W + side * 2) + .6, back - 1, (b - a) * (W + side * 2) - 1.2, 'f', 5) : rect(x0 + back - 11, y0 - side + a * (W + side * 2) + .6, 10, (b - a) * (W + side * 2) - 1.2, 's', 5);
      q.push(...(fold === 1 ? [seat(0, .4, 1), seat(.4, 1, 1)] : fold === .6 ? [seat(0, .6, 1), seat(.6, 1)] : fold ? [seat(0, .4, 1), seat(.4, 1)] : [seat(0, .4), seat(.4, 1)]));
    }
    for (const b of [...put].sort((p, s) => p.Z - s.Z)) {
      const col = ` style="fill:${b.t.color || '#c9a87c'}"`;
      if (b.turn != null) q.push(`<g transform="translate(${x(x0 + (b.y + b.Y) / 2)} ${x(y0 + W / 2)}) rotate(${90 - b.turn})">${rect(-b.t.d[0] / 2, -b.t.d[1] / 2, b.t.d[0], b.t.d[1], 't', 4, col)}</g>`);
      else q.push(rect(x0 + b.y + .3, y0 + b.x + .3, b.Y - b.y - .6, b.X - b.x - .6, 't', 3, col));
    }
    return `<svg class="plan" viewBox="0 0 ${x(span + 14)} ${x(tall)}"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}>${q.join('')}</svg>`;
  }

  // What each color in the drawing is. A thing that stays home has only an outline.
  const colors = r => { const n = new Map(); for (const t of r.items) n.set(t, (n.get(t) || 0) + 1); return n.size ? `<ul class="l-colors">${[...n].map(([t, k]) => { const out = r.left.includes(t); return `<li${out ? ' class="out"' : ''}><i style="--c:${t.color || '#c9a87c'}"></i>${esc(cap(t.each || k < 2 ? t.one : `${WORDS[k] || k} ${t.many}`))}${out ? r.left.filter(q => q === t).length < k ? ', not all' : ' stays home' : ''}</li>`; }).join('')}</ul>` : ''; };

  // The things themselves: their picture (a place in pictures/things.webp), how many, and a row for each kind that is in the trunk.
  const inches = d => d.map(v => +v.toFixed(1)).join(' × '), pic = i => i < 0 ? '<i class="any"></i>' : `<i style="--x:${i % 6};--y:${Math.floor(i / 6)}"></i>`;
  const counter = (n, one) => `<div class="l-n"><button type="button" data-by="-1" aria-label="One ${esc(one)} less">−</button><output>${n}</output><button type="button" data-by="1" aria-label="One more ${esc(one)}">+</button></div>`;
  const cart = (bag, at) => bag.map(([t, n]) => `<li data-id="${t.id}">${pic(at.indexOf(t.id))}<p><b>${esc(t.name)}</b><small>${inches(t.d)} in</small></p>${counter(n, t.one)}</li>`).join('');
  const crew = (who, kids) => `${who} ${who > 1 ? 'people' : 'person'}${kids ? `, ${kids} child seat${kids > 1 ? 's' : ''}` : ''}`;
  const anchors = (c, kids) => !kids ? '' : `${c.anchors ? `Child seat anchors: <b>${c.anchors}</b>. That is how easy the <a href="https://www.iihs.org/ratings/child-seat-anchors">Insurance Institute</a> finds them to use.` : 'The Insurance Institute has not rated its child seat anchors.'}${kids > 2 ? ' Three child seats side by side are tight in most cars, so try yours before you buy.' : ''}`;

  // Every car below the one on show, by its answer and then by price. The page has it for the load it opens with, and js/fit.js writes it again for each load.
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), usd = n => '$' + n.toLocaleString('en-US'), takes = r => ['empty', 'fits', 'tight', 'likely', 'fold'].includes(r.state);
  const GROUPS = [['Fits as it is', 'No seat has to be folded.', r => takes(r) && !r.fold && !low(r)], ['Fits with a seat folded', 'We fold only seats that nobody needs.', r => takes(r) && (r.fold || low(r))], ['Too close to call', 'It depends on inches that nobody has published.', r => r.state === 'unsure'], ['Something stays home', '', r => r.state === 'no' && !r.full], ['Not enough seats', '', r => r.full]];
  const card = (r, now, pic = plan(r)) => `<li><button type="button" class="l-card${r.state === 'no' ? ' no' : ''}" data-car="${r.c.id}"${now === r.c.id ? ' aria-current="true"' : ''}>${pic}<b>${esc(r.c.name)}</b><span>${usd(r.c.price)}</span><em>${esc(say(r).short)}</em></button></li>`;
  // Where nobody can tell for the car on show: the cheapest one that takes it all by its measured trunk, in a sentence. With estimates only, "should" says so.
  const sure = r => takes(r) && r.state !== 'tight' && r.state !== 'likely' && !r.est && !r.soft, instead = r => `The ${r.c.name} ${sure(r) ? 'takes' : 'should take'} it${r.fold || low(r) ? `, ${lowered(r)}` : ''}.`;
  const none = R => !R[0]?.items.length, count = R => { const n = R.filter(takes).length, all = R.length; return none(R) ? 'Nothing to load yet.' : n === all ? `All ${all} cars take it all.` : n ? `${n} of ${all} cars ${n === 1 ? 'takes' : 'take'} it all.` : `None of the ${all} takes it all.`; };
  // The cheapest that take it all, with their pictures. Where none does, the ones that leave the least at home.
  const few = (R, now, root) => { if (none(R)) return ''; const l = [...R].sort((a, b) => a.c.price - b.c.price), y = l.filter(takes); return (y.length ? y : l.filter(r => !r.full).sort((a, b) => a.left.length - b.left.length)).slice(0, 5).map(r => card(r, now, `<img src="${root}pictures/cars/${r.c.id}.webp" width="1100" height="630" alt="" loading="lazy">`)).join(''); };
  const order = R => none(R) ? `Tap a load. We check ${R.length} cars.` : R.some(takes) ? 'The cheapest first.' : 'These come closest.';
  const lists = (R, now) => { const l = [...R].sort((a, b) => a.c.price - b.c.price); if (!R[0]?.items.length) return `<ul class="l-cards">${l.map(r => card(r, now)).join('')}</ul>`; return GROUPS.map(([t, more, is]) => { const g = l.filter(is); return g.length ? `<div class="l-group${g.length < 3 ? ' l-some' : ''}"><h3>${t} <span>${g.length}</span></h3>${more ? `<p>${more}</p>` : ''}<ul class="l-cards">${g.map(r => card(r, now)).join('')}</ul></div>` : ''; }).join(''); };
  // The size of the trunk on show, and where it comes from.
  const cm = n => Math.round(n * 2.54), size = r => { const { c, box, est, third } = r, bed = c.kind === 'bed', v = [box.L, box.W, box.H]; if (r.full) return ''; const t = `${bed ? 'The bed' : third ? 'Behind the third row it' : low(r) ? 'With the third row folded, the trunk' : 'The trunk'} is ${est ? 'about ' : ''}${inch(v[0])} in deep, ${inch(v[1])} in wide and ${inch(v[2])} in ${bed ? 'to the rails' : 'high'} (${v.map(cm).join(' × ')} cm).`; return `${t} ${c.src ? `${est ? 'Partly measured' : 'Measured'}${c.of ? ` on ${esc(c.of)}` : ''}: <a href="${esc(c.src.url)}">${esc(c.src.name)}</a>.` : 'Nobody has published its size, so this comes from trunks like it.'}${c.note ? ` ${esc(c.note)}` : ''}`; };
  const boxIs = r => [r.c.kind === 'bed' ? 'This bed' : 'This trunk', r.full ? '' : `${r.est ? 'about ' : ''}${[r.box.L, r.box.W, r.box.H].map(inch).join(' × ')} in`];
  return { lists, few, order, count, colors, cart, counter, pic, inches, crew, anchors, boxIs, folded, takes, sure, instead, size, esc, pack, slant, judge, say, plan, guesses, space, turns, named, ROOM, MOST: IN_ALL, WORDS, FOLDED };
})();
