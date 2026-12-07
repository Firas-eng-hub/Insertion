// GET  /api/score            → all scores, sorted (best score first, then fastest time)
// POST /api/score            → { id, name, avatar, score, timeMs } saves a player's FIRST attempt
// POST /api/score?reset=KEY  → clears the board (KEY must equal the RESET_KEY env variable)
//
// Storage: Upstash Redis over its REST API (no npm dependency).
// The Vercel Upstash integration sets KV_REST_API_URL / KV_REST_API_TOKEN
// (or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN). Without them the
// function falls back to in-memory storage, which is only good for local testing.

const KEY = 'gethired:scores';
const AVATARS = ['🧑', '👩', '👨', '🧕', '👱‍♀️', '🧔'];
const MAX_TIME = 9 * 20000;

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

const memory = (globalThis.__getHiredMemory ||= new Map());

async function redis(command) {
  const r = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const data = await r.json();
  if (!r.ok || data.error) throw new Error(data.error || `Redis HTTP ${r.status}`);
  return data.result;
}

const store = REDIS_URL && REDIS_TOKEN
  ? {
      // HSETNX keeps only the first attempt for a given player id.
      add: async (id, value) => (await redis(['HSETNX', KEY, id, value])) === 1,
      all: async () => {
        const flat = (await redis(['HGETALL', KEY])) || [];
        const out = [];
        for (let i = 1; i < flat.length; i += 2) out.push(flat[i]);
        return out;
      },
      clear: () => redis(['DEL', KEY]),
    }
  : {
      add: async (id, value) => (memory.has(id) ? false : (memory.set(id, value), true)),
      all: async () => [...memory.values()],
      clear: async () => memory.clear(),
    };

export function resultFor(score) {
  if (score >= 75) return 'HIRED';
  if (score >= 50) return 'WAITLISTED';
  return 'REJECTED';
}

function cleanName(name) {
  return String(name ?? '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw || '{}');
}

async function listScores() {
  const players = (await store.all())
    .map((v) => { try { return JSON.parse(v); } catch { return null; } })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.timeMs - b.timeMs || a.at - b.at);
  const counts = { HIRED: 0, WAITLISTED: 0, REJECTED: 0 };
  for (const p of players) counts[p.result] = (counts[p.result] || 0) + 1;
  return { players, counts, total: players.length };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET') {
      return res.status(200).json(await listScores());
    }

    if (req.method === 'POST' && url.searchParams.has('reset')) {
      const key = url.searchParams.get('reset');
      if (!process.env.RESET_KEY || key !== process.env.RESET_KEY) {
        return res.status(403).json({ error: 'Wrong reset key' });
      }
      await store.clear();
      return res.status(200).json({ ok: true, reset: true });
    }

    if (req.method === 'POST') {
      let body;
      try { body = await readBody(req); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }

      const id = String(body.id ?? '');
      const name = cleanName(body.name);
      const score = Number(body.score);
      const timeMs = Math.round(Number(body.timeMs));

      if (!/^[a-z0-9-]{8,40}$/i.test(id)) return res.status(400).json({ error: 'Invalid id' });
      if (!name) return res.status(400).json({ error: 'Name required' });
      if (!Number.isInteger(score) || score < 0 || score > 90 || score % 5) {
        return res.status(400).json({ error: 'Invalid score' });
      }
      if (!Number.isFinite(timeMs) || timeMs < 0 || timeMs > MAX_TIME + 5000) {
        return res.status(400).json({ error: 'Invalid time' });
      }

      const player = {
        id,
        name,
        avatar: AVATARS.includes(body.avatar) ? body.avatar : '🧑',
        score,
        timeMs: Math.min(timeMs, MAX_TIME),
        result: resultFor(score), // computed here, never trusted from the client
        at: Date.now(),
      };
      const saved = await store.add(id, JSON.stringify(player));
      return res.status(saved ? 201 : 200).json(saved ? { ok: true, saved, player } : { ok: true, saved, note: 'Only the first attempt counts' });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
