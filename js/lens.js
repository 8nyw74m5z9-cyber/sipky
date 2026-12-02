// Efekt „kapky vody“: obraz terče pod skleněnou dlaždicí se na okrajích láme a uprostřed mírně zvětšuje.
// Safari neumí zkreslit backdrop-filterem, proto se obraz pod dlaždicí dopočítá do canvasu.
import { renderBoardTexture } from './board.js';

let tex = null; // { data, N }
function texture() {
  if (!tex) {
    const c = renderBoardTexture(1200);
    tex = { data: c.getContext('2d').getImageData(0, 0, 1200, 1200).data, N: 1200 };
  }
  return tex;
}

// vzdálenost od okraje zaobleného obdélníku (záporná uvnitř)
function sdf(px, py, hw, hh, r) {
  const qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

export function applyLens(dlg, svg) {
  if (!dlg || !svg || !svg.getScreenCTM) return;
  dlg.querySelector(':scope > canvas.lens')?.remove();
  const rect = dlg.getBoundingClientRect();
  const M = svg.getScreenCTM();
  if (!M || rect.width < 10) return;
  const { data: T, N } = texture();
  const k = 1.5;
  const W = Math.round(rect.width * k), H = Math.round(rect.height * k);
  const cv = document.createElement('canvas');
  cv.className = 'lens'; cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const out = ctx.createImageData(W, H), o = out.data;
  const hw = rect.width / 2, hh = rect.height / 2;
  const rad = parseFloat(getComputedStyle(dlg).borderTopLeftRadius) || 28;
  const band = 70, bendMax = 46, mag = 0.74;
  const tpx = N / 460; // pixely textury na mm
  const sample = (sx, sy) => {
    // obrazovka -> souřadnice terče (mm) -> pixel textury
    const bx = (sx - M.e) / M.a, by = (sy - M.f) / M.d;
    if (bx * bx + by * by > 228 * 228) return -1;
    const tx = Math.min(N - 1, Math.max(0, ((bx + 230) * tpx) | 0)), ty = Math.min(N - 1, Math.max(0, ((by + 230) * tpx) | 0));
    return (ty * N + tx) * 4;
  };
  for (let j = 0; j < H; j++) {
    const v = j / k, py = v - hh;
    for (let i = 0; i < W; i++) {
      const u = i / k, px = u - hw;
      const d = sdf(px, py, hw, hh, rad);
      if (d > 0) continue;
      const depth = -d;
      // normála (směr ven) z gradientu sdf
      const gx = sdf(px + 0.5, py, hw, hh, rad) - d, gy = sdf(px, py + 0.5, hw, hh, rad) - d;
      const gl = Math.hypot(gx, gy) || 1, nx = gx / gl, ny = gy / gl;
      const t = depth < band ? 1 - depth / band : 0;
      const bend = (1 - Math.sqrt(Math.max(0, 1 - t * t))) * bendMax; // kulový profil okraje kapky
      // zvětšení k středu + lehké „vlnění“ vody
      const wob = Math.sin(v * 0.05 + u * 0.018) * 1.6 + Math.sin(u * 0.041 - v * 0.023) * 1.2;
      const cx = rect.left + hw + px * mag + wob, cy = rect.top + hh + py * mag + wob * 0.7;
      const p = (j * W + i) * 4;
      // barevný lom na okraji
      const pr = sample(cx + nx * bend * 1.1, cy + ny * bend * 1.1);
      const pg = sample(cx + nx * bend, cy + ny * bend);
      const pb = sample(cx + nx * bend * 0.9, cy + ny * bend * 0.9);
      if (pg < 0) continue;
      const lift = 0.6 + t * 0.35;
      o[p] = Math.min(255, (pr < 0 ? T[pg] : T[pr]) * lift);
      o[p + 1] = Math.min(255, T[pg + 1] * lift);
      o[p + 2] = Math.min(255, (pb < 0 ? T[pg + 2] : T[pb + 2]) * lift);
      o[p + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  // odlesk vypouklé kapky: světlo shora zleva, stín dole
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createRadialGradient(W * 0.3, H * 0.12, 0, W * 0.3, H * 0.12, Math.max(W, H) * 0.75);
  g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(0.45, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  dlg.prepend(cv);
}
