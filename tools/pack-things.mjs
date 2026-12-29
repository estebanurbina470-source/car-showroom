// Makes pictures/things.json small: node tools/pack-things.mjs <things.json as the models' own tool wrote it> [pictures/things.json]
// The file holds the seats and the things for "Will it fit my life?" as triangles. A walk over each surface puts every triangle beside the one before it, so a triangle needs one number for the shared edge and one for its third corner,
// and each corner is told as the small step from where its neighbours suggest it to be. All of it is text, because hosts pack text on its way to the visitor. js/trunk.js reads it back.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const [from, to = new URL('../pictures/things.json', import.meta.url).pathname] = process.argv.slice(2), d = JSON.parse(readFileSync(from, 'utf8'));
if (Object.values(d.models).some(m => m.x)) throw new Error('This file is packed already. Give the one with `b` in every model.');
const STEP = 16, B = 63; // a corner moves by at most half of 1/2048 of the model's own size; a direction keeps 127 steps in each of two numbers
const zz = v => v < 0 ? -2 * v - 1 : 2 * v, ch = v => { const c = v + 35; return String.fromCharCode(c >= 92 ? c + 1 : c); };
const oct = ([x, y, z]) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let u = x / s, v = y / s; if (z < 0) [u, v] = [(1 - Math.abs(v)) * (u >= 0 ? 1 : -1), (1 - Math.abs(u)) * (v >= 0 ? 1 : -1)]; return [Math.round(u * B), Math.round(v * B)]; };

// The triangles of one material, each beside the last one, or beside one of the 60 before it, or anywhere. [how, its corners]: how is the shared edge (0 to 2), 3 for a new start, or 4 + 3 × (how many back) + the edge
function walk(I, at, count, seen) {
  const n = count / 3, E = new Map(), tri = t => [I[at + t * 3], I[at + t * 3 + 1], I[at + t * 3 + 2]], key = (a, b) => a * 65536 + b, done = new Uint8Array(n), out = []; let s = 0, prev = null, past = [];
  for (let t = 0; t < n; t++) { const v = tri(t); for (let j = 0; j < 3; j++) { const k = key(v[j], v[(j + 1) % 3]); (E.get(k) || E.set(k, []).get(k)).push(t); } }
  // The best triangle across an edge of `v`: one whose third corner is known already, and then the one with the fewest free neighbours
  const next = v => { let best = null; for (let e = 0; e < 3; e++) { const a = v[(e + 1) % 3], b = v[e]; for (const t of E.get(key(a, b)) || []) if (!done[t]) { const w = tri(t), x = w.find(q => q !== a && q !== b) ?? a, score = (seen.has(x) ? 0 : 4) + w.filter((q, j) => (E.get(key(w[(j + 1) % 3], q)) || []).some(o => !done[o])).length; if (!best || score < best.score) best = { score, e, t, v: [a, b, x] }; } } return best; };
  for (let left = n; left; left--) {
    let how = 3, b = prev && next(prev); if (b) how = b.e;
    for (let k = past.length - 2, back = 1; !b && k >= 0 && back < 60; k--, back++) { b = next(past[k]); if (b) how = 4 + back * 3 + b.e; }
    if (!b) { while (done[s]) s++; b = { t: s, v: tri(s) }; }
    done[b.t] = 1; prev = b.v; out.push([how, prev]); prev.forEach(q => seen.add(q)); past.push(prev); if (past.length > 200) past = past.slice(-80);
  }
  return out;
}

const models = {}; let triangles = 0;
for (const [id, m] of Object.entries(d.models)) {
  const b = Buffer.from(m.b, 'base64'), cut = (a, z) => b.buffer.slice(b.byteOffset + a, b.byteOffset + z), P = new Int16Array(cut(0, m.n * 6)), N = new Int8Array(cut(m.n * 6, m.n * 10)), I = new Uint16Array(cut(m.n * 10, m.n * 10 + m.t * 6)), seen = new Set(), no = new Map(), src = [], guess = [];
  let how = '', x = '', hi = 0;
  for (const [, a, c] of m.g) { let past = []; for (const [k, v] of walk(I, a, c, seen)) { how += ch(k); const near = k === 3 ? null : past.at(k < 3 ? -1 : -1 - Math.floor((k - 4) / 3)), e = k < 3 ? k : (k - 4) % 3;
    for (let j = k === 3 ? 0 : 2; j < 3; j++) { if (no.has(v[j])) x += ch(hi - no.get(v[j])); else { no.set(v[j], hi++); src.push(v[j]); guess.push(near && [no.get(v[0]), no.get(v[1]), no.get(near[(e + 2) % 3])]); x += ch(0); } } past.push(v); } }
  const q = Array.from(P, v => Math.round(v / STEP)), at = (i, j) => q[src[i] * 3 + j], dir = i => oct(N.subarray(src[i] * 4, src[i] * 4 + 3)), dim = i => Math.round(N[src[i] * 4 + 3] / 4), p = ['', '', ''], u = ['', '']; let s = '';
  src.forEach((_, i) => { const g = guess[i], by = g ? g[1] : i - 1; for (let j = 0; j < 3; j++) p[j] += ch(zz(at(i, j) - (g ? at(g[0], j) + at(g[1], j) - at(g[2], j) : i ? at(i - 1, j) : 0)));
    const o = dir(i), w = by >= 0 ? dir(by) : [0, 0]; for (let j = 0; j < 2; j++) u[j] += ch(zz(o[j] - w[j])); s += ch(zz(dim(i) - (by >= 0 ? dim(by) : 0))); });
  models[id] = { n: hi, s: +(m.s * STEP).toPrecision(8), g: m.g, h: how, x, p, u, a: s }; triangles += m.t;
}
const out = JSON.stringify({ materials: d.materials, models }); writeFileSync(to, out);
const kb = s => `${Math.round(gzipSync(s, { level: 9 }).length / 1024)} KB`; console.log(`${Object.keys(models).length} models, ${triangles} triangles: ${kb(readFileSync(from))} on the way before, ${kb(out)} now`);
