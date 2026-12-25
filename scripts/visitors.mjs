// Writes the number of visitors in the last seven days into the homepage. Run it before publishing: npm run visitors. It asks Vercel through your own sign-in, so the site needs no key.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const { projectId } = JSON.parse(readFileSync('.vercel/project.json', 'utf8'));
const until = new Date(), since = new Date(until - 7 * 86_400_000);
const range = new URLSearchParams({ projectId, since: since.toISOString(), until: until.toISOString() });
const { data } = JSON.parse(execFileSync('npx', ['-y', 'vercel', 'api', `/v1/query/web-analytics/visits/count?${range}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
assert(Number.isInteger(data?.visitors), 'Vercel gave no visitor count');
writeFileSync('src/site/visitors.json', `${JSON.stringify({ count: data.visitors, on: until.toISOString().slice(0, 10) })}\n`);
console.log(`${data.visitors} visitors in the last seven days`);
