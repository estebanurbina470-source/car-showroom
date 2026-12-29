// Two cars side by side: two names you can change, who each car is for, and the numbers line by line, each under a small picture of its car.
// The home page (js/front.js) and compare/ (js/compare.js, tools/compare-page.mjs) draw their words and lines with it. The pages about one pair use only `names`.
globalThis.Duel = (() => {
  const $ = i => document.getElementById(i), usd = n => '$' + n.toLocaleString('en-US'), near = n => Math.round(n / 100) * 100, near$ = n => usd(near(n)), lb = v => v.toLocaleString('en-US') + ' lb', one = d => +d.toFixed(1), full = c => `${c.b} ${c.n}`, of = c => c.i || c.id, short = c => /^\d/.test(c.n) ? full(c) : c.n; // "Ram 1500", because a number alone names no car
  // What it is, its value, whether lower or higher is better (0: neither), the kind of lead (Facts.LEAD says from when one counts), how it reads, the reason to pick the winner, how the gap reads (from the gap and the two values: totals are counted as they are shown, rounded). A last 1 keeps a line for the page of its own.
  const ROWS = [['Starting price', c => c.p, -1, 'price', usd, 'you want to pay less', d => usd(d) + ' less'], ['Five years to own, estimated', c => c.o, -1, 'own', near$, 'you’ll keep it for years', (d, [a, b]) => `about ${usd(Math.abs(near(a) - near(b)))} less`, 1], ['Gas mileage', c => c.mpg, 1, 'mpg', v => v + ' mpg', 'you want to buy less gas', d => d + ' more miles a gallon'], ['Range', c => c.mi, 1, 'range', v => v + ' mi', 'you drive far between charges', d => d + ' more miles'], ['Trunk', c => c.t === 'Truck' ? null : c.c, 1, 'cargo', v => v + ' cu ft', 'you carry a lot', d => one(d) + ' cu ft more trunk space'], ['Bed', c => c.t === 'Truck' ? c.c : null, 1, 'cargo', v => v + ' cu ft', 'you haul a lot', d => one(d) + ' cu ft more room in the bed'], ['Rear legroom', c => c.l, 1, 'leg', v => v + ' in', 'adults ride in the back', d => one(d) + ' in more legroom'], ['Seats', c => c.s, 1, 'seats', v => v, 'you need more seats', d => d + ' more seat' + (d > 1 ? 's' : '')], ['Power', c => c.hp, 1, 'hp', v => v + ' hp', 'you want more power', d => d + ' hp more'], ['Towing', c => c.tow, 1, 'tow', lb, 'you tow a trailer', d => lb(d) + ' more towing'], ['Length', c => c.len, -1, 'len', v => v + ' in', 'you park in tight spots', d => one(d) + ' in shorter', 1], ['Ground clearance', c => c.cl, 1, 'clear', v => v + ' in', 'you drive on snow or dirt roads', d => one(d) + ' in higher', 1], ['Crash rating', c => c.st, 0, '', v => v + ' of 5 stars', '', () => 'Stars compare cars of a similar weight only', 1]];

  // The two names of a title: each is a chooser under plain words (css/parts.css, .swap). `go` gets the new pair; picking the other car swaps the two.
  function names(boxes, list, go) {
    let two = []; const put = () => {
      const said = two.map(id => /^(\S+ (?!\d))?(.+)$/.exec(list.find(l => l[0] === id)[1])), h = boxes[0].parentNode, long = k => Math.max(said[0][k].length, said[1][k].length + 3); boxes.forEach((b, i) => { b.lastElementChild.value = two[i]; const make = document.createElement('i'); make.textContent = said[i][1] || ''; b.firstElementChild.replaceChildren(make, said[i][2]); });
      h.style.setProperty('--n', long(0)); h.style.setProperty('--m', long(2)); h.classList.toggle('long', long(0) > 18);
    };
    boxes.forEach((b, i) => { b.lastElementChild.replaceChildren(...list.map(([id, n]) => new Option(n, id))); b.lastElementChild.addEventListener('change', e => { const x = [...two]; x[i] = e.target.value; if (x[0] === x[1]) x[1 - i] = two[i]; go(x); }); });
    addEventListener('pageshow', () => two.length && put()); return x => { two = x; put(); };
  }

  // A small picture, cut to the car itself. `ends` is where its nose and tail are in the full picture; `scale` brings the cars of one row to the same scale.
  const mini = (ends, k, src) => `<i class="mini" style="--n:${ends[0]};--k:${k}"><img src="${src}" width="1100" height="630" alt=""></i>`, /* both cars at one scale: the longer one fills the box, and the taller one keeps its roof in it (e[2]: its height, as a share of the photo's) */ scale = l => +Math.min(1 / Math.max(...l.map(e => e[1] - e[0])), .55 / Math.max(...l.map(e => (e[2] || 0) * .573 + .027))).toFixed(3);

  // The words and lines for one pair, as text for the page. `say(c, i, why)` is what stands under a car, `more` adds the lines marked 1.
  function table({ cars, pairs, lead, root = '', more, say }) {
    const BY = Object.fromEntries(cars.map(c => [c.id, c])), big = t => String(t).replace(/^([^ ]+) (.+)$/, '$1<small> $2</small>');
    return (a, b) => {
      const v = [BY[a], BY[b]], why = [[], []], k = scale(v.map(c => c.e)), own = pairs.find(p => p.includes(a) && p.includes(b));
      const rows = ROWS.filter(r => more || !r[7]).map(([t, get, dir, kind, f, reason, gap]) => {
        const x = v.map(get); if (x.some(n => n == null)) return ''; const same = f(x[0]) === f(x[1]), d = (x[0] - x[1]) * dir, far = Math.abs(d) >= lead[kind], w = same || !dir || !far ? -1 : d > 0 ? 0 : 1; if (w >= 0) why[w].push(reason); if (t === 'Seats' && same) return '';
        return `<div role="row"><span role="rowheader">${t}</span>${x.map((n, i) => `<b class="fig${w >= 0 && w !== i ? ' n' : ''}" role="cell">${big(f(n))}</b>`).join('')}<span role="cell">${same ? 'The same' : !dir ? gap() : far ? `${short(v[w])}: ${gap(Math.abs(d), x)}` : 'About the same'}</span></div>`;
      }).join('');
      // What owners complain about, by name only: nobody has checked it, and a car that sells more gets more of it.
      const wrong = more && v.every(c => c.w) ? `<div class="w" role="row"><span role="rowheader">Owners complain about</span>${v.map(c => `<span role="cell">${c.w.length ? c.w.map(t => `<i>${t}</i>`).join('') : '<i>Too early to see a pattern</i>'}<a href="${root}cars/${of(c)}/#owners">See where</a></span>`).join('')}<span role="cell">Sent to the US safety agency. Nobody has checked them</span></div>` : '';
      return { picks: v.map((c, i) => say(c, i, why[i])).join(''), lines: `<div class="h" role="row"><span role="columnheader"></span>${v.map(c => `<span role="columnheader">${mini(c.e, k, `${root}pictures/cars/${of(c)}.webp`)}<b>${short(c)}</b></span>`).join('')}<span role="columnheader"></span></div>${rows}${wrong}`, both: `${root}showroom.html#${v.map(c => c.i ? `${c.i}.${c.u}` : c.id).join('--')}`, own: own && `${root}compare/${own.join('-vs-')}/` };
    };
  }
  // The reasons to pick each of two cars, the first ones first.
  const why = (v, lead) => { const l = [[], []]; for (const [, get, dir, kind, , reason] of ROWS) { const [x, y] = v.map(get), d = (x - y) * dir; if (x != null && y != null && dir && Math.abs(d) >= lead[kind]) l[d > 0 ? 0 : 1].push(reason); } return l; };
  // The page of a car. The hybrid of a gas model (`i` is the model) has its part of the model's page.
  const page = c => `cars/${of(c)}/${c.i ? '#hybrid' : ''}`;
  function put(t) { for (const i of ['picks', 'lines']) $(i).innerHTML = t[i]; $('both').href = t.both; $('full').hidden = !t.own; if (t.own) $('full').href = t.own; }
  // "if you want to pay less, you carry a lot or you tow a trailer."
  const list = l => l.length ? `if ${l.join(', ').replace(/, ([^,]*)$/, l.length > 2 ? ', or $1' : ' or $1')}.` : 'if you simply like it more. It doesn’t win on these figures.';
  // The words under a car on compare/: who it is for, its price, and the way to its own page. `heart(id, name, word)` writes the button that saves it.
  const said = (root, heart) => (c, i, why) => `<div><h2><i class="dot${i ? ' b' : ''}"></i>${short(c)}</h2><p>Choose it ${list(why.slice(0, 3))}</p><p class="d-cash"><b>${usd(c.p)}</b> <span>${c.v}, ${c.y}</span></p><p class="acts"><a class="btn" href="${root}${page(c)}">All about it</a>${heart(of(c), full(c).replace(c.i ? / Hybrid$/ : /$^/, ''), true)}</p></div>`;
  // The institute compares front crashes only between cars of similar weight. How much heavier one of two cars is, in pounds and with a minus where it is the second one: 0 where that's close enough. Where we don't know a weight, a pickup beside another kind of car counts as heavier. two: for each [weight, kind]
  const heavier = ([[a, x], [b, y]]) => a && b ? (Math.abs(a - b) > 500 ? a - b : 0) : (x === 'Truck') === (y === 'Truck') ? 0 : x === 'Truck' ? 1 : -1;
  // How two cars did in the insurance institute's tests, in one line. What both do badly comes first, because choosing the other one doesn't help there. Then a bad result, then the one test where they differ, then who did better in how many. grades: for each car the tests with 1 for Poor to 4 for Good. apart: their weights differ too much to compare the front crashes.
  const WHERE = { front: 'for people in back', corner: 'in the corner crash', side: 'in the side crash', cars: 'at braking for cars', people: 'at braking for people', night: 'with its headlights', belts: 'with its belt reminders', child: 'with child seats' };
  const fits = l => l.find(s => s.length <= 45) || l[l.length - 1];
  const safer = (names, grades, apart) => {
    const [x, y] = grades, both = Object.keys(WHERE).filter(k => x[k] && y[k]), low = both.filter(k => !/^(?:belts|child)$/.test(k) && x[k] < 3 && y[k] < 3).sort((a, b) => x[a] + y[a] - x[b] - y[b])[0], bad = grades.map(g => Object.keys(WHERE).filter(k => g[k] === 1)), one = bad[0].length ? 0 : 1, none = grades.findIndex(g => !Object.keys(g).length);
    if (low) return `${x[low] + y[low] === 2 ? 'Both do badly' : 'Neither does well'} ${WHERE[low]}`;
    if (bad[0].length && bad[1].length) return 'Both have a bad result';
    if (bad[one].length) return bad[one].length === 1 ? `The ${names[one]} does badly ${WHERE[bad[one][0]]}` : `The ${names[one]} has ${['two', 'three', 'four'][bad[one].length - 2] || 'several'} bad results`;
    if (none >= 0) return `The ${names[none]} has no results yet`;
    const fair = both.filter(k => !(apart && /^(?:front|corner)$/.test(k))), won = [0, 1].map(i => fair.filter(k => grades[i][k] > grades[1 - i][k])), n = won.map(l => l.length), more = n[0] < n[1] ? 1 : 0, same = fair.length - n[0] - n[1], as = `The same in ${same} test${same > 1 ? 's' : ''}`;
    if (!n[more]) return `The same in all ${fair.length} tests`;
    if (n[0] + n[1] === 1) return `The ${names[more]} does better ${WHERE[won[more][0]]}`;
    if (!n[1 - more]) return same ? fits([`${as}, and the ${names[more]} wins ${n[more]}`, `${as}, ${names[more]} wins ${n[more]}`]) : `The ${names[more]} wins all ${fair.length} tests`;
    if (n[0] === n[1]) return same ? `${as}, and each wins ${n[0]}` : `Each wins ${n[0]} of ${fair.length} tests`;
    return fits([same && `${names[more]} wins ${n[more]}, ${names[1 - more]} ${n[1 - more]}, ${same} ${same > 1 ? 'are' : 'is'} the same`, `${names[more]} wins ${n[more]} tests, ${names[1 - more]} ${n[1 - more]}`].filter(Boolean));
  };
  return { names, table, why, where: WHERE, safer, heavier, page, of, put, list, said, mini, scale, usd, full, short };
})();
