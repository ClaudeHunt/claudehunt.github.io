// Points and levels for everyone who helps. Worked out from the data files, so nobody can edit a score by hand.
export const POINTS = { report: 5, find: 10, add: 15, entry: 15, setup: 15, test: 40 };
export const KIND = { report: 'Skill reports', find: 'Finds published', add: 'Skills, tools and use cases added', entry: 'Challenge entries', setup: 'Setups shared', test: 'Full hands-on tests' };
export const LEVELS = [[0, 'Scout'], [25, 'Tracker'], [75, 'Hunter'], [200, 'Pathfinder']];
export const FOUNDERS = 100;
export const levelOf = (points) => LEVELS.findLast(([min]) => points >= min)[1];

export function hunters({ skills = [], tools = [], usecases = [], hunts = [], reports = [], entries = [], setups = [], founders = [] }, maintainers = []) {
  const people = new Map();
  const give = (by, kind, date, what, href) => {
    if (!by) return;
    const id = by.toLowerCase();
    const p = people.get(id) ?? { id, name: by, points: 0, counts: {}, log: [], since: date };
    p.points += POINTS[kind]; p.counts[kind] = (p.counts[kind] ?? 0) + 1; p.log.push({ kind, date, what, href });
    if (date && (!p.since || date < p.since)) p.since = date;
    people.set(id, p);
  };
  for (const s of skills) {
    give(s.addedBy, 'add', s.added, s.name, `/skills/${s.slug}/`);
    if (s.handsOn) give(s.handsOn.by, 'test', s.handsOn.date, s.name, `/skills/${s.slug}/`);
  }
  for (const t of tools) give(t.addedBy, 'add', t.added, t.name, '/tools/');
  for (const u of usecases) give(u.addedBy, 'add', undefined, u.title, `/use-cases/${u.slug}/`);
  for (const h of hunts) for (const i of h.items) give(i.submittedBy, 'find', h.date, i.title, i.url);
  const names = new Map(skills.map((s) => [s.slug, s.name]));
  for (const r of reports) for (const x of r.reports) give(x.by, 'report', x.date, names.get(r.slug) ?? r.slug, `/skills/${r.slug}/`);
  for (const e of entries) give(e.by, 'entry', e.date, e.title, e.url);
  for (const s of setups) give(s.addedBy, 'setup', s.added, s.title, '/setups/');
  const team = new Set(maintainers.map((m) => m.toLowerCase()));
  const all = [...people.values()].map((p) => ({ ...p, level: levelOf(p.points), maintainer: team.has(p.id), founder: founders.indexOf(p.id) + 1 || null, log: p.log.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')) }));
  const ranked = all.filter((p) => !p.maintainer).sort((a, b) => b.points - a.points || (a.since ?? '').localeCompare(b.since ?? '') || a.id.localeCompare(b.id));
  ranked.forEach((p, i) => { p.place = i + 1; });
  return { ranked, team: all.filter((p) => p.maintainer), all };
}

/** Founding places go to the first 100 people and are never moved: new names are only added at the end. */
export function addFounders(founders, ranked) {
  const fresh = ranked.filter((p) => !founders.includes(p.id)).sort((a, b) => (a.since ?? '').localeCompare(b.since ?? '') || a.id.localeCompare(b.id)).map((p) => p.id);
  return [...founders, ...fresh].slice(0, FOUNDERS);
}
