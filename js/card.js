// Draws the picture that goes with a shared link: the cars at the same scale and what sets them apart. 1200 by 630.
const ShareCard = {
  draw(canvas, cars, { gaps, still, site = '', accent = '#9deeff' }) {
    const x = canvas.getContext('2d'), W = canvas.width, H = canvas.height, n = cars.length, w = W / n, solo = n === 1, longest = Math.max(...cars.map(c => c.len)), F = Facts;
    const font = (size, weight = 400, wide = 'normal') => { x.font = `${weight} ${size}px Saira, "Arial Narrow", sans-serif`; try { x.fontStretch = wide; } catch {} };
    const text = (s, at, y, size, weight, color, max, wide) => { do { font(size, weight, wide); size -= 1; } while (x.measureText(s).width > max && size > 12); x.fillStyle = color; x.fillText(s, at, y); };
    x.fillStyle = '#06080b'; x.fillRect(0, 0, W, H); const ph = solo ? H : 372;
    cars.forEach((c, i) => {
      const pw = solo ? 760 : Math.ceil(w), px = solo ? W - pw : Math.floor(i * w); x.drawImage(still(c, pw, ph, c.len / longest), px, 0);
      if (!solo) { const g = x.createLinearGradient(0, ph - 90, 0, ph); g.addColorStop(0, '#06080b00'); g.addColorStop(1, '#06080b'); x.fillStyle = g; x.fillRect(px, ph - 90, pw, 91); }
    });
    if (solo) { const g = x.createLinearGradient(W - 760, 0, W - 480, 0); g.addColorStop(0, '#06080b'); g.addColorStop(1, '#06080b00'); x.fillStyle = g; x.fillRect(W - 761, 0, 290, H); }
    cars.forEach((c, i) => {
      const L = i * w + (solo ? 56 : 36), max = solo ? 560 : w - 60, { good } = gaps[i];
      if (solo) {
        text(c.make, L, 130, 40, 500, '#9fb1bb', max); text(c.model, L, 200, 78, 600, '#eef7fa', max, 'expanded'); text(F.usd(c.price), L, 300, 64, 500, accent, max, 'expanded'); text(`${c.year} ${c.trim}`, L, 340, 24, 400, '#9fb1bb', 420);
        [`${c.hp} hp`, c.range ? `${c.range} mile range` : c.mpg ? `${c.mpg} mpg combined` : null, `${c.seats} seats`].filter(Boolean).forEach((s, k) => text(s, L, 410 + k * 44, 32, 500, '#eef7fa', max));
      } else {
        text(F.name(c), L, 412, 42, 600, '#eef7fa', max, 'expanded'); text(F.usd(c.price), L, 456, 32, 500, '#9fb1bb', max);
        good.slice(0, 2).forEach((g, k) => text(`${g[0]} ${g[1]}`, L, 506 + k * 36, 26, 500, accent, max)); if (!good.length) text(`${c.hp} hp, ${c.seats} seats`, L, 506, 26, 500, '#eef7fa', max);
      }
    });
    text(site, solo ? 56 : 36, H - 30, 22, 600, '#9fb1bb', 400, 'expanded');
  },
};
