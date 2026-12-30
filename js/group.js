// The page of a body type with many cars (tools/group-page.mjs): one slider keeps the list within a budget, by the price or by the monthly cost, and a small list puts it in order. The cars are already on the page, so it works without this too.
// The cheapest car always fits. A card then says how many of its trims do, and how far up the budget reaches. The address keeps the budget: cars/suvs/#under-35000, cars/suvs/#under-900-a-month.
globalThis.Group = () => {
  const $ = i => document.getElementById(i), data = $('list'); if (!data) return;
  const { by: SPAN, l } = JSON.parse(data.textContent), grid = $('cars'), items = [...grid.children].map((el, i) => ({ el, i, p: l[i][0], m: l[i][1], trims: l[i][2], why: el.querySelector('.why'), usual: el.querySelector('.why').innerHTML })), slide = $('to'), tabs = [...$('by').children], calm = matchMedia('(prefers-reduced-motion:reduce)');
  const usd = n => '$' + n.toLocaleString('en-US'), most = { p: null, m: null }; let by = 'p', order = 's'; // most: the budget of each kind, null where there is none

  // Cars that stay glide to their new place, so that one can follow them. Only the ones in view, before or after.
  const spots = () => new Map(items.filter(c => !c.el.hidden).map(c => [c, c.el.getBoundingClientRect()])), seen = r => r.bottom > -200 && r.top < innerHeight + 200;
  function glide(was) {
    if (calm.matches) return;
    for (const [c, r] of spots()) { const o = was.get(c), x = o && o.left - r.left, y = o && Math.max(-innerHeight, Math.min(innerHeight, o.top - r.top)); if (o && (seen(r) || seen(o)) && (x || y)) c.el.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.23,1,.32,1)' }); else if (!o && seen(r)) c.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }); }
  }
  // How much of a car the budget buys: all of its trims, or up to which one. A trim or a car with no known monthly cost is never said to fit one.
  const reach = (c, top) => { const k = by === 'p' ? 0 : 1, all = c.trims.filter(t => t[k] != null), f = all.filter(t => t[k] <= top), n = all.length, last = f.at(-1); return !f.length ? '' : f.length < 2 && n > 1 ? `Only the ${last[2].replace(/[&<>]/g, '')} fits` : f.length === n ? `All ${n} trims fit` : `${f.length} of ${n} trims fit<span>, up to the ${last[2].replace(/[&<>]/g, '')}</span>`; };
  let shown = '';
  function draw(move) {
    const top = most[by], fits = items.filter(c => top == null || c[by] != null && c[by] <= top), list = [...fits].sort((a, b) => order === 's' ? a.i - b.i : (a[order] ?? 1e9) - (b[order] ?? 1e9) || a.i - b.i), now = list.map(c => c.i).join(), was = move && now !== shown && spots();
    for (const c of items) { c.el.hidden = !fits.includes(c); c.why.innerHTML = top != null && fits.includes(c) && reach(c, top) || c.usual; }
    if (now !== shown) { shown = now; grid.append(...list.map(c => c.el)); } if (was) glide(was);
    const [lo, hi] = SPAN[by], at = top ?? hi; slide.style.setProperty('--p', `${(at - lo) / (hi - lo) * 100}%`); $('most').textContent = top == null ? by === 'p' ? 'Any price' : 'Any monthly cost' : `Up to ${usd(top)}${by === 'm' ? ' a month' : ''}`; $('fits').textContent = top == null ? '' : `${fits.length} of ${items.length} cars`; slide.setAttribute('aria-valuetext', $('most').textContent); if ($('open')) $('open').hidden = top == null || by === 'p';
  }
  // The slider covers what the cars on this page start at. At its end every one of them fits.
  const range = () => { const [min, max, step] = SPAN[by]; Object.assign(slide, { min, max, step, value: most[by] ?? max }); for (const b of tabs) b.setAttribute('aria-pressed', b.dataset.by === by); };
  const own = document.documentElement.dataset.at || '', write = () => { const top = most[by], h = [own, top != null && `under-${top}${by === 'm' ? '-a-month' : ''}`].filter(Boolean).join('/'); history.replaceState(history.state, '', h ? `#${h}` : location.pathname); };
  const read = () => { const m = location.hash.match(/(?:#|\/)under-(\d+)(-a-month)?$/); if (!m) return; by = m[2] ? 'm' : 'p'; const [min, max, step] = SPAN[by], n = Math.max(min, Math.round(+m[1] / step) * step); most[by] = n < max ? n : null; };

  slide.addEventListener('input', () => { most[by] = +slide.value < SPAN[by][1] ? +slide.value : null; draw(true); }); slide.addEventListener('change', write);
  $('by').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.by === by) return; by = b.dataset.by; range(); draw(true); write(); });
  $('sort').addEventListener('change', () => { order = $('sort').value; draw(true); });
  $('sort').value = 's'; read(); range(); draw(); $('bar').hidden = false;
};
Group();
