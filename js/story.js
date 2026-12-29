// A story: pictures on the whole screen, one idea each, that follow one another by themselves. js/minute.js tells one about a car ("The CR-V in one minute"), js/both.js one about two cars. css/story.css is the look, and js/film.js loads all of it when someone presses play.
// Each card has a script: where the camera looks, and what happens when. One clock runs it, the line on top, so one switch holds everything and a card can also start in its middle.
// Tap the right side to go on and the left side to go back, hold to pause. Who asked for less movement gets one still picture for each card and turns them by hand.
const Story = (() => {
  const $ = (s, o = document) => o.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)'), lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const make = (tag, name = '', html = '') => { const o = document.createElement(tag); if (name) o.className = name; o.innerHTML = html; return o; };
  const SOFT = 'cubic-bezier(.5,0,.2,1)', OUT = 'cubic-bezier(.23,1,.32,1)', ICON = { hold: '<path d="M7.5 5.5h3.2v13H7.5zM13.3 5.5h3.2v13h-3.2z"/>', play: '<path d="M8 5.2v13.6L19 12z"/>', again: '<path class="l" d="M6.2 8.2A7.2 7.2 0 1 1 4.8 12M6.4 3.9v4.6H11"/>', shut: '<path class="l" d="m6 6 12 12M18 6 6 18"/>', back: '<path class="l" d="m14.5 5.5-6.5 6.5 6.5 6.5"/>', on: '<path class="l" d="m9.5 5.5 6.5 6.5-6.5 6.5"/>' }, icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  const loaded = img => img.complete && img.naturalWidth ? Promise.resolve() : new Promise(r => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); });

  // title: what it is called. cards: for each card its name `k`, the words `small`, `h`, `p` and `note`, a link (`to`, `go`) and how long it stays (`ms`). more: writes what stands under the words instead of that link. names: the two cars, where it is about two.
  // stage: puts up the pictures with the tools it gets and gives back { PLAY: the script of each card, needs: the pictures a card waits for, hold: stops and starts what has a clock of its own, off: ends it }.
  // from: the card to begin with. leaves: called when it closes, with the part of the page to go to. turns: called with the number of each card.
  function open({ title, head = title, cards, more, names, stage }, from = 0, leaves, turns) {
    const film = make('dialog', 'j-film'), under = c => more?.(c) ?? (c.go ? `<p class="acts"><a class="btn" href="${c.to}">${c.go}</a></p>` : ''); film.setAttribute('aria-label', title); film.tabIndex = -1;
    film.innerHTML = `<div class="j-set"><div class="j-day"></div></div>${(names || []).map((n, i) => `<p class="j-who" aria-hidden="true"><span><i class="dot${i ? ' b' : ''}"></i>${n}</span> <b></b></p>`).join('')}<p class="j-tag" aria-hidden="true"></p>
<div class="j-say" aria-live="polite">${cards.map((c, i) => `<div class="j-one${c.long ? ' j-long' : ''}" data-i="${i}"><div><p class="j-small">${c.small || ''}</p><h2>${c.h}</h2></div><div><p class="j-p">${c.p}</p> ${under(c)}${c.note ? `<p class="j-note">${c.note}</p>` : ''}</div></div>`).join('')}</div>
<div class="j-bar"><div class="j-time" aria-hidden="true">${cards.map(() => '<i><b></b></i>').join('')}</div><p>${head}</p><button type="button" class="j-hold" aria-label="Pause">${icon('hold')}${icon('play')}${icon('again')}</button><button type="button" class="j-shut" aria-label="Close">${icon('shut')}</button></div>
<button type="button" class="j-back" aria-label="Back">${icon('back')}</button><button type="button" class="j-on" aria-label="Next">${icon('on')}</button>`;
    const set = $('.j-set', film), say = $('.j-say', film), bar = $('.j-bar', film), tag = $('.j-tag', film), who = [...film.querySelectorAll('.j-who')], ones = [...say.children], marks = [...film.querySelectorAll('.j-time b')], hold$ = $('.j-hold', film);

    // The pictures. Each stands in its own frame at the size where the car fills the free part of the screen, and the camera moves the frame.
    // `size`: the picture, `box`: where the car is in it, as shares: left, right, top, bottom. `cover`: it fills the screen like a photograph on a wall. `flat`: it is made of words and shapes and gets as large as there is room. `fill`: it takes all the room there is, and `lay` arranges what is in it. `keep`: it never goes under the words of a phone on its side.
    // With two cars `half` says whose picture it is (0 or 1), `who` the word beside its name, and `real` how long the car is, so that both can stand there at one scale. Each picture ends where its half does, but not a `bare` one, which has no ground of its own.
    const shots = {}, shot = (name, el, o) => { const s = shots[name] = { name, at: make('div', `j-shot j-${o.look || name}`), cam: make('div', 'j-cam'), el, z: 1, ...o }; s.cam.append(el); s.at.append(s.cam); set.append(s.at); return s; };

    // The free part of the screen: between the bar and the words, or beside the words on a phone that lies on its side.
    let free = [0, 0, 1, 1], W = 1, H = 1, side = false, tall = false, own = false, halves = [], i = -1; const mid = ([l, t, r, b]) => [(l + r) / 2, (t + b) / 2], room = s => { if (s.half == null) return free; const [l, t, r, b] = halves[s.half].free, [x, y] = s.clear || [0, 0]; return [l + x, t + y, r, b]; };
    // Two cars share it, one above the other (`tall`) or side by side. Above each stands its name, in the line of the two buttons, and `frame` is as far as its pictures may reach.
    const share = (top, up) => {
      const [l, , r, b] = free, t = side ? free[1] : top, h = b - t, pad = parseFloat(getComputedStyle(say).paddingLeft), g = up ? 0 : W * .012, edge = side ? Math.round(W * .27) : 0, end = side ? H : b + 64, cut = Math.round(t + h / 2); tall = up;
      halves = [0, 1].map(k => up ? { free: [l, t + h / 2 * k, r, t + h / 2 * (k + 1) - 2], frame: [edge, k ? cut : 0, W, k ? end : cut - 3] } : { free: [k ? W / 2 + g : l, t, k ? r : W / 2 - g, b], frame: [k ? W / 2 + 1.5 : 0, 0, k ? W : W / 2 - 1.5, end] });
      who.forEach((o, k) => { const { free: [L, T] } = halves[k]; o.style.left = `${side ? L + 4 : k && !up ? L + W * .012 : pad}px`; o.style.top = `${T}px`; });
    };
    // A name with the word about its car: how far it reaches, how high it is and whether it fits. A long one takes two lines or three, so that it stays clear of the other name and of the two buttons.
    const called = (k, text, plate) => { const o = who[k], b = o.lastElementChild, end = tall && k ? W - 14 : tall || k ? hold$.offsetLeft - 2 : W / 2 - 8, out = () => o.offsetLeft + o.offsetWidth > end; b.innerHTML = text || ''; o.classList.toggle('j-plate', !!plate); o.classList.remove('j-tall'); if (out()) { o.style.setProperty('--wide', `${end - o.offsetLeft - (plate ? 22 : 0)}px`); o.classList.add('j-tall'); } return [o.offsetLeft + o.offsetWidth, o.offsetHeight, !out() && b.scrollWidth < b.offsetWidth + 2]; };
    // What a picture leaves free for its name, on its left and above it, and how wide that lets the car be. It stands below the name, or beside it where that makes it larger. Where the name ends before the roof begins, a photograph of a car that looks to the left moves up beside it. The buttons stay clear in every case.
    const beside = (s, span = s.box ? (s.box[1] - s.box[0]) * s.size[0] / s.size[1] / (s.box[3] - s.box[2]) : 2.1) => {
      const [end, high, fits] = called(s.half, s.who, s.cover), [l, t, r, b] = halves[s.half].free, tight = s.half && tall ? 12 : Math.max(12, 50 - t), wide = (w, h) => Math.min(w * .96, h * .9 * span), low = wide(r - l, b - t - high - 6), next = tall ? wide(r - end - 10, b - t - tight) : 0, full = wide(r - l, b - t - tight);
      if (s.cover) return [0, 0, fits ? 1e4 : 0]; if (s.tuck && end < (l + r) / 2 - full * .14) return [0, Math.min(tight, high + 6), full]; return next > low ? [end + 10 - l, tight, next] : [0, high + 6, fits ? low : 0];
    };
    // What stands beside the names of two cars: a value for each, or nothing at all.
    const tell = c => who.forEach((o, k) => { if (c.who) called(k, c.who[k], c.plate); o.classList.toggle('on', !!c.who); });
    const place = () => {
      W = film.clientWidth; H = film.clientHeight; side = say.offsetLeft + say.offsetWidth < W * .62; const top = bar.offsetHeight, line = top - (W < 761 ? 45 : 36), all = Object.values(shots), pairs = [], two = all.filter(s => s.half != null), mate = s => two.find(o => o !== s && o.look === s.look) || s; free = side ? [say.offsetLeft + say.offsetWidth + 8, top * .55, W - 14, H - 14] : [W * .03, top, W * .97, say.offsetTop - 6]; film.classList.toggle('j-side', side);
      // Two cars keep one arrangement for the whole story: the one in which every name fits and the smallest car comes out larger. On a phone each card then uses all the room its own words leave.
      if (names) {
        const size = up => { share(line, up); return Math.min(...two.map(s => beside(s, 2.1)[2])); }, flat = side ? 0 : size(false), up = size(true) >= flat; own = !side && W < 761; if (own && i >= 0) { free[3] = say.offsetTop + ones[i].offsetTop - 6; all.splice(0, all.length, ...needs(cards[i])); } share(line, up);
        for (const s of two) s.own = beside(s); for (const s of two) s.clear = [0, 1].map(n => Math.max(s.own[n], mate(s).own[n])); if (i >= 0) tell(cards[i]);
      }
      film.style.setProperty('--words', `${H - free[3]}px`);
      for (const s of all) {
        const [l$, t$, r$, b$] = room(s), w = r$ - l$, h = b$ - t$, [cx, cy] = mid(room(s)), half = halves[s.half]; if (half && !s.bare) s.at.style.clipPath = `inset(${half.frame[1]}px ${W - half.frame[2]}px ${Math.max(0, H - half.frame[3])}px ${half.frame[0]}px)`;
        // The column of costs becomes as tall as there is room, and its list as tight. Only then does it get smaller.
        if (s.flat) { const fig = s.el.firstChild, set$ = (k, v) => fig.style.setProperty(k, `${v}px`), reach = parseFloat($('.m-in', fig).style.getPropertyValue('--reach')) || 1; s.el.style.width = `${Math.min(w * .94, 860)}px`; set$('--full', 200); const rest = fig.offsetHeight - 200 * reach, full = lim((h * .96 - rest) / reach, 70, 320), gap = lim((full * reach + rest) / 6.8, 22, 44); set$('--full', full); set$('--gap', gap); s.el.classList.toggle('j-low', gap < 38); s.fit = Math.min(1, h / (s.el.offsetHeight || h)); s.x = cx - s.el.offsetWidth / 2; s.y = cy - s.el.offsetHeight / 2; s.w = s.el.offsetWidth; s.h = s.el.offsetHeight; }
        else if (s.fill) { const x = half ? s.clear[0] || (side && s.keep) ? l$ : half.frame[0] : side ? l$ : 0; s.x = x; s.y = t$; s.w = (half ? half.frame[2] : W) - x; s.h = h; s.fit = 1; }
        else if (s.cover) { const r = s.size[0] / s.size[1], down = side ? H : Math.min(H, free[3] + 64), [L, T, R, B] = s.frame = half ? half.frame : [free[0] > W * .25 ? W * .27 : 0, 0, W, side ? H : free[3] - 22]; s.w = half ? Math.max(R - L, (B - T) * r) : Math.max(W, down * r); s.h = s.w / r; s.x = half ? (L + R - s.w) / 2 : (W - s.w) / 2; s.y = T; s.fit = 1; }
        else { const [l, r, t, b] = s.box, k = s.size[0] / s.size[1], span = (r - l) * k / (b - t), wide = Math.min(w * .96, h * .9 * span); s.w = wide / (r - l); if (half) pairs.push(s); }
      }
      // Two cars of one card keep one scale. Side by side their wheels stand at one height.
      for (const s of pairs) { const [l, r] = s.box, m = pairs.find(o => o !== s && o.look === s.look), px = o => o.w * (o.box[1] - o.box[0]) / o.real; s.k = m ? Math.min(px(s), px(m)) : px(s); }
      for (const s of pairs) s.w = s.k * s.real / (s.box[1] - s.box[0]);
      for (const s of all) {
        if (!s.flat && !s.fill && !s.cover) { const [l, r, t, b] = s.box, [cx, cy] = mid(room(s)), m = !tall && pairs.includes(s) && pairs.find(o => o !== s && o.look === s.look), high = o => (o.box[3] - o.box[2]) * o.w * o.size[1] / o.size[0]; s.h = s.w * s.size[1] / s.size[0]; s.x = cx - (l + r) / 2 * s.w; s.y = m ? cy + Math.max(high(s), high(m)) / 2 - b * s.h : cy - (t + b) / 2 * s.h; s.fit = 1; }
        s.el.style.cssText += `;left:${s.x}px;top:${s.y}px${s.flat ? '' : `;width:${s.w}px;height:${s.h}px`}`; s.lay?.();
      }
    };

    // Where the camera stands: z closer, looking at a point of the picture. A photograph that covers the screen never shows its edge.
    const look = (s, z = 1, [x, y] = s.flat || s.cover || s.fill ? [.5, .5] : [(s.box[0] + s.box[1]) / 2, (s.box[2] + s.box[3]) / 2], [mx, my] = [0, 0], low = 0) => { z *= s.fit; let [cx, cy] = mid(room(s)); if (!s.flat && !s.cover) cy = s.y + (s.fill ? .5 : (s.box[2] + s.box[3]) / 2) * s.h; let X = cx + mx * W - z * (s.x + x * s.w), Y = cy + my * H - z * (s.y + y * s.h); if (s.fill) X = s.x + s.w / 2 + mx * W - z * (s.x + x * s.w); if (s.cover) { /* beside the words its left edge may come in as far as they hide it */ const [L, T, R, B] = s.frame; X = lim(X, R - z * (s.x + s.w), L - z * s.x); Y = lim(Y, B - z * (s.y + s.h), T - z * s.y); if (low) Y = Math.min(Y, room(s)[3] - (s.half == null ? 58 : 18) - z * (s.y + low * s.h)); } return `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) scale(${z.toFixed(4)})`; };
    // The camera that has all of this in view: left, right, top and bottom, as shares of the picture. foot: how much of the free part something else takes at its lower edge.
    const whole = (s, [l, r, t, b], foot = 0) => look(s, Math.min((free[2] - free[0]) / (r - l) / s.w, (free[3] - free[1] - foot) * .94 / (b - t) / s.h), [(l + r) / 2, (t + b) / 2], [0, -foot / 2 / H]);
    let moves = [], cues = [], now = 0, clock = null, held = false, over = false, raf = 0, last = null, each = null;
    // Every animation of a card starts at a moment of its clock (`now`), so that it can be moved to any other moment.
    const run = (el, frames, o) => { const a = el.animate(frames, { fill: 'both', ...o, ...(calm.matches && { duration: 1, delay: 0 }) }); a.born = now; moves.push(a); if (held) a.pause(); return a; };
    const cam = (s, to, ms, easing = SOFT, start) => { const was = start || getComputedStyle(s.cam).transform; for (const a of s.cam.getAnimations()) { a.cancel(); moves = moves.filter(o => o !== a); } if (calm.matches || !ms) { s.cam.style.transform = to; return; } s.cam.style.transform = to; run(s.cam, [{ transform: was === 'none' ? look(s) : was }, { transform: to }], { duration: ms, easing }); };
    // cue: something happens at a moment. every: something is drawn anew all the time, from the moment it is given.
    const cue = (at, fn) => cues.push({ at, fn }), every = fn => { each = fn; }, name = (t, tone = '') => { tag.textContent = t || ''; tag.className = `j-tag ${tone}${t ? ' on' : ''}`; };
    // Shows one picture, or one for each car. True when it was not on the screen before, so the camera may jump.
    const show = (n, day) => { const l = [n].flat(), fresh = last !== l.join(); for (const s of Object.values(shots)) s.at.classList.toggle('on', l.includes(s.name)); film.classList.toggle('night', !day); last = l.join(); return fresh; };
    const { PLAY, needs, ...it } = stage({ $, make, loaded, lim, calm, SOFT, OUT, film, shots, shot, look, whole, run, cam, cue, every, name, show, get to() { return hold$.offsetLeft; }, get W() { return W; }, get H() { return H; }, get tall() { return tall; } });

    // One card. at: the moment it starts from.
    const tick = t => { while (cues.length && cues[0].at <= t) { const c = cues.shift(); now = c.at; c.fn(); } }, loop = () => { raf = 0; if (!clock || held) return; const t = clock.currentTime || 0; tick(t); each?.(t); raf = requestAnimationFrame(loop); };
    async function go(n) {
      if (n < 0) n = 0; if (n >= cards.length) return; const c = cards[n], T = c.ms || 7000; i = n; over = false; turns?.(n); clock?.cancel(); clock = each = null; for (const a of moves) if (a.effect.target.className !== 'j-cam') a.cancel(); moves = moves.filter(a => a.effect.target.className === 'j-cam'); cues = []; now = 0; name();
      ones.forEach((o, k) => { o.classList.toggle('on', k === n); o.inert = k !== n; }); marks.forEach((o, k) => { o.style.transform = `scaleX(${k < n || (calm.matches && k === n) ? 1 : 0})`; }); film.dataset.k = c.k; paint();
      const l = needs(c); if (l.some(s => s.ready)) { film.classList.add('j-wait'); await Promise.race([Promise.all(l.flatMap(s => [s.ready, s.also?.(c)])), new Promise(r => setTimeout(r, 9000))]); if (i !== n || !film.isConnected) return; film.classList.remove('j-wait'); if (l.some(s => !s.set)) { for (const s of l) s.set = true; place(); } } if (own) place();
      tell(c); PLAY[c.k](c, T); cues.sort((a, b) => a.at - b.at); if (calm.matches) { tick(1e9); each?.(T); return; }
      clock = marks[n].animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: T, fill: 'both' }); clock.onfinish = () => { tick(1e9); each?.(T); if (n < cards.length - 1) go(n + 1); else { over = true; paint(); } }; if (held) clock.pause(); else raf ||= requestAnimationFrame(loop);
    }
    const paint = () => { film.classList.toggle('j-held', held); film.classList.toggle('j-over', over || (calm.matches && i === cards.length - 1)); hold$.setAttribute('aria-label', over ? 'Watch again' : held ? 'Play' : 'Pause'); };
    const hold = on => { if (over || calm.matches) return; held = on; for (const a of [...moves, clock]) if (a) { if (on) a.pause(); else if (a.playState === 'paused') a.play(); } it.hold?.(on); if (!on) raf ||= requestAnimationFrame(loop); paint(); };
    // For the tests: a card at a moment of its own
    const seek = t => { hold(true); tick(t); for (const a of moves) a.currentTime = Math.max(0, t - a.born); if (clock) clock.currentTime = t; each?.(t); };

    const shut = (to, quiet) => { if (!film.isConnected) return; clock?.cancel(); clock = null; it.off?.(); film.close(); film.remove(); document.documentElement.style.overflow = ''; removeEventListener('resize', fit); document.removeEventListener('visibilitychange', hide); if (!quiet) leaves?.(to); };
    let wait = 0; const fit = () => { clearTimeout(wait); wait = setTimeout(() => { place(); for (const s of Object.values(shots)) if (s.at.classList.contains('on')) cam(s, look(s), 0); it.fit?.(); }, 60); }, hide = () => { if (document.hidden && !held) { hold(true); hide.mine = true; } else if (!document.hidden && hide.mine) { hide.mine = false; hold(false); } };
    // A tap turns the card, a longer press only holds it, a swipe turns it too.
    let down = null; film.addEventListener('pointerdown', e => { if (e.button || e.target.closest(e.pointerType === 'mouse' ? 'a,button,.j-say' : 'a,button')) return; down = { x: e.clientX, y: e.clientY, was: held, t: performance.now() }; if (!held) hold(true); });
    const up = e => { if (!down) return; const { x, y, was, t } = down, by = e.clientX - x; down = null; const swipe = Math.abs(by) > 44 && Math.abs(by) > Math.abs(e.clientY - y), tap = Math.abs(by) < 12 && Math.abs(e.clientY - y) < 12 && performance.now() - t < 320; if (!was) hold(false); if (e.type === 'pointercancel') return; if (swipe) go(i - Math.sign(by)); else if (tap) go(e.clientX < W * .33 ? i - 1 : i + 1); }; film.addEventListener('pointerup', up); film.addEventListener('pointercancel', up);
    film.addEventListener('click', e => { const b = e.target.closest('button,a'); if (!b) return; if (b.matches('.j-shut')) shut(); else if (b.matches('.j-back')) go(i - 1); else if (b.matches('.j-on')) go(i + 1); else if (b === hold$) { if (over || (calm.matches && i === cards.length - 1)) go(0); else hold(!held); } else if (b.matches('a[href^="#"]')) { e.preventDefault(); shut(b.hash); } });
    film.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1); else if (e.key === ' ' && !e.target.closest('a,button')) { e.preventDefault(); hold(!held); } }); film.addEventListener('cancel', e => { e.preventDefault(); shut(); });
    document.body.append(film); document.documentElement.style.overflow = 'hidden'; film.showModal(); film.focus({ preventScroll: true }); place(); addEventListener('resize', fit); document.addEventListener('visibilitychange', hide); go(Math.max(0, typeof from === 'string' ? cards.findIndex(c => c.k === from) : from));
    return Story.now = { film, cards, go, hold, seek, shut, get at() { return i; }, get car() { return it.car?.(); } };
  }
  return { open, now: null };
})();
