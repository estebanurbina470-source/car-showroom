// The turning room behind the cars: one lamp on its round wall for each of them, so every car comes to rest in front of a light.
// One picture holds the stretch of wall around one lamp and repeats all the way around, so only its place changes.
// Wall(canvas, at): at(gap) says where a lamp stands at rest, in the canvas's own pixels, when lamps are `gap` apart. A third function may name another distance between them.
const Wall = (() => {
  const SHAPE = { tall: 539 / 1330, wide: 1110 / 1050 }; // of the two pictures
  const ROOT = new URL('../', document.currentScript.src).href, calm = matchMedia('(prefers-reduced-motion: reduce)'), tall = matchMedia('(max-width:760px)');
  return (canvas, at, apart) => {
    const lamp = new Image; let gap = 0, stood = 0, spin = 0;
    function light(x) {
      stood = x; const h = canvas.height; if (!gap || !h) return; if (!lamp.naturalWidth) return; const k = h / canvas.clientHeight, w = gap * k, c = canvas.getContext('2d'); c.clearRect(0, 0, canvas.width, h);
      for (let a = ((x - gap / 2) * k % w + w) % w - w; a < canvas.width; a += w) c.drawImage(lamp, a, 0, w + .5, h);
    }
    const stop = () => { cancelAnimationFrame(spin); spin = 0; };
    // On to the next lamp on that side (1 is the right, -1 the left), or to the nearest one.
    function turn(ms, side = 0) {
      stop(); if (!ms || calm.matches || !gap) return light(at(gap));
      const least = side > 0 ? .25 : side < 0 ? -1.25 : -.5, off = ((((stood - at(gap)) / gap - least) % 1 + 1) % 1 + least) * gap, t0 = performance.now();
      const f = t => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); light(at(gap) + off * (1 - p) ** 5); spin = p < 1 ? requestAnimationFrame(f) : 0; }; spin = requestAnimationFrame(f);
    }
    // Hangs the picture for the size of the screen; again whenever that changes.
    function hang() {
      const kind = tall.matches ? 'tall' : 'wide', src = `${ROOT}pictures/room/wall-${kind}.webp`; gap = apart?.() || canvas.clientHeight * SHAPE[kind]; if (lamp.src !== src) { lamp.src = src; return; } if (!lamp.naturalWidth) return;
      canvas.width = canvas.clientWidth / 2; canvas.height = canvas.clientHeight / 2; canvas.classList.add('on'); turn();
    }
    lamp.onload = hang;
    return { hang, turn, stop, get gap() { return gap; }, by: d => light(stood + d), rest: () => { if (!spin) light(at(gap)); } };
  };
})();
