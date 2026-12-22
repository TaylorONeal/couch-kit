// Pure rules for the Home board. No DOM here, so tests can run them in Node.

export const THEMES = [
  'quiet',
  'snow',
  'ember',
  'terminal',
  'tape',
  'beach',
  'aurora',
  'arcade',
  'vinyl',
];

// "MM-DD" for a date in a time zone.
export function monthDay(date, timeZone) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, month: '2-digit', day: '2-digit' })
      .formatToParts(date).map((x) => [x.type, x.value]),
  );
  return `${p.month}-${p.day}`;
}

// Which theme shows today. An explicit theme wins; "auto" walks the seasons.
// A season may wrap the new year ("12-20" to "01-05").
export function pickTheme(config, date = new Date()) {
  const fallback = THEMES.includes(config.fallbackTheme) ? config.fallbackTheme : 'quiet';
  const wanted = config.theme || 'auto';
  if (wanted !== 'auto') return THEMES.includes(wanted) ? wanted : fallback;
  const md = monthDay(date, config.home?.timezone || 'UTC');
  for (const s of config.seasons || []) {
    if (!THEMES.includes(s.theme) || !s.from || !s.to) continue;
    const inside = s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to;
    if (inside) return s.theme;
  }
  return fallback;
}

// Allow only safe https URLs for external radio streams and live webcam links.
export function safeUrl(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

// Order to-dos with open tasks first, dropping blanks and capping to the card budget.
export function sortTodos(todos, limit = 5) {
  if (!Array.isArray(todos)) return [];
  const clean = todos
    .map((item) => {
      if (typeof item === 'string') return { text: item.trim(), done: false, tag: '' };
      if (!item || typeof item !== 'object') return null;
      return {
        text: String(item.text || '').trim(),
        done: Boolean(item.done),
        tag: String(item.tag || '').trim().slice(0, 18),
      };
    })
    .filter((item) => item && item.text);
  clean.sort((a, b) => Number(a.done) - Number(b.done));
  return clean.slice(0, Math.max(0, limit));
}

// Merge an optional live feed payload (from /api/feed) on top of static config.json.
export function mergeFeed(config, feed) {
  if (!feed || typeof feed !== 'object') return config;
  const out = { ...config };
  if (Array.isArray(feed.todos)) out.todos = feed.todos;
  if (feed.agent && typeof feed.agent === 'object') {
    out.agent = { ...(config.agent || {}), ...feed.agent };
  }
  if (Array.isArray(feed.countdowns) && feed.countdowns.length) {
    out.countdowns = feed.countdowns;
  }
  if (Array.isArray(feed.radio) && feed.radio.length) {
    out.radio = feed.radio;
  }
  if (Array.isArray(feed.webcams) && feed.webcams.length) {
    out.webcams = feed.webcams;
  }
  return out;
}

// WMO weather codes (Open-Meteo) to a small set of pictures and words.
export function wxKind(code, isDay = true) {
  const c = Number(code);
  if (c === 0) return { kind: isDay ? 'sun' : 'moon', label: 'Clear' };
  if (c === 1 || c === 2) return { kind: isDay ? 'partly' : 'moon', label: c === 1 ? 'Mostly clear' : 'Partly cloudy' };
  if (c === 3) return { kind: 'cloud', label: 'Cloudy' };
  if (c === 45 || c === 48) return { kind: 'fog', label: 'Fog' };
  if (c >= 51 && c <= 57) return { kind: 'rain', label: 'Drizzle' };
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return { kind: 'rain', label: c >= 80 ? 'Showers' : 'Rain' };
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { kind: 'snow', label: 'Snow' };
  if (c >= 95) return { kind: 'storm', label: 'Thunderstorms' };
  return { kind: 'cloud', label: 'Clouds' };
}

export function hourLabel(date, timeZone, clock = '12h') {
  const opts = { timeZone, hour: 'numeric', hour12: clock !== '24h' };
  return new Intl.DateTimeFormat('en-US', opts).format(date).replace(':00', '');
}

// One or two plain sentences about the next 12 hours, the way a person would say it.
// hours: [{ time: Date, temp, rain (0-100), code }]
export function weatherStory(hours, { timeZone = 'UTC', clock = '12h', unit = 'F' } = {}) {
  if (!hours || !hours.length) return 'No forecast right now.';
  const next = hours.slice(0, 12);
  const wet = next.find((h) => h.rain >= 50);
  const temps = next.map((h) => h.temp);
  const hi = Math.round(Math.max(...temps));
  const lo = Math.round(Math.min(...temps));
  const snowy = next.some((h) => wxKind(h.code).kind === 'snow' && h.rain >= 40);
  const stormy = next.some((h) => wxKind(h.code).kind === 'storm');
  const parts = [];
  if (stormy) parts.push('Storms are possible later. Good night for a movie.');
  else if (wet) {
    const when = hourLabel(wet.time, timeZone, clock);
    const what = snowy ? 'Snow' : 'Rain';
    parts.push(wet === next[0] ? `${what} now, so grab a jacket.` : `${what} likely around ${when}.`);
  } else parts.push('Dry for the next 12 hours.');
  const cold = unit === 'F' ? 32 : 0;
  const hot = unit === 'F' ? 90 : 32;
  if (lo <= cold) parts.push(`Down to ${lo}\u00b0, so bundle up.`);
  else if (hi >= hot) parts.push(`Up to ${hi}\u00b0. Stay cool.`);
  else parts.push(`Between ${lo}\u00b0 and ${hi}\u00b0.`);
  return parts.join(' ');
}

// Whole days from today (in the home time zone) to an ISO date.
export function daysUntil(isoDate, now = new Date(), timeZone = 'UTC') {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const a = Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10));
  const b = Date.UTC(+isoDate.slice(0, 4), +isoDate.slice(5, 7) - 1, +isoDate.slice(8, 10));
  return Math.round((b - a) / 86400000);
}

export function countdownText(days) {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 0) return null;
  return `${days} days`;
}

export function greeting(hour) {
  if (hour < 5) return 'Up late';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 22) return 'Good evening';
  return 'Good night';
}

// Short day label for an event: "Today", "Tomorrow" or "Thu".
export function dayLabel(ms, now, timeZone) {
  const d = daysUntil(new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms)), now, timeZone);
  if (d <= 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  return new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short' }).format(new Date(ms));
}
