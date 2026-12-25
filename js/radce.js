// Rádce: jak úchop, násadka a letka ovlivní, jak šipka sedí v terči. Úhly jsou orientační (obrázek), ne měření.
export const GEAR = {
  grip: ['Kde šipku držíš', [['front', 'Vpředu'], ['mid', 'Uprostřed'], ['rear', 'Vzadu']]],
  stem: ['Násadka', [['short', 'Krátká'], ['mid', 'Střední'], ['long', 'Dlouhá']]],
  flight: ['Letka', [['small', 'Malá'], ['big', 'Velká']]],
};
export const SITS = [['up', 'Letky vysoko nahoru'], ['ok', 'Letky mírně nahoru'], ['flat', 'Skoro vodorovně'], ['down', 'Letky visí dolů'], ['side', 'Letky do strany'], ['wob', 'Šipka se v letu třepe'], ['out', 'Vypadává']];
export const DEF = { grip: 'mid', stem: 'mid', flight: 'big', sit: 'ok' };
// orientační sklon: + = letky nad hrotem
export const tilt = s => 7 + ({ front: -6, mid: 0, rear: 7 })[s.grip] + ({ short: 5, mid: 0, long: -5 })[s.stem] + (s.flight === 'small' ? -2 : 0);
const NAME = { front: 'vpředu', mid: 'uprostřed', rear: 'vzadu', short: 'krátká', long: 'dlouhá' };
export const FACTS = [
  ['Úchop vpředu (u hrotu)', 'Šipka sedí v terči rovněji. Ruka ji snáz vede, ale letí méně sama.'],
  ['Úchop uprostřed (u těžiště)', 'Nejjistější začátek. Polož šipku na prst, kde zůstane v rovnováze, a drž ji kousek za tím místem.'],
  ['Úchop vzadu (u násadky)', 'Letky míří v terči víc nahoru a chyba prstů je víc znát.'],
  ['Krátká násadka', 'Těžiště je víc vpředu: letky výš, let svižnější, ale šipka si méně sama rovná chyby. Hodí se k úchopu vpředu.'],
  ['Dlouhá násadka', 'Těžiště je víc vzadu: šipka sedí rovněji až letkami dolů, let je klidnější. Hodí se k úchopu vzadu. Víc místa ale zabírá v terči.'],
  ['Větší letka', 'Víc brzdí a rovná šipku. Pomáhá při pomalejším hodu a když se šipka třepe.'],
];
export const SRC = [['Dead Eye Darts', 'https://www.deadeyedarts.com/blogs/news/how-flight-size-shaft-length-affect-dart-aerodynamics'], ['Game and Entertain', 'https://gameandentertain.com/long-vs-short-dart-shafts-does-stem-length-matter/'], ['Bolo: How Darts Fly', 'https://pages.cs.wisc.edu/~bolo/darts/darts_aero.html'], ['studie Springer 2018', 'https://link.springer.com/article/10.1007/s12283-018-0279-9']];
// rada: vždy jen jedna změna výbavy naráz; vrací { t: co to znamená, steps: [..] }
export function advice(s) {
  const st = [], g = s.grip, n = s.stem;
  if (s.sit === 'ok') return { t: 'Takhle to má být. Hrot drží a vedle se vejde další šipka.', steps: ['Na výbavě nic neměň, hlídej jen stejný úchop.'] };
  if (s.sit === 'up') {
    if (g === 'rear') st.push('Posuň prsty o pár milimetrů dopředu, k těžišti.');
    if (n !== 'long') st.push(`Zkus ${n === 'short' ? 'střední' : 'delší'} násadku, šipka si sedne rovněji.`);
    st.push('Zkontroluj zápěstí: když ho v puštění ohneš moc dolů, hrot se sklopí.');
    return { t: 'Šipka přilétá hodně hrotem dolů. Drží dobře, ale letky zakrývají treblu nad ní.', steps: st };
  }
  if (s.sit === 'flat') return { t: 'Ještě v pořádku, jen je hrot citlivější na vypadnutí.', steps: [g === 'front' ? 'Posuň úchop o pár milimetrů dozadu.' : n === 'long' ? 'Zkus střední násadku.' : n === 'mid' ? 'Zkus o kousek kratší násadku.' : 'Hoď o něco svižněji a ruku dotáhni.'] };
  if (s.sit === 'down') {
    st.push('Nejdřív hod: dotáhni ruku k terči a nepouštěj šipku moc brzy.');
    if (n !== 'short') st.push(`Zkus ${n === 'long' ? 'střední' : 'kratší'} násadku.`);
    if (s.flight === 'small') st.push('Vyměň malou letku za větší.');
    if (g === 'front') st.push('Posuň úchop blíž k těžišti.');
    return { t: 'Šipka se nestihla srovnat a letí hrotem nahoru. Hrot pak hůř drží a odráží se od drátků.', steps: st };
  }
  if (s.sit === 'side') return { t: 'Tohle bývá prsty nebo postojem, ne výbavou.', steps: ['Pusť všechny prsty naráz, ukazovák po šipce nesmí sklouznout do strany.', 'Loket drž pod rukou a předloktí svisle, ne vytočené ven.', 'Stůj tak, aby oko, šipka a cíl byly v jedné přímce.'] };
  if (s.sit === 'wob') {
    if (g !== 'mid') st.push('Drž šipku blíž k těžišti.');
    if (s.flight === 'small') st.push('Dej větší letku.');
    if (n === 'short') st.push('Zkus střední násadku.');
    st.push('Netiskni šipku a pusť ji všemi prsty naráz.', 'Zkontroluj, jestli nejsou letky natržené a násadka křivá nebo povolená.');
    return { t: 'Šipku něco při puštění vychýlí a letka ji po cestě rovná.', steps: st };
  }
  st.push('Naostři hroty: mají být drsné a mírně špičaté, ne jako jehla ani kulaté.');
  if (n === 'long') st.push('Zkus kratší násadku, ať šipka nesedí letkami dolů.');
  st.push('Hoď o něco svižněji a ruku dotáhni.', 'Pootoč terč. Vyházené trebly nedrží, u sisalu to pomáhá.');
  return { t: 'Hrot se nezapíchne dost hluboko nebo narazí na drátek.', steps: st };
}
// boční pohled: terč vpravo, šipka zapíchnutá pod úhlem a (stupně, + = letky nahoru)
export function dartSVG(s) {
  const act = { up: 24, ok: 9, flat: 1, down: -13 }[s.sit], a = tilt(s);
  const st = { short: 26, mid: 38, long: 52 }[s.stem], f = s.flight === 'small' ? 9 : 15, b0 = 26, b1 = 84, e = b1 + st;
  const grip = { front: 34, mid: 54, rear: 76 }[s.grip];
  const dart = (ang, op) => `<g transform="translate(292 78) rotate(${ang.toFixed(1)})" opacity="${op}"><path d="M10 0H-${b0}" stroke="#d5dade" stroke-width="2.4"/>
    <rect x="${-b1}" y="-5" width="${b1 - b0}" height="10" rx="4" fill="#9aa1a6"/><path d="${Array.from({ length: 9 }, (_, i) => `M${-b0 - 8 - i * 5.2} -5v10`).join('')}" stroke="#4c5256" stroke-width="1.6"/>
    <rect x="${-e}" y="-2.6" width="${st}" height="5.2" rx="2" fill="#7a35c4"/><path d="M${-e + 8} 0l-14 ${-f}h-24l-5 6v${2 * f - 12}l5 6h24z" fill="#3aa32a" stroke="#e9f5e6" stroke-width="1"/></g>`;
  return `<svg viewBox="104 4 232 148" class="rdart" role="img" aria-label="Sklon šipky v terči"><rect x="292" y="6" width="34" height="144" rx="4" fill="#cdb78c"/><rect x="292" y="68" width="34" height="20" fill="#c52a22"/><path d="M292 68h34M292 88h34" stroke="#eee" stroke-width="1.6"/>
    <path d="M60 78H288" stroke="#fff" stroke-opacity=".25" stroke-dasharray="4 5"/>${dart(a, 1)}
    <g transform="translate(292 78) rotate(${a.toFixed(1)})"><path d="M${-grip} -11v-13m0 13l-4 -6m4 6l4 -6" stroke="#ffd25e" stroke-width="2.4" fill="none" stroke-linecap="round"/></g></svg>`;
}
