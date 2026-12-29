// Why the version we would buy is worth its price, for "Get the EX" on a car's page (tools/car-page.mjs).
// Our verdicts say it in words: "It costs $2,030 more than the LX. That adds blind spot warning, heated front seats and a moonroof." The page shows the same things as pictures right below,
// so the words keep only the price and what no picture can say. Everything the words named comes first among the pictures, because those are the things the choice was made for.

// How our verdicts call a thing, and the feature it is in the car files. A thing that the files don't list as a feature brings its own icon and name.
const SAID = [
  [/blind spot/i, 'Blind spot monitor'], [/heated steering wheel/i, 'Heated steering wheel'], [/cooled front seats/i, 'Cooled front seats'], [/heated (?:front )?seats/i, 'Heated front seats'], [/power (?:driver|front) seats?/i, 'Power driver seat'],
  [/hands-free tailgate/i, 'Hands-free tailgate'], [/power tailgate/i, 'Power tailgate'], [/remote start/i, 'Remote start'], [/push-button start/i, 'Keyless entry and push-button start'], [/two-zone climate/i, 'Two-zone climate control'],
  [/automatic emergency braking/i, 'Automatic emergency braking'], [/adaptive cruise/i, 'Adaptive cruise control'], [/parking sensors that can brake/i, 'Parking sensors with automatic braking'], [/keeps you centered/i, 'Lane centering'],
  [/wireless (?:phone )?charging/i, 'Wireless phone charging'], [/phone mirroring/i, 'Wireless Apple CarPlay and Android Auto'], [/navigation/i, 'Built-in navigation'], [/better sound/i, 'Premium sound'], [/leather-like seats/i, 'Leather-like seats'],
  [/roof rails/i, 'Roof rails'], [/usb ports/i, 'USB ports in the back'], [/tow hitch/i, 'Tow hitch receiver'], [/trailer brake control/i, 'Trailer brake controller'],
  [/sunroof|moonroof/i, /roof$/i, ['Power moonroof', 'Sunroof']], [/household outlets?/i, /^household outlet/i, ['Household power outlet in the cabin', 'Household outlets']], [/inch wheels|(?:alloy|aluminum) wheels/i, /inch wheels/i, ['rims', s => s]],
  [/driver display/i, /driver display/i, ['Digital driver display', s => s]], [/inch screen/i, /inch screen/i, ['screen', s => s]], [/horsepower|hybrid engine/i, /\bhp\b|\bmpg\b/], [/towing/i, /^tows/i],
  [/more speakers/i, /sound/i, ['Premium sound', 'More speakers']], [/climate control/i, /climate/i, ['Two-zone climate control', 'Automatic climate control']], [/power mirrors/i, /power mirrors/i, ['Power-folding mirrors', 'Power mirrors']], [/easy-clean seats/i, /easy-clean/i, ['Leather seats', 'Easy-clean seats']],
];
const cap = s => s[0].toUpperCase() + s.slice(1), bare = s => s.replace(/^(?:an?|the|and) /i, ''), sentences = s => s.split(/(?<=[.!?”]) (?=[A-Z“])/);
const things = s => s.replace(/heated front seats and steering wheel/i, 'heated front seats, a heated steering wheel').replace(/heated and cooled front seats/i, 'heated front seats, cooled front seats').split(/, (?:and )?| and /).map(x => bare(x.trim())).filter(Boolean);

export function pickWords({ S, V, Signs, U }, d, t, p) {
  // The version that the words measure the price from, so that the pictures show what the same money buys: the one with that price, or else the one with that name. Two can cost the same, so its name and its engine count too.
  const all = V.sale(d), [, sum, than = ''] = /\$([\d,]+) more than (?:the )?([^,.]+)/.exec(p.why) || [], more = +(sum || '').replace(/,/g, ''), fits = o => (new RegExp(`\\b${V.line(o).replace(/ Hybrid$/, '')}\\b`).test(than) ? 4 : 0) + (/hybrid/i.test(than) === /hybrid/i.test(o.powertrain) ? 2 : 0) + (o.drive === t.drive) + (V.shape(o) === V.shape(t)), best = l => [...l].sort((a, b) => fits(b) - fits(a))[0];
  const from = more ? best(all.filter(o => o !== t && Math.abs(t.price - more - o.price) <= 5)) || best(all.filter(o => o !== t && fits(o) > 5)) : all[0], base = from === t || !more && V.bare(from) === V.bare(t); /* the cheapest version, perhaps with another cab */ if (!from) throw Error(`${d.id}: which version is its pick measured from? ${p.why}`);
  const every = o => { const f = d.features.find(f => f.name === o.feat); return all.every(x => (f.trims[x.id] ?? f.trims.all) === 'standard'); }, pics = S.step(d, t, base ? null : from, U).add.filter(o => !base || every(o)).sort((a, b) => a.rank - b.rank), first = [];
  const find = s => { const row = SAID.find(r => r[0].test(s)); if (!row) return null; const [, is, own] = row, name = typeof is === 'string' ? Signs.of(is)[1] : is, on = pics.find(o => typeof name === 'string' ? o.text === name : name.test(o.text)); if (on) return on; const [mark, text] = own || [is, Signs.of(is)[1]]; return own || typeof is === 'string' ? { icon: Signs.of(mark)[0] || mark, text: typeof text === 'function' ? cap(text(s)) : text } : null; };
  const words = sentences(p.why).flatMap((s, i) => {
    const [, sure, list] = /^(That adds|That gets you|It also adds|For that you get|You get) (.+)\.$/.exec(s) || [], [, head, after] = !list && !base && /^([^:]+): (.+)\.$/.exec(s) || []; if (!list && !after) return [s];
    const [, now, can] = /^(.+?),? and (?:lets you|you can) add (.+)$/.exec(list || after) || [, list || after], l = things(now), found = l.map(find);
    // "You get" can also speak of what both versions have. Then the sentence stays, unless the pictures show all of it.
    if (sure === 'You get' && !found.every(o => pics.includes(o))) return [s]; if (/:/.test(s) && found.some(o => !o)) return [s];
    found.forEach(o => o && !first.includes(o) && first.push(o)); const left = l.filter((_, i) => !found[i]); return [head && `${head}.`, left.length && `That gets you ${S.and(left)}.`, can && `You can add ${can}.`].filter(Boolean);
  });
  // Gas mileage and range stand among the pictures too
  let cut = false; const said = words.map((s, i) => { const [part, n] = /,? and (?:gets|goes) (\d+) (?:mpg|miles) instead of \d+/.exec(s) || []; if (part && pics.some(o => new RegExp(`\\b${n} mi?`).test(o.text))) { cut = true; return s.replace(part, ''); } return cut ? s.replace(/^That saves/, 'It saves') : s; });
  const add = [...first, ...pics.filter(o => !first.includes(o))], same = !base && from.powertrain === t.powertrain && !add.some(o => /\bhp\b|\bmpg\b|^Range/.test(o.text));
  if (same) said[0] = said[0].replace(/^(It costs (?:just )?\$[\d,]+ more than [^,.]+?)( with the same cab)?\.$/, (_, a, cab) => `${a}, with the same ${cab ? 'cab and engine' : 'engine'}.`);
  return { from, base, add, say: said.join(' ') };
}
