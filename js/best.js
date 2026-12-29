// Best cars by type of buyer: the rules, the ranking and the wording.
// Shared by tools/build-pages.mjs, which writes each page, and js/guide.js, where a visitor can switch a rule off or move the dial.
globalThis.Best = (() => {
  // A ranking shows its first FEW cars, and its scale of cost covers at least the first SPAN. `feet` rounds a length up, so that a car never reads as short enough for a spot it doesn't fit.
  const F = Facts, { usd, short, BASE } = F, YEARS = 5, FEW = 3, SPAN = 7, num = n => n.toLocaleString('en-US'), feet = n => { n = Math.ceil(n - .01); return `${Math.floor(n / 12)} ft ${n % 12} in`; }, cap = t => t[0].toUpperCase() + t.slice(1), lower = t => t.replace(/^(?:No|It|An?|We|Trunk) /, w => w.toLowerCase());
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // What a car has to have. `ok` answers true or false, or null where nobody has published the figure. `but` says how it falls short, and `shy` whether that was close.
  // A rule marked `fixed` is what the page is about, so it cannot be switched off.
  const STARS = { id: 'crash', say: '5-star crash rating', ok: c => c.stars ? c.stars >= 5 : null, but: c => c.stars ? `${c.stars} of 5 stars in the crash tests` : 'No overall crash rating yet', shy: () => true, brief: c => c.stars ? `${c.stars} of 5 stars` : 'Not rated yet' };
  // The insurance institute's front crash test has had a passenger in the back seat since 2022. A car that keeps that passenger safe gets Good or Acceptable.
  const WEAK = { Poor: 'the lowest result', Marginal: 'the second-lowest result' }, BACK_AT = 'for the passenger in back in the insurance institute’s front crash test', BACK = { id: 'back', say: 'Back seat crash test', ok: c => c.backSeat ? !WEAK[c.backSeat] : null, but: c => c.backSeat ? `${c.backSeat}, ${WEAK[c.backSeat]}, ${BACK_AT}` : c.kin ? 'No crash test result for the hybrid with a passenger in back' : 'No crash test result with a passenger in back', shy: () => true, brief: c => c.backSeat || 'No result yet' };
  const LEG = n => ({ id: 'leg', say: `${n} in of rear legroom`, ok: c => c.legR == null ? null : c.legR >= n, but: c => c.legR == null ? 'No published rear legroom' : `${c.legR} in of rear legroom`, shy: c => c.legR >= n - 2, brief: c => c.legR == null ? 'Not published' : `${c.legR} in` });
  const TRUNK = n => ({ id: 'trunk', say: `${n} cu ft of trunk`, ok: c => F.cargoRow(c) % 3 === 0 || c.cargo == null ? null : c.cargo >= n, but: c => c.type === 'Truck' ? 'An open bed, no trunk' : F.cargoRow(c) === 3 ? 'Trunk size known only behind the third row' : c.cargo == null ? 'No published trunk size' : `${c.cargo} cu ft of trunk`, shy: c => F.cargoRow(c) && (c.cargo == null || c.cargo >= n - 4), brief: c => c.type === 'Truck' ? 'Open bed' : F.cargoRow(c) === 3 ? 'Third row up only' : c.cargo == null ? 'Not published' : `${c.cargo} cu ft` });

  // What decides the order: the lowest number wins.
  const own = (c, miles) => F.perMile(c, { ...BASE, miles })?.all ?? null, OWN = 'The order is the cost to own for five years: lost value, delivery, loan interest, gas or charging, insurance and upkeep.';
  // For people who drive for a living: the car, and everything that keeps it moving. Nothing comes off for selling it, because so many miles leave little.
  const work = (c, x) => { const fuel = F.fuelCost(c, { ...BASE, miles: x.dial, power: x.road ? ROAD : BASE.power }); return fuel == null || c.dest == null || !c.own ? null : c.price + c.dest + YEARS * (fuel + x.dial * c.own.upkeep / 100); };
  const ROAD = 43.7, trip = d => d * 2 * 240 + 5000, MILES = { say: 'Miles you drive a year', ask: 'What if you drive more?', min: 5000, max: 40000, step: 1000, at: 12000, show: num, tell: v => `${num(v)}\u00a0miles a\u00a0year` };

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

  // The tips: what to know, where we read it and, where "How cars work" (learn/) shows it, the place there and the words of the link.
  const CARS = 'https://www.cars.com/articles/', TIPS = {
    back: ['In 2022 the insurance institute put a second dummy, the size of a small woman or a 12-year-old, in the back seat for its front crash test. Some cars with 5 government stars still do poorly there. The institute rarely says whether a result covers the hybrid of the same car, so we hold the hybrid to it too.', 'https://www.iihs.org/ratings/about-our-tests/moderate-overlap-front'],
    seats: ['Cars.com’s child seat testers gave the 2025 Hyundai Tucson Hybrid and Subaru Crosstrek straight As for fitting child seats.', CARS + '2025-best-cars-for-car-seats-512646/'],
    three: ['Three child seats side by side fit in the back of the Jeep Grand Cherokee, Chevrolet Silverado 1500, Ford F-150, GMC Sierra 1500, Ram 1500 and Toyota Tundra, in Cars.com’s own tests of 2025 and 2026 models.', CARS + 'which-cars-fit-3-car-seats-436141'],
    age: ['Insurance depends on your age. Full coverage averages $4,641 a year at 20 and $2,167 at 40. Our five-year costs are for a 40-year-old, so get a quote before you choose.', 'https://www.insurance.com/auto-insurance/average-cost-car-insurance'],
    uber: ['Uber asks for four doors and five seats, and for seven seats to drive XL. In Chicago the car can be up to 15 years old. Every city sets its own rules, so check yours.', 'https://www.uber.com/drive/chicago/vehicle-requirements/'],
    miles: ['We start at 32,500 miles a year because that is what a full-time app driver in New York drives, in a 2024 study for the city.', 'https://www.nyc.gov/assets/tlc/downloads/pdf/driver_expense_report.pdf'],
    plug: ['Public chargers average 43.7¢ per kWh. We count 19¢ at home. That gap decides whether an electric car pays off.', 'https://gasprices.aaa.com/ev-charging-prices/', 'cold/cold', 'See what cold does to the range'],
    cold: ['Cold makes every mile dearer. At 20°F, AAA measured 39 percent less range in electric cars and 23 percent fewer miles per gallon in hybrids than at 75°F.', 'https://newsroom.aaa.com/2026/05/aaa-study-reveals-temperature-impacts-on-ev-and-hybrid-performance-efficiency-and-costs', 'cold/cold', 'See what cold does'],
    tires: ['All-wheel drive gets you going. Tires stop you. In Consumer Reports’ tests an all-wheel-drive Honda CR-V took almost 700 feet to stop from 60 mph in snow on all-season tires. On winter tires, in a later test, about 300.', 'https://www.consumerreports.org/cro/magazine/2015/09/do-you-really-need-awd-in-the-snow/index.htm', 'drive/all', 'See it from above'],
    hitch: ['Weigh the trailer with everything in it. About 10 to 15 percent of that should rest on the hitch, and people and bags use up part of what the car can carry.', 'https://mwg.aaa.com/via/car/safe-towing-tips', 'towing', 'See what each car may pull'],
  };

  const GUIDES = [
    { id: 'families', by: 'families', who: 'Families', h: 'Best cars for families', lead: 'Roomy and safe, for the least money.', win: 'Room for the family, and the least to own',
      rules: [STARS, BACK, LEG(37), TRUNK(30)], dial: MILES, rank: { of: (c, x) => own(c, x.dial), unit: 'to own for five years', how: OWN }, bits: ['leg', 'trunk', 'mpg'], edge: ['price', 'mpg', 'leg', 'trunk'], want: 'blind', tips: [TIPS.back, TIPS.seats] },
    { id: 'three-kids', by: 'three kids or more', who: 'Three kids or more', h: 'Best cars for three kids or more', lead: 'A third row, for the least money.', win: 'Three rows, and the least to own',
      rules: [{ id: 'seats', say: '7 seats or more', fixed: true, ok: c => c.seats >= 7, but: c => `${c.seats} seats in the cheapest version`, shy: c => c.seats === 6, brief: c => `${c.seats} seats` }, STARS, BACK], dial: MILES, rank: { of: (c, x) => own(c, x.dial), unit: 'to own for five years', how: OWN }, bits: ['seats', 'third', 'leg'], edge: ['price', 'mpg', 'leg'], want: 'blind', tips: [TIPS.back, TIPS.three, ['A minivan may suit you better than anything here. We don’t have minivans yet.']] },
    { id: 'first-car', by: 'a first car', who: 'First-time buyers', h: 'Best first cars', lead: 'Easy to afford, safe and cheap to keep.', win: 'Under your limit, and the least to own',
      rules: [{ id: 'price', say: x => `Under ${usd(x.dial)}`, fixed: true, ok: (c, x) => c.price <= x.dial, but: c => `It starts at ${usd(c.price)}`, shy: (c, x) => c.price <= x.dial + 1500, brief: c => usd(c.price) }, STARS], dial: { say: 'The most you want to pay', ask: 'What if you spend more?', span: (a, b) => a === b ? usd(a) : `${usd(a)} to ${usd(b)}`, min: 23000, max: 45000, step: 500, at: 30000, show: usd, tell: v => `a ${usd(v)} limit` }, rank: { of: c => own(c, BASE.miles), unit: 'to own for five years', how: OWN }, bits: ['price', 'mpg', 'leg'], edge: ['price', 'mpg', 'leg', 'trunk'], want: 'blind', tips: [TIPS.age] },
    { id: 'taxi-and-ride-share', by: 'taxi and ride-share work', who: 'Taxi and ride-share drivers', h: 'Best cars for taxi and ride-share drivers', lead: 'Room for riders, and cheap to run all day.', win: 'Room for riders, and the least to buy and run',
      rules: [LEG(37), TRUNK(14), STARS], road: true, dial: { say: 'Miles you drive a year', ask: 'What if you drive more?', min: 10000, max: 80000, step: 2500, at: 32500, show: num, tell: v => `${num(v)}\u00a0miles a\u00a0year` }, rank: { of: work, unit: 'to buy and run for five years', how: 'The order is what five years on the road cost: the car, delivery, gas or charging, service, repairs and tires. We leave out insurance for paid driving, licenses, and what the car might sell for after so many miles.' }, bits: ['leg', 'trunk', 'city'], edge: ['price', 'mpg', 'leg', 'trunk'], tips: [TIPS.uber, TIPS.miles, TIPS.plug] },
    { id: 'long-commutes', by: 'a long commute', who: 'Long commutes', h: 'Best cars for a long commute', lead: 'The lowest cost when you drive a lot.', win: 'Easy on gas, and the least to own',
      rules: [{ id: 'far', say: '40 mpg on the highway, or electric', ok: c => c.kwh ? true : c.hwy == null ? null : c.hwy >= 40, but: c => c.hwy == null ? 'No published highway figure' : `${c.hwy} mpg on the highway`, shy: c => c.hwy >= 37, brief: c => c.hwy == null ? 'Not published' : `${c.hwy} mpg` }, STARS], dial: { say: 'Miles to work, one way', ask: 'What if work is farther away?', min: 10, max: 90, step: 5, at: 40, show: num, tell: v => `${v} miles each way` }, rank: { of: (c, x) => own(c, trip(x.dial)), unit: 'to own for five years', how: OWN + ' We count 240 workdays a year, there and back, and 5,000 other miles.' }, bits: ['hwy', 'leg', 'price'], edge: ['price', 'mpg', 'leg', 'trunk'], want: 'cruise', tips: [TIPS.cold] },
    { id: 'snow-and-dirt-roads', by: 'snow and dirt roads', who: 'Snow and dirt roads', h: 'Best cars for snow and dirt roads', lead: 'All four wheels driven, for the least money.', win: 'All four wheels driven, for the least money', as: c => four(c),
      rules: [{ id: 'awd', say: 'All-wheel or four-wheel drive', fixed: true, ok: c => !!c.awd, but: c => c.awdUnpriced ? 'We don’t have the price of its cheapest version with all wheels driven yet' : 'No version with all-wheel drive that we know of', shy: () => false, brief: c => c.awdUnpriced ? 'Price not known' : 'Not offered' }, { id: 'clear', say: x => `${x.dial} in off the ground`, fixed: true, ok: (c, x) => c.clear == null ? null : c.clear >= x.dial, but: c => c.clear == null ? 'No published ground clearance' : `${c.clear} in off the ground`, shy: (c, x) => c.clear == null || c.clear >= x.dial - .5, brief: c => c.clear == null ? 'Not published' : `${c.clear} in` }, STARS], dial: { say: 'Off the ground, at least', ask: 'What if you need more room under the car?', min: 7, max: 9, step: .5, at: 8, show: v => `${v} in`, tell: v => `${v} inches`, span: (a, b) => a === b ? `${a} inches` : `${a} to ${b} inches` }, rank: { of: c => c.awd?.price ?? null, unit: 'with all four wheels driven', sure: true, how: 'The order is the price of the cheapest version with all-wheel or four-wheel drive, before delivery.' }, ver: c => c.awd?.name, bits: ['clear', 'mpg', 'trunk'], edge: ['clear', 'mpg', 'leg'], want: 'warm', tips: [TIPS.tires] },
    { id: 'towing', by: 'towing', who: 'Boats and campers', h: 'Best cars for towing', lead: 'The cheapest ones rated for your trailer.', win: 'Rated for your trailer, for the least money',
      rules: [{ id: 'tow', say: x => `Rated to tow ${num(x.dial)} lb`, fixed: true, ok: (c, x) => c.pulls?.length ? c.pulls.some(t => t.tow >= x.dial) : c.towSays?.no ? false : null, but: c => most(c) == null ? c.towSays?.no ? 'Not made to tow' : 'No published towing limit' : `It tows ${num(most(c))} lb at most`, shy: (c, x) => c.pulls?.some(t => t.tow >= x.dial - 500), brief: c => most(c) == null ? 'Not published' : `${num(most(c))} lb` }, STARS], off: ['crash'], dial: { say: 'Your loaded trailer, in pounds', ask: 'What if the trailer is heavier?', span: (a, b) => a === b ? `${num(a)} lb` : `${num(a)} to ${num(b)} lb`, min: 1500, max: 9000, step: 250, at: 5000, show: num, tell: v => `${num(v)} pounds` }, rank: { of: (c, x) => c.pulls?.find(t => t.tow >= x.dial)?.price ?? null, unit: 'for a version rated for it', sure: true, how: 'The order is the price of the cheapest version we know is rated for that weight, before delivery. Pickups are priced with four doors. Some versions need a towing package, so check yours.' }, ver: (c, x) => c.pulls.find(t => t.tow >= x.dial)?.name, bits: ['pull', 'seats', 'back'], edge: ['pull', 'back'], tips: [TIPS.hitch] },
    { id: 'city-parking', by: 'city parking', who: 'City parking', h: 'Best cars for city parking', lead: 'Short, safe and cheap to keep.', win: 'Short, and the least to own',
      rules: [{ id: 'len', say: x => `${feet(x.dial)} long at most`, fixed: true, ok: (c, x) => c.len <= x.dial, but: (c, x) => `${+(c.len - x.dial).toFixed(1)} in too long`, shy: (c, x) => c.len <= x.dial + 2, brief: c => feet(c.len) }, STARS], dial: { say: 'The longest car that fits', ask: 'What if the spot is longer?', min: 177, max: 200, step: 1, at: 183, show: feet, tell: v => feet(v) }, rank: { of: c => own(c, BASE.miles), unit: 'to own for five years', how: OWN }, bits: ['long', 'turn', 'city'], edge: ['long', 'price', 'mpg', 'trunk'], want: 'blind', tips: [] },
    { id: 'tall-drivers', by: 'tall drivers', who: 'Tall drivers', h: 'Best cars for tall drivers', lead: 'Room for long legs, for the least money.', win: 'Room to stretch, and the least to own',
      rules: [{ id: 'legs', say: '42.5 in of front legroom', ok: c => c.legF == null ? null : c.legF >= 42.5, but: c => c.legF == null ? 'No published front legroom' : `${c.legF} in of front legroom`, shy: c => c.legF == null || c.legF >= 42, brief: c => c.legF == null ? 'Not published' : `${c.legF} in` }, { id: 'head', say: '39 in of front headroom', ok: c => c.headF == null ? null : c.headF >= 39, but: c => c.headF == null ? 'No published front headroom' : `${c.headF} in of front headroom`, shy: c => c.headF == null || c.headF >= 38, brief: c => c.headF == null ? 'Not published' : `${c.headF} in` }, STARS], dial: MILES, rank: { of: (c, x) => own(c, x.dial), unit: 'to own for five years', how: OWN }, bits: ['legs', 'head', 'mpg'], edge: ['legs', 'head', 'price', 'mpg'], tips: [['A moonroof lowers the ceiling. In the Honda CR-V, headroom drops from 40 inches to 38.2 in the trims that have one. Headroom here is for the cheapest version.']] },
  ];
  // The snow list is about the version that drives all its wheels, so it goes by the figures of that one.
  const FOUR = new WeakMap(), four = c => { if (!c.awd?.is) return c; if (!FOUR.has(c)) FOUR.set(c, { ...c, ...c.awd.is }); return FOUR.get(c); };
  const WANT = { blind: 'Blind spot warning', cruise: 'Adaptive cruise control', warm: 'Heated front seats' };
  const guide = id => GUIDES.find(g => g.id === id), say = (r, x) => typeof r.say === 'function' ? r.say(x) : r.say;

  // Costs to own are estimates, so two of them this close say nothing about which car is cheaper.
  const TIE = 500, close = (r, gap) => !r.g.rank.sure && gap < TIE;
  // A model stands in a ranking once: with its cheapest version, or with its hybrid (`also`) where that costs less or is the only one that gets in. `other` is the one left out, if it would have got in too, and `out` the one that a rule stopped.
  function stand(c, g, x, on) {
    const [r, o] = [c, ...(c.also || [])].map(g.as || (c => c)).map(c => ({ c, v: g.rank.of(c, x), miss: on.filter(q => q.ok(c, x) !== true) })).sort((a, b) => (a.v == null) - (b.v == null) || a.miss.length - b.miss.length || a.v - b.v);
    if (o && !r.miss.length) if (o.v != null && !o.miss.length) r.other = o; else r.out = o; return r;
  }
  // Runs a guide. x: { dial, off: [ids of rules switched off], road: an electric car charges on the road }.
  function run(g, cars, x = {}) {
    x = { dial: g.dial.at, off: g.off || [], road: false, ...x }; const on = g.rules.filter(r => !x.off.includes(r.id));
    const field = cars.map(c => stand(c, g, x, on)), all = field.filter(r => r.v != null).sort((a, b) => a.v - b.v || a.c.price - b.c.price), picks = all.filter(r => !r.miss.length), third = picks[Math.min(2, picks.length - 1)];
    // Just missed: it would be in the first three but for one rule, and it was close or not rated yet.
    const near = all.filter(r => r.miss.length === 1 && r.miss[0].shy(r.c, x) && (!third || r.v < third.v)).slice(0, 3);
    let left = field.map(r => r.c); const steps = on.map(r => { left = left.filter(c => r.ok(c, x) === true); return [say(r, x), left.length]; });
    return { g, x, on, picks, near, steps, field, total: cars.length };
  }
  // Who comes first at every place of the dial, as stretches: [{ from, to, c }].
  function spans(r, cars) {
    const { g, x } = r, d = g.dial, out = [];
    for (let i = 0; i <= Math.round((d.max - d.min) / d.step); i++) { const v = d.min + i * d.step, c = run(g, cars, { ...x, dial: v }).picks[0]?.c, l = out.at(-1); if (l && l.c === c) l.to = v; else out.push({ from: v, to: v, c }); }
    return out.filter(s => s.c);
  }
  const stretch = (d, s) => d.span ? d.span(s.from, s.to) : s.from === s.to ? d.tell(s.from) : `${d.show(s.from)} to ${d.tell(s.to)}`;

  const edges = (c, r) => r.picks.length < 3 ? [] : r.g.edge.filter(k => { const f = EDGE[k][0], l = r.picks.map(p => f(p.c, r.x)), v = f(c, r.x); return v != null && v !== -1 && l.every(o => o != null) && l.filter(o => o >= v).length === 1; }).slice(0, 2).map(k => EDGE[k][1](c, r.x));
  // How far a car is from the first one, and the first one from the next.
  function apart(i, r) {
    const { v } = r.picks[i], [top, next] = r.picks, gap = Math.round(i ? v - top.v : next ? next.v - v : 0), of = `the ${esc(short((i ? top : next || top).c))}`;
    return !i && !next ? 'The only one that has it all.' : !gap ? `The same as ${of}.` : close(r, gap) ? `About the same as ${of}, ${usd(gap)} apart.` : i ? `${usd(gap)} more than ${of}.` : `${usd(gap)} less than the next one, ${of}.`;
  }
  // What else there is to say about it in the ranking. The first car's lead is said beside its large picture.
  function why(i, r) {
    const { c, v, other, out } = r.picks[i], e = edges(c, r), more = other && Math.round(other.v - v);
    if (e.length > 1) e[1] = e[1].replace(' of these', '');
    return [i && apart(i, r), other && `${c.kin ? 'With the gas engine' : 'As a hybrid'} it costs ${close(r, more) ? 'about the same' : `${usd(more)} more`}.`, out && `The ${c.kin ? 'gas version' : 'hybrid'} is left out: ${out.miss.length ? lower(out.miss[0].but(out.c, r.x)) : 'we don’t know all its costs yet'}.`, e.length && `${cap(e.join(', and '))}.`].filter(Boolean).join(' ');
  }
  // The cheapest version with one more thing worth having, where every cheaper one is known to go without it.
  const extra = (g, c) => { const w = g.want && c.get?.[g.want], many = /s$/.test(WANT[g.want]); return w ? w === 1 ? `${WANT[g.want]} ${many ? 'are' : 'is'} included.` : `${WANT[g.want]} ${many ? 'come' : 'comes'} with the ${esc(w[0])}, ${usd(w[1])}.` : ''; };

  // A weak result for the passenger in back is said wherever such a car is ranked, also where it is no rule.
  // So is a resale figure we had to work out, because the ranking leans on it.
  const warn = c => (c.kin && c.own?.leftGuess?.includes('5') ? `<p class="b-warn">This hybrid is new, so what it will be worth in five years is our estimate.</p>` : '') + (WEAK[c.backSeat] ? `<p class="b-warn">${esc(BACK.but(c))}.${c.kin ? ' The institute doesn’t say whether that covers the hybrid.' : ''}</p>` : WEAK[c.backGas] ? `<p class="b-warn">The gas version got ${c.backGas}, ${WEAK[c.backGas]}, ${BACK_AT}. The institute says that doesn’t count for the hybrid.</p>` : '');
  // The page of a car. A hybrid of a gas model has its part of the model's page.
  const page = (c, root) => `${root}cars/${c.id}/${c.kin ? '#hybrid' : ''}`;

  const count = r => `${r.picks.length || 'None'} of ${r.total} cars ${r.picks.length === 1 ? 'fits' : 'fit'}.`;
  // In words, when the dial changes nothing or little.
  const same = (r, l) => l.length === 1 ? [`The ${esc(F.name(l[0].c))} stays first.`, `From ${esc(stretch(r.g.dial, { from: r.g.dial.min, to: r.g.dial.max }))}, nothing changes.`] : ['First place changes hands.', 'Tap a car to put the dial there.'];
  // The scale of a ranking: where it starts and ends, and a line for every round amount in between. It covers the first `n` cars and, where their list is open, the ones that just missed.
  function scale(r, n, near) {
    const v = [...r.picks.slice(0, n), ...(near ? r.near : [])].map(p => p.v), hi = Math.max(...v), lo = Math.min(...v), step = [250, 500, 1000, 2000, 2500, 5000, 10000, 20000].find(s => (hi - lo) / s <= 4.5) || 50000, from = Math.floor(lo / step) * step, to = Math.max(hi, from + step), lines = [];
    for (let t = from; t <= to; t += step) lines.push(t); return { from, to, lines, at: t => (t - from) / (to - from) };
  }
  const axis = s => s.lines.map(t => `<i style="--x:${s.at(t).toFixed(4)}"><b>${usd(t)}</b></i>`).join('');
  // Where a car's nose and tail are in its picture, for the styles: it stands with its nose at its name, or at its amount.
  const ends = c => `--a:${c.ends[0]};--z:${c.ends[1]};--q:${c.high || .5}`;
  // Every car stands with its nose at its amount. `ends` are its nose and tail in the picture, `high` how much of the picture's height it fills.
  const road = (c, v, s, url, pic) => `<a class="road" href="${url}" tabindex="-1" aria-hidden="true" style="--x:${s.at(v).toFixed(4)};${ends(c)}"><i>${pic}</i><b>${usd(v)}</b></a>`;
  // One car in the ranking. `pic` draws its picture and `save` its button, which differ between the builder and the browser.
  function row(i, r, s, { root, pic, save = () => '' }) {
    const { c, v } = r.picks[i], { g, x } = r, url = page(c, root), bits = g.bits.map(k => BIT[k](c, x)).filter(Boolean), ver = g.ver?.(c, x) || c.trim;
    return `<li data-id="${c.id}"><div class="told"><h3><span>${i + 1}</span><a href="${url}">${esc(F.name(c))}</a> <small>${esc(ver)}</small></h3><p>${why(i, r)}${extra(g, c) ? ` ${extra(g, c)}` : ''}</p>${warn(c)}<ul>${bits.map(b => `<li><b>${b[0]}</b> ${b[1]}</li>`).join('')}</ul></div>${road(c, v, s, url, pic(c, i))}${save(c)}</li>`;
  }
  // The ones that would be up there but for one rule stand on the same scale, faded.
  const missed = (r, s, { root, pic }) => r.near.map(n => { const url = page(n.c, root), q = n.miss[0]; return `<li data-id="${n.c.id}"><div class="told"><h3><a href="${url}">${esc(F.name(n.c))}</a></h3><p>${esc(q.but(n.c, r.x))}.</p>${q.fixed ? '' : `<button type="button" class="btn" data-rule="${q.id}">Count it anyway</button>`}</div>${road(n.c, n.v, s, url, pic(n.c, 9))}</li>`; }).join('');
  // The answer: the first car by name, what it costs and how far ahead it is. `pairs` says which two cars have a page of their own.
  function first(r, root, pairs) {
    const [a, b] = r.picks.map(p => p.c); if (!a) return '<h2>No car here has all of that.</h2><p>Move the dial, or switch a rule off.</p>'; const url = page(a, root), n = F.name(a);
    return `<h2 style="--m:${n.length}"><a href="${url}">${esc(n)}</a></h2><p class="b-cost"><b>${usd(r.picks[0].v)}</b> ${r.g.rank.unit}</p><p class="b-lead">${apart(0, r)}</p><p class="acts"><a class="btn main" href="${url}">All about it</a>${b ? `<a class="btn" href="${root}${F.beside(a, b, pairs)}">${esc(short(a))} or ${esc(short(b))}</a>` : ''}</p>`;
  }
  // The closed lines under the first cars of a ranking.
  const rest = n => `${n === 1 ? 'One more car fits' : `${n} more cars fit`}`, missing = n => `${n === 1 ? 'One car' : `${n} cars`} just missed`;
  // Who is first where: one car for each stretch of the dial.
  const firsts = (r, l, pic) => l.length < 2 ? '' : l.map(s => `<li><button type="button" data-at="${s.from <= r.g.dial.at && s.to >= r.g.dial.at ? r.g.dial.at : s.from}" aria-pressed="${s.from <= r.x.dial && s.to >= r.x.dial}"><i>${pic(s.c, 9)}</i><b>${esc(short(s.c))}</b><span>${esc(stretch(r.g.dial, s))}</span></button></li>`).join('');
  // Every car on the site, at the rule that stopped it, and at the end the ones that passed them all.
  const wee = (c, t, root, rows) => `<li><a href="${page(c, root)}"><i style="--c:${c.cell % 6};--r:${Math.floor(c.cell / 6) / (rows - 1)}"></i><b>${esc(short(c))}</b><span>${esc(t)}</span></a></li>`;
  function falls(r, root) {
    let left = r.field.map(f => f.c); const rows = Math.ceil(r.total / 6), x = r.x, l = r.on.map(q => { const gone = left.filter(c => q.ok(c, x) !== true); left = left.filter(c => q.ok(c, x) === true); return [say(q, x), gone, c => q.brief(c, x), left.length]; });
    return l.filter(e => e[1].length).map(([t, gone, b, n]) => `<li><div><h3>${esc(t)}</h3><p>${gone.length === 1 ? 'One car stops here' : `${gone.length} cars stop here`}, ${n} ${n === 1 ? 'goes' : 'go'} on.</p></div><ul>${gone.map(c => wee(c, b(c), root, rows)).join('')}</ul></li>`).join('') + (r.picks.length ? `<li class="in"><div><h3>All of it</h3><p>${r.picks.length === 1 ? 'One car' : `${r.picks.length} cars`}, in order of cost.</p></div><ul>${r.picks.map(p => wee(p.c, usd(p.v), root, rows)).join('')}</ul></li>` : '');
  }
  return { GUIDES, WANT, WEAK, guide, trip, page, run, spans, say, count, same, scale, axis, row, missed, first, rest, missing, firsts, falls, feet, ends, YEARS, FEW, SPAN };
})();
