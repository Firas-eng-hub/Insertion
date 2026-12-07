// Local preview without Vercel: serves the static files and /api/score
// (in-memory storage unless the Upstash variables are set).
//   RESET_KEY=test node scripts/dev.mjs   →  http://localhost:3000
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import handler from '../api/score.js';
import gameHandler from '../api/game.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT) || 3000;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg' };

http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (path === '/api/score' || path === '/api/game') {
    const h = path === '/api/game' ? gameHandler : handler;
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    return h(req, res);
  }
  let file = path === '/' ? 'index.html' : path.slice(1);
  if (!extname(file)) file += '.html';
  file = normalize(file);
  if (file.startsWith('..') || file.startsWith('api') || file.startsWith('scripts')) { res.statusCode = 404; return res.end('Not found'); }
  try {
    const data = await readFile(join(root, file));
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.end(data);
  } catch { res.statusCode = 404; res.end('Not found'); }
}).listen(port, () => console.log(`Get Hired → http://localhost:${port}  (board: /board)`));
