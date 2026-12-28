// Every spec of a car, trim by trim: one column per trim, one row per spec, and a line that runs as far as the figure stays the same.
// tools/trims-page.mjs writes the whole table into cars/<id>/trims/; in the browser the same code narrows it to what the visitor picks.
globalThis.Trims = (() => {
  const { usd } = Facts, V = globalThis.Versions, S = globalThis.Steps, Signs = globalThis.Signs, at = (v, id) => v && typeof v === 'object' ? v[id] ?? v.all : v;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ORDER = ['gas', 'mild hybrid', 'hybrid', 'plug-in hybrid', 'electric'], cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  // The heading above a group of columns already says hybrid or plug-in, so the trim's own name can be short.
  const bare = t => t.name.replace(/\b(plug-in hybrid|plug-in|hybrid)\b/ig, '').replace(/\s+/g, ' ').trim() || t.name;
  const abroad = o => o.country === 'CA', money = o => n => (abroad(o) ? 'C' : '') + usd(n);

  function columns(d, o = {}) {
    let l = d.trims.filter(t => (t.country === 'CA') === abroad(o)); const cost = abroad(o) ? V.canada(d).price : t => t.price, many = new Set(l.map(t => t.powertrain)).size > 1, line = t => many ? bare(t) : t.name;
    if (o.kind) l = l.filter(t => t.powertrain === o.kind); if (o.awd) l = l.filter(t => /AWD|4WD/.test(t.drive)); if (o.body) l = l.filter(t => V.body(d, t) === o.body); if (o.only?.length) l = l.filter(t => o.only.includes(t.id));
    const low = t => Math.min(...l.filter(x => x.powertrain === t.powertrain && line(x) === line(t)).map(x => cost(x) ?? 1e9)), rank = t => (ORDER.indexOf(t.powertrain) + 1) || 9, least = t => V.cab(t) ? Math.min(...l.filter(x => V.cab(x) === V.cab(t)).map(x => cost(x) ?? 1e9)) : 0;
    return [...l].sort((a, b) => rank(a) - rank(b) || low(a) - low(b) || line(a).localeCompare(line(b)) || least(a) - least(b) || (cost(a) ?? 1e9) - (cost(b) ?? 1e9)).map(t => ({ t, id: t.id, line: line(t), cab: V.cab(t), body: V.body(d, t), kind: t.powertrain }));
  }

  // Which way is better, where one clearly is. Everything else is only stated.
  const UP = 'hp torque mpg mpgCity mpgHwy evRange range mpge clearance tow payload cargo cargoMax cargo3 frontLeg rearLeg thirdLeg frontHead rearHead screen bedVol passengerVol approach departure'.split(' '), DOWN = ['l100km', 'turning', 'zero60', 'kwh100'];
  const METRIC = { in: [2.54, 'cm', 0], lb: [.4536, 'kg', 0], 'cu ft': [28.3168, 'L', 0], miles: [1.609, 'km', 0], gal: [3.785, 'L', 1], ft: [.3048, 'm', 1] };
  const INCH = ['wheelIn', 'screen', 'cluster']; // Canadians give wheels and screens in inches too
  const HAS = { standard: 'Included', option: 'Extra', none: 'Not offered', open: 'Price not confirmed' }, KIND = { standard: 'yes', option: 'pay', none: 'no' };

  // What people ask about first comes first.
  const PLACE = ['Price', 'Power', 'Performance', 'Fuel and charging', 'Cargo and towing', 'Comfort', 'Technology', 'Driver assistance', 'Roof', 'Wheels', 'Outside', 'Paint', 'Seat covers', 'Packages', 'Accessories', 'Crash tests', 'Seats and room', 'Size'], place = g => (PLACE.indexOf(g) + 1) || 99;
  const PLUG = ['evRange', 'mpge', 'chargeKw', 'fastKw', 'port', 'kwh100'], plugs = t => /plug|electric/.test(t.powertrain);

  // Rows by group. A row holds one value per column; `k` tells equal neighbors apart, `s` is a feature's state.
  function groups(d, o = {}) {
    const cs = columns(d, o), north = abroad(o) && V.canada(d), cost = north ? north.price : t => t.price, first = Math.min(...cs.map(c => cost(c.t) ?? Infinity)), $ = money(o), out = new Map(), own = r => (r.country === 'CA') === abroad(o);
    const row = (group, r) => { if (r.cells.some(c => c)) (out.get(group) || out.set(group, []).get(group)).push(r); }, link = r => V.links(d, r.src), put = (group, label, cells, more = {}) => row(group, { label, cells, ...more });
    if (!north) put('Price', 'With delivery', cs.map(c => c.t.price != null && c.t.dest != null && { k: c.id, text: $(c.t.price + c.t.dest) }), { strong: true, plain: 'Before tax, dealer fees and options.' });
    else if (!north.full) put('Price', 'With delivery and fees', cs.map(c => north.all(c.t) && { k: c.id, text: $(north.all(c.t)) }), { strong: true, plain: 'Before tax and options.' });
    if (cs.length > 1) put('Price', 'Over the lowest price', cs.map(c => c.t.price != null && { k: cost(c.t), text: cost(c.t) > first ? $(cost(c.t) - first) : 'Lowest' }));
    if (!north) put('Price', 'Delivery charge', cs.map(c => c.t.dest != null && { k: c.t.dest, text: $(c.t.dest) }), { plain: 'Every buyer pays it.' });
    else put('Price', 'Delivery and fees', cs.map(c => north.full || c.t.feesIncluded ? { k: 'in', text: 'In the price' } : c.t.dest ? { k: c.t.dest, text: $(c.t.dest) } : { k: 'not', text: 'Not published' }));
    const litres = north && d.specs.some(s => s.key === 'l100km' && cs.some(c => at(s.values, c.id) != null));
    for (const s of d.specs || []) {
      if (litres && s.key === 'mpg') continue;
      const v = cs.map(c => at(s.values, c.id)), num = v.some(x => typeof x === 'number'), m = north && !INCH.includes(s.key) && METRIC[s.unit], f = x => typeof x === 'number' ? (m ? +(x * m[0]).toFixed(m[2]) : x).toLocaleString('en-US') : cap(String(x)), best = num && (UP.includes(s.key) ? Math.max : DOWN.includes(s.key) ? Math.min : null)?.(...v.filter(x => typeof x === 'number')), lead = v.filter(x => x === best).length;
      put(s.group, s.label.replace(/, back seats/, ', seats').replace(/ \(Canada\)$/, ''), v.map((x, i) => x != null && x !== '' ? { k: String(x), text: f(x), good: x === best && lead <= v.length * .6 } : PLUG.includes(s.key) && !plugs(cs[i].t) && { k: 'no', text: 'No plug', s: 'none' }), { unit: num && !['people', 'hp'].includes(s.unit) ? m ? m[1] : s.unit : '', plain: s.plain, src: link(s) });
    }
    // What costs extra says how much, where that is known. `pay` gives the option or package that brings it.
    const states = (group, label, f, { pay, ...more } = {}) => put(group, label, cs.map(c => { const s = f(c) || '?', p = s === 'option' && pay?.(c.t), text = p?.adds < 0 ? `${$(-p.adds)} less` : p?.adds ? `+${$(p.adds)}${p.addsMax > p.adds ? ` to ${$(p.addsMax)}` : ''}` : HAS[s] || 'Not confirmed'; return { k: s + (s === 'option' ? text : ''), s, text, by: p?.by }; }), { has: true, ...more });
    for (const f of d.features || []) if (cs.some(c => at(f.trims, c.id))) { const [icon, name] = Signs.of(f.name); states(f.group, name, c => at(f.trims, c.id), { icon, plain: [f.plain, name.toLowerCase() !== f.name.toLowerCase() && `Also called ${S.low(f.name)}.`, f.note].filter(Boolean).join(' '), src: link(f), pay: t => { const p = S.pack(d, f, t); return p && { ...p, by: p.name }; } }); }
    for (const w of (d.wheels || []).filter(w => cs.some(c => w.trims.includes(c.id) || w.optionOn?.includes(c.id)))) states('Wheels', cap(w.name), c => w.trims.includes(c.id) ? 'standard' : w.optionOn?.includes(c.id) ? 'option' : 'none', { pay: () => w, plain: w.tire ? `Tire size ${w.tire}.` : '', src: link(w), dot: w.hex });
    for (const p of (d.packages || []).filter(own)) states('Packages', p.name, c => p.trims.includes(c.id) ? 'option' : 'none', { pay: () => p, plain: `${p.includes.length ? `Includes ${p.includes.map(s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s).join(', ')}.` : p.note ? '' : 'What it includes isn’t confirmed.'} ${p.note || ''}`.trim(), src: link(p) });
    // Paint prices are shown only where the file confirms them. What was only found for the 2026 model says so.
    const told = p => [p.addsNote && `Price from ${p.addsNote.replace(' price', '')}.`, p.priceYear === 2026 && 'Price read for the 2026 model.', p.note].filter(Boolean).join(' ');
    const unsure = (d.gaps || []).some(g => /paint/i.test(g) && /(not|isn.t|un)[\s-]?(known|confirmed)/i.test(g));
    for (const p of (d.colors || []).filter(own)) states('Paint', p.name, c => !p.trims.includes(c.id) ? 'none' : p.adds ? 'option' : p.adds === null ? 'open' : 'standard', { pay: () => p, dot: p.hex, plain: told(p), src: link(p), offered: unsure });
    for (const p of (d.interiors || []).filter(own)) states('Seat covers', p.name, c => !p.trims.includes(c.id) ? 'none' : p.adds ? 'option' : p.adds === null ? 'open' : 'standard', { pay: () => p, dot: p.hex, plain: told(p), src: link(p) });
    // Accessories come from the dealer and fit the whole range.
    for (const a of (d.accessories || []).filter(own)) states('Accessories', a.name, () => a.adds ? 'option' : 'open', { pay: () => a, plain: told(a), src: link(a) });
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
  const site = l => l?.length ? ` Source: ${l.map(([h, u]) => `<a href="${esc(u)}">${esc(h)}</a>`).join(', ')}.` : '', dot = c => c ? `<i class="sw" style="background:${esc(c)}"></i>` : '', slug = s => 't-' + S.slug(s), sign = r => r.icon ? Signs.icon(r.icon) : '';

  function table(d, o = {}) {
    const { cs, list: every } = groups(d, o), north = abroad(o) && V.canada(d), cost = north ? north.price : t => t.price, before = !north ? 'Before delivery' : north.full ? 'With delivery and fees' : north.known ? 'Before delivery and fees' : 'Plus delivery', $ = money(o), long = Math.max(...cs.map(c => $((north ? north.all(c.t) : c.t.price + (c.t.dest || 0)) || c.t.price || 0).length)), n = cs.length, all = o.all || `on all ${n}`;
    const span = (l, f) => l.reduce((a, c, i) => { const p = a.at(-1); if (p && f(c) === f(l[i - 1])) p.n++; else a.push({ c, n: 1, edge: i > 0 && c.kind !== l[i - 1].kind }); return a; }, []), edge = x => x ? ' edge' : '', heads = (l, f) => l.map(k => `<span role="columnheader" aria-colspan="${k.n}" class="${edge(k.edge).trim()}" style="grid-column:span ${k.n}">${f(k.c)}</span>`).join('');
    const kinds = span(cs, c => c.kind), drives = new Set(cs.map(c => c.t.drive)).size > 1, list = every.filter(g => g.rows.length || g.same.some(r => r.has ? r.cells[0].s === 'standard' || r.cells[0].s === 'option' : r.cells[0].s !== 'none'));
    const head = `<div class="tt-head" role="rowgroup">${kinds.length > 1 ? `<div class="tr kinds" role="row"><span role="cell"></span>${heads(kinds, c => `<b>${esc(cap(c.kind))}</b>`)}</div>` : ''}<div class="tr lines" role="row"><span role="cell"><select data-leap aria-label="Go to a kind of spec">${list.map(g => `<option value="${slug(g.name)}">${esc(g.name)}</option>`).join('')}</select></span>${heads(span(cs, c => c.kind + c.line), c => `<b>${esc(c.line)}</b>`)}</div>
${cs.some(c => c.cab) ? `<div class="tr cabs" role="row"><span role="cell"></span>${heads(span(cs, c => c.kind + c.line + c.cab), c => `<small>${esc(c.cab)}</small>`)}</div>` : ''}
<div class="tr picks" role="row"><span role="cell">${before}<span class="t-side" hidden>${[[-1, 'Trims to the left', 'M14.5 5.5 8 12l6.5 6.5'], [1, 'Trims to the right', 'M9.5 5.5 16 12l-6.5 6.5']].map(([k, t, p]) => `<button type="button" data-side="${k}" aria-label="${t}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></button>`).join('')}</span></span>${cs.map((c, i) => `<span role="columnheader" class="${edge(i && c.kind !== cs[i - 1].kind).trim()}"><button type="button" data-pick="${esc(c.id)}" aria-pressed="${!!o.picked?.includes(c.id)}" aria-label="${esc(`${V.called(c.t)}, ${c.t.price != null ? $(cost(c.t)) : 'price not confirmed'}`)}"><i></i>${drives ? `<small>${esc(c.t.drive || '\u00a0')}</small>` : ''}<b>${c.t.price != null ? $(cost(c.t)) : 'No price yet'}</b></button></span>`).join('')}</div></div>`;
    const label = r => { const t = `${sign(r)}${dot(r.dot)}<span>${esc(r.label)}${r.unit ? ` <small>${esc(r.unit)}</small>` : ''}</span>`; return r.plain || r.src?.length ? `<details><summary>${t}</summary><p>${esc(r.plain || '')}${site(r.src)}</p></details>` : `<div>${t}</div>`; };
    // Included is a tick and not offered a dash in every column. The words are there for screen readers. Everything else is written out, with a line as far as it holds.
    const cell = r => ({ c, n: w, edge: e }) => {
      const known = c && c.s !== '?', kind = !known ? 'unsure' : KIND[c.s] || (c.good ? 'good' : ''), text = !known ? 'Not confirmed' : r.offered && c.s === 'standard' ? 'Offered' : c.text, mark = kind === 'yes' || kind === 'no', brief = !known && w === 1 && n > 5;
      return `<div role="cell" aria-colspan="${w}" class="td${edge(e)}${kind && ' ' + kind}${w > 1 && !mark ? ' far' : ''}" style="grid-column:span ${w}${mark && w > 1 ? `;--w:${w}` : ''}"><span${mark ? ' class="vh"' : brief ? ' title="Not confirmed"' : c?.by ? ` title="${esc(`In the ${c.by}`)}"` : ''}>${brief ? '?' : esc(text).replace(/\//g, '/<wbr>').replace(/(?:super|turbo)(?=charged)/gi, '$&&shy;')}</span></div>`;
    };
    const body = list.map(g => {
      const yes = g.same.filter(r => r.has && r.cells[0].s === 'standard'), pays = g.same.filter(r => r.has && r.cells[0].s === 'option'), facts = g.same.filter(r => !r.has && r.cells[0].s !== 'none'), count = g.rows.length;
      const line = (t, l) => l.length ? `<div><dt>${t}</dt><dd>${l.join('')}</dd></div>` : '', name = r => `${sign(r)}${dot(r.dot)}${esc(r.label)}`;
      const same = line(n > 1 ? `The same ${all}` : '', facts.map(r => `<span>${name(r)} <b>${esc(r.cells[0].text).replace(/[\d.]+-[a-z]+/g, '<span class="whole">$&</span>')}${r.unit ? ` ${esc(r.unit)}` : ''}</b></span>`)) + line(n > 1 ? `Included ${all}` : 'Included', yes.map(r => `<span>${name(r)}</span>`)) + line(n > 1 ? `Extra ${all}` : 'Costs extra', pays.map(r => `<span>${name(r)}${/\d/.test(r.cells[0].text) ? ` <b>${esc(r.cells[0].text)}</b>` : ''}</span>`));
      return `<div class="tg" role="rowgroup" id="${slug(g.name)}"><h3 role="row"><span role="rowheader">${esc(g.name)}${n > 1 ? ` <small>${count ? `${count} difference${count > 1 ? 's' : ''}` : 'No difference'}</small>` : ''}</span></h3>${g.rows.map(r => `<div class="tr${r.strong ? ' strong' : ''}" role="row"><div class="th" role="rowheader">${label(r)}</div>${runs(cs, r.cells).map(cell(r)).join('')}</div>`).join('')}${same ? `<dl class="same">${same}</dl>` : ''}</div>`;
    }).join('');
    return `<div class="tt" role="table" aria-label="Every spec by trim" style="--n:${n};--word:${Math.max(long > 8 ? long + 1 : 0, ...cs.flatMap(c => c.line.split(/[\s-]+/)).map(w => w.length))}">${head}${body}</div>`;
  }

  // The page: the filters, the picked trims and the head that stays in view.
  function open(id) {
    const $ = s => document.querySelector(s), box = $('#trims'), start = location.hash.slice(1), o = { picked: start === 'canada' ? [] : start.split('.').filter(Boolean) }; o.country = start === 'canada' || o.picked[0]?.startsWith('ca-') ? 'CA' : 'US'; let d = null, leaps = [], parts = []; const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const get = () => d ? Promise.resolve(d) : fetch(box.dataset.file).then(r => r.json()).then(j => d = j);
    // Arrows for a table that is wider than the window: a mouse has no easy other way to move it sideways.
    const side = () => { const far = box.scrollWidth - box.clientWidth; document.querySelectorAll('.t-side').forEach(e => { e.hidden = far < 8; e.firstElementChild.disabled = box.scrollLeft < 2; e.lastElementChild.disabled = box.scrollLeft > far - 2; }); };
    const strip = document.createElement('div'); strip.className = 'tt-stuck'; strip.setAttribute('aria-hidden', 'true'); box.before(strip);
    function dress() {
      const head = box.querySelector('.tt-head'), tt = box.querySelector('.tt'); strip.innerHTML = `<div class="tt-roll"><div class="tt" style="${tt.getAttribute('style')}">${head.outerHTML}</div></div>`; strip.querySelectorAll('button,select').forEach(b => { b.tabIndex = -1; });
      const roll = strip.firstElementChild; let who = 0; const sync = (a, b) => () => { side(); if (who === b) return; who = a; b.scrollLeft = a.scrollLeft; requestAnimationFrame(() => { who = 0; }); }; roll.addEventListener('scroll', sync(roll, box), { passive: true }); box.onscroll = sync(box, roll); roll.scrollLeft = box.scrollLeft;
      box.style.setProperty('--strip', roll.offsetHeight + 'px'); side(); leaps = [...document.querySelectorAll('[data-leap]')]; parts = [...box.querySelectorAll('.tg')]; stick();
    }
    // The head stays in view for as long as the table does, and its menu says which kind of spec you are reading.
    let due = 0; const stick = () => {
      due = 0; const r = box.getBoundingClientRect(), on = r.top < -8 && r.bottom > innerHeight * .4, was = strip.classList.contains('on'); if (on !== was) { strip.classList.toggle('on', on); document.dispatchEvent(new Event('look')); }
      { const y = strip.firstElementChild.offsetHeight + 60, now = on && parts.filter(p => p.getBoundingClientRect().top < y).at(-1) || parts[0]; for (const l of leaps) if (now && l !== document.activeElement && l.value !== now.id) l.value = now.id; }
    };
    const later = () => { due ||= requestAnimationFrame(stick); }; addEventListener('scroll', later, { passive: true }); addEventListener('resize', () => { later(); side(); });
    document.addEventListener('change', e => { if (!e.target.matches('[data-leap]')) return; document.getElementById(e.target.value)?.scrollIntoView({ block: 'start', behavior: still ? 'instant' : 'smooth' }); e.target.blur(); });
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
    // Only what the chosen country has: its engines and bodies, its own notes, and links to kinds of specs that are there.
    function land() {
      const here = columns(d, { country: o.country }), four = here.map(c => /AWD|4WD/.test(c.t.drive || ''));
      document.querySelectorAll('[data-only]').forEach(e => { e.hidden = e.dataset.only !== o.country; });
      for (const k of ['kind', 'body']) { const l = [...document.querySelectorAll(`[data-${k}]`)]; l.forEach(b => { b.hidden = !!b.dataset[k] && !here.some(c => c[k] === b.dataset[k]); }); if (l[0]) l[0].parentNode.hidden = l.filter(b => !b.hidden).length < 3; }
      document.querySelectorAll('[data-awd]').forEach(b => { b.parentNode.hidden = !four.includes(true) || !four.includes(false) || here.filter(c => !c.t.drive).length > 1; });
      for (const k of ['land', 'kind', 'body']) document.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', (b.dataset[k] || null) === ((k === 'land' ? o.country : o[k]) || null)));
      document.querySelectorAll('[data-awd]').forEach(b => b.setAttribute('aria-pressed', !!o.awd));
    }
    function draw() {
      land();
      const only = o.alone ? o.picked : null, keep = box.scrollLeft; box.innerHTML = table(d, { ...o, only, all: o.alone ? `on ${o.picked.length === 2 ? 'both' : 'all ' + o.picked.length}` : undefined }); box.scrollLeft = keep; fold(); dress(); bar();
    }
    function bar() {
      const n = o.picked.length; $('.narrow').hidden = !!o.alone; $('#alone').hidden = !n && !o.alone; $('#alone').innerHTML = o.alone ? `<button type="button" data-all>Show every trim</button>` : n < 2 ? '<span>Tick one more to compare</span><button type="button" data-none>Clear</button>' : `<button type="button" data-alone class="go1">Compare these ${n}</button><button type="button" data-none>Clear</button>`;
      document.querySelectorAll('[data-pick]').forEach(b => b.setAttribute('aria-pressed', o.picked.includes(b.dataset.pick)));
      history.replaceState(null, '', n ? '#' + o.picked.join('.') : o.country === 'CA' ? '#canada' : location.pathname);
    }
    document.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.side) return box.scrollBy({ left: b.dataset.side * box.clientWidth * .6, behavior: still ? 'instant' : 'smooth' });
      if (b.dataset.pick) { const k = b.dataset.pick; o.picked = o.picked.includes(k) ? o.picked.filter(x => x !== k) : [...o.picked, k].slice(-4); if (o.alone && o.picked.length < 2) o.alone = false; return o.alone ? get().then(draw) : bar(); }
      if ('alone' in b.dataset) { o.alone = true; return get().then(draw).then(() => $('#specs').scrollIntoView({ block: 'start' })); }
      if ('all' in b.dataset) { o.alone = false; return get().then(draw); }
      if ('none' in b.dataset) { o.picked = []; o.alone = false; return bar(); }
      if (b.dataset.kind != null || b.dataset.body != null || 'awd' in b.dataset || b.dataset.land) {
        if (b.dataset.land) { o.country = b.dataset.land; o.kind = o.body = null; o.awd = false; o.picked = []; o.alone = false; } else if (b.dataset.kind != null) o.kind = b.dataset.kind || null; else if (b.dataset.body != null) o.body = b.dataset.body || null; else o.awd = !o.awd;
        get().then(draw);
      }
    });
    fold(); dress(); bar(); o.alone = o.picked.length > 1; if (o.alone || o.country === 'CA') get().then(draw).then(() => { if (start === 'canada') $('#specs').scrollIntoView({ block: 'start' }); });
  }
  return { columns, groups, table, open, cap };
})();
