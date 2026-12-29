import { WEAK } from './story.mjs';

// Pieces that the car pages, the side by side pages and the trims pages share: features as signs, a car in a garage from above, and the scales with a mark for every car.
export function pieces(kit) {
  const { F, S, Signs, U, CARS, ALSO, esc, usd, name, short, top, versus } = kit;
  const whole = F.whole, text = s => whole(esc(s).replace(/&#39;/g, '’')), icons = (l, few = l.length) => `<ul class="signs">${l.map((o, i) => `<li${i < few ? '' : ' class="rest"'}>${Signs.icon(o.icon)}<span>${text(o.text)}</span></li>`).join('')}</ul>`,
    // On a phone a long list shows its first six, and the row below them opens the others (data-fold, js/look.js)
    six = (name, title, l) => l.length > 8 ? `<div class="s-six" data-fold="${name}"><h3>${title}</h3>${icons(l, 6)}<p class="tap" data-head><span class="when-shut">${l.length - 6} more</span><span class="when-open">Show fewer</span></p></div>` : `<h3>${title}</h3>${icons(l)}`, sign = f => ({ icon: Signs.of(f.name)[0], text: S.plain(f) });
  // A car's name in a title, with an invisible list of all cars on top (js/duel.js fills it), so another car can be picked.
  const swap = (c, label, lead = '') => `<label class="swap">${lead}<b><i>${text(name(c).slice(0, -short(c).length))}</i>${text(short(c))}</b><select aria-label="${label}"></select></label>`;
  // Estimated totals are rounded: a dollar more or less would promise what nobody can know.
  const near$ = n => usd(Math.round(n / 100) * 100), nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  // The number large and its unit small.
  const num = s => String(s).replace(/^([\d.,$]+) (.+)$/, '$1<small> $2</small>'), star = n => `<span class="stars" aria-hidden="true">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
  // Another car named in our words leads to the page that puts the two next to each other. Only the first one becomes a link.
  // A hybrid is held against the hybrid of the car the page is about, where that has one.
  const linked = (c, s, root) => { let t = text(s); for (const o of [...CARS, ...ALSO].filter(o => o.id !== c.id).sort((a, b) => name(b).length - name(a).length)) for (const n of [name(o), short(o)]) { const at = t.indexOf(text(n)); if (at >= 0 && !/<a /.test(t) && !/[\w-]/.test(t[at + text(n).length] || '')) return t.slice(0, at) + `<a href="${versus(o.kin && c.also?.[0] || c, o, root)}">${text(n)}</a>` + t.slice(at + text(n).length); } return t; };

  // What cars of one kind are held against each other on: its name, the word for it in a sentence, the figure, which way is better, how it reads, a word for either end, and how a lead reads.
  const measures = c => [['Price', 'price', o => o.price, -1, usd, ['lowest', 'highest'], n => `${usd(n)} less`], c.fuel === 'Electric' ? ['Range', 'range', o => o.range, 1, U.dist, ['longest', 'shortest'], n => `${U.dist(n)} further`] : ['Gas mileage', 'gas mileage', o => o.fuel === 'Electric' ? null : o.mpg, 1, U.mpg, ['best', 'worst'], n => `${U.mpg(n)} better`],
    ['Five years to own', 'five-year cost', o => F.perMile(o)?.all, -1, near$, ['lowest', 'highest'], (n, two) => `about ${usd(F.apart(...two))} less`], ['Back seat legroom', 'back seat room', o => o.legR, 1, U.len, ['roomiest', 'tightest'], n => `${U.len(+n.toFixed(1))} more`], c.type === 'Truck' ? ['Towing', 'towing', o => o.tow, 1, U.lb, ['highest', 'lowest'], n => `${U.lb(n)} more`] : ['Trunk', 'trunk space', o => F.cargoRow(o) === F.cargoRow(c) ? o.cargo : null, 1, U.vol, ['largest', 'smallest'], n => `${U.vol(+n.toFixed(1))} more`],
    ['Power', 'power', o => o.hp, 1, n => `${n} hp`, ['strongest', 'weakest'], n => `${n} hp more`], ['Length', 'easy parking', o => o.len, -1, U.len, ['shortest', 'longest'], n => `${U.len(+n.toFixed(1))} shorter`]];
  // One line with a mark for every car of the kind and a dot for each car this page is about. The better end is always on the right. Null when too few have the figure.
  function scale(cs, [, , get, dir, f], group) {
    const l = group.map(o => [o, get(o)]).filter(x => x[1] != null); if (l.length < 5 || cs.some(c => get(c) == null)) return null; const all = l.map(x => x[1]), lo = Math.min(...all), hi = Math.max(...all), x = n => ((dir > 0 ? n - lo : hi - n) / (hi - lo || 1)).toFixed(3);
    return { l, best: l.reduce((a, b) => (b[1] - a[1]) * dir > 0 ? b : a), html: `<div class="strip" aria-hidden="true">${l.filter(o => !cs.includes(o[0])).map(([o, n]) => `<i style="--x:${x(n)}" data-n="${esc(name(o))}" data-v="${esc(f(n))}"></i>`).join('')}${cs.map((c, i) => `<b${i ? ' class="b"' : ''} style="--x:${x(get(c))}"></b>`).join('')}</div>` };
  }

  // A common garage from above with the car in it, everything at one scale. The nose stands at the wall, so what is left is behind the car.
  const WALL = 4.5, r1 = n => +n.toFixed(1);
  function garage(c, [t, g], root, head = `${t}<small>${U.room(g.wid)} by ${U.room(g.len)} inside</small>`) {
    const pic = top[c.id]; if (!pic) return ''; const [pl, pw] = pic.size.map(n => n / .0254), r = F.fit([c], g), w = g.len + WALL * 2, h = g.wid + WALL * 2, free = g.len - c.len, side = (g.wid - c.wid) / 2, y0 = (h - g.doorW) / 2, mid = h / 2, x = WALL + c.len / 2, gap = (WALL + mid - c.wid / 2) / 2;
    const tag = (tx, ty, s, bad) => `<text x="${r1(tx)}" y="${r1(ty)}"${bad ? ' class="bad"' : ''}>${s}</text>`, words = r.checks.filter(q => q[0] === r.level).slice(0, r.level === 2 ? 2 : 3).map(q => q[1]);
    const back = free < 0 ? tag(w - WALL - 5, h - gap + 3, `${U.room(-free)} too long`, 1) : free < 12 ? '' : free < 48 ? `<text class="up" transform="translate(${r1(WALL + c.len + free / 2 + 3.4)} ${r1(mid)}) rotate(-90)">${U.room(free)}</text>` : tag(WALL + c.len + free / 2, mid + 3.4, U.room(free));
    return `<li><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`${t} garage from above with the ${name(c)} in it. ${r.word}.`)}" style="--w:${w}"><path class="floor" d="M${WALL} ${WALL}H${w}V${h - WALL}H${WALL}Z"/><path class="wall" d="M${w - WALL / 2} ${r1(y0)}V${WALL / 2}H${WALL / 2}V${h - WALL / 2}H${w - WALL / 2}V${r1(y0 + g.doorW)}"/><path class="door" d="M${w - WALL / 2} ${r1(y0)}V${r1(y0 + g.doorW)}"/><image href="${root}${pic.src || `pictures/top/${c.id}.webp`}" x="${r1(x - pl / 2)}" y="${r1(mid - pw / 2)}" width="${r1(pl)}" height="${r1(pw)}"/>${back}${side > 15 ? tag(x, gap + 5, U.room(side)) : ''}</svg><h3>${head}</h3><p data-level="${r.level}"><b>${r.word}</b>${esc(words.join('. '))}.</p></li>`;
  }

  // A list of recalls behind its title, or a plain line when none were found. `to` is where one car can be checked, `who` the car when two share a page.
  const cut = s => esc(String(s).split(/\.\s*Owner notification/)[0].replace(/\.?$/, '.'));
  const MEANS = 'A recall covers some cars of a model, not all of them, and the repair is free. More recalls does not mean a less safe car.', recalls = (l, where, to, who, note) => l == null ? '' : l.length ? `<details class="more"><summary>${who ? who + ': ' : ''}${l.length} ${l.length > 1 ? 'recalls' : 'recall'} in ${where}</summary><ul class="why">${l.map(r => `<li>${esc(r.summary)}<span>${esc(r.risk)} ${cut(r.fix)} ${esc(F.day(r.date))}, recall ${esc(r.id)}.</span></li>`).join('')}</ul>${note ? `<p class="note">${note}</p>` : ''}</details>` : `<p class="r-none"><b>Recalls in ${where}</b><span>None found when we checked. <a href="${to}">Check one car by its VIN</a></span></p>`;
  // Both countries' recalls of one car, in one line when neither has any.
  const calls = c => { const R = kit.recallData, ca = R.canada, us = R.cars[c.id], to = 'https://www.nhtsa.gov/recalls', l = ca?.cars[c.id]; return us && l && !us.length && !l.length ? `<p class="r-none"><b>No recalls found</b><span>In the United States or Canada, when we checked. Check one car by its VIN: <a href="${to}">US</a>, <a href="${ca.vinCheck}">Canada</a></span></p>` : `${recalls(us, 'the United States', to, '', MEANS)}${ca ? recalls(l, 'Canada', ca.vinCheck, '', MEANS) : ''}`; };
  const tests = c => [['Front crash', c.crash?.frontal], ['Side crash', c.crash?.side], ['Rollover', c.crash?.rollover]].filter(x => x[1]);
  const rated = c => `<div><p class="s-big">${c.stars ? `${star(c.stars)}<b>${c.stars} of 5 stars overall</b>` : `<b>No overall crash rating yet</b>`}</p><p class="s-who">${c.stars ? 'From the US government’s crash tests.' : tests(c).length ? 'The US government has finished only some of its tests.' : `The US government has not rated this ${c.year} version.`}</p></div>`;
  const tested = c => tests(c).length ? `<dl class="tests">${tests(c).map(([t, n]) => `<div><dt>${t}</dt><dd>${star(n)}${n} of 5</dd></div>`).join('')}</dl>` : '';
  // The government's stars in one row under the institute's tests, and the institute's award where there is one
  const stars = c => { const l = tests(c), cell = (t, n) => `<div><dt>${t}</dt><dd>${star(n)}<span>${n} of 5</span></dd></div>`; return `<dl class="a-gov">${c.stars ? cell('US government, overall', c.stars) : `<div><dt>US government, overall</dt><dd><b>${l.length ? 'Not finished testing' : 'Not tested yet'}</b></dd></div>`}${l.map(x => cell(...x)).join('')}${c.iihs ? `<div class="a-prize"><dt>Award of the insurance institute</dt><dd><b>${esc(c.iihs)}</b></dd></div>` : ''}</dl>`; };
  // What the insurance institute found, in one line: its award, or what went badly.
  const badly = c => Object.keys(WEAK).filter(k => F.grade(c.tests?.ratings?.[k]) === 1).map(k => WEAK[k]);
  const award = c => { const bad = badly(c); return `<div class="s-iihs">${c.iihs ? `<b>${esc(c.iihs)}</b><p>Award from the Insurance Institute for Highway Safety.</p>` : bad.length ? `<b>${['', 'One', 'Two', 'Three'][bad.length]} bad result${bad.length > 1 ? 's' : ''}</b><p>${kit.cap(kit.list(bad))}, in the tests of the Insurance Institute for Highway Safety. It gave this ${c.year} version no award.</p>` : `<b>No Insurance Institute award</b><p>The Insurance Institute for Highway Safety lists none for this ${c.year} version.</p>`}</div>`; };
  // Each of the institute's results as four small bars and its word, the one with a passenger in back first. `about` says what the results don't cover.
  const graded = v => `${F.bars(v)}<span>${esc(v)}</span>`;
  // The grades of all its tests in a few words: "5 good, 3 acceptable, 1 poor".
  const tally = l => { const n = [4, 3, 2, 1].map(g => [l.filter(t => F.grade(t[1]) === g).length, ['poor', 'marginal', 'acceptable', 'good'][g - 1]]).filter(t => t[0]); return n.length > 1 || l.length < 2 ? n.map(t => t.join('\u00a0')).join(', ') : `All ${l.length} ${n[0][1]}`; };
  const institute = c => { const l = F.graded(c.tests?.ratings), more = `${c.tests?.note ? `${text(c.tests.note)} ` : ''}`; return l.length ? `<div class="s-inst"><h3>In the insurance institute’s tests</h3><ul class="grades">${l.map(([t, v]) => `<li><span>${t}</span><b>${graded(v)}</b></li>`).join('')}</ul><p class="note">Good is the best result, then Acceptable, Marginal and Poor. ${more}Checked ${esc(F.day(kit.crashData.checked))}. ${kit.link('See the results', c.tests.src)}.</p></div>` : more ? `<p class="note"><span class="a-own" data-src="${esc(c.tests.src)}">${more}</span>${kit.link('See its results', c.tests.src)}.</p>` : ''; };
  // Every single crash result of a car. On a phone all of them stand behind one line, which says how the car did. An award is news, and so is a bad result, so these always stand before them.
  const crashes = c => {
    const l = tests(c), g = F.graded(c.tests?.ratings), news = c.iihs || badly(c).length, one = `${tested(c)}${news ? '' : award(c)}${institute(c)}`, few = l.map(([t, n]) => `${t.replace(' crash', '').toLowerCase()} ${n}`);
    const did = [few.length && `${kit.cap(kit.list(few))} of 5 stars.`, g.length && `Insurance institute: ${tally(g).replace(/^A/, 'a')}.`].filter(Boolean).join(' ');
    return `${news ? award(c) : ''}${did ? `<div class="s-by" data-fold="tests"><h3 class="tap" data-head>Crash by crash<span class="gist">${did}</span></h3><div class="rest">${one}</div></div>` : one}`;
  };
  // Two of them as a page's title, each on a line of its own. The longer line sets the size of the letters.
  // Long names leave out the makes on a small phone (css/sheet.css), and `--m` is the longest line then.
  const versusTitle = ([a, b]) => { const [n, m] = [name, short].map(f => Math.max(f(a).length, f(b).length + 3)); return `<h1 style="--n:${n};--m:${m}"${n > 18 ? ' class="long"' : ''}>${swap(a, 'First car')} ${swap(b, 'Second car', 'or ')}</h1>`; };
  // The car from above with its length and width, every car at the same scale. The width leaves out the mirrors, so its line runs from door to door.
  function sized(c, root) {
    const pic = top[c.id]; if (!pic) return ''; const [pl, pw] = pic.size.map(n => n / .0254), W = 318, H = 164, all = c.len + 66, x0 = (W - all) / 2, x1 = x0 + c.len, mid = (H - 26) / 2, y0 = mid - c.wid / 2, y1 = mid + c.wid / 2, low = Math.max(y1, mid + pw / 2) + 9, side = x1 + 12, end = (x, y, up) => up ? `M${r1(x - 3.5)} ${r1(y)}h7` : `M${r1(x)} ${r1(y - 3.5)}v7`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`The ${name(c)} from above: ${U.len(c.len)} long, ${U.len(c.wid)} wide without the mirrors.`)}"><image href="${root}${pic.src || `pictures/top/${c.id}.webp`}" x="${r1(x0 + c.len / 2 - pl / 2)}" y="${r1(mid - pw / 2)}" width="${r1(pl)}" height="${r1(pw)}"/><path d="M${r1(x0)} ${r1(low)}H${r1(x1)}${end(x0, low)}${end(x1, low)}M${r1(side)} ${r1(y0)}V${r1(y1)}${end(side, y0, 1)}${end(side, y1, 1)}"/><text x="${r1(x0 + c.len / 2)}" y="${r1(low + 15)}" text-anchor="middle">${U.len(c.len)}</text><text x="${r1(side + 7)}" y="${r1(mid + 4)}">${U.len(c.wid)}</text></svg>`;
  }

  return { text, whole, swap, sized, versusTitle, icons, six, sign, near$, nth, num, star, linked, measures, scale, garage, recalls, calls, tests, rated, tested, award, graded, tally, crashes, stars };
}
