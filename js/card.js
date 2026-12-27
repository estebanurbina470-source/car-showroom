// Draws the picture that goes with a shared link: the cars at the same scale, each with its road sign, and what sets them apart. 1200 by 630.
const ShareCard = {
  draw(canvas, cars, { gaps, still, miles, site = '', logo }) {
    const x = canvas.getContext('2d'), W = canvas.width, H = canvas.height, n = cars.length, w = W / n, solo = n === 1, longest = Math.max(...cars.map(c => c.len)), F = Facts, BG = '#0b0c0c', SOFT = '#b4bcb9', GO = '#3fd0a0';
    const font = (size, weight) => { x.font = `${weight} ${size}px Overpass, "Trebuchet MS", Arial, sans-serif`; x.letterSpacing = size > 40 ? '-0.03em' : '0px'; };
    const text = (s, at, y, size, weight, color, max, align = 'left') => { do { font(size, weight); size -= 1; } while (x.measureText(s).width > max && size > 12); x.textAlign = align; x.fillStyle = color; x.fillText(s, at, y); };
    const box = (l, t, bw, bh, r, fill) => { x.beginPath(); x.roundRect(l, t, bw, bh, r); if (fill) { x.fillStyle = fill; x.fill(); } else { x.strokeStyle = '#fff'; x.stroke(); } };
    // The sign keeps its shape at any size: k is 1 for a pair and larger for a single car.
    const sign = (l, t, k, s) => { const bw = 190 * k, bh = 124 * k; box(l, t, bw, bh, 20 * k, '#0b7f5e'); x.lineWidth = 4 * k; box(l + 7 * k, t + 7 * k, bw - 14 * k, bh - 14 * k, 14 * k); text(s, l + bw / 2, t + 77 * k, 68 * k, 800, '#fff', bw - 34 * k, 'center'); text('a mile', l + bw / 2, t + 104 * k, 23 * k, 700, '#fff', bw - 30 * k, 'center'); };
    x.fillStyle = BG; x.fillRect(0, 0, W, H); const ph = solo ? H : 380;
    cars.forEach((c, i) => {
      const pw = solo ? 780 : Math.ceil(w), px = solo ? W - pw : Math.floor(i * w); x.drawImage(still(c, pw, ph, c.len / longest), px, 0);
      if (!solo) { const g = x.createLinearGradient(0, ph - 70, 0, ph); g.addColorStop(0, BG + '00'); g.addColorStop(1, BG); x.fillStyle = g; x.fillRect(px, ph - 70, pw, 71); if (i) { x.fillStyle = BG; x.fillRect(px - 2, 0, 4, ph); } }
    });
    if (solo) { const g = x.createLinearGradient(W - 780, 0, W - 500, 0); g.addColorStop(0, BG); g.addColorStop(1, BG + '00'); x.fillStyle = g; x.fillRect(W - 781, 0, 290, H); }
    cars.forEach((c, i) => {
      const L = i * w + (solo ? 56 : 36), max = solo ? 560 : w - 60, m = miles[i], good = gaps[i].good;
      if (solo) {
        text(c.make, L, 104, 38, 700, SOFT, max); text(c.model, L, 172, 76, 800, '#fff', max); text(`${c.year} ${c.trim}`, L, 210, 23, 600, SOFT, 420);
        if (m) sign(L, 246, 1.5, m.text); text([F.usd(c.price), `${c.hp} hp`, `${c.seats} seats`].join(', '), L, m ? 484 : 300, 29, 700, '#fff', 440);
      } else {
        if (m) sign(L - 8, 22, n > 2 ? .82 : .95, m.text); text(F.name(c), L, 424, 42, 800, '#fff', max); text(F.usd(c.price), L, 464, 30, 700, SOFT, max);
        good.slice(0, 2).forEach((g, k) => text(`${g[0]} ${g[1]}`, L, 508 + k * 34, 25, 700, GO, max)); if (!good.length) text(`${c.hp} hp, ${c.seats} seats`, L, 508, 25, 700, '#fff', max);
      }
    });
    const at = solo ? 56 : 36; if (logo) x.drawImage(logo, at, H - 66, 44, 44); text(site, at + (logo ? 54 : 0), H - 32, 32, 800, '#fff', 400);
  },
};
