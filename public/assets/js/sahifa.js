/* Ichki sahifalar uchun umumiy skript: mavzu, qidiruv, footerdagi popukli mato va har bir sahifaning bezagi.
   Ma’lumot yuklash va vositalarning o‘z ishi oldingidek alohida fayllarda (about-db.js, now-db.js, words.js va h.k.). */
(() => {
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = (v = '') => String(v).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ext = 'target="_blank" rel="noopener noreferrer"';
const body = document.body, sahifa = c => body.classList.contains(c);
const kuzat = (el, fn) => { if (!el) return; fn(); new MutationObserver(fn).observe(el, { childList: true, characterData: true, subtree: true }); };

/* ═════════ Mavzu ═════════ */
const root = document.documentElement, sysDark = matchMedia('(prefers-color-scheme: dark)');
const tunmi = () => (root.dataset.theme || (sysDark.matches ? 'dark' : 'light')) === 'dark';
function setTheme(t) {                         // 'light' | 'dark' | null (tizim bo‘yicha)
  if (t) root.dataset.theme = t; else delete root.dataset.theme;
  try { t ? localStorage.setItem('theme', t) : localStorage.removeItem('theme'); } catch {}
  syncMeta();
}
function syncMeta() {
  const t = root.dataset.theme;
  $$('meta[name=theme-color]').forEach((m, i) => m.content = (t ? t === 'dark' : i === 1) ? '#13153b' : '#f6f7fc');
}
syncMeta();
$('#themeBtn').addEventListener('click', () => setTheme(tunmi() ? 'light' : 'dark'));

/* ═════════ Naqshlar: bosh sahifadagi koshin va mato bilan bir xil chizmalar ═════════ */
const Q = { qora: '#14121b', sut: '#f5f2ea', sariq: '#f3bd62', kok: '#1f74e0', osmon: '#8cc0f7', yashil: '#0c6a2c', barg: '#1c9a48' };
function qoraKoshin(px) {
  const c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d', { willReadFrequently: true });
  const d = (p, fill, line, w) => { p = new Path2D(p); if (fill) { g.fillStyle = Q[fill]; g.fill(p); } if (line) { g.strokeStyle = Q[line]; g.lineWidth = w; g.stroke(p); } };
  const at = (x, y, fn, deg = 0, sx = 1, sy = sx) => { g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180); g.scale(sx, sy); fn(); g.restore(); };
  const spin = (n, fn, a0 = 0) => { for (let i = 0; i < n; i++) at(0, 0, fn, a0 + i * 360 / n); };
  const juft = fn => { fn(); at(0, 0, fn, 0, -1, 1); };
  const dona = (r, x = 0, y = 0) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

  // barg qismlari: uchi yuqoriga, koordinata boshi turunj markazida
  const hoshiya = () => d('M0 -148C-3 -137 -12 -128 -19 -118C-28 -106 -29 -92 -23 -80C-18 -71 -8 -67 -4 -58L4 -58C8 -67 18 -71 23 -80C29 -92 28 -106 19 -118C12 -128 3 -137 0 -148Z', 'sariq');
  const ichi = () => d('M0 -138C-3 -127 -11 -120 -16 -112C-22.5 -102 -22.5 -92 -17.5 -83C-13 -76 -5 -73 0 -68C5 -73 13 -76 17.5 -83C22.5 -92 22.5 -102 16 -112C11 -120 3 -127 0 -138Z', 'yashil');
  const uchi = () => { juft(() => { d('M0 -141C4 -138 9 -138 11.5 -141', null, 'sariq', 3.4); d(dona(4.6, 8.6, -145.5), 'sariq'); d(dona(1.3, 8.6, -146), 'qora'); }); d('M0 -169C-6.5 -159 -7.5 -152 -3 -143L3 -143C7.5 -152 6.5 -159 0 -169Z', 'sariq'); };
  const gulcha = () => { d('M0 -16L3.6 -9.6L9.4 -12.4L8 -5.4L13 -2.4L7.6 2.6C8 9 3.4 11.4 0 14C-3.4 11.4 -8 9 -7.6 2.6L-13 -2.4L-8 -5.4L-9.4 -12.4L-3.6 -9.6Z', 'sut'); d('M0 -7C-3.6 0 -3.4 3.4 0 5.6C3.4 3.4 3.6 0 0 -7Z', 'qora'); };
  const yaproq = () => juft(() => d('M15.5 -158C25 -151 28 -141 25.4 -133C29.4 -132 32 -128.6 32 -123.4C26 -129.6 19 -128 13.6 -125.4C18.6 -134 19.6 -147 15.5 -158Z', 'kok', 'osmon', .9));
  const markaz = () => { spin(8, () => d(dona(9.6, 0, -21.5), 'sut')); d(dona(23), 'sut'); spin(4, () => d(dona(4.4, 0, -5.4), 'qora')); };

  const turunj = () => {
    spin(12, yaproq); spin(12, () => d('M-9.6 -75L0 -52L9.6 -75', null, 'kok', 4.6), 15);
    spin(12, hoshiya); spin(12, () => d('M0 -140C-9.5 -129 -10.5 -118 -6 -104L6 -104C10.5 -118 9.5 -129 0 -140Z', 'sariq'), 15);
    spin(12, () => d('M0 -128C-3.6 -121 -3.4 -117 0 -112C3.4 -117 3.6 -121 0 -128Z', 'qora'), 15);
    spin(12, ichi); spin(12, uchi); spin(12, () => at(0, -99, gulcha));
    spin(12, () => d('M0 -40C-6.5 -45 -9.6 -51 -7 -57C-5 -61 -2.6 -61 0 -67C2.6 -61 5 -61 7 -57C9.6 -51 6.5 -45 0 -40Z', 'sariq'));
    markaz();
  };
  const kichik = () => {                                       // sakkiz bargli
    const qis = fn => at(0, -17, fn, 0, .8, .5);
    spin(8, () => at(0, -4, yaproq, 0, .72, .62), 22.5); spin(8, () => qis(hoshiya), 22.5); spin(8, () => qis(ichi), 22.5);
    spin(8, () => at(0, 0, () => at(0, 42, uchi, 0, 1, 1), 0, .82), 22.5); spin(8, () => d('M0 -78C-7 -71 -7 -64 -4 -55L4 -55C7 -64 7 -71 0 -78Z', 'sariq'));
    spin(8, () => at(0, -66, gulcha, 0, .8), 22.5); spin(8, () => d('M0 -25C-5 -29 -6 -34 -4 -40L4 -40C6 -34 5 -29 0 -25Z', 'sariq'), 22.5);
    at(0, 0, markaz, 0, .62);
  };
  const uchbarg = () => { d('M0 -43C-3.6 -39.6 -5 -37 -4.6 -34.6C-9.6 -36 -11.6 -31.6 -9.6 -26C-6 -26.4 -3 -25.4 0 -23C3 -25.4 6 -26.4 9.6 -26C11.6 -31.6 9.6 -36 4.6 -34.6C5 -37 3.6 -39.6 0 -43Z', 'sariq'); d(dona(2.5, 0, -30.4), 'qora'); };
  const besh = () => {                                         // beshburchak ichidagi gul
    spin(5, () => d(dona(11.4, 0, -17.5), 'kok'), 36); spin(5, () => d('M-13 -25C-8 -23 -4 -24 0 -27C4 -24 8 -23 13 -25C10 -18 5 -14 0 -10C-5 -14 -10 -18 -13 -25Z', 'kok', 'osmon', .9));
    spin(5, () => d(dona(8.8, 0, -20.8), 'qora'), 36); spin(5, uchbarg);
    spin(5, () => d(dona(4.6, 0, -6.4), 'sut')); d(dona(5), 'sut'); d(dona(2.7), 'qora');
  };
  const juftbarg = () => {                                     // uch va to‘rtburchaklardagi ko‘k novda
    d('M-28 -3C-20 1 -14 -2 -11 -9C-7 -8.6 -4.4 -6 -4 -1L4 -1C4.4 -6 7 -8.6 11 -9C14 -2 20 1 28 -3C23 7 14 9.6 7.6 5.6C4.6 7 2 9.6 0 13.6C-2 9.6 -4.6 7 -7.6 5.6C-14 9.6 -23 7 -28 -3Z', 'kok', 'osmon', .9);
    juft(() => d(dona(3.1, 9, .4), 'qora')); at(0, 18.6, uchbarg);
  };
  const chorak = [
    'M0 -184L37 -153L88 -158L165 -165L234 -174L280 -182L340 -172', 'M184 0L153 -37L158 -88L165 -165L174 -234L182 -280L172 -340',
    'M0 -184L63 -232L124 -280L174 -326', 'M184 0L232 -63L280 -124L326 -174', 'M63 -328L124 -280L174 -234L205 -205L234 -174L280 -124L328 -63',
    'M64 -328L47 -280L64 -232L88 -158L108 -108L158 -88L232 -64L280 -47L328 -64',
  ].join('');

  const u = px / 560; g.setTransform(u, 0, 0, u, px / 2, px / 2); g.lineJoin = 'miter';
  g.fillStyle = Q.qora; g.fillRect(-280, -280, 560, 560);
  const choraklar = fn => { for (const a of [1, -1]) for (const b of [1, -1]) at(0, 0, fn, 0, a, b); };
  choraklar(() => d(chorak, null, 'sut', 16.5)); choraklar(() => d(chorak, null, 'qora', 6.4));
  choraklar(() => {
    at(123, -212, besh, -4); at(212, -123, besh, 94);
    at(46, -186, juftbarg, 24); at(186, -46, juftbarg, 66); at(129, -129, juftbarg, 45, .92); at(196, -196, juftbarg, 225, .86);
    at(76, -280, juftbarg, 90, .95); at(280, -76, juftbarg, 0, .95); at(163, -280, juftbarg, 270, .7); at(280, -163, juftbarg, 180, .7);
  });
  for (const a of [0, 90, 180, 270]) at(0, 0, () => { at(0, -247, besh, 180); }, a);
  for (const a of [-280, 280]) for (const b of [-280, 280]) at(a, b, kichik);
  turunj();
  return c;
}

const C = { nil: '#1f2a8c', anor: '#c4123f', zafar: '#f7b500', barg: '#0a7d5c', paxta: '#f4f2ff', siyoh: '#14133a', gul: '#ef5d8f', osmon: '#4fa3e8', binaf: '#5b2489',
  lal: '#a3152b', tun: '#14122f', sut: '#f6ecd6', oltin: '#d9962a', feruza: '#22a9b8', moviy: '#0c6684', yashm: '#14776c', nil2: '#17449c', sumbul: '#2b2b78', zaytun: '#6f7420' };

/* Mayda gulli naqshlar. Bitta takror 100 birlik enida vektor qilib chiziladi, keyin iplarga bo‘yaladi.
   h: takror bo‘yining eniga nisbati; at: takror ichidagi markazlar; gul(k): bitta markaz atrofidagi chizma.
   Naqsh tillari an’anaviy: anor (suzani), girih (o‘n qirrali to‘r), lola (islimi turunj), yulduz (sakkiz qirrali koshin). */
const aylana = r => `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`;
const halqa = (n, fn) => 'M' + Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = fn(i, a); return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`; }).join('L') + 'Z';
const qalam = g => ({
  d(p, fill, line, w) { p = new Path2D(p); if (fill) { g.fillStyle = C[fill]; g.fill(p); } if (line) { g.strokeStyle = C[line]; g.lineWidth = w; g.stroke(p); } },
  at(x, y, fn, deg = 0, sx = 1, sy = sx) { g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180); g.scale(sx, sy); fn(); g.restore(); },
  spin(n, fn, a0 = 0) { for (let i = 0; i < n; i++) this.at(0, 0, () => fn(i), a0 + i * 360 / n); },
  juft(fn) { fn(); this.at(0, 0, fn, 0, -1, 1); },
});

const ANOR = { zamin: 'lal', h: 1.3, at: [[0, 0], [50, 65]], gul(k) {
  // tana: yelkasi torayib bo‘yinga o‘tadi, yonlari qirrali, tagi yassiroq
  const tana = s => halqa(28, (i, a) => { const b = Math.min(a, Math.PI * 2 - a); return s * (33 + 2.6 * Math.sin(a) ** 2 + 5 * Math.exp(-((b / .3) ** 2)) - 2.4 * Math.exp(-(((b - .62) / .3) ** 2)) - 1.6 * Math.cos(a / 2) ** 2 + (i % 2 ? .6 : -.6)); });
  k.d(tana(1.075), 'sut'); k.d(tana(1.01), 'tun'); k.d(tana(.955), 'zafar');
  k.spin(14, i => i && k.at(0, i < 3 || i > 11 ? -26.8 : i % 7 > 2 && i % 7 < 5 ? -30.3 : -29.2, () => i % 2
    ? k.d('M-5 1.8L-2.4 -2L0 .2L2.4 -2L5 1.8L2.2 1.2L0 3L-2.2 1.2Z', 'osmon')
    : k.d('M-3.6 -1.6L0 .4L3.6 -1.6L1.8 2L0 1.2L-1.8 2Z', 'tun')));
  k.d('M-8.5 -27C-8 -34 -13 -41 -19 -50L-8.5 -45L0 -57L8.5 -45L19 -50C13 -41 8 -34 8.5 -27L0 -23Z', 'tun', 'sut', 2.5);     // toj
  k.d('M-4.6 -31C-5 -36 -8 -40 -11 -43.4L-5.4 -40.6L0 -49L5.4 -40.6L11 -43.4C8 -40 5 -36 4.6 -31L0 -34Z', 'osmon'); k.d('M0 -43L-2 -38.6L0 -35.6L2 -38.6Z', 'lal');
  k.d(halqa(32, (i, a) => (i % 2 ? 26 : 23.6) + 1.6 * Math.sin(a) ** 2), 'sut'); k.d(halqa(32, (i, a) => (i % 2 ? 24 : 21.6) + 1.6 * Math.sin(a) ** 2), 'lal');
  k.spin(4, () => k.at(0, 0, () => {
    k.d('M0 -6L-2.4 -8L-5.6 -7.4L-4.4 -10L-6.6 -12.4L-3.6 -12.6L-2.6 -15.4L0 -14L2.6 -15.4L3.6 -12.6L6.6 -12.4L4.4 -10L5.6 -7.4L2.4 -8Z', 'sut');
    k.d('M0 -8L-1.9 -10.6L0 -13L1.9 -10.6Z', 'tun');
    k.d('M-1 -14.2L-1.1 -16.4L-3.6 -19L0 -18L3.6 -19L1.1 -16.4L1 -14.2Z', 'osmon');
  }, 0, 1.1));
  k.spin(4, () => { k.d('M0 -10L-1.6 -12L-4 -11.6L-2.6 -14L-4 -16.6L-1.4 -15.6L0 -18L1.4 -15.6L4 -16.6L2.6 -14L4 -11.6L1.6 -12Z', 'zafar'); k.juft(() => k.d('M5.4 -18.6L6.6 -15L5.6 -11.6', null, 'zaytun', 1.8)); }, 45);
  k.d(halqa(6, () => 7.4), 'lal', 'tun', 1.8); k.d('M0 -4.8L1.5 -1.5L4.8 0L1.5 1.5L0 4.8L-1.5 1.5L-4.8 0L-1.5 -1.5Z', 'sut'); k.d(aylana(1.1), 'tun');
  k.at(50, -3, () => {                                                        // mevalar orasidagi ilmoqli shox
    k.juft(() => {
      const shox = 'M0 20C2 11 10 8 8 1C7 -3 9.4 -7 12.4 -4.6';
      k.d(shox, null, 'sut', 4); k.d(shox, null, 'osmon', 2);
      k.d('M1 14C5 15 9 14 10.6 10.4C6.6 9 3 10.4 1 14Z', 'zaytun', 'sut', .8);
    });
    k.d('M0 -18L4.4 -8L2.2 -5.4L4 1L0 7L-4 1L-2.2 -5.4L-4.4 -8Z', 'zafar', 'tun', 1.1); k.d('M0 -12L1.7 -7.6L0 -4L-1.7 -7.6Z', 'lal'); k.d(aylana(1.3), 'tun');
  });
} };

// O‘nburchak va “kapalak” shakllari ustiga tortilgan girih chiziqlari: barcha burchaklar 54°/72°/108°.
const GIRIH = { zamin: 'tun', h: 1.3764, at: [[0, 0], [50, 68.82]], gul(k) {
  const A = 42.53, xy = (r, deg) => `${(r * Math.cos(deg * Math.PI / 180)).toFixed(2)} ${(r * Math.sin(deg * Math.PI / 180)).toFixed(2)}`;
  const kop = (r, n, a0) => 'M' + Array.from({ length: n }, (_, i) => xy(r, a0 + i * 360 / n)).join('L') + 'Z';
  k.d(kop(A, 10, 18), 'tun');
  k.spin(10, () => k.d('M0 -41L-4.2 -34L0 -28.6L4.2 -34Z', 'moviy'));
  for (const s of [-50, 50]) k.at(s, 0, () => {                               // kapalak o‘rtasidagi bulut
    k.d('M-9.55 13.14L0 10.04L9.55 13.14L19.1 0L9.55 -13.14L0 -10.04L-9.55 -13.14L-19.1 0Z', 'moviy');
    k.spin(2, () => k.juft(() => k.d('M0 -2.6C2 -8.4 8.4 -8.6 8.6 -4.6C8.6 -1.8 5.4 -2 5.8 -4', null, 'feruza', 1.9)));
    k.juft(() => k.d('M6 0C9 -3.4 12 -3 14.6 0C12 3 9 3.4 6 0Z', 'feruza'));
    k.d(aylana(3.2), 'feruza'); k.d(aylana(1.5), 'sut');
  });
  for (let i = 0; i < 10; i++) if (i % 5) {                                   // beshburchaklardagi gajaklar
    const a = i * Math.PI / 5;
    k.at(44.72 * Math.cos(a), 44.72 * Math.sin(a), () => { k.d(aylana(7.2), 'feruza'); k.d('M-4.6 1.4C-5 -3.4 1.4 -6 4 -2C6 1.6 2 5 -.4 3C-2 1.4 -.4 -1 1 0', null, 'tun', 1.7); }, i * 36);
  }
  const chiziq = Array.from({ length: 10 }, (_, i) => `M${xy(A, 18 + i * 36)}L${xy(A, 126 + i * 36)}`).join('');
  const kapalak = [1, -1].map(s => `M50 ${26.28 * s}L40.45 ${13.14 * s}L50 ${10.04 * s}L59.55 ${13.14 * s}Z`).join('');
  k.d(chiziq + kapalak, null, 'tun', 5.6); k.d(chiziq + kapalak, null, 'sut', 3.5);
  k.d(kop(24.4, 10, 18), 'moviy', 'tun', 1.4);                               // markaziy turunj
  k.spin(5, () => { k.d('M0 -3C-7 -8 -6.5 -15 0 -21.5C6.5 -15 7 -8 0 -3Z', 'feruza'); k.d('M0 -6.4C-3.4 -10 -3 -13 0 -16.6C3 -13 3.4 -10 0 -6.4Z', 'tun'); k.d('M0 -9L-1.2 -11.4L0 -13.8L1.2 -11.4Z', 'oltin'); });
  k.spin(5, () => { k.d('M0 -8L0 -15M0 -14C-5 -13 -6 -18 -3 -19.4M0 -14C5 -13 6 -18 3 -19.4', null, 'feruza', 1.5); k.at(0, -17.8, () => k.d('M0 -2.6L-1.7 0L0 2.4L1.7 0Z', 'sut')); }, 36);
  k.d(aylana(4), 'tun'); k.d(aylana(2.5), 'sut');
} };

const LOLA = { zamin: 'sut', h: 1.5, at: [[0, 0], [50, 75]], gul(k) {
  const Q = 'C-2 -47 -7 -43 -13 -41C-15 -37 -18 -34 -24 -34C-25 -28 -28 -25 -34 -23C-33 -15 -36 -6 -43 0';
  const turunj = `M0 -56${Q}C-36 6 -33 15 -34 23C-28 25 -25 28 -24 34C-18 34 -15 37 -13 41C-7 43 -2 47 0 56C2 47 7 43 13 41C15 37 18 34 24 34C25 28 28 25 34 23C33 15 36 6 43 0C36 -6 33 -15 34 -23C28 -25 25 -28 24 -34C18 -34 15 -37 13 -41C7 -43 2 -47 0 -56Z`;
  const lola = () => { k.d('M0 -1C-5 -1 -7.5 -6 -6 -12.5C-4.4 -11.5 -3.4 -11 -2.6 -12C-2 -14.5 -1 -16.5 0 -18.5C1 -16.5 2 -14.5 2.6 -12C3.4 -11 4.4 -11.5 6 -12.5C7.5 -6 5 -1 0 -1Z', 'anor'); k.d('M0 -3L-1.3 -8L0 -12.5L1.3 -8Z', 'oltin'); };
  const barg = () => k.juft(() => k.d('M0 2C-3 1 -8 1 -9.5 -3C-11.5 -4 -12 -7 -11 -9.5C-7.5 -9.5 -4.5 -7.5 -3.6 -4C-2 -3 -.6 -1 0 2Z', 'yashm'));
  k.d(turunj, 'nil2', 'oltin', 2.2);
  k.at(0, 0, () => k.d(turunj, 'sut', 'oltin', 1.8), 0, .84);
  k.at(0, -24, () => { barg(); lola(); }, 0, .98); k.at(0, 24, () => { barg(); lola(); }, 180, .98);
  k.at(-17.5, 0, () => { barg(); lola(); }, -90, .84); k.at(17.5, 0, () => { barg(); lola(); }, 90, .84);
  k.juft(() => { k.at(14, -14, () => { barg(); lola(); }, 46, .78); k.at(14, 14, () => { barg(); lola(); }, 134, .78); });
  k.spin(8, () => k.d('M0 -6C-9 -9 -8 -17 0 -21C8 -17 9 -9 0 -6Z', 'nil2', 'oltin', 1.1));
  k.d(halqa(24, i => i % 2 ? 9.4 : 14.6), 'sut'); k.d(halqa(16, i => i % 2 ? 6 : 10), 'anor');
  k.d(aylana(5), 'yashm', 'oltin', 1); k.d(aylana(1.8), 'oltin');
  for (const s of [0, 180]) k.at(0, 0, () => {                                // turunj uchidagi osma gul
    k.d('M0 -56L0 -62', null, 'oltin', 2); k.at(0, -60, () => { barg(); lola(); }, 0, .74);
  }, s);
  k.juft(() => k.at(50, 0, () => { k.d(halqa(8, i => i % 2 ? 2.4 : 6), 'nil2'); k.d(aylana(1.7), 'oltin'); }));
} };

const YULDUZ = { zamin: 'sut', h: 1, at: [[0, 0]], gul(k) {
  const yulduz = r => halqa(16, i => i % 2 ? r * .7654 : r);
  k.at(50, 50, () => {                                                        // yulduzlar orasidagi xoch
    k.spin(4, () => { k.d('M0 -5C-5 -10 -5 -15 0 -22C5 -15 5 -10 0 -5Z', 'feruza', 'tun', 1); k.d('M0 -9L-1.6 -13L0 -17L1.6 -13Z', 'sut'); });
    k.spin(4, () => k.d('M0 -5L0 -10', null, 'lal', 1.6), 45); k.spin(4, () => k.at(0, -11, () => k.d(aylana(1.8), 'lal')), 45);
    k.d(yulduz(7), 'lal'); k.d(aylana(2.2), 'oltin');
  });
  k.d(yulduz(49.6), 'oltin'); k.d(yulduz(46.4), 'sumbul');
  k.spin(4, () => k.d('M0 0L0 -30', null, 'feruza', 1.7));
  k.spin(4, () => k.juft(() => {                                              // burchaklardagi islimi
    k.d('M0 -35C3 -34 5 -37 3.6 -39.6M5.5 -33C9 -31 13.4 -30.6 15.6 -33.4', null, 'feruza', 1.4);
    k.at(5, -34.6, () => k.d(aylana(1.6), 'oltin'));
    k.d('M4 -8C8 -13 12.6 -14 13.6 -19C13.4 -22.6 9 -22 9.6 -19', null, 'feruza', 1.3);     // turunj ichidagi novda
  }), 45);
  k.spin(4, () => { k.at(0, -40.4, () => k.d('M0 3L-2.6 .4L0 -3.4L2.6 .4Z', 'sut')); k.at(0, -24, () => k.d('M0 3L-2.2 0L0 -3L2.2 0Z', 'oltin')); }, 45);
  const egri = 'M0 -38C1.2 -29 6 -26.6 12 -25.6C18.6 -24.4 24.4 -18.6 25.6 -12C26.6 -6 29 -1.2 38 0';
  k.spin(4, () => {                                                           // oq hoshiyali turunj va qora barglar
    k.juft(() => k.d('M1.4 -33C4 -28 8 -26.6 12 -25.6C16 -24.8 19.4 -22.4 21.6 -19.6C18 -20.4 16 -19 15.4 -16C13.4 -18.4 12.6 -19.4 11.8 -21.4C10 -20.4 8.6 -20.6 7.6 -22.4C4.6 -24 2 -28 1.4 -33Z', 'tun', 'sut', 1));
    k.d(egri, null, 'sut', 2);
  });
  k.spin(4, () => {
    k.at(0, -18, () => { k.d('M0 6L-3 4L-5.6 4.4L-5 1L-6.4 -1.6L-3.4 -2.6L-2.6 -5.4L0 -7.6L2.6 -5.4L3.4 -2.6L6.4 -1.6L5 1L5.6 4.4L3 4Z', 'sut'); k.d('M0 3.4C-4 .6 -2.6 -2.6 0 -4.4C2.6 -2.6 4 .6 0 3.4Z', 'osmon'); });
    k.at(0, -38, () => { k.d('M0 5L-3.4 2.4L-5 -2.6L-2.2 -1.4L0 -6.4L2.2 -1.4L5 -2.6L3.4 2.4Z', 'oltin'); k.d('M0 2.6L-1.4 -.6L0 -3L1.4 -.6Z', 'tun'); });
  });
  k.spin(4, () => k.d('M0 0C-6 -3 -5 -8.6 0 -9.6C5 -8.6 6 -3 0 0Z', 'oltin', 'tun', .7), 45);
  k.spin(4, () => k.d('M0 -1.6L-1.3 -4.4L0 -7L1.3 -4.4Z', 'barg'), 45); k.d(aylana(1.9), 'osmon');
} };

// 0: qora koshin, 1: anor, 2: girih, 3: lola, 4: yulduz. Natija: bitta takror chizilgan canvas.
function naqsh(i, w) {
  w = Math.round(w);
  if (!i) return qoraKoshin(w);
  const m = [ANOR, GIRIH, LOLA, YULDUZ][i - 1], t = document.createElement('canvas'), h = Math.round(w * m.h);
  t.width = w; t.height = h;
  const g = t.getContext('2d', { willReadFrequently: true }), k = qalam(g), u = w / 100;
  g.fillStyle = C[m.zamin]; g.fillRect(0, 0, w, h); g.setTransform(u, 0, 0, u, w / 2, h / 2); g.lineJoin = 'round';
  for (const [x, y] of m.at) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) k.at(x + a * 100, y + b * 100 * m.h, () => m.gul(k));
  return t;
}
const fon = (el, i, w) => el && naqsh(i, w).toBlob(b => el.style.setProperty('--naqsh', `url(${URL.createObjectURL(b)})`));
const zichlik = Math.min(2, devicePixelRatio || 1);
const MOTIF = sahifa('minimal-now-page') ? 1 : sahifa('tools-page') ? 2 : sahifa('words-page') ? 3 : sahifa('playlist-page') ? 4 : 0;

/* ═════════ Footer: matoning popukli cheti ═════════
   Har sahifada o‘z naqshi. Footer yaqinlashganda chiziladi, popuklar sichqonchadan silkinadi. */
(function chet() {
  const cv = $('#chet'), ctx = cv.getContext('2d'), box = cv.parentElement, F = 58, B = 21;
  let W = 0, H = 84, yaqin = false, mato, popuk = [], raf = 0, px = null;
  const tasodif = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const IPLAR = [['kok', 'sut', 'yashil', 'sariq', 'barg'], ['lal', 'zafar', 'osmon', 'sut', 'lal'], ['moviy', 'feruza', 'sut', 'oltin', 'feruza'], ['yashm', 'anor', 'oltin', 'sut', 'nil2'], ['sumbul', 'oltin', 'feruza', 'lal', 'osmon']][MOTIF].map(k => (MOTIF ? C : Q)[k]);
  function osil() {
    const r = tasodif(5), ip = IPLAR.map(c => (c === C.sut || c === Q.sut) && !tunmi() ? '#14121b' : c);
    popuk = Array.from({ length: Math.ceil(W / B) + 1 }, (_, i) => ({ x: i * B + B / 2, l: F - 16 + r() * 8, v: 0, a: 0, ip: Array.from({ length: 7 }, (_, j) => ({ c: ip[(j + i) % 5], d: (r() - .5) * 5, e: (r() - .5) * 8 })) }));
  }
  function chiz() {
    ctx.clearRect(0, 0, W, H + F);
    const rep = [210, 130, 150, 120, 104][MOTIF], h = rep * mato.height / mato.width;
    for (let x = W / 2 - Math.ceil(W / 2 / rep + .5) * rep + rep / 2; x < W; x += rep) for (let y = (H - h) / 2 - Math.ceil(H / h) * h; y < H; y += h) ctx.drawImage(mato, x, y, rep + .5, h + .5);
    ctx.clearRect(0, H, W, F);
    for (const [y, t, c] of [[0, 4, Q.sariq], [4, 3, Q.qora], [H - 7, 3, Q.qora], [H - 4, 4, Q.sariq]]) { ctx.fillStyle = c; ctx.fillRect(0, y, W, t); }
    ctx.lineCap = 'round';
    for (const t of popuk) {
      const kx = t.x + t.a * 8, ky = H + 13, ex = t.x + t.a * 32;
      t.ip.forEach((p, j) => {
        const k = j - 3, sx = t.x + k * 3;
        ctx.strokeStyle = p.c; ctx.lineWidth = 1.9; ctx.beginPath(); ctx.moveTo(sx, H); ctx.quadraticCurveTo(sx, H + 7, kx + k * .7, ky);
        ctx.quadraticCurveTo(kx + k * 1.9 + t.a * 6, ky + 11, ex + k * 1.9 + p.d, H + t.l + p.e - Math.abs(t.a) * 8); ctx.stroke();
      });
      ctx.strokeStyle = Q.sariq; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(kx - 3.4, ky); ctx.lineTo(kx + 3.4, ky); ctx.stroke();
    }
  }
  function silkin() {
    let kuch = 0;
    for (const t of popuk) { t.v = (t.v - t.a * .05) * .93; t.a += t.v; kuch += Math.abs(t.a) + Math.abs(t.v); }
    if (kuch <= .15) for (const t of popuk) t.a = t.v = 0;
    chiz(); raf = kuch > .15 ? requestAnimationFrame(silkin) : 0;
  }
  function yangila() { if (!yaqin || !W) return; cancelAnimationFrame(raf); raf = 0; mato ||= naqsh(MOTIF, 210 * zichlik); osil(); chiz(); }
  function olcham() {
    const w = box.clientWidth;
    if (!w || w === W) return;
    W = w; cv.width = W * zichlik; cv.height = (H + F) * zichlik; cv.style.height = H + F + 'px'; ctx.setTransform(zichlik, 0, 0, zichlik, 0, 0);
    yangila();
  }
  cv.addEventListener('pointermove', e => {
    if (calm.matches || !mato) return;
    const x = e.clientX - cv.getBoundingClientRect().left, d = px === null ? 0 : Math.max(-30, Math.min(30, x - px)); px = x;
    for (const t of popuk) t.v = Math.max(-.16, Math.min(.16, t.v + d * .006 * Math.exp(-(((t.x - x) / 60) ** 2))));
    raf ||= requestAnimationFrame(silkin);
  });
  cv.addEventListener('pointerleave', () => { px = null; });
  new ResizeObserver(olcham).observe(box);
  new IntersectionObserver((e, io) => { if (e.some(x => x.isIntersecting)) { io.disconnect(); yaqin = true; yangila(); } }, { rootMargin: '600px' }).observe(cv);
  new MutationObserver(yangila).observe(root, { attributeFilter: ['data-theme'] });
  sysDark.addEventListener('change', yangila);
})();

/* ═════════ Qidiruv ═════════ */
let toastT;
function toast(msg) {
  $('#toast').textContent = msg; $('#toast').classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), 2200);
}
(function search() {
  body.insertAdjacentHTML('beforeend', `<dialog id="dlg" lang="uz" aria-label="Sayt bo‘ylab qidiruv" closedby="any"><div class="q"><svg aria-hidden="true"><use href="#i-search"/></svg>
    <input id="q" type="text" role="combobox" aria-expanded="true" aria-controls="list" aria-autocomplete="list" aria-label="Qidiruv" placeholder="Sahifa, vosita yoki tarmoq nomi" autocomplete="off" spellcheck="false" autofocus>
    <button class="act" type="button" id="closeDlg">Yopish</button></div><div id="list" role="listbox" aria-label="Natijalar"></div></dialog><div class="toast" id="toast" role="status"></div>`);
  const dlg = $('#dlg'), q = $('#q'), list = $('#list'), MAIL = 'diyorbeksultanov.cspu@gmail.com';
  const items = [
    ...[['Bosh sahifa', '/', 'yangiliklar va yo‘lim'], ['O‘zim haqimda', '/about', 'talaba, ta’lim, ko‘nikmalar'], ['Hozirda', '/now', 'kitoblar va kinolar'], ['Vositalar', '/tools', 'to‘rtta vosita'], ['Words', '/words/', 'shaxsiy lug‘at'], ['Playlist', '/playlist', 'musiqa'], ['Chat', '/chat', 'hamjamiyat suhbati']].map(([t, u, s]) => ({ g: 'Sahifalar', t, s, u })),
    ...[['Parol generatori', '/tools/password-generator', 'kuchli parol'], ['QR kod generatori', '/tools/qr-code-generator', 'matn yoki havola'], ['So‘z va belgi sanagich', '/tools/word-counter', 'matn tahlili'], ['Markdown tahriri', '/tools/markdown-editor', '.md fayl']].map(([t, u, s]) => ({ g: 'Vositalar', t, s, u })),
    ...[['Telegram', 'https://t.me/diyorsultanov', '@diyorsultanov'], ['GitHub', 'https://github.com/ss-diyor', 'ss-diyor'], ['LinkedIn', 'https://www.linkedin.com/in/diyorbek-sultanov', 'diyorbek-sultanov'], ['X', 'https://x.com/ozbekfarzandi', '@ozbekfarzandi'], ['Letterboxd', 'https://boxd.it/ka3IV', 'ko‘rgan kinolarim'], ['Spotify', 'https://open.spotify.com/user/313bom6hthxk5sgbo5mr3lxzrkzu', 'musiqa'], ['Mutolaa', 'https://mutolaa.com/davra/profile/Sultanov', 'kitoblar'], ['Discord', 'https://discord.com/users/zephyri.us', 'zephyri.us']].map(([t, u, s]) => ({ g: 'Ijtimoiy tarmoqlar', t, s, u, x: 1 })),
    { g: 'Amallar', t: 'Emailni nusxalash', s: '', run: () => navigator.clipboard.writeText(MAIL).then(() => toast('Email nusxalandi'), () => toast(MAIL)) },
    { g: 'Amallar', t: 'Yorug‘ ko‘rinish', s: 'light', run: () => setTheme('light') },
    { g: 'Amallar', t: 'Qorong‘i ko‘rinish', s: 'dark', run: () => setTheme('dark') },
    { g: 'Amallar', t: 'Ko‘rinishni tizimga moslash', s: 'system', run: () => setTheme(null) },
  ];
  const norm = s => s.toLowerCase().replace(/[‘’ʻʼ'`]/g, '');       // o‘ / o' / oʻ / o’ bir xil topilsin
  let shown = [], sel = 0;
  function render() {
    const words = norm(q.value).split(/\s+/).filter(Boolean);
    shown = items.filter(i => words.every(w => norm(`${i.t} ${i.s} ${i.g}`).includes(w)));
    let g = '', html = '';
    shown.forEach((i, k) => {
      if (i.g !== g) { g = i.g; html += `<div role="presentation">${g}</div>`; }
      const b = `<span>${esc(i.t)}</span><small>${esc(i.s)}</small>`, at = `class="opt" role="option" id="o${k}" data-k="${k}" tabindex="-1" aria-selected="false"`;
      html += i.u ? `<a ${at} href="${esc(i.u)}" ${i.x ? ext : ''}>${b}</a>` : `<div ${at}>${b}</div>`;
    });
    list.innerHTML = html || '<p class="none" role="status">Bunday narsa topilmadi. Boshqa so‘z bilan qidirib ko‘ring.</p>';
    list.scrollTop = 0; pick(0, false);
  }
  function pick(k, scroll = true) {
    sel = k;
    $$('.opt', list).forEach((o, i) => o.setAttribute('aria-selected', i === k));
    const el = $('#o' + k);
    el ? q.setAttribute('aria-activedescendant', el.id) : q.removeAttribute('aria-activedescendant');
    if (scroll) el?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  function open() { q.value = ''; render(); dlg.showModal(); q.focus(); }
  $('#openSearch').addEventListener('click', open);
  $('#closeDlg').addEventListener('click', () => dlg.close());
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') { e.preventDefault(); dlg.open ? dlg.close() : open(); }
    else if (e.key === '/' && !dlg.open && !sahifa('words-page') && !e.target.closest('input, textarea, select')) { e.preventDefault(); open(); }
  });
  q.addEventListener('input', render);
  q.addEventListener('keydown', e => {
    e.stopPropagation();                                              // Words sahifasi “/” tugmasini o‘ziga oladi
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') { e.preventDefault(); dlg.close(); return; }
    if (!shown.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); pick((sel + 1) % shown.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); pick((sel - 1 + shown.length) % shown.length); }
    else if (e.key === 'Enter') { e.preventDefault(); $('#o' + sel).click(); }
  });
  list.addEventListener('pointermove', e => { const o = e.target.closest('.opt'); if (o && +o.dataset.k !== sel) pick(+o.dataset.k, false); });
  list.addEventListener('click', e => { const o = e.target.closest('.opt'); if (!o) return; dlg.close(); shown[o.dataset.k].run?.(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
})();

/* ═════════ O‘zim haqimda ═════════ */
if (sahifa('minimal-about-page')) kuzat($('.about-copy'), () => {
  // “a · b · c” ko‘rinishidagi ro‘yxat oddiy vergulli matnga aylanadi
  $$('#about-skills p').forEach(p => { if (p.textContent.includes(' · ')) p.textContent = p.textContent.split(' · ').join(', '); });
});

/* ═════════ Hozir ═════════
   Javondagi har bir muqova bazadagi kitob yoki kino. Bosilganda sahifadagi o‘sha yozuv oynasi ochiladi. */
if (sahifa('minimal-now-page')) (() => {
  const javon = $('#javon'), RANG = [['#17449c'], ['#14776c'], ['#d9962a', '#14121b'], ['#5b2489'], ['#0c6a2c'], ['#0f7285'], ['#a3152b'], ['#2b2b78']];
  const xesh = s => [...String(s)].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7);
  let kalit = '';
  function ter() {
    const d = window.nowData || {}, b = d.books || {}, m = d.media || {};
    const kit = [...(b.finished || []), ...(b.paused || []), ...(b.reading || [])], kin = ['watched', 'watching', 'watchlist'].flatMap(k => m[k] || []);
    const k = [...kit, ...kin].map(x => x.id + x.title).join();
    if (!k || k === kalit) return;
    kalit = k;
    const bitta = (x, kind, i) => {
      const h = xesh(x.title), [f, y = '#f5f2ea'] = RANG[(i * 3 + (kind === 'book' ? 0 : 1)) % 8], kino = kind === 'media', och = (b.reading || []).at(-1) === x;
      return `<div class="muqova${kino ? ' kino' : ''}${och ? ' ochiq' : ''}" data-now-detail-kind="${kind}" data-now-detail-id="${esc(x.id)}" title="${esc(x.title)}" style="--fon:${f};--yozuv:${y};--en:${kino ? 2.9 : (3.1 + h % 5 * .32).toFixed(2)}rem;--boy:${kino ? 17.2 + h % 3 * .35 : (15.6 + h % 7 * .55).toFixed(2)}rem"><b>${esc(x.title)}</b>${kino && x.rating != null ? `<small>${esc(x.rating)}</small>` : ''}</div>`;
    };
    javon.innerHTML = kit.map((x, i) => bitta(x, 'book', i)).join('') + '<div class="ajrat"></div>' + kin.map((x, i) => bitta(x, 'media', i)).join('');
  }
  // “movie · 9/10 · 2026” → bahosi alohida, qolgani vergul bilan
  function tartib() {
    $$('.now-entry').forEach(e => {
      if (e.dataset.t) return;
      e.dataset.t = 1;
      const p = $('p', e), q = p?.textContent.split(' · ').filter(Boolean) || [], r = q.findIndex(x => /^[\d.]+\/10$/.test(x));
      if (q.length > 1) { const baho = r >= 0 ? q.splice(r, 1)[0] : ''; p.innerHTML = (baho ? `<b class="baho">${esc(baho)}</b>` : '') + esc(q.join(', ')); }
      const a = $('a', e); if (a) a.textContent = 'Ochish';
    });
    ter();
  }
  fon(body, 1, 320);
  kuzat($('#main'), tartib);
  kuzat($('#now-detail-content'), () => {
    const m = $('.now-detail-meta'), a = $('.now-detail-link');
    if (m?.textContent.includes(' · ')) m.textContent = m.textContent.split(' · ').slice(0, -1).filter(Boolean).join(', ');       // oxirgisi bazadagi ichki holat nomi
    if (a && a.textContent !== 'Havolani ochish') a.textContent = 'Havolani ochish';
  });
})();

/* ═════════ Parol: har bir belgi bitta koshin ═════════ */
if ($('#devor')) (() => {
  const devor = $('#devor'), out = $('#password-output');
  kuzat(out, () => {
    const t = $('.tool-checks input:checked') ? [...out.textContent] : [], keng = devor.clientWidth > 520;
    devor.style.setProperty('--n', Math.max(5, Math.ceil(Math.sqrt(t.length * (keng ? 2.3 : 1.25)))));
    devor.innerHTML = t.map((c, i) => `<span class="kosh yangi ${/[A-Z]/.test(c) ? 'u' : /[a-z]/.test(c) ? 'l' : /\d/.test(c) ? 'n' : 's'}" style="--i:${i}">${esc(c)}</span>`).join('');
  });
})();

/* ═════════ So‘z sanagich: cho‘t ═════════ */
if ($('#chot')) (() => {
  const chot = $('#chot');
  chot.innerHTML = ['O‘n ming', 'Ming', 'Yuz', 'O‘n', 'Bir'].map(n => `<div><span>${n}</span><div class="sim" style="display:block">${Array.from({ length: 10 }, (_, k) => `<i style="--k:${k};--j:1"></i>`).join('')}</div></div>`).join('');
  kuzat($('#word-count'), () => {
    const d = String(Math.min(99999, +$('#word-count').textContent.replace(/\D/g, '') || 0)).padStart(5, '0');
    $$('.sim', chot).forEach((s, r) => $$('i', s).forEach((t, k) => t.style.setProperty('--j', k < +d[r] ? 0 : 1)));
  });
})();

/* ═════════ QR va Markdown: naqshli hoshiya va unvon ═════════ */
fon($('.qr-preview-wrap'), 0, 520);
fon($('.unvon'), 2, 440);

/* ═════════ Words: bosh harf va A–Z o‘yiqlari ═════════ */
if (sahifa('words-page')) (() => {
  const harf = $('#harf'), idx = $('#letter-index'), box = $('.harf');
  naqsh(3, 288).toBlob(b => { box.style.setProperty('--naqsh', `url(${URL.createObjectURL(b)})`); box.classList.add('naqshli'); });
  const belgila = () => { const h = $('.active', idx)?.dataset.letter || $('.word-title')?.textContent.trim()[0]?.toUpperCase(); if (!h) return;
    harf.textContent = h; harf.style.fontSize = '';                     // W, M kabi keng harflar ham sig‘sin
    const k = box.clientWidth * .9 / harf.offsetWidth; if (k < 1) harf.style.fontSize = parseFloat(getComputedStyle(harf).fontSize) * k + 'px';
  };
  function toldir() {                                                 // so‘zi yo‘q harflar xira turadi
    if ($('span', idx)) return;
    const bor = new Map($$('button', idx).map(b => [b.dataset.letter, b])), az = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
    idx.replaceChildren(...az.map(l => { if (bor.has(l)) { bor.get(l).setAttribute('aria-label', `Words with ${l}`); return bor.get(l); } const s = document.createElement('span'); s.textContent = l; s.ariaHidden = true; return s; }), ...[...bor].filter(([l]) => !az.includes(l)).map(([, b]) => b));
  }
  kuzat(idx, toldir); kuzat($('#words-list'), belgila); document.fonts?.ready.then(belgila); addEventListener('resize', belgila);
  idx.addEventListener('click', () => setTimeout(belgila));
  $('#word-search').addEventListener('input', () => $('.active', idx)?.classList.remove('active'));
})();

/* ═════════ Playlist: torlar ═════════
   Har bir tor bitta folder rangida. Ustidan o‘tilsa tebranadi, bosilsa ovoz ham chiqadi. */
if (sahifa('playlist-page')) (() => {
  const box = $('.bezak'), cv = $('#torlar'), g = cv.getContext('2d'), grid = $('#playlist-folders-grid'), KUY = [146.8, 164.8, 196, 220, 246.9, 293.7, 329.6, 392, 440, 493.9];
  let W = 0, H = 0, torlar = [], raf = 0, oldY = null, audio, bosh;
  const yorqin = h => { const [r, gg, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return .299 * r + .587 * gg + .114 * b < 75 ? `color-mix(in srgb, ${h} 45%, #aeb3da)` : h; };
  function yig() {
    const r = $$('.playlist-folder-card', grid).map(c => c.style.getPropertyValue('--folder-color').trim()), bitta = $('.playlist-current-folder-cover')?.style.getPropertyValue('--folder-color').trim();
    const c = bitta && !$('#playlist-current-folder').hidden ? [bitta, bitta] : r.length > 1 ? r : ['#f3bd62', '#f5f2ea'];   // dutorda ham tor ikkita
    if (c.join() === torlar.map(t => t.c).join()) return;
    torlar = c.slice(0, 12).map(c => ({ c, k: yorqin(c), a: 0, f: 0, x: .5 })); chiz();
  }
  const ty = i => H * (.14 + .72 * (torlar.length > 1 ? i / (torlar.length - 1) : .5));
  function chiz() {
    if (!W) return;
    g.clearRect(0, 0, W, H);
    const x0 = W * .14, x1 = W;
    bosh ||= naqsh(4, 120 * zichlik);                                 // dastaning naqshli boshi
    const b = x0 - 14; for (let y = 0; y < H; y += b) g.drawImage(bosh, 0, y, b, b);
    g.fillStyle = '#322f3d'; for (let k = 1; k < 20; k++) { const x = x0 + (x1 - x0) * 1.35 * (1 - 2 ** (-k / 12)); if (x < W) g.fillRect(x, H * .07, 2, H * .86); }   // pardalar
    g.fillStyle = '#f5f2ea'; g.fillRect(x0 - 5, H * .07, 5, H * .86); g.fillStyle = '#d9962a'; g.fillRect(x0 - 11, H * .07, 3, H * .86);   // xarrak
    torlar.forEach((t, i) => {
      const y = ty(i), q = Math.sin(t.f) * t.a, yogon = 5 - 3.2 * i / Math.max(1, torlar.length - 1);
      g.fillStyle = '#14121b'; g.beginPath(); g.arc(W * .05, y, 13, 0, 7); g.fill(); g.fillStyle = '#f5f2ea'; g.beginPath(); g.arc(W * .05, y, 9, 0, 7); g.fill(); g.fillStyle = '#a3152b'; g.beginPath(); g.arc(W * .05, y, 4, 0, 7); g.fill();
      g.strokeStyle = t.k; g.lineWidth = yogon; g.beginPath(); g.moveTo(W * .05, y);
      g.lineTo(x0, y); g.quadraticCurveTo(x0 + (x1 - x0) * t.x, y + q * 2, x1, y); g.stroke();
    });
  }
  function yur() {
    let bor = false;
    for (const t of torlar) { if (t.a < .25) { t.a = 0; continue; } t.f += .95; t.a *= .955; bor = true; }
    chiz(); raf = bor ? requestAnimationFrame(yur) : 0;
  }
  function chert(i, x = W * .5, ovoz) {
    const t = torlar[i]; if (!t) return;
    if (!calm.matches) { t.a = Math.min(H / torlar.length * .42, 16); t.f = Math.PI / 2; t.x = Math.max(.15, Math.min(.85, (x - W * .14) / (W * .86))); raf ||= requestAnimationFrame(yur); }
    if (ovoz) chal(KUY[Math.round(i * 9 / Math.max(6, torlar.length - 1))]);
  }
  function chal(hz) {                                                 // Karplus–Strong: chertilgan tor ovozi
    try {
      audio ||= new AudioContext(); audio.resume();
      const n = audio.sampleRate, p = Math.round(n / hz), b = audio.createBuffer(1, n * 1.6, n), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = i < p ? Math.random() * 2 - 1 : .497 * (d[i - p] + d[i - p + 1]);
      const s = audio.createBufferSource(), v = audio.createGain(); v.gain.value = .22; s.buffer = b; s.connect(v).connect(audio.destination); s.start();
    } catch {}
  }
  const joy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  box.addEventListener('pointermove', e => { const [x, y] = joy(e); if (oldY !== null) torlar.forEach((_, i) => { if ((oldY - ty(i)) * (y - ty(i)) <= 0 && oldY !== y) chert(i, x); }); oldY = y; });
  box.addEventListener('pointerleave', () => { oldY = null; });
  box.addEventListener('click', e => { const [x, y] = joy(e); let k = 0; torlar.forEach((_, i) => { if (Math.abs(ty(i) - y) < Math.abs(ty(k) - y)) k = i; }); chert(k, x, true); });
  grid.addEventListener('pointerover', e => { const c = e.target.closest('.playlist-folder-card'); if (c && !c.contains(e.relatedTarget)) chert([...grid.children].indexOf(c)); });
  new ResizeObserver(() => { W = box.clientWidth; H = box.clientHeight; cv.width = W * zichlik; cv.height = H * zichlik; g.setTransform(zichlik, 0, 0, zichlik, 0, 0); chiz(); }).observe(box);
  kuzat($('#main'), () => {
    yig();
    const p = $('#playlist-current-folder');                          // folder ichidan ro‘yxatga qaytish yo‘li
    if (!p.hidden && p.firstChild && !$('.playlist-folder-back', p)) p.insertAdjacentHTML('afterbegin', '<a class="playlist-folder-back" href="/playlist">Barcha folderlar</a>');
  });
})();

/* ═════════ 404: bitta koshini tushib ketgan devor ═════════ */
if (sahifa('minimal-404-page')) (() => {
  const box = $('.bezak'), cv = $('canvas', box), g = cv.getContext('2d'), btn = $('.tushgan'), bc = $('canvas', btn), rasm = naqsh(0, 720);
  let W = 0;
  function qur() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || w === W) return; W = w;
    cv.width = w * zichlik; cv.height = h * zichlik; g.setTransform(zichlik, 0, 0, zichlik, 0, 0);
    const R = Math.max(240, Math.min(400, w / 1.5)), s = R / 3, nx = Math.ceil(w / s / 2) + 1, ny = Math.ceil(h / s / 2) + 1, cx = w / 2, cy = h * .42, d = 1.5;
    g.fillStyle = '#4a4653'; g.fillRect(0, 0, w, h);
    const kes = (ctx, i, j, x, y, o) => { const m = (((i % 3) + 4) % 3) * 240, n = (((j % 3) + 4) % 3) * 240; ctx.drawImage(rasm, m + 4, n + 4, 232, 232, x + d, y + d, o - 2 * d, o - 2 * d); };
    for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) if (i || j) kes(g, i, j, cx + (i - .5) * s, cy + (j - .5) * s, s);
    g.fillStyle = '#2f2c38'; g.fillRect(cx - s / 2 + 2, cy - s / 2 + 2, s - 4, s - 4);
    g.strokeStyle = '#5c5768'; g.lineWidth = 2; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(cx - s / 2 + 8, cy - s / 2 + k * s / 6); g.lineTo(cx + s / 2 - 8, cy - s / 2 + k * s / 6 + (k % 2 ? 4 : -4)); g.stroke(); }   // ganch izlari
    btn.style.cssText = `left:${cx - s / 2}px;top:${cy - s / 2}px;width:${s}px;height:${s}px`;
    bc.width = bc.height = s * zichlik; const b = bc.getContext('2d'); b.setTransform(zichlik, 0, 0, zichlik, 0, 0); kes(b, 0, 0, 0, 0, s);
    const tush = () => { btn.style.transform = `translate(${Math.min(w * .18, w / 2 - s * .75)}px, ${h - cy - s * .7}px) rotate(24deg)`; };
    if (btn.classList.contains('joyida')) return;
    if (calm.matches) { tush(); return; }
    btn.classList.add('tush'); setTimeout(tush, 700);
  }
  btn.addEventListener('click', () => {
    btn.classList.remove('tush'); btn.classList.add('joyida'); btn.disabled = true;
    toast('Koshin joyiga qo‘yildi');
  });
  new ResizeObserver(qur).observe(box);
})();
})();
