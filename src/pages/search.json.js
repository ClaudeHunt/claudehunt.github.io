import { CATEGORIES, TOOLS, TYPE_LABEL, hunts, setups, skills, tools, usecases } from '../lib/data.js';
import { TECHNIQUES, WORDS, lessons } from '../lib/lessons.js';

const PAGE = { mcp: ['MCP server', 'mcp'], agent: ['Agent', 'agents'], helper: ['Integration', 'integrations'], plugin: ['Add-on', 'plugins'], winner: ['Hackathon winner', 'winners'] };

export const GET = () => Response.json([
  ...lessons.map((l) => ({ kind: 'Lesson', title: l.title, text: `${l.short} ${l.concept ? `${l.concept.name}: ${l.concept.like}` : ''}`.trim(), url: `/learn/${l.slug}/` })),
  ...WORDS.map(([w, m]) => ({ kind: 'Meaning', title: w, text: m, url: '/learn/#words' })),
  ...TECHNIQUES.map(([name, why]) => ({ kind: 'Technique', title: name, text: why, url: '/learn/techniques/' })),
  ...usecases.map((u) => ({ kind: `Use case, ${CATEGORIES[u.category]}`, title: u.title, text: u.summary, url: `/use-cases/${u.slug}/` })),
  ...skills.map(({ skill: s }) => ({ kind: `Skill, ${CATEGORIES[s.category]}`, title: s.name, text: `${s.bestFor}. ${s.review}`, url: `/skills/${s.slug}/` })),
  ...tools.map((t) => ({ kind: `${PAGE[t.kind][0]}, ${TOOLS[t.kind][t.group]}`, title: t.name, text: `${t.does} ${t.award?.label ?? ''}`.trim(), url: `/tools/${PAGE[t.kind][1]}/#tool-${t.slug}` })),
  ...setups.map((s) => ({ kind: 'Setup', title: s.title, text: `For ${s.forWho.toLowerCase()}. ${s.why}`, url: `/setups/#${s.slug}` })),
  ...hunts.flatMap((h) => h.items.map((i) => ({ kind: `${TYPE_LABEL[i.type]} from ${i.source}`, title: i.title, text: i.why, url: i.url }))),
]);
