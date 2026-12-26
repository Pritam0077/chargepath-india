import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { extname } from 'node:path';

const read = (file) => readFileSync(file, 'utf8');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

// Only the assets under public/ are exposed. Keep tests, the Worker source,
// unprocessed datasets and deployment configuration outside this tree.
const files = {};
function collect(dir = '') {
  const entries = readdirSync('public/' + dir, { withFileTypes: true });
  for (const item of entries) {
    const path = dir + item.name;
    if (item.name.startsWith('.') || item.isSymbolicLink()) throw Error('Unexpected asset ' + path);
    if (item.isDirectory()) {
      collect(path + '/');
      continue;
    }
    const type = types[extname(item.name)];
    if (!type || !item.isFile()) throw Error('Unknown asset ' + path);
    files['/' + path] = [type, readFileSync('public/' + path, type === 'font/woff2' ? 'base64' : 'utf8')];
  }
}
collect();

const entry = read('worker/index.mjs');
const marker = '/*STATIC_FILES*/{}';
if (!files['/index.html'] || !entry.includes(marker)) throw Error('Incomplete Worker template');
const feed = read('worker/feed.mjs').replace(/^export /gm, '');
const revision = /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA) ? process.env.GITHUB_SHA : null;
const handler = entry
  .replace(/^import .*$/m, '')
  .replace('/*RELEASE_SHA*/null', JSON.stringify(revision))
  .replace(marker, () => JSON.stringify(files));
mkdirSync('dist/server', { recursive: true });
writeFileSync('dist/server/package.json', '{"type":"module"}\n');
writeFileSync('dist/server/index.js', feed + '\n' + handler);
console.log('Bundled', Object.keys(files).length, 'assets and the live status endpoint.');
