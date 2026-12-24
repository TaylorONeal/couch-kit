// Zero-dependency config.json generator for board/setup.html.
import { playlistLink, safeUrl } from './logic.js';
import { MAX_CARDS, cardFromLine, cardToLine, cleanFeed } from './cards.js';

const form = document.getElementById('setup-form');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const copyBtn = document.getElementById('copy-btn');
const downloadBtn = document.getElementById('download-btn');
const cardsProblem = document.getElementById('cards-problem');
const cardsInput = document.getElementById('cards-input');
const playlistsProblem = document.getElementById('playlists-problem');
const playlistsInput = document.getElementById('playlists-input');

// The config.json that was loaded. Settings the form does not show, such as
// your seasons and how many calendar days to list, are carried over from it.
let loaded = {};

function splitLines(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function parsePlaces(text) {
  return splitLines(text).map((line) => {
    const [name, latStr, lonStr, timezone, note] = line.split('|').map((s) => s.trim());
    const lat = Number(latStr);
    const lon = Number(lonStr);
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lon) || !timezone) return null;
    return { name, lat, lon, timezone, ...(note ? { note } : {}) };
  }).filter(Boolean).slice(0, 4);
}

function parseTodos(text) {
  return splitLines(text).map((line) => {
    const done = /^\[x\]\s*/i.test(line);
    const cleaned = line.replace(/^\[[ x]\]\s*/i, '');
    const [task, tag] = cleaned.split('|').map((s) => s.trim());
    return { text: task, done, ...(tag ? { tag } : {}) };
  }).filter((t) => t.text);
}

function parseCountdowns(text) {
  return splitLines(text).map((line) => {
    const [label, date] = line.split('|').map((s) => s.trim());
    return { label, date };
  }).filter((c) => c.label && /^\d{4}-\d{2}-\d{2}$/.test(c.date || ''));
}

function parseRadio(text) {
  return splitLines(text).map((line) => {
    const [name, genre, url] = line.split('|').map((s) => s.trim());
    const cleanUrl = safeUrl(url);
    return cleanUrl && name ? { name, genre: genre || 'Live', url: cleanUrl } : null;
  }).filter(Boolean);
}

function parseWebcams(text) {
  return splitLines(text).map((line) => {
    const [name, place, url, stillUrl] = line.split('|').map((s) => s.trim());
    const cleanUrl = safeUrl(url);
    const still = safeUrl(stillUrl);
    return cleanUrl && name ? { name, place: place || 'Live', url: cleanUrl, ...(still ? { still } : {}) } : null;
  }).filter(Boolean);
}

// A card that cannot be used is named under the box, not dropped in silence.
function parseCards(text) {
  const cards = [];
  const problems = [];
  splitLines(text).forEach((line, i) => {
    const card = cardFromLine(line);
    if (typeof card === 'string') problems.push(`Card ${i + 1}: ${card}.`);
    else cards.push(card);
  });
  if (cards.length > MAX_CARDS) problems.push(`Only the first ${MAX_CARDS} cards are kept.`);
  cardsProblem.textContent = problems.join(' ');
  cardsInput.setAttribute('aria-invalid', String(problems.length > 0));
  return cards.slice(0, MAX_CARDS);
}

// A playlist whose link cannot be used keeps its name, and the reason shows under the box.
function parsePlaylists(text) {
  const problems = [];
  const lists = splitLines(text).map((line) => {
    const parts = line.split('|').map((s) => s.trim());
    const name = parts.shift();
    if (!name) return null;
    // The icon may be left out, so a link in second place still counts.
    const kind = /^https?:/i.test(parts[0] || '') ? '' : parts.shift();
    const [link, first] = parts;
    const read = link ? playlistLink(link, first) : {};
    if (read.problem) problems.push(`${name}: ${read.problem}.`);
    return { name, kind: kind || 'music', ...(read.url ? { url: read.url } : {}) };
  }).filter(Boolean);
  if (lists.length > 8) problems.push('Only the first 8 channels are kept.');
  playlistsProblem.textContent = problems.join(' ');
  playlistsInput.setAttribute('aria-invalid', String(problems.length > 0));
  return lists.slice(0, 8);
}

function buildConfig() {
  const data = new FormData(form);
  const lat = Number(data.get('homeLat'));
  const lon = Number(data.get('homeLon'));
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error('Latitude and longitude must be numbers.');
  }

  const brandName = String(data.get('brandName') || '').trim();
  const brandMark = String(data.get('brandMark') || '').trim().toUpperCase().slice(0, 3);
  const agentName = String(data.get('agentName') || '').trim();
  const agentNote = String(data.get('agentNote') || '').trim();

  return {
    ...loaded,
    _readme: 'Generated with Couch Kit Setup Helper. See docs/07-home-board.md.',
    brand: {
      name: brandName,
      mark: brandMark,
      greeting: true,
    },
    home: {
      name: String(data.get('homeName') || '').trim(),
      lat,
      lon,
      timezone: String(data.get('homeTz') || '').trim() || 'America/Chicago',
    },
    units: data.get('units') === 'celsius' ? 'celsius' : 'fahrenheit',
    clock: data.get('clock') === '24h' ? '24h' : '12h',
    theme: String(data.get('theme') || 'auto'),
    seasons: Array.isArray(loaded.seasons) ? loaded.seasons : [
      { from: '12-01', to: '12-31', theme: 'snow' },
      { from: '01-01', to: '02-28', theme: 'ember' },
      { from: '03-01', to: '04-30', theme: 'aurora' },
      { from: '06-01', to: '08-31', theme: 'beach' },
      { from: '10-20', to: '10-31', theme: 'tape' },
    ],
    fallbackTheme: loaded.fallbackTheme || 'quiet',
    places: parsePlaces(data.get('places')),
    countdowns: parseCountdowns(data.get('countdowns')),
    todos: parseTodos(data.get('todos')),
    agent: {
      enabled: Boolean(agentNote),
      name: agentName || 'House Agent',
      note: agentNote,
    },
    cards: parseCards(data.get('cards')),
    radio: parseRadio(data.get('radio')),
    webcams: parseWebcams(data.get('webcams')),
    playlists: parsePlaylists(data.get('playlists')),
    calendar: {
      enabled: true,
      days: 7,
      show: 4,
      ...loaded.calendar,
    },
    drift: loaded.drift !== false,
  };
}

function renderJson(announce = '') {
  try {
    const cfg = buildConfig();
    const jsonText = JSON.stringify(cfg, null, 2) + '\n';
    output.textContent = jsonText;
    if (announce) statusEl.textContent = announce;
    return jsonText;
  } catch (err) {
    statusEl.textContent = err.message;
    return null;
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!form.checkValidity()) {
    const firstBad = form.querySelector(':invalid');
    if (firstBad) firstBad.focus();
    statusEl.textContent = 'Please check the highlighted required fields.';
    return;
  }
  renderJson('Generated valid config.json. Ready to copy or download.');
});

copyBtn.addEventListener('click', async () => {
  const jsonText = renderJson();
  if (!jsonText) return;
  try {
    await navigator.clipboard.writeText(jsonText);
    statusEl.textContent = 'Copied config.json to your clipboard.';
  } catch {
    statusEl.textContent = 'Select and copy the text in the box below.';
  }
});

cardsInput.addEventListener('change', () => renderJson());
playlistsInput.addEventListener('change', () => renderJson());

downloadBtn.addEventListener('click', () => {
  const jsonText = renderJson();
  if (!jsonText) return;
  const blob = new Blob([jsonText], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'config.json';
  a.click();
  URL.revokeObjectURL(url);
  statusEl.textContent = 'Downloaded config.json.';
});

// Load the current config.json if available so editing starts from the user's values.
fetch('config.json', { cache: 'no-store' })
  .then((res) => (res.ok ? res.json() : null))
  .then((cfg) => {
    if (!cfg) { renderJson(); return; }
    loaded = cfg;
    if (cfg.brand?.name) document.getElementById('brand-name').value = cfg.brand.name;
    if (cfg.brand?.mark) document.getElementById('brand-mark').value = cfg.brand.mark;
    if (cfg.home?.name) document.getElementById('home-name').value = cfg.home.name;
    if (cfg.home?.timezone) document.getElementById('home-tz').value = cfg.home.timezone;
    if (cfg.home?.lat !== undefined) document.getElementById('home-lat').value = String(cfg.home.lat);
    if (cfg.home?.lon !== undefined) document.getElementById('home-lon').value = String(cfg.home.lon);
    if (cfg.units === 'celsius' || cfg.units === 'fahrenheit') {
      const radio = form.querySelector(`input[name="units"][value="${cfg.units}"]`);
      if (radio) radio.checked = true;
    }
    if (cfg.clock === '12h' || cfg.clock === '24h') {
      const radio = form.querySelector(`input[name="clock"][value="${cfg.clock}"]`);
      if (radio) radio.checked = true;
    }
    if (cfg.theme) document.getElementById('theme').value = cfg.theme;
    if (Array.isArray(cfg.places)) {
      document.getElementById('places-input').value = cfg.places
        .map((p) => `${p.name} | ${p.lat} | ${p.lon} | ${p.timezone}${p.note ? ` | ${p.note}` : ''}`)
        .join('\n');
    }
    if (cfg.agent?.name) document.getElementById('agent-name').value = cfg.agent.name;
    if (cfg.agent?.note) document.getElementById('agent-note').value = cfg.agent.note;
    if (Array.isArray(cfg.todos) && cfg.todos.length) {
      document.getElementById('todos-input').value = cfg.todos
        .map((t) => `${t.done ? '[x] ' : ''}${t.text}${t.tag ? ` | ${t.tag}` : ''}`)
        .join('\n');
    }
    if (Array.isArray(cfg.cards)) {
      cardsInput.value = (cleanFeed({ cards: cfg.cards }).data.cards || []).map(cardToLine).join('\n');
    }
    if (Array.isArray(cfg.countdowns) && cfg.countdowns.length) {
      document.getElementById('countdowns-input').value = cfg.countdowns
        .map((c) => `${c.label} | ${c.date}`)
        .join('\n');
    }
    if (Array.isArray(cfg.radio) && cfg.radio.length) {
      document.getElementById('radio-input').value = cfg.radio
        .map((r) => `${r.name} | ${r.genre || 'Live'} | ${r.url}`)
        .join('\n');
    }
    if (Array.isArray(cfg.webcams) && cfg.webcams.length) {
      document.getElementById('webcams-input').value = cfg.webcams
        .map((w) => `${w.name} | ${w.place || 'Live'} | ${w.url}${w.still ? ` | ${w.still}` : ''}`)
        .join('\n');
    }
    if (Array.isArray(cfg.playlists) && cfg.playlists.length) {
      document.getElementById('playlists-input').value = cfg.playlists
        .map((p) => `${p.name} | ${p.kind || 'music'}${p.url ? ` | ${p.url}` : ''}`)
        .join('\n');
    }
    renderJson();
  })
  .catch(() => renderJson());
