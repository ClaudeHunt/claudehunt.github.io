import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shortlist } from '../scripts/collect.mjs';
import { urlKey } from '../scripts/lib.mjs';
import { matches, skillDirs } from '../scripts/refresh-skills.mjs';
import { autoScore, rank, totalScore } from '../scripts/score.mjs';
import { spamReason } from '../scripts/spam.mjs';
import { ICONS } from '../src/lib/icons.js';
import { CHOOSE, LEVELS, lessons } from '../src/lib/lessons.js';
import { safeLink } from '../src/lib/live.js';
import { check } from '../scripts/validate.mjs';

const link = (o = {}) => ({ title: 'A Claude thing', url: 'https://example.com/a', type: 'news', source: 'x', heat: 5, ...o });

test('urlKey ignores tracking, www and trailing slashes but keeps real parameters', () => {
  assert.equal(urlKey('https://www.a.com/x/?utm_source=b&v=1'), urlKey('https://a.com/x?v=1'));
  assert.notEqual(urlKey('https://a.com/x?v=1'), urlKey('https://a.com/x?v=2'));
});

test('spam filter names the reason, and keeps honest links', () => {
  assert.equal(spamReason(link()), null);
  assert.equal(spamReason(link({ title: 'Free API keys for Claude' })), 'bait wording');
  assert.equal(spamReason(link({ url: 'https://bit.ly/x' })), 'shortened link hides its target');
  assert.equal(spamReason(link({ url: 'http://example.com' })), 'not https');
  assert.equal(spamReason(link({ title: 'My cooking blog' })), 'not about Claude');
  const repo = { stars: 5000, forks: 3, ageDays: 4, size: 90 };
  assert.equal(spamReason(link({ description: 'x', repo })), 'suspicious star pattern');
  assert.equal(spamReason(link({ description: 'x', repo: { ...repo, forks: 400, license: true } })), null);
  assert.equal(spamReason(link({ description: 'x', repo: { ...repo, forks: 400 } })), 'many stars on a tiny unlicensed repository');
  const copy = link({ description: 'x', url: 'https://github.com/faker/brag', repo: { ...repo, forks: 400, size: 900 } });
  assert.equal(spamReason(copy, new Map([['brag', 'latent-spaces']])), 'copies the name of a listed project');
  assert.equal(spamReason(copy, new Map([['brag', 'faker']])), null);
});

test('shortlist removes duplicates and used links, and mixes types', () => {
  const list = [link(), link({ url: 'https://www.example.com/a/?utm_x=1', heat: 9 }), link({ url: 'https://example.com/b', heat: 8 }),
    link({ url: 'https://example.com/old' }), link({ url: 'https://example.com/s', type: 'skill', heat: 1 })];
  const { picks, dropped } = shortlist(list, new Set([urlKey('https://example.com/old')]));
  assert.deepEqual(picks.map((p) => p.type), ['news', 'skill', 'news']);
  assert.equal(picks[0].heat, 9);
  assert.equal(dropped[0].reason, 'already picked');
});

test('automatic score stays within 55 and falls with neglect', () => {
  const now = new Date('2026-12-28');
  const f = { readmeLength: 1e6, readmeHasInstall: true, license: 'MIT', pushed: '2026-12-27', archived: false, stars: 1e7 };
  assert.equal(autoScore(f, now).total, 55);
  assert.equal(autoScore({ ...f, pushed: '2024-01-01' }, now).upkeep, 0);
  assert.equal(autoScore({ ...f, archived: true }, now).upkeep, 0);
});

test('ranking: tested first, risky last', () => {
  const facts = (stars) => ({ readmeLength: 4000, readmeHasInstall: true, license: 'MIT', pushed: '2026-12-27', archived: false, stars });
  const row = (name, f, handsOn, warning) => ({ skill: { name, handsOn, warning }, facts: f, score: totalScore({ handsOn }, f, new Date('2026-12-28')) });
  const out = rank([row('risky', facts(1e6), undefined, { reason: 'steals keys' }), row('popular', facts(1e5)), row('tested', facts(10), { usefulness: 20, originality: 5 })]);
  assert.deepEqual(out.map((r) => r.skill.name), ['tested', 'popular', 'risky']);
});

test('scan helpers', () => {
  assert.deepEqual(skillDirs(['skills/a/SKILL.md', '.cursor/skills/a/SKILL.md', 'skills/b/SKILL.md', 'tests/c/SKILL.md', 'README.md']), ['skills/a', 'skills/b']);
  assert.deepEqual(skillDirs(['SKILL.md']), ['']);
  assert.equal(matches({ issues: [{ id: 'AE1' }, { id: 'E2' }] }).length, 1);
});

test('validation rejects unfinished drafts, repeats and unknown skills', () => {
  const item = { title: 'A title here', url: 'https://example.com/a', type: 'news', source: 'x.com', why: '' };
  const errors = check({
    skills: [], facts: [],
    daily: [{ file: 'data/daily/2026-12-28.json', data: { date: '2026-12-28', items: [item, item] } }],
    usecases: [{ file: 'data/usecases/x.json', data: { slug: 'x', skills: ['ghost'] } }],
  }).join('\n');
  assert.match(errors, /write why this matters/);
  assert.match(errors, /already picked/);
  assert.match(errors, /unknown skill "ghost"/);
});

test('every lesson has a level, a drawable diagram and links, and no two share an address', () => {
  const slugs = lessons.map((l) => l.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const l of lessons) {
    assert.ok(LEVELS[l.level], l.slug);
    assert.ok(l.links.length && l.points.length && l.mistake && l.try.text, l.slug);
    if (l.diagram.type === 'flow') for (const [icon, , note] of l.diagram.cols.flat()) assert.ok(ICONS[icon] && note, `${l.slug}: ${icon}`);
  }
  for (const [, , slug] of CHOOSE) assert.ok(lessons.find((l) => l.slug === slug)?.concept, `${slug} needs a tab`);
});

test('tools need one address, a known group, and a source for each prize', () => {
  const tool = (o) => [{ file: 'data/tools/x.json', data: { slug: 'x', name: 'Xx', kind: 'mcp', group: 'apps', repo: 'a/b', maker: 'Someone', by: 'community', does: 'Does one useful thing for you.', added: '2026-12-28', addedBy: 'a', ...o } }];
  const errors = (o) => check({ skills: [], facts: [], daily: [], usecases: [], tools: tool(o) }).length;
  assert.equal(errors({}), 0);
  assert.equal(errors({ url: 'https://a.com' }), 1);
  assert.equal(errors({ group: 'nope' }), 1);
  assert.equal(errors({ kind: 'winner', group: 'opus-4-7' }), 1);
  assert.equal(errors({ repo: undefined, url: 'javascript:alert(1)' }) > 0, true);
});

test('live results keep only plain https links', () => {
  assert.equal(safeLink('https://a.com/x'), 'https://a.com/x');
  for (const bad of ['javascript:alert(1)', 'http://a.com', 'https://user@a.com', '', undefined]) assert.equal(safeLink(bad), null);
});
