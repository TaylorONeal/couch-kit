// Rules for anything that reaches the board from outside: a live feed, or an
// agent's push. Used by the Cloudflare Functions, the setup page and the tests.
// Nothing here touches the network or the page. Unknown fields are dropped.
import { THEMES, safeUrl } from './logic.js';

export const CARD_TYPES = ['note', 'quote', 'list', 'number', 'picture'];
export const MAX_CARDS = 6;

// Every field a feed or a push may set, and the most items a list may hold.
export const FIELDS = {
  todos: 10, agent: 1, cards: MAX_CARDS, alert: 1, countdowns: 6, radio: 6, webcams: 12,
};

// Plain text only: no control or direction-changing characters, one line, bounded length.
export function cleanText(value, max) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  const text = String(value)
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')
    .replace(/[\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(text).slice(0, max).join('');
}

// "2026-12-24" lasts through that day at home. "2026-12-24T18:00-06:00" ends at
// that moment, and needs its offset so it means the same thing everywhere.
export function cleanUntil(value) {
  const text = cleanText(value, 40);
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (day) {
    const d = new Date(Date.UTC(+day[1], +day[2] - 1, +day[3]));
    return d.toISOString().slice(0, 10) === text ? text : null;
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/.test(text)) return null;
  const ms = Date.parse(text);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== null && v !== undefined));

// Each cleaner returns the clean item, or a sentence saying what is wrong with it.
function cleanCard(card) {
  if (!isObject(card)) return 'must be an object';
  const type = card.type === undefined ? 'note' : card.type;
  if (!CARD_TYPES.includes(type)) return `type must be one of ${CARD_TYPES.join(', ')}`;
  const out = { type, title: cleanText(card.title, 48), from: cleanText(card.from, 24) };
  if (card.until !== undefined && card.until !== null) {
    out.until = cleanUntil(card.until);
    if (!out.until) return 'until must be YYYY-MM-DD, or a date and time with an offset';
  }
  if (type === 'note' || type === 'quote') {
    out.text = cleanText(card.text, 220);
    if (!out.text) return `a ${type} needs text`;
    if (type === 'quote') out.by = cleanText(card.by, 48);
  } else if (type === 'list') {
    out.items = (Array.isArray(card.items) ? card.items : []).map((i) => cleanText(i, 64)).filter(Boolean).slice(0, 5);
    if (!out.items.length) return 'a list needs items';
  } else if (type === 'number') {
    out.value = cleanText(card.value, 10);
    out.text = cleanText(card.text, 90);
    if (!out.value) return 'a number needs a value';
  } else {
    out.image = safeUrl(card.image);
    out.text = cleanText(card.text, 120);
    out.credit = cleanText(card.credit, 60);
    if (!out.image) return 'a picture needs an https image address';
  }
  return compact(out);
}

function cleanTodo(todo) {
  const item = isObject(todo) ? todo : { text: todo };
  const text = cleanText(item.text, 90);
  if (!text) return 'needs text';
  return { text, done: item.done === true, tag: cleanText(item.tag, 18) };
}

function cleanCountdown(c) {
  const label = cleanText(c?.label, 40);
  const date = cleanUntil(c?.date);
  if (!label || !date || date.length !== 10) return 'needs a label and a date as YYYY-MM-DD';
  return { label, date };
}

const cleanLink = (extra) => (item) => {
  const name = cleanText(item?.name, 40);
  const url = safeUrl(item?.url);
  if (!name || !url) return 'needs a name and an https url';
  return compact({ name, [extra]: cleanText(item[extra], 40), url, still: safeUrl(item.still) });
};

// A station may belong to a theme. A misspelled one would hide it for good, so say so.
function cleanStation(item) {
  const out = cleanLink('genre')(item);
  if (typeof out === 'string' || !item.theme) return out;
  if (!THEMES.includes(item.theme)) return `theme must be one of ${THEMES.join(', ')}`;
  return { ...out, theme: item.theme };
}

function cleanAgent(agent) {
  if (!isObject(agent)) return 'must be an object';
  const out = compact({ name: cleanText(agent.name, 32), note: cleanText(agent.note, 220) });
  if (typeof agent.enabled === 'boolean') out.enabled = agent.enabled;
  return Object.keys(out).length ? out : 'needs a note';
}

function cleanAlert(alert) {
  if (!isObject(alert)) return 'must be an object';
  const text = cleanText(alert.text, 90);
  if (!text) return 'needs text';
  const out = { text, detail: cleanText(alert.detail, 140), urgent: alert.urgent === true };
  if (alert.until !== undefined && alert.until !== null) {
    out.until = cleanUntil(alert.until);
    if (!out.until) return 'until must be YYYY-MM-DD, or a date and time with an offset';
  }
  return compact(out);
}

const CLEANERS = {
  todos: cleanTodo,
  agent: cleanAgent,
  cards: cleanCard,
  alert: cleanAlert,
  countdowns: cleanCountdown,
  radio: cleanStation,
  webcams: cleanLink('place'),
};

// Clean a whole payload. Returns { data, clear, problems }:
//   data      only the known fields that were given and usable
//   clear     fields sent as null, which means "go back to config.json"
//   problems  plain sentences, so whoever sent it can fix it
export function cleanFeed(payload) {
  const data = {};
  const clear = [];
  const problems = [];
  if (!isObject(payload)) return { data, clear, problems: ['Send a JSON object.'] };
  for (const key of Object.keys(payload)) {
    if (key.startsWith('_')) continue; // room for a "_readme"
    if (!Object.hasOwn(FIELDS, key)) {
      problems.push(`${cleanText(key, 24)}: not a field the board knows`);
      continue;
    }
    const value = payload[key];
    if (value === null) { clear.push(key); continue; }
    if (FIELDS[key] === 1) {
      const item = CLEANERS[key](value);
      if (typeof item === 'string') problems.push(`${key}: ${item}`);
      else data[key] = item;
      continue;
    }
    if (!Array.isArray(value)) { problems.push(`${key}: must be a list`); continue; }
    if (value.length > FIELDS[key]) problems.push(`${key}: only the first ${FIELDS[key]} are kept`);
    const items = [];
    value.slice(0, FIELDS[key]).forEach((raw, i) => {
      const item = CLEANERS[key](raw);
      if (typeof item === 'string') problems.push(`${key} ${i + 1}: ${item}`);
      else items.push(item);
    });
    // A list where nothing was usable is a mistake, not a request to empty it.
    if (items.length || !value.length) data[key] = items;
  }
  return { data, clear, problems };
}

// The Setup Helper writes one card per line:
//   type | title | main part | second part | from=... | until=...
// The main part is the text, the list items split by semicolons, the number,
// or the picture address. The second part is who said or sent it, or the
// words under a number or picture.
const SECOND = { note: 'from', quote: 'by', list: 'from', number: 'text', picture: 'text' };
const MAIN = { note: 'text', quote: 'text', list: 'items', number: 'value', picture: 'image' };

export function cardFromLine(line) {
  const parts = [];
  const card = {};
  for (const part of String(line).split('|').map((s) => s.trim())) {
    const extra = /^(from|until|credit)=(.*)$/i.exec(part);
    if (extra) card[extra[1].toLowerCase()] = extra[2].trim();
    else parts.push(part);
  }
  const type = (parts[0] || '').toLowerCase();
  if (!CARD_TYPES.includes(type)) return `start with one of ${CARD_TYPES.join(', ')}`;
  const [, title, main, second] = parts;
  if (second) card[SECOND[type]] = second;
  return cleanCard({ ...card, type, title, [MAIN[type]]: type === 'list' ? (main || '').split(';') : main });
}

export function cardToLine(card) {
  const plain = (v) => String(v ?? '').replace(/\s*\|\s*/g, ' / ');
  const main = card.type === 'list' ? card.items.map((i) => i.replace(/;/g, ',')).join('; ') : card[MAIN[card.type]];
  const parts = [card.type, card.title, main, card[SECOND[card.type]]].map(plain);
  while (!parts.at(-1)) parts.pop();
  for (const key of ['from', 'credit', 'until']) {
    if (card[key] && SECOND[card.type] !== key) parts.push(`${key}=${plain(card[key])}`);
  }
  return parts.join(' | ');
}
