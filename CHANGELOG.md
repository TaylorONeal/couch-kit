# Changelog

Notable changes, newest first. Versions follow [semantic versioning](https://semver.org).

## Unreleased

- **Christmas theme:** strung lights, a snowy village and trimmed trees. It is the tenth theme, and it is only on when you choose it.
- **Stations for one theme:** a radio station with a `theme` shows only while that theme is on, and goes first. The two sample Christmas stations use it, so the radio is general the rest of the year.
- **Readable from the couch:** all text on the board is bigger, and none is under about 24 pixels on a 1080p screen. To make room, to-dos, the agent note and the next countdown take turns with your cards, and radio, webcams and YouTube each have one button. Everything that left the front is one press away. Nothing in `config.json` changes.
- **The headline:** the one thing to know sits big beside the clock: what is on now, what is next today, and from 5 PM the first thing tomorrow. An alert takes its place while it lasts.
- **A page for to-dos** with up to 8 items, the agent note and countdowns, and **a page for radio** with up to 8 stations.
- **The remote starts somewhere known:** the first arrow press lands on the row of buttons, and nothing is outlined before that.
- **Open board warning:** `/api/calendar` and `/api/feed` log a warning in Cloudflare when a calendar, feed or push store is set up without `BOARD_KEY`, and the guide says plainly that those answers are then open to anyone with the board's address. Nothing changes for boards that work today.
- **Cards:** notes, quotes, lists, numbers and pictures take turns under the weather. Select one to see them all. Write them in `config.json` or the Setup Helper.
- **Push:** an AI agent or phone shortcut can send cards, alerts, to-dos and notes to `/api/push`, with no commit. Off until you add a KV namespace and `BOARD_PUSH_KEY`.
- **Places in your order:** home, this TV, your VPN and other cities sit in one `locations` list. Each has its own **Weather** and **Alerts** switch, and the Setup Helper moves them up and down. An older `config.json` with `places` still works.
- **Weather alerts:** the board watches each place with **Alerts** on. United States places use the National Weather Service, and others get a note from the forecast. This is on for the places you already have.
- **Alerts:** what, where and until when beside the clock, with **Details** and **Dismiss**. **Details** opens one page with what to do and what to expect. A button at the bottom brings dismissed alerts back while they last.
- **YouTube channels that play:** a playlist with a link opens in YouTube from the board. Before, the board only showed its name. A channels page lists up to 8 with steps to add one, and the Setup Helper checks each link and explains what is wrong.
- **Webcam pages:** each webcam opens on its own page, with a still picture when there is one. More than two are now reachable from the board.
- **Days ahead:** **See all** opens the calendar on one page, and `CALENDAR_LABELS` names each calendar.
- **Places open up:** select a city to fill the screen with its own clock and date, the gap from home, the next 12 hours and the webcams you added there. **Back**, **Escape** or the button returns to the same card.
- **The right day:** a place card shows the weekday when that city is on a different date from home.
- **Time zone note:** a line under the date when the TV's time differs from home, as it can with a VPN or on a trip.

## 1.0.0 (2026-12-24)

First open-source release.

- **Guide:** ten steps from buying a stick to screensavers, with sources for device specs, region limits and streaming-service rules.
- **Home board:** calendar, to-dos, agent note, weather, places, countdowns, live radio and webcams.
- **Nine animated scenes:** each theme has its own drawn scene, held to a tested drawing budget for small graphics chips. **Pause sky** is remembered between visits.
- **Setup Helper and visual guide:** build `config.json` from a form, and tick steps off as you go.
- **Safer launcher steps:** test the Home button before restarting, and what to do if you are stuck.
