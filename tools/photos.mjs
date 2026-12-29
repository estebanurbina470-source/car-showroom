// A car's trims in photographs, each taken from the same places: pick a trim, then a part of it, and the picture changes where it stands. js/photos.js moves it.
// data/trim-photos.json says which trims have photographs, from where and by whom. Neither the list nor the pictures are in this repository, because they belong to others; without them the part is left out.
//   { "<car>": { "more": "<page with all of them>", "turn": "<page where a real one turns, if there is one>", "trims": [{ "at": "<name of its files>", "ids": ["us-st", …], "year": 2026, "by": "<whose>", "link": "<where from>", "views": ["front", "side", …] }] } }
// The files are pictures/trims/<car>/<at>-<view>.webp, 1200 by 900.
const VIEWS = c => ({ front: 'Front', side: 'Side', back: 'Back', driver: 'Driver’s seat', rear: 'Back seat', cargo: c.type === 'Truck' ? 'Bed' : 'Trunk', wheel: 'Wheel' });

const CAB = / (Crew|Quad|Double|Access|Regular)( cab)?$/i;

// "21-inch Magnetite" becomes "21-inch wheels in Magnetite", "18-inch alloy, all-terrain tires" becomes "18-inch alloy wheels with all-terrain tires".
const METAL = /(alloy|steel|aluminum|painted(?=,|$))\b/, TONE = /silver|black|nickel|magnetite|gr[ae]y|machined|chrome|bronze|polished|painted/i;
export const rim = n => { const s = /wheels/.test(n) ? n : METAL.test(n) ? n.replace(METAL, '$1 wheels') : !TONE.test(n) ? n.replace(/,? with covers$/, ' wheels with covers').replace(/^((?!.*wheels).*)$/, '$1 wheels') : n.replace(/^(\d\d-inch) (?=(bright )?machined)/, '$1 wheels, ').replace(/^(\d\d-inch) (?!wheels)/, '$1 wheels in '); return s.replace(/, (?=all-terrain)/, / with /.test(s) ? ' and ' : ' with '); };
export function photosPart(kit, c, d, root) {
  const { F, V, U, esc, usd, list, short, link, trimPhotos } = kit, P = d && trimPhotos[c.id]; if (!P) return null;
  const say = s => F.whole(esc(s)).replace(/&#39;/g, '’'), base = c.base || c, table = V.table(d), names = VIEWS(c), low = s => /^(cloth|leather|suede|synthetic|premium|fabric|vinyl|woven|perforated)\b/i.test(s) ? s[0].toLowerCase() + s.slice(1) : s, a = n => `${/^(8|11|18)/.test(n) ? 'an' : 'a'} ${n}-inch`, cap = s => s && s[0].toUpperCase() + s.slice(1);
  // One fact of this trim for each picture, from the same list as everywhere else. What nobody has confirmed is left out.
  const facts = (t, row, views) => {
    const v = globalThis.Explore.variant(base, d, t.id), spec = k => V.spec(d, t, k), mine = l => (l || []).find(x => x.country !== 'CA' && !x.adds && x.trims.includes(t.id)), wheel = mine(d.wheels), seats = (d.interiors || []).filter(x => x.country !== 'CA' && !x.adds && x.trims.includes(t.id)), cloth = [...new Set(seats.map(s => s.material).filter(Boolean))], pull = F.tows(v, U), screen = spec('screen'), driver = spec('cluster');
    const room = c.type === 'Truck' ? (v.bedLen ? `The bed is ${U.len(v.bedLen)} long.` : 'How long the bed is isn’t confirmed.') : v.cargo3 ? `${U.vol(v.cargo3)} behind the third row, ${U.vol(v.cargo)} with it folded.` : v.cargo ? `${U.vol(v.cargo)}${c.type === 'Sedan' ? ' in the trunk' : ` behind the back seat${v.cargoMax ? `, ${U.vol(v.cargoMax)} with it folded` : ''}`}.` : 'Its cargo space isn’t confirmed.';
    return {
      front: row.adds || '',
      side: [v.len && `${U.len(v.len)} long`, v.clear && `${U.len(v.clear)} of room underneath`].filter(Boolean).join(', ') + '.',
      // Without a photo of the trunk, the picture of the back tells how much goes in.
      back: !views.includes('cargo') ? room : pull.lb ? `It tows up to ${U.lb(pull.lb)}.` : pull.no ? 'It isn’t made to tow.' : 'How much it tows isn’t confirmed.',
      driver: screen ? `${cap(a(screen))} screen${typeof driver === 'number' ? ` and ${a(driver)} driver display` : ''}.` : 'Its screen size isn’t confirmed.',
      rear: [v.legR && `${U.len(v.legR)} of legroom in back.`, cloth.length === 1 && `Seats in ${low(cloth[0])}.`].filter(Boolean).join(' '),
      cargo: room,
      wheel: wheel ? `${rim(wheel.name)}.` : 'Its wheel size isn’t confirmed.',
    };
  };
  const trims = P.trims.map(p => { const row = table.rows.find(r => r.cells.some(t => t && p.ids.includes(t.id))), mine = row.cells.filter(t => t && p.ids.includes(t.id)), t = mine.reduce((a, b) => b.price < a.price ? b : a); return { ...p, name: row.name.replace(CAB, ''), price: t.price, from: mine.length > 1, id: t.id, full: row.name, says: facts(t, row, p.views) }; }).sort((a, b) => a.price - b.price);
  const our = kit.verdicts[c.id]?.pick.US?.trim, at = Math.max(0, trims.findIndex(t => t.ids.includes(our))), T = trims[at], many = trims.length > 1, all = Object.keys(names).filter(k => trims.some(t => t.views.includes(k))), cash = t => `${t.from ? 'From ' : ''}${usd(t.price)}`, bare = r => r.name.replace(CAB, ''), without = [...new Set(table.rows.map(bare))].filter(n => !trims.some(t => t.name === n)), folder = `${root}pictures/trims/${c.id}/`, by = t => `${t.year} ${esc(short(c))} ${esc(t.full)} shown. Photo: ${link(t.by, t.link)}`;
  const data = { at: `${folder}*.webp`, on: at, trims: trims.map(t => ({ at: t.at, ids: t.ids, n: t.name, p: cash(t), by: F.whole(by(t)), views: t.views, says: Object.fromEntries(Object.entries(t.says).filter(([k, s]) => s && t.views.includes(k)).map(([k, s]) => [k, say(s)])) })) };
  const shots = trims.reduce((n, t) => n + t.views.length, 0);
  return `<section class="sec" id="photos"${kit.verdicts[c.id] ? ' data-in="trims"' : ''}><div class="ph-two${many ? '' : ' one'}"><div class="open"><h2 data-rise>${many ? `What does each ${esc(short(c))} look like?` : `The ${esc(short(c))} ${esc(T.name)} in photos`}<span class="sub">${many ? 'Pick a trim and a part.' : 'Pick a part of it.'}</span></h2></div>
${many ? `<div class="ph-trims" role="group" aria-label="Trim">${trims.map((t, i) => `<button type="button" data-ph="${i}" aria-pressed="${i === at}"><b>${esc(t.name)}</b><span>${cash(t)}</span></button>`).join('')}</div>` : ''}
<figure class="ph-see"><div class="ph-pic"><img src="${folder}${T.at}-front.webp" width="1200" height="900" alt="${esc(`${short(c)} ${T.name}, front`)}" loading="lazy"></div><div class="tabs ph-views" role="group" aria-label="Part of the car">${all.map(k => `<button type="button" data-view="${k}" aria-pressed="${k === 'front'}"${T.views.includes(k) ? '' : ' hidden'}>${names[k]}</button>`).join('')}</div>
<figcaption class="note"><span id="phBy">${data.trims[at].by}</span>. The car in a photo can have extras that cost more.${without.length ? ` No photos yet: ${say(list(without))}.` : ''} Dealers’ photos, here only to try them out.</figcaption></figure>
<div class="ph-say"><p class="ph-name"><b>${esc(T.name)}</b> <span>${cash(T)}</span></p><p id="phSay" aria-live="polite">${say(T.says.front)}</p>${P.turn || P.more ? `<p class="ph-go">${P.turn ? `<a class="btn main" href="${root}${P.turn}">Turn a real one with your finger</a>` : ''}${P.more ? `<a class="btn" href="${root}${P.more}">All ${shots} photos on one page</a>` : ''}</p>` : ''}</div></div>
<script type="application/json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script></section>`;
}
