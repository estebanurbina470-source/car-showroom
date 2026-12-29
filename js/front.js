// The front page: a carousel of brands that opens into one brand's cars, an ask box, a price finder and two cars side by side.
// Every figure comes from data/cars.json, handed over by tools/build-pages.mjs in #data.
{
  const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(hover:none)').matches, narrow = matchMedia('(max-width:559px),(max-width:760px) and (min-height:521px),(max-width:899px) and (orientation:portrait)');
  const { brands, cars, also, best, loan, pairs, lead, logos, who, walls: WALLS } = JSON.parse($('data').textContent), BY = Object.fromEntries([...cars, ...also].map(c => [c.id, c])), // `also`: the hybrids of gas models, each a car of its own. `i` is then the model and `u` the version.
    ALL = [...cars].sort((a, b) => a.p - b.p);
  const B = brands.map(b => ({ name: b.name, cars: (b.cars || []).map(id => BY[id]).filter(Boolean), soon: b.soon || [] }));
  const usd = n => '$' + n.toLocaleString('en-US'), full = Duel.full, of = Duel.of, pic = c => `pictures/cars/${of(c)}.webp`, img = (c, sizes, more = '') => `<img style="${c.at}" ${more} src="${pic(c)}"${c.big ? ` srcset="${pic(c)} 1100w, pictures/cars/big/${of(c)}.webp 2200w" ${fitted(sizes)}` : ''} width="1100" height="630" alt="">`, slow = calm ? 'auto' : 'smooth', KIND = { SUV: ['SUV', 'SUVs'], Truck: ['truck', 'trucks'], Sedan: ['sedan', 'sedans'] };
  const pay = c => { const owed = Math.max(0, c.p + (c.d || 0) - loan.down), i = loan.apr / 1200; return owed * i / (1 - (1 + i) ** -loan.months); }, monthly = c => 'about ' + usd(Math.round(pay(c))) + ' a month';
  const room = c => c.to || (c.i ? `showroom.html#${c.i}/features/${c.u}` : c.pick ? `cars/${c.id}/#which/${c.pick}` : c.solid ? `showroom.html#${c.id}` : `cars/${c.id}/`); // where "Explore it" leads
  const WIDE = '(max-width:760px) 142vw, (max-width:899px) and (orientation:portrait) 142vw, 79vw'; let kind = '', set = null, ci = -1, cur = 0, pos = 0, view = 0, stand = 0, running = false, timer = 0, raf = 0;

  // Brand carousel: the names stand on the inside of a round wall, R wide, seen from P away.
  // Logo heights, in carousel text sizes, so that wide and tall logos look equally big.
  const TALL = { Toyota: 1.09, Ford: .81, Chevrolet: .76, Honda: 1.16, Hyundai: .95, Nissan: 1.16, Kia: .64, GMC: .59, Subaru: 1.01, Jeep: .84, Tesla: 1.16, Mazda: 1.16, Ram: 1.16, Volkswagen: 1.16, Lexus: 1.13, BMW: 1.16, Buick: 1.16, 'Mercedes-Benz': 1.16, Chrysler: .49, Acura: 1.16, Cadillac: .83, Dodge: .44, Volvo: 1.16, Audi: .78, Lincoln: 1.16, Mitsubishi: 1.16, Genesis: .61, Infiniti: .9, Porsche: 1.16 }, logo = b => globalThis.LOGOS?.[b.toLowerCase()] || `pictures/brands/${b.toLowerCase()}.svg`;
  $('ring').innerHTML = B.map((b, i) => `<button type="button" data-i="${i}" tabindex="-1" aria-label="${b.name}">${logos ? `<img src="${logo(b.name)}" alt="" draggable="false" style="height:${TALL[b.name] || 1}em">` : `<b>${b.name}</b>`}</button>`).join('');
  const N = [...$('ring').children]; let at = [], total = 0, R = 900, W = 0;
  function measure() {
    W = $('band').clientWidth; R = Math.max(520, W * .85 + 120); const P = R * 1.12; $('ring').style.perspective = P + 'px';
    const fs = parseFloat(getComputedStyle(N[0]).fontSize); let x = 0; at = N.map(n => { const w = n.offsetWidth, m = x + w / 2; x += w + fs * 1.15; return m; }); total = x;
    stop(); pos = at[cur]; view = stand; place(); wall.hang(); lay();
  }
  const near = d => ((d % total) + total * 1.5) % total - total / 2;

  // The room is one long round wall with a lamp every `gap`, and in front of each lamp stands a brand's car. Going on to the next brand moves the names, the lamps and the cars together, by one stand.
  // `stand` is where you are going and `view` where you are, both counted in stands. js/wall.js draws the lamps.
  const inCars = () => $('stage').dataset.s === 'cars', along = () => { const [a, b] = $('rail').children; return b ? $('rail').scrollLeft / (b.offsetLeft - a.offsetLeft) : 0; };
  const wall = Wall($('wall'), gap => inCars() ? $('wall').clientWidth / 2 - along() * gap : $('wall').clientWidth / 2 + $('car').offsetLeft + $('car').offsetWidth * .49 - W / 2 - view * gap), gap = () => wall.gap || $('wall').clientHeight * .8;
  function place() { N.forEach((n, i) => { const t = near(at[i] - pos) / R; if (Math.abs(t) > 1.25) { n.style.visibility = 'hidden'; return; } n.style.visibility = ''; n.style.transform = `translate(-50%,-50%) translateZ(${R}px) rotateY(${-t}rad) translateZ(${-R}px)`; }); }
  const row = new Map([[0, { b: 0, el: $('car').firstElementChild }]]), wrap = i => (i % B.length + B.length) % B.length;
  function seat(k, b) {
    const was = row.get(k); if (was?.b === b) return; was?.el.remove(); const c = B[b].cars[0], el = document.createElement('i'); el.className = c ? '' : 'soon'; el.style.visibility = 'hidden'; el.innerHTML = img(c || B[3].cars[0], WIDE); el.firstChild.alt = c ? full(c) : ''; $('car').append(el); row.set(k, { b, el });
    const im = el.firstChild; if (!im.complete) { im.className = 'wait'; im.onload = () => { im.className = ''; }; }
  }
  // Beside the words a car passes into the dark on its way out. On a phone it has the whole width to itself.
  function lay() { const g = gap(), wide = !narrow.matches; for (const [k, { el }] of row) { const d = k - view, off = Math.abs(d) > .96; el.style.visibility = off ? 'hidden' : ''; if (!off) { el.style.transform = `translate3d(${(d * g).toFixed(1)}px,0,0)`; el.style.opacity = wide && d < 0 ? Math.max(0, 1 + (d + .02) * 3.6).toFixed(3) : ''; } } wall.rest(); }
  // Once at rest, the cars on either side are fetched, so the next one is there when it is asked for.
  function rest() { for (const [k, { el }] of [...row]) if (Math.abs(k - stand) > 1) { el.remove(); row.delete(k); } for (const s of [1, -1]) seat(stand + s, wrap(cur + s)); lay(); sharpen(row.get(stand)?.el); }
  function show() {
    const b = B[cur], c = b.cars[0]; N.forEach((n, i) => n.setAttribute('aria-pressed', i === cur));
    $('now').innerHTML = c ? `<button type="button"><b>${full(c)}</b><span>from ${usd(c.p)}</span></button>` : `<p><b>${b.name}</b><span>Coming soon</span></p>`; note(c);
  }
  const note = c => { const p = c?.ph; if (p) $('credit').innerHTML = `<span>${p.says}.</span> <span>Photo: <a href="${p.link}">${p.by}</a>, <a href="${p.terms}">${p.license}</a>${p.cut ? ', edited' : ''}</span>`; else $('credit').textContent = c?.credit || (c ? 'Drawn from its real measurements, not the real styling' : ''); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  // Everything moves by one curve, like a weight on a soft spring. It starts at the speed your finger had.
  function glide(ms, speed = 0) {
    stop(); const to = at[cur], left = near(pos - to), far = view - stand, k = 6800 / ms, t0 = performance.now(), end = () => { raf = 0; pos = to; view = stand; place(); rest(); }; if (calm) return end();
    const f = t => { const s = Math.max(0, t - t0) / 1000, e = Math.exp(-k * s), off = (far + (speed + k * far) * s) * e, part = Math.abs(far) > .001 ? off / far : (1 + k * s) * e; if (s * k > 9) return end(); view = stand + off; pos = to + left * part; place(); lay(); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
  }
  // On to a brand, however far along the wall its name is: its car is always the next one.
  function go(i, ms = 900) { i = wrap(i); if (i !== cur) { const side = near(at[i] - pos) < 0 ? -1 : 1; let k = stand + side; while (row.has(k) && row.get(k).b !== i && Math.abs(k - view) < .96) k += side; seat(k, i); stand = k; cur = i; show(); } glide(ms); }
  function auto(on) {
    running = on; clearInterval(timer); if (on) timer = setInterval(() => { if (document.hidden || $('stage').dataset.s !== 'brands' || document.querySelector('.band:hover,.under:hover,.say:hover,.car:hover')) return; const more = B[cur + 1]?.cars.length; go(more ? cur + 1 : 0, more ? 900 : 1600); }, 5500);
    $('play').setAttribute('aria-label', on ? 'Pause the carousel' : 'Play the carousel'); $('pp').setAttribute('d', on ? 'M9 6v12M15 6v12' : 'M8 5.5l10 6.5-10 6.5z');
  }
  const pick = i => { auto(false); go(i); };
  $('prev').onclick = () => pick(cur - 1); $('next').onclick = () => pick(cur + 1); $('play').onclick = () => auto(!running);
  // Drag the names or the car itself. Either way both move, and you land on a brand.
  let drag = null; const step = i => near(at[wrap(i + 1)] - at[wrap(i)]), posOf = u => { const i = Math.floor(u); return at[wrap(i)] + (u - i) * step(i); };
  const uOf = (p, by) => { let b = 0, least = Infinity; at.forEach((x, i) => { const d = ((p - x) % total + total) % total; if (d < least) { least = d; b = i; } }); const u = b + least / step(b); return u + B.length * Math.round((by - u) / B.length); };
  function hold(el, names) {
    el.addEventListener('pointerdown', e => { if (e.button || inCars()) return; auto(false); const u = cur + view - stand; if (Math.abs(uOf(pos, cur) - u) > .5) return; stop(); drag = { x: e.clientX, p: pos, v: view, u, at: stand, b: cur, moved: 0, i: e.target.closest('[data-i]')?.dataset.i, t: e.timeStamp, speed: 0 }; el.setPointerCapture(e.pointerId); }); // Not while it is still crossing a long stretch of the wall
    el.addEventListener('pointermove', e => {
      if (!drag) return; const g = drag, d = e.clientX - g.x, u0 = g.now ?? g.u, u = names ? uOf(g.p - d, u0) : g.u - d / gap(), dt = Math.max(4, e.timeStamp - g.t); g.moved = Math.max(g.moved, Math.abs(d)); g.speed = g.speed * .4 + (u - u0) / dt * 600; g.t = e.timeStamp; g.now = u;
      view = g.v + u - g.u; pos = posOf(u); for (const k of [Math.floor(view), Math.ceil(view)]) if (!row.has(k)) seat(k, wrap(g.b + k - g.at)); place(); lay();
    });
    const drop = e => {
      if (!drag) return; const g = drag; drag = null; if (g.moved < 7) { if (e.type !== 'pointerup') return glide(600); if (!names || g.i === String(cur)) { if (B[cur].cars.length) enter(0); else glide(600); return; } if (g.i == null) return glide(600); go(+g.i); const i = cur; setTimeout(() => cur === i && !inCars() && $('stage').dataset.s === 'brands' && enter(0), 800); return; }
      const u = g.now ?? g.u, fast = e.timeStamp - g.t < 80 ? g.speed : 0; let n = Math.round(u + Math.max(-.45, Math.min(.45, fast * .16))); if (n === g.b && g.moved > 40) n += Math.sign(u - g.b); const k = g.at + n - g.b; seat(k, wrap(n)); stand = k; if (wrap(n) !== cur) { cur = wrap(n); show(); } glide(800, fast);
    };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  }
  hold($('band'), true); hold($('car'), false);
  $('now').addEventListener('click', e => { if (e.target.closest('button')) { auto(false); enter(0); } });

  // One brand's cars, or the answer to a question, swiped side to side. The address names the car on display, so Back returns to it from another page.
  // An answer is a step of its own: Back leads from it to the brands and the question box. After "Ask again" that step is used for the next answer, so that steps don't pile up.
  const mode = s => { $('stage').dataset.s = s; $('stage').classList.toggle('dark', s === 'cars' && !!set?.glass); if (s !== 'brands') auto(false); }, mark = (h, s = { on: 1 }) => history.replaceState(s, '', h || location.pathname + location.search);
  // Between a brand and its cars the same car glides from one place to the other together with the room. Any other car comes from the next lamp, as the one before it leaves.
  function pass(same, still, swap) {
    const room = document.querySelector('.hall'), car = () => (inCars() ? $('rail').children[ci] : row.get(stand)?.el)?.querySelector('img,canvas'), mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; }, a = car() && mid(car()), h = room.getBoundingClientRect().top, was = inCars() ? $('rail') : $('car');
    swap(); const now = inCars() ? $('rail') : $('car'), way = inCars() ? 1 : -1; if (calm || still || !a || now === was) return wall.turn(now === was && !calm ? 800 : 0, now === was ? way : 0);
    const b = mid(car()), up = h - room.getBoundingClientRect().top, r = now.getBoundingClientRect(), move = { duration: 800, easing: 'cubic-bezier(.23,1,.32,1)' }, at = (x, y) => `${x.toFixed(1)}px ${y.toFixed(1)}px`; room.animate([{ translate: at(0, up) }, { translate: at(0, 0) }], move); wall.turn(800, same ? 0 : way);
    if (same) { now.style.transformOrigin = at(b[0] - r.left, b[1] - r.top); now.animate([{ translate: at(a[0] - b[0], a[1] - b[1]), scale: a[2] / b[2] }, { translate: at(0, 0), scale: 1 }], move); }
    else { const g = Math.max(gap(), innerWidth); now.animate([{ translate: at(way * g, up) }, { translate: at(0, 0) }], move); was.animate([{ translate: at(0, 0), opacity: 1, visibility: 'visible' }, { translate: at(-way * g, -up), opacity: 0, visibility: 'visible' }], move); }
    if (inCars()) [...$('rail').children].forEach((s, k) => { if (k !== ci) s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' }); });
  }
  function enter(i = 0, extra) { const b = B[cur]; if (b.cars.length) list({ cars: b.cars, b: b.name, extra, why: () => '' }, i); }
  function list(s, i = 0, still) {
    if (!inCars() && !still && !history.state) history.pushState({ on: 1 }, '');
    const same = !still && s.b && !i; pass(same, still, () => { set = s; mode('cars'); $('mark').hidden = !(s.b && logos); $('asked').hidden = !!(s.b && logos); if (s.b && logos) { $('mark').src = logo(s.b); $('mark').alt = s.b; } else { $('asked').textContent = s.b || s.title; if (s.by) $('asked').append(Object.assign(document.createElement('span'), { textContent: `, ${s.by}` })); } $('stage').classList.toggle('told', !!s.told); $('stage').classList.toggle('asks', !s.b); $('back').textContent = s.b ? 'All brands' : 'Ask again';
    $('rail').innerHTML = s.cars.map((c, k) => `<button type="button" class="slide${k === i ? ' on' : ''}" data-k="${k}" aria-label="${full(c)}">${s.glass ? '' : img(c, WIDE, k > i + 2 ? 'loading="lazy"' : '')}</button>`).join(''); if (s.glass) $('rail').firstChild.append(s.glass); sharpen($('rail'));
    ci = -1; settle(i); fitCar(); const e = $('rail').children[i]; $('rail').scrollLeft = e.offsetLeft - ($('rail').clientWidth - e.offsetWidth) / 2; }); if (!still) $(s.b ? 'back' : 'info').focus({ preventScroll: true });
  }
  // On a phone the car gets the room between the line above it and the words under it (18 px less where the credit of a photo takes two lines). Where that is too little, the first screen grows instead of putting the name on the car.
  function fitCar() {
    const st = $('stage'), on = narrow.matches && inCars(), g = inCars() && set.glass; if (g) requestAnimationFrame(() => { const b = g.parentElement.getBoundingClientRect(), c = (b.left + b.right) / 2; Works.within(g, on ? c - innerWidth / 2 : b.left - 60, on ? c + innerWidth / 2 : b.right + 60); }); for (const k of ['--sw', '--low', 'min-height']) st.style.removeProperty(k); if (!on) return;
    const r = document.createRange(); r.selectNodeContents($(set.b ? 'back' : 'asked')); const box = st.getBoundingClientRect(), head = r.getBoundingClientRect().bottom - box.top + (set.glass ? 34 : 8), low = box.bottom - $('info').getBoundingClientRect().top + (!set.cars[ci].ph && set.cars.some(c => c.ph) ? 18 : 0) + (set.glass && set.told.t.some(([, , y, up]) => up > y) ? 36 : 0), need = head + low + 130, free = Math.max(box.height, need) - head - low, tall = set.glass ? set.tall : .46, w = Math.min(innerWidth * (set.glass ? .96 : .92), free / tall);
    st.style.setProperty('--sw', `${Math.round(w)}px`); st.style.setProperty('--low', `${Math.round(low + (free - w * tall) * .35)}px`); if (need > box.height) st.style.minHeight = `${Math.round(need)}px`;
  }
  function settle(i) {
    if (i === ci) return; ci = i; const l = set.cars, c = l[i]; [...$('rail').children].forEach((s, k) => s.classList.toggle('on', k === i)); mark(set.at || '#' + of(c));
    if (set.told) return reply(c, set.told);
    const f = [c.mi ? ['Range', c.mi, 'mi'] : c.mpg ? ['Gas mileage', c.mpg, 'mpg'] : 0, c.hp && ['Power', c.hp, 'hp'], ['Seats', c.s, '']].filter(Boolean), nth = l.length > 1 ? `${i + 1} of ${l.length}` : '', why = set.why(c);
    $('info').innerHTML = `<div><p class="pos">${set.b ? `${c.y}${nth ? `, ${nth} from ${c.b}` : `, the only ${c.b} here so far`}` : `${nth}${nth && why ? ': ' : nth && set.by ? `<span class="by">, ${set.by}</span>` : ''}${why}`}</p><h2 style="--n:${full(c).length}">${full(c)}</h2><p class="from">${c.v ? `${c.v}, ` : 'From '}${usd(c.p)} before delivery, ${monthly(c)}</p><div class="acts"><a class="btn main" id="xp" href="${room(c)}">Explore it</a><button type="button" class="btn" id="vs">Compare</button>${set.more ? `<a class="btn" href="${set.more[1]}">${set.more[0]}</a>` : c.i ? `<a class="btn" href="${Duel.page(c)}">Or gas?</a>` : c.nt ? `<a class="btn" href="cars/${c.id}/trims/">${c.nt} trims</a>` : ''}${Shortlist.button(of(c), full(c.i ? BY[c.i] : c))}</div></div><dl class="key">${f.map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}${x[2] ? ` <small>${x[2]}</small>` : ''}</dd></div>`).join('')}</dl>`; Shortlist.paint($('info'));
    $('vs').onclick = () => versus(c); $('pcar').hidden = i === 0; $('ncar').hidden = i === l.length - 1; note(c); if (set.extra) $('info').querySelector('.from').after(Object.assign(document.createElement('small'), { textContent: set.extra }));
  }
  // The answer to a question about one car: large, with a line around it, where to read more, and what to ask next.
  const MORE = { canada: ['See its Canadian prices', c => `cars/${c.id}/trims/#canada`], safety: ['See its safety record', c => `cars/${c.id}/#safety`], owners: ['See where on the car', c => `cars/${c.id}/#owners`], early: ['What we know so far', c => `cars/${c.id}/#owners`], cost: ['See every cost', c => `cars/${c.id}/#cost`], facts: ['See all its facts', c => `cars/${c.id}/#facts`], hybrid: ['Try it with your miles', c => `cars/${c.id}/#hybrid`], garage: ['Try your own garage', c => `showroom.html#${c.id}/garage`], fit: ['Load it with your things', c => `fit/#${c.id}`], versions: ['Compare every trim', c => c.nt ? `cars/${c.id}/trims/` : `cars/${c.id}/`], room: ['See it in each color', c => `showroom.html#${c.id}`] };
  function reply(c, x) {
    const [pair, other] = (x.to || '').split(':'), [label, to] = x.m || (x.load ? ['See it loaded', `fit/#${of(c)}/${x.load}`] : pair === 'best' ? ['See the whole list', `best/${other}/`] : pair === 'cabin' ? ['See it in the photo', `cars/${c.id}/#cabin/${other}`] : other ? ['See both in 3D', `showroom.html#${c.id}--${other}`] : pair === 'trims' ? ['See both trims side by side', `cars/${c.id}/trims/#${x.picks.join('.')}`] : x.picks ? ['See what you get', `cars/${c.id}/#which/${x.picks.join('.')}`] : MORE[pair] ? [MORE[pair][0], MORE[pair][1](c)] : ['Explore it', room(c)]);
    $('info').innerHTML = `<div><h2></h2><p class="from"></p></div><div class="acts"><a class="btn main" id="xp" href="${to}">${label}</a>${x.o ? `<a class="btn" href="${x.o[1]}">${x.o[0]}</a>` : '<button type="button" class="btn" id="vs">Compare</button>'}</div><div class="try follow" role="group" aria-label="Ask next">${x.next.map(([t, q]) => `<button type="button" data-q="${q}">${t}</button>`).join('')}</div>`;
    $('info').querySelector('h2').append(...x.h.split('\n').map(t => Object.assign(document.createElement('span'), { textContent: t }))); $('info').querySelector('.from').textContent = x.p; if (!x.o) $('vs').onclick = () => versus(c); $('pcar').hidden = $('ncar').hidden = true; note(c); if (set.glass) $('credit').innerHTML = `<span>Our own drawing of the ${short(c)}.</span> <span>It shows roughly where things sit.</span>`;
  }
  const versus = c => { const p = pairs.find(p => p.includes(c.id)), o = p ? p.find(x => x !== c.id) : ALL.filter(x => x.t === c.t && x.id !== of(c)).sort((x, y) => Math.abs(x.p - c.p) - Math.abs(y.p - c.p))[0].id; duel(c.id, o); $('duel').scrollIntoView({ behavior: slow }); };
  const slideTo = i => $('rail').children[i]?.scrollIntoView({ behavior: slow, inline: 'center', block: 'nearest' });
  $('rail').addEventListener('scroll', () => { wall.rest(); const r = $('rail'), m = r.scrollLeft + r.clientWidth / 2, off = s => Math.abs(s.offsetLeft + s.offsetWidth / 2 - m); let b = 0; [...r.children].forEach((s, k) => { if (off(s) < off(r.children[b])) b = k; }); if ($('stage').dataset.s === 'cars') settle(b); }, { passive: true });
  $('rail').addEventListener('click', e => { const k = e.target.closest('[data-k]'); if (k) +k.dataset.k === ci ? $('xp').click() : slideTo(+k.dataset.k); }); $('pcar').onclick = () => slideTo(ci - 1); $('ncar').onclick = () => slideTo(ci + 1);
  const out = back => { if (!inCars()) return; const asked = !set.b; pass(asked ? false : !ci, false, () => { mode('brands'); $('stage').classList.remove('asks'); fitCar(); note(B[cur].cars[0]); }); mark('', back === true ? null : { spare: 1 }); if (asked) { $('q').focus({ preventScroll: true }); $('q').select(); } else (touch ? $('next') : $('play')).focus({ preventScroll: true }); }; $('back').onclick = out;
  function open(id, still) { const i = B.findIndex(b => b.cars.some(c => c.id === id)); if (i < 0) return; auto(false); stop(); if (row.get(stand)?.b !== i) { for (const { el } of row.values()) el.remove(); row.clear(); stand = view = 0; seat(0, i); } cur = i; pos = at[i] || 0; view = stand; place(); show(); rest(); const b = B[i]; list({ cars: b.cars, b: b.name, why: () => '' }, b.cars.findIndex(c => c.id === id), still); if (!still) scrollTo({ top: 0, behavior: slow }); }
  $('stage').addEventListener('keydown', e => {
    const s = $('stage').dataset.s, arrow = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Escape' && s !== 'brands') return out(); if (!arrow || e.target.matches('input')) return;
    if (s === 'cars') { e.preventDefault(); const n = ci + arrow; $('rail').children[n]?.focus({ preventScroll: true }); slideTo(n); } else if (e.target.closest('.band,.under')) { e.preventDefault(); pick(cur + arrow); }
  });

  // Ask box. js/ask.js reads the question: one car gets an answer, two stand side by side, anything else is a list of cars.
  const { read, term, wall: every, wordy, about, NEED, and, short, unpack, equipped, itThem } = Ask(cars, brands, pay), told = {}; let turn = 0;
  // The answers about all cars of a maker come in one file.
  const known = c => { const m = c.id.split('-')[0]; return (told[m] ??= fetch(`cars/answers-${m}.json`).then(r => r.ok ? r.json() : null).catch(() => null).then(a => { if (!a) delete told[m]; return a; })).then(a => a?.[c.id] || null); };
  // What you carry: the same rules as "Will it fit my life?", from the trunks in one file.
  let trunk = null; const trunks = () => trunk ??= fetch('fit/data.json').then(r => r.ok ? r.json() : null).catch(() => null).then(d => { if (!d) trunk = null; return d && Carry.open(d); });
  // What every version of every car has, in one file.
  let gear = null; const features = () => gear ??= fetch('cars/features.json').then(r => r.ok ? r.json() : null).catch(() => null).then(f => { if (!f) gear = null; return f && unpack(f); });
  // The trunks are those of the gas versions. A hybrid can have less room.
  const same = (c, h) => h.c && c.c ? h.c > c.c - .4 ? ' The hybrid has the same trunk.' : ` That’s for the gas version, with ${c.c} cubic feet. The hybrid has ${h.c}, so bring your things to the test drive.` : ` That’s for the gas version. Whether the hybrid’s ${c.t === 'Truck' ? 'bed' : 'trunk'} is the same, we don’t know yet.`;
  // What a word means and how things work, in one file (tools/words.mjs). The room goes dark, our car of glass comes in, and the part in question glows. Words about prices and papers stand beside a real car.
  let book = null; const words = () => book ??= fetch('learn/words.json').then(r => r.ok ? r.json() : null).catch(() => null).then(l => { if (!l) book = null; return l; });
  // The picture is black where nothing is. On the canvas black turns to clear, so the room shows through.
  function glass(x, im) {
    const box = document.createElement('span'), [L, T, R, B] = x.v || [0, 0, 1680, 1000], W = R - L, H = B - T, k = Math.min(W, narrow.matches ? 1680 : 2600) / W, [dim, glow] = ['', 'aglow'].map(c => Object.assign(document.createElement('canvas'), { className: c, width: Math.round(W * k), height: Math.round(H * k) })), clear = (cv, draw) => { const g = cv.getContext('2d'); g.fillRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, -L * k, -T * k); draw(g); const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const m = Math.max(p[i], p[i + 1], p[i + 2]), k = m && 255 / m; p[i] *= k; p[i + 1] *= k; p[i + 2] *= k; p[i + 3] = m; } g.putImageData(d, 0, 0); };
    const draw = () => { clear(dim, g => Works.lit(g, im, {})); if (x.g.length || x.d || x.u) clear(glow, g => Works.lit(g, im, x, 1, true)); box.classList.add('in'); };
    box.className = `glass${x.v ? ' scene' : ''}`; const [l, r, top, low] = x.e; box.style.cssText = `--x:${(l - L) / W};--w:${(r - l) / W};--y:${(B - low) / W};aspect-ratio:${W}/${H}`; $('rail').style.setProperty('--tall', (low - top) / (r - l)); box.innerHTML = Works.tags(x, [L, T, W, H]); box.prepend(dim, glow); if (im.complete && im.naturalWidth) draw(); else im.onload = draw; return box;
  }
  async function explain(x, q, l) {
    const my = turn, im = x.g && Object.assign(new Image(), { src: `pictures/works/${x.k || x.c}.webp` }); if (im) await Promise.race([im.decode().catch(() => {}), new Promise(ok => setTimeout(ok, 900))]); if (my !== turn) return;
    list({ cars: [BY[x.c]], title: /\s/.test(q.trim()) ? q.trim() : x.a, at: `#ask/${x.i}`, glass: im && glass(x, im), tall: x.g && (x.e[3] - x.e[2]) / (x.e[1] - x.e[0]), told: { ...x, next: x.x.map(i => l.find(t => t.i === i)).map(t => [t.n || t.a, t.a]) }, why: () => '' });
  }
  // No list here is sorted by reliability or complaints: these cars are too new, and a car that sells more gets more complaints.
  const NEW = 'We don’t rank cars by that, because these are too new to know. Add a car’s name to see what its owners complain about.';
  async function ask(q) {
    const my = ++turn, unsure = /\b(?:reliab|dependab|complain)\w*|\b(?:problem|issue|fault)s?\b/i.test(q), bag = Carry.read(q), t = bag && !(bag.off && read(q).cars.length) && await trunks(), load = t && t.few(bag) ? bag : null, r = read(load ? load.rest : q), hint = (t, a) => { $('hint').textContent = t.trim(); if (a) $('hint').append(' ', Object.assign(document.createElement('a'), { href: a[1], textContent: a[0] })); $('hint').hidden = !t; }, more = r.part ? 'Add a car’s name to ask about features like that.' : unsure ? NEW : r.left?.length ? `We didn’t use “${r.left.join(' ')}”.` : ''; if (my !== turn) return; hint('');
    if (r.cars.length > 1) { const two = r.cars.slice(0, 2).map(c => r.mix?.includes(c) && also.find(h => h.i === c.id)?.id || c.id); duel(...two); $('duel').scrollIntoView({ behavior: slow }); return; }
    if (r.cars.length) { const c = r.cars[0], a = (!r.only || load) && await known(c), h = /\bhybrids?\b/.test(r.rest) && also.find(h => h.i === c.id), fits = load && t.answer(of(c), load); if (my !== turn) return; if (fits && h) fits.p += same(c, h); return a || load ? list({ cars: [c], title: q.trim(), told: { next: [], ...(a && about(c, r, a)), ...fits }, why: () => '' }) : open(c.id); }
    // A question about one part of every car: "biggest screen", "which cars have real knobs".
    const to = !load && every(q, r, WALLS); if (to) { location.href = to; return; }
    // A question about a word goes to the words. `lone`: no other rule made anything of it.
    const lone = ![load, r.type, r.fuel, r.max, r.mo, r.seats, r.rows, r.awd, r.who, r.part, r.cut, r.plug, r.no.any, r.needs.length, r.gear.length].some(Boolean);
    if (q.trim() && !load && !unsure && !r.gone && !r.brands.length && (lone || wordy(q))) { const l = await words(), x = l && term(q, l, lone); if (my !== turn) return; if (x) return explain(x, q, l); }
    // Asked for equipment, a kind of engine or a body, a car stands here in its cheapest version that has all of it, and the button shows the first feature on that version.
    const G = r.gear || [], no = r.no, X = no.gear, asks = G.length || X.length || r.plug || no.plug || r.cut, file = asks && await features(); if (my !== turn) return; if (asks && !file) return hint('We couldn’t load our list of features. Please try again.');
    const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), fitting = new Map(), look = c => { const k = c.i || c.id; if (!fitting.has(c.id)) fitting.set(c.id, equipped(file[k], c.i ? { ...r, fuel: 'Hybrid' } : r, c.aw === 1)); return fitting.get(c.id); };
    const dress = c => { const { hit: t, tie, names: [n] } = look(c); if (!t) return null; const id = c.i || c.id, kin = /hybrid/.test(t.f) && also.find(h => h.i === id); return { ...(kin || c), p: t.p, v: [t.n, ...tie].map(n => kin ? n.replace(/\bHybrid\s?/, '') : n).slice(0, 3).join(' or '), hp: t.hp, mpg: t.mpg, mi: t.mi, s: t.s ?? c.s, base: t.p === c.p, to: `showroom.html#${id}/features/${t.id}${n ? '/' + slug(n) : ''}` }; };
    const NAMED = { SUV: 'SUVs', Truck: 'trucks', Sedan: 'sedans', Hybrid: 'hybrids', Electric: 'electric cars' }, sans = [...X.map(g => g[2]), no.rows && 'a third row', no.awd && (r.type === 'Truck' ? 'four-wheel drive' : 'all-wheel drive')].filter(Boolean).join(' or '), gone0 = [...no.brands, ...[...no.types, ...no.fuels].map(k => NAMED[k]), no.plug && 'plug-ins'].filter(Boolean), but = gone0.length ? `, ${and(gone0)} left out` : '';
    const stay = c => !no.brands.includes(c.b) && !no.types.includes(c.t) && !(no.fuels.includes('Hybrid') && /hybrid/i.test(c.f)) && !(no.fuels.includes('Electric') && c.f === 'Electric') && !(no.rows && c.s > 5 && c.t !== 'Truck') && !(no.awd && c.aw === 1);
    const cheap = (c, p) => (!r.max || p <= r.max) && (!r.mo || pay({ ...c, p }) <= r.mo), it = G.length > 1 ? 'all of that' : 'it', names = l => and(l.map(c => `the ${short(c)}`)), up = s => s[0].toUpperCase() + s.slice(1);
    const once2 = l => l.filter((c, i) => l.findIndex(o => of(o) === of(c)) === i);
    // The cars left out: those that charge extra for it, and those nobody has confirmed it for
    const rest = (l, on) => { const out = asks ? l.filter(c => !on.has(of(c))) : [], some = out.filter(c => { const x = look(c).extra; return x && cheap(c, x.p); }), open = out.filter(c => { const x = look(c).unsure; return !some.includes(c) && x && cheap(c, x.p); }); const ever = X.length ? out.filter(c => look(c).always) : [], over = r.max && !load ? once2(l.map(asks ? dress : c => c).filter(c => c && !on.has(of(c)) && c.p > r.max && c.p <= r.max + Math.max(500, r.max * .015))).sort((a, b) => a.p - b.p) : []; return { some, open, say: G.length || X.length || over.length ? [ever.length && `Standard on every ${ever.length < 3 ? ever.map(short).join(' and ') : `trim of ${ever.length} more`}.`, G.length && some.length && `${G.length > 1 ? 'Part of it costs' : 'Costs'} extra on ${some.length < 3 ? names(some) : `${some.length} more`}.`, (G.length || X.length) && open.length && `Not confirmed for ${open.length < 3 ? names(open) : `${open.length} more`}.`, over.length && `Just over: the ${short(over[0])}${over[0].v ? ` ${over[0].v}` : ''}, ${usd(over[0].p)}.`].filter(Boolean).join(' ') : '' }; };
    // Nothing within the price: the cheapest one that has it, and what a cheaper car charges extra for.
    const closest = (c, { some, open }) => { const t = l => and(l.map(o => { const x = look(o).extra; return `the ${short(o)} ${x.n}, ${usd(x.p)},`; })).replace(/, and/g, ' and'); return `The closest is the ${full(c)} ${c.v}, ${usd(c.p)}, ${monthly(c)}.${G.length && some.length ? ` ${some.length < 3 ? up(t(some)) : `${some.length} others at your price`} charge${some.length > 1 ? '' : 's'} extra for ${G.length > 1 ? 'part of that' : 'it'}.` : ''}${G.length && open.length ? ` Not confirmed for ${open.length < 3 ? names(open) : `${open.length} more`}.` : ''}`; };
    const shown0 = G.length || X.length ? 'Cheapest trim that fits.' : '';
    if (r.who && !r.needs.length && !r.seats && !r.rows && !r.awd && !load) {
      // A kind of buyer: the ranking of its own page, narrowed by whatever else was asked.
      const g = who[r.who], all = g.l.map(([id, v, ver]) => asks ? BY[id] : { ...BY[id], ...(ver && { p: v, v: ver }), sum: v }).filter(c => stay(c) && (!r.brands.length || r.brands.includes(c.b)) && (!r.type || c.t === r.type) && (asks || !r.fuel || c.f === r.fuel || r.fuel === 'Hybrid' && c.f === 'Mild hybrid')), l = (asks ? all.map(dress).filter(Boolean) : all).filter((c, i, a) => (!r.max || c.p <= r.max) && (!r.mo || pay(c) <= r.mo) && a.findIndex(o => of(o) === of(c)) === i), by = [r.brands.join(' and '), r.plug ? 'plug-in' : r.fuel, r.cut?.noun || r.type && KIND[r.type][1]].filter(Boolean).join(' ');
      if (l.length) { auto(false); return list({ cars: l, title: `${g.h}${by ? `, ${by} only` : ''}${G.length ? `, with ${and(G.map(g => g[2]))}` : ''}${sans && `, without ${sans}`}${r.max ? `, under ${usd(r.max)}` : ''}${r.mo ? `, under ${usd(r.mo)} a month` : ''}${but}`, extra: [shown0, rest(all, new Set(l.map(of))).say, more].filter(Boolean).join(' '), more: ['How we picked', `best/${r.who}/`], why: c => g.unit && c.sum ? `${usd(c.sum)} ${g.unit}` : '' }); }
      const c = asks && all.map(dress).filter(Boolean).sort((a, b) => a.p - b.p)[0];
      return hint(`Nothing in our ${g.h[0].toLowerCase() + g.h.slice(1)} fits that. ${c ? closest(c, rest(all, new Set())) + ' ' : ''}${more}`);
    }
    const any = load || asks || r.type || r.fuel || r.max || r.mo || r.seats || r.rows || r.awd || r.needs.length || r.brands.length > 1 || no.any;
    if (!any && r.gone) return hint(`We don’t have the ${r.gone} yet.`);
    if (!any && r.brands.length) { const i = B.findIndex(b => b.name === r.brands[0]); auto(false); go(i); if (!B[i].cars.length) return hint(`We don’t have ${B[i].name} yet. It’s coming soon.`); return enter(0, more); }
    if (!any) return hint(r.part ? 'Add a car’s name to ask about features like that.' : /mini-?vans?/i.test(q) ? 'We don’t have minivans yet.' : unsure ? NEW : q.trim() ? 'We can’t answer that one yet. Try a car, a type or a price.' : 'Type a car, a budget, or what matters to you.', q.trim() && ['Look up a word', 'learn/#words']);
    // Asked for all-wheel drive, a car whose versions we know joins with its cheapest one that has it.
    const four = c => !r.awd || c.aw === 1 ? c : c.aw ? { ...c, ...c.aw, pick: 'awd' } : null, kin = (!asks && !load && (r.fuel === 'Hybrid' || r.needs.length) ? [...ALL, ...also] : ALL).filter(c => stay(c) && (!r.brands.length || r.brands.includes(c.b)) && (!r.type || c.t === r.type) && (asks || !r.fuel || c.f === r.fuel || r.fuel === 'Hybrid' && c.f === 'Mild hybrid') && (!r.seats || c.s >= r.seats) && (!r.rows || c.s > 5 && c.t !== 'Truck')), base = kin.map(asks ? dress : four).filter(Boolean), paid = base.filter(c => (!r.max || c.p <= r.max) && (!r.mo || pay(c) <= r.mo)), goes = load && t.all(load), fit = goes ? paid.filter(c => goes.get(of(c))?.ok) : paid;
    const what0 = [r.brands.join(' and '), r.plug ? 'plug-in hybrid' : r.fuel && r.fuel.toLowerCase(), r.cut?.noun || (r.type ? KIND[r.type][1] : 'cars')].filter(Boolean).join(' '), withs = [r.awd && 'all-wheel drive', r.rows && 'three rows', r.seats && `${r.seats} seats or more`, ...G.map(g => g[2])].filter(Boolean), ks = r.needs.length ? r.needs : ['p'], has = fit.filter(c => ks.every(k => NEED[k][1](c) != null));
    const what = up(what0) + (withs.length ? ` with ${and(withs)}` : '') + (sans && ` ${withs.length ? 'but ' : ''}without ${sans}`) + (r.max ? ` under ${usd(r.max)}` : '') + (r.mo ? ` under ${usd(r.mo)} a month` : '') + (load ? ` that take ${t.said(load.bag)}` : '') + but;
    if (load && paid.length && !fit.length) return hint(`Nothing here takes ${t.said(load.bag)} ${t.riding(load)}. ${more}`);
    if (!has.length) {
      const c = [...base].sort((a, b) => a.p - b.p)[0], left = asks && rest(kin, new Set());
      if (!c && X.length && !G.length) return hint(`${left.open.length ? `We can’t confirm that for any of our ${what0} yet.` : `Every one of our ${what0} comes with ${itThem(X.map(g => g[2]))}.`} ${more}`);
      if (!c && G.length) return hint(`${left.some.length ? `Only for extra money, on ${left.some.length < 5 ? names(left.some) : `${left.some.length} of our ${what0}`}.` : left.open.length ? `We can’t confirm that for any of our ${what0} yet.` : `None of our ${what0} has that, as far as we know.`} ${more}`);
      return hint(!fit.length && c ? `Nothing here fits that. ${asks ? closest(c, left) : `The closest is the ${full(c)}, ${usd(c.p)}, ${monthly(c)}.`} ${more}` : fit.length ? 'We don’t have that figure for these cars yet, so we can’t rank them.' : `We don’t have ${what[0].toLowerCase() + what.slice(1)} yet.`);
    }
    const rank = (c, k) => has.filter(o => NEED[k][1](o) > NEED[k][1](c)).length, score = c => ks.reduce((t, k) => t + rank(c, k), 0); has.sort((a, b) => score(a) - score(b) || a.p - b.p); auto(false); const once = l => new Set(l.map(of)).size, shown = has.filter((c, i) => has.findIndex(o => of(o) === of(c)) === i);
    const near = load ? once(paid.filter(c => goes.get(of(c))?.maybe)) : 0, gone = once(fit) - once(has), two = r.awd && !asks ? once(kin) - once(base) : 0, extra = [shown0, rest(kin, new Set(fit.map(of))).say, load && `${t.riding(load)[0].toUpperCase() + t.riding(load).slice(1)}.${near ? ` ${near} more ${near > 1 ? 'are' : 'is'} too close to call.` : ''}`, more, gone && `${gone} left out: a figure isn’t published.`, two && `${two} left out: we only know their two-wheel drive version.`].filter(Boolean).join(' ');
    const YEARS = ['own', 'ins', 'kv']; // figures we have for the cheapest version of a car only
    list({ cars: shown, title: what, by: `${ks.map(k => NEED[k][0]).join(' and ')} first`, extra, more: load && ['Load them', `fit/#${of(shown[0])}/${t.code(load)}`], why: c => [load && goes.get(of(c)).short, ...ks.filter(k => k !== 'p').map(k => NEED[k][2](c) + (c.to && !c.base && YEARS.includes(k) ? ' in its cheapest trim' : ''))].filter(Boolean).join(', ') });
  }
  $('askf').addEventListener('submit', e => { e.preventDefault(); $('q').blur(); trying(false); ask($('q').value); }); for (const x of ['try', 'info']) $(x).addEventListener('click', e => { const b = e.target.closest('.try button'); if (b) { trying(false); $('q').value = b.dataset.q || b.textContent; ask($('q').value); } }); 
  // Questions to try show while the box is in use, and go when you turn to something else.
  const trying = on => $('try').classList.toggle('on', on), say = $('try').parentNode; $('q').addEventListener('focus', () => { auto(false); trying(true); });
  document.addEventListener('pointerdown', e => { if (!say.contains(e.target)) trying(false); }); say.addEventListener('focusout', e => { if (e.relatedTarget && !say.contains(e.relatedTarget)) trying(false); }); say.addEventListener('keydown', e => { if (e.key === 'Escape') trying(false); });

  // Price finder, and the best sellers
  const tile = (c, t, s) => `<a class="tile" href="cars/${c.id}/" data-id="${c.id}"><i>${img(c, '(max-width:440px) 83vw, (max-width:1036px) 370px, 36vw', 'loading="lazy"')}</i><b>${t}</b><span>${s}</span></a>`;
  function cash() {
    const v = +$('cash').value, at = $('cash'); at.style.setProperty('--p', (v - at.min) / (at.max - at.min) * 100 + '%'); const l = ALL.filter(c => c.p <= v && (!kind || c.t === kind)); $('n').textContent = `${l.length} ${kind ? KIND[kind][l.length === 1 ? 0 : 1] : l.length === 1 ? 'car' : 'cars'}`; $('max').textContent = usd(v); document.querySelectorAll('#types button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === kind));
    $('fits').innerHTML = l.reverse().map(c => tile(c, full(c), `<strong>${usd(c.p)}</strong> <small>${monthly(c)}</small>`)).join('') || '<p>None at this price. Slide to the right to see more.</p>'; $('fits').scrollLeft = 0;
  }
  $('cash').addEventListener('input', cash); $('types').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { kind = b.dataset.t; cash(); } });
  // The best sellers: ten names on a computer, with the car of the one you point at beside them; on a phone one large car at a time, to swipe through. Either way the button is about the car on show, and a name goes to that car's own page.
  { const row = $('tops'), stage = $('topPic'), wide = matchMedia('(min-width:900px)'), size = c => +((c.len / 190) ** .6 / (.137 + .00253 * c.len)).toFixed(3), [back, on] = row.parentNode.querySelectorAll('.along button'); let at = -1, wait = 0;
    row.innerHTML = best.map((t, i) => `<li><a href="cars/${t.id}/"><i>${img(BY[t.id], '108vw', 'loading="lazy"')}</i><em>${i + 1}</em><b>${t.name}</b><span>${t.sold}<small> sold, from ${usd(BY[t.id].p)}</small></span></a></li>`).join('');
    const step = () => row.children[1].offsetLeft - row.children[0].offsetLeft;
    // The car that stands there stays until the next one's picture has arrived.
    const bring = i => {
      if (i === at) return; at = i; const t = best[i], c = BY[t.id]; [...row.children].forEach((l, k) => l.classList.toggle('on', k === i)); $('topIn').href = `showroom.html#${c.id}`; $('best').style.setProperty('--sky', c.sky || '#dde0e1'); $('topName').innerHTML = `<b>${c.y} ${full(c)}</b> <span>from ${usd(c.p)}, ${monthly(c)}</span>`; if (!wide.matches) return;
      const box = document.createElement('i'), z = size(c), first = !stage.firstChild; box.style.setProperty('--z', z); box.innerHTML = img(c, `${Math.round(52 * z)}vw`, first ? 'loading="lazy"' : ''); const put = () => { if (at === i) { stage.href = `cars/${t.id}/`; stage.replaceChildren(box); } }; if (first) put(); else box.firstChild.decode().then(put, put);
    };
    const near = () => Math.max(0, Math.min(best.length - 1, Math.round(row.scrollLeft / step()))), ends = () => { if (wide.matches) return; back.disabled = row.scrollLeft < 8; on.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 8; bring(on.disabled ? best.length - 1 : near()); };
    for (const b of [back, on]) b.addEventListener('click', () => row.scrollBy({ left: step() * b.dataset.by, behavior: calm ? 'instant' : 'smooth' })); row.addEventListener('scroll', ends, { passive: true });
    const which = e => [...row.children].indexOf(e.target.closest('li')), over = e => { clearTimeout(wait); const i = which(e); if (wide.matches && i >= 0 && e.pointerType === 'mouse') wait = setTimeout(bring, 90, i); };
    row.addEventListener('pointerover', over); row.addEventListener('pointerleave', () => clearTimeout(wait)); row.addEventListener('focusin', e => { if (wide.matches && e.target.matches(':focus-visible')) bring(which(e)); });
    // Without a mouse the first tap on a name brings its car, the second one opens its page.
    row.addEventListener('click', e => { if (wide.matches && !matchMedia('(hover:hover)').matches && !row.children[at].contains(e.target)) { e.preventDefault(); bring(which(e)); } });
    const lay = () => { const i = Math.max(0, at); at = -1; if (wide.matches) bring(i); else { row.scrollLeft = i * step(); ends(); } }; wide.addEventListener('change', lay); addEventListener('resize', ends); lay(); }
  for (const x of ['fits', 'pair']) $(x).addEventListener('click', e => { const t = e.target.closest('[data-id]'); if (t && !e.metaKey && !e.ctrlKey) { e.preventDefault(); open(t.dataset.id); } });

  const POP = [['toyota-rav4', 'honda-cr-v'], ['ford-f-150', 'chevrolet-silverado-1500'], ['toyota-camry', 'honda-accord'], ['tesla-model-y', 'hyundai-ioniq-5'], ['kia-telluride', 'toyota-grand-highlander'], ['toyota-corolla', 'honda-civic']];
  // Two cars, one plain answer at a time (js/duel.js). The numbers behind it are on compare/.
  const table = Duel.table({ cars: [...cars, ...also], pairs, lead, say: (c, i, why) => `<p><b>Choose the <span>${Duel.short(c)}</span></b> ${Duel.list(why)}</p>` }), title = Duel.names([...document.querySelectorAll('#duel .swap')], [...ALL, ...also].map(c => [c.id, full(c)]).sort((a, b) => a[1].localeCompare(b[1])), x => duel(...x));
  function duel(a, b) {
    title([a, b]); const t = table(a, b); $('picks').innerHTML = t.picks; $('brief').href = t.own ? `${t.own}#minute` : `compare/#${a}--${b}/minute`; $('brief').setAttribute('aria-label', `${Duel.short(BY[a])} or ${Duel.short(BY[b])} in one minute`); $('full').href = t.own || `compare/#${a}--${b}`; $('pair').innerHTML = [BY[a], BY[b]].map(c => `<a href="${Duel.page(c)}"${c.i ? '' : ` data-id="${c.id}"`} aria-label="See the ${full(c)}">${img(c, '(max-width:760px) 66vw, 62vw', 'loading="lazy"')}</a>`).join('');
    [...$('pairs').children].forEach((x, i) => x.setAttribute('aria-pressed', POP[i].join() === [a, b].join()));
  }
  $('pairs').innerHTML = POP.map(p => `<button type="button" aria-pressed="false">${BY[p[0]].n} or ${BY[p[1]].n}</button>`).join(''); $('pairs').addEventListener('click', e => { const b = e.target.closest('button'), i = [...$('pairs').children].indexOf(b); if (i >= 0) hold(b, () => duel(...POP[i])); });

  // Four cabins, and one part of all of them at a time.
  const cabins = $('inside'), named = cabins?.querySelector('.tabs'), point = (a, to) => a.setAttribute('href', a.getAttribute('href').replace(/#.*/, '#' + to)); named?.addEventListener('click', e => {
    const b = e.target.closest('button'), { part, head, sum, say } = b?.dataset || {}; if (!part || b.getAttribute('aria-pressed') === 'true') return; const at = named.getBoundingClientRect().top;
    for (const t of named.children) t.setAttribute('aria-pressed', t === b); if (named.scrollWidth > named.clientWidth + 20) named.scrollBy({ left: b.getBoundingClientRect().left + b.offsetWidth / 2 - innerWidth / 2, behavior: slow });
    cabins.querySelector('h2').textContent = head; cabins.querySelector('.sub').textContent = sum; cabins.querySelector('.u-more p').textContent = say; point(cabins.querySelector('.u-more a'), `inside/${part}`); scrollBy({ top: named.getBoundingClientRect().top - at, behavior: 'instant' }); // a longer heading grows upward: what the finger is on stays there
    for (const a of cabins.querySelectorAll('.u-car')) { const [says, to, move, d] = JSON.parse(a.dataset.at)[part]; point(a, `cabin/${to}`); a.querySelector('strong').textContent = says; a.querySelector('i').style.cssText = move; a.querySelector('svg').innerHTML = `<path d="${d}"/>`; }
  });

  const at0 = () => location.hash.slice(1), start = BY[at0()]; show(); measure(); duel(...POP[0]); cash();
  if (location.hash === '#q') { auto(false); $('q').focus(); }
  // index.html#ask/cvt opens with that word explained.
  const tell = () => { const word = at0().match(/^ask\/([a-z0-9-]+)$/)?.[1]; if (word) { auto(false); history.replaceState({ on: 1 }, ''); words().then(l => { const x = l?.find(t => t.i === word && t.a); if (x) { $('q').value = x.a; explain(x, x.a, l); } else mark('', null); }); } }; tell();
  addEventListener('popstate', () => { if (!history.state?.on) out(true); else if (BY[at0()]) open(at0(), true); else tell(); });
  if (start) open(start.id, true); else { if (!calm) { pos -= total * .16; place(); go(cur, 1900); } auto(!calm && !touch); }
  document.fonts?.ready.then(measure); addEventListener('load', () => { measure(); if (!raf) rest(); }); new ResizeObserver(() => { if ($('band').clientWidth !== W) { measure(); fitCar(); } }).observe($('band'));
}
