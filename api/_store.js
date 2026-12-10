// Shared storage for the API routes (files starting with "_" are not deployed as routes).
// Upstash Redis over REST when the Vercel integration variables exist, otherwise in-memory (local dev only).

export const KEYS = { state: 'gethired:state', players: 'gethired:players', reacts: 'gethired:reacts' };
// Emoji reactions the phones can send to the big screen.
export const REACTS = ['😂', '🔥', '👏', '😱', '💪', '❤️'];
export const AVATARS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'];
const LEGACY_AVATARS = { '🧑': 'a1', '👩': 'a2', '👨': 'a3', '🧕': 'a4', '👱‍♀️': 'a5', '🧔': 'a6' };
// Sum of the per-question timers (QCM/pack/bin/spot 20 s, order 25 s, word tiles 30 s): 215 s.
export const MAX_TIME = 215000;
// Crossword word ids that a word-tile question can award.
export const validWord = (w) => typeof w === 'string' && /^w[1-9]$/.test(w);

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
// true when no Upstash database is connected: fine on your laptop, NOT on Vercel (each server instance would keep its own players).
export const usingMemory = !URL_ || !TOKEN;
const mem = (globalThis.__getHiredMem ||= { kv: new Map(), h: new Map(), l: new Map() });

function memCmd([op, key, ...a]) {
  const hash = () => { if (!mem.h.has(key)) mem.h.set(key, new Map()); return mem.h.get(key); };
  const list = () => { if (!mem.l.has(key)) mem.l.set(key, []); return mem.l.get(key); };
  const range = (l, a0, b0) => { const n = l.length, a = a0 < 0 ? n + a0 : a0, b = b0 < 0 ? n + b0 : b0; return l.slice(Math.max(0, a), b + 1); };
  switch (op) {
    case 'GET': return mem.kv.get(key) ?? null;
    case 'SET': mem.kv.set(key, a[0]); return 'OK';
    case 'DEL': return (mem.kv.delete(key) ? 1 : 0) + (mem.h.delete(key) ? 1 : 0) + (mem.l.delete(key) ? 1 : 0);
    case 'RPUSH': return list().push(...a);
    case 'LTRIM': mem.l.set(key, range(list(), Number(a[0]), Number(a[1]))); return 'OK';
    case 'LRANGE': return range(list(), Number(a[0]), Number(a[1]));
    case 'HGET': return hash().get(a[0]) ?? null;
    case 'HSET': hash().set(a[0], a[1]); return 1;
    case 'HSETNX': if (hash().has(a[0])) return 0; hash().set(a[0], a[1]); return 1;
    case 'HLEN': return hash().size;
    case 'HDEL': return hash().delete(a[0]) ? 1 : 0;
    case 'HEXISTS': return hash().has(a[0]) ? 1 : 0;
    case 'HGETALL': return [...hash()].flat();
    default: throw new Error('Unsupported ' + op);
  }
}

export async function redis(...command) {
  if (!URL_ || !TOKEN) return memCmd(command);
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const data = await r.json();
  if (!r.ok || data.error) throw new Error(data.error || `Redis HTTP ${r.status}`);
  return data.result;
}

// Several commands in ONE HTTP round-trip (Upstash REST /pipeline). Returns the results in order.
export async function pipeline(commands) {
  if (!URL_ || !TOKEN) return commands.map(memCmd);
  const r = await fetch(URL_.replace(/\/$/, '') + '/pipeline', {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  const data = await r.json();
  if (!r.ok || !Array.isArray(data)) throw new Error(data?.error || `Redis HTTP ${r.status}`);
  return data.map((d) => { if (d.error) throw new Error(d.error); return d.result; });
}

export const parseState = (raw) => { try { return raw ? JSON.parse(raw) : DEFAULT_STATE; } catch { return DEFAULT_STATE; } };
export const DEFAULT_STATE = { phase: 'open', round: 'default' };
export async function getState() {
  return parseState(await redis('GET', KEYS.state));
}
export const setState = (s) => redis('SET', KEYS.state, JSON.stringify(s));

export async function getPlayer(id) {
  const raw = await redis('HGET', KEYS.players, id);
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}
export const putPlayer = (p) => redis('HSET', KEYS.players, p.id, JSON.stringify(p));

export async function allPlayers() {
  const flat = (await redis('HGETALL', KEYS.players)) || [];
  const out = [];
  for (let i = 1; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch {} }
  return out.sort((a, b) => b.score - a.score || a.timeMs - b.timeMs || a.joinedAt - b.joinedAt);
}

export function resultFor(score) {
  if (score >= 75) return 'HIRED';
  if (score >= 50) return 'WAITLISTED';
  return 'REJECTED';
}

export function cleanName(name) {
  return String(name ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}
export const validId = (id) => /^[a-z0-9-]{8,40}$/i.test(String(id ?? ''));
export const validScore = (s) => Number.isInteger(s) && s >= 0 && s <= 90 && s % 5 === 0;

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw || '{}');
}

export const newRound = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function newPlayer({ id, name, avatar }) {
  return {
    id, name: cleanName(name), avatar: AVATARS.includes(avatar) ? avatar : LEGACY_AVATARS[avatar] || 'a1',
    score: 0, step: 0, timeMs: 0, streak: 0, best: 0, last: null,
    done: false, result: null, joinedAt: Date.now(), at: null, words: [], squeeze: 0,
  };
}

// Public view: no internal fields beyond what the screens need.
export const publicPlayer = ({ id, name, avatar, score, step, timeMs, streak, best, last, done, result, joinedAt, words, bonus, squeeze }) =>
  ({ id, name, avatar, score, step, timeMs, streak, best, last, done, result, joinedAt, words: words || [], bonus: bonus || [], squeeze: squeeze || 0 });

export function counts(players) {
  const c = { HIRED: 0, WAITLISTED: 0, REJECTED: 0 };
  for (const p of players) if (p.done && p.result) c[p.result]++;
  return c;
}
