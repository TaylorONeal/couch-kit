// Cloudflare Pages Function: GET /api/calendar
// Reads your calendar's secret iCal address from the CALENDAR_ICS_URL secret,
// and returns only the next few events as JSON. The address itself never
// reaches the browser, so nobody can copy it from the TV.
//
// Settings (Cloudflare dashboard > Workers & Pages > your project > Settings > Variables and Secrets):
//   CALENDAR_ICS_URL  required. One or more iCal addresses, separated by spaces.
//   BOARD_KEY         strongly recommended. If set, the board must send the same key (see docs/07-home-board.md).
//                     Without it, anyone with the board's address can read your events (a warning is logged).
//   CALENDAR_PRIVACY  optional. "busy" shows "Busy" instead of event titles.
//   CALENDAR_DAYS     optional. How many days ahead to look. Default 7.
//   CALENDAR_LABELS   optional. A short name for each address, in the same order,
//                     separated by commas: "Family, School". Shown beside events.

import { cleanText } from '../../board/cards.js';
import { json, mayRead, warnIfOpen } from '../../lib/http.js';
import { upcoming } from '../../lib/ics.js';

export async function onRequestGet({ request, env }) {
  if (!(await mayRead(request, env))) return json({ error: 'locked' }, 401);
  warnIfOpen(env);
  const urls = String(env.CALENDAR_ICS_URL || '').split(/\s+/).filter(Boolean);
  if (!urls.length) return json({ error: 'not-set-up', events: [] }, 200);

  const days = Math.min(31, Math.max(1, parseInt(env.CALENDAR_DAYS || '7', 10) || 7));
  const from = Date.now() - 3 * 3600 * 1000; // keep events that started in the last 3 hours
  const to = Date.now() + days * 86400 * 1000;
  const busyOnly = String(env.CALENDAR_PRIVACY || '').toLowerCase() === 'busy';

  const labels = String(env.CALENDAR_LABELS || '').split(',').map((l) => cleanText(l, 18));

  const events = [];
  let failed = 0;
  for (const [i, url] of urls.entries()) {
    try {
      const res = await fetch(url.replace(/^webcal:/i, 'https:'), { cf: { cacheTtl: 300 } });
      if (!res.ok) { failed++; continue; }
      const found = upcoming(await res.text(), { from, to, limit: 40, busyOnly });
      events.push(...(labels[i] ? found.map((e) => ({ ...e, label: labels[i] })) : found));
    } catch {
      failed++;
    }
  }
  events.sort((a, b) => a.start - b.start);
  return json({ updated: Date.now(), failed, events: events.slice(0, 20) }, 200, 300);
}
