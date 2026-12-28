// The parts of one car as pictures to swipe: the outside, then the inside. Each has its picture, one large figure, one sentence, and the way to everything else we know about it.
// Real photos come from data/media.json (`parts`). A car without them shows our drawings, made from its own figures.
const Reel = (() => {
  const SETS = { outside: ['fuel', 'power', 'lights', 'wheels', 'underneath', 'towing'], inside: ['front-seats', 'screen', 'rear-seats', 'cargo'] };

  // x: { $, esc, calm, car, facts, photos }
  function open(x) {
    const { $, esc, calm } = x, smooth = () => calm.matches ? 'auto' : 'smooth'; let near = false;
    const sets = Object.entries(SETS).map(([id, parts]) => { const box = $(id); return { parts, box, rail: box.querySelector('.reel'), tabs: box.querySelector('.tabs'), step: box.querySelectorAll('[data-by]'), now: -1, key: '' }; }), of = id => sets.find(s => s.parts.includes(id));

    const picture = p => `<figure><picture><source media="(max-width:760px)" srcset="${esc(p.tall)}"><img src="${esc(p.wide)}" alt="${esc(p.alt || '')}" width="1760" height="1100" loading="${near ? 'eager' : 'lazy'}" decoding="async"></picture></figure>`;
    const words = (id, f, p) => { const more = p && f.answer; return `<div><p class="fig${f.big[0].length > 10 ? ' long' : ''}${more ? ' when" data-when="up' : ''}">${esc(f.big[0])} <span>${esc(f.big[1])}</span></p>${more ? f.answer : ''}</div><div>${more ? Panels.flip : `<p>${esc(f.line)}</p>`}<button type="button" class="btn" data-part="${id}">All details</button></div>`; };
    function draw() {
      const c = x.car(), photos = x.photos(c);
      for (const s of sets) {
        const l = s.parts.map(id => [id, x.facts(id), photos?.[id]]).filter(([, f, p]) => f && (photos ? p : f.picture)), key = c.id + l.map(t => t[0]); s.box.hidden = !l.length;
        if (s.key === key && photos) { l.forEach(([id, f, p], i) => { s.rail.children[i].lastElementChild.innerHTML = words(id, f, p); s.rail.children[i].dataset.side = 'up'; }); continue; } // Another trim changes the figures, not the pictures
        const same = s.key === key, left = s.rail.scrollLeft; s.key = key; s.now = -1; s.rail.classList.toggle('drawn', !photos); s.tabs.innerHTML = l.map(([id, f]) => `<button type="button" data-slide="${id}" aria-pressed="false">${esc(f.name)}</button>`).join('');
        s.rail.innerHTML = l.map(([id, f, p]) => `<article data-slide-of="${id}" data-side="up" aria-label="${esc(f.name)}">${p ? picture(p) : `<div class="tile">${f.picture}</div>`}<div class="says">${words(id, f, p)}</div></article>`).join(''); s.rail.scrollLeft = same ? left : 0; mark(s);
      }
    }
    // The picture in view is the one that stands at the left edge, or the last one once the row has reached its end.
    const place = (s, a) => a.offsetLeft - parseFloat(getComputedStyle(s.rail).paddingLeft);
    function mark(s) {
      const r = s.rail, l = [...r.children]; if (!l.length) return; const end = r.scrollWidth - r.clientWidth, x0 = r.scrollLeft, off = l.map(a => Math.abs(place(s, a) - x0)), i = end > 4 && x0 > end - 4 ? l.length - 1 : off.indexOf(Math.min(...off)); s.box.classList.toggle('fits', end < 4); if (i === s.now) return; s.now = i;
      [...s.tabs.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); const b = s.tabs.children[i]; s.tabs.scrollTo({ left: b.offsetLeft - s.tabs.clientWidth / 2 + b.offsetWidth / 2, behavior: smooth() }); s.step[0].disabled = i === 0; s.step[1].disabled = i === l.length - 1;
    }
    const go = (s, i, how) => { const a = s.rail.children[i]; if (a) s.rail.scrollTo({ left: place(s, a), behavior: how || smooth() }); };
    for (const s of sets) {
      s.rail.addEventListener('scroll', () => mark(s), { passive: true }); s.tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(s, [...s.tabs.children].indexOf(b)); }); s.step.forEach(b => b.addEventListener('click', () => go(s, s.now + +b.dataset.by)));
      // All pictures of a row load once the row comes near, so a swipe never shows an empty one.
      new IntersectionObserver((l, o) => { if (l.some(e => e.isIntersecting)) { o.disconnect(); near = true; s.rail.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); } }, { rootMargin: '80% 0px' }).observe(s.box);
    }
    addEventListener('resize', () => sets.forEach(s => { const i = s.now; if (i >= 0) { go(s, i, 'instant'); mark(s); } }));
    return { draw, has: id => { const s = of(id); return !!s && !s.box.hidden && [...s.rail.children].some(a => a.dataset.slideOf === id); }, to(id, how) { const s = of(id), i = s ? [...s.rail.children].findIndex(a => a.dataset.slideOf === id) : -1; if (i >= 0) go(s, i, how); return i >= 0 && s.box; } };
  }
  return { open };
})();
