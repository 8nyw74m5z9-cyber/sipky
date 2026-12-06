import { solveH, apply, inv, cameraFromH } from './homography.js';
import { pointAt } from './board.js';
import { Detector } from './detector.js';

// Kalibrační body: průsečíky vnějšího drátu double s hranicemi výsečí + střed.
export const CAL_POINTS = [
  { name: '20 | 1', b: pointAt(170, 9) },
  { name: '6 | 10', b: pointAt(170, 99) },
  { name: '3 | 19', b: pointAt(170, 189) },
  { name: '11 | 14', b: pointAt(170, 279) },
  { name: 'Bull', b: [0, 0] },
];

export function defaultCalPoints(W, H) {
  const r = 0.33 * Math.min(W, H);
  return CAL_POINTS.map(p => [(W / 2 + p.b[0] / 170 * r) / W, (H / 2 + p.b[1] / 170 * r) / H]);
}

const SIDES = { left: [-700, 150], right: [700, 150], below: [0, 800], 'below-left': [-500, 600], 'below-right': [500, 600], above: [0, -800] };

// zmenšení po polovinách: přímé zmenšení 4K obrazu na pár set px slije jemnou texturu (dírky elektronického terče)
// do blikajícího šumu (aliasing) – detekce pak vidí pohyb i na klidném terči a hledání terče selhává
const tmpCanvases = [];
export function drawScaled(ctx, src, sx, sy, sw, sh, dw, dh, cache = tmpCanvases) {
  let cur = src, x = sx, y = sy, w = sw, h = sh, lvl = 0;
  while (w > 2 * dw + 1 || h > 2 * dh + 1) {
    const nw = Math.ceil(w / 2), nh = Math.ceil(h / 2);
    let c = cache[lvl];
    if (!c) { c = cache[lvl] = document.createElement('canvas'); }
    if (c.width !== nw || c.height !== nh) { c.width = nw; c.height = nh; }
    const cx = c.getContext('2d'); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    cx.drawImage(cur, x, y, w, h, 0, 0, nw, nh);
    cur = c; x = 0; y = 0; w = nw; h = nh; lvl++;
  }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cur, x, y, w, h, 0, 0, dw, dh);
}

export class CameraUnit {
  constructor(id, onEvent) {
    this.id = id; this.onEvent = onEvent;
    this.det = new Detector();
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.source = null; this.stream = null; this.timer = null;
    this.cal = null; this.ready = false; this.fps = 0;
    this.maxDim = 720;
    // plné rozlišení: šipka se hledá ve zmenšeném obraze, hrot se pak dohledá v ostrém výřezu (až hiMax px na terč)
    this.hiMax = 2000; this.hiOn = true; this.hiCache = [];
    this.hiCanvas = document.createElement('canvas');
    this.hiCtx = this.hiCanvas.getContext('2d', { willReadFrequently: true });
    this.hiBefore = null; this.hiT = 0; this.lastHi = null;
  }

  get srcW() { return this.source ? (this.source.videoWidth || this.source.width) : 0; }
  get srcH() { return this.source ? (this.source.videoHeight || this.source.height) : 0; }

  async startVideo(deviceId) {
    this.stopVideo();
    const constraints = {
      audio: false,
      // co nejvyšší rozlišení: vzdálený terč má pak pořád dost bodů (detekce si terč stejně vyřízne)
      video: deviceId ? { deviceId: { exact: deviceId }, width: { ideal: 3840 }, height: { ideal: 2160 } }
        : { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } },
    };
    // iPhone mění ID kamer a některé verze odmítnou i velké rozlišení („Invalid constraint“) → zkusit postupně volnější nastavení
    const tries = [constraints, { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } },
      { audio: false, video: { facingMode: 'environment' } }, { audio: false, video: true }];
    let stream = null, err = null;
    for (const c of tries) {
      try { stream = await navigator.mediaDevices.getUserMedia(c); break; }
      catch (e) { err = e; if (e && e.name === 'NotAllowedError') break; }
    }
    if (!stream) throw err;
    this.fellBack = deviceId && !stream.getVideoTracks().some(t => (t.getSettings ? t.getSettings().deviceId : '') === deviceId);
    const v = document.createElement('video');
    v.setAttribute('playsinline', ''); v.muted = true; v.autoplay = true;
    v.srcObject = stream;
    await v.play();
    await new Promise(r => { if (v.videoWidth) r(); else v.onloadedmetadata = () => r(); });
    this.stream = stream; this.source = v; this.preGrab = null;
    this.label = (stream.getVideoTracks()[0] || {}).label || '';
    this.reconfigure();
    return v;
  }

  // zoom kamery (iPhone přepne i na teleobjektiv); null, když ho prohlížeč nenabízí
  zoomInfo() {
    const t = this.stream && this.stream.getVideoTracks()[0];
    const c = t && t.getCapabilities ? t.getCapabilities() : null;
    if (!c || !c.zoom || !(c.zoom.max > c.zoom.min)) return null;
    const cur = t.getSettings ? t.getSettings().zoom : null;
    return { min: c.zoom.min, max: c.zoom.max, step: c.zoom.step || 0.1, cur: cur ?? c.zoom.min };
  }
  async setZoom(z) {
    const t = this.stream && this.stream.getVideoTracks()[0];
    if (!t || !this.zoomInfo()) return false;
    this.zWant = z;
    if (this.zBusy) return true;
    this.zBusy = true;
    let ok = true;
    try {
      while (this.zWant != null) {
        const v = this.zWant; this.zWant = null;
        // Safari bere zoom někdy jen přímo, jinde jen v „advanced“ – zkusit obojí
        try { await t.applyConstraints({ zoom: v }); } catch { await t.applyConstraints({ advanced: [{ zoom: v }] }); }
      }
    } catch { ok = false; } finally { this.zBusy = false; }
    return ok;
  }
  // skutečný zoom podle kamery (kontrola, že se změna opravdu projevila)
  zoomNow() { const t = this.stream && this.stream.getVideoTracks()[0]; const s = t && t.getSettings ? t.getSettings() : {}; return s.zoom ?? null; }

  useSource(el, preGrab) {
    this.stopVideo();
    this.source = el; this.preGrab = preGrab || null;
    this.reconfigure();
  }

  stopVideo() {
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    if (this.source && this.source.remove && this.source.tagName === 'VIDEO') this.source.remove();
    this.stream = null; this.source = null; this.ready = false;
  }

  setCalibration(cal) { this.cal = cal; this.reconfigure(); }

  // spočítá homografie, výřez a nastaví detektor
  reconfigure() {
    this.ready = false;
    if (!this.source || !this.cal || !this.cal.pts) return;
    const W = this.srcW, H = this.srcH;
    if (!W || !H) return;
    const img = this.cal.pts.map(([nx, ny]) => [nx * W, ny * H]);
    const brd = CAL_POINTS.map(p => p.b);
    const Hi2b = solveH(img, brd), Hb2i = solveH(brd, img);
    if (!Hi2b || !Hb2i) return;
    this.Hi2b = Hi2b; this.Hb2i = Hb2i;
    const cam = cameraFromH(Hb2i, W, H);
    this.camInfo = cam;
    let foot = null;
    if (this.cal.side && this.cal.side !== 'auto') foot = SIDES[this.cal.side] || null;
    else if (cam && Math.hypot(cam.foot[0], cam.foot[1]) > 60) foot = cam.foot;
    // výřez kolem terče
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let a = 0; a < 360; a += 10) {
      const [u, v] = apply(Hb2i, ...pointAt(235, a));
      x0 = Math.min(x0, u); y0 = Math.min(y0, v); x1 = Math.max(x1, u); y1 = Math.max(y1, v);
    }
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
    if (x1 - x0 < 20 || y1 - y0 < 20) return;
    const s = Math.max(1, Math.max(x1 - x0, y1 - y0) / this.maxDim);
    const cw = Math.round((x1 - x0) / s), ch = Math.round((y1 - y0) / s);
    this.crop = { x: x0, y: y0, w: x1 - x0, h: y1 - y0, s };
    const hs = Math.max(1, Math.max(x1 - x0, y1 - y0) / this.hiMax);
    this.hi = { s: hs, w: Math.round((x1 - x0) / hs), h: Math.round((y1 - y0) / hs) };
    this.hiBefore = null;
    this.canvas.width = cw; this.canvas.height = ch;
    this.det.sens = this.cal.sens ?? 0.5;
    this.det.tipExtend = this.cal.tipAdj2 ?? 3; // hrot je kousek zabodnutý; doladěno podle oprav (app.js learnTip, v67 nové počítání)
    this.det.configure(cw, ch, (i, j) => apply(Hi2b, x0 + i * s, y0 + j * s), foot);
    this.ready = true;
  }

  grabHi() {
    const c = this.crop, h = this.hi;
    if (this.hiCanvas.width !== h.w || this.hiCanvas.height !== h.h) { this.hiCanvas.width = h.w; this.hiCanvas.height = h.h; }
    drawScaled(this.hiCtx, this.source, c.x, c.y, c.w, c.h, h.w, h.h, this.hiCache);
    return this.hiCtx.getImageData(0, 0, h.w, h.h).data;
  }

  // dohledání hrotu v ostrém obraze: od těla šipky po její ose směrem k hrotu, dokud je obraz změněný proti snímku před hodem
  // (tenký hrot má ve zmenšeném obraze pár pixelů a splývá s texturou, v plném rozlišení je vidět)
  refineTip(ev, B, A) {
    const W = this.hi.w, Hh = this.hi.h, hs = this.hi.s, c = this.crop;
    const toHi = (bx, by) => { const [u, v] = apply(this.Hb2i, bx, by); return [(u - c.x) / hs, (v - c.y) / hs]; };
    const ax = ev.axis[0], ay = ev.axis[1], nx = -ay, ny = ax;
    const ext = this.det.tipExtend || 0;
    const T0 = [ev.tip[0] + ax * ext, ev.tip[1] + ay * ext]; // hrot bez doladění z oprav
    // velikost 1 px ostrého obrazu v mm u hrotu
    const p0 = toHi(T0[0], T0[1]), p1 = toHi(T0[0] + 10, T0[1]), p2 = toHi(T0[0], T0[1] + 10);
    const mmPx = 10 / Math.max(1e-6, (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p0[0], p2[1] - p0[1])) / 2);
    const thr = Math.max(14, this.det.T * 0.7);
    // rozdíl světla mezi snímky: průměr okolí mimo osu šipky
    let o = [0, 0, 0], on = 0;
    for (let sk = -30; sk <= 30; sk += 3) for (const side of [-8, 8]) {
      const [x, y] = toHi(T0[0] + ax * sk + nx * side, T0[1] + ay * sk + ny * side);
      const xi = Math.round(x), yi = Math.round(y); if (xi < 0 || yi < 0 || xi >= W || yi >= Hh) continue;
      const p = (yi * W + xi) * 4; for (let k = 0; k < 3; k++) o[k] += A[p + k] - B[p + k]; on++;
    }
    if (on) o = o.map(v => v / on);
    const R = 1; // tolerance posunu ±1 px ostrého obrazu (víc by tenký hrot „schovalo“ do okolí)
    const changed = (x, y) => {
      const xi = Math.round(x), yi = Math.round(y);
      if (xi < R || yi < R || xi >= W - R || yi >= Hh - R) return false;
      const p = (yi * W + xi) * 4; let best = 1e9;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const q = ((yi + dy) * W + xi + dx) * 4;
        const d = Math.max(Math.abs(A[p] - B[q] - o[0]), Math.abs(A[p + 1] - B[q + 1] - o[1]), Math.abs(A[p + 2] - B[q + 2] - o[2]));
        if (d < best) best = d; if (best <= thr) return false;
      }
      return true;
    };
    const step = Math.max(0.25, mmPx * 0.8), band = Math.max(1.2, 2 * mmPx);
    const hit = s => { for (let w = -band; w <= band + 1e-6; w += Math.max(0.2, mmPx)) { const [x, y] = toHi(T0[0] + ax * s + nx * w, T0[1] + ay * s + ny * w); if (changed(x, y)) return true; } return false; };
    // začátek na těle šipky (kousek od hrotu ke letce); musí být změněné, jinak nic neměnit
    let start = null; for (const s0 of [12, 8, 16, 5]) if (hit(s0)) { start = s0; break; }
    this.lastHi = null;
    if (start == null) return;
    let last = start, gap = 0;
    for (let sv = start - step; sv >= -35; sv -= step) { if (hit(sv)) { last = sv; gap = 0; } else if ((gap += step) > 3) break; }
    // hrot se jen prodlužuje (zmenšený obraz vidí konec šipky, skutečný hrot bývá dál), nejvýš o 35 mm
    const sNew = Math.max(-35, Math.min(0, last));
    const tip = [T0[0] + ax * sNew - ax * ext, T0[1] + ay * sNew - ay * ext];
    // v67: posun se jen zaznamená – na ostrých snímcích z v66 byl celý obraz mezi snímky posunutý, prodloužení by bylo náhodné
    ev.hiShift = +(-sNew).toFixed(1); if (this.hiApply) { ev.tipLo = ev.tip; ev.tip = tip; }
    // ostrý výřez kolem hrotu do ladění (256×256)
    const [cx, cy] = toHi(tip[0], tip[1]), S = 256, x0 = Math.max(0, Math.min(W - S, Math.round(cx - S / 2))), y0 = Math.max(0, Math.min(Hh - S, Math.round(cy - S / 2)));
    const cut = src => { const out = new Uint8ClampedArray(S * S * 4); for (let j = 0; j < S; j++) out.set(src.subarray(((y0 + j) * W + x0) * 4, ((y0 + j) * W + x0 + S) * 4), j * S * 4); return out; };
    if (W >= S && Hh >= S) this.lastHi = { b: cut(B), a: cut(A), w: S, h: S, x: x0, y: y0, s: hs, t: Date.now(), shift: ev.hiShift };
  }

  // canvas px výřezu -> zdrojový obraz
  cropToSrc(p) { return [this.crop.x + p[0] * this.crop.s, this.crop.y + p[1] * this.crop.s]; }
  boardToSrc(b) { return apply(this.Hb2i, b[0], b[1]); }

  grab() {
    if (this.preGrab) this.preGrab();
    const c = this.crop;
    drawScaled(this.ctx, this.source, c.x, c.y, c.w, c.h, this.canvas.width, this.canvas.height);
    return this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height).data;
  }

  step() {
    if (!this.ready) return null;
    const px = this.grab();
    // iPhone občas vrátí z videa celý černý snímek – takový by vypadal jako obrovský pohyb a detekce by nikdy nedočkala klidu
    let sum = 0, cnt = 0;
    for (let k = 0; k < px.length; k += 4 * 97) { sum += px[k] + px[k + 1] + px[k + 2]; cnt++; }
    if (cnt && sum / cnt < 12) { this.blackFrames = (this.blackFrames || 0) + 1; return null; }
    const ev = this.det.process(px);
    if (this.hiOn && this.hi) {
      try {
        // ostrý snímek klidného terče (před hodem) – obnovit zhruba jednou za sekundu, jen v klidu
        const d = this.det, now = performance.now();
        if (!ev && !d.sawMotion && d.stable >= 2 && (!this.hiBefore || now - this.hiT > 1000)) { this.hiBefore = this.grabHi(); this.hiT = now; }
        if (ev && ev.type === 'dart' && ev.axis && this.hiBefore) { const after = this.grabHi(); this.refineTip(ev, this.hiBefore, after); this.hiBefore = after; this.hiT = now; }
        else if (ev) this.hiBefore = null; // jiná změna: počkat na nový klidný snímek
      } catch (e) { console.warn('hi', e); }
    }
    if (this.det.lastBurst) { const b = this.det.lastBurst; this.det.lastBurst = null; this.onBurst && this.onBurst(b); }
    if (ev) this.onEvent && this.onEvent(ev, this.id);
    return ev;
  }

  start(fps = 10) {
    this.stop();
    let last = performance.now(), frames = 0;
    this.timer = setInterval(() => {
      try { this.step(); } catch (e) { console.error(e); }
      frames++;
      const now = performance.now();
      if (now - last > 1000) { this.fps = Math.round(frames * 1000 / (now - last)); frames = 0; last = now; }
    }, 1000 / fps);
  }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
  get running() { return !!this.timer; }
}

export async function listCameras() {
  try {
    const devs = await navigator.mediaDevices.enumerateDevices();
    return devs.filter(d => d.kind === 'videoinput');
  } catch { return []; }
}
