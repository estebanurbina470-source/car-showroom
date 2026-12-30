import '../js/monthly.js';
import { spot } from './cards.mjs';
import { isKind } from './wall.mjs';
import { slim } from './cost.mjs';


// What a new car really costs each month (monthly/): one car on a bar of its four costs, one sentence about the person asking, and then what makes the number exact or brings it down. Every car and every version we have can be chosen.
// The words come from js/monthly.js, which writes them here first and changes them in the browser. The look is css/monthly.css.

const FIRST = 'ford-explorer', OWNED = ['id', 'make', 'model', 'price', 'dest', 'destSrc', 'mpg', 'kwh', 'trim', 'version'];
const KIND = c => c.type === 'SUV' ? isKind(c, 'r', '3') ? 'three rows' : c.fuel === 'Electric' ? 'electric' : 'SUV' : c.fuel === 'Electric' ? 'electric' : c.type;

const CAB = { 'ford-f-150': t => t.name === 'XL' ? 'Regular cab' : /^(STX|XLT)$/.test(t.name) ? 'SuperCab' : 'SuperCrew' };

// A car with every version someone can buy in the US, the cheapest first. What the versions share is written once.
function pack(kit, c, call) {
  const { V, deep, stands, credit, MEDIA } = kit, d = deep[c.id], k = [], base = c.base || c, told = [d.sources || []].flat(), spec = [d.specs.find(s => s.key === 'mpg' || s.key === 'mpgCity')?.src].flat().filter(Boolean), of = t => [t.src, t.source].flat().filter(Boolean);
  // Where a version's mileage was read: a copy of the EPA's own figures before anything else, then what the file names for it.
  const mile = x => { const t = d.trims.find(t => t.id === x.version), l = [...spec.filter(i => of(t).includes(i)), ...spec].map(i => told.find(s => s.id === i)).filter(s => s?.url), best = l.find(s => /\bEPA\b/.test(s.title)) || l[0]; return best ? [best.url] : x.src; };
  const v = V.sale(d).map(t => globalThis.Explore.variant(base, d, t.id)).filter(x => x.price).map(x => {
    const own = Object.fromEntries(Object.entries(slim({ ...x, src: x.mpg ? mile(x) : x.kwh ? x.src : undefined }, true)).filter(([n]) => !OWNED.includes(n))), text = JSON.stringify(own); let i = k.findIndex(o => JSON.stringify(o) === text); if (i < 0) i = k.push(own) - 1;
    const t = d.trims.find(t => t.id === x.version), cab = x.version !== c.version && CAB[c.id]?.(t), name = cab ? x.trim.replace(t.name, `${t.name} ${cab}`) : x.trim;
    const row = [x.version, name, x.price, x.mpg || 0, x.kwh || 0, x.city || 0, x.weight || 0, i]; while (row.length > 4 && !row.at(-1)) row.pop(); return row;
  }).sort((a, b) => a[2] - b[2]);
  const rated = d.trims.filter(t => /^us/.test(t.id) && t.mpg);
  return { id: c.id, make: c.make, model: c.model, type: c.type, kind: KIND(c), epa: rated.length && rated.every(t => t.mpgKind === 'EPA rating') ? 1 : undefined, dest: c.dest ?? null, destSrc: c.destSrc, spot: spot(stands, c), big: MEDIA[c.id]?.big ? 1 : undefined, by: credit(c), on: v[0][0] === c.version ? undefined : c.version, v, k };
}

// The data both pages count with, this one and My plan (tools/plan-page.mjs): every car with its versions, the states, the ages and the scores. `sent` is what a page carries of it.
export const months = kit => ({ cars: [...kit.CARS].sort((a, b) => kit.SALES.cars[b.id] - kit.SALES.cars[a.id]).map(c => pack(kit, c)), ...kit.states, insSrc: kit.OWN?.insuranceSrc });
export const sent = D => { const used = new Set(Object.values(D.states).flatMap(st => [...st.s.slice(0, 2), ...(st.is || []).slice(1, 2)])); return { cars: D.cars, states: D.states, ages: D.ages, loans: D.loans, average: D.average, insSrc: D.insSrc, sources: Object.fromEntries([...used, 'naic'].filter(k => D.sources[k]).map(k => [k, D.sources[k]])) }; };

export function monthlyPage(kit) {
  const { CARS, SITE, page, esc, usd } = kit, { Monthly: M } = globalThis, F = kit.F, root = '../';
  const D = months(kit), { cars } = D, at = cars.findIndex(c => c.id === FIRST); cars.unshift(...cars.splice(at, 1));
  const s = { id: FIRST, v: cars[0].v[0][0], a: { ...F.BASE, years: 5, metric: false, ins: {} }, ex: {} }, v = M.view(D, s), { c } = v, q = M.answers(D, v, s), o = M.offers(D, s, v), near = M.others(D, s, v), say = M.say, money = n => n == null ? '' : usd(n);
  const byName = [...cars].sort((a, b) => M.called(a).localeCompare(M.called(b)));
  const choose = (id, what, now, options) => `<span class="mo-w"><b id="moB-${id}">${esc(now)}</b><select id="moS-${id}" aria-label="${what}">${options}</select></span>`;
  const range = (id, label, now, min, max, step, text, hide) => `<label class="mo-set" id="${id}L"${hide ? ' hidden' : ''}><span>${label} <output id="${id}O">${text}</output></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${now}" style="--p:${((now - min) / (max - min) * 100).toFixed(1)}%"></label>`;
  const row = (k, name, id, set = '') => `<div class="mo-row" id="part-${k}"><h3><i data-k="${k}"></i>${id ? `<span id="${id}">${name}</span>` : name}</h3><p class="fig" id="moR-${k}">${money(v.sum[k])}</p><p class="mo-y" id="moY-${k}">${say(v.rows[k].t)}${M.from(v.rows[k].s)}</p>${set}</div>`;
  const four = [['loan', 'Loan<span class="mo-x"> payment</span>'], ['insurance', 'Insurance'], ['fuel', v.fuel, 'moG'], ['upkeep', 'Upkeep']].map(([k, t, id]) => `<li><a href="#part-${k}" data-go="part-${k}"><i data-k="${k}"></i><span${id ? ` id="${id}"` : ''}>${t}</span><b id="moF-${k}">${money(v.sum[k])}</b></a></li>`).join('');
  const body = `<section class="mo" id="top"><div class="mo-say"><p class="mo-of">${choose('car', 'Car', M.called(c), byName.map(b => `<option value="${b.id}"${b.id === s.id ? ' selected' : ''}>${esc(M.called(b))}</option>`).join(''))} ${choose('ver', 'Version', c.trim, cars[0].v.map(r => `<option value="${r[0]}">${esc(r[1])}, ${usd(r[2])}</option>`).join(''))}</p>
<h1 id="moH"><span class="vh">Monthly cost: </span><b id="moN">${v.n}</b> a month</h1><p class="mo-t" id="moT">${say(v.told)}</p>
<p class="mo-ask">${M.sentence(D, v, s)}</p><p class="mo-d"><span id="moD">${say(v.diff)}</span> <button type="button" id="moBack" hidden>Start again</button></p><p class="acts"><a class="btn main" href="#exact" data-go="exact">Make it exact</a><button type="button" class="btn" id="moSave">Save to my plan</button><a class="btn" id="moPlan" href="${root}plan/" hidden>Saved. See my plan</a></p></div>
<div class="mo-pic"><i class="body" id="moPic" data-car="${s.id}" style="${cars[0].spot}">${M.pic(cars[0], root, '(max-width:899px) 92vw, 52vw')}</i><div class="mo-bar" id="moBar" aria-hidden="true">${M.bar(v)}</div><ul class="mo-four">${four}</ul></div><small class="mo-by"><a id="moCar" href="${root}cars/${s.id}/">See the ${esc(c.model)}</a> <span id="moBy">${cars[0].by}</span></small></section>
<div class="mo-keep" id="moKeep" hidden><p><b id="moKn">${v.n}</b> <span id="moKu">a month</span></p><a href="#top" data-go="top" id="moKv">${esc(v.whole)}</a><div class="mo-bar" id="moKb" aria-hidden="true">${M.bar(v)}</div></div><p class="vh" id="moSay" role="status"></p>
<section class="sec" id="parts"><h2 data-rise>Where it goes</h2><div class="mo-rows">
${row('loan', 'Loan payment', '', `<div class="mo-sets">${range('moDown', 'Down payment', s.a.down, 0, 25000, 500, usd(s.a.down))}<div class="mo-set"><span>Months</span><div class="tabs" id="moTerm" role="group" aria-label="Length of the loan in months">${M.TERMS.map(n => `<button type="button" data-n="${n}" aria-pressed="${n === s.a.months}">${n}</button>`).join('')}</div></div><button type="button" class="btn" data-go="offers" data-field="moA">I have a loan rate</button></div>`)}
${row('insurance', 'Insurance', '', `<div class="mo-sets"><button type="button" class="btn" data-go="offers" data-field="moQ">I have an insurance quote</button></div>`)}
${row('fuel', v.fuel, 'moG2', `<div class="mo-sets">${range('moGas', 'Price of gas', s.a.gas, 2, 7, 'any', F.pump(s.a))}${range('moPow', 'Price of power', s.a.power, 5, 60, 1, `${s.a.power}¢ a kWh`, true)}</div>`)}
${row('upkeep', 'Upkeep')}
</div><p class="mo-after" id="moAfter">${say(v.after)}</p>
<div class="mo-day mo-row"><h3>On the day you buy</h3><p class="fig" id="moDay">${v.day}</p><p class="mo-y" id="moDayT">${say(v.dayT)}</p><div class="mo-sets"><button type="button" class="mo-sw" id="moTax" role="switch" aria-checked="false" hidden><i></i><span>Put the tax in the loan<small id="moTaxN"></small></span></button><p class="mo-src">Registration and dealer fees come on top. They differ from place to place.</p></div></div></section>
<section class="sec night" id="exact"><div class="open"><h2 data-rise>Make it exact</h2><div class="mo-when"><p id="moWhenL">When are you buying?</p><div class="tabs free" id="moWhen" role="group" aria-labelledby="moWhenL">${[['now', 'This month'], ['soon', 'In 1 to 3 months'], ['look', 'Just looking']].map(([k, t]) => `<button type="button" data-when="${k}" aria-pressed="false">${t}</button>`).join('')}</div></div></div>
<div class="mo-turn" id="turn"><div class="mo-part" id="offers"><h3>Insurance and loan offers</h3><p class="mo-y">No insurer or lender works with us yet, so the six below are examples of what you would see. Tap one to try it. When a company pays us for an offer, it will say so right here.</p><div class="mo-two">
<div><h4>Insurance <span>We estimate <b id="moInsE">${usd(v.est / 12)} a month</b></span></h4><ul class="mo-offers" id="moInsL" aria-label="Example insurance quotes">${o.ins}</ul><label class="mo-own"><span>Have a real quote?</span><span class="mo-in"><i>$</i><input id="moQ" inputmode="decimal" autocomplete="off" placeholder="${Math.round(v.est / 12)}" aria-label="Your insurance quote in dollars a month"><i>a month</i></span></label></div>
<div><h4>Loan rate <span>We count <b id="moLoanE">${s.a.apr}%</b></span></h4><ul class="mo-offers" id="moLoanL" aria-label="Example loan rates">${o.loan}</ul><label class="mo-own"><span>Have a real rate?</span><span class="mo-in"><input id="moA" inputmode="decimal" autocomplete="off" placeholder="${s.a.apr}" aria-label="Your loan rate in percent"><i>%</i></span></label></div></div>
<p class="mo-y">Nothing you type is sent anywhere. It stays on this device and counts on every page.</p></div>
<div class="mo-part" id="lower"><h3>What would bring it down?</h3><ul class="mo-low" id="moLow">${M.lowerHtml(M.lower(D, s, v))}</ul></div>
<div class="mo-part" id="others"><h3 id="moNearH">${M.nearSay(near, v)}</h3><ul class="sf" id="moNear">${M.othersHtml(near, root)}</ul></div></div></section>
<section class="sec" id="about"><h2 data-rise>What we count</h2><div class="fine"><p><b>In it:</b> the price before any discount, the delivery charge, the loan with its interest, insurance, ${v.fuel.toLowerCase()} and upkeep. All prices are for the US.</p><p><b>Not in it:</b> sales tax, unless you put it in the loan, registration, dealer fees and parking, and what the car loses in value. <a href="${root}cars/${s.id}/#cost">The cost to own a car</a> counts that too.</p><p><b>Insurance</b> is the US average for each car. Your age and state change it the way they change the average: by insurance.com, the state regulators and Experian for the states, and by CarInsurance.com for the ages. Your driving record, your credit and the insurer change it too, so a real quote is always better.</p><p><b>Sales tax</b> is each state’s own rate for cars, checked in December 2026. Where a town or county adds one, we take the average.</p><p><b>Loan rates</b> are what people with that credit paid on average in the ${esc(D.quarter)}, by Experian. A carmaker’s own offer can be lower.</p><p>No insurer, lender, dealer or carmaker pays us today. <a href="${root}money/">How we plan to earn money</a></p></div></section>`;
  return page({ path: 'monthly/', title: 'What a new car really costs each month', about: `One honest number for any of ${CARS.length} new cars: the loan payment, insurance, gas and upkeep together, for your state, your age, your credit and the miles you drive. With a source behind every part, on ${SITE.name}.`, styles: ['look', 'cards', 'monthly'], body,
    scripts: `<script type="application/json" id="data">${JSON.stringify(sent(D)).replace(/</g, '\\u003c')}</script><script src="${root}js/facts.js"></script><script src="${root}js/monthly.js"></script><script>Monthly.open(JSON.parse(document.getElementById('data').textContent))</script>` });
}
