// "What should your CR-V have?": tick a feature, its place lights up on the car seen from above, and the cheapest trim that has everything you ticked comes up. The same rules pick it as on the car's own page (js/pick.js).
// Whoever would rather start from a trim changes it in the bar, or opens the list of all trims below: the car then shows what that one adds.
globalThis.Gets = (() => {
  const { usd, short } = Facts, at = (v, id) => v[id] ?? v.all, V = Versions, WHEELS = { FWD: 'Front-wheel', RWD: 'Rear-wheel', AWD: 'All-wheel', '4WD': 'Four-wheel' }, SMALL = matchMedia('(max-width:899px)'), PHONE = matchMedia('(max-width:760px)'), { MORE, plain, grouped, never, low, and, sorted, pack, called, cost, old, extras, cab, below, drives, step, slug, spoken, wishes } = Steps;
  const LETTER = { standard: 's', option: 'o', none: 'n' };
  // x: { $, esc, calm, car, deep, units, use, top, ready }. `top` gives the car's picture from above, and `ready` waits until it has its paint.
  function open(x) {
    const { $, esc } = x, box = $('features'); let group = 'wish', want = [], on = null, hand = false, home = '', mine = false, whole = false, scenes = null, tags = null, sizes = null, picks = {}, seen = '', now = '', stock = null;
    // Some features also have a view from the driver's seat (js/seat.js). It comes first; the button on the picture leads to the car from above and back.
    const seat = $('getsSeat') && Seat.open($('getsSeat'), { calm: x.calm }), eye = $('getsEye'); let high = false;
    // Everything this car can have. `top` starts with what tells its trims apart: the wishes of js/versions.js first, then the features that matter most.
    // What is confirmed comes first: whatever the first trim, or two in five of them, leaves open waits at the end.
    function goods(c, d, U, first) {
      const key = `${c.id}${U.lb(1000)}`; if (stock?.key === key) return stock; const gone = never(d), fs = sorted(d).filter(f => !gone.includes(f)), kind = grouped(d), sale = V.sale(d);
      const all = fs.map(f => ({ id: slug(f.name), f, text: plain(f), words: spoken(plain(f)), icon: Signs.of(f.name)[0], scene: Signs.scene(f.name), group: kind(f), is: t => at(f.trims, t.id) })), top = [], more = [], told = new Set();
      for (const w of wishes(d, U)) {
        // One feature is meant, so that is the one to tick. Where several count, such as a moonroof and a glass roof, the wish is a thing of its own.
        const own = w.own.map(f => all.find(o => o.f === f)); if (w.one) { own[0].also = [w.key]; top.push(own[0]); continue; }
        const same = own.find(o => o.f === w.same), o = { ...w, id: w.key, also: w.way ? [w.way] : own.map(o => o.id), tell: MORE.find(m => m[1] === w.way)?.[2], group: same?.group || 'wish' };
        top.push(o); if (same) all[all.indexOf(same)] = o; else { more.push(o); own.forEach(o => told.add(o)); }
      }
      const differs = o => sale.some(t => o.is(t) === 'standard') && sale.some(t => o.is(t) !== 'standard'), open = o => +(o.is(first || sale[0]) === undefined || sale.filter(t => o.is(t) === undefined).length >= sale.length * .4), rest = all.filter(o => !top.includes(o) && !told.has(o)).sort((a, b) => open(a) - open(b) || differs(b) - differs(a) || V.rank(a.f) - V.rank(b.f));
      return stock = { key, gone: gone.map(f => ({ text: plain(f), group: kind(f) })), all: [...more, ...all], top: [...top, ...rest].slice(0, Math.max(12, top.length)).sort((a, b) => open(a) - open(b)) };
    }
    const facts = () => { const c = x.car(), d = c && x.deep(c.id); return d?.features?.length ? { c, d, U: x.units(), sale: V.sale(d), t: V.sale(d).find(o => o.id === c.version) || V.sale(d)[0] } : null; };
    // What js/pick.js needs to know: what each trim offers of everything that is ticked.
    const asked = ({ c, d, U, sale }) => { const G = goods(c, d, U), l = want.map(k => G.all.find(o => o.id === k)); return { short: short(c), wish: l.map(o => [o.id, o.text, o.words]), trims: sale.map(t => ({ i: t.id, n: V.called(t), p: t.price, s: l.map(o => LETTER[o.is(t)] || '?').join('') })) }; };
    // Whether a trim has one thing, for how much, and which is the cheapest that has it.
    function said({ c, d, sale, t }, o) {
      const s = o.is(t), first = sale.find(q => o.is(q) === 'standard'), extra = sale.find(q => o.is(q) === 'option'), name = called(d, t), p = s === 'option' && o.f && pack(d, o.f, t);
      if (s === 'standard') return [`Comes with the ${name}.`, sale.every(q => o.is(q) === 'standard') ? `Every ${short(c)} has it.` : first === t ? 'No cheaper one has it.' : ''];
      if (s === 'option') return [`Costs extra on the ${name}${p ? `${p.adds ? `: ${cost(p)}${old(p)},` : ','} in the ${p.name.replace(/ package$/i, '')} package` : ''}.`, first ? `It is included from the ${V.called(first)}, ${usd(first.price)}.` : 'No trim includes it.', first];
      if (s === 'none') return [`Not on the ${name}.`, first ? `The cheapest one with it is the ${V.called(first)}, ${usd(first.price)}.${extra && extra.price < first.price ? ` The ${V.called(extra)} offers it for extra money.` : ''}` : extra ? `The ${V.called(extra)}, ${usd(extra.price)}, offers it for extra money.` : '', first || extra];
      return [`Not confirmed for the ${name} yet.`, 'Ask the dealer before you count on it.'];
    }
    // The same in a word or two: whether it comes with the trim on show, or from which price on.
    function worth({ d, sale, t }, o) { const s = o.is(t), p = s === 'option' && o.f && pack(d, o.f, t), first = sale.find(k => o.is(k) === 'standard'); return s === 'standard' ? 'Included' : s === 'option' ? p?.adds ? `Package, +${usd(p.adds)}` : 'Costs extra' : s === 'none' ? first ? `From ${usd(first.price)}` : 'Extra on some' : 'Not confirmed'; }
    function draw() {
      const q = facts(); box.hidden = !q; document.querySelectorAll('[data-go=features]').forEach(b => { b.hidden = box.hidden; }); if (box.hidden) return;
      const { c, d, U, sale, t } = q; if (now !== c.id) { now = c.id; want = []; on = null; hand = false; group = 'wish'; high = false; }
      const G = goods(c, d, U, t), T = V.table(d), row = T.rows.find(r => r.cells.includes(t)), from = below(T, t), name = called(d, t), small = SMALL.matches, get = id => G.all.find(o => o.id === id), moved = seen !== t.id;
      // A trim that was put on somewhere else starts with the whole car again.
      want = want.filter(get); if (moved && seen && !mine) on = null; seen = t.id; const f = on && get(on) || null; if (!f) on = null;
      const kinds = [['wish', 'Start here', G.top], ...Object.entries(Signs.GROUPS).map(([k, n]) => [k, n, G.all.filter(o => o.group === k)])].filter(l => l[2].length); if (!kinds.some(k => k[0] === group)) group = kinds[0][0]; const all = kinds.find(k => k[0] === group)[2];
      // A small screen starts with six things. The rest, and the lists by kind, come with one tap.
      const list = small && !whole && group === 'wish' && all.length > 7 ? all.filter((o, i) => i < 6 || want.includes(o.id) || o === f) : all, brief = list !== all; box.classList.toggle('brief', brief); $('getsAll').hidden = !brief;
      $('getsH').textContent = `What should your ${short(c)} have?`;
      bar(d, T, t, row);
      $('getsTabs').innerHTML = kinds.map(([k, n, l]) => { const m = k !== 'wish' && l.some(o => want.includes(o.id)); return `<button type="button" id="gg-${k}" data-group="${k}" aria-pressed="${k === group}">${n}${m ? '<i title="Has one of your picks"></i>' : ''}</button>`; }).join('');
      // What is on show: what it does, and which trim has it. On a small screen it opens in the list, right under what was tapped.
      const tell = f && (() => { const [a, b, to] = said(q, f), aka = f.f && f.group !== 'wish' && f.text.toLowerCase() !== f.f.name.toLowerCase(), more = f.f?.note; return [`<p>${esc(f.tell || f.f.plain)}</p>`, `<p class="has"><b>${esc(a)}</b> ${esc(b)}</p>${to && to !== t ? `<button type="button" class="btn" data-ver="${esc(to.id)}" data-keep>Switch to the ${esc(V.called(to))}</button>` : ''}${aka || more ? `<p class="aka">${[aka && `Also called ${esc(low(f.f.name))}.`, more && esc(more)].filter(Boolean).join(' ')}</p>` : ''}`]; })();
      $('getsList').innerHTML = list.map((o, i) => {
        return `<button type="button" id="gf${i}" data-ask="${esc(o.id)}" data-s="${o.is(t) || 'ask'}" aria-pressed="${want.includes(o.id)}"${o === f ? ' class="here"' : ''}>${Signs.icon(o.icon)}<span>${esc(o.text)}</span><small>${worth(q, o)}</small></button>${o === f && small ? `<div class="g-more" role="status">${tell.join('')}</div>` : ''}`;
      }).join('');
      const have = l => l.filter(o => o.group !== 'wish' && o.is(t) === 'standard').length, total = G.all.filter(o => o.group !== 'wish'), gone = G.gone.filter(o => o.group === group); $('getsKey').innerHTML = (want.length ? '<button type="button" id="getsClear">Clear my picks</button>' : '') + (group === 'wish' ? `<b>${have(total)} of ${total.length}</b> features come with the ${esc(name)}.${brief ? '' : ' The other lists have them all.'}` : `<b>${have(list)} of ${list.length}</b> come with the ${esc(name)}.${gone.length ? `<span>Not offered on the ${esc(short(c))}: ${esc(and(gone.map(o => low(o.text))))}.</span>` : ''}`);
      answer(q, T, from, f, tell, small, get);
      const src = [...new Set(d.features.flatMap(o => o.src).filter((k, i, l) => (f?.f ? f.f.src : l).includes(k)).flatMap(k => d.sources.filter(s => s.id === k).map(s => `<a href="${esc(s.url)}">${esc(new URL(s.url).hostname.replace('www.', ''))}</a>`)))].slice(0, 4), view = f?.f && seat?.of(f.f.name), sit = !!view && !high;
      $('getsNote').innerHTML = `The pictures show how a feature works in general, not how well this car does it. ${sit ? `${view.note} ` : ''}No feature replaces a driver who looks. Checked ${esc(Facts.day(d.checked))}. Source: ${src.join(', ')}.`;
      if ($('getsRange').open) steps(q, T);
      $('getsBack').hidden = !f; box.classList.toggle('sit', sit); if (sit) seat.show(f.f.name); else seat?.hide(); if (eye) { eye.hidden = !view; eye.textContent = sit ? 'See it from above' : 'See it from the driver’s seat'; } $('getsPlay').hidden = !f || sit || x.calm.matches;
      if (!scenes) return; const pic = x.top(c, sizes), wide = on === 'screen' && [t, from].map(o => o && at(d.specs?.find(s => s.key === 'screen')?.values || {}, o.id)); scenes.car({ ...pic, ...(wide && wide.every(Boolean) && { screens: wide }) });
      $('getsRoad').setAttribute('aria-label', f ? `The ${short(c)} from above. ${f.tell || f.f.plain}` : `The ${short(c)} from above.${want.length ? ` Lit up: ${and(want.map(k => low(get(k).text)))}.` : ''}`);
      if (f) { sit ? scenes.show('whole') : scenes.show(f.scene) || scenes.show('whole'); return dots([]); }
      const before = scenes.key; scenes.show(scenes.open() ? 'open' : 'whole');
      // The whole car: what is ticked is lit. Around it stand the open list or, after a trim was picked by hand, what that trim adds.
      const adds = hand && !want.length && from ? step(d, t, from, U).add.sort((a, b) => a.rank - b.rank).map(o => ({ ...o, id: o.feat && named(G, o.more ? o.key : slug(o.feat))?.id, scene: o.key })) : null;
      dots([...want.map(get), ...(adds || list).filter(o => !want.includes(o.id))].map(o => ({ key: o.scene, icon: Signs.icon(o.icon), text: esc(o.text), note: o.is ? esc(worth(q, o)) : '', name: o.id, tap: o.id && esc(o.id), lit: want.includes(o.id), off: !adds && !want.includes(o.id) && o.is(t) !== 'standard' })), before !== scenes.key ? 620 : moved ? 60 : 0);
    }
    // The line over or under the picture: the trim that comes up. A tap on its name changes it, and beside it stands how it is driven.
    function bar(d, T, t, row) {
      // A long range is split into bodies or engines, which stand as groups in the menu.
      const cut = V.split(d, T), of = (r, k) => r.cells.filter(o => o && (k == null || cut.of(o) === k)), opts = k => T.rows.map((r, i) => [r, i, of(r, k)]).filter(l => l[2].length).map(([r, i, l]) => `<option value="${i}|${esc(k ?? '')}"${r === row && (k == null || k === cut.of(t)) ? ' selected' : ''}>${esc(cut ? cut.short(r) : r.name)}, ${usd(Math.min(...l.map(o => o.price)))}</option>`).join('');
      $('getsPick').innerHTML = cut ? cut.names.map(k => `<optgroup label="${esc(k)}">${opts(k)}</optgroup>`).join('') : opts(); $('getsNow').textContent = row.name; $('getsFor').textContent = usd(t.price);
      // How it drives, in the words that tell the ones on offer apart: the wheels where the engine is the same, the engine where the wheels are.
      const cells = row.cells.map((o, i) => o && (!cut || cut.of(o) === cut.of(t)) && [i, o]).filter(Boolean), one = k => new Set(cells.map(l => l[1][k])).size < 2, word = (o, i) => one('powertrain') && WHEELS[o.drive] || (one('drive') && /^(Gas|Diesel|Hybrid|Plug-in)/.exec(T.cols[i])?.[0]) || T.cols[i].replace(/ drive$/, '').replace('Plug-in hybrid', 'Plug-in');
      const kinds = cells.map(([i, o]) => [o, word(o, i)]), how = $('getsHow'); how.hidden = kinds.length < 2; how.firstElementChild.textContent = kinds.find(l => l[0] === t)[1]; how.lastElementChild.innerHTML = kinds.map(([o, n]) => `<option value="${esc(o.id)}"${o === t ? ' selected' : ''}>${esc(n)}, ${usd(o.price)}</option>`).join('');
    }
    // The answer: why this trim. Beside it stands the feature on show, what is ticked, or what the trim is about.
    function answer(q, T, from, f, tell, small, get) {
      const { c, d, t, U } = q, D = asked(q), r = Pick.find(D, want), me = r.all.find(o => o.t.i === t.id), n = want.length, all = n < 2 ? 'your pick' : n < 3 ? 'both picks' : `all ${n} picks`, ok = me.got.filter(s => s === 's').length, name = called(d, t), leaves = !want.length && from ? step(d, t, from, U).lose : [], has = { standard: 'comes with it', option: 'costs extra', none: 'not on it' };
      const right = f ? small ? '' : `<div><h3>${esc(f.text)}</h3>${tell.join('')}</div>` : want.length ? `<div><h3>${want.length > 1 ? `Your ${want.length} picks` : 'Your pick'}</h3><ul class="g-mine">${want.map(get).map(o => `<li><button type="button" data-look="${esc(o.id)}">${Signs.icon(o.icon)}<span>${esc(o.text)}, <small>${has[o.is(t)] || 'not confirmed'}</small></span></button></li>`).join('')}</ul></div>`
        : t.adds || leaves.length ? `<div><h3>${from ? `What the ${esc(name)} adds` : `What comes with the ${esc(name)}`}</h3>${t.adds ? `<p>${esc(t.adds)}</p>` : ''}${leaves.length ? `<p class="leaves">It leaves out ${esc(and(leaves.map(o => low(plain(o)))))}.</p>` : ''}</div>` : '';
      // In a few words for a phone, where this line stays in sight over the picture.
      const why = !n ? me === r.all[0] ? `The cheapest ${short(c)}` : `${usd(t.price - r.all[0].t.p)} over the cheapest` : r.hit === me ? `The cheapest with ${all}` : ok === n ? `Has ${all}, for ${usd(t.price - r.hit.t.p)} more` : `${r.hit ? 'Has' : 'Comes closest: has'} ${ok} of ${n} picks`, b = $('getsWhy').closest('.g-bar'); $('getsWhy').textContent = why; b.classList.remove('long');
      // A name too long for the line takes it alone, and the price moves down to these words.
      if (small && $('getsNow').scrollWidth > $('getsNow').clientWidth) { b.classList.add('long'); $('getsWhy').textContent = `${usd(t.price)}, ${low(why).replace(/^the /, '')}`; }
      $('getsSay').innerHTML = `<div class="g-ans"><p class="g-tell">${Facts.whole(esc(Pick.answer(D, r, me.t, want)))}${!n && me === r.all[0] ? ' Tap what yours should have, and we go up only as far as needed.' : ''}</p><p class="acts"><a class="btn main" href="cars/${c.id}/#cost/${esc(t.id)}">What it costs to own</a></p></div>${right}`;
    }
    // Every step of the range under each other: what it costs more, what it brings, what it leaves out and what can be added. A long range is cut to the trims driven like the chosen one.
    function steps({ c, d, U, t, sale }, T) {
      const k = T.rows.find(r => r.cells.includes(t)).cells.indexOf(t), long = T.rows.length > 9, l = long ? T.rows.map(r => r.cells[k]).filter(Boolean) : T.rows.map(r => r.cells.filter(Boolean).sort((a, b) => a.price - b.price)[0]);
      $('getsRise').textContent = `What each step up adds${long && drives(t) ? ', ' + drives(t) : ''}`;
      const small = SMALL.matches, item = (o, i) => `<li>${i.feat ? `<button type="button" data-ver="${esc(o.id)}" data-feat="${esc(i.more ? i.key : slug(i.feat))}" data-see>` : '<span>'}${Signs.icon(i.icon)}${esc(i.text)}${i.feat ? '</button>' : '</span>'}</li>`;
      const best = sale.find(o => o.id === picks[c.id]);
      $('getsSteps').innerHTML = l.map(o => {
        const b = below(T, o), s = step(d, o, b, U), add = [...s.add].sort((a, b) => a.rank - b.rank), show = small && !b ? add.slice(0, 6) : add, same = b && b.name === o.name;
        const here = V.line(o) === V.line(t) ? ' class="now"' : '', ours = best && V.line(o) === V.line(best) ? `<small>Our pick${o === best ? '' : ', ' + drives(best)}</small>` : '', nothing = esc(same && cab(o) ? `The same features, with the ${low(cab(o))}.` : o.adds || 'None of the features we follow is new on this one.'), less = `${s.lose.length ? `<p class="less">Leaves out ${and(s.lose.map(f => esc(low(plain(f)))))}.</p>` : ''}${extras(d, o, s => Facts.whole(esc(s)))}`;
        if (PHONE.matches) {
          const two = add.filter(i => !/[,:]/.test(i.text)).slice(0, 2).map((i, k) => k ? low(i.text) : i.text), rest = add.length - two.length;
          return `<li${here} data-fold="step-${esc(o.id)}"><h4 data-head><span class="n">${esc(called(d, o))}${ours}</span><b>${b ? '+' + usd(o.price - b.price) : usd(o.price)}</b><span class="few">${two.length ? esc(and([...two, ...rest ? [`${rest} more`] : []])) : nothing}</span></h4><div class="rest"><p class="less">${b ? `${usd(o.price)} before delivery, ${usd(o.price - b.price)} more than the ${esc(V.line(b) === V.line(o) ? 'one ' + drives(b) : called(d, b))}.` : `${usd(o.price)} before delivery. The range starts here.`}</p>${add.length ? `<ul>${add.map(i => item(o, i)).join('')}</ul>` : ''}${less}<button type="button" class="btn" data-ver="${esc(o.id)}" data-see>See it on the car</button></div></li>`;
        }
        return `<li${here}><h4><button type="button" data-ver="${esc(o.id)}" data-see>${esc(called(d, o))}</button> <span>${usd(o.price)}</span>${ours}</h4><p class="plus">${b ? `<b>+${usd(o.price - b.price)}</b> <span>over the ${esc(V.line(b) === V.line(o) ? 'one ' + drives(b) : called(d, b))}</span>` : `<b>The start</b> <span>${add.length} features</span>`}</p><div>${add.length ? `<ul>${show.map(i => item(o, i)).join('')}</ul>` : `<p>${nothing}</p>`}${show.length < add.length ? `<button type="button" class="btn" data-ver="${esc(o.id)}" data-see>All ${add.length} on the car</button>` : ''}${less}</div></li>`;
      }).join(''); document.dispatchEvent(new Event('folds'));
    }
    // A dot for everything that has a place on the car, what is ticked first. Small pictures hold nine.
    const dots = (l, fresh) => tags.draw(l.filter(o => scenes.spot(o.key)).slice(0, $('getsRoad').clientWidth < 620 ? 9 : 14), scenes.spot, fresh, scenes.edge);
    // The trim changes everywhere in the showroom, and what is on show here stays.
    function wear(id) { const c = x.car(); if (c.version === id) return draw(); mine = true; x.use(c.id, id); mine = false; }
    const cheapest = () => { const D = asked(facts()), r = Pick.find(D, want); return (r.hit || r.near).t.i; };
    // One more thing, or one less. Without any, the trim from before the first tick comes back.
    function tick(id) { const had = want.includes(id); if (!want.length) home = facts().t.id; want = had ? want.filter(k => k !== id) : [...want, id]; on = had ? on === id ? null : on : id; high = false; hand = false; wear(want.length ? cheapest() : home); }
    // What a link asks for by short names: `us-ex/heated-front-seats`, or several with dots between them.
    const named = (G, k) => G.all.find(o => o.id === k) || G.all.find(o => o.also?.includes(k)), show = s => { const q = facts(); if (!q) return; const G = goods(q.c, q.d, q.U, q.t), l = String(s).split('.').map(k => named(G, k)).filter(Boolean); if (!l.length) return; want = [...new Set(l.map(o => o.id))]; on = want.length === 1 ? want[0] : null; hand = false; home = q.t.id; group = l.every(o => G.top.includes(o)) ? 'wish' : l.find(o => !G.top.includes(o)).group; draw(); };
    // Another row of the table, by hand: driven like now, or else the cheapest there of the same kind.
    const line = (i, kin) => { const { d, t } = facts(), T = V.table(d), cut = V.split(d, T), r = T.rows[i], l = r.cells.filter(o => o && (!cut || cut.of(o) === kin)), k = T.rows.find(r => r.cells.includes(t)).cells.indexOf(t); by((l.includes(r.cells[k]) ? r.cells[k] : l.find(o => o.drive === t.drive) || l.reduce((a, b) => b.price < a.price ? b : a)).id); };
    function by(id, keep = null) { hand = true; on = keep; wear(id); }
    box.addEventListener('click', e => {
      const b = e.target.closest('button'), id = b?.id; if (!b || !facts()) return; const { ver, group: g, ask, look, feat } = b.dataset, see = 'see' in b.dataset;
      if (ask) tick(ask); else if (look) { on = look; draw(); } else if (ver) { if (see && feat) { want = []; by(ver); show(feat); } else by(ver, 'keep' in b.dataset ? on : null); } else if (g) { group = g; on = null; draw(); } else if (id === 'getsBack') { on = null; draw(); } else if (id === 'getsAll') { const tiles = () => [...$('getsList').querySelectorAll('[data-ask]')], y = b.getBoundingClientRect().top, had = tiles().map(e => e.dataset.ask); whole = true; draw(); const next = tiles().find(e => !had.includes(e.dataset.ask)); if (next) { scrollBy({ top: next.getBoundingClientRect().top - y, behavior: 'instant' }); next.focus({ preventScroll: true }); } } else if (id === 'getsClear') { want = []; on = null; hand = false; wear(home || facts().t.id); (box.matches('.brief') ? $('gf0') : $('getsTabs').querySelector('[aria-pressed=true]')).focus({ preventScroll: true }); return; } else if (id === 'getsEye') { high = !high; draw(); } else if (id === 'getsPlay') { scenes.play(!scenes.playing); b.setAttribute('aria-pressed', scenes.playing); b.setAttribute('aria-label', scenes.playing ? 'Pause the picture' : 'Play the picture'); } else return;
      const same = id && $(id); if (same && !same.hidden) same.focus({ preventScroll: true }); else if (ask || look) $('getsBack').focus({ preventScroll: true }); else if (see || ver) $('getsPick').focus({ preventScroll: true, focusVisible: false });
      // On a phone the explanation opens in the list, so the page moves until it stands right under the picture.
      const here = ask && SMALL.matches && $('getsList').querySelector('.here'), behavior = x.calm.matches ? 'instant' : 'smooth';
      if (here) { const see = $('getsRoad').parentNode, under = 68 + $('getsPick').closest('.g-bar').offsetHeight + (getComputedStyle(see).position === 'sticky' ? see.offsetHeight : 0), a = here.getBoundingClientRect(), b = here.nextElementSibling.getBoundingClientRect(), y = b.bottom > innerHeight - 12 || a.top < under ? a.top - under : 0; if (y) scrollBy({ top: y, behavior }); }
      else if (see) box.querySelector('.g-room').scrollIntoView({ behavior });
    });
    $('getsList').addEventListener('pointerover', e => { const n = e.target.closest('[data-ask]')?.dataset.ask; if (n && tags && !on) tags.point(n); });
    $('getsPick').addEventListener('change', e => { const [i, k] = e.target.value.split('|'); line(+i, k); }); $('getsHow').addEventListener('change', e => by(e.target.value)); for (const m of [SMALL, PHONE]) m.addEventListener('change', () => scenes && draw());
    $('getsRange').addEventListener('toggle', () => { const q = facts(); if (q && $('getsRange').open) steps(q, V.table(q.d)); });
    // The pictures are fetched when this part of the page comes near.
    const near = new IntersectionObserver(async es => { if (!es.some(e => e.isIntersecting)) return; near.disconnect(); [sizes, picks] = await Promise.all(['top', 'picks'].map(f => fetch(`data/${f}.json`).then(r => r.json()).catch(() => ({})))); await x.ready?.(x.car(), sizes); scenes = Scenes.open($('getsRoad'), { calm: x.calm }); tags = Tags.open($('getsTags'), { calm: x.calm }); draw(); new ResizeObserver(() => { if (!on) draw(); }).observe($('getsRoad')); }, { rootMargin: '900px 0px' }); near.observe(box);
    return { draw, show, get want() { return want; }, get scenes() { return scenes; } };
  }
  return { open };
})();
