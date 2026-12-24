// Cloudflare Pages Function: /api/push
// Lets an AI agent, a phone shortcut or a script put things on the board:
// cards, an alert, to-dos, a note, countdowns, radio and webcams.
//
//   POST  saves the fields you send and leaves the others alone.
//         Send null for a field to go back to what config.json says.
//   GET   returns what is saved now, so an agent can read before it edits.
//
// Both need the header  Authorization: Bearer <BOARD_PUSH_KEY>
//
// Settings (Cloudflare dashboard > Workers & Pages > your project > Settings):
//   BOARD_PUSH_KEY  Secret, 24 characters or more. Not the same as BOARD_KEY:
//                   the TV only ever needs to read.
//   BOARD_KV        KV namespace binding. Until both exist, this address is off.

import { cleanFeed } from '../../board/cards.js';
import { json, sameKey } from '../../lib/http.js';
import { readStore, writeStore } from '../../lib/store.js';

const MAX_BYTES = 64 * 1024;
const ALERT_HOURS = 12;

async function refuse(request, env) {
  const key = String(env.BOARD_PUSH_KEY || '').trim();
  if (!env.BOARD_KV || !key) return json({ error: 'not-set-up' }, 503);
  if (key.length < 24) return json({ error: 'push-key-too-short' }, 503);
  if (env.BOARD_KEY && key === String(env.BOARD_KEY).trim()) return json({ error: 'push-key-same-as-board-key' }, 503);
  const given = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') || '')?.[1];
  return (await sameKey(given, key)) ? null : json({ error: 'locked' }, 401);
}

// Reads the body but stops at the limit, whatever the content-length header claims.
async function readBody(request) {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BYTES) { await reader.cancel(); return null; }
    text += decoder.decode(value, { stream: true });
  }
}

export async function onRequestGet({ request, env }) {
  const no = await refuse(request, env);
  if (no) return no;
  return json({ ok: true, saved: await readStore(env.BOARD_KV) });
}

export async function onRequestPost({ request, env }) {
  const no = await refuse(request, env);
  if (no) return no;

  const text = await readBody(request);
  if (text === null) return json({ error: 'too-big', limit: MAX_BYTES }, 413);
  let payload;
  try { payload = JSON.parse(text); } catch { return json({ error: 'not-json' }, 400); }

  const { data, clear, problems } = cleanFeed(payload);
  if (!Object.keys(data).length && !clear.length) return json({ error: 'nothing-to-save', problems }, 400);
  // An alert nobody remembers to take down should not stay up for a week.
  if (data.alert && !data.alert.until) {
    data.alert.until = new Date(Date.now() + ALERT_HOURS * 3600 * 1000).toISOString();
  }
  try {
    await writeStore(env.BOARD_KV, data, clear);
  } catch {
    return json({ error: 'not-saved' }, 502); // KV has a daily and a per-second write limit
  }
  return json({ ok: true, saved: Object.keys(data), cleared: clear, problems });
}
