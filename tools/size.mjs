import { existsSync, readFileSync } from 'node:fs';
import '../js/facts.js';
import '../js/explore.js';
import '../js/versions.js';
import '../js/size.js';
import { pieces } from './pieces.mjs';

// "What do its numbers mean?" on a car's page: the car from its side on a dark stage, with its numbers on it. js/size.js writes the words and draws, tools/see-size.mjs made the pieces of the picture and data/size-view.json, which says where each of them is.
const { Versions: V, Explore: E, Size: S } = globalThis, json = f => { const u = new URL(`../${f}`, import.meta.url); return existsSync(u) ? JSON.parse(readFileSync(u, 'utf8')) : null; };
const VIEW = json('data/size-view.json');
const CURB = 'https://streetsillustrated.seattle.gov/design-standards/roadway-construction/curbs', LANE = 'https://www.fhwa.dot.gov/policy/2013cpr/chap3.cfm';

// Every version for sale with the name it has in a sentence. A pickup whose row is priced with a bigger cab than its file comes with the smaller one as well.
export const versions = (c, d) => { const of = VIEW.of[c.id] || {}, kin = V.like(d, c), l = V.sale(d).map(t => [E.variant(c, d, t.id), S.title(c, t, of[t.id]), t.id]); if (kin) { const v = E.variant({ ...c, price: kin.price, trim: kin.name }, d, kin.id), same = l.find(([o]) => o !== v && o.wb === v.wb && of[o.version]); if (same) l.push([v, S.title(c, kin, of[same[0].version]), kin.id]); } return l; };
export const notes = d => Object.fromEntries((d?.specs || []).filter(s => s.note).map(s => [s.key, s.note]));

// What is true to scale in the picture and what is our drawing
export const scale = (kit, whose) => `${whose} length, height, wheelbase, clearance, legroom and headroom are drawn to scale. The rest of its shape, its parts and everything beside it are our own drawing. The curb is ${kit.link('as Seattle builds them', CURB)}, the lanes ${kit.link('as on most interstate highways', LANE)}.`;

export function sizePart(kit, c, root) {
  const { F, U, M, CARS, top, deep } = kit, { text } = pieces(kit), view = VIEW?.bodies[c.id], d = deep[c.id]; if (!view || !d) return '';
  const mid = S.typical(c, CARS), l = S.words(c, mid, U, { bags: view.bags, hid: view.bags - view.seen, gas: F.BASE.gas, power: F.BASE.power, notes: notes(d), best: S.best(c, versions(c, d)) }), at = top[c.id];
  // Where each number leads on: the tool or the list that goes further
  const go = { trunk: c.type === 'Truck' ? ['Load its bed', `${root}fit/#${c.id}`] : ['Load it with your things', `${root}fit/#${c.id}`], curb: c.type !== 'Sedan' && ['Best cars for snow and dirt', `${root}best/snow-and-dirt-roads/`], turn: ['Best cars for the city', `${root}best/city-parking/`], tank: ['What it costs to own', '#cost'], tow: c.tow && ['Best cars for towing', `${root}best/towing/`] }, button = g => g ? `<p class="acts"><a class="btn" href="${g[1]}">${g[0]}</a></p>` : '';
  const data = { c: S.slim(c), view, l: l.map(({ i, name, q, big, tag, of }) => ({ i, name, q, big, tag, of })), mid, K: VIEW.K, sheet: `${root}pictures/size/${c.id}.webp`, top: at && [root + (at.src || `pictures/top/${c.id}.webp`), ...at.size], pull: F.tows(c).lb };
  return `<section class="sz night" id="size" data-js="${root}js/size.js"><div class="sz-head"><h2 data-rise>Its numbers, on the car<span class="sub">Tap one to see it.</span></h2></div>
<div class="sz-see"><canvas role="img"></canvas><div class="sz-tags"></div>${S.tall}</div>
<div class="sz-names" role="group" aria-label="Its numbers">${S.names(l)}</div>
<div class="sz-say" aria-live="polite">${S.whole(c, U, { say: S.garage(c, U), low: `Width without the mirrors. In centimeters: ${[c.len, c.hgt, c.wid].map(n => M.len(n).replace(/ cm$/, '')).join('\u00a0x\u00a0')}.`, go: button(['Try your own garage', `${root}showroom.html#${c.id}/garage`]) })}
${l.map(o => S.answer(o, button(go[o.i]))).join('\n')}</div>
<p class="sz-note">${scale(kit, `The ${text(kit.short(c))}’s`)}</p>
<script type="application/json" class="sz-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script></section>`;
}

// What the stage needs to draw any car and any version of it
const body = c => VIEW.of[c.id]?.[c.version] || c.id, files = kit => ({ K: VIEW.K, bodies: VIEW.bodies, of: VIEW.of, mid: Object.fromEntries(kit.CARS.map(c => [c.id, S.typical(c, kit.CARS)])), top: Object.fromEntries(kit.CARS.filter(c => kit.top[c.id]).map(c => [c.id, [kit.top[c.id].src || `pictures/top/${c.id}.webp`, ...kit.top[c.id].size]])) });
// What the words for two need to know of a car. Of its notes only those on the numbers that are shown.
const KEYS = ['id', 'version', 'make', 'model', 'trim', 'type', 'fuel', 'len', 'wid', 'hgt', 'wb', 'clear', 'turn', 'legR', 'cargo', 'cargo3', 'cargoMid', 'cargoMax', 'bedLen', 'bedMin', 'tank', 'mpg', 'range', 'kwh', 'tow', 'towSays', 'seats', 'kin'], ASK = ['rearLeg', 'cargo', 'bedLen', 'clearance', 'turning', 'tow'];
const fact = (kit, c) => ({ ...Object.fromEntries(KEYS.filter(k => c[k] != null && c[k] !== '').map(k => [k, c[k]])), ...(c.also && { also: 1 }), ...(kit.F.cargoRow(c) === 3 && { note: 'third row' }), ...(body(c) !== c.id && { body: body(c) }), notes: Object.fromEntries(Object.entries(notes(kit.deep[c.id])).filter(([k]) => ASK.includes(k))) });
// One file for the showroom, where every car and version can stand on the stage, and for compare/, where any two cars can. It loads once that part comes near.
export const sizes = kit => VIEW && ({ ...files(kit), cars: Object.fromEntries([...kit.CARS, ...kit.ALSO].map(c => [kit.F.key(c), fact(kit, c)])) });

// The same stage for two cars, on a page about them: one behind the other at one scale, and each number drawn in both. more: what stands behind a closed line below it
export function sizeDuo(kit, p, root, more = '') {
  const { F, U, deep, short } = kit; if (!VIEW || !p.every(c => VIEW.bodies[body(c)] && deep[c.id])) return '';
  const y = S.beside(p.map(c => ({ c, name: short(c), key: body(c), notes: notes(deep[c.id]) })), files(kit), U, { gas: F.BASE.gas, power: F.BASE.power, root }), b = S.board(y.l, p, root), data = { K: y.K, l: y.l.map(({ i, name, q, head, lead, tag, nums }) => ({ i, name, q, head, lead, tag, nums })), two: y.two };
  return `<section class="sz night" id="size" data-js="${root}js/size.js"><div class="sz-head"><h2 data-rise>${b.head}</h2></div>
<div class="sz-see"><canvas role="img"></canvas><div class="sz-tags"></div>${S.tall}</div>
<div class="sz-names" role="group" aria-label="Their numbers">${b.names}</div>
<div class="sz-say" aria-live="polite">${b.say}</div>
${more}<p class="sz-note">${scale(kit, 'Their')}</p>
<script type="application/json" class="sz-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script></section>`;
}
