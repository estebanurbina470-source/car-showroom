// Which version of a car to buy. People tap what they want, and the cheapest version that has all of it comes up.
// The first half is shared with tools/build-pages.mjs, which writes the same price table on the car's own page.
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

  // 'standard', 'option' (costs extra), 'none', or undefined where nobody has confirmed it.
  const has = re => (d, t) => { const l = (d.features || []).filter(f => re.test(f.name)).map(f => at(f.trims, t.id)); return ['standard', 'option'].find(s => l.includes(s)) || (l.length && l.every(s => s === 'none') ? 'none' : undefined); };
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
    screen: [d => `${wide(d)}-inch screen`, d => `a ${wide(d)}-inch screen`, (d, t) => reach(spec(d, t, 'screen'), wide(d))],
    charge: [() => 'Wireless charging', () => 'wireless charging', has(/^Wireless phone charging/)],
    dirt: [() => 'Dirt-road tires', () => 'dirt-road tires', has(/^All-terrain/)],
  };
  // Only wishes that tell the versions apart.
  const wishes = d => Object.keys(WISHES).filter(k => { const l = sale(d).map(t => WISHES[k][2](d, t)); return l.includes('standard') && l.some(s => s !== 'standard'); });

  // Every version, cheapest first, with what it offers of each wish. `hit` has it all, `near` misses the least, `extra` is cheaper but charges for some of it.
  function find(d, want) {
    const MISS = { standard: 0, option: .25, none: 1 }, all = sale(d).map(t => ({ t, got: want.map(k => WISHES[k][2](d, t)) })), lacks = r => r.got.reduce((n, s) => n + (MISS[s] ?? .5), 0), hit = all.find(r => !lacks(r));
    return { all, hit, near: [...all].sort((a, b) => lacks(a) - lacks(b) || a.t.price - b.t.price)[0], extra: hit && all.find(r => r.t.price < hit.t.price && r.got.every(s => s === 'standard' || s === 'option')) };
  }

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
  const and = l => l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`, low = s => /^[A-Z][a-z]/.test(s) && !/^(JBL|Apple)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
  const links = (d, src) => [...new Map((src || []).map(k => d.sources.find(s => s.id === k)?.url).filter(Boolean).map(u => [new URL(u).hostname.replace('www.', ''), u]))];

  // What a link asks for, such as `awd.warm` or `us-xse`: the wishes in it, and the version it names or the cheapest one that has them all.
  function told(d, s) { const l = s.split('.'), want = l.filter(k => wishes(d).includes(k)), r = find(d, want); return { want, id: l.find(k => sale(d).some(t => t.id === k)) || (want.length ? (r.hit || r.near).t.id : null) }; }

  // The part of the showroom page. x: { $, esc, car, deep, units, want, pay, money, use, changed }
  function open(x) {
    const { $, esc } = x, box = $('which'); let was = '';
    const answer = (d, r, c, U) => {
      const want = x.want().filter(k => wishes(d).includes(k)), words = s => want.filter((k, i) => r.now.got[i] === s).map(k => WISHES[k][1](d, U)), t = r.now.t, first = r.all[0].t, more = t.price - first.price;
      if (!want.length) return more ? `${usd(more)} more than the ${called(first)}, the cheapest one.` : `The cheapest ${short(c)}.`;
      if (t === r.hit?.t) return `The cheapest ${short(c)} ${r.all.some(o => o.t.price < t.price && o.got.includes(undefined) && !o.got.includes('none')) ? 'we can confirm ' : ''}with ${and(want.map(k => WISHES[k][1](d, U)))}.${r.extra ? ` The ${called(r.extra.t)} starts at ${usd(r.extra.t.price)}, but charges extra for ${and(want.filter((k, i) => r.extra.got[i] === 'option').map(k => WISHES[k][1](d, U)))}.` : ''}`;
      const no = words('none'), pays = words('option'), unsure = words(undefined), said = [no.length && `doesn’t have ${and(no)}`, pays.length && `charges extra for ${and(pays)}`].filter(Boolean).join(' and '), close = !r.hit && t === r.near.t;
      return `${close ? no.length ? `No ${short(c)} has all of that. This one comes closest.` : 'This one comes closest.' : ''} ${said ? `It ${said}.` : !unsure.length ? `It has all of that, for ${usd(t.price - r.hit.t.price)} more than the ${called(r.hit.t)}.` : ''} ${unsure.length ? `Nobody has confirmed ${and(unsure)} on it yet.` : ''}`.trim();
    };
    function draw() {
      const c = x.car(), d = c && x.deep(c.id); box.hidden = !d; document.querySelectorAll('[data-go=which]').forEach(b => { b.hidden = !d; }); if (!d) return;
      const U = x.units(), ks = wishes(d), want = x.want().filter(k => ks.includes(k)), r = find(d, want), T = table(d), state = o => o.got.every(s => s === 'standard') ? '' : o.got.includes('none') ? 'no' : o.got.includes(undefined) ? 'ask' : 'pay'; r.now = r.all.find(o => o.t.id === c.version) || r.all[0];
      const t = r.now.t, first = r.all[0].t, g = gains(d, t, first, U), m = x.money(), list = (l, n) => `<ul>${l.slice(0, n).map(s => `<li>${esc(s)}</li>`).join('')}</ul>${l.length > n ? `<details><summary>${l.length - n} more</summary><ul>${l.slice(n).map(s => `<li>${esc(s)}</li>`).join('')}</ul></details>` : ''}`;
      $('whichH').textContent = `Which ${short(c)}?`; $('whichP').textContent = `${r.all.length} trims, from ${usd(first.price)} to ${usd(r.all.at(-1).t.price)}.`;
      $('wants').innerHTML = ks.map(k => `<button type="button" id="want-${k}" data-want="${k}" aria-pressed="${want.includes(k)}">${esc(WISHES[k][0](d, U))}</button>`).join('');
      const cell = (v, i) => { if (!v) return '<td></td>'; const o = r.all.find(o => o.t === v), s = want.length ? state(o) : ''; return `<td data-k="${esc(T.cols[i])}"><button type="button" id="ver-${esc(v.id)}" data-trim="${esc(v.id)}" data-s="${s}" aria-pressed="${v === t}" aria-label="${esc(`${called(v)}, ${usd(v.price)}${{ no: ', does not have everything you picked', pay: ', charges extra for some of it', ask: ', not all of it is confirmed' }[s] || ''}`)}">${usd(v.price)}${{ pay: '<i>+</i>', ask: '<i>?</i>' }[s] || ''}</button></td>`; };
      const wide = T.cols.length > 4 || T.cols.length > 3 && T.rows.some(o => /\S{9}/.test(o.name)); $('lineup').toggleAttribute('data-many', wide); // On a phone each price then says what it is for, and the name stands above
      $('lineup').innerHTML = `<thead><tr><td></td>${T.cols.map(k => `<th scope="col">${esc(k).replace(/^\S+/, '<span>$&</span>')}</th>`).join('')}</tr></thead><tbody>${T.rows.map(o => `<tr><th scope="row">${esc(o.name)}</th>${o.cells.map(cell).join('')}</tr>`).join('')}</tbody>`;
      const seen = new Set(want.length ? r.all.map(state) : []); $('whichKey').textContent = [seen.has('pay') && '+ Some of it costs extra.', seen.has('ask') && '? Not all of it is confirmed.'].filter(Boolean).join(' ');
      const said = answer(d, r, c, U), fresh = (el, html, key) => { const old = el.dataset.v; el.innerHTML = html; el.dataset.v = key; if (old && old !== key) { el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh'); } };
      fresh($('verdict'), `<p>${esc(said)}</p><h3>${esc(called(t))}</h3><p class="cash"><b>${usd(t.price)}</b> before delivery, about ${usd(x.pay({ ...c, price: t.price, dest: t.dest ?? c.dest }))} a month</p>`, t.id + said);
      fresh($('mine'), (t === first ? `<div class="gets"><div data-fold="mine"><h4 data-head>In every ${esc(short(c))}</h4><div class="rest">${list(common(d), 8)}</div></div></div>` : `<div class="gets"><div data-fold="mine"><h4 data-head>You get, over the ${esc(called(first))}</h4><div class="rest">${list(g.get, 8)}</div></div>${g.lose.length ? `<div data-fold="lose"><h4 data-head>You give up</h4><div class="rest">${list(g.lose, 4)}</div></div>` : ''}</div>`) +
        (g.extra.length ? `<p class="soft">Costs extra on this one: ${esc(and(g.extra.map(low)))}.</p>` : '') + `<p class="acts"><a class="btn main" href="cars/${c.id}/trims/">Every spec, trim by trim</a><button type="button" class="btn" data-go="money">What it costs to own</button></p>`, t.id);
      $('whichN').innerHTML = Facts.whole(`${c.twin ? `The car above is the ${esc(c.trim)}, ${usd(c.price)}. The list gives each trim’s lowest price, which can be with a smaller cab. ` : ''}${c.cabOf ? `The car above and its sizes are the ${esc(c.cabOf)}. ` : ''}${loose(d) ? 'We don’t have the price of every cab and drive yet. ' : ''}${long(d) ? `${long(d)} ` : ''}Monthly: price and delivery${m.tax ? ', your sales tax' : ''}, ${usd(m.down)} down, ${m.months} months at ${m.apr}%. ${m.tax ? 'Insurance' : 'Tax and insurance'} not included. Checked ${esc(Facts.day(d.checked))}. Source: ${links(d, t.src).map(([h, u]) => `<a href="${esc(u)}">${esc(h)}</a>`).join(', ')}`);
      glide(); document.dispatchEvent(new Event('folds'));
    }
    // One dark marker slides to the version on show.
    function glide() { const on = $('lineup').querySelector('[aria-pressed=true]'), g = $('glide'); if (!on || !box.offsetWidth) return; const a = on.getBoundingClientRect(), b = g.parentNode.getBoundingClientRect(), key = [a.left - b.left, a.top - b.top, a.width, a.height].map(Math.round).join(); if (key === was) return; const [l, t, w, h] = key.split(','); g.style.transitionDuration = was ? '' : '0s'; g.style.cssText += `;width:${w}px;height:${h}px;transform:translate(${l}px,${t}px)`; was = key; }
    new ResizeObserver(() => { was = ''; glide(); }).observe($('lineup'));
    box.addEventListener('click', e => {
      const b = e.target.closest('button'), k = b?.dataset.want, v = b?.dataset.trim, c = x.car(), d = c && x.deep(c.id); if (!d || !(k || v)) return;
      if (k) { const l = x.want(), w = l.includes(k) ? l.filter(o => o !== k) : [...l, k]; x.wish(w); const mine = w.filter(o => wishes(d).includes(o)), r = find(d, mine); x.use(c.id, (r.hit || r.near).t.id); } else x.use(c.id, v);
      $(b.id)?.focus({ preventScroll: true });
    });
    return { draw };
  }
  return { canada, north, sale, match, like, loose, pulls, cab, shape, body, bare, long, called, line, table, split, gains, common, find, wishes, WISHES, rank, and, links, told, open };
})();
