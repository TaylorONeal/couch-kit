import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  THEMES,
  pickTheme,
  wxKind,
  weatherStory,
  daysUntil,
  countdownText,
  greeting,
  safeUrl,
  stationsFor,
  sortTodos,
  mergeFeed,
  zoneOffset,
  placeClock,
  zoneNote,
  camsFor,
  camStill,
  playlistLink,
  channels,
  playlistHref,
  headline,
  turningCards,
} from '../board/logic.js';
import { onRequestGet as feedGet } from '../functions/api/feed.js';

const cfg = {
  theme: 'auto', fallbackTheme: 'quiet', home: { timezone: 'America/Chicago' },
  seasons: [
    { from: '12-20', to: '01-05', theme: 'snow' },
    { from: '03-01', to: '04-30', theme: 'aurora' },
    { from: '06-01', to: '08-31', theme: 'beach' },
  ],
};

test('auto theme follows seasons, including one that wraps the new year', () => {
  assert.equal(pickTheme(cfg, new Date('2026-12-25T18:00:00Z')), 'snow');
  assert.equal(pickTheme(cfg, new Date('2027-01-03T18:00:00Z')), 'snow');
  assert.equal(pickTheme(cfg, new Date('2027-03-15T18:00:00Z')), 'aurora');
  assert.equal(pickTheme(cfg, new Date('2027-07-04T18:00:00Z')), 'beach');
  assert.equal(pickTheme(cfg, new Date('2027-05-10T18:00:00Z')), 'quiet');
});

test('season edges use the home time zone', () => {
  // 03:00 UTC on Dec 20 is still Dec 19 in Chicago.
  assert.equal(pickTheme(cfg, new Date('2026-12-20T03:00:00Z')), 'quiet');
});

test('explicit, new, and unknown themes', () => {
  assert.equal(pickTheme({ ...cfg, theme: 'terminal' }), 'terminal');
  assert.equal(pickTheme({ ...cfg, theme: 'arcade' }), 'arcade');
  assert.equal(pickTheme({ ...cfg, theme: 'vinyl' }), 'vinyl');
  assert.equal(pickTheme({ ...cfg, theme: 'disco' }), 'quiet');
  assert.equal(THEMES.length, 10);
});

test('a station with a theme shows only while that theme is on, and leads then', () => {
  const list = [{ name: 'Calm' }, { name: 'Carols', theme: 'christmas' }, { name: 'Jazz' }, null];
  const names = (theme) => stationsFor(list, theme).map((s) => s.name);
  assert.deepEqual(names('christmas'), ['Carols', 'Calm', 'Jazz']);
  assert.deepEqual(names('snow'), ['Calm', 'Jazz']);
  assert.deepEqual(stationsFor(undefined, 'snow'), []);
});

test('the sample board plays no Christmas station until the theme is chosen, in December too', () => {
  const sample = JSON.parse(readFileSync(new URL('../board/config.json', import.meta.url), 'utf8'));
  const on = (config) => stationsFor(sample.radio, pickTheme(config, new Date('2026-12-24T18:00:00Z')));
  assert.ok(on(sample).length > 0 && on(sample).every((s) => !/christmas/i.test(`${s.name} ${s.genre}`)));
  assert.equal(on({ ...sample, theme: 'christmas' })[0].theme, 'christmas');
});

test('safeUrl allows only https URLs', () => {
  assert.equal(safeUrl('https://ice1.somafm.com/groovesalad-128-mp3'), 'https://ice1.somafm.com/groovesalad-128-mp3');
  assert.equal(safeUrl('javascript:alert(1)'), null);
  assert.equal(safeUrl('http://insecure.example.com/stream'), null);
  assert.equal(safeUrl(''), null);
});

test('sortTodos puts open tasks first, drops blanks, and caps length', () => {
  const out = sortTodos([
    { text: 'Done task', done: true, tag: 'Home' },
    { text: '   ', done: false },
    'Plain string task',
    { text: 'Urgent task', done: false, tag: 'TV' },
  ], 2);
  assert.deepEqual(out, [
    { text: 'Plain string task', done: false, tag: '' },
    { text: 'Urgent task', done: false, tag: 'TV' },
  ]);
});

test('mergeFeed overlays live to-dos and agent note without dropping static fields', () => {
  const base = {
    brand: { name: 'Maple House' },
    todos: [{ text: 'Old', done: false }],
    agent: { enabled: true, name: 'House Agent', note: 'Old note' },
  };
  const merged = mergeFeed(base, {
    todos: [{ text: 'Fresh from agent', done: false }],
    agent: { note: 'Updated note' },
  });
  assert.equal(merged.brand.name, 'Maple House');
  assert.equal(merged.todos[0].text, 'Fresh from agent');
  assert.equal(merged.agent.name, 'House Agent');
  assert.equal(merged.agent.note, 'Updated note');
});

test('feed function enforces BOARD_KEY and degrades cleanly without BOARD_FEED_URL', async () => {
  const locked = await feedGet({
    request: new Request('https://example.com/api/feed'),
    env: { BOARD_KEY: 'secret-phrase' },
  });
  assert.equal(locked.status, 401);

  const disabled = await feedGet({
    request: new Request('https://example.com/api/feed', { headers: { 'x-board-key': 'secret-phrase' } }),
    env: { BOARD_KEY: 'secret-phrase' },
  });
  assert.equal(disabled.status, 200);
  assert.deepEqual(await disabled.json(), { enabled: false });

  const badUrl = await feedGet({
    request: new Request('https://example.com/api/feed'),
    env: { BOARD_FEED_URL: 'http://not-https.example.com/feed.json' },
  });
  assert.equal((await badUrl.json()).error, 'invalid-url');
});

test('private sources without BOARD_KEY stay readable but log one warning per source', async () => {
  const { openSources, warnIfOpen } = await import('../lib/http.js');
  assert.deepEqual(openSources({ CALENDAR_ICS_URL: 'https://cal.example.com/private', BOARD_FEED_URL: ' ', BOARD_KV: {} }), ['CALENDAR_ICS_URL', 'BOARD_KV']);
  assert.deepEqual(openSources({ CALENDAR_ICS_URL: 'https://cal.example.com/private', BOARD_KEY: 'k' }), []);
  assert.deepEqual(openSources({}), []);

  const logged = [];
  const log = (m) => logged.push(m);
  const seen = new Set();
  assert.equal(warnIfOpen({ BOARD_FEED_URL: 'https://feed.example.com/x.json' }, log, seen), true);
  assert.equal(warnIfOpen({ BOARD_FEED_URL: 'https://feed.example.com/x.json' }, log, seen), false);
  assert.equal(warnIfOpen({ BOARD_FEED_URL: 'https://feed.example.com/x.json', BOARD_KEY: 'k' }, log, seen), false);
  assert.equal(logged.length, 1);
  assert.match(logged[0], /BOARD_FEED_URL is set but BOARD_KEY is not/);
  assert.doesNotMatch(logged[0], /feed\.example\.com/);

  const open = await feedGet({ request: new Request('https://example.com/api/feed'), env: { BOARD_FEED_URL: 'http://not-https.example.com/feed.json' } });
  assert.equal(open.status, 200);
});

test('weather codes', () => {
  assert.equal(wxKind(0, true).kind, 'sun');
  assert.equal(wxKind(0, false).kind, 'moon');
  assert.equal(wxKind(73).kind, 'snow');
  assert.equal(wxKind(95).kind, 'storm');
});

test('weather story names the first wet hour', () => {
  const t0 = Date.UTC(2027, 0, 1, 0);
  const hours = Array.from({ length: 12 }, (_, i) => ({ time: new Date(t0 + i * 3600000), temp: 50 + i, rain: i === 4 ? 70 : 10, code: i === 4 ? 61 : 2 }));
  assert.equal(weatherStory(hours, { timeZone: 'UTC' }), 'Rain likely around 4 AM. Between 50\u00b0 and 61\u00b0.');
  const dry = hours.map((h) => ({ ...h, rain: 0, code: 1, temp: 20 }));
  assert.equal(weatherStory(dry, { timeZone: 'UTC' }), 'Dry for the next 12 hours. Down to 20\u00b0, so bundle up.');
});

test('countdowns and greetings', () => {
  const now = new Date('2027-03-10T15:00:00Z');
  assert.equal(daysUntil('2027-03-15', now, 'America/Chicago'), 5);
  assert.equal(countdownText(0), 'Today');
  assert.equal(countdownText(1), 'Tomorrow');
  assert.equal(countdownText(-2), null);
  assert.equal(greeting(8), 'Good morning');
  assert.equal(greeting(23), 'Good night');
});

test('a place shows its own time and date, and how far it is from home', () => {
  const at = new Date('2026-12-13T00:40:00Z');
  const home = 'America/Chicago';
  assert.deepEqual(placeClock(at, 'Asia/Tokyo', home), {
    time: '9:40 AM', date: 'Sunday, December 13', day: 'Sun', fromHome: '15 hr ahead of',
  });
  assert.equal(placeClock(at, 'America/Los_Angeles', home).fromHome, '2 hr behind');
  assert.equal(placeClock(at, 'America/Los_Angeles', home).day, '');
  assert.equal(placeClock(at, 'Asia/Kolkata', home).fromHome, '11 hr 30 min ahead of');
  assert.equal(placeClock(at, 'America/Menominee', home).fromHome, 'Same time as');
  assert.equal(placeClock(at, 'Asia/Tokyo', home, '24h').time, '09:40');
});

test('zone offsets follow daylight saving', () => {
  assert.equal(zoneOffset(new Date('2026-12-12T12:00:00Z'), 'America/Chicago'), -360);
  assert.equal(zoneOffset(new Date('2026-07-12T12:00:00Z'), 'America/Chicago'), -300);
});

test('a TV clock that disagrees with home gets a note, one that agrees does not', () => {
  const at = new Date('2026-12-13T00:40:00Z');
  assert.equal(zoneNote(at, 'America/Chicago', 'Europe/Lisbon', 'Duluth'), 'Duluth time. This TV is set to 12:40 AM (VPN or travel?)');
  assert.equal(zoneNote(at, 'America/Chicago', 'America/Menominee', 'Duluth'), null);
  assert.equal(zoneNote(at, 'America/Chicago', undefined, 'Duluth'), null);
});

test('webcams join a place by name, https only', () => {
  const cams = [
    { name: 'Tram', place: ' lisbon ', url: 'https://example.com/tram' },
    { name: 'Old', place: 'Lisbon', url: 'http://example.com/old' },
    { name: 'Harbor', place: 'Lake Superior', url: 'https://example.com/harbor' },
  ];
  assert.deepEqual(camsFor(cams, 'Lisbon'), [{ name: 'Tram', url: 'https://example.com/tram' }]);
  assert.deepEqual(camsFor(cams, ''), []);
  assert.deepEqual(camsFor(undefined, 'Lisbon'), []);
});

test('only a YouTube video link has a still picture', () => {
  const still = 'https://i.ytimg.com/vi/abcdefghijk/hqdefault_live.jpg';
  assert.equal(camStill('https://www.youtube.com/watch?v=abcdefghijk&t=5'), still);
  assert.equal(camStill('https://youtu.be/abcdefghijk'), still);
  assert.equal(camStill('https://www.youtube.com/live/abcdefghijk'), still);
  assert.equal(camStill('https://www.youtube.com/results?search_query=lisbon+live+cam'), null);
  assert.equal(camStill('https://example.com/watch?v=abcdefghijk'), null);
  assert.equal(camStill('http://youtu.be/abcdefghijk'), null);
});

test('a playlist link is rebuilt from its ids, without the share tracking', () => {
  const list = 'PLsample-sample-sample';
  assert.deepEqual(playlistLink(`https://youtube.com/playlist?list=${list}&si=trackme`), { url: `https://www.youtube.com/playlist?list=${list}` });
  const watch = { url: `https://www.youtube.com/watch?v=abcdefghijk&list=${list}` };
  assert.deepEqual(playlistLink(`https://www.youtube.com/watch?v=abcdefghijk&list=${list}&index=4`), watch);
  assert.deepEqual(playlistLink(`https://youtu.be/abcdefghijk?list=${list}`), watch);
  assert.deepEqual(playlistLink(`https://youtube.com/playlist?list=${list}`, 'https://youtu.be/abcdefghijk?si=x'), watch);
});

test('a link that cannot play a playlist says why', () => {
  assert.match(playlistLink('https://youtu.be/abcdefghijk').problem, /one video/);
  assert.match(playlistLink('https://www.youtube.com/playlist?list=WL').problem, /Watch later/);
  assert.match(playlistLink('https://example.com/playlist?list=PLsample-sample-sample').problem, /not a YouTube/);
  assert.match(playlistLink('http://www.youtube.com/playlist?list=PLsample-sample-sample').problem, /not a YouTube/);
  assert.match(playlistLink('https://www.youtube.com/playlist?list=PLsample;end;S.x=1').problem, /playlist itself/);
  assert.match(playlistLink('https://www.youtube.com/playlist?list=PLsample-sample-sample', 'https://example.com').problem, /first video/);
});

test('channels keep a name without a link, and never a bad link', () => {
  assert.deepEqual(channels([{ name: ' Fire ', kind: 'fire' }, { kind: 'rain' }, null, { name: 'X', url: 'javascript:alert(1)' }]), [
    { name: 'Fire', kind: 'fire', url: null }, { name: 'X', kind: '', url: null },
  ]);
  assert.deepEqual(channels(undefined), []);
});

test('on a TV a playlist opens the YouTube app, elsewhere the web page', () => {
  const url = 'https://www.youtube.com/watch?v=abcdefghijk&list=PLsample-sample-sample';
  assert.equal(playlistHref(url, false), url);
  const tv = playlistHref(url, true);
  assert.ok(tv.startsWith('intent://www.youtube.com/watch?v=abcdefghijk&list=PLsample-sample-sample#Intent;scheme=https;'));
  assert.ok(tv.includes(';package=com.google.android.youtube.tv;'));
  assert.ok(tv.includes(`S.browser_fallback_url=${encodeURIComponent(url)};end`));
});

const Z = 'America/Chicago';
const at = (s) => Date.parse(`${s}:00-06:00`);
const ev = (title, start, end, more = {}) => ({ title, start: at(start), end: at(end), allDay: false, ...more });
const say = (events, when) => {
  const h = headline(events, new Date(at(when)), Z);
  return h && [h.label, h.title, h.detail];
};

test('the headline says what is on, what is next today, then tomorrow after 5 PM', () => {
  const pizza = ev('Pizza night', '2026-12-12T19:00', '2026-12-12T20:30', { label: 'Family' });
  const bins = ev('Recycling', '2026-12-13T07:00', '2026-12-13T07:30');
  const all = [bins, pizza];
  assert.deepEqual(say(all, '2026-12-12T09:00'), ['Later today', 'Pizza night', '7:00 PM, Family']);
  assert.deepEqual(say(all, '2026-12-12T18:40'), ['In 20 min', 'Pizza night', '7:00 PM, Family']);
  assert.deepEqual(say(all, '2026-12-12T19:10'), ['Now', 'Pizza night', 'Until 8:30 PM, Family']);
  assert.deepEqual(say(all, '2026-12-12T21:00'), ['Tomorrow', 'Recycling', '7:00 AM']);
  assert.equal(say([bins], '2026-12-12T16:59'), null);
  assert.equal(say([], '2026-12-12T18:00'), null);
  assert.equal(say(undefined, '2026-12-12T18:00'), null);
});

test('an event that ends another day says which day', () => {
  assert.deepEqual(say([ev('Night train', '2026-12-12T20:00', '2026-12-13T06:00')], '2026-12-12T22:00'), ['Now', 'Night train', 'Until Tomorrow 6:00 AM']);
});

test('to-dos, the note and the next countdown take turns ahead of the cards', () => {
  const config = {
    todos: [{ text: 'Done already', done: true }, 'A', 'B', 'C', 'D'],
    agent: { name: 'House Agent', note: 'Snow at 11.' },
    countdowns: [{ label: 'Lake', date: '2027-07-02' }, { label: 'Break', date: '2027-03-15' }, { label: 'Past', date: '2026-01-01' }, { label: 'Broken' }],
  };
  const now = new Date(at('2026-12-12T12:00'));
  const out = turningCards(config, [{ type: 'note', text: 'Hi' }], now, Z);
  assert.deepEqual(out.map((c) => c.title), ['To-dos', 'House Agent', 'Counting down', undefined]);
  assert.deepEqual(out[0].items, ['A', 'B', 'C']);
  assert.equal(out[0].from, '4 to do');
  assert.deepEqual([out[2].value, out[2].text], ['93', 'days to Break']);
  assert.equal(out[3].home, undefined);
  assert.deepEqual(turningCards({ todos: [{ text: 'x', done: true }], agent: { enabled: false, note: 'no' } }, [], now, Z), []);
});
