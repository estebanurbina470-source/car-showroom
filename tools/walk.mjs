// Looking around inside a car, where we have photographs of it from every seat (`walk` in the media list: only the private photo version of the site has them). One seat leads to the next, and what has a dot can be seen up close.
// It stands where the car itself stands, one tap from the outside: at the top of the car's own page (tools/car-page.mjs, js/sheet.js) and in the showroom (js/face.js), which takes places and words from the car's own page. js/walk.js lets you go from seat to seat, js/walk-view.js draws it, the look is css/walk.css.
// The words were written while looking at the photographs, so they are about the version in the picture and no other. What they say about a version has to stand in the car's own file (data/deep) too: that is the last thing in a line, `all` where every version has it and `some` where at least one does. When that changes, the page builder stops here, and the sentence has to change with it. A place can end with where to look first, from -1 (left) to 1 (right), and how many degrees up, so that the thing its words are about is in the picture.
const WINDOWS = ['The driver opens all four windows from here', 'The mirrors are set here too.'], THUMB = ['Menus and calls under your right thumb', 'Voice control starts here too.'];
const WORDS = {
  'ford-explorer': {
    'Driver’s seat': ['A 13.2-inch screen beside the wheel', 'Every Explorer has it. The ST also heats the wheel.', { 'all screen': 13.2, 'Heated steering wheel': 'standard' }, .95],
    'Front seats': ['Suede-like cloth with red stitching', 'On the ST both front seats move by motor, and they can be heated or cooled.', { 'Power driver seat': 'standard', 'Power passenger seat': 'standard', 'Heated front seats': 'standard', 'Cooled front seats': 'standard' }],
    'Second row': ['Two separate seats, 37 inches of legroom', 'You walk between them to the third row. On the ST both are heated.', { rearLeg: 37, 'Heated rear seats': 'standard' }],
    'Trunk': ['16.3 cubic feet behind the third row', 'Fold it down and there are 46. With the second row down as well, 85.3.', { 'all cargo3': 16.3, 'all cargo': 46, cargoMax: 85.3 }],
    'Third row': ['Two more seats, 31.8 inches of legroom', 'That is about 5 inches less than in the second row. Headroom is 38.9 inches.', { 'all thirdLeg': 31.8, rearLeg: 37, 'all thirdHead': 38.9 }],
    'Second row, other side': ['The second row from the right door', 'The glass roof above it costs extra on every Explorer.', { 'all Panoramic glass roof': 'option' }, 0, 9],
    'Passenger side': ['A thin blue light runs along the dashboard', 'It comes with every ST.', { 'Ambient lighting': 'standard' }],
    'Gauges': ['A 12.3-inch screen in place of dials', 'Engine speed is on the left, your speed on the right, and gas mileage between them.', { cluster: 12.3, 'all Digital driver display': 'standard' }],
    'Cruise and volume buttons': ['Cruise control under your left thumb', 'It keeps its distance to the car ahead, on every Explorer. The volume is here as well.', { 'all Adaptive cruise control': 'standard' }],
    'Phone and menu buttons': THUMB,
    'Touchscreen': ['13.2 inches, on every Explorer', 'Heat and air have their own row at the bottom of the screen.', { 'all screen': 13.2 }],
    'Volume knob and buttons': ['The volume keeps a real knob', 'The buttons beside it are for parking help, the hazard lights and the camera.'],
    'Light switch': ['One dial for the headlights', 'The button on its left opens the tailgate. The two on its right dim the dashboard.'],
    'Gear dial and cup holders': ['You turn a dial to pick Drive or Reverse', 'The small knob is for the drive mode, and the button between them is the parking brake.'],
    'Glass roof': ['A panoramic glass roof', 'It costs extra on every Explorer.', { 'all Panoramic glass roof': 'option' }],
    'Backup camera': ['What is behind you, and the car from above', 'The lines show your path. Every ST has the 360-degree camera.', { 'all Backup camera': 'standard', '360-degree camera': 'standard' }],
    'Window switches': WINDOWS,
  },
  'ford-f-150': {
    'Driver’s seat': ['Two 12-inch screens', 'One has the gauges, the other everything else. Every XLT has both.', { 'all screen': 12, 'cluster': 12 }],
    'Front seats': ['Cloth seats, and space between them', 'The gear lever is on the steering column, so it isn’t in the way.'],
    'Back seats': ['43.6 inches of legroom in back', 'This is the larger cab, the SuperCrew, with four full doors.', { 'some rearLeg': 43.6 }],
    'Truck bed': ['50.6 inches wide between the wheels', 'It is 21.4 inches deep. How long it is depends on the version.', { 'all bedWidthMin': 50.6, 'all bedDepth': 21.4 }],
    'Back seats, other side': ['The back seat from the right door', 'It has air vents of its own, and USB ports too.', { 'USB ports in the back': 'standard' }],
    'Passenger side': ['The front passenger’s side', 'On the XLT, a motor that moves this seat costs extra.', { 'Power passenger seat': 'option' }],
    'Gauges': ['A 12-inch screen in place of dials', 'Four small gauges along the top watch the engine and the fuel.', { 'cluster': 12 }],
    'Cruise and volume buttons': ['Cruise control under your left thumb', 'Lane keeping and the volume are here too. Cruise control that keeps its distance costs extra on the XLT.', { 'all Lane keeping help': 'standard', 'Adaptive cruise control': 'option' }],
    'Phone and menu buttons': ['Menus and calls under your right thumb', 'You skip to the next song here too.'],
    'Touchscreen': ['12 inches, on every F-150', 'Below it, heat and volume keep their knobs.', { 'all screen': 12 }],
    'Heat and air knobs': ['Real knobs for volume, station and heat', 'You can turn them without looking. A temperature for each side costs extra on the XLT.', { 'Two-zone climate control': 'option' }],
    'Light switch': ['One dial for the headlights', 'The buttons on its left light up the bed and open the fuel door. The big one below is the parking brake.'],
    'Center console': ['Cup holders and open trays', 'Other cars have the gear lever here.'],
    'Backup camera': ['What is behind you, with lines for your path', 'The 360-degree camera costs extra on the XLT.', { 'all Backup camera': 'standard', '360-degree camera': 'option' }],
    'Window switches': WINDOWS,
  },
  'ford-maverick': {
    'Driver’s seat': ['A 13.2-inch touchscreen', 'Behind the wheel is an 8-inch screen. Every Maverick has both.', { 'all screen': 13.2, 'all cluster': 8 }],
    'Front seats': ['Navy and gray cloth', 'Heated front seats cost extra on the XLT.', { 'Heated front seats': 'option' }],
    'Back seats': ['A bench for three', 'With it, five people fit into a Maverick.', { 'all seats': 5 }],
    'Truck bed': ['54.4 inches long', 'Between the wheels it is 42.6 inches wide, and it is 20.3 inches deep.', { 'all bedLen': 54.4, 'all bedWidthMin': 42.6, 'all bedDepth': 20.3 }],
    'Back seats, other side': ['The back seat from the right door', 'It has USB ports of its own, on every Maverick.', { 'all USB ports in the back': 'standard' }],
    'Passenger side': ['An open shelf along the dashboard', 'It is right in front of the passenger.'],
    'Gauges': ['An 8-inch screen between two small gauges', 'This truck is a hybrid, and the screen counts the miles it drove on electricity.', { 'all cluster': 8 }],
    'Cruise and volume buttons': ['Cruise control under your left thumb', 'The volume is on the same side.'],
    'Phone and menu buttons': THUMB,
    'Touchscreen': ['13.2 inches, on every Maverick', 'Heat and air have their own row at the bottom of the screen.', { 'all screen': 13.2 }],
    'Volume knob and buttons': ['The volume keeps a real knob', 'The buttons beside it skip songs, clear the windshield and switch on the hazard lights.'],
    'Light switch': ['One dial for the headlights', 'The buttons on its left light up the bed and open the fuel door.'],
    'Gear dial and cup holders': ['You turn a dial to pick Drive or Reverse', 'The button beside it is the parking brake.'],
    'Backup camera': ['What is behind you, with lines for your path', 'Every Maverick has it.', { 'all Backup camera': 'standard' }],
    'Window switches': WINDOWS,
  },
  'ram-1500': {
    'Driver’s seat': ['An upright touchscreen', 'The paddles behind the wheel change gears.'],
    'Front seats': ['Leather seats that move by motor', 'Every RHO has both.', { 'Leather seats': 'standard', 'Power driver seat': 'standard', 'Power passenger seat': 'standard' }],
    'Back seats': ['44.8 inches of legroom in back', 'This is the larger cab, the Crew Cab. Heated back seats cost extra on the RHO.', { 'rearLeg': 44.8, 'Heated rear seats': 'option' }],
    'Truck bed': ['67.4 inches long', 'Between the wheels it is 51 inches wide.', { 'bedLen': 67.4, 'all bedWidthMin': 51 }],
    'Back seats, other side': ['The back seat from the right door', 'It has air vents of its own. The dot shows the glass roof above it.'],
    'Passenger side': ['The front passenger has a screen too', 'Tap its dot to see it up close.'],
    'Gauges': ['A screen in place of dials', 'The line under your speed shows how fast the engine turns.'],
    'Phone and menu buttons': ['Menus and calls under your left thumb', 'The buttons for cruise control are on the other side.'],
    'Cruise buttons': ['Cruise control under your right thumb', 'It keeps its distance to the car ahead, on every Ram 1500.', { 'all Adaptive cruise control': 'standard' }],
    'Touchscreen': ['The screen stands upright', 'Volume and station keep their knobs. The temperature has buttons beside the screen.'],
    'Light switch': ['One dial for the headlights', 'On AUTO it works by itself. The two wheels beside it dim the lights in here.'],
    'Gear lever and cup holders': ['A real lever to choose a gear', 'The cup holders are behind it.'],
    'Glass roof': ['Two large panes of glass', 'They cost extra on the RHO.', { 'Panoramic glass roof': 'option' }],
    'Backup camera': ['The truck from above, and what is behind it', 'Every RHO has the 360-degree camera.', { '360-degree camera': 'standard' }],
    'Passenger’s own screen': ['Radio, video and HDMI for the passenger', 'Whether every RHO has this screen isn’t confirmed.'],
    'Window switches': ['The driver opens all four windows from here', 'You lock the doors and set the mirrors here too.'],
  },
};

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="go" d="M8 5.200v13.600L19 12z"/><path class="no" d="M7 6h3.600v12H7zM13.400 6H17v12h-3.600z"/></svg>';

// "Outside" and "Inside", both the same size, at the car itself
export const walkFlip = `<div class="wk-flip" role="group" aria-label="What to look at"><button type="button" data-side="out" aria-pressed="true">Outside</button><button type="button" data-side="in" aria-pressed="false">Inside</button></div>`;

// { it: what js/walk.js needs to know, html: the dark room with its names and words }, or nothing for a car without such photographs
export function walkPart(kit, c, root) {
  const { V, F, MEDIA, deep, esc, link, short } = kit, w = MEDIA[c.id]?.walk; if (!w) return null; const words = WORDS[c.id], d = deep[c.id], all = V.sale(d), one = all.find(t => t.id === w.trim), wrong = s => { throw new Error(`${c.id}: ${s}. See tools/walk.mjs`); };
  if (!words || !one) wrong(words ? `the version in its pictures, ${w.trim}, is not for sale` : 'its inside has no words yet');
  const at = (key, t) => { const l = d.features.filter(f => f.name === key); return l.length ? (typeof l[0].trims === 'string' ? l[0].trims : l[0].trims[t.id] ?? l[0].trims.all) : V.spec(d, t, key); };
  for (const [name, [, , is = {}]] of Object.entries(words)) for (const [k, want] of Object.entries(is)) { const [, who, key] = /^(?:(all|some) )?(.+)$/.exec(k), ok = t => at(key, t) === want; if (!(who === 'all' ? all.every(ok) : who === 'some' ? all.some(ok) : ok(one))) wrong(`“${name}” says ${key} is ${want}${who === 'all' ? ' on every version' : ''}, and its file no longer does`); }
  const say = (name, i) => { const l = words[name] || wrong(`“${name}” has no words yet`); return `<div class="wk-one${i === '0' ? ' on' : ''}" data-i="${i}"><h3>${esc(F.whole(l[0]))}</h3><p>${esc(F.whole(l[1]))}</p></div>`; };
  // Two places can share a name, such as the second row from the left door and from the right one.
  const names = new Map(); w.places.forEach((p, i) => { const n = p.name.split(',')[0]; names.set(n, [...(names.get(n) || []), i]); });
  // Their addresses: #inside/trunk, #inside/drivers-seat/touchscreen
  const slug = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-'), it = { src: w.src, size: w.size, cab: w.cab, places: w.places.map(p => ({ ...p, look: words[p.name][3], up: words[p.name][4], id: slug(p.name), dots: p.dots.map(o => ({ ...o, id: slug(o.t) })) })) };
  return { it, html: `<div class="wk night"><div class="wk-see" tabindex="0" role="group" aria-label="Inside the ${esc(short(c))}. Drag it to look around. The arrow keys take you to the next seat."><img class="wk-low" src="${w.low}" alt=""><p class="wk-hint" aria-hidden="true">Drag to look around</p><p class="wk-lost">The photos didn’t load. <button type="button">Try again</button></p></div><div class="wk-foot"><div class="wk-names" role="group" aria-label="Where you are"><button type="button" class="wk-play" aria-pressed="false">${PLAY}<span>Show me around</span></button>${[...names].map(([n, l]) => `<button type="button" data-i="${l.join(' ')}" aria-pressed="${l[0] === 0}">${esc(n)}</button>`).join('')}</div><div class="wk-say" aria-live="polite">${w.places.map((p, i) => say(p.name, `${i}`) + p.dots.map((o, k) => say(o.t, `${i}.${k}`)).join('')).join('')}</div>${walkFlip}<p class="wk-by">${esc(F.whole(w.shows))} shown. Photos: ${link(w.by, w.link)}. The depth in them is calculated.</p></div></div>` };
}
