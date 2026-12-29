// The shortlist's page: the saved cars side by side in the dark hall, a note for each, their figures below, and a link that sends them to someone else, who picks a favorite and sends it back.
// The link holds the whole list. Nothing is kept anywhere but on the two devices.
{
  const $ = i => document.getElementById(i), S = Shortlist, { cars, rows } = JSON.parse($('data').textContent), BY = Object.fromEntries(cars.map(c => [c.id, c])), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const and = l => l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`, img = c => { const at = '../pictures/cars/'; return `<img src="${at}${c.id}.webp"${c.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" ${fitted('(max-width:760px) 110vw, 760px')}` : ''} width="1100" height="630" alt="">`; }, phone = matchMedia('(max-width:760px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');

  // A link may hold only plain letters, digits and hyphens after the #.
  const pack = o => 'list-' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/=+$/, '').replace(/\+/g, '-p').replace(/\//g, '-s');
  function unpack(h) {
    try {
      const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h.replace(/^#?list-/, '').replace(/-p/g, '+').replace(/-s/g, '/')), c => c.charCodeAt(0)))), l = [];
      for (const [id, w] of Array.isArray(o.c) ? o.c : []) if (BY[id] && !l.some(c => c.id === id) && l.length < S.MAX) l.push({ id, w: S.text(w, S.NOTE) });
      const in_ = id => l.some(c => c.id === id) ? id : ''; return l.length ? { key: S.isId(o.k) ? o.k : '', name: S.text(o.n, 24), cars: l, fav: in_(o.f), ...(Array.isArray(o.r) && in_(o.r[1]) && { reply: { n: S.text(o.r[0], 24), id: o.r[1], w: S.text(o.r[2], S.NOTE) } }) } : null;
    } catch { return null; }
  }
  const link = o => location.href.split('#')[0] + '#' + pack(o), sent = l => ({ k: l.key, n: l.name || undefined, f: l.fav || undefined, c: l.cars.map(c => c.w ? [c.id, c.w] : [c.id]) });

  // `guest` is a list someone else sent. `trial` is this visitor's own list, seen the way the other person will.
  let guest = null, trial = false, pick = '', said = { n: '', w: '' }, stood = [];
  const nothing = { title: $('title').textContent, lead: $('lead').textContent, go: $('go').innerHTML, top: $('top').textContent, cars: $('cars').innerHTML, style: $('cars').style.cssText };

  // Which cars have the best figure in a row: none where one of them has no figure, or where the figures measure different things.
  const tops = (r, l) => { const v = l.map(c => BY[c.id].v[r[1]]); if (l.length < 2 || !r[2] || v.some(x => !x) || new Set(v.map(x => x[2] || '')).size > 1) return []; const n = v.map(x => x[0]), top = Math[r[2] > 0 ? 'max' : 'min'](...n), at = n.flatMap((x, i) => x === top ? [i] : []); return at.length === n.length ? [] : at; }, best = (r, l) => { const t = tops(r, l); return t.length === 1 ? t[0] : -1; };
  const count = n => ['No cars', 'One car', 'Two cars', 'Three cars', 'Four cars', 'Five cars', 'Six cars'][n];
  const who = n => n || 'Someone', base = l => l.cars.find(c => c.id === l.fav) || l.cars[0], close = l => BY[base(l).id].near.filter(id => !l.cars.some(c => c.id === id)).slice(0, 3);

  // One car in the hall. The person whose list it is writes notes. The one it was sent to reads them and picks.
  function stand(c, i) {
    const o = BY[c.id], url = `../cars/${c.id}/`, votes = guest ? [] : S.load().got.filter(g => g.id === c.id);
    return `<li data-id="${c.id}" class="${stood.includes(c.id) ? '' : 'new'}" style="--i:${i};--m:${((o.e[0] + o.e[1]) / 2).toFixed(3)}"><a class="shot" href="${url}" tabindex="-1" aria-hidden="true">${img(o)}</a><h2><a href="${url}">${esc(o.n)}</a></h2><p class="t">${esc(o.t)}, ${esc(o.v.price[1])}</p>
<div class="k-do"><label class="fav"><input type="radio" name="fav" value="${c.id}"${(guest ? pick : S.load().fav) === c.id ? ' checked' : ''}><span>${guest ? 'I’d pick this one' : 'My favorite'}</span></label>${guest ? '' : `<button type="button" class="drop" data-drop="${c.id}" aria-label="Remove the ${esc(o.n)}">Remove</button>`}</div>
${guest ? `${guest.fav === c.id ? `<p class="vote"><b>${esc(who(guest.name))}</b> likes this one best.</p>` : ''}${c.w ? `<p class="vote">“${esc(c.w)}”</p>` : ''}` : `<textarea data-note="${c.id}" rows="1" maxlength="${S.NOTE}" placeholder="Add a note" aria-label="Note about the ${esc(o.n)}">${esc(c.w)}</textarea>${votes.map(g => `<p class="vote"><b>${esc(who(g.n))}</b> would pick this one.${g.w ? ` “${esc(g.w)}”` : ''}</p>`).join('')}`}</li>`;
  }
  // Next to a single car: an empty place, with the three closest to it.
  const slot = l => `<li class="slot" style="--i:1;--m:.465"><span class="shot"><img src="../pictures/cars/cover-${{ Truck: 'truck', Sedan: 'sedan' }[BY[l.cars[0].id].b] || 'suv'}.webp" width="1100" height="630" alt=""></span><h2>Add another to compare</h2><p class="t">Close to the ${esc(BY[l.cars[0].id].s)}:</p><div class="add">${close(l).map(id => S.button(id, BY[id].n, true).replace('<span>Save</span>', `<span>${esc(BY[id].n)}</span>`).replace('data-save', 'data-add')).join('')}</div></li>`;

  function draw() {
    const l = guest || S.load(); l.cars = l.cars.filter(c => BY[c.id]); const n = l.cars.length, votes = guest ? [] : l.got.filter(g => l.cars.some(c => c.id === g.id));
    for (const id of ['send', 'facts']) $(id).hidden = n < (id === 'send' ? 1 : 2); document.body.classList.toggle('guest', !!guest); $('hall').classList.toggle('empty', !n); $('hall').classList.toggle('many', n > 4);
    if (!n) { $('title').textContent = document.title = nothing.title; $('lead').textContent = nothing.lead; $('go').innerHTML = nothing.go; $('top').textContent = nothing.top; $('cars').innerHTML = nothing.cars; $('cars').style.cssText = nothing.style; stood = []; S.paint(); return wall.hang(); }
    $('title').textContent = guest ? `${who(trial ? S.load().name : guest.name)} sent you a shortlist` : 'Your shortlist'; document.title = $('title').textContent; $('top').textContent = '';
    $('lead').textContent = guest ? 'Pick the one you’d choose, then send it back.' : votes.length ? votes.map(g => `${who(g.n)} would pick the ${BY[g.id].s}.`).join(' ') : `${count(n)}, saved on this device only.`;
    $('go').innerHTML = `<a class="btn main" href="#send" id="toSend">${guest ? 'Send your pick' : 'Send the list'}</a>${n > 1 && n < 4 ? `<a class="btn" href="../showroom.html#${l.cars.map(c => c.id).join('--')}">See them in 3D</a>` : ''}${trial ? '<button type="button" class="btn" id="home">Back to my list</button>' : ''}`;
    const one = n === 1 && !guest, wide = l.cars.map(c => BY[c.id].e[1] - BY[c.id].e[0]);
    $('cars').style.cssText = `--n:${one ? 2 : n};--f:${Math.max(...wide, one ? .62 : 0).toFixed(3)}`; $('cars').innerHTML = l.cars.map(stand).join('') + (one ? slot(l) : ''); sharpen($('cars')); stood = l.cars.map(c => c.id); wall.hang();
    if (n > 1) figures(l); near(l); panel(l);
  }

  // The figures, one row each, the better one black. What we think of the car and the trim we'd get come first.
  function figures(l) {
    const cell = f => l.cars.map((c, i) => `<td>${f(BY[c.id], i) || '<span class="none">Not listed</span>'}</td>`).join(''), row = (t, f, cls = '') => `<tr${cls && ` class="${cls}"`}><th scope="row">${t}</th>${cell(f)}</tr>`, has = f => l.cars.some(c => f(BY[c.id]));
    $('facts').style.setProperty('--n', l.cars.length);
    $('table').innerHTML = `<colgroup><col>${'<col class="v">'.repeat(l.cars.length)}</colgroup><thead><tr><td></td>${l.cars.map(c => `<th scope="col">${esc(BY[c.id].n)}</th>`).join('')}</tr></thead><tbody>${has(o => o.say) ? row('In short', o => esc(o.say || ''), 'txt') : ''}${rows.map(r => { const t = tops(r, l.cars), v = o => o.v[r[1]]; return has(v) ? row(r[0], (o, i) => v(o) && `<span class="${v(o)[2] === 'none' ? 'none' : `fig${!t.length || t.includes(i) ? '' : ' n'}`}">${esc(v(o)[1])}</span>${v(o)[3] ? `<small>${esc(v(o)[3])}</small>` : ''}`) : ''; }).join('')}${has(o => o.get) ? row('The trim we’d get', o => o.get && `${esc(o.get[0])}, ${esc(o.get[1])}`, 'txt') : ''}${has(o => o.next) ? row('Coming next', o => o.next ? `<a href="../coming/#${o.next[1]}">${esc(o.next[0])}</a>` : '<span class="none">Nothing we know of</span>', 'txt') : ''}</tbody>`;
    $('names').innerHTML = `<div><span></span>${l.cars.map(c => `<b>${esc(BY[c.id].s)}</b>`).join('')}</div>`; $('roll').scrollLeft = 0;
    const say = l.cars.map(() => []); for (const r of rows) { const b = best(r, l.cars); if (b >= 0 && r[3]) say[b].push(r[3]); }
    $('wins').textContent = say.map((w, i) => w.length && `The ${BY[l.cars[i].id].s} ${and(w.slice(0, 2))}.`).filter(Boolean).slice(0, 3).join(' ');
  }
  function near(l) {
    const more = guest || l.cars.length < 2 || l.cars.length >= S.MAX ? [] : close(l); $('near').hidden = !more.length;
    $('near').innerHTML = more.length ? `<h3>Close to the ${esc(BY[base(l).id].s)}</h3><ul>${more.map(id => { const o = BY[id], url = `../cars/${id}/`; return `<li><a href="${url}"><i>${img(o).replace(/ data-sharp="[^"]*"/, '')}</i><b>${esc(o.n)}</b></a><p>From ${esc(o.v.price[1])}</p>${S.button(id, o.n, true)}</li>`; }).join('')}</ul>` : ''; S.paint($('near'));
  }

  // The part that sends: a name, the message as it will read, and what the other person gets.
  const words = () => { if (guest) return pick ? `I’d pick the ${BY[pick].s}.${said.w ? ` ${said.w}${/[.!?]$/.test(said.w) ? '' : '.'}` : ''}` : ''; const n = S.load().cars.filter(c => BY[c.id]).map(c => BY[c.id].s); return `${n.length === 1 ? 'A car' : count(n.length)} I’m looking at: ${and(n)}. Which one would you pick?`; };
  const read = () => { const w = words(); $('mail').hidden = !w; $('mail').innerHTML = `${esc(w)} <u>The link</u>`; };
  function panel(l) {
    const share = !!navigator.share, p = guest && pick ? BY[pick].s : '';
    $('sendH').textContent = guest ? `Send your pick back` : 'Send it to someone'; $('sendP').textContent = guest ? p ? `You’d pick the ${p}.` : 'Pick a car above first.' : 'They see your cars and notes, pick a favorite, and send it back. The link holds the list. We don’t keep a copy.';
    $('nameL').textContent = guest ? 'Your first name' : 'Your first name, if you like'; if (document.activeElement !== $('name')) $('name').value = guest ? said.n : l.name; $('whyBox').hidden = !guest; if (document.activeElement !== $('why')) $('why').value = said.w;
    $('main').textContent = share ? guest ? 'Send it back' : 'Send the list' : 'Copy the message'; $('main').disabled = $('copy').disabled = !!guest && !pick; $('copy').hidden = !share; $('peek').hidden = !!guest && !trial; $('peek').textContent = guest ? 'See what comes back' : 'See what they’ll see'; $('peek').disabled = !!guest && !pick; $('keep').hidden = !guest || trial;
    $('out').hidden = true; $('told').textContent = ''; read();
  }

  // The hall: a lamp behind each car. On a phone the cars pass one at a time, and the wall turns with them.
  const list = $('cars'), mid = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }, step = () => list.children[1] ? mid(list.children[1]) - mid(list.children[0]) : 0;
  const wall = Wall($('wall'), gap => mid(list.children[0]) - $('wall').getBoundingClientRect().left + (phone.matches && step() ? list.scrollLeft * (1 - gap / step()) : 0), () => phone.matches ? 0 : step());
  list.addEventListener('scroll', () => wall.rest(), { passive: true }); addEventListener('resize', () => wall.hang()); $('roll').addEventListener('scroll', () => { const e = $('names').firstElementChild; if (e) e.style.transform = `translateX(${-$('roll').scrollLeft}px)`; }, { passive: true });

  const mark = () => { const l = S.load(); if (!l.key) { l.key = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join(''); S.save(l); } return l; };
  const mail = () => guest ? { ...sent(guest), r: [said.n, pick, said.w] } : sent(mark());
  async function copy() {
    const u = link(mail()); try { await navigator.clipboard.writeText(`${words()}\n${u}`); $('told').textContent = 'Copied, with the link. Paste it into a chat or an email.'; $('out').hidden = true; }
    catch { $('out').hidden = false; $('url').value = u; $('url').focus(); $('url').select(); $('told').textContent = 'Copy this link and paste it into a message.'; }
  }
  async function send() { if (!navigator.share) return copy(); try { await navigator.share({ title: guest ? 'My pick' : 'My car shortlist', text: words(), url: link(mail()) }); $('told').textContent = 'Sent.'; } catch (e) { if (e.name !== 'AbortError') copy(); } }
  // A pick that came back is kept with the list. A second one from the same person replaces the first.
  function take(r) { const l = S.load(); l.got = [...l.got.filter(g => g.n !== r.n), r]; S.save(l); }
  const top = () => { scrollTo({ top: 0, behavior: 'instant' }); $('title').focus({ preventScroll: true }); };

  document.addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
    if (d.drop) { S.toggle(d.drop, BY[d.drop].n); if (!e.detail) (list.querySelector('.drop') || $('title')).focus(); return; } if (d.add) { S.toggle(d.add, BY[d.add].n); return; }
    if (b.id === 'toSend') { e.preventDefault(); $('send').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); $('name').focus({ preventScroll: true }); }
    if (b.id === 'main') send(); if (b.id === 'copy') copy();
    if (b.id === 'peek') { if (!guest) { const l = mark(); guest = unpack(pack(sent(l))); trial = true; pick = ''; said = { n: '', w: '' }; } else { take({ n: said.n, id: pick, w: said.w }); guest = null; trial = false; } draw(); top(); }
    if (b.id === 'home') { guest = null; trial = false; draw(); top(); }
    if (b.id === 'keep') { const l = S.load(), more = guest.cars.filter(c => !l.cars.some(o => o.id === c.id)); if (l.cars.length + more.length > S.MAX) return S.tell(`That would be more than ${S.MAX} cars. Remove some from your own list first.`, null, true); l.cars.push(...more.map(c => ({ id: c.id, w: '' }))); S.save(l); S.tell(more.length ? `${more.length === 1 ? 'One car' : `${more.length} cars`} added to your shortlist.` : 'They are all on your shortlist already.', null, true); }
  });
  document.addEventListener('change', e => { if (e.target.name !== 'fav') return; const id = e.target.value; if (guest) { pick = id; panel(guest); } else { const l = S.load(); l.fav = id; S.save(l); near(l); } });
  document.addEventListener('input', e => {
    const t = e.target; if (t.dataset.note) { const l = S.load(), c = l.cars.find(c => c.id === t.dataset.note); if (c) { c.w = S.text(t.value, S.NOTE); S.save(l); } }
    if (t.id === 'name') { if (guest) said.n = S.text(t.value, 24); else { const l = S.load(); l.name = S.text(t.value, 24); S.save(l); } } if (t.id === 'why') { said.w = S.text(t.value, S.NOTE); read(); }
  });
  document.addEventListener('shortlist', () => { if (!guest) draw(); });

  // Opened from a link: a pick coming back to its own list, or a list from someone else.
  function arrive() {
    const o = /^#list-/.test(location.hash) && unpack(location.hash), l = S.load(); if (!o) { if (/^#list-/.test(location.hash)) S.tell('That link isn’t complete. Ask for it again.'); return draw(); }
    if (o.key && o.key === l.key) { if (o.reply) { take(o.reply); history.replaceState(null, '', location.pathname); } return draw(); }
    if (o.reply) { o.name = o.reply.n; o.fav = o.reply.id; o.cars = o.cars.map(c => c.id === o.reply.id ? { ...c, w: o.reply.w || c.w } : c); } guest = o; trial = false; pick = ''; draw();
  }
  addEventListener('hashchange', arrive); arrive();
}
