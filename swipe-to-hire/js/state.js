"use strict";

(() => {
  const S = SwipeToHire;
  const choice = (value) => value === "pass" || value === "shortlist" || value === null;
  const gamePhases = ["vacancy", "candidate", "decision", "locked", "reveal", "analysis", "results", "ceremony"];
  const scoreValue = (value) => Number.isSafeInteger(value) && Math.abs(value) <= 100000;
  const validTime = (value) => Number.isFinite(value) && value >= 0;
  const teamName = (value, fallback) => typeof value === "string" && value.trim()
    ? value.trim().slice(0, 28) : fallback;

  S.settings = function (input = {}, maxRounds = S.defaults.rounds) {
    const d = S.defaults;
    const volume = Number(input.volume ?? d.volume);
    return {
      mode: Number(input.mode) === 1 ? 1 : 2,
      teams: d.teams.map((name, index) => teamName(input.teams?.[index], name)),
      rounds: Math.max(1, Math.min(maxRounds, Math.floor(Number(input.rounds) || d.rounds))),
      seconds: S.durations.includes(Number(input.seconds)) ? Number(input.seconds) : d.seconds,
      language: input.language === "en" ? "en" : "fr",
      sound: input.sound === true,
      volume: Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : d.volume,
      motion: input.motion === "reduced" ? "reduced" : "full",
    };
  };

  S.newSession = function (config, vacancyId) {
    return {
      vacancyId, config: { ...config, teams: [...config.teams] },
      phase: "vacancy", round: 0, choices: Array(config.mode).fill(null),
      corrections: Array(config.mode).fill(0), history: [],
      time: config.seconds * 1000, timeTotal: config.seconds * 1000, paused: false,
      revealTime: S.revealDuration,
    };
  };

  function validateSession(game) {
    const vacancy = S.vacancies[game?.vacancyId];
    if (!S.validateVacancy(vacancy) || !gamePhases.includes(game.phase)) return null;
    const config = S.settings(game.config ?? {}, vacancy.candidates.length);
    const length = game.history?.length;
    const assessed = ["analysis", "results", "ceremony"].includes(game.phase);
    if (!Number.isInteger(game.round) || game.round < 0 || game.round >= config.rounds
      || length !== game.round + Number(assessed)
      || (["results", "ceremony"].includes(game.phase) && length !== config.rounds)
      || !Array.isArray(game.choices) || game.choices.length !== config.mode || !game.choices.every(choice)
      || !Array.isArray(game.corrections) || game.corrections.length !== config.mode
      || !game.corrections.every(scoreValue) || !validTime(game.time) || !validTime(game.timeTotal)
      || game.time > game.timeTotal || !validTime(game.revealTime) || game.revealTime > S.revealDuration
      || !Array.isArray(game.history) || !game.history.every((entry, index) =>
        entry?.id === vacancy.candidates[index]?.id && Array.isArray(entry.choices)
        && entry.choices.length === config.mode && entry.choices.every(choice)
        && ["shortlist", "pass"].includes(entry.expected)
        && Number.isSafeInteger(entry.pointsPerCorrect) && entry.pointsPerCorrect >= 0)) return null;
    if (game.phase === "locked" && !game.choices.every(Boolean)) return null;
    if (game.phase === "reveal" && !game.choices.every(Boolean) && !(game.timeTotal > 0 && game.time === 0)) return null;
    return { ...game, config, paused: game.phase === "decision" && game.time > 0 };
  }

  S.load = function () {
    try {
      const saved = JSON.parse(window.localStorage.getItem(S.storageKey) || "{}") ?? {};
      return { settings: S.settings(saved.settings ?? {}, S.vacancies[S.vacancyId]?.candidates?.length), session: validateSession(saved.session) };
    } catch {
      return { settings: S.settings(), session: null };
    }
  };

  S.save = function (settings, session) {
    try {
      window.localStorage.setItem(S.storageKey, JSON.stringify({ settings, session }));
      return true;
    } catch {
      return false;
    }
  };
})();
