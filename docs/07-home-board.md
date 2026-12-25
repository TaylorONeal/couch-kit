# 7. Your Home board (Cloudflare Pages, calendar, to-dos and agents)

**Time:** 25 minutes once. After that, updates take seconds from your phone or AI agent.

![The Home board in the Quiet theme, with sample data](images/board-quiet.png)

The Home board is a lightweight static web page hosted free on **Cloudflare Pages**. There is no account with us, and nothing to keep running. Storage is only involved if you turn on the optional [push](#let-an-agent-send-cards-push) feature, and then it sits in your own Cloudflare account.

It brings everything that belongs on a living-room screen into one calm view:

- **Clock, date, and greeting** sized to read across the room.
- **Coming up:** your next calendar events, fetched privately on Cloudflare. Have several calendars? Give each one a label, like Family or School. **See all** opens the days ahead on one page.
- **The headline:** the one thing to know, big beside the clock: what is on now, what is next today, and from 5 PM the first thing tomorrow. An alert takes its place while it lasts.
- **To-dos and agent note:** your first three open to-dos, your agent's note and the next countdown take turns under the weather, along with your cards. The **To-dos** button opens all of them on one page.
- **Weather in plain sentences** plus a 12-hour rain and temperature chart from [Open-Meteo](https://open-meteo.com). Their free API is for [non-commercial use](https://open-meteo.com/en/terms), so a board in a business needs their paid plan.
- **Cards:** up to six notes, quotes, lists, numbers or pictures that take turns under the weather. Select one to see them all, or use **See the cards** on the to-dos page. You write them, or your AI agent does.
- **Alerts:** something that matters now, beside the clock: what, where and until when. **Details** opens a page with what to do and what to expect. Weather warnings for your places arrive by themselves, and your agent can [send others](#let-an-agent-send-cards-push). Each one ends by itself.
- **Countdowns** ("93 days to Spring break") that hide themselves once the day passes.
- **Places:** local time and weather for the cities where your family or friends live, [in your order](#places-weather-and-alerts). Select one to fill the screen with its clock, date, next 12 hours and any webcams you added there. **Back** returns to the board.
- **Radio, Webcams and YouTube:** three buttons along the bottom. Radio keeps playing on the board after you go back. Webcams show a still picture when the camera has one, and your YouTube channels open in YouTube once you add a playlist link ([how](06-channels-radio-webcams.md#put-the-channel-on-your-home-board)).
- **Time zone note:** if the TV is set to a different time from your home (a VPN, or a trip), one line under the date says so. The board keeps showing home time.
- **House branding and seasonal themes** ([step 8](08-themes-and-branding.md)).

![A place's own page: Lisbon's clock, date and next 12 hours, sample data](images/place.png)

![The calendar page after selecting See all: six days of labeled events, sample data](images/calendar.png)

![The to-dos page with the agent note and countdowns, sample data](images/at-home.png)

![An alert beside the clock with Details and Dismiss buttons, sample data](images/alert.png)

![The alert's own page: what to do and what to expect, sample data](images/alert-page.png)

## How it works (simple and privacy-safe)

![How the calendar and settings reach the TV](images/cloudflare.png)

- Your settings live in one plain file: `board/config.json` in your own GitHub copy of this repo.
- **Cloudflare Pages** automatically publishes the board about a minute after every edit.
- Your calendar's **secret iCal address** stays in a Cloudflare secret (`CALENDAR_ICS_URL`). The tiny function in `functions/api/calendar.js` reads it on Cloudflare and sends only the next few upcoming events to the TV. The secret address never sits in a file and never reaches the TV.
- Optional: an AI agent or phone shortcut can update cards, alerts, to-dos and notes without committing to GitHub. Either it **pushes** them to your board (`functions/api/push.js`), or your board **reads** a private JSON address (`BOARD_FEED_URL`). [Step E](#step-e-update-to-dos-and-talk-to-your-board-with-ai-agents) covers both.

## Step A: make your own copy on GitHub (3 minutes)

1. Sign in to GitHub (free account).
2. Click **Fork** (top right) › **Create fork**.
3. Want your copy **private**? Forks of public repos stay public, so use GitHub's [Import repository](https://github.com/new/import) instead: paste this repo's URL and pick **Private**. Cloudflare Pages deploys private GitHub repos on the free plan.

## Step B: publish on Cloudflare Pages first (7 minutes)

Publishing first gives you your own live **Setup Helper** page so you do not have to hand-edit JSON.

1. Sign in at [cloudflare.com](https://www.cloudflare.com) (the free plan is plenty).
2. Go to **Workers & Pages › Create › Pages › Import an existing Git repository**. Connect GitHub and select your repo.
3. Enter these exact build settings:

| Field | Value |
|---|---|
| Framework preset | None |
| Build command | `exit 0` |
| Build output directory | `board` |
| Root directory | leave empty |

4. Click **Save and Deploy**. About a minute later you get a URL like `https://your-board.pages.dev`.
5. Open `https://your-board.pages.dev/?demo=1` to verify the board loads with sample data.

Cloudflare automatically wires up the `functions/` folder (`/api/calendar`, `/api/feed`, `/api/alerts` and the rest). On the free plan, [static files are unlimited and functions share a 100,000 requests per day limit](https://developers.cloudflare.com/pages/functions/pricing/). One TV checks the calendar and feed every 10 minutes and alerts every 5, which is about 580 requests a day. With push turned on it checks for updates every 2 minutes, about 1,150 a day.

## Step C: personalize with the visual Setup Helper (5 minutes)

![Setup Helper generating valid config.json for fictional Cedar Cabin](images/setup-demo.png)

Instead of wrestling with JSON commas by hand:

1. Open `https://your-board.pages.dev/setup.html` on your phone or laptop.
2. Fill in your house name, monogram, city (`lat`, `lon`, `timezone`), theme, to-dos, agent note, cards, countdowns, live radio streams, live webcams, and playlists.
3. Click **Generate config.json** › **Copy JSON**.
4. Open `board/config.json` in your GitHub repo › click the pencil icon › paste › **Commit changes**.

**Tips for location fields:**
- **Latitude & longitude:** right-click your city in Google Maps on a computer and click the first line of the menu to copy both numbers.
- **Time zone:** use an IANA name like `America/New_York`, `America/Chicago`, `America/Denver`, `America/Los_Angeles` ([full list](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)).

Within a minute, Cloudflare Pages updates your board automatically.

### Places, weather and alerts

Every place is one row in the Setup Helper, or one entry in `locations`:

| `kind` | What it is |
|---|---|
| `home` | Your city from `home`. The clock and calendar always run on home time, wherever home sits in the list. |
| `device` | This TV, only if it is somewhere else, like a cabin. |
| `vpn` | Where your VPN comes out. Cloudflare tells the board, so there is nothing to type. Off until you turn it on. |
| `place` | Any other city. |

- **Order:** move a row with **Up** and **Down**. The first place with **Weather** on gets the big weather card, and the next four get the row at the bottom.
- **Weather** and **Alerts** are separate switches. Turn off Weather to watch a place for warnings without showing it.
- You can list up to 8 places, counting home, this TV and the VPN.
- **The VPN place is a guess.** It appears when your connection comes out more than 300 km from home and from this TV. A trip can look like a VPN, and a nearby VPN city does not show up.

```json
"locations": [
  { "kind": "home", "weather": true, "alerts": true },
  { "kind": "place", "name": "Lisbon", "lat": 38.72, "lon": -9.14, "timezone": "Europe/Lisbon", "weather": true, "alerts": false },
  { "kind": "vpn", "weather": true, "alerts": false }
]
```

**Where alerts come from.** Places with a United States time zone use the [National Weather Service](https://www.weather.gov/documentation/services-web-alerts), checked every 5 minutes. Tests and minor notices are left out. Other places have no official source here, so the board notes thunderstorms, freezing rain, heavy snow or heavy rain likely in the next 12 hours, and says it comes from the forecast.

**Do not rely on the TV for safety.** The TV may be off, asleep or offline. Keep emergency alerts on your phone turned on.

## Step D: connect your calendar privately (5 minutes)

Grab your calendar's **iCal address** (ends in `.ics`):

| Calendar | Where to find it |
|---|---|
| Google Calendar | On a computer: Settings › click your calendar on the left › **Integrate calendar** › **Secret address in iCal format** |
| Apple iCloud | Calendar app › share calendar › turn on **Public Calendar** › copy link (`webcal://` works automatically) |
| Outlook.com | Settings › Calendar › **Shared calendars** › **Publish a calendar** › copy the ICS link |

**Treat this address like a password.** Never paste it into `config.json`, a commit, a chat, or an issue.

In Cloudflare: open your Pages project › **Settings › Variables and Secrets › Add**:

| Name | Value | Type |
|---|---|---|
| `CALENDAR_ICS_URL` | Your iCal URL (for multiple calendars, separate URLs with spaces) | Secret |
| `BOARD_KEY` | A long random phrase, like `otter-lantern-47-maple`. Strongly recommended: without it, anyone with your board's address can read your events | Secret |
| `CALENDAR_PRIVACY` | `busy` shows "Busy" instead of titles; omit to show titles | Text, optional |
| `CALENDAR_LABELS` | Names for your calendars, in the same order as the addresses, like `Family, School` | Text, optional |
| `CALENDAR_DAYS` | How many days ahead to show, 1 to 31 (default 7) | Text, optional |
| `BOARD_FEED_URL` | Optional private HTTPS JSON URL for live updates | Secret, optional |
| `BOARD_PUSH_KEY` | Lets an agent send cards to your board. See [push](#let-an-agent-send-cards-push) | Secret, optional |

Trigger one redeploy (**Deployments › ... › Retry deployment**) so the functions pick up the new secrets.

### Lock the board to your TV

When `BOARD_KEY` is set, `/api/calendar` and `/api/feed` only answer browsers that unlocked once with your key:

```
https://your-board.pages.dev/?key=otter-lantern-47-maple
```

The board saves the key in that browser's local storage and removes `?key=...` from the address bar immediately. For stronger protection, you can also put your `pages.dev` site behind **Cloudflare Access** (Zero Trust, free tier).

> **Without `BOARD_KEY`, these answers are open.** Anyone who has your board's address can read your calendar events, and the cards, notes, alerts and to-dos from a feed or push. This stays allowed, for a board that never leaves your home network, but the functions log a warning in Cloudflare (**Workers & Pages › your project › Logs**) each time they start with `CALENDAR_ICS_URL`, `BOARD_FEED_URL` or `BOARD_KV` set and no `BOARD_KEY`. A `pages.dev` address is public, so set `BOARD_KEY` unless you also use Cloudflare Access.

## Step E: update to-dos and talk to your board with AI agents

There are three ways to let your household or AI agent keep the board fresh:

1. **GitHub edit (no extra setup):** tell your AI agent connected to your fork (which reads [AGENTS.md](../AGENTS.md)) things like:
   - *"Add 'Buy firewood' to the living room TV to-dos and update the agent note."*
   - *"Add a countdown for our beach trip on July 12 and switch the summer theme to vinyl."*
   - *"Add SomaFM Illinois Street Lounge to the TV live radio list."*
   - *"Put up a card with the packing list for the lake, and take it down after July 2."*
   The agent updates `board/config.json`, runs `npm test && npm run check`, and pushes. Cloudflare Pages updates the TV automatically.
2. **Push (instant, no commits):** your agent sends cards, alerts, to-dos or notes straight to your board. Set it up [below](#let-an-agent-send-cards-push).
3. **Live JSON feed (`BOARD_FEED_URL`):** if your agent already writes a file somewhere, point `BOARD_FEED_URL` (as a Cloudflare Secret) at any private HTTPS JSON file your agent or shortcut writes to (see [`board/feed.example.json`](../board/feed.example.json) for a ready-to-copy template):

```json
{
  "todos": [
    { "text": "Take out recycling tonight", "done": false, "tag": "Home" },
    { "text": "Call plumber", "done": false, "tag": "House" }
  ],
  "agent": {
    "enabled": true,
    "name": "House Agent",
    "note": "Rain clears by 6 PM. Dinner reservation is at 7:30."
  }
}
```

The board checks `/api/feed` every 10 minutes, or every 2 with push turned on. What it finds goes on top of `config.json`. If you use both a feed and push, the pushed field wins.

### Let an agent send cards (push)

![The cards page with four cards, sample data](images/cards.png)

Setup takes about five minutes, once:

1. In Cloudflare, go to **Storage & Databases › KV** and create a namespace. Any name works, like `home-board`.
2. Open your Pages project › **Settings › Bindings › Add › KV namespace**. Set the variable name to exactly `BOARD_KV` and pick your namespace ([Cloudflare's steps](https://developers.cloudflare.com/pages/functions/bindings/#kv-namespaces)).
3. Under **Settings › Variables and Secrets**, add a Secret named `BOARD_PUSH_KEY`. Use at least 24 random characters, for example from your password manager. It has to differ from `BOARD_KEY`, so a TV that can read the board can't write to it.
4. Redeploy (**Deployments › ... › Retry deployment**).
5. Save the push key wherever your agent or shortcut app keeps its secrets. Don't type it into a chat or put it in a file in your repo.

Then anything that can send a web request can update the TV:

```
curl -X POST https://your-board.pages.dev/api/push \
  -H "Authorization: Bearer $BOARD_PUSH_KEY" \
  -H "Content-Type: application/json" \
  -d '{"cards":[{"type":"note","title":"From the kitchen","text":"Chili is in the slow cooker."}]}'
```

The answer lists what was saved and explains anything that was left out, so an agent can fix its own mistakes.

**What you can send.** Send only the fields you want to change. Each one replaces what was pushed before, and `null` takes it away, so the board goes back to the feed or `config.json`.

| Field | Holds |
|---|---|
| `cards` | Up to 6 cards |
| `alert` | One alert: `text`, and optionally `detail`, `urgent` and `until`. Without `until` it ends after 12 hours |
| `todos`, `agent` | The same shape as in `config.json` |
| `countdowns`, `radio`, `webcams` | The same shape as in `config.json` |

**Card types.** Every card can also have a `title`, a `from` name and an `until`.

| `type` | Also needs | Can have |
|---|---|---|
| `note` | `text` | |
| `quote` | `text` | `by` |
| `list` | `items` (up to 5) | |
| `number` | `value` | `text` |
| `picture` | `image`, an `https://` address | `text`, `credit` |

`until` takes a date (`2027-07-02` shows through that day) or a date and time with its offset (`2027-07-02T18:00:00-05:00`). [`board/feed.example.json`](../board/feed.example.json) has examples to copy.

**Good jobs for an agent:** a packing list the night before a trip, tonight's dinner, a school closing as an alert, a photo of the week. If yours can run on a schedule, ask it to refresh the cards every morning. Tell it to keep private details off a screen that guests can see.

**Limits.** Cloudflare's free plan allows [1,000 KV writes and 100,000 reads a day](https://developers.cloudflare.com/kv/platform/limits/), and each field you send is one write. A change can take [a minute or more](https://developers.cloudflare.com/kv/concepts/how-kv-works/) to show up everywhere, plus up to 2 minutes until the TV next checks.

## Step F: put it on the TV (5 minutes)

1. Open **TV Bro** on your onn stick ([step 3](03-apps.md)).
2. Open `https://your-board.pages.dev/?key=your-key` (or without `?key=` if you skipped `BOARD_KEY`).
3. Bookmark it and set it as TV Bro's **Home page** in TV Bro settings.
4. Use the remote's D-pad arrows to move around the board. The first press lands on the **To-dos** button. Press **Select** to open to-dos, radio, webcams, YouTube, a card, a place or the days ahead. While a station plays, **Stop** is on the board. **Back** returns to the board.
5. Make sure **TV Bro** sits in your Projectivy Favorites row ([step 4](04-home-screen.md)). One press opens your Home board.

The board refreshes itself automatically: clock every 15 seconds, calendar and feed every 10 minutes (the feed every 2 with push turned on), cards every 20 seconds, weather alerts every 5 minutes, weather/places/theme every 30 minutes, and a full reload every 6 hours to pull `config.json` changes.

## What the calendar reader handles

`lib/ics.js` is intentionally tiny and dependency-free. It handles all-day and timed events, time zones and DST, daily/weekly (with chosen weekdays)/monthly/yearly repeats, `COUNT`, `UNTIL`, `EXDATE`, moved single instances, and cancelled events. Rare recurrence rules like "second Tuesday of the month" are skipped; PRs with a test in `tests/ics.test.js` are welcome.

## Done when

- [ ] `https://your-board.pages.dev/?demo=1` loads cleanly.
- [ ] Without `?demo=1` it displays your house name, weather, places, to-dos, radio stations, and calendar events.
- [ ] If you set up push: a card you send shows on the TV within a few minutes.
- [ ] TV Bro opens it in one click from your home screen, and pressing a live radio station plays audio.

Next: [8. Fun themes and house branding](08-themes-and-branding.md)
