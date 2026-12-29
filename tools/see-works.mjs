// Draws the see-through car in the dark for "How it works" on each car's page (tools/works.mjs): the version the page starts with, and every part of it that can be lit.
// Writes pictures/works/<car>.webp, where the lit parts stand below the dark car, and data/works.json, which says where they go, where each name's line leads, how the power flows and, for a hybrid, where its battery is (`pack`) and whether the back wheels have a motor of their own (`aft`).
// With --where it draws no pictures and only writes down again where each name's line leads, how the power flows and where the car's edge is.
// Needs Playwright and a running copy of the site. Usage: npx serve . &   then   node tools/see-works.mjs http://localhost:3000/ [how many at once] [only these cars, by id] [--where]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import '../js/facts.js';
import '../js/explore.js';
import '../js/versions.js';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), top = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, top), 'utf8'), CARS = JSON.parse(read('data/cars.json')), LIST = CARS.cars || CARS;
// The cheapest hybrid of a gas model gets a picture of its own, as `<car>-hybrid` (`of` names the gas model).
const { hybrids } = JSON.parse(read('data/ownership.json')); LIST.push(...LIST.filter(c => hybrids[c.id]).map(c => ({ ...globalThis.Explore.variant(c, JSON.parse(read(`data/deep/${c.id}.json`)), hybrids[c.id].version), of: c.id, id: `${c.id}-hybrid` })));
const [, , site, many = 2, ...rest] = process.argv, WHERE = rest.includes('--where'), only = rest.filter(a => a !== '--where'), SIZE = [1680, 1000], SHOTS = +process.env.SHOTS || 16, Q = +process.env.Q || .86;

// The machine of the version each page starts with (data/cars.json). engine: a row of cylinders across the car or along it, a vee along it, flat (boxer), or none.
// three: three cylinders. six: a V6. four: all four wheels are driven. case: a box with a shaft to the front axle. rear: 'solid' for one axle from wheel to wheel, live: the same in front.
// mix: a hybrid whose motors sit in its gearbox. disc: only one, as flat as a disc, between the engine and a gearbox with gears. aft: one more between the back wheels, and no shaft to them. pack: where its battery is, under the back seat (the second row where there are three), under the floor of the trunk, or under the floor on the passenger's side. port: the side of the charging socket, 1 for the driver's.
// Where they are: Model Y, Tesla's owner's manual. Ioniq 5, TechCrunch, February 23, 2025. Maverick's battery, SAE's Automotive Engineering, August 2021.
// The hybrids of gas models: CR-V, Civic and Accord, Honda's guides for rescuers (2023, 2025, 2023). Corolla and Tundra, Toyota's press pages. Elantra, Hyundai's press release of March 2020. Tacoma, Motor1, 2024. Forester, The Autopian, 2025. Crosstrek, InsideEVs, 2026. Tucson, Hyundai's rescue sheet at ANCAP. Sportage, Kia's rescue sheet and its owner's manual for 2025. Grand Highlander, Toyota's maintenance guide for 2026 (the plug that switches the battery off is under the second row), and Wikipedia for the motor between its back wheels. Our Model 3 file says nothing about charging yet, so it has no socket here.
const across = { engine: 'across' }, blown = { ...across, turbo: 1 }, along = { engine: 'along', turbo: 1 }, vee = { engine: 'vee', six: 1 }, flat = { engine: 'flat' }, truck = { rear: 'solid' }, mix = { ...across, mix: 1, pack: 'seat' }, tow = { hitch: 1 }, disc = { ...across, mix: 1, disc: 1, pack: 'seat' };
const IS = {
  'honda-civic': across, 'honda-hr-v': across, 'hyundai-elantra': across, 'hyundai-tucson': across, 'kia-sportage': across, 'nissan-sentra': across, 'toyota-corolla': across, 'mazda-cx-5': { ...across, four: 1 },
  'chevrolet-equinox': blown, 'honda-accord': blown, 'honda-cr-v': blown, 'chevrolet-trax': { ...blown, three: 1 }, 'nissan-rogue': { ...blown, three: 1 },
  'chevrolet-traverse': { ...blown, ...tow, rows: 3 }, 'toyota-grand-highlander': { ...blown, ...tow, rows: 3 }, 'kia-telluride': { ...blown, ...tow, rows: 3 },
  'toyota-camry': mix, 'toyota-rav4': mix, 'ford-maverick': { ...mix, pack: 'side', small: 'seat' },
  'subaru-crosstrek': flat, 'subaru-forester': flat, 'subaru-outback': flat,
  'chevrolet-silverado-1500': { ...along, ...truck, leaf: 1 }, 'gmc-sierra-1500': { ...along, ...truck, leaf: 1 }, 'toyota-tacoma': { ...along, ...truck }, 'ford-explorer': { ...along, ...tow, rows: 3 },
  'ford-f-150': { ...vee, ...truck, turbo: 1, leaf: 1 }, 'ram-1500': { ...vee, ...truck }, 'toyota-tundra': { ...vee, ...truck, turbo: 1 }, 'jeep-grand-cherokee': { ...vee, ...tow }, 'jeep-wrangler': { ...vee, ...truck, live: 1, four: 1, case: 1 },
  'honda-civic-hybrid': mix, 'honda-accord-hybrid': mix, 'toyota-corolla-hybrid': mix, 'honda-cr-v-hybrid': { ...mix, pack: 'trunk' }, 'toyota-grand-highlander-hybrid': { ...mix, ...tow, rows: 3, aft: 1 },
  'hyundai-elantra-hybrid': disc, 'hyundai-tucson-hybrid': { ...disc, turbo: 1 }, 'kia-sportage-hybrid': { ...disc, turbo: 1 }, 'subaru-crosstrek-hybrid': { ...flat, mix: 1, pack: 'trunk' }, 'subaru-forester-hybrid': { ...flat, mix: 1, pack: 'trunk' },
  'toyota-tacoma-hybrid': { ...along, ...truck, mix: 1, disc: 1, pack: 'seat', four: 1, case: 1 }, 'toyota-tundra-hybrid': { ...vee, ...truck, turbo: 1, mix: 1, disc: 1, pack: 'seat', four: 1, case: 1 },
  'tesla-model-3': { engine: 'none', radar: false }, 'tesla-model-y': { engine: 'none', radar: false, port: 1 }, 'hyundai-ioniq-5': { engine: 'none', port: -1 },
};
// Does the drawing still fit the version in our data? A page that starts with another engine one day must not keep the old picture.
const wrong = (c, is) => { const e = c.engine, ev = c.fuel === 'Electric', cyl = +(e.match(/V(\d)/)?.[1] || e.match(/(\d)-cyl/)?.[1] || 0), n = is.engine === 'none' ? 0 : is.engine === 'vee' ? (is.six ? 6 : 8) : is.three ? 3 : 4, four = /All|Four/.test(c.drive); return [ev !== (is.engine === 'none') && 'electric or not', !ev && cyl !== n && `${cyl} cylinders, drawn with ${n}`, !ev && /V\d/.test(e) !== (is.engine === 'vee') && 'a vee or a row', !ev && /turbo/.test(e) !== !!is.turbo && 'turbo', !ev && four !== !!(is.four || is.aft || is.engine === 'flat') && 'driven wheels', (c.fuel === 'Hybrid') !== !!is.mix && 'hybrid'].filter(Boolean); };

const file = 'data/works.json', all = existsSync(new URL(file, top)) ? JSON.parse(read(file)) : {}, todo = LIST.filter(c => !only.length || only.includes(c.id)), save = () => writeFileSync(new URL(file, top), JSON.stringify(Object.fromEntries(Object.entries(all).sort())).replace(/("[a-z0-9-]+":\{"w")/g, '\n$1') + '\n');
for (const c of todo) { const w = !IS[c.id] ? ['no kind of machine yet'] : wrong(c, IS[c.id]); if (w.length) { console.error(`${c.id}: ${w.join(', ')}. Its line in IS (tools/see-works.mjs) needs a look.`); process.exitCode = 1; } }
if (process.exitCode) process.exit(); mkdirSync(new URL('pictures/works/', top), { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.CHROME && { executablePath: process.env.CHROME }) });
// Where the red of the tail lights is in a picture, and how high it is
const tail = async src => { const i = new Image(); i.src = src; await i.decode(); const w = i.naturalWidth, c = Object.assign(document.createElement('canvas'), { width: w, height: 1000 }), g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, w, 1000).data; let n = 0, X = 0, Y = 0, lo = 1000, hi = 0; for (let y = 0; y < 1000; y++) for (let x = w * .7 | 0; x < w; x++) { const j = (y * w + x) * 4, r = d[j]; if (r > 70 && r > d[j + 1] * 1.55 && r > d[j + 2] * 1.45) { n++; X += x; Y += y; lo = Math.min(lo, y); hi = Math.max(hi, y); } } return [Math.round(X / n), Math.round(Y / n), hi - lo]; };
async function studio() {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } }); page.setDefaultTimeout(6e5); page.on('pageerror', e => console.error(e.message)); await page.goto(new URL('fit/index.html', site).href);
  await page.addScriptTag({ content: ['draw', 'dark'].map(f => read(`tools/see-through/${f}.js`)).join('\n').replace('const See =', 'var See =') });
  await page.evaluate(async ([w, h]) => { window.studio = await See.dark('../pictures/things.json', w, h); window.shapes = Object.fromEntries(JSON.parse(document.getElementById('data').textContent).cars.map(c => [c.id, c.shape])); }, SIZE);
  for (let c; (c = todo.shift());) {
    const t = Date.now(), { pack, aft, rows } = IS[c.id], told = { ...(pack && { pack: pack === 'seat' && rows === 3 ? 'second' : pack }), ...(aft && { aft }) }, is = { ...IS[c.id], ...(c.clear && c.type !== 'Truck' && { gap: +(c.clear * .0254).toFixed(3) }) };
    if (WHERE) { const o = all[c.id]; if (!o) continue; const { at, ...more } = await page.evaluate(([id, is]) => studio.where(shapes[id], is), [c.of || c.id, is]); for (const n in o.parts) o.parts[n].at = at[n]; Object.assign(o, more, told, { tail: await page.evaluate(tail, new URL(`pictures/works/${c.id}.webp`, site).href) }); save(); continue; }
    const { data, ...o } = await page.evaluate(async ([id, is, n, q]) => { const { canvas, ...o } = studio.sheet(shapes[id], is, n), b = await new Promise(r => canvas.toBlob(r, 'image/webp', q)); return { ...o, data: await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }) }; }, [c.of || c.id, is, SHOTS, Q]);
    writeFileSync(new URL(`pictures/works/${c.id}.webp`, top), Buffer.from(data.split(',')[1], 'base64')); all[c.id] = { ...o, ...told, tail: await page.evaluate(tail, data) }; save(); console.log(c.id, `${((Date.now() - t) / 1000).toFixed(0)} s`, `${Math.round(data.length * .75 / 1024)} KB`, `${o.w}x${o.tall}`);
  }
}
await Promise.all(Array.from({ length: +many }, studio)); await browser.close();
