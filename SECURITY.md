# Security and privacy

## Keep these out of the repo, issues and pull requests

- Calendar iCal addresses (`CALENDAR_ICS_URL`, they work like passwords)
- Private feed URLs (`BOARD_FEED_URL`)
- `BOARD_KEY` and `BOARD_PUSH_KEY` values
- API keys, tokens, `.dev.vars` and `.env` files
- Screenshots of your own board, calendar, to-dos, or TV that show real events, names or places

Secrets go in Cloudflare Pages: your Pages project › **Settings › Variables and Secrets**, as type Secret.

## If you leaked one

Removing it from the file is not enough; it stays in git history and in forks.

- **Calendar address:** Google Calendar has **Reset** next to the secret address. iCloud: turn Public Calendar off and on to get a new link. Outlook: unpublish and publish again. Then update the Cloudflare secret.
- **BOARD_FEED_URL:** rotate or replace the private feed URL at its host, then update the Cloudflare secret.
- **BOARD_KEY:** set a new one in Cloudflare and open the board once with the new key.
- **BOARD_PUSH_KEY:** set a new one in Cloudflare, redeploy, and update your agent or shortcut. Until then, whoever has the old key can put cards and alerts on your TV.
- **Any token:** revoke it where it was made.

## Reporting a problem

Found a way the board could leak a calendar, feed, or key? Please open a GitHub security advisory on this repo (Security tab › Report a vulnerability) instead of a public issue.

## Checks

`node scripts/check.mjs` runs on every pull request. It blocks common secret patterns, calendar addresses, personal email addresses, image metadata, and em dashes. Put your own private words (your name, street, family names) in a git-ignored `private-terms.txt` and the check blocks those too before you push.
