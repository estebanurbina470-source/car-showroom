// The shortlist's page: the saved cars side by side, a note for each, and a link that sends them to someone else, who picks a favorite and sends it back.
// The link holds the whole list. Nothing is kept anywhere but on the two devices.
{
  const $ = i => document.getElementById(i), S = Shortlist, { cars, rows } = JSON.parse($('data').textContent), BY = Object.fromEntries(cars.map(c => [c.id, c])), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const and = l => l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`, img = c => { const at = '../pictures/cars/'; return `<img src="${at}${c.id}.webp"${c.big ? ` srcset="${at}${c.id}.webp 1100w, ${at}big/${c.id}.webp 2200w" sizes="(max-width:760px) 78vw, 640px"` : ''} width="1100" height="630" alt="">`; };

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
  let guest = null, trial = false, pick = '', said = { n: '', w: '' };

  const best = (r, l) => { const v = l.map(c => BY[c.id].v[r[1]]); if (l.length < 2 || !r[2] || v.some(x => !x) || new Set(v.map(x => x[2] || '')).size > 1) return -1; const n = v.map(x => x[0]), top = Math[r[2] > 0 ? 'max' : 'min'](...n), at = n.flatMap((x, i) => x === top ? [i] : []); return at.length === 1 ? at[0] : -1; };
  const who = n => n || 'Someone';
  function head(c) {
    const o = BY[c.id], url = `../cars/${c.id}/`, votes = guest ? [] : S.load().got.filter(g => g.id === c.id), mine = guest ? guest.fav === c.id : false;
    return `<th scope="col" data-id="${c.id}"><a class="shot" href="${url}" tabindex="-1" aria-hidden="true">${img(o)}</a><h2><a href="${url}">${esc(o.n)}</a></h2><small>${esc(o.t)}</small>
<label class="fav"><input type="radio" name="fav" value="${c.id}"${(guest ? pick : S.load().fav) === c.id ? ' checked' : ''}><span>${guest ? 'I’d pick this one' : 'My favorite'}</span></label>
${guest ? `${mine ? `<p class="vote"><b>${esc(who(guest.name))}</b> likes this one best.</p>` : ''}${c.w ? `<p class="vote">“${esc(c.w)}”</p>` : ''}` : `<textarea data-note="${c.id}" rows="2" maxlength="${S.NOTE}" placeholder="Add a note" aria-label="Note about the ${esc(o.n)}">${esc(c.w)}</textarea><button type="button" class="drop" data-drop="${c.id}">Remove</button>${votes.map(g => `<p class="vote"><b>${esc(who(g.n))}</b> would pick this one.${g.w ? ` “${esc(g.w)}”` : ''}</p>`).join('')}`}</th>`;
  }
  function draw(focus) {
    const l = guest || S.load(); l.cars = l.cars.filter(c => BY[c.id]); const n = l.cars.length, names = l.cars.map(c => BY[c.id].s), votes = guest ? [] : l.got.filter(g => l.cars.some(c => c.id === g.id));
    $('none').hidden = !!n; $('some').hidden = !n; $('send').hidden = !n; document.body.classList.toggle('guest', !!guest); if (!n) return;
    $('title').textContent = guest ? `${who(trial ? S.load().name : guest.name)} sent you a shortlist` : 'Your shortlist'; document.title = $('title').textContent;
    $('lead').textContent = guest ? 'Pick the one you’d choose, then send it back.' : votes.length ? votes.map(g => `${who(g.n)} would pick the ${BY[g.id].s}.`).join(' ') : `${n === 1 ? 'One car' : `${n} cars`}, saved on this device only.`;
    $('go').innerHTML = `<a href="#send" id="toSend">${guest ? 'Send your pick' : 'Send the list'}</a>${n > 1 && n < 4 ? `<a href="../showroom.html#${l.cars.map(c => c.id).join('--')}">See them in 3D</a>` : ''}${trial ? '<button type="button" id="home">Back to my list</button>' : ''}`;
    $('some').style.setProperty('--n', n);
    $('table').innerHTML = `<thead><tr><td></td>${l.cars.map(head).join('')}</tr></thead><tbody>${rows.map(r => { const b = best(r, l.cars); return l.cars.some(c => BY[c.id].v[r[1]]) ? `<tr><th scope="row">${r[0]}</th>${l.cars.map((c, i) => { const v = BY[c.id].v[r[1]]; return `<td>${v ? `${b === i ? `<b>${esc(v[1])}</b>` : esc(v[1])}${v[3] ? `<small>${esc(v[3])}</small>` : ''}` : '<span class="soft">Not listed</span>'}</td>`; }).join('')}</tr>` : ''; }).join('')}</tbody>`;
    const base = l.cars.find(c => c.id === l.fav) || l.cars[0], more = guest || n >= S.MAX ? [] : BY[base.id].near.filter(id => !l.cars.some(c => c.id === id)).slice(0, 3);
    $('more').hidden = !more.length; $('more').innerHTML = more.length ? `<span>Close to the ${esc(BY[base.id].s)}:</span>${more.map(id => S.button(id, BY[id].n, true).replace('<span>Save</span>', `<span>${esc(BY[id].n)}</span>`).replace('data-save', 'data-add').replace(' save', ' save')).join('')}` : '';
    panel(l, names); if (focus) $(focus)?.focus({ preventScroll: true });
  }

  // The white part: a name, the way to send, and what the other person gets.
  function panel(l, names) {
    const share = !!navigator.share, p = guest && pick ? BY[pick].s : '';
    $('sendH').textContent = guest ? `Send your pick back` : 'Send it to someone'; $('sendP').textContent = guest ? p ? `You’d pick the ${p}.` : 'Pick a car above first.' : 'They see your cars and notes, pick a favorite, and send it back. The link holds the list. We don’t keep a copy.';
    $('nameL').textContent = guest ? 'Your first name' : 'Your first name, if you like'; if (document.activeElement !== $('name')) $('name').value = guest ? said.n : l.name; $('whyBox').hidden = !guest; if (document.activeElement !== $('why')) $('why').value = said.w;
    $('main').textContent = share ? guest ? 'Send it back' : 'Send the list' : 'Copy the link'; $('main').disabled = $('copy').disabled = !!guest && !pick; $('copy').hidden = !share; $('peek').hidden = !!guest && !trial; $('peek').textContent = guest ? 'See what comes back' : 'See what they’ll see'; $('peek').disabled = !!guest && !pick; $('keep').hidden = !guest || trial;
    $('out').hidden = true; $('told').textContent = ''; panel.words = guest ? `I’d pick the ${p}.` : `${names.length === 1 ? 'A car' : `${names.length} cars`} I’m looking at: ${and(names)}. Which one would you pick?`;
  }
  const mark = () => { const l = S.load(); if (!l.key) { l.key = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join(''); S.save(l); } return l; };
  const mail = () => guest ? { ...sent(guest), r: [said.n, pick, said.w] } : sent(mark());
  async function copy() {
    const u = link(mail()); try { await navigator.clipboard.writeText(u); $('told').textContent = 'Link copied. Paste it into a message.'; $('out').hidden = true; }
    catch { $('out').hidden = false; $('url').value = u; $('url').focus(); $('url').select(); $('told').textContent = 'Copy this link and paste it into a message.'; }
  }
  async function send() { if (!navigator.share) return copy(); try { await navigator.share({ title: guest ? 'My pick' : 'My car shortlist', text: panel.words, url: link(mail()) }); $('told').textContent = 'Sent.'; } catch (e) { if (e.name !== 'AbortError') copy(); } }
  // A pick that came back is kept with the list. A second one from the same person replaces the first.
  function take(r) { const l = S.load(); l.got = [...l.got.filter(g => g.n !== r.n), r]; S.save(l); }
  const top = () => { scrollTo({ top: 0, behavior: 'instant' }); $('title').focus({ preventScroll: true }); };

  document.addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
    if (d.drop) { S.toggle(d.drop, BY[d.drop].n); return; } if (d.add) { S.toggle(d.add, BY[d.add].n); return; }
    if (b.id === 'toSend') { e.preventDefault(); $('send').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); $('name').focus({ preventScroll: true }); }
    if (b.id === 'main') send(); if (b.id === 'copy') copy();
    if (b.id === 'peek') { if (!guest) { const l = mark(); guest = unpack(pack(sent(l))); trial = true; pick = ''; said = { n: '', w: '' }; } else { take({ n: said.n, id: pick, w: said.w }); guest = null; trial = false; } draw(); top(); }
    if (b.id === 'home') { guest = null; trial = false; draw(); top(); }
    if (b.id === 'keep') { const l = S.load(), more = guest.cars.filter(c => !l.cars.some(o => o.id === c.id)); if (l.cars.length + more.length > S.MAX) return S.tell(`That would be more than ${S.MAX} cars. Remove some from your own list first.`, null, true); l.cars.push(...more.map(c => ({ id: c.id, w: '' }))); S.save(l); S.tell(more.length ? `${more.length === 1 ? 'One car' : `${more.length} cars`} added to your shortlist.` : 'They are all on your shortlist already.', null, true); }
  });
  document.addEventListener('change', e => { if (e.target.name !== 'fav') return; const id = e.target.value; if (guest) { pick = id; panel(guest, []); } else { const l = S.load(); l.fav = id; S.save(l); draw(); $('table').querySelector(`input[value="${id}"]`)?.focus({ preventScroll: true }); } });
  document.addEventListener('input', e => {
    const t = e.target; if (t.dataset.note) { const l = S.load(), c = l.cars.find(c => c.id === t.dataset.note); if (c) { c.w = S.text(t.value, S.NOTE); S.save(l); } }
    if (t.id === 'name') { if (guest) said.n = S.text(t.value, 24); else { const l = S.load(); l.name = S.text(t.value, 24); S.save(l); } } if (t.id === 'why') said.w = S.text(t.value, S.NOTE);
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
