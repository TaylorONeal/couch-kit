# Couch Kit

**Make a $40 streaming stick feel like it belongs to your house.**

A calm home screen with nothing to sell. A fireplace that is one button away. Your calendar, the weather told like a person would tell it, the time where your people live, and a theme that changes with the season. All on the cheapest Google TV stick in the store, in one evening, mostly with the remote.

![The Home board on a TV in the Snow theme, with sample data](docs/images/board-snow.png)

*The Home board, the one piece you host yourself. Sample data.*

## What you need

- An **onn 4K Streaming Device, Google TV** stick: [Walmart, about $40](https://www.walmart.com/ip/18355665352). Any Google TV device works; this guide is written and tested around this one.
- A TV with an HDMI port, Wi-Fi, a phone, and a Google account.
- For the Home board only: a free GitHub account and a free Cloudflare account.

No coding. Two steps ask you to copy and paste, and they show exactly what.

## The evening, in eight steps

![Eight steps from box to cozy](docs/images/flow.png)

| # | Step | Time | You end up with |
|---|---|---|---|
| 1 | [Buy the stick](docs/01-buy.md) | 5 min | The right model, and what is in the box |
| 2 | [Wi-Fi and setup](docs/02-wifi-and-setup.md) | 10 min | A stick on the right network, signed in, nothing extra |
| 3 | [Only the apps you use](docs/03-apps.md) | 15 min | A short list, installed from the Play Store |
| 4 | [VPN (recommended)](docs/04-vpn.md) | 10 min | Privacy on any network, one button |
| 5 | [YouTube playlists as channels](docs/05-youtube-playlists.md) | 15 min | A fireplace, rain, snow and more, each one press away |
| 6 | [A calm home screen](docs/06-home-screen.md) | 10 min | Your favorites in one row, no ads, preinstalled clutter hidden |
| 7 | [Your Home board](docs/07-home-board.md) | 30 min | Calendar, weather, places and countdowns, hosted free |
| 8 | [Themes and branding](docs/08-themes-and-branding.md), [screensavers](docs/09-screensavers.md) | 15 min | Your name in the corner, a theme for every season, a screensaver with a clock |

Stuck? [Troubleshooting](docs/10-troubleshooting.md) has the fixes for the things that go wrong most.

## Why it feels different

A few ideas make this more than a list of apps. They are explained in [The ideas](docs/ideas.md).

- **Playlists are channels.** A YouTube playlist you build on your phone becomes a TV channel that never ends: crackling fireplace, rain on a window, a reef aquarium, a live cam of a city you miss. No app to install, nothing to download, and anyone in the house can add to it.
- **The house has a name.** The board wears your household's name and a small monogram, like a hotel lobby screen, minus the upsell.
- **The calendar decides the look.** Snow from December 1, a fire's glow in January, a sunset in summer, a VHS tape for Halloween week. You set it once.
- **Weather in sentences.** "Snow likely around 11 PM. Down to 22°, so bundle up." The board reads the next 12 hours so you do not have to.
- **Places you care about.** The local time and weather where your people are, next to a note like "Grandma's".
- **Nothing to sell.** No rows of ads, no autoplaying trailers, no "recommended for you".

## What it looks like

![The board in all six themes, sample data](docs/images/themes.png)

| | |
|---|---|
| ![YouTube playlist on a phone and a fireplace playing on the TV](docs/images/playlist.png) | ![A clean home screen with one row of favorites](docs/images/home.png) |
| ![A screensaver with a clock and a family note](docs/images/screensaver.png) | ![How the calendar reaches the TV through Cloudflare](docs/images/cloudflare.png) |

Every picture here is an illustration or the real board running on made-up sample data. None of them are photos of anyone's TV.

## For AI agents

If you are an agent helping someone set this up, read [AGENTS.md](AGENTS.md) first. It has the goal, the hard limits (never paste a calendar address into a file, never change a TV without the person there), and a check for every step.

## What is in this repo

| Path | What |
|---|---|
| `docs/` | The guide, one page per step |
| `board/` | The Home board: a static page you host on Cloudflare Pages. `config.json` is the only file you edit |
| `functions/api/calendar.js` | Reads your calendar on Cloudflare so the secret address never reaches the TV |
| `lib/ics.js` | A small calendar reader, with tests in `tests/` |
| `mocks/` and `scripts/render-mocks.mjs` | How every picture in the guide is drawn |
| `scripts/check.mjs` | Privacy and style checks that run on every pull request |

Try the board on your computer: `node scripts/serve.mjs`, then open `http://localhost:8788/?demo=1`.

## Not affiliated

Couch Kit is an independent, open source guide. It is not made by or affiliated with Walmart, onn, Google, YouTube, Cloudflare, or any app it mentions. Prices and menus change; if one has moved, a pull request is welcome.

## License

MIT. See [LICENSE](LICENSE). Apps named here have their own licenses and terms.
