"use strict";

(() => {
  const C = Classroom;
  const { root, t, h, local } = C;
  let code = C.roomCode(new URLSearchParams(location.search).get("room"));
  let session = null;
  let setup = { title: "", rounds: 5 };
  let busy = false;
  let error = "";
  let pollTimer = 0;
  let refreshGeneration = 0;

  const statusText = (value) => value === "open" ? t("Open", "Ouverte") : t("Ended", "Terminée");
  const errorMarkup = () => error ? `<p class="session-error" role="alert">${h(C.message(error))}</p>` : "";
  const qrImage = (size) => `<img src="${h(C.apiURL("qr", code))}" alt="${t("QR code to join the room", "QR code pour rejoindre la salle")}" width="${size}" height="${size}">`;

  function startPanel() {
    const recent = C.storage.get("hostRoom");
    return `
      <main class="scene session-scene entrance">
        <div class="entrance-copy">
          <p class="eyebrow">${t("Presenter dashboard", "Tableau de bord")}</p>
          <h1 id="session-title">${t("Host a session", "Animer une partie")}</h1>
          <p>${t("Project your QR code. Everyone plays on their own phone, and results appear here as they finish.", "Projetez votre QR code. Chacun joue sur son téléphone, et les résultats apparaissent ici à la fin de chaque partie.")}</p>
        </div>
        <form id="start-room" class="surface entrance-form">
          <h2>${t("Create a room", "Créer une salle")}</h2>
          ${errorMarkup()}
          <label class="field"><span>${t("Session name", "Nom de la session")}</span><input name="title" maxlength="48" placeholder="Swipe to Hire" value="${h(setup.title)}"></label>
          <label class="field"><span>${t("Candidates per player", "Profils par joueur")}</span>
            <select name="rounds">${[1, 2, 3, 4, 5].map((number) => `<option value="${number}" ${number === setup.rounds ? "selected" : ""}>${number}</option>`).join("")}</select>
          </label>
          <button class="btn btn-primary" ${busy ? "disabled" : ""}>${busy ? t("Creating…", "Création…") : t("Create session", "Créer la session")}</button>
          ${C.validCode(recent) && !error ? `<a class="btn btn-secondary" href="${h(C.hostURL(recent))}">${t("Reopen last dashboard", "Reprendre le dernier tableau de bord")}</a>` : ""}
        </form>
      </main>`;
  }

  function stats() {
    const { joined, finished, average, maxScore, players, rounds } = session;
    const ordered = [...players].sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.id - b.id);
    return `
      <div class="host-metrics">
        <div class="surface"><strong>${joined}</strong><span>${t("Joined", "Ont rejoint")}</span></div>
        <div class="surface"><strong>${finished}<small> / ${joined}</small></strong><span>${t("Finished", "Ont terminé")}</span></div>
        <div class="surface"><strong>${average === null ? "—" : average}<small> / ${maxScore}</small></strong><span>${t("Average score", "Score moyen")}</span></div>
      </div>
      <div class="surface live-panel">
        <h2>${t("Players", "Joueurs")}</h2>
        ${!joined ? `<p class="session-muted">${t("Player names will appear as they join.", "Les joueurs apparaîtront ici dès leur arrivée.")}</p>` :
          `<ul class="players-list">${ordered.map((player) => `<li><b>${h(player.nickname || t("Player ", "Joueur ") + player.id)}</b>
            <span class="${player.score === null ? "session-muted" : "player-score"}">${player.score === null ? t("Playing", "En cours") : C.withScore(player.score, maxScore)}</span></li>`).join("")}</ul>`}
      </div>
      ${finished ? `<div class="surface live-panel"><h2>${t("Class decisions", "Choix de la classe")}</h2>
        <ul class="class-rounds">${rounds.map((round) => `<li><div><b>${h(local(round.headline))}</b><span class="session-muted">${t("Expected", "Attendu")} · ${C.choiceText(round.expected)}</span></div>
          <span class="stamp shortlist">${round.shortlisted} ${t("shortlisted", "présélection")}</span><span class="stamp pass">${round.passed} ${t("passed", "refus")}</span></li>`).join("")}</ul></div>` : ""}`;
  }

  function dashboard() {
    const open = session.status === "open";
    return `
      <main class="scene session-scene host-screen">
        <div class="host-heading">
          <div><p class="eyebrow">${t("Presenter dashboard", "Tableau de bord")}</p><h1 id="session-title">${h(session.title)}</h1></div>
          <div class="host-actions"><span class="room-status ${open ? "is-open" : ""}">${statusText(session.status)}</span>
            ${open ? `<button class="btn btn-secondary" type="button" data-action="close">${t("End session", "Clôturer la session")}</button>` : `<a class="btn btn-secondary" href="host.html">${t("New session", "Nouvelle partie")}</a>`}
          </div>
        </div>
        ${errorMarkup()}
        <div class="host-grid">
          <section class="surface invite-panel">
            <h2>${t("Join this room", "Rejoindre la salle")}</h2>
            ${open ? `<button type="button" class="qr-frame" data-action="enlarge" aria-label="${t("Enlarge QR code", "Agrandir le QR code")}">${qrImage(260)}</button>` : ""}
            <p class="invite-code" aria-label="${t("Room code", "Code de la salle")}">${h(code)}</p>
            ${open ? `<button class="btn btn-secondary" type="button" data-action="copy">${t("Copy join link", "Copier le lien")}</button>
              <a href="${h(C.joinURL(code))}" class="join-link">${t("Open the player page", "Ouvrir la page joueur")}</a>` : ""}
            <p id="invite-status" class="session-muted" role="status"></p>
          </section>
          <div id="host-stats" class="host-stats">${stats()}</div>
        </div>
      </main>
      <dialog class="dialog qr-dialog" aria-labelledby="project-qr-title">
        <header><h2 id="project-qr-title">${t("Scan to play", "Scannez pour jouer")}</h2><button class="btn icon-btn btn-secondary" type="button" data-action="hide-qr" aria-label="${t("Close", "Fermer")}">×</button></header>
        <div class="dialog-content">${open ? qrImage(420) : ""}<p class="invite-code">${h(code)}</p></div>
      </dialog>`;
  }

  function render() {
    C.frame(session ? dashboard() : startPanel());
  }

  async function refresh(generation, initial = false) {
    if (generation !== refreshGeneration || !code || (document.hidden && !initial)) return;
    try {
      const next = await C.api("dashboard", code);
      if (generation !== refreshGeneration) return;
      const previous = session;
      session = next;
      error = "";
      if (!previous || previous.status !== next.status) render();
      else if (JSON.stringify(previous) !== JSON.stringify(next)) root.querySelector("#host-stats").innerHTML = stats();
      C.storage.set("hostRoom", code);
      const status = root.querySelector("#invite-status");
      if (status?.dataset.reconnecting) {
        status.replaceChildren();
        delete status.dataset.reconnecting;
      }
    } catch (cause) {
      if (generation !== refreshGeneration) return;
      if (!session) {
        error = cause.message;
        code = "";
        render();
      } else {
        const status = root.querySelector("#invite-status");
        if (status) {
          status.dataset.reconnecting = "true";
          status.textContent = C.message(cause.message);
        }
      }
    } finally {
      if (generation === refreshGeneration && session?.status === "open" && !document.hidden) schedule();
    }
  }

  function schedule() {
    clearTimeout(pollTimer);
    const generation = ++refreshGeneration;
    pollTimer = setTimeout(() => refresh(generation), 3500);
  }

  document.addEventListener("visibilitychange", () => {
    clearTimeout(pollTimer);
    const generation = ++refreshGeneration;
    if (!document.hidden && (session?.status === "open" || (code && !session))) refresh(generation);
  });

  root.addEventListener("submit", async (event) => {
    if (event.target.id !== "start-room") return;
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.target);
    setup = { title: fields.get("title"), rounds: Number(fields.get("rounds")) };
    busy = true;
    error = "";
    render();
    try {
      session = await C.api("create", null, { data: setup });
      code = session.code;
      C.storage.set("hostRoom", code);
      history.replaceState(null, "", C.hostURL(code));
      schedule();
    } catch (cause) { error = cause.message; }
    busy = false;
    render();
  });

  root.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    switch (button.dataset.action) {
      case "language": {
        const form = root.querySelector("#start-room");
        if (form) {
          const fields = new FormData(form);
          setup = { title: fields.get("title"), rounds: Number(fields.get("rounds")) };
        }
        C.switchLanguage();
        render();
        break;
      }
      case "enlarge": root.querySelector(".qr-dialog").showModal(); break;
      case "hide-qr": root.querySelector(".qr-dialog").close(); break;
      case "copy": {
        const status = root.querySelector("#invite-status");
        try {
          await navigator.clipboard.writeText(C.joinURL(code));
          status.textContent = t("Join link copied.", "Lien copié.");
        } catch { status.textContent = C.joinURL(code); }
        break;
      }
      case "close":
        if (busy || !confirm(t("End this session? Players who haven’t submitted will be unable to finish.", "Clôturer cette session ? Les joueurs qui n’ont pas envoyé leurs réponses ne pourront plus terminer."))) break;
        busy = true;
        button.disabled = true;
        ++refreshGeneration;
        clearTimeout(pollTimer);
        try {
          session = await C.api("close", code, { data: {}, retries: 1 });
          error = "";
        } catch (cause) {
          error = cause.message;
          schedule();
        }
        busy = false;
        render();
        break;
    }
  });

  if (C.validCode(code)) {
    C.frame(`<main class="scene session-scene"><p role="status">${t("Opening dashboard…", "Ouverture du tableau de bord…")}</p></main>`);
    refresh(++refreshGeneration, true);
  } else render();
})();
