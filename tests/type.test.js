import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// A TV is read from a couch. 1.25vw is about 24 pixels on a 1080p screen.
const SMALLEST = 1.25;

test('no text on the board is too small to read from a couch', async () => {
  const css = await readFile(new URL('../board/style.css', import.meta.url), 'utf8');
  const sizes = [...css.matchAll(/^(.*)font-size:\s*([\d.]+)vw/gm)];
  assert.ok(sizes.length > 30, 'found the sizes');
  const small = sizes.filter((m) => Number(m[2]) < SMALLEST).map((m) => `${m[1].trim()} ${m[2]}vw`);
  assert.deepEqual(small, []);
});
