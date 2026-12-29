// The button that plays a story in one minute, of a car (js/minute.js) or of two (js/both.js). The player and its pictures load when someone wants to watch.
// A story has an address of its own, so Back closes it, and Back from a part of the page that it led to opens it again where you left it.
// files: the scripts it needs besides the player. ahead: what else it needs, asked for as early. open(from, left, turned): starts it. here: its address, as in #minute. away: the address of the page without it. to: goes to a part of the page. root: the way to the front page. Gives back what plays it.
const Film = (button, { files, ahead, open, here = () => '#minute', away = () => location.pathname + location.search, to = id => { location.hash = id; }, root = '../../' }) => {
  const add = (tag, o) => new Promise((yes, no) => document.head.append(Object.assign(document.createElement(tag), o, { onload: yes, onerror: no }))); let coming = null, film = null, own = false, turn = 0;
  const get = () => { ahead?.(); return coming ??= Promise.all([add('link', { rel: 'stylesheet', href: `${root}css/story.css` }), ...['story', ...files].map(f => add('script', { async: false, src: `${root}js/${f}.js` }))]).catch(e => { coming = null; throw e; }); };
  const left = id => { film = null; if (id) to(id); else if (own) history.back(); else history.replaceState(null, '', away()); own = false; button.focus({ preventScroll: true }); };
  // It may take a moment to come. Who has gone elsewhere by then doesn't get it any more.
  const play = async () => { const mine = ++turn, want = here(); button.setAttribute('aria-busy', 'true'); try { await get(); if (film || mine !== turn || location.hash !== want) return; const it = await open(history.state?.at || 0, left, at => history.replaceState({ at }, '')); if (mine !== turn || location.hash !== want) it?.shut(null, true); else film = it; } finally { if (mine === turn) button.removeAttribute('aria-busy'); } };
  for (const e of ['pointerenter', 'focus']) button.addEventListener(e, () => { get().catch(() => {}); });
  button.addEventListener('click', () => { if (location.hash !== here()) { history.pushState({ at: 0 }, '', here()); own = true; } play(); });
  addEventListener('popstate', () => { if (location.hash === here()) play(); else { turn++; button.removeAttribute('aria-busy'); if (film) { own = false; film.shut(null, true); film = null; } } }); if (location.hash === here()) play(); return play;
};
