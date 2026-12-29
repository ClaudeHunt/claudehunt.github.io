import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shortlist } from '../scripts/collect.mjs';
import { urlKey } from '../scripts/lib.mjs';
import { skillDirs, verdict } from '../scripts/refresh-skills.mjs';
import { autoScore, rank, totalScore } from '../scripts/score.mjs';
import { spamReason } from '../scripts/spam.mjs';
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
  const facts = (stars, status = 'clear') => ({ readmeLength: 4000, readmeHasInstall: true, license: 'MIT', pushed: '2026-12-27', archived: false, stars, scan: { status } });
  const row = (name, f, handsOn) => ({ skill: { name, handsOn }, facts: f, score: totalScore({ handsOn }, f, new Date('2026-12-28')) });
  const out = rank([row('risky', facts(1e6, 'risky')), row('popular', facts(1e5)), row('tested', facts(10), { usefulness: 20, originality: 5 })]);
  assert.deepEqual(out.map((r) => r.skill.name), ['tested', 'popular', 'risky']);
});

test('scan helpers', () => {
  assert.deepEqual(skillDirs(['skills/a/SKILL.md', '.cursor/skills/a/SKILL.md', 'skills/b/SKILL.md', 'tests/c/SKILL.md', 'README.md']), ['skills/a', 'skills/b']);
  assert.deepEqual(skillDirs(['SKILL.md']), ['']);
  assert.equal(verdict([{ risk_severity: 'LOW', finding_count: 0 }]), 'clear');
  assert.equal(verdict([{ risk_severity: 'LOW', finding_count: 2 }]), 'caution');
  assert.equal(verdict([{ risk_severity: 'LOW', finding_count: 0 }, { risk_severity: 'HIGH', finding_count: 1 }]), 'risky');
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
