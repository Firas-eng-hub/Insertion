"use strict";

SwipeToHire.scoring = {
  earned: (round, team) => round.choices[team] === round.expected ? round.pointsPerCorrect : 0,
  stats(game, team) {
    const correct = game.history.filter((round) => round.choices[team] === round.expected).length;
    const noDecision = game.history.filter((round) => round.choices[team] === null).length;
    return {
      correct, noDecision,
      incorrect: game.history.length - correct - noDecision,
      accuracy: game.history.length ? Math.round(100 * correct / game.history.length) : 0,
      score: game.history.reduce((sum, round) => sum + this.earned(round, team), game.corrections[team]),
    };
  },
  outcome(game) {
    const left = this.stats(game, 0).score;
    if (game.config.mode === 1) return { kind: "solo", team: 0 };
    const right = this.stats(game, 1).score;
    return left === right ? { kind: "tie" } : { kind: "win", team: Number(right > left) };
  },
};
