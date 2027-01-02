import { z } from 'zod';

export const CATEGORIES = {
  video: 'Video and motion',
  design: 'Design',
  coding: 'Coding',
  jobs: 'Job search',
  writing: 'Writing and social',
  research: 'Research and notes',
  business: 'Business',
  everyday: 'Everyday',
};
/** Groups on the tools pages, in the order they are shown. */
export const TOOLS = {
  mcp: { apps: 'Everyday apps', code: 'Code and documentation', web: 'Browse and search the web', data: 'Databases and numbers', design: 'Design and 3D', cloud: 'Servers, errors and payments', automation: 'Automation' },
  agent: { anthropic: 'Made by Anthropic', helpers: 'Ready-made subagents', methods: 'Ways of working with Claude Code', others: 'Other agents that work with Claude', frameworks: 'Kits for building your own agent' },
  helper: { places: 'Use Claude where you already work', sessions: 'Run and follow several sessions', insight: 'See what Claude did and used', find: 'Places to find more', build: 'Build your own MCP server' },
  plugin: { kits: 'Plugins', hooks: 'Hooks: rules that always run', settings: 'Ready-made settings', mods: 'Mods: new parts for Claude Code', loops: 'Loops: jobs that repeat' },
  winner: { 'opus-4-7': 'Built with Opus 4.7, April 2026', 'opus-4-6': 'Built with Opus 4.6, February 2026' },
};
/** Things an add-on needs before it works. */
export const NEEDS = { node: 'Node.js', python: 'Python', jq: 'jq, a small free tool', terminal: 'Claude Code in a terminal', account: 'An account with the service', 'mac-linux': 'A Mac or Linux computer' };
/** Answers in the report form. The wording must match .github/ISSUE_TEMPLATE/5-report.yml. */
export const RESULTS = { worked: 'It worked', partly: 'It partly worked', failed: 'It did not work' };
export const PLACES = { app: 'Claude app', code: 'Claude Code', other: 'Another tool' };
export const TYPES = ['news', 'project', 'skill', 'video', 'guide'];

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const https = z.url({ protocol: /^https$/ });
const handle = z.string().regex(/^[A-Za-z0-9-]{1,39}$/);

// A prize or listing. The source must be a page where anyone can check it.
const award = z.strictObject({ label: z.string().min(5).max(60), source: https });

/** Written by people, in data/skills. */
export const Skill = z.strictObject({
  slug,
  name: z.string().min(2).max(60),
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
  category: z.enum(Object.keys(CATEGORIES)),
  review: z.string().min(40).max(400),
  bestFor: z.string().min(5).max(120),
  watchOut: z.string().min(5).max(240).optional(),
  install: z.string().max(300).optional(),
  tags: z.array(award.extend({ kind: z.enum(['winner', 'anthropic', 'listed']) })).max(3).optional(),
  added: day,
  addedBy: handle,
  // Set by a person who has confirmed a real problem. Automatic scans never set this.
  warning: z.strictObject({ reason: z.string().min(20).max(400), by: handle, date: day }).optional(),
  // Only filled in after someone has really used it. Points out of 45.
  handsOn: z.strictObject({
    usefulness: z.number().int().min(0).max(35),
    originality: z.number().int().min(0).max(10),
    by: handle,
    date: day,
    notes: z.string().min(40).max(600),
  }).optional(),
});

/** An MCP server, agent, helper or winning project. Written by people, in data/tools. */
export const Tool = z.strictObject({
  slug,
  name: z.string().min(2).max(60),
  kind: z.enum(Object.keys(TOOLS)),
  group: z.string(),
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/).optional(),
  url: https.optional(),
  maker: z.string().min(2).max(60),
  // official: made by the service it connects to. anthropic: made by Anthropic. community: made by anyone else.
  by: z.enum(['anthropic', 'official', 'community']),
  does: z.string().min(20).max(160),
  connect: z.string().max(300).optional(),
  note: z.string().min(10).max(200).optional(),
  needs: z.array(z.enum(Object.keys(NEEDS))).min(1).optional(),
  version: z.string().regex(/^\d+\.\d+\.\d+$/).optional(), // oldest Claude Code that works
  award: award.optional(),
  added: day,
  addedBy: handle,
}).refine((t) => !t.repo !== !t.url, 'give either repo or url')
  .refine((t) => t.group in TOOLS[t.kind], { path: ['group'], message: 'unknown group for this kind' })
  .refine((t) => (t.kind === 'winner') === Boolean(t.award), { path: ['award'], message: 'winners need an award with a source, others do not have one' });

/** Written by scripts, in data/facts. */
export const Facts = z.strictObject({
  slug,
  refreshed: day,
  description: z.string(),
  stars: z.number().int(),
  license: z.string().nullable(),
  pushed: day,
  readmeLength: z.number().int(),
  readmeHasInstall: z.boolean(),
  archived: z.boolean(),
  scan: z.strictObject({
    status: z.enum(['clear', 'caution', 'unscanned']),
    tool: z.string(),
    date: day,
    commit: z.string(),
    skillsFound: z.number().int(),
    skillsScanned: z.number().int(),
    skillsFlagged: z.number().int(),
    rules: z.array(z.strictObject({ id: z.string(), title: z.string(), severity: z.string(), count: z.number().int() })),
    note: z.string().optional(),
  }).optional(),
});

export const Daily = z.strictObject({
  date: day,
  items: z.array(z.strictObject({
    title: z.string().min(5).max(120),
    url: https,
    type: z.enum(TYPES),
    source: z.string().min(2).max(60),
    why: z.string().min(30, 'write why this matters before publishing').max(320),
    discussion: https.optional(),
    submittedBy: handle.optional(),
  })).min(10).max(15),
});

export const UseCase = z.strictObject({
  slug,
  title: z.string().min(5).max(90),
  category: z.enum(Object.keys(CATEGORIES)),
  summary: z.string().min(30).max(240),
  steps: z.array(z.string().min(10).max(400)).min(2).max(8),
  prompt: z.string().min(40).max(2000),
  skills: z.array(slug).default([]),
  source: https.optional(),
  addedBy: handle,
});

/** What people say about a skill. Written by scripts/community.mjs from GitHub issues, in data/reports. */
export const Reports = z.strictObject({
  slug,
  reports: z.array(z.strictObject({ by: handle, result: z.enum(Object.keys(RESULTS)), place: z.enum(Object.keys(PLACES)), date: day, issue: z.number().int().positive() })).min(1),
});

/** Accepted challenge entries, in data/entries.json. */
export const Entries = z.array(z.strictObject({ issue: z.number().int().positive(), by: handle, title: z.string().min(3).max(90), url: https, date: day, votes: z.number().int().min(0) }));

/** One file a day, in data/history: slug to [rank, stars]. */
export const History = z.strictObject({ date: day, skills: z.record(slug, z.tuple([z.number().int().positive(), z.number().int().min(0)])) });

/** Skills and tools that work well together. Written by people, in data/setups. */
export const Setup = z.strictObject({
  slug,
  title: z.string().min(5).max(70),
  forWho: z.string().min(5).max(90),
  why: z.string().min(40).max(320),
  skills: z.array(slug).max(6).default([]),
  tools: z.array(slug).max(6).default([]),
  prompt: z.string().min(40).max(1200),
  added: day,
  addedBy: handle,
}).refine((s) => s.skills.length + s.tools.length >= 2, 'a setup needs at least two parts');
