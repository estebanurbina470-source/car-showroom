// The list of every car. It filters by type and power source and sorts by one figure; the cars are already on the page, so it works without this too.
// The same cars also stand on a wall, from the driver's seat ("Inside") or as glass ("X-ray"). There one part is chosen for all of them at once (tools/wall.mjs): every cabin moves to its screen, every engine lights up.
{
  const $ = i => document.getElementById(i), items = [...$('grid').children].map(el => ({ el, id: el.querySelector('a').getAttribute('href').replace(/\/(index\.html)?$/, ''), t: el.dataset.t, f: el.dataset.f, n: el.dataset.n, v: JSON.parse(el.dataset.v), all: el.dataset.all, rough: 'rough' in el.dataset, fact: el.querySelector('.know'), usual: el.querySelector('.know').innerHTML })), tabs = [...$('types').querySelectorAll('button')], calm = matchMedia('(prefers-reduced-motion:reduce)');
  const SAY = { sold: (v, c) => `${c.rough ? 'About ' : ''}${v.toLocaleString('en-US')} sold<span> in 2025</span>${c.all ? `, ${c.all}` : ''}`, leg: v => `${v} in of back seat legroom`, cargo: v => `${v} cu ft of trunk space`, hp: v => `${v} hp`, tow: v => `Tows up to ${v.toLocaleString('en-US')} lb`, clear: v => `${v} in off the ground`, own: v => `About $${(-v).toLocaleString('en-US')} to own for five years` };

  // The wall: for each way the cars with their pictures and short facts, and for each part its name, heading, sentence and groups. All of it comes from tools/wall.mjs.
  const DATA = JSON.parse($('wall').textContent), WAYS = { inside: DATA.seat, 'x-ray': DATA.glass }, mine = c => WAYS[way]?.cars[c.id]?.few[part];

  // Each kind has its own link, such as cars/#suvs, and so has each part of the wall: cars/#inside/screen, cars/#x-ray/engine/suvs.
  const word = b => b.textContent.toLowerCase().replace(/\W+/g, '-'); let kind = tabs[0], way = '', part = 'all';
  const read = () => { const l = location.hash.slice(1).split('/'); way = WAYS[l[0]] && $('ways') ? l.shift() : ''; part = way && WAYS[way].parts[l[0]] ? l.shift() : 'all'; kind = tabs.find((b, i) => i && l.includes(word(b))) || tabs[0]; };
  const write = () => { const l = [way, way && part !== 'all' && part, kind !== tabs[0] && word(kind)].filter(Boolean).join('/'); history.replaceState(null, '', l ? '#' + l : location.pathname); };

  // The pictures of the wall come when a car is about to be seen. In a copy that may only hold so many files, all of them travel in one.
  const packs = {}, picture = (at, id) => !/\.json$/.test(at) ? Promise.resolve(`${at}${id}.webp`) : (packs[at] ||= fetch(at).then(r => r.json()).then(all => { for (const k in all) { const [head, b] = all[k].split(','), a = atob(b), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); all[k] = URL.createObjectURL(new Blob([u], { type: head.slice(5, head.indexOf(';')) })); } return all; })).then(all => all[id]);
  const near = 'IntersectionObserver' in window && new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { near.unobserve(e.target); e.target.wake(); } }, { rootMargin: '500px 0px' });
  const MOST = Math.max(...Object.values(DATA.glass?.cars || {}).map(c => c.size));
  // One car on the wall: a link to the same part on its own page.
  function tile(c, w) {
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
  const HEAD = [$('top').textContent, $('under').textContent], sect = $('grid').closest('section'), sort = $('sort').closest('label'), kinds = $('kinds').closest('label');
  function draw(move, up) {
    const was = move === 'glide' && spots(), by = $('sort').value, { t, f = '' } = kind.dataset, fits = items.filter(c => (!t || c.t === t) && c.f.includes(f)); for (const h of $('grid').querySelectorAll('.x-set')) h.remove();
    let show = fits; const wall = WAYS[way], set = wall?.parts[part], order = () => [...$('grid').children].filter(e => !e.hidden).map(e => e.dataset.n).join(), old = order();
    if (!wall) {
      const known = c => by === 'name' || c.v[by] != null; show.sort((a, b) => by === 'name' ? a.n.localeCompare(b.n) : known(b) - known(a) || b.v[by] - a.v[by] || b.v.price - a.v.price);
      for (const c of items) c.fact.innerHTML = SAY[by] ? c.v[by] == null ? 'Figure not published' : SAY[by](c.v[by], c) : c.usual;
      $('top').textContent = HEAD[0]; $('under').textContent = HEAD[1]; $('found').textContent = `${show.length} ${show.length === 1 ? 'car' : 'cars'}. Sorted by: ${$('sort').selectedOptions[0].text.toLowerCase()}.`;
    } else {
      for (const c of fits) c[way] ??= tile(c, way) || false;
      // First the cars whose picture shows the part, then the others with what we know about them, then the ones we know nothing about.
      const sets = Object.keys(set.sets || {}), known = fits.filter(mine).sort((a, b) => sets.indexOf(mine(a).group) - sets.indexOf(mine(b).group) || mine(a).by - mine(b).by || b.v.sold - a.v.sold), rest = known.filter(c => !mine(c).at), gone = fits.filter(c => !mine(c)); show = known.filter(c => mine(c).at);
      $('top').textContent = set.head; $('under').textContent = known.length ? set.sums[kind === tabs[0] ? '' : word(kind)] : 'None of these.'; $('say').textContent = known.length ? set.say : '';
      $('rest').hidden = !rest.length; $('rest').innerHTML = `<h2>The others <span>${wall.others}</span></h2><ul>${rest.map(() => '<li><a><b></b> <span></span></a></li>').join('')}</ul>`; [...$('rest').querySelectorAll('a')].forEach((a, i) => { a.href = rest[i].el.querySelector('a').getAttribute('href'); a.firstChild.textContent = rest[i].n; a.lastChild.textContent = mine(rest[i]).text; });
      $('without').textContent = `${gone.length ? `${(part === 'all' ? '' : wall.none[part]) || wall.gone}: ${gone.map(c => c.n).join(', ')}. ` : ''}${wall.note || ''}`; $('without').hidden = !$('without').textContent;
    }
    for (const c of items) c.el.hidden = !show.includes(c); $('grid').append(...show.map(c => c.el)); $('grid').dataset.by = by; tabs.forEach(b => b.setAttribute('aria-pressed', b === kind)); $('kinds').value = tabs.indexOf(kind);
    if (set?.sets) for (const [g, title] of Object.entries(set.sets)) { const l = show.filter(c => mine(c).group === g); if (l.length) { const h = document.createElement('li'); h.className = l[0] === show[0] ? 'x-set x-one' : 'x-set'; h.innerHTML = '<h2></h2><span></span>'; h.firstChild.textContent = title; h.lastChild.textContent = l.length; l[0].el.before(h); } }
    const anew = order() !== old; if (up) back(); if (move === 'glide' && !wall) glide(was); else if (move && anew && !calm.matches) $('grid').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    // Now that each car stands in its place, its picture moves to the part, or the part lights up, one car after the other.
    if (wall) { $('grid').offsetWidth; show.forEach((c, i) => { c[way].el.style.setProperty('--n', Math.min(i, 24)); c[way].show(part); }); }
  }
  // What stands around the cars for each way to look at them.
  function dress() {
    const wall = WAYS[way]; if (way) $('grid').dataset.way = way; else delete $('grid').dataset.way; for (const b of $('ways')?.children || []) b.setAttribute('aria-pressed', b.dataset.way === (way || 'front'));
    sect.classList.toggle('night', way === 'x-ray'); document.dispatchEvent(new Event('look')); $('types').hidden = sort.hidden = !!way; $('parts').hidden = kinds.hidden = $('say').hidden = !way; $('usual').hidden = !!way; $('usual').nextElementSibling.hidden = way === 'x-ray'; if (!way) $('rest').hidden = $('without').hidden = true;
    if (wall && $('parts').dataset.way !== way) { $('parts').dataset.way = way; $('parts').innerHTML = Object.entries(wall.parts).map(([p, { name }]) => `<button type="button" data-part="${p}">${name}</button>`).join(''); $('parts').scrollLeft = 0; }
    for (const b of $('parts').children) b.setAttribute('aria-pressed', b.dataset.part === part);
  }
  // Further down the page, a new part starts again from the first car.
  const back = () => { const top = $('say').getBoundingClientRect().top - document.querySelector('.e-bar').offsetHeight - 14; if (top < 0) scrollBy({ top, behavior: 'instant' }); };
  const middle = (b, behavior = 'instant') => { if (!b) return; const row = b.parentElement, r = b.getBoundingClientRect(), o = row.getBoundingClientRect(); if (row.scrollWidth > row.clientWidth) row.scrollBy({ left: r.left + r.width / 2 - o.left - o.width / 2, behavior }); };

  // A heading with a line more or less pushes what stands below it. The button you just pressed stays under your finger.
  const hold = (b, act) => { const y = b.getBoundingClientRect().top; act(); scrollBy({ top: b.getBoundingClientRect().top - y, behavior: 'instant' }); };

  $('types').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b === kind) return; kind = b; write(); draw('glide'); });
  $('kinds').addEventListener('change', () => { kind = tabs[$('kinds').value]; write(); hold($('kinds'), () => draw('glide', true)); }); $('sort').addEventListener('change', () => draw('glide'));
  if ($('ways')) { $('ways').hidden = false; $('ways').addEventListener('click', e => { const b = e.target.closest('button'), to = b?.dataset.way === 'front' ? '' : b?.dataset.way; if (!b || to === way) return; way = to; part = 'all'; write(); hold(b, () => { dress(); draw('fade'); }); }); }
  $('parts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.part === part) return; part = b.dataset.part; write(); hold(b, () => { dress(); draw('glide', true); }); middle(b, 'smooth'); });
  const now = () => middle($('parts').querySelector('[aria-pressed=true]'));
  addEventListener('hashchange', () => { read(); dress(); now(); draw('fade'); }); read(); dress(); now(); draw();
}
