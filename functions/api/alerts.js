// Cloudflare Pages Function: GET /api/alerts?at=46.79,-92.1;44.98,-93.27
// Active National Weather Service alerts for up to 8 spots in the United States.
// It asks for the board because the service wants every app to name itself, which
// a web page cannot do. No key or setup needed.
//
//   BOARD_KEY   optional Secret. Same key used by /api/calendar.
import { json, mayRead } from '../../lib/http.js';
import { gather } from '../../lib/nws.js';

const HEADERS = { accept: 'application/geo+json', 'user-agent': '(couch-kit home board, github.com/TaylorONeal/couch-kit)' };

// "lat,lon;lat,lon" to rounded pairs. Two decimals is about a kilometer: enough
// for a warning area, and no more than it needs to know.
export function readSpots(value) {
  const spots = String(value || '').split(';').filter(Boolean);
  if (!spots.length || spots.length > 8) return null;
  const out = spots.map((s) => {
    const m = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(s);
    return m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180 ? `${+(+m[1]).toFixed(2)},${+(+m[2]).toFixed(2)}` : null;
  });
  return out.includes(null) ? null : out;
}

async function ask(spot) {
  try {
    const res = await fetch(`https://api.weather.gov/alerts/active?point=${spot}`, { headers: HEADERS, cf: { cacheTtl: 60 } });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function onRequestGet({ request, env }) {
  if (!(await mayRead(request, env))) return json({ error: 'locked' }, 401);
  const spots = readSpots(new URL(request.url).searchParams.get('at'));
  if (!spots) return json({ error: 'bad-places' }, 400);
  const answers = await Promise.all(spots.map(ask));
  const failed = answers.flatMap((a, i) => (a ? [] : [i]));
  return json({ updated: Date.now(), failed, alerts: gather(answers) }, 200, 60);
}
