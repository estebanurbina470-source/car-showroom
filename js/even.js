// "Gas or hybrid?" on the page of a model that has both: what the two cost over five years at the miles you drive, and which one that makes cheaper.
// tools/hybrid.mjs writes the first words with it. In the browser the dial moves them. It goes with the road of the part about the cost, and every number someone changes there counts here too (js/sums.js).
globalThis.Even = (() => {
  const usd = n => '$' + Math.round(n).toLocaleString('en-US'), near$ = n => usd(Math.round(n / 100) * 100), num = n => Math.round(n).toLocaleString('en-US'), and = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '';
  // The dial, and from how many miles on nobody drives so far that it would matter.
  const MILES = { min: 5000, max: 50000, step: 500 }, SURE = 80000;
  const total = (v, miles) => v(miles);
  // g, h: the gas version and the hybrid, or as much of them as the sums need. n: the numbers that count, ours or the visitor's. Nothing where one of them has no figure for a part.
  // `gas` and `hybrid` tell the total for so many miles a year. The gap between them grows or shrinks in a straight line, because many miles lower the price of both alike. `even` is where it is gone, `more` what the hybrid costs more to buy, `saves` the dollars of gas for every mile driven in a year, and `but` where the hybrid costs at least $300 more over five years, apart from its price.
  function sums(g, h, n = Facts.BASE) {
    const F = Facts, at = (x, miles) => F.perMile(x, { ...F.forCar(n, x), miles }), two = [g, h], ends = [10000, 20000].map(m => two.map(x => at(x, m))); if (!ends.flat().every(Boolean)) return null;
    const [near, far] = ends.map(([p, q]) => q.all - p.all), drop = (near - far) / 10000, [p, q] = two.map(x => at(x, n.miles)), [f, s] = two.map(x => F.fuelCost(x, n) / n.miles);
    return { gas: m => at(g, m).all, hybrid: m => at(h, m).all, even: drop > 0 ? Math.max(0, 10000 + near / drop) : Infinity, more: h.price - g.price, saves: f - s, but: and([['lost', 'loses more value'], ['insurance', 'costs more to insure'], ['upkeep', 'needs more upkeep']].filter(([k]) => q[k] - p[k] >= 300).map(t => t[1])) };
  }
  // How the hybrid does, in one short sentence.
  const short = e => e.even < 1000 ? 'The hybrid costs less at any mileage.' : e.even <= MILES.max ? `The hybrid pays off from ${num(Math.round(e.even / 1000) * 1000)} miles a year.` : e.even > SURE ? 'The gas version costs less at any mileage.' : 'The gas version costs less for most people.';
  // The verdict at so many miles a year, and how long the lower gas bill takes to earn back what the hybrid costs more.
  // Under $500 apart, nobody can say which one is cheaper. `but` counts when it eats up what the hybrid saves. `other` is what to say of a hybrid that saves no gas.
  function say({ gas, hybrid, more, saves, but }, [mine, its], miles, other) {
    const d = total(hybrid, miles) - total(gas, miles), bill = saves * miles, years = more / bill, soon = years < 1.5 ? 'a year' : `${Math.round(years)} years`;
    return [
      Math.abs(d) < 500 ? 'They cost about the same over five years.' : `The ${d > 0 ? mine : its} costs about ${usd(Facts.apart(total(hybrid, miles), total(gas, miles)))} less over five years.`,
      bill < 1 ? other || '' : `The hybrid burns about ${usd(bill)} less gas a\u00a0year${d > 500 && years < 5.5 && but ? `, but it ${but}.` : `. That alone ${years > 15 ? `would take more than 15 years to earn back the extra ${usd(more)}.` : `earns back the extra ${usd(more)} in about ${soon}.`}`}`,
    ];
  }
  // Where the hybrid starts to cost less, as a share of the dial.
  const from = e => +Math.min(1, Math.max(0, (e.even - MILES.min) / (MILES.max - MILES.min))).toFixed(4);
  if (globalThis.document?.getElementById('eMiles')) {
    const $ = i => document.getElementById(i), dial = $('eMiles'), { g, h, names, other } = JSON.parse(dial.dataset.two); let n = Facts.mine();
    const draw = () => {
      const e = sums(g, h, n), m = n.miles; if (!e) return; if (+dial.value !== m) dial.value = m; dial.parentNode.style.setProperty('--even', from(e)); $('eFrom').hidden = e.even > MILES.max;
      $('eSub').textContent = Facts.whole(short(e)); $('eOut').textContent = num(m); $('eGas').textContent = near$(total(e.gas, m)); $('eHybrid').textContent = near$(total(e.hybrid, m)); $('ePump').textContent = `$${n.gas.toFixed(2)}`; [$('eSay').textContent, $('eBack').textContent] = say(e, names, m, other).map(Facts.whole);
    };
    dial.addEventListener('input', () => { n = { ...n, miles: +dial.value }; draw(); document.dispatchEvent(new CustomEvent('drive', { detail: n.miles })); });
    document.addEventListener('numbers', e => { n = { ...e.detail }; draw(); }); draw();
  }
  return { MILES, SURE, sums, short, say, from, total, near$ };
})();
