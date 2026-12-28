// What a car costs to own, with the visitor's own numbers in it: on the page of one car, on the pages about two and on compare/.
// tools/cost.mjs writes the first words with `view` and `fields`. In the browser `open` changes them in place, and keeps the numbers on the device for every other page (Facts.keep).
globalThis.Sums = (() => {
  const F = Facts, { usd, short } = F, YEARS = { 5: 'five', 7: 'seven', 10: 'ten' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), say = s => F.whole(esc(s).replace(/&#39;/g, '’'));
  const near$ = n => usd(Math.round(n / 100) * 100), up = t => t[0].toUpperCase() + t.slice(1), and = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '', site = u => /^https:\/\//.test(u || '') ? `<a href="${esc(u)}">${esc(new URL(u).hostname.replace('www.', ''))}</a>` : '';
  // The numbers behind a total. Miles and fuel are left out where nobody has published how much one of the cars uses, because then no sum has them.
  const fueled = (cars, a) => cars.every(c => F.fuelCost(c, a) != null), driven = (cars, a) => fueled(cars, a) ? [`${F.far(a.miles, a.metric)} a year`, cars.some(c => c.mpg) && `gas at ${F.pump(a)}`, cars.some(c => c.kwh) && `power at ${a.power}¢ per kWh`].filter(Boolean) : [], loaned = a => `a ${a.months}-month loan at ${a.apr}% with ${usd(a.down)} down`;
  // Where our own numbers come from.
  const START = { gas: 'https://www.eia.gov/outlooks/steo/', loan: 'https://www.experian.com/blogs/ask-experian/auto-loan-rates-financing/' }, link = (t, u) => `<a href="${u}">${t}</a>`;

  // cars: one or two rows of data/cars.json, or as much of them as the sums need. a: the numbers (Facts.mine). own: the source of the insurance figures. order: the parts as they stand now, so none of them jumps while someone types.
  function view(cars, a, own, order) {
    const many = cars.length > 1, [c] = cars, ks = cars.map(c => F.perMile(c, F.forCar(a, c), a.years)), ok = ks.every(Boolean), part = (k, key) => k.parts.find(p => p[0] === key), size = key => Math.max(...ks.map(k => part(k, key)?.[2] || 0));
    const keys = ok ? [...new Set(ks.flatMap(k => k.parts.map(p => p[0])))].sort(order ? (x, y) => (order.indexOf(x) + 1 || 99) - (order.indexOf(y) + 1 || 99) : (x, y) => size(y) - size(x)) : [], most = Math.max(...keys.map(size));
    // A part we had to estimate is striped. A quote of your own is not an estimate.
    const rough = (c, key) => F.GUESSED.includes(key) && !(key === 'insurance' && F.forCar(a, c).insurance != null), bar = (c, k, key) => `<span class="bar"><i${rough(c, key) ? ' class="rough"' : ''} style="transform:scaleX(${((part(k, key)?.[2] || 0) / most).toFixed(4)})"></i></span>`;
    const row = key => {
      const names = up([...new Set(ks.map(k => part(k, key)?.[1]).filter(Boolean))].join(' or ')); if (many) return `<li data-part="${key}"><span>${names}</span><div class="each">${cars.map((c, i) => `<small>${say(short(c))}</small>${bar(c, ks[i], key)}<b>${usd(part(ks[i], key)?.[2] || 0)}</b>`).join('')}</div></li>`;
      const [how, to] = F.why(c, ks[0], key, own, F.forCar(a, c)); return `<li data-part="${key}"><details><summary><span>${names}</span>${bar(c, ks[0], key)}<b>${usd(part(ks[0], key)[2])}</b></summary><p>${say(how)}${site(to) ? ` Source: ${site(to)}` : ''}</p></details></li>`;
    };
    const apart = ok && many ? ks[0].all - ks[1].all : 0, gap = cars.find((c, i) => !ks[i]), miss = gap && (gap.dest == null ? 'delivery charge' : F.fuelCost(gap, a) == null ? 'fuel use' : 'resale value'), what = F.costs(cars, a), loan = what[0];
    const LINES = [['Price before delivery', 'price'], ['Delivery charge', 'dest'], a.tax && ['Sales tax', 'tax'], ['Loan interest', 'interest'], [many ? 'Fuel or charging' : up(F.hasFuel(c) === 'charging' ? 'charging' : 'gas'), 'fuel'], ['Total over the loan', 'total'], [loan.fuel == null ? 'Each month' : `Each month, loan and ${many ? 'fuel' : F.hasFuel(c)}`, 'monthly']].filter(l => l && (many || l[1] !== 'fuel' || loan.fuel != null));
    return {
      ok, order: keys, rows: keys.map(row),
      h: !ok ? many ? 'What each costs to own' : 'What it costs to own' : !many ? `About ${near$(ks[0].all)} to own it for ${YEARS[a.years]} years` : Math.abs(apart) < F.LEAD.own ? 'They cost about the same to own' : `The ${short(cars[apart < 0 ? 0 : 1])} costs about ${near$(Math.abs(apart))} less to own`,
      p: !ok ? `${many ? `The ${short(gap)}’s` : 'Its'} ${miss} isn’t published yet.` : many ? `About ${near$(ks[0].all)} or ${near$(ks[1].all)} in ${YEARS[a.years]} years.` : `${/^\d/.test(c.trim) ? 'This one' : `The ${c.trim}`}, at ${a.metric ? `${F.cents(ks[0].all / ks[0].driven / 1.609)} a kilometer` : `${ks[0].text} a mile`}.`,
      foot: !ok ? '' : `${many ? `Counted over ${F.far(ks[0].driven, a.metric)}. ` : `We count ${F.far(ks[0].driven, a.metric)}, and selling it for about ${near$(ks[0].worth)} after ${YEARS[a.years]} years. `}Striped bars are estimates. Not counted: ${a.tax ? '' : 'sales tax, '}registration, parking and dealer fees.${many ? ' Each car’s own page shows how we work it out.' : ' Tap a part to see how we work it out.'}`,
      makes: ok ? `Over ${YEARS[a.years]} years that makes ${and(ks.map((k, i) => `<b>${near$(k.all)}</b>${many ? ` for the ${say(short(cars[i]))}` : ''}`))}.` : '',
      told: up(and(driven(cars, a)) || loaned(a)),
      from: `We start with ${fueled(cars, a) ? `the ${cars.some(c => c.mpg) ? cars.some(c => c.kwh) ? 'gas and power prices' : 'gas price' : 'power price'} the ${link('US government expects', START.gas)} for 2027 and ` : ''}the ${link('average loan rate', START.loan)} for a new car.${ok ? ` Insurance is what ${many ? 'each' : 'it'} costs on average.` : ''}`,
      loanT: many ? fueled(cars, a) ? 'The loan and fuel on their own' : 'The loan on its own' : loan.fuel == null ? `The loan on its own: about ${usd(loan.monthly)} a month` : `The loan and ${F.hasFuel(c)} on their own: about ${usd(loan.monthly)} a month`,
      loan: `<p>${say(`${ok ? 'This is what you pay each month, not what the car costs you. It leaves out what the car is still worth, insurance and upkeep, so its total is a different number from the one above.' : 'It leaves out insurance, upkeep and what the car will be worth later.'} With ${and([...driven(cars, a), loaned(a)])}.`)}</p>${many ? `<table class="t-two" role="table"><thead role="rowgroup"><tr role="row"><td></td>${cars.map(c => `<th scope="col" role="columnheader">${say(short(c))}</th>`).join('')}</tr></thead><tbody role="rowgroup">${LINES.map(([t, k]) => `<tr role="row"><th scope="row" role="rowheader">${t}</th>${what.map((x, i) => `<td role="cell">${x[k] == null ? F.absent(cars[i], x, k) : usd(x[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>` : `<dl class="tests">${LINES.map(([t, k]) => `<div><dt>${t}</dt><dd>${loan[k] == null ? 'No figure found' : usd(loan[k])}</dd></div>`).join('')}</dl>`}`,
    };
  }

  // "Your numbers": what each field is called and what stands around its number. A quote for the insurance belongs to one car (`ins:honda-cr-v`).
  // trims: [address, name] of each trim that can be picked, `at` the one on show.
  const list = (cars, a, f = fueled(cars, a)) => [f && ['miles', 'You drive', '', a.metric ? 'km a year' : 'miles a year'], f && cars.some(c => c.mpg) && ['gas', 'Gas', '$', a.metric ? 'a liter' : 'a gallon'], f && cars.some(c => c.kwh) && ['power', 'Power', '', '¢ a kWh'], ['down', 'Down payment', '$', ''], ['apr', 'Loan rate', '', '%'], ['months', 'Loan length', '', 'months'], ['tax', 'Sales tax', '', '%'], ...(cars.every(c => F.perMile(c, a)) ? cars : []).map(c => [`ins:${F.key(c)}`, cars.length > 1 ? `Insurance, ${short(c)}` : 'Insurance', '$', 'a year'])].filter(Boolean);
  const whole = n => (+n.toFixed(2)).toLocaleString('en-US');
  function shown(k, a, cars) { if (k === 'miles') return whole(Math.round(a.metric ? a.miles * 1.609 : a.miles)); if (k === 'gas') return (a.metric ? a.gas / 3.785 : a.gas).toFixed(2); if (k === 'tax') return a.tax ? whole(a.tax) : ''; if (k.startsWith('ins:')) { const id = k.slice(4); return whole(a.ins[id] ?? cars.find(c => F.key(c) === id).own.insurance); } return whole(a[k]); }
  const fields = (cars, a, trims, at) => `${trims?.length > 1 ? `<label class="y-all">Trim<span class="y-in"><select data-n="trim">${trims.map(([id, n]) => `<option value="${esc(id)}"${id === at ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></span></label>` : ''}${list(cars, a).map(([k, t, pre, post]) => `<label>${say(t)}<span class="y-in">${pre ? `<i>${pre}</i>` : ''}<input data-n="${esc(k)}" inputmode="${/^(gas|apr|tax|power)$/.test(k) ? 'decimal' : 'numeric'}" autocomplete="off" value="${shown(k, a, cars)}"${k === 'tax' ? ' placeholder="0"' : ''}>${post ? `<i>${post}</i>` : ''}</span></label>`).join('')}`;
  // What someone typed, in US units. "12,000" and "3,52" both read right. Nothing where it is no number.
  function read(k, t, metric) { const n = parseFloat(t.replace(/,(\d{1,2})$/, '.$1').replace(/[^\d.]/g, '')), key = k.startsWith('ins:') ? 'ins' : k; return Number.isFinite(n) ? F.held(!metric ? n : k === 'miles' ? n / 1.609 : k === 'gas' ? n * 3.785 : n, key) : null; }

  // In the browser. x: { cars: () => the cars on show, own, trims, at: () => the trim on show, pick: another trim was chosen }. Other parts of a page that use the numbers listen for `numbers`.
  function open(x) {
    const $ = i => document.getElementById(i), box = $('cost'), form = $('ownF'), calm = matchMedia('(prefers-reduced-motion:reduce)'); let a = F.mine(), order = null, was = '', kind = '';
    function draw() {
      const cars = x.cars(), who = cars.map(c => F.key(c) + (c.version || '')).join(), l = $('ownL'), bars = () => Object.fromEntries([...l.querySelectorAll('li')].flatMap(li => [...li.querySelectorAll('.bar i')].map((b, i) => [li.dataset.part + i, b]))), old = Object.entries(bars()).map(([k, b]) => [k, b.style.transform]), shut = new Set([...l.querySelectorAll('details[open]')].map(d => d.closest('li').dataset.part)); if (who !== was) { was = who; order = null; }
      const v = view(cars, a, x.own, order); order ??= v.order;
      $('ownH').textContent = F.whole(v.h); $('ownP').textContent = F.whole(v.p); l.innerHTML = v.rows.join(''); for (const k of shut) { const d = l.querySelector(`[data-part="${k}"]>details`); if (d) d.open = true; } $('ownN').textContent = F.whole(v.foot); $('ownM').innerHTML = v.makes; $('ownT').textContent = F.whole(v.told); $('ownW').innerHTML = v.from; $('loanT').textContent = v.loanT; $('loanB').innerHTML = v.loan; $('ownY').hidden = $('ownN').hidden = $('ownM').hidden = l.hidden = !v.ok; if (!v.ok) $('loan').open = true;
      // A bar starts from where it was, so a change shows as movement.
      if (!calm.matches) { const now = bars(), moved = old.map(([k, t]) => [now[k], t]).filter(([b, t]) => b && b.style.transform !== t).map(([b, t]) => { const to = b.style.transform; b.style.transition = 'none'; b.style.transform = t; return [b, to]; }); l.offsetWidth; for (const [b, to] of moved) { b.style.transition = ''; b.style.transform = to; } }
      for (const b of $('ownY').querySelectorAll('[data-years]')) b.setAttribute('aria-pressed', +b.dataset.years === a.years);
      $('ownBack').hidden = !(F.changed({ ...a, ins: {} }) || cars.some(c => a.ins[F.key(c)] != null)); $('ownU').hidden = !fueled(cars, a); $('ownU').textContent = a.metric ? 'Use miles and gallons' : 'Use kilometers and liters';
      // The fields are written again only when others are needed: for another pair of cars, another kind of fuel, or other units.
      const now = list(cars, a).join(); if (now !== kind) { kind = now; form.innerHTML = fields(cars, a, x.trims, x.at?.()); } const t = form.querySelector('[data-n=trim]'); if (t) t.value = x.at();
    }
    const fill = () => { for (const i of form.querySelectorAll('input')) i.value = shown(i.dataset.n, a, x.cars()); }, put = () => { F.keep(a); draw(); document.dispatchEvent(new Event('numbers')); };
    form.addEventListener('input', e => { const k = e.target.dataset.n; if (!k || k === 'trim') return; const v = read(k, e.target.value, a.metric); if (k.startsWith('ins:')) { if (v == null) delete a.ins[k.slice(4)]; else a.ins[k.slice(4)] = v; } else a[k] = v ?? F.BASE[k]; if (k === 'tax' && !a.tax) a.tax = null; put(); });
    // Once you leave a field it says what is counted.
    form.addEventListener('change', e => { const k = e.target.dataset.n; if (k === 'trim') x.pick(e.target.value); else if (k) e.target.value = shown(k, a, x.cars()); });
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.years) a.years = +b.dataset.years; else if (b.id === 'ownU') a.metric = !a.metric; else if (b.id === 'ownBack') { const { years, metric, ins } = a; for (const c of x.cars()) delete ins[F.key(c)]; a = { ...a, ...F.BASE, years, metric, ins }; } else return; put(); fill();
    });
    addEventListener('pageshow', e => { if (e.persisted) { a = F.mine(); draw(); fill(); } }); draw(); fill();
    return { draw, get numbers() { return a; } };
  }
  return { view, fields, open, near$ };
})();
