// Shared by the functions in functions/api. No dependencies.

export const json = (body, status = 200, maxAge = 0) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': maxAge && status === 200 ? `private, max-age=${maxAge}` : 'no-store',
      'x-robots-tag': 'noindex',
    },
  });

// Compares digests, so neither the length nor the first wrong letter of a key
// changes how long the answer takes.
export async function sameKey(given, wanted) {
  if (typeof given !== 'string' || typeof wanted !== 'string' || !wanted) return false;
  const digest = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([digest(given), digest(wanted)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// True when the board may read: no BOARD_KEY is set, or the right one was sent.
export async function mayRead(request, env) {
  return !env.BOARD_KEY || sameKey(request.headers.get('x-board-key') || '', env.BOARD_KEY);
}

// Which private sources are set up while BOARD_KEY is not. Those answers are then open to anyone who has the
// board's address. This is allowed on purpose (a board on a home network may not need a key), so it only warns.
export function openSources(env) {
  if (env.BOARD_KEY) return [];
  const set = (v) => String(v || '').trim() !== '';
  return [
    set(env.CALENDAR_ICS_URL) && 'CALENDAR_ICS_URL',
    set(env.BOARD_FEED_URL) && 'BOARD_FEED_URL',
    env.BOARD_KV && 'BOARD_KV',
  ].filter(Boolean);
}

// Logs one warning per source per worker start, so the Cloudflare log says why the board is readable by anyone.
const warned = new Set();
export function warnIfOpen(env, log = console.warn, seen = warned) {
  const open = openSources(env).filter((s) => !seen.has(s));
  if (!open.length) return false;
  open.forEach((s) => seen.add(s));
  log(`couch-kit: ${open.join(', ')} ${open.length > 1 ? 'are' : 'is'} set but BOARD_KEY is not, so anyone with this board's address can read it. Set BOARD_KEY (docs/07-home-board.md#lock-the-board-to-your-tv).`);
  return true;
}
