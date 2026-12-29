// Draws every car exactly from its side for "What do its numbers mean?" (tools/size.mjs, js/size.js): the see-through car, its wheels, the driver, a passenger in back in three heights, the suitcases that go in the trunk, and its tank or battery.
// Writes pictures/size/<body>.webp, one sheet of pieces for each body, and data/size-view.json, which says where the pieces stand and where the numbers are to be drawn, in meters from the middle of the car and up from the ground.
// LINES=1 only traces the outlines again and leaves the pictures as they are.
// Needs Playwright and a running copy of the site. Usage: npx serve . &   then   node tools/see-size.mjs http://localhost:3000/ [how many at once] [only these cars or bodies, by id]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { IS, wrong } from './machines.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), top = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, top), 'utf8'), json = f => JSON.parse(read(f)), IN = .0254;
for (const f of ['facts', 'explore', 'versions']) await import(`../js/${f}.js`); const V = globalThis.Versions, E = globalThis.Explore;
const [, , site, many = 2, ...only] = process.argv, K = +process.env.K || 480, SHOTS = +process.env.SHOTS || 24, FEW = +process.env.FEW || 12, Q = +process.env.Q || .8, out = process.env.OUT || new URL('pictures/size/', top).pathname, file = process.env.VIEW || new URL('data/size-view.json', top).pathname;
const CARS = json('data/cars.json'), LIST = CARS.cars || CARS, TRUNKS = json('data/trunks.json').cars, all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { K, heights: ['5 ft 3', '5 ft 9', '6 ft 3'], bodies: {}, of: {} };

// How each car stands, seen from the side, in shares of its length from the nose: where the windshield begins, where the roof begins, its highest point, where it ends, and the foot of the rear window.
// Our own reading of how these cars look, so that a Forester stands upright and a Model Y slopes. The sizes themselves come from the spec sheets.
const LOOK = {
  'toyota-rav4': [.25, .405, .52, .935, .985], 'honda-cr-v': [.265, .435, .55, .92, .985], 'chevrolet-equinox': [.25, .41, .52, .925, .985], 'hyundai-tucson': [.26, .435, .545, .905, .977], 'kia-sportage': [.26, .43, .54, .905, .977], 'nissan-rogue': [.255, .425, .54, .92, .983], 'subaru-forester': [.24, .395, .5, .945, .985], 'mazda-cx-5': [.275, .45, .56, .905, .977], 'chevrolet-trax': [.26, .435, .54, .89, .973], 'subaru-crosstrek': [.24, .425, .535, .91, .977], 'honda-hr-v': [.26, .44, .55, .885, .973], 'subaru-outback': [.25, .41, .52, .93, .985],
  'ford-explorer': [.275, .42, .53, .92, .982], 'jeep-grand-cherokee': [.285, .43, .54, .915, .982], 'kia-telluride': [.255, .39, .5, .94, .986], 'chevrolet-traverse': [.255, .4, .51, .94, .986], 'toyota-grand-highlander': [.25, .4, .51, .93, .986], 'jeep-wrangler': [.3, .372, .47, .935, .955],
  'tesla-model-y': [.175, .41, .5, .78, .965], 'hyundai-ioniq-5': [.19, .385, .5, .85, .968],
  'tesla-model-3': [.185, .41, .5, .715, .915], 'toyota-camry': [.262, .435, .54, .735, .89], 'toyota-corolla': [.245, .425, .53, .74, .9], 'honda-civic': [.255, .43, .53, .74, .912], 'honda-accord': [.272, .44, .54, .735, .905], 'hyundai-elantra': [.255, .43, .53, .735, .905], 'nissan-sentra': [.255, .43, .53, .735, .892],
};
// Half the height of the tires, in inches, of the version we start with: from the tire size in its file, or else on its maker's spec sheet.
const TIRE = { 'ford-f-150': 15.6, 'chevrolet-silverado-1500': 15.5, 'gmc-sierra-1500': 15.5, 'ram-1500': 16, 'toyota-tacoma': 15.3, 'toyota-tundra': 16.2, 'ford-maverick': 14.5, 'tesla-model-y': 14, 'tesla-model-3': 13.2, 'toyota-camry': 13.2, 'chevrolet-equinox': 14.3, 'toyota-corolla': 12.4, 'ford-explorer': 15.5, 'chevrolet-trax': 13.9, 'jeep-grand-cherokee': 15.3, 'jeep-wrangler': 15.8, 'nissan-sentra': 12.8, 'chevrolet-traverse': 15.5, 'toyota-grand-highlander': 15 };
const tire = (c, d, id) => { const w = (d.wheels || []).find(w => w.tire && w.trims?.includes(id)), m = /(\d{3})\/(\d{2})\s?[A-Z]*R(\d{2})/.exec(w?.tire || ''); return m ? m[3] / 2 + m[1] * m[2] / 100 / 25.4 : TIRE[c.id]; };
// Where one car comes with more than one body, the others need a drawing of their own: which versions it is for, and how it differs.
const flat = v => v.seats <= 3, OTHER = {
  'ford-f-150': [['regular-cab', v => flat(v)], ['supercab', v => v.legR < 36]], 'chevrolet-silverado-1500': [['regular-cab', (v, cab) => /regular/i.test(cab)], ['double-cab', (v, cab) => /double/i.test(cab)]], 'gmc-sierra-1500': [['regular-cab', (v, cab) => /regular/i.test(cab)], ['double-cab', (v, cab) => /double/i.test(cab)]], 'ram-1500': [['quad-cab-short-bed', (v, cab) => /quad/i.test(cab) && v.bedLen < 70], ['quad-cab', (v, cab) => /quad/i.test(cab)]],
  'toyota-tacoma': [['xtracab', v => flat(v)]], 'toyota-tundra': [['double-cab', (v, cab) => /double/i.test(cab)]], 'jeep-wrangler': [['2-door', v => v.len < 175]], 'toyota-corolla': [['hatchback', v => v.len < 176]], 'honda-civic': [['hatchback', v => v.len < 181]], 'tesla-model-y': [['l', v => v.len > 192]], 'jeep-grand-cherokee': [['l', v => v.len > 200]],
};
const LOOKS = { 'jeep-wrangler-2-door': [.335, .415, .52, .93, .955], 'toyota-corolla-hatchback': [.255, .445, .545, .83, .962], 'honda-civic-hatchback': [.262, .445, .545, .79, .965], 'tesla-model-y-l': [.17, .395, .49, .8, .968], 'jeep-grand-cherokee-l': [.27, .41, .51, .925, .983] };

const todo = []; for (const c of LIST) {
  const w = wrong(c, IS[c.id]); if (w.length) { console.error(`${c.id}: ${w.join(', ')}. Its line in tools/machines.mjs needs a look.`); process.exitCode = 1; }
  const d = json(`data/deep/${c.id}.json`), own = V.match(d, c) || V.like(d, c), at = (t, k) => { const s = d.specs?.find(s => s.key === k)?.values || {}; return s[t.id] ?? s.all; }, seen = new Set(), of = {}, usual = E.variant(c, d, own.id).clear;
  const one = (key, t) => { const v = E.variant(c, d, t.id), truck = c.type === 'Truck', near = key !== c.id; todo.push({ key, id: c.id, near, truck, v: { len: v.len, hgt: v.hgt, wb: v.wb, cargo: v.cargo, bed: truck ? v.bedLen ?? at(t, 'bedLen') : null }, look: LOOKS[key] || (truck ? null : LOOK[c.id]), hatch: /hatchback/.test(key), wheel: tire(c, d, t.id) * IN, m: { clear: v.clear ?? usual ?? (c.type === 'Sedan' ? 5.3 : null), legF: v.legF, legR: v.legR, headF: v.headF, headR: v.headR, leg3: v.leg3, along: IS[c.id].engine === 'along' || IS[c.id].engine === 'vee', volt: c.fuel === 'Electric', trunk: !near && !truck && IS[c.id].rows !== 3 && !!TRUNKS[c.id]?.L }, rows: /-l$/.test(key) ? 3 : IS[c.id].rows }); };
  one(c.id, own); for (const t of V.sale(d)) { if (t === own) continue; const v = E.variant(c, d, t.id), b = (OTHER[c.id] || []).find(([, is]) => is(v, V.cab(t))); if (!b) continue; const key = `${c.id}-${b[0]}`; of[t.id] = key; if (!seen.has(key)) { seen.add(key); one(key, t); } } if (Object.keys(of).length) all.of[c.id] = of;
}
if (process.exitCode) process.exit();
const list = todo.filter(o => !only.length || only.includes(o.key) || only.includes(o.id)), save = () => writeFileSync(file, JSON.stringify({ ...all, bodies: Object.fromEntries(Object.entries(all.bodies).sort()) }).replace(/("[a-z0-9-]+":\{"at")/g, '\n$1') + '\n'); mkdirSync(out, { recursive: true }); all.K = K;
if (process.env.LIST) { for (const o of list) console.log(o.key, JSON.stringify(o.v), JSON.stringify(o.m), (o.wheel / IN).toFixed(1)); process.exit(); }

async function studio() {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.CHROME && { executablePath: process.env.CHROME }) }), page = await browser.newPage({ viewport: { width: 800, height: 600 } }); page.setDefaultTimeout(6e5); page.on('pageerror', e => console.error(e.message)); page.on('console', m => m.type() === 'error' && console.error(m.text())); await page.goto(new URL('fit/index.html', site).href);
  await page.addScriptTag({ content: ['draw', 'people', 'dark', 'crash', 'side'].map(f => read(`tools/see-through/${f}.js`)).join('\n').replace('const See =', 'var See =') }); await page.evaluate(() => { window.D = JSON.parse(document.getElementById('data').textContent); window.sizes = {}; });
  for (let o; (o = list.shift());) {
    const t = Date.now(), W = Math.ceil((o.v.len * IN + .3) * K / 2) * 2, H = Math.ceil((o.v.hgt * IN + .1 + .12) * K / 2) * 2, bed = o.v.bed;
    const r = await page.evaluate(async ({ o, W, H, K, is, shots, few, q, bed, only }) => {
      const IN = .0254, studio = await See.dark('../pictures/things.json', W, H), S = studio.inner, k = D.cars.find(c => c.id === o.id), L = o.v.len * IN, shape = { ...k.shape, len: o.v.len, hgt: o.v.hgt, wb: o.v.wb, ...(o.hatch && { shape: 'hatch' }) }, own = { wheel: o.wheel };
      if (o.look) { const suv = k.type !== 'Sedan'; if (suv && !/^tesla|^hyundai-ioniq/.test(o.id)) own.rear = [[0, .11], [.14, .03], [.3, 0], [.46, .006], [.56, .036], [.8, .042], [1, .058]]; own.g = [...o.look.slice(0, 4), Math.min(o.look[4], 1 - ((own.rear ? .058 : suv ? .1 : .05) + .014) / L)]; } if (o.look && k.type === 'Sedan') own.end = .945; if (o.id === 'jeep-wrangler') Object.assign(own, { hi: [[0, .6], [.02, .625], [.1, .65], [.28, .665], [.55, .66], [.9, .665], [1, .655]], roof: .975, end: .985 }); if (o.hatch) Object.assign(own, { hi: [[0, .455], [.03, .485], [.11, .56], [.27, .66], [.55, .675], [.85, .72], [1, .71]], sill: .2, clad: 0, end: .92 });
      // The cab of a pickup is what its bed leaves of it.
      if (bed) { const wb = o.v.wb * IN, nose = (L - wb) * .165 / (1 - .792 + .165); own.cab = L * .978 - .03 - bed * IN - .013 * L - nose - .42; } shape.own = own; S.build(shape, { ...is, rows: o.rows }); const X = See.side(studio); X.aim(K); const line = X.line(); if (only) { S.gl.dispose(); S.gl.forceContextLoss(); return { line }; }
      // The large suitcases that js/load.js finds room for with the back seat up and, where there is one, the third row folded: one packing for each number of them. Together they take less than half of the published volume of an SUV, because a real one has corners, wheel housings and a sloping window, and the volume goes up to the roof. A sedan's trunk is measured in a way that leaves the corners out.
      let packs = [], box = null; if (!o.truck) { const big = D.things.find(t => t.id === 'big'), sure = r => ['fits', 'tight', 'likely'].includes(r.state) && !r.fold; for (let n = 1; n < 13 && n * 26.5 * 16.5 * 12 / 1728 <= (o.v.cargo || 99) * (k.type === 'Sedan' ? .62 : .45); n++) { const r = Load.judge(k, [[big, n]], 2, 0, D.G); if (!sure(r)) break; packs.push(r.put); box = r.box; } box ||= Load.judge(k, [], 2, 0, D.G).box; } else box = Load.judge(k, [], 2, 0, D.G).box; if (bed) box = { ...box, L: bed };
      const { parts, view, say } = X.sheet(shape, is, o.m, o.near ? [] : packs, box, { n: shots, few }), { canvas, at } = X.lay(parts), b = await new Promise(r => canvas.toBlob(r, 'image/webp', q)); S.gl?.dispose?.(); S.gl?.forceContextLoss?.();
      return { view: { at, ...view, ...(bed && { bedLen: bed }), line }, say, size: [canvas.width, canvas.height], data: await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }) };
    }, { o, W, H, K, is: IS[o.id], shots: SHOTS, few: FEW, q: Q, bed, only: !!process.env.LINES });
    if (r.line) { all.bodies[o.key].line = r.line; save(); console.log(o.key, r.line.length / 2, 'corners'); continue; }
    writeFileSync(`${out}/${o.key}.webp`, Buffer.from(r.data.split(',')[1], 'base64')); all.bodies[o.key] = { ...r.view, clear: o.m.clear }; save(); console.log(o.key, `${((Date.now() - t) / 1000).toFixed(0)} s`, `${Math.round(r.data.length * .75 / 1024)} KB`, r.size.join('x'), JSON.stringify(r.say), r.view.bags ?? '');
  }
  await browser.close();
}
await Promise.all(Array.from({ length: +many }, studio));
