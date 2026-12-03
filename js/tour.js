// Turnaj: liga (každý s každým) nebo pavouk (vyřazovací). Uloženo v localStorage.
const KEY = 'sipky.tour';
export const loadTour = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
export const saveTour = t => localStorage.setItem(KEY, JSON.stringify(t));
export const clearTour = () => localStorage.removeItem(KEY);

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// kruhová metoda: n hráčů -> kola, v každém kole hraje každý nejvýš jednou
function roundRobin(players, twice) {
  const p = players.slice(); if (p.length % 2) p.push(null);
  const n = p.length, out = [];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = p[i], b = p[n - 1 - i];
      if (a && b) out.push({ round: r + 1, a: r % 2 ? b : a, b: r % 2 ? a : b });
    }
    p.splice(1, 0, p.pop());
  }
  if (twice) { const k = out.length; for (let i = 0; i < k; i++) out.push({ round: out[i].round + n - 1, a: out[i].b, b: out[i].a }); }
  return out;
}

export function createTour({ name, kind, type, opts, players, twice = false }) {
  const t = { id: Date.now(), name: name || (kind === 'cup' ? 'Pavouk' : 'Liga'), kind, type, opts, players: players.slice(), matches: [], done: false, champion: null };
  if (kind === 'league') t.matches = roundRobin(shuffle(players), twice).map((m, i) => ({ id: i + 1, ...m, winner: null, legs: null }));
  else {
    let size = 2; while (size < players.length) size *= 2;
    const seeds = shuffle(players); while (seeds.length < size) seeds.push(null);
    // volno rozdělit rovnoměrně: dvojice (hráč, null)
    const pairs = []; const real = seeds.filter(Boolean), byes = size - real.length;
    for (let i = 0; i < size / 2; i++) pairs.push(i < byes ? [real.shift(), null] : [real.shift(), real.shift()]);
    t.matches = shuffle(pairs).map((pr, i) => ({ id: i + 1, round: 1, slot: i, a: pr[0], b: pr[1], winner: pr[1] ? null : pr[0], legs: null, bye: !pr[1] }));
    advanceCup(t);
  }
  saveTour(t);
  return t;
}
const cupRounds = t => { let size = 2; while (size < t.players.length) size *= 2; return Math.log2(size); };
export const roundName = (t, r) => {
  if (t.kind !== 'cup') return `${r}. kolo`;
  const left = cupRounds(t) - r;
  return left === 0 ? 'Finále' : left === 1 ? 'Semifinále' : left === 2 ? 'Čtvrtfinále' : `${r}. kolo`;
};
function advanceCup(t) {
  const R = cupRounds(t);
  for (let r = 1; r < R; r++) {
    const cur = t.matches.filter(m => m.round === r).sort((x, y) => x.slot - y.slot);
    for (let i = 0; i < cur.length; i += 2) {
      const slot = i / 2; let m = t.matches.find(x => x.round === r + 1 && x.slot === slot);
      if (!m) { m = { id: t.matches.length + 1, round: r + 1, slot, a: null, b: null, winner: null, legs: null }; t.matches.push(m); }
      if (!m.winner) { m.a = cur[i].winner || null; m.b = cur[i + 1] ? cur[i + 1].winner || null : null; }
    }
  }
  const fin = t.matches.find(m => m.round === R);
  if (fin && fin.winner) { t.done = true; t.champion = fin.winner; }
}
// výsledek zápasu z uložené hry
export function recordResult(t, mid, winner, legs) {
  const m = t.matches.find(x => x.id === mid); if (!m || !winner) return t;
  m.winner = winner; m.legs = legs || null;
  if (t.kind === 'cup') advanceCup(t);
  else if (t.matches.every(x => x.winner)) { t.done = true; t.champion = table(t)[0].name; }
  saveTour(t);
  return t;
}
export function table(t) {
  const row = Object.fromEntries(t.players.map(n => [n, { name: n, p: 0, w: 0, l: 0, lf: 0, la: 0, pts: 0 }]));
  for (const m of t.matches) if (m.winner && m.a && m.b) {
    const wn = m.winner, ls = m.winner === m.a ? m.b : m.a;
    row[wn].p++; row[ls].p++; row[wn].w++; row[ls].l++; row[wn].pts += 2;
    if (m.legs) { row[m.a].lf += m.legs[0]; row[m.a].la += m.legs[1]; row[m.b].lf += m.legs[1]; row[m.b].la += m.legs[0]; }
  }
  const h2h = (x, y) => { const m = t.matches.find(q => q.winner && ((q.a === x.name && q.b === y.name) || (q.a === y.name && q.b === x.name))); return m ? (m.winner === x.name ? -1 : 1) : 0; };
  return Object.values(row).sort((x, y) => y.pts - x.pts || (y.lf - y.la) - (x.lf - x.la) || h2h(x, y) || y.lf - x.lf);
}
export const nextMatch = t => t.matches.filter(m => !m.winner && m.a && m.b).sort((x, y) => x.round - y.round || x.id - y.id)[0] || null;

// sloučení turnaje od kamaráda: stejný turnaj -> doplnit chybějící výsledky; žádný/ukončený -> převzít
export function mergeTour(remote) {
  if (!remote || !remote.id || !Array.isArray(remote.matches)) return { changed: false };
  const t = loadTour();
  if (!t || (t.id !== remote.id && (t.done || remote.id > t.id && !t.matches.some(m => m.winner)))) {
    saveTour(remote); return { changed: true, adopted: true, t: remote };
  }
  if (t.id !== remote.id) return { changed: false, other: true };
  let changed = false;
  const todo = remote.matches.filter(m => m.winner).sort((a, b) => a.round - b.round || a.id - b.id);
  for (const rm of todo) {
    const lm = t.matches.find(m => m.id === rm.id);
    if (lm && !lm.winner && lm.a === rm.a && lm.b === rm.b) { recordResult(t, rm.id, rm.winner, rm.legs); changed = true; }
  }
  return { changed, t: loadTour() };
}
