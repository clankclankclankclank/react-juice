import { MemoryRouter } from 'react-router';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { STUDIO } = await server.ssrLoadModule('/src/site/studio.tsx');
  const { matches } = await server.ssrLoadModule('/src/site/discovery.ts');
  const { startSettings } = await server.ssrLoadModule('/src/site/entry.ts');
  assert.equal(new Set(STUDIO.map((e) => e.slug)).size, 13);
  for (const entry of STUDIO) {
    const html = renderToStaticMarkup(
      createElement(entry.Demo, { settings: startSettings(entry) }),
    );
    assert.ok(html.includes('demo-'), entry.slug);
    assert.ok(entry.usage('').includes('/' + entry.slug + "'"));
  }
  // Installed components must work outside the catalog, including when data
  // is still loading or a parent supplies the clock or loading state.
  async function renderPixel(slug, props) {
    const { default: Pixel } = await server.ssrLoadModule(
      '/src/components/juice/' + slug + '.tsx',
    );
    return renderToStaticMarkup(createElement(Pixel, props));
  }
  for (const [slug, props] of [
    ['diff-text', { values: [] }],
    ['fluid-stepper', { steps: [] }],
    ['infinite-canvas', { images: [] }],
    ['stacked-notifications', { messages: [] }],
    ['juice-bar', { items: [] }],
    ['juice-bar', { items: [{ label: 'None', value: 0 }] }],
    ['clothesline', { children: [] }],
    ['awning', { label: 'Room', options: [] }],
    ['hole-punch', { label: 'List', items: [] }],
    ['read-along', { children: '' }],
    ['shear-type', { children: '' }],
    ['roll-call', { children: '' }],
    ['paper-clock', { to: 'not a date' }],
  ]) {
    assert.doesNotMatch(await renderPixel(slug, props), /NaN|Infinity/, slug);
  }
  // The practical pieces get real data, which is sometimes missing or not chosen yet.
  for (const [slug, props] of [
    ['open-slots', { slots: [], onBook() {} }],
    ['open-slots', { slots: ['soon', '2027-01-04T09:00:00Z'], onBook() {} }],
    ['stack-bars', { label: 'Visits', series: [], data: [] }],
    ['stack-bars', { label: 'Visits', series: [{ key: 'a', label: 'A' }], data: [{ label: 'Mon', values: {} }] }],
    ['glide-table', { label: 'Empty', columns: [], rows: [], rowKey: String }],
    ['metric-tile', { label: 'Visits', points: [] }],
    ['tidy-cart', { defaultItems: [] }],
    ['review-filter', { reviews: [] }],
    ['year-grid', { days: [] }],
  ]) {
    assert.doesNotMatch(await renderPixel(slug, props), /NaN|Infinity/, slug);
  }
  // Half past eleven at night in London is already the next morning in Tokyo.
  const late = { slots: ['2027-01-04T23:30:00Z'], onBook() {} };
  assert.match(await renderPixel('open-slots', late), /Mon, Jan 4/);
  const tokyo = await renderPixel('open-slots', { ...late, timeZone: 'Asia/Tokyo' });
  assert.match(tokyo, /Tue, Jan 5/);
  assert.match(tokyo, />8:30\sAM</);
  // A price drops for every seat from the first seat of a tier, not one later.
  const tiers = [{ from: 1, price: 12 }, { from: 25, price: 9 }];
  assert.match(await renderPixel('seat-pricing', { tiers, value: 24 }), /\$288<[\s\S]*\$12</);
  assert.match(await renderPixel('seat-pricing', { tiers, value: 25 }), /\$225<[\s\S]*\$9</);
  const cart = { freeFrom: 50, items: [{ id: 'a', name: 'Mug', price: 18, quantity: 2 }] };
  assert.match(await renderPixel('tidy-cart', cart), /\$14\.00<[\s\S]*\$36\.00</);
  // A code worth more than the order never makes the total negative.
  const promo = await renderPixel('promo-field', { total: 10, value: { code: 'BIG', off: 25 }, onApply() {} });
  assert.match(promo, /−\$10\.00/);
  assert.match(promo, /<strong>\$0\.00/);
  const caption = await renderPixel('kinetic-caption', {
    text: 'one  two three',
    bpm: 120,
    seconds: 0.5,
  });
  assert.match(caption, /data-active="true">two/);
  assert.doesNotMatch(caption, /<input|<button/);
  const loaded = await renderPixel('smart-skeleton', {
    children: 'Ready',
    loading: false,
  });
  assert.match(loaded, /aria-busy="false"/);
  assert.doesNotMatch(loaded, /<button|inert=""/);
  // A countdown that is over shows zeros, never negative numbers.
  assert.doesNotMatch(await renderPixel('paper-clock', { to: 0 }), />-\d/);
  const stepper = await renderPixel('fluid-stepper', {
    steps: ['Only step'], initial: 8,
  });
  assert.match(stepper, /aria-current="step"/);
  assert.doesNotMatch(stepper, /NaN|Infinity/);
  assert.equal(STUDIO.filter((e) => matches(e, 'background webgl')).length, 2);
  assert.equal(STUDIO.filter((e) => matches(e, 'under 0kb')).length, 0);
  assert.deepEqual(
    STUDIO.filter((e) =>
      matches(e, 'checkout', { use: 'Ecommerce', renderer: 'CSS' }),
    ).map((e) => e.slug),
    ['morphing-checkout'],
  );
  assert.equal(
    STUDIO.filter((e) =>
      matches(e, '', { renderer: 'WebGL', dependencies: 'Standalone' }),
    ).length,
    0,
  );
  const { CATALOG } = await server.ssrLoadModule('/src/site/entries.ts');
  const { ordered, isNew } = await server.ssrLoadModule(
    '/src/site/releases.ts',
  );
  const { default: releases } = await server.ssrLoadModule(
    '/src/site/releases.json',
  );
  const { ENTRIES } = await server.ssrLoadModule('/src/site/entries.ts');
  for (const { group, entry } of ENTRIES) {
    if (!['forms', 'ledger', 'wayfinding', 'storefront'].includes(group)) continue;
    assert.ok(entry.usage('').includes('/' + entry.slug + "'"), entry.slug);
    for (const small of [true, false])
      assert.doesNotMatch(renderToStaticMarkup(createElement(entry.Demo, { small, settings: startSettings(entry) })), /NaN|Infinity|undefined/, entry.slug);
  }
  const newest = ordered(CATALOG, 'newest');
  assert.deepEqual(
    newest.map((e) => e.slug),
    releases.flat().filter((slug) => CATALOG.some((e) => e.slug === slug)),
  );
  assert.deepEqual(
    newest.filter((e) => isNew(e.slug)).map((e) => e.slug),
    releases[0],
  );
  const alphabetic = ordered(CATALOG, 'az');
  assert.equal(alphabetic[0].name, 'Action Halo');
  assert.ok(
    alphabetic.every(
      (e, i) =>
        !i ||
        alphabetic[i - 1].name.localeCompare(e.name, 'en', { numeric: true }) <=
          0,
    ),
  );
  const backgrounds = newest.filter(
    (e) => e.category === 'backgrounds' && matches(e, 'webgl'),
  );
  assert.ok(
    backgrounds.length && backgrounds.every((e) => e.draws.includes('WebGL')),
  );
  const { default: Browse } = await server.ssrLoadModule(
    '/src/site/browse.tsx',
  );
  const render = (search = '') =>
    renderToStaticMarkup(
      createElement(
        MemoryRouter,
        { initialEntries: ['/components' + search] },
        createElement(Browse),
      ),
    );
  const slugs = (html) =>
    Array.from(html.matchAll(/data-slug="([^"]+)"/g), (m) => m[1]);
  const initial = render();
  assert.equal(
    (initial.match(/class="release-tag"/g) ?? []).length,
    releases[0].length,
  );
  assert.deepEqual(
    slugs(initial),
    newest.map((e) => e.slug),
  );
  assert.deepEqual(
    slugs(render('?sort=az')),
    alphabetic.map((e) => e.slug),
  );
  assert.deepEqual(
    slugs(render('?category=backgrounds&renderer=WebGL&q=webgl')),
    backgrounds.map((e) => e.slug),
  );
  assert.match(render('?q=NoSuchPixelAtAll'), /No matching components/);
  const readme = await readFile('README.md', 'utf8');
  assert.ok(readme.includes(`${CATALOG.length} free animated components`), 'README: total count');
  for (const category of ['components', 'text', 'backgrounds', 'micro']) {
    const count = CATALOG.filter((e) => e.category === category).length;
    assert.match(readme, new RegExp(`category=${category}\\) \\| ${count} \\|`), `README: ${category} count`);
  }
  console.log(
    'Studio, explorer and release checks passed for',
    CATALOG.length,
    'components',
  );
} finally {
  await server.close();
}
