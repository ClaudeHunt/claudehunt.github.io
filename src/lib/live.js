// Live lists from outside. Everything in them is untrusted: it is only ever shown as plain text, and only https links are kept.
export const safeLink = (raw) => { try { const u = new URL(raw); return u.protocol === 'https:' && !u.username ? u.href : null; } catch { return null; } };
export const clip = (s, n = 170) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
export function row({ title, text, link, command }) {
  const li = document.createElement('li'); li.className = 'tool copy';
  const h = document.createElement('h3');
  if (link) { const a = document.createElement('a'); a.href = link; a.rel = 'noopener nofollow'; a.textContent = title; h.append(a); } else h.textContent = title;
  const p = document.createElement('p'); p.textContent = text;
  li.append(h, p);
  if (command) { const pre = document.createElement('pre'); pre.textContent = command; const b = document.createElement('button'); b.className = 'button'; b.type = 'button'; b.dataset.copy = ''; b.textContent = 'Copy'; li.append(pre, b); }
  else if (link) { const s = document.createElement('p'); s.className = 'small'; s.textContent = new URL(link).hostname; li.append(s); }
  return li;
}
