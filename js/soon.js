// The hall of coming cars: in the order they arrive, under covers where nobody may show a photo, with what we know about the one in the middle. The country changes the order, the dates and the prices, here and in the list below.
(() => {
  const $ = id => document.getElementById(id), D = JSON.parse($('data').textContent), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, rail = $('rail'), slides = [...rail.children], esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), whole = s => esc(s).replace(/\b([A-Z]{1,2})-(?=[A-Z0-9])/g, '$1-\u2060');
  let land = 'us', on = -1;
  const along = () => { const [a, b] = rail.children; return b ? rail.scrollLeft / (b.offsetLeft - a.offsetLeft) : 0; }, wall = Wall($('wall'), gap => $('wall').clientWidth / 2 - along() * gap);
  const cars = () => D.land[land], now = () => D.cars[cars()[on]], slide = i => slides[cars()[i]];
  const covered = $('credit').innerHTML;
  // How long a name is, on one line and as two lines of about the same length. Its size follows from that (css/soon.css).
  const split = n => { const w = n.split(' '); return Math.min(n.length, ...w.slice(1).map((_, i) => Math.max(w.slice(0, i + 1).join(' ').length, w.slice(i + 1).join(' ').length))); };
  const shown = c => c.p ? `<span>${c.p[0]}.</span> <span>${c.p[1]}</span>` : covered, say = c => {
    const [, , big, more, price, unit, note] = c[land];
    return `<div><p class="pos">${whole(c.k)}</p><h2 style="--n:${c.n.length};--m:${split(c.n)}">${whole(c.n)}</h2><p class="from">${c.f.map(f => `<span>${whole(f)}</span>`).join(' ')}</p><p class="acts">${c.c ? `<a class="btn" href="${D.root}cars/${c.c[0]}/">${whole(c.c[1])}</a>` : ''}<a class="btn" href="#about-${c.i}" data-more="${c.i}">Details and sources</a></p></div><dl class="key"><div><dt>When</dt><dd style="--l:${big.length}">${esc(big)}</dd>${more ? `<dd class="s${more.length > 34 || /^We found no/.test(more) ? ' long' : ''}">${whole(more)}</dd>` : ''}</div><div><dt>Starts at</dt><dd style="--l:${price.length}">${esc(price)}</dd>${unit ? `<dd class="s">${esc(unit)}${note ? `<span class="long">. ${whole(note)}</span>` : ''}</dd>` : ''}</div></dl>`;
  };
  // The room for the words is what the car with the most to say needs, so the name stays in its place from car to car and no word stands on one.
  function room() {
    const box = $('info').cloneNode(false), line = $('credit').cloneNode(false), most = (e, f) => { $('info').after(e); e.removeAttribute('id'); e.removeAttribute('aria-live'); e.classList.add('try'); const h = Math.max(...D.cars.map(c => { e.innerHTML = f(c); return e.offsetHeight; })); e.remove(); return Math.ceil(h); }, top = $('times').parentNode, st = $('stage').style;
    line.style.visibility = 'hidden'; st.setProperty('--need', `${most(box, say)}px`); st.setProperty('--foot', `${most(line, shown) + (innerWidth > 760 ? 17 : 18)}px`); st.setProperty('--head', `${top.offsetTop + top.offsetHeight}px`);
  }
  function info() {
    const c = now(), g = c[land][0]; $('credit').innerHTML = shown(c); $('info').innerHTML = say(c);
    for (const b of $('times').children) b.setAttribute('aria-pressed', b.dataset.g === g); const t = $('times').querySelector('[aria-pressed=true]'); if (t) { const r = $('times'); r.scrollTo({ left: t.offsetLeft - r.offsetLeft - (r.clientWidth - t.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); }
  }
  function look(i) { if (i === on || !slide(i)) return; slide(on)?.classList.remove('on'); on = i; slide(i).classList.add('on'); $('pcar').hidden = !i; $('ncar').hidden = i === slides.length - 1; info(); }
  function go(i, still) { const e = slide(Math.max(0, Math.min(slides.length - 1, i))); if (e) rail.scrollTo({ left: e.offsetLeft - (rail.clientWidth - e.offsetWidth) / 2, behavior: still || calm ? 'instant' : 'smooth' }); }
  // The cars line up again for the other country, and the one in the middle stays there.
  function choose(l, first) {
    const c = on >= 0 ? cars()[on] : -1; land = l; cars().forEach(i => rail.append(slides[i])); for (const b of $('land').children) b.setAttribute('aria-pressed', b.dataset.l === l); $('all').dataset.land = l;
    const seen = new Map(D.cars.map(c => [c[l][0], c[l][1]])); $('times').innerHTML = [...seen].sort().map(([g, t]) => `<button type="button" data-g="${g}" aria-pressed="false">${t}</button>`).join('');
    for (const w of document.querySelectorAll('.n-when')) { const box = w.lastElementChild; cars().forEach(i => { const r = $('about-' + D.cars[i].i); if (r.dataset[l] === w.dataset.g) box.append(r); }); w.hidden = !box.children.length; }
    if (first) return; const i = cars().indexOf(c); slide(on)?.classList.remove('on'); slides[c]?.classList.remove('on'); on = -1; room(); look(i); go(i, true); wall.rest(); sort();
  }
  rail.addEventListener('scroll', () => { wall.rest(); look(Math.round(along())); }, { passive: true }); rail.addEventListener('click', e => { const s = e.target.closest('.slide'); if (s) go(cars().indexOf(+s.dataset.k)); });
  $('pcar').onclick = () => go(on - 1); $('ncar').onclick = () => go(on + 1); $('times').addEventListener('click', e => { const g = e.target.closest('[data-g]')?.dataset.g; if (g) go(cars().findIndex(i => D.cars[i][land][0] === g)); });
  $('land').addEventListener('click', e => { const l = e.target.closest('[data-l]')?.dataset.l; if (l && l !== land) { choose(l); history.replaceState(null, '', l === 'ca' ? '#canada' : location.pathname); } });
  $('stage').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.target.closest('.tabs')) return; e.preventDefault(); go(on + d); });

  // The list: one kind of car at a time. "Details and sources" opens the car there. (On a computer a car in the list has no box of its own, only its card has one.)
  let type = ''; const rows = [...document.querySelectorAll('.n-row')];
  function sort() { let n = 0; for (const r of rows) { const hit = !type || r.dataset.k.split(' ').includes(type); r.hidden = !hit; n += hit; } for (const w of document.querySelectorAll('.n-when')) w.hidden = !w.querySelector('.n-row:not([hidden])'); $('found').textContent = `${n} ${n === 1 ? 'car' : 'cars'}`; }
  $('types').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; type = b.dataset.t; for (const x of $('types').children) x.setAttribute('aria-pressed', x === b); sort(); });
  const open = id => { const r = $('about-' + id); if (!r) return; if (r.hidden) { type = ''; for (const x of $('types').children) x.setAttribute('aria-pressed', !x.dataset.t); sort(); } r.open = true; const head = r.querySelector('summary'); head.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); head.focus({ preventScroll: true }); };
  document.addEventListener('click', e => { const a = e.target.closest('[data-more]'); if (a) { e.preventDefault(); open(a.dataset.more); } });
  // An unveiling that has passed is news no more.
  const d = new Date, today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; for (const li of document.querySelectorAll('#next li')) if (li.dataset.d < today) li.remove(); if ($('next') && !$('next').querySelector('li')) $('next').remove();

  // A link can name the country or one car: #canada, #honda-cr-v-2028
  const at = location.hash.slice(1); choose(at === 'canada' ? 'ca' : 'us', true); const i = cars().findIndex(k => D.cars[k].i === at); room(); wall.hang(); go(Math.max(0, i), true); look(Math.max(0, i)); document.fonts?.ready.then(() => { room(); go(on, true); });
  addEventListener('hashchange', () => { const i = cars().findIndex(k => D.cars[k].i === location.hash.slice(1)); if (i >= 0) { go(i); $('stage').scrollIntoView(); } });
  let w = innerWidth; addEventListener('resize', () => { room(); if (innerWidth !== w) { w = innerWidth; go(on, true); } wall.hang(); });
})();
