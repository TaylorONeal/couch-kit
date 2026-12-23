# Couch Kit

**Turn a $40 onn 4K Google TV stick into a fast, debloated, privacy-safe living-room hub that actually belongs to your house.**

No sponsored rows, no autoplaying trailers, no lag. Just your everyday U.S. apps (**YouTube, Netflix, Hulu, Disney+, DIRECTV, and Comcast / Xfinity Stream casting**) in one crisp row, unused clutter hidden yet reachable, plus a free **Cloudflare Pages Home board** with your calendar, household to-dos, AI agent brief, plain-English weather, live internet radio, live webcams, nine lag-free seasonal themes, and custom screensavers.

![Couch Kit pro product demo: OLED TV running Aurora Home board next to phone Setup Helper, fictional sample data](docs/images/hero-product.png)

*Couch Kit in action: an ad-free onn 4K TV stick paired with your own free Cloudflare Pages Home board and mobile Setup Helper. Fictional sample data.*

---

## Start here: two simple phases

You do not need to finish everything at once.

- **Phase 1: Fast, clean everyday TV (Steps 1 to 4, about 35 minutes).** Buy the right stick, connect Wi-Fi with privacy defaults, install your everyday apps (with real-world workarounds for Netflix, Xfinity, DIRECTV, Hulu, and Disney+), and switch to a calm, ad-free home screen with clutter hidden.
- **Phase 2: Make it unmistakably yours (Steps 5 to 9, about 60 minutes).** Add VPN split tunneling, YouTube ambient channels, live radio and webcams, your Cloudflare Pages Home board (with visual Setup Helper, calendar, to-dos, and agent updates), nine fun themes, and custom screensavers.

![Steps from box to cozy living room hub](docs/images/flow.png)

| # | Step | Time | What you end up with |
|---|---|---|---|
| 1 | [Buy the stick](docs/01-buy.md) | 5 min | Recommended **onn 4K** models (with Walmart links) plus other tested Google TV devices |
| 2 | [Wi-Fi, privacy and fast setup](docs/02-wifi-and-setup.md) | 10 min | Right Wi-Fi band, tracking off, optional 0.5x animation speed boost |
| 3 | [Your everyday apps and quirks](docs/03-apps.md) | 15 min | YouTube, Netflix, Hulu, Disney+, DIRECTV, Xfinity casting, plus Projectivy, TV Bro, Aerial Views |
| 4 | [A calm home screen](docs/04-home-screen.md) | 10 min | One crisp favorites row, zero ads, clutter hidden (still accessible), smooth Netflix exit |
| 5 | [VPN and split tunneling](docs/05-vpn.md) | 10 min | Privacy on any network without breaking Hulu, Disney+, DIRECTV, or Xfinity |
| 6 | [Ambient channels, radio and webcams](docs/06-channels-radio-webcams.md) | 15 min | Endless 4K fireplace/rain playlists, live city webcams, and live internet radio |
| 7 | [Your Home board](docs/07-home-board.md) | 25 min | Calendar, to-dos, AI agent notes, weather, live radio, places and countdowns on Cloudflare Pages |
| 8 | [Fun themes and house branding](docs/08-themes-and-branding.md) | 10 min | Nine crisp themes (`quiet`, `snow`, `ember`, `aurora`, `beach`, `vinyl`, `arcade`, `tape`, `terminal`) |
| 9 | [Make your own screensavers](docs/09-screensavers.md) | 15 min | Google Photos, Aerial Views custom videos/photos + family messages, or always-on Home board |
| 10 | [Troubleshooting and app quirks](docs/10-troubleshooting.md) | Reference | Fixes for Netflix Back/Home loops, Xfinity casting, DIRECTV RAM lag, VPN blocks, and ADB |

---

## Recommended hardware (tested onn-first)

Couch Kit is written and tested first around Walmart's **onn 4K** Google TV lineup (U.S. setup region):

- **Best budget starter:** [onn 4K Streaming Device (2026 model)](https://www.walmart.com/ip/18355665352) (about $40 to $50, 2 GB RAM, 8 GB storage)
- **More storage and speed:** [onn 4K Plus](https://www.walmart.com/ip/15557424949) (about $50 to $60, 2 GB RAM, 16 GB storage, Dolby Vision)
- **Best for heavy live TV (like DIRECTV):** [onn 4K Pro Gen 2 (2026 model)](https://www.walmart.com/ip/18318066383) (about $70, 3 GB RAM, 32 GB storage, Wi-Fi 6)

Also works on **Google TV Streamer (4K)**, **Chromecast with Google TV**, **NVIDIA Shield TV / Pro**, and built-in Google TV sets (Sony, TCL, Hisense). Full comparison and setup notes are in [1. Buy the stick](docs/01-buy.md).

---

## What makes the Home board different

Unlike generic TV dashboards that require servers, subscriptions, or heavy frameworks, the Home board runs from plain static files on **Cloudflare Pages** (free tier) with two tiny Pages Functions (`functions/api/calendar.js` and `functions/api/feed.js`):

- **Zero hand-editing JSON required:** open `setup.html` on your phone to generate a valid `board/config.json` in two minutes.
- **Private calendar on Cloudflare:** your secret iCal URL stays in a Cloudflare Secret (`CALENDAR_ICS_URL`) and never reaches the TV.
- **Household to-dos and AI agent brief:** update to-dos and a living-room agent note by editing `board/config.json` (or asking your AI agent to update it), or optionally wire a private JSON feed via `BOARD_FEED_URL`.
- **Playable live radio and clickable live webcams:** tap a radio pill with your TV remote's D-pad to stream SomaFM or Radio Browser stations right on the board while weather, calendar, and to-dos stay visible.
- **Nine lag-free themes:** crisp typography, opaque cards (`0.90+`), single half-res canvas at 30 fps under 90 particles, reduced-motion support, and a footer **Pause sky** button.
- **Real app quirks handled smoothly:** Netflix Back-button exit, Comcast / Xfinity Stream Chromecast casting, DIRECTV memory headroom, and Hulu/Disney+ VPN split tunneling are documented up front so nothing surprises you.

![The board in all nine themes, sample data](docs/images/themes.png)

| | |
|---|---|
| ![Clean Projectivy home screen with everyday U.S. apps](docs/images/home.png) | ![Zero-code Setup Helper generating config.json for fictional Cedar Cabin](docs/images/setup-demo.png) |
| ![YouTube playlist on a phone and a fireplace playing on the TV](docs/images/playlist.png) | ![DIY Aerial Views screensaver with clock and family note](docs/images/screensaver.png) |
| ![VPN split tunneling for U.S. streaming and cable apps](docs/images/vpn.png) | ![How the calendar and feed reach the TV through Cloudflare](docs/images/cloudflare.png) |

*Every picture in this repo is a studio product demo illustration or the real Home board running on fictional sample data.*

---

## Try the board locally (30 seconds)

```
npm test
npm run check
node scripts/serve.mjs
```

Open `http://localhost:8788/?demo=1` to preview the board, open `http://localhost:8788/guide.html` for the **interactive visual Help & Onboarding Guide** (with SVG architecture diagrams, remote cheat sheet, saved setup progress, 9-theme previewer, and searchable app quirks), and open `http://localhost:8788/setup.html` to generate `board/config.json`.

![Interactive visual Help and Setup Guide](docs/images/guide.png)

## For AI agents

If you are using an AI agent to help set up your TV or maintain your fork's Home board (to-dos, countdowns, radio stations, seasonal themes), point it at [AGENTS.md](AGENTS.md). It defines strict privacy rules (secrets only in Cloudflare, never in git or chat), reversible-only TV commands, and step-by-step checks.

## What is in this repo

| Path | What it does |
|---|---|
| `docs/` | Complete 10-step Markdown guide plus [The ideas, credits and inspiration](docs/ideas.md) |
| `board/` | Static Home board (`index.html`, `app.js`, `logic.js`, `sky.js`, `style.css`, `config.json`), visual `setup.html` config builder, `guide.html` interactive Help Center, and `feed.example.json` |
| `functions/api/` | Cloudflare Pages Functions: `calendar.js` (private iCal reader) and `feed.js` (optional live to-dos and agent feed) |
| `lib/ics.js` | Dependency-free iCal recurrence parser with unit tests in `tests/` |
| `mocks/` and `scripts/` | Illustration generator, image stripper (`shrink-images.py`), local preview server, and privacy/style checker (`check.mjs`) |

## Credits and inspiration

Couch Kit stands on the shoulders of open-source TV developers and community creators, including **[Projectivy Launcher](https://github.com/spocky/miproja1)**, **[Aerial Views](https://github.com/theothernt/AerialViews)**, **[TV Bro](https://github.com/truefedex/tv-bro)**, **[Universal Android Debloater NG](https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation)**, **[Android TV Debloat Toolkit](https://github.com/seun-novodev/android-tv-debloat-toolkit)**, **[Open-Meteo](https://open-meteo.com)**, **[Radio Browser](https://www.radio-browser.info)**, **[SomaFM](https://somafm.com)**, and helpful walkthroughs from **Lon.TV**, **TechDoctorUK**, and **TROYPOINT**. See the full annotated list in [docs/ideas.md](docs/ideas.md).

## Not affiliated

Couch Kit is an independent open-source guide. It is not made by or affiliated with Walmart, onn, Google, YouTube, Netflix, Hulu, Disney, Comcast/Xfinity, DIRECTV, Cloudflare, or any app mentioned here. Prices and TV menus change; pull requests are always welcome.

## License

MIT. See [LICENSE](LICENSE). Third-party apps named in the guide have their own licenses and terms.
