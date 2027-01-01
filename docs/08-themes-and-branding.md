# 8. Fun themes and house branding

**Time:** 10 minutes, and as much tweaking as you want later.

![The board in all ten themes, sample data](images/themes.png)

The board has ten themes. Each one is a colour palette plus an animated scene drawn in the space around the cards.

## Ten built-in themes

| Theme | The scene | When it fits |
|---|---|---|
| `quiet` | Crescent moon, drifting clouds and mist over mountain ridges, with the odd shooting star (default) | Any evening |
| `snow` | Full moon, snowy hills and pines, with snow falling behind the cards | December and winter |
| `christmas` | Coloured bulbs along the top, a snowy village with lit windows, a trimmed tree at each side | Whenever you say so. Nothing turns it on for you |
| `ember` | Flames along the bottom edge with sparks rising off them | January, February, cozy nights |
| `aurora` | Green and violet curtains over a dark ridge, a lake and pines | Spring nights, northern sky mood |
| `beach` | Sunset on the horizon, birds, sea glints and slow waves in front | Summer, or escaping winter |
| `vinyl` | A spinning record and tonearm, a warm lamp, dust in the light and a level meter | Music nights, live radio, dinner |
| `arcade` | Striped neon sun, wireframe mountains and a grid that scrolls toward you | Game night, Friday evenings |
| `tape` | Colour bars on a worn VHS tape, bent by a rolling tracking line | Halloween week, retro movie nights |
| `terminal` | Falling columns of green glyphs on an old phosphor screen | For anyone who loves the command line |

Preview any theme instantly without editing files by adding `?theme=aurora` (or `arcade`, `vinyl`, `ember`, etc.) to your board URL.

## Built for a small graphics chip

Every scene in `board/sky.js` keeps to the same budget:
- One single `<canvas>`, drawn at **half resolution** and capped at **30 frames per second**.
- Soft art (moons, clouds, glows, hills) is painted **once** when the theme loads. Each frame only moves those pictures around, with **no more than 110 draws** and no more than 90 particles.
- It stops completely while the page is hidden.
- Cards are nearly opaque (`0.90` or higher) with **no** CSS `backdrop-filter: blur()`, so text stays readable from the couch.
- Respects system reduced motion automatically, and includes a **Pause sky** button in the footer so anyone can freeze the background with the remote. The board remembers that choice.

The budget is enforced by `tests/sky.test.js`. We have measured it in a slowed-down desktop browser, not on every stick. If a theme stutters on yours, press **Pause sky** and [tell us which device](../CONTRIBUTING.md).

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

## Christmas, only when you choose it

The sample December season uses `snow`. For Christmas, pick `"theme": "christmas"`, or give it its own dates **above** the `snow` line, since the first match wins:

```json
{ "from": "12-10", "to": "12-26", "theme": "christmas" }
```

The radio follows. The two sample Christmas stations carry `"theme": "christmas"`, so they lead the **Live radio** buttons while the theme is on and are gone the rest of the year. Any station can [belong to a theme](06-channels-radio-webcams.md#stations-for-one-theme) this way.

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

Then add `'forest'` to the `THEMES` array at the top of `board/logic.js`. It uses the `quiet` scene unless you also add your own in `board/sky.js`. [Architecture](architecture.md#adding-a-sky-scene) explains how.

## Match your launcher to your board

In **Projectivy Settings › Appearance › Wallpaper**, pick a deep solid color or subtle gradient (or a custom photo if you unlocked Projectivy Premium) that matches your favorite board theme. 

## Done when

- [ ] Your house name and monogram appear in the top right.
- [ ] `theme` is set to `auto` with your favorite seasons, or pinned to a theme you love.

Next: [9. Make your own screensavers](09-screensavers.md)
