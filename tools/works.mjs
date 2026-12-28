import { LOADS, LOSS, edge as outline } from './words.mjs';
import { four } from './means.mjs';

// "How the CR-V works" on a car's page: the car as glass in the dark, with the way the power takes through it. A tap on a part lights it and says what this car has there.
// The pictures are ours (pictures/works, data/works.json, drawn by tools/see-works.mjs). js/works.js lights the parts, the look is css/works.css, and tools/car-page.mjs puts it after the trims.
// Every figure comes from our car files or is worked out from them. Amber is gas, blue is electricity, white is the rest.
const NAME = { engine: 'Engine', gearbox: 'Gearbox', motors: 'Motors', battery: 'Battery', motor: 'Motor', wheels: 'Wheels', tank: 'Tank', port: 'Charging', frame: 'Frame', hitch: 'Hitch', steering: 'Steering', gap: 'Clearance' }, ORDER = Object.keys(NAME);
const WORD = { 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten' }, low = s => s[0].toLowerCase() + s.slice(1);

function answers({ F, V, U, CARS, deep, usd, short }, c, art, root) {
  const d = deep[c.id], t = d && (V.match(d, c) || V.like(d, c)), spec = key => t && V.spec(d, t, key), it = c.type === 'Truck' ? 'truck' : 'car', ev = c.fuel === 'Electric', hybrid = !!art.parts.motors, me = short(c), kinds = F.KINDS[c.type], to = (id, t) => [`${root}learn/#${id}`, t], out = {};
  const [, liters, turbo, v, n] = c.engine.match(/^([\d.]+)(?:L|-liter) (twin-turbo |turbo )?(?:flat )?(?:V(\d)|(\d)-cylinder)/) || [], count = +(v || n), flat = c.make === 'Subaru', across = !v && !flat && c.drive !== 'Rear', wheels = { Front: 'the front wheels', Rear: 'the back wheels', All: 'all four wheels', Four: 'two or four wheels' }[c.drive];
  const strong = to(c.hp && c.weight ? `power/${c.id}` : 'power', 'Is that strong enough?');
  // Where this car stands among the ones we know it of: `a` when more is better.
  const among = (get, a, z) => { const l = CARS.map(get).filter(Boolean).sort((p, q) => q - p), i = l.indexOf(get(c)); return i < 0 ? '' : i < l.length / 3 ? a : i >= l.length * 2 / 3 ? z : ''; };

  out.all = ev ? ['From the battery to the road', `${c.hp} hp to ${wheels}`, `The battery feeds a motor that turns ${wheels}. There is no gas, no exhaust and nothing to shift. When you slow down, the motor works the other way round and puts energy back.`]
    : hybrid ? ['Gas and electricity together', `${c.hp} hp to ${wheels}`, `Amber is gas, blue is electricity. The engine and the motors share the work, and the ${me} finds the best mix by itself. When you brake, the motors fill the battery again.`]
    : ['From the tank to the road', `${c.hp} hp to ${wheels}`, `The engine burns gas and turns it into motion. The gearbox passes that on to ${c.drive === 'Four' ? 'the back wheels, and to the front ones when you ask for it' : wheels}, at the right speed for the street or the highway.`];
  out.all.push(ev ? to('engine/volt', 'See how electric cars work') : hybrid ? to('engine/hybrid', 'See how a hybrid works') : to('engine/gas', 'See where the gas goes'));

  if (!ev) out.engine = [null, c.engine.replace(/^([\d.]+)L/, '$1-liter').replace(' hybrid', ''), [
    flat ? 'Its four cylinders lie flat, two on each side, so the weight sits low. Few other makers build engines this way.' : v ? `Its ${low(WORD[count])} cylinders stand in a V, three on each side. That keeps it short and lets it run smoothly.` : count === 3 ? 'It has three cylinders where most engines have four. That makes it light, but engines like this tend to shake a little more at a stop.' : across ? `It lies across the ${it}, between the front wheels, and leaves more room for people.` : `It lies along the ${it} with the gearbox behind it, in line with the back wheels it drives.`,
    turbo ? turbo === 'turbo ' ? 'The exhaust drives a turbo, which presses in extra air, so it pulls like a larger engine.' : 'The exhaust drives two turbos, which press in extra air, so it pulls like a larger engine.' : hybrid ? 'It rests when nobody needs it, in slow traffic or downhill. Then the motors move the ${it} alone.' : 'It has no turbo, so its power builds up evenly the faster it turns.'].join(' '), strong];

  const gears = +c.trans?.match(/^(\d+)-speed automatic/)?.[1], manual = /manual/.test(c.trans || ''), cvt = /CVT/.test(c.trans || '');
  if (art.parts.gearbox) out.gearbox = [null, !c.trans ? 'Not confirmed yet' : cvt ? 'CVT, an automatic without gears' : c.trans[0].toUpperCase() + c.trans.slice(1), [
    across ? 'It sits beside the engine, between the front wheels.' : 'It sits behind the engine, under the floor between the front seats.',
    !c.trans ? `We haven’t found out yet how many gears the ${c.year} model has.` : manual ? 'You choose: shift through six gears by hand, or let eight shift by themselves.' : cvt ? 'A belt or chain runs between two pulleys that change their size, so you never feel a shift. When you press hard, the engine holds one high note.' : `${WORD[gears]} gears keep the engine at a good speed: the low ones to pull away, the high ones to save gas on the highway.`].join(' '), to(cvt ? 'gearbox/cvt' : 'gearbox/auto', 'See how it works')];
  if (art.parts.motors) out.motors = [null, 'Two motors and no shifting', `Where other cars have a gearbox, the ${me} has two electric motors and a set of gears that are always joined. One motor mostly drives the wheels. The other starts the engine and makes electricity. The maker calls this a CVT.`, to('word-e-cvt', 'More about it')];

  if (ev) {
    out.battery = [null, `${c.range} miles on a charge`, `It lies flat under the floor, between the wheels, so the ${it} sits steady in curves and the floor inside is flat. In hard frost, at 20°F, count on about ${Math.round(c.range * (1 - LOSS.cold[0]) / 5) * 5} miles.`, to('cold/cold', 'See what cold does')];
    out.motor = [null, `${c.hp} hp and a single gear`, `It sits between the back wheels and pulls from the first touch. When you lift your foot, it slows the ${it} and puts energy back into the battery.${d && V.sale(d).some(t => t.drive === 'AWD') ? ' Versions with all-wheel drive have a second motor in front.' : ''}`, strong];
    // The socket: where it is (tools/see-works.mjs names the sources), and what our files say about charging this version.
    const fast = d?.specs.find(s => s.key === 'fastKw')?.note?.match(/10 to 80 percent in about (\d+) minutes \((\d+) for the Standard Range\)/), home = d?.gaps.join(' ').match(/(\d+) hours (\d+) minutes from 10 to 100 percent \((\d+) hours (\d+) minutes for the Standard Range\)/), kw = spec('fastKw');
    if (art.parts.port) out.port = fast && home ? [null, `10 to 80% in about ${fast[2]} minutes`, `That is at a fast charger with Tesla’s plug, which fits this socket. It sits at the back, on the passenger’s side. At home it takes about ${home[3]} hours ${home[4]} minutes from 10% to full.`] : [null, `Up to ${kw} kW at a fast charger`, 'The socket hides behind the left taillight and takes Tesla’s plug. That is the most it can draw. The fuller a battery gets, the slower it charges, so on a trip most people stop at 80%.'];
  } else if (hybrid) out.battery = [null, 'You never plug it in', `It is a small battery ${c.id === 'ford-maverick' ? 'under the floor on the passenger’s side' : 'under the back seat'}. It fills up when you brake and gives that energy back when you pull away. That is why a hybrid saves most in city traffic.`, to('engine/hybrid', 'See how a hybrid works')];

  const every = d && V.sale(d).every(t => /AWD|4WD/.test(t.drive || '')), more = four({ V, deep, usd }, c);
  out.wheels = [c.drive === 'Front' ? 'Front wheels' : c.drive === 'Rear' ? 'Back wheels' : 'All four wheels', F.DRIVE[c.drive][0].toUpperCase() + F.DRIVE[c.drive].slice(1), { Front: 'The front wheels pull and steer at the same time. The weight of the engine presses on them, which helps them grip.', Rear: ev ? 'The back wheels push and the front ones only steer.' : it === 'truck' ? 'The back wheels push. A load in the bed presses them to the road, but with an empty bed they slip easily on snow.' : 'The back wheels push and the front ones only steer. A trailer presses the back wheels to the road, so it pulls well.', All: `All four wheels push${every ? ', on every version' : ''}. On snow that gets you going. It doesn’t help you stop.`, Four: 'In everyday driving the back wheels push. For snow, sand or rocks you add the front ones yourself.' }[c.drive] + more, to(`drive/${c.drive.toLowerCase()}`, 'See it from above')];

  const reach = o => o.tank && o.mpg && o.tank * o.mpg, far = reach(c);
  if (art.parts.tank) out.tank = ['Gas tank', far ? `About ${Math.round(far / 10) * 10} miles on a tank` : `${c.tank} gallons of gas`, `It holds ${c.tank} gallons and sits low, ${art.parts.frame && it === 'truck' ? 'beside the frame' : 'in front of the back wheels'}. Filling it up costs about ${usd(Math.round(c.tank * F.BASE.gas))} at $${F.BASE.gas.toFixed(2)} a gallon.${far ? among(reach, ' You stop for gas less often than in most cars we cover.', ' You stop for gas more often than in most cars we cover.') : ' The official mileage isn’t out yet, so we can’t say how far that takes you.'}`, ['#cost', 'See what gas costs you in a year']];
  if (art.parts.frame) out.frame = [null, 'A ladder made of steel', it === 'truck' ? 'Two long beams with crossbars carry the engine, the cab and the bed. That is why a pickup can haul and pull so much. Most cars have no such frame. Their body carries itself, which makes them lighter and calmer to ride in.' : 'Two long beams with crossbars carry the engine and the body, as in a pickup. That helps it off the road. Most SUVs have no such frame. Their body carries itself, which makes them lighter and calmer to ride in.'];
  const load = c.tow && [...LOADS].reverse().find(l => l[1] <= c.tow), next = c.tow && LOADS.find(l => l[1] > c.tow), best = [...(c.pulls || [])].sort((a, b) => b.tow - a.tow)[0], most = best && (!c.tow || best.tow > c.tow) ? c.tow ? ` Other versions pull more, up to ${U.lb(best.tow)}. The cheapest of those is the ${best.name} at ${usd(best.price)}.` : ` The ${best.name} at ${usd(best.price)} pulls up to ${U.lb(best.tow)}.` : '';
  if (art.parts.hitch && (c.tow || most)) out.hitch = ['Trailer hitch', c.tow ? `Pulls up to ${U.lb(c.tow)}` : 'Not confirmed for this version', `A trailer hooks on here, if the ${it} has the hitch and the wiring for it. ${c.tow ? `This version may pull ${load ? `${load[2]}${next ? `, but not ${next[2]}` : ''}` : `a light trailer, but not ${next[2]}`}.` : 'We only show a limit that Ram has published.'.replace('Ram', c.make)}${most}`, to(c.tow ? `towing/${c.tow}` : 'towing', 'Try other trailers')];

  const circle = o => { const e = deep[o.id], u = e && (V.match(e, o) || V.like(e, o)), x = u && V.spec(e, u, 'turning'); return typeof x === 'number' ? x : null; }, all = CARS.map(circle).filter(Boolean), turn = circle(c);
  if (turn) out.steering = [null, `${turn} ft to turn around`, `The steering wheel moves a bar between the front wheels. For a U-turn the ${me} needs a circle ${turn} ft wide. ${among(circle, 'That is more than most cars we cover, which go', 'That is less than most cars we cover, which go') || 'The cars we cover go'} from ${Math.min(...all)} to ${Math.max(...all)} ft.`];
  const clear = CARS.filter(o => o.type === c.type).map(o => o.clear).filter(Boolean);
  if (art.parts.gap) out.gap = ['Ground clearance', `${U.len(c.clear)} above the road`, `The block shows the room between the road and the lowest part of the ${it}. More of it helps in deep snow, on rough tracks and on steep driveways. Our ${kinds} have ${Math.min(...clear)} to ${U.len(Math.max(...clear))}.`];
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
  const { F, esc, short, works } = kit, art = works[c.id]; if (!art) return ''; const say = answers(kit, c, art, root), list = ORDER.filter(id => say[id] && art.parts[id]), { w, h, tall } = art, one = n => +n.toFixed(2);
  const wide = around(list, art, .43, 44, 38), slim = around(list, art, .238, 56, 23), zoom = w / (slim.hi - slim.lo + 24), up = Math.min(0, ...list.map(id => slim.at[id][1] - 84)), down = Math.max(h - 60, ...list.map(id => slim.at[id][1] + 84));
  const kind = id => id === 'all' ? '' : ` ${art.parts[id].kind}`, lead = (id, [x, y]) => { const [a, b] = art.parts[id].at; return `<path data-i="${id}" d="M${x} ${y}L${a} ${b}"/>`; };
  const flow = art.flow.flatMap(([k, p]) => (k === 'both' ? ['fuel', 'volt late'] : [k]).map(k => `<path class="${k}" d="M${p.map(q => q.join(' ')).join('L')}"/>`)).join('');
  const picture = `<div class="i-see" style="--zoom:${one(zoom)};--lo:${one((slim.lo - 12) / w)};--up:${one(-up / w)};--down:${one((down - h) / w)}"><div class="i-pic"><img src="${root}pictures/works/${c.id}.webp" width="${w}" height="${tall}" loading="lazy" alt="${esc(`The ${short(c)} drawn as glass, with its ${say.battery && !say.tank ? 'battery and motor' : 'engine, gearbox and tank'} inside`)}"></div>
<svg class="i-flow" viewBox="0 0 ${w} ${h}" aria-hidden="true">${flow}</svg><svg class="i-lines" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g class="flat">${list.map(id => lead(id, wide.at[id])).join('')}</g><g class="tall">${list.map(id => lead(id, slim.at[id])).join('')}</g>${list.map(id => `<circle data-i="${id}" cx="${art.parts[id].at[0]}" cy="${art.parts[id].at[1]}" r="8"/>`).join('')}</svg>
${list.map(id => { const [x, y] = wide.at[id], [X, Y] = slim.at[id]; return `<button type="button" data-i="${id}" aria-pressed="false" data-lit="${[...art.parts[id].box, ...art.parts[id].from].join(' ')}" style="--x:${one(x / w * 100)}%;--y:${one(y / h * 100)}%;--tx:${one(X / w * 100)}%;--ty:${one(Y / h * 100)}%">${NAME[id]}</button>`; }).join('')}</div>`;
  const text = ['all', ...list].map(id => { const [small, big, p, link] = say[id]; return `<div class="i-one${kind(id)}${id === 'all' ? ' on' : ''}" data-i="${id}"><h3><small>${esc(small || NAME[id])}</small> ${esc(F.whole(big))}</h3><p>${esc(p)}</p>${link || id !== 'all' ? `<p class="acts">${link ? `<a class="btn" href="${link[0]}">${esc(link[1])}</a>` : ''}${id !== 'all' ? '<button type="button" class="btn" data-i="all">Follow the power</button>' : ''}</p>` : ''}</div>`; }).join('');
  return `<section class="i-works night" id="works"><h2 data-rise>${esc(F.whole(`How the ${short(c)} works`))}<span class="sub">Tap any part.</span></h2>
${picture}
<div class="i-say" aria-live="polite">${text}</div><p class="i-note">Our own drawing of the ${esc(F.whole(`${short(c)} ${c.trim}`))}. It shows roughly where things sit, not exactly what they look like.</p></section>`;
}
