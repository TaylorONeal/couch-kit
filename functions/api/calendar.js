// Cloudflare Pages Function: GET /api/calendar
// Reads your calendar's secret iCal address from the CALENDAR_ICS_URL secret,
// and returns only the next few events as JSON. The address itself never
// reaches the browser, so nobody can copy it from the TV.
//
// Settings (Cloudflare dashboard > Workers & Pages > your project > Settings > Variables and Secrets):
//   CALENDAR_ICS_URL  required. One or more iCal addresses, separated by spaces.
//   BOARD_KEY         optional. If set, the board must send the same key (see docs/07-home-board.md).
//   CALENDAR_PRIVACY  optional. "busy" shows "Busy" instead of event titles.
//   CALENDAR_DAYS     optional. How many days ahead to look. Default 7.

import { upcoming } from '../../lib/ics.js';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'private, max-age=300',
      'x-robots-tag': 'noindex',
    },
  });

function sameKey(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function onRequestGet({ request, env }) {
  if (env.BOARD_KEY) {
    const key = request.headers.get('x-board-key') || '';
    if (!sameKey(key, env.BOARD_KEY)) return json({ error: 'locked' }, 401);
  }
  const urls = String(env.CALENDAR_ICS_URL || '').split(/\s+/).filter(Boolean);
  if (!urls.length) return json({ error: 'not-set-up', events: [] }, 200);

  const days = Math.min(31, Math.max(1, parseInt(env.CALENDAR_DAYS || '7', 10) || 7));
  const from = Date.now() - 3 * 3600 * 1000; // keep events that started in the last 3 hours
  const to = Date.now() + days * 86400 * 1000;
  const busyOnly = String(env.CALENDAR_PRIVACY || '').toLowerCase() === 'busy';

  const events = [];
  let failed = 0;
  for (const url of urls) {
    try {
      const res = await fetch(url.replace(/^webcal:/i, 'https:'), { cf: { cacheTtl: 300 } });
      if (!res.ok) { failed++; continue; }
      events.push(...upcoming(await res.text(), { from, to, limit: 40, busyOnly }));
    } catch {
      failed++;
    }
  }
  events.sort((a, b) => a.start - b.start);
  return json({ updated: Date.now(), failed, events: events.slice(0, 20) });
}
