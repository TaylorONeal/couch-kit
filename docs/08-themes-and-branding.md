# 8. Fun themes and house branding

**Time:** 15 minutes, and as much tweaking as you want later.

![The board in all nine themes, sample data](images/themes.png)

Apple TV looks clean, but it always looks like Apple's living room, not yours. Couch Kit includes **nine crisp, fun themes** that give your TV real personality while staying light enough to run smoothly on a $40 stick.

## Nine built-in themes

| Theme | The vibe | When it fits |
|---|---|---|
| `quiet` | Deep midnight blue with softly breathing stars (default) | Any evening |
| `snow` | Gentle snowfall behind opaque cards, never over text | December and winter |
| `ember` | Warm fireplace glow from below with rising sparks | January, February, cozy nights |
| `aurora` | Crisp emerald and violet northern lights ribbons | Spring nights, northern sky mood |
| `beach` | Warm coral sunset sky with slow ocean waves | Summer, or escaping winter |
| `vinyl` | Espresso and warm amber hi-fi lounge with subtle record grooves | Music nights, live radio, dinner |
| `arcade` | Midnight synthwave horizon grid with crisp cyan and magenta glow | Game night, Friday evenings |
| `tape` | 1985 VHS deck with subtle tracking bar and PLAY badge | Halloween week, retro movie nights |
| `terminal` | 1977 green-phosphor CRT with scanlines | For anyone who loves the command line |

Preview any theme instantly without editing files by adding `?theme=aurora` (or `arcade`, `vinyl`, `ember`, etc.) to your board URL.

## Built to never lag on a 2 GB stick

Every scene in `board/sky.js` follows a strict GPU budget:
- One single `<canvas>`, drawn at **half resolution** and capped at **30 frames per second**.
- **Under 90 moving particles** (or just a few geometric lines/ribbons).
- Nearly opaque cards (`0.90` to `0.94` opacity) with **no** expensive CSS `backdrop-filter: blur()` so text stays razor-sharp from the couch.
- Respects system reduced motion automatically, and includes a **Pause sky** button in the footer so anyone can freeze the background with the remote.

## Let the calendar pick your themes

Set `"theme": "auto"` in `board/config.json` and define your seasonal schedule. The first matching range wins; otherwise `fallbackTheme` is used:

```json
"theme": "auto",
"seasons": [
  { "from": "12-01", "to": "12-31", "theme": "snow" },
  { "from": "01-01", "to": "02-28", "theme": "ember" },
  { "from": "03-01", "to": "04-30", "theme": "aurora" },
  { "from": "06-01", "to": "08-31", "theme": "beach" },
  { "from": "10-20", "to": "10-31", "theme": "tape" }
],
"fallbackTheme": "quiet"
```

Dates use `MM-DD` in your home time zone and can wrap across New Year (`"from": "12-20", "to": "01-05"`).

## Your house, branded

A quiet monogram in the corner gives the screen ownership without shouting:

- `brand.name`: your household name ("Maple House", "The Lantern Room", your street name, or cabin name).
- `brand.mark`: 2 or 3 letters inside the circular monogram.
- `brand.greeting`: `true` shows "Good morning", "Good evening", and "Up late"; `false` hides it.

## Make your own theme in 3 minutes

Themes are CSS custom properties in `board/style.css`. Copy one line, give it a name, and tune the palette:

```css
.theme-forest { --bg: #0b1a12; --bg2: #1d3b2a; --accent: #9fe0a8; --accent2: #f2c46d; --card: rgba(14, 34, 24, 0.94); }
```

Then add `'forest'` to the `THEMES` array at the top of `board/logic.js`. It automatically uses the calm starfield scene unless you also add a custom canvas scene in `board/sky.js`.

## Match your launcher to your board

In **Projectivy Settings › Appearance › Wallpaper**, pick a deep solid color or subtle gradient (or a custom photo if you unlocked Projectivy Premium) that matches your favorite board theme. Jumping between Projectivy and TV Bro will feel like one unified system.

## Done when

- [ ] Your house name and monogram appear in the top right.
- [ ] `theme` is set to `auto` with your favorite seasons, or pinned to a theme you love.

Next: [9. Make your own screensavers](09-screensavers.md)
