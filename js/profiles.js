// Profily hráčů a jejich cíle. Profil je svázaný se statistikami přes jméno hráče.
const KEY = 'sipky.profiles';
export const COLORS = ['#ffd25e', '#4fc3f7', '#ff7a6e', '#7ee08a', '#c08cff', '#ffa24c', '#f06ab0', '#e8e8e8'];

const ls = () => (typeof localStorage !== 'undefined' ? localStorage : null);
export function loadProfiles() { try { return JSON.parse(ls()?.getItem(KEY)) || []; } catch { return []; } }
export function saveProfiles(list) { try { ls()?.setItem(KEY, JSON.stringify(list)); } catch { } try { dispatchEvent(new Event('sipky-profiles')); } catch { } }
export function profileByName(name) { return loadProfiles().find(p => p.name === name) || remoteProfile(name); }
// profily ze spárovaných telefonů (kamarád, ségra): jméno, barva, sady šipek – jen pro hru, cíle mají u sebe
export function remoteProfiles() {
  let fr = []; try { fr = JSON.parse(ls()?.getItem('sipky.friends')) || []; } catch { }
  const mine = new Set(loadProfiles().map(p => p.name.toLowerCase())), seen = new Set(), out = [];
  for (const f of fr) for (const p of f.profs || []) {
    const k = p.name.toLowerCase(); if (mine.has(k) || seen.has(k)) continue;
    seen.add(k); out.push({ ...p, id: 'r:' + p.name, goals: [], remote: true, from: f.name, fid: f.id });
  }
  return out;
}
const remoteProfile = name => remoteProfiles().find(p => p.name === name) || null;
// co se o mých profilech pošle spárovaným telefonům
export const shareProfiles = () => loadProfiles().slice(0, 8).map(p => ({ name: p.name, color: p.color, darts: (p.darts || []).slice(0, 6).map(d => ({ id: String(d.id), name: String(d.name).slice(0, 24) })), dart: p.dart }));

export function addProfile(name) {
  const list = loadProfiles();
  name = String(name || '').trim().slice(0, 24);
  if (!name) return { err: 'Zadej jméno' };
  if (list.some(p => p.name.toLowerCase() === name.toLowerCase())) return { err: 'Profil s tímhle jménem už je' };
  const p = { id: Date.now().toString(36), name, color: COLORS[list.length % COLORS.length], created: Date.now(), goals: [] };
  list.push(p); saveProfiles(list);
  return { profile: p };
}
export function updateProfile(id, fn) {
  const list = loadProfiles(), p = list.find(q => q.id === id);
  if (!p) return null;
  fn(p); saveProfiles(list); return p;
}
export function deleteProfile(id) { saveProfiles(loadProfiles().filter(p => p.id !== id)); }

// ---------- cíle ----------
// value(st, hist, name, goal) -> číslo nebo null (zatím nehráno); higher = větší je lepší
const avgLast = (st, n) => { const t = st.trend.slice(-n); return t.length ? t.reduce((a, b) => a + b.v, 0) / t.length : null; };
const dblPct = st => {
  let a = 0, h = 0;
  for (const [k, [att, hit]] of Object.entries(st.targets || {})) if (/^D\d+$/.test(k)) { a += att; h += hit; }
  return a ? h / a * 100 : null;
};
export const GOAL_TYPES = {
  avg: { label: 'Průměr na 3 šipky', hint: 'X01, posledních 10 her', presets: [40, 50, 60, 70, 80, 90], higher: true, fmt: v => v.toFixed(1), value: st => avgLast(st, 10) },
  coPct: { label: 'Úspěšnost zavírání', hint: 'X01, % pokusů na zavření', presets: [20, 25, 30, 40, 50], higher: true, unit: ' %', fmt: v => Math.round(v), value: st => st.x01.coAtt ? st.x01.coHit / st.x01.coAtt * 100 : null },
  dblPct: { label: 'Úspěšnost na doubly', hint: 'všechny hry, % šipek na double', presets: [15, 20, 30, 40, 50], higher: true, unit: ' %', fmt: v => Math.round(v), value: dblPct },
  hiCo: { label: 'Nejvyšší zavření', hint: 'X01', presets: [60, 80, 100, 120, 140, 170], higher: true, fmt: v => Math.round(v), value: st => st.x01.games ? st.x01.hiCo : null },
  bestLeg: { label: 'Leg na nejvýš … šipek', hint: 'X01, nejlepší vyhraný leg', presets: [30, 24, 21, 18, 15, 12, 9], higher: false, unit: ' šipek', fmt: v => Math.round(v), value: st => st.x01.bestLeg },
  n180: { label: 'Počet 180', hint: 'od založení cíle', presets: [1, 3, 5, 10, 25], higher: true, fmt: v => Math.round(v), value: (st, hist, name, g) => countSince(hist, name, g.created, s => s.t180 || 0) },
  n100: { label: 'Náhozů 100+', hint: 'od založení cíle', presets: [10, 25, 50, 100], higher: true, fmt: v => Math.round(v), value: (st, hist, name, g) => countSince(hist, name, g.created, s => (s.t100 || 0) + (s.t140 || 0) + (s.t180 || 0)) },
  mpr: { label: 'Kriket: značek na kolo', hint: 'MPR, všechny hry kriketu', presets: [1.5, 2, 2.5, 3, 3.5], higher: true, fmt: v => v.toFixed(2), value: st => st.cricket.rounds ? st.cricket.marks / st.cricket.rounds : null },
  week: { label: 'Her za týden', hint: 'posledních 7 dní', presets: [3, 5, 7, 10, 20], higher: true, fmt: v => Math.round(v), value: (st, hist, name) => hist.filter(r => r.sum && r.sum[name] && r.date > Date.now() - 7 * 864e5).length },
};
function countSince(hist, name, since, f) {
  let n = 0;
  for (const r of hist) if (r.date >= since && r.sum && r.sum[name]) n += f(r.sum[name]);
  return n;
}

// stav cíle: { value, pct 0..1, done }
export function goalState(goal, st, hist, name) {
  const T = GOAL_TYPES[goal.type];
  if (!T) return null;
  const v = T.value(st, hist, name, goal);
  if (v == null || !isFinite(v)) return { value: null, pct: 0, done: !!goal.doneAt };
  const done = T.higher ? v >= goal.target : v <= goal.target && v > 0;
  const pct = T.higher ? Math.min(1, Math.max(0, v / goal.target)) : Math.min(1, goal.target / v);
  return { value: v, pct, done: done || !!goal.doneAt };
}
export function goalText(goal) {
  const T = GOAL_TYPES[goal.type];
  if (!T) return '';
  if (goal.type === 'bestLeg') return `Leg na nejvýš ${goal.target} šipek`;
  return `${T.label} ${T.higher ? '≥' : '≤'} ${goal.target}${T.unit || ''}`;
}
export function fmtValue(goal, v) { const T = GOAL_TYPES[goal.type]; return v == null ? '–' : T.fmt(v) + (T.unit || ''); }

// po uložené hře: označí nově splněné cíle a vrátí je [{ name, goal }]
export function checkGoals(names, statsOf, hist) {
  const list = loadProfiles(), fresh = [];
  for (const p of list) {
    if (!names.includes(p.name)) continue;
    const st = statsOf(p.name);
    for (const g of p.goals) {
      if (g.doneAt) continue;
      const s = goalState(g, st, hist, p.name);
      if (s && s.value != null && s.done) { g.doneAt = Date.now(); fresh.push({ name: p.name, goal: g }); }
    }
  }
  if (fresh.length) saveProfiles(list);
  return fresh;
}
