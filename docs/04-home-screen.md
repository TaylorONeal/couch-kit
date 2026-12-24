# 4. A calm home screen and hiding clutter

**Time:** 10 minutes with the remote (or 20 minutes with the optional computer step).

![A home screen with one row of favorites, illustration](images/home.png)

Google TV's default home screen is built to push sponsored trailers and rows of apps you never open. This step gives you a calm home screen with **your everyday apps front and center**, and **everything else hidden out of sight yet still reachable whenever you need it**.

Pick **Level 2** (recommended default). Use Level 1 if you want no extra apps, or Level 3 if you want the stock Google TV launcher completely disabled so the Home button never slips back.

## Level 1: tidy Google TV (no extra apps)

1. Turn on **Apps only mode**: **Settings › Accounts & Sign In ›** your account › **Apps only mode**. This removes the recommendation rows.
2. **Reorder your apps:** hold **Select** on an app tile › **Move**, and put your top apps first (YouTube, Netflix, Hulu, Disney+, DIRECTV, TV Bro).
3. **Disable unused preinstalled apps:** **Settings › Apps › See all apps** › pick a preinstalled streaming app you never use › **Disable** (or **Uninstall**). Disabled apps stay safely on the stick and can be re-enabled from the same menu anytime. Never disable unfamiliar system packages.

## Level 2: Projectivy Launcher (recommended default)

[Projectivy Launcher](https://github.com/spocky/miproja1) replaces the stock home screen with rows you choose. It is free, with optional paid extras. It is not open source.

1. Open **Projectivy Launcher** from your Apps list.
2. When it asks for **Accessibility** permission, allow it (**Settings › System › Accessibility › Projectivy Launcher › Enable**). That lets Projectivy catch the **Home** button.
3. Inside **Projectivy Settings › General**, turn on **Override current launcher** and **Launch at boot**.
4. Inside **Projectivy Settings › Accessibility**, make sure button remapping / Home override is active so pressing **Home** inside Netflix, YouTube, Hulu, Disney+, or DIRECTV returns cleanly to Projectivy.
5. **Organize your rows (keep it dead simple):**
   - Pin your **Favorites** row at the top: **TV Bro (Home Board)**, **YouTube**, **Netflix**, **Hulu**, **Disney+**, **DIRECTV** (if you use it), and **VPN**.
   - **Hide the extra categories** you do not want cluttering the living room (like "Mobile Apps" or "Recommendations"): open **Projectivy Settings › Edit Categories** and toggle off or hide rows you never browse.
   - **Hide unused apps without deleting them:** long-press any app tile › **Hide**.
6. **How to reach hidden apps later:** everything you hid is still installed and ready. Open **Projectivy Settings › Edit Categories › Show hidden** (or open Android **Settings › Apps › See all apps**) whenever you need an occasional app.

**Important Netflix tip:** inside Netflix, pressing **Back** repeatedly often stops at Netflix's exit prompt instead of returning to your launcher. Press the **Home** button on the remote to jump cleanly back to Projectivy. If pressing **Home** ever flashes the old Google TV screen, toggle **Settings › System › Accessibility › Projectivy** off and back on, or use Level 3 below.

## Level 3: make Projectivy permanent and debloat over Wi-Fi (optional, needs a computer)

If a Google TV update keeps resetting the Home button override ([reported in 2026](https://www.androidauthority.com/google-tv-update-blocks-projectivy-override-3649445)), or you want maximum free memory on a 2 GB stick, disable the stock Google TV launcher via `adb`. Nothing is deleted or rooted, and every command has a one-line undo.

**Before you run this, know one remote tradeoff:** on some onn and Google TV remotes, the hardcoded branded shortcut buttons (Netflix, YouTube, Disney+, Paramount+) route through the stock launcher or firmware. On some models they keep working; on others they stop responding until you re-enable the stock launcher (or remap non-Netflix buttons). Test your remote at step 8 and keep the undo line handy.

1. On the TV: **Settings › System › About** › click **Android TV OS build** seven times to unlock Developer options.
2. Go to **Settings › System › Developer options** › turn on **USB debugging** and **Wireless debugging**.
3. Open **Wireless debugging › Pair device with pairing code**. Leave that popup on screen.
4. On a computer on the same Wi-Fi, install Android's [platform tools](https://developer.android.com/tools/releases/platform-tools) (which provides `adb`).
5. Pair using the IP, port, and 6-digit code shown inside the **pairing popup**:

```
adb pair 192.168.1.50:37123
```

6. Connect using the IP and port shown on the **main Wireless debugging screen** (different port than the pairing popup):

```
adb connect 192.168.1.50:41234
```

7. Confirm Projectivy Launcher is already installed, then disable the stock Google TV launcher and setup helper for your user:

```
adb shell pm disable-user --user 0 com.google.android.apps.tv.launcherx
adb shell pm disable-user --user 0 com.google.android.tungsten.setupwraith
```

8. **Test before you restart.** While the computer is still connected, press **Home** on the remote. If Projectivy opens, continue. If you get a black screen or anything odd, run the undo lines now. Wireless debugging turns off when the stick restarts, so undoing is easiest at this point.
9. Restart the stick: **Settings › System › Restart**. It should start in Projectivy, and **Home** should return there from any app.

**Undo, anytime:**

```
adb shell pm enable com.google.android.apps.tv.launcherx
adb shell pm enable com.google.android.tungsten.setupwraith
```

Then restart the stick. Keep Projectivy installed for as long as the stock launcher is disabled, because it is the only home screen left.

**If you are stuck after a restart:** open Settings with the remote's settings button, or reinstall Projectivy from your phone's Play Store. Turn Wireless debugging back on, reconnect, and run the undo lines. A factory reset is the last resort: it erases every app, sign-in and setting on the stick.

*(Note: the IP addresses above are made-up examples. Use the exact IP and ports displayed on your TV. Wireless debugging turns itself off on every reboot.)*

## Done when

- [ ] Pressing **Home** lands on one row of your everyday apps.
- [ ] Unused preinstalled apps are hidden (and you know how to reach them if needed).
- [ ] Opening Netflix and pressing **Home** takes you back to your launcher.

Next: [5. VPN and split tunneling](05-vpn.md)
