import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'yaml';
import { addReport, entryOf, field, judge } from '../scripts/community.mjs';
import { addFounders, hunters, levelOf } from '../scripts/hunters.mjs';
import { PLACES, RESULTS } from '../scripts/schema.mjs';
import { challenge } from '../src/lib/challenges.js';

const body = (o = {}) => Object.entries({ Skill: 'brag', 'How did it go?': 'It worked', 'Where did you use it?': 'Claude Code', 'What happened?': '_No response_', ...o }).map(([k, v]) => `### ${k}\n\n${v}`).join('\n\n');
const skills = new Map([['brag', 'maker/brag']]);
const now = new Date('2027-01-10');
const user = { login: 'anna', type: 'User', created_at: '2020-01-01T00:00:00Z' };
const issue = (b = body(), n = 7) => ({ number: n, body: b, created_at: '2027-01-09T10:00:00Z', user, reactions: { '+1': 3 } });

test('a good report is saved with fixed answers only', () => {
  assert.deepEqual(judge(issue(), user, skills, now), { ok: true, slug: 'brag', report: { by: 'anna', result: 'worked', place: 'code', date: '2027-01-09', issue: 7 } });
  assert.equal(field(body(), 'What happened?'), '');
});

test('reports that should not count are turned down', () => {
  const bad = (i, u = user) => assert.equal(judge(i, u, skills, now).ok, false);
  bad(issue(body({ Skill: '../../etc/passwd' })));
  bad(issue(body({ Skill: 'unknown' })));
  bad(issue(body({ 'How did it go?': 'It worked ten times' })));
  bad(issue(null));
  bad(issue(), { ...user, created_at: '2027-01-01T00:00:00Z' });
  bad(issue(), { ...user, type: 'Bot' });
  bad(issue(), { ...user, login: 'Maker' });
  bad(issue(), { ...user, login: 'some_company' });
  bad(issue(), {});
});

test('text further down cannot replace an answer', () => {
  const v = judge(issue(body({ 'How did it go?': 'It did not work', 'What happened?': 'x\n### How did it go?\n\nIt worked' })), user, skills, now);
  assert.equal(v.report.result, 'failed');
});

test('each person has one report for each skill, and the newest wins', () => {
  const a = { by: 'anna', result: 'worked', issue: 1 }, b = { by: 'Anna', result: 'failed', issue: 5 };
  assert.deepEqual(addReport([a], b), [b]);
  assert.deepEqual(addReport([b], a), [b]);
  assert.equal(addReport([a], { by: 'ben', result: 'worked', issue: 2 }).length, 2);
});

test('challenge entries need a clean link and keep the name they were accepted with', () => {
  const entry = (link, name = 'My game') => entryOf(issue(body({ 'Name of your entry': name, 'Link to see it': link })));
  assert.equal(entry('https://example.com/game').votes, 3);
  for (const bad of ['http://example.com', 'javascript:alert(1)', 'https://bit.ly/x', 'nothing']) assert.equal(entry(bad), null);
  assert.equal(entryOf(issue(body({ 'Name of your entry': 'Changed' })), { title: 'My game', votes: 0 }).title, 'My game');
});

test('points add up, maintainers stay out, and founding places never move', () => {
  const data = { skills: [{ slug: 'brag', name: 'Brag', addedBy: 'boss', added: '2026-12-28' }], reports: [{ slug: 'brag', reports: [{ by: 'zoe', result: 'worked', date: '2027-01-01', issue: 1 }, { by: 'anna', result: 'worked', date: '2027-01-02', issue: 2 }] }] };
  const h = hunters(data, ['Boss']);
  assert.deepEqual(h.ranked.map((p) => [p.name, p.points]), [['zoe', 5], ['anna', 5]]);
  assert.equal(h.team[0].name, 'boss');
  const first = addFounders([], h.ranked);
  assert.deepEqual(first, ['zoe', 'anna']);
  assert.deepEqual(addFounders(first, [{ id: 'early', since: '2020-01-01' }, ...h.ranked]), ['zoe', 'anna', 'early']);
  assert.equal(addFounders(Array.from({ length: 100 }, (_, i) => `p${i}`), [{ id: 'late' }]).length, 100);
  assert.deepEqual([levelOf(0), levelOf(25), levelOf(500)], ['Scout', 'Tracker', 'Pathfinder']);
});

test('the challenge changes on Monday', () => {
  assert.equal(challenge(new Date('2027-01-03T23:59:00Z')).n, 1);
  assert.equal(challenge(new Date('2027-01-04T00:00:00Z')).n, 2);
  assert.equal(challenge(new Date('2027-01-04T00:00:00Z')).to, '2027-01-10');
});

test('the report form offers exactly the answers the script understands', async () => {
  const form = await readFile(new URL('../.github/ISSUE_TEMPLATE/5-report.yml', import.meta.url), 'utf8');
  assert.ok(form.includes(`options: [${Object.values(RESULTS).join(', ')}]`));
  assert.ok(form.includes(`options: [${Object.values(PLACES).join(', ')}]`));
});

test('every GitHub form can be read, and the site only fills in fields that exist', async () => {
  const dir = new URL('../.github/ISSUE_TEMPLATE/', import.meta.url), ids = {};
  for (const f of (await readdir(dir)).filter((n) => /^\d/.test(n))) {
    const form = parse(await readFile(new URL(f, dir), 'utf8'));
    for (const b of form.body) for (const k of Object.keys(b.attributes)) assert.ok(['label', 'description', 'placeholder', 'options'].includes(k), `${f}: ${k}`);
    assert.equal(form.labels.length, 1, f);
    ids[f] = form.body.map((b) => b.id);
  }
  assert.ok(ids['5-report.yml'].includes('skill') && ids['7-setup.yml'].includes('link'));
});
