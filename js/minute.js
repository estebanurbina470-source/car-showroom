// "The CR-V in one minute": what the story of one car shows. tools/story.mjs has the words, js/story.js plays the cards, and js/film.js loads both when someone presses play.
// Nothing is drawn twice. The photographs, the cabin with its rings, the glass car with its road, the areas its helpers watch, the red part and the turntable are copies of what the page below shows.
const Minute = (() => {
  const root = '../../';
  function open(from, leaves, turns) {
    const $ = (s, o = document) => o.querySelector(s), D = JSON.parse($('#minute').textContent), { cards } = D, title = `The ${D.name} in one minute`, card = k => cards.find(c => c.k === k);

    // What it costs is read from the page, where it may already be in the visitor's own numbers.
    const cost = card('cost'), parts = [...document.querySelectorAll('#ownL .m-in li')].map(li => [(li.querySelector('summary,.none')?.firstChild.textContent || '').split(',')[0].trim(), +(li.querySelector('b')?.textContent || '').replace(/\D/g, ''), !!li.querySelector('small')]).filter(p => p[1]).sort((a, b) => b[1] - a[1]).slice(0, 2), guess = parts.length > 1 && parts.every(p => p[2]);
    if (cost) { cost.h = $('#ownH').textContent; cost.p = `${$('#ownP').textContent}${parts.length > 1 ? ` ${parts[0][0]} and ${parts[1][0].toLowerCase()} are the largest parts${guess ? ', and both are estimates' : ''}.` : ''}`; }
    for (const c of cards) if (c.price) c.small += `, <b>${c.price}</b> before delivery and tax`;
    const more = c => c.k === 'pick' ? `<p class="acts"><a class="btn main" href="${$('.c-buy .btn.main').getAttribute('href')}">Walk around it</a>${$('#which') ? '<a class="btn" href="#which">Find your trim</a>' : ''}</p>` : undefined;

    return Story.open({ title, head: title.length > 28 ? title.slice(4) : title, cards, more, stage: kit => stage(kit, D, card, cost) }, from, leaves, turns);
  }

  function stage(kit, D, card, cost) {
    const { $, make, loaded, lim, calm, SOFT, OUT, shots, shot, look, whole, run, cam, cue, name, show } = kit;
    { const img = document.importNode($('.c-top .c-pic template')?.content.querySelector('img') || $('.c-top .c-pic img')); img.sizes = '(max-width:760px) 130vw, 90vw'; img.alt = ''; shot('front', img, { size: [1100, 630], box: D.front, ready: loaded(img) }); }
    if ($('#cabin .q-see')) { const see = $('#cabin .q-see').cloneNode(true), img = $('img', see); img.loading = 'eager'; for (const o of see.querySelectorAll('.on,.hint')) o.classList.remove('on', 'hint'); shot('cabin', see, { size: [1500, 1000], box: [0, 1, 0, 1], cover: true, ready: loaded(img), spot: id => { const o = $(`circle[data-i=${id}]`, see); return o && ['cx', 'cy'].map((k, i) => o.getAttribute(k) / [1500, 1000][i]); } }); }
    const from$ = $('#works .i-works') || $('#works'), glass = make('div', 'i-works j-works'), see = $('.i-see', from$).cloneNode(true), dark = $('.i-pic img', see); for (const o of see.querySelectorAll('canvas,.i-rim,.i-glow,.i-heat')) o.remove(); see.className = 'i-see'; $('.i-pic', see).className = 'i-pic'; dark.loading = 'eager'; glass.append(see, $('.i-route', from$).cloneNode(true));
    shot('glass', glass, { size: [1680, 1000], box: D.line, ready: loaded(dark), spot: id => { const o = $(`circle[data-i=${id}]`, see); return o && [o.getAttribute('cx') / 1680, o.getAttribute('cy') / 1000]; } });
    let car = null; // the glass car, once it is on the screen (js/works.js)

    // What its helpers watch and the part owners write about are drawn for the light see-through car. `map` lays them on the glass one.
    const [sx, sy, dx, dy] = D.map, safe = card('safe'), said = card('said'), fans = $('.w-two .w-car svg'), svg = 'http://www.w3.org/2000/svg';
    if (fans && safe.watch?.length) { const o = document.createElementNS(svg, 'svg'), g = document.createElementNS(svg, 'g'); o.setAttribute('viewBox', '0 0 1680 1000'); o.setAttribute('class', 'j-fans'); g.setAttribute('transform', `matrix(${sx} 0 0 ${sy} ${dx} ${dy})`); for (const [k] of safe.watch) { const a = fans.querySelector(`[data-w=${k}]`)?.cloneNode(true); if (a) { a.setAttribute('class', ''); g.append(a); } } o.append(g); see.append(o); }
    if (said?.lit) { const [x, y, w, h, X, Y] = said.lit, img = new Image(), red = make('canvas', 'j-red'); img.src = $('.w-car img, .o-car img')?.src || `${root}pictures/parts/${D.id}.webp`; red.style.cssText = `left:${(x * sx + dx) / 16.8}%;top:${(y * sy + dy) / 10}%;width:${w * sx / 16.8}%;height:${h * sy / 10}%`; see.append(red); const there = loaded(img).then(() => { const k = img.naturalWidth / 1680; red.width = w * k; red.height = h * k; red.getContext('2d').drawImage(img, X * k, Y * k, w * k, h * k, 0, 0, red.width, red.height); }); shots.glass.also = c => c.k === 'said' && there; }

    // Its back, with a family's things behind it. Where the car stands in that photograph is read from the picture itself.
    if (card('room')) {
      const back = !!D.tail, [half, side] = D.tail || [-1, 1], el = make('div', 'j-tail'), pic = make('div'), img = back ? new Image() : $('img', shots.front.at).cloneNode(), bags = make('div', `j-bags${side > 0 ? ' right' : ''}`, '<i></i><b></b>'); if (back) img.src = `${root}pictures/cars/more/${D.id}.webp`; img.alt = ''; if (half >= 0) pic.dataset.half = half; pic.append(img); el.append(pic, bags);
      const s = shot('back', el, { size: back ? [1600, 1067] : [1100, 630], box: back ? [.16, .76, .18, .64] : D.front }); s.ready = loaded(img).then(() => { if (back && img.naturalWidth) { const w = 160, h = 107, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true }), H = half >= 0 ? img.naturalHeight / 2 : img.naturalHeight; g.drawImage(img, 0, Math.max(0, half) * H, img.naturalWidth, H, 0, 0, w, h); const a = g.getImageData(0, 0, w, h).data, xs = [], ys = []; for (let i = 0; i < w * h; i++) if (a[i * 4 + 3] > 236) { xs.push(i % w); ys.push(i / w | 0); } if (xs.length) { xs.sort((p, q) => p - q); const at = (l, k) => l[Math.floor(k * (l.length - 1))]; s.box = [at(xs, .002) / w, (at(xs, .998) + 1) / w, at(ys, .002) / h, (at(ys, .998) + 1) / h]; } }
        // As large as they are beside a car of this height, standing a step behind its tail. Then the camera has to show both.
        const [l, r, t, b] = s.box, wide = (back ? 101 : 84) * (b - t) / D.tall * s.size[1] / s.size[0], x = !back ? r - wide * .42 : side > 0 ? r + .01 - wide : l - .01, y = b + (b - t) * (back ? .16 : .02); bags.style.cssText = `left:${x * 100}%;width:${wide * 100}%;bottom:${(1 - y) * 100}%`; s.box = [Math.min(l, x + wide * .05), Math.max(r, x + wide * .95), t, y - .01]; });
    }
    if (cost) { const el = make('div', 'm-two j-turn'); el.append($('#ownL').cloneNode(true)); el.firstChild.removeAttribute('id'); for (const o of el.querySelectorAll('[id],[hidden]')) { o.removeAttribute('id'); o.hidden = false; } for (const o of el.querySelectorAll('summary')) o.tabIndex = -1; const img = $('.m-car>img', el); if (img) img.loading = 'eager'; shot('cost', el, { flat: true, ready: img ? loaded(img) : Promise.resolve() }); }

    // The part that is lit, with what it is: both from the answers under the glass car on the page
    const called = id => { const h = $(`.i-one[data-i=${id}] h3`, from$), a = h?.querySelector('small')?.textContent.trim(), b = h?.lastChild.textContent.trim().replace(/; (.+) optional$/, ' or $1'); return !a ? $(`button[data-i=${id}]`, see).textContent : b && id !== 'wheels' ? `${a}: ${/^[A-Z][a-z]/.test(b) ? b[0].toLowerCase() + b.slice(1) : b}` : a; };
    const pick = id => { if (!car) car = Works.open([glass]); car.pick(id); glass.classList.add('run'); }, bare = () => { for (const o of see.querySelectorAll('.j-fans [data-w],.j-red')) o.classList.remove('on'); };

    const PLAY = {
      top(c, T) { const s = shots.front; show('front', true); cam(s, look(s), T, OUT, look(s, 1.16, undefined, [.05, 0])); },
      inside(c, T) { sit(c, T, c.rings); },
      power(c, T) {
        const s = shots.glass, n = c.light.length, step = .6 / n, fresh = show('glass'), near = id => look(s, kit.W < 761 ? 1.75 : 1.5, s.spot(id)); bare(); pick('none');
        c.light.forEach((id, k) => cue(T * (.04 + step * k), () => { pick(id); name(called(id), $(`button[data-i=${id}]`, from$) && /fuel|volt/.exec($(`.i-one[data-i=${id}]`, from$)?.className)?.[0]); cam(s, near(id), T * step * .9, SOFT, !k && fresh ? look(s, kit.W < 761 ? 2 : 1.7, s.spot(id)) : null); }));
        if (fresh) cam(s, look(s, kit.W < 761 ? 2 : 1.7, s.spot(c.light[0])), 0); cue(T * .66, () => { pick('all'); name(); cam(s, look(s), T * .3); });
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
      const near = kit.W < 761 && !calm.matches, both = [0, 1].map(k => spots.reduce((n, p) => n + p[k], 0) / spots.length), at = n => near ? look(s, ids.length > 1 ? 1.08 : 1.35, spots[n], [0, 0], low[n]) : look(s, calm.matches ? 1 : 1.07, both, [0, 0], Math.max(...low));
      if (calm.matches) { ring(ids); return cam(s, at(0), 0); }
      ring([]); ids.forEach((id, n) => { if (!n) cam(s, at(0), T * (near ? .42 : .8), SOFT, fresh ? look(s, 1, from) : null); else if (near) cue(T * .52, () => cam(s, at(n), T * .42)); cue(T * (n ? .6 : .16), () => ring([id])); });
    }
    const PIC = { top: 'front', inside: 'cabin', room: 'back', cost: 'cost', pick: 'front' };
    return { PLAY, needs: c => [shots[PIC[c.k] || 'glass']], hold: on => car?.drive?.hold(on), off: () => car?.drive?.off(), car: () => car };
  }
  return { open };
})();
