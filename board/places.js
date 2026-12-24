// Rules for the places on the board: their order, what each one is used for,
// and which weather alerts are worth showing. No DOM or network here.
import { isLive, zoneOffset } from './logic.js';

export const PLACE_KINDS = ['home', 'device', 'vpn', 'place'];
export const MAX_PLACES = 8;
const SAME_AREA_KM = 300; // network lookups can be this far off without any VPN

const text = (v) => (typeof v === 'string' ? v.trim() : '');

// A position as numbers, or null. Number('') and Number(null) are 0, a real spot at sea.
function position(p) {
  if (p?.lat === '' || p?.lon === '' || p?.lat == null || p?.lon == null) return null;
  const lat = Number(p.lat);
  const lon = Number(p.lon);
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

export function isZone(timeZone) {
  if (!timeZone || typeof timeZone !== 'string') return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone }); return true; } catch { return false; }
}

export function kmBetween(a, b) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2
    + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Every place on the board, in your order: [{ id, kind, name, lat, lon, timezone, note, weather, alerts }].
//   config.locations  the ordered list. "home" takes its details from config.home.
//   config.places     the older list, still read when there is no `locations`.
//   network           what /api/here answered. The "vpn" place exists only while the
//                     network is far from home and from this TV.
// Weather and alerts are on unless switched off, except for the VPN, where they start off.
export function placesOf(config, network = null) {
  const zone = config.home?.timezone;
  const listed = Array.isArray(config.locations) ? config.locations.filter((p) => p && typeof p === 'object') : null;
  const list = listed || [{ kind: 'home' }, ...(Array.isArray(config.places) ? config.places : [])];
  // Home cannot go missing: it is what the clock and the calendar run on.
  if (!list.some((p) => p?.kind === 'home')) list.unshift({ kind: 'home' });
  const near = [config.home, list.find((p) => p?.kind === 'device')].filter((p) => position(p));
  const out = [];
  const seen = new Set();
  for (const p of list) {
    if (!p) continue;
    const kind = PLACE_KINDS.includes(p.kind) ? p.kind : 'place';
    if (kind !== 'place' && seen.has(kind)) continue; // one home, one TV, one VPN
    const from = kind === 'home' ? config.home : kind === 'vpn' ? network : p;
    const at = position(from);
    if (!at) continue;
    if (kind === 'vpn' && near.some((n) => kmBetween(position(n), at) < SAME_AREA_KM)) continue;
    seen.add(kind);
    out.push({
      id: kind === 'place' ? `place ${at.lat},${at.lon}` : kind,
      kind,
      name: text(kind === 'vpn' ? from.name : p.name || from.name) || { home: 'Home', device: 'This TV', vpn: 'VPN' }[kind] || 'Place',
      ...at,
      timezone: isZone(from.timezone) ? from.timezone : zone,
      note: text(p.note) || (kind === 'vpn' ? 'Where your VPN comes out' : ''),
      weather: kind === 'vpn' ? p.weather === true : p.weather !== false,
      alerts: kind === 'vpn' ? p.alerts === true : p.alerts !== false,
    });
  }
  return out.slice(0, MAX_PLACES);
}

// The first place with weather on gets the big card and the next four the row.
// With every switch off, home keeps the big card, so the board never loses its weather.
export function weatherPlaces(places) {
  const on = places.filter((p) => p.weather);
  const main = on[0] || places.find((p) => p.kind === 'home') || places[0] || null;
  return { main, row: on.slice(1, 5) };
}

export const wantsNetwork = (config) =>
  (Array.isArray(config.locations) ? config.locations : []).some((p) => p?.kind === 'vpn' && (p.weather === true || p.alerts === true));

// The National Weather Service covers the United States and its territories.
// A time zone says which side of a border a place is on. Coordinates alone do not.
const US_ZONES = new Set([
  'America/New_York', 'America/Detroit', 'America/Chicago', 'America/Menominee', 'America/Denver', 'America/Boise',
  'America/Phoenix', 'America/Los_Angeles', 'America/Anchorage', 'America/Juneau', 'America/Sitka', 'America/Metlakatla',
  'America/Yakutat', 'America/Nome', 'America/Adak', 'America/Puerto_Rico', 'America/St_Thomas',
  'Pacific/Honolulu', 'Pacific/Guam', 'Pacific/Saipan', 'Pacific/Pago_Pago',
]);
export const hasOfficialAlerts = (place) =>
  US_ZONES.has(place.timezone) || /^(US|America\/(Indiana|Kentucky|North_Dakota))\//.test(place.timezone || '');

const ROUGH = [
  { codes: [95, 96, 99], event: 'Thunderstorms', expect: 'Lightning and sudden heavy rain are likely.' },
  { codes: [56, 57, 66, 67], event: 'Freezing rain', expect: 'Roads and steps can ice over.' },
  { codes: [75, 86], event: 'Heavy snow', expect: 'Snow can build up quickly.' },
  { codes: [65, 82], event: 'Heavy rain', expect: 'Streets can flood where water has nowhere to go.' },
];

// For a place with no official alerts here: rough weather in its next 12 hours, or null.
// hours: [{ time: Date, rain (0-100), code }]
export function forecastAlert(place, hours) {
  for (const kind of ROUGH) {
    const hits = (hours || []).filter((h) => kind.codes.includes(h.code) && h.rain >= 50);
    if (!hits.length) continue;
    const start = hits[0].time;
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: place.timezone || 'UTC' }).format(start);
    return {
      id: `forecast ${kind.event} ${place.id} ${day}`,
      event: kind.event,
      expect: kind.expect,
      action: '',
      urgent: false,
      starts: start.toISOString(),
      ends: new Date(hits[hits.length - 1].time.getTime() + 3600000).toISOString(),
      places: [place.name],
      source: 'forecast',
    };
  }
  return null;
}

// What /api/alerts answered, with place names in your order. `asked` is the list that was sent.
export function officialAlerts(answer, asked) {
  return (Array.isArray(answer?.alerts) ? answer.alerts : []).map((a) => {
    const at = (Array.isArray(a.at) ? a.at : []).filter((i) => asked[i]).sort((x, y) => x - y);
    return { ...a, rank: at[0] ?? 99, places: [...new Set(at.map((i) => asked[i].name))], source: 'nws' };
  }).filter((a) => a.id && a.event && a.places.length);
}

// Everything worth showing now: urgent first, then what you or your agent sent, then your order of places.
export function alertsNow({ sent, weather = [] }, now, homeZone) {
  const own = isLive(sent, now, homeZone) && sent.text ? [{
    id: `${sent.text} ${sent.until || ''}`, event: sent.text, detail: sent.detail || '', urgent: sent.urgent === true, places: [], source: 'sent', rank: -1,
  }] : [];
  const live = weather.filter((a) => {
    const end = Date.parse(a.ends || a.expires || '');
    return Number.isNaN(end) || end > now.getTime();
  });
  return [...own, ...live].sort((a, b) => Number(b.urgent) - Number(a.urgent) || a.rank - b.rank);
}

// "until 9 PM", "from 11 PM to 4 AM", "until Sat 6 AM". Home time, like the clock on the board.
export function alertWhen(alert, now, timeZone, clock = '12h') {
  const start = Date.parse(alert.starts || '');
  const end = Date.parse(alert.ends || '');
  const day = (ms) => new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', day: 'numeric' }).format(ms);
  const say = (ms, than) => {
    const minutes = new Date(ms).getUTCMinutes() + (zoneOffset(new Date(ms), timeZone) % 60);
    const time = new Intl.DateTimeFormat('en-US', {
      timeZone, hour: 'numeric', hourCycle: clock === '24h' ? 'h23' : 'h12', ...(minutes % 60 || clock === '24h' ? { minute: '2-digit' } : {}),
    }).format(ms);
    const far = ms - than > 12 * 3600000 && day(ms) !== day(than);
    return far ? `${new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short' }).format(ms)} ${time}` : time;
  };
  const later = !Number.isNaN(start) && start > now.getTime();
  if (Number.isNaN(end)) return later ? `from ${say(start, now.getTime())}` : '';
  return later ? `from ${say(start, now.getTime())} to ${say(end, start)}` : `until ${say(end, now.getTime())}`;
}
