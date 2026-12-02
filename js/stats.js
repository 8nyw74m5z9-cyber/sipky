import { GAMES, gameName } from './games.js';

const KEY = 'sipky.history';
export function loadHistory() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }
function saveHistory(h) {
  while (h.length) {
    try { localStorage.setItem(KEY, JSON.stringify(h)); return; } catch { h.shift(); }
  }
}

// souhrn jedné hry pro každého hráče
export function summarize(g) {
  const sums = {};
  g.players.forEach((p, i) => {
    const log = g.log.filter(e => e.p === i);
    const turns = g.turns.filter(t => t.p === i);
    const s = { darts: log.length, won: g.winner === i, targets: {} };
    for (const e of log) if (e.tgt) {
      const t = s.targets[e.tgt] || (s.targets[e.tgt] = [0, 0]);
      t[0]++; if (e.hit) t[1]++;
    }
    if (g.type === 'x01') {
      s.points = turns.reduce((a, t) => a + t.total, 0);
      s.tDarts = turns.reduce((a, t) => a + t.darts, 0);
      let f9p = 0, f9d = 0;
      const legs = [...new Set(turns.map(t => t.leg))];
      for (const L of legs) turns.filter(t => t.leg === L).slice(0, 3).forEach(t => { f9p += t.total; f9d += t.darts; });
      s.f9p = f9p; s.f9d = f9d;
      s.t100 = turns.filter(t => t.total >= 100 && t.total < 140).length;
      s.t140 = turns.filter(t => t.total >= 140 && t.total < 180).length;
      s.t180 = turns.filter(t => t.total === 180).length;
      s.hiTurn = Math.max(0, ...turns.map(t => t.total));
      s.hiCo = Math.max(0, ...turns.map(t => t.co));
      s.coAtt = log.filter(e => e.tgt).length; s.coHit = log.filter(e => e.tgt && e.hit).length;
      const won = turns.filter(t => t.co > 0).map(t => log.filter(e => e.leg === t.leg).length);
      s.bestLeg = won.length ? Math.min(...won) : null;
      s.legsWon = won.length;
    } else if (g.type === 'cricket') {
      s.marks = turns.reduce((a, t) => a + t.marks, 0); s.rounds = turns.length;
    } else if (g.type === 'atc' || g.type === 'doubles') {
      const p = g.players[i];
      s.finished = p.pos >= (g.opts.bull ? 21 : 20); s.score = p.darts;
      s.mode = g.opts.mode;
      if (g.opts.limit) { s.pct = true; s.score = p.darts ? Math.round(p.hits / p.darts * 100) : 0; }
    } else if (g.type === 'killer') {
      s.score = g.players[i].kills; // vzaté životy
    } else if (g.type === 'c121') {
      s.score = g.players[i].best; // nejvyšší zavřený cíl
    } else if (g.type === 'checkouts') {
      const p = g.players[i]; s.score = p.tries ? Math.round(p.hits / p.tries * 100) : 0; // úspěšnost %
    } else if (g.type === 'parchis') {
      s.score = g.players[i].kicks; // nejvíc vyhozených soupeřů
    } else {
      s.score = g.players[i].score;
    }
    s.heat = log.filter(e => e.x != null).map(e => [Math.round(e.x), Math.round(e.y)]);
    sums[p.name] = s;
  });
  return sums;
}

export function saveGame(g) {
  const h = loadHistory();
  h.push({
    id: g.started, date: Date.now(), type: g.type, title: gameName(g), opts: g.opts,
    players: g.players.map(p => p.name), winner: g.winner != null ? g.players[g.winner].name : null,
    sum: summarize(g),
  });
  if (h.length > 400) h.splice(0, h.length - 400);
  saveHistory(h);
}

export function removeRecord(id) { saveHistory(loadHistory().filter(r => r.id !== id)); }

export function knownPlayers() {
  const set = new Map();
  for (const r of loadHistory()) for (const n of r.players) set.set(n, (set.get(n) || 0) + 1);
  return [...set.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]);
}

// přejmenování hráče v celé historii (při přejmenování profilu)
export function renamePlayer(from, to) {
  const h = loadHistory();
  for (const r of h) {
    if (!r.players.includes(from)) continue;
    r.players = r.players.map(n => n === from ? to : n);
    if (r.winner === from) r.winner = to;
    if (r.sum && r.sum[from]) { r.sum[to] = r.sum[from]; delete r.sum[from]; }
  }
  saveHistory(h);
}

export function deletePlayer(name) {
  const h = loadHistory().filter(r => !(r.players.length === 1 && r.players[0] === name));
  for (const r of h) if (r.sum[name]) { delete r.sum[name]; }
  saveHistory(h);
}

export function playerStats(name) {
  const games = loadHistory().filter(r => r.sum && r.sum[name]);
  const st = { games: games.length, wins: 0, darts: 0, byType: {}, targets: {}, heat: [], recent: [], trend: [] };
  const x = { points: 0, tDarts: 0, f9p: 0, f9d: 0, t100: 0, t140: 0, t180: 0, hiTurn: 0, hiCo: 0, coAtt: 0, coHit: 0, bestLeg: null, legsWon: 0, games: 0 };
  const cr = { marks: 0, rounds: 0, games: 0 };
  const other = {};
  for (const r of games) {
    const s = r.sum[name];
    if (s.won && r.players.length > 1) st.wins++;
    st.darts += s.darts;
    st.byType[r.type] = (st.byType[r.type] || 0) + 1;
    for (const [k, v] of Object.entries(s.targets || {})) { const t = st.targets[k] || (st.targets[k] = [0, 0]); t[0] += v[0]; t[1] += v[1]; }
    if (s.heat) st.heat.push(...s.heat);
    if (r.type === 'x01') {
      x.games++;
      for (const k of ['points', 'tDarts', 'f9p', 'f9d', 't100', 't140', 't180', 'coAtt', 'coHit', 'legsWon']) x[k] += s[k] || 0;
      x.hiTurn = Math.max(x.hiTurn, s.hiTurn || 0); x.hiCo = Math.max(x.hiCo, s.hiCo || 0);
      if (s.bestLeg && (!x.bestLeg || s.bestLeg < x.bestLeg)) x.bestLeg = s.bestLeg;
      if (s.tDarts) st.trend.push({ d: r.date, v: s.points / s.tDarts * 3 });
    } else if (r.type === 'cricket') {
      cr.games++; cr.marks += s.marks; cr.rounds += s.rounds;
    } else {
      const key = r.type === 'atc' ? 'atc-' + (s.mode || 'any') : s.pct ? r.type + '-pct' : r.type;
      const o = other[key] || (other[key] = { games: 0, best: null, sum: 0, cnt: 0, lowerBetter: !s.pct && (r.type === 'atc' || r.type === 'doubles') });
      o.games++;
      if (!s.pct && (r.type === 'atc' || r.type === 'doubles')) { if (s.finished) { o.sum += s.score; o.cnt++; if (o.best == null || s.score < o.best) o.best = s.score; } }
      else { o.sum += s.score; o.cnt++; if (o.best == null || s.score > o.best) o.best = s.score; }
    }
    st.recent.push({ date: r.date, title: r.title, won: s.won, players: r.players, s, type: r.type });
  }
  st.heat = st.heat.slice(-3000);
  st.recent = st.recent.reverse().slice(0, 30);
  st.trend = st.trend.slice(-30);
  st.x01 = x; st.cricket = cr; st.other = other;
  return st;
}

export const TYPE_NAMES = Object.fromEntries(Object.entries(GAMES).map(([k, v]) => [k, v.title]));
