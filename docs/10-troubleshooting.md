# 10. Troubleshooting

The fixes for what goes wrong most, roughly in order of how often.

## The stick

| What you see | Try this |
|---|---|
| Random restarts, stutter, "low power" | Power it from the wall adapter in the box, not the TV's USB port |
| Wi-Fi drops or video buffers | Use the HDMI extender to move the stick away from the TV's back. Try the 5 GHz network, or 2.4 GHz if the router is far |
| Everything feels slow | Uninstall apps you have not opened this month. Restart: **Settings › System › Restart** |
| The remote stopped responding | New batteries. Then **Settings › Remotes & Accessories** and pair it again |
| Volume buttons do nothing | Your TV may not support HDMI-CEC. Turn it on in the TV's own settings (it has brand names like Anynet+, SimpLink or Bravia Sync), or set the remote up in **Settings › Remotes & Accessories › Set up remote buttons** |

## Home screen

| What you see | Try this |
|---|---|
| Home goes back to Google TV after a while | **Settings › Accessibility › Projectivy**: off, wait, on. Or use [level 3 in step 6](06-home-screen.md#level-3-make-it-stick-optional-needs-a-computer) |
| A branded remote button stopped working after level 3 | Run the undo lines in [step 6](06-home-screen.md), restart |
| Black screen after a restart | From the computer, run the undo lines. If you cannot reach it, factory reset from **Settings › System › About › Factory reset** |

## YouTube

| What you see | Try this |
|---|---|
| The playlist is not on the TV | Same account on phone and TV? The playlist must be in your **You** tab. Private playlists only show for the owner |
| It stops after one video | Turn on **Autoplay** in YouTube's settings |
| Left and right do not skip videos | They seek inside a video. Press up or down to show the controls, then **Next** |

## The Home board

| What you see | Try this |
|---|---|
| "config.json could not be read" | A comma or quote is off. Paste the file into any JSON checker |
| "Calendar is locked" | Open the board once with `?key=` and your `BOARD_KEY` on that browser |
| "Add CALENDAR_ICS_URL in Cloudflare" | Add the secret (step D in [step 7](07-home-board.md)) and redeploy |
| An event is missing | It may use a repeat rule the reader skips; see the end of [step 7](07-home-board.md). Or it is more than 7 days out |
| Times are off by hours | Check `home.timezone` in `config.json` |
| Weather says offline | The TV is offline, or Open-Meteo is busy. It tries again in 30 minutes |
| Changes do not show | Wait a minute for Cloudflare, then reload in TV Bro |

## Computer steps

| What you see | Try this |
|---|---|
| `adb pair` fails with "protocol fault" | You used the main address. Pair against the address in the **pairing popup** |
| Pairing fails after a pause | Codes expire fast. Open the popup last and type quickly |
| `adb connect` says "No route to host" | Phone and stick on different networks, a guest network, or a VPN on the computer. Same network, VPN off |
| It worked yesterday, not today | Wireless debugging turns off on every restart. Turn it on again |

Still stuck? Open an issue with what you tried. **Never paste a calendar address, a key, or a screenshot that shows one.**
