// The end picture of every crash test of every car, cut to what counts, for "Safety" on the page with all cars (tools/wall.mjs, js/cars.js).
// It opens the car's own page and lets js/crash.js draw the test there, so the wall and the page always show the same crash. A test without a result gets no picture.
// Writes pictures/crash/small/<test>/<car>.webp. Run it again after tools/see-crash.mjs, and after a result has changed.
// Needs Playwright and a running copy of the site. Usage: npx serve . &   then   node tools/see-wall.mjs http://localhost:3000/ [how many at once] [only these cars, by id]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { TESTS } from './crash.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), top = new URL('../', import.meta.url), json = f => JSON.parse(readFileSync(new URL(f, top), 'utf8'));
const [, , site, many = 3, ...only] = process.argv, VIEW = json('data/crash-view.json'), DATA = json('data/crash.json'), CRASH = DATA.cars || DATA, out = process.env.OUT || new URL('pictures/crash/small/', top).pathname, [W, H] = [720, 480], Q = +process.env.Q || .74;
const ids = Object.keys(VIEW).filter(id => CRASH[id] && (!only.length || only.includes(id))), tests = (process.env.TESTS || TESTS.map(t => t.key).join()).split(',');

// Which part of the picture shows, as left, top and width in its own points, three wide and two high. The people keep one place on the wall, whatever car they sit in.
function piece(id, test) {
  const D = VIEW[id], e = D.eye, nose = -D.size[0] / 2, P = (x, y, z) => { const d = e[8] * x + e[9] * y + e[10] * z + 1; return [(e[0] * x + e[1] * y + e[2] * z + e[3]) / d, (e[4] * x + e[5] * y + e[6] * z + e[7]) / d]; }, S = D.spots[test === 'side' ? 'side' : 'front'], mid = (a, b) => (a + b) / 2, at = (x, y, w, up) => [x - w / 2, y - up * w * 2 / 3, w], heads = Math.min(S.back.head[1], S.driver.head[1]);
  if (test === 'front' || test === 'side') return at(mid(S.driver.feet[0], S.back.belt[0]) + 27, heads, 720, .17);
  if (test === 'belts') return at(mid(S.driver.feet[0], S.back.belt[0]) + 45, heads - 20, 720, .17);
  if (test === 'corner') { const who = S.rider || S.driver; return at(who.feet[0] - 10, who.head[1], 760, .2); }
  if (test === 'child') { const s = D.child.strap; return at(mid(s[0][0], D.child.low[1][0]) + 10, s[0][1] - 40, 560, .2); }
  // The road in front of the car, with who or what stands on it, and the car's front
  const right = P(nose + .3, .6, 0)[0] + 130; if (test === 'cars') { const w = 1500; return [right - w, P(nose - 1.9, .6, 0)[1] - .5 * w * 2 / 3, w]; }
  const [x, z] = test === 'people' ? [nose - 1.9, 0] : [nose - 2.9, -1.45], head = P(x, 1.8, z), left = head[0] - 170, w = Math.max(1150, right - left); return [right - w, head[1] - .07 * w * 2 / 3, w];
}
const LOOK = `#safety .a-see{position:fixed!important;inset:0 auto auto 0;z-index:99;width:${W}px!important;height:${H}px!important;margin:0!important;--over:0px!important;--under:0px!important;background:#0b0c0d}#safety .a-see,#safety .a-see canvas{-webkit-mask:none!important;mask:none!important}#safety .a-see canvas{position:absolute;inset:0;width:100%;height:100%}.a-marks,.a-play,.a-speed{display:none!important}`;
let done = 0, size = 0; const left = [...ids];
await Promise.all(Array.from({ length: Math.min(+many, ids.length) }, async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1500, height: 900 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', e => console.log('BAD', e.message)); let id;
  while ((id = left.shift())) {
    await p.goto('about:blank'); await p.goto(`${site.replace(/\/?$/, '/')}cars/${id}/#safety`); await p.waitForFunction(() => { const s = document.querySelector('#safety .a-see'); return s?.stage && s.classList.contains('live'); }, null, { timeout: 60000 }); await p.addStyleTag({ content: LOOK });
    for (const t of TESTS) { if (!tests.includes(t.key) || !CRASH[id].ratings?.[t.of]) continue; const [x, y, w] = piece(id, t.key);
      const url = await p.evaluate(async ({ key, box, Q, W, H }) => { const see = document.querySelector('#safety .a-see'), s = see.stage; await s.show(key, false); s.seek(s.end, box); const o = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = o.getContext('2d'); g.fillStyle = '#0b0c0d'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighten'; g.drawImage(see.querySelector('canvas'), 0, 0, W, H); return o.toDataURL('image/webp', Q); }, { key: t.key, box: [x, y, x + w, y + w * 2 / 3], Q, W, H });
      const data = Buffer.from(url.split(',')[1], 'base64'); mkdirSync(`${out}${t.key}`, { recursive: true }); writeFileSync(`${out}${t.key}/${id}.webp`, data); done++; size += data.length; }
  }
  await b.close();
}));
console.log(`${ids.length} cars, ${done} pictures, ${Math.round(size / 1024)} KB`);
