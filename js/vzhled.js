// Vzhled aplikace (Aréna, Původní) a úvodní video.
import { setBoardImage } from './board.js';
const G = 'gfx/', V = '?v=73';
export const LOOKS = [['arena', 'Aréna'], ['puvodni', 'Původní']];
let look = 'puvodni', amb = null;
export function setLook(k, ambient) {
  look = LOOKS.some(l => l[0] === k) ? k : 'arena'; if (ambient) amb = ambient;
  const b = document.body, on = look !== 'puvodni', r = document.documentElement.style;
  b.classList.remove('vz', 'vz-arena');
  if (on) {
    b.classList.add('vz', 'vz-' + look);
    const u = n => `url(${new URL(`${G}${n}_${look}.jpg${V}`, document.baseURI)})`;
    r.setProperty('--bg-domu', u('domu')); r.setProperty('--bg-poz', u('pozadi')); r.setProperty('--bg-vyhra', u('vyhra'));
  }
  setBoardImage(on ? `${G}terc_${look}.webp${V}` : null);
  const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = look === 'arena' ? '#04100c' : '#101418';
  placeScene();
}
// pozadí ve hře se nasadí tak, aby jeho střed seděl za terčem
export function placeScene() {
  if (!amb) return;
  const s = amb.style, b = look !== 'puvodni' && document.body.dataset.s === 'game' && document.getElementById('gboard');
  if (!b) { s.backgroundSize = s.backgroundPosition = ''; return; }
  const q = b.getBoundingClientRect(); if (!q.width) return;
  const D = Math.min(q.width, q.height), W = innerWidth, cy = q.top + q.height / 2, cx = q.left + q.width / 2, fy = .3293;
  const h = Math.max(D * 13.77 / 4.6, cy / fy, (innerHeight - cy) / (1 - fy), 2 * Math.max(cx, W - cx) * 2340 / 1080), w = h * 1080 / 2340;
  s.backgroundSize = `${w}px ${h}px`; s.backgroundPosition = `${cx - w / 2}px ${cy - h * fy}px`;
}
addEventListener('resize', () => placeScene());

// úvodní video: bez zvuku samo, klepnutím se zvuk zapne; při jakékoli potíži se přeskočí
let playing = false;
export function playIntro(sound = false) {
  if (playing) return Promise.resolve(); playing = true;
  return new Promise(res => {
    const el = document.createElement('div'); el.id = 'uvod';
    el.innerHTML = `<img src="${G}uvod_arena.jpg${V}" alt=""><button class="uzv" type="button">Zapnout zvuk</button><button class="usk" type="button">Přeskočit</button>`;
    document.body.appendChild(el);
    const v = document.createElement('video'); v.muted = !sound; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
    const zv = el.querySelector('.uzv'); zv.hidden = sound;
    let done = false, url = null, wait = setTimeout(() => end(), 9000);
    const end = () => { if (done) return; done = true; playing = false; clearTimeout(wait); v.pause(); el.classList.add('pryc'); setTimeout(() => { el.remove(); if (url) URL.revokeObjectURL(url); }, 400); res(); };
    el.querySelector('.usk').onclick = end; v.onended = end; v.onerror = end;
    zv.onclick = () => { v.muted = false; zv.hidden = true; };
    v.onplaying = () => { clearTimeout(wait); wait = setTimeout(end, 14000); };
    if (sound) v.play().catch(() => { }); // iPhone: přehrávání se zvukem se musí odemknout hned při klepnutí
    fetch(`${G}uvod_arena.mp4${V}`).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => {
      if (done) return; url = URL.createObjectURL(b); v.src = url; el.insertBefore(v, zv);
      v.play().catch(() => { v.muted = true; zv.hidden = false; v.play().catch(end); });
    }).catch(end);
  });
}
