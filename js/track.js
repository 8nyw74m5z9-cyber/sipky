// Sledování kalibrace bez barev: při kalibraci se uloží malý šedý obrázek okolí terče; když se telefon pohne,
// najde se posun, natočení a zvětšení, které nový obraz převede na uložený, a body kalibrace se o ně posunou.
// Funguje na jakémkoli terči (i elektronickém), stačí, že se terč v obraze jen trochu pohnul.
import { drawScaled } from './camera.js';
import { apply } from './homography.js';
import { pointAt } from './board.js';

const N = 128;

// oblast kolem terče ve zdroji (čtverec), normovaná 0..1
export function trackRegion(cam) {
  if (!cam.Hb2i) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let a = 0; a < 360; a += 15) { const [u, v] = apply(cam.Hb2i, ...pointAt(260, a)); x0 = Math.min(x0, u); y0 = Math.min(y0, v); x1 = Math.max(x1, u); y1 = Math.max(y1, v); }
  const W = cam.srcW, H = cam.srcH, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, L = Math.max(x1 - x0, y1 - y0);
  return { x: (cx - L / 2) / W, y: (cy - L / 2) / H, w: L / W, h: L / H };
}

function grayOf(cam, reg) {
  const W = cam.srcW, H = cam.srcH;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, N, N);
  // oblast může přesahovat okraj obrazu: kreslit jen průnik
  const sx = reg.x * W, sy = reg.y * H, sw = reg.w * W, sh = reg.h * H;
  const ix0 = Math.max(0, sx), iy0 = Math.max(0, sy), ix1 = Math.min(W, sx + sw), iy1 = Math.min(H, sy + sh);
  if (ix1 - ix0 < 10 || iy1 - iy0 < 10) return null;
  const k = N / sw;
  const tmp = document.createElement('canvas');
  tmp.width = Math.max(1, Math.round((ix1 - ix0) * k)); tmp.height = Math.max(1, Math.round((iy1 - iy0) * k));
  drawScaled(tmp.getContext('2d'), cam.source, ix0, iy0, ix1 - ix0, iy1 - iy0, tmp.width, tmp.height);
  ctx.drawImage(tmp, Math.round((ix0 - sx) * k), Math.round((iy0 - sy) * k));
  const d = ctx.getImageData(0, 0, N, N).data, g = new Array(N * N);
  for (let i = 0; i < N * N; i++) g[i] = Math.round(0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]);
  return g;
}

export function trackSnapshot(cam) {
  const reg = trackRegion(cam); if (!reg) return null;
  const g = grayOf(cam, reg); if (!g) return null;
  return { reg, g };
}

// velikost gradientu, normovaná průměrem (nezávislé na jasu)
function grad(g) {
  const out = new Float32Array(N * N); let s = 0;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const i = y * N + x;
    const gx = g[i + 1] - g[i - 1] + 0.5 * (g[i - N + 1] - g[i - N - 1] + g[i + N + 1] - g[i + N - 1]);
    const gy = g[i + N] - g[i - N] + 0.5 * (g[i + N - 1] - g[i - N - 1] + g[i + N + 1] - g[i - N + 1]);
    out[i] = Math.hypot(gx, gy); s += out[i];
  }
  // rozmazat 3×3 (malé nepřesnosti a dírky terče)
  const b = new Float32Array(N * N), m = s / (N * N) || 1;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    let t = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) t += out[(y + dy) * N + x + dx];
    b[y * N + x] = t / 9 / m;
  }
  return b;
}

const bil = (G, x, y) => {
  if (x < 1 || y < 1 || x >= N - 2 || y >= N - 2) return -1;
  const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, i = iy * N + ix;
  return (G[i] * (1 - fx) + G[i + 1] * fx) * (1 - fy) + (G[i + N] * (1 - fx) + G[i + N + 1] * fx) * fy;
};

// najde podobnost (natočení a, měřítko s, posun tx, ty) převádějící bod nového obrazu p na bod uloženého q:
// q = c + s·R(a)·(p − c) + t ; vrací { a, s, tx, ty, score } (score = korelace, 1 = shoda)
function fitSimilarity(Gref, Gcur) {
  const c = N / 2, pts = [];
  for (let y = 6; y < N - 6; y += 2) for (let x = 6; x < N - 6; x += 2) if (Gcur[y * N + x] > 1.2) pts.push([x, y, Gcur[y * N + x]]);
  if (pts.length < 80) return null;
  const score = (a, s, tx, ty) => {
    const ca = Math.cos(a) * s, sa = Math.sin(a) * s;
    let sab = 0, saa = 0, sbb = 0, sa1 = 0, sb1 = 0, n = 0;
    for (const [x, y, v] of pts) {
      const dx = x - c, dy = y - c, w = bil(Gref, c + ca * dx - sa * dy + tx, c + sa * dx + ca * dy + ty);
      if (w < 0) continue;
      sab += v * w; saa += v * v; sbb += w * w; sa1 += v; sb1 += w; n++;
    }
    if (n < pts.length * 0.6) return -1;
    const cov = sab - sa1 * sb1 / n, va = saa - sa1 * sa1 / n, vb = sbb - sb1 * sb1 / n;
    return cov / Math.sqrt(va * vb || 1);
  };
  let best = { a: 0, s: 1, tx: 0, ty: 0, score: score(0, 1, 0, 0) };
  const D = Math.PI / 180;
  for (let a = -8; a <= 8; a += 2) for (let s = 0.92; s <= 1.081; s += 0.04) for (let ty = -20; ty <= 20; ty += 4) for (let tx = -20; tx <= 20; tx += 4) {
    const sc = score(a * D, s, tx, ty);
    if (sc > best.score) best = { a: a * D, s, tx, ty, score: sc };
  }
  // zjemnění: postupně menší kroky
  let st = { a: 1 * D, s: 0.02, t: 2 };
  for (let it = 0; it < 4; it++) {
    let improved = true;
    while (improved) {
      improved = false;
      for (const [da, ds, dx, dy] of [[1, 0, 0, 0], [-1, 0, 0, 0], [0, 1, 0, 0], [0, -1, 0, 0], [0, 0, 1, 0], [0, 0, -1, 0], [0, 0, 0, 1], [0, 0, 0, -1]]) {
        const cand = { a: best.a + da * st.a, s: best.s + ds * st.s, tx: best.tx + dx * st.t, ty: best.ty + dy * st.t };
        const sc = score(cand.a, cand.s, cand.tx, cand.ty);
        if (sc > best.score + 1e-4) { best = { ...cand, score: sc }; improved = true; }
      }
    }
    st = { a: st.a / 2, s: st.s / 2, t: st.t / 2 };
  }
  best.score0 = score(0, 1, 0, 0);
  return best;
}

// vrací nové body kalibrace (normované) nebo null; ref = uložený snímek { reg, g }, pts = body, ke kterým patří
export function trackCalibration(cam, ref, pts) {
  if (!ref || !ref.g || !ref.reg) return null;
  const cur = grayOf(cam, ref.reg); if (!cur) return null;
  const T = fitSimilarity(grad(ref.g), grad(cur));
  if (!T || T.score < 0.6 || T.score < T.score0 + 0.05) return { ok: false, T };
  const W = cam.srcW, H = cam.srcH, reg = ref.reg, c = N / 2;
  const ca = Math.cos(T.a), sa = Math.sin(T.a);
  const out = pts.map(([nx, ny]) => {
    // bod v uloženém obraze (q) -> bod v novém (p): p = c + R(−a)·(q − c − t) / s
    const qx = (nx - reg.x) / reg.w * N, qy = (ny - reg.y) / reg.h * N;
    const ux = (qx - c - T.tx) / T.s, uy = (qy - c - T.ty) / T.s;
    const px = c + ca * ux + sa * uy, py = c - sa * ux + ca * uy;
    return [reg.x + px / N * reg.w, reg.y + py / N * reg.h];
  });
  return { ok: true, pts: out, T };
}
