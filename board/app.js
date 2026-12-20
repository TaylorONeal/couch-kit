// The Home board: a calm page for a TV with the time, your calendar,
// the weather told like a person would, a few places you care about,
// countdowns and tonight's YouTube playlists.
//
// URL options (handy on the TV and for testing):
//   ?demo=1            made-up calendar and weather, no network needed
//   ?theme=snow        try a theme without editing config.json
//   ?now=2026-12-12T18:40  pretend it is this time (demo only)
//   ?key=YOUR_KEY      unlock the calendar once; the key is then kept on this TV only

import { pickTheme, wxKind, weatherStory, hourLabel, daysUntil, countdownText, greeting, dayLabel, THEMES } from './logic.js';
import { startSky } from './sky.js';

const params = new URLSearchParams(location.search);
const demo = params.get('demo') === '1';
const fixedNow = demo && params.get('now') ? new Date(params.get('now')) : null;
const now = () => (fixedNow ? new Date(fixedNow) : new Date());
const $ = (id) => document.getElementById(id);

if (params.get('key')) {
  localStorage.setItem('board-key', params.get('key'));
  params.delete('key');
  history.replaceState(null, '', location.pathname + (params.toString() ? `?${params}` : ''));
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

const ICONS = {
  sun: '<circle cx="32" cy="32" r="12"/><g stroke-linecap="round"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13.6 13.6l5.7 5.7M44.7 44.7l5.7 5.7M13.6 50.4l5.7-5.7M44.7 19.3l5.7-5.7"/></g>',
  moon: '<path d="M42 44a18 18 0 0 1-14-30 18 18 0 1 0 22 22 18 18 0 0 1-8 8z"/>',
  partly: '<circle cx="24" cy="24" r="9"/><path d="M22 50h24a9 9 0 0 0 0-18 13 13 0 0 0-25 4 7 7 0 0 0 1 14z"/>',
  cloud: '<path d="M18 48h28a10 10 0 0 0 0-20 14 14 0 0 0-27 4 8 8 0 0 0-1 16z"/>',
  fog: '<path d="M12 26h40M8 34h48M14 42h36" stroke-linecap="round"/>',
  rain: '<path d="M18 38h28a10 10 0 0 0 0-20 14 14 0 0 0-27 4 8 8 0 0 0-1 16z"/><path d="M22 46l-3 8M32 46l-3 8M42 46l-3 8" stroke-linecap="round"/>',
  snow: '<path d="M18 38h28a10 10 0 0 0 0-20 14 14 0 0 0-27 4 8 8 0 0 0-1 16z"/><g stroke-linecap="round"><path d="M22 46v8M18 50h8M42 46v8M38 50h8M32 50v6M29 53h6"/></g>',
  storm: '<path d="M18 36h28a10 10 0 0 0 0-20 14 14 0 0 0-27 4 8 8 0 0 0-1 16z"/><path d="M34 38l-6 10h7l-5 10" stroke-linejoin="round"/>',
};
function icon(kind) {
  return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3">${ICONS[kind] || ICONS.cloud}</svg>`;
}

const PLAY_ICONS = {
  fire: '<path d="M32 56c-10 0-16-7-16-15 0-9 8-13 9-22 6 4 8 9 8 13 2-2 3-5 3-8 6 5 12 11 12 18 0 8-6 14-16 14z"/>',
  rain: '<path d="M32 10c8 12 14 20 14 28a14 14 0 0 1-28 0c0-8 6-16 14-28z"/>',
  snow: '<path d="M32 8v48M11 20l42 24M11 44l42-24" stroke-linecap="round"/>',
  water: '<path d="M8 40c6-6 10-6 16 0s10 6 16 0 10-6 16 0M8 28c6-6 10-6 16 0s10 6 16 0 10-6 16 0" stroke-linecap="round"/>',
  music: '<path d="M24 46V14l26-6v32"/><circle cx="18" cy="46" r="6"/><circle cx="44" cy="40" r="6"/>',
};

let config;
let timeZone;

async function loadConfig() {
  const res = await fetch('config.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('config.json is missing');
  return res.json();
}

function applyTheme() {
  const forced = params.get('theme');
  const theme = THEMES.includes(forced) ? forced : pickTheme(config, now());
  document.body.className = `theme-${theme}`;
  startSky($('sky'), theme);
}

function renderBrand() {
  const b = config.brand || {};
  $('brand-name').textContent = b.name || '';
  $('brand-mark').textContent = (b.mark || '').slice(0, 3);
  $('brand').hidden = !b.name && !b.mark;
}

function renderClock() {
  const t = now();
  const h12 = config.clock !== '24h';
  $('clock').textContent = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: h12 })
    .format(t).replace(/\s?[AP]M$/, '');
  $('date').textContent = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long', month: 'long', day: 'numeric' }).format(t);
  const hour = +new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hour12: false }).format(t) % 24;
  $('greeting').textContent = config.brand?.greeting === false ? '' : greeting(hour);
}

// ---------- calendar ----------
function demoEvents() {
  const base = now();
  const at = (days, h, m) => {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  };
  return [
    { title: 'Pizza night', start: at(0, 19, 0), end: at(0, 20, 30), allDay: false },
    { title: 'Recycling goes out', start: at(1, 7, 0), end: at(1, 7, 30), allDay: false },
    { title: 'Soccer practice', start: at(1, 16, 30), end: at(1, 18, 0), allDay: false },
    { title: 'Book club', start: at(2, 18, 30), end: at(2, 20, 0), allDay: false },
    { title: 'Dentist', start: at(3, 9, 15), end: at(3, 10, 0), allDay: false },
  ];
}

async function renderCalendar() {
  const list = $('events');
  const card = $('agenda');
  if (config.calendar?.enabled === false) { card.hidden = true; return; }
  let events;
  let note = '';
  if (demo) events = demoEvents();
  else {
    try {
      const res = await fetch('/api/calendar', { headers: { 'x-board-key': localStorage.getItem('board-key') || '' } });
      if (res.status === 401) note = 'Calendar is locked. Open this page once with ?key=your-key.';
      else if (res.status === 404) note = 'No calendar yet. See docs/07-home-board.md.';
      else {
        const body = await res.json();
        if (body.error === 'not-set-up') note = 'Add CALENDAR_ICS_URL in Cloudflare to see your calendar.';
        events = body.events || [];
      }
    } catch {
      note = 'Calendar is offline. Trying again soon.';
    }
  }
  list.replaceChildren();
  if (note) { list.append(el('li', 'muted', note)); return; }
  const shown = (events || []).filter((e) => e.end > now().getTime()).slice(0, config.calendar?.show || 5);
  if (!shown.length) { list.append(el('li', 'muted', 'Nothing on the calendar. Enjoy it.')); return; }
  for (const e of shown) {
    const li = el('li', 'event');
    const when = el('div', 'when');
    when.append(el('span', 'day', dayLabel(e.start, now(), timeZone)));
    const time = e.allDay ? 'All day' : new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: config.clock !== '24h' }).format(new Date(e.start));
    when.append(el('span', 'time', time));
    li.append(when, el('div', 'title', e.title));
    list.append(li);
  }
}

// ---------- weather ----------
const unitParam = () => (config.units === 'celsius' ? 'celsius' : 'fahrenheit');
const unitLetter = () => (config.units === 'celsius' ? 'C' : 'F');

async function fetchWeather(place, hourly = false) {
  const q = new URLSearchParams({
    latitude: place.lat, longitude: place.lon, timezone: 'auto', temperature_unit: unitParam(),
    current: 'temperature_2m,weather_code,is_day',
  });
  if (hourly) { q.set('hourly', 'temperature_2m,precipitation_probability,weather_code'); q.set('forecast_hours', '13'); }
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
  if (!res.ok) throw new Error('weather');
  return res.json();
}

function demoWeather(place, i = 0) {
  const t0 = now();
  t0.setMinutes(0, 0, 0);
  const temps = [27, 26, 25, 25, 24, 24, 23, 23, 22, 22, 23, 24, 26];
  const rain = [5, 5, 10, 20, 35, 60, 70, 65, 40, 20, 10, 5, 5];
  const codes = [2, 2, 3, 3, 3, 73, 73, 71, 3, 3, 2, 1, 1];
  const time = temps.map((_, k) => new Date(t0.getTime() + k * 3600000).toISOString().slice(0, 16));
  const samples = [[27, 2, 1], [61, 1, 1], [44, 61, 1], [33, 3, 0]];
  const [temp, code, isDay] = samples[i % samples.length];
  return {
    current: { temperature_2m: temp, weather_code: code, is_day: isDay },
    hourly: { time, temperature_2m: temps, precipitation_probability: rain, weather_code: codes },
    utc_offset_seconds: 0, demoPlace: place.name,
  };
}

async function renderWeather() {
  try {
    const w = demo ? demoWeather(config.home) : await fetchWeather(config.home, true);
    const cur = w.current;
    const k = wxKind(cur.weather_code, cur.is_day === 1);
    $('wx-icon').innerHTML = icon(k.kind);
    $('wx-temp').textContent = `${Math.round(cur.temperature_2m)}\u00b0`;
    $('wx-label').textContent = `${k.label} in ${config.home.name}`;
    const offset = (w.utc_offset_seconds || 0) * 1000;
    const hours = (w.hourly?.time || []).map((t, i) => ({
      time: demo ? new Date(t + 'Z') : new Date(Date.parse(t + 'Z') - offset),
      temp: w.hourly.temperature_2m[i],
      rain: w.hourly.precipitation_probability[i] ?? 0,
      code: w.hourly.weather_code[i],
    })).filter((h) => h.time.getTime() >= now().getTime() - 3600000).slice(0, 12);
    $('wx-story').textContent = weatherStory(hours, { timeZone, clock: config.clock, unit: unitLetter() });
    const strip = $('wx-hours');
    strip.replaceChildren();
    const max = Math.max(...hours.map((h) => h.temp));
    const min = Math.min(...hours.map((h) => h.temp));
    hours.forEach((h, i) => {
      const col = el('div', 'hour');
      const bar = el('div', 'rainbar');
      bar.style.height = `${Math.max(4, h.rain)}%`;
      bar.title = `${h.rain}% chance`;
      const dot = el('div', 'tempdot');
      dot.style.bottom = `${20 + ((h.temp - min) / Math.max(1, max - min)) * 60}%`;
      const plot = el('div', 'plot');
      plot.append(bar, dot);
      col.append(el('span', 'deg', `${Math.round(h.temp)}\u00b0`), plot,
        el('span', 'hl', i === 0 ? 'Now' : hourLabel(h.time, timeZone, config.clock)));
      strip.append(col);
    });
  } catch {
    $('wx-story').textContent = 'Weather is offline. Trying again soon.';
  }
}

async function renderPlaces() {
  const wrap = $('places');
  const places = config.places || [];
  wrap.hidden = !places.length;
  const cards = await Promise.all(places.slice(0, 4).map(async (p, i) => {
    const card = el('article', 'place');
    const t = new Intl.DateTimeFormat('en-US', { timeZone: p.timezone, hour: 'numeric', minute: '2-digit', hour12: config.clock !== '24h' }).format(now());
    const top = el('div', 'place-top');
    top.append(el('span', 'place-name', p.name), el('span', 'place-time', t));
    card.append(top);
    try {
      const w = demo ? demoWeather(p, i + 1) : await fetchWeather(p);
      const k = wxKind(w.current.weather_code, w.current.is_day === 1);
      const row = el('div', 'place-wx');
      const ic = el('span', 'mini');
      ic.innerHTML = icon(k.kind);
      row.append(ic, el('span', 'place-temp', `${Math.round(w.current.temperature_2m)}\u00b0`), el('span', 'muted', k.label));
      card.append(row);
    } catch { card.append(el('div', 'muted', 'No weather')); }
    if (p.note) card.append(el('div', 'place-note', p.note));
    return card;
  }));
  wrap.replaceChildren(...cards);
}

function renderCountdowns() {
  const box = $('countdowns');
  box.replaceChildren();
  const items = (config.countdowns || [])
    .map((c) => ({ ...c, days: daysUntil(c.date, now(), timeZone) }))
    .filter((c) => c.days >= 0)
    .sort((a, b) => a.days - b.days)
    .slice(0, 2);
  box.hidden = !items.length;
  for (const c of items) {
    const row = el('div', 'count');
    row.append(el('span', 'count-n', c.days > 1 ? String(c.days) : countdownText(c.days)));
    row.append(el('span', 'count-label', c.days > 1 ? `days to ${c.label}` : c.label));
    box.append(row);
  }
}

function renderPlaylists() {
  const ul = $('playlists');
  ul.replaceChildren();
  const lists = config.playlists || [];
  $('tonight').hidden = !lists.length;
  for (const p of lists.slice(0, 4)) {
    const li = el('li', 'pl');
    const ic = el('span', 'pl-icon');
    ic.innerHTML = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5">${PLAY_ICONS[p.kind] || PLAY_ICONS.music}</svg>`;
    li.append(ic, el('span', 'pl-name', p.name));
    ul.append(li);
  }
}

function drift() {
  if (config.drift === false || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const m = now().getMinutes();
  const x = Math.round(Math.sin(m / 9) * 6);
  const y = Math.round(Math.cos(m / 7) * 4);
  $('board').style.transform = `translate(${x}px, ${y}px)`;
}

function status() {
  $('status').textContent = `Updated ${new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: config.clock !== '24h' }).format(now())}`;
  $('demo-tag').hidden = !demo;
}

async function main() {
  try {
    config = await loadConfig();
  } catch (e) {
    $('wx-story').textContent = 'config.json could not be read. Check it on jsonlint.com.';
    return;
  }
  timeZone = config.home?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  applyTheme();
  renderBrand();
  renderClock();
  renderCountdowns();
  renderPlaylists();
  await Promise.all([renderCalendar(), renderWeather(), renderPlaces()]);
  status();
  document.documentElement.dataset.ready = '1';
  if (fixedNow) return; // a frozen demo stays still for screenshots
  setInterval(() => { renderClock(); drift(); }, 15000);
  setInterval(() => { renderCalendar(); renderCountdowns(); status(); }, 10 * 60000);
  setInterval(() => { renderWeather(); renderPlaces(); applyTheme(); }, 30 * 60000);
  setTimeout(() => location.reload(), 6 * 3600000); // picks up config changes
}

main();
