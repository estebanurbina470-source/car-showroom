// What a new car really costs each month: one number for the person asking, the four parts it is made of, and what makes it exact or brings it down.
// tools/monthly-page.mjs writes the first words with `view` and the parts below. In the browser `open` changes them in place. The answers stay on the device (Facts.keep), and every other page counts with them.
globalThis.Monthly = (() => {
  const F = Facts, { usd } = F, { BASE } = F, esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), say = s => F.whole(esc(s).replace(/&#39;/g, '’')), and = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '';
  const site = u => /^https:\/\//.test(u || '') ? `<a href="${esc(u)}">${esc(new URL(u).hostname.replace('www.', ''))}</a>` : '', from = l => { const s = [...new Set([l].flat().map(site).filter(Boolean))]; return s.length ? ` <span class="mo-src">Source: ${and(s)}</span>` : ''; }, signed = (n, rest = '') => n ? `${n > 0 ? '+' : '−'}${usd(Math.abs(n))}${rest}` : 'The same';
  const TERMS = [36, 48, 60, 72, 84], KEYS = ['loan', 'insurance', 'fuel', 'upkeep'], OLDEST = 75, MILES = [5000, 7500, 10000, 12000, 15000, 18000, 20000, 25000, 30000];
  // What an insurer and a lender would show here one day. Nobody works with us yet, so these are made up: a share of our own estimate, and points on the average rate. Every one of them says that it is an example.
  const QUOTES = [['Insurer A', .88], ['Insurer B', .96], ['Insurer C', 1.07]], RATES = [['Lender A', -.9], ['Lender B', -.3], ['Lender C', .4]];
  // How people call their credit, best first, beside the scores that the average rates are given for (data/states.json).
  const CREDIT = ['excellent', 'good', 'fair', 'poor', 'very poor'];

  // D: the page's data. cars: [{ id, make, model, dest, v: [[address, name, price, mpg, kWh, city mpg, weight, which of k]], k: [what the versions share: fuel, the figures of owning one, sources] }]
  // The version a car starts with: the one on its cards all over the site, so the number is the same.
  const usual = b => (b.v.find(r => r[0] === b.on) || b.v[0])[0];
  const car = (D, id, v) => { const b = D.cars.find(c => c.id === id) || D.cars[0], r = b.v.find(r => r[0] === v) || b.v[0]; return { ...b.k[r[7] || 0], id: b.id, make: b.make, model: b.model, dest: b.dest, destSrc: b.destSrc, version: r[0], trim: r[1], price: r[2], mpg: r[3] || undefined, kwh: r[4] || undefined, city: r[5], weight: r[6], b }; };
  const state = (D, name) => Object.values(D.states).find(s => s.n === name), called = c => `${c.make} ${c.model}`;
  // What someone's age and state do to the insurance, against a 40-year-old and the whole country. Between two ages of the table we take what lies between them.
  const aged = (D, n) => { const l = D.ages, i = l.findIndex(r => r[0] >= n); if (i < 1) return l.at(i)[1]; const [x, p] = l[i - 1], [y, q] = l[i]; return p + (q - p) * (n - x) / (y - x); };
  const risk = (D, a) => +((a.place ? state(D, a.place).i[0] : 1) * (a.age ? aged(D, a.age) : 1)).toFixed(3);
  // Sales tax on a new car, on its price and the delivery charge. `open`: a local tax comes on top that nobody has confirmed for cars. dollars is null where it can't be worked out (D.C. goes by the weight and the city mileage).
  function taxed(s, c) {
    const sum = c.price + (c.dest || 0); let d;
    if (s.dc) { const w = c.weight, m = Math.floor(c.city || 0), row = w < 3500 ? 0 : w < 5000 ? 1 : 2, col = c.kwh ? 5 : m <= 20 ? 0 : m <= 25 ? 1 : m <= 30 ? 2 : m < 40 ? 3 : 4; if (!w || !c.kwh && !m) return { dollars: null, low: sum * .01, high: sum * .11 }; d = sum * s.dc[row][col] / 100; }
    else d = sum * (s.over && sum > s.over[0] ? s.over[1] : s.t) / 100 + Math.min(sum, s.first || sum) * (s.l || 0) / 100 + (s.extra || 0) + (s.add || 0);
    if (s.max) d = Math.min(d, s.max); if (s.min) d = Math.max(d, s.min); d = Math.round(d); return { dollars: d, rate: +(d / sum * 100).toFixed(6), open: s.l === null };
  }
  // Someone's numbers for one car: where the sales tax goes into the loan, it is this car's own.
  const taxFor = (D, a, c) => { const st = a.tax != null && a.place && state(D, a.place), t = st && taxed(st, c); return t ? { ...a, tax: t.dollars ? t.rate : null } : a; };
  // The same in words.
  function taxSay(s, t, c) {
    const at = F.inPlace(s.n), quiet = /^(Utah|Washington|Virginia)$/.test(s.n) || s.over && c.price < s.over[0] - 5000, rule = quiet || !s.rule ? '' : s.rule, trade = s.td && !s.max && !/trade-in/.test(rule) ? ' A trade-in lowers it.' : '';
    if (t.dollars == null) return `The tax in ${at} goes by the car’s weight and its city mileage, from 1% to 11% of the price. We don’t have both for this version.`;
    if (!t.dollars) return t.open ? `${s.n} has no state sales tax. Some of its towns charge one, and we couldn’t confirm how much.` : `${s.n} has no sales tax.`;
    if (s.dc) return `About ${usd(t.dollars)} tax in ${at}, which goes by the car’s weight and its city mileage.`;
    if (/^(No sales tax|A one-time|A highway|5% )/.test(rule)) return `About ${usd(t.dollars)} in ${at}. ${rule}${trade}`;
    const local = t.open ? ` The state takes ${s.t}%. Local taxes come on top, and we couldn’t confirm how much they add.` : s.first ? ` The state takes ${s.t}%. ${s.note}` : s.l ? ` The state takes ${s.t}%, and local taxes add ${s.l}% on average.` : rule.startsWith('Above') ? '' : ` It is ${s.t}% of the price and the delivery charge.`;
    return `About ${usd(t.dollars)} sales tax in ${at}.${local}${rule ? ` ${rule}` : ''}${trade}`;
  }

  // Everything the page says for one version and one person. s: { id, v, a: their numbers (Facts.mine), ex: { ins, loan }: which example they are trying on }
  function view(D, s) {
    const c = car(D, s.id, s.v), { b } = c, st = s.a.place && state(D, s.a.place), t = st && taxed(st, c), a = F.forCar(taxFor(D, s.a, c), c), est = F.insured(c, { ...a, insurance: null }), quote = a.insurance, ex = s.ex || {};
    const mine = a.apr, now = { ...a, insurance: ex.ins != null && est != null ? Math.round(est * QUOTES[ex.ins][1]) : quote, apr: ex.loan != null ? +(mine + RATES[ex.loan][1]).toFixed(2) : mine }, m = F.month(c, now), k = F.cost(c, now), start = F.month(c, BASE), part = (o, key) => o.parts.find(p => p[0] === key)?.[2] ?? null, volt = !!c.kwh, power = volt ? 'charging' : c.diesel ? 'diesel' : 'gas';
    const tier = D.loans.findIndex(l => l[2] === mine), usual = mine === D.average, rest = m.all - (part(m, 'loan') || 0), away = m.all - start.all, sums = n => F.month(c, { ...now, ...n }).all, dry = m.missing.includes(power), bare = m.missing.filter(k => k !== power), before = dry ? `, before ${power}` : '', only = bare.length ? `${['Loan', !bare.includes('insurance') && 'insurance', !dry && power, !bare.includes('upkeep') && 'upkeep'].filter(Boolean).join(' and ')} only` : '';
    const fake = [ex.ins != null && 'insurance quote', ex.loan != null && 'loan rate'].filter(Boolean), real = [ex.ins == null && quote != null && 'insurance quote', ex.loan == null && !usual && tier < 0 && 'loan rate'].filter(Boolean);
    const kept = { years: 5 }, why = key => F.why(c, kept, key, null, now), lo = st && !st.ok && est != null ? [1, 2].map(i => usd(est / st.i[0] * st.i[i] / 12)) : null, year = b.year ? `${b.year} ` : '';
    const rows = {
      loan: { t: k.drive <= now.down ? 'Your down payment covers the whole car.' : `${usd(c.price)}${c.dest ? ` plus ${usd(c.dest)} delivery` : ''}${k.tax ? ` and ${usd(k.tax)} sales tax` : ''}, ${now.down ? `less ${usd(now.down)} down` : 'with nothing down'}, over ${now.months} months at ${now.apr}%, ${ex.loan != null ? 'an example' : usual ? 'the average for a new car' : tier >= 0 ? `the average for a score of ${D.loans[tier][0]} to ${D.loans[tier][1]}` : 'your own rate'}. Interest adds ${usd(k.interest)} in all.${c.dest == null ? ' The delivery charge isn’t published yet, so it isn’t in here.' : ''}`, s: ex.loan == null && (usual || tier >= 0) ? 'https://www.experian.com/blogs/ask-experian/average-car-loan-interest-rates-by-credit-score/' : null },
      insurance: est == null && quote == null ? { t: 'Nobody has published what this one costs to insure yet.' } : ex.ins != null ? { t: `An example, not a real offer. Our own estimate is ${usd(est / 12)} a month.` } : quote != null ? { t: `Your own quote, ${usd(quote)} a year.${est != null ? ` Our estimate was ${usd(est / 12)} a month.` : ''}` } : { t: `${why('insurance')[0]}${lo ? ` For ${F.inPlace(st.n)} the sources are far apart: from ${lo[0]} to ${lo[1]} a month.` : ''}`, s: [c.own.insuranceSrc || D.insSrc, a.place && D.sources[st.is?.[1] || 'naic']?.[1]] },
      fuel: dry ? { t: `No official ${volt ? 'range test' : c.diesel ? 'mileage' : 'gas mileage'} for this version yet, so ${power} isn’t in the number.` } : { t: `${why('fuel')[0]}${b.epa && !volt ? ` The mileage is the EPA’s rating${now.gas === BASE.gas ? ', and the gas price is what the US government expects for 2027' : ''}.` : !volt && now.gas === BASE.gas ? ' The gas price is what the US government expects for 2027.' : ''}`, s: why('fuel')[1] },
      upkeep: c.own?.upkeep == null ? { t: 'Nobody has published what this one costs to keep yet.' } : { t: why('upkeep')[0].replace(/ Older cars usually need more, .*$/, ' Older cars usually need more.'), s: why('upkeep')[1] },
    };
    const taxIn = s.a.tax != null, down = Math.min(now.down, k.drive), day = down + (taxIn ? 0 : t?.dollars || 0), into = t?.dollars ? sums({ tax: t.rate }) - sums({ tax: null }) : 0;
    return {
      c, b, m, a: now, start, away, fake, real, dry, only, rest, tier, usual, taxIn, into, st, t, est, quote,
      n: usd(m.all), whole: `${called(c)} ${c.trim}`, sum: Object.fromEntries(KEYS.map(k => [k, part(m, k)])), none: Object.fromEntries(KEYS.map(k => [k, k === 'fuel' ? 'Not published yet' : 'Not known yet'])), fuel: power[0].toUpperCase() + power.slice(1),
      told: `${only ? `${only}. ${and(bare)[0].toUpperCase() + and(bare).slice(1)} ${bare.length > 1 ? 'aren’t' : 'isn’t'} known yet.` : `Loan, insurance${dry ? ` and upkeep, before ${power}` : `, ${power} and upkeep`}.`} ${fake.length ? `With an example ${and(fake)}, which ${fake.length > 1 ? 'aren’t' : 'isn’t'} real.` : real.length ? `With your own ${and(real)}.` : 'Our estimate.'}`,
      diff: [away && `${usd(Math.abs(away))} ${away > 0 ? 'more' : 'less'} than with the numbers we start from.`, !taxIn && t?.dollars && `Sales tax, about ${usd(t.dollars)}, comes on the day you buy.`].filter(Boolean).join(' ') || 'Tap a word to make it yours.',
      rows, after: k.drive <= now.down ? '' : `Once the loan is paid off, after ${now.months} months, it drops to about ${usd(rest)} a month${before}.`,
      day: usd(day), dayT: `${down ? `Your down payment${taxIn ? '.' : t?.dollars ? ' and the tax.' : '.'}` : taxIn || !t?.dollars ? 'Nothing down.' : 'The tax.'} ${st ? taxSay(st, t, c) : taxIn ? `Sales tax at your own ${+(+s.a.tax).toFixed(2)}% is in the loan.` : 'Sales tax comes on top. Say where you live to see it.'}${taxIn && t?.dollars ? ' It is in the loan now.' : ''}`, dayS: st ? st.s.slice(0, 2).map(k => D.sources[k][1]) : null,
      short: `${usd(m.all)} a month${before}`,
    };
  }

  // What someone says about themselves: the words that stand in the sentence, and all that can stand there. Each is a list of the browser's own, laid over its word.
  function answers(D, v, s) {
    const { a } = v, base = s.a, metric = base.metric, miles = metric ? [8000, 12000, 15000, 19300, 25000, 30000, 35000, 40000, 50000].map(n => n === 19300 ? BASE.miles : Math.round(n / 1.609)) : MILES, far = n => F.far(n, metric), own = base.apr !== D.average && v.tier < 0;
    return {
      age: { now: base.age ?? 40, say: `${base.age ?? 40}`, all: Array.from({ length: OLDEST - 15 }, (_, i) => [i + 16, i + 16 === OLDEST ? `${OLDEST} or older` : `${i + 16}`]) },
      place: { now: base.place ?? '', say: base.place ? F.inPlace(base.place) : 'any state', all: [['', 'Any state (US average)'], ...Object.values(D.states).map(s => s.n).sort().map(n => [n, n])] },
      credit: { now: own ? 'own' : base.apr, say: own ? `a ${base.apr}% loan offer` : `${v.tier < 0 ? 'average' : CREDIT[v.tier]} credit`, all: [...(own ? [['own', `My own rate, ${base.apr}%`]] : []), [D.average, `Average credit, ${D.average}%`], ...D.loans.map((l, i) => [l[2], `${CREDIT[i][0].toUpperCase() + CREDIT[i].slice(1)} credit (${l[0]} to ${l[1]}), ${l[2]}%`])] },
      miles: { now: base.miles, say: far(base.miles), all: [...new Set([...miles, base.miles])].sort((x, y) => x - y).map(n => [n, far(n)]) },
    };
  }
  const list = (l, now) => l.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(now) ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const word = (id, what, x, more = '') => `<span class="mo-w${more}"><b id="moB-${id}">${esc(x.say)}</b><select id="moS-${id}" aria-label="${esc(what)}">${list(x.all, x.now)}</select></span>`;
  const sentence = (D, v, s) => { const w = answers(D, v, s); return `I’m ${word('age', 'Your age', w.age)}, live in ${word('place', 'Your state', w.place)}, have ${word('credit', 'Your credit', w.credit)} and drive ${word('miles', 'How far you drive in a year', w.miles)} a year.`; };
  // The bar on which the car stands: four parts, as wide as their share. A part that isn't known has none.
  const bar = v => KEYS.map(k => `<i data-k="${k}" style="flex-grow:${v.sum[k] || 0}"${v.sum[k] ? '' : ' hidden'}></i>`).join('');

  // What would bring it down: what it changes, by how much, and what it asks in return. a: the numbers it would leave (or v: another version).
  function lower(D, s, w) {
    const { c, b, a, m } = w, base = s.a, out = [], sum = (n, o = c) => F.month(o, { ...a, ...n }).all, k = F.cost(c, a), owed = k.drive - a.down, put = (key, t, d, more, to) => { if (d < -1) out.push({ key, t, d, more, to }); };
    if (owed > 2500) put('down', `Pay ${usd(2500)} more down`, sum({ down: a.down + 2500 }) - m.all, `${usd(a.down + 2500)} on the day you buy`, { down: base.down + 2500 });
    const next = TERMS.find(n => n > a.months); if (next && owed > 0) put('months', `Take ${next} months, not ${a.months}`, sum({ months: next }) - m.all, `and ${usd(F.cost(c, { ...a, months: next }).interest - k.interest)} more interest in all`, { months: next });
    const up = w.usual ? 0 : w.tier > 0 ? w.tier - 1 : -1; if (up >= 0 && s.ex?.loan == null && owed > 0) put('credit', `Have ${CREDIT[up]} credit first`, sum({ apr: D.loans[up][2] }) - m.all, `a score of ${D.loans[up][0]} or more, about\u00a0${D.loans[up][2]}%`, { apr: D.loans[up][2] });
    const less = [...MILES].reverse().find(n => n <= a.miles - 2000); if (less) put('miles', `Drive ${F.far(less, a.metric)}, not ${F.far(a.miles, a.metric).split(' ')[0]}`, sum({ miles: less }) - m.all, `less ${w.fuel.toLowerCase()} and upkeep`, { miles: less });
    const known = v => { const o = car(D, b.id, v), x = F.month(o, { ...taxFor(D, a, o), insurance: o.own === c.own ? a.insurance : null }); return x.missing.length > m.missing.length ? null : [o, x]; }, first = b.v[0][0] !== c.version && known(b.v[0][0]); if (first) put('first', `Take the ${first[0].trim}`, first[1].all - m.all, `the one with the lowest price, ${usd(first[0].price)}`, { v: first[0].version });
    const twin = !/ybrid|lectric/.test(c.fuel) && b.v.map(r => car(D, b.id, r[0])).find(o => /ybrid/.test(o.fuel)), h = twin && known(twin.version); if (h) put('hybrid', `Take the hybrid, the ${h[0].trim}`, h[1].all - m.all, `${usd(h[0].price)}, ${h[0].mpg} mpg`, { v: h[0].version });
    return out.sort((x, y) => (x.key === 'months') - (y.key === 'months') || x.d - y.d).slice(0, 5); // a longer loan lowers the month and raises what the car costs in all, so it stands last
  }
  const lowerHtml = l => l.length ? l.map(o => `<li><button type="button" data-do="${o.key}"><b>${say(o.t)}</b><span>${say(o.more)}</span><em>${signed(o.d)}</em></button></li>`).join('') : '<li class="none">This is about as low as it goes for this car.</li>';

  // What else costs about as much each month: of every car of its kind the best version that fits, and where its kind has few cars, others with the same body. The same person drives it, so their own numbers count, but not a quote that was given for this car.
  function others(D, s, w) {
    const { c, b, a, m } = w, room = Math.max(12, m.all * .015), sum = (o, r) => { const x = car(D, o.id, r[0]); return F.month(x, { ...taxFor(D, a, x), apr: s.a.apr, insurance: null }); };
    if (m.missing.length) return [];
    const kin = D.cars.filter(o => o !== b && o.kind === b.kind), more = kin.length > 2 ? [] : D.cars.filter(o => o !== b && !kin.includes(o) && o.type === b.type);
    return [...kin, ...more].map(o => { const l = o.v.map(r => [r, sum(o, r)]).filter(x => !x[1].missing.length), fits = l.filter(x => x[1].all <= m.all + room), best = fits.length ? fits.reduce((x, y) => y[0][2] > x[0][2] ? y : x) : l.sort((x, y) => x[1].all - y[1].all)[0]; return best && { o, r: best[0], n: best[1].all, d: best[1].all - m.all }; }).filter(Boolean).map((x, i) => { const far = Math.abs(x.d), like = !more.includes(x.o); return [x, far > m.all * (like ? .15 : .08) ? (like ? 20 : 40) + far : like ? far / m.all : 5 + i / 100]; }).sort((x, y) => x[1] - y[1]).slice(0, 4).map(x => x[0]);
  }
  const nearSay = (l, w) => l.every(x => Math.abs(x.d) <= w.m.all * .05) ? 'About the same each month' : 'Others like it';
  const othersHtml = (l, root) => l.map(({ o, r, n, d }) => `<li><a href="#${o.id}/${r[0]}"><span class="pic"><i style="${o.spot}">${pic(o, root, '(max-width:619px) 92vw, 30vw', ' loading="lazy"')}</i></span><b>${esc(called(o))}</b><span class="cash"><span>${esc(r[1])}, <strong>${usd(r[2])}</strong></span> <span>Monthly cost <strong>${usd(n)}</strong>${Math.abs(d) < 5 ? ', the same' : `, ${usd(Math.abs(d))}\u00a0${d > 0 ? 'more' : 'less'}`}</span></span></a></li>`).join('');
  const pic = (o, root, sizes, more = '') => { const at = `${root}pictures/cars/`; return `<img src="${at}${o.id}.webp"${o.big ? ` srcset="${at}${o.id}.webp 1100w, ${at}big/${o.id}.webp 2200w" sizes="${sizes}"` : ''} width="1100" height="630" alt="${more ? '' : esc(called(o))}"${more}>`; };

  // The example offers. Each is a choice, and tapping the one that is chosen lets it go.
  function offers(D, s, w) {
    const { c, a, m, est } = w, ex = s.ex || {}, pay = apr => Math.round(F.cost(c, { ...a, apr }).pay), was = pay(s.a.apr), one = (kind, i, name, big, small) => `<li><button type="button" aria-pressed="${ex[kind] === i}" data-ex="${kind}:${i}"><b>${name}</b><i>Example</i><strong>${big}</strong><span>${small}</span></button></li>`;
    return {
      ins: est == null ? '' : QUOTES.map(([n, f], i) => { const q = Math.round(est * f / 12); return one('ins', i, n, `${usd(q)} a month`, `${signed(q - Math.round(est / 12))} against our estimate`); }).join(''),
      loan: RATES.map(([n, d], i) => { const r = +(s.a.apr + d).toFixed(2); return one('loan', i, n, `${r}%`, `${signed(pay(r) - was, ' a month')}`); }).join(''),
    };
  }

  // --- In the browser ---
  function open(D, root = '../') {
    const $ = i => document.getElementById(i), told = new Map(), fresh = (id, html) => { const e = $(id); if (!e || told.get(id) === html) return; told.set(id, html); const had = e.contains(document.activeElement) && document.activeElement, own = b => b.dataset.ex || b.dataset.do || b.hash; e.innerHTML = html; if (had) { const l = [...e.querySelectorAll('button,a')]; (l.find(b => own(b) === own(had)) || l[0])?.focus({ preventScroll: true }); } }, put = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };
    const PLAN = 'goodmile.month', kept = () => { try { return JSON.parse(localStorage.getItem(PLAN)) || {}; } catch { return {}; } }, s = { id: '', v: '', a: F.mine(), ex: {}, when: ['now', 'soon', 'look'].includes(kept().when) ? kept().when : '' }, save = () => { try { localStorage.setItem(PLAN, JSON.stringify({ id: s.id, v: s.v, when: s.when })); } catch {} };
    let w = null, who = '', hush = 0;
    // The address names the car and its version. Without one it is the car someone looked at last, or else the one the page came with.
    let near_ = false; const planned = () => globalThis.Shortlist?.load().cars.find(c => c.id === s.id);
    function read() { const [, id, v, to] = location.hash.match(/^#([a-z0-9-]+)(?:\/([a-z0-9-]+))?(\/exact)?/) || [], b = D.cars.find(c => c.id === id), l = kept(); near_ = !!to; const c = b || D.cars.find(c => c.id === l.id) || D.cars[0]; s.id = c.id; s.v = c.v.some(r => r[0] === (b ? v : l.v)) ? b ? v : l.v : usual(c); const p = planned(); s.ex = p?.v === s.v ? { ...p.x } : {}; return !!b; }
    const settle = () => { s.a.ix = risk(D, s.a); s.a.tax = taxFor(D, s.a, car(D, s.id, s.v)).tax; };
    function draw() {
      settle(); w = view(D, s); const { b, c } = w, key = `${s.id}/${s.v}`;
      if (who.split('/')[0] !== s.id) { put('moB-car', called(b)); $('moS-car').value = s.id; $('moS-ver').innerHTML = b.v.map(r => `<option value="${r[0]}">${esc(r[1])}, ${usd(r[2])}</option>`).join(''); if (who) { const i = $('moPic'); i.style.cssText = b.spot; i.innerHTML = pic(b, root, '(max-width:899px) 92vw, 52vw'); } fresh('moBy', b.by); $('moCar').href = `${root}cars/${s.id}/`; put('moCar', `See the ${b.model}`); }
      if (who !== key) { put('moB-ver', c.trim); $('moS-ver').value = s.v; if (location.hash.slice(1) !== key) history.replaceState(null, '', `#${key}`); who = key; save(); }
      put('moN', w.n); put('moT', w.told); put('moD', w.diff); $('moBack').hidden = !w.fake.length && w.quote == null && !F.changed({ ...s.a, ins: {} }); for (const n of ['moBar', 'moKb']) for (const i of $(n).children) { const v = w.sum[i.dataset.k] || 0; i.hidden = !v; i.style.flexGrow = v; }
      for (const k of KEYS) { put(`moF-${k}`, w.sum[k] == null ? 'Not yet' : usd(w.sum[k])); put(`moR-${k}`, w.sum[k] == null ? w.none[k] : usd(w.sum[k])); for (const n of ['moF-', 'moR-']) $(n + k).classList.toggle('no', w.sum[k] == null); } for (const n of ['moG', 'moG2']) put(n, w.fuel);
      for (const k of KEYS) fresh(`moY-${k}`, say(w.rows[k].t) + from(w.rows[k].s)); put('moAfter', F.whole(w.after)); put('moDay', w.day); fresh('moDayT', say(w.dayT) + from(w.dayS)); const sw = $('moTax'); sw.hidden = !w.t?.dollars; sw.setAttribute('aria-checked', w.taxIn); put('moTaxN', w.into ? `+${usd(w.into)} a month` : '');
      const q = answers(D, w, s); for (const k of ['age', 'place', 'credit', 'miles']) { put(`moB-${k}`, q[k].say); const e = $(`moS-${k}`), l = list(q[k].all, q[k].now); if (told.get(e) !== l) { told.set(e, l); e.innerHTML = l; } e.value = q[k].now; }
      slide('moDown', s.a.down, usd(s.a.down)); if (c.kwh) slide('moPow', s.a.power, `${s.a.power}¢ a kWh`); else slide('moGas', s.a.gas, F.pump(s.a)); $('moGasL').hidden = !!c.kwh || w.dry; $('moPowL').hidden = !c.kwh; for (const b of $('moTerm').children) b.setAttribute('aria-pressed', +b.dataset.n === s.a.months);
      const o = offers(D, s, w); fresh('moInsL', o.ins); fresh('moLoanL', o.loan); put('moInsE', w.est == null ? 'Not known yet' : `${usd(w.est / 12)} a month`); put('moLoanE', `${s.a.apr}%`); field('moQ', w.quote == null ? '' : Math.round(w.quote / 12)); $('moQ').placeholder = w.est == null ? '' : Math.round(w.est / 12); field('moA', w.tier < 0 && !w.usual ? s.a.apr : ''); $('moA').placeholder = w.usual || w.tier >= 0 ? s.a.apr : D.average;
      const low = lower(D, s, w); s.low = low; fresh('moLow', lowerHtml(low)); const near = others(D, s, w); fresh('moNear', othersHtml(near, root)); put('moNearH', nearSay(near, w)); $('others').hidden = !near.length; for (const n of ['moKn']) put(n, w.n); put('moKv', w.whole); put('moKu', w.fake.length ? 'with an example' : w.only ? w.only.toLowerCase() : `a month${w.dry ? `, before ${w.fuel.toLowerCase()}` : ''}`);
      const p = planned(), same = p?.v === s.v && ['ins', 'loan'].every(k => p.x?.[k] === s.ex[k]); $('moSave').hidden = same; $('moPlan').hidden = !same; put('moSave', p ? 'Update my plan' : 'Save to my plan');
      for (const b of $('moWhen').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.when === s.when); order(); clearTimeout(hush); hush = setTimeout(() => put('moSay', `${w.whole}: ${w.short}.`), 700);
    }
    const slide = (id, v, t) => { const e = $(id); if (document.activeElement !== e || Math.abs(e.value - v) > (e.max - e.min) / 90) e.value = v; e.style.setProperty('--p', `${Math.min(100, Math.max(0, (v - e.min) / (e.max - e.min) * 100))}%`); e.setAttribute('aria-valuetext', t); put(`${id}O`, t); }, field = (id, v) => { const e = $(id); if (document.activeElement !== e) e.value = v; };
    // Someone who buys this month sees the offers first, someone who has time what brings it down, and someone who only looks the other cars. Nobody has to answer.
    const ORDER = { '': ['offers', 'lower', 'others'], now: ['offers', 'lower', 'others'], soon: ['lower', 'offers', 'others'], look: ['others', 'lower', 'offers'] };
    const order = () => { const box = $('turn'), l = ORDER[s.when]; if ([...box.children].map(e => e.id).join() !== l.join()) box.append(...l.map($)); }, change = o => { Object.assign(s.a, o); settle(); F.keep(s.a); draw(); document.dispatchEvent(new CustomEvent('numbers', { detail: s.a })); }, number = t => { const n = parseFloat(t.replace(/,(\d{1,2})$/, '.$1').replace(/[^\d.]/g, '')); return Number.isFinite(n) ? n : null; };
    const go = id => { const e = $(id); if (!e) return; e.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
    addEventListener('change', e => {
      const v = e.target.value; switch (e.target.id) {
        case 'moS-car': { const c = D.cars.find(c => c.id === v); s.id = v; s.v = usual(c); s.ex = {}; draw(); break; } case 'moS-ver': s.v = v; draw(); break;
        case 'moS-age': change({ age: +v === 40 ? null : +v }); break; case 'moS-place': change({ place: v || null, tax: v ? s.a.tax : null }); break; case 'moS-credit': if (v !== 'own') { s.ex.loan = undefined; change({ apr: +v }); } break; case 'moS-miles': change({ miles: F.held(+v, 'miles') }); break;
      }
    });
    addEventListener('input', e => {
      const n = e.target.type === 'range' ? +e.target.value : 0; switch (e.target.id) {
        case 'moDown': change({ down: Math.round(n / 500) * 500 }); break; case 'moGas': change({ gas: Math.round(n * 20) / 20 }); break; case 'moPow': change({ power: Math.round(n) }); break;
        case 'moQ': { const q = number(e.target.value), key = F.key(w.c); s.ex.ins = undefined; if (q) s.a.ins[key] = F.held(q * 12, 'ins'); else delete s.a.ins[key]; change({}); break; } case 'moA': { const r = number(e.target.value); s.ex.loan = undefined; change({ apr: r == null ? D.average : F.held(r, 'apr') }); break; }
      }
    });
    addEventListener('click', e => {
      const b = e.target.closest('button,a'); if (!b) return; const { n, ex, when } = b.dataset;
      if (b.id === 'moSave') { if (Shortlist.keep(s.id, called(w.b), s.v, s.ex)) { draw(); $('moPlan').focus({ preventScroll: true }); } } else if (b.dataset.go) { e.preventDefault(); go(b.dataset.go); if (b.dataset.field) $(b.dataset.field).focus({ preventScroll: true }); } else if (b.closest('#moTerm')) change({ months: +n }); else if (ex) { const [k, i] = ex.split(':'); s.ex[k] = s.ex[k] === +i ? undefined : +i; draw(); } else if (when) { s.when = s.when === when ? '' : when; save(); draw(); }
      else if (b.dataset.do) { const o = s.low.find(o => o.key === b.dataset.do); if (o?.to.v) { s.v = o.to.v; draw(); } else if (o) change(o.to); } else if (b.id === 'moTax') change({ tax: s.a.tax == null ? w.t.rate : null });
      else if (b.id === 'moBack') { const { years, metric, ins } = s.a; delete ins[F.key(w.c)]; s.ex = {}; Object.assign(s.a, BASE, { years, metric, ins }); change({}); } else if (b.closest('#moNear')) { e.preventDefault(); const [id, v] = b.hash.slice(1).split('/'); Object.assign(s, { id, v, ex: {} }); draw(); scrollTo({ top: 0, behavior: 'instant' }); $('moS-car').focus({ preventScroll: true }); }
    });
    const land = () => { if (near_) landOn($('exact')); }; addEventListener('hashchange', () => { if (read()) { draw(); land(); } }); addEventListener('pageshow', e => { if (e.persisted) { s.a = F.mine(); draw(); } });
    // The number goes along at the top of the screen once the large one has left it.
    const strip = $('moKeep'); new IntersectionObserver(l => { const e = l.at(-1), on = !e.isIntersecting && e.boundingClientRect.top < 0; if (strip.hidden === on) { strip.hidden = !on; document.dispatchEvent(new Event('look')); } }).observe($('moH'));
    read(); who = ''; const was = $('moPic').dataset.car; if (s.id === was) who = `${was}/`; draw(); if (s.id !== was) { const b = D.cars.find(c => c.id === s.id); $('moPic').style.cssText = b.spot; $('moPic').innerHTML = pic(b, root, '(max-width:899px) 92vw, 52vw'); } land();
    return { state: s, draw, get view() { return w; } };
  }
  return { car, state, risk, taxed, taxSay, view, answers, sentence, word, bar, lower, lowerHtml, others, othersHtml, nearSay, offers, pic, open, called, usual, KEYS, TERMS, QUOTES, RATES, CREDIT, say, from };
})();
