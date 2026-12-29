import { cabinArt, cabinFew, SINCE } from './cabin.mjs';
import { tested } from './crash.mjs';
import { readFileSync } from 'fs';

// "RAV4 or CR-V in one minute": what js/both.js needs to know about a car to set it beside any other one. All of them stand in compare/two.json, which loads when someone presses play.
// js/both.js writes the words and puts up the pictures, js/story.js plays them, and js/film.js is the button.

// The button that plays it, in the opening of a page about two cars
export const bothButton = (names, main) => `<button type="button" class="btn${main ? ' main' : ''}" data-minute="two" aria-label="${names.join(' or ')} in one minute"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>In one minute</button>`;

// A car in as few letters as compare/ can work with (js/duel.js). A hybrid of a gas model has a name of its own; `i` is then the address of the model and `u` its version in the showroom.
export const record = (kit, c) => { const { F, MEDIA, owners, esc, sky } = kit; return { id: F.key(c), ...(c.kin && { i: c.id, u: c.version }), e: [...c.ends, c.high], b: c.make, n: c.model, y: c.year, v: c.trim, p: c.price, mpg: c.mpg ?? null, mi: c.fuel === 'Electric' ? c.range ?? null : null, hp: c.hp, s: c.seats, t: c.type, c: c.cargo ?? null, l: c.legR ?? null, tow: c.tow ?? null, len: c.len, cl: c.clear ?? null, st: c.stars ?? null, w: (owners.cars[c.id]?.problems || []).slice(0, 3).map(p => esc(p.title)), o: Math.round(F.perMile(c)?.all || 0) || null, ...(MEDIA[c.id]?.big && { big: 1 }), ...(sky(c) && { sky: sky(c) }) }; };

// What moves it, how it did in each of the insurance institute's tests, how its heat and its gearbox are worked, how large it is seen from above, and how many large suitcases go into its trunk (bg).
// A part of the cabin that has changed since the photograph is left out: a picture that has to be explained away teaches nothing.
export function pairData(kit) {
  const { F, CARS, ALSO, MEDIA, spoken, credit, tall, top, deep } = kit, view = JSON.parse(readFileSync(new URL('../data/size-view.json', import.meta.url))).bodies;
  return Object.fromEntries([...CARS, ...ALSO].map(c => {
    const art = cabinArt(kit, c), shot = art && MEDIA[c.id].views?.cabin, since = SINCE[c.id] || {}, few = art && cabinFew(kit, c, art), old = shot && /old design/.test(F.shows(shot)), above = top[c.id], hood = (deep[c.id]?.specs || []).find(s => s.key === 'cargo')?.note?.match(/in the trunk and ([\d.]+) under the hood/);
    const { id, w, o, ...own } = record(kit, c), k = c.fuel === 'Electric' ? 'volt' : /hybrid/i.test(c.fuel) || c.kin ? 'hybrid' : 'gas';
    return [id, { ...own, k, d: c.drive, ...(c.kwh && { kwh: c.kwh }), ...(c.weight && { lb: c.weight }), ...(view[c.id]?.bags && { bg: view[c.id].bags }), ...(hood && { hood: +hood[1] }), say: spoken(c)?.short || '', f: tall[c.id], by: credit(c), ...(MEDIA[c.id]?.faces === 'right' && { r: 1 }), up: [...above.size, ...(above.src ? [above.src] : [])],
      g: Object.fromEntries(tested(c).map(t => [t.key, t.n])), ...(c.kin && c.tests?.quiet && { quiet: 1 }),
      ...(shot && !old && { q: { ...(!since.climate && { heat: art.heat }), ...(!since.gear && art.gear && { gear: art.gear }), ...(!since.screen && few.screen && { screen: few.screen.text }), by: credit(c, undefined, shot) } }) }];
  }));
}
