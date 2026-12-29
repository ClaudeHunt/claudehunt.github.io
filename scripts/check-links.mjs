// Opens every link in the newest hunt (all skills with --skills, all tools and lessons with --tools) and reports dead ones.
import { lessons } from '../src/lib/lessons.js';
import { pool, readAll } from './lib.mjs';

const urls = process.argv.includes('--tools')
  ? [...new Set((await readAll('tools')).flatMap(({ data: t }) => [t.url ?? `https://github.com/${t.repo}`, t.award?.source].filter(Boolean)).concat(lessons.flatMap((l) => l.links.map(([, u]) => u)).filter((u) => u.startsWith('https'))))]
  : process.argv.includes('--skills')
  ? (await readAll('skills')).map((s) => `https://github.com/${s.data.repo}`)
  : (await readAll('daily')).at(-1).data.items.flatMap((i) => [i.url, i.discussion].filter(Boolean));
const dead = [];
await pool(urls, 6, async (url) => {
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (link checker)' }, signal: AbortSignal.timeout(20_000) });
    if ([401, 403, 429].includes(r.status)) console.log(`Check by hand (${r.status}): ${url}`);
    else if (!r.ok) dead.push(`${r.status} ${url}`);
  } catch (e) { dead.push(`${e.cause?.code ?? e.name} ${url}`); }
});
if (dead.length) { console.error(`Dead links:\n${dead.join('\n')}`); process.exit(1); }
console.log(`OK: ${urls.length} links answered`);
