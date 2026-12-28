// Our drawings of the cars from above, in any paint. Each comes as one sheet with four pictures under each other: the car without its paint, how much paint lies where, and the same two with the roof off.
// The page mixes them in the paint on show, so one small file does for every color a car comes in.
globalThis.Coat = (() => {
  const sheets = new Map(), made = new Map(), KEEP = 12;
  const sheet = id => { if (!sheets.has(id)) sheets.set(id, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { sheets.delete(id); no(new Error(`No sheet for ${id}`)); }; i.src = `pictures/top/${id}-paint.webp`; })); return sheets.get(id); };
  // Light paints keep a little room below white, so the curves of the car still show.
  const tone = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), k = Math.min(1.1, 242 / Math.max(...c)); return `rgb(${c.map(v => Math.round(v * k))})`; };
  // `lid` is the roof in another color: [hex, left, top, right, bottom], in parts of the picture.
  function mix(img, row, hex, lid) {
    const w = img.naturalWidth, h = img.naturalHeight / 4, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), put = k => g.drawImage(img, 0, k * h, w, h, 0, 0, w, h), fill = (color, draw) => { g.fillStyle = color; g.beginPath(); draw(); g.fill('evenodd'); };
    const roof = () => g.roundRect ? g.roundRect(lid[1] * w, lid[2] * h, (lid[3] - lid[1]) * w, (lid[4] - lid[2]) * h, h * .06) : g.rect(lid[1] * w, lid[2] * h, (lid[3] - lid[1]) * w, (lid[4] - lid[2]) * h);
    put(row + 1); g.globalCompositeOperation = 'multiply'; fill(tone(hex), () => { g.rect(0, 0, w, h); if (lid) roof(); }); if (lid) fill(tone(lid[0]), roof);
    g.globalCompositeOperation = 'lighter'; put(row); g.globalCompositeOperation = 'destination-in'; put(row);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(URL.createObjectURL(b)) : no(new Error('No picture')), 'image/png'));
  }
  // The car closed and without its roof, as addresses for pictures.
  function of(id, hex, lid) {
    const key = [id, hex, lid].join(); let m = made.get(key); if (m) { made.delete(key); made.set(key, m); return m.work; }
    m = {}; made.set(key, m); m.work = sheet(id).then(async img => { const [src, open] = await Promise.all([mix(img, 0, hex, lid), mix(img, 2, hex)]); return m.got = { src, open }; }); m.work.catch(() => made.delete(key));
    for (const [k, o] of made) { if (made.size <= KEEP) break; if (o.got) { made.delete(k); Object.values(o.got).forEach(u => URL.revokeObjectURL(u)); } }
    return m.work;
  }
  // What is ready now, or nothing while it's being mixed.
  const now = (id, hex, lid) => made.get([id, hex, lid].join())?.got || null;
  // The newest one of this car that is ready, whatever its paint.
  const last = id => [...made].reverse().find(([k, o]) => o.got && k.startsWith(id + ','))?.[1].got || null;
  return { of, now, last };
})();
