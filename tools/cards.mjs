// A car as a card: its picture on a light ground, its name, its price, and what it takes each month. The home page, the pages of the brands and the body types, and the answers to a question (js/answer.js) all show the same card. Its look is css/cards.css.

// Where a car stands in its picture: its nose, tail, roof and wheels (data/small.json). With these it is placed by what one sees of it, not by the empty edge of the picture.
export const spot = ({ cars, tall }, { id }) => { const [n, t] = cars[id], [r, z] = tall[id]; return `--nose:${n};--tail:${t};--roof:${r};--road:${z};--ar:${((t - n) / (z - r) / (630 / 1100)).toFixed(3)}`; };

// A brand as a part of an address: "mercedes-benz".
export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

// The monthly cost in a few words (Facts.month): "about $1,039", and "about $1,007 + gas" where nobody has published how much a car uses. Without its insurance or upkeep there is no figure to give. A phone has no room for the "about" on a card, so there the line above the cards says that these are estimates.
export const monthly = (F, m) => `Monthly cost ${F.months(m).replace(/^about (\S+)/, '<span class="ab">about </span><strong>$1</strong>')}`;

// A few facts about a car, in one line: what it is, where the page doesn't say so already (kind), then what people ask for first.
export const facts = ({ OPEN = [] }) => {
  const plug = c => c.also?.[0] || OPEN.find(o => o.id === c.id), pulls = c => Math.max(c.tow || 0, ...(c.pulls || []).map(p => p.tow)), up = t => t.replace(/^[a-z]/, x => x.toUpperCase());
  const kind = c => up(`${c.fuel === 'Electric' ? 'electric ' : /ybrid/.test(c.fuel) ? 'hybrid ' : c.type === 'SUV' && c.seats > 5 ? 'three-row ' : ''}${c.type === 'Truck' ? 'truck' : c.type === 'Sedan' ? 'sedan' : 'SUV'}`);
  const fuel = c => c.fuel === 'Electric' ? c.range && `${c.range} miles of range` : c.mpg && `${c.mpg} mpg${plug(c)?.mpg - c.mpg > 1 ? `, ${plug(c).mpg} as a hybrid` : ''}`;
  return { kind, pulls, line: (c, first) => up([first, c.type !== 'Truck' && `${c.seats} seats`, c.type === 'Truck' && pulls(c) && `tows up to ${pulls(c).toLocaleString('en-US')} lb`, fuel(c)].filter(Boolean).join(', ')) };
};

// What the monthly cost of these cars is made of, in one short line above them.
export const made = l => { const volt = l.filter(c => c.fuel === 'Electric').length; return `Monthly cost: loan, insurance, ${!volt ? 'gas' : volt === l.length ? 'charging' : 'fuel'} and upkeep.`; };

// c: a car, or the hybrid of a gas model. to: where the card leads. title: what it is called here. line: a few facts below the figures. say and act: a sentence and a button for a card that has the room. more: attributes for the script of a page.
export const card = ({ F, stands, still, heart, esc, usd, name }, c, root, { to, title = name(c), line = '', say = '', act = '', sizes, lazy, more = '' }) => `<li${more && ` ${more}`}><a href="${to}"><span class="pic"><i style="${spot(stands, c)}">${still(c, root, sizes, lazy)}</i></span><b>${esc(title)}</b><span class="cash"><span>From <strong>${usd(c.price)}</strong></span> <span>${monthly(F, F.month(c))}</span></span>${line ? `<span class="why">${line}</span>` : ''}${say ? `<span class="say">${say}</span>` : ''}${act ? `<span class="btn main">${act}</span>` : ''}</a>${heart(c.id, F.name({ ...c, model: c.kin || c.model }))}</li>`;
