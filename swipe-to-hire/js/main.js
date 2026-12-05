"use strict";

(() => {
  const S = SwipeToHire;
  const root = document.querySelector("#app");
  const modalRoot = document.querySelector("#modal-root");
  const announcer = document.querySelector("#announcer");
  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const clock = new S.Clock();
  const loaded = S.load();

  let preferences = loaded.settings;
  let game = loaded.session;
  let screen = "welcome";
  let modal = null;
  let setupDraft = null;
  let storageError = false;
  let transition = 0;
  let flight = 0;
  let lastSecond = null;
  let scoreFrom = null;

  const reduced = () => preferences.motion === "reduced" || motionQuery.matches;
  const views = () => S.createViews(preferences, game);
  const t = (key, values) => S.translate(preferences.language, key, values);
  const play = (key) => S.audio.play(key, preferences);
  const say = (key) => { announcer.textContent = t(key); };
  const save = () => { storageError = !S.save(preferences, game); };
  const currentPhase = () => game && screen === game.phase;
  const timedVote = () => currentPhase() && game.phase === "decision" && game.timeTotal > 0;
  const byAction = (action) => root.querySelector('[data-action="' + action + '"]');
  const show = (stage) => { screen = stage; render(true); };
  const showGame = () => show(game.phase);

  function focusReplacement(element) {
    if (!element?.dataset.action) return false;
    const { action, team, choice } = element.dataset;
    const replacement = [...root.querySelectorAll("[data-action]")].find((candidate) => (
      candidate.dataset.action === action && candidate.dataset.team === team && candidate.dataset.choice === choice
      && !candidate.disabled
    ));
    replacement?.focus({ preventScroll: true });
    return Boolean(replacement);
  }

  function render(moveFocus = false) {
    const focused = root.contains(document.activeElement) ? document.activeElement : null;
    document.documentElement.lang = preferences.language;
    document.documentElement.dataset.motion = reduced() ? "reduced" : "full";
    root.innerHTML = (screen === "setup" && setupDraft ? S.createViews(setupDraft, game) : views()).shell(screen, storageError);
    if (currentPhase() && game.timeTotal > 0) updateTimer();
    if (screen === "decision" && game.config.mode === 1 && S.game.canVote(game, 0)) {
      const card = root.querySelector("#dossier");
      S.attachSwipe(card, (choice, duration) => vote(0, choice, duration), reduced());
      card.classList.add("swipeable");
    }
    if (moveFocus || (focused && !focusReplacement(focused))) root.querySelector("#screen-title")?.focus({ preventScroll: true });
    animateScores();
  }

  function animateScores() {
    const startScores = scoreFrom;
    scoreFrom = null;
    if (reduced() || !startScores) return;
    root.querySelectorAll("[data-count]").forEach((field, index) => {
      const end = Number(field.dataset.count);
      const start = startScores[index] ?? 0;
      const startTime = performance.now();
      const update = (time) => {
        if (!field.isConnected) return;
        const ratio = Math.min(1, (time - startTime) / 650);
        field.textContent = Math.round(start + (end - start) * (1 - (1 - ratio) ** 3));
        if (ratio < 1) requestAnimationFrame(update);
      };
      field.textContent = start;
      requestAnimationFrame(update);
    });
  }

  function updateTimer() {
    const timer = root.querySelector(".timer");
    if (!timer) return;
    const seconds = Math.ceil(game.time / 1000);
    const value = timer.querySelector("#timer-value");
    if (value.textContent !== String(seconds)) value.textContent = seconds;
    timer.querySelector(".timer-progress").style.strokeDashoffset = 100 * (1 - game.time / game.timeTotal);
    timer.classList.toggle("urgent", game.phase === "decision" && seconds <= 5 && !game.paused);
  }

  function stopClock() {
    if (!clock.running || !game) return;
    if (screen === "decision") game.time = clock.stop();
    else if (screen === "reveal") game.revealTime = clock.stop();
    else clock.stop();
  }

  function startDecisionClock() {
    if (!timedVote() || game.paused || game.time === 0 || document.hidden) return;
    lastSecond = Math.ceil(game.time / 1000);
    clock.start(game.time, (remaining) => {
      game.time = remaining;
      const seconds = Math.ceil(remaining / 1000);
      if (seconds !== lastSecond) {
        lastSecond = seconds;
        if (seconds >= 1 && seconds <= 5) play("warning");
        if (!remaining) say("Decision time is up.");
        save();
      }
      updateTimer();
      if (!remaining) render();
    });
  }

  function pauseTimer() {
    if (!timedVote() || S.game.isExpired(game)) return;
    if (game.paused) {
      game.paused = false;
      startDecisionClock();
    } else {
      stopClock();
      game.paused = game.time > 0;
    }
    save();
    render();
  }

  function restartTimer(extend = false) {
    if (!currentPhase() || !["decision", "locked"].includes(game.phase) || !game.timeTotal) return;
    stopClock();
    game.time = extend ? 10000 : (game.config.seconds * 1000 || game.timeTotal);
    game.timeTotal = game.time;
    game.paused = false;
    startDecisionClock();
    save();
    render();
  }

  function candidateEntrance() {
    const session = game;
    clearTimeout(transition);
    if (session.phase !== "candidate") return;
    play("candidate");
    transition = setTimeout(() => {
      if (session !== game || screen !== "candidate" || !S.game.change(game, "decision")) return;
      game.paused = document.hidden && game.time > 0;
      screen = game.phase;
      save();
      render();
      startDecisionClock();
    }, reduced() ? 0 : S.candidateDuration);
  }

  function vote(team, choice, duration = 0) {
    if (flight || modal || !currentPhase()) return false;
    if (clock.running && screen === "decision") game.time = clock.remaining();
    if (!S.game.vote(game, team, choice)) return false;
    if (game.phase === "locked") stopClock();
    save();
    play(game.config.mode === 1 ? "swipe" : "lock");
    say("Decision locked");
    if (duration && game.config.mode === 1) {
      S.flyCard(root.querySelector("#dossier"), choice, duration);
      flight = setTimeout(() => { flight = 0; showGame(); byAction("reveal")?.focus(); }, duration);
    } else {
      screen = game.phase;
      render();
      const next = game.phase === "locked" ? byAction("reveal")
        : root.querySelector('[data-action="vote"][data-team="' + (team === 0 ? 1 : 0) + '"]:not(:disabled)');
      next?.focus({ preventScroll: true });
    }
    return true;
  }

  function clearVote(team) {
    if (!S.game.clearVote(game, team)) return;
    screen = game.phase;
    if (!clock.running) startDecisionClock();
    save();
    render();
  }

  function reveal() {
    if (!currentPhase() || !S.game.reveal(game)) return;
    stopClock();
    save();
    showGame();
    startRevealClock();
  }

  function startRevealClock() {
    if (!currentPhase() || screen !== "reveal" || document.hidden) return;
    clock.start(game.revealTime, (remaining) => {
      game.revealTime = remaining;
      const counter = root.querySelector("#reveal-count");
      if (counter) {
        const value = String(Math.max(1, Math.ceil(remaining / 1000)));
        if (counter.textContent !== value) counter.textContent = value;
      }
      if (remaining) return;
      if (!S.game.scoreRound(game)) return;
      const round = game.history[game.round];
      const earned = round.choices.some((_, team) => S.scoring.earned(round, team) > 0);
      play(earned ? "correct" : "incorrect");
      if (earned) {
        const scoredRound = round;
        setTimeout(() => {
          if (screen === "analysis" && game?.history[game.round] === scoredRound) play("score");
        }, 310);
      }
      save();
      showGame();
    });
  }

  function next() {
    if (!currentPhase() || !S.game.advance(game)) return;
    if (game.phase === "results") scoreFrom = game.history[game.round].choices.map((_, team) => (
      S.scoring.stats(game, team).score - S.scoring.earned(game.history[game.round], team)
    ));
    save();
    showGame();
    candidateEntrance();
  }

  function start(config) {
    const vacancy = S.vacancies[S.vacancyId];
    if (!S.validateVacancy(vacancy)) return;
    clearTimeout(transition);
    stopClock();
    setupDraft = null;
    preferences = config;
    game = S.newSession(config, S.vacancyId);
    S.audio.unlock(preferences);
    play("start");
    S.effects.paint(null);
    save();
    showGame();
  }

  function configure() {
    setupDraft = null;
    S.effects.paint(null);
    show("setup");
  }

  function home() {
    if (screen === "welcome") return;
    stopClock();
    if (game?.phase === "decision" && game.time > 0) game.paused = true;
    clearTimeout(transition);
    setupDraft = null;
    save();
    show("welcome");
    S.effects.paint(reduced() ? null : "ambient");
  }

  function resume() {
    if (!game) return;
    S.effects.paint(null);
    showGame();
    candidateEntrance();
    startRevealClock();
    if (game.phase === "ceremony") celebrate(false);
  }

  function celebrate(sound) {
    const outcome = S.scoring.outcome(game);
    S.effects.paint(reduced() ? null : "confetti", outcome.kind === "win" ? outcome.team : null);
    if (sound) play("victory");
  }

  function pauseForModal() {
    if (!timedVote() || !clock.running) return false;
    stopClock();
    game.paused = game.time > 0;
    save();
    render();
    return game.paused;
  }

  function openModal(type, details) {
    if (modal) return;
    const focused = document.activeElement;
    const resume = pauseForModal();
    modal = { type, details, resume, focused };
    modalRoot.innerHTML = views().dialog(type, details);
    const dialog = modalRoot.querySelector("dialog");
    dialog.addEventListener("cancel", (event) => { event.preventDefault(); closeModal(); });
    dialog.showModal();
  }

  function closeModal(resume = true) {
    if (!modal) return;
    const previous = modal;
    modal = null;
    modalRoot.querySelector("dialog").close();
    modalRoot.replaceChildren();
    if (resume && previous.resume && timedVote() && !document.hidden) {
      game.paused = false;
      startDecisionClock();
      save();
      render();
    }
    if (previous.focused?.isConnected) previous.focused.focus({ preventScroll: true });
    else focusReplacement(previous.focused);
  }

  const confirm = (title, message, run) => openModal("confirm", { title, message, run });

  function getSettings(form, full, fallback = preferences) {
    const values = new FormData(form);
    const shared = {
      language: values.get("language"), sound: values.has("sound"),
      motion: values.get("motion"), volume: values.get("volume"),
    };
    if (full) {
      Object.assign(shared, {
        mode: values.get("mode"), rounds: values.get("rounds"), seconds: values.get("seconds"),
        teams: [values.get("teamA"), values.get("teamB")],
      });
    }
    return S.settings({ ...fallback, ...shared }, S.vacancies[S.vacancyId]?.candidates?.length);
  }

  function updatePreferences(next) {
    preferences = next;
    if (game) {
      const { language, sound, volume, motion } = preferences;
      Object.assign(game.config, { language, sound, volume, motion });
    }
    S.audio.unlock(preferences);
    save();
    render();
    if (screen === "welcome") S.effects.paint(reduced() ? null : "ambient");
  }

  function togglePreference(key, value) {
    const setup = root.querySelector('[data-form="setup"]');
    if (setup) setupDraft = { ...getSettings(setup, true, setupDraft ?? preferences), [key]: value };
    updatePreferences({ ...preferences, [key]: value });
  }

  function toggleFullscreen() {
    const setup = root.querySelector('[data-form="setup"]');
    if (setup) setupDraft = getSettings(setup, true, setupDraft ?? preferences);
    const action = document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.();
    if (!action) say("Fullscreen is unavailable in this browser.");
    action?.catch(() => say("Fullscreen is unavailable in this browser."));
  }

  const actions = {
    configure, continue: resume, home, next, reveal, fullscreen: toggleFullscreen,
    language: () => togglePreference("language", preferences.language === "fr" ? "en" : "fr"),
    sound: () => togglePreference("sound", !preferences.sound),
    begin: () => {
      if (S.game.startRound(game)) {
        save();
        showGame();
        candidateEntrance();
      }
    },
    vote: (target) => vote(Number(target.dataset.team), target.dataset.choice,
      game.config.mode === 1 && !reduced() ? 210 : 0),
    clear: (target) => clearVote(Number(target.dataset.team)),
    pause: pauseTimer, extend: () => restartTimer(true), "restart-timer": () => restartTimer(),
    ceremony: () => {
      if (!S.game.change(game, "ceremony")) return;
      save();
      showGame();
      celebrate(true);
    },
    "close-modal": () => closeModal(),
    confirm: () => {
      const run = modal?.details?.run;
      closeModal(false);
      run?.();
    },
    "reset-round": () => confirm("Reset round", "This clears the current votes and restarts the timer.", () => {
      if (!S.game.startRound(game)) return;
      save();
      showGame();
      candidateEntrance();
      say("Round reset");
    }),
    "restart-game": () => confirm("Restart game", "This starts again from the first round with zero points.", () => start(game.config)),
    "reset-session": () => confirm("Reset session", "This erases the saved game and its scores.", () => {
      game = null;
      home();
    }),
  };

  document.addEventListener("click", (event) => {
    if (flight) return;
    const button = event.target.closest("button[data-action]");
    if (!button || button.disabled || (modal && !modalRoot.contains(button))) return;
    S.audio.unlock(preferences);
    const name = button.dataset.action;
    if (actions[name]) actions[name](button);
    else openModal(name);
  });

  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!form.dataset.form) return;
    event.preventDefault();
    S.audio.unlock(preferences);
    if (form.dataset.form === "setup") {
      const config = getSettings(form, true);
      if (game) confirm("Start game", "This replaces the saved session.", () => start(config));
      else start(config);
    } else if (form.dataset.form === "settings") {
      const config = getSettings(form, false);
      closeModal();
      updatePreferences(config);
      say("Settings updated");
    } else if (form.dataset.form === "correction") {
      const data = new FormData(form);
      game.corrections = game.corrections.map((correction, team) => (
        Number(data.get("score" + team)) - S.scoring.stats(game, team).score + correction
      ));
      closeModal();
      save();
      render();
      say("Scores updated");
    }
  });

  document.addEventListener("change", (event) => {
    const control = event.target;
    if (control.name !== "mode" || control.form?.dataset.form !== "setup") return;
    const label = control.form.querySelector(".team-b-name");
    label.hidden = control.value === "1";
    label.querySelector("input").disabled = label.hidden;
  });

  document.addEventListener("keydown", (event) => {
    if (modal && event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }
    if (modal || flight || event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey
      || event.target.closest?.("input, select, textarea, [contenteditable]")) return;
    const key = event.key.toLowerCase();
    const isLive = currentPhase() && ["decision", "locked"].includes(screen);
    if (key === " " && event.target.closest?.("button, a")) return;
    const shortcuts = {
      f: "fullscreen", m: "sound", "?": "shortcuts", r: "reveal", n: "next", " ": "pause",
    };
    const shortcut = shortcuts[key];
    const voteKeys = game?.config.mode === 1
      ? { arrowleft: [0, "pass"], arrowright: [0, "shortlist"] }
      : { "1": [0, "pass"], "2": [0, "shortlist"], "8": [1, "pass"], "9": [1, "shortlist"] };
    if (isLive && voteKeys[key]) {
      event.preventDefault();
      S.audio.unlock(preferences);
      vote(...voteKeys[key], game.config.mode === 1 && !reduced() ? 210 : 0);
    } else if (shortcut) {
      const button = byAction(shortcut);
      if (!button || button.disabled) return;
      event.preventDefault();
      button.click();
    }
  });

  document.addEventListener("fullscreenchange", () => {
    const button = byAction("fullscreen");
    if (!button) return;
    const label = t(document.fullscreenElement ? "Exit fullscreen" : "Fullscreen");
    button.title = label;
    button.setAttribute("aria-label", label);
    button.classList.toggle("fullscreen-active", Boolean(document.fullscreenElement));
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && clock.running) {
      stopClock();
      if (timedVote()) game.paused = game.time > 0;
      save();
      render();
    } else if (!document.hidden && !clock.running) {
      startRevealClock();
    }
  });
  window.addEventListener("pagehide", () => {
    if (!clock.running) return;
    stopClock();
    save();
  });
  motionQuery.addEventListener("change", () => {
    document.documentElement.dataset.motion = reduced() ? "reduced" : "full";
    if (screen === "welcome") S.effects.paint(reduced() ? null : "ambient");
    if (screen === "ceremony" && reduced()) S.effects.paint(null);
  });

  save();
  render();
  S.effects.paint(reduced() ? null : "ambient");
})();
