import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const today = () => new Date().toISOString().slice(0, 10);

export async function readAll(kind) {
  const dir = join(ROOT, 'data', kind);
  const names = await readdir(dir).catch(() => []);
  return Promise.all(names.filter((n) => n.endsWith('.json')).sort().map(async (file) => ({
    file: `data/${kind}/${file}`,
    data: JSON.parse(await readFile(join(dir, file), 'utf8')),
  })));
}

export async function writeJson(path, value) {
  const full = join(ROOT, path);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, JSON.stringify(value, null, 2) + '\n');
}

export async function github(path) {
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com/${path}`, {
    headers: {
      accept: 'application/vnd.github+json',
      'user-agent': 'link-collector',
      ...(token && { authorization: `Bearer ${token}` }),
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
  return res.json();
}

/** Run `fn` over `list`, at most `n` at a time. */
export async function pool(list, n, fn) {
  const queue = [...list.entries()];
  const out = [];
  await Promise.all(Array.from({ length: n }, async () => {
    for (let next; (next = queue.shift());) out[next[0]] = await fn(next[1]);
  }));
  return out;
}

/** Same page, same key: drops tracking parameters, www, trailing slash and hash. */
export function urlKey(raw) {
  const u = new URL(raw);
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|ref$|fbclid|gclid|si$)/.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  return (u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') + u.search).toLowerCase();
}
