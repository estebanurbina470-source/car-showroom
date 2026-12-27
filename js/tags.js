// Names written around the car, each with a thin line to its place on it. They stand in two rows, above and below, in the order of their places, so the lines don't cross.
globalThis.Tags = (() => {
  const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
  // Puts a row of names next to each other, each as near as possible to where it would like to be. l: { want, w }; gives back where each one starts.
  function row(l, from, to, gap) {
    let groups = l.map((o, i) => ({ list: [i], w: o.w, at: o.want }));
    const keep = g => { g.at = Math.min(to - g.w, Math.max(from, g.at)); }; groups.forEach(keep);
    for (let i = 0; i < groups.length - 1;) {
      const a = groups[i], b = groups[i + 1]; if (a.at + a.w + gap <= b.at) { i++; continue; }
      const m = { list: [...a.list, ...b.list], w: a.w + gap + b.w }; let x = 0; m.at = mean(m.list.map(k => { const s = l[k].want - x; x += l[k].w + gap; return s; })); keep(m); groups.splice(i, 2, m); if (i) i--;
    }
    const out = []; for (const g of groups) { let x = g.at; for (const k of g.list) { out[k] = x; x += l[k].w + gap; } } return out;
  }
  // items: { key, icon, text, tap }. where: (key) => [x, y] in pixels, `mid` the height of the car's middle line.
  function open(root, { calm }) {
    root.innerHTML = '<svg aria-hidden="true"></svg><div></div>'; const [svg, box] = root.children; let items = [];
    function draw(list, where, fresh) {
      items = list; const W = root.clientWidth, H = root.clientHeight, small = W < 620; root.hidden = !list.length; if (!list.length || !W) return;
      box.innerHTML = list.map((o, i) => { const tag = o.tap ? 'button' : 'span'; return `<${tag} ${o.tap ? `type="button" data-feat="${o.tap}"` : ''} class="named" data-i="${i}"${small && !o.tap ? ` aria-hidden="true"` : ''}>${o.icon}<b>${o.text}</b></${tag}>`; }).join('');
      const els = [...box.children], spots = list.map(o => where(o.key)), mid = H / 2, order = list.map((_, i) => i).sort((a, b) => spots[a][0] - spots[b][0]), up = [], down = [];
      // A place on the far side of the car is named above it, one on the near side below it; whatever is in the middle goes where there is room.
      for (const i of order) { const y = spots[i][1] - mid; if (Math.abs(y) > H * .02) (y < 0 ? up : down).push(i); } for (const i of order) if (!up.includes(i) && !down.includes(i)) (up.length <= down.length ? up : down).push(i);
      const lean = i => Math.abs(spots[i][1] - mid), even = (a, b) => { while (a.length > b.length + 1) { const i = [...a].sort((p, q) => lean(p) - lean(q))[0]; a.splice(a.indexOf(i), 1); b.push(i); } }; even(up, down); even(down, up);
      const lines = [], tall = l => Math.max(0, ...l.map(i => els[i].offsetHeight));
      for (const [l, top] of [[up, true], [down, false]]) {
        l.sort((a, b) => spots[a][0] - spots[b][0]); if (!l.length) continue; const pad = small ? 4 : 16, gap = small ? 2 : 10, room = (W - 2 * pad - gap * (l.length - 1)) / Math.max(1, l.length); if (!small) l.forEach(i => { els[i].style.maxWidth = Math.max(76, Math.min(172, room)) + 'px'; });
        const high = tall(l), edge = top ? (small ? 50 : 18 + high) : H - (small ? 50 : 20 + high), foot = small ? e => e.offsetWidth / 2 : () => 11, set = l => row(l.map(i => ({ w: els[i].offsetWidth, want: spots[i][0] - foot(els[i]) })), pad, W - pad, gap);
        // Two neighbors change places when that untangles their lines.
        const tangle = l => { const at = set(l), p = l.map((i, k) => [at[k] + foot(els[i]), edge, ...spots[i]]); let n = 0; for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++) { const [ax, , tx, ty] = p[a], [bx, , ux, uy] = p[b], side = (x, y, o) => Math.sign((o[2] - o[0]) * (y - o[1]) - (o[3] - o[1]) * (x - o[0])); if (side(ax, edge, p[b]) !== side(tx, ty, p[b]) && side(bx, edge, p[a]) !== side(ux, uy, p[a])) n++; } return n; };
        for (let round = 0, best = tangle(l); best && round < 4; round++) for (let k = 0; k < l.length - 1; k++) { const o = [...l]; [o[k], o[k + 1]] = [o[k + 1], o[k]]; const n = tangle(o); if (n < best) { l.splice(0, l.length, ...o); best = n; } }
        const at = set(l);
        l.forEach((i, k) => { const e = els[i], h = e.offsetHeight, y = top ? (small ? 2 : 14) : small ? H - h - 2 : H - high - 14, x = at[k]; e.style.left = x.toFixed(1) + 'px'; e.style.top = y + 'px'; const ax = x + (small ? e.offsetWidth / 2 : 11), ay = top ? y + (small ? h - 4 : 30) : y + (small ? 4 : -5), [tx, ty] = spots[i], knee = top ? Math.min(ty, edge) : Math.max(ty, edge); lines[i] = `<g data-i="${i}"><path d="M${ax.toFixed(1)} ${ay.toFixed(1)}V${(top ? Math.max(ay, knee) : Math.min(ay, knee)).toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}"/><circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="4.5"/></g>`; });
      }
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = lines.join('');
      if (fresh && !calm.matches) order.forEach((i, n) => { const o = { duration: 380, delay: fresh + n * 46, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.2,1)' }; els[i].animate([{ opacity: 0, transform: `translateY(${parseFloat(els[i].style.top) < mid ? -8 : 8}px)` }, { opacity: 1, transform: 'none' }], o); svg.querySelector(`[data-i="${i}"]`).animate([{ opacity: 0 }, { opacity: 1 }], o); });
    }
    const point = e => { const i = e.type === 'pointerleave' ? null : e.target.closest('.named')?.dataset.i; root.classList.toggle('one', i != null); for (const n of root.querySelectorAll('[data-i]')) n.classList.toggle('on', n.dataset.i === i); };
    box.addEventListener('pointerover', point); box.addEventListener('pointerleave', point); box.addEventListener('focusin', point); box.addEventListener('focusout', () => point({ type: 'pointerleave' }));
    return { draw, get items() { return items; } };
  }
  return { open, row };
})();
