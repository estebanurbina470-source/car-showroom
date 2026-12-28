// Shared by every page in the new look: the header's color over dark and light parts, and headings that rise line by line.
{
  const head = document.querySelector('.site-head'), foot = document.querySelector('.site-foot'), bar = document.querySelector('.jump,.e-bar,.b-dial'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // The header is white over a part marked .night and ink over the rest. It gets a background once something scrolls under it, and leaves the footer, a page's own bar and the head of a long table alone.
  // Over a picture that stays in place while the page scrolls (data-clear="all") it needs none, until that picture starts to leave.
  const nights = [...document.querySelectorAll('.night')]; let was = '';
  function look() {
    const y = 36, over = nights.find(n => { const r = n.getBoundingClientRect(); return r.top <= y && r.bottom > y; }), now = [over && !over.classList.contains('dawn') ? '' : 'day', (over ? over.dataset.clear === 'all' ? over.getBoundingClientRect().bottom < innerHeight - 24 : over.dataset.clear == null || over.getBoundingClientRect().top < -24 : scrollY > 8) ? 'solid' : '', [foot, bar, document.querySelector('.tt-stuck.on')].some(e => e && e.getBoundingClientRect().top < 72) ? 'away' : ''].join(' ');
    if (now !== was) { was = now; for (const c of ['day', 'solid', 'away']) head.classList.toggle(c, now.includes(c)); }
  }
  addEventListener('scroll', look, { passive: true }); addEventListener('resize', look); document.addEventListener('look', look); look();

  // Each line of a heading gets its own frame to rise from. When all are up, the plain text comes back, so it wraps again when the window changes.
  function lines(h) {
    const plain = h.innerHTML; for (const n of [...h.childNodes]) if (n.nodeType === 3) n.replaceWith(...n.textContent.split(/(\s+)/).filter(Boolean).map(w => /^\s+$/.test(w) ? ' ' : Object.assign(document.createElement('span'), { textContent: w })));
    const rows = []; let top = null; for (const n of [...h.childNodes]) { if (n.nodeName === 'BR') { n.remove(); top = null; continue; } const t = n.nodeType === 1 ? n.offsetTop : top; if (t !== top || !rows.length) { rows.push([]); top = t; } rows.at(-1).push(n); }
    h.replaceChildren(...rows.map((r, i) => { const l = document.createElement('span'), s = document.createElement('span'); l.className = 'ln'; l.style.setProperty('--i', i); s.append(...r); l.append(s); return l; }));
    return () => { h.getBoundingClientRect(); for (const l of h.children) l.classList.add('up'); setTimeout(() => { h.innerHTML = plain; }, 1000 + rows.length * 70); };
  }
  if (!calm && 'IntersectionObserver' in window) document.fonts.ready.then(() => {
    const rise = new Map, seen = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); rise.get(e.target)(); } }, { rootMargin: '0px 0px -8% 0px' });
    for (const h of document.querySelectorAll('[data-rise]')) if (!h.querySelector('select,output,a,button') && h.getBoundingClientRect().top > innerHeight * .92) { rise.set(h, lines(h)); seen.observe(h); }
  });
}
