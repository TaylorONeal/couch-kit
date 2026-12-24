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
