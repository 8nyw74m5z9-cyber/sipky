// Offline cache: nejdřív síť (bez HTTP mezipaměti), při výpadku uložená verze.
const CACHE = 'sipky-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const rg = e.request.headers.get('range');
  if (url.pathname.endsWith('.mp4') && rg) { // iPhone chce video po částech: z mezipaměti vyříznout, jinak pustit na síť a celé uložit na příště
    e.respondWith(caches.open(CACHE).then(async c => {
      const m = await c.match(url.href);
      if (!m) { e.waitUntil(fetch(url.href).then(r => r.status === 200 ? c.put(url.href, r) : 0).catch(() => { })); return fetch(e.request); }
      const b = await m.arrayBuffer(), x = /bytes=(\d*)-(\d*)/.exec(rg) || [], n = b.byteLength;
      const from = x[1] ? +x[1] : x[2] ? Math.max(0, n - x[2]) : 0, to = x[1] && x[2] ? Math.min(+x[2], n - 1) : n - 1;
      if (from >= n) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
      return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${from}-${to}/${n}`, 'Content-Length': String(to - from + 1) } });
    }));
    return;
  }
  if (url.pathname.includes('/gfx/')) { // obrázky a video vzhledu: mají verzi v adrese, stačí stáhnout jednou
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(m => m || fetch(e.request).then(r => { if (r.status === 200) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => { // vždy se zeptat serveru, ať se nová verze projeví hned
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request))
  );
});
