// Best cars by type of buyer: the rules, the ranking and the wording.
// Shared by tools/build-pages.mjs, which writes each page, and js/guide.js, where a visitor can switch a rule off or move the dial.
globalThis.Best = (() => {
  const F = Facts, { usd, short, BASE } = F, YEARS = 5, num = n => n.toLocaleString('en-US'), feet = n => `${Math.floor(Math.round(n) / 12)} ft ${Math.round(n) % 12} in`, cap = t => t[0].toUpperCase() + t.slice(1);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // What a car has to have. `ok` answers true or false, or null where nobody has published the figure. `but` says how it falls short, and `shy` whether that was close.
  // A rule marked `fixed` is what the page is about, so it cannot be switched off.
  const STARS = { id: 'crash', say: '5-star crash rating', ok: c => c.stars ? c.stars >= 5 : null, but: c => c.stars ? `${c.stars} of 5 stars in the crash tests` : 'No overall crash rating yet', shy: () => true };
  const LEG = n => ({ id: 'leg', say: `${n} in of rear legroom`, ok: c => c.legR == null ? null : c.legR >= n, but: c => c.legR == null ? 'No published rear legroom' : `${c.legR} in of rear legroom`, shy: c => c.legR >= n - 2 });
  const TRUNK = n => ({ id: 'trunk', say: `${n} cu ft of trunk`, ok: c => F.cargoRow(c) % 3 === 0 || c.cargo == null ? null : c.cargo >= n, but: c => F.cargoRow(c) === 3 ? 'Trunk size known only behind the third row' : c.cargo == null ? 'No published trunk size' : `${c.cargo} cu ft of trunk`, shy: c => F.cargoRow(c) && (c.cargo == null || c.cargo >= n - 4) });

  // What decides the order: the lowest number wins.
  const own = (c, miles) => F.perMile(c, { ...BASE, miles })?.all ?? null, OWN = 'The order is the cost to own for five years: lost value, delivery, loan interest, gas or charging, insurance and upkeep.';
  // For people who drive for a living: the car, and everything that keeps it moving. Nothing comes off for selling it, because so many miles leave little.
  const work = (c, x) => { const fuel = F.fuelCost(c, { ...BASE, miles: x.dial, power: x.road ? ROAD : BASE.power }); return fuel == null || c.dest == null || !c.own ? null : c.price + c.dest + YEARS * (fuel + x.dial * c.own.upkeep / 100); };
  const ROAD = 43.7, trip = d => d * 2 * 240 + 5000, MILES = { say: 'Miles you drive a year', min: 5000, max: 40000, step: 1000, at: 12000, show: num, tell: v => `${num(v)} miles a year` };

  // The cheapest version rated for a trailer, and the most any version can pull.
  const hauls = (c, x) => c.pulls?.find(t => t.tow >= x.dial), most = c => c.pulls?.length ? Math.max(...c.pulls.map(t => t.tow)) : null, mid = c => c.cargo3 != null ? ', third row folded' : '';

  // Figures shown beside each car, and what one can do better than the rest.
  const BIT = {
    leg: c => c.legR && [`${c.legR} in`, 'rear legroom'], trunk: c => c.type !== 'Truck' && c.cargo && [`${c.cargo} cu ft`, F.cargoRow(c) === 3 ? 'behind third row' : `trunk${mid(c)}`], third: c => (c.cargo3 || F.cargoRow(c) === 3 && c.cargo) && [`${c.cargo3 || c.cargo} cu ft`, 'behind third row'],
    mpg: c => c.kwh ? c.range && [`${c.range} mi`, 'range'] : c.mpg && [`${c.mpg} mpg`, 'combined'], hwy: c => c.kwh ? c.range && [`${c.range} mi`, 'range'] : c.hwy && [`${c.hwy} mpg`, 'highway'], city: c => c.kwh ? c.range && [`${c.range} mi`, 'range'] : c.city && [`${c.city} mpg`, 'city'],
    price: c => [usd(c.price), 'to buy'], seats: c => [c.seats, 'seats'], clear: c => c.clear && [`${c.clear} in`, 'off the ground'], pull: (c, x) => hauls(c, x) && [`${num(hauls(c, x).tow)} lb`, 'this one tows'], back: (c, x) => { const l = hauls(c, x)?.leg ?? c.legR; return l && [`${l} in`, 'rear legroom']; }, long: c => [feet(c.len), 'long'], turn: c => c.turn && [`${c.turn} ft`, 'to turn around'], legs: c => c.legF && [`${c.legF} in`, 'front legroom'], head: c => c.headF && [`${c.headF} in`, 'front headroom'],
  };
  const EDGE = {
    price: [c => -c.price, c => `the lowest price of these, ${usd(c.price)}`], mpg: [c => c.kwh ? -1 : c.mpg, c => `the best gas mileage of these, ${c.mpg} mpg`], leg: [c => c.legR, c => `the most rear legroom of these, ${c.legR} in`], trunk: [c => c.type === 'Truck' ? -1 : c.cargo, c => `the biggest trunk of these, ${c.cargo} cu ft${mid(c)}`],
    clear: [c => c.clear, c => `the most room under the car, ${c.clear} in`], pull: [most, (c, x) => hauls(c, x).tow === most(c) ? `it tows the most of these, ${num(most(c))} lb` : `up to ${num(most(c))} lb in other versions, the most of these`], back: [(c, x) => hauls(c, x)?.leg ?? c.legR, (c, x) => `the most rear legroom of these, ${hauls(c, x)?.leg ?? c.legR} in`], long: [c => -c.len, c => `the shortest of these, ${feet(c.len)}`], legs: [c => c.legF, c => `the most front legroom of these, ${c.legF} in`], head: [c => c.headF, c => `the most front headroom of these, ${c.headF} in`],
  };

  // Sources for the tips.
  const CARS = 'https://www.cars.com/articles/', TIPS = {
    seats: ['Cars.com’s child seat testers gave the 2025 Hyundai Tucson Hybrid and Subaru Crosstrek straight As for fitting child seats.', CARS + '2025-best-cars-for-car-seats-512646/'],
    three: ['Three child seats side by side fit in the back of the Jeep Grand Cherokee, Chevrolet Silverado 1500, Ford F-150, GMC Sierra 1500, Ram 1500 and Toyota Tundra, in Cars.com’s own tests of 2025 and 2026 models.', CARS + 'which-cars-fit-3-car-seats-436141'],
    age: ['Insurance depends on your age. Full coverage averages $4,641 a year at 20 and $2,167 at 40. Our five-year costs are for a 40-year-old, so get a quote before you choose.', 'https://www.insurance.com/auto-insurance/average-cost-car-insurance'],
    uber: ['Uber asks for four doors and five seats, and for seven seats to drive XL. In Chicago the car can be up to 15 years old. Every city sets its own rules, so check yours.', 'https://www.uber.com/drive/chicago/vehicle-requirements/'],
    miles: ['We start at 32,500 miles a year because that is what a full-time app driver in New York drives, in a 2024 study for the city.', 'https://www.nyc.gov/assets/tlc/downloads/pdf/driver_expense_report.pdf'],
    plug: ['Public chargers average 43.7¢ per kWh. We count 19¢ at home. That gap decides whether an electric car pays off.', 'https://gasprices.aaa.com/ev-charging-prices/'],
    tires: ['All-wheel drive gets you going. Tires stop you. In Consumer Reports’ tests an all-wheel-drive Honda CR-V took almost 700 feet to stop from 60 mph in snow on all-season tires. On winter tires, in a later test, about 300.', 'https://www.consumerreports.org/cro/magazine/2015/09/do-you-really-need-awd-in-the-snow/index.htm'],
    hitch: ['Weigh the trailer with everything in it. About 10 to 15 percent of that should rest on the hitch, and people and bags use up part of what the car can carry.', 'https://mwg.aaa.com/via/car/safe-towing-tips'],
  };

  const GUIDES = [
    { id: 'families', by: 'families', who: 'Families', h: 'Best cars for families', lead: 'Room in the back, a real trunk, top marks in the crash tests, and the lowest cost over five years.', win: 'Room for the family, and the least to own',
      rules: [STARS, LEG(37), TRUNK(30)], dial: MILES, rank: { of: (c, x) => own(c, x.dial), unit: 'to own for five years', how: OWN }, bits: ['leg', 'trunk', 'mpg'], edge: ['price', 'mpg', 'leg', 'trunk'], want: 'blind', tips: [TIPS.seats] },
    { id: 'three-kids', by: 'three kids or more', who: 'Three kids or more', h: 'Best cars for three kids or more', lead: 'A third row, top marks in the crash tests, and the lowest cost over five years.', win: 'Three rows, and the least to own',
      rules: [{ id: 'seats', say: '7 seats or more', fixed: true, ok: c => c.seats >= 7, but: c => `${c.seats} seats in the cheapest version`, shy: c => c.seats === 6 }, STARS], dial: MILES, rank: { of: (c, x) => own(c, x.dial), unit: 'to own for five years', how: OWN }, bits: ['seats', 'third', 'leg'], edge: ['price', 'mpg', 'leg'], want: 'blind', tips: [TIPS.three, ['A minivan may suit you better than anything here. We don’t have minivans yet.']] },
    { id: 'first-car', by: 'a first car', who: 'First-time buyers', h: 'Best first cars', lead: 'Easy to afford, cheap to keep, and good in a crash.', win: 'Under your limit, and the least to own',
      rules: [{ id: 'price', say: x => `Under ${usd(x.dial)}`, fixed: true, ok: (c, x) => c.price <= x.dial, but: c => `It starts at ${usd(c.price)}`, shy: (c, x) => c.price <= x.dial + 1500 }, STARS], dial: { say: 'The most you want to pay', min: 23000, max: 45000, step: 500, at: 30000, show: usd, tell: v => `a ${usd(v)} limit` }, rank: { of: c => own(c, BASE.miles), unit: 'to own for five years', how: OWN }, bits: ['price', 'mpg', 'leg'], edge: ['price', 'mpg', 'leg', 'trunk'], want: 'blind', tips: [TIPS.age] },
    { id: 'taxi-and-ride-share', by: 'taxi and ride-share work', who: 'Taxi and ride-share drivers', h: 'Best cars for taxi and ride-share drivers', lead: 'Room for riders and their bags, and the least to buy and run when you drive all day.', win: 'Room for riders, and the least to buy and run',
      rules: [LEG(37), TRUNK(14), STARS], road: true, dial: { say: 'Miles you drive a year', min: 10000, max: 80000, step: 2500, at: 32500, show: num, tell: v => `${num(v)} miles a year` }, rank: { of: work, unit: 'to buy and run for five years', how: 'The order is what five years on the road cost: the car, delivery, gas or charging, service, repairs and tires. We leave out insurance for paid driving, licenses, and what the car might sell for after so many miles.' }, bits: ['leg', 'trunk', 'city'], edge: ['price', 'mpg', 'leg', 'trunk'], tips: [TIPS.uber, TIPS.miles, TIPS.plug] },
    { id: 'long-commutes', by: 'a long commute', who: 'Long commutes', h: 'Best cars for a long commute', lead: 'High gas mileage on the highway, and the lowest cost at the miles you drive.', win: 'Easy on gas, and the least to own',
      rules: [{ id: 'far', say: '40 mpg on the highway, or electric', ok: c => c.kwh ? true : c.hwy == null ? null : c.hwy >= 40, but: c => c.hwy == null ? 'No published highway figure' : `${c.hwy} mpg on the highway`, shy: c => c.hwy >= 37 }, STARS], dial: { say: 'Miles to work, one way', min: 10, max: 90, step: 5, at: 40, show: num, tell: v => `${v} miles each way` }, rank: { of: (c, x) => own(c, trip(x.dial)), unit: 'to own for five years', how: OWN + ' We count 240 workdays a year, there and back, and 5,000 other miles.' }, bits: ['hwy', 'leg', 'price'], edge: ['price', 'mpg', 'leg', 'trunk'], want: 'cruise', tips: [] },
    { id: 'snow-and-dirt-roads', by: 'snow and dirt roads', who: 'Snow and dirt roads', h: 'Best cars for snow and dirt roads', lead: 'All four wheels driven, room under the car, and the lowest price that gets you both.', win: 'All four wheels driven, for the least money',
      rules: [{ id: 'awd', say: 'All-wheel or four-wheel drive', fixed: true, ok: c => !!c.awd, but: c => c.awdUnpriced ? 'We don’t have the price of its cheapest version with all wheels driven yet' : 'No version with all-wheel drive that we know of', shy: () => false }, { id: 'clear', say: x => `${x.dial} in off the ground`, fixed: true, ok: (c, x) => c.clear == null ? null : c.clear >= x.dial, but: c => c.clear == null ? 'No published ground clearance' : `${c.clear} in off the ground`, shy: (c, x) => c.clear == null || c.clear >= x.dial - .5 }, STARS], dial: { say: 'Inches off the ground, at least', min: 7, max: 9, step: .5, at: 8, show: String, tell: v => `${v} inches` }, rank: { of: c => c.awd?.price ?? null, unit: 'with all four wheels driven', sure: true, how: 'The order is the price of the cheapest version with all-wheel or four-wheel drive, before delivery.' }, ver: c => c.awd?.name, bits: ['clear', 'mpg', 'trunk'], edge: ['clear', 'mpg', 'leg'], want: 'warm', tips: [TIPS.tires] },
    { id: 'towing', by: 'towing', who: 'Boats and campers', h: 'Best cars for towing', lead: 'Tell us what your trailer weighs. These are the cheapest ones rated to pull it.', win: 'Rated for your trailer, for the least money',
      rules: [{ id: 'tow', say: x => `Rated to tow ${num(x.dial)} lb`, fixed: true, ok: (c, x) => c.pulls?.length ? c.pulls.some(t => t.tow >= x.dial) : null, but: c => most(c) == null ? 'No published towing limit' : `It tows ${num(most(c))} lb at most`, shy: (c, x) => c.pulls?.some(t => t.tow >= x.dial - 500) }, STARS], off: ['crash'], dial: { say: 'Your loaded trailer, in pounds', min: 1500, max: 9000, step: 250, at: 5000, show: num, tell: v => `${num(v)} pounds` }, rank: { of: (c, x) => c.pulls?.find(t => t.tow >= x.dial)?.price ?? null, unit: 'for a version rated for it', sure: true, how: 'The order is the price of the cheapest version we know is rated for that weight, before delivery. Pickups are priced with four doors. Some versions need a towing package, so check yours.' }, ver: (c, x) => c.pulls.find(t => t.tow >= x.dial)?.name, bits: ['pull', 'seats', 'back'], edge: ['pull', 'back'], tips: [TIPS.hitch] },
    { id: 'city-parking', by: 'city parking', who: 'City parking', h: 'Best cars for city parking', lead: 'Short enough for a tight spot, good in a crash, and cheap to keep.', win: 'Short, and the least to own',
      rules: [{ id: 'len', say: x => `${feet(x.dial)} long at most`, fixed: true, ok: (c, x) => c.len <= x.dial, but: (c, x) => `${+(c.len - x.dial).toFixed(1)} in too long`, shy: (c, x) => c.len <= x.dial + 2 }, STARS], dial: { say: 'The longest car that fits', min: 177, max: 200, step: 1, at: 183, show: feet, tell: v => feet(v) }, rank: { of: c => own(c, BASE.miles), unit: 'to own for five years', how: OWN }, bits: ['long', 'turn', 'city'], edge: ['long', 'price', 'mpg', 'trunk'], want: 'blind', tips: [] },
    { id: 'tall-drivers', by: 'tall drivers', who: 'Tall drivers', h: 'Best cars for tall drivers', lead: 'Room for long legs and a tall head, then the lowest cost over five years.', win: 'Room to stretch, and the least to own',
      rules: [{ id: 'legs', say: '42.5 in of front legroom', ok: c => c.legF == null ? null : c.legF >= 42.5, but: c => c.legF == null ? 'No published front legroom' : `${c.legF} in of front legroom`, shy: c => c.legF == null || c.legF >= 42 }, { id: 'head', say: '39 in of front headroom', ok: c => c.headF == null ? null : c.headF >= 39, but: c => c.headF == null ? 'No published front headroom' : `${c.headF} in of front headroom`, shy: c => c.headF == null || c.headF >= 38 }, STARS], dial: MILES, rank: { of: (c, x) => own(c, x.dial), unit: 'to own for five years', how: OWN }, bits: ['legs', 'head', 'mpg'], edge: ['legs', 'head', 'price', 'mpg'], tips: [['A moonroof lowers the ceiling. In the Honda CR-V, headroom drops from 40 inches to 38.2 in the trims that have one. Headroom here is for the cheapest version.']] },
  ];
  const WANT = { blind: 'Blind spot warning', cruise: 'Adaptive cruise control', warm: 'Heated front seats' };
  const guide = id => GUIDES.find(g => g.id === id), say = (r, x) => typeof r.say === 'function' ? r.say(x) : r.say;

  // Runs a guide. x: { dial, off: [ids of rules switched off], road: an electric car charges on the road }.
  function run(g, cars, x = {}) {
    x = { dial: g.dial.at, off: g.off || [], road: false, ...x }; const on = g.rules.filter(r => !x.off.includes(r.id));
    const all = cars.map(c => ({ c, v: g.rank.of(c, x), miss: on.filter(r => r.ok(c, x) !== true) })).filter(r => r.v != null).sort((a, b) => a.v - b.v || a.c.price - b.c.price), picks = all.filter(r => !r.miss.length), third = picks[Math.min(2, picks.length - 1)];
    // Just missed: it would be in the first three but for one rule, and it was close or not rated yet.
    const near = all.filter(r => r.miss.length === 1 && r.miss[0].shy(r.c, x) && (!third || r.v < third.v)).slice(0, 3);
    let left = cars; const steps = on.map(r => { left = left.filter(c => r.ok(c, x) === true); return [say(r, x), left.length]; });
    return { g, x, on, picks, near, steps, total: cars.length };
  }
  // Where the first place changes hands as the dial goes up, or else as it goes down: [value, car].
  function turn(r, cars) {
    const { g, x } = r, top = r.picks[0]?.c; if (!top) return null;
    for (const dir of [1, -1]) for (let v = x.dial + dir * g.dial.step; v <= g.dial.max && v >= g.dial.min; v += dir * g.dial.step) { const n = run(g, cars, { ...x, dial: v }).picks[0]?.c; if (n && n !== top) return [v, n, dir]; }
    return null;
  }

  const edges = (c, r) => r.picks.length < 3 ? [] : r.g.edge.filter(k => { const f = EDGE[k][0], l = r.picks.map(p => f(p.c, r.x)), v = f(c, r.x); return v != null && v !== -1 && l.every(o => o != null) && l.filter(o => o >= v).length === 1; }).slice(0, 2).map(k => EDGE[k][1](c, r.x));
  function why(i, r) {
    const { c, v } = r.picks[i], top = r.picks[0], next = r.picks[1], e = edges(c, r), gap = Math.round(i ? v - top.v : next ? next.v - v : 0), of = c => `the ${esc(short(c))}`;
    if (e.length > 1) e[1] = e[1].replace(' of these', '');
    return [i ? gap ? `${usd(gap)} more than ${of(top.c)}.` : `The same as ${of(top.c)}.` : next ? gap ? `${usd(gap)} less than the next one, ${of(next.c)}.` : `The same as ${of(next.c)}.` : 'The only one that has it all.', e.length && `${cap(e.join(', and '))}.`].filter(Boolean).join(' ');
  }
  // The cheapest version with one more thing worth having, where every cheaper one is known to go without it.
  const extra = (g, c) => { const w = g.want && c.get?.[g.want]; return w ? w === 1 ? `${WANT[g.want]} is included.` : `${WANT[g.want]} comes with the ${esc(w[0])}, ${usd(w[1])}.` : ''; };

  // One car in the ranking. `pic` draws its picture and `save` its button, which differ between the builder and the browser.
  function row(i, r, { root, pic, save = () => '' }) {
    const { c, v } = r.picks[i], { g, x } = r, url = `${root}cars/${c.id}/`, bits = g.bits.map(k => BIT[k](c, x)).filter(Boolean), top = Math.max(...r.picks.map(p => p.v)), ver = g.ver?.(c, x) || c.trim;
    return `<li data-id="${c.id}"><a class="shot" href="${url}" tabindex="-1" aria-hidden="true">${pic(c, i)}</a><div class="told"><h3><a href="${url}">${esc(F.name(c))}</a> <small>${esc(ver)}</small></h3><p>${why(i, r)}${extra(g, c) ? ` ${extra(g, c)}` : ''}</p></div><ul class="bits">${bits.map(b => `<li><b>${b[0]}</b>${b[1]}</li>`).join('')}</ul><div class="paid"><b>${usd(v)}</b><i class="${g.rank.sure ? '' : 'guess'}" style="--w:${(v / top).toFixed(4)}"></i></div>${save(c)}</li>`;
  }
  const missed = (r, root) => r.near.map(n => `<li><a href="${root}cars/${n.c.id}/">${esc(F.name(n.c))}</a><b>${usd(n.v)}</b><span>${esc(n.miss[0].but(n.c, r.x))}</span>${n.miss[0].fixed ? '' : `<button type="button" data-rule="${n.miss[0].id}">Count it anyway</button>`}</li>`).join('');
  const funnel = r => [[`New cars we cover`, r.total], ...r.steps].map(([t, n], i) => `<li style="--w:${(n / r.total).toFixed(3)}"><b>${n}</b><span>${i > 1 ? 'also: ' : ''}${esc(t)}</span></li>`).join('');
  return { GUIDES, WANT, guide, run, turn, say, why, row, missed, funnel, feet, YEARS };
})();
