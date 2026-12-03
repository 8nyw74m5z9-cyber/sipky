import { dartValue, dartLabel } from './board.js';
import { checkout, oneDartTarget } from './checkout.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const avg3 = (pts, darts) => darts ? (pts / darts * 3).toFixed(1) : '–';
// společné přepínače
const OPT_IN = { key: 'inMode', label: 'Začátek', values: [['single', 'Volný'], ['double', 'Double in']] };
const OPT_OUT = { key: 'outMode', label: 'Zavření', values: [['double', 'Double out'], ['single', 'Single out']] };
const roundsOpt = (vals, label = 'Délka (kol)') => ({ key: 'rounds', label, values: vals.map(v => [v, v ? String(v) : 'Bez limitu']) });
// konec hry po limitu kol: vyhrává nejvyšší hodnota
function limitEnd(g, done, val) {
  if (!g.opts.rounds || done < g.opts.rounds) return;
  g.over = true; let w = 0; g.players.forEach((p, i) => { if (val(p) > val(g.players[w])) w = i; }); g.winner = w;
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------------- X01 ----------------
const x01 = {
  name: g => `${g.opts.start}${g.opts.sets > 1 ? ` · na ${g.opts.sets} sety` : ''}`,
  title: 'X01 (301 / 501 / 701)',
  defaults: { start: 501, inMode: 'single', outMode: 'double', legs: 1, sets: 1, bull: 0 },
  options: [
    { key: 'start', label: 'Start', values: [[301, '301'], [501, '501'], [701, '701']] },
    { key: 'outMode', label: 'Zavření', values: [['double', 'Double out'], ['master', 'Master out'], ['single', 'Single out']] },
    { key: 'inMode', label: 'Začátek', values: [['single', 'Volný'], ['double', 'Double in']] },
    { key: 'legs', label: 'Na legy', values: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']] },
    { key: 'sets', label: 'Na sety', values: [[1, 'Bez setů'], [2, '2'], [3, '3'], [4, '4']] },
    { key: 'bull', label: 'Kdo začíná', values: [[0, 'Podle pořadí'], [1, 'Bull o začátek']] },
  ],
  init(g) {
    g.players.forEach(p => { p.legs = 0; p.sets = 0; this.resetLeg(g, p); });
    if (g.opts.bull && g.players.length > 1) g.bullup = { d: {} };
  },
  resetLeg(g, p) { p.score = (g.opts.hcp && g.opts.hcp[p.name]) || g.opts.start; p.opened = g.opts.inMode !== 'double'; p.turnStart = p.score; },
  newLeg(g) {
    if (g.setOver) { g.setOver = false; g.players.forEach(p => { p.legs = 0; }); }
    g.players.forEach(p => this.resetLeg(g, p));
  },
  startTurn(g) {
    if (g.bullWinner != null) { g.cur = g.legStarter = g.bullWinner; g.bullWinner = null; g.round = 1; }
    const p = g.players[g.cur]; p.turnStart = p.score;
  },
  // bull o začátek: každý hodí jednu šipku na bull, nejblíž středu začíná
  bullDist: d => d.x != null ? Math.round(Math.hypot(d.x, d.y)) : d.seg === 25 ? (d.mult === 2 ? 3 : 11) : 999,
  roundEnd(g) {
    if (!g.bullup) return;
    const D = g.bullup.d, best = Math.min(...Object.values(D)), win = Object.keys(D).filter(k => D[k] === best);
    if (win.length > 1 || best >= 999) { g.bullup.d = {}; g.bullup.again = true; return; }
    g.bullWinner = +win[0]; g.bullup = null; g.bullDone = g.players[+win[0]].name;
  },
  dart(g, d, e) {
    const p = g.players[g.cur], out = g.opts.outMode;
    if (g.bullup) { e.leg = 0; e.bull = true; const mm = this.bullDist(d); g.bullup.d[g.cur] = mm; g.bullup.again = false; return { endTurn: true, bull: mm }; }
    e.rem = p.score;
    if (p.opened) { const t = oneDartTarget(p.score, out); if (t) e.tgt = t; }
    let v = dartValue(d);
    if (!p.opened) { if (d.mult === 2) p.opened = true; else v = 0; }
    const rem = p.score - v;
    const fin = out === 'single' || d.mult === 2 || (out === 'master' && d.mult === 3);
    if (rem < 0 || (rem === 0 && !fin) || (rem === 1 && out !== 'single')) {
      e.v = 0; e.bust = true; if (e.tgt) e.hit = false;
      p.score = p.turnStart;
      return { bust: true };
    }
    e.v = v; p.score = rem;
    if (e.tgt) e.hit = rem === 0;
    if (rem === 0) {
      p.legs++;
      if (p.legs >= g.opts.legs && g.opts.sets > 1) {
        p.sets++; g.setNo = g.players.reduce((a, q) => a + q.sets, 0);
        if (p.sets >= g.opts.sets) { g.over = true; g.winner = g.cur; }
        else { g.legOver = true; g.setOver = true; g.msg = `${p.name} vyhrává ${g.setNo}. set`; }
      }
      else if (p.legs >= g.opts.legs) { g.over = true; g.winner = g.cur; }
      else { g.legOver = true; g.msg = `${p.name} vyhrává leg ${g.leg}`; }
      return { legWon: true };
    }
    return {};
  },
  turnEnd(g, r) {
    const p = g.players[g.cur];
    if (r.bull != null || (g.bullup && !g.turn.length)) { if (g.bullup && g.bullup.d[g.cur] == null) g.bullup.d[g.cur] = 999; return; }
    const total = r.bust ? 0 : p.turnStart - p.score;
    g.turns.push({ p: g.cur, leg: g.leg, total, darts: (r.legWon || r.bust) ? g.turn.length : 3, bust: !!r.bust, co: r.legWon ? p.turnStart : 0 });
  },
  announce(g, r) {
    const p = g.players[g.cur];
    if (r.bull != null) return r.bull >= 999 ? 'Mimo' : `${r.bull} milimetrů`;
    if (r.legWon) return g.over ? `Hra! Vítěz ${p.name}` : `Leg, ${p.name}`;
    if (r.bust) return 'Přes';
    const t = g.turns[g.turns.length - 1];
    let s = t ? String(t.total) : '';
    if (p.score <= 170 && checkout(p.score, 3, g.opts.outMode)) s += `. ${p.name}, zbývá ${p.score}`;
    return s;
  },
  hint(g) {
    const p = g.players[g.cur];
    if (g.bullup) return `${g.bullup.again ? 'Nerozhodně – znovu. ' : ''}Bull o začátek: jedna šipka na bull, nejblíž středu začíná`;
    if (!p.opened || p.score > 170) return '';
    const left = g.turnDone ? 3 : 3 - g.turn.length;
    const c = checkout(p.score, left, g.opts.outMode, p.name);
    return c ? `Zavření: ${c}` : '';
  },
  render(g) {
    let h = '<table class="sc x01"><thead><tr><th>Hráč</th>';
    if (g.bullup) return h + '<th>Bull o začátek</th></tr></thead><tbody>' + g.players.map((p, i) => `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${g.bullup.d[i] == null ? '–' : g.bullup.d[i] >= 999 ? 'mimo' : g.bullup.d[i] + ' mm'}</td></tr>`).join('') + '</tbody></table>';
    if (g.opts.sets > 1) h += '<th>Sety</th>';
    if (g.opts.legs > 1) h += '<th>Legy</th>';
    h += '<th>Zbývá</th><th>Průměr</th><th>Posl.</th><th>Šipek</th></tr></thead><tbody>';
    g.players.forEach((p, i) => {
      const ts = g.turns.filter(t => t.p === i);
      const pts = ts.reduce((s, t) => s + t.total, 0), dts = ts.reduce((s, t) => s + t.darts, 0);
      const legTurns = ts.filter(t => t.leg === g.leg);
      const last = legTurns.length ? legTurns[legTurns.length - 1] : null;
      const legDarts = g.log.filter(e => e.p === i && e.leg === g.leg).length;
      const hc = g.opts.hcp && g.opts.hcp[p.name];
      h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}${hc && hc !== g.opts.start ? ` <small>(od ${hc})</small>` : ''}${!p.opened ? ' <small>(DI)</small>' : ''}</td>`;
      if (g.opts.sets > 1) h += `<td>${p.sets}</td>`;
      if (g.opts.legs > 1) h += `<td>${p.legs}</td>`;
      h += `<td class="big">${p.score}</td><td>${avg3(pts, dts)}</td><td>${last ? (last.bust ? 'přes' : last.total) : '–'}</td><td>${legDarts}</td></tr>`;
    });
    return h + '</tbody></table>';
  },
};

// ---------------- Kriket ----------------
const CR = [20, 19, 18, 17, 16, 15, 25];
const ALLN = [...Array(20)].map((_, i) => i + 1).concat(25);
const crNums = g => g.nums || CR;
const cricket = {
  name: g => (g.opts.nums === 'crazy' ? 'Kriket – měnící se čísla' : 'Kriket') + (g.opts.mode === 'cutthroat' ? ' cut-throat' : g.opts.mode === 'nopoints' ? ' bez bodů' : ''),
  title: 'Kriket',
  din: true,
  defaults: { nums: 'fixed', mode: 'standard', end: 'all', rounds: 20, inMode: 'single' },
  options: [
    { key: 'nums', label: 'Čísla', values: [['fixed', 'Stálá 15–20'], ['crazy', 'Měnící se']] },
    { key: 'mode', label: 'Body', values: [['standard', 'Klasika'], ['cutthroat', 'Cut-throat'], ['nopoints', 'Bez bodů']] },
    { key: 'end', label: 'Konec', values: [['all', 'Až je vše zavřené'], ['first', 'Kdo první zavře vše']] },
    roundsOpt([0, 15, 20, 25]),
    OPT_IN,
  ],
  init(g) {
    g.nums = g.opts.nums === 'crazy' ? this.pickNums([], []) : CR.slice();
    g.players.forEach(p => { p.marks = Object.fromEntries(ALLN.map(n => [n, 0])); p.points = 0; p.tm = 0; });
  },
  // měnící se čísla: šest náhodných čísel + bull; čísla, která už někdo zasáhl, zůstávají
  pickNums(keep, avoid) {
    const pool = shuffle([...Array(20)].map((_, i) => i + 1).filter(n => !keep.includes(n) && !avoid.includes(n)));
    return keep.concat(pool.slice(0, 6 - keep.length)).sort((a, b) => b - a).concat(25);
  },
  startTurn(g) { g.players[g.cur].tm = 0; },
  closedAll: (g, p) => crNums(g).every(n => p.marks[n] >= 3),
  winnerByPoints(g) {
    const v = p => (g.opts.mode === 'cutthroat' ? -p.points : p.points) * 1000 + crNums(g).reduce((s, n) => s + Math.min(3, p.marks[n]), 0);
    let w = 0; g.players.forEach((p, i) => { if (v(p) > v(g.players[w])) w = i; }); return w;
  },
  dart(g, d, e) {
    const p = g.players[g.cur], nums = crNums(g);
    e.marks = 0;
    if (!nums.includes(d.seg) || !d.mult) return {};
    const others = g.players.filter((_, i) => i !== g.cur);
    for (let k = 0; k < d.mult; k++) {
      if (p.marks[d.seg] < 3) { p.marks[d.seg]++; e.marks++; continue; }
      if (g.opts.mode === 'nopoints') continue;
      const open = others.filter(o => o.marks[d.seg] < 3);
      if (!open.length) continue; // číslo zavřeli všichni – body už nejsou
      if (g.opts.mode === 'cutthroat') open.forEach(o => o.points += d.seg);
      else p.points += d.seg;
      e.marks++;
    }
    p.tm += e.marks;
    const end = g.opts.mode === 'nopoints' ? 'first' : g.opts.end;
    if (end === 'all') {
      if (nums.every(n => g.players.every(q => q.marks[n] >= 3))) { g.over = true; g.winner = this.winnerByPoints(g); return { gameWon: true }; }
    } else if (this.closedAll(g, p)) {
      const pts = others.map(o => o.points);
      const ok = g.opts.mode === 'nopoints' || !pts.length ||
        (g.opts.mode === 'cutthroat' ? p.points <= Math.min(...pts) : p.points >= Math.max(...pts));
      if (ok) { g.over = true; g.winner = g.cur; return { gameWon: true }; }
    }
    return {};
  },
  turnEnd(g) { g.turns.push({ p: g.cur, marks: g.players[g.cur].tm, darts: g.turn.length || 3 }); },
  roundEnd(g, done) {
    if (g.opts.rounds && done >= g.opts.rounds) { g.over = true; g.winner = this.winnerByPoints(g); return; }
    if (g.opts.nums === 'crazy') {
      const keep = g.nums.filter(n => n !== 25 && g.players.some(p => p.marks[n] > 0));
      if (keep.length < 6) {
        const old = g.nums.filter(n => n !== 25 && !keep.includes(n));
        g.nums = this.pickNums(keep, old);
        g.msg = 'Nová čísla: ' + g.nums.filter(n => n !== 25 && !keep.includes(n)).join(', ');
      }
    }
  },
  announce(g, r) { if (r.gameWon) return `Hra! Vítěz ${g.players[g.winner].name}`; const m = g.players[g.cur].tm; return m ? `${m} ${m === 1 ? 'mark' : m < 5 ? 'marky' : 'marků'}` : ''; },
  hint(g) { return g.opts.nums === 'crazy' ? 'Nezasažená čísla se po každém kole mění' : ''; },
  render(g) {
    const sym = m => m >= 3 ? '<span class="m3">Ⓧ</span>' : m === 2 ? '✕' : m === 1 ? '╱' : '';
    let h = '<table class="sc cricket"><thead><tr><th></th>';
    g.players.forEach((p, i) => h += `<th class="${i === g.cur ? 'cur' : ''}">${esc(p.name)}</th>`);
    h += '</tr></thead><tbody>';
    for (const n of crNums(g)) {
      const dead = g.players.every(p => p.marks[n] >= 3);
      h += `<tr class="${dead ? 'dead' : ''}"><td class="num">${n === 25 ? 'B' : n}</td>`;
      g.players.forEach((p, i) => h += `<td class="${i === g.cur ? 'cur' : ''}">${sym(p.marks[n])}</td>`);
      h += '</tr>';
    }
    if (g.opts.mode !== 'nopoints') {
      h += '<tr class="pts"><td>Body</td>';
      g.players.forEach((p, i) => h += `<td class="${i === g.cur ? 'cur' : ''}">${p.points}</td>`);
      h += '</tr>';
    }
    h += '<tr class="mpr"><td>MPR</td>';
    g.players.forEach((p, i) => { const ts = g.turns.filter(t => t.p === i); const m = ts.reduce((s, t) => s + t.marks, 0); h += `<td>${ts.length ? (m / ts.length).toFixed(2) : '–'}</td>`; });
    return h + `</tr></tbody></table><div class="round">Kolo ${g.round}${g.opts.rounds ? ' / ' + g.opts.rounds : ''}</div>`;
  },
};

// ---------------- Around the Clock / Doublové kolečko ----------------
const BOARD_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
function atcSeq(g) {
  if (g.seq) return g.seq;
  const s = []; for (let n = 1; n <= 20; n++) s.push(n); if (g.opts.bull) s.push(25); return s;
}
function atcLabel(n, mode) {
  if (n === 25) return mode === 'double' ? 'Bull' : mode === 'single' ? '25' : 'B';
  return (mode === 'double' ? 'D' : mode === 'triple' ? 'T' : mode === 'single' ? 'S' : '') + n;
}
function atcHit(d, n, mode) {
  if (d.seg !== n || !d.mult) return false;
  if (n === 25) return mode === 'double' ? d.mult === 2 : mode === 'single' ? d.mult === 1 : true;
  return mode === 'any' ? true : mode === 'single' ? d.mult === 1 : mode === 'double' ? d.mult === 2 : d.mult === 3;
}
const atcBase = {
  active: p => !p.done,
  init(g) {
    // pořadí cílů: popořadě, po terči dokola nebo náhodně (stejné pro všechny hráče)
    const o = g.opts.order || 'seq';
    if (o !== 'seq') { const b = o === 'board' ? BOARD_ORDER.slice() : shuffle([...Array(20)].map((_, i) => i + 1)); g.seq = g.opts.bull ? b.concat(25) : b; }
    g.players.forEach(p => { p.pos = 0; p.darts = 0; p.hits = 0; p.tries = 0; p.missed = 0; });
  },
  finish(g, p) { p.pos = atcSeq(g).length; p.done = true; if (g.players.every(q => q.pos >= atcSeq(g).length)) { g.over = true; let w = 0; g.players.forEach((q, i) => { if (q.hits > g.players[w].hits || (q.hits === g.players[w].hits && q.darts < g.players[w].darts)) w = i; }); g.winner = w; } },
  dart(g, d, e) {
    const p = g.players[g.cur], seq = atcSeq(g), n = seq[p.pos];
    p.darts++; p.tries++;
    e.tgt = atcLabel(n, g.opts.mode);
    e.hit = atcHit(d, n, g.opts.mode);
    // limit šipek na jeden cíl: po vyčerpání se jde dál (cíl se počítá jako netrefený)
    if (!e.hit && g.opts.limit && p.tries >= g.opts.limit) {
      p.missed++; p.tries = 0; p.pos++;
      if (p.pos >= seq.length) { this.finish(g, p); return g.over ? { gameWon: true } : { endTurn: true }; }
      return {};
    }
    if (e.hit) {
      p.hits++; p.tries = 0;
      p.pos += (g.opts.skip && g.opts.mode === 'any' && n !== 25) ? d.mult : 1;
      if (p.pos >= seq.length) {
        if (g.opts.limit) { this.finish(g, p); return g.over ? { gameWon: true } : { endTurn: true }; }
        p.pos = seq.length; g.over = true; g.winner = g.cur; return { gameWon: true };
      }
    }
    return {};
  },
  turnEnd(g) { g.turns.push({ p: g.cur, darts: g.turn.length || 3 }); },
  roundEnd(g, done) { limitEnd(g, done, p => p.pos * 1000 - p.darts); },
  announce(g, r) {
    const p = g.players[g.cur];
    if (r.gameWon) return `Hotovo! ${p.name}, ${p.darts} šipek`;
    const seq = atcSeq(g);
    return `${p.name}: ${atcLabel(seq[p.pos], g.opts.mode).replace('D', 'double ').replace('T', 'treble ').replace('S', '')}`;
  },
  hint(g) { const p = g.players[g.cur]; const seq = atcSeq(g); return p.pos < seq.length ? `Cíl: ${atcLabel(seq[p.pos], g.opts.mode)}` : ''; },
  render(g) {
    const seq = atcSeq(g);
    let h = '<table class="sc atc"><thead><tr><th>Hráč</th><th>Cíl</th><th>Postup</th><th>Šipek</th><th>Úsp.</th></tr></thead><tbody>';
    g.players.forEach((p, i) => {
      const pct = Math.round(p.pos / seq.length * 100);
      h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.pos < seq.length ? atcLabel(seq[p.pos], g.opts.mode) : '✓'}</td>
      <td><div class="bar"><i style="width:${pct}%"></i></div>${g.opts.limit && p.pos < seq.length ? `<small class="try">${p.tries}/${g.opts.limit}</small>` : ''}</td><td>${p.darts}</td><td>${p.darts ? Math.round(p.hits / p.darts * 100) + '%' : '–'}</td></tr>`;
    });
    return h + '</tbody></table>';
  },
};
const atc = {
  ...atcBase,
  name: g => 'Around the Clock' + (g.opts.mode === 'double' ? ' – double' : g.opts.mode === 'triple' ? ' – treble' : g.opts.mode === 'single' ? ' – single' : ''),
  title: 'Around the Clock',
  defaults: { mode: 'any', skip: false, bull: true, rounds: 0 },
  options: [
    { key: 'mode', label: 'Počítá se', values: [['any', 'Cokoli'], ['single', 'Jen single'], ['double', 'Jen double'], ['triple', 'Jen treble']] },
    { key: 'skip', label: 'Násobky přeskakují', values: [[false, 'Ne'], [true, 'Ano']] },
    { key: 'bull', label: 'Na konci bull', values: [[true, 'Ano'], [false, 'Ne']] },
    roundsOpt([0, 10, 15, 20]),
  ],
};
const doubles = {
  ...atcBase,
  name: g => 'Doublové kolečko' + (g.opts.order === 'board' ? ' po terči' : g.opts.order === 'random' ? ' náhodně' : '') + (g.opts.limit ? ` (${g.opts.limit} šipky)` : ''),
  title: 'Doublové kolečko',
  defaults: { mode: 'double', skip: false, bull: true, order: 'board', limit: 0, rounds: 0 },
  options: [
    { key: 'order', label: 'Pořadí', values: [['seq', '1 → 20'], ['board', 'Po terči'], ['random', 'Náhodně']] },
    { key: 'limit', label: 'Šipek na double', values: [[0, 'Dokud netrefím'], [3, '3'], [6, '6'], [9, '9']] },
    { key: 'bull', label: 'Na konci bull', values: [[true, 'Ano'], [false, 'Ne']] },
    roundsOpt([0, 10, 15, 20]),
  ],
};

// ---------------- Bob's 27 ----------------
const B27 = [...Array(20)].map((_, i) => i + 1).concat(25);
const bobs27 = {
  name: () => "Bob's 27",
  title: "Bob's 27 (trénink double)",
  defaults: { dieOut: true },
  options: [{ key: 'dieOut', label: 'Pod nulou konec', values: [[true, 'Ano'], [false, 'Ne']] }],
  init(g) { g.players.forEach(p => { p.score = 27; p.idx = 0; p.out = false; p.fin = false; p.th = 0; }); },
  active: p => !p.out && !p.fin,
  startTurn(g) { g.players[g.cur].th = 0; },
  dart(g, d, e) {
    const p = g.players[g.cur], n = B27[p.idx];
    e.tgt = n === 25 ? 'Bull' : 'D' + n;
    e.hit = d.seg === n && d.mult === 2;
    if (e.hit) p.th++;
    return {};
  },
  turnEnd(g) {
    const p = g.players[g.cur], n = B27[p.idx], val = n === 25 ? 50 : n * 2;
    p.score += p.th ? p.th * val : -val;
    g.turns.push({ p: g.cur, hits: p.th, darts: 3 });
    p.idx++;
    if (g.opts.dieOut && p.score <= 0) p.out = true;
    if (p.idx >= B27.length) p.fin = true;
    if (g.players.every(q => !this.active(q))) {
      g.over = true;
      let w = 0; g.players.forEach((q, i) => { if (q.score > g.players[w].score) w = i; });
      g.winner = w;
    }
  },
  announce(g) { const p = g.players[g.cur]; return p.out ? `${p.name} končí` : `${p.th ? '+' : ''}${p.score}`; },
  hint(g) { const p = g.players[g.cur]; const n = B27[p.idx]; return n ? `Cíl: ${n === 25 ? 'Bull' : 'D' + n}` : ''; },
  render(g) {
    let h = '<table class="sc"><thead><tr><th>Hráč</th><th>Skóre</th><th>Cíl</th><th>Zásahy</th></tr></thead><tbody>';
    g.players.forEach((p, i) => {
      const n = B27[p.idx];
      const hits = g.log.filter(e => e.p === i && e.hit).length, att = g.log.filter(e => e.p === i).length;
      h += `<tr class="${i === g.cur ? 'cur' : ''} ${p.out ? 'out' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.score}</td><td>${p.out ? 'konec' : n ? (n === 25 ? 'Bull' : 'D' + n) : '✓'}</td><td>${hits}/${att}</td></tr>`;
    });
    return h + '</tbody></table>';
  },
};

// ---------------- Shanghai ----------------
const shanghai = {
  name: () => 'Shanghai',
  title: 'Shanghai',
  defaults: { rounds: 7 },
  options: [{ key: 'rounds', label: 'Délka (kol)', values: [[7, '1–7'], [10, '1–10'], [20, '1–20']] }],
  init(g) { g.players.forEach(p => { p.score = 0; }); },
  dart(g, d, e) {
    const p = g.players[g.cur], n = g.round;
    e.tgt = String(n); e.hit = d.seg === n && d.mult > 0;
    if (e.hit) p.score += dartValue(d);
    const ms = new Set([...g.turn, d].filter(x => x.seg === n).map(x => x.mult));
    if (ms.has(1) && ms.has(2) && ms.has(3)) { g.over = true; g.winner = g.cur; g.msg = 'SHANGHAI!'; return { gameWon: true }; }
    return {};
  },
  turnEnd(g) { g.turns.push({ p: g.cur, total: g.turn.reduce((s, d) => s + (d.seg === g.round ? dartValue(d) : 0), 0), darts: 3 }); },
  roundEnd(g, done) {
    if (done < g.opts.rounds) return;
    g.over = true; let w = 0; g.players.forEach((p, i) => { if (p.score > g.players[w].score) w = i; }); g.winner = w;
  },
  announce(g, r) { if (r.gameWon) return 'Shanghai!'; const t = g.turns[g.turns.length - 1]; return t ? String(t.total) : ''; },
  hint(g) { return `Cíl: ${g.round}`; },
  render(g) {
    let h = `<div class="round">Kolo ${g.round} / ${g.opts.rounds} – cíl <b>${g.round}</b></div><table class="sc"><thead><tr><th>Hráč</th><th>Body</th></tr></thead><tbody>`;
    g.players.forEach((p, i) => h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.score}</td></tr>`);
    return h + '</tbody></table>';
  },
};

// ---------------- Halve-It ----------------
const HI = [15, 16, 'D', 17, 18, 'T', 19, 20, 'B'];
const hiLabel = t => t === 'D' ? 'libovolný double' : t === 'T' ? 'libovolný treble' : t === 'B' ? 'Bull' : String(t);
const halveit = {
  name: () => 'Halve-It',
  title: 'Halve-It',
  defaults: { start: 40 },
  options: [{ key: 'start', label: 'Start', values: [[0, '0'], [40, '40']] }],
  init(g) { g.players.forEach(p => { p.score = g.opts.start; p.th = 0; }); },
  startTurn(g) { g.players[g.cur].th = 0; },
  dart(g, d, e) {
    const p = g.players[g.cur], t = HI[g.round - 1];
    const hit = t === 'D' ? d.mult === 2 : t === 'T' ? d.mult === 3 : t === 'B' ? d.seg === 25 : d.seg === t && d.mult > 0;
    e.tgt = t === 'B' ? 'Bull' : String(t); e.hit = hit;
    if (hit) p.th += dartValue(d);
    return {};
  },
  turnEnd(g) {
    const p = g.players[g.cur];
    if (p.th) p.score += p.th; else p.score = Math.floor(p.score / 2);
    g.turns.push({ p: g.cur, total: p.th, darts: 3 });
  },
  roundEnd(g, done) {
    if (done < HI.length) return;
    g.over = true; let w = 0; g.players.forEach((p, i) => { if (p.score > g.players[w].score) w = i; }); g.winner = w;
  },
  announce(g) { const p = g.players[g.cur]; return p.th ? String(p.th) : 'Půlka'; },
  hint(g) { return `Cíl: ${hiLabel(HI[g.round - 1])}`; },
  render(g) {
    let h = `<div class="round">Kolo ${g.round} / ${HI.length} – cíl <b>${hiLabel(HI[g.round - 1])}</b></div><table class="sc"><thead><tr><th>Hráč</th><th>Body</th></tr></thead><tbody>`;
    g.players.forEach((p, i) => h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.score}</td></tr>`);
    return h + '</tbody></table>';
  },
};

// ---------------- Sčítání (trénink skóre) ----------------
const scoring = {
  name: g => `Sčítání ${g.opts.rounds} kol`,
  title: 'Sčítání (trénink průměru)',
  din: true,
  defaults: { rounds: 10, inMode: 'single' },
  options: [{ key: 'rounds', label: 'Délka (kol)', values: [[5, '5'], [10, '10'], [20, '20'], [33, '33 (99 šipek)']] }, OPT_IN],
  init(g) { g.players.forEach(p => { p.score = 0; }); },
  dart(g, d, e) { const v = dartValue(d); e.v = v; g.players[g.cur].score += v; return {}; },
  turnEnd(g) { g.turns.push({ p: g.cur, total: g.turn.reduce((s, d) => s + dartValue(d), 0), darts: 3 }); },
  roundEnd(g, done) {
    if (done < g.opts.rounds) return;
    g.over = true; let w = 0; g.players.forEach((p, i) => { if (p.score > g.players[w].score) w = i; }); g.winner = w;
  },
  announce(g) { const t = g.turns[g.turns.length - 1]; return t ? String(t.total) : ''; },
  hint() { return ''; },
  render(g) {
    let h = `<div class="round">Kolo ${g.round} / ${g.opts.rounds}</div><table class="sc"><thead><tr><th>Hráč</th><th>Body</th><th>Průměr</th><th>Nejvíc</th></tr></thead><tbody>`;
    g.players.forEach((p, i) => {
      const ts = g.turns.filter(t => t.p === i);
      h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.score}</td><td>${avg3(p.score, ts.length * 3)}</td><td>${ts.length ? Math.max(...ts.map(t => t.total)) : '–'}</td></tr>`;
    });
    return h + '</tbody></table>';
  },
};

// ---------------- Parchís (šipkové Člověče, nezlob se) ----------------
// Počítá se od 0 nahoru k cíli (301/501). Kdo dorovná skóre soupeře, vyhodí ho zpátky na 0.
const parchis = {
  name: g => `Parchís ${g.opts.target}`,
  title: 'Parchís (Člověče, nezlob se)',
  din: true,
  defaults: { target: 301, outMode: 'exact', inMode: 'single', rounds: 0 },
  options: [
    { key: 'target', label: 'Cíl', values: [[301, '301'], [501, '501']] },
    { key: 'outMode', label: 'Zavření', values: [['exact', 'Přesně (single out)'], ['double', 'Double out']] },
    OPT_IN,
    roundsOpt([0, 10, 15, 20]),
  ],
  roundEnd(g, done) { limitEnd(g, done, p => p.score); },
  init(g) { g.players.forEach(p => { p.score = 0; p.turnStart = 0; p.kicks = 0; p.fell = 0; p.turnKicks = []; }); },
  startTurn(g) { const p = g.players[g.cur]; p.turnStart = p.score; p.turnKicks = []; },
  dart(g, d, e) {
    const p = g.players[g.cur], T = g.opts.target, dbl = g.opts.outMode === 'double';
    const v = dartValue(d), nw = p.score + v;
    e.rem = T - p.score;
    if (nw > T || (dbl && nw === T && d.mult !== 2) || (dbl && nw === T - 1)) {
      e.v = 0; e.bust = true; p.score = p.turnStart;
      return { bust: true };
    }
    e.v = v; p.score = nw;
    if (nw === T) { g.over = true; g.winner = g.cur; return { gameWon: true }; }
    const kicked = [];
    if (nw > 0) g.players.forEach((q, i) => {
      if (i !== g.cur && q.score === nw) { q.score = 0; q.turnStart = 0; q.fell++; p.kicks++; kicked.push(q.name); }
    });
    if (kicked.length) { e.kick = kicked; p.turnKicks.push(...kicked); return { kick: kicked }; }
    return {};
  },
  turnEnd(g, r) {
    const p = g.players[g.cur];
    g.turns.push({ p: g.cur, total: r.bust ? 0 : p.score - p.turnStart, darts: (r.bust || r.gameWon) ? g.turn.length : 3, bust: !!r.bust, kicks: p.turnKicks.length });
  },
  announce(g, r) {
    const p = g.players[g.cur];
    if (r.gameWon) return `Hra! Vítěz ${p.name}`;
    if (r.bust) return 'Přes';
    const t = g.turns[g.turns.length - 1];
    return t ? `${t.total}. ${p.name} má ${p.score}` : '';
  },
  hint(g) {
    const p = g.players[g.cur], T = g.opts.target, rem = T - p.score;
    const parts = [];
    // koho jde jednou šipkou vyhodit (rozdíl do 60)
    const prey = g.players.filter((q, i) => i !== g.cur && q.score > p.score && q.score - p.score <= 60)
      .map(q => `${q.name} +${q.score - p.score}`);
    if (prey.length) parts.push('Vyhoď: ' + prey.join(', '));
    if (rem <= (g.opts.outMode === 'double' ? 170 : 180)) {
      const left = g.turnDone ? 3 : 3 - g.turn.length;
      const c = checkout(rem, left, g.opts.outMode === 'double' ? 'double' : 'single');
      parts.push(c ? `Do cíle: ${c}` : `Do cíle ${rem}`);
    }
    return parts.join(' · ');
  },
  render(g) {
    const T = g.opts.target;
    let h = '<table class="sc parchis"><thead><tr><th>Hráč</th><th>Skóre</th><th>Zbývá</th><th>Vyhodil</th><th>Spadl</th></tr></thead><tbody>';
    g.players.forEach((p, i) => {
      h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.score}</td><td>${T - p.score}</td><td>${p.kicks}</td><td>${p.fell}</td></tr>`;
    });
    return h + '</tbody></table>';
  },
};

// ---------------- Killer ----------------
// Každý má své číslo. Zásahem doublu svého čísla se stane zabijákem, pak doubly soupeřů berou životy.
const killer = {
  name: () => 'Killer',
  title: 'Killer',
  defaults: { lives: 3, suicide: true, rounds: 0 },
  options: [
    { key: 'lives', label: 'Životů', values: [[3, '3'], [5, '5']] },
    { key: 'suicide', label: 'Vlastní double zabijáka', values: [[true, 'Bere život'], [false, 'Nic']] },
    roundsOpt([0, 10, 20]),
  ],
  init(g) {
    const nums = shuffle([...Array(20)].map((_, i) => i + 1));
    g.players.forEach((p, i) => { p.num = nums[i]; p.lives = g.opts.lives; p.killer = false; p.kills = 0; p.ev = []; });
  },
  active: p => p.lives > 0,
  startTurn(g) { g.players[g.cur].ev = []; },
  dart(g, d, e) {
    const p = g.players[g.cur];
    if (d.mult !== 2 || d.seg === 25) return {};
    if (d.seg === p.num) {
      if (!p.killer) { p.killer = true; e.hit = true; p.ev.push(`${p.name} je zabiják`); }
      else if (g.opts.suicide) { p.lives--; p.ev.push(`${p.name} si vzal život`); }
    } else if (p.killer) {
      const q = g.players.find(o => o.num === d.seg && o.lives > 0);
      if (q) { q.lives--; p.kills++; e.hit = true; p.ev.push(q.lives ? `${q.name} má ${q.lives}` : `${q.name} vypadl`); }
    }
    const alive = g.players.filter(o => o.lives > 0);
    if (alive.length <= 1 && g.players.length > 1) { g.over = true; g.winner = g.players.indexOf(alive[0] || p); return { gameWon: true }; }
    if (p.lives <= 0) return { endTurn: true };
    return {};
  },
  turnEnd(g) { g.turns.push({ p: g.cur, darts: g.turn.length || 3 }); },
  roundEnd(g, done) { limitEnd(g, done, p => p.lives * 100 + p.kills); },
  announce(g, r) { const p = g.players[g.cur]; if (r.gameWon) return `Hra! Vítěz ${g.players[g.winner].name}`; return p.ev.join('. '); },
  hint(g) {
    const p = g.players[g.cur];
    if (!p.killer) return `Staň se zabijákem: D${p.num}`;
    return 'Zabíjej: ' + g.players.filter(q => q !== p && q.lives > 0).map(q => `D${q.num} ${q.name}`).join(', ');
  },
  render(g) {
    let h = '<table class="sc killer"><thead><tr><th>Hráč</th><th>Číslo</th><th>Životy</th><th>Zabiják</th></tr></thead><tbody>';
    g.players.forEach((p, i) => {
      const hearts = '●'.repeat(Math.max(0, p.lives)) + '<span class="lost">' + '●'.repeat(Math.max(0, g.opts.lives - p.lives)) + '</span>';
      h += `<tr class="${i === g.cur ? 'cur' : ''} ${p.lives <= 0 ? 'out' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">D${p.num}</td><td class="lives">${hearts}</td><td>${p.lives <= 0 ? 'mimo' : p.killer ? '✓' : '–'}</td></tr>`;
    });
    return h + '</tbody></table>';
  },
};

// ---------------- 121 (trénink zavírání) ----------------
// Na zavření cíle je 9 šipek. Povede se – cíl o 1 výš, nepovede – o 1 níž (ne pod start).
const c121 = {
  name: g => `${g.opts.start}${g.opts.outMode === 'single' ? ' single out' : ''} (zavírání)`,
  title: '121 (trénink zavírání)',
  defaults: { start: 121, outMode: 'double', rounds: 20 },
  options: [{ key: 'start', label: 'Start', values: [[61, '61'], [81, '81'], [121, '121']] }, OPT_OUT, roundsOpt([10, 20, 30])],
  init(g) { g.players.forEach(p => { p.target = g.opts.start; p.rem = p.target; p.left = 9; p.best = 0; p.ok = 0; p.att = 0; p.last = null; }); },
  startTurn(g) { const p = g.players[g.cur]; p.turnStart = p.rem; p.last = null; },
  next(g, p, ok) {
    p.att++;
    if (ok) { p.ok++; p.best = Math.max(p.best, p.target); p.last = `Zavřeno ${p.target}`; p.target++; }
    else { p.last = `Nezavřeno ${p.target}`; p.target = Math.max(g.opts.start, p.target - 1); }
    p.rem = p.target; p.left = 9;
  },
  dart(g, d, e) {
    const p = g.players[g.cur], dbl = g.opts.outMode === 'double';
    e.tgt = 'C' + p.target; e.rem = p.rem;
    const nr = p.rem - dartValue(d);
    p.left--;
    if (nr < 0 || (dbl && nr === 1) || (nr === 0 && dbl && d.mult !== 2)) {
      e.bust = true; e.hit = false; p.rem = p.turnStart;
      p.left -= 2 - e.di; // zbylé šipky tahu propadají
      if (p.left <= 0) this.next(g, p, false);
      return { bust: true };
    }
    p.rem = nr;
    if (nr === 0) { e.hit = true; this.next(g, p, true); return { endTurn: true }; }
    if (p.left <= 0) { e.hit = false; this.next(g, p, false); return { endTurn: true }; }
    return {};
  },
  turnEnd(g) { g.turns.push({ p: g.cur, darts: g.turn.length || 3 }); },
  roundEnd(g, done) { limitEnd(g, done, p => p.best * 1000 + p.target); },
  announce(g, r) { const p = g.players[g.cur]; return p.last ? `${p.last}. Cíl ${p.target}` : r.bust ? 'Přes' : `Zbývá ${p.rem}`; },
  hint(g) {
    const p = g.players[g.cur];
    const c = checkout(p.rem, Math.min(g.turnDone ? 3 : 3 - g.turn.length, p.left), g.opts.outMode);
    return `Cíl ${p.target}: ${c || 'zbývá ' + p.rem} · šipek ${p.left}`;
  },
  render(g) {
    let h = '<table class="sc"><thead><tr><th>Hráč</th><th>Cíl</th><th>Zbývá</th><th>Šipek</th><th>Zavřeno</th><th>Max</th></tr></thead><tbody>';
    g.players.forEach((p, i) => {
      h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.target}</td><td>${p.rem}</td><td>${p.left}</td><td>${p.ok}/${p.att}</td><td>${p.best || '–'}</td></tr>`;
    });
    return h + `</tbody></table><div class="round">Kolo ${g.round} / ${g.opts.rounds}</div>`;
  },
};

// ---------------- Náhodná zavření ----------------
const CO_RANGES = { low: [2, 40], mid: [41, 100], high: [101, 170], all: [2, 170] };
const checkouts = {
  name: () => 'Náhodná zavření',
  title: 'Náhodná zavření (trénink)',
  defaults: { range: 'all', outMode: 'double', rounds: 10 },
  options: [
    { key: 'range', label: 'Rozsah', values: [['low', '2–40'], ['mid', '41–100'], ['high', '101–170'], ['all', '2–170']] },
    OPT_OUT,
    roundsOpt([10, 20, 30]),
  ],
  init(g) { g.players.forEach(p => { p.hits = 0; p.tries = 0; p.target = 0; p.rem = 0; p.ok = false; }); },
  startTurn(g) {
    const p = g.players[g.cur], [a, b] = CO_RANGES[g.opts.range];
    let n, guard = 0;
    do { n = a + Math.floor(Math.random() * (b - a + 1)); } while (!checkout(n, 3, g.opts.outMode) && guard++ < 200);
    p.target = n; p.rem = n; p.ok = false;
  },
  dart(g, d, e) {
    const p = g.players[g.cur], dbl = g.opts.outMode === 'double';
    e.tgt = 'R' + p.target; e.rem = p.rem;
    const nr = p.rem - dartValue(d);
    if (nr < 0 || (dbl && nr === 1) || (nr === 0 && dbl && d.mult !== 2)) { e.bust = true; e.hit = false; return { bust: true }; }
    p.rem = nr;
    if (nr === 0) { e.hit = true; p.ok = true; p.hits++; return { endTurn: true }; }
    return {};
  },
  turnEnd(g) { const p = g.players[g.cur]; p.tries++; g.turns.push({ p: g.cur, darts: g.turn.length || 3, ok: p.ok }); },
  roundEnd(g, done) { limitEnd(g, done, p => p.hits); },
  announce(g) { const p = g.players[g.cur]; return p.ok ? `Zavřeno ${p.target}` : `Nezavřeno ${p.target}`; },
  hint(g) { const p = g.players[g.cur]; const c = checkout(p.rem, g.turnDone ? 3 : 3 - g.turn.length, g.opts.outMode); return `Zavři ${p.target}${c ? ': ' + c : ''}`; },
  render(g) {
    let h = '<table class="sc"><thead><tr><th>Hráč</th><th>Cíl</th><th>Zbývá</th><th>Zavřeno</th><th>Úsp.</th></tr></thead><tbody>';
    g.players.forEach((p, i) => {
      h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.target || '–'}</td><td>${p.rem}</td><td>${p.hits}/${p.tries}</td><td>${p.tries ? Math.round(p.hits / p.tries * 100) + '%' : '–'}</td></tr>`;
    });
    return h + `</tbody></table><div class="round">Kolo ${g.round} / ${g.opts.rounds}</div>`;
  },
};

// ---------------- Golf ----------------
// Jamka n = číslo n. Počítá se poslední hozená šipka: double 1, treble 2, single 3, vedle 5. Hráč může skončit dřív (Další).
const golf = {
  name: g => `Golf ${g.opts.holes} jamek`,
  title: 'Golf',
  defaults: { holes: 9 },
  options: [{ key: 'holes', label: 'Jamek', values: [[9, '9'], [18, '18']] }],
  init(g) { g.players.forEach(p => { p.score = 0; p.cards = []; }); },
  hole: g => ((g.round - 1) % 20) + 1,
  strokes: (g, d) => d && d.seg === golf.hole(g) ? (d.mult === 2 ? 1 : d.mult === 3 ? 2 : 3) : 5,
  dart(g, d, e) {
    e.tgt = String(this.hole(g)); e.hit = d.seg === this.hole(g);
    return d.seg === this.hole(g) && d.mult === 2 ? { endTurn: true } : {}; // double = nejlepší, dál se nehází
  },
  turnEnd(g) {
    const p = g.players[g.cur], last = g.turn[g.turn.length - 1], st = this.strokes(g, last);
    p.score += st; p.cards.push(st);
    g.turns.push({ p: g.cur, total: st, darts: g.turn.length || 1 });
  },
  roundEnd(g, done) {
    if (done < g.opts.holes) return;
    g.over = true; let w = 0; g.players.forEach((p, i) => { if (p.score < g.players[w].score) w = i; }); g.winner = w;
  },
  announce(g) { const t = g.turns[g.turns.length - 1]; return t ? `${t.total === 1 ? 'Birdie, jedna rána' : t.total === 5 ? 'Vedle, pět ran' : t.total + ' rány'}` : ''; },
  hint(g) { return `Jamka ${this.hole(g)} – double 1, treble 2, single 3, vedle 5. Počítá se poslední šipka, můžeš skončit dřív.`; },
  render(g) {
    let h = `<div class="round">Jamka ${golf.hole(g)} / ${g.opts.holes}</div><table class="sc"><thead><tr><th>Hráč</th><th>Rány</th><th>Poslední jamky</th></tr></thead><tbody>`;
    g.players.forEach((p, i) => { h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.score}</td><td>${p.cards.slice(-6).join(' ') || '–'}</td></tr>`; });
    return h + '</tbody></table>';
  },
};

// ---------------- Baseball ----------------
// Směna n = číslo n. Single 1 bod, double 2, treble 3. Po 9 směnách vyhrává nejvíc bodů.
const baseball = {
  name: () => 'Baseball',
  title: 'Baseball',
  defaults: {},
  options: [],
  init(g) { g.players.forEach(p => { p.score = 0; p.inn = []; }); },
  dart(g, d, e) {
    const n = g.round, p = g.players[g.cur];
    e.tgt = String(n); e.hit = d.seg === n;
    if (d.seg === n) { e.v = d.mult; p.score += d.mult; p.cur = (p.cur || 0) + d.mult; }
    return {};
  },
  startTurn(g) { g.players[g.cur].cur = 0; },
  turnEnd(g) { const p = g.players[g.cur]; p.inn.push(p.cur || 0); g.turns.push({ p: g.cur, total: p.cur || 0, darts: 3 }); },
  roundEnd(g, done) {
    if (done < 9) return;
    g.over = true; let w = 0; g.players.forEach((p, i) => { if (p.score > g.players[w].score) w = i; }); g.winner = w;
  },
  announce(g) { const t = g.turns[g.turns.length - 1]; return t ? (t.total ? `${t.total} ${t.total === 1 ? 'bod' : t.total < 5 ? 'body' : 'bodů'}` : 'Nic') : ''; },
  hint(g) { return `Směna ${g.round} / 9 – házej na ${g.round}: single 1, double 2, treble 3`; },
  render(g) {
    let h = `<div class="round">Směna ${Math.min(g.round, 9)} / 9</div><table class="sc"><thead><tr><th>Hráč</th><th>Body</th><th>Směny</th></tr></thead><tbody>`;
    g.players.forEach((p, i) => { h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.score}</td><td>${p.inn.join(' ') || '–'}</td></tr>`; });
    return h + '</tbody></table>';
  },
};

// ---------------- Mickey Mouse ----------------
// Jako kriket: 20 až 12, pak Double (jakýkoli double), Treble (jakýkoli treble) a Bull. Každé pole 3 marky.
const MM = [20, 19, 18, 17, 16, 15, 14, 13, 12, 'D', 'T', 'B'];
const mmLabel = k => k === 'D' ? 'Double' : k === 'T' ? 'Treble' : k === 'B' ? 'Bull' : String(k);
const mickey = {
  name: () => 'Mickey Mouse',
  title: 'Mickey Mouse (kriket 12–20, doubly, treble, bull)',
  defaults: { rounds: 25 },
  options: [roundsOpt([0, 20, 25, 30])],
  init(g) { g.players.forEach(p => { p.marks = Object.fromEntries(MM.map(k => [k, 0])); p.points = 0; p.tm = 0; }); },
  startTurn(g) { g.players[g.cur].tm = 0; },
  // co šipka zasáhla: [pole, počet marků, body za mark]
  hits(d) {
    if (!d.mult) return [];
    if (d.seg === 25) return [['B', d.mult, 25]];
    const out = [];
    if (d.seg >= 12 && d.seg <= 20) out.push([d.seg, d.mult, d.seg]);
    if (d.mult === 2) out.push(['D', 1, d.seg * 2]);
    if (d.mult === 3) out.push(['T', 1, d.seg * 3]);
    return out;
  },
  dart(g, d, e) {
    const p = g.players[g.cur], others = g.players.filter((_, i) => i !== g.cur);
    e.marks = 0;
    for (const [k, n, val] of this.hits(d)) for (let i = 0; i < n; i++) {
      if (p.marks[k] < 3) { p.marks[k]++; e.marks++; continue; }
      if (others.some(o => o.marks[k] < 3)) { p.points += val; e.marks++; }
    }
    p.tm += e.marks;
    if (MM.every(k => p.marks[k] >= 3) && (!others.length || p.points >= Math.max(...others.map(o => o.points)))) { g.over = true; g.winner = g.cur; return { gameWon: true }; }
    return {};
  },
  turnEnd(g) { g.turns.push({ p: g.cur, marks: g.players[g.cur].tm, darts: g.turn.length || 3 }); },
  roundEnd(g, done) {
    if (!g.opts.rounds || done < g.opts.rounds) return;
    g.over = true;
    const v = p => p.points * 1000 + MM.reduce((s, k) => s + Math.min(3, p.marks[k]), 0);
    let w = 0; g.players.forEach((p, i) => { if (v(p) > v(g.players[w])) w = i; }); g.winner = w;
  },
  announce(g, r) { if (r.gameWon) return `Hra! Vítěz ${g.players[g.winner].name}`; const m = g.players[g.cur].tm; return m ? `${m} ${m === 1 ? 'mark' : m < 5 ? 'marky' : 'marků'}` : ''; },
  hint() { return 'Zavři 20–12, pak jakýkoli double, treble a bull (3× každé)'; },
  render(g) {
    const sym = m => m >= 3 ? '<span class="m3">Ⓧ</span>' : m === 2 ? '✕' : m === 1 ? '╱' : '';
    let h = '<table class="sc cricket"><thead><tr><th></th>';
    g.players.forEach((p, i) => h += `<th class="${i === g.cur ? 'cur' : ''}">${esc(p.name)}</th>`);
    h += '</tr></thead><tbody>';
    for (const k of MM) { h += `<tr><td class="cn">${mmLabel(k)}</td>`; g.players.forEach(p => h += `<td>${sym(p.marks[k])}</td>`); h += '</tr>'; }
    h += '<tr class="pts"><td>Body</td>'; g.players.forEach(p => h += `<td class="big">${p.points}</td>`);
    return h + '</tr></tbody></table>';
  },
};

// ---------------- Rozehrání ----------------
// Krátká rutina před zápasem: po třech šipkách na T20, D16, D20 a bull; počítají se zásahy.
const WU = { short: ['T20', 'T20', 'T20', 'D16', 'D16', 'D20', 'D20', 'Bull'], long: ['T20', 'T20', 'T20', 'T19', 'T19', 'D16', 'D16', 'D20', 'D20', 'D8', 'D10', 'Bull', 'Bull'] };
const wuHit = (t, d) => t === 'Bull' ? d.seg === 25 : d.seg === +t.slice(1) && d.mult === (t[0] === 'T' ? 3 : 2);
const warmup = {
  name: g => `Rozehrání${g.opts.len === 'long' ? ' (delší)' : ''}`,
  title: 'Rozehrání před zápasem',
  defaults: { len: 'short' },
  options: [{ key: 'len', label: 'Délka', values: [['short', '24 šipek'], ['long', '39 šipek']] }],
  init(g) { g.players.forEach(p => { p.score = 0; p.by = {}; }); },
  target: g => WU[g.opts.len][Math.min(g.round, WU[g.opts.len].length) - 1],
  dart(g, d, e) {
    const t = this.target(g), p = g.players[g.cur], hit = wuHit(t, d);
    e.tgt = t; e.hit = hit;
    const b = p.by[t] || (p.by[t] = [0, 0]); b[0]++; if (hit) { b[1]++; p.score++; }
    return {};
  },
  turnEnd(g) { g.turns.push({ p: g.cur, darts: g.turn.length || 3 }); },
  roundEnd(g, done) {
    if (done < WU[g.opts.len].length) return;
    g.over = true; let w = 0; g.players.forEach((p, i) => { if (p.score > g.players[w].score) w = i; }); g.winner = w;
    g.msg = 'Rozehráno';
  },
  announce(g) { const p = g.players[g.cur], t = this.target(g), b = p.by[t]; return b ? `${t}: ${b[1]} z ${b[0]}` : ''; },
  hint(g) { const L = WU[g.opts.len]; return `Rozehrání ${Math.min(g.round, L.length)}/${L.length}: 3 šipky na ${this.target(g)}`; },
  render(g) {
    const ts = [...new Set(WU[g.opts.len])];
    let h = `<div class="round">Cíl: <b>${warmup.target(g)}</b></div><table class="sc"><thead><tr><th>Hráč</th>${ts.map(t => `<th>${t}</th>`).join('')}<th>Celkem</th></tr></thead><tbody>`;
    g.players.forEach((p, i) => { h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td>${ts.map(t => `<td>${p.by[t] ? p.by[t][1] + '/' + p.by[t][0] : '–'}</td>`).join('')}<td class="big">${p.score}</td></tr>`; });
    return h + '</tbody></table>';
  },
};

// ---------------- Catch 40 ----------------
// Zavírání 61, 62 … 100: na každé číslo 6 šipek. Za 2 šipky 3 body, za 3 šipky 2 body, za 4–6 šipek 1 bod.
const catch40 = {
  name: g => `Catch 40${g.opts.n < 40 ? ` (61–${60 + g.opts.n})` : ''}`,
  title: 'Catch 40 (zavírání 61–100)',
  defaults: { n: 40, outMode: 'double' },
  options: [{ key: 'n', label: 'Čísla', values: [[10, '61–70'], [20, '61–80'], [40, '61–100']] }, OPT_OUT],
  init(g) { g.players.forEach(p => { p.target = 61; p.rem = 61; p.left = 6; p.score = 0; p.ok = 0; p.done = false; p.last = null; }); },
  active: p => !p.done,
  startTurn(g) { const p = g.players[g.cur]; p.turnStart = p.rem; p.last = null; },
  next(g, p, ok) {
    const used = 6 - p.left;
    if (ok) { const pts = used <= 2 ? 3 : used === 3 ? 2 : 1; p.score += pts; p.ok++; p.last = `${p.target} zavřeno, ${pts} ${pts === 1 ? 'bod' : 'body'}`; }
    else p.last = `${p.target} nezavřeno`;
    p.target++; p.rem = p.target; p.left = 6;
    if (p.target > 60 + g.opts.n) p.done = true;
  },
  dart(g, d, e) {
    const p = g.players[g.cur], dbl = g.opts.outMode === 'double';
    if (p.done) return { endTurn: true };
    e.tgt = 'C' + p.target; e.rem = p.rem;
    const nr = p.rem - dartValue(d);
    p.left--;
    if (nr < 0 || (dbl && nr === 1) || (nr === 0 && dbl && d.mult !== 2)) {
      e.bust = true; e.hit = false; p.rem = p.turnStart;
      p.left = Math.max(0, p.left - (2 - e.di));
      if (p.left <= 0) this.next(g, p, false);
      return { bust: true };
    }
    p.rem = nr;
    if (nr === 0) { e.hit = true; this.next(g, p, true); return { endTurn: true }; }
    if (p.left <= 0) { e.hit = false; this.next(g, p, false); return { endTurn: true }; }
    return {};
  },
  turnEnd(g) { g.turns.push({ p: g.cur, darts: g.turn.length || 3 }); },
  roundEnd(g) {
    if (!g.players.every(p => p.done)) return;
    g.over = true; let w = 0; g.players.forEach((p, i) => { if (p.score > g.players[w].score) w = i; }); g.winner = w;
  },
  announce(g, r) { const p = g.players[g.cur]; return p.last ? p.last : r.bust ? 'Přes' : `Zbývá ${p.rem}`; },
  hint(g) {
    const p = g.players[g.cur];
    if (p.done) return 'Hotovo';
    const c = checkout(p.rem, Math.min(g.turnDone ? 3 : 3 - g.turn.length, p.left), g.opts.outMode);
    return `Cíl ${p.target}: ${c || 'zbývá ' + p.rem} · šipek ${p.left}`;
  },
  render(g) {
    let h = '<table class="sc"><thead><tr><th>Hráč</th><th>Cíl</th><th>Zbývá</th><th>Šipek</th><th>Zavřeno</th><th>Body</th></tr></thead><tbody>';
    g.players.forEach((p, i) => {
      h += `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm">${esc(p.name)}</td><td class="big">${p.done ? '✓' : p.target}</td><td>${p.done ? '–' : p.rem}</td><td>${p.done ? '–' : p.left}</td><td>${p.ok}</td><td class="big">${p.score}</td></tr>`;
    });
    return h + `</tbody></table><div class="round">Za 2 šipky 3 body · za 3 šipky 2 body · za 4–6 šipek 1 bod</div>`;
  },
};

// ---------------- Piškvorky ----------------
// Mřížka 3×3 čísel (uprostřed bull). Zásahem obsadíš pole (jedno za kolo), vyhrává tři v řadě; plná mřížka bez řady = remíza.
const TTT_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const TTT_SYM = ['X', 'O', '△', '□', '◇', '☆', '+', '▽'];
const tttLab = n => n === 25 ? 'Bull' : String(n);
const ttt = {
  name: g => `Piškvorky${g.opts.need > 1 ? ' (3 zásahy)' : ''}`,
  title: 'Piškvorky na terči',
  defaults: { need: 1 },
  options: [{ key: 'need', label: 'Obsazení', values: [[1, 'Jeden zásah'], [3, 'Tři zásahy (double 2, triple 3)']] }],
  init(g) {
    const nums = shuffle([...Array(20)].map((_, i) => i + 1)).slice(0, 8);
    g.grid = [...nums.slice(0, 4), 25, ...nums.slice(4)];
    g.own = Array(9).fill(null);
    g.cm = g.grid.map(() => g.players.map(() => 0)); // zásahy na pole po hráčích
    g.players.forEach(p => { p.score = 0; });
  },
  line(g, who) { return TTT_LINES.find(l => l.every(c => g.own[c] === who)); },
  dart(g, d, e) {
    const c = g.grid.indexOf(d.seg);
    if (c < 0 || g.own[c] != null || !d.mult) return {};
    e.tgt = tttLab(d.seg); e.hit = true;
    g.cm[c][g.cur] += g.opts.need > 1 ? d.mult : 1;
    if (g.cm[c][g.cur] < g.opts.need) return {};
    g.own[c] = g.cur; g.players[g.cur].score++;
    if (this.line(g, g.cur)) { g.over = true; g.winner = g.cur; g.msg = 'Tři v řadě!'; return { gameWon: true }; }
    if (g.own.every(o => o != null)) {
      g.over = true; g.winner = null; g.msg = 'Remíza'; return { gameWon: true };
    }
    return { claimed: c, endTurn: true }; // za kolo jde obsadit jen jedno pole
  },
  turnEnd(g) { g.turns.push({ p: g.cur, darts: g.turn.length || 3 }); },
  announce(g, r) { if (r.gameWon) return g.winner != null ? `Vítěz ${g.players[g.winner].name}` : 'Remíza'; return r.claimed != null ? `Obsazeno ${tttLab(g.grid[r.claimed])}` : ''; },
  free(g) { return g.grid.filter((n, i) => g.own[i] == null); },
  hint(g) { return `Obsaď jedno pole: ${this.free(g).map(tttLab).join(', ')}`; },
  // nejlepší pole pro hráče: výhra, blok, střed, roh, cokoli
  best(g, me) {
    const free = i => g.own[i] == null;
    const need = who => { for (const l of TTT_LINES) { const mine = l.filter(c => g.own[c] === who).length, fr = l.filter(free); if (mine === 2 && fr.length === 1) return fr[0]; } return -1; };
    let c = need(me); if (c >= 0) return c;
    for (let o = 0; o < g.players.length; o++) if (o !== me) { c = need(o); if (c >= 0) return c; }
    if (free(4)) return 4;
    c = [0, 2, 6, 8].find(free); if (c != null) return c;
    return g.own.findIndex(o => o == null);
  },
  render(g) {
    const cell = i => {
      const o = g.own[i], m = g.cm[i];
      const prog = g.opts.need > 1 && o == null ? `<small>${g.players.map((p, k) => m[k] ? `${TTT_SYM[k]}${m[k]}` : '').filter(Boolean).join(' ')}</small>` : '';
      return `<td class="${o != null ? 'own o' + o : ''}"><b>${tttLab(g.grid[i])}</b>${o != null ? `<i>${TTT_SYM[o]}</i>` : prog}</td>`;
    };
    let h = `<table class="ttt">${[0, 1, 2].map(r => `<tr>${[0, 1, 2].map(k => cell(r * 3 + k)).join('')}</tr>`).join('')}</table>`;
    h += '<table class="sc"><tbody>' + g.players.map((p, i) => `<tr class="${i === g.cur ? 'cur' : ''}"><td class="nm"><span class="tsym o${i}">${TTT_SYM[i]}</span> ${esc(p.name)}</td><td class="big">${p.score}</td></tr>`).join('') + '</tbody></table>';
    return h;
  },
};

export const GAMES = { x01, cricket, atc, doubles, parchis, killer, c121, checkouts, bobs27, shanghai, halveit, scoring, golf, baseball, mickey, catch40, ttt, warmup };

// ---------------- společná logika tahů ----------------
const isActive = (g, p) => { const E = GAMES[g.type]; return E.active ? E.active(p) : true; };

export function newGame(type, names, opts = {}) {
  const E = GAMES[type];
  const g = {
    type, opts: { ...E.defaults, ...opts }, players: names.map(n => ({ name: n })),
    cur: 0, turn: [], turnDone: false, round: 1, turnNo: 0, leg: 1, legStarter: 0,
    over: false, winner: null, legOver: false, msg: null, log: [], turns: [], started: Date.now(),
  };
  g.players.forEach(p => { p.opened = g.opts.inMode !== 'double'; });
  E.init(g);
  E.startTurn && E.startTurn(g);
  return g;
}

export function gameName(g) { return GAMES[g.type].name(g); }

export function addDart(g, d) {
  if (g.over) return { ignored: true };
  if (g.turnDone || g.legOver) nextTurn(g);
  if (g.over) return { ignored: true };
  const E = GAMES[g.type];
  const e = { p: g.cur, seg: d.seg, mult: d.mult, x: d.x ?? null, y: d.y ?? null, turn: g.turnNo, leg: g.leg, di: g.turn.length, src: d.src || 'manual' };
  let dd = d;
  if (E.din && g.opts.inMode === 'double') {
    const p = g.players[g.cur];
    if (!p.opened) { if (d.mult === 2) p.opened = true; else { dd = { ...d, seg: 0, mult: 0 }; e.din = true; } }
  }
  const r = E.dart(g, dd, e) || {};
  g.log.push(e);
  g.turn.push({ seg: d.seg, mult: d.mult, x: d.x ?? null, y: d.y ?? null, src: d.src, bust: !!r.bust });
  if (r.bust || r.legWon || r.gameWon || r.endTurn || g.turn.length >= 3) finishTurn(g, r);
  return r;
}

function finishTurn(g, r) {
  g.turnDone = true;
  g.lastResult = r;
  GAMES[g.type].turnEnd(g, r);
}

export function nextTurn(g) {
  if (g.over) return;
  const E = GAMES[g.type];
  if (!g.turnDone) finishTurn(g, {});
  if (g.over) return;
  g.turn = []; g.turnDone = false; g.turnNo++; g.msg = null;
  if (g.legOver) {
    g.legOver = false; g.leg++;
    g.legStarter = (g.legStarter + 1) % g.players.length;
    g.cur = g.legStarter; g.round = 1;
    E.newLeg && E.newLeg(g);
  } else {
    const n = g.players.length;
    let next = g.cur, guard = 0;
    do {
      next = (next + 1) % n;
      if (next === g.legStarter) {
        E.roundEnd && E.roundEnd(g, g.round);
        if (g.over) return;
        g.round++;
      }
      guard++;
    } while (!isActive(g, g.players[next]) && guard < n * 2);
    g.cur = next;
  }
  E.startTurn && E.startTurn(g);
}

export function turnTotal(g) { return g.turn.reduce((s, d) => s + (d.bust ? 0 : dartValue(d)), 0); }
export function hint(g) {
  const E = GAMES[g.type];
  if (E.din && g.opts.inMode === 'double' && !g.players[g.cur].opened) return 'Začni doublem (double in)';
  return E.hint(g);
}
export function renderScore(g) { return GAMES[g.type].render(g); }
export function announce(g, r) { const E = GAMES[g.type]; return E.announce ? E.announce(g, r || {}) : ''; }
export { dartLabel };
