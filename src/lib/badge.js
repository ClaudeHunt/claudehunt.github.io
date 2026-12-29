// Small SVG badges that makers and hunters put on their own pages.
import { MARK } from './logo.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const width = (s) => Math.round([...s].reduce((n, c) => n + (/[ilj.,'!| ]/.test(c) ? 4.2 : /[A-Zmw%]/.test(c) ? 9.4 : 7.2), 0));
export function badge(left, right) {
  const l = width(left), r = width(right), a = 38 + l, w = a + r + 22;
  const text = (s, x, len, fill) => `<text x="${x}" y="18.500" textLength="${len}" lengthAdjust="spacingAndGlyphs" fill="${fill}">${esc(s)}</text>`.replace('.500', '.5');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="28" viewBox="0 0 ${w} 28" role="img" aria-label="${esc(`${left}: ${right}`)}"><title>${esc(`${left}: ${right}`)}</title><clipPath id="c"><rect width="${w}" height="28" rx="7"/></clipPath><g clip-path="url(#c)"><rect width="${a}" height="28" fill="#211c17"/><rect x="${a}" width="${w - a}" height="28" fill="#b5432a"/></g><rect x="5" y="4" width="20" height="20" rx="5" fill="#fff8ef"/><svg color="#b5432a" x="6" y="5" width="18" height="18" viewBox="0 0 64 64">${MARK}</svg><g font-family="Verdana,Geneva,sans-serif" font-size="12" font-weight="700">${text(left, 31, l, '#fff8ef')}${text(right, a + 11, r, '#fff8ef')}</g></svg>`;
}
export const svg = (body) => new Response(body, { headers: { 'content-type': 'image/svg+xml' } });
