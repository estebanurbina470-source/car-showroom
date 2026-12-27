// The front page: a carousel of brands that opens into one brand's cars, an ask box, a price finder and two cars side by side.
// Every figure comes from data/cars.json, handed over by tools/build-pages.mjs in #data.
{
  const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(hover:none)').matches;
  const { brands, cars, best, loan, pairs, logos } = JSON.parse($('data').textContent), BY = Object.fromEntries(cars.map(c => [c.id, c])), ALL = [...cars].sort((a, b) => a.p - b.p);
  const B = brands.map(b => ({ name: b.name, cars: (b.cars || []).map(id => BY[id]).filter(Boolean), soon: b.soon || [] }));
  const usd = n => '$' + n.toLocaleString('en-US'), full = c => `${c.b} ${c.n}`, pic = c => `pictures/cars/${c.id}.webp`, slow = calm ? 'auto' : 'smooth', KIND = { SUV: ['SUV', 'SUVs'], Truck: ['truck', 'trucks'], Sedan: ['sedan', 'sedans'] };
  const pay = c => { const owed = Math.max(0, c.p + (c.d || 0) - loan.down), i = loan.apr / 1200; return owed * i / (1 - (1 + i) ** -loan.months); }, monthly = c => 'about ' + usd(Math.round(pay(c))) + ' a month';
  const room = c => c.solid ? `showroom.html#${c.id}` : `cars/${c.id}/`; // where "Explore it" leads
  let kind = '', two = ['toyota-rav4', 'honda-cr-v'], set = null, ci = -1, cur = 0, pos = 0, running = false, timer = 0, raf = 0, hush = 0;
  const say = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(hush); hush = setTimeout(() => $('toast').classList.remove('on'), 2600); };

  // Brand carousel: the names stand on the inside of a round wall, R wide, seen from P away.
  // Logo heights, in carousel text sizes, so that wide and tall logos look equally big.
  const TALL = { Toyota: 1.09, Ford: .81, Chevrolet: .76, Honda: 1.16, Hyundai: .95, Nissan: 1.16, Kia: .64, GMC: .59, Subaru: 1.01, Jeep: .84, Tesla: 1.16, Mazda: 1.16, Ram: 1.16, Volkswagen: 1.16, Lexus: 1.13, BMW: 1.16, Buick: 1.16, 'Mercedes-Benz': 1.16, Chrysler: .49, Acura: 1.16, Cadillac: .83, Dodge: .44, Volvo: 1.16, Audi: .78, Lincoln: 1.16, Mitsubishi: 1.16, Genesis: .61, Infiniti: .9, Porsche: 1.16 }, logo = b => `pictures/brands/${b.toLowerCase()}.svg`;
  $('ring').innerHTML = B.map((b, i) => `<button type="button" data-i="${i}" tabindex="-1" aria-label="${b.name}">${logos ? `<img src="${logo(b.name)}" alt="" draggable="false" style="height:${TALL[b.name] || 1}em">` : `<b>${b.name}</b>`}</button>`).join('');
  const N = [...$('ring').children]; let at = [], total = 0, R = 900, W = 0;
  function measure() {
    W = $('band').clientWidth; R = Math.max(400, W * .6 + 90); const P = R * 1.12; $('ring').style.perspective = P + 'px';
    const fs = parseFloat(getComputedStyle(N[0]).fontSize); let x = 0; at = N.map(n => { const w = n.offsetWidth, m = x + w / 2; x += w + fs * .85; return m; }); total = x;
    const h = $('band').clientHeight / 2, line = s => { let d = ''; for (let a = -75; a <= 75; a += 3) { const t = a * Math.PI / 180, z = R * (1 - Math.cos(t)); if (z > P * .7) continue; const k = P / (P - z); d += (d ? 'L' : 'M') + (W / 2 + R * Math.sin(t) * k).toFixed(1) + ' ' + (60 + h + s * h * k).toFixed(1); } return d; }, u = line(-1), l = line(1);
    $('edge').innerHTML = `<path d="${u + l.replace('M', 'L').split('L').reverse().filter(Boolean).map(p => 'L' + p).join('')}Z" fill="#0b0c0c" opacity=".78"/>` + [[14, .12], [3, 1]].map(([w, o]) => `<path d="${u}" stroke="#fff" stroke-width="${w}" opacity="${o}"/><path d="${l}" stroke="#3fd0a0" stroke-width="${w}" opacity="${o}"/>`).join('');
    pos = at[cur]; place();
  }
  const near = d => ((d % total) + total * 1.5) % total - total / 2;
  function place() { N.forEach((n, i) => { const t = near(at[i] - pos) / R; if (Math.abs(t) > 1.25) { n.style.visibility = 'hidden'; return; } n.style.visibility = ''; n.style.transform = `translate(-50%,-50%) translateZ(${R}px) rotateY(${-t}rad) translateZ(${-R}px)`; }); }
  function show() {
    const b = B[cur], c = b.cars[0]; N.forEach((n, i) => n.setAttribute('aria-pressed', i === cur));
    $('models').innerHTML = c ? b.cars.map((m, i) => `<button type="button" data-c="${i}">${m.n}<span>${usd(m.p)}</span></button>`).join('') : `<p><b>${b.name}</b> is coming soon</p>` + b.soon.map(m => `<p>${m}</p>`).join(''); $('models').scrollLeft = 0;
    $('car').className = 'car' + (c ? '' : ' soon'); const old = $('car').querySelector('img'), src = pic(c || B[3].cars[0]); if (!old.src.endsWith(src)) { const i = new Image; i.src = src; i.alt = c ? full(c) : ''; old.replaceWith(i); } note(c);
  }
  const note = c => { $('credit').textContent = c?.credit || (c ? 'Drawn stand-in at real size, not the real styling' : ''); };
  function go(i, ms = 900) {
    cur = (i + B.length) % B.length; show(); cancelAnimationFrame(raf); const a = pos, d = near(at[cur] - pos), t0 = performance.now(); if (calm) { pos = at[cur]; place(); return; }
    const f = t => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); pos = a + d * (1 - (1 - p) ** 4); place(); if (p < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
  }
  function auto(on) {
    running = on; clearInterval(timer); if (on) timer = setInterval(() => { if (document.hidden || $('stage').dataset.s !== 'brands' || document.querySelector('.band:hover,.under:hover,.say:hover')) return; const more = B[cur + 1]?.cars.length; go(more ? cur + 1 : 0, more ? 900 : 1600); }, 5500);
    $('play').setAttribute('aria-label', on ? 'Pause the carousel' : 'Play the carousel'); $('pp').setAttribute('d', on ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z');
  }
  const pick = i => { auto(false); go(i); };
  $('prev').onclick = () => pick(cur - 1); $('next').onclick = () => pick(cur + 1); $('play').onclick = () => auto(!running);
  let drag = null; const band = $('band');
  band.addEventListener('pointerdown', e => { if (e.button) return; auto(false); cancelAnimationFrame(raf); drag = { x: e.clientX, p: pos, moved: 0, i: e.target.closest('[data-i]')?.dataset.i }; band.setPointerCapture(e.pointerId); });
  band.addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(d)); pos = drag.p - d; place(); });
  const drop = e => {
    if (!drag) return; const g = drag; drag = null;
    if (g.moved < 7 && g.i != null && e.type === 'pointerup') { if (+g.i === cur) return enter(0); go(+g.i); setTimeout(() => cur === +g.i && $('stage').dataset.s === 'brands' && enter(0), 750); return; }
    let b = 0; at.forEach((x, i) => { if (Math.abs(near(x - pos)) < Math.abs(near(at[b] - pos))) b = i; }); if (b === cur && g.moved > 40) b = (cur + (pos > g.p ? 1 : -1) + B.length) % B.length; go(b, 600);
  };
  band.addEventListener('pointerup', drop); band.addEventListener('pointercancel', drop);
  $('models').addEventListener('pointerdown', () => auto(false)); $('models').addEventListener('click', e => { const m = e.target.closest('[data-c]'); if (m) enter(+m.dataset.c); });

  // One brand's cars, or the answer to a question, swiped side to side. The address names the car on display, so Back returns to it.
  const mode = s => { $('stage').dataset.s = s; if (s !== 'brands') auto(false); }, mark = h => history.replaceState(null, '', h || location.pathname + location.search);
  function enter(i = 0) { const b = B[cur]; if (b.cars.length) list({ cars: b.cars, b: b.name, why: () => '' }, i); }
  function list(s, i = 0, still) {
    set = s; mode('cars'); $('mark').hidden = !(s.b && logos); $('asked').hidden = !!(s.b && logos); if (s.b && logos) { $('mark').src = logo(s.b); $('mark').alt = s.b; } else $('asked').textContent = s.b || s.title; $('back').textContent = s.b ? 'All brands' : 'Ask again';
    $('rail').innerHTML = s.cars.map((c, k) => `<button type="button" class="slide" data-k="${k}" aria-label="${full(c)}"><img ${k > i + 2 ? 'loading="lazy" ' : ''}src="${pic(c)}" alt=""></button>`).join('');
    ci = -1; const e = $('rail').children[i]; $('rail').scrollLeft = e.offsetLeft - ($('rail').clientWidth - e.offsetWidth) / 2; settle(i); if (!still) $('back').focus({ preventScroll: true });
  }
  function settle(i) {
    if (i === ci) return; ci = i; const l = set.cars, c = l[i]; [...$('rail').children].forEach((s, k) => s.classList.toggle('on', k === i)); mark('#' + c.id);
    $('wall').textContent = c.n; $('wall').style.setProperty('--wf', Math.min(17, 130 / c.n.length) + 'vw');
    const f = [[usd(c.p), monthly(c)], c.mi ? [c.mi + ' mi', 'of range'] : c.mpg ? [c.mpg + ' mpg', 'combined'] : 0, [c.hp + ' hp', 'of power'], [c.s, 'seats']].filter(Boolean);
    $('info').innerHTML = `<div><h2>${c.y} ${full(c)}</h2><p>${set.b ? l.length > 1 ? `${i + 1} of ${l.length} from ${c.b}` : `The only ${c.b} here so far.` : `${i + 1} of ${l.length}${set.why(c) ? ': ' + set.why(c) : ''}`}</p></div><div class="facts">${f.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div><div class="row"><a class="btn main" id="xp" href="${room(c)}">Explore it</a><button type="button" class="btn" id="vs">Compare</button></div>`;
    $('vs').onclick = () => versus(c); $('pcar').hidden = i === 0; $('ncar').hidden = i === l.length - 1; note(c);
  }
  const versus = c => { const p = pairs.find(p => p.includes(c.id)), o = p ? p.find(x => x !== c.id) : ALL.filter(x => x.t === c.t && x !== c).sort((x, y) => Math.abs(x.p - c.p) - Math.abs(y.p - c.p))[0].id; duel(c.id, o); $('duel').scrollIntoView({ behavior: slow }); };
  const slideTo = i => $('rail').children[i]?.scrollIntoView({ behavior: slow, inline: 'center', block: 'nearest' });
  $('rail').addEventListener('scroll', () => { const r = $('rail'), m = r.scrollLeft + r.clientWidth / 2, off = s => Math.abs(s.offsetLeft + s.offsetWidth / 2 - m); let b = 0; [...r.children].forEach((s, k) => { if (off(s) < off(r.children[b])) b = k; }); if ($('stage').dataset.s === 'cars') settle(b); }, { passive: true });
  $('rail').addEventListener('click', e => { const k = e.target.closest('[data-k]'); if (k) +k.dataset.k === ci ? $('xp').click() : slideTo(+k.dataset.k); }); $('pcar').onclick = () => slideTo(ci - 1); $('ncar').onclick = () => slideTo(ci + 1);
  const out = () => { mode('brands'); show(); mark(); (touch ? $('next') : $('play')).focus({ preventScroll: true }); }; $('back').onclick = out;
  function open(id, still) { const i = B.findIndex(b => b.cars.some(c => c.id === id)); if (i < 0) return; auto(false); cur = i; pos = at[i] || 0; place(); show(); const b = B[i]; list({ cars: b.cars, b: b.name, why: () => '' }, b.cars.findIndex(c => c.id === id), still); if (!still) scrollTo({ top: 0, behavior: slow }); }
  $('stage').addEventListener('keydown', e => {
    const s = $('stage').dataset.s, arrow = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Escape' && s !== 'brands') return out(); if (!arrow || e.target.matches('input')) return;
    if (s === 'cars') { e.preventDefault(); const n = ci + arrow; $('rail').children[n]?.focus({ preventScroll: true }); slideTo(n); } else if (e.target.closest('.band,.under')) { e.preventDefault(); pick(cur + arrow); }
  });

  // Ask box: reads a plain question with fixed rules, and says which words it did not use.
  const NEED = { c: ['most trunk space', c => c.t === 'Truck' ? null : c.c, c => c.c + ' cu ft of trunk space'], l: ['most rear legroom', c => c.l, c => c.l + ' in of rear legroom'], gas: ['least gas', c => c.f === 'Electric' ? 999 : c.mpg, c => c.f === 'Electric' ? 'no gas at all' : c.mpg + ' mpg'], tow: ['most towing', c => c.tow, c => 'tows ' + c.tow.toLocaleString('en-US') + ' lb'], len: ['shortest', c => -c.len, c => Math.round(c.len) + ' in long'], hp: ['most power', c => c.hp, c => c.hp + ' hp'], cl: ['highest off the ground', c => c.cl, c => c.cl + ' in off the ground'], p: ['cheapest', c => -c.p, c => usd(c.p)] };
  const NUM = { five: 5, six: 6, seven: 7, eight: 8 }, ALSO = { 'chevrolet-silverado-1500': ['silverado'], 'gmc-sierra-1500': ['sierra', 'gmc 1500'], 'ram-1500': ['ram 1500', 'ram'], 'hyundai-ioniq-5': ['ioniq'], 'jeep-grand-cherokee': ['cherokee'] };
  const NAMES = ALL.flatMap(c => [c.n, ...(ALSO[c.id] || [])].filter(n => n !== '1500').map(n => [c, new RegExp('(^|\\s)' + n.toLowerCase().replace(/[^a-z0-9]/g, '').split('').join('[\\s-]*') + '(?=$|\\s)')])).sort((a, b) => b[1].source.length - a[1].source.length);
  const STOP = new Set('a an the with and for i im id want wants need needs looking look my me we our us best good great better big biggest large largest new next car cars vehicle vehicles that which what whats is are can to in of on or vs versus against under below less than up max maximum around about over dollars month most more much lots lot very really should buy get find show have has be it s do does you your any some one at room space easy roads road low high price priced cost compare comparison between something'.split(' '));
  const WISH = [['c', /\b(trunks?|cargo|luggage|strollers?|storage|dogs?|carry)\b/], ['l', /\b(leg\s?room|back seats?|rear seats?|tall|adults)\b/], ['gas', /\b(gas mileage|mileage|mpg|fuel economy|fuel|gas|efficient)\b/], ['tow', /\b(tow|tows|towing|trailers?|boats?|campers?|haul|hauling)\b/], ['len', /\b(park|parking|city|small|smallest|compact|short)\b/], ['hp', /\b(power|powerful|fast|fastest|quick|quickest|horsepower)\b/], ['cl', /\b(off[\s-]?road(ing)?|rough|dirt|trails?|clearance)\b/], ['p', /\b(cheap|cheapest|affordable|lowest price|low price|inexpensive)\b/]];
  function read(q) {
    let s = ' ' + q.toLowerCase().replace(/[?!;:"“”]|[.,](?!\d)/g, ' ').replace(/(\d),(\d{3})/g, '$1$2').replace(/['’]s\b/g, '') + ' '; const r = { cars: [], needs: [] }, take = (re, f) => { let m; while ((m = s.match(re))) { s = s.replace(re, ' '); f(m); } }, where = c => q.toLowerCase().replace(/\W/g, '').indexOf(c.n.toLowerCase().replace(/\W/g, '').slice(0, 4));
    for (const [c, re] of NAMES) take(re, () => r.cars.includes(c) || r.cars.push(c)); r.cars.sort((a, b) => where(a) - where(b));
    for (const b of B) take(new RegExp('\\s' + b.name.toLowerCase().replace('-', '[\\s-]?') + 's?(?=\\s)'), () => { r.brand = b.name; }); take(/\schevy(?=\s)/, () => { r.brand = 'Chevrolet'; });
    take(/\$?\s?(\d{3,4})\s*(?:dollars\s*)?(?:a|per|\/|each)\s*mo(?:nth)?\b/, m => { r.mo = +m[1]; });
    take(/\b(\d|five|six|seven|eight)\s*-?\s*(?:seats?|seaters?|people|passengers?|kids)\b|\b(?:family|seats?)\s*(?:of|for)?\s*(\d|five|six|seven|eight)\b/, m => { const n = m[1] || m[2]; r.seats = (NUM[n] || +n) + (/kids/.test(m[0]) ? 1 : 0); });
    take(/\b(third|3rd|three|3)[\s-]rows?\b|\b(big|large) family\b/, () => { r.seats = 7; });
    take(/\$\s?(\d{2,3})(?:\s?k|000)?\b|\b(\d{2,3})\s?(?:k|000|thousand|grand)\b|\b(?:under|below|than|to|max)\s(\d{2})(?=\s)/, m => { r.max = +(m[1] || m[2] || m[3]) * 1000; });
    take(/\b(suvs?|crossovers?)\b/, () => { r.type = 'SUV'; }); take(/\b(pick-?ups?|trucks?)\b/, () => { r.type = 'Truck'; }); take(/\b(sedans?|saloons?)\b/, () => { r.type = 'Sedan'; });
    take(/\b(electric|evs?)\b/, () => { r.fuel = 'Electric'; }); take(/\bhybrids?\b/, () => { r.fuel = 'Hybrid'; });
    WISH.map(([k, re]) => [k, re, s.search(re)]).filter(x => x[2] >= 0).sort((a, b) => a[2] - b[2]).forEach(([k, re]) => take(re, () => r.needs.includes(k) || r.needs.push(k)));
    r.left = s.split(/[^a-z0-9]+/).filter(w => w && !STOP.has(w)); return r;
  }
  function ask(q) {
    const r = read(q), hint = t => { $('hint').textContent = t; $('hint').hidden = !t; }, more = r.left.length ? ` I didn’t use “${r.left.join(' ')}”.` : '';
    if (r.cars.length > 1) { hint(''); duel(r.cars[0].id, r.cars[1].id); $('duel').scrollIntoView({ behavior: slow }); return; }
    if (r.cars.length) { open(r.cars[0].id); if (more) say(more.trim()); return; }
    const any = r.type || r.fuel || r.max || r.mo || r.seats || r.needs.length;
    if (!any && r.brand) { const i = B.findIndex(b => b.name === r.brand); auto(false); go(i); if (!B[i].cars.length) return hint(`We don’t have ${r.brand} yet. It’s coming soon.`); hint(''); enter(0); if (more) say(more.trim()); return; }
    if (!any) return hint(/mini-?vans?/i.test(q) ? 'We don’t have minivans yet.' : /\b(safe\w*|crash|reliab\w*|snow|awd|4wd)\b/i.test(q) ? 'We can’t rank cars by that yet. Each car’s page has its crash tests and recalls.' : q.trim() ? 'I can’t answer that one yet. Try a car, a type, a price, or what matters to you.' : 'Type a car, a budget, or what matters to you.');
    const base = ALL.filter(c => (!r.brand || c.b === r.brand) && (!r.type || c.t === r.type) && (!r.fuel || c.f === r.fuel || r.fuel === 'Hybrid' && c.f === 'Mild hybrid') && (!r.seats || c.s >= r.seats)), fit = base.filter(c => (!r.max || c.p <= r.max) && (!r.mo || pay(c) <= r.mo));
    const what0 = [r.brand, r.fuel && r.fuel.toLowerCase(), r.type ? KIND[r.type][1] : 'cars'].filter(Boolean).join(' '), ks = r.needs.length ? r.needs : ['p'], has = fit.filter(c => ks.every(k => NEED[k][1](c) != null));
    const what = what0[0].toUpperCase() + what0.slice(1) + (r.seats ? ` with ${r.seats} seats or more` : '') + (r.max ? ` under ${usd(r.max)}` : '') + (r.mo ? ` under ${usd(r.mo)} a month` : '');
    if (!has.length) { const c = [...base].sort((a, b) => a.p - b.p)[0]; return hint(!fit.length && c ? `Nothing here fits that. The closest is the ${full(c)}, ${usd(c.p)}, ${monthly(c)}.${more}` : fit.length ? 'We don’t have that figure for these cars yet, so I can’t rank them.' : `We don’t have ${what0}${r.seats ? ` with ${r.seats} seats` : ''} yet.`); }
    const rank = (c, k) => has.filter(o => NEED[k][1](o) > NEED[k][1](c)).length, score = c => ks.reduce((t, k) => t + rank(c, k), 0); has.sort((a, b) => score(a) - score(b) || a.p - b.p);
    hint(''); auto(false); const gone = fit.length - has.length; list({ cars: has, title: `${what}, ${ks.map(k => NEED[k][0]).join(' and ')} first`, why: c => [...ks.filter(k => k !== 'p').map(k => NEED[k][2](c)), r.mo && monthly(c)].filter(Boolean).join(', ') });
    const n = [more.trim(), gone && `${gone} left out: a figure isn’t published.`].filter(Boolean).join(' '); if (n) say(n);
  }
  $('askf').addEventListener('submit', e => { e.preventDefault(); $('q').blur(); ask($('q').value); }); $('try').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('q').value = b.textContent; ask(b.textContent); } }); $('q').addEventListener('focus', () => auto(false));

  // Price finder and best sellers
  const tile = (c, t, s, e = '') => `<a class="tile" href="cars/${c.id}/" data-id="${c.id}">${e}<i><img loading="lazy" src="${pic(c)}" width="1100" height="630" alt=""></i><b>${t}</b><span>${s}</span></a>`;
  function cash() {
    const v = +$('cash').value, l = ALL.filter(c => c.p <= v && (!kind || c.t === kind)); $('n').textContent = `${l.length} ${kind ? KIND[kind][l.length === 1 ? 0 : 1] : l.length === 1 ? 'car' : 'cars'}`; $('max').textContent = usd(v); document.querySelectorAll('#types button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === kind));
    $('fits').innerHTML = l.reverse().map(c => tile(c, full(c), `${usd(c.p)}, ${monthly(c)}`)).join('') || '<p>None at this price. Slide to the right to see more.</p>'; $('fits').scrollLeft = 0;
  }
  $('cash').addEventListener('input', cash); $('types').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { kind = b.dataset.t; cash(); } });
  $('tops').innerHTML = best.map((t, i) => tile(BY[t.id], t.name, `${t.sold} sold`, `<em>${i + 1}</em>`)).join('');
  for (const x of ['fits', 'tops', 'pair']) $(x).addEventListener('click', e => { const t = e.target.closest('[data-id]'); if (t && !e.metaKey && !e.ctrlKey) { e.preventDefault(); open(t.dataset.id); } });

  // Two cars, one plain answer at a time: what it is, its value, whether lower or higher is better, the gap worth naming, how it reads, the reason to pick the winner.
  const lb = v => v.toLocaleString('en-US') + ' lb', POP = [['toyota-rav4', 'honda-cr-v'], ['ford-f-150', 'chevrolet-silverado-1500'], ['toyota-camry', 'honda-accord'], ['tesla-model-y', 'hyundai-ioniq-5'], ['kia-telluride', 'toyota-grand-highlander'], ['toyota-corolla', 'honda-civic']];
  const ROWS = [['Starting price', c => c.p, -1, 300, usd, 'you want to pay less', d => usd(d) + ' less'], ['Gas mileage', c => c.mpg, 1, 2, v => v + ' mpg', 'you want to buy less gas', d => d + ' more miles a gallon'], ['Range', c => c.mi, 1, 10, v => v + ' mi', 'you drive far between charges', d => d + ' more miles'], ['Trunk', c => c.t === 'Truck' ? null : c.c, 1, 2, v => v + ' cu ft', 'you carry a lot', d => +d.toFixed(1) + ' cu ft more trunk space'], ['Rear legroom', c => c.l, 1, 1, v => v + ' in', 'adults ride in the back', d => +d.toFixed(1) + ' in more legroom'], ['Power', c => c.hp, 1, 8, v => v + ' hp', 'you want more power', d => d + ' hp more'], ['Towing', c => c.tow, 1, 250, lb, 'you tow a trailer', d => lb(d) + ' more towing'], ['Seats', c => c.s, 1, 1, v => v, 'you need more seats', d => d + ' more seat' + (d > 1 ? 's' : '')]];
  function duel(a, b) {
    two = [a, b]; const v = [BY[a], BY[b]], good = [[], []], page = pairs.find(p => p.includes(a) && p.includes(b)); for (const i of [0, 1]) $('d' + i).value = v[i].id;
    const rows = ROWS.map(([t, get, dir, min, f, why, gap]) => {
      const x = v.map(get); if (x.some(n => n == null)) return ''; const d = (x[0] - x[1]) * dir, w = f(x[0]) === f(x[1]) ? -1 : d > 0 ? 0 : 1, m = Math.max(...x); if (w >= 0 && Math.abs(d) >= min) good[w].push(`${why} <span>${gap(Math.abs(d))}</span>`); if (t === 'Seats' && w < 0) return '';
      return `<div class="line"><b>${t}</b>${x.map((n, i) => `<div class="${w === i ? 'win' : ''}"><i style="width:${Math.round(n / m * 100)}%"></i><span>${f(n)}</span></div>`).join('')}</div>`;
    }).join('');
    $('pair').innerHTML = v.map(c => `<a href="cars/${c.id}/" data-id="${c.id}" aria-label="See the ${full(c)}"><img loading="lazy" src="${pic(c)}" width="1100" height="630" alt=""></a>`).join('');
    $('picks').innerHTML = v.map((c, i) => `<div><h3>Choose the ${c.n} if…</h3>${good[i].length ? `<ul>${good[i].map(g => `<li>${g}</li>`).join('')}</ul>` : '<p>You simply like it more. It doesn’t win on these figures.</p>'}</div>`).join('');
    $('lines').innerHTML = `<div class="line key"><b></b>${v.map(c => `<div>${full(c)}</div>`).join('')}</div>` + rows; $('full').href = page ? `compare/${page.join('-vs-')}/` : `showroom.html#${a}--${b}`; $('full').textContent = page ? 'Costs, safety and garage fit' : 'See both at real size in 3D';
    document.querySelectorAll('#pairs button').forEach((x, i) => x.setAttribute('aria-pressed', POP[i].join() === two.join()));
  }
  $('d0').innerHTML = $('d1').innerHTML = [...ALL].sort((a, b) => full(a).localeCompare(full(b))).map(c => `<option value="${c.id}">${full(c)}</option>`).join('');
  for (const i of [0, 1]) $('d' + i).onchange = () => { const x = [$('d0').value, $('d1').value]; if (x[0] === x[1]) x[1 - i] = two[i]; duel(...x); };
  $('pairs').innerHTML = POP.map(p => `<button type="button" aria-pressed="false">${BY[p[0]].n} or ${BY[p[1]].n}</button>`).join(''); $('pairs').addEventListener('click', e => { const i = [...$('pairs').children].indexOf(e.target.closest('button')); if (i >= 0) duel(...POP[i]); });

  const start = BY[location.hash.slice(1)]; show(); measure(); duel(...two); cash();
  if (start) open(start.id, true); else { if (!calm) { pos -= total * .16; place(); go(cur, 1900); } auto(!calm && !touch); }
  document.fonts?.ready.then(measure); addEventListener('load', measure); new ResizeObserver(() => { if ($('band').clientWidth !== W) measure(); }).observe($('band'));
}
