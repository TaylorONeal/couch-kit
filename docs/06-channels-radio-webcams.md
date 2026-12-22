# 6. Ambient channels, live radio and webcams

**Time:** 15 minutes, then a minute anytime you find a new favorite.

![A playlist on a phone playing as a fireplace channel on the TV](images/playlist.png)

This is where a $40 stick stops feeling like a generic streaming box and starts feeling like part of your house. Instead of installing six ad-heavy "fireplace", "rain", or "radio" apps, you combine three zero-bloat channels: **YouTube playlists**, **live webcams**, and **live internet radio**.

## Part A: YouTube playlists as TV channels

A YouTube playlist you build on your phone becomes an endless TV channel with zero storage used on the stick.

| A playlist | A single-purpose app |
|---|---|
| Built on your phone in a minute | Must be found, installed, and trusted |
| Plays one long 4K video after another automatically | Often loops one short clip |
| Anyone in the household can add videos | One login, one taste |
| Seasonal swap in seconds (cabin fire in winter, ocean waves in July) | New season, new app |
| Zero RAM or storage used on the stick | Every app eats memory |

### Build your first channel: Crackling fireplace

1. On your phone, open YouTube and search `fireplace 4K crackling 10 hours`.
2. Preview 10 seconds of a few videos. Pick ones with **no background music, no text overlays, and a steady camera**.
3. Tap **Save** › **New playlist** › name it **Crackling fireplace** (Private or Unlisted).
4. Add 4 to 8 varied fires (stone hearth, snowy cabin window, lake campfire).
5. On the TV, open YouTube (signed into the same Google account) › **You** tab › **Playlists** › **Crackling fireplace** › **Play all**. Turn on **Autoplay** in YouTube settings so it plays all evening.

### Channel ideas to build

| Channel | Search phrase | Great for |
|---|---|---|
| Crackling fireplace | `fireplace 4K crackling 10 hours` | Winter evenings, guests, holidays |
| Rain on a window | `rain on window 4K no music` | Reading, sleep, gray Sundays |
| Snowy cabin | `snowy cabin window 4K` | December, or a hot July afternoon |
| Reef aquarium | `coral reef aquarium 4K` | Kids, dinner parties, calm background |
| Slow train rides | `cab ride 4K Norway` (or Japan, Switzerland) | Surprisingly relaxing background TV |
| Lo-fi vinyl room | `lofi jazz vinyl 4K` | Working from home, cooking dinner |

**Remote tip in YouTube:** pressing **Left** or **Right** seeks inside the current video. To skip to the next video in your playlist, press **Up** or **Down** to show player controls, then choose **Next**.

## Part B: Live webcams (a window to anywhere)

Live cams turn your TV into a real-time window onto another city, harbor, beach, or national park.

1. Search YouTube for `live cam` plus a place you love (for example `Tokyo Shibuya live cam`, `Venice canal live cam`, `Jackson Hole live cam`, `Monterey Bay live cam`, or `ISS Earth live`). Filter by **Live**.
2. Save your favorites into a YouTube playlist called **Windows**, **and** add your top two URLs into the `webcams` list in `board/config.json` ([step 7](07-home-board.md)) so they appear as clickable buttons right on your Home board.

## Part C: Live internet radio (plays right on your Home board)

You do not need a heavy music app to put great radio on your TV speakers. Your Home board ([step 7](07-home-board.md)) has a built-in **Live radio** strip that plays direct HTTPS audio streams right inside TV Bro with one press of the remote:

- **SomaFM** ([somafm.com](https://somafm.com)): listener-supported, commercial-free stations with direct HTTPS streams like Groove Salad (ambient), Drone Zone (calm), Lush (lounge), and Illinois Street Lounge.
- **Radio Browser** ([radio-browser.info](https://www.radio-browser.info)): a free, community-run directory of tens of thousands of public, college, jazz, classical, news, and local FM streams worldwide. Copy any direct `https://` MP3 or AAC stream URL into your `board/config.json` `radio` list.

Every station in `config.json` shows up as a remote-friendly button in the **On the TV** card. Press **Select** to start listening while your Home board stays up showing the clock, weather, calendar, and to-dos. Press **Stop** (or click the station again) to stop.

## Done when

- [ ] You have at least one YouTube playlist channel playing cleanly from the **You** tab.
- [ ] You saved at least one live webcam or picked two live radio stations to add to your Home board.

Next: [7. Your Home board (Cloudflare Pages, calendar, to-dos and agents)](07-home-board.md)
