"use strict";

(() => {
  const S = SwipeToHire;
  const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[character]));
  const paths = {
    logo: '<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13a21 21 0 0 0 18 0M11 15h2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
    collapse: '<path d="M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5"/>',
    mute: '<path d="M11 5 6 9H3v6h3l5 4Zm5 5 5 5m0-5-5 5"/>',
    sound: '<path d="M11 5 6 9H3v6h3l5 4Zm4 4a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
    play: '<path d="m8 5 12 7-12 7z"/>', pause: '<path d="M9 5v14m6-14v14"/>',
    check: '<path d="m5 12 4 4L19 6"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
    lock: '<rect x="6" y="10" width="12" height="11" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3m-3 4v2"/>',
    keyboard: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M8 16h8"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5Zm9 9-9 5-9-5m18 4-9 5-9-5"/>',
    doc: '<path d="M7 3h7l4 4v14H6V3Zm7 0v5h4M9 12h6m-6 4h6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    restart: '<path d="M4 11a8 8 0 1 1 3 7M4 5v6h6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m10 3-1 3-3 1-3 3v4l3 3 3 1 1 3h4l1-3 3-1 3-3v-4l-3-3-3-1-1-3z"/>',
    home: '<path d="m3 10 9-7 9 7M5 9v11h14V9m-9 11v-6h4v6"/>',
    trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0Zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 3v6m-4 1h8"/>',
    minus: '<path d="M6 12h12"/>', plus: '<path d="M12 6v12M6 12h12"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>', chat: '<path d="M20 11a8 8 0 0 1-8 8H5l2-3a8 8 0 1 1 13-5Z"/>',
    monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4m-4 0h8"/>',
    sparkle: '<path d="M12 2c0 5 5 10 10 10-5 0-10 5-10 10 0-5-5-10-10-10 5 0 10-5 10-10Z"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name] ?? ""}</svg>`;

  S.createViews = (prefs, session) => {
    const game = session;
    const config = game?.config ?? prefs;
    const vacancy = S.vacancies[game?.vacancyId ?? S.vacancyId];
    const translate = (key, values) => S.translate(prefs.language, key, values);
    const t = (key, values) => escape(translate(key, values));
    const local = (value) => escape(S.localize(value, prefs.language));
    const button = (action, label, options = {}) => {
      const { style = "secondary", glyph, compact, disabled, extra = "" } = options;
      const name = t(label);
      return `<button type="button" class="btn btn-${style}${compact ? " icon-btn" : ""}" data-action="${action}" ${disabled ? "disabled" : ""} ${extra}${compact ? ` aria-label="${name}" title="${name}"` : ""}>${glyph ? icon(glyph) : ""}${compact ? "" : `<span>${name}</span>`}</button>`;
    };
    const phaseHeading = (title, label, subtitle = "") => `
      <div class="phase-heading">
        ${label ? `<p class="eyebrow">${label}</p>` : ""}
        <h1 id="screen-title" tabindex="-1">${title}</h1>
        ${subtitle ? `<p>${subtitle}</p>` : ""}
      </div>`;
    const brand = `<div class="wordmark"><span>${icon("logo")}</span><b>Swipe<span> to </span>Hire</b></div>`;
    const choiceLabel = (choice) => ({ pass: "Pass", shortlist: "Shortlist" }[choice] || "No decision");
    const stamp = (choice, className = "") => `
      <span class="stamp ${choice || "none"} ${className}" data-side="${choice || "none"}">
        ${icon(choice === "shortlist" ? "check" : choice === "pass" ? "x" : "minus")}${t(choiceLabel(choice))}
      </span>`;
    const rules = (docket) => `
      <ul class="criteria">${Object.values(docket.essentials).map((requirement) =>
        `<li>${icon("target")}<span>${local(requirement)}</span></li>`).join("")}</ul>`;
    const jobContent = () => `
      <div class="vacancy-meta">
        <span class="section-icon">${icon("logo")}</span>
        <div><p class="eyebrow">${escape(vacancy.company)}</p><p>${local(vacancy.description)}</p></div>
      </div>
      <div class="vacancy-details">
        <section><h2>${t("Essential requirements")}</h2>${rules(vacancy)}</section>
        <section><h2>${t("Optional strengths")}</h2><ul class="plain-list">${vacancy.optional.map((item) => `<li>${local(item)}</li>`).join("")}</ul>
          <h2>${t("Experience expectations")}</h2><p>${local(vacancy.experience)}</p></section>
      </div>`;

    function header(screen) {
      const controls = `
        ${button("language", prefs.language === "fr" ? "EN" : "FR", { style: "ghost", extra: `aria-label="${prefs.language === "fr" ? "English" : "Français"}"` })}
        ${button("sound", prefs.sound ? "Sound on" : "Sound off", { compact: true, glyph: prefs.sound ? "sound" : "mute", extra: `aria-pressed="${prefs.sound}"` })}
        ${button("fullscreen", document.fullscreenElement ? "Exit fullscreen" : "Fullscreen", { compact: true, glyph: document.fullscreenElement ? "collapse" : "expand" })}`;
      return `
        <header class="site-header">
          ${brand}
          ${screen === "welcome" ? `<span class="header-middle">${t("Classroom recruitment game")}</span>` : ""}
          <nav class="header-actions" aria-label="${t("Presenter controls")}">
            ${screen === "welcome" ? button("help", "How to play", { glyph: "info", style: "ghost" }) : ""}
            ${controls}
          </nav>
        </header>`;
    }

    function welcome() {
      const hosted = ["https:", "http:"].includes(location.protocol);
      return `
        <main class="welcome scene">
          <div class="hero-content">
            <p class="eyebrow hero-edition"><span></span>${t("Classroom edition")}</p>
            <h1 id="screen-title" tabindex="-1">Swipe <span class="headline-to">to</span><br><em>Hire<span>.</span></em></h1>
            <div class="hero-copy">
              <p>${t(hosted ? "Play from your phone." : prefs.mode === 1 ? "One team. One vacancy." : "Two teams. One vacancy.")}</p>
              <p>${t(hosted ? "Make your own recruitment decisions and discover their consequences." : "Who makes the better recruitment decisions?")}</p>
            </div>
            <div class="hero-actions">
              ${hosted ? `<a class="btn btn-primary" href="live-host.html">${icon("monitor")}${t("Host a session")}</a>
                <a class="btn btn-secondary" href="live-join.html">${icon("play")}${t("Join a session")}</a>
                ${button("configure", "Shared-screen game", { style: "ghost" })}`
                : button("configure", "Start game", { style: "primary", glyph: "play" })}
              ${game ? button("continue", "Continue session", { glyph: "restart" }) : ""}
            </div>
          </div>
          <div class="hero-art" aria-hidden="true">
            <img src="assets/dossier-art.png" width="1448" height="1086" alt="">
            <span class="art-stamp art-pass">${icon("x")}${t("Pass")}</span>
            <span class="art-stamp art-shortlist">${icon("check")}${t("Shortlist")}</span>
          </div>
        </main>
        <footer class="welcome-footer">
          <div>${icon("layers")}<span>${t("Fictional profiles")}</span><span class="footer-dot"></span>${icon("target")}<span>${t("Decisions based on evidence")}</span></div>
          ${button("shortcuts", "Presenter shortcuts", { glyph: "keyboard", style: "ghost" })}
        </footer>`;
    }

    const option = (value, label, current) => `<option value="${escape(value)}" ${String(value) === String(current) ? "selected" : ""}>${escape(label)}</option>`;
    const select = (name, label, options) => `<label class="field"><span>${t(label)}</span><select name="${name}">${options}</select></label>`;
    function settingsForm(values, full) {
      const language = option("fr", "Français", values.language) + option("en", "English", values.language);
      const animation = option("full", translate("Full"), values.motion) + option("reduced", translate("Reduced"), values.motion);
      const roundLimit = vacancy?.candidates?.length || S.defaults.rounds;
      return `
        ${full ? `
        <div class="form-grid">
          ${select("mode", "Teams", option(1, translate("One team"), values.mode) + option(2, translate("Two teams"), values.mode))}
          ${select("rounds", "Rounds", Array.from({ length: roundLimit }, (_, index) => option(index + 1, index + 1, values.rounds)).join(""))}
          <label class="field"><span>${t("Team A name")}</span><input name="teamA" maxlength="28" value="${escape(values.teams[0])}"></label>
          <label class="field team-b-name" ${values.mode === 1 ? "hidden" : ""}><span>${t("Team B name")}</span><input name="teamB" maxlength="28" value="${escape(values.teams[1])}"></label>
          ${select("seconds", "Decision time", S.durations.map((seconds) => option(seconds, seconds ? seconds + " s" : translate("Unlimited"), values.seconds)).join(""))}
          ${select("language", "Language", language)}
        </div>` : select("language", "Language", language)}
        <div class="form-grid preferences">
          ${select("motion", "Animation", animation)}
          <label class="field"><span>${t("Volume")}</span><input name="volume" type="range" min="0" max="1" step=".05" value="${values.volume}"></label>
          <label class="toggle"><input name="sound" type="checkbox" ${values.sound ? "checked" : ""}><span>${t("Sound effects")}</span></label>
        </div>`;
    }

    function setup() {
      const invalid = !S.validateVacancy(vacancy);
      return `
        <main class="scene phase setup-screen">
          ${phaseHeading(t("Set up the game"), t("Quick setup"), t("Adjust the session for your classroom."))}
          <form class="surface setup-form" data-form="setup">
            ${invalid ? `<p class="error" role="alert">${t("The candidate dataset needs attention.")}</p>` : ""}
            ${settingsForm(prefs, true)}
            <div class="form-actions">${button("home", "Back")}<button class="btn btn-primary" ${invalid ? "disabled" : ""}>${icon("logo")}${t("See the vacancy")}</button></div>
          </form>
        </main>`;
    }

    function job() {
      return `
        <main class="scene phase job-screen">
          ${phaseHeading(local(vacancy.title), t("Hiring brief"))}
          <div class="surface vacancy">${jobContent()}</div>
          <div class="phase-actions">${button("home", "Home", { glyph: "home" })}${button("begin", "Start round 1", { style: "primary", glyph: "play" })}</div>
        </main>`;
    }

    function teamPanel(team) {
      const locked = Boolean(game.choices[team]);
      return `
        <section class="team-panel team-${team} surface">
          <p class="eyebrow">${t(team === 0 ? "Team A" : "Team B")}</p>
          <h2>${escape(config.teams[team])}</h2>
          <p class="team-score" data-count="${Math.max(0, S.scoring.stats(game, team).score)}">${S.scoring.stats(game, team).score}</p>
          <span class="score-label">${t("Points")}</span>
          <div class="team-controls">
            ${locked ? `
              <div class="lock-status">${icon("lock")}${t("Decision locked")}</div>
              ${button("clear", "Clear vote", { style: "ghost", extra: `data-team="${team}"` })}`
            : `
              <p class="waiting">${t("Awaiting decision")}</p>
              ${voteButtons(team)}`}
          </div>
        </section>`;
    }

    function voteButtons(team) {
      const disabled = !S.game.canVote(game, team);
      return `<div class="vote-btns">${["pass", "shortlist"].map((choice) => button("vote", choiceLabel(choice), {
        style: choice, glyph: choice === "pass" ? "x" : "check", disabled,
        extra: `data-team="${team}" data-choice="${choice}"`,
      })).join("")}</div>`;
    }

    const roundLabel = () => t("Round {round} of {total}", { round: game.round + 1, total: config.rounds });
    const progress = () => `<ol class="progress" aria-label="${roundLabel()}">${Array.from({ length: config.rounds }, (_, index) =>
      `<li class="${index < game.round ? "done" : index === game.round ? "current" : ""}" ${index === game.round ? 'aria-current="step"' : ""}><span class="sr-only">${t("Round {round}", { round: index + 1 })}</span></li>`
    ).join("")}</ol>`;
    function candidateCard(person) {
      return `
        <div class="card-stack">
          <article class="dossier surface tone-${["violet", "rose", "mint", "blue", "amber"].includes(person.color) ? person.color : "violet"}" id="dossier">
            <header class="dossier-top">
              <div class="candidate-icon" aria-hidden="true">${icon("doc")}</div>
              <div><p class="eyebrow">${t("Candidate")} ${escape(person.id)}</p><h2 id="candidate-heading">${local(person.headline)}</h2></div>
            </header>
            <p class="dossier-summary">${local(person.summary)}</p>
            <p class="experience">${icon("logo")}<span>${local(person.experience)}</span></p>
            <div class="chips" aria-label="${t("Skills")}">${person.skills.map((skill) => `<span>${local(skill)}</span>`).join("")}</div>
            <div class="dossier-footer">${button("evidence", "See supporting evidence", { glyph: "doc", style: "ghost" })}</div>
            ${config.mode === 1 ? stamp("pass", "swipe-stamp") + stamp("shortlist", "swipe-stamp") : ""}
          </article>
        </div>`;
    }

    function gameplay() {
      const timerDisplay = game.timeTotal ? Math.ceil(game.time / 1000) : "∞";
      const timerText = game.phase === "locked" ? t("Decision locked")
        : S.game.isExpired(game) ? t("Time expired") : game.paused ? t("Paused")
          : t(game.timeTotal ? "Time left" : "Unlimited");
      const solo = config.mode === 1;
      const expired = S.game.isExpired(game);
      const reveal = S.game.canReveal(game);
      const person = S.game.candidateFor(game);
      return `
        <main class="scene gameplay ${solo ? "solo" : ""} ${game.phase === "candidate" ? "entering" : ""}">
          <div class="game-heading">
            <div><p class="eyebrow">${roundLabel()}</p><h1 id="screen-title" tabindex="-1">${local(vacancy.title)}</h1></div>
            ${progress()}${button("criteria", "View criteria", { glyph: "target" })}
          </div>
          <div class="game-grid">
            ${!solo ? teamPanel(0) : ""}
            <section class="game-center" aria-labelledby="candidate-heading">
              <div class="timer ${expired ? "urgent" : ""}" role="timer" aria-labelledby="timer-text timer-value">
                <div class="timer-dial"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24" /><circle class="timer-progress" cx="28" cy="28" r="24" pathLength="100" /></svg>
                  <span id="timer-value">${timerDisplay}</span></div>
                <p id="timer-text">${timerText}</p>
              </div>
              ${candidateCard(person)}
              ${solo ? (game.choices[0] ? `<div class="solo-choice">${icon("lock")}${t("Decision locked")}${button("clear", "Clear vote", { style: "ghost", extra: 'data-team="0"' })}</div>` : voteButtons(0)) : ""}
            </section>
            ${!solo ? teamPanel(1) : ""}
          </div>
          <div class="game-action">
            <p>${t(expired ? "Decision time is up." : reveal ? "Decisions are ready to reveal." : solo ? "Use the criteria to make your decision." : "Choose for each team.")}</p>
            ${expired ? button("extend", "Extend 10 seconds", { glyph: "plus" }) : ""}
            ${button("reveal", "Reveal decisions", { style: "primary", glyph: "play", disabled: !reveal })}
          </div>
        </main>`;
    }

    function toolbar() {
      const live = ["decision", "locked"].includes(game.phase);
      const timer = live && game.timeTotal > 0;
      return `<footer class="presenter-toolbar" aria-label="${t("Presenter controls")}">
        <span class="presenter-label">${icon("monitor")}${t("Presenter")}</span>
        <div>
          ${timer ? button("pause", game.paused ? "Resume timer" : "Pause timer", { glyph: game.paused ? "play" : "pause", disabled: game.phase !== "decision" || S.game.isExpired(game) }) : ""}
          ${timer ? button("restart-timer", "Restart timer", { compact: true, glyph: "restart" }) : ""}
          ${button("settings", "Settings", { compact: true, glyph: "settings" })}
          ${button("correction", "Score correction", { compact: true, glyph: "plus" })}
          ${live ? button("reset-round", "Reset round", { compact: true, glyph: "layers" }) : ""}
          ${button("restart-game", "Restart game", { compact: true, glyph: "play" })}
          ${button("shortcuts", "Presenter shortcuts", { compact: true, glyph: "keyboard" })}
          ${button("home", "Home", { compact: true, glyph: "home" })}
        </div>
      </footer>`;
    }

    function revealing() {
      return `<main class="scene phase reveal-screen">
        ${phaseHeading(t("Decision reveal"), roundLabel())}
        <p>${t("Showing decisions in")}</p><strong id="reveal-count" aria-hidden="true">${Math.max(1, Math.ceil(game.revealTime / 1000))}</strong>
        <div class="reveal-locked">${game.choices.map((choice, index) => `
          <div class="surface"><b>${escape(config.teams[index])}</b><span>${icon(choice ? "lock" : "minus")}${t(choice ? "Decision locked" : "No decision")}</span></div>`).join("")}</div>
      </main>`;
    }

    function analysis() {
      const person = S.game.candidateFor(game);
      const result = game.history[game.round];
      const decisions = [...new Set(result.choices.filter(Boolean))];
      if (decisions.length === 0) decisions.push(result.expected);
      return `
        <main class="scene phase analysis-screen">
          ${phaseHeading(t("Round analysis"), roundLabel())}
          <div class="round-votes">
            ${result.choices.map((choice, index) => `<div class="surface team-${index}"><b>${escape(config.teams[index])}</b>${stamp(choice)}<strong>${t("{earned} pts", { earned: "+" + S.scoring.earned(result, index) })}</strong></div>`).join("")}
          </div>
          <div class="analysis-grid">
            <section class="surface analysis-evidence">
              <div class="analysis-subhead"><h2>${t("Essential requirements")}</h2><span>${t("Expected decision")} ${stamp(result.expected)}</span></div>
              <ul class="evidence-checklist">
                ${Object.entries(vacancy.essentials).map(([key, requirement]) => {
                  const evidence = person.evidence[key];
                  return `<li><span class="requirement-icon ${evidence.shown ? "yes" : "unknown"}">${icon(evidence.shown ? "check" : "minus")}</span>
                    <div><strong>${local(requirement)}</strong><p>${local(evidence.text)}</p></div>
                    <span class="evidence-state">${t(evidence.shown ? "Demonstrated" : "Not demonstrated")}</span></li>`;
                }).join("")}
              </ul>
            </section>
            <section class="surface analysis-consequence">
              <p class="eyebrow">${t("Consequence")}</p><h2>${local(person.headline)}</h2>
              <p>${local(person.explanation)}</p>
              <ul class="choice-consequences">${decisions.map((choice) =>
                `<li><strong class="${choice}">${t(choiceLabel(choice))}</strong><span>${local(person.consequences[choice])}</span></li>`
              ).join("")}</ul>
              ${person.optional ? `<h3>${t("Optional strengths")}</h3><p>${local(person.optional)}</p>` : ""}
            </section>
          </div>
          <div class="phase-actions">${button("discuss", "Discuss", { glyph: "chat" })}
            ${button("next", game.round + 1 < config.rounds ? "Next candidate" : "Final results", { glyph: "play", style: "primary" })}
          </div>
        </main>`;
    }

    function history() {
      return `<div class="history"><table><caption class="sr-only">${t("Round history")}</caption>
        <thead><tr><th scope="col">${t("Candidate")}</th><th scope="col">${t("Expected decision")}</th>
          ${config.teams.slice(0, config.mode).map((team) => `<th scope="col">${escape(team)}</th>`).join("")}</tr></thead>
        <tbody>${game.history.map((result) => `<tr><th scope="row">${escape(result.id)}</th><td>${stamp(result.expected)}</td>
          ${result.choices.map((choice) => `<td>${stamp(choice)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    }

    function results(ceremony) {
      const outcome = S.scoring.outcome(game);
      const title = outcome.kind === "win" ? t("{team} wins", { team: config.teams[outcome.team] })
        : t(outcome.kind === "tie" ? "Tie" : "Game complete");
      return `<main class="scene phase results-screen ${ceremony ? "ceremony team-" + (outcome.kind === "win" ? outcome.team : "neutral") : ""}">
        ${ceremony ? `<div class="trophy">${icon("trophy")}</div>` : ""}
        ${phaseHeading(ceremony ? title : t("Final results"), t("Game complete"))}
        <div class="results-grid">
          ${config.teams.slice(0, config.mode).map((team, index) => {
            const stats = S.scoring.stats(game, index);
            return `<section class="surface result-card team-${index}">
              <h2>${escape(team)}</h2><strong class="result-total" data-count="${stats.score}">${stats.score}</strong><span>${t("Points")}</span>
              <dl><div><dt>${t("Correct")}</dt><dd>${stats.correct}</dd></div><div><dt>${t("Incorrect")}</dt><dd>${stats.incorrect}</dd></div>
              <div><dt>${t("No decision")}</dt><dd>${stats.noDecision}</dd></div><div><dt>${t("Accuracy")}</dt><dd>${stats.accuracy}%</dd></div></dl>
            </section>`;
          }).join("")}
        </div>
        ${ceremony ? "" : history()}
        <div class="phase-actions">
          ${button("review", "Review decisions", { glyph: "doc" })}
          ${ceremony ? button("restart-game", "Play again", { glyph: "restart", style: "primary" }) : button("ceremony", "Show the winner", { glyph: "trophy", style: "primary" })}
          ${button("home", "Return to home", { glyph: "home" })}
          ${button("reset-session", "Reset session", { style: "ghost" })}
        </div>
      </main>`;
    }

    function shell(screen, storageError) {
      const bodies = {
        welcome, setup, vacancy: job, candidate: gameplay, decision: gameplay, locked: gameplay,
        reveal: revealing, analysis, results: () => results(false), ceremony: () => results(true),
      };
      const showToolbar = ["vacancy", "candidate", "decision", "locked", "analysis"].includes(screen);
      return `${header(screen)}${bodies[screen]()}${showToolbar ? toolbar() : ""}
        ${storageError ? `<p class="save-error" role="status">${t("Progress can’t be saved in this browser.")}</p>` : ""}`;
    }

    function dialog(type, details) {
      const rulesText = [
        "Read the job requirements.",
        "Compare each candidate’s evidence with those requirements.",
        "Lock a choice for each team, then reveal the decisions together.",
      ];
      const shortcuts = [
        ["F", "Fullscreen"], ["M", "Mute or unmute"], ["Space", "Pause or resume timer"],
        ["R", "Reveal when available"], ["N", "Advance after analysis"], ["← / →", "Pass / shortlist in one-team mode"],
        ["1 / 2", "Pass / shortlist for Team A"], ["8 / 9", "Pass / shortlist for Team B"],
        ["Esc", "Close dialog or exit fullscreen"], ["?", "Show keyboard shortcuts"],
      ];
      const titles = {
        help: "How to play", shortcuts: "Presenter shortcuts", criteria: "Essential requirements",
        evidence: "Evidence", settings: "Settings", correction: "Score correction", discuss: "Discuss this round",
        review: "Round history", confirm: details?.title,
      };
      let content;
      const person = type === "evidence" ? S.game.candidateFor(game) : null;
      switch (type) {
        case "help":
          content = `<ol class="help-list">${rulesText.map((rule) => `<li>${t(rule)}</li>`).join("")}</ol><p>${t("A correct decision earns {points} points.", { points: S.pointsPerCorrect })}</p>`;
          break;
        case "shortcuts":
          content = `<dl class="shortcut-list">${shortcuts.map(([key, desc]) => `<div><dt><kbd>${key}</kbd></dt><dd>${t(desc)}</dd></div>`).join("")}</dl>`;
          break;
        case "criteria":
          content = rules(vacancy);
          break;
        case "evidence":
          content = `<ul class="plain-list evidence-detail">${Object.values(person.evidence).map(({ text }) => `<li>${local(text)}</li>`).join("")}</ul><h3>${t("More evidence")}</h3><p>${local(person.extra)}</p>`;
          break;
        case "settings":
          content = `<form data-form="settings">${settingsForm(prefs, false)}<div class="form-actions"><button class="btn btn-primary">${t("Save settings")}</button></div></form>`;
          break;
        case "correction":
          content = `<p>${t("Set scores for the active session.")}</p><form class="correction-form" data-form="correction">
            ${config.teams.slice(0, config.mode).map((team, index) => `<label class="field"><span>${escape(team)}</span>
              <input name="score${index}" type="number" min="0" max="99999" value="${Math.max(0, S.scoring.stats(game, index).score)}" required></label>`).join("")}
            <div class="form-actions"><button class="btn btn-primary">${t("Save scores")}</button></div></form>`;
          break;
        case "discuss":
          content = `<p>${t("Which evidence mattered most? What would you ask next?")}</p><div class="form-actions">${button("close-modal", "Resume analysis", { style: "primary" })}</div>`;
          break;
        case "review":
          content = history();
          break;
        case "confirm":
          content = `<p>${t(details.message)}</p><div class="form-actions">${button("close-modal", "Cancel")}
            ${button("confirm", "Confirm", { style: "primary" })}</div>`;
          break;
      }
      return `<dialog class="dialog ${type === "review" ? "wide-dialog" : ""}" aria-labelledby="modal-title">
        <header><h2 id="modal-title">${t(titles[type])}</h2>${button("close-modal", "Close", { compact: true, glyph: "x" })}</header>
        <div class="dialog-content">${content}</div>
      </dialog>`;
    }

    return { shell, dialog, translate };
  };
})();
