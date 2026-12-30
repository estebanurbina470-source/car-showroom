import '../js/sums.js';
import { pieces } from './pieces.mjs';

// What a car costs to own, for one car or two: the car on a turntable made of its costs, a slider for the miles, and every other number behind one line.
// tools/car-page.mjs, tools/pair-page.mjs and tools/compare-page.mjs put it on their pages. js/sums.js writes the words here, and again in the browser.

// As much of a car as the sums need. With `why` also what explains and sources each part.
const OWN = ['left', 'worn', 'insurance', 'upkeep'], TOLD = ['leftSrc', 'leftHow', 'leftGuess', 'wornAs', 'insuranceHow', 'insuranceSrc', 'upkeepRead', 'upkeepHow', 'upkeepSrc'], some = (o, keys) => Object.fromEntries(keys.filter(k => o?.[k] != null).map(k => [k, o[k]]));
export const slimOwn = (o, why) => o && some(o, why ? [...OWN, ...TOLD] : OWN);
export const slim = (c, why) => ({ ...some(c, ['id', 'kin', 'make', 'model', 'fuel', 'price', 'dest', 'mpg', 'kwh', 'diesel', ...(why ? ['trim', 'version', 'evOnly', 'destSrc'] : [])]), ...(why && c.src && { src: c.src.slice(0, 1) }), own: slimOwn(c.own, why) });

// The pictures of a car for it: the car itself, where its roof, its front wheel, its nose and its tail are in that picture (data/small.json), and the car from above.
const look = (kit, c, root) => ({ img: kit.still(c, root, '(max-width:760px) 290px, 600px', true).replace(/alt="[^"]*"/, 'alt=""'), tall: kit.tall[c.id], ends: c.ends, top: root + (kit.top[c.id].src || `pictures/top/${c.id}.webp`) });

// trims: [address, name] of each trim someone can pick. tint: the part stands on the darker ground.
export function costPart(kit, cars, root, { tint, trims } = {}) {
  const { F, OWN } = kit, { text } = pieces(kit), { Sums } = globalThis, a = F.mine(), v = Sums.view(cars, a, OWN, `${root}monthly/`), pics = cars.map(c => look(kit, c, root)), off = v.ok ? '' : ' hidden';
  return `<section class="sec${tint ? ' tint' : ''}" id="cost"><div class="m-two${cars.length > 1 ? ' duo' : ''}">
<div class="m-say"><h2 data-rise id="ownH">${text(v.h)}</h2><p class="sub" id="ownP">${text(v.p)}</p><div class="m-drive" id="ownD"${off}><label for="ownK">You drive <output id="ownO" for="ownK">${F.far(a.miles)}</output> a year</label>${Sums.road(a, pics.map(p => p.top))}<p id="ownG">${text(v.drive)}</p></div></div>
<div class="m-fig" id="ownL"${off}>${v.ok ? Sums.picture(v, pics) : ''}</div>
<div class="m-more"><details class="more" id="yours"><summary><span><span id="ownA">${text(v.ask)}</span><small id="ownT">${text(v.told)}</small></span></summary><div class="tabs" id="ownY" role="group" aria-label="How long you keep it"${off}>${F.KEEP.map(y => `<button type="button" data-years="${y}" aria-pressed="${y === a.years}">${y} years</button>`).join('')}</div><form class="y-form" id="ownF" onsubmit="return false">${Sums.fields(cars, a, trims, cars[0].version)}</form><p class="y-makes" id="ownM" aria-live="polite"${off}>${v.makes}</p><p class="acts"><button type="button" class="btn" id="ownBack" hidden>Back to our numbers</button><button type="button" class="btn" id="ownU"${off}>Use kilometers and liters</button></p>
<p class="y-from">They stay on this device and count for every car. <span id="ownW">${v.from}</span></p></details><details class="more" id="month"${v.ok ? '' : ' open'}><summary><span>Monthly cost</span><em id="monthE">${v.monthE}</em></summary><div id="monthB">${v.month}</div></details><p class="note" id="ownN"${off}>${text(v.foot)}</p></div></div></section>`;
}
