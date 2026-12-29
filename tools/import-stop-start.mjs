// Which gas cars switch their engine off at a red light, from the shared list (`node tools/import-stop-start.mjs /mnt/project-files/car-details/stop-start.json`) into data/stop-start.json, for tools/road.mjs.
// `has`: true, false, or null where nobody confirmed it. `year`: the model year the source is about. `off`: how to keep the engine running, only where the maker or the source says so.
// `who`: a sentence for cars whose other versions differ from the one we start with, in our words after the note in the list.
import { readFileSync, writeFileSync } from 'node:fs';
const WHO = {
  'ford-f-150': 'The V8, the Raptor and the 3.5-liter with rear-wheel drive don’t have it anymore.',
  'hyundai-elantra': 'Only the SE has it. The other gas versions don’t.',
  'ram-1500': 'The V8 doesn’t have it anymore.',
};
const from = process.argv[2]; if (!from) throw new Error('Which file?');
const list = JSON.parse(readFileSync(from, 'utf8')), low = t => t[0].toLowerCase() + t.slice(1);
const off = t => t && `To keep it running, ${low(t.replace(/^On the screen: Settings/, 'Open Settings on the screen').replace(/ The source does not say.*$/, '').replace('It comes back on at the next start.', 'At the next start the system is on again.'))}`;
const out = Object.entries(list).sort(([a], [b]) => a < b ? -1 : 1).map(([id, { has, off: how, year, src, note }]) => [id, { has, year, src, ...(how && { off: off(how) }), ...(WHO[id] && { who: WHO[id] }), note }]);
for (const id of Object.keys(WHO)) if (!list[id]?.has) throw new Error(`${id}: a sentence, but the list does not say yes`);
writeFileSync(new URL('../data/stop-start.json', import.meta.url), `{\n${out.map(([id, o]) => `${JSON.stringify(id)}: ${JSON.stringify(o)}`).join(',\n')}\n}\n`); console.log(out.length, 'cars');
