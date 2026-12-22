// Preview the board on your computer: node scripts/serve.mjs, then open
// http://localhost:8788/?demo=1 . /api/calendar and /api/feed run the same
// code as Cloudflare Pages, reading CALENDAR_ICS_URL, BOARD_FEED_URL and
// BOARD_KEY from your shell.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { onRequestGet as getCalendar } from '../functions/api/calendar.js';
import { onRequestGet as getFeed } from '../functions/api/feed.js';

const root = fileURLToPath(new URL('../board/', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const port = Number(process.env.PORT || 8788);

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  if (url.pathname === '/api/calendar' || url.pathname === '/api/feed') {
    const handler = url.pathname === '/api/calendar' ? getCalendar : getFeed;
    const r = await handler({ request: new Request(url, { headers: req.headers }), env: process.env });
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
}).listen(port, () => console.log(`Board at http://localhost:${port}/?demo=1`));
