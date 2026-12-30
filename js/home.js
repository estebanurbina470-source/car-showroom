// The home page: the search field with its suggestions, the brands under "All brands", and the way to an answer. The page and its small list of names are made by tools/home-page.mjs.
// A name leads to its page at once. Anything else is a question: js/answer.js, which comes only when someone turns to the field, writes the answer where the rest of the page stood.
{
  const $ = i => document.getElementById(i), { cars, brands, types, first, asks, logos } = JSON.parse($('data').textContent), q = $('q'), hits = $('hits'), form = $('askf'), root = document.documentElement;
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim(), tight = s => plain(s).replace(/ /g, ''), slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-'), ENGINE = ['js/load.js', 'js/carry.js', 'js/ask.js', 'js/answer.js'];

  // What the field can lead to: its name, the page, the small word beside it, and what else people call it
  const PLACES = [...brands.filter(b => b[1]).map(([n, l]) => ({ n, to: `cars/${slug(n)}/`, s: l > 1 ? `${l} cars` : '1 car', also: [n] })), ...types.map(([n, to, also]) => ({ n, to: `cars/${to}/`, s: 'Body type', also: [n, ...also.filter(t => !/ cars?$/.test(t))], all: also })), ...cars.map(([id, make, model, price]) => ({ n: `${make} ${model}`, to: `cars/${id}/`, s: `from ${price}`, also: [`${make} ${model}`, model] }))];
  // A place fits when every word typed begins a word of its name. "crv" and "f150" are read without their hyphens.
  const fits = text => {
    const t = plain(text), l = t.split(' '), one = tight(text); if (!t) return [];
    const rank = p => { const w = plain(p.also.join(' ')).split(' '), names = p.also.map(tight); return names.some(n => n === one) ? 0 : names.some(n => n.startsWith(one)) ? 1 : l.every(x => w.some(y => y.startsWith(x))) ? 2 : one.length > 2 && names.some(n => n.includes(one)) ? 3 : 9; };
    return PLACES.map((p, i) => [rank(p), i, p]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]).slice(0, innerWidth < 720 ? 5 : 8);
  };
  const named = text => { const one = tight(text); return PLACES.find(p => [...p.also, ...(p.all || [])].some(n => tight(n) === one)); };

  let list = [], on = -1, shut = false;
  function draw() {
    const l = fits(q.value), empty = !q.value.trim(); $('clear').hidden = !q.value; on = -1; list = shut ? [] : empty ? asks.map(n => ({ n, ask: n })) : l; hits.hidden = !list.length; q.setAttribute('aria-expanded', !!list.length); q.removeAttribute('aria-activedescendant');
    hits.replaceChildren(...(empty && list.length ? [Object.assign(document.createElement('li'), { className: 't', role: 'presentation', textContent: 'Or ask, in your own words' })] : []), ...list.map((p, i) => { const li = document.createElement('li'); li.id = `hit-${i}`; li.role = 'option'; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', false); li.append(Object.assign(document.createElement('span'), { textContent: p.n })); if (p.s) li.append(Object.assign(document.createElement('small'), { textContent: p.s })); return li; })); hits.scrollTop = 0;
  }
  const close = () => { shut = true; draw(); }, mark = i => { on = i; [...hits.querySelectorAll('[role=option]')].forEach((e, k) => { e.setAttribute('aria-selected', k === i); if (k === i) e.scrollIntoView({ block: 'nearest' }); }); if (i < 0) q.removeAttribute('aria-activedescendant'); else q.setAttribute('aria-activedescendant', `hit-${i}`); };
  const take = p => { close(); if (p.ask) { q.value = p.ask; q.blur(); ask(p.ask); } else { q.value = p.n; location.href = p.to; } };
  q.addEventListener('focus', () => { ready(); shut = false; draw(); }); q.addEventListener('input', () => { shut = false; draw(); }); q.addEventListener('pointerdown', () => { if (document.activeElement === q && shut) { shut = false; draw(); } });
  q.addEventListener('keydown', e => { const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (by) { e.preventDefault(); if (shut) { shut = false; draw(); } const n = list.length + 1; if (list.length) mark((on + 1 + by + n) % n - 1); } else if (e.key === 'Escape' && !hits.hidden) { e.stopPropagation(); close(); } });
  hits.addEventListener('pointerdown', e => e.preventDefault()); hits.addEventListener('click', e => { const li = e.target.closest('[role=option]'); if (li) take(list[+li.id.slice(4)]); }); form.addEventListener('focusout', e => { if (!form.contains(e.relatedTarget)) close(); });
  $('clear').addEventListener('click', () => { q.value = ''; q.focus(); shut = false; draw(); });
  form.addEventListener('submit', e => { e.preventDefault(); const t = q.value.trim(), p = on >= 0 ? list[on] : named(t); if (!t && on < 0) { q.focus(); shut = false; draw(); return; } if (p) return take(p); close(); q.blur(); ask(t); });

  // The part that answers questions, with its list of cars. Both come once, as soon as someone turns to the field.
  let engine = null; const ready = () => engine ??= Promise.all([fetch('cars/ask.json').then(r => r.json()), ...ENGINE.map(self.script)]).then(([d]) => Answer(d)).catch(() => { engine = null; });
  const box = $('answer'), top = $('top'), home = $('home');
  // The answer takes the place of what stood below the field. Every question is a step of its own, so Back leads to the one before it and then to the page as it was.
  const at = (text, word) => word ? `#ask/${word}` : `#q-${plain(text.replace(/(\d),(?=\d{3})/g, '$1')).replace(/ /g, '-')}`;
  function put(a, text, step) {
    top.classList.add('asked'); home.hidden = true; box.hidden = false; box.replaceChildren(...a.parts); document.dispatchEvent(new Event('look')); a.after?.(); self.sharpen?.(box); Shortlist.paint(box); const where = at(text, a.word), state = { q: text, ...(a.word && { word: a.word }) };
    if (step) history.pushState(state, '', where); else history.replaceState(state, '', where); scrollTo({ top: 0, behavior: 'instant' }); box.querySelector('h1')?.focus({ preventScroll: true });
  }
  function back() { top.classList.remove('asked'); home.hidden = false; box.hidden = true; box.replaceChildren(); q.value = ''; close(); document.dispatchEvent(new Event('look')); }
  let turn = 0;
  async function ask(text, { word, still } = {}) {
    const my = ++turn; form.classList.add('wait'); const a = await ready(), r = a ? await (word ? a.word(word) : a.ask(text)).catch(() => null) : null; if (my !== turn) return; form.classList.remove('wait');
    if (r?.go) { if (still) location.replace(r.go); else location.href = r.go; return; } q.value = text || r?.q || ''; $('clear').hidden = !q.value; put(r || { parts: [Object.assign(document.createElement('section'), { className: 'an an-none', innerHTML: '<h1 tabindex="-1">That didn’t load.</h1><p>Please check your connection and ask again.</p>' })] }, q.value, !still);
  }
  box.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) { q.value = b.dataset.q; ask(b.dataset.q); } });

  // The other brands. Those without a car here say so.
  $('all').addEventListener('click', e => {
    e.preventDefault(); const l = $('rest'), open = l.hidden; if (open && !l.children.length) fill(l); l.hidden = !open; $('all').textContent = open ? 'Fewer brands' : 'All brands'; $('all').setAttribute('aria-expanded', open);
  }); $('all').setAttribute('role', 'button'); $('all').setAttribute('aria-expanded', false); $('all').setAttribute('aria-controls', 'rest');
  async function fill(l) {
    const { pack } = l.dataset; if (pack) await self.script(pack).catch(() => {}); const img = (b, em) => { const i = document.createElement('img'); i.alt = ''; i.src = globalThis.LOGOS?.[slug(b)] || `pictures/brands/${slug(b)}.svg`; i.style.height = `${em}em`; const box = document.createElement('i'); box.append(i); return box; };
    l.replaceChildren(...brands.filter(b => !first.includes(b[0])).sort((a, b) => !!b[1] - !!a[1]).map(([n, some, em]) => { const li = document.createElement('li'), a = document.createElement(some ? 'a' : 'span'), t = document.createElement(logos ? 'span' : 'b'); if (some) a.href = `cars/${slug(n)}/`; else a.className = 'off'; t.textContent = n; if (!some) t.append(Object.assign(document.createElement('small'), { textContent: 'Coming soon' })); a.append(...(logos ? [img(n, em)] : []), t); li.append(a); return li; }));
  }

  // index.html#q opens with the field in use, #q-suv-under-30000 with that question, #ask/cvt with that word explained. Parts that used to stand here lead to where they are now.
  const MOVED = { inside: 'learn/#knobs', works: 'learn/#works', best: 'cars/', find: 'cars/', duel: 'compare/', for: 'help/#for' };
  function read(still) {
    const h = decodeURIComponent(location.hash.slice(1)), word = h.match(/^ask\/([a-z0-9-]+)$/)?.[1], s = history.state; turn++;
    if (word) return ask(s?.word === word ? s.q : '', { word, still }); if (/^q-./.test(h)) return ask(s?.q || h.slice(2).replace(/-/g, ' '), { still }); if (top.classList.contains('asked')) back(); if (h === 'q') return q.focus();
    const [part, ...more] = h.split('/'), to = cars.some(c => c[0] === part) ? `cars/${part}/` : MOVED[part]; if (to) return location.replace(more.length && to.includes('#') ? `${to}/${more.join('/')}` : to); if (h === 'brands' && $('rest').hidden) $('all').click();
  }
  read(true); addEventListener('popstate', () => read(true)); addEventListener('pageshow', e => { if (e.persisted) form.classList.remove('wait'); });
}
