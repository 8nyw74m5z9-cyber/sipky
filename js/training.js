// Týdenní tréninkový plán podle slabin hráče. Každý den jedna krátká hra (asi 15–20 min).
import { loadHistory } from './stats.js';

const DAY = 864e5;
const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const monday = (d = new Date()) => { const s = startOfDay(d), wd = (new Date(s).getDay() + 6) % 7; return s - wd * DAY; };
export const DAYS = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'];

// cvičení: k = klíč, type + opts = hra, why = proč
const DRILL = {
  dbl: { type: 'doubles', opts: { limit: 9, order: 'board' }, t: 'Doublové kolečko, 9 šipek na double', why: 'doubly ti jdou nejhůř' },
  colow: { type: 'checkouts', opts: { range: 'low', rounds: 10 }, t: '10 zavření 2–40', why: 'krátká zavření rozhodují legy' },
  comid: { type: 'checkouts', opts: { range: 'mid', rounds: 10 }, t: '10 zavření 41–100', why: 'nastavení a zavření na dvě šipky' },
  score: { type: 'scoring', opts: { rounds: 20 }, t: 'Sčítání, 20 kol (60 šipek na T20)', why: 'bodování je tvoje slabší stránka' },
  bobs: { type: 'bobs27', opts: {}, t: "Bob's 27", why: 'doubly pod tlakem' },
  atc: { type: 'atc', opts: { mode: 'double' }, t: 'Around the Clock jen na doubly', why: 'přesnost po celém terči' },
  shanghai: { type: 'shanghai', opts: {}, t: 'Shanghai', why: 'single, double i treble na jedno číslo' },
  c121: { type: 'c121', opts: { start: 61, rounds: 20 }, t: '121 od 61', why: 'zavírání na tři šipky' },
  bot: { type: 'x01', opts: { start: 501, legs: 3 }, bot: true, t: '501 na 3 legy proti počítači', why: 'zápas pod tlakem' },
  fun: { type: 'golf', opts: { holes: 9 }, t: 'Golf na 9 jamek', why: 'odpočinková hra, ale doubly' },
};

export function weakness(name) {
  let pts = 0, dd = 0, f9p = 0, f9d = 0, coA = 0, coH = 0, dA = 0, dH = 0;
  for (const r of loadHistory()) {
    const s = r.sum && r.sum[name]; if (!s) continue;
    if (r.type === 'x01') { pts += s.points || 0; dd += s.tDarts || 0; f9p += s.f9p || 0; f9d += s.f9d || 0; coA += s.coAtt || 0; coH += s.coHit || 0; }
    for (const [k, v] of Object.entries(s.targets || {})) if (/^(D\d+|Bull)$/.test(k)) { dA += v[0]; dH += v[1]; }
  }
  const avg = dd ? pts / dd * 3 : null, f9 = f9d ? f9p / f9d * 3 : avg, dbl = dA >= 20 ? dH / dA : null, co = coA >= 15 ? coH / coA : null;
  // skóre slabin 0..1 (víc = slabší); doubly ~ 40 % je dobré, f9 ~ průměr+10
  const w = {
    dbl: dbl == null ? 0.5 : Math.max(0, Math.min(1, (0.4 - dbl) / 0.3)),
    co: co == null ? 0.5 : Math.max(0, Math.min(1, (0.35 - co) / 0.3)),
    score: f9 == null ? 0.5 : Math.max(0, Math.min(1, (70 - f9) / 50)),
  };
  return { avg, f9, dbl, co, w };
}

// plán na týden: nejslabší oblast dostane 3 dny, další 2, zbytek pestrost + zápas a zábava
export function weekPlan(name, d = new Date()) {
  const W = weakness(name), order = Object.entries(W.w).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const pick = { dbl: ['dbl', 'bobs', 'atc'], co: ['colow', 'comid', 'c121'], score: ['score', 'shanghai', 'score'] };
  const a = pick[order[0]], b = pick[order[1]];
  const days = [a[0], b[0], a[1], 'bot', b[1], a[2], 'fun'];
  const lvl = Math.max(40, Math.min(100, Math.round(((W.avg || 40) + 10) / 20) * 20));
  const mon = monday(d), hist = loadHistory();
  return {
    week: mon, weak: order[0], stats: W, botLevel: lvl,
    days: days.map((k, i) => {
      const D = DRILL[k], from = mon + i * DAY, to = from + DAY;
      const done = hist.some(r => r.date >= from && r.date < to && r.type === D.type && r.sum && r.sum[name]);
      return { i, name: DAYS[i], k, ...D, done, today: startOfDay(d) === from, past: from + DAY <= startOfDay(d) };
    }),
  };
}
