import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  alertWhen, alertsNow, forecastAlert, hasOfficialAlerts, officialAlerts, placesOf, wantsNetwork, weatherPlaces,
} from '../board/places.js';
import { firstSentences, gather, readAlert } from '../lib/nws.js';
import { onRequestGet as alertsGet, readSpots } from '../functions/api/alerts.js';
import { onRequestGet as hereGet } from '../functions/api/here.js';

const TZ = 'America/Chicago';
const home = { name: 'Duluth', lat: 46.79, lon: -92.1, timezone: TZ };
const lisbon = { name: 'Lisbon', lat: 38.72, lon: -9.14, timezone: 'Europe/Lisbon' };
const kyoto = { name: 'Kyoto', lat: 35.01, lon: 135.77, timezone: 'Asia/Tokyo' };
const amsterdam = { name: 'Amsterdam', lat: 52.37, lon: 4.9, timezone: 'Europe/Amsterdam' };
const now = new Date('2026-12-13T00:40:00Z'); // 6:40 PM in Duluth
const names = (list) => list.map((p) => p.name);

test('an older config with only home and places keeps its board, alerts on', () => {
  const places = placesOf({ home, places: [lisbon, kyoto] });
  assert.deepEqual(names(places), ['Duluth', 'Lisbon', 'Kyoto']);
  assert.ok(places.every((p) => p.weather && p.alerts));
  const { main, row } = weatherPlaces(places);
  assert.equal(main.name, 'Duluth');
  assert.deepEqual(names(row), ['Lisbon', 'Kyoto']);
});

test('places follow your order, and each switch works on its own', () => {
  const places = placesOf({ home, locations: [{ ...lisbon, alerts: false }, { kind: 'home', weather: false }, kyoto] });
  assert.deepEqual(names(places), ['Lisbon', 'Duluth', 'Kyoto']);
  assert.equal(weatherPlaces(places).main.name, 'Lisbon');
  assert.deepEqual(names(weatherPlaces(places).row), ['Kyoto']);
  assert.deepEqual(names(places.filter((p) => p.alerts)), ['Duluth', 'Kyoto']);
});

test('home is always listed, and keeps the big card when all weather is off', () => {
  assert.equal(placesOf({ home, locations: [lisbon] })[0].kind, 'home');
  const off = placesOf({ home, locations: [{ ...lisbon, weather: false }, { kind: 'home', weather: false }] });
  assert.equal(weatherPlaces(off).main.name, 'Duluth');
  assert.deepEqual(weatherPlaces(off).row, []);
});

test('the VPN place starts off, and shows only when the network is far away', () => {
  const config = { home, locations: [{ kind: 'home' }, { kind: 'vpn', weather: true }] };
  assert.equal(placesOf(config).length, 1);
  assert.equal(placesOf(config, { ...home, name: 'Minneapolis', lat: 44.98, lon: -93.27 }).length, 1);
  const vpn = placesOf(config, amsterdam)[1];
  assert.deepEqual([vpn.id, vpn.name, vpn.weather, vpn.alerts], ['vpn', 'Amsterdam', true, false]);
  assert.equal(placesOf({ home, locations: [{ kind: 'home' }, { kind: 'device', ...amsterdam }, { kind: 'vpn', weather: true }] }, amsterdam).length, 2);
  assert.equal(wantsNetwork(config), true);
  assert.equal(wantsNetwork({ locations: [{ kind: 'vpn' }] }), false);
  assert.equal(wantsNetwork({ home }), false);
});

test('a TV with no position of its own, a bad position and a second home are skipped', () => {
  const places = placesOf({ home, locations: [{ kind: 'home' }, { kind: 'device' }, { kind: 'home' }, { name: 'Nowhere', lat: '', lon: '' }, { name: 'Off', lat: 95, lon: 1 }, null, 'x'] });
  assert.deepEqual(names(places), ['Duluth']);
  assert.equal(placesOf({ home, locations: [{ ...kyoto, timezone: 'Not/AZone' }] })[1].timezone, TZ);
});

test('official alerts go by time zone, so Toronto is not taken for Buffalo', () => {
  for (const timezone of [TZ, 'America/Indiana/Knox', 'Pacific/Honolulu', 'US/Central']) assert.ok(hasOfficialAlerts({ timezone }), timezone);
  for (const timezone of ['America/Toronto', 'America/Mexico_City', 'Europe/Lisbon', undefined]) assert.ok(!hasOfficialAlerts({ timezone }));
});

test('forecastAlert picks the worst likely weather and its hours', () => {
  const at = (h, code, rain) => ({ time: new Date(now.getTime() + h * 3600000), code, rain });
  const a = forecastAlert({ ...kyoto, id: 'k' }, [at(0, 3, 0), at(2, 65, 70), at(3, 65, 80), at(5, 95, 20)]);
  assert.equal(a.event, 'Heavy rain');
  assert.equal(a.urgent, false);
  assert.equal(a.ends, at(4).time.toISOString());
  assert.equal(forecastAlert(kyoto, [at(0, 61, 90)]), null);
  assert.equal(forecastAlert(kyoto, []), null);
});

const raw = (over = {}) => ({
  id: 'urn:oid:1', status: 'Actual', messageType: 'Alert', severity: 'Severe', event: 'Winter Storm Warning',
  effective: '2026-12-12T15:00:00-06:00', onset: '2026-12-12T18:00:00-06:00', ends: '2026-12-13T06:00:00-06:00', expires: '2026-12-13T00:00:00-06:00',
  description: '* WHAT...Heavy snow expected. Total snow accumulations\nbetween 8 and 12 inches.\n\n* WHERE...Sample County.\n\n* WHEN...Until 6 AM CST Sunday.\n\n* IMPACTS...Travel could be very difficult.',
  instruction: 'If you must travel, keep a flashlight, food and water in your\nvehicle in case of an emergency.',
  parameters: { VTEC: ['/O.NEW.KDLH.WS.W.0012.261213T0000Z-261213T1200Z/'] },
  ...over,
});

test('readAlert keeps what it is and what to do, and drops where and when', () => {
  const a = readAlert(raw());
  assert.equal(a.id, 'KDLH.WS.W.0012.2026');
  assert.equal(a.expect, 'Heavy snow expected. Total snow accumulations between 8 and 12 inches. Travel could be very difficult.');
  assert.match(a.action, /^If you must travel.*emergency\.$/);
  assert.equal(a.urgent, true);
  const storm = readAlert(raw({ event: 'Severe Thunderstorm Warning', description: 'At 7 PM, a storm was near Sampleville.\n\nHAZARD...60 mph wind gusts.\n\nSOURCE...Radar indicated.\n\nIMPACT...Expect damage to trees.\n\nLocations impacted include...' }));
  assert.equal(storm.expect, '60 mph wind gusts. Expect damage to trees.');
});

test('readAlert ignores tests, cancellations and minor notices', () => {
  for (const over of [{ status: 'Test' }, { messageType: 'Cancel' }, { severity: 'Minor' }, { severity: 'Unknown' }, { event: '' }]) assert.equal(readAlert(raw(over)), null);
  assert.equal(readAlert(raw({ event: 'Winter Storm Watch' })).urgent, false);
  assert.equal(readAlert(null), null);
  assert.equal(readAlert(raw({ parameters: undefined, description: null, instruction: null })).id, 'urn:oid:1');
});

test('an update keeps its id, and one alert over two places is one alert', () => {
  const update = raw({ id: 'urn:oid:2', messageType: 'Update', parameters: { VTEC: ['/O.CON.KDLH.WS.W.0012.000000T0000Z-261213T1200Z/'] } });
  const list = gather([{ features: [{ properties: raw() }] }, null, { features: [{ properties: update }] }]);
  assert.equal(list.length, 1);
  assert.deepEqual(list[0].at, [0, 2]);
  assert.deepEqual(officialAlerts({ alerts: list }, [home, lisbon, { name: 'Cabin' }])[0].places, ['Duluth', 'Cabin']);
});

test('firstSentences never stops in the middle of a sentence it can keep', () => {
  assert.equal(firstSentences('One here. Two here. Three is much longer.', 20), 'One here. Two here.');
  assert.equal(firstSentences('Gusts to 1.5 inches. Next.', 21), 'Gusts to 1.5 inches.');
  assert.ok(firstSentences('word '.repeat(100), 40).length <= 40);
  assert.equal(firstSentences('', 40), '');
});

test('alertsNow puts urgent first, then sent, then your order, and drops what has ended', () => {
  const w = (id, over) => ({ id, event: id, urgent: false, rank: 0, places: ['x'], ends: '2026-12-13T02:00:00Z', ...over });
  const list = alertsNow({
    sent: { text: 'Trash moved', until: '2026-12-12' },
    weather: [w('second', { rank: 2 }), w('first', { rank: 1 }), w('big', { rank: 5, urgent: true }), w('over', { ends: '2026-12-13T00:00:00Z' })],
  }, now, TZ);
  assert.deepEqual(list.map((a) => a.event), ['big', 'Trash moved', 'first', 'second']);
  assert.deepEqual(alertsNow({ sent: { text: 'Old', until: '2026-12-11' } }, now, TZ), []);
});

test('alertWhen reads like a person would say it', () => {
  const when = (starts, ends, clock) => alertWhen({ starts, ends }, now, TZ, clock);
  assert.equal(when('2026-12-12T21:00:00Z', '2026-12-13T12:00:00Z'), 'until 6 AM');
  assert.equal(when('2026-12-13T03:30:00Z', '2026-12-13T12:00:00Z'), 'from 9:30 PM to 6 AM');
  assert.equal(when('', '2026-12-14T18:00:00Z'), 'until Mon 12 PM');
  assert.equal(when('', '2026-12-13T03:00:00Z', '24h'), 'until 21:00');
  assert.equal(when('', ''), '');
});

const get = (fn, path, env = {}, extra = {}) => fn({ env, request: Object.assign(new Request(`https://example.com${path}`), extra) });

test('/api/alerts asks only for rounded, sensible spots and says which one failed', async (t) => {
  assert.deepEqual(readSpots('46.7867,-92.1005;0,0'), ['46.79,-92.1', '0,0']);
  for (const bad of ['', '1', '91,0', '1,2;x', '1,2&a=b', Array(9).fill('1,2').join(';')]) assert.equal(readSpots(bad), null);
  assert.equal((await get(alertsGet, '/api/alerts?at=here')).status, 400);
  assert.equal((await get(alertsGet, '/api/alerts?at=1,2', { BOARD_KEY: 'k' })).status, 401);
  const asked = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    asked.push(url);
    if (asked.length === 2) return new Response('', { status: 503 });
    return Response.json({ features: [{ properties: raw() }] });
  });
  const body = await (await get(alertsGet, '/api/alerts?at=46.79,-92.10;44.98,-93.27')).json();
  assert.equal(asked[0], 'https://api.weather.gov/alerts/active?point=46.79,-92.1');
  assert.deepEqual(body.failed, [1]);
  assert.equal(body.alerts[0].event, 'Winter Storm Warning');
});

test('/api/here gives a rough city and nothing else', async () => {
  assert.deepEqual(await (await get(hereGet, '/api/here')).json(), { known: false });
  const cf = { latitude: '52.37403', longitude: '4.88969', city: 'Amsterdam', timezone: 'Europe/Amsterdam', postalCode: '1012' };
  const body = await (await get(hereGet, '/api/here', {}, { cf })).json();
  assert.deepEqual(body, { known: true, name: 'Amsterdam', lat: 52.37, lon: 4.89, timezone: 'Europe/Amsterdam' });
  assert.equal((await get(hereGet, '/api/here', { BOARD_KEY: 'k' })).status, 401);
});

test('the sample config lists its places the new way', () => {
  const config = JSON.parse(readFileSync(new URL('../board/config.json', import.meta.url)));
  assert.deepEqual(names(placesOf(config)), ['Duluth', 'Lisbon', 'Kyoto', 'Reykjavik']);
  assert.equal(config.places, undefined);
});
