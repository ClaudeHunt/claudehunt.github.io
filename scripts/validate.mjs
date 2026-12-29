import { Skill, Facts, Daily, UseCase, Tool } from './schema.mjs';
import { readAll, urlKey } from './lib.mjs';

export function check({ skills, facts, daily, usecases, tools = [] }) {
  const errors = [];
  for (const [list, schema] of [[skills, Skill], [facts, Facts], [daily, Daily], [usecases, UseCase], [tools, Tool]]) {
    for (const { file, data } of list) {
      const r = schema.safeParse(data);
      if (!r.success) for (const i of r.error.issues) errors.push(`${file}: ${i.path.join('.') || 'file'}: ${i.message}`);
      const name = data.slug ?? data.date;
      if (!file.endsWith(`/${name}.json`)) errors.push(`${file}: file name must be ${name}.json`);
    }
  }
  const slugs = new Set(skills.map((s) => s.data.slug));
  const repos = new Map();
  for (const { file, data } of skills) {
    const key = String(data.repo).toLowerCase();
    if (repos.has(key)) errors.push(`${file}: ${data.repo} is already listed in ${repos.get(key)}`);
    repos.set(key, file);
  }
  for (const { file, data } of facts) if (!slugs.has(data.slug)) errors.push(`${file}: no matching file in data/skills`);
  for (const { file, data } of usecases)
    for (const s of data.skills ?? []) if (!slugs.has(s)) errors.push(`${file}: unknown skill "${s}"`);
  const places = new Map();
  for (const { file, data } of tools) {
    const key = String(data.repo ?? data.url).toLowerCase();
    if (places.has(key)) errors.push(`${file}: ${key} is already listed in ${places.get(key)}`);
    places.set(key, file);
  }
  const seen = new Map();
  for (const { file, data } of daily)
    for (const item of data.items ?? []) {
      let key;
      try { key = urlKey(item.url); } catch { continue; }
      if (seen.has(key)) errors.push(`${file}: ${item.url} was already picked in ${seen.get(key)}`);
      seen.set(key, file);
    }
  return errors;
}

if (process.argv[1]?.endsWith('validate.mjs')) {
  const [skills, facts, daily, usecases, tools] = await Promise.all(['skills', 'facts', 'daily', 'usecases', 'tools'].map(readAll));
  const errors = check({ skills, facts, daily, usecases, tools });
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log(`OK: ${skills.length} skills, ${daily.length} daily hunts, ${usecases.length} use cases, ${tools.length} tools`);
}
