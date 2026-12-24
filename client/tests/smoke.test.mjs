import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
test('123 destinations with webp images present', () => {
  const data = fs.readFileSync(path.join(root,'src/data/destinationsData.js'),'utf8');
  const imgs = [...data.matchAll(/destinations\/([a-z0-9-]+)\.webp/g)].map(m=>m[1]);
  assert.ok(imgs.length >= 120, `only ${imgs.length}`);
  for (const slug of imgs) assert.ok(fs.existsSync(path.join(root,'public/destinations',slug+'.webp')), slug);
});
test('hero webp exists', () => assert.ok(fs.existsSync(path.join(root,'public/hero.webp'))));
test('api waking + keepalive present', () => {
  const api = fs.readFileSync(path.join(root,'src/services/api.js'),'utf8');
  assert.match(api, /WAKING_EVENT/); assert.match(api, /Keep-alive/);
});
