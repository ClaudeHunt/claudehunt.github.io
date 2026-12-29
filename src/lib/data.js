import entryList from '../../data/entries.json';
import founders from '../../data/founders.json';
import toolFacts from '../../data/tool-facts.json';
import site from '../../site.config.mjs';
import { hunters } from '../../scripts/hunters.mjs';
import { CATEGORIES, PLACES, TOOLS } from '../../scripts/schema.mjs';
import { rank, totalScore } from '../../scripts/score.mjs';

const load = (glob) => Object.values(glob);
const facts = new Map(load(import.meta.glob('/data/facts/*.json', { eager: true, import: 'default' })).map((f) => [f.slug, f]));

export { CATEGORIES, PLACES, TOOLS };
const reports = load(import.meta.glob('/data/reports/*.json', { eager: true, import: 'default' }));
const reportsOf = new Map(reports.map((r) => [r.slug, r.reports]));
export const history = load(import.meta.glob('/data/history/*.json', { eager: true, import: 'default' })).sort((a, b) => a.date.localeCompare(b.date));
// Star growth since the oldest day we have within the last eight. Shown once there are two days to compare.
const last = history.at(-1), week = history.find((h) => last && (new Date(last.date) - new Date(h.date)) / 864e5 <= 8);
export const hasRise = history.length > 1;
const riseOf = (slug) => (last?.skills[slug]?.[1] ?? 0) - (week?.skills[slug]?.[1] ?? last?.skills[slug]?.[1] ?? 0);
export const crowd = (list) => ({ total: list.length, worked: list.filter((r) => r.result === 'worked').length, partly: list.filter((r) => r.result === 'partly').length, failed: list.filter((r) => r.result === 'failed').length });
export const tools = load(import.meta.glob('/data/tools/*.json', { eager: true, import: 'default' })).map((t) => ({ ...t, link: t.url ?? `https://github.com/${t.repo}`, facts: toolFacts[t.slug] }))
  .sort((a, b) => (b.facts?.stars ?? 1e9) - (a.facts?.stars ?? 1e9));
export const MADE_BY = { anthropic: 'By Anthropic', official: 'Official', community: 'Community' };
export const skills = rank(load(import.meta.glob('/data/skills/*.json', { eager: true, import: 'default' })).map((skill) => {
  const f = facts.get(skill.slug);
  return { skill, facts: f, score: totalScore(skill, f), reports: reportsOf.get(skill.slug) ?? [], rise: riseOf(skill.slug) };
})).map((row, i) => ({ ...row, rank: i + 1 }));
export const hunts = load(import.meta.glob('/data/daily/*.json', { eager: true, import: 'default' })).sort((a, b) => b.date.localeCompare(a.date));
export const usecases = load(import.meta.glob('/data/usecases/*.json', { eager: true, import: 'default' })).sort((a, b) => a.title.localeCompare(b.title));

export const longDate = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
export const compact = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
export const TYPE_LABEL = { news: 'News', project: 'Project', skill: 'Skill', video: 'Video', guide: 'Guide' };
export const SCAN = {
  clear: { label: 'No known issues found', help: 'The scanner found nothing it recognises as risky. That is not a promise that the skill is harmless.' },
  caution: { label: 'Has matches to read', help: 'The scanner matched one or more warning patterns. Many useful skills run commands or use sign-ins, so a match is a place to look and not proof of a problem.' },
  risky: { label: 'Confirmed risk', help: 'A person checked this and found a real problem. Do not install it.' },
  unscanned: { label: 'Not scanned', help: 'We could not scan this one, so treat it as unknown.' },
};
export const statusOf = ({ skill, facts }) => (skill.warning ? 'risky' : facts?.scan?.status ?? 'unscanned');

export const setups = load(import.meta.glob('/data/setups/*.json', { eager: true, import: 'default' })).sort((a, b) => a.added.localeCompare(b.added) || a.title.localeCompare(b.title));
export const entries = entryList;
export const people = hunters({ skills: skills.map((s) => s.skill), tools, usecases, hunts, reports, entries, setups, founders }, site.maintainers);
/** Opens a GitHub form with some answers filled in. */
export const formLink = (template, answers = {}) => `https://github.com/${site.repo}/issues/new?${new URLSearchParams({ template, ...answers })}`;
export const reportLink = (skill) => formLink('5-report.yml', { title: `Report: ${skill.name}`, skill: skill.slug });
