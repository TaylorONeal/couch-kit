import test from 'node:test';
import assert from 'node:assert/strict';
import { pickTheme, wxKind, weatherStory, daysUntil, countdownText, greeting } from '../board/logic.js';

const cfg = {
  theme: 'auto', fallbackTheme: 'quiet', home: { timezone: 'America/Chicago' },
  seasons: [{ from: '12-20', to: '01-05', theme: 'snow' }, { from: '06-01', to: '08-31', theme: 'beach' }],
};

test('auto theme follows seasons, including one that wraps the new year', () => {
  assert.equal(pickTheme(cfg, new Date('2026-12-25T18:00:00Z')), 'snow');
  assert.equal(pickTheme(cfg, new Date('2027-01-03T18:00:00Z')), 'snow');
  assert.equal(pickTheme(cfg, new Date('2027-07-04T18:00:00Z')), 'beach');
  assert.equal(pickTheme(cfg, new Date('2027-04-04T18:00:00Z')), 'quiet');
});

test('season edges use the home time zone', () => {
  // 03:00 UTC on Dec 20 is still Dec 19 in Chicago.
  assert.equal(pickTheme(cfg, new Date('2026-12-20T03:00:00Z')), 'quiet');
});

test('explicit and unknown themes', () => {
  assert.equal(pickTheme({ ...cfg, theme: 'terminal' }), 'terminal');
  assert.equal(pickTheme({ ...cfg, theme: 'disco' }), 'quiet');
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
