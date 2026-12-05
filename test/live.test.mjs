import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createLiveHandler } from "../lib/live.mjs";

function setup() {
  const records = new Map();
  let currentTime = 1000;
  let writes = 0;
  const handle = createLiveHandler({
    now: () => currentTime,
    renderQR: async (url) => "<svg>" + url + "</svg>",
    store: {
      async keys(prefix) {
        return [...records.keys()].filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
      },
      async read(key) { return structuredClone(records.get(key) ?? null); },
      async write(key, data, version = null) {
        if ((records.get(key)?.version ?? null) !== version) return false;
        records.set(key, { data: structuredClone(data), version: String(++writes) });
        return true;
      },
    },
  });
  const origin = "https://classroom.example";
  async function req(action, { code, cookie, body, ticket, restore } = {}) {
    const url = new URL("/api/live", origin);
    url.searchParams.set("action", action);
    if (code) url.searchParams.set("code", code);
    if (restore) url.searchParams.set("restore", "1");
    const headers = {};
    if (ticket) headers.Authorization = "Bearer " + ticket;
    if (cookie) headers.Cookie = cookie;
    const response = await handle(new Request(url, { method: body === undefined ? "GET" : "POST", body: body === undefined ? undefined : JSON.stringify(body), headers }));
    const result = response.headers.get("Content-Type")?.startsWith("application/json") ? await response.json() : await response.text();
    return { response, result, status: response.status };
  }
  async function create() {
    const { response, result, status } = await req("create", { body: { title: "Festival", seconds: 18 } });
    assert.equal(status, 201);
    const { code } = result;
    const cookie = response.headers.get("Set-Cookie").split(";")[0];
    return {
      code,
      host: (action, body) => req(action, { code, cookie, body }),
      player: (ticket, action, body, restore = false) => req(action, { code, ticket, body, restore }),
    };
  }
  return { req, create, setTime: (time) => { currentTime = time; } };
}

test("the owner starts each round and the reveal waits for votes or a deadline", async () => {
  const service = setup();
  const { code, host, player } = await service.create();
  const tickets = Array.from({ length: 4 }, () => randomUUID());
  assert.equal((await service.req("dashboard", { code, ticket: tickets[0] })).status, 403);
  assert.match((await host("qr")).result, /live-join\.html\?room=/);
  assert.equal((await host("advance", { phase: "lobby", index: -1 })).result.error, "no_players");
  await Promise.all(tickets.slice(0, 3).map((ticket) => player(ticket, "join", {})));
  assert.equal((await host("dashboard")).result.joined, 3);
  const start = (await host("advance", { phase: "lobby", index: -1 })).result;
  assert.equal(start.index, 0);
  assert.equal(start.eligible, 3);
  const late = (await player(tickets[3], "join", {})).result;
  assert.equal(late.canVote, false);
  assert.equal((await player(tickets[3], "vote", { index: 0, choice: "pass" })).result.error, "wait_next");
  assert.equal((await host("reveal", { index: 0, phase: "voting" })).result.error, "round_active");
  const vote = await player(tickets[0], "vote", { index: 0, choice: "pass" });
  assert.equal(vote.result.choice, "pass");
  const duplicate = await player(tickets[0], "vote", { index: 0, choice: "shortlist" });
  assert.equal(duplicate.result.choice, "pass");
  assert.equal((await player(tickets[0], "player", undefined, true)).result.myChoice, "pass");
  assert.ok(!("expected" in (await player(tickets[0], "player")).result.round));
  service.setTime(start.deadline);
  assert.equal((await player(tickets[1], "vote", { index: 0, choice: "pass" })).result.error, "voting_closed");
  service.setTime(start.deadline + 1000);
  assert.equal((await host("dashboard")).result.ready, true);
  const reveal = (await host("reveal", { phase: "voting", index: 0 })).result;
  assert.deepEqual(reveal.reveal.counts, { pass: 1, shortlist: 0 });
  assert.equal((await player(tickets[1], "player")).result.points, 0);
  const next = (await host("advance", { phase: "revealed", index: 0 })).result;
  assert.equal(next.eligible, 4);
  assert.equal((await player(tickets[3], "player")).result.canVote, true);
});

test("30 independent ballots settle together through the interview-slot finale", async () => {
  const { host, player } = await setup().create();
  const tickets = Array.from({ length: 30 }, () => randomUUID());
  const joined = await Promise.all(tickets.map((ticket, index) => player(ticket, "join", { nickname: "Guest " + index })));
  assert.ok(joined.every(({ status }) => status === 200));
  let next = (await host("advance", { phase: "lobby", index: -1 })).result;
  const expected = ["pass", "shortlist", "pass", "b"];
  for (let index = 0; index < 4; index++) {
    assert.equal(next.index, index);
    assert.equal(next.eligible, 30);
    assert.equal(next.round.cards.length, index === 3 ? 2 : 1);
    const legal = next.round.options.map((option) => option.value);
    const alternative = legal.find((value) => value !== expected[index]);
    const ballots = await Promise.all(tickets.map((ticket, playerIndex) => player(ticket, "vote", {
      index, choice: playerIndex < 4 ? expected[index] : alternative,
    })));
    assert.ok(ballots.every(({ status }) => status === 200));
    const live = (await host("dashboard")).result;
    assert.equal(live.received, 30);
    assert.equal(live.ready, true);
    const [reveal, secondReveal] = await Promise.all([
      host("reveal", { phase: "voting", index }), host("reveal", { phase: "voting", index }),
    ]);
    assert.equal(reveal.result.phase, "revealed");
    assert.deepEqual(reveal.result.reveal, secondReveal.result.reveal);
    assert.equal(reveal.result.reveal.counts[expected[index]], 4);
    assert.equal(reveal.result.reveal.counts[alternative], 26);
    next = (await host("advance", { phase: "revealed", index })).result;
  }
  assert.equal(next.phase, "finished");
  assert.equal(next.podium.length, 3);
  assert.ok(next.podium.every((row) => row.rank === 1 && row.score === 400));
  const own = (await player(tickets[0], "player")).result;
  assert.equal(own.score, 400);
  assert.equal(own.maxScore, 400);
  assert.ok(!("podium" in own));
});
