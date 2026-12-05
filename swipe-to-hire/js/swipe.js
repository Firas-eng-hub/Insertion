"use strict";

SwipeToHire.attachSwipe = function (card, onChoice, reducedMotion) {
  let drag = null;
  const overlays = [...card.querySelectorAll(".swipe-stamp")];
  const update = (distance) => {
    card.style.transform = distance ? "translateX(" + distance + "px) rotate(" + distance / 26 + "deg)" : "";
    overlays.forEach((stamp) => {
      const matching = (distance > 0) === (stamp.dataset.side === "shortlist");
      stamp.style.opacity = matching ? Math.min(1, Math.abs(distance) / SwipeToHire.swipeThreshold) : 0;
    });
  };
  card.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("button, a, summary")) return;
    drag = { id: event.pointerId, start: event.clientX };
    card.setPointerCapture(event.pointerId);
    card.classList.add("dragging");
  });
  card.addEventListener("pointermove", (event) => {
    if (drag?.id === event.pointerId) update(event.clientX - drag.start);
  });
  const end = (event) => {
    if (drag?.id !== event.pointerId) return;
    const distance = event.clientX - drag.start;
    drag = null;
    card.classList.remove("dragging");
    if (event.type !== "pointerup" || Math.abs(distance) < SwipeToHire.swipeThreshold
      || !onChoice(distance > 0 ? "shortlist" : "pass", reducedMotion ? 0 : 210)) {
      update(0);
    }
  };
  card.addEventListener("pointerup", end);
  card.addEventListener("pointercancel", end);
  card.addEventListener("lostpointercapture", end);
};

SwipeToHire.flyCard = function (card, choice, duration) {
  if (!card || !duration || !card.animate) return;
  const direction = choice === "shortlist" ? 1 : -1;
  const stamp = card.querySelector('[data-side="' + choice + '"]');
  if (stamp) stamp.style.opacity = 1;
  card.animate([
    { transform: getComputedStyle(card).transform, opacity: 1 },
    { transform: "translateX(" + direction * (card.offsetWidth + innerWidth / 2) + "px) rotate(" + direction * 23 + "deg)", opacity: 0 },
  ], { duration, easing: "cubic-bezier(.55,.05,.72,.22)", fill: "forwards" });
};
