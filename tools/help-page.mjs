// "Help me choose": the page of the guide that asks a few questions and names a car. js/help.js picks the cars and runs the page, css/help.css is its look.
// Every version of every car goes along with its price, so all-wheel drive, a hybrid or heated seats are priced as the version that has them.
export function helpPage(kit) {
  const { F, V, CARS, MEDIA, SITE, deep: DEEP, esc, name, short, page, some, verdicts, spoken, brands, finds } = kit, E = globalThis.Explore, root = '../';
  const KINDS = { AWD: 1, '4WD': 4 }, WISH = ['warm', 'gate', 'glass', 'camera'], at = (v, id) => v && typeof v === 'object' ? v[id] ?? v.all : v;
  const got = (d, re, t) => { const l = (d.features || []).filter(f => re.test(f.name)).map(f => at(f.trims, t.id)); return l.includes('standard') ? 's' : l.length && l.every(Boolean) ? 'n' : '?'; };
  // `x` are the wishes a version has as standard, `q` the ones nobody has confirmed.
  function versions(c) {
    const d = DEEP[c.id], base = c.base || c, own = d && V.match(d, base), row = (o, t, more) => ({ i: t?.id || '', n: t ? V.called(t) : c.trim, p: o.price, a: t?.drive ? KINDS[t.drive] || 0 : /Four/.test(o.drive) ? 4 : /All/.test(o.drive) ? 1 : 0, f: o.fuel, m: o.mpg, k: o.kwh, r: o.range, w: o.tow ?? (F.tows(o).no ? 0 : null), s: o.seats, l: o.legR, g: o.clear, x: [], q: [], ...more });
    const wishes = t => { const x = [], q = [], put = (k, s) => s === 's' ? x.push(k) : s === '?' && q.push(k); for (const k of WISH) put(k, { standard: 's', option: 'n', none: 'n' }[V.WISHES[k][2](d, t)] || '?'); put('blind', got(d, /^Blind spot monitor/, t)); put('cruise', got(d, /^Adaptive cruise/, t)); return { x, q }; }, unsure = { q: [...WISH, 'blind', 'cruise'] };
    if (!d) return [row(c, null, unsure)];
    // A pickup whose file prices a smaller cab stands for its four-door versions only, the ones the builder knows a price for.
    if (!own) return [row(c, null, unsure), ...c.pulls.filter(t => t.price !== c.price).map(t => { const v = V.sale(d).find(v => t.name.startsWith(V.called(v))); return row({ ...c, price: t.price, tow: t.tow }, null, { n: t.name, a: KINDS[v?.drive] || 0, ...(v ? wishes(v) : unsure) }); })];
    return V.sale(d).filter(t => c.type !== 'Truck' || V.cab(t) === V.cab(own)).map(t => row(E.variant(base, d, t.id), t, wishes(t)));
  }
  const lean = c => {
    const v = verdicts[c.id], g = v?.pick?.US;
    return { ...Object.fromEntries('id make model year type fuel price dest stars legF headF cargo cargoMid len awdUnpriced cell ends high backSeat'.split(' ').filter(k => c[k] != null).map(k => [k, c[k]])), ...(F.cargoRow(c) === 3 && { note: 'third row' }), ...Object.fromEntries(['own', 'ownHybrid'].filter(k => c[k]).map(k => [k, { left: { 5: c[k].left?.[5] }, insurance: c[k].insurance, upkeep: c[k].upkeep, worn: c[k].worn }])), ...(MEDIA[c.id]?.big && { big: 1 }), ...(c.tests?.hybrid && { backHybrid: c.tests.hybrid.ratings['Front crash, moderate overlap'] || '' }), vers: versions(c),
      ...(v && { say: v.short, ...(spoken(c).short !== v.short && { sayGas: spoken(c).short }), but: v.drawbacks.slice(0, 2) }), ...(g && { pick: { id: g.trim, n: g.name, why: g.why } }) };
  };
  const cars = CARS.map(lean), n = CARS.length, rows = Math.ceil(n / 6), first = globalThis.Help.ASK[0];
  const body = `<section class="h-top" id="top"><div class="h-talk">${finds(root, 'help/')}<div id="talk" aria-live="polite"><h1 id="say" tabindex="-1">Let’s find your car.</h1><p class="sub" id="ask">${esc(first.q)}</p><p class="lead" id="more" hidden></p></div>
<div class="h-opts${kit.tapped ? ' pics who' : ''}" id="opts" role="group" aria-labelledby="ask">${first.set.map(([k, t], i) => kit.tapped ? `<button type="button" data-v="${k}" style="--x:${i % 2 * 100}%;--y:${Math.floor(i / 2) * 100}%"><span>${esc(t)}</span></button>` : `<button type="button" data-v="${k}">${esc(t)}</button>`).join('')}</div>
<form class="h-form" id="form"><label for="text" id="textL">Or say it in your own words</label><div><input id="text" maxlength="300" autocomplete="off" enterkeyhint="send" placeholder="Two kids, a dog, snow, under $40,000"><button>Send</button></div></form>
<p class="h-note" id="by">Fixed rules pick the cars, not AI.</p><p class="h-note" id="ai"${kit.tapped ? '' : ' hidden'}>${kit.tapped || ''}</p></div>
<div class="h-side"><div class="h-lot" id="lot"><div class="h-bar"><p class="h-count" id="count" role="status"><b>${n}</b> cars to start with</p><button type="button" id="every" aria-controls="cars" aria-expanded="false" hidden>Show all ${n}</button></div><ul id="cars" style="--rows:${rows}">${cars.map(c => `<li><button type="button" data-car="${c.id}" aria-label="${esc(name(c))}" style="--c:${c.cell % 6};--r:${Math.floor(c.cell / 6) / (rows - 1)}"></button><span aria-hidden="true">${esc(short(c))}</span></li>`).join('')}</ul><p class="h-why" id="why" role="status">Tap a car to see if it still fits.</p></div><a class="h-first" id="first" hidden></a></div>
<div class="h-said" id="said" role="group" aria-label="Your answers" hidden></div></section>
<section class="who" id="for"><div class="open"><h2>Or start with who it’s for.</h2><p class="sub">Each list ranks all ${n} cars.</p></div>${kit.who(root)}</section>
<section class="sec tint" id="picks" hidden><div class="open"><h2 id="picksH">Your best matches</h2><p class="sub" id="picksP"></p><div class="tabs" id="sort" role="group" aria-label="What comes first"></div></div><ol class="h-picks" id="list"></ol><p class="acts" id="acts"></p><div id="near" hidden><h3>Just missed</h3><ul class="h-near" id="nearly"></ul></div></section>
<section class="sec" id="rules" hidden><div class="open"><h2>What we looked for</h2><p class="sub">Switch off what doesn’t matter to you.</p></div><div data-fold="rules"><h3 class="tap" data-head>Our rules and how we count</h3><div class="rest"><div class="b-rules" id="ticks" role="group" aria-label="Rules"></div><div id="left"></div><p class="note" id="how"></p></div></div></section>
<noscript><section class="sec"><p class="lead">This page needs JavaScript. Our <a href="${root}best/">lists for each kind of buyer</a> work without it.</p></section></noscript>`;
  return page({ path: 'help/', title: 'Help me choose a car', about: `Answer a few questions and see which of ${n} new cars fits you: the best match, what is wrong with it, which trim to get and what it costs to own.`, styles: ['look', 'parts', 'who', 'help'], body,
    scripts: `<script type="application/json" id="data">${JSON.stringify({ cars, brands, some: some.replace('{{root}}', root), site: SITE.name, ...(kit.tapped && { scenes: 1 }) }).replace(/</g, '\\u003c')}</script>${['facts', 'best', 'ask', 'help'].map(f => `<script src="${root}js/${f}.js"></script>`).join('')}` });
}
