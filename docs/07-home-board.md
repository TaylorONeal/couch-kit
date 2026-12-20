# 7. Your Home board

**Time:** 30 minutes, once. After that, changes are an edit on your phone.

![The Home board in the Quiet theme, with sample data](images/board-quiet.png)

The board is one web page made for a TV across the room. It shows:

- **The time and date**, big, with a greeting that changes through the day.
- **Coming up:** your next five calendar events.
- **Weather in sentences** for home, with the next 12 hours drawn as rain bars and temperature dots.
- **Places:** up to four cities you care about, with their local time, weather and a note.
- **Countdowns:** "93 days to Spring break".
- **Tonight on the TV:** your playlist names from [step 5](05-youtube-playlists.md).
- **Your house name and monogram** in the corner, and a **theme** that follows the season ([step 8](08-themes-and-branding.md)).

You host it yourself, for free, on **Cloudflare Pages**. Nobody else has your calendar, and there is no account with us, because there is no us.

## How it fits together

![How the calendar and settings reach the TV](images/cloudflare.png)

- Your settings live in one file, `board/config.json`, in your own copy of this repo on GitHub.
- Cloudflare Pages publishes the board every time that file changes. It takes about a minute.
- Your calendar's **secret address** is stored as a Cloudflare secret. A small function on Cloudflare reads the calendar and hands the TV only the next few events. The address never sits in a file and never reaches the TV.
- Weather comes straight from [Open-Meteo](https://open-meteo.com), which is free and needs no key.

## Step A: your own copy (5 minutes)

1. Sign in to GitHub (a free account is fine).
2. On this repo's page, press **Fork** (top right) › **Create fork**. You now have your own copy.
3. Want your copy private? A fork of a public repo stays public, so instead use GitHub's **Import repository** ([github.com/new/import](https://github.com/new/import)): paste this repo's address and choose **Private**. Cloudflare publishes private repos just as well. Your settings file holds no secrets either way.

## Step B: make it yours (10 minutes)

Open `board/config.json` in your fork and press the pencil icon to edit. Every value in it is made-up sample data. Change:

| Setting | Example | Notes |
|---|---|---|
| `brand.name` | `"Maple House"` | Your household's name. Shown top right |
| `brand.mark` | `"MH"` | Two or three letters for the monogram |
| `home` | name, `lat`, `lon`, `timezone` | Where you live. Weather and the clock follow it |
| `units` | `"fahrenheit"` or `"celsius"` | |
| `clock` | `"12h"` or `"24h"` | |
| `places` | up to 4 | Name, `lat`, `lon`, `timezone`, and a short `note` |
| `countdowns` | label and `YYYY-MM-DD` date | The next two show. Past ones hide themselves |
| `playlists` | name and `kind` | `kind` picks the icon: `fire`, `rain`, `snow`, `water` or `music` |
| `theme`, `seasons` | `"auto"` | See [step 8](08-themes-and-branding.md) |

**Finding `lat` and `lon`:** on Google Maps on a computer, right-click the spot. The first line of the menu is the two numbers; click it to copy.

**Finding `timezone`:** use the name from the [list of tz names](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones), like `America/Chicago`, `Europe/Lisbon` or `Asia/Tokyo`.

Press **Commit changes**. If the board later shows "config.json could not be read", a comma or quote is off: paste the file into a JSON checker to find it.

## Step C: publish on Cloudflare Pages (10 minutes)

1. Sign up at [cloudflare.com](https://www.cloudflare.com) (the free plan is plenty).
2. In the dashboard: **Workers & Pages › Create application ›** the **Pages** tab › **Import an existing Git repository**. Connect GitHub and pick your fork.
3. Build settings:

| Field | Value |
|---|---|
| Framework preset | None |
| Build command | `exit 0` |
| Build output directory | `board` |
| Root directory | leave empty |

4. **Save and Deploy.** A minute later you get an address like `your-board.pages.dev`. Open it on your computer. Add `?demo=1` to the end to see it with sample data if your calendar is not connected yet.

The `functions` folder in this repo is picked up on its own; that is the calendar reader.

Cloudflare's free plan counts function calls toward a daily allowance of 100,000. The board asks for the calendar every 10 minutes, about 150 times a day.

## Step D: connect your calendar (5 minutes)

You need your calendar's **iCal address** (it ends in `.ics`).

| Calendar | Where to find it |
|---|---|
| Google Calendar | On a computer: Settings › click your calendar on the left › **Integrate calendar** › **Secret address in iCal format** |
| Apple iCloud | Calendar app › share the calendar › turn on **Public Calendar** › copy the link (it starts with `webcal://`, that is fine) |
| Outlook.com | Settings › Calendar › **Shared calendars** › **Publish a calendar** › copy the ICS link |

**Treat that address like a password.** Anyone who has it can read your calendar. Do not paste it into `config.json`, a chat, or an issue.

Then in Cloudflare: your Pages project › **Settings › Variables and Secrets › Add**.

| Name | Value | Type |
|---|---|---|
| `CALENDAR_ICS_URL` | the iCal address. Several calendars? Put them all, separated by spaces | Secret |
| `CALENDAR_PRIVACY` | `busy` shows "Busy" instead of titles. Leave it out to show titles | Text, optional |
| `BOARD_KEY` | a long random phrase, like `otter-lantern-47-maple` | Secret, optional but recommended |

Redeploy once (**Deployments › ... › Retry deployment**) so the function sees the new values.

### Lock the calendar to your TV

Without `BOARD_KEY`, anyone who guesses your `pages.dev` address could see your next few event titles. With it, the calendar only answers a browser that has the key.

Open the board once on the TV (and any computer you use) with the key on the end:

```
https://your-board.pages.dev/?key=otter-lantern-47-maple
```

The board saves the key in that browser and removes it from the address bar. You never type it again on that TV.

This is a simple lock, good for a family calendar. For more, put the whole site behind **Cloudflare Access** (Zero Trust, free for small teams) or use `CALENDAR_PRIVACY=busy`.

## Step E: put it on the TV (5 minutes)

1. Open **TV Bro** on the stick ([step 3](03-apps.md)).
2. Go to your board address, with `?key=...` the first time.
3. Bookmark it, and make it the home page in TV Bro's settings if your version offers it.
4. In your launcher, put **TV Bro** in the favorites row next to YouTube. One press, and there is the board.

The board refreshes itself: the clock every 15 seconds, the calendar every 10 minutes, the weather every 30, and the whole page every 6 hours to pick up your `config.json` edits.

**No TV Bro?** Any browser works. You can also cast a Chrome tab from a computer to the stick.

## Changing things later

Edit `board/config.json` on GitHub from your phone, commit, and the TV shows it within a minute of the next refresh (or press reload in TV Bro). Add a countdown on the drive home; it is on the TV when you walk in.

## What the calendar reader understands

`lib/ics.js` is deliberately small. It handles all-day and timed events, time zones, daily, weekly (with chosen weekdays), monthly and yearly repeats, end dates and counts, skipped dates, moved single events and cancelled events. It does not handle rare rules like "the second Tuesday of the month". If an event is missing, that is the likely reason; a pull request with a test is welcome.

## Done when

- [ ] `your-board.pages.dev/?demo=1` shows the board with sample data.
- [ ] Without `?demo=1` it shows your house name, your weather and your places.
- [ ] Your next events show up (or "Calendar is locked" until you open it once with the key).
- [ ] TV Bro opens it from the favorites row.

Next: [8. Themes and branding](08-themes-and-branding.md)
