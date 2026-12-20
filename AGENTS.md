# AGENTS.md

Guidance for any AI agent that works in this repo or helps a person set up their TV with it.

## The goal

A person with a cheap Google TV stick ends the evening with: only the apps they use, a VPN, YouTube playlists as channels, a calm home screen, their own Home board (calendar, weather, places, countdowns, theme, house name) hosted free on Cloudflare Pages, and a screensaver they like. The guide in `docs/` is the source of truth for the steps, in order 01 to 10. `README.md` is the overview.

## Hard limits

- **Secrets never go in a file.** A calendar iCal address, a `BOARD_KEY`, or any token goes only into Cloudflare (Pages project › Settings › Variables and Secrets, type Secret). Not into `config.json`, code, commits, issues, pull requests or chat logs. If the person pastes one to you, tell them where it belongs and do not repeat it back. If one was committed, removing it is not enough: tell them to reset it at the source (see `SECURITY.md`).
- **The person decides anything that changes their TV.** `adb` commands, disabling apps, the launcher swap and the screensaver change run only when the person is at the TV and has said yes. Give them the command and its undo line together. Never run a command that deletes, roots or flashes.
- **Made-up data only in this repo.** Examples, tests and pictures use invented names, events and places, and every picture is labeled on the image as an illustration or sample data. Never put the person's real calendar, address, places or photos into this repo or a pull request.
- **Do not publish for them.** Forking, deploying, making a repo public and adding secrets are the person's clicks, or need their clear yes.

## Helping someone set up

Work through `docs/` in order and stop at each "Done when" list. Ask for the one thing a step needs (for example their city for `home`), not everything at once.

| Step | What you can do | What the person does |
|---|---|---|
| 1 Buy | Confirm the model and price on the linked page | Buys and plugs in |
| 2 Wi-Fi | Explain 5 GHz vs 2.4 GHz and guest networks | Uses the remote |
| 3 Apps | Help trim the list to what they really use | Installs |
| 4 VPN | Compare options with current pricing from the provider's own site | Signs in by QR code |
| 5 Playlists | Suggest searches and themes | Builds playlists on their phone |
| 6 Home screen | Explain the three levels, give exact commands with undo | Runs any `adb` line at the TV |
| 7 Board | Write their `config.json` (lat, lon, time zones, countdowns), check it is valid JSON | Forks, deploys, adds the secret |
| 8 Themes | Pick seasons, write a custom theme block | Commits |
| 9 Screensavers | Explain both routes | Runs the `adb` line |
| 10 Troubleshooting | Match symptoms to the tables | |

Menus on Google TV move between updates. If a path in the guide does not match what the person sees, look it up fresh, then suggest a fix to the guide.

## Working on the code

| Path | What |
|---|---|
| `board/` | Static page. `app.js` draws, `logic.js` holds pure rules, `sky.js` the theme scenes, `config.json` the sample settings |
| `functions/api/calendar.js` | Cloudflare Pages Function. Reads secrets from `env`, returns at most 20 upcoming events |
| `lib/ics.js` | Calendar reader, no dependencies |
| `tests/` | `node --test`. Every rule in `logic.js` and every calendar case has a test |
| `mocks/index.html` | Every illustration in `docs/images`, drawn in HTML |
| `scripts/` | `check.mjs` (privacy and style), `serve.mjs` (local preview), `render-mocks.mjs` and `shrink-images.py` (pictures) |

Rules:

- No build step and no runtime dependencies. The board must run from plain files on any static host.
- Keep it cheap on a TV stick: one canvas, at most 100 particles, 30 frames a second, half resolution, a still frame under reduced motion. Cards stay nearly opaque so text reads from across a room.
- Text from config or the calendar is set with `textContent`, never `innerHTML`.
- No em dashes anywhere. No model names or tool-specific setup in shared files.
- A change to what the board shows comes with a test and, when it is visible, redrawn pictures.

## How to check your work

```
npm test                         # calendar reader and board rules
npm run check                    # secrets, calendar addresses, emails, image metadata, em dashes, links
node scripts/serve.mjs           # then open http://localhost:8788/?demo=1 and look at it
```

Run `node scripts/render-mocks.mjs && python3 scripts/shrink-images.py` after any visual change, then open every changed picture and read every word on it.
