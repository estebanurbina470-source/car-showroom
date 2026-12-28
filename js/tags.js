// Dots on the car, one for each thing the trim adds. One name shows at a time: the most important one, until someone points at another dot or at its row in the list.
globalThis.Tags = (() => {
  // Dots that share a place move aside, just far enough to be told apart.
  function apart(l, gap, W, H) {
    const p = l.map(([x, y], i) => [x + Math.cos(i * 2.4) * .5, y + Math.sin(i * 2.4) * .5]), keep = (v, max) => Math.max(18, Math.min(max - 18, v));
    for (let n = 0; n < 60; n++) for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++) { const x = p[b][0] - p[a][0], y = p[b][1] - p[a][1], d = Math.hypot(x, y) || 1, m = (gap - d) / 2 / d; if (m > 0) { p[a][0] -= x * m; p[a][1] -= y * m; p[b][0] += x * m; p[b][1] += y * m; } }
    return p.map(([x, y]) => [keep(x, W), keep(y, H)]);
  }
  // items, the most important first: { key, icon, text, tap, off }. where: (key) => [x, y] in pixels. `off` ones aren't in the open list, so they stand back.
  function open(root, { calm }) {
    let items = [];
    const show = i => { for (const n of root.children) n.classList.toggle('on', +n.dataset.i === i); };
    function draw(list, where, fresh) {
      items = list; root.hidden = !list.length; const W = root.clientWidth, H = root.clientHeight; if (!list.length || !W) return root.replaceChildren();
      const at = apart(list.map(o => where(o.key)), W < 620 ? 32 : 28, W, H);
      root.innerHTML = list.map((o, i) => `<button type="button" class="pip" data-i="${i}"${o.off ? ' data-off' : ''}${o.tap ? ` data-feat="${o.tap}"` : ''} style="left:${at[i][0].toFixed(1)}px;top:${at[i][1].toFixed(1)}px"><i></i><b>${o.icon}<span>${o.text}</span></b></button>`).join('');
      // The name stands over its dot, or under it near the top, and never leaves the picture.
      [...root.children].forEach((e, i) => { const n = e.lastElementChild, w = n.offsetWidth / 2, [x, y] = at[i]; n.style.setProperty('--dx', `${(Math.max(w + 10, Math.min(W - w - 10, x)) - x).toFixed(1)}px`); if (y < n.offsetHeight + 34) n.classList.add('down'); });
      show(0); if (fresh && !calm.matches) [...root.children].forEach((e, i) => e.animate([{ opacity: 0, scale: .4 }, { opacity: 1, scale: 1 }], { duration: 320, delay: fresh + i * 40, fill: 'backwards', easing: 'cubic-bezier(.23,1,.32,1)' }));
    }
    const point = e => { const i = e.target.closest('.pip')?.dataset.i; if (i != null) show(+i); };
    root.addEventListener('pointerover', point); root.addEventListener('focusin', point);
    return { draw, point: name => { const i = items.findIndex(o => o.name === name); if (i >= 0) show(i); }, get items() { return items; } };
  }
  return { open };
})();
