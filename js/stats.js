import { GAMES, gameName } from './games.js';
import { regionCenter, ORDER } from './board.js';
const T20C = regionCenter(20, 3);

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
    const log = g.log.filter(e => e.p === i && !e.bull);
    const turns = g.turns.filter(t => t.p === i);
    const s = { darts: log.length, won: g.winner === i, targets: {} };
    if (p.dset) s.dset = p.dset; // sada šipek, kterou hráč házel
    for (const e of log) if (e.tgt) {
      const t = s.targets[e.tgt] || (s.targets[e.tgt] = [0, 0]);
      t[0]++; if (e.hit) t[1]++;
    }
    // šipky mířené na double: odchylka od středu doublu – radiálně (+ ven) a do strany (+ po směru hodin), v mm
    s.dOff = log.filter(e => /^D\d+$/.test(e.tgt) && e.x != null).map(e => {
      const n = +e.tgt.slice(1), a = ORDER.indexOf(n) * 18, ang = ((Math.atan2(e.x, -e.y) * 180 / Math.PI) - a + 540) % 360 - 180;
      return [Math.round(Math.hypot(e.x, e.y) - 166), Math.round(ang * Math.PI / 180 * 166)];
    }).filter(([dr, dt]) => Math.abs(dr) < 80 && Math.abs(dt) < 80);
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
      // šipky bodovací fáze (zbývá víc než 180) poblíž T20 -> odchylky pro rozbor „kam mířit“
      s.t20 = log.filter(e => e.rem > 180 && e.x != null && Math.hypot(e.x - T20C[0], e.y - T20C[1]) <= 70).map(e => [Math.round(e.x - T20C[0]), Math.round(e.y - T20C[1])]);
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
    // záznam šipek pro přehrání zápasu: [hráč, číslo, násobek, x, y, leg, tah, přes]
    log: g.log.filter(e => !e.bull).map(e => [e.p, e.seg, e.mult, e.x, e.y, e.leg, e.turn, e.bust ? 1 : 0]),
  });
  // dlouhodobé statistiky: drží se až 3000 her; u starších než posledních 300 se zahodí jen body pro mapu zásahů
  if (h.length > 3000) h.splice(0, h.length - 3000);
  for (let i = 0; i < h.length - 300; i++) for (const s of Object.values(h[i].sum || {})) if (s.heat) delete s.heat;
  for (let i = 0; i < h.length - 60; i++) if (h[i].log) delete h[i].log; // záznam šipek jen u posledních 60 her
  saveHistory(h);
}

// klíč hry pro sdílení: začátek hry + čas uložení (stejná hra má u kamaráda stejný klíč)
export const recordKey = r => `${r.id}|${r.date}`;
const TOMB = 'sipky.deleted';
const tombs = () => { try { return new Set(JSON.parse(localStorage.getItem(TOMB)) || []); } catch { return new Set(); } };
function addTombs(keys) { const t = [...tombs(), ...keys]; localStorage.setItem(TOMB, JSON.stringify(t.slice(-5000))); }

// smaže hru; vrací klíče smazaných her (aby se smazaly i u kamarádů)
export function removeRecord(id) {
  const h = loadHistory(), gone = h.filter(r => r.id === id).map(recordKey);
  saveHistory(h.filter(r => r.id !== id)); addTombs(gone);
  return gone;
}
// smazání na pokyn kamaráda
export function forgetRecords(keys) {
  const k = new Set(keys), h = loadHistory();
  saveHistory(h.filter(r => !k.has(recordKey(r)))); addTombs(keys);
}
export function historyKeys() { return loadHistory().map(recordKey); }
// hry, které kamarád ještě nemá (bez bodů mapy zásahů)
export function recordsMissing(have) {
  return loadHistory().filter(r => !have.has(recordKey(r))).map(lite);
}
function lite(r) {
  const sum = {};
  for (const [k, s] of Object.entries(r.sum || {})) { const { heat, ...rest } = s; sum[k] = rest; }
  return { ...r, sum };
}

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

// data hráče pro kamaráda: jeho hry bez bodů mapy zásahů
export function exportPlayer(name) {
  const records = loadHistory().filter(r => r.sum && r.sum[name]).map(lite);
  return { app: 'sipky', v: 1, player: name, exported: Date.now(), records };
}

// načtení dat od kamaráda: přidá hry, které tu ještě nejsou (stejná hra = stejný začátek a hráči)
export function importData(data) {
  if (!data || data.app !== 'sipky' || !Array.isArray(data.records)) return { err: 'Tohle není soubor ze Šipek' };
  const h = loadHistory(), key = recordKey;
  const have = new Set([...h.map(key), ...tombs()]);
  let added = 0;
  for (const r of data.records) {
    if (!r || typeof r.date !== 'number' || !Array.isArray(r.players) || !r.sum || typeof r.sum !== 'object') continue;
    if (have.has(key(r))) continue;
    have.add(key(r)); h.push(r); added++;
  }
  h.sort((a, b) => a.date - b.date);
  if (h.length > 3000) h.splice(0, h.length - 3000);
  saveHistory(h);
  return { added, player: data.player };
}

export function deletePlayer(name) {
  const all = loadHistory(), h = all.filter(r => !(r.players.length === 1 && r.players[0] === name));
  addTombs(all.filter(r => r.players.length === 1 && r.players[0] === name).map(recordKey));
  for (const r of h) if (r.sum[name]) { delete r.sum[name]; }
  saveHistory(h);
}

// since = jen hry od tohoto času (ms), 0 = vše
export function playerStats(name, since = 0) {
  const games = loadHistory().filter(r => r.sum && r.sum[name] && r.date >= since);
  const st = { games: games.length, wins: 0, mp: 0, darts: 0, byType: {}, targets: {}, heat: [], recent: [], trend: [] };
  const x = { points: 0, tDarts: 0, f9p: 0, f9d: 0, t100: 0, t140: 0, t180: 0, hiTurn: 0, hiCo: 0, coAtt: 0, coHit: 0, bestLeg: null, legsWon: 0, games: 0 };
  const cr = { marks: 0, rounds: 0, games: 0 };
  const other = {};
  for (const r of games) {
    const s = r.sum[name];
    if (r.players.length > 1) { st.mp++; if (s.won) st.wins++; }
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
      else { const low = r.type === 'golf'; o.lowerBetter = o.lowerBetter || low; o.sum += s.score; o.cnt++; if (o.best == null || (low ? s.score < o.best : s.score > o.best)) o.best = s.score; }
    }
    st.recent.push({ date: r.date, title: r.title, won: s.won, players: r.players, s, type: r.type });
  }
  st.heat = st.heat.slice(-3000);
  st.recent = st.recent.reverse().slice(0, 30);
  st.trend = st.trend.slice(-30);
  st.x01 = x; st.cricket = cr; st.other = other;
  st.dbl = (() => { let a = 0, hh = 0; for (const [k, [att, hit]] of Object.entries(st.targets)) if (/^D\d+$/.test(k)) { a += att; hh += hit; } return a ? hh / a * 100 : null; })();
  return st;
}

// rekordy za celou dobu, u každého datum
export function playerRecords(name) {
  const R = {};
  const put = (k, v, d, lower = false) => { if (v == null || !isFinite(v)) return; if (!R[k] || (lower ? v < R[k].v : v > R[k].v)) R[k] = { v, d }; };
  let streak = 0;
  for (const r of loadHistory()) {
    const s = r.sum && r.sum[name];
    if (!s) continue;
    if (r.players.length > 1) { streak = s.won ? streak + 1 : 0; put('streak', streak, r.date); }
    if (r.type === 'x01') {
      put('hiTurn', s.hiTurn || null, r.date); put('hiCo', s.hiCo || null, r.date);
      if (s.tDarts >= 9) put('bestAvg', s.points / s.tDarts * 3, r.date);
      if (s.f9d >= 9) put('bestF9', s.f9p / s.f9d * 3, r.date);
      if (s.bestLeg) put('bestLeg', s.bestLeg, r.date, true);
      if (s.t180) put('most180', s.t180, r.date);
    } else if (r.type === 'cricket' && s.rounds >= 5) put('bestMpr', s.marks / s.rounds, r.date);
  }
  return R;
}

// průměr X01 a počet her po měsících (posledních n měsíců, i prázdné)
export function monthlyStats(name, n = 12) {
  const now = new Date(), out = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); out.push({ y: d.getFullYear(), m: d.getMonth(), points: 0, tDarts: 0, games: 0, wins: 0 }); }
  for (const r of loadHistory()) {
    const s = r.sum && r.sum[name];
    if (!s) continue;
    const d = new Date(r.date), b = out.find(o => o.y === d.getFullYear() && o.m === d.getMonth());
    if (!b) continue;
    b.games++; if (s.won && r.players.length > 1) b.wins++;
    if (r.type === 'x01') { b.points += s.points || 0; b.tDarts += s.tDarts || 0; }
  }
  return out.map(o => ({ ...o, avg: o.tDarts ? o.points / o.tDarts * 3 : null }));
}

// bilance proti ostatním: společné hry, výhry, prohry
export function headToHead(name, since = 0) {
  const m = new Map();
  for (const r of loadHistory()) {
    if (r.date < since || !r.sum || !r.sum[name] || r.players.length < 2) continue;
    for (const o of r.players) {
      if (o === name) continue;
      const e = m.get(o) || { name: o, games: 0, w: 0, l: 0, last: 0 };
      e.games++; e.last = Math.max(e.last, r.date);
      if (r.winner === name) e.w++; else if (r.winner === o) e.l++;
      m.set(o, e);
    }
  }
  return [...m.values()].sort((a, b) => b.games - a.games);
}

export const TYPE_NAMES = Object.fromEntries(Object.entries(GAMES).map(([k, v]) => [k, v.title]));

// odchylky od T20 ze všech her hráče (nejnovější na konci)
export function t20Offsets(name) {
  const out = [];
  for (const r of loadHistory()) { const s = r.sum && r.sum[name]; if (s && s.t20) out.push(...s.t20); }
  return out;
}

export function doubleOffsets(name) {
  const out = [];
  for (const r of loadHistory()) { const s = r.sum && r.sum[name]; if (s && s.dOff) out.push(...s.dOff); }
  return out;
}

// srovnání sad šipek: X01 průměr, prvních 9 a doubly podle sady
export function dartSetStats(name) {
  const m = {};
  for (const r of loadHistory()) {
    const s = r.sum && r.sum[name]; if (!s || !s.dset) continue;
    const o = m[s.dset] || (m[s.dset] = { name: s.dset, games: 0, pts: 0, d: 0, f9p: 0, f9d: 0, dA: 0, dH: 0 });
    o.games++;
    if (r.type === 'x01') { o.pts += s.points || 0; o.d += s.tDarts || 0; o.f9p += s.f9p || 0; o.f9d += s.f9d || 0; }
    for (const [k, v] of Object.entries(s.targets || {})) if (/^(D\d+|Bull)$/.test(k)) { o.dA += v[0]; o.dH += v[1]; }
  }
  return Object.values(m).sort((a, b) => b.games - a.games);
}

export const recordByDate = d => loadHistory().find(r => r.date === d) || null;

// sezóna: tabulka zápasů (aspoň 2 hráči) za období, vzájemné výhry a rekordy s držitelem
export function seasonStats(from, to = Infinity, skip = () => false) {
  const rows = new Map(), h2h = {}, rec = {};
  const row = n => { if (!rows.has(n)) rows.set(n, { name: n, games: 0, w: 0, l: 0, pts: 0, d: 0, t180: 0, hiCo: 0, hiTurn: 0, bestLeg: null }); return rows.get(n); };
  const put = (k, v, name, d, lower = false) => { if (v == null || !isFinite(v) || v <= 0) return; if (!rec[k] || (lower ? v < rec[k].v : v > rec[k].v)) rec[k] = { v, name, d }; };
  for (const r of loadHistory()) {
    if (r.date < from || r.date >= to || !r.sum || r.players.length < 2) continue;
    const ps = r.players.filter(n => !skip(n) && r.sum[n]);
    for (const n of ps) {
      const s = r.sum[n], o = row(n);
      o.games++; if (r.winner === n) o.w++; else if (r.winner) o.l++;
      if (r.type === 'x01') {
        o.pts += s.points || 0; o.d += s.tDarts || 0; o.t180 += s.t180 || 0;
        o.hiCo = Math.max(o.hiCo, s.hiCo || 0); o.hiTurn = Math.max(o.hiTurn, s.hiTurn || 0);
        if (s.bestLeg && (!o.bestLeg || s.bestLeg < o.bestLeg)) o.bestLeg = s.bestLeg;
        if (s.tDarts >= 9) put('avg', s.points / s.tDarts * 3, n, r.date);
        put('hiTurn', s.hiTurn, n, r.date); put('hiCo', s.hiCo, n, r.date); put('bestLeg', s.bestLeg, n, r.date, true);
      }
    }
    if (r.winner && ps.includes(r.winner)) for (const o of ps) if (o !== r.winner) { const k = r.winner + '\u0001' + o; h2h[k] = (h2h[k] || 0) + 1; }
  }
  const list = [...rows.values()].map(o => ({ ...o, pct: o.games ? o.w / o.games * 100 : 0, avg: o.d ? o.pts / o.d * 3 : null }))
    .sort((a, b) => b.w - a.w || b.pct - a.pct || (b.avg || 0) - (a.avg || 0));
  return { rows: list, h2h, rec };
}

// průměr X01 z minulého kalendářního měsíce (záloha: posledních 30 dní) – pro „stín“
export function lastMonthAvg(name) {
  const n = new Date(), a = new Date(n.getFullYear(), n.getMonth() - 1, 1).getTime(), b = new Date(n.getFullYear(), n.getMonth(), 1).getTime(), c = Date.now() - 30 * 864e5;
  let p1 = 0, d1 = 0, p2 = 0, d2 = 0;
  for (const r of loadHistory()) {
    const s = r.type === 'x01' && r.sum && r.sum[name]; if (!s) continue;
    if (r.date >= a && r.date < b) { p1 += s.points || 0; d1 += s.tDarts || 0; }
    if (r.date >= c) { p2 += s.points || 0; d2 += s.tDarts || 0; }
  }
  if (d1 >= 60) return { avg: p1 / d1 * 3, label: 'minulý měsíc' };
  if (d2 >= 60) return { avg: p2 / d2 * 3, label: 'posledních 30 dní' };
  return null;
}
