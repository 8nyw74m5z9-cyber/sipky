// Kouč: z bodů postavy (MediaPipe Pose, 33 bodů) pozná hod a ohodnotí techniku.
// Telefon stojí bokem k hráči, na straně házející ruky. Všechny vzdálenosti se dělí délkou trupu (rameno–kyčel),
// takže nezáleží na tom, jak daleko telefon stojí.

const SIDE = { R: { s: 12, e: 14, w: 16, h: 24 }, L: { s: 11, e: 13, w: 15, h: 23 } };
const NOSE = 0;

// hranice: [dobré, ještě ujde]; lower = menší je lepší
export const METRICS = {
  elbow: { name: 'Loket', lower: true, lim: [0.12, 0.22], unit: '', tip: 'Drž loket na místě, hýbe se jen předloktí.' },
  head: { name: 'Hlava', lower: true, lim: [0.06, 0.12], unit: '', tip: 'Hlavu drž v klidu, oči na cíli.' },
  body: { name: 'Tělo', lower: true, lim: [0.08, 0.15], unit: '', tip: 'Nehýbej tělem, váha zůstává na přední noze.' },
  follow: { name: 'Dotažení', lower: false, lim: [160, 145], unit: '°', tip: 'Dotáhni ruku k terči, prsty míří na cíl.' },
  drop: { name: 'Ruka po hodu', lower: true, lim: [0.25, 0.5], unit: '', tip: 'Po odhodu nestahuj ruku hned dolů, nech ji chvíli nataženou.' },
  release: { name: 'Bod puštění', lower: true, lim: [0.08, 0.15], unit: '', tip: 'Pouštěj šipku pořád ve stejném bodě.' },
  cock: { name: 'Nápřah', lower: true, lim: [8, 15], unit: '°', tip: 'Nápřah pořád stejně hluboko.' },
  tempo: { name: 'Tempo', lower: true, lim: [0.15, 0.3], unit: '', tip: 'Házej pořád stejným tempem, nespěchej.' },
};
export function grade(k, v) {
  const M = METRICS[k];
  if (v == null || !isFinite(v)) return null;
  if (M.lower) return v <= M.lim[0] ? 2 : v <= M.lim[1] ? 1 : 0;
  return v >= M.lim[0] ? 2 : v >= M.lim[1] ? 1 : 0;
}

const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function angle(s, e, w) {
  const ax = s.x - e.x, ay = s.y - e.y, bx = w.x - e.x, by = w.y - e.y;
  const c = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1);
  return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

export class Coach {
  // pts = 33 bodů {x, y, visibility} v pixelech
  constructor({ hand = 'R', onThrow = () => { } } = {}) {
    this.hand = hand; this.onThrow = onThrow;
    this.buf = []; this.throws = []; this.T = null; this.pend = null; this.cool = 0;
    this.visible = false;
  }
  push(t, pts) {
    const p = i => pts[i] || { x: 0, y: 0, visibility: 0 };
    // když je zvolená ruka dlouho schovaná a druhá jasně vidět (zrcadlení, telefon z druhé strany), přepne se
    const sv = k => Math.min(...['s', 'e', 'w'].map(q => p(SIDE[k][q]).visibility ?? 1));
    const other = this.hand === 'R' ? 'L' : 'R';
    this.swapN = sv(other) > sv(this.hand) + 0.25 ? (this.swapN || 0) + 1 : 0;
    if (this.swapN > 45 && !this.pend) { this.hand = other; this.swapN = 0; this.buf = []; this.onSwap && this.onSwap(other); }
    const S = SIDE[this.hand];
    const s = p(S.s), e = p(S.e), w = p(S.w), h = p(S.h), n = p(NOSE);
    const vis = Math.min(s.visibility ?? 1, e.visibility ?? 1, w.visibility ?? 1, h.visibility ?? 1);
    this.visible = vis > 0.4;
    if (!this.visible) return;
    const T = d2(s, h);
    if (T < 10) return;
    this.T = this.T ? this.T * 0.95 + T * 0.05 : T;
    const prev = this.buf[this.buf.length - 1];
    const f = { t, s: { ...s }, e: { ...e }, w: { ...w }, h: { ...h }, n: { ...n }, nv: n.visibility ?? 1, ang: angle(s, e, w), spd: 0 };
    if (prev && t > prev.t) f.spd = d2(w, prev.w) / this.T / ((t - prev.t) / 1000);
    this.buf.push(f);
    while (this.buf.length && this.buf[0].t < t - 2500) this.buf.shift();

    if (this.pend && t >= this.pend.tCock + 900) {
      const r = this.analyze(this.pend); this.pend = null;
      if (r) { this.cool = r.t + 700; this.throws.push(r); this.onThrow(r); }
    }
    if (!this.pend && t > this.cool) this.detect(t);
  }
  // hod: loket se z ohnutí (< 110°) během půl vteřiny rychle natáhne (> 140°), zápěstí se rychle pohne, ruka je nahoře
  detect(t) {
    const B = this.buf, f = B[B.length - 1];
    if (f.ang < 140) return;
    const win = B.filter(q => q.t >= t - 600);
    let cock = win[0];
    for (const q of win) if (q.ang < cock.ang) cock = q;
    if (cock.ang > 110) return;
    if (f.w.y > f.s.y + 0.3 * this.T) return; // ruka dole – nejspíš ne hod (např. vytahování šipek)
    this.pend = { tCock: cock.t }; // bod puštění se dohledá, až švih doběhne
  }
  analyze({ tCock }) {
    const B = this.buf, T = this.T;
    // puštění = nejrychlejší zápěstí do půl vteřiny po nápřahu
    let relF = null;
    for (const q of B) if (q.t > tCock && q.t <= tCock + 500 && (!relF || q.spd > relF.spd)) relF = q;
    if (!relF || relF.spd < 2.5) return null;
    const tRel = relF.t;
    const at = tt => B.reduce((a, q) => Math.abs(q.t - tt) < Math.abs(a.t - tt) ? q : a, B[0]);
    const cock = at(tCock), rel = at(tRel), late = at(tRel + 300);
    const span = B.filter(q => q.t >= tCock - 200 && q.t <= tRel + 300);
    if (span.length < 4) return null;
    const after = B.filter(q => q.t >= tRel && q.t <= tRel + 400);
    const maxDisp = (key, from) => Math.max(...span.map(q => d2(q[key], from[key]))) / T;
    const m = {};
    m.elbow = Math.hypot(rel.e.x - cock.e.x, Math.max(0, rel.e.y - cock.e.y)) / T;
    const headOk = span.every(q => q.nv > 0.4);
    m.head = headOk ? maxDisp('n', cock) : null;
    m.body = Math.max(maxDisp('h', cock), 0.7 * maxDisp('s', cock));
    m.follow = Math.max(...after.map(q => q.ang));
    m.drop = (late.w.y - rel.w.y) / T;
    const rp = { x: (rel.w.x - rel.s.x) / T, y: (rel.w.y - rel.s.y) / T };
    // tempo = od začátku nápřahu (loket ještě o 20° víc natažený) po puštění
    let start = cock;
    for (const q of B) if (q.t < tCock && q.ang >= cock.ang + 20) start = q;
    const tempo = tRel - start.t, cockAng = cock.ang;
    // stálost proti předchozím hodům (od 3. hodu)
    const prev = this.throws.slice(-10);
    if (prev.length >= 2) {
      m.release = Math.hypot(rp.x - mean(prev.map(p => p.rp.x)), rp.y - mean(prev.map(p => p.rp.y)));
      m.cock = Math.abs(cockAng - mean(prev.map(p => p.cockAng)));
      const mt = mean(prev.map(p => p.tempo));
      m.tempo = mt ? Math.abs(tempo - mt) / mt : null;
    }
    const g = {};
    for (const k of Object.keys(m)) { const x = grade(k, m[k]); if (x != null) g[k] = x; }
    const gs = Object.values(g);
    const score = gs.length ? Math.round(mean(gs) / 2 * 100) : null;
    const trail = span.map(q => [q.w.x, q.w.y]);
    return { t: tRel, m, g, score, rp, tempo, cockAng, speed: rel.spd, trail, n: this.throws.length + 1 };
  }
  // rada po hodu: chyba, která se opakuje ve 2 ze 3 posledních hodů; jinak občas pochvala
  advice() {
    const L = this.throws.slice(-3), last = L[L.length - 1];
    if (!last) return null;
    this.said = this.said || {};
    const cnt = {};
    for (const r of L) for (const [k, v] of Object.entries(r.g)) if (v === 0) cnt[k] = (cnt[k] || 0) + 1;
    const order = Object.keys(METRICS);
    const bad = Object.keys(cnt).filter(k => cnt[k] >= 2 && last.g[k] === 0 && (this.said[k] == null || last.n - this.said[k] >= 4))
      .sort((a, b) => cnt[b] - cnt[a] || order.indexOf(a) - order.indexOf(b));
    if (bad.length) { this.said[bad[0]] = last.n; return { kind: 'tip', key: bad[0], text: METRICS[bad[0]].tip }; }
    if (last.score >= 90 && (this.said.good == null || last.n - this.said.good >= 5)) { this.said.good = last.n; return { kind: 'good', text: ['Dobrý hod.', 'Přesně takhle.', 'Tak to drž.'][last.n % 3] }; }
    return null;
  }
  summary() {
    const R = this.throws;
    if (!R.length) return null;
    const per = {};
    for (const k of Object.keys(METRICS)) {
      const v = R.map(r => r.g[k]).filter(x => x != null);
      if (v.length) per[k] = { good: v.filter(x => x === 2).length / v.length, bad: v.filter(x => x === 0).length / v.length, n: v.length };
    }
    const worst = Object.entries(per).filter(([, p]) => p.bad > 0.2).sort((a, b) => b[1].bad - a[1].bad)[0];
    return { throws: R.length, score: Math.round(mean(R.map(r => r.score).filter(x => x != null))), per, worst: worst ? worst[0] : null };
  }
}
