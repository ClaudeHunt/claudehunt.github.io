// Makes the logo files, favicon and share image from one drawing. Run it after changing the name or colours.
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import site from '../site.config.mjs';
import { MARK } from '../src/lib/logo.js';

const EMBER = '#b5432a', CREAM = '#fff8ef', INK = '#211c17';
const tile = (radius) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" color="${CREAM}"><rect width="64" height="64" rx="${radius}" fill="${EMBER}"/><g transform="translate(2.2 2.2) scale(.92)">${MARK}</g></svg>`;
await mkdir('brand', { recursive: true });
await writeFile('public/favicon.svg', tile(15));
await writeFile('brand/logo.svg', tile(15));
await writeFile('brand/mark.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" color="${EMBER}">${MARK}</svg>`);
await sharp(Buffer.from(tile(0)), { density: 900 }).resize(500).png().toFile('brand/avatar.png'); // GitHub rounds the corners itself
await sharp(Buffer.from(tile(0)), { density: 400 }).resize(180).png().toFile('public/apple-touch-icon.png');
const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${EMBER}"/>
<g color="#c65a3d" transform="translate(690 20) scale(11.5)">${MARK}</g>
<g color="${CREAM}" transform="translate(66 62) scale(1.35)">${MARK}</g>
<g fill="${CREAM}" font-family="Source Serif 4, Georgia, serif"><text x="164" y="120" font-size="44" font-weight="600">${site.name}</text>
<text x="80" y="330" font-size="88" font-weight="600" letter-spacing="-2">The best of Claude,</text><text x="80" y="430" font-size="88" font-weight="600" letter-spacing="-2">without the noise</text></g>
<text x="82" y="545" font-size="31" fill="${CREAM}" font-family="Hanken Grotesk, Segoe UI, Arial, sans-serif">Daily finds, scanned skills and prompts you can copy</text></svg>`;
await sharp(Buffer.from(card)).png().toFile('public/og.png');
await sharp({ create: { width: 900, height: 320, channels: 4, background: '#ffffff' } }).composite([
  { input: await sharp('brand/avatar.png').resize(256).toBuffer(), left: 20, top: 30 },
  { input: await sharp(Buffer.from(tile(15)), { density: 400 }).resize(128).toBuffer(), left: 320, top: 30 },
  { input: await sharp(Buffer.from(tile(15)), { density: 300 }).resize(40).toBuffer(), left: 480, top: 30 },
  { input: await sharp(Buffer.from(tile(15)), { density: 200 }).resize(18).toBuffer(), left: 550, top: 30 },
  { input: await sharp('brand/mark.svg', { density: 600 }).resize(256).toBuffer(), left: 620, top: 30 },
]).png().toFile(process.argv[2] ?? '/dev/null').catch(() => {});
