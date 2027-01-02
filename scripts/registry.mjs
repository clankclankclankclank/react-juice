// Checks each component is safe to ship, writes the shadcn registry files and measures what each component adds to a bundle.
import assert from 'node:assert/strict';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { build, createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const SHARED = {
  '@/lib/light-surface': { path: 'lib/light-surface.tsx', type: 'registry:lib', requires: ['@/hooks/use-onscreen-frame', '@/lib/pixel-shader'] },
  '@/hooks/use-onscreen-frame': { path: 'hooks/use-onscreen-frame.ts', type: 'registry:hook' },
  '@/hooks/use-glide': { path: 'hooks/use-glide.ts', type: 'registry:hook' },
  '@/hooks/use-count': { path: 'hooks/use-count.ts', type: 'registry:hook', requires: ['@/hooks/use-onscreen-frame'] },
  '@/lib/pixel-shader': { path: 'lib/pixel-shader.ts', type: 'registry:lib' }
};
const names = (await readdir(`${root}src/components/juice`)).map(file => file.replace('.tsx', ''));
const site = (await Promise.all((await readdir(`${root}src/site`)).filter(f => f.endsWith('.tsx')).map(f => readFile(`${root}src/site/${f}`, 'utf8')))).join('\n');

const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { CATALOG, ENTRIES } = await server.ssrLoadModule('/src/site/entries.ts');
const { pathOf } = await server.ssrLoadModule('/src/site/entry.ts');
await server.close();

await mkdir(`${root}public/r`, { recursive: true });
const index = [];
const sizes = {};
const traits = {};
// One at a time, so a build doesn't take over the computer.
for (const name of names) {
  const path = `components/juice/${name}.tsx`;
  const source = await readFile(`${root}src/${path}`, 'utf8');
  const imports = [...source.matchAll(/from '([^']+)'/g)].map(match => match[1]);
  assert(source.startsWith("'use client';"), `${name} must start with 'use client' to work in Next.js`);
  assert(imports.every(id => id === 'react' || id === 'react-dom' || id in SHARED), `${name} imports something the registry can't ship: ${imports}`);
  assert(site.includes(`slug: '${name}'`), `${name} has no catalog entry`);

  const shared = new Set(imports.filter(id => id in SHARED));
  for (const id of shared) for (const dependency of SHARED[id].requires ?? []) shared.add(dependency);
  traits[name] = {
    helpers: shared.size > 0,
    keyboard: /onKeyDown|<button|<input|<select|<a /.test(source),
    touch: /onTouch|onPointerDown|<button|<input|onClick/.test(source)
  };
  const files = [
    { path, type: 'registry:component', content: source },
    ...(await Promise.all(Array.from(shared, async id => {
      const { path, type } = SHARED[id];
      return { path, type, content: await readFile(`${root}src/${path}`, 'utf8') };
    })))
  ];
  const { name: title, about: description, category } = CATALOG.find(entry => entry.slug === name);
  const about = { name, type: 'registry:component', title, description, categories: [category], dependencies: [] };
  index.push({ ...about, files: files.map(({ path, type }) => ({ path, type })) });
  const item = { $schema: 'https://ui.shadcn.com/schema/registry-item.json', ...about, files };
  await writeFile(`${root}public/r/${name}.json`, JSON.stringify(item, null, 2));

  const result = await build({
    configFile: false,
    root,
    logLevel: 'error',
    publicDir: false,
    resolve: { alias: { '@': `${root}src` } },
    build: {
      write: false,
      minify: true,
      lib: { entry: `${root}src/${path}`, formats: ['es'] },
      rollupOptions: { external: ['react', 'react-dom', 'react/jsx-runtime'] }
    }
  });
  const code = [result].flat()[0].output.map(chunk => chunk.code ?? '').join('');
  sizes[name] = Math.round(gzipSync(code).length / 102.4) / 10;
}
// Playhead, the free template, installs as one block next to the project's other components.
{
  const folder = 'templates/playhead/';
  const parts = await Promise.all((await readdir(`${root}src/${folder}`)).map(async file => ({
    path: folder + file,
    type: file.endsWith('.css') ? 'registry:file' : 'registry:component',
    target: `components/playhead/${file}`,
    content: await readFile(`${root}src/${folder}${file}`, 'utf8')
  })));
  const helpers = await Promise.all(['@/hooks/use-onscreen-frame', '@/lib/pixel-shader'].map(async id => {
    const { path, type } = SHARED[id];
    return { path, type, content: await readFile(`${root}src/${path}`, 'utf8') };
  }));
  const files = [...parts, ...helpers];
  const about = {
    name: 'playhead',
    type: 'registry:block',
    title: 'Playhead',
    description: 'A portfolio template that plays like a film on an editing timeline.',
    categories: ['templates'],
    dependencies: ['@fontsource-variable/anybody']
  };
  index.push({ ...about, files: files.map(({ content, ...file }) => file) });
  await writeFile(`${root}public/r/playhead.json`, JSON.stringify({ $schema: 'https://ui.shadcn.com/schema/registry-item.json', ...about, files }, null, 2));
}
// The index for the shadcn directory, and the same list for installing straight from the GitHub repository.
const registry = { $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'react-juice', homepage: 'https://reactjuice.dev' };
const inRepo = item => ({ ...item, files: item.files.map(file => ({ ...file, path: 'src/' + file.path })) });
await writeFile(`${root}public/r/registry.json`, JSON.stringify({ ...registry, items: index }, null, 2) + '\n');
await writeFile(`${root}registry.json`, JSON.stringify({ ...registry, items: index.map(inRepo) }, null, 2) + '\n');
const pages = ['/', '/components', '/templates', '/templates/playhead', '/installation', ...CATALOG.map(pathOf)];
await writeFile(`${root}public/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(page => `<url><loc>https://reactjuice.dev${page}</loc></url>`).join('\n')}\n</urlset>\n`);
// The site's own short list. Demos, props and code load separately.
const listed = ENTRIES.map(({ group, entry: { slug, category, name, about, tip, draws, reduced } }) => ({ slug, category, name, about, tip, draws, reduced, group }));
await writeFile(`${root}src/site/catalog.json`, JSON.stringify(listed, null, 2) + '\n');
await writeFile(`${root}src/site/traits.json`, JSON.stringify(traits, null, 2) + '\n');
await writeFile(`${root}src/site/sizes.json`, JSON.stringify(sizes, null, 2) + '\n');
console.log('Registry ready. Gzipped KB:', sizes);

// Preserve release order even on hosts with a shallow Git checkout.
const historyPath = `${root}src/site/releases.json`;
const releases = JSON.parse(await readFile(historyPath, 'utf8'));
const known = new Set(releases.flat());
const added = names.filter(name => !known.has(name)).sort();
if (added.length) {
  releases.unshift(added);
  await writeFile(historyPath, JSON.stringify(releases, null, 2) + '\n');
}
