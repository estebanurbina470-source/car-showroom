// Draws what "How safe is it?" needs for each car: the test dummies, the airbags, a child seat, and the car's front and side as a crash leaves them (tools/see-through/people.js and crash.js).
// Writes pictures/crash/<car>.webp, one sheet of pieces that the page lays over the dark car of pictures/works/, and data/crash-view.json, which says where each piece stands on the sheet and in the picture, where the camera is and where the parts of each dummy are.
// Needs Playwright, tools/import-crash.mjs before it, and a running copy of the site. Usage: npx serve . &   then   node tools/see-crash.mjs http://localhost:3000/ [how many at once] [only these cars, by id]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { IS, wrong } from './machines.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), top = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, top), 'utf8'), CARS = JSON.parse(read('data/cars.json')), CRASH = JSON.parse(read('data/crash.json')).cars;
const [, , site, many = 2, ...only] = process.argv, SIZE = [1680, 1000], SHOTS = +process.env.SHOTS || 12, FEW = +process.env.FEW || 6, Q = +process.env.Q || .82, file = 'data/crash-view.json', all = existsSync(new URL(file, top)) ? JSON.parse(read(file)) : {};
// A car that has not been tested gets no picture: we don't show a crash that nobody made.
const todo = (CARS.cars || CARS).filter(c => CRASH[c.id]?.parts && (!only.length || only.includes(c.id))), save = () => writeFileSync(new URL(file, top), JSON.stringify(Object.fromEntries(Object.entries(all).sort())).replace(/("[a-z0-9-]+":\{"tall")/g, '\n$1') + '\n');
for (const c of todo) { const w = wrong(c, IS[c.id]); if (w.length) { console.error(`${c.id}: ${w.join(', ')}. Its line in tools/machines.mjs needs a look.`); process.exitCode = 1; } } if (process.exitCode) process.exit();
// The parts of the dummies that did less than well are pieces of their own, so that the page can paint them.
const less = d => Object.entries(d || {}).filter(([g, v]) => v !== 'G' && g !== 'cushion').map(([g]) => (g === 'hips' ? 'legs' : g)), wants = ({ parts: p }) => { const far = p.corner?.decides === 'passenger side', c = p.corner?.[far ? 'passenger side' : 'driver side']; return { far, bad: { front: { driver: [...new Set([...less(p.front?.driver), ...less(c?.driver)])], back: less(p.front?.back), rider: less(c?.passenger) }, side: { driver: less(p.side?.driver), back: less(p.side?.back) } } }; };
mkdirSync(new URL('pictures/crash/', top), { recursive: true });
// Each of them has a browser of its own: pages of one browser wait for the same drawing process.
async function studio() {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.CHROME && { executablePath: process.env.CHROME }) }), page = await browser.newPage({ viewport: { width: 800, height: 600 } }); page.setDefaultTimeout(6e5); page.on('pageerror', e => console.error(e.message)); page.on('console', m => m.type() === 'error' && console.error(m.text())); await page.goto(new URL('fit/index.html', site).href);
  await page.addScriptTag({ content: ['draw', 'people', 'dark', 'crash'].map(f => read(`tools/see-through/${f}.js`)).join('\n').replace('const See =', 'var See =') });
  await page.evaluate(async ([w, h]) => { window.studio = await See.dark('../pictures/things.json', w, h); window.shapes = Object.fromEntries(JSON.parse(document.getElementById('data').textContent).cars.map(c => [c.id, c.shape])); }, SIZE);
  for (let c; (c = todo.shift());) {
    const t = Date.now(), is = { ...IS[c.id], ...(c.clear && c.type !== 'Truck' && { gap: +(c.clear * .0254).toFixed(3) }) }, { data, ...o } = await page.evaluate(async ([id, is, wants, n, few, q]) => { studio.inner.build(shapes[id], is); const { canvas, base, ...o } = See.crash(studio).sheet(wants, n, few), b = await new Promise(r => canvas.toBlob(r, 'image/webp', q)); return { ...o, data: await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }) }; }, [c.id, is, wants(CRASH[c.id]), SHOTS, FEW, Q]);
    writeFileSync(new URL(`pictures/crash/${c.id}.webp`, top), Buffer.from(data.split(',')[1], 'base64')); all[c.id] = o; save(); console.log(c.id, `${((Date.now() - t) / 1000).toFixed(0)} s`, `${Math.round(data.length * .75 / 1024)} KB`, `${SIZE[0]}x${o.tall}`, `${Object.keys(o.at).length} pieces`);
  }
  await browser.close();
}
await Promise.all(Array.from({ length: +many }, studio));
