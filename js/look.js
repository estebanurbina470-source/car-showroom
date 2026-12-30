// Shared by every page in the new look: the header's color over dark and light parts, the phone's menu, and headings that come up softly.
{
  const head = document.querySelector('.site-head'), bar = document.querySelector('.jump,.e-bar,.b-dial,.mo-keep'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // The header is white with ink letters over light parts, and clear with white letters over a part marked .night. Over a night that is as bright as day (.dawn) it stays clear with ink letters. It gets a ground once something scrolls under it, and leaves a page's own bar, the head of a long table and whatever needs the whole screen (.alone) to themselves.
  // Over a picture that stays in place while the page scrolls (data-clear="all") it needs none, until that picture starts to leave.
  // On a small screen a page's own bar takes the header's place only while you read on. Scrolling up by hand brings the header back above it (.over).
  const nights = document.getElementsByClassName('night'), root = document.documentElement, small = matchMedia('(max-width:899px)'), stuck = (e, more = 0) => { const r = e?.getBoundingClientRect(); return !!r?.width && r.top < 72 + more && (r.height ? r.bottom > 0 || e.matches('.in') : r.top > -1); /* the stuck table head has no height of its own */ }; let was = '', last = scrollY, run = 0, up = false, hand = 0;
  function look() {
    const y = 36, by = scrollY - last, over = [...nights].find(n => { const r = n.getBoundingClientRect(); return r.top <= y && r.bottom > y; }), own = stuck(bar, up ? 72 : 0), gone = ['.tt-stuck.on', '.duels>.h', '.alone'].some(q => stuck(document.querySelector(q))); last = scrollY;
    if (by) { run = by * run > 0 ? run + by : by; if (run < -20 && performance.now() - hand < 1500) up = true; else if (run > 6) up = false; } if (!small.matches || !own || gone) up = false;
    const now = [over && !up && !over.classList.contains('dawn') ? '' : 'day', !over || up ? 'white' : (over.dataset.clear === 'all' ? over.getBoundingClientRect().bottom < innerHeight - 24 : over.dataset.clear == null || over.getBoundingClientRect().top < -24) ? 'solid' : '', (own || gone) && !up ? 'away' : ''].join(' ');
    if (now !== was) { was = now; for (const c of ['day', 'white', 'solid', 'away']) head.classList.toggle(c, now.includes(c)); } root.classList.toggle('over', up);
  }
  for (const k of ['touchmove', 'wheel']) addEventListener(k, () => { hand = performance.now(); }, { passive: true }); addEventListener('click', () => { hand = 0; }, true);
  addEventListener('scroll', look, { passive: true }); addEventListener('resize', look); document.addEventListener('look', look); look();

  // On a phone the word Menu opens the four places and the smaller ones below them, over the whole page. What lies under it rests until it is closed.
  const word = head.querySelector('.menu'), all = document.getElementById('menu'); let rests = [];
  const menu = on => {
    if (on === !all.hidden) return; all.hidden = !on; word.textContent = on ? 'Close' : 'Menu'; word.setAttribute('aria-expanded', on); root.classList.toggle('still', on); if (on) all.scrollTop = 0;
    if (on) rests = [...document.body.children].filter(e => e !== head && e !== all && !e.inert && !/SCRIPT|STYLE/.test(e.tagName)); for (const e of rests) e.inert = on; head.classList.toggle('open', on);
  };
  word.addEventListener('click', () => menu(all.hidden)); all.addEventListener('click', e => { if (e.target.closest('a')) menu(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !all.hidden) { menu(false); word.focus(); } }); matchMedia('(min-width:720px)').addEventListener('change', () => menu(false)); addEventListener('pagehide', () => menu(false));

  // Photographs that are wider than a phone's screen. A phone gets the small file first, which is there in half the time, and the sharp one takes its place once the page stands and the picture is in view.
  // On a slow connection, or where data is to be saved, the small one stays. `fitted` writes both sizes into a picture that a script makes, `sharpen` looks after the ones in a part of the page.
  // A picture that came inside the page itself (data-set, in the private copies) is exchanged on every screen.
  const net = navigator.connection, poor = net && (net.saveData || /2g|3g/.test(net.effectiveType || ''));
  async function better(im) { const s = im.dataset.sharp, set = im.dataset.set || im.srcset, x = new Image(); if (!s) return; delete im.dataset.sharp; try { await im.decode(); x.sizes = s; x.srcset = set; await x.decode(); } catch { return; } im.sizes = s; if (im.dataset.set) { im.srcset = set; delete im.dataset.set; } }
  const near = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); if (getComputedStyle(e.target).visibility !== 'hidden') better(e.target); } })); // the cars waiting beside the one on the front page's stage are hidden, and are asked for when their turn comes
  self.fitted = s => { const w = +(/(?:^|\) )(\d+)vw/.exec(s) || [])[1]; return `sizes="${w > 94 ? '(max-width:440px) 83vw, ' : ''}${s}"${w > 105 ? ` data-sharp="${s}"` : ''}`; };
  self.sharpen = part => { if (!poor && document.readyState === 'complete') for (const im of (part || document).querySelectorAll('img[data-sharp]')) if (innerWidth <= 440 || im.dataset.set) near.observe(im); };
  addEventListener('load', () => setTimeout(self.sharpen, 400));

  // On a phone a page's own bar is one line: the part you are in, a tap for the others, and the page's one action (.go). The list also has the parts that a wide bar leaves out (data-more).
  if (bar?.matches('.jump')) {
    const box = document.createElement('div'), pick = document.createElement('select'), parts = () => [...bar.querySelectorAll(':scope>:is(a[href^="#"],[data-go]):not([hidden])')]; let was = '';
    const draw = () => { const l = parts(), on = Math.max(0, l.findIndex(p => p.hasAttribute('aria-current'))), names = l.map(p => p.dataset.name || p.textContent), now = names.join('|'); if (now !== was) { was = now; pick.replaceChildren(...names.map((n, i) => new Option(n, i))); } pick.value = on; box.dataset.at = names[on]; };
    box.className = 'at-part'; pick.setAttribute('aria-label', 'Parts of this page'); pick.addEventListener('change', () => parts()[pick.value].click()); box.append(pick); bar.append(box); draw();
    new MutationObserver(draw).observe(bar, { subtree: true, childList: true, characterData: true, attributeFilter: ['aria-current', 'hidden'] });
  }

  // A heading below the first screen comes up softly as you reach it, and a large photograph (data-near) settles into its frame.
  if (!calm && 'IntersectionObserver' in window) { const seen = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); e.target.classList.add('up'); } }, { rootMargin: '0px 0px -5% 0px' }); for (const h of document.querySelectorAll('[data-rise],[data-near]')) if (h.getBoundingClientRect().top > innerHeight * .95) { h.classList.add(h.dataset.near == null ? 'low' : 'loom'); seen.observe(h); } }

  // On a phone a row marked data-fold shows only its head (data-head) until you tap it. On wider screens, and without this script, everything is open.
  // A page that draws such rows itself sends `folds` when it has; a row with a name (data-fold="garage") is then open again if it was.
  const phone = matchMedia('(max-width:760px)'), opened = new Set(), fold = () => { if (phone.matches) for (const f of document.querySelectorAll('[data-fold]:not(.fold)')) { const h = f.querySelector('[data-head]'), b = document.createElement('button'), on = opened.has(f.dataset.fold); b.type = 'button'; b.append(...h.childNodes); h.append(b); b.setAttribute('aria-expanded', on); f.classList.add('fold'); f.classList.toggle('open', on); } };
  fold(); phone.addEventListener('change', fold); document.addEventListener('folds', fold); document.addEventListener('click', e => { const b = e.target.closest?.('.fold [data-head] button'); if (!b || !phone.matches) return; const f = b.closest('.fold'), on = f.classList.toggle('open'); b.setAttribute('aria-expanded', on); if (f.dataset.fold) opened[on ? 'add' : 'delete'](f.dataset.fold); });

  // A script that only one part of a page needs comes when that part is near, or when the address asks for it. `data-js` holds its address, and without it the part shows all it has in words. What someone presses before it has come is pressed again once it has. Whoever else needs it asks here too, so that it runs once.
  const asked = {}; self.script = src => { const s = document.createElement('script'); s.src = src; return asked[s.src] ??= new Promise((yes, no) => { s.async = false; s.onload = yes; s.onerror = () => { delete asked[s.src]; no(new Error(src)); }; document.head.append(s); }); };
  const parts = [...document.querySelectorAll('[data-js]')], press = new Map(), keep = x => press.set(x.currentTarget, x.target.closest('button')), fetchFor = e => self.script(e.dataset.js).then(() => { const b = press.get(e); press.delete(e); e.removeEventListener('click', keep); b?.click(); }, () => e.classList.remove('live'));
  if (parts.length) { const here = () => { for (const e of parts) if (location.hash.split('/')[0] === `#${e.id}`) fetchFor(e); }, soon = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { soon.unobserve(e.target); fetchFor(e.target); } }, { rootMargin: '1400px 0px' }); for (const e of parts) { e.classList.add('live'); e.addEventListener('click', keep); soon.observe(e); } here(); addEventListener('hashchange', here); }

  // What someone presses stays under their finger: where an answer above it grows or shrinks, the page moves by as much.
  self.hold = (e, change) => { const was = e.getBoundingClientRect().top; change(); const by = e.isConnected ? e.getBoundingClientRect().top - was : 0; if (Math.abs(by) < 1) return; scrollBy({ top: by, behavior: 'instant' }); };

  // A page that opens at one of its parts brings it to the top of the screen. What stands above it can still grow while scripts and pictures come, so it is brought there again each time, until someone moves the page.
  let landed = null; self.landOn = e => {
    landed?.(); const on = new AbortController(), o = new ResizeObserver(() => go()), top = () => e.getBoundingClientRect().top, end = () => { on.abort(); o.disconnect(); landed = null; }, go = () => { e.scrollIntoView({ behavior: 'instant' }); at = top(); tall = document.body.offsetHeight; }; let at, tall; landed = end; go(); o.observe(document.body);
    for (const k of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(k, end, { passive: true, signal: on.signal }); addEventListener('scroll', () => { if (Math.abs(top() - at) > 3 && document.body.offsetHeight === tall) end(); }, { passive: true, signal: on.signal });
  };

  // A link to a closed row or a closed line, or to something in it, opens it.
  const reveal = hash => { const e = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1))); if (!e) return; if (e.localName === 'details') e.open = true; if (phone.matches) for (let f = e.closest('.fold'); f; f = f.parentNode.closest('.fold')) if (!f.classList.contains('open')) f.querySelector('[data-head] button').click(); };
  reveal(location.hash); addEventListener('hashchange', () => reveal(location.hash)); document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) reveal(a.hash); });

  // A picture that arrives while you look at its place fades in instead of popping up.
  for (const i of document.images) if (i.loading === 'lazy' && !i.complete) i.addEventListener('load', () => { const r = i.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) i.animate?.([{ opacity: 0 }, { opacity: getComputedStyle(i).opacity }], { duration: 260, easing: 'ease-out' }); }, { once: true });

  // The car you press goes along: its picture glides to its place on the next page while the rest fades. Pages without that car, and every other way of leaving, just fade.
  let went = false; const file = i => [i.currentSrc, i.srcset, i.dataset.set, i.dataset.file, i.src].find(s => s && !s.startsWith('data:')) || '', car = i => file(i).match(/(?:cars\/(?:big\/)?|turn\/)([a-z0-9-]+?)(?:-back)?\.webp/)?.[1], cars = () => [...document.images].filter(car), glide = (i, v) => { (i.closest('.c-turn') || i).style.viewTransitionName = v; }, free = v => { for (const i of cars()) glide(i, v); };
  addEventListener('click', e => {
    const a = e.target.closest?.('a[href]'); if (calm || !a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || a.target || a.origin !== location.origin || a.pathname === location.pathname) return;
    const to = a.pathname + a.hash, own = a.dataset.car, ids = (to.match(/compare\/([a-z0-9-]+)-vs-([a-z0-9-]+)/) || to.match(/(?:\/cars\/|showroom\.html#)([a-z0-9-]+)(?:\/|$)/) || [, own]).slice(1), far = i => { const r = i.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - innerWidth / 2, r.top + r.height / 2 - innerHeight / 2); };
    free('none'); went = true; ids.forEach((id, n) => { const i = cars().filter(i => { const r = i.getBoundingClientRect(); return car(i) === id && r.width && r.bottom > 40 && r.top < innerHeight - 40 && r.right > 40 && r.left < innerWidth - 40; }).sort((x, y) => a.contains(y) - a.contains(x) || far(x) - far(y))[0]; if (i) glide(i, n ? 'car-b' : 'car'); });
  });
  addEventListener('pageswap', () => { if (!went) free('none'); }); addEventListener('pageshow', e => { if (e.persisted) { went = false; free(''); } });
}
