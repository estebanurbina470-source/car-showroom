// "RAV4 or CR-V in one minute": what the story of two cars shows, on compare/ and on the pages about one pair. js/story.js plays the cards, and js/film.js loads both when someone presses play.
// It shows only what sets the two apart, at most five things, and ends with who should pick which. The words are written here for any two cars, from compare/two.json (tools/both.mjs), so tools can read them for every pair too.
// Nothing is drawn twice: the photographs, the cabins, the glass cars, the crash tests and the costs come from the cars' own pages, as they do for the parts further down.
globalThis.Both = (() => {
  const F = Facts, { usd } = F, n1 = v => +v.toFixed(1), cap = s => s[0].toUpperCase() + s.slice(1), gap = (v, f) => v.every(c => f(c) != null) ? f(v[0]) - f(v[1]) : 0, lead = (d, kind) => Math.abs(d) >= F.LEAD[kind], ten = (c, a) => { const year = F.fuelCost(c, a); return year ? 10 * a.miles / year : 0; };
  const PARK = 216, NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], WHEELS = { Front: 'front wheels', Rear: 'back wheels', All: 'all four wheels', Four: 'two or four wheels' };
  // How the heat is worked, from what a finger can feel to what the eye has to find, and what moves the car into drive
  const HEAT = { knobs: ['Knobs', 'by feel'], toggles: ['Switches', 'by feel'], buttons: ['Buttons', 'by feel'], fan: ['Buttons and a knob', 'by feel'], split: ['Buttons and the screen', 'half by feel'], sides: ['Arrows by the screen', 'half by feel'], mix: ['Buttons and a small screen', 'half by feel'], both: ['Knobs it shares with the music', 'half by feel'], touch: ['A smooth panel', 'by looking'], screen: ['The touch screen', 'by looking'] };
  const GEAR = { lever: ['A lever', 'between the seats'], push: ['A short lever', 'between the seats'], toggle: ['A switch', 'between the seats'], stalk: ['A stalk', 'behind the wheel'], dial: ['A dial', 'between the seats'] };
  // The tests in the order they are worth showing, and what happens in each
  const TEST = { front: ['A front crash at 40 mph, with someone small in the back seat.', 'someone in back'], corner: ['A front crash at 40 mph that hits only one corner.', 'the corner'], side: ['A 4,200-pound block hits the driver’s side at 37 mph.', 'the side'], people: ['Each car drives toward someone on foot, by day and at night, and has to brake by itself.', 'people'], cars: ['Each car drives toward a stopped one and has to brake by itself.', 'cars'], night: ['How far the headlights light the road without blinding others.', 'headlights'], child: ['How easily a child seat hooks in behind the back seat.', 'child seats'], belts: ['Whether the car keeps reminding everyone to buckle up.', 'belts'] }, WORD = ['No result', 'Poor', 'Marginal', 'Acceptable', 'Good'];

  // Every card gives its words, what stands beside each name (`who`) and how much it tells (`worth`), or nothing where the two are about the same.
  const CARDS = {
    // What moves them: gas, both, or a battery alone, and how far the same money takes each. Where that is the same, the power, and then the wheels.
    power(v, N, a) {
      const [x, y] = v.map(c => c.k), d = v[0].hp - v[1].hp, i = d > 0 ? 0 : 1, apart = v[0].d !== v[1].d, who = v.map(c => `${c.hp} hp${apart ? `, ${WHEELS[c.d]}` : ''}`), four = v.findIndex(c => /All|Four/.test(c.d));
      if (x !== y) {
        const e = x === 'volt' || (x === 'hybrid' && y === 'gas') ? 0 : 1, o = 1 - e, volt = v[e].k === 'volt', gas = v[o].k === 'gas', far = v.map(c => ten(c, a)), told = far.every(Boolean), say = far.map(m => F.far(Math.round(m), a.metric));
        return { worth: 10, light: 'all', who: told ? say.map(m => `${m} on $10`) : who, h: volt ? / Hybrid$/.test(N[o]) ? `Only the ${N[e]} runs without gas` : `The ${N[e]} is electric, the ${N[o]} ${gas ? 'burns gas' : 'is a hybrid'}` : / Hybrid$/.test(N[e]) ? `Only the ${N[e]} has electric motors` : `The ${N[e]} is a hybrid, the ${N[o]} isn’t`,
          p: volt ? 'You charge its battery, mostly at home, and never stop for gas.' : 'Motors and a small battery help its engine, and you never plug it in.' };
      }
      if (lead(d, 'hp')) { const heavy = v[i].lb && v[1 - i].lb && v[i].lb - v[1 - i].lb >= 100 && v[i].hp / v[i].lb < v[1 - i].hp / v[1 - i].lb * 1.04; return { worth: Math.abs(d) / Math.min(...v.map(c => c.hp)) > .22 ? 7 : 4, light: 'all', who, h: `The ${N[i]} has ${Math.abs(d)} hp more`, p: heavy ? `But it also weighs about ${F.units(a.metric).lb(Math.round((v[i].lb - v[1 - i].lb) / 100) * 100)} more, so it won’t feel much quicker.` : 'You feel it when you merge, when you pass and when you climb with a full car.' }; }
      return apart && four >= 0 ? { worth: 5, light: 'wheels', who: v.map(c => cap(WHEELS[c.d])), h: `The ${N[four]} drives ${WHEELS[v[four].d]}`, p: `The ${N[1 - four]} drives its ${WHEELS[v[1 - four].d]} only. With all four you pull away more easily on snow, mud and wet hills.` } : null;
    },
    // Two that burn the same: how far $10 takes each, with the visitor's own prices
    far(v, N, a) {
      const [x, y] = v.map(c => ten(c, a)); if (v[0].k !== v[1].k || !x || !y || (v[0].k !== 'volt' && !lead(gap(v, c => c.mpg), 'mpg')) || Math.max(x, y) / Math.min(x, y) < 1.05) return null;
      const i = x > y ? 0 : 1, more = [x, y].map(m => Math.round(a.metric ? F.km(m) : m)), save = Math.abs(F.fuelCost(v[0], a) - F.fuelCost(v[1], a)), volt = v[0].k === 'volt';
      return { worth: Math.max(x, y) / Math.min(x, y) > 1.25 ? 9 : 6, far: [x, y], volt, h: `On $10 the ${N[i]} goes ${Math.abs(more[0] - more[1])} ${a.metric ? 'kilometers' : 'miles'} further`, p: `That’s with ${volt ? `power at ${a.power}¢ a kWh, charged at home` : `gas at ${F.pump(a)}`}. Over ${F.far(a.miles, a.metric)} a year it saves about ${usd(Math.round(save / 10) * 10)}.`, miles: [x, y].map(m => F.far(Math.round(m), a.metric)) };
    },
    // Inside, on both photographs: how you set the heat, or else how you shift.
    inside(v, N) {
      const q = v.map(c => c.q); if (!q.every(Boolean)) return null; const differ = (k, T) => q.every(o => o[k]) && T[q[0][k]][1] !== T[q[1][k]][1], quote = (k, T) => q.map(o => T[o[k]][0]), all = o => o.heat === 'touch' ? 'there’s only a smooth panel, with nothing to feel for' : 'all of it is on the screen';
      if (differ('heat', HEAT)) { const how = q.map(o => HEAT[o.heat][1]), feel = how.includes('by feel'), i = how.indexOf(feel ? 'by feel' : 'half by feel'), o = 1 - i; return { worth: how[o] === 'by looking' ? 8 : 6, part: 'climate', who: quote('heat', HEAT), h: feel ? `The ${N[i]}’s heat works by feel` : `The ${N[i]} needs fewer looks at a screen`, p: `${feel ? 'You can set it and keep your eyes on the road.' : 'You set some of its heat by feel.'} In the ${N[o]} ${how[o] === 'by looking' ? all(q[o]) : 'you need to look for part of it'}.` }; }
      if (differ('gear', GEAR)) { const s = q.findIndex(o => o.gear === 'stalk'); return { worth: 5, part: 'gear', who: quote('gear', GEAR), h: `${GEAR[q[0].gear][0]} or ${GEAR[q[1].gear][0].toLowerCase()}?`, p: `You shift the ${N[s]} behind the wheel. That keeps the space between the seats free for bags and phones.` }; }
      // Where both work the same way there is something to see, but nothing to choose by.
      return q.every(o => o.heat) ? { worth: 1, part: 'climate', who: quote('heat', HEAT), ...{ 'by feel': { h: 'Both let you set the heat by feel', p: 'You can do it without taking your eyes off the road.' }, 'half by feel': { h: 'Both need a look at the screen', p: 'You set some of the heat by feel, and for the rest you look at a screen.' }, 'by looking': { h: 'Both make you look to set the heat', p: 'There is no knob to feel for in either.' } }[HEAT[q[0].heat][1]] } : null;
    },
    // What differs most in size. Where the back seat or the trunk clearly does, both are seen from the side, with that number drawn in them. Otherwise it is the length, seen from above in two parking spaces.
    size(v, N, a) {
      const U = F.units(a.metric), long = n => a.metric ? U.len(n) : n >= 24 ? U.room(n) : `${n1(n)}\u00a0inch${n1(n) === 1 ? '' : 'es'}`, room = n => U.vol(n1(n)).replace('cu ft', 'cubic feet').replace(/\bL$/, 'liters'), beds = v.map(c => c.t === 'Truck'), d = v[0].len - v[1].len, leg = gap(v, c => c.l), bag = beds[0] === beds[1] ? gap(v, c => c.c) : 0, side = n => n > 0 ? 0 : 1, i = side(d), longer = lead(d, 'len'), size = Math.abs(d);
      const facts = [longer && ['len', i, 'is', `${long(n1(size))} longer`], lead(leg, 'leg') && ['leg', side(leg), 'has', `${long(Math.abs(leg))} more legroom in back`], lead(bag, 'cargo') && ['bag', side(bag), 'has', `${room(Math.abs(bag))} more ${beds[0] ? 'space in the bed' : 'trunk space'}`]].filter(Boolean); if (!facts.length) return null;
      // One sentence for what the heading leaves out: what else the same car has more of, or else the length. w: the car that the heading is about
      const rest = (but, w) => { const all = facts.filter(f => f[0] !== but), own = all.filter(f => f[1] === w), l = own.length > 1 || all.length < 2 ? all : all.slice(0, 1); return l.length ? ` The ${N[l[0][1]]} ${l[0][1] !== w ? l[0][2] : l[0][2] === 'is' ? 'is also' : 'also has'} ${l[0][3]}${l[1] ? ` and ${l[0][2] === l[1][2] ? '' : `${l[1][2]} `}${l[1][3]}` : ''}.` : ''; };
      // How clear each difference is: two inches for the knees, or about two suitcases. Four feet of length say more than either.
      const legs = Math.abs(leg) / 2, bags = beds[0] ? 0 : Math.abs(bag) / 6, worth = size >= 8 || Math.abs(leg) >= 3 || bags >= 1.6 ? 8 : 5;
      if (size < 24 && Math.max(legs, bags) >= 1) {
        const pic = legs >= bags ? 'seat' : 'trunk', w = side(pic === 'seat' ? leg : bag), o = 1 - w, fit = v.map(c => c.l >= 38 ? 2 : c.l >= 35 ? 1 : 0), many = v.map(c => NUM[c.bg] || c.bg);
        if (pic === 'seat') return { worth, pic, small: 'The back seat', who: v.map(c => U.len(c.l)), h: `The ${N[w]} has ${long(Math.abs(leg))} more legroom in back`, p: `${!fit[o] ? `The ${N[o]}’s back seat is best for children or short trips.` : fit[w] === fit[o] ? ['', 'Both are fine for most adults, and tight for tall ones.', 'Adults sit comfortably in either.'][fit[w]] : `Tall adults will find the ${N[o]} tighter.`}${rest('leg', w)}`, note: `The passengers are ${a.metric ? '1.75 m' : '5 ft 9 in'} tall` };
        return { worth, pic, small: 'The trunk', who: v.map(c => U.vol(c.c)), h: `The ${N[w]}’s trunk holds ${room(Math.abs(bag))} more`, p: `${v[w].bg !== v[o].bg ? `It takes about ${many[w]} large suitcases, and the ${N[o]} takes ${many[o]}.` : `Both take about ${many[w]} large suitcases.`}${rest('bag', w)}`, note: `How many suitcases fit is our estimate${v.every(c => c.s > 6) ? '. Both have the third row folded' : v.map((c, k) => c.s > 6 ? `. The ${N[k]}’s third row is folded` : '').join('')}${v.map((c, k) => c.hood ? `. The ${N[k]}’s number includes ${U.vol(c.hood)} under the hood` : '').join('')}` };
      }
      const out = Math.round(v[i].len - PARK), same = size < .5 ? 'The same length' : 'Nearly the same length', more = facts.filter(f => f[0] !== 'len'), one = more.length && more.every(m => m[1] === more[0][1]) ? more[0][1] : -1;
      // "It also has ... and ...", "Still, the RAV4 has ...", or one thing for each
      const tell = one >= 0 ? `${longer ? one === i ? 'It also' : `Still, the ${N[one]}` : `The ${N[one]}`} has ${more.map(m => m[3]).join(' and ')}.` : more.length ? `${longer && more[0][1] === i ? 'It' : `The ${N[more[0][1]]}`} has ${more[0][3]}, and the ${N[more[1][1]]} ${more[1][3]}.` : 'Both give people in back about the same legroom.';
      return { worth, pic: 'park', lens: v.map(c => U.len(c.len)), ...(longer && { long: i, by: long(n1(size)) }), h: longer ? `The ${N[i]} is ${long(n1(size))} longer` : one >= 0 ? `${same}, more room in the ${N[one]}` : `${same}, but not the same inside`, p: `${tell}${out > 4 ? ` ${longer ? tell.startsWith('Still') || one < 0 ? `The ${N[i]}` : 'It' : 'Both'} stick${longer ? 's' : ''} ${long(out)} out of ${a.metric ? 'a 5.5-meter' : 'an 18-foot'} parking space.` : ''}` };
    },
    // How they did in the insurance institute's tests: the one that matters most plays on both cars at once.
    safe(v, N) {
      const g = v.map(c => c.g), keys = Object.keys(TEST).filter(k => g[0][k] && g[1][k]), one = Object.keys(TEST).filter(k => g[0][k] || g[1][k]); if (!one.length) return null;
      const more = Duel.heavier(v.map(c => [c.lb || 0, c.t])), far = k => Math.abs((g[0][k] || 3) - (g[1][k] || 3)), low = k => Math.min(g[0][k] || 9, g[1][k] || 9), moot = k => more && /front|corner/.test(k), hard = k => /^(?:front|corner|side)$/.test(k), all = keys.length ? keys : one, fair = all.filter(k => !moot(k) || low(k) < 3), pool = keys.length ? fair : all, rank = k => (low(k) === 1 ? 100 : 0) + (hard(k) && far(k) ? 40 : 0) + far(k) * 10 + (4 - low(k)) * 6 - Object.keys(TEST).indexOf(k), best = [...pool].sort((a, b) => rank(b) - rank(a))[0]; if (!best) return null;
      // The heading speaks about the test that plays, and one more sentence about the others.
      const said = Duel.safer(N, g, more), at = Duel.where, show = pool.find(k => said.endsWith(at[k])) || best, poor = g.map(o => Object.keys(TEST).filter(k => o[k] === 1)), wins = [0, 1].map(i => pool.filter(k => g[i][k] > g[1 - i][k])), bad = pool.some(k => low(k) < 3); if (!pool.some(far) && !bad && keys.length) return null;
      const others = (i, l) => l.length > 2 ? `in ${['three', 'four', 'five', 'six'][l.length - 3]} others` : l.map(k => at[k]).join(' and ').replace('at braking for cars and at braking for people', 'at braking for cars and people').replace('at braking for people and at braking for cars', 'at braking for cars and people'); let h = said, also = '';
      if (said === 'Both have a bad result') { const i = poor[0].includes(show) ? 0 : 1; also = ` The ${N[i]} does badly here, and the ${N[1 - i]} ${at[poor[1 - i][0]]}.`; }
      else if (/bad results$/.test(said)) { const i = poor[0].length ? 0 : 1, l = poor[i].filter(k => k !== show); h = `The ${N[i]} does badly ${at[show]}`; also = ` It does badly ${others(i, l)} too.`; }
      else if (!said.endsWith(at[show]) && far(show) && keys.length) { const i = g[0][show] > g[1][show] ? 0 : 1, l = wins[1 - i]; h = `The ${N[i]} does better ${at[show]}`; also = l.length ? ` The ${N[1 - i]} does better ${others(1 - i, l)}.` : ''; }
      if (moot(show) && low(show) === 2 && keys.length) { h = `The ${N[g[0][show] < g[1][show] ? 0 : 1]} doesn’t do well ${at[show]}`; if (g[0][show] === g[1][show]) h = said; }
      const apart = moot(show) && keys.length ? ` The ${N[more > 0 ? 0 : 1]} is much heavier, and the institute compares this test only between cars of similar weight.` : '', quiet = v.findIndex(c => c.quiet && show === 'front');
      return { worth: low(show) === 1 ? 10 : hard(show) && far(show) ? 8 : /child|belts/.test(show) ? 3 : bad ? 7 : 5, test: show, who: g.map(o => WORD[o[show] || 0]), marks: g.map(o => o[show] || 0), h, p: `${TEST[show][0]}${apart || also}`, note: `Tests by the Insurance Institute for Highway Safety, drawn by us.${quiet >= 0 ? ` It tested the gas version and doesn’t say whether that counts for the ${N[quiet]}.` : ''}` };
    },
  };

  // The words of a whole story. v: the two cars as they stand in compare/two.json. a: the visitor's numbers (Facts.mine). cost: { h, p } as the page has them, or nothing.
  const MINUTE = 60, LAST = 9, SMALL = { power: 'What moves them', far: 'How far $10 takes you', inside: 'Inside', size: 'Size and room', safe: 'How safe are they?' };
  function words(v, a = F.BASE, cost = null) {
    const N = v.map(Duel.short), two = l => l.map((t, i) => `<span class="j-two"><i class="dot${i ? ' b' : ''}"></i><b>${N[i]}</b> ${t}</span>`).join(''), found = Object.entries(CARDS).map(([k, f]) => { const c = f(v, N, a); return c && { k, small: SMALL[k], ...c }; }).filter(Boolean);
    // At most five, with what it costs. Where there are more, the one that tells the least goes, and what is the same in both only fills a very short story.
    while (found.length > (cost ? 4 : 5) || (found.length > 2 && found.some(c => c.worth < 2))) { const least = Math.min(...found.map(c => c.worth)); found.splice(found.findLastIndex(c => c.worth === least), 1); }
    const why = Duel.why(v.map((c, i) => ({ ...c, o: a.own?.[i] ?? c.o })), F.LEAD), list = l => l.length ? `if ${l.slice(0, 3).join(', ').replace(/, ([^,]*)$/, l.length > 2 ? ', or $1' : ' or $1')}.` : 'if you simply like it more. It doesn’t win on the figures.';
    const cards = [{ k: 'top', small: v[0].b === v[1].b ? `Both from ${v[0].b}` : `${v[0].b} or ${v[1].b}`, h: `${N[0]} or ${N[1]}?`, p: two(v.map(c => v[0].say === v[1].say ? `${{ gas: 'Gas alone', hybrid: 'Gas and electric motors', volt: 'Electric' }[c.k]}${c.mpg ? `, ${c.mpg} miles on a gallon` : ''}.` : c.say)), who: v.map(c => usd(c.p)) }, ...found, cost && { k: 'cost', small: 'What they cost', ...cost }, { k: 'pick', small: 'Our answer', h: 'Which one is for you?', p: two(why.map(list)), who: v.map(c => usd(c.p)) }].filter(Boolean);
    // Everyone gets time to read. What is left of the minute is shared out by length.
    const run = cards.slice(0, -1), long = c => c.h.length + c.p.replace(/<[^>]*>/g, '').length, base = 2.4, share = Math.min(.045, (MINUTE - LAST - run.length * base) / run.reduce((n, c) => n + long(c), 0)); for (const c of run) c.ms = Math.round((base + long(c) * share) * 1000); cards.at(-1).ms = LAST * 1000;
    for (const c of cards) for (const k of ['small', 'h', 'p', 'note']) if (c[k]) c[k] = F.whole(c[k].replace(/(?<=\w)'(?=\w)/g, '’')); return cards;
  }

  // What they cost is read from the page, where it may already be in the visitor's own numbers: what each saves the most on.
  function costs(N) {
    const $ = s => document.querySelector(s), rows = [...document.querySelectorAll('#ownL .m-in li:not(.none)')].map(li => [li.dataset.part, li.querySelector('span').textContent.trim().toLowerCase(), ...[...li.querySelectorAll('b')].map(b => +b.lastChild.textContent.replace(/\D/g, ''))]); if (!rows.length) return null;
    const best = [1, -1].map((k, i) => { const [key, name, d] = rows.map(([key, name, x, y]) => [key, name, (y - x) * k]).sort((p, q) => q[2] - p[2])[0]; return d >= 250 && { key, name, d, i }; }).filter(Boolean).sort((p, q) => q.d - p.d), say = ({ name, d, i }, n) => `${n ? 'the' : 'The'} ${N[i]}${n ? '' : ' saves'} about ${usd(Math.round(d / 100) * 100)} on ${name}`;
    return { h: $('#ownH').textContent, p: `${$('#ownP').textContent}${best.length ? ` ${best.map(say).join(', ')}.` : ''}`, parts: best.map(b => b.key) };
  }

  // data: compare/two.json. ids: the two cars, named as there. root: the way to the front page. ways: for each card the part of the page that says more, and what the link to it says. years: what each costs over five years, with the visitor's numbers.
  function open(data, ids, { root, ways, years }, ...rest) {
    const v = ids.map(id => data[id]), N = v.map(Duel.short), cards = words(v, { ...F.mine(), own: years }, costs(N)), title = `${N[0]} or ${N[1]} in one minute`; cards[0].note = v.map(c => c.by).join('. '); const inside = cards.find(c => c.k === 'inside'); if (inside) inside.note = v.map(c => c.q.by).join('. ');
    for (const c of cards) { if (ways[c.k]) [c.to, c.go] = ways[c.k]; if (c.note) c.note = `${F.whole(c.note)}.`.replace(/\.\.$/, '.'); if (c.marks) c.who = c.who.map((w, i) => `${c.marks[i] ? F.bars(w) : ''}${w}`); }
    for (const c of cards) c.long = c.h.length > 38; const more = c => c.k === 'pick' ? `<p class="acts${N.join('').length > 30 ? ' j-snug' : ''}">${v.map((o, i) => `<a class="btn${i ? '' : ' main'}" href="${root}${Duel.page({ ...o, id: ids[i] })}">${N.join('').length > 18 ? '' : 'See the '}${N[i]}</a>`).join('')}</p>` : undefined;
    return Story.open({ title, head: title.length > 30 ? 'In one minute' : title, cards, more, names: N, stage: kit => stage(kit, { v, ids, cards, root }) }, ...rest);
  }

  function stage(kit, { v, ids, cards, root }) {
    const { $, make, loaded, lim, calm, SOFT, OUT, film, shots, shot, look, run, cam, cue, every, show } = kit, has = k => cards.some(c => c.k === k), card = k => cards.find(c => c.k === k), each = f => [0, 1].map(f), css = (el, o) => { for (const [k, x] of Object.entries(o)) el.style.setProperty(k, x); }; film.classList.add('two'); v.forEach((c, i) => css(film, { [i ? '--sky2' : '--sky']: c.sky || '#dde0e1' }));

    // The photographs. All of them are taken to one scale, so what a car fills of its picture is also how large it is.
    each(i => { const c = v[i], at = `${root}pictures/cars/`, id = Duel.of({ ...c, id: ids[i] }), img = new Image(); if (c.big) { img.sizes = '(max-width:760px) 130vw, 60vw'; img.srcset = `${at}${id}.webp 1100w, ${at}big/${id}.webp 2200w`; } img.src = `${at}${id}.webp`; img.alt = ''; shot(`front${i}`, img, { look: 'front', half: i, size: [1100, 630], box: [c.e[0], c.e[1], ...c.f], real: c.e[1] - c.e[0], ready: loaded(img), bare: true, tuck: !c.r, who: cards[0].who[i] }); });

    // Both cars as glass. They come from their own pages, so they are here before their card only if there was time.
    const glass = []; if (has('power')) each(i => { const el = make('div', 'i-works j-works'), s = shot(`glass${i}`, el, { look: 'glass', half: i, size: [1680, 1000], box: [0, 1, 0, 1], real: 1, who: card('power').who[i] }); s.ready = Works.part(ids[i], root).then(g => { const at = k => +g.see.style.getPropertyValue(`--${k}`); el.append(g.see, g.route); s.box = ['x0', 'x1', 'y0', 'y1'].map(at); s.real = at('size'); return loaded($('.i-pic img', g.see)); }).then(() => { glass[i] = Works.open([el]); el.classList.add('run'); }); });

    const room = card('inside'); if (room) room.plate = true; if (room) each(i => { const el = make('div', 'j-in'), s = shot(`cabin${i}`, el, { look: 'cabin', half: i, size: [1500, 1000], box: [0, 1, 0, 1], cover: true, who: room.who[i] }); s.ready = Works.cabin(ids[i], root).then(g => { for (const o of g.see.querySelectorAll('.on,.hint')) o.classList.remove('on', 'hint'); el.append(g.see); return loaded($('img', g.see)); }); });

    // The crash test that counts most, on both at once and at one scale (js/crash.js). The clock of the card moves it.
    const safe = card('safe'), stages = []; if (safe) { each(i => { const el = make('div', 'j-test'), s = shot(`crash${i}`, el, { look: 'crash', half: i, fill: true, who: safe.who[i] }); s.ready = Crash.take(ids[i], root).then(({ see }) => { see.querySelectorAll('.a-play,.a-speed').forEach(o => o.remove()); see.dataset.first = safe.test; el.append(see); stages[i] = Crash.stage(see); return stages[i].load(); }); }); Promise.all(each(i => shots[`crash${i}`].ready)).then(() => { for (const o of stages) o.mates = stages; }); }

    // A road at night, seen from above. Both start at one line and drive equally fast, and each stops where its $10 are gone.
    const above = (i, more = '') => { const img = new Image(); img.src = `${root}${v[i].up[2] || `pictures/top/${ids[i].replace(/-hybrid$/, '')}.webp`}`; img.alt = ''; img.className = more; return img; }, tag = (i, value) => `<p class="j-is"><span><i class="dot${i ? ' b' : ''}"></i>${Duel.short(v[i])}</span> <b>${value}</b></p>`;
    const far = card('far'); if (far) {
      const el = make('div', `j-road${far.volt ? ' volt' : ''}`, `<div class="j-lanes">${each(i => `<div class="j-lane"><div class="j-trail"><i></i></div><span class="j-run"></span>${tag(i, far.miles[i])}</div>`).join('')}<ol></ol></div>`), cars = each(i => above(i)), most = Math.max(...far.far), per = F.mine().metric ? 1 / 1.609 : 1, step = [10, 20, 25, 50, 100].find(n => most / per / n < 6), s = shot('road', el, { fill: true, ready: Promise.all(cars.map(loaded)) }); cars.forEach((img, i) => el.querySelectorAll('.j-run')[i].append(img)); $('ol', el).innerHTML = Array.from({ length: Math.floor(most / per / step) + 1 }, (_, n) => `<li style="--n:${n * step * per / most}">${n * step || (far.volt ? '$10 of power' : '$10 of gas')}</li>`).join('');
      s.lay = () => { const g = parseFloat(getComputedStyle($('.j-say', film)).paddingLeft) || 20, wide = lim(s.w * .15, Math.min(84, s.w * .22), 176), from = g + wide, way = s.w - g - from - 2, lane = lim(s.h * .36, 60, 190); css(el, { '--car': `${wide}px`, '--from': `${from}px`, '--way': `${way}px`, '--lane': `${lane}px` }); s.go = each(i => way * far.far[i] / most); each(i => css(el.querySelectorAll('.j-lane')[i], { '--go': `${s.go[i]}px` })); };
    }

    // The back seats or the trunks from the side, at one scale, on one ground and beginning at one line (js/size.js)
    const size = card('size'), rooms = [], pic = size?.pic; if (size && pic !== 'park') each(i => { const el = make('div', 'j-room'), s = shot(`room${i}`, el, { look: 'room', half: i, fill: true, keep: true, who: size.who[i] }); s.ready = Size.take(ids[i], root, { legR: v[i].l, cargo: v[i].c }, v[1 - i].l, F.units(F.mine().metric)).then(it => { el.append(it.see); rooms[i] = it; return it.load(); }); s.lay = () => { if (rooms[0] && rooms[1]) Size.level(rooms, pic); }; });
    // Two parking spaces of 9 by 18 feet from above, noses on one line. What one is longer shows at its tail.
    if (pic === 'park') {
      const el = make('div', 'j-park', `<div class="j-lot">${each(i => `<div class="j-bay"><span class="j-run"></span>${tag(i, size.lens[i])}</div>`).join('')}${size.by ? `<p class="j-more"><b>${size.by}</b></p>` : ''}</div>`), cars = each(i => above(i)), bays = [...el.querySelectorAll('.j-bay')], by = $('.j-more b', el), s = shot('park', el, { fill: true, ready: Promise.all(cars.map(loaded)) }); cars.forEach((img, i) => $('.j-run', bays[i]).append(img));
      // The names stand above the spaces or beside them, whichever makes the cars larger.
      s.lay = () => {
        const g = parseFloat(getComputedStyle($('.j-say', film)).paddingLeft) || 20, lens = v.map(c => c.len), long = Math.max(PARK, ...lens.map(n => n + 6)), names = bays.map(b => $('.j-is', b)), more = by ? by.offsetWidth + 14 : 0, w = s.w - g * 2, wide = o => { el.classList.toggle('aside', o); return Math.max(...names.map(n => n.offsetWidth)) + 28; };
        const next = wide(true), beside = Math.min((w - next - Math.max(0, more - (PARK - Math.max(...lens)) * .8)) / long, (s.h - 20) / 2 / 108), above = Math.min((w - more) / long, (s.h - 80) / 2 / 108), out = beside > above, k = out ? beside : above; if (!out) wide(false);
        const line = out ? 0 : 30, left = out ? Math.max(g + next, (s.w - PARK * k) / 2) : (s.w - long * k - more) / 2; css(el, { '--k': `${k}px`, '--line': `${line}px`, '--left': `${left}px`, '--short': Math.min(...lens), '--long': Math.max(...lens), '--row': lens[0] > lens[1] ? 1 : 0 });
        v.forEach((c, i) => { const [L, B] = c.up.map(m => m / .0254), n = names[i]; css(bays[i], { '--len': c.len, '--L': L, '--B': B }); n.style.left = out ? '' : `${Math.min(0, (i || s.y > 50 ? s.w - g : kit.to - s.x) - left - n.offsetWidth)}px`; });
      };
    }

    // The costs, each car on its own (js/sums.js). Only the parts that set them apart keep their name and their light.
    const cost = card('cost'); if (cost) {
      const el = make('div', 'm-two duo j-turn'); el.append($('#ownL').cloneNode(true)); const fig = $('.m-in', el), rows = [...fig.querySelectorAll('li')].reverse().map((li, n) => [li, fig.style.getPropertyValue(`--r${n}`)]), kept = rows.filter(([li]) => cost.parts.includes(li.dataset.part)); el.firstChild.removeAttribute('id'); $('.m-far', el)?.remove(); for (const [li] of rows) if (!cost.parts.includes(li.dataset.part)) li.remove(); fig.classList.toggle('picked', kept.length > 0);
      kept.forEach(([li, r], n) => { li.style.setProperty('--y', `var(--y${n})`); fig.style.setProperty(`--r${n}`, r); }); fig.style.setProperty('--lines', 3); for (const o of el.querySelectorAll('.m-car i[data-part]')) o.classList.toggle('on', cost.parts.includes(o.dataset.part)); const pics = [...el.querySelectorAll('.m-car>img')]; for (const img of pics) img.loading = 'eager'; shot('cost', el, { flat: true, ready: Promise.all(pics.map(loaded)) });
    }

    // Together from both sides, and apart again
    const both = (n, k = 0) => each(i => `${n}${i}`).map(n => shots[n]), aside = i => kit.tall ? [i ? -.07 : .07, 0] : [i ? .05 : -.05, 0];
    const PLAY = {
      top(c, T) { show(['front0', 'front1'], true); both('front').forEach((s, i) => cam(s, look(s), T * .8, OUT, look(s, 1.08, undefined, aside(i)))); },
      power(c, T) { show(['glass0', 'glass1']); both('glass').forEach(s => cam(s, look(s), T * .5, OUT, look(s, 1.08))); for (const g of glass) g.pick(c.light); if (!calm.matches) cue(T * .5, () => { for (const g of glass) g.pick('away'); }); },
      far(c, T) {
        const s = shots.road; show('road'); cam(s, look(s), 0); // Equally fast until each has to stop: it gathers speed, keeps it and slows down, always over the same time
        const up = 700, down = 600, time = T * .52, pace = Math.max(...s.go) / (time - (up + down) / 2); each(i => { const way = s.go[i], all = way / pace + (up + down) / 2, a = pace * up / 2, b = way - pace * down / 2, frames = [{ transform: 'translateX(0)', easing: 'cubic-bezier(.33,0,.67,.33)' }, { transform: `translateX(${a}px)`, offset: up / all }, { transform: `translateX(${b}px)`, offset: 1 - down / all, easing: 'cubic-bezier(.33,.67,.67,1)' }, { transform: `translateX(${way}px)` }], o = { duration: all, delay: 500 }, lane = s.el.querySelectorAll('.j-lane')[i]; run($('.j-run', lane), frames, o); run($('.j-trail i', lane), frames, o); run($('.j-is b', lane), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 500 + all - 200 }); });
      },
      inside(c, T) {
        show(['cabin0', 'cabin1']); both('cabin').forEach((s, i) => { const at = $(`circle[data-i=${c.part}]`, s.el), p = at ? [at.getAttribute('cx') / 1500, at.getAttribute('cy') / 1000] : [.5, .5], ring = s.el.querySelector(`g[data-i=${c.part}] .q-ring`)?.getBBox(), low = ring ? (ring.y + ring.height) / 1000 : 0, lit = on => { for (const g of s.el.querySelectorAll('g,circle')) g.classList.toggle('on', on && g.dataset.i === c.part); s.el.classList.toggle('j-lit', on); }; lit(false); cam(s, look(s, 1.32, p, [0, 0], low), T * .5, SOFT, look(s, 1, [.4, .5])); cue(T * .2, () => lit(true)); });
      },
      size(c, T) {
        if (pic !== 'park') { show(['room0', 'room1']); both('room').forEach(s => cam(s, look(s), 0)); every(t => { for (const o of rooms) o.seek(calm.matches ? 9 : (t - 1100) / 1000, pic); }); return; }
        const s = shots.park; show('park', true); cam(s, look(s), 0); s.el.querySelectorAll('.j-run').forEach((o, i) => run(o, [{ transform: `translateX(${s.w}px)` }, { transform: 'none' }], { duration: 1900, delay: 150 + i * 260, easing: 'cubic-bezier(.16,.84,.3,1)' })); s.el.querySelectorAll('.j-is').forEach((o, i) => run(o, [{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: 1500 + i * 260 })); const more = $('.j-more', s.el); if (more) run(more, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 2500 });
      },
      safe(c, T) { show(['crash0', 'crash1']); both('crash').forEach(s => cam(s, look(s), 0)); for (const o of stages) o.show(c.test, false); every(t => { for (const o of stages) o.seek(calm.matches ? o.end : lim((t - 500) / 1000, 0, o.end)); }); },
      cost(c, T) {
        const s = shots.cost; show('cost', true); cam(s, look(s), 0); const fig = $('.m-in', s.at), floor = fig.getBoundingClientRect().bottom, k = s.fit;
        for (const o of fig.querySelectorAll('.m-car>div>*,.m-car>img,.m-car>.plate')) { const y = (floor - o.getBoundingClientRect().bottom) / k; run(o, [{ transform: `translateY(${lim(y * .92, 0, 900)}px)` }, { transform: 'none' }], { duration: 1700, delay: 250, easing: SOFT }); } fig.querySelectorAll('li').forEach((o, n, l) => run(o, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 900 + (l.length - n) * 130 })); for (const o of fig.querySelectorAll('.m-car>p')) run(o, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 1100 });
      },
      pick(c, T) { show(['front0', 'front1'], true); both('front').forEach((s, i) => cam(s, look(s), 1400, OUT, look(s, .94))); },
    };
    const PIC = { power: 'glass', inside: 'cabin', safe: 'crash', far: 'road', size: pic === 'park' ? 'park' : 'room', cost: 'cost' }, drives = f => { for (const g of glass) f(g?.drive); };
    return { PLAY, needs: c => { const n = PIC[c.k] || 'front'; return shots[n] ? [shots[n]] : both(n); }, hold: on => drives(d => d?.hold(on)), off: () => drives(d => d?.off()), car: () => glass[0] };
  }
  return { words, open };
})();
