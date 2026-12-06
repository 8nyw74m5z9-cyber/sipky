// Automatická kalibrace: najde terč v obraze podle červeno-zelených prstenců (double a treble).
// Postup: barevné pixely -> největší shluk (hrubá poloha) -> elipsa vnějšího okraje double ->
// přechody červená/zelená po obvodu (20 drátů) -> natočení (20 je ta červená výseč nejblíž nahoře) ->
// homografie -> zpřesnění na hranách prstenců -> kontrola barev.
import { solveH, apply } from './homography.js';
import { pointAt, R } from './board.js';
import { CAL_POINTS, drawScaled } from './camera.js';

const RED = 1, GREEN = 2;

// barevné profily: přísný (denní světlo), teplý (zářivky/žárovky posunou červenou k oranžové), vybledlý (šero, starý terč)
const PROFILES = [
  { rs: 0.38, rLo: 18, rHi: 335, gs: 0.3, gLo: 70, gHi: 180, c: 12 },
  { rs: 0.3, rLo: 30, rHi: 328, gs: 0.22, gLo: 62, gHi: 195, c: 10 },
  { rs: 0.2, rLo: 26, rHi: 320, gs: 0.14, gLo: 58, gHi: 205, c: 7 },
];
function classify(data, W, H, P = PROFILES[0]) {
  const cls = new Uint8Array(W * H), lum = new Uint8Array(W * H);
  // vyvážení bílé (šedý svět), aby teplé nebo studené světlo neposunulo barvy
  let sr = 0, sg = 0, sb = 0;
  for (let p = 0; p < data.length; p += 16) { sr += data[p]; sg += data[p + 1]; sb += data[p + 2]; }
  const m = (sr + sg + sb) / 3, cl = v => Math.min(2.5, Math.max(0.5, v));
  const n4 = data.length / 16, gain = Math.min(3, Math.max(1, 110 / (m / n4 || 1))); // tmavý obraz zesvětlit
  const kr = gain * cl(m / (sr || 1)), kg = gain * cl(m / (sg || 1)), kb = gain * cl(m / (sb || 1));
  for (let i = 0, p = 0; i < W * H; i++, p += 4) {
    const r = data[p] * kr, g = data[p + 1] * kg, b = data[p + 2] * kb;
    lum[i] = (r * 3 + g * 6 + b) / 10;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
    if (c < P.c || mx < 24) continue;
    const s = c / mx;
    let h = mx === r ? 60 * ((g - b) / c) : mx === g ? 60 * ((b - r) / c + 2) : 60 * ((r - g) / c + 4);
    if (h < 0) h += 360;
    if (s > P.rs && (h < P.rLo || h > P.rHi)) cls[i] = RED;
    else if (s > P.gs && h > P.gLo && h < P.gHi) cls[i] = GREEN;
  }
  return { cls, lum };
}

// největší souvislý shluk barevných buněk (prstence terče) -> obdélník kolem něj
function findBlobs(cls, W, H) {
  const C = Math.max(4, Math.round(Math.min(W, H) / 60));
  const gw = Math.ceil(W / C), gh = Math.ceil(H / C);
  const cnt = new Uint32Array(gw * gh);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (cls[y * W + x]) cnt[((y / C) | 0) * gw + ((x / C) | 0)]++;
  const thr = C * C * 0.04;
  const on = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    if (cnt[gy * gw + gx] <= thr) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = gx + dx, y = gy + dy;
      if (x >= 0 && y >= 0 && x < gw && y < gh) on[y * gw + x] = 1;
    }
  }
  const seen = new Uint8Array(gw * gh);
  const all = [];
  for (let i = 0; i < gw * gh; i++) {
    if (!on[i] || seen[i]) continue;
    const st = [i]; seen[i] = 1;
    let w = 0, x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    while (st.length) {
      const j = st.pop(), x = j % gw, y = (j / gw) | 0;
      w += cnt[j];
      if (cnt[j] > thr) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      for (const k of [j - 1, j + 1, j - gw, j + gw]) {
        if (k < 0 || k >= gw * gh || seen[k] || !on[k]) continue;
        if ((k === j - 1 && x === 0) || (k === j + 1 && x === gw - 1)) continue;
        seen[k] = 1; st.push(k);
      }
    }
    if (x1 >= 0) all.push({ w, x0: x0 * C, y0: y0 * C, x1: (x1 + 1) * C, y1: (y1 + 1) * C });
  }
  return all.sort((a, b) => b.w - a.w).slice(0, 4);
}

function solveLin(M, n) {
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const v = M[c][c];
    if (Math.abs(v) < 1e-12) return null;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = M[r][c] / v;
      if (k) for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

// elipsa A x² + B xy + C y² + D x + E y = 1 v posunutých a zmenšených souřadnicích
function fitEllipse(pts, ox, oy) {
  let d = 0;
  for (const [x, y] of pts) d += Math.hypot(x - ox, y - oy);
  const s = pts.length / d;
  const M = Array.from({ length: 5 }, () => new Array(6).fill(0));
  for (const [px, py] of pts) {
    const x = (px - ox) * s, y = (py - oy) * s, row = [x * x, x * y, y * y, x, y];
    for (let i = 0; i < 5; i++) { for (let j = 0; j < 5; j++) M[i][j] += row[i] * row[j]; M[i][5] += row[i]; }
  }
  const c = solveLin(M, 5);
  if (!c) return null;
  const [A, B, Cc, D, E] = c;
  if (4 * A * Cc - B * B <= 0) return null;
  const det = 4 * A * Cc - B * B;
  const xc = (-2 * Cc * D + B * E) / det, yc = (B * D - 2 * A * E) / det;
  const F = A * xc * xc + B * xc * yc + Cc * yc * yc + D * xc + E * yc - 1;
  if (F >= 0) return null;
  // afinní narovnání: S (odmocnina matice elipsy) převede elipsu na jednotkovou kružnici
  const a = s * s * A / -F, b = s * s * B / 2 / -F, c2 = s * s * Cc / -F;
  const sd = Math.sqrt(a * c2 - b * b), t = Math.sqrt(a + c2 + 2 * sd);
  const S = [(a + sd) / t, b / t, (c2 + sd) / t], dS = S[0] * S[2] - S[1] * S[1];
  const Si = [S[2] / dS, -S[1] / dS, S[0] / dS];
  const ex = ox + xc / s, ey = oy + yc / s;
  return {
    cx: ex, cy: ey,
    rho(th) { const ux = Math.sin(th), uy = -Math.cos(th); return Math.sqrt(-F / (A * ux * ux + B * ux * uy + Cc * uy * uy)) / s; },
    // bod v narovnaném prostoru (úhel ve stupních po směru hodin od svislice, poloměr 1 = vnější okraj double) -> obraz
    toImg(deg, k) { const [px, py] = pointAt(k, deg); return [ex + Si[0] * px + Si[1] * py, ey + Si[1] * px + Si[2] * py]; },
  };
}

function runsOnRay(cls, W, H, cx, cy, th, rmax) {
  const ux = Math.sin(th), uy = -Math.cos(th), runs = [];
  let start = -1, last = -1;
  for (let r = 0; r < rmax; r += 0.5) {
    const x = Math.round(cx + ux * r), y = Math.round(cy + uy * r);
    if (x < 0 || y < 0 || x >= W || y >= H) break;
    if (cls[y * W + x]) { if (start < 0) start = r; last = r; }
    else if (start >= 0 && r - last > 1.5) { runs.push([start, last]); start = -1; }
  }
  if (start >= 0) runs.push([start, last]);
  return runs;
}

// body vnějšího okraje double kolem středu, prior = očekávaný poloměr ve směru
function outerEdge(cls, W, H, cx, cy, prior, tol) {
  const pts = [];
  for (let i = 0; i < 360; i++) {
    const th = i * Math.PI / 180, p = prior(th);
    let best = null, bd = tol * p;
    for (const [a, b] of runsOnRay(cls, W, H, cx, cy, th, p * (1 + tol) + 4)) {
      if (b - a > 0.15 * p) continue;
      const d = Math.abs(b - p);
      if (d < bd) { bd = d; best = b; }
    }
    if (best != null) pts.push([cx + Math.sin(th) * best, cy - Math.cos(th) * best]);
  }
  return pts;
}

function robustEllipse(pts, ox, oy) {
  let e = fitEllipse(pts, ox, oy), cur = pts;
  for (const lim of [0.08, 0.035, 0.02]) {
    if (!e) return null;
    const keep = cur.filter(([x, y]) => {
      const th = Math.atan2(x - e.cx, -(y - e.cy));
      return Math.abs(Math.hypot(x - e.cx, y - e.cy) / e.rho(th) - 1) < lim;
    });
    if (keep.length < 60) return null;
    cur = keep; e = fitEllipse(cur, e.cx, e.cy);
  }
  return e && Object.assign(e, { n: cur.length });
}

const clsAt = (cls, W, H, x, y) => {
  x = Math.round(x); y = Math.round(y);
  return x < 0 || y < 0 || x >= W || y >= H ? 0 : cls[y * W + x];
};

// hrubá homografie: v narovnaném obraze (elipsa -> kružnice) najde natočení vzoru výsečí hlasováním,
// pak u každého drátu mezi výsečemi dohledá přesný přechod barev (šipky a odlesky jen ubydou body)
// f = poměr: 1 když nalezený okraj je vnější okraj double, 170/107 když to byl ve skutečnosti okraj treble
function coarseH(cls, W, H, e, f = 1) {
  const ringLab = (deg, ks) => {
    const v = [0, 0, 0];
    for (const k of ks) { const [u, w] = e.toImg(deg, k * f); v[clsAt(cls, W, H, u, w)]++; }
    return v[RED] >= 2 ? RED : v[GREEN] >= 2 ? GREEN : 0;
  };
  const DBL = [0.955, 0.965, 0.975, 0.985], TRE = [0.592, 0.602, 0.612, 0.622];
  const N = 720, samples = [];
  for (let i = 0; i < N; i++) {
    const deg = i / N * 360;
    for (const ks of [DBL, TRE]) { const l = ringLab(deg, ks); if (l) samples.push([deg, l]); } // oba prstence: double může být zčásti tmavý
  }
  if (samples.length < N * 0.3) return { err: 'málo barevných polí na prstencích' };
  // natočení vzoru: červená výseč (sudý index) na úhlu deg - phi
  let phi = 0, best = -Infinity;
  for (let p = 0; p < 36; p += 0.25) {
    let sc = 0;
    for (const [deg, l] of samples) {
      const idx = Math.floor((((deg - p + 9) % 360) + 360) % 360 / 18);
      sc += (l === RED) === (idx % 2 === 0) ? 1 : -1;
    }
    if (sc > best) { best = sc; phi = p; }
  }
  if (best < samples.length * 0.15) return { err: 'barvy výsečí se nestřídají' };
  // která červená výseč je 20: ta, která v obraze míří nejvíc nahoru
  let off = phi, tilt = Infinity;
  for (let m = 0; m < 10; m++) {
    const o = phi + 36 * m, [u, w] = e.toImg(o, 0.8 * f);
    let a = Math.atan2(u - e.cx, -(w - e.cy)) * 180 / Math.PI;
    a = Math.abs(((a + 540) % 360) - 180);
    if (a < tilt) { tilt = a; off = o; }
  }
  const src = [], dst = [];
  for (const [ks, rb] of [[DBL, 166], [TRE, 103]]) for (let k = 0, drift = 0; k < 20; k++) {
    // při silné perspektivě se úhly v narovnaném obraze plynule posouvají: sledujeme posun od minulého drátu
    const b0 = k * 18 + 9, p0 = b0 + off + drift, L = k % 2 ? GREEN : RED, Rr = k % 2 ? RED : GREEN;
    let firstR = null;
    for (let d = p0 - 7; d <= p0 + 7; d += 0.2) if (ringLab(d, ks) === Rr) { firstR = d; break; }
    if (firstR == null) continue;
    let lastL = null;
    for (let d = firstR; d >= p0 - 8; d -= 0.2) if (ringLab(d, ks) === L) { lastL = d; break; }
    if (lastL == null || firstR - lastL > 4) continue;
    drift = (lastL + firstR) / 2 - b0 - off;
    const kk = ks[1] + 0.015;
    src.push(pointAt(rb, b0)); dst.push(e.toImg((lastL + firstR) / 2, kk * f));
  }
  if (src.length < 8) return { err: `našel jsem jen ${src.length} drátů mezi výsečemi` };
  return { H: solveH(src, dst), tilt };
}

// zpřesnění: přesné polohy drátů mezi výsečemi a hran prstenců podle aktuální homografie
function refineH(Hb, cls, W, H) {
  const src = [], dst = [];
  const lab = (r, a) => { const [u, v] = apply(Hb, ...pointAt(r, a)); return clsAt(cls, W, H, u, v); };
  for (const rm of [166, 103]) for (let k = 0; k < 20; k++) {
    const a0 = k * 18 + 9, L = k % 2 ? GREEN : RED, Rr = k % 2 ? RED : GREEN;
    let firstR = null;
    for (let a = a0 - 5; a <= a0 + 5; a += 0.1) if (lab(rm, a) === Rr) { firstR = a; break; }
    if (firstR == null) continue;
    let lastL = null;
    for (let a = firstR; a >= a0 - 6; a -= 0.1) if (lab(rm, a) === L) { lastL = a; break; }
    if (lastL == null || firstR - lastL > 3) continue;
    src.push(pointAt(rm, a0)); dst.push(apply(Hb, ...pointAt(rm, (lastL + firstR) / 2)));
  }
  for (const [rin, rout] of [[R.dblIn, R.dblOut], [R.trebIn, R.trebOut]]) for (let k = 0; k < 20; k++) for (const off of [-4, 4]) {
    const a = k * 18 + off, L = k % 2 ? GREEN : RED, m = (rin + rout) / 2;
    if (lab(m, a) !== L) continue;
    let r1 = m, r2 = m;
    while (r1 > rin - 6 && lab(r1 - 0.1, a) === L) r1 -= 0.1;
    while (r2 < rout + 6 && lab(r2 + 0.1, a) === L) r2 += 0.1;
    if (r1 <= rin - 5.9 || r2 >= rout + 5.9) continue;
    src.push(pointAt(rin, a)); dst.push(apply(Hb, ...pointAt(r1, a)));
    src.push(pointAt(rout, a)); dst.push(apply(Hb, ...pointAt(r2, a)));
  }
  if (src.length < 30) return null;
  let Hn = solveH(src, dst);
  if (!Hn) return null;
  // odlehlé body (šipky, odlesky) pryč a znovu
  const res = src.map((p, i) => { const [u, v] = apply(Hn, ...p); return Math.hypot(u - dst[i][0], v - dst[i][1]); });
  const med = [...res].sort((a, b) => a - b)[res.length >> 1];
  const keep = res.map(r => r <= Math.max(1, 3 * med));
  const s2 = src.filter((_, i) => keep[i]), d2 = dst.filter((_, i) => keep[i]);
  if (s2.length >= 30) Hn = solveH(s2, d2) || Hn;
  return Hn;
}

// podíl sedících kontrol: barvy prstenců, bull, tmavé/světlé výseče
function verify(Hb, cls, lum, W, H) {
  let ok = 0, n = 0;
  const at = (r, a) => { const [u, v] = apply(Hb, ...pointAt(r, a)); return [Math.round(u), Math.round(v)]; };
  const ring = { 166: 0, 103: 0 };
  for (let k = 0; k < 20; k++) for (const rm of [166, 103]) {
    n++; const [u, v] = at(rm, k * 18);
    if (clsAt(cls, W, H, u, v) === (k % 2 ? GREEN : RED)) { ok++; ring[rm]++; }
  }
  // oba prstence musí sedět: když síť dá double na treble, vnitřní kontroly padnou do jednoduchých polí
  const pen = Math.min(ring[166], ring[103]) < 6 ? 0.7 : 1;
  const lm = (r, a) => { const [u, v] = at(r, a); return u < 0 || v < 0 || u >= W || v >= H ? 0 : lum[v * W + u]; };
  for (let k = 0; k < 20; k += 2) for (const rm of [60, 135]) {
    n++; if (lm(rm, k * 18) < lm(rm, (k + 1) * 18)) ok++;
  }
  n++; { const [u, v] = apply(Hb, 0, 0); if (clsAt(cls, W, H, u, v)) ok++; }
  return ok / n * pen;
}

// imageData: { data, width, height }. Vrací { ok, pts (normované jako cal.pts), score, msg }.
export function autoCalibrate(img) {
  const W = img.width, H = img.height;
  // zkusí barevné profily a v každém několik barevných shluků (terč, ale i červené/zelené věci kolem)
  let best = null;
  const better = r => r && (!best || (r.ok && !best.ok) || (r.ok === best.ok && (r.score || 0) > (best.score || 0)));
  for (let pi = 0; pi < PROFILES.length; pi++) {
    const { cls, lum } = classify(img.data, W, H, PROFILES[pi]);
    const blobs = findBlobs(cls, W, H);
    if (!blobs.length) { if (!best) best = { ok: false, msg: 'Terč nevidím – v obraze nejsou červená a zelená pole.' }; continue; }
    for (const blob of blobs) {
      const r = tryBlob(blob, cls, lum, W, H);
      if (better(r)) best = Object.assign(r, { prof: pi });
      if (r && r.ok && r.score > 0.9) return best;
    }
    if (best && best.ok && best.score > 0.82) return best;
  }
  return best;
}

function tryBlob(blob, cls, lum, W, H) {
  // středy: střed obdélníku a těžiště barevných pixelů (když se k terči přilepí jiná barevná věc)
  let sx = 0, sy = 0, n = 0;
  for (let y = blob.y0; y < Math.min(H, blob.y1); y += 2) for (let x = blob.x0; x < Math.min(W, blob.x1); x += 2) if (cls[y * W + x]) { sx += x; sy += y; n++; }
  const ax = (blob.x1 - blob.x0) / 2, ay = (blob.y1 - blob.y0) / 2;
  if (Math.min(ax, ay) < 25) return { ok: false, msg: 'Terč je v obraze moc malý – přibliž telefon.' };
  let fail = null;
  const centers = [[(blob.x0 + blob.x1) / 2, (blob.y0 + blob.y1) / 2]];
  if (n) centers.push([sx / n, sy / n]);
  // okraj se hledá dvakrát: jako vnější okraj double (obrys barevného shluku) a jako okraj treble (0,63 obrysu),
  // protože tmavý, ušpiněný nebo zčásti neviditelný double jinak svede síť na treble; nalezený okraj se pak zkusí
  // vyložit jako double (f = 1) i jako treble (f = 170/107) a vyhraje varianta, na kterou nejlíp sedí oba prstence
  let best = null;
  for (const sc of [1, 107 / 170]) {
    for (const [cx, cy] of centers) {
      const prior0 = th => { const s = Math.sin(th), c = Math.cos(th); return sc / Math.sqrt((s / ax) ** 2 + (c / ay) ** 2); };
      let e = robustEllipse(outerEdge(cls, W, H, cx, cy, prior0, 0.25), cx, cy);
      if (e) e = robustEllipse(outerEdge(cls, W, H, e.cx, e.cy, e.rho, 0.06), e.cx, e.cy) || e;
      if (!e) { fail = fail || { ok: false, msg: 'Nenašel jsem okraj terče – zkus víc světla nebo vytáhni šipky.' }; continue; }
      for (const f of [1, 170 / 107]) {
        const c = coarseH(cls, W, H, e, f);
        if (!c.H) { if (!best) fail = { ok: false, msg: `Nesedí výseče (${c.err}). Zkus víc světla nebo vytáhni šipky.` }; continue; }
        let Hb = c.H;
        for (let i = 0; i < 4; i++) { const Hn = refineH(Hb, cls, W, H); if (!Hn) break; Hb = Hn; }
        const score = verify(Hb, cls, lum, W, H);
        const pts = CAL_POINTS.map(p => { const [u, v] = apply(Hb, ...p.b); return [u / W, v / H]; });
        if (pts.some(([x, y]) => !(x > -0.2 && x < 1.2 && y > -0.2 && y < 1.2))) continue;
        if (!best || score > best.score) best = { pts, score, tilt: c.tilt };
      }
      if (best && best.score > 0.95) break;
    }
    if (best && best.score > 0.95) break;
  }
  if (best && best.score >= 0.72) return { ok: true, pts: best.pts, score: best.score, tilt: best.tilt, msg: 'Terč nalezen' };
  if (best) return { ok: false, pts: best.pts, score: best.score, msg: 'Terč jsem našel jen nejistě – zkontroluj body ručně.' };
  return fail;
}

// snímek z videa nebo canvasu zmenšený pro hledání
export function grabForAutocal(source, maxDim = 960, crop = null) {
  const sw = source.videoWidth || source.width, sh = source.videoHeight || source.height;
  const r = crop || { x: 0, y: 0, w: sw, h: sh };
  const s = Math.min(1, maxDim / Math.max(r.w, r.h));
  const c = document.createElement('canvas');
  c.width = Math.round(r.w * s); c.height = Math.round(r.h * s);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  drawScaled(ctx, source, r.x, r.y, r.w, r.h, c.width, c.height);
  return ctx.getImageData(0, 0, c.width, c.height);
}

// dvě kola: celý obraz zmenšený, pak (když je terč v obraze malý) výřez kolem něj v plném rozlišení
export function autoCalibrateSource(source) {
  const sw = source.videoWidth || source.width, sh = source.videoHeight || source.height;
  const r1 = autoCalibrate(grabForAutocal(source));
  if (!r1.pts) return r1;
  const px = r1.pts.map(([x, y]) => [x * sw, y * sh]);
  const [bx, by] = px[4], rad = Math.max(...px.slice(0, 4).map(([x, y]) => Math.hypot(x - bx, y - by)));
  if (2.8 * rad > 0.75 * Math.max(sw, sh) || Math.max(sw, sh) <= 960) return r1;
  const half = rad * 1.45;
  const x0 = Math.max(0, Math.floor(bx - half)), y0 = Math.max(0, Math.floor(by - half));
  const crop = { x: x0, y: y0, w: Math.min(sw, Math.ceil(bx + half)) - x0, h: Math.min(sh, Math.ceil(by + half)) - y0 };
  const r2 = autoCalibrate(grabForAutocal(source, 960, crop));
  if (!r2.ok || (r1.ok && r2.score < r1.score - 0.05)) return r1;
  r2.pts = r2.pts.map(([x, y]) => [(crop.x + x * crop.w) / sw, (crop.y + y * crop.h) / sh]);
  return r2;
}
