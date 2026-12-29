import site from '../../../../site.config.mjs';
import { badge, svg } from '../../../lib/badge.js';
import { people } from '../../../lib/data.js';
export const getStaticPaths = () => people.all.map((p) => ({ params: { name: p.name }, props: { p } }));
export const GET = ({ props: { p } }) => svg(badge(site.name, p.maintainer ? 'maintainer' : p.founder ? `founding hunter ${p.founder}` : p.level.toLowerCase()));
