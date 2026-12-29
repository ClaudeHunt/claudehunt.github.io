// Once a day: writes down every skill's rank and stars, and gives out new founding places.
// Past days cannot be collected later, so a missed day stays missing.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import site from '../site.config.mjs';
import { addFounders, hunters } from './hunters.mjs';
import { ROOT, readAll, today, writeJson } from './lib.mjs';
import { rank, totalScore } from './score.mjs';

const data = async (k) => (await readAll(k)).map((x) => x.data);
const json = (f) => readFile(join(ROOT, 'data', f), 'utf8').then(JSON.parse).catch(() => []);
const [skills, facts, tools, usecases, hunts, reports, setups] = await Promise.all(['skills', 'facts', 'tools', 'usecases', 'daily', 'reports', 'setups'].map(data));
const bySlug = new Map(facts.map((f) => [f.slug, f]));
const rows = rank(skills.map((skill) => ({ skill, facts: bySlug.get(skill.slug), score: totalScore(skill, bySlug.get(skill.slug)) })));
if (!process.argv.includes('--founders')) await writeJson(`data/history/${today()}.json`, { date: today(), skills: Object.fromEntries(rows.map((r, i) => [r.skill.slug, [i + 1, r.facts?.stars ?? 0]])) });
const founders = await json('founders.json');
const { ranked } = hunters({ skills, tools, usecases, hunts, reports, setups, entries: await json('entries.json'), founders }, site.maintainers);
await writeJson('data/founders.json', addFounders(founders, ranked));
console.log(`${rows.length} ranks written, ${ranked.length} hunters`);
