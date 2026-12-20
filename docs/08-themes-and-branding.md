# 8. Themes and branding

**Time:** 15 minutes, and as long as you like after that.

![The board in all six themes, sample data](images/themes.png)

## Six themes

| Theme | The idea | When it fits |
|---|---|---|
| `quiet` | Deep blue, a few stars breathing. The default | Any day |
| `snow` | Snow falling behind the cards, never over them | December |
| `ember` | The warm glow of a fire from below, sparks drifting up | January and February, or any cold night |
| `terminal` | A 1977 green-phosphor terminal, scanlines included | For the person who misses the command line |
| `tape` | A 1985 VHS tape with a PLAY mark by the clock | Halloween week, movie nights |
| `beach` | A sunset sky with slow waves at the bottom | Summer, or a winter you want to forget |

Try any of them without editing anything: add `?theme=ember` to the board address.

All of them are drawn to be cheap for a small TV stick: under 100 moving dots, 30 frames a second, half resolution. If the TV's accessibility setting asks for less motion, every theme holds still.

## Let the calendar pick

Set `"theme": "auto"` in `config.json` and list your seasons. The first one that matches today wins; if none does, `fallbackTheme` is used.

```json
"theme": "auto",
"seasons": [
  { "from": "12-01", "to": "12-31", "theme": "snow" },
  { "from": "01-01", "to": "02-28", "theme": "ember" },
  { "from": "06-01", "to": "08-31", "theme": "beach" },
  { "from": "10-20", "to": "10-31", "theme": "tape" }
],
"fallbackTheme": "quiet"
```

Dates are `MM-DD` in your home time zone. A season can wrap the new year: `"from": "12-20", "to": "01-05"`.

Pair a season with a playlist for the full effect: snow on the board, **Snowy cabin** on YouTube, a hot drink. That is the whole holiday special.

## Your house, branded

A small mark in the corner makes a screen feel like it belongs somewhere, the way a good hotel lobby does without shouting.

- `brand.name`: your household name. "Maple House", "The Lantern Room", "Base Camp", your street name, the dog's name. Shown small, in capitals, top right.
- `brand.mark`: two or three letters for the round monogram next to it.
- `brand.greeting`: `true` shows "Good morning" and friends above the clock. `false` hides it.

Keep it a signature, not a headline: no taglines, no slogans. The content is the star.

## Make your own theme

Themes are a few colors in `board/style.css`. Copy one block, rename it, change the colors:

```css
.theme-forest { --bg: #0b1a12; --bg2: #1d3b2a; --accent: #9fe0a8; --accent2: #f2c46d; --card: rgba(14, 34, 24, 0.94); }
```

Then add `'forest'` to the `THEMES` list at the top of `board/logic.js`. It uses the quiet background scene unless you also add a scene in `board/sky.js`. Keep cards nearly opaque (`0.9` or more) so text stays easy to read from the couch.

## Match the rest of the TV

- **Launcher wallpaper:** take a screenshot of your board's theme colors and use a plain color or soft gradient as the launcher wallpaper, so moving from home screen to board feels like one place.
- **Screensaver:** your own photos in [step 9](09-screensavers.md) are the most personal theme there is.

## Done when

- [ ] Your house name and monogram are on the board.
- [ ] `theme` is `auto` with at least one season, or a theme you love.

Next: [9. Screensavers](09-screensavers.md)
