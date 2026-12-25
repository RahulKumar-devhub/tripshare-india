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
test('footer links use onNavigate + real view names', () => {
  const footer = fs.readFileSync(path.join(root,'src/components/Footer.jsx'),'utf8');
  const app = fs.readFileSync(path.join(root,'src/App.jsx'),'utf8');
  assert.match(footer, /onNavigate/);
  assert.match(app, /<Footer onNavigate=/);
  const views = [...footer.matchAll(/navigate\('([^']+)'\)/g)].map(m=>m[1]);
  assert.equal(views.length, 9, `expected 9 footer links, got ${views.length}`);
  for (const v of views) assert.match(app, new RegExp(`currentView === '${v}'`), `view ${v} not rendered in App`);
});
test('auth modal closes on Escape and backdrop click', () => {
  const auth = fs.readFileSync(path.join(root,'src/components/Modals/AuthModal.jsx'),'utf8');
  assert.match(auth, /e\.key === 'Escape'/);
  assert.match(auth, /e\.target === e\.currentTarget/);
});
test('navbar shrinks logo/buttons on mobile', () => {
  const nav = fs.readFileSync(path.join(root,'src/components/Navbar.jsx'),'utf8');
  assert.match(nav, /text-\[16px\] sm:text-\[19px\]/);
  assert.match(nav, /w-9 h-9 sm:w-11 sm:h-11/);
});
