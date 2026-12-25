// Zero-dependency config.json generator for board/setup.html.
import { MAX_PLACES, isZone } from './places.js';
import { THEMES, playlistLink, safeUrl } from './logic.js';
import { MAX_CARDS, cardFromLine, cardToLine, cleanFeed } from './cards.js';

const form = document.getElementById('setup-form');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const copyBtn = document.getElementById('copy-btn');
const downloadBtn = document.getElementById('download-btn');
const cardsProblem = document.getElementById('cards-problem');
const cardsInput = document.getElementById('cards-input');
const radioProblem = document.getElementById('radio-problem');
const radioInput = document.getElementById('radio-input');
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

// ---------- the ordered list of places ----------
const placesList = document.getElementById('places-list');
const placesProblem = document.getElementById('places-problem');
const addPlace = document.getElementById('add-place');
const FIXED = {
  home: { title: 'Home', hint: 'The city you filled in above.' },
  device: { title: 'This TV', hint: 'Only for a TV that is not at home, like one in a cabin. Leave it blank otherwise.' },
  vpn: { title: 'VPN', hint: 'Found by itself. It shows up when your connection comes out far from home, so a trip can look like a VPN too.' },
};
let rowCount = 0;

function make(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function placeField(row, key, label, value, props = {}) {
  const id = `place-${row.dataset.row}-${key}`;
  const input = make('input', { id, type: 'text', value: value ?? '', autocomplete: 'off', ...props });
  input.dataset.key = key;
  return make('div', { className: 'field' }, make('label', { htmlFor: id, textContent: label }), input);
}

function addRow(p) {
  const kind = FIXED[p.kind] ? p.kind : 'place';
  const row = make('li', { className: 'place-row' });
  row.dataset.kind = kind;
  row.dataset.row = String(rowCount += 1);
  const title = make('strong', { className: 'place-title', textContent: FIXED[kind]?.title || p.name || 'New place' });
  const use = (key, label) => {
    const box = make('input', { type: 'checkbox', checked: kind === 'vpn' ? p[key] === true : p[key] !== false });
    box.dataset.key = key;
    return make('label', { className: 'radio-item' }, box, label);
  };
  const button = (label, act) => {
    const b = make('button', { type: 'button', className: 'btn-secondary btn-small', textContent: label });
    b.setAttribute('aria-label', `${label}: ${title.textContent}`);
    b.addEventListener('click', act);
    return b;
  };
  const move = (step) => (e) => {
    const other = step < 0 ? row.previousElementSibling : row.nextElementSibling;
    if (!other) return;
    if (step < 0) other.before(row); else other.after(row);
    e.currentTarget.focus();
    renderJson(`${title.textContent} is now number ${[...placesList.children].indexOf(row) + 1}.`);
  };
  const uses = make('div', { className: 'place-actions' }, use('weather', 'Weather'), use('alerts', 'Alerts'));
  const actions = make('div', { className: 'place-actions' }, button('Up', move(-1)), button('Down', move(1)));
  if (kind === 'place') {
    actions.append(button('Remove', () => { row.remove(); addPlace.focus(); renderJson(`${title.textContent} removed.`); }));
  }
  row.append(make('div', { className: 'place-top' }, title, uses, actions));
  if (FIXED[kind]) row.append(make('span', { className: 'hint', textContent: FIXED[kind].hint }));
  if (kind === 'place' || kind === 'device') {
    const plain = { autocapitalize: 'none', spellcheck: false };
    const name = placeField(row, 'name', 'City', p.name);
    if (kind === 'place') name.querySelector('input').addEventListener('input', (e) => { title.textContent = e.target.value.trim() || 'New place'; });
    const fields = make('div', { className: 'row place-fields' }, name,
      placeField(row, 'lat', 'Latitude', p.lat, { ...plain, inputMode: 'decimal' }),
      placeField(row, 'lon', 'Longitude', p.lon, { ...plain, inputMode: 'decimal' }),
      placeField(row, 'timezone', 'Time zone', p.timezone, plain),
      placeField(row, 'note', 'Short note (optional)', p.note));
    // Folded once filled in, so the list stays short enough to put in order.
    row.append(make('details', { open: kind === 'place' && !p.timezone }, make('summary', { textContent: kind === 'place' ? 'Edit place' : 'Set where this TV is' }), fields));
  }
  placesList.append(row);
  return row;
}

// Fills the list from a config, older ones with `places` included.
function showPlaces(cfg) {
  const list = Array.isArray(cfg.locations) ? cfg.locations.filter((p) => p && typeof p === 'object') : [{ kind: 'home' }, ...(cfg.places || [])];
  if (!list.some((p) => p.kind === 'home')) list.unshift({ kind: 'home' });
  for (const kind of ['device', 'vpn']) if (!list.some((p) => p.kind === kind)) list.push({ kind });
  placesList.replaceChildren();
  list.forEach(addRow);
}

function parsePlaces() {
  const problems = [];
  const out = [];
  for (const row of placesList.children) {
    const get = (key) => row.querySelector(`[data-key="${key}"]`);
    const uses = { weather: get('weather').checked, alerts: get('alerts').checked };
    const kind = row.dataset.kind;
    if (kind === 'home' || kind === 'vpn') { out.push({ kind, ...uses }); continue; }
    const v = Object.fromEntries(['name', 'lat', 'lon', 'timezone', 'note'].map((k) => [k, get(k).value.trim()]));
    if (!v.name && !v.lat && !v.lon && !v.timezone) continue; // a blank row is not a mistake
    const label = v.name || row.querySelector('.place-title').textContent;
    const inRange = (x, max) => x !== '' && Math.abs(Number(x)) <= max;
    const bad = { lat: !inRange(v.lat, 90), lon: !inRange(v.lon, 180), timezone: !isZone(v.timezone) };
    for (const key of Object.keys(bad)) get(key).setAttribute('aria-invalid', String(bad[key]));
    if (bad.lat || bad.lon) problems.push(`${label} needs a latitude and longitude.`);
    if (bad.timezone) problems.push(`${label} needs a time zone like Europe/Lisbon.`);
    if (bad.lat || bad.lon || bad.timezone) { row.querySelector('details').open = true; continue; }
    out.push({ kind, name: v.name || 'This TV', lat: Number(v.lat), lon: Number(v.lon), timezone: v.timezone, ...(v.note ? { note: v.note } : {}), ...uses });
  }
  addPlace.disabled = placesList.children.length >= MAX_PLACES;
  placesProblem.textContent = problems.join(' ');
  return out;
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

// A station with a theme the board does not know would never show, so it says why instead.
function parseRadio(text) {
  const problems = [];
  const stations = splitLines(text).map((line) => {
    const [name, genre, url, themeText] = line.split('|').map((s) => s.trim());
    const cleanUrl = safeUrl(url);
    if (!cleanUrl || !name) return null;
    const theme = (themeText || '').toLowerCase();
    const known = THEMES.includes(theme);
    if (theme && !known) problems.push(`${name}: ${themeText} is not a theme, so it shows all year.`);
    return { name, genre: genre || 'Live', url: cleanUrl, ...(known ? { theme } : {}) };
  }).filter(Boolean);
  radioProblem.textContent = problems.join(' ');
  radioInput.setAttribute('aria-invalid', String(problems.length > 0));
  return stations;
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

  const { places: _older, ...kept } = loaded; // replaced by `locations`

  return {
    ...kept,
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
    locations: parsePlaces(),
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
placesList.addEventListener('change', () => renderJson());
addPlace.addEventListener('click', () => {
  addRow({ kind: 'place' }).querySelector('input[type="text"]').focus();
  renderJson();
});
playlistsInput.addEventListener('change', () => renderJson());
radioInput.addEventListener('change', () => renderJson());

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
    if (!cfg) { showPlaces({}); renderJson(); return; }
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
    showPlaces(cfg);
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
        .map((r) => `${r.name} | ${r.genre || 'Live'} | ${r.url}${r.theme ? ` | ${r.theme}` : ''}`)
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
  .catch(() => { if (!placesList.children.length) showPlaces({}); renderJson(); });
