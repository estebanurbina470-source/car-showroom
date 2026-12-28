// The list of every car: filters by type and power source, and sorts by one figure. The cars are already on the page, so it works without this too.
{
  const $ = i => document.getElementById(i), items = [...$('grid').children].map(el => ({ el, t: el.dataset.t, f: el.dataset.f, n: el.dataset.n, v: JSON.parse(el.dataset.v), all: el.dataset.all, rough: 'rough' in el.dataset, fact: el.querySelector('.know'), usual: el.querySelector('.know').innerHTML })), tabs = [...$('types').querySelectorAll('button')], calm = matchMedia('(prefers-reduced-motion:reduce)');
  const SAY = { sold: (v, c) => `${c.rough ? 'About ' : ''}${v.toLocaleString('en-US')} sold in 2025${c.all ? `, ${c.all}` : ''}`, leg: v => `${v} in of back seat legroom`, cargo: v => `${v} cu ft of trunk space`, hp: v => `${v} hp`, tow: v => `Tows up to ${v.toLocaleString('en-US')} lb`, clear: v => `${v} in off the ground`, own: v => `About $${(-v).toLocaleString('en-US')} to own for five years` };
  // Each kind has its own link, such as cars/#suvs.
  let kind = tabs[0]; const word = b => '#' + b.textContent.toLowerCase().replace(/\W+/g, '-'), linked = () => tabs.find((b, i) => i && word(b) === location.hash) || tabs[0];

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
  function draw(move) {
    const was = move && spots(), by = $('sort').value, { t, f = '' } = kind.dataset, show = items.filter(c => (!t || c.t === t) && c.f.includes(f)), known = c => by === 'name' || c.v[by] != null;
    show.sort((a, b) => by === 'name' ? a.n.localeCompare(b.n) : known(b) - known(a) || b.v[by] - a.v[by] || b.v.price - a.v.price);
    for (const c of items) { c.el.hidden = !show.includes(c); c.fact.innerHTML = SAY[by] ? c.v[by] == null ? 'Figure not published' : SAY[by](c.v[by], c) : c.usual; }
    $('grid').append(...show.map(c => c.el)); $('grid').dataset.by = by; tabs.forEach(b => b.setAttribute('aria-pressed', b === kind));
    $('found').textContent = `${show.length} ${show.length === 1 ? 'car' : 'cars'}. Sorted by: ${$('sort').selectedOptions[0].text.toLowerCase()}.`; if (move) glide(was);
  }
  $('types').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b === kind) return; kind = b; history.replaceState(null, '', b === tabs[0] ? location.pathname : word(b)); draw(true); });
  $('sort').addEventListener('change', () => draw(true)); addEventListener('hashchange', () => { kind = linked(); draw(true); }); kind = linked(); draw();
}
