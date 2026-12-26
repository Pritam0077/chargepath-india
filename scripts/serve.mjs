import { createServer } from 'node:http';
import { liveResponse } from '../worker/feed.mjs';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const dir = resolve('public');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
  '.md': 'text/plain',
};
createServer(async (req, res) => {
  try {
    const file = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (file === '/api/live') {
      const response = await liveResponse();
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
      return;
    }
    const full = resolve(dir, file === '/' ? 'index.html' : '.' + file);
    if (!full.startsWith(dir + sep)) throw Error();
    const data = await readFile(full);
    res.writeHead(200, { 'Content-Type': types[extname(full)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(5187, '127.0.0.1', () => console.log('Local: http://127.0.0.1:5187/'));
