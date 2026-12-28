import '../js/pick.js';
import { pieces } from './pieces.mjs';
import { slim, slimOwn } from './cost.mjs';

// "All 13 trims" on a car's page: tick what you want, and the cheapest trim that has it comes up beside the list of all of them. js/pick.js writes the answer here, and again in the browser.
// The facts of every trim go along in the page, so nothing has to be fetched: what it offers of each wish, what it has over the cheapest one, and what its costs are worked out with.
export function trimFacts(kit, c, d) {
  const { V, U } = kit, base = c.base || c, all = d ? V.sale(d) : [], says = [], put = s => { const i = says.indexOf(s); return i < 0 ? says.push(s) - 1 : i; }, keys = d ? V.wishes(d) : [], whole = slim(c, true), owns = [c.own, base.own, base.ownHybrid].filter((o, i, l) => o && l.indexOf(o) === i), { own, ...car } = whole;
  const trims = all.map((t, i) => {
    const v = globalThis.Explore.variant(base, d, t.id), mine = { ...slim(v, true), own: owns.indexOf(v.own) }, g = i ? V.gains(d, t, all[0], U) : { get: V.common(d), lose: [], extra: V.gains(d, t, t, U).extra }, was = { ...whole, own: 0 };
    return { i: t.id, n: V.called(t), p: t.price, s: keys.map(k => ({ standard: 's', option: 'o', none: 'n' })[V.WISHES[k][2](d, t)] || '?').join(''), get: g.get.map(put), lose: g.lose.map(put), more: g.extra.map(put), ...(v.price !== t.price && { cab: [v.trim, v.price] }),
      c: Object.fromEntries([...new Set([...Object.keys(was), ...Object.keys(mine)])].filter(k => k !== 'trim' && JSON.stringify(mine[k]) !== JSON.stringify(was[k])).map(k => [k, mine[k] ?? null]).concat(v.trim === c.trim ? [] : [['trim', v.trim]])) };
  });
  return { id: c.id, short: kit.short(c), at: c.version || '', car, owns: owns.map(o => slimOwn(o, true)), own: { insuranceSrc: kit.OWN.insuranceSrc }, wish: keys.map(k => [k, V.WISHES[k][0](d, U), V.WISHES[k][1](d, U)]), says, trims: trims.length ? trims : [{ i: '', n: c.trim, p: c.price, s: '', get: [], lose: [], more: [], c: {} }] };
}

// D: what trimFacts gives. first: this list is the page's only part about trims, so the page's bar leads here.
export function whichPart(kit, c, d, D, root, { first } = {}) {
  const { F, V, S, esc, usd, link, verdicts } = kit, { text } = pieces(kit), all = V.sale(d), T = V.table(d), v = verdicts[c.id], our = v?.pick.US?.trim, north = V.canada(d), now = globalThis.Pick.view(D, [], D.at, t => F.cost({ ...D.car, ...t.c, price: t.p }).pay, root), wide = T.cols.length;
  // What each one adds, and whether that is worth more money. The pick can be a pickup with four doors, which costs more than the trim's own starting price.
  const from = s => { const b = d.trims.find(o => o.id === s.over), p = v.pick.US; return p?.cab && b.id === p.trim && s.more !== d.trims.find(o => o.id === s.trim).price - b.price ? `four-door ${s.overName}` : S.exact(d, b); };
  const ours = r => { const t = r.cells.find(t => t?.id === our); return t ? `<b>Our pick${r.cells.filter(Boolean).length > 1 ? `: the ${text(V.called(t))}` : ''}${v.pick.US.cab ? `, ${usd(v.pick.US.price)} with the cab we’d get` : ''}.</b> ` : ''; };
  const words = r => { const s = v?.stepUps.find(s => r.cells.some(t => t?.id === s.trim)), more = s && `<b>${s.name === r.name ? '' : `${esc(s.name.replace(`${r.name} `, ''))}: `}${usd(s.more)} more than the ${esc(from(s))}.</b> ${text(s.text)}`; return s && s.name === r.name ? ours(r) + more : `${ours(r)}${text(r.adds || '')}${s ? `</small><small class="rest">${more}` : ''}`; };
  const least = r => { const l = r.cells.filter(Boolean).map(t => t.price); return `${l.length > 1 ? '<i>from</i> ' : ''}${usd(Math.min(...l))}`; }, note = [V.long(d), 'Prices are before delivery and tax.', V.loose(d) && 'We don’t have the price of every cab and drive yet.', !V.match(d, c) && `These prices are for the smallest cab each trim comes with. The rest of this page is about the ${text(c.trim)}, from ${usd(c.price)}.`].filter(Boolean).join(' ');
  return `<section class="sec tint" id="which"${first ? '' : ' data-in="trims"'}><div class="open"><h2 data-rise>${all.length > 1 ? `All ${all.length} trims` : 'One trim'}</h2><p class="sub">${D.wish.length ? 'Tap what you want. We find the cheapest.' : 'What each one adds, and what it costs.'}</p></div>
${D.wish.length ? `<div class="ticks" id="wants" role="group" aria-label="What you want">${D.wish.map(([k, t]) => `<button type="button" data-want="${k}" aria-pressed="false">${text(t)}</button>`).join('')}</div>` : ''}<p class="y-key" id="yKey"></p>
<div class="y-two"><div><table class="t-all" id="trimL" role="table" aria-label="Every trim and its price" style="--cols:${wide}"><thead role="rowgroup"><tr role="row"><td role="cell"></td>${T.cols.map(x => `<th scope="col" role="columnheader">${esc(x)}</th>`).join('')}</tr></thead><tbody role="rowgroup">${T.rows.map(r => `<tr role="row" data-fold><th scope="row" role="rowheader"><b data-head><span>${esc(r.name)}</span>${r.cells.some(t => t?.id === our) ? '<span class="t-our">Our pick</span>' : ''}<span class="t-from">${least(r)}</span></b><small class="rest">${words(r)}</small></th>${r.cells.map((t, i) => t ? `<td role="cell" class="rest" data-k="${esc(T.cols[i])}"><button type="button" data-trim="${esc(t.id)}" aria-pressed="${t.id === D.at}" aria-label="${esc(`${V.called(t)}, ${usd(t.price)}`)}">${usd(t.price)}<i></i></button></td>` : '<td role="cell" class="none"></td>').join('')}<td role="cell" class="t-go rest"></td></tr>`).join('')}</tbody></table>
<p class="note">${note} The monthly payment counts what you set under <a href="#cost">your numbers</a>. Checked ${esc(F.day(d.checked))}. Source: ${V.links(d, all.flatMap(t => t.src)).map(([h, u]) => link(h, u)).join(', ')}.${north.list.length ? ` <a href="trims/#canada">${north.list.length} trims priced in Canada</a>.` : ''} <a href="trims/">Every spec, trim by trim</a>.</p></div>
<div class="y-box"><div id="ySay" aria-live="polite">${now.say}</div><div id="yMore">${now.more}</div></div></div></section>`;
}
