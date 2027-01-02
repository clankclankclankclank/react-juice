import type { Entry } from './entry';

/** The files with the demos. Each one loads when a page first shows something from it. */
export const GROUPS = {
  editions: () => import('./editions').then(file => file.EDITIONS),
  collection: () => import('./collection').then(file => file.COLLECTION),
  parts: () => import('./parts').then(file => file.PARTS),
  controls: () => import('./controls').then(file => file.CONTROLS),
  micro: () => import('./micro').then(file => file.MICRO),
  first: () => import('./first').then(file => file.FIRST),
  lettering: () => import('./lettering').then(file => file.LETTERING),
  text: () => import('./text').then(file => file.TEXT),
  scenes: () => import('./scenes').then(file => file.SCENES),
  backgrounds: () => import('./backgrounds').then(file => file.BACKGROUNDS),
  studio: () => import('./studio').then(file => file.STUDIO),
  frames: () => import('./frames').then(file => file.FRAMES),
  juice: () => import('./juice').then(file => file.JUICE),
  forms: () => import('./forms').then(file => file.FORMS),
  ledger: () => import('./ledger').then(file => file.LEDGER),
  wayfinding: () => import('./wayfinding').then(file => file.WAYFINDING),
  storefront: () => import('./storefront').then(file => file.STOREFRONT),
  harvest: () => import('./harvest').then(file => file.HARVEST)
} satisfies Record<string, () => Promise<Entry[]>>;
