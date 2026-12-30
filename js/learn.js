// "How cars work" (learn/): the drawings that move with a slider or a tap, and what the page does with them.
// tools/learn-page.mjs draws the first state of each with the same functions, so the page reads the same before this file runs.
globalThis.Learn = (() => {
  const r1 = n => +n.toFixed(1), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), few = n => Math.round(n).toLocaleString('en-US');

  // The gearbox. Speeds in mph, engine speed as a share of its highest. The curves show the idea, they are not measured on any one car.
  const TOPS = [9, 16, 24, 33, 43, 54, 64, 80], GEAR = v => TOPS.findIndex(t => v < t) + 1 || 8;
  const ENGINE = {
    cvt: v => v < 14 ? .16 + .56 * Math.sin(v / 14 * Math.PI / 2) : .72,
    auto: v => { const g = GEAR(v), hi = TOPS[g - 1]; return clamp(.78 * v / hi, .16, .8); },
    volt: v => v / 80,
  };
  const SAYS = {
    cvt: v => v < 14 ? 'The engine revs up first. The belt is on its easiest setting, like the lowest gear of a bike.' : v < 45 ? 'The engine note stays the same while the car speeds up. The belt slides, so there is nothing to shift.' : 'The belt now sits high on the engine’s pulley, like the highest gear of a bike.',
    auto: v => `Gear ${GEAR(v)} of 8. ${GEAR(v) === 1 ? 'The engine note climbs until the next gear takes over.' : 'With every shift the engine note drops, then climbs again.'}`,
    volt: v => v < 5 ? 'An electric motor pulls hard from standstill, so it needs no low gear.' : 'One gear does it all. There is no shift to feel and hardly anything to hear.',
  };
  // Two pulleys and the belt around them: when one opens, the other closes.
  function box(kind, v) {
    const Y = 150, line = (x, y, r, n, cls = '') => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return `<path class="${cls}" d="M${r1(x + 9 * Math.cos(a))} ${r1(y + 9 * Math.sin(a))}L${r1(x + (r - 9) * Math.cos(a))} ${r1(y + (r - 9) * Math.sin(a))}"/>`; }).join(''), name = (x, t, y = 286) => `<text x="${x}" y="${y}">${t}</text>`;
    const turn = (x, y, d, html) => `<g class="turn" style="transform-origin:${x}px ${y}px;animation-duration:${d}s">${html}</g>`;
    if (kind === 'cvt') {
      const q = clamp(v / 65, 0, 1), a = 36 + 58 * q, b = 94 - 58 * q, X = 116, Z = 364, D = Z - X, s = (a - b) / D, c = Math.sqrt(1 - s * s), p = (x, r, k) => `${r1(x + r * s)} ${r1(Y + k * r * c)}`;
      return `<path class="belt" d="M${p(X, a, -1)}L${p(Z, b, -1)}A${r1(b)} ${r1(b)} 0 ${s > 0 ? 0 : 1} 1 ${p(Z, b, 1)}L${p(X, a, 1)}A${r1(a)} ${r1(a)} 0 ${s > 0 ? 1 : 0} 1 ${p(X, a, -1)}Z"/>${turn(X, Y, 1.6, `<circle cx="${X}" cy="${Y}" r="${r1(a - 7)}"/>${line(X, Y, a - 7, 6)}`)}${turn(Z, Y, r1(1.6 * b / a), `<circle cx="${Z}" cy="${Y}" r="${r1(b - 7)}"/>${line(Z, Y, b - 7, 6)}`)}${name(X, 'Engine side')}${name(Z, 'Wheel side')}`;
    }
    if (kind === 'auto') { const g = GEAR(v); return TOPS.map((_, i) => { const x = 40 + i * 52, h = 170 - i * 17; return `<rect class="${i + 1 === g ? 'on' : ''}" x="${x}" y="${Y - h / 2}" width="36" height="${h}" rx="5"/><text class="${i + 1 === g ? 'now' : ''}" x="${x + 18}" y="286">${i + 1}</text>`; }).join('') + `<path class="shaft" d="M20 ${Y}H460"/>`; }
    return `<path class="shaft" d="M150 ${Y}H440"/><rect class="on" x="72" y="${Y - 58}" width="132" height="116" rx="16"/>${turn(330, Y, 1.4, `<circle cx="330" cy="${Y}" r="64"/>${line(330, Y, 64, 8)}`)}${name(138, 'Motor')}${name(330, 'One gear')}`;
  }
  // Engine speed over road speed: the chosen gearbox in full, the other two behind it.
  function curve(kind, v) {
    const x = v => 44 + v * 5.7, y = q => 246 - q * 226, path = k => { let d = '', g = 0; for (let i = 0; i <= 700; i += 5) { const s = i / 10, n = k === 'auto' ? GEAR(s) : 0; if (n !== g && i) d += `L${r1(x(s))} ${r1(y(ENGINE[k](s - .01)))}`; d += `${i ? 'L' : 'M'}${r1(x(s))} ${r1(y(ENGINE[k](s)))}`; g = n; } return d; };
    return `<path class="axis" d="M44 20V246H450"/>${Object.keys(ENGINE).sort((a, b) => (a === kind) - (b === kind)).map(k => `<path class="${k === kind ? 'way' : 'dim'}" d="${path(k)}"/>`).join('')}<path class="drop" d="M${r1(x(v))} 246V${r1(y(ENGINE[kind](v)))}"/><circle cx="${r1(x(v))}" cy="${r1(y(ENGINE[kind](v)))}" r="8"/><text x="44" y="286" class="l">Standing still</text><text x="450" y="286" class="r">70 mph</text><text x="56" y="28" class="l">Engine speed</text>`;
  }

  // Power against weight, one dot per car. `l`: [id, name, hp, weight, torque].
  const W = [2700, 5400], H = [120, 360], X = w => 60 + (w - W[0]) / (W[1] - W[0]) * 880, Y = h => 440 - (h - H[0]) / (H[1] - H[0]) * 400, per = c => c[2] / c[3] * 1000;
  function dots(l, on, tall) {
    const k = tall ? .62 : 1, x = w => r1(X(w) * k), ends = [50, 75].map(p => { const a = Math.max(W[0], H[0] * 1000 / p), b = Math.min(W[1], H[1] * 1000 / p); return `<path class="even" d="M${x(a)} ${r1(Y(a * p / 1000))}L${x(b)} ${r1(Y(b * p / 1000))}"/><text class="r even-t" x="${p === 50 ? x(W[1]) : x(tall ? 3950 : 4250) - 14}" y="${r1(p === 50 ? Y(tall ? 222 : 250) + 32 : Y((tall ? 3950 : 4250) * p / 1000) - 12)}">${p} hp per 1,000 lb</text>`; }).join('');
    return `<path class="axis" d="M${x(W[0])} 30V440H${x(W[1])}"/>${ends}<text class="l" x="${x(W[0]) + 12}" y="38">More power</text><text class="r" x="${x(W[1])}" y="474">Heavier</text>${l.map(c => `<circle data-i="${c[0]}" class="${c[0] === on ? 'on' : ''}" cx="${x(c[3])}" cy="${r1(Y(c[2]))}" r="${c[0] === on ? 13 : 7}"/>`).join('')}`;
  }
  function force(l, id) {
    const c = l.find(c => c[0] === id), order = [...l].sort((a, b) => per(b) - per(a)), n = order.indexOf(c) + 1, p = Math.round(per(c));
    return `<h3>${c[1]}</h3><p class="fig">${p} <small>hp per 1,000 lb</small></p><p>${few(c[2])} hp has ${few(c[3])} lb to move. ${n <= l.length / 3 ? 'That is one of the stronger ones here.' : n > l.length * 2 / 3 ? 'That is on the lighter side of power, so leave more room to merge or pass.' : 'That is about the middle of our cars.'}${c[5] ? ` Its electric motor gives ${few(c[4])} lb-ft from the first touch, so in town it feels quicker than that number.` : ''}</p>`;
  }

  // What can pull a trailer of `lb` pounds. `l`: [id, name, most it may tow, price and name of the cheapest version that reaches each limit].
  const able = (c, lb) => c[2].find(v => v[0] >= lb);
  function pull(l, lb, all) {
    const ok = l.map(c => [c, able(c, lb)]).filter(x => x[1]).sort((a, b) => a[1][1] - b[1][1]), n = ok.length, [c, v] = ok[0] || [];
    return `<h3>${n ? `${n} of our ${all} cars ${n > 1 ? 'have a version that' : 'has a version that'} may pull ${few(lb)} lb` : `None of our cars is rated for ${few(lb)} lb`}</h3><p>${n ? `The cheapest is the ${c[1]} ${v[2]}, from $${few(v[1])}. ` : 'You need a larger pickup than the ones we cover. '}The front of a trailer this heavy presses about ${few(lb * .1)} to ${few(lb * .15)} lb onto the hitch, and the car has to carry that too.</p>`;
  }
  const api = { box, curve, says: (k, v) => SAYS[k](v), dots, force, pull, able, TOPS };
  if (!globalThis.document) return api;

  // The page. A group of buttons sets one answer (data-g, data-v); everything that waits for it (data-when="engine:gas moment:start") shows when all its answers match.
  const $ = id => document.getElementById(id), D = JSON.parse($('learn').textContent), calm = matchMedia('(prefers-reduced-motion:reduce)'), state = { ...D.start };
  const show = () => { for (const e of document.querySelectorAll('[data-when]')) e.toggleAttribute('hidden', !e.dataset.when.split(' ').every(w => { const [k, v] = w.split(':'); return v.split(',').includes(state[k]); })); };
  const gear = () => { const v = +$('speed').value, k = state.gear; $('box').innerHTML = box(k, v); $('curve').innerHTML = curve(k, v); $('gearSay').textContent = Facts.whole(SAYS[k](v)); $('mph').textContent = `${v} mph`; $('speed').style.setProperty('--p', `${v / 70 * 100}%`); $('speed').setAttribute('aria-valuetext', `${v} miles an hour`); };
  const slim = matchMedia('(max-width:760px)'), power = () => { $('dots').setAttribute('viewBox', slim.matches ? '0 0 600 490' : '0 0 960 490'); $('dots').innerHTML = dots(D.power, state.power, slim.matches); $('force').innerHTML = Facts.whole(force(D.power, state.power)); $('which').value = state.power; $('forceTo').href = `../cars/${state.power}/`; };
  const tow = () => { const lb = +$('load').value; $('lb').textContent = `${few(lb)} lb`; $('load').style.setProperty('--p', `${(lb - $('load').min) / ($('load').max - $('load').min) * 100}%`); $('pull').innerHTML = Facts.whole(pull(D.tow, lb, D.all)); for (const li of document.querySelectorAll('#yard li')) li.classList.toggle('no', !able(D.tow.find(c => c[0] === li.dataset.i), lb)); for (const b of document.querySelectorAll('[data-lb]')) b.setAttribute('aria-pressed', +b.dataset.lb === lb); };

  // What the driver aids do, played from above with the scenes of the showroom. They load when this part comes near.
  let scenes = null; const aid = () => scenes?.show(state.aid);
  new IntersectionObserver((es, me) => { if (!es.some(e => e.isIntersecting)) return; me.disconnect(); scenes = Scenes.open($('aidRoad'), { calm }); scenes.car(D.car); aid(); }, { rootMargin: '600px 0px' }).observe($('aidRoad'));

  // Four cabins: each photograph moves until the part you chose fills its frame (tools/wall.mjs).
  const cabins = () => { for (const a of document.querySelectorAll('.u-car')) { const [says, to, move, d] = JSON.parse(a.dataset.at)[state.seat]; a.href = a.getAttribute('href').replace(/#.*/, `#cabin/${to}`); a.querySelector('strong').textContent = says; a.querySelector('i').style.cssText = move; a.querySelector('svg').innerHTML = `<path d="${d}"/>`; } $('seatTo').href = $('seatTo').getAttribute('href').replace(/#.*/, `#inside/${state.seat}`); };

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const { g, v, lb } = b.dataset;
    if (g) { state[g] = v; for (const o of document.querySelectorAll(`[data-g="${g}"]`)) o.setAttribute('aria-pressed', o.dataset.v === v); show(); if (g === 'gear') gear(); if (g === 'aid') aid(); if (g === 'seat') cabins(); if (b.scrollIntoView && b.parentNode.scrollWidth > b.parentNode.clientWidth) b.parentNode.scrollTo({ left: b.offsetLeft - b.parentNode.clientWidth / 2 + b.offsetWidth / 2, behavior: calm.matches ? 'instant' : 'smooth' }); }
    else if (lb) { $('load').value = lb; tow(); }
    else if (b.id === 'aidPlay') { scenes?.play(!scenes.playing); b.setAttribute('aria-pressed', !!scenes?.playing); b.textContent = scenes?.playing ? 'Pause' : 'Play'; }
  });
  $('speed').addEventListener('input', gear); $('load').addEventListener('input', tow); $('which').addEventListener('change', e => { state.power = e.target.value; power(); }); slim.addEventListener('change', power);
  // The nearest dot counts, so nobody has to hit a small one.
  $('dots').addEventListener('pointerdown', e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('dots').getScreenCTM().inverse()); let best = 1e9; for (const c of $('dots').querySelectorAll('circle')) { const d = Math.hypot(c.cx.baseVal.value - p.x, c.cy.baseVal.value - p.y); if (d < best) { best = d; state.power = c.dataset.i; } } power(); });

  // What 100 miles cost, with the visitor's own gas and power prices.
  const cost = () => { const a = Facts.mine(); for (const e of document.querySelectorAll('[data-mpg],[data-kwh]')) e.textContent = `$${(e.dataset.mpg ? 100 / e.dataset.mpg * a.gas : e.dataset.kwh * a.power / 100).toFixed(2)}`; for (const e of document.querySelectorAll('[data-rate]')) e.textContent = e.dataset.rate === 'gas' ? Facts.pump(a) : `${a.power}¢`; };
  document.addEventListener('numbers', cost); cost();

  gear(); power(); tow(); show();
  // On a phone one question is open at a time (js/look.js closes them), and the one you tap stays under your finger while the others close.
  const lid = s => s.querySelector('[data-head] button'), tapped = e => e.target.closest('.sec.fold [data-head] button'); let from = null;
  document.addEventListener('click', e => { const b = tapped(e); if (b && !from) from = { b, y: b.getBoundingClientRect().top }; }, true);
  document.addEventListener('click', e => { const b = tapped(e); if (!b || from?.b !== b) return; if (b.closest('.fold').classList.contains('open')) for (const s of document.querySelectorAll('.sec.fold.open')) if (lid(s) !== b) lid(s).click(); scrollBy({ top: b.getBoundingClientRect().top - from.y, behavior: 'instant' }); from = null; });
  // Arrive with a word open (learn/#word-torque), or at a part with its answer given: #gearbox/auto, #power/ford-explorer, #towing/5000.
  const go = () => {
    const [id, v] = decodeURIComponent(location.hash.slice(1)).split('/'), t = id && $(id); if (id.startsWith('word-') && Words.show(id.slice(5))) return landOn($('words')); if (!t) return; const s = t.closest('.sec.fold:not(.open)'); if (s) lid(s).click();
    if (!v) return;
    else if (id === 'power') { if (D.power.some(c => c[0] === v)) { state.power = v; power(); } } else if (id === 'towing') { $('load').value = v; tow(); } else [...t.querySelectorAll('[data-g]')].find(b => b.dataset.v === v)?.click();
    landOn(t);
  };
  addEventListener('hashchange', go); go();
  return api;
})();
