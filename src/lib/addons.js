// Plain functions behind the add-ons page, kept apart from the page so they can be tested.
export const SYSTEMS = { mac: 'Mac', windows: 'Windows', linux: 'Linux' };
export const GOALS = {
  safe: ['Keep my files and passwords safe', ['hide-secret-files', 'stop-force-push', 'human-gate', 'look-do-not-touch', 'wait-a-week-for-packages', 'send-less-data']],
  see: ['See what Claude is doing', ['claude-hud', 'turn-inspector', 'agent-flow', 'context-bar', 'wrapped']],
  finish: ['Get work finished properly', ['sharpen-the-goal', 'fix-until-green', 'agree-what-done-means', 'test-first', 'compound-engineering', 'flow-next']],
  away: ['Leave Claude working while I do something else', ['tell-me-when-done', 'agent-notifications', 'ask-before-shipping', 'keep-docs-up-to-date']],
  office: ['Do office work, not only code', ['knowledge-work-plugins', 'argue-against-me', 'notion-plugin']],
  fun: ['Have some fun', ['terminal-pet', 'cc-arcade', 'wrapped']],
};
export const KITS = [
  ['Stay safe', 'Hides your passwords and stops risky steps.', ['hide-secret-files', 'stop-force-push', 'human-gate']],
  ['See what Claude does', 'Shows its memory, its helpers and each turn.', ['claude-hud', 'agent-flow', 'turn-inspector']],
  ['Finish the job', 'Clear goals, tests first and a check before anything ships.', ['sharpen-the-goal', 'test-first', 'ask-before-shipping']],
];
const READ_ONLY = 'The read-only setting stops Claude changing files, so the other one cannot do its job.';
export const CLASHES = [
  ['claude-hud', 'context-bar', 'Both use the line under your message box. Choose one.'],
  ['tell-me-when-done', 'agent-notifications', 'You would get two messages each time. Choose one.'],
  ...['fix-until-green', 'test-first', 'keep-docs-up-to-date', 'agree-what-done-means'].map((s) => ['look-do-not-touch', s, READ_ONLY]),
];
const EXTRA = ['python', 'jq', 'account'];
const needs = (t) => t.needs ?? [];
export const isEasy = (t) => !needs(t).some((n) => EXTRA.includes(n));
export const worksOn = (t, system) => !system || system !== 'windows' || !needs(t).includes('mac-linux');
export const wasTried = (t) => (t.note ?? '').startsWith('We tried it');

export function filterItems(items, f, saved = []) {
  const words = (f.q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((t) => (!f.type || t.group === f.type) && (!f.by || t.by === f.by) && worksOn(t, f.system)
    && (!f.easy || isEasy(t)) && (!f.tried || wasTried(t)) && (!f.saved || saved.includes(t.slug)) && words.every((w) => t.text.includes(w)));
}

export function sortItems(items, by) {
  const order = {
    stars: (a, b) => (b.stars ?? -1) - (a.stars ?? -1),
    updated: (a, b) => (b.updated ?? '').localeCompare(a.updated ?? ''),
    name: (a, b) => a.name.localeCompare(b.name, 'en'),
    easy: (a, b) => needs(a).length - needs(b).length,
  }[by];
  return order ? [...items].sort(order) : items;
}

const clash = (a, b) => CLASHES.find(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Up to three add-ons for the answers, best first, never two that clash. */
export function suggest(items, { goal, level, system }) {
  const fits = GOALS[goal][1].map((s) => items.find((t) => t.slug === s)).filter((t) => t && worksOn(t, system));
  const easy = fits.filter(isEasy), out = [];
  for (const t of level === 'new' && easy.length ? easy : fits) if (out.length < 3 && !out.some((o) => clash(o.slug, t.slug))) out.push(t);
  return out;
}

export function related(items, t) {
  const goals = Object.values(GOALS).map(([, list]) => list).filter((list) => list.includes(t.slug)).flat();
  const score = (o) => goals.filter((s) => s === o.slug).length * 2 + (o.group === t.group ? 1 : 0);
  return items.filter((o) => o !== t && score(o) > 0).sort((a, b) => score(b) - score(a)).slice(0, 3);
}

const newer = (a, b) => a.localeCompare(b, 'en', { numeric: true }) > 0;

/** What a kit needs and what to watch for: { needs: [], version, warnings: [] }. */
export function checkKit(chosen, system) {
  const all = new Set(chosen.flatMap(needs).filter((n) => n !== 'mac-linux'));
  if (chosen.some((t) => t.connect?.startsWith('npx '))) all.add('node');
  const version = chosen.map((t) => t.version).filter(Boolean).reduce((a, b) => (newer(b, a) ? b : a), '');
  const has = (s) => chosen.find((t) => t.slug === s);
  const warnings = CLASHES.filter(([a, b]) => has(a) && has(b)).map(([a, b, why]) => `${has(a).name} and ${has(b).name}: ${why}`);
  for (const t of chosen) if (!worksOn(t, system)) warnings.push(`${t.name} does not work on Windows.`);
  if (system === 'windows' && chosen.some((t) => t.connect?.startsWith('npx ') && needs(t).includes('python'))) warnings.push('On Windows, check that typing python3 in a terminal starts Python. Some add-ons call it by that name.');
  return { needs: [...all], version, warnings };
}
