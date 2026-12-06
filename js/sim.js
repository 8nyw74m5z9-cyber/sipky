// Simulovaný terč a kamery – pro testování detekce bez telefonu.
import { renderBoardTexture, pointAt } from './board.js';
import { solveH, apply } from './homography.js';
import { CAL_POINTS } from './camera.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };

const FLIGHTS = ['#2a7de1', '#e1352a', '#f2c230', '#33c25a', '#ffffff', '#c03ad1'];

export class SimWorld {
  constructor() { this.darts = []; this.version = 0; }
  // náhodný bod s rozptylem kolem cíle
  throwAt(x, y) {
    const dir = nrm([(Math.random() - 0.5) * 0.3, -0.05 - Math.random() * 0.3, 1]);
    this.darts.push({ tip: [x, y], dir, color: FLIGHTS[this.darts.length % FLIGHTS.length], spin: Math.random() * Math.PI });
    this.version++;
  }
  throwRandom() {
    const r = 170 * Math.sqrt(Math.random()) * 1.02, a = Math.random() * 360;
    const [x, y] = pointAt(r, a);
    this.throwAt(x, y);
    return [x, y];
  }
  clear() { this.darts = []; this.version++; }
}

export class SimCamera {
  constructor(world, { pos = [-450, 250, 900], W = 1280, H = 720, f = 1100, noise = 6 } = {}) {
    this.world = world; this.W = W; this.H = H; this.f = f; this.noise = noise;
    this.C = pos;
    const z = nrm(sub([0, 0, 0], pos));
    const x = nrm(cross(z, [0, 1, 0]));
    const y = cross(x, z);
    // kamera má osu y dolů; kontrola orientace
    this.R = [x, y[1] < 0 ? y.map(v => -v) : y, z];
    if (this.R[1][1] < 0) this.R[1] = this.R[1].map(v => -v);
    this.canvas = document.createElement('canvas');
    this.canvas.width = W; this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.renderBase();
    this.drawnVersion = -1;
  }
  project(P) {
    const d = sub(P, this.C);
    const xc = dot(this.R[0], d), yc = dot(this.R[1], d), zc = dot(this.R[2], d);
    return [this.f * xc / zc + this.W / 2, this.f * yc / zc + this.H / 2, zc];
  }
  calibPoints(noisePx = 0) {
    return CAL_POINTS.map(p => {
      const [u, v] = this.project([p.b[0], p.b[1], 0]);
      return [(u + (Math.random() - 0.5) * 2 * noisePx) / this.W, (v + (Math.random() - 0.5) * 2 * noisePx) / this.H];
    });
  }
  renderBase() {
    const W = this.W, H = this.H;
    const tex = document.createElement('canvas');
    const S = 2, TW = 460 * S;
    tex.width = TW; tex.height = TW;
    const tctx = tex.getContext('2d');
    tctx.fillStyle = '#000'; tctx.fillRect(0, 0, TW, TW);
    tctx.drawImage(renderBoardTexture(TW), 0, 0);
    const td = tctx.getImageData(0, 0, TW, TW).data;
    const src = [], dst = [];
    for (let a = 0; a < 360; a += 45) for (const r of [60, 200]) { const [x, y] = pointAt(r, a); src.push([x, y]); const [u, v] = this.project([x, y, 0]); dst.push([u, v]); }
    const Hi2b = solveH(dst, src);
    const out = this.ctx.createImageData(W, H), o = out.data;
    for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
      const [x, y] = apply(Hi2b, u + 0.5, v + 0.5);
      const p = (v * W + u) * 4;
      if (Math.hypot(x, y) < 229) {
        const tx = Math.floor((x + 230) * S), ty = Math.floor((y + 230) * S);
        const q = (ty * TW + tx) * 4;
        const shade = 0.85 + 0.15 * (1 - v / H);
        o[p] = td[q] * shade; o[p + 1] = td[q + 1] * shade; o[p + 2] = td[q + 2] * shade;
      } else {
        const g = 110 + 40 * (u / W) - 20 * (v / H);
        o[p] = g; o[p + 1] = g + 4; o[p + 2] = g + 12;
      }
      o[p + 3] = 255;
    }
    this.base = out;
    const nz = document.createElement('canvas'); nz.width = nz.height = 128;
    const nctx = nz.getContext('2d'), nd = nctx.createImageData(128, 128);
    for (let i = 0; i < nd.data.length; i += 4) { const g = Math.random() * 255; nd.data[i] = nd.data[i + 1] = nd.data[i + 2] = g; nd.data[i + 3] = 255; }
    nctx.putImageData(nd, 0, 0);
    this.noisePattern = this.ctx.createPattern(nz, 'repeat');
  }
  render() {
    const ctx = this.ctx;
    ctx.putImageData(this.base, 0, 0);
    for (const d of this.world.darts) this.drawDart(d);
    if (this.noise) {
      ctx.save();
      ctx.globalAlpha = this.noise / 100;
      ctx.translate(-Math.random() * 128, -Math.random() * 128);
      ctx.fillStyle = this.noisePattern;
      ctx.fillRect(0, 0, this.W + 128, this.H + 128);
      ctx.restore();
    }
  }
  drawDart(d) {
    const ctx = this.ctx, f = this.f;
    const P = s => [d.tip[0] + d.dir[0] * s, d.tip[1] + d.dir[1] * s, d.dir[2] * s];
    const seg = (s0, s1, w, col, cap = 'round') => {
      const a = this.project(P(s0)), b = this.project(P(s1));
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, w * f / ((a[2] + b[2]) / 2)); ctx.lineCap = cap;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    };
    // hrot: zúžená špička (skutečný hrot nemá kulatý konec přesahující bod zásahu)
    seg(0, 3, 0.8, '#cfcfcf', 'butt'); seg(3, 8, 1.6, '#cfcfcf', 'butt'); seg(8, 26, 2.3, '#cfcfcf', 'butt');
    seg(26, 70, 7, '#8c8f95');
    seg(70, 100, 4.5, '#202020');
    let u1 = nrm(cross(d.dir, [Math.cos(d.spin), Math.sin(d.spin), 0]));
    const u2 = nrm(cross(d.dir, u1));
    ctx.fillStyle = d.color;
    for (const u of [u1, u2, u1.map(v => -v), u2.map(v => -v)]) {
      const pts = [P(98), P(112).map((v, i) => v + u[i] * 17), P(135).map((v, i) => v + u[i] * 17), P(135)].map(p => this.project(p));
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
      ctx.closePath(); ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
    }
  }
}
