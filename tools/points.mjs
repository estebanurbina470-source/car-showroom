// "What's good" and "What's not" on a car's page: every sentence gets the icon of what it is about, so the list can be scanned before it is read.
// The words come from the verdicts (data/verdicts.json). The first thing a sentence speaks of decides. The features share their icons with the rest of the site (js/signs.js); these nine stand for what is not a feature.
const p = d => `<path d="${d}"/>`, ART = {
  safe: p('M12 2.9 4.5 5.7v5.5c0 4.7 3 8.1 7.5 9.9 4.5-1.8 7.5-5.2 7.5-9.9V5.7ZM8.5 11.8l2.5 2.5 4.6-4.8'), risk: p('M12 2.9 4.5 5.7v5.5c0 4.7 3 8.1 7.5 9.9 4.5-1.8 7.5-5.2 7.5-9.9V5.7ZM12 7.6v5.2M12 15.9v.3'),
  said: p('M4.2 4.4h15.6A1.6 1.6 0 0 1 21.4 6v9a1.6 1.6 0 0 1-1.6 1.6h-8.2L7 20.6v-4H4.2A1.6 1.6 0 0 1 2.6 15V6a1.6 1.6 0 0 1 1.6-1.6ZM7 8.6h10M7 12.2h6.2'), fix: p('M20.4 7.3a5 5 0 0 1-6.7 6L7 20a2.1 2.1 0 0 1-3-3l6.7-6.7a5 5 0 0 1 6-6.7l-3 3 .5 2.9 2.9.5Z'),
  tag: p('M3.4 11V4.8a1.4 1.4 0 0 1 1.4-1.4H11a2 2 0 0 1 1.4.6l7.8 7.8a2 2 0 0 1 0 2.8l-5.6 5.6a2 2 0 0 1-2.8 0L4 12.4A2 2 0 0 1 3.4 11ZM7.9 8v-.1'), worth: p('M3.4 3.6v16.8h17.2M6.6 6.4c2.6.3 4.4 2.4 6 4.8 1.6 2.6 3.6 4.4 7 4.8M16.9 13.4l2.7 2.6-2.8 2.4'), /* a value that stays up, for the good side */ holds: p('M3.4 3.6v16.8h17.2M6.8 8.4c4.4 0 8.6.3 12.8 1.1M17.3 6.4l2.4 3.1-3.3 2'),
  paper: p('M6 3.2h8.6l3.6 3.6v14H6ZM14.4 3.4V7H18M9 13.6l2.2 2.2 3.9-4.2'), cover: p('M12 3.4v1M3.2 12.7a8.8 8.6 0 0 1 17.6 0c-1.4-1.3-3-1.3-4.4 0-1.4-1.3-3-1.3-4.4 0-1.4-1.3-3-1.3-4.4 0-1.4-1.3-3-1.3-4.4 0ZM12 12.7v5.9a2 2 0 0 1-4 0'),
  case: p('M4.6 7.6h14.8A1.6 1.6 0 0 1 21 9.2v8.6a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 17.8V9.2a1.6 1.6 0 0 1 1.6-1.6ZM8.6 7.4V5.6A1.6 1.6 0 0 1 10.2 4h3.6a1.6 1.6 0 0 1 1.6 1.6v1.8M7.6 7.8v11.4M16.4 7.8v11.4')
};
// What it speaks of. `^.*` stands before the words that decide wherever they come.
const ABOUT = [[/^(?:\S+ ){0,5}owners?\b/i, 'said'], [/recall/i, 'fix'], [/^insurance (?:is|averages)/i, 'cover'], [/warranty|^.*\bcovered for\b/i, 'paper'], [/^(?!.*horsepower).*\btow(?:s|ing)\b/i, 'tow'], [/\bkept (?:only )?about\b/i, 'worth'], [/crash|\bstars?\b|Top Safety|\bscored\b|\binstitute/i, 'safe'],
  [/\bmpg\b|mileage|fuel use/i, 'fuel'], [/miles of range|\brange falls/i, 'charge'], [/third-row|three-row/i, 'third'], [/legroom/i, 'seat'], [/cargo|trunk|cubic f/i, 'case'], [/heated|power (?:front |driver )?seat/i, 'warm'], [/screen|mirroring|navigation|controls/i, 'display'], [/(?:all|four|front)-wheel/i, 'drive'], [/clearance/i, 'height'],
  [/blind spot/i, 'blind'], [/adaptive cruise/i, 'cruise'], [/\blanes?\b/i, 'center'], [/automatic braking/i, 'brake'], [/leather/i, 'leather'], [/horsepower/i, 'power'], [/\$|\bprices?\b|\bcosts?\b/i, 'tag'], [/engine/i, 'power']];
const topic = (s, bad) => { const seen = ABOUT.map(([re, k], i) => [s.search(re), i, k]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]; return seen && (seen[2] === 'safe' && bad ? 'risk' : seen[2] === 'worth' && !bad ? 'holds' : seen[2]); };
const drawn = (Signs, k) => ART[k] ? `<svg class="sign" viewBox="0 0 24 24" aria-hidden="true">${ART[k]}</svg>` : Signs.icon(k);
export const point = (Signs, s, bad) => { const k = topic(s, bad); return k ? drawn(Signs, k) : ''; };

// The reasons to choose one of two cars, in the words of `GAPS` in js/facts.js. A new reason there needs its icon here, or the builder stops.
const REASON = { 'the lower price matters most': 'tag', 'you want smaller fuel bills': 'fuel', 'you want smaller charging bills': 'charge', 'you want more power': 'power', 'you need more seats': 'captain', 'adults ride in the back': 'seat', 'you carry a lot': 'case', 'you tow a trailer': 'tow', 'you park in tight spaces': 'park' };
export const reason = (Signs, why) => { const k = REASON[why]; if (!k) throw new Error(`No icon for the reason “${why}” (tools/points.mjs)`); return drawn(Signs, k); };
// Which of them only puts a number to what the verdict's sentence has just said: “space for people and bags” is about the legroom and the trunk.
const SAID = { 'the lower price matters most': /low(?:est)? price|little money/, 'you want smaller fuel bills': /(?<!than )fuel (?:bills|use)|drive a lot|cheap to run/, 'you want smaller charging bills': /cheap to run/, 'you want more power': /\bpower|\bpush\b/, 'you need more seats': /third row|three rows/, 'adults ride in the back': /\badults\b|space for people|family space/, 'you carry a lot': /\bbags\b|\btrunk\b|family space/, 'you tow a trailer': /\btow/, 'you park in tight spaces': /\bpark/ };
export const proves = (why, sentence) => !!sentence && SAID[why].test(sentence);
