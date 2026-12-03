// Volač a komentátor pro X01: co se řekne po náhozu. Česky, nebo anglicky jako v televizi.
// Vrací { text, event, tail }: event = co se stalo (pro vlastní zvuk), tail = zbytek řeči, když událost přehraje zvuk.
import { checkout } from './checkout.js';

const pick = (a, r) => a[Math.floor(r() * a.length)];
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];

// reqEn = „you require …“ anglicky i v češtině (vrací se zvlášť v req, řekne ho anglický hlas)
export function x01Call(g, r, { lang = 'cs', comments = true, rnd = Math.random, reqEn = false, noReq = false } = {}) {
  const p = g.players[g.cur], en = lang === 'en';
  const t = g.turns[g.turns.length - 1];
  const legDarts = () => g.log.filter(e => e.p === g.cur && e.leg === g.leg).length;
  // kdo vyhrál předchozí legy (pro sérii)
  const legWinners = g.turns.filter(x => x.co > 0).map(x => x.p);
  const tail = [];
  let head = '', event = '';

  if (r.legWon) {
    const co = t ? t.co : 0, n = legDarts();
    event = g.over ? 'match' : 'leg';
    if (en) head = g.over ? `Game shot, and the match! ${p.name}!` : `Game shot, and the ${ORD[g.leg - 1] || 'next'} leg! ${p.name}!`;
    else head = g.over ? `Hra a zápas! ${p.name}!` : `Leg pro ${p.name}!`;
    if (comments) {
      if (co === 170) tail.push(en ? 'The big fish!' : 'Velká ryba, sto sedmdesát!');
      else if (co >= 100) tail.push(en ? `${co} checkout!` : `Vysoké zavření, ${co}!`);
      if (n <= 9) tail.push(en ? 'A nine dart finish!' : 'Devítišipkový leg! Neuvěřitelné!');
      else if (n <= 15) tail.push(en ? `${n} dart leg!` : `Leg za ${n} šipek!`);
      let k = 0; for (let i = legWinners.length - 1; i >= 0 && legWinners[i] === g.cur; i--) k++;
      if (!g.over && k >= 2) tail.push(en ? `That's ${k} legs in a row.` : `Už ${k} legy v řadě!`);
      if (g.over) {
        const my = g.turns.filter(x => x.p === g.cur), pts = my.reduce((s, x) => s + x.total, 0), d = my.reduce((s, x) => s + x.darts, 0);
        if (d >= 9) tail.push(en ? `Average ${Math.round(pts / d * 3)}.` : `Průměr ${Math.round(pts / d * 3)}.`);
      }
    }
    if (co >= 100 && event === 'leg') event = 'highco';
    return { text: [head, ...tail].join(' '), event, tail: tail.join(' ') };
  }
  if (r.bust) {
    event = 'bust';
    head = en ? 'No score.' : comments ? pick(['Přes!', 'Přes. Škoda.', 'Přes, tentokrát nic.'], rnd) : 'Přes';
  } else {
    const total = t ? t.total : 0;
    if (total === 180) {
      event = '180';
      head = en ? 'One hundred... and eighty!' : 'Sto osmdesááát!';
      if (comments) tail.push(en ? '' : pick(['Maximum!', 'To je ono!', 'Paráda!'], rnd));
    } else {
      head = `${total}${en ? '!' : '.'}`;
      if (total >= 140) event = '140'; else if (total >= 100) event = '100';
      if (comments && !en) {
        if (total >= 140 && rnd() < 0.5) tail.push(pick(['Výborně.', 'Silný nához.', 'Tohle soupeře zabolí.'], rnd));
        else if (total >= 100 && rnd() < 0.3) tail.push(pick(['Pěkná stovka.', 'Dobrá práce.'], rnd));
        else if (total === 26 && rnd() < 0.6) tail.push('Klasická šestadvacítka.');
        else if (total < 20 && t && t.darts === 3 && rnd() < 0.3) tail.push(pick(['To nevyšlo.', 'Nevadí, další kolo.'], rnd));
      }
    }
  }
  // zbývá – volač oznámí, když jde zavřít
  let req = '';
  if (noReq) { const tl0 = tail.filter(Boolean); return { text: [head, ...tl0].join(' '), event, tail: tl0.join(' '), req: '' }; }
  if (p.score <= 170 && checkout(p.score, 3, g.opts.outMode) && reqEn && !en) req = `${p.name}, you require ${p.score}`;
  else if (p.score <= 170 && checkout(p.score, 3, g.opts.outMode)) {
    if (en) tail.push(`${p.name}, you require ${p.score}.`);
    else tail.push(p.score === 170 && comments ? `${p.name}, zbývá sto sedmdesát. Velká ryba na stole!` : `${p.name}, zbývá ${p.score}.`);
  }
  const tl = tail.filter(Boolean);
  return { text: [head, ...tl].join(' '), event, tail: tl.join(' '), req };
}
