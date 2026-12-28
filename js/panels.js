// One picture per part of the car, drawn from that car's own figures. Used in the rows of pictures and in the sheet with a part's facts.
// A picture whose main figure is missing is left out, and a part of one that nobody confirmed is not drawn.
const Panels = (() => {
  const F = Facts, { usd } = F, W = 332, r1 = v => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // A drawing with a spoken description, and an optional line under it.
  const pic = (id, h, say, inside, note = '', more = '') => `<figure class="pn pn-${id}"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${say.replace(/"/g, '&quot;')}">${inside}</svg>${more}${note ? `<figcaption>${note}</figcaption>` : ''}</figure>`;
  const text = (x, y, s, cls = '', at = 'middle') => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${at}" class="${cls}">${s}</text>`;
  const line = (x1, y1, x2, y2, cls = '') => `<path class="${cls}" d="M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}"/>`;
  const box = (x, y, w, h, r, cls = '') => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${r}" class="${cls}"/>`;
  // A measuring line with end marks, along x or y.
  const across = (x1, x2, y) => `<path class="dim" d="M${r1(x1)} ${y - 5}v10M${r1(x2)} ${y - 5}v10M${r1(x1)} ${y}H${r1(x2)}"/>`, up = (y1, y2, x) => `<path class="dim" d="M${x - 5} ${r1(y1)}h10M${x - 5} ${r1(y2)}h10M${x} ${r1(y1)}V${r1(y2)}"/>`;
  // The car from above, nose to the left.
  const above = (x, y, w, h) => box(x, y, w, h, h * .26, 'body') + `<path class="glass" d="M${r1(x + w * .27)} ${r1(y + h * .14)}Q${r1(x + w * .22)} ${r1(y + h / 2)} ${r1(x + w * .27)} ${r1(y + h * .86)}L${r1(x + w * .37)} ${r1(y + h * .78)}V${r1(y + h * .22)}ZM${r1(x + w * .93)} ${r1(y + h * .18)}Q${r1(x + w * .96)} ${r1(y + h / 2)} ${r1(x + w * .93)} ${r1(y + h * .82)}L${r1(x + w * .86)} ${r1(y + h * .76)}V${r1(y + h * .24)}Z"/>`;
  const pick = (name, side, on, words) => `<button type="button" data-side="${side}" aria-pressed="${on}">${words}</button>`;

  const DRAW = {
    // Seen from above in a common 9 by 18 foot space.
    size({ c, U, know }) {
      if (!c.len || !c.wid) return ''; const tall = know('height', c.hgt), k = 1.03, x = 3, y = 3, sw = 216 * k, sh = 108 * k, w = c.len * k, h = c.wid * k, cx = c.len > 216 ? x + 2 : x + (sw - w) / 2, cy = y + (sh - h) / 2, end = 216 - c.len, side = 108 - c.wid, m = Math.max(x + sw, cx + w) + 16;
      return pic('size', 117, `The car from above in a 9 by 18 foot parking space. It is ${U.len(c.len)} long and ${U.len(c.wid)} wide.`,
        `<path class="paint" d="M${x + sw} ${y}H${x}V${y + sh}H${x + sw}"/>` + above(cx, cy, w, h) + text(cx + w * .615, y + sh / 2 + 6, U.len(c.len), 'mid') + up(cy, cy + h, m) + text(m + 9, y + sh / 2 + 1, U.len(c.wid), 'mid', 'start') + text(m + 9, y + sh / 2 + 18, 'wide', 'soft', 'start'),
        `In a common 9 by 18 foot parking space, ${end >= 0 ? `you have ${U.len(r1(end))} left end to end and ${U.len(r1(side))} side to side.` : `it sticks out by ${U.len(r1(-end))} and has ${U.len(r1(side))} left side to side.`}${tall ? ` It is ${U.len(tall)} tall.` : ''}`);
    },
    // A dial for horsepower, with every similar car marked on it, and the wheels that are driven.
    power({ c, cars, kind }) {
      if (!c.hp) return ''; const all = F.mates(c, cars).map(o => o.hp).filter(Boolean).sort((a, b) => a - b), top = Math.max(300, Math.ceil(Math.max(c.hp, ...all) / 100) * 100), mid = all.length > 3 ? all[all.length >> 1] : null, X = 104, Y = 104, R = 84;
      const at = (hp, r) => { const a = Math.PI * (1 - hp / top); return [X + Math.cos(a) * r, Y - Math.sin(a) * r]; }, tick = (hp, a, b, cls) => line(...at(hp, a), ...at(hp, b), cls), arc = (hp, cls) => { const [x, y] = at(hp, R); return `<path class="${cls}" pathLength="1" d="M${X - R} ${Y}A${R} ${R} 0 0 1 ${r1(x)} ${r1(y)}"/>`; };
      const drive = { Front: [1, 0], Rear: [0, 1], All: [1, 1], Four: [1, 1] }[c.drive], x0 = 250, wheel = (x, y, on) => box(x - 8, y - 15, 16, 30, 5, on ? 'lit' : 'dull');
      return pic('power', 128, `${c.hp} horsepower on a dial that runs to ${top}.${mid ? ` The middle of ${all.length} similar cars is ${mid}.` : ''}${drive ? ` ${F.DRIVE[c.drive] || c.drive} wheels are driven.` : ''}`,
        arc(top, 'rail') + arc(c.hp, 'fill') + all.map(h => tick(h, R - 14, R - 21, 'peer')).join('') + `<g class="needle" style="--turn:${r1(180 * c.hp / top)}deg;transform-origin:${X}px ${Y}px">${line(X, Y, X - R + 16, Y, 'hand')}</g><circle cx="${X}" cy="${Y}" r="6" class="hub"/>` + text(X - R, Y + 20, '0', 'soft') + text(X + R, Y + 20, top + ' hp', 'soft')
        + (drive ? line(x0, 24, x0, 92, 'axle') + line(x0 - 24, 24, x0 + 24, 24, 'axle') + line(x0 - 24, 92, x0 + 24, 92, 'axle') + [[-26, 24, 0], [26, 24, 0], [-26, 92, 1], [26, 92, 1]].map(([dx, y, i]) => wheel(x0 + dx, y, drive[i])).join('') + text(x0 + 42, 29, 'Front', drive[0] ? '' : 'soft', 'start') + text(x0 + 42, 97, 'Rear', drive[1] ? '' : 'soft', 'start') : ''),
        [all.length > 3 && `Each small mark is another of the ${all.length + 1} ${kind} here. The middle one has ${mid} hp.`, drive && 'Filled wheels are the driven ones.'].filter(Boolean).join(' '));
    },
    // Miles from one tank or one charge, as a road.
    fuel({ c, U, know }) {
      const tank = know('tank', c.tank), gas = !c.range && c.mpg && tank ? Math.round(c.mpg * tank / 10) * 10 : null, far = c.range || gas; if (!far) return ''; const top = Math.max(700, Math.ceil(far / 100) * 100), x = d => 8 + d / top * 316, plug = c.evOnly, bars = c.city && c.hwy ? [['City', c.city], ['Highway', c.hwy]] : [], best = Math.max(...bars.map(b => b[1]), 1);
      return pic('fuel', bars.length ? 126 : 66, `About ${U.dist(far)} on ${c.range ? 'a full battery' : 'one tank'}.${bars.map(b => ` ${b[0]}: ${U.mpg(b[1])}.`).join('')}`,
        box(4, 22, 324, 24, 12, 'road') + line(16, 34, 316, 34, 'dash') + box(4, 22, x(far) - 4, 24, 12, 'fill grow') + (plug ? box(4, 22, Math.max(24, x(plug) - 4), 24, 12, 'spark') : '') + text(clamp(x(far), 174, 328), 15, `${U.dist(far)} on ${c.range ? 'one charge' : 'one tank'}`, 'mid', 'end') + text(4, 62, '0', 'soft', 'start') + text(328, 62, U.dist(top), 'soft', 'end')
        + bars.map(([n, v], i) => text(4, 91 + i * 26, n, '', 'start') + box(76, 80 + i * 26, v / best * 170, 14, 4, 'bar grow') + text(76 + v / best * 170 + 9, 92 + i * 26, U.mpg(v), 'strong', 'start')).join(''),
        c.range ? 'Cold weather and fast highways shorten it.' : `Worked out from the ${U.tank ? U.tank(tank) : tank + '-gallon'} tank and the combined figure.${plug ? ` The white part is the first ${U.dist(plug)}, on electricity from a full charge, and it comes on top.` : ''}`);
    },
    // A driver from the side: legs and head.
    'front-seats'({ c, U, spec }) {
      const leg = c.legF, head = spec('frontHead'), wide = spec('frontShoulder'); if (!leg) return '';
      return pic('front', 146, `A driver from the side. ${U.len(leg)} for the legs${head ? `, ${U.len(head)} from seat to roof` : ''}${wide ? `, ${U.len(wide)} across the shoulders` : ''}.`,
        `<path class="shell" d="M22 118C24 104 40 100 66 98L112 88L150 30Q156 20 170 18L306 14"/><path class="seat" d="M236 40L222 98Q220 106 210 106L166 104"/><path class="seat" d="M242 20L239 32"/><circle cx="218" cy="34" r="12" class="man"/><path class="limb" d="M214 57L204 93L150 88L112 116L100 112"/><path class="arm" d="M210 64L178 78L148 66"/><path class="wheel" d="M154 52L142 76"/>`
        + across(100, 206, 132) + text(153, 126, U.len(leg), 'tag') + (head ? up(18, 98, 268) + text(279, 57, U.len(head), 'mid', 'start') + text(279, 74, 'head', 'soft', 'start') : ''),
        `${wide ? `${U.len(wide)} across the shoulders. ` : ''}Not drawn to scale. Legroom is measured with the seat all the way back.`);
    },
    // The bench from the front, shared by two or by three.
    'rear-seats'({ c, U, spec }) {
      const wide = spec('rearShoulder'), head = spec('rearHead'), leg = c.legR; if (!leg) return ''; if (!wide) return '';
      const seat = (x, w) => box(x + w / 2 - 14, 4, 28, 18, 6, 'seat2') + box(x + 2, 26, w - 4, 52, 9, 'seat2') + box(x + 2, 81, w - 4, 20, 7, 'seat2'), man = x => `<circle cx="${r1(x)}" cy="26" r="11" class="man"/><path class="man" d="M${r1(x - 21)} 88V56Q${r1(x - 21)} 42 ${r1(x - 7)} 42H${r1(x + 7)}Q${r1(x + 21)} 42 ${r1(x + 21)} 56V88Z"/>`, full = 246, set = n => `<g class="when" data-when="${n}">${(n === 2 ? [.5, 2.5] : [.5, 1.5, 2.5]).map(i => man(4 + full * i / 3) + text(4 + full * i / 3, 74, U.len(wide / n), 'tag')).join('')}</g>`;
      return pic('rear', 128, `The back seat from the front, ${U.len(wide)} across the shoulders. Three people get ${U.len(wide / 3)} each, two get ${U.len(wide / 2)}.`,
        [0, 1, 2].map(i => seat(4 + i * full / 3, full / 3)).join('') + set(2) + set(3) + across(4, 4 + full, 115) + text(262, 120, U.len(wide), 'mid', 'start') + (head ? text(262, 46, U.len(head), 'mid', 'start') + text(262, 63, 'head', 'soft', 'start') : ''),
        '', `<div class="flip" role="group" aria-label="People in the back seat">${pick('', 3, true, '3 people')}${pick('', 2, false, '2 people')}</div>`).replace('class="pn', 'data-side="3" class="pn');
    },
    // Both displays at their real sizes next to a phone.
    screen({ c, spec }) {
      const mid = c.screenIn, dash = spec('cluster'), n = spec('speakers'); if (!mid) return ''; const k = Math.min(12.4, 322 / (2.8 + mid * .872 + (dash || 0) * .936 + 2)), shape = (d, r) => { const h = d / Math.hypot(r, 1); return [h * r * k, h * k]; }, [mw, mh] = shape(mid, 16 / 9), [dw, dh] = dash ? shape(dash, 8 / 3) : [0, 0], [pw, ph] = [2.8 * k, 5.8 * k], gap = 12, all = dw + (dw && gap) + mw + gap + pw, x = (W - all) / 2, base = 82, mx = x + dw + (dw && gap), px = mx + mw + gap;
      return pic('screen', 108, `${dash ? `Driver display, ${dash} inches. ` : ''}Center screen, ${mid} inches. A phone beside them for size.`,
        (dash ? box(x, base - dh, dw, dh, 5, 'glow') + [.24, .76].map(f => `<path class="ring" d="M${r1(x + dw * f - 17)} ${r1(base - dh / 2 + 11)}A19 19 0 1 1 ${r1(x + dw * f + 17)} ${r1(base - dh / 2 + 11)}"/>`).join('') + text(x + dw / 2, 100, `Driver, ${dash} in`) : '')
        + box(mx, base - mh, mw, mh, 5, 'glow') + `<path class="street" d="M${r1(mx + 8)} ${r1(base - mh * .3)}H${r1(mx + mw - 8)}M${r1(mx + mw * .3)} ${r1(base - mh + 6)}V${r1(base - 6)}M${r1(mx + mw * .72)} ${r1(base - mh + 6)}V${r1(base - 6)}"/><path class="route" pathLength="1" d="M${r1(mx + mw * .3)} ${r1(base - 8)}V${r1(base - mh * .3)}H${r1(mx + mw * .72)}V${r1(base - mh + 9)}"/>` + text(mx + mw / 2, 100, `Center, ${mid} in`) + box(px, base - ph, pw, ph, 6, 'phone') + text(px + pw / 2, 100, 'Phone', 'soft'),
        `Drawn to the same scale. Exact shapes may differ.${n ? ` ${n} speakers.` : ''}`);
    },
    // The space behind the seats as a box. Folding the seats stretches it as much as the space grows.
    cargo({ c, U, spec }) {
      const v = c.cargo, max = c.cargoMax; if (!v) return ''; const l = spec('cargoLen'), w = spec('cargoWidthMin'), h = spec('cargoHtMin'), k = 2.1, H = (h || 30) * k, D = (w || 40) * k * .8, L = (l || v * 1728 / 1300) * k, grow = max ? max / v : 1, ox = D * .5, oy = D * .28, y = 12 + oy + H;
      const crate = (len, cls) => { const x = 14; return `<g class="${cls}"><path class="face" d="M${x} ${r1(y)}h${r1(len)}v${r1(-H)}h${r1(-len)}Z"/><path class="face top" d="M${x} ${r1(y - H)}l${r1(ox)} ${r1(-oy)}h${r1(len)}l${r1(-ox)} ${r1(oy)}Z"/><path class="face end" d="M${r1(x + len)} ${r1(y)}l${r1(ox)} ${r1(-oy)}v${r1(-H)}l${r1(-ox)} ${r1(oy)}Z"/></g>`; }, S = Math.min(1, (W - 100 - ox) / (L * grow)), a = L * S, b = L * grow * S;
      return pic('cargo', r1(y + 24), `${U.vol(v)} ${F.cargoKind(c)}${max ? `, ${U.vol(max)} with the seats folded` : ''}.${l ? ` The floor is ${U.len(l)} long.` : ''}${w ? ` It is ${U.len(w)} wide at the narrowest point.` : ''}`,
        (max ? `<g class="when" data-when="down">${crate(b, 'crate big')}${text(14 + b / 2, y - H / 2 + 6, U.vol(max), 'mid')}</g>` : '') + `<g class="when" data-when="up">${crate(a, 'crate')}${text(14 + a / 2, y - H / 2 + 6, U.vol(v), 'tag2')}${l ? text(14 + a / 2, y + 18, U.len(l) + ' long', '') : ''}${w ? text(14 + a + ox * .5 + 12, y - 4, U.len(w) + ' wide', '', 'start') : ''}${h ? text(14 + a + ox + 9, y - oy - H / 2, U.len(h) + ' high', '', 'start') : ''}</g>`,
        max ? 'Folded, the box grows as much as the space does.' : '', max ? `<div class="flip" role="group" aria-label="Back seats">${pick('', 'up', true, 'Seats up')}${pick('', 'down', false, 'Seats folded')}</div>` : '').replace('class="pn', 'data-side="up" class="pn');
    },
    // The underside from the side at true scale, with the steepest ramps it clears and a curb.
    underneath({ c, U, spec }) {
      const gap = c.clearance ?? c.clear, len = c.len, wb = c.wb; if (!gap || !len || !wb) return ''; const nose = spec('approach'), tail = spec('departure'), k = 236 / len, x0 = 48, g = 104, over = (len - wb) * .46, r = 14 * k, f = x0 + over * k, b = f + wb * k, u = g - gap * k, ramp = (deg, x, dir) => { const run = 50, t = Math.tan(deg * Math.PI / 180); return `<path class="ramp" d="M${r1(x)} ${g}h${dir * run}v${r1(-run * t)}Z"/>`; }, e = x0 + len * k, hi = g - (c.hgt || 66) * k;
      return pic('ground', 130, `${U.len(gap)} under the car.${nose ? ` It can climb a ramp of ${nose} degrees` : ''}${tail ? ` and leave one of ${tail} degrees without scraping.` : ''}`,
        `<path class="body" d="M${x0} ${r1(u - 4)}V${r1(g - 34 * k)}Q${x0 + 2} ${r1(g - 40 * k)} ${r1(x0 + 24 * k)} ${r1(g - 42 * k)}L${r1(x0 + 48 * k)} ${r1(g - 44 * k)}L${r1(x0 + 72 * k)} ${r1(hi + 3)}Q${r1(x0 + 76 * k)} ${r1(hi)} ${r1(x0 + 84 * k)} ${r1(hi)}H${r1(e - 26 * k)}Q${r1(e - 14 * k)} ${r1(hi)} ${r1(e - 9 * k)} ${r1(hi + 9)}L${r1(e)} ${r1(g - 40 * k)}V${r1(u - 4)}L${r1(e - 12 * k)} ${r1(u)}H${r1(x0 + 12 * k)}Z"/>`
        + box(f + r + 4, u, b - f - 2 * r - 8, gap * k, 1, 'gap') + box((f + b) / 2 - 11, g - 6 * k, 22, 6 * k, 1, 'curb') + [f, b].map(x => `<circle cx="${r1(x)}" cy="${r1(g - r)}" r="${r1(r)}" class="tire"/>`).join('') + (nose ? ramp(nose, f - r * .55, -1) + text(2, 74, nose + '°', 'mid', 'start') : '') + (tail ? ramp(tail, b + r * .55, 1) + text(330, 74, tail + '°', 'mid', 'end') : '') + line(0, g, W, g, 'floor') + text((f + b) / 2, 122, gap > 6 ? `${U.len(gap)} of space, clears a 6-inch curb` : `${U.len(gap)} of space, less than a 6-inch curb`, ''),
        nose && tail ? `Drives up a ramp of ${nose}° and off one of ${tail}° without scraping.` : 'The filled strip is the open space under the car.');
    },
    // Crash results where the hit lands, then the insurance institute's tests as a row of lights.
    safety({ c, rows }) {
      const t = c.crash || {}, all = c.stars, star = n => n ? `${'★'.repeat(n)}<tspan class="off">${'★'.repeat(5 - n)}</tspan>` : '', own = rows.filter(r => /^IIHS: /.test(r.name)), good = own.filter(r => /^Good/.test(r.value)), rest = own.filter(r => !/^Good/.test(r.value)); if (!all && !t.frontal && !t.side && !own.length) return '';
      const spot = (n, x, y, tx, ty, name, at) => n ? `<circle cx="${x}" cy="${y}" r="7" class="hit"/><circle cx="${x}" cy="${y}" r="13" class="wave"/>` + text(tx, ty, name, '', at) + (name === 'Side' ? text(tx + 34, ty + 1, star(n), 'stars', at) : text(tx, ty + 19, star(n), 'stars', at)) : '', known = t.frontal || t.side || t.rollover;
      return pic('safety', known ? 126 : 48, [all && `Overall ${all} of 5 stars.`, t.frontal && `Front crash ${t.frontal} of 5 stars.`, t.side && `Side crash ${t.side} of 5 stars.`, t.rollover && `Rollover ${t.rollover} of 5 stars.`].filter(Boolean).join(' ') || 'Insurance institute crash tests',
        known ? above(134, 41, 150, 56) + spot(t.frontal, 134, 69, 4, 60, 'Front', 'start') + spot(t.side, 186, 96, 201, 119, 'Side', 'start') + (t.rollover ? text(4, 14, 'Rollover', '', 'start') + text(4, 33, star(t.rollover), 'stars', 'start') : '') + (all ? text(328, 14, 'Overall', '', 'end') + text(328, 33, star(all), 'stars', 'end') : text(328, 16, 'No overall rating yet', 'soft', 'end')) : text(4, 18, 'Overall', '', 'start') + text(4, 40, star(all), 'stars big', 'start'),
        own.length ? `<b>${good.length} of ${own.length}</b> insurance institute tests: Good.${rest.map(r => ` ${r.name.replace('IIHS: ', '').replace(/^./, m => m.toUpperCase())}: ${r.value}.`).join('')}` : '');
    },
    // What it can pull next to what it weighs.
    towing({ c, U }) {
      if (!c.tow || !c.weight) return ''; const fit = 290 / (Math.sqrt(c.weight) * 1.7 + Math.sqrt(c.tow) * 1.3), s = v => Math.sqrt(v) * fit, a = s(c.weight), b = s(c.tow), g = 14 + Math.max(a * .56, b * .5), x = 8, h = g + 26;
      return pic('tow', r1(h), `It weighs ${U.lb(c.weight)} and pulls up to ${U.lb(c.tow)}.`, box(x, g - a * .56, a * 1.7, a * .56 - 8, 8, 'body') + [.4, 1.3].map(i => `<circle cx="${r1(x + a * i)}" cy="${g - 7}" r="8" class="tire"/>`).join('') + line(x + a * 1.7, g - 12, x + a * 1.7 + 22, g - 12, 'axle') + box(x + a * 1.7 + 22, g - 14 - b * .5, b * 1.3, b * .5, 4, 'load') + `<circle cx="${r1(x + a * 1.7 + 22 + b * .65)}" cy="${g - 7}" r="7" class="tire"/>` + line(0, g + 1, W, g + 1, 'floor') + text(4, h - 5, `Weighs ${U.lb(c.weight)}`, 'soft', 'start') + text(328, h - 5, `Pulls ${U.lb(c.tow)}`, 'strong', 'end'), 'The bigger a block, the heavier it is.');
    },
    // The wheel from the side, with the tire around it.
    wheels({ c, U, spec, rows }) {
      const rim = c.wheelIn, size = rows.map(r => /(\d{3})\/(\d\d)R(\d\d)/.exec(r.plain || '')).find(m => m && +m[3] === rim), turn = spec('turning'); if (!rim) return ''; const out = size ? rim + 2 * size[1] * size[2] / 2540 : null, R = 56, k = R / ((out || rim * 1.55) / 2), r = rim / 2 * k, X = 66, Y = 62;
      return pic('wheels', 124, `A ${rim}-inch wheel${out ? ` inside a tire ${out.toFixed(0)} inches tall` : ''}.`, `<circle cx="${X}" cy="${Y}" r="${R - 1}" class="rubber"/><circle cx="${X}" cy="${Y}" r="${r1(r)}" class="alloy"/>${[...Array(5)].map((_, i) => `<path class="spoke" d="M${X} ${Y}L${r1(X + Math.sin(i * 1.2566) * (r - 3))} ${r1(Y - Math.cos(i * 1.2566) * (r - 3))}"/>`).join('')}<circle cx="${X}" cy="${Y}" r="7" class="hub"/>` + across(X - r, X + r, Y) + text(150, 34, `${rim}-inch wheel`, 'mid', 'start') + (out ? text(150, 64, `${U.len(r1(out))} tall with the tire`, '', 'start') + text(150, 84, size[0], 'soft', 'start') : '') + (turn ? text(150, 110, `Turns around in ${turn} ft`, '', 'start') : ''));
    },
    // A receipt for the years you keep it.
    ownership({ mile }) {
      if (!mile) return '';
      return `<figure class="pn pn-bill"><dl>${mile.parts.map(([k, name, v]) => `<div><dt>${{ dest: 'delivery', interest: 'loan interest', upkeep: 'upkeep' }[k] || name}${F.GUESSED.includes(k) ? '<sup>*</sup>' : ''}</dt><dd>${usd(v)}</dd></div>`).join('')}</dl><p><span>${mile.years} years</span><b>${usd(mile.all)}</b></p><figcaption>About ${mile.text} a mile, after selling it. *Estimated.</figcaption></figure>`;
    },
  };
  // o: { c, U, cars, rows, spec, know, mile, paints, kind }. `spec` reads this version's researched figure. `know` falls back to the basic one only for a car without research.
  const draw = (id, o) => { try { return DRAW[id]?.(o) || ''; } catch (e) { console.warn(e); return ''; } };
  // The trunk under the picture: its figure with the seats folded, and a plain box that stretches by as much as the space grows.
  const flip = `<div class="flip" role="group" aria-label="Back seats">${pick('', 'up', true, 'Seats up')}${pick('', 'down', false, 'Seats folded')}</div>`;
  function trunk(c, U) {
    const H = 60, X = 32, Y = 18, a = 74, b = a * c.cargoMax / c.cargo, crate = l => `<path class="face" d="M1 ${Y + H}h${r1(l)}v${-H}h${r1(-l)}Z"/><path class="face top" d="M1 ${Y}l${X} ${1 - Y}h${r1(l)}l${-X} ${Y - 1}Z"/><path class="face" d="M${r1(1 + l)} ${Y + H}l${X} ${1 - Y}v${-H}l${-X} ${Y - 1}Z"/>`;
    return `<p class="fig when" data-when="down">${U.vol(c.cargoMax)} <span>with the back seats folded</span></p><svg class="crate" viewBox="0 0 ${r1(b + X + 2)} ${Y + H + 1}" aria-hidden="true"><g class="when" data-when="up">${crate(a)}</g><g class="when" data-when="down">${crate(b)}</g></svg>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest?.('.flip button'); if (!b) return; b.closest('[data-side]:not(button)').dataset.side = b.dataset.side; b.parentNode.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); });
  return { draw, trunk, flip };
})();
