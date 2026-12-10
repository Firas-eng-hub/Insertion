# 💼 Get Hired: a time-machine job hunt

A 5–7 minute classroom game. Each student plays a job candidate on their own phone and goes
through **3 eras × 3 stages** (1985 → today → 2040; before, during and after the interview).
That makes 9 decisions with a 20-second timer each. At the end every student gets **HIRED**,
**WAITLISTED** or **REJECTED**, and a live leaderboard on the projector shows the whole class.

| Path         | Who               | What                                                              |
|--------------|-------------------|-------------------------------------------------------------------|
| `/`          | Phones            | Join → waiting room → era intros → 9 scenarios → result card      |
| `/dashboard` | PC / projector (1920×1080) | Waiting room with QR → live "career ladder" race → podium |

`/board` redirects to `/dashboard`.

## Files

```
index.html      game (HTML + CSS + vanilla JS; scenarios are the ERAS array at the top of the script)
i18n-fr.js      French for the phones: English text → French (questions, answers, every screen)
dashboard.html  host dashboard for the PC: waiting room + QR, live ranking race, podium
api/game.js     game phases (open/lobby/playing/ended), joining, live progress after each answer
api/score.js    final scores (first attempt per game only)
api/_store.js   shared Upstash Redis helper (REST, no npm dependencies; in-memory fallback locally)
scripts/dev.mjs local preview server (no Vercel needed)
vercel.json     clean URLs (/board) and no-cache API
```

## Scoring

Best answer +10, OK +5, bad or timer runs out 0. 75–90 🟢 HIRED, 50–74 🟡 WAITLISTED, 0–49 🔴 REJECTED.
Ties go to the faster total time. The result is always recomputed on the server.

Fair play: the answer order is shuffled for every student, there is a 20 s timer, and only the
**first attempt in each game** counts. That is enforced in the browser (localStorage) and on the server (`HSETNX`
on the player id). Replays work, they just don't touch the board.

## API

- `GET /api/score` returns `{ players, counts, total }`, sorted by score then time
- `POST /api/score` with `{ id, name, avatar, score, timeMs }` saves the first attempt
- `POST /api/score?reset=KEY` clears everything and reopens the waiting room (KEY must equal `RESET_KEY`)
- `GET /api/game` returns the phase and all players with live progress; `POST /api/game` takes
  `join`, `progress`, `squeeze`, `word`, `react` (emoji) and the host actions `lobby`, `start`, `end`, `open` (with `key`)

Phones never start on their own: they wait in the waiting room until the host presses **Start** on the dashboard.
A student who joins after Start goes straight into the game.

## Deploy on Vercel

1. Push this repo to GitHub, then in Vercel choose **Add New → Project** and import it (no build settings needed).
2. **Storage → Marketplace → Upstash (Redis)**: create a free database and connect it to the project.
   This sets `KV_REST_API_URL` / `KV_REST_API_TOKEN` automatically (`UPSTASH_REDIS_REST_*` also works).
3. **Settings → Environment Variables**: add `RESET_KEY` (any secret word).
4. Redeploy. Open `https://<your-app>.vercel.app/dashboard`. The QR code points at your deployment.

Without the Redis variables, the API falls back to in-memory storage. That is fine locally, but on
Vercel scores would get lost between function instances.

## Run locally

```bash
RESET_KEY=test npm run dev
```

Then open http://localhost:3000 (game) and http://localhost:3000/dashboard (host key: `test`). To try it on a
phone, use your computer's LAN IP instead of localhost.

## Questions

Each era has a Before, During and After slot. Every slot uses one question format and has 3 possible questions;
each student gets one random question per slot (9 per game), so neighbours usually see different ones.

| Era | Before | During | After |
|---|---|---|---|
| 1985 | Pack your bag | Word tiles | Multiple choice |
| Today | Keep or bin | Spot the mistake | Word tiles |
| 2040 | Put it in order | Word tiles | Multiple choice |

- **Pack your bag** (20 s): tap the 3 useful items out of 6. 3 right = +10, 2 right = +5.
- **Keep or bin** (20 s): swipe 4 cards right (keep) or left (bin), or use the buttons. 4 right = +10, 3 right = +5.
- **Spot the mistake** (20 s): tap the biggest mistake in an email, CV or video-call screen. Each line scores 10, 5 or 0.
- **Put it in order** (25 s): tap 4 steps in the right order. Perfect = +10, one neighbouring pair swapped = +5.
- **Word tiles** (30 s): build the word from letter tiles. +10, or +5 with the first-letter hint.
- **Multiple choice** (20 s): +10 / +5 / 0 as before.

Every word a student cracks fills the **class crossword** (`crossword.js`): live on the dashboard during the
race, complete with clues on the podium, and on each phone's result screen.

- **Bonus words:** after the 9 questions, the result screen offers a bonus round. Students can try the words
  they didn't get (words the class still needs come first). No timer, no points, free hint; every word
  they crack goes straight onto the big screen, even during the podium.
- **Mystery word:** 6 circled cells, each in a different word, spell **CAREER** once those words are
  cracked. The letters fill in live on the dashboard and the phones. When the class completes it, the
  podium plays a big reveal; the host can also click **Reveal it** on the podium crossword at any time.
  Change `PHRASE` in `crossword.js` to use another word (its letters must exist in the grid).

To edit questions, change `ERAS` in `index.html`; the comment above it describes the data for each format.
Crossword words and clues live in `crossword.js` (the layout is generated automatically).

## Music and sound effects

The dashboard plays a built-in music loop on each screen: a calm lounge tune in the waiting room, a fast
chase theme during the job hunt and a bouncy victory tune on the podium. Every answer also has its own sound
on the big screen: a coin ding for +10, a boop for +5, a sad trombone for 0, plus sounds for streaks, a new
leader, and HIRED / waitlisted / rejected results.

Browsers only allow sound after a click, so click anywhere on the dashboard once (for example the key button)
and the music starts. The speaker button mutes everything.

To use your own tracks, add any of these MP3 files at the project root (next to `index.html`) and redeploy:
`lobby-music.mp3`, `race-music.mp3`, `podium-music.mp3`. A missing file just falls back to the built-in loop.

**Reveal song:** `podium-music.mp3` is a 43 s clip of *Legends Never Die* (0:45 → 1:28 of the song: the build-up and
the first chorus). It starts the moment **AND THE JOB GOES TO…** drops (the built-in drum roll is skipped), 3rd and 2nd
place come out during the build-up, and the reveal is paced so the **#1 name rises exactly on the chorus drop**.
To use another song, replace the file and set `PODIUM_SONG.peak` near the top of the music section in `dashboard.html`
to the second (inside your file) where its big moment hits. Only use music you have the right to play.

## In class (dashboard flow)

1. Open `/dashboard` on the PC (full screen, F11). Click 🔑 once and enter your `RESET_KEY`.
2. The waiting room is open straight away (after a game, click **🔄 New game** on the podium to clear it).
3. Students scan the QR code, pick an avatar and type their name. Their phones show "You're in!" and
   they pop into the waiting room on the big screen. To remove someone (wrong name, duplicate, joke name),
   hover over their seat and click the red ✕: their phone goes back to the start screen and they can join again.
   While they wait, students can squeeze a **stress ball** on their phone (silly reactions at 5, 20, 40, 70,
   100… squeezes, the ball "resigns" at 300). Each seat shows its squeeze count, the most nervous student
   gets a sticker on the big screen and a "Most nervous" award on the podium.
   They can also tap **emoji reactions** (😂🔥👏😱💪❤️): they float up the right edge of the big screen with the
   student's avatar and name. The same buttons are on the result card and on the "look at the big screen" screen,
   so the class can cheer the podium. Taps are bundled (one request every 3 s at most per phone) and the
   big screen never shows more than 14 at once.
4. Click **🚀 Start the job hunt**: every phone starts at the same moment and the dashboard switches
   to the live **career ladder**. Nobody can play before you press it: the server only accepts answers and
   scores for the game you started, and a phone still on an older game (or a reset board) is sent back to the
   waiting room. Each avatar climbs from Intern 🧃 to CEO 👑 after every answer,
   with live commentary ("🔥 Amira is ON FIRE!", "🙈 Leo chose… poorly"), lead changes and HIRED toasts.
5. Click **🏁 Reveal the podium** whenever you like: the game ends on **every phone** at once. Students still
   playing are stopped (their score so far counts), and every phone shows "The recruiter has decided! Look at the
   big screen". About 19 s later, once the big screen has crowned #1, phones show the winner and the student's own rank,
   then a button to their result card. On the big screen: drum roll, podium for the top 3, and funny
   awards (speed demon, streak master, scenic route, bravest attempt).
6. Link back to the slides: **Past** = preparation and formality,
   **Present** = test your setup and keep going, **Future** = AI as a coach, not a replacement.

## French on the phones

Every phone has an **EN | FR** switch at the top right of the start screen (French is picked automatically
when the phone's language is French). It translates the whole phone: questions, answers, explanations,
feedback, waiting room, result card, bonus words. The big screen stays in English, so a mixed class works.

- The **crossword answers stay in English** (HANDSHAKE, PORTFOLIO, EMPATHY…): the grid, the bonus words and
  the mystery word CAREER are shared by the whole class. In French, the word-tile questions say "(en anglais)",
  and the clues give the French word as a hint: a small vocabulary exercise.
- All the French text is in `i18n-fr.js`, keyed by the English text. When you change an English question in
  `index.html`, change its key in `i18n-fr.js` too (or the phone shows the English text). To list what is
  missing, open the phone page with `?i18n=check` in French and play: each missing text is logged in the console.

## Running a class of 30

Yes, 30 phones at once is fine. Each student is a separate field in one Redis hash, so nobody overwrites
anyone else, and the traffic is tiny (a few requests per second). Before class:

- **Upstash Redis must be connected.** If it isn't, the dashboard shows a red **DATABASE NOT CONNECTED**
  banner. Without it, each Vercel server instance keeps its own players and the class gets split up.
- **Database use:** phones in the waiting room check in every 2–3 s, one Redis round-trip each (3 commands).
  During the game each phone also checks every 4–6 s whether the host revealed the podium.
  A session with 30 students (5 min waiting + the game + the podium) is roughly 15,000 Redis commands,
  mostly from the waiting room: start the game soon after everyone has joined to keep it low. Emoji reactions add
  2 commands per request (one request per 3 s at most per phone, only while someone is tapping) and the dashboard
  reads the last 30 with its usual poll. Check your
  Upstash plan's monthly allowance if you run many classes.
- **Big screen:** the waiting room shows every seat up to 28, switches to compact seats up to 40, then
  shows "+N more in the corridor". The race shows the top 5 lanes (leader always on top), with the live commentary underneath, and "+N more climbing" for the rest
  (each student still sees their own score and rank on their phone).
- **Network:** school Wi-Fi or mobile data both work; a student who loses signal keeps playing, and their next
  answer sends their full score again.

## Design notes

- The landing page is a comic game-show set: rotating sunburst, a "HIRED!" rubber stamp that slams
  onto the logo (tap it to stamp again), a news crawl of absurd job ads from all three eras, and a
  nervous candidate peeking over a "HELLO my name is" sticker while reciting interview clichés
  (tap them for another one). Pressing start stamps the sticker APPROVED and launches the candidate into 1985.
- Each era is its own world: sepia newspaper and typewriter (1985), a clean app look (today), neon
  glass with a moving grid (2040). Fonts: Special Elite, Courier Prime, Inter, Orbitron, Space Grotesk.
- Animations use GSAP (+ TextPlugin, Flip) and canvas-confetti from jsDelivr, and only animate
  transform and opacity. `prefers-reduced-motion` switches everything to simple fades.
- Sounds are synthesised with the Web Audio API, so there are no audio files. They start after the
  first tap and there is a mute toggle.
- Extras included: avatar picker with outfits per era (👔 → 🎧 → 🥽), a "🔥 On fire!" streak every
  3 best answers in a row, a "Master of the Past/Present/Future" badge, haptics, and a
  screenshot-ready result card that shows your rank.
