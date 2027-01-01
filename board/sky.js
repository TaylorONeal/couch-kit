// Background scenes, one per theme, drawn on a single canvas.
//
// Cheap on purpose: a TV stick has a small GPU.
//   - Everything soft (glows, stars, ridges, moons) is painted once into small
//     offscreen pictures when a scene starts. A frame only moves those pictures.
//   - At most 90 moving pieces and MAX_DRAWS draw calls a frame, and no
//     gradient is ever built inside a frame. tests/sky.test.js enforces this.
//   - 30 frames a second, half resolution, stopped while the page is hidden,
//     and one still frame if the viewer asked for reduced motion.
//
// The cards cover the middle of the screen. What people can see is the band
// beside the clock (top 20%), the side margins, and the gaps, so each scene
// puts its focal point near FOCUS_X and its horizon near HORIZON.

export const MAX_DRAWS = 110;
const SCALE = 0.5;
const FRAME_MS = 33;
const FOCUS_X = 0.6;
const HORIZON = 0.2;
const TAU = Math.PI * 2;

let stop = () => {};
let lastTheme = '';

export function startSky(canvas, theme, { paused = false } = {}) {
  stop();
  const ctx = canvas.getContext('2d');
  const still = paused
    || matchMedia('(prefers-reduced-motion: reduce)').matches
    || new URLSearchParams(location.search).has('now');
  // The scene keeps its own clock, so hiding the page or a slow frame never
  // makes it jump. It starts part way in so a still frame looks composed.
  let clock = 20000;
  let draw = () => {};
  let raf = 0;
  let last = 0;
  let resizeTimer = 0;

  const build = () => {
    canvas.width = Math.max(1, Math.round(innerWidth * SCALE));
    canvas.height = Math.max(1, Math.round(innerHeight * SCALE));
    draw = createScene(theme, ctx, canvas.width, canvas.height, newLayer);
    draw(clock, FRAME_MS);
  };
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = now - last;
    if (dt < FRAME_MS - 2) return;
    last = now;
    const step = Math.min(dt, 100);
    clock += step;
    draw(clock, step);
  };
  const play = () => {
    cancelAnimationFrame(raf);
    if (still || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 150);
  };

  build();
  play();
  addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', play);
  if (!still && lastTheme !== theme && canvas.animate) {
    canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1600, easing: 'ease-out' });
  }
  lastTheme = theme;
  stop = () => {
    cancelAnimationFrame(raf);
    clearTimeout(resizeTimer);
    removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', play);
  };
}

function newLayer(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// Returns draw(t, dt). `makeLayer(w, h)` returns a blank canvas; tests pass a
// fake one to count the work each frame does.
export function createScene(theme, ctx, W, H, makeLayer) {
  const rnd = mulberry(7);
  const layer = (w, h, paint) => {
    const c = makeLayer(w, h);
    paint(c.getContext('2d'), c.width, c.height);
    return c;
  };
  const s = {
    ctx, W, H, rnd, layer,
    u: H / 540, // one "design pixel": keeps sizes right on any screen
    // A soft round light. `core` keeps a solid centre, for stars and flakes.
    glow: (rgb, core = 0) => layer(64, 64, (g) => {
      const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      f.addColorStop(0, `rgba(${rgb},1)`);
      if (core) f.addColorStop(core, `rgba(${rgb},0.95)`);
      f.addColorStop(core + (1 - core) * 0.35, `rgba(${rgb},0.32)`);
      f.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = f;
      g.fillRect(0, 0, 64, 64);
    }),
    put(img, x, y, w, h, alpha) {
      if (alpha <= 0.004) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
    },
  };
  const paint = (Object.hasOwn(scenes, theme) ? scenes[theme] : scenes.quiet)(s);
  return (t, dt) => {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    paint(t, dt);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
}

const list = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const wave = (t, period, phase = 0) => Math.sin((t / period) * TAU + phase);

const scenes = {
  // Night over far hills: a crescent moon behind drifting cloud, twinkling
  // stars, mist moving through the valley, and a shooting star now and then.
  quiet(s) {
    const { ctx, W, H, u, rnd } = s;
    const star = s.glow('214,226,255', 0.12);
    const mist = s.glow('143,170,230');
    const cloud = s.layer(320, 60, (g) => { // a long bank of soft puffs, lit by the moon
      const puff = s.glow('176,194,238');
      for (let i = 0; i < 46; i++) {
        const x = 40 + rnd() * 240;
        const r = 16 + rnd() * 30 * (1 - Math.abs(x - 160) / 150);
        g.globalAlpha = 0.16;
        g.drawImage(puff, x - r * 1.5, 30 - r * 0.42 + (rnd() - 0.5) * 16, r * 3, r * 0.84);
      }
    });
    const back = s.layer(W, H, (g) => {
      milkyWay(g, s, '150,176,240');
      starField(g, s, 190, '#dfe8ff', 0.75);
      crescent(g, s, FOCUS_X * W, H * 0.1, 25 * u, '#f3eeda', '243,226,180');
    });
    const hills = s.layer(W, H, (g) => {
      ridge(g, s, HORIZON - 0.005, 0.05, '#1b2540', 3);
      ridge(g, s, HORIZON + 0.09, 0.07, '#141c31', 9);
      ridge(g, s, 0.86, 0.06, '#0c1220', 5);
    });
    const twinkles = list(26, () => ({ x: rnd(), y: rnd() * 0.24, r: 6 + rnd() * 11, p: rnd() * TAU, every: 2600 + rnd() * 3800 }));
    const mists = list(6, (i) => ({ x: i / 4, y: (i < 4 ? 0.2 : 0.87) + rnd() * 0.04, w: 0.4 + rnd() * 0.3, v: 0.000012 + rnd() * 0.00001 }));
    const clouds = list(4, (i) => ({ x: i * 0.42 + rnd() * 0.12, y: 0.035 + (i % 2) * 0.055 + rnd() * 0.02, w: 0.4 + rnd() * 0.24, v: 0.000009 + (i % 2) * 0.000006 }));
    return (t, dt) => {
      ctx.drawImage(back, 0, 0);
      for (const k of twinkles) {
        const a = 0.5 + 0.5 * wave(t, k.every, k.p);
        s.put(star, k.x * W, k.y * H, k.r * u, k.r * u, 0.12 + 0.88 * a * a);
      }
      shootingStar(s, t, 9000);
      for (const c of clouds) {
        c.x = (c.x + c.v * dt) % 1.7;
        s.put(cloud, (c.x - 0.35) * W, c.y * H, c.w * W, 0.11 * H, 0.62);
      }
      ctx.globalAlpha = 1;
      ctx.drawImage(hills, 0, 0);
      for (const m of mists) {
        m.x = (m.x + m.v * dt) % 1.5;
        s.put(mist, (m.x - 0.25) * W, m.y * H, m.w * W, 0.1 * H, 0.3 + 0.1 * wave(t, 11000, m.w * 20));
      }
    };
  },

  // Three depths of snow. Near flakes are large, soft, and fast; far ones are
  // small and slow. A gust leans the whole sky every so often.
  snow(s) {
    const { ctx, W, H, u, rnd } = s;
    const flake = s.glow('255,255,255', 0.3);
    const bokeh = s.glow('214,234,255', 0.55);
    const back = s.layer(W, H, (g) => {
      const moon = g.createRadialGradient(FOCUS_X * W, H * 0.08, 0, FOCUS_X * W, H * 0.08, H * 0.55);
      moon.addColorStop(0, 'rgba(226,241,255,0.6)');
      moon.addColorStop(0.12, 'rgba(180,212,244,0.28)');
      moon.addColorStop(1, 'rgba(140,180,220,0)');
      g.fillStyle = moon;
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#eef7ff';
      disc(g, FOCUS_X * W, H * 0.085, 19 * u);
      ridge(g, s, 0.185, 0.085, '#31506f', 4, '#a9c9e4');
      ridge(g, s, 0.25, 0.05, '#203a56', 8);
      pines(g, s, '#0b1a2b', '#38566f');
    });
    const flakes = list(90, (i) => {
      const near = i < 9 ? 2 : i < 34 ? 1 : 0;
      return {
        near, x: rnd(), y: rnd(), p: rnd() * TAU,
        r: [3.6, 7, 17][near] * (0.75 + rnd() * 0.6),
        v: [0.000028, 0.00005, 0.000085][near] * (0.8 + rnd() * 0.5),
        a: [0.8, 0.95, 0.24][near],
      };
    });
    return (t, dt) => {
      ctx.drawImage(back, 0, 0);
      const gust = 0.35 + 0.65 * Math.max(0, wave(t, 26000)) ** 3;
      for (const f of flakes) {
        f.y += f.v * dt;
        f.x += f.v * dt * gust * 0.55;
        if (f.y > 1.04) { f.y = -0.04; f.x = rnd(); }
        if (f.x > 1.03) f.x -= 1.06;
        const x = (f.x + wave(t, 6200, f.p) * 0.007 * (f.near + 1)) * W;
        s.put(f.near === 2 ? bokeh : flake, x, f.y * H, f.r * u, f.r * u, f.a);
      }
    };
  },

  // Christmas Eve over a small village: coloured bulbs strung along the top,
  // lit windows on the hill, a decorated tree at each side, and light snow.
  christmas(s) {
    const { ctx, W, H, u, rnd } = s;
    const colours = [['#ff5a4d', '255,90,77'], ['#ffc857', '255,200,87'], ['#4fd18b', '79,209,139'], ['#62b0ff', '98,176,255']];
    const lights = colours.map(([, rgb]) => s.glow(rgb, 0.16));
    const warm = s.glow('255,196,104');
    const flake = s.glow('255,255,255', 0.3);
    // The string hugs the top edge, above the greeting and the name, and sags between hooks. Bulb i hangs from it at the same spot every frame.
    const swags = 5;
    const wire = (k) => { const v = (k * swags) % 1; return (0.001 + 0.018 * 4 * v * (1 - v)) * H; };
    const bulbs = list(25, (i) => { const x = (i + 0.5) / 25; return { x: x * W, y: wire(x) + 6 * u, c: i % 4, p: rnd() * TAU, every: 2400 + rnd() * 2600 }; });
    const baubles = [];
    const windows = [];
    const back = s.layer(W, H, (g) => {
      starField(g, s, 120, '#eef3ff', 0.7);
      ridge(g, s, 0.2, 0.05, '#1d3446', 4, '#6d8ba1');
      village(g, s, 0.215, windows);
      ridge(g, s, 0.235, 0.022, '#2f4c61', 8, '#a9c3d4');
      pines(g, s, '#0a2119', '#5f8a78');
      // Baubles down the front tree of each side, inside the margin the cards leave.
      for (let i = 0; i < 14; i++) {
        const right = i % 2;
        baubles.push({ x: (right ? 1 : 0) * W + (right ? -1 : 1) * (0.003 + rnd() * 0.02) * W, y: (0.46 + (i / 14) * 0.5) * H, c: (i >> 1) % 4, p: rnd() * TAU, every: 2800 + rnd() * 2600 });
      }
      g.strokeStyle = '#0d1512';
      g.lineWidth = 1.6 * u;
      g.beginPath();
      for (let x = 0; x <= W; x += 4) g.lineTo(x, wire(x / W));
      g.stroke();
      for (const b of bulbs) {
        g.fillStyle = '#26352e';
        g.fillRect(b.x - 2 * u, b.y - 6 * u, 4 * u, 4 * u);
        g.fillStyle = colours[b.c][0];
        g.beginPath();
        g.ellipse(b.x, b.y + 2 * u, 3.4 * u, 5.4 * u, 0, 0, TAU);
        g.fill();
      }
      for (const b of baubles) { g.fillStyle = colours[b.c][0]; disc(g, b.x, b.y, 3 * u); }
    });
    const flakes = list(44, (i) => {
      const near = i < 12 ? 1 : 0;
      return { near, x: rnd(), y: rnd(), p: rnd() * TAU, r: [3.4, 6.4][near] * (0.75 + rnd() * 0.6), v: [0.000022, 0.00004][near] * (0.8 + rnd() * 0.5) };
    });
    return (t, dt) => {
      ctx.drawImage(back, 0, 0);
      for (const w of windows) s.put(warm, w.x, w.y, 30 * u, 24 * u, 0.5 + 0.12 * wave(t, 3700, w.x));
      for (const f of flakes) {
        f.y += f.v * dt;
        if (f.y > 1.04) { f.y = -0.04; f.x = rnd(); }
        s.put(flake, (f.x + wave(t, 7000, f.p) * 0.008 * (f.near + 1)) * W, f.y * H, f.r * u, f.r * u, 0.85);
      }
      for (const b of bulbs) s.put(lights[b.c], b.x, b.y + 2 * u, 38 * u, 38 * u, 0.62 + 0.3 * wave(t, b.every, b.p));
      for (const b of baubles) s.put(lights[b.c], b.x, b.y, 26 * u, 26 * u, 0.55 + 0.3 * wave(t, b.every, b.p));
    };
  },

  // A fire just below the screen: flame tongues along the bottom edge, light
  // climbing the walls, and sparks that ride the draught to the top.
  ember(s) {
    const { ctx, W, H, u, rnd } = s;
    const light = s.glow('255,120,36');
    const spark = s.glow('255,190,96', 0.22);
    // Soft discs stacked from a wide yellow base to a thin red tip.
    const flames = [1, -1].map((lean) => s.layer(64, 160, (g) => {
      for (let i = 0; i < 40; i++) {
        const k = i / 39;
        const r = 5 + 23 * (1 - k) ** 0.75;
        const x = 32 + lean * Math.sin(k * 3.4) * 7;
        const y = 132 - k * 124;
        const rgb = `255,${Math.round(196 - 140 * k)},${Math.round(92 - 72 * k)}`;
        const f = g.createRadialGradient(x, y, 0, x, y, r);
        f.addColorStop(0, `rgba(${rgb},${(0.17 - 0.07 * k).toFixed(3)})`);
        f.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = f;
        g.fillRect(0, 0, 64, 160);
      }
    }));
    const tongues = list(22, (i) => ({ x: (i + 0.5) / 22 + (rnd() - 0.5) * 0.03, h: 0.2 + rnd() * 0.17, p: rnd() * TAU, every: 1100 + rnd() * 1100, img: flames[i % 2] }));
    const sparks = list(62, () => ({ x: rnd(), y: rnd(), r: 3 + rnd() ** 2 * 8, v: 0.00005 + rnd() * 0.00009, p: rnd() * TAU }));
    return (t, dt) => {
      ctx.globalCompositeOperation = 'lighter';
      const flick = 0.5 + 0.22 * wave(t, 1900) + 0.14 * wave(t, 730, 1) + 0.08 * wave(t, 410, 2);
      s.put(light, W * 0.5, H * 1.08, W * 1.7, H * (1.7 + 0.12 * flick), 0.42 + 0.16 * flick);
      s.put(light, W * (0.02 + 0.01 * flick), H * 0.95, W * 0.4, H * 1.5, 0.32 + 0.14 * flick);
      s.put(light, W * (0.98 - 0.01 * flick), H * 0.95, W * 0.4, H * 1.5, 0.42 - 0.12 * flick);
      s.put(light, W * FOCUS_X, H * 0.02, W * 0.62, H * 0.34, 0.2 + 0.12 * flick);
      for (const f of tongues) {
        const lick = 0.72 + 0.28 * wave(t, f.every, f.p) + 0.12 * wave(t, f.every * 0.37, f.p);
        const h = f.h * H * lick;
        const sway = wave(t, f.every * 2.3, f.p) * 5 * u;
        s.put(f.img, f.x * W + sway, H * 1.09 - h / 2, W * 0.07, h, 0.6);
      }
      for (const k of sparks) {
        k.y -= k.v * dt * (0.8 + 0.4 * flick);
        if (k.y < -0.03) { k.y = 1.03; k.x = rnd(); }
        const x = (k.x + wave(t, 3400, k.p + k.y * 9) * 0.012) * W;
        const dying = 0.4 + 0.6 * k.y;
        s.put(spark, x, k.y * H, k.r * u, k.r * u * 1.25, dying * (0.7 + 0.3 * wave(t, 620, k.p)));
      }
    };
  },

  // Columns of falling code. Each column is one picture with its tail already
  // faded, so a full screen of text costs a few dozen draws.
  terminal(s) {
    const { ctx, W, H, u, rnd } = s;
    const cell = 13 * u;
    const rows = 20;
    const glyphs = '01<>/[]{}=+*#%$&;:?!7349AEFKXZ';
    const strips = list(6, () => s.layer(cell * 1.2, cell * rows, (g, w) => {
      g.font = `600 ${cell}px Menlo, Consolas, monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (let i = 0; i < rows; i++) {
        const k = (i + 1) / rows;
        g.fillStyle = i === rows - 1 ? '#e3ffee' : `rgba(57,255,139,${(k * k * 0.85).toFixed(3)})`;
        g.fillText(glyphs[Math.floor(rnd() * glyphs.length)], w / 2, (i + 0.5) * cell);
      }
    }));
    const pool = s.glow('57,255,139');
    const n = 64;
    const drops = list(n, (i) => {
      const depth = i % 3; // 0 far, 2 near
      return { x: (i + 0.5) / n, y: rnd() * 1.6, v: (0.00004 + rnd() * 0.00004) * (1 + depth * 0.45), size: [0.7, 0.9, 1.15][depth], a: [0.3, 0.5, 0.85][depth], strip: i % 6 };
    });
    return (t, dt) => {
      s.put(pool, W * FOCUS_X, H * 0.02, W * 0.8, H * 0.6, 0.16 + 0.04 * wave(t, 5200));
      for (const d of drops) {
        d.y += d.v * dt;
        const h = cell * rows * d.size;
        if (d.y * H - h > H) { d.y = -0.02 - rnd() * 0.3; d.strip = Math.floor(rnd() * 6); }
        const step = cell * d.size;
        const head = Math.round((d.y * H) / step) * step; // moves a character at a time
        const clockSide = d.x < 0.4 ? 0.45 : 1; // keep the clock easy to read
        s.put(strips[d.strip], d.x * W, head - h / 2, cell * 1.2 * d.size, h, d.a * clockSide);
      }
    };
  },

  // A worn rental tape: test bars that will not sit still, colour bleeding in
  // from the edges, snow, and a tracking error rolling through.
  tape(s) {
    const { ctx, W, H, u, rnd } = s;
    const pink = s.glow('255,79,163');
    const cyan = s.glow('79,240,255');
    const bw = 0.3 * W;
    const bh = 0.15 * H;
    const slices = 18;
    const bars = s.layer(bw, bh, (g, w, h) => {
      ['#cfc8d8', '#d2c04a', '#46bcc4', '#4fae62', '#c04fae', '#c4474f', '#4152b8'].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect((i * w) / 7, 0, w / 7 + 1, h * 0.76);
      });
      ['#4152b8', '#1b1526', '#c04fae', '#1b1526', '#46bcc4', '#1b1526', '#cfc8d8'].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect((i * w) / 7, h * 0.76, w / 7 + 1, h * 0.24);
      });
    });
    const noise = s.layer(256, 144, (g) => {
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = `rgba(255,255,255,${(rnd() * 0.5).toFixed(2)})`;
        g.fillRect(rnd() * 256, rnd() * 144, 1 + rnd() * 2, 1);
      }
    });
    const tear = s.layer(256, 32, (g) => {
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(${rnd() < 0.5 ? '255,220,245' : '190,250,255'},${(rnd() * 0.8).toFixed(2)})`;
        g.fillRect(rnd() * 256, 16 + (rnd() + rnd() - 1) * 15, 8 + rnd() * 50, 1);
      }
      const m = g.createLinearGradient(0, 0, 256, 0); // fade out before the clock
      m.addColorStop(0.1, 'rgba(0,0,0,0.12)');
      m.addColorStop(0.42, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-in';
      g.fillStyle = m;
      g.fillRect(0, 0, 256, 32);
    });
    let jitter = 0;
    let nx = 0;
    let ny = 0;
    return (t, dt) => {
      s.put(pink, W * (0.02 + 0.03 * wave(t, 17000)), H * 0.35, W * 0.55, H * 1.1, 0.42);
      s.put(cyan, W * (0.99 + 0.03 * wave(t, 21000, 1)), H * 0.75, W * 0.5, H * 1.1, 0.32);
      s.put(pink, W * (0.75 + 0.06 * wave(t, 15000, 2)), 0, W * 0.6, H * 0.5, 0.26);

      const roll = ((t / 9000 + 0.4) % 1) * 1.3 - 0.15; // where the tracking error is
      const left = FOCUS_X * W - bw / 2;
      const top = 0.035 * H;
      const sh = bh / slices;
      for (let i = 0; i < slices; i++) {
        const y = top + i * sh;
        const near = Math.max(0, 1 - Math.abs(y / H - roll) * 14);
        const shove = wave(t, 2600, i * 0.5) * 1.6 * u + near * 34 * u * wave(t, 380, i);
        ctx.globalAlpha = 0.66;
        ctx.drawImage(bars, 0, i * sh, bw, sh, left + shove, y, bw, sh + 0.6);
      }
      s.put(tear, W / 2, roll * H, W, 42 * u, 0.75);
      s.put(tear, W / 2, (roll - 0.05) * H, W * 1.4, 12 * u, 0.4);

      jitter += dt;
      if (jitter > 90) { jitter = 0; nx = rnd() * 40; ny = rnd() * 30; }
      ctx.globalAlpha = 0.17;
      ctx.drawImage(noise, -nx * u * 4, -ny * u * 4, W + 160 * u, H + 120 * u);
    };
  },

  // Last light: the sun on the horizon, a path of light on the water, slow
  // cloud, a few gulls, and surf along the bottom edge.
  beach(s) {
    const { ctx, W, H, u, rnd } = s;
    const sx = FOCUS_X * W;
    const sy = H * (HORIZON - 0.035);
    const halo = s.glow('255,236,170');
    const glint = s.glow('255,244,206', 0.3);
    const back = s.layer(W, H, (g) => {
      const sky = g.createLinearGradient(0, 0, 0, H * HORIZON);
      sky.addColorStop(0, '#5d5a9c');
      sky.addColorStop(0.45, '#d6768a');
      sky.addColorStop(1, '#ffc27e');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H * HORIZON + 1);
      const dusk = g.createLinearGradient(0, 0, W * 0.4, 0); // shade behind the clock
      dusk.addColorStop(0, 'rgba(52,30,84,0.62)');
      dusk.addColorStop(0.5, 'rgba(52,30,84,0.4)');
      dusk.addColorStop(1, 'rgba(52,30,84,0)');
      g.fillStyle = dusk;
      g.fillRect(0, 0, W * 0.4, H * HORIZON + 1);
      const sun = g.createLinearGradient(0, sy - 46 * u, 0, sy + 46 * u);
      sun.addColorStop(0, '#fff6cf');
      sun.addColorStop(1, '#ffb45e');
      g.fillStyle = sun;
      disc(g, sx, sy, 44 * u);
      const sea = g.createLinearGradient(0, H * HORIZON, 0, H);
      sea.addColorStop(0, '#e58a7c');
      sea.addColorStop(0.1, '#a5668f');
      sea.addColorStop(0.45, '#4a5492');
      sea.addColorStop(1, '#1b4a70');
      g.fillStyle = sea;
      g.fillRect(0, H * HORIZON, W, H);
    });
    const cloud = s.layer(320, 60, (g) => {
      for (let i = 0; i < 26; i++) {
        const x = 40 + rnd() * 240;
        const w = 30 + rnd() * 50;
        const y = 30 + (rnd() - 0.5) * 22;
        const f = g.createRadialGradient(0, 0, 0, 0, 0, w);
        f.addColorStop(0, 'rgba(255,214,190,0.4)');
        f.addColorStop(1, 'rgba(255,190,180,0)');
        g.save();
        g.translate(x, y);
        g.scale(1, 0.13);
        g.fillStyle = f;
        disc(g, 0, 0, w);
        g.restore();
      }
    });
    // Surf is one wide picture per wave, slid sideways and up and down.
    const surf = list(3, (i) => s.layer(W * 1.2, H * 0.14, (g, w, h) => {
      const edge = (x) => h * 0.2 + Math.sin((x / w) * TAU * (4 + i) + i * 2) * h * 0.07 + Math.sin((x / w) * TAU * (9 + i * 2)) * h * 0.035;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 6) g.lineTo(x, edge(x));
      g.lineTo(w, h);
      g.closePath();
      g.fillStyle = ['rgba(58,110,150,0.75)', 'rgba(70,140,172,0.75)', 'rgba(108,176,196,0.8)'][i];
      g.fill();
      g.beginPath();
      for (let x = 0; x <= w; x += 6) g.lineTo(x, edge(x));
      g.strokeStyle = 'rgba(255,244,230,0.6)';
      g.lineWidth = 2.4 * u;
      g.stroke();
    }));
    const clouds = list(4, (i) => ({ x: i * 0.32 + rnd() * 0.1, y: 0.035 + rnd() * 0.1, w: 0.3 + rnd() * 0.24, v: 0.0000016 + rnd() * 0.0000018 }));
    const glints = list(70, (i) => {
      const y = HORIZON + 0.006 + rnd() ** 1.7 * 0.72;
      const inPath = i < 34;
      return { x: inPath ? FOCUS_X + (rnd() - 0.5) * (0.05 + (y - HORIZON) * 0.7) : rnd(), y, w: 16 + rnd() * 26 + (y - HORIZON) * 60, p: rnd() * TAU, every: 1700 + rnd() * 2600, a: inPath ? 0.95 : 0.55 };
    });
    const gulls = list(3, (i) => ({ x: 0.1 * i, y: 0.05 + i * 0.022, size: 9 - i * 1.6, p: i * 1.7 }));
    return (t, dt) => {
      ctx.drawImage(back, 0, 0);
      s.put(halo, sx, sy, H * 0.62, H * 0.36, 0.55 + 0.08 * wave(t, 6400));
      for (const c of clouds) {
        c.x = (c.x + c.v * dt) % 1.5;
        s.put(cloud, (c.x - 0.25) * W, c.y * H, c.w * W, 0.075 * H, 0.95);
      }
      for (const k of glints) {
        const a = 0.5 + 0.5 * wave(t, k.every, k.p);
        s.put(glint, k.x * W, k.y * H, k.w * u, 3.4 * u, a * a * k.a);
      }
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#3c2c55';
      ctx.lineWidth = 1.7 * u;
      ctx.beginPath();
      for (const b of gulls) {
        const x = (((t / 46000 + b.x) % 1.2) * 0.7 + 0.28) * W;
        const y = (b.y + 0.008 * wave(t, 5200, b.p)) * H;
        const flap = (0.35 + 0.45 * wave(t, 1100, b.p)) * b.size * u;
        const r = b.size * u;
        ctx.moveTo(x - r, y - flap);
        ctx.quadraticCurveTo(x - r * 0.4, y - flap * 0.9, x, y);
        ctx.quadraticCurveTo(x + r * 0.4, y - flap * 0.9, x + r, y - flap);
      }
      ctx.stroke();
      surf.forEach((img, i) => {
        const x = -W * 0.1 + wave(t, 15000 - i * 2600, i) * W * 0.05;
        const y = H * (0.905 + i * 0.032) + wave(t, 6800 - i * 700, i * 1.4) * H * 0.012;
        ctx.globalAlpha = 1;
        ctx.drawImage(img, x, y);
      });
    };
  },

  // Folded curtains of light. Each fold is a soft tall picture; stretching and
  // fading neighbours out of step gives rays that ripple along the curtain.
  aurora(s) {
    const { ctx, W, H, u, rnd } = s;
    const ray = (low, high) => s.layer(48, 128, (g) => {
      const f = g.createLinearGradient(0, 0, 0, 128);
      f.addColorStop(0, `rgba(${high},0)`);
      f.addColorStop(0.45, `rgba(${high},0.34)`);
      f.addColorStop(0.84, `rgba(${low},0.95)`);
      f.addColorStop(0.92, `rgba(${low},0.6)`);
      f.addColorStop(1, `rgba(${low},0)`);
      g.fillStyle = f;
      g.fillRect(0, 0, 48, 128);
      const m = g.createLinearGradient(0, 0, 48, 0); // soften the sides
      m.addColorStop(0, 'rgba(0,0,0,0)');
      m.addColorStop(0.5, 'rgba(0,0,0,1)');
      m.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalCompositeOperation = 'destination-in';
      g.fillStyle = m;
      g.fillRect(0, 0, 48, 128);
    });
    const front = ray('99,245,200', '92,150,230');
    const rear = ray('112,140,235', '190,120,220');
    const back = s.layer(W, H, (g) => starField(g, s, 170, '#e4f4ff', 0.8));
    const land = s.layer(W, H, (g) => {
      const lake = g.createLinearGradient(0, H * 0.27, 0, H);
      lake.addColorStop(0, 'rgba(60,170,150,0)');
      lake.addColorStop(0.14, 'rgba(60,170,150,0.24)');
      lake.addColorStop(0.5, 'rgba(26,80,96,0.2)');
      lake.addColorStop(1, 'rgba(8,20,34,0)');
      g.fillStyle = lake;
      g.fillRect(0, H * 0.27, W, H);
      ridge(g, s, 0.215, 0.035, '#081422', 6, '', 0.27);
      pines(g, s, '#050d17', '');
    });
    const curtain = (img, n, { base, height, drift, alpha, seed }) => (t) => {
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1);
        const fold = Math.sin(x * 9 + t / drift + seed) * 0.5 + Math.sin(x * 21 - t / (drift * 0.6) + seed) * 0.28;
        const shimmer = 0.5 + 0.5 * Math.sin(x * 47 + t / 900 + seed * 3) * Math.sin(x * 13 - t / 2300);
        const swell = 0.62 + 0.38 * Math.sin(x * 4.2 - t / 6100 + seed);
        const bottom = (base + fold * 0.045) * H;
        const h = height * H * (0.75 + 0.4 * shimmer);
        const px = (x * 1.08 - 0.04 + fold * 0.014) * W;
        s.put(img, px, bottom - h / 2, (W / n) * 3.4, h, alpha * swell * (0.35 + 0.65 * shimmer));
      }
    };
    const far = curtain(rear, 34, { base: 0.13, height: 0.24, drift: 5200, alpha: 0.62, seed: 2 });
    const near = curtain(front, 46, { base: 0.185, height: 0.26, drift: 3900, alpha: 0.72, seed: 0 });
    const star = s.glow('228,244,255', 0.12);
    const twinkles = list(8, () => ({ x: 0.3 + rnd() * 0.65, y: rnd() * 0.15, p: rnd() * TAU }));
    return (t) => {
      ctx.drawImage(back, 0, 0);
      for (const k of twinkles) s.put(star, k.x * W, k.y * H, 9 * u, 9 * u, 0.5 + 0.5 * wave(t, 4300, k.p));
      ctx.globalCompositeOperation = 'lighter';
      far(t);
      near(t);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.drawImage(land, 0, 0);
    };
  },

  // A cabinet attract screen: slatted sun, jagged range, and a grid that keeps
  // driving toward you through the gaps between the cards.
  arcade(s) {
    const { ctx, W, H, u, rnd } = s;
    const vx = FOCUS_X * W;
    const hy = H * HORIZON;
    const halo = s.glow('255,92,160');
    const star = s.glow('190,240,255', 0.2);
    const back = s.layer(W, H, (g) => {
      starField(g, s, 90, '#cfeeff', 0.7);
      const sun = s.layer(150 * u, 150 * u, (c, w) => {
        const f = c.createLinearGradient(0, 0, 0, w);
        f.addColorStop(0, '#ffd98a');
        f.addColorStop(0.5, '#ff7d8f');
        f.addColorStop(1, '#d53fa8');
        c.fillStyle = f;
        disc(c, w / 2, w / 2, w / 2);
        c.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 6; i++) c.fillRect(0, w * (0.4 + i * 0.075), w, w * (0.01 + i * 0.006));
      });
      g.drawImage(sun, vx - 75 * u, hy - 98 * u);
      const floor = g.createLinearGradient(0, hy, 0, H);
      floor.addColorStop(0, '#43155f');
      floor.addColorStop(0.35, '#1d0c3b');
      floor.addColorStop(1, '#0d0720');
      g.fillStyle = floor;
      g.fillRect(0, hy, W, H - hy);
      range(g, s, 0.3, 0.485, hy);
      range(g, s, 0.715, 1.02, hy);
      g.globalAlpha = 0.3; // faint behind the clock
      range(g, s, -0.02, 0.24, hy);
      g.globalAlpha = 1;
      g.strokeStyle = 'rgba(77,240,255,0.42)';
      g.lineWidth = 1.2 * u;
      g.beginPath();
      for (let i = -34; i <= 34; i++) {
        g.moveTo(vx + i * 9 * u, hy);
        g.lineTo(vx + i * 150 * u, H);
      }
      g.stroke();
    });
    const twinkles = list(12, () => ({ x: 0.3 + rnd() * 0.68, y: rnd() * 0.13, p: rnd() * TAU }));
    const lines = 16;
    return (t) => {
      s.put(halo, vx, hy - 24 * u, 420 * u, 300 * u, 0.36 + 0.06 * wave(t, 4200));
      ctx.globalAlpha = 1;
      ctx.drawImage(back, 0, 0);
      for (const k of twinkles) s.put(star, k.x * W, k.y * H, 8 * u, 8 * u, 0.5 + 0.5 * wave(t, 2900, k.p));
      const go = (t / 1500) % 1;
      ctx.fillStyle = '#ff5cc8';
      for (let i = 0; i < lines; i++) {
        const z = (i + go) / lines;
        const y = hy + (H - hy) * z ** 2.4;
        ctx.globalAlpha = 0.3 + 0.6 * z;
        ctx.fillRect(0, y, W, (0.7 + 2 * z) * u);
      }
      ctx.globalAlpha = 0.95;
      ctx.fillRect(0, hy - u, W, 1.8 * u);
    };
  },

  // A record turning under a warm lamp, dust in the light, and an amplifier's
  // level meters along the bottom edge. The meters are decoration, not audio.
  vinyl(s) {
    const { ctx, W, H, u, rnd } = s;
    const cx = FOCUS_X * W;
    const cy = H * -0.035;
    const R = H * 0.225;
    const lamp = s.glow('255,190,110');
    const mote = s.glow('255,222,170', 0.25);
    const disk = s.layer(R * 2, R * 2, (g, w) => {
      const c = w / 2;
      g.fillStyle = '#0b0807';
      disc(g, c, c, c - 1);
      for (let r = c * 0.4; r < c * 0.97; r += 2.1 * u) {
        g.strokeStyle = `rgba(255,226,190,${(0.05 + rnd() * 0.12).toFixed(3)})`;
        g.lineWidth = u * 0.8;
        g.beginPath();
        g.arc(c, c, r, 0, TAU);
        g.stroke();
      }
      for (const r of [0.55, 0.74]) { // gaps between songs
        g.strokeStyle = 'rgba(0,0,0,0.85)';
        g.lineWidth = 3 * u;
        g.beginPath();
        g.arc(c, c, c * r, 0, TAU);
        g.stroke();
      }
      g.fillStyle = '#c9613f';
      disc(g, c, c, c * 0.36);
      g.fillStyle = '#f0c890';
      for (let i = 0; i < 12; i++) { // label ticks, so you can see it turn
        g.save();
        g.translate(c, c);
        g.rotate((i / 12) * TAU);
        g.fillRect(-1.6 * u, c * 0.24, 3.2 * u, c * (i % 3 ? 0.05 : 0.1));
        g.restore();
      }
      g.fillStyle = '#1a1210';
      disc(g, c, c, c * 0.04);
    });
    // Light on the grooves stays put while the record turns beneath it.
    const sheen = s.layer(R * 2, R * 2, (g, w) => {
      const c = w / 2;
      for (const [angle, a] of [[1.0, 0.34], [2.25, 0.22]]) {
        for (let k = -9; k <= 9; k++) {
          g.fillStyle = `rgba(255,214,160,${((a / 9) * (1 - Math.abs(k) / 10)).toFixed(4)})`;
          g.beginPath();
          g.moveTo(c, c);
          g.arc(c, c, c * 0.975, angle - 0.03 * (10 - Math.abs(k)), angle + 0.03 * (10 - Math.abs(k)));
          g.fill();
        }
      }
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      disc(g, c, c, c * 0.37);
    });
    const arm = s.layer(W, H * 0.3, (g) => {
      const px = cx + R * 1.32;
      g.lineCap = 'round';
      g.strokeStyle = '#8d7760';
      g.lineWidth = 4.2 * u;
      g.beginPath();
      g.moveTo(px, 0);
      g.quadraticCurveTo(px - 2 * u, H * 0.09, cx + R * 0.74, H * 0.118);
      g.stroke();
      g.strokeStyle = '#d9c3a2';
      g.lineWidth = 1.4 * u;
      g.stroke();
      g.save();
      g.translate(cx + R * 0.72, H * 0.12);
      g.rotate(-0.28);
      g.fillStyle = '#e8d3b0';
      g.fillRect(-13 * u, -4.5 * u, 20 * u, 9 * u);
      g.restore();
    });
    const motes = list(40, () => ({ x: rnd(), y: rnd(), r: 3 + rnd() ** 2 * 13, p: rnd() * TAU, v: 0.00001 + rnd() * 0.00002 }));
    const steps = 7;
    const bars = 26;
    const left = 0.27 * W; // sits in the clear space between the footer text and its buttons
    const mw = (0.46 * W) / bars;
    const mh = H * 0.076;
    const meter = s.layer(mw, mh, (g, w, h) => {
      const step = h / steps;
      for (let i = 0; i < steps; i++) { // amber at the base, red at the top
        g.fillStyle = i > 5 ? '#e0603a' : i > 3 ? '#e89a4a' : '#c98d4e';
        g.globalAlpha = 0.75 - i * 0.03;
        g.fillRect(w * 0.14, h - (i + 0.72) * step, w * 0.72, step * 0.5);
      }
    });
    const levels = list(bars, (i) => ({ p: rnd() * TAU, every: 900 + rnd() * 1500, reach: 0.62 + 0.38 * Math.sin((i / bars) * Math.PI * 3) ** 2 }));
    return (t, dt) => {
      s.put(lamp, W * 0.95, H * 0.02, W * 0.95, H * 1.3, 0.38 + 0.05 * wave(t, 7000));
      s.put(lamp, W * 0.02, H * 1.02, W * 0.5, H * 0.9, 0.2);
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.translate(cx + wave(t, 1800) * 0.6 * u, cy); // a slightly warped pressing
      ctx.rotate(((t / 3600) % 1) * TAU);
      ctx.drawImage(disk, -R, -R);
      ctx.restore();
      s.put(sheen, cx, cy, R * 2, R * 2, 0.92);
      ctx.globalAlpha = 1;
      ctx.drawImage(arm, 0, 0);
      ctx.globalAlpha = 0.8;
      levels.forEach((l, i) => {
        const swell = 0.75 + 0.25 * wave(t, 4300, i * 0.35);
        const level = l.reach * swell * (0.65 + 0.35 * wave(t, l.every, l.p));
        const lit = Math.max(1, Math.round(level * steps)) / steps; // whole lamps only
        const src = meter.height * lit;
        ctx.drawImage(meter, 0, meter.height - src, meter.width, src, left + i * mw, H - mh * lit, mw, mh * lit);
      });
      for (const m of motes) {
        m.y -= m.v * dt;
        if (m.y < -0.02) m.y = 1.02;
        const x = (m.x + wave(t, 19000, m.p) * 0.02) * W;
        s.put(mote, x, m.y * H, m.r * u, m.r * u, (0.2 + 0.5 * m.x) * (0.65 + 0.35 * wave(t, 5200, m.p)));
      }
    };
  },
};

export const SCENE_NAMES = Object.keys(scenes);

// Painters below run once per scene, never inside a frame.

function disc(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

function starField(g, { W, H, u, rnd }, n, color, bright) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    g.globalAlpha = (0.2 + rnd() * 0.8) * bright;
    disc(g, rnd() * W, rnd() ** 1.4 * H * 0.7, (0.4 + rnd() ** 3 * 1.2) * u);
  }
  g.globalAlpha = 1;
}

// Soft light is painted strong and small, then stretched once at low strength. Stacking many
// faint gradients at full size leaves a visible grid on a half resolution canvas.
function milkyWay(g, s, rgb) {
  const { W, H, u, rnd } = s;
  const k8 = 1 / 8;
  const band = s.layer(Math.ceil(W * k8), Math.ceil(H * 0.5 * k8), (b) => {
    for (let i = 0; i < 90; i++) {
      const k = rnd();
      const x = W * (0.3 + k * 0.62) * k8;
      const y = (H * (0.25 - k * 0.24) + (rnd() - 0.5) * H * 0.07) * k8;
      const r = (45 + rnd() * 70) * u * k8;
      const f = b.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, `rgba(${rgb},0.12)`);
      f.addColorStop(1, `rgba(${rgb},0)`);
      b.fillStyle = f;
      disc(b, x, y, r);
    }
  });
  g.globalAlpha = 0.24;
  g.drawImage(band, 0, 0, W, H * 0.5);
  g.globalAlpha = 1;
}

function crescent(g, s, x, y, r, color, halo) {
  const light = s.layer(64, 64, (l) => {
    const f = l.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, `rgba(${halo},${(1 - i / 8) ** 2.4})`);
    l.fillStyle = f;
    l.fillRect(0, 0, 64, 64);
  });
  g.globalAlpha = 0.34;
  g.drawImage(light, x - r * 5, y - r * 5, r * 10, r * 10);
  g.globalAlpha = 1;
  const moon = s.layer(r * 2 + 4, r * 2 + 4, (m, w) => {
    m.fillStyle = color;
    disc(m, w / 2, w / 2, r);
    m.globalCompositeOperation = 'destination-out';
    disc(m, w / 2 + r * 0.46, w / 2 - r * 0.2, r * 0.9);
  });
  g.drawImage(moon, x - moon.width / 2, y - moon.height / 2);
}

// A line of hills filled down to the bottom of the screen, or to `floor`.
function ridge(g, { W, H }, base, height, color, seed, snow = '', floor = 1) {
  const r = mulberry(seed * 131);
  const p = [r() * TAU, r() * TAU, r() * TAU, r() * TAU];
  const y = (x) => {
    const k = x / W;
    const n = Math.sin(k * 7 + p[0]) * 0.5 + Math.abs(Math.sin(k * 15 + p[1])) * -0.5
      + Math.sin(k * 41 + p[2]) * 0.13 + Math.sin(k * 97 + p[3]) * 0.05;
    return (base + n * height * 0.6) * H;
  };
  g.beginPath();
  g.moveTo(0, H * floor);
  for (let x = 0; x <= W + 3; x += 3) g.lineTo(x, y(x));
  g.lineTo(W + 3, H * floor);
  g.closePath();
  if (snow) {
    const f = g.createLinearGradient(0, (base - height * 0.6) * H, 0, (base + height * 0.7) * H);
    f.addColorStop(0, snow);
    f.addColorStop(1, color);
    g.fillStyle = f;
  } else {
    g.fillStyle = color;
  }
  g.fill();
}

// Fir trees standing in the side margins, where no card covers them.
function pines(g, { W, H, u }, color, snow) {
  const r = mulberry(77);
  for (const side of [0, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = (side ? 1 : 0) * W + (side ? -1 : 1) * (i * 0.0125 - 0.006) * W;
      const h = H * (0.62 - i * 0.085 + r() * 0.05);
      const w = h * 0.19;
      const top = H * 1.02 - h;
      for (let tier = 0; tier < 8; tier++) {
        const k = tier / 8;
        const ty = top + h * k * 0.92;
        const tw = w * (0.22 + k * 0.78);
        const th = h * 0.19;
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(x, ty);
        g.quadraticCurveTo(x + tw * 0.2, ty + th * 0.7, x + tw / 2, ty + th);
        g.lineTo(x - tw / 2, ty + th);
        g.quadraticCurveTo(x - tw * 0.2, ty + th * 0.7, x, ty);
        g.fill();
        if (snow) {
          g.strokeStyle = snow;
          g.lineWidth = 1.1 * u;
          g.beginPath();
          g.moveTo(x, ty + 1);
          g.quadraticCurveTo(x - tw * 0.2, ty + th * 0.7, x - tw / 2, ty + th);
          g.stroke();
        }
      }
    }
  }
}

// Snow-roofed houses along the hill beside the clock, a church in the middle.
// Fills `windows` with where the lit ones are, so a scene can make them glow.
function village(g, { W, H, u }, base, windows) {
  const r = mulberry(41);
  const y0 = base * H + 12 * u;
  for (let i = 0; i < 11; i++) {
    const x = (0.4 + i * 0.045 + r() * 0.012) * W;
    const church = i === 5;
    const w = (church ? 20 : 24 + r() * 14) * u;
    const h = (church ? 40 : 17 + r() * 9) * u;
    const roof = (church ? 34 : 13) * u;
    const top = y0 - h;
    g.fillStyle = ['#4a2f2c', '#3b3340', '#52402f'][i % 3];
    g.fillRect(x - w / 2, top, w, h + 14 * u);
    g.fillStyle = '#eaf3fa';
    g.beginPath();
    g.moveTo(x - w / 2 - 3 * u, top);
    g.lineTo(x, top - roof);
    g.lineTo(x + w / 2 + 3 * u, top);
    g.fill();
    g.fillStyle = '#ffd98a';
    for (const side of church ? [0] : [-0.24, 0.24]) g.fillRect(x + side * w - 2 * u, top + 5 * u, 4 * u, 6 * u);
    windows.push({ x, y: top + 8 * u });
  }
}

// Wireframe peaks for the arcade horizon, from x0 to x1 (0 to 1).
function range(g, { W, H, u }, x0, x1, base) {
  const r = mulberry(Math.round(x0 * 1000) + 500);
  const n = 7;
  const pts = Array.from({ length: n + 1 }, (_, i) => ({
    x: (x0 + ((x1 - x0) * i) / n) * W,
    y: base - (i === 0 || i === n ? 0 : (0.025 + r() * 0.075) * H),
  }));
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  g.closePath();
  g.fillStyle = '#1a0a35';
  g.fill();
  g.strokeStyle = 'rgba(255,92,200,0.85)';
  g.lineWidth = 1.3 * u;
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  for (let i = 1; i < n; i++) {
    g.moveTo(pts[i].x, pts[i].y);
    g.lineTo((pts[i].x + pts[i + 1].x) / 2, base);
    g.moveTo(pts[i].x, pts[i].y);
    g.lineTo((pts[i].x + pts[i - 1].x) / 2, base);
  }
  g.stroke();
}

function shootingStar({ ctx, W, H, u }, t, every) {
  const turn = Math.floor(t / every);
  const k = (t % every) / 900;
  if (k > 1) return;
  const r = mulberry(turn + 11);
  const x = (0.4 + r() * 0.35 + k * 0.16) * W;
  const y = (0.01 + r() * 0.05 + k * 0.1) * H;
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { // three strokes stand in for a fading tail
    const len = (22 + i * 26) * u * Math.sin(k * Math.PI);
    ctx.globalAlpha = Math.sin(k * Math.PI) * (0.85 - i * 0.27);
    ctx.lineWidth = (2 - i * 0.45) * u;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len, y - len * 0.36);
    ctx.stroke();
  }
}

function mulberry(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
