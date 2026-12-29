// Turns GitHub issues into site data. Issue text is untrusted: only fixed choices and checked values are ever saved.
//   node scripts/community.mjs collect   reads open reports and accepted challenge entries, writes data/
//   node scripts/community.mjs reply     answers and closes the reports, after the data has been pushed
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, github, readAll, writeJson } from './lib.mjs';
import { PLACES, RESULTS } from './schema.mjs';
import { spamReason } from './spam.mjs';

const REPO = process.env.GITHUB_REPOSITORY;
const OUT = join(process.env.RUNNER_TEMP ?? ROOT, 'community-replies.json');
export const MIN_ACCOUNT_DAYS = 30;

/** The answer under a "### Heading" of an issue form. The first one wins, so text further down cannot replace it. */
export function field(body, label) {
  const lines = String(body ?? '').split(/\r?\n/);
  const at = lines.findIndex((l) => l.trim() === `### ${label}`);
  if (at < 0) return '';
  const rest = lines.slice(at + 1), end = rest.findIndex((l) => l.startsWith('### '));
  const text = rest.slice(0, end < 0 ? undefined : end).join('\n').trim();
  return text === '_No response_' ? '' : text;
}
const keyOf = (map, label) => Object.keys(map).find((k) => map[k] === label);

/** Decide on one report. `skills` maps slug to repo. */
export function judge(issue, user, skills, now = new Date()) {
  const no = (message) => ({ ok: false, message });
  const slug = field(issue.body, 'Skill').toLowerCase();
  if (!skills.has(slug)) return no('I could not find that skill on ClaudeHunt. Open the skill on the site and use its “Tell us how it went” button, which fills in the name for you.');
  const result = keyOf(RESULTS, field(issue.body, 'How did it go?')), place = keyOf(PLACES, field(issue.body, 'Where did you use it?'));
  if (!result || !place) return no('Some answers are missing. Please send the form again and answer every question.');
  // Some company accounts have names we cannot show, so everything after this line can trust the name.
  if (!/^[A-Za-z0-9-]{1,39}$/.test(user.login ?? '')) return no('This kind of GitHub account does not work here. Please use a personal one.');
  if (user.type !== 'User') return no('Reports have to come from a person.');
  if ((now - new Date(user.created_at)) / 864e5 < MIN_ACCOUNT_DAYS) return no(`To keep fake reports out, your GitHub account has to be at least ${MIN_ACCOUNT_DAYS} days old. Please come back later.`);
  if (skills.get(slug).split('/')[0].toLowerCase() === user.login.toLowerCase()) return no('This looks like your own project, and makers cannot report on their own skill.');
  return { ok: true, slug, report: { by: user.login, result, place, date: issue.created_at.slice(0, 10), issue: issue.number } };
}

/** One report for each person and skill. A newer one replaces the older one. */
export const addReport = (list, r) => {
  const same = (x) => x.by.toLowerCase() === r.by.toLowerCase();
  if (list.some((x) => same(x) && x.issue > r.issue)) return list;
  return [...list.filter((x) => !same(x)), r].sort((a, b) => a.issue - b.issue);
};

/** A challenge entry that a maintainer has accepted. Its name and link are kept as they were when it was accepted. */
export function entryOf(issue, saved) {
  if (saved) return { ...saved, votes: issue.reactions?.['+1'] ?? 0 };
  const title = field(issue.body, 'Name of your entry').replace(/\s+/g, ' ').slice(0, 90), url = field(issue.body, 'Link to see it');
  const bad = spamReason({ title: `Claude: ${title}`, url, type: 'project', description: title });
  if (title.length < 3 || bad || !/^[A-Za-z0-9-]{1,39}$/.test(issue.user.login)) return null;
  return { issue: issue.number, by: issue.user.login, title, url, date: issue.created_at.slice(0, 10), votes: issue.reactions?.['+1'] ?? 0 };
}

async function issues(query) {
  const all = [];
  for (let page = 1; page <= 5; page++) {
    const part = await github(`repos/${REPO}/issues?${query}&sort=created&direction=asc&per_page=100&page=${page}`);
    all.push(...part.filter((i) => !i.pull_request));
    if (part.length < 100) break;
  }
  return all;
}

async function collect() {
  const skills = new Map((await readAll('skills')).map((s) => [s.data.slug, s.data.repo]));
  const reports = new Map((await readAll('reports')).map((r) => [r.data.slug, r.data.reports]));
  const users = new Map(), replies = [], changed = new Set();
  for (const issue of await issues('state=open&labels=report')) {
    const login = issue.user.login;
    if (!users.has(login)) users.set(login, await github(`users/${encodeURIComponent(login)}`).catch(() => ({})));
    const v = judge(issue, users.get(login), skills);
    if (v.ok) { reports.set(v.slug, addReport(reports.get(v.slug) ?? [], v.report)); changed.add(v.slug); }
    replies.push({ issue: issue.number, ok: v.ok, message: v.ok ? `Thank you! Your report counts now and shows up on https://claudehunt.github.io/skills/${v.slug}/ in a few minutes. Your hunter page is https://claudehunt.github.io/hunters/${login}/` : v.message });
  }
  for (const slug of changed) await writeJson(`data/reports/${slug}.json`, { slug, reports: reports.get(slug) });
  const saved = new Map((JSON.parse(await readFile(join(ROOT, 'data/entries.json'), 'utf8').catch(() => '[]'))).map((e) => [e.issue, e]));
  const entries = (await issues('state=all&labels=challenge,accepted')).map((i) => entryOf(i, saved.get(i.number))).filter(Boolean);
  await writeJson('data/entries.json', entries);
  await writeFile(OUT, JSON.stringify(replies));
  console.log(`${replies.filter((r) => r.ok).length} reports added, ${replies.filter((r) => !r.ok).length} turned down, ${entries.length} challenge entries`);
}

async function send(method, path, body) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, { method, headers: { accept: 'application/vnd.github+json', 'user-agent': 'community-helper', authorization: `Bearer ${process.env.GITHUB_TOKEN}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
}
async function reply() {
  for (const r of JSON.parse(await readFile(OUT, 'utf8'))) {
    await send('POST', `issues/${r.issue}/comments`, { body: r.message });
    await send('PATCH', `issues/${r.issue}`, { state: 'closed', state_reason: r.ok ? 'completed' : 'not_planned' });
  }
}

if (process.argv[1]?.endsWith('community.mjs')) await { collect, reply }[process.argv[2]]();
