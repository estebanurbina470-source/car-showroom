// A car's trims in photographs (tools/photos.mjs): a trim, then a part of it, and the picture changes where it stands. The address keeps both, as in `#photos/us-st/wheel`.
{
  const box = document.getElementById('photos'), D = box && JSON.parse(box.querySelector('script[type="application/json"]').textContent);
  if (D) {
    const $ = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)], pic = $('.ph-pic'), packs = {}, NONE = {}; let on = D.on, view = 'front', turn = 0; const small = matchMedia('(max-width:760px)'), calm = matchMedia('(prefers-reduced-motion:reduce)'), first = $('.ph-trims') || pic, head = () => (document.querySelector('.jump')?.offsetHeight || 0) + 4;
    // Every picture is a file of its own. A copy of this site that may hold only a few files packs them (its address ends in `.json`), and there the first picture comes when someone is near, too.
    const PACK = { front: 'front', side: 'around', back: 'around', driver: 'inside', rear: 'inside', cargo: 'more', wheel: 'more' }, packed = D.at.endsWith('.json');
    const file = (t, v) => { const name = `${t.at}-${v}`; if (!packed) return Promise.resolve(D.at.replace('*', name)); const p = D.at.replace('*', PACK[v]); return (packs[p] ??= fetch(p).then(r => r.json()).catch(() => { delete packs[p]; return NONE; })).then(j => j[name]); };
    const ready = {}, load = (t, v) => ready[`${t.at}-${v}`] ??= file(t, v).then(async src => { if (!src) throw 0; const i = new Image(1200, 900); i.src = src; await i.decode(); return i; }).catch(() => { delete ready[`${t.at}-${v}`]; return null; });
    // The chosen name stands in sight in its row, which slides sideways on a phone; the page itself doesn't move.
    const middle = b => { const r = b?.parentElement; if (r && r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); };
    // On a phone the sentence about a part can lie under the edge of the screen. Then the page moves up, never so far that the trims leave it.
    const follow = () => { const dock = document.querySelector('.dock'), low = $('#phSay').getBoundingClientRect().bottom + 16 - innerHeight + (dock && !dock.classList.contains('off') ? dock.offsetHeight : 0), top = first.getBoundingClientRect().top - head(), by = Math.min(top, low); if (small.matches && by > 6) { if (dock) dock.led = performance.now() + 900; scrollBy({ top: by, behavior: calm.matches ? 'instant' : 'smooth' }); } };
    async function show(keep) {
      const t = D.trims[on]; if (!t.views.includes(view)) view = 'front'; const mine = ++turn;
      for (const b of all('[data-ph]')) b.setAttribute('aria-pressed', +b.dataset.ph === on); for (const b of all('[data-view]')) { b.hidden = !t.views.includes(b.dataset.view); b.setAttribute('aria-pressed', b.dataset.view === view); } for (const b of all('[aria-pressed=true]')) middle(b);
      $('.ph-name b').textContent = t.n; $('.ph-name span').textContent = t.p; $('#phSay').innerHTML = t.says[view] || ''; $('#phBy').innerHTML = t.by; if (!keep) try { history.replaceState(history.state, '', `#photos/${t.ids[0]}${view === 'front' ? '' : `/${view}`}`); } catch {}
      const i = await load(t, view); if (mine !== turn) return; pic.classList.toggle('lost', !i); if (!i) return; const last = pic.lastElementChild; if (last === i) return;
      i.alt = `${document.querySelector('.jump a')?.textContent || ''} ${t.n}, ${$(`[data-view="${view}"]`).textContent.toLowerCase()}`; i.className = 'come'; pic.append(i); setTimeout(() => { if (pic.lastElementChild === i) for (const o of [...pic.children]) if (o !== i) o.remove(); }, 360);
      // The same part of the other trims comes next, so that they change without a wait.
      for (const o of D.trims) if (o !== t && o.views.includes(view)) load(o, view);
    }
    const next = d => { const l = D.trims[on].views, k = [...box.querySelectorAll('[data-view]')].map(b => b.dataset.view).filter(v => l.includes(v)); view = k[(k.indexOf(view) + d + k.length) % k.length]; show(); };
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ph) on = +b.dataset.ph; else if (b.dataset.view) view = b.dataset.view; else return; show(); follow(); });
    // A mouse over a name fetches its picture before the click.
    box.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b?.dataset.ph) load(D.trims[+b.dataset.ph], D.trims[+b.dataset.ph].views.includes(view) ? view : 'front'); else if (b?.dataset.view) load(D.trims[on], b.dataset.view); });
    let x0 = null, y0 = 0; pic.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; }); pic.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(e.clientY - y0) * 1.4) next(dx < 0 ? 1 : -1); x0 = null; }); pic.addEventListener('pointercancel', () => { x0 = null; });
    const asked = () => { const [part, id, v] = location.hash.slice(1).split('/'); if (part !== 'photos') return; const i = D.trims.findIndex(t => t.ids.includes(id)); if (i >= 0) on = i; view = v && D.trims[on].views.includes(v) ? v : 'front'; if (id) { show(true); landOn(small.matches ? first : box); } };
    if (packed) { const o = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { o.disconnect(); if (!turn) show(true); } }, { rootMargin: '1000px 0px' }); o.observe(box); }
    addEventListener('hashchange', asked); asked();
  }
}
