// Brings in what owners report: complaints to the US safety agency, sorted by hand into the problems that repeat (owner-voices/1), and writes data/owners.json.
// Usage: node tools/import-owners.mjs <folder with one file per car>. Then node tools/see-through.mjs <site url> draws the car and lights the parts named here.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const [, , dir] = process.argv, top = new URL('../', import.meta.url), cars = JSON.parse(readFileSync(new URL('data/cars.json', top), 'utf8')), ids = new Set(cars.map(c => c.id));

// Where in the car each problem sits, by its title. The names are those of tools/see-through/render.js.
const PART = {
  'chevrolet-equinox': { 'The OnStar module drains the battery': 'small', 'Screens going black': 'screens' },
  'chevrolet-silverado-1500': { 'Engines that fail early': 'engine', 'Dropping out of gear': 'gearbox' },
  'chevrolet-traverse': { 'Losing brake assist': 'brakes', 'Coolant leaks': 'radiator', 'Transmission trouble': 'gearbox', 'The OnStar module fails': 'small' },
  'chevrolet-trax': { 'Both screens go black': 'screens', 'Engine failure': 'engine', 'Engine fires': 'fire' },
  'ford-explorer': { 'The glass roof shatters': 'roof', 'Seats that recline or fold by themselves': 'seats' },
  'ford-f-150': { 'Waiting for a rear axle repair': 'rear-axle', 'Rough or failing transmissions': 'gearbox', 'Roof or rear glass shattering': 'glass', 'Hands-free driving that swerves': 'auto' },
  'ford-maverick': { 'A small battery that will not hold a charge': 'small', 'The rear camera freezes': 'camera', 'Front axles that wear out early': 'front-axle' },
  'gmc-sierra-1500': { 'Engines that fail early': 'engine', 'Dropping out of gear': 'gearbox' },
  'honda-accord': { 'Steering that sticks or clicks': 'steering', 'A brake warning, then no power': 'power', 'Waiting for a fuel pump repair': 'pump', 'Braking when nothing is there': 'eyes', 'The glass roof shatters': 'roof' },
  'honda-civic': { 'Steering that sticks': 'steering', 'Braking when nothing is there': 'eyes' },
  'honda-cr-v': { 'Steering that sticks': 'steering', 'Glass roof or rear window shattering': 'glass', 'Braking when nothing is there': 'eyes' },
  'honda-hr-v': { 'The rear window shatters': 'rear', 'Steering that sticks': 'steering' },
  'hyundai-elantra': { 'Horns that stop working': 'horn', 'An alert that will not leave you alone': 'gauges', 'Losing power while driving': 'engine' },
  'hyundai-ioniq-5': { 'The charging control unit fails': 'charger', 'False “eyes on the road” warnings': 'gauges' },
  'hyundai-tucson': { 'The dashboard goes blank': 'gauges', 'Braking when nothing is there': 'eyes' },
  'jeep-grand-cherokee': { 'Losing power while driving': 'engine', 'Spark plug trouble on 2026 cars': 'plugs', 'Plug-in recalls with a long wait': 'pack' },
  'jeep-wrangler': { 'Losing power while driving': 'engine', 'Plug-in recalls with a long wait': 'pack', 'Steering that wobbles': 'steering' },
  'kia-sportage': { 'The glass roof shatters': 'roof', '“Check Hybrid System, Stop Safely”': 'hybrid' },
  'mazda-cx-5': { 'The screen and its software': 'screen' },
  'nissan-rogue': { 'The rear window shatters': 'rear', 'Engine trouble': 'engine' },
  'nissan-sentra': { 'A blurry backup camera': 'camera' },
  'ram-1500': { 'Shutting off or shifting into park': 'gearbox', 'Trailer lights and false trailer warnings': 'tow', 'The dashboard goes black': 'gauges' },
  'subaru-crosstrek': { 'Radio ads that cover the screen': 'screen', 'The driver’s mirror shakes at highway speed': 'mirror', 'Windshields that crack easily': 'windshield', 'Low beams that do not reach far': 'lamps' },
  'subaru-forester': { 'Windshields that crack easily': 'windshield', 'Low beams that do not reach far': 'lamps', 'The driver’s mirror shakes at highway speed': 'mirror' },
  'subaru-outback': { 'Braking when nothing is there': 'eyes', 'The dashboard goes black': 'gauges' },
  'tesla-model-3': { 'Self-driving mistakes': 'auto', 'Turn-signal buttons that do not respond': 'wheel', 'Braking when nothing is there': 'eyes', 'A horn that goes quiet when wet': 'horn' },
  'tesla-model-y': { 'Self-driving mistakes': 'auto' },
  'toyota-camry': { 'The front bumper pops loose': 'bumper', 'A driver’s seat that pops or shifts': 'driver', 'Low beams that do not reach far': 'lamps' },
  'toyota-corolla': { 'Steering parts under recall': 'steering', 'Shadows in the low beams': 'lamps' },
  'toyota-grand-highlander': { 'Front axles that click or pop': 'front-axle', 'A pause before it moves': 'gas', 'The glass roof shatters': 'roof', 'Stones break the air conditioning': 'radiator', 'The fuel tank will not fill': 'tank' },
  'toyota-rav4': { 'Every warning light at once': 'gauges', 'The sunglasses holder drops open': 'holder', 'Braking when nothing is there': 'eyes', 'Roof or rear glass shattering': 'glass', 'Losing power while driving': 'engine', 'Wavy lines in the windshield': 'windshield' },
  'toyota-tacoma': { 'Inside door handles that break': 'handle', 'Transmissions that fail early': 'gearbox', 'Waiting for a brake hose repair': 'hoses' },
  'toyota-tundra': { 'Slow to go when you press the pedal': 'gas', 'Engines that fail': 'engine', 'Waiting for a reverse light repair': 'back', 'A fuel gauge that jumps to full': 'gauges' },
};

// An owner's own words, exactly as they wrote them. A quote cut out of a longer sentence starts with dots. Quotes marked `hold` stay out.
const said = s => s && !s.hold && { text: (/^[a-z]/.test(s.text) ? '…' : '') + s.text.trim(), year: s.carYear, date: s.date, url: s.url };
const kind = s => /recall/i.test(s.name) ? 'recall' : /complaint/i.test(s.name) ? 'complaint' : 'page', link = s => ({ name: s.name, url: s.url, kind: kind(s) });
const out = {}; let latest = '', lost = 0;
for (const file of readdirSync(dir).filter(f => /-20\d\d\.json$/.test(f)).sort()) {
  const d = JSON.parse(readFileSync(`${dir}/${file}`, 'utf8')), id = `${d.make} ${d.model}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'), at = file.replace(/-20\d\d\.json$/, ''); if (d.format !== 'owner-voices/1') { console.warn(file, 'has another format'); continue; } if (!ids.has(at)) { console.log(at, 'is not on the site'); continue; }
  const of = d.problems.map(p => p.complaints?.of).find(Boolean), years = [...new Set(d.problems.flatMap(p => p.years))].sort(), where = PART[at] || {};
  for (const p of d.problems) if (!where[p.title]) { console.warn(`${at}: “${p.title}” has no place in the car yet`); lost++; }
  out[at] = {
    sum: d.summary, ...(of && { of }), years,
    // The one reported most comes first, and those nobody counted come last
    problems: d.problems.map(p => ({ title: p.title, text: p.text, years: p.years, part: where[p.title] || null, ...(p.complaints && { n: p.complaints.count, ...(p.complaints.approximate && { about: 1 }) }), ...(said(p.said) && { said: said(p.said) }), src: p.sources.map(link) })).sort((a, b) => (b.n ?? -1) - (a.n ?? -1)),
    ...(d.loves.length && { likes: d.loves.map(l => ({ title: l.title, text: l.text, src: l.sources.map(link) })) }),
    ...(d.byBuyer.length && { buyers: d.byBuyer.map(b => ({ who: b.buyer, text: b.text, src: b.sources.map(link) })) }),
    // The first two notes are the same for every car and stand on the page anyway
    ...(d.notes.length > 2 && { notes: d.notes.slice(2) }), ...(d.readMore?.length && { more: d.readMore.map(m => ({ name: m.name.replace('Owner reviews at ', ''), url: m.url })) }),
  }; if (d.checked > latest) latest = d.checked;
}
for (const id of ids) if (!out[id]) console.warn(id, 'has no file about its owners');
writeFileSync(new URL('data/owners.json', top), JSON.stringify({ checked: latest, cars: out }, null, 1) + '\n'); console.log(`${Object.keys(out).length} cars, ${Object.values(out).reduce((a, c) => a + c.problems.length, 0)} problems${lost ? `, ${lost} without a place` : ''}`);
