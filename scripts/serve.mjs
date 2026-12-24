// Preview the board on your computer: node scripts/serve.mjs, then open
// http://localhost:8788/?demo=1 . Everything under /api runs the same code as
// Cloudflare Pages, reading CALENDAR_ICS_URL, BOARD_FEED_URL, BOARD_KEY and
// BOARD_PUSH_KEY from your shell. What you push is kept in memory only.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as alerts from '../functions/api/alerts.js';
import * as calendar from '../functions/api/calendar.js';
import * as feed from '../functions/api/feed.js';
import * as here from '../functions/api/here.js';
import * as push from '../functions/api/push.js';

const root = fileURLToPath(new URL('../board/', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const port = Number(process.env.PORT || 8788);
const api = { '/api/alerts': alerts, '/api/calendar': calendar, '/api/feed': feed, '/api/here': here, '/api/push': push };

// Stands in for the Cloudflare KV namespace.
const kept = new Map();
const BOARD_KV = {
  get: async (key) => kept.get(key) ?? null,
  put: async (key, value) => { kept.set(key, value); },
  delete: async (key) => { kept.delete(key); },
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  if (Object.hasOwn(api, url.pathname)) {
    const handler = { GET: api[url.pathname].onRequestGet, POST: api[url.pathname].onRequestPost }[req.method];
    if (!handler) { res.writeHead(405); res.end(); return; }
    const init = { method: req.method, headers: req.headers };
    if (req.method === 'POST') Object.assign(init, { body: Readable.toWeb(req), duplex: 'half' });
    const r = await handler({ request: new Request(url, init), env: { ...process.env, BOARD_KV } });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(await r.text());
    return;
  }
  const path = normalize(join(root, url.pathname === '/' ? 'index.html' : url.pathname));
  if (!path.startsWith(root)) { res.writeHead(403); res.end(); return; }
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Board at http://localhost:${port}/?demo=1`));
