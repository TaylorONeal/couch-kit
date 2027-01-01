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
  'christmas',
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

// The stations to offer under a theme. One with a `theme` shows only while that
// theme is on, and goes first then. One without shows all year.
export function stationsFor(stations, theme) {
  const list = (Array.isArray(stations) ? stations : []).filter((s) => s && typeof s === 'object');
  return [...list.filter((s) => s.theme && s.theme === theme), ...list.filter((s) => !s.theme)];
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
  // Kept beside config.cards: when every sent card has run out, yours come back.
  if (Array.isArray(feed.cards)) out.sentCards = feed.cards;
  if (feed.alert && typeof feed.alert === 'object') out.alert = feed.alert;
  return out;
}

// Whether a card or an alert should still be up. `until` is a day at home, which
// lasts through that day, or an exact moment. No `until` means it stays.
export function isLive(item, now, timeZone) {
  if (!item) return false;
  const until = item.until;
  if (!until) return true;
  if (/^\d{4}-\d{2}-\d{2}$/.test(until)) return daysUntil(until, now, timeZone) >= 0;
  const ms = Date.parse(until);
  return !Number.isNaN(ms) && ms > now.getTime();
}

// The cards to show now: sent ones first choice, your own from config.json otherwise.
export function cardsNow(config, now, timeZone) {
  const live = (list) => (Array.isArray(list) ? list : []).filter((c) => isLive(c, now, timeZone));
  const sent = live(config.sentCards);
  return sent.length ? sent : live(config.cards);
}

// One line for the event that matters now: happening, or starting within 90 minutes.
// All-day events never count, since they say nothing about this minute.
export function eventNow(events, now) {
  const t = now.getTime();
  const timed = (Array.isArray(events) ? events : []).filter((e) => !e.allDay);
  const soon = timed.filter((e) => e.start > t && e.start - t <= 90 * 60000).sort((a, b) => a.start - b.start)[0];
  if (soon) {
    const min = Math.max(1, Math.round((soon.start - t) / 60000));
    const size = min < 60 ? `${min} min` : [`${Math.floor(min / 60)} hr`, min % 60 ? `${min % 60} min` : ''].filter(Boolean).join(' ');
    return { event: soon, when: 'soon', text: `In ${size}` };
  }
  const on = timed.filter((e) => e.start <= t && e.end > t).sort((a, b) => b.start - a.start)[0];
  return on ? { event: on, when: 'now', text: 'Now' } : null;
}

// The one thing worth saying in large type: what is on now, what is next today, or
// from 5 PM the first thing tomorrow. Null on a quiet day, so the board stays quiet too.
export function headline(events, now, timeZone, clock = '12h') {
  const t = now.getTime();
  const tail = (e, when) => [when, e.label].filter(Boolean).join(', ');
  const at = (ms) => timeIn(new Date(ms), timeZone, clock);
  const near = eventNow(events, now);
  if (near) {
    const { event } = near;
    if (near.when === 'soon') return { event, label: near.text, title: event.title, detail: tail(event, at(event.start)) };
    const lastDay = dayLabel(event.end, now, timeZone);
    return { event, label: near.text, title: event.title, detail: tail(event, `Until ${lastDay === 'Today' ? '' : `${lastDay} `}${at(event.end)}`) };
  }
  const coming = (Array.isArray(events) ? events : []).filter((e) => e.start > t).sort((a, b) => a.start - b.start);
  const today = coming.find((e) => !e.allDay && dayLabel(e.start, now, timeZone) === 'Today');
  if (today) return { event: today, label: 'Later today', title: today.title, detail: tail(today, at(today.start)) };
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(now));
  const next = hour >= 17 && coming.find((e) => dayLabel(e.start, now, timeZone) === 'Tomorrow');
  return next ? { event: next, label: 'Tomorrow', title: next.title, detail: tail(next, next.allDay ? 'All day' : at(next.start)) } : null;
}

// What takes turns in the card spot: open to-dos, the agent note and the next
// countdown, then the cards. `home: true` marks the ones that open the At home page.
export function turningCards(config, cards, now, timeZone) {
  const out = [];
  const open = sortTodos(config.todos, 100).filter((t) => !t.done);
  if (open.length) {
    out.push({ home: true, type: 'list', title: 'To-dos', from: open.length > 3 ? `${open.length} to do` : '', items: open.slice(0, 3).map((t) => t.text) });
  }
  const note = agentNote(config);
  if (note) out.push({ home: true, type: 'note', title: note.name, text: note.text });
  const [date] = countdownsNow(config.countdowns, now, timeZone);
  if (date) {
    out.push({ home: true, type: 'number', title: 'Counting down', value: date.days > 1 ? String(date.days) : countdownText(date.days), text: date.days > 1 ? `days to ${date.label}` : date.label });
  }
  return [...out, ...cards];
}

// The agent's note as { name, text }, or null when there is none.
export function agentNote(config) {
  const agent = config.agent;
  const text = agent && agent.enabled !== false ? String(agent.note || '').trim() : '';
  return text ? { name: String(agent.name || '').trim() || 'Note', text } : null;
}

// Countdowns still ahead, soonest first, each with its whole days left.
export function countdownsNow(countdowns, now, timeZone) {
  return (Array.isArray(countdowns) ? countdowns : [])
    .filter((c) => c && c.label && /^\d{4}-\d{2}-\d{2}/.test(c.date))
    .map((c) => ({ label: String(c.label), days: daysUntil(c.date, now, timeZone) }))
    .filter((c) => c.days >= 0)
    .sort((a, b) => a.days - b.days);
}

// Events grouped by day for the calendar page: [{ label, date, events }].
export function eventDays(events, now, timeZone) {
  const days = [];
  for (const e of Array.isArray(events) ? events : []) {
    const at = Math.max(e.start, now.getTime() - 86400000);
    const date = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(at));
    let day = days.find((d) => d.date === date);
    if (!day) days.push(day = { label: dayLabel(at, now, timeZone), date, events: [] });
    day.events.push(e);
  }
  return days;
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

// Minutes a time zone is ahead of UTC at this moment, daylight saving included.
export function zoneOffset(date, timeZone) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
    }).formatToParts(date).map((x) => [x.type, Number(x.value)]),
  );
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - date.getTime()) / 60000);
}

const timeIn = (date, timeZone, clock) =>
  new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hourCycle: clock === '24h' ? 'h23' : 'h12' }).format(date);

// A city's own time and date, and how far it is from home.
// `day` is set only when that city is on a different day than home.
export function placeClock(date, timeZone, homeZone, clock = '12h') {
  const dayIn = (tz) => new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(date);
  const gap = zoneOffset(date, timeZone) - zoneOffset(date, homeZone);
  const h = Math.floor(Math.abs(gap) / 60);
  const m = Math.abs(gap) % 60;
  const size = [h ? `${h} hr` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
  return {
    time: timeIn(date, timeZone, clock),
    date: new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long', month: 'long', day: 'numeric' }).format(date),
    day: dayIn(timeZone) === dayIn(homeZone) ? '' : dayIn(timeZone),
    fromHome: gap === 0 ? 'Same time as' : `${size} ${gap > 0 ? 'ahead of' : 'behind'}`,
  };
}

// A short note when the TV's own clock disagrees with home, which happens after
// travel or when a VPN location sets the TV's time zone. Null when they agree.
export function zoneNote(date, homeZone, deviceZone, homeName, clock = '12h') {
  if (!homeZone || !deviceZone || zoneOffset(date, homeZone) === zoneOffset(date, deviceZone)) return null;
  return `${homeName || 'Home'} time. This TV is set to ${timeIn(date, deviceZone, clock)} (VPN or travel?)`;
}

// The webcams whose place is this city's name, https links only.
export function camsFor(webcams, placeName) {
  const want = String(placeName || '').trim().toLowerCase();
  if (!want || !Array.isArray(webcams)) return [];
  return webcams
    .filter((c) => c && String(c.place || '').trim().toLowerCase() === want)
    .map((c) => ({ name: String(c.name || '').trim(), url: safeUrl(c.url) }))
    .filter((c) => c.name && c.url);
}

// The still picture YouTube publishes for a live video link, or null for any other link.
export function camStill(url) {
  const safe = safeUrl(url);
  if (!safe) return null;
  const u = new URL(safe);
  const host = u.hostname.replace(/^(www|m)\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.slice(1);
  else if (host === 'youtube.com') id = u.pathname === '/watch' ? u.searchParams.get('v') : u.pathname.match(/^\/live\/([^/]+)/)?.[1];
  return /^[\w-]{11}$/.test(id || '') ? `https://i.ytimg.com/vi/${id}/hqdefault_live.jpg` : null;
}

const VIDEO_ID = /^[\w-]{11}$/;
const LIST_ID = /^[\w-]{12,60}$/;
const WATCH_LATER_OR_LIKED = /^(WL|LL|LM)$/;

// A YouTube link someone pasted: { video, list }, or null when it is not one.
function youtubeIds(value) {
  const safe = safeUrl(value);
  if (!safe) return null;
  const u = new URL(safe);
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  if (host !== 'youtube.com' && host !== 'youtu.be') return null;
  const video = host === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v');
  return { video: VIDEO_ID.test(video || '') ? video : null, list: u.searchParams.get('list') || '' };
}

const listUrl = (list, video) =>
  `https://www.youtube.com/${video ? `watch?v=${video}&` : 'playlist?'}list=${list}`;

// Reads a playlist link, and a link to its first video if there is one.
// Returns { url } rebuilt from the two ids alone, which drops the share-tracking
// part, or { problem } with words for the person who pasted it.
export function playlistLink(link, firstVideo = '') {
  const ids = youtubeIds(link);
  if (!ids) return { problem: 'that is not a YouTube playlist link' };
  if (WATCH_LATER_OR_LIKED.test(ids.list)) return { problem: 'Watch later and Liked videos cannot be linked, so make a new playlist' };
  if (!LIST_ID.test(ids.list)) return { problem: 'that link opens one video, so copy the link of the playlist itself' };
  const first = firstVideo ? youtubeIds(firstVideo)?.video : ids.video;
  if (firstVideo && !first) return { problem: 'the second link should be the first video in the playlist' };
  return { url: listUrl(ids.list, first) };
}

// The channels to show: named playlists, each with a safe url or null.
export function channels(playlists, limit = 8) {
  return (Array.isArray(playlists) ? playlists : [])
    .map((p) => ({ name: String(p?.name || '').trim(), kind: String(p?.kind || ''), url: playlistLink(p?.url).url || null }))
    .filter((p) => p.name)
    .slice(0, limit);
}

// What a playlist button opens. A plain web link stays inside a TV browser, so on
// a TV it names the YouTube app, with the web page for browsers that can fall back.
export function playlistHref(url, onTv) {
  if (!onTv) return url;
  return `intent://${url.slice('https://'.length)}#Intent;scheme=https;action=android.intent.action.VIEW;`
    + `package=com.google.android.youtube.tv;S.browser_fallback_url=${encodeURIComponent(url)};end`;
}
