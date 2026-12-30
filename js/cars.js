// The list of every car. It filters by kind, brand and budget and sorts by one figure; the cars are already on the page, so it works without this too. The ten best sellers carry their place (data-rank).
// The same cars also stand on a wall, from the driver's seat ("Inside"), as glass ("X-ray") or in a crash test ("Safety"). There one part is chosen for all of them at once (tools/wall.mjs): every cabin moves to its screen, every engine lights up, every car goes through the same test. All eight tests together are a board, with a car in each row.
{
  const $ = i => document.getElementById(i), items = [...$('grid').children].map(el => ({ el, id: el.querySelector('a').getAttribute('href').replace(/\/(index\.html)?$/, ''), k: el.dataset.k.split(' '), b: el.dataset.b, n: el.dataset.n, v: JSON.parse(el.dataset.v), fact: el.querySelector('.why'), most: el.querySelector('.why').innerHTML, usual: el.dataset.fact })), tabs = [...$('types').querySelectorAll('button')], calm = matchMedia('(prefers-reduced-motion:reduce)');
  // The figure a list is sorted by, on every card. NOT: what a card says where there is none.
  const NOT = { gas: 'No official mileage yet', own: 'No official mileage yet' }, SAY = { sold: (v, c) => c.most, gas: (v, c) => c.usual, leg: v => `${v} in of back seat legroom`, cargo: v => `${v} cu ft of trunk space`, hp: v => `${v} hp`, tow: v => `Tows up to ${v.toLocaleString('en-US')} lb`, clear: v => `${v} in off the ground`, own: v => `About $${(-v).toLocaleString('en-US')} to own for five years` };

  // The wall: for each way the cars with their pictures and short facts, and for each part its name, heading, sentence and groups. All of it comes from tools/wall.mjs.
  const DATA = JSON.parse($('wall').textContent), WAYS = { inside: DATA.seat, 'x-ray': DATA.glass, safety: DATA.safety }, mine = c => WAYS[way]?.cars[c.id]?.few[part];

  // Each kind and each brand has its own link, such as cars/#suvs, cars/#toyota or cars/#suvs/toyota, and so has each part of the wall: cars/#inside/screen, cars/#x-ray/engine/suvs, cars/#safety/side/sedans.
  // The crash tests open with one kind of car, because a front crash says nothing about two cars of different weight. `lent`: nobody has asked for that kind, so it goes again with the crash tests.
  const money = $('money'), word = b => b.dataset.k ||= b.textContent.toLowerCase().replace(/\W+/g, '-'), start = w => WAYS[w]?.first || ['all', word(tabs[0])], named = k => tabs.find(b => word(b) === k), makes = $('brand'), called = b => [...makes.options].find(o => o.value === b).text, fit = (k, b) => items.filter(c => (k === tabs[0] || c.k.includes(word(k))) && (!b || c.b === b)); let kind = tabs[0], brand = '', way = '', part = 'all', lent = false;
  const lend = () => { const k = named(start(way)[1]); return k === tabs[0] ? k : [k, ...tabs.slice(1, 4)].find(b => fit(b, brand).length) || tabs[0]; };
  // The budget: the most a car may cost, by its price or by its monthly cost (cars/#under-30000, cars/#suvs/under-900-a-month). It counts for the plain list. An amount that is not in the list gets a line of its own there.
  const cap = () => { const [, n, m] = money.value.match(/^(\d+)(-a-month)?$/) || []; return !way && n ? { by: m ? 'month' : 'price', n: +n } : null; };
  function allow(n, m) { if (n < 1e3 && !m || n < 100 || n > 1e6) return; const v = n + m, group = money.querySelectorAll('optgroup')[m ? 1 : 0]; if (![...money.options].some(o => o.value === v)) group.insertBefore(new Option(`Up to $${n.toLocaleString('en-US')}`, v), [...group.children].find(o => parseInt(o.value) > n) || null); money.value = v; }
  const read = () => { const l = location.hash.slice(1).split('/').map(k => k === 'pickups' ? 'trucks' : k); if (l[0] === 'hybrids') return location.replace($('types').querySelector('a').href); way = WAYS[l[0]] && $('ways') ? l.shift() : ''; part = way && WAYS[way].parts[l[0]] ? l.shift() : start(way)[0]; brand = [...makes.options].slice(1).map(o => o.value).find(b => l.includes(b)) || ''; const asked = tabs.find(b => l.includes(word(b)) && fit(b, brand).length); kind = asked || lend(); lent = !asked && kind !== tabs[0]; const m = l.map(k => k.match(/^under-(\d+)(-a-month)?$/)).find(Boolean); money.value = ''; if (m) allow(+m[1], m[2] || ''); };
  const write = () => { const p = start(way)[0], l = [way, way && part !== p && part, kind !== lend() && word(kind), brand, !way && money.value && `under-${money.value}`].filter(Boolean).join('/'); history.replaceState(null, '', l ? '#' + l : location.pathname); };

  // The pictures of the wall come when a car is about to be seen. In a copy that may only hold so many files, all of them travel in one.
  const packs = {}, picture = (at, id) => !/\.json$/.test(at) ? Promise.resolve(`${at}${id}.webp`) : (packs[at] ||= fetch(at).then(r => r.json()).then(all => { for (const k in all) { const [head, b] = all[k].split(','), a = atob(b), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); all[k] = URL.createObjectURL(new Blob([u], { type: head.slice(5, head.indexOf(';')) })); } return all; })).then(all => all[id]);
  const near = 'IntersectionObserver' in window && new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { near.unobserve(e.target); e.target.wake(); } }, { rootMargin: '500px 0px' });
  const MOST = Math.max(...Object.values(DATA.glass?.cars || {}).map(c => c.size));
  // One car in the crash tests. Below its picture it says what lights up, each part in the color of its light. The same car also has a row on the board with all eight tests.
  const make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html }), bars = n => n ? `<span class="grade" data-g="${n}" aria-hidden="true">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(4 - n)}</span>` : '<span class="x-no" aria-hidden="true"></span>', GRADE = ['No result', 'Poor', 'Marginal', 'Acceptable', 'Good'], own = c => c.el.querySelector('a').getAttribute('href').replace(/#.*/, '');
  function test(c) {
    const { at, parts, cars } = DATA.safety, { few, cut } = cars[c.id]; if (!cut) return null; const a = make('a', 'x-car x-safe', '<i></i><span><b></b><strong></strong></span>'), [pic, say] = a.children, pics = {}; let on = ''; say.firstChild.textContent = c.n;
    const row = make('div', 'x-row', '<a class="x-who"><i></i><span><b></b></span></a>'), who = row.firstChild, photo = c.el.querySelector('a i img')?.cloneNode(); who.href = `${own(c)}#safety`; who.querySelector('b').textContent = c.n; if (few.all.only) who.lastChild.append(make('small', '', few.all.only)); if (photo) { photo.alt = ''; if (photo.sizes) photo.sizes = '150px'; photo.loading = 'lazy'; who.firstChild.append(photo); }
    Object.keys(parts).filter(k => k !== 'all').forEach((k, i) => { const n = few.all.n[i], o = make('a', 'x-cell', bars(n)); o.href = `${own(c)}#safety/${k}`; o.setAttribute('aria-label', `${parts[k].name}: ${GRADE[n]}`); if (!n) o.removeAttribute('href'); row.append(o); });
    // Another test: the new picture comes over the old one, first without color, and then what went wrong lights up.
    const light = () => { for (const k in pics) pics[k].classList.toggle('on', k === on); };
    a.wake = () => { const p = on; if (!few[p]?.at || pics[p] || p === 'all') return; const im = pics[p] = make('img', ''); im.alt = ''; im.width = 720; im.height = 480; pic.append(im); const lost = () => { im.remove(); delete pics[p]; }; picture(at.replace('*', p), c.id).then(u => { im.onload = () => { im.offsetWidth; if (on === p) light(); }; im.onerror = lost; im.src = u; }).catch(lost); };
    const show = p => { on = p; const f = few[p]; if (!f?.at || p === 'all') return; a.href = `${own(c)}#safety/${p}`; const text = f.glow ? f.glow.map(([n, g], i) => `<em data-g="${g}">${i ? n : n[0].toUpperCase() + n.slice(1)}</em>`).join(', ') : f.text; say.children[1].innerHTML = `${bars(f.n)}<span class="vh">${GRADE[f.n]}. </span><span>${text}</span>`; say.querySelector('small')?.remove(); if (f.only) say.append(make('small', '', f.only)); if (pics[p]?.naturalWidth) light(); else if (near) near.observe(a); else a.wake(); };
    c.el.append(a, row); return { el: a, few, show };
  }
  // One car on the wall: a link to the same part on its own page.
  function tile(c, w) {
    if (w === 'safety') return test(c);
    const { at, to, cars } = WAYS[w], car = cars[c.id]; if (!car?.cut) return null; const a = document.createElement('a'), glass = w === 'x-ray', pic = document.createElement('i'), img = document.createElement('img'), say = document.createElement('span'), lit = {};
    a.className = `x-car x-${glass ? 'glass' : 'seat'}`; img.alt = ''; say.innerHTML = '<b></b><strong></strong>'; say.firstChild.textContent = c.n; pic.append(img); a.append(pic, say); let src, on = '', ring;
    // Every glass car stands on the same ground and at the same scale: the longest one fills its place.
    if (glass) { const [x0, x1, , y1] = car.box, wide = car.size / MOST / (x1 - x0); pic.style.cssText = `width:${wide * 92}%;left:${50 - (x0 + x1) / 2 * wide * 92}%;--foot:${y1}`; img.width = 840; img.height = 846; } else { img.width = 1200; img.height = 800; pic.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 1500 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg>'); }
    const light = k => { const [x, y, w$, h, big, X, Y] = car.cut[k], o = document.createElement('u'); o.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${w$ * 100}%;height:${h * 100}%;background:url("${src}") ${X * 100}% ${Y * 100}%/${big * 100}% auto`; pic.append(o); o.offsetWidth; return o; };
    // The photograph moves until the part fills most of the frame, and never so far that its edge shows. A name that takes two lines on a phone pushes the part up a little, so that its outline stays above the words.
    const show = p => { on = p; const f = car.few[p]; if (!f?.at) return; say.lastChild.textContent = f.text; if (f.tag) say.firstChild.dataset.tag = f.tag; else delete say.firstChild.dataset.tag; a.href = `${c.id}/#${to}${p === 'all' ? '' : `/${glass && f.at[0] !== p ? f.at[0] : f.at || p}`}`.replace('/#', a.dataset.page || '/#'); if (!src) return;
      if (glass) { for (const k of f.at) lit[k] ||= light(k); for (const k in lit) lit[k].classList.toggle('on', f.at.includes(k)); a.classList.toggle('x-one', p !== 'all'); return; }
      const b = car.cut[f.at], d = p !== 'all' && car.ring[f.at] || ''; if (ring?.getAttribute('d') !== d) { ring?.remove(); ring = null; if (d) { pic.lastChild.innerHTML = `<path d="${d}"/>`; ring = pic.lastChild.firstChild; } } if (p === 'all' || !b) { pic.style.cssText = ''; return; } const [l, t, w$, h] = b, k = Math.max(1, Math.min(74 / w$, 62 / h, 3.1)), off = (m, mid) => Math.max(100 - 100 * k, Math.min(0, mid - m * k)), long = innerWidth <= 760 && (c.n + (f.tag ? ` (${f.tag})` : '')).length * 7.4 > innerWidth / 2 - 22; pic.style.cssText = `--k:${k.toFixed(3)};transform:translate(${off(l + w$ / 2, 50).toFixed(2)}%,${off(t + h / 2, long ? 34 : 45).toFixed(2)}%) scale(${k.toFixed(3)})`; };
    a.wake = () => picture(at, c.id).then(u => { img.onload = () => { src = u; a.classList.add('x-in'); show(on); }; img.src = u; }).catch(() => {}); if (/index\.html$/.test(c.el.querySelector('a').getAttribute('href'))) a.dataset.page = '/index.html#';
    c.el.append(a); near ? near.observe(a) : a.wake(); return { el: a, few: car.few, show };
  }

  // Cars that stay glide to their new place, so you can follow them. Only the ones in view, before or after.
  const spots = () => new Map(items.filter(c => !c.el.hidden).map(c => [c, c.el.getBoundingClientRect()])), seen = r => r.bottom > -200 && r.top < innerHeight + 200;
  function glide(was) {
    if (calm.matches) return;
    for (const [c, r] of spots()) {
      const o = was.get(c), near = seen(r), x = o && o.left - r.left, y = o && Math.max(-innerHeight, Math.min(innerHeight, o.top - r.top));
      if (o && (near || seen(o)) && (x || y)) c.el.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.23,1,.32,1)' });
      else if (!o && near) c.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    }
  }
  const sect = $('grid').closest('section'), sort = $('sort').closest('label'), kinds = $('kinds').closest('label');
  // The question and its answer take two lines or four. The longest of a way gives them all the same room, so that the row of parts below never moves while someone goes through it.
  // How much of the bar stays at the top while the page scrolls, and how much the header takes above it on a phone (.over, js/look.js).
  const bar = document.querySelector('.e-bar'), stays = () => bar.offsetHeight - (parseFloat(getComputedStyle(bar).getPropertyValue('--tuck')) || 0), over = () => document.documentElement.classList.contains('over') ? document.querySelector('.site-head').offsetHeight : 0;
  const block = $('top').parentElement, rooms = {}, ask = set => { const now = kind === tabs[0] ? '' : word(kind); $('top').textContent = set.head.replace('{cars}', WAYS[way].called?.[now]); $('under').textContent = brand ? `${fit(kind, brand).length} from ${called(brand)}.` : set.sums[now] || 'None of these.'; };
  // What stands over the plain list: the brand, or the kind of car, and how many there are.
  const TITLE = { electric: 'Electric cars' }, title = () => brand ? kind === tabs[0] ? called(brand) : `${called(brand)} ${word(kind) === 'suvs' ? 'SUVs' : (TITLE[word(kind)] || kind.textContent).toLowerCase()}` : TITLE[word(kind)] || kind.textContent;
  function level() {
    block.style.minHeight = ''; const parts = WAYS[way]?.parts; if (!parts) return;
    const most = rooms[[way, tabs.indexOf(kind), innerWidth]] ??= Math.max(...Object.values(parts).map(set => { ask(set); return block.offsetHeight; })); block.style.minHeight = `${most}px`;
  }
  const again = () => { if (!WAYS[way]) return; level(); ask(WAYS[way].parts[part]); }; let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; again(); } }); document.fonts?.ready.then(() => { for (const k in rooms) delete rooms[k]; again(); });
  function draw(move, up) {
    const was = move === 'glide' && spots(), by = $('sort').value, fits = fit(kind, brand); for (const h of $('grid').querySelectorAll('.x-set,.x-heads')) h.remove();
    let show = fits; const wall = WAYS[way], set = wall?.parts[part], order = () => [...$('grid').children].filter(e => !e.hidden).map(e => e.dataset.n).join(), old = order();
    if (!wall) {
      // A budget that no car keeps shows the closest ones, so that nobody ends up with an empty page.
      const top = cap(), known = c => by === 'name' || c.v[by] != null, sure = top ? fits.filter(c => c.v[top.by] != null) : fits, kept = top ? sure.filter(c => -c.v[top.by] <= top.n) : fits, none = !kept.length && (sure.length ? 'near' : 'open'); show = none === 'near' ? [...sure].sort((a, b) => b.v[top.by] - a.v[top.by]).slice(0, 3) : none ? fits : kept; if (!none) show.sort((a, b) => by === 'name' ? a.n.localeCompare(b.n) : known(b) - known(a) || b.v[by] - a.v[by] || b.v.price - a.v.price);
      for (const c of items) c.fact.innerHTML = by === 'tow' && c.el.dataset.tow || (!SAY[by] ? c.usual : c.v[by] != null ? SAY[by](c.v[by], c) : by === 'cargo' && c.k.includes('trucks') ? 'A bed instead of a trunk' : NOT[by] || 'Figure not published');
      $('top').textContent = title(); const n = `${show.length} ${show.length === 1 ? 'car' : 'cars'}`, up = top && `$${top.n.toLocaleString('en-US')}`; $('under').textContent = none === 'open' ? 'Monthly cost not known yet.' : none ? `None up to ${up}${top.by === 'month' ? ' a month' : ''}. ${show.length > 1 ? 'The closest ones:' : 'The closest one:'}` : top ? top.by === 'month' ? `${n}, monthly cost up to ${up}.` : `${n} up to ${up}.` : `${n}, from $${Math.min(...show.map(c => -c.v.price)).toLocaleString('en-US')}.`;
      // The ten best sellers of all: their place counts only among all cars.
      const place = by === 'sold' && kind === tabs[0] && !brand && !top; items.forEach(c => { delete c.el.dataset.rank; }); if (place) show.slice(0, 10).forEach((c, i) => { c.el.dataset.rank = i + 1; }); $('open').hidden = !(top?.by === 'month' && fits.some(c => c.v.month == null)); level(); $('found').textContent = `${show.length} ${show.length === 1 ? 'car' : 'cars'}. Sorted by: ${$('sort').selectedOptions[0].text.toLowerCase()}.`;
    } else {
      for (const c of fits) c[way] ??= tile(c, way) || false;
      // First the cars whose picture shows the part, then the others with what we know about them, then the ones we know nothing about.
      const sets = Object.keys(set.sets || {}), known = fits.filter(mine).sort((a, b) => sets.indexOf(mine(a).group) - sets.indexOf(mine(b).group) || mine(a).by - mine(b).by || b.v.sold - a.v.sold), rest = known.filter(c => !mine(c).at), gone = fits.filter(c => !mine(c)); show = known.filter(c => mine(c).at);
      level(); ask(set); $('say').textContent = known.length ? set.say : '';
      $('rest').hidden = !rest.length; $('rest').innerHTML = `<h2>${rest.length > 1 ? 'The others' : 'One more'} <span>${rest.length > 1 ? wall.others : wall.other}</span></h2><ul>${rest.map(() => '<li><a><b></b> <span></span></a></li>').join('')}</ul>`; [...$('rest').querySelectorAll('a')].forEach((a, i) => { a.href = rest[i].el.querySelector('a').getAttribute('href'); a.firstChild.textContent = rest[i].n; a.lastChild.textContent = mine(rest[i]).text; });
      $('without').textContent = `${gone.length ? `${(part === 'all' ? '' : wall.none[part]) || wall.gone}: ${gone.map(c => c.n).join(', ')}. ` : ''}${wall.note || ''}`; $('without').hidden = !$('without').textContent;
    }
    if ($('next')) { $('next').innerHTML = way === 'safety' ? tabs.slice(1, 4).filter(b => b !== kind).map(b => `<button type="button" class="btn" data-kind="${word(b)}">${b.textContent}</button>`).join('') : ''; $('next').hidden = way !== 'safety'; }
    for (const c of items) c.el.hidden = !show.includes(c); $('grid').append(...show.map(c => c.el)); $('grid').dataset.by = by; tabs.forEach(b => b.setAttribute('aria-pressed', b === kind)); tabs[0].textContent = $('kinds').options[0].text = brand ? 'All types' : 'Every car'; $('kinds').value = tabs.indexOf(kind); makes.value = brand;
    if (set?.sets) for (const [g, title] of Object.entries(set.sets)) { const l = show.filter(c => mine(c).group === g); if (l.length) { const h = document.createElement('li'); h.className = l[0] === show[0] ? 'x-set x-one' : 'x-set'; h.innerHTML = '<h2></h2><span></span>'; h.firstChild.textContent = title; if (way === 'safety' && part !== 'all') h.firstChild.insertAdjacentHTML('afterbegin', bars(mine(l[0]).n)); h.lastChild.textContent = l.length; l[0].el.before(h); } }
    if (way === 'safety' && part === 'all' && show.length) { const h = make('li', 'x-heads', `<p>${[4, 3, 2, 1].map(n => `<span>${bars(n)}${GRADE[n]}</span>`).join('')}</p>${Object.entries(wall.parts).filter(([k]) => k !== 'all').map(([k, { name }]) => `<button type="button" data-part="${k}"><svg viewBox="0 0 32 32" aria-hidden="true">${wall.icons[k]}</svg><b>${name}</b></button>`).join('')}`); h.style.setProperty('--bar', `${stays()}px`); $('grid').prepend(h); }
    const anew = order() !== old; if (up) back(); if (move === 'glide' && !wall) glide(was); else if (move && anew && !calm.matches) $('grid').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    // Now that each car stands in its place, its picture moves to the part, or the part lights up, one car after the other.
    if (wall) { $('grid').offsetWidth; show.forEach((c, i) => { c[way].el.style.setProperty('--n', Math.min(i, 24)); c[way].show(part); }); }
  }
  // What stands around the cars for each way to look at them.
  function dress() {
    const wall = WAYS[way], dark = way === 'x-ray' || way === 'safety'; $('grid').classList.toggle('sf', !way); $('tell').hidden = $('more').hidden = money.parentElement.hidden = !!way; if (way) { $('grid').dataset.way = way; $('grid').dataset.part = part; } else { delete $('grid').dataset.way; delete $('grid').dataset.part; } for (const b of $('ways')?.children || []) b.setAttribute('aria-pressed', b.dataset.way === (way || 'front'));
    sect.classList.toggle('night', dark); document.dispatchEvent(new Event('look')); $('types').hidden = sort.hidden = !!way; $('parts').hidden = kinds.hidden = $('say').hidden = !way; $('usual').hidden = !!way; $('usual').nextElementSibling.hidden = dark && !(way === 'safety' && part === 'all'); if ($('theirs')) $('theirs').hidden = way !== 'safety'; if (!way) $('rest').hidden = $('without').hidden = true;
    if (wall && $('parts').dataset.way !== way) { $('parts').dataset.way = way; $('parts').innerHTML = Object.entries(wall.parts).map(([p, { name }]) => `<button type="button" data-part="${p}">${name}</button>`).join(''); $('parts').scrollLeft = 0; }
    for (const b of $('parts').children) b.setAttribute('aria-pressed', b.dataset.part === part);
  }
  // Further down the page, a new part starts again from the first car.
  const back = () => { const top = $('say').getBoundingClientRect().top - stays() - over() - 14; if (top < 0) scrollBy({ top, behavior: 'instant' }); };
  const middle = (b, behavior = 'instant') => { if (!b) return; const row = b.parentElement, r = b.getBoundingClientRect(), o = row.getBoundingClientRect(); if (row.scrollWidth > row.clientWidth) row.scrollBy({ left: r.left + r.width / 2 - o.left - o.width / 2, behavior }); };

  // A heading with a line more or less pushes what stands below it. The button you just pressed stays under your finger, as long as that doesn't push the question it answers under the menu.
  const hold = (b, act) => {
    const at = e => e.getBoundingClientRect().top, edge = () => document.querySelector('.site-head').getBoundingClientRect().bottom, y = at(b), seen = at($('top')) >= edge() - 2; act();
    scrollBy({ top: at(b) - y, behavior: 'instant' }); const under = edge() + 18 - at($('top')); if (seen && under > 0) scrollBy({ top: -under, behavior: 'instant' });
  };

  // The last choice counts: a kind the brand doesn't build brings back every brand, and the other way round.
  const choice = (k, b) => { const none = !fit(k, b).length; if (none && k !== kind) b = ''; else if (none) k = tabs[0]; kind = k; brand = b; lent = false; };
  makes.addEventListener('change', () => { choice(kind, makes.value); write(); hold(makes, () => draw('glide', !!way)); });
  $('types').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b === kind) return; choice(b, brand); write(); draw('glide'); });
  $('kinds').addEventListener('change', () => { choice(tabs[$('kinds').value], brand); write(); hold($('kinds'), () => draw('glide', true)); }); $('sort').addEventListener('change', () => draw('glide')); money.addEventListener('change', () => { write(); hold(money, () => draw('glide')); });
  if ($('ways')) { $('ways').hidden = false; $('ways').addEventListener('click', e => { const b = e.target.closest('button'), to = b?.dataset.way === 'front' ? '' : b?.dataset.way; if (!b || to === way) return; if (lent) kind = tabs[0]; lent = false; way = to; part = start(way)[0]; if (kind === tabs[0] && start(way)[1] !== word(kind)) { kind = lend(); lent = true; } write(); hold(b, () => { dress(); draw('fade'); }); }); }
  const choose = (p, b) => { part = p; write(); hold(b, () => { dress(); draw('glide', true); }); middle([...$('parts').children].find(o => o.dataset.part === p), 'smooth'); };
  $('parts').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.part !== part) choose(b.dataset.part, b); });
  // On the board the name of a test leads to all cars in that test, and below the last car the other kinds are one tap away.
  $('grid').addEventListener('click', e => { const b = e.target.closest('.x-heads button'); if (b) choose(b.dataset.part, $('parts')); }); $('next')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; choice(named(b.dataset.kind), brand); write(); draw('fade', true); });
  const now = () => { for (const row of ['types', 'parts']) middle($(row).querySelector('[aria-pressed=true]')); };
  addEventListener('hashchange', () => { read(); dress(); draw('fade'); now(); }); read(); dress(); draw(); now();
}
