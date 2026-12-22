# 5. VPN and split tunneling (recommended)

**Time:** 10 minutes.

![A VPN on the TV, illustration](images/vpn.png)

A VPN puts your stick's traffic inside an encrypted tunnel so your internet provider, hotel Wi-Fi, or rental network cannot watch everything you stream. Installing it **after** your streaming apps lets you set up **split tunneling** right away so apps that check your home IP never break.

## When a VPN helps most

- **Traveling (hotel, Airbnb, dorm, guest Wi-Fi):** strongly recommended.
- **At home:** keeps your internet provider from logging your TV activity.

## Crucial step: split tunneling for US streaming and cable apps

Many U.S. streaming and cable apps either block VPN servers or check your home IP address:

| App | What happens if a VPN is on | Recommended setting |
|---|---|---|
| **Hulu / Disney+** | Often refuses playback or counts a VPN IP as a "home network change" (limited to 4 per year) | Add to **Split Tunneling** (bypass VPN) |
| **DIRECTV** | May treat your TV as out-of-home (capped at 2 TV streams) or trigger local sports blackouts | Add to **Split Tunneling** (bypass VPN) |
| **Comcast / Xfinity Stream** | Casting full in-home cable lineup requires your stick and phone to appear on your Xfinity home network | Pause VPN while casting Xfinity, or bypass Chromecast / local LAN |
| **Netflix** | May show a proxy error on some free servers | Use a streaming-friendly server or bypass if needed |
| **YouTube, TV Bro (Home Board), Live Radio** | Works great through a VPN | Keep protected by VPN |

Look for **Split Tunneling** (sometimes called "Bypass VPN" or "Allow apps to bypass") inside your VPN app's settings and check **Hulu**, **Disney+**, and **DIRECTV**. Also turn on **Allow LAN connections** so phone casting and local devices keep working while the VPN is connected.

Follow each streaming service's own terms of service.

## Pick a VPN with a clean Android TV app

Any reputable VPN on the Google Play Store works. One well-known starting point:

- **Proton VPN** has an Android TV app on the Play Store with a free privacy tier and paid tiers that include streaming servers and split tunneling. Setup guide: [protonvpn.com/support/android-tv](https://protonvpn.com/support/android-tv).

Avoid unknown "free unlimited" VPN apps; check how a free service funds its servers before trusting it with your home network traffic.

## Set it up

1. Install your VPN app from the Play Store.
2. Open it and sign in using the **QR code** with your phone (no typing passwords with the remote).
3. Press **Connect** (choose the fastest or nearest server).
4. In the VPN app's settings:
   - Turn on **Connect on boot** (or **Always-on**).
   - Turn on **Allow LAN connections** (so casting stays working).
   - Open **Split Tunneling** and bypass any apps that require your home IP (Hulu, Disney+, DIRECTV).
5. Keep the VPN tile on your Projectivy Favorites row ([step 4](04-home-screen.md)) so pausing it for an evening takes one click.

## Done when

- [ ] The VPN app shows **Connected**.
- [ ] **Allow LAN connections** is on and your home-IP streaming apps are bypassed in split tunneling.
- [ ] YouTube and your main streaming apps both play without errors.

Next: [6. Ambient channels, live radio and webcams](06-channels-radio-webcams.md)
