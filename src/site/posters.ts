/** Components with a picture in public/posters, taken by scripts/posters.mjs. */
export const WALL_SLUGS = [
  'juice-pour', 'prism-reel', 'spectral-fold', 'one-light', 'event-horizon', 'press-proof', 'cover-arc', 'soap-film',
  'backstage-pass', 'photon-loop', 'patch-bay', 'daybreak', 'afterimage-menu', 'pool-floor', 'light-table', 'glass-caustics'
];
export const POSTER_SLUGS = [
  ...WALL_SLUGS,
  'sundial', 'tide-line', 'echo-print', 'glass-focus', 'pulp-type',
  'follow-spot', 'leaf-shade', 'swing-tags', 'crystal-reef', 'velvet-orbs',
  'reaction-tide', 'sand-timer', 'string-lights', 'tally-wheel', 'morphing-checkout',
  'slice-wheel', 'splat-frame', 'last-piece'
];
export const poster = (slug: string) => `/posters/${slug}.webp`;
export const WALL = WALL_SLUGS.map(poster);
/** Accent used for each picture, so the wall isn't one color. */
export const TONES: Record<string, string> = {
  'spectral-fold': '#8d7bff', 'one-light': '#ffb648', 'event-horizon': '#ff9a4a', 'cover-arc': '#ffd257', 'soap-film': '#4fd6c4',
  'photon-loop': '#ff5fa8', 'patch-bay': '#7dde4b', 'pool-floor': '#19b5e6', 'glass-caustics': '#36d6b0', daybreak: '#ffb648',
  'leaf-shade': '#e9b56b', 'crystal-reef': '#22c7b0', 'velvet-orbs': '#a58bff', 'tide-line': '#2fb7ff', 'swing-tags': '#7dde4b',
  'sand-timer': '#ffd257', 'follow-spot': '#ff7ac0', 'morphing-checkout': '#8d7bff', 'press-proof': '#ff4f9a',
  'splat-frame': '#ff4f9a'
};
