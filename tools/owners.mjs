import { pieces } from './pieces.mjs';

// What owners report to the US safety agency about a car (data/owners.json), next to a see-through drawing of it with the parts they mean (pictures/parts, data/parts.json).
// tools/car-page.mjs puts it after the crash tests, tools/pair-page.mjs shows two cars beside each other. js/owners.js lights the part a report is about. The look is css/sheet.css.
// Nobody checks these reports, people only write when something goes wrong, and a car that sells more gets more of them. So no page ranks or compares cars by their number.
const WHO = { family: 'What parents report', 'taxi-rideshare': 'What drivers for hire report', commuter: 'What commuters report', work: 'What people report who work with it' };
const few = n => n.toLocaleString('en-US'), quote = s => s.replace(/"([^"]*)"/g, '‘$1’'), years = l => l.length > 2 ? `${l[0]} to ${l.at(-1)}` : l.join(' and ');

// Where the numbers stand above the car, in hundredths of its width: each one over its part, and as far apart as fingers need.
export function spread(at, gap, lo, hi) {
  const order = at.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), heaps = [], mid = h => h.sum / h.n;
  order.forEach(([x], k) => { let h = { sum: x - k * gap, n: 1 }; while (heaps.length && mid(heaps.at(-1)) >= mid(h)) { const o = heaps.pop(); h = { sum: h.sum + o.sum, n: h.n + o.n }; } heaps.push(h); });
  const out = []; let k = 0; for (const h of heaps) for (let j = 0; j < h.n; j++, k++) out[order[k][1]] = Math.min(hi - (at.length - 1) * gap, Math.max(lo, mid(h))) + k * gap; return out;
}

// The car, a thin line from every number to its part, and the numbers as buttons. TOP is where the lines stop leaning and run straight down, just above the roof. LOW is where the page cuts the picture off, just under the wheels.
const TOP = 110, LOW = 940;
function drawing({ esc, short }, c, l, art, root) {
  const { w, tall, parts } = art, pct = (n, of) => +(n / of * 100).toFixed(3), x = l.map(p => pct(parts[p.part].at[0], w)), wide = spread(x, 8.2, 4, 96), slim = spread(x, 12, 7, 93), one = n => n.toFixed(2);
  return `<div class="o-see"><div class="o-car" data-tall="${pct(tall, w)}" style="aspect-ratio:${w}/${LOW}"><img data-near src="${root}pictures/parts/${c.id}.webp" width="${w}" height="${tall}" loading="lazy" alt="${esc(`The ${short(c)} drawn see-through${l.length ? ', with the parts that owners write about marked in red' : ''}`)}">${l.map((p, i) => `<b data-i="${i}" style="left:${x[i]}%;top:${pct(TOP, LOW)}%;height:${pct(parts[p.part].at[1] - TOP, LOW)}%"></b>`).join('')}</div>
<div class="o-nums" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${[['a', wide], ['b', slim]].map(([k, at]) => l.map((p, i) => `<path class="${k}" data-i="${i}" d="M${one(at[i])} 0L${one(x[i])} 100"/>`).join('')).join('')}</svg>${l.map((p, i) => `<button type="button" tabindex="-1" data-i="${i}" style="--a:${one(wide[i])}%;--b:${one(slim[i])}%">${i + 1}</button>`).join('')}</div></div>`;
}

// What the pages below share: a link, and where a sentence comes from. Reports and recalls go by their number, pages by name. `skip` is the report that is quoted right above.
const linked = ({ esc }) => (to, t) => `<a href="${esc(to)}">${esc(t)}</a>`, no = s => s.url.split('=').pop();
const KINDS = [['complaint', n => n > 1 ? 'Reports' : 'Report', no], ['recall', n => n > 1 ? 'Recalls' : 'Recall', s => s.name.replace(/^NHTSA recall /, '').replace(/^(\w+) recall announcement$/, '$1’s announcement')], ['page', () => 'Source', s => s.name]];
const from = (kit, src, skip) => `<p class="o-src">${KINDS.map(([k, t, n]) => { const l = src.filter(s => s.kind === k && s.url !== skip); return l.length ? `${skip && k === 'complaint' ? `More ${t(2).toLowerCase()}` : t(l.length)}: ${l.map(s => linked(kit)(s.url, n(s))).join(', ')}.` : ''; }).filter(Boolean).join(' ')}</p>`, recalled = p => p.src.some(s => s.kind === 'recall');
const MORE = 'Nobody has checked them, and a car that sells more gets more, so don’t compare totals.', EVEN = 'Owners sent these to the US safety agency (NHTSA). Nobody has checked them, and people only write when something goes wrong. A car that sells more gets more of them, so we don’t rank cars by them.', EARLY = 'Too early to see a pattern.', WORD = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven' };

export function ownersPart(kit, c, root) {
  const { F, esc, short, day, and, owners, parts } = kit, o = owners.cars[c.id]; if (!o) return ''; const { text } = pieces(kit), S = globalThis.Steps, art = parts[c.id], l = o.problems.filter(p => art?.parts[p.part]), them = c.type === 'Truck' ? 'trucks' : 'cars', a = linked(kit);
  if (o.problems.length > l.length) console.warn(`${c.id}: ${o.problems.length - l.length} problems have no place on the car yet. Run tools/see-through.mjs.`);
  const row = (p, i) => { const s = p.said, much = p.n ? `${p.about ? 'About ' : ''}${few(p.n)} of ${few(o.of)}` : 'Not counted', tile = art.parts[p.part], fix = recalled(p);
    return `<li data-lit="${[...tile.box, ...tile.from].join(' ')}"${i ? '' : ' class="on"'} style="--n:${p.n ? (p.n / o.of * 100).toFixed(1) : 0}%"><h3><button type="button" aria-expanded="true" aria-controls="o-${i}"><span>${i + 1}</span><b>${text(p.title)}</b><small>${much}${fix ? '<i>Recalled</i>' : ''}</small></button></h3><div class="o-say" id="o-${i}">${s ? `<blockquote>“${text(quote(s.text))}”</blockquote><p class="o-by">Owner of a ${s.year} ${text(short(c))}, ${a(s.url, F.day(s.date))}</p>` : ''}<p>${text(p.text)}</p>${from(kit, p.src, s?.url)}</div></li>`; };
  // Below: what each kind of buyer writes, and what owners like where we found any.
  const rows = [o.recalled && [l.length ? 'Recalled too' : 'Recalled already', o.recalled.map(t => ({ text: t, src: [] })), true], ...(o.buyers || []).map(b => [WHO[b.who], [b]]), o.likes?.length && [o.likes.length > 1 ? 'What some drivers like' : 'What one driver likes', o.likes]].filter(Boolean), more = rows.length ? `<div class="o-who">${rows.map(([t, l, shown], i) => `<div${shown ? '' : ` data-fold="by-${i}"`}><h3${shown ? '' : ' data-head'}>${t}</h3><div class="rest">${l.map(b => `${b.title ? `<h4>${text(b.title)}</h4>` : ''}<p>${text(b.text)}</p>${b.src.length ? from(kit, b.src) : ''}`).join('')}</div></div>`).join('')}</div>` : '';
  const fine = [l.length && `People only write to the agency (NHTSA) when something goes wrong. We read the reports on ${F.day(owners.checked)}. The number of a report opens the agency’s own record of it, as raw data.`, ...(o.notes || []).map(n => text(n)), l.some(recalled) && `“Recalled” means the maker has called some of those cars back for a free repair. The recall may not cover a new ${c.year} model.`, l.length && 'The see-through car is our own drawing. It shows roughly where a part sits, not what it looks like.', o.more?.length && `Owners also rate it at ${o.more.map(m => a(m.url, m.name)).join(' and ')}.`].filter(Boolean);
  const notes = l => l.map(t => `<p>${t}</p>`).join('');
  return `<section class="sec" id="owners"><div class="open"><h2 data-rise>What owners complain about</h2><p class="sub">${l.length ? `${few(o.of)} complaints about ${years(o.years)} ${them}.` : EARLY}</p><p class="lead">${text(l.length ? o.sum : o.sum.replace(/^Too few reports to see a pattern\. /, ''))}</p></div>
${l.length ? `<div class="o-two">${drawing(kit, c, l, art, root)}<div><p class="o-head">Owners sent these to the US safety agency. ${MORE}<span>How often</span></p><ol class="o-list">${l.map(row).join('')}</ol></div></div>` : ''}
${more}<div class="fine">${l.length ? `<div data-fold="by-notes"><h3 class="tap" data-head>More about these reports</h3><div class="rest">${notes(fine)}</div></div>` : notes(fine)}</div></section>`;
}

// Two cars side by side: the three most common complaints of each, never by how many. A longer list for one of them would look like a verdict.
// Each car is drawn with its own three places. A tap on a number or a line lights the part and says what owners write about it, right below (js/owners.js).
export function ownersBeside(kit, p, root) {
  const { short, owners, parts } = kit, { text } = pieces(kit), l = p.map(c => owners.cars[c.id]); if (!l.every(Boolean)) return '';
  const half = (c, k) => { const o = l[k], art = parts[c.id], seen = o.problems.filter(q => art.parts[q.part]).slice(0, 3), n = o.problems.length;
    const row = (q, i) => { const tile = art.parts[q.part]; return `<li data-lit="${[...tile.box, ...tile.from].join(' ')}"${i ? '' : ' class="on"'}><h4><button type="button" aria-expanded="true" aria-controls="o-${k}-${i}"><span>${i + 1}</span><b>${text(q.title)}</b>${recalled(q) ? '<small>Recalled</small>' : ''}</button></h4><div class="o-say" id="o-${k}-${i}"><p>${text(q.text)}</p></div></li>`; };
    return `<div data-fold="own${k}"><h3 data-head>${text(short(c))}<span class="gist">${text(n ? seen.map(q => `${q.title}.`).join(' ') : o.sum)}</span></h3><div class="rest"><div class="o-half">${drawing(kit, c, seen, art, root)}${n ? `<ol class="o-list">${seen.map(row).join('')}</ol>` : `<p class="v-then">${text(o.sum)}</p>`}</div><p class="acts"><a class="btn" href="${root}cars/${c.id}/#owners">${n > 3 ? `See all ${WORD[n] || n} on the car` : n ? 'Read what owners wrote' : 'What we know so far'}</a></p></div></div>`; };
  return `<section class="sec" id="owners"><div class="open"><h2 data-rise>What owners complain about</h2><p class="sub">The most common ones.</p></div><div class="v-two h-two">${p.map(half).join('')}</div><p class="note">${EVEN} The see-through cars are our own drawings and show roughly where a part sits.</p></section>`;
}

// The cars of one ranking: what owners complain about most, and what this kind of buyer writes where we found it. The first six cars, then any others with such a line.
const ASKS = { families: 'family', 'three-kids': 'family', 'taxi-and-ride-share': 'taxi-rideshare', 'long-commutes': 'commuter', towing: 'work' }, THEY = { family: 'Parents', 'taxi-rideshare': 'Drivers for hire', commuter: 'Commuters', work: 'People who work with it' };
export function ownersOf(kit, g, picks, root) {
  const { esc, name, still, owners } = kit, { text } = pieces(kit), who = ASKS[g.id], line = c => owners.cars[c.id].buyers?.find(b => b.who === who), cars = picks.map(p => p.c).filter((c, i, l) => owners.cars[c.id] && l.findIndex(o => o.id === c.id) === i), show = cars.filter((c, i) => i < 6 || line(c)), few = show.length > 4 ? 3 : 4; if (!show.length) return '';
  const row = c => { const o = owners.cars[c.id], b = line(c); return `<li><a href="${root}cars/${c.id}/#owners"><i>${still(c, root, '(max-width:760px) 40vw, 200px', true)}</i><b>${text(name(c))}</b></a><div>${o.problems.length ? `<ul>${o.problems.slice(0, 3).map(q => `<li>${text(q.title)}${recalled(q) ? '<small>Recalled</small>' : ''}</li>`).join('')}</ul>` : `<p>${text(o.sum)}</p>`}${b ? `<p><b>${THEY[who]}.</b> ${text(b.text)}</p>${from(kit, b.src)}` : ''}</div></li>`; };
  return `<section class="sec" id="owners"><div class="open"><h2 data-rise>What their owners complain about</h2><p class="sub">Good to know before you pick.</p></div><ul class="o-cars">${show.slice(0, few).map(row).join('')}</ul>${show.length > few ? `<details class="more"><summary>${show.length - few} more cars</summary><ul class="o-cars">${show.slice(few).map(row).join('')}</ul></details>` : ''}<p class="note">${EVEN} Each car’s page shows them all, in owners’ own words.</p></section>`;
}

// “The rear window shatters” is a heading; in a sentence it is “the rear window shattering”.
const DOING = { shatters: 'shattering', goes: 'going', go: 'going', fails: 'failing', drains: 'draining', drops: 'dropping', pops: 'popping', shakes: 'shaking', freezes: 'freezing', break: 'breaking', 'will not fill': 'not filling' }, DOES = new RegExp(`^((?:The|Both) .+?|Stones) (${Object.keys(DOING).join('|')})\\b`);

// For the question box: what people complain about most, in two sentences and without a verdict. `too` is the short form, beside another answer.
export function ownersSay(o) {
  if (!o) return null; const low = s => { s = s.replace(DOES, (_, who, does) => `${who} ${DOING[does]}`); return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s; }, and = l => l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`, [first, ...rest] = o.problems, span = o.years?.length && years(o.years);
  return first ? { h: `${first.title}, most of all.`, p: `${first.n ? `${first.about ? 'About ' : ''}${few(first.n)} of the ${few(o.of)} complaints` : `${few(o.of)} complaints`} that owners of ${span} models sent to the US safety agency${first.n ? ' are about that' : ' are on record'}.${rest.length ? ` Also: ${and([...rest.slice(0, rest.length > 3 ? 2 : 3).map(p => low(p.title)), ...(rest.length > 3 ? [`${WORD[rest.length - 2] || rest.length - 2} more`] : [])])}.` : ''} Nobody has checked them.`, most: `The most common complaint about ${span} models: ${low(first.title)}.`, too: `Owners complain most about this: ${low(first.title)}.`, sum: o.sum, to: 'owners' } : { h: EARLY, p: o.sum.replace(/^Too few reports to see a pattern\. /, ''), most: '', too: 'There are too few owner complaints to see a pattern.', sum: o.sum, to: 'early' };
}
