# 3. Your everyday apps and known quirks

**Time:** 15 minutes.

A cheap stick feels fast when it only runs what your house actually watches. Start with the everyday apps most U.S. households use, add the three small Couch Kit helpers, and hide everything else in [step 4](04-home-screen.md).

## How to install fast

- **From your phone (easiest):** open the Google Play Store on your phone, find the app, tap the small arrow next to **Install**, and select your onn stick.
- **On the TV:** open the **Apps** tab › search by name › **Install**.

## Part A: Everyday streaming and live TV apps

Install only the ones you actually subscribe to or watch every week:

| App | Status on Google TV | What to know up front |
|---|---|---|
| **YouTube** | Built in (`com.google.android.youtube.tv`) | Powers your free ambient channels and live cams in [step 6](06-channels-radio-webcams.md). Sign in with the same Google account you use on your phone. |
| **Netflix** | Play Store (`com.netflix.ninja`) | **Known quirk:** pressing **Back** inside Netflix does not exit straight to your custom home screen. Press **Home** instead, or press **Back** until the left sidebar opens › **Get Help** › **Exit Netflix**. See [Troubleshooting](10-troubleshooting.md#netflix) for the remote button quirk too. |
| **Hulu** | Play Store (`com.hulu.livingroomplus`) | Enforces a **Home network** check (especially for Hulu + Live TV, limited to 4 changes per year) and blocks most VPN servers. Exclude Hulu in VPN split tunneling ([step 5](05-vpn.md)). |
| **Disney+** | Play Store (`com.disney.disneyplus`) | Shares household network checks with Hulu and blocks many VPN servers. Exclude Disney+ in VPN split tunneling ([step 5](05-vpn.md)). |
| **DIRECTV** | Play Store (`com.att.tv`) | Works for both DIRECTV satellite and DIRECTV Stream logins. It is memory-heavy on 2 GB sticks, so debloating ([step 4](04-home-screen.md)) makes a big difference. Pause or split-tunnel your VPN so you keep unlimited in-home streams instead of hitting the 2-TV out-of-home cap. |
| **Comcast / Xfinity Stream** | **No native Google TV app** (use built-in Chromecast) | Comcast still does not publish a native Xfinity Stream app in the Google TV Play Store. Instead, open the **Xfinity Stream** app on your phone (iPhone or Android) on the same home Wi-Fi and tap the **Cast** icon to send live cable channels straight to the onn stick. Pause your VPN on the stick so Xfinity sees your home network for full channel access. |

Have another service you truly open weekly (Prime Video, Max, Apple TV, Peacock, Plex, Jellyfin, Spotify)? Add it here, and stop there.

## Part B: The three Couch Kit helper apps

All three are on the Google Play Store. No sideloading required.

| App | What it does | Cost | Play Store ID |
|---|---|---|---|
| **Projectivy Launcher** | Clean, ad-free home screen where you hide clutter without deleting anything ([step 4](04-home-screen.md)) | Free (optional paid extras) | `com.spocky.projengmenu` |
| **TV Bro** | Open-source browser made for TV remotes, used to open your Home board and live radio ([step 7](07-home-board.md)) | Free, open source | `com.phlox.tvwebbrowser` |
| **Aerial Views** | Open-source screensaver with 4K landscapes, your own photos/videos, clock and family notes ([step 9](09-screensavers.md)) | Free, open source | `com.neilturner.aerialviews` |

## What not to install

- **"RAM cleaner", "booster", or "antivirus" apps.** They waste background memory and slow the stick down.
- **Random APKs from outside the Play Store** unless you trust the source and know why you need it.
- **Multiple launchers or multiple button mappers at once.** They fight over Accessibility permissions and make the Home button unreliable.

## Done when

- [ ] Your everyday streaming and live TV apps (from YouTube, Netflix, Hulu, Disney+, DIRECTV) are installed and signed in.
- [ ] If you use Comcast / Xfinity, you tested casting a channel from the Xfinity Stream phone app to the stick.
- [ ] Projectivy Launcher, TV Bro, and Aerial Views are installed.

Next: [4. A calm home screen and hiding clutter](04-home-screen.md)
