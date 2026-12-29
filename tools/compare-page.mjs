import { pieces } from './pieces.mjs';
import { costPart, slim } from './cost.mjs';
import { insidePart } from './works.mjs';
import { cabinArt, cabinsPart } from './cabin.mjs';
import { duoPart } from './crash.mjs';
import { bothButton, record } from './both.mjs';
import { sizeDuo } from './size.mjs';

// Any two cars, side by side: the names in the title are choosers, and the words, prices, numbers and costs follow. Below, the close matches that have a page of their own.
// js/compare.js changes the pair in place with the words and lines of js/duel.js. The first pair is written out here, so the page is whole before a script runs.
export function comparePage(kit) {
  const { F, CARS, ALSO, PAIRS, ADDR, SITE, still, heart, page, pairPath, some } = kit, { text, versusTitle } = pieces(kit), { Duel } = globalThis, root = '../', two = PAIRS[0];
  // A hybrid of a gas model stands in the list under its own name.
  const cars = [...CARS, ...ALSO].map(c => record(kit, c)), pairs = ADDR, first = Duel.table({ cars, pairs, lead: F.LEAD, root, more: 1, say: Duel.said(root, heart) })(...pairs[0]);
  const match = p => `<li><a href="${root}${pairPath(p)}"><i>${p.map(c => still(c, root, '(max-width:760px) 44vw, 22vw', true)).join('')}</i><b>${text(p.map(kit.short).join(' or '))}?</b></a></li>`;
  const body = `<section class="d-top" id="top"${kit.skies(two)}><div class="open">${versusTitle(two)}<div><p class="lead">Tap a name to pick any car.</p><p class="acts"><a class="btn main" id="both" href="${first.both}">See both in 3D</a>${bothButton(two.map(c => text(kit.short(c))))}</p></div></div>
<div class="pair${two[0].type === 'Truck' ? ' tall' : ''}" id="pair">${two.map(c => `<a href="${root}cars/${c.id}/" aria-label="${text(F.name(c))}">${still(c, root, '(max-width:760px) 64vw, 66vw')}</a>`).join('')}</div>
<div class="d-names" id="picks" aria-live="polite">${first.picks}</div></section>
${insidePart(kit, two, root)}
${cabinsPart(kit, two, root, true)}
${sizeDuo(kit, two, root)}
<section class="sec" id="numbers"><h2 data-rise>Line by line</h2><div class="duels" id="lines" role="table" aria-label="The numbers side by side">${first.lines}</div><p class="note">Cheapest version of each, before delivery. A figure nobody has published is left out. The cost of five years is our estimate. ${some.replace('{{root}}', root)}</p><p class="acts"><a class="btn" id="full" href="${first.own}">Full comparison</a></p></section>
${duoPart(kit, two, root)}
${costPart(kit, two, root, { tint: true })}
<section class="sec" id="pairs"><div class="open"><h2 data-rise>${PAIRS.length} close matches</h2><p class="sub">With costs, safety and garage fit.</p></div><ul class="d-pairs">${PAIRS.slice(0, 8).map(match).join('')}</ul>${PAIRS.length > 8 ? `<div data-fold><h3 class="tap" data-head>${PAIRS.length - 8} more</h3><div class="rest"><ul class="d-pairs">${PAIRS.slice(8).map(match).join('')}</ul></div></div>` : ''}</section>`;
  return page({ path: 'compare/', title: 'Compare any two new cars side by side', about: `Pick any two of ${CARS.length} new cars and see who each one is for: price, five-year cost, gas mileage, room, power and towing, line by line, with sources behind every number on ${SITE.name}.`, styles: ['look', 'parts', 'sheet', 'works'], body,
    scripts: `<script type="application/json" id="data">${JSON.stringify({ cars, pairs, lead: F.LEAD, two: pairs[0], sits: CARS.filter(c => cabinArt(kit, c)).map(c => c.id), costs: Object.fromEntries([...CARS, ...ALSO].map(c => [F.key(c), slim(c)])), pics: Object.fromEntries(CARS.map(c => [c.id, [...kit.tall[c.id], ...(kit.top[c.id].src ? [kit.top[c.id].src] : [])]])) }).replace(/</g, '\\u003c')}</script>${['facts', 'sums', 'duel', 'drive', 'works', 'crash', 'film', 'compare'].map(f => `<script src="${root}js/${f}.js"></script>`).join('')}` });
}
