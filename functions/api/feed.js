// Cloudflare Pages Function: GET /api/feed
// Everything on the board that can change without a commit: to-dos, the agent
// note, cards, an alert, countdowns, radio and webcams. It reads two optional
// places and hides both from the TV:
//
//   BOARD_FEED_URL  Secret. An https address returning JSON shaped like
//                   board/feed.example.json.
//   BOARD_KV        KV namespace binding that /api/push saves into.
//                   A pushed field wins over the same field in the feed.
//   BOARD_KEY       Secret, strongly recommended. Same key used by /api/calendar.
//                   Without it this answer is open to anyone with the board's address.
//
// Set them in Cloudflare: Workers & Pages > your project > Settings.

import { cleanFeed } from '../../board/cards.js';
import { json, mayRead, warnIfOpen } from '../../lib/http.js';
import { readStore } from '../../lib/store.js';

async function readFeed(url) {
  if (!/^https:\/\//i.test(url)) return { error: 'invalid-url' };
  try {
    const res = await fetch(url, { cf: { cacheTtl: 60 } });
    if (!res.ok) return { error: 'upstream' };
    return { data: cleanFeed(await res.json()).data };
  } catch {
    return { error: 'fetch-failed' };
  }
}

export async function onRequestGet({ request, env }) {
  if (!(await mayRead(request, env))) return json({ error: 'locked' }, 401);
  warnIfOpen(env);
  const url = String(env.BOARD_FEED_URL || '').trim();
  const [feed, pushed] = await Promise.all([
    url ? readFeed(url) : {},
    env.BOARD_KV ? readStore(env.BOARD_KV) : {},
  ]);
  const data = { ...feed.data, ...pushed };
  const out = { enabled: Boolean(feed.data) || Object.keys(pushed).length > 0 };
  if (env.BOARD_KV) out.live = true; // tells the board to look more often
  if (feed.error) out.error = feed.error;
  return json(out.enabled ? { ...out, updated: Date.now(), ...data } : out, 200, 30);
}
