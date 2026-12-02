// Sdílení přes nabídku iPhonu (Web Share API): obrázek výsledku nebo statistik, soubor s daty pro kamaráda.
// Vše se připraví synchronně, aby Safari bral sdílení jako přímou reakci na ťuknutí.
import { renderBoardTexture } from './board.js';

const W = 1080, H = 1350;
let bg = null;

function base(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#151a21'); g.addColorStop(1, '#07090c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (!bg) bg = renderBoardTexture(900);
  ctx.save(); ctx.globalAlpha = 0.13; ctx.drawImage(bg, W - 560, -200, 900, 900); ctx.restore();
  ctx.textBaseline = 'alphabetic';
}
const font = (w, px) => `${w} ${px}px Hind, -apple-system, sans-serif`;
function fit(ctx, text, max, w, px) {
  let p = px; ctx.font = font(w, p);
  while (p > 18 && ctx.measureText(text).width > max) { p -= 2; ctx.font = font(w, p); }
}
function header(ctx, title, sub) {
  ctx.fillStyle = '#ffd25e'; ctx.font = font(700, 30); ctx.fillText('ŠIPKY', 72, 110);
  ctx.fillStyle = '#fff'; fit(ctx, title, W - 144, 800, 76); ctx.fillText(title, 72, 200);
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = font(500, 34); ctx.fillText(sub, 72, 255);
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function footer(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.font = font(500, 28);
  ctx.fillText(new Date().toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' }), 72, H - 64);
}

// výsledek hry: rows = [{ name, color, win, value, label, detail }]
export function resultCard(title, rows) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  base(ctx);
  header(ctx, title, rows.length > 1 ? `${rows.length} hráči` : 'trénink');
  const top = 320, rh = Math.min(200, (H - top - 140) / rows.length - 18);
  rows.forEach((r, i) => {
    const y = top + i * (rh + 18);
    roundRect(ctx, 56, y, W - 112, rh, 34);
    ctx.fillStyle = r.win ? 'rgba(255,210,94,.16)' : 'rgba(255,255,255,.07)'; ctx.fill();
    ctx.strokeStyle = r.win ? 'rgba(255,210,94,.7)' : 'rgba(255,255,255,.14)'; ctx.lineWidth = 3; ctx.stroke();
    const cy = y + rh / 2;
    ctx.fillStyle = r.color || '#888'; ctx.beginPath(); ctx.arc(110, cy, 16, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; fit(ctx, r.name, 520, 700, Math.min(54, rh * 0.34)); ctx.fillText(r.name, 150, cy - (r.detail ? 6 : -16));
    if (r.detail) { ctx.fillStyle = 'rgba(255,255,255,.6)'; fit(ctx, r.detail, 560, 500, Math.min(30, rh * 0.2)); ctx.fillText(r.detail, 150, cy + 38); }
    ctx.textAlign = 'right';
    ctx.fillStyle = r.win ? '#ffd25e' : '#fff'; ctx.font = font(800, Math.min(84, rh * 0.5)); ctx.fillText(r.value ?? '', W - 96, cy + 18);
    if (r.label) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = font(500, 26); ctx.fillText(r.label, W - 96, cy + 56); }
    ctx.textAlign = 'left';
  });
  footer(ctx);
  return c;
}

// statistiky: tiles = [[popis, hodnota]], records = [[popis, hodnota]]
export function statsCard(name, color, period, tiles, records) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  base(ctx);
  header(ctx, name, `Statistiky · ${period}`);
  ctx.fillStyle = color || '#ffd25e'; ctx.beginPath(); ctx.arc(W - 100, 180, 22, 0, 7); ctx.fill();
  const cols = 3, tw = (W - 112 - (cols - 1) * 20) / cols, th = 170;
  tiles.slice(0, 9).forEach(([l, v], i) => {
    const x = 56 + (i % cols) * (tw + 20), y = 320 + Math.floor(i / cols) * (th + 20);
    roundRect(ctx, x, y, tw, th, 28); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; fit(ctx, String(v), tw - 30, 800, 64); ctx.fillText(String(v), x + tw / 2, y + 95);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; fit(ctx, l, tw - 24, 500, 28); ctx.fillText(l, x + tw / 2, y + 140); ctx.textAlign = 'left';
  });
  if (records.length) {
    let y = 320 + 3 * (th + 20) + 50;
    ctx.fillStyle = '#ffd25e'; ctx.font = font(700, 30); ctx.fillText('REKORDY', 72, y); y += 20;
    records.slice(0, 6).forEach(([l, v], i) => {
      const x = 56 + (i % 2) * ((W - 132) / 2 + 20), yy = y + Math.floor(i / 2) * 78 + 16;
      roundRect(ctx, x, yy, (W - 132) / 2, 64, 20); ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.font = font(500, 28); ctx.fillText(l, x + 22, yy + 42);
      ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = font(800, 34); ctx.fillText(String(v), x + (W - 132) / 2 - 22, yy + 44); ctx.textAlign = 'left';
    });
  }
  footer(ctx);
  return c;
}

function dataUrlToFile(url, name) {
  const [head, b64] = url.split(','), bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new File([arr], name, { type: head.slice(5, head.indexOf(';')) });
}
function download(file) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const quiet = e => { if (e && e.name !== 'AbortError') throw e; };

// otevře nabídku sdílení (WhatsApp, Zprávy …); bez podpory soubor stáhne
export function shareCanvas(canvas, filename, text) {
  const file = dataUrlToFile(canvas.toDataURL('image/png'), filename);
  if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], text }).catch(quiet);
  download(file); return Promise.resolve('download');
}
export function shareJSON(obj, filename, text) {
  const file = new File([JSON.stringify(obj)], filename, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], text }).catch(quiet);
  download(file); return Promise.resolve('download');
}
