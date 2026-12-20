# 6. A calm home screen

**Time:** 10 minutes, or 25 with the optional computer step.

![A home screen with one row of favorites, illustration](images/home.png)

Google TV's home screen is built to sell you things: rows of trailers, "for you" picks, sponsored banners. You can keep it, tame it, or replace it. Pick one level and stop there.

## Level 1: tidy Google TV (no new apps)

1. **Apps only mode** removes the recommendation rows: **Settings › Accounts & Sign In ›** your account › **Apps only mode**.
2. **Reorder your apps:** on the home screen, hold **Select** on an app, choose **Move**, put your five favorites first.
3. **Hide what you never use:** **Settings › Apps › See all apps** › pick an app › **Disable** (or **Uninstall** where offered). Disabled apps stay on the stick and can be turned back on from the same screen. Do not disable anything you do not recognize; system parts look like apps too.

## Level 2: a launcher with nothing to sell (recommended)

[Projectivy Launcher](https://play.google.com/store/apps/details?id=com.spocky.projengmenu) replaces the home screen with your own: rows you choose, no ads, wallpaper, HDMI inputs as tiles. It is free; a paid version adds extras like custom wallpapers.

1. Install **Projectivy Launcher** from the Play Store and open it.
2. When it asks for **Accessibility** permission, allow it. That is how it catches the Home button. You can also turn it on in **Settings › Accessibility › Projectivy**.
3. In Projectivy's settings, turn on **Home button override** and **Boot on power**.
4. Press **Home**. You should land in Projectivy.
5. Build one **Favorites** row: YouTube, your streaming apps, TV Bro (for your board), the VPN, and Settings. That is the whole home screen.

**If Home goes back to Google TV:** a Google TV update in early 2026 broke the override on some devices ([Android Authority, March 2026](https://www.androidauthority.com/google-tv-update-blocks-projectivy-override-3649445/)). What fixes it for most: **Settings › Accessibility › Projectivy**, turn it off, wait a few seconds, turn it on again. If it keeps happening, use level 3 or open Projectivy yourself; it works fine, it just will not take the Home button.

## Level 3: make it stick (optional, needs a computer)

This turns off the stock Google TV home screen so the stick has to use yours. It is reversible, but read it all first.

**Before you start, know this:** on some sticks the branded buttons on the remote (YouTube, Netflix and friends) go through the stock home screen, so they may stop working after this. The fix is the undo line at the bottom.

1. On the TV: **Settings › System › About**, select **Android TV OS build** seven times. "You are a developer" appears.
2. **Settings › System › Developer options**: turn on **USB debugging** and **Wireless debugging**. Open Wireless debugging › **Pair device with pairing code**. Leave that screen open.
3. On a computer on the same network, install Android's [platform tools](https://developer.android.com/tools/releases/platform-tools) (it includes `adb`).
4. Pair, using the address and code from the **pairing** popup (not the one on the main Wireless debugging screen):

```
adb pair 192.168.1.50:37123
```

5. Connect, using the address from the main Wireless debugging screen:

```
adb connect 192.168.1.50:41234
```

6. With Projectivy installed, turn off the stock home screen and its setup helper:

```
adb shell pm disable-user --user 0 com.google.android.apps.tv.launcherx
adb shell pm disable-user --user 0 com.google.android.tungsten.setupwraith
```

7. Restart the stick from **Settings › System › Restart**. Home now lands in your launcher.

**Undo, any time:**

```
adb shell pm enable com.google.android.apps.tv.launcherx
adb shell pm enable com.google.android.tungsten.setupwraith
```

Then restart. If the screen is black after a restart and you cannot reach anything, the undo lines above fix it from the computer. As a last resort a factory reset (**Settings › System › About › Factory reset**) brings everything back, because these commands only change settings for your user, never the system itself.

The addresses above are examples. Yours are on the Wireless debugging screen. Wireless debugging turns itself off after every restart; turn it on again when you need it.

## Done when

- [ ] Home shows your favorites row, and no ads.
- [ ] Every remote button you use still does what you expect.

Next: [7. Your Home board](07-home-board.md)
