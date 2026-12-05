"use strict";

(() => {
  const canvas = document.querySelector("#effects");
  const context = canvas?.getContext("2d");
  let frame = 0;
  const colors = ["#a78bfa", "#f472b6", "#60a5fa", "#fb923c"];
  function paint(mode, team) {
    cancelAnimationFrame(frame);
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!mode) return;
    const width = innerWidth;
    const height = innerHeight;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.scale(density, density);
    const confetti = mode === "confetti";
    const palette = team === 0 ? ["#60a5fa", "#a78bfa", "#c9ecff"]
      : team === 1 ? ["#fb923c", "#f472b6", "#ffddb5"] : colors;
    const particles = Array.from({ length: confetti ? 126 : 38 }, (_, i) => ({
      x: Math.random() * width, y: Math.random() * (confetti ? -height : height),
      size: (confetti ? 3 : 1) + Math.random() * (confetti ? 6 : 1.4),
      dy: (confetti ? 55 : 3) + Math.random() * (confetti ? 180 : 8),
      dx: Math.random() * 35 - 17,
      rotation: Math.random() * Math.PI,
      color: palette[i % palette.length],
    }));
    let previous = performance.now();
    const beginning = previous;
    const draw = (time) => {
      const dt = Math.min(0.05, (time - previous) / 1000);
      previous = time;
      context.clearRect(0, 0, width, height);
      const opacity = confetti ? Math.min(0.8, (6500 - (time - beginning)) / 1600) : 0.38;
      if (opacity <= 0) return;
      context.globalAlpha = opacity;
      for (const item of particles) {
        item.x += item.dx * dt;
        item.y += item.dy * dt;
        if (item.y > height) item.y = 0;
        context.fillStyle = item.color;
        context.save();
        context.translate(item.x, item.y);
        context.rotate(item.rotation + time / 900);
        context.fillRect(0, 0, item.size, item.size * (confetti ? 1.5 : 1));
        context.restore();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
  }

  SwipeToHire.effects = { paint };
})();
