// compare/ and the pages about one pair: the two names in the title are choosers.
// On compare/ the page changes in place, and the address and this device keep the pair. On a page about one pair, the pair you pick opens: on its own page where it has one, on compare/ otherwise.
{
  const { cars, pairs, lead, two, names = cars.map(c => [c.id, Duel.full(c)]) } = JSON.parse(document.getElementById('data').textContent), KEY = 'goodmile.two', $ = i => document.getElementById(i), root = cars ? '../' : '../../';
  const title = Duel.names([...document.querySelectorAll('h1 .swap')], names.sort((a, b) => a[1].localeCompare(b[1])), cars ? x => show(x, true) : x => { const p = pairs.find(p => x.every(id => p.includes(id))); location.href = p ? `${root}compare/${p.join('-vs-')}/` : `${root}compare/#${x.join('--')}`; });
  let now = two; title(two);

  const BY = Object.fromEntries((cars || []).map(c => [c.id, c])), table = cars && Duel.table({ cars, pairs, lead, root, more: 1, say: Duel.said(root, Shortlist.button) });
  // Only the car that changed gets a new picture; the other one stays as it is.
  function show(x, chosen) {
    if (x.join() === now.join()) return; const box = $('pair'), t = table(...x), was = Object.fromEntries(now.map((id, i) => [id, box.children[i]])); title(x); Duel.put(t);
    box.replaceChildren(...x.map(id => { if (was[id]) return was[id]; const c = BY[id], a = document.createElement('a'), src = `${root}pictures/cars/`, pic = Duel.of(c); a.href = root + Duel.page(c); a.setAttribute('aria-label', Duel.full(c)); a.innerHTML = `<img src="${src}${pic}.webp"${c.big ? ` srcset="${src}${pic}.webp 1100w, ${src}big/${pic}.webp 2200w" sizes="(max-width:760px) 64vw, 66vw"` : ''} width="1100" height="630" alt="${Duel.full(c)}">`; if (chosen) a.firstChild.className = 'in'; return a; }));
    box.classList.toggle('tall', x.some(id => BY[id].t === 'Truck')); Shortlist.paint(); now = x; document.dispatchEvent(new Event('look'));
    if (chosen) { try { localStorage.setItem(KEY, x.join('--')); } catch {} history.replaceState(null, '', '#' + x.join('--')); }
  }
  if (cars) {
    // The pair in the address comes first, then the one picked last on this device.
    const pair = t => { const l = String(t || '').split('--'); return l.length === 2 && l[0] !== l[1] && l.every(id => BY[id]) ? l : null; }, asked = () => pair(location.hash.slice(1)); let kept = null; try { kept = pair(localStorage.getItem(KEY)); } catch {}
    show(asked() || kept || two); addEventListener('hashchange', () => { const x = asked(); if (x) show(x); });
  }
}
