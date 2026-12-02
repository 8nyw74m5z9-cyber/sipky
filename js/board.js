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
    s += `<g class="${cls}" transform="translate(${d.x} ${d.y})"><circle r="9"/><text y="4.5" text-anchor="middle">${i + 1}</text></g>`;
  });
  return s;
}

export function boardSVG(extra = '', attrs = '') {
  return `<svg class="board" viewBox="-230 -230 460 460" ${attrs}>${boardSVGInner()}<g class="marks">${extra}</g></svg>`;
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
