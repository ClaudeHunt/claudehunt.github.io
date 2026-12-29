import { CATEGORIES, TYPE_LABEL, hunts, skills, usecases } from '../lib/data.js';

export const GET = () => Response.json([
  ...usecases.map((u) => ({ kind: `Use case, ${CATEGORIES[u.category]}`, title: u.title, text: u.summary, url: `/use-cases/${u.slug}/` })),
  ...skills.map(({ skill: s }) => ({ kind: `Skill, ${CATEGORIES[s.category]}`, title: s.name, text: `${s.bestFor}. ${s.review}`, url: `/skills/${s.slug}/` })),
  ...hunts.flatMap((h) => h.items.map((i) => ({ kind: `${TYPE_LABEL[i.type]} from ${i.source}`, title: i.title, text: i.why, url: i.url }))),
]);
