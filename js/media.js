// Soubory (nástupní hudba) v IndexedDB – localStorage by na mp3 nestačil.
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open('sipky-media', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('files', mode), st = t.objectStore('files'), r = fn(st);
    t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
export const mediaPut = (key, blob) => tx('readwrite', s => s.put(blob, key));
export const mediaGet = key => tx('readonly', s => s.get(key)).catch(() => null);
export const mediaDel = key => tx('readwrite', s => s.delete(key)).catch(() => { });
export const mediaKeys = () => tx('readonly', s => s.getAllKeys()).catch(() => []);
