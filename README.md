# Couch Kit

[![checks](https://github.com/TaylorONeal/couch-kit/actions/workflows/checks.yml/badge.svg)](https://github.com/TaylorONeal/couch-kit/actions/workflows/checks.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**A guide to calming down an inexpensive Google TV stick, plus a Home board you host yourself for free.**

The guide gets your everyday apps (YouTube, Netflix, Hulu, Disney+, DIRECTV, and Xfinity Stream by casting) into one row and hides the rest without deleting anything. The Home board is a small web page for the TV with your calendar, to-dos, weather, live radio, webcams, countdowns and cards your AI agent can write, over one of nine animated themes.

![Illustration: a TV running the Aurora Home board next to a phone showing the Setup Helper, fictional sample data](docs/images/hero-product.png)

*Illustration with fictional sample data.*

## Pick your path

| You want to | Start here | Needs |
|---|---|---|
| A calmer TV | [Step 1: buy the stick](docs/01-buy.md), or [step 4](docs/04-home-screen.md) if you own one | A remote and about 40 minutes |
| Your own Home board | [Step 7: your Home board](docs/07-home-board.md) | Free GitHub and Cloudflare accounts |
| To look at the board first | [Try it on your computer](#try-the-board-on-your-computer) | Node 20 or newer |
| To fix something | [Troubleshooting](docs/10-troubleshooting.md) | |
| To change the code or add a theme | [CONTRIBUTING.md](CONTRIBUTING.md) and [architecture](docs/architecture.md) | |

You can stop after step 4 and have a better TV. Everything after that is optional.

## The guide

| # | Step | Time | What you end up with |
|---|---|---|---|
| 1 | [Buy the stick](docs/01-buy.md) | 5 min | An onn 4K stick, or another Google TV device |
| 2 | [Wi-Fi and setup](docs/02-wifi-and-setup.md) | 10 min | The right Wi-Fi band, ad personalization off, shorter menu animations |
| 3 | [Everyday apps](docs/03-apps.md) | 15 min | Your streaming apps, and what is odd about each one |
| 4 | [A calm home screen](docs/04-home-screen.md) | 10 min | One row of favorites, clutter hidden but reachable |
| 5 | [VPN and split tunneling](docs/05-vpn.md) | 10 min | Optional: a VPN that leaves home-network apps alone |
| 6 | [Channels, radio and webcams](docs/06-channels-radio-webcams.md) | 15 min | Fireplace and rain playlists, live cams, internet radio |
| 7 | [Your Home board](docs/07-home-board.md) | 25 min | The board, live on your own Cloudflare Pages address |
| 8 | [Themes](docs/08-themes-and-branding.md) | 10 min | A theme that suits the season, or your own |
| 9 | [Screensavers](docs/09-screensavers.md) | 15 min | Your photos or videos when the TV is idle |
| 10 | [Troubleshooting](docs/10-troubleshooting.md) | | Fixes for the common problems |

Only two optional steps use a computer to change the TV. Each lists its undo command next to it; read the warning in [step 4](docs/04-home-screen.md) before you disable the stock launcher.

## The Home board

![The board in all nine themes, sample data](docs/images/themes.png)

- **Plain files.** No build step and no runtime dependencies. A few small Cloudflare Pages Functions read your calendar and handle optional live updates.
- **Cards from your agent.** Notes, quotes, lists, numbers and pictures take turns on the board, and an alert can sit beside the clock. An AI agent or phone shortcut [sends them with one web request](docs/07-home-board.md#let-an-agent-send-cards-push), no commit needed.
- **Your calendar address stays on Cloudflare.** The TV receives event titles and times, not the secret link. Set `BOARD_KEY` as well, or anyone who has your board's address can see those events.
- **No JSON by hand.** `setup.html` builds `board/config.json` from a form.
- **Works with a remote.** Radio, cards, webcams, places, the days ahead and **Pause sky** are all reachable with the D-pad.
- **Made for small graphics chips.** One half-resolution canvas at 30 frames a second, art painted once and then only moved, and a still picture for anyone who has asked for reduced motion.

| | |
|---|---|
| ![Illustration: Projectivy home screen with one row of apps](docs/images/home.png) | ![Illustration: Setup Helper building config.json for the fictional Cedar Cabin](docs/images/setup-demo.png) |
| ![Illustration: a YouTube playlist on a phone and a fireplace on the TV](docs/images/playlist.png) | ![Illustration: Aerial Views screensaver with a clock and family note](docs/images/screensaver.png) |
| ![Illustration: which apps use the VPN and which bypass it](docs/images/vpn.png) | ![Diagram: how the calendar and feed reach the TV through Cloudflare](docs/images/cloudflare.png) |

*Pictures are illustrations, or the real board running on made-up data.*

## Try the board on your computer

You need Git and [Node](https://nodejs.org) 20 or newer. There is nothing to install.

```
git clone https://github.com/TaylorONeal/couch-kit.git
cd couch-kit
node scripts/serve.mjs
```

Then open:

- `http://localhost:8788/?demo=1` for the board with sample data. Add `&theme=arcade` to try another theme.
- `http://localhost:8788/guide.html` for the visual guide with a progress checklist.
- `http://localhost:8788/setup.html` for the Setup Helper.

![The visual guide](docs/images/guide.png)

## What has and has not been tested

The board's logic, calendar reader and drawing budget have automated tests, and we measured every theme in a slowed-down desktop browser. That is not the same as every TV. Device specs, prices and streaming-service rules come from the linked sources and were checked in December 2026. Menus move. If something is different on your device, [send a device report](https://github.com/TaylorONeal/couch-kit/issues/new/choose).

## What is in the repo

| Path | What it is |
|---|---|
| `docs/` | The guide, [architecture](docs/architecture.md), and [ideas and credits](docs/ideas.md) |
| `board/` | The Home board, Setup Helper and visual guide |
| `functions/api/`, `lib/` | Calendar, feed and push functions, and the iCal reader |
| `tests/`, `scripts/`, `mocks/` | Tests, checks, local preview and picture sources |
| [AGENTS.md](AGENTS.md) | Rules for AI agents helping you set up or maintain a board |

## Contributing, help and security

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Changes are listed in the [changelog](CHANGELOG.md). Report anything that could leak a calendar or key privately, as described in [SECURITY.md](SECURITY.md).

## Credits

Weather data by [Open-Meteo.com](https://open-meteo.com) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Sample radio streams are from listener-supported [SomaFM](https://somafm.com). The guide leans on [Projectivy Launcher](https://github.com/spocky/miproja1), [Aerial Views](https://github.com/theothernt/AerialViews) and [TV Bro](https://github.com/truefedex/tv-bro). Everyone else is credited in [docs/ideas.md](docs/ideas.md), and licences and data terms are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License and trademarks

Code, guide and pictures are [MIT licensed](LICENSE). Third-party apps, services and data keep their own terms.

Couch Kit is independent. It is not made by, affiliated with or endorsed by Walmart, onn, Google, YouTube, Netflix, Hulu, Disney, Comcast, Xfinity, DIRECTV, Cloudflare or anyone else named here. Names and trademarks belong to their owners and are used only to say what works with what. You are responsible for changes you make to your own device.
