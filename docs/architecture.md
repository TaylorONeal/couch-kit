# How the Home board works

For anyone changing the code. If you only want a board, go to [step 7](07-home-board.md).

```mermaid
flowchart LR
  subgraph CF[Your Cloudflare Pages project]
    Files["board/ (plain files)"]
    Cal["/api/calendar"]
    Feed["/api/feed"]
    Push["/api/push (optional)"]
    KV[("BOARD_KV (optional)")]
    Sec[("Secrets")]
  end
  TV["TV browser"] --> Files
  TV -->|every 10 min| Cal
  TV -->|every 10 min, or 2 with push| Feed
  Agent["Your agent or shortcut"] -->|push key| Push
  Push --> KV --> Feed
  Sec -.-> Cal
  Sec -.-> Feed
  Sec -.-> Push
  Cal --> ICS["Your calendar (.ics)"]
  Feed --> JSON["Your private JSON (optional)"]
  TV -->|every 5 min| Alerts["/api/alerts"] --> NWS["National Weather Service"]
  TV -->|every 30 min| WX["Open-Meteo"]
  TV -->|when you press play| Radio["Radio station"]
```

## The pieces

| File | Job |
|---|---|
| `board/logic.js` | Rules with no page or network: greetings, weather wording, theme by season, countdowns. Test these first. |
| `board/app.js` | Loads the config, calendar, feed and weather, and fills in the page |
| `board/cards.js` | What a card, an alert and every other live field may contain. The board, the feed and push all use it. |
| `board/places.js` | The ordered places, their weather and alerts switches, and which alerts are worth showing |
| `board/sky.js` | One animated scene per theme |
| `board/style.css` | Layout, and one colour block per theme |
| `board/setup.html`, `setup.js` | Builds a `config.json` in the browser. Nothing you type is uploaded. |
| `functions/api/calendar.js` | Reads the secret calendar address and returns up to 20 events |
| `functions/api/feed.js` | Merges the optional private feed with what was pushed, and passes on only the fields it knows. A pushed field wins. |
| `functions/api/push.js` | Checks the push key, cleans what was sent and saves it |
| `functions/api/alerts.js`, `lib/nws.js` | Ask the National Weather Service about up to 8 spots, drop tests and minor notices, and keep the first sentences |
| `functions/api/here.js` | Says roughly where the connection comes out, from what Cloudflare already knows. Called only when the `vpn` place is on |
| `lib/store.js` | Saves each field as its own KV entry, so two updates close together do not undo each other |
| `lib/http.js` | Small helpers the functions share |
| `lib/ics.js` | iCal reader, including common repeating events |

## Choices worth keeping

- **No build and no runtime dependencies.** What is in `board/` is what the TV runs, so a fork still works years from now.
- **Secrets stay on Cloudflare.** The browser asks a function, and the function holds the address. Errors never include it.
- **Text is text.** Anything from the config, calendar or feed is set with `textContent`, and links and streams must be `https://`. The one exception is built by the board itself: `playlistHref` turns a checked YouTube playlist into an Android `intent:` link, because TV Bro opens a plain web link inside the browser.
- **Two keys.** `BOARD_KEY` reads and `BOARD_PUSH_KEY` writes. They must differ, so a TV can never change its own board.
- **An alert stays through a hiccup.** If a check fails, the board keeps the last alerts until each one ends, and the footer says alerts are offline.
- **Alerts are filtered, not ranked by guesswork.** Severity comes from the National Weather Service. Without an official source the board says so on the alert.
- **Readable from the couch.** No text on the board is under `1.25vw`, about 24 pixels on a 1080p screen, and what you came to read is `1.7vw` or more. `tests/type.test.js` holds the first number. When something does not fit, give it a page instead of smaller text.
- **One spot, one thing.** The place beside the clock holds the headline, or an alert while there is one. To-dos, the agent note and countdowns take turns with the cards.
- **A failure is one quiet card.** If the weather or calendar is down, the rest of the board carries on.

| Refreshes | How often |
|---|---|
| Clock | 15 seconds |
| Card on show | 20 seconds |
| Webcam still, while its page is open | 1 minute |
| Calendar | 10 minutes |
| Feed | 10 minutes, or 2 with push turned on |
| Weather alerts | 5 minutes |
| Weather, places, VPN city, automatic theme | 30 minutes |
| Whole page, to pick up a new version | 6 hours |

## The sky budget

A streaming stick has a small graphics chip, and the cards cover most of the screen. So:

- One canvas at half resolution, 30 frames a second.
- At most 90 moving pieces and `MAX_DRAWS` (110) draw calls a frame.
- Gradients, blurs and detailed art are painted **once**, into offscreen pictures, when the scene starts. A frame only moves, scales and fades those pictures.
- It stops while the page is hidden, and shows one still frame for reduced motion, **Pause sky**, or `?now=`.

`tests/sky.test.js` runs every scene for two simulated minutes and fails if one goes over. It counts work; it cannot tell you how a scene feels on a real stick, so watch it on a TV too.

## Adding a sky scene

1. Add a `.theme-yourname` colour block to `board/style.css`, with cards at `0.90` opacity or higher.
2. Add `yourname` to `THEMES` in `board/logic.js`.
3. Add a `yourname(s)` function to `scenes` in `board/sky.js`. Paint the art first, then return the function that runs each frame:

   ```js
   yourname(s) {
     const { ctx, W, H, u, rnd } = s;
     const spark = s.glow('255,200,120', 0.1);        // soft round light, painted once
     const back = s.layer(W, H, (g) => { /* hills, moon */ });
     const dots = list(20, () => ({ x: rnd(), p: rnd() * TAU }));
     return (t, dt) => {                              // milliseconds
       ctx.drawImage(back, 0, 0);
       for (const d of dots) s.put(spark, d.x * W, H * 0.12, 12 * u, 12 * u, 0.5 + 0.5 * wave(t, 4000, d.p));
     };
   },
   ```

4. Run `npm test`, then look at `http://localhost:8788/?demo=1&theme=yourname`.

Things we learned drawing the first nine:

- **Put the interesting part where people can see it:** the band beside the clock (the top fifth), the side margins and the bottom edge. `FOCUS_X` and `HORIZON` mark the spot.
- **Paint soft light small and strong, then stretch it once.** Many faint full-size gradients on top of each other show up as a visible grid.
- **Move by `dt`, not by frame.** The speed then stays right when a stick drops frames.
- **Use `rnd`, not `Math.random`,** so pictures and tests come out the same each time.
