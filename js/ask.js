// Reads a plain question about cars with fixed rules. No AI: it knows a set of words, and says so when it has no answer.
// The front page hands over its short list of cars. Answers about one car come from cars/answers-<maker>.json, written by tools/answers.mjs.
globalThis.Ask = (cars, brands, pay) => {
  const lb = n => n.toLocaleString('en-US') + ' lb', usd = n => '$' + Math.round(n).toLocaleString('en-US'), full = c => `${c.b} ${c.n}`, short = c => /^\d/.test(c.n) ? full(c) : c.n, and = l => l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
  const NUM = { five: 5, six: 6, seven: 7, eight: 8 }, ALSO = { 'chevrolet-silverado-1500': ['silverado'], 'gmc-sierra-1500': ['sierra', 'gmc 1500'], 'ram-1500': ['ram 1500', 'ram'], 'hyundai-ioniq-5': ['ioniq'], 'jeep-grand-cherokee': ['cherokee'] };
  // Models people ask for that are not here yet.
  const spelled = n => new RegExp('(^|\\s)' + n.toLowerCase().replace(/[^a-z0-9]/g, '').split('').join('[\\s-]*') + 's?(?=$|\\s)'), GONE = [...brands.flatMap(b => b.soon || []), ...'4Runner,Highlander,Sienna,Prius,Sequoia,Venza,GR86,bZ4X,Pilot,Odyssey,Passport,Ridgeline,Prologue,Escape,Bronco,Expedition,Mustang,Ranger,Tahoe,Suburban,Trailblazer,Blazer,Colorado,Malibu,Corvette,Camaro,Santa Fe,Palisade,Kona,Venue,Santa Cruz,Sonata,Pathfinder,Altima,Murano,Kicks,Frontier,Armada,Sorento,Seltos,Carnival,K5,Niro,EV6,EV9,Acadia,Terrain,Yukon,Canyon,Ascent,Impreza,WRX,Solterra,BRZ,Compass,Gladiator,Wagoneer,Cybertruck,Model S,Model X,CX-30,CX-50,CX-90,Mazda3,Miata,Jetta,Golf,ID.4'.split(',')].map(n => [n, spelled(n)]).sort((a, b) => b[1].source.length - a[1].source.length);
  const NAMES = cars.flatMap(c => [c.n, ...(ALSO[c.id] || [])].filter(n => n !== '1500').map(n => [c, spelled(n)])).sort((a, b) => b[1].source.length - a[1].source.length);

  // What a list of cars can be sorted by: how the list is called, the value, how the value reads.
  const NEED = {
    c: ['most trunk space', c => c.t === 'Truck' ? null : c.c, c => c.c + ' cu ft of trunk space'], l: ['most rear legroom', c => c.l, c => c.l + ' in of rear legroom'], gas: ['least gas', c => c.f === 'Electric' ? 999 : c.mpg, c => c.f === 'Electric' ? 'no gas at all' : c.mpg + ' mpg'],
    tow: ['most towing', c => c.tow, c => 'tows ' + c.tow.toLocaleString('en-US') + ' lb'], len: ['shortest', c => -c.len, c => Math.round(c.len) + ' in long'], hp: ['most power', c => c.hp, c => c.hp + ' hp'], cl: ['highest off the ground', c => c.cl, c => c.cl + ' in off the ground'],
    own: ['lowest cost to own', c => c.o && -c.o, c => 'about ' + usd(c.o) + ' over five years'], ins: ['cheapest to insure', c => c.ins && -c.ins, c => 'about ' + usd(c.ins) + ' a year to insure'], kv: ['best resale value', c => c.k, c => `worth ${c.k}% of its price after five years`], mi: ['longest range', c => c.mi, c => c.mi + ' miles of range'], safe: ['best US crash rating', c => c.st, c => c.st + ' of 5 stars overall'], p: ['cheapest', c => -c.p, c => usd(c.p)],
  };
  const WISH = [['own', /\b(?:costs?|cheap\w*|expensive)(?: \w+)? to (?:own|run|maintain|keep)\b|\b(?:ownership|running costs?|upkeep|maintenance)\b/], ['ins', /\b(?:(?:cheap\w*|lowest)(?: \w+)? )?(?:to )?insur\w*/], ['kv', /\b(?:resale(?: value)?|depreciat\w*|(?:hold|keep)s? (?:its|their)? ?value(?: best)?)\b/], ['safe', /\b(?:safe|safest|safer|safety|crash\w*)\b/], ['mi', /\b(?:longest |most |best )?range\b/], ['c', /\b(?:trunks?|cargo|luggage|strollers?|storage|dogs?|carry)\b/], ['l', /\b(?:leg\s?room|back seats?|rear seats?|tall|adults)\b/], ['gas', /\b(?:gas mileage|mileage|mpg|fuel economy|fuel|gas|efficient)\b/], ['tow', /\b(?:tow|tows|towing|trailers?|boats?|campers?|haul|hauling)\b/], ['len', /\b(?:park|parking|city|small|smallest|compact|short)\b/], ['hp', /\b(?:power|powerful|fast|fastest|quick|quickest|horsepower)\b/], ['cl', /\b(?:off[\s-]?road(?:ing)?|rough|dirt|trails?|clearance)\b/], ['p', /\b(?:cheap|cheapest|affordable|lowest price|low price|inexpensive)\b/]];
  const STOP = new Set('a an the with and for i im id want wants need needs looking look my me we our us best good great better big biggest large largest new next car cars vehicle vehicles that which what whats is are can to in of on or vs versus against under below less than up max maximum around about over dollars month most more much lots lot very really should buy get find show have has be it s do does you your any some one at room space easy roads road low high price priced cost compare comparison between something how who value first fit fits pay down afford will would could come comes got gets take takes go goes use make makes there when then many long far kind type also just me every all still ever good trim trims version versions difference differences level levels uses using least'.split(' '));
  // Kinds of buyers with a ranking of their own, see js/best.js, and the wishes each ranking already covers.
  const BUYERS = [['taxi-and-ride-share', /\b(?:taxis?|(?<!(?:crew|regular|double|quad|extended)[\s-])cabs?|uber|lyft|ride[\s-]?shar\w*|couriers?|deliver(?:y|ies|ing) (?:driver|job|work)s?)\b/, 'p own gas l c safe mi'], ['three-kids', /\b(?:3|4|5|three|four|five) (?:kids|children|(?:car|child|baby|booster)\s?seats?)\b|\b(?:big|large) family\b/, 'p own safe l c'], ['families', /\bfamil(?:y|ies)\b(?! (?:of|for) )|\b(?:kids?|child(?:ren)?|bab(?:y|ies)|toddlers?|car\s?seats?)\b/, 'p own safe l c'], ['first-car', /\bfirst[\s-](?:cars?|time)\b|\b(?:teen\w*|students?|college|new drivers?|learners?)\b/, 'p own safe ins gas'], ['long-commutes', /\bcommut\w*|\blong[\s-](?:drives?|distances?)\b|\bhighway (?:driving|miles)\b|\bdrive (?:a lot|far)\b/, 'p own gas safe mi'], ['snow-and-dirt-roads', /\b(?:snow\w*|winters?|ic[ey]|dirt roads?|gravel)\b/, 'p safe cl'], ['towing', /\b(?:boats?|campers?|trailers?|caravans?)\b/, 'p tow'], ['city-parking', /\b(?:city|downtown|tight (?:spots?|spaces?)|parallel park\w*)\b/, 'p own len safe gas'], ['tall-drivers', /\btall(?: (?:drivers?|person|guy|man|woman))?\b(?! (?:adults|people|passengers|kids))/, 'p own l safe']];
  const AWD = /\b(?:awd|4wd|4x4|(?:all|four|4)[\s-]wheels?(?:[\s-]drive)?|snow\w*|winters?|ic[ey])\b/, FWD = /\b(?:fwd|2wd|front[\s-]wheels?(?:[\s-]drive)?)\b/;

  // What a version of one car can have. The names are those of js/versions.js.
  const HAS = [
    ['rear', /\bheated (?:back|rear|second row) ?seats?\b|\bheated seats? in (?:the )?(?:back|rear)\b/], ['warm', /\b(?:heated|warm|heating)(?: front)? seats?\b|\bseat heat\w*\b/], ['cool', /\b(?:cooled|cooling|ventilated|air[\s-]conditioned)(?: front)? seats?\b/],
    ['gate', /\b(?:power|powered|electric|automatic|hands[\s-]?free) (?:tail|lift|rear )?-?(?:gate|trunk|hatch|door)\b|\b(?:tail|lift)gate\b/], ['glass', /\b(?:moon|sun|glass|panoramic)[\s-]?(?:glass )?roofs?\b|\bpano\b/], ['camera', /\b(?:360|surround|birds?[\s-]eye)(?:[\s-]degree)?(?: view)?(?: cameras?)?\b/],
    ['screen', /\b(?:big|bigger|biggest|large|larger|12\.9)(?:[\s-]inch)? (?:touch)?screens?\b/], ['charge', /\bwireless(?: phone)? charg\w*\b/], ['dirt', /\ball[\s-]terrain(?: tires?)?\b|\bdirt[\s-]road tires\b/], ['plug', /\b(?:plug[\s-]?ins?|plugs? in|phev|prime|charge (?:it )?at home)\b/], ['awd', AWD], ['tow', /\b(?:tow|tows|towing|trailers?|boats?|campers?|pull)\b/],
  ];
  // Bodies, cabs and engines that split one car's trims: the words, which trims they mean, how to count them.
  const CUTS = [
    [/\b(?:regular|double|crew|quad)[\s-]?cabs?\b|\bcrew[\s-]?max\b/, (t, w, n) => n.includes(w), 'have that cab'], [/\bhatch(?:back)?s?\b/, (t, w, n) => n.includes('hatch'), 'are hatchbacks'], [/\bsedans?\b/, (t, w, n) => n.includes(w), 'are sedans'],
    [/\b(?:two|four|2|4)[\s-]doors?\b/, (t, w, n) => n.includes(w), 'have that many doors'], [/(?<!plug[\s-]?in )\bhybrids?\b/, t => t.f === 'hybrid', 'are hybrids'], [/\bdiesels?\b/, t => t.f === 'diesel', 'are diesels'],
  ];
  // Other equipment people ask about, and the name it has in our list.
  const PARTS = [[/\b(?:apple )?car\s?play\b|\bandroid auto\b/, /CarPlay/], [/\bblind[\s-]?spots?\b/, /^Blind spot/], [/\b(?:adaptive |smart |radar )?cruise(?: control)?\b/, /cruise/], [/\blane\b/, /^Lane centering/], [/\b(?:back\s?up|rear(?:view)?|reverse|reversing) cameras?\b/, /^Backup camera/], [/\bdash\s?cams?\b/, /dash cam/], [/\bheated (?:steering )?wheel\b/, /^Heated steering/], [/\b(?:memory|power|electric) (?:driver )?seats?\b|\bseat memory\b/, /^Power driver seat/], [/\bhead[\s-]?up display\b|\bhud\b/, /^Head-up/], [/\b(?:stereo|speakers?|sound(?: system)?|jbl|audio)\b/, /sound/], [/\b(?:roof ?r(?:ack|ail)s?)\b/, /^Roof rails/], [/\bhitch\b/, /hitch/], [/\bled\b|\bheadlights?\b/, /^LED headlights/], [/\bfog ?lights?\b/, /^Fog/], [/\bself[\s-]?park\w*|\bparks? itself\b/, /^Self-parking/], [/\bparking sensors?\b/, /^Parking sensors/], [/\bphone (?:as (?:a )?)?key\b|\bdigital key\b/, /^Phone as key/], [/\boutlets?\b/, /outlet/], [/\b(?:emergency|automatic) brak\w*\b/, /emergency braking/], [/\bdual[\s-]zone\b|\btwo[\s-]zone\b|\bclimate control\b/, /climate/], [/\btwo[\s-]tone\b/, /^Two-tone/], [/\b(?:digital|camera) (?:rear ?view )?mirror\b/, /mirror/]];

  // Questions about one car: the answer's name, the words, how a button calls it, how the question reads.
  const TOPICS = [
    ['own', /\b(?:costs?|price|expensive|cheap\w*)(?: \w+)? to (?:own|run|maintain|keep)\b|\b(?:total|real|true|running) costs?\b|\b(?:ownership|owning|own|upkeep|maintenance|maintain|servic\w+|repairs?)\b/, 'Cost to own', n => `What does the ${n} cost to own?`],
    ['delivery', /\b(?:delivery|destination|shipping|freight|fees?|tax|taxes|out[\s-]the[\s-]door|otd)\b/], ['when', /\b(?:release\w*|come out|comes out|coming out|available|availability|on sale)\b/], ['octane', /\b(?:premium|regular|octane|91|93)\b/], ['payload', /\bpayload\b/], ['leather', /\b(?:leather\w*|softex|vinyl|cloth|fabric|upholstery|suede)(?: seats?)?\b/],
    ['insure', /\binsur\w*/], ['charge', /\b(?:charg\w+|recharg\w*|charge)\b(?! range)/], ['month', /\b(?:month|months|monthly|payments?|financ\w*|loans?|afford)\b/], ['canada', /\b(?:canad\w+|cad)\b/],
    ['value', /\b(?:resale|resell|depreciat\w*|(?:hold|keep|lose)s? (?:its |their )?value|trade[\s-]?in|worth (?:in|after))\b/, 'Resale value', n => `Does the ${n} hold its value?`],
    ['owners', /\b(?:owners?(?:\W+\w+){0,2}?\W+)?(?:complain\w*|problems?|issues?|faults?|defects?|gripes?|troubles?|lemons?|hate|dislike)\b|\b(?:go|goes|gone|going) wrong\b|\bbreak(?:s|ing)?(?: down)?\b/, 'Complaints', n => `What do owners of the ${n} complain about?`],
    ['recall', /\brecall\w*/], ['safe', /\b(?:safe|safer|safest|safety|crash\w*|stars?|iihs|nhtsa)\b/, 'Is it safe?', n => `Is the ${n} safe?`], ['reliable', /\b(?:reliab\w*|dependab\w*|last|lasts|lifespan)\b/], ['warranty', /\b(?:warrant\w*|guarantee\w*)\b/],
    ['review', /\b(?:reviews?|owners?|ratings?|opinions?|ride|handl\w+|to drive|quiet|noisy|comfortable|comfy)\b/], ['awd', AWD], ['rows', /\b(?:third|3rd|three|3)[\s-]rows?\b/], ['garage', /\b(?:garage|driveway)\b/, 'Does it fit my garage?', n => `Does the ${n} fit in a garage?`],
    ['tow', /\b(?:tow|tows|towing|trailers?|boats?|campers?|pull)\b/, 'Towing', n => `How much can the ${n} tow?`], ['clear', /\b(?:clearance|off[\s-]?road\w*|dirt|trails?|mud|rough)\b/],
    ['front', /\b(?:driver\w*|front (?:leg\s?room|seats?)|head\s?room|tall (?:person|driver|guy|man|woman))\b/],
    ['legs', /\b(?:leg\s?room|back\s?seats?|rear\s?seats?|second row|adults|tall people|roomy|car\s?seats?)\b/, 'Back seat', n => `How roomy is the back of the ${n}?`],
    ['trunk', /\b(?:trunks?|cargo|luggage|suitcases?|strollers?|storage|space|bed|dogs?|groceries|haul\w*|carry)\b/, 'Trunk', n => `How big is the ${n}’s trunk?`], ['seats', /\b(?:seats?|seating|seaters?|passengers?|people|kids?|children|family|fit)\b/], ['size', /\b(?:sizes?|dimensions?|length|width|height|long|wide|tall|big|large|small|park\w*)\b/],
    ['fast', /\b(?:fast|quick|accelerat\w*|0[\s-]*(?:to[\s-]*|-)?60|zero to sixty|(?:top )?speed)\b/], ['power', /\b(?:power|powerful|horse\s?power|hp|torque|strong)\b/], ['engine', /\b(?:engines?|motors?|cylinders?|v6|v8|turbo|transmission|cvt|gearbox)\b/], ['range', /\b(?:range|how far|tank)\b/],
    ['mpg', /\b(?:mpg|mileage|gas|fuel|efficien\w*|economy|economical|consumption|miles?)\b/, 'Gas mileage', n => `What gas mileage does the ${n} get?`], ['fuel', /\b(?:hybrids?|electric|evs?|plug[\s-]?ins?|phev|diesel|battery)\b/], ['weight', /\b(?:weigh\w*|heavy)\b/], ['colors', /\b(?:colou?rs?|paints?|white|black|red|blue|gr[ae]y|silver|green)\b/],
    ['versions', /\b(?:trims?|versions?|models?|levels?|configurations?|packages?|options|differences?)\b/], ['rival', /\b(?:rivals?|compet\w*|alternatives?|similar|instead|other than|besides|comparable|like the)\b/, 'Closest rival', n => `What else is like the ${n}?`],
    ['price', /\b(?:prices?|priced|pricing|msrp|costs?|expensive|cheap\w*|starts?|starting)\b/, 'Price', n => `How much is the ${n}?`], ['good', /\b(?:good|worth|best|better|recommend\w*|should|pros|cons|why|bad|great|nice)\b/],
  ], NEXT = ['safe', 'owners', 'own', 'trunk', 'tow', 'legs', 'garage', 'value', 'rival', 'mpg', 'price'], NOT = [[/\b(?:used|second[\s-]?hand|pre-?owned|certified)\b/, 'We only cover new cars for now.'], [/\bleas\w+\b/, 'We only work out loans for now, not leases.'], [/\b(?:dealers?|near me|for sale|order|in stock|test drive|discounts?|deals?|rebates?|incentives?)\b/, 'We don’t sell cars or know dealers’ offers.']];
  // Words that say nothing beyond "show me this car".
  const JUST = /\b(?:a|an|the|new|show|me|tell|about|see|look|at|i|want|to|please|hi|hello|hey|car|suv|truck|sedan|pickup|info|information|details|specs|20\d\d)\b/g;

  function read(q) {
    let s = ' ' + q.toLowerCase().replace(/[?!;:"“”()]|[.,](?!\d)/g, ' ').replace(/(\d),(\d{3})/g, '$1$2').replace(/['’](?=s\b)/g, '').replace(/['’]/g, '') + ' '; const r = { cars: [], needs: [], brands: [] }, take = (re, f) => { let m; while ((m = s.match(re))) { s = s.replace(re, ' '); f(m); } }, where = c => q.toLowerCase().replace(/\W/g, '').indexOf(c.n.toLowerCase().replace(/\W/g, '').slice(0, 4));
    const said = NAMES.filter(([, re]) => new RegExp(re.source.replace(/\(\?=\$\|\\s\)$/, '') + '\\s+hybrids?\\b').test(s)).map(x => x[0]);
    for (const [c, re] of NAMES) take(re, () => r.cars.includes(c) || r.cars.push(c)); r.cars.sort((a, b) => where(a) - where(b)); if (r.cars.length > 1 && /\bhybrids?\b/.test(s)) r.mix = said.length ? said : r.cars;
    for (const [n, re] of GONE) if (!r.gone && re.test(s)) { r.gone = n; s = s.replace(re, ' '); }
    for (const b of brands.map(b => b.name)) take(new RegExp('\\s' + b.toLowerCase().replace('-', '[\\s-]?') + 's?(?=\\s)'), () => r.brands.push(b)); take(/\schevy(?=\s)/, () => r.brands.push('Chevrolet')); take(/\s(?:mercedes|benz)(?=\s)/, () => r.brands.push('Mercedes-Benz')); take(/\s(?:vw)(?=\s)/, () => r.brands.push('Volkswagen'));
    take(/\$?\s?(\d{3,4})\s*(?:dollars\s*)?(?:a|per|\/|each)\s*mo(?:nth)?\b/, m => { r.mo = +m[1]; });
    if (!r.cars.length) for (const [id, re, has] of BUYERS) if (!r.who && re.test(s)) { r.who = id; r.has = has.split(' '); s = s.replace(new RegExp(re, 'g'), ' '); }
    const seats = () => { take(/\b(\d|five|six|seven|eight)\s*-?\s*(?:seats?|seaters?|people|passengers?|kids)\b|\b(?:family|seats?)\s*(?:of|for)?\s*(\d|five|six|seven|eight)\b/, m => { const n = m[1] || m[2]; r.seats = (NUM[n] || +n) + (/kids/.test(m[0]) ? 1 : 0); }); take(/\b(?:third|3rd|three|3)[\s-]rows?\b|\b(?:big|large) family\b/, () => { r.seats = 7; }); };
    if (r.cars.length !== 1) seats();
    take(/(?:\$\s?(\d{2,3})(?:\s?k|000)?\b|\b(\d{2,3})\s?(?:k|000|thousand|grand)\b|\b(?:under|below|than|max)\s(\d{2})(?=\s))(?!\s*(?:lbs?|pounds?|miles?|mi)\b)/, m => { r.max = +(m[1] || m[2] || m[3]) * 1000; });
    if (r.cars.length === 1) { r.rest = s; r.only = !/[a-z0-9]/.test(s.replace(JUST, ' ')) && !r.max && !r.mo && !r.gone; return r; }
    take(/\b(?:suvs?|crossovers?)\b/, () => { r.type = 'SUV'; }); take(/\b(?:pick-?ups?|trucks?)\b/, () => { r.type = 'Truck'; }); take(/\b(?:sedans?|saloons?)\b/, () => { r.type = 'Sedan'; });
    take(/\b(?:electric|evs?)\b/, () => { r.fuel = 'Electric'; }); take(/\bhybrids?\b/, () => { r.fuel = 'Hybrid'; }); take(AWD, () => { r.awd = true; });
    const need = k => r.needs.includes(k) || r.needs.push(k); for (const [k, re] of WISH.slice(0, 2)) take(re, () => need(k));
    WISH.map(([k, re]) => [k, re, s.search(re)]).filter(x => x[2] >= 0).sort((a, b) => a[2] - b[2]).forEach(([k, re]) => take(re, () => need(k)));
    if (r.who) { r.needs = r.needs.filter(k => !r.has.includes(k)); delete r.has; } if (r.needs.includes('mi')) r.fuel ??= 'Electric';
    r.part = HAS.slice(0, 9).some(([, re]) => re.test(s)) || PARTS.some(([re]) => re.test(s)); r.left = s.split(/[^a-z0-9]+/).filter(w => w && !STOP.has(w)); return r;
  }

  // The answer about one car: h is the answer, p a line around it, to is where to read more, next is what to ask after it.
  function about(c, r, a) {
    const n = short(c), V = a.range; let s = r.rest; const take = re => re.test(s) && ((s = s.replace(re, ' ')), true), month = p => 'about ' + usd(pay({ ...c, p })) + ' a month', budget = r.mo ? usd(r.mo) + ' a month' : r.max && usd(r.max), fits = p => (!r.max || p <= r.max) && (!r.mo || pay({ ...c, p }) <= r.mo);
    const say = (h, p, to, picks, keys = []) => ({ h, p: p || '', to, picks, next: NEXT.filter(k => !keys.includes(k) && a.say[k] && !/^We (?:haven|can|don)/.test(a.say[k][0])).slice(0, 4).map(k => { const t = TOPICS.find(t => t[0] === k); return [t[2], t[3](n)]; }) });
    const no = NOT.find(([re]) => take(re)); if (no) return say(no[1], `Here is what we can tell you about the ${n}.`);
    // "Is the hybrid worth it?", "gas or hybrid": the two held against each other, for a model that has both.
    if (a.say.mix && /\bhybrids?\b/.test(s) && /\bworth\b|\bpays?\b.*\b(?:off|back|itself)\b|\bbetter\b|\bsav(?:e|es|ing)\b|\bgas(?:oline)?(?: \w+)? (?:or|vs|versus)\b|\b(?:or|vs|versus|than|over)(?: the)?(?: \w+)? gas\b/.test(s)) return say(...a.say.mix);
    // "Crew cab", "hatchback" or "hybrid" narrows the car's list of trims before anything else is read.
    let all = V?.list || [], cut = null; const flat = x => x.toLowerCase().replace('two', '2').replace('four', '4').replace(/[\s-]|s$/g, '');
    for (const [re, test, tell] of CUTS) { const w = re.exec(s)?.[0], l = w ? all.filter(t => test(t, flat(w), flat(t.n))) : []; if (l.length && l.length < all.length && !(tell === 'are hybrids' && c.f === 'Hybrid')) { take(re); all = l; cut = [w.trim().replace(/s$/, ''), tell]; } }
    let wants = HAS.filter(([, re]) => take(re)).map(x => x[0]); const front = take(FWD), part0 = s, is = { awd: t => /(?:AWD|4WD)$/.test(t.n), plug: t => t.f === 'plug-in hybrid' };
    // The trims it names. The longest match wins, then the trim with the fewest words left over.
    const meets = l => ['awd', 'plug'].filter(k => wants.includes(k) && all.some(t => t.line === l && is[k](t))).length;
    const lines = [...new Set(all.map(t => t.line))].map(l => { const w = l.toLowerCase().split(' ').map(x => x.replace(/[^a-z0-9]/g, '.?')); for (let k = w.length; k; k--) { const re = new RegExp(`(?:^|\\s)${w.slice(0, k).join('[\\s-]?')}(?=$|[\\s,?.!])`), m = re.exec(part0); if (m) return { l, re, size: m[0].length, more: w.length - k }; } }).filter(Boolean).sort((a, b) => b.size - a.size || meets(b.l) - meets(a.l) || a.more - b.more).filter(x => take(x.re)).map(x => x.l), line = lines[0], part = PARTS.find(([re]) => take(re));
    const topic = keys => { const l = keys.map(k => a.say[k]).filter(Boolean); return l.length && say(l[0][0], l.length > 1 ? l.slice(1).map(x => x[3] || x[0]).join(' ') : l[0][1], l[0][2], l[0][2] === 'versions' && { tow: ['tow'], awd: ['awd'], charge: ['plug'] }[keys[0]], keys); };

    if (r.gone) return say(`We don’t have the ${r.gone} yet.`, `Here is what we can tell you about the ${n}.`);
    if (V) {
      const parts = V.parts.map(([name, h]) => [name, all.map(t => h[V.list.indexOf(t)]).join('')]), keys = Object.keys(V.wants), of = l => ['awd', 'plug'].filter(k => wants.includes(k)).reduce((a, k) => { const b = a.filter(is[k]); return b.length ? b : a; }, all.filter(t => t.line === l && (!front || !is.awd(t))));
      const mine = line ? of(line) : [], both = lines.map(of); if (mine.length) wants = wants.filter(k => !(is[k] && mine.every(is[k])));
      if (lines.length > 1) {
        // Two versions: the price between them, what the dearer one adds and what it takes away. The same way of driving where both have it.
        const [x, y] = both, like = t => [is.awd(t), is.plug(t)].join(), pair = x.flatMap(a => y.map(b => [a, b])).sort((p, q) => (like(p[0]) !== like(p[1])) - (like(q[0]) !== like(q[1])) || p[0].p + p[1].p - q[0].p - q[1].p)[0];
        if (pair) { const [a, b] = pair.sort((p, q) => p.p - q.p), i = all.indexOf(a), k = all.indexOf(b), low = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s, more = parts.filter(([, h]) => h[k] === 's' && /[no]/.test(h[i])).map(f => low(f[0])), less = parts.filter(([, h]) => h[i] === 's' && /[no]/.test(h[k])).map(f => low(f[0])), few = (l, m) => and(l.length > m + 1 ? [...l.slice(0, m), `${l.length - m} more`] : l);
          return say(`The ${b.n} costs ${usd(b.p - a.p)} more than the ${a.n}.`, `${more.length ? `It adds ${few(more, 4)}.` : 'We can’t confirm that it adds anything.'}${less.length ? ` It leaves out ${few(less, 2)}.` : ''}`, 'trims', [a.id, b.id]); }
      }
      const know = wants.filter(k => keys.includes(k)), got = (t, k) => t.has[keys.indexOf(k)], miss = t => know.reduce((m, k) => m + ({ s: 0, o: .25, n: 1 }[got(t, k)] ?? .5), 0), words = l => and(l.map(k => V.wants[k])), its = t => `the ${t.n}, at ${usd(t.p)}`;
      const hit = all.find(t => !miss(t)), where = (t, k = know) => [...k, t.id], plain = know.length === 1 && ['awd', 'tow'].includes(know[0]) && !budget && !line && !cut;
      if (line) {
        const own = mine.length ? mine : all.filter(t => t.line === line), best = [...own].sort((x, y) => miss(x) - miss(y) || x.p - y.p)[0], rest = own.filter(t => t !== best);
        if (!know.length) return say(`The ${best.n} is ${usd(best.p)}.`, `That’s ${month(best.p)}. ${V.adds[line]}${/\.$/.test(V.adds[line]) ? '' : '.'}${rest.length ? ` The ${and(rest.map(t => `${t.n} is ${usd(t.p)}`))}.` : ''}`, 'versions', [best.id], ['price']);
        if (know.join() === 'tow') { const top = own.filter(t => t.w).sort((x, y) => y.w - x.w)[0], less = own.find(t => t.w && t.w < top.w); return top ? say(`The ${top.n} tows up to ${lb(top.w)}.`, `It’s ${usd(top.p)}, ${month(top.p)}.${less ? ` The ${less.n} tows ${lb(less.w)}.` : ''}`, 'versions', where(top)) : say(`We haven’t found a towing limit for the ${best.n}.`, `Other trims tow up to ${V.wants.tow.replace(' of towing', '')}.`, 'versions', [best.id]); }
        const k = know.find(k => got(best, k) !== 's'), than = hit ? ` The cheapest ${cut ? cut[0] + ' ' : ''}${n} with ${words(know)} is ${its(hit)}.` : '';
        return !k ? say(`Yes, the ${best.n} has ${words(know)}.`, `It’s ${usd(best.p)}, ${month(best.p)}.`, 'versions', where(best)) : say({ o: `Only for extra money on the ${best.n}.`, n: `No, the ${best.n} doesn’t have ${words([k])}.` }[got(best, k)] || `Nobody has confirmed ${words([k])} on the ${best.n} yet.`, than.trim(), 'versions', where(hit || best));
      }
      if (know.length && !plain) {
        if (hit && !fits(hit.p)) return say(`Not for ${budget}.`, `The cheapest ${cut ? cut[0] + ' ' : ''}${n} with ${words(know)} is ${its(hit)}, ${month(hit.p)}.`, 'versions', where(hit));
        const extra = hit && all.find(t => t.p < hit.p && know.every(k => /[so]/.test(got(t, k)))), sure = hit && !all.some(t => t.p < hit.p && know.some(k => got(t, k) === '?') && !know.some(k => got(t, k) === 'n')), pays = extra ? ` The ${extra.n} starts at ${usd(extra.p)}, but charges extra for ${words(know.filter(k => got(extra, k) === 'o'))}.` : '';
        if (hit) return say(know.length > 1 ? `The ${hit.n}, at ${usd(hit.p)}.` : `From the ${hit.n}, at ${usd(hit.p)}.`, `The cheapest ${cut ? cut[0] + ' ' : ''}${n} ${sure ? '' : 'we can confirm '}with ${words(know)}, ${month(hit.p)}.${pays}`, 'versions', where(hit), know);
        const near = [...all].sort((x, y) => miss(x) - miss(y) || x.p - y.p)[0], lack = s => know.filter(k => got(near, k) === s), ask = lack('?');
        return say(lack('n').length || lack('o').length ? `No ${cut ? cut[0] + ' ' : ''}${n} has all of that.` : 'None that we can confirm.', `The ${near.n}, at ${usd(near.p)}, comes closest.${lack('n').length ? ` It doesn’t have ${words(lack('n'))}.` : ''}${lack('o').length ? ` It charges extra for ${words(lack('o'))}.` : ''}${ask.length ? ` Nobody has confirmed ${words(ask)} yet.` : ''}`, 'versions', where(near));
      }
      if (budget) { const l = all.filter(t => fits(t.p)); return l.length === 1 ? say(`Yes, the ${l[0].n} fits.`, `It’s ${usd(l[0].p)}, ${month(l[0].p)}. The other ${all.length - 1} trims cost more.`, 'versions', [l[0].id], ['price', 'month']) : l.length ? say(`Yes, ${l.length === all.length ? 'all' : l.length + ' of the'} ${all.length} trims fit.`, `${l.length < 8 ? `${and(l.map(t => t.n))}. ` : ''}The cheapest is ${its(all[0])}, ${month(all[0].p)}.`, 'versions', [all[0].id], ['price', 'month']) : say(`No, it starts at ${usd(all[0].p)}.`, `That’s ${month(all[0].p)}, for the ${all[0].n}.`, 'versions', [all[0].id], ['price', 'month']); }
      const SEE = { warm: /^Heated front seats/, rear: /^Heated rear seats/, cool: /^Cooled front seats/, gate: /tailgate$/, glass: /moonroof|glass roof/i, camera: /^360-degree/, charge: /^Wireless phone charging/, dirt: /^All-terrain/ };
      const f = [part?.[1], ...wants.map(k => SEE[k]), cut && /\bleather\b/.test(s) && /^leather/i].filter(Boolean).map(re => parts.find(([name]) => re.test(name))).find(Boolean);
      if (f) {
        const [name, has] = f, thing = /^(\S+[A-Z]|Apple|Google|\d)/.test(name) ? name : name[0].toLowerCase() + name.slice(1), i = has.indexOf('s'), extra = all.filter((t, k) => has[k] === 'o').map(t => t.n), on = and(extra.length > 4 ? [...extra.slice(0, 3), extra.length - 3 + ' more'] : extra);
        if (!/[^s]/.test(has)) return say('Yes, on every trim.', `Included: ${thing}.`, 'versions');
        if (i >= 0) return say(i ? `Yes, from the ${all[i].n} at ${usd(all[i].p)}.` : 'Yes, even on the cheapest one.', `Included: ${thing}.${extra.length ? ` It costs extra on the ${on}.` : ''}`, 'versions', [all[i].id]);
        if (/^[n?]*\?[n?]*$/.test(has)) return say('Nobody has confirmed that yet.', `No source we trust says which ${n} has it.`, 'versions');
        return extra.length ? say('Only for extra money.', `You can add it to the ${on}: ${thing}.`, 'versions', [all[has.indexOf('o')].id]) : say('No trim has it, as far as we know.', '', 'versions');
      }
      if (cut && !wants.length && !part) return say(`The ${cut[0]} starts at ${usd(all[0].p)}.`, `That’s the ${all[0].n}, ${month(all[0].p)}. ${all.length > 1 ? `${all.length} of the ${V.list.length} trims ${cut[1]}.` : `No other trim is like that.`}`, 'versions', [all[0].id], ['price']);
    } else if (budget) return fits(c.p) ? say(`Yes, it starts at ${usd(c.p)}.`, `That’s ${month(c.p)}.`, 'cost', null, ['price', 'month']) : say(`No, it starts at ${usd(c.p)}.`, `That’s ${month(c.p)}.`, 'cost', null, ['price', 'month']);

    const TURN = { awd: 'awd', tow: 'tow', plug: 'fuel', dirt: 'clear' }, asked = TOPICS.filter(([, re]) => take(re)).map(([k, re]) => [k, r.rest.search(re)]).sort((x, y) => x[1] - y[1]).map(x => x[0]);
    let keys = [...new Set([...wants.map(k => TURN[k]).filter(Boolean), ...(front ? ['awd'] : []), ...asked])];
    const WEAK = ['good', 'versions', 'size', 'seats'], odd = s.split(/[^a-z0-9]+/).filter(w => w && !STOP.has(w)), lost = `${odd.length ? `We don’t know what to do with “${odd.join(' ')}”. ` : ''}Here is what we can tell you about the ${n}.`;
    // "How much is the hybrid?" asks for a price, when the car is one.
    if (/\bhow much\b/.test(r.rest) && (!keys.length || keys.join() === 'fuel')) keys.push('price'); if (keys.length > 1 && keys.includes('fuel') && c.f !== 'Gas') keys = [...keys.filter(k => k !== 'fuel'), 'fuel'];
    if (keys.includes('octane')) keys = keys.filter(k => k !== 'mpg');
    // "Transmission problems" asks what goes wrong, not what the transmission is.
    if (keys.includes('owners') && !keys.some(k => ['recall', 'safe', 'reliable', 'warranty'].includes(k))) keys = ['owners'];
    // "Trunk size" is about the trunk, and "price in Canada" about Canada: the vaguer word gives way.
    for (const k of [...WEAK, 'price']) if (keys.length > 1 && keys.includes(k) && (k !== 'price' || keys.some(o => ['own', 'month', 'insure', 'canada', 'value', 'delivery'].includes(o)))) keys = keys.filter(o => o !== k);
    // "Is it good for a family?": the car's place in that ranking.
    const buyer = keys.every(k => WEAK.includes(k) || k === 'legs') && BUYERS.find(([, re]) => re.test(r.rest)); if (buyer && a.say[`for ${buyer[0]}`]) return topic([`for ${buyer[0]}`]);
    if (keys.length && !(odd.length && keys.every(k => WEAK.includes(k)))) return topic(keys);
    if (part || wants.length) return say('We don’t know that yet.', V ? `Our list for the ${n} doesn’t say. Here is what we can tell you about it.` : `We don’t have the trims of the ${n} yet. Here is what we can tell you about it.`);
    return say('We can’t answer that one yet.', lost);
  }
  return { read, about, NEED, full, usd };
};
