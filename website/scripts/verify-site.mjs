import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Anonymous, read-only checks. Never submit sign-in or deletion requests.
const base = new URL(process.env.SMOKE_BASE_URL || 'https://lumina-staging-phi.vercel.app');
assert.ok(base.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(base.hostname));
const request = (path, options = {}) => fetch(new URL(path, base), {
  redirect: 'manual', signal: AbortSignal.timeout(30_000), ...options,
});
const pages = new Map();
for (const path of ['/', '/features', '/showcase', '/pricing', '/download', '/support', '/privacy', '/terms', '/login']) {
  const response = await request(path);
  assert.equal(response.status, 200, `${path}: expected a public page`);
  assert.match(response.headers.get('content-type') || '', /text\/html/);
  const html = await response.text();
  assert.match(html, /<h1[\s>]/, `${path}: missing page heading`);
  assert.match(html, /href="\/support"/, `${path}: missing support navigation`);
  pages.set(path, html);
  if (path === '/login') {
    assert.match(response.headers.get('cache-control') || '', /no-store/);
    assert.match(html, /Continue with Google/, 'Live Google sign-in is unavailable');
  }
  console.log(`PASS ${path}`);
}
assert.match(pages.get('/support'), /mailto:luminapiano\.app@gmail\.com/);
assert.match(pages.get('/support'), /manual request, not instant deletion/);
assert.match(pages.get('/pricing'), /No time limit/);
assert.match(pages.get('/'), /without a watermark/i);
assert.doesNotMatch(pages.get('/'), /one-time license|trial and purchase|href="\/pricing"/i);
assert.doesNotMatch(pages.get('/pricing'), /checkout|\$10|purchase/i);
assert.match(pages.get('/download'), /No time limit/);
assert.match(pages.get('/privacy'), /90 days/);
assert.match(pages.get('/terms'), /no time limit/i);

const releases = await readFile(new URL('../src/lib/releases.ts', import.meta.url), 'utf8');
const installer = releases.match(/url: "([^"]+)"/)?.[1];
assert.ok(installer && pages.get('/download').includes(installer), 'Live download does not match the release manifest');

for (const path of ['/account', '/auth/callback?next=https%3A%2F%2Fexample.com']) {
  const response = await request(path);
  assert.ok([302, 303, 307, 308].includes(response.status), `${path}: expected redirect`);
  const location = response.headers.get('location');
  assert.ok(location, `${path}: missing redirect destination`);
  const destination = new URL(location, base);
  assert.equal(destination.origin, base.origin, 'Unexpected external auth redirect');
  assert.equal(destination.pathname, '/login');
  assert.match(response.headers.get('cache-control') || '', /no-store/);
  console.log(`PASS ${path.split('?')[0]}: anonymous access and private caching`);
}

const media = await readFile(new URL('../src/lib/home-media.ts', import.meta.url), 'utf8');
const paths = new Set([...media.matchAll(/"(\/media\/[^"\s]+)"/g)].map(match => match[1]));
for (const path of paths) {
  const response = await request(path, { method: 'HEAD' });
  assert.equal(response.status, 200, `Missing media: ${path}`);
  const type = response.headers.get('content-type') || '';
  const expected = path.includes('.mp4') ? /video\/mp4/ : path.includes('.vtt') ? /text\/vtt/ : /image\//;
  assert.match(type, expected, `Wrong media type: ${path}`);
}
console.log(`PASS ${paths.size} media files`);
console.log('Live site checks passed. This does not test inbox delivery, Google authentication, or installer execution.');
