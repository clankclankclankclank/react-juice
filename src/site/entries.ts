import { CATEGORIES } from './entry';
import { GROUPS } from './groups';

const loaded = await Promise.all(Object.entries(GROUPS).map(async ([group, load]) => (await load()).map(entry => ({ group, entry }))));

/** Every component with its demo, for the scripts. The site uses the short list in catalog.ts and loads demos as it needs them. */
export const ENTRIES = Object.keys(CATEGORIES).flatMap(id => loaded.flat().filter(({ entry }) => entry.category === id));
export const CATALOG = ENTRIES.map(({ entry }) => entry);
