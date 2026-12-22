# 9. Make your own screensavers

**Time:** 15 minutes.

![A screensaver with a clock and a family note, illustration](images/screensaver.png)

A living-room TV should never sit as a dead black slab or a billboard of random ads when idle. Here are three ways to build a screensaver that is genuinely yours, from zero-computer Google Photos up to custom 4K video loops and family-message overlays.

## Route 1: your own Google Photos album (no computer needed)

1. In Google Photos on your phone, create an album named **Living room** (20 to 60 horizontal/landscape photos work best).
2. On the TV: **Settings › System › Ambient mode** (or **Screensaver**) › **Google Photos** › select **Living room**.
3. Turn on **Time** and **Weather** overlays, and set your idle delay.

Swap photos in that album from your phone anytime (winter trips in December, summer hikes in July) and the TV updates automatically.

## Route 2: Aerial Views with custom videos, photos, clock and messages (recommended)

[Aerial Views](https://github.com/theothernt/AerialViews) is a free, open-source Android TV screensaver that beats Apple TV's screensaver because you control **every source and overlay**:

- **Built-in 4K aerials:** slow drone footage of cities, coastlines, mountains, and space.
- **Your own custom videos and photos:** point Aerial Views at a **USB drive**, a **local network folder (SMB/NAS)**, **Plex**, **Jellyfin**, or **Immich** to loop your own drone clips, home movies, or family art.
- **Useful overlays:** crisp clock, date, current music track, location caption, and countdown timer.

### Set Aerial Views as the default screensaver (one ADB command)

Google TV hides the third-party screensaver picker, so one reversible `adb` command activates Aerial Views (use the Wireless debugging pair + connect steps from [step 4, level 3](04-home-screen.md#level-3-make-projectivy-permanent-and-debloat-over-wi-fi-optional-needs-a-computer)):

1. Install **Aerial Views** from the Play Store and open it once to configure your video/photo sources and overlays.
2. Connect with `adb` from your computer and run:

```
adb shell settings put secure screensaver_components com.neilturner.aerialviews/.ui.screensaver.DreamActivity
```

3. Verify it saved:

```
adb shell settings get secure screensaver_components
```

4. Optional: set the idle timeout in milliseconds (10 minutes is `600000`; recent Google TV builds enforce a minimum around 6 minutes / `360000`):

```
adb shell settings put system screen_off_timeout 600000
```

**Important for Projectivy users:** open **Projectivy Settings › Power › Enable internal idle detection** and turn it **Off**, so Projectivy and Google TV do not compete over starting the screensaver.

**Undo anytime (restore Google's default screensaver):**

```
adb shell settings put secure screensaver_components com.google.android.apps.tv.dreamx/.service.Backdrop
```

### Send live family or agent notes onto the screensaver

Aerial Views supports local network **Message overlays** ("Dinner is ready!", "Package at the front door", "Happy birthday!"). Turn on **Settings › Overlays › Message** inside Aerial Views, then check the [Aerial Views README](https://github.com/theothernt/AerialViews) for the exact local HTTP/API call you can trigger from Apple Shortcuts, Android automation, or a home agent on the same Wi-Fi.

## Route 3: use your Home board as an always-on ambient display

When you are hosting guests, working from home, or playing live radio from the board:

1. Open **TV Bro** straight to your Home board ([step 7](07-home-board.md)).
2. Keep `"drift": true` in `board/config.json` (enabled by default). The entire board shifts gently by a few pixels every minute to protect OLED and LCD screens from static burn-in.
3. Press a **Live radio** station right on the board for ambient audio while your calendar, weather, to-dos, and seasonal sky run smoothly behind it.

## Which route fits best?

| | Ambient mode (Route 1) | Aerial Views (Route 2) | Home board ambient (Route 3) |
|---|---|---|---|
| Needs a computer once | No | Yes (1 ADB line) | No |
| Your own photos & videos | Google Photos album | USB, SMB/NAS, Immich, Plex, Jellyfin | Themes + branding |
| Clock & overlays | Clock + simple weather | Clock, date, music, location, messages | Full dashboard + live radio |
| Burn-in friendly | Yes (moving photos) | Yes (moving video) | Yes (subtle pixel drift) |

## Done when

- [ ] Leaving the remote untouched starts your chosen screensaver cleanly.
- [ ] Pressing any remote button wakes straight back to where you were.

Next: [10. Troubleshooting and known app quirks](10-troubleshooting.md), or sit back and enjoy your TV.
