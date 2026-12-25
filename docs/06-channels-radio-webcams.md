# 6. Ambient channels, live radio and webcams

**Time:** 15 minutes, then a minute anytime you find a new favorite.

![A playlist on a phone playing as a fireplace channel on the TV](images/playlist.png)

Instead of installing separate "fireplace", "rain", and "radio" apps, use three things you already have: **YouTube playlists**, **live webcams**, and **live internet radio**.

## Part A: YouTube playlists as TV channels

A YouTube playlist you build on your phone becomes a TV channel with nothing extra to install. Ads depend on your YouTube account and the video.

| A playlist | A single-purpose app |
|---|---|
| Built on your phone in a minute | Must be found, installed, and trusted |
| Plays one long 4K video after another automatically | Often loops one short clip |
| Anyone in the household can add videos | One login, one taste |
| Seasonal swap in seconds (cabin fire in winter, ocean waves in July) | New season, new app |
| Nothing extra to install | One more app to store and update |

### Build your first channel: Crackling fireplace

1. On your phone, open YouTube and search `fireplace 4K crackling 10 hours`.
2. Preview 10 seconds of a few videos. Pick ones with **no background music, no text overlays, and a steady camera**.
3. Tap **Save** (it may be under **More**) › **New playlist** › name it **Crackling fireplace** and choose **Unlisted**. If YouTube saves it to another list first, tap **Change**. ([YouTube's steps](https://support.google.com/youtube/answer/57792?hl=en&co=GENIE.Platform%3DAndroid))
4. Add 4 to 8 varied fires (stone hearth, snowy cabin window, lake campfire).
5. On the TV, open YouTube (signed into the same Google account) › **Library** or **You** › **Playlists** › **Crackling fireplace** › **Play all**. Turn on **Autoplay** in YouTube settings on the TV if it stops after one video.

### Which privacy setting?

| Setting | Who can watch | Can your Home board open it? |
|---|---|---|
| **Unlisted** (pick this) | Anyone with the link. It does not show up in search. | Yes |
| **Private** | Only you, signed in | No. [YouTube gives it no link to share](https://support.google.com/youtube/answer/3127309?hl=en&co=GENIE.Platform%3DAndroid), so play it from the YouTube app. |
| **Public** | Everyone | Yes |

### Put the channel on your Home board

Do this after you have a board ([step 7](07-home-board.md)). Until a channel has a link, the board shows its name and these steps, and does not play it.

1. Open the playlist in YouTube on your phone and copy its link with **Share** › **Copy link**. It looks like `https://youtube.com/playlist?list=...`.
2. Open `setup.html` on your board. Under **YouTube channels**, add a line: `Crackling fireplace | fire | your playlist link`.
3. Optional: after one more `|`, paste the link of the playlist's first video. The link then points at a video, so YouTube can start playing instead of showing you the list.
4. Generate `config.json` and commit it, as in [step 7](07-home-board.md#step-c-personalize-with-the-visual-setup-helper-5-minutes).

The first two channels get buttons in the **On the TV** card. The last button opens the rest, up to 8, with these steps beside them.

![The YouTube channels page on the Home board, sample data](images/channels.png)

The Setup Helper keeps only the playlist and video ids and drops the tracking part of a share link. Anyone who can open your board, or your fork if it is public, can see the links.

**In TV Bro**, the button asks Android to open the YouTube app. TV Bro's code supports this, but nobody has confirmed it on an onn stick yet. In a browser on a phone or computer, the playlist opens as a web page.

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
2. Save your favorites into a YouTube playlist called **Windows**, **and** add their addresses into the `webcams` list in `board/config.json` ([step 7](07-home-board.md)) so they appear as clickable buttons right on your Home board.
3. To see a cam on a city's own page, add it with a `place` that matches one of your **Places** by name (for example `Lisbon`). The board has buttons for your first two webcams, and the rest open from **more**, so list your favorites first.
4. Each webcam opens on its own page. YouTube links to a single video show a still picture there. If your camera's owner publishes a still picture, add its `https://` address as `still` and the page shows a fresh one every minute. Check that the owner allows it, and leave out cameras that show your own home if anyone else can open your board.

![A webcam's own page, for a camera without a still picture, sample data](images/webcam.png)

## Part C: Live internet radio (plays right on your Home board)

Your Home board ([step 7](07-home-board.md)) has a built-in **Live radio** strip that plays direct HTTPS audio streams right inside TV Bro with one press of the remote:

- **SomaFM** ([somafm.com](https://somafm.com)): listener-supported, commercial-free stations with direct HTTPS streams like Groove Salad (ambient), Drone Zone (calm), Lush (lounge), and Illinois Street Lounge. If you listen often, [support them](https://somafm.com/support/).
- **Radio Browser** ([radio-browser.info](https://www.radio-browser.info)): a free, community-run directory of tens of thousands of public, college, jazz, classical, news, and local FM streams worldwide. Copy any direct `https://` MP3 or AAC stream URL into your `board/config.json` `radio` list.

The board plays each stream straight from the station and never copies or rebroadcasts it. Stations own their streams and set their own terms, so check them before using a stream anywhere public, such as a shop or a waiting room.

Every station in `config.json` shows up as a remote-friendly button in the **On the TV** card. Press **Select** to start listening while your Home board stays up showing the clock, weather, calendar, and to-dos. Press **Stop** (or click the station again) to stop.

### Stations for one theme

The radio stays general all year unless you say otherwise. Add a `theme` to a station and it shows only while that theme is on, ahead of the others:

```json
{ "name": "Christmas Lounge", "genre": "Christmas", "url": "https://ice1.somafm.com/christmas-128-mp3", "theme": "christmas" }
```

In the Setup Helper, put the theme at the end of the line. The board shows three stations at a time. A station you are already playing keeps playing when the theme changes, until you press **Stop**.

## Done when

- [ ] You have at least one YouTube playlist channel playing cleanly in the YouTube app on the TV.
- [ ] You saved at least one live webcam or picked two live radio stations to add to your Home board.

Next: [7. Your Home board (Cloudflare Pages, calendar, to-dos and agents)](07-home-board.md)
