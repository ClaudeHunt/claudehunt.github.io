/**
 * Automatic points, 55 at most: docs 20, upkeep 20, community 15.
 * The other 45 (usefulness 35, originality 10) need a person to use the skill.
 */
export function autoScore(facts, now = new Date()) {
  const docs = Math.min(12, Math.round(facts.readmeLength / 400)) + (facts.readmeHasInstall ? 5 : 0) + (facts.license ? 3 : 0);
  const days = (now - new Date(facts.pushed)) / 864e5;
  const upkeep = facts.archived ? 0 : days <= 30 ? 20 : days <= 90 ? 15 : days <= 180 ? 9 : days <= 365 ? 4 : 0;
  // Stars can be bought, so they are worth little and grow slowly: 100 stars = 6, 100k = 15.
  const community = Math.min(15, Math.round(3 * Math.log10(facts.stars + 1)));
  return { docs, upkeep, community, total: docs + upkeep + community };
}

export function totalScore(skill, facts, now) {
  const auto = facts ? autoScore(facts, now) : { docs: 0, upkeep: 0, community: 0, total: 0 };
  const h = skill.handsOn;
  return { auto, hands: h ? h.usefulness + h.originality : null, total: h ? auto.total + h.usefulness + h.originality : null };
}

/** Tested skills first, then by automatic points; risky ones sink to the bottom. */
export function rank(rows) {
  const key = (r) => [r.facts?.scan?.status === 'risky' ? 1 : 0, r.score.total === null ? 1 : 0, -(r.score.total ?? r.score.auto.total), -(r.facts?.stars ?? 0)];
  return [...rows].sort((a, b) => {
    const x = key(a), y = key(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return a.skill.name.localeCompare(b.skill.name);
  });
}
