"use strict";

window.Classroom = (() => {
  const root = document.querySelector("#app");
  const storage = {
    get(key) {
      try { return JSON.parse(localStorage.getItem("sth.online." + key)); }
      catch { return null; }
    },
    set(key, value) {
      try { localStorage.setItem("sth.online." + key, JSON.stringify(value)); }
      catch { /* The current page remains playable. */ }
    },
  };

  let language = storage.get("language") === "en" ? "en" : "fr";
  const t = (en, fr) => language === "en" ? en : fr;
  const local = (value) => t(...value);
  const h = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));
  const roomCode = (value) => (value ?? "").trim().toUpperCase();
  const validCode = (code) => /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/.test(code);
  const joinURL = (code) => new URL("join.html?room=" + encodeURIComponent(code), location.href).href;
  const hostURL = (code) => new URL("host.html?room=" + encodeURIComponent(code), location.href).href;
  const apiURL = (action, code) => "/api/room?action=" + encodeURIComponent(action) + (code ? "&code=" + encodeURIComponent(code) : "");
  const choiceText = (choice) => choice === "shortlist" ? t("Shortlist", "Présélectionner") : t("Pass", "Écarter");
  const withScore = (score, max) => h(score) + " / " + h(max);
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function frame(content) {
    document.documentElement.lang = language;
    root.innerHTML = `
      <header class="site-header session-header">
        <a class="wordmark" href="index.html"><img width="36" height="36" src="assets/icon.svg" alt=""><b>Swipe to Hire</b></a>
        <button class="btn btn-secondary" type="button" data-action="language" aria-label="${t("Français", "English")}">${t("FR", "EN")}</button>
      </header>${content}`;
  }

  function switchLanguage() {
    language = t("fr", "en");
    storage.set("language", language);
  }

  async function api(action, code, { data, ticket, retries = 0, endpoint = "/api/room", restore = false } = {}) {
    const header = {};
    if (data !== undefined) header["Content-Type"] = "application/json";
    if (ticket) header.Authorization = "Bearer " + ticket;
    for (let attempt = 0; ; attempt++) {
      let failure = "network";
      try {
        const url = new URL(endpoint, location.origin);
        url.searchParams.set("action", action);
        if (code) url.searchParams.set("code", code);
        if (restore) url.searchParams.set("restore", "1");
        const response = await fetch(url, {
          method: data === undefined ? "GET" : "POST", headers: header,
          cache: "no-store", body: data === undefined ? undefined : JSON.stringify(data),
          signal: AbortSignal.timeout?.(18000),
        });
        const result = await response.json();
        if (response.ok) return result;
        failure = result.error ?? "network";
      } catch { /* A network error can be retried for idempotent requests. */ }
      if (attempt >= retries || !["network", "try_again"].includes(failure)) throw new Error(failure);
      await pause(450 + Math.random() * 600);
    }
  }

  function message(error) {
    const messages = {
      invalid_code: t("Enter the six-character room code.", "Saisissez le code à six caractères."),
      room_missing: t("Room not found. Check the code.", "Salle introuvable. Vérifiez le code."),
      room_closed: t("The host ended this session.", "L’animateur a clôturé cette session."),
      room_full: t("This session is full.", "Cette session est complète."),
      host_only: t("Open this dashboard in the browser that created the room.", "Ouvrez ce tableau de bord dans le navigateur qui a créé la salle."),
      player_missing: t("Join this room again.", "Rejoignez à nouveau cette salle."),
      try_again: t("The room is busy. Please try again.", "La salle est occupée. Réessayez dans un instant."),
      invalid_input: t("Check the information and try again.", "Vérifiez les informations et réessayez."),
    };
    return messages[error] ?? t("Connection lost. Try again.", "Connexion interrompue. Réessayez.");
  }

  return { root, storage, t, local, h, roomCode, validCode, joinURL, hostURL, apiURL, frame, switchLanguage, api, message, choiceText, withScore };
})();
