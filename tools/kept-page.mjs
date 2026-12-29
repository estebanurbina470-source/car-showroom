import { pieces } from './pieces.mjs';

// The shortlist: the page people send to each other. The saved cars stand side by side in the dark hall, their figures follow, and at the end is the message that sends them.
// js/shortlist.js fills it with the cars saved on the device, or with the ones in the link. The look is css/list.css.
// [what, its key, which way is better, how the best one is described]
const ROWS = [['Price', 'price', -1, 'costs the least'], ['Loan, each month', 'month', -1], ['To own, five years', 'own', -1, 'is the cheapest to own'], ['Gas mileage', 'gas', 1, 'uses the least gas'], ['Trunk', 'trunk', 1, 'has the biggest trunk'], ['Rear legroom', 'leg', 1, 'has the most rear legroom'], ['Seats', 'seats', 1, 'seats the most people'], ['Crash rating', 'stars', 1, 'did best in crash tests'], ['Towing, up to', 'tow', 1, 'tows the most'], ['Length', 'len', 0]];
export function keptPage(kit) {
  const { F, U, BEST, CARS, SITE, MEDIA, esc, usd, name, short, cap, heart, page, spoken, coming } = kit, { text } = pieces(kit), root = '../', byId = i => CARS.find(c => c.id === i);
  // [figure, how it reads, what it may be compared with, a word under it]
  const kept = c => {
    const v = spoken(c), own = F.perMile(c), next = coming.next(c), pick = v?.pick.US, weak = F.weak(c.tests?.ratings); // a car with a poor result never "did best in crash tests"
    return { id: c.id, n: name(c), s: short(c), t: c.trim, b: c.type, e: c.ends, ...(MEDIA[c.id]?.big && { big: 1 }), near: F.rivals(c, CARS).slice(0, 6).map(o => o.id), ...(v && { say: v.short }), ...(pick && { get: [pick.name, usd(pick.price)] }), ...(next && { next: [coming.says(next), next.id] }),
      v: Object.fromEntries(Object.entries({ price: [c.price, usd(c.price)], month: [Math.round(F.cost(c).pay), usd(F.cost(c).pay)], own: own && [Math.round(own.all), usd(own.all), '', 'Estimate'], gas: c.kwh ? c.range && [c.range, `${c.range} mi`, 'electric', 'Electric, on one charge'] : c.mpg && [c.mpg, `${c.mpg} mpg`], leg: c.legR && [c.legR, `${c.legR} in`], trunk: c.type === 'Truck' ? [0, 'Open bed', 'bed'] : c.cargo && [c.cargo, `${c.cargo} cu ft`, String(F.cargoRow(c)), cap(F.cargoKind(c))], seats: [c.seats, String(c.seats)], stars: weak ? [c.stars || 0, c.stars ? `${c.stars} of 5` : 'Not rated yet', c.stars ? `weak ${c.id}` : 'none', weak] : c.stars ? [c.stars, `${c.stars} of 5`] : [0, 'Not rated yet', 'none'], tow: F.tows(c).lb ? [F.tows(c).lb, U.lb(F.tows(c).lb)] : F.tows(c).no && [0, 'Not made to tow', 'none'], len: [c.len, BEST.feet(c.len)] }).filter(e => e[1])) };
  };
  const top = kit.sold.slice(0, 3).map(b => byId(b.id)), long = Math.max(...top.map(c => c.ends[1] - c.ends[0]));
  const stand = c => `<li style="--m:${((c.ends[0] + c.ends[1]) / 2).toFixed(3)}"><a class="shot" href="${root}cars/${c.id}/" tabindex="-1" aria-hidden="true"><img src="${root}pictures/cars/${c.id}.webp" width="1100" height="630" alt=""></a><h2><a href="${root}cars/${c.id}/">${text(name(c))}</a></h2><p class="t">From ${usd(c.price)}</p>${heart(c.id, name(c), true)}</li>`;
  const body = `<section class="k-hall night" id="hall" data-clear>
<div class="hall"><canvas id="wall" aria-hidden="true"></canvas></div>
<div class="k-say"><h1 id="title" tabindex="-1">Nothing saved yet</h1><div><p class="lead" id="lead" role="status">Tap the heart on any car to keep it here. Then send the list to whoever is choosing with you.</p><p class="acts" id="go"><a class="btn main" href="${root}cars/">See every car</a><a class="btn" href="${root}best/">Best for you</a></p></div></div>
<div class="k-line"><p class="k-top" id="top">The three best sellers</p><ul class="k-cars" id="cars" style="--n:3;--f:${long.toFixed(3)}">${top.map(stand).join('')}</ul></div></section>
<section class="sec" id="facts" hidden><div class="open"><h2>How they compare</h2><p class="lead" id="wins"></p></div>
<div class="k-table"><div class="k-names" id="names" aria-hidden="true"></div><div class="k-roll" id="roll" tabindex="0" role="region" aria-label="Saved cars, side by side"><table id="table"></table></div></div>
<p class="note">The best figure is black, the others are gray. Prices are for the version named, before delivery. The loan: price and delivery, ${usd(F.BASE.down)} down, ${F.BASE.months} months at ${F.BASE.apr}%.</p>
<div class="k-near" id="near" hidden></div></section>
<section class="sec tint" id="send" hidden><div class="k-send"><div><h2 id="sendH">Send it to someone</h2><p class="lead" id="sendP"></p></div>
<div><p class="k-mail" id="mail"></p><label for="name" id="nameL"></label><input id="name" maxlength="24" autocomplete="given-name"><div id="whyBox"><label for="why">Why that one?</label><input id="why" maxlength="140"></div><p class="acts"><button type="button" class="btn main" id="main"></button><button type="button" class="btn" id="copy">Copy the message</button><button type="button" class="btn" id="peek"></button><button type="button" class="btn" id="keep">Save these cars to my shortlist</button></p><p id="told" role="status"></p><div id="out" hidden><label for="url">The link</label><input id="url" readonly></div></div></div></section>`;
  return page({ path: 'shortlist/', title: 'Your shortlist', about: `The cars you saved on ${SITE.name}, side by side. Send the list to someone, and they can pick a favorite and send it back.`, styles: ['look', 'parts', 'list'], body,
    more: `<link rel="preload" as="image" href="${root}pictures/room/studio-wide-night.webp" media="(min-width:761px)"><link rel="preload" as="image" href="${root}pictures/room/studio-tall-night.webp" media="(max-width:760px)">`,
    scripts: `<script type="application/json" id="data">${JSON.stringify({ rows: ROWS, cars: CARS.map(kept) }).replace(/</g, '\\u003c')}</script><script src="${root}js/wall.js"></script><script src="${root}js/shortlist.js"></script>` });
}
