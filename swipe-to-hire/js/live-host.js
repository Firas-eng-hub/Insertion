"use strict";

(() => {
  const L = LiveClassroom;
  const { root, t, h, local } = L;
  const clock = L.ticker();
  let code = L.readCode();
  let state = null;
  let errorCode = "";
  let draft = { title: "", seconds: 18 };
  let busy = false;
  let revision = 0;
  let timer;

  const qrImage = (size) => `<img src="${h(L.qr(code))}" alt="${t("QR code to join", "QR code pour rejoindre")}" width="${size}" height="${size}">`;
  const nextButton = (label) => `<button class="btn btn-primary" data-action="advance">${label}</button>`;

  function setup() {
    const recent = L.storage.get("liveHost");
    return `<main class="scene session-scene entrance">
      <div class="entrance-copy"><p class="eyebrow">${t("Live classroom", "Classe en direct")}</p>
        <h1>${t("Open the voting room.", "Ouvrez la salle de vote.")}</h1>
        <p>${t("Project the QR code and run four rounds. Everyone votes from their own phone.", "Projetez le QR code et lancez quatre manches. Chacun vote depuis son téléphone.")}</p>
      </div>
      <form id="live-create" class="surface entrance-form">
        <h2>${t("Create a live session", "Créer une partie en direct")}</h2>
        ${L.error(errorCode)}
        <label class="field"><span>${t("Session name", "Nom de la session")}</span><input name="title" value="${h(draft.title)}" maxlength="48" placeholder="Swipe to Hire"></label>
        <label class="field"><span>${t("Time to vote", "Temps de vote")}</span><select name="seconds">
          <option value="18" ${draft.seconds === 18 ? "selected" : ""}>18 s</option><option value="25" ${draft.seconds === 25 ? "selected" : ""}>25 s</option></select></label>
        <button class="btn btn-primary" ${busy ? "disabled" : ""}>${busy ? t("Creating…", "Création…") : t("Create room", "Créer la salle")}</button>
        ${L.validCode(recent) ? `<a class="join-link" href="${h(L.url("host", recent))}">${t("Reopen last session", "Rouvrir la dernière session")}</a>` : ""}
      </form>
    </main>`;
  }

  function lobby() {
    return `<div class="live-lobby">
      <section class="surface live-invite">
        <button data-action="enlarge" class="qr-frame" aria-label="${t("Enlarge QR code", "Agrandir le QR code")}">${qrImage(232)}</button>
        <p class="invite-code">${h(code)}</p>
        <div class="live-invite-actions"><button class="btn btn-secondary" data-action="copy">${t("Copy link", "Copier le lien")}</button>
          <a class="join-link" href="${h(L.url("join", code))}" target="_blank" rel="noopener">${t("Join page", "Page joueur")}</a></div>
        <p data-copy-status role="status"></p>
      </section>
      <div class="live-lobby-main">
        <p class="eyebrow">${t("Scan to join", "Scannez pour rejoindre")}</p>
        <h1 id="live-heading">${h(state.title)}</h1>
        ${L.roleCard(state.role)}
        <div class="live-action"><span class="live-joined" data-joined role="status"></span>
          ${nextButton(t("Start round 1", "Lancer la manche 1"))}</div>
      </div>
      <dialog class="dialog live-qr-dialog" aria-labelledby="qr-title">
        <header><h2 id="qr-title">${t("Scan to play", "Scannez pour jouer")}</h2>
          <button class="btn icon-btn btn-secondary" data-action="hide-qr" aria-label="${t("Close", "Fermer")}">×</button></header>
        <div class="dialog-content">${qrImage(410)}<p class="invite-code">${h(code)}</p></div>
      </dialog>
    </div>`;
  }

  function voting() {
    const round = state.round;
    const final = round.cards.length > 1;
    return `<section class="live-voting">
      <header class="live-stage-head">
        <div><p class="eyebrow">${L.progress(state)}</p><h1 id="live-heading">${final ? t("One interview slot", "Un seul entretien") : t("Voting is open", "À vos votes")}</h1></div>
        <div class="live-clock" role="timer" aria-label="${t("Time left", "Temps restant")}" data-live-clock></div>
      </header>
      ${round.prompt ? `<p class="live-prompt">${h(local(round.prompt))}</p>` : ""}
      <div class="live-dossiers ${final ? "two-dossiers" : ""}">${round.cards.map((profile) => L.card(profile)).join("")}</div>
      <div class="live-vote-meter"><span data-received role="status"></span><progress data-meter max="${state.eligible}" value="0"></progress></div>
    </section>`;
  }

  function reveal() {
    const { headline, explanation, expected, options, counts } = state.reveal;
    const winning = options.find((option) => option.value === expected);
    return `<section class="live-reveal">
      <div class="live-reveal-head">
        <p class="eyebrow">${L.progress(state)} · ${t("The class voted", "La classe a voté")}</p>
        <h1 id="live-heading">${h(local(headline))}</h1>
        <p class="live-prompt">${h(local(explanation))}</p>
      </div>
      <div class="live-split">
        ${options.map((option) => {
          const count = counts[option.value];
          const share = state.received ? Math.round(count * 100 / state.received) : 0;
          return `<div class="surface live-bar tone-${L.tone(option.value)}"><span>${h(local(option.label))}</span>
            <strong>${count} <small>· ${share}%</small></strong>
            <div class="split-track" aria-hidden="true"><span style="width:${share}%"></span></div></div>`;
        }).join("")}
      </div>
      <div class="live-action">
        <div><span class="stamp shortlist">✓ ${t("Expected", "Attendu")} · ${h(local(winning.label))}</span>
          <p class="session-muted live-missing">${state.received} / ${state.eligible} ${t("voted", "ont voté")}</p></div>
        ${nextButton(state.index + 1 === state.total ? t("Show leaderboard", "Afficher le classement") : t("Next round", "Manche suivante"))}</div>
    </section>`;
  }

  function finished() {
    return `<section class="live-reveal">
      <div class="live-reveal-head"><p class="eyebrow">${t("Four rounds complete", "Quatre manches terminées")}</p>
        <h1 id="live-heading">${t("Class leaderboard", "Classement de la classe")}</h1></div>
      ${L.podium(state)}
      <div class="live-action"><a class="btn btn-secondary" href="${h(L.url("host"))}">${t("New session", "Nouvelle partie")}</a></div>
    </section>`;
  }

  const screens = { lobby, voting, revealed: reveal, finished };

  function render() {
    L.frame(state ? `<main class="scene session-scene live-projector">
      <div class="live-tools"><button class="btn btn-ghost" type="button" data-action="fullscreen">${t("Fullscreen", "Plein écran")}</button></div>
      <div data-host-error>${L.error(errorCode)}</div>${screens[state.phase]()}
    </main>` : setup());
    refreshHUD();
  }

  function refreshHUD() {
    clock.draw();
    if (!state) return;
    root.querySelector("[data-host-error]").innerHTML = L.error(errorCode);
    const advance = root.querySelector('[data-action="advance"]');
    if (advance) advance.disabled = busy || (state.phase === "lobby" && !state.joined);
    if (state.phase === "lobby") {
      const count = state.joined + t(" joined", " dans la salle");
      const el = root.querySelector("[data-joined]");
      if (el.textContent !== count) el.textContent = count;
    }
    if (state.phase === "voting") {
      const count = state.received + " / " + state.eligible + t(" voted", " ont voté");
      const el = root.querySelector("[data-received]");
      if (el.textContent !== count) el.textContent = count;
      root.querySelector("[data-meter]").value = state.received;
    }
  }

  function accept(next) {
    const change = !state || L.stage(state) !== L.stage(next);
    state = next;
    clock.align(next);
    if (change) render();
    else refreshHUD();
  }

  function schedule() {
    clearTimeout(timer);
    if (code && ["lobby", "voting", "revealed"].includes(state?.phase) && !document.hidden) {
      timer = setTimeout(sync, state.phase === "voting" ? 1200 : 1700);
    }
  }

  async function sync() {
    if (!code || busy) return schedule();
    const request = ++revision;
    try {
      const next = await L.api("dashboard", code);
      if (request !== revision) return;
      errorCode = "";
      accept(next);
      if (next.phase === "voting" && next.ready) await transition("reveal");
    } catch (failure) {
      if (request !== revision) return;
      errorCode = failure.message;
      if (["host_only", "room_missing", "room_closed"].includes(errorCode)) code = "";
      if (!code) state = null;
      if (!state) render();
      else refreshHUD();
    } finally {
      if (request === revision) schedule();
    }
  }

  async function transition(action) {
    if (busy) return;
    busy = true;
    ++revision;
    refreshHUD();
    try {
      const next = await L.api(action, code, { data: { phase: state.phase, index: state.index }, retries: 1 });
      errorCode = "";
      accept(next);
    } catch (failure) {
      if (failure.message !== "round_active") errorCode = failure.message;
    } finally {
      busy = false;
      refreshHUD();
      schedule();
    }
  }

  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.())?.catch(() => {});

  function readForm(form) {
    const fields = new FormData(form);
    return { title: fields.get("title"), seconds: Number(fields.get("seconds")) };
  }

  root.addEventListener("submit", async (event) => {
    if (event.target.id !== "live-create") return;
    event.preventDefault();
    if (busy) return;
    draft = readForm(event.target);
    busy = true;
    errorCode = "";
    render();
    try {
      const next = await L.api("create", null, { data: draft });
      ++revision;
      code = next.code;
      L.storage.set("liveHost", code);
      history.replaceState(null, "", L.url("host", code));
      accept(next);
    } catch (failure) { errorCode = failure.message; }
    busy = false;
    render();
    schedule();
  });

  root.addEventListener("click", async (event) => {
    const action = event.target.closest("button[data-action]")?.dataset.action;
    if (action === "advance" && !busy) transition("advance");
    if (action === "language") {
      const form = root.querySelector("#live-create");
      if (form) draft = readForm(form);
      L.switchLanguage();
      if (state || form) render();
    }
    if (action === "fullscreen") fullscreen();
    if (action === "enlarge") root.querySelector("dialog").showModal();
    if (action === "hide-qr") root.querySelector("dialog").close();
    if (action === "copy") {
      const output = root.querySelector("[data-copy-status]");
      try {
        await navigator.clipboard.writeText(L.url("join", code));
        output.textContent = t("Link copied", "Lien copié");
      } catch { output.textContent = L.url("join", code); }
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || root.querySelector("dialog[open]")
      || event.target.closest?.("input, select, textarea")) return;
    const key = event.key.toLowerCase();
    if (key === "f") fullscreen();
    if (key === "n") root.querySelector('[data-action="advance"]:not(:disabled)')?.click();
  });
  document.addEventListener("visibilitychange", () => {
    clearTimeout(timer);
    if (!document.hidden && state?.phase !== "finished") sync();
  });

  if (L.validCode(code)) {
    L.frame(`<main class="scene session-scene"><p role="status">${t("Opening projector…", "Ouverture du projecteur…")}</p></main>`);
    sync();
  } else {
    code = "";
    render();
  }
})();
