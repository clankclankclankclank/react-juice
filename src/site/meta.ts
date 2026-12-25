import { CATALOG } from './catalog';
import { ORIGIN, pathOf } from './entry';

const KINDS = { components: 'a free React component', micro: 'a free React micro-interaction', text: 'a free React text animation', backgrounds: 'a free animated React background' };
const HOME = {
  title: 'React Juice: animated React components',
  about: `${CATALOG.length} free animated React components that take on your site's colors, corners and light or dark mode. Copy the code, or install one with a shadcn command.`
};
const PAGES: Record<string, { title: string; about: string; image?: string }> = {
  '/': HOME,
  '/components': { title: `${CATALOG.length} free animated React components`, about: 'Every React Juice component, running live. Search by effect, filter by size or renderer, then copy the code or install it with one command.' },
  '/installation': { title: 'Installation', about: 'Add React Juice components with one shadcn command, or copy the files yourself. They use your shadcn/ui theme, and there is no package to keep updated.' },
  '/templates': { title: 'React website templates', about: 'Finished React sites that you can open and use before you take the code. Playhead, a portfolio, is free and open source.' },
  '/templates/playhead': { title: 'Playhead, a free React portfolio template', about: 'A portfolio that plays like a film on an editing timeline. Press play or scrub. Free, open source and MIT licensed.', image: '/templates/playhead.jpg' }
};

/** The title, description and picture of a page, for the browser tab, search results and shared links. */
export function metaOf(path: string) {
  const entry = CATALOG.find(each => pathOf(each) === path);
  const { title, about, image = '/og.jpg' } = entry
    ? { title: `${entry.name}, ${KINDS[entry.category]}`, about: `${entry.about} Free and MIT licensed.`, image: `/share/${entry.slug}.jpg` }
    : PAGES[path] ?? { title: 'Page not found', about: HOME.about };
  return { title: path === '/' ? title : `${title} | React Juice`, about, image: ORIGIN + image, url: ORIGIN + path };
}
