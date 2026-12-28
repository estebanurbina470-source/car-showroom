// compare/ and the pages about one pair: the two names in the title are choosers, and what each car costs to own counts with the visitor's own numbers (js/sums.js).
// On compare/ the page changes in place, and the address and this device keep the pair. On a page about one pair, the pair you pick opens: on its own page where it has one, on compare/ otherwise.
{
  const { cars, pairs, lead, two, costs, pics, names = cars.map(c => [c.id, Duel.full(c)]) } = JSON.parse(document.getElementById('data').textContent), KEY = 'goodmile.two', $ = i => document.getElementById(i), root = cars ? '../' : '../../', own = x => pairs.find(p => x.every(id => p.includes(id)));
  const title = Duel.names([...document.querySelectorAll('h1 .swap')], names.sort((a, b) => a[1].localeCompare(b[1])), cars ? x => show(x, true) : x => { const p = own(x); location.href = p ? `${root}compare/${p.join('-vs-')}/` : `${root}compare/#${x.join('--')}`; });
  let now = two; title(two);

  const BY = Object.fromEntries((cars || []).map(c => [c.id, c])), table = cars && Duel.table({ cars, pairs, lead, root, more: 1, say: Duel.said(root, Shortlist.button) }), put = () => { Duel.put(table(...now)); Shortlist.paint(); };
  const still = (c, sizes, alt = '') => { const src = `${root}pictures/cars/`, pic = Duel.of(c); return `<img src="${src}${pic}.webp"${c.big ? ` srcset="${src}${pic}.webp 1100w, ${src}big/${pic}.webp 2200w" sizes="${sizes}"` : ''} width="1100" height="630" alt="${alt}">`; };
  // Only the car that changed gets a new picture; the other one stays as it is.
  function show(x, chosen) {
    if (x.join() === now.join()) return; const box = $('pair'), was = Object.fromEntries(now.map((id, i) => [id, box.children[i]])); title(x); now = x; put(); sums.draw();
    box.replaceChildren(...x.map(id => { if (was[id]) return was[id]; const c = BY[id], a = document.createElement('a'); a.href = root + Duel.page(c); a.setAttribute('aria-label', Duel.full(c)); a.innerHTML = still(c, '(max-width:760px) 64vw, 66vw', Duel.full(c)); if (chosen) a.firstChild.className = 'in'; return a; }));
    x.forEach((id, i) => $('top').style.setProperty(i ? '--sky2' : '--sky', BY[id].sky || '#dde0e1')); box.classList.toggle('tall', x.some(id => BY[id].t === 'Truck')); document.dispatchEvent(new Event('look'));
    if (chosen) { try { localStorage.setItem(KEY, x.join('--')); } catch {} history.replaceState(null, '', '#' + x.join('--')); }
  }
  const sums = Sums.open({ cars: () => now.map(id => costs[id]), pics: ({ id }) => { const [roof, foot, top] = pics[id]; return { img: still(BY[id], '(max-width:760px) 290px, 600px'), tall: [roof, foot], ends: BY[id].e, top: root + (top || `pictures/top/${id}.webp`) }; } });
  if (cars) {
    // The line about five years to own counts with the visitor's numbers too.
    const five = () => { const a = sums.numbers; let moved = false; for (const c of cars) { const k = Facts.perMile(costs[c.id], Facts.forCar(a, costs[c.id])), o = k ? Math.round(k.all) : null; if (o !== c.o) { c.o = o; moved = true; } } if (moved) put(); };
    five(); document.addEventListener('numbers', five);
    // The pair in the address comes first, then the one picked last on this device. `#a--b/cost` names a part of the page, or of the page the two have of their own. `honda-cr-v.us-sport-fwd` is a car in one trim: its hybrid where that is what the trim is.
    const car = t => BY[t] ? t : cars.find(c => c.i && `${c.i}.${c.u}` === t)?.id || t.split('.')[0], pair = t => { const l = String(t || '').split('--').map(car); return l.length === 2 && l[0] !== l[1] && l.every(id => BY[id]) ? l : null; };
    const asked = () => { const [t, part] = location.hash.slice(1).split('/'), x = pair(t), p = x && part && own(x); if (p) location.replace(`${root}compare/${p.join('-vs-')}/#${part}`); else if (x) { show(x); if (part) ($(part) || $('numbers')).scrollIntoView({ behavior: 'instant' }); } return x; };
    let kept = null; try { kept = pair(localStorage.getItem(KEY)); } catch {} if (!asked() && kept) show(kept); addEventListener('hashchange', asked);
  }
}
