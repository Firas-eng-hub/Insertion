"use strict";

window.LiveClassroom = (() => {
  const C = Classroom;
  const { t, h, local } = C;
  const endpoint = "/api/live";
  const api = (action, code, options) => C.api(action, code, { ...options, endpoint });
  const url = (page, code) => new URL("live-" + page + ".html" + (code ? "?room=" + encodeURIComponent(code) : ""), location.href).href;
  const qr = (code) => endpoint + "?action=qr&code=" + encodeURIComponent(code);
  const stage = (data) => data.phase + ":" + data.index;
  const readCode = () => C.roomCode(new URLSearchParams(location.search).get("room"));
  const error = (code) => {
    const messages = {
      no_players: t("Wait for at least one player to join.", "Attendez qu’au moins un joueur rejoigne la salle."),
      round_active: t("Voting is still open.", "Le vote est encore ouvert."),
      voting_closed: t("Voting has closed for this round.", "Le vote est terminé pour cette manche."),
      wait_next: t("You’ll join the next round.", "Vous participerez à la prochaine manche."),
    };
    return code ? `<p class="session-error live-error" role="alert">${h(messages[code] ?? C.message(code))}</p>` : "";
  };
  const progress = (data) => t("Round ", "Manche ") + (data.index + 1) + " / " + data.total;
  const tone = (choice) => choice === "pass" || choice === "a" ? "pass" : "shortlist";
  const ticket = () => crypto.randomUUID();

  function ticker() {
    let until = null;
    let offset = 0;
    function remaining() { return until === null ? 0 : Math.max(0, until - performance.now() - offset); }
    function draw() {
      const clock = C.root.querySelector("[data-live-clock]");
      if (clock) {
        const seconds = Math.ceil(remaining() / 1000);
        const text = "00:" + String(seconds).padStart(2, "0");
        if (clock.textContent !== text) clock.textContent = text;
        clock.classList.toggle("clock-urgent", seconds <= 5);
      }
    }
    setInterval(draw, 125);
    return {
      align(data) {
        until = data.deadline ?? null;
        offset = data.serverNow - performance.now();
      },
      draw, remaining,
    };
  }

  function card(profile, { facts = false, swipe = false, options = [], open = false } = {}) {
    return `<article class="surface live-dossier ${swipe ? "swipeable" : ""}" ${swipe ? 'id="live-swipe-card"' : ""}>
      <h2>${h(local(profile.title))}</h2>
      <p>${h(local(profile.summary))}</p>
      ${facts ? `<details class="profile-evidence" ${open ? "open" : ""}>
        <summary>${t("Read the evidence", "Lire les preuves")}</summary>
        <ul>${profile.facts.map((fact) => `<li>${h(local(fact))}</li>`).join("")}</ul>
      </details>` : ""}
      ${swipe ? options.map((option) => `<span class="stamp swipe-stamp ${tone(option.value)}" data-side="${option.value}">${h(local(option.label))}</span>`).join("") : ""}
    </article>`;
  }

  function roleCard(role) {
    return `<section class="surface live-mission"><p class="eyebrow">${h(local(role.title))}</p><h2>${h(local(role.mission))}</h2>
      <ul>${role.requirements.map((requirement) => `<li>${h(local(requirement))}</li>`).join("")}</ul></section>`;
  }

  function podium(data) {
    return `<ol class="live-podium">${data.podium.map((player) => `<li class="surface live-place">
      <span class="place-number">${player.rank}</span>
      <div><strong>${h(player.nickname)}</strong><p>${player.score} ${t("points", "points")}</p></div>
    </li>`).join("")}</ol>`;
  }

  return { ...C, api, url, qr, stage, readCode, error, progress, tone, ticker, card, roleCard, podium, ticket };
})();
