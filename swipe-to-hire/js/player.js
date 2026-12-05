"use strict";

(() => {
  const C = Classroom;
  const S = SwipeToHire;
  const { root, t, h, local } = C;
  const requestedCode = C.roomCode(new URLSearchParams(location.search).get("room"));
  let code = requestedCode;
  let name = "";
  let busy = false;
  let error = "";
  let player = null;
  let draft = null;
  let roomAccess = C.validCode(code) ? C.storage.get("player." + code) : null;

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const isChoice = (value) => value === "shortlist" || value === "pass";
  const stamp = (choice, swipe = false) => `<span class="stamp ${choice} ${swipe ? "swipe-stamp" : ""}" data-side="${choice}">${C.choiceText(choice)}</span>`;
  const errorMarkup = () => error ? `<p class="session-error" role="alert">${h(C.message(error))}</p>` : "";

  function joinForm() {
    const fromQR = C.validCode(requestedCode);
    return `
      <main class="scene session-scene entrance player-entrance">
        <div class="entrance-copy">
          <p class="eyebrow">${t("Individual play", "Partie individuelle")}</p>
          <h1 id="session-title">${t("You’re the recruiter.", "À vous de recruter.")}</h1>
          <p>${t("Read the dossiers, make your choices and discover what each decision leads to.", "Lisez les dossiers, prenez vos décisions et découvrez leurs conséquences.")}</p>
        </div>
        <form id="join-room" class="surface entrance-form">
          <h2>${t("Join the game", "Rejoindre la partie")}</h2>
          ${errorMarkup()}
          ${fromQR ? `<p class="session-muted">${t("Room", "Salle")} <strong class="join-room-code">${h(requestedCode)}</strong></p>` :
            `<label class="field"><span>${t("Room code", "Code de la salle")}</span>
              <input name="code" value="${h(code)}" autocapitalize="characters" autocomplete="off" spellcheck="false" minlength="6" maxlength="6" required>
            </label>`}
          <label class="field"><span>${t("Nickname (optional)", "Pseudo (facultatif)")}</span>
            <input name="nickname" value="${h(name)}" autocomplete="off" maxlength="24" placeholder="${t("Example: Nova", "Exemple : Nova")}"></label>
          <button class="btn btn-primary" ${busy ? "disabled" : ""}>${busy ? t("Joining…", "Connexion…") : t("Start playing", "Commencer")}</button>
          ${fromQR ? `<a class="join-link" href="join.html">${t("Use another code", "Utiliser un autre code")}</a>` : ""}
        </form>
      </main>`;
  }

  function playRound() {
    const { vacancy } = player;
    const candidate = vacancy.candidates[draft.choices.length];
    const index = draft.choices.length + 1;
    const total = vacancy.candidates.length;
    return `
      <main class="scene session-scene player-flow">
        <div class="flow-heading">
          <div><p class="eyebrow">${t("Candidate", "Profil")} ${index} / ${total}</p><p class="flow-vacancy">${h(local(vacancy.title))}</p></div>
          <progress value="${index}" max="${total}" aria-label="${t("Candidate progress", "Progression des profils")}"></progress>
        </div>
        <details class="surface role-criteria" ${index === 1 ? "open" : ""}>
          <summary>${t("Job requirements", "Critères du poste")}</summary>
          <ul>${Object.values(vacancy.essentials).map((requirement) => `<li>${h(local(requirement))}</li>`).join("")}</ul>
        </details>
        <article class="surface dossier swipeable" id="online-dossier">
          <header class="dossier-top">
            <span class="candidate-icon" aria-hidden="true">${h(candidate.id)}</span>
            <div><p class="eyebrow">${t("Case file", "Dossier de candidature")}</p><h1 id="session-title" tabindex="-1">${h(local(candidate.headline))}</h1></div>
          </header>
          <p class="dossier-summary">${h(local(candidate.summary))}</p>
          <p class="experience">${h(local(candidate.experience))}</p>
          <div class="chips">${candidate.skills.map((skill) => `<span>${h(local(skill))}</span>`).join("")}</div>
          <details class="profile-evidence">
            <summary>${t("See supporting evidence", "Voir les preuves")}</summary>
            <ul>${[...candidate.evidence, candidate.extra].map((fact) => `<li>${h(local(fact))}</li>`).join("")}</ul>
          </details>
          ${stamp("pass", true)}${stamp("shortlist", true)}
        </article>
        <div class="vote-btns online-votes">
          <button class="btn btn-pass" type="button" data-action="pass"><span aria-hidden="true">×</span> ${C.choiceText("pass")}</button>
          <button class="btn btn-shortlist" type="button" data-action="shortlist"><span aria-hidden="true">✓</span> ${C.choiceText("shortlist")}</button>
        </div>
        ${index > 1 ? `<button class="btn btn-ghost undo" type="button" data-action="undo">${t("Back one candidate", "Revenir au profil précédent")}</button>` : ""}
      </main>`;
  }

  function ready() {
    return `
      <main class="scene session-scene player-flow">
        <section class="surface player-end">
          <p class="eyebrow">${t("Decisions complete", "Choix terminés")}</p>
          <h1 id="session-title" tabindex="-1">${t("Ready to see your results?", "Prêt à voir vos résultats ?")}</h1>
          <p>${t("Send your decisions to see the evidence and consequences. Your score will appear on the presenter’s dashboard.", "Envoyez vos choix pour voir les preuves et les conséquences. Votre score apparaîtra dans le tableau de bord.")}</p>
          ${errorMarkup()}
          <button class="btn btn-primary" data-action="submit" ${busy ? "disabled" : ""}>${busy ? t("Submitting…", "Envoi…") : t("Submit and reveal", "Envoyer et découvrir")}</button>
          <button class="btn btn-ghost" data-action="undo" ${busy ? "disabled" : ""}>${t("Back one candidate", "Revenir au profil précédent")}</button>
        </section>
      </main>`;
  }

  function results() {
    const { result } = player;
    return `
      <main class="scene session-scene player-flow results-flow">
        <section class="surface player-end">
          <p class="eyebrow">${t("Results sent to the presenter", "Résultats envoyés à l’animateur")}</p>
          <h1 id="session-title" tabindex="-1">${C.withScore(result.score, result.total)} <small>${t("pts", "pts")}</small></h1>
          <p>${t("Review what your choices would mean in each case.", "Découvrez ce que vos choix impliquent dans chaque dossier.")}</p>
        </section>
        <ol class="player-review">
          ${result.rounds.map((round) => `<li class="surface review-card">
            <p class="eyebrow">${h(round.id)}</p><h2>${h(local(round.headline))}</h2>
            <div class="review-stamps"><span>${t("Your choice", "Votre choix")} ${stamp(round.choice)}</span><span>${t("Expected", "Attendu")} ${stamp(round.expected)}</span></div>
            <p>${h(local(round.explanation))}</p>
            <p class="review-consequence"><b>${t("Consequence", "Conséquence")}</b> ${h(local(round.consequence))}</p>
          </li>`).join("")}
        </ol>
      </main>`;
  }

  function closed() {
    return `<main class="scene session-scene player-flow"><section class="surface player-end">
      <h1 id="session-title" tabindex="-1">${t("Session ended", "Session terminée")}</h1>
      <p>${t("This room is no longer accepting decisions.", "Cette salle n’accepte plus de décisions.")}</p>
      <a class="btn btn-secondary" href="join.html">${t("Join another room", "Rejoindre une autre salle")}</a>
    </section></main>`;
  }

  function render(moveFocus = false) {
    if (!player) C.frame(joinForm());
    else if (player.result) C.frame(results());
    else if (player.status !== "open") C.frame(closed());
    else if (draft.choices.length >= player.vacancy.candidates.length) C.frame(ready());
    else {
      C.frame(playRound());
      S.attachSwipe(root.querySelector("#online-dossier"), choose, motion.matches);
    }
    if (moveFocus) {
      root.querySelector("#session-title")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  function savedDraft(access) {
    const choices = access?.choices;
    return {
      ticket: access?.ticket || crypto.randomUUID(),
      choices: Array.isArray(choices) && choices.every(isChoice) ? choices.slice(0, 5) : [],
    };
  }

  function persist() { C.storage.set("player." + code, draft); }

  function choose(choice, duration = 0) {
    if (busy || !player || player.result || player.status !== "open"
      || draft.choices.length >= player.vacancy.candidates.length) return false;
    draft.choices.push(choice);
    persist();
    if (duration) {
      busy = true;
      S.flyCard(root.querySelector("#online-dossier"), choice, duration);
      setTimeout(() => { busy = false; render(true); }, duration);
    } else render(true);
    return true;
  }

  async function join(form) {
    const fields = new FormData(form);
    const codeInput = C.roomCode(fields.get("code") ?? requestedCode);
    name = fields.get("nickname") ?? "";
    if (!C.validCode(codeInput)) {
      error = "invalid_code";
      render();
      return;
    }
    code = codeInput;
    draft = savedDraft(C.storage.get("player." + code));
    persist();
    error = "";
    busy = true;
    render();
    try {
      player = await C.api("join", code, { data: { nickname: name }, ticket: draft.ticket, retries: 2 });
      history.replaceState(null, "", C.joinURL(code));
    } catch (cause) { error = cause.message; }
    busy = false;
    render(true);
  }

  async function submit() {
    busy = true;
    error = "";
    render();
    try {
      player = await C.api("submit", code, { data: { choices: draft.choices }, ticket: draft.ticket, retries: 2 });
    } catch (cause) {
      if (cause.message === "room_closed") player.status = "closed";
      else error = cause.message;
    }
    busy = false;
    render(true);
  }

  root.addEventListener("submit", (event) => {
    if (event.target.id !== "join-room") return;
    event.preventDefault();
    if (!busy) join(event.target);
  });
  root.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button || busy) return;
    const action = button.dataset.action;
    if (action === "language") {
      const form = root.querySelector("#join-room");
      if (form) {
        const fields = new FormData(form);
        name = fields.get("nickname") ?? "";
        code = C.roomCode(fields.get("code") ?? requestedCode);
      }
      C.switchLanguage();
      render();
    } else if (action === "submit") submit();
    else if (action === "undo") {
      error = "";
      draft.choices.pop();
      persist();
      render(true);
    } else if (isChoice(action)) choose(action, motion.matches ? 0 : 160);
  });

  document.addEventListener("keydown", (event) => {
    const choice = { ArrowLeft: "pass", ArrowRight: "shortlist" }[event.key];
    if (!choice || event.repeat || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey
      || event.target.closest?.("input, select, summary") || !root.querySelector("#online-dossier")) return;
    if (choose(choice, motion.matches ? 0 : 160)) event.preventDefault();
  });

  async function restore() {
    draft = savedDraft(roomAccess);
    C.frame(`<main class="scene session-scene"><p role="status">${t("Opening your game…", "Ouverture de votre partie…")}</p></main>`);
    try {
      player = await C.api("player", code, { ticket: draft.ticket, retries: 1 });
    } catch (cause) {
      if (cause.message !== "player_missing") error = cause.message;
    }
    render();
  }

  if (roomAccess?.ticket) restore();
  else render();
})();
