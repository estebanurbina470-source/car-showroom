// A car's trims: what they are called and cost, how they stand in a table, what each one adds and what people can ask of them.
// tools/build-pages.mjs writes the car pages with it (tools/which.mjs, tools/trims-page.mjs), and the showroom names and sorts its trims with it.
globalThis.Versions = (() => {
  const { usd, short, LEAD } = Facts, at = (v, id) => v && typeof v === 'object' ? v[id] ?? v.all : v;
  const sale = d => d.trims.filter(t => t.country !== 'CA' && t.price).sort((a, b) => a.price - b.price);
  // Canadian prices are published in three ways: with delivery and dealer fees in them, with those named on their own, or without a word about them.
  // When one trim of a car is only known with everything in it, all of them are shown that way, so the trims can be held against each other.
  function canada(d) {
    const l = d.trims.filter(t => t.country === 'CA' && t.price), all = t => t.feesIncluded ? t.price : t.dest ? t.price + t.dest : null, full = l.some(t => t.feesIncluded) && l.every(all), price = t => full ? all(t) : t.price;
    return { list: [...l].sort((a, b) => price(a) - price(b)), full, known: l.some(t => t.dest), price, all };
  }
  // The cheapest Canadian price, for a row of data/cars.json or for one engine of it. Some files know only special versions so far, and say so: those would make the car look far dearer than it is.
  function north(d, year, fits = () => true) {
    const gaps = d.gaps || [], t = d.year === year && !gaps.some(g => /^Canadian prices of the regular versions/.test(g)) && canada(d).list.find(fits); if (!t) return null;
    return { priceCA: t.price, priceCASrc: d.sources.find(s => s.id === t.src[0]).url, priceCANote: `${gaps.some(g => /Canadian source gives no model year/.test(g)) ? '' : `${d.year} `}${called(t)}, ${t.feesIncluded ? 'delivery and fees included' : t.dest ? `plus C$${t.dest.toLocaleString('en-US')} delivery and fees` : 'plus delivery'}` };
  }
  // Which trim a row of data/cars.json stands for. None when the file prices another body, such as a pickup with a smaller cab.
  const match = (d, c) => { const l = sale(d).filter(t => t.price === c.price); return l.find(t => c.trim.startsWith(t.name)) || l[0]; };
  // The same trim with a smaller cab, for a pickup whose row is priced with a bigger one than its file. The row stands for that trim and keeps its own price and sizes.
  const like = (d, c) => match(d, c) ? undefined : sale(d).find(t => c.trim.startsWith(t.name + ' '));
  // The trim in a photograph ("2026 Explorer ST"), if it is one of those on sale: the longest name that stands there. -> { id, name, price: "from $54,675" }, or null where it is the one called `now`.
  const seen = (d, shows, now) => { const s = ` ${String(shows || '').replace(/\u2060/g, '').replace(/[(),\u00a0]/g, ' ')} `, l = sale(d).map(t => [t, t.name.replace(/ (Sedan|Hatchback)$/, '')]).filter(([, n]) => s.includes(` ${n} `)), n = l.reduce((b, [, n]) => n.length > b.length ? n : b, ''), same = l.filter(x => x[1] === n).map(([t]) => t); return n && n !== now?.replace(/ (Sedan|Hatchback)$/, '') ? { id: same[0].id, name: n, price: `${same.length > 1 ? 'from ' : ''}$${same[0].price.toLocaleString('en-US')}` } : null; };
  // A pickup's trim comes with several cabs, so the cab is part of what it is called.
  const cab = t => /cab|crew/i.test(t.body || '') ? t.body : '';
  // The body a trim comes in, where a car has more than one: a pickup's cab, two or four doors, sedan or hatchback, or the long one with three rows that Jeep and Tesla call L.
  const BODY = [/\b[24]-door\b/i, /\bhatchback\b/i, /^L (?=\S)/], shape = t => cab(t) || BODY.map(r => (r.exec(t.name) || [])[0]).find(Boolean) || '';
  const body = (d, t) => { const i = cab(t) ? -1 : BODY.findIndex(r => d.trims.some(o => r.test(o.name))), on = i >= 0 && BODY[i].test(t.name); return i < 0 ? cab(t) : i ? [['Sedan', 'Hatchback'], ['Two rows', 'Three rows']][i - 1][+on] : shape(t); };
  // The same trim in another body, or with the gas engine, has the same name once these words are gone.
  const bare = t => t.name.replace(/\b[24]-door\b|\b(sedan|hatchback|hybrid|plug-in)\b|^L (?=\S)/gi, '').replace(/\s+/g, ' ').trim();
  const long = d => sale(d).some(t => /^L \S/.test(t.name)) ? 'L means longer, with three rows.' : '';
  const called = t => [t.name, cab(t), !t.name.endsWith(t.drive) && t.drive].filter(Boolean).join(' '), line = t => [t.name.replace(/ plug-in$/i, ''), cab(t)].filter(Boolean).join(' '), plug = t => /plug/i.test(t.powertrain);
  const spec = (d, t, key) => at(d.specs?.find(s => s.key === key)?.values, t.id), most = (d, f) => Math.max(0, ...sale(d).map(t => f(t) || 0));

  // 'standard', 'option' (costs extra), 'none', or undefined where nobody has confirmed it. `re` says which features count, so that a page can find them in the car's own list.
  const has = re => Object.assign((d, t) => { const l = (d.features || []).filter(f => re.test(f.name)).map(f => at(f.trims, t.id)); return ['standard', 'option'].find(s => l.includes(s)) || (l.length && l.every(s => s === 'none') ? 'none' : undefined); }, { re });
  const reach = (v, top) => v == null ? undefined : v >= top ? 'standard' : 'none', four = d => sale(d).some(t => t.drive === '4WD'), tow = d => most(d, t => t.tow), wide = d => most(d, t => spec(d, t, 'screen'));
  // Some files price each trim with one way of driving only, and say so. There, a trim without four-wheel drive may still offer it.
  const loose = d => (d.gaps || []).some(g => /^prices? of .*(4WD|four-wheel drive|drive combination)/i.test(g)) || /\b4WD\b[^.]*\bcosts? more\b/.test(d.note || '');
  // Towing limits are worth sorting by only where most of the trims have one.
  const pulls = d => { const l = sale(d), n = l.filter(t => t.tow).length; return n === l.length || (!loose(d) && n >= l.length * .6); };
  // Each wish: its button, how it reads in a sentence, and what a version offers.
  const WISHES = {
    awd: [d => four(d) ? 'Four-wheel drive' : 'All-wheel drive', d => four(d) ? 'four-wheel drive' : 'all-wheel drive', (d, t) => /AWD|4WD/.test(t.drive) ? 'standard' : t.drive && !loose(d) ? 'none' : undefined],
    plug: [() => 'Plugs in at home', () => 'a plug', (d, t) => plug(t) ? 'standard' : 'none'],
    tow: [(d, U) => `Tows ${U.lb(tow(d))}`, (d, U) => `${U.lb(tow(d))} of towing`, (d, t) => pulls(d) ? reach(t.tow, tow(d)) : undefined],
    warm: [() => 'Heated front seats', () => 'heated front seats', has(/^Heated front seats/)],
    rear: [() => 'Heated back seats', () => 'heated back seats', has(/^Heated rear seats/)],
    cool: [() => 'Cooled front seats', () => 'cooled front seats', has(/^Cooled front seats/)],
    gate: [() => 'Power tailgate', () => 'a power tailgate', has(/tailgate$/)],
    glass: [() => 'Moonroof or glass roof', () => 'a moonroof or glass roof', has(/moonroof|glass roof/i)],
    camera: [() => '360-degree camera', () => 'a 360-degree camera', has(/^360-degree/)],
    screen: [d => `${wide(d)}-inch screen`, d => `${/^(8|11|18)/.test(wide(d)) ? 'an' : 'a'} ${wide(d)}-inch screen`, (d, t) => reach(spec(d, t, 'screen'), wide(d))],
    charge: [() => 'Wireless charging', () => 'wireless charging', has(/^Wireless phone charging/)],
    dirt: [() => 'Dirt-road tires', () => 'dirt-road tires', has(/^All-terrain/)],
  };
  // Only wishes that tell the versions apart.
  const wishes = d => Object.keys(WISHES).filter(k => { const l = sale(d).map(t => WISHES[k][2](d, t)); return l.includes('standard') && l.some(s => s !== 'standard'); });

  // The range as a table: one row per line, one column per way of driving. The engine of the cheapest one stands first, and under each engine two driven wheels come before four.
  function table(d) {
    const all = sale(d), kinds = new Set(all.filter(t => !plug(t)).map(t => t.powertrain)).size > 1, col = t => plug(t) ? 'Plug-in hybrid' : kinds ? `${t.powertrain[0].toUpperCase()}${t.powertrain.slice(1)}${t.drive ? ` ${t.drive}` : ', drive not confirmed'}` : { FWD: 'Front-wheel drive', RWD: 'Rear-wheel drive', AWD: 'All-wheel drive', '4WD': 'Four-wheel drive' }[t.drive] || 'Price';
    const engines = [...new Set(all.map(t => t.powertrain))], wheels = t => ['FWD', 'RWD', 'AWD', '4WD'].indexOf(t.drive) + 1 || 9;
    const cols = [...new Set([...all].sort((a, b) => engines.indexOf(a.powertrain) - engines.indexOf(b.powertrain) || wheels(a) - wheels(b)).map(col))]; return { cols, rows: [...new Set(all.map(line))].map(n => ({ name: n, adds: all.find(t => line(t) === n).adds, cells: cols.map(k => all.find(t => line(t) === n && col(t) === k)) })) };
  }
  // A range of seven rows or more is easier to read one kind at a time: by body where the car comes in several, or else by engine. `of` is the kind of a trim, `short` a row's name without the words the kind says already.
  // Null for a short range, and where many rows hold more than one kind: those are told apart by how they drive.
  const engine = t => plug(t) ? 'Plug-in' : /hybrid/i.test(t.powertrain) && !/mild/i.test(t.powertrain) ? 'Hybrid' : 'Gas';
  function split(d, { rows }) {
    if (rows.length < 7) return null;
    for (const [what, of, words] of [['Body', t => body(d, t), /\b[24]-door\b|\b(?:sedan|hatchback)\b|^L (?=\S)/gi], ['Engine', engine, /\b(?:plug-in )?hybrid\b|\bplug-in\b/gi]]) {
      const kinds = rows.map(r => [...new Set(r.cells.filter(Boolean).map(of))]), names = [...new Set(kinds.flat())]; if (names.length < 2 || names.includes('') || kinds.filter(k => k.length > 1).length > rows.length / 4) continue;
      return { what, names, of, short: r => r.name.replace(cab(r.cells.find(Boolean)), '').replace(words, '').replace(/\s+/g, ' ').trim() || r.name };
    }
    return null;
  }

  // The parts people ask about most come first.
  const FIRST = [/^Heated front/, /^Cooled front/, /^Heated rear/, /^Power driver seat/, /tailgate/, /glass roof|moonroof/i, /^360/, /^Wireless phone/, /premium sound/i, /^Parking sensors/, /^All-terrain/, /^Roof rails/, /^Tow hitch/, /^Blind spot/, /^Adaptive cruise/, /emergency braking$/, /^Wireless Apple/, /^Lane centering/, /^LED headlights/, /^Backup camera/, /dash cam/];
  const rank = f => (FIRST.findIndex(re => re.test(f.name)) + 1) || 99, names = l => l.sort((a, b) => rank(a) - rank(b)).map(f => f.name + (/active .*plan/i.test(f.note) ? ', with a paid plan' : ''));

  // What the extra money buys over another version, and what it takes away. Nothing unconfirmed is counted, and no difference too small to matter (Facts.LEAD).
  function gains(d, t, from, U) {
    const get = [], lose = [], not = (f, a, b) => { const x = f(a), y = f(b), unit = x.replace(/^[\d.,]+/, ''); return `${x}, not ${unit && y.endsWith(unit) ? y.slice(0, -unit.length) : y}`; }, both = (key, f, by = 0) => { const a = t[key] ?? spec(d, t, key), b = from[key] ?? spec(d, from, key); if (typeof a === 'number' && typeof b === 'number' && a !== b && Math.abs(a - b) > by - 1e-6) f(a, b); };
    if (t.drive !== from.drive && /AWD|4WD/.test(t.drive)) get.push(t.drive === '4WD' ? 'Four-wheel drive' : 'All-wheel drive'); if (t.evRange && !from.evRange) get.push(`About ${U.dist(t.evRange)} on electricity alone`); if (from.evRange) both('evRange', (a, b) => (a > b ? get : lose).push(`${/^electric/.test(t.powertrain) ? 'Range' : 'On electricity alone'}: ${not(U.dist, a, b)}`));
    both('tow', (a, b) => a > b ? get.push(`Tows ${not(U.lb, a, b)}`) : lose.push(`Towing: ${not(U.lb, a, b)}`), LEAD.tow); both('hp', (a, b) => (a > b ? get : lose).push(not(n => n + ' hp', a, b)), LEAD.hp);
    const more = (d.features || []).filter(f => at(f.trims, t.id) === 'standard' && ['none', 'option'].includes(at(f.trims, from.id))); get.push(...names(more.filter(f => f.name !== 'Power tailgate' || !more.some(o => /^Hands-free tailgate/.test(o.name)))));
    both('screen', (a, b) => a > b && get.push(not(n => n + '-inch screen', a, b))); both('clearance', (a, b) => a > b ? get.push(`Sits higher: ${not(U.len, a, b)}`) : lose.push(`Sits lower: ${not(U.len, a, b)}`), LEAD.clear); both('wheelIn', (a, b) => a > b && get.push(not(n => n + '-inch wheels', a, b)));
    both('mpg', (a, b) => (a < b ? lose : get).push(`Gas mileage: ${not(U.mpg, a, b)}`), LEAD.mpg); both('cargo', (a, b) => (a < b ? lose : get).push(`Trunk: ${not(U.vol, a, b)}`), LEAD.cargo);
    return { get, lose, extra: names((d.features || []).filter(f => at(f.trims, t.id) === 'option')) };
  }
  const common = d => names((d.features || []).filter(f => sale(d).every(t => at(f.trims, t.id) === 'standard')));
  const and = l => l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
  const links = (d, src) => [...new Map((src || []).map(k => d.sources.find(s => s.id === k)?.url).filter(Boolean).map(u => [new URL(u).hostname.replace('www.', ''), u]))];

  return { canada, north, sale, seen, match, like, loose, spec, pulls, cab, shape, body, bare, long, called, line, table, split, gains, common, wishes, WISHES, rank, and, links };
})();
