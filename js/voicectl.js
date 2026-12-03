// Hlasové ovládání: „další“, „zpět“, „mimo“, „treble dvacet“, „double šestnáct“, „bull“, „dvacet pět“.
// Přijme jen celou krátkou větu podle těchto vzorů – komentář volače ani hovor kolem šipku nezadá.
const WORDS = {
  jedna: 1, jednička: 1, dva: 2, dvě: 2, dvojka: 2, tři: 3, trojka: 3, čtyři: 4, čtyřka: 4, pět: 5, pětka: 5, šest: 6, šestka: 6,
  sedm: 7, sedmička: 7, osm: 8, osmička: 8, devět: 9, devítka: 9, deset: 10, desítka: 10, jedenáct: 11, dvanáct: 12, třináct: 13,
  čtrnáct: 14, patnáct: 15, šestnáct: 16, sedmnáct: 17, osmnáct: 18, devatenáct: 19, dvacet: 20, dvacítka: 20,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
};
const MULT = { single: 1, singl: 1, jednoduchá: 1, double: 2, dabl: 2, dable: 2, dvojitá: 2, dvojitou: 2, d: 2, treble: 3, triple: 3, tripl: 3, trebl: 3, trojitá: 3, trojitou: 3, t: 3 };
const CMD = { další: 'next', dál: 'next', dalši: 'next', next: 'next', zpět: 'undo', zpátky: 'undo', vrátit: 'undo', undo: 'undo', mimo: 'miss', vedle: 'miss', nula: 'miss', miss: 'miss', 'odražená': 'miss', vypadla: 'miss' };

// text -> { cmd } | { seg, mult } | null
export function parseVoice(text) {
  const w = String(text).toLowerCase().replace(/[.,!?]/g, ' ').replace(/(\d+)/g, ' $1 ').trim().split(/\s+/).filter(Boolean);
  if (!w.length || w.length > 4) return null;
  if (w.length === 1 && CMD[w[0]]) return { cmd: CMD[w[0]] };
  if (w.length <= 2 && /^(bull|bulls|býk|bul|střed)$/.test(w[w.length - 1]) && (w.length === 1 || /^(double|dabl|celý)$/.test(w[0]))) return { seg: 25, mult: 2 };
  let i = 0, mult = 1;
  if (MULT[w[0]] != null) { mult = MULT[w[0]]; i = 1; }
  const rest = w.slice(i);
  let n = null;
  if (rest.length === 1 && /^\d+$/.test(rest[0])) n = +rest[0];
  else if (rest.length === 1 && WORDS[rest[0]] != null) n = WORDS[rest[0]];
  else if (rest.length === 2 && rest[0] === 'dvacet' && rest[1] === 'pět') n = 25;
  else if (rest.length === 2 && rest[0] === 'twenty' && rest[1] === 'five') n = 25;
  if (n == null) return null;
  if (n === 25 || n === 50) return { seg: 25, mult: n === 50 ? 2 : Math.min(mult, 2) };
  if (n < 1 || n > 20) return null;
  return { seg: n, mult };
}

export class VoiceControl {
  constructor(onResult, onState = () => { }) { this.onResult = onResult; this.onState = onState; this.rec = null; this.on = false; this.mute = () => false; }
  static get supported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  start() {
    if (this.on || !VoiceControl.supported) return false;
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = this.rec = new R();
    r.lang = 'cs-CZ'; r.continuous = true; r.interimResults = false; r.maxAlternatives = 3;
    r.onresult = e => {
      if (this.mute()) return; // mluví volač – neposlouchat sám sebe
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (!e.results[i].isFinal) continue;
        for (const alt of e.results[i]) { const p = parseVoice(alt.transcript); if (p) { this.onResult(p, alt.transcript); break; } }
      }
    };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.on = false; this.onState('denied'); } };
    r.onend = () => { if (this.on) setTimeout(() => { try { this.on && r.start(); } catch { } }, 250); else this.onState('off'); };
    this.on = true;
    try { r.start(); } catch { }
    this.onState('on');
    return true;
  }
  stop() { this.on = false; try { this.rec && this.rec.stop(); } catch { } this.rec = null; this.onState('off'); }
}
