# AGENTS.md

Guidance for any AI agent that works in this repo or helps a person set up their TV and Home board.

## The goal

A person with an inexpensive **onn 4K** Google TV stick (or another compatible Google TV / Android TV device) finishes with:

1. **A calm everyday TV (Steps 1 to 4):** their priority apps (**YouTube, Netflix, Hulu, Disney+, DIRECTV, and Comcast / Xfinity Stream casting**) in one clean row on **Projectivy Launcher**, unwanted apps hidden without deleting them, and known quirks (like Netflix Back/Home exit and Xfinity casting) handled smoothly.
2. **Privacy and ambient channels (Steps 5 to 6):** a VPN with **split tunneling** for U.S. streaming/cable apps, YouTube playlists as ambient channels, live webcams, and live internet radio.
3. **Their own Cloudflare Pages Home board and screensavers (Steps 7 to 9):** private calendar, household to-dos, agent notes, cards and alerts, plain-English weather, places, countdowns, playable live radio, ten animated themes, and custom screensavers.

The guide in `docs/` is the source of truth, in order 01 to 10. `README.md` is the overview. `docs/ideas.md` holds the design principles and credits.

## Hard limits

- **Secrets never go in a file.** A calendar iCal address (`CALENDAR_ICS_URL`), `BOARD_FEED_URL`, `BOARD_KEY`, `BOARD_PUSH_KEY`, or any token goes only into Cloudflare Pages (Pages project › Settings › Variables and Secrets, type Secret). Never into `config.json`, code, commits, issues, pull requests, or chat logs. If the person pastes one to you, tell them where it belongs and do not repeat it back. If one was committed, removing it is not enough: tell them to reset it at the source (see `SECURITY.md`).
- **The person decides anything that changes their TV.** `adb` commands, disabling apps, the launcher swap, and the screensaver change run only when the person is at the TV and has said yes. Always provide the command and its undo line together. Never run a command that deletes, roots, or flashes.
- **Made-up data only in this repo.** Examples, tests, and pictures use invented names, events, and places, and every picture is labeled on the image as an illustration or sample data. Never put the person's real calendar, address, places, or photos into this public repo or a pull request.
- **Do not publish for them.** Forking, deploying to Cloudflare Pages, making a repo public, and adding secrets are the person's clicks, or need their clear yes.

## Helping someone set up

Work through `docs/` in order and pause at each "Done when" checklist. Ask for the one thing a step needs (for example their city for `home`, or which streaming/cable services they pay for), not everything at once.

| Step | What you can do | What the person does |
|---|---|---|
| 1 Buy | Help pick the right onn 4K model (or non-US compatible Google TV alternative) and check current links | Buys and plugs into wall power + HDMI extender |
| 2 Wi-Fi & setup | Explain 5 GHz vs 2.4 GHz, privacy toggles, and 0.5x animation scale | Uses the remote and Google Home app |
| 3 Everyday apps | Tailor the list (YouTube, Netflix, Hulu, Disney+, DIRECTV, Xfinity casting) and warn about known quirks early | Installs from Play Store / tests Xfinity cast |
| 4 Home screen | Explain Levels 1 to 3, how to hide apps while keeping access, and give exact ADB + undo commands if choosing Level 3 | Sets up Projectivy and runs any `adb` line at the TV |
| 5 VPN | Help configure split tunneling (bypass Hulu, Disney+, DIRECTV) and Allow LAN connections | Signs in by QR code and connects |
| 6 Channels, radio & cams | Suggest YouTube ambient searches, live webcams, and HTTPS radio streams (SomaFM, Radio Browser) | Builds playlists on phone and picks favorites |
| 7 Home board | Generate or update their `board/config.json` (city lat/lon, time zones, to-dos, agent note, cards, countdowns, radio, webcams) or `BOARD_FEED_URL` JSON, validate JSON | Forks, deploys on Cloudflare Pages, adds Cloudflare Secrets |
| 8 Themes | Pick from the 10 themes, set up seasonal auto-switching, or author a custom CSS theme block | Commits |
| 9 Screensavers | Explain Google Photos, Aerial Views custom media + messages, and Home board ambient mode; give ADB + undo | Runs any `adb` line |
| 10 Troubleshooting | Match symptoms (Netflix exit, Xfinity cast, DIRECTV lag, VPN blocks, ADB pairing) to the tables | Applies fix |

## Helping someone maintain their board day to day

When a user with their own fork asks you to update their TV board (for example "add milk to the TV to-dos", "post a note about tonight's weather", "add a new countdown", or "add a jazz radio station"):

- Edit only `board/config.json`, their private JSON feed if they use `BOARD_FEED_URL`, or push if they set it up.
- **Pushing:** send the fields to change to `/api/push` with the push key in an `Authorization: Bearer` header. Read the key from the environment or secret store they set up; never ask for it in chat or print it. Card shapes and limits are in [step 7](docs/07-home-board.md#let-an-agent-send-cards-push). `GET /api/push` with the same key shows what is saved now.
- A push replaces the whole field, so read the saved cards first and send them back with yours added. Then read `problems` in the answer and fix what was left out.
- Give anything that goes stale an `until`. Keep `alert` for things that matter today.
- Other people see this screen. Leave out health, money, addresses, codes and when the home is empty.
- A radio station with `"theme": "christmas"` shows only while that theme is on. Leave `theme` off for a station that should show all year.
- Validate every radio or webcam URL uses `https://`.
- Places are the ordered `locations` list. Move an entry to reorder it, and set `weather` or `alerts` to `true` or `false`. Home takes its city from `home`.
- A YouTube channel in `playlists` takes `name`, `kind` and an optional `url` to an Unlisted or Public playlist, `https://www.youtube.com/playlist?list=ID` or `https://www.youtube.com/watch?v=FIRST&list=ID`. Strip `si=` and anything else. Never invent an id: ask the person for the link.
- Keep to-dos concise (the board shows the top 3 open items, and 8 on the to-dos page) and keep `agent.note` under ~140 characters.
- Run `npm test` and `npm run check` before committing.

Menus on Google TV move between updates. If a path in the guide does not match what the person sees, look it up fresh, then suggest a fix to the guide.

## Working on the code

| Path | What |
|---|---|
| `board/` | Static page (`index.html`, `app.js`, `logic.js`, `sky.js`, `style.css`, `config.json`) plus `setup.html` and `setup.js` config generator |
| `functions/api/calendar.js` | Cloudflare Pages Function. Reads `CALENDAR_ICS_URL` from `env`, returns at most 20 upcoming events |
| `functions/api/feed.js` | Optional. Merges `BOARD_FEED_URL` with pushed fields from the `BOARD_KV` binding |
| `functions/api/push.js` | Optional. Saves cards, alerts and other fields to `BOARD_KV`, guarded by `BOARD_PUSH_KEY` |
| `board/cards.js`, `lib/store.js` | What each live field may contain, and how it is saved |
| `functions/api/alerts.js`, `lib/nws.js` | Active National Weather Service alerts for up to 8 spots, cut down to a few sentences |
| `functions/api/here.js` | The rough city this TV's connection comes out of, for the `vpn` place |
| `board/places.js` | Order and switches of every place, and which alerts show first |
| `lib/ics.js` | Calendar reader, no dependencies |
| `docs/architecture.md` | How the board fits together, the sky budget, how to add a scene |
| `THIRD_PARTY_NOTICES.md` | Services, projects, licenses and trademarks. Add a line when you add a service, stream or credited project |
| `CHANGELOG.md` | What changed in each version |
| `tests/` | `node --test`. Every pure rule in `logic.js`, `feed.js`, and every calendar case has a test |
| `mocks/index.html` | Every illustration in `docs/images`, drawn in HTML |
| `scripts/` | `check.mjs` (privacy and style), `serve.mjs` (local preview), `render-mocks.mjs` and `shrink-images.py` (pictures) |

Rules:

- No build step and no runtime dependencies. The board must run from plain files on Cloudflare Pages or any static host.
- Keep it cheap on a TV stick: one canvas, at most 90 particles, 30 frames a second, half resolution, no CSS backdrop blur, a still frame under reduced motion, and a Pause sky button. Cards stay nearly opaque (`0.90+`) so text reads from across a room.
- Sky scenes paint gradients and detail once into offscreen pictures, then only move and fade them, within `MAX_DRAWS`. Nothing is built inside the frame loop. Read [docs/architecture.md](docs/architecture.md#the-sky-budget) before touching `sky.js`.
- Do not claim something was tested on a device unless a person did it. Link prices, limits and device facts to a source.
- Text from config, the calendar, or the feed is set with `textContent`, never `innerHTML`. Only `https://` URLs are allowed for links and audio streams.
- No em dashes or en dashes anywhere. No model names or tool-specific setup in shared files.
- A change to what the board shows comes with a test and, when it is visible, redrawn pictures.

## How to check your work

```
npm test                         # calendar reader, feed function, and board rules
npm run check                    # secrets, calendar addresses, emails, image metadata, em dashes, links
node scripts/serve.mjs           # then open http://localhost:8788/?demo=1 and look at it
```

Run `node scripts/render-mocks.mjs && python3 scripts/shrink-images.py` after any visual change, then open every changed picture and read every word on it.

## Private details

This repo is public. Nothing private goes in it: no personal contact details, home folder or cloud drive paths, links to private docs, chats or agent sessions, account, organization or payment ids, notes about which account is used where, hosting or DNS account details, names of the owner's private repos, and no private working notes. Working notes means plans, backlogs, progress or status logs, handoffs, session logs, TODO and triage lists, and agent memory. Keep those in a private place and leave at most a one-line pointer here ("kept privately by the maintainer"). Examples come from invented or public sources, never from the owner's own setup retold in generic words. Use `example.com` addresses and `/Users/<you>/` style placeholders.

Turn on the pre-push hook once per clone with `git config core.hooksPath .githooks`; it runs `python3 scripts/check-private-info.py` on what you push and stops the push if anything matches. The `privacy-check` workflow runs the same check on every push and pull request and fails without showing what matched. A file that looks like a working note but is public on purpose (a template, a contributor guide) is listed in `.github/private-notes-allow.txt`. A branch is public as soon as it is pushed, so a fix after the fact still leaves the old commit readable until it is purged.
