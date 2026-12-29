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
  // A car we have photographs of from all around turns under the finger (js/turn.js), and beside the words it turns by itself: you see its back while what's good about it passes by. Its pictures, 5 to 6 MB, come once the page itself is there. On a phone only the first fifth of them comes by itself, enough for a small turn, and the rest when the car is touched. On a slow connection, or where someone saves data, all of them wait for the touch.
  let hush = () => {}; const facts = document.querySelector('[data-turn]'); if (facts) {
    const d = JSON.parse(facts.dataset.turn), next = document.getElementById('trims'), met = e => e && e.getBoundingClientRect().top < innerHeight * .62; const phone = matchMedia('(max-width:760px),(max-height:520px) and (pointer:coarse)').matches; let mine = false, wish = d.front;
    const cars = [...document.querySelectorAll('.c-real>.c-turn')].map(box => {
      let asked = null, car = null, all = !phone; box.classList.add('can'); box.tabIndex = 0; box.setAttribute('role', 'img'); box.setAttribute('aria-label', `${box.querySelector('img').alt}. The arrow keys turn it.`);
      const used = () => { mine = true; box.classList.add('used'); }, open = () => { if (box.offsetWidth) asked ??= self.script('../../js/turn.js').then(() => {
        car = Turn.open(box, { src: `../../${d.src}`, fit: d.fit, floor: d.floor, at: d.front, sway: scrollY < 80, few: !all }); car.hold(box, () => true, used, () => car.nudge()); if (wish !== d.front) car.to(wish);
        return car.ready; }).catch(() => { car?.stop(); car = asked = null; box.classList.remove('live'); }); };
      const hint = box.querySelector('.c-drag'), words = hint.textContent, wait = () => { if (car?.shown >= 0) return; hint.textContent = 'Loading its pictures'; const t = setInterval(() => { if (car ? car.shown >= 0 : !asked) { clearInterval(t); hint.textContent = words; } }, 200); }; // says so when someone touches it before they are here
      for (const e of ['pointerenter', 'pointerdown', 'focus']) box.addEventListener(e, () => { all = true; open(); car?.more().catch(() => {}); if (e === 'pointerdown') wait(); }); box.addEventListener('keydown', e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by && car) { e.preventDefault(); used(); car.key(by); } });
      return { open, to: v => car?.to(v), rest: () => car?.rest() };
    });
    let away = false; hush = on => { away = on; if (on) cars.forEach(c => c.rest()); }; const read = () => { if (away) return; const v = met(good) && !met(next) ? d.back : d.front; if (v !== wish) { wish = v; if (!mine) cars[0].to(v); } }; if (stand) { addEventListener('scroll', read, { passive: true }); read(); }
    const n = navigator.connection || {}, slow = () => { const t = performance.now(), sent = performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0); return n.saveData || /2g|3g/.test(n.effectiveType || '') || t > 2500 && sent / t < 350; /* less than 350 KB a second */ }, come = () => { if (!slow()) setTimeout(() => cars.forEach(c => c.open()), 700); }; if (document.readyState === 'complete') come(); else addEventListener('load', come);
  }
  // Some cars can be looked at from inside as well, seat after seat (tools/walk.mjs, js/walk.js). "Outside" and "Inside" stand at the car itself, and there the room takes the car's place. Its photographs, 1 to 2 MB, come when someone reaches for "Inside".
  // #inside opens it, and #inside/trunk or #inside/drivers-seat/touchscreen something in it.
  const kept = document.querySelector('template[data-walk]'); if (kept) {
    const it = JSON.parse(kept.dataset.walk), figs = [...document.querySelectorAll('.beside>.c-pic,.c-top .c-pic')], flips = () => document.querySelectorAll('.wk-flip'), root = '../../'; let on = false, room, walk, asked, form, want = [0];
    const load = () => asked ??= self.script(`${root}js/walk.js`).then(() => self.walkCabin || self.script(`${root}js/walk-view.js`)).catch(e => { asked = null; throw e; });
    // The address of what you see: #inside/<place>/<dot>
    const read = () => { const m = /^#inside(?:\/([\w-]+))?(?:\/([\w-]+))?$/.exec(location.hash); if (!m) return null; const [, a, b] = m, i = Math.max(0, it.places.findIndex(p => p.id === a)); return [i, it.places[i].dots.findIndex(d => d.id === b)]; }, write = h => { try { history.replaceState(history.state, '', h || location.pathname + location.search); } catch {} };
    const told = (i, k) => { if (!on) return; const p = it.places[i], h = `#inside${i || k >= 0 ? `/${p.id}` : ''}${k >= 0 ? `/${p.dots[k].id}` : ''}`; if (location.hash !== h) write(h); };
    // Where the room stands under the words, the page moves up just as far as it takes to have all of it on the screen, and the switch with it.
    const bring = () => { const e = room.parentNode.closest('.beside>*') === room.parentNode ? null : room; if (!e || getComputedStyle(e).position === 'absolute') return; const flip = [...flips()].find(f => f.offsetWidth && !room.contains(f)), side = getComputedStyle(e).display === 'grid', top = (side ? e.parentNode : flip || e).getBoundingClientRect().top, low = room.querySelector('.wk-say').getBoundingClientRect().bottom, dock = document.querySelector('.dock'), by = side ? top : Math.min(top - 10, low + 14 + (dock?.offsetHeight || 0) - innerHeight); if (dock && !side) dock.led = performance.now() + 1200; /* held sideways, the bar at the bottom goes away as it does while you read */ if (side ? Math.abs(by) > 4 : by > 6 || top < 0) scrollBy({ top: top < 0 && !side ? top - 70 : by, behavior: calm ? 'instant' : 'smooth' }); };
    // On a phone held sideways the room takes the whole screen
    const lone = () => room.classList.toggle('alone', on && getComputedStyle(room).position !== 'absolute');
    async function show(to, at) {
      const was = on; on = to; for (const f of figs) f.classList.toggle('in', on); const mark = () => { for (const b of document.querySelectorAll('.wk-flip button')) b.setAttribute('aria-pressed', (b.dataset.side === 'in') === on); }; hush(on);
      if (!on) { walk?.out(); lone(); mark(); write(''); document.dispatchEvent(new Event('look')); if ([...flips()].find(f => f.offsetWidth)?.getBoundingClientRect().top < 64) scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' }); /* the car comes back into view, and the switch from under the menu */ return; }
      room ??= document.importNode(kept.content, true).firstElementChild; const fig = figs.find(f => f.offsetWidth) || figs[0]; if (room.parentNode !== fig) fig.append(room); mark(); lone(); form = `${figs.indexOf(fig)}${getComputedStyle(room).display}${innerWidth}`; document.dispatchEvent(new Event('look')); if (at) want = at; if (!was || at) bring();
      try { await load(); if (!on) return; if (!walk) { walk = Walk.open({ see: room.querySelector('.wk-see'), names: room.querySelector('.wk-names'), say: room.querySelector('.wk-say') }, it, { root, start: want[0], told, over: () => [...flips()].find(f => f.offsetWidth && getComputedStyle(f).position === 'absolute' && !room.contains(f)) }); if (want[1] >= 0) walk.look(...want); } else if (at) { if (at[1] >= 0) { walk.go(at[0]); walk.look(...at); } else walk.go(at[0]); } told(walk.at, walk.dot); }
      catch { const see = room.querySelector('.wk-see'); see.classList.add('lost'); see.querySelector('.wk-lost button').onclick = () => { see.classList.remove('lost'); show(true); }; }
    }
    document.addEventListener('click', e => { const b = e.target.closest('.wk-flip button'); if (b) { if ((b.dataset.side === 'in') !== on) show(!on); return; } if (e.target.closest('a[href="#inside"]')) { e.preventDefault(); scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' }); show(true); } });
    for (const n of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(n, e => { if (!asked && e.target.closest?.('.wk-flip [data-side=in]')) load().then(() => Walk.fetch(root + it.src, it.places.length)).catch(() => {}); });
    const come = () => { const at = read(); if (at) show(true, at); }; addEventListener('hashchange', come); come(); addEventListener('resize', () => { if (!on || !room) return; const f = figs.find(f => f.offsetWidth); if (f && room.parentNode !== f) f.append(room); lone(); const was = form; form = `${figs.indexOf(f)}${getComputedStyle(room).display}${innerWidth}`; if (form !== was) bring(); /* the phone was turned: all of it on the screen again */ });
  }
  // A tap on the car does what the button under it says: walk around it.
  const walk = document.querySelector('.c-buy .btn.main[href*="showroom.html"]'); if (walk) for (const p of document.querySelectorAll('.c-pic:not(.c-real)')) { p.classList.add('c-walk'); p.addEventListener('click', e => { if (e.target.closest('img')) walk.click(); }); }

  // A link to a closed part opens it.
  const unfold = () => { const d = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (d && d.matches('details')) d.open = true; };
  addEventListener('hashchange', unfold); unfold(); document.addEventListener('click', e => { if (e.target.closest(`a[href="${location.hash}"]`)) unfold(); });

  // "The CR-V in one minute" (tools/story.mjs, js/minute.js)
  const watch = document.querySelector('[data-minute=""]'); if (watch) Film(watch, { files: ['minute'], open: (...x) => Minute.open(...x) });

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
