// Makes the logo files, favicon and share image from one drawing. Run it after changing them.
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { MARK } from '../src/lib/logo.js';

const EMBER = '#b5432a', CREAM = '#fff8ef';
const tile = (radius) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" color="${CREAM}"><rect width="64" height="64" rx="${radius}" fill="${EMBER}"/><g transform="translate(2.2 2.2) scale(.92)">${MARK}</g></svg>`;
await writeFile('public/favicon.svg', tile(15));
await writeFile('brand/logo.svg', tile(15));
await writeFile('brand/mark.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" color="${EMBER}">${MARK}</svg>`);
await sharp(Buffer.from(tile(0)), { density: 900 }).resize(500).png().toFile('brand/avatar.png'); // GitHub rounds the corners itself
await sharp(Buffer.from(tile(0)), { density: 400 }).resize(180).png().toFile('public/apple-touch-icon.png');
// The words in the share card are shapes, so it looks the same on every computer. Edit brand/share-card.svg to change them.
await sharp('brand/share-card.svg').png().toFile('public/og.png');
