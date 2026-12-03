// Doporučené zavření pro X01.
const FIN_PREF = { 40: 0, 32: 0, 36: 1, 16: 1, 24: 1, 20: 1, 28: 2, 12: 2, 8: 2, 4: 3, 50: 3 };

function allDarts() {
  const a = [];
  for (let n = 20; n >= 1; n--) a.push({ l: 'T' + n, v: 3 * n, m: 3, p: n === 20 ? 1 : n === 19 ? 1.5 : n >= 17 ? 2 : 3 });
  for (let n = 20; n >= 1; n--) a.push({ l: String(n), v: n, m: 1, p: 1 });
  a.push({ l: '25', v: 25, m: 1, p: 3 });
  for (let n = 20; n >= 1; n--) a.push({ l: 'D' + n, v: 2 * n, m: 2, p: 4 });
  a.push({ l: 'Bull', v: 50, m: 2, p: 4 });
  return a;
}
const DARTS = allDarts();

// osobní úspěšnost hráčů na doubly: jméno -> { D16: [pokusy, zásahy], ... }
const PERSONAL = new Map();
let pver = 0;
export function setPersonal(name, targets) {
  const m = {};
  for (const [k, v] of Object.entries(targets || {})) if (/^(D\d+|Bull)$/.test(k) && v[0] >= 6) m[k] = v[1] / v[0];
  if (Object.keys(m).length >= 2) PERSONAL.set(name, m); else PERSONAL.delete(name);
  pver++;
}
export const hasPersonal = name => PERSONAL.has(name);
function finishers(outMode, who) {
  const me = who && PERSONAL.get(who);
  return DARTS.filter(d => outMode === 'single' ? true : outMode === 'master' ? d.m >= 2 : d.m === 2)
    .map(d => {
      let p = d.m === 2 ? (FIN_PREF[d.v] ?? 3) : d.m === 3 ? 3 : 2;
      // vlastní statistika: oblíbený double (vysoká úspěšnost) má malou penalizaci, neoblíbený velkou
      if (me && d.m === 2 && me[d.l] != null) p = (1 - me[d.l]) * 3;
      else if (me && d.m === 2) p += 1.5;
      return { ...d, p };
    });
}

const cache = new Map();
export function checkout(rem, dartsLeft = 3, outMode = 'double', who = null) {
  if (who && !PERSONAL.has(who)) who = null;
  const key = rem + '|' + dartsLeft + '|' + outMode + '|' + (who ? who + pver : '');
  if (cache.has(key)) return cache.get(key);
  let best = null;
  const fins = finishers(outMode, who);
  const consider = (route, pen) => { if (!best || route.length < best.r.length || (route.length === best.r.length && pen < best.pen)) best = { r: route, pen }; };
  for (const f of fins) if (f.v === rem) consider([f.l], f.p);
  if (!best && dartsLeft >= 2) {
    for (const a of DARTS) for (const f of fins) if (a.v + f.v === rem) consider([a.l, f.l], a.p + f.p);
  }
  if (!best && dartsLeft >= 3) {
    for (const a of DARTS) {
      if (a.v >= rem) continue;
      for (const b of DARTS) {
        if (a.v + b.v >= rem) continue;
        const need = rem - a.v - b.v;
        for (const f of fins) if (f.v === need) consider([a.l, b.l, f.l], a.p + b.p + f.p + (b.v > a.v ? 0.5 : 0));
      }
    }
  }
  const res = best ? best.r.join(' ') : null;
  cache.set(key, res);
  return res;
}

// Je možné zavřít jednou šipkou? Vrací označení cíle (např. D16).
export function oneDartTarget(rem, outMode = 'double') {
  if (outMode === 'double' || outMode === 'master') {
    if (rem === 50) return 'Bull';
    if (rem >= 2 && rem <= 40 && rem % 2 === 0) return 'D' + rem / 2;
    if (outMode === 'master' && rem <= 60 && rem % 3 === 0) return 'T' + rem / 3;
  }
  return null;
}
