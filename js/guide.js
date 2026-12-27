// A page of best cars for one kind of buyer. The dial and the rules change the ranking, and the three cars in line trade places.
{
  const $ = i => document.getElementById(i), { id, root, cars, pairs } = JSON.parse($('data').textContent), g = Best.guide(id), BY = Object.fromEntries(cars.map(c => [c.id, c])), { usd, name, short } = Facts, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, EASE = 'cubic-bezier(.23,1,.32,1)', FEW = 6;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), x = { dial: g.dial.at, off: [...(g.off || [])], road: false }; let open = false;
  const img = (c, sizes) => { const at = `${root}pictures/cars/`; return `<img src="${at}${c.id}.webp"${c.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" sizes="${sizes}"` : ''} width="1100" height="630" alt="${esc(name(c))}">`; };

  // The cars in line: each keeps its element while it changes place, a new one comes in from the back and one that drops out leaves.
  function line(r) {
    const box = $('pods'), top = r.picks.slice(0, 3).map(p => p.c), was = [...box.children].filter(e => !e.dataset.gone);
    for (const e of was) if (!top.some(c => c.id === e.dataset.id)) { e.dataset.r = e.dataset.r === '1' ? 0 : 4; e.dataset.gone = 1; setTimeout(() => e.remove(), 600); }
    top.forEach((c, i) => {
      let e = was.find(e => e.dataset.id === c.id);
      if (!e) { e = Object.assign(document.createElement('a'), { className: 'pod', href: `${root}cars/${c.id}/`, innerHTML: img(c, '(max-width:760px) 152vw, 78vw') }); e.dataset.id = c.id; e.dataset.r = 4; box.append(e); e.getBoundingClientRect(); }
      e.dataset.r = i + 1;
    });
    $('trio').innerHTML = top.map((c, i) => `<li><b>${esc(name(c))}</b><span>${usd(r.picks[i].v)}${i ? '' : ` ${g.rank.unit}`}</span></li>`).join('');
  }
  function rank(r) {
    const list = $('rank'), was = new Map([...list.children].map(e => [e.dataset.id, e.getBoundingClientRect().top])), n = open || r.picks.length <= FEW + 1 ? r.picks.length : FEW;
    list.innerHTML = r.picks.slice(0, n).map((p, i) => Best.row(i, r, { root, pic: c => img(c, '263px'), save: c => Shortlist.button(c.id, name(c)) })).join('') || '<li class="none">No car here has all of that. Move the dial, or switch a rule off.</li>'; Shortlist.paint(list);
    if (!calm) for (const e of list.children) { const a = was.get(e.dataset.id), d = a == null ? 0 : a - e.getBoundingClientRect().top; if (d) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 420, easing: EASE }); else if (a == null) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); }
    const [a, b] = r.picks.map(p => p.c), p = b && pairs.find(p => p.includes(a.id) && p.includes(b.id)); $('both').hidden = !b; if (b) { $('both').href = root + (p ? `compare/${p.join('-vs-')}/` : `showroom.html#${a.id}--${b.id}`); $('both').textContent = `${short(a)} or ${short(b)}, side by side`; }
    $('rest').hidden = n === r.picks.length; $('rest').textContent = `Show the other ${r.picks.length - n}`;
  }
  function draw() {
    const r = Best.run(g, cars, x), t = Best.turn(r, cars), n = r.picks.length; line(r); rank(r);
    $('dialOut').textContent = g.dial.show(x.dial); $('dial').setAttribute('aria-valuetext', g.dial.tell(x.dial));
    $('turn').textContent = t ? `${t[2] > 0 ? 'From' : 'Down to'} ${g.dial.tell(t[0])}, first place goes to the ${name(t[1])}.` : ''; $('count').textContent = `${n} of ${r.total} cars ${n === 1 ? 'has' : 'have'} all of this.`;
    for (const q of g.rules) { const b = $('rules').querySelector(`[data-rule="${q.id}"]`); b.querySelector('b').textContent = Best.say(q, x); if (!q.fixed) b.setAttribute('aria-pressed', !x.off.includes(q.id)); }
    $('near').hidden = !r.near.length; $('missed').innerHTML = Best.missed(r, root); $('funnel').innerHTML = Best.funnel(r); document.querySelectorAll('[data-road]').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.road === x.road));
  }
  $('dial').addEventListener('input', e => { x.dial = +e.target.value; draw(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rule],[data-road],#rest'); if (!b || b.tagName !== 'BUTTON') return;
    if (b.id === 'rest') { open = true; const n = $('rank').children.length; draw(); $('rank').children[n]?.querySelector('h3 a').focus(); return; }
    if (b.dataset.road) x.road = !!+b.dataset.road; else { const k = b.dataset.rule; x.off = x.off.includes(k) ? x.off.filter(o => o !== k) : [...x.off, k]; } draw();
  });
  // The address can name a figure, such as #at-7000. A browser that comes back to this page puts the dial where it was left.
  const at = /^#at-(\d{1,6})$/.exec(location.hash); if (at) $('dial').value = at[1];
  if (+$('dial').value !== g.dial.at) { x.dial = +$('dial').value; draw(); }
}
