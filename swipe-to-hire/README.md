# Swipe to Hire

A classroom game about recruitment decisions. The class compares fictional dossiers with the requirements of a junior front-end role.

## Host a synchronized classroom session

1. Open the [projector dashboard](https://swipe-to-hire-sage.vercel.app/live-host.html) and create a room.
2. Project the QR code, wait for the class to join, then start round one. The dashboard shows the countdown and the number of votes received. Keep it open on the projector so it can trigger reveals.
3. When everyone has voted or time runs out, the projector reveals the split and the deciding evidence. Press **N** or select **Next round** when you are ready. Students who join after a vote opens can play starting with the next round.
4. In the fourth round each player awards a single interview slot. Show the leaderboard when the discussion is over. The projector displays up to three nicknames, and each player sees their own score.

Admin access stays with the browser that created the room. Players join by scanning the QR code or entering the code on the [live join page](https://swipe-to-hire-sage.vercel.app/live-join.html).

## Host a self-paced online session

1. Open the [presenter dashboard](https://swipe-to-hire-sage.vercel.app/host.html) and create a room. Choose three profiles for a short classroom slot.
2. Project the QR code. Select it to enlarge it. Players can also use the [join page](https://swipe-to-hire-sage.vercel.app/join.html) with the six-character code.
3. Each player reads the dossiers, swipes or taps their own choices, then submits to reveal their score and consequences. Nicknames are optional.
4. Watch the dashboard for joined and finished players, scores and class decisions. It refreshes while the tab is visible. End the room when everyone has submitted.

Reopen the dashboard on the browser that created the room. A session is open for up to 24 hours and accepts up to 80 players. Keep the browser's cookies for admin access. Players can resume a draft from the same browser. Online play requires a connection.

## Run the shared-screen game offline

1. Open `index.html` directly in a modern browser. Keep `assets/`, `css/` and `js/` alongside it if you move the game.
2. Go fullscreen with **F** or the fullscreen button. Select **Lancer le jeu** or **Start game**.
3. Set the team names, rounds and timer. The defaults are French, two teams, five rounds and 15 seconds per round. For more discussion in a short slot, choose three rounds.
4. Project the vacancy. Explain the essential criteria and what it takes to earn an interview.
5. Read each dossier and record the team's choice. A team can **Shortlist** or **Pass**. In solo mode, drag right to shortlist or left to pass.
6. Reveal the votes together. Each decision that matches the case earns 100 points. An incorrect or missing decision earns zero. Use **Discuss** when you want to stop for a conversation.
7. After the final round, review the choices or start the victory ceremony.

The timer pauses while a dialog is open and when you switch away to Canva. When you return, resume with the toolbar or **Space**. A refreshed page opens at the welcome screen. Choose **Continue session** to restore the round or results.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| F | Enter or exit fullscreen |
| M | Mute or unmute |
| Space | Pause or resume the decision timer when focus is outside an interactive control |
| R | Reveal eligible decisions |
| N | Continue after analysis |
| Left / Right | Pass / shortlist in one-team mode |
| 1 / 2 | Team A pass / shortlist |
| 8 / 9 | Team B pass / shortlist |
| Esc | Close the open dialog or exit fullscreen |
| ? | Show shortcuts |

## Replace the demonstration content

Edit [js/candidates.js](js/candidates.js). Each vacancy has a title, company, experience expectations, essential criteria and optional strengths. Each candidate has an anonymous ID, an evidence entry for every essential criterion, an expected decision and a consequence for each possible choice. Write localized content as `[English, French]`.

Use `shown: false` when the dossier leaves a criterion unverified. List the evidence the teams can inspect and describe the trade-off their choice creates. The current rule expects **Shortlist** when the dossier demonstrates every essential criterion and **Pass** otherwise. Update the dataset validator if you change that rule. Increment the storage version in [js/config.js](js/config.js) when changing candidate IDs or reordering an existing set in a published version.

## Architecture

- [js/game.js](js/game.js) guards phase changes, vote locking and one-time scoring.
- [js/state.js](js/state.js) validates settings and saves the session in LocalStorage.
- [js/main.js](js/main.js) connects the interface, presenter actions and timing.
- [js/views.js](js/views.js) renders scenes and dialogs. [js/config.js](js/config.js) holds interface translations and game settings.
- [js/scoreboard.js](js/scoreboard.js) calculates scores from completed rounds and presenter corrections.
- [js/timer.js](js/timer.js), [js/swipe.js](js/swipe.js), [js/audio.js](js/audio.js) and [js/effects.js](js/effects.js) handle the clock, gestures, optional sound and visual effects.

## Vercel

Import the Insertion GitHub repository and keep the project root at the repository root. [vercel.json](../vercel.json) serves the static pages and deploys the [synchronized](../api/live.mjs) and [self-paced](../api/room.mjs) functions. Connect a private Vercel Blob store to supply its server-side `BLOB_READ_WRITE_TOKEN`. Opening the shared-screen game locally still requires only a browser. [Vercel project configuration](https://vercel.com/docs/project-configuration/vercel-json) · [Vercel Blob private storage](https://vercel.com/docs/vercel-blob/private-storage)

## Tests performed

`npm test` checks room authorization, concurrent joins, vote locking, timeouts, next-round admission for late players, and a four-round game with 30 simulated players.

Ran the game in Chrome with networking disabled, using the local `file://` entry point. Checked both game modes, all three two-team vote patterns, repeated reveal, wins and ties, score correction, timer controls and expiration, refresh during voting and reveal, corrupted and unavailable storage, keyboard navigation, touch gestures, and reduced motion. Checked fullscreen, all five rounds in French at 1366 × 768, gameplay at 1920 × 1080, and a one-team touch layout at 390 × 844. Simulated a tab switch to verify that the timer pauses and the session remains intact.

## Known limitations

Offline progress belongs to the browser and file location. Browser storage restrictions can prevent saving device progress. Very narrow screens can scroll so the evidence remains readable.

## Artwork

[The welcome illustration](assets/dossier-art.png) was created with the built-in ImageGen tool.

> Create a cinematic 3D hero image for Swipe to Hire, an evidence-based classroom recruitment game. Landscape 4:3 composition. On an almost-black aubergine stage, three oversized translucent candidate dossier cards hover at different depths, front card angled slightly and centered, with fine etched evidence rows, tiny abstract glyphs, and a geometric fingerprint-like avatar made of contour lines. Lavender edge lighting, a subtle warm pink rim, gentle volumetric light, glossy dark acrylic and fine film grain. Premium product photography, art-directed and restrained, generous dark perimeter for blending into a web layout. The card should read as an abstract object rather than a screenshot of an app. No people, faces, silhouettes of humans, photos, letters, numbers, logos or readable text.
