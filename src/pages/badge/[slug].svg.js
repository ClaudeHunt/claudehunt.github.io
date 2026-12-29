import site from '../../../site.config.mjs';
import { badge, svg } from '../../lib/badge.js';
import { crowd, skills } from '../../lib/data.js';
export const getStaticPaths = () => skills.map((row) => ({ params: { slug: row.skill.slug }, props: { row } }));
// A rank or a count of reports. Never a claim that a skill is safe.
export const GET = ({ props: { row } }) => {
  const c = crowd(row.reports);
  return svg(badge(site.name, row.skill.warning ? 'has a warning' : c.total >= 5 ? `worked for ${c.worked} of ${c.total}` : `ranked ${row.rank} of ${skills.length}`));
};
