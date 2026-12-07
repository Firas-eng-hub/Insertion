// Final scores.
// GET  /api/score            → finished players, sorted (best score first, then fastest)
// POST /api/score            → { id, name, avatar, score, timeMs, best } saves a player's FIRST finished attempt
// POST /api/score?reset=KEY  → clears everything and reopens the waiting room (KEY must equal RESET_KEY)
import {
  KEYS, redis, getState, setState, getPlayer, putPlayer, allPlayers, newPlayer, publicPlayer, counts,
  cleanName, validId, validScore, readBody, newRound, resultFor, MAX_TIME, validWord,
} from './_store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET') {
      const players = (await allPlayers()).filter((p) => p.done);
      return res.status(200).json({ players: players.map(publicPlayer), counts: counts(players), total: players.length });
    }

    if (req.method === 'POST' && url.searchParams.has('reset')) {
      if (!process.env.RESET_KEY || url.searchParams.get('reset') !== process.env.RESET_KEY) {
        return res.status(403).json({ error: 'Wrong reset key' });
      }
      await redis('DEL', KEYS.players);
      await setState({ phase: 'open', round: newRound(), at: Date.now() });
      return res.status(200).json({ ok: true, reset: true });
    }

    if (req.method === 'POST') {
      let body;
      try { body = await readBody(req); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }
      const score = Number(body.score), timeMs = Math.round(Number(body.timeMs));
      if (!validId(body.id)) return res.status(400).json({ error: 'Invalid id' });
      if (!cleanName(body.name)) return res.status(400).json({ error: 'Name required' });
      if (!validScore(score)) return res.status(400).json({ error: 'Invalid score' });
      if (!Number.isFinite(timeMs) || timeMs < 0 || timeMs > MAX_TIME + 5000) return res.status(400).json({ error: 'Invalid time' });

      // A score only counts for the game the host started ('ended' too: the host can stop a game mid-way).
      const state = await getState();
      if (!['playing', 'ended'].includes(state.phase) || (body.round && body.round !== state.round)) return res.status(409).json({ error: 'Not playing', state });
      const player = (await getPlayer(body.id)) || newPlayer(body);
      if (player.done) return res.status(200).json({ ok: true, saved: false, note: 'Only the first attempt counts' });
      Object.assign(player, {
        score, step: 9, timeMs: Math.min(timeMs, MAX_TIME), done: true,
        result: resultFor(score), // computed here, never trusted from the client
        best: Math.max(player.best || 0, Math.min(9, Number(body.best) | 0)), streak: 0, at: Date.now(),
      });
      if (Array.isArray(body.words)) player.words = [...new Set([...(player.words || []), ...body.words.filter(validWord)])].slice(0, 9);
      await putPlayer(player);
      return res.status(201).json({ ok: true, saved: true, player: publicPlayer(player) });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
