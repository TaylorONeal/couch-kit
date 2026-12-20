// A small iCalendar (.ics) reader for the Home board.
// It turns a calendar feed into a short list of upcoming events.
// Handles: all-day and timed events, TZID times, UTC times, simple RRULEs
// (DAILY, WEEKLY with BYDAY, MONTHLY by day of month, YEARLY), INTERVAL,
// COUNT, UNTIL, EXDATE, cancelled events and moved single instances (RECURRENCE-ID).
// It is not a full RFC 5545 engine, and says so in docs/07-home-board.md.

const DAY_MS = 86400000;
const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

export function unfold(text) {
  return String(text).replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
}

function unescapeText(v) {
  return v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();
}

function parseLine(line) {
  const colon = findValueColon(line);
  if (colon < 0) return null;
  const head = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const parts = head.split(';');
  const name = parts.shift().toUpperCase();
  const params = {};
  for (const p of parts) {
    const eq = p.indexOf('=');
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, '');
  }
  return { name, params, value };
}

// The first colon that is not inside a quoted parameter value.
function findValueColon(line) {
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') quoted = !quoted;
    else if (c === ':' && !quoted) return i;
  }
  return -1;
}

// Offset of a time zone at a given instant, in minutes east of UTC.
function tzOffsetMinutes(tz, utcMs) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(f.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUtc - utcMs) / 60000);
}

// Wall-clock time in a zone to a UTC instant.
export function zonedToUtc(y, mo, d, h, mi, s, tz) {
  const guess = Date.UTC(y, mo, d, h, mi, s);
  if (!tz) return guess;
  let off;
  try { off = tzOffsetMinutes(tz, guess); } catch { return guess; }
  let ms = guess - off * 60000;
  const off2 = tzOffsetMinutes(tz, ms);
  if (off2 !== off) ms = guess - off2 * 60000;
  return ms;
}

// Parse a DATE or DATE-TIME value. Returns { ms, allDay, wall } where wall keeps
// the wall-clock parts so recurrences keep their local time across DST changes.
export function parseDate(value, params = {}, defaultTz) {
  const v = value.trim();
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const [, Y, M, D, h, mi, s, z] = m;
  if (params.VALUE === 'DATE' || h === undefined) {
    return { allDay: true, ms: Date.UTC(+Y, +M - 1, +D), wall: { y: +Y, mo: +M - 1, d: +D, h: 0, mi: 0, s: 0 }, tz: null };
  }
  const wall = { y: +Y, mo: +M - 1, d: +D, h: +h, mi: +mi, s: +(s || 0) };
  if (z) return { allDay: false, ms: Date.UTC(wall.y, wall.mo, wall.d, wall.h, wall.mi, wall.s), wall, tz: 'UTC' };
  const tz = params.TZID || defaultTz || null;
  return { allDay: false, ms: zonedToUtc(wall.y, wall.mo, wall.d, wall.h, wall.mi, wall.s, tz), wall, tz };
}

function parseDuration(v) {
  const m = String(v).match(/^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!m) return 0;
  const [, sign, w, d, h, mi, s] = m;
  const ms = ((+w || 0) * 7 * 86400 + (+d || 0) * 86400 + (+h || 0) * 3600 + (+mi || 0) * 60 + (+s || 0)) * 1000;
  return sign === '-' ? -ms : ms;
}

function parseRrule(v) {
  const out = {};
  for (const part of v.split(';')) {
    const [k, val] = part.split('=');
    if (k && val !== undefined) out[k.toUpperCase()] = val;
  }
  return out;
}

export function parseIcs(text) {
  const lines = unfold(text).split('\n');
  const events = [];
  let calTz = null;
  let cur = null;
  let depth = 0; // nested components inside VEVENT (VALARM) are skipped
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line) continue;
    const p = parseLine(line);
    if (!p) continue;
    if (p.name === 'X-WR-TIMEZONE' && !cur) calTz = p.value.trim();
    if (p.name === 'BEGIN' && p.value === 'VEVENT') { cur = { exdates: [] }; depth = 0; continue; }
    if (!cur) continue;
    if (p.name === 'BEGIN') { depth++; continue; }
    if (p.name === 'END' && p.value !== 'VEVENT') { depth = Math.max(0, depth - 1); continue; }
    if (p.name === 'END' && p.value === 'VEVENT') { events.push(cur); cur = null; continue; }
    if (depth > 0) continue;
    switch (p.name) {
      case 'UID': cur.uid = p.value.trim(); break;
      case 'SUMMARY': cur.summary = unescapeText(p.value); break;
      case 'LOCATION': cur.location = unescapeText(p.value); break;
      case 'STATUS': cur.status = p.value.trim().toUpperCase(); break;
      case 'DTSTART': cur.startRaw = p; break;
      case 'DTEND': cur.endRaw = p; break;
      case 'DURATION': cur.duration = parseDuration(p.value); break;
      case 'RRULE': cur.rrule = parseRrule(p.value); break;
      case 'EXDATE': for (const v of p.value.split(',')) cur.exdates.push({ ...p, value: v }); break;
      case 'RECURRENCE-ID': cur.recurrenceRaw = p; break;
      default: break;
    }
  }
  for (const e of events) {
    e.start = e.startRaw ? parseDate(e.startRaw.value, e.startRaw.params, calTz) : null;
    e.end = e.endRaw ? parseDate(e.endRaw.value, e.endRaw.params, calTz) : null;
    e.length = e.end && e.start ? e.end.ms - e.start.ms : (e.duration || (e.start && e.start.allDay ? DAY_MS : 0));
    e.exMs = new Set(e.exdates.map((x) => parseDate(x.value, x.params, calTz)).filter(Boolean).map((x) => x.ms));
    e.recurrenceMs = e.recurrenceRaw ? (parseDate(e.recurrenceRaw.value, e.recurrenceRaw.params, calTz) || {}).ms : undefined;
  }
  return { events: events.filter((e) => e.start), calTz };
}

function addDays(wall, n) {
  const t = new Date(Date.UTC(wall.y, wall.mo, wall.d + n));
  return { ...wall, y: t.getUTCFullYear(), mo: t.getUTCMonth(), d: t.getUTCDate() };
}

function wallToMs(wall, start) {
  if (start.allDay) return Date.UTC(wall.y, wall.mo, wall.d);
  if (start.tz === 'UTC') return Date.UTC(wall.y, wall.mo, wall.d, wall.h, wall.mi, wall.s);
  return zonedToUtc(wall.y, wall.mo, wall.d, wall.h, wall.mi, wall.s, start.tz);
}

function weekday(wall) {
  return new Date(Date.UTC(wall.y, wall.mo, wall.d)).getUTCDay();
}

// All start instants of one event that begin before `to`. Stops at 1000 steps.
function occurrences(e, to) {
  const s = e.start;
  if (!e.rrule) return [s.ms];
  const r = e.rrule;
  const freq = (r.FREQ || '').toUpperCase();
  const interval = Math.max(1, parseInt(r.INTERVAL || '1', 10));
  const count = r.COUNT ? parseInt(r.COUNT, 10) : Infinity;
  const until = r.UNTIL ? (parseDate(r.UNTIL, {}, s.tz) || {}).ms : Infinity;
  const byday = r.BYDAY ? r.BYDAY.split(',').map((x) => WEEKDAYS.indexOf(x.slice(-2))).filter((x) => x >= 0) : null;
  const out = [];
  let n = 0;
  const push = (wall) => {
    const ms = wallToMs(wall, s);
    if (ms < s.ms) return true;
    if (ms > until || n >= count || ms >= to) return false;
    n++;
    out.push(ms);
    return true;
  };
  for (let step = 0; step < 1000; step++) {
    let ok = true;
    if (freq === 'DAILY') {
      ok = push(addDays(s.wall, step * interval));
    } else if (freq === 'WEEKLY') {
      const days = byday && byday.length ? byday : [weekday(s.wall)];
      const weekStart = addDays(s.wall, -weekday(s.wall) + step * 7 * interval);
      for (const wd of [...days].sort((a, b) => a - b)) {
        ok = push(addDays(weekStart, wd));
        if (!ok) break;
      }
    } else if (freq === 'MONTHLY') {
      const t = new Date(Date.UTC(s.wall.y, s.wall.mo + step * interval, 1));
      const wall = { ...s.wall, y: t.getUTCFullYear(), mo: t.getUTCMonth() };
      const dim = new Date(Date.UTC(wall.y, wall.mo + 1, 0)).getUTCDate();
      if (s.wall.d <= dim) ok = push(wall); // months without that day are skipped, as RFC 5545 says
    } else if (freq === 'YEARLY') {
      const wall = { ...s.wall, y: s.wall.y + step * interval };
      const dim = new Date(Date.UTC(wall.y, wall.mo + 1, 0)).getUTCDate();
      if (s.wall.d <= dim) ok = push(wall);
    } else {
      return [s.ms];
    }
    if (!ok) break;
  }
  return out;
}

// Upcoming events between `from` and `to` (ms), sorted, each
// { title, start, end, allDay }. `busyOnly` replaces titles with "Busy".
export function upcoming(text, { from, to, limit = 12, busyOnly = false } = {}) {
  const { events } = parseIcs(text);
  const moved = new Map(); // uid -> set of original instants replaced by an override
  for (const e of events) {
    if (e.uid && e.recurrenceMs !== undefined) {
      if (!moved.has(e.uid)) moved.set(e.uid, new Set());
      moved.get(e.uid).add(e.recurrenceMs);
    }
  }
  const list = [];
  for (const e of events) {
    if (e.status === 'CANCELLED') continue;
    const isOverride = e.recurrenceMs !== undefined;
    const starts = isOverride ? [e.start.ms] : occurrences(e, to);
    for (const ms of starts) {
      if (e.exMs.has(ms)) continue;
      if (!isOverride && e.uid && moved.get(e.uid)?.has(ms)) continue;
      const end = ms + (e.length || 0);
      if (end <= from || ms >= to) continue;
      list.push({ title: busyOnly ? 'Busy' : (e.summary || 'Untitled'), start: ms, end, allDay: e.start.allDay });
    }
  }
  list.sort((a, b) => a.start - b.start || a.title.localeCompare(b.title));
  return list.slice(0, limit);
}
