// Gathers candidates for one day and writes a draft for a person (or Claude) to finish.
// Drafts have empty "why" lines, so they cannot pass validation until someone writes them.
import { github, readAll, today, urlKey, writeJson } from './lib.mjs';
import { spamReason } from './spam.mjs';

const since = (days) => new Date(Date.now() - days * 864e5);
const get = (url) => fetch(url, { headers: { 'user-agent': 'link-collector' }, signal: AbortSignal.timeout(20_000) })
  .then((r) => { if (!r.ok) throw new Error(`${r.status} for ${new URL(url).hostname}`); return r; });

const sources = {
  async hackerNews() {
    const after = Math.floor(since(2) / 1000);
    const lists = await Promise.all(['claude', 'anthropic'].map((q) =>
      get(`https://hn.algolia.com/api/v1/search_by_date?query=${q}&tags=story&hitsPerPage=60&numericFilters=created_at_i>${after},points>10`).then((r) => r.json())));
    return lists.flatMap((l) => l.hits).filter((h) => h.url).map((h) => ({
      title: h.title, url: h.url, type: 'news', source: new URL(h.url).hostname.replace(/^www\./, ''),
      discussion: `https://news.ycombinator.com/item?id=${h.objectID}`, heat: h.points,
    }));
  },
  async newRepos() {
    const day = since(14).toISOString().slice(0, 10);
    const lists = await Promise.all(['claude-skills', 'claude-code', 'agent-skills'].map((t) =>
      github(`search/repositories?q=${encodeURIComponent(`topic:${t} created:>${day} stars:>20`)}&sort=stars&per_page=30`)));
    return lists.flatMap((l) => l.items).map((r) => ({
      title: r.name, description: r.description, topics: r.topics, url: r.html_url,
      type: r.topics.some((t) => t.includes('skill')) ? 'skill' : 'project', source: 'GitHub', heat: r.stargazers_count,
      repo: { stars: r.stargazers_count, forks: r.forks_count, size: r.size, license: r.license && r.license.spdx_id !== 'NOASSERTION', ageDays: (Date.now() - new Date(r.created_at)) / 864e5 },
    }));
  },
  async claudeCodeReleases() {
    const [r] = await github('repos/anthropics/claude-code/releases?per_page=1');
    return new Date(r.published_at) < since(2) ? [] : [{ title: `Claude Code ${r.tag_name}`, description: 'claude', url: r.html_url, type: 'news', source: 'GitHub', heat: 200 }];
  },
  async youtube() {
    const key = process.env.YOUTUBE_API_KEY; // optional
    if (!key) return [];
    const q = new URLSearchParams({ part: 'snippet', q: 'claude ai', type: 'video', order: 'viewCount', maxResults: '15', publishedAfter: since(3).toISOString(), key });
    const { items } = await get(`https://www.googleapis.com/youtube/v3/search?${q}`).then((r) => r.json());
    return items.map((v) => ({ title: v.snippet.title, description: v.snippet.description, url: `https://www.youtube.com/watch?v=${v.id.videoId}`, type: 'video', source: v.snippet.channelTitle, heat: 100 }));
  },
};

export function shortlist(candidates, used, { known, limit = 30 } = {}) {
  const kept = new Map(), dropped = [];
  for (const c of candidates) {
    const reason = spamReason(c, known);
    if (reason) { dropped.push({ title: c.title, url: c.url, reason }); continue; }
    const key = urlKey(c.url);
    if (used.has(key)) { dropped.push({ title: c.title, url: c.url, reason: 'already picked' }); continue; }
    if (!kept.has(key) || kept.get(key).heat < c.heat) kept.set(key, c);
  }
  // Take turns between types so one loud story or source cannot fill the day.
  const groups = Map.groupBy([...kept.values()].sort((a, b) => b.heat - a.heat), (c) => c.type);
  const picks = [];
  while (picks.length < limit && [...groups.values()].some((g) => g.length))
    for (const g of groups.values()) if (g.length && picks.length < limit) picks.push(g.shift());
  return { picks, dropped };
}

if (process.argv[1]?.endsWith('collect.mjs')) {
  const names = Object.keys(sources);
  const results = await Promise.allSettled(names.map((n) => sources[n]()));
  results.forEach((r, i) => console.log(r.status === 'fulfilled' ? `${names[i]}: ${r.value.length}` : `${names[i]} FAILED: ${r.reason.message}`));
  const all = results.flatMap((r) => r.value ?? []);
  if (!all.length) { console.error('Every source failed'); process.exit(1); }
  const used = new Set((await readAll('daily')).flatMap((d) => d.data.items.map((i) => urlKey(i.url))));
  const known = new Map((await readAll('skills')).map((s) => s.data.repo.toLowerCase().split('/').reverse()));
  const { picks, dropped } = shortlist(all, used, { known });
  const date = process.argv[2] ?? today();
  await writeJson(`data/drafts/${date}.json`, {
    date,
    items: picks.map(({ title, url, type, source, discussion, description, heat }) => ({ title, url, type, source, why: '', ...(discussion && { discussion }), _description: description, _heat: heat })),
    _dropped: dropped,
  });
  console.log(`Draft: ${picks.length} candidates kept, ${dropped.length} dropped, in data/drafts/${date}.json`);
}
