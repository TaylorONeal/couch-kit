# Contributing

Pull requests are welcome, and so are reports that a step did not match your TV. By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). Contributions are released under the [MIT license](LICENSE).

## Set up

You need [Node](https://nodejs.org) 20 or newer. There is nothing to install.

```
git clone https://github.com/TaylorONeal/couch-kit.git
cd couch-kit
npm test
node scripts/serve.mjs    # then open http://localhost:8788/?demo=1
```

To send a change, fork the repo, work on a branch, and open a pull request. [How the board works](docs/architecture.md) explains the code and how to add a theme.

## Good first contributions

- A **device report**: which steps and themes worked on your TV. We have not tried them all.
- A menu that moved after an update (say which device and version)
- A playlist idea or a theme
- A calendar case the reader misses, with a test in `tests/ics.test.js`
- Translations of the guide

## Rules

- **Made-up data only.** Every name, event, place and screenshot in this repo is sample data, and every picture says so on the image. Never a real calendar, address or person.
- **Write for someone holding a remote.** Short sentences, the exact menu path (`Settings › System › About`), one action per step, a "Done when" list at the end.
- **No em dashes.** Use a period, a comma or a colon. The check enforces it.
- **Reversible steps only.** Anything that changes the TV needs its undo line next to it.
- **Pictures are drawn, not captured.** Edit `mocks/index.html`, then run `node scripts/render-mocks.mjs` and `python3 scripts/shrink-images.py`. The first needs Playwright (see the note at its top) and the second needs Pillow (`pip install pillow`).
- **Facts need a source.** Link to where you found a price, limit or device spec, or say that you saw it on your own device.
- **Themes stay cheap.** `tests/sky.test.js` holds every scene to the drawing budget.

## Before you push

```
npm test
npm run check
```
