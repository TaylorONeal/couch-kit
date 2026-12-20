# 9. Screensavers

**Time:** 15 minutes. One step needs a computer.

![A screensaver with a clock and a family note, illustration](images/screensaver.png)

A good screensaver turns a black rectangle in the living room into something that looks intentional. Two routes.

## Route 1: your photos with Ambient mode (no computer)

Google TV's own screensaver can show a Google Photos album.

1. In Google Photos on your phone, make an album like **Living room**. Twenty to fifty photos is plenty. Landscape photos fill the screen best.
2. On the TV: **Settings › System › Ambient mode** (on some versions **Screensaver**) › **Google Photos** › pick the album.
3. Set how long before it starts, and turn on the clock and weather if offered.

Your own photos are the most personal theme there is. Swap the album with the seasons.

## Route 2: Aerial Views (slow landscapes, a clock, and more)

[Aerial Views](https://github.com/theothernt/AerialViews) is a free, open source screensaver with slow aerial videos of cities, coasts and mountains, or your own photos and videos. It can show a clock, the date, what music is playing, the location of each shot, and a countdown.

1. Install **Aerial Views** from the Play Store and open it to pick videos and overlays.
2. Google TV has no menu to choose another screensaver, so one command from a computer sets it. Use the `adb` setup from [step 6, level 3](06-home-screen.md#level-3-make-it-stick-optional-needs-a-computer) (developer options, pair, connect), then:

```
adb shell settings put secure screensaver_components com.neilturner.aerialviews/.ui.screensaver.DreamActivity
```

3. Check it took:

```
adb shell settings get secure screensaver_components
```

4. Optional, set when it starts, in milliseconds. Ten minutes is `600000`; recent Google TV versions will not go below six minutes (`360000`):

```
adb shell settings put system screen_off_timeout 600000
```

**Using Projectivy?** Turn off **Projectivy settings › Power › Enable internal idle detection**, so the two do not fight over when the screensaver starts.

**Undo:** put Google's own screensaver back with

```
adb shell settings put secure screensaver_components com.google.android.apps.tv.dreamx/.service.Backdrop
```

### A note from the family

Aerial Views can show **messages** sent from any device on your home Wi-Fi: "Pizza is here!", "Five minutes to bedtime", "Happy birthday, Sam". Turn it on in its settings, then see its README for the one-line command. Phones with Shortcuts (iPhone) or an automation app (Android) can send them with one tap.

## Which one?

| | Ambient mode | Aerial Views |
|---|---|---|
| Needs a computer | No | Once |
| Your own photos | Google Photos album | USB, home server, and more |
| Landscapes | Google's art | Hundreds of aerial videos |
| Clock | Yes | Yes, plus date, music, location, countdown |
| Messages | No | Yes |

## Done when

- [ ] Leave the remote alone and the screensaver you chose comes on.
- [ ] Any button brings you back to where you were.

Next: [10. Troubleshooting](10-troubleshooting.md), or go enjoy it.
