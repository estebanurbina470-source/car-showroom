import { cabinArt, cabinFew, cabinBoxes, cabinRings } from './cabin.mjs';
import { ends, size } from './works.mjs';
import { pieces } from './pieces.mjs';

// The page with every car (tools/list-page.mjs) shows them in more ways than from the front: every cabin from the driver's seat, and every car as glass. One part is chosen for all of them at once: every cabin moves to its screen, every engine lights up.
// This file writes down, for each car and each part, where the part is in its picture, what it says in two or three words, what it is sorted by and which group it stands in. js/cars.js puts the wall together, and css/wall.css is its look. Four of the cabins also stand on the front page (`quartet` below).
// The pictures are made by tools/wall-pictures.py: pictures/works/small/ here, and pictures/cars/in/ beside the photographs, which are not in this repository.
export const KINDS = [['', '', 'Every car'], ['t', 'SUV', 'SUVs'], ['t', 'Truck', 'Pickups'], ['t', 'Sedan', 'Sedans'], ['f', 'ybrid', 'Hybrids'], ['f', 'Electric', 'Electric']];
const near = l => l.map(f => Math.abs(f.by)).filter(n => n < 1e5), low = l => Math.min(...near(l)), high = l => Math.max(...near(l)), much = n => n.toLocaleString('en-US'), of = (l, g) => `${l.filter(f => f.group === g).length} of ${l.length}`, span = (l, unit) => low(l) !== high(l) ? `From ${much(low(l))} to ${much(high(l))} ${unit}.` : `${much(high(l))} ${unit}.`, from = (l, not) => l.some(f => f.group === 'yes') ? `From $${much(low(l.filter(f => f.group === 'yes')))}.` : not;
// For each part: its name on the button, the heading, what the cars come to (l: their short facts), a sentence about the part, and the titles of the groups they stand in.
const SAY = {
  seat: { to: 'cabin', others: 'It is not in our photos of these.', gone: 'No photo of the inside yet', none: { climate: 'No photo of it yet', gear: 'No photo of it yet', tray: 'Not confirmed' }, parts: {
    all: ['All', 'Every cabin', l => `${l.length} cars from the driver’s seat.`, 'Pick a part, and every cabin moves to it.'],
    screen: ['Screen', 'How big is the screen?', l => span(l, 'inches'), 'Measured corner to corner, like a TV. Sorted by the biggest one each car can have.'],
    cluster: ['Driver display', 'Dials or a display?', l => `${of(l, 'dials')} have real dials.`, 'It sits behind the wheel and shows your speed, your range and warnings.', { dials: 'Real dials', screen: 'A display', none: 'Nothing behind the wheel' }],
    wheel: ['Steering wheel', 'A warm steering wheel', l => from(l, 'None of these has one.'), 'It warms your hands long before the heater does. The price is the cheapest version that has it.'],
    climate: ['Heat and air', 'Knobs or a screen?', l => `${of(l, 'feel')} work by feel.`, 'You find a knob while you watch the road. A smooth panel or a screen makes you look away.', { feel: 'By feel', half: 'A bit of both', look: 'Only by looking' }],
    gear: ['Gear selector', 'Lever, stalk or dial?', l => `${of(l, 'lever')} have a lever.`, 'A stalk behind the wheel or a dial leaves more room between the seats.', { lever: 'A lever between the seats', stalk: 'A stalk behind the wheel', other: 'A dial or the screen' }],
    tray: ['Phone tray', 'Charging without a cable', l => from(l, 'Only for extra money.'), 'Lay the phone down, and it charges. The price is the cheapest version that does it.'] } },
  glass: { to: 'works', others: 'These come without a hitch in our drawings.', gone: 'Not confirmed', none: { engine: 'No engine', gearbox: 'No gearbox', range: 'No official mileage yet', hitch: 'Not made to tow, or no limit published' }, note: 'These are our own drawings. They show roughly where things sit.', parts: {
    all: ['Power', 'Every car, see-through', () => 'Orange is gas, blue is electric.', 'Pick a part, and it lights up in every car.'],
    engine: ['Engine', 'Every engine', l => span(l, 'hp'), 'In the cheapest version of each car. More of it helps with a load, a trailer or a hill.'],
    gearbox: ['Gearbox', 'Gears or no gears?', l => `${of(l, 'slide')} have no fixed gears.`, 'Without steps the engine stays where it burns the least. With gears the car feels more direct.', { slide: 'No fixed gears', step: 'Shifts by itself' }],
    wheels: ['Wheels', 'Which wheels pull?', l => `All four are standard on ${of(l, 'four')}.`, 'Two are enough on dry roads. All four get you going in snow and mud. They don’t help you stop.', { front: 'The front wheels', rear: 'The back wheels', four: 'All four' }],
    range: ['Range', 'How far do they go?', l => span(l, 'miles'), 'On one tank or one full battery, in a mix of city and highway.'],
    gap: ['Clearance', 'How high do they sit?', l => span(l, 'inches'), 'The room between the road and the lowest part of the car. It counts on snow and dirt roads.'],
    hitch: ['Towing', 'What can they pull?', l => span(l, 'pounds'), 'The highest limit we could confirm for each car. The right engine and equipment can raise it.'] } }
};
const GAS = ['engine', 'gearbox', 'motors', 'battery', 'motor', 'wheels', 'tank'];
export function wall(kit, root) {
  const { CARS, works, usd, has, deep } = kit, glass = {}, seat = {}, cell = ([x, y, w, h], [X, Y], { w: W, h: H, tall }) => [x / W, y / H, w / W, h / H, W / w, X / (W - w), Y / (tall - h)].map(n => +n.toFixed(4));
  for (const c of CARS) {
    const art = works[c.id], p = art?.parts, few = {}, put = (id, parts, text, by, group) => { few[id] = { text, by, group, at: parts.every(k => p[k]) ? parts : null }; }, power = c.fuel === 'Electric' ? 'volt' : /^Hybrid/.test(c.fuel) ? 'mix' : 'fuel';
    if (p && has(`pictures/works/small/${c.id}.webp`)) {
      const four = /All|Four/.test(c.drive), far = c.fuel === 'Electric' ? c.range : c.tank && c.mpg && Math.round(c.tank * c.mpg / 10) * 10, gears = parseInt(/(\d+)-speed automatic/.exec(c.trans || '')?.[1]);
      put('all', GAS.filter(k => p[k]), `${{ volt: 'Electric', mix: 'Hybrid', fuel: 'Gas' }[power]}, ${c.hp} hp`, 0, power);
      if (p.engine) put('engine', ['engine'], `${c.hp} hp`, -c.hp);
      if (p.motors) put('gearbox', ['motors'], 'Two motors, no gears', 1, 'slide'); else if (p.gearbox) put('gearbox', ['gearbox'], /CVT/.test(c.trans) ? 'CVT' : gears ? `${gears} gears` : 'Not confirmed', /CVT/.test(c.trans) ? 0 : gears ? 20 - gears : 99, /CVT/.test(c.trans) ? 'slide' : 'step');
      put('wheels', ['wheels'], four ? 'On every version' : c.awd ? `All four from ${usd(c.awd.price)}` : c.awdUnpriced ? 'All four cost extra' : `Only the ${c.drive === 'Rear' ? 'back' : 'front'} wheels`, four ? c.price : c.awd ? c.awd.price : 1e7, four ? 'four' : c.drive === 'Rear' ? 'rear' : 'front');
      if (far) put('range', [c.fuel === 'Electric' ? 'battery' : 'tank'], `${c.fuel === 'Electric' ? '' : 'About '}${far} miles`, -far, c.fuel === 'Electric' ? 'charge' : 'tank');
      if (c.clear) put('gap', [p.gap ? 'gap' : 'wheels'], `${c.clear} inches`, -c.clear);
      const pull = Math.max(c.tow || 0, ...(c.pulls || []).map(t => t.tow)); if (pull) put('hitch', ['hitch'], `${pull.toLocaleString('en-US')} pounds`, -pull);
      const { x0, x1, y0, y1 } = ends(art); glass[c.id] = { box: [x0, x1, y0, y1], size: size(c), cut: Object.fromEntries([...new Set(Object.values(few).flatMap(f => f.at || []))].map(k => [k, cell(p[k].box, p[k].from, art)])), few };
    }
    const cab = has(`pictures/cars/in/${c.id}.webp`) && cabinArt(kit, c); if (deep[c.id]) seat[c.id] = cab ? { cut: cabinBoxes(cab), ring: cabinRings(cab), few: cabinFew(kit, c, cab) } : { few: cabinFew(kit, c) };
  }
  // What the cars come to, for all of them and for each kind.
  const told = (way, at, cars) => ({ ...SAY[way], at, cars, parts: Object.fromEntries(Object.entries(SAY[way].parts).map(([id, [name, head, sum, say, sets]]) => [id, { name, head, say, ...(sets && { sets }), sums: Object.fromEntries(KINDS.map(([k, v, title]) => [k ? title.toLowerCase() : '', CARS.filter(c => !k || (k === 't' ? c.type === v : c.fuel.includes(v))).map(c => cars[c.id]?.few[id]).filter(Boolean)]).filter(([, l]) => l.length).map(([k, l]) => [k, sum(l)])) }]).filter(([, p]) => p.sums[''])) });
  const many = l => Object.values(l).filter(c => c.cut).length > 5; return { ...(many(seat) && { seat: told('seat', `${root}pictures/cars/in/`, seat) }), ...(many(glass) && { glass: told('glass', `${root}pictures/works/small/`, glass) }) };
}

// "Knobs or a screen?" on the front page: four cabins that answer it in four ways, and a row of parts to choose from. js/front.js moves them.
const FOUR = ['honda-cr-v', 'jeep-wrangler', 'hyundai-ioniq-5', 'tesla-model-y'], SMALL = [FOUR[0], FOUR[3]] /* a phone shows these two, from lighter files (tools/wall-pictures.py) */, PARTS = ['climate', 'screen', 'cluster', 'wheel', 'gear'];
export function quartet(kit, seat) {
  const { CARS, MEDIA, F, name } = kit, { text } = pieces(kit), cars = seat && FOUR.map(id => CARS.find(c => c.id === id)).filter(c => c && seat.cars[c.id]?.cut); if (cars?.length !== 4) return '';
  // The frame is a square, and the photograph is 3 wide and 2 high. It moves until the part fills most of the frame, and never so far that an edge shows.
  const view = (c, id) => { const { cut, few } = seat.cars[c.id], [x, y, w, h] = cut[few[id].at].map(n => n / 100), k = Math.max(1, Math.min(.8 / (1.5 * w), .56 / h, 2.1)), wide = 1 / (1.5 * k), high = 1 / k, left = Math.min(1 - wide, Math.max(0, x + w / 2 - wide / 2)), up = Math.min(1 - high, Math.max(0, y + h / 2 - high * .42)); return `--k:${k.toFixed(3)};--x:${(-left * 100).toFixed(2)}%;--y:${(-up * 100).toFixed(2)}%`; };
  const one = c => { const { few, ring } = seat.cars[c.id], v = MEDIA[c.id].views, cab = v.cabin, at = Object.fromEntries(PARTS.map(id => [id, [few[id].text, few[id].at, view(c, id), ring[few[id].at]]])), [says, to, move, d] = at[PARTS[0]]; return `<a class="u-car" href="cars/${c.id}/#cabin/${to}" data-at="${text(JSON.stringify(at))}"><i style="${move}">${SMALL.includes(c.id) ? `<picture><source media="(max-width:760px)" srcset="pictures/cars/in/${c.id}.webp">` : ''}<img src="${cab.src || v.src}"${cab.half == null ? '' : ` data-half="${cab.half}"`} loading="lazy" alt="">${SMALL.includes(c.id) ? '</picture>' : ''}<svg viewBox="0 0 1500 1000" aria-hidden="true"><path d="${d}"/></svg></i><span><b>${text(F.whole(name(c)))}</b><strong>${says}</strong></span></a>`; };
  const first = seat.parts[PARTS[0]];
  return `<section class="u-in" id="inside"><div class="open"><h2 data-rise>${first.head}</h2><p class="sub" role="status">${first.sums['']}</p><div class="tabs" role="group" aria-label="Which part">${PARTS.map((id, i) => `<button type="button" data-part="${id}" data-head="${seat.parts[id].head}" data-sum="${seat.parts[id].sums['']}" data-say="${text(seat.parts[id].say)}" aria-pressed="${!i}">${seat.parts[id].name}</button>`).join('')}</div></div>
<div class="u-four">${cars.map(one).join('')}</div>
<div class="u-more"><p>${text(first.say)}</p><a class="btn main" href="cars/#inside/${PARTS[0]}">See every cabin</a></div></section>`;
}
