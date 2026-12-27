// Every spec of a car, trim by trim: one column per trim, one row per spec, and a line that runs as far as the figure stays the same.
// tools/build-pages.mjs writes the whole table into cars/<id>/trims/; in the browser the same code narrows it to what the visitor picks.
globalThis.Trims = (() => {
  const { usd } = Facts, V = globalThis.Versions, at = (v, id) => v && typeof v === 'object' ? v[id] ?? v.all : v;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ORDER = ['gas', 'mild hybrid', 'hybrid', 'plug-in hybrid', 'electric'], cap = s => s ? s[0].toUpperCase() + s.slice(1) : '', and = l => l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
  // The heading above a group of columns already says hybrid or plug-in, so the trim's own name can be short.
  const bare = t => t.name.replace(/\b(plug-in hybrid|plug-in|hybrid)\b/ig, '').replace(/\s+/g, ' ').trim() || t.name;
  const abroad = o => o.country === 'CA', money = o => n => (abroad(o) ? 'C' : '') + usd(n);

  function columns(d, o = {}) {
    let l = d.trims.filter(t => (t.country === 'CA') === abroad(o)); const cost = abroad(o) ? V.canada(d).price : t => t.price, many = new Set(l.map(t => t.powertrain)).size > 1, line = t => many ? bare(t) : t.name;
    if (o.kind) l = l.filter(t => t.powertrain === o.kind); if (o.awd) l = l.filter(t => /AWD|4WD/.test(t.drive)); if (o.cab) l = l.filter(t => V.cab(t) === o.cab); if (o.only?.length) l = l.filter(t => o.only.includes(t.id));
    const low = t => Math.min(...l.filter(x => x.powertrain === t.powertrain && line(x) === line(t)).map(x => cost(x) ?? 1e9)), rank = t => (ORDER.indexOf(t.powertrain) + 1) || 9, least = t => V.cab(t) ? Math.min(...l.filter(x => V.cab(x) === V.cab(t)).map(x => cost(x) ?? 1e9)) : 0;
    return [...l].sort((a, b) => rank(a) - rank(b) || low(a) - low(b) || line(a).localeCompare(line(b)) || least(a) - least(b) || (cost(a) ?? 1e9) - (cost(b) ?? 1e9)).map(t => ({ t, id: t.id, line: line(t), cab: V.cab(t), kind: t.powertrain }));
  }

  // Which way is better, where one clearly is. Everything else is only stated.
  const UP = 'hp torque mpg mpgCity mpgHwy evRange range mpge clearance tow payload cargo cargoMax cargo3 frontLeg rearLeg thirdLeg frontHead rearHead screen bedVol passengerVol approach departure'.split(' '), DOWN = ['l100km', 'turning', 'zero60', 'kwh100'];
  const METRIC = { in: [2.54, 'cm', 0], lb: [.4536, 'kg', 0], 'cu ft': [28.3168, 'L', 0], miles: [1.609, 'km', 0], gal: [3.785, 'L', 1], ft: [.3048, 'm', 1] };
  const INCH = ['wheelIn', 'screen', 'cluster']; // Canadians give wheels and screens in inches too
  const HAS = { standard: 'Included', option: 'Costs extra', none: 'Not offered' }, SHORT = { option: 'Extra', none: 'No' };

  // What people ask about first comes first.
  const PLACE = ['Price', 'Power', 'Performance', 'Fuel and charging', 'Cargo and towing', 'Comfort', 'Technology', 'Driver assistance', 'Roof', 'Wheels', 'Outside', 'Paint', 'Seat covers', 'Packages', 'Crash tests', 'Seats and room', 'Size'], place = g => (PLACE.indexOf(g) + 1) || 99;
  const PLUG = ['evRange', 'mpge', 'chargeKw', 'fastKw', 'port', 'kwh100'], plugs = t => /plug|electric/.test(t.powertrain);

  // Rows by group. A row holds one value per column; `k` tells equal neighbors apart, `s` is a feature's state.
  function groups(d, o = {}) {
    const cs = columns(d, o), north = abroad(o) && V.canada(d), cost = north ? north.price : t => t.price, first = Math.min(...cs.map(c => cost(c.t) ?? Infinity)), $ = money(o), out = new Map(), own = r => (r.country === 'CA') === abroad(o);
    const row = (group, r) => { if (r.cells.some(c => c)) (out.get(group) || out.set(group, []).get(group)).push(r); }, link = r => V.links(d, r.src), put = (group, label, cells, more = {}) => row(group, { label, cells, ...more });
    if (!north) put('Price', 'With delivery', cs.map(c => c.t.price != null && c.t.dest != null && { k: c.id, text: $(c.t.price + c.t.dest) }), { strong: true, plain: 'Before tax, dealer fees and options.' });
    else if (!north.full) put('Price', 'With delivery and fees', cs.map(c => north.all(c.t) && { k: c.id, text: $(north.all(c.t)) }), { strong: true, plain: 'Before tax and options.' });
    if (cs.length > 1) put('Price', 'More than the cheapest', cs.map(c => c.t.price != null && { k: cost(c.t), text: cost(c.t) > first ? $(cost(c.t) - first) : 'Cheapest' }));
    if (!north) put('Price', 'Delivery charge', cs.map(c => c.t.dest != null && { k: c.t.dest, text: $(c.t.dest) }), { plain: 'Every buyer pays it.' });
    else put('Price', 'Delivery and fees', cs.map(c => north.full || c.t.feesIncluded ? { k: 'in', text: 'In the price' } : c.t.dest ? { k: c.t.dest, text: $(c.t.dest) } : { k: 'not', text: 'Not published' }));
    const litres = north && d.specs.some(s => s.key === 'l100km' && cs.some(c => at(s.values, c.id) != null));
    for (const s of d.specs || []) {
      if (litres && s.key === 'mpg') continue;
      const v = cs.map(c => at(s.values, c.id)), num = v.some(x => typeof x === 'number'), m = north && !INCH.includes(s.key) && METRIC[s.unit], f = x => typeof x === 'number' ? (m ? +(x * m[0]).toFixed(m[2]) : x).toLocaleString('en-US') : cap(String(x)), best = num && (UP.includes(s.key) ? Math.max : DOWN.includes(s.key) ? Math.min : null)?.(...v.filter(x => typeof x === 'number')), lead = v.filter(x => x === best).length;
      put(s.group, s.label.replace(/, back seats/, ', seats').replace(/ \(Canada\)$/, ''), v.map((x, i) => x != null && x !== '' ? { k: String(x), text: f(x), good: x === best && lead <= v.length * .6 } : PLUG.includes(s.key) && !plugs(cs[i].t) && { k: 'no', text: 'No plug', s: 'none' }), { unit: num && !['people', 'hp'].includes(s.unit) ? m ? m[1] : s.unit : '', plain: s.plain, src: link(s) });
    }
    const states = (group, label, f, more) => { const l = cs.map(f); put(group, label, l.map(s => ({ k: s || '?', s: s || '?', text: HAS[s] || 'Not confirmed' })), { has: true, ...more }); };
    for (const f of d.features || []) if (cs.some(c => at(f.trims, c.id))) states(f.group, f.name, c => at(f.trims, c.id), { plain: [f.plain, f.note].filter(Boolean).join(' '), src: link(f) });
    for (const w of (d.wheels || []).filter(w => cs.some(c => w.trims.includes(c.id) || w.optionOn?.includes(c.id)))) states('Wheels', cap(w.name), c => w.trims.includes(c.id) ? 'standard' : w.optionOn?.includes(c.id) ? 'option' : 'none', { extra: w.adds, plain: w.tire ? `Tire size ${w.tire}.` : '', src: link(w), dot: w.hex });
    for (const p of (d.packages || []).filter(own)) states('Packages', p.name, c => p.trims.includes(c.id) ? 'option' : 'none', { extra: p.adds, most: p.addsMax, plain: `Includes ${p.includes.map(s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s).join(', ')}.${p.note ? ' ' + p.note : ''}`, src: link(p) });
    // Paint prices are shown only where the file confirms them.
    const unsure = (d.gaps || []).some(g => /paint/i.test(g) && /(not|isn.t|un)[\s-]?(known|confirmed)/i.test(g));
    for (const p of (d.colors || []).filter(own)) states('Paint', p.name, c => !p.trims.includes(c.id) ? 'none' : p.adds ? 'option' : 'standard', { extra: p.adds, dot: p.hex, src: link(p), offered: unsure });
    for (const p of (d.interiors || []).filter(own)) states('Seat covers', p.name, c => !p.trims.includes(c.id) ? 'none' : p.adds ? 'option' : 'standard', { extra: p.adds, dot: p.hex, src: link(p) });
    if (!abroad(o)) {
      const gov = (d.safety || []).filter(s => s.source === 'NHTSA'), of = (l, c) => l.find(s => !s.trims || s.trims.includes(c.id));
      for (const [k, n] of [['overall', 'Government rating, overall'], ['frontal', 'Front crash'], ['side', 'Side crash'], ['rollover', 'Rollover']]) put('Crash tests', n, cs.map(c => { const s = of(gov, c); return s && { k: String(s[k]), text: s[k] == null ? 'Not rated yet' : `${s[k]} of ${s.max || 5}` }; }), { unit: 'stars', src: gov[0] && link(gov[0]) });
      const ins = (d.safety || []).filter(s => s.source === 'IIHS'); for (const k of new Set(ins.flatMap(s => Object.keys(s.ratings || {})))) put('Crash tests', k, cs.map(c => { const v = of(ins, c)?.ratings?.[k]; return v && { k: v, text: v }; }), { plain: 'From the insurance industry’s own testers.', src: link(ins[0]) });
      put('Crash tests', 'Insurance Institute award', cs.map(c => { const s = of(ins, c); return s && { k: s.award || '-', text: s.award || 'None' }; }), { src: ins[0] && link(ins[0]) });
    }
    return { cs, list: [...out].sort((a, b) => place(a[0]) - place(b[0])).map(([name, rows]) => { const same = r => cs.length > 1 && r.cells.every(c => c && c.k === r.cells[0].k); return { name, rows: rows.filter(r => !same(r)), same: rows.filter(same) }; }) };
  }

  // Neighbors with the same value share one cell. A new kind of engine always starts a new one.
  const runs = (cs, cells) => cells.reduce((l, c, i) => { const p = l.at(-1); if (p && cs[i].kind === cs[i - 1].kind && (p.c ? c && p.c.k === c.k : !c)) p.n++; else l.push({ c, n: 1, edge: i > 0 && cs[i].kind !== cs[i - 1].kind }); return l; }, []);
  const site = l => l?.length ? ` Source: ${l.map(([h, u]) => `<a href="${esc(u)}">${esc(h)}</a>`).join(', ')}.` : '', dot = c => c ? `<i class="dot" style="background:${esc(c)}"></i>` : '';

  function table(d, o = {}) {
    const { cs, list } = groups(d, o), north = abroad(o) && V.canada(d), cost = north ? north.price : t => t.price, before = !north ? 'Before delivery' : north.full ? 'With delivery and fees' : north.known ? 'Before delivery and fees' : 'Plus delivery', $ = money(o), long = Math.max(...cs.map(c => $((north ? north.all(c.t) : c.t.price + (c.t.dest || 0)) || c.t.price || 0).length)), n = cs.length, span = (l, f) => l.reduce((a, c, i) => { const p = a.at(-1); if (p && f(c) === f(l[i - 1])) p.n++; else a.push({ c, n: 1, edge: i > 0 && c.kind !== l[i - 1].kind }); return a; }, []), all = o.all || `on all ${n}`;
    const kinds = span(cs, c => c.kind), edge = x => x ? ' edge' : '', drives = new Set(cs.map(c => c.t.drive)).size > 1;
    const head = `<div class="tt-head" role="rowgroup">${kinds.length > 1 ? `<div class="tr kinds" role="row"><span role="cell"></span>${kinds.map(k => `<span role="columnheader" class="${edge(k.edge)}" style="grid-column:span ${k.n}"><b>${esc(cap(k.c.kind))}</b></span>`).join('')}</div>` : ''}<div class="tr lines" role="row"><span role="cell"></span>${span(cs, c => c.kind + c.line).map(k => `<span role="columnheader" class="${edge(k.edge)}" style="grid-column:span ${k.n}"><b>${esc(k.c.line)}</b></span>`).join('')}</div>
${cs.some(c => c.cab) ? `<div class="tr cabs" role="row"><span role="cell"></span>${span(cs, c => c.kind + c.line + c.cab).map(k => `<span role="columnheader" class="${edge(k.edge)}" style="grid-column:span ${k.n}"><small>${esc(k.c.cab)}</small></span>`).join('')}</div>` : ''}
<div class="tr picks" role="row"><span role="cell">${before}</span>${cs.map((c, i) => `<span role="columnheader" class="${edge(i && c.kind !== cs[i - 1].kind)}"><button type="button" data-pick="${esc(c.id)}" aria-pressed="${!!o.picked?.includes(c.id)}" aria-label="${esc(`${V.called(c.t)}, ${c.t.price != null ? $(cost(c.t)) : 'price not confirmed'}`)}">${drives ? `<small>${esc(c.t.drive || '\u00a0')}</small>` : ''}${c.t.price != null ? $(cost(c.t)) : '<small>No price yet</small>'}</button></span>`).join('')}</div></div>`;
    const label = r => { const t = `${dot(r.dot)}${esc(r.label)}${r.unit ? ` <small>(${esc(r.unit)})</small>` : ''}${r.extra ? ` <small>+${$(r.extra)}${r.most ? ` to ${$(r.most)}` : ''}</small>` : ''}`; return r.plain || r.src?.length ? `<details><summary>${t}</summary><p>${esc(r.plain || '')}${site(r.src)}</p></details>` : `<span>${t}</span>`; };
    const cell = r => ({ c, n: w, edge: e }) => {
      const known = c && c.s !== '?', text = !known ? 'Not confirmed' : r.offered && c.s === 'standard' ? 'Offered' : c.text, brief = w > 1 || n < 6 ? null : known ? r.has && SHORT[c.s] : '?';
      return `<div role="cell" class="td${edge(e)}${known ? c.s ? ` ${{ standard: 'yes', option: 'pay', none: 'no' }[c.s]}` : c.good ? ' good' : '' : ' unsure'}" style="grid-column:span ${w}"><span>${brief ? `<abbr title="${esc(text)}">${brief}</abbr>` : esc(text).replace(/\//g, '/<wbr>').replace(/(?:super|turbo)(?=charged)/gi, '$&&shy;')}</span></div>`;
    };
    const body = list.map(g => {
      const yes = g.same.filter(r => r.has && r.cells[0].s === 'standard'), pays = g.same.filter(r => r.has && r.cells[0].s === 'option'), facts = g.same.filter(r => !r.has), says = r => `${dot(r.dot)}${esc(r.label)} <b>${esc(r.cells[0].text).replace(/[\d.]+-[a-z]+/g, '<span class="whole">$&</span>')}${r.unit ? ` ${esc(r.unit)}` : ''}</b>`;
      const count = g.rows.length, line = [facts.length && facts.map(says).join('<i>·</i>'), yes.length && `<span>Included ${all}:</span> ${yes.map(r => dot(r.dot) + esc(r.label)).join('<i>·</i>')}`, pays.length && `<span>Costs extra ${all}:</span> ${pays.map(r => `${dot(r.dot)}${esc(r.label)}${r.extra ? ` <b>+${$(r.extra)}</b>` : ''}`).join('<i>·</i>')}`].filter(Boolean);
      if (!g.rows.length && !line.length) return '';
      return `<div class="tg" role="rowgroup" id="t-${esc(g.name.toLowerCase().replace(/\W+/g, '-'))}"><h3 role="row"><span role="rowheader">${esc(g.name)}${n > 1 ? ` <small>${count ? `${count} difference${count > 1 ? 's' : ''}` : 'No difference'}</small>` : ''}</span></h3>${g.rows.map(r => `<div class="tr${r.strong ? ' strong' : ''}" role="row"><div class="th" role="rowheader">${label(r)}</div>${runs(cs, r.cells).map(cell(r)).join('')}</div>`).join('')}${line.length ? `<div class="same">${facts.length && n > 1 ? `<p><span>The same ${all}:</span> ${line.shift()}</p>` : ''}${line.map(l => `<p>${l}</p>`).join('')}</div>` : ''}</div>`;
    }).join('');
    return `<div class="tt" role="table" aria-label="Every spec by trim" style="--n:${n};--word:${Math.max(long > 8 ? long + 1 : 0, ...cs.flatMap(c => c.line.split(/[\s-]+/)).map(w => w.length))}">${head}${body}</div>`;
  }

  // The range as a staircase: what each line costs, and what it adds over the step before it. A plug-in is held against the hybrid of the same name.
  function steps(d, U = Facts.units(false)) {
    const cs = columns(d).filter(c => c.t.price), lines = []; for (const c of cs) { const l = lines.find(l => l.kind === c.kind && l.name === c.line); if (l) l.cs.push(c); else lines.push({ kind: c.kind, name: c.line, cs: [c] }); }
    const same = (a, b) => { for (const f of [(x, y) => x.cab === y.cab && x.t.drive === y.t.drive, (x, y) => x.cab === y.cab, (x, y) => x.t.drive === y.t.drive]) for (const x of a) { const y = b.find(y => f(x, y)); if (y) return [x.t, y.t]; } return [a[0].t, b.at(-1).t]; };
    return lines.map((l, i) => {
      const before = lines[i - 1], twin = before && before.kind !== l.kind && lines.slice(0, i).reverse().find(o => o.name === l.name), base = twin || (before && before.kind !== l.kind ? lines.find(o => o.kind === before.kind) : before), [t, from] = base ? same(l.cs, base.cs) : [l.cs[0].t];
      const g = from && V.gains(d, t, from, U), get = g ? [...(l.kind !== base.kind && /plug/.test(l.kind) && !g.get.some(s => /electric/.test(s)) ? ['Plugs in at home'] : []), ...g.get] : [];
      return { kind: l.kind, name: l.name, t, price: l.cs[0].t.price, cs: l.cs.map(c => c.t), from, more: from && t.price - from.price, adds: l.cs[0].t.adds || '', get, lose: g ? g.lose : [] };
    });
  }

  // The page: the filters, the picked trims and the head that stays in view.
  function open(id) {
    const $ = s => document.querySelector(s), box = $('#trims'), start = location.hash.slice(1), o = { picked: start === 'canada' ? [] : start.split('.').filter(Boolean) }; o.country = start === 'canada' || o.picked[0]?.startsWith('ca-') ? 'CA' : 'US'; let d = null, stuck = null;
    const get = () => d ? Promise.resolve(d) : fetch(box.dataset.file).then(r => r.json()).then(j => d = j);
    const strip = document.createElement('div'); strip.className = 'tt-stuck'; strip.setAttribute('aria-hidden', 'true'); box.before(strip);
    function dress() {
      const head = box.querySelector('.tt-head'), tt = box.querySelector('.tt'); strip.innerHTML = `<div class="tt-roll"><div class="tt" style="${tt.getAttribute('style')}">${head.outerHTML}</div></div>`; strip.querySelectorAll('button').forEach(b => { b.tabIndex = -1; });
      const roll = strip.firstElementChild; let who = 0; const sync = (a, b) => () => { if (who === b) return; who = a; b.scrollLeft = a.scrollLeft; requestAnimationFrame(() => { who = 0; }); }; roll.addEventListener('scroll', sync(roll, box), { passive: true }); box.onscroll = sync(box, roll); roll.scrollLeft = box.scrollLeft;
      stuck?.disconnect(); stuck = new IntersectionObserver(([e]) => strip.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0)); stuck.observe(head);
    }
    // On a phone the kinds of specs fold up, so all of them are in view at once.
    const slim = matchMedia('(max-width:760px)'), all = new Map(), few = new Map();
    function fold() {
      const shut = o.alone ? few : all;
      box.querySelectorAll('.tg').forEach((g, i) => {
        const h = g.querySelector('h3'), rows = [...g.children].slice(1), show = v => { rows.forEach(r => { r.hidden = !v; }); h.querySelector('button')?.setAttribute('aria-expanded', v); };
        if (!slim.matches) { const b = h.querySelector('button'); if (b) b.replaceWith(...b.childNodes); return rows.forEach(r => { r.hidden = false; }); }
        if (!h.querySelector('button')) { const b = document.createElement('button'), span = h.firstElementChild; b.type = 'button'; b.append(...span.childNodes); span.append(b); b.onclick = () => { shut.set(g.id, !shut.get(g.id)); show(!shut.get(g.id)); }; }
        if (!shut.has(g.id)) shut.set(g.id, !o.alone && i > 1); show(!shut.get(g.id));
      });
    }
    slim.addEventListener('change', fold);
    // Only what the chosen country has: its engines and cabs, its own notes, and links to kinds of specs that are there.
    function land() {
      const here = columns(d, { country: o.country }), four = here.map(c => /AWD|4WD/.test(c.t.drive || ''));
      document.querySelectorAll('[data-only]').forEach(e => { e.hidden = e.dataset.only !== o.country; });
      for (const k of ['kind', 'cab']) { const l = [...document.querySelectorAll(`[data-${k}]`)]; l.forEach(b => { b.hidden = !!b.dataset[k] && !here.some(c => c[k] === b.dataset[k]); }); if (l[0]) l[0].parentNode.hidden = l.filter(b => !b.hidden).length < 3; }
      document.querySelectorAll('[data-awd]').forEach(b => { b.parentNode.hidden = !four.includes(true) || !four.includes(false) || here.filter(c => !c.t.drive).length > 1; });
      for (const k of ['land', 'kind', 'cab']) document.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', (b.dataset[k] || null) === ((k === 'land' ? o.country : o[k]) || null)));
      document.querySelectorAll('[data-awd]').forEach(b => b.setAttribute('aria-pressed', !!o.awd));
    }
    function draw() {
      land();
      const only = o.alone ? o.picked : null, keep = box.scrollLeft; box.innerHTML = table(d, { ...o, only, all: o.alone ? `on ${o.picked.length === 2 ? 'both' : 'all ' + o.picked.length}` : undefined }); box.scrollLeft = keep; fold(); dress(); bar(); document.querySelectorAll('.leap a').forEach(a => { a.hidden = !document.getElementById(a.hash.slice(1)); });
    }
    function bar() {
      const n = o.picked.length; $('.narrow').hidden = !!o.alone; $('#alone').hidden = !n; $('#alone').innerHTML = o.alone ? `<button type="button" data-all>Show every trim</button>` : n < 2 ? '<span>Pick one more to compare</span><button type="button" data-none>Clear</button>' : `<button type="button" data-alone class="go1">Compare these ${n}</button><button type="button" data-none>Clear</button>`;
      document.querySelectorAll('[data-pick]').forEach(b => b.setAttribute('aria-pressed', o.picked.includes(b.dataset.pick)));
      history.replaceState(null, '', n ? '#' + o.picked.join('.') : o.country === 'CA' ? '#canada' : location.pathname);
    }
    document.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pick) { const k = b.dataset.pick; o.picked = o.picked.includes(k) ? o.picked.filter(x => x !== k) : [...o.picked, k].slice(-4); if (o.alone && o.picked.length < 2) o.alone = false; return o.alone ? get().then(draw) : bar(); }
      if ('alone' in b.dataset) { o.alone = true; return get().then(draw).then(() => $('#specs').scrollIntoView({ block: 'start' })); }
      if ('all' in b.dataset) { o.alone = false; return get().then(draw); }
      if ('none' in b.dataset) { o.picked = []; o.alone = false; return bar(); }
      if (b.dataset.kind != null || b.dataset.cab != null || 'awd' in b.dataset || b.dataset.land) {
        if (b.dataset.land) { o.country = b.dataset.land; o.kind = o.cab = null; o.awd = false; o.picked = []; o.alone = false; } else if (b.dataset.kind != null) o.kind = b.dataset.kind || null; else if (b.dataset.cab != null) o.cab = b.dataset.cab || null; else o.awd = !o.awd;
        get().then(draw);
      }
    });
    fold(); dress(); bar(); o.alone = o.picked.length > 1; if (o.alone || o.country === 'CA') get().then(draw).then(() => { if (start === 'canada') $('#specs').scrollIntoView({ block: 'start' }); });
  }
  // The kinds of specs, for the links above the table.
  const names = d => groups(d).list.map(g => [g.name, 't-' + g.name.toLowerCase().replace(/\W+/g, '-')]);
  return { columns, groups, names, table, steps, open, and, cap };
})();
