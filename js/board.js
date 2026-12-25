// Geometrie terče v milimetrech. Souřadnice: x doprava, y dolů, střed (0,0).
export const R = { bullIn: 6.35, bullOut: 15.9, trebIn: 99, trebOut: 107, dblIn: 162, dblOut: 170 };
export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

// úhel ve stupních po směru hodinových ručiček od svislice nahoru
export function angleOf(x, y) {
  const a = Math.atan2(x, -y) * 180 / Math.PI;
  return (a + 360) % 360;
}
export function pointAt(r, deg) {
  const t = deg * Math.PI / 180;
  return [r * Math.sin(t), -r * Math.cos(t)];
}

export function scoreAt(x, y) {
  const r = Math.hypot(x, y);
  if (r <= R.bullIn) return { seg: 25, mult: 2 };
  if (r <= R.bullOut) return { seg: 25, mult: 1 };
  if (r > R.dblOut) return { seg: 0, mult: 0 };
  const idx = Math.floor(((angleOf(x, y) + 9) % 360) / 18);
  const seg = ORDER[idx];
  let mult = 1;
  if (r >= R.trebIn && r <= R.trebOut) mult = 3;
  else if (r >= R.dblIn) mult = 2;
  return { seg, mult };
}

export function makeDart(x, y, src) {
  const s = scoreAt(x, y);
  return { seg: s.seg, mult: s.mult, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, src };
}
export const MISS = { seg: 0, mult: 0, x: null, y: null, src: 'manual' };

export function dartValue(d) { return d ? d.seg * d.mult : 0; }
export function dartLabel(d) {
  if (!d || d.mult === 0) return 'Mimo';
  if (d.seg === 25) return d.mult === 2 ? 'Bull' : '25';
  return (d.mult === 3 ? 'T' : d.mult === 2 ? 'D' : '') + d.seg;
}

// střed oblasti (pro simulaci a ruční zadání)
export function regionCenter(seg, mult) {
  if (seg === 25) return mult === 2 ? [0, 0] : pointAt(11, 0);
  if (!mult) return pointAt(195, 0);
  const deg = ORDER.indexOf(seg) * 18;
  const r = mult === 3 ? 103 : mult === 2 ? 166 : 135;
  return pointAt(r, deg);
}

export function wedgePath(r1, r2, a1, a2) {
  const [x1, y1] = pointAt(r2, a1), [x2, y2] = pointAt(r2, a2);
  const [x3, y3] = pointAt(r1, a2), [x4, y4] = pointAt(r1, a1);
  const f = v => v.toFixed(2);
  return `M${f(x1)} ${f(y1)}A${r2} ${r2} 0 0 1 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${r1} ${r1} 0 0 0 ${f(x4)} ${f(y4)}Z`;
}

export const COLORS = { dark: '#1c1c1c', light: '#eadfbe', red: '#d63131', green: '#1d9a4d', wire: '#b8b8b8', surround: '#121212' };

let _boardCache = null;
export function boardSVGInner() {
  if (_boardCache) return _boardCache;
  let s = `<circle r="228" fill="${COLORS.surround}"/>`;
  for (let i = 0; i < 20; i++) {
    const a1 = i * 18 - 9, a2 = i * 18 + 9, dark = i % 2 === 0;
    const single = dark ? COLORS.dark : COLORS.light, ring = dark ? COLORS.red : COLORS.green;
    s += `<path d="${wedgePath(R.bullOut, R.trebIn, a1, a2)}" fill="${single}"/>`;
    s += `<path d="${wedgePath(R.trebIn, R.trebOut, a1, a2)}" fill="${ring}"/>`;
    s += `<path d="${wedgePath(R.trebOut, R.dblIn, a1, a2)}" fill="${single}"/>`;
    s += `<path d="${wedgePath(R.dblIn, R.dblOut, a1, a2)}" fill="${ring}"/>`;
    const [nx, ny] = pointAt(197, i * 18);
    s += `<text x="${nx.toFixed(1)}" y="${(ny + 8).toFixed(1)}" text-anchor="middle" font-size="24" font-weight="700" fill="#e8e8e8">${ORDER[i]}</text>`;
  }
  s += `<circle r="${R.bullOut}" fill="${COLORS.green}"/><circle r="${R.bullIn}" fill="${COLORS.red}"/>`;
  s += `<g fill="none" stroke="${COLORS.wire}" stroke-width="0.7" opacity="0.8">`;
  for (const r of [R.bullIn, R.bullOut, R.trebIn, R.trebOut, R.dblIn, R.dblOut]) s += `<circle r="${r}"/>`;
  for (let i = 0; i < 20; i++) {
    const [x1, y1] = pointAt(R.bullOut, i * 18 + 9), [x2, y2] = pointAt(R.dblOut, i * 18 + 9);
    s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }
  s += `</g>`;
  _boardCache = s;
  return s;
}

// darts: [{x,y,...}], cls: třída značky; vrací SVG značky
export function marksSVG(darts, cls = 'mk') {
  let s = '';
  darts.forEach((d, i) => {
    if (d.x == null) return;
    s += `<g class="${cls}" transform="translate(${d.x} ${d.y})"><circle class="o" r="6"/><circle class="c" r="2.6"/><text x="9" y="-7" text-anchor="middle">${i + 1}</text></g>`;
  });
  return s;
}

let boardImg = null; // obrázek terče podle vzhledu aplikace (null = kreslený sisal)
export function setBoardImage(url) { boardImg = url; }
export function boardSVG(extra = '', attrs = '') {
  const tex = boardImg || boardTextureURL();
  const face = tex ? `<image href="${tex}" x="-230" y="-230" width="460" height="460"/>` : boardSVGInner();
  return `<svg class="board" viewBox="-230 -230 460 460" ${attrs}>${face}<g class="marks">${extra}</g></svg>`;
}

// ---------- realistický sisalový terč (kreslený jednou do canvasu) ----------
const SISAL = { dark: [30, 28, 26], light: [226, 210, 168], red: [196, 37, 42], green: [24, 118, 62] };

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function renderBoardTexture(N = 1200) {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d');
  const k = N / 460, C = N / 2;
  const rnd = rng(7);
  // podklad – plochy terče
  ctx.save(); ctx.translate(C, C); ctx.scale(k, k);
  const surround = ctx.createRadialGradient(0, 0, 165, 0, 0, 229);
  surround.addColorStop(0, '#1a1a1a'); surround.addColorStop(0.85, '#111'); surround.addColorStop(1, '#060606');
  ctx.fillStyle = surround; ctx.beginPath(); ctx.arc(0, 0, 228, 0, Math.PI * 2); ctx.fill();
  const rgb = a => `rgb(${a[0]},${a[1]},${a[2]})`;
  for (let i = 0; i < 20; i++) {
    const a1 = i * 18 - 9, a2 = i * 18 + 9, dark = i % 2 === 0;
    const single = rgb(dark ? SISAL.dark : SISAL.light), ring = rgb(dark ? SISAL.red : SISAL.green);
    for (const [r1, r2, col] of [[R.bullOut, R.trebIn, single], [R.trebIn, R.trebOut, ring], [R.trebOut, R.dblIn, single], [R.dblIn, R.dblOut, ring]]) {
      ctx.fillStyle = col; ctx.fill(new Path2D(wedgePath(r1, r2 + 0.3, a1 - 0.15, a2 + 0.15)));
    }
  }
  ctx.fillStyle = rgb(SISAL.green); ctx.beginPath(); ctx.arc(0, 0, R.bullOut, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = rgb(SISAL.red); ctx.beginPath(); ctx.arc(0, 0, R.bullIn, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // sisal: zrnitá vlákna z čela + jemné shluky
  const blot = document.createElement('canvas'); blot.width = blot.height = 120;
  const bctx = blot.getContext('2d'), bd = bctx.createImageData(120, 120);
  for (let i = 0; i < bd.data.length; i += 4) { const v = rnd() * 255; bd.data[i] = bd.data[i + 1] = bd.data[i + 2] = v; bd.data[i + 3] = 255; }
  bctx.putImageData(bd, 0, 0);
  const big = document.createElement('canvas'); big.width = big.height = N;
  const gctx = big.getContext('2d'); gctx.imageSmoothingEnabled = true; gctx.drawImage(blot, 0, 0, N, N);
  const bl = gctx.getImageData(0, 0, N, N).data;
  const img = ctx.getImageData(0, 0, N, N), d = img.data;
  const rFace = 170.5 * k;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - C, dy = y - C, rr = Math.sqrt(dx * dx + dy * dy);
    const p = (y * N + x) * 4;
    if (rr < rFace) {
      // vlákna: jemné zrno + kratičké radiální čárky (náhodné pruhy podle úhlu)
      const ang = Math.atan2(dy, dx);
      const streak = Math.sin(ang * 900 + rr * 0.05) * Math.sin(ang * 377 + 1.3);
      const f = 1 + (rnd() - 0.5) * 0.26 + (bl[p] / 255 - 0.5) * 0.12 + streak * 0.035;
      const add = (rnd() - 0.5) * 16;
      d[p] = Math.max(0, Math.min(255, d[p] * f + add));
      d[p + 1] = Math.max(0, Math.min(255, d[p + 1] * f + add));
      d[p + 2] = Math.max(0, Math.min(255, d[p + 2] * f + add * 0.8));
    } else if (rr < 228 * k) {
      const add = (rnd() - 0.5) * 6;
      d[p] += add; d[p + 1] += add; d[p + 2] += add;
    }
  }
  ctx.putImageData(img, 0, 0);

  ctx.save(); ctx.translate(C, C); ctx.scale(k, k);
  // světlo shora zleva a stín na okraji sisalu (vystupuje z obruče)
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, 228, 0, Math.PI * 2); ctx.clip();
  const light = ctx.createLinearGradient(-200, -220, 200, 220);
  light.addColorStop(0, 'rgba(255,248,230,0.2)'); light.addColorStop(0.5, 'rgba(0,0,0,0)'); light.addColorStop(1, 'rgba(0,0,0,0.36)');
  ctx.fillStyle = light; ctx.fillRect(-230, -230, 460, 460);
  // čelo mírně vypouklé: světlejší střed, tmavnoucí k okraji
  const dome = ctx.createRadialGradient(-30, -36, 10, 0, 0, 175);
  dome.addColorStop(0, 'rgba(255,250,235,0.12)'); dome.addColorStop(0.6, 'rgba(0,0,0,0)'); dome.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = dome; ctx.beginPath(); ctx.arc(0, 0, 171, 0, Math.PI * 2); ctx.fill();
  const edge = ctx.createRadialGradient(0, 0, 140, 0, 0, 172);
  edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = edge; ctx.beginPath(); ctx.arc(0, 0, 171, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 171, 0, Math.PI * 2); ctx.clip();
  ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 9 * k; ctx.shadowOffsetX = 3 * k; ctx.shadowOffsetY = 4.5 * k;
  ctx.lineWidth = 20; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 181, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // zvýšený prstenec s čísly: hrana u sisalu chytá světlo dole vpravo, nahoře vlevo je ve stínu
  const lip = ctx.createLinearGradient(-172, -172, 172, 172);
  lip.addColorStop(0, 'rgba(0,0,0,0.5)'); lip.addColorStop(0.5, 'rgba(255,255,255,0.05)'); lip.addColorStop(1, 'rgba(255,255,255,0.28)');
  ctx.strokeStyle = lip; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 172, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // kovová pavučina: stín, kov, odlesk
  const wires = (pass) => {
    const w = pass === 'soft' ? 3.2 : pass === 'shadow' ? 1.7 : pass === 'metal' ? 1.3 : 0.45;
    ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.save();
    if (pass === 'soft') { ctx.translate(2.2, 3); ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.filter = `blur(${2.2 * k}px)`; }
    else if (pass === 'shadow') { ctx.translate(0.8, 1.1); ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.filter = `blur(${0.6 * k}px)`; }
    else if (pass === 'metal') { const g = ctx.createLinearGradient(-170, -170, 170, 170); g.addColorStop(0, '#f1f3f5'); g.addColorStop(0.5, '#b4bac1'); g.addColorStop(1, '#7d848c'); ctx.strokeStyle = g; }
    else { ctx.translate(-0.3, -0.36); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; }
    for (const r of [R.bullIn, R.bullOut, R.trebIn, R.trebOut, R.dblIn, R.dblOut]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 20; i++) {
      const [x1, y1] = pointAt(R.bullOut, i * 18 + 9), [x2, y2] = pointAt(R.dblOut + 6, i * 18 + 9);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.restore();
  };
  wires('soft'); wires('shadow'); wires('metal'); wires('hi');

  // čísla – kovový drát
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 25px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  for (let i = 0; i < 20; i++) {
    const [nx, ny] = pointAt(198, i * 18);
    ctx.save(); ctx.translate(nx, ny);
    ctx.save(); ctx.filter = `blur(${1.2 * k}px)`; ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillText(String(ORDER[i]), 1.8, 2.6); ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillText(String(ORDER[i]), -0.5, -0.6);
    const g = ctx.createLinearGradient(0, -11, 0, 11); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#c3c8ce'); g.addColorStop(1, '#8a9097');
    ctx.fillStyle = g; ctx.fillText(String(ORDER[i]), 0, 0);
    ctx.restore();
  }
  // obruč – zkosená hrana
  const rim = ctx.createLinearGradient(-228, -228, 228, 228);
  rim.addColorStop(0, 'rgba(255,255,255,0.22)'); rim.addColorStop(0.5, 'rgba(255,255,255,0.03)'); rim.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.strokeStyle = rim; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 225.5, 0, Math.PI * 2); ctx.stroke();
  const rim2 = ctx.createLinearGradient(-228, -228, 228, 228);
  rim2.addColorStop(0, 'rgba(255,255,255,0.35)'); rim2.addColorStop(0.45, 'rgba(255,255,255,0)'); rim2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.strokeStyle = rim2; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 227.3, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 222.6, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  return c;
}

let _texURL = null;
export function boardTextureURL() {
  if (_texURL) return _texURL;
  if (typeof document === 'undefined') return null;
  try { _texURL = renderBoardTexture(1200).toDataURL('image/png'); } catch { _texURL = null; }
  return _texURL;
}

// kreslení terče do canvasu (simulace)
export function drawBoardCanvas(ctx, pxPerMm, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pxPerMm, pxPerMm);
  ctx.fillStyle = COLORS.surround;
  ctx.beginPath(); ctx.arc(0, 0, 228, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 20; i++) {
    const a1 = i * 18 - 9, a2 = i * 18 + 9, dark = i % 2 === 0;
    const single = dark ? COLORS.dark : COLORS.light, ring = dark ? COLORS.red : COLORS.green;
    const parts = [[R.bullOut, R.trebIn, single], [R.trebIn, R.trebOut, ring], [R.trebOut, R.dblIn, single], [R.dblIn, R.dblOut, ring]];
    for (const [r1, r2, c] of parts) { ctx.fillStyle = c; ctx.fill(new Path2D(wedgePath(r1, r2, a1, a2))); }
    const [nx, ny] = pointAt(197, i * 18);
    ctx.fillStyle = '#e8e8e8'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(ORDER[i]), nx, ny);
  }
  ctx.fillStyle = COLORS.green; ctx.beginPath(); ctx.arc(0, 0, R.bullOut, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(0, 0, R.bullIn, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.wire; ctx.lineWidth = 0.8;
  for (const r of [R.bullIn, R.bullOut, R.trebIn, R.trebOut, R.dblIn, R.dblOut]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  for (let i = 0; i < 20; i++) {
    const [x1, y1] = pointAt(R.bullOut, i * 18 + 9), [x2, y2] = pointAt(R.dblOut, i * 18 + 9);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.restore();
}
