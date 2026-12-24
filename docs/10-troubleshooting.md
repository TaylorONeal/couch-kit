# 10. Troubleshooting and known app quirks

Plain fixes for the real-world quirks people hit on an onn 4K stick and Google TV, grouped by what you see.

## Netflix

| What you see | Why it happens & how to fix it |
|---|---|
| Pressing **Back** inside Netflix will not exit to the home screen | Netflix intercepts the Back button instead of quitting cleanly. Press the **Home** button on your remote to jump straight to Projectivy. To close it fully, use **Settings › Apps › Netflix › Force stop**. |
| Pressing **Home** inside Netflix (or another app) flashes or returns to Google TV | A Google TV update can [break Projectivy's Home button override](https://www.androidauthority.com/google-tv-update-blocks-projectivy-override-3649445). Open **Settings › System › Accessibility › Projectivy Launcher**, toggle it **Off**, wait 3 seconds, and toggle it **On**. Also check **Projectivy Settings › Accessibility › Enable button remapping**. If it keeps happening, use [step 4, level 3](04-home-screen.md#level-3-make-projectivy-permanent-and-debloat-over-wi-fi-optional-needs-a-computer). |
| The hardcoded **Netflix** remote button stopped working after Level 3 | On some remotes, branded buttons call the stock launcher. Run the undo lines in [step 4](04-home-screen.md) and restart, or launch Netflix from your Projectivy Favorites row instead. |
| Netflix says "You seem to be using a proxy or unblocker" | Your VPN server is blocked by Netflix. Pause the VPN from your Favorites row or add Netflix to VPN split tunneling ([step 5](05-vpn.md)). |

## Comcast / Xfinity Stream, DIRECTV, Hulu and Disney+

| What you see | Why it happens & how to fix it |
|---|---|
| Cannot find **Xfinity Stream** in the Google TV Play Store | Comcast says the app [cannot be installed on Android TV](https://www.xfinity.com/support/articles/xfinity-tv-app-requirements). Open the **Xfinity Stream** app on your phone on the same home Wi-Fi and tap the **Cast** button to send live channels to your onn stick's built-in Chromecast. |
| Xfinity Stream casting fails or hides local/cable channels | Make sure your phone and onn stick are on the **same non-guest Wi-Fi**, turn on **Allow LAN connections** in your VPN, and pause the VPN on the stick so Xfinity sees your home internet IP. |
| **DIRECTV** feels slow or stutters on an onn 4K stick | Live TV apps have less room on a 2 GB stick. Trim unused apps ([step 3](03-apps.md)), turn animation scales to **0.5x** ([step 2](02-wifi-and-setup.md)), hide clutter ([step 4](04-home-screen.md)), and restart (**Settings › System › Restart**). If you watch DIRECTV daily, the **onn 4K Pro (3 GB RAM)** has more headroom. |
| DIRECTV says you hit the out-of-home stream limit while at home | A VPN can make DIRECTV think your TV is [away from home](https://www.directv.com/support/article/000079946), where stream limits are lower. Add DIRECTV to your VPN's **Split Tunneling** bypass list ([step 5](05-vpn.md)). |
| **Hulu** or **Disney+** shows a location / Home network error | VPN addresses are often blocked, and Hulu + Live TV allows [four Home network changes in 12 months](https://help.disneyplus.com/en-US/article/disneyplus-home-network-trouble). Add Hulu and Disney+ to VPN **Split Tunneling** ([step 5](05-vpn.md)) before signing in. |

## The stick and remote

| What you see | Try this |
|---|---|
| Random restarts, lag, or "low power" warnings | Plug into the **wall power adapter** from the box, never the TV's USB port. |
| Wi-Fi drops or 4K buffers | Attach the **HDMI extender** to move the stick away from the TV's metal back. Switch between 5 GHz (faster close up) and 2.4 GHz (stronger through walls). |
| Setup says device is not supported in your region | onn devices are [reported to refuse setup outside the U.S. and Puerto Rico](https://9to5google.com/2024/10/29/walmart-onn-pro-update-region-lock/). Outside the U.S., use a Google TV Streamer, Chromecast with Google TV, or NVIDIA Shield ([step 1](01-buy.md)). |
| Everything feels sluggish after a few weeks | Uninstall apps you did not open this month, then **Settings › System › Restart**. |
| Volume or power buttons do not control the TV | Enable HDMI-CEC on your TV (called Anynet+, SimpLink, or Bravia Sync), or run **Settings › Remotes & Accessories › Set up remote buttons**. |

## Home screen and screensavers

| What you see | Try this |
|---|---|
| Need an app you hid in Projectivy | Open **Projectivy Settings › Edit Categories › Show hidden**, or open Android **Settings › Apps › See all apps**. Nothing hidden was deleted. |
| Black screen after restarting from Level 3 | Follow "If you are stuck after a restart" in [step 4](04-home-screen.md). Wireless debugging is off after a restart, so you have to turn it back on before `adb` can connect. A factory reset is the last resort and erases everything on the stick. |
| Aerial Views screensaver never kicks in | Turn **Off** **Projectivy Settings › Power › Enable internal idle detection**, and verify `screensaver_components` with `adb` ([step 9](09-screensavers.md)). |

## YouTube channels, radio and webcams

| What you see | Try this |
|---|---|
| Your YouTube playlist is missing on the TV | Check that the phone and TV are signed into the same Google account. Private playlists only appear for the account that created them under **Library** or **You**. |
| A channel on the Home board says **No link yet** | Add its playlist link in `setup.html` ([step 6](06-channels-radio-webcams.md#put-the-channel-on-your-home-board)). A link to a single video, Watch later or Liked videos will not work. |
| A channel opens YouTube but says the playlist is unavailable | The playlist is probably **Private**. Change it to **Unlisted**. |
| A channel shows the list and does not start playing | Add the link of the playlist's first video as the last part of the line in `setup.html`. |
| A channel button opens nothing on the TV | Check that the YouTube app is installed and not disabled. If it still fails, play the list from the YouTube app and tell us which browser you use. |
| Playlist stops after one video | Enable **Autoplay** inside YouTube settings on the TV. |
| Left/Right does not jump to the next playlist video | Left and right seek inside the current video. Press **Up** or **Down** to bring up controls, then choose **Next**. |
| A live radio button on the Home board will not play | Click it once more (some browsers require a fresh click to unlock audio), or confirm the stream URL in `board/config.json` starts with `https://` and still plays on your laptop. |

## The Home board (Cloudflare Pages)

| What you see | Try this |
|---|---|
| "config.json could not be read" | There is a JSON typo (extra comma or missing quote). Paste your details into `setup.html` ([step 7](07-home-board.md)) to generate a clean file. |
| "Calendar is locked" | Open the board once on that TV browser with `?key=your-board-key` at the end of the URL. |
| "Add CALENDAR_ICS_URL in Cloudflare" | Add the Secret in Cloudflare Pages › **Settings › Variables and Secrets**, then click **Retry deployment**. |
| Live to-dos or agent notes from `BOARD_FEED_URL` do not show | Confirm `BOARD_FEED_URL` is a valid `https://` URL returning JSON, redeploy once after adding the secret, and wait up to 10 minutes (or reload TV Bro). |
| An event is missing | Check that it is within 7 days (or increase `CALENDAR_DAYS`). Rare recurrence rules like "second Tuesday of the month" are skipped by `lib/ics.js`. |
| Times are off by hours | Fix `home.timezone` in `board/config.json` (for example `America/Chicago` or `America/New_York`). |

## Computer (`adb`) steps

| What you see | Try this |
|---|---|
| `adb pair` says "protocol fault" | Pair using the IP and port inside the **Pair device with pairing code** popup, not the main Wireless debugging port. |
| Pairing code rejected | Codes expire quickly. Open the pairing popup last and enter the command right away. |
| `adb connect` says "No route to host" | Confirm computer and stick are on the same non-guest Wi-Fi and pause any VPN on your computer. |
| Worked yesterday, refused today | Wireless debugging resets to Off after every stick reboot. Toggle it back on in Developer options. |

Still stuck? Open a GitHub issue with your device model and what you tried. **Never paste a secret calendar URL, `BOARD_KEY`, `BOARD_FEED_URL`, or a screenshot showing personal events.**
