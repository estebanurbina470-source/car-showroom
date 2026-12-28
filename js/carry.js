// What someone carries, read from a plain question: "Will two golf bags fit in the Camry?" Fixed rules, no AI, like js/ask.js.
// The question box on the front page hands the question over, js/load.js judges the load, and fit/data.json holds the trunks and the things.
globalThis.Carry = (() => {
  const NUM = { a: 1, an: 1, the: 1, my: 1, our: 1, your: 1, both: 2, 'a couple of': 2, 'a pair of': 2, 'a set of': 1, 'a few': 3, ...Object.fromEntries(Load.WORDS.map((w, i) => [w, i]).slice(1)) }, WORD = Object.keys(NUM).sort((a, b) => b.length - a.length).join('|'), count = w => !w ? 1 : NUM[w.replace(/\s+/g, ' ')] ?? +w;
  // The id in data/trunks.json and what people call the thing. Each takes its words out of the question, so the longer names come first.
  const THINGS = [
    ['double', '(?:double|twin|side by side) (?:strollers?|buggy|buggies)'], ['compact', '(?:compact|travel|umbrella|small|light(?:weight)?|folding) (?:strollers?|buggy|buggies)'], ['stroller', 'strollers?|prams?|pushchairs?|bugg(?:y|ies)|baby carriages?'],
    ['carry', 'carry[\\s-]?ons?(?: bags?| suitcases?)?|(?:small|cabin) (?:suitcases?|bags?)'], ['big', 'suitcases?|(?:checked|travel) bags?|pieces? of luggage'],
    ['crateL', '(?:big|large|huge|giant) dogs?(?: crates?| cages?| kennels?)?|(?:large|big) (?:crates?|kennels?)|labradors?|golden retrievers?|german shepherds?|great danes?|huskies|husky'], ['crateM', 'dogs?(?: crates?| cages?| kennels?)?|(?:medium )?(?:crates?|kennels?)'],
    ['golf', 'golf (?:bags?|clubs?|gear|sets?)'], ['snowboard-bag', 'snow\\s?boards?(?: bags?)?'], ['ski-bag', '(?:pairs? of )?skis?(?: bags?| gear)?'], ['hockey-bag', '(?:ice )?hockey (?:bags?|gear|equipment)'], ['wheelchair', 'wheel\\s?chairs?'],
    ['bicycle', '(?:mountain |road |electric |kids |e-?)?(?:bikes?|bicycles?)'], ['cooler', 'coolers?|cool ?box(?:es)?|ice chests?'], ['moving-box', '(?:moving |cardboard )box(?:es)?|boxes'], ['tv-65', '(?:65[\\s-]?(?:inch(?:es)?|in)? )?(?:flat[\\s-]?screen )?(?:tvs?|televisions?)'], ['tires', '(?:set of |spare |winter |snow |summer )?(?:tires|tyres)'],
  ].map(([id, w]) => [id, new RegExp(`(?:\\b(\\d+|${WORD})\\s+)?(?:(?:full[\\s-]?sized?|medium(?:[\\s-]sized)?|regular|standard|normal|big|large|huge|giant|small|long|heavy|hard|soft|rolling|checked|packed|full|folded|folding|closed|adult|mens|womens|kids|new|old|extra|other|more)\\s+){0,2}\\b(?:${w})(?=\\s)`)]);
  // Words that make it a question about something else: a rack on the roof, a trailer, a screen's size.
  const NOT = /\b(?:racks?|roof ?box(?:es)?|tool ?box(?:es)?|glove ?box|gear ?box|hitch|tow\w*|trailers?|dirt[\s-]?bikes?|motor[\s-]?(?:bikes?|cycles?)|all[\s-]terrain|(?!65)\d\d[\s-]?(?:inch|in)\s+(?:tvs?|televisions?|tires|wheels))\b/, OTHER = /\b(?:costs?|prices?|insur\w*|heated|mpg|mileage|warrant\w*|recalls?|reliab\w*|colou?rs?|safe\w*)\b/;

  // { bag: [[id, how many]], who, kids, many, rest }, or null when nothing in it is something we can load. `rest` is the question without all that.
  function read(q) {
    let s = ` ${q.toLowerCase().replace(/['’]/g, '').replace(/[?!;:“”()]|[.,](?!\d)/g, ' ').replace(/(\d)\s*["”]/g, '$1 in ')} `; if (NOT.test(s)) return null; const bag = new Map(), many = /\bhow many\b/.test(s), cut = (re, f) => { const m = re.exec(s); if (m) { s = s.replace(re, ' '); f(m); } return m; };
    const size = /\b(\d+(?:\.\d+)?)\s*(?:x|by|×)\s*(\d+(?:\.\d+)?)\s*(?:x|by|×)\s*(\d+(?:\.\d+)?)\s*(in|inch|inches|cm)\b/; cut(size, m => { const d = [m[1], m[2], m[3]].map(v => Math.round(v / (m[4] === 'cm' ? 2.54 : 1) * 10) / 10).sort((a, b) => b - a); if (d.every(v => v >= 1 && v <= 240)) bag.set(`own:${d.join('x')}`, 1); });
    for (const [id, re] of THINGS) while (cut(re, m => bag.set(id, (bag.get(id) || 0) + (id === 'ski-bag' && /pair/.test(m[1]) ? 1 : count(m[1])))));
    if (bag.has('tires') && !/\b(?:fits?|carry|carries|hold|load|room|space|take)\b/.test(s)) bag.delete('tires'); if (!bag.size) return null;
    // Who is coming along. A stroller means a child in a seat of its own.
    let who = 0, kids = 0; const n = `(\\d|${WORD})`; cut(new RegExp(`\\bfamily of ${n}\\b`), m => { who = count(m[1]); }); cut(new RegExp(`\\b${n} (?:people|persons?|adults?|passengers?|of us)\\b`), m => { who = Math.max(who, count(m[1])); });
    cut(new RegExp(`\\b(?:${n} )?(?:car|child|baby|booster|kids) seats?\\b`), m => { kids = count(m[1]); }); cut(new RegExp(`\\b(?:${n} )?(?:newborns?|bab(?:y|ies)|infants?|toddlers?|twins)\\b`), m => { kids = Math.max(kids, /twins/.test(m[0]) ? 2 : count(m[1])); }); cut(new RegExp(`\\b(?:${n} )?(?:kids?|child(?:ren)?|teenagers?)\\b`), m => { who = Math.max(who, 2 + count(m[1])); }); cut(/\b(?:my |our |the |a )?family\b/, () => { who ||= 4; });
    if (['stroller', 'compact', 'double'].some(k => bag.has(k))) kids = Math.max(kids, bag.has('double') ? 2 : 1); kids = Math.min(3, kids); who = Math.min(8, Math.max(who, kids ? 2 + kids : 2));
    return { bag: [...bag], who, kids, many, rest: s, off: OTHER.test(s) };
  }

  // The trunks once they are here: what a car does with a load, in words for the question box.
  function open({ cars, things, G }) {
    const BY = Object.fromEntries(cars.map(c => [c.id, c])), TH = Object.fromEntries(things.map(t => [t.id, t])), W = Load.WORDS, cap = s => s[0].toUpperCase() + s.slice(1);
    const thing = id => TH[id] || { id: 'own', one: `box of ${id.slice(4).replace(/x/g, ' by ')} inches`, many: 'boxes', color: '#c9a377', d: id.slice(4).split('x').map(Number) }, list = l => l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
    const said = bag => list(bag.map(([id, n]) => { const t = thing(id); return n > 1 ? `${W[n]} ${t.many}` : `${/^[aeiou]/i.test(t.one) ? 'an' : 'a'} ${t.one}`; })), code = l => `${l.bag.map(p => p.join('-')).join(',')}/${l.who}/${l.kids}`, judge = (id, l) => Load.judge(BY[id], l.bag.map(([t, n]) => [thing(t), n]), l.who, l.kids, G), riding = l => `with ${W[l.who]} people on board`;
    const total = l => l.bag.reduce((a, [t, n]) => a + n * (thing(t).each || 1), 0);
    function answer(id, l) {
      if (l.many && l.bag.length === 1) { // "How many suitcases fit in the RAV4?" First with every seat up, then with what folds
        const [t] = l.bag[0], of = n => judge(id, { ...l, bag: [[t, n]] }), many = n => `${n > 8 ? 'Nine or more' : cap(W[n])} ${n > 1 ? thing(t).many : thing(t).one}`; let up = 0, n = 0, r = null, first = null; while (n < 9) { const q = of(n + 1); if (!Load.takes(q)) break; r = q; n++; if (q.state !== 'fold') { up = n; first = q; } }
        if (n) return { h: `${many(up || n)}${up ? '' : `, with ${Load.FOLDED[r.fold]}`}.`, p: `That’s ${riding(l)}. ${up ? Load.say(first).more : Load.say(r).more}${up && n > up ? ` With ${Load.FOLDED[r.fold]}, ${n > 8 ? 'nine or more' : W[n]}.` : ''}`, load: code({ ...l, bag: [[t, up || n]] }) };
      }
      const r = judge(id, l), w = Load.say(r), all = total(l) > 1 ? 'it all fits' : 'it fits', h = { fits: `Yes, ${all}.`, tight: 'Yes, but only just.', likely: `It should${total(l) > 1 ? ' all' : ''} fit.`, fold: r.est || r.soft ? w.head : `Yes, with ${Load.FOLDED[r.fold]}.` }[r.state] || w.head;
      return { h, p: `${cap(said(l.bag))}, ${riding(l)}. ${w.more}`, load: code(l) };
    }
    return { answer, said, code, riding, all: l => new Map(cars.map(c => { const r = judge(c.id, l); return [c.id, { ok: Load.takes(r), maybe: r.state === 'unsure', short: Load.say(r).short }]; })), few: l => total(l) <= 14 && l.bag.every(([, n]) => n > 0 && n < 10) };
  }
  return { read, open };
})();
