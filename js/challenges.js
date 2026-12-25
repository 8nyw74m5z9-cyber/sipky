// Denní výzvy (každý den jiná, stejná pro všechny) a odznaky z historie her.
import { loadHistory } from './stats.js';

const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const tons = s => (s.t100 || 0) + (s.t140 || 0) + (s.t180 || 0);
const dblHits = s => Object.entries(s.targets || {}).reduce((a, [k, v]) => a + (/^(D\d+|Bull)$/.test(k) ? v[1] : 0), 0);
const avgOf = s => s.tDarts >= 9 ? s.points / s.tDarts * 3 : 0;

const med = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[Math.floor((b.length - 1) / 2)]; };
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), r5 = v => Math.round(v / 5) * 5;
// Co hráč opravdu umí – z jeho posledních 30 her PŘED dneškem (během dne se cíl nehýbe). Bez historie platí začátečník.
export function skill(mine) {
  const X = mine.filter(r => r.r.type === 'x01'), sum = k => X.reduce((a, x) => a + (x.s[k] || 0), 0);
  const avg = sum('tDarts') >= 30 ? sum('points') / sum('tDarts') * 3 : 32;
  const of = (t, k, f = () => true) => mine.filter(x => x.r.type === t && f(x)).map(x => x.s[k]).filter(v => v != null);
  const days = {}; for (const x of mine) { const d = dayKey(new Date(x.r.date)); days[d] = (days[d] || 0) + (x.s.darts || 0); }
  return {
    avg, tonsPer: X.length ? X.reduce((a, x) => a + tons(x.s), 0) / X.length : 0,
    hi: med(X.map(x => x.s.hiTurn).filter(Boolean)) || Math.round(avg * 1.9),
    co: med(X.map(x => x.s.hiCo).filter(Boolean)) || 0,
    dbl: X.length ? X.reduce((a, x) => a + dblHits(x.s), 0) / X.length : 1.5,
    day: med(Object.values(days)) || 90, bobs: med(of('bobs27', 'score')), base: med(of('baseball', 'score')),
    golf: med(of('golf', 'score', x => x.r.opts && x.r.opts.holes === 9)),
  };
}
const n60 = c => lim(r5(c.k.hi + 2), 40, 140);
// c = { recs: dnešní hry hráče [{r, s}], k: skill }; need může být funkce. Cíle jsou o chlup nad tím, co hráč běžně dá.
const DAILY = [
  { k: 'tons', t: (c, n) => n60(c) < 100 || c.k.tonsPer < 0.5 ? `Hoď dnes nához aspoň za ${Math.min(95, n60(c))} (X01)` : n === 1 ? 'Hoď dnes nához za 100 a víc (X01)' : `Hoď dnes ${n}× nához za 100 a víc (X01)`,
    need: c => c.k.tonsPer < 0.5 || n60(c) < 100 ? 1 : lim(Math.round(c.k.tonsPer * 2), 1, 6),
    val: c => c.k.tonsPer < 0.5 || n60(c) < 100 ? (c.recs.some(x => (x.s.hiTurn || 0) >= Math.min(95, n60(c))) ? 1 : 0) : c.recs.reduce((a, x) => a + tons(x.s), 0) },
  { k: 'dbl', t: (c, n) => `Trefa doublů: ${n} zásahy doublů dnes`.replace(/(\d+) zásahy/, (m, d) => `${d} ${+d < 5 ? 'zásahy' : 'zásahů'}`), need: c => lim(Math.round(c.k.dbl * 2), 3, 12), val: c => c.recs.reduce((a, x) => a + dblHits(x.s), 0) },
  { k: 'avg', t: c => `Zahraj X01 s průměrem aspoň ${lim(Math.round(c.k.avg) + 1, 12, 100)}`, need: 1, val: c => c.recs.some(x => x.r.type === 'x01' && avgOf(x.s) >= lim(Math.round(c.k.avg) + 1, 12, 100)) ? 1 : 0 },
  { k: 'win', t: () => 'Vyhraj zápas proti člověku nebo počítači', need: 1, val: c => c.recs.filter(x => x.r.players.length > 1 && x.s.won).length },
  { k: 'var', t: () => 'Zahraj si dvě různé hry', need: 2, val: c => new Set(c.recs.map(x => x.r.type)).size },
  { k: 'atc', t: () => 'Dohraj Around the Clock', need: 1, val: c => c.recs.filter(x => x.r.type === 'atc' && x.s.finished).length },
  { k: 'co', t: c => c.k.co < 20 ? 'Zavři dnes aspoň jeden leg' : `Zavři leg za ${lim(r5(c.k.co), 20, 100)} a víc`, need: 1, val: c => c.recs.some(x => (x.s.hiCo || 0) >= (c.k.co < 20 ? 2 : lim(r5(c.k.co), 20, 100))) ? 1 : 0 },
  { k: 'darts', t: (c, n) => `Hoď dnes ${n} šipek`, need: c => lim(Math.round(c.k.day / 10) * 10, 60, 200), val: c => c.recs.reduce((a, x) => a + (x.s.darts || 0), 0) },
  { k: 'bobs', t: c => c.k.bobs > 0 ? "Bob's 27 s kladným skóre" : "Zahraj celou Bob's 27", need: 1, val: c => c.recs.some(x => x.r.type === 'bobs27' && (x.s.score > 0 || !(c.k.bobs > 0))) ? 1 : 0 },
  { k: 'golf', t: c => `Golf na 9 jamek za ${c.k.golf ?? 38} ran nebo méně`, need: 1, val: c => c.recs.some(x => x.r.type === 'golf' && x.r.opts && x.r.opts.holes === 9 && x.s.score <= (c.k.golf ?? 38)) ? 1 : 0 },
  { k: 'hi', t: c => `Nához za ${n60(c)} a víc`, need: 1, val: c => c.recs.some(x => (x.s.hiTurn || 0) >= n60(c)) ? 1 : 0 },
  { k: 'base', t: c => `Baseball aspoň za ${lim(c.k.base ?? 8, 3, 40)} bodů`, need: 1, val: c => c.recs.some(x => x.r.type === 'baseball' && x.s.score >= lim(c.k.base ?? 8, 3, 40)) ? 1 : 0 },
];
function dayIndex(d = new Date()) {
  const n = Math.floor(startOfDay(d) / 864e5);
  let h = Math.imul(n, 2654435761) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h % DAILY.length;
}
export function dailyFor(name, d = new Date()) {
  const C = DAILY[dayIndex(d)], since = startOfDay(d), all = loadHistory();
  const mine = all.filter(r => r.sum && r.sum[name]).map(r => ({ r, s: r.sum[name] }));
  const c = { recs: mine.filter(x => x.r.date >= since), k: skill(mine.filter(x => x.r.date < since).slice(-30)) };
  const need = typeof C.need === 'function' ? C.need(c) : C.need, v = Math.min(need, C.val(c));
  return { k: C.k, text: C.t(c, need), need, val: v, done: v >= need, day: dayKey(d) };
}
// splněné výzvy se pamatují (počet pro odznak); vrací true, když je splněná nově
export function markDaily(name, ch) {
  const all = JSON.parse(localStorage.getItem('sipky.daily') || '{}'), m = all[name] || (all[name] = {});
  if (ch.done && !m[ch.day]) { m[ch.day] = ch.k; localStorage.setItem('sipky.daily', JSON.stringify(all)); return true; }
  return false;
}
const dailyCount = name => Object.keys((JSON.parse(localStorage.getItem('sipky.daily') || '{}'))[name] || {}).length;

export const BADGES = [
  ['first', 'První hra', 'Odehraj první hru', a => a.games >= 1],
  ['g10', 'Stálý host', '10 odehraných her', a => a.games >= 10],
  ['g100', 'Štamgast', '100 odehraných her', a => a.games >= 100],
  ['ton', 'Stovka', 'Nához za 100 a víc', a => a.tons >= 1],
  ['t140', 'Sto čtyřicet', 'Nához za 140 a víc', a => a.hiTurn >= 140],
  ['m180', 'Maximum', 'Hoď 180', a => a.t180 >= 1],
  ['m180x5', 'Pět maxim', 'Celkem 5× 180', a => a.t180 >= 5],
  ['co100', 'Ton-plus zavření', 'Zavři 100 a víc', a => a.hiCo >= 100],
  ['co170', 'Velká ryba', 'Zavři 170', a => a.hiCo >= 170],
  ['leg15', 'Rychlý leg', 'Leg 501 do 15 šipek', a => a.bestLeg && a.bestLeg <= 15],
  ['leg12', 'Bleskový leg', 'Leg 501 do 12 šipek', a => a.bestLeg && a.bestLeg <= 12],
  ['avg60', 'Průměr 60', 'Zápas X01 s průměrem 60+', a => a.maxAvg >= 60],
  ['avg80', 'Průměr 80', 'Zápas X01 s průměrem 80+', a => a.maxAvg >= 80],
  ['win10', 'Vítěz', '10 vyhraných zápasů', a => a.wins >= 10],
  ['bot', 'Na stroj', 'Poraz počítač úrovně 80 a víc', a => a.botWin >= 80],
  ['bot100', 'Lepší než profík', 'Poraz počítač 100', a => a.botWin >= 100],
  ['all5', 'Všestranný', 'Zahraj 5 různých her', a => a.types >= 5],
  ['streak7', 'Týden v kuse', 'Hraj 7 dní za sebou', a => a.streak >= 7],
  ['d7', 'Plnič výzev', 'Splň 7 denních výzev', a => a.daily >= 7],
  ['golf', 'Golfista', 'Golf 9 jamek za 27 ran nebo méně', a => a.golf9 != null && a.golf9 <= 27],
];
export function badgeStats(name) {
  const a = { games: 0, wins: 0, tons: 0, hiTurn: 0, t180: 0, hiCo: 0, bestLeg: null, maxAvg: 0, botWin: 0, types: 0, streak: 0, daily: dailyCount(name), golf9: null };
  const types = new Set(), days = new Set();
  for (const r of loadHistory()) {
    const s = r.sum && r.sum[name]; if (!s) continue;
    a.games++; types.add(r.type); days.add(Math.floor(startOfDay(new Date(r.date)) / 864e5));
    if (r.players.length > 1 && s.won) a.wins++;
    a.tons += tons(s); a.t180 += s.t180 || 0; a.hiTurn = Math.max(a.hiTurn, s.hiTurn || 0); a.hiCo = Math.max(a.hiCo, s.hiCo || 0);
    if (r.type === 'x01' && s.bestLeg && (!r.opts || r.opts.start === 501) && (a.bestLeg == null || s.bestLeg < a.bestLeg)) a.bestLeg = s.bestLeg;
    if (r.type === 'x01') a.maxAvg = Math.max(a.maxAvg, avgOf(s));
    if (s.won) for (const o of r.players) { const m = /^Počítač (\d+)$/.exec(o); if (m && o !== name) a.botWin = Math.max(a.botWin, +m[1]); }
    if (r.type === 'golf' && r.opts && r.opts.holes === 9 && (a.golf9 == null || s.score < a.golf9)) a.golf9 = s.score;
  }
  a.types = types.size;
  const ds = [...days].sort((x, y) => x - y); let run = 0;
  for (let i = 0; i < ds.length; i++) { run = i && ds[i] === ds[i - 1] + 1 ? run + 1 : 1; a.streak = Math.max(a.streak, run); }
  return a;
}
export function badgesOf(name) { const a = badgeStats(name); return BADGES.map(([k, n, d, f]) => ({ k, n, d, got: !!f(a) })); }
// nové odznaky od minula (uloží si, co už hráč měl)
export function newBadges(name) {
  const key = 'sipky.badges', all = JSON.parse(localStorage.getItem(key) || '{}'), had = new Set(all[name] || []);
  const got = badgesOf(name).filter(b => b.got), fresh = got.filter(b => !had.has(b.k));
  all[name] = got.map(b => b.k); localStorage.setItem(key, JSON.stringify(all));
  return fresh;
}
