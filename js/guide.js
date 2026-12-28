// A page of best cars for one kind of buyer. The dial and the rules change the ranking: the three in front trade places, and the others drive to what they cost now.
{
  const $ = i => document.getElementById(i), { id, root, cars, pairs } = JSON.parse($('data').textContent), g = Best.guide(id), BY = Object.fromEntries(cars.map(c => [c.id, c])), { name, short } = Facts, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, EASE = 'cubic-bezier(.23,1,.32,1)', FEW = 6;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), x = { dial: g.dial.at, off: [...(g.off || [])], road: false }, dial = $('dial'); let open = false;
  const img = (c, sizes) => { const at = `${root}pictures/cars/`; return `<img src="${at}${c.id}.webp"${c.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" sizes="${sizes}"` : ''} width="1100" height="630" alt="${esc(name(c))}">`; }, small = c => img(c, '(max-width:760px) 200px, 260px');

  // The three in front: each keeps its element while it changes place, a new one comes in from the back and one that drops out leaves.
  function front(r) {
    const box = $('pods'), top = r.picks.slice(0, 3).map(p => p.c), was = [...box.children].filter(e => !e.dataset.gone);
    for (const e of was) if (!top.some(c => c.id === e.dataset.id)) { e.dataset.r = e.dataset.r === '1' ? 0 : 4; e.dataset.gone = 1; setTimeout(() => e.remove(), 700); }
    top.forEach((c, i) => {
      let e = was.find(e => e.dataset.id === c.id);
      if (!e) { e = Object.assign(document.createElement('a'), { className: 'pod', href: `${root}cars/${c.id}/`, tabIndex: -1, innerHTML: img(c, '(max-width:760px) 130vw, 76vw') }); e.setAttribute('aria-hidden', 'true'); e.style = Best.ends(c); e.dataset.id = c.id; e.dataset.r = 4; box.append(e); e.getBoundingClientRect(); }
      e.dataset.r = i + 1;
    });
    $('three').innerHTML = Best.three(r, root);
  }
  // A list on the scale of cost. Cars that were there before drive from their old place to the new one, up or down and forward or back.
  function lane(list, html) {
    const spot = e => { const c = e.querySelector('.road'); return c && [e.getBoundingClientRect().top, ...[...c.children].map(k => k.getBoundingClientRect().left)]; }, was = new Map([...list.children].map(e => [e.dataset.id, spot(e)]));
    list.innerHTML = html; Shortlist.paint(list); if (calm) return;
    for (const e of list.children) {
      const a = was.get(e.dataset.id), b = spot(e); if (!b) continue; if (!a) { e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); continue; }
      const o = { duration: 460, easing: EASE }; if (a[0] !== b[0]) e.animate([{ transform: `translateY(${a[0] - b[0]}px)` }, { transform: 'none' }], o);
      [...e.querySelector('.road').children].forEach((k, i) => { const d = a[i + 1] - b[i + 1]; if (Math.abs(d) > .5) k.animate([{ translate: `${d}px 0` }, { translate: '0 0' }], o); });
    }
  }
  function draw() {
    const r = Best.run(g, cars, x), n = open || r.picks.length <= FEW + 1 ? r.picks.length : FEW, spans = Best.spans(r, cars), s = r.picks.length + r.near.length ? Best.scale(r, n) : null, o = { root, pic: small, save: c => Shortlist.button(c.id, name(c)) };
    front(r); $('axis').innerHTML = s ? Best.axis(s) : ''; lane($('rank'), r.picks.slice(0, n).map((p, i) => Best.row(i, r, s, o)).join('') || '<li class="none">No car here has all of that. Move the dial, or switch a rule off.</li>'); lane($('missed'), s ? Best.missed(r, s, o) : '');
    const [a, b] = r.picks.map(p => p.c), p = b && pairs.find(p => p.includes(a.id) && p.includes(b.id)); $('both').hidden = !b; if (b) { $('both').href = root + (p ? `compare/${p.join('-vs-')}/` : `showroom.html#${a.id}--${b.id}`); $('both').textContent = `${short(a)} or ${short(b)}, side by side`; }
    $('rest').hidden = n === r.picks.length; $('rest').textContent = `Show the other ${r.picks.length - n}`; $('near').hidden = !r.near.length; $('count').textContent = Best.count(r);
    $('dialOut').textContent = g.dial.show(x.dial); dial.setAttribute('aria-valuetext', g.dial.tell(x.dial)); $('same').textContent = ''; [$('same').innerHTML, $('from').innerHTML] = Best.same(r, spans); $('firsts').style.setProperty('--of', spans.length); $('firsts').innerHTML = Best.firsts(r, spans, small); $('falls').innerHTML = Best.falls(r, cars, root); marks(spans);
    for (const q of g.rules) { const b = document.querySelector(`#rules [data-rule="${q.id}"]`); if (b) b.setAttribute('aria-pressed', !x.off.includes(q.id)); } document.querySelectorAll('[data-road]').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.road === x.road));
  }
  // A short line on the dial wherever first place changes hands.
  function marks(spans) {
    const d = g.dial, at = spans.slice(1).map(s => (s.from - d.step / 2 - d.min) / (d.max - d.min));
    dial.style.setProperty('--marks', at.length ? at.map(p => `linear-gradient(var(--ink),var(--ink)) calc(14px + (100% - 28px)*${p.toFixed(4)}) 50%/2px 14px no-repeat`).join(',') : 'none');
  }
  let next = 0; dial.addEventListener('input', () => { x.dial = +dial.value; next ||= requestAnimationFrame(() => { next = 0; draw(); }); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rule],[data-road],[data-at],#rest'); if (!b) return;
    if (b.id === 'rest') { open = true; const n = $('rank').children.length; draw(); $('rank').children[n]?.querySelector('h3 a').focus({ preventScroll: true }); return; }
    if (b.dataset.at) { dial.value = x.dial = +b.dataset.at; draw(); $('firsts').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); return; }
    if (b.dataset.road) x.road = !!+b.dataset.road; else { const k = b.dataset.rule; x.off = x.off.includes(k) ? x.off.filter(o => o !== k) : [...x.off, k]; } draw();
  });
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
