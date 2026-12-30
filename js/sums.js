// What a car costs to own, with the visitor's own numbers in it: on the page of one car, on the pages about two and on compare/.
// It opens with one picture and one slider: the car stands on everything it costs, and rises as you drive more. The other numbers wait behind one line.
// tools/cost.mjs writes the first words with `view`, `picture`, `road` and `fields`. In the browser `open` changes them in place, and keeps the numbers on the device for every other page (Facts.keep).
globalThis.Sums = (() => {
  const F = Facts, { usd, short } = F, YEARS = { 5: 'five', 7: 'seven', 10: 'ten' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), say = s => F.whole(esc(s).replace(/&#39;/g, '’'));
  const near$ = n => usd(Math.round(n / 100) * 100), up1 = t => t[0].toUpperCase() + t.slice(1), and = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '', site = u => /^https:\/\//.test(u || '') ? `<a href="${esc(u)}">${esc(new URL(u).hostname.replace('www.', ''))}</a>` : '';
  // The numbers behind a total. Miles and fuel are left out where nobody has published how much one of the cars uses, because then no sum has them.
  const fueled = (cars, a) => cars.every(c => F.fuelCost(c, a) != null), driven = (cars, a) => fueled(cars, a) ? [`${F.far(a.miles, a.metric)} a year`, cars.some(c => c.mpg) && `gas at ${F.pump(a)}`, cars.some(c => c.kwh) && `power at ${a.power}¢ per kWh`].filter(Boolean) : [], loaned = a => `a ${a.months}-month loan at ${a.apr}% with ${usd(a.down)} down`;
  // Where our own numbers come from.
  const START = { gas: 'https://www.eia.gov/outlooks/steo/', loan: 'https://www.experian.com/blogs/ask-experian/auto-loan-rates-financing/' }, link = (t, u) => `<a href="${u}">${t}</a>`;

  // The parts as they lie under the car, from the ground up. What every mile adds comes last, right below the car, so a longer road lifts it and the rest stays where it is.
  const STACK = ['lost', 'insurance', 'interest', 'dest', 'tax', 'high', 'upkeep', 'fuel'], NAME = { lost: 'Lost value', high: 'High mileage', insurance: 'Insurance', interest: 'Loan interest', dest: 'Delivery', tax: 'Sales tax', upkeep: 'Upkeep' }, DRIVEN = ['high', 'upkeep', 'fuel'];
  // The slider covers what most people drive in a year, in miles or in kilometers. Any other number can be typed.
  const ROAD = { min: 2000, max: 25000, step: 500 }, KM = { min: 3000, max: 40000, step: 500 };

  // cars: one or two rows of data/cars.json, or as much of them as the sums need. a: the numbers (Facts.mine). own: the source of the insurance figures. way: where the page monthly/ is, which asks for more about one car's month.
  function view(cars, a, own, way) {
    const many = cars.length > 1, [c] = cars, mine = c => F.forCar(a, c), gas = fueled(cars, a), sum = (c, n) => F.perMile(c, n, n.years ?? 5, !gas), ks = cars.map(c => sum(c, mine(c))), ok = ks.every(Boolean), part = (k, key) => k.parts.find(p => p[0] === key), most = f => Math.max(...cars.map(f)), word = !gas ? null : many ? 'fuel' : c.fuel === 'Electric' ? 'charging' : c.diesel ? 'diesel' : 'gas';
    // How high a part stands is its share of what the dearer car would cost at our own miles, so a longer road makes the picture taller. `reach` is how tall it gets at the end of the slider.
    const unit = ok ? most(c => sum(c, { ...mine(c), miles: F.BASE.miles }).all) : 1, reach = ok ? most(c => sum(c, { ...F.BASE, miles: ROAD.max }).all) / most(c => sum(c, F.BASE).all) : 1, up = cars.map(() => 0);
    // Where the car would stand at the end of the slider, as a mark in the room above its roof (phones and tablets). It goes when the car gets there, and when other numbers make the picture taller than its room.
    const miles = a.metric ? KM.max / 1.609 : ROAD.max, end = ok ? cars.map(c => sum(c, { ...mine(c), miles: miles }).all) : [0], far = { at: Math.max(...end) / unit, sums: end.map(near$).join(' or '), text: `at ${F.far(miles, a.metric)} a year` };
    const burnt = cars.every(c => c.diesel) ? 'diesel' : cars.some(c => c.diesel) ? 'fuel' : 'gas', parts = !ok ? [] : STACK.filter(key => ks.some(k => part(k, key))).map(key => {
      const sums = ks.map(k => part(k, key)?.[2] || 0), h = sums.map(n => n / unit), at = up.slice(), quote = key === 'insurance' && cars.some(c => mine(c).insurance != null); h.forEach((n, i) => up[i] += n);
      return { key, sums, h, a: at, mid: at.map((n, i) => n + h[i] / 2), name: NAME[key] || up1([...new Set(ks.map(k => part(k, key)?.[1]).filter(Boolean))].join(' or ')), note: quote ? 'your quote' : F.GUESSED.includes(key) ? 'estimated' : key === 'interest' && a.years * 12 < a.months ? `in ${YEARS[a.years]} years` : '', why: many ? null : F.why(c, ks[0], key, own, mine(c)) };
    });
    const last = parts.reduce((y, p) => Math.max(Math.max(...p.mid), y + .19), -.1); far.off = !ok || !gas || far.at - Math.max(...up) < (many ? .22 : .43) || far.at - last < (many ? .15 : .18) || far.at > reach * 1.03; // `last`: how high the highest name stands
    const apart = ok && many ? ks[0].all - ks[1].all : 0, gap = cars.find((c, i) => !ks[i] || F.fuelCost(c, a) == null), miss = gap && (gap.dest == null ? 'delivery charge' : F.fuelCost(gap, a) == null ? 'fuel use' : 'resale value'), what = F.costs(cars, a), loan = what[0], dry = ok && !gas, same = Math.abs(apart) < F.LEAD.own, less = many && `the ${short(cars[apart < 0 ? 0 : 1])} costs about ${usd(F.apart(ks[0]?.all, ks[1]?.all))} less to own`, unlisted = gap && `${many ? `The ${short(gap)}’s` : 'Its'} ${miss} isn’t published yet.`;
    // What leaves the account each month (Facts.month): its four parts, and below them what the loan in it is made of.
    const bills = cars.map(c => F.month(c, mine(c))), bill = (m, key) => key ? m.parts.find(p => p[0] === key)?.[2] : m.all, PARTS = [['Loan payment', 'loan'], ['Insurance', 'insurance'], [many ? cars.every(c => c.kwh) ? 'Charging' : cars.some(c => c.kwh) ? 'Gas or charging' : 'Gas' : up1(F.hasFuel(c) === 'charging' ? 'charging' : c.diesel ? 'diesel' : 'gas'), 'fuel'], ['Upkeep', 'upkeep'], ['Monthly cost', '']];
    const LOAN = [['Price before delivery', 'price'], ['Delivery charge', 'dest'], a.tax && ['Sales tax', 'tax'], ['Down payment', x => `−${usd(Math.min(a.down, x.drive))}`], [`Loan interest over ${loan.months} months`, 'interest'], [`${loan.months} payments`, x => usd(x.pay * x.months)]].filter(Boolean), more = m => m.missing.map(k => ` + ${k}`).join(''), after = !many && Math.round(bills[0].all - (bill(bills[0], 'loan') || 0));
    const cells = [...PARTS.map(([t, k]) => [t, bills.map(m => bill(m, k) == null ? k === 'fuel' ? 'Not published yet' : 'No figure found' : usd(bill(m, k)) + (k ? '' : more(m))), !k]), null, ...LOAN.map(([t, k]) => [t, what.map((x, i) => typeof k === 'function' ? k(x) : x[k] == null ? F.absent(cars[i], x, k) : usd(x[k]))])], bold = (l, t) => l[2] ? `<b>${t}</b>` : t;
    const back = ok && Math.max(...ks.map(k => k.worth)) >= 300 ? ` When you sell the car after ${YEARS[a.years]} years, ${many ? 'part' : `about ${near$(ks[0].worth)}`} of it comes back. ${many ? `The ${YEARS[a.years]}-year comparison counts that, these sums don’t.` : `The ${YEARS[a.years]}-year total of ${near$(ks[0].all)} counts that, the monthly cost doesn’t.`}` : '', off = !many && after ? ` Once the loan is paid off, after ${loan.months} months, it drops to about ${usd(after)}${more(bills[0])}.` : '', given = `With ${and([...driven(cars, a), loaned(a)])}.`;
    // One car: the number, a bar with its parts, then the words. Two cars stand in a table.
    const rows = l => `<dl class="tests">${l.map(([t, d]) => `<div><dt>${t}</dt><dd>${d[0]}</dd></div>`).join('')}</dl>`, one = m => `<p class="m-sum"><strong>${usd(m.all)}</strong> a month${m.missing.length ? `, before ${and(m.missing)}` : ''}</p><div class="m-bar" aria-hidden="true">${PARTS.slice(0, 4).map(([, k]) => `<i style="flex:${bill(m, k) || 0}"${bill(m, k) ? '' : ' hidden'}></i>`).join('')}</div><dl class="m-four">${cells.slice(0, 4).map(([t, d]) => `<div><dt>${t}</dt><dd>${d[0]}</dd></div>`).join('')}</dl><p>${say(given + off)}</p>${back ? `<p>${say(back.trim())}</p>` : ''}${way ? `<p class="acts"><a class="btn" id="monthG" href="${way}#${c.id}/${c.version || ''}">${F.whom(a) ? 'Change your state, age or credit' : 'Count in your state, age and credit'}</a></p>` : ''}<h4>What the loan is made of</h4>${rows(cells.slice(6))}`;
    return {
      ok, dry, many, fuel: up1(word || (F.hasFuel(c) === 'charging' ? 'charging' : burnt)), parts, tops: up, top: Math.max(...up), reach, far, totals: ks.map(k => k?.all), names: cars.map(short),
      h: !ok ? many ? 'What each costs to own' : 'What it costs to own' : !many ? `About ${near$(ks[0].all)} to own it for ${YEARS[a.years]} years${dry ? `, before ${burnt}` : ''}` : dry ? same ? `Before ${burnt}, they cost about the same to own` : `Before ${burnt}, ${less}` : same ? 'They cost about the same to own' : up1(less),
      p: !ok || dry ? unlisted : many ? `Over ${YEARS[a.years]} years.` : `${/^\d/.test(c.trim) ? 'This one' : `The ${c.trim}`}, at ${a.metric ? `${F.cents(ks[0].all / ks[0].driven / 1.609)} a kilometer` : `${ks[0].text} a mile`}.`,
      // Every form that the answer about two cars can take, for the room it needs.
      heads: !ok || !many ? [] : [...cars.map(c => `the ${short(c)} costs about $1,200 less to own`), 'they cost about the same to own'].map(t => dry ? `Before ${burnt}, ${t}` : up1(t)),
      foot: !ok ? '' : `${many ? `Counted over ${F.far(ks[0].driven, a.metric)}. Lost value, insurance and upkeep are estimates. ` : `We count ${F.far(ks[0].driven, a.metric)}, and ${ks[0].worth < 300 ? 'that it is worth almost nothing' : `selling it for about ${near$(ks[0].worth)}`} after ${YEARS[a.years]} years. `}Not counted: ${dry ? 'gas, ' : ''}${a.tax ? '' : 'sales tax, '}registration, parking and dealer fees.${many ? ' Each car’s own page shows how we work it out.' : ' Tap a part to see how we work it out.'}`,
      drive: `Green grows as you drive.${a.miles === F.BASE.miles ? '' : ` ${many ? 'Both sell' : 'The car sells'} for ${a.miles > F.BASE.miles ? 'less' : 'more'}.`}`,
      makes: ok ? `Over ${YEARS[a.years]} years that makes ${and(ks.map((k, i) => `<b>${near$(k.all)}</b>${many ? ` for the ${say(short(cars[i]))}` : ''}`))}${dry ? `, before ${burnt}` : ''}.` : '',
      ask: `Change the ${and([...(many ? [] : ['trim']), 'loan', ...(gas ? [many ? 'fuel' : c.kwh ? 'power price' : 'gas'] : []), ...(ok ? ['insurance'] : [])]).replace(/ and ([^ ]+)$/, ' or $1')}`,
      told: `${up1(YEARS[a.years])} years${driven(cars, a).slice(1).map(s => `, ${s}`).join('')} and ${loaned(a)}`,
      from: `We start with ${gas ? `the ${cars.some(c => c.mpg) ? cars.some(c => c.kwh) ? 'gas and power prices' : 'gas price' : 'power price'} the ${link('US government expects', START.gas)} for 2027 and ` : ''}the ${link('average loan rate', START.loan)} for a new car.${!ok ? '' : cars.every(c => mine(c).insurance != null) ? ` Insurance is ${many ? 'what you were quoted' : 'your own quote'}.` : F.whom(a) ? ` Insurance is our estimate for ${F.whom(a)}.` : ` Insurance is what ${many ? 'each' : 'it'} costs on average.`}`,
      monthE: bills.map(m => usd(m.all) + more(m)).join(' or '),
      month: !many ? one(bills[0]) : `<p>${say(given + back)}</p><table class="t-two" role="table"><thead role="rowgroup"><tr role="row"><td></td>${cars.map(c => `<th scope="col" role="columnheader">${say(short(c))}</th>`).join('')}</tr></thead><tbody role="rowgroup">${cells.map(l => l ? `<tr role="row"><th scope="row" role="rowheader">${bold(l, l[0])}</th>${l[1].map(t => `<td role="cell">${bold(l, t)}</td>`).join('')}</tr>` : `<tr role="row"><th scope="rowgroup" role="rowheader" colspan="${cars.length + 1}">What the loan is made of</th></tr>`).join('')}</tbody></table>`,
    };
  }

  // The picture: each car on a turntable whose discs are its costs, every disc as high as its share, with a line from each to its name and price. Everything here is a share of the whole. css/sheet.css makes sizes of them, so the picture is right at any width and before a script runs.
  // `pics`: for each car its large picture as HTML and, as shares of that picture, where the roof and the front wheel end and where its nose and tail are (data/small.json). Every car is as long as its turntable is wide.
  const at = n => +n.toFixed(4), discs = (v, i) => v.parts.map(p => `<i data-part="${p.key}"${DRIVEN.includes(p.key) ? ' class="m"' : ''} style="--a:${at(p.a[i])};--h:${at(p.h[i])}"></i>`).join('');
  const tower = (v, i, { img, tall: [, foot], ends: [nose, tail] }) => `<div class="m-car" style="--t:${at(v.tops[i])};--foot:${foot};--span:${at(tail - nose)};--mid:${at((nose + tail) / 2)}" aria-hidden="true"><div>${discs(v, i)}</div><i class="plate"></i>${img}${v.many ? `<p>${say(v.names[i])}<b>${near$(v.totals[i])}</b></p>` : ''}</div>`;
  const title = (p, v) => `${say(p.name)}${p.note && !v.many ? `<small>, ${p.note}</small>` : ''}`, line = (p, n, v) => { const name = `<span>${title(p, v)}</span>`, price = p.sums.map((s, i) => `<b>${v.many ? `<span class="vh">${say(v.names[i])} </span>` : ''}${usd(s)}</b>`).join(''); return `<li data-part="${p.key}" style="--y:var(--y${n})${p.mid.map((m, i) => `;--m${i}:${at(m)}`).join('')}">${v.many ? name + price : `<details name="part"><summary>${name}${price}</summary><p>${reason(p)}</p></details>`}</li>`; };
  const reason = p => `${say(p.why[0])}${and([p.why[1]].flat().map(site).filter(Boolean)).replace(/^(?=.)/, ' Source: ')}`, high = p => at(Math.max(...p.mid));
  // A missing part has a place in the list, and no disc.
  const lines = v => `${v.dry && !v.many ? `<li class="none" style="--y:var(--y${v.parts.length});--m0:${at(v.top)}"><span>${v.fuel}</span><b>Not published yet</b></li>` : ''}${v.parts.map((p, n) => line(p, n, v)).reverse().join('')}`;
  const rows = v => v.parts.length + (v.dry && !v.many ? 1 : 0), shape = v => `--t:${at(v.top)};--reach:${at(v.reach)};--lines:${rows(v)}${v.parts.map((p, n) => `;--r${n}:${high(p)}`).join('')}${v.dry ? `;--r${v.parts.length}:${at(v.top)}` : ''}`;
  const mark = m => `<p class="m-far${m.off ? ' off' : ''}" style="--at:${at(m.at)}"><b>${m.sums}</b> <span>${m.text}</span></p>`;
  const picture = (v, pics) => `<div class="m-in" style="${shape(v)};--rise:${at(Math.max(...pics.map(({ tall: [roof, foot], ends: [nose, tail] }) => (foot - roof - .048) * 630 / 1100 / (tail - nose))))}">${pics.map((p, i) => tower(v, i, p)).join('')}<ul>${lines(v)}</ul>${mark(v.far)}</div>`;
  // The slider is a road with the car seen from above on it, or both cars side by side.
  const road = (a, tops) => { const r = a.metric ? KM : ROAD, n = a.metric ? a.miles * 1.609 : a.miles, p = Math.min(1, Math.max(0, (n - r.min) / (r.max - r.min))); return `<div class="m-road${tops.length > 1 ? ' two' : ''}" id="ownR" style="--p:${at(p)}">${tops.map(src => `<span><img src="${esc(src)}" alt="" loading="lazy"></span>`).join('')}<input type="range" id="ownK" min="${r.min}" max="${r.max}" step="${r.step}" value="${n}"></div>`; };

  // The numbers someone can type: what each field is called and what stands around its number. A quote for the insurance belongs to one car (`ins:honda-cr-v`).
  // trims: [address, name] of each trim that can be picked, `at` the one on show.
  const list = (cars, a, f = fueled(cars, a), ok = cars.every(c => F.perMile(c, a, a.years, !f))) => [ok && ['miles', 'You drive', '', a.metric ? 'km a year' : 'miles a year'], f && cars.some(c => c.mpg) && ['gas', 'Gas', '$', a.metric ? 'a liter' : 'a gallon'], f && cars.some(c => c.kwh) && ['power', 'Power', '', '¢ a kWh'], ['down', 'Down payment', '$', ''], ['apr', 'Loan rate', '', '%'], ['months', 'Loan length', '', 'months'], ['tax', 'Sales tax', '', '%'], ...(ok ? cars : []).map(c => [`ins:${F.key(c)}`, cars.length > 1 ? `Insurance, ${short(c)}` : 'Insurance', '$', 'a year'])].filter(Boolean);
  const whole = n => (+n.toFixed(2)).toLocaleString('en-US');
  function shown(k, a, cars) { if (k === 'miles') return whole(a.metric ? F.km(a.miles) : Math.round(a.miles)); if (k === 'gas') return (a.metric ? a.gas / 3.785 : a.gas).toFixed(2); if (k === 'tax') return a.tax ? whole(a.tax) : ''; if (k.startsWith('ins:')) { const id = k.slice(4); return whole(a.ins[id] ?? F.insured(cars.find(c => F.key(c) === id), { ...a, insurance: null })); } return whole(a[k]); }
  const fields = (cars, a, trims, at) => `${trims?.length > 1 ? `<label class="y-all">Trim<span class="y-in"><select data-n="trim">${trims.map(([id, n]) => `<option value="${esc(id)}"${id === at ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></span></label>` : ''}${list(cars, a).map(([k, t, pre, post]) => `<label>${say(t)}<span class="y-in">${pre ? `<i>${pre}</i>` : ''}<input data-n="${esc(k)}" inputmode="${/^(gas|apr|tax|power)$/.test(k) ? 'decimal' : 'numeric'}" autocomplete="off" value="${shown(k, a, cars)}"${k === 'tax' ? ' placeholder="0"' : ''}>${post ? `<i>${post}</i>` : ''}</span></label>`).join('')}`;
  // What someone typed, in US units. "12,000" and "3,52" both read right. Nothing where it is no number.
  function read(k, t, metric) { const n = parseFloat(t.replace(/,(\d{1,2})$/, '.$1').replace(/[^\d.]/g, '')), key = k.startsWith('ins:') ? 'ins' : k; return Number.isFinite(n) ? F.held(!metric ? n : k === 'miles' ? n / 1.609 : k === 'gas' ? n * 3.785 : n, key) : null; }

  // In the browser. x: { cars: () => the cars on show, own, trims, at: () => the trim on show, pick: another trim was chosen, pics: (car) => its pictures, where the cars themselves can change }.
  // Other parts of a page that use the numbers listen for `numbers`, and send `drive` with the miles when they change them.
  function open(x) {
    const $ = i => document.getElementById(i), box = $('cost'), fig = $('ownL'), form = $('ownF'), calm = matchMedia('(prefers-reduced-motion:reduce)'), all = q => [...fig.querySelectorAll(q)], told = new WeakMap(), fresh = (el, html) => { if (told.get(el) !== html) { told.set(el, html); el.innerHTML = html; } }; const month = $('monthG')?.getAttribute('href').split('#')[0]; let a = F.mine(), kind = '', who = '', stand = null, frame = 0, held = null;
    // Where everything in the picture stands, as one row of numbers, so a change can run from the old ones to the new ones.
    const numbers = v => [v.top, ...v.tops, ...v.parts.flatMap(p => [...p.a, ...p.h, ...p.mid])];
    function place(l, v) {
      let n = 0; const next = () => at(l[n++]), box = fig.firstElementChild, cars = all('.m-car'), up = (el, k, m) => el.style.setProperty(k, m); if (v.dry) { up(box, `--r${v.parts.length}`, at(l[0])); all('li.none').forEach(li => { up(li, '--m0', at(l[0])); li.firstChild.textContent = v.fuel; }); } up(box, '--t', next()); for (const c of cars) up(c, '--t', next());
      v.parts.forEach((p, r) => { const disc = cars.map(c => c.querySelector(`[data-part=${p.key}]`)), li = fig.querySelector(`li[data-part=${p.key}]`); for (const k of ['--a', '--h']) for (const d of disc) up(d, k, next()); const mid = cars.map(next); mid.forEach((m, i) => up(li, `--m${i}`, m)); up(box, `--r${r}`, Math.max(...mid)); });
    }
    function move(v, ms) {
      const to = numbers(v), from = stand, start = performance.now(); cancelAnimationFrame(frame); if (!from || from.length !== to.length || !ms || calm.matches) { place(stand = to, v); return; }
      const step = now => { const t = Math.min(1, Math.max(0, now - start) / ms), e = 1 - (1 - t) ** 3; place(stand = from.map((n, i) => n + (to[i] - n) * e), v); if (t < 1) frame = requestAnimationFrame(step); }; frame = requestAnimationFrame(step);
    }
    // The part you point at, or whose explanation is open, keeps its color.
    const lit = key => { fig.classList.toggle('picked', !!key); for (const e of all('[data-part]')) e.classList.toggle('on', e.dataset.part === key); }, opened = () => all('details[open]')[0], shut = but => { for (const d of all('details[open]')) if (d !== but) d.open = false; }, rest = () => lit(opened()?.closest('li').dataset.part || held);
    // The answer gets a line longer or shorter as the numbers change. Its longest form has room from the start, so the road and the buttons below stay under the finger.
    let room = '', most = 0, last;
    const steady = v => { last = v; const h = $('ownH'), key = [h.clientWidth, v.heads].join(); if (key !== room) { room = key; const c = h.cloneNode(); c.removeAttribute('id'); c.style.cssText = `position:absolute;visibility:hidden;width:${h.clientWidth}px`; h.after(c); most = Math.max(0, ...v.heads.map(t => { c.textContent = F.whole(t); return c.offsetHeight; })); c.remove(); } $('ownP').style.paddingBottom = `${Math.max(0, most - h.offsetHeight)}px`; };
    function draw(ms = 300) {
      const cars = x.cars(), v = view(cars, a, x.own, month), id = cars.map(c => F.key(c)).join(); fig.hidden = $('ownD').hidden = $('ownN').hidden = $('ownM').hidden = $('ownY').hidden = !v.ok;
      $('ownH').textContent = F.whole(v.h); $('ownP').textContent = F.whole(v.p); steady(v); $('ownN').textContent = F.whole(v.foot); $('ownM').innerHTML = v.makes; $('ownA').textContent = F.whole(v.ask); $('ownG').textContent = F.whole(v.drive); $('ownT').textContent = F.whole(v.told); $('ownW').innerHTML = v.from; $('monthE').textContent = v.monthE; $('monthB').innerHTML = v.month;
      // The picture is written again only for other cars or other parts, which a number kept from another page can bring too. Otherwise its prices change in place and the discs move.
      const other = who && id !== who || !fig.firstElementChild, parts = v.parts.map(p => p.key).join();
      if (v.ok && (other || parts !== all('.m-car:first-child [data-part]').map(e => e.dataset.part).join())) {
        if (other) { const pics = cars.map(x.pics); fig.innerHTML = picture(v, pics); $('ownR').outerHTML = road(a, pics.map(p => p.top)); }
        else { all('.m-car>div').forEach((d, i) => d.innerHTML = discs(v, i)); fig.querySelector('ul').innerHTML = lines(v); fig.firstElementChild.style.setProperty('--lines', rows(v)); }
        stand = null; held = null; lit();
      }
      if (v.ok) {
        who = id; move(v, ms); const m = fig.querySelector('.m-far'); if (m) { m.classList.toggle('off', v.far.off); m.style.setProperty('--at', at(v.far.at)); m.firstChild.textContent = v.far.sums; m.lastChild.textContent = v.far.text; }
        for (const p of v.parts) { const li = fig.querySelector(`li[data-part=${p.key}]`), why = li.querySelector('p'); li.querySelectorAll('b').forEach((b, i) => b.lastChild.data = usd(p.sums[i])); fresh(li.querySelector('span:not(.vh)'), title(p, v)); if (why) fresh(why, reason(p)); }
        all('.m-car>p>b').forEach((b, i) => b.textContent = near$(v.totals[i])); wheel();
      } else $('month').open = true;
      for (const b of $('ownY').querySelectorAll('[data-years]')) b.setAttribute('aria-pressed', +b.dataset.years === a.years);
      $('ownBack').hidden = !(F.changed({ ...a, ins: {} }) || cars.some(c => a.ins[F.key(c)] != null)); $('ownU').hidden = !v.ok; $('ownU').textContent = a.metric ? 'Use miles and gallons' : 'Use kilometers and liters';
      // The fields are written again only when others are needed: for another pair of cars, another kind of fuel, or other units.
      const l = list(cars, a).join(); if (l !== kind) { kind = l; form.innerHTML = fields(cars, a, x.trims, x.at?.()); } const t = form.querySelector('[data-n=trim]'); if (t) t.value = x.at();
    }
    // The slider and the words above it.
    function wheel() { const k = $('ownK'), r = a.metric ? KM : ROAD, n = a.metric ? a.miles * 1.609 : a.miles, far = F.far(a.miles, a.metric); if (+k.max !== r.max) Object.assign(k, r); if (document.activeElement !== k || Math.abs(k.value - n) > r.step) k.value = n; $('ownR').style.setProperty('--p', at(Math.min(1, Math.max(0, (n - r.min) / (r.max - r.min))))); $('ownO').textContent = far; k.setAttribute('aria-valuetext', `${far} a year. ${$('ownH').textContent}`); }
    const fill = () => { for (const i of form.querySelectorAll('input')) i.value = shown(i.dataset.n, a, x.cars()); }, put = ms => { F.keep(a); draw(ms); document.dispatchEvent(new CustomEvent('numbers', { detail: a })); };
    $('ownD').addEventListener('input', e => { a.miles = F.held(e.target.value / (a.metric ? 1.609 : 1), 'miles'); put(140); fill(); });
    document.addEventListener('drive', e => { a.miles = F.held(e.detail, 'miles'); put(140); fill(); });
    form.addEventListener('input', e => { const k = e.target.dataset.n; if (!k || k === 'trim') return; const v = read(k, e.target.value, a.metric); if (k.startsWith('ins:')) { if (v == null) delete a.ins[k.slice(4)]; else a.ins[k.slice(4)] = v; } else a[k] = v ?? F.BASE[k]; if (k === 'tax' && !a.tax) a.tax = null; put(); });
    // Once you leave a field it says what is counted.
    form.addEventListener('change', e => { const k = e.target.dataset.n; if (k === 'trim') x.pick(e.target.value); else if (k) e.target.value = shown(k, a, x.cars()); });
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.years) a.years = +b.dataset.years; else if (b.id === 'ownU') a.metric = !a.metric; else if (b.id === 'ownBack') { const { years, metric, ins } = a; for (const c of x.cars()) delete ins[F.key(c)]; a = { ...a, ...F.BASE, years, metric, ins }; } else return; put(); fill();
    });
    // A tap on a disc opens what its line says. With two cars it only marks the part in both.
    fig.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { const p = e.target.closest('[data-part]'); if (p) lit(p.dataset.part); else rest(); } }); fig.addEventListener('pointerleave', rest);
    fig.addEventListener('click', e => { const p = e.target.closest('[data-part]')?.dataset.part, d = fig.querySelector(`li[data-part=${p}] details`); if (!d) { held = p && p !== held ? p : null; rest(); } else if (e.target.closest('i')) { d.open = !d.open; } });
    fig.addEventListener('toggle', e => { if (e.target.open) shut(e.target); rest(); }, true); fig.addEventListener('keydown', e => { const d = e.key === 'Escape' && opened(); if (d) { d.open = false; d.firstElementChild.focus(); } }); document.addEventListener('click', e => { if (!fig.contains(e.target)) { shut(); if (held) { held = null; rest(); } } });
    addEventListener('pageshow', e => { if (e.persisted) { a = F.mine(); draw(); fill(); } }); draw(0); fill(); addEventListener('resize', () => steady(last)); document.fonts?.ready.then(() => { room = ''; steady(last); });
    return { draw, get numbers() { return a; } };
  }
  return { view, picture, road, fields, open, near$ };
})();
