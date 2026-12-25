import { prerender } from 'react-dom/static';
import { StaticRouter } from 'react-router';
import App from './app';
import { CATALOG } from './catalog';
import { pathOf } from './entry';

export { metaOf } from './meta';

/** Source files a page loads on top of the shared ones. */
export function partsOf(path: string) {
  const entry = CATALOG.find(each => pathOf(each) === path);
  return entry ? [`src/site/${entry.group}.tsx`] : path === '/templates/playhead' ? ['src/templates/playhead/playhead.tsx'] : [];
}

/** The HTML of one page. scripts/pages.mjs saves it, and the browser picks it up from there. */
export async function render(path: string) {
  const problems: unknown[] = [];
  const { prelude } = await prerender(<StaticRouter location={path}><App /></StaticRouter>, {
    // Keeps each part of the page in its place, so the text can be read without running anything.
    progressiveChunkSize: Infinity,
    onError: error => void problems.push(error)
  });
  const html = await new Response(prelude).text();
  if (problems.length) throw new Error(`${path} can't be rendered ahead of time`, { cause: problems[0] });
  return html;
}
