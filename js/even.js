// "Gas or hybrid?" on the page of a model that has both: what the two cost over five years at the miles you drive, and which one that makes cheaper.
// tools/hybrid.mjs writes the first words with it. In the browser the dial moves them.
globalThis.Even = (() => {
  const usd = n => '$' + Math.round(n).toLocaleString('en-US'), near$ = n => usd(Math.round(n / 100) * 100), num = n => n.toLocaleString('en-US');
  // Both totals grow with the miles in a straight line: `a` dollars, and `b` more for every mile driven in a year.
  const total = (v, miles) => v.a + v.b * miles;
  // The verdict at so many miles a year, and how long the lower gas bill takes to earn back what the hybrid costs more. `saves` is dollars of gas for every mile driven in a year.
  // Under $500 apart, nobody can say which one is cheaper. `but` says where the hybrid costs more, for when that eats up what it saves. `other` is what to say of a hybrid that saves no gas.
  function say({ gas, hybrid, more, saves, but, other }, miles) {
    const d = total(hybrid, miles) - total(gas, miles), bill = saves * miles, years = more / bill, soon = years < 1.5 ? 'a year' : `${Math.round(years)} years`;
    return [
      Math.abs(d) < 500 ? 'They cost about the same over five years.' : `The ${d > 0 ? gas.name : hybrid.name} costs about ${near$(Math.abs(d))} less over five years.`,
      bill < 1 ? other : `The hybrid burns about ${usd(bill)} less gas a\u00a0year${d > 500 && years < 5.5 && but ? `, but it ${but}.` : `. That alone ${years > 15 ? `would take more than 15 years to earn back the extra ${usd(more)}.` : `earns back the extra ${usd(more)} in about ${soon}.`}`}`,
    ];
  }
  if (globalThis.document) {
    const $ = i => document.getElementById(i), dial = $('eMiles'), two = JSON.parse(dial.dataset.two);
    const draw = () => { const m = +dial.value; $('eOut').textContent = num(m); $('eGas').textContent = near$(total(two.gas, m)); $('eHybrid').textContent = near$(total(two.hybrid, m)); [$('eSay').textContent, $('eBack').textContent] = say(two, m); };
    dial.addEventListener('input', draw); draw();
  }
  return { say, total, near$ };
})();
