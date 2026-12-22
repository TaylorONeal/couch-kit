# The ideas, credits and inspiration

The numbered pages walk you through setup step by step. This page explains the design principles behind Couch Kit and credits the open-source projects, directories, and creators whose work inspired this ecosystem.

## Design principles

### 1. Crisp as an Apple TV, built for your actual house
Stock streaming sticks feel slow and pushy because their home screen is an ad billboard. Stripping away sponsored rows, tuning animation speeds, and leaving one focused row of everyday apps (YouTube, Netflix, Hulu, Disney+, DIRECTV or Xfinity casting) gets you Apple TV crispness for about $40, while adding personality and customization Apple TV does not allow.

### 2. Hide clutter without breaking anything
Every preinstalled app you never open stays hidden out of sight in Projectivy (still reachable whenever you need it). Every system tweak (`pm disable-user`, screensaver component, animation scale) is reversible in one command. Nothing here roots, flashes, or deletes system partitions.

### 3. Playlists, webcams and radio beat single-purpose apps
A YouTube playlist is a free 4K fireplace or snowy cabin channel with zero storage footprint. Live webcams turn your TV into a window onto a harbor or city across the world. Direct HTTPS internet radio streams play right from your Home board without loading another heavy app.

### 4. One simple Cloudflare Pages board for your whole household
Your calendar, to-dos, agent notes, plain-English weather, countdowns, live radio, and places live on one lightweight static web page hosted free on Cloudflare Pages. No database to maintain, no third-party account with us, and every secret (`CALENDAR_ICS_URL`, `BOARD_FEED_URL`, `BOARD_KEY`) stays on Cloudflare and never reaches the TV.

### 5. Fun themes with a strict GPU budget
A $40 stick has a modest graphics chip. All nine themes (`quiet`, `snow`, `ember`, `aurora`, `beach`, `vinyl`, `arcade`, `tape`, `terminal`) run on a single half-resolution canvas capped at 30 fps and under 90 particles, with opaque cards (`0.90+`) and zero CSS blur filters. You get snow in December, aurora in spring, vinyl grooves on music night, and arcade lines on game night with zero lag.

### 6. Gentle on the screen
Subtle pixel drift shifts the board a few pixels every minute to reduce static burn-in risk, and a **Pause sky** button plus automatic reduced-motion support let anyone freeze animations instantly.

---

## Open-source projects and GitHub repos

Couch Kit builds on or recommends these open-source apps and community tools. No third-party code was copied into this repository; please visit and star these projects directly:

### TV apps used in Couch Kit
- **[Projectivy Launcher](https://github.com/spocky/miproja1)** ([Play Store](https://play.google.com/store/apps/details?id=com.spocky.projengmenu)): fast, ad-free custom launcher for Android TV and Google TV by Spocky.
- **[Aerial Views](https://github.com/theothernt/AerialViews)** (GPL-3.0): open-source Android TV screensaver with 4K landscapes, local/USB/SMB/Plex/Jellyfin/Immich media support, overlays, and local message notifications by Neil Turner.
- **[TV Bro](https://github.com/truefedex/tv-bro)**: open-source web browser designed for TV remotes, used to run your Home board and live radio streams.

### Community debloat and Android TV tooling on GitHub
- **[Universal Android Debloater Next Generation](https://github.com/Universal-Debloater-Alliance/universal-android-debloater-next-generation)**: cross-platform non-root ADB debloating tool and community package database.
- **[Android TV Debloat Toolkit](https://github.com/seun-novodev/android-tv-debloat-toolkit)**: cross-platform ADB wireless pairing and debloat helper for Google TV and Android TV.
- **[awesome-tv-debloat](https://github.com/eurafaeldecarvalho/awesome-tv-debloat)**: curated community index of smart TV ad removal, launchers, and Android TV tips.
- **[cleanyourtv](https://github.com/Gathin23/cleanyourtv)** and **[tv-debloat](https://github.com/AryamanSi17/tv-debloat)**: community Wi-Fi ADB debloating guides and agent-friendly workflows for Android TV and Google TV.
- **[LocalSend](https://github.com/localsend/localsend)**: open-source local file transfer tool handy for sending custom wallpapers or screensaver media from your phone to a TV over Wi-Fi.

### Free open data and radio directories
- **[Open-Meteo](https://open-meteo.com)** (CC BY 4.0): free, privacy-respecting weather API with no API key required (credited in the Home board footer).
- **[Radio Browser](https://www.radio-browser.info)**: community-maintained open directory of internet radio streams worldwide.
- **[SomaFM](https://somafm.com)**: listener-supported, commercial-free internet radio stations used as sample streams in `board/config.json`.

## YouTube creators and community guides

These creators and communities have published great walkthroughs on debloating onn 4K devices, configuring Projectivy Launcher, and taming Google TV remotes:

- **[Lon.TV](https://www.youtube.com/@LonSeidman)**: hands-on reviews of Walmart's onn 4K devices and clear, no-root Projectivy Launcher walkthroughs.
- **[TechDoctorUK](https://www.youtube.com/@TechDoctorUK)**: deep-dive tutorials on onn and Android TV launchers, ADB tips, and remote setup.
- **[TROYPOINT](https://troypoint.com/projectivy-launcher/)**: detailed written and video setup guides for Projectivy Launcher and Android TV optimization.
- **[r/AndroidTV](https://www.reddit.com/r/AndroidTV/)** and **[r/Projectivy_Launcher](https://www.reddit.com/r/Projectivy_Launcher/)**: active communities documenting Google TV update quirks (such as Home-button override fixes and app compatibility notes).

Have another great open-source TV repo, video, or resource that helped your setup? Pull requests to add it here are welcome.
