// Prints the newest draft as a checklist for a GitHub issue.
import { readAll } from './lib.mjs';

// Titles come from strangers: stop them from pinging people or adding formatting.
const plain = (s = '') => s.replace(/@/g, '@\u200b').replace(/[\[\]<>`*_|\\#!]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
const draft = (await readAll('drafts')).at(-1).data;
console.log(`Choose 10 to 15 of these, check each link, and write why it matters. Steps are in docs/daily-hunt.md.\n`);
for (const i of draft.items) {
  console.log(`- [ ] **${i.type}** [${plain(i.title)}](${encodeURI(decodeURI(i.url)).replace(/[()]/g, (c) => (c === '(' ? '%28' : '%29'))}) from ${plain(i.source)}`);
  if (i._description) console.log(`      ${plain(i._description)}`);
}
console.log(`\n${draft._dropped.length} links were dropped as spam or repeats.`);
