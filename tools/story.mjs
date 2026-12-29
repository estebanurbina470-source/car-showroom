import { cabinSay, cabinArt, SINCE } from './cabin.mjs';

// "The CR-V in one minute": the whole car in up to nine pictures with one idea each, for people who would rather watch than read. A picture without an answer is left out. A button on the first screen of a car's page starts it, or the address #minute.
// The pictures are the ones the page already has: its photographs, its cabin, its glass car. js/minute.js borrows them and moves the camera, js/story.js keeps the time, and css/story.css is the look. Both load when someone asks for them.
// This file writes the words, from the same data as the page below. Every card leads to the part of the page that says more.
const MINUTE = 60, LAST = 7; // seconds, all cards together and the last one, which stays
const WHEELS = { Front: 'the front wheels', Rear: 'the back wheels', All: 'all four wheels', Four: 'two or four wheels' };
// The institute's tests as the thing that went wrong
export const WEAK = { 'Front crash, moderate overlap': 'a front crash with someone in the back seat', 'Front crash, small overlap': 'a front crash on one corner', 'Side crash': 'a side crash', 'Avoiding other cars': 'braking for other cars', 'Avoiding pedestrians': 'braking for people on foot', Headlights: 'its headlights' };
// What the glass car shows of its helpers, the ones that matter most first. Only those that every version has.
const WATCH = ['brake', 'keep', 'blind', 'behind', 'cruise', 'back', 'beams'];
// Seen from behind, these cars were photographed with their tail on the right. The things to load stand by the tail.
const RIGHT = ['chevrolet-equinox', 'subaru-crosstrek', 'honda-civic', 'honda-accord', 'toyota-camry', 'chevrolet-trax', 'ford-explorer', 'ram-1500', 'gmc-sierra-1500', 'ford-maverick', 'jeep-grand-cherokee', 'toyota-tundra', 'chevrolet-traverse', 'nissan-rogue', 'hyundai-ioniq-5', 'kia-telluride', 'toyota-corolla'], TALL = { SUV: 66, Pickup: 77, Sedan: 57 };
const low = s => s[0].toLowerCase() + s.slice(1), cap = s => s[0].toUpperCase() + s.slice(1), sentences = s => s.split(/(?<=[.!?”]) (?=[A-Z“])/);
// As many whole sentences as fit, and always the first
const upTo = (s, n) => sentences(s).reduce((t, x) => !t ? x : t.length > n || (t + x).length >= n ? (t += '\u0000', t) : `${t} ${x}`, '').replace(/\u0000/g, '');
const box = line => [0, 1].flatMap(k => { const l = line.filter((_, i) => i % 2 === k); return [Math.min(...l), Math.max(...l)]; });

export function storyPart(kit, c, root) {
  const { F, S, Signs, V, U, MEDIA, deep, usd, short, esc, credit, crashData, owners, parts, works, verdicts, spoken, day } = kit, art = works[c.id], v = verdicts[c.id] && spoken(c), d = deep[c.id]; if (!art || !v?.pick?.US || !d) return null;
  const me = short(c), ev = c.fuel === 'Electric', hybrid = !ev && !!art.parts.battery, wheels = WHEELS[c.drive], far = F.far(F.BASE.miles), has = l => l.filter(id => art.parts[id]), cards = [];
  const add = (k, small, h, p, more) => cards.push({ k, small, h, p, ...more });

  add('top', `${c.year} ${c.make}`, c.model, v.short, { note: credit(c) });

  // Inside, on the photograph of its cabin: how you set the heat, and halfway the ring goes on to the screen. Two pictures of one dashboard would look alike.
  // A part that has changed since the photograph is left out, and so is the whole picture when the cabin is a new design: a picture that has to be explained away teaches nothing.
  const seat = cabinArt(kit, c), shot = seat && MEDIA[c.id].views.cabin, since = SINCE[c.id] || {}, first = seat && !/old design/.test(F.shows(shot)) && ['climate', 'gear'].find(k => seat.at[k] && !since[k]); if (first) {
    const say = cabinSay(kit, c, seat, root), both = first === 'climate' && seat.at.screen && !since.screen, n = say.screen.head, size = /(\S+)-inch/.exec(n)?.[1], its = size ? `the ${size}-inch screen` : `a screen of ${low(n).replace(/^from /, '')}`;
    const words = sentences(say[first].text).filter(s => !/set their own/.test(s)).slice(0, 2), then = both ? sentences(say.screen.text).filter(s => /show up here|on it too/.test(s)).slice(0, 1).map(s => /* the words are about the screen already */ ['sides', 'screen', 'split'].includes(seat.heat) && / here/.test(s) ? `The screen measures ${size || low(n).replace(/^from /, '')} inches and shows your phone’s maps and music too${/cable/.test(s) ? ', without a cable' : ''}.`.replace('inches inches', 'inches') : s.replace('show up here', `show up on ${its}`).replace('on it too', `on the ${size}-inch screen too`)) : [];
    add('inside', 'Inside', first === 'gear' ? low(say.gear.head).replace(/^a dial you turn$/, 'a dial in place of a lever').replace(/^./, x => x.toUpperCase()) : say[first].head, [...(first === 'gear' ? ['You turn it to drive or to reverse, and it takes less room than a lever.'] : words), ...then].join(' '), { rings: then.length ? [first, 'screen'] : [first], note: `${credit(c, undefined, shot)}. Other versions can look different inside.`, to: `#cabin/${first}`, go: 'Look around the cabin' });
  }

  // The same car as glass: one part after the other lights up, then the power runs.
  add('power', 'What moves it', `${c.hp} hp to ${wheels}`, ev ? `The battery feeds a motor that turns ${wheels}. No gas, no exhaust and nothing to shift.` : hybrid ? 'Amber is gas, blue is electricity. They share the work by themselves, and you never plug it in.' : `The engine burns gas. The gearbox passes its power on to ${c.drive === 'Four' ? 'the back wheels, and to the front ones when you ask for it' : wheels}.`,
    { light: has(ev ? ['battery', 'motor', 'wheels'] : hybrid ? ['engine', 'battery', 'motors', 'motor', 'wheels'] : ['engine', 'gearbox', 'wheels']), to: '#works', go: 'See how it works' });

  // On the road: how far it goes, and what that costs in a year.
  const year = F.fuelCost(c), about = n => `about ${usd(Math.round(n / 10) * 10)}`, kin = c.also?.[0];
  if (ev) add('road', 'On the road', `${c.range} miles on a charge`, `Charging it at home costs ${about(year)} a year if you drive ${far}.`);
  else if (c.mpg) add('road', 'On the road', `${c.mpg} miles on a gallon`, `That’s ${about(year)} of gas a year if you drive ${far}.${!kin?.mpg ? '' : kin.mpg - c.mpg >= F.LEAD.mpg ? ` The hybrid gets ${kin.mpg}.` : kin.hp - c.hp > 50 ? ' The hybrid gets about the same, with more power.' : ''}`);
  // Three pickups have no official mileage yet. What they pull is known, so the picture answers that and says what is missing.
  else if (c.tow) add('road', 'On the road', `It tows up to ${c.tow.toLocaleString('en-US')} lb`, 'That’s the most with the standard engine. Its gas mileage isn’t out yet, so we can’t say what the gas costs.');
  else add('road', 'On the road', 'Its mileage isn’t out yet', `The government hasn’t published it for the ${c.year} ${me}, so we can’t say yet what its gas costs.`);
  Object.assign(cards.at(-1), { to: '#works/cruise', go: 'Watch it drive' });

  // How it did in crash tests, with the test that went worst, while its helpers show where they look.
  const tests = crashData.cars[c.id]?.ratings || {}, at = n => Object.keys(WEAK).filter(k => tests[k] && F.grade(tests[k]) === n).map(k => WEAK[k]), poor = at(1), marginal = at(2), crash = [['front', c.crash?.frontal], ['side', c.crash?.side], ['rollover', c.crash?.rollover]].filter(x => x[1]), list = l => l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
  const weak = poor.length > 1 ? `${{ 2: 'Two', 3: 'Three' }[poor.length]} of the insurance institute’s tests went badly: ${list(poor)}.` : poor.length ? `One of the insurance institute’s tests went badly: ${poor[0]}.` : marginal.length ? `Its weakest result: ${marginal[0]}.` : '', award = /^Top Safety Pick\+?/.exec(c.iihs || '')?.[0], later = /if built after (.+)$/.exec(c.iihs || '')?.[1];
  const feats = S.sorted(d).filter(f => S.kind(f) === 'safety' && V.sale(d).every(t => (f.trims[t.id] ?? f.trims.all) === 'standard')), seen = WATCH.map(k => [k, feats.find(f => Signs.of(f.name)[0] === k)]).filter(x => x[1]).slice(0, 4).map(([k, f]) => [k, S.plain(f)]);
  const prize = award && `It also earned the insurance institute’s ${award}${later ? ` if it was built after ${later}` : ''}.`, helps = seen.length > 1 ? `Every version has ${list(seen.slice(0, 2).map(([, t]) => low(t)))}.` : '';
  // A bad result belongs in the large line, beside the stars: someone who watches for a minute would only take away "safe".
  const but = F.but(tests);
  if (c.stars) add('safe', 'How safe is it?', `${c.stars} of 5 stars${but || ' in crash tests'}`, but ? `The stars come from the government. ${weak}` : weak || prize || helps);
  else if (award) add('safe', 'How safe is it?', award, `That is the insurance institute’s ${/\+$/.test(award) ? 'best' : 'second best'} award${later ? `, for those built after ${later}` : ''}. The government hasn’t rated it yet.`);
  else add('safe', 'How safe is it?', but ? `No overall rating yet${but}` : 'No overall crash rating yet', crash.length ? `So far it has ${list(crash.map(([t, n]) => `${n} of 5 stars for the ${t}${t === 'rollover' ? '' : ' crash'}`))}.${weak ? ` ${weak}` : ''}` : `The government hasn’t tested the ${c.year} ${me} yet.${weak ? ` ${weak}` : ''}`);
  Object.assign(cards.at(-1), { watch: seen, every: `On every ${me}`, to: '#safety', go: 'See every test' });

  // What owners complain about most, with the part in red. Nobody checks these reports, so the card says so.
  // With too few reports there is nothing to say in a minute. The page itself says that.
  const o = owners.cars[c.id]; if (o && !/^Too few reports/.test(o.sum)) {
    const first = o.problems.find(p => parts[c.id]?.parts[p.part]), [, none, rest] = /^((?:No single fault|Too few reports)[^.]*)\. (.+)$/.exec(o.sum) || [], tile = first && parts[c.id].parts[first.part], span = o.years?.length > 2 ? `${o.years[0]} to ${o.years.at(-1)}` : o.years?.join(' and '), n = x => x.toLocaleString('en-US'), recall = first?.src.some(s => s.kind === 'recall');
    // A fault of the plug-in version only is said to be one.
    const plug = first && sentences(first.text).find(s => /plug-in/.test(s)), says = first && [upTo(first.text, 120)].map(s => plug && !s.includes(plug) ? `${s} ${plug}` : s)[0], more = recall && !/recalled/.test(says) ? ' Some were recalled for it.' : '';
    add('said', none ? 'What owners complain about' : 'What owners complain about most', none || first.title, none ? rest : says + more, { ...(tile && { lit: [...tile.box, ...tile.from] }), note: first ? `${!none && first.n ? `${first.about ? 'About ' : ''}${n(first.n)} of ${n(o.of)} complaints` : `From ${n(o.of)} complaints`} to the US safety agency about ${span} models. Nobody has checked them.` : 'Owners send these to the US safety agency. Nobody checks them.', to: '#owners', go: first ? 'Read what they wrote' : 'What we know so far' });
  }

  // Its own trunk with a family's things, and the back seat.
  const load = kit.loaded.say(c), leg = c.legR ? ` The back seat has ${U.len(c.legR)} of legroom.`.replace(' in ', ' inches ') : '';
  if (!/tell/.test(load.head)) add('room', 'A stroller, two suitcases and a carry-on', load.head, `${upTo(load.more, 90)}${leg}`, { note: MEDIA[c.id]?.views?.back ? `${credit(c, undefined, MEDIA[c.id].views.back)}. The things are drawn.` : '', to: '#size/trunk', go: `See its ${c.type === 'Truck' ? 'bed' : 'trunk'}` });

  // What it costs, in the visitor's own numbers: js/story.js reads them from the page.
  add('cost', 'What it costs', '', '', { to: '#cost', go: 'Change the numbers' });

  const p = verdicts[c.id].pick.US, why = upTo(p.why, 170);
  add('pick', 'Our pick', `Get the ${p.name}`, why.length < 60 ? sentences(p.why).slice(0, 2).join(' ') : why, { price: usd(p.price), note: esc(v.basis) });

  // Everyone gets time to read. What is left of the minute is shared out by length.
  const long = o => o.k === 'cost' ? 110 : ['small', 'h', 'p'].reduce((n, k) => n + o[k].length, 0), run = cards.slice(0, -1), base = 2.2, share = (MINUTE - LAST - run.length * base) / run.reduce((n, o) => n + long(o), 0); for (const o of run) o.ms = Math.round((base + long(o) * share) * 1000);
  // From the camera of the light see-through picture (complaints, helpers) to that of the glass car. Both were taken from the same place.
  const [a, b, p0, q0] = box(parts[c.id].see.line), [x0, x1, y0, y1] = box(art.line), sx = (x1 - x0) / (b - a), sy = (y1 - y0) / (q0 - p0), fix = n => +n.toFixed(4);
  for (const o of cards) { for (const k of ['small', 'h', 'p']) o[k] = F.whole(o[k].replace(/'/g, '’')); o.h = o.h.replace(/\.$/, ''); for (const k of Object.keys(o)) if (o[k] === '' || o[k] === false) delete o[k]; }
  const data = { id: c.id, name: me, map: [sx, sy, x0 - a * sx, y0 - p0 * sy].map(fix), line: [x0 / art.w, x1 / art.w, y0 / art.h, y1 / art.h].map(fix), front: [...c.ends, ...(kit.tall[c.id] || [.2, .8])].map(fix), tail: MEDIA[c.id]?.views?.back ? [MEDIA[c.id].views.back.half ?? -1, RIGHT.includes(c.id) ? 1 : -1] : null, tall: c.hgt || TALL[c.type] || 62, cards };
  return { title: `The ${me} in one minute`, data };
}
// The button that starts it. It says what you get, and it is the only thing on the first screen that moves.
// `brief`: the switch between outside and inside stands in the same row on a phone, so there the button says it in three words.
export const storyButton = (s, { esc, F }, brief) => s ? `<p class="c-min"><button type="button" data-minute${brief ? ` aria-label="${esc(s.title)}"` : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>${brief ? `<span class="c-long">${esc(F.whole(s.title))}</span><span class="c-few">In one minute</span>` : esc(F.whole(s.title))}</button></p>` : '';
export const storyData = s => s ? `<script type="application/json" id="minute">${JSON.stringify(s.data).replace(/</g, '\\u003c')}</script>` : '';
