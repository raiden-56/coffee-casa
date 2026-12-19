/**
 * Builds the static GitHub Pages preview into client/dist-pages.
 *
 *   npm run build:pages            (the API must be running locally: npm run dev)
 *
 * It saves a snapshot of the public site data (content, menu, gallery) from the running API,
 * builds the client in preview mode under the repo's base path, and adds the SPA fallback page.
 * Env: API_URL (default http://localhost:4000), PAGES_BASE (default /coffee-casa/).
 */
import { execSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const api = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');
const base = process.env.PAGES_BASE || '/coffee-casa/';
const out = path.join(root, 'client', 'dist-pages');

const snapshot = {};
for (const name of ['site', 'menu', 'gallery']) {
  const res = await fetch(`${api}/api/${name}`).catch(() => null);
  if (!res?.ok) throw new Error(`Could not read ${api}/api/${name}. Start the API first (npm run dev).`);
  snapshot[name] = await res.json();
}

execSync(`npx vite build --outDir dist-pages --emptyOutDir`, {
  cwd: path.join(root, 'client'),
  stdio: 'inherit',
  env: { ...process.env, VITE_PREVIEW: '1', VITE_BASE: base },
});

mkdirSync(path.join(out, 'data'), { recursive: true });
for (const [name, data] of Object.entries(snapshot)) writeFileSync(path.join(out, 'data', `${name}.json`), JSON.stringify(data));
// GitHub Pages serves 404.html for unknown paths: reuse the app so deep links like /menu work
copyFileSync(path.join(out, 'index.html'), path.join(out, '404.html'));
writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`\nPreview built in client/dist-pages (base ${base}). Publish it to the gh-pages branch.`);
