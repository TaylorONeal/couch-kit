// Cloudflare Pages Function: GET /api/here
// Roughly where this TV's internet connection comes out: your VPN's city while a
// VPN is on. Cloudflare already knows it for every request, so nothing else is
// asked and nothing is saved. The board only calls this if a "vpn" place is on.
//
//   BOARD_KEY   optional Secret. Same key used by /api/calendar.
import { cleanText } from '../../board/cards.js';
import { json, mayRead } from '../../lib/http.js';

export async function onRequestGet({ request, env }) {
  if (!(await mayRead(request, env))) return json({ error: 'locked' }, 401);
  const cf = request.cf || {}; // empty in the local preview
  const lat = parseFloat(cf.latitude);
  const lon = parseFloat(cf.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return json({ known: false });
  return json({
    known: true,
    name: cleanText(cf.city || cf.region || cf.country, 40),
    lat: +lat.toFixed(2),
    lon: +lon.toFixed(2),
    timezone: cleanText(cf.timezone, 60),
  });
}
