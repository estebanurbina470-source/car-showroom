import { pieces } from './pieces.mjs';

// New and coming cars (data/launches.json, brought in by tools/import-launches.mjs). A dark hall where they stand in the order they arrive, and below it the same list in rows.
// A cover comes off once data/media.json has a photo under the car's own name there, or when a photo of ours shows the same look.
// Every date and price names its source. What nobody has confirmed says so.
const KIND = { 'all-new': 'All-new', redesign: 'Redesigned', refresh: 'Updated' }, BODY = { Truck: 'pickup', Sedan: 'sedan' }, POWER = { 'range-extended electric': 'electric with a backup gas engine' };
const TYPES = [['', 'All of them'], ['SUV', 'SUVs'], ['Truck', 'Pickups'], ['Sedan', 'Sedans'], ['hybrid', 'Hybrids'], ['electric', 'Electric']], SMALL = /^(kia-(ev3|seltos)|mitsubishi-eclipse)/, LAND = [['us', 'United States'], ['ca', 'Canada']];
// Where a covered car stands in its picture (left and right edge, floor) and how large it is shown in a row of the list, so that none is cut off.
const PLACE = { suv: [.108, .77, .778, 134], truck: [.016, .845, .813, 115], sedan: [.082, .79, .787, 130], large: [.053, .79, .794, 126], small: [.114, .767, .773, 132], pickup: [.084, .8, .784, 127] };
const sit = ([l, r, y, w]) => `width:${w}%;left:${((100 - (l + r) * w) / 2).toFixed(1)}%;bottom:${((2 - (1 - y) * w * 630 / 1100) / .525).toFixed(1)}%`;
// What to add about a photo from before the look a page is about: nothing when it is as new.
const taken = p => +/\b20\d\d\b/.exec(p.shows)?.[0] || 0;
export const aged = (l, p, view = 'front') => !taken(p) || taken(p) >= l.year ? '' : l.kind === 'redesign' ? ', the old design' : l.kind !== 'refresh' ? '' : view === 'front' && l.new.some(x => /new front/i.test(x)) ? ', the old front' : ', before the update';
export function coming(kit, D) {
  const { CARS, esc, usd, or, day, photo, credit } = kit, { text } = pieces(kit), year = +D.checked.slice(0, 4), all = l => l.new.join(' ');
  // When it comes: a place in the order, and the words for it.
  const when = (l, land) => {
    const a = l.arrival[land]; if (a?.state === 'not planned') return ['9', land === 'ca' ? 'Not planned for Canada' : 'Not planned for the US', 'Not planned', a.text]; if (a?.state === 'on sale') return ['0', 'At dealers now', 'On sale now', a.text === 'At dealers now' ? '' : a.text]; if (a?.state === 'arriving') return ['1', 'Arriving now', 'Arriving now', a.text];
    if (!a?.sort) return ['8', 'No date yet', 'No date yet', a?.text || (land === 'ca' ? 'We found no date for Canada.' : 'We found no date for the US.')];
    const [y, m] = a.sort.split('-').map(Number), far = y > year + 1, g = far ? `${y}` : m < 4 ? `Early ${y}` : `Later in ${y}`, short = a.text.length < 21; return [`2${y}${far ? '' : m < 4 ? 'a' : 'b'}`, g, short ? a.text : g, short ? '' : a.text];
  };
  // A car with a page here has to start at the same price on both.
  for (const l of D.launches) { const c = CARS.find(c => c.id === l.carId && c.year === l.year && c.model === l.model), t = c && kit.deep[c.id] && kit.V.sale(kit.deep[c.id])[0], p = l.price.us?.amount; if (t && p && p !== t.price) console.warn(`data/launches.json: the ${c.model} starts at ${usd(p)} there and at ${usd(t.price)} on its own page.`); }
  // Some makers only give the price with delivery and fees in it. Then nothing comes on top.
  const cash = (l, land) => { const p = l.price[land]; if (!p) return ['Not announced', '', '']; const all = p.withFees === p.amount; return [usd(p.amount), `${land === 'ca' ? `Canadian dollars, ${all ? 'with' : 'before'}` : all ? 'With' : 'Before'} delivery${all ? ' and fees' : p.withFees ? `. ${usd(p.withFees)} with delivery and fees` : ''}`, all && /^already includes delivery/i.test(p.note || '') ? '' : p.note || '']; };
  const what = l => { const p = or(l.power.map(x => POWER[x] || x)); return l.kind === 'new version' ? `New ${p} version` : `${KIND[l.kind]} ${BODY[l.body] || l.body}${p && `, ${p}`}`; };
  const shape = l => l.body === 'Truck' ? /two-seat|midsize/i.test(all(l)) ? 'pickup' : 'truck' : l.body === 'Sedan' ? 'sedan' : /three[- ]row/i.test(all(l)) ? 'large' : SMALL.test(l.id) ? 'small' : 'suv';
  // The photo that shows it: its own, or that of the car we already have, unless the new one is a new design. A new version says how it differs from the car in the photo.
  const seen = l => {
    if (photo(l)) return { id: l.id, line: credit(l) }; const c = CARS.find(c => c.id === l.carId), p = c && photo(c); if (!p || (l.kind === 'redesign' || l.kind === 'all-new') && !(c.model === l.model && taken(p) >= l.year)) return null;
    const has = `${c.model} ${p.shows}`.split(/[ ,]+/), more = l.model.split(' ').filter(w => !has.includes(w)).join(' '); return { id: c.id, line: credit(c, l.kind === 'new version' && more ? `, not the ${more === 'Hybrid' ? 'hybrid' : more}` : aged(l, p)) };
  };
  // The car people can buy today, or our page on this very one when that is what we describe.
  const today = l => { const c = CARS.find(c => c.id === l.carId); return c && [c, c.year >= (l.year || 9999) && l.kind !== 'new version' ? `All about the ${c.model}` : `Today’s ${c.model}`]; };
  // For a car's own page: a version of it that we don't describe yet, such as a redesign for a later year or the first hybrid.
  const next = c => D.launches.find(l => l.carId === c.id && (l.model !== c.model || (l.year || 9999) > c.year));
  const says = l => { const s = l.arrival.us?.state, p = or(l.power.map(x => POWER[x] || x)); return s === 'on sale' || s === 'arriving' ? `The ${l.model} is ${s === 'arriving' ? 'arriving now' : 'on sale now'}` : l.kind === 'new version' ? `A new ${p} version is on its way` : `${l.kind === 'redesign' ? 'A redesigned' : l.kind === 'refresh' ? 'An updated' : 'The'} ${l.model} is on its way`; };
  const order = land => [...D.launches].sort((a, b) => (when(a, land)[0] + (a.arrival[land]?.sort || '')).localeCompare(when(b, land)[0] + (b.arrival[land]?.sort || '')) || a.make.localeCompare(b.make));
  return { when, cash, what, shape, seen, today, next, says, order, cover: s => `pictures/cars/cover-${s}.webp`, types: l => [l.body.includes('SUV') && 'SUV', l.body, l.power.some(p => /hybrid|range/.test(p)) && 'hybrid', l.power.includes('electric') && 'electric'].filter(Boolean).join(' ') };
}
export function soonPage(kit, D) {
  const { esc, usd, day, link, page } = kit, { text } = pieces(kit), C = coming(kit, D), root = '../', L = C.order('us'), n = L.length;
  // A car's picture, in the hall or in its row of the list.
  const img = (l, lazy, row) => {
    const s = C.seen(l), at = `${root}pictures/cars/`, shape = C.shape(l), [nose, tail] = s && kit.stands.cars[s.id] || [.1, .8], place = s ? [nose, tail, kit.stands.tall[s.id]?.[1] || .76, Math.round((shape === 'truck' ? 95 : 90) / (tail - nose))] : PLACE[shape], how = row ? sit(place) : s && kit.placed([nose, tail], kit.stands.tall[s.id]); // no roof higher than the dates above it
    return `<img src="${s ? `${at}${s.id}.webp` : root + C.cover(shape)}"${s && !row && kit.MEDIA[s.id].big ? ` srcset="${at}${s.id}.webp 1100w, ${at}big/${s.id}.webp 2200w" sizes="(max-width:760px) 128vw, 82vw"` : ''} width="1100" height="630" alt=""${lazy ? ' loading="lazy"' : ''}${how ? ` style="${how}"` : ''}>`;
  };
  const both = f => LAND.map(([k]) => `<span data-l="${k}">${f(k)}</span>`).join(''), name = l => `${l.make} ${l.model}`;
  const groups = [...new Map(LAND.flatMap(([k]) => L.map(l => C.when(l, k))).map(w => [w[0], w])).values()].sort((a, b) => a[0].localeCompare(b[0]));
  const src = (l, id) => { const s = l.sources.find(s => s.id === id); return s && link(s.name, s.url); };
  const told = (l, k) => { const a = l.arrival[k], p = l.price[k], used = [a?.source, p?.source], rest = l.sources.filter(s => !used.includes(s.id)); return [a && `Date: ${src(l, a.source)}.`, p && `Price: ${src(l, p.source)}.`, rest.length && `Also read: ${rest.map(s => link(s.name, s.url)).join(', ')}.`, `Checked ${esc(day(l.checked))}.`].filter(Boolean).join(' '); };
  const row = l => { const t = C.today(l); return `<details class="n-row" id="about-${l.id}" data-k="${C.types(l)}" data-us="${C.when(l, 'us')[0]}" data-ca="${C.when(l, 'ca')[0]}"><summary><i>${img(l, true, true)}</i><span class="n"><b>${text(name(l))}</b><small>${esc(C.what(l))}</small></span><span class="w">${both(k => esc(C.when(l, k)[2]))}</span><span class="c">${both(k => C.cash(l, k)[0])}</span></summary>
<div class="n-more"><ul>${l.new.map(x => `<li>${text(x)}</li>`).join('')}</ul>${both(k => { const w = C.when(l, k), c = C.cash(l, k), s = [w[3] && `Arrival: ${w[3]}`, c[1] && `Price: ${c[0]}, ${c[1].replace(/^Before/, 'before')}${c[2] && `. ${c[2]}`}`].filter(Boolean).map(x => text(x) + (/\.$/.test(x) ? '' : '.')); return s.map(x => `<p>${x}</p>`).join('') + `<p class="note">${told(l, k)}</p>`; })}${C.seen(l) ? `<p class="note">${C.seen(l).line}.</p>` : ''}${t ? `<p class="acts"><a class="btn" href="${root}cars/${t[0].id}/">${text(t[1])}</a></p>` : ''}</div></details>`; };
  const data = { root, land: Object.fromEntries(LAND.map(([k]) => [k, C.order(k).map(l => L.indexOf(l))])), cars: L.map(l => { const t = C.today(l); return { i: l.id, n: name(l), k: C.what(l), t: C.types(l), s: C.shape(l), f: l.new, ...(t && { c: [t[0].id, t[1].replace(/^All about the .*/, 'All about it')] }), ...(C.seen(l) && { p: C.seen(l).line.split(/\. (?=Photo:)/) }), us: [...C.when(l, 'us'), ...C.cash(l, 'us')], ca: [...C.when(l, 'ca'), ...C.cash(l, 'ca')] }; }) };
  const ahead = D.reveals.filter(r => r.date > D.checked);
  const body = `<section class="stage night n-hall" id="stage" data-s="cars" data-clear tabindex="-1">
<div class="hall"><canvas id="wall" aria-hidden="true"></canvas></div>
<div class="n-top"><h1>New and coming soon</h1><div class="tabs" id="land" role="group" aria-label="Country">${LAND.map(([k, t]) => `<button type="button" data-l="${k}" aria-pressed="${k === 'us'}"${k === 'us' ? ` aria-label="${t}"><span class="f">${t}</span><span class="s">US</span>` : `>${t}`}</button>`).join('')}</div><div class="tabs" id="times" role="group" aria-label="When they arrive"></div></div>
<div class="cars" role="group" aria-label="New and coming cars"><div class="rail" id="rail">${L.map((l, i) => `<button type="button" class="slide${i ? '' : ' on'}" data-k="${i}" aria-label="${esc(name(l))}">${img(l, i > 2)}</button>`).join('')}</div><button type="button" class="ctl side l" id="pcar" aria-label="Previous car"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="ctl side r" id="ncar" aria-label="Next car"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><div class="info" id="info" aria-live="polite" tabindex="-1"></div></div>
<p class="credit" id="credit"><span>Under a cover, because we have no photo we may show.</span> <span class="c-ours">The shape is ours, not the real car.</span></p></section>
<section class="sec" id="all" data-land="us"><div class="open"><h2 data-rise>All ${n} of them</h2><p class="sub">What’s new, when it comes and for how much.</p></div><div class="tabs" id="types" role="group" aria-label="Kind of car">${TYPES.map(([k, t]) => `<button type="button" data-t="${k}" aria-pressed="${!k}">${t}</button>`).join('')}</div><p id="found" role="status" class="vh"></p>
${ahead.length ? `<div class="two n-next" id="next"><h3>Unveiled next</h3><ul>${ahead.map(r => `<li data-d="${r.date}"><b>${esc(day(r.date))}</b><span>${text(r.what)}. ${link(r.source.name, r.source.url)}</span></li>`).join('')}</ul></div>\n` : ''}${groups.map(([k, t]) => `<div class="two n-when" data-g="${k}"><h3 class="stick">${esc(t)}</h3><div>${L.filter(l => C.when(l, 'us')[0] === k).map(row).join('\n')}</div></div>`).join('\n')}
<p class="note">Checked ${esc(day(D.checked))}. A car is here once its maker, or a car magazine we can name, gives a date, a price or the car itself. Rumors and spy photos stay out. “Not announced” and “No date yet” mean that we found nothing we could confirm. The shapes under the covers are ours, not the real cars. Prices are for the cheapest version, before delivery and tax.</p></section>`;
  return page({ path: 'coming/', title: `New and coming cars: dates and prices for the US and Canada`, about: `${n} new, redesigned and coming cars, pickups and SUVs: when each one arrives, what it costs and what is new, with a source for every date and price.`, styles: ['look', 'parts', 'front', 'soon'], more: `<link rel="preload" as="image" href="${root}pictures/room/studio-wide-night.webp" media="(min-width:761px)"><link rel="preload" as="image" href="${root}pictures/room/studio-tall-night.webp" media="(max-width:760px)">`, body, scripts: `<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script><script src="${root}js/wall.js"></script><script src="${root}js/soon.js"></script>` });
}
