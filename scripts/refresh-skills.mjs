// Updates data/facts for every listed skill. With --scan it also runs SkillSpector.
// Nothing from a listed repository is ever executed: files are only fetched and read.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';
import { github, pool, readAll, today, writeJson } from './lib.mjs';

const run = promisify(execFile);
const BIN = process.env.SKILLSPECTOR_BIN ?? 'skillspector';
const MAX_SKILLS = 10;
const PARALLEL = Number(process.env.SCAN_PARALLEL ?? 2); // each scan needs about half a gigabyte of memory
// Not signs of risk: AE1 appears because we leave out media files, LP3 is a missing optional header.
const IGNORED = new Set(['AE1', 'LP3']);
const MEDIA = ['mp4', 'mov', 'webm', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'mp3', 'wav', 'ttf', 'otf', 'woff', 'woff2', 'glb', 'hdr'];
const env = { ...process.env, PYTHONUTF8: '1', GIT_LFS_SKIP_SMUDGE: '1', GIT_TERMINAL_PROMPT: '0' };

/** Picks one copy of each skill folder; repos often mirror the same skill for several tools. */
export function skillDirs(paths) {
  const dirs = paths.filter((p) => /(^|\/)SKILL\.md$/.test(p) && !/(^|\/)(tests?|fixtures|node_modules|evals?|examples?)\//i.test(p))
    .map((p) => p.replace(/\/?SKILL\.md$/, ''))
    .sort((a, b) => a.startsWith('.') - b.startsWith('.') || a.length - b.length);
  if (dirs.length === 1) return dirs;
  const seen = new Map();
  for (const d of dirs) if (d && !seen.has(basename(d))) seen.set(basename(d), d);
  return [...seen.values()];
}

export const matches = (skill) => skill.issues.filter((i) => !IGNORED.has(i.id));

async function runScanner(path, recursive, timeout) {
  const args = ['scan', path, '--no-llm', '--format', 'json', ...(recursive ? ['--recursive'] : [])];
  const job = run(BIN, args, { env, maxBuffer: 1 << 28 });
  // On Windows a plain timeout stops only the launcher and leaves the real scanner running.
  const timer = setTimeout(() => {
    if (process.platform === 'win32') execFile('taskkill', ['/pid', String(job.child.pid), '/T', '/F'], () => {});
    else job.child.kill('SIGKILL');
  }, timeout);
  const { stdout } = await job
    .catch((e) => { if (e.stdout?.trimStart().startsWith('{')) return e; throw e; }) // a non-zero exit can just mean matches
    .finally(() => clearTimeout(timer));
  const out = JSON.parse(stdout);
  return (out.skills ?? [out]).filter((s) => s.execution_successful !== false && s.issues);
}

/** All at once is quick. If one huge skill makes that time out, scan them one by one and skip only that one. */
async function scanFolders(stage) {
  try { return await runScanner(stage, true, 90_000); } catch { /* fall through */ }
  const done = [];
  for (const d of await readdir(stage)) done.push(...await runScanner(join(stage, d), false, 180_000).catch(() => []));
  return done;
}

async function scan(repo) {
  const work = await mkdtemp(join(tmpdir(), 'hunt-'));
  const src = join(work, 'src'), stage = join(work, 'stage');
  const git = (...a) => run('git', ['-C', src, '-c', 'core.longpaths=true', '-c', 'core.symlinks=false', ...a], { env, timeout: 90_000, maxBuffer: 1 << 28 });
  const base = { tool: '', date: today(), commit: '', skillsFound: 0, skillsScanned: 0, skillsFlagged: 0, rules: [] };
  try {
    await run('git', ['clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', `https://github.com/${repo}.git`, src], { env, timeout: 90_000 });
    base.commit = (await git('rev-parse', 'HEAD')).stdout.trim();
    const found = skillDirs((await git('ls-tree', '-r', '--name-only', '-z', 'HEAD')).stdout.split('\0'));
    base.skillsFound = found.length;
    if (!found.length) return { ...base, status: 'unscanned', note: 'No SKILL.md file found to scan.' };
    const picked = found.slice(0, MAX_SKILLS);
    await git('sparse-checkout', 'set', '--no-cone', ...picked.map((d) => (d ? `/${d}/` : '/*')), ...MEDIA.map((x) => `!*.${x}`));
    await git('checkout', '-q');
    await mkdir(stage);
    for (const [i, d] of picked.entries()) {
      if (d) await rename(join(src, d), join(stage, `${i}-${basename(d)}`));
      else { await rm(join(src, '.git'), { recursive: true, force: true }); await rename(src, join(stage, 'root')); }
    }
    const skills = await scanFolders(stage);
    base.tool = `SkillSpector ${skills[0]?.metadata?.skillspector_version ?? ''}`.trim();
    if (!skills.length) return { ...base, status: 'unscanned', note: 'The scanner could not read this repository.' };
    const rules = new Map();
    for (const issue of skills.flatMap(matches)) {
      const id = issue.id ?? issue.rule_id ?? 'unknown';
      const r = rules.get(id) ?? { id, title: String(issue.pattern ?? issue.category ?? issue.title ?? id).slice(0, 80), severity: String(issue.severity ?? '').toLowerCase(), count: 0 };
      r.count++; rules.set(id, r);
    }
    const flagged = skills.filter((s) => matches(s).length).length;
    return {
      ...base, status: flagged ? 'caution' : 'clear', skillsScanned: skills.length,
      skillsFlagged: flagged,
      rules: [...rules.values()].sort((a, b) => b.count - a.count).slice(0, 8),
      ...(found.length > skills.length && { note: `Scanned ${skills.length} of ${found.length} skills in this collection.` }),
    };
  } catch (e) {
    console.error(`${repo}: scan failed: ${String(e.stderr || e.message).slice(-300)}`);
    return { ...base, status: 'unscanned', note: 'The scan did not finish.' };
  } finally {
    await rm(work, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
  }
}

if (process.argv[1]?.endsWith('refresh-skills.mjs')) {
  const args = process.argv.slice(2);
  const only = args.filter((a) => !a.startsWith('--'));
  const old = new Map((await readAll('facts')).map((f) => [f.data.slug, f.data]));
  const list = (await readAll('skills')).map((s) => s.data).filter((s) => !only.length || only.includes(s.slug));
  let failed = 0;
  await pool(list, PARALLEL, async (s) => {
    try {
      const [r, readme] = await Promise.all([
        github(`repos/${s.repo}`),
        github(`repos/${s.repo}/readme`).then((x) => Buffer.from(x.content, 'base64').toString('utf8')).catch(() => ''),
      ]);
      const result = args.includes('--scan') ? await scan(s.repo) : old.get(s.slug)?.scan;
      await writeJson(`data/facts/${s.slug}.json`, {
        slug: s.slug, refreshed: today(), description: r.description ?? '', stars: r.stargazers_count,
        license: r.license && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : null,
        pushed: r.pushed_at.slice(0, 10), readmeLength: readme.length,
        readmeHasInstall: /\binstall|npx |plugin marketplace/i.test(readme), archived: r.archived, ...(result && { scan: result }),
      });
      console.log(`${s.slug}: ${result?.status ?? 'not scanned'} (${result?.skillsScanned ?? 0} scanned, ${result?.skillsFlagged ?? 0} flagged)`);
    } catch (e) { failed++; console.error(`${s.slug}: ${e.message}`); }
  });
  if (failed === list.length && list.length) process.exit(1);
}
