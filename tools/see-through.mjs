// Draws the see-through car on each car's page, with every part lit that owners report trouble with (data/owners.json).
// Writes pictures/parts/<car>.webp, where the lit parts stand below the car, and data/parts.json, which says where they go.
// Needs Playwright and a running copy of the site. Usage: npx serve . &   then   node tools/see-through.mjs http://localhost:3000/ [how many at once] [only these cars, by id]
// With --where it draws no pictures and only writes down again where the camera and the parts of each car are, and the car's outline (`see`, for tools/watch.mjs).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), top = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, top), 'utf8'), OWNERS = JSON.parse(read('data/owners.json')).cars;
const [, , site, many = 2, ...rest] = process.argv, WHERE = rest.includes('--where'), only = rest.filter(a => a !== '--where'), SIZE = [1680, 1000], SHOTS = +process.env.SHOTS || 16, Q = .84;

// What kind of machine each car is. engine: across the car, along it as a vee, flat (boxer), or none. rear: 'solid' for one axle from wheel to wheel.
// unit and mix: a hybrid's power unit; pack: where its battery sits, under the back seat or under the floor. small: where the 12-volt battery is, when it is not under the hood.
const across = { engine: 'across' }, vee = { engine: 'vee' }, truck = { ...vee, rear: 'solid' }, flat = { engine: 'flat' };
const IS = {
  'chevrolet-equinox': across, 'chevrolet-trax': across, 'honda-civic': across, 'honda-cr-v': across, 'honda-hr-v': across, 'hyundai-elantra': across, 'hyundai-tucson': across, 'mazda-cx-5': across, 'nissan-rogue': across, 'nissan-sentra': across, 'toyota-corolla': across,
  'honda-accord': { ...across, unit: 1 }, 'kia-sportage': { ...across, unit: 1, pack: 'seat' }, 'toyota-camry': { ...across, mix: 1, pack: 'seat' }, 'toyota-rav4': { ...across, mix: 1, pack: 'seat' }, 'ford-maverick': { ...across, mix: 1, pack: 'seat', small: 'seat' },
  'chevrolet-traverse': { ...across, rows: 3 }, 'toyota-grand-highlander': { ...across, rows: 3 }, 'kia-telluride': { ...across, rows: 3 }, 'subaru-crosstrek': flat, 'subaru-forester': flat, 'subaru-outback': flat,
  'chevrolet-silverado-1500': { ...truck, leaf: 1 }, 'gmc-sierra-1500': { ...truck, leaf: 1 }, 'ford-f-150': { ...truck, leaf: 1 }, 'ram-1500': truck, 'toyota-tacoma': truck, 'toyota-tundra': truck,
  'ford-explorer': { ...vee, six: 1, rows: 3 }, 'jeep-grand-cherokee': { ...vee, six: 1, pack: 'floor' }, 'jeep-wrangler': { ...truck, six: 1, live: 1, pack: 'seat' },
  'tesla-model-3': { engine: 'none', radar: false }, 'tesla-model-y': { engine: 'none', radar: false }, 'hyundai-ioniq-5': { engine: 'none', box: 1 },
};

const file = 'data/parts.json', all = existsSync(new URL(file, top)) ? JSON.parse(read(file)) : {}, todo = Object.entries(OWNERS).filter(([id]) => !only.length || only.includes(id)).map(([id, c]) => [id, [...new Set(c.problems.map(p => p.part).filter(Boolean))]]);
// A car without radar (`radar: false`) watches the road with the camera behind its windshield.
const eyes = (id, see) => IS[id].radar === false ? { ...see, radar: false } : see;
mkdirSync(new URL('pictures/parts/', top), { recursive: true }); const save = () => writeFileSync(new URL(file, top), JSON.stringify(Object.fromEntries(Object.entries(all).sort()), null, 0).replace(/("[a-z0-9-]+":\{"w")/g, '\n$1') + '\n');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.CHROME && { executablePath: process.env.CHROME }) });
async function studio() {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } }); page.setDefaultTimeout(6e5); await page.goto(new URL('fit/index.html', site).href);
  await page.addScriptTag({ content: ['draw', 'render'].map(f => read(`tools/see-through/${f}.js`)).join('\n').replace('const See =', 'var See =') });
  await page.evaluate(async ([w, h]) => { window.studio = await See.open('../pictures/things.json', w, h); window.shapes = Object.fromEntries(JSON.parse(document.getElementById('data').textContent).cars.map(c => [c.id, c.shape])); }, SIZE);
  for (let job; (job = todo.shift());) {
    const [id, parts] = job, t = Date.now(); if (!IS[id]) { console.warn(id, 'has no kind of machine yet'); continue; }
    if (WHERE) { if (all[id]) all[id].see = eyes(id, await page.evaluate(([id, is, parts]) => { studio.stand(shapes[id], is, parts); return studio.where(); }, [id, IS[id], parts])); save(); continue; }
    const { data, ...o } = await page.evaluate(async ([id, is, parts, n, q]) => { const { canvas, ...o } = studio.sheet(shapes[id], is, parts, n), b = await new Promise(r => canvas.toBlob(r, 'image/webp', q)); return { ...o, see: studio.where(), data: await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }) }; }, [id, IS[id], parts, SHOTS, Q]);
    writeFileSync(new URL(`pictures/parts/${id}.webp`, top), Buffer.from(data.split(',')[1], 'base64')); all[id] = { w: o.w, h: o.h, tall: o.tall, see: eyes(id, o.see), parts: Object.fromEntries(o.tiles.map((t, i) => [parts[i], { at: t.at, box: [t.x, t.y, t.w, t.h], from: [t.X, t.Y] }])) };
    save(); console.log(id, `${((Date.now() - t) / 1000).toFixed(0)} s`, `${Math.round(data.length * .75 / 1024)} KB`);
  }
}
await Promise.all(Array.from({ length: +many }, studio)); await browser.close();
