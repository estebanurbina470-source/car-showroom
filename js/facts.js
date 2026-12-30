// Sums and wording shared by the showroom (in the browser) and tools/build-pages.mjs (on a computer).
globalThis.Facts = (() => {
  const usd = n => '$' + Math.round(n).toLocaleString('en-US'), name = c => `${c.make} ${c.model}`, short = c => /^\d/.test(c.model) ? name(c) : c.model;
  const DRIVE = { Front: 'front-wheel drive', Rear: 'rear-wheel drive', All: 'all-wheel drive', Four: 'four-wheel drive' };
  const KINDS = { SUV: 'SUVs', Sedan: 'sedans', Truck: 'pickups' };
  // Starting assumptions; the visitor can change them under "Your numbers" (js/sums.js).
  const BASE = { miles: 12000, gas: 3.52, power: 19, down: 5000, apr: 6.36, months: 72, tax: null, insurance: null, age: null, place: null, ix: 1 };

  // Sizes are stored in US units and shown in whichever the visitor picked.
  const units = metric => ({ metric: !!metric,
    len: n => metric ? Math.round(n * 2.54) + ' cm' : (typeof n === 'number' ? +n.toFixed(1) : n) + ' in', vol: n => metric ? Math.round(n * 28.3168).toLocaleString('en-US') + ' L' : n + ' cu ft',
    lb: n => metric ? (Math.round(n * .4536 / 5) * 5).toLocaleString('en-US') + ' kg' : n.toLocaleString('en-US') + ' lb', dist: n => metric ? Math.round(n * 1.609) + ' km' : n + ' mi',
    mpg: n => metric ? (235.215 / n).toFixed(1) + ' L/100 km' : n + ' mpg', kwh: n => metric ? (n / 1.609).toFixed(1) + ' kWh per 100 km' : n + ' kWh per 100 miles',
    // Room sizes read better in feet and inches.
    space: metric ? '2.7 by 5.5 meter' : '9 by 18 foot', sheet: metric ? '1.2 by 2.4 meter' : '4 by 8 foot', room: n => { if (metric) return (n * .0254).toFixed(2) + ' m'; const r = Math.round(n), f = Math.floor(r / 12), i = r % 12; return [f && f + ' ft', (i || !f) && i + ' in'].filter(Boolean).join(' '); },
  });
  const fuelCost = (c, a = BASE) => c.kwh ? a.miles * c.kwh / 100 * a.power / 100 : c.mpg ? a.miles / c.mpg * a.gas : null;
  // Where the trunk figure is measured: 0 an open bed, 1 a sedan's trunk, 2 behind the second row, 3 behind the third. Only the same kinds compare.
  const cargoRow = c => c.type === 'Truck' ? 0 : c.type === 'Sedan' ? 1 : !c.cargoMid && /third row/i.test(c.note) ? 3 : 2;
  const cargoKind = c => ['open bed', 'trunk', c.seats > 5 ? 'behind the second row' : 'behind the back seats', 'behind the third row'][cargoRow(c)];

  const hasFuel = c => c.fuel === 'Electric' ? 'charging' : 'fuel';

  // Everything paid over the length of the loan. Parts nobody has a figure for are named in `missing`, never guessed.
  function cost(c, a = BASE, skip = []) {
    const n = Math.max(1, Math.round(a.months)), dest = skip.includes('dest') ? null : c.dest ?? null, tax = a.tax == null ? null : (c.price + (dest || 0)) * a.tax / 100, drive = c.price + (dest || 0) + (tax || 0);
    const owed = Math.max(0, drive - a.down), i = a.apr / 1200, pay = i ? owed * i / (1 - (1 + i) ** -n) : owed / n, interest = Math.max(0, pay * n - owed), year = skip.includes('fuel') ? null : fuelCost(c, a), fuel = year == null ? null : year * n / 12;
    const missing = [dest == null && 'the delivery charge', tax == null && 'sales tax', fuel == null && hasFuel(c)].filter(Boolean);
    return { skip, price: c.price, dest, tax, drive, interest, fuel, months: n, pay, monthly: pay + (year == null ? 0 : year / 12), total: drive + interest + (fuel || 0), missing };
  }

  // The insurance for a year: a quote of one's own, or the average for this car, times what the buyer's age and state do to it (`ix`, worked out from data/states.json on the page monthly/).
  const insured = (c, a = BASE) => a.insurance ?? (c.own?.insurance == null ? null : Math.round(c.own.insurance * (a.ix || 1)));

  // What the car takes each month: the loan, the insurance, the gas or the charging, and the upkeep, in whole dollars, so that the parts on a page add up to its total. On every page this is the "monthly cost". The loan alone is the "payment".
  // What nobody has a figure for is left out of the total and named in `missing`, never guessed.
  function month(c, a = BASE) {
    const year = fuelCost(c, a), insurance = insured(c, a), upkeep = c.own?.upkeep ?? null, fuel = hasFuel(c) === 'charging' ? 'Charging' : c.diesel ? 'Diesel' : 'Gas';
    const all = [['loan', 'Loan payment', cost(c, a).pay], ['insurance', 'Insurance', insurance == null ? null : insurance / 12], ['fuel', fuel, year == null ? null : year / 12], ['upkeep', 'Upkeep', upkeep == null ? null : a.miles * upkeep / 1200]], parts = all.filter(p => p[2] != null).map(([k, t, n]) => [k, t, Math.round(n)]);
    return { parts, all: parts.reduce((s, p) => s + p[2], 0), missing: all.filter(p => p[2] == null).map(p => p[1].toLowerCase()) };
  }

  // In a line of text: "about $1,039", "about $1,007 + gas" where a part isn't known yet, and nothing at all without its insurance or upkeep.
  const months = m => m.missing.some(k => k === 'insurance' || k === 'upkeep') ? 'not known yet' : `about ${usd(m.all)}${m.missing.map(k => ` +\u00a0${k}`).join('')}`;

  const cents1 = v => { const c = Math.round(v * 100); return c < 100 ? c + '¢' : '$' + (c / 100).toFixed(2); };
  // Everything the car costs while you keep it, minus what it is still worth, shared over every mile driven.
  // `c.own` comes from data/ownership.json, and a hybrid version of a gas model has figures of its own there (js/explore.js takes those over). Null when a part has no figure, because the answer would look better than it is.
  // `dry` leaves the fuel out, for a car whose fuel use nobody has published. A page that asks for that says so beside the total.
  const KEEP = [5, 7, 10];
  // What the miles do to the price someone gets for the car, in dollars. AAA says how much less a car of its size loses at 10,000 miles a year and how much more at 20,000, next to 15,000 (`c.own.worn`). Our own figures (`c.own.left`) are for cars that drove an average distance, so at BASE.miles this is nothing.
  // AAA's are an average of the first five years. Later the whole car is worth less, and every mile on it too, so from then on they shrink by the same share.
  const MARK = 15000, at = ([less, more], miles) => (miles - MARK) / 5000 * (miles < MARK ? less : more), worn = ({ own }, miles, years) => own.worn ? (at(own.worn, miles) - at(own.worn, BASE.miles)) * years * own.left[years] / own.left[5] : 0;
  function perMile(c, a = BASE, years = 5, dry = false) {
    const k = cost(c, a), year = dry ? 0 : fuelCost(c, a), driven = a.miles * years, left = c.own?.left?.[years]; if (k.dest == null || year == null || left == null || !driven) return null;
    // Only the interest paid by then counts: selling pays off the rest of the loan.
    const i = a.apr / 1200, m = Math.min(k.months, years * 12), owed = Math.max(0, k.drive - a.down), rest = i ? owed * (1 + i) ** m - k.pay * ((1 + i) ** m - 1) / i : owed - k.pay * m, interest = Math.max(0, k.pay * m - (owed - rest));
    // `keeps` is what it is worth after an average distance, and `high` what more miles than that take away. Fewer miles raise its price.
    const keeps = c.price * left / 100, worth = Math.min(c.price, Math.max(0, keeps - worn(c, a.miles, years))), high = Math.max(0, keeps - worth), lost = c.price - worth - high, fuel = year * years, insurance = insured(c, a) * years, upkeep = driven * c.own.upkeep / 100, all = lost + high + k.dest + (k.tax || 0) + interest + fuel + insurance + upkeep, cents = Math.round(all / driven * 100);
    const parts = [['lost', 'lost value', lost], ['high', 'high mileage', high || null], ['dest', 'delivery charge', k.dest], ['tax', 'sales tax', k.tax], ['interest', 'loan interest', interest], ['fuel', hasFuel(c) === 'charging' ? 'charging' : 'gas', dry ? null : fuel], ['insurance', 'insurance', insurance], ['upkeep', 'service, repairs and tires', upkeep]].filter(p => p[2] != null);
    return { ...k, worth, keeps, left, lost, high, interest, fuel, insurance, upkeep, parts, all, driven, years, cents, text: cents1(all / driven), guess: !!c.own.leftGuess?.includes(String(years)) };
  }
  // The visitor's own numbers, kept on this device and used wherever a page adds up what a car costs. Every value is in US units: `metric` says how distances are shown, `years` how long the car is kept, and `ins` holds an insurance quote for each car.
  // Only what differs from our numbers is stored, so everyone else gets a new gas price as soon as we have one.
  const STORE = 'goodmile.numbers', SPAN = { miles: [500, 200000], gas: [0, 50], power: [0, 200], down: [0, 200000], apr: [0, 40], months: [6, 120], tax: [0, 25], age: [16, 99], ix: [.2, 9], ins: [0, 50000] };
  const held = (v, k) => typeof v === 'number' && Number.isFinite(v) ? Math.min(SPAN[k][1], Math.max(SPAN[k][0], v)) : null, NUMS = Object.keys(SPAN).filter(k => k !== 'ins');
  function mine() {
    let s = null; try { s = JSON.parse(localStorage.getItem(STORE)); } catch {} const a = { ...BASE, years: KEEP.includes(s?.years) ? s.years : 5, metric: s?.metric === true, ins: {} };
    for (const k of NUMS) a[k] = held(s?.[k], k) ?? a[k]; if (/^[A-Z][A-Za-z ]{3,24}$/.test(s?.place)) a.place = s.place; for (const [id, v] of Object.entries(s?.ins || {})) { const q = held(v, 'ins'); if (q != null) a.ins[id] = q; } return a;
  }
  const keep = a => { const s = Object.fromEntries(NUMS.filter(k => a[k] !== BASE[k]).map(k => [k, a[k]])); if (a.years !== 5) s.years = a.years; if (a.metric) s.metric = true; if (a.place) s.place = a.place; if (Object.keys(a.ins).length) s.ins = a.ins; try { if (Object.keys(s).length) localStorage.setItem(STORE, JSON.stringify(s)); else localStorage.removeItem(STORE); } catch {} };
  // Those numbers for one car: an insurance quote counts only for the car it was given for.
  const forCar = (a, c) => ({ ...a, insurance: a.ins?.[key(c)] ?? null }), changed = a => NUMS.some(k => a[k] !== BASE[k]) || !!a.place || Object.keys(a.ins).length > 0;
  // Who the insurance is counted for, once someone has said how old they are or where they live: "a 30-year-old in Texas". Empty as long as it is everybody's average.
  const inPlace = p => p === 'District of Columbia' ? 'the District of Columbia' : p, whom = a => a.age || a.place ? `${a.age ? `${/^(8|11|18)/.test(a.age) ? 'an' : 'a'} ${a.age}-year-old` : 'a driver'}${a.place ? ` in ${inPlace(a.place)}` : ''}` : '';
  const shift = a => { const p = Math.round((a.ix - 1) * 100); return !whom(a) ? '' : `For ${whom(a)} ${!p ? 'it is about the same' : `we count ${p >= 100 ? `${+a.ix.toFixed(1)} times as much` : `${Math.abs(p)}% ${p > 0 ? 'more' : 'less'}`}`}`; };
  // How each estimated part was worked out, in plain words, with its source.
  function why(c, k, part, own, a = BASE) {
    if (part === 'lost') return [`${usd(c.price)} new, about ${usd(k.keeps)} after ${k.years} years: cars like it keep ${Math.round(k.left)}% of their price. ${k.guess ? c.own.leftHow ? `${c.own.leftHow} ` : `The source gives 5 years only for this one, so ${k.years} years is our estimate from similar cars. ` : ''}The figures come from earlier versions of this model, so yours may differ.${k.worth > k.keeps + 50 ? ` You drive less than the ${far(BASE.miles, a.metric)} a year we start with, so it should sell for about ${usd(k.worth - k.keeps)} more. That is what AAA’s figures for ${sized(c)} come to.` : ''}`, k.worth > k.keeps + 50 ? [c.own.leftSrc, own?.wornSrc] : c.own.leftSrc];
    if (part === 'high') { const more = k.driven - BASE.miles * k.years; return [`The more a car has driven, the less it sells for. With you it drives ${far(k.driven, a.metric)} in ${k.years} years, not the ${far(BASE.miles * k.years, a.metric).split(' ')[0]} we start with. ${k.worth ? `AAA’s figures for ${sized(c)} come to about ${cents1(k.high / more / (a.metric ? 1.609 : 1))} for each extra ${a.metric ? 'kilometer' : 'mile'}.` : 'By AAA’s figures nothing is left of its price by then.'}${/electric|^(?!mild).*hybrid/i.test(c.fuel) ? ` AAA gives none for ${c.fuel === 'Electric' ? 'electric cars' : 'hybrids'}, so we take the one for its size.` : ''}${k.years > 5 ? ' They end at five years. After that we let every mile count for less, because the whole car is worth less by then.' : ''}`, own?.wornSrc]; }
    if (part === 'insurance') return a.insurance != null ? [`Your own figure: ${usd(a.insurance)} a year for ${k.years} years.`, null] : [`${usd(c.own.insurance)} a year is ${c.own.insuranceHow ? 'our estimate of ' : ''}the US average for a new one, for a 40-year-old with a clean record and good credit driving 10,000 miles a year. ${c.own.insuranceHow ? `${c.own.insuranceHow} ` : ''}${whom(a) ? `${shift(a)}${a.ix === 1 ? '' : `: ${usd(insured(c, a))}`}. Your record and the insurer change it too.` : 'Your age, state and record change it a lot.'}`, c.own.insuranceSrc || own?.insuranceSrc];
    if (part === 'upkeep') return [`${c.own.upkeep}¢ a mile ${c.own.upkeepRead ? `is what Edmunds counts for the ${c.own.upkeepRead}` : `is our estimate${/^the average/.test(c.own.upkeepHow) ? `: ${c.own.upkeepHow}, because we found no figure for this one` : `. ${c.own.upkeepHow.replace(/\.$/, '')}`}`}. It covers service, repairs and tires in the first 5 years, at 15,000 miles a year. Older cars usually need more, so 7 and 10 years may run higher.`, c.own.upkeepSrc || null];
    if (part === 'interest') return [`Interest paid in ${Math.min(k.months, k.years * 12)} months at ${a.apr}%, with ${usd(a.down)} down.${k.months > k.years * 12 ? ' Selling the car pays off the rest of the loan.' : ''}`, null];
    if (part === 'fuel') return [`${far(a.miles, a.metric)} a year at ${c.kwh ? `${units(a.metric).kwh(c.kwh)} and ${a.power}¢ per kWh` : `${units(a.metric).mpg(c.mpg)} and ${pump(a)}`}.${c.evOnly ? ' It counts gas alone, so charging at home would lower it.' : ''}`, c.src?.[0]];
    if (part === 'dest') return [shipping(c), c.destSrc];
    return ['Your rate, on the price and the delivery charge.', null];
  }
  const GUESSED = ['lost', 'high', 'insurance', 'upkeep'], sized = c => `${/^[aeiou]/i.test(c.own.wornAs) ? 'an' : 'a'} ${c.own.wornAs}`;
  // A distance in words, and the price of gas, in the units the visitor picked.
  // A round number of miles becomes a round number of kilometers: 12,000 miles are 19,300 kilometers. A number typed in kilometers stays as it is.
  const km = n => n % 500 ? Math.round(n * 1.609) : Math.round(n * .01609) * 100, far = (n, metric) => `${(metric ? km(n) : Math.round(n)).toLocaleString('en-US')} ${metric ? 'kilometers' : 'miles'}`, pump = a => `$${(a.metric ? a.gas / 3.785 : a.gas).toFixed(2)} a ${a.metric ? 'liter' : 'gallon'}`;
  const shipping = c => c.make === 'Tesla' ? 'Tesla’s delivery charge plus its $250 order fee. Every buyer pays both.' : 'What the maker charges to ship the car to the dealer. Every buyer pays it.';
  // Several cars: a part that one of them has no figure for is left out of every total, so the totals compare fairly.
  function costs(cs, a = BASE) { const skip = [cs.some(c => c.dest == null) && 'dest', cs.some(c => fuelCost(c, a) == null) && 'fuel'].filter(Boolean); return cs.map(c => cost(c, a, cs.length > 1 ? skip : [])); }
  // What a car may pull, in words. Not every maker gives a number: Honda says the Civic isn't made for it, and Tesla asks for its own package (`towSays`, from tools/import-towing.mjs). → { lb, big, say } with a number, { no, big, say } where the maker says no, else { big, say }
  const tows = (c, U = units(false)) => {
    const s = c.towSays || {}, out = s.not && new RegExp(`\\b${s.not[0]}\\b`).test(c.trim || ''), lb = c.tow || (!out && s.lb) || 0;
    return lb ? { lb, big: U.lb(lb), say: c.tow ? '' : `${s.say}${s.light ? ` Without brakes on the trailer it is ${U.lb(s.light)}.` : ''}` } : s.no || out ? { no: true, big: 'Not made to tow', say: out ? s.not[1] : s.say } : { big: 'Not confirmed', say: s.say || '' };
  };
  const absent = (c, k, key) => k.skip.includes(key) && (key === 'dest' ? c.dest != null : fuelCost(c) != null) ? 'Left out, so totals compare' : 'No figure found';

  // Plain-language differences: against each other, or one car against the average of its type.
  // Each has a value, which direction is better, the smallest gap worth naming, wording, and a reason to choose the winner.
  // From when a lead counts, on every page: below it two cars are about the same.
  const LEAD = { price: 300, own: 500, burns: 40, mpg: 2, range: 10, seats: 1, leg: 1, cargo: 2, hp: 8, tow: 250, len: 3, clear: .8 };
  // How far two estimated totals are apart, counted from what is shown, and that is rounded to $100: $45,800 and $45,300 are $500 apart.
  const apart = (x, y) => Math.abs(Math.round(x / 100) - Math.round(y / 100)) * 100;
  const GAPS = [
    [c => c.price, -1, LEAD.price, d => usd(d), ['less to buy', 'more to buy'], 'the lower price matters most'],
    [(c, a) => fuelCost(c, a), -1, LEAD.burns, d => usd(d), ['less fuel cost a\u00a0year', 'more fuel cost a year'], 'you want smaller fuel bills'],
    [c => c.hp, 1, LEAD.hp, d => Math.round(d) + ' hp', ['more power', 'less power'], 'you want more power'],
    [c => c.seats, 1, LEAD.seats, d => { const n = Math.round(d); return n + (n > 1 ? ' seats' : ' seat'); }, ['more', 'fewer'], 'you need more seats'],
    [c => c.legR, 1, LEAD.leg, (d, U) => U.len(+d.toFixed(1)), ['more rear legroom', 'less rear legroom'], 'adults ride in the back'],
    [c => c.cargo, 1, LEAD.cargo, (d, U) => U.vol(+d.toFixed(1)), ['more cargo space', 'less cargo space'], 'you carry a lot', cs => new Set(cs.map(cargoRow)).size === 1],
    [c => c.tow, 1, LEAD.tow, (d, U) => U.lb(Math.round(d / 50) * 50), ['more towing', 'less towing'], 'you tow a trailer'],
    [c => c.len, -1, LEAD.len, (d, U) => U.len(+d.toFixed(1)), ['shorter to park', 'longer to park'], 'you park in tight spaces'],
  ];
  // Two electric cars are charged, not fueled.
  const VOLT = [['less for charging a\u00a0year', 'more for charging a year'], 'you want smaller charging bills'];
  const mates = (c, cars) => cars.filter(o => o.type === c.type && o !== c);
  // The middle of all the cars of its kind here. The car itself counts too, as the maker's starting version, so every car of a kind is held against one and the same figure. like: which of them can be compared at all
  const middle = (c, cars, of, like = () => true) => { const l = cars.filter(o => o.type === c.type && like(o)).map(o => of(o.base || o)).filter(Boolean).sort((a, b) => a - b); return l.length > 4 ? l[l.length >> 1] : null; };
  function gaps(cs, cars, a = BASE, U = units(false)) {
    const solo = cs.length === 1, others = solo ? mates(cs[0], cars) : [], volt = !solo && cs.every(c => c.kwh);
    return cs.map(c => {
      const good = [], bad = [];
      for (const [get, dir, min, f, says, whom, ok] of GAPS) {
        const [words, why] = volt && min === LEAD.burns ? VOLT : [says, whom];
        const v = get(c, a); if (v == null) continue;
        const same = ok && solo ? others.filter(o => ok([c, o])) : others; if (ok && !solo && !ok(cs)) continue;
        let ref;
        if (solo) { const l = same.map(o => get(o, a)).filter(x => x != null); ref = l.length ? l.reduce((x, y) => x + y) / l.length : null; }
        else { const o = cs.filter(x => x !== c).map(x => get(x, a)); if (o.some(x => x == null)) continue; const best = dir * Math.max(...o.map(x => x * dir)), worst = dir * Math.min(...o.map(x => x * dir)); ref = (v - best) * dir > 0 ? best : (worst - v) * dir > 0 ? worst : v; }
        if (ref == null) continue; const d = (v - ref) * dir; if (Math.abs(d) < min) continue; (d > 0 ? good : bad).push([f(Math.abs(d), U), words[d > 0 ? 0 : 1], why]);
      }
      return { good, bad };
    });
  }
  // Closest cars of the same type by price and length. An electric car, a third row or an off-roader is matched with its own kind first.
  const rivals = (c, cars) => { const b = c.base || c, apart = (o, f) => f(o) !== f(b); return mates(c, cars).map(o => [o, Math.abs(o.price - b.price) / b.price + 3 * Math.abs(o.len - b.len) / b.len + (apart(o, x => x.fuel === 'Electric') ? .4 : 0) + (apart(o, x => x.type === 'SUV' && x.seats > 5) ? .3 : 0) + (apart(o, x => x.type === 'SUV' && x.drive === 'Four') ? .3 : 0)]).sort((x, y) => x[1] - y[1]).map(x => x[0]); };

  // Garage check, in inches. Listed widths leave out the mirrors; 16 inches for the pair is an estimate.
  const MIRRORS = 16;
  const GARAGES = [
    ['Small one-car', { len: 216, wid: 120, doorW: 96, doorH: 84 }],
    ['Standard one-car', { len: 240, wid: 144, doorW: 108, doorH: 84 }],
    ['Two-car', { len: 240, wid: 240, doorW: 192, doorH: 84 }],
  ];
  // Level 2 fits with room, 1 is tight, 0 does not fit. Pass two cars to park them side by side.
  // `word` is the answer as the pages say it. "Very tight" has less than a foot along the length, a hand at the mirrors or a hand under the door. "Snug" parks easily, but somebody has to squeeze past.
  const WORD = ['Doesn’t fit', 'Very tight', 'Snug', 'Fits with room'];
  function fit(cs, g, U = units(false)) {
    const two = cs.length > 1, R = U.room, back = g.len - Math.max(...cs.map(c => c.len)), side = g.wid - cs.reduce((s, c) => s + c.wid, 0), high = g.doorH - Math.max(...cs.map(c => c.hgt)), door = g.doorW - Math.max(...cs.map(c => c.wid)), each = side / (cs.length + 1);
    const checks = [
      back < 0 ? [0, `${R(-back)} too long`] : back < 12 ? [1, `Only ${R(back)} left along the length`] : back < 36 ? [1, `${R(back)} left along the length, not enough to walk around the end`] : [2, `${R(back)} left along the length`],
      door < 0 ? [0, `${R(-door)} too wide for the door`] : door < MIRRORS + 1 ? [1, 'Goes through the door only with the mirrors folded'] : door < MIRRORS + 6 ? [1, `About ${R(door - MIRRORS)} of clearance at the door, mirrors out`] : [2, `About ${R(door - MIRRORS)} of clearance at the door, mirrors out`],
      high < 0 ? [0, `${R(-high)} too tall for the door`] : high < 4 ? [1, `Only ${R(high)} under the door`] : [2, `${R(high)} under the door`],
      side < (two ? 40 : 24) ? [0, side < 0 ? `${R(-side)} too wide` : 'No room to open the doors'] : side < (two ? 84 : 48) ? [1, two ? `About ${R(each)} beside and between the cars, so doors open partway` : `${R(side)} beside it, so park close to one wall to get out`] : [2, two ? `About ${R(each)} beside and between the cars` : `About ${R(each)} on each side to open the doors`],
    ];
    const level = Math.min(...checks.map(c => c[0])), rank = level === 1 ? back < 12 || door < MIRRORS + 3 || high < 4 ? 1 : 2 : level && 3;
    return { level, rank, word: WORD[rank], checks, back, side, each, door: door - MIRRORS };
  }
  // How much a recall list can say: nothing here is a judgement on the car.
  // What belongs together stays on one line: names such as CR-V and F-150, 3.5-liter and 18-inch (a word joiner after the hyphen), and in a sentence also a number with its unit, 14 ft 9 in, "a year", a date, and a name with its number, such as Silverado 1500. Tags stay as they are.
  const JOIN = /(<[^>]*>)|\b([A-Z]{1,2}(?=-[A-Z0-9])|\d[\d.,]*(?=-[a-z])|[Pp]lug(?=-in\b))-/g, FEET = /(\d) ft (\d{1,2}) in\b/g, PAIR = /(<[^>]*>)|(\d(?= (?:months?|years?|miles?|hp|mpg|lb|kWh|gallons?|cu ft)\b)|\.\d(?= in\b)|\bcu(?= ft\b)|\b(?:a|per)(?= (?:year|month|mile|gallon|week|day)\b)|\S(?= - )|\bCC(?= BY\b)|\bSA(?= \d)|©|\S (?:Silverado|Sierra)(?= 1500\b)|\S Model(?= [Y3]\b)|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)(?= \d{1,2}\b)) /g;
  // What a photo shows, as the line under it: "2025 Model Y shown, European version". `then` is said last: that it is from before the new design.
  const shows = (p, then = p.then) => { const [what, ...more] = p.shows.replace(/,\s*$/, '').split(/,\s+/); return [`${what} shown`, ...more].join(', ') + (then || ''); };
  const whole = s => s.replace(JOIN, (m, tag, l) => tag || `${l}-\u2060`).replace(PAIR, (m, tag, l) => tag || `${l}\u00a0`).replace(FEET, '$1\u00a0ft\u00a0$2\u00a0in');
  const recallLine = (c, r) => { const l = r?.cars?.[c.id]; return !l ? 'Recalls not checked yet' : l.length ? `${l.length} ${l.length > 1 ? 'recalls cover' : 'recall covers'} some ${c.year} ${short(c)}s` : 'Recalls: none found, check your VIN'; };
  const day = s => { const [y, m, d] = String(s).split('-').map(Number); return y && m && d ? `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${d}, ${y}` : ''; };

  // The insurance institute's crash tests in plain words, the one with a passenger in the back seat first, and how good a result is: 4 is the best, 1 the worst. A result that depends on the trim counts as its lower one.
  const TESTS = { 'Front crash, moderate overlap': 'Front crash, with a passenger in back', 'Front crash, small overlap': 'Front crash, on one corner', 'Side crash': 'Side crash', Headlights: 'Headlights', 'Avoiding other cars': 'Braking for other cars', 'Avoiding pedestrians': 'Braking for people on foot', 'Seat belt reminders': 'Seat belt reminders', 'Child seat anchors': 'Fitting a child seat' };
  const GRADES = ['Poor', 'Marginal', 'Acceptable', 'Good'], grade = v => 1 + Math.min(...String(v).replace(/, by trim$|\+$/g, '').split(' or ').map(w => GRADES.indexOf(w))), graded = r => Object.entries(TESTS).filter(([k]) => r?.[k]).map(([k, t]) => [t, r[k]]), bars = v => { const n = grade(v); return `<span class="grade" data-g="${n}" aria-hidden="true">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(4 - n)}</span>`; };
  // Adds those results to the cars: `tests` is what the institute found, `backSeat` its result for a passenger in back.
  const BACK = 'Front crash, moderate overlap', crashed = (cars, d) => { for (const c of cars) { const r = d?.cars?.[c.id]; if (!r) continue; c.tests = r; if (r.award) c.iihs ||= r.award; const b = r.ratings?.[BACK]; if (b) c.backSeat = b; } };
  // A poor result belongs in the same line as the stars: whoever reads only that line would take away "safe". `weak` is the result alone, `but` goes on after the stars.
  const weak = r => { const n = graded(r).filter(([, v]) => grade(v) === 1).length; return !n ? '' : n === 1 && r[BACK] && grade(r[BACK]) === 1 ? 'Poor in back' : ['One bad result', 'Two bad results', 'Three bad results'][n - 1]; }, but = r => weak(r).replace(/^Poor/, ', but Poor').replace(/^(?:One|Two|Three)/, w => `, and ${w.toLowerCase()}`);
  // The hybrid of a gas model has the model's results. For most the institute doesn't say whether they count for the hybrid, and the pages say so (`quiet`).
  // Where it does say, `hybrid` holds what counts: the Crosstrek Hybrid's own results, or the Corolla's without the one for a passenger in back. `backGas` is then what the gas version got.
  const UNSAID = 'The institute doesn’t say whether its results cover the hybrid.', asHybrid = c => { const t = c.tests?.hybrid; if (t) Object.assign(c, { tests: t, iihs: t.award, backSeat: t.ratings[BACK], backGas: t.gasBack }); return c; };
  // What each car costs to keep: its own figures, and those of its hybrid version, which has a worth, an insurance price and an upkeep of its own.
  const owned = (cars, d) => { for (const c of cars) { c.own = d?.cars?.[c.id]; const h = d?.hybrids?.[c.id]; if (h) c.ownHybrid = h; } };
  // A car by its address. The hybrid of a gas model stands beside it as a car of its own name: `kin` is then the name of the model (tools/build-pages.mjs).
  const key = c => c.kin ? `${c.id}-hybrid` : c.id;
  // The name a car is saved under: a hybrid of a gas model is kept as the model.
  const line = c => name({ ...c, model: c.kin || c.model });
  // Where two cars stand side by side: on a page of their own, where data/pairs.json gives them one, or else on the page for any two. `pairs` holds two addresses each.
  const beside = (a, b, pairs) => { const l = [a, b].map(key), p = pairs.find(p => l.every(k => p.includes(k))); return p ? `compare/${p.join('-vs-')}/` : `compare/#${l.join('--')}`; };
  // The same two in the showroom, each in the version meant where the model has a hybrid too.
  const hall = (a, b) => `showroom.html#${[a, b].map(c => c.id + (c.version && (c.kin || c.also) ? `.${c.version}` : '')).join('--')}`;
  return { usd, name, short, DRIVE, KINDS, BASE, SPAN, mine, keep, forCar, changed, held, insured, inPlace, whom, shift, km, far, pump, units, cost, costs, month, months, perMile, apart, KEEP, why, GUESSED, cents: cents1, absent, tows, fuelCost, cargoKind, cargoRow, hasFuel, mates, middle, LEAD, gaps, rivals, MIRRORS, GARAGES, fit, TESTS, UNSAID, asHybrid, grade, graded, weak, but, bars, crashed, owned, key, line, beside, hall, shows, whole, recallLine, day, shipping };
})();
