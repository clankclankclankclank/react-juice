import releases from './releases.json';
import type { Entry } from './entry';

const rank = new Map(releases.flat().map((slug, index) => [slug, index]));
const latest = new Set(releases[0]);
export const isNew = (slug: string) => latest.has(slug);

export function ordered(entries: Entry[], sort: string) {
  return [...entries].sort((a, b) =>
    sort === 'az'
      ? a.name.localeCompare(b.name, 'en', { numeric: true })
      : (rank.get(a.slug) ?? Infinity) - (rank.get(b.slug) ?? Infinity),
  );
}
