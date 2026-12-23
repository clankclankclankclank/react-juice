import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true }
});

try {
  const { FRAMES } = await server.ssrLoadModule('/src/site/frames.tsx');
  const { CATALOG } = await server.ssrLoadModule('/src/site/catalog.tsx');
  const { startSettings } = await server.ssrLoadModule('/src/site/entry.ts');
  const { matches } = await server.ssrLoadModule('/src/site/discovery.ts');
  for (const entry of FRAMES) {
    const { slug } = entry;
    assert.equal(CATALOG.filter((item) => item.slug === slug).length, 1, slug);
    assert.ok(matches(entry, slug, { input: 'Keyboard' }), slug);
    assert.ok(matches(entry, slug, { input: 'Touch' }), slug);
    assert.ok(entry.usage('').includes('/' + slug + "'"), slug);
    const registry = JSON.parse(await readFile(`public/r/${slug}.json`, 'utf8'));
    assert.deepEqual(registry.dependencies, []);
    for (const file of registry.files) {
      assert.equal(file.content, await readFile('src/' + file.path, 'utf8'), file.path);
    }
    for (const small of [false, true]) {
      const settings = startSettings(entry);
      const html = renderToStaticMarkup(createElement(entry.Demo, { settings, small }));
      assert.match(html, /<button/, slug);
      for (const [, src] of html.matchAll(/src="(\/frames\/[^"]+)"/g)) {
        const data = await readFile('public' + src);
        assert.equal(data.toString('ascii', 8, 12), 'WEBP', src);
      }
    }
  }
  const { JUICE } = await server.ssrLoadModule('/src/site/juice.tsx');
  const { WALL, POSTER_SLUGS, poster } = await server.ssrLoadModule('/src/site/posters.ts');
  const { TEMPLATES } = await server.ssrLoadModule('/src/site/template-rows.tsx');
  for (const entry of JUICE) {
    assert.equal(CATALOG.filter((item) => item.slug === entry.slug).length, 1, entry.slug);
    for (const small of [false, true]) {
      const html = renderToStaticMarkup(
        createElement(MemoryRouter, null, createElement(entry.Demo, { settings: startSettings(entry), small }))
      );
      assert.ok(html.length > 60, entry.slug);
    }
  }
  const pictures = [...WALL, ...POSTER_SLUGS.map(poster), ...TEMPLATES.flatMap(({ slug }) => [1, 2, 3, 4].map((n) => `/templates/${slug}-${n}.webp`))];
  for (const src of pictures) {
    assert.equal((await readFile('public' + src)).toString('ascii', 8, 12), 'WEBP', src);
  }
  console.log('Frames and Juice demos, posters, keyboard and touch filters, registry and image checks passed.');
} finally {
  await server.close();
}
