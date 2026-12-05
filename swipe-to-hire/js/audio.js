"use strict";

(() => {
  const S = SwipeToHire;
  const effects = {
    start: [261.6, 392, 523.3], candidate: [328, 440], swipe: [480, 290], lock: [512, 640],
    warning: [466], correct: [523.3, 659.3, 784], incorrect: [349, 293.7],
    score: [660, 880], victory: [392, 523.3, 659.3, 784, 1046.5],
  };
  let context;

  S.audio = {
    unlock(settings) {
      if (!settings.sound) return;
      try {
        context ??= new (window.AudioContext || window.webkitAudioContext)();
        if (context.state === "suspended") context.resume().catch(() => {});
      } catch { /* The game can continue without audio. */ }
    },
    play(name, settings) {
      if (!settings.sound || !settings.volume || context?.state !== "running") return;
      const tones = effects[name];
      const start = context.currentTime;
      tones.forEach((frequency, index) => {
        const at = start + 0.07 * index;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.12 * settings.volume + 0.0001, at + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(at);
        oscillator.stop(at + 0.19);
      });
    },
  };
})();
