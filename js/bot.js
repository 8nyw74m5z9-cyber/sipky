// Počítač jako soupeř: míří podle hry a hází s náhodným rozptylem podle úrovně.
import { makeDart, regionCenter } from './board.js';
import { hint, GAMES } from './games.js';

// úroveň = přibližný průměr na 3 šipky v X01; sigma = rozptyl v mm (nakalibrováno simulací)
export const BOT_LEVELS = [[40, 'Začátečník'], [60, 'Hospodský'], [80, 'Ligový'], [100, 'Profík']];
const SIGMA = { 25: 35, 30: 30, 35: 23, 40: 19.5, 60: 13.2, 80: 8.8, 100: 6.5 };
// „Stín“ = soupeř hrající tvým průměrem z minulého měsíce (i s tvou typickou odchylkou od T20)
export const BOT_RE = /^(?:Počítač|Stín .+) (\d+)$/;
export const isGhost = n => /^Stín .+ \d+$/.test(n || '');
export const ghostName = (name, lvl) => `Stín ${name} ${lvl}`;
const GKEY = 'sipky.ghost';
const ghosts = () => { try { return JSON.parse(localStorage.getItem(GKEY)) || {}; } catch { return {}; } };
export function setGhost(name, bias) { const g = ghosts(); g[name] = bias; localStorage.setItem(GKEY, JSON.stringify(g)); }
export const isBot = n => BOT_RE.test(n || '');
export const botLevel = n => { const m = BOT_RE.exec(n || ''); return m ? +m[1] : 0; };
export const botName = lvl => `Počítač ${lvl}`;

function gauss(rnd) { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
export function sigmaFor(lvl) {
  const ks = Object.keys(SIGMA).map(Number).sort((a, b) => a - b);
  if (lvl <= ks[0]) return SIGMA[ks[0]];
  for (let i = 1; i < ks.length; i++) if (lvl <= ks[i]) { const a = ks[i - 1], b = ks[i], t = (lvl - a) / (b - a); return SIGMA[a] + (SIGMA[b] - SIGMA[a]) * t; }
  return SIGMA[ks[ks.length - 1]];
}
export function setSigma(m) { Object.assign(SIGMA, m); }

const lab = label => {
  if (!label) return null;
  if (label === 'Bull') return [25, 2];
  if (label === '25') return [25, 1];
  const m = label[0] === 'T' ? 3 : label[0] === 'D' ? 2 : 1;
  return [parseInt(m === 1 ? label : label.slice(1)), m];
};
// kam mířit: [číslo, násobek]
export function botAim(g) {
  const p = g.players[g.cur];
  const h = hint(g) || '';
  const route = /([TD]?\d+|Bull)(?:\s|$)/.exec(h.replace(/^[^:]*:\s*/, ''));
  switch (g.type) {
    case 'x01': if (g.bullup) return [25, 2]; return p.opened === false ? [20, 2] : (p.score <= 170 && route ? lab(route[1]) : p.score > 60 || p.score < 2 ? [20, 3] : [p.score > 40 ? p.score - 32 : p.score % 2 ? 1 : p.score / 2, p.score > 40 ? 1 : p.score % 2 ? 1 : 2]);
    case 'ttt': { const fr = g.own.map((o, i) => o == null ? i : -1).filter(i => i >= 0); const c = Math.random() < 0.3 ? fr[Math.floor(Math.random() * fr.length)] : GAMES.ttt.best(g, g.cur); const n = g.grid[c]; return n === 25 ? [25, 2] : [n, g.opts.need > 1 ? 3 : 1]; }
    case 'c121': case 'checkouts': case 'catch40': return route ? lab(route[1]) : [20, 3];
    case 'cricket': case 'mickey': {
      const keys = g.type === 'cricket' ? [20, 19, 18, 17, 16, 15, 25] : [20, 19, 18, 17, 16, 15, 14, 13, 12, 'D', 'T', 'B'];
      const open = keys.find(k => (p.marks[k] || 0) < 3);
      if (open == null) return [20, 3];
      if (open === 'D') return [20, 2]; if (open === 'T') return [20, 3]; if (open === 'B' || open === 25) return [25, 2];
      return [open, 3];
    }
    case 'atc': case 'doubles': {
      const seq = g.seq || [...Array(20)].map((_, i) => i + 1).concat(g.opts.bull ? [25] : []);
      const n = seq[p.pos] ?? 25, m = g.type === 'doubles' || g.opts.mode === 'double' ? 2 : g.opts.mode === 'triple' ? 3 : 1;
      return [n, n === 25 ? Math.min(m, 2) : m];
    }
    case 'bobs27': { const s = [...Array(20)].map((_, i) => i + 1).concat(25); return [s[p.idx], 2]; }
    case 'shanghai': case 'baseball': return [g.round, 3];
    case 'golf': return [((g.round - 1) % 20) + 1, 2];
    case 'killer': { if (!p.killer) return [p.num, 2]; const o = g.players.find((q, i) => i !== g.cur && q.lives > 0); return o ? [o.num, 2] : [20, 1]; }
    case 'halveit': { const t = route ? lab(route[1]) : null; return t || [20, 3]; }
    default: return [20, 3];
  }
}
export function botDart(g, rnd = Math.random) {
  const [n, m] = botAim(g), s = sigmaFor(botLevel(g.players[g.cur].name));
  const [x, y] = regionCenter(n, m || 1);
  const b = isGhost(g.players[g.cur].name) && typeof localStorage !== 'undefined' ? ghosts()[g.players[g.cur].name] || [0, 0] : [0, 0];
  return makeDart(x + b[0] + gauss(rnd) * s, y + b[1] + gauss(rnd) * s, 'bot');
}
