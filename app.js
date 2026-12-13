/* Wörtli-Frosch – Französisch-Wörter lernen mit Léo, dem Frosch (6. Klasse, Schweiz), seit 2026-11-07 auch Englisch mit dem blauen Giftfrosch.
   Eine Seite, kein Framework. Wörter aus daten.js / daten_en.js, Lernlogik aus lernen.js, Fortschritt auf dem Gerät (localStorage).
   Gleich aufgebaut wie Wörtli-Panda; neu: zwei Wortlisten je Unit (Vocabulaire / Vocabulaire plus), Akzente, Stickeralbum
   mit einer Seite je Unité (Unité 1: Léo-Sticker, Unité 2: Panini-Album der Frosch-WM mit Päckchen und Tauschen).
   Englisch: Wörter von Unit 2 in vier Teilen, Panini-Heft der Frog World Cup Switzerland zum Selber-Einkleben. */
(() => {
'use strict';
const L = window.Lernen;
/* Zwei Teile (seit 2026-11-07, Wunsch des Benutzers): die Startseite fragt «Französisch oder Englisch?». Französisch mit Léo
   (daten.js), Englisch mit dem blauen Pfeilgiftfrosch (daten_en.js, Name in SPRACHEN.en.name) – je eigener Lernstand und eigenes Album.
   F = der gewählte Teil; setSprache() setzt D, WORD, STICKER, UNITS … und lädt den Lernstand S dieses Teils.
   Bilder und Töne der Figur heissen <p>_<name> (leo_jubel, blau_jubel): FP('jubel'). */
const SPRACHEN = {
  fr: { code: 'fr', daten: 'DATEN', key: 'woertlifrosch.v1', name: 'Léo', p: 'leo', sprache: 'Französisch', lang: 'fr', farbe: '#5DBB2F',
    hallo: n => `Salut${n ? ` ${n}` : ''} ! Moi, c'est Léo.`, lob: ['Super!', 'Bravo !', 'Génial !', 'Richtig!'],
    fuss: 'Französisch 6. Klasse · Wörter aus dem Schulbuch · funktioniert auch ohne Internet', tasten: 'éèêàâçîôùû', buchstabe: 'letter_',
    zeichen: { 'é': 'e_aigu', 'è': 'e_grave', 'ê': 'e_circ', 'ë': 'e_trema', 'à': 'a_grave', 'â': 'a_circ', 'ç': 'c_cedille',
      'î': 'i_circ', 'ï': 'i_trema', 'ô': 'o_circ', 'ù': 'u_grave', 'û': 'u_circ', "'": 'apostrophe', '-': 'tiret' },
    pack: { titel: 'Coupe du monde<br>des grenouilles', normal: n => `Pochette · ${n} stickers`, spezial: 'Pochette spéciale', bild: 'leo_fussball' } },
  en: { code: 'en', daten: 'DATEN_EN', key: 'woertlifrosch.en.v1', name: 'Finn', p: 'blau', sprache: 'Englisch', lang: 'en', farbe: '#2F6FE0',
    hallo: n => `Hi${n ? ` ${n}` : ''}! I'm Finn.`, lob: ['Super!', 'Great!', 'Well done!', 'Richtig!'],
    fuss: 'Englisch 6. Klasse · Wörter vom Wörterblatt · funktioniert auch ohne Internet', tasten: '', buchstabe: 'blau_letter_',
    zeichen: { "'": 'apostrophe', '-': 'hyphen' },
    pack: { titel: 'Frog World Cup<br>Switzerland', normal: n => `Pack · ${n} stickers`, spezial: 'Bonus pack', bild: 'blau_fussball' } },
};
let F = SPRACHEN.fr, D, WORD, STICKER, UNITS, UNIT, ACTIVE, TEAM;
const FP = n => `${F.p}_${n}`;
const img = name => `img/${name}.webp`;
// Farbe mischen: t = 0 … 1 Richtung `to` (hell = heller, #000000 = dunkler) – für den Unit-farbigen Kopf der Startseite
// (wie Wörtli-Panda); oben links mit warmem Hellgelb statt Weiss, damit der Verlauf leuchtet
const mix = (hex, to, t) => '#' + [1, 3, 5].map(i => {
  const a = parseInt(hex.substr(i, 2), 16), b = parseInt(to.substr(i, 2), 16);
  return Math.round(a + (b - a) * t).toString(16).padStart(2, '0');
}).join('');
const unitColors = u => `--u:${u.farbe};--u-hi:${mix(u.farbe, '#fff3b0', .3)};--u-lo:${mix(u.farbe, '#000000', .13)};--u-deep:${mix(u.farbe, '#000000', .3)}`;
const isPlus = l => /plus/i.test(l.teil);
/* Den Teil code (fr/en) wählen: Daten, Nachschlage-Tabellen, Album-Nummern und den Lernstand dieses Teils laden */
function setSprache(code) {
  F = SPRACHEN[code] || SPRACHEN.fr;
  D = window[F.daten];
  WORD = Object.fromEntries(D.woerter.map(w => [w.id, w]));
  STICKER = Object.fromEntries(D.stickers.map(s => [s.id, s]));
  UNITS = [...new Set(D.listen.map(l => l.unit))].map(n => {
    const ls = D.listen.filter(l => l.unit === n);
    return { n, lists: ls, aktiv: ls.some(l => l.aktiv), titel: ls[0].titel, thema: ls[0].thema, farbe: ls[0].farbe, album: ls[0].album || 'leo' };
  });
  UNIT = Object.fromEntries(UNITS.map(u => [u.n, u]));
  ACTIVE = UNITS.filter(u => u.aktiv);
  TEAM = Object.fromEntries((D.teams || []).map(t => [t.id, t]));
  NUM = {};
  ACTIVE.forEach(u => unitStickers(u.n).forEach((s, i) => { NUM[s.id] = i + 1; }));
  S = load();
  albumN = null; karteI = 0; HF.i = 0; HF.sel = null;
  document.documentElement.lang = 'de';
  [FP('denkt'), FP('jubel'), FP('mut')].forEach(n => { new Image().src = img(n); });
}
const TEILE = [['grund', 'Vocabulaire'], ['plus', 'Vocabulaire plus'], ['beide', 'Beides']];
/* Wahl der Wortliste(n) einer Unit: Französisch Vocabulaire / plus / Beides, Englisch je Teil des Wörterblatts oder alle */
function teilWahl(u) {
  const ls = u.lists.filter(l => l.aktiv);
  if (F.code === 'fr') return ls.some(isPlus) && ls.some(l => !isPlus(l)) ? TEILE : [];
  return ls.length > 1 ? ls.map(l => [l.id, l.teil]).concat([['beide', 'Alle']]) : [];
}
/* Sammelbuch: Seite 0 = Umschlag, 1 = »Dieses Buch gehört«, 2 = Titelseite, 3–36 = 17 gemalte Doppelseiten (neue kommen immer ans Ende,
   damit eingeklebte Sticker auf ihren Seiten bleiben).
   Hinein kommen nur Léo-Sticker (Album »leo«), keine Panini-Karten (Wunsch des Benutzers 2026-10-26). */
const SZENEN = [['teich', 'Am Seerosenteich'], ['meer', 'Am Meer'], ['berge', 'In den Bergen'], ['unterwasser', 'Unter Wasser'],
  ['winter', 'Im Winter'], ['nacht', 'In der Nacht'], ['burg', 'In der Burg'], ['gipfel', 'Auf dem Gipfel'],
  ['haus', 'Zu Hause'], ['see', 'Am See'], ['insel', 'Auf der Insel'], ['regen', 'Im Regen'], ['buehne', 'Auf der Bühne'],
  ['weihnachten', 'An Weihnachten'], ['herbst', 'Im Herbst'], ['wanderweg', 'Auf dem Wanderweg'],
  ['garten', 'Im Garten'], ['mond', 'Auf dem Mond']];
const BUCH_SEITEN = 3 + 2 * SZENEN.length;
const buchSticker = id => !!STICKER[id] && !!UNIT[STICKER[id].unit] && UNIT[STICKER[id].unit].album === 'leo';   // ohne Panini- und Kaktus-Karten

/* ================================================================ Speicher */
const DEFAULTS = { name: '', length: 10, hilfe: 'auto', testLength: 0, voice: true, autoplay: true, sounds: true };
let S;                                                        // Lernstand des gewählten Teils (setSprache)
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(F.key)); } catch (e) { /* privates Fenster o. Ä. */ }
  d = d && typeof d === 'object' ? d : {};
  const firstActive = (UNITS.find(u => u.aktiv) || UNITS[0]).n;
  const arr = (x, n) => (Array.isArray(x) ? x.filter(id => STICKER[id]).slice(0, n) : []);
  return {
    settings: Object.assign({}, DEFAULTS, d.settings || {}),
    w: d.w && typeof d.w === 'object' ? d.w : {},          // Wort-ID -> Lernstand (lernen.js)
    unit: d.unit && UNIT[d.unit] && UNIT[d.unit].aktiv ? d.unit : firstActive,
    teil: (F.code === 'fr' ? TEILE.some(t => t[0] === d.teil) : typeof d.teil === 'string') ? d.teil : F.code === 'fr' ? 'grund' : 'beide',
    round: d.round || 0,                                      // gezählte Runden (für »in einer späteren Runde«)
    tests: Array.isArray(d.tests) ? d.tests.slice(-20) : [],
    stickers: arr(d.stickers, 999),                           // verdiente Sticker (Reihenfolge = wann verdient)
    neu: arr(d.neu, 999),                                     // verdient, aber im Album noch nicht angeschaut
    klebt: arr(d.klebt, 999),                                 // Englisch: im Panini-Heft eingeklebt (die anderen liegen im Stapel)
    dup: d.dup && typeof d.dup === 'object' ? Object.fromEntries(Object.entries(d.dup).filter(([id, n]) => STICKER[id] && n > 0)) : {},   // Doppelte (Panini)
    pk: d.pk && typeof d.pk === 'object' ? d.pk : {},          // Päckchen je Unité (Panini): { pts, bonus, special, opened }
    buch: buchLaden(d.buch),                                  // Sammelbuch: { placed: [{ s, p, x, y, r }], p, seen }
    albumSeen: !!d.albumSeen,
    tab: F.code === 'fr' && d.tab === 'konj' ? 'konj' : '',      // Startseite zeigt »Konjugieren« statt einer Unité
    konj: window.Konj.laden(d.konj, window.KONJ),             // Stand von »Konjugieren« (konj.js)
    hintClosed: !!d.hintClosed,
    installed: !!d.installed,
  };
}
function save() { try { localStorage.setItem(F.key, JSON.stringify(S)); } catch (e) { /* egal */ } }
/* Sammelbuch: jeder Sticker höchstens einmal eingeklebt, x/y = Mitte in % der Seite, r = Drehung in Grad */
function buchLaden(b) {
  b = b && typeof b === 'object' ? b : {};
  const seen = new Set();
  const placed = (Array.isArray(b.placed) ? b.placed : [])
    .filter(x => x && buchSticker(x.s) && !seen.has(x.s) && seen.add(x.s) && x.p >= 1 && x.p < BUCH_SEITEN)
    .map(x => ({ s: x.s, p: Math.round(x.p), x: +x.x || 50, y: +x.y || 50, r: +x.r || 0 }));
  return { placed, p: Math.min(BUCH_SEITEN - 1, Math.max(0, Math.round(b.p) || 0)), seen: !!b.seen };
}
const st = id => S.w[id] || L.blank();
/* Die gewählten Listen der Unit: nur Vocabulaire, nur Vocabulaire plus oder beide */
function selLists(n = S.unit, teil = S.teil) {
  const ls = UNIT[n].lists.filter(l => l.aktiv);
  const pick = teil === 'beide' ? ls : teil === 'grund' ? ls.filter(l => !isPlus(l)) : teil === 'plus' ? ls.filter(isPlus) : ls.filter(l => l.id === teil);
  return pick.length ? pick : ls;
}
const listWords = ids => D.woerter.filter(w => ids.includes(w.liste));
const words = () => listWords(selLists().map(l => l.id));
const sicher = ws => ws.filter(w => st(w.id).box === L.MAX).length;
const selName = () => (S.teil === 'beide' ? (F.code === 'fr' ? 'Vocabulaire + plus' : 'alle Wörter') : selLists().length > 1 ? 'alle Wörter' : selLists()[0].teil);
const name = () => (S.settings.name || '').trim();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const show = t => esc(t).replace(/\.\.\./g, '…');   // »...« im Schulbuch = Lücke (»entre ... et«)
const frKl = w => (w.fr.length > 28 ? 'fr lang' : 'fr');          // lange Sätze (Unité 3: «frapper la main gauche …») etwas kleiner
const frHTML = (w, hint = true) => `${show(w.fr)}${hint && w.hinweis ? ` <small class="hint">${esc(w.hinweis)}</small>` : ''}`;

/* ================================================================== Icons */
const I = p => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICON = {
  gear: I('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1.1z"/>'),
  close: I('<path d="M6 6l12 12M18 6L6 18"/>'),
  back: I('<path d="M15 18l-6-6 6-6"/>'),
  next: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  prev: I('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  speaker: I('<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),
  slow: I('<path d="M3 17c1.2-4.5 4.4-7 8.5-7 3.2 0 5.4 1.6 6.5 3.5"/><path d="M18 13.5l2.6-1.3c.7-.3 1.4.3 1.1 1L21 15.5"/><path d="M6 17v2M14 17v2M3 17h17"/><circle cx="17.6" cy="12" r=".5"/>'),
  abc: I('<path d="M3 17l3-9 3 9M4 14h4"/><path d="M11 8h3a2 2 0 0 1 0 4h-3V8zM11 12h3.5a2.5 2.5 0 0 1 0 5H11v-5z"/><path d="M22 9.5a3 3 0 1 0 0 5.5"/>'),
  del: I('<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="M17 9.5l-5 5M12 9.5l5 5"/>'),
  check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  again: I('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>'),
  share: I('<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
  install: I('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>'),
  cards: I('<rect x="3" y="6" width="13" height="15" rx="2.5"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/>'),
  koerper: I('<circle cx="12" cy="4.6" r="2.4"/><path d="M4 9.5h16M12 9.5v6M12 15.5l-4 6M12 15.5l4 6"/>'),
  ear: I('<path d="M6 9a6 6 0 1 1 12 0c0 3-2 4.2-3 5.5S14 17 14 18.5a3 3 0 0 1-6 .3"/><path d="M9.5 9.5a2.5 2.5 0 1 1 5 0c0 1.6-1.6 2-1.6 3.5"/>'),
  choose: I('<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><path d="M14.5 17l2 2 3.5-4"/>'),
  pencil: I('<path d="M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4z"/><path d="M14 7l3 3"/>'),
  memory: I('<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/><path d="M6.7 6.7h.1M17.2 17.2h.1"/>'),
  test: I('<path d="M8 4h8M9 2h6v4H9z"/><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M8.5 12l2 2 4-4M8.5 18h7"/>'),
  list: I('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
  lock: I('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  sticker: I('<path d="M20 12V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6"/><path d="M20 12l-8 8c0-4.4 3.6-8 8-8z"/><path d="M8.5 10.5l1.2 1.2 2.6-3"/>'),
  star: I('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
  fwd: I('<path d="M9 18l6-6-6-6"/>'),
  book: I('<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/>'),
  rotL: I('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>'),
  rotR: I('<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>'),
  peel: I('<path d="M5 4h9l5 5v11H5z"/><path d="M14 4v5h5"/><path d="M9 14l2 2 4-4"/>'),
  pack: I('<path d="M6 3l1.5 1.5L9 3l1.5 1.5L12 3l1.5 1.5L15 3l1.5 1.5L18 3v18l-1.5-1.5L15 21l-1.5-1.5L12 21l-1.5-1.5L9 21l-1.5-1.5L6 21z"/><circle cx="12" cy="11" r="3"/><path d="M9 16.5h6"/>'),
  swap: I('<path d="M4 8h13M13 4l4 4-4 4"/><path d="M20 16H7M11 12l-4 4 4 4"/>'),
};
/* Flaggen der Panini-Seite (selbst gezeichnet, keine Wappen der Verbände) */
const star5 = (cx, cy, R) => Array.from({ length: 10 }, (_, k) => {
  const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * 0.4 : R;
  return `${(cx + r * Math.cos(a)).toFixed(3)},${(cy + r * Math.sin(a)).toFixed(3)}`;
}).join(' ');
const FLAG = {
  SUI: '<rect width="32" height="32" fill="#D52B1E"/><path d="M13 6h6v7h7v6h-7v7h-6v-7H6v-6h7z" fill="#fff"/>',
  FRA: '<rect width="10" height="20" fill="#002395"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ED2939"/>',
  GER: '<rect width="30" height="6" fill="#000"/><rect y="6" width="30" height="6" fill="#DD0000"/><rect y="12" width="30" height="6" fill="#FFCE00"/>',
  ESP: '<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>',
  ITA: '<rect width="10" height="20" fill="#009246"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#CE2B37"/>',
  BRA: '<rect width="30" height="21" fill="#009C3B"/><path d="M15 2.5L27.5 10.5 15 18.5 2.5 10.5z" fill="#FFDF00"/><circle cx="15" cy="10.5" r="5.2" fill="#002776"/>',
  ARG: '<rect width="30" height="20" fill="#74ACDF"/><rect y="6.67" width="30" height="6.67" fill="#fff"/><circle cx="15" cy="10" r="2.4" fill="#F6B40E"/>',
  SEN: `<rect width="10" height="20" fill="#00853F"/><rect x="10" width="10" height="20" fill="#FDEF42"/><rect x="20" width="10" height="20" fill="#E31B23"/><polygon points="${star5(15, 10.4, 3.6)}" fill="#00853F"/>`,
  ENG: '<rect width="30" height="20" fill="#fff"/><rect x="12.5" width="5" height="20" fill="#CF142B"/><rect y="7.5" width="30" height="5" fill="#CF142B"/>',
  // seit 2026-11-07 für die Frog World Cup Switzerland (Englisch-Teil), vereinfacht wie die anderen
  USA: `<rect width="30" height="16" fill="#B31942"/>${[1, 3, 5, 7, 9, 11].map(k => `<rect y="${(k * 16 / 13).toFixed(2)}" width="30" height="${(16 / 13).toFixed(2)}" fill="#fff"/>`).join('')}<rect width="12" height="8.6" fill="#0A3161"/>${[[2, 1.8], [6, 1.8], [10, 1.8], [4, 4.3], [8, 4.3], [2, 6.8], [6, 6.8], [10, 6.8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".75" fill="#fff"/>`).join('')}`,
  JPN: '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#BC002D"/>',
  NED: '<rect width="30" height="20" fill="#21468B"/><rect width="30" height="13.33" fill="#fff"/><rect width="30" height="6.67" fill="#AE1C28"/>',
  MEX: '<rect width="10" height="20" fill="#006847"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#CE1126"/><circle cx="15" cy="10" r="2.6" fill="#8C5A2B"/>',
  AUS: `<rect width="30" height="15" fill="#012169"/><path d="M0 0L15 7.5M15 0L0 7.5" stroke="#fff" stroke-width="1.6"/><path d="M0 0L15 7.5M15 0L0 7.5" stroke="#C8102E" stroke-width=".6"/><path d="M7.5 0v7.5M0 3.75h15" stroke="#fff" stroke-width="2.4"/><path d="M7.5 0v7.5M0 3.75h15" stroke="#C8102E" stroke-width="1.3"/><polygon points="${star5(7.5, 11.4, 2)}" fill="#fff"/>${[[22.5, 3], [19.5, 7], [25.5, 6.2], [22.5, 12.4]].map(([x, y]) => `<polygon points="${star5(x, y, 1.1)}" fill="#fff"/>`).join('')}`,
};
const FLAG_BOX = { SUI: '0 0 32 32', GER: '0 0 30 18', BRA: '0 0 30 21', USA: '0 0 30 16', AUS: '0 0 30 15' };
const flagHTML = code => (FLAG[code] ? `<svg class="flag" viewBox="${FLAG_BOX[code] || '0 0 30 20'}" aria-hidden="true">${FLAG[code]}</svg>` : '');
/* Lernstufe als 5 Seerosenblätter (0–5 gefüllt) */
function levelHTML(box, cls = '') {
  const b = Math.max(0, Math.min(5, box));
  return `<span class="lvl-dots ${cls} ${b >= 5 ? 'full' : ''}" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= b ? 'on' : ''}"></i>`).join('')}</span>`;
}
const LEVEL = ['neu', 'kennengelernt', 'einmal erkannt', 'erkannt – bereit zum Schreiben', 'einmal richtig geschrieben', 'sicher'];

/* ============================================================== Ton
   Stimme: MP3s aus audio/ nacheinander (Web Audio, damit auf dem iPhone nichts stockt). Geräusche: direkt erzeugt. */
const Sound = (() => {
  let ctx = null, out = null, sfxBus = null, voiceBus = null, fxBus = null;
  const bytes = new Map();
  let bufs = new Map(), src = null, queue = [], playing = false, tok = 0;
  function make() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* alt */ }
    try { ctx = new AC(); } catch (e) { ctx = null; return null; }
    bufs = new Map();
    out = ctx.createDynamicsCompressor();
    out.threshold.value = -12; out.knee.value = 10; out.ratio.value = 4; out.attack.value = 0.003; out.release.value = 0.25;
    out.connect(ctx.destination);
    voiceBus = ctx.createGain(); voiceBus.gain.value = 1; voiceBus.connect(out);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.5; sfxBus.connect(out);
    fxBus = ctx.createGain(); fxBus.gain.value = 0.8; fxBus.connect(out);
    return ctx;
  }
  function ready() {
    if (!ctx || ctx.state === 'closed') make();
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }
  function drop() { stop(); if (ctx) { try { ctx.close(); } catch (e) { /* zu */ } } ctx = null; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });
  window.addEventListener('pagehide', drop);
  ['pointerup', 'touchend', 'keydown'].forEach(ev => window.addEventListener(ev, ready, { capture: true, passive: true }));
  function fetchBytes(n) {
    if (!bytes.has(n)) bytes.set(n, fetch(`audio/${n}.mp3`).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
    return bytes.get(n);
  }
  async function buffer(n) {
    const c = ctx;
    if (!c) return null;
    if (bufs.has(n)) return bufs.get(n);
    const ab = await fetchBytes(n);
    if (!ab || c !== ctx) return null;
    try {
      const b = await new Promise((res, rej) => c.decodeAudioData(ab.slice(0), res, rej));
      if (c === ctx) bufs.set(n, b);
      return b;
    } catch (e) { return null; }
  }
  const wait = ms => new Promise(res => setTimeout(res, ms));
  function playBuf(b) {
    return new Promise(res => {
      const s = ctx.createBufferSource();
      s.buffer = b; s.connect(voiceBus);
      let done = false;
      const end = () => { if (!done) { done = true; res(); } };
      s.onended = end; src = s;
      const t0 = ctx.currentTime, c = ctx;
      s.start();
      setTimeout(end, b.duration * 1000 + 500);
      setTimeout(() => { if (c === ctx && c.currentTime === t0) drop(); }, 800);   // iOS nach dem Hintergrund
    });
  }
  function stop() { tok++; queue = []; playing = false; if (src) { try { src.stop(); } catch (e) { /* fertig */ } src = null; } }
  /* Zeilen nacheinander; append = hinten anhängen; {pause: ms} = kleine Pause */
  function say(names, append = false) {
    if (!append) stop();
    queue.push(...[].concat(names).filter(Boolean));
    if (!playing) pump();
  }
  async function pump() {
    if (!ready()) { queue = []; return; }
    playing = true;
    const my = tok;
    while (queue.length && my === tok) {
      const item = queue.shift();
      if (typeof item === 'object') { await wait(item.pause); continue; }
      const b = await buffer(item);
      if (my !== tok) return;
      if (!b) continue;
      await playBuf(b);
      if (my !== tok) return;
      await wait(40);
    }
    if (my === tok) { playing = false; src = null; }
  }
  const preload = names => names.forEach(n => typeof n === 'string' && fetchBytes(n));
  const busy = () => playing;
  const note = m => 440 * Math.pow(2, (m - 69) / 12);
  function env(g, t, a, peak, decay) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + decay);
  }
  function osc(type, f, t, dur, peak, dest, a = 0.004) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); env(g, t, a, peak, dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + a + dur + 0.05);
  }
  const marimba = (f, t, v = 1) => { osc('sine', f, t, 0.55, 0.3 * v, sfxBus); osc('sine', f * 3.93, t, 0.1, 0.06 * v, sfxBus, 0.002); };
  const bell = (f, t, v = 1) => { osc('sine', f, t, 1.2, 0.14 * v, sfxBus); osc('sine', f * 2.76, t, 0.55, 0.05 * v, sfxBus); };
  const PENTA = [0, 2, 4, 7, 9], step = i => 72 + 12 * Math.floor(i / 5) + PENTA[i % 5];
  const on = () => S.settings.sounds && ready();
  const sfx = {
    tap() {
      if (!on()) return;
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(1300, t); o.frequency.exponentialRampToValueAtTime(620, t + 0.045);
      env(g, t, 0.002, 0.1, 0.055); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.12);
    },
    right(streak) { if (!on()) return; const t = ctx.currentTime + 0.01, i = Math.min(Math.max(streak - 1, 0), 9); marimba(note(step(i)), t); marimba(note(step(i + 2)), t + 0.085, 0.9); },
    wrong() {
      if (!on()) return;
      const t = ctx.currentTime + 0.01;
      [[55, 0], [52, 0.15]].forEach(([m, dt]) => {
        const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = note(m); f.type = 'lowpass'; f.frequency.value = 900;
        env(g, t + dt, 0.012, 0.22, 0.34); o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t + dt); o.stop(t + dt + 0.5);
      });
    },
    done() { if (!on()) return; const t = ctx.currentTime + 0.05, seq = [72, 76, 79, 84, 88]; seq.forEach((m, i) => marimba(note(m), t + i * 0.11, 0.85)); bell(note(100), t + 0.55, 0.8); },
    sparkle() { if (!on()) return; const t = ctx.currentTime + 0.02; [84, 88, 91, 96, 100].forEach((m, i) => bell(note(m), t + i * 0.065, 0.55)); },
    flip() { if (!on()) return; const t = ctx.currentTime; osc('triangle', 520, t, 0.08, 0.08, sfxBus); osc('triangle', 780, t + 0.05, 0.08, 0.06, sfxBus); },
    /* Sticker: kurzes »Quak-Hüpfen« nach oben, dann Glitzern */
    sticker() {
      if (!on()) return;
      const t = ctx.currentTime + 0.02, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.16);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
      env(g, t, 0.01, 0.12, 0.18); o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.3);
      [88, 91, 96, 100, 103].forEach((m, i) => bell(note(m), t + 0.22 + i * 0.07, 0.5));
    },
    /* Päckchen aufreissen: kurzes Rauschen, das tiefer wird */
    tear() {
      if (!on()) return;
      const t = ctx.currentTime + 0.01, len = 0.32, b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.random());
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + len);
      env(g, t, 0.01, 0.5, len); s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + len + 0.05);
    },
    /* Gold-Sticker: kleine Fanfare */
    gold() {
      if (!on()) return;
      const t = ctx.currentTime + 0.02;
      [67, 72, 76, 79].forEach((m, i) => { marimba(note(m), t + i * 0.09, 0.9); osc('triangle', note(m), t + i * 0.09, 0.25, 0.05, sfxBus); });
      [84, 88, 91, 96].forEach(m => bell(note(m), t + 0.4, 0.45));
      [100, 103, 108].forEach((m, i) => bell(note(m), t + 0.7 + i * 0.08, 0.4));
    },
    /* Diamant-Sticker (seit 2026-11-15): Trommelwirbel-Auftakt, längere Fanfare, dann ein funkelnder Glockenregen */
    diamant() {
      if (!on()) return;
      const t = ctx.currentTime + 0.02;
      [55, 55, 55, 55, 55, 55].forEach((m, i) => marimba(note(m), t + i * 0.05, 0.35));
      [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => { marimba(note(m), t + 0.32 + i * 0.08, 0.9); osc('triangle', note(m), t + 0.32 + i * 0.08, 0.3, 0.05, sfxBus); });
      [84, 88, 91, 96].forEach(m => bell(note(m), t + 0.95, 0.5));
      [103, 100, 108, 105, 110, 107, 112].forEach((m, i) => bell(note(m), t + 1.25 + i * 0.07, 0.32));
    },
  };
  /* Geräusch aus audio/ (Sammelbuch: Blättern, Kleben): sofort, neben der Stimme, ohne ihre Warteschlange anzufassen */
  async function fx(n) {
    if (!S.settings.sounds || !ready()) return;
    const b = await buffer(n);
    if (!b || !ctx) return;
    const s = ctx.createBufferSource();
    s.buffer = b; s.connect(fxBus); s.start();
  }
  /* Für das Kaktus-Album (kaktus.js): eigener Klangerzeuger im Bus der Geräusche; null, wenn die Klänge aus sind */
  const bus = () => (S.settings.sounds && ready() ? { ctx, out: fxBus } : null);
  return { say, stop, preload, sfx, ready, busy, fx, bus };
})();
const sfx = Sound.sfx;
const voiceOn = () => S.settings.voice;
/* Léo spricht (Lob, Hilfe) nur, wenn eingeschaltet; Wörter selbst immer, wenn man sie antippt */
function leo(names, append) { if (voiceOn()) Sound.say(names, append); }
const rnd = n => 1 + Math.floor(Math.random() * n);
const pad2 = n => String(n).padStart(2, '0');
const line = { hallo: () => FP(`hallo_${pad2(rnd(3))}`), lob: () => FP(`lob_${pad2(rnd(12))}`), fast: () => FP(`fast_${pad2(rnd(4))}`), fertig: () => FP(`fertig_${pad2(rnd(3))}`), los: () => FP(`los_${pad2(rnd(2))}`) };
function sayWord(id, slow) { Sound.say(slow ? `${id}_slow` : id); }
/* Buchstabieren: die Buchstabennamen der Sprache nacheinander (é = »e accent aigu«), zwischen Wörtern eine Pause */
function spell(id) {
  const parts = [];
  L.norm(WORD[id].antworten[0]).split('').forEach(c => {
    if (/[a-z]/.test(c)) parts.push(`${F.buchstabe}${c}`, { pause: 120 });
    else if (F.zeichen[c]) parts.push(`${F.buchstabe}${F.zeichen[c]}`, { pause: 160 });
    else if (c === ' ' || c === '/') parts.push({ pause: 450 });
  });
  Sound.say(parts);
}

/* ================================================================ Bildschirm */
const app = document.getElementById('app');
const sheetRoot = document.getElementById('sheet-root');
const fxRoot = document.getElementById('fx');
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let view = { name: 'home' };
let Q = null;           // laufende Übung
let timer = null;
let reloadPending = false;

function nav(name, params = {}, push = true) {
  closeSheet(true);
  clearTimeout(timer);
  const from = view.name;
  if (['task', 'memory', 'montre'].includes(from) && !['task', 'result', 'memory', 'montre'].includes(name)) { Q = null; Sound.stop(); }
  if (from === 'buch') buchAufraeumen();
  if (KJ && from === 'kjlauf' && name !== 'kjlauf') { KJ.verlassen(); Sound.stop(); }
  view = Object.assign({ name }, params);
  if (push) { try { history.pushState({ name }, ''); } catch (e) { /* file:// */ } }
  render();
  window.scrollTo(0, 0);
  if (from === 'karten' && name !== 'karten') stickerToast();      // in den Lernkarten verdiente Sticker zeigen
  if (name === 'home' && reloadPending) location.reload();
}
window.addEventListener('popstate', e => {
  const s = e.state || { name: 'home' };
  if (PK) { PK = null; packRoot.classList.remove('open'); packRoot.innerHTML = ''; }
  if (KAK) KAK.packZu();
  if (KJ) KJ.zu();
  clearTimeout(timer);
  const from = view.name;
  if (['task', 'memory', 'montre', 'result'].includes(from)) { Q = null; Sound.stop(); }
  if (from === 'buch') buchAufraeumen();
  if (KJ && from === 'kjlauf') { KJ.verlassen(); Sound.stop(); }
  view = ['album', 'karten', 'buch', 'start', 'kjqg', 'kjraum'].includes(s.name) ? { name: s.name } : { name: 'home' };
  closeSheet(true);
  render();
  if (from === 'karten' && view.name !== 'karten') stickerToast();
});
function render() {
  document.body.dataset.view = view.name;
  document.body.dataset.sprache = view.name === 'start' ? '' : F.code;
  const R = { start: startHTML, home: homeHTML, album: albumHTML, karten: kartenHTML, result: () => resultHTML(view.res), memory: memoryHTML, montre: montreHTML };
  if (view.name.startsWith('kj')) { if (F.code === 'fr' && kj().render(view.name)) return; view = { name: 'home' }; document.body.dataset.view = 'home'; }
  if (view.name === 'task') { app.innerHTML = taskShellHTML(); showTask(); return; }
  if (view.name === 'buch') { app.innerHTML = buchHTML(); buchZeigen(); return; }
  if (view.name === 'album' && F.code === 'en') { app.innerHTML = heftHTML(); heftZeigen(); return; }   // Englisch: Panini-Heft
  const kaAlbum = view.name === 'album' && isKaktus(albumPage());     // Unité 3: Les Cactus Rigolos (kaktus.js)
  document.body.classList.toggle('ka-an', kaAlbum);
  if (kaAlbum) {
    const n = albumPage(), p = pk(n);
    app.innerHTML = kak().albumHTML(n, albumTabsHTML(n)); kak().albumZeigen(true);
    if (!p.albumGesehen) { p.albumGesehen = true; save(); leo(FP('kaktus_album')); }
    return;
  }
  if (KAK && !KAK.packOffen()) KAK.kippen(false);
  app.innerHTML = R[view.name]();
  if (view.name === 'karten') afterKarte();
  if (view.name === 'montre') montreZeigen();
  if (view.name === 'album') {                                       // »Neu« gilt, bis man die Seite gesehen hat
    const n = albumPage();
    if (S.neu.some(id => STICKER[id].unit === n)) { S.neu = S.neu.filter(id => STICKER[id].unit !== n); S.albumSeen = true; save(); }
  }
}

/* ------------------------------------------------------------- Sticker
   Jede Unité hat eine Albumseite (Listen.csv → Album): »leo« = Léo-Sticker der Reihe nach (Unité 1),
   »panini« = Päckchen mit Seltenheit, Doppelten und Tauschen (Unité 2; Regeln in lernen.js → Panini-Seite). */
const allPoints = () => L.points(D.woerter, S.w);
const unitWords = n => D.woerter.filter(w => w.unit === n);
const unitPoints = n => L.points(unitWords(n), S.w);
const unitStickers = (n, art) => D.stickers.filter(s => s.unit === n && (!art || s.art === art));
const isPanini = n => !!UNIT[n] && ['panini', 'kaktus'].includes(UNIT[n].album);      // Seite mit Päckchen (Frosch-WM, Cactus Rigolos)
const isKaktus = n => !!UNIT[n] && UNIT[n].album === 'kaktus';                        // Unité 3: selbst einkleben (S.klebt), kaktus.js
const allSafe = ws => ws.length > 0 && sicher(ws) === ws.length;
let NUM = {};                                                       // Nummer im Album wie bei Panini (je Seite 1 …), setSprache
/* Päckchen einer Unité: pts = aus Päckchen-Punkten verdiente Päckchen, ans = Punkte für richtige Antworten, lp = höchster
   Stand der Lernpunkte, bonus = Bedingungen schon erfüllt, special = Pochette spéciale (0 nein, 1 verdient, 2 geöffnet),
   opened = geöffnete Päckchen. v 2 (2026-10-26): Päckchen-Punkte statt Lernpunkte – beim Übergang beginnt ans so, dass das
   nächste Päckchen nach PER_PACK weiteren Punkten kommt (nichts geht verloren, nichts gibt es doppelt). */
const PK_START = { pts: 0, special: 0, opened: 0, ans: 0, lp: 0 };
const pk = n => {
  const p = S.pk[n] || (S.pk[n] = {});                  // immer dasselbe Objekt (nicht kopieren: sonst gehen Änderungen verloren)
  Object.keys(PK_START).forEach(k => { if (typeof p[k] !== 'number') p[k] = PK_START[k]; });
  if (!Array.isArray(p.bonus)) p.bonus = [];
  if (p.v !== 2) { p.lp = unitPoints(n); p.ans = Math.max(0, p.pts * L.PER_PACK - p.lp); p.v = 2; }
  return p;
};
/* Päckchen-Punkte (lernen.js → Panini-Seite): richtige Antworten + höchster Stand der Lernpunkte */
const packPoints = n => { const p = pk(n); p.lp = Math.max(p.lp, unitPoints(n)); return p.lp + p.ans; };
/* Eine richtige Antwort (1. Versuch) zu diesem Wort: 1 Päckchen-Punkt, wenn seine Unité eine Panini-Seite hat */
function answerPoint(id) { const n = WORD[id] && WORD[id].unit; if (isPanini(n)) pk(n).ans++; }
const packsPending = n => { const p = pk(n); return p.pts + p.bonus.length + (p.special ? 1 : 0) - p.opened; };
/* Welches Päckchen kommt als nächstes? Die Pochette spéciale immer zuletzt (Belohnung für «alle sicher», 5 zufällige Sticker) */
function nextPackKind(n) {
  const p = pk(n), normal = p.pts + p.bonus.length - (p.opened - (p.special === 2 ? 1 : 0));
  return normal > 0 ? 'normal' : p.special === 1 ? 'special' : null;
}
const pageFull = n => unitStickers(n).every(s => (F.code === 'en' || isKaktus(n) ? S.klebt : S.stickers).includes(s.id));   // Englisch und Kaktus: eingeklebt
const pageDups = n => L.dupCount(S.dup, unitStickers(n).map(s => s.id));
const BONUS = ['runde1', 'test100', 'serie10', 'memory9'];
/* Neu Verdientes eintragen. ctx: { unit, runde1, test100, serie10, memory9 } aus der eben beendeten Übung.
   Ergebnis: { stickers: neue Léo-Sticker, packs: neue Päckchen ('punkte', eine Bedingung oder 'special') } */
function checkStickers(ctx = {}) {
  const res = { stickers: [], packs: [] };
  ACTIVE.forEach(u => {
    const n = u.n, pts = unitPoints(n);
    if (!isPanini(n)) {
      const neu = L.stickersEarned(unitStickers(n), S.stickers, pts);
      unitStickers(n, 'glitzer').filter(s => !S.stickers.includes(s.id)).forEach(s => {
        const b = s.bedingung;
        if (b.startsWith('liste:') ? allSafe(listWords([b.slice(6)])) : ctx.unit === n && ctx[b]) neu.push(s.id);
      });
      res.stickers.push(...neu);
      return;
    }
    const p = pk(n), earned = L.packsFromPoints(packPoints(n));
    for (; p.pts < earned; p.pts++) res.packs.push('punkte');
    BONUS.forEach(b => { if (ctx.unit === n && ctx[b] && !p.bonus.includes(b)) { p.bonus.push(b); res.packs.push(b); } });
    u.lists.filter(l => l.aktiv).forEach(l => {
      const b = `liste:${l.id}`;
      if (!p.bonus.includes(b) && allSafe(listWords([l.id]))) { p.bonus.push(b); res.packs.push(b); }
    });
    if (!p.special && allSafe(unitWords(n))) { p.special = 1; res.packs.push('special'); }
  });
  if (res.stickers.length) { S.stickers.push(...res.stickers); S.neu.push(...res.stickers); }
  if (res.stickers.length || res.packs.length) save();
  return res;
}
const BEDINGUNG = { runde1: 'Die erste Runde mit Léo', test100: 'Wörtlitest ohne Fehler (ab 10 Wörtern)', serie10: '10 richtig hintereinander',
  memory9: 'Memory in höchstens 9 Zügen' };
function bedingungText(b) {
  if (b === 'runde1') return `Die erste Runde mit ${F.name}`;
  if (b.startsWith('liste:')) {
    const l = D.listen.find(x => x.id === b.slice(6));
    return l ? `Alle Wörter von ${l.titel} ${l.teil} sicher` : '';
  }
  return BEDINGUNG[b] || '';
}
/* Wofür gab es das Päckchen? */
const packWhy = k => (k === 'punkte' ? `${L.PER_PACK} Punkte` : k === 'special' ? `Alle Wörter sicher – ${F.pack.spezial}!` : `Bonus: ${bedingungText(k)}`);
/* Nächster Sticker / nächstes Päckchen der Unité n: { text, pct, act } */
function nextInfo(n = S.unit) {
  const plural = k => `${k} ${k === 1 ? 'Lernpunkt' : 'Lernpunkte'}`;
  if (isPanini(n)) {
    const open = packsPending(n);
    if (open > 0) return { text: open === 1 ? 'Ein Päckchen zum Öffnen!' : `${open} Päckchen zum Öffnen!`, pct: 100, act: 'open-pack', icon: 'pack' };
    if (pageFull(n)) return { text: 'Album-Seite voll!', pct: 100, icon: 'pack' };
    const left = L.toNextPack(packPoints(n), pk(n).pts);
    return { text: `Nächstes Päckchen: noch ${left} ${left === 1 ? 'Punkt' : 'Punkte'}`, pct: Math.round(100 * (L.PER_PACK - Math.min(left, L.PER_PACK)) / L.PER_PACK), icon: 'pack' };
  }
  const left = L.toNextSticker(unitStickers(n), S.stickers, unitPoints(n));
  return left == null ? { text: 'Alle normalen Sticker gesammelt!', pct: 100, icon: 'sticker' }
    : { text: `Nächster Sticker: noch ${plural(left)}`, pct: Math.round(100 * (L.PER_STICKER - left) / L.PER_STICKER), icon: 'sticker' };
}
/* Der Knopf »Nächster Sticker …« (Startseite, Ergebnis, Album). static = im Album ohne Klick, ausser es gibt ein Päckchen */
function nextStkHTML(cls = '', n = S.unit) {
  const i = nextInfo(n), tag = cls.includes('static') && !i.act ? 'div' : 'button';
  return `<${tag} class="next-stk ${cls} ${i.act ? 'has-pack' : ''}" ${tag === 'button' ? `data-act="${i.act || 'album'}" data-unit="${n}"` : ''}><span class="next-stk-t">${ICON[i.icon]}${i.text}</span><span class="progress small"><i style="width:${i.pct}%"></i></span></${tag}>`;
}
/* Sticker im Rahmen; Glitzer-Sticker bekommen einen wandernden Lichtstreifen (style.css, Maske = das Bild selbst) */
const stickerImg = (id, cls = '') => `<span class="stk-wrap ${STICKER[id].art === 'glitzer' ? 'glitzer' : ''} ${cls}" style="--m:url(${img(id)})"><img class="stk" src="${img(id)}" alt="${esc(STICKER[id].de)}"></span>`;
const newStickersHTML = ids => `<div class="new-stk">${ids.slice(0, 4).map((id, i) => `<button class="new-stk-i ${STICKER[id].art === 'glitzer' ? 'glitzer' : ''}" data-act="sticker" data-id="${id}" style="--i:${i}">
  ${stickerImg(id)}<span class="stk-t" lang="${F.lang}">${esc(STICKER[id].titel)}</span></button>`).join('')}</div>`;
/* Panini-Karte: Bild mit Band (Flagge, Kürzel, Aufschrift, Nummer); glitzer/gold/diamant mit Folien-Effekt (style.css) */
const famVon = s => (isKaktus(s.unit) && (D.familien || []).find(f => f.id === s.team)) || null;
const teamColors = s => { const f = famVon(s); if (f) return `--t1:${f.f1};--t2:${f.f2}`; const t = TEAM[s.team]; return t ? `--t1:${t.farben[0]};--t2:${t.farben[1] || t.farben[0]}` : s.art === 'diamant' ? DIAMANT_FARBEN : '--t1:#2D781B;--t2:#FFC83A'; };
const cardHTML = (id, cls = '') => {
  const s = STICKER[id];
  if (isKaktus(s.unit)) return kak().karteHTML(id, cls);
  return `<span class="pcard ${s.art} ${s.format} ${cls}" style="${teamColors(s)}"><img src="${img(id)}" alt="${esc(s.de)}" loading="lazy">
    ${['Capitaine', 'Captain'].includes(s.rolle) ? '<svg class="pc-capt" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#FFD23A" stroke="#fff" stroke-width="2"/><text x="12" y="16.6" text-anchor="middle" font-size="14" font-weight="900" fill="#1F2A44">C</text></svg>' : ''}<span class="pc-band">${s.team ? flagHTML(s.team) : `<b class="pc-wm">${s.art === 'diamant' ? '◆' : '★'}</b>`}<span lang="${F.lang}">${esc(s.kurz)}</span><i>${NUM[id]}</i></span></span>`;
};
/* Ein Päckchen als Bild (CSS): klein auf dem Ergebnis-Bildschirm, gross zum Aufreissen */
const pochetteHTML = (kind = 'normal', cls = '', n = 0) => (isKaktus(n)
  ? `<span class="pochette kaktus ${kind === 'special' ? 'special' : ''} ${cls}"><span class="poch-top"></span>
  <span class="poch-body"><img src="${img('k3_pochette')}" alt=""><b lang="fr">Les Cactus<br>Rigolos</b><small>${kind === 'special' ? 'Pochette spéciale' : `Pochette · ${L.PACK_SIZE} stickers`}</small></span></span>`
  : `<span class="pochette ${kind === 'special' ? 'special' : ''} ${F.code} ${cls}"><span class="poch-top"></span>
  <span class="poch-body"><img src="${img(F.pack.bild)}" alt=""><b lang="${F.lang}">${F.pack.titel}</b><small>${kind === 'special' ? F.pack.spezial : F.pack.normal(L.PACK_SIZE)}</small></span></span>`);
/* Ausserhalb einer Runde Verdientes (Lernkarten, Memory): kurz als Blatt zeigen */
function stickerToast() {
  const r = checkStickers();
  if (!r.stickers.length && !r.packs.length) return;
  if (view.name === 'home') render();                              // Zähler im Album-Knopf
  setTimeout(() => { openSheet('sticker-neu', rewardSheetHTML(r)); celebrate(r); }, 250);
}
function rewardSheetHTML(r, head) {
  const t = r.packs.length ? (r.packs.length === 1 ? 'Neues Päckchen!' : `${r.packs.length} neue Päckchen!`) : r.stickers.length === 1 ? 'Neuer Sticker!' : `${r.stickers.length} neue Sticker!`;
  return `<div class="sheet-head"><h2>${head || t}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Schliessen">${ICON.close}</button></div>
    <div class="sheet-body center">${r.stickers.length ? newStickersHTML(r.stickers) : ''}${r.packs.length ? packsGotHTML(r.packs) : ''}
    ${r.packs.length ? '' : `<div class="confirm-actions"><button class="btn primary" data-act="album">${ICON.sticker}<span>Zum Album</span></button></div>`}</div>`;
}
/* Neue Päckchen: Bild, wofür, Knopf zum Öffnen */
const packsGotHTML = packs => `<div class="pack-row">${packs.slice(0, 4).map((k, i) => `<span class="pack-got" style="--i:${i}">${pochetteHTML(k, 'mini', paniniUnit())}</span>`).join('')}</div>
  <p class="pack-why">${[...new Set(packs.map(packWhy))].map(esc).join(' · ')}</p>
  <button class="btn primary big" data-act="open-pack" data-unit="${paniniUnit()}">${ICON.pack}<span><b>Jetzt öffnen</b></span></button>`;
const paniniUnit = () => (isPanini(S.unit) ? S.unit : (ACTIVE.find(u => isPanini(u.n)) || { n: S.unit }).n);
function celebrate(r) {
  if (r.stickers.length) return celebrateSticker(r.stickers);
  if (!r.packs.length) return;
  sfx.sticker();
  leo([{ pause: 200 }, r.packs.includes('special') ? FP('champion') : r.packs.includes('punkte') ? FP('pochette') : FP('pochette_bonus')], true);
}
function celebrateSticker(ids) {
  sfx.sticker();
  leo([{ pause: 200 }, ids.some(id => STICKER[id].art === 'glitzer') ? FP('sticker_glitzer') : FP('sticker')], true);
}

/* ------------------------------------------------- Päckchen öffnen (Panini)
   Ein Overlay über allem: zuerst das Päckchen (antippen = aufreissen), dann die Sticker verdeckt; jeder wird mit Antippen
   umgedreht – seltene glitzern, Gold gibt eine Fanfare. Gezogen und eingeklebt wird beim Aufreissen (dann ist es gespeichert). */
const packRoot = document.getElementById('pack-root');
let PK = null;                       // { n, kind, got: [{id, neu}], shown: Set, torn }
function openPack(n) {
  if (!isPanini(n) || !nextPackKind(n)) return;
  closeSheet(true);
  if (isKaktus(n)) { sfx.tap(); kak().packOeffnen(n); return; }     // Unité 3: eigenes Päckchen (kaktus.js)
  PK = { n, kind: nextPackKind(n), got: [], shown: new Set(), torn: false };
  renderPack();
  requestAnimationFrame(() => packRoot.classList.add('open'));
  sfx.tap();
}
function tearPack() {
  if (!PK || PK.torn) return;
  const n = PK.n, p = pk(n), cards = unitStickers(n);
  const ids = L.drawPack(cards);                  // auch die Pochette spéciale (seit 2026-11-07 nicht mehr alle fehlenden)
  PK.got = L.stick({ have: S.stickers, dup: S.dup }, ids);
  PK.got.filter(g => g.neu).forEach(g => S.neu.push(g.id));
  p.opened++;
  if (PK.kind === 'special') p.special = 2;
  save();
  PK.torn = true;
  ids.forEach(id => { new Image().src = img(id); });
  Sound.preload(ids);
  sfx.tear();
  const el = packRoot.querySelector('.pack-stage');
  if (el && !reduced()) { el.classList.add('tearing'); setTimeout(renderPack, 650); } else renderPack();
}
function flipCard(i) {
  if (!PK || !PK.torn || PK.shown.has(i)) return;
  PK.shown.add(i);
  const g = PK.got[i], s = STICKER[g.id], el = packRoot.querySelector(`.pk-card[data-i="${i}"]`);
  if (el) el.classList.add('flipped');
  const lines = [];
  if (s.art === 'diamant') { sfx.diamant(); if (!reduced()) { confetti(120); if (el) burst(el, 24); } if (g.neu && voiceOn()) lines.push(FP('diamant'), { pause: 150 }); }
  else if (s.art === 'gold') { sfx.gold(); if (!reduced()) confetti(60); if (g.neu && voiceOn()) lines.push(FP('or'), { pause: 150 }); }
  else if (s.art === 'glitzer') { sfx.sparkle(); if (el && !reduced()) burst(el, 14); if (g.neu && voiceOn()) lines.push(FP('rare'), { pause: 150 }); }
  else sfx.flip();
  Sound.say(lines.concat([g.id]));
  if (PK.shown.size === PK.got.length) setTimeout(() => { if (PK) { const a = packRoot.querySelector('.pack-after'); if (a) a.innerHTML = packAfterHTML(); } }, 500);
}
function flipAll() { if (PK) PK.got.forEach((g, i) => { if (!PK.shown.has(i)) { PK.shown.add(i); } }); renderPack(); }
function packAfterHTML() {
  if (!PK || PK.shown.size < PK.got.length) return PK && PK.got.length > L.PACK_SIZE ? `<button class="btn" data-act="pack-all">Alle umdrehen</button>` : '<p class="pack-hint">Tippe die Sticker an, um sie umzudrehen!</p>';
  const neu = PK.got.filter(g => g.neu).length, dup = PK.got.length - neu, more = packsPending(PK.n);
  return `<p class="pack-sum">${neu ? `<b>${neu} neu</b>` : 'Nichts Neues'}${dup ? ` · ${dup} doppelt` : ''}${dup ? ' – Doppelte kannst du im Album tauschen.' : ''}</p>
    <div class="confirm-actions">${more ? `<button class="btn primary" data-act="open-pack" data-unit="${PK.n}">${ICON.pack}<span>Nächstes Päckchen (${more})</span></button>` : ''}
    <button class="btn ${more ? '' : 'primary'}" data-act="pack-album">${ICON.sticker}<span>Ins Album</span></button></div>`;
}
function renderPack() {
  if (!PK) { packRoot.innerHTML = ''; return; }
  const stage = !PK.torn
    ? `<button class="pack-stage" data-act="pack-tear" aria-label="Päckchen aufreissen">${pochetteHTML(PK.kind, 'big')}</button><p class="pack-hint">Tippe aufs Päckchen, um es aufzureissen!</p>`
    : `<div class="pk-cards n${PK.got.length <= L.PACK_SIZE ? L.PACK_SIZE : 'x'} ${PK.got.some(g => STICKER[g.id].format === 'quer') ? 'has-quer' : ''}">${PK.got.map((g, i) => {
        const s = STICKER[g.id], open = PK.shown.has(i);
        return `<button class="pk-card ${s.art} ${s.format} ${open ? 'flipped' : ''}" data-act="pack-flip" data-i="${i}" style="--i:${i}" aria-label="${open ? esc(s.titel) : 'Sticker umdrehen'}">
          <span class="pk-in"><span class="pk-back"><img src="icons/icon-192.png" alt=""></span>
          <span class="pk-front">${cardHTML(g.id)}<span class="pk-tags">${g.neu ? '<em class="t-neu">Neu</em>' : '<em class="t-dup">Doppelt</em>'}${RAR_TAG[s.art] ? `<em class="t-${s.art}">${RAR_TAG[s.art]}</em>` : ''}</span></span></span>
          <span class="pk-name" lang="${F.lang}">${esc(s.rolle ? s.titel.split(',')[0] : s.titel)}</span></button>`;   // Spieler: nur der Name (Léo sagt den ganzen Titel)
      }).join('')}</div>`;
  packRoot.innerHTML = `<div class="pack-bg"></div><div class="pack-box" role="dialog" aria-modal="true" aria-label="Päckchen">
    <button class="icon-btn pack-x" data-act="pack-close" aria-label="Schliessen">${ICON.close}</button>
    <h2 class="pack-h">${PK.kind === 'special' ? `${F.pack.spezial}!` : PK.torn ? 'Was ist drin?' : 'Ein Päckchen für dich!'}</h2>
    ${stage}<div class="pack-after">${PK.torn ? packAfterHTML() : ''}</div></div>`;
}
function closePack(then) {
  const n = PK ? PK.n : S.unit;
  PK = null;
  packRoot.classList.remove('open');
  packRoot.innerHTML = '';
  Sound.stop();
  if (then === 'album') { albumN = n; nav('album'); }
  else if (['home', 'album', 'result'].includes(view.name)) render();
  checkComplete(n);
}
/* Les Cactus Rigolos (Unité 3, seit 2026-12-05): Päckchen und Album in kaktus.js; hier die Teile der App, die es braucht */
let KAK = null;
function kak() {
  if (!KAK) KAK = window.KaktusModul({
    L, esc, img, reduced, ICON, fp: FP, save, voiceOn, nextPackKind, packsPending, pageDups, checkComplete,
    karte: id => STICKER[id], karten: n => unitStickers(n), familien: () => D.familien || [], nr: id => NUM[id], S: () => S,
    audio: () => Sound.bus(), say: x => Sound.say(x), fx: n => Sound.fx(n), viewName: () => view.name,
    ids: ids => { ids.forEach(id => { new Image().src = img(id); }); Sound.preload(ids); },
    packEinlegen(n, ids, kind) {                                    // beim Aufreissen: jetzt gehören die Karten dem Kind
      const p = pk(n), got = L.stick({ have: S.stickers, dup: S.dup }, ids);
      got.filter(g => g.neu).forEach(g => S.neu.push(g.id));
      p.opened++;
      if (kind === 'special') p.special = 2;
      save();
      return got;
    },
    packZuNach() { if (['home', 'album', 'result'].includes(view.name)) render(); },
    zumAlbum(n) { albumN = n; nav('album'); },
    zeigeKarte(id) { openSheet('sticker', stickerSheetHTML(id)); Sound.say(id); },
  });
  return KAK;
}
/* Konjugieren (seit 2026-12-13): être, avoir und die -er-Verben; Regeln in konj.js, Bildschirme in konjugieren.js */
let KJ = null;
function kj() {
  if (!KJ) KJ = window.KonjModul({
    z: () => S.konj, save, nav, render, sfx, reduced, esc, settings: () => S.settings, view: () => view.name,
    bus: () => Sound.bus(), say: x => Sound.say(x), leo: x => leo(x), stopp: () => Sound.stop(), preload: x => Sound.preload(x),
  });
  return KJ;
}
/* Seite voll: einmal feiern */
function checkComplete(n) {
  if (!isPanini(n) || !pageFull(n) || pk(n).complete) return;
  pk(n).complete = true; save();
  setTimeout(() => { leo(FP(isKaktus(n) ? 'kaktus_complet' : 'coupe_complete'), true); sfx.gold(); if (!reduced()) confetti(80); }, 500);
}

/* ------------------------------------------------------ Tauschen bei Léo */
function tradeHTML(n, gotId) {
  const cards = unitStickers(n), ids = cards.map(s => s.id), dups = pageDups(n);
  const missing = cards.filter(s => !S.stickers.includes(s.id));
  const dupList = Object.entries(S.dup).filter(([id, k]) => ids.includes(id) && k > 0).sort((a, b) => NUM[a[0]] - NUM[b[0]]);
  const RAR = { normal: '', glitzer: '★ ', gold: '★★ ', diamant: '★★★ ', selten: '★ ', legendaer: '★★ ', mystisch: '★★★ ' };
  const preise = ['normal', 'glitzer', 'gold', 'diamant', 'selten', 'legendaer', 'mystisch'].filter(a => a === 'normal' || cards.some(s => s.art === a))
    .map(a => `${a === 'normal' ? 'normal' : RAR_TAG[a]} ${L.TRADE[a]}`).join(', ');
  return `<div class="sheet-head"><h2>Tauschen bei ${F.name}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Schliessen">${ICON.close}</button></div>
  <div class="sheet-body tausch">
    ${gotId ? `<div class="tausch-got">${cardHTML(gotId, 'big')}<p><b>${F.code === 'en' ? 'Eingetauscht! Er liegt jetzt im Stapel zum Einkleben.' : isKaktus(n) ? 'Eingetauscht! Er liegt jetzt in der Ablage zum Einkleben.' : 'Eingetauscht und eingeklebt!'}</b></p></div>` : ''}
    <p class="tausch-info">Du hast <b>${dups} ${dups === 1 ? 'Doppelten' : 'Doppelte'}</b>. ${missing.length ? `Wähle einen Sticker, der dir fehlt. Preis: ${preise} Doppelte.` : 'Dir fehlt kein Sticker mehr!'}</p>
    ${missing.length ? `<div class="tausch-grid">${missing.map(s => {
      const cost = L.tradeCost(s), ok = dups >= cost;
      return `<button class="tausch-i ${s.art} ${ok ? '' : 'zu-teuer'}" data-act="trade" data-id="${s.id}" style="${teamColors(s)}">
        <span class="ti-num">${NUM[s.id]}</span><span class="ti-team">${famVon(s) ? esc(famVon(s).titel.replace(/^Les /, '')) : `${s.team ? flagHTML(s.team) : ''}${s.team || 'WM'}`}</span>
        <span class="ti-kurz" lang="${F.lang}">${esc(s.kurz)}</span><span class="ti-cost">${RAR[s.art]}${cost} Doppelte</span></button>`;
    }).join('')}</div>` : ''}
    <h3 class="tausch-h">Deine Doppelten</h3>
    ${dupList.length ? `<div class="dup-list">${dupList.map(([id, k]) => `<button class="dup-i" data-act="sticker" data-id="${id}">${cardHTML(id, 'mini')}<b>×${k}</b></button>`).join('')}</div>` : '<p class="set-note">Noch keine Doppelten. Die bekommst du in den Päckchen.</p>'}
  </div>`;
}
function doTrade(id, btn) {
  const n = STICKER[id].unit, s = STICKER[id];
  if (!L.trade({ have: S.stickers, dup: S.dup }, s, unitStickers(n).map(x => x.id))) {
    nope(btn);
    const info = document.querySelector('.tausch-info');
    if (info) info.innerHTML = `Für <b lang="${F.lang}">${esc(s.kurz)}</b> brauchst du ${L.tradeCost(s)} Doppelte – du hast ${pageDups(n)}. Öffne weitere Päckchen!`;
    return;
  }
  S.neu.push(id); save();
  sfx.sticker();
  leo(FP(isKaktus(n) ? 'kaktus_echange_ok' : 'echange_ok'));
  Sound.say(id, true);
  openSheet('tausch', tradeHTML(n, id));
  if (view.name === 'album' && isKaktus(n)) kak().albumZeigen();
  else if (view.name === 'album') { const y = window.scrollY; render(); window.scrollTo(0, y); }
  checkComplete(n);
}

/* ---------------------------------------------- Startseite: Französisch oder Englisch? (seit 2026-11-07)
   Kommt beim Öffnen der App; der gewählte Teil bleibt für diese Sitzung (Neuladen bleibt im Teil, sessionStorage). */
const SPRACH_KEY = 'woertlifrosch.sprache';
/* Wie weit ist man im Teil code? Direkt aus dessen Speicher, ohne ihn zu laden */
function standVon(code) {
  const sp = SPRACHEN[code], d = window[sp.daten];
  let st = null;
  try { st = JSON.parse(localStorage.getItem(sp.key)); } catch (e) { /* privates Fenster o. Ä. */ }
  const w = (st && st.w) || {}, aktiv = new Set(d.listen.filter(l => l.aktiv).map(l => l.id));
  const ws = d.woerter.filter(x => aktiv.has(x.liste));
  return { sicher: ws.filter(x => w[x.id] && w[x.id].box === L.MAX).length, alle: ws.length };
}
function startHTML() {
  const karte = code => {
    const sp = SPRACHEN[code], k = standVon(code);
    return `<button class="sprach-karte" data-act="sprache" data-v="${code}" style="--u:${sp.farbe}">
      <span class="sk-bild"><img src="${img(`${sp.p}_hallo`)}" alt=""></span>
      <span class="sk-t">${sp.sprache}</span><span class="sk-s">mit ${sp.name}</span>
      <span class="progress small"><i style="width:${(100 * k.sicher / Math.max(1, k.alle)).toFixed(1)}%"></i></span>
      <span class="sk-p">${k.sicher} von ${k.alle} Wörtern sicher</span></button>`;
  };
  return `<div class="screen start">
    <header class="start-kopf"><img src="icons/icon-192.png" alt=""><h1>Wörtli-Frosch</h1></header>
    <h2 class="start-frage">Willst du Französisch üben oder Englisch üben?</h2>
    <section class="sprach-wahl">${karte('fr')}${karte('en')}</section>
    <footer class="foot">6. Klasse · Französisch mit Léo, Englisch mit ${SPRACHEN.en.name} · funktioniert auch ohne Internet</footer>
  </div>`;
}
function spracheWaehlen(code) {
  setSprache(code);
  try { sessionStorage.setItem(SPRACH_KEY, F.code); } catch (e) { /* egal */ }
  nav('home');
  leo(line.hallo());
}

/* ------------------------------------------------------------------ Start */
const MODES = [
  { k: 'karten', t: 'Lernkarten', s: 'Anschauen und anhören', ic: 'cards' },
  { k: 'hoeren', t: 'Hören', s: 'Hören und Bild wählen', ic: 'ear' },
  { k: 'waehlen', t: 'Wählen', s: () => `Deutsch ↔ ${F.sprache}`, ic: 'choose' },
  { k: 'schreiben', t: 'Schreiben', s: 'Richtig schreiben', ic: 'pencil' },
  { k: 'memory', t: 'Memory', s: 'Bild und Wort finden', ic: 'memory' },
  { k: 'test', t: 'Wörtlitest', s: 'Wie in der Schule', ic: 'test' },
  { k: 'montre', t: 'Montre-moi\u00a0!', s: () => `Körperteile bei ${F.name} zeigen`, ic: 'koerper', breit: true, nur: () => montreTeile().length > 0 },
];
function sessionPreview() {
  const tasks = L.buildSession(words(), S, { length: S.settings.length, hilfe: S.settings.hilfe, round: S.round + 1 });
  const neu = tasks.filter(t => t.kind === 'karte').length;
  return `${tasks.length} Aufgaben${neu ? ` · ${neu === 1 ? '1 neues Wort' : `${neu} neue Wörter`}` : ''}`;
}
function homeHTML() {
  const u = UNIT[S.unit], ws = words(), g = sicher(ws), ang = ws.filter(w => st(w.id).box > 0).length, nm = name(), wahl = teilWahl(u);
  return `<div class="screen home">
    <header class="bar">
      <button class="brand" data-act="hello" aria-label="Wörtli-Frosch – ${F.name} sagt Hallo"><img src="${F.code === 'fr' ? 'icons/icon-192.png' : img(FP('kopf'))}" alt=""><span>Wörtli-Frosch</span></button>
      <div class="bar-right">
        <button class="pill lang-pill" data-act="sprachen" aria-label="${F.sprache} – andere Sprache wählen">${ICON.back}<span class="pill-t">Sprache</span><b>${F.code.toUpperCase()}</b></button>
        <button class="pill ${(F.code === 'en' ? stapel().length : S.neu.length) || ACTIVE.some(x => isPanini(x.n) && packsPending(x.n) > 0) ? 'has-new' : ''}" data-act="album" aria-label="Stickeralbum: ${(F.code === 'en' ? S.klebt : S.stickers).length} von ${D.stickers.length} Stickern">${ICON.sticker}<span class="pill-t">${F.code === 'en' ? 'Heft' : 'Album'}</span><b>${(F.code === 'en' ? S.klebt : S.stickers).length}/${D.stickers.length}</b></button>
        <button class="icon-btn" data-act="settings" aria-label="Einstellungen">${ICON.gear}</button>
      </div>
    </header>
    ${UNITS.length > 1 ? `<nav class="units" aria-label="Unité wählen">
      ${UNITS.map(x => { const xs = listWords(x.lists.map(l => l.id)), k = sicher(xs); return `<button class="unit-tab ${x.aktiv ? '' : 'soon'}" style="--u:${x.farbe}" data-act="unit" data-unit="${x.n}" ${x.n === S.unit && !S.tab ? 'aria-current="true"' : ''} ${x.aktiv ? '' : 'disabled'} aria-label="${x.titel}, ${esc(x.thema)}: ${x.aktiv ? `${k} von ${xs.length} Wörtern sicher` : 'kommt bald'}">
        <b>${x.titel}</b>${x.thema ? `<span>${esc(x.thema)}</span>` : ''}${x.aktiv ? `<i class="ut-bar"><i style="width:${(100 * k / Math.max(1, xs.length)).toFixed(1)}%"></i></i>` : ICON.lock}</button>`; }).join('')}${F.code === 'fr' ? `<button class="unit-tab tab-konj" style="--u:#0E4A50" data-act="kj" ${S.tab ? 'aria-current="true"' : ''} aria-label="Konjugieren: être, avoir und Verben auf -er">
        <b>Konjugieren</b><span>être, avoir, -er</span><i class="ut-bar"><i style="width:${(100 * kj().anteil()).toFixed(1)}%"></i></i></button>` : ''}
    </nav>` : ''}
    ${S.tab ? kj().homeHTML() : `
    <section class="hero" style="${unitColors(u)}">
      <button class="hero-leo" data-act="leo" aria-label="${F.name} antippen"><img src="${img(FP('hallo'))}" alt="${F.name}, der Frosch, winkt"></button>
      <div class="bubble">
        <p class="bubble-hi" lang="${F.lang}">${esc(F.hallo(nm))}</p>
        <button class="btn primary big" data-act="start-leo"><span><b>Üben mit ${F.name}</b><small>${sessionPreview()}</small></span>${ICON.next}</button>
        ${nextStkHTML()}
      </div>
    </section>
    <section class="ueben-karte" style="--u:${u.farbe}">
      <div class="unit-head">
        <h2>${u.titel} <span>${esc(u.thema)}</span></h2>
        <p class="unit-sub">${g} von ${ws.length} Wörtern sicher${ang ? ` · ${ang} angefangen` : ''}</p>
        <div class="progress" aria-hidden="true"><i style="width:${(100 * g / ws.length).toFixed(1)}%"></i></div>
        ${wahl.length ? `<div class="seg teil ${wahl.length > 3 ? 'viele' : ''}" role="radiogroup" aria-label="Wortliste">${wahl.map(([v, l]) => `<button role="radio" aria-checked="${S.teil === v}" data-act="teil" data-v="${v}">${l}</button>`).join('')}</div>` : ''}
      </div>
      <div class="modes">
        ${MODES.filter(m => !m.nur || m.nur()).map(m => `<button class="mode ${m.breit ? 'breit' : ''}" data-act="mode" data-mode="${m.k}"><span class="mode-ic">${ICON[m.ic]}</span><span class="mode-t">${m.t}</span><span class="mode-s">${typeof m.s === 'function' ? m.s() : m.s}</span></button>`).join('')}
      </div>
    </section>
    ${F.code === 'fr' ? buchKnopfHTML() : ''}`}
    <div id="install-home">${installHomeHTML()}</div>
    <footer class="foot">${F.fuss}</footer>
  </div>`;
}

/* ---- Als App auf den Startbildschirm (wie Wörtli-Panda) ---- */
const UA = navigator.userAgent;
const isIOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(UA);
const androidBrowser = /SamsungBrowser/i.test(UA) ? 'samsung' : /Firefox/i.test(UA) ? 'firefox' : 'chrome';
const standalone = () => !!navigator.standalone || ['standalone', 'fullscreen', 'minimal-ui'].some(m => window.matchMedia(`(display-mode: ${m})`).matches);
let installEvent = null;
window.addEventListener('beforeinstallprompt', e => { if (!isAndroid) return; e.preventDefault(); installEvent = e; refreshInstall(); });
window.addEventListener('appinstalled', () => { installEvent = null; S.installed = true; save(); refreshInstall(); });
const INSTALL_STEPS = {
  ios: 'Tippe auf <b>Teilen</b> (das Quadrat mit dem Pfeil) und dann auf <b>«Zum Home-Bildschirm»</b>.',
  chrome: 'Tippe oben rechts auf <b>⋮</b> und dann auf <b>«App installieren»</b> (oder «Zum Startbildschirm hinzufügen»).',
  samsung: 'Tippe unten auf <b>≡</b>, dann auf <b>«Seite hinzufügen zu»</b> und <b>«Startbildschirm»</b>.',
  firefox: 'Tippe auf <b>⋮</b> und dann auf <b>«Installieren»</b> (oder «Zum Startbildschirm hinzufügen»).',
};
const installable = () => (isIOS || isAndroid) && !standalone();
function installInner(where) {
  if (!installable()) return '';
  if (S.installed && !installEvent) return where === 'set' ? '<p class="set-note">Wörtli-Frosch ist schon installiert – öffne die App über das Symbol auf dem Startbildschirm.</p>' : '';
  const close = where === 'home' ? `<button class="icon-btn small" data-act="hint-close" aria-label="Tipp schliessen">${ICON.close}</button>` : '';
  if (isAndroid && installEvent) {
    return `<div class="tip ${where === 'home' ? 'card' : 'flat'}"><span class="tip-ic">${ICON.install}</span>
      <div class="tip-body"><p><b>Als App installieren:</b> Dann ist Wörtli-Frosch auf dem Startbildschirm und funktioniert auch ohne Internet.</p>
      <button class="btn primary" data-act="install">${ICON.install}<span>App installieren</span></button></div>${close}</div>`;
  }
  return `<div class="tip ${where === 'home' ? 'card' : 'flat'}"><span class="tip-ic">${isIOS ? ICON.share : ICON.install}</span>
    <div class="tip-body"><p><b>${where === 'home' ? 'Tipp' : 'So geht’s'}:</b> ${INSTALL_STEPS[isIOS ? 'ios' : androidBrowser]} Dann ist Wörtli-Frosch wie eine echte App da und funktioniert auch ohne Internet.</p></div>${close}</div>`;
}
const installHomeHTML = () => (S.hintClosed ? '' : installInner('home'));
function installSetHTML() { const i = installInner('set'); return i ? `<section class="set-group"><h3>Auf den ${isIOS ? 'Home-Bildschirm' : 'Startbildschirm'}</h3>${i}</section>` : ''; }
function refreshInstall() {
  const h = document.getElementById('install-home'); if (h) h.innerHTML = installHomeHTML();
  const s = document.getElementById('install-set'); if (s) s.innerHTML = installSetHTML();
}

/* --------------------------------------------------------------- Übungen
   Q.mode: { typ: 'leo' | 'drill' | 'test', drill } – Q.list: [{kind, id}] aus lernen.js */
const MODE_LINE = { hoeren: 'modus_hoeren', waehlen: 'modus_waehlen', schreiben: 'modus_schreiben', test: 'modus_test' };
function startTasks(mode, list, pool) {
  S.round++; save();
  Q = { mode, list, pool, i: 0, tries: 0, hinted: false, input: '', placed: [], streak: 0, maxStreak: 0, results: [], before: {}, locked: false, extra: 0 };
  pool.forEach(w => { Q.before[w.id] = st(w.id).box; });
  Q.ptsBefore = allPoints();
  Q.packBefore = isPanini(S.unit) ? packPoints(S.unit) : 0;
  Sound.preload([...new Set(list.map(t => t.id))].concat(['lob_01', 'lob_02', 'lob_03', 'fast_01', 'fast_02', 'loesung'].map(FP)));
  [...new Set(list.map(t => t.id))].forEach(id => { new Image().src = img(id); });
  nav('task');
  const intro = mode.typ === 'test' ? FP('modus_test') : mode.typ === 'drill' ? FP(MODE_LINE[mode.drill]) : line.los();
  leo([intro, { pause: 250 }]);
  autoSpeak(true);
}
function startLeo() { startTasks({ typ: 'leo' }, L.buildSession(words(), S, { length: S.settings.length, hilfe: S.settings.hilfe, round: S.round + 1 }), words()); }
function startDrill(kind, ids) {
  const ws = ids ? ids.map(id => WORD[id]) : words();
  const list = L.buildDrill(ws, kind, { hilfe: S.settings.hilfe, S, length: ids ? ws.length : Math.min(ws.length, 12) });
  startTasks({ typ: 'drill', drill: kind }, list, words());
}
function startTest() {
  const ws = words();
  startTasks({ typ: 'test' }, L.buildTest(ws, S.settings.testLength || ws.length), ws);
}
const cur = () => Q.list[Q.i];

function taskShellHTML() {
  const title = Q.mode.typ === 'test' ? 'Wörtlitest' : Q.mode.typ === 'leo' ? `Üben mit ${F.name}` : (MODES.find(m => m.k === Q.mode.drill) || {}).t;
  return `<div class="screen task" id="task">
    <header class="qbar">
      <button class="icon-btn" data-act="quit" aria-label="Beenden">${ICON.close}</button>
      <div class="qprog"><span class="qtitle">${title}</span><div class="pads" id="pads"></div></div>
      <span class="qleo"><img id="leo" src="${img(FP('denkt'))}" alt=""></span>
    </header>
    <section class="qcard" id="qcard"></section>
    <div class="qfoot" id="qfoot"></div>
  </div>`;
}
function setLeo(pose) {
  const el = document.getElementById('leo');
  if (!el) return;
  el.src = img(pose);
  el.classList.remove('bounce', 'wobble'); void el.offsetWidth;
  if (!reduced()) el.classList.add(pose === FP('jubel') ? 'bounce' : pose === FP('mut') ? 'wobble' : 'x');
}
function updatePads() {
  const el = document.getElementById('pads');
  if (!el) return;
  el.innerHTML = Q.list.map((t, i) => {
    const r = Q.results[i];
    return `<i class="${i < Q.i ? (r && r.first ? 'ok' : 'help') : i === Q.i ? 'now' : ''}"></i>`;
  }).join('');
}
/* Das Wort vorlesen, wenn die Aufgabe es erlaubt (bei »Wählen Französisch« und beim Schreiben nicht – das wäre die Lösung) */
function autoSpeak(append) {
  if (!Q || !S.settings.autoplay) return;
  const t = cur();
  if (['karte', 'hoeren', 'waehlen_de'].includes(t.kind)) Sound.say([{ pause: 200 }, t.id], append);
}
const soundBtns = (id, withSpell) => `<div class="snd">
  <button class="snd-btn" data-act="say" data-id="${id}" aria-label="Anhören">${ICON.speaker}</button>
  <button class="snd-btn" data-act="say-slow" data-id="${id}" aria-label="Langsam anhören">${ICON.slow}</button>
  ${withSpell ? `<button class="snd-btn" data-act="spell" data-id="${id}" aria-label="Buchstabieren">${ICON.abc}</button>` : ''}</div>`;
const picHTML = (id, cls = '') => `<img class="pic ${cls}" src="${img(id)}" alt="">`;

function showTask() {
  const t = cur(), w = WORD[t.id], card = document.getElementById('qcard'), foot = document.getElementById('qfoot');
  Q.tries = 0; Q.hinted = false; Q.input = ''; Q.placed = []; Q.locked = false;
  setLeo(FP('denkt'));
  updatePads();
  card.className = `qcard k-${t.kind}`;
  card.dataset.id = t.id;                                     // für die Browser-Tests (Scripts/browser.mjs)
  document.getElementById('task').dataset.kind = t.kind;     // für das Layout (style.css → Hören)
  foot.innerHTML = '';
  if (t.kind === 'karte') {
    card.innerHTML = `<p class="ask">Neues Wort</p>${picHTML(w.id, 'big')}
      <p class="${frKl(w)}" lang="${F.lang}">${frHTML(w)}</p>${soundBtns(w.id, w.typ === 'wort')}<p class="de">${esc(w.de)}</p>`;
    foot.innerHTML = `<button class="btn primary big" data-act="next" id="next-btn"><span><b>Weiter</b></span>${ICON.next}</button>`;
    return;
  }
  if (t.kind === 'hoeren') {
    const ch = L.choices(Q.pool, w);
    card.innerHTML = `<p class="ask">Hör gut zu – welches Bild passt?</p>${soundBtns(w.id, false)}
      <div class="fb" id="fb" aria-live="polite"></div>
      <div class="grid4 pics">${ch.map(c => `<button class="opt pic-opt" data-act="choice" data-id="${c.id}">${picHTML(c.id)}<span>${esc(c.de)}</span></button>`).join('')}</div>`;
    return;
  }
  if (t.kind === 'waehlen_fr') {
    const ch = L.choices(Q.pool, w);
    card.innerHTML = `<p class="ask">Wie heisst das auf ${F.sprache}?</p>${picHTML(w.id)}<p class="de big">${esc(w.de)}</p>
      <div class="fb" id="fb" aria-live="polite"></div>
      <div class="grid4 words">${ch.map(c => `<button class="opt word-opt" data-act="choice" data-id="${c.id}" lang="${F.lang}">${show(c.fr)}</button>`).join('')}</div>`;
    return;
  }
  if (t.kind === 'waehlen_de') {
    const ch = L.choices(Q.pool, w);
    card.innerHTML = `<p class="ask">Was heisst das auf Deutsch?</p><p class="${frKl(w)}" lang="${F.lang}">${frHTML(w)}</p>${soundBtns(w.id, false)}
      <div class="fb" id="fb" aria-live="polite"></div>
      <div class="grid4 words de-opts">${ch.map(c => `<button class="opt word-opt" data-act="choice" data-id="${c.id}">${esc(c.de)}</button>`).join('')}</div>`;
    return;
  }
  const isTest = t.kind === 'test';
  const usePuzzle = t.kind === 'puzzle' || (isTest && w.typ === 'satz');
  // Bild, deutsches Wort und Ton nebeneinander, damit Antwort und Tastatur auf denselben Bildschirm passen
  card.innerHTML = `<p class="ask">${isTest ? `Schreib das ${F.code === 'fr' ? 'französische' : 'englische'} Wort` : `Schreib es auf ${F.sprache}`}</p>
    <div class="prompt">${isTest ? '' : picHTML(w.id, 'side')}<div class="prompt-t"><p class="de big">${esc(w.de)}${w.hinweis ? ` <small class="hint">${esc(w.hinweis)}</small>` : ''}</p>${isTest ? '' : soundBtns(w.id, false)}</div></div>
    <div class="answer" id="answer"></div><div class="fb" id="fb" aria-live="polite"></div>`;
  if (usePuzzle) {
    Q.puzzle = L.puzzleKind(w) === 'buchstaben' && !isTest ? Object.assign({ typ: 'b' }, L.letterPuzzle(w)) : Object.assign({ typ: 'w' }, L.wordPuzzle(w));
    renderPuzzle();
  } else {
    Q.puzzle = null;
    renderTyping();
  }
}

/* ---- Auswahl ---- */
function choose(id, btn) {
  if (!Q || Q.locked) return;
  const t = cur();
  if (id === t.id) {
    btn.classList.add('right');
    return right(t);
  }
  btn.classList.add('wrong'); btn.disabled = true;
  wrong(t, () => {
    document.querySelectorAll('#qcard [data-act="choice"]').forEach(b => { if (b.dataset.id === t.id) b.classList.add('solution'); b.disabled = true; });
  }, t.kind === 'hoeren' ? () => Sound.say(t.id, true) : null);   // beim Hören das Wort nochmals abspielen
}

/* ---- Puzzle: Buchstaben (b) oder Wörter (w) ----
   Buchstaben: je Wort eine Gruppe; feste Zeichen (' - /) stehen schon da, gelegt werden nur die Lücken.
   Bei der Lösung (zweimal falsch) fallen die Kärtchen weg – so bleibt Platz für »Weiter«, auch auf kleinen Handys.
   --n = längste Gruppe: so breit dürfen die Lücken werden (style.css → .slot). */
function renderPuzzle(state = '') {
  const p = Q.puzzle, a = document.getElementById('answer'), tiles = state !== 'solution';
  if (p.typ === 'b') {
    let k = 0;
    a.innerHTML = `<div class="slots ${state}" lang="${F.lang}" style="--n:${Math.max(...p.groups.map(g => g.length))}">${p.groups.map(g => `<span class="slot-group">${g.map(fixed => {
      if (fixed != null) return `<span class="slot fixed">${esc(fixed)}</span>`;
      const i = k++, pl = Q.placed[i];
      return `<button class="slot ${pl != null ? 'filled' : ''} ${state && Q.marks ? Q.marks[i] || '' : ''}" data-act="unplace" data-i="${i}">${pl != null ? p.tiles[pl] : ''}</button>`;
    }).join('')}</span>`).join('')}</div>
    ${tiles ? `<div class="tiles" lang="${F.lang}">${p.tiles.map((c, i) => `<button class="tile" data-act="place" data-i="${i}" ${Q.placed.includes(i) ? 'disabled' : ''}>${c}</button>`).join('')}</div>` : ''}`;
  } else {
    a.innerHTML = `<div class="line ${state}" lang="${F.lang}">${Q.placed.length ? Q.placed.map((ti, k) => `<button class="wtile placed ${state && Q.marks ? Q.marks[k] : ''}" data-act="unplace" data-i="${k}">${esc(p.tiles[ti].t)}</button>`).join('') : '<span class="line-hint">Tippe die Wörter in der richtigen Reihenfolge an</span>'}</div>
    ${tiles ? `<div class="tiles" lang="${F.lang}">${p.tiles.map((x, i) => `<button class="wtile" data-act="place" data-i="${i}" ${Q.placed.includes(i) ? 'disabled' : ''}>${esc(x.t)}</button>`).join('')}</div>` : ''}`;
  }
}
function place(i) {
  if (!Q || Q.locked || !Q.puzzle || Q.placed.includes(i)) return;
  const p = Q.puzzle, need = p.answer.length;      // Buchstaben (Text) oder Wörter (Liste)
  if (Q.placed.length >= need) return;
  Q.placed.push(i); sfx.tap(); renderPuzzle();
  if (Q.placed.length === need) checkPuzzle();
}
function unplace(i) {
  if (!Q || Q.locked || !Q.puzzle) return;
  Q.placed = Q.placed.slice(0, i); sfx.tap(); renderPuzzle();
}
function checkPuzzle() {
  const p = Q.puzzle, t = cur();
  const got = p.typ === 'b' ? Q.placed.map(i => p.tiles[i]) : Q.placed.map(i => p.tiles[i].t);
  const want = p.typ === 'b' ? p.answer.split('') : p.answer;
  const okAll = got.every((x, k) => x === want[k]);
  Q.marks = got.map((x, k) => (x === want[k] ? 'ok' : 'bad'));
  if (okAll) { renderPuzzle('right'); return right(t); }
  if (t.kind === 'test') { renderPuzzle('wrong'); Q.testAnswer = got.join(p.typ === 'b' ? '' : ' '); return wrong(t); }
  renderPuzzle('wrong');
  // nur Akzente falsch (é statt è …)?
  const accentsOnly = p.typ === 'b' && got.every((x, k) => L.bare(x) === L.bare(want[k]));
  wrong(t, () => {
    Q.placed = solveOrder(p, want);
    Q.marks = want.map(() => 'sol');
    renderPuzzle('solution');
  }, () => {
    // nochmals: nur die falschen Teile zurück in den Vorrat
    const keep = [];
    for (let k = 0; k < Q.placed.length; k++) { if (Q.marks[k] === 'ok') keep.push(Q.placed[k]); else break; }
    Q.placed = keep; Q.marks = null; renderPuzzle();
  }, accentsOnly ? ACCENT_MSG : null, accentsOnly);
}
function solveOrder(p, want) {
  const used = new Set();
  return want.map(x => {
    const i = p.tiles.findIndex((tt, k) => !used.has(k) && (p.typ === 'b' ? tt : tt.t) === x);
    used.add(i); return i;
  });
}

/* ---- Tippen (eigene Tastatur mit Akzenten, auch PC-Tastatur) ---- */
const KEYS = ['qwertzuiop', "asdfghjkl'", 'yxcvbnm-/'];         // dazu oben die Akzent-Reihe der Sprache (F.tasten)
const DIGITS = '1234567890';
const TYPEABLE = /^[a-zàâäçéèêëîïôöùûüÿœæ0-9'\-\/ ]$/;
const ACCENT_MSG = 'Fast! Achte auf die Akzente (é, è, à …).';
function renderTyping(state = '') {
  const a = document.getElementById('answer');
  a.innerHTML = `<div class="typed ${state}" lang="${F.lang}" id="typed">${Q.input ? esc(Q.input) : ''}<i class="caret"></i></div>`;
  const foot = document.getElementById('qfoot');
  if (!foot.querySelector('.kbd')) {
    const w = WORD[cur().id];
    const rows = (/[0-9]/.test(w.antworten.join('')) ? [DIGITS] : []).concat(F.tasten ? [F.tasten] : [], KEYS);
    foot.innerHTML = `<div class="kbd" lang="${F.lang}">${rows.map((r, ri) => `<div class="krow ${r === F.tasten ? 'acc' : ''}">${r.split('').map(c => `<button class="k" data-act="key" data-v="${c}">${c}</button>`).join('')}${ri === rows.length - 1 ? `<button class="k fn" data-act="bksp" aria-label="Löschen">${ICON.del}</button>` : ''}</div>`).join('')}
      <div class="krow"><button class="k space" data-act="key" data-v=" ">Leerschlag</button><button class="k ok" data-act="ok" aria-label="Fertig">${ICON.check}</button></div></div>`;
  }
}
function typeKey(c) {
  if (!Q || Q.locked || Q.puzzle !== null || !document.getElementById('typed')) return;
  if (Q.input.length >= 48) return;
  if (c === ' ' && (!Q.input || Q.input.endsWith(' '))) return;
  Q.input += c; sfx.tap(); renderTyping();
}
function backspace() {
  if (!Q || Q.locked || !Q.input) return;
  Q.input = Q.input.slice(0, -1); sfx.tap(); renderTyping();
}
function submitTyping() {
  if (!Q || Q.locked || !document.getElementById('typed')) return;
  const t = cur(), w = WORD[t.id];
  if (!Q.input.trim()) { nope(document.getElementById('typed')); return; }
  if (L.isRight(w, Q.input)) { renderTyping('right'); return right(t); }
  if (t.kind === 'test') { Q.testAnswer = Q.input; renderTyping('wrong'); return wrong(t); }
  const near = L.closest(w, Q.input), accents = L.onlyAccents(w, Q.input);
  renderTyping('wrong');
  wrong(t, () => {
    const d = L.diff(near.answer, Q.input);
    document.getElementById('answer').innerHTML = `<div class="typed diff" lang="${F.lang}">${d.map(x => `<span class="d-${x.s}">${x.c === ' ' ? '&nbsp;' : esc(x.c)}</span>`).join('')}</div>
      <p class="solution" lang="${F.lang}">${show(near.answer)}</p>`;
  }, () => { renderTyping(); }, accents ? ACCENT_MSG : near.dist === 1 ? 'Fast! Nur ein Buchstabe stimmt nicht.' : near.dist === 2 ? 'Fast! Zwei Buchstaben stimmen nicht.' : null, accents);
}

/* ---- richtig / falsch ---- */
function right(t) {
  Q.locked = true;
  const first = Q.tries === 0 && !Q.hinted;
  Q.results[Q.i] = { first, id: t.id, kind: t.kind };
  record(t, first ? 'first' : 'second');
  Q.streak = first ? Q.streak + 1 : 0;
  Q.maxStreak = Math.max(Q.maxStreak, Q.streak);
  setLeo(FP('jubel'));
  sfx.right(Q.streak);
  const fb = document.getElementById('fb');
  const serie = { 3: FP('serie_3'), 5: FP('serie_5'), 10: FP('serie_10') }[Q.streak];
  if (fb) { fb.className = 'fb good'; fb.textContent = serie ? `${Q.streak} richtig hintereinander!` : F.lob[Math.floor(Math.random() * F.lob.length)]; }
  if (!reduced()) burst(document.querySelector('#qcard .right, #answer') || document.getElementById('qcard'), 10);
  if (t.kind === 'test') { timer = setTimeout(advance, 600); return; }
  // Das richtige Wort nochmals hören (ausser es wurde gerade vorgelesen), dann Lob
  const speakWord = !['karte', 'hoeren', 'waehlen_de'].includes(t.kind);
  Sound.say(speakWord ? [t.id] : []);
  leo([{ pause: 150 }, serie || line.lob()], true);
  timer = setTimeout(advance, speakWord ? 2000 : 1300);
}
/* Falsch: beim 1. Mal »nochmal« (retry), beim 2. Mal Lösung (solve) und »Weiter«. Im Wörtlitest gibt es nur einen Versuch.
   accents = nur die Akzente sind falsch: Léo sagt »Attention aux accents !« */
function wrong(t, solve, retry, msg, accents) {
  Q.tries++;
  Q.streak = 0;
  sfx.wrong();
  nope(document.querySelector('#answer, #qcard .wrong'));
  const fb = document.getElementById('fb');
  if (t.kind === 'test') {
    Q.results[Q.i] = { first: false, id: t.id, kind: t.kind, answer: Q.testAnswer };
    record(t, 'wrong');
    Q.locked = true;
    timer = setTimeout(advance, 700);
    return;
  }
  if (Q.tries === 1) {
    Q.locked = true;
    setLeo(FP('mut'));
    if (fb) { fb.className = 'fb soft'; fb.textContent = msg || 'Nicht ganz. Versuch es nochmal!'; }
    leo(accents ? FP('akzent') : line.fast());
    setTimeout(() => { if (!Q || cur() !== t) return; Q.locked = false; if (retry) retry(); }, 1000);
    return;
  }
  Q.locked = true;
  Q.results[Q.i] = { first: false, id: t.id, kind: t.kind };
  record(t, 'wrong');
  setLeo(FP('mut'));
  if (solve) solve();
  if (fb) { fb.className = 'fb soft'; fb.innerHTML = 'So heisst es richtig:'; }
  Sound.say([...(voiceOn() ? [FP('loesung')] : []), t.id]);
  // später in der Runde nochmals (höchstens 3 Wiederholungen)
  if (!t.repeat && Q.extra < 3 && Q.mode.typ !== 'test') { Q.list.push(Object.assign({}, t, { repeat: true, kind: t.kind === 'tippen' ? L.spellKind(WORD[t.id], 3, 'auto') : t.kind })); Q.extra++; }
  document.getElementById('qfoot').innerHTML = `<button class="btn primary big" data-act="next" id="next-btn"><span><b>Weiter</b></span>${ICON.next}</button>`;
  updatePads();
}
function record(t, result) {
  if (t.repeat && result !== 'wrong') result = 'second';           // Wiederholung zählt nicht doppelt
  const before = st(t.id).box;
  S.w[t.id] = L.record(st(t.id), t.kind, result, S.round, Date.now());
  if (result === 'first' && t.kind !== 'karte') answerPoint(t.id);   // Päckchen-Punkt (nur Panini-Seiten)
  save();
  return { before, after: S.w[t.id].box };
}
function advance() {
  clearTimeout(timer);
  if (!Q) return;
  if (cur().kind === 'karte' && !Q.results[Q.i]) { Q.results[Q.i] = { first: true, id: cur().id, kind: 'karte' }; record(cur(), 'first'); }
  Q.i++;
  if (Q.i >= Q.list.length) return finish();
  document.getElementById('qfoot').innerHTML = '';
  showTask();
  if (!Sound.busy()) autoSpeak(false); else autoSpeak(true);
}

function finish() {
  const done = Q.results.filter((r, i) => r && !Q.list[i].repeat && Q.list[i].kind !== 'karte');
  const firstRight = done.filter(r => r.first).length;
  const ws = Q.pool;
  const newSafe = ws.filter(w => Q.before[w.id] < L.MAX && st(w.id).box === L.MAX).map(w => w.id);
  const grew = ws.filter(w => st(w.id).box > Q.before[w.id]).map(w => w.id);
  const res = { mode: Q.mode, firstRight, total: done.length, newSafe, grew, mistakes: [], gained: allPoints() - Q.ptsBefore,
    packGained: isPanini(S.unit) ? packPoints(S.unit) - Q.packBefore : 0 };
  if (Q.mode.typ === 'test') {
    res.mistakes = Q.results.filter(r => r && !r.first).map(r => ({ id: r.id, answer: r.answer || '' }));
    S.tests.push({ unit: S.unit, teil: S.teil, t: Date.now(), right: firstRight, total: done.length });
  }
  const got = checkStickers({ unit: S.unit, runde1: Q.mode.typ === 'leo', test100: Q.mode.typ === 'test' && res.total >= 10 && firstRight === res.total,
    serie10: Q.maxStreak >= 10 });
  res.stickers = got.stickers; res.packs = got.packs;
  save();
  Q = null;
  nav('result', { res });
  sfx.done();
  if (!reduced()) confetti(res.total && firstRight === res.total ? 70 : 40);
  leo([res.total && firstRight === res.total ? FP('perfekt') : line.fertig(), { pause: 300 }]);
  if (got.stickers.length || got.packs.length) setTimeout(() => celebrate(got), 900);
  else if (res.mode.typ === 'test' && res.mistakes.length) leo(FP('test_ueben'), true);
}
function resultHTML(res) {
  const ws = words(), g = sicher(ws);
  const pct = res.total ? res.firstRight / res.total : 0;
  const isTest = res.mode.typ === 'test';
  const msg = !res.total ? 'Gut gemacht!' : pct === 1 ? (isTest ? 'Alles richtig – super!' : 'Alles auf Anhieb richtig!') : pct >= 0.8 ? 'Super gemacht!' : pct >= 0.5 ? 'Gut gemacht!' : 'Geschafft! Übung macht den Frosch stark.';
  const again = res.mode.typ === 'leo' ? 'start-leo' : 'mode';
  const showPack = !!(res.packs && res.packs.length && packsPending(paniniUnit()) > 0);   // Päckchen, die noch zu sind
  return `<div class="screen result">
    <div class="res-top"><img class="res-leo" src="${img(FP('jubel'))}" alt="${F.name} jubelt">
      <div class="res-text"><h1>${msg}</h1>
        ${res.total ? `<p class="res-count"><b>${res.firstRight}</b> von ${res.total} ${isTest ? 'richtig geschrieben' : 'beim ersten Mal richtig'}</p>` : ''}
        ${isTest ? `<p class="res-note">${res.total ? Math.round(100 * pct) : 0} % – ${pct >= 0.9 ? 'bereit für den Test in der Schule!' : pct >= 0.7 ? 'fast bereit. Übe die Wörter unten nochmals.' : `übe die Wörter unten mit ${F.name}, dann nochmals testen.`}</p>` : ''}
      </div></div>
    ${res.stickers.length ? `<section class="res-stk"><h2>${res.stickers.length === 1 ? 'Neuer Sticker!' : `${res.stickers.length} neue Sticker!`}</h2>${newStickersHTML(res.stickers)}</section>` : ''}
    ${showPack ? `<section class="res-stk res-pack"><h2>${res.packs.length === 1 ? 'Neues Päckchen!' : `${res.packs.length} neue Päckchen!`}</h2>${packsGotHTML(res.packs)}</section>` : ''}
    ${res.mistakes.length ? `<section class="mistakes"><h2>Diese Wörter nochmals üben</h2>
      ${res.mistakes.map(m => { const w = WORD[m.id]; return `<div class="mis">${picHTML(w.id, 'mini')}<div><p class="de">${esc(w.de)}</p>
        <p class="${frKl(w)}" lang="${F.lang}">${frHTML(w)}</p>${m.answer ? `<p class="yours" lang="${F.lang}">Deine Antwort: <s>${show(m.answer)}</s></p>` : ''}</div>
        <button class="snd-btn" data-act="say" data-id="${w.id}" aria-label="Anhören">${ICON.speaker}</button></div>`; }).join('')}
      <button class="btn primary" data-act="drill-mistakes">${ICON.pencil}<span>Diese ${res.mistakes.length} Wörter üben</span></button></section>` : ''}
    <section class="grow">
      <div class="grow-row">${res.grew.slice(0, 12).map(id => `<span class="grow-w">${levelHTML(st(id).box)}<span lang="${F.lang}">${show(WORD[id].fr)}</span></span>`).join('')}</div>
      <p>${res.gained > 0 ? `<b>+${res.gained} ${res.gained === 1 ? 'Lernpunkt' : 'Lernpunkte'}.</b> ` : ''}${res.packGained > 0 ? `<b>+${res.packGained} ${res.packGained === 1 ? 'Punkt' : 'Punkte'} fürs Album.</b> ` : ''}${res.newSafe.length ? `${res.newSafe.length} ${res.newSafe.length === 1 ? 'Wort sitzt' : 'Wörter sitzen'} jetzt sicher. ` : ''}${g} von ${ws.length} Wörtern sicher.</p>
      ${showPack ? '' : nextStkHTML('wide')}
    </section>
    <div class="res-actions">
      <button class="btn primary big" data-act="${again}" ${again === 'mode' ? `data-mode="${isTest ? 'test' : res.mode.drill}"` : ''}>${ICON.again}<span><b>Nochmal</b></span></button>
      <button class="btn" data-act="album">${ICON.sticker}<span>Stickeralbum</span></button>
      ${res.stickers.length ? `<button class="btn" data-act="buch">${ICON.book}<span>Einkleben</span></button>` : ''}
      <button class="btn" data-act="home">${ICON.back}<span>Übersicht</span></button>
    </div>
  </div>`;
}

/* ------------------------------------------------------------ Lernkarten */
let karteI = 0;
function kartenHTML() {
  const ws = words(), w = ws[karteI % ws.length];
  return `<div class="screen karten">
    <header class="bar"><button class="icon-btn" data-act="home" aria-label="Zurück">${ICON.back}</button><h1 class="bar-title">Lernkarten</h1>
      <span class="count">${karteI + 1}/${ws.length}</span><button class="icon-btn" data-act="liste" aria-label="Alle Wörter als Liste">${ICON.list}</button></header>
    <section class="flash" style="--u:${UNIT[S.unit].farbe}">
      <p class="flash-lz">${esc(D.listen.find(l => l.id === w.liste).teil)}${w.lz ? ` · Lernziel ${esc(w.lz)}` : ''}</p>
      ${picHTML(w.id, 'big')}
      <p class="${frKl(w)}" lang="${F.lang}">${frHTML(w)}</p>${soundBtns(w.id, w.typ === 'wort')}<p class="de">${esc(w.de)}</p>
      <p class="lvl">${levelHTML(st(w.id).box)}<span>${LEVEL[st(w.id).box]}</span></p>
    </section>
    <div class="flash-nav">
      <button class="btn" data-act="karte-prev">${ICON.prev}<span>Zurück</span></button>
      <button class="btn primary" data-act="karte-next"><span>Weiter</span>${ICON.next}</button>
    </div>
  </div>`;
}
function afterKarte() {
  const w = words()[karteI];
  if (st(w.id).box === 0) { S.w[w.id] = L.record(st(w.id), 'karte', 'first', S.round, Date.now()); save(); }
  if (S.settings.autoplay) Sound.say([{ pause: 150 }, w.id]);
}
function listeHTML() {
  const ws = words();
  let last = '';
  return `<div class="sheet-head"><h2>Alle Wörter · ${UNIT[S.unit].titel}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Schliessen">${ICON.close}</button></div>
  <div class="sheet-body liste">${ws.map((w, i) => {
    const l = D.listen.find(x => x.id === w.liste), head = w.lz ? `${l.teil} · Lernziel ${w.lz}` : l.teil;
    const h = head !== last ? `<h3 class="li-h">${esc(head)}</h3>` : '';
    last = head;
    return `${h}<div class="li">${levelHTML(st(w.id).box, 'li-lvl')}
    <button class="li-main" data-act="karte-go" data-i="${i}"><span class="fr" lang="${F.lang}">${frHTML(w)}</span><span class="de">${esc(w.de)}</span></button>
    <button class="snd-btn" data-act="say" data-id="${w.id}" aria-label="Anhören">${ICON.speaker}</button></div>`;
  }).join('')}</div>`;
}

/* ---------------------------------------------------------------- Memory */
function startMemory() {
  const deck = L.memoryDeck(words(), 6);
  Q = { memory: true, deck, open: [], found: new Set(), moves: 0, locked: false };
  deck.forEach(c => { new Image().src = img(c.id); });
  Sound.preload(deck.map(c => c.id));
  nav('memory');
  leo(FP('modus_memory'));
}
function memoryHTML() {
  return `<div class="screen memory">
    <header class="bar"><button class="icon-btn" data-act="quit" aria-label="Beenden">${ICON.close}</button><h1 class="bar-title">Memory</h1>
      <span class="count" id="moves">${Q.moves} Züge</span></header>
    <p class="mem-hint">Finde zu jedem Bild das französische Wort.</p>
    <section class="mem-grid">${Q.deck.map((c, i) => `<button class="mcard ${Q.found.has(c.id) ? 'found open' : Q.open.includes(i) ? 'open' : ''}" data-act="flip" data-i="${i}" aria-label="Karte ${i + 1}">
      <span class="mback"><img src="icons/icon-192.png" alt=""></span>
      <span class="mfront">${c.side === 'bild' ? `<img src="${img(c.id)}" alt="">` : `<b lang="${F.lang}">${show(WORD[c.id].fr)}</b>`}</span></button>`).join('')}</section>
  </div>`;
}
function flip(i) {
  if (!Q || !Q.memory || Q.locked) return;
  const c = Q.deck[i];
  if (Q.found.has(c.id) || Q.open.includes(i)) return;
  Q.open.push(i);
  sfx.flip();
  const el = document.querySelector(`.mcard[data-i="${i}"]`);
  if (el) el.classList.add('open');
  if (c.side === 'wort') sayWord(c.id);
  if (Q.open.length < 2) return;
  Q.moves++;
  document.getElementById('moves').textContent = `${Q.moves} Züge`;
  const [a, b] = Q.open.map(k => Q.deck[k]);
  if (a.id === b.id) {
    Q.found.add(a.id); Q.open = [];
    document.querySelectorAll(`.mcard`).forEach(m => { if (Q.deck[+m.dataset.i].id === a.id) m.classList.add('found'); });
    if (st(a.id).box === 0) S.w[a.id] = L.record(st(a.id), 'karte', 'first', S.round, Date.now());
    answerPoint(a.id);                                                // jedes Paar: 1 Päckchen-Punkt (Panini-Seiten)
    save();
    setTimeout(() => { sfx.right(Q.found.size); if (c.side !== 'wort') sayWord(a.id); }, 250);
    if (Q.found.size === 6) {
      const got = checkStickers({ unit: S.unit, memory9: Q.moves <= 9 });
      setTimeout(() => { sfx.done(); if (!reduced()) confetti(50); leo(FP('memory_fertig')); }, 900);
      setTimeout(() => { if (Q && Q.memory) { openSheet('mem-done', memDoneHTML(got)); celebrate(got); } }, 1600);
    } else leo([{ pause: 600 }, FP('memory_paar')], true);
    return;
  }
  Q.locked = true;
  setTimeout(() => {
    if (!Q || !Q.memory) return;
    Q.open.forEach(k => { const m = document.querySelector(`.mcard[data-i="${k}"]`); if (m) m.classList.remove('open'); });
    Q.open = []; Q.locked = false;
  }, 1300);
}
const memDoneHTML = got => `<div class="sheet-head"><h2>Alle Paare gefunden!</h2></div><div class="sheet-body center">
  ${got.stickers.length ? newStickersHTML(got.stickers) : got.packs.length ? packsGotHTML(got.packs) : `<img class="sheet-leo" src="${img(FP('jubel'))}" alt="">`}<p class="confirm-text">Du hast ${Q ? Q.moves : ''} Züge gebraucht.</p>
  <div class="confirm-actions"><button class="btn" data-act="home">Übersicht</button><button class="btn primary" data-act="mode" data-mode="memory">${ICON.again}<span>Nochmal</span></button></div></div>`;

/* --------------------------------------------------------- Montre-moi ! (Unité 3, seit 2026-12-05)
   Léo nennt einen Körperteil («Montre-moi la jambe gauche !»), man tippt ihn auf Léo an. Léo schaut einen an: seine linke
   Seite ist auf der rechten Seite des Bildes. 10 Aufgaben aus den Körperteilen der gewählten Liste(n), sind es weniger als 4,
   aus der ganzen Unité (le doigt nicht: zu klein zum Antippen). Zwei Versuche; die falsche Seite des richtigen Teils gibt
   «Presque ! C'est ma gauche, pas la tienne !». Auf Anhieb richtig = 1 Päckchen-Punkt; gelernt werden das Wort des Teils
   und das Wort für die Seite (wie beim Hören). Docs/App.md → Montre-moi. */
const MONTRE_WORT = { u3_la_jambe: 'jambe', u3_le_bras: 'bras', u3_le_pied: 'pied', u3_la_main: 'main', u3_la_cuisse: 'cuisse',
  u3_la_joue: 'joue', u3_la_poitrine: 'poitrine', u3p_le_front: 'front' };
const MONTRE_FR = { jambe: ['la jambe', 1], bras: ['le bras', 0], pied: ['le pied', 0], main: ['la main', 1], cuisse: ['la cuisse', 1],
  joue: ['la joue', 1], poitrine: ['la poitrine'], front: ['le front'] };    // [Text, weiblich?] – ohne Angabe: keine Seite
/* Tippflächen auf img/leo_montre.webp: Kapseln [x1, y1, x2, y2, r] in % (x, y je der Breite bzw. Höhe; r in % der Breite).
   _d = Léos rechte Seite (im Bild links). Gemessen am Original P:\Rohdaten\Woertlifrosch\Bilder\leo_montre.png
   (Zuschnitt wie bilder.py --app); jambe ist das ganze Bein samt Oberschenkel, cuisse nur der Oberschenkel. */
const MONTRE_ZONEN = {
  front: [[47.1, 14.9, 52.9, 14.9, 4.9]], joue_d: [[35.6, 24.4, 35.6, 24.4, 5.2]], joue_g: [[64.4, 24.4, 64.4, 24.4, 5.2]],
  poitrine: [[50.0, 37.0, 50.0, 42.7, 6.9]], bras_d: [[39.9, 34.2, 23.3, 41.8, 4.3]], bras_g: [[60.1, 34.2, 76.7, 41.8, 4.3]],
  main_d: [[12.1, 43.5, 12.1, 43.5, 10.6]], main_g: [[87.6, 43.5, 87.6, 43.5, 10.6]],
  cuisse_d: [[44.0, 56.0, 39.8, 71.5, 5.4]], cuisse_g: [[56.0, 56.0, 60.2, 71.5, 5.4]],
  jambe_d: [[44.0, 56.0, 37.0, 83.0, 5.2]], jambe_g: [[56.0, 56.0, 63.0, 83.0, 5.2]],
  pied_d: [[30.1, 93.4, 35.3, 89.9, 8.6]], pied_g: [[64.5, 89.9, 69.9, 93.4, 8.6]],
};
const MONTRE_SEITENWORT = { g: 'u3_gauche', d: 'u3_droit' };
const MONTRE_HOCH = 1013 / 888;                                     // Höhe : Breite des Bildes
function montreTeile() {
  if (F.code !== 'fr') return [];
  const teile = ws => ws.filter(w => MONTRE_WORT[w.id]);
  const sel = teile(words());
  return sel.length >= 4 ? sel : teile(unitWords(S.unit));
}
const montreZone = a => `${a.p}${MONTRE_FR[a.p].length > 1 ? `_${a.s}` : ''}`;
const montreLinie = a => FP(`montre_${montreZone(a)}`);
function montreText(a) {
  const [t, w] = MONTRE_FR[a.p];
  const seite = MONTRE_FR[a.p].length > 1 ? ` ${a.s === 'g' ? 'gauche' : w ? 'droite' : 'droit'}` : '';
  return `Montre-moi ${t}${seite}\u00a0!`;
}
function startMontre() {
  const teile = montreTeile();
  if (!teile.length) return;
  const arten = [];
  teile.forEach(w => { const p = MONTRE_WORT[w.id]; (MONTRE_FR[p].length > 1 ? ['g', 'd'] : ['']).forEach(s => arten.push({ id: w.id, p, s })); });
  const list = [];
  while (list.length < 10) {
    const runde = arten.slice().sort(() => Math.random() - 0.5);
    if (list.length && runde.length > 1 && montreZone(runde[0]) === montreZone(list[list.length - 1])) runde.push(runde.shift());
    list.push(...runde);
  }
  list.length = 10;
  Q = { montre: true, list, i: 0, versuch: 0, seiteFalsch: false, teilFalsch: false, richtig: 0, serie: 0, warten: false };
  new Image().src = img(FP('montre'));
  Sound.preload([...new Set(list.map(montreLinie))].concat([FP('montre_presque_g'), FP('montre_presque_d')]));
  nav('montre');
  Sound.say([...(voiceOn() ? [FP('modus_montre'), { pause: 300 }] : []), montreLinie(list[0])]);
}
function montreHTML() {
  return `<div class="screen montre">
    <header class="bar"><button class="icon-btn" data-act="quit" aria-label="Beenden">${ICON.close}</button><h1 class="bar-title" lang="fr">Montre-moi&nbsp;!</h1>
      <span class="count" id="mt-zahl"></span></header>
    <div class="mt-auftrag"><button class="snd-btn" data-act="mt-nochmal" aria-label="Nochmals hören">${ICON.speaker}</button><p lang="fr" id="mt-text"></p></div>
    <p class="mt-tipp" id="mt-tipp">Tippe bei ${F.name} an, was er sagt.</p>
    <div class="mt-leo" data-act="mt-tipp" role="button" aria-label="${F.name} von vorne – tippe den Körperteil an">
      <img src="${img(FP('montre'))}" alt="" draggable="false">
      <svg class="mt-zonen mt-fuell" viewBox="0 0 100 ${(100 * MONTRE_HOCH).toFixed(2)}" aria-hidden="true"><defs><filter id="mt-weich" filterUnits="userSpaceOnUse"
        x="-15" y="-15" width="130" height="${(100 * MONTRE_HOCH + 30).toFixed(2)}"><feGaussianBlur stdDeviation="1.3"/></filter><filter id="mt-rand" filterUnits="userSpaceOnUse"
        x="-15" y="-15" width="130" height="${(100 * MONTRE_HOCH + 30).toFixed(2)}"><feGaussianBlur stdDeviation=".55"/></filter></defs><g class="mt-z"></g></svg>
      <svg class="mt-zonen mt-ring" viewBox="0 0 100 ${(100 * MONTRE_HOCH).toFixed(2)}" aria-hidden="true"><g class="mt-r"></g></svg></div>
    <div class="mt-fuss" id="mt-fuss"></div>
  </div>`;
}
function montreZeigen() {
  if (!Q || !Q.montre) return;
  const a = Q.list[Q.i];
  document.getElementById('mt-zahl').textContent = `${Q.i + 1}/${Q.list.length}`;
  document.getElementById('mt-text').textContent = montreText(a);
  document.getElementById('mt-fuss').innerHTML = '';
  for (const g of document.querySelectorAll('.mt-zonen .mt-z, .mt-zonen .mt-r')) g.innerHTML = '';
  montreGroesse();
}
/* Léo so gross, dass Auftrag, Tipp und «Weiter» darunter noch Platz haben (auch wenn der Auftrag zwei Zeilen braucht) */
function montreGroesse() {
  const s = document.querySelector('.screen.montre'), l = s && s.querySelector('.mt-leo');
  if (!l) return;
  l.style.width = '';
  let rest = 0;
  for (const k of s.children) {
    if (k === l) continue;
    const cs = getComputedStyle(k), h = k.getBoundingClientRect().height;
    rest += (k.id === 'mt-fuss' ? Math.max(h, parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 84) : h) + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
  }
  const breit = Math.floor((innerHeight - rest - 16) * 888 / 1013);
  if (breit < l.getBoundingClientRect().width) l.style.width = `${Math.max(180, breit)}px`;
}
/* Zone zeichnen: Kapsel als aufhellende Füllung (screen) und darüber ein weicher Ring; cls = ok | falsch | loesung */
function montreZeichnen(zone, cls) {
  const fuell = document.querySelector('.mt-zonen .mt-z'), ring = document.querySelector('.mt-zonen .mt-r');
  if (!fuell || !ring) return;
  for (const [x1, y1r, x2, y2r, r] of MONTRE_ZONEN[zone]) {
    const y1 = y1r * MONTRE_HOCH, y2 = y2r * MONTRE_HOCH, l = Math.hypot(x2 - x1, y2 - y1), w = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    fuell.insertAdjacentHTML('beforeend', `<line class="${cls}" x1="${x1}" y1="${y1.toFixed(2)}" x2="${x2}" y2="${y2.toFixed(2)}" stroke-width="${2 * r}"/>`);
    ring.insertAdjacentHTML('beforeend', `<rect class="${cls}" x="${-r}" y="${-r}" width="${(l + 2 * r).toFixed(2)}" height="${2 * r}" rx="${r}" transform="translate(${x1} ${y1.toFixed(2)}) rotate(${w.toFixed(1)})"/>`);
  }
}
function montreTreffer(zone, px, py, W, H) {
  return MONTRE_ZONEN[zone].some(([x1, y1, x2, y2, r]) => {
    const ax = x1 * W / 100, ay = y1 * H / 100, bx = x2 * W / 100, by = y2 * H / 100, rr = r * W / 100;
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
    return Math.hypot(px - ax - k * dx, py - ay - k * dy) <= rr;
  });
}
function montreTipp(cx, cy) {
  if (!Q || !Q.montre || Q.warten) return;
  const el = document.querySelector('.mt-leo img'), r = el.getBoundingClientRect();
  const px = cx - r.left, py = cy - r.top, a = Q.list[Q.i], zone = montreZone(a);
  const spiegel = MONTRE_FR[a.p].length > 1 ? `${a.p}_${a.s === 'g' ? 'd' : 'g'}` : null;
  const fleck = document.createElement('i');
  fleck.className = 'mt-fleck'; fleck.style.left = `${px}px`; fleck.style.top = `${py}px`;
  el.parentElement.appendChild(fleck); setTimeout(() => fleck.remove(), 900);
  const montreZeichnenFleck = () => fleck.classList.add('falsch');
  if (montreTreffer(zone, px, py, r.width, r.height) && !(spiegel && montreTreffer(spiegel, px, py, r.width, r.height) && montreNaeher(spiegel, zone, px, py, r))) {
    montreZeichnen(zone, 'ok');
    const first = Q.versuch === 0 && !Q.seiteFalsch;
    montreLernen(a, first ? 'first' : 'second', Q.seiteFalsch ? 'wrong' : first ? 'first' : 'second');
    if (first) { Q.richtig++; Q.serie++; answerPoint(a.id); } else Q.serie = 0;
    save();
    sfx.right(Q.serie || 1);
    if (first && voiceOn()) Sound.say(line.lob());
    Q.warten = true;
    timer = setTimeout(montreWeiter, first ? 1300 : 1100);
    return;
  }
  Q.versuch++; Q.serie = 0;
  sfx.wrong();
  const tipp = document.getElementById('mt-tipp');
  if (spiegel && montreTreffer(spiegel, px, py, r.width, r.height)) {
    Q.seiteFalsch = true;
    montreZeichnen(spiegel, 'falsch');
    tipp.innerHTML = `Andere Seite! ${F.name} schaut dich an: <b>seine linke</b> Seite ist auf <b>deiner rechten</b>.`;
    if (Q.versuch < 2) { Sound.say(FP(`montre_presque_${a.s}`)); return; }
  } else {
    Q.teilFalsch = true;
    montreZeichnenFleck();
    if (Q.versuch < 2) {
      tipp.textContent = 'Noch nicht – hör nochmals gut hin!';
      Sound.say([...(voiceOn() ? [line.fast(), { pause: 150 }] : []), montreLinie(a)]);
      return;
    }
  }
  // zweimal daneben: zeigen, wo es ist
  montreZeichnen(zone, 'loesung');
  montreLernen(a, Q.teilFalsch ? 'wrong' : 'second', Q.seiteFalsch ? 'wrong' : 'second');   // nur die Seite verwechselt: Teil gekannt
  save();
  Q.warten = true;
  tipp.textContent = `Da ist es: ${montreText(a).replace('Montre-moi ', '').replace(/\s!$/, '')}.`;
  Sound.say([...(voiceOn() ? [FP('loesung'), { pause: 150 }] : []), montreLinie(a)]);
  document.getElementById('mt-fuss').innerHTML = `<button class="btn primary big" data-act="mt-weiter" id="next-btn"><span><b>Weiter</b></span>${ICON.next}</button>`;
}
/* Liegt der Tipp näher bei der Gegenseite? (nur in der Mitte, wo sich die Flächen berühren) */
function montreNaeher(z1, z2, px, py, r) {
  const mitte = z => { const k = MONTRE_ZONEN[z][0]; return [(k[0] + k[2]) / 2 * r.width / 100, (k[1] + k[3]) / 2 * r.height / 100]; };
  const [ax, ay] = mitte(z1), [bx, by] = mitte(z2);
  return Math.hypot(px - ax, py - ay) < Math.hypot(px - bx, py - by);
}
function montreLernen(a, teil, seite) {
  S.w[a.id] = L.record(st(a.id), 'hoeren', teil, S.round, Date.now());
  const sw = a.s && MONTRE_SEITENWORT[a.s];
  if (sw && WORD[sw]) S.w[sw] = L.record(st(sw), 'hoeren', seite, S.round, Date.now());
}
function montreWeiter() {
  clearTimeout(timer);
  if (!Q || !Q.montre) return;
  Q.i++; Q.versuch = 0; Q.seiteFalsch = false; Q.teilFalsch = false; Q.warten = false;
  const tipp = document.getElementById('mt-tipp');
  if (tipp) tipp.textContent = `Tippe bei ${F.name} an, was er sagt.`;
  if (Q.i >= Q.list.length) return montreFertig();
  montreZeigen();
  Sound.say(montreLinie(Q.list[Q.i]));
}
function montreFertig() {
  const got = checkStickers({ unit: S.unit }), n = Q.richtig, alle = Q.list.length;
  Q.warten = true;
  save();
  sfx.done(); if (!reduced()) confetti(n === alle ? 70 : 40);
  leo(n === alle ? FP('perfekt') : line.fertig());
  setTimeout(() => {
    if (!Q || !Q.montre) return;
    openSheet('mt-fertig', `<div class="sheet-head center"><h2>${n === alle ? 'Alles auf Anhieb richtig!' : n >= 7 ? 'Super gemacht!' : 'Geschafft!'}</h2></div><div class="sheet-body center">
      ${got.packs.length ? packsGotHTML(got.packs) : `<img class="sheet-leo" src="${img(FP('jubel'))}" alt="">`}<p class="confirm-text"><b>${n}</b> von ${alle} auf Anhieb richtig gezeigt.</p>
      <div class="confirm-actions"><button class="btn" data-act="home">Übersicht</button><button class="btn primary" data-act="mode" data-mode="montre">${ICON.again}<span>Nochmal</span></button></div></div>`);
    if (got.packs.length) celebrate(got);
  }, 900);
}

/* --------------------------------------------------------- Stickeralbum */
/* Eine Seite je Unité, oben umschalten (albumN = gewählte Seite, sonst die Unité, die man gerade übt) */
let albumN = null;
const albumPage = () => (albumN && UNIT[albumN] && UNIT[albumN].aktiv ? albumN : S.unit);
const PAGE_NAME = n => (isKaktus(n) ? 'Cactus Rigolos' : isPanini(n) ? 'Coupe du monde' : 'Léo');
const albumTabsHTML = n => (ACTIVE.length > 1 ? `<div class="seg album-seg" role="radiogroup" aria-label="Albumseite">${ACTIVE.map(x => {
    const dot = x.n !== n && (S.neu.some(id => STICKER[id].unit === x.n) || (isPanini(x.n) && packsPending(x.n) > 0));
    return `<button role="radio" aria-checked="${x.n === n}" data-act="album-page" data-v="${x.n}">${x.titel}<span class="as-name"> · ${PAGE_NAME(x.n)}</span>${dot ? ' <i class="dot"></i>' : ''}</button>`;
  }).join('')}</div>` : '');
function albumHTML() {
  const n = albumPage(), page = unitStickers(n), have = new Set(S.stickers), tabs = albumTabsHTML(n);
  return `<div class="screen album ${isPanini(n) ? 'panini' : ''}">
    <header class="bar"><button class="icon-btn" data-act="home" aria-label="Zurück">${ICON.back}</button><h1 class="bar-title">Stickeralbum</h1><span class="count">${page.filter(s => have.has(s.id)).length}/${page.length}</span></header>
    ${tabs}${isPanini(n) ? paniniPageHTML(n) : leoPageHTML(n)}
  </div>`;
}
function leoPageHTML(n) {
  const have = new Set(S.stickers), neu = new Set(S.neu);
  const slot = (s, i) => have.has(s.id)
    ? `<button class="slot-stk got ${s.art === 'glitzer' ? 'glitzer' : ''} ${neu.has(s.id) ? 'is-new' : ''}" data-act="sticker" data-id="${s.id}" aria-label="${esc(s.titel)}">
        ${stickerImg(s.id)}<span class="stk-t" lang="${F.lang}">${esc(s.titel)}</span>${neu.has(s.id) ? '<em>Neu</em>' : ''}</button>`
    : `<div class="slot-stk empty ${s.art === 'glitzer' ? 'glitzer' : ''}"><span class="stk-n">${s.art === 'glitzer' ? ICON.star : i + 1}</span>
        <span class="stk-t">${s.art === 'glitzer' ? esc(bedingungText(s.bedingung)) : '?'}</span></div>`;
  const normal = unitStickers(n, 'normal'), glitzer = unitStickers(n, 'glitzer');
  const full = normal.concat(glitzer).every(s => have.has(s.id));
  return `<section class="album-top"><img class="album-leo" src="${img(full ? FP('jubel') : FP('cool'))}" alt="Léo">
      <div><p class="album-intro">Für alle ${L.PER_STICKER} Lernpunkte in ${UNIT[n].titel} bekommst du einen neuen Sticker. Jedes Wort bringt bis zu 5 Lernpunkte – je besser du es kannst, desto mehr. Glitzer-Sticker gibt es für besondere Leistungen.</p>
      ${nextStkHTML('static', n)}
      <p class="album-pts">${unitPoints(n)} Lernpunkte in ${UNIT[n].titel}</p></div></section>
    ${buchKnopfHTML('small', 'Ins Sammelbuch einkleben')}
    <h2 class="album-h">Sticker <span>${normal.filter(s => have.has(s.id)).length} von ${normal.length}</span></h2>
    <section class="album-grid">${normal.map(slot).join('')}</section>
    <h2 class="album-h">Glitzer-Sticker <span>${glitzer.filter(s => have.has(s.id)).length} von ${glitzer.length}</span></h2>
    <section class="album-grid">${glitzer.map(slot).join('')}</section>`;
}
/* Panini-Seite: wie ein echtes Album – je Mannschaft ein Feld in ihren Farben, leere Plätze mit Nummer und Aufschrift */
const RAR_LABEL = { normal: '', glitzer: '★', gold: '★★', diamant: '★★★', selten: '★', legendaer: '★★', mystisch: '★★★' };
const RAR_TAG = { glitzer: '★\u00a0Glitzer', gold: '★★\u00a0Gold', diamant: '★★★\u00a0Diamant', selten: '★\u00a0Selten', legendaer: '★★\u00a0Legendär', mystisch: '★★★\u00a0Mystisch' };
const RAR_TEXT = { glitzer: '★ Glitzer: selten', gold: '★★ Gold: super selten', diamant: '★★★ Diamant: ultra selten', selten: '★ Selten', legendaer: '★★ Legendär: super selten', mystisch: '★★★ Mystisch: ultra selten' };
const DIAMANT_FARBEN = '--t1:#2B3F9E;--t2:#8FDCFF';                 // Band der Diamant-Karten (seit 2026-11-15; ihr Feld kommt zuoberst, Nr. 1–4)
function paniniPageHTML(n) {
  const have = new Set(S.stickers), neu = new Set(S.neu), page = unitStickers(n), got = page.filter(s => have.has(s.id)).length;
  const dups = pageDups(n), cheapest = Math.min(...page.filter(s => !have.has(s.id)).map(L.tradeCost));
  const slot = s => have.has(s.id)
    ? `<button class="pslot got ${s.format} ${neu.has(s.id) ? 'is-new' : ''}" data-act="sticker" data-id="${s.id}" aria-label="${esc(s.titel)}">${cardHTML(s.id)}${neu.has(s.id) ? '<em>Neu</em>' : ''}${S.dup[s.id] ? `<b class="pdup">×${S.dup[s.id] + 1}</b>` : ''}</button>`
    : `<div class="pslot empty ${s.format} ${s.art}"><span class="pnum">${NUM[s.id]}</span><span class="plabel" lang="${F.lang}">${esc(s.kurz)}</span>${s.rolle ? `<span class="prole" lang="${F.lang}">${esc(s.rolle)}</span>` : ''}${RAR_LABEL[s.art] ? `<span class="prar">${RAR_LABEL[s.art]}</span>` : ''}</div>`;
  const block = (title, sub, list, style, flag) => `<section class="pteam" style="${style}">
    <header class="pband">${flag}<b lang="${F.lang}">${title}</b><span>${sub}</span><i>${list.filter(s => have.has(s.id)).length}/${list.length}</i></header>
    <div class="pgrid">${list.map(slot).join('')}</div></section>`;
  const spezial = page.filter(s => !s.team && s.art !== 'diamant'), diamant = page.filter(s => s.art === 'diamant');
  const arten = ['glitzer', 'gold', 'diamant'].filter(a => page.some(s => s.art === a));
  return `<section class="ptop">
      <img class="ptop-leo" src="${img(got === page.length ? FP('jubel') : FP('fussball'))}" alt="Léo">
      <div class="ptop-t"><h2 lang="${F.lang}">La Coupe du monde des grenouilles</h2><p class="ptop-sub">Die Frosch-WM · ${UNIT[n].titel} · ${got} von ${page.length} Stickern</p>
      <p class="album-intro">In ${UNIT[n].titel} gibt jede richtige Antwort einen Punkt – in allen Übungen –, und jeder Lernfortschritt auch. Alle ${L.PER_PACK} Punkte gibt es ein Päckchen mit ${L.PACK_SIZE} Stickern – manche sind selten! Doppelte kannst du bei Léo gegen fehlende tauschen. Sind alle Wörter sicher, ist die Seite voll.</p>
      ${nextStkHTML('static', n)}
      <div class="ptop-row"><button class="btn ${dups >= cheapest ? 'primary' : ''}" data-act="trade-open" data-unit="${n}" ${got === page.length && !dups ? 'disabled' : ''}>${ICON.swap}<span>Tauschen · ${dups} ${dups === 1 ? 'Doppelter' : 'Doppelte'}</span></button>
        <span class="plegend"><span class="lg normal">Normal</span>${arten.map(a => `<span class="lg ${a}">${RAR_TEXT[a]}</span>`).join('')}</span></div></div></section>
    ${diamant.length ? block('Moments de légende', 'Grosse Momente · ultra selten', diamant, DIAMANT_FARBEN, '<b class="pc-wm">◆</b>') : ''}
    ${block('Spécial', 'Stadion, Ball, Pokal …', spezial, '--t1:#2D781B;--t2:#FFC83A', '<b class="pc-wm">★</b>')}
    ${D.teams.map(t => block(t.land, t.de, page.filter(s => s.team === t.id), `--t1:${t.farben[0]};--t2:${t.farben[1] || t.farben[0]}`, flagHTML(t.id))).join('')}`;
}
function stickerSheetHTML(id) {
  const s = STICKER[id];
  if (s.format) {
    const k = S.dup[id] || 0;
    return `<div class="sheet-head"><h2 lang="${F.lang}">${esc(s.titel)}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Schliessen">${ICON.close}</button></div>
    <div class="sheet-body center stk-sheet">${cardHTML(id, 'big')}
      <button class="snd-btn" data-act="say-sticker" data-id="${id}" aria-label="Anhören">${ICON.speaker}</button>
      <p class="de">${esc(s.de)}</p><p class="set-note">Nr. ${NUM[id]}${famVon(s) ? ` · ${esc(famVon(s).de)}` : ''}${RAR_TEXT[s.art] ? ` · ${RAR_TEXT[s.art]}` : ''}${k ? ` · ${k}× doppelt` : ''}</p>${isKaktus(s.unit) && !S.klebt.includes(id) ? '<p class="set-note">Liegt in der Ablage – kleb ihn ins Album!</p>' : ''}</div>`;
  }
  return `<div class="sheet-head"><h2 lang="${F.lang}">${esc(s.titel)}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Schliessen">${ICON.close}</button></div>
  <div class="sheet-body center stk-sheet">${stickerImg(id, 'big')}
    <button class="snd-btn" data-act="say-sticker" data-id="${id}" aria-label="Anhören">${ICON.speaker}</button>
    <p class="de">${esc(s.de)}</p>${s.art === 'glitzer' ? `<p class="set-note">Glitzer-Sticker: ${esc(bedingungText(s.bedingung))}</p>` : ''}</div>`;
}

/* ------------------------------------------------------- Panini-Heft (Englisch, seit 2026-11-07)
   Wunsch des Benutzers: «wie ein echtes Panini-Heft». Umschlag, Seiten zum Umblättern (breiter Bildschirm quer: Doppelseite,
   sonst eine Seite), vorne Turnier und Stadien, dann je Mannschaft eine Doppelseite in ihren Farben, hinten eine Liste zum
   Abhaken. Leere Plätze zeigen Nummer, Name und Position. Sticker aus den Päckchen liegen zuerst im Stapel und werden selbst
   eingeklebt: Sticker antippen → das Heft blättert zu seiner Seite, der Platz leuchtet → Platz antippen. S.klebt = eingeklebt.
   Päckchen, Seltenheit und Tauschen wie beim Französisch-Teil; nichts füllt das Heft von selbst. */
const HF = { i: 0, sel: null, busy: false, swipe: null };   // i = aufgeschlagene Seite (Doppelseite: die linke), sel = gewählter Sticker
const stapel = () => S.stickers.filter(id => STICKER[id] && !S.klebt.includes(id)).reverse();       // der neuste zuerst
const heftDoppel = () => window.innerWidth >= 900 && window.innerWidth > window.innerHeight * 1.1;
const HEFT_SPEZIAL = { wc_trophy: 1, wc_ball: 1, wc_mascot: 1, wc_golden_boot: 1, wc_opening: 2, wc_final: 2 };
/* Die Seiten des Hefts: 0 = Umschlag, dann Turnier, grosse Spiele, 2 × Stadien, je Mannschaft 2 Seiten, 2 × Checkliste */
function heftSeiten() {
  const n = paniniUnit(), alle = unitStickers(n).map(s => s.id), P = [{ art: 'deckel' }];
  const deko = (html, span = 4, cls = '') => ({ deko: html, span, cls });
  P.push({ art: 'karten', cls: 'turnier', titel: 'The tournament', sub: 'Das Turnier', t: ['#D52B1E', '#FFFFFF'],
    items: alle.filter(id => HEFT_SPEZIAL[id] === 1).concat([deko(`<p lang="en"><b>Welcome to the Frog World Cup!</b> ${D.teams.length} teams play in Switzerland. Who will win the golden trophy?</p><p class="hd-de">Willkommen an der Frosch-WM! ${D.teams.length} Mannschaften spielen in der Schweiz.</p>`)]) });
  P.push({ art: 'karten', cls: 'spiele', titel: 'The big games', sub: 'Die grossen Spiele', t: ['#1F3A93', '#D52B1E'],
    items: alle.filter(id => HEFT_SPEZIAL[id] === 2) });
  const stadien = alle.filter(id => STICKER[id].rolle === 'Stadium');
  [stadien.slice(0, 4), stadien.slice(4)].forEach((ids, k) => P.push({ art: 'karten', cls: 'stadien', titel: 'The stadiums', sub: `Die Stadien ${k + 1}/2`,
    t: ['#2E8B57', '#FFFFFF'], items: k ? ids : [deko(`<p lang="en"><b>${stadien.length} stadiums</b> in ${stadien.length} Swiss cities.</p>`, 6, 'schmal')].concat(ids) }));
  D.teams.forEach(t => {
    const ids = alle.filter(id => STICKER[id].team === t.id), by = r => ids.filter(id => STICKER[id].rolle === r);
    const kopf = ids.filter(id => !STICKER[id].rolle || ['Coach'].includes(STICKER[id].rolle));        // Wappen, Team, Trainer, Maskottchen
    const spieler = by('Goalkeeper').concat(by('Defender'), by('Midfielder'), by('Captain'), by('Forward'));
    const coach = by('Coach')[0], capt = by('Captain')[0];
    P.push({ art: 'karten', cls: 'team', team: t, titel: t.land.replace(/^the /, ''), sub: t.de, t: t.farben, items: kopf.concat(spieler.slice(0, 4)) });
    P.push({ art: 'karten', cls: 'team', team: t, titel: t.land.replace(/^the /, ''), sub: t.de, t: t.farben,
      items: spieler.slice(4).concat([deko(`${flagHTML(t.id)}<p lang="en"><b>${esc(t.land.replace(/^the /, ''))}</b>${coach ? `<br>Coach: ${esc(STICKER[coach].titel.split(',')[0])}` : ''}${capt ? `<br>Captain: ${esc(STICKER[capt].titel.split(',')[0])}` : ''}</p>`)]) });
  });
  const nl = Math.ceil(alle.length / 70), h = Math.ceil(alle.length / nl);             // Checkliste: höchstens 70 Nummern je Seite (179 Karten = 3 Seiten)
  for (let k = 0; k < nl; k++) P.push({ art: 'liste', titel: 'Checklist', sub: nl > 1 ? `Liste zum Abhaken ${k + 1}/${nl}` : 'Liste zum Abhaken', ids: alle.slice(k * h, (k + 1) * h) });
  return P;
}
const seiteVon = (P, id) => Math.max(0, P.findIndex(p => p.items && p.items.includes(id)));
/* Welche Seiten sind zu sehen? Doppelseite: [links, rechts], sonst [i]; der Umschlag steht immer allein (geschlossenes Heft) */
function heftSicht(i = HF.i, P = heftSeiten()) {
  if (!heftDoppel() || i === 0) return [i];
  return [i, i + 1 < P.length ? i + 1 : null];
}
const heftStart = (p, P) => (!heftDoppel() || p === 0 ? p : p % 2 ? p : p - 1);        // linke Seite der Doppelseite mit p
function heftSlotHTML(x) {
  if (x.deko != null) return `<div class="hs-deko ${x.cls || ''}" style="grid-column:span ${x.span}">${x.deko}</div>`;
  const s = STICKER[x];
  if (S.klebt.includes(x)) return `<button class="hslot drin ${s.format} ${s.art}" data-act="heft-karte" data-id="${x}" aria-label="${esc(s.titel)}">${cardHTML(x)}</button>`;
  const da = S.stickers.includes(x);
  return `<button class="hslot leer ${s.format} ${s.art} ${HF.sel === x ? 'ziel' : ''} ${da ? 'da' : ''}" data-act="heft-platz" data-id="${x}" aria-label="Platz ${NUM[x]}: ${esc(s.titel)}">
    <span class="hn">${NUM[x]}</span><span class="hname" lang="en">${esc(s.kurz)}</span>${s.rolle && s.rolle !== 'Stadium' ? `<span class="hrolle" lang="en">${esc(s.rolle)}</span>` : ''}${RAR_LABEL[s.art] ? `<span class="hrar">${RAR_LABEL[s.art]}</span>` : ''}</button>`;
}
function heftSeiteHTML(p, nr) {
  if (!p) return '<div class="hs leer-seite"></div>';
  if (p.art === 'deckel') {
    return `<div class="hs deckel"><img src="${img('wc_cover')}" alt="">
      <div class="hd-titel"><span class="hd-klein" lang="en">Official sticker album</span><b lang="en">Frog World Cup</b><span class="hd-land">${flagHTML('SUI')}<span lang="en">Switzerland</span></span></div>
      <span class="hd-ecke" lang="en">${D.stickers.length} stickers</span><span class="hd-name">Wörtli-Frosch · Englisch mit ${F.name}</span></div>`;
  }
  const band = `<header class="hs-band">${p.team ? flagHTML(p.team.id) : '<b class="pc-wm">★</b>'}<b lang="en">${esc(p.titel)}</b><span>${esc(p.sub)}</span></header>`;
  if (p.art === 'liste') {
    return `<div class="hs liste" style="--t1:#1F2A44;--t2:#FFC83A">${band}
      <div class="hl-grid">${p.ids.map(id => { const drin = S.klebt.includes(id), k = S.dup[id] || 0, da = !drin && S.stickers.includes(id);
        return `<button class="hl ${drin ? 'drin' : da ? 'da' : ''} ${STICKER[id].art}" data-act="heft-zu" data-id="${id}" aria-label="Nummer ${NUM[id]}${drin ? ', eingeklebt' : ''}"><b>${NUM[id]}</b>${drin ? '<i>✓</i>' : da ? '<i>●</i>' : ''}${k ? `<u>×${k}</u>` : ''}</button>`; }).join('')}</div>
      <p class="hl-legende"><span><i>✓</i> eingeklebt</span><span><i class="da">●</i> im Stapel</span><span><u>×2</u> Doppelte</span></p><span class="hs-nr">${nr}</span></div>`;
  }
  return `<div class="hs karten ${p.cls}" style="--t1:${p.t[0]};--t2:${p.t[1] || p.t[0]}">${band}
    <div class="hs-grid">${p.items.map(heftSlotHTML).join('')}</div><span class="hs-nr">${nr}</span></div>`;
}
function heftStapelHTML() {
  const ids = stapel(), n = paniniUnit(), offen = packsPending(n);
  return `<div class="hst-kopf">${ids.length ? `<b>${ids.length} Sticker zum Einkleben</b><span>${HF.sel ? `Tippe auf den leuchtenden Platz Nr. ${NUM[HF.sel]}.` : 'Tippe einen Sticker an – das Heft zeigt dir seinen Platz.'}</span>`
      : `<b>Alles eingeklebt</b><span>${offen ? 'Öffne deine Päckchen!' : `Übe mit ${F.name} – dann gibt es neue Päckchen.`}</span>`}</div>
    ${ids.length ? `<div class="hst-reihe">${ids.map(id => `<button class="hst ${STICKER[id].format} ${HF.sel === id ? 'sel' : ''}" data-act="heft-stapel" data-id="${id}" aria-label="${esc(STICKER[id].titel)}">${cardHTML(id, 'mini')}<b>${NUM[id]}</b></button>`).join('')}</div>` : ''}
    <div class="hst-knoepfe">${offen ? `<button class="btn primary" data-act="open-pack" data-unit="${n}">${ICON.pack}<span>Päckchen öffnen (${offen})</span></button>` : ''}
      ${ids.length > 1 ? '<button class="btn" data-act="heft-alle">Alle einkleben</button>' : ''}
      <button class="btn" data-act="trade-open" data-unit="${n}">${ICON.swap}<span>Tauschen · ${pageDups(n)} Doppelte</span></button></div>
    ${offen ? '' : nextStkHTML('static wide', n)}`;
}
function heftHTML() {
  const P = heftSeiten(), n = paniniUnit(), drin = unitStickers(n).filter(s => S.klebt.includes(s.id)).length;
  const marken = [[0, '<span class="hm-e">📖</span>', 'Umschlag'], [1, '<span class="hm-e">🏆</span>', 'Turnier'], [3, '<span class="hm-e">🏟️</span>', 'Stadien']]
    .concat(D.teams.map(t => [P.findIndex(p => p.team === t), flagHTML(t.id), t.de]), [[P.findIndex(p => p.art === 'liste'), '<span class="hm-e">✅</span>', 'Checkliste']]);
  return `<div class="screen heft">
    <header class="bar"><button class="icon-btn" data-act="home" aria-label="Zurück">${ICON.back}</button><h1 class="bar-title">Panini-Heft</h1>
      <span class="count">${drin}/${unitStickers(n).length}</span></header>
    <nav class="heft-marken" aria-label="Inhalt">${marken.map(([p, ic, t]) => `<button class="hm" data-act="heft-gehe" data-p="${p}" aria-label="${esc(t)}">${ic}</button>`).join('')}</nav>
    <div class="heft-haupt">
      <div class="heft-buch-rahmen"><div class="heft-buch" id="heft"><div class="heft-seiten" id="heft-seiten"></div></div>
        <div class="heft-pfeile"><button class="icon-btn" data-act="heft-blatt" data-d="-1" aria-label="Zurückblättern">${ICON.prev}</button>
          <span class="heft-wo" id="heft-wo"></span>
          <button class="icon-btn" data-act="heft-blatt" data-d="1" aria-label="Weiterblättern">${ICON.next}</button></div></div>
      <section class="heft-stapel" id="heft-stapel"></section>
    </div>
  </div>`;
}
/* Aufgeschlagene Seiten, Stapel und Pfeile zeichnen (nach jedem Einkleben, Blättern, Drehen des Geräts) */
function heftZeigen() {
  const P = heftSeiten(), box = document.getElementById('heft-seiten');
  if (!box) return;
  HF.i = Math.min(heftStart(HF.i, P), P.length - 1);
  const sicht = heftSicht(HF.i, P), doppel = sicht.length === 2;
  document.getElementById('heft').classList.toggle('doppel', doppel);
  box.innerHTML = sicht.map(k => `<div class="hs-platz">${heftSeiteHTML(k == null ? null : P[k], k)}</div>`).join('');
  document.getElementById('heft-stapel').innerHTML = heftStapelHTML();
  const zahl = document.querySelector('.heft .count'), n = paniniUnit();
  if (zahl) zahl.textContent = `${unitStickers(n).filter(s => S.klebt.includes(s.id)).length}/${unitStickers(n).length}`;
  const wo = document.getElementById('heft-wo');
  if (wo) wo.textContent = HF.i === 0 ? 'Umschlag' : `Seite ${sicht.filter(k => k != null).join('–')} von ${P.length - 1}`;
  document.querySelectorAll('[data-act="heft-blatt"]').forEach(b => { b.disabled = +b.dataset.d < 0 ? HF.i === 0 : sicht[sicht.length - 1] == null || sicht[sicht.length - 1] >= P.length - 1; });
  document.querySelectorAll('.heft-marken .hm').forEach(b => { const p = +b.dataset.p; b.classList.toggle('on', sicht.includes(p)); });
}
/* Blättern: d = ±1 (eine Doppelseite bzw. Seite) oder ziel = Seite. Wie beim Sammelbuch in zwei Hälften: die alte Seite dreht
   sich bis senkrecht zum Rücken hoch, dann legt sich die neue von dort auf die andere Seite (kein backface-visibility nötig –
   das kennt WebKit unter Windows nicht). Eine Seite (Handy, iPad hoch): die alte klappt weg bzw. die neue herein. */
function heftBlaettern(d, ziel) {
  if (HF.busy) return;
  const P = heftSeiten(), doppel = heftDoppel(), von = heftStart(HF.i, P);
  let nach = ziel != null ? heftStart(ziel, P) : doppel ? (von === 0 ? (d > 0 ? 1 : 0) : von + 2 * d) : von + d;
  nach = Math.max(0, Math.min(nach, doppel ? heftStart(P.length - 1, P) : P.length - 1));
  if (nach === von) return;
  const vor = nach > von, box = document.getElementById('heft-seiten');
  const alt = heftSicht(von, P), neu = heftSicht(nach, P);
  HF.i = nach;
  if (!box || reduced() || (doppel && (von === 0 || nach === 0))) {    // Heft auf- oder zuklappen: kurz einblenden statt blättern
    heftZeigen();
    if (box && !reduced()) { Sound.fx('blaettern'); box.classList.remove('auf'); void box.offsetWidth; box.classList.add('auf'); }
    return;
  }
  HF.busy = true;
  Sound.fx('blaettern');
  const platz = k => `<div class="hs-platz">${heftSeiteHTML(k == null ? null : P[k], k)}</div>`;
  const teil = (k, cls) => `<div class="hblatt ${cls}">${heftSeiteHTML(k == null ? null : P[k], k)}</div>`;
  let unten, blatt;
  if (doppel) {
    unten = vor ? [alt[0], neu[1]] : [neu[0], alt[1]];
    blatt = vor ? teil(alt[1], 'r hoch-vor') + teil(neu[0], 'l runter-vor') : teil(alt[0], 'l hoch-zurueck') + teil(neu[1], 'r runter-zurueck');
  } else {
    unten = vor ? [neu[0]] : [alt[0]];
    blatt = teil(vor ? alt[0] : neu[0], vor ? 'ganz weg' : 'ganz her');
  }
  box.innerHTML = unten.map(platz).join('') + blatt;
  const fertig = () => { if (!HF.busy) return; HF.busy = false; heftZeigen(); };
  const letzte = [...box.querySelectorAll('.hblatt')].pop();
  letzte.addEventListener('animationend', e => { if (e.target === letzte) fertig(); });
  setTimeout(fertig, 900);
}
function heftWaehle(id) {
  HF.sel = HF.sel === id ? null : id;
  const P = heftSeiten(), p = seiteVon(P, id);
  if (HF.sel && !heftSicht(HF.i, P).includes(p)) heftBlaettern(0, p); else heftZeigen();
  const heft = document.getElementById('heft');                 // Handy: der Stapel liegt unter dem Heft – das Heft wieder ins Bild
  if (HF.sel && heft) heft.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  if (HF.sel) { Sound.say(id); setTimeout(() => { const z = document.querySelector('.hslot.ziel'); if (z && z.scrollIntoView) z.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 700); }
}
function heftEinkleben(id, leise) {
  if (S.klebt.includes(id) || !S.stickers.includes(id)) return;
  S.klebt.push(id);
  S.neu = S.neu.filter(x => x !== id);
  if (HF.sel === id) HF.sel = null;
  save();
  if (leise) return;
  heftZeigen();
  const el = document.querySelector(`.hslot.drin[data-id="${CSS.escape(id)}"]`);
  if (el && !reduced()) { el.classList.add('frisch'); burst(el, 12); }
  Sound.fx('kleben');
  if (voiceOn()) Sound.say([{ pause: 250 }, id]);
  checkComplete(paniniUnit());
}
function heftPlatz(id, btn) {
  if (S.stickers.includes(id)) return heftEinkleben(id);           // man hat ihn: gleich einkleben
  nope(btn);
  const kopf = document.querySelector('.hst-kopf span');
  if (kopf) kopf.textContent = HF.sel ? `Das ist Platz ${NUM[id]} – dein Sticker gehört auf Platz ${NUM[HF.sel]}.` : `Nr. ${NUM[id]} hast du noch nicht. Öffne Päckchen oder tausche Doppelte!`;
  Sound.say(id);
}
/* Wischen auf dem Heft = blättern */
app.addEventListener('pointerdown', e => { if (view.name === 'album' && F.code === 'en' && e.target.closest('#heft')) HF.swipe = { x: e.clientX, y: e.clientY, t: performance.now() }; });
window.addEventListener('pointerup', e => {
  const s = HF.swipe; HF.swipe = null;
  if (!s || view.name !== 'album') return;
  const dx = e.clientX - s.x, dy = e.clientY - s.y;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy) && performance.now() - s.t < 800) heftBlaettern(dx < 0 ? 1 : -1);
});
window.addEventListener('resize', () => { if (view.name === 'album' && F.code === 'en' && !HF.busy) heftZeigen(); });
window.addEventListener('resize', () => { if (view.name === 'montre') montreGroesse(); });

/* ----------------------------------------------------------- Sammelbuch
   Wie beim Rechentiger und Wörtli-Panda (2026-10-26): ein Buch zum freien Einkleben der Léo-Sticker (ohne Panini-Karten) – aus dem Stapel unten auf eine Seite
   ziehen (oder antippen), verschieben, drehen (Knöpfe oder zwei Finger), wieder ablösen. Blättern mit den Pfeilen, Wischen
   oder den Pfeiltasten. Breiter Bildschirm: Doppelseite, sonst eine Seite. Jeder Sticker lässt sich genau einmal einkleben.
   Überarbeitet 2026-10-28 nach einem Video vom iPad (in allen drei Apps gleich): Blättern ohne Flackern (blaettern), Sticker
   ohne Aufblitzen (einkleben), Ziehen mit dem Finger auf iPhone/iPad (»Ziehen«). */
const BK = { busy: false, pend: null, drag: null, swipe: null, roll: null, rollRaf: 0, sel: null, L: null, from: 'home', nr: 0, schluck: false };
const STICKER_BREITE = 0.32;                  // Anteil der Seitenbreite (gleich wie .pst in style.css)
const stickerBild = s => img(s);
const stickerName = s => STICKER[s].de;
const eingeklebt = () => S.buch.placed.filter(x => S.stickers.includes(x.s));
const buchAlle = () => S.stickers.filter(buchSticker);                                    // nur Léo-Sticker, keine Panini-Karten
const freieSticker = () => buchAlle().filter(s => !S.buch.placed.some(x => x.s === s)).reverse();      // der neuste zuerst
const buchStand = () => (buchAlle().length ? `${eingeklebt().length} von ${buchAlle().length} Stickern eingeklebt` : 'Hier klebst du deine Sticker ein');
const buchKnopfHTML = (cls = '', title = 'Mein Sammelbuch') => `<button class="book-banner ${cls}" data-act="buch">
  <span class="bb-book" aria-hidden="true">${ICON.book}</span><span class="bb-text"><b>${title}</b><small>${buchStand()}</small></span>${ICON.fwd}</button>`;
function seiteInfo(p) {
  if (p === 0) return { art: 'umschlag' };
  if (p === 1) return { art: 'exlibris' };
  if (p === 2) return { art: 'titel' };
  return { art: 'szene', szene: Math.floor((p - 3) / 2), links: (p - 3) % 2 === 0, nr: p - 2 };
}
/* Doppelseiten: 0 = zu (nur der Umschlag, rechts), 1 = Seiten 1 + 2, 2 = 3 + 4 … */
const blattVon = p => (p === 0 ? 0 : Math.ceil(p / 2));
const seitenVon = s => (s === 0 ? [null, 0] : [2 * s - 1, 2 * s]);
const LETZTES_BLATT = blattVon(BUCH_SEITEN - 1);
const knoten = html => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };   // lädt die Bilder schon
const pstEl = s => document.querySelector(`#book .spread .pst[data-s="${CSS.escape(s)}"]`);

function buchHTML() {
  return `<div class="screen buch" id="buch">
    <header class="bar">
      <button class="icon-btn" data-act="buch-zu" aria-label="Zurück">${ICON.back}</button>
      <h1 class="bar-title">Sammelbuch</h1>
      <span class="count" id="buch-count"></span>
    </header>
    <div class="stage" id="stage"><div class="book" id="book"></div></div>
    <nav class="buch-nav">
      <button class="icon-btn" data-act="blatt" data-d="-1" id="blatt-zurueck" aria-label="Zurückblättern">${ICON.back}</button>
      <span class="buch-wo" id="buch-wo"></span>
      <button class="icon-btn" data-act="blatt" data-d="1" id="blatt-vor" aria-label="Weiterblättern">${ICON.fwd}</button>
    </nav>
    <section class="tray" id="tray" aria-label="Deine Sticker zum Einkleben"></section>
    <div class="st-tools" id="st-tools" hidden>
      <button data-act="st-rot" data-d="-15" aria-label="Nach links drehen">${ICON.rotL}</button>
      <button data-act="st-rot" data-d="15" aria-label="Nach rechts drehen">${ICON.rotR}</button>
      <button class="weg" data-act="st-weg">${ICON.peel}<span>Ablösen</span></button>
    </div>
  </div>`;
}
function oeffneBuch() {
  BK.from = view.name === 'album' ? 'album' : 'home';
  Sound.preload(['blaettern', 'kleben', 'abloesen', FP('buch_start'), FP('buch_klebt'), FP('buch_leer')]);
  nav('buch');
  if (!S.buch.seen) { S.buch.seen = true; save(); leo(FP('buch_start')); }        // die Erklärung nur beim ersten Mal
  else if (buchAlle().length && !freieSticker().length) leo(FP('buch_leer'));
}
function buchZeigen() { zeichneStapel(); zeichneBuch(); }          // zuerst der Stapel: seine Höhe bestimmt die Buchgrösse
function buchAufraeumen() {
  if (BK.drag) BK.drag.g.remove();
  stoppeRollen();
  Object.assign(BK, { drag: null, pend: null, swipe: null, roll: null, sel: null, busy: false, nr: BK.nr + 1 });
}
/* Wie gross wird eine Seite? Seiten sind 3 : 4 (hoch). Doppelseite, wenn genug Breite da ist (iPad quer, PC). */
function buchMasse() {
  const st = document.getElementById('stage'), W = st.clientWidth, H = st.clientHeight - 20;
  const doppel = W >= 640 && W / H >= 1.15;
  const pw = Math.floor(Math.max(120, doppel ? Math.min(W / 2 - 16, H * 0.75) : Math.min(W - 20, H * 0.75)));
  return { doppel, pw, ph: Math.round(pw / 0.75) };
}
const masseNeu = () => { const L = buchMasse(); return !BK.L || L.pw !== BK.L.pw || L.doppel !== BK.L.doppel; };
/* Das ganze Buch neu – nur beim Öffnen, bei einer neuen Bildschirmgrösse und ohne Animationen; sonst wird nur verschoben */
function zeichneBuch() {
  const book = document.getElementById('book');
  if (!book) return;
  const L = BK.L = buchMasse(), s = blattVon(S.buch.p);
  const [l, r] = L.doppel ? seitenVon(s) : [null, S.buch.p];
  book.className = `book ${L.doppel ? 'doppel' : 'einzel'}${L.doppel && s === 0 ? ' zu' : ''}`;
  book.style.setProperty('--pw', `${L.pw}px`);
  book.style.setProperty('--ph', `${L.ph}px`);
  book.innerHTML = `<div class="spread">${L.doppel ? seiteHTML(l, 'links') : ''}${seiteHTML(r, L.doppel ? 'rechts' : 'solo')}</div>`;
  buchLeiste();
}
/* Pfeile, »Seite … · …«, Zähler oben rechts und Werkzeug – passend zur aufgeschlagenen Seite */
function buchLeiste() {
  const L = BK.L, s = blattVon(S.buch.p);
  document.getElementById('blatt-vor').disabled = L.doppel ? s >= LETZTES_BLATT : S.buch.p >= BUCH_SEITEN - 1;
  document.getElementById('blatt-zurueck').disabled = S.buch.p === 0;
  document.getElementById('buch-wo').textContent = woText(L.doppel, s);
  const n = eingeklebt().length, c = document.getElementById('buch-count');
  c.textContent = `${n}/${buchAlle().length}`;
  c.setAttribute('aria-label', `${n} von ${buchAlle().length} Stickern eingeklebt`);
  if (BK.sel != null && !pstEl(BK.sel)) BK.sel = null;
  zeigeWerkzeug();
}
function woText(doppel, s) {
  const p = S.buch.p;
  if (p === 0) return 'Umschlag';
  if (doppel ? s === 1 : p <= 2) return doppel ? 'Vorne im Buch' : p === 1 ? 'Dieses Buch gehört …' : 'Titelseite';
  const a = seiteInfo(doppel ? 2 * s - 1 : p);
  return doppel ? `Seite ${a.nr}–${a.nr + 1} · ${SZENEN[a.szene][1]}` : `Seite ${a.nr} von ${2 * SZENEN.length} · ${SZENEN[a.szene][1]}`;
}
const pstHTML = x => `<img class="pst${BK.sel === x.s ? ' sel' : ''}" data-act="pst" data-s="${x.s}" src="${stickerBild(x.s)}" alt="${esc(stickerName(x.s))}" draggable="false" style="left:${x.x}%;top:${x.y}%;--r:${x.r}deg">`;
/* Eine Seite mit ihren Stickern (zuletzt geklebt = zuoberst) */
function seiteHTML(p, seite) {
  if (p == null) return `<div class="page ${seite} leer"></div>`;
  const a = seiteInfo(p);
  if (a.art === 'umschlag') {
    return `<div class="page ${seite} umschlag" data-act="buch-auf" style="background-image:url(${img('buch_umschlag')})">
      <span class="u-titel"><small>Mein</small><b>Frosch-Sammelbuch</b></span>
      <span class="u-bild"><img src="${img(FP('hallo'))}" alt=""></span>
      <span class="u-name">${esc(name())}</span>
    </div>`;
  }
  let inhalt = '', stil = '', cls = a.art;
  if (a.art === 'exlibris') {
    inhalt = `<div class="exlibris-rahmen"><img src="${img(FP('hallo'))}" alt=""><span class="ex-klein">Dieses Buch gehört</span>
      <span class="ex-name">${esc(name()) || '…………'}</span><span class="ex-deko">${ICON.star}${ICON.star}${ICON.star}</span></div>`;
  } else if (a.art === 'titel') {
    inhalt = `<div class="titel-inhalt"><span class="t-klein">Mein</span><span class="t-gross">Frosch-Sammelbuch</span><img src="${img(FP('jubel'))}" alt="">
      <span class="t-text">Zieh deine Sticker von unten auf eine Seite und kleb sie ein, wo du willst. Tippst du einen an, kannst du ihn drehen oder ablösen.</span></div>`;
  } else {
    stil = ` style="background-image:url(${img('seite_' + SZENEN[a.szene][0])})"`;
    cls += a.links ? ' halb-l' : ' halb-r';
    inhalt = `${a.links ? `<span class="szene-name">${SZENEN[a.szene][1]}</span>` : ''}<span class="seiten-nr">${a.nr}</span>`;
  }
  const st = S.buch.placed.filter(x => x.p === p && S.stickers.includes(x.s));
  return `<div class="page ${seite} ${cls}" data-p="${p}"${stil}>${inhalt}${st.map(pstHTML).join('')}<i class="falz" aria-hidden="true"></i></div>`;
}
const stapelKnopfHTML = s => `<button class="tray-st" data-act="tray-st" data-s="${s}" aria-label="${esc(stickerName(s))} einkleben"><img src="${stickerBild(s)}" alt="" draggable="false"></button>`;
function zeichneStapel() {
  const t = document.getElementById('tray');
  if (!t) return;
  const frei = freieSticker();
  t.innerHTML = frei.length
    ? `<div class="tray-kopf"><b>Deine Sticker (${frei.length})</b><span>Nach oben auf eine Seite ziehen oder antippen</span></div>
      <div class="tray-row">${frei.map(stapelKnopfHTML).join('')}</div>`
    : `<p class="tray-leer">${buchAlle().length ? 'Alle deine Sticker sind eingeklebt. Neue bekommst du, wenn du Wörter lernst.' : 'Noch keine Léo-Sticker. Übe mit Léo – dann bekommst du den ersten! (Die Fussball-Sticker bleiben im Album.)'}</p>`;
}
/* Stapel ohne ihn neu zu zeichnen: einen Sticker herausnehmen / zurücklegen (bild = sein <img>, wird wiederverwendet) */
function stapelWeg(s) {
  const b = document.querySelector(`#tray .tray-st[data-s="${CSS.escape(s)}"]`), n = freieSticker().length;
  if (b) b.remove();
  if (!n || !b) { zeichneStapel(); if (masseNeu()) zeichneBuch(); return; }
  document.querySelector('#tray .tray-kopf b').textContent = `Deine Sticker (${n})`;
}
function stapelDazu(s, bild) {
  const row = document.querySelector('#tray .tray-row'), frei = freieSticker();
  if (!row) { zeichneStapel(); if (masseNeu()) zeichneBuch(); return; }
  const b = knoten(stapelKnopfHTML(s)), i = frei.indexOf(s), nach = frei.slice(i + 1).map(x => row.querySelector(`.tray-st[data-s="${CSS.escape(x)}"]`)).find(Boolean);
  if (bild) {
    ['class', 'style', 'data-act', 'data-s'].forEach(a => bild.removeAttribute(a));
    bild.alt = '';
    b.firstElementChild.replaceWith(bild);
  }
  row.insertBefore(b, nach || null);
  document.querySelector('#tray .tray-kopf b').textContent = `Deine Sticker (${frei.length})`;
}

/* ---- Blättern (neu 2026-10-28): das Blatt hebt sich vom Buchrücken, steht senkrecht und legt sich auf die andere Seite.
   Das sind zwei flache Hälften nacheinander (.halb.hoch, dann .halb.runter) statt einer 3D-Karte mit Vorder- und Rückseite:
   bei der Karte liess Safari auf dem iPad die Rückseite gespiegelt durchscheinen und zeigte am Ende kurz die alte Seite.
   Nichts wird neu gezeichnet: die aufgeschlagene Seite wird zum Blatt, das Blatt am Ende wieder zur Seite. Neue Seiten werden
   vorher fertig geladen (decode), damit kein Bild und kein Sticker nachträglich aufblitzt. danach = was nach dem Blättern kommt. */
const BLATT_MS = 700;                          // beide Hälften zusammen (style.css: je .35s)
function blaettern(d, danach) {
  if (BK.busy || BK.drag || !BK.L) return;
  const L = BK.L, p0 = S.buch.p;
  let p1;
  if (L.doppel) {
    const s1 = blattVon(p0) + d;
    if (s1 < 0 || s1 > LETZTES_BLATT) return;
    p1 = s1 === 0 ? 0 : 2 * s1 - 1;
  } else {
    p1 = p0 + d;
    if (p1 < 0 || p1 >= BUCH_SEITEN) return;
  }
  waehle(null);
  S.buch.p = p1;
  save();
  if (reduced()) { Sound.fx('blaettern'); zeichneBuch(); if (danach) danach(); return; }
  BK.busy = true;
  const nr = ++BK.nr, book = document.getElementById('book'), spread = book.querySelector('.spread');
  book.classList.add('blaettert');
  // hoch = aufgeschlagene Seite, die sich hebt; unten = neue Seite darunter; runter = Seite, die sich hinlegt und am Ende ersetzt
  let hoch = null, unten = null, runter = null, ersetzt = null, art;
  if (L.doppel) {
    const [l1, r1] = seitenVon(blattVon(p1)), [links, rechts] = spread.children;
    if (d > 0) { art = 'vor'; hoch = rechts; unten = knoten(seiteHTML(r1, 'rechts')); runter = knoten(seiteHTML(l1, 'links')); ersetzt = links; }
    else { art = 'zurueck'; hoch = links; unten = knoten(seiteHTML(l1, 'links')); runter = knoten(seiteHTML(r1, 'rechts')); ersetzt = rechts; }
  } else if (d > 0) { art = 'weg'; hoch = spread.firstElementChild; unten = knoten(seiteHTML(p1, 'solo')); }
  else { art = 'her'; runter = knoten(seiteHTML(p1, 'solo')); ersetzt = spread.firstElementChild; }
  bilderBereit([unten, runter]).then(() => {
    if (nr !== BK.nr || !book.isConnected) return;
    Sound.fx('blaettern');
    const leaf = document.createElement('div');
    leaf.className = `leaf ${art}`;
    if (hoch) { hoch.replaceWith(unten); leaf.appendChild(document.createElement('div')).className = 'halb hoch'; leaf.lastChild.appendChild(hoch); }
    if (runter) { leaf.appendChild(document.createElement('div')).className = 'halb runter'; leaf.lastChild.appendChild(runter); }
    book.appendChild(leaf);
    if (L.doppel) book.classList.toggle('zu', blattVon(p1) === 0);              // zuklappen / aufklappen: das Buch rutscht in die Mitte
    document.getElementById('buch-wo').textContent = woText(L.doppel, blattVon(p1));
    let fertig = false;
    const ende = () => {
      if (fertig || nr !== BK.nr) return;
      fertig = true;
      if (runter) ersetzt.replaceWith(runter);
      leaf.remove();
      book.classList.remove('blaettert');
      BK.busy = false;
      buchLeiste();
      if (danach && view.name === 'buch') danach();
    };
    const letzte = leaf.lastChild;
    leaf.addEventListener('animationend', e => { if (e.target === letzte && e.animationName.startsWith('halb')) ende(); });
    setTimeout(ende, BLATT_MS + 250);                                          // falls kein animationend kommt
  });
}
/* Wartet, bis die Bilder der Seiten entpackt sind (höchstens ms), damit sie beim Blättern gleich ganz da sind */
function bilderBereit(seiten, ms = 400) {
  const warte = i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve());
  const jobs = [];
  seiten.filter(Boolean).forEach(e => {
    e.querySelectorAll('img').forEach(i => jobs.push(warte(i)));
    const bg = /url\(["']?([^"')]+)/.exec(e.style.backgroundImage || '');
    if (bg) { const i = new Image(); i.src = bg[1]; jobs.push(warte(i)); }
  });
  return Promise.race([Promise.all(jobs), new Promise(res => setTimeout(res, ms))]);
}

/* ---- Einkleben, auswählen, drehen, ablösen. Seit 2026-10-28 ohne das Buch neu zu zeichnen (sonst blitzten auf dem iPad alle
   Sticker kurz auf): das Bild, das man gezogen oder angetippt hat, wird selbst zum eingeklebten Sticker. ---- */
function einkleben(s, p, x, y, r, bild) {
  const alt = S.buch.placed.findIndex(i => i.s === s), neu = alt < 0;
  const item = neu ? { s } : S.buch.placed.splice(alt, 1)[0];
  Object.assign(item, { p, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, r: Math.round(r) });
  S.buch.placed.push(item);                    // zuletzt geklebt = zuoberst
  save();
  Sound.fx('kleben');
  BK.sel = null;
  const e = pstEl(s) || (bild && bild.tagName === 'IMG' ? bild : knoten(pstHTML(item)));
  e.className = 'pst';
  e.style.cssText = `left:${item.x}%;top:${item.y}%;--r:${item.r}deg`;
  Object.assign(e.dataset, { act: 'pst', s });
  e.alt = stickerName(s);
  e.draggable = false;
  const seite = document.querySelector(`#book .spread .page[data-p="${p}"]`);
  if (seite) seite.insertBefore(e, seite.querySelector('.falz'));
  if (neu) stapelWeg(s);
  if (!reduced()) { void e.offsetWidth; e.classList.add('klebt'); }
  buchLeiste();
  if (neu && eingeklebt().length === 1) leo(FP('buch_klebt'));        // beim allerersten Sticker
}
/* Antippen im Stapel: auf die sichtbare Seite mit weniger Stickern, ungefähr in die Mitte */
function antippenEinkleben(s) {
  if (BK.schluck) { BK.schluck = false; return; }           // das »click« am Ende von Ziehen/Scrollen (Maus) zählt nicht
  if (BK.busy || BK.drag) return;
  if (S.buch.p === 0) { blaettern(1, () => antippenEinkleben(s)); return; }
  const ziel = [...document.querySelectorAll('#book .spread .page[data-p]')].map(e => +e.dataset.p).filter(p => p > 0)
    .map(p => ({ p, n: S.buch.placed.filter(x => x.p === p).length })).sort((a, b) => a.n - b.n || b.p - a.p)[0];
  const b = document.querySelector(`#tray .tray-st[data-s="${CSS.escape(s)}"] img`);
  if (ziel) einkleben(s, ziel.p, 30 + Math.random() * 40, 30 + Math.random() * 40, Math.random() * 20 - 10, b);
}
function waehle(s) {
  BK.sel = s;
  document.querySelectorAll('#book .pst.sel').forEach(e => e.classList.remove('sel'));
  const el = s != null && pstEl(s);
  if (el) el.classList.add('sel'); else BK.sel = null;
  zeigeWerkzeug();
}
/* Die kleine Leiste über dem gewählten Sticker: drehen, ablösen */
function zeigeWerkzeug() {
  const t = document.getElementById('st-tools');
  if (!t) return;
  const el = BK.sel != null && pstEl(BK.sel);
  t.hidden = !el;
  if (!el) return;
  const r = el.getBoundingClientRect(), vw = document.documentElement.clientWidth;
  let top = r.top - t.offsetHeight - 10;
  if (top < 8) top = r.bottom + 10;
  t.style.left = `${Math.max(8, Math.min(vw - t.offsetWidth - 8, r.left + r.width / 2 - t.offsetWidth / 2))}px`;
  t.style.top = `${top}px`;
}
function drehen(d) {
  const x = S.buch.placed.find(i => i.s === BK.sel);
  if (!x) return;
  x.r = ((x.r + d + 540) % 360) - 180;
  save();
  sfx.tap();
  const el = pstEl(BK.sel);
  if (el) el.style.setProperty('--r', `${x.r}deg`);
  zeigeWerkzeug();
}
function abloesen(s, leise) {
  const k = S.buch.placed.findIndex(i => i.s === s);
  if (k < 0) return;
  S.buch.placed.splice(k, 1);
  save();
  if (leise) sfx.tap(); else Sound.fx('abloesen');
  BK.sel = null;
  const e = pstEl(s);
  stapelDazu(s, e);
  if (e && e.closest('#book')) e.remove();
  buchLeiste();
}

/* ---- Ziehen: mit einem Finger (oder der Maus) verschieben, ein zweiter Finger dreht.
   iPhone/iPad (2026-10-28): Safari nahm das Ziehen aus dem Stapel als Scrollen und brach es ab (pointercancel). Darum
   scrollt der Stapel jetzt selbst (touch-action: none in style.css): seitwärts wischen = Stapel scrollen, nach oben ziehen =
   Sticker nehmen. Solange etwas gezogen wird, verhindert touchmove zusätzlich jedes Scrollen der Seite. ---- */
const punkt = e => ({ x: e.clientX, y: e.clientY });
app.addEventListener('pointerdown', e => {
  if (view.name !== 'buch') return;
  BK.schluck = false;
  if (BK.busy) return;
  if (BK.drag) {                                // zweiter Finger: ab jetzt wird gedreht
    if (e.pointerType === 'touch' && BK.drag.ptr.size === 1) { BK.drag.ptr.set(e.pointerId, punkt(e)); BK.drag.w0 = null; }
    return;
  }
  if (BK.roll) return;
  stoppeRollen();
  const tray = e.target.closest('.tray-st'), pst = e.target.closest('#book .spread .pst'), row = e.target.closest('.tray-row');
  if (tray) BK.pend = { art: 'neu', s: tray.dataset.s, el: tray, row, id: e.pointerId, ...punkt(e) };
  else if (pst) { BK.pend = { art: 'zug', s: pst.dataset.s, el: pst, id: e.pointerId, ...punkt(e) }; e.preventDefault(); }
  else if (row) rollStart({ row, id: e.pointerId, ...punkt(e) });
  else if (e.target.closest('#book')) BK.swipe = { id: e.pointerId, ...punkt(e) };
  if (!e.target.closest('.st-tools, #book .pst')) waehle(null);
});
window.addEventListener('pointermove', e => {
  if (view.name !== 'buch') return;
  const pd = BK.pend;
  if (pd && e.pointerId === pd.id) {
    const dx = e.clientX - pd.x, dy = e.clientY - pd.y;
    if (pd.art === 'neu') {             // schräg nach oben (auch flach, zum Buch auf dem breiten iPad): den Sticker nehmen
      const weit = Math.hypot(dx, dy), scrollt = pd.row && pd.row.scrollWidth > pd.row.clientWidth + 2;
      if (weit > 8 && (!scrollt || -dy >= Math.abs(dx) * 0.35 || (weit > 24 && dy < 0))) ziehStart(pd, e);
      else if ((Math.abs(dx) > 10 && Math.abs(dy) < Math.abs(dx) * 0.35) || weit > 24) { BK.pend = null; rollStart(pd); }   // seitwärts: Stapel scrollen
    } else if (Math.hypot(dx, dy) > 6) ziehStart(pd, e);
  }
  if (BK.roll && e.pointerId === BK.roll.id) rollen(e);
  const dr = BK.drag;
  if (dr && dr.ptr.has(e.pointerId)) { dr.ptr.set(e.pointerId, punkt(e)); ziehBewegen(); }
}, { passive: true });
// Safari (iPhone/iPad): solange im Buch etwas gezogen, gewischt oder gescrollt wird, nicht die Seite verschieben
document.addEventListener('touchmove', e => {
  if (view.name === 'buch' && (BK.pend || BK.drag || BK.roll || BK.swipe) && e.cancelable) e.preventDefault();
}, { passive: false });
/* Den Stapel mit dem Finger scrollen, mit etwas Schwung beim Loslassen */
function rollStart(pd) { BK.roll = { id: pd.id, row: pd.row, x: pd.x, left: pd.row.scrollLeft, lx: pd.x, t: performance.now(), v: 0 }; }
function rollen(e) {
  const ro = BK.roll, t = performance.now(), dt = t - ro.t;
  if (dt > 0) ro.v = 0.7 * ((ro.lx - e.clientX) / dt) + 0.3 * ro.v;       // Pixel pro Millisekunde
  ro.t = t; ro.lx = e.clientX;
  ro.row.scrollLeft = ro.left - (e.clientX - ro.x);
}
function rollEnde() {
  const ro = BK.roll;
  BK.roll = null;
  BK.schluck = true;
  let v = performance.now() - ro.t > 90 ? 0 : ro.v, t0 = performance.now();
  const schritt = t => {
    const dt = t - t0; t0 = t;
    ro.row.scrollLeft += v * dt;
    v *= Math.pow(0.995, dt);
    BK.rollRaf = Math.abs(v) > 0.02 && ro.row.isConnected ? requestAnimationFrame(schritt) : 0;
  };
  if (Math.abs(v) > 0.05) BK.rollRaf = requestAnimationFrame(schritt);
}
function stoppeRollen() { if (BK.rollRaf) cancelAnimationFrame(BK.rollRaf); BK.rollRaf = 0; }
function ziehStart(pd, e) {
  BK.pend = null;
  const zug = pd.art === 'zug', x = zug && S.buch.placed.find(i => i.s === pd.s);
  if (zug && !x) return;
  const size = BK.L.pw * STICKER_BREITE;
  let off = { x: 0, y: size * 0.3 };          // ein neuer Sticker hängt etwas über dem Finger, damit man ihn sieht
  if (zug) {
    const r = pd.el.getBoundingClientRect();
    off = { x: pd.x - (r.left + r.width / 2), y: pd.y - (r.top + r.height / 2) };
    pd.el.style.visibility = 'hidden';
  } else pd.el.classList.add('weg');
  const g = document.createElement('img');
  g.className = 'ghost'; g.alt = ''; g.draggable = false; g.src = stickerBild(pd.s);
  g.style.width = `${size}px`;
  fxRoot.appendChild(g);
  BK.drag = { art: pd.art, s: pd.s, el: pd.el, g, off, r: zug ? x.r : Math.round(Math.random() * 16 - 8),
    ptr: new Map([[pd.id, punkt(e)]]), haupt: pd.id, w0: null, r0: 0, cx: 0, cy: 0 };
  waehle(null);
  Sound.fx('abloesen');
  ziehBewegen();
}
function ziehBewegen() {
  const dr = BK.drag, pts = [...dr.ptr.values()];
  if (pts.length >= 2) {
    const w = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180 / Math.PI;
    if (dr.w0 == null) { dr.w0 = w; dr.r0 = dr.r; }
    dr.r = Math.round(dr.r0 + w - dr.w0);
  }
  const h = dr.ptr.get(dr.haupt) || pts[0];
  dr.cx = h.x - dr.off.x; dr.cy = h.y - dr.off.y;
  dr.g.style.transform = `translate3d(${dr.cx}px, ${dr.cy}px, 0) translate(-50%, -50%) rotate(${dr.r}deg) scale(1.08)`;
  const ziel = zielBei(dr.cx, dr.cy, dr.art);
  document.querySelectorAll('#buch .ziel').forEach(e => { if (e !== ziel) e.classList.remove('ziel'); });
  if (ziel) ziel.classList.add('ziel');
}
/* Wohin würde der Sticker jetzt geklebt? Eine Seite (nicht der Umschlag) – oder zurück in den Stapel */
function zielBei(x, y, art) {
  for (const e of document.elementsFromPoint(x, y)) {
    if (e.closest('#tray')) return art === 'zug' ? document.getElementById('tray') : null;
    const p = e.closest('#book .spread .page[data-p]');
    if (p && +p.dataset.p > 0) return p;
  }
  return null;
}
function buchLos(e) {
  if (view.name !== 'buch') return;
  if (BK.pend && e.pointerId === BK.pend.id) BK.pend = null;          // nur getippt: das macht »click«
  if (BK.roll && e.pointerId === BK.roll.id) rollEnde();
  const sw = BK.swipe;
  if (sw && e.pointerId === sw.id) {
    BK.swipe = null;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (e.type === 'pointerup' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) blaettern(dx < 0 ? 1 : -1);
  }
  const dr = BK.drag;
  if (!dr || !dr.ptr.has(e.pointerId)) return;
  dr.ptr.delete(e.pointerId);
  dr.w0 = null;
  if (e.pointerId === dr.haupt && dr.ptr.size) {      // der erste Finger ist weg: der andere zieht weiter
    const [id, p] = [...dr.ptr.entries()][0];
    dr.haupt = id; dr.off = { x: p.x - dr.cx, y: p.y - dr.cy };
  }
  if (!dr.ptr.size) ziehEnde(e.type === 'pointercancel');
}
window.addEventListener('pointerup', buchLos);
window.addEventListener('pointercancel', buchLos);
function ziehEnde(abbruch) {
  const dr = BK.drag;
  BK.drag = null;
  BK.schluck = true;
  document.querySelectorAll('#buch .ziel').forEach(e => e.classList.remove('ziel'));
  const ziel = abbruch ? null : zielBei(dr.cx, dr.cy, dr.art);
  if (ziel && ziel.dataset.p) {                                        // der gezogene Sticker (bzw. sein Bild) wird eingeklebt
    const r = ziel.getBoundingClientRect(), fit = v => Math.min(94, Math.max(6, v));
    if (dr.art === 'zug') dr.g.remove();
    einkleben(dr.s, +ziel.dataset.p, fit((dr.cx - r.left) / r.width * 100), fit((dr.cy - r.top) / r.height * 100), dr.r, dr.art === 'zug' ? dr.el : dr.g);
    return;
  }
  dr.g.remove();
  if (ziel && dr.art === 'zug') abloesen(dr.s, true);         // in den Stapel gezogen = abgelöst
  else {                                                         // daneben: alles bleibt, wie es war
    dr.el.style.visibility = '';
    dr.el.classList.remove('weg');
    sfx.tap();
  }
}
window.addEventListener('resize', () => { if (view.name === 'buch' && !BK.busy && !BK.drag && masseNeu()) zeichneBuch(); });

/* --------------------------------------------------------- Einstellungen */
let sheetOpen = null;
function openSheet(n, html) {
  sheetOpen = n;
  sheetRoot.innerHTML = `<div class="sheet-bg" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  requestAnimationFrame(() => sheetRoot.classList.add('open'));
}
function closeSheet(now) {
  if (!sheetOpen) return;
  sheetOpen = null;
  sheetRoot.classList.remove('open');
  if (now) sheetRoot.innerHTML = ''; else setTimeout(() => { if (!sheetOpen) sheetRoot.innerHTML = ''; }, 260);
}
const sw = (key, label, sub) => `<div class="set-row"><div><div class="set-label">${label}</div>${sub ? `<div class="set-sub">${sub}</div>` : ''}</div>
  <button class="switch" role="switch" aria-checked="${!!S.settings[key]}" data-act="toggle" data-key="${key}" aria-label="${label}"><i></i></button></div>`;
const seg = (key, opts) => `<div class="seg" role="radiogroup">${opts.map(([v, l]) => `<button role="radio" aria-checked="${S.settings[key] === v}" data-act="seg" data-key="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
function settingsHTML() {
  return `<div class="sheet-head"><h2>Einstellungen</h2><button class="icon-btn" data-act="close-sheet" aria-label="Schliessen">${ICON.close}</button></div>
  <div class="sheet-body">
    <section class="set-group"><h3>Name</h3>
      <input class="name-in" id="name-in" type="text" maxlength="20" autocomplete="off" placeholder="Wie heisst du?" value="${esc(S.settings.name)}">
      <p class="set-note">${F.name} schreibt deinen Namen auf die Startseite. Er bleibt nur auf diesem Gerät.</p></section>
    <section class="set-group"><h3>Üben</h3>
      <div class="set-row col"><div class="set-label">Aufgaben pro Runde mit ${F.name}</div>${seg('length', [[10, '10'], [15, '15'], [20, '20']])}</div>
      <div class="set-row col"><div class="set-label">Schreiben</div>${seg('hilfe', [['auto', 'Automatisch'], ['puzzle', 'Immer Puzzle'], ['tastatur', 'Immer Tastatur']])}
        <div class="set-sub">Automatisch: zuerst mit Puzzle, wenn das Wort sitzt mit der Tastatur.</div></div>
      <div class="set-row col"><div class="set-label">Wörtlitest</div>${seg('testLength', [[10, '10 Wörter'], [20, '20 Wörter'], [0, 'Alle Wörter']])}</div>
    </section>
    <section class="set-group"><h3>Ton</h3>
      ${sw('autoplay', 'Wörter automatisch vorlesen')}
      ${sw('voice', `${F.name} spricht`, `Lob und Hilfe auf ${F.sprache}`)}
      ${sw('sounds', 'Klänge')}
      <button class="btn" data-act="test-sound">${ICON.speaker}<span>Ton testen</span></button>
    </section>
    <div id="install-set">${installSetHTML()}</div>
    <section class="set-group"><h3>Fortschritt</h3>
      <p class="set-note">${S.round} ${S.round === 1 ? 'Runde' : 'Runden'} geübt · ${allPoints()} Lernpunkte · ${S.stickers.length} Sticker${S.tests.length ? ` · letzter Wörtlitest: ${S.tests[S.tests.length - 1].right} von ${S.tests[S.tests.length - 1].total}` : ''}.</p>
      <button class="btn danger" data-act="reset">Alles zurücksetzen</button>
    </section>
    <p class="version">Wörtli-Frosch · Stand ${esc(window.BUILD || 'dev')} · Stimme: ElevenLabs · Bilder: OpenAI · Schriften: Nunito, Andika (SIL OFL)</p>
  </div>`;
}
const confirmHTML = (title, text, yes, act) => `<div class="sheet-head"><h2>${title}</h2></div><div class="sheet-body"><p class="confirm-text">${text}</p>
  <div class="confirm-actions"><button class="btn" data-act="close-sheet">Abbrechen</button><button class="btn danger" data-act="${act}">${yes}</button></div></div>`;

/* --------------------------------------------------------------- Effekte */
function nope(el) { if (!el || reduced()) return; el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); }
const FX_COLORS = ['#5DBB2F', '#FFC83A', '#F07A1A', '#29A8C4', '#1E2A20'];
function burst(el, n) {
  if (!el) return;
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 60;
    p.className = 'spark';
    p.style.cssText = `left:${cx}px;top:${cy}px;background:${FX_COLORS[i % FX_COLORS.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
    fxRoot.appendChild(p); setTimeout(() => p.remove(), 800);
  }
}
function confetti(n) {
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = 'conf';
    p.style.cssText = `left:${Math.random() * 100}vw;background:${FX_COLORS[i % FX_COLORS.length]};--d:${1.6 + Math.random() * 1.4}s;--x:${(Math.random() - 0.5) * 160}px;--r:${Math.random() * 720}deg;animation-delay:${Math.random() * 0.5}s`;
    fxRoot.appendChild(p); setTimeout(() => p.remove(), 3600);
  }
}

/* ---------------------------------------------------------------- Tippen */
app.addEventListener('click', onClick);
sheetRoot.addEventListener('click', onClick);
packRoot.addEventListener('click', onClick);
document.getElementById('konj-root').addEventListener('click', onClick);
sheetRoot.addEventListener('input', e => { if (e.target.id === 'name-in') { S.settings.name = e.target.value.slice(0, 20); save(); } });
function onClick(e) {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const act = b.dataset.act;
  switch (act) {
    case 'hello': case 'leo': {
      sfx.tap();
      const t = document.querySelector('.hero-leo img');
      if (t && !reduced()) { t.classList.remove('bounce'); void t.offsetWidth; t.classList.add('bounce'); }
      Sound.say(line.hallo());
      break;
    }
    case 'start-leo': sfx.tap(); startLeo(); break;
    case 'sprachen': sfx.tap(); Sound.stop(); nav('start'); break;
    case 'sprache': sfx.tap(); spracheWaehlen(b.dataset.v); break;
    case 'mode': {
      sfx.tap();
      const m = b.dataset.mode;
      if (m === 'karten') { karteI = 0; nav('karten'); if (voiceOn() && S.settings.autoplay) Sound.say([FP('modus_karten'), { pause: 200 }, words()[0].id]); }
      else if (m === 'memory') startMemory();
      else if (m === 'montre') startMontre();
      else if (m === 'test') startTest();
      else startDrill(m);
      break;
    }
    case 'kj': S.tab = 'konj'; save(); sfx.tap(); nav('home', {}, false); break;
    case 'unit': S.unit = +b.dataset.unit; S.tab = ''; save(); nav('home', {}, false); break;
    case 'teil': S.teil = b.dataset.v; save(); sfx.tap(); render(); break;
    case 'album':
      sfx.tap(); albumN = b.dataset.unit ? +b.dataset.unit : S.unit; nav('album');
      if (isKaktus(albumPage())) break;                        // sein erster Satz kommt in render()
      if (!S.albumSeen) { S.albumSeen = true; save(); leo(FP('album')); }
      else if (S.stickers.length === D.stickers.length) leo(FP('album_voll'));
      break;
    case 'album-page': sfx.tap(); albumN = +b.dataset.v; render(); window.scrollTo(0, 0); break;
    case 'open-pack': openPack(+b.dataset.unit || paniniUnit()); break;
    case 'pack-tear': tearPack(); break;
    case 'pack-flip': flipCard(+b.dataset.i); break;
    case 'pack-all': flipAll(); break;
    case 'pack-close': closePack(); break;
    case 'pack-album': closePack('album'); break;
    case 'trade-open': sfx.tap(); openSheet('tausch', tradeHTML(+b.dataset.unit || albumPage())); leo(FP('echange')); break;
    case 'trade': doTrade(b.dataset.id, b); break;
    case 'sticker': sfx.sparkle(); openSheet('sticker', stickerSheetHTML(b.dataset.id)); Sound.say(b.dataset.id); break;
    case 'say-sticker': Sound.say(b.dataset.id); break;
    case 'settings': sfx.tap(); openSheet('settings', settingsHTML()); break;
    case 'close-sheet': closeSheet(); if (view.name === 'home') render(); break;
    case 'home': sfx.tap(); nav('home'); break;
    case 'say': sayWord(b.dataset.id, false); break;
    case 'say-slow': sayWord(b.dataset.id, true); break;
    case 'spell': spell(b.dataset.id); if (Q && view.name === 'task') Q.hinted = true; break;
    case 'choice': choose(b.dataset.id, b); break;
    case 'place': place(+b.dataset.i); break;
    case 'unplace': unplace(+b.dataset.i); break;
    case 'key': typeKey(b.dataset.v); break;
    case 'bksp': backspace(); break;
    case 'ok': submitTyping(); break;
    case 'next': Sound.stop(); advance(); break;
    case 'quit':
      sfx.tap();
      openSheet('quit', confirmHTML('Beenden?', 'Was du schon geübt hast, bleibt gespeichert.', 'Beenden', 'quit-yes'));
      break;
    case 'quit-yes': Q = null; Sound.stop(); nav('home'); break;
    case 'drill-mistakes': startDrill('schreiben', view.res.mistakes.map(m => m.id)); break;
    case 'karte-next': case 'karte-prev': {
      const n = words().length;
      karteI = (karteI + (act === 'karte-next' ? 1 : n - 1)) % n;
      sfx.flip(); render();
      break;
    }
    case 'liste': openSheet('liste', listeHTML()); break;
    case 'karte-go': karteI = +b.dataset.i; closeSheet(true); render(); break;
    case 'flip': flip(+b.dataset.i); break;
    case 'mt-tipp': montreTipp(e.clientX, e.clientY); montreGroesse(); break;
    case 'mt-nochmal': if (Q && Q.montre) Sound.say(montreLinie(Q.list[Q.i])); break;
    case 'mt-weiter': montreWeiter(); break;
    case 'toggle': {
      const key = b.dataset.key, val = !S.settings[key];
      S.settings[key] = val; save(); sfx.tap();
      b.setAttribute('aria-checked', String(val));
      if (!val && key === 'voice') Sound.stop();
      break;
    }
    case 'seg': {
      const key = b.dataset.key, v = ['length', 'testLength'].includes(key) ? +b.dataset.v : b.dataset.v;
      S.settings[key] = v; save(); sfx.tap();
      b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
      break;
    }
    case 'test-sound': sfx.right(3); setTimeout(() => Sound.say([FP('hallo_02'), { pause: 200 }, D.woerter[0].id]), 350); break;
    case 'reset': openSheet('reset', confirmHTML('Alles zurücksetzen?', `Alle Lernstände${F.code === 'fr' ? ', alle Sticker, das Sammelbuch und das Hauptquartier' : ' und alle Sticker'} im ${F.sprache}-Teil werden gelöscht. Das lässt sich nicht rückgängig machen.`, 'Zurücksetzen', 'reset-yes')); break;
    case 'reset-yes': S.w = {}; S.round = 0; S.tests = []; S.stickers = []; S.neu = []; S.klebt = []; S.dup = {}; S.pk = {}; S.buch = buchLaden(null); S.konj = window.Konj.blank(); S.albumSeen = false; save(); closeSheet(true); nav('home', {}, false); break;
    case 'hint-close': S.hintClosed = true; save(); refreshInstall(); break;
    case 'buch': sfx.tap(); oeffneBuch(); break;
    case 'heft-blatt': heftBlaettern(+b.dataset.d); break;
    case 'heft-gehe': sfx.tap(); heftBlaettern(0, +b.dataset.p); break;
    case 'heft-stapel': sfx.tap(); heftWaehle(b.dataset.id); break;
    case 'heft-platz': heftPlatz(b.dataset.id, b); break;
    case 'heft-karte': sfx.sparkle(); openSheet('sticker', stickerSheetHTML(b.dataset.id)); Sound.say(b.dataset.id); break;
    case 'heft-zu': sfx.tap(); heftBlaettern(0, seiteVon(heftSeiten(), b.dataset.id)); break;
    case 'heft-alle': stapel().forEach(id => heftEinkleben(id, true)); HF.sel = null; heftZeigen(); Sound.fx('kleben'); sfx.sticker(); checkComplete(paniniUnit()); break;
    case 'buch-zu': sfx.tap(); nav(BK.from); break;
    case 'blatt': blaettern(+b.dataset.d); break;
    case 'buch-auf': blaettern(1); break;
    case 'tray-st': antippenEinkleben(b.dataset.s); break;
    case 'pst': sfx.tap(); waehle(BK.sel === b.dataset.s ? null : b.dataset.s); break;
    case 'st-rot': drehen(+b.dataset.d); break;
    case 'st-weg': if (BK.sel != null) abloesen(BK.sel); break;
    case 'install': {
      const ev = installEvent;
      if (!ev) break;
      installEvent = null;
      try { ev.prompt(); ev.userChoice.then(c => { if (c && c.outcome === 'accepted') { S.installed = true; save(); } refreshInstall(); }).catch(refreshInstall); } catch (err) { refreshInstall(); }
      break;
    }
    default: if (act.startsWith('kj-')) kj().klick(act, b);          // Konjugieren (konjugieren.js)
      if (act.startsWith('ka-')) kak().klick(act, b);         // Kaktus-Album und sein Päckchen (kaktus.js)
  }
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey) return;
  if (e.target && e.target.tagName === 'INPUT') return;
  if (KAK && (KAK.packOffen() || (view.name === 'album' && !sheetOpen)) && KAK.taste(e)) return;   // Kaktus: Päckchen, Blättern
  if (KJ && !sheetOpen && (KJ.offen() || view.name === 'kjlauf')) { KJ.taste(e); return; }
  if (PK) {                                                    // Päckchen: Leertaste/Enter = aufreissen bzw. nächsten umdrehen
    if (e.key === 'Escape') closePack();
    else if (e.key === ' ' || e.key === 'Enter') { if (!PK.torn) tearPack(); else { const i = PK.got.findIndex((g, k) => !PK.shown.has(k)); if (i >= 0) flipCard(i); } }
    e.preventDefault();
    return;
  }
  if (e.key === 'Escape' && sheetOpen) { closeSheet(); if (view.name === 'home') render(); e.preventDefault(); return; }
  if (sheetOpen) return;
  if (view.name === 'buch') {
    if (e.key === 'ArrowRight') { blaettern(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { blaettern(-1); e.preventDefault(); }
    else if (e.key === 'Escape') waehle(null);
    else if ((e.key === 'Delete' || e.key === 'Backspace') && BK.sel != null) { abloesen(BK.sel); e.preventDefault(); }
    return;
  }
  if (view.name === 'album' && F.code === 'en') {
    if (e.key === 'ArrowRight') { heftBlaettern(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { heftBlaettern(-1); e.preventDefault(); }
    return;
  }
  if (view.name === 'karten') {
    if (e.key === 'ArrowRight') onClick({ target: document.querySelector('[data-act="karte-next"]') });
    if (e.key === 'ArrowLeft') onClick({ target: document.querySelector('[data-act="karte-prev"]') });
    return;
  }
  if (view.name !== 'task' || !Q) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    if (document.getElementById('next-btn')) { Sound.stop(); advance(); } else submitTyping();
    return;
  }
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!document.getElementById('typed')) {
    // Puzzle mit der PC-Tastatur: den nächsten passenden Buchstaben nehmen (auch é, è … auf der Schweizer Tastatur)
    if (Q.puzzle && Q.puzzle.typ === 'b' && TYPEABLE.test(k) && k !== ' ') {
      const i = Q.puzzle.tiles.findIndex((c, n) => c === k && !Q.placed.includes(n));
      if (i >= 0) place(i);
      e.preventDefault();
    } else if (e.key === 'Backspace' && Q.puzzle && Q.placed.length) { unplace(Q.placed.length - 1); e.preventDefault(); }
    return;
  }
  if (TYPEABLE.test(k)) { typeKey(k); e.preventDefault(); }
  else if (e.key === 'Backspace') { backspace(); e.preventDefault(); }
});
/* Kein Zoomen mit zwei Fingern (2026-10-31): auf dem iPad war die Panini-Seite vergrössert und liess sich seitlich verschieben.
   Safari zoomt trotz maximum-scale; gesturestart abfangen verhindert es (Ziehen und Drehen im Sammelbuch gehen weiter). */
['gesturestart', 'gesturechange'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));

/* ================================================================== Start */
let gewaehlt = null;
try { gewaehlt = sessionStorage.getItem(SPRACH_KEY); } catch (e) { /* privates Fenster o. Ä. */ }
setSprache(SPRACHEN[gewaehlt] ? gewaehlt : 'fr');
view = { name: SPRACHEN[gewaehlt] ? 'home' : 'start' };
try { history.replaceState({ name: view.name }, ''); } catch (e) { /* file:// */ }
render();

if ('serviceWorker' in navigator && window.BUILD !== 'dev' && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
  const hadController = !!navigator.serviceWorker.controller;
  // Bricht das Laden einer Fassung ab (kein Netz, GitHub sperrt kurz), versucht es die offene App wieder; sw.js macht dort weiter.
  const PAUSEN = [1, 2, 5, 10];                                         // Minuten
  let versuche = 0, uhr = 0, zuletzt = Date.now();
  const beobachten = w => {
    if (!w) return;
    let geladen = false;
    w.onstatechange = () => {
      if (w.state === 'installed') { geladen = true; versuche = 0; }
      if (w.state === 'redundant' && !geladen) spaeter();
    };
  };
  const anmelden = () => navigator.serviceWorker.register('sw.js').then(reg => {
    beobachten(reg.installing);
    reg.onupdatefound = () => beobachten(reg.installing);
    return reg;
  });
  const nochmals = () => {
    clearTimeout(uhr); uhr = 0; zuletzt = Date.now();
    anmelden().then(reg => reg.installing || reg.update()).catch(spaeter);
  };
  const spaeter = () => { if (!uhr) uhr = setTimeout(nochmals, PAUSEN[Math.min(versuche++, PAUSEN.length - 1)] * 60000); };
  anmelden().catch(spaeter);
  window.addEventListener('online', () => { if (uhr) nochmals(); });
  document.addEventListener('visibilitychange', () => {                 // die App bleibt auf dem iPad oft tagelang offen
    if (!document.hidden && (uhr || Date.now() - zuletzt > 3600000)) nochmals();
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (['task', 'result', 'memory', 'montre', 'buch', 'kjlauf', 'kjraum'].includes(view.name) || (KJ && KJ.offen())) reloadPending = true; else location.reload();
  });
}
})();
