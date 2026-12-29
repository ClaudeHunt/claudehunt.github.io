const BAIT = /(\bairdrop\b|\bpresale\b|\bcasino\b|free (api )?(keys?|credits|accounts?)|\bcracked?\b|unlimited (claude|usage)|account (shop|seller)|bypass (the )?(limits?|payment|ban)|telegram channel|\bnulled\b|中转站|卡网|发卡|api (relay|reseller))/i;
const SHORTENERS = /^(bit\.ly|t\.co|tinyurl\.com|goo\.gl|cutt\.ly|is\.gd|rb\.gy)$/;
const ON_TOPIC = /\b(claude|anthropic|agent skills?|mcp|opus|sonnet|haiku|fable)\b/i;

/** Returns the reason to drop a candidate, or null to keep it. */
export function spamReason(c, known = new Map()) {
  const text = `${c.title} ${c.description ?? ''}`;
  let host;
  try { host = new URL(c.url).hostname; } catch { return 'broken link'; }
  if (!c.url.startsWith('https://')) return 'not https';
  if (SHORTENERS.test(host)) return 'shortened link hides its target';
  if (BAIT.test(text)) return 'bait wording';
  if (!ON_TOPIC.test(text) && !c.topics?.some((t) => /claude|agent-skill|mcp/.test(t))) return 'not about Claude';
  if (c.repo) {
    const { stars, forks, ageDays, size } = c.repo;
    if (size < 5) return 'empty repository';
    if (!c.description) return 'no description';
    // Real projects that gather stars this fast also gather forks. Bought stars do not fork.
    if (stars > 200 && ageDays < 21 && forks / stars < 0.01) return 'suspicious star pattern';
    if (stars > 300 && size < 100 && !c.repo.license) return 'many stars on a tiny unlicensed repository';
    const [owner, name] = new URL(c.url).pathname.toLowerCase().slice(1).split('/');
    if (known.has(name) && known.get(name) !== owner) return 'copies the name of a listed project';
  }
  return null;
}
