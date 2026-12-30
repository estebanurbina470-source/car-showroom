// Which trim of a car to buy. People tap what they want, and the cheapest trim that has all of it comes up beside the list. The part about the cost then counts for that trim.
// tools/which.mjs collects the facts and writes the first state with `view`. In the browser `open` moves it.
globalThis.Pick = (() => {
  const F = Facts, { usd } = F, esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), say = s => F.whole(esc(s).replace(/&#39;/g, '’'));
  const and = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '', low = s => (/^[A-Z][a-z]/.test(s) && !/^Apple/.test(s) ? s[0].toLowerCase() + s.slice(1) : s).replace(/, (with .+)$/, ' ($1)');
  // D: { short, wish: [[key, button, words in a sentence]…], says: [text…], trims: [{ i address, n name, p price, s what it offers of each wish, get, lose, more: places in `says` }…] }, cheapest first.
  // s holds a letter for each wish: s comes with it, o costs extra, n not offered, ? nobody has confirmed it.
  const got = (D, t, want) => want.map(k => t.s[D.wish.findIndex(w => w[0] === k)]), MISS = { s: 0, o: .25, '?': .5, n: 1 }, lacks = l => l.reduce((n, s) => n + MISS[s], 0);
  // The cheapest trim that has it all, the one that misses the least, and a cheaper one that charges for some of it.
  function find(D, want) { const all = D.trims.map(t => ({ t, got: got(D, t, want) })), hit = all.find(r => !lacks(r.got)); return { all, hit, near: [...all].sort((a, b) => lacks(a.got) - lacks(b.got) || a.t.p - b.t.p)[0], extra: hit && all.find(r => r.t.p < hit.t.p && r.got.every(s => s === 's' || s === 'o')) }; }
  // What an address asks for, such as `awd.warm` or `us-xse`: the wishes in it, and the trim it names or the cheapest one that has them all.
  function told(D, s) { const l = String(s || '').split('.'), want = l.filter(k => D.wish.some(w => w[0] === k)), r = find(D, want); return { want, id: l.find(k => D.trims.some(t => t.i === k)) || (want.length ? (r.hit || r.near).t.i : null) }; }

  function answer(D, r, t, want) {
    const word = k => D.wish.find(w => w[0] === k)[2], mine = got(D, t, want), words = s => want.filter((k, i) => mine[i] === s).map(word), first = D.trims[0], more = t.p - first.p, price = n => usd(n);
    if (!want.length) return more ? `${price(more)} more than the ${first.n}, the cheapest one.` : `The cheapest ${D.short}.`;
    if (t === r.hit?.t) return `The cheapest ${D.short} ${r.all.some(o => o.t.p < t.p && o.got.includes('?') && !o.got.includes('n')) ? 'we can confirm ' : ''}with ${and(want.map(word))}.${r.extra ? ` The ${r.extra.t.n} starts at ${price(r.extra.t.p)}, but charges extra for ${and(want.filter((k, i) => r.extra.got[i] === 'o').map(word))}.` : ''}`;
    const no = words('n'), pays = words('o'), unsure = words('?'), said = [no.length && `doesn’t have ${and(no)}`, pays.length && `charges extra for ${and(pays)}`].filter(Boolean).join(' and '), close = !r.hit && t === r.near.t;
    return `${close ? no.length ? `No ${D.short} has all of that. This one comes closest.` : 'This one comes closest.' : ''} ${said ? `It ${said}.` : !unsure.length ? `It has ${want.length > 1 ? 'all of ' : ''}that, for ${price(t.p - r.hit.t.p)} more than the ${r.hit.t.n}.` : ''} ${unsure.length ? `Nobody has confirmed ${and(unsure)} on it yet.` : ''}`.trim();
  }
  const list = (l, n) => `<ul>${l.slice(0, n).map(s => `<li>${say(s)}</li>`).join('')}</ul>${l.length > n ? `<details><summary>${l.length - n} more</summary><ul>${l.slice(n).map(s => `<li>${say(s)}</li>`).join('')}</ul></details>` : ''}`;

  // month: what a trim costs a month, in words (Facts.months). root: the way to the site's other pages.
  function view(D, want, id, month, root) {
    const r = find(D, want), t = D.trims.find(t => t.i === id) || D.trims[0], first = D.trims[0], lines = k => t[k].map(i => D.says[i]), get = lines('get'), lose = lines('lose'), more = lines('more'), fold = (key, title, l, n) => l.length ? `<div data-fold="${key}"><h4 data-head>${say(title)}</h4><div class="rest">${list(l, n)}</div></div>` : '', on = `${root}showroom.html#${D.id}/features/${esc(t.i)}${want.length ? `/${want.join('.')}` : ''}`;
    const state = o => !want.length || o.got.every(s => s === 's') ? '' : o.got.includes('n') ? 'n' : o.got.includes('?') ? '?' : 'o', states = r.all.map(state);
    return {
      t, states: Object.fromEntries(r.all.map((o, i) => [o.t.i, states[i]])), key: [states.includes('o') && '+ Some of it costs extra.', states.includes('?') && '? Not all of it is confirmed.'].filter(Boolean).join(' '),
      say: `<p>${say(answer(D, r, t, want))}</p><h3>${say(t.n)}</h3><p class="y-cash"><b>${usd(t.p)}</b> before delivery, monthly cost ${month(t)}</p>${t.cab ? `<p class="y-soft">${say(`The rest of this page is about the ${t.cab[0]}, for ${usd(t.cab[1])}.`)}</p>` : ''}<p class="acts"><a class="btn main" href="${on}">See it on the car</a><a class="btn" href="#cost">What it costs to own</a></p>`,
      more: `${t === first ? fold('get', `In every ${D.short}`, lines('get'), 6) : fold('get', `You get, over the ${first.n}`, get, 6) + fold('lose', 'You give up', lose, 3)}${more.length ? `<p class="y-soft">Costs extra on this one: ${say(and(more.map(low)))}.</p>` : ''}`,
      go: `Monthly cost ${month(t)}. <a href="${on}">See it on the car</a> <a href="#cost">What it costs</a>`,
    };
  }

  // In the browser: the list of trims, the ticks and the answer beside them. The monthly cost counts the visitor's own numbers (js/sums.js).
  function open(D, root) {
    const $ = i => document.getElementById(i), box = $('which'), cost = $('cost'), car = t => ({ ...D.car, ...t.c, own: D.owns[t.c.own ?? 0] }), month = t => { const c = { ...car(t), price: t.p }; return F.months(F.month(c, F.forCar(sums ? sums.numbers : F.mine(), c))); }; let want = [], id = D.at, was = '', sums = null;
    const now = () => D.trims.find(t => t.i === id) || D.trims[0];
    function draw() {
      if (!box) return; const v = view(D, want, id, month, root), fresh = (el, html) => { if (el.dataset.v === html) return; const old = el.dataset.v; el.dataset.v = html; el.innerHTML = html; if (old && was !== v.t.i) { el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh'); } };
      for (const b of box.querySelectorAll('[data-want]')) b.setAttribute('aria-pressed', want.includes(b.dataset.want));
      fresh($('ySay'), v.say); fresh($('yMore'), v.more); $('yKey').textContent = v.key; was = v.t.i;
      for (const row of $('trimL').tBodies[0].rows) {
        // A row says on a phone, where it is folded, what its best trim costs: the one on show, or else the cheapest that has what was asked for.
        const l = [...row.querySelectorAll('[data-trim]')].map(b => { const t = D.trims.find(t => t.i === b.dataset.trim), s = v.states[t.i], on = t === v.t, i = b.querySelector('i'); b.setAttribute('aria-pressed', on); b.dataset.s = s; if (i) i.textContent = { o: '+', '?': '?' }[s] || ''; b.setAttribute('aria-label', `${t.n}, ${usd(t.p)}${{ n: ', does not have everything you picked', o: ', charges extra for some of it', '?': ', not all of it is confirmed' }[s] || ''}`); return { t, s, on }; });
        const mine = l.find(o => o.on), ok = ['', 'o', '?', 'n'].map(s => l.filter(o => o.s === s)).find(l => l.length), lowest = ok.reduce((a, b) => b.t.p < a.t.p ? b : a); row.classList.toggle('on', !!mine); row.classList.toggle('off', ok[0].s === 'n');
        const from = row.querySelector('.t-from'), go = row.querySelector('.t-go'); from.innerHTML = mine ? usd(mine.t.p) : `${ok.length > 1 ? '<i>from</i> ' : ''}${usd(lowest.t.p)}${{ o: '+', '?': '?' }[lowest.s] || ''}`; if (go) go.innerHTML = mine ? v.go : '';
      }
      document.dispatchEvent(new Event('folds'));
    }
    // Another trim: the list, the answer and the cost follow, and the address keeps it, so a copied link opens the same view.
    function use(to, part = 'which') { id = to; draw(); sums?.draw(); const t = now(), words = [...want, ...(want.length && find(D, want).hit?.t === t ? [] : [t.i])]; try { history.replaceState(history.state, '', `#${part}/${words.join('.')}`); } catch {} }
    if (cost) sums = Sums.open({ cars: () => [car(now())], own: D.own, trims: D.trims.map(t => [t.i, t.cab ? `${t.cab[0]}, ${usd(t.cab[1])}` : `${t.n}, ${usd(t.p)}`]), at: () => now().i, pick: to => use(to, 'cost') });
    box?.addEventListener('click', e => { const b = e.target.closest('button'), k = b?.dataset.want; if (k) { want = want.includes(k) ? want.filter(o => o !== k) : [...want, k]; const r = find(D, want); use((r.hit || r.near).t.i); } else if (b?.dataset.trim) hold(b, () => use(b.dataset.trim)); });
    document.addEventListener('numbers', draw);
    // `#which/awd.warm` ticks those wishes, `#which/us-ex-awd` and `#cost/us-ex-awd` name a trim. An address with a slash is no id on the page, so the page goes there itself.
    function asked() { const [part, words] = location.hash.slice(1).split('/'), at = words && ['which', 'cost', 'trims'].includes(part) && $(part); if (!at) return; const t = told(D, words); want = t.want; if (t.id) id = t.id; draw(); sums?.draw(); landOn(at); }
    addEventListener('hashchange', asked); draw(); asked();
    return { use, get trim() { return now(); } };
  }
  return { find, told, answer, view, open };
})();
