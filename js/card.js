// Draws the picture that goes with a shared link: the cars at the same scale, with what sets them apart. 1200 by 630.
const ShareCard = {
  draw(canvas, cars, { gaps, still, site = '', logo }) {
    const x = canvas.getContext('2d'), W = canvas.width, H = canvas.height, n = cars.length, w = W / n, solo = n === 1, longest = Math.max(...cars.map(c => c.len)), F = Facts, BG = '#0b0c0c', SOFT = '#b4bcb9', GO = '#3fd0a0';
    const font = (size, weight) => { x.font = `${weight} ${size}px Overpass, "Trebuchet MS", Arial, sans-serif`; x.letterSpacing = size > 40 ? '-0.03em' : '0px'; };
    const text = (s, at, y, size, weight, color, max, align = 'left') => { do { font(size, weight); size -= 1; } while (x.measureText(s).width > max && size > 12); x.textAlign = align; x.fillStyle = color; x.fillText(s, at, y); };
    x.fillStyle = BG; x.fillRect(0, 0, W, H); const ph = solo ? H : 350;
    cars.forEach((c, i) => {
      const pw = solo ? 780 : Math.ceil(w), px = solo ? W - pw : Math.floor(i * w); x.drawImage(still(c, pw, ph, c.len / longest), px, 0);
      if (!solo) { const g = x.createLinearGradient(0, ph - 70, 0, ph); g.addColorStop(0, BG + '00'); g.addColorStop(1, BG); x.fillStyle = g; x.fillRect(px, ph - 70, pw, 71); if (i) { x.fillStyle = BG; x.fillRect(px - 2, 0, 4, ph); } }
    });
    if (solo) { const g = x.createLinearGradient(W - 780, 0, W - 500, 0); g.addColorStop(0, BG); g.addColorStop(1, BG + '00'); x.fillStyle = g; x.fillRect(W - 781, 0, 290, H); }
    cars.forEach((c, i) => {
      const L = i * w + (solo ? 56 : 36), max = solo ? 560 : w - 60, good = gaps[i].good;
      if (solo) {
        text(c.make, L, 104, 38, 700, SOFT, max); text(c.model, L, 172, 76, 800, '#fff', max); text(`${c.year} ${c.trim}`, L, 210, 23, 600, SOFT, 420);
        [F.usd(c.price), `${c.hp} horsepower`, c.range ? `${c.range} miles of range` : c.mpg ? `${c.mpg} mpg combined` : `${c.seats} seats`, c.legR ? `${c.legR} in of rear legroom` : ''].filter(Boolean).forEach((t, k) => text(t, L, 284 + k * 46, 33, 700, k ? '#fff' : GO, 440));
      } else {
        text(F.name(c), L, 394, 42, 800, '#fff', max); text(F.usd(c.price), L, 434, 30, 700, SOFT, max);
        good.slice(0, 2).forEach((g, k) => text(`${g[0]} ${g[1]}`, L, 480 + k * 36, 26, 700, GO, max)); if (!good.length) text(`${c.hp} hp, ${c.seats} seats`, L, 480, 26, 700, '#fff', max);
      }
    });
    const at = solo ? 56 : 36; if (logo) x.drawImage(logo, at - 6, H - 76, 249, 56); else text(site, at, H - 32, 32, 800, '#fff', 400);
  },
};
