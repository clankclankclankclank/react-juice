// Saves every page in the sitemap as finished HTML with its own title, description and picture, so search engines, link previews and AI agents can read it without running the site.
import assert from 'node:assert/strict';
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const work = 'node_modules/.pages';
await build({ logLevel: 'error', build: { ssr: 'src/site/prerender.tsx', outDir: work, emptyOutDir: true, copyPublicDir: false } });
const { render, metaOf, partsOf } = await import(pathToFileURL(`${work}/prerender.js`));

const safe = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const files = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'));
await rm('dist/.vite', { recursive: true });
/** Vite lists a file that several pages share under its short name. */
function keyOf(part) {
  const key = part in files ? part : Object.keys(files).find(each => files[each].name === basename(part, '.tsx'));
  assert(key, `${part} isn't in the build`);
  return key;
}
/** The scripts and styles behind a source file, with everything it imports. */
function assetsOf(name, found = new Set()) {
  const { file, css = [], imports = [], isEntry } = files[name];
  if (isEntry || found.has(file)) return found;
  for (const each of [...css, file]) found.add(each);
  for (const each of imports) assetsOf(each, found);
  return found;
}
const shell = await readFile('dist/index.html', 'utf8');
const pages = [...(await readFile('dist/sitemap.xml', 'utf8')).matchAll(/<loc>([^<]+)/g)].map(([, url]) => new URL(url).pathname);
const titles = new Set();
for (const path of [...pages, '/404']) {
  const { title, about, image, url } = metaOf(path);
  assert(!titles.has(title), `Two pages are called "${title}"`);
  titles.add(title);
  await access(`dist${new URL(image).pathname}`);
  const head = [
    `<title>${safe(title)}</title>`,
    `<meta name="description" content="${safe(about)}" />`,
    path === '/404' ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${url}" />\n    <meta property="og:url" content="${url}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="React Juice" />',
    `<meta property="og:title" content="${safe(title)}" />`,
    `<meta property="og:description" content="${safe(about)}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta name="twitter:card" content="summary_large_image" />'
  ].join('\n    ');
  // Named here, so the page has its styles from the start and its code on the way.
  const parts = [...new Set(partsOf(path).flatMap(part => [...assetsOf(keyOf(part))]))].map(file => (file.endsWith('.css') ? `<link rel="stylesheet" crossorigin href="/${file}">` : `<link rel="modulepreload" crossorigin href="/${file}">`));
  const html = await render(path);
  assert(/<h1[ >]/.test(html), `${path} has no heading`);
  // Functions, because a $ in a page would mean something in a plain replacement.
  const page = shell.replace(/<!-- scripts\/pages[^>]*-->\s*<title>[^<]*<\/title>/, () => head).replace('  </head>', () => parts.map(part => `    ${part}\n`).join('') + '  </head>').replace('<div id="root"></div>', () => `<div id="root"${path === '/404' ? '' : ` data-page="${path}"`}>${html}</div>`);
  assert(page.includes('rel="canonical"') !== (path === '/404') && page.includes('<h1'), path);
  const file = `dist${path === '/' ? '/index' : path}.html`;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, page);
}
console.log(`${pages.length} pages and the "not found" page are ready.`);
