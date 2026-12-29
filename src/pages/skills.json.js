// Open data: anyone may build on the list.
import { skills } from '../lib/data.js';

export const GET = () => Response.json(skills.map(({ skill, facts, score, rank }) => ({ rank, ...skill, score, stars: facts?.stars, license: facts?.license, updated: facts?.pushed, scan: facts?.scan })));
