// Záloha celé aplikace do jednoho souboru (hry, profily, nastavení, kalibrace, hudba, zvuky) a obnova.
import { mediaPut, mediaGet, mediaKeys } from './media.js';

const PREFIX = 'sipky.';
const toB64 = buf => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = s => { const bin = atob(s), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; };

export async function makeBackup({ clips = false } = {}) {
  const ls = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PREFIX) && k !== 'sipky.lastBackup') ls[k] = localStorage.getItem(k); }
  const media = [];
  for (const k of await mediaKeys()) {
    if (!clips && String(k).startsWith('clip:')) continue;
    if (String(k).startsWith('dbg:')) continue; // ladicí snímky se posílají zvlášť
    const b = await mediaGet(k); if (!b) continue;
    media.push({ k, type: b.type || '', data: toB64(await b.arrayBuffer()) });
  }
  return { app: 'sipky-backup', v: 1, date: Date.now(), ls, media };
}
export function backupInfo(b) {
  let games = 0; try { games = JSON.parse(b.ls['sipky.history'] || '[]').length; } catch { }
  return { date: b.date, games, files: b.media.length };
}
// nahradí všechna data aplikace obsahem zálohy
export async function restoreBackup(b) {
  if (!b || b.app !== 'sipky-backup' || !b.ls) throw new Error('Tohle není záloha Šipek');
  const old = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PREFIX)) old.push(k); }
  old.forEach(k => localStorage.removeItem(k));
  for (const [k, v] of Object.entries(b.ls)) if (k.startsWith(PREFIX)) localStorage.setItem(k, v);
  for (const m of b.media || []) await mediaPut(m.k, new Blob([fromB64(m.data)], { type: m.type }));
  localStorage.setItem('sipky.lastBackup', String(b.date));
}
// požádat prohlížeč, ať data nesmaže při nedostatku místa
export async function persistStorage() {
  try { if (navigator.storage && navigator.storage.persist) return (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch { }
  return false;
}
