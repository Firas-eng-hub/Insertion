/* Get Hired: the class crossword.
   The 9 word-tile answers from the game, laid out as one crossword.
   Shared by the phone (word-tile questions + result card) and the dashboard (live grid + podium).
   Mystery phrase: a few circled cells, each in a different word, spell PHRASE once those words are solved.
   window.Crossword = { words, byId, layout, svg, clueList, phrase, mystery, phraseLetters } */
(function (root) {
  const WORDS = [
    { id:'w1', era:'past',    word:'HANDSHAKE',   clue:'A firm one opens every 1985 interview' },
    { id:'w2', era:'past',    word:'PUNCTUAL',    clue:'Arriving on time, every time' },
    { id:'w3', era:'past',    word:'CERTIFICATE', clue:'Paper proof of your qualifications' },
    { id:'w4', era:'present', word:'NETWORKING',  clue:'Building contacts who can help your career' },
    { id:'w5', era:'present', word:'PORTFOLIO',   clue:'A collection that shows your best work' },
    { id:'w6', era:'present', word:'FEEDBACK',    clue:'What to ask for after a "no"' },
    { id:'w7', era:'future',  word:'ADAPTABLE',   clue:'Able to change fast when the job changes' },
    { id:'w8', era:'future',  word:'UPSKILLING',  clue:'Learning new skills to stay in the game' },
    { id:'w9', era:'future',  word:'EMPATHY',     clue:'The human skill no robot can fake' },
  ];
  const PHRASE = 'CAREER';
  const byId = Object.fromEntries(WORDS.map(w => [w.id, w]));

  // Deterministic greedy layout: longest word first, then the placement with the most crossings
  // and the smallest bounding box. A word that cannot cross anything goes below the grid.
  let cache = null;
  function layout() {
    if (cache) return cache;
    const order = [...WORDS].sort((a, b) => b.word.length - a.word.length || a.id.localeCompare(b.id));
    const grid = new Map(), placed = [];
    const key = (r, c) => r + ',' + c;
    const put = (w, r, c, dir) => {
      placed.push({ ...w, r, c, dir });
      [...w.word].forEach((ch, i) => { const rr = dir === 'down' ? r + i : r, cc = dir === 'down' ? c : c + i, k = key(rr, cc);
        const cell = grid.get(k) || { ch, dirs:new Set() }; cell.dirs.add(dir); grid.set(k, cell); });
    };
    const bbox = () => { let r0 = 1e9, r1 = -1e9, c0 = 1e9, c1 = -1e9;
      for (const k of grid.keys()) { const [r, c] = k.split(',').map(Number); r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
      return { r0, r1, c0, c1 }; };
    const fits = (word, r, c, dir) => {
      const dr = dir === 'down' ? 1 : 0, dc = dir === 'down' ? 0 : 1;
      if (grid.has(key(r - dr, c - dc)) || grid.has(key(r + dr * word.length, c + dc * word.length))) return -1;
      let cross = 0;
      for (let i = 0; i < word.length; i++) {
        const rr = r + dr * i, cc = c + dc * i, cell = grid.get(key(rr, cc));
        if (cell) { if (cell.ch !== word[i] || cell.dirs.has(dir)) return -1; cross++; }
        else if (grid.has(key(rr + dc, cc + dr)) || grid.has(key(rr - dc, cc - dr))) return -1;   // no side-by-side letters
      }
      return cross;
    };
    put(order[0], 0, 0, 'across');
    for (const w of order.slice(1)) {
      let best = null;
      for (const [k, cell] of grid) {
        const [r, c] = k.split(',').map(Number), dir = cell.dirs.has('across') ? 'down' : 'across';
        if (cell.dirs.size > 1) continue;
        for (let i = 0; i < w.word.length; i++) {
          if (w.word[i] !== cell.ch) continue;
          const sr = dir === 'down' ? r - i : r, sc = dir === 'down' ? c : c - i, cross = fits(w.word, sr, sc, dir);
          if (cross < 1) continue;
          const b = bbox(), er = dir === 'down' ? sr + w.word.length - 1 : sr, ec = dir === 'down' ? sc : sc + w.word.length - 1;
          const h = Math.max(b.r1, er) - Math.min(b.r0, sr) + 1, wd = Math.max(b.c1, ec) - Math.min(b.c0, sc) + 1;
          const score = cross * 1000 - h * wd - Math.abs(h - wd) * 8;
          if (!best || score > best.score) best = { score, r:sr, c:sc, dir };
        }
      }
      if (best) put(w, best.r, best.c, best.dir);
      else { const b = bbox(); put(w, b.r1 + 2, b.c0, 'across'); }
    }
    const b = bbox();
    placed.forEach(p => { p.r -= b.r0; p.c -= b.c0; });
    // clue numbers in reading order
    const starts = [...new Set(placed.map(p => key(p.r, p.c)))].map(k => k.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    placed.forEach(p => { p.num = starts.findIndex(([r, c]) => r === p.r && c === p.c) + 1; });
    cache = { rows:b.r1 - b.r0 + 1, cols:b.c1 - b.c0 + 1, words:placed.sort((a, b) => a.num - b.num || (a.dir === 'across' ? -1 : 1)) };
    return cache;
  }

  /* The mystery cells, in phrase order: [{ r, c, ch, id, idx }].
     Deterministic: each letter comes from a different word, on a cell that is not a crossing,
     so every circled letter needs its own word to be cracked. */
  let mcache = null;
  function mystery() {
    if (mcache) return mcache;
    const L = layout(), count = new Map();
    const cellsOf = w => [...w.word].map((ch, i) => ({ r:w.dir === 'down' ? w.r + i : w.r, c:w.dir === 'down' ? w.c : w.c + i, ch, i, id:w.id, n:w.word.length }));
    L.words.forEach(w => cellsOf(w).forEach(x => count.set(x.r + ',' + x.c, (count.get(x.r + ',' + x.c) || 0) + 1)));
    // candidates per word: single-word cells, middle of the word first (looks nicer than the ends)
    const cand = L.words.map(w => cellsOf(w).filter(x => count.get(x.r + ',' + x.c) === 1)
      .sort((a, b) => Math.abs(a.i - (a.n - 1) / 2) - Math.abs(b.i - (b.n - 1) / 2)));
    // spread the letters across the eras: try words in an order that alternates past / present / future
    const order = [...cand.keys()].sort((a, b) => (L.words[a].id.slice(1) % 3) - (L.words[b].id.slice(1) % 3) || a - b);
    const used = new Set(), pick = [];
    const go = (k) => {
      if (k === PHRASE.length) return true;
      for (const wi of order) {
        if (used.has(wi)) continue;
        const x = cand[wi].find(x => x.ch === PHRASE[k]); if (!x) continue;
        used.add(wi); pick.push({ r:x.r, c:x.c, ch:x.ch, id:x.id, idx:k });
        if (go(k + 1)) return true;
        used.delete(wi); pick.pop();
      }
      return false;
    };
    mcache = go(0) ? pick : [];
    return mcache;
  }
  // Letters of the phrase the class has found so far: ['C', null, 'R', …]
  const phraseLetters = (solved) => mystery().map(m => solved.has(m.id) ? m.ch : null);

  /* SVG markup of the grid.
     opts.solved: Set of word ids to show letters for; opts.mine: Set of ids to highlight;
     opts.cell: cell size in px; opts.theme: { bg, line, ink, mine, num, empty, ring }
     opts.mystery: false to hide the circled mystery cells */
  function svg(opts = {}) {
    const L = layout(), s = opts.cell || 28, solved = opts.solved || new Set(), mine = opts.mine || new Set();
    const th = Object.assign({ bg:'#fff', line:'#111', ink:'#1b2a8a', mine:'#FFE58A', num:'#111', empty:'#fff', solvedBg:'#d9f7e3', ring:'#E8402F' }, opts.theme || {});
    const mys = opts.mystery === false ? new Map() : new Map(mystery().map(m => [m.r + ',' + m.c, m]));
    const cells = new Map();
    for (const w of L.words) [...w.word].forEach((ch, i) => {
      const r = w.dir === 'down' ? w.r + i : w.r, c = w.dir === 'down' ? w.c : w.c + i, k = r + ',' + c;
      const cell = cells.get(k) || { r, c, ch, ids:[] }; cell.ids.push(w.id); cells.set(k, cell);
    });
    const nums = new Map(L.words.map(w => [w.r + ',' + w.c, w.num]));
    let out = `<svg class="xw" viewBox="-2 -2 ${L.cols * s + 4} ${L.rows * s + 4}" width="${L.cols * s + 4}" height="${L.rows * s + 4}" role="img" aria-label="Class crossword">`;
    for (const [k, cl] of cells) {
      const show = cl.ids.some(id => solved.has(id)), isMine = cl.ids.some(id => mine.has(id)), x = cl.c * s, y = cl.r * s;
      const fill = isMine ? th.mine : show ? th.solvedBg : th.empty;
      const m = mys.get(k);
      out += `<g class="xc${show ? ' on' : ''}${m ? ' mys' : ''}" data-ids="${cl.ids.join(' ')}"${m ? ` data-m="${m.idx}"` : ''}><rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${fill}" stroke="${th.line}" stroke-width="${Math.max(1.5, s / 14)}"/>`;
      if (m) out += `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="${s * .4}" fill="none" stroke="${th.ring}" stroke-width="${Math.max(1.5, s / 10)}"/>`
        + `<text x="${x + s - 2}" y="${y + s - 2.5}" text-anchor="end" font-size="${s * .26}" font-weight="900" fill="${th.ring}" font-family="Inter,system-ui,sans-serif">${m.idx + 1}</text>`;
      if (nums.has(k)) out += `<text x="${x + 2.5}" y="${y + s * .3}" font-size="${s * .28}" font-weight="800" fill="${th.num}" font-family="Inter,system-ui,sans-serif">${nums.get(k)}</text>`;
      if (show) out += `<text class="xl" x="${x + s / 2}" y="${y + s * .74}" text-anchor="middle" font-size="${s * .6}" font-weight="900" fill="${th.ink}" font-family="'Bowlby One',Inter,sans-serif">${cl.ch}</text>`;
      out += '</g>';
    }
    return out + '</svg>';
  }

  // Numbered clues, e.g. [{ num:1, dir:'across', clue, word, id }]
  const clueList = () => layout().words.map(w => ({ num:w.num, dir:w.dir, clue:w.clue, word:w.word, id:w.id, len:w.word.length }));

  root.Crossword = { words:WORDS, byId, layout, svg, clueList, phrase:PHRASE, mystery, phraseLetters };
})(typeof window !== 'undefined' ? window : globalThis);
