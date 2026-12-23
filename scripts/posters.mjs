// Photographs components for the demos that show pictures of other components. Usage: node scripts/posters.mjs [slug…]
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { createServer } from 'vite';

const run = promisify(execFile);
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// Chrome takes the picture once the page has loaded, so this image keeps the page loading while the demo plays.
const wait = {
  name: 'wait',
  transformIndexHtml: html => html.replace('</body>', '<img src="/wait.svg" alt="" hidden /></body>'),
  configureServer: ({ middlewares }) => void middlewares.use('/wait.svg', (_, response) => {
    setTimeout(() => response.setHeader('Content-Type', 'image/svg+xml').end('<svg xmlns="http://www.w3.org/2000/svg"/>'), 3600);
  })
};
const server = await createServer({ plugins: [wait], server: { port: 5197, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const { POSTER_SLUGS, TONES } = await server.ssrLoadModule('/src/site/posters.ts');
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : POSTER_SLUGS;
const work = await mkdtemp(join(tmpdir(), 'posters-'));
await mkdir('public/posters', { recursive: true });

async function shoot(slug) {
  const png = join(work, slug + '.png');
  await run(chrome, [
    '--headless=new', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${join(work, slug)}`, '--window-size=480,300',
    '--force-device-scale-factor=2', `--screenshot=${png}`, `http://127.0.0.1:5197/scripts/poster.html?${encodeURIComponent(TONES[slug] ?? '')}#${slug}`
  ], { timeout: 45000 });
  await run('cwebp', ['-quiet', '-q', '80', '-resize', '720', '0', png, '-o', `public/posters/${slug}.webp`]);
  console.log(slug);
}
try {
  await shoot(slugs[0]);
  const queue = slugs.slice(1);
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let slug = queue.shift(); slug; slug = queue.shift()) await shoot(slug);
  }));
} finally {
  await server.close();
  await rm(work, { recursive: true, force: true });
}
