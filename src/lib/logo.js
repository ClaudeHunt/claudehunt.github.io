// The ClaudeHunt mark: a letter C that is also a magnifying glass, with its find in the middle.
// Drawn for this project on a 64 by 64 grid.
const at = (deg, r) => { const a = (deg * Math.PI) / 180; return `${(29 + r * Math.cos(a)).toFixed(2)} ${(29 + r * Math.sin(a)).toFixed(2)}`; };
export const MARK = `<path d="M${at(8, 16)}A16 16 0 1 1 ${at(-48, 16)}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M${at(45, 17)}L52 52" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round"/><circle cx="29" cy="29" r="4.6" fill="currentColor"/>`;
