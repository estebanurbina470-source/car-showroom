// Everything we know about one car, filed under the part it describes. A part opens as a sheet over the page, so closing it leaves you where you were.
// Works for any car from data/cars.json, and goes deeper when data/deep/<id>.json exists.
globalThis.Explore = (() => {
  const F = Facts, { usd } = F;
  // at: the point of the car it is named at. big: the headline figure. line: the one sentence next to it under a picture. bar: a field of cars.json to compare with similar cars. fields: rows for cars without a deep file.
  const ONE = { SUV: 'SUV', Sedan: 'sedan', Truck: 'pickup' }, middle = (c, x, key) => F.middle(c, x.cars(), o => o[key]);
  // What a pickup's bed holds, told with the sheet of plywood every hardware store sells: 48 by 96 inches.
  const bed = (c, U) => !c.bedLen ? '' : c.bedMin >= 48 ? `A ${U.sheet} sheet of plywood lies flat between the wheels, with the tailgate down.` : c.bedMin ? `It is ${U.len(c.bedMin)} wide between the wheels, so a ${U.sheet} sheet of plywood rests on top of the wheel housings.` : `A ${U.sheet} sheet of plywood is ${U.len(+(96 - c.bedLen).toFixed(1))} longer than the bed.`;
  const PARTS = [
    { id: 'fuel', name: 'Fuel', at: 'fuel', bar: c => c.kwh ? 'range' : 'mpg', big: (c, U) => c.range ? [U.dist(c.range), 'on a full battery'] : c.mpg && [U.mpg(c.mpg), 'city and highway combined'],
      plain: (c, U, x) => { const f = x.fuel(c), far = !c.range && c.tank && c.mpg && Math.round(c.tank * c.mpg); return f == null ? '' : `About ${usd(f)} a year in ${F.hasFuel(c)} for the distance and prices you set.${far ? ` A full tank takes it about ${U.dist(far)}.` : ''}${c.evOnly ? ` That is on gas alone. Charge at home and the first ${U.dist(c.evOnly)} of each drive use no gas.` : ''}`; }, fields: [['City', 'city', 'mpg', ''], ['Highway', 'hwy', 'mpg', ''], ['Combined', 'mpg', 'mpg', 'The figure most people should use.'], ['Range', 'range', 'dist', ''], ['Energy use', 'kwh', 'kwh', ''], ['Fuel tank', 'tank', 'gal', '']] },
    { id: 'power', name: 'Engine', at: 'power', bar: 'hp', big: c => c.hp && [c.hp + ' hp', 'at full power'],
      line: (c, U, x) => { const m = middle(c, x, 'hp'), d = c.hp - m; return m == null ? '' : Math.abs(d) < 6 ? `About the same as the typical ${ONE[c.type] || 'car'} here.` : `${Math.abs(d)} ${d > 0 ? 'more' : 'less'} than the typical ${ONE[c.type] || 'car'} here.`; },
      plain: c => c.fuel === 'Electric' ? 'No engine: an electric motor drives the wheels, fed by the battery in the floor.' : /ybrid/.test(c.fuel) && !/Mild/.test(c.fuel) ? 'A gas engine and electric motors share the work.' : 'A gas engine drives the wheels.', fields: [['Engine', 'engine'], ['Horsepower', 'hp', 'hp', 'More horsepower means quicker passing and merging.'], ['Torque', 'torque', 'ft', 'The pull you feel when you set off.'], ['Transmission', 'trans'], ['Wheels driven', 'drive', 'drive', '']] },
    { id: 'lights', name: 'Lights', at: 'lights', big: (c, U, x) => x.deep(c.id)?.features?.some(f => /^LED headlights/.test(f.name) && f.trims[c.version] === 'standard') ? ['LED', 'headlights, included on this version'] : null, plain: () => 'They shine brighter and last longer than ordinary bulbs.', fields: [] },
    { id: 'wheels', name: 'Wheels', at: 'wheels', big: c => c.wheelIn && [c.wheelIn + ' in', 'wheels'], plain: () => 'Bigger wheels look sportier. Smaller ones usually ride softer, and their tires cost less.', line: () => 'Smaller wheels usually ride softer, and their tires cost less.', fields: [] },
    { id: 'underneath', name: 'Off the road', at: 'underneath', bar: 'clearance', big: (c, U) => c.clearance && [U.len(c.clearance), 'above the ground'], plain: c => c.clearance >= 8 ? 'High enough for snow, ruts and steep driveways.' : 'Fine on paved roads. Take care in deep snow and on rough tracks.', fields: [['Ground clearance', 'clearance', 'len', 'The gap under the lowest part of the car.']] },
    { id: 'towing', name: 'Towing', at: 'towing', bar: 'tow', big: (c, U) => { const t = F.tows(c, U); return t.lb ? [t.big, 'towing, up to'] : t.no || t.say ? [t.big, ''] : null; }, plain: (c, U) => { const t = F.tows(c, U); return t.say || (!t.lb ? '' : t.lb < 2000 ? 'A small trailer or a couple of bikes, not a camper.' : t.lb < 5000 ? 'A small camper or a light boat.' : 'A family camper or a boat, with the right equipment.'); }, fields: [['Towing, up to', 'tow', 'lb', 'The most it may pull with the right equipment.']] },
    { id: 'front-seats', name: 'Front seats', at: 'front-seats', big: (c, U) => c.legF && [U.len(c.legF), 'of front legroom'], plain: (c, U, x) => { const m = middle(c, x, 'legF'), d = m && c.legF - m; return d == null ? 'Measured with the seat all the way back.' : Math.abs(d) < .6 ? 'About the same as most similar cars.' : `${U.len(+Math.abs(d).toFixed(1))} ${d > 0 ? 'more' : 'less'} than the typical similar car.`; }, fields: [['Front legroom', 'legF', 'len', 'Measured with the seat all the way back.'], ['Seats', 'seats', '', '']] },
    { id: 'screen', name: 'Screen', at: 'screen', big: c => c.screenIn && [c.screenIn + ' in', 'center screen'], line: (c, U, x) => x.deep(c.id)?.features?.some(f => /CarPlay/.test(f.name) && pickFor(f.trims, c.version) === 'standard') ? 'Apple CarPlay and Android Auto put your phone’s maps and music on it.' : '', fields: [] },
    { id: 'rear-seats', name: 'Back seats', at: 'rear-seats', bar: 'legR', big: (c, U) => c.legR && [U.len(c.legR), 'of rear legroom'], plain: c => c.legR >= 38 ? 'Adults can sit back here comfortably.' : c.legR >= 35 ? 'Fine for most adults, tighter for tall ones.' : 'Best for children or short trips.', fields: [['Rear legroom', 'legR', 'len', 'The space for knees behind the front seat.'], ['Seats', 'seats', '', '']] },
    { id: 'cargo', name: 'Trunk', at: 'cargo', bar: 'cargo', big: (c, U) => c.type === 'Truck' && c.bedLen ? [U.len(c.bedLen), `bed length${U.metric ? '' : ` (${U.room(c.bedLen)})`}`] : c.cargo && [U.vol(c.cargo), F.cargoKind(c)], plain: (c, U) => c.type === 'Truck' ? bed(c, U) : c.cargoMax ? `Fold the back seats down and it grows to ${U.vol(c.cargoMax)}.` : '', fields: [['Seats up', 'cargo', 'vol', ''], ['Seats folded', 'cargoMax', 'vol', '']] },
    { id: 'safety', name: 'Safety', at: 'safety', big: c => c.stars ? [`${c.stars} of 5 stars`, 'government crash rating'] : c.crash?.side ? [`${[...new Set([c.crash.frontal, c.crash.side].filter(Boolean))].join(' and ')} stars`, c.crash.frontal ? 'front and side crash tests' : 'side crash test', 'No overall rating yet.'] : c.iihs && [c.iihs, 'Insurance Institute award'], fields: [['Government crash rating', 'stars', 'stars', 'The overall score from US government crash tests.'], ['Insurance Institute award', 'iihs', '', 'From the insurance industry’s own crash tests.']] },
    { id: 'size', name: 'Size', at: 'size', bar: 'len', big: (c, U) => c.len && [U.len(c.len), 'long'],
      line: (c, U) => { const d = 216 - c.len; return d >= 0 ? `It leaves ${U.room(d)} to spare, end to end, in a common ${U.space} parking space.` : `It is ${U.room(-d)} longer than a common ${U.space} parking space.`; },
      plain: (c, U) => `About ${(c.len / 12).toFixed(0)} feet, nose to tail.${c.wid ? ` It’s ${U.len(c.wid)} wide before you count the mirrors.` : ''}`, fields: [['Length', 'len', 'len', 'Longer cars need more room to park.'], ['Width', 'wid', 'len', 'Mirrors are not included.'], ['Height', 'hgt', 'len', 'Check this against a low garage door.'], ['Wheelbase', 'wb', 'len', 'The distance between the front and rear wheels. A longer one usually leaves more room inside.'], ['Weight', 'weight', 'lb', '']] },
    { id: 'outside', name: 'Outside', at: 'outside', fields: [] },
    { id: 'versions', name: 'Trims', at: null, big: (c, U, x) => { const n = x.deep(c.id)?.trims.filter(t => t.country !== 'CA').length; return n && [String(n), 'trims you can buy']; }, plain: () => 'Pick one and the car, the price and every number here change with it.', fields: [] },
    { id: 'ownership', name: 'Cost', at: null, big: c => [usd(c.price), 'starting price, before delivery'], line: (c, U, x) => { const k = x.mile(c); return k ? `About ${usd(k.all)} to own it for ${x.years()} years.` : ''; }, plain: (c, U, x) => { const k = x.mile(c); return k ? `About ${usd(k.all)} over ${x.years()} years: lost value, delivery, loan interest, ${F.hasFuel(c)}, insurance and upkeep.` : ''; }, fields: [['Price', 'price', 'usd', 'Before delivery, tax and options.'], ['Delivery charge', 'dest', 'usd', 'Every buyer pays it.'], ['Basic warranty', 'warrantyBasic', '', 'Covers most parts of the car.'], ['Engine and transmission warranty', 'warrantyPower', '', '']] },
  ];
  // The research file files fuel and towing under the engine. People look for them on their own.
  const partOf = r => /\btow|trailer|hitch/i.test(r.label || r.name) ? 'towing' : /^Fuel/.test(r.group) ? 'fuel' : /^Driven wheels|^Battery/.test(r.label) ? 'power' : r.part;
  const pickFor = (v, trim) => v && typeof v === 'object' ? v[trim] ?? v.all : v;
  // What changes with a pickup's cab. A row priced with a bigger cab than its file reads these from a version that has the same cab (`twin`).
  const BODY = /^(length|height|wheelbase|weight|gvwr|seats|tank|rear|bed)/, NEAR = /^(width|clearance|turning|approach|departure)/;
  const value = (s, c) => { const v = id => pickFor(s.values || s.trims, id); return !c.twin ? v(c.version) : BODY.test(s.key) ? v(c.twin) : NEAR.test(s.key) ? v(c.twin) ?? v(c.version) : v(c.version); };
  // One version of the car, in the same shape as a row of cars.json, so every sum on the page follows it.
  const LIKE = { length: 'len', width: 'wid', height: 'hgt', wheelbase: 'wb', groundClearance: 'clearance', clearance: 'clearance', legroomFront: 'legF', frontLegroom: 'legF', legroomRear: 'legR', rearLegroom: 'legR', cargoSeatsUp: 'cargo', cargoSeatsFolded: 'cargoMax', cargoMax: 'cargoMax', curbWeight: 'weight', fuelTank: 'tank', screen: 'screenIn', screenSize: 'screenIn', torque: 'torque', frontLeg: 'legF', rearLeg: 'legR', bedLen: 'bedLen', bedWidth: 'bedWide', bedWidthMin: 'bedMin', bedDepth: 'bedDeep', bedVol: 'cargo' };
  function variant(base, deep, id) {
    const t = deep?.trims?.find(t => t.id === id); if (!t) return base; const V = globalThis.Versions, own = V.match(deep, base), kin = V.like(deep, base) === t, leg = deep.specs?.find(s => LIKE[s.key] === 'legR')?.values || {}, c = { ...base, trim: kin || own === t && V.cab(t) ? base.trim : V.called(t), version: id, base, cabOf: own && V.cab(own) !== V.cab(t) ? V.cab(own) : '', twin: kin ? V.sale(deep).find(o => leg[o.id] === base.legR)?.id : undefined };
    for (const [to, from] of [...(kin ? [] : [['price', 'price'], ['dest', 'dest']]), ['hp', 'hp'], ['mpg', 'mpg'], ['city', 'mpgCity'], ['hwy', 'mpgHwy'], ['tow', 'tow'], ['wheelIn', 'wheelIn'], ['engine', 'engine'], ['fuel', 'fuel']]) if (t[from] != null) c[to] = t[from];
    c.drive = { FWD: 'Front', RWD: 'Rear', AWD: 'All', '4WD': 'Four' }[t.drive] || c.drive;
    const told = new Set(['mpg', 'mpgCity', 'mpgHwy', 'tow'].filter(k => t[k] != null).map(k => ({ mpgCity: 'city', mpgHwy: 'hwy' })[k] || k)), put = (k, v) => { c[k] = v; told.add(k); };
    for (const s of deep.specs || []) { const k = LIKE[s.key] || (s.key in base ? s.key : null), v = value(s, c); if (typeof v !== 'number') continue; if (k) put(k, v); if (s.key === 'cargo') c.cargoMid = true; if (s.key === 'cargo3') put('cargo3', v); if (s.key === 'frontHead') put('headF', v); if (s.key === 'rearHead') put('headR', v); if (s.key === 'thirdLeg') put('leg3', v); if (s.key === 'turning') put('turn', v); if (s.key === 'clearance') put('clear', v); }
    // The row describes one engine. With another one, what the file doesn't say for this version stays open.
    const says = (key, id) => pickFor(deep.specs?.find(s => s.key === key)?.values, id), heart = t => `${t.powertrain} ${says('engine', t.id)}`, row = own || V.like(deep, base), other = row && heart(row) !== heart(t);
    for (const [k, key] of [['engine', 'engine'], ['trans', 'transmission']]) { const v = says(key, id); if (typeof v === 'string') c[k] = v; else if (other) delete c[k]; }
    if (other) for (const k of ['mpg', 'city', 'hwy', 'tow', 'torque', 'weight', 'tank', 'cargo', 'cargoMax', 'cargo3', 'legF', 'legR', 'headF', 'turn']) if (!told.has(k)) delete c[k];
    // A cab with one row has no back seat, and a cab of another size has another one: what the file doesn't say about it stays open.
    if (c.seats <= 3 || /regular/i.test(V.cab(t))) { delete c.legR; delete c.headR; } else if (c.cabOf) for (const k of ['legR', 'headR']) if (!told.has(k)) delete c[k];
    // How high a car sits can change with the wheels that are driven. Where the file knows it for some versions only, it stays open for the others.
    if (!told.has('clear') && (other || own !== t && !kin && deep.specs?.some(s => s.key === 'clearance'))) delete c.clear;
    if (other) { for (const k of ['priceCA', 'priceCANote', 'priceCASrc']) delete c[k]; Object.assign(c, V.north(deep, base.year, o => o.powertrain === t.powertrain)); if (/^hybrid/i.test(t.powertrain)) F.asHybrid(c); }
    const urls = [t.source, t.src].flat().map(s => deep.sources?.find?.(x => x.id === s)?.url).filter(Boolean); if (urls.length) { c.src = urls; c.destSrc = urls[0]; } c.evOnly = /plug|hybrid/i.test(t.powertrain) ? t.evRange : undefined; if (/plug/i.test(t.powertrain)) c.fuel = 'Plug-in hybrid'; else if (/hybrid/i.test(t.powertrain)) c.fuel = 'Hybrid'; else if (/electric/i.test(t.powertrain)) c.fuel = 'Electric'; else if (/gas/i.test(t.powertrain)) c.fuel = 'Gas'; if (/diesel/i.test(t.powertrain)) c.diesel = true; // Nobody has published what the hybrid of some gas models costs to insure and keep. It stays open: the gas version's figures would not be true for it.
    if (/hybrid/i.test(c.fuel) && (base.ownHybrid || !/hybrid/i.test(base.fuel))) c.own = base.ownHybrid;
    if (c.cargoMid) c.note = c.note?.replace(/Cargo is behind the third row;[^.]*\.? ?/, ''); const w = deep.wheels?.find(w => w.trims.includes(id)), stars = deep.safety?.find(s => s.source === 'NHTSA' && s.trims.includes(id)); if (w) { c.rimHex = w.hex; c.wheelIn ??= w.size; } if (stars) { c.stars = stars.overall ?? undefined; c.crash = stars; } c.layout = deep.layout?.find?.(l => l.trims.includes(id)) || base.layout;
    const has = re => deep.features?.filter(f => re.test(f.name)).map(f => pickFor(f.trims, id)), full = has(/panoramic|glass roof/i), sun = has(/moonroof|sunroof/i), rail = has(/roof rail/i), fog = has(/fog l/i); if (fog?.length) c.fog = fog.includes('standard'); if (full?.length || sun?.length) c.roofGlass = full.includes('standard') ? 'full' : sun.includes('standard') ? 'half' : ''; if (rail?.length) c.rails = rail.includes('standard'); c.checked = deep.checked || base.checked; return c;
  }

  function open(x) {
    const called = p => p.id === 'power' && x.car().fuel === 'Electric' ? 'Motor' : p.id === 'cargo' && x.car().type === 'Truck' ? 'Bed' : p.name;
    const { $, esc } = x, box = $('sheet'), dots = $('dots');
    // Not named at the car: its size has a button of its own, and paints are chosen on the first screen.
    const UNNAMED = ['size', 'outside', 'underneath']; let at = null, every = false, query = '', rows = [];
    const U = () => x.units(), show = (v, kind) => v == null ? null : kind === 'usd' ? usd(v) : kind === 'len' ? U().len(v) : kind === 'vol' ? U().vol(v) : kind === 'lb' ? U().lb(v) : kind === 'dist' ? U().dist(v) : kind === 'mpg' ? U().mpg(v) : kind === 'kwh' ? U().kwh(v) : kind === 'hp' ? v + ' hp' : kind === 'ft' ? v + ' lb-ft' : kind === 'gal' ? U().tank ? U().tank(v) : v + ' gallons' : kind === 'stars' ? v + ' of 5 stars' : kind === 'drive' ? (F.DRIVE[v] || v) : String(v);
    const UNIT = { in: 'len', inches: 'len', 'cu ft': 'vol', lb: 'lb', lbs: 'lb', mpg: 'mpg', mi: 'dist', miles: 'dist', $: 'usd', USD: 'usd', hp: 'hp', 'lb-ft': 'ft', gal: 'gal', gallons: 'gal' };
    const say = (v, unit) => typeof v !== 'number' ? v === true ? 'Yes' : v === false ? 'No' : String(v) : UNIT[unit] ? show(v, UNIT[unit]) : v.toLocaleString('en-US') + (unit ? ' ' + unit : '');
    const site = s => { try { const u = new URL(s); return u.protocol === 'https:' ? `<a href="${esc(s)}">${esc(u.hostname.replace('www.', ''))}</a>` : ''; } catch { return ''; } };

    // Every fact about this car, each filed under a part: { part, name, value, plain, src, by }
    function facts(c) {
      const deep = x.deep(c.id), out = [], where = id => deep?.sources?.find(s => s.id === id)?.url;
      if (deep) {
        const trims = deep.trims.filter(t => t.country !== 'CA'), id = c.version, label = t => `${t.name} ${t.drive || ''}`.trim();
        const kin = deep.trims.filter(t => t.country !== 'CA' && t.powertrain === deep.trims.find(t => t.id === id)?.powertrain), urls = r => (r.src || []).map(where).filter(Boolean), HAS = { standard: 'Included', option: 'Costs extra', none: 'Not on this version' }, ASK = 'Not confirmed';
        // A value missing for this version means nobody confirmed it. One that no sister version has either is left out.
        const file = (r, values, word) => { const told = value(r, c), row = told == null && c.twin && BODY.test(r.key) ? c.base[LIKE[r.key] || r.key] : null, v = told ?? row; if (v == null && !kin.some(t => pickFor(values, t.id) != null)) return; const by = trims.map(t => [label(t), pickFor(values, t.id)]).filter(p => p[1] != null); out.push({ part: partOf(r), name: r.label || r.name, value: v == null ? ASK : word(v), plain: r.plain, note: r.note, src: row != null ? [c.base.src].flat() : urls(r), by: new Set(by.map(p => String(p[1]))).size > 1 ? by.map(p => [p[0], word(p[1])]) : null, ...(r.name && { feature: true, has: v ?? 'ask' }) }); };
        for (const s of deep.specs || []) file(s, s.values, v => say(v, s.unit));
        for (const f of deep.features || []) file(f, f.trims, v => HAS[v] || v);
        const add = (part, name, value, r, more) => out.push({ part, name, value, plain: r.plain, note: r.note, src: urls(r), ...more }), mine = r => !r.trims || r.trims.includes(id), plus = r => r.adds < 0 ? `${usd(-r.adds)} less` : r.adds ? `Adds ${usd(r.adds)}${r.addsMax ? ` to ${usd(r.addsMax)}` : ''}` : r.adds === null ? 'Price not confirmed' : 'Included';
        const lay = deep.layout?.find?.(mine); if (lay) add('power', 'Motor at the back wheels', lay.rearMotor ? 'Yes' : 'No', lay); if (lay?.battery) add('power', 'Where the battery sits', { floor: 'Under the floor', 'under-rear-seat': 'Under the back seat', cargo: 'Under the cargo floor' }[lay.battery] || lay.battery, { ...lay, plain: '' });
        for (const w of deep.wheels || []) if (mine(w) || w.optionOn?.includes(id)) add('wheels', w.name, mine(w) ? 'Included' : plus(w), { ...w, plain: w.tire ? `Tire size ${w.tire}.` : '' }, { feature: true, has: mine(w) ? 'standard' : 'option' });
        for (const s of (deep.safety || []).filter(mine)) { if (s.source === 'NHTSA') for (const [k, n, p] of [['overall', 'Government overall rating', s.plain], ['frontal', 'Front crash test', 'How well the front seats are protected in a head-on crash.'], ['side', 'Side crash test', 'Protection when another car hits the side.'], ['rollover', 'Rollover test', 'How likely the car is to tip over.']]) add('safety', n, s[k] == null ? 'Not rated yet' : `${s[k]} of ${s.max} stars`, { ...s, plain: p }); if (s.ratings) for (const [k, v] of Object.entries(s.ratings)) add('safety', `${s.source}: ${k.toLowerCase()}`, v, s); if (s.award) add('safety', `${s.source} award`, s.award, s); }
        const usa = r => r.country !== 'CA';
        for (const w of (deep.warranty || []).filter(usa)) add('ownership', `Warranty: ${w.name.toLowerCase()}`, [w.years && `${w.years} year${w.years > 1 ? 's' : ''}`, w.miles ? `${w.miles.toLocaleString('en-US')} miles` : 'any mileage'].filter(Boolean).join(' or '), w);
        for (const p of (deep.packages || []).filter(r => usa(r) && mine(r))) add('ownership', p.name, plus(p), { ...p, plain: p.includes.length ? `Includes ${p.includes.map(s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s).join(', ')}.` : p.note ? '' : 'What it includes isn’t confirmed.' }, { feature: true, has: 'option' });
        for (const p of (deep.colors || []).filter(r => usa(r) && mine(r))) add('outside', p.name, plus(p), { ...p, note: [p.addsNote && `Price from ${p.addsNote.replace(' price', '')}.`, p.note].filter(Boolean).join(' ') }, { feature: true, has: p.adds ? 'option' : p.adds === null ? 'ask' : 'standard', paint: true });
        for (const r of (deep.recalls || []).filter(usa)) add('safety', `Recalls, ${r.year}${r.powertrain ? ' ' + r.powertrain : ''} models`, r.campaign ? 'Recall ' + r.campaign : 'None found', r);
      }
      for (const p of PARTS) for (const [n, key, kind, plain] of p.fields) { if (c[key] == null || c[key] === '' || (deep && !['price', 'dest'].includes(key))) continue; out.push({ part: p.id, name: n, value: show(c[key], kind), plain, src: key === 'dest' ? [c.destSrc] : /^warranty/.test(key) ? [c.warrantySrc] : key === 'stars' ? ['https://www.nhtsa.gov/ratings'] : key === 'iihs' ? ['https://www.iihs.org/ratings'] : c.src }); }
      if (!deep?.recalls) out.push({ part: 'safety', name: 'Recalls', value: x.recalls(c), plain: 'A recall is a free repair for a known fault. It covers some cars of a model, not all.', src: ['https://www.nhtsa.gov/recalls'] });
      return out;
    }
    const live = () => PARTS.filter(p => rows.some(r => r.part === p.id) || (p.id === 'versions' && x.deep(x.car().id))), part = id => PARTS.find(p => p.id === id);
    const line = (r, i) => `<details class="fact${r.has === 'none' ? ' no' : ''}"><summary><span>${esc(r.name)}</span><b>${r.has ? `<i class="has-${r.has}" aria-hidden="true"></i>` : ''}${esc(r.value)}</b></summary><div>${r.plain ? `<p>${esc(r.plain)}</p>` : ''}${r.note ? `<p>${esc(r.note)}</p>` : ''}${r.by ? `<dl>${r.by.map(([n, v]) => `<div><dt>${esc(n)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}<p class="from">${[...new Set(r.src || [])].map(site).filter(Boolean).join(', ') || 'Source page not recorded yet'}, checked ${esc(F.day(x.car().checked) || 'December 2026')}</p></div></details>`;
    function bar(p, c) {
      const key = typeof p.bar === 'function' ? p.bar(c) : p.bar; if (!key || c[key] == null) return ''; const l = [c, ...F.mates(c, x.cars()).filter(o => !(key === 'cargo' && F.cargoRow(o) !== F.cargoRow(c)))].map(o => o[key]).filter(v => typeof v === 'number').sort((a, b) => a - b); if (l.length < 4 || l[0] === l.at(-1)) return '';
      const kind = { len: 'len', legR: 'len', clearance: 'len', cargo: 'vol', tow: 'lb', hp: 'hp', mpg: 'mpg', range: 'dist' }[key], lo = Math.min(l[0], c[key]), hi = Math.max(l.at(-1), c[key]), mid = l[l.length >> 1], k = v => ((v - lo) / (hi - lo) * 100).toFixed(1);
      return `<div class="scale" role="img" aria-label="${esc(`${show(c[key], kind)}. The ${l.length} ${F.KINDS[c.type] || 'cars'} here run from ${show(lo, kind)} to ${show(hi, kind)}, and the middle one is ${show(mid, kind)}.`)}"><div><u style="left:${k(mid)}%"></u><i style="transform:translate(calc(${k(c[key])}cqi - 50%),-50%)"></i></div><p><span>${show(lo, kind)}</span><span>${show(hi, kind)}</span></p><p>The line marks the middle of ${l.length} ${F.KINDS[c.type] || 'cars'} here: ${show(mid, kind)}</p></div>`;
    }
    // Things to choose: the paint, the version, and the color of the seats.
    function choices(p, c) {
      const deep = x.deep(c.id); if (!deep) return ''; const t = l => globalThis.Versions.called(l), north = globalThis.Versions.canada(deep);
      if (p.id === 'versions') return `<ul class="vers">${deep.trims.filter(v => v.country !== 'CA').map(v => `<li><button type="button" id="ver-${esc(v.id)}" data-version="${esc(v.id)}" aria-pressed="${v.id === c.version}"><b>${esc(t(v))}</b><b>${usd(v.price)}</b><span>${esc(v.adds || '')}</span></button></li>`).join('')}</ul>${north.list.length ? `<h4>In Canada, in Canadian dollars${north.full ? ', with delivery and fees' : ''}</h4>${north.list.map(v => line({ name: t(v), value: 'C' + usd(north.price(v)), plain: v.adds, note: north.full ? '' : v.dest ? `Delivery and fees add C${usd(v.dest)}.` : 'Delivery comes on top. The charge isn’t published.', src: (v.src || []).map(s => deep.sources.find(o => o.id === s)?.url) })).join('')}` : ''}`;
      if (p.id === 'front-seats') { const l = x.seats(c); if (l.length) return `<div class="cloths" role="group" aria-label="Seat material and color">${l.map((s, i) => `<button type="button" id="seat${i}" data-seat="${i}" aria-pressed="${x.seat(c) === i}"><i style="background:${esc(s.hex)}"></i><span>${esc(s.name)}</span></button>`).join('')}</div><p class="paintName">Seat colors are matched by eye.</p>`; } return '';
    }
    // The part's own picture, from this version's figures.
    function picture(p, c) {
      const deep = x.deep(c.id), spec = k => { const s = deep?.specs?.find(s => s.key === k), v = s && value(s, c); return typeof v === 'number' ? v : null; };
      return Panels.draw(p.id, { c, U: U(), rows: rows.filter(r => r.part === p.id), cars: x.cars(), kind: F.KINDS[c.type] || 'cars', paints: x.paints(c), mile: p.id === 'ownership' ? x.mile(c) : null, spec, about: k => deep?.specs?.find(s => s.key === k)?.note || '', know: (k, v) => deep ? spec(k) : v });
    }
    const heading = (p, c) => p.big?.(c, U(), x) || null;

    // Which trim the facts are for, and a way to change it.
    function trims(c) {
      const l = x.deep(c.id)?.trims?.filter(t => t.country !== 'CA') || [];
      return l.length > 1 ? `<select id="exTrim" aria-label="Trim">${l.map(t => `<option value="${esc(t.id)}"${t.id === c.version ? ' selected' : ''}>${esc(`${F.name(c)} ${t.name} ${t.drive || ''}`.trim())}, ${usd(t.price)}</option>`).join('')}</select>` : `<p class="paintName">${esc(`${F.name(c)} ${c.trim}`)}, ${usd(c.price)}</p>`;
    }
    function draw() {
      rows = facts(x.car()); dots.innerHTML = live().filter(q => q.at && !UNNAMED.includes(q.id)).map(q => `<button type="button" class="dot off" data-part="${q.id}" data-dot="${q.id}" aria-label="${esc(`${called(q)}: show the facts`)}" tabindex="-1"><i></i><u></u><span>${called(q)}</span></button>`).join(''); x.hall()?.set({}); if (at) body();
    }
    function body() {
      const c = x.car(), p = part(at), list = live(), next = list[(list.findIndex(q => q.id === at) + 1) % list.length], b = heading(p, c), q = query.trim().toLowerCase(), order = l => [...l].sort((m, n) => (m.has === 'none') - (n.has === 'none') || (m.has === 'ask') - (n.has === 'ask') || (m.has === 'option') - (n.has === 'option'));
      const hits = q.length > 1 ? rows.filter(r => q.split(/\s+/).every(w => `${r.name} ${r.plain || ''} ${r.value} ${part(r.part)?.name || ''}`.toLowerCase().includes(w))) : null, photo = x.photo(p.id), title = t => `<h2 id="exName" tabindex="-1">${t}</h2>`;
      const group = l => { const s = l.filter(r => !r.feature), f = order(l.filter(r => r.feature)); return s.map(line).join('') + (f.length && s.length ? '<h3>Features</h3>' : '') + f.map(line).join(''); }, all = `<button type="button" class="btn" data-every="1">Every spec</button>`;
      $('exBody').innerHTML = hits ? title(hits.length ? 'Found' : 'Nothing found') + (hits.length ? hits.slice(0, 40).map(r => `<div class="hit"><button type="button" class="num" data-part="${r.part}">${esc(part(r.part)?.name || '')}</button>${line(r)}</div>`).join('') : '<p class="plain">We don’t have that spec yet.</p>')
        : every ? title('Every spec') + trims(c) + list.map(g => `<section><h3><button type="button" data-part="${g.id}">${called(g)}</button></h3>${group(rows.filter(r => r.part === g.id))}</section>`).join('')
        : `${photo ? `<img class="shot" src="${esc(photo.wide)}" alt="${esc(photo.alt || '')}" width="1760" height="1100">` : ''}${title(called(p))}${trims(c)}${b ? `<p class="huge${b[0].length > 9 ? ' wide' : ''}">${esc(b[0])}</p>${b[1] ? `<p class="unit">${esc(b[1] + (b[2] ? `. ${b[2]}` : ''))}</p>` : ''}` : ''}<p class="plain">${esc(p.id === 'safety' && helpers() || p.plain?.(c, U(), x) || '')}</p>${picture(p, c)}${p.id === 'power' ? '' : bar(p, c)}${choices(p, c)}${group(rows.filter(r => r.part === at))}<div class="acts"><button type="button" class="btn main" data-part="${next.id}">Next: ${called(next)}</button>${all}</div>`;
    }
    // Opens the sheet at a part, or turns it to another one.
    // 'every' opens it with all the specs of all parts below one another.
    function go(id) { const all = id === 'every'; if (!all && !part(id)) return; at = all ? PARTS[0].id : id; every = all; query = $('exFind').value = ''; draw(); raise(); x.moved(all ? undefined : id); }
    function raise() { if (!box.open) box.showModal(); box.scrollTop = 0; $('exName')?.focus({ preventScroll: true }); }
    box.addEventListener('close', () => { at = null; x.moved(); });

    $('exFind').addEventListener('input', e => { query = e.target.value; body(); });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.version) x.trim(b.dataset.version); else if (b?.dataset.seat) x.pickSeat(+b.dataset.seat); else if (b?.dataset.every) { every = true; body(); raise(); } });
    box.addEventListener('change', e => { if (e.target.id === 'exTrim') x.trim(e.target.value); });

    // On the first view a part is named when the mouse comes near it, or all of them after a tap on "Name the parts". The name stands above the roof at the end of a thin line, so no words cover the car.
    let mouse = null, close = null, seen = [], roof = 0; const stage = $('stage'), REACH = 84, LOW = ['wheels', 'lights', 'underneath', 'towing'];
    function place(project, it, eye, alone) {
      const pts = it?.car.points, W = stage.clientWidth, off = !alone || !pts || !!at; dots.hidden = off; seen = []; if (off) { name(); return; }
      const o = it.car.root.position; roof = project(o.x, it.car.H, o.z)[1] - 26;
      for (const d of dots.children) {
        const key = d.dataset.dot, k = pts[key] || extra(key, it.car); if (!k) continue;
        const [[a, b, c], [n, m, l]] = k, X = a + o.x, Z = c + o.z, [px, py, ok] = project(X, b, Z); if (ok && (eye.x - X) * n + (eye.y - b) * m + (eye.z - Z) * l > .1 && px > 12 && px < W - 12 && py > 60) seen.push({ d, px, py, foot: LOW.includes(key) ? project(X + n * .3, 0, Z + l * .3)[1] + 20 : 0 });
      }
      name();
    }
    function name() {
      const W = stage.clientWidth, every = $('hall').classList.contains('named'); let best = REACH; close = null;
      if (mouse) for (const s of seen) { const r = Math.hypot(s.px - mouse[0], s.py - mouse[1]); if (r < best) { best = r; close = s.d; } }
      for (const d of dots.children) if (!seen.some(s => s.d === d)) d.className = 'dot off';
      // High parts are named above the roof, low ones under the car. Names never share a place, and no line runs through another name.
      const above = [], below = []; for (const { d, px, py, foot } of seen.sort((p, q) => p.px - q.px)) {
        const taken = foot ? below : above;
        const w = d.w ||= d.lastElementChild.offsetWidth, l = Math.min(W - w - 10, Math.max(10, px - w / 2)), r = l + w; let up = d === close ? 0 : -1;
        if (every) { up = [0, 1, 2, 3, 4, 5].find(n => taken.every(t => t.up === n ? l > t.r + 12 || r < t.l - 12 : t.up < n ? px < t.l - 6 || px > t.r + 6 : t.px < l - 6 || t.px > r + 6)) ?? -1; if (up >= 0) taken.push({ l, r, px, up }); }
        d.className = `dot${up >= 0 ? ' near' : ''}${foot ? ' low' : ''}`; d.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; d.style.setProperty('--h', Math.max(16, (foot ? foot - py : py - Math.min(roof, py - 30)) + Math.max(0, up) * 30).toFixed(1) + 'px'); d.style.setProperty('--x', (l + w / 2 - px).toFixed(1) + 'px');
      }
      stage.style.cursor = close ? 'pointer' : '';
    }
    // A click near a part, without dragging, opens it.
    let down = null; stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = stage.getBoundingClientRect(); mouse = e.buttons ? null : [e.clientX - b.left, e.clientY - b.top]; name(); }); stage.addEventListener('pointerleave', () => { mouse = null; name(); });
    stage.addEventListener('pointerdown', e => { down = close && [e.clientX, e.clientY, close]; }); addEventListener('pointerup', e => { const [px, py, d] = down || []; down = null; if (d && Math.hypot(e.clientX - px, e.clientY - py) < 6) d.click(); });
    const extra = (key, car) => key === 'fuel' ? [[car.L * .3, car.H * .52, car.W * .49], [.1, .1, 1]] : key === 'towing' ? [[car.L / 2, car.H * .27, 0], [1, .1, 0]] : null;
    // The short version of a part: the headline and one sentence. The trunk also gets a box that stretches when the seats fold, because that is the answer.
    function brief(id) {
      const c = x.car(), p = part(id); if (!p) return null; rows = facts(c); const b = heading(p, c); if (!b || !rows.some(r => r.part === id)) return null;
      const safe = id === 'safety' && helpers();
      return { id, name: called(p), big: b, picture: picture(p, c), load: id === 'cargo' ? `<a class="btn" href="fit/#${c.id}">Load it with your things</a>` : '', answer: id === 'cargo' && c.cargoMax ? Panels.trunk(c, U()) : '', line: [b[2], safe].filter(Boolean).join(' ') || p.line?.(c, U(), x) || p.plain?.(c, U(), x) || rows.find(r => r.part === id && r.value === b[0])?.plain || '' };
    }
    // One single figure as a headline, with the part of the car whose sheet it stands in.
    function figure(key) { const c = x.car(), s = x.deep(c.id)?.specs?.find(s => s.key === key), v = s && value(s, c); return typeof v === 'number' ? { part: s.part, big: [`${v} ${s.unit}`, s.label.toLowerCase()], line: s.plain || '' } : null; }
    // What this version helps you with, in a sentence: up to two driver aids that come with it.
    function helpers() {
      const has = re => rows.some(r => r.part === 'safety' && r.feature && r.has === 'standard' && re.test(r.name)), l = [[/emergency brak|collision brak|collision mitigation|pre-collision/i, 'can brake by itself'], [/blind/i, 'watches your blind spots'], [/lane/i, 'helps you stay in your lane'], [/(adaptive|radar|smart|distance).*cruise/i, 'keeps its distance on the highway']].filter(([re]) => has(re)).slice(0, 2).map(t => t[1]); return l.length ? `It ${l.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : '';
    }
    return { brief, figure, name, go, draw, place, get part() { return at; } };
  }
  return { open, variant, PARTS };
})();
