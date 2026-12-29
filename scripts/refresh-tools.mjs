// Updates data/tool-facts.json: stars, licence and last update for every tool with a repository.
import { github, pool, readAll, today, writeJson } from './lib.mjs';
import { readFile } from 'node:fs/promises';

const old = JSON.parse(await readFile(new URL('../data/tool-facts.json', import.meta.url), 'utf8').catch(() => '{}'));
const list = (await readAll('tools')).map((t) => t.data).filter((t) => t.repo);
const facts = {};
let failed = 0;
await pool(list, 8, async (t) => {
  try {
    const r = await github(`repos/${t.repo}`);
    if (r.full_name.toLowerCase() !== t.repo.toLowerCase()) console.log(`${t.slug}: moved to ${r.full_name}`);
    if (r.archived) console.log(`${t.slug}: archived, please remove it`);
    facts[t.slug] = { refreshed: today(), stars: r.stargazers_count, license: r.license && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : null, pushed: r.pushed_at.slice(0, 10), archived: r.archived };
  } catch (e) { failed++; console.error(`${t.slug}: ${e.message}`); if (old[t.slug]) facts[t.slug] = old[t.slug]; }
});
if (failed === list.length && list.length) process.exit(1);
await writeJson('data/tool-facts.json', Object.fromEntries(Object.entries(facts).sort()));
console.log(`${list.length - failed} of ${list.length} updated`);
