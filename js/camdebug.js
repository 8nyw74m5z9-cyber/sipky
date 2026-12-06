// Ladicí režim kamery: při každé opravě šipky (kamera se spletla, šipku nepoznala nebo viděla navíc)
// uloží, co kamera viděla (snímek terče), co poznala a co bylo správně. Export jedním souborem pro doladění.
import { mediaPut, mediaGet, mediaDel } from './media.js';

const LIST = 'sipky.dbg', MAX = 120;
export const loadDbg = () => { try { return JSON.parse(localStorage.getItem(LIST)) || []; } catch { return []; } };
const saveDbg = l => localStorage.setItem(LIST, JSON.stringify(l));

// kind: 'wrong' (kamera poznala jinak) | 'missed' (nepoznala, zadáno ručně) | 'extra' (šipka navíc, vráceno Zpět)
export async function logSample(cam, info, before, after) {
  try {
    let img = null;
    if (after && cam && cam.canvas && cam.canvas.width) {
      // snímek po hodu z doby hodu (ne až z chvíle potvrzení)
      const c = document.createElement('canvas'); c.width = cam.canvas.width; c.height = cam.canvas.height;
      c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(after), c.width, c.height), 0, 0);
      img = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
    } else if (cam && cam.canvas && cam.canvas.width) {
      try { cam.grab(); } catch { }
      img = await new Promise(r => cam.canvas.toBlob(r, 'image/jpeg', 0.8));
    }
    const id = Date.now(), meta = { id, ...info, w: cam && cam.canvas ? cam.canvas.width : 0, h: cam && cam.canvas ? cam.canvas.height : 0, img: !!img };
    if (img) await mediaPut('dbg:' + id, img);
    // snímek před hodem (u nepoznaných hodů), stejný výřez jako img
    if (before && meta.w && meta.h) {
      try {
        const c = document.createElement('canvas'); c.width = meta.w; c.height = meta.h;
        c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(before), meta.w, meta.h), 0, 0);
        const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
        if (b) { await mediaPut('dbg:' + id + ':b', b); meta.before = true; }
      } catch { }
    }
    // ostrý výřez kolem hrotu v plném rozlišení kamery (před a po hodu)
    const hi = info && info.hiCut;
    if (hi && hi.b && hi.a) {
      try {
        for (const [k, px] of [['hb', hi.b], ['ha', hi.a]]) {
          const c = document.createElement('canvas'); c.width = hi.w; c.height = hi.h;
          c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), hi.w, hi.h), 0, 0);
          const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
          if (bl) await mediaPut('dbg:' + id + ':' + k, bl);
        }
        meta.hiCut = { x: hi.x, y: hi.y, w: hi.w, h: hi.h, s: hi.s }; meta.hiImg = true;
      } catch { }
    } else delete meta.hiCut;
    const l = loadDbg(); l.push(meta);
    for (const old of l.splice(0, Math.max(0, l.length - MAX))) { for (const k of ['', ':b', ':hb', ':ha']) mediaDel('dbg:' + old.id + k); }
    saveDbg(l);
  } catch (e) { console.warn('dbg', e); }
}
export async function exportDbg(extra) {
  const l = loadDbg(), out = [];
  for (const m of l) {
    let data = null;
    if (m.img) { const b = await mediaGet('dbg:' + m.id); if (b) { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); data = btoa(s); } }
    let pre = null;
    if (m.before) { const b = await mediaGet('dbg:' + m.id + ':b'); if (b) { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); pre = btoa(s); } }
    const b64 = async key => { const b = await mediaGet(key); if (!b) return null; const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    const hiB = m.hiImg ? await b64('dbg:' + m.id + ':hb') : null, hiA = m.hiImg ? await b64('dbg:' + m.id + ':ha') : null;
    out.push({ ...m, jpeg: data, jpegBefore: pre, jpegHiBefore: hiB, jpegHiAfter: hiA });
  }
  return { app: 'sipky-camdebug', v: 1, date: Date.now(), ...extra, samples: out };
}
export function clearDbg() { for (const m of loadDbg()) for (const k of ['', ':b', ':hb', ':ha']) mediaDel('dbg:' + m.id + k); saveDbg([]); }
