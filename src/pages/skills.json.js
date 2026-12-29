// Open data under CC BY-NC-SA 4.0 (LICENSE-CONTENT.md): name ClaudeHunt, link back, no commercial use.
import { skills } from '../lib/data.js';

export const GET = () => Response.json(skills.map(({ skill, facts, score, rank, reports }) => ({ rank, ...skill, score, reports: reports.length, worked: reports.filter((r) => r.result === 'worked').length, stars: facts?.stars, license: facts?.license, updated: facts?.pushed, scan: facts?.scan })));
