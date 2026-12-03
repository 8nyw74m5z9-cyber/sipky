// Čísla anglicky po britsku („one hundred and eighty“) a rozdělení řeči na české a anglické kousky.
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function under100(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''); }
function under1000(n) {
  const h = Math.floor(n / 100), r = n % 100;
  if (!h) return under100(r);
  return ONES[h] + ' hundred' + (r ? ' and ' + under100(r) : '');
}
export function numEn(n) {
  n = Math.round(Math.abs(n));
  if (n < 1000) return under1000(n);
  const th = Math.floor(n / 1000), r = n % 1000;
  return under1000(th) + ' thousand' + (r ? (r < 100 ? ' and ' : ' ') + under1000(r) : '');
}
// text -> [{ t, lang }]; numEn = čísla anglicky, zbytek česky. Tečka za číslem se zahodí (česky by zněla jako „dvacátý“).
export function segments(text, numbersEn) {
  const clean = String(text).replace(/(\d)\.(?=\s|$)/g, '$1,');
  if (!numbersEn) return [{ t: clean, lang: 'cs' }];
  const out = [];
  for (const part of clean.split(/(\d+)/)) {
    if (!part) continue;
    if (/^\d+$/.test(part)) out.push({ t: numEn(+part), lang: 'en' });
    else if (/[\p{L}]/u.test(part)) out.push({ t: part.replace(/^[\s,.:;!?-]+/, '').trim(), lang: 'cs' });
  }
  return out.filter(s => s.t);
}
