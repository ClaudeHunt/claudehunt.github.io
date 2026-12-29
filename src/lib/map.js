// Draws the day's finds as an orienteering course. Same date, same map.
function random(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

function blob(cx, cy, size, wobble) {
  const n = wobble.length;
  const pts = wobble.map((w, i) => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * size * w * 1.35, cy + Math.sin(a) * size * w]; });
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const f = (p) => p.map((v) => v.toFixed(1)).join(' ');
  return `M${f(mid(pts[n - 1], pts[0]))}` + pts.map((p, i) => `Q${f(p)} ${f(mid(p, pts[(i + 1) % n]))}`).join('') + 'Z';
}

export function course(seed, count, { w, h, cols, left = 0, radius = 21 }) {
  const r = random(seed);
  const wobble = () => Array.from({ length: 9 }, () => 0.78 + r() * 0.44);
  const patch = (n, min, max) => Array.from({ length: n }, () => blob(r() * w, r() * h, min + r() * (max - min), wobble()));
  // One hill per grid cell, small enough that contour lines of neighbours never cross.
  const across = Math.max(2, Math.round(w / 300)), down = Math.max(2, Math.round(h / 260));
  const hills = Array.from({ length: across * down }, (_, k) => {
    const cw = w / across, ch = h / down, shape = wobble(), outer = Math.min(cw / 3.4, ch / 2.5);
    const cx = cw * ((k % across) + 0.5), cy = ch * (Math.floor(k / across) + 0.5), rings = 3 + Math.floor(r() * 3);
    return Array.from({ length: rings }, (_, i) => blob(cx + i * 2, cy - i * 2, (outer * (i + 1)) / rings, shape));
  }).flat();
  const rows = Math.ceil(count / cols), pad = radius * 2.2;
  const cw = (w - left - pad * 2) / cols, ch = (h - pad * 2) / rows;
  const points = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, count - row * cols);
    const c = row % 2 ? cols - 1 - (i % cols) : i % cols;
    return { x: left + pad + cw * (c + 0.5) + (r() - 0.5) * (cw - radius * 2.6) * 0.8, y: pad + ch * (row + 0.5) + (r() - 0.5) * (ch - radius * 2.6) * 0.8, inRow };
  });
  const legs = points.slice(1).map((b, i) => {
    const a = points[i], d = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    return { x1: a.x + ux * radius, y1: a.y + uy * radius, x2: b.x - ux * radius, y2: b.y - uy * radius };
  });
  return { w, h, radius, points, legs, open: patch(5, 50, 120), forest: patch(6, 45, 110), thick: patch(4, 18, 42), lakes: patch(2, 20, 46), hills };
}
