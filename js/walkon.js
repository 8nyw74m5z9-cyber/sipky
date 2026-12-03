// Vyvolávač nástupu: z historie a profilu vybere, co je na hráči zajímavé, a připraví řeč.
// Formulace jsou bez rodu (hraje i ségra), čísla zaokrouhlená, ať je hlas přečte dobře.
import { goalText } from './profiles.js';

const pick = (a, r) => a[Math.floor(r() * a.length)];
const zapasu = n => n === 1 ? 'zápase' : 'zápasech';
const vyher = n => n >= 2 && n <= 4 ? 'výhry' : 'výher';

// hist = celá historie, others = jména soupeřů v této hře, r = náhoda (kvůli testům)
export function introFor(name, prof, hist, others = [], r = Math.random) {
  const nick = prof && prof.nick ? prof.nick.trim() : '';
  const recs = hist.filter(x => x.sum && x.sum[name]);
  const facts = []; // { pri, say, label, value }
  const add = (pri, say, label, value) => facts.push({ pri, say, label, value });

  if (!recs.length) add(10, 'Dnes poprvé u terče. Velký debut!', 'Debut', 'první zápas');
  else {
    // forma: průměr X01 v posledních 5 zápasech
    const x = recs.filter(q => q.type === 'x01' && q.sum[name].tDarts >= 9).slice(-5);
    if (x.length >= 3) {
      const a = x.reduce((s, q) => s + q.sum[name].points, 0) / x.reduce((s, q) => s + q.sum[name].tDarts, 0) * 3;
      add(7, `V posledních ${x.length} ${zapasu(x.length)} průměr ${Math.round(a)} bodů na tři šipky.`, `Průměr posl. ${x.length}`, a.toFixed(1));
    }
    // série výher / proher v zápasech s někým
    const mp = recs.filter(q => q.players.length > 1);
    let w = 0, l = 0;
    for (let i = mp.length - 1; i >= 0; i--) { const won = mp[i].winner === name; if (won && !l) w++; else if (!won && !w) l++; else break; }
    if (w >= 3) add(10, pick([`Bez porážky v posledních ${w} zápasech!`, `${w} ${vyher(w)} v řadě! Kdo to zastaví?`], r), 'Série', `${w} ${vyher(w)} v řadě`);
    else if (l >= 3) add(6, `${l <= 4 ? `Poslední ${l} zápasy skončily` : `Posledních ${l} zápasů skončilo`} porážkou. Dnes se to má zlomit!`, 'Série', `${l} ${l <= 4 ? 'prohry' : 'proher'} v řadě`);
    // vzájemná bilance se soupeři v této hře
    for (const o of others) {
      const g = mp.filter(q => q.players.includes(o));
      if (g.length < 2) continue;
      const ww = g.filter(q => q.winner === name).length, ll = g.filter(q => q.winner === o).length;
      add(ww === ll ? 8 : 9, `Vzájemné zápasy proti ${o}: ${ww} ku ${ll}. ${ww > ll ? 'Jasný favorit!' : ww < ll ? 'Čas na odvetu!' : 'Úplně vyrovnané!'}`, `Proti ${o}`, `${ww} : ${ll}`);
    }
    const n180 = recs.reduce((s, q) => s + (q.sum[name].t180 || 0), 0);
    if (n180) add(n180 >= 5 ? 8 : 6, n180 === 1 ? 'Na kontě jedno maximum sto osmdesát.' : `Maximum sto osmdesát už padlo ${n180}krát.`, '180', `${n180}×`);
    const hiCo = Math.max(0, ...recs.map(q => q.sum[name].hiCo || 0));
    if (hiCo >= 80) add(hiCo >= 100 ? 7 : 5, `Nejvyšší zavření ${hiCo}.`, 'Nejvyšší zavření', hiCo);
    const now = new Date(), month = recs.filter(q => { const d = new Date(q.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length;
    if (month >= 5) add(4, `Tento měsíc už ${month} zápasů. Pořádná dřina!`, 'Tento měsíc', `${month} her`);
    const wins = mp.filter(q => q.winner === name).length;
    if (mp.length >= 5) add(3, `Celkem ${mp.length} zápasů a ${wins} ${vyher(wins)}.`, 'Bilance', `${wins} z ${mp.length}`);
  }
  const goal = prof && (prof.goals || []).find(g => !g.doneAt);
  if (goal) add(5, `Jde si pro cíl: ${goalText(goal).replace('≥', 'aspoň').replace('≤', 'nejvýš')}.`, 'Cíl', goalText(goal));

  // seřadit podle zajímavosti, při shodě náhodně
  facts.sort((a, b) => b.pri - a.pri || r() - 0.5);
  const top = facts.slice(0, 3);
  const open = nick
    ? pick([`Na terč nastupuje ${nick}! ${name}!`, `Dámy a pánové, přivítejte… ${nick}! ${name}!`, `A teď přichází ${nick}! ${name}!`], r)
    : pick([`Na terč nastupuje ${name}!`, `Dámy a pánové, přivítejte… ${name}!`, `A teď přichází ${name}!`], r);
  return { nick, text: [open, ...top.map(f => f.say)].join(' '), lines: facts.slice(0, 4).map(f => [f.label, String(f.value)]) };
}
