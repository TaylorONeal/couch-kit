import test from 'node:test';
import assert from 'node:assert/strict';
import { cardFromLine, cardToLine, cleanFeed, cleanText, cleanUntil } from '../board/cards.js';
import { cardsNow, eventDays, eventNow, isLive, mergeFeed } from '../board/logic.js';
import { onRequestGet as feedGet } from '../functions/api/feed.js';
import { onRequestGet as calendarGet } from '../functions/api/calendar.js';
import { onRequestGet as pushGet, onRequestPost as pushPost } from '../functions/api/push.js';

const TZ = 'America/Chicago';
const KEY = 'sample-push-key-for-tests-only';

const fakeKv = () => {
  const m = new Map();
  return { m, get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, delete: async (k) => { m.delete(k); } };
};
const post = (env, body, key = KEY) => pushPost({
  env,
  request: new Request('https://example.com/api/push', {
    method: 'POST', headers: { authorization: `Bearer ${key}` }, body: typeof body === 'string' ? body : JSON.stringify(body),
  }),
});
const feed = async (env) => (await feedGet({ env, request: new Request('https://example.com/api/feed') })).json();

test('cleanText strips control and direction characters and counts whole characters', () => {
  assert.equal(cleanText(' a\u0000b\n\tc \u202ed', 20), 'a b c d');
  assert.equal(cleanText('\u{1F600}\u{1F600}\u{1F600}', 2), '\u{1F600}\u{1F600}');
  assert.equal(cleanText({}, 5), '');
});

test('cleanUntil takes a day or a moment with an offset, nothing vaguer', () => {
  assert.equal(cleanUntil('2026-12-24'), '2026-12-24');
  assert.equal(cleanUntil('2026-12-24T18:00-06:00'), '2026-12-25T00:00:00.000Z');
  for (const bad of ['2026-02-30', '2026-12-24T18:00', 'tomorrow', '', 5]) assert.equal(cleanUntil(bad), null);
});

test('cleanFeed keeps each card type and drops what it does not know', () => {
  const { data, problems } = cleanFeed({
    _readme: 'ignored',
    cards: [
      { type: 'note', title: 'Soup', text: 'On the stove', html: '<b>no</b>' },
      { type: 'quote', text: 'Slow is smooth.', by: 'Coach Imre' },
      { type: 'list', title: 'Pack', items: ['Boots', '', 'Thermos', 'a', 'b', 'c', 'd'] },
      { type: 'number', title: 'Steps', value: 8412 },
      { type: 'picture', image: 'https://example.com/a.jpg', credit: 'Ida' },
    ],
  });
  assert.deepEqual(problems, []);
  assert.deepEqual(data.cards.map((c) => c.type), ['note', 'quote', 'list', 'number', 'picture']);
  assert.equal(data.cards[0].html, undefined);
  assert.equal(data.cards[2].items.length, 5);
  assert.equal(data.cards[3].value, '8412');
});

test('cleanFeed explains what it refused and never empties a list by mistake', () => {
  const { data, problems } = cleanFeed({
    cards: [{ type: 'video' }, { type: 'picture', image: 'http://example.com/a.jpg' }, { text: 'x', until: 'soon' }],
    webcams: [{ name: 'Pier', url: 'javascript:alert(1)' }],
    todos: 'milk',
    theme: 'snow',
  });
  assert.deepEqual(data, {});
  assert.equal(problems.length, 6);
  assert.match(problems[0], /^cards 1: type must be one of/);
  assert.deepEqual(cleanFeed({ cards: [] }).data, { cards: [] });
  assert.deepEqual(cleanFeed({ cards: null }).clear, ['cards']);
  assert.equal(cleanFeed([]).problems.length, 1);
  assert.equal(cleanFeed(JSON.parse('{"__proto__":{"a":1},"constructor":1}')).problems.length, 1);
});

test('isLive runs a day out at home and a moment out exactly', () => {
  const now = new Date('2026-12-25T03:00:00Z'); // still the 24th in Chicago
  assert.equal(isLive({ until: '2026-12-24' }, now, TZ), true);
  assert.equal(isLive({ until: '2026-12-23' }, now, TZ), false);
  assert.equal(isLive({ until: '2026-12-25T03:00:00.000Z' }, now, TZ), false);
  assert.equal(isLive({}, now, TZ), true);
  assert.equal(isLive({ until: 'junk' }, now, TZ), false);
  assert.equal(isLive(null, now, TZ), false);
});

test('sent cards win while they last, then config cards return', () => {
  const merged = mergeFeed({ cards: [{ text: 'mine' }] }, { cards: [{ text: 'sent', until: '2026-12-24' }] });
  assert.equal(cardsNow(merged, new Date('2026-12-24T18:00:00Z'), TZ)[0].text, 'sent');
  assert.equal(cardsNow(merged, new Date('2026-12-26T18:00:00Z'), TZ)[0].text, 'mine');
  assert.deepEqual(cardsNow({}, new Date(), TZ), []);
});

test('eventNow prefers what starts soon, then what is on, and skips all-day', () => {
  const now = new Date('2026-12-24T18:00:00Z');
  const at = (min, len = 60, extra = {}) => ({ title: 'x', start: now.getTime() + min * 60000, end: now.getTime() + (min + len) * 60000, ...extra });
  assert.equal(eventNow([at(-30), at(25)], now).text, 'In 25 min');
  assert.equal(eventNow([at(90)], now).text, 'In 1 hr 30 min');
  assert.equal(eventNow([at(-30), at(91)], now).when, 'now');
  assert.equal(eventNow([at(-30, 60, { allDay: true }), at(200)], now), null);
  assert.equal(eventNow(undefined, now), null);
});

test('eventDays groups by the day at home', () => {
  const now = new Date('2026-12-24T18:00:00Z');
  const days = eventDays([
    { title: 'a', start: Date.parse('2026-12-24T23:00:00Z') },
    { title: 'b', start: Date.parse('2026-12-25T04:00:00Z') },
    { title: 'c', start: Date.parse('2026-12-25T16:00:00Z') },
  ], now, TZ);
  assert.deepEqual(days.map((d) => [d.label, d.events.length]), [['Today', 2], ['Tomorrow', 1]]);
});

test('push stays off until it is set up safely, and needs its own key', async () => {
  const BOARD_KV = fakeKv();
  assert.equal((await post({}, {})).status, 503);
  assert.equal((await post({ BOARD_PUSH_KEY: KEY }, {})).status, 503);
  assert.equal((await post({ BOARD_KV, BOARD_PUSH_KEY: 'short' }, {}, 'short')).status, 503);
  assert.equal((await post({ BOARD_KV, BOARD_PUSH_KEY: KEY, BOARD_KEY: KEY }, {})).status, 503);
  assert.equal((await post({ BOARD_KV, BOARD_PUSH_KEY: KEY }, { cards: [] }, 'wrong')).status, 401);
  assert.equal((await pushGet({ env: { BOARD_KV, BOARD_PUSH_KEY: KEY }, request: new Request('https://example.com/api/push') })).status, 401);
  assert.equal(BOARD_KV.m.size, 0);
});

test('push saves only the fields sent, feed serves them, null clears them', async () => {
  const env = { BOARD_KV: fakeKv(), BOARD_PUSH_KEY: KEY };
  assert.deepEqual(await feed(env), { enabled: false, live: true });
  await post(env, { todos: [{ text: 'Milk' }] });
  const second = await (await post(env, { cards: [{ text: 'Soup is on' }, { type: 'nope' }] })).json();
  assert.deepEqual(second.saved, ['cards']);
  assert.equal(second.problems.length, 1);
  const out = await feed(env);
  assert.equal(out.enabled, true);
  assert.equal(out.todos[0].text, 'Milk');
  assert.equal(out.cards.length, 1);
  await post(env, { cards: null });
  assert.equal((await feed(env)).cards, undefined);
  assert.equal((await feed(env)).todos.length, 1);
});

test('push gives a forgotten alert an end, and refuses bad bodies', async () => {
  const env = { BOARD_KV: fakeKv(), BOARD_PUSH_KEY: KEY };
  await post(env, { alert: { text: 'Garage door is open' } });
  const { alert } = await feed(env);
  const hours = (Date.parse(alert.until) - Date.now()) / 3600000;
  assert.ok(hours > 11.9 && hours <= 12);
  assert.equal((await post(env, '{nope')).status, 400);
  assert.equal((await post(env, { theme: 'snow' })).status, 400);
  assert.equal((await post(env, `{"_":"${'x'.repeat(70000)}"}`)).status, 413);
});

test('a pushed field wins over the feed address, and survives it failing', async (t) => {
  const env = { BOARD_KV: fakeKv(), BOARD_PUSH_KEY: KEY, BOARD_FEED_URL: 'https://example.com/feed.json' };
  await post(env, { agent: { note: 'Pushed' } });
  const real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = async () => Response.json({ agent: { note: 'From feed' }, todos: ['Eggs'], extra: 1 });
  const out = await feed(env);
  assert.equal(out.agent.note, 'Pushed');
  assert.equal(out.todos[0].text, 'Eggs');
  assert.equal(out.extra, undefined);
  globalThis.fetch = async () => { throw new Error('down'); };
  const down = await feed(env);
  assert.equal(down.error, 'fetch-failed');
  assert.equal(down.agent.note, 'Pushed');
});

test('calendar labels follow the order of the addresses', async (t) => {
  const real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real; });
  const soon = new Date(Date.now() + 3600000).toISOString().replace(/[-:]|\.\d+/g, '');
  globalThis.fetch = async (url) => new Response(`BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:${url}\r\nSUMMARY:x\r\nDTSTART:${soon}\r\nEND:VEVENT\r\nEND:VCALENDAR`);
  const res = await calendarGet({
    env: { CALENDAR_ICS_URL: 'https://example.com/family https://example.com/school', CALENDAR_LABELS: 'Family' },
    request: new Request('https://example.com/api/calendar'),
  });
  const { events } = await res.json();
  assert.deepEqual(events.map((e) => e.label), ['Family', undefined]);
});

test('a card survives the Setup Helper: card to line and back', () => {
  const cards = [
    { type: 'note', title: 'Kitchen', text: 'Stir at seven', from: 'Imani', until: '2027-01-05' },
    { type: 'quote', text: 'Snow is laundry', by: 'Theo', from: 'House Agent' },
    { type: 'list', title: 'Bag', items: ['Skates', 'Thermos'] },
    { type: 'number', title: 'Streak', value: '23', text: 'nights in a row' },
    { type: 'picture', image: 'https://example.com/a.jpg', credit: 'Imani' },
  ];
  assert.deepEqual(cards.map((c) => cardFromLine(cardToLine(c))), cards);
  assert.equal(cardFromLine('note | Hi | https://example.com/?a=b').text, 'https://example.com/?a=b');
  assert.match(cardFromLine('poem | Hi'), /start with one of/);
  assert.match(cardFromLine('picture | Cat | http://example.com/a.jpg'), /https/);
});

test('a pushed station keeps its theme, and a misspelled one is refused with a reason', () => {
  const url = 'https://radio.example.com/live';
  const { data, problems } = cleanFeed({ radio: [{ name: 'Carols', url, theme: 'christmas' }, { name: 'Jazz', url }, { name: 'Oops', url, theme: 'xmas' }] });
  assert.deepEqual(data.radio, [{ name: 'Carols', url, theme: 'christmas' }, { name: 'Jazz', url }]);
  assert.match(problems[0], /^radio 3: theme must be one of/);
});
