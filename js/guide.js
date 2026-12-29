// A page of best cars for one kind of buyer. The dial and the rules change the ranking: another car takes first place, and all of them drive to what they cost now.
{
  const $ = i => document.getElementById(i), { id, root, cars, pairs } = JSON.parse($('data').textContent), g = Best.guide(id), BY = Object.fromEntries(cars.map(c => [c.id, c])), { name, whole } = Facts, { FEW } = Best, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, EASE = 'cubic-bezier(.23,1,.32,1)';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), x = { dial: g.dial.at, off: [...(g.off || [])], road: false }, dial = $('dial');
  const img = (c, sizes) => { const at = `${root}pictures/cars/`; return `<img src="${at}${c.id}.webp"${c.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" ${fitted(sizes)}` : ''} width="1100" height="630" alt="${esc(name(c))}">`; }, small = c => img(c, '(max-width:899px) 70vw, 28vw');

  // The car in front. When another one takes its place, it drives off and the new one comes in behind it.
  function front(r) {
    const box = $('pods'), c = r.picks[0]?.c, was = [...box.children].find(e => !e.dataset.gone);
    if (was?.dataset.id !== c?.id) {
      if (was) { was.dataset.r = 0; was.dataset.gone = 1; setTimeout(() => was.remove(), 700); }
      if (c) { const e = Object.assign(document.createElement('a'), { className: 'pod', tabIndex: -1, innerHTML: img(c, '(max-width:899px) 128vw, 62vw') }); e.setAttribute('aria-hidden', 'true'); e.style = Best.ends(c); e.dataset.id = c.id; e.dataset.r = 4; box.append(e); sharpen(e); e.getBoundingClientRect(); e.dataset.r = 1; }
    }
    $('front').style.setProperty('--sky', c?.sky || '#dde0e1'); if (c) box.lastChild.href = Best.page(c, root); $('one').innerHTML = whole(Best.first(r, root, pairs));
  }
  // Lists on one scale of cost. Cars that were there before drive from their old place to the new one, up or down and forward or back.
  function lanes(...all) {
    const spot = e => { const c = !e.closest('details:not([open])') && e.querySelector('.road'); return c ? [e.getBoundingClientRect().top, ...[...c.children].map(k => k.getBoundingClientRect().left)] : null; }, was = new Map(all.flatMap(([list]) => [...list.children].map(e => [e.dataset.id, spot(e)])));
    for (const [list, html] of all) { list.innerHTML = whole(html); Shortlist.paint(list); } if (calm) return;
    for (const e of all.flatMap(([list]) => [...list.children])) {
      const a = was.get(e.dataset.id), b = spot(e); if (!b) continue; if (!a) { e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); continue; }
      const o = { duration: 460, easing: EASE }; if (a[0] !== b[0]) e.animate([{ transform: `translateY(${a[0] - b[0]}px)` }, { transform: 'none' }], o);
      [...e.querySelector('.road').children].forEach((k, i) => { const d = a[i + 1] - b[i + 1]; if (Math.abs(d) > .5) k.animate([{ translate: `${d}px 0` }, { translate: '0 0' }], o); });
    }
  }
  function draw() {
    const r = Best.run(g, cars, x), { picks, near } = r, n = picks.length, spans = Best.spans(r, cars), s = n + near.length ? Best.scale(r, $('rest').open ? n : Best.SPAN, $('near').open || !n) : null, o = { root, pic: small, save: c => Shortlist.button(c.id, Facts.line(c)) }, rows = (from, to) => picks.slice(from, to).map((p, i) => Best.row(from + i, r, s, o)).join('');
    front(r); $('axis').innerHTML = s ? Best.axis(s) : ''; lanes([$('rank'), rows(0, FEW)], [$('others'), rows(FEW, n)], [$('missed'), s ? Best.missed(r, s, o) : '']);
    $('rest').hidden = n <= FEW; $('restH').textContent = Best.rest(n - FEW); $('near').hidden = !near.length; $('nearH').textContent = Best.missing(near.length); $('count').textContent = Best.count(r);
    $('dialOut').textContent = g.dial.show(x.dial); dial.setAttribute('aria-valuetext', g.dial.tell(x.dial)); $('same').textContent = ''; [$('same').innerHTML, $('from').innerHTML] = Best.same(r, spans); $('firsts').style.setProperty('--of', spans.length); $('firsts').innerHTML = Best.firsts(r, spans, small); $('falls').innerHTML = Best.falls(r, root); marks(spans);
    for (const q of g.rules) { const b = document.querySelector(`#rules [data-rule="${q.id}"]`); if (b) b.setAttribute('aria-pressed', !x.off.includes(q.id)); } document.querySelectorAll('[data-road]').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.road === x.road));
  }
  // A short line on the dial wherever first place changes hands.
  function marks(spans) {
    const d = g.dial, at = spans.slice(1).map(s => (s.from - d.step / 2 - d.min) / (d.max - d.min));
    dial.style.setProperty('--marks', at.length ? at.map(p => `linear-gradient(var(--ink),var(--ink)) calc(14px + (100% - 28px)*${p.toFixed(4)}) 50%/2px 14px no-repeat`).join(',') : 'none');
  }
  let next = 0; dial.addEventListener('input', () => { x.dial = +dial.value; next ||= requestAnimationFrame(() => { next = 0; draw(); }); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rule],[data-road],[data-at]'); if (!b) return;
    if (b.dataset.at) { dial.value = x.dial = +b.dataset.at; draw(); $('firsts').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); return; }
    if (b.dataset.road) x.road = !!+b.dataset.road; else { const k = b.dataset.rule; x.off = x.off.includes(k) ? x.off.filter(o => o !== k) : [...x.off, k]; } draw();
  });
  for (const d of [$('rest'), $('near')]) d.addEventListener('toggle', draw);
  marks(Best.spans(Best.run(g, cars, x), cars));

  // The first time the ranking comes into view, the cars drive in and stop at what they cost.
  if (!calm && 'IntersectionObserver' in window && $('rank').getBoundingClientRect().top > innerHeight) {
    const cars = [...$('rank').querySelectorAll('.road')]; for (const c of cars) c.style.opacity = 0;
    const seen = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); e.target.style.opacity = ''; [...e.target.children].forEach((k, i) => k.animate(i ? [{ opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }] : [{ translate: '34% 0', opacity: 0 }, { opacity: 1, offset: .3 }, { translate: '0 0', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' })); } }, { rootMargin: '0px 0px -6% 0px' });
    for (const c of cars) seen.observe(c);
  }
  // The address can name a figure, such as #at-7000. A browser that comes back to this page puts the dial where it was left.
  const at = /^#at-(\d{1,6})$/.exec(location.hash); if (at) dial.value = at[1];
  if (+dial.value !== g.dial.at) { x.dial = +dial.value; draw(); }
}
