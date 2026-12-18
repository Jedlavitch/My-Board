# My board

A personal home screen for a smart display (built for a Facebook Portal). It takes turns with
[Transit Project](https://transitproject.online)'s sky view.

- **My board:** clock, live weather, your next trip, today/tomorrow from your calendars, countdowns, to-dos, and what's playing on Spotify
- **City movement map:** your city's live Transit Project board (`dc.html` etc.) takes turns with sky view
- **Big Home button** at the bottom center of the transit views returns to the board
- **Sky view first:** `transitproject.online/night.html` is on screen most of the time (12 min by default), and the board pops up for 1 minute between, plus 10 minutes before each calendar event. If anything on the board fails, sky view is what shows
- **Full screen** with the ⛶ button (or on first tap), and the screen is kept awake
- **Nothing expires:** the calendar comes from private iCal links through your own Worker, and Spotify uses refresh tokens

Everything personal stays in the display's browser (localStorage) or in your Worker's secrets.
None of it is in this repo.

## Setup

1. **Host it:** repo Settings → Pages → Deploy from branch → `main` / root. The board lives at
   `https://<you>.github.io/<repo>/`.
2. **Calendar:** deploy `calendar-worker.js` to Cloudflare Workers (steps at the top of that file).
   On the board, open ⚙ → Calendar feed and enter `https://<worker>.workers.dev/?key=<KEY>`.
3. **Spotify:** at developer.spotify.com create an app, add the board's exact address as a redirect URI,
   then paste the Client ID in ⚙ and tap Connect Spotify.
4. **Sky view:** pick the city in ⚙. If Transit Project asks for a licence key inside the frame,
   enter it once there.
