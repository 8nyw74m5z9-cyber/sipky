// Vzhled aplikace (Aréna, Původní) a úvodní video.
import { setBoardImage } from './board.js';
const G = 'gfx/', V = '?v=74';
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

// Úvodní video. Hraje přímo z adresy (na iPhonu nejspolehlivější), bez zvuku samo. Když ho telefon sám spustit nesmí
// (režim nízké spotřeby, omezený pohyb), nabídne tlačítko. Výsledek se uloží, ukazuje ho Nastavení.
let playing = false;
export const introState = () => { try { return localStorage.getItem('sipky.intro') || ''; } catch { return ''; } };
const note = t => { try { localStorage.setItem('sipky.intro', t); } catch { } };
export function playIntro(sound = false, manual = false) {
  if (playing) return Promise.resolve(); playing = true;
  return new Promise(res => {
    const el = document.createElement('div'); el.id = 'uvod';
    el.innerHTML = `<video playsinline webkit-playsinline ${sound ? '' : 'muted'} preload="auto" poster="${G}uvod_arena.jpg${V}"></video><button class="upl" type="button" hidden>Spustit video</button><button class="uzv" type="button" hidden>Zapnout zvuk</button><button class="usk" type="button">Přeskočit</button>`;
    document.body.appendChild(el);
    const src = `${G}uvod_arena.mp4${V}`, q = c => el.querySelector(c), v = q('video'), pl = q('.upl'), zv = q('.uzv');
    v.muted = !sound;
    let done = false, wait = 0, ran = false, url = null, blob = false;
    const end = why => { if (done) return; done = true; playing = false; clearTimeout(wait); if (why) note(why); v.pause(); el.classList.add('pryc'); setTimeout(() => { el.remove(); if (url) URL.revokeObjectURL(url); }, 400); res(); };
    const later = (f, ms) => { clearTimeout(wait); wait = setTimeout(f, ms); };
    const ask = why => { if (done || ran) return; note(why); pl.hidden = false; later(() => end(), 12000); };
    const go = () => v.play().catch(e => { if (e && e.name === 'NotAllowedError') ask('telefon nedovolil samospuštění'); });
    v.onplaying = () => { ran = true; pl.hidden = true; zv.hidden = !v.muted; note('přehrálo se'); later(() => end(), 14000); };
    v.onended = () => end();
    v.onerror = () => { // přímé přehrání selhalo: ještě jednou ze staženého souboru
      const c = v.error ? v.error.code : 0; if (done) return; if (blob) return end(`chyba přehrávače ${c}`); blob = true;
      fetch(src).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => { if (done) return; url = URL.createObjectURL(b); v.src = url; go(); }).catch(x => end(`video se nestáhlo (${x && x.message || x})`));
    };
    q('.usk').onclick = () => end();
    pl.onclick = () => { v.muted = false; pl.hidden = true; later(() => end('po klepnutí se nerozjelo'), 12000); go(); };
    zv.onclick = () => { v.muted = false; zv.hidden = true; };
    v.src = src;
    if (manual) return ask('omezený pohyb v iPhonu, čeká na klepnutí');
    later(() => ask('video se dlouho nenačetlo'), 7000);
    go();
  });
}
