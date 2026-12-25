// Kouč: z bodů postavy (MediaPipe Pose, 33 bodů) pozná hod a ohodnotí techniku.
// Telefon stojí bokem k hráči, na straně házející ruky. Všechny vzdálenosti se dělí délkou trupu (rameno–kyčel),
// takže nezáleží na tom, jak daleko telefon stojí.

// a = kotník na straně házející ruky (přední noha), b = druhý kotník (zadní noha)
const SIDE = { R: { s: 12, e: 14, w: 16, h: 24, a: 28, b: 27 }, L: { s: 11, e: 13, w: 15, h: 23, a: 27, b: 28 } };
const NOSE = 0;

// Zásady podle trenérských webů a studií (zdroje v SOURCES). Hranice: [dobré, ještě ujde]; lower = menší je lepší.
// Stálost (bod puštění, nápřah, tempo) se od 5. hodu měří proti vlastním hodům: odchylka v násobcích tvého rozptylu
// (do 1 dobře, do 2 ujde). Studie říká, že nejde o „ideální úhel“, ale o opakovatelný pohyb.
export const METRICS = {
  elbow: { name: 'Loket', lower: true, lim: [0.12, 0.22], src: ['azd', 'bolo', 'arx'], tip: 'Drž loket na místě, při nápřahu se nesmí hýbat ani padat.', why: 'Loket je osa hodu. Když padá, jdou šipky dolů, když uhýbá do strany, jdou šikmo.' },
  reach: { name: 'Loket při dotažení', lower: true, lim: [0.2, 0.35], src: ['azd', 'bolo'], tip: 'Při dotažení zvedni loket až do výšky ramene, ruka pak míří na cíl.', why: 'Loket začíná pod ramenem a do výšky ramene se zvedne až při plném natažení.' },
  follow: { name: 'Dotažení', lower: false, lim: [160, 145], src: ['dl', 'bolo'], tip: 'Dotáhni ruku k terči, na konci prsty míří na cíl.', why: 'Dotažená ruka udrží stejný směr a bod puštění pak nemusí být úplně přesný.' },
  drop: { name: 'Ruka po hodu', lower: true, lim: [0.25, 0.5], src: ['dl'], tip: 'Po hodu nestahuj ruku hned dolů, nech ji chvíli nataženou.', why: 'Stažení ruky už během puštění strhává šipku.' },
  smooth: { name: 'Plynulost', lower: false, lim: [1.3, 0.9], src: ['bolo', 'arx'], tip: 'Nápřah dělej pomalu, pak plynule zrychli, neškubej.', why: 'Pomalý nápřah a plynulé zrychlení dopředu. Prudký nápřah dává nestálé puštění.' },
  head: { name: 'Hlava', lower: true, lim: [0.06, 0.12], src: ['arx', 'dl'], tip: 'Hlavu drž v klidu, oči na cíli, hýbe se jen ruka.', why: 'Oko, šipka a cíl mají být v jedné linii. Kývnutí hlavou ji rozbije.' },
  body: { name: 'Tělo', lower: true, lim: [0.08, 0.15], src: ['sz', 'bolo', 'arx'], tip: 'Tělo drž v klidu, nehoupej se ani se nenatahuj k terči.', why: 'Pohyb těla posílá šipky do strany. Hýbat se má jen ruka.' },
  feet: { name: 'Nohy', lower: true, lim: [0.05, 0.1], src: ['azd', 'bolo'], tip: 'Nohy drž na místě, zadní noha se při hodu nesmí zvednout ani posunout.', why: 'Stabilní nohy jsou základ stálého hodu.' },
  lean: { name: 'Váha vpřed', lower: false, lim: [-0.03, -0.1], src: ['azd', 'sz', 'bolo'], tip: 'Váhu dej na přední nohu a mírně se nakloň nad čáru, ne dozadu.', why: 'Asi 80 % váhy na přední noze, tělo lehce nad čarou.' },
  release: { name: 'Bod puštění', lower: true, lim: [1, 2], src: ['bolo', 'arx'], tip: 'Pouštěj šipku pořád ve stejném bodě.', why: 'Stejný pohyb, stejný výsledek. Rozdílné puštění znamená rozptyl na terči.' },
  cock: { name: 'Nápřah', lower: true, lim: [1, 2], src: ['arx'], tip: 'Nápřah pořád stejně hluboko.', why: 'Hloubka nápřahu mění rychlost i bod puštění.' },
  tempo: { name: 'Tempo', lower: true, lim: [1, 2], src: ['azd', 'arx'], tip: 'Házej pořád stejným tempem, nezdržuj se dlouho mířením.', why: 'Stálý rytmus. Profíci hodí tři šipky zhruba za 10 sekund.' },
};
export const SOURCES = {
  azd: ['A-Z Darts: The 4 keys of dart form', 'https://a-zdarts.com/blogs/all/the-4-keys-of-dart-form-that-no-one-tells-you'],
  bolo: ['Bolo: Throwing Errors', 'https://pages.cs.wisc.edu/~bolo/darts/throw_errors.html'],
  dl: ['DARTSLIVE: How to throw', 'https://dartslive.com/beginner/en/throwing'],
  sz: ['Univ. Szeged: The dart stance', 'https://eta.bibl.u-szeged.hu/1272/2/indooroutdoor_eng/www.jgypk.hu/tamop13e/tananyag_html/indooroutdoor_eng/the_dart_stance.html'],
  arx: ['Chen a kol. 2026: Toward Personalized Darts Training (arXiv)', 'https://arxiv.org/html/2604.01130v2'],
  nasu: ['Nasu a kol. 2014: Two Types of Motor Strategy for Accurate Dart Throwing', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3922883/'],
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
    const s = p(S.s), e = p(S.e), w = p(S.w), h = p(S.h), n = p(NOSE), fa = p(S.a), fb = p(S.b);
    const vis = Math.min(s.visibility ?? 1, e.visibility ?? 1, w.visibility ?? 1, h.visibility ?? 1);
    this.visible = vis > 0.4;
    if (!this.visible) return;
    const T = d2(s, h);
    if (T < 10) return;
    this.T = this.T ? this.T * 0.95 + T * 0.05 : T;
    const prev = this.buf[this.buf.length - 1];
    const f = { t, s: { ...s }, e: { ...e }, w: { ...w }, h: { ...h }, n: { ...n }, nv: n.visibility ?? 1, ang: angle(s, e, w), spd: 0, fa: { ...fa }, fb: { ...fb }, fv: Math.min(fa.visibility ?? 1, fb.visibility ?? 1) };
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
    // stabilita kolem puštění (studie měří okno těsně před a po puštění)
    const stab = B.filter(q => q.t >= tRel - 200 && q.t <= tRel + 200);
    const maxDisp = (arr, key, from) => Math.max(...arr.map(q => d2(q[key], from[key]))) / T;
    // začátek nápřahu = kdy loket začal opouštět úhel míření (85 % cesty z míření do nápřahu)
    const pre = B.filter(q => q.t >= tCock - 800 && q.t < tCock);
    const aim = pre.length ? Math.max(...pre.map(q => q.ang)) : cock.ang;
    let start = cock;
    for (const q of pre) if (q.ang >= cock.ang + 0.85 * (aim - cock.ang)) start = q;
    const m = {};
    const back = B.filter(q => q.t >= start.t && q.t <= tCock);
    m.elbow = Math.max(back.length ? maxDisp(back, 'e', start) : 0, Math.hypot(rel.e.x - cock.e.x, Math.max(0, rel.e.y - cock.e.y)) / T);
    const s0 = at(tRel - 200);
    m.head = stab.every(q => q.nv > 0.4) ? maxDisp(stab, 'n', s0) : null;
    m.body = Math.max(maxDisp(stab, 'h', s0), 0.7 * maxDisp(stab, 's', s0));
    let ext = after[0];
    for (const q of after) if (q.ang > ext.ang) ext = q;
    m.follow = ext.ang;
    m.reach = (ext.e.y - ext.s.y) / T;
    m.drop = (late.w.y - rel.w.y) / T;
    m.feet = span.every(q => q.fv > 0.4) ? Math.max(maxDisp(span, 'fa', span[0]), maxDisp(span, 'fb', span[0])) : null;
    const dir = Math.sign(rel.w.x - cock.w.x) || 1; // směr k terči
    m.lean = (rel.s.x - rel.h.x) * dir / T;
    const backT = tCock - start.t, fwdT = tRel - tCock;
    m.smooth = backT > 0 && fwdT > 0 ? backT / fwdT : null;
    const rp = { x: (rel.w.x - rel.s.x) / T, y: (rel.w.y - rel.s.y) / T };
    const tempo = tRel - start.t, cockAng = cock.ang;
    // stálost proti vlastním hodům: odchylka / tvůj rozptyl (do 5 hodů pevný odhad rozptylu)
    const prev = this.throws.slice(-12);
    if (prev.length >= 2) {
      const sd = (a, floor, fix) => { if (a.length < 5) return fix; const mu = mean(a); return Math.max(floor, Math.sqrt(mean(a.map(x => (x - mu) ** 2)))); };
      const dx = prev.map(q => q.rp.x), dy = prev.map(q => q.rp.y), mx = mean(dx), my = mean(dy);
      const rd = prev.map(q => Math.hypot(q.rp.x - mx, q.rp.y - my));
      m.release = Math.hypot(rp.x - mx, rp.y - my) / sd(rd, 0.04, 0.08);
      const ca = prev.map(q => q.cockAng);
      m.cock = Math.abs(cockAng - mean(ca)) / sd(ca, 4, 8);
      const tp = prev.map(q => q.tempo), mt = mean(tp);
      m.tempo = mt ? Math.abs(tempo - mt) / sd(tp, 0.08 * mt, 0.15 * mt) : null;
    }
    const g = {};
    for (const k of Object.keys(m)) { const x = grade(k, m[k]); if (x != null) g[k] = x; }
    const gs = Object.values(g);
    const score = gs.length ? Math.round(mean(gs) / 2 * 100) : null;
    const trail = span.map(q => [q.w.x, q.w.y]);
    return { t: tRel, m, g, score, rp, tempo, cockAng, speed: rel.spd, trail, shape: this.shape(cock, rel, ext, dir, span, tRel), n: this.throws.length + 1 };
  }
  // postoj a dráha ruky pro rozbor: souřadnice od kyčle v délkách trupu, terč vždy vpravo (x+), nahoru y+
  shape(cock, rel, ext, dir, span, tRel) {
    const T = this.T, o = rel.h, q = p => [(p.x - o.x) * dir / T, (o.y - p.y) / T];
    const pose = f => ({ n: f.nv > 0.4 ? q(f.n) : null, s: q(f.s), e: q(f.e), w: q(f.w), h: q(f.h), a: f.fv > 0.4 ? q(f.fa) : null, b: f.fv > 0.4 ? q(f.fb) : null });
    const R = pose(rel);
    // směr ruky v puštění: přímka proložená zápěstím těsně kolem nejrychlejšího bodu
    let near = span.filter(f => Math.abs(f.t - tRel) <= 45); if (near.length < 3) { const i = span.indexOf(rel); near = span.slice(Math.max(0, i - 1), i + 2); }
    const P = near.map(f => [f.t, ...q(f.w)]), k = P.length, mt = mean(P.map(p => p[0]));
    const den = P.reduce((a, p) => a + (p[0] - mt) ** 2, 0), sl = i => den ? P.reduce((a, p) => a + (p[0] - mt) * p[i], 0) / den : 0;
    const vx = sl(1), vy = sl(2);
    const out = { cock: pose(cock), rel: R, trail: span.map(f => [...q(f.w), f.t <= tRel ? 0 : 1]) };
    out.dir = k > 1 && Math.hypot(vx, vy) > 0 && vx > 0 ? Math.atan2(vy, vx) * 180 / Math.PI : null; // + = nahoru
    out.lean = Math.atan2(R.s[0] - R.h[0], R.s[1] - R.h[1]) * 180 / Math.PI; // + = k terči
    out.high = R.w[1] - R.s[1]; // výška puštění proti rameni
    if (R.a && R.b) { const w = R.a[0] - R.b[0]; out.feet = Math.abs(w); out.weight = w > 0.15 ? (R.h[0] - R.b[0]) / w : null; } // 0 = nad zadní nohou, 1 = nad přední
    return out;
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

// Co dělá rozdíl: porovná hodnocení techniky u hodů, které trefily cíl, a u těch, které ne.
// throws = hody se spárovaným dopadem (r.dart.good). Vrací [{ key, good, bad, diff }] seřazené od největšího rozdílu.
export function dartEffect(throws) {
  const P = throws.filter(r => r.dart), G = P.filter(r => r.dart.good), B = P.filter(r => !r.dart.good);
  if (G.length < 3 || B.length < 3) return { pairs: P.length, hit: G.length, rows: [] };
  const avg = (a, k) => { const v = a.map(r => r.g[k]).filter(x => x != null); return v.length >= 2 ? v.reduce((x, y) => x + y, 0) / v.length : null; };
  const rows = [];
  for (const k of Object.keys(METRICS)) {
    const g = avg(G, k), b = avg(B, k);
    if (g == null || b == null) continue;
    rows.push({ key: k, good: g, bad: b, diff: g - b });
  }
  rows.sort((x, y) => y.diff - x.diff);
  return { pairs: P.length, hit: G.length, rows };
}

// Slovní rozbor postoje a dráhy ruky. Hranice jsou orientační; nejdůležitější je, jestli se hody liší mezi sebou.
// g: 2 dobře, 1 ujde, 0 oprav, null = jen údaj
export function shapeNotes(throws) {
  const r = throws[throws.length - 1], S = r && r.shape; if (!S) return [];
  const out = [], rd = x => Math.round(x), D = throws.slice(-12).map(q => q.shape && q.shape.dir).filter(x => x != null);
  if (S.dir != null) {
    const v = S.dir, u = v < -5 ? 0 : v > 45 ? 0 : v > 32 ? 1 : 2;
    out.push(['Směr odhodu', `${Math.abs(rd(v))}° ${v >= 0 ? 'nahoru' : 'dolů'}`, u, v < -5 ? 'Pouštíš pozdě, ruka už jde dolů. Šipky padají nízko.' : v > 32 ? 'Pouštíš brzy, ruka ještě stoupá. Šipka letí vysokým obloukem.' : 'Ruka jde v puštění dopředu a mírně nahoru.']);
  }
  if (D.length >= 4) { const m = mean(D), sd = Math.sqrt(mean(D.map(x => (x - m) ** 2))); out.push(['Stálost směru', `± ${rd(sd)}°`, sd <= 5 ? 2 : sd <= 10 ? 1 : 0, sd <= 5 ? 'Házíš pořád stejným směrem.' : 'Každý hod jde trochu jinam, a to hlavně nahoru a dolů. Pouštěj ve stejném bodě.']); }
  out.push(['Výška puštění', S.high >= -0.05 ? 'nad ramenem' : 'pod ramenem', S.high >= -0.05 ? 2 : S.high > -0.25 ? 1 : 0, S.high >= -0.05 ? 'Ruka pouští ve výšce očí nebo ramene.' : 'Pouštíš nízko. Zvedni loket, ať šipka vyletí od očí.']);
  { const v = S.lean; out.push(['Náklon těla', `${Math.abs(rd(v))}° ${v >= 0 ? 'k terči' : 'od terče'}`, v < -4 ? 0 : v > 28 ? 1 : 2, v < -4 ? 'Zakláníš se. Přenes váhu na přední nohu.' : v > 28 ? 'Nakláníš se hodně, hůř se drží rovnováha.' : 'Tělo je v klidné poloze.']); }
  if (S.weight != null) out.push(['Váha na nohou', S.weight >= 0.55 ? 'vpředu' : S.weight >= 0.4 ? 'uprostřed' : 'vzadu', S.weight >= 0.55 ? 2 : S.weight >= 0.4 ? 1 : 0, S.weight >= 0.55 ? 'Většina váhy je nad přední nohou.' : 'Posuň boky víc nad přední nohu.']);
  else if (S.feet == null) out.push(['Nohy', 'nevidím', null, 'Odstup telefon, ať jsou v záběru i chodidla.']);
  return out;
}
export function shapeSVG(r) {
  const S = r && r.shape; if (!S) return '';
  const R = S.rel, C = S.cock, X = 62, f = p => `${(130 + p[0] * X).toFixed(1)} ${(150 - p[1] * X).toFixed(1)}`;
  const ln = (a, c, w, o = 1) => a.every(Boolean) ? `<path d="M${a.map(f).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>` : '';
  const tr = S.trail, i = tr.findIndex(p => p[2]), a = i < 0 ? tr : tr.slice(0, i), b = i < 0 ? [] : tr.slice(Math.max(0, i - 1));
  let ar = '';
  if (S.dir != null) { const q = S.dir * Math.PI / 180, e = [R.w[0] + Math.cos(q) * 1.1, R.w[1] + Math.sin(q) * 1.1], h = (d) => [e[0] - Math.cos(q + d) * 0.2, e[1] - Math.sin(q + d) * 0.2]; ar = ln([R.w, e], '#ffd25e', 3) + ln([h(0.5), e, h(-0.5)], '#ffd25e', 3); }
  return `<svg viewBox="0 0 340 280" class="rdart" role="img" aria-label="Postoj a dráha ruky při hodu"><path d="M322 34v86" stroke="#cdb78c" stroke-width="9"/><path d="M322 70v14" stroke="#c52a22" stroke-width="9"/>
    ${ln([C.s, C.e, C.w], '#fff', 4, .3)}${ln([R.h, R.a], '#fff', 5, .9)}${ln([R.h, R.b], '#fff', 5, .55)}${ln([R.h, R.s], '#fff', 7)}${R.n ? `<circle cx="${f(R.n).split(' ')[0] - 5}" cy="${f(R.n).split(' ')[1]}" r="13" fill="none" stroke="#fff" stroke-width="4"/>` : ''}
    ${a.length > 1 ? ln(a, '#64d2ff', 3) : ''}${b.length > 1 ? ln(b, '#3ccf6e', 3) : ''}${ln([R.s, R.e, R.w], '#ffd25e', 6)}${ar}</svg>`;
}
