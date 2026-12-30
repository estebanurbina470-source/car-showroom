// My plan: the car someone saved with its monthly cost, what is still an estimate, one page for the dealer, their other cars beside it, and a link that sends it all to someone else, who picks one and sends it back.
// The link holds the whole list. Nothing is kept anywhere but on the two devices. tools/plan-page.mjs writes the page and its data: D for the costs (js/monthly.js), X for everything else.
{
  const $ = i => document.getElementById(i), S = Shortlist, M = Monthly, F = Facts, { usd } = F, { D, X } = JSON.parse($('data').textContent), BY = Object.fromEntries(D.cars.map(c => [c.id, c])), root = '../', calm = matchMedia('(prefers-reduced-motion:reduce)');
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), and = l => l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`, who = n => n || 'Someone', count = n => ['No cars', 'One car', 'Two cars', 'Three cars', 'Four cars', 'Five cars', 'Six cars'][n];
  const name = c => M.called(BY[c.id]), short = c => X.cars[c.id].s, row = c => { const { v } = BY[c.id], is = id => v.find(r => r[0] === id); return is(c.v) || is(M.usual(BY[c.id])); }, first = l => l.cars.find(c => c.id === l.fav) || l.cars[0];
  const WHEN = [['now', 'This month'], ['soon', 'In 1 to 3 months'], ['look', 'Just looking']], PLAN = 'goodmile.month', kept = () => { try { return JSON.parse(localStorage.getItem(PLAN)) || {}; } catch { return {}; } };

  // `guest` is a list someone else sent. `trial` is this visitor's own list, seen the way the other person will.
  let guest = null, trial = false, pick = '', said = { n: '', w: '' }, stood = '';

  // --- What a car costs each month ---
  // By this visitor's own numbers. An example offer someone tried on counts too, unless the page is for somebody else.
  const view = (c, ex = c.x || {}) => { const a = F.mine(); a.ix = M.risk(D, a); return M.view(D, { id: c.id, v: row(c)[0], a, ex }); };
  // In a list from someone else: as that person saw it. Their link carries the four parts, never the age, the state or the credit behind them.
  function shown(c) {
    if (!guest) return view(c); const v = view(c, {}); if (!c.m) return v;
    const sum = Object.fromEntries(M.KEYS.map((k, i) => [k, c.m[i]])), all = c.m.reduce((n, x) => n + (x || 0), 0), fuel = v.fuel.toLowerCase(), gone = M.KEYS.filter(k => sum[k] == null).map(k => k === 'fuel' ? fuel : k);
    return { ...v, sum, m: { ...v.m, all }, n: usd(all), told: gone.length ? `Before ${and(gone)}, which nobody has published yet.` : `Loan, insurance, ${fuel} and upkeep${guest.name && !guest.back ? ` for ${guest.name}` : ''}.` };
  }

  // What it costs to own for five years, by the same numbers, rounded to hundreds. Nothing where a part of it isn't known.
  const five = c => { const v = view(c, {}), o = F.perMile(v.c, v.a, 5); return o && Math.round(o.all / 100) * 100; };

  // --- The link ---
  // It may hold only plain letters, digits and hyphens after the #.
  const pack = o => 'list-' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/=+$/, '').replace(/\+/g, '-p').replace(/\//g, '-s');
  function unpack(h) {
    try {
      const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h.replace(/^#?list-/, '').replace(/-p/g, '+').replace(/-s/g, '/')), c => c.charCodeAt(0)))), l = [];
      for (const [id, w, v, m, five] of Array.isArray(o.c) ? o.c : []) if (BY[id] && !l.some(c => c.id === id) && l.length < S.MAX) l.push({ id, w: S.text(w, S.NOTE), v: BY[id].v.some(r => r[0] === v) ? v : '', x: {}, ...(Array.isArray(m) && m.length === 4 && m.every(n => n === null || Number.isInteger(n) && n >= 0 && n < 20000) && m.some(n => n) && { m }), ...(Number.isInteger(five) && five > 0 && five < 1e6 && { five }) });
      const in_ = id => l.some(c => c.id === id) ? id : ''; return l.length ? { key: S.isId(o.k) ? o.k : '', name: S.text(o.n, 24), cars: l, fav: in_(o.f), ...(Array.isArray(o.r) && in_(o.r[1]) && { reply: { n: S.text(o.r[0], 24), id: o.r[1], w: S.text(o.r[2], S.NOTE) } }) } : null;
    } catch { return null; }
  }
  const link = o => location.href.split('#')[0] + '#' + pack(o), sent = l => ({ k: l.key, n: l.name || undefined, f: first(l)?.id, c: l.cars.map(c => [c.id, c.w || 0, row(c)[0], c.m || M.KEYS.map(k => view(c, {}).sum[k]), c.five || five(c) || 0]) });

  // --- The first screen: the plan's own car ---
  const votes = c => guest ? '' : S.load().got.filter(g => g.id === c.id).map(g => `<p class="vote"><b>${esc(who(g.n))}</b> would pick this one.${g.w ? ` “${esc(g.w)}”` : ''}</p>`).join(''), note = c => guest ? c.w ? `<p class="vote">“${esc(c.w)}”</p>` : '' : `<textarea data-note="${c.id}" rows="1" maxlength="${S.NOTE}" placeholder="Add a note" aria-label="Note about the ${esc(name(c))}">${esc(c.w)}</textarea>${votes(c)}`;
  const choose = (c, id) => guest ? `<span>${esc(row(c)[1])}</span>` : `<span class="mo-w"><b>${esc(row(c)[1])}</b><select ${id} aria-label="Version of the ${esc(name(c))}">${BY[c.id].v.map(r => `<option value="${r[0]}"${r === row(c) ? ' selected' : ''}>${esc(r[1])}, ${usd(r[2])}</option>`).join('')}</select></span>`;
  function hero(l) {
    const c = first(l), b = BY[c.id], v = shown(c), t = $('top');
    if (stood !== c.id) { t.innerHTML = `<div class="mo-say" id="say"></div><div class="mo-pic"><a href="${root}cars/${c.id}/" aria-label="See the ${esc(name(c))}"><i class="body" style="${b.spot}">${M.pic(b, root, '(max-width:899px) 92vw, 52vw')}</i></a><div class="mo-bar" id="bar" aria-hidden="true">${M.bar(v)}</div><ul class="mo-four" id="four"></ul></div><small class="mo-by">${b.by}</small>`; stood = c.id; }
    for (const i of $('bar').children) { const n = v.sum[i.dataset.k] || 0; i.hidden = !n; i.style.flexGrow = n; }
    $('four').innerHTML = [['loan', 'Loan<span class="mo-x"> payment</span>'], ['insurance', 'Insurance'], ['fuel', esc(v.fuel)], ['upkeep', 'Upkeep']].map(([k, w]) => `<li><span class="pl-k"><i data-k="${k}"></i><span>${w}</span><b${v.sum[k] == null ? ' class="no"' : ''}>${v.sum[k] == null ? 'Not yet' : usd(v.sum[k])}</b></span></li>`).join('');
    $('say').innerHTML = `<p class="pl-my">${guest ? `${esc(who(guest.name))} sent you a plan` : 'My plan'}</p><h1 id="title" tabindex="-1">${esc(name(c))}</h1><p class="mo-of">${choose(c, 'id="ver"')} <span class="pl-p">${usd(row(c)[2])}</span></p>
<p class="pl-n"><b>${v.n}</b> a month</p><p class="mo-t">${M.say(v.told)}</p>${note(c)}<p class="acts">${guest ? `<a class="btn main" href="#more" data-go="more">${l.cars.length > 1 ? 'Pick the one you’d choose' : 'Say what you think'}</a>${trial ? '<button type="button" class="btn" id="home">Back to my plan</button>' : ''}` : `<a class="btn main" href="#deal" data-go="deal">Take it to the dealer</a><a class="btn" href="#send" data-go="send" data-field="name">Send it to someone</a>`}</p>`;
  }

  // --- What is still an estimate ---
  const exact = c => `${root}monthly/#${c.id}/${row(c)[0]}/exact`;
  function left(l) {
    const c = first(l), v = view(c), a = v.a, { when } = kept(), whose = F.whom(a), ex = c.x || {}, tag = '<i class="pl-ex">Example</i>', out = k => `<button type="button" class="btn" data-out="${k}">Take it out</button>`, go = t => `<a class="btn" href="${exact(c)}">${t}</a>`;
    const ins = ex.ins != null && v.est != null ? [false, `${usd(v.sum.insurance)} a month ${tag}`, `${M.QUOTES[ex.ins][0]} is made up. No insurer works with us yet, so this shows how an offer would stand here.`, out('ins')] : v.quote != null ? [true, `${usd(v.sum.insurance)} a month`, 'Your own quote.', go('Change it')] : v.est == null ? [false, 'Not known yet', 'Nobody has published what this one costs to insure. A quote of your own fills the gap.', go('Enter a quote')] : [false, `${usd(v.sum.insurance)} a month`, `Our estimate for ${whose || 'a 40-year-old with a clean record'}. A quote with your name on it makes it exact.`, go('Make it exact')];
    const tier = D.loans[v.tier], loan = ex.loan != null ? [false, `${a.apr}% ${tag}`, `${M.RATES[ex.loan][0]} is made up. No lender works with us yet, so this shows how an offer would stand here.`, out('loan')] : !v.usual && v.tier < 0 ? [true, `${a.apr}%`, 'Your own rate.', go('Change it')] : [false, `${a.apr}%`, v.usual ? 'The average for a new car. Your credit decides yours.' : `The average for a score of ${tier[0]} to ${tier[1]}. A lender’s own number makes it exact.`, go('Make it exact')];
    const date = [!!when, '', !when ? 'Pick one, and what helps you most moves up.' : when === 'now' ? 'Your page for the dealer comes first.' : l.cars.length > 1 ? 'Your other cars come first, so you can compare.' : 'You have time to compare. Save another car, and it stands right below.', `<div class="tabs free" role="group" aria-label="When are you buying?">${WHEN.map(([k, t]) => `<button type="button" data-when="${k}" aria-pressed="${k === when}">${t}</button>`).join('')}</div>`];
    const all = [['Insurance', ...ins], ['Loan rate', ...loan], ['When you buy', ...date]], open = all.filter(x => !x[1]).length;
    $('left').innerHTML = `<h2>${['Nothing left to settle', 'One thing left to settle', 'Two things left to settle', 'Three things left to settle'][open]}</h2><ul class="pl-left">${all.map(([t, done, big, text, act]) => `<li class="${done ? 'done' : ''}"><h3>${t}<span class="vh">, ${done ? 'settled' : 'still open'}</span></h3>${big ? `<p class="fig">${big}</p><p class="pl-t">${text}</p>${act}` : `${act}<p class="pl-t">${text}</p>`}</li>`).join('')}</ul>`;
  }

  // --- The page for the dealer: our numbers, and an empty line for theirs. Examples never stand on it. ---
  const listed = n => X.want.filter((_, i) => Math.floor(parseInt(n, 36) / 2 ** i) % 2);
  function deal(l) {
    const c = first(l), v = view(c, {}), { c: car, a, st } = v, [i, has, can] = X.cars[c.id].by[car.version] || [0, '0', '0'], line = X.cars[c.id].engines[i] || '', tax = v.t?.dollars, pays = v.sum.loan;
    const price = [['Price on the window label', usd(car.price), 'before options'], ['Delivery', car.dest ? usd(car.dest) : 'Not published yet'], ['Options and packages'], ['Discount'], ['Dealer fees'], ['Sales tax', tax ? `About ${usd(tax)}` : tax === 0 ? 'None' : '', st ? st.n : ''], ['Registration and title'], ['Your trade-in'], ['All together', '', '', true]];
    const loan = [['Down payment', usd(a.down)], ['Loan rate', `${a.apr}%`, v.usual ? 'the average' : v.tier >= 0 ? 'the average for your credit' : 'your own rate'], ['Months', String(a.months)], ['Loan payment', `About ${usd(pays)}`, 'a month', true]];
    const std = listed(has).slice(0, 12), opt = listed(can).slice(0, 6), today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    return { line, price, loan, std, opt, today, full: `${X.cars[c.id].y} ${name(c)} ${car.trim}` };
  }
  function sheet(l) {
    const p = deal(l), b = BY[first(l).id], rows = list => list.map(([t, ours = '', small, last]) => `<tr${last ? ' class="sum"' : ''}><th scope="row">${t}${small ? ` <small>${esc(small)}</small>` : ''}</th><td>${ours}</td><td></td></tr>`).join(''), head = t => `<tr class="hd"><th scope="col">${t}</th><th scope="col">My plan</th><th scope="col">The dealer</th></tr>`, ticks = list => `<ul>${list.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
    $('sheet').innerHTML = `<header><img src="${root}icons/logo-on-light.svg" width="838" height="84" alt="GoodMile"><span>My plan, ${p.today}</span></header><div class="pl-car"><div><h3>${esc(p.full)}</h3><p>${esc(p.line)}</p></div><i class="body" style="${b.spot}">${M.pic(b, root, '240px', ' loading="lazy"').replace(/ srcset="[^"]*" sizes="[^"]*"/, '')}</i></div>
<table>${head('The price')}${rows(p.price)}${head('The loan')}${rows(p.loan)}</table>${p.std.length ? `<h4>Standard on this version. Check it on the car.</h4>${ticks(p.std)}` : ''}${p.opt.length ? `<h4>Costs extra on this version</h4>${ticks(p.opt)}` : ''}<p class="pl-foot">The numbers are estimates, not offers. Prices are for the US.</p>`;
  }
  const plain = l => { const p = deal(l), rows = list => list.map(([t, ours, small]) => `${t}${small ? ` (${small})` : ''}: ${ours || '____'} | dealer: ____`).join('\n'); return `${p.full}\n${p.line}\n\nTHE PRICE\n${rows(p.price)}\n\nTHE LOAN\n${rows(p.loan)}${p.std.length ? `\n\nSTANDARD ON THIS VERSION\n${p.std.join('\n')}` : ''}${p.opt.length ? `\n\nCOSTS EXTRA\n${p.opt.join('\n')}` : ''}\n\nMade on GoodMile, ${p.today}. Estimates, not offers.`; };

  // --- The other cars ---
  const close = l => X.cars[first(l).id].near.filter(id => !l.cars.some(c => c.id === id)).slice(0, 3), cost = v => v.only ? `Monthly cost <b>not known yet</b>` : `Monthly cost <b>${v.n}</b>${v.dry ? ` +\u00a0${v.fuel.toLowerCase()}` : ''}`,
    // How much more or less than the plan's car. Two sums are only held against each other when the same parts are in them.
    far = (v, l) => { const w = shown(first(l)), d = v.m.all - w.m.all; return M.KEYS.some(k => (v.sum[k] == null) !== (w.sum[k] == null)) ? '' : Math.abs(d) < 5 ? ', about the same' : `, ${usd(Math.abs(d))}\u00a0${d > 0 ? 'more' : 'less'}`; };
  const photo = (c, sizes) => { const b = BY[c.id]; return `<a class="pic" href="${root}cars/${c.id}/" tabindex="-1" aria-hidden="true"><i class="body" style="${b.spot}">${M.pic(b, root, sizes, ' loading="lazy"')}</i></a><h3><a href="${root}cars/${c.id}/">${esc(name(c))}</a></h3>`; };
  function more(l) {
    const c0 = first(l), rest = guest ? l.cars : l.cars.filter(c => c !== c0), add = guest || l.cars.length >= S.MAX ? [] : close(l), sizes = '(max-width:719px) 92vw, 31vw';
    const card = c => { const v = shown(c); return `<li data-id="${c.id}">${photo(c, sizes)}<p class="pl-of">${choose(c, `data-ver="${c.id}"`)}<span>${usd(row(c)[2])}</span></p><p>${cost(v)}${c === c0 ? '' : far(v, l)}</p>${guest && guest.fav === c.id && l.cars.length > 1 ? `<p class="vote"><b>${esc(who(guest.name))}</b> likes this one best.</p>` : ''}${note(c)}<p class="pl-do">${guest ? `<label class="fav"><input type="radio" name="pick" value="${c.id}"${pick === c.id ? ' checked' : ''}><span>I’d pick this one</span></label>` : `<button type="button" class="btn" data-lead="${c.id}">Make this my plan</button><button type="button" class="drop" data-drop="${c.id}" aria-label="Remove the ${esc(name(c))}">Remove</button>`}</p></li>`; };
    const near = id => { const c = { id, v: '', x: {} }, v = view(c, {}); return `<li>${photo(c, sizes)}<p>${esc(row(c)[1])}, ${usd(row(c)[2])}</p><p>${cost(v)}${far(v, l)}</p>${S.button(id, name(c), true)}</li>`; };
    $('more').hidden = !rest.length; $('more').innerHTML = `<h2>${guest ? rest.length > 1 ? 'Which one would you pick?' : 'Would you pick it?' : 'Also in your plan'}</h2><ul class="pl-cars">${rest.map(card).join('')}</ul>`;
    $('near').hidden = !add.length; $('near').innerHTML = `<h2>Close to the ${esc(short(c0))}</h2><ul class="pl-cars">${add.map(near).join('')}</ul>${add.length && shown(c0).quote != null ? '<p class="note">For these, the insurance is our estimate, not a quote.</p>' : ''}`; S.paint($('near'));
  }

  // --- The figures, one row each, the better one black. What we think of the car comes first. ---
  const fact = (c, key) => { const x = X.cars[c.id], r = row(c)[0], own = x.by[r]?.[3]; if (key === 'price') return [row(c)[2], usd(row(c)[2])]; if (key === 'month') { const v = shown(c), out = M.KEYS.some(k => v.sum[k] == null); return [v.m.all, v.n, v.fake.length ? 'example' : out ? 'open' : '', out ? v.only || `Before ${v.fuel.toLowerCase()}` : v.fake.length ? 'With an example' : 'Estimate']; } if (key === 'own') { const n = guest ? c.five : five(c); return n ? [n, usd(n), '', 'Estimate'] : null; } return own && key in own ? own[key] || null : x.f[key]; };
  // Which cars have the best figure in a row, and which come so close that it makes no difference: none where one of them has no figure, where the figures measure different things, or where one counts an example.
  const L = F.LEAD, LEAD = { price: L.price, month: 5, own: L.own, gas: L.mpg, trunk: L.cargo, leg: L.leg, tow: L.tow };
  const tops = (r, l) => { const v = l.map(c => fact(c, r[1])); if (l.length < 2 || !r[2] || v.some(x => !x || x[2] === 'example') || new Set(v.map(x => x[2] || '')).size > 1) return []; const n = v.map(x => x[0]), best = Math[r[2] > 0 ? 'max' : 'min'](...n), by = v[0][2] === 'electric' ? L.range : LEAD[r[1]] || 1, at = n.flatMap((x, i) => Math.abs(x - best) < by - 1e-6 ? [i] : []); return at.length === n.length ? [] : at; };
  function figures(l) {
    const l_ = l.cars, cell = f => l_.map((c, i) => `<td>${f(c, i) || '<span class="none">Not listed</span>'}</td>`).join(''), line = (t, f, cls = '') => `<tr${cls && ` class="${cls}"`}><th scope="row">${t}</th>${cell(f)}</tr>`, has = f => l_.some(f);
    $('facts').style.setProperty('--n', l_.length);
    $('table').innerHTML = `<colgroup><col>${'<col class="v">'.repeat(l_.length)}</colgroup><thead><tr><td></td>${l_.map(c => `<th scope="col">${esc(name(c))}</th>`).join('')}</tr></thead><tbody>${line('Version', c => esc(row(c)[1]), 'txt')}${has(c => X.cars[c.id].say) ? line('In short', c => esc(X.cars[c.id].say || ''), 'txt') : ''}${X.rows.map(r => { const t = tops(r, l_); return has(c => fact(c, r[1])) ? line(r[0], (c, i) => { const v = fact(c, r[1]); return v && `<span class="${v[2] === 'none' ? 'none' : `fig${!t.length || t.includes(i) ? '' : ' n'}`}">${esc(v[1])}</span>${v[3] ? `<small>${esc(v[3])}</small>` : ''}`; }) : ''; }).join('')}${has(c => X.cars[c.id].next) ? line('Coming next', c => X.cars[c.id].next ? `<a href="${root}coming/#${X.cars[c.id].next[1]}">${esc(X.cars[c.id].next[0])}</a>` : '<span class="none">Nothing we know of</span>', 'txt') : ''}</tbody>`;
    $('names').innerHTML = `<div><span></span>${l_.map(c => `<b>${esc(short(c))}</b>`).join('')}</div>`; $('roll').scrollLeft = 0;
    const say = l_.map(() => []); for (const r of X.rows) { const t = tops(r, l_); if (t.length === 1 && r[3]) say[t[0]].push(r[3]); }
    $('wins').textContent = say.map((w, i) => w.length && `The ${short(l_[i])} ${and(w.slice(0, 2)).replace(/^has (.*) and has /, 'has $1 and ')}.`).filter(Boolean).slice(0, 3).join(' ');
  }

  // --- The part that sends: a name, the message as it will read, and what the other person gets ---
  const words = () => { if (guest) return pick ? `I’d pick the ${short({ id: pick })}.${said.w ? ` ${said.w}${/[.!?]$/.test(said.w) ? '' : '.'}` : ''}` : ''; const l = mine(), c = first(l), n = l.cars.map(short); return n.length === 1 ? `The car I’m looking at: ${name(c)}, about ${view(c, {}).n} a month. What do you think?` : `${count(n.length)} I’m looking at: ${and(n)}. Which one would you pick?`; };
  const read = () => { const w = words(); $('mail').hidden = !w; $('mail').innerHTML = `${esc(w)} <u>The link</u>`; };
  function panel(l) {
    const share = !!navigator.share, p = guest && pick ? short({ id: pick }) : '';
    $('sendH').textContent = guest ? 'Send your pick back' : 'Send it to someone'; $('sendP').textContent = guest ? p ? `You’d pick the ${p}.` : 'Pick a car above first.' : 'They see your cars, notes and monthly costs, pick one, and send it back. Your age, state and credit stay with you. The link holds the list. We don’t keep a copy.';
    $('nameL').textContent = guest ? 'Your first name' : 'Your first name, if you like'; if (document.activeElement !== $('name')) $('name').value = guest ? said.n : l.name; $('whyBox').hidden = !guest; if (document.activeElement !== $('why')) $('why').value = said.w;
    $('main').textContent = share ? guest ? 'Send it back' : 'Send the plan' : 'Copy the message'; $('main').disabled = $('copy').disabled = !!guest && !pick; $('copy').hidden = !share; $('peek').hidden = !!guest && !trial; $('peek').textContent = guest ? 'See what comes back' : 'See what they’ll see'; $('peek').disabled = !!guest && !pick; $('keep').hidden = !guest || trial;
    $('out').hidden = true; $('told').textContent = ''; read();
  }

  // --- All of it ---
  const mine = () => { const l = S.load(); l.cars = l.cars.filter(c => BY[c.id]); return l; }, ORDER = { now: ['left', 'deal', 'more', 'facts'] };
  function draw() {
    const l = guest || mine(), n = l.cars.length, { when } = kept(); document.body.classList.toggle('guest', !!guest); $('none').hidden = n > 0;
    for (const id of ['top', 'more', 'near', 'send']) $(id).hidden = !n; for (const id of ['left', 'deal']) $(id).hidden = !n || !!guest; $('facts').hidden = n < 2; document.title = n && guest ? `${who(guest.name)} sent you a plan` : 'My plan';
    if (!n) { stood = ''; return S.paint(); } const box = $('turn'), at = ORDER[when] || ['left', 'more', 'facts', 'deal']; if ([...box.children].map(e => e.id).join() !== at.join()) box.append(...at.map($));
    hero(l); if (!guest) { left(l); sheet(l); } more(l); if (n > 1) figures(l); panel(l); globalThis.sharpen?.($('top'));
  }
  const edit = f => { const l = S.load(); f(l); S.save(l); }, go = id => $(id).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }), up = () => { scrollTo({ top: 0, behavior: 'instant' }); ($('title') || $('none').querySelector('h1')).focus({ preventScroll: true }); };
  const mark = () => { const l = S.load(); if (!l.key) { l.key = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join(''); S.save(l); } return mine(); };
  const mail = () => guest ? { ...sent(guest), r: [said.n, pick, said.w] } : sent(mark());
  async function copy() {
    const u = link(mail()); try { await navigator.clipboard.writeText(`${words()}\n${u}`); $('told').textContent = 'Copied, with the link. Paste it into a chat or an email.'; $('out').hidden = true; }
    catch { $('out').hidden = false; $('url').value = u; $('url').focus(); $('url').select(); $('told').textContent = 'Copy this link and paste it into a message.'; }
  }
  async function send() { if (!navigator.share) return copy(); try { await navigator.share({ title: guest ? 'My pick' : 'My car plan', text: words(), url: link(mail()) }); $('told').textContent = 'Sent.'; } catch (e) { if (e.name !== 'AbortError') copy(); } }
  // A pick that came back is kept with the list. A second one from the same person replaces the first.
  const take = r => edit(l => { l.got = [...l.got.filter(g => g.n !== r.n), r]; });

  document.addEventListener('click', async e => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
    if (d.go) { e.preventDefault(); go(d.go); if (d.field) $(d.field).focus({ preventScroll: true }); }
    else if (d.drop) S.toggle(d.drop, name({ id: d.drop })); else if (d.lead) { edit(l => { l.fav = d.lead; }); draw(); up(); } else if (d.out) { const id = first(mine()).id; edit(l => { delete l.cars.find(c => c.id === id).x[d.out]; }); draw(); }
    else if (d.when) { const k = kept(); try { localStorage.setItem(PLAN, JSON.stringify({ ...k, when: k.when === d.when ? '' : d.when })); } catch {} const y = b.getBoundingClientRect().top; draw(); const same = document.querySelector(`[data-when="${d.when}"]`); scrollBy({ top: same.getBoundingClientRect().top - y, behavior: 'instant' }); same.focus({ preventScroll: true }); }
    else if (b.id === 'main') send(); else if (b.id === 'copy') copy(); else if (b.id === 'print') print(); else if (b.id === 'whole') { $('sheet').classList.add('all'); $('sheet').focus({ preventScroll: true }); }
    else if (b.id === 'copyS') { try { await navigator.clipboard.writeText(plain(mine())); $('toldS').textContent = 'Copied. Paste it into your notes or an email.'; } catch { $('toldS').textContent = 'Your browser didn’t allow the copy.'; } }
    else if (b.id === 'peek') { if (!guest) { const l = mark(); guest = unpack(pack(sent(l))); trial = true; pick = ''; said = { n: '', w: '' }; } else { take({ n: said.n, id: pick, w: said.w }); guest = null; trial = false; } stood = ''; draw(); up(); }
    else if (b.id === 'home') { guest = null; trial = false; stood = ''; draw(); up(); }
    else if (b.id === 'keep') { const l = S.load(), more = guest.cars.filter(c => !l.cars.some(o => o.id === c.id)); if (l.cars.length + more.length > S.MAX) return S.tell(`That would be more than ${S.MAX} cars. Remove some from your own plan first.`, null, true); l.cars.push(...more.map(c => ({ id: c.id, w: '', v: c.v }))); S.save(l); S.tell(more.length ? `${more.length === 1 ? 'One car' : `${more.length} cars`} added to your plan.` : 'They are all in your plan already.', null, true); }
  });
  document.addEventListener('change', e => {
    const t = e.target, id = t.id === 'ver' ? first(mine()).id : t.dataset.ver; if (t.name === 'pick') { pick = t.value; panel(guest); }
    if (id) { edit(l => { l.cars.find(c => c.id === id).v = t.value; }); draw(); (t.id ? $(t.id) : document.querySelector(`[data-ver="${id}"]`))?.focus({ preventScroll: true }); }
  });
  document.addEventListener('input', e => {
    const t = e.target; if (t.dataset.note) edit(l => { const c = l.cars.find(c => c.id === t.dataset.note); if (c) c.w = S.text(t.value, S.NOTE); });
    if (t.id === 'name') { if (guest) said.n = S.text(t.value, 24); else edit(l => { l.name = S.text(t.value, 24); }); } if (t.id === 'why') { said.w = S.text(t.value, S.NOTE); read(); }
  });
  document.addEventListener('shortlist', () => { if (!guest) draw(); });
  $('roll').addEventListener('scroll', () => { const e = $('names').firstElementChild; if (e) e.style.transform = `translateX(${-$('roll').scrollLeft}px)`; }, { passive: true });
  const framed = globalThis.top !== globalThis.self; $('print').hidden = framed; $('copyS').classList.toggle('main', framed); // a page inside another one can't print

  // Opened from a link: a pick coming back to its own list, or a list from someone else.
  function arrive() {
    const o = /^#list-/.test(location.hash) && unpack(location.hash), l = S.load(); if (!o) { if (/^#list-/.test(location.hash)) S.tell('That link isn’t complete. Ask for it again.'); return draw(); }
    if (o.key && o.key === l.key) { if (o.reply) { take(o.reply); history.replaceState(null, '', location.pathname); } return draw(); }
    if (o.reply) { o.back = true; o.name = o.reply.n; o.fav = o.reply.id; o.cars = o.cars.map(c => c.id === o.reply.id ? { ...c, w: o.reply.w || c.w } : c); } guest = o; trial = false; pick = ''; stood = ''; draw();
  }
  addEventListener('hashchange', arrive); addEventListener('pageshow', e => { if (e.persisted) draw(); }); arrive();
}
