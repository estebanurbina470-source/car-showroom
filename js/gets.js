// "Every feature, trim by trim": pick a trim and a dot marks each of its extras on the car; tap one and see what it does, on the car seen from above.
globalThis.Gets = (() => {
  const { usd, short } = Facts, at = (v, id) => v[id] ?? v.all, V = Versions, SMALL = matchMedia('(max-width:899px)'), { plain, kind, low, and, sorted, pack, called, exact, cost, priced, cab, below, above, drives, step, slug } = Steps;
  // x: { $, esc, calm, car, deep, units, use, top }. `top` gives the car's picture from above, or nothing.
  function open(x) {
    const { $, esc } = x, box = $('features'); let group = 'safety', on = null, scenes = null, tags = null, sizes = null, picks = {}, was = '', seen = '';
    function said(d, f, t, c) {
      const s = at(f.trims, t.id), all = V.sale(d), first = all.find(o => at(f.trims, o.id) === 'standard'), extra = all.find(o => at(f.trims, o.id) === 'option'), name = called(d, t), p = s === 'option' && pack(d, f, t);
      if (s === 'standard') return [`Comes with the ${name}.`, all.every(o => at(f.trims, o.id) === 'standard') ? `Every ${short(c)} has it.` : ''];
      if (s === 'option') return [`Costs extra on the ${name}${p ? `${p.adds ? `: ${cost(p)},` : ','} in the ${p.name.replace(/ package$/i, '')} package` : ''}.`, first ? `It is included from the ${called(d, first)}, ${usd(first.price)}.` : 'No trim includes it.', first];
      if (s === 'none') return [`Not on the ${name}.`, first ? `The cheapest one with it is the ${called(d, first)}, ${usd(first.price)}.${extra && extra.price < first.price ? ` The ${called(d, extra)} offers it for extra money.` : ''}` : extra ? `The ${called(d, extra)}, ${usd(extra.price)}, offers it for extra money.` : '', first || extra];
      return [`Not confirmed for the ${name} yet.`, 'Ask the dealer before you count on it.'];
    }
    function draw() {
      const c = x.car(), d = c && x.deep(c.id); box.hidden = !d?.features?.length; document.querySelectorAll('[data-go=features]').forEach(b => { b.hidden = box.hidden; }); if (box.hidden) return;
      const U = x.units(), T = V.table(d), t = V.sale(d).find(o => o.id === c.version) || V.sale(d)[0], row = T.rows.find(r => r.cells.includes(t)), fs = sorted(d), is = (f, o = t) => at(f.trims, o.id), from = below(T, t), up = above(T, t), S = step(d, t, from, U), name = called(d, t), small = SMALL.matches;
      // A new car or trim starts with the whole car again.
      if (seen !== t.id && seen) on = null; const moved = seen !== t.id; seen = t.id; const f = fs.find(o => o.name === on), m = !f && on ? S.add.find(o => o.more && o.feat === on) : null; if (!f && !m) on = null; if (f && kind(f) !== group) group = kind(f); if (!fs.some(o => kind(o) === group)) group = kind(fs[0]);
      const list = fs.filter(o => kind(o) === group);
      $('getsH').textContent = `Every ${short(c)} feature`; $('getsP').textContent = 'Pick a trim to see what it adds. Tap a dot, or a feature in the list, to see what it does.';
      $('getsTrims').innerHTML = T.rows.map((r, i) => { const l = r.cells.filter(Boolean); return `<button type="button" id="gt${i}" data-line="${i}" aria-pressed="${r === row}"><b>${esc(r.name)}</b> <span>${usd(Math.min(...l.map(o => o.price)))}</span></button>`; }).join('');
      $('getsPick').innerHTML = T.rows.map((r, i) => `<option value="${i}"${r === row ? ' selected' : ''}>${esc(r.name)}</option>`).join('');
      const kinds = row.cells.map((o, i) => o && [i, o]).filter(Boolean); $('getsDrive').hidden = kinds.length < 2; $('getsDrive').innerHTML = kinds.map(([i, o]) => `<button type="button" id="gd${i}" data-ver="${esc(o.id)}" aria-pressed="${o === t}">${esc(T.cols[i].replace(/^(Front|Rear|All|Four)-wheel drive$/, '$1-wheel').replace('Plug-in hybrid', 'Plug-in'))}</button>`).join('');
      const many = fs.filter(o => is(o) === 'standard').length, dear = from ? `${usd(t.price - from.price)} more than the ${esc(V.called(from))}.` : `The cheapest ${esc(short(c))}.`;
      $('getsStep').innerHTML = `<b>${esc(name)}, ${usd(t.price)}</b> ${many} of ${fs.length} features come with it.`;
      $('getsTabs').innerHTML = Object.entries(Signs.GROUPS).map(([k, n]) => [k, n, fs.filter(o => kind(o) === k)]).filter(l => l[2].length).map(([k, n]) => `<button type="button" id="gg-${k}" data-group="${k}" aria-pressed="${k === group}">${n}</button>`).join('');
      const fresh = new Set(S.add.map(o => o.feat)), tell = f && (() => { const [a, b, to] = said(d, f, t, c), aka = plain(f).toLowerCase() !== f.name.toLowerCase(); return [`<p>${esc(f.plain)}</p>`, `<p class="has" data-s="${is(f) || 'ask'}"><b>${esc(a)}</b> ${esc(b)}</p>${to && to !== t ? `<button type="button" class="btn" data-ver="${esc(to.id)}" data-keep>Switch to the ${esc(called(d, to))}</button>` : ''}${aka || f.note ? `<p class="aka">${[aka && `Also called ${esc(low(f.name))}.`, f.note && esc(f.note)].filter(Boolean).join(' ')}</p>` : ''}`]; })();
      $('getsList').innerHTML = list.map((o, i) => { const s = is(o), p = s === 'option' && pack(d, o, t); return `<button type="button" id="gf${i}" data-feat="${esc(o.name)}" data-s="${s || 'ask'}" aria-pressed="${o === f}"${fresh.has(o.name) && from && was && was !== t.id ? ' class="new"' : ''}>${Signs.icon(Signs.of(o.name)[0])}<span>${esc(plain(o))}</span>${s === 'option' ? `<small>${p?.adds ? '+' + usd(p.adds) : '+ $'}</small>` : s === 'none' ? '<small class="only">, not on this trim</small>' : s ? '' : '<small>?</small>'}</button>${o === f && small ? `<div class="g-more" role="status">${tell.join('')}</div>` : ''}`; }).join('');
      const n = k => list.filter(o => is(o) === k).length, keys = [n('none') && 'Grey: not on it.', n('option') && '+$: costs extra.', n(undefined) && '?: not confirmed.'].filter(Boolean); $('getsKey').innerHTML = `<b>${n('standard')} of ${list.length}</b> come with the ${esc(name)}. ${keys.join(' ')}`;
      // The text under the picture: what this step up brings and costs, or the one feature that is on show.
      const link = o => o.feat ? `<button type="button" data-feat="${esc(o.feat)}">${esc(low(o.text))}</button>` : esc(low(o.text)), top = [...S.add].sort((a, b) => a.rank - b.rank), leaves = S.lose.map(o => `<button type="button" data-feat="${esc(o.name)}">${esc(low(plain(o)))}</button>`);
      if (f && !small || m) $('getsSay').innerHTML = m ? `<div><h3>${esc(m.text)}</h3><p>${esc(m.more)}</p></div><div><p class="has"><b>Part of the step up to the ${esc(name)}.</b> ${dear}</p></div>` : `<div><h3>${esc(plain(f))}</h3>${tell[0]}</div><div>${tell[1]}</div>`;
      else $('getsSay').innerHTML = `<div><h3>${from ? `What the ${esc(name)} adds` : `What comes with the ${esc(name)}`}</h3>${t.adds ? `<p>${esc(t.adds)}</p>` : ''}<p class="brings">${top.length ? `${from ? 'New on this one' : 'Included'}: ${and(top.map(link))}.` : ''}</p></div><div><p class="has"><b>${dear}</b> ${from && !top.length ? 'None of the features we follow is new on this one.' : ''}</p>${leaves.length ? `<p class="leaves">It leaves out ${and(leaves)}.</p>` : ''}${up ? `<button type="button" class="btn" data-ver="${esc(up.id)}">Next: ${esc(V.line(up) === V.line(t) ? 'the same ' + drives(up) : called(d, up))}, ${usd(up.price - t.price)} more</button>` : ''}</div>`;
      $('getsBack').hidden = !on; $('getsBack').lastElementChild.textContent = from ? `What the ${name} adds` : `All on the ${name}`; $('getsCap').textContent = f ? plain(f) : m ? m.text : from ? SMALL.matches ? `+${usd(t.price - from.price)} for this trim` : `+${usd(t.price - from.price)} over the ${exact(d, from)}` : `From ${usd(t.price)}`; $('getsPlay').hidden = !on || x.calm.matches;
      steps(d, T, t, c, U);
      was = t.id; const src = [...new Set(d.features.flatMap(o => o.src).filter((k, i, l) => (f ? f.src : l).includes(k)).flatMap(k => d.sources.filter(s => s.id === k).map(s => `<a href="${esc(s.url)}">${esc(new URL(s.url).hostname.replace('www.', ''))}</a>`)))].slice(0, 4);
      $('getsNote').innerHTML = `The pictures show how a feature works in general, not how well this car does it. No feature replaces a driver who looks. Checked ${esc(Facts.day(d.checked))}. Source: ${src.join(', ')}.`;
      if (!scenes) return; const pic = x.top(c, sizes), wide = m?.key === 'display' && [t, from].map(o => at(d.specs?.find(s => s.key === 'screen')?.values || {}, o.id)); scenes.car({ ...pic, ...(wide && wide.every(Boolean) && { screens: wide }) });
      if (on) { scenes.show(m ? m.key : Signs.scene(f.name)) || scenes.show('whole'); label([]); } else { const before = scenes.key; scenes.show(scenes.open() ? 'open' : 'whole'); label(top, before !== scenes.key ? 620 : moved ? 60 : 0); }
      $('getsRoad').setAttribute('aria-label', f ? `The ${short(c)} from above. ${f.plain}` : `The ${short(c)} from above, with what the ${name} ${from ? 'adds' : 'comes with'} pointed out.`);
    }
    // Every step of the range under each other: what it costs more, what it brings, what it leaves out and what can be added. A long range is cut to the trims driven like the chosen one.
    function steps(d, T, t, c, U) {
      const k = T.rows.find(r => r.cells.includes(t)).cells.indexOf(t), long = T.rows.length > 9, l = long ? T.rows.map(r => r.cells[k]).filter(Boolean) : T.rows.map(r => r.cells.filter(Boolean).sort((a, b) => a.price - b.price)[0]); $('getsSteps').parentNode.hidden = l.length < 2; if (l.length < 2) return;
      $('getsRise').textContent = `What each step up adds${long && drives(t) ? ', ' + drives(t) : ''}`;
const small = SMALL.matches, item = (o, i) => `<li>${i.feat ? `<button type="button" data-ver="${esc(o.id)}" data-feat="${esc(i.feat)}" data-see>` : '<span>'}${Signs.icon(i.icon)}${esc(i.text)}${i.feat ? '</button>' : '</span>'}</li>`;
      const best = V.sale(d).find(o => o.id === picks[c.id]);
      $('getsSteps').innerHTML = l.map(o => {
        const b = below(T, o), s = step(d, o, b, U), add = [...s.add].sort((a, b) => a.rank - b.rank), can = (d.packages || []).filter(p => p.trims.includes(o.id)), show = small && !b ? add.slice(0, 6) : add, same = b && b.name === o.name;
        return `<li${V.line(o) === V.line(t) ? ' class="now"' : ''}><h4><button type="button" data-ver="${esc(o.id)}" data-see>${esc(called(d, o))}</button> <span>${usd(o.price)}</span>${best && V.line(o) === V.line(best) ? `<small>Our pick${o === best ? '' : ', ' + drives(best)}</small>` : ''}</h4><p class="plus">${b ? `<b>+${usd(o.price - b.price)}</b> <span>over the ${esc(V.line(b) === V.line(o) ? 'one ' + drives(b) : called(d, b))}</span>` : `<b>The start</b> <span>${add.length} features</span>`}</p><div>${add.length ? `<ul>${show.map(i => item(o, i)).join('')}</ul>` : `<p>${esc(same && cab(o) ? `The same features, with the ${low(cab(o))}.` : o.adds || 'None of the features we follow is new on this one.')}</p>`}${show.length < add.length ? `<button type="button" class="btn" data-ver="${esc(o.id)}" data-see>All ${add.length} on the car</button>` : ''}${s.lose.length ? `<p class="less">Leaves out ${and(s.lose.map(f => esc(low(plain(f)))))}.</p>` : ''}${can.length ? `<p class="less">Can be added: ${can.map(p => `${esc(p.name.replace(/ package$/i, ''))}${priced(p)}`).join(', ')}.</p>` : ''}</div></li>`;
      }).join('');
    }
    // A dot for the most important ones that have a place on the car; the rest are in the text and the list.
    function label(l, fresh) { const some = l.filter(o => scenes.spot(o.key)).slice(0, $('getsRoad').clientWidth < 620 ? 9 : 14); tags.draw(some.map(o => ({ key: o.key, icon: Signs.icon(o.icon), text: esc(o.text), name: o.feat, tap: o.feat && esc(o.feat) })), scenes.spot, fresh); }
    const pick = n => { on = n; if (Signs.NAMES[n]) group = Signs.of(n)[2]; draw(); };
    // One thing by its short name in a link: a feature, or something the trim has more of.
    const show = s => { const c = x.car(), d = c && x.deep(c.id); if (!d) return; const t = V.sale(d).find(o => o.id === c.version) || V.sale(d)[0], n = d.features.find(f => slug(f.name) === s)?.name || step(d, t, below(V.table(d), t), x.units()).add.find(o => o.more && o.key === s)?.feat; if (n) pick(n); };
    const line = i => { const c = x.car(), d = x.deep(c.id), T = V.table(d), now = T.rows.findIndex(r => r.cells.some(o => o?.id === c.version)), k = T.rows[now]?.cells.findIndex(o => o?.id === c.version), l = T.rows[i].cells; on = null; x.use(c.id, (l[k] || l.find(Boolean)).id); draw(); };
    box.addEventListener('click', e => {
      const b = e.target.closest('button'), c = x.car(), d = c && x.deep(c.id), id = b?.id; if (!b || !d) return; const { line: row, ver, group: g, feat } = b.dataset, see = 'see' in b.dataset;
      if (row != null) line(+row); else if (ver) { const keep = see ? feat : 'keep' in b.dataset && on; if (see) on = null; x.use(c.id, ver); draw(); if (keep) pick(keep); } else if (g) { group = g; if (on && Signs.NAMES[on] && Signs.of(on)[2] !== g) on = null; draw(); } else if (feat) pick(feat); else if (id === 'getsBack') { on = null; draw(); } else if (id === 'getsPlay') { scenes.play(!scenes.playing); b.setAttribute('aria-pressed', scenes.playing); b.setAttribute('aria-label', scenes.playing ? 'Pause the picture' : 'Play the picture'); } else return;
      const same = id && $(id); if (same && !same.hidden) same.focus({ preventScroll: true }); else if (feat) $('getsBack').focus({ preventScroll: true }); else if (see) box.querySelector('#getsTrims [aria-pressed=true]').focus({ preventScroll: true });
      // On a phone the explanation opens in the list, so the page moves until it stands right under the picture.
      const now = feat && SMALL.matches && $('getsList').querySelector('[aria-pressed=true]'), behavior = x.calm.matches ? 'instant' : 'smooth';
      if (now) { const under = 64 + $('getsRoad').parentNode.offsetHeight, a = now.getBoundingClientRect(), b = now.nextElementSibling.getBoundingClientRect(), y = b.bottom > innerHeight - 12 || a.top < under ? a.top - under : 0; if (y) scrollBy({ top: y, behavior }); }
      else if (see) box.querySelector('.g-room').scrollIntoView({ behavior });
    });
    $('getsList').addEventListener('pointerover', e => { const n = e.target.closest('[data-feat]')?.dataset.feat; if (n && tags && !on) tags.point(n); });
    $('getsPick').addEventListener('change', e => line(+e.target.value)); SMALL.addEventListener('change', () => scenes && draw());
    // The pictures are fetched when this part of the page comes near.
    const near = new IntersectionObserver(async es => { if (!es.some(e => e.isIntersecting)) return; near.disconnect(); [sizes, picks] = await Promise.all(['top', 'picks'].map(f => fetch(`data/${f}.json`).then(r => r.json()).catch(() => ({})))); scenes = Scenes.open($('getsRoad'), { calm: x.calm }); tags = Tags.open($('getsTags'), { calm: x.calm }); draw(); new ResizeObserver(() => { if (!on) draw(); }).observe($('getsRoad')); }, { rootMargin: '900px 0px' }); near.observe(box);
    return { draw, pick, show, get scenes() { return scenes; } };
  }
  return { open };
})();
