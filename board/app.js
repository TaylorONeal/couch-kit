// The Home board: a calm page for a TV with the time, your calendar,
// to-dos and agent brief, the weather told like a person would,
// places you care about, countdowns, live radio, live webcams,
// and tonight's YouTube playlists.
//
// URL options (handy on the TV and for testing):
//   ?demo=1                made-up calendar and weather, no network needed
//   ?theme=aurora          try any theme without editing config.json
//   ?now=2026-12-12T18:40  pretend it is this time (demo only)
//   ?key=YOUR_KEY          unlock the calendar and live feed once on this TV

import {
  pickTheme,
  wxKind,
  weatherStory,
  hourLabel,
  daysUntil,
  countdownText,
  greeting,
  dayLabel,
  safeUrl,
  sortTodos,
  mergeFeed,
  placeClock,
  zoneNote,
  camsFor,
  camStill,
  THEMES,
} from './logic.js';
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
  cam: '<rect x="8" y="18" width="34" height="28" rx="4"/><path d="M42 26l14-8v28l-14-8z"/>',
  radio: '<rect x="10" y="22" width="44" height="30" rx="4"/><path d="M18 22L44 10"/><circle cx="24" cy="37" r="6"/><path d="M36 33h12M36 41h12" stroke-linecap="round"/>',
};

let baseConfig;
let config;
let timeZone;
let skyPaused = !fixedNow && localStorage.getItem('sky-paused') === '1';
let skyState = '';
if (!fixedNow) document.documentElement.dataset.live = '1';
let activeStation = null;

async function loadConfig() {
  const res = await fetch('config.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('config.json is missing');
  return res.json();
}

async function refreshFeed() {
  if (demo) {
    config = baseConfig;
    return;
  }
  try {
    const res = await fetch('/api/feed', {
      headers: { 'x-board-key': localStorage.getItem('board-key') || '' },
    });
    if (!res.ok) { config = baseConfig; return; }
    const feed = await res.json();
    config = feed && feed.enabled !== false ? mergeFeed(baseConfig, feed) : baseConfig;
  } catch {
    config = baseConfig;
  }
}

function currentTheme() {
  const forced = params.get('theme');
  return THEMES.includes(forced) ? forced : pickTheme(config, now());
}

function applyTheme() {
  const theme = currentTheme();
  const state = `${theme} ${skyPaused}`;
  if (state === skyState) return; // called every 30 minutes; do not restart a running sky
  skyState = state;
  document.body.className = `theme-${theme}`;
  startSky($('sky'), theme, { paused: skyPaused });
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
  // Skipped in the demo, whose sample home is nobody's real time zone.
  const note = demo ? null : zoneNote(t, timeZone, Intl.DateTimeFormat().resolvedOptions().timeZone, config.home?.name, config.clock);
  $('zone-note').textContent = note || '';
  $('zone-note').hidden = !note;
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
  ];
}

async function renderCalendar() {
  const list = $('events');
  const card = $('agenda');
  if (config.calendar?.enabled === false) { card.hidden = true; return; }
  card.hidden = false;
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
  const maxEvents = config.calendar?.show || 4;
  const shown = (events || []).filter((e) => e.end > now().getTime()).slice(0, maxEvents);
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

// ---------- to-dos and agent brief ----------
function renderDesk() {
  const card = $('desk');
  const stack = card.parentElement;
  const list = $('todos');
  const noteEl = $('agent-note');
  const badgeEl = $('agent-name');
  const items = sortTodos(config.todos, 3);
  const agent = config.agent && config.agent.enabled !== false ? config.agent : null;
  const hasNote = Boolean(agent && agent.note);

  if (!items.length && !hasNote) {
    card.hidden = true;
    stack.classList.add('single');
    return;
  }

  card.hidden = false;
  stack.classList.remove('single');
  list.replaceChildren();
  for (const item of items) {
    const li = el('li', item.done ? 'todo done' : 'todo');
    li.append(el('span', 'todo-box', item.done ? '\u2713' : '\u25cb'));
    li.append(el('span', 'todo-text', item.text));
    if (item.tag) li.append(el('span', 'todo-tag', item.tag));
    list.append(li);
  }

  if (hasNote) {
    noteEl.hidden = false;
    noteEl.textContent = agent.note;
    if (agent.name) {
      badgeEl.hidden = false;
      badgeEl.textContent = agent.name;
    } else {
      badgeEl.hidden = true;
    }
  } else {
    noteEl.hidden = true;
    badgeEl.hidden = true;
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
  const samples = [[27, 2, 1], [61, 1, 0], [44, 61, 1], [33, 3, 0]];
  const [temp, code, isDay] = samples[i % samples.length];
  if (i > 0) {
    temps.forEach((v, k) => { temps[k] = v + temp - 27; });
    rain.forEach((v, k) => { rain[k] = code === 61 ? Math.max(20, 80 - k * 8) : Math.round(v / 5); });
    codes.fill(code);
  }
  return {
    current: { temperature_2m: temp, weather_code: code, is_day: isDay },
    hourly: { time, temperature_2m: temps, precipitation_probability: rain, weather_code: codes },
    utc_offset_seconds: 0, demoPlace: place.name,
  };
}

// The next 12 hours of a forecast as real instants, so any time zone can label them.
function nextHours(w) {
  const offset = (w.utc_offset_seconds || 0) * 1000;
  return (w.hourly?.time || []).map((t, i) => ({
    time: demo ? new Date(t + 'Z') : new Date(Date.parse(t + 'Z') - offset),
    temp: w.hourly.temperature_2m[i],
    rain: w.hourly.precipitation_probability[i] ?? 0,
    code: w.hourly.weather_code[i],
  })).filter((h) => h.time.getTime() >= now().getTime() - 3600000).slice(0, 12);
}

function fillHours(strip, hours, zone) {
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
      el('span', 'hl', i === 0 ? 'Now' : hourLabel(h.time, zone, config.clock)));
    strip.append(col);
  });
}

async function renderWeather() {
  try {
    const w = demo ? demoWeather(config.home) : await fetchWeather(config.home, true);
    const cur = w.current;
    const k = wxKind(cur.weather_code, cur.is_day === 1);
    $('wx-icon').innerHTML = icon(k.kind);
    $('wx-temp').textContent = `${Math.round(cur.temperature_2m)}\u00b0`;
    $('wx-label').textContent = `${k.label} in ${config.home.name}`;
    const hours = nextHours(w);
    $('wx-story').textContent = weatherStory(hours, { timeZone, clock: config.clock, unit: unitLetter() });
    fillHours($('wx-hours'), hours, timeZone);
  } catch {
    $('wx-story').textContent = 'Weather is offline. Trying again soon.';
  }
}

const shownPlaces = () => (config.places || []).slice(0, 4);
let placeWeather = [];
let openPlace = -1;

function placeTime(p) {
  const c = placeClock(now(), p.timezone, timeZone, config.clock);
  return c.day ? `${c.day} ${c.time}` : c.time;
}

async function renderPlaces() {
  const wrap = $('places');
  const places = shownPlaces();
  wrap.hidden = !places.length;
  const cards = await Promise.all(places.map(async (p, i) => {
    const card = el('button', 'place');
    card.type = 'button';
    card.setAttribute('aria-haspopup', 'dialog');
    const top = el('span', 'place-top');
    top.append(el('span', 'place-name', p.name), el('span', 'place-time', placeTime(p)));
    card.append(top);
    try {
      const w = demo ? demoWeather(p, i + 1) : await fetchWeather(p, true);
      placeWeather[i] = w;
      const k = wxKind(w.current.weather_code, w.current.is_day === 1);
      const row = el('span', 'place-wx');
      const ic = el('span', 'mini');
      ic.innerHTML = icon(k.kind);
      row.append(ic, el('span', 'place-temp', `${Math.round(w.current.temperature_2m)}\u00b0`), el('span', 'muted', k.label));
      card.append(row);
    } catch {
      placeWeather[i] = null;
      card.append(el('span', 'place-wx muted', 'No weather'));
    }
    if (p.note) card.append(el('span', 'place-note', p.note));
    card.addEventListener('click', () => showPlace(i));
    return card;
  }));
  // Keep the remote's place in the row when the cards are redrawn.
  const focused = [...wrap.children].indexOf(document.activeElement);
  wrap.replaceChildren(...cards);
  if (focused >= 0) cards[focused]?.focus();
  if (openPlace >= 0) fillPlace();
}

// ---------- one place, full screen ----------
function renderPlaceClock() {
  const p = shownPlaces()[openPlace];
  if (!p) return;
  const c = placeClock(now(), p.timezone, timeZone, config.clock);
  $('place-clock').textContent = c.time;
  $('place-date').textContent = c.date;
  $('place-gap').textContent = `${c.fromHome} ${config.home?.name || 'home'}`;
}

function fillPlace() {
  const p = shownPlaces()[openPlace];
  if (!p) return;
  $('place-title').textContent = p.name;
  $('place-page-note').textContent = p.note || '';
  renderPlaceClock();

  const w = placeWeather[openPlace];
  $('place-now').hidden = !w;
  $('place-hours').hidden = !w;
  if (w) {
    const k = wxKind(w.current.weather_code, w.current.is_day === 1);
    const hours = nextHours(w);
    $('place-icon').innerHTML = icon(k.kind);
    $('place-temp').textContent = `${Math.round(w.current.temperature_2m)}\u00b0`;
    $('place-label').textContent = k.label;
    $('place-story').textContent = weatherStory(hours, { timeZone: p.timezone, clock: config.clock, unit: unitLetter() });
    fillHours($('place-hours'), hours, p.timezone);
  } else {
    $('place-story').textContent = 'Weather is offline. Trying again soon.';
  }

  const cams = camsFor(config.webcams, p.name).slice(0, 2);
  $('place-cams').hidden = !cams.length;
  $('place-cam-list').replaceChildren(...cams.map((c) => {
    const a = el('a', 'cam');
    a.href = c.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    const still = demo ? null : camStill(c.url);
    if (still) {
      const img = el('img', 'cam-still');
      img.alt = '';
      const credit = el('span', 'sub', 'Picture: YouTube');
      const drop = () => { img.remove(); credit.remove(); };
      img.addEventListener('error', drop);
      // YouTube answers a missing picture with a small grey one, 120 px wide.
      img.addEventListener('load', () => { if (img.naturalWidth <= 120) drop(); });
      img.src = still;
      a.append(img, el('span', '', c.name), credit);
    } else a.append(el('span', '', `\u25b6 ${c.name}`));
    return a;
  }));
}

// Opening adds one history step, so the remote's Back button closes the page
// instead of leaving the board. Escape and the Back to board button do the same.
function showPlace(i) {
  openPlace = i;
  fillPlace();
  history.pushState({ place: i }, '');
  $('place-page').showModal();
  $('place-close').focus();
}
$('place-close').addEventListener('click', () => $('place-page').close());
$('place-page').addEventListener('close', () => {
  const i = openPlace;
  openPlace = -1;
  $('places').children[i]?.focus();
  if (history.state?.place !== undefined) history.back();
});
addEventListener('popstate', () => { if ($('place-page').open) $('place-page').close(); });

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

// ---------- live radio, webcams, and playlists ----------
function stopRadio() {
  const audio = $('radio-audio');
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  activeStation = null;
  $('radio-now').hidden = true;
  $('radio-now-name').textContent = '';
  for (const btn of $('radio-list').querySelectorAll('button')) {
    btn.classList.remove('playing');
    btn.setAttribute('aria-pressed', 'false');
  }
}

function toggleRadio(station, button) {
  const audio = $('radio-audio');
  if (activeStation && activeStation.url === station.url) {
    stopRadio();
    return;
  }
  stopRadio();
  activeStation = station;
  button.classList.add('playing');
  button.setAttribute('aria-pressed', 'true');
  $('radio-now').hidden = false;
  $('radio-now-name').textContent = `Radio: ${station.name}`;
  audio.src = station.url;
  audio.play().catch(() => {
    $('radio-now-name').textContent = `Radio: ${station.name} (tap again to play)`;
  });
}

function renderOnTv() {
  const radioWrap = $('radio-list');
  const camsWrap = $('cams-list');
  const plWrap = $('playlists');
  radioWrap.replaceChildren();
  camsWrap.replaceChildren();
  plWrap.replaceChildren();

  const stations = (config.radio || [])
    .map((s) => ({ name: String(s.name || '').trim(), genre: String(s.genre || '').trim(), url: safeUrl(s.url) }))
    .filter((s) => s.name && s.url)
    .slice(0, 3);
  $('radio-block').hidden = !stations.length;
  for (const s of stations) {
    const btn = el('button', 'pill');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', activeStation?.url === s.url ? 'true' : 'false');
    if (activeStation?.url === s.url) btn.classList.add('playing');
    btn.append(el('span', '', `\u25b6 ${s.name}`));
    if (s.genre) btn.append(el('span', 'sub', s.genre));
    btn.addEventListener('click', () => toggleRadio(s, btn));
    radioWrap.append(btn);
  }

  const cams = (config.webcams || [])
    .map((c) => ({ name: String(c.name || '').trim(), place: String(c.place || '').trim(), url: safeUrl(c.url) }))
    .filter((c) => c.name && c.url)
    .slice(0, 2);
  $('cams-block').hidden = !cams.length;
  for (const c of cams) {
    const a = el('a', 'pill');
    a.href = c.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.append(el('span', '', c.name));
    if (c.place) a.append(el('span', 'sub', c.place));
    camsWrap.append(a);
  }

  const lists = (config.playlists || []).slice(0, 3);
  $('playlists-block').hidden = !lists.length;
  for (const p of lists) {
    const li = el('li', 'pl');
    const ic = el('span', 'pl-icon');
    ic.innerHTML = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5">${PLAY_ICONS[p.kind] || PLAY_ICONS.music}</svg>`;
    li.append(ic, el('span', 'pl-name', p.name));
    plWrap.append(li);
  }

  $('tonight').hidden = !stations.length && !cams.length && !lists.length;
}

// ---------- TV D-pad spatial navigation ----------
function enableSpatialNav(container) {
  const dirs = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  container.addEventListener('keydown', (e) => {
    const dir = dirs[e.key];
    if (!dir || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const active = e.composedPath()[0];
    if (!(active instanceof HTMLElement)) return;
    if (active.matches(':read-write, select, input[type="range"], [role="slider"]')) return;

    const candidates = Array.from(container.querySelectorAll('button, a[href]'))
      .filter((node) => node !== active && (typeof node.checkVisibility !== 'function' || node.checkVisibility()));
    if (!candidates.length) return;

    const cur = active.getBoundingClientRect();
    const tol = 2;
    const aligned = [];
    const fallback = [];

    for (const node of candidates) {
      const r = node.getBoundingClientRect();
      let gap = -1;
      let overlap = false;
      let perp = 0;

      if (dir === 'right' && r.left >= cur.right - tol) {
        gap = Math.max(0, r.left - cur.right);
        overlap = r.bottom > cur.top && r.top < cur.bottom;
        perp = Math.abs((r.top + r.bottom) / 2 - (cur.top + cur.bottom) / 2);
      } else if (dir === 'left' && r.right <= cur.left + tol) {
        gap = Math.max(0, cur.left - r.right);
        overlap = r.bottom > cur.top && r.top < cur.bottom;
        perp = Math.abs((r.top + r.bottom) / 2 - (cur.top + cur.bottom) / 2);
      } else if (dir === 'down' && r.top >= cur.bottom - tol) {
        gap = Math.max(0, r.top - cur.bottom);
        overlap = r.right > cur.left && r.left < cur.right;
        perp = Math.abs((r.left + r.right) / 2 - (cur.left + cur.right) / 2);
      } else if (dir === 'up' && r.bottom <= cur.top + tol) {
        gap = Math.max(0, cur.top - r.bottom);
        overlap = r.right > cur.left && r.left < cur.right;
        perp = Math.abs((r.left + r.right) / 2 - (cur.left + cur.right) / 2);
      } else {
        continue;
      }

      if (overlap) aligned.push({ node, gap, perp });
      else fallback.push({ node, score: gap + 2.5 * perp });
    }

    let next = null;
    if (aligned.length) {
      aligned.sort((a, b) => (a.gap - b.gap) || (a.perp - b.perp));
      next = aligned[0].node;
    } else if (fallback.length) {
      fallback.sort((a, b) => a.score - b.score);
      next = fallback[0].node;
    }

    if (!next) return;
    e.preventDefault();
    next.focus();
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
}

function drift() {
  if (skyPaused || config.drift === false || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const m = now().getMinutes();
  const x = Math.round(Math.sin(m / 9) * 6);
  const y = Math.round(Math.cos(m / 7) * 4);
  $('board').style.transform = `translate(${x}px, ${y}px)`;
}

function status() {
  $('status').textContent = `Updated ${new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: config.clock !== '24h' }).format(now())}`;
  $('demo-tag').hidden = !demo;
  $('place-demo-tag').hidden = !demo;
}

const labelSkyButton = () => { $('motion-toggle').textContent = skyPaused ? 'Play sky' : 'Pause sky'; };
labelSkyButton();
$('radio-stop').addEventListener('click', stopRadio);
$('motion-toggle').addEventListener('click', () => {
  skyPaused = !skyPaused;
  localStorage.setItem('sky-paused', skyPaused ? '1' : '0');
  labelSkyButton();
  if (config) applyTheme();
});

async function main() {
  try {
    baseConfig = await loadConfig();
    config = baseConfig;
  } catch {
    $('wx-story').textContent = 'config.json could not be read. Use setup.html to build a valid file.';
    return;
  }
  await refreshFeed();
  timeZone = config.home?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  applyTheme();
  renderBrand();
  renderClock();
  renderDesk();
  renderCountdowns();
  renderOnTv();
  enableSpatialNav($('board'));
  enableSpatialNav($('place-page'));
  await Promise.all([renderCalendar(), renderWeather(), renderPlaces()]);
  status();
  document.documentElement.dataset.ready = '1';
  if (fixedNow) return; // a frozen demo stays still for screenshots
  setInterval(() => {
    renderClock();
    shownPlaces().forEach((p, i) => {
      const t = $('places').children[i]?.querySelector('.place-time');
      if (t) t.textContent = placeTime(p);
    });
    renderPlaceClock();
    drift();
  }, 15000);
  setInterval(async () => {
    await refreshFeed();
    renderDesk();
    renderCountdowns();
    renderOnTv();
    await renderCalendar();
    status();
  }, 10 * 60000);
  setInterval(() => { renderWeather(); renderPlaces(); applyTheme(); }, 30 * 60000);
  setTimeout(() => location.reload(), 6 * 3600000); // picks up config changes
}

main();
