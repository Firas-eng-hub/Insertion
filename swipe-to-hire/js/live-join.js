"use strict";

(() => {
  const L = LiveClassroom;
  const S = SwipeToHire;
  const { root, t, h, local } = L;
  const clock = L.ticker();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const invite = L.readCode();
  let code = invite;
  let nickname = "";
  let token = L.validCode(code) ? L.storage.get("livePlayer." + code)?.ticket : null;
  let state = null;
  let selected = null;
  let busy = false;
  let errorCode = "";
  let timer;
  let revision = 0;

  function entry() {
    const fromInvite = L.validCode(invite);
    return `<main class="scene session-scene entrance live-entry">
      <div class="entrance-copy"><p class="eyebrow">${t("Live classroom", "Classe en direct")}</p><h1>${t("You’re the recruiter.", "À vous de recruter.")}</h1>
        <p>${t("Read the evidence and vote on your phone. Look at the projector for the class result.", "Lisez les preuves et votez sur votre téléphone. Le résultat de la classe s’affiche au projecteur.")}</p></div>
      <form id="live-join" class="surface entrance-form">
        <h2>${t("Join the live room", "Rejoindre la salle en direct")}</h2>
        ${L.error(errorCode)}
        ${fromInvite ? `<p class="session-muted">${t("Room", "Salle")} <strong class="join-room-code">${h(invite)}</strong></p>`
          : `<label class="field"><span>${t("Room code", "Code de la salle")}</span><input name="code" value="${h(code)}"
            autocapitalize="characters" autocomplete="off" minlength="6" maxlength="6" spellcheck="false" required></label>`}
        <label class="field"><span>${t("Nickname (optional)", "Pseudo (facultatif)")}</span>
          <input name="nickname" value="${h(nickname)}" autocomplete="off" maxlength="24" placeholder="Nova"></label>
        <button class="btn btn-primary" ${busy ? "disabled" : ""}>${busy ? t("Joining…", "Connexion…") : t("Join", "Rejoindre")}</button>
        ${fromInvite ? `<a class="join-link" href="${h(L.url("join"))}">${t("Use another code", "Utiliser un autre code")}</a>` : ""}
      </form>
    </main>`;
  }

  function lobby() {
    return `<div class="live-phone-wait"><p class="eyebrow">${h(state.title)} · ${h(nickname)}</p>
      <h1 id="phone-title" tabindex="-1">${t("You’re in.", "Vous y êtes.")}</h1>
      <p>${t("Keep this page open. The host will start the first round.", "Gardez cette page ouverte. L’animateur va lancer la première manche.")}</p>
      ${L.roleCard(state.role)}</div>`;
  }

  function voting() {
    const round = state.round;
    const double = round.cards.length > 1;
    const chosen = round.options.find((option) => option.value === selected);
    return `<div class="live-round-phone">
      <div class="live-phone-clock"><div><p class="eyebrow">${L.progress(state)}</p>
        <h1 id="phone-title" tabindex="-1">${double ? t("One interview slot", "Un seul entretien") : t("Your call", "À vous de décider")}</h1></div>
        <div class="live-clock" role="timer" aria-label="${t("Time left", "Temps restant")}" data-live-clock></div></div>
      ${!state.canVote ? `<p class="surface live-lock">${t("Voting already started. You’ll play the next round.", "Le vote a déjà commencé. Vous jouerez la prochaine manche.")}</p>` : ""}
      ${round.prompt ? `<p class="live-prompt">${h(local(round.prompt))}</p>` : ""}
      ${!double ? `<details class="surface role-criteria"><summary>${t("Job requirements", "Critères du poste")}</summary>
        <ul>${state.role.requirements.map((item) => `<li>${h(local(item))}</li>`).join("")}</ul></details>` : ""}
      <div class="live-dossiers">${round.cards.map((profile) => L.card(profile, { facts: true,
        swipe: !double && state.canVote && !selected && !busy, options: round.options, open: !double })).join("")}</div>
      ${chosen ? `<div class="surface live-lock" role="status">✓ ${t("Vote locked", "Vote enregistré")} · ${h(local(chosen.label))}</div>`
        : state.canVote ? `<div class="live-phone-actions">
          ${round.options.map((option) => `<button type="button" class="btn btn-${double ? "secondary" : L.tone(option.value)}" data-vote="${option.value}" ${busy ? "disabled" : ""}>${h(local(option.label))}</button>`).join("")}
        </div>` : ""}
    </div>`;
  }

  function reveal() {
    const { headline, explanation, options, expected } = state.reveal;
    const right = options.find((option) => option.value === expected);
    const own = options.find((option) => option.value === state.myChoice);
    return `<section class="surface live-phone-result">
      <p class="eyebrow">${L.progress(state)}</p><h1 id="phone-title" tabindex="-1">${h(local(headline))}</h1>
      <p>${h(local(explanation))}</p>
      <div class="live-phone-stamps"><span class="stamp ${own ? L.tone(own.value) : "none"}">${t("Your vote", "Votre vote")} · ${own ? h(local(own.label)) : t("No vote", "Aucun vote")}</span>
        <span class="stamp shortlist">✓ ${t("Expected", "Attendu")} · ${h(local(right.label))}</span></div>
      <strong class="live-phone-score">+${state.points} ${t("points", "points")}</strong>
      <p>${t("Watch the projector for the class split.", "Regardez le projecteur pour voir le vote de la classe.")}</p>
    </section>`;
  }

  function finished() {
    return `<section class="surface live-phone-result">
      <p class="eyebrow">${t("Your final score", "Votre score final")}</p>
      <h1 id="phone-title" tabindex="-1">${state.score} / ${state.maxScore}</h1>
      <p>${t("The top three are on the projector.", "Le podium s’affiche au projecteur.")}</p>
      <a class="btn btn-secondary" href="${h(L.url("join"))}">${t("Join another room", "Rejoindre une autre salle")}</a>
    </section>`;
  }

  const screens = { lobby, voting, revealed: reveal, finished };

  function render(focus = false) {
    L.frame(state ? `<main class="scene session-scene live-phone"><div data-player-error>${L.error(errorCode)}</div>
      ${screens[state.phase]()}</main>` : entry());
    clock.draw();
    const card = root.querySelector("#live-swipe-card");
    if (card) S.attachSwipe(card, record, reduced.matches);
    if (focus) {
      root.querySelector("#phone-title")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  function accept(next) {
    if (next.nickname) nickname = next.nickname;
    const changed = !state || L.stage(state) !== L.stage(next) || state.canVote !== next.canVote;
    if (changed) selected = null;
    if (next.phase === "voting" && Object.hasOwn(next, "myChoice")) selected = next.myChoice;
    state = next;
    clock.align(next);
    if (changed) render(true);
    else {
      clock.draw();
      const output = root.querySelector("[data-player-error]");
      if (output) output.innerHTML = L.error(errorCode);
    }
  }

  function later() {
    clearTimeout(timer);
    if (state && state.phase !== "finished" && !document.hidden) {
      timer = setTimeout(sync, 2700 + Math.random() * 800);
    }
  }

  async function sync(restore = false) {
    if (!token || !code) return;
    const request = ++revision;
    try {
      const next = await L.api("player", code, { ticket: token, restore });
      if (request !== revision) return;
      errorCode = "";
      accept(next);
    } catch (failure) {
      if (request !== revision) return;
      errorCode = failure.message;
      if (["player_missing", "room_missing", "room_closed"].includes(errorCode)) state = null;
      render();
    } finally {
      if (request === revision) later();
    }
  }

  async function cast(choice, animation) {
    const index = state.index;
    busy = true;
    errorCode = "";
    if (animation) S.flyCard(root.querySelector("#live-swipe-card"), choice, animation);
    else render();
    try {
      const locked = await L.api("vote", code, { ticket: token, data: { index, choice }, retries: 1 });
      if (state?.phase === "voting" && state.index === locked.index) selected = locked.choice;
    } catch (failure) {
      if (state?.phase === "voting" && state.index === index) errorCode = failure.message;
    } finally {
      busy = false;
      render();
      if (state?.phase === "voting") sync(false);
    }
  }

  function record(choice, animation = 0) {
    if (busy || selected || state?.phase !== "voting" || !state.canVote) return false;
    if (clock.remaining() <= 0) {
      errorCode = "voting_closed";
      render();
      return false;
    }
    cast(choice, animation);
    return true;
  }

  root.addEventListener("submit", async (event) => {
    if (event.target.id !== "live-join") return;
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.target);
    code = L.roomCode(fields.get("code") ?? invite);
    nickname = fields.get("nickname") ?? "";
    if (!L.validCode(code)) {
      errorCode = "invalid_code";
      render();
      return;
    }
    token = L.storage.get("livePlayer." + code)?.ticket ?? L.ticket();
    L.storage.set("livePlayer." + code, { ticket: token });
    busy = true;
    errorCode = "";
    render();
    try {
      const next = await L.api("join", code, { ticket: token, data: { nickname }, retries: 1 });
      ++revision;
      history.replaceState(null, "", L.url("join", code));
      accept(next);
    } catch (failure) { errorCode = failure.message; }
    busy = false;
    render();
    later();
  });

  root.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.vote) record(button.dataset.vote);
    if (button.dataset.action === "language") {
      const form = root.querySelector("#live-join");
      if (form) {
        const fields = new FormData(form);
        code = L.roomCode(fields.get("code") ?? invite);
        nickname = fields.get("nickname") ?? "";
      }
      L.switchLanguage();
      render();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.("input, summary")) return;
    if (state?.phase !== "voting" || state.round.cards.length !== 1) return;
    const choice = { ArrowLeft: "pass", ArrowRight: "shortlist" }[event.key];
    if (choice && record(choice, reduced.matches ? 0 : 180)) event.preventDefault();
  });
  document.addEventListener("visibilitychange", () => {
    clearTimeout(timer);
    if (!document.hidden && state?.phase !== "finished" && !busy) sync(!state);
  });
  window.addEventListener("online", () => { if (state?.phase !== "finished" && !busy) sync(!state); });

  if (token && L.validCode(code)) {
    L.frame(`<main class="scene session-scene"><p role="status">${t("Rejoining…", "Reconnexion…")}</p></main>`);
    sync(true);
  } else render();
})();
