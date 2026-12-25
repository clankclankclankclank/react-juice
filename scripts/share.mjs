// Takes the picture that links to a component show when someone shares them. Usage: node scripts/share.mjs [slug…]. Without names, it takes the missing ones.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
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
const server = await createServer({ plugins: [wait], server: { port: 5196, host: '127.0.0.1', hmr: false }, logLevel: 'error' });
await server.listen();
await mkdir('public/share', { recursive: true });
const done = new Set((await readdir('public/share')).map(file => file.replace('.jpg', '')));
const all = (await readdir('src/components/juice')).map(file => file.replace('.tsx', ''));
const queue = process.argv.length > 2 ? process.argv.slice(2) : all.filter(slug => !done.has(slug));
const work = await mkdtemp(join(tmpdir(), 'share-'));

async function shoot(slug) {
  const png = join(work, slug + '.png');
  await run(chrome, [
    '--headless=new', '--use-angle=metal', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${join(work, slug)}`, '--window-size=600,315',
    '--force-device-scale-factor=2', `--screenshot=${png}`, `http://127.0.0.1:5196/scripts/share.html#${slug}`
  ], { timeout: 45000 });
  await run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', png, '--out', `public/share/${slug}.jpg`]);
  console.log(slug);
}
try {
  if (queue.length) await shoot(queue.shift());
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let slug = queue.shift(); slug; slug = queue.shift()) await shoot(slug);
  }));
} finally {
  await server.close();
  await rm(work, { recursive: true, force: true });
}
