// "How safe is it?" on a car's page: the insurance institute's tests on the glass car. A tap on a test plays it, and the parts of the two dummies that did not do well light up.
// The results are the institute's, part by part (data/crash.json, tools/import-crash.mjs). The pictures are ours (pictures/crash, data/crash-view.json, drawn by tools/see-crash.mjs): the barriers, the dummies and how far a car folds are the same for every car, and the page says so.
// js/crash.js plays them, the look is css/works.css. How each test goes was read on the institute's own pages (`how`) and in its protocols on 2026-12-29.
const SITE = 'https://www.iihs.org/ratings/about-our-tests/', icon = d => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`, CAR = 'M13 8.5h6q3 0 3 3.2v15.6q0 2.7-2.6 2.7h-6.8q-2.6 0-2.6-2.7V11.7q0-3.2 3-3.2z', top = (more, dots) => `<path d="${CAR}M12.4 15q3.6-1.4 7.2 0"/>` + more + dots, seat = (x, y, on) => `<circle cx="${x}" cy="${y}" r="1.9"${on ? ' class="f"' : ''}/>`;
export const TESTS = [
  { key: 'front', of: 'Front crash, moderate overlap', name: 'Someone in back', few: 'In back', full: 'Front crash, with someone in back', speed: '40 mph', how: 'moderate-overlap-front', what: 'The car goes 40 mph into a barrier that gives way, with two fifths of its front. That stands for two cars that meet head-on. A man drives. Behind him sits someone the size of a small woman or a 12-year-old.', icon: top('<path class="w" d="M6 4.6h11"/>', seat(13.9, 19) + seat(13.9, 25, 1)) },
  { key: 'corner', of: 'Front crash, small overlap', name: 'One corner', few: 'Corner', full: 'Front crash, on one corner', speed: '40 mph', how: 'small-overlap-front', what: 'The car goes 40 mph into a hard wall, with only a quarter of its front. That stands for hitting a tree, a pole or the corner of another car. It is done once on each side.', icon: top('<path class="w" d="M4.5 4.6h8.5"/>', seat(13.9, 19, 1)) },
  { key: 'side', of: 'Side crash', name: 'From the side', few: 'Side', full: 'Side crash', speed: '37 mph', how: 'side', what: 'A block of 4,200 pounds, shaped like the front of an SUV, hits the driver’s side at 37 mph. Both people are the size of a small woman or a 12-year-old.', icon: top('<path class="w" d="M6 15v12"/><path d="M1 21h2.4"/>', seat(13.9, 19, 1) + seat(13.9, 25, 1)) },
  { key: 'cars', of: 'Avoiding other cars', name: 'Cars ahead', few: 'Cars', full: 'Braking for other cars', speed: '31 to 43 mph', how: 'front-crash-prevention-vehicle-to-vehicle', what: 'The car drives toward a stopped car, a motorcycle and a trailer, at 31, 37 and 43 mph. It has to warn the driver in time and brake by itself.', icon: '<path d="M10 2.2v4.3q0 2.5 2.5 2.5h7q2.5 0 2.5-2.5V2.2M10 29.8v-6.3q0-3.3 3-3.3h6q3 0 3 3.3v6.3M11.6 16.8q4.4-2.7 8.8 0M13.6 13.4q2.4-1.3 4.8 0"/>' },
  { key: 'people', of: 'Avoiding pedestrians', name: 'People', full: 'Braking for people on foot', speed: '12 to 37 mph', how: 'front-crash-prevention-pedestrian', what: 'A child runs out between parked cars by day. An adult crosses the road, and walks along it, in the dark. The car has to brake by itself.', icon: '<circle cx="16.5" cy="6" r="2.6"/><path d="M15.8 11.5l-1.2 7.7-3.2 7.8M14.7 19.2l3.9 3.3 1 4.7M15.6 12l-3.9 3.2-.4 3.6M16.2 12.2l3 3.6 3.2.3"/>' },
  { key: 'night', of: 'Headlights', name: 'At night', full: 'Headlights', how: 'headlights', what: 'How far the low and the high beams light the road, straight ahead and in curves, and how much they blind the people coming the other way.', icon: '<path d="M13.5 8.5Q5 8.5 5 16t8.5 7.5q3-7.5 0-15zM19 11.5l8 1.5M19.7 16l8 1.5M19 20.5l8 1.5"/>' },
  { key: 'belts', of: 'Seat belt reminders', name: 'Seat belts', full: 'Seat belt reminders', how: 'seat-belt-reminders', what: 'Whether the car keeps asking people to buckle up, clearly enough and long enough, in front and in back.', icon: '<circle cx="16" cy="6.5" r="3.2"/><path d="M8 27.5v-5.5q0-8 8-8t8 8v5.5M11 15.8l9.7 11.7"/>' },
  { key: 'child', of: 'Child seat anchors', name: 'Child seats', few: 'Child seat', full: 'Fitting a child seat', how: 'LATCH', what: 'How easy it is to find and reach the anchors that hold a child seat. This is about fitting the seat, not about a crash.', icon: '<circle cx="16.5" cy="8" r="2.7"/><path d="M9.5 4.5l1.7 14.2q.3 2.3 2.6 2.3h8.2M9 26.5h15M12.5 21.5l-1 5M21 21.5l1 5M16.8 13.2l.7 4.3h4"/>' },
];
const GRADE = { G: 4, A: 3, M: 2, P: 1 }, WORD = { G: 'Good', A: 'Acceptable', M: 'Marginal', P: 'Poor' }, RANK = ['', 'Lowest of four', 'Second lowest of four', 'Second best of four', 'Best of four'];
// What a weak result of one part of a dummy means, in plain words: for Acceptable, Marginal and Poor. `belt` covers how the belt held the body and where the head went.
const PART = {
  belt: ['the belt could hold them better', 'the belt didn’t hold them well', 'the belt held them badly'], head: ['the head was a little less safe', 'the head was not safe enough', 'the head was in danger'],
  chest: ['the load on the chest was a little high', 'the load on the chest was high', 'the load on the chest was much too high'], hips: ['the load on the hips was a little high', 'the load on the hips was high', 'the load on the hips was much too high'],
  feet: ['the feet and shins were a little less safe', 'the feet and shins were not safe enough', 'the feet and shins were badly protected'], cushion: ['the airbag didn’t cover the whole head', 'the airbag didn’t cover the head well', 'the airbag didn’t protect the head'],
}, NAME = { belt: 'Belt', head: 'Head', chest: 'Chest', legs: 'Hips', hips: 'Hips', feet: 'Feet', cushion: 'Airbag', cage: 'Cabin' }, ORDER = ['belt', 'head', 'chest', 'hips', 'legs', 'feet', 'cushion'];
// What only one car needs to say about a test
const OWN = { 'jeep-wrangler': { people: 'It has no automatic braking for people on foot.' }, 'kia-telluride': { night: 'Cars built after June 2026 light the road far enough, and hardly blind others. Earlier ones got Marginal.' } };

const less = d => ORDER.filter(p => d?.[p] && d[p] !== 'G').map(p => [p, d[p]]), and = l => l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
// Two loads that were as high as each other share one sentence.
const tell = l => { const chest = l.find(([p]) => p === 'chest'), hips = l.find(([p]) => p === 'hips' || p === 'legs'), same = chest && hips && chest[1] === hips[1]; return and(l.filter(x => !same || x !== hips).map(([p, g]) => { const s = (PART[p] || PART.hips)[3 - GRADE[g]]; return same && p === 'chest' ? s.replace('the chest', 'the chest and the hips') : s; })); };
const PIECE = { belt: 'belt', head: 'head', chest: 'chest', hips: 'hips', legs: 'hips', feet: 'feet and shins', cushion: 'airbag' };
// Everybody did well overall: only the weaker spots, in one line. l: [who, what each part got].
const spots = l => { const all = l.map(([who, d]) => [who, less(d)]).filter(x => x[1].length), low = all.some(x => x[1].some(([, g]) => GRADE[g] < 3)); return all.length ? ` ${low ? 'Weaker' : 'A little weaker'}: ${all.map(([who, x]) => who === 'driver' ? `the driver’s ${and(x.map(([p]) => PIECE[p]))}` : `the ${and(x.map(([p]) => PIECE[p]))} of the ${who}`).join(', and ')}.` : ''; };
const BACK = 'passenger in back';
// Two people in one crash: what went wrong for whom. What went wrong stands first, because on a phone the end of it can lie below the screen.
const both = (d, b, n) => { const x = less(d), y = less(b); if (n === 4) return x.length + y.length ? `Both were well protected.${spots([['driver', d], [BACK, b]])}` : `The driver and the ${BACK} were well protected.`;
  const say = (who, l) => `The ${who} was ${n === 3 ? 'less' : 'not'} well protected: ${tell(l)}.`, fine = who => `The ${who} was well protected.`; return x.length && y.length ? `${say('driver', x)} ${say(BACK, y)}` : y.length ? `${say(BACK, y)} ${fine('driver')}` : `${say('driver', x)} ${fine(BACK)}`; };
// What stands in the large answer under a test, for one car
export function did(c, key) {
  const { corner, front, side } = c.tests.parts, gave = r => r?.cabin && r.cabin !== 'G', give = r => gave(r) ? ' The cabin gave way a little.' : '';
  if (key === 'front' && front) return both(front.driver, front.back, GRADE[front.overall]) + give(front);
  if (key === 'side' && side) return both(side.driver, side.back, GRADE[side.overall]) + give(side);
  if (key === 'corner' && corner) { const d = corner['driver side'], p = corner['passenger side'], far = corner.decides === 'passenger side'; if (d.overall === p.overall) return `It got ${WORD[d.overall]} on both sides.${spots([['driver', d.driver]])}${give(d)}`;
    const [s, t, S, T] = far ? [p, d, 'passenger’s', 'driver’s'] : [d, p, 'driver’s', 'passenger’s'], l = less(far ? p.passenger : d.driver), what = [l.length && tell(l).replace('hold them', far ? 'hold the front passenger' : 'hold the driver').replace(/^(the (?:feet and shins|head)) /, `$1 of the ${far ? 'front passenger' : 'driver'} `), gave(s) && 'the cabin gave way a little'].filter(Boolean); return `On the ${T} side it got ${WORD[t.overall]}, on the ${S} side ${WORD[s.overall]}, and the lower one counts.${what.length ? ` There, ${what.join(', and ')}.` : ''}`; }
  if (OWN[c.id]?.[key]) return OWN[c.id][key];
  const r = c.tests.ratings[TESTS.find(t => t.key === key).of], trim = /by trim/.test(r), n = rank(r);
  if (key === 'night') return trim ? c.tests.lights[0] : ['', 'They light too little of the road, or blind others.', 'They light less of the road than they should, or blind others.', 'They light the road well in most of the tests.', 'They light the road far enough, and hardly blind others.'][n];
  if (key === 'belts') return ['', 'It hardly reminds anyone to buckle up.', 'Some of its reminders are too short, too quiet or missing.', 'Its reminders work, but fall a little short of what the institute asks for.', 'It reminds everyone long enough and clearly enough.'][n];
  if (key === 'child') return r === 'Good+' ? 'More seats than needed have anchors that are easy to use.' : ['', 'The anchors are hard to find or to reach.', 'The anchors take some effort to find or to reach.', 'The anchors are a little harder to find or to reach than they should be.', 'Two seats have anchors that are easy to use.'][n];
  return `${['', 'It did badly in these tests.', 'It did not do well in many of these tests.', 'It did well in most of these tests.', 'It did very well in these tests.'][n]}${trim ? ' The result depends on the trim.' : ''}`;
}
const LIST = ['Poor', 'Marginal', 'Acceptable', 'Good'], rank = v => 1 + Math.min(...String(v).replace(/, by trim$|\+$/g, '').split(' or ').map(w => LIST.indexOf(w)));
// The names on the picture: where a line leads, whose part it is and what it got. Someone who did well in everything has one name for all of it.
function marks(c, key, view) {
  const p = c.tests.parts, far = p.corner?.decides === 'passenger side', out = [], at = view.spots[key === 'side' ? 'side' : 'front'], who = { front: [['driver', p.front?.driver], ['back', p.front?.back]], corner: [far ? ['rider', p.corner?.['passenger side'].passenger] : ['driver', p.corner?.['driver side'].driver]], side: [['driver', p.side?.driver], ['back', p.side?.back]] }[key], cage = { front: p.front, side: p.side, corner: p.corner?.[far ? 'passenger side' : 'driver side'] }[key]?.cabin;
  for (const [w, d] of who) { const l = less(d), spot = at[w]; if (!l.length) { out.push([w, 'head', w === 'driver' ? 'Driver' : w === 'back' ? 'In back' : 'Front passenger', 'G', spot.head]); continue; } for (const [q, g] of l) out.push([w, q === 'hips' ? 'legs' : q, NAME[q], g, q === 'cushion' ? [spot.head[0] + 26, spot.head[1] - 16] : spot[q === 'hips' ? 'legs' : q]]); }
  if (cage && cage !== 'G') out.push(['cage', 'cage', NAME.cage, cage, at.cage]); return out.filter(m => m[4]);
}

export const tested = c => TESTS.filter(t => c.tests?.ratings?.[t.of]).map(t => ({ ...t, got: c.tests.ratings[t.of], n: rank(c.tests.ratings[t.of]) }));
// The test that a page opens with: a poor result first, else the crash with the lowest one
export const worst = l => l.find(t => t.n === 1) || l.filter(t => ['front', 'corner', 'side'].includes(t.key)).reduce((a, b) => (b.n < a.n ? b : a));
const word = v => v.replace(/, by trim$/, ''), bars = n => `<span class="grade" data-g="${n}" aria-hidden="true">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(4 - n)}</span>`;

// One test of one car in a few words, for the page with every car (tools/wall.mjs): the parts that light up in its picture, each with its own result, or what the word alone doesn't say. `only`: which version it is about, where it isn't all of them. The long sentence is the car's own `note` (data/crash.json).
const DOORS = { front: 'With four full doors', corner: 'With four full doors', side: 'With four full doors' }, ONLY = {
  'toyota-rav4': { front: 'The plug-in got Marginal' }, 'honda-civic': { front: 'The hatchback got Good' }, 'toyota-corolla': { front: 'Doesn’t count for the hybrid' }, 'subaru-crosstrek': { front: 'If built after November 2026' }, 'kia-telluride': { night: 'Marginal if built before July 2026' }, 'jeep-wrangler': { people: 'It has no such brakes' },
  'chevrolet-trax': Object.fromEntries(TESTS.map(t => [t.key, 'Tested as the 2026 model'])), 'ford-f-150': DOORS, 'ram-1500': DOORS, 'toyota-tacoma': DOORS, 'toyota-tundra': DOORS,
};
export function brief(c, key) {
  const t = tested(c).find(t => t.key === key); if (!t) return null; const p = c.tests.parts, far = p?.corner?.decides === 'passenger side', half = p?.corner?.[far ? 'passenger side' : 'driver side'], r = { front: p?.front, side: p?.side, corner: half }[key], found = {};
  if (r) { const add = (q, g, who = '') => { const n = who + NAME[q].toLowerCase(); if (!found[n] || GRADE[g] < GRADE[found[n]]) found[n] = g; }; for (const [who, d] of key === 'corner' ? [['', far ? r.passenger : r.driver]] : [['', r.back], [key === 'front' ? 'driver’s ' : '', r.driver]]) for (const [q, g] of less(d)) add(q, g, who); if (r.cabin && r.cabin !== 'G') add('cage', r.cabin); }
  const glow = Object.entries(found).map(([n, g]) => [n, GRADE[g]]).sort((a, b) => a[1] - b[1]), best = String(t.got).split(' or ')[0], word = WORD['PMAG'[t.n - 1]];
  return { n: t.n, got: t.got, ...(glow.length ? { glow } : { text: r ? t.n === 4 ? 'No weak spot' : word : /by trim/.test(t.got) ? c.tests.lights?.[1] || `${best} on some trims` : t.got === 'Good+' ? t.got : word }), ...(ONLY[c.id]?.[key] && { only: ONLY[c.id][key] }) };
}
// The institute's award for the whole car, and from when on
export const award = c => { const [, name, later] = /^(Top Safety Pick\+?)(?: if built after (.+))?$/.exec(c.tests?.award || '') || []; return name ? { name, ...(later && { only: `If built after ${later}` }) } : null; };

// The stage: the picture, the words of each test, and the row of tests. js/crash.js fills the picture, with the glass car that the page already shows under "How it works". `view` is the car's part of data/crash-view.json, `art` its part of data/works.json.
export function stage(kit, c, root) {
  const { F, esc, short } = kit, view = kit.crashView[c.id], art = kit.works[c.id], l = tested(c), first = worst(l), own = Object.fromEntries(l.filter(t => ['front', 'corner', 'side'].includes(t.key)).map(t => [t.key, marks(c, t.key, view)])), { tall, spots, ...rest } = view;
  const D = { ...rest, tall, edge: art.line, rims: art.rims, tail: art.tail, marks: own, grades: Object.fromEntries(l.map(t => [t.key, t.n])), speed: Object.fromEntries(l.filter(t => t.speed).map(t => [t.key, t.speed])) };
  return { l, first, html: `<div class="a-see" data-first="${first.key}" data-sheet="${root}pictures/crash/${c.id}.webp"><img width="${art.w}" height="${art.tall}" loading="lazy" alt="${esc(`The ${short(c)} drawn as glass, with two crash test dummies inside`)}"><canvas aria-hidden="true"></canvas><div class="a-marks" aria-hidden="true"></div><p class="a-speed" aria-hidden="true"></p><button type="button" class="a-play" aria-label="Play this test" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="M8 5.5v13l10.5-6.5z"/><path class="b" d="M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z"/><path class="c" d="M12 5.2a6.8 6.8 0 1 1-6.3 4.2M12 1.8v6.8L7.5 5.2z"/></svg><span>Play it</span></button><script type="application/json">${JSON.stringify(D)}</script></div>` };
}
export function row(l, first) {
  return `<ul class="a-tests" data-n="${l.length}" style="--n:${l.length}">${l.map(t => `<li><button type="button" data-t="${t.key}" aria-pressed="${t.key === first.key}">${icon(t.icon)}${bars(t.n)}<b>${t.few ? `<i class="a-long">${t.name}</i><i class="a-few">${t.few}</i>` : t.name}</b><span class="a-got">${/by trim/.test(t.got) ? 'By trim' : t.got}</span></button></li>`).join('')}</ul>`;
}

export function crashPart(kit, c, root, stars, more) {
  if (!c.tests?.parts || !kit.crashView?.[c.id]) return '';
  const { F, esc } = kit, { l, first, html } = stage(kit, c, root), but = F.but(c.tests.ratings), note = [
    // Five stars beside a poor result look like a mistake. The two test different things (https://www.nhtsa.gov/ratings, read 2026-12-28).
    c.crash?.frontal >= 4 && l.some(t => t.key === 'front' && t.n < 3) && 'The government’s front crash has nobody in the back seat, so its stars say nothing about people there.'].filter(Boolean).join(' '), own = Object.values(OWN[c.id] || {}).includes(c.tests.note) ? '' : c.tests.note;
  // What a hybrid takes over from its gas model: everything but the tests that the institute says don't count for it. js/crash.js reads it where the hybrid stands beside another car.
  const kin = c.also?.map(h => h.tests).find(t => t && t !== c.tests), none = kin && l.filter(t => !kin.ratings[t.of]).map(t => t.key); if (kin && tested({ tests: kin }).some(t => t.got !== c.tests.ratings[t.of])) throw new Error(`${c.id}: the hybrid got another result than the gas version. tools/crash.mjs only knows results that are missing.`);
  const all = { SUV: ['SUVs', ''], Truck: ['pickups', 'pickups'], Sedan: ['sedans', 'sedans'] }[c.type]; // the page with every car shows them all in the same test (tools/wall.mjs)
  const ones = l.map(t => `<div class="a-one${t.key === first.key ? ' on' : ''}" data-t="${t.key}"><h3><small>${t.full}</small>${word(t.got)}</h3><p class="a-rank">${bars(t.n)}<span>${RANK[t.n]}</span></p><p>${esc(did(c, t.key))}</p><p class="a-what">${t.what} <span class="a-more">${kit.link('How the test works', SITE + t.how)}<a class="a-all" href="${root}cars/#safety${[t.key === 'front' ? '' : t.key, all[1]].filter(Boolean).map(w => `/${w}`).join('')}">All ${all[0]} in this test</a></span></p></div>`).join('');
  return `<section class="a-crash night" id="safety" data-lb="${c.weight || ''}" data-kind="${c.type}"><div class="a-head"><h2 data-rise>How safe is it? <span class="sub">${c.stars ? `${c.stars} of 5 stars${but || ' in crash tests'}` : `No overall rating yet${but}`}</span></h2></div>
${html}<div class="a-say" aria-live="polite">${ones}</div>
${row(l, first)}
${stars}
<p class="note a-note">${note ? `${esc(note)} ` : ''}<span class="a-own" data-src="${esc(c.tests.src)}">${own ? `${esc(own)} ` : ''}</span>The results are from the Insurance Institute for Highway Safety, checked ${esc(F.day(kit.crashData.checked))}: ${kit.link('all of them', c.tests.src)}. The pictures are our own drawing, and how far a car folds is our guess. Compare front crashes only between cars that weigh about the same.</p>${kin ? `<script type="application/json" class="a-kin">${JSON.stringify({ none, note: kin.note, src: kin.src }).replace(/</g, '\\u003c')}</script>` : ''}${more || ''}</section>`;
}

// Two cars through the same tests at the same moment, on the pages about one pair and on compare/. js/crash.js fetches both from their own pages once this part comes near, and writes the row of tests and the answers. Without a script `table` says how each did.
export function duoPart(kit, p, root, table) {
  const { F, esc, short } = kit, { Duel } = globalThis, names = p.map(c => F.whole(short(c))), l = p.map(c => kit.crashView?.[c.id] && c.tests ? tested(c) : []); if (!l.some(x => x.length)) return '';
  return `<section class="a-crash a-duo night" id="safety"><div class="a-head"><h2 data-rise>How safe are they? <span class="sub">${esc(Duel.safer(names, l.map(x => Object.fromEntries(x.map(t => [t.key, t.n]))), Duel.heavier(p.map(c => [c.weight, c.type]))))}</span></h2></div>
${p.map((c, i) => `<div class="a-side" data-car="${F.key(c)}"><div class="a-room"></div><p class="a-who"><i class="dot${i ? ' b' : ''}"></i><span>${esc(names[i])}</span></p><div class="a-say" aria-live="polite"></div></div>`).join('')}
<ul class="a-tests" style="--n:8"></ul><div class="a-whats"></div>${table ? `<noscript>${table}</noscript>` : ''}
<p class="note a-note"><span class="a-owns">${p.map((c, i) => c.tests?.note ? `<b>${esc(names[i])}.</b> ${esc(c.tests.note)} ` : '').join('')}</span>Good is the best of four results, then Acceptable, Marginal and Poor. They are from the Insurance Institute for Highway Safety, checked ${esc(F.day(kit.crashData.checked))}: <span class="a-links">${p.map((c, i) => c.tests?.src && kit.link(names[i], c.tests.src)).filter(Boolean).join(', ')}</span>. The pictures are our own drawing, and how far a car folds is our guess. Compare front crashes only between cars that weigh about the same.</p></section>`;
}

