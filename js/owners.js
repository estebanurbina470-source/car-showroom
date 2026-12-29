// What owners complain about (tools/owners.mjs): a number above the see-through car, its line, the part it lights and what owners say about it are always chosen together.
// `.o-two` is the car's own page, `.o-half` one of the two cars on a page about a pair: there the text always stands under the lines, on a phone too.
for (const box of document.querySelectorAll('.o-two,.o-half')) {
  const list = box.querySelector('.o-list'); if (!list) continue; // too few reports to see a pattern: only the car
  const rows = [...list.children], car = box.querySelector('.o-car'), base = car.querySelector('img'), all = [...box.querySelectorAll('.o-see [data-i]')], slim = box.matches('.o-half') ? { matches: false, addEventListener() {} } : matchMedia('(max-width:899px)'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, tall = +car.dataset.tall / 100, lit = []; let on = 0, mine = false;
  // Every lit part is the same picture once more, cut to where that part stands in it and moved onto the car.
  const light = () => rows.forEach((li, i) => {
    const [x, y, w, h, X, Y] = li.dataset.lit.split(' ').map(n => n / base.naturalWidth), p = n => `${(n * 100).toFixed(3)}%`, img = base.cloneNode(); img.removeAttribute('loading'); img.removeAttribute('data-near'); img.alt = ''; img.className = 'o-lit'; img.dataset.i = i;
    img.style.clipPath = `inset(${p(Y / tall)} ${p(1 - X - w)} ${p(1 - (Y + h) / tall)} ${p(X)})`; img.style.transform = `translate(${p(x - X)},${p((y - Y) / tall)})`; img.style.zIndex = 9 - Math.min(8, Math.round(w * h * 40)); if (i === on) img.classList.add('on'); base.after(img); lit.push(img); all.push(img);
  });
  if (base.complete && base.naturalWidth) light(); else base.addEventListener('load', light, { once: true });

  const paint = () => { for (const el of all) el.classList.toggle('on', +el.dataset.i === on); rows.forEach((li, i) => { li.classList.toggle('on', i === on); li.querySelector('button').setAttribute('aria-expanded', slim.matches || i === on); }); };
  const pick = i => { on = i; paint(); }, hint = i => { for (const el of all) el.classList.toggle('hint', +el.dataset.i === i); };
  // On a phone and a tablet the reports stand side by side: a number brings its report, and a swipe lights the next part.
  const bring = i => { mine = false; list.scrollTo({ left: rows[i].offsetLeft - rows[0].offsetLeft, behavior: calm ? 'instant' : 'smooth' }); };
  for (const t of ['pointerdown', 'wheel', 'touchstart', 'keydown']) list.addEventListener(t, () => { mine = true; }, { passive: true });
  list.addEventListener('scroll', () => { if (!mine || !slim.matches) return; const at = list.scrollLeft, end = at > list.scrollWidth - list.clientWidth - 2, i = end ? rows.length - 1 : rows.map((li, i) => [Math.abs(li.offsetLeft - rows[0].offsetLeft - at), i]).sort((a, b) => a[0] - b[0])[0][1]; if (i !== on) pick(i); }, { passive: true });

  box.classList.add('live'); paint(); slim.addEventListener('change', paint);
  box.addEventListener('click', e => { const b = e.target.closest('.o-list button,.o-see [data-i]'); if (!b) return; const i = b.dataset.i ? +b.dataset.i : rows.indexOf(b.closest('li')); pick(i); if (slim.matches) bring(i); });
  box.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('.o-list button,.o-see [data-i]'); hint(!b ? -1 : b.dataset.i ? +b.dataset.i : rows.indexOf(b.closest('li'))); }); box.addEventListener('pointerleave', () => hint(-1));
  box.addEventListener('focusin', e => { const b = e.target.closest('.o-list button'); hint(b?.matches(':focus-visible') ? rows.indexOf(b.closest('li')) : -1); }); box.addEventListener('focusout', () => hint(-1));
}
