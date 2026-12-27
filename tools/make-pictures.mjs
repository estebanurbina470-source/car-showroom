// Takes the pictures for fact pages and shared links from the 3D showroom. Needs Playwright and a running copy of the site.
// Usage: npx serve . &   then   node tools/make-pictures.mjs http://localhost:3000/ [part] [parts]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), top = new URL('../', import.meta.url), load = f => JSON.parse(readFileSync(new URL(f, top), 'utf8'));
const [, , site, part = 0, parts = 1] = process.argv, cars = load('data/cars.json').map(c => c.id), pairs = load('data/pairs.json').filter(p => p.every(i => cars.includes(i)));
for (const d of ['hero', 'share']) mkdirSync(new URL(`pictures/${d}/`, top), { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.CHROME && { executablePath: process.env.CHROME }) }), page = await browser.newPage({ viewport: { width: 900, height: 700 }, reducedMotion: 'reduce' });
await page.goto(site); await page.addStyleTag({ content: '.hall{height:180px!important;min-height:0!important}' }); await page.waitForFunction(() => window.carSite?.ready([])); // A low hall draws faster, and the pictures have their own size.
const save = (path, data) => writeFileSync(new URL(path, top), Buffer.from(data.split(',')[1], 'base64'));
// Neighbours in a matchup get different paint.
const paint = {}; for (const c of cars) { const used = pairs.filter(p => p.includes(c)).flat().map(o => paint[o]), order = [3, 4, 0, 5, 1], from = cars.indexOf(c) % 5; paint[c] = [...order.slice(from), ...order.slice(0, from)].find(k => !used.includes(k)) ?? 0; }
for (const ids of [...cars.map(c => [c]), ...pairs].filter((_, i) => i % parts === +part)) {
  await page.evaluate(([i, p]) => window.carSite.show(i, p), [ids, paint]); await page.waitForTimeout(400); await page.waitForFunction(i => window.carSite.ready(i), ids);
  save(`pictures/share/${ids.join('-vs-')}.jpg`, await page.evaluate(async i => (await window.carSite.picture(i)).toDataURL('image/jpeg', .84), ids));
  if (ids.length === 1) save(`pictures/hero/${ids[0]}.jpg`, await page.evaluate(i => window.carSite.still(i, .72, .11, 1600, 800).toDataURL('image/jpeg', .82), ids[0]));
}
await browser.close();
