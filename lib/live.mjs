import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { ROLE, ROUNDS } from "./live-rounds.mjs";

const CODES = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;
const TICKET = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const HOST = /^[\w-]{43}$/;
const POINTS = 100;
const ROOM_LIFE = 24 * 60 * 60 * 1000;
const SETTLE_TIME = 1000;
const TOKEN_AGE = 172800;
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const json = (data, status = 200, extra = {}) => Response.json(data, { status, headers: { ...headers, ...extra } });
const checksum = (text) => createHash("sha256").update(text).digest("hex");
const directory = (code) => "live/v1/" + code;
const sessionPath = (code) => directory(code) + "/session";
const playersPath = (code) => directory(code) + "/players/";
const votesPath = (code, round) => directory(code) + "/votes/" + round + "/";
const hostCookie = (code) => "__Host-sth_live_" + code;

class LiveError extends Error {
  constructor(code, status) {
    super(code);
    this.status = status;
  }
}

function playerKey(request) {
  const ticket = request.headers.get("authorization")?.match(/^Bearer (.*)$/i)?.[1];
  if (!TICKET.test(ticket ?? "")) throw new LiveError("player_missing", 401);
  return checksum(ticket.toLowerCase());
}

function hostToken(request, code) {
  const prefix = hostCookie(code) + "=";
  const token = request.headers.get("cookie")?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(prefix))?.slice(prefix.length) ?? "";
  if (!HOST.test(token)) throw new LiveError("host_only", 403);
  return token;
}

function confirmHost(room, token) {
  if (!timingSafeEqual(Buffer.from(room.host), Buffer.from(checksum(token)))) throw new LiveError("host_only", 403);
}

async function requestBody(request) {
  const text = await request.text();
  if (text.length <= 2048) {
    try {
      const data = JSON.parse(text);
      if (data && typeof data === "object" && !Array.isArray(data)) return data;
    } catch { /* Invalid JSON uses the common input error. */ }
  }
  throw new LiveError("invalid_input", 400);
}

function name(input, max) {
  return typeof input === "string" ? input.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max) : "";
}

const defaultNickname = (key) => "Player " + key.slice(0, 4).toUpperCase();

function visibleRound(round) {
  const { cards, options, prompt } = round;
  return { cards, options, prompt };
}

function computedScores(room) {
  const scores = new Map();
  room.history.forEach((entry, index) => {
    const expected = room.rounds[index].expected;
    for (const key of entry.eligible) {
      scores.set(key, (scores.get(key) ?? 0) + (entry.ballots[key] === expected ? POINTS : 0));
    }
  });
  return scores;
}

export function createLiveHandler({ store, renderQR, now = Date.now }) {
  async function roomAt(code, forWrite) {
    const snapshot = await store.read(sessionPath(code), forWrite);
    if (!snapshot) throw new LiveError("room_missing", 404);
    if (snapshot.data.expiresAt <= now()) throw new LiveError("room_closed", 410);
    return snapshot;
  }

  async function userAt(code, key) {
    const user = (await store.read(playersPath(code) + key))?.data;
    if (!user) throw new LiveError("player_missing", 404);
    return user;
  }

  function view(room) {
    const round = room.rounds[room.index];
    const summary = { code: room.code, title: room.title, phase: room.phase, index: room.index, total: room.rounds.length, serverNow: now() };
    if (room.phase === "lobby") summary.role = room.role;
    if (room.phase === "voting") {
      Object.assign(summary, { round: visibleRound(round), deadline: room.deadline, role: room.role });
    }
    if (room.phase === "revealed") {
      const { counts } = room.history[room.index];
      const { headline, expected, explanation, options } = round;
      summary.reveal = { headline, expected, explanation, options, counts };
    }
    if (room.phase === "finished") summary.podium = room.podium;
    return summary;
  }

  async function selectableBallots(room) {
    const eligible = new Set(room.eligible);
    return (await store.keys(votesPath(room.code, room.index))).filter((key) => eligible.has(key));
  }

  async function adminView(room) {
    const summary = view(room);
    if (room.phase === "lobby") summary.joined = (await store.keys(playersPath(room.code))).length;
    if (room.phase === "voting") {
      const ballots = await selectableBallots(room);
      summary.eligible = room.eligible.length;
      summary.received = ballots.length;
      summary.ready = summary.received === summary.eligible || now() >= room.deadline + SETTLE_TIME;
    }
    if (room.phase === "revealed") {
      summary.eligible = room.history[room.index].eligible.length;
      summary.received = Object.keys(room.history[room.index].ballots).length;
    }
    return summary;
  }

  async function studentView(room, key, restore) {
    const summary = view(room);
    if (restore) summary.nickname = (await userAt(room.code, key)).nickname;
    if (room.phase === "voting") {
      summary.canVote = room.eligible.includes(key);
      if (restore && summary.canVote) {
        summary.myChoice = (await store.read(votesPath(room.code, room.index) + key))?.data.choice ?? null;
      }
    }
    if (room.phase === "revealed") {
      summary.myChoice = room.history[room.index].ballots[key] ?? null;
      summary.points = summary.myChoice === summary.reveal.expected ? POINTS : 0;
    }
    if (room.phase === "finished") {
      delete summary.podium;
      summary.score = computedScores(room).get(key) ?? 0;
      summary.maxScore = POINTS * room.rounds.length;
    }
    return summary;
  }

  async function create(input) {
    const title = name(input.title, 48) || "Swipe to Hire";
    const host = randomBytes(32).toString("base64url");
    const timing = input.seconds === 25 ? 25 : 18;
    const room = {
      title, host: checksum(host), rounds: ROUNDS, role: ROLE, timing, history: [],
      phase: "lobby", index: -1, code: "", expiresAt: now() + ROOM_LIFE,
    };
    for (let attempt = 0; attempt < 5; attempt++) {
      room.code = Array.from({ length: 6 }, () => CODES[randomInt(CODES.length)]).join("");
      if (await store.write(sessionPath(room.code), room)) {
        const cookie = hostCookie(room.code) + "=" + host + "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" + TOKEN_AGE;
        return json({ ...view(room), joined: 0 }, 201, { "Set-Cookie": cookie });
      }
    }
    throw new LiveError("try_again", 503);
  }

  async function join(request, room, key) {
    const input = await requestBody(request);
    const path = playersPath(room.code) + key;
    const existing = (await store.read(path))?.data;
    if (existing) return studentView(room, key, true);
    if (room.phase === "finished") throw new LiveError("room_closed", 409);
    const player = { nickname: name(input.nickname, 24) || defaultNickname(key) };
    await store.write(path, player);
    return studentView(room, key, true);
  }

  async function vote(request, room, key, receivedAt) {
    const input = await requestBody(request);
    if (!Number.isInteger(input.index) || input.index < 0 || input.index >= room.rounds.length) throw new LiveError("invalid_input", 400);
    if (room.index !== input.index || room.phase !== "voting") {
      const earlier = room.history[input.index]?.ballots[key];
      if (earlier) return { choice: earlier, index: input.index };
      throw new LiveError("voting_closed", 409);
    }
    if (!room.eligible.includes(key)) throw new LiveError("wait_next", 409);
    if (!room.rounds[room.index].options.some(({ value }) => value === input.choice)) throw new LiveError("invalid_input", 400);
    const path = votesPath(room.code, room.index) + key;
    if (receivedAt >= room.deadline || now() >= room.deadline + SETTLE_TIME) {
      const existing = (await store.read(path))?.data;
      if (existing) return { choice: existing.choice, index: room.index };
      throw new LiveError("voting_closed", 409);
    }
    const accepted = await store.write(path, { choice: input.choice, receivedAt });
    const choice = accepted ? input.choice : (await store.read(path))?.data.choice;
    if (!choice) throw new LiveError("try_again", 503);
    return { choice, index: room.index };
  }

  async function reveal(room) {
    const keys = await selectableBallots(room);
    if (keys.length < room.eligible.length && now() < room.deadline + SETTLE_TIME) throw new LiveError("round_active", 409);
    const prefix = votesPath(room.code, room.index);
    const options = room.rounds[room.index].options.map(({ value }) => value);
    const counts = Object.fromEntries(options.map((value) => [value, 0]));
    const ballots = {};
    for (let start = 0; start < keys.length; start += 12) {
      const batch = keys.slice(start, start + 12);
      const entries = await Promise.all(batch.map((key) => store.read(prefix + key)));
      entries.forEach((entry, offset) => {
        const vote = entry?.data;
        if (vote && vote.receivedAt < room.deadline && options.includes(vote.choice)) {
          ballots[batch[offset]] = vote.choice;
          counts[vote.choice] += 1;
        }
      });
    }
    room.history.push({ eligible: room.eligible, ballots, counts });
    room.phase = "revealed";
  }

  async function advance(room) {
    if (room.index + 1 === room.rounds.length) {
      const ranked = [...computedScores(room)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3);
      room.podium = await Promise.all(ranked.map(async ([key, score]) => ({
        rank: ranked.findIndex(([, other]) => other === score) + 1,
        nickname: (await store.read(playersPath(room.code) + key))?.data.nickname ?? defaultNickname(key), score,
      })));
      room.phase = "finished";
      return;
    }
    const selected = await store.keys(playersPath(room.code));
    if (!selected.length) throw new LiveError("no_players", 409);
    room.eligible = selected;
    room.index += 1;
    room.phase = "voting";
    const seconds = room.index + 1 === room.rounds.length ? room.timing + 7 : room.timing;
    room.deadline = now() + seconds * 1000;
  }

  async function update(request, code, action) {
    const token = hostToken(request, code);
    const input = await requestBody(request);
    const { data: room, version } = await roomAt(code, true);
    confirmHost(room, token);
    if (room.index !== input.index || room.phase !== input.phase) return adminView(room);
    if (action === "reveal" && room.phase === "voting") await reveal(room);
    else if (action === "advance" && (room.phase === "lobby" || room.phase === "revealed")) await advance(room);
    else throw new LiveError("invalid_input", 400);
    if (!await store.write(sessionPath(code), room, version)) return adminView((await roomAt(code)).data);
    return adminView(room);
  }

  return async function handle(request) {
    const receivedAt = now();
    const url = new URL(request.url);
    const action = url.searchParams.get("action");
    const code = url.searchParams.get("code");
    try {
      if (request.method === "POST") {
        const origin = request.headers.get("origin");
        if (origin && origin !== url.origin) throw new LiveError("host_only", 403);
        if (action === "create") return await create(await requestBody(request));
      }
      if (!CODE.test(code ?? "")) throw new LiveError("invalid_code", 400);
      if (request.method === "POST" && ["advance", "reveal"].includes(action)) return json(await update(request, code, action));
      if (request.method === "GET" && ["dashboard", "qr"].includes(action)) {
        const token = hostToken(request, code);
        const { data: room } = await roomAt(code);
        confirmHost(room, token);
        if (action === "dashboard") return json(await adminView(room));
        const urlToJoin = new URL("/live-join.html", url.origin);
        urlToJoin.searchParams.set("room", code);
        return new Response(await renderQR(urlToJoin.href), { headers: { ...headers, "Content-Type": "image/svg+xml" } });
      }
      const key = playerKey(request);
      const { data: room } = await roomAt(code);
      if (request.method === "GET" && action === "player") return json(await studentView(room, key, url.searchParams.get("restore") === "1"));
      if (request.method === "POST" && action === "join") return json(await join(request, room, key));
      if (request.method === "POST" && action === "vote") return json(await vote(request, room, key, receivedAt));
      throw new LiveError("unknown_action", 404);
    } catch (error) {
      if (error instanceof LiveError) return json({ error: error.message }, error.status);
      console.error("Live classroom request failed", { action, type: error.name });
      return json({ error: "try_again" }, 503);
    }
  };
}
