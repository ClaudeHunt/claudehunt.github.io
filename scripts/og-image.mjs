// Makes public/og.png, the picture shown when someone shares a link.
import sharp from 'sharp';
import site from '../site.config.mjs';
import { course } from '../src/lib/map.js';

const m = course('share', 9, { w: 1200, h: 630, cols: 3, left: 640, radius: 34 });
const p = (list, style) => list.map((d) => `<path d="${d}" style="${style}"/>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Overpass, Segoe UI, Arial, sans-serif"><rect width="1200" height="630" fill="#fff"/>
${p(m.open, 'fill:#ffd66b;opacity:.75')}${p(m.forest, 'fill:#cde8c0')}${p(m.thick, 'fill:#58ad78;opacity:.55')}${p(m.hills, 'fill:none;stroke:#c79255;stroke-width:1.5')}${p(m.lakes, 'fill:#6fc3e3')}
${m.legs.map((l) => `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="#a0168e" stroke-width="5"/>`).join('')}
${m.points.map((c, i) => `<circle cx="${c.x}" cy="${c.y}" r="34" fill="#fff" stroke="#a0168e" stroke-width="5"/><text x="${c.x}" y="${c.y + 11}" text-anchor="middle" font-size="31" font-weight="900" fill="#a0168e">${i + 1}</text>`).join('')}
<rect x="50" y="130" width="570" height="370" fill="#fff" stroke="#17332b" stroke-width="5"/>
<text x="90" y="235" font-size="78" font-weight="900" fill="#17332b" letter-spacing="-2">${site.name}</text>
<text x="90" y="312" font-size="36" font-weight="600" fill="#17332b">The best things people make</text><text x="90" y="358" font-size="36" font-weight="600" fill="#17332b">with Claude, hunted daily</text>
<text x="90" y="446" font-size="25" fill="#a0168e" font-weight="700">Finds, skills and security scans</text></svg>`;
await sharp(Buffer.from(svg)).png().toFile('public/og.png');
