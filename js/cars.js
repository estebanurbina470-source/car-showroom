// The list of every car: filters by type and power source, and sorts by one figure. The cars are already on the page, so it works without this too.
{
  const $ = i => document.getElementById(i), items = [...$('grid').children].map(el => ({ el, t: el.dataset.t, f: el.dataset.f, n: el.dataset.n, v: JSON.parse(el.dataset.v), fact: el.querySelector('.fact'), usual: el.querySelector('.fact').innerHTML }));
  const SAY = { leg: v => `${v} in of rear legroom`, cargo: v => `${v} cu ft of trunk space`, hp: v => `${v} hp`, tow: v => `Tows ${v.toLocaleString('en-US')} lb`, clear: v => `${v} in off the ground`, own: v => `$${(-v).toLocaleString('en-US')} to own for 5 years` };
  let type = '', fuel = '';
  function draw() {
    const by = $('sort').value, show = items.filter(c => (!type || c.t === type) && c.f.includes(fuel)), known = c => by === 'name' || c.v[by] != null; show.sort((a, b) => by === 'name' ? a.n.localeCompare(b.n) : known(b) - known(a) || b.v[by] - a.v[by] || b.v.price - a.v.price);
    for (const c of items) { c.el.hidden = !show.includes(c); c.fact.innerHTML = SAY[by] ? c.v[by] == null ? 'Figure not listed' : SAY[by](c.v[by]) : c.usual; } $('grid').append(...show.map(c => c.el));
    $('found').textContent = show.length === items.length ? '' : `${show.length} ${show.length === 1 ? 'car' : 'cars'}`; document.querySelectorAll('#types button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t != null ? b.dataset.t === type && (type !== '' || !fuel) : b.dataset.f === fuel));
  }
  $('types').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t != null) { type = b.dataset.t; if (!type) fuel = ''; } else fuel = fuel === b.dataset.f ? '' : b.dataset.f; draw(); });
  $('sort').addEventListener('change', draw); draw();
}
