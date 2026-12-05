import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createRoomHandler } from "../lib/rooms.mjs";

const base = "https://classroom.example";

function testRoom() {
  const records = new Map();
  let writes = 0;
  const handle = createRoomHandler({
    storage: {
      async read(code) {
        return structuredClone(records.get(code) ?? null);
      },
      async write(code, room, version) {
        const current = records.get(code)?.version ?? null;
        if (current !== version) return false;
        records.set(code, { room: structuredClone(room), version: String(++writes) });
        return true;
      },
    },
    renderQR: async (url) => "<svg>" + url + "</svg>",
  });

  async function request(action, { code, data, ticket, cookie, origin } = {}) {
    const url = new URL("/api/room", base);
    url.searchParams.set("action", action);
    if (code) url.searchParams.set("code", code);
    return handle(new Request(url, {
      method: data === undefined ? "GET" : "POST",
      body: data === undefined ? undefined : JSON.stringify(data),
      headers: {
        ...(ticket && { Authorization: "Bearer " + ticket }),
        ...(cookie && { Cookie: cookie }),
        ...(origin && { Origin: origin }),
      },
    }));
  }

  async function create(rounds = 2) {
    const response = await request("create", { data: { title: "Workshop", rounds } });
    assert.equal(response.status, 201);
    const host = response.headers.get("Set-Cookie");
    assert.match(host, /HttpOnly; SameSite=Strict/);
    return { ...(await response.json()), cookie: host.split(";")[0] };
  }

  return { request, create, writes: () => writes };
}

test("room invite is public to players, dashboard and close stay with the host", async () => {
  const { request, create } = testRoom();
  const { code, cookie } = await create();
  const ticket = randomUUID();
  const join = await request("join", { code, ticket, data: { nickname: "Nova" } });
  assert.equal(join.status, 200);
  const player = await join.json();
  assert.equal(player.result, null);
  assert.equal(player.vacancy.candidates.length, 2);
  assert.ok(player.vacancy.candidates.every((candidate) => !("expected" in candidate) && !("consequences" in candidate)));
  assert.equal((await request("dashboard", { code, ticket })).status, 403);
  assert.equal((await request("close", { code, ticket, data: {} })).status, 403);
  assert.equal((await request("close", { code, cookie, origin: "https://elsewhere.example", data: {} })).status, 403);
  const qr = await request("qr", { code, cookie });
  assert.equal(qr.headers.get("Content-Type"), "image/svg+xml");
  assert.equal(await qr.text(), "<svg>" + base + "/join.html?room=" + code + "</svg>");
  const snapshot = await (await request("dashboard", { code, cookie })).json();
  assert.equal(snapshot.joined, 1);
  assert.equal(snapshot.finished, 0);
  assert.deepEqual(snapshot.players, [{ id: 1, nickname: "Nova", score: null }]);
  const closed = await request("close", { code, cookie, data: {} });
  assert.equal((await closed.json()).status, "closed");
  assert.equal((await request("join", { code, ticket: randomUUID(), data: {} })).status, 409);
  assert.equal((await request("submit", { code, ticket, data: { choices: ["shortlist", "pass"] } })).status, 409);
});

test("concurrent joins keep every player and score submissions only once", async () => {
  const { request, create, writes } = testRoom();
  const { code, cookie } = await create();
  const tickets = Array.from({ length: 8 }, () => randomUUID());
  const join = (ticket) => request("join", { code, ticket, data: { nickname: "Player" } });
  const responses = await Promise.all([...tickets, tickets[0]].map(join));
  assert.ok(responses.every((response) => response.status === 200));
  assert.equal(writes(), 9);
  const score = await request("submit", { code, ticket: tickets[0], data: { choices: ["shortlist", "pass"], score: 999 } });
  const original = (await score.json()).result;
  assert.equal(original.score, 200);
  assert.match(original.rounds[0].consequence[0], /candidate/);
  const repeat = await request("submit", { code, ticket: tickets[0], data: { choices: ["pass", "shortlist"] } });
  assert.deepEqual((await repeat.json()).result, original);
  assert.equal(writes(), 10);
  const report = await (await request("dashboard", { code, cookie })).json();
  assert.equal(report.joined, 8);
  assert.equal(report.finished, 1);
  assert.equal(report.average, 200);
  assert.equal(report.rounds[0].shortlisted, 1);
  assert.equal(report.rounds[1].passed, 1);
  assert.equal(new Set(report.players.map((player) => player.id)).size, 8);
});
