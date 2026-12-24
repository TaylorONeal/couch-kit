# 7. Your Home board (Cloudflare Pages, calendar, to-dos and agents)

**Time:** 25 minutes once. After that, updates take seconds from your phone or AI agent.

![The Home board in the Quiet theme, with sample data](images/board-quiet.png)

The Home board is a lightweight static web page hosted free on **Cloudflare Pages**. There is no database and no account with us.

It brings everything that belongs on a living-room screen into one calm view:

- **Clock, date, and greeting** sized to read across the room.
- **Coming up:** your next calendar events, fetched privately on Cloudflare.
- **To-dos & Agent brief:** your household checklist plus a short status note your AI agent can update.
- **Weather in plain sentences** plus a 12-hour rain and temperature chart from [Open-Meteo](https://open-meteo.com). Their free API is for [non-commercial use](https://open-meteo.com/en/terms), so a board in a business needs their paid plan.
- **Countdowns** ("93 days to Spring break") that hide themselves once the day passes.
- **On the TV:** one-press **Live radio** audio buttons, clickable **Live webcams**, and your **YouTube channel** names.
- **Places:** local time and weather for up to four cities where your family or friends live. Select one to fill the screen with its clock, date, next 12 hours and any webcams you added there. **Back** returns to the board.
- **Time zone note:** if the TV is set to a different time from your home (a VPN, or a trip), one line under the date says so. The board keeps showing home time.
- **House branding and seasonal themes** ([step 8](08-themes-and-branding.md)).

![A place's own page: Lisbon's clock, date and next 12 hours, sample data](images/place.png)

## How it works (simple and privacy-safe)

![How the calendar and settings reach the TV](images/cloudflare.png)

- Your settings live in one plain file: `board/config.json` in your own GitHub copy of this repo.
- **Cloudflare Pages** automatically publishes the board about a minute after every edit.
- Your calendar's **secret iCal address** stays in a Cloudflare secret (`CALENDAR_ICS_URL`). The tiny function in `functions/api/calendar.js` reads it on Cloudflare and sends only the next few upcoming events to the TV. The secret address never sits in a file and never reaches the TV.
- Optional: if you want an AI agent or phone shortcut to push live **To-dos** and **Agent notes** without committing to GitHub, store a private JSON URL in Cloudflare's `BOARD_FEED_URL` secret (`functions/api/feed.js`).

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

Cloudflare automatically wires up the `functions/` folder (`/api/calendar` and `/api/feed`). On the free plan, [static files are unlimited and functions share a 100,000 requests per day limit](https://developers.cloudflare.com/pages/functions/pricing/). One TV checks two functions every 10 minutes, which is about 300 requests a day.

## Step C: personalize with the visual Setup Helper (5 minutes)

![Setup Helper generating valid config.json for fictional Cedar Cabin](images/setup-demo.png)

Instead of wrestling with JSON commas by hand:

1. Open `https://your-board.pages.dev/setup.html` on your phone or laptop.
2. Fill in your house name, monogram, city (`lat`, `lon`, `timezone`), theme, to-dos, agent note, countdowns, live radio streams, live webcams, and playlists.
3. Click **Generate config.json** › **Copy JSON**.
4. Open `board/config.json` in your GitHub repo › click the pencil icon › paste › **Commit changes**.

**Tips for location fields:**
- **Latitude & longitude:** right-click your city in Google Maps on a computer and click the first line of the menu to copy both numbers.
- **Time zone:** use an IANA name like `America/New_York`, `America/Chicago`, `America/Denver`, `America/Los_Angeles` ([full list](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)).

Within a minute, Cloudflare Pages updates your board automatically.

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
| `BOARD_KEY` | A long random phrase, like `otter-lantern-47-maple` (recommended) | Secret |
| `CALENDAR_PRIVACY` | `busy` shows "Busy" instead of titles; omit to show titles | Text, optional |
| `CALENDAR_DAYS` | How many days ahead to show, 1 to 31 (default 7) | Text, optional |
| `BOARD_FEED_URL` | Optional private HTTPS JSON URL for live To-dos and Agent updates | Secret, optional |

Trigger one redeploy (**Deployments › ... › Retry deployment**) so the functions pick up the new secrets.

### Lock the board to your TV

When `BOARD_KEY` is set, `/api/calendar` and `/api/feed` only answer browsers that unlocked once with your key:

```
https://your-board.pages.dev/?key=otter-lantern-47-maple
```

The board saves the key in that browser's local storage and removes `?key=...` from the address bar immediately. For stronger protection, you can also put your `pages.dev` site behind **Cloudflare Access** (Zero Trust, free tier).

## Step E: update to-dos and talk to your board with AI agents

You have two simple ways to let your household or AI agent keep the board fresh:

1. **GitHub edit (no extra setup):** tell your AI agent connected to your fork (which reads [AGENTS.md](../AGENTS.md)) things like:
   - *"Add 'Buy firewood' to the living room TV to-dos and update the agent note."*
   - *"Add a countdown for our beach trip on July 12 and switch the summer theme to vinyl."*
   - *"Add SomaFM Illinois Street Lounge to the TV live radio list."*
   The agent updates `board/config.json`, runs `npm test && npm run check`, and pushes. Cloudflare Pages updates the TV automatically.
2. **Optional live JSON feed (`BOARD_FEED_URL`):** if you want instant updates without git commits, point `BOARD_FEED_URL` (as a Cloudflare Secret) at any private HTTPS JSON file your agent or shortcut writes to (see [`board/feed.example.json`](../board/feed.example.json) for a ready-to-copy template):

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

The board polls `/api/feed` every 10 minutes and overlays those to-dos and agent notes on top of `config.json`.

## Step F: put it on the TV (5 minutes)

1. Open **TV Bro** on your onn stick ([step 3](03-apps.md)).
2. Open `https://your-board.pages.dev/?key=your-key` (or without `?key=` if you skipped `BOARD_KEY`).
3. Bookmark it and set it as TV Bro's **Home page** in TV Bro settings.
4. Use the remote's D-pad arrows to move between **Live radio** buttons, **Live webcams**, **Places**, and **Pause sky**. Press **Select** to play or stop radio right on the board, or to open a place.
5. Make sure **TV Bro** sits in your Projectivy Favorites row ([step 4](04-home-screen.md)). One press opens your Home board.

The board refreshes itself automatically: clock every 15 seconds, calendar/to-dos/agent feed every 10 minutes, weather/places/theme every 30 minutes, and a full reload every 6 hours to pull `config.json` changes.

## What the calendar reader handles

`lib/ics.js` is intentionally tiny and dependency-free. It handles all-day and timed events, time zones and DST, daily/weekly (with chosen weekdays)/monthly/yearly repeats, `COUNT`, `UNTIL`, `EXDATE`, moved single instances, and cancelled events. Rare recurrence rules like "second Tuesday of the month" are skipped; PRs with a test in `tests/ics.test.js` are welcome.

## Done when

- [ ] `https://your-board.pages.dev/?demo=1` loads cleanly.
- [ ] Without `?demo=1` it displays your house name, weather, places, to-dos, radio stations, and calendar events.
- [ ] TV Bro opens it in one click from your home screen, and pressing a live radio station plays audio.

Next: [8. Fun themes and house branding](08-themes-and-branding.md)
