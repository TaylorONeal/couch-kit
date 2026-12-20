// Background scenes, one per theme, drawn on a single canvas.
// Cheap on purpose: a TV stick has a small GPU. At most 90 particles,
// 30 frames a second, half resolution, and one still frame if the
// viewer asked for reduced motion.

let raf = 0;

export function startSky(canvas, theme) {
  cancelAnimationFrame(raf);
  const ctx = canvas.getContext('2d');
  const scale = 0.5;
  const size = () => {
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
  };
  size();
  addEventListener('resize', size);
  const W = () => canvas.width;
  const H = () => canvas.height;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('now');
  const rnd = mulberry(7);

  const scenes = {
    quiet() {
      const stars = Array.from({ length: 50 }, () => ({ x: rnd(), y: rnd() * 0.6, r: 0.4 + rnd() * 1.1, p: rnd() * 6 }));
      return (t) => {
        ctx.clearRect(0, 0, W(), H());
        for (const s of stars) {
          ctx.globalAlpha = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(t / 2400 + s.p));
          dot(s.x * W(), s.y * H(), s.r, '#cfd8ff');
        }
        ctx.globalAlpha = 1;
      };
    },
    snow() {
      const flakes = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd(), r: 0.6 + rnd() * 2.2, v: 0.00006 + rnd() * 0.00012, p: rnd() * 6 }));
      return (t, dt) => {
        ctx.clearRect(0, 0, W(), H());
        for (const f of flakes) {
          f.y += f.v * dt * (0.6 + f.r / 3);
          if (f.y > 1.02) { f.y = -0.02; f.x = rnd(); }
          const x = (f.x + Math.sin(t / 3000 + f.p) * 0.01) * W();
          ctx.globalAlpha = 0.35 + f.r / 5;
          dot(x, f.y * H(), f.r, '#ffffff');
        }
        ctx.globalAlpha = 1;
      };
    },
    ember() {
      const sparks = Array.from({ length: 60 }, () => ({ x: rnd(), y: 1 - rnd() * 0.5, r: 0.6 + rnd() * 1.6, v: 0.00004 + rnd() * 0.0001, p: rnd() * 6 }));
      return (t, dt) => {
        ctx.clearRect(0, 0, W(), H());
        const g = ctx.createRadialGradient(W() / 2, H() * 1.15, 10, W() / 2, H() * 1.15, H() * (0.85 + 0.03 * Math.sin(t / 700) + 0.02 * Math.sin(t / 230)));
        g.addColorStop(0, 'rgba(255,140,40,0.55)');
        g.addColorStop(0.5, 'rgba(180,50,20,0.18)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W(), H());
        for (const s of sparks) {
          s.y -= s.v * dt;
          if (s.y < 0.35) { s.y = 1.02; s.x = 0.3 + rnd() * 0.4; }
          const x = (s.x + Math.sin(t / 900 + s.p) * 0.015) * W();
          ctx.globalAlpha = Math.max(0, (s.y - 0.35) * 1.4);
          dot(x, s.y * H(), s.r, '#ffb35c');
        }
        ctx.globalAlpha = 1;
      };
    },
    terminal() {
      const cols = 48;
      const drops = Array.from({ length: cols }, () => rnd());
      return (t, dt) => {
        ctx.clearRect(0, 0, W(), H());
        ctx.fillStyle = '#39ff8b';
        for (let i = 0; i < cols; i++) {
          drops[i] = (drops[i] + dt * 0.00003 * (1 + (i % 3))) % 1;
          ctx.globalAlpha = 0.08;
          ctx.fillRect((i + 0.5) * (W() / cols), drops[i] * H(), 1.5, 10);
        }
        ctx.globalAlpha = 1;
      };
    },
    tape() {
      return (t) => {
        ctx.clearRect(0, 0, W(), H());
        const y = ((t / 40) % (H() + 60)) - 30;
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(0, y, W(), 14);
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        for (let i = 0; i < 40; i++) ctx.fillRect(rnd() * W(), rnd() * H(), 2, 1);
      };
    },
    beach() {
      return (t) => {
        ctx.clearRect(0, 0, W(), H());
        for (let band = 0; band < 3; band++) {
          ctx.beginPath();
          const base = H() * (0.8 + band * 0.07);
          ctx.moveTo(0, H());
          for (let x = 0; x <= W(); x += 8) {
            ctx.lineTo(x, base + Math.sin(x / (60 + band * 20) + t / (1800 - band * 300)) * (5 + band * 2));
          }
          ctx.lineTo(W(), H());
          ctx.fillStyle = ['rgba(64,200,220,0.18)', 'rgba(40,150,190,0.22)', 'rgba(20,90,140,0.3)'][band];
          ctx.fill();
        }
      };
    },
  };

  function dot(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const draw = (scenes[theme] || scenes.quiet)();
  let last = performance.now();
  let acc = 0;
  const frame = (t) => {
    const dt = t - last;
    last = t;
    acc += dt;
    if (acc >= 33) { draw(t, acc); acc = 0; }
    raf = requestAnimationFrame(frame);
  };
  if (still) draw(1000, 16);
  else raf = requestAnimationFrame(frame);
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
