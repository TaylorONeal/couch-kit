// The Home board: a calm page for a TV with the time, your calendar,
// to-dos and agent brief, cards, the weather told like a person would,
// places you care about, countdowns, live radio, live webcams,
// and your YouTube channels.
//
// URL options (handy on the TV and for testing):
//   ?demo=1                made-up calendar and weather, no network needed
//   ?alert=1               show a sample alert (demo only)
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
  channels,
  playlistHref,
  cardsNow,
  isLive,
  eventNow,
  eventDays,
  THEMES,
} from './logic.js';
import { startSky } from './sky.js';
import { cleanFeed } from './cards.js';

const params = new URLSearchParams(location.search);
const demo = params.get('demo') === '1';
// TV Bro on a TV says Android without Mobile, and adds a TVBro object to the page.
const onTv = 'TVBro' in window || (/Android/.test(navigator.userAgent) && !/Mobile/.test(navigator.userAgent));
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
let feedLive = false; // an agent can push, so look every 2 minutes, not every 10

async function loadConfig() {
  const res = await fetch('config.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('config.json is missing');
  return res.json();
}

async function refreshFeed() {
  if (demo) {
    if (params.get('channels') === '1') { // made-up links, for the pictures
      const url = 'https://www.youtube.com/playlist?list=PLsample-sample-sample';
      baseConfig.playlists = baseConfig.playlists.map((p, i) => (i < 3 ? { ...p, url } : p));
    }
    config = params.get('alert') === '1'
      ? { ...baseConfig, alert: { text: 'Snow squall warning until 9 PM', detail: 'Bring the car in before supper.', urgent: true } }
      : baseConfig;
    return;
  }
  try {
    const res = await fetch('/api/feed', {
      headers: { 'x-board-key': localStorage.getItem('board-key') || '' },
    });
    if (!res.ok) { if (res.status < 500) config = baseConfig; return; }
    const feed = await res.json();
    feedLive = feed?.live === true;
    // The feed address being down for a minute is no reason to blank the board.
    if (feed?.error && feed.enabled === false && config !== baseConfig) return;
    config = feed && feed.enabled !== false ? mergeFeed(baseConfig, feed) : baseConfig;
  } catch {
    config ||= baseConfig; // offline: keep what is showing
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

// ---------- full-screen pages ----------
// Opening one adds a history step, so the remote's Back button closes the page
// instead of leaving the board. Escape and Back to board do the same.
const onClosed = {};
function openPage(id, closed) {
  onClosed[id] = closed;
  history.pushState({ page: id }, '');
  $(id).showModal();
  $(id).querySelector('[data-close]').focus();
}
const pages = Array.from(document.querySelectorAll('dialog.page'));
for (const page of pages) {
  page.querySelector('[data-close]').addEventListener('click', () => page.close());
  page.addEventListener('close', () => {
    onClosed[page.id]?.();
    if (history.state?.page) history.back();
  });
}
addEventListener('popstate', () => { for (const page of pages) if (page.open) page.close(); });

// ---------- calendar ----------
let events = [];
const eventTime = (e) => (e.allDay ? 'All day' : new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: config.clock !== '24h' }).format(new Date(e.start)));

function demoEvents() {
  const base = now();
  const at = (days, h, m) => {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  };
  return [
    { title: 'Pizza night', start: at(0, 19, 0), end: at(0, 20, 30), allDay: false, label: 'Family' },
    { title: 'Recycling goes out', start: at(1, 7, 0), end: at(1, 7, 30), allDay: false },
    { title: 'Soccer practice', start: at(1, 16, 30), end: at(1, 18, 0), allDay: false, label: 'School' },
    { title: 'Book club', start: at(2, 18, 30), end: at(2, 20, 0), allDay: false },
    { title: 'Winter concert, east gym', start: at(3, 18, 0), end: at(3, 19, 30), allDay: false, label: 'School' },
    { title: 'Cookies with the Okafors', start: at(3, 20, 0), end: at(3, 21, 0), allDay: false, label: 'Family' },
    { title: 'Piano tuner', start: at(4, 10, 15), end: at(4, 11, 15), allDay: false },
    { title: 'Ice skating', start: at(6, 13, 0), end: at(6, 15, 0), allDay: false, label: 'Family' },
  ];
}

async function renderCalendar() {
  const card = $('agenda');
  if (config.calendar?.enabled === false) { card.hidden = true; return; }
  card.hidden = false;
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
  if (note) events = [];
  renderEvents(note);
}

// Drawn from the last answer, so "In 20 min" counts down without asking again.
let eventsNote = '';
function renderEvents(note = eventsNote) {
  eventsNote = note;
  const coming = events.filter((e) => e.end > now().getTime());
  const near = eventNow(coming, now());
  const rows = coming.slice(0, config.calendar?.show || 4).map((e) => {
    const li = el('li', 'event');
    const isNear = near?.event === e;
    if (isNear) li.classList.add('near');
    const when = el('div', 'when');
    when.append(el('span', 'day', isNear ? near.text : dayLabel(e.start, now(), timeZone)), el('span', 'time', eventTime(e)));
    li.append(when, el('div', 'title', e.title));
    if (e.label) li.append(el('span', 'todo-tag', e.label));
    return li;
  });
  if (!rows.length) rows.push(el('li', 'muted', note || 'Nothing on the calendar. Enjoy it.'));
  $('events').replaceChildren(...rows);
  $('agenda-open').hidden = !coming.length;
  if ($('agenda-page').open) fillAgenda();
}

function fillAgenda() {
  const all = eventDays(events.filter((e) => e.end > now().getTime()), now(), timeZone);
  const shown = all.slice(0, 8);
  const most = shown.length > 4 ? 3 : 7; // what fits in two rows of days, or one
  $('agenda-range').textContent = all.length > shown.length ? `The next ${shown.length} days with something on` : '';
  $('agenda-days').replaceChildren(...shown.map((d) => {
    const col = el('section', d.label === 'Today' ? 'day-col today' : 'day-col');
    const ol = el('ol');
    for (const e of d.events.slice(0, most)) {
      const li = el('li');
      li.append(el('div', 'title', e.title), el('div', 'meta', [eventTime(e), e.label].filter(Boolean).join(', ')));
      ol.append(li);
    }
    if (d.events.length > most) ol.append(el('li', 'meta', `${d.events.length - most} more`));
    col.append(el('h2', '', d.label), el('div', 'meta', d.date), ol);
    return col;
  }));
}
$('agenda-open').addEventListener('click', () => {
  fillAgenda();
  openPage('agenda-page', () => $('agenda-open').focus());
});

// ---------- alert ----------
const alertId = (a) => `${a.text} ${a.until || ''}`;
function renderAlert() {
  const a = config.alert;
  const on = isLive(a, now(), timeZone) && localStorage.getItem('alert-done') !== alertId(a);
  const box = $('alert');
  if (on) {
    if ($('alert-text').textContent !== a.text) $('alert-text').textContent = a.text;
    $('alert-detail').textContent = a.detail || '';
    box.classList.toggle('urgent', a.urgent === true);
  } else $('alert-text').textContent = '';
  box.hidden = !on;
}
$('alert-close').addEventListener('click', () => {
  if (config.alert) localStorage.setItem('alert-done', alertId(config.alert));
  renderAlert();
  document.querySelector('#board button:not([hidden])')?.focus();
});

// ---------- cards ----------
let cardAt = 0;
let cards = [];
let cardShown = '';

// Spans only, because on the board a card is one big button.
function cardBody(card, extra = '') {
  const body = el('span', `cb cb-${card.type}`);
  const head = el('span', 'cb-head');
  head.append(el('span', 'cb-title', card.title || ''), el('span', 'cb-from', [card.from, extra].filter(Boolean).join(', ')));
  body.append(head);
  if (card.type === 'list') {
    const items = el('span', 'cb-items');
    items.append(...card.items.map((i) => el('span', 'cb-item', i)));
    body.append(items);
  } else if (card.type === 'number') {
    const row = el('span', 'cb-row');
    row.append(el('span', 'cb-value', card.value), el('span', 'cb-text', card.text || ''));
    body.append(row);
  } else if (card.type === 'picture') {
    const row = el('span', 'cb-row');
    const words = el('span', 'cb-words');
    if (card.text) words.append(el('span', 'cb-text', card.text));
    if (card.credit) words.append(el('span', 'cb-by', card.credit));
    const img = el('img');
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => img.remove());
    img.src = card.image;
    row.append(img, words);
    body.append(row);
  } else {
    body.append(el('span', 'cb-text', card.text));
    if (card.by) body.append(el('span', 'cb-by', card.by));
  }
  return body;
}

function renderCards() {
  cards = cardsNow(config, now(), timeZone);
  const box = $('card-show');
  box.hidden = !cards.length;
  if (cardAt >= cards.length) cardAt = 0;
  const key = JSON.stringify([cards[cardAt], cards.length]);
  if (key === cardShown) return;
  cardShown = key;
  if (cards.length) box.replaceChildren(cardBody(cards[cardAt], cards.length > 1 ? `${cardAt + 1} of ${cards.length}` : ''));
  if ($('cards-page').open) fillCards();
}

function fillCards() {
  $('cards-count').textContent = cards.length === 1 ? '1 card' : `${cards.length} cards`;
  $('cards-all').classList.toggle('few', cards.length <= 4);
  $('cards-all').replaceChildren(...cards.map((c) => {
    const box = el('article', 'card');
    box.append(cardBody(c));
    return box;
  }));
}

// The next card, faded in. Stays put while someone is on it, or wants less motion.
function turnCard() {
  const box = $('card-show');
  if (cards.length < 2 || skyPaused || document.hidden || document.activeElement === box
    || pages.some((p) => p.open) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  box.classList.add('turning');
  setTimeout(() => {
    cardAt = (cardAt + 1) % cards.length;
    renderCards();
    box.firstElementChild?.getBoundingClientRect(); // start the fade from clear
    box.classList.remove('turning');
  }, 500);
}
$('card-show').addEventListener('click', () => {
  fillCards();
  openPage('cards-page', () => $('card-show').focus());
});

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

// The picture to show for a webcam: its own still, or the one YouTube publishes.
function camPicture(cam) {
  if (demo) return null;
  const own = safeUrl(cam.still);
  if (own) return { url: own, credit: `Picture: ${new URL(own).hostname}`, own: true };
  const url = camStill(cam.url);
  return url ? { url, credit: 'Picture: YouTube' } : null;
}

function loadStill(url, cls, failed) {
  const img = el('img', cls);
  img.alt = '';
  img.referrerPolicy = 'no-referrer';
  const drop = () => { img.remove(); failed(); };
  img.addEventListener('error', drop);
  // YouTube answers a missing picture with a small grey one, 120 px wide.
  img.addEventListener('load', () => { if (img.naturalWidth <= 120) drop(); });
  img.src = url;
  return img;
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
    const still = camPicture(c);
    if (still) {
      const credit = el('span', 'sub', still.credit);
      a.append(loadStill(still.url, 'cam-still', () => credit.remove()), el('span', '', c.name), credit);
    } else a.append(el('span', '', `\u25b6 ${c.name}`));
    return a;
  }));
}

function showPlace(i) {
  openPlace = i;
  fillPlace();
  openPage('place-page', () => {
    openPlace = -1;
    $('places').children[i]?.focus();
  });
}

// ---------- webcams ----------
let camAt = 0;
const allCams = () => (Array.isArray(config.webcams) ? config.webcams : [])
  .map((c) => ({ name: String(c?.name || '').trim(), place: String(c?.place || '').trim(), url: safeUrl(c?.url), still: c?.still }))
  .filter((c) => c.name && c.url);

function fillCam() {
  const cams = allCams();
  if (!cams.length) { $('cam-page').close(); return; }
  camAt = (camAt + cams.length) % cams.length;
  const cam = cams[camAt];
  $('cam-title').textContent = cam.name;
  $('cam-place').textContent = cam.place;
  $('cam-count').textContent = cams.length > 1 ? `${camAt + 1} of ${cams.length}` : '';
  $('cam-prev').hidden = $('cam-next').hidden = cams.length < 2;
  $('cam-open').href = cam.url;
  const none = el('div', 'cam-none');
  none.innerHTML = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5">${PLAY_ICONS.cam}</svg>`;
  none.append(el('span', '', 'No preview for this one. Watch live to open it.'));
  const picture = camPicture(cam);
  if (!picture) { $('cam-view').replaceChildren(none); return; }
  const credit = el('span', 'cam-credit', picture.credit);
  let url = picture.url;
  if (picture.own) { // most public still cameras publish a new picture at the same address
    const fresh = new URL(url);
    fresh.searchParams.set('t', Math.floor(Date.now() / 60000));
    url = fresh.href;
  }
  const img = loadStill(url, '', () => $('cam-view').replaceChildren(none));
  $('cam-view').replaceChildren(img, credit);
}

function showCam(i, from) {
  camAt = i;
  fillCam();
  openPage('cam-page', () => { (from.isConnected ? from : $('cams-list').firstElementChild)?.focus(); });
  $('cam-open').focus();
}
$('cam-prev').addEventListener('click', () => { camAt -= 1; fillCam(); });
$('cam-next').addEventListener('click', () => { camAt += 1; fillCam(); });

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

// ---------- YouTube channels (your playlists) ----------
function channelIcon(kind) {
  const ic = el('span', 'pl-icon');
  ic.innerHTML = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5">${PLAY_ICONS[kind] || PLAY_ICONS.music}</svg>`;
  return ic;
}

function playLink(channel, cls) {
  const a = el('a', cls);
  a.href = playlistHref(channel.url, onTv);
  if (!onTv) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  a.addEventListener('click', stopRadio); // two soundtracks at once is one too many
  return a;
}

function showChannels(from) {
  const list = channels(config.playlists);
  $('channels-count').textContent = `${list.filter((c) => c.url).length} of ${list.length} ready to play`;
  $('channels-all').replaceChildren(...list.map((c) => {
    const row = c.url ? playLink(c, 'channel') : el('div', 'channel off');
    row.append(channelIcon(c.kind), el('span', 'channel-name', c.name), el('span', 'sub', c.url ? 'Play in YouTube' : 'No link yet'));
    return row;
  }));
  openPage('channels-page', () => { (from.isConnected ? from : $('playlists').firstElementChild)?.focus(); });
  $('channels-all').querySelector('a')?.focus();
}

function renderChannels() {
  const list = channels(config.playlists);
  $('playlists-block').hidden = !list.length;
  const pills = list.slice(0, 2).map((c) => {
    const pill = c.url ? playLink(c, 'pill') : el('button', 'pill');
    if (!c.url) {
      pill.type = 'button';
      pill.addEventListener('click', () => showChannels(pill));
    }
    pill.append(channelIcon(c.kind), el('span', '', c.name));
    return pill;
  });
  const more = el('button', 'pill', list.length > 2 ? `${list.length - 2} more` : 'Add');
  more.type = 'button';
  more.addEventListener('click', () => showChannels(more));
  $('playlists').replaceChildren(...pills, more);
  return list.length;
}

// ---------- live radio and webcams ----------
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
  radioWrap.replaceChildren();
  camsWrap.replaceChildren();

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

  const cams = allCams();
  $('cams-block').hidden = !cams.length;
  cams.slice(0, 2).forEach((c, i) => {
    const btn = el('button', 'pill');
    btn.type = 'button';
    btn.append(el('span', '', c.name));
    if (c.place) btn.append(el('span', 'sub', c.place));
    btn.addEventListener('click', () => showCam(i, btn));
    camsWrap.append(btn);
  });
  if (cams.length > 2) {
    const more = el('button', 'pill', `${cams.length - 2} more`);
    more.type = 'button';
    more.addEventListener('click', () => showCam(2, more));
    camsWrap.append(more);
  }

  const lists = renderChannels();
  $('tonight').hidden = !stations.length && !cams.length && !lists;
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
  for (const tag of document.querySelectorAll('.demo-tag')) tag.hidden = !demo;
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
    // Cards typed into config.json follow the same rules as pushed ones, so a typo cannot break the board.
    if (baseConfig.cards) baseConfig.cards = cleanFeed({ cards: baseConfig.cards }).data.cards || [];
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
  renderAlert();
  renderCards();
  renderDesk();
  renderCountdowns();
  renderOnTv();
  enableSpatialNav($('board'));
  pages.forEach(enableSpatialNav);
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
    renderEvents();
    renderAlert();
    renderCards();
    drift();
  }, 15000);
  setInterval(turnCard, 20000);
  setInterval(() => { if ($('cam-page').open && allCams()[camAt]?.still) fillCam(); }, 60000);
  let turn = 0;
  let shown = JSON.stringify([config.radio, config.webcams, config.playlists]);
  setInterval(async () => {
    turn += 1;
    if (!feedLive && turn % 5) return;
    await refreshFeed();
    renderAlert();
    renderCards();
    renderDesk();
    renderCountdowns();
    // Redrawing buttons would take the remote's place on them, so only when they changed.
    const next = JSON.stringify([config.radio, config.webcams, config.playlists]);
    if (next !== shown) { shown = next; renderOnTv(); }
    if (turn % 5 === 0) await renderCalendar();
    status();
  }, 2 * 60000);
  setInterval(() => { renderWeather(); renderPlaces(); applyTheme(); }, 30 * 60000);
  setTimeout(() => location.reload(), 6 * 3600000); // picks up config changes
}

main();
