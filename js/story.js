// "The CR-V in one minute": cards that play one after the other over the pictures of a car's page. tools/story.mjs has the words, css/story.css the look, and js/sheet.js loads both when someone presses play.
// Nothing is drawn twice. The photographs, the cabin with its rings, the glass car with its road, the areas its helpers watch, the red part and the turntable are copies of what the page below shows.
// Each card has a script: where the camera looks, and what happens when. One clock runs it, the line on top, so one switch holds everything and a card can also start in its middle.
// Tap the right side to go on and the left side to go back, hold to pause. Who asked for less movement gets one still picture for each card and turns them by hand.
const Story = (() => {
  const $ = (s, o = document) => o.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)'), root = '../../', lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const make = (tag, name = '', html = '') => { const o = document.createElement(tag); if (name) o.className = name; o.innerHTML = html; return o; };
  const SOFT = 'cubic-bezier(.5,0,.2,1)', OUT = 'cubic-bezier(.23,1,.32,1)', ICON = { hold: '<path d="M7.5 5.5h3.2v13H7.5zM13.3 5.5h3.2v13h-3.2z"/>', play: '<path d="M8 5.2v13.6L19 12z"/>', again: '<path class="l" d="M6.2 8.2A7.2 7.2 0 1 1 4.8 12M6.4 3.9v4.6H11"/>', shut: '<path class="l" d="m6 6 12 12M18 6 6 18"/>', back: '<path class="l" d="m14.5 5.5-6.5 6.5 6.5 6.5"/>', on: '<path class="l" d="m9.5 5.5 6.5 6.5-6.5 6.5"/>' }, icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

  // from: the card to begin with. leaves: called when it closes, with the part of the page to go to. turns: called with the number of each card.
  function open(from = 0, leaves, turns) {
    const D = JSON.parse($('#minute').textContent), { cards } = D, title = `The ${D.name} in one minute`, card = k => cards.find(c => c.k === k), film = make('dialog', 'j-film'); film.setAttribute('aria-label', title); film.tabIndex = -1; const head = title.length > 28 ? title.slice(4) : title;

    // The words. What it costs is read from the page, where it may already be in the visitor's own numbers.
    const cost = card('cost'), parts = [...document.querySelectorAll('#ownL .m-in li')].map(li => [(li.querySelector('summary,.none')?.firstChild.textContent || '').split(',')[0].trim(), +(li.querySelector('b')?.textContent || '').replace(/\D/g, ''), !!li.querySelector('small')]).filter(p => p[1]).sort((a, b) => b[1] - a[1]).slice(0, 2), guess = parts.length > 1 && parts.every(p => p[2]);
    if (cost) { cost.h = $('#ownH').textContent; cost.p = `${$('#ownP').textContent}${parts.length > 1 ? ` ${parts[0][0]} and ${parts[1][0].toLowerCase()} are the largest parts${guess ? ', and both are estimates' : ''}.` : ''}`; }
    film.innerHTML = `<div class="j-set"><div class="j-day"></div></div><p class="j-tag" aria-hidden="true"></p>
<div class="j-say" aria-live="polite">${cards.map((c, i) => `<div class="j-one" data-i="${i}"><div><p class="j-small">${c.small || ''}${c.price ? `, <b>${c.price}</b> before delivery and tax` : ''}</p><h2>${c.h}</h2></div><div><p class="j-p">${c.p}</p>${c.k === 'pick' ? `<p class="acts"><a class="btn main" href="${$('.c-buy .btn.main').getAttribute('href')}">Walk around it</a>${$('#which') ? '<a class="btn" href="#which">Find your trim</a>' : ''}</p>` : c.go ? `<p class="acts"><a class="btn" href="${c.to}">${c.go}</a></p>` : ''}${c.note ? `<p class="j-note">${c.note}</p>` : ''}</div></div>`).join('')}</div>
<div class="j-bar"><div class="j-time" aria-hidden="true">${cards.map(() => '<i><b></b></i>').join('')}</div><p>${head}</p><button type="button" class="j-hold" aria-label="Pause">${icon('hold')}${icon('play')}${icon('again')}</button><button type="button" class="j-shut" aria-label="Close">${icon('shut')}</button></div>
<button type="button" class="j-back" aria-label="Back">${icon('back')}</button><button type="button" class="j-on" aria-label="Next">${icon('on')}</button>`;
    const set = $('.j-set', film), say = $('.j-say', film), bar = $('.j-bar', film), tag = $('.j-tag', film), ones = [...say.children], marks = [...film.querySelectorAll('.j-time b')], hold$ = $('.j-hold', film);

    // The pictures. Each stands in its own frame at the size where the car fills the free part of the screen, and the camera moves the frame.
    // `size`: the picture, `box`: where the car is in it, as shares: left, right, top, bottom.
    const shots = {}, shot = (name, el, o) => { const s = shots[name] = { name, at: make('div', `j-shot j-${name}`), cam: make('div', 'j-cam'), el, z: 1, ...o }; s.cam.append(el); s.at.append(s.cam); set.append(s.at); return s; };
    const loaded = img => img.complete && img.naturalWidth ? Promise.resolve() : new Promise(r => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); });
    { const img = $('.c-top .c-pic img').cloneNode(); img.sizes = '(max-width:760px) 130vw, 90vw'; img.alt = ''; shot('front', img, { size: [1100, 630], box: D.front, ready: loaded(img) }); }
    if ($('#cabin .q-see')) { const see = $('#cabin .q-see').cloneNode(true), img = $('img', see); img.loading = 'eager'; for (const o of see.querySelectorAll('.on,.hint')) o.classList.remove('on', 'hint'); shot('cabin', see, { size: [1500, 1000], box: [0, 1, 0, 1], cover: true, ready: loaded(img), spot: id => { const o = $(`circle[data-i=${id}]`, see); return o && ['cx', 'cy'].map((k, i) => o.getAttribute(k) / [1500, 1000][i]); } }); }
    const from$ = $('#works .i-works') || $('#works'), glass = make('div', 'i-works j-works'), see = $('.i-see', from$).cloneNode(true), dark = $('.i-pic img', see); for (const o of see.querySelectorAll('canvas,.i-rim,.i-glow,.i-heat')) o.remove(); see.className = 'i-see'; $('.i-pic', see).className = 'i-pic'; dark.loading = 'eager'; glass.append(see, $('.i-route', from$).cloneNode(true));
    shot('glass', glass, { size: [1680, 1000], box: D.line, ready: loaded(dark), spot: id => { const o = $(`circle[data-i=${id}]`, see); return o && [o.getAttribute('cx') / 1680, o.getAttribute('cy') / 1000]; } });
    let car = null; // the glass car, once it is on the screen (js/works.js)

    // What its helpers watch and the part owners write about are drawn for the light see-through car. `map` lays them on the glass one.
    const [sx, sy, dx, dy] = D.map, safe = card('safe'), said = card('said'), fans = $('#safety .w-car svg'), svg = 'http://www.w3.org/2000/svg';
    if (fans && safe.watch?.length) { const o = document.createElementNS(svg, 'svg'), g = document.createElementNS(svg, 'g'); o.setAttribute('viewBox', '0 0 1680 1000'); o.setAttribute('class', 'j-fans'); g.setAttribute('transform', `matrix(${sx} 0 0 ${sy} ${dx} ${dy})`); for (const [k] of safe.watch) { const a = fans.querySelector(`[data-w=${k}]`)?.cloneNode(true); if (a) { a.setAttribute('class', ''); g.append(a); } } o.append(g); see.append(o); }
    if (said?.lit) { const [x, y, w, h, X, Y] = said.lit, img = new Image(), red = make('canvas', 'j-red'); img.src = $('.w-car img, .o-car img')?.src || `${root}pictures/parts/${D.id}.webp`; red.style.cssText = `left:${(x * sx + dx) / 16.8}%;top:${(y * sy + dy) / 10}%;width:${w * sx / 16.8}%;height:${h * sy / 10}%`; see.append(red); shots.glass.red = loaded(img).then(() => { const k = img.naturalWidth / 1680; red.width = w * k; red.height = h * k; red.getContext('2d').drawImage(img, X * k, Y * k, w * k, h * k, 0, 0, red.width, red.height); }); }

    // Its back, with a family's things behind it. Where the car stands in that photograph is read from the picture itself.
    if (card('room')) {
      const back = !!D.tail, [half, side] = D.tail || [-1, 1], el = make('div', 'j-tail'), pic = make('div'), img = back ? new Image() : $('img', shots.front.at).cloneNode(), bags = make('div', `j-bags${side > 0 ? ' right' : ''}`, '<i></i><b></b>'); if (back) img.src = `${root}pictures/cars/more/${D.id}.webp`; img.alt = ''; if (half >= 0) pic.dataset.half = half; pic.append(img); el.append(pic, bags);
      const s = shot('back', el, { size: back ? [1600, 1067] : [1100, 630], box: back ? [.16, .76, .18, .64] : D.front }); s.ready = loaded(img).then(() => { if (back && img.naturalWidth) { const w = 160, h = 107, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true }), H = half >= 0 ? img.naturalHeight / 2 : img.naturalHeight; g.drawImage(img, 0, Math.max(0, half) * H, img.naturalWidth, H, 0, 0, w, h); const a = g.getImageData(0, 0, w, h).data, xs = [], ys = []; for (let i = 0; i < w * h; i++) if (a[i * 4 + 3] > 236) { xs.push(i % w); ys.push(i / w | 0); } if (xs.length) { xs.sort((p, q) => p - q); const at = (l, k) => l[Math.floor(k * (l.length - 1))]; s.box = [at(xs, .002) / w, (at(xs, .998) + 1) / w, at(ys, .002) / h, (at(ys, .998) + 1) / h]; } }
        // As large as they are beside a car of this height, standing a step behind its tail. Then the camera has to show both.
        const [l, r, t, b] = s.box, wide = (back ? 101 : 84) * (b - t) / D.tall * s.size[1] / s.size[0], x = !back ? r - wide * .42 : side > 0 ? r + .01 - wide : l - .01, y = b + (b - t) * (back ? .16 : .02); bags.style.cssText = `left:${x * 100}%;width:${wide * 100}%;bottom:${(1 - y) * 100}%`; s.box = [Math.min(l, x + wide * .05), Math.max(r, x + wide * .95), t, y - .01]; });
    }
    if (cost) { const el = make('div', 'm-two j-turn'); el.append($('#ownL').cloneNode(true)); el.firstChild.removeAttribute('id'); for (const o of el.querySelectorAll('[id],[hidden]')) { o.removeAttribute('id'); o.hidden = false; } for (const o of el.querySelectorAll('summary')) o.tabIndex = -1; const img = $('.m-car>img', el); if (img) img.loading = 'eager'; shot('cost', el, { flat: true, ready: img ? loaded(img) : Promise.resolve() }); }

    // The free part of the screen: between the bar and the words, or beside the words on a phone that lies on its side.
    let free = [0, 0, 1, 1], W = 1, H = 1; const mid = () => [(free[0] + free[2]) / 2, (free[1] + free[3]) / 2];
    const place = () => {
      W = film.clientWidth; H = film.clientHeight; const side = say.offsetLeft + say.offsetWidth < W * .62, top = bar.offsetHeight; free = side ? [say.offsetLeft + say.offsetWidth + 8, top * .55, W - 14, H - 14] : [W * .03, top, W * .97, say.offsetTop - 6]; const w = free[2] - free[0], h = free[3] - free[1], [cx, cy] = mid(); film.style.setProperty('--foot', `${H - free[3]}px`); film.classList.toggle('j-side', side);
      for (const s of Object.values(shots)) {
        // The column of costs becomes as tall as there is room, and its list as tight. Only then does it get smaller.
        if (s.flat) { const fig = s.el.firstChild, set$ = (k, v) => fig.style.setProperty(k, `${v}px`), reach = parseFloat($('.m-in', fig).style.getPropertyValue('--reach')) || 1; s.el.style.width = `${Math.min(w * .94, 860)}px`; set$('--full', 200); const rest = fig.offsetHeight - 200 * reach, full = lim((h * .96 - rest) / reach, 70, 320), gap = lim((full * reach + rest) / 6.8, 22, 44); set$('--full', full); set$('--gap', gap); s.el.classList.toggle('j-low', gap < 38); s.fit = Math.min(1, h / (s.el.offsetHeight || h)); s.x = cx - s.el.offsetWidth / 2; s.y = cy - s.el.offsetHeight / 2; s.w = s.el.offsetWidth; s.h = s.el.offsetHeight; }
        else if (s.cover) { const r = s.size[0] / s.size[1], down = side ? H : Math.min(H, free[3] + 64); s.down = side ? H : free[3] - 22; s.w = Math.max(W, down * r); s.h = s.w / r; s.x = (W - s.w) / 2; s.y = 0; s.fit = 1; }
        else { const [l, r, t, b] = s.box, k = s.size[0] / s.size[1], span = (r - l) * k / (b - t), wide = Math.min(w * .96, h * .9 * span); s.w = wide / (r - l); s.h = s.w / k; s.x = cx - (l + r) / 2 * s.w; s.y = cy - (t + b) / 2 * s.h; s.fit = 1; }
        s.el.style.cssText += `;left:${s.x}px;top:${s.y}px${s.flat ? '' : `;width:${s.w}px;height:${s.h}px`}`;
      }
    };

    // Where the camera stands: z closer, looking at a point of the picture. A photograph that covers the screen never shows its edge.
    const look = (s, z = 1, [x, y] = s.flat || s.cover ? [.5, .5] : [(s.box[0] + s.box[1]) / 2, (s.box[2] + s.box[3]) / 2], [mx, my] = [0, 0], low = 0) => { z *= s.fit; const [cx, cy] = mid(); let X = cx + mx * W - z * (s.x + x * s.w), Y = cy + my * H - z * (s.y + y * s.h); if (s.cover) { /* beside the words its left edge may come in as far as they hide it */ X = lim(X, W - z * (s.x + s.w), -z * s.x + (free[0] > W * .25 ? W * .27 : 0)); Y = lim(Y, s.down - z * (s.y + s.h), -z * s.y); if (low) Y = Math.min(Y, free[3] - 58 - z * (s.y + low * s.h)); } return `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) scale(${z.toFixed(4)})`; };
    // The camera that has all of this in view: left, right, top and bottom, as shares of the picture. foot: how much of the free part something else takes at its lower edge.
    const whole = (s, [l, r, t, b], foot = 0) => look(s, Math.min((free[2] - free[0]) / (r - l) / s.w, (free[3] - free[1] - foot) * .94 / (b - t) / s.h), [(l + r) / 2, (t + b) / 2], [0, -foot / 2 / H]);
    let moves = [], cues = [], now = 0, clock = null, i = -1, held = false, over = false, raf = 0, last = null;
    // Every animation of a card starts at a moment of its clock (`now`), so that it can be moved to any other moment.
    const run = (el, frames, o) => { const a = el.animate(frames, { fill: 'both', ...o, ...(calm.matches && { duration: 1, delay: 0 }) }); a.born = now; moves.push(a); if (held) a.pause(); return a; };
    const cam = (s, to, ms, easing = SOFT, start) => { const was = start || getComputedStyle(s.cam).transform; for (const a of s.cam.getAnimations()) { a.cancel(); moves = moves.filter(o => o !== a); } if (calm.matches || !ms) { s.cam.style.transform = to; return; } s.cam.style.transform = to; run(s.cam, [{ transform: was === 'none' ? look(s) : was }, { transform: to }], { duration: ms, easing }); };
    const cue = (at, fn) => cues.push({ at, fn }), name = (t, tone = '') => { tag.textContent = t || ''; tag.className = `j-tag ${tone}${t ? ' on' : ''}`; };
    // Shows one picture. True when it was not on the screen before, so the camera may jump.
    const show = (n, day) => { const fresh = last !== n; for (const s of Object.values(shots)) s.at.classList.toggle('on', s.name === n); film.classList.toggle('night', !day); last = n; return fresh; };
    // The part that is lit, with what it is: both from the answers under the glass car on the page
    const called = id => { const h = $(`.i-one[data-i=${id}] h3`, from$), a = h?.querySelector('small')?.textContent.trim(), b = h?.lastChild.textContent.trim().replace(/; (.+) optional$/, ' or $1'); return !a ? $(`button[data-i=${id}]`, see).textContent : b && id !== 'wheels' ? `${a}: ${/^[A-Z][a-z]/.test(b) ? b[0].toLowerCase() + b.slice(1) : b}` : a; };
    const pick = id => { if (!car) car = Works.open([glass]); car.pick(id); glass.classList.add('run'); }, bare = () => { for (const o of see.querySelectorAll('.j-fans [data-w],.j-red')) o.classList.remove('on'); };

    const PLAY = {
      top(c, T) { const s = shots.front; show('front', true); cam(s, look(s), T, OUT, look(s, 1.16, undefined, [.05, 0])); },
      inside(c, T) { sit(c, T, c.rings); },
      power(c, T) {
        const s = shots.glass, n = c.light.length, step = .6 / n, fresh = show('glass'), near = id => look(s, W < 761 ? 1.75 : 1.5, s.spot(id)); bare(); pick('none');
        c.light.forEach((id, k) => cue(T * (.04 + step * k), () => { pick(id); name(called(id), $(`button[data-i=${id}]`, from$) && /fuel|volt/.exec($(`.i-one[data-i=${id}]`, from$)?.className)?.[0]); cam(s, near(id), T * step * .9, SOFT, !k && fresh ? look(s, W < 761 ? 2 : 1.7, s.spot(id)) : null); }));
        if (fresh) cam(s, look(s, W < 761 ? 2 : 1.7, s.spot(c.light[0])), 0); cue(T * .66, () => { pick('all'); name(); cam(s, look(s), T * .3); });
      },
      road(c, T) { const s = shots.glass; show('glass'); bare(); cam(s, look(s), 900); pick('away'); cue(T * .4, () => { pick('cruise'); cam(s, look(s, 1.07), T * .6); }); },
      safe(c, T) {
        const s = shots.glass, l = c.watch || [], step = 1 / Math.max(1, l.length), [L, R, A, B] = s.box; show('glass'); pick('none'); bare(); if (!l.length) cam(s, look(s, .9), 1100);
        l.forEach(([k, t], n) => cue(n ? T * step * n : 200, () => { bare(); const o = $(`.j-fans [data-w=${k}]`, see); o?.classList.add('on'); const q = o?.getBBox(); if (q) cam(s, whole(s, [Math.min(L, Math.max(-.13, (q.x * sx + dx) / 1680)), Math.max(R, Math.min(1.03, ((q.x + q.width) * sx + dx) / 1680)), A, B], 46), 1000); const says = /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t, full = `${c.every}: ${says}`; name(full.length > 42 ? `On every one: ${says}` : full, 'volt'); }));
      },
      said(c, T) { const s = shots.glass, red = $('.j-red', see); show('glass'); pick('none'); bare(); if (!c.lit) return cam(s, look(s), T); const [x, y, w, h] = c.lit, at = [((x + w / 2) * sx + dx) / 1680, ((y + h / 2) * sy + dy) / 1000], z = lim(560 / Math.max(w, h * 1.4), 1.15, 1.9); cue(420, () => red.classList.add('on')); cam(s, look(s, z, [.25 * (s.box[0] + s.box[1]) + .5 * at[0], .25 * (s.box[2] + s.box[3]) + .5 * at[1]]), T * .8); },
      room(c, T) { const s = shots.back; show('back', true); cam(s, look(s), T, OUT, look(s, 1.12, undefined, [-.04, 0])); run($('.j-bags', s.at), [{ opacity: 0, translate: `${(D.tail?.[1] ?? 1) * 12}% 0` }, { opacity: 1, translate: '0 0' }], { duration: 1000, delay: 700, easing: OUT }); /* what doesn't fit fades */ if (/^All but the stroller/.test(c.h)) { run($('.j-bags i', s.at), [{ opacity: 0 }, { opacity: 1 }], { duration: 150, delay: 2100 }); run($('.j-bags b', s.at), [{ opacity: 1 }, { opacity: .22 }], { duration: 900, delay: 2250 }); } },
      cost(c, T) {
        const s = shots.cost; show('cost', true); cam(s, look(s), 0); const fig = $('.m-in', s.at), floor = fig.getBoundingClientRect().bottom, k = s.fit;
        for (const o of fig.querySelectorAll('.m-car>div>*,.m-car>img,.m-car>.plate')) { const y = (floor - o.getBoundingClientRect().bottom) / k; run(o, [{ transform: `translateY(${lim(y * .92, 0, 900)}px)` }, { transform: 'none' }], { duration: 1700, delay: 250, easing: SOFT }); } fig.querySelectorAll('li').forEach((o, n, l) => run(o, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 900 + (l.length - n) * 130 }));
      },
      pick(c, T) { const s = shots.front; show('front', true); cam(s, look(s), 1400, OUT, look(s, .92)); },
    };
    // The cabin: from what the eye finds first to the part the words begin with, which gets its ring. Halfway the ring goes on to the next one.
    function sit(c, T, ids) {
      const s = shots.cabin, fresh = show('cabin'), spots = ids.map(s.spot), from = ['wheel', 'cluster'].map(s.spot).find(Boolean) || spots[0], ring = on => { for (const g of s.el.querySelectorAll('g,circle')) g.classList.toggle('on', on.includes(g.dataset.i)); s.el.classList.toggle('j-lit', !!on.length); }, low = ids.map(id => { const o = s.el.querySelector(`g[data-i=${id}] .q-ring`)?.getBBox(); return o ? (o.y + o.height) / 1000 : 0; });
      // A wide screen has room for both, so its camera stays where it sees them. So does a picture that stands still.
      const near = W < 761 && !calm.matches, both = [0, 1].map(k => spots.reduce((n, p) => n + p[k], 0) / spots.length), at = n => near ? look(s, ids.length > 1 ? 1.08 : 1.35, spots[n], [0, 0], low[n]) : look(s, calm.matches ? 1 : 1.07, both, [0, 0], Math.max(...low));
      if (calm.matches) { ring(ids); return cam(s, at(0), 0); }
      ring([]); ids.forEach((id, n) => { if (!n) cam(s, at(0), T * (near ? .42 : .8), SOFT, fresh ? look(s, 1, from) : null); else if (near) cue(T * .52, () => cam(s, at(n), T * .42)); cue(T * (n ? .6 : .16), () => ring([id])); });
    }

    // One card. at: the moment it starts from.
    const tick = t => { while (cues.length && cues[0].at <= t) { const c = cues.shift(); now = c.at; c.fn(); } }, loop = () => { raf = 0; if (!clock || held) return; tick(clock.currentTime || 0); raf = requestAnimationFrame(loop); };
    async function go(n) {
      if (n < 0) n = 0; if (n >= cards.length) return; const c = cards[n], T = c.ms || 7000; i = n; over = false; turns?.(n); clock?.cancel(); clock = null; for (const a of moves) if (a.effect.target.className !== 'j-cam') a.cancel(); moves = moves.filter(a => a.effect.target.className === 'j-cam'); cues = []; now = 0; name();
      ones.forEach((o, k) => { o.classList.toggle('on', k === n); o.inert = k !== n; }); marks.forEach((o, k) => { o.style.transform = `scaleX(${k < n || (calm.matches && k === n) ? 1 : 0})`; }); film.dataset.k = c.k; paint();
      const s = shots[{ top: 'front', inside: 'cabin', room: 'back', cost: 'cost', pick: 'front' }[c.k] || 'glass']; if (s.ready) { film.classList.add('j-wait'); await Promise.race([Promise.all([s.ready, c.k === 'said' && s.red]), new Promise(r => setTimeout(r, 9000))]); if (i !== n || !film.isConnected) return; film.classList.remove('j-wait'); if (!s.set) { s.set = true; place(); } }
      PLAY[c.k](c, T); cues.sort((a, b) => a.at - b.at); if (calm.matches) { tick(1e9); return; }
      clock = marks[n].animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: T, fill: 'both' }); clock.onfinish = () => { tick(1e9); if (n < cards.length - 1) go(n + 1); else { over = true; paint(); } }; if (held) clock.pause(); else raf ||= requestAnimationFrame(loop);
    }
    const paint = () => { film.classList.toggle('j-held', held); film.classList.toggle('j-over', over || (calm.matches && i === cards.length - 1)); hold$.setAttribute('aria-label', over ? 'Watch again' : held ? 'Play' : 'Pause'); };
    const hold = on => { if (over || calm.matches) return; held = on; for (const a of [...moves, clock]) if (a) { if (on) a.pause(); else if (a.playState === 'paused') a.play(); } car?.drive?.hold(on); if (!on) raf ||= requestAnimationFrame(loop); paint(); };
    // For the tests: a card at a moment of its own
    const seek = t => { hold(true); tick(t); for (const a of moves) a.currentTime = Math.max(0, t - a.born); if (clock) clock.currentTime = t; };

    const shut = (to, quiet) => { if (!film.isConnected) return; clock?.cancel(); clock = null; car?.drive?.off(); film.close(); film.remove(); document.documentElement.style.overflow = ''; removeEventListener('resize', fit); document.removeEventListener('visibilitychange', hide); if (!quiet) leaves?.(to); };
    let wait = 0; const fit = () => { clearTimeout(wait); wait = setTimeout(() => { place(); const s = shots[last]; if (s) { cam(s, look(s), 0); } }, 60); }, hide = () => { if (document.hidden && !held) { hold(true); hide.mine = true; } else if (!document.hidden && hide.mine) { hide.mine = false; hold(false); } };
    // A tap turns the card, a longer press only holds it, a swipe turns it too.
    let down = null; film.addEventListener('pointerdown', e => { if (e.button || e.target.closest(e.pointerType === 'mouse' ? 'a,button,.j-say' : 'a,button')) return; down = { x: e.clientX, y: e.clientY, was: held, t: performance.now() }; if (!held) hold(true); });
    const up = e => { if (!down) return; const { x, y, was, t } = down, by = e.clientX - x; down = null; const swipe = Math.abs(by) > 44 && Math.abs(by) > Math.abs(e.clientY - y), tap = Math.abs(by) < 12 && Math.abs(e.clientY - y) < 12 && performance.now() - t < 320; if (!was) hold(false); if (e.type === 'pointercancel') return; if (swipe) go(i - Math.sign(by)); else if (tap) go(e.clientX < W * .33 ? i - 1 : i + 1); }; film.addEventListener('pointerup', up); film.addEventListener('pointercancel', up);
    film.addEventListener('click', e => { const b = e.target.closest('button,a'); if (!b) return; if (b.matches('.j-shut')) shut(); else if (b.matches('.j-back')) go(i - 1); else if (b.matches('.j-on')) go(i + 1); else if (b === hold$) { if (over || (calm.matches && i === cards.length - 1)) go(0); else hold(!held); } else if (b.matches('a[href^="#"]')) { e.preventDefault(); shut(b.hash); } });
    film.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1); else if (e.key === ' ' && !e.target.closest('a,button')) { e.preventDefault(); hold(!held); } }); film.addEventListener('cancel', e => { e.preventDefault(); shut(); });
    document.body.append(film); document.documentElement.style.overflow = 'hidden'; film.showModal(); film.focus({ preventScroll: true }); place(); addEventListener('resize', fit); document.addEventListener('visibilitychange', hide); go(Math.max(0, typeof from === 'string' ? cards.findIndex(c => c.k === from) : from));
    return Story.now = { film, cards, go, hold, seek, shut, get at() { return i; }, get car() { return car; } };
  }
  return { open, now: null };
})();
