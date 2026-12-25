import traits from './traits.json';
import type { Listed } from './catalog';
import { CATEGORIES } from './entry';
import sizes from './sizes.json';

export const filters = {
  renderer: ['CSS', 'HTML', 'SVG', 'Canvas', 'WebGL'],
  size: ['Under 2 KB', 'Under 5 KB', 'Under 10 KB'],
  interaction: ['Hover', 'Click', 'Drag', 'Scroll', 'Automatic'],
  motion: ['Static fallback', 'Reduced motion'],
  use: ['SaaS', 'Portfolio', 'Ecommerce', 'Landing page'],
  input: ['Keyboard', 'Touch'],
  dependencies: ['Standalone', 'Shared helpers'],
};
export type Filters = Partial<Record<keyof typeof filters, string>>;
export function matches(entry: Omit<Listed, 'group'>, query: string, selected: Filters = {}) {
  const { slug, category, draws, reduced, about, tip, name } = entry;
  const kb = sizes[slug as keyof typeof sizes];
  const description = [about, tip].join(' ');
  const tags: string[] = [
    traits[slug as keyof typeof traits]?.helpers
      ? 'Shared helpers'
      : 'Standalone',
  ];
  if (/hover|point|cursor|mouse/i.test(description)) tags.push('Hover');
  if (/click|tap|select|press|choose|toggle/i.test(description))
    tags.push('Click');
  if (/drag|swipe|pull|slide /i.test(description)) tags.push('Drag');
  if (/scroll|wheel /i.test(description)) tags.push('Scroll');
  if (
    category === 'backgrounds' ||
    /automatic|loops|on mount/i.test(description)
  )
    tags.push('Automatic');
  if (
    traits[slug as keyof typeof traits]?.keyboard ||
    /arrow keys|keyboard/i.test(description)
  )
    tags.push('Keyboard');
  if (
    traits[slug as keyof typeof traits]?.touch ||
    /tap|swipe/i.test(description)
  )
    tags.push('Touch');
  if (/still|static|freeze|holds|pauses|fixed/i.test(reduced))
    tags.push('Static fallback');
  if (reduced && !/^none$/i.test(reduced)) tags.push('Reduced motion');
  if (category === 'backgrounds' || category === 'text')
    tags.push('Landing page');
  if (category === 'micro' || category === 'components') tags.push('SaaS');
  if (
    /photo|image|gallery|card|print|cover|atlas/i.test(description) ||
    category === 'text'
  )
    tags.push('Portfolio');
  if (
    /price|cart|pay|product|checkout|order|receipt|confirm|shop|review|stepper/i.test(
      description + name,
    )
  )
    tags.push('Ecommerce');
  const searchable = [
    slug,
    name,
    CATEGORIES[category],
    description,
    draws,
    reduced,
    ...tags,
  ]
    .join(' ')
    .toLowerCase();
  const limits = /under\s*(\d+(?:\.\d+)?)\s*kb/gi;
  for (const match of query.matchAll(limits)) {
    if (!(kb < Number(match[1]))) return false;
  }
  return (
    Object.entries(selected).every(
      ([k, v]) =>
        !v ||
        (k === 'size'
          ? kb < Number(v.split(' ')[1])
          : k === 'renderer'
            ? draws.includes(v) || (v === 'HTML' && draws === 'DOM')
            : tags.includes(v)),
    ) &&
    query
      .toLowerCase()
      .replace(limits, ' ')
      .trim()
      .split(/\s+/)
      .every((term) => searchable.includes(term))
  );
}
