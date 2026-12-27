// Two cars from the side at their real length, height and wheelbase, with the part in question lit. One outline per body type.
const Duel = (() => {
  const RATIO = { SUV: .585, Sedan: .585, Truck: .63 }, NOSE = { SUV: .185, Sedan: .19, Truck: .165 }, WHEEL = { SUV: 13.8, Sedan: 13, Truck: 16 };
  // Points are shares of the length from the nose and of the height from the ground.
  const BODY = {
    SUV: ['M.01 .2L.01 .48Q.02 .57 .1 .6L.27 .65L.38 .95Q.42 1 .5 1L.84 .97Q.89 .96 .93 .8L.97 .62Q1 .55 .995 .25L.98 .18', 'M.31 .66L.4 .91L.58 .93L.58 .66ZM.6 .66L.6 .93L.84 .9L.9 .68Z'],
    Sedan: ['M.01 .2L.01 .45Q.02 .55 .1 .58L.29 .65L.42 .94Q.46 1 .54 1L.62 .99Q.69 .97 .75 .88L.86 .7L.97 .68Q1 .64 .995 .3L.98 .2', 'M.34 .67L.44 .91L.56 .93L.56 .67ZM.58 .67L.58 .93L.64 .92L.76 .72L.78 .68Z'],
    Truck: ['M.01 .24L.01 .52Q.015 .6 .08 .62L.25 .65L.33 .95Q.35 1 .4 1L.57 1Q.6 .99 .605 .95L.62 .65L.99 .65L.995 .3L.98 .25', 'M.28 .67L.345 .92L.445 .93L.445 .67ZM.46 .67L.46 .93L.58 .93L.595 .67Z'],
  };
  const ZONE = {
    SUV: { hood: [.03, .27, .3, .6], back: [.52, .72, .3, .9], trunk: [.74, .96, .32, .88], hitch: [.95, 1.02, .2, .34] },
    Sedan: { hood: [.03, .29, .3, .58], back: [.52, .72, .3, .88], trunk: [.79, .97, .3, .67], hitch: [.95, 1.02, .2, .34] },
    Truck: { hood: [.03, .25, .32, .62], back: [.45, .6, .32, .92], trunk: [.63, .98, .36, .64], hitch: [.96, 1.03, .22, .36] },
  };
  const n = v => +v.toFixed(1);
  function car(c, x, y, s, tone, part) {
    const L = c.len * s, H = c.hgt * s, r = WHEEL[c.type] * s, a = x + NOSE[c.type] * L, b = a + (c.wb || c.len * RATIO[c.type]) * s, X = f => n(x + f * L), Y = f => n(y - f * H), put = d => d.replace(/([MLQ ])(-?[\d.]+) ([\d.]+)/g, (_, k, p, q) => `${k}${X(+p)} ${Y(+q)}`), low = c.type === 'Truck' ? .24 : .18;
    const arch = w => `L${n(w + r * 1.15)} ${Y(low)}A${n(r * 1.15)} ${n(r * 1.15)} 0 0 0 ${n(w - r * 1.15)} ${Y(low)}`, [shell, glass] = BODY[c.type], z = ZONE[c.type][part], gap = (c.clearance ?? c.clear) * s;
    const wheel = w => `<circle class="tire" cx="${n(w)}" cy="${n(y - r)}" r="${n(r)}"/><circle class="rim" cx="${n(w)}" cy="${n(y - r)}" r="${n(r * .45)}"/>`;
    return `<g class="${tone}"><path class="shell" d="${put(shell)}${arch(b)}${arch(a)}Z"/><path class="glass" d="${put(glass)}"/>${part === 'size' ? '' : part === 'under' && gap ? `<rect class="zone" x="${n(a + r * 1.2)}" y="${n(y - gap)}" width="${n(b - a - r * 2.4)}" height="${n(gap)}"/>` : z ? `<rect class="zone" x="${X(z[0])}" y="${Y(z[3])}" width="${n((z[1] - z[0]) * L)}" height="${n((z[3] - z[2]) * H)}" rx="5"/>` : ''}${wheel(a)}${wheel(b)}<path class="floor" d="M${n(x)} ${n(y)}H${n(x + L)}"/></g>`;
  }
  // Stacked on a phone, nose to tail when there is room. Both cars always share one scale.
  function draw(svg, a, b, part, say) {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return; const wide = W > H * 2.4, gap = 60;
    const s = wide ? Math.min((W - gap) / (a.len + b.len), (H - 44) / Math.max(a.hgt, b.hgt)) : Math.min(W / Math.max(a.len, b.len), (H - 74) / (a.hgt + b.hgt)), floor = H - 30, x = wide ? (W - (a.len + b.len) * s - gap) / 2 : (W - Math.max(a.len, b.len) * s) / 2, x2 = wide ? x + a.len * s + gap : x, y = wide ? floor : floor - b.hgt * s - 40;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = car(a, x, y, s, 'one', part) + car(b, x2, floor, s, 'two', part) + `<text class="one" x="${n(x)}" y="${n(y + 21)}">${say(a)}</text><text class="two" x="${n(x2)}" y="${n(floor + 21)}">${say(b)}</text>`;
  }
  return { draw };
})();
