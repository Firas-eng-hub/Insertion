// Game flow shared by the phones and the PC dashboard.
//
// GET  /api/game?lite=1&id=ID  → { state, count, here }  (phones in the waiting room; here=false once removed)
// GET  /api/game?words=1 → { state, words }  (crossword ids the whole class has cracked; phones on the result screen)
// GET  /api/game         → { state, players, counts, storage, reacts }  (dashboard; storage 'memory' = no database connected)
// POST /api/game  { action:'join', id, name, avatar }
// POST /api/game  { action:'progress', id, name, avatar, score, step, timeMs, streak, best, last, word? }  (word = crossword id solved)
// POST /api/game  { action:'squeeze', id, n }  waiting-room stress ball counter (just for fun, shown on the dashboard)
// POST /api/game  { action:'word', id, word }   bonus word after the game: no points, fills the class crossword
// POST /api/game  { action:'react', id, name, avatar, e, n }  emoji reaction (n taps, 1–5) floated on the big screen
// POST /api/game  { action:'check'|'lobby'|'start'|'end'|'open', key }   (host only, key = RESET_KEY)
// POST /api/game  { action:'kick', key, id }                               (host only: remove a player)
//
// Phases: open → lobby → playing → ended. Phones only start while the phase is 'playing' (the host pressed Start);
// in every other phase they wait in the waiting room.
import {
  KEYS, REACTS, AVATARS, redis, getState, setState, getPlayer, putPlayer, allPlayers, newPlayer, publicPlayer, counts,
  cleanName, validId, validScore, readBody, newRound, MAX_TIME, validWord, pipeline, parseState, usingMemory,
} from './_store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET') {
      if (url.searchParams.has('lite')) {
        // Waiting-room poll: state + count (+ "am I still here?") in a single Redis round-trip.
        const id = url.searchParams.get('id');
        const cmds = [['GET', KEYS.state], ['HLEN', KEYS.players]];
        if (validId(id)) cmds.push(['HEXISTS', KEYS.players, id]);
        const [raw, count, here] = await pipeline(cmds);
        return res.status(200).json({ state: parseState(raw), count, ...(here === undefined ? {} : { here: here === 1 }) });
      }
      const words = url.searchParams.has('words');
      const [state, players, rawReacts] = await Promise.all([getState(), allPlayers(), words ? [] : redis('LRANGE', KEYS.reacts, 0, -1)]);
      if (words) return res.status(200).json({ state, words: [...new Set(players.flatMap((p) => p.words || []))] });
      const reacts = [];
      for (const r of rawReacts || []) { try { reacts.push(JSON.parse(r)); } catch {} }
      return res.status(200).json({
        state, players: players.map(publicPlayer), counts: counts(players), total: players.length,
        storage: usingMemory ? 'memory' : 'redis', reacts,
      });
    }

    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Method not allowed' }); }

    let body;
    try { body = await readBody(req); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }
    const { action } = body;

    if (['check', 'lobby', 'start', 'end', 'open', 'kick'].includes(action)) {
      if (!process.env.RESET_KEY || body.key !== process.env.RESET_KEY) return res.status(403).json({ error: 'Wrong host key' });
      const state = await getState();
      if (action === 'check') return res.status(200).json({ ok: true, state, storage: usingMemory ? 'memory' : 'redis' });
      if (action === 'kick') {
        if (!validId(body.id)) return res.status(400).json({ error: 'Invalid id' });
        await redis('HDEL', KEYS.players, body.id);
        return res.status(200).json({ ok: true });
      }
      if (action === 'lobby' || action === 'open') {
        // From 'open' the players are phones already waiting: keep them. Otherwise it's a new game: clear the board.
        if (action === 'lobby' && state.phase === 'open') {
          for (const p of await allPlayers()) if (p.step > 0 || p.done) await redis('HDEL', KEYS.players, p.id);   // leftovers from free play
        } else await redis('DEL', KEYS.players);
        await redis('DEL', KEYS.reacts);
        const next = { phase: action, round: newRound(), at: Date.now() };
        await setState(next);
        return res.status(200).json({ ok: true, state: next });
      }
      const next = { ...state, phase: action === 'start' ? 'playing' : 'ended', [action === 'start' ? 'startedAt' : 'endedAt']: Date.now() };
      await setState(next);
      return res.status(200).json({ ok: true, state: next });
    }

    if (!validId(body.id)) return res.status(400).json({ error: 'Invalid id' });

    if (action === 'join') {
      if (!cleanName(body.name)) return res.status(400).json({ error: 'Name required' });
      const state = await getState();
      let player = await getPlayer(body.id);
      if (!player) { player = newPlayer(body); await putPlayer(player); }
      return res.status(200).json({ state, player: publicPlayer(player) });
    }

    if (action === 'progress') {
      const score = Number(body.score), step = Number(body.step), timeMs = Math.round(Number(body.timeMs));
      if (!validScore(score) || !Number.isInteger(step) || step < 1 || step > 9 || score > step * 10) return res.status(400).json({ error: 'Invalid progress' });
      // Only while the host's game is running, and only for that game: a phone still playing an old round
      // (or an old cached page) can never put anyone on the board before the host presses Start.
      const state = await getState();
      if (state.phase !== 'playing' || (body.round && body.round !== state.round)) return res.status(409).json({ error: 'Not playing', state });
      let player = await getPlayer(body.id);
      if (!player) { if (!cleanName(body.name)) return res.status(400).json({ error: 'Name required' }); player = newPlayer(body); }
      if (player.done || step <= player.step) return res.status(200).json({ ok: true, ignored: true });
      Object.assign(player, {
        score, step,
        timeMs: Number.isFinite(timeMs) ? Math.min(Math.max(timeMs, 0), MAX_TIME) : player.timeMs,
        streak: Math.max(0, Math.min(9, Number(body.streak) | 0)),
        best: Math.max(player.best, Math.min(9, Number(body.best) | 0)),
        last: [0, 5, 10].includes(Number(body.last)) ? Number(body.last) : null,
      });
      if (validWord(body.word)) player.words = [...new Set([...(player.words || []), body.word])];
      await putPlayer(player);
      return res.status(200).json({ ok: true });
    }

    if (action === 'squeeze') {
      const n = Math.min(9999, Math.max(0, Number(body.n) | 0));
      const player = await getPlayer(body.id);
      if (!player || player.step > 0 || n <= (player.squeeze || 0)) return res.status(200).json({ ok: true, ignored: true });
      player.squeeze = n;
      await putPlayer(player);
      return res.status(200).json({ ok: true });
    }

    if (action === 'react') {
      // Phones batch taps (one call every 3 s at most); only the last 30 are kept for the big screen.
      const name = cleanName(body.name);
      if (!REACTS.includes(body.e) || !name) return res.status(400).json({ error: 'Invalid reaction' });
      const r = { k: newRound(), a: AVATARS.includes(body.avatar) ? body.avatar : 'a1', nm: name,
        e: body.e, n: Math.min(5, Math.max(1, Number(body.n) | 0)), t: Date.now() };
      await pipeline([['RPUSH', KEYS.reacts, JSON.stringify(r)], ['LTRIM', KEYS.reacts, -30, -1]]);
      return res.status(200).json({ ok: true });
    }

    if (action === 'word') {
      // Only for a player who already exists (joined or finished): never creates one, never touches the score.
      if (!validWord(body.word)) return res.status(400).json({ error: 'Invalid word' });
      const player = await getPlayer(body.id);
      if (!player) return res.status(200).json({ ok: true, ignored: true });
      if (!(player.words || []).includes(body.word)) {
        player.words = [...(player.words || []), body.word];
        player.bonus = [...new Set([...(player.bonus || []), body.word])];
        await putPlayer(player);
      }
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Unknown action' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
