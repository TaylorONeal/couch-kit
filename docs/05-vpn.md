# 5. VPN and split tunneling (recommended)

**Time:** 10 minutes.

![A VPN on the TV, illustration](images/vpn.png)

A VPN puts your stick's traffic inside an encrypted tunnel so your internet provider, hotel Wi-Fi, or rental network cannot see which sites and services it reaches. The VPN company can, so pick one you trust. Install it **after** your streaming apps so you can set up **split tunneling** right away for apps that check your home IP.

## When a VPN helps most

- **Traveling (hotel, Airbnb, dorm, guest Wi-Fi):** strongly recommended.
- **At home:** optional. It hides your TV's traffic from your internet provider. The apps you sign in to still know what you watch.

## Crucial step: split tunneling for US streaming and cable apps

Many U.S. streaming and cable apps either block VPN servers or check your home IP address:

| App | What happens if a VPN is on | Recommended setting |
|---|---|---|
| **Hulu / Disney+** | May refuse playback. Hulu + Live TV may also see a VPN as a different home network, and you can change that [up to four times in 12 months](https://help.disneyplus.com/en-US/article/disneyplus-home-network-trouble) | Add to **Split Tunneling** (bypass VPN) |
| **DIRECTV** | May treat your TV as [away from home](https://www.directv.com/support/article/000079946), which has lower stream limits | Add to **Split Tunneling** (bypass VPN) |
| **Comcast / Xfinity Stream** | The full in-home lineup needs your stick and phone on your Xfinity home network | Pause VPN while casting Xfinity, or bypass Chromecast / local LAN |
| **Netflix** | May show a proxy error on some servers | Use a streaming-friendly server or bypass if needed |
| **YouTube, TV Bro (Home Board), Live Radio** | Usually fine through a VPN | Leave on the VPN |

Look for **Split Tunneling** (sometimes called "Bypass VPN" or "Allow apps to bypass") inside your VPN app's settings and check **Hulu**, **Disney+**, and **DIRECTV**. Also turn on **Allow LAN connections** so phone casting and local devices keep working while the VPN is connected.

Follow each streaming service's own terms of service.

**If the clock looks wrong:** a TV that sets its time zone from its internet connection can pick the VPN server's zone. The [Home board](07-home-board.md) always shows your home city's time, and adds a line under the date when the TV is set to something else.

## Pick a VPN with a clean Android TV app

Any reputable VPN on the Google Play Store works. One well-known starting point:

- **Proton VPN** has an [Android TV app](https://protonvpn.com/support/android-tv) with QR code sign-in. The free plan works on a TV, but streaming support is paid only. Check that your plan includes split tunneling before you rely on it. This is an example, not a sponsorship.

Avoid unknown "free unlimited" VPN apps; check how a free service funds its servers before trusting it with your home network traffic.

## Set it up

1. Install your VPN app from the Play Store.
2. Open it and sign in using the **QR code** with your phone (no typing passwords with the remote).
3. Press **Connect** (choose the fastest or nearest server).
4. In the VPN app's settings (names vary, and not every app has all three):
   - Turn on **Connect on boot** (or **Always-on**).
   - Turn on **Allow LAN connections** (so casting stays working).
   - Open **Split Tunneling** and bypass any apps that require your home IP (Hulu, Disney+, DIRECTV).
5. Keep the VPN tile on your Projectivy Favorites row ([step 4](04-home-screen.md)) so pausing it for an evening takes one click.

## Done when

- [ ] The VPN app shows **Connected**.
- [ ] **Allow LAN connections** is on and your home-IP streaming apps are bypassed in split tunneling.
- [ ] YouTube and your main streaming apps both play without errors.

Next: [6. Ambient channels, live radio and webcams](06-channels-radio-webcams.md)
