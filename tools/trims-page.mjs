import { pieces } from './pieces.mjs';

// Every trim of one car: what each step up costs and brings, then every spec we could confirm, one column per trim.
// tools/build-pages.mjs calls it once per car with a trims file. js/trims.js draws the table here, and again in the browser when it is narrowed.
export function trimsPage(kit, c, d) {
  const { F, V, S, T, Signs, U, esc, usd, name, short, cap, and, link, still, credit, versus, page, picture, verdicts, PAIRS, open$ } = kit, { text } = pieces(kit);
  const root = '../../../', hall = `${root}showroom.html#${c.id}`, full = `${c.year} ${name(c)}`, all = V.sale(d), low$ = all[0].price, top$ = all.at(-1).price, north = V.canada(d), ca = north.list.length, pick = verdicts[c.id]?.pick.US, count = (d.specs || []).length + (d.features || []).length;

  // The first screen: the car, how many trims there are and what they cost.
  const wide = (.137 + .00253 * c.len).toFixed(3), hero = `<section class="c-top t-top" id="top"><div class="c-say"><h1><small>${esc(full)}</small> Trim by trim</h1><p class="lead">${all.length > 1 ? `${all.length} versions, from ${usd(low$)} to ${usd(top$)}.` : `One version, at ${usd(low$)}.`}</p></div>
<figure class="c-pic" style="--f:${wide};--k:${((c.len / 190) ** .6).toFixed(3)};--c:${c.type === 'Truck' ? 44.2 : 45.7}%">${still(c, root, `(max-width:899px) ${Math.round(94 / wide)}vw, ${Math.round(50 / wide)}vw`)}</figure>
<div class="c-buy"><p class="acts"><a class="btn main" href="#specs">Every spec</a><a class="btn" href="${hall}/which">Help me choose</a><a class="btn" href="../">All about the ${text(short(c))}</a></p></div><p class="c-by">${credit(c)}</p></section>`;

  // One row per trim, each held against the one below it. A tap on a feature shows it on the car.
  const R = V.table(d), at = (t, i) => `${hall}/features/${esc(t.id)}${i && S.tail(i) ? '/' + S.tail(i) : ''}`, item = (t, i) => `<li><a href="${at(t, i)}">${Signs.icon(i.icon)}<span>${text(i.text)}</span></a></li>`;
  const step = r => {
    const t = r.cells.filter(Boolean).sort((a, b) => a.price - b.price)[0], b = S.below(R, t), s = S.step(d, t, b, U), add = [...s.add].sort((a, b) => a.rank - b.rank), few = b || add.length < 14 ? add : add.slice(0, 12), rest = add.slice(few.length), our = pick && r.cells.find(o => o?.id === pick.trim), can = (d.packages || []).filter(p => p.trims.includes(t.id));
    return `<li${our ? ' class="our"' : ''}><div class="t-who"><h3><a href="${at(t)}">${text(S.called(d, t))}</a></h3><p>${usd(t.price)}</p>${our ? `<small>Our pick${our !== t ? `, ${S.drives(our)}` : ''}</small>` : ''}</div>
<p class="t-more">${b ? `<b>+${usd(t.price - b.price)}</b>over the ${text(V.line(b) === V.line(t) ? `one ${S.drives(b)}` : S.called(d, b))}` : `<b>The start</b>${add.length} features included`}</p>
<div class="t-new">${add.length ? `<ul>${few.map(i => item(t, i)).join('')}</ul>${rest.length ? `<details><summary>${rest.length} more</summary><ul>${rest.map(i => item(t, i)).join('')}</ul></details>` : ''}` : `<p>${text(b && b.name === t.name && S.cab(t) ? `The same features, with the ${S.low(S.cab(t))}.` : t.adds || 'None of the features we follow is new on this one.')}</p>`}${s.lose.length ? `<p>Leaves out ${text(S.and(s.lose.map(f => S.low(S.plain(f)))))}.</p>` : ''}${can.length ? `<p>Can be added: ${can.map(p => `${text(p.name.replace(/ package$/i, ''))}${S.priced(p)}`).join(', ')}.</p>` : ''}</div></li>`;
  };
  const steps = `<section class="sec tint" id="steps"><div class="open"><h2 data-rise>${R.rows.length > 1 ? 'What each step up gets you' : 'What comes with it'}</h2><p class="lead">Prices are before delivery and tax. Tap a feature to see it on the car.</p></div><ol class="t-steps">${R.rows.map(step).join('')}</ol></section>`;

  // The table and what narrows it.
  const cs = T.columns(d), kinds = [...new Set(cs.map(x => x.kind))], cabs = [...new Set(all.map(V.cab).filter(Boolean))], awd = [true, false].every(x => all.some(t => /AWD|4WD/.test(t.drive || '') === x));
  const tabs = (label, key, l) => `<div class="tabs" role="group" aria-label="${label}">${l.map(([v, t], i) => `<button type="button" data-${key}="${esc(v)}" aria-pressed="${!i}">${esc(t)}</button>`).join('')}</div>`;
  const specs = `<section class="sec" id="specs"><div class="open"><h2 data-rise>Every spec, trim by trim</h2><p class="lead">Tick up to four trims to see only those. Tap a spec for what it means and where it comes from.</p></div>
<div class="narrow">${ca ? tabs('Country', 'land', [['US', 'United States'], ['CA', 'Canada']]) : ''}${kinds.length > 1 ? tabs('Engine', 'kind', [['', 'Every engine'], ...kinds.map(k => [k, cap(k)])]) : ''}${cabs.length > 1 ? tabs('Cab', 'cab', [['', 'Every cab'], ...cabs.map(k => [k, k])]) : ''}${awd ? `<div class="ticks"><button type="button" data-awd aria-pressed="false">${all.some(t => t.drive === '4WD') ? 'Four-wheel drive only' : 'All-wheel drive only'}</button></div>` : ''}</div>
${ca ? `<p class="note" data-only="CA" hidden>Prices are in Canadian dollars${north.full ? ' and have delivery and dealer fees in them, because that is how Canadian sources give them' : north.known ? ', before tax. Delivery and fees come on top and have their own row' : ', before tax. Delivery comes on top, and its charge isn’t published'}. A row nobody has confirmed for Canada is left out.${open$(d)}</p>` : ''}${V.match(d, c) ? '' : `<p class="note" data-only="US">The prices here are for the smallest cab each trim comes with. The rest of this site uses the ${esc(c.trim)}, from ${usd(c.price)}.</p>`}
<p class="tt-key"><span class="yes"><i></i>Included</span><span><b>+$</b>Costs extra</span><span class="no"><i></i>Not offered</span><span><b>?</b>Not confirmed</span><span><b>Bold</b>Best in its row</span></p>
<div class="tt-roll" id="trims" data-file="${root}data/deep/${c.id}.json" role="region" aria-label="Every spec by trim" tabindex="0">${T.table(d)}</div><div class="alone" id="alone" role="status" hidden></div></section>`;

  const pairs = PAIRS.filter(p => p.includes(c)).map(p => p.find(o => o !== c)), gaps = (d.gaps || []).map(g => `<li${ca && /Canad/.test(g) ? ' data-only="CA" hidden' : ''}>${text(g)}</li>`).join('');
  const end = `<section class="sec tint" id="sources"><h2 data-rise>Where this comes from</h2><p class="lead">Checked ${esc(F.day(d.checked))}, from ${and(new Set(V.links(d, d.sources.map(s => s.id)).map(l => l[0])).size, n => n > 1 ? `${n} sources` : 'one source')}.</p>
<details class="more"><summary>The sources</summary><ul class="t-src">${V.links(d, d.sources.map(s => s.id)).map(([h, u]) => `<li>${link(h, u)}</li>`).join('')}</ul></details>${gaps ? `<details class="more"><summary>What nobody has confirmed yet</summary><ul class="why">${gaps}</ul></details>` : ''}
<p class="acts"><a class="btn main" href="../">All about the ${text(short(c))}</a>${pairs.slice(0, 3).map(o => `<a class="btn" href="${versus(c, o, root)}">${text(`${short(c)} or ${short(o)}?`)}</a>`).join('')}</p></section>`;

  return page({
    path: `cars/${c.id}/trims/`, title: `${full} trims compared, spec by spec`, share: picture('share', c.id), look: true, styles: ['look', 'parts', 'sheet', 'trims'],
    about: `Every ${full} trim side by side: ${all.length} trims from ${usd(low$)} to ${usd(top$)}, what each step up adds, and ${count} specs and features with their sources.`,
    data: { '@context': 'https://schema.org', '@type': 'ItemList', name: `${full} trims`, itemListElement: all.map((t, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Car', name: `${full} ${V.called(t)}`, vehicleConfiguration: V.called(t), offers: { '@type': 'Offer', price: t.price, priceCurrency: 'USD' } } })) },
    body: [hero, steps, specs, end].join('\n'),
    scripts: ['facts', 'signs', 'versions', 'steps', 'trims'].map(f => `<script src="${root}js/${f}.js"></script>`).join('') + `<script>Trims.open('${c.id}')</script>`,
  });
}
