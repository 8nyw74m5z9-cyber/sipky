// Vlajky hráčů (jako v TV grafice PDC). Výchozí je česká.
const S = (body) => `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">${body}<rect width="30" height="20" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1"/></svg>`;
const h3 = (a, b, c) => `<rect width="30" height="7" fill="${a}"/><rect y="6.67" width="30" height="6.67" fill="${b}"/><rect y="13.33" width="30" height="6.67" fill="${c}"/>`;
const v3 = (a, b, c) => `<rect width="10" height="20" fill="${a}"/><rect x="10" width="10" height="20" fill="${b}"/><rect x="20" width="10" height="20" fill="${c}"/>`;

export const FLAGS = {
  cz: { n: 'Česko', s: S('<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#d7141a"/><path d="M0 0L15 10 0 20z" fill="#11457e"/>') },
  sk: { n: 'Slovensko', s: S(h3('#fff', '#0b4ea2', '#ee1c25') + '<path d="M6 4.5h7v6.5c0 3-3.5 4.6-3.5 4.6S6 14 6 11z" fill="#ee1c25" stroke="#fff" stroke-width=".8"/><path d="M9.5 6.2v7.4M7.8 8.2h3.4M7.3 10.2h4.4" stroke="#fff" stroke-width=".9"/>') },
  eng: { n: 'Anglie', s: S('<rect width="30" height="20" fill="#fff"/><rect x="12.5" width="5" height="20" fill="#ce1124"/><rect y="7.5" width="30" height="5" fill="#ce1124"/>') },
  sco: { n: 'Skotsko', s: S('<rect width="30" height="20" fill="#0065bd"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="3.4"/>') },
  nl: { n: 'Nizozemsko', s: S(h3('#ae1c28', '#fff', '#21468b')) },
  de: { n: 'Německo', s: S(h3('#000', '#dd0000', '#ffce00')) },
  at: { n: 'Rakousko', s: S(h3('#c8102e', '#fff', '#c8102e')) },
  pl: { n: 'Polsko', s: S('<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#dc143c"/>') },
  be: { n: 'Belgie', s: S(v3('#000', '#fdda24', '#ef3340')) },
  ie: { n: 'Irsko', s: S(v3('#169b62', '#fff', '#ff883e')) },
  hu: { n: 'Maďarsko', s: S(h3('#ce2939', '#fff', '#477050')) },
};
export const FLAG_ORDER = Object.keys(FLAGS);
export const flagSVG = code => (FLAGS[code] || FLAGS.cz).s;
