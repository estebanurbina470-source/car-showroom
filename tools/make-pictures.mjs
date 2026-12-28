// Takes the pictures for shared links from the 3D showroom. Needs Playwright and a running copy of the site.
// Usage: npx serve . &   then   node tools/make-pictures.mjs http://localhost:3000/ [part] [parts] [only these cars, by id]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), top = new URL('../', import.meta.url), load = f => JSON.parse(readFileSync(new URL(f, top), 'utf8'));
const [, , site, part = 0, parts = 1, ...only] = process.argv, cars = load('data/cars.json').map(c => c.id), pairs = load('data/pairs.json').filter(p => p.every(i => cars.includes(i)));
mkdirSync(new URL('pictures/share/', top), { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.CHROME && { executablePath: process.env.CHROME }) }), page = await browser.newPage({ viewport: { width: 900, height: 700 }, reducedMotion: 'reduce' });
await page.goto(new URL('showroom.html', site).href); await page.addStyleTag({ content: '.hall{height:180px!important;min-height:0!important}' }); await page.waitForFunction(() => window.carSite?.ready([])); // A low hall draws faster, and the pictures have their own size.
const save = (path, data) => writeFileSync(new URL(path, top), Buffer.from(data.split(',')[1], 'base64'));
// Each car wears the paint of its picture on the front page.
for (const ids of [...cars.map(c => [c]), ...pairs].filter(p => !only.length || p.some(id => only.includes(id))).filter((_, i) => i % parts === +part)) {
  await page.evaluate(i => window.carSite.show(i), ids); await page.waitForTimeout(400); await page.waitForFunction(i => window.carSite.ready(i), ids);
  save(`pictures/share/${ids.join('-vs-')}.jpg`, await page.evaluate(async i => (await window.carSite.picture(i)).toDataURL('image/jpeg', .84), ids));
}
await browser.close();
