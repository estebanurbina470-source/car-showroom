import { LOADS, LOSS, edge as outline } from './words.mjs';
import { four } from './means.mjs';
import { engines } from './hybrid.mjs';
import { moments, route, ground, ENERGY } from './road.mjs';

// "How the CR-V works" on a car's page: the car as glass in the dark, with the way the power takes through it. A tap on a part lights it and says what this car has there.
// The pictures are ours (pictures/works, data/works.json, drawn by tools/see-works.mjs). js/works.js lights the parts, the look is css/works.css, and tools/car-page.mjs puts it after the trims.
// A model that is also sold as a hybrid has both inside, one behind the other, and a switch between them.
// The showroom's X-ray view and the two insides on the compare pages take all of it from here, so a part is explained in one place only.
// Every figure comes from our car files or is worked out from them. Amber is gas, blue is electricity, white is the rest.
const NAME = { engine: 'Engine', gearbox: 'Gearbox', motors: 'Motors', battery: 'Battery', motor: 'Motor', wheels: 'Wheels', tank: 'Tank', port: 'Charging', frame: 'Frame', hitch: 'Hitch', steering: 'Steering', gap: 'Clearance' }, ORDER = Object.keys(NAME);
const WORD = { 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten' }, low = s => s[0].toLowerCase() + s.slice(1);

// Where a hybrid keeps its battery (`pack` in data/works.json).
const PLACE = { seat: 'under the back seat', second: 'under the second row of seats', trunk: 'under the floor of the trunk', side: 'under the floor on the passenger’s side' };

// What each part is in this car. `c` can also be the hybrid beside its gas model (`kin`).
function answers(kit, c, art, root) {
  const { F, V, U, CARS, deep, usd, short } = kit, trim = (e, o) => e.trims.find(t => t.id === o.version) || V.match(e, o) || V.like(e, o), d = deep[c.id], t = d && trim(d, c), spec = key => t && V.spec(d, t, key), it = c.type === 'Truck' ? 'truck' : 'car', ev = c.fuel === 'Electric', hybrid = !ev && !!art.parts.battery, single = hybrid && !!art.parts.motor, me = short(c), kinds = F.KINDS[c.type], to = (id, t) => [`${root}learn/#${id}`, t], out = {};
  const [, liters, turbo, v, n] = c.engine.match(/^([\d.]+)(?:L|-liter) (twin-turbo |turbo )?(?:flat )?(?:V(\d)|(\d)-cylinder)/) || [], count = +(v || n), flat = c.make === 'Subaru', across = !v && !flat && c.drive !== 'Rear' && !art.parts.frame, wheels = { Front: 'the front wheels', Rear: 'the back wheels', All: 'all four wheels', Four: 'two or four wheels' }[c.drive];
  const strong = to(c.hp && c.weight && !c.kin ? `power/${c.id}` : 'power', 'Is that strong enough?');
  // For a hybrid beside its gas model: that model, and its gas version closest to the hybrid.
  const gas = c.kin && CARS.find(o => o.id === c.id), near = gas && engines(kit, gas, d)?.g;
  // Where this car stands among the ones we know it of: `a` when more is better.
  const among = (get, a, z) => { const l = CARS.map(get).filter(Boolean).sort((p, q) => q - p), i = l.indexOf(get(c)); return i < 0 ? '' : i < l.length / 3 ? a : i >= l.length * 2 / 3 ? z : ''; };

  out.all = ev ? ['From the battery to the road', `${c.hp} hp to ${wheels}`, `The battery feeds a motor that turns ${wheels}. There is no gas, no exhaust and nothing to shift. When you slow down, the motor works the other way round and puts energy back.`]
    : hybrid ? ['Gas and electricity together', `${c.hp} hp to ${wheels}`, gas ? `Amber is gas, blue is electricity. All the blue is new next to the gas ${gas.model}: ${single ? 'a motor between the engine and the gearbox' : `two motors in place of the gearbox${art.aft ? ', a third one between the back wheels' : ''}`}, and a battery ${PLACE[art.pack]}. They share the work with the engine by themselves, and when you brake, the battery fills up again.`
      : `Amber is gas, blue is electricity. The engine and the motors share the work, and the ${me} finds the best mix by itself. When you brake, the motors fill the battery again.`]
    : ['From the tank to the road', `${c.hp} hp to ${wheels}`, `The engine burns gas and turns it into motion. The gearbox passes that on to ${c.drive === 'Four' ? 'the back wheels, and to the front ones when you ask for it' : wheels}, at the right speed for the street or the highway.`];
  out.all.push(ev ? to('engine/volt', 'See how electric cars work') : hybrid ? to('engine/hybrid', 'See how a hybrid works') : to('engine/gas', 'See where the gas goes'));

  if (!ev) out.engine = [null, c.engine.replace(/^([\d.]+)L/, '$1-liter').replace(' hybrid', ''), [
    flat ? 'Its four cylinders lie flat, two on each side, so the weight sits low. Few other makers build engines this way.' : v ? `Its ${low(WORD[count])} cylinders stand in a V, three on each side. That keeps it short and lets it run smoothly.` : count === 3 ? 'It has three cylinders where most engines have four. That makes it light, but engines like this tend to shake a little more at a stop.' : across ? `It lies across the ${it}, between the front wheels, and leaves more room for people.` : `It lies along the ${it} with the gearbox behind it, in line with the back wheels it drives.`,
    turbo ? turbo === 'turbo ' ? 'The exhaust drives a turbo, which presses in extra air, so it pulls like a larger engine.' : 'The exhaust drives two turbos, which press in extra air, so it pulls like a larger engine.' : hybrid ? `It rests when nobody needs it, in slow traffic or downhill. Then ${single ? 'the motor moves' : 'the motors move'} the ${it} alone.` : 'It has no turbo, so its power builds up evenly the faster it turns.'].join(' '), strong];

  const gears = +c.trans?.match(/^(\d+)-speed (?:dual-clutch )?automatic/)?.[1], manual = /manual/.test(c.trans || ''), cvt = /CVT/.test(c.trans || '');
  if (art.parts.gearbox) out.gearbox = [null, !c.trans ? 'Not confirmed yet' : cvt ? 'CVT, an automatic without gears' : c.trans[0].toUpperCase() + c.trans.slice(1), [
    across ? 'It sits beside the engine, between the front wheels.' : 'It sits behind the engine, under the floor between the front seats.',
    !c.trans ? `We haven’t found out yet how many gears the ${c.year} model has.` : manual ? 'You choose: shift through six gears by hand, or let eight shift by themselves.' : cvt ? 'A belt or chain runs between two pulleys that change their size, so you never feel a shift. When you press hard, the engine holds one high note.' : `${WORD[gears]} gears keep the engine at a good speed: the low ones to pull away, the high ones to save gas on the highway.${/dual-clutch/.test(c.trans) ? ' Two clutches take turns, so it shifts quickly.' : ''}`].join(' '), to(cvt ? 'gearbox/cvt' : 'gearbox/auto', 'See how it works')];
  if (art.parts.motors) out.motors = [null, `${art.aft ? 'Three' : 'Two'} motors and no shifting`, `Where other cars have a gearbox, the ${me} has two electric motors${/Two-motor/.test(c.trans) ? '. One drives the wheels. The other is turned by the engine and makes electricity. On the highway a clutch can join the engine straight to the wheels.' : ` and a set of gears that are always joined. One motor mostly drives the wheels. The other starts the engine and makes electricity.${cvt ? ' The maker calls this a CVT.' : ''}`}${art.aft ? ' The third one drives the back wheels.' : ''}`, to('word-e-cvt', 'More about it')];
  if (single) out.motor = [null, 'One motor, as flat as a disc', `It sits between the engine and the gearbox. It helps when you pull away or pass someone, moves the ${it} alone at low speed, and makes electricity when you brake.${near && c.hp > near.hp ? ` With it the ${gas.model} has ${c.hp} hp instead of ${near.hp}.` : ''}`, to('engine/hybrid', 'See how a hybrid works')];

  if (ev) {
    out.battery = [null, `${c.range} miles on a charge`, `It lies flat under the floor, between the wheels, so the ${it} sits steady in curves and the floor inside is flat. In hard frost, at 20°F, count on about ${Math.round(c.range * (1 - LOSS.cold[0]) / 5) * 5} miles.`, to('cold/cold', 'See what cold does')];
    out.motor = [null, `${c.hp} hp and a single gear`, `It sits between the back wheels and pulls from the first touch. When you lift your foot, it slows the ${it} and puts energy back into the battery.${d && V.sale(d).some(t => t.drive === 'AWD') ? ' Versions with all-wheel drive have a second motor in front.' : ''}`, strong];
    // The socket: where it is (tools/see-works.mjs names the sources), and what our files say about charging this version.
    const fast = d?.specs.find(s => s.key === 'fastKw')?.note?.match(/10 to 80 percent in about (\d+) minutes \((\d+) for the Standard Range\)/), home = d?.gaps.join(' ').match(/(\d+) hours (\d+) minutes from 10 to 100 percent \((\d+) hours (\d+) minutes for the Standard Range\)/), kw = spec('fastKw');
    if (art.parts.port) out.port = fast && home ? [null, `10 to 80% in about ${fast[2]} minutes`, `That is at a fast charger with Tesla’s plug, which fits this socket. It sits at the back, on the passenger’s side. At home it takes about ${home[3]} hours ${home[4]} minutes from 10% to full.`] : [null, `Up to ${kw} kW at a fast charger`, 'The socket hides behind the left taillight and takes Tesla’s plug. That is the most it can draw. The fuller a battery gets, the slower it charges, so on a trip most people stop at 80%.'];
  } else if (hybrid) out.battery = [null, 'You never plug it in', `It is a small battery ${PLACE[art.pack]}.${art.pack === 'trunk' && near?.cargo - c.cargo > .4 ? ` It takes some room there: ${c.cargo} cubic feet are left of ${near.cargo}.` : ''} It fills up when you brake and gives that energy back when you pull away. That is why a hybrid saves most in city traffic.`, to('engine/hybrid', 'See how a hybrid works')];

  const every = d && !c.kin && V.sale(d).every(t => /AWD|4WD/.test(t.drive || '')), more = four({ V, deep, usd }, c);
  out.wheels = [c.drive === 'Front' ? 'Front wheels' : c.drive === 'Rear' ? 'Back wheels' : 'All four wheels', F.DRIVE[c.drive][0].toUpperCase() + F.DRIVE[c.drive].slice(1), { Front: 'The front wheels pull and steer at the same time. The weight of the engine presses on them, which helps them grip.', Rear: ev ? 'The back wheels push and the front ones only steer.' : it === 'truck' ? 'The back wheels push. A load in the bed presses them to the road, but with an empty bed they slip easily on snow.' : 'The back wheels push and the front ones only steer. A trailer presses the back wheels to the road, so it pulls well.', All: `All four wheels push${every ? ', on every version' : ''}. On snow that gets you going. It doesn’t help you stop.${art.aft ? ' The back ones have a motor of their own.' : ''}`, Four: 'In everyday driving the back wheels push. For snow, sand or rocks you add the front ones yourself.' }[c.drive] + more, to(`drive/${c.drive.toLowerCase()}`, 'See it from above')];

  const reach = o => o.tank && o.mpg && o.tank * o.mpg, far = reach(c);
  if (art.parts.tank) out.tank = !c.tank ? ['Gas tank', 'Not confirmed yet', `We haven’t found out yet how much gas the ${me} holds. The tank sits low, ${art.parts.frame && it === 'truck' ? 'beside the frame' : 'in front of the back wheels'}.`] : ['Gas tank', far ? `About ${Math.round(far / 10) * 10} miles on a tank` : `${c.tank} gallons of gas`, `It holds ${c.tank} gallons and sits low, ${art.parts.frame && it === 'truck' ? 'beside the frame' : 'in front of the back wheels'}. Filling it up costs about ${usd(Math.round(c.tank * F.BASE.gas))} at $${F.BASE.gas.toFixed(2)} a gallon.${far ? among(reach, ' You stop for gas less often than in most cars we cover.', ' You stop for gas more often than in most cars we cover.') : ' The official mileage isn’t out yet, so we can’t say how far that takes you.'}`, c.kin ? ['#hybrid', 'Compare it with the gas version'] : ['#cost', 'See what gas costs you in a year']];
  if (art.parts.frame) out.frame = [null, 'A ladder made of steel', it === 'truck' ? 'Two long beams with crossbars carry the engine, the cab and the bed. That is why a pickup can haul and pull so much. Most cars have no such frame. Their body carries itself, which makes them lighter and calmer to ride in.' : 'Two long beams with crossbars carry the engine and the body, as in a pickup. That helps it off the road. Most SUVs have no such frame. Their body carries itself, which makes them lighter and calmer to ride in.'];
  const load = c.tow && [...LOADS].reverse().find(l => l[1] <= c.tow), next = c.tow && LOADS.find(l => l[1] > c.tow), best = [...(c.pulls || [])].sort((a, b) => b.tow - a.tow)[0], most = best && (!c.tow || best.tow > c.tow) ? c.tow ? ` Other versions pull more, up to ${U.lb(best.tow)}. The cheapest of those is the ${best.name} at ${usd(best.price)}.` : ` The ${best.name} at ${usd(best.price)} pulls up to ${U.lb(best.tow)}.` : '';
  const pulls = c.tow ? `This version may pull ${load ? `${load[2]}${next ? `, but not ${next[2]}` : ''}` : `a light trailer, but not ${next[2]}`}.` : `We only show a limit that ${c.make} has published.`;
  if (art.parts.hitch && (c.tow || most)) out.hitch = ['Trailer hitch', c.tow ? `Pulls up to ${U.lb(c.tow)}` : 'Not confirmed for this version', `A trailer hooks on here, if the ${it} has the hitch and the wiring for it. ${pulls}${most}`, to(c.tow ? `towing/${c.tow}` : 'towing', 'Try other trailers')];

  const circle = o => { const e = deep[o.id], u = e && trim(e, o), x = u && V.spec(e, u, 'turning'); return typeof x === 'number' ? x : null; }, all = CARS.map(circle).filter(Boolean), turn = circle(c);
  if (turn) out.steering = [null, `${turn} ft to turn around`, `The steering wheel moves a bar between the front wheels. For a U-turn the ${me} needs a circle ${turn} ft wide. ${among(circle, 'That is more than most cars we cover, which go', 'That is less than most cars we cover, which go') || 'The cars we cover go'} from ${Math.min(...all)} to ${Math.max(...all)} ft.`];
  const clear = CARS.filter(o => o.type === c.type).map(o => o.clear).filter(Boolean);
  if (art.parts.gap) out.gap = ['Ground clearance', `${U.len(c.clear)} above the road`, `The block shows the room between the road and the lowest part of the ${it}. More of it helps in deep snow, on rough tracks and on steep driveways. Our ${kinds} have ${Math.min(...clear)} to ${U.len(Math.max(...clear))}.`, [`${root}cars/#x-ray/gap`, 'See it in every car']];

  // What this car has instead of a part that only other cars have. The compare pages show it, where the car stands beside one that has the part.
  const none = { engine: ev && ['No engine', `A motor between the back wheels does the work. There is no gas and no exhaust.`], motors: !ev && !hybrid && ['No electric motor', 'The engine does all the work.'], gearbox: ev && ['One gear, nothing to shift', `An electric motor pulls from a standstill up to highway speed, so the ${me} needs no other gears.`], battery: !ev && !hybrid && ['No big battery', 'A small one starts the engine and feeds the lights. Gas does the rest.'], tank: ev && ['No gas tank', 'It runs on electricity alone.'], port: !ev && ['Nothing to plug in', hybrid ? 'The engine and the brakes fill its battery while you drive.' : 'It runs on gas alone.'],
    frame: ['No separate frame', 'Its body carries itself, as in most cars. That makes it lighter and calmer to ride in.'], hitch: [c.tow ? `Pulls up to ${U.lb(c.tow)}` : 'No limit published', c.tow ? pulls : `We found no towing limit from ${c.make} for this version.`], steering: ['Not confirmed yet', 'We don’t know yet how wide a circle it needs to turn around.'], gap: c.clear ? [`${U.len(c.clear)} above the road`, 'That is the room under its lowest part. More of it helps in deep snow and on rough tracks.'] : ['Not confirmed yet', `We found no figure from ${c.make} for this version.`] };
  out.none = Object.entries(none).filter(([id, t]) => t && !(out[id] && art.parts[id]));
  return out;
}

// Where the names stand. They follow the outline of the car (`line` in data/works.json), the upper ones above it and the lower ones below, and keep apart as far as their words need.
// `px` is how many pixels one step of the picture is on the screen, so that the space for a name is known: at least: once for wide screens, once for phones.
function around(list, art, px, gap, pad) {
  const { line } = art;
  const edge = outline(line);
  const xs = line.filter((_, i) => !(i % 2)), [lo, hi] = [Math.min(...xs) - 20, Math.max(...xs) + 20], out = {}, high = 44 / px;
  for (const up of [true, false]) {
    const row = list.filter(id => TOP(id, art) === up).map(id => ({ id, x: LEAN(id, art), w: (NAME[id].length * (px > .3 ? 8.3 : 7.7) + pad) / px })).sort((a, b) => a.x - b.x), step = []; row.forEach((r, i) => step.push(i ? step[i - 1] + (row[i - 1].w + r.w) / 2 : 0));
    const heaps = []; row.forEach((r, i) => { let h = { s: r.x - step[i], n: 1 }; while (heaps.length && heaps.at(-1).s / heaps.at(-1).n >= h.s / h.n) { const o = heaps.pop(); h = { s: h.s + o.s, n: h.n + o.n }; } heaps.push(h); }); let i = 0; for (const h of heaps) for (let k = 0; k < h.n; k++, i++) row[i].x = h.s / h.n + step[i];
    if (row.length) { const over = Math.max(0, row.at(-1).x + row.at(-1).w / 2 - hi); row.forEach(r => { r.x -= over; }); const under = Math.max(0, lo - row[0].x + row[0].w / 2); row.forEach(r => { r.x += under; }); }
    for (const r of row) { const y = edge(r.x - r.w / 2, r.x + r.w / 2, up) ?? edge(lo, hi, up); out[r.id] = [Math.round(r.x), Math.round(up ? y - gap - high / 2 : y + gap + high / 2)]; }
  }
  return { at: out, lo, hi };
}
const TOP = (id, art) => ['engine', 'steering', 'frame', 'hitch', 'motor', 'port'].includes(id) || id === 'battery' && !!art.parts.tank, LEAN = (id, art) => art.parts[id].at[0] + ({ engine: -60, gearbox: -110, motors: -110, steering: -120, hitch: 40, port: 30 }[id] || 0);

export function worksPart(kit, c, root) {
  const { F, works } = kit, h = c.also?.find(h => works[F.key(h)]); if (!works[c.id]) return '';
  // Gas or hybrid, the heading is the same, so that the switch below it stays where it is.
  const one = (o, kind) => inside(kit, o, root, { road: moments(kit, o, works[F.key(o)], root, { near: o.kin && engines(kit, c, kit.deep[c.id])?.g }), say: answers(kit, o, works[F.key(o)], root), head: `<h2 data-rise>${kit.esc(F.whole(`How the ${kit.short(c)} works`))}<span class="sub">Tap any part.</span></h2>`, note: `Our own drawing of the ${kit.esc(F.whole(`${kit.short(o)} ${o.trim}`))}. It shows roughly where things sit, not exactly what they look like. <a href="${root}cars/#x-ray">See all ${kit.CARS.length} cars this way</a>. What happens on the road: <a href="${ENERGY[1]}">${ENERGY[0]}</a>.`, ...(h && { kind, kinds: [['gas', 'Gas'], ['hybrid', 'Hybrid']] }) });
  return h ? several([one(c, 'gas'), one(h, 'hybrid')]) : one(c);
}
// More than one car in the same place, one behind the other. The switch in each of them goes from one to the next (js/works.js).
export const several = (cars, more = '') => `<section class="i-kinds${more}" id="works">${cars.join('\n')}</section>`;
// Where the car begins and ends in its picture, and how many inches of real car that is from left to right, for pages that place it themselves.
export const ends = ({ line, w, h }) => { const [x, y] = [0, 1].map(i => line.filter((_, j) => j % 2 === i)), of = (n, all) => +(n / all).toFixed(3); return { x0: of(Math.min(...x), w), x1: of(Math.max(...x), w), y0: of(Math.min(...y), h), y1: of(Math.max(...y), h) }; }, size = c => Math.round(c.len * .852 + c.wid * .523);
// One car with its names and answers (`say`: what each part is, `road`: what happens when it drives, from tools/road.mjs). `kind`: which one it is where several stand in one place, and `kinds` the words of their switch. `now`: the picture is on the first screen.
export function inside(kit, c, root, { say, road = [], head, note, ways, kind, kinds, now }) {
  const { F, esc, short, works } = kit, art = works[F.key(c)], list = ORDER.filter(id => say[id] && art.parts[id]), { w, h, tall } = art, one = n => +n.toFixed(2);
  const wide = around(list, art, .43, 44, 38), slim = around(list, art, .238, 56, 23), zoom = w / (slim.hi - slim.lo + 24), up = Math.min(0, ...list.map(id => slim.at[id][1] - 84)), down = Math.max(h - 60, ...list.map(id => slim.at[id][1] + 84));
  const tone = id => id === 'all' ? '' : ` ${art.parts[id].kind}`, lead = (id, [x, y]) => { const [a, b] = art.parts[id].at; return `<path data-i="${id}" d="M${x} ${y}L${a} ${b}"/>`; };
  const flow = art.flow.flatMap(([k, p, w]) => (k === 'both' ? ['fuel', 'volt late'] : [k]).map(k => `<path class="${k}" data-w="${w}" d="M${p.map(q => q.join(' ')).join('L')}"/>`)).join('');
  const { x0, x1, y0, y1 } = ends(art);
  const picture = `<div class="i-see" style="--zoom:${one(zoom)};--lo:${one((slim.lo - 12) / w)};--up:${one(-up / w)};--down:${one((down - h) / w)};--x0:${x0};--x1:${x1};--y0:${y0};--y1:${y1};--size:${size(c)}"${road.length ? ground(art) : ''}><div class="i-pic"><img src="${root}pictures/works/${F.key(c)}.webp" width="${w}" height="${tall}" ${now ? 'fetchpriority="high"' : 'loading="lazy"'} alt="${esc(`The ${short(c)} drawn as glass, with its ${!say.tank ? 'battery and motor' : say.battery ? 'engine, motors and battery' : 'engine, gearbox and tank'} inside`)}"></div>
<svg class="i-flow" viewBox="0 0 ${w} ${h}" aria-hidden="true">${flow}</svg><svg class="i-lines" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g class="flat">${list.map(id => lead(id, wide.at[id])).join('')}</g><g class="tall">${list.map(id => lead(id, slim.at[id])).join('')}</g>${list.map(id => `<circle data-i="${id}" cx="${art.parts[id].at[0]}" cy="${art.parts[id].at[1]}" r="8"/>`).join('')}</svg>
${list.map(id => { const [x, y] = wide.at[id], [X, Y] = slim.at[id]; return `<button type="button" data-i="${id}" aria-pressed="false" data-lit="${[...art.parts[id].box, ...art.parts[id].from].join(' ')}" style="--x:${one(x / w * 100)}%;--y:${one(y / h * 100)}%;--tx:${one(X / w * 100)}%;--ty:${one(Y / h * 100)}%">${NAME[id]}</button>`; }).join('')}</div>`;
  const not = (say.none || []).map(([id, [big, p]]) => `<div class="i-one" data-i="no-${id}"><h3>${esc(F.whole(big))}</h3><p>${esc(p)}</p></div>`).join('');
  const text = ['all', ...list].map(id => { const [small, big, p, link, art] = say[id]; return `<div class="i-one${tone(id)}${id === 'all' ? ' on' : ''}" data-i="${id}"><h3><small>${esc(small || NAME[id])}</small> ${esc(F.whole(big))}</h3>${art || ''}<p>${esc(p)}</p>${link || id !== 'all' ? `<p class="acts">${link ? `<a class="btn" href="${link[0]}">${esc(link[1])}</a>` : ''}${id !== 'all' ? '<button type="button" class="btn" data-i="all">Follow the power</button>' : ''}</p>` : ''}</div>`; }).join('');
  const trip = road.map(({ id, text: [small, big, p, link], tone }) => `<div class="i-one ${tone}" data-i="${id}"><h3><small>${esc(small)}</small> ${esc(F.whole(big))}</h3><p>${esc(F.whole(p))}</p><p class="acts">${link ? `<a class="btn" href="${esc(link[0])}">${esc(link[1])}</a>` : ''}<button type="button" class="btn" data-i="all">Show its parts</button></p></div>`).join('');
  const tabs = kinds && `<div class="tabs" role="group" aria-label="Which engine">${kinds.map(([k, t]) => `<button type="button" data-kind="${k}" aria-pressed="${k === kind}">${t}</button>`).join('')}</div>`;
  return `<section class="i-works night"${kind ? ` data-kind="${kind}"` : ' id="works"'} data-id="${F.key(c)}"><div class="i-head">${head}${tabs || ''}</div>
${picture}
${road.length ? `${route(road, art)}\n` : ''}<div class="i-say" aria-live="polite">${text}${trip}</div>${ways ? `<p class="acts i-ways">${ways}</p>` : ''}<p class="i-note">${note}</p>${not && `<template>${not}</template>`}</section>`;
}

// Two cars as glass next to each other, on compare/ and on the pages about one pair, at the same scale. js/compare.js fetches each car from its own page once this part comes near, and one name lights the same part in both.
export function insidePart(kit, two, root) {
  const { esc, F, short, works } = kit; if (two.some(c => !works[F.key(c)])) return '';
  // The height the taller of them needs, as a share of the longer one's length, is kept free until they are there.
  const art = two.map(c => ({ ...works[F.key(c)], ...ends(works[F.key(c)]), size: size(c) })), most = Math.max(...art.map(a => a.size)), room = Math.max(...art.map(a => (a.y1 - a.y0) * a.h / ((a.x1 - a.x0) * a.w) * a.size / most)).toFixed(3);
  return `<section class="i-both night" id="inside"><div class="i-top"><h2 data-rise>Look inside both<span class="sub">Tap a part.</span></h2><div class="i-tools"><div class="i-names" role="group" aria-label="Their parts"></div>${route()}</div></div>
<div class="i-pair" style="--room:${room}">${two.map((c, i) => `<div class="i-side i-works" data-car="${F.key(c)}"><div class="i-room"></div><h3 class="i-who"><i class="dot${i ? ' b' : ''}"></i><span>${esc(F.whole(short(c)))}</span></h3><div class="i-say" aria-live="polite"></div><p class="acts"><a class="btn" href="${root}cars/${c.id}/#works${c.kin ? '/hybrid' : ''}">How the ${esc(F.whole(short(c)))} works</a></p></div>`).join('')}</div><p class="i-note">Our own drawings, at the same scale. They show roughly where things sit, not exactly what they look like.</p></section>`;
}
