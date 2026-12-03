// Rozbor po hře: krátké věty o tom, co dnes nešlo a co zkusit (zobrazí se a vyvolávač je řekne česky).
import { playerStats } from './stats.js';
import { isGhost } from './bot.js';

const tname = k => k === 'Bull' ? 'Bull' : (k[0] === 'D' ? 'Double ' : 'Treble ') + k.slice(1);
const pct = r => Math.round(r * 100);

export function gameReview(g, skip) {
  const humans = g.players.map((p, i) => ({ p, i })).filter(o => !skip(o.p.name));
  const solo = humans.length === 1, out = [];
  const gh = g.players.findIndex(q => isGhost(q.name));
  for (const { p, i } of humans.slice(0, 4)) {
    const ss = [];
    const by = {};
    for (const e of g.log) if (e.p === i && !e.bull && e.tgt && /^(D\d+|T\d+|Bull)$/.test(e.tgt)) { const b = by[e.tgt] || (by[e.tgt] = [0, 0]); b[0]++; if (e.hit) b[1]++; }
    const st = playerStats(p.name);
    // doubly: nejhorší dnes a čím ho nahradit
    const dd = Object.entries(by).filter(([k, [a]]) => /^D/.test(k) && a >= 4).map(([k, [a, h]]) => ({ k, a, h, r: h / a })).sort((x, y) => x.r - y.r);
    if (dd.length && dd[0].r < 0.25) {
      const w = dd[0];
      const alt = Object.entries(st.targets).filter(([k, [a]]) => /^D\d+$/.test(k) && k !== w.k && a >= 10).map(([k, [a, h]]) => ({ k, r: h / a })).sort((x, y) => y.r - x.r)[0];
      let t = `${tname(w.k)} dnes nejde, ${w.h} z ${w.a}.`;
      if (alt && alt.r > w.r + 0.05) t += ` Zkus ${tname(alt.k)}, ten ti dlouhodobě sedí na ${pct(alt.r)} procent.`;
      ss.push(t);
    } else if (dd.length && dd[dd.length - 1].r >= 0.4) { const b = dd[dd.length - 1]; ss.push(`${tname(b.k)} dnes sedí, ${b.h} z ${b.a}.`); }
    // treble a bull (rozehrání, trénink)
    const tt = Object.entries(by).filter(([k, [a]]) => !/^D/.test(k) && a >= 6).map(([k, [a, h]]) => ({ k, a, h, r: h / a })).sort((x, y) => x.r - y.r);
    if (tt.length && tt[0].r < 0.1) ss.push(`Na ${tname(tt[0].k)} jen ${tt[0].h} z ${tt[0].a}, zkus klidnější rytmus.`);
    // průměr X01 proti běžnému
    if (g.type === 'x01') {
      const tr = g.turns.filter(t => t.p === i && t.total != null), pts = tr.reduce((a, t) => a + t.total, 0), d = tr.reduce((a, t) => a + (t.darts || 3), 0);
      const base = playerStats(p.name, Date.now() - 30 * 864e5).x01;
      if (d >= 15 && base.tDarts >= 90) {
        const avg = pts / d * 3, b = base.points / base.tDarts * 3, diff = Math.round(avg - b);
        if (diff >= 5) ss.push(`Průměr ${Math.round(avg)}, o ${diff} nad tvým běžným.`);
        else if (diff <= -5) ss.push(`Průměr ${Math.round(avg)}, o ${-diff} pod tvým běžným.`);
      }
    }
    if (gh >= 0 && g.winner != null && gh !== i) ss.push(g.winner === i ? 'Stín z minulého měsíce je poražený, zlepšuješ se.' : g.winner === gh ? 'Stín z minulého měsíce vyhrál, tehdy ti to házelo líp.' : '');
    for (const t of ss.filter(Boolean).slice(0, 3)) out.push((solo ? '' : p.name + ': ') + t);
  }
  return out;
}
