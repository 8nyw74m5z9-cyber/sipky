// Haptická odezva. Android a jiné prohlížeče: navigator.vibrate. iPhone (Safari/PWA od iOS 18) vibrace nemá,
// ale klepnutí na přepínač <input switch> vydá jemné cvaknutí – vzor se skládá z několika cvaknutí po sobě.
let on = true;
export const setHaptic = v => { on = !!v; };
const PAT = {
  tap: [8], dart: [12], double: [14, 60, 14], treble: [14, 50, 14, 50, 14],
  bust: [70, 70, 70], win: [30, 60, 30, 60, 120], big: [20, 40, 20, 40, 20, 40, 20, 40, 120],
};
function tick() {
  const label = document.createElement('label'), inp = document.createElement('input');
  label.ariaHidden = 'true'; label.style.display = 'none';
  inp.type = 'checkbox'; inp.setAttribute('switch', ''); label.appendChild(inp);
  document.head.appendChild(label); label.click(); label.remove();
}
export function haptic(kind = 'tap') {
  if (!on || kind === 'none') return;
  const p = PAT[kind] || PAT.tap;
  try {
    if (navigator.vibrate) { navigator.vibrate(p); return; }
    const n = Math.ceil(p.length / 2);
    for (let i = 0; i < n; i++) setTimeout(tick, i * 110);
  } catch { }
}
