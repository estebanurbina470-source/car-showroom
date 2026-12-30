// Short answers to what people ask about one car, for the question box on the front page (js/ask.js picks the right one).
// Each is [the answer, one line around it, where to read more], made with the same figures and sums as the car's own page.
// A figure nobody has published is said to be missing, never guessed.
const list = a => a.length < 2 ? a[0] || '' : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`, SPOT = 216; // a common US parking space is 18 feet long

export function answers(c, { cars, recalls, deep, said }) {
  const F = globalThis.Facts, V = globalThis.Versions, U = F.units(false), { usd, BASE } = F, n = F.short(c), v = c.trim, year = F.fuelCost(c), k = F.cost(c), own = F.perMile(c), miles = BASE.miles.toLocaleString('en-US');
  const all = deep ? V.sale(deep) : [], at = t => `${V.called(t)} at ${usd(t.price)}`, first = f => all.find(f), plug = first(t => /plug/i.test(t.powertrain)), kinds = F.KINDS[c.type], kind = { SUV: 'SUV', Sedan: 'sedan', Truck: 'pickup' }[c.type];
  // One sentence of the note that came with the car's figures.
  const note = re => { const s = (c.note || '').split(/\.\s+(?=[A-Z])/).find(s => re.test(s)); return s ? s.replace(/\.$/, '') + '.' : ''; };
  // Where a figure stands among the other cars of its type.
  const among = (get, what, ok = () => true) => { const x = get(c), o = F.mates(c, cars).filter(ok).map(get).filter(y => y != null), more = o.filter(y => y > x).length; return x == null || o.length < 5 ? '' : `${more === o.length ? `All ${more}` : `${more === 1 ? 'Only 1' : more || 'None'} of the ${o.length}`} other ${kinds} here ${more > 1 ? 'have' : 'has'} ${what}.`; };
  const none = (what, line = '') => [`We haven’t found ${what} yet.`, line], low = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s, say = (...l) => l.filter(Boolean).join(' ');
  const out = {}, add = (key, h, p, to = 'facts') => { out[key] = [h, p || '', to]; };

  const cab = /^Cheapest ([^.]+)\. (An? [^;.]+ starts at \$[\d,]+)/.exec(c.note || '');
  add('price', `${usd(c.price)} before delivery.`, say(cab ? `For the cheapest ${cab[1]}, the ${v}. ${cab[2]}.` : `For the ${v}.`, note(/^Two-door starts/), c.dest != null && `Delivery adds ${usd(c.dest)}.`, all.length > 1 && `The most expensive one is the ${at(all.at(-1))}.`), 'cost');
  const m = F.month(c); add('month', `About ${usd(m.all)} a month${m.missing.length ? `, plus ${list(m.missing)}` : ''}.`, `The loan is ${list(m.parts.map(([key, t, n], i) => `${i ? `${t.toLowerCase()} ` : ''}${usd(n)}`))}. That’s the ${v} with delivery, ${usd(BASE.down)} down and ${BASE.months} months at ${BASE.apr}%. Sales tax isn’t in it.`, `month:${c.version || ''}`);
  if (own) { const [big, ...rest] = [...own.parts].sort((a, b) => b[2] - a[2]), called = p => ({ dest: 'delivery', upkeep: 'upkeep' })[p[0]] || p[1]; add('own', `About ${usd(own.all)} over ${own.years === 5 ? 'five' : own.years} years.`, `The biggest part is ${called(big)}, about ${usd(big[2])}. Also in it: ${list(rest.map(called))}. Some of it is estimated.`, 'cost'); }
  else add('own', 'We can’t work that out yet.', `Its ${c.dest == null ? 'delivery charge' : 'gas mileage'} isn’t published.`, 'cost');
  const left = c.own?.left?.[5];
  if (left) add('value', `It’s worth about ${Math.round(left)}% of its price after five years.`, say(`That’s about ${usd(c.price * left / 100)} of ${usd(c.price)}, estimated from earlier versions.`, c.own.worn && `At 20,000 miles a year count on about ${usd(Math.round(F.perMile(c, { ...BASE, miles: 20000 }, 5, true)?.high / 100) * 100)} less.`, among(o => o.own?.left?.[5] && Math.round(o.own.left[5]), 'a higher share')), 'cost'); else add('value', ...none('its resale value'), 'cost');
  if (c.own?.insurance) add('insure', `About ${usd(c.own.insurance)} a year.`, 'That’s the US average for a 40-year-old with a clean record. Your age, state and record change it a lot.', 'cost'); else add('insure', ...none('its insurance cost'), 'cost');
  if (c.dest != null) add('delivery', `Delivery adds ${usd(c.dest)}.`, `So the ${v} is ${usd(c.price + c.dest)} before tax. Sales tax depends on where you live, and dealers may add fees of their own.`, 'cost'); else add('delivery', ...none('its delivery charge'), 'cost');
  const out1 = (deep?.note || '').split('. ')[0]; if (/on sale/i.test(out1)) add('when', `${out1}.`, ''); else add('when', ...none(`when the ${c.year} arrives`));
  const north = deep ? V.canada(deep) : { list: [] }, dear = north.list.at(-1);
  if (c.priceCA) add('canada', `C${usd(c.priceCA)}.`, say(c.priceCANote && `For: ${c.priceCANote}.`, north.list.length > 1 && `Of the ${north.list.length} trims priced for Canada, the most expensive is the ${V.called(dear)}, at C${usd(north.price(dear))}${north.full ? ' with fees' : ''}.`), dear ? 'canada' : 'facts'); else add('canada', ...none('its price in Canada'));

  if (c.fuel === 'Electric') add('mpg', 'It doesn’t use gas.', year == null ? '' : `Charging costs about ${usd(year)} a year at ${miles} miles and ${BASE.power}¢ per kWh.`, 'cost');
  else if (c.mpg) add('mpg', `${c.mpg} mpg, city and highway together.`, say(c.city && c.hwy && `${c.city} in the city and ${c.hwy} on the highway.`, `That’s about ${usd(year)} of gas a year at ${miles} miles.`, among(o => o.fuel === 'Electric' ? null : o.mpg, 'better gas mileage')), 'cost');
  else add('mpg', ...none('its gas mileage', note(/fuel economy/i)), 'cost');
  if (c.range) add('range', `${c.range} miles on a full charge.`, `For the ${v}.`);
  else if (c.mpg && c.tank) { const ev = all.map(t => t.evRange).filter(Boolean); add('range', `About ${Math.round(c.tank * c.mpg / 10) * 10} miles on a full tank.`, say(`Our own math: ${c.tank} gallons at ${c.mpg} mpg.`, ev.length && `The plug-in trims also go ${Math.min(...ev)} to ${Math.max(...ev)} miles on electricity alone.`)); }
  else add('range', 'We can’t work that out yet.', `Its ${c.mpg ? 'tank size' : 'gas mileage'} isn’t published.`);
  const spec = key => plug && deep.specs.find(s => s.key === key)?.values?.[plug.id], kw = spec('chargeKw'), kwh = spec('battery');
  if (c.fuel === 'Electric') add('charge', 'We don’t have its charging time yet.', c.range ? `It goes ${c.range} miles on a full charge.` : '');
  else if (kw && kwh) add('charge', 'The plug-in versions charge at home.', `They take up to ${kw} kW, so a strong home charger fills the ${kwh} kWh battery in a bit over ${Math.floor(kwh / kw)} hours. A normal outlet takes much longer. They start at ${usd(plug.price)}.`, 'versions');
  else add('charge', 'It doesn’t plug in.', c.fuel === 'Gas' ? 'The version we list runs on gas.' : 'It charges its own battery while you drive.');
  const parts = new Set(all.map(t => t.powertrain));
  if (c.fuel === 'Electric') add('fuel', 'It’s fully electric.', c.range ? `It goes ${c.range} miles on a full charge.` : '');
  else if (c.fuel === 'Hybrid') add('fuel', all.length && [...parts].every(p => /hybrid/i.test(p)) ? `Every ${n} is a hybrid.` : 'It’s a hybrid.', plug ? `The ones you can also plug in start at ${usd(plug.price)}. The rest never need a plug.` : 'You never plug it in.', plug ? 'versions' : 'facts');
  else if (c.fuel === 'Mild hybrid') add('fuel', 'It’s a mild hybrid.', 'A small electric motor helps the engine. You never plug it in.');
  else if (first(t => t.powertrain === 'hybrid')) add('fuel', `The hybrid starts with the ${at(first(t => t.powertrain === 'hybrid'))}.`, `The cheapest one, the ${v}, runs on gas.`, 'versions');
  else add('fuel', 'It runs on gas.', all.length ? `None of the ${all.length} trims we list is a hybrid.${V.loose(deep) ? ' Other engines cost extra, and we don’t have their prices yet.' : ''}` : /hybrid/i.test(c.note) ? 'A hybrid is sold too, but we don’t have it yet.' : 'We don’t have its other trims yet.');

  const pull = Math.max(0, ...all.map(t => t.tow || 0));
  const most = first(t => t.tow === pull), weighed = all.filter(t => t.tow).length;
  const may = F.tows(c), told = c.tow ? '' : may.say;
  if (may.no) add('tow', 'It isn’t made to tow.', told);
  else if (!pull && may.lb) add('tow', `Up to ${U.lb(may.lb)}.`, told);
  else if (pull && !V.pulls(deep)) add('tow', `At least ${U.lb(pull)}, on the ${V.called(most)}.`, `We have confirmed a limit for ${weighed} of the ${all.length} trims so far. ${told || 'The right engine and equipment can raise it.'}`, 'versions');
  else if (pull > (c.tow || 0)) add('tow', `Up to ${U.lb(pull)}, from the ${at(first(t => t.tow === pull))}.`, c.tow ? `The cheapest one, the ${v}, tows ${U.lb(c.tow)}.` : '', 'versions');
  else if (c.tow) add('tow', `Up to ${U.lb(c.tow)}.`, say(note(/towing/i) || `For the ${v}.`, among(o => o.tow, 'a higher limit'))); else add('tow', ...none('a towing limit for it', 'Check the owner’s manual before you tow anything.'));
  const same = o => F.cargoRow(o) === F.cargoRow(c), bed = /(\d[\d.]*) ft bed|(\d)'(\d+)" bed/.exec(v), mid = !c.cargoMid && /(\d+) cu ft behind the second/.exec(c.note || '');
  if (c.type === 'Truck') add('trunk', c.bedLen ? `The bed is ${U.len(c.bedLen)} long, or ${U.room(c.bedLen)}.` : bed ? `The bed is ${bed[1] ? `${bed[1]} feet` : `${bed[2]} feet ${bed[3]} inches`} long.` : 'It has an open bed, not a trunk.', say(c.bedMin && `It is ${U.len(c.bedMin)} wide between the wheels${c.cargo ? ` and holds ${U.vol(c.cargo)}` : ''}.`, !c.bedMin && c.cargo && `It holds ${U.vol(c.cargo)}.`, (bed || c.bedLen) && 'It’s open, not a closed trunk.', c.payload && `It carries up to ${U.lb(c.payload)}.`), 'fit');
  else if (c.cargo) add('trunk', `${U.vol(c.cargo)} ${c.type === 'Sedan' ? 'of trunk space' : F.cargoKind(c)}.`, say(c.cargo3 && `${U.vol(c.cargo3)} behind the third row.`, mid ? `${mid[0]} row${c.cargoMax ? `, and ${U.vol(c.cargoMax)} with all of them folded` : ''}.` : c.cargoMax && `${U.vol(c.cargoMax)} with ${/third/.test(F.cargoKind(c)) ? 'both back rows' : 'the back seats'} folded.`, among(o => o.cargo, 'more', same)), 'fit');
  else add('trunk', ...none('its trunk size'), 'fit');
  add('legs', `${U.len(c.legR)} of legroom in the back.`, say(c.legF && `The front seats have ${U.len(c.legF)}.`, among(o => o.legR, 'more')));
  const tall = deep?.specs.find(s => s.key === 'frontHead')?.values, head = tall && (typeof tall === 'object' ? tall[c.version] ?? tall.all : tall);
  if (c.legF) add('front', `${U.len(c.legF)} of legroom in the front.`, say(head && `${U.len(head)} from the seat to the roof.`, among(o => o.legF, 'more'))); else add('front', ...none('its front legroom'));
  const coat = t => (deep?.interiors || []).find(s => s.country !== 'CA' && s.trims.includes(t.id))?.material?.replace(/^(looks like leather|leather-like)$/i, 'a leather-like material'), known = t => coat(t) && !/not confirmed|varies/i.test(coat(t)), soft = first(t => known(t) && !/fabric|cloth|vinyl/i.test(coat(t)));
  // A cheaper trim whose seats nobody confirmed could have it too, so then we don't call it the first one.
  const vague = soft && all.some(t => t.price < soft.price && !known(t));
  if (soft) add('leather', `${coat(soft)[0].toUpperCase() + coat(soft).slice(1)} ${vague ? 'comes on' : 'starts with'} the ${at(soft)}.`, vague ? 'We don’t know the seats of every cheaper trim yet.' : known(all[0]) ? `The cheapest one, the ${v}, has ${low(coat(all[0]))} seats.` : '', 'versions'); else add('leather', ...none('what its seats are made of'));
  if (c.payload) add('payload', `It carries up to ${U.lb(c.payload)}.`, note(/payload/i) || `For the ${v}, people included.`); else add('payload', ...none('how much weight it can carry'));
  add('octane', 'We don’t have that yet.', 'The label inside the fuel door says which gas to use.');
  add('seats', `It seats ${c.seats}.`, say(note(/^Seats/), `The ${c.type === 'SUV' && c.seats > 5 ? 'second row' : 'back seat'} has ${U.len(c.legR)} of legroom.`));
  add('rows', c.type === 'Truck' ? `No, it’s a pickup. It seats ${c.seats}.` : c.seats > 5 ? `Yes, and it seats ${c.seats}.` : `No, it has two rows and seats ${c.seats}.`, note(/three-row/i) || note(/^Seats/) || say(c.type !== 'Truck' && (c.seats > 5 ? c.cargo && `Behind it there are ${U.vol(c.cargo)} for bags.` : `The back seat has ${U.len(c.legR)} of legroom.`)));
  add('size', `${U.len(c.len)} long, ${U.len(c.wid)} wide and ${U.len(c.hgt)} tall.`, say('The width leaves out the mirrors.', c.len < SPOT ? `In a common 18 foot parking space, ${U.len(Math.round((SPOT - c.len) * 10) / 10)} are left over.` : 'It’s longer than a common 18 foot parking space.'), 'garage');
  const [, g] = F.GARAGES[1], fit = F.fit([c], g);
  add('garage', ['No, not in a standard one-car garage.', 'Yes, but it’s very tight.', 'Yes, but it’s snug.', 'Yes, with room to spare.'][fit.rank], `A standard one-car garage is ${U.room(g.len)} by ${U.room(g.wid)}: ${fit.checks.filter(x => x[0] === fit.level).slice(0, fit.level === 2 ? 1 : 2).map(x => low(x[1])).join(', and ')}.`, 'garage');
  if (c.clear) add('clear', `${U.len(c.clear)} off the ground.`, say(`For the ${v}.`, among(o => o.clear, 'more'))); else add('clear', ...none('how high it sits'));

  const strong = first(t => t.hp > c.hp + 20), engine = say(c.engine && `${c.engine[0].toUpperCase()}${c.engine.slice(1)}, ${F.DRIVE[c.drive]}.`);
  add('power', `${c.hp} hp.`, say(engine, strong && `The ${at(strong)} has ${strong.hp}.`, among(o => o.hp, 'more')));
  add('fast', 'We don’t have tested speeds yet.', say(`It has ${c.hp} hp.`, among(o => o.hp, 'more')));
  if (c.engine) add('engine', `${c.engine}.`, `${[`${c.hp} hp`, c.trans && low(c.trans), F.DRIVE[c.drive]].filter(Boolean).join(', ')}.`); else add('engine', ...none('its engine details', `It has ${c.hp} hp.`));
  const four = first(t => /AWD|4WD/.test(t.drive || ''));
  if (/All|Four/.test(c.drive)) add('awd', `${c.drive === 'Four' ? 'Four' : 'All'}-wheel drive is standard.`, say(`Even the cheapest one we list, the ${v}, has it.`, note(/AWD price/)));
  else if (four) add('awd', V.loose(deep) ? `The cheapest one we can confirm is the ${at(four)}.` : `${V.WISHES.awd[0](deep)} starts with the ${at(four)}.`, `The cheapest one, the ${v}, has ${F.DRIVE[c.drive]}.`, 'versions');
  else add('awd', `The version we list has ${F.DRIVE[c.drive]}.`, `That’s the ${v}. We don’t have prices for its other trims yet.`);
  if (c.weight) add('weight', `${U.lb(c.weight)}.`, `For the ${v}, empty.`); else add('weight', ...none('its weight'));

  const l = recalls.cars[c.id], tests = [['front crash', c.crash?.frontal], ['side crash', c.crash?.side], ['rollover', c.crash?.rollover]].filter(t => t[1]).map(([t, s]) => `${t} ${s} of 5`), found = !l ? 'We haven’t checked its recalls yet.' : l.length ? `${F.recallLine(c, recalls)}.` : 'No recalls found so far.';
  const other = (deep?.safety || []).find(s => s.source === 'NHTSA' && s.overall && all.some(t => s.trims.includes(t.id)) && !s.trims.includes(c.version || all[0]?.id));
  // A poor result stands beside the stars, and the lines under them say which one it is.
  {
    const but = F.but(c.tests?.ratings), weak = F.graded(c.tests?.ratings).filter(([k, v]) => F.grade(v) === 1 && !/in back/.test(k)).map(([k, v]) => `${low(k)}${/by trim/.test(v) ? ' on some trims' : ''}`), were = weak.length > 1 || /^headlights|reminders/.test(weak[0]) ? 'were' : 'was', bad = c.backSeat === 'Poor';
    add('safe', c.stars ? `${c.stars} of 5 stars${but || ' overall'}.` : tests.length ? `No overall ${but ? '' : 'crash '}rating yet${but}.` : `No US crash rating for the ${c.year} yet${but}.`, say(c.stars ? 'The stars come from the US government.' : tests.length && `So far the US government gives it ${list(tests)}.`, other && `The plug-in trims have ${other.overall} of 5 overall.`, c.iihs && `The insurance industry’s own testers named it a ${c.iihs}.`,
      c.backSeat && (bad || !weak.length) && `With a passenger in back, ${c.iihs ? 'their' : 'the insurance institute’s'} front crash test gave ${c.tests?.hybrid && !c.tests.hybrid.ratings['Front crash, moderate overlap'] ? 'the gas version' : 'it'} ${c.backSeat}${bad ? ', the lowest result' : ''}.`, weak.length && (bad ? `${list(weak)[0].toUpperCase()}${list(weak).slice(1)} ${were} Poor too.` : `In the insurance institute’s tests, ${list(weak)} ${were} Poor.`), found), 'safety');
  }
  add('recall', !l ? found : l.length ? `Yes, ${l.length} so far.` : 'None found so far.', say(l?.length && `They cover some ${c.year} ${n}s, not all of them.`, `Checked ${F.day(recalls.checked)}. A recall is a free repair, and nhtsa.gov can check one exact car by its VIN.`), 'safety');
  const words = s => s.replace(/ \(.*\)/, '').replace(' yr / ', ' years or ').replace(/ mi\b/, ' miles'), part = /battery/.test(c.warrantyPower || '') ? 'the battery and motor' : 'the engine and transmission';
  if (c.warrantyBasic) add('warranty', `${words(c.warrantyBasic)} on the whole car.`, c.warrantyPower ? `${words(c.warrantyPower)} on ${part}.` : ''); else add('warranty', ...none('its warranty'));
  add('reliable', `The ${c.year} is too new to know.`, say(said?.most, l && (l.length ? `It has ${l.length} recall${l.length > 1 ? 's' : ''} so far.` : 'No recalls found so far.'), c.warrantyPower && `The warranty is ${words(c.warrantyPower)} on ${part}.`), said ? said.to : 'safety');
  // What owners report to the US safety agency (tools/owners.mjs).
  if (said) { add('owners', said.h, said.p, said.to); out.owners[3] = said.too; }
  if (said) add('review', 'We don’t test cars ourselves.', `Here is what owners write. ${said.sum}`, said.to); else add('review', 'We don’t have reviews yet.', 'We only show figures we can point to a source for. Owners and road tests are not in here so far.');

  const paints = [...new Set((deep?.colors || []).filter(p => p.country !== 'CA').map(p => p.name))];
  const plain = paints.filter(p => !/ with black roof$/.test(p)); if (paints.length) add('colors', `${plain.length} colors in the US${paints.length > plain.length ? `, and ${paints.length - plain.length} with a black roof` : ''}.`, `${list(plain)}. Not every trim comes in all of them.`, 'room'); else add('colors', ...none('its colors'));
  if (all.length) add('versions', `${all.length} trims, from ${usd(all[0].price)} to ${usd(all.at(-1).price)}.`, `${list([...new Set(all.map(V.line))])}.`, 'versions'); else add('versions', 'We only have one trim so far.', `The ${v}, at ${usd(c.price)}.`);
  const near = F.rivals(c, cars); if (near[0]) add('rival', `The ${F.name(near[0])} is the closest match.`, near[2] ? `Then the ${F.name(near[1])} and the ${F.name(near[2])}. We go by type, price and length.` : 'We go by type, price and length.', 'compare:' + near[0].id);
  const [{ good, bad }] = F.gaps([c], cars), few = (g, m) => list(g.slice(0, m).map(x => `${x[0]} ${x[1]}`));
  add('good', good.length ? `Better than the average ${kind}: ${few(good, 2)}.` : `It’s close to the average ${kind} here.`, say(bad.length ? `Not as good: ${few(bad, 3)}.` : 'Nothing here is much worse.', 'We compare figures, not how it drives.'));
  return out;
}

// The versions of a car with a deep file: what each one costs and what it has, for questions like "RAV4 with heated seats".
export function range(d) {
  const V = globalThis.Versions, U = globalThis.Facts.units(false), all = V.sale(d), ks = V.wishes(d), code = s => ({ standard: 's', option: 'o', none: 'n' })[s] || '?';
  return { wants: Object.fromEntries(ks.map(k => [k, V.WISHES[k][1](d, U)])), list: all.map(t => ({ id: t.id, n: V.called(t), line: V.line(t), f: t.powertrain, p: t.price, w: t.tow || 0, has: ks.map(k => code(V.WISHES[k][2](d, t))).join('') })),
    adds: Object.fromEntries(V.table(d).rows.map(r => [r.name, r.adds])), parts: [...d.features].sort((a, b) => V.rank(a) - V.rank(b)).map(f => [f.name, all.map(t => code(typeof f.trims === 'object' ? f.trims[t.id] ?? f.trims.all : f.trims)).join('')]) };
}

// What every version of every car has, in one small file, for questions such as "SUV with heated seats under $35,000". The front page fetches it only when somebody asks one.
// A version is [id, name, price, engine, power, gas mileage, electric range, seats]. A feature is a row of letters, one per version: s standard, o for extra money, n not there, ? not confirmed.
export function gear(deep) {
  const V = globalThis.Versions, names = [], cars = {}, code = s => ({ standard: 's', option: 'o', none: 'n' })[s] || '?', cut = l => { while (l.at(-1) == null) l.pop(); return l; };
  for (const [id, d] of Object.entries(deep)) {
    const all = V.sale(d), f = {}; for (const x of d.features) { const row = all.map(t => code(x.trims[t.id] ?? x.trims.all)).join(''); if (/^\?*$/.test(row)) continue; const k = names.indexOf(x.name); f[k < 0 ? names.push(x.name) - 1 : k] = row; }
    cars[id] = { v: all.map(t => cut([t.id, V.called(t), t.price, t.powertrain, t.hp, t.mpg, t.powertrain === 'electric' ? t.evRange : null, t.seats])), f };
  }
  return { names, cars };
}
