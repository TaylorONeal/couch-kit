// Cloudflare Pages Function: GET /api/feed
// Optional live feed for To-dos, Agent brief notes, and dynamic updates.
// Reads a private JSON URL from the BOARD_FEED_URL secret in Cloudflare Pages
// so an AI agent or phone shortcut can update to-dos and notes without
// exposing the feed URL to the TV.
//
// Settings (Cloudflare dashboard > Workers & Pages > your project > Settings > Variables and Secrets):
//   BOARD_FEED_URL  optional Secret. HTTPS URL returning JSON with any of:
//                   { "todos": [...], "agent": { "name": "...", "note": "..." }, "countdowns": [...] }
//   BOARD_KEY       optional Secret. Same key used by /api/calendar.

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'private, max-age=120',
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
  const feedUrl = String(env.BOARD_FEED_URL || '').trim();
  if (!feedUrl) return json({ enabled: false }, 200);
  if (!/^https:\/\//i.test(feedUrl)) return json({ enabled: false, error: 'invalid-url' }, 200);

  try {
    const res = await fetch(feedUrl, { cf: { cacheTtl: 120 } });
    if (!res.ok) return json({ enabled: false, error: 'upstream' }, 200);
    const data = await res.json();
    if (!data || typeof data !== 'object') return json({ enabled: false }, 200);
    const out = { enabled: true, updated: Date.now() };
    if (Array.isArray(data.todos)) out.todos = data.todos.slice(0, 10);
    if (data.agent && typeof data.agent === 'object') {
      out.agent = {
        enabled: data.agent.enabled !== false,
        name: String(data.agent.name || '').slice(0, 32),
        note: String(data.agent.note || '').slice(0, 220),
      };
    }
    if (Array.isArray(data.countdowns)) out.countdowns = data.countdowns.slice(0, 6);
    if (Array.isArray(data.radio)) out.radio = data.radio.slice(0, 6);
    if (Array.isArray(data.webcams)) out.webcams = data.webcams.slice(0, 6);
    return json(out, 200);
  } catch {
    return json({ enabled: false, error: 'fetch-failed' }, 200);
  }
}
