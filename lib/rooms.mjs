import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import candidateData from "../swipe-to-hire/js/candidates.js";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;
const TICKET = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const HOST_SECRET = /^[\w-]{43}$/;
const MAX_PLAYERS = 80;
const ROOM_LIFETIME = 24 * 60 * 60 * 1000;
const POINTS = 100;
const scenario = candidateData.vacancies.frontend;
const publicProfile = ({ id, color, headline, summary, experience, skills, evidence, extra }) => ({
  id, color, headline, summary, experience, skills,
  evidence: Object.values(evidence).map(({ text }) => text), extra,
});
const hash = (value) => createHash("sha256").update(value).digest("hex");
const isChoice = (value) => value === "pass" || value === "shortlist";
const cookieName = (code) => "__Host-sth_" + code;
const status = (room) => room.closedAt ? "closed" : Date.now() >= room.expiresAt ? "expired" : "open";
const nickname = (value) => typeof value === "string" ? value.trim().slice(0, 24) : "";
const title = (value) => typeof value === "string" ? value.trim().slice(0, 48) : "";

class RoomError extends Error {
  constructor(code, statusCode) {
    super(code);
    this.statusCode = statusCode;
  }
}

function cookie(request, name) {
  const prefix = name + "=";
  return request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(prefix))?.slice(prefix.length) ?? "";
}

function hostSecret(request, code) {
  const token = cookie(request, cookieName(code));
  if (!HOST_SECRET.test(token)) throw new RoomError("host_only", 403);
  return token;
}

function verifyHost(room, token) {
  if (!timingSafeEqual(Buffer.from(room.hostHash), Buffer.from(hash(token)))) throw new RoomError("host_only", 403);
}

function playerKey(request) {
  const ticket = request.headers.get("authorization")?.match(/^Bearer (.*)$/i)?.[1];
  if (!TICKET.test(ticket ?? "")) throw new RoomError("player_only", 401);
  return hash(ticket.toLowerCase());
}

function requireOpen(room) {
  if (status(room) !== "open") throw new RoomError("room_closed", 409);
}

function requirePlayer(room, key) {
  const player = room.players[key];
  if (!player) throw new RoomError("player_missing", 404);
  return player;
}

function playerView(room, player) {
  const { vacancy, title, code } = room;
  const result = player.finishedAt ? {
    score: player.score,
    total: vacancy.candidates.length * POINTS,
    rounds: vacancy.candidates.map((candidate, index) => ({
      id: candidate.id, headline: candidate.headline, expected: candidate.expected,
      choice: player.choices[index], explanation: candidate.explanation,
      consequence: candidate.consequences[player.choices[index]],
    })),
  } : null;
  return {
    code, title, status: status(room), nickname: player.nickname, result,
    vacancy: {
      title: vacancy.title, company: vacancy.company, description: vacancy.description, essentials: vacancy.essentials,
      candidates: vacancy.candidates.map(publicProfile),
    },
  };
}

function dashboard(room) {
  const players = Object.values(room.players);
  const finished = players.filter((player) => player.finishedAt);
  return {
    code: room.code, title: room.title, status: status(room),
    joined: players.length, finished: finished.length,
    average: finished.length ? Math.round(finished.reduce((total, player) => total + player.score, 0) / finished.length) : null,
    maxScore: room.vacancy.candidates.length * POINTS,
    players: players.map(({ id, nickname, score }) => ({ id, nickname, score })),
    rounds: room.vacancy.candidates.map((candidate, index) => ({
      id: candidate.id, headline: candidate.headline, expected: candidate.expected,
      shortlisted: finished.filter((player) => player.choices[index] === "shortlist").length,
      passed: finished.filter((player) => player.choices[index] === "pass").length,
    })),
  };
}

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const reply = (data, statusCode = 200, extra = {}) =>
  Response.json(data, { status: statusCode, headers: { ...headers, ...extra } });

async function body(request) {
  const text = await request.text();
  if (text.length > 2048) throw new RoomError("invalid_input", 400);
  try {
    const value = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch { /* Invalid JSON is reported uniformly. */ }
  throw new RoomError("invalid_input", 400);
}

export function createRoomHandler({ storage, renderQR }) {
  async function read(code, forWrite = false) {
    const snapshot = await storage.read(code, forWrite);
    if (!snapshot) throw new RoomError("room_missing", 404);
    return snapshot;
  }

  async function change(code, apply) {
    for (let attempt = 0; attempt < 10; attempt++) {
      const { room, version } = await read(code, true);
      const { data, changed } = apply(room);
      if (!changed || await storage.write(code, room, version)) return data;
      await delay(randomInt(35, 85) * Math.min(1 + attempt, 5));
    }
    throw new RoomError("try_again", 503);
  }

  async function create(input) {
    const rounds = input.rounds;
    if (!candidateData.validateVacancy(scenario) || !Number.isInteger(rounds)
      || rounds < 1 || rounds > scenario.candidates.length) throw new RoomError("invalid_input", 400);
    const token = randomBytes(32).toString("base64url");
    const { candidates, ...vacancy } = scenario;
    const record = {
      title: title(input.title) || "Swipe to Hire", code: "", hostHash: hash(token),
      closedAt: null, expiresAt: Date.now() + ROOM_LIFETIME, players: {},
      vacancy: { ...vacancy, candidates: candidates.slice(0, rounds) },
    };
    for (let attempt = 0; attempt < 5; attempt++) {
      record.code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
      if (await storage.write(record.code, record, null)) {
        return reply(dashboard(record), 201, {
          "Set-Cookie": cookieName(record.code) + "=" + token + "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=172800",
        });
      }
    }
    throw new RoomError("try_again", 503);
  }

  async function join(request, code) {
    const key = playerKey(request);
    const data = await body(request);
    return change(code, (room) => {
      if (room.players[key]) return { changed: false, data: playerView(room, room.players[key]) };
      requireOpen(room);
      const count = Object.keys(room.players).length;
      if (count >= MAX_PLAYERS) throw new RoomError("room_full", 409);
      const player = { id: count + 1, nickname: nickname(data.nickname), score: null, finishedAt: null };
      room.players[key] = player;
      return { changed: true, data: playerView(room, player) };
    });
  }

  async function submit(request, code) {
    const key = playerKey(request);
    const data = await body(request);
    return change(code, (room) => {
      const player = requirePlayer(room, key);
      if (player.finishedAt) return { changed: false, data: playerView(room, player) };
      requireOpen(room);
      const { candidates } = room.vacancy;
      if (!Array.isArray(data.choices) || data.choices.length !== candidates.length || !data.choices.every(isChoice)) {
        throw new RoomError("invalid_input", 400);
      }
      player.choices = data.choices;
      player.score = candidates.reduce((sum, candidate, index) => sum + (candidate.expected === player.choices[index] ? POINTS : 0), 0);
      player.finishedAt = Date.now();
      return { changed: true, data: playerView(room, player) };
    });
  }

  return async function handle(request) {
    const url = new URL(request.url);
    const action = url.searchParams.get("action");
    const code = url.searchParams.get("code");
    try {
      if (request.method === "POST") {
        const origin = request.headers.get("origin");
        if (origin && url.origin !== origin) throw new RoomError("invalid_origin", 403);
        if (action === "create") return await create(await body(request));
      }
      if (!CODE.test(code ?? "")) throw new RoomError("invalid_code", 400);
      if (request.method === "GET") {
        if (action === "player") {
          const key = playerKey(request);
          const { room } = await read(code);
          return reply(playerView(room, requirePlayer(room, key)));
        }
        if (action === "dashboard" || action === "qr") {
          const token = hostSecret(request, code);
          const { room } = await read(code);
          verifyHost(room, token);
          if (action === "dashboard") return reply(dashboard(room));
          const joinUrl = new URL("/join.html", url.origin);
          joinUrl.searchParams.set("room", code);
          return new Response(await renderQR(joinUrl.href), { headers: { ...headers, "Content-Type": "image/svg+xml" } });
        }
      }
      if (request.method === "POST") {
        if (action === "join") return reply(await join(request, code));
        if (action === "submit") return reply(await submit(request, code));
        if (action === "close") {
          const token = hostSecret(request, code);
          const data = await change(code, (room) => {
            verifyHost(room, token);
            if (status(room) !== "open") return { changed: false, data: dashboard(room) };
            room.closedAt = Date.now();
            return { changed: true, data: dashboard(room) };
          });
          return reply(data);
        }
      }
      throw new RoomError("unknown_action", 404);
    } catch (error) {
      if (error instanceof RoomError) return reply({ error: error.message }, error.statusCode);
      console.error("Room storage request failed", { action, type: error.name });
      return reply({ error: "try_again" }, 503);
    }
  };
}
