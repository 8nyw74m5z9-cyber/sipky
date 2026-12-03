// Nejlepší momenty: kamera průběžně drží posledních pár sekund obrazu (malé snímky v paměti).
// Při 180, vysokém zavření nebo výhře se z nich složí krátké video a uloží do telefonu.
import { mediaPut, mediaGet, mediaDel } from './media.js';

const FPS = 6, KEEP = 6, AFTER = 1500, W = 400;
const LIST = 'sipky.clips', MAX = 20;
export const loadClips = () => { try { return JSON.parse(localStorage.getItem(LIST)) || []; } catch { return []; } };
const saveClips = c => localStorage.setItem(LIST, JSON.stringify(c));

export function canRecord() { return typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream; }
function pickType() {
  for (const t of ['video/mp4', 'video/webm;codecs=vp9', 'video/webm']) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t;
  return '';
}

export class Highlights {
  constructor() { this.frames = []; this.pool = []; this.timer = null; this.src = null; this.busy = false; }
  // src = <video> kamery
  start(src) {
    this.src = src;
    if (this.timer) return;
    this.timer = setInterval(() => this.grab(), 1000 / FPS);
  }
  stop() { clearInterval(this.timer); this.timer = null; this.frames = []; }
  grab() {
    const v = this.src; if (!v || !(v.videoWidth || v.width)) return;
    const vw = v.videoWidth || v.width, vh = v.videoHeight || v.height, H = Math.round(W * vh / vw);
    const c = this.frames.length >= FPS * KEEP + FPS * AFTER / 1000 + 2 ? this.frames.shift() : (this.pool.pop() || document.createElement('canvas'));
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    c.getContext('2d').drawImage(v, 0, 0, W, H);
    this.frames.push(c);
  }
  // počká chvilku po události a složí video; vrací uložený záznam nebo null
  async clip(title, sub) {
    if (this.busy || !this.timer || !canRecord() || this.frames.length < FPS) return null;
    this.busy = true;
    try {
      await new Promise(r => setTimeout(r, AFTER));
      const fr = this.frames.slice(-FPS * KEEP);
      const out = document.createElement('canvas'); out.width = fr[0].width; out.height = fr[0].height;
      const g = out.getContext('2d');
      const draw = (c, i) => {
        g.drawImage(c, 0, 0);
        const a = Math.min(1, (i + 1) / fr.length * 1.4);
        g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, out.height - 54, out.width, 54);
        g.fillStyle = `rgba(255,210,94,${a})`; g.font = 'bold 24px -apple-system, Segoe UI, sans-serif'; g.fillText(title, 12, out.height - 26);
        g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '14px -apple-system, Segoe UI, sans-serif'; g.fillText(sub, 12, out.height - 8);
      };
      draw(fr[0], 0);
      const stream = out.captureStream(FPS), type = pickType();
      const rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 900000 } : {});
      const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      const done = new Promise(r => { rec.onstop = r; });
      rec.start();
      for (let i = 0; i < fr.length; i++) { draw(fr[i], i); await new Promise(r => setTimeout(r, 1000 / FPS)); }
      // poslední snímek chvíli podržet
      await new Promise(r => setTimeout(r, 900));
      rec.stop(); await done;
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: rec.mimeType || type || 'video/webm' });
      if (!blob.size) return null;
      const id = Date.now(), meta = { id, title, sub, type: blob.type, date: id };
      await mediaPut('clip:' + id, blob);
      const list = loadClips(); list.unshift(meta);
      for (const old of list.splice(MAX)) mediaDel('clip:' + old.id);
      saveClips(list);
      return meta;
    } catch (e) { console.warn('clip', e); return null; }
    finally { this.busy = false; }
  }
}
export const clipBlob = id => mediaGet('clip:' + id);
export function deleteClip(id) { mediaDel('clip:' + id); saveClips(loadClips().filter(c => c.id !== id)); }
