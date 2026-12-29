// The reading pages: marks the part you are reading in the bar, switches the trim we would get between countries, and names the marks on the scales.
{
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = matchMedia('(max-width:760px)'), bar = document.querySelector('.jump'), links = bar ? [...bar.querySelectorAll('a[href^="#"]')] : [], parts = [...document.querySelectorAll('section[id]')];
  // The last part whose top has passed the upper third of the window is the one being read. A part that the bar leaves out marks nothing, or the one it belongs to (data-in). A phone's list has every part, so there each marks its own.
  let now = null; const mark = () => { const p = parts.filter(p => p.getBoundingClientRect().top < innerHeight * .34).pop(); if (p === now) return; now = p; const at = id => links.findIndex(a => a.hash === '#' + id), i = !p ? -1 : small.matches && at(p.id) >= 0 ? at(p.id) : at(p.dataset.in || p.id); links.forEach((a, k) => k === i && k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); const a = links[i]; if (a && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: a.offsetLeft - bar.clientWidth / 2 + a.offsetWidth / 2, behavior: calm ? 'instant' : 'smooth' }); };
  if (bar) { addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark); mark(); }
  // Where the car stands beside the first parts (css/sheet.css), the bar is out of sight until you read the first of them, and then takes the place of the site's menu.
  const first = document.querySelector('.beside>.sec'); if (bar && first) { const come = () => { const on = first.getBoundingClientRect().top < innerHeight * .5; if (on !== bar.classList.contains('in')) { bar.classList.toggle('in', on); document.dispatchEvent(new Event('look')); } }; addEventListener('scroll', come, { passive: true }); addEventListener('resize', come); come(); }
  // The car beside the words turns around: you see it from behind while what's good about it passes by, and from the front again for the trim to get. The second photograph loads once you begin to read.
  const stand = document.querySelector('.beside>.c-pic'), tail = stand?.querySelector('.c-back img'), good = document.getElementById('good'); if (tail && good) {
    const next = document.getElementById('trims'), met = e => e && e.getBoundingClientRect().top < innerHeight * .62, turn = () => { if (!tail.src && scrollY > 40 && stand.offsetWidth) tail.src = tail.dataset.src; stand.classList.toggle('turned', tail.naturalWidth > 0 && met(good) && !met(next)); };
    tail.addEventListener('load', turn); addEventListener('scroll', turn, { passive: true }); addEventListener('resize', turn); turn();
  }
  // A tap on the car does what the button under it says: walk around it.
  const walk = document.querySelector('.c-buy .btn.main[href*="showroom.html"]'); if (walk) for (const p of document.querySelectorAll('.c-pic')) { p.classList.add('c-walk'); p.addEventListener('click', e => { if (e.target.closest('img')) walk.click(); }); }

  // A link to a closed part opens it.
  const unfold = () => { const d = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (d && d.matches('details')) d.open = true; };
  addEventListener('hashchange', unfold); unfold(); document.addEventListener('click', e => { if (e.target.closest(`a[href="${location.hash}"]`)) unfold(); });

  // "The CR-V in one minute" (tools/story.mjs): js/story.js loads when someone wants to watch it. It has an address of its own, so Back closes it, and Back from a part of the page that it led to opens it again where you left it.
  const watch = document.querySelector('[data-minute]'); if (watch) {
    const HERE = '#minute', on = (tag, o) => new Promise((yes, no) => document.head.append(Object.assign(document.createElement(tag), o, { onload: yes, onerror: no }))); let coming = null, film = null, own = false;
    const get = () => coming ??= Promise.all([on('link', { rel: 'stylesheet', href: '../../css/story.css' }), on('script', { src: '../../js/story.js' })]).catch(e => { coming = null; throw e; });
    const left = to => { film = null; if (to) location.hash = to; else if (own) history.back(); else history.replaceState(null, '', location.pathname + location.search); own = false; watch.focus({ preventScroll: true }); };
    const play = async () => { await get(); if (!film && location.hash === HERE) film = Story.open(history.state?.at || 0, left, at => history.replaceState({ at }, '')); };
    for (const e of ['pointerenter', 'focus']) watch.addEventListener(e, () => { get().catch(() => {}); });
    watch.addEventListener('click', () => { if (location.hash !== HERE) { history.pushState({ at: 0 }, '', HERE); own = true; } play(); });
    addEventListener('popstate', () => { if (location.hash === HERE) play(); else if (film) { own = false; film.shut(null, true); film = null; } }); if (location.hash === HERE) play();
  }

  document.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (!b) return; for (const o of b.parentNode.children) o.setAttribute('aria-pressed', o === b); for (const p of b.closest('section').querySelectorAll('[data-land]')) p.hidden = p.dataset.land !== b.dataset.to; });

  // The nearest mark under the pointer says which car it is.
  for (const s of document.querySelectorAll('.strip')) {
    let tip = null, on = null; const marks = [...s.querySelectorAll('i')], off = () => { on?.classList.remove('on'); tip?.classList.remove('on'); on = null; };
    const at = e => {
      const r = s.getBoundingClientRect(), x = e.clientX - r.left, m = marks.map(i => [i, Math.abs(i.offsetLeft - x)]).sort((a, b) => a[1] - b[1])[0]; if (!m || m[1] > 40) return off(); if (m[0] === on) return; off(); on = m[0]; on.classList.add('on');
      tip ??= s.appendChild(document.createElement('span')); tip.textContent = `${on.dataset.n}, ${on.dataset.v}`; tip.style.left = Math.min(r.width + 9 - tip.offsetWidth, Math.max(-9, on.offsetLeft - tip.offsetWidth / 2)) + 'px'; tip.classList.add('on');
    };
    s.addEventListener('pointermove', at); s.addEventListener('pointerdown', at); s.addEventListener('pointerleave', off);
  }

  // What each safety feature watches (tools/watch.mjs): the one you point at, tab to or tap lights up its area on the see-through car.
  for (const box of document.querySelectorAll('.w-two')) {
    const keys = [...box.querySelectorAll('.w-list [data-i]')], says = [...box.querySelectorAll('.w-say>div')], areas = box.querySelectorAll('.w-car [data-w]'), hit = e => e.target.closest('.w-list [data-i]'); let on = 0, soon = 0;
    const pick = b => { clearTimeout(soon); const i = +b.dataset.i; if (i === on) return; on = i; for (const k of keys) k.setAttribute('aria-pressed', k === b); says.forEach((s, k) => s.classList.toggle('on', k === i)); for (const a of areas) a.classList.toggle('on', a.dataset.w === b.dataset.w); };
    box.addEventListener('click', e => { const b = hit(e); if (b) pick(b); });
    box.addEventListener('focusin', e => { const b = hit(e); if (b?.matches(':focus-visible')) pick(b); });
    box.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; clearTimeout(soon); const b = hit(e); if (b) soon = setTimeout(pick, 90, b); });
  }
}
