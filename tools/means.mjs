import { LOADS, LOSS } from './words.mjs';

// What a line of the spec sheet means, for the car it stands on: two or three short sentences under the line in "All the facts" (tools/car-page.mjs),
// with a way to the picture that shows it on "How cars work" (learn/). Every figure is worked out from our car files. The two that come from elsewhere,
// the weights of trailers and what frost costs an electric car, are the ones of learn/, where their sources stand.
const COUNT = ['', '', '', 'three', 'four', 'five', 'six', '', 'eight'], WHEELS = /AWD|4WD/;

// The same trim with all four wheels driven, where there is one: what it adds. For a hybrid beside its gas model, only its own versions count. A sentence that follows another one, or nothing where every version has it.
export function four({ V, deep, usd }, c) {
  const all = deep[c.id] ? V.sale(deep[c.id]) : [], own = c.kin && all.find(t => t.id === c.version)?.powertrain, sale = all.filter(t => !own || t.powertrain === own); if (['All', 'Four'].includes(c.drive) || !sale.length) return '';
  const fours = sale.filter(t => WHEELS.test(t.drive || '')), adds = fours.map(t => { const b = sale.find(o => o.name === t.name && !WHEELS.test(o.drive || '') && V.cab(o) === V.cab(t) && o.powertrain === t.powertrain); return b ? t.price - b.price : 0; }).filter(x => x > 0), it = fours.some(t => /4WD/.test(t.drive)) ? 'Four-wheel drive' : 'All-wheel drive', [lo, hi] = [Math.min(...adds), Math.max(...adds)];
  return adds.length ? ` ${it} adds ${usd(lo)}${hi > lo ? ` to ${usd(hi)}` : ''} on the same trim.` : fours.length ? ` ${it} comes with other trims.` : ' It isn’t sold with all-wheel drive.';
}

export function means({ F, V, U, CARS, deep, usd }, c, root) {
  const see = (id, t) => ` <a href="${root}learn/#${id}">${t}</a>`, ev = c.fuel === 'Electric', hybrid = c.fuel === 'Hybrid', truck = c.type === 'Truck', it = truck ? 'truck' : 'car', kinds = F.KINDS[c.type], low = l => Math.min(...l), high = l => Math.max(...l);
  // Where the cars of its kind begin and end, so that a number says something.
  const span = get => { const l = CARS.filter(o => o.type === c.type).map(get).filter(Boolean); return `our ${kinds} go from ${low(l)} to ${U.len(high(l))}.`; }, span$ = get => { const s = span(get); return ` ${s[0].toUpperCase()}${s.slice(1)}`; };

  const [, liters, turbo, v, n, helped] = c.engine?.match(/^([\d.]+)(?:L|-liter) (twin-turbo |turbo )?(?:flat )?(?:V(\d)|(\d)-cylinder)( hybrid)?/) || [], count = +(v || n);
  const engine = liters && `Its ${COUNT[count]} cylinders hold ${liters} liters of air and fuel together.${turbo ? ` ${turbo === 'turbo ' ? 'A turbo presses' : 'Two turbos press'} in more air, so it pulls like a larger engine.` : helped ? '' : count > 4 ? ' More cylinders usually run smoother and use more gas.' : ' Four is the usual number. More of them run smoother and use more gas.'}${helped ? ' An electric motor shares the work, and you never plug it in.' : c.fuel === 'Mild hybrid' ? ` A small electric helper smooths the stops and starts, but it can’t drive the ${it} by itself.` : ''}${helped ? see('engine/hybrid', 'See how a hybrid works') : ''}`;

  const per = o => o.hp / o.weight * 1000, all = CARS.filter(o => o.hp && o.weight).map(per).sort((a, b) => b - a), at = c.weight ? all.indexOf(per(c)) + 1 : 0;
  const power = `${at ? `That is ${Math.round(per(c))} hp for every 1,000 lb of ${it}, ${at <= all.length / 3 ? 'more than most' : at > all.length * 2 / 3 ? 'less than most' : 'about the middle'} of the ${CARS.length} we cover. ` : ''}${ev ? `The ${c.torque} lb-ft, called torque, are there from the first touch.` : 'You feel horsepower when you merge onto a highway, and the lb-ft, called torque, when you pull away or climb.'}${at ? see(`power/${c.id}`, 'See it against the others') : ''}`;

  const drive = { Front: `The front wheels pull the ${it}. It’s the simplest layout, and enough for most people.`, Rear: truck ? 'The back wheels push the truck. That works well with a load, but in snow an empty one spins them easily.' : ev ? 'The back wheels push the car, as in many electric cars.' : 'The back wheels push the car. That works well with a trailer on the back.', All: 'All four wheels can push, and it sends power where there is grip by itself. On snow that helps you get going, not stop.', Four: 'You switch it on yourself for snow, sand or steep ground, and it adds a low gear for slow climbs.' }[c.drive], more = four({ V, deep, usd }, c);

  const gears = +c.trans?.match(/^(\d+)-speed automatic/)?.[1], box = !c.trans ? '' : /manual/.test(c.trans) ? 'You can choose: shift by hand with a clutch, or let it shift by itself.' : /CVT/.test(c.trans) ? hybrid ? 'In a hybrid the name misleads. There is no belt inside: gears and electric motors share the work, so you never feel a shift.' : 'An automatic without fixed gears. A belt or chain slides between two pulleys, so it never shifts.' : hybrid && !gears ? 'Gears and electric motors share the work, so you never feel a shift.' : gears ? `It shifts by itself through ${gears} gears. You hear the engine drop with each one, which a CVT doesn’t do.` : ev ? 'One gear covers every speed, so there is nothing to shift.' : '';

  const may = F.tows(c), load = may.lb && [...LOADS].reverse().find(l => l[1] <= may.lb), next = may.lb && LOADS.find(l => l[1] > may.lb), lb = l => U.lb(l[1]), best = [...(c.pulls || [])].sort((a, b) => b.tow - a.tow)[0];
  const tow = may.no ? 'The heaviest trailer a maker allows, with everything in it. This car isn’t made for one.' : may.lb ? `The heaviest trailer the maker allows for this version, with everything in it. ${load ? `Enough for ${load[2]}${next ? `, not for ${next[2]} (about ${lb(next)})` : ''}.` : `That is less than ${next[2]} on its trailer (about ${lb(next)}).`}${best && best.tow > may.lb ? ` Of the versions we have a price for, the most is ${U.lb(best.tow)}, starting with the ${best.name} at ${usd(best.price)}.` : ''}` : best ? 'The heaviest trailer a maker allows, with everything in it.' : 'The heaviest trailer a maker allows. We found no limit for this car, so don’t plan to tow with it.';

  return {
    Version: `All these facts are for this version. On the others some of them differ. <a href="trims/">See every spec by trim</a>`, Engine: engine, Motor: `It pulls hard from standstill and makes hardly a sound.${see('engine/volt', 'See how it works')}`, Power: power, Drive: drive && `${drive}${more}${see(`drive/${c.drive.toLowerCase()}`, 'See it from above')}`, Transmission: box && box + see(ev ? 'gearbox/volt' : gears || /manual/.test(c.trans) ? 'gearbox/auto' : hybrid ? 'word-e-cvt' : 'gearbox/cvt', hybrid && !gears ? 'More about it' : 'See how it works'),
    Range: c.range && `On a full battery in mild weather. In hard frost, at 20°F, count on about ${Math.round(c.range * (1 - LOSS.cold[0]) / 5) * 5} miles.${see('cold/cold', 'See what cold does')}`,
    'Fuel economy': c.mpg && `That is ${(100 / c.mpg).toFixed(1)} gallons for every 100 miles. ${hybrid ? 'A hybrid saves most in the city, where it slows down and starts again.' : 'Stop-and-go driving in the city takes the most.'}${see(hybrid ? 'engine/hybrid' : 'engine/gas', 'See where the energy goes')}`,
    'Towing, up to': tow + see(may.lb ? `towing/${may.lb}` : 'towing', may.no ? 'See which cars can' : 'Try other trailers'),
    Wheelbase: c.wb && `From the front wheels to the back wheels. A longer one gives more room and a calmer ride, and needs more space to turn.${span$(o => o.wb)}`,
    'Ground clearance': c.clear && `The gap between the road and the lowest part of the ${it}. More of it helps in deep snow and on rough tracks.${span$(o => o.clear)}`,
    Legroom: c.legR && `How much room your legs have. In back, ${span(o => o.legR)}`,
    Cargo: c.cargo && `A cubic foot is a box one foot long, wide and high. <a href="${root}fit/#${c.id}">Try your own things in it</a>`,
    'Basic warranty': c.warrantyBasic && 'The maker repairs most faults for free until the years or the miles run out, whichever comes first.',
    'Engine and transmission': c.warrantyPower && `The same for ${ev ? 'the battery and the motor' : 'the engine, the gearbox and what drives the wheels'}, and it lasts longer.`,
  };
}
