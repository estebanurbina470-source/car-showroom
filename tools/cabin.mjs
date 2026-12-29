import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// "Inside the CR-V" on a car's page: the photograph of its cabin, and what each thing in it is. Tap the screen, the wheel or the gear lever: the rest goes dark, and one answer says what it is and which version has it.
// It stands only where we have a photograph of the cabin (`views.cabin` in data/media.json). data/cabins.json says where things are in it, in hundredths of its width and height, and which kind of heat controls and gear selector the car has.
// Both were read off each photograph by eye, so an entry counts only for the photograph it was made for (`of`: the first letters of the sha1 of its link).
// js/works.js lights the parts, the look is css/works.css, and tools/car-page.mjs puts it after "How it works".
// Sizes, features and versions come from the car's own file (data/deep). What nobody has confirmed is called "not confirmed", never "doesn't have it".
const AT = JSON.parse(readFileSync(new URL('../data/cabins.json', import.meta.url))), NAME = { screen: 'Screen', cluster: 'Driver display', wheel: 'Steering wheel', climate: 'Heat and air', gear: 'Gear selector', four: '4WD lever', tray: 'Phone tray', seats: 'Seats', mirror: 'Mirror' }, ORDER = Object.keys(NAME);
const and = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`, cap = s => s[0].toUpperCase() + s.slice(1), an = n => /^(8|11|18)/.test(n) ? 'an' : 'a';

// What a photograph alone would get wrong, because the car has changed since it was taken. Checked on December 28, 2026:
// Maverick: "Ford has deleted the Maverick's physical HVAC controls", thedrive.com/car-reviews/2025-ford-maverick-hybrid-awd-first-drive-review; the dial stayed, thedrive.com/news/2025-ford-maverick-fixes-every-issue-you-probably-had-with-it-for-27890.
// Silverado: a small gear selector on the steering column, motor1.com/news/814436; a pair of knobs below the vents, but no longer with the temperature on them, and for the Sierra up and down switches instead, gmauthority.com/blog/2026/12/all-new-2027-silverado-sierra-do-away-with-this-useful-hvac-feature.
// F-150: rows of buttons and knobs below the screen, slashgear.com/2047891. Sportage: one panel for heat and music with a switch between them, and a dial, kbb.com/reviews/driving-the-2026-kia-sportage-hybrid-sx-prestige-awd.
// Tucson: only the higher versions have the stalk, cars.com/articles/479593. Telluride: a small touch screen for the heat beside the driver's display, thedrive.com/news/the-kia-tellurides-only-fault-is-its-awful-climate-controls.
// RAV4: real buttons for the temperature, the fan on the screen, carscoops.com/2026/07/toyota-rav4-touchscreen-buttons and edmunds.com/car-news/2026-toyota-rav4-interior-review-functional-boring.html; a shift knob on the SE, XLE Premium and GR SPORT, a toggle switch on the Limited, pressroom.toyota.com/the-next-adventure-begins-2026-rav4-arrives-this-winter.
// Tesla: a swipe on the screen for drive and reverse, tesla.com/ownersmanual/modely.
export const SINCE = {
  'ford-f-150': { screen: 'The photo shows the smaller one it had before.' },
  'ford-maverick': { screen: 'The photo shows the smaller one it had before.', climate: 'The two knobs in this older photo are gone, so setting them takes a look.' },
  'chevrolet-silverado-1500': { screen: 'The photo shows the smaller one it had before.', gear: 'The lever in this older photo is gone. That frees the space between the seats for bags and phones.' },
  'toyota-rav4': { all: 'The photo shows the Japanese version, so the wheel is on the right.' },
  'gmc-sierra-1500': { screen: 'The photo shows the smaller one it had before.', climate: 'The new ones are switches you push up and down, in place of the knobs in this older photo.' },
};
const HEAT = {
  split: ['Buttons for the heat, a screen for the rest', 'The buttons under the screen set the temperature by feel. The fan is on the screen, so that takes a look.'],
  knobs: ['Real knobs for heat and air', 'You can find and turn them without taking your eyes off the road.'], buttons: ['Real buttons for heat and air', 'You can feel for them without taking your eyes off the road.'], toggles: ['Real switches for heat and air', 'You can feel for them without taking your eyes off the road.'],
  fan: ['Buttons for heat, a knob for the fan', 'You can feel for them without taking your eyes off the road.'], touch: ['A smooth panel you touch', 'There is nothing to feel for, so setting the heat takes a look.'], screen: ['Heat and air are on the screen', 'There is no knob to feel for, so setting them takes a look.'],
  both: ['One panel for heat and for music', 'A switch turns the same knobs from one job to the other, so look before you turn them.'], sides: ['Arrows beside the screen set the heat', 'They stand on both sides of it. The rest is on the screen itself.'], mix: ['Buttons, and a small screen of its own', 'The buttons do the basics. The rest is on a small touch screen between the two big ones.'],
};
const GEAR = {
  toggle: ['A small switch, or a lever', 'The photo shows the small switch that the Limited has. The SE, XLE Premium and GR SPORT have a lever.'],
  lever: ['A lever between the seats', 'From front to back: park, reverse, neutral, drive.'], stalk: ['A stalk behind the wheel', 'That keeps the space between the seats free for bags and phones.'], dial: ['A dial you turn', 'It takes less room than a lever.'], push: ['A short lever with a button for park', 'Pull it back for drive and push it forward for reverse. It springs back to the middle each time.'],
};

// The versions of a car, and the shortest words for some of them: "Every version but the LX", "From the EX up", "10 of 21, the cheapest is the SEL Premium".
function versions(V, d) {
  const all = V.sale(d), at = (v, id) => v && typeof v === 'object' ? v[id] ?? v.all : v, mixed = t => /hybrid/i.test(t.powertrain) && !/mild/i.test(t.powertrain), same = (a, b) => a.length === b.length && a.every(t => b.includes(t)), tidy = s => s.replace(/\s+/g, ' ').trim();
  // A trim's name without the words for its body and drive says enough as long as all of its versions agree.
  const keys = [t => tidy(t.name.replace(/\b[24]-door\b|\b(?:sedan|hatchback)\b|^L (?=\S)| plug-in$/gi, '')), t => tidy(`${t.name} ${V.cab(t)}`), V.called], groups = key => { const m = new Map(); for (const t of all) m.has(key(t)) ? m.get(key(t)).push(t) : m.set(key(t), [t]); return [...m]; };
  const names = (l, ask = []) => {
    if (l.length === all.length) return 'Every version'; if (all.some(mixed) && !all.every(mixed)) { if (same(l, all.filter(mixed))) return 'Every hybrid'; if (same(l, all.filter(t => !mixed(t)))) return 'Every gas version'; }
    for (const key of keys) {
      const g = groups(key), full = ([, ts]) => ts.every(t => l.includes(t)); if (!g.every(x => full(x) || !x[1].some(t => l.includes(t)))) continue;
      const yes = g.filter(full).map(x => x[0]), none = g.filter(x => !full(x)), no = none.map(x => x[0]), n = yes.length, few = yes.join(', '), sure = !none.some(x => x[1].some(t => ask.includes(t)));
      if (sure && no.length === 1 && n > 2) return `Every version but the ${no[0]}`; if (n < 3 || (n < 6 && few.length < (sure ? 46 : 70))) return few; if (g.slice(-n).every(full)) return `From the ${yes[0]} up`; if (sure && g.slice(0, n).every(full)) return `Every version below the ${g[n][0]}`;
      if (sure && no.length < 4 && and(no).length < 34) return `Every version but the ${and(no)}`; return `${l.length} of ${all.length}, the cheapest is the ${yes[0]}`;
    }
    const first = groups(keys[0]).find(([, ts]) => ts.includes(l[0])); return `${l.length} of ${all.length}, the cheapest is the ${first[1].every(t => l.includes(t)) ? first[0] : V.called(l[0])}`;
  };
  // What a feature is on each version: with it, for extra money, without it, and not confirmed.
  const feature = re => { const l = (d.features || []).filter(f => re.test(f.name)), is = t => { const v = l.map(f => at(f.trims, t.id)); return ['standard', 'option'].find(s => v.includes(s)) || (v.length && v.every(s => s === 'none') ? 'none' : ''); }, of = s => all.filter(t => is(t) === s); return { std: of('standard'), opt: of('option'), no: of('none'), ask: of(''), of: is }; };
  // A figure on each version, smallest first, and the versions it isn't confirmed for.
  const figure = key => { const m = new Map(), ask = []; for (const t of all) { const v = V.spec(d, t, key); typeof v === 'number' ? m.has(v) ? m.get(v).push(t) : m.set(v, [t]) : ask.push(t); } return { sizes: [...m].sort((a, b) => a[0] - b[0]), ask }; };
  const unsure = (ask, rest) => !ask.length ? '' : ask.length + rest === all.length ? 'Not confirmed on the others' : `Not confirmed: ${low(names(ask))}`;
  // One line of an answer: what it is, which versions have it, and in small letters which offer it for extra money and which nobody has confirmed.
  const row = (what, f) => { const n = f.std.length + f.opt.length; return n && [what, f.std.length ? names(f.std, f.ask) : `For extra money: ${low(names(f.opt, f.ask))}`, [f.std.length && f.opt.length ? `For extra money: ${low(names(f.opt, f.ask))}` : '', unsure(f.ask, n)].filter(Boolean)]; };
  return { all, names, feature, figure, unsure, row };
}
const low = s => /^(Every|From|Below)\b/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
// The same words behind a verb in a heading, which must not promise what only some versions have: "Heated on two versions", "Heated from the Limited up".
const onSome = s => { const n = s.split(', ').length, of = /^(\d+ of \d+), /.exec(s); return !s ? 'for extra money' : of ? `on ${of[1]} versions` : /^From /.test(s) ? low(s) : /^Every version but /.test(s) ? s.replace('Every version but', 'on all but') : /^Every /.test(s) ? `on ${low(s)}` : n === 1 ? `on the ${s}` : `on ${['two', 'three', 'four', 'five'][n - 2]} versions`; };

// What each thing in this cabin is: { name, head, text, rows (what, on which versions, small print), links }.
export function cabinSay(kit, c, art, root) {
  const { V, S, U, deep, usd, short } = kit, d = deep[c.id], { all, names, feature, figure, unsure, row } = versions(V, d), t = V.match(d, c) || V.like(d, c) || all[0], since = SINCE[c.id] || {}, wish = new Set(S.wishes(d, U).map(w => w.key)), tesla = c.make === 'Tesla', out = {};
  const put = (id, head, says, rows = [], links = []) => { out[id] = { name: NAME[id], head, text: says.filter(Boolean).join(' '), rows: rows.filter(Boolean), links: links.filter(Boolean) }; }, cheapest = (key, words) => wish.has(key) && [`#which/${key}`, words];
  const phone = feature(/^Wireless Apple/), cable = feature(/^Wired Apple/), google = feature(/^Google built-in/), nav = feature(/^Built-in navigation/), charge = feature(/^Wireless phone charging/), warm = feature(/^Heated front seats/), cool = feature(/^Cooled front seats/), grip = feature(/^Heated steering wheel/), zones = feature(/^Two-zone/), glass = feature(/^Head-up/), motor = feature(/^Power driver seat/), hands = feature(/^Hands-free highway/), hide = feature(/^Leather seats/), like = feature(/^Leather-like seats/), dims = feature(/^Auto-dimming mirror/), eye = feature(/^Digital rearview/);
  // What the seats of a version are made of: its own list of features says so for leather and what looks like it, the list of its interiors for the rest.
  const made = t => { if (hide.of(t) === 'standard') return 'Leather'; if (like.of(t) === 'standard') return 'Leather-like'; const m = (d.interiors || []).filter(i => i.trims?.includes?.(t.id)).map(i => i.material || ''); return m.some(s => /^cloth$/i.test(s)) ? 'Cloth' : m.some(s => /cloth/i.test(s)) ? 'Leather-like and cloth' : m.some(s => /vinyl/i.test(s)) ? 'Vinyl' : hide.of(t) === 'none' && like.of(t) === 'none' ? 'Cloth' : ''; }, size = n => `${n} inches`, some = f => onSome(f.std.length ? names(f.std, f.ask) : '');

  // The screen in the middle.
  { const { sizes, ask } = figure('screen'), n = sizes.map(s => s[0]), known = all.length - ask.length, maps = google.std.length + google.opt.length ? google : nav;
    put('screen', !n.length ? 'The screen in the middle' : n.length === 1 ? `${cap(an(n[0]))} ${n[0]}-inch touchscreen` : n.length === 2 ? `${n[0]} or ${n[1]} inches` : `From ${n[0]} to ${n.at(-1)} inches`,
      [since.screen, tesla ? 'Tesla has its own maps and music. Apple CarPlay and Android Auto don’t work here. You choose drive and reverse on it too, with a swipe.' : phone.std.length === all.length ? 'Your phone’s maps and music show up here, without a cable.' : phone.std.length + cable.std.length ? 'Your phone’s maps and music show up here.' : 'Maps, music and the backup camera show up here.'],
      [...[...sizes].reverse().map(([s, l], i) => [size(s), names(l, ask), i ? [] : [unsure(ask, known)].filter(Boolean)]), !tesla && phone.std.length && phone.std.length < all.length && ['Without a cable', names(phone.std, phone.ask), [phone.std.length + cable.std.length >= all.length ? 'With a cable on the others' : unsure(phone.ask, phone.std.length)].filter(Boolean)], !tesla && row(maps === google ? 'Google Maps built in' : 'Has its own maps', maps)], [n.length > 1 && cheapest('screen', 'The cheapest with the large one')]); }

  // The display behind the wheel.
  if (art.at.cluster) { const { sizes, ask } = figure('cluster'), n = sizes.map(s => s[0]), small = n[0] < 5;
    put('cluster', art.dials === 1 ? 'Real dials, a small screen between them' : !n.length ? 'A screen in place of dials' : n.length === 1 ? ask.length ? 'Right behind the wheel' : `${n[0]} inches, right behind the wheel` : small ? `Real dials, or a ${n.at(-1)}-inch screen` : n.length === 2 ? `${n[0]} or ${n[1]} inches` : `From ${n[0]} to ${n.at(-1)} inches`, ['Your speed, your range and warnings, right below your view of the road.', !n.length && art.dials !== 1 && 'Its size isn’t confirmed.', (glass.std.length || glass.opt.length) && 'With a head-up display, your speed also floats on the windshield.'],
      [...[...sizes].reverse().map(([s, l], i) => [s < 5 ? 'Dials, small screen' : size(s), names(l, ask), i ? [] : [unsure(ask, all.length - ask.length)].filter(Boolean)]), row('Head-up display', glass)]); }

  // The steering wheel.
  put('wheel', grip.std.length === all.length ? 'It warms your hands' : grip.std.length + grip.opt.length ? `Heated ${some(grip)}` : 'Music and cruise at your thumbs', [tesla ? 'The two small wheels under your thumbs set the volume and the cruising speed.' : 'The buttons under your thumbs run music, calls and cruise control.', (hands.std.length || hands.opt.length) && (hands.std.length === all.length ? 'On mapped highways it can steer by itself while you watch the road.' : 'On some versions it can steer by itself on mapped highways, while you watch the road.')], [row('Heated', grip), row('Steers by itself', hands)]);

  // Heat and air.
  { const [head, say] = HEAT[art.heat]; put('climate', head, [since.climate || say, zones.std.length === all.length ? 'Driver and passenger each set their own temperature.' : zones.std.length && 'With two temperatures, driver and passenger each set their own.'], [zones.std.length && zones.std.length < all.length && row('Two temperatures', zones)]); }

  // How you choose park, reverse and drive.
  if (art.at.gear) { const [head, say] = GEAR[art.gear], how = String(V.spec(d, t, 'transmission') || c.trans || ''), few = all.filter(o => /^\d-speed manual/.test(V.spec(d, o, 'transmission') || '')), told = d.specs.find(s => s.key === 'transmission')?.note || '';
    const both = c.id === 'hyundai-tucson'; put('gear', both ? 'A stalk or a lever' : head, [both ? 'The stalk behind the wheel keeps the space between the seats free for bags and phones.' : since.gear || say, /manual; .*automatic optional/i.test(how) ? 'Most versions come with a 6-speed manual, and this automatic costs extra.' : few.length ? `The ${names(few)} comes with a ${parseInt(V.spec(d, few[0], 'transmission'))}-speed manual.` : /^A 6-speed manual .*a few 4WD versions/.test(told) && 'A few four-wheel-drive versions can also have a 6-speed manual.', both && 'The lower versions have a lever between the seats instead.'], [], [kit.works?.[c.id]?.parts.gearbox && ['#works/gearbox', 'See what the gearbox does']]); }
  if (art.at.four) put('four', 'This one picks the wheels that pull', ['Two for dry roads, all four for snow and mud, and a low gear for climbing over rocks.'], [], [[`${root}learn/#drive/four`, 'How four-wheel drive works']]);

  // Where the phone lies.
  if (art.at.tray && charge.std.length + charge.opt.length) put('tray', charge.std.length === all.length ? 'It charges your phone, no cable' : `Charges your phone ${some(charge)}`, ['Lay the phone down flat, and it charges by itself.'], [row('Wireless charging', charge)], [cheapest('charge', 'The cheapest with wireless charging')]);

  // The seats.
  if (art.at.seats) { const dark = all.filter(t => !made(t)), kinds = ['Cloth', 'Vinyl', 'Leather-like and cloth', 'Leather-like', 'Leather'].map(k => [k, all.filter(t => made(t) === k)]).filter(k => k[1].length), one = kinds.map(k => k[0].toLowerCase()).filter(k => k !== 'leather-like and cloth');
    put('seats', one.length > 1 ? cap(one.join(', ').replace(/, ([^,]*)$/, ' or $1')) : !dark.length && { cloth: 'Cloth seats', 'leather-like': 'Seats that look like leather', leather: 'Leather seats' }[one[0]] || 'What you sit on', [one.length > 1 && one[0] === 'cloth' && 'Cloth stays cooler in the sun, and the others wipe clean.', cool.std.length && 'Cooled seats blow air through small holes.'], [...kinds.map(([k, l], i) => [k, names(l, dark), i < kinds.length - 1 ? [] : [unsure(dark, all.length - dark.length)].filter(Boolean)]), row('Heated', warm), row('Cooled', cool)], [cheapest('warm', 'The cheapest with heated seats')]); }

  // The mirror.
  if (art.at.mirror && (dims.std.length || eye.std.length)) { const cam = eye.std.length > 0; put('mirror', (cam ? eye : dims).std.length === all.length ? cam ? 'A mirror that is also a screen' : 'It dims by itself at night' : `${cam ? 'Also a screen' : 'Dims by itself'} ${some(cam ? eye : dims)}`, [cam ? 'A camera shows what is behind you, even when the trunk is full to the roof.' : 'So the lights of the car behind you don’t blind you.'], [row(cam ? 'With the camera' : 'Dims by itself', cam ? eye : dims)]); }

  // First, before anything is tapped: what the version this page starts with has, and what comes further up.
  { const n = V.spec(d, t, 'screen'), has = [typeof n === 'number' && `${an(n)} ${n}-inch screen`, made(t) && !/ and /.test(made(t)) && `${made(t).toLowerCase()} seats`, charge.of(t) === 'standard' ? 'wireless charging' : warm.of(t) === 'standard' && 'heated seats'].filter(Boolean), more = [['Heated seats', warm], ['Wireless charging', charge], ['Leather seats', hide], ['Leather-like seats', like], ['Cooled seats', cool], ['Power driver’s seat', motor]].filter(([, f]) => f.of(t) !== 'standard' && f.std.length).slice(0, 3);
    out.all = { name: `What the ${V.called(t)} comes with`, head: cap(and(has)), text: [`${t === all[0] ? 'It’s the cheapest version' : `It starts at ${usd(t.price)}`}${more.length ? ', and others add more' : ''}.`, since.all, since.screen && 'This photo is from before the newest cabin. Where that matters, the answer says so.'].filter(Boolean).join(' '), rows: more.map(([w, f]) => row(w, f)).filter(Boolean), links: [] };
    // Next to another car (js/compare.js) both answer the same questions in the same order, also when no version has the thing.
    const tell = (what, f, as = '') => { const r = row(what, f); return r ? [what, as && !/^For extra/.test(r[1]) ? `${as}: ${r[1][0] === 'E' || r[1][0] === 'F' ? low(r[1]) : r[1]}` : r[1], ...r[2].map(m => m.length > 36 && /^Not confirmed: /.test(m) ? `Not confirmed on ${f.ask.length} versions` : m)] : [what, f.no.length === all.length ? 'On no version' : 'Not confirmed']; }, real = hide.std.length > 0, both = real && like.std.length > 0;
    const skin = real || !like.std.length && hide.opt.length ? tell('Leather seats', hide, both ? 'Leather' : '') : tell('Leather seats', like, like.std.length ? 'Leather-like' : ''); if (both) skin.splice(2, 0, `Leather-like: ${low(names(like.std, like.ask))}`);
    out.all.has = [tell('Heated seats', warm), tell('Cooled seats', cool), tell('Heated steering wheel', grip), skin, tell('Power driver’s seat', motor), tell('Wireless charging', charge), tell('Head-up display', glass)]; }
  return out;
}

// The same in two or three words, for the page where all cabins stand on one wall (tools/wall.mjs). For each thing: what it says, what it is sorted by (the smallest first) and the group it stands in. `at` says where in the photograph it is, `old` that the photograph shows it as it was before.
const FEW = { knobs: ['Knobs', 'feel'], toggles: ['Switches', 'feel'], buttons: ['Buttons', 'feel'], fan: ['Buttons and a fan knob', 'feel'], split: ['Buttons and the screen', 'half'], sides: ['Arrows by the screen', 'half'], mix: ['Buttons and a small screen', 'half'], both: ['Shared with the music', 'half'], touch: ['A smooth panel', 'look'], screen: ['On the screen', 'look'] }, SHIFT = { lever: 'A lever', stalk: 'A stalk', dial: 'A dial', push: 'A short lever', toggle: 'A lever or a switch' };
export function cabinFew(kit, c, art) {
  const { V, deep, usd } = kit, d = deep[c.id], { all, feature, figure } = versions(V, d), since = SINCE[c.id] || {}, tesla = c.make === 'Tesla', out = {}, put = (id, text, by, group, at = id) => { const seen = art?.at[at]; out[id] = { text, by, group, at: seen ? at : null, tag: seen && (since[id] ? 'older photo' : since.all && 'Japanese version') || undefined }; };
  const sizes = key => figure(key).sizes.map(s => s[0]), inches = n => n.length > 2 ? `${n[0]} to ${n.at(-1)} inches` : `${n.join(' or ')} inches`, price = l => Math.min(...l.map(t => t.price));
  { const n = sizes('screen'); if (n.length) put('screen', inches(n), -n.at(-1)); }
  { const n = sizes('cluster'), round = art?.dials === 1, dial = round || n[0] < 5; if (tesla) put('cluster', 'On the middle screen', 0, 'none', 'screen'); else if (round || n.length || art?.at.cluster) put('cluster', round ? 'Real dials' : !n.length ? 'Size not confirmed' : n[0] < 5 ? `Dials or ${n.at(-1)} inches` : inches(n), n.length ? -n.at(-1) : 99, dial ? 'dials' : 'screen'); }
  const have = (id, word, f) => { const std = f.std.length; put(id, std === all.length ? `${word} on every version` : std ? `${word} from ${usd(price(f.std))}` : f.opt.length ? `${word} for extra money` : f.no.length === all.length ? `Never ${word.toLowerCase()}` : 'Not confirmed', std ? price(f.std) : f.opt.length ? price(f.opt) + 1e6 : 1e7, std ? 'yes' : f.opt.length ? 'extra' : 'no'); };
  have('wheel', 'Heated', feature(/^Heated steering wheel/)); { const f = feature(/^Wireless phone charging/); if (f.std.length + f.opt.length) have('tray', 'Charges', f); }
  if (!art) return out; put('all', `From ${usd(c.price)}`, 0); out.all.at = 'all'; if (since.all) out.all.tag = 'Japanese version';
  { const [text, group] = FEW[art.heat]; put('climate', text, ['knobs', 'toggles', 'buttons', 'fan', 'split', 'sides', 'mix', 'both', 'touch', 'screen'].indexOf(art.heat), group); }
  if (tesla) put('gear', 'A swipe on the screen', 3, 'other', 'screen'); else if (art.gear) put('gear', c.id === 'hyundai-tucson' ? 'A stalk or a lever' : SHIFT[art.gear], ['lever', 'push', 'toggle', 'stalk', 'dial'].indexOf(art.gear), { lever: 'lever', push: 'lever', toggle: 'lever', stalk: 'stalk', dial: 'other' }[art.gear]);
  return out;
}
// What the question box of the front page says about the inside of one car: the answer, a line around it, where to read more (js/ask.js picks the right one).
export function cabinAsk(kit, c, art) {
  const { V, deep } = kit, d = deep[c.id]; if (!d) return {}; const { all, names, figure } = versions(V, d), out = {}, add = (key, head, line, id) => { out[key] = [head, line || '', art?.at[id] ? `cabin:${id}` : 'facts']; }, on = (l, ask) => onSome(names(l, ask)), blind = 'We don’t have a photo of it yet.';
  const told = (key, id, one, lead) => { const { sizes, ask } = figure(id), l = sizes.map(s => s[0]), big = sizes.at(-1); if (!l.length) return false; add(key, one(l), l.length > 1 && lead(l, on(sizes[0][1], ask), on(big[1], ask)) || (ask.length ? 'Nobody has confirmed it for every version yet.' : all.length > 1 ? 'Every version has it.' : ''), id); return true; };
  told('screen', 'screen', l => l.length === 1 ? `${l[0]} inches, corner to corner.` : `${l.length === 2 ? `${l[0]} or ${l[1]}` : `${l[0]} to ${l.at(-1)}`} inches.`, (l, small, big) => `The ${l.at(-1)}-inch one comes ${big}.`) || add('screen', 'We don’t have its size yet.');
  if (art?.dials === 1) add('dials', 'Real dials.', 'A small screen sits between them.', 'cluster'); else if (c.make === 'Tesla') add('dials', 'Nothing behind the wheel.', 'Your speed stands on the screen in the middle.', 'screen');
  else told('dials', 'cluster', l => l[0] < 5 ? `Real dials, or a ${l.at(-1)}-inch display.` : `A display, ${l.length === 1 ? l[0] : `${l[0]} or ${l.at(-1)}`} inches.`, (l, small, big) => l[0] < 5 ? `The dials come ${small}.` : `The ${l.at(-1)}-inch one comes ${big}.`) || add('dials', ...art?.at.cluster ? ['A display.', 'Its size isn’t confirmed.', 'cluster'] : ['We don’t know that yet.', blind]);
  const say = art && cabinSay(kit, c, art, ''); add('knobs', ...art ? [`${say.climate.head}.`, say.climate.text, 'climate'] : ['We don’t know that yet.', blind]); const to = say?.gear ? 'gear' : 'screen';
  add('shift', ...say?.gear ? [`${say.gear.head}.`, say.gear.text, 'gear'] : c.make === 'Tesla' ? ['A swipe on the screen.', 'It has no lever and no stalk for that.', to] : ['We don’t know that yet.', blind]); return out;
}
// The edges of each place, in hundredths of the photograph: from the left, from the top, how wide, how high.
export const cabinBoxes = art => Object.fromEntries(Object.entries(art.at).map(([id, s]) => { if (s.length === 5) { const [x, y, a, b, turn] = s, t = turn * Math.PI / 180, w = Math.hypot(a * Math.cos(t), b * Math.sin(t)), h = Math.hypot(a * Math.sin(t), b * Math.cos(t)); return [id, [x - w, y - h, 2 * w, 2 * h]]; } const [x, y] = [0, 1].map(k => s.filter((_, i) => i % 2 === k)); return [id, [Math.min(...x), Math.min(...y), Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)]]; }).map(([id, b]) => [id, b.map(n => +n.toFixed(1))]));

// And its outline, on a photograph 1500 wide and 1000 high.
export const cabinRings = art => Object.fromEntries(Object.entries(art.at).map(([id, s]) => [id, place(s).d.replace(/\d+\.\d+/g, n => Math.round(n))]));

// Whether we can show this car's cabin: a photograph, and the places in it.
export const cabinArt = (kit, c) => { const p = kit.MEDIA[c.id]?.views?.cabin, a = AT[c.id]; return p && a && !c.kin && kit.deep[c.id] && createHash('sha1').update(p.link).digest('hex').startsWith(a.of) ? a : null; };

// The part itself. Every place is one path: with a rectangle around everything it darkens the rest, alone it draws the ring. The smallest places come first, because a finger on the driver's display also lies on the wheel around it.
const W = 1500, H = 1000, one = n => +n.toFixed(1), round = (l, r = 16) => l.map((p, i) => {
  const to = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(r / d, .45); return `${one(p[0] + (q[0] - p[0]) * k)} ${one(p[1] + (q[1] - p[1]) * k)}`; }; return `${i ? 'L' : 'M'}${to(l.at(i - 1))}Q${one(p[0])} ${one(p[1])} ${to(l[(i + 1) % l.length])}`;
}).join('') + 'Z';
const place = s => {
  if (s.length === 5) { const [x, y, a, b, turn] = [s[0] * W / 100, s[1] * H / 100, s[2] * W / 100, s[3] * H / 100, s[4] || 0], t = turn * Math.PI / 180, dx = a * Math.cos(t), dy = a * Math.sin(t), arc = `A${one(a)} ${one(b)} ${turn} 1 1 `; return { at: [x, y], size: Math.PI * a * b, d: `M${one(x - dx)} ${one(y - dy)}${arc}${one(x + dx)} ${one(y + dy)}${arc}${one(x - dx)} ${one(y - dy)}Z` }; }
  const l = s.filter((_, i) => i % 2 === 0).map((x, i) => [x * W / 100, s[i * 2 + 1] * H / 100]), mean = i => l.reduce((n, p) => n + p[i], 0) / l.length; return { at: [mean(0), mean(1)], size: Math.abs(l.reduce((n, p, i) => n + p[0] * l[(i + 1) % l.length][1] - l[(i + 1) % l.length][0] * p[1], 0)) / 2, d: round(l) };
};
export function cabinPart(kit, c, root) {
  const { F, esc, short, MEDIA, link } = kit, art = cabinArt(kit, c); if (!art) return '';
  const say = cabinSay(kit, c, art, root), list = ORDER.filter(id => say[id] && art.at[id]), at = Object.fromEntries(list.map(id => [id, place(art.at[id])])), p = MEDIA[c.id].views.cabin;
  const rings = [...list].sort((a, b) => at[a].size - at[b].size).map(id => `<g data-i="${id}"><path class="q-dim" fill-rule="evenodd" d="M-30-30H${W + 30}V${H + 30}H-30Z${at[id].d}"/><path class="q-ring" d="${at[id].d}"/></g>`).join(''), dots = list.map(id => `<circle data-i="${id}" cx="${Math.round(at[id].at[0])}" cy="${Math.round(at[id].at[1])}" r="8"/>`).join('');
  // From one car to the same part in all of them (cars/#inside/screen).
  const every = id => id === 'all' ? ['', 'See every cabin'] : ['screen', 'cluster', 'wheel', 'climate', 'gear', 'tray'].includes(id) && [`/${id}`, 'See it in every car'];
  const text = ['all', ...list].map(id => { const { name, head, text, rows, links } = say[id], wall = every(id); return `<div class="q-one${id === 'all' ? ' on' : ''}" data-i="${id}"><h3><small>${esc(F.whole(name))}</small> ${esc(F.whole(head)).replace(/leather-like/g, 'leather-\u2060like')}</h3><p>${esc(text)}</p>${rows.length ? `<dl>${rows.map(([what, who, more]) => `<div><dt>${esc(what)}</dt><dd>${esc(F.whole(who))}${more.map(m => `<small>${esc(F.whole(m))}</small>`).join('')}</dd></div>`).join('')}</dl>` : ''}${links.length || wall ? `<p class="acts">${links.map(([to, t]) => `<a class="btn" href="${to}">${esc(t)}</a>`).join('')}${wall ? `<a class="btn q-all" href="${root}cars/#inside${wall[0]}">${wall[1]}</a>` : ''}</p>` : ''}</div>`; }).join('');
  return `<section class="sec q-in" id="cabin" data-id="${c.id}" data-has="${esc(JSON.stringify(say.all.has.map(r => r.map(F.whole)))).replace(/"/g, '&quot;')}"><h2 data-rise>${esc(F.whole(`Inside the ${short(c)}`))}<span class="sub">Tap any part.</span></h2>
<div class="q-see"${p.half == null ? '' : ` data-half="${p.half}"`}><img src="${root}pictures/cars/more/${c.id}.webp" width="1600" height="${p.half == null ? 1067 : 2134}" loading="lazy" decoding="async" alt="${esc(p.alt)}"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${rings}${dots}</svg></div>
<div class="q-names" role="group" aria-label="What is in it"><button type="button" data-i="all" aria-pressed="true">All</button>${list.map(id => `<button type="button" data-i="${id}" aria-pressed="false">${NAME[id]}</button>`).join('')}</div>
<div class="q-say" aria-live="polite">${text}</div><p class="q-by">${esc(F.shows(p))}. ${p.credit ? esc(p.credit) : `Photo: ${link(p.by, p.link)}, ${link(p.license, p.terms)}${p.changes ? ', edited' : ''}`}. Other versions can look different inside.</p></section>`;
}
// "Sit inside both", on compare/ and on the pages about one pair: the two photographs, and one row of names for both. js/compare.js fetches them from the cars' own pages. On compare/ (`any`) it stands there for every pair and hides where we have no photograph of one of them.
export function cabinsPart(kit, two, root, any) {
  const { esc, F, short } = kit, base = c => c.kin ? kit.CARS.find(o => o.id === c.id) : c, has = two.every(c => cabinArt(kit, base(c))); if (!has && !(any && kit.CARS.some(c => cabinArt(kit, c)))) return '';
  return `<section class="sec q-both" id="cabins"${has ? '' : ' hidden'}><div class="q-top"><h2 data-rise>Sit inside both<span class="sub">Tap a part.</span></h2><div class="q-names" role="group" aria-label="What is in them"></div></div>
<div class="q-pair">${two.map((c, i) => `<div class="q-side" data-car="${F.key(c)}"><div class="q-room"></div><h3 class="i-who"><i class="dot${i ? ' b' : ''}"></i><span>${esc(F.whole(short(c)))}</span></h3><div class="q-say" aria-live="polite"></div></div>`).join('')}</div></section>`;
}
export { ORDER, NAME };
