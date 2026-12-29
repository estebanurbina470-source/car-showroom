// Looking around inside a car (tools/walk.mjs has the words, js/walk-view.js draws it). Dragging, a name, a dot and "Show me around" all lead to the same places, and the names and the words always say where you are.
// Its photographs come in one file, seat after seat, so the first one is there after a tenth of it. A blurred picture of it stands there until then.
// Walk.open({ see, names, say }, it, { root, start, told(place, dot), toured(running), over() }) gives { go(place), look(place, dot), out(), stop(), at, dot }. `see` is the box of the picture, `names` the row of buttons, `say` holds the words (.wk-one), `it` comes from tools/walk.mjs. A name can stand for two places. `over` gives what lies on the picture, such as the switch: no dot stays under it.
globalThis.Walk = (() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), pic = s => `data:image/webp;base64,${s}`, files = new Map();

  // The pictures of a file as they come in: 'img' and 'depth', place after place, then the close-ups, each under its number
  async function read(src, one) {
    const r = await fetch(src); if (!r.ok) throw new Error(`${src} ${r.status}`); let rest = '';
    const cut = () => { for (let m; (m = /"(\w+)"\s*:\s*"(?=[A-Za-z0-9+/]{300})/.exec(rest));) { const a = m.index + m[0].length, b = rest.indexOf('"', a); if (b < 0) { rest = rest.slice(m.index); return; } one(m[1], rest.slice(a, b)); rest = rest.slice(b + 1); } rest = rest.slice(-400); };
    if (!r.body?.getReader) { rest = await r.text(); cut(); return; }
    const from = r.body.getReader(), text = new TextDecoder(); for (;;) { const { done, value } = await from.read(); rest += done ? text.decode() : text.decode(value, { stream: true }); cut(); if (done) return; }
  }
  // Each file is fetched once, and once more after it didn't come. What isn't in it, or doesn't come, is said to whoever waits for it.
  function file(src, n) {
    if (files.has(src)) return files.get(src);
    const later = () => { const l = {}; l.is = new Promise((yes, no) => { l.yes = yes; l.no = no; }); l.is.catch(() => {}); return l; }, places = Array.from({ length: n }, () => ({ img: later(), depth: later() })), shots = new Map(), shot = k => { if (!shots.has(k)) shots.set(k, later()); if (ended) shots.get(k).no(ended); return shots.get(k); }; let i = -1, ended;
    const f = { places, shot: k => shot(k).is }, end = e => { ended = e; for (const l of [...places.flatMap(p => [p.img, p.depth]), ...shots.values()]) l.no(e); }; files.set(src, f);
    read(src, (k, s) => { if (k === 'img') places[++i]?.img.yes(s); else if (k === 'depth') places[i]?.depth.yes(s); else shot(k).yes(s); }).then(() => end(new Error(`not in ${src}`)), e => { files.delete(src); end(e); }); return f;
  }

  // Where a device can't draw it, the same photographs stand there one by one, with the same dots
  function flat(see, { places: P }, o) {
    const two = [0, 1].map(() => { const i = new Image(); i.className = 'wk-flat'; i.alt = ''; see.prepend(i); return i; }), N = P.length; let now = -1, turn = 0, tour = 0, from = null, over = false;
    const spot = (u, v) => { const w = see.clientWidth, h = see.clientHeight, k = Math.max(w / 4, h / 3); return [w / 2 + (u - .5) * 4 * k, h / 2 + (v - .5) * 3 * k]; }, dots = () => { if (now >= 0) o.paint(now, spot, true); };
    const go = async i => { const n = ++turn; try { const [a, b] = two; b.src = pic(await P[i].img); await b.decode(); if (n !== turn || over) return; b.classList.add('on'); a.classList.remove('on'); two.reverse(); now = i; see.classList.add('ready'); o.on(i); dots(); o.eye(P[i].pos[0], P[i].pos[2], P[i].head, 35); } catch (e) { if (n === turn && now < 0 && !over) o.lost(e); } };
    const halt = () => { if (tour) { clearInterval(tour); tour = 0; o.tour(false); } }, down = e => { if (!e.target.closest('button,a,.wk-near')) from = e.clientX; }, up = e => { const by = from == null ? 0 : e.clientX - from; from = null; if (Math.abs(by) > 36) { halt(); see.classList.add('used'); go((now + (by < 0 ? 1 : N - 1)) % N); } }, key = e => { const by = { ArrowLeft: N - 1, ArrowRight: 1 }[e.key]; if (by && e.target === see) { e.preventDefault(); halt(); go((now + by) % N); } };
    const on = [['pointerdown', down], ['pointerup', up], ['pointercancel', () => { from = null; }], ['keydown', key]]; for (const l of on) see.addEventListener(...l); const size = new ResizeObserver(dots); size.observe(see); go(o.start || 0);
    return { go: i => { halt(); go(i); }, tour() { let k = 0; tour = setInterval(() => { if (++k > N) halt(); else go((now + 1) % N); }, o.stay + 900); o.tour(true); }, halt, stop() { over = true; clearInterval(tour); size.disconnect(); for (const l of on) see.removeEventListener(...l); for (const i of two) i.remove(); see.classList.remove('ready', 'used'); } };
  }

  function open({ see, names, say }, it, { root = '', start = 0, told, toured, over } = {}) {
    const P = it.places, N = P.length, hint = see.querySelector('.wk-hint'), asks = hint?.textContent, play = names.querySelector('.wk-play'), rows = [...names.querySelectorAll('[data-i]')], ones = [...say.children], src = root + it.src;
    const add = (tag, name, html = '') => { const e = document.createElement(tag); e.className = name; e.innerHTML = html; see.append(e); return e; }, plan = add('div', 'wk-plan', walkCabin.plan(it.size, it.cab)), eye = plan.querySelector('.eye'), layer = add('div', 'wk-dots'); let at = start, dot = -1, near = null, room, touring = false, again = 0;
    const middle = b => { if (names.scrollWidth < names.clientWidth + 2) return; const a = names.getBoundingClientRect(), r = b.getBoundingClientRect(); names.scrollTo({ left: names.scrollLeft + r.left - a.left - (a.width - r.width) / 2, behavior: calm.matches ? 'instant' : 'smooth' }); };
    const tell = () => { const key = dot < 0 ? `${at}` : `${at}.${dot}`; for (const w of ones) w.classList.toggle('on', w.dataset.i === key); for (const b of rows) { const on = b.dataset.i.split(' ').includes(`${at}`); if (on && b.getAttribute('aria-pressed') !== 'true' && !touring) middle(b); b.setAttribute('aria-pressed', on); } told?.(at, dot); };

    // The dots stay on their things while you look around, and go while you walk. One that would lie under the switch comes down from under it, and one just above the picture waits at its edge until you look up. None lies on the small plan of the car either.
    let lids = [], lidAt; const free = (x, y, w, h) => {
      if (lidAt !== `${w} ${h}`) { lidAt = `${w} ${h}`; const s = see.getBoundingClientRect(); lids = [over?.(), plan].map(e => { const r = e?.getBoundingClientRect(); return r?.width && r.bottom > s.top && r.top < s.bottom && r.right > s.left && r.left < s.right ? [r.left - s.left - 16, r.right - s.left + 16, r.top - s.top < h / 2 ? r.bottom - s.top + 18 : r.top - s.top - 16, r.top - s.top < h / 2] : null; }).filter(Boolean); }
      for (const [a, b, edge, down] of lids) { const aside = Math.max(a - x, x - b, 0) / 28; if (aside < 1 && (down ? y < edge : y > edge)) y += (edge - y) * (1 - aside) ** 2 * (1 + 2 * aside); } return y;
    };
    const dots = P.map((p, i) => p.dots.map((d, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'wk-dot'; b.hidden = true; const s = document.createElement('span'); s.textContent = d.t; b.append(s); b.onclick = () => look(i, k); layer.append(b); return b; }));
    const paint = (i, spot, still) => { layer.classList.toggle('away', !still); if (!still) return; const w = see.clientWidth, h = see.clientHeight; dots.forEach((l, n) => l.forEach((b, k) => { const p = n === i && spot(P[i].dots[k].u, P[i].dots[k].v), in$ = !!p && p[0] > -6 && p[0] < w + 6 && p[1] > (P[i].dots[k].v < .08 ? -96 : -44) && p[1] < h + 6; b.hidden = !in$; if (in$) { const x = Math.min(w - 20, Math.max(20, p[0])), y = free(x, Math.min(h - 20, Math.max(20, p[1])), w, h); /* whole, also at the picture's edge */ b.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; b.classList.toggle('left', x > w * .62); } })); };

    // One thing up close. It grows out of its dot: first what the photograph of the seat has of it, then its own photograph.
    function look(i, k) {
      const d = P[i].dots[k], b = dots[i][k], f = document.createElement('figure'), [x, y] = b.hidden ? ['50%', '50%'] : b.style.translate.split(' '); room?.halt(); shut(true); dot = k; near = f; f.className = 'wk-near'; f.style.transformOrigin = `${x} ${y || x}`; f.style.setProperty('--u', `${d.u * 100}%`); f.style.setProperty('--v', `${d.v * 100}%`);
      f.innerHTML = '<button type="button" class="wk-x" aria-label="Close this close-up"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'; const put = (s, name, alt = '') => { const im = new Image(); im.className = name; im.alt = alt; im.src = pic(s); return im.decode().then(() => { if (near === f) { f.prepend(im); im.offsetWidth; im.classList.add('on'); } }); };
      const f$ = file(src, N); f$.places[i].img.is.then(s => { if (!f.querySelector('.real')) return put(s, 'far'); }).catch(() => {}); f$.shot(d.s).then(s => put(s, 'real', d.t)).then(() => f.append(f.querySelector('.real'), f.querySelector('.wk-x'))).catch(() => { if (near === f) shut(); });
      f.onclick = () => shut(); see.append(f); see.classList.add('close', 'used'); tell(); addEventListener('keydown', esc); f.querySelector('button').focus({ preventScroll: true });
    }
    const esc = e => { if (e.key === 'Escape' && near) { e.stopPropagation(); shut(); } };
    function shut(quiet) { if (!near) return; const f = near, b = dots[at]?.[dot]; near = null; dot = -1; removeEventListener('keydown', esc); see.classList.remove('close'); f.classList.add('gone'); setTimeout(() => f.remove(), 260); if (!quiet) { tell(); if (see.contains(document.activeElement) || document.activeElement === document.body) b?.focus({ preventScroll: true }); } }

    // Which of the places a name leads to: the nearest one, the way you walk
    const from = b => { const l = b.dataset.i.split(' ').map(Number), far = i => Math.min((i - at + N) % N, (at - i + N) % N); return l.sort((a, b) => far(a) - far(b))[0]; };
    const press = e => { const b = e.target.closest('button'); if (!b || !names.contains(b)) return; if (b === play) { if (!room) return; shut(true); see.classList.add('used'); touring ? room.halt() : room.tour(); return; } const i = from(b), was = near; shut(true); if (i === at && was) tell(); see.classList.add('used'); room?.go(i); }; names.addEventListener('click', press);

    function begin() {
      const f = file(src, N), it$ = { size: it.size, cab: it.cab, places: P.map((p, i) => ({ ...p, img: f.places[i].img.is, depth: f.places[i].depth.is })) }; see.classList.remove('lost'); if (hint) { hint.textContent = 'Loading the photos'; const wait = setInterval(() => { if (see.classList.contains('ready') || !see.isConnected && !room) { clearInterval(wait); hint.textContent = asks; } }, 120); }
      const o = { calm, start: at, greet: true, stay: calm.matches ? 4200 : 2400, paint, on: i => { if (i !== at) { shut(true); at = i; } tell(); },
        tour: on => { touring = on; play.setAttribute('aria-pressed', on); play.lastElementChild.textContent = on ? 'Stop' : 'Show me around'; if (on && names.scrollLeft) names.scrollTo({ left: 0, behavior: 'smooth' }); tell(); toured?.(on); },
        eye: (x, z, yaw, half) => { const a = half * Math.PI / 180, e = `${(17 * Math.sin(a)).toFixed(1)} ${(-17 * Math.cos(a)).toFixed(1)}`; eye.setAttribute('transform', `translate(${(x * 10).toFixed(1)} ${(z * 10).toFixed(1)}) rotate(${yaw.toFixed(1)})`); eye.firstElementChild.setAttribute('d', `M0 0L-${e}A17 17 0 0 1 ${e}Z`); },
        // The photographs didn't come: say so. The device took the drawing away: draw it again.
        lost: e => { room?.stop(); room = null; if (!e && again++ < 3) { begin(); return; } see.classList.add('lost'); } };
      room = walkCabin(see, it$, o) || flat(see, it$, o);
    }
    const again$ = see.querySelector('.wk-lost button'); again$.onclick = begin; begin(); tell();
    return { go(i) { shut(true); room?.go(i); }, look, out() { room?.halt(); shut(true); tell(); }, stop() { shut(true); room?.stop(); room = null; names.removeEventListener('click', press); again$.onclick = null; for (const e of [plan, layer]) e.remove(); }, get at() { return at; }, get dot() { return dot; }, get room() { return room; } };
  }
  // fetch: the photographs may come before the room is opened, as soon as someone reaches for the switch
  return { open, fetch: (src, places) => { file(src, places); } };
})();
