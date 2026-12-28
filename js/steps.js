// What one trim has over another: the features a step up brings, what it leaves out, and how a trim is called. Shared by the showroom (js/gets.js) and the written pages (tools/).
globalThis.Steps = (() => {
  const { usd } = Facts, V = Versions, at = (v, id) => v[id] ?? v.all, ORDER = Object.keys(Signs.NAMES);
  // What a trim can have more of. How the difference is written comes from versions.js; the key is its icon and its place on the car, and what a tap explains, if a scene shows it.
  const MORE = [[/^(All|Four)-wheel drive$/, 'drive', 'All four wheels can push, so the car pulls away better on snow, ice and dirt. It does not make the car stop any sooner.'], [/electricity alone|^Range/, 'volt', 'Charge it at home and the day starts on electricity. A plug-in hybrid goes on as a normal hybrid once that is used up.'], [/-inch screen/, 'display', 'The screen in the middle of the dashboard is bigger, so maps and buttons are easier to see and to tap.'], [/^Tows/, 'tow', 'The most this version may pull, trailer and load together. It needs a tow hitch, and not every version comes with one.'], [/ hp/, 'power'], [/^Sits higher/, 'height'], [/-inch wheels/, 'rims'], [/^Gas mileage/, 'fuel'], [/^Trunk/, 'space']];
  const plain = f => Signs.of(f.name)[1], kind = f => Signs.of(f.name)[2], low = s => /^(\S+[A-Z]|Google|\d)/.test(s) ? s : s[0].toLowerCase() + s.slice(1), and = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '';
  const sorted = d => [...d.features].sort((a, b) => (ORDER.indexOf(a.name) + 1 || 999) - (ORDER.indexOf(b.name) + 1 || 999));
  // The group a feature stands in on this car. A pickup has a bed instead of a trunk: whatever belongs to the tailgate, the bed or a trailer stands together, and a glass roof goes with the outside.
  const grouped = d => { const bed = d.features.some(f => kind(f) === 'haul'); return f => { const k = kind(f), i = Signs.of(f.name)[0]; return !bed ? k : i === 'hitch' || k === 'roof' && !/^(glass|moon)$/.test(i) ? 'haul' : k === 'roof' ? 'outside' : k; }; };
  // What no version of this car has. It is said once, and never counted as something a trim is missing.
  const never = d => { const l = V.sale(d); return d.features.filter(f => l.every(t => at(f.trims, t.id) === 'none')); };
  // Which package brings a feature that costs extra, and for how much on this trim.
  const words = s => s.toLowerCase().replace(/wireless apple |leather-trimmed |automatic |warning|alert|monitor|power |glass /g, '').split(/[^a-z0-9]+/).filter(w => w.length > 3);
  function pack(d, f, t) { const w = words(f.name); return (d.packages || []).find(p => p.trims.includes(t.id) && p.includes.some(i => { const l = words(i); return w.every(q => l.includes(q)) || (l.length > 1 && l.every(q => w.includes(q))); })); }
  // A trim by its own name. The way it is driven is left out, because it hardly ever changes what comes with it.
  const called = (d, t) => V.line(t) + (/plug/i.test(t.powertrain) && V.sale(d).some(o => o !== t && V.line(o) === V.line(t) && !/plug/i.test(o.powertrain)) ? ' plug-in' : '');
  // The same name when a price is measured from it: the way it is driven is added where a cheaper version of that trim exists, so the sum is right. "XLE Premium AWD", because the XLE Premium itself starts lower.
  const exact = (d, t) => { const n = called(d, t); return t.drive && !n.endsWith(t.drive) && V.sale(d).some(o => V.line(o) === V.line(t) && called(d, o) === n && o.drive !== t.drive && o.price < t.price) ? `${n} ${t.drive}` : n; };
  // How much a package adds: "for $375", a range, or nothing where the price is not a plain amount.
  // Some prices were only found for the 2026 model. They say so wherever they stand.
  const last = p => p.priceYear === 2026 || /2026 price|(?:price|charge|\$[\d,]+)[^.]*\b2026 model/i.test(`${p.addsNote || ''}. ${p.note || ''}`), old = p => p.adds && last(p) ? ' (2026 price)' : '';
  const priced = p => p.adds ? ` for ${cost(p)}${old(p)}` : '', cost = p => p.addsMax && p.addsMax !== p.adds ? `${usd(p.adds)} to ${usd(p.addsMax)}` : p.adds < 0 ? `${usd(-p.adds)} less` : usd(p.adds);
  // What can be added to a trim: a few by name, and the rest of a long list behind one line.
  const extras = (d, t, esc) => {
    const all = (d.packages || []).filter(p => p.trims.includes(t.id)), past = all.length > 1 && all.every(p => !p.adds || last(p)) && all.some(p => p.adds), l = all.map(p => esc(p.name.replace(/ package$/i, '')) + (past && p.adds ? ` for ${cost(p)}` : priced(p))), n = l.length > 5 ? 3 : l.length;
    return n ? `<p class="less">Can be added${past ? ', at 2026 prices' : ''}: ${l.slice(0, n).join(', ')}.</p>${l.length > n ? `<details><summary>${l.length - n} more extras</summary><p class="less">${l.slice(n).join(', ')}.</p></details>` : ''}` : '';
  };
  // The trim a step up is measured from: the next cheaper one with the same body that is driven the same way. The first one of a body, or of an engine, is measured from the same trim in the other body or with the other engine. `above` is the other way round: the next one to look at.
  const cab = t => /cab|crew/i.test(t.body || '') ? t.body : '', cells = T => T.rows.flatMap((r, i) => r.cells.map((c, k) => c && { c, i, k })).filter(Boolean), dearer = (a, b) => a.c.price - b.c.price;
  function below(T, t) { const all = cells(T), me = all.find(o => o.c === t), less = l => l.filter(o => o.c.price < t.price).sort(dearer).at(-1)?.c; const same = all.filter(o => o.k === me.k), kin = all.filter(o => V.bare(o.c) === V.bare(t) && o.c.drive === t.drive); return less(same.filter(o => V.shape(o.c) === V.shape(t))) || less(kin.filter(o => V.shape(o.c) === V.shape(t))) || less(kin) || less(same.filter(o => o.c.name === t.name)) || less(same) || less(all.filter(o => o.i === me.i)) || less(all) || null; }
  function above(T, t) { const all = cells(T).sort(dearer), me = all.find(o => o.c === t), more = all.filter(o => o.c.price > t.price); return (more.find(o => o.k === me.k && V.shape(o.c) === V.shape(t)) || more.find(o => V.bare(o.c) === V.bare(t) && o.c.drive === t.drive) || more.find(o => o.k === me.k) || more.find(o => o.i === me.i))?.c || null; }
  const drives = t => /plug/i.test(t.powertrain) ? 'as a plug-in hybrid' : { FWD: 'with front-wheel drive', RWD: 'with rear-wheel drive', AWD: 'with all-wheel drive', '4WD': 'with four-wheel drive' }[t.drive] || '';
  // By how much a figure changes, as a share. "7.4 in, not 7.3" is not worth a mention: it has to be 3 percent. A big step in gas mileage comes before the seats, because it is what a hybrid costs more for.
  const moves = s => { const q = /([\d.,]+)[^\d]*, not ([\d.,]+)/.exec(s), [a, b] = q ? [q[1], q[2]].map(n => +n.replace(/,/g, '')) : []; return q ? Math.abs(a - b) / Math.max(a, b) : 1; };
  // Everything a step up brings: features first, then what there is more of. `lose` is what it leaves out again.
  function step(d, t, from, U) {
    const fs = d.features, is = (f, o) => at(f.trims, o.id), feat = f => ({ key: Signs.scene(f.name), icon: Signs.of(f.name)[0], text: plain(f), feat: f.name, rank: V.rank(f) }); if (!from) return { add: fs.filter(f => is(f, t) === 'standard').map(feat), lose: [] };
    const names = new Set(fs.map(f => f.name)), g = V.gains(d, t, from, U), more = g.get.filter(s => !names.has(s.replace(/, with a paid plan$/, '')) && moves(s) >= .03).map(s => { const m = MORE.find(m => m[0].test(s)); return m && { key: m[1], icon: m[1], text: s.replace(/, not (?=\S+$)/, ', not\u00a0').replace(/^About (.*) on electricity alone$/, '$1 on electricity').replace(/^On electricity alone: /, 'Electric: ').replace(/^Gas mileage: /, ''), feat: m[2] ? s : '', more: m[2], rank: { drive: 0, volt: 0, fuel: moves(s) >= .15 ? .5 : 18, display: 7.5, tow: 9.5 }[m[1]] ?? 18 }; }).filter(Boolean);
    return { add: [...fs.filter(f => is(f, t) === 'standard' && ['none', 'option'].includes(is(f, from))).map(feat), ...more], lose: fs.filter(f => is(f, from) === 'standard' && ['none', 'option'].includes(is(f, t))) };
  }
  // The short name of a feature in a link, such as showroom.html#toyota-rav4/features/us-xse/heated-front-seats.
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), tail = o => o.more ? o.key : o.feat ? slug(o.feat) : '';
  return { MORE, plain, kind, low, and, sorted, grouped, never, pack, called, exact, cost, priced, last, old, extras, cab, below, above, drives, step, slug, tail };
})();
