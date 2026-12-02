// Homografie 3x3 (pole 9 čísel po řádcích).
export function apply(H, x, y) {
  const w = H[6] * x + H[7] * y + H[8];
  return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
}
export function mul(A, B) {
  const C = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
    C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
  return C;
}
export function inv(m) {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det,
    B / det, (a * i - c * g) / det, -(a * f - c * d) / det,
    C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
}

function normT(pts) {
  let cx = 0, cy = 0;
  for (const [x, y] of pts) { cx += x; cy += y; }
  cx /= pts.length; cy /= pts.length;
  let d = 0;
  for (const [x, y] of pts) d += Math.hypot(x - cx, y - cy);
  d = d / pts.length || 1;
  const s = Math.SQRT2 / d;
  return [s, 0, -s * cx, 0, s, -s * cy, 0, 0, 1];
}

function gauss(M, n) {
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const v = M[c][c];
    if (Math.abs(v) < 1e-14) return null;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = M[r][c] / v;
      if (!k) continue;
      for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

// Nejmenší čtverce pro >= 4 dvojice bodů, mapuje src -> dst.
export function solveH(src, dst) {
  const Ts = normT(src), Td = normT(dst);
  const M = Array.from({ length: 8 }, () => new Array(9).fill(0));
  const addRow = (row, b) => {
    for (let i = 0; i < 8; i++) {
      if (!row[i]) continue;
      for (let j = 0; j < 8; j++) M[i][j] += row[i] * row[j];
      M[i][8] += row[i] * b;
    }
  };
  for (let k = 0; k < src.length; k++) {
    const [x, y] = apply(Ts, src[k][0], src[k][1]);
    const [u, v] = apply(Td, dst[k][0], dst[k][1]);
    addRow([x, y, 1, 0, 0, 0, -u * x, -u * y], u);
    addRow([0, 0, 0, x, y, 1, -v * x, -v * y], v);
  }
  const h = gauss(M, 8);
  if (!h) return null;
  return mul(inv(Td), mul([...h, 1], Ts));
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => Math.hypot(a[0], a[1], a[2]);

// Z homografie terč->obraz odhadne polohu kamery (předpoklad: optický střed uprostřed, čtvercové pixely).
// Vrací { f, C:[x,y,z] v mm, foot:[x,y] } nebo null.
export function cameraFromH(Hb2i, W, Hh) {
  const G = mul([1, 0, -W / 2, 0, 1, -Hh / 2, 0, 0, 1], Hb2i);
  const h1 = [G[0], G[3], G[6]], h2 = [G[1], G[4], G[7]], h3 = [G[2], G[5], G[8]];
  const cands = [];
  const d1 = h1[2] * h2[2];
  if (Math.abs(d1) > 1e-15) { const a = -(h1[0] * h2[0] + h1[1] * h2[1]) / d1; if (a > 0) cands.push(a); }
  const d2 = h2[2] * h2[2] - h1[2] * h1[2];
  if (Math.abs(d2) > 1e-15) { const b = (h1[0] ** 2 + h1[1] ** 2 - h2[0] ** 2 - h2[1] ** 2) / d2; if (b > 0) cands.push(b); }
  let f = null;
  for (const c of cands) { const v = Math.sqrt(c); if (v > 0.25 * W && v < 8 * W) { f = v; break; } }
  if (!f) return null;
  const k = v => [v[0] / f, v[1] / f, v[2]];
  let r1 = k(h1), r2 = k(h2), t = k(h3);
  let lam = 2 / (norm(r1) + norm(r2));
  if (t[2] * lam < 0) lam = -lam;
  r1 = r1.map(v => v * lam); r2 = r2.map(v => v * lam); t = t.map(v => v * lam);
  const r3 = cross(r1, r2);
  const C = [-dot(r1, t), -dot(r2, t), -dot(r3, t)];
  return { f, C, foot: [C[0], C[1]] };
}
