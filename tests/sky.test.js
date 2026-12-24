import test from 'node:test';
import assert from 'node:assert/strict';
import { createScene, MAX_DRAWS, SCENE_NAMES } from '../board/sky.js';
import { THEMES } from '../board/logic.js';

// A stand-in 2D context that counts work instead of drawing.
function fakeContext() {
  const count = { draws: 0, gradients: 0, bad: 0 };
  const gradient = { addColorStop() {} };
  const target = { count };
  const ctx = new Proxy(target, {
    get(o, k) {
      if (k in o) return o[k];
      return (...args) => {
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) count.bad++;
        if (/^(drawImage|fill|stroke|fillRect|strokeRect|fillText)$/.test(k)) count.draws++;
        if (/^create/.test(k)) { count.gradients++; return gradient; }
        return undefined;
      };
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  return ctx;
}

function start(theme, W = 960, H = 540) {
  const ctx = fakeContext();
  let layers = 0;
  const makeLayer = (w, h) => {
    layers++;
    const g = fakeContext();
    return { width: Math.round(w), height: Math.round(h), getContext: () => g };
  };
  const draw = createScene(theme, ctx, W, H, makeLayer);
  return { ctx, draw, layers: () => layers };
}

test('every theme has its own scene, and every scene a theme', () => {
  assert.deepEqual([...SCENE_NAMES].sort(), [...THEMES].sort());
});

for (const theme of THEMES) {
  test(`${theme} stays inside the TV stick budget for two minutes`, () => {
    const { ctx, draw, layers } = start(theme);
    const built = layers();
    let worst = 0;
    for (let t = 20000; t < 140000; t += 33) {
      ctx.count.draws = 0;
      draw(t, 33);
      worst = Math.max(worst, ctx.count.draws);
    }
    assert.ok(worst > 0 && worst <= MAX_DRAWS, `${theme} drew ${worst} times in one frame`);
    assert.equal(ctx.count.gradients, 0, 'no gradient is built inside a frame');
    assert.equal(ctx.count.bad, 0, 'no NaN or Infinity reaches the canvas');
    assert.equal(layers(), built, 'no picture is allocated inside a frame');
  });
}

test('an unknown theme falls back to the quiet scene', () => {
  for (const name of ['nope', 'constructor', undefined]) {
    const { ctx, draw } = start(name);
    draw(20000, 33);
    assert.ok(ctx.count.draws > 0);
  }
});
