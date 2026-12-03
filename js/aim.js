// Kam mířit: z tvých šipek na T20 (bodovací fáze X01) se spočítá tvůj rozptyl a pro každé místo terče,
// kolik bys tam v průměru nahodil. Postup podle Tibshirani a kol., „A Statistician Plays Darts“ (2011).
import { scoreAt, regionCenter, R } from './board.js';

const val = (x, y) => { const s = scoreAt(x, y); return s.seg * s.mult; };
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

// offs = [[dx, dy], ...] odchylky dopadu od středu T20 v mm
export function aimAdvice(offs) {
  if (!offs || offs.length < 40) return null;
  const O = offs.slice(-600);
  // z tvých šipek se odhadne posun a rozptyl (normální rozdělení), přímé průměrování pár desítek šipek by „přeučilo“ nejlepší místo
  const mx = mean(O.map(o => o[0])), my = mean(O.map(o => o[1]));
  const sx = Math.max(3, Math.sqrt(mean(O.map(o => (o[0] - mx) ** 2)))), sy = Math.max(3, Math.sqrt(mean(O.map(o => (o[1] - my) ** 2))));
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const Z = [...Array(700)].map(() => { const u = rnd() || 1e-9, v = rnd(); const r = Math.sqrt(-2 * Math.log(u)); return [r * Math.cos(2 * Math.PI * v), r * Math.sin(2 * Math.PI * v)]; });
  const S = Z.map(([a, b]) => [mx + a * sx, my + b * sy]);
  const exp = (ax, ay) => mean(S.map(([dx, dy]) => val(ax + dx, ay + dy)));
  const [tx, ty] = regionCenter(20, 3), t20 = exp(tx, ty);
  let best = { x: tx, y: ty, v: t20 };
  for (let y = -165; y <= 165; y += 6) for (let x = -165; x <= 165; x += 6) {
    if (Math.hypot(x, y) > R.dblOut) continue;
    const v = exp(x, y); if (v > best.v) best = { x, y, v };
  }
  const named = {};
  for (const [l, n, m] of [['T20', 20, 3], ['T19', 19, 3], ['T18', 18, 3], ['Bull', 25, 2]]) { const [x, y] = regionCenter(n, m); named[l] = exp(x, y); }
  const bx = mean(O.map(o => o[0])), by = mean(O.map(o => o[1]));
  const sd = Math.sqrt(mean(O.map(([dx, dy]) => (dx - bx) ** 2 + (dy - by) ** 2)) / 2);
  // nejbližší pojmenovaný cíl k nejlepšímu místu
  let lab = null, near = 1e9;
  for (let n = 1; n <= 20; n++) { const [x, y] = regionCenter(n, 3), d = Math.hypot(best.x - x, best.y - y); if (d < near) { near = d; lab = 'T' + n; } }
  if (Math.hypot(best.x, best.y) < near) { near = Math.hypot(best.x, best.y); lab = 'Bull'; }
  if (near > 25) { const s = scoreAt(best.x, best.y); lab = s.seg === 25 ? 'Bull' : (s.mult === 3 ? 'T' : s.mult === 2 ? 'D' : '') + s.seg; }
  return { n: O.length, t20, best, bestLabel: lab, named, bias: [bx, by], sd, offs: O };
}
// slovní popis posunu (x doprava, y dolů)
export function biasText([bx, by]) {
  const parts = [];
  if (Math.abs(bx) < 4 && Math.abs(by) < 4) return 'v průměru přímo na střed T20';
  if (Math.abs(bx) >= 4) parts.push(`${Math.round(Math.abs(bx))} mm ${bx < 0 ? 'vlevo' : 'vpravo'}`);
  if (Math.abs(by) >= 4) parts.push(`${Math.round(Math.abs(by))} mm ${by > 0 ? 'dolů' : 'nahoru'}`);
  return parts.join(' a ') + ' od středu T20';
}
