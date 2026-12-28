import '../js/sums.js';
import { pieces } from './pieces.mjs';

// What a car costs to own, for one car or two: the parts of it on one scale, and beside them "Your numbers", which change them in place.
// tools/car-page.mjs, tools/pair-page.mjs and tools/compare-page.mjs put it on their pages. js/sums.js writes the words here, and again in the browser.

// As much of a car as the sums need. With `why` also what explains and sources each part.
const OWN = ['left', 'insurance', 'upkeep'], TOLD = ['leftSrc', 'leftHow', 'leftGuess', 'insuranceHow', 'insuranceSrc', 'upkeepRead', 'upkeepHow', 'upkeepSrc'], some = (o, keys) => Object.fromEntries(keys.filter(k => o?.[k] != null).map(k => [k, o[k]]));
export const slimOwn = (o, why) => o && some(o, why ? [...OWN, ...TOLD] : OWN);
export const slim = (c, why) => ({ ...some(c, ['id', 'kin', 'make', 'model', 'fuel', 'price', 'dest', 'mpg', 'kwh', ...(why ? ['trim', 'version', 'evOnly', 'destSrc'] : [])]), ...(why && c.src && { src: c.src.slice(0, 1) }), own: slimOwn(c.own, why) });

// trims: [address, name] of each trim someone can pick. tint: the part stands on the darker ground.
export function costPart(kit, cars, { tint, trims } = {}) {
  const { F, OWN } = kit, { text } = pieces(kit), { Sums } = globalThis, a = F.mine(), v = Sums.view(cars, a, OWN), off = v.ok ? '' : ' hidden';
  return `<section class="sec${tint ? ' tint' : ''}" id="cost"><div class="open"><h2 data-rise id="ownH">${text(v.h)}</h2><p class="sub" id="ownP">${text(v.p)}</p><div class="tabs" id="ownY" role="group" aria-label="How long you keep it"${off}>${F.KEEP.map(y => `<button type="button" data-years="${y}" aria-pressed="${y === a.years}">${y} years</button>`).join('')}</div></div>
<div class="y-own"><div><ul class="y-parts" id="ownL"${off}>${v.rows.join('')}</ul><p class="note" id="ownN"${off}>${text(v.foot)}</p><details class="more" id="loan"${v.ok ? '' : ' open'}><summary id="loanT">${text(v.loanT)}</summary><div id="loanB">${v.loan}</div></details></div>
<div class="y-box" data-fold="yours"><h3 data-head><span>Your numbers<small id="ownT">${text(v.told)}</small></span></h3><div class="rest"><p>Change any of them. They stay on this device and count for every car.</p><form class="y-form" id="ownF" onsubmit="return false">${Sums.fields(cars, a, trims, cars[0].version)}</form><p class="y-makes" id="ownM" aria-live="polite"${off}>${v.makes}</p><p class="acts"><button type="button" class="btn" id="ownBack" hidden>Back to our numbers</button><button type="button" class="btn" id="ownU">Use kilometers and liters</button></p>
<p class="y-from" id="ownW">${v.from}</p></div></div></div></section>`;
}
