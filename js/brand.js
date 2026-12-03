// Barevná schémata a loga hráčů (přednastavená nebo vlastní obrázek).
export const SCHEMES = [
  { k: 'gold', n: 'Zlatá', a: '#ffd25e', b: '#a8740b' },
  { k: 'fire', n: 'Oheň', a: '#ff8a1f', b: '#c4161c' },
  { k: 'red', n: 'Krev', a: '#ff5050', b: '#6e0000' },
  { k: 'pink', n: 'Růžová', a: '#ff7ab8', b: '#9c1c63' },
  { k: 'violet', n: 'Fialová', a: '#b48cff', b: '#4b23a8' },
  { k: 'night', n: 'Noc', a: '#7f8cff', b: '#121a5c' },
  { k: 'ice', n: 'Led', a: '#5ec8ff', b: '#1a55b0' },
  { k: 'mint', n: 'Máta', a: '#4fe3c1', b: '#0b6f5c' },
  { k: 'lime', n: 'Limetka', a: '#a6e85a', b: '#17803f' },
  { k: 'steel', n: 'Ocel', a: '#d2dbe5', b: '#3e4b5a' },
];
const P = (d, extra = '') => `<path d="${d}" ${extra}/>`;
// jednoduché bílé symboly 24×24
export const LOGOS = {
  bolt: ['Blesk', '<polygon points="13.5 2 4.5 13.5 11 13.5 9.5 22 19.5 9.5 13 9.5"/>'],
  star: ['Hvězda', '<polygon points="12 2 15 8.8 22 9.4 16.6 14 18.3 21 12 17.2 5.7 21 7.4 14 2 9.4 9 8.8"/>'],
  crown: ['Koruna', P('M3 18.5h18l-1.3-11-4.9 4.2L12 4.5l-2.8 7.2-4.9-4.2z') + '<rect x="3" y="19.6" width="18" height="2" rx="1"/>'],
  flame: ['Plamen', P('M12.5 2c.8 4.2 6.5 6.2 6.5 12.2a7 7 0 0 1-14 0c0-3.4 2-5.6 3.3-6.8.1 2.3 1.1 3.6 2.4 3.8-.4-4.5.6-7.1 1.8-9.2z')],
  target: ['Terč', '<circle cx="12" cy="12" r="9.5" fill="none" stroke="#fff" stroke-width="2.2"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff" stroke-width="2.2"/><circle cx="12" cy="12" r="2"/>'],
  dart: ['Šipka', P('M3.5 20.5l11-11', 'stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"') + '<polygon points="13 8 17.5 3.5 21 3 20.5 6.5 16 11"/><polygon points="3 21 2.5 18.5 5.5 18.5"/>'],
  diamond: ['Diamant', '<polygon points="7 3 17 3 22 9 12 21.5 2 9"/>'],
  shield: ['Štít', P('M12 2l8.5 3.2v6.3c0 5.2-3.6 9.1-8.5 10.9-4.9-1.8-8.5-5.7-8.5-10.9V5.2z')],
  spade: ['Piky', P('M12 2c3.2 4.4 8.5 7.2 8.5 11.3a4.2 4.2 0 0 1-7.4 2.7l1.2 5.5H9.7l1.2-5.5a4.2 4.2 0 0 1-7.4-2.7C3.5 9.2 8.8 6.4 12 2z')],
  skull: ['Lebka', P('M12 2.5a8.3 8.3 0 0 0-8.3 8.3c0 3 1.4 5 3.1 6.2V21h10.4v-4c1.7-1.2 3.1-3.2 3.1-6.2A8.3 8.3 0 0 0 12 2.5z') + '<circle cx="8.7" cy="11" r="2.1" fill="#000" opacity=".55"/><circle cx="15.3" cy="11" r="2.1" fill="#000" opacity=".55"/>'],
  hammer: ['Kladivo', '<rect x="3" y="4" width="13" height="6.5" rx="1.2"/><rect x="9.6" y="10" width="3.6" height="12" rx="1.2"/><rect x="16" y="5.3" width="4.5" height="3.9" rx="1"/>'],
  anchor: ['Kotva', '<circle cx="12" cy="5" r="2.4" fill="none" stroke="#fff" stroke-width="2"/>' + P('M12 7.4V21M5 13a7 7 0 0 0 14 0M8 11h8', 'stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"')],
};

// schéma profilu (starší profily mají jen barvu)
export function schemeOf(prof) {
  if (!prof) return null;
  const s = SCHEMES.find(x => x.k === prof.scheme);
  if (s) return s;
  return { k: '', n: '', a: prof.color || '#ffd25e', b: '#20242b' };
}
// odznak s logem: vlastní obrázek, nebo symbol na podkladu barev schématu
export function logoHTML(prof, size = 40, cls = '') {
  if (!prof) return '';
  const s = schemeOf(prof), L = prof.logo;
  if (L && L.t === 'img' && L.src) return `<img class="plogo ${cls}" src="${L.src}" width="${size}" height="${size}" alt="" style="--pa:${s.a}">`;
  const sym = L && L.t === 'preset' && LOGOS[L.k] ? LOGOS[L.k][1] : null;
  if (!sym) return '';
  const id = 'lg' + Math.random().toString(36).slice(2, 8);
  return `<svg class="plogo ${cls}" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.a}"/><stop offset="1" stop-color="${s.b}"/></linearGradient></defs>
    <circle cx="16" cy="16" r="15.5" fill="url(#${id})"/><g transform="translate(5.2 5.2) scale(.9)" fill="#fff">${sym}</g></svg>`;
}
// nahraný obrázek -> čtverec 160 px (střed), PNG data URL
export async function resizeLogo(file) {
  const bmp = await createImageBitmap(file);
  const N = 160, c = document.createElement('canvas'); c.width = c.height = N;
  const m = Math.min(bmp.width, bmp.height);
  c.getContext('2d').drawImage(bmp, (bmp.width - m) / 2, (bmp.height - m) / 2, m, m, 0, 0, N, N);
  let url = c.toDataURL('image/webp', 0.85);
  if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/png');
  return url;
}
