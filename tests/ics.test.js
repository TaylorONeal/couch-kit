import test from 'node:test';
import assert from 'node:assert/strict';
import { upcoming, parseDate, zonedToUtc } from '../lib/ics.js';

const cal = (body) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${body}\r\nEND:VCALENDAR\r\n`;
const ev = (lines) => `BEGIN:VEVENT\r\n${lines.join('\r\n')}\r\nEND:VEVENT`;
const day = 86400000;

test('timed UTC event inside the window', () => {
  const text = cal(ev(['UID:a', 'SUMMARY:Pizza night', 'DTSTART:20270108T010000Z', 'DTEND:20270108T023000Z']));
  const list = upcoming(text, { from: Date.UTC(2027, 0, 7), to: Date.UTC(2027, 0, 9) });
  assert.equal(list.length, 1);
  assert.equal(list[0].title, 'Pizza night');
  assert.equal(list[0].start, Date.UTC(2027, 0, 8, 1));
});

test('TZID time converts to the right instant, also across DST', () => {
  assert.equal(zonedToUtc(2027, 0, 8, 19, 0, 0, 'America/Chicago'), Date.UTC(2027, 0, 9, 1, 0));
  assert.equal(zonedToUtc(2027, 6, 8, 19, 0, 0, 'America/Chicago'), Date.UTC(2027, 6, 9, 0, 0));
});

test('all-day event', () => {
  const d = parseDate('20270110', { VALUE: 'DATE' });
  assert.equal(d.allDay, true);
  const text = cal(ev(['UID:b', 'SUMMARY:Snow day', 'DTSTART;VALUE=DATE:20270110', 'DTEND;VALUE=DATE:20270111']));
  const list = upcoming(text, { from: Date.UTC(2027, 0, 9), to: Date.UTC(2027, 0, 12) });
  assert.equal(list[0].allDay, true);
});

test('weekly with BYDAY, keeps local time across a DST change', () => {
  const text = cal(ev(['UID:c', 'SUMMARY:Soccer', 'DTSTART;TZID=America/Chicago:20270301T163000', 'DTEND;TZID=America/Chicago:20270301T180000', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE']));
  const list = upcoming(text, { from: Date.UTC(2027, 2, 1), to: Date.UTC(2027, 2, 20), limit: 20 });
  assert.equal(list.length, 6);
  // March 1 is CST (UTC-6), March 15 is CDT (UTC-5); both are 4:30 PM local.
  assert.equal(list[0].start, Date.UTC(2027, 2, 1, 22, 30));
  assert.equal(list[4].start, Date.UTC(2027, 2, 15, 21, 30));
});

test('COUNT, UNTIL and EXDATE are respected', () => {
  const text = cal([
    ev(['UID:d', 'SUMMARY:Daily', 'DTSTART:20270101T120000Z', 'DTEND:20270101T130000Z', 'RRULE:FREQ=DAILY;COUNT=3']),
    ev(['UID:e', 'SUMMARY:Until', 'DTSTART:20270101T140000Z', 'DTEND:20270101T150000Z', 'RRULE:FREQ=DAILY;UNTIL=20270102T235959Z', 'EXDATE:20270101T140000Z']),
  ].join('\r\n'));
  const list = upcoming(text, { from: Date.UTC(2027, 0, 1), to: Date.UTC(2027, 0, 10), limit: 50 });
  assert.equal(list.filter((e) => e.title === 'Daily').length, 3);
  assert.deepEqual(list.filter((e) => e.title === 'Until').map((e) => e.start), [Date.UTC(2027, 0, 2, 14)]);
});

test('a moved instance replaces the original, cancelled events are hidden', () => {
  const text = cal([
    ev(['UID:f', 'SUMMARY:Book club', 'DTSTART:20270105T000000Z', 'DTEND:20270105T010000Z', 'RRULE:FREQ=WEEKLY']),
    ev(['UID:f', 'SUMMARY:Book club (moved)', 'RECURRENCE-ID:20270112T000000Z', 'DTSTART:20270113T000000Z', 'DTEND:20270113T010000Z']),
    ev(['UID:g', 'SUMMARY:Gone', 'STATUS:CANCELLED', 'DTSTART:20270106T000000Z']),
  ].join('\r\n'));
  const list = upcoming(text, { from: Date.UTC(2027, 0, 4), to: Date.UTC(2027, 0, 20), limit: 50 });
  assert.deepEqual(list.map((e) => e.title), ['Book club', 'Book club (moved)', 'Book club']);
  assert.ok(!list.some((e) => e.title === 'Gone'));
});

test('monthly skips months without that day; busy mode hides titles', () => {
  const text = cal(ev(['UID:h', 'SUMMARY:Rent', 'DTSTART;VALUE=DATE:20270131', 'RRULE:FREQ=MONTHLY;COUNT=3']));
  const list = upcoming(text, { from: Date.UTC(2027, 0, 1), to: Date.UTC(2027, 5, 1), busyOnly: true });
  assert.deepEqual(list.map((e) => new Date(e.start).toISOString().slice(0, 10)), ['2027-01-31', '2027-03-31', '2027-05-31']);
  assert.ok(list.every((e) => e.title === 'Busy'));
});

test('folded lines, escaped text and alarms', () => {
  const text = cal(ev(['UID:i', 'SUMMARY:Movie night\\, popcorn', '  and cocoa', 'DTSTART:20270102T010000Z', 'BEGIN:VALARM', 'SUMMARY:Ignore me', 'END:VALARM']));
  const list = upcoming(text, { from: Date.UTC(2027, 0, 1), to: Date.UTC(2027, 0, 3) });
  assert.equal(list[0].title, 'Movie night, popcorn and cocoa');
  assert.ok(day > 0);
});
