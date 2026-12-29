// "Will it fit my life?": the page where people load a car with their own things. js/load.js has the rules, js/trunk.js draws the car, js/fit.js runs the page, css/fit.css is its look.
// Trunk sizes and the things come from data/trunks.json, the beds of pickups from each car's own file.
export const SETS = [
  ['Family trip', { bag: 'stroller-1,big-2,carry-1', who: 4, kids: 1 }], ['New baby', { bag: 'stroller-1,big-1,cooler-1,carry-1', who: 3, kids: 1 }], ['Big dog', { bag: 'crateL-1,big-1,cooler-1', who: 2, kids: 0 }],
  ['Golf', { bag: 'golf-2,carry-2', who: 2, kids: 0 }], ['Skiing', { bag: 'ski-bag-2,big-2', who: 4, kids: 0 }], ['Moving day', { bag: 'moving-box-6,tv-65-1', who: 1, kids: 0 }],
];
// The order of the pictures in pictures/things.webp, six in a row. pictures/loads.webp has one for each load above, three in a row.
const ORDER = ['stroller', 'compact', 'double', 'crateM', 'crateL', 'big', 'carry', 'cooler', 'golf', 'hockey-bag', 'bicycle', 'ski-bag', 'snowboard-bag', 'wheelchair', 'moving-box', 'tires', 'tv-65', 'child-seat'], SHOWN = ['stroller', 'compact', 'double', 'big', 'carry', 'cooler', 'crateM', 'crateL', 'moving-box', 'golf', 'ski-bag', 'snowboard-bag', 'hockey-bag', 'bicycle', 'wheelchair', 'tv-65', 'tires'];

// Every car with its trunk, in the shape js/load.js reads. `shape` is what js/body.js needs to draw it.
export function trunks({ CARS, deep: DEEP, name }, DATA, CRASH) {
  const SHAPE = 'id make model type fuel drive len wid hgt wb trim seats cargo clearance layout shape wheelIn roofGlass rails'.split(' '), least = (d, k) => { const v = Object.values(d.specs.find(s => s.key === k)?.values || {}).filter(n => typeof n === 'number'); return v.length ? Math.min(...v) : null; };
  return CARS.map(c => {
    const o = { id: c.id, name: name(c), price: c.price, type: c.type, seats: c.seats, rows: c.seats > 5 && c.type === 'SUV' ? 3 : 2, cu: c.cargo, anchors: CRASH.cars[c.id]?.ratings?.['Child seat anchors'], shape: Object.fromEntries(SHAPE.filter(k => c[k] != null).map(k => [k, c[k]])) };
    // A hybrid's battery can take room from the trunk
    const h = c.also?.[0], less = h?.cargo && c.cargo - h.cargo > .4 ? `The hybrid has less room: ${h.cargo} cubic feet instead of ${c.cargo}.` : '', t = DATA.cars[c.id];
    if (c.type !== 'Truck') return { ...o, ...t, ...(less && { note: [t.note, less].filter(Boolean).join(' ') }) };
    const d = DEEP[c.id], s = d.specs.find(s => s.key === 'bedLen'), src = d.sources.find(q => q.id === (d.specs.find(s => s.key === 'bedWidthMin')?.src || s.src).at(-1)); return { ...o, kind: 'bed', L: least(d, 'bedLen'), W: least(d, 'bedWidthMin'), wide: least(d, 'bedWidth'), H: least(d, 'bedDepth'), src: { name: src.title, url: src.url }, note: 'This is its shortest bed, and the width is the one between the wheels.' };
  });
}

// The way to this page from the others: a picture on the front page and best/, and on each car's page its own trunk with a family's things.
export const band = (root, to = '') => `<section class="sec l-band" id="fit"><div><h2 data-rise>Will it fit my life?</h2><p class="sub">Load any trunk with your own things.</p><p class="acts"><a class="btn main" href="${root}fit/${to}">Load a trunk</a></p></div><img src="${root}pictures/trunk.webp" width="1928" height="1280" loading="lazy" alt="A see-through car from behind, with a stroller, two suitcases and a carry-on in its trunk"></section>`;
export function loader(kit, DATA, CRASH) {
  const L = globalThis.Load, cars = trunks(kit, DATA, CRASH), G = L.guesses([...cars, ...DATA.peers]), TH = Object.fromEntries(DATA.things.map(t => [t.id, t])), s = SETS[0][1], bag = s.bag.split(',').map(t => { const i = t.lastIndexOf('-'); return [TH[t.slice(0, i)], +t.slice(i + 1)]; });
  const judge = c => L.judge(cars.find(o => o.id === c.id), bag, s.who, s.kids, G);
  return Object.assign((c, root) => { const r = judge(c), w = L.say(r), to = `${root}fit/#${c.id}`; return `<div class="z-one"><a class="z-pic" href="${to}" tabindex="-1" aria-hidden="true">${L.plan(r, { span: Math.max(54, r.box.L + (r.box.back || 0) + 3) })}</a><div><h3>In the ${c.type === 'Truck' ? 'bed' : 'trunk'}</h3><p>A stroller, two suitcases and a carry-on, with four people on board: <b>${kit.esc(w.head[0].toLowerCase() + w.head.slice(1))}</b> ${kit.esc(w.more)}</p>${L.colors(r)}<a class="btn" href="${to}">Load it with your own things</a></div></div>`; }, { say: c => L.say(judge(c)) }); // `say`: only the words
}

// The trunks for the question box on the front page (js/carry.js), without what only the drawing needs
export function trunkData(kit, DATA, CRASH) { const cars = trunks(kit, DATA, CRASH); return { cars: cars.map(({ shape, src, note, anchors, price, ...c }) => c), things: DATA.things.map(({ src, is, name, ...t }) => t), G: globalThis.Load.guesses([...cars, ...DATA.peers]) }; }

export function fitPage(kit) {
  const { DATA, CRASH, esc, page, F, heart, finds } = kit, L = globalThis.Load, root = '../', cars = trunks(kit, DATA, CRASH), G = L.guesses([...cars, ...DATA.peers]), TH = Object.fromEntries(DATA.things.map(t => [t.id, t])), [, first] = SETS[0], car = cars.find(c => c.id === 'toyota-rav4');
  const bag = first.bag.split(',').map(s => { const i = s.lastIndexOf('-'); return [TH[s.slice(0, i)], +s.slice(i + 1)]; }), R = cars.map(c => L.judge(c, bag, first.who, first.kids, G)), now = R.find(r => r.c === car), w = L.say(now), n = Object.fromEntries(bag.map(([t, k]) => [t.id, k]));
  const measured = cars.filter(c => c.kind === 'bed' || c.L && c.W && c.H), KIND = [['SUV', 'SUVs'], ['Sedan', 'Sedans'], ['Truck', 'Pickups']];
  const step = (id, label, v) => `<div class="l-step" role="group" aria-label="${label}"><span>${label}</span><button type="button" data-${id}="-1" aria-label="One less">−</button><output id="${id}">${v}</output><button type="button" data-${id}="1" aria-label="One more">+</button></div>`;
  const tile = id => { const t = TH[id], k = n[id] || 0; return `<li data-id="${id}"${k ? ' class="on"' : ''}><button type="button" class="l-add" aria-label="Add ${/^[aeiou]/i.test(t.one) ? 'an' : 'a'} ${esc(t.one)}">${L.pic(ORDER.indexOf(id))}<b>${esc(t.name)}</b><span>${L.inches(t.d)} in</span></button>${L.counter(k, t.one)}</li>`; };
  const acts = `<a class="btn" data-more href="${root}cars/${car.id}/">All about this car</a>${heart(car.id, car.name, 1)}`;
  const body = `<section class="l-top" id="top">
<div class="l-head">${finds(root, 'fit/')}<h1>Will it fit my life?</h1><p class="sub">Tap what you carry.</p></div>
<div class="l-stage" id="stage"><div class="l-view" id="view" role="img" aria-label="${esc(car.name)}: ${esc(w.head)}">${L.plan(now)}</div>
<button type="button" class="btn l-turn" id="turn" hidden><i>From </i>above</button>
<div class="l-says"><div class="l-car"><button type="button" class="ctl" data-go="-1" aria-label="Previous car"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><select id="car" aria-label="Car">${KIND.map(([k, t]) => `<optgroup label="${t}">${cars.filter(c => c.type === k).sort((a, b) => a.name < b.name ? -1 : 1).map(c => `<option value="${c.id}"${c === car ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}</select><button type="button" class="ctl" data-go="1" aria-label="Next car"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div><div aria-live="polite" id="says"><p class="l-head2">${esc(w.head)}</p><p class="l-more">${esc(w.more)}</p></div><p class="acts">${acts}</p></div></div>
<div class="l-load"><ul class="l-sets" id="sets" aria-label="Loads to start with">${SETS.map(([t], i) => `<li><button type="button" data-set="${i}" aria-pressed="${!i}"><i style="--x:${i % 3};--y:${Math.floor(i / 3)}"></i><b>${t}</b></button></li>`).join('')}</ul>
<div class="l-in"><div><h2>In the trunk</h2><button type="button" class="btn" id="empty">Empty it</button></div><p id="none" hidden>Nothing yet. Tap a load, or add your own things.</p><ul class="l-cart" id="cart">${L.cart(bag, ORDER)}</ul></div>
<details class="more" id="adds"><summary><span>Add something</span></summary><ul class="l-things" id="things">${SHOWN.map(tile).join('')}<li class="own" data-id="own"><button type="button" class="l-add" id="ownAsk" aria-expanded="false" aria-controls="ownForm">${L.pic(-1)}<b>Something else</b><span>Type its size</span></button>${L.counter(0, 'of your own')}</li></ul>
<form class="l-own" id="ownForm" hidden><p>How big is it, at its longest, widest and highest?</p><div>${[['Length', 'l'], ['Width', 'w'], ['Height', 'h']].map(([t, k]) => `<label>${t}<input name="${k}" type="number" inputmode="decimal" min="1" max="240" step="any" required></label>`).join('')}<label>In<select name="u" aria-label="Unit"><option value="1">inches</option><option value="2.54">cm</option></select></label><button class="btn main">Load it</button></div></form></details>
<details class="more" id="crew"><summary><span>On board</span><em id="crewIs">${L.crew(first.who, first.kids)}</em></summary><div class="l-who" role="group" aria-label="Who’s coming along?">${step('who', 'People', first.who)}${step('kids', 'Child seats', first.kids)}</div><p class="note" id="seat">${L.anchors(car, first.kids)}</p></details>
<details class="more" id="box"><summary><span>${L.boxIs(now)[0]}</span><em>${L.boxIs(now)[1]}</em></summary><p id="size">${L.size(now)}</p></details>
<p class="acts">${acts}</p></div></section>
<section class="sec tint" id="all"><h2 id="count" aria-live="polite">${L.count(R)}</h2><p class="sub" id="order">${L.order(R)}</p><ul class="l-cards l-few" id="few">${L.few(R, car.id, root)}</ul>
<details class="more" id="trunks"><summary><span>All ${cars.length} trunks from above</span></summary><div id="colors">${L.colors({ items: now.items, left: [] })}</div><div id="lists">${L.lists(R, car.id)}</div><p class="note l-key"><i></i> A dashed outline is a trunk nobody has measured. Every drawing has the same scale. Pick any car to load it.</p></details></section>
<section class="sec" id="how"><h2>How we judge</h2><p class="sub">Careful, because trunks aren’t boxes.</p>
<details class="more"><summary><span>What “fits” means</span></summary><div class="fine">
<p><b>Fits</b> means we found a way to pack everything with at least ${L.ROOM} inches to spare. <b>Just fits</b> means less than that.</p>
<p><b>Seats</b> fold only when nobody needs them. With more than five people, the third row stays up.</p>
<p><b>${measured.length} of ${cars.length} were measured</b>, most by the maker and some by testers. For the others nobody has published every size. We take the range of measured trunks like it, and say “should fit” or “can’t tell”.</p>
<p><b>A sedan’s folded seat</b> leaves a low opening, so we let only long flat things through. A pickup’s load may stand up to 20 inches above the rails.</p>
<p><b>What you see</b> is drawn: each car from its measurements, each thing at its size. Real trunks have curves and hooks, so take your own things to the test drive.</p>
<p><b>Three child seats</b> side by side depend on the seats you own. Try them in the car before you buy.</p></div></details>
<details class="more"><summary>Where the trunk sizes come from</summary><table class="t-two l-src"><thead><tr><th scope="col">Car</th><th scope="col">Deep × wide × high</th><th scope="col">From</th></tr></thead><tbody>${[...cars].sort((a, b) => a.name < b.name ? -1 : 1).map(c => `<tr><th scope="row">${esc(c.name)}</th><td>${c.L || c.W || c.H ? [c.L, c.W, c.H].map(v => v ? +v.toFixed(1) : '?').join(' × ') + ' in' : 'Not published'}${c.L3 ? `<small>${c.L3} in deep behind the third row</small>` : ''}</td><td>${c.src ? `<a href="${esc(c.src.url)}">${esc(c.src.name)}</a>${c.of ? `<small>Measured on ${esc(c.of)}.</small>` : ''}${c.note ? `<small>${esc(c.note)}</small>` : ''}` : 'Estimated from measured trunks like it'}</td></tr>`).join('')}</tbody></table></details>
<details class="more"><summary>Where the sizes of the things come from</summary><table class="t-two l-src"><thead><tr><th scope="col">Thing</th><th scope="col">Size</th><th scope="col">Example</th></tr></thead><tbody>${SHOWN.map(id => TH[id]).map(t => `<tr><th scope="row">${esc(t.name)}</th><td>${L.inches(t.d)} in${t.est ? '<small>Our estimate</small>' : ''}</td><td>${t.src ? `<a href="${esc(t.src.url)}">${esc(t.is)}</a>` : esc(t.is)}</td></tr>`).join('')}</tbody></table></details></section>
<noscript><section class="sec"><p class="lead">This page needs JavaScript to load other things. The answers above are for a stroller, two suitcases and a carry-on.</p></section></noscript>`;
  const data = { cars, things: DATA.things, G, sets: SETS.map(([, s]) => s), at: ORDER, now: { car: car.id, ...first } };
  return page({ path: 'fit/', title: 'Will it fit? Load the trunk of any new car with your own things', about: `Stroller, suitcases, dog crate, golf bags: pick what you carry and see which of ${cars.length} new cars take it, with the seats and the trunk drawn to size.`, styles: ['look', 'parts', 'sheet', 'fit'], body,
    more: `<link rel="preload" as="fetch" crossorigin href="${root}pictures/things.json"><link rel="preload" as="image" href="${root}pictures/loads.webp">`, scripts: `<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>${["facts", "load", "fit"].map(f => `<script src="${root}js/${f}.js"></script>`).join("")}${['vendor/three.min.js', 'js/body.js', 'js/trunk.js'].map(f => `<script defer fetchpriority="high" src="${root}${f}"></script>`).join('')}` });
}
