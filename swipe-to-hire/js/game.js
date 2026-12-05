"use strict";

(() => {
  const S = SwipeToHire;
  const transitions = {
    vacancy: ["candidate"], candidate: ["decision"], decision: ["locked", "reveal", "candidate"],
    locked: ["decision", "reveal", "candidate"], reveal: ["analysis"],
    analysis: ["candidate", "results"], results: ["ceremony"], ceremony: [],
  };
  const candidateFor = (game) => S.vacancies[game.vacancyId].candidates[game.round];

  S.game = {
    candidateFor,
    change(game, stage) {
      if (!transitions[game.phase].includes(stage)) return false;
      game.phase = stage;
      return true;
    },
    startRound(game) {
      if (!this.change(game, "candidate")) return false;
      game.choices.fill(null);
      game.time = game.config.seconds * 1000;
      game.timeTotal = game.time;
      game.revealTime = S.revealDuration;
      game.paused = false;
      return true;
    },
    isExpired: (game) => game.timeTotal > 0 && game.time === 0,
    canVote(game, team) {
      return game.phase === "decision" && team >= 0 && team < game.config.mode
        && !game.choices[team] && !this.isExpired(game);
    },
    vote(game, team, choice) {
      if (!this.canVote(game, team) || !["shortlist", "pass"].includes(choice)) return false;
      game.choices[team] = choice;
      if (game.choices.every(Boolean)) this.change(game, "locked");
      return true;
    },
    clearVote(game, team) {
      if (!["decision", "locked"].includes(game.phase) || !game.choices[team]) return false;
      game.choices[team] = null;
      if (game.phase === "locked") this.change(game, "decision");
      return true;
    },
    canReveal(game) {
      return game.phase === "locked" || (game.phase === "decision" && this.isExpired(game));
    },
    reveal(game) {
      if (!this.canReveal(game)) return false;
      return this.change(game, "reveal");
    },
    scoreRound(game) {
      if (game.phase !== "reveal" || game.history.length !== game.round) return false;
      const { id, expected } = candidateFor(game);
      game.history.push({ id, expected, choices: [...game.choices], pointsPerCorrect: S.pointsPerCorrect });
      return this.change(game, "analysis");
    },
    advance(game) {
      if (game.phase !== "analysis") return false;
      if (game.round + 1 === game.config.rounds) return this.change(game, "results");
      game.round += 1;
      return this.startRound(game);
    },
  };
})();
