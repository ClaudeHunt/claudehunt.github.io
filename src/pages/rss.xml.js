import site from '../../site.config.mjs';
import { hunts } from '../lib/data.js';

const esc = (s) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function GET() {
  const items = hunts.slice(0, 14).flatMap((h) => h.items.map((i) =>
    `<item><title>${esc(i.title)}</title><link>${esc(i.url)}</link><guid>${esc(i.url)}</guid><pubDate>${new Date(h.date).toUTCString()}</pubDate><description>${esc(i.why)}</description></item>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(site.name)}</title><link>${site.url}/</link><description>${esc(site.tagline)}</description>${items.join('')}</channel></rss>`,
    { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
}
