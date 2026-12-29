// compare/ and the pages about one pair: the two names in the title are choosers, and what each car costs to own counts with the visitor's own numbers (js/sums.js).
// On compare/ the page changes in place, and the address and this device keep the pair. On a page about one pair, the pair you pick opens: on its own page where it has one, on compare/ otherwise.
{
  // "Look inside both" (tools/works.mjs): the two cars as glass. One row of names lights the same part in both, and each car says what it has there, or what it has instead. root: the way to the front page.
  const inside = (box, root) => {
    const row = box.querySelector('.i-names'), sides = [...box.querySelectorAll('.i-side')], glass = [], has = (g, id) => g.names.some(b => b.dataset.i === id); way = Works.road(box.querySelector('.i-route'), id => light(id)); let ids = [], near = !('IntersectionObserver' in window), at = 'all', busy = false, list = [];
    // The names, each with the parts that answer to it. Two motors that take the place of a gearbox answer for the gearbox. A part that neither car has gets no name.
    const names = () => { const some = id => glass.some(g => has(g, id)), said = id => glass.flatMap(g => g.names).find(b => b.dataset.i === id)?.textContent, one = ['battery', 'tank', 'wheels', 'port', 'frame', 'hitch', 'steering', 'gap']; return [['all', 'Power', 'all'], some('engine') && ['engine', said('engine'), 'engine'], some('gearbox') ? ['gearbox', said('gearbox'), 'gearbox', 'motors'] : ['motors', said('motors') || said('motor'), 'motors', 'motor'], some('gearbox') && some('motor') && ['motors', said('motor'), 'motor', 'motors'], ...one.map(id => some(id) && [id, said(id), id])].filter(Boolean); };
    const light = id => { const [is, , ...parts] = way.ids.includes(id) ? [id, , id] : list.find(l => l[0] === id) || list[0]; at = is; busy = true; way.show(is); glass.forEach((g, i) => { const part = parts.find(p => p === is && way.ids.includes(p) || has(g, p)); g.all.pick(part || `no-${is}`); sides[i].querySelector(':scope>.acts a').href = Works.at(ids[i], root, part); }); busy = false;
      // A phone shows the sentences below both cars: once where they say the same, and with the car's name where not.
      const said = sides.map(s => s.querySelector('.i-one.on>p')); box.classList.toggle('i-same', said[0].firstChild.data === said[1].firstChild.data); said.forEach((p, i) => { p.dataset.who = sides[i].querySelector('.i-who span').textContent; }); for (const b of row.children) { b.setAttribute('aria-pressed', b.dataset.of === is); if (b.dataset.of === is) Works.middle(row, b); } };
    // Both cars come onto the screen with what they have there.
    const settle = () => Works.bring(row.getBoundingClientRect().top, Math.max(...sides.map(s => s.querySelector('.i-one.on h3').getBoundingClientRect().bottom)));
    async function fill(i) {
      const id = ids[i], el = sides[i], g = await Works.part(id, root), of = k => +g.see.style.getPropertyValue(`--${k}`); if (ids[i] !== id) return; el.dataset.car = id; el.querySelector('.i-room').replaceChildren(g.see); el.querySelector('.i-say').replaceChildren(...g.say.children, ...g.none); el.querySelector('.i-route')?.remove(); el.append(g.route);
      glass[i] = { id, names: g.names, size: of('size'), high: (of('y1') - of('y0')) / (of('x1') - of('x0')) * .5952, all: Works.open([el], part => { if (!busy) { way.halt(); light(list.find(l => l.includes(part, 2))[0]); settle(); } }) };
    }
    async function draw() {
      const want = ids.join(); try { await Promise.all(ids.map((id, i) => glass[i]?.id === id || fill(i))); } catch { if (want === ids.join()) { row.innerHTML = '<p>That didn’t load. Check your connection and <button type="button" class="btn">try again</button></p>'; row.querySelector('button').onclick = draw; } return; }
      if (want !== ids.join()) return; const pair = box.querySelector('.i-pair'), most = Math.max(...glass.map(g => g.size)); pair.style.setProperty('--most', most); pair.style.setProperty('--room', Math.max(...glass.map(g => g.high * g.size / most))); list = names(); row.replaceChildren(...list.map(([id, t]) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t }); b.dataset.of = id; return b; })); box.classList.add('on'); light(at);
    }
    row.addEventListener('click', e => { const id = e.target.dataset.of; if (id) { way.halt(); light(id === at ? 'all' : id); settle(); } });
    // "Watch it drive": one road for both, and both start together.
    box.querySelector('.i-tools .i-route').addEventListener('click', e => { const b = e.target.closest('button'), id = b?.dataset.go; if (!b || !list.length) return; if (id) { way.halt(); light(id === at ? 'all' : id); } else way.play(); settle(); });
    for (const [on, off] of [['pointerover', false], ['pointerout', true]]) row.addEventListener(on, e => { const parts = e.pointerType === 'mouse' && list.find(l => l[0] === e.target.dataset.of)?.slice(2); if (parts) glass.forEach(g => g.all.hint(off ? undefined : parts.find(p => has(g, p)))); });
    if (!near) { const o = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { o.disconnect(); near = true; draw(); } }, { rootMargin: '700px 0px' }); o.observe(box); }
    return (x, called) => { ids = x; if (called) sides.forEach((el, i) => { el.querySelector('.i-who span').textContent = called[i]; el.querySelector(':scope>.acts a').textContent = `How the ${called[i]} works`; }); if (near) draw(); };
  };

  // "Sit inside both" (tools/cabin.mjs): the two cabins as photographs. One row of names lights the same part in both, and each photograph moves until that part is in the middle. A part that only one of them shows gets no name. sits: the cars we have a cabin of, where any two can stand here.
  const cabins = (box, root, sits) => {
    const row = box.querySelector('.q-names'), sides = [...box.querySelectorAll('.q-side')], room = [], ORDER = ['all', 'screen', 'cluster', 'wheel', 'climate', 'gear', 'four', 'tray', 'seats', 'mirror']; let ids = [], near = !('IntersectionObserver' in window), at = 'all', busy = false;
    const edge = o => o.getBoundingClientRect(), move = () => room.forEach((r, i) => { const o = sides[i].querySelector('.q-room'); Works.glide(r.see, at, [0, 0, o.clientWidth, o.clientHeight]); }), settle = () => Works.bring(edge(row).top, Math.max(...sides.map(s => edge(s.querySelector('.q-one.on h3')).bottom)));
    const light = id => {
      at = [...row.children].some(b => b.dataset.of === id) ? id : 'all'; busy = true; room.forEach(r => r.all.pick(at)); busy = false; move(); const said = sides.map(s => s.querySelector('.q-one.on>p')); box.classList.toggle('q-same', said[0].firstChild.data + said[0].children[0].textContent === said[1].firstChild.data + said[1].children[0].textContent);
      for (const b of row.children) { b.setAttribute('aria-pressed', b.dataset.of === at); if (b.dataset.of === at && row.scrollWidth > row.clientWidth) Works.middle(row, b); }
    };
    async function fill(i) {
      const id = ids[i], el = sides[i], g = await Works.cabin(id, root); if (ids[i] !== id) return; el.dataset.car = id; el.querySelector('.q-room').replaceChildren(g.see); el.querySelector('.q-say').replaceChildren(...g.say.children); el.querySelector('.q-by')?.remove(); el.append(g.by);
      for (const o of el.querySelectorAll('.q-one')) for (const x of o.querySelectorAll('p:not(.acts),dl')) x.dataset.who = el.querySelector('.i-who span').textContent;
      room[i] = { id, has: g.has, see: g.see, names: g.names.map(b => [b.dataset.i, b.textContent]), all: Works.sit([el], part => { if (!busy) { light(part); settle(); } }) };
    }
    // Before a part is chosen: one table for both, with what sets them apart. The same line stands at the same height on both sides.
    function table() {
      const say = l => l.slice(1).join(), none = l => /^(On no version|Not confirmed)$/.test(l[1]), rows = room[0].has.map((r, n) => [r, room[1].has[n]]).filter(([a, b]) => b && say(a) !== say(b) && !(none(a) && none(b)) && ![a, b].every(r => /^Every version but/.test(r[1]))), best = [...rows].sort((a, b) => a.some(none) - b.some(none)).slice(0, 4), lines = rows.filter(r => best.includes(r));
      sides.forEach((s, i) => { const one = s.querySelector('.q-one[data-i=all]'); one.querySelector('dl')?.remove(); if (!lines.length) return; const dl = document.createElement('dl'); dl.className = 'q-even'; dl.dataset.who = s.querySelector('.i-who span').textContent;
        for (const r of lines) { const div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); [dt.textContent, dd.textContent] = r[i]; for (const m of r[i].slice(2)) dd.append(Object.assign(document.createElement('small'), { textContent: m })); div.append(dt, dd); dl.append(div); } one.querySelector('p').after(dl); });
    }
    async function draw() {
      const want = ids.join(); try { await Promise.all(ids.map((id, i) => room[i]?.id === id || fill(i))); } catch { if (want === ids.join()) { row.innerHTML = '<p>That didn’t load. Check your connection and <button type="button" class="btn">try again</button></p>'; row.querySelector('button').onclick = draw; } return; }
      if (want !== ids.join()) return; const [a, b] = room.map(r => new Map(r.names)); table(); row.replaceChildren(...ORDER.filter(k => a.has(k) && b.has(k)).map(k => { const n = Object.assign(document.createElement('button'), { type: 'button', textContent: a.get(k) }); n.dataset.of = k; return n; })); light(at);
    }
    row.addEventListener('click', e => { const id = e.target.dataset.of; if (id) { light(id === at ? 'all' : id); settle(); } }); new ResizeObserver(() => { if (room.length === 2) move(); }).observe(box.querySelector('.q-pair'));
    for (const [on, off] of [['pointerover', false], ['pointerout', true]]) row.addEventListener(on, e => { if (e.pointerType === 'mouse' && e.target.dataset.of) room.forEach(r => r.all.hint(off ? undefined : e.target.dataset.of)); });
    if (!near) { const o = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { o.disconnect(); near = true; draw(); } }, { rootMargin: '700px 0px' }); o.observe(box); }
    return (x, called) => { ids = x; box.hidden = !!sits && !x.every(id => sits.includes(id.replace(/-hybrid$/, ''))); if (called) sides.forEach((el, i) => { el.querySelector('.i-who span').textContent = called[i]; }); if (near && !box.hidden) draw(); };
  };

  // Both cut open on one stage (js/size.js). The page comes with one pair on it. Any other pair is written there from cars/sizes.json, and until it has come the part stands empty instead of showing the pair before.
  const stage = (box, root, first) => {
    let ids = first, there = first.join(), file = null, near = !('IntersectionObserver' in window);
    async function draw() { const want = ids; if (want.join() === there) return; try { const [f] = await Promise.all([file ??= fetch(`${root}cars/sizes.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { file = null; throw e; }), self.script(box.dataset.js)]); if (ids !== want) return; Size.pair(box, want, f, root); there = want.join(); box.classList.remove('wait', 'lost'); } catch { if (ids === want) { box.classList.replace('wait', 'lost'); box.querySelector('h2').innerHTML = 'That didn’t load.<span class="sub">Check your connection and <button type="button" class="btn">try again</button></span>'; box.querySelector('h2 button').onclick = () => { box.classList.replace('lost', 'wait'); draw(); }; } } }
    if (!near) { const o = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { o.disconnect(); near = true; draw(); } }, { rootMargin: '1400px 0px' }); o.observe(box); }
    return x => { ids = x; box.classList.remove('lost'); box.classList.toggle('wait', x.join() !== there); if (near) draw(); };
  };

  const { cars, pairs, lead, two, costs, pics, sits, names = cars.map(c => [c.id, Duel.full(c)]) } = JSON.parse(document.getElementById('data').textContent), KEY = 'goodmile.two', $ = i => document.getElementById(i), root = cars ? '../' : '../../', own = x => pairs.find(p => x.every(id => p.includes(id)));
  const title = Duel.names([...document.querySelectorAll('h1 .swap')], names.sort((a, b) => a[1].localeCompare(b[1])), cars ? x => show(x, true) : x => { const p = own(x); location.href = p ? `${root}compare/${p.join('-vs-')}/` : `${root}compare/#${x.join('--')}`; });
  let now = two; title(two); const glass = $('inside') && inside($('inside'), root), seats = $('cabins') && cabins($('cabins'), root, sits), crash = document.querySelector('.a-duo') && Crash.duo($('safety'), root), sized = cars && $('size') && stage($('size'), root, two); glass?.(two); seats?.(two); crash?.(two);

  const BY = Object.fromEntries((cars || []).map(c => [c.id, c])), table = cars && Duel.table({ cars, pairs, lead, root, more: 1, say: Duel.said(root, Shortlist.button) }), put = () => { Duel.put(table(...now)); Shortlist.paint(); };
  const still = (c, sizes, alt = '') => { const src = `${root}pictures/cars/`, pic = Duel.of(c); return `<img src="${src}${pic}.webp"${c.big ? ` srcset="${src}${pic}.webp 1100w, ${src}big/${pic}.webp 2200w" sizes="${sizes}"` : ''} width="1100" height="630" alt="${alt}">`; };
  // Only the car that changed gets a new picture; the other one stays as it is.
  function show(x, chosen) {
    if (x.join() === now.join()) return; const box = $('pair'), was = Object.fromEntries(now.map((id, i) => [id, box.children[i]])); const called = x.map(id => Facts.whole(Facts.short({ make: BY[id].b, model: BY[id].n }))); title(x); now = x; put(); sums.draw(); watch?.setAttribute('aria-label', `${called.join(' or ')} in one minute`); glass?.(x, called); seats?.(x, called); crash?.(x, called); sized?.(x);
    box.replaceChildren(...x.map(id => { if (was[id]) return was[id]; const c = BY[id], a = document.createElement('a'); a.href = root + Duel.page(c); a.setAttribute('aria-label', Duel.full(c)); a.innerHTML = still(c, '(max-width:760px) 64vw, 66vw', Duel.full(c)); if (chosen) a.firstChild.className = 'in'; return a; }));
    x.forEach((id, i) => $('top').style.setProperty(i ? '--sky2' : '--sky', BY[id].sky || '#dde0e1')); box.classList.toggle('tall', x.some(id => BY[id].t === 'Truck')); document.dispatchEvent(new Event('look'));
    if (chosen) { try { localStorage.setItem(KEY, x.join('--')); } catch {} history.replaceState(null, '', '#' + x.join('--')); }
  }
  const sums = Sums.open({ cars: () => now.map(id => costs[id]), pics: ({ id }) => { const [roof, foot, top] = pics[id]; return { img: still(BY[id], '(max-width:760px) 290px, 600px'), tall: [roof, foot], ends: BY[id].e, top: root + (top || `pictures/top/${id}.webp`) }; } });

  // "RAV4 or CR-V in one minute" (js/both.js): what sets the pair apart, in full-screen pictures. Each card leads to the part of this page that says more. On compare/ the pair stands in the address of the story too.
  const watch = document.querySelector('[data-minute="two"]'), WAYS = { power: ['#inside', 'See how they work'], far: ['#cost', 'Change the numbers'], inside: ['#cabins', 'Look around both cabins'], size: ['#size', 'See their numbers'], safe: ['#safety', 'See every test'], cost: ['#cost', 'Change the numbers'] }; let all = null, film;
  const data = () => all ??= fetch(`${root}compare/two.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { all = null; throw e; }), years = () => now.map(id => { const c = costs[id], k = c && Facts.perMile(c, Facts.forCar(Facts.mine(), c)); return k ? Math.round(k.all) : null; });
  const play = watch && (() => { const at = () => '#' + now.join('--'); return Film(watch, { files: ['size', 'both'], ahead: () => data().catch(() => {}), root, open: async (...x) => { const d = await data(); return Both.open(d, now, { root, years: years(), ways: Object.fromEntries(Object.entries(WAYS).filter(([, [to]]) => document.querySelector(`${to}:not([hidden])`))) }, ...x); }, ...(cars && { here: () => `${at()}/minute`, away: at, to: id => { history.pushState(null, '', `${at()}/${id.slice(1)}`); landOn(document.querySelector(id)); } }) }); });
  if (cars) {
    // The line about five years to own counts with the visitor's numbers too.
    const five = () => { const a = sums.numbers; let moved = false; for (const c of cars) { const k = Facts.perMile(costs[c.id], Facts.forCar(a, costs[c.id])), o = k ? Math.round(k.all) : null; if (o !== c.o) { c.o = o; moved = true; } } if (moved) put(); };
    five(); document.addEventListener('numbers', five);
    // The pair in the address comes first, then the one picked last on this device. `#a--b/cost` names a part of the page, or of the page the two have of their own. `honda-cr-v.us-sport-fwd` is a car in one trim: its hybrid where that is what the trim is.
    const car = t => BY[t] ? t : cars.find(c => c.i && `${c.i}.${c.u}` === t)?.id || t.split('.')[0], pair = t => { const l = String(t || '').split('--').map(car); return l.length === 2 && l[0] !== l[1] && l.every(id => BY[id]) ? l : null; };
    // Back and forward within this page keep the pair, so they never lead to its own page.
    const asked = e => { const [t, part] = location.hash.slice(1).split('/'), x = pair(t), same = x && x.join() === now.join(), p = x && part && !(e && same) && own(x); if (p) location.replace(`${root}compare/${p.join('-vs-')}/#${part}`); else if (x) { show(x); if (part === 'minute') { if (!same) film?.(); } else if (part) landOn($(part) || $('numbers')); } return x; };
    let kept = null; try { kept = pair(localStorage.getItem(KEY)); } catch {} if (!asked() && kept) show(kept); addEventListener('hashchange', asked);
  }
  film = play?.();
}
