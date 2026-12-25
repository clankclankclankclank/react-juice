import list from './catalog.json';
import type { Entry } from './entry';
import { GROUPS } from './groups';

/** What lists, search and page titles need. scripts/registry.mjs writes it from the full entries. */
export type Listed = Pick<Entry, 'slug' | 'category' | 'name' | 'about' | 'tip' | 'draws' | 'reduced'> & { group: keyof typeof GROUPS };
export const CATALOG = list as Listed[];

const entries = new Map<string, Promise<Entry>>();
/** One component with its demo, props and code. Read it with `use`, inside a Suspense. */
export function entryOf({ slug, group }: Listed) {
  let entry = entries.get(slug);
  if (!entry) entries.set(slug, (entry = GROUPS[group]().then(found => found.find(each => each.slug === slug)!)));
  return entry;
}
