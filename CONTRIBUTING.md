# Contributing

Pull requests are welcome, especially:

- A menu that moved after an update (say which device and version)
- A playlist idea or a theme
- A calendar case the reader misses, with a test in `tests/ics.test.js`
- Translations of the guide

## Rules

- **Made-up data only.** Every name, event, place and screenshot in this repo is sample data, and every picture says so on the image. Never a real calendar, address or person.
- **Write for someone holding a remote.** Short sentences, the exact menu path (`Settings › System › About`), one action per step, a "Done when" list at the end.
- **No em dashes.** Use a period, a comma or a colon. The check enforces it.
- **Reversible steps only.** Anything that changes the TV needs its undo line next to it.
- **Pictures are drawn, not captured.** Edit `mocks/index.html`, then run `node scripts/render-mocks.mjs` and `python3 scripts/shrink-images.py`.

## Before you push

```
npm test
npm run check
```
