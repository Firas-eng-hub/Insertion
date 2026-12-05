# PROJECT: SWIPE TO HIRE — Interactive Recruitment Game

## 1. Project context

Build a stunning, production-quality, interactive browser-based recruitment mini-game called **Swipe to Hire**.

This application will be used during a university classroom presentation about job search methods in the past, present and future, and job interview practices.

The main educational presentation already exists separately in Canva. This application is NOT a presentation website, an educational slide deck, a real recruitment platform or a real dating application.

It is a standalone interactive classroom activity designed to entertain, encourage discussion and involve the audience.

The audience will temporarily become recruiters and compete to make evidence-based shortlisting decisions about fictional candidates.

The live activity is designed to run in 2–3 minutes.

## 2. Technical requirements

Use:

- HTML5
- CSS3
- Vanilla JavaScript
- CSS animations and transitions
- Web Animations API where appropriate
- Pointer Events API for swipe gestures
- Web Audio API for optional sound effects
- Canvas API for particle effects and confetti
- LocalStorage for session persistence

Do not require:

- React, Angular or Vue
- A backend server
- A database
- Authentication
- External AI services
- Paid APIs
- Internet connectivity
- npm installation

The application must work offline by opening index.html directly in a modern browser.

Use relative file paths and avoid runtime fetch requests or ES module imports that could fail under the file:// protocol.

Use inline SVG icons and locally available assets. Do not depend on external CDNs.

Host the static application on Vercel while preserving direct offline launch from `index.html`.

## 3. File structure

Create the following project structure:

```text
swipe-to-hire/
├── index.html
├── css/
│   ├── main.css
│   ├── components.css
│   ├── animations.css
│   └── responsive.css
├── js/
│   ├── config.js
│   ├── candidates.js
│   ├── state.js
│   ├── game.js
│   ├── swipe.js
│   ├── timer.js
│   ├── scoreboard.js
│   ├── audio.js
│   ├── effects.js
│   └── main.js
├── assets/
└── README.md
```

Keep the architecture modular, readable and easy to extend.

## 4. Art direction

Create an original visual identity inspired by premium swipe-based mobile interfaces, modern recruitment dashboards and competitive television game shows.

Do not copy Tinder's logo, branding or interface exactly.

The application must feel like a polished digital product rather than a student HTML assignment.

Use:

- Dark cinematic backgrounds.
- Purple, pink and electric blue accents.
- Deep navy surfaces.
- Subtle animated gradient lighting.
- Carefully controlled glassmorphism.
- Large, elegant typography.
- Rounded candidate cards.
- Layered shadows and visual depth.
- Smooth spring-like animations.
- Minimal but expressive iconography.
- Consistent spacing and design tokens.

Suggested color palette:

```text
Background:      #090B14
Surface:         #151827
Elevated:        #1E2235
Primary:         #A78BFA
Accent:          #F472B6
Shortlist:       #34D399
Pass:            #FB7185
Team A:          #60A5FA
Team B:          #FB923C
Primary text:    #F8FAFC
Secondary text:  #94A3B8
```

Use system font stacks inspired by modern geometric sans-serif typography.

Avoid excessive neon, clutter, unnecessary animations, tiny text and generic dashboard aesthetics.

### One important design decision

Don't turn this into a game about judging people from their photographs. That would undermine the educational purpose. Make it a game about discovering relevant evidence, questioning assumptions and understanding recruitment decisions.

Use the visual reference for card layout, visual hierarchy and lighting. Use initials or original abstract artwork for candidate avatars.

![Swipe to Hire visual reference](references/swipe-to-hire-visual-reference.png)


## 5. Classroom requirements

The game will be projected onto a large classroom screen.

Optimize primarily for:

- 1920 × 1080 displays.
- 1366 × 768 laptop screens.
- 16:9 fullscreen presentation.
- Readability from the back of a classroom.

The experience should fit inside the viewport without requiring scrolling during gameplay.

Use large buttons, large timers, highly readable candidate information and prominent team scores.

The presenter controls the game from a single laptop.

Audience members participate by discussing their choices, raising hands or verbally announcing decisions. The presenter records those decisions.

Do not implement networked multiplayer for this version.

## 6. Game flow

Implement the following application states:

1. Welcome screen
2. Game configuration
3. Job vacancy reveal
4. Candidate reveal
5. Decision phase
6. Team decisions locked
7. Decision reveal
8. Round analysis
9. Next candidate
10. Final results
11. Victory ceremony

Use a predictable finite state machine to control transitions.

Do not allow invalid transitions, duplicated scoring or accidental skipping of required phases.

## 7. Welcome screen

Create a cinematic fullscreen landing screen.

Display the original wordmark:

SWIPE TO HIRE

Subtitle:

"Two teams. One vacancy. Who makes the better recruitment decisions?"

Include:

- Animated floating candidate cards.
- A subtle particle background.
- Animated brand typography.
- A primary Start Game button.
- A How to Play button.
- Fullscreen toggle.
- Sound toggle.
- Continue Previous Session button when valid saved progress exists.

Opening the application should immediately create a premium first impression.

## 8. Configuration screen

Allow the presenter to configure:

- Team A name.
- Team B name.
- Number of rounds.
- Decision time: 10, 15, 20, 30 seconds or unlimited.
- Single-team or two-team mode.
- Sound enabled or disabled.
- Animation intensity.
- Interface language: French or English.

Default configuration:

- Team names: Team Alpha and Team Omega.
- Five candidate rounds.
- Fifteen seconds per round.
- Two-team mode.
- Sound disabled until user interaction.
- French interface, with English selectable.

Store configuration locally.

Keep translations separate from rendering logic.

## 9. Job vacancy screen

Before displaying any candidates, reveal a fictional job vacancy.

Display:

- Job title.
- Company name.
- Short job description.
- Essential requirements.
- Optional requirements.
- Relevant experience expectations.

Clearly differentiate essential and optional requirements.

Use an animated vacancy reveal that resembles a premium recruitment campaign.

The essential criteria must remain accessible during every candidate round.

## 10. Main gameplay screen

Create a three-column desktop layout.

Left panel:

- Team A name.
- Team A score.
- Current team decision status.
- Team A decision controls.

Center panel:

- Candidate card deck.
- Current candidate.
- Circular countdown timer.
- Round progress.
- Shortlist and Pass controls in single-team mode.

Right panel:

- Team B name.
- Team B score.
- Current team decision status.
- Team B decision controls.

At the top, display the game logo, current round and job title.

Keep the candidate card as the dominant visual element.

At the bottom, include discreet presenter controls.

## 11. Candidate cards

Each candidate card must support:

- Fictional candidate name or anonymous candidate ID.
- Avatar using initials or original abstract artwork.
- Professional headline.
- Short profile summary.
- Relevant experience.
- Demonstrated technical or professional skills.
- Projects and achievements.
- Optional evidence or additional profile details.

Use visually distinct skill chips and structured information.

Do not display:

- Race or ethnicity.
- Religion.
- Gender as a selection criterion.
- Age.
- Marital status.
- Disability information.
- Other protected or irrelevant personal characteristics.

Do not derive candidate suitability from appearance, names, personal background or demographic assumptions.

Candidate evaluations must depend only on explicit, job-relevant evidence.

## 12. Swipe interaction

Implement realistic swipe-card mechanics in single-team mode.

Requirements:

- Drag cards using a mouse or touchscreen.
- Track horizontal displacement.
- Rotate the card naturally while dragging.
- Show a green SHORTLIST overlay when dragging right.
- Show a red PASS overlay when dragging left.
- Increase overlay opacity as swipe displacement increases.
- Define a configurable swipe threshold.
- Animate the card back to its original position if the threshold is not reached.
- Animate the card offscreen when a decision is committed.
- Reveal the next stacked card at the appropriate game phase.
- Support equivalent keyboard and button interactions.

Use transform and opacity animations for performance.

In two-team mode, do not remove the shared candidate card after the first team votes. Keep it visible until both decisions are revealed.

Use a coordinated swipe animation during the reveal when appropriate.

## 13. Two-team decision system

Each team independently chooses:

- SHORTLIST
- PASS

Once submitted, the decision becomes locked.

Before the reveal, show only:

"DECISION LOCKED"

Do not visually reveal the chosen answer to the opposing team.

The presenter should also have the option to clear an accidentally recorded decision before revealing the round.

When both teams have submitted decisions, enable the Reveal button.

The presenter manually triggers the reveal.

Display a dramatic three-second countdown followed by both teams' decisions simultaneously.

If the timer expires, allow the presenter to extend the time or reveal the available decisions. Missing decisions receive no points.

Do not automatically assign a decision to any team.

## 14. Timer

Implement a large circular countdown timer using SVG.

Features:

- Smooth animated progress ring.
- Configurable duration.
- Pause and resume.
- Restart round timer.
- Optional countdown sounds.
- Visual urgency during the final five seconds.
- Clear time-expired state.

Use a monotonic time source such as performance.now() to avoid countdown drift.

Prevent multiple timers from running simultaneously.

Pause the countdown while the settings modal is open.

## 15. Scoring

Use a transparent scoring system.

Default rules:

- Correct decision: +100 points.
- Incorrect decision: 0 points.
- No decision: 0 points.
- Maximum score: number of rounds × 100.

Do not give speed bonuses by default. The audience should be rewarded for thoughtful recruitment decisions rather than rushing.

Keep scoring configurable in config.js.

A round must never award points twice, even if the presenter presses Reveal repeatedly or reloads the page.

Support manual score correction through presenter controls.

All candidate outcomes must be predefined educational scenarios, not real AI-generated judgments.

## 16. Round analysis

After revealing decisions, transition to an animated analysis screen.

Display:

- Both teams' choices.
- The expected decision for the fictional scenario.
- Essential requirements satisfied.
- Essential requirements not demonstrated.
- Relevant supporting evidence.
- Optional strengths.
- Short educational explanation.
- Points earned by each team.

Animate each requirement individually, using checkmarks and neutral warning icons.

Use clear wording such as "Not demonstrated" rather than claiming that a candidate lacks a skill when the available profile simply does not establish it.

Avoid arbitrary suitability percentages, attractiveness ratings or candidate ranking algorithms.

Include a "Discuss" button that pauses progression while the presenter talks with the audience.

Include a Next Candidate button.

## 17. Candidate data architecture

All educational content must be separated from the UI.

Create candidates.js with a configurable data structure containing:

- Job vacancy objects.
- Essential requirements.
- Optional requirements.
- Candidate profiles.
- Evidence for each requirement.
- Expected shortlisting decisions.
- Educational explanations.

Provide a small set of fictional demonstration candidates to prove functionality.

The final educational content is not yet available, so make all example content easy to replace.

Do not hardcode candidate names, skills, explanations or scoring outcomes inside HTML or rendering functions.

Validate the dataset before starting a session.

Display a helpful configuration error if required data is missing.

## 18. Sound design

Implement optional original sound effects using the Web Audio API or bundled local audio assets.

Create distinct sounds for:

- Game start.
- Candidate reveal.
- Card swipe.
- Decision locked.
- Countdown warning.
- Correct decision.
- Incorrect decision.
- Score increase.
- Victory ceremony.

Audio must never begin before a valid user gesture.

Include a global mute button and volume control.

Keep sounds short and professional. Avoid annoying or excessively loud effects.

Do not use copyrighted commercial music.

## 19. Visual effects

Implement polished visual effects:

- Floating cards on the welcome screen.
- Smooth card entrance animations.
- Card-stack depth effects.
- Animated score counters.
- Spring-like button feedback.
- Gradient lighting transitions.
- Decision stamps.
- Subtle screen shake for dramatic reveals.
- Circular countdown animations.
- Animated progress indicators.
- Victory particles and confetti.

Respect prefers-reduced-motion and provide a reduced-animation setting.

Avoid distracting continuous motion during candidate reading.

## 20. Final results screen

After the last round, display a dramatic results sequence.

First, reveal the scores through animated counters.

Then announce:

- Winning team.
- Final score.
- Number of correct decisions.
- Number of incorrect decisions.
- Accuracy.
- Round-by-round results.

Support a tie without inventing a winner.

For the winner ceremony, include:

- Animated trophy.
- Team-colored lighting.
- Confetti.
- Victory sound.
- Large winner announcement.

Include buttons for:

- Review decisions.
- Play again.
- Return to home.
- Reset session.

## 21. Presenter controls

Provide keyboard shortcuts:

```text
F          Fullscreen
M          Toggle mute
Space      Pause / resume timer
R          Reveal decisions when allowed
N          Next round when allowed
Left       Pass in single-team mode
Right      Shortlist in single-team mode
1          Team A pass
2          Team A shortlist
8          Team B pass
9          Team B shortlist
Escape     Close modal or exit fullscreen
?          Show keyboard shortcuts
```

Prevent shortcuts from firing while the presenter is typing in an input or editing settings.

Include an accessible presenter toolbar containing:

- Pause game.
- Timer controls.
- Settings.
- Manual score correction.
- Reset current round.
- Return to home.
- Restart game.

Confirm destructive operations.

## 22. Session persistence

Persist the following using LocalStorage:

- Game configuration.
- Current round.
- Team names.
- Team decisions.
- Scores.
- Round history.
- Sound preferences.
- Completed game status.

Handle unavailable or corrupted LocalStorage gracefully.

The application must remain playable without persistence.

When returning from Canva, the presenter should be able to resume exactly where the game was paused.

## 23. Accessibility and quality

Implement:

- Semantic HTML.
- Accessible button labels.
- Visible keyboard focus.
- Keyboard-only gameplay.
- Sufficient contrast.
- Responsive layouts.
- Reduced-motion support.
- Touch interaction support.

Never rely on color alone to communicate decisions or game states.

Prevent accidental double clicks and overlapping transitions.

Avoid layout shifts and horizontal overflow.

Keep the application usable even if audio or optional animations fail.

## 24. Testing requirements

Test the following scenarios:

- Complete game from start to finish.
- Single-team mode.
- Two-team mode.
- Both teams make correct decisions.
- Both teams make incorrect decisions.
- Teams make opposite decisions.
- Timer expires without decisions.
- Pause and resume.
- Reset current round.
- Repeated Reveal button clicks.
- Browser refresh during a game.
- Corrupted LocalStorage.
- Tie at final results.
- Sound disabled.
- Keyboard-only navigation.
- Reduced-motion mode.
- Touch swipe gestures.
- 1366 × 768 and 1920 × 1080 layouts.
- Offline execution through file://.
- Switching between the browser and Canva without losing progress.

Fix discovered issues before considering the project complete.

If browser automation is available in the development environment, use it to inspect and test the actual application.

## 25. Implementation instructions

First inspect the current repository and identify whether any existing files should be preserved.

Then:

1. Establish the design system.
2. Build the application architecture and state machine.
3. Implement the welcome and configuration screens.
4. Build the gameplay interface.
5. Implement the card interactions and timers.
6. Implement team decisions and scoring.
7. Build the analysis and results screens.
8. Add animation and sound systems.
9. Add persistence and presenter controls.
10. Test the complete experience.
11. Refine the visual quality.

Do not stop after producing a plan or a static mockup.

Actually implement the complete, functional application in the repository.

Make reasonable technical and visual decisions without repeatedly asking for confirmation.

Prioritize usability, reliability and visual polish over unnecessary complexity.

The final application must feel like a professionally designed interactive game that could be demonstrated at a technology conference.

## 26. Deliverables

Deliver:

- Complete working source code.
- All necessary local assets.
- Configurable fictional demonstration content.
- README with launch instructions.
- Keyboard shortcut reference.
- Instructions for replacing candidate data.
- Architecture overview.
- Summary of tests performed.
- Known limitations.

The primary acceptance criterion is that I can open index.html, enter fullscreen mode and immediately run a visually stunning classroom recruitment competition without installing anything or connecting to the internet.
