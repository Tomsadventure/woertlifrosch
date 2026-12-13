/* Konjugieren – die Bildschirme: Startseite des Bereichs, «Der Trick», Übungen, Prüfung, Kisten und Hauptquartier (seit 2026-12-13,
   aus dem abgenommenen Klick-Muster Muster/konjugieren). Regeln und Auswahl: konj.js, Daten: konj_daten.js, Stil: konjugieren.css,
   Konzept: Docs/Konzept_Konjugieren.md. app.js ruft window.KonjModul(A) auf; A = Werkzeuge der App (Lernstand, Ton, Navigation).
   Ansichten: Startseite mit Reiter «Konjugieren» (home), kjlauf (Übung, Trick, Ergebnis), kjqg (Hauptquartier), kjraum (ein Raum).
   Eine Aufgabe = { art, inf, de, rest, satz, neu, p, pron, form, ton, tonInf, tonTab }: siehe konj.js → aufgabe */
(() => {
'use strict';
window.KonjModul = A => {
const K = window.Konj, D = window.KONJ, wurzel = document.getElementById('app'), szene = document.getElementById('konj-root');
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const esc = A.esc, z = () => A.z(), bild = n => `img/${n}.webp`;
const warte = ms => new Promise(r => setTimeout(r, A.reduced() ? Math.min(ms, 60) : ms));
const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const wahl = a => a[Math.floor(Math.random() * a.length)];
const gross = s => s.charAt(0).toUpperCase() + s.slice(1);
const fr = t => `<span lang="fr">${t}</span>`;
const HELD = Object.fromEntries(D.helden.map(h => [h.id, h])), TEAM = Object.fromEntries(D.teams.map(t => [t.id, t]));
const imTeam = t => D.helden.filter(h => h.team === t);
const STUFE = { normal: ['Held', '#39C6E8'], selten: ['Selten', '#9A7BFF'], mystisch: ['Mystisch', '#E25BFF'], legendaer: ['Legendär', '#FFB020'],
  gold: ['Gold', '#FFC83A'], kristall: ['Kristall', '#7FE6FF'], stern: ['Stern', '#FFC83A'], doppelt: ['Doppelt: +1 Blitz', '#FFC83A'] };
// Lage der acht Räume im Bild des Hauptquartiers (Prozent), in der Reihenfolge der Teams
const RAEUME = [[2.2, 29.9, 22.9, 28.7], [25.9, 29.9, 20.6, 28.7], [53.9, 29.9, 20.4, 28.7], [75.2, 29.9, 22.4, 28.7],
  [2.2, 60.7, 22.9, 30.8], [25.9, 60.7, 20.6, 30.8], [53.9, 60.7, 20.4, 30.8], [75.2, 60.7, 22.4, 30.8]];

/* Gold und Kristall sind Filter über dem normalen Bild (keine neuen Bilder nötig) */
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[['gold', '.2 .62 .9 1 1', '.09 .37 .67 .88 1', '0 .03 .13 .42 .92'],
  ['kristall', '.03 .16 .42 .78 1', '.12 .42 .72 .94 1', '.34 .72 .93 1 1']].map(([n, r, g, b]) => `<filter id="kj-${n}" color-interpolation-filters="sRGB">
  <feColorMatrix type="matrix" values=".33 .5 .17 0 0 .33 .5 .17 0 0 .33 .5 .17 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${r}"/><feFuncG type="table" tableValues="${g}"/><feFuncB type="table" tableValues="${b}"/></feComponentTransfer></filter>`).join('')}</svg>`);

/* ------------------------------------------------------------------ Töne (im Geräusch-Bus der App, aus wenn «Töne» aus ist) */
const ton = (f, t = 0, d = 0.14, art = 'triangle', l = 0.16, bis = 0) => {
  const b = A.bus(); if (!b) return;
  const o = b.ctx.createOscillator(), g = b.ctx.createGain(), n = b.ctx.currentTime + 0.01 + t;
  o.type = art; o.frequency.setValueAtTime(f, n); if (bis) o.frequency.exponentialRampToValueAtTime(bis, n + d);
  g.gain.setValueAtTime(0.0001, n); g.gain.linearRampToValueAtTime(l, n + 0.012); g.gain.exponentialRampToValueAtTime(0.001, n + d);
  o.connect(g); g.connect(b.out); o.start(n); o.stop(n + d + 0.03);
};
const SFX = {
  tipp: () => A.sfx.tap(), falsch: () => A.sfx.wrong(), gut: n => A.sfx.right(1 + (n % 8)),
  wurf: () => [0, 0.09, 0.2, 0.34, 0.5].forEach((t, i) => ton(300 - i * 25, t, 0.05, 'square', 0.05)),
  beben: () => ton(60, 0, 0.9, 'sawtooth', 0.09, 110),
  auf: () => { ton(140, 0, 0.5, 'sawtooth', 0.08, 900); [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, 0.35 + i * 0.09, 0.4)); },
  steht: () => { ton(180, 0, 0.1, 'square', 0.07); ton(784, 0.1, 0.3); ton(1175, 0.18, 0.4); },
  fanfare: () => [523, 523, 523, 698, 880, 784, 698, 880, 1047].forEach((f, i) => ton(f, i * 0.13, 0.24, 'triangle', 0.14)),
};
const vorlesen = (n, pause = 0) => { if (A.settings().autoplay) A.say(pause ? [{ pause }, n] : [n]); };

/* ------------------------------------------------------------------ Zeichen und kleine Bausteine */
const I = p => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  zu: I('<path d="M6 6l12 12M18 6L6 18"/>'), weiter: I('<path d="M5 12h14M13 6l6 6-6 6"/>'), zurueck: I('<path d="M15 5l-7 7 7 7"/>'),
  ton: I('<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M17 9a4 4 0 010 6M19.5 6.500a8 8 0 010 11"/>'),
  trick: I('<path d="M9.500 19h5M10.500 22h3M12 3a6 6 0 00-3.500 10.900c.6.500 1 1.200 1 2v.1h5v-.1c0-.8.4-1.500 1-2A6 6 0 0012 3z"/>'),
  wuerfel: I('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01" stroke-width="3.200"/>'),
  tabelle: I('<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><path d="M3.500 9.500h17M3.500 14.500h17M10 4.500v15"/>'),
  satz: I('<path d="M4 6h16M4 12h4M16 12h4M4 18h11"/><path d="M10.500 14h3"/>'),
  wer: I('<circle cx="10" cy="8" r="4"/><path d="M3 20c0-3.600 3-6 7-6M16.500 14.800a2.200 2.200 0 114 1.200c0 1.500-2 1.600-2 3M18.500 22h.01"/>'),
  pruef: I('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 10.500l2.200 2.200L15.500 8"/>'),
  schere: I('<circle cx="6" cy="7" r="2.600"/><circle cx="6" cy="17" r="2.600"/><path d="M8.200 8.500L20 16M8.200 15.500L20 8"/>'),
  neu: I('<path d="M20 11a8 8 0 10-2 6M20 5v6h-6"/>'), haken: I('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
  weg: I('<path d="M9 6h10a2 2 0 012 2v8a2 2 0 01-2 2H9l-6-6z"/><path d="M12 10l4 4M16 10l-4 4"/>'),
  blitz: I('<path d="M13 2.500L5 13.500h6l-1 8 8-11h-6z" fill="currentColor"/>'), ziel: I('<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01" stroke-width="3.400"/>'),
};
const AUGEN = [[[2, 2]], [[1, 1], [3, 3]], [[1, 1], [2, 2], [3, 3]], [[1, 1], [1, 3], [3, 1], [3, 3]], [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]], [[1, 1], [1, 2], [1, 3], [3, 1], [3, 2], [3, 3]]];
const wuerfelHTML = (p, cls = '') => `<span class="wf ${cls}" role="img" aria-label="Würfel ${p + 1}">${AUGEN[p].map(([s, zl]) => `<i style="grid-area:${zl}/${s}"></i>`).join('')}</span>`;
const LICHT = ['', 'halb', 'an'], SECHS = [0, 1, 2, 3, 4, 5];
const lampen = (voll = false) => SECHS.map(i => (voll ? 2 : K.lampe(z(), i)));
const lampenHTML = l => `<span class="lampen" role="img" aria-label="${l.filter(x => x === 2).length} von 6 Lichtern">${l.map(x => `<i class="${LICHT[x]}"></i>`).join('')}</span>`;
const LX = [26.9, 36.1, 45.5, 54.6, 63.6, 72.75];             // Mitte der sechs gemalten Gläser in Prozent
const kisteHTML = (l, cls = '', gr) => `<span class="kiste ${cls}"><img src="${bild(gr ? 'h_kiste_zu' : 'h_kiste_k')}" alt="Kiste">${LX.map((x, i) => `<i class="${LICHT[l[i]]}" style="left:${x}%"></i>`).join('')}</span>`;
/* Form mit hervorgehobener Endung; être und avoir ganz */
const teil = (inf, p) => (K.UNREG[inf] ? `<b class="en">${K.form(inf, p)}</b>` : `${K.stamm(inf)}<b class="en">${K.END[p]}</b>`);
const pronVor = a => K.pronText(a.pron, K.form(a.inf, a.p));
const satzHTML = a => `<p class="satz fertig" lang="fr"><span>${gross(pronVor(a))}</span>${teil(a.inf, a.p)}<span class="rest"> ${esc(a.rest)}</span></p>`;
const kisteText = () => {
  const s = z(), n = K.bisKiste(s);
  if (s.kisten) return s.kisten === 1 ? '<b>Kiste ist voll!</b> Tippe sie an' : `<b>${s.kisten} Kisten sind voll!</b> Tippe sie an`;
  if (K.gesperrt(s, s.thema)) return `<b lang="fr">${s.thema === 'etre' ? 'être' : 'avoir'}</b> sitzt! Neue Lichter gibt es heute bei «Alles»`;
  return `Noch <b>${n} Treffer</b> bis zur ${s.tag.k ? 'nächsten ' : ''}Kiste`;
};

/* ------------------------------------------------------------------ Startseite des Bereichs */
const THEMEN = [['er', '-er-Verben'], ['etre', 'être'], ['avoir', 'avoir'], ['alle', 'Alles']];
const GRUPPEN = { er: ['er'], etre: ['être'], avoir: ['avoir'], alle: ['er', 'être', 'avoir'] };
const UEBUNGEN = [
  { k: 'trick', t: 'Der Trick', s: 'So geht es', ic: 'trick', art: 'lernen' }, { k: 'wuerfel', t: 'Würfeln', s: 'Wie im Buch', ic: 'wuerfel' },
  { k: 'satz', t: 'Lückensätze', s: 'Im Satz', ic: 'satz' }, { k: 'wer', t: "Wer war's?", s: 'Person finden', ic: 'wer' },
  { k: 'tabelle', t: 'Tabelle', s: 'Ein Verb ganz', ic: 'tabelle' }, { k: 'pruefung', t: 'Prüfung', s: 'Ohne Hilfe', ic: 'pruef', art: 'pruef' },
];
const anteil = () => Object.keys(K.ZIEL).reduce((n, k) => n + K.sichere(z(), k), 0) / 18;
function standHTML() {
  const s = z();
  return GRUPPEN[s.thema].map(k => `<div class="anzuege" aria-label="Stand ${k}">${(k === 'er' ? K.END.map(e => `-${e}`) : K.UNREG[k]).map((t, p) => `<span class="${K.istSicher(s, k, p) ? 'sicher' : ''}"><small lang="fr">${p === 0 && k === 'avoir' ? "j'" : K.GRUPPE[p].replace(/\/(on|elles)$/, '/<br>$1')}</small><b lang="fr">${t}</b><i class="z${K.ZIEL[k]}">${[...Array(K.ZIEL[k]).keys()].map(i => `<u class="${s.stand[k][p] > i ? 'an' : ''}"></u>`).join('')}</i></span>`).join('')}</div>`).join('')
    + (s.thema === 'er' ? `<p class="grund">In jeder Runde dabei: ${K.GRUND.map(k => `<span><b lang="fr">${k}</b> ${K.sichere(s, k)} von 6 sicher</span>`).join('')}</p>` : '');
}
function homeHTML() {
  const s = z(); K.neuerTag(s, heute());
  const st = K.stapel(s, D).length, n = K.anzahl(s), pr = s.pruef[s.pruef.length - 1];
  return `<div class="kj heim">
  <section class="auftritt">
    <button class="auftritt-leo" data-act="kj-leo" aria-label="Captain Léo antippen"><img src="${bild('h_leg_leo')}" alt="Captain Léo, der Superhelden-Frosch"></button>
    <div class="auftritt-t"><h1>Baron Gomme radiert alle Endungen aus!</h1><p>Hol sie zurück, Verb für Verb.</p>
      <button class="knopf gross" data-act="kj-start" data-v="training">Mit Captain Léo trainieren ${IC.weiter}</button></div>
    <button class="auftritt-kiste ${s.kisten ? 'bereit' : ''}" data-act="${s.kisten ? 'kj-kiste' : 'kj-info'}">${kisteHTML(lampen(s.kisten > 0), s.kisten ? 'wackelt' : '')}<span>${kisteText()}</span></button>
  </section>
  <section class="themen">
    <div class="wahl" role="radiogroup" aria-label="Was üben?">${THEMEN.map(([k, t]) => `<button role="radio" aria-checked="${s.thema === k}" data-act="kj-thema" data-v="${k}">${t}</button>`).join('')}</div>
    <div class="uebungen">${UEBUNGEN.map(u => `<button class="ueb ${u.art || ''}" data-act="kj-start" data-v="${u.k}"><span class="ueb-ic">${IC[u.ic]}</span><b>${u.t}</b><small>${u.k === 'pruefung' ? (pr ? `Zuletzt ${pr.gut} von ${pr.n}` : s.thema === 'er' || s.thema === 'alle' ? 'Neue Verben' : u.s) : u.k === 'trick' && !s.trick ? 'Hier anfangen' : u.s}</small></button>`).join('')}</div>
    <h2 class="stand-t">Dein Stand</h2>${standHTML()}
  </section>
  <button class="qg-band" data-act="kj-qg"><img src="${bild('h_qg')}" alt=""><span><b>Hauptquartier</b>${n} von ${D.helden.length} Figuren${st ? `, <em>${st} zum Aufstellen</em>` : ''}</span>${IC.weiter}</button>
  </div>`;
}

/* ------------------------------------------------------------------ Übungen */
let R = null, T = null, letzteArt = 'training';
const seite = (cls, html) => { wurzel.innerHTML = `<div class="kj seite ${cls}">${html}</div>`; };
function runde(art) {
  letzteArt = art; T = null;
  const pr = art === 'pruefung', liste = art === 'training' ? ['wuerfel', 'satz', 'wuerfel', 'wer', 'wuerfel', 'tippen'] : art === 'tabelle' ? ['tabelle'] : Array(pr ? 10 : 6).fill(pr ? 'tippen' : art);
  R = { art, liste, verben: K.mischung(z(), z().thema, liste.length), i: 0, gut: 0, kisten: 0, licht: 0, prot: [], war: [], a: null, fertig: false };
  A.nav('kjlauf');
  if (pr) A.leo(['kj_examen']); else if (art === 'training') A.leo(['kj_los']);
}
function rahmen(inhalt, unten = '') {
  seite('ueben', `<header class="lauf"><button class="rund" data-act="quit" aria-label="Abbrechen">${IC.zu}</button><div class="balken"><i style="width:${100 * R.i / R.liste.length}%"></i></div>
    <span class="lauf-kiste">${R.art === 'pruefung' ? `<b>${R.i + 1} / ${R.liste.length}</b>` : lampenHTML(lampen())}</span></header>
    <main class="aufgabe">${inhalt}</main><footer class="unten" id="kj-unten">${unten}</footer>`);
}
function verbKarte(a, hilfe = true) {
  const er = !K.UNREG[a.inf];
  return `<button class="verb ${er ? '' : 'wandel'}" data-act="kj-sag" data-v="${a.tonInf}" aria-label="${a.inf}, ${hilfe || !er ? esc(a.de) : 'unbekanntes Verb'}: anhören"><span class="verb-v" lang="fr">${er ? `${K.stamm(a.inf)}<i>er</i>` : a.inf}${IC.ton}</span>
    <span class="verb-d">${hilfe || !er ? esc(a.de) : 'Nie gehört? Macht nichts, der Trick bleibt derselbe.'}</span>${a.neu && hilfe ? '<span class="verb-neu">neues Verb</span>' : ''}</button>`;
}
/* Nächste Aufgabe stellen bzw. die laufende neu zeichnen */
function zeige() {
  if (R.i >= R.liste.length) return ergebnis();
  if (!R.a) {
    const art = R.liste[R.i], s = z(), pr = R.art === 'pruefung', o = { pruefung: pr, thema: s.thema, war: pr ? R.war : undefined };
    R.a = K.aufgabe(s, D, art, R.verben[R.i], o); A.save();
    if (pr) R.war.push(s.letzte);
    if (art === 'satz') R.a.wahl = K.wahlSatz(R.a);
    if (art === 'wer') R.a.wahl = K.wahlWer(R.a);
    A.preload([R.a.tonInf, art === 'tabelle' ? R.a.tonTab : R.a.ton, art === 'wuerfel' && `k_pron_${R.a.pron}`].filter(Boolean));
  }
  const a = R.a; a.zu = false; a.ein = '';
  ({ wuerfel: zWuerfel, satz: zWahl, wer: zWahl, tippen: zTippen, tabelle: zTabelle })[a.art](a);
}
const endChips = (a, aktion, aus) => {
  const l = K.UNREG[a.inf] ? K.formen(a.inf) : ['e', 'es', 'ons', 'ez', 'ent'];
  return `<div class="chips n${l.length}">${l.map(e => `<button class="wahlchip" data-act="${aktion}" data-v="${e}" lang="fr" ${aus ? 'disabled' : ''}>${K.UNREG[a.inf] ? e : `-${e}`}</button>`).join('')}</div>`;
};
async function zWuerfel(a) {
  const wandel = !!K.UNREG[a.inf];
  rahmen(`<h2>${wandel ? 'Welche Form passt?' : 'Welche Endung passt?'}</h2>${verbKarte(a)}<div class="wurf"><span class="wf-huelle rollt">${wuerfelHTML(Math.floor(Math.random() * 6), 'gross')}</span></div>
    <p class="satz versteckt" lang="fr"><span>${gross(pronVor(a))}</span><span class="wort">${wandel ? '' : K.stamm(a.inf)}<span class="luecke ${wandel ? 'breit' : ''}"></span></span><span class="rest"> ${esc(a.rest)}</span></p>`, endChips(a, 'kj-ende', true));
  SFX.wurf();
  const h = $('.wf-huelle');
  for (let i = 0; i < 5; i++) { await warte(95 + i * 22); if (!h.isConnected) return; h.innerHTML = wuerfelHTML(Math.floor(Math.random() * 6), 'gross'); }
  h.innerHTML = wuerfelHTML(a.p, 'gross'); h.className = 'wf-huelle liegt';
  await warte(200); if (!h.isConnected) return;
  h.insertAdjacentHTML('afterend', `<button class="pron" data-act="kj-sag" data-v="k_pron_${a.pron}" aria-label="${a.pron}, ${K.PRON_DE[a.pron]}: anhören"><b lang="fr">${a.pron}${IC.ton}</b><small>${K.PRON_DE[a.pron]}</small>${a.p === 2 ? `<small class="gruppe">${fr('il/elle/on')} = er/sie/es</small>` : ''}</button>`);
  $('.kj .satz').classList.remove('versteckt'); $$('.kj .wahlchip').forEach(c => { c.disabled = false; });
}
function gibLicht(n) {
  const r = K.treffer(z(), z().thema, heute(), n);
  R.kisten += r.kisten; R.licht += r.licht;
  return r;
}
function treffer(a, text, tonName) {
  if (a.zu) return; a.zu = true;
  const erst = a.versuch === 0; let r = { licht: 0, kisten: 0 };
  if (erst && a.art !== 'tabelle') { R.gut++; K.merke(z(), a.inf, a.p); r = gibLicht(1); }
  if (erst && a.art === 'tabelle') { SECHS.forEach(p => K.merke(z(), a.inf, p)); R.gut++; r = gibLicht(3); }
  A.save();
  $$('.kj .wahlchip').forEach(c => { c.disabled = true; }); $('.kj .hinweis')?.remove();
  SFX.gut(R.gut); if (tonName) vorlesen(tonName, 380);
  if (r.licht) { const k = $('.lauf-kiste'); k.innerHTML = lampenHTML(lampen(r.kisten > 0)); k.classList.add('blink'); }
  $('#kj-unten').innerHTML = `<div class="rueck gut"><div><b>${erst ? wahl(['Volltreffer!', 'Super!', 'Zack!', 'Genau!']) : 'Jetzt stimmt es.'}</b><span>${text}</span></div>
    ${tonName ? `<button class="rund hell" data-act="kj-sag" data-v="${tonName}" aria-label="Anhören">${IC.ton}</button>` : ''}<button class="knopf" data-act="kj-weiter">Weiter ${IC.weiter}</button></div>`;
  $('#kj-unten .knopf').focus({ preventScroll: true });
}
function hinweis(html) {
  let h = $('.kj .hinweis');
  if (!h) { $('.kj .aufgabe').insertAdjacentHTML('beforeend', '<p class="hinweis" role="status"></p>'); h = $('.kj .hinweis'); }
  h.innerHTML = html; h.scrollIntoView({ block: 'nearest' });
}
/* Erster Fehler: bei être/avoir ein Punkt zurück, die Form kommt bald wieder */
function fehler(a, p = a.p) { if (!a.versuch) { K.schief(z(), a.inf, p); A.save(); } }
function daneben(a, btn, zeig, html) {
  fehler(a); a.versuch++; SFX.falsch(); btn.disabled = true; btn.classList.add('weg');
  const l = $('.kj .luecke'); if (l) { l.textContent = zeig; l.classList.add('falsch'); setTimeout(() => { if (!a.zu && l.isConnected) { l.textContent = ''; l.classList.remove('falsch'); } }, 900); }
  hinweis(html);
}
const wandelHilfe = (a, f) => {
  const anderes = a.inf === 'être' ? 'avoir' : 'être';
  return K.UNREG[anderes].includes(f) && !K.UNREG[a.inf].includes(f) ? `${fr(f)} gehört zu ${fr(anderes)} (${K.BEDEUTUNG[anderes]}). Hier brauchst du ${fr(a.inf)}.`
    : `${fr(f)} gehört zu ${fr(K.PRON[K.UNREG[a.inf].indexOf(f)].join(' / '))}.`;
};
function ende(btn) {
  const a = R.a, e = btn.dataset.v, wandel = !!K.UNREG[a.inf];
  if (a.zu) return;
  if (e === (wandel ? a.form : K.END[a.p])) { $('.kj .satz').outerHTML = satzHTML(a); return treffer(a, esc(a.satz), a.ton); }
  daneben(a, btn, e, wandel ? wandelHilfe(a, e) : a.versuch > 0 ? `Bei ${fr(a.pron)} ist es <b>-${K.END[a.p]}</b>, wie ${fr(K.mitPron(a.pron, K.form('regarder', a.p)))}.` : `-${e} passt nicht zu ${fr(a.pron)}. Denk an ${fr('regarder')}: ${fr(`${a.pron} regard…`)}`);
}

/* ---- Lückensatz (vier Formen) und «Wer war's?» (vier Pronomen) */
function zWahl(a) {
  const wer = a.art === 'wer';
  rahmen(`<h2>${wer ? "Wer war's? Schau auf das Ende." : 'Was passt in die Lücke?'}</h2>${verbKarte(a)}
    <p class="satz gross" lang="fr">${wer ? `<span class="luecke breit"></span> ${teil(a.inf, a.p)}` : `<span>${gross(pronVor(a))}</span><span class="luecke breit"></span>`}<span class="rest"> ${esc(a.rest)}</span></p>`,
    `<div class="chips n4">${a.wahl.map(f => `<button class="wahlchip" data-act="kj-waehle" data-v="${f}" lang="fr">${wer && f === 'je' && K.vokal(K.form(a.inf, 0)) ? "j'" : f}</button>`).join('')}</div>`);
}
function waehle(btn) {
  const a = R.a, f = btn.dataset.v, wer = a.art === 'wer';
  if (a.zu) return;
  if (f === (wer ? a.pron : a.form)) { $('.kj .satz').outerHTML = satzHTML(a); return treffer(a, esc(a.satz), a.ton); }
  if (wer) return daneben(a, btn, f, `Bei ${fr(f)} hiesse es ${fr(K.mitPron(f, K.form(a.inf, K.person(f))))}.`);
  daneben(a, btn, f, K.UNREG[a.inf] ? wandelHilfe(a, f) : `${fr(f)} gehört zu ${fr(K.PRON[K.formen(a.inf).indexOf(f)].join(' / '))}.`);
}

/* ---- Schreiben mit der Tastatur der App (auch in der Prüfung): Akzente sind sichtbar, nichts korrigiert von selbst */
const TASTEN = ['éèêâçîôûï', 'qwertzuiop', "asdfghjkl'", 'yxcvbnm'];
function zTippen(a) {
  const pr = R.art === 'pruefung';
  rahmen(`<h2>${pr ? 'Schreibe die richtige Form' : 'Jetzt selbst schreiben'}</h2>${verbKarte(a, !pr)}
    <p class="satz tippsatz" lang="fr"><span>${gross(pronVor(a))}</span><span class="eingabe" id="kj-ein" aria-live="polite"></span><span class="rest"> ${esc(a.rest)}</span></p>`,
    `<div class="kbd" lang="fr">${TASTEN.map((r, i) => `<div class="krow ${i ? '' : 'acc'}">${[...r].map(c => `<button class="k" data-act="kj-taste" data-v="${c}">${c}</button>`).join('')}${i === 3 ? `<button class="k fn" data-act="kj-loesch" aria-label="Löschen">${IC.weg}</button>` : ''}</div>`).join('')}
    <div class="krow"><button class="knopf fertig" data-act="kj-fertig">${pr ? 'Nächste' : 'Prüfen'} ${IC.weiter}</button></div></div>`);
  tippZeigen();
}
function tippZeigen(cls = '') {
  const e = $('#kj-ein'); if (!e) return;
  e.className = `eingabe ${cls}`; e.innerHTML = `${esc(R.a.ein)}<i class="strich"></i>`;
  const f = $('.kj .fertig'); if (f) f.disabled = !R.a.ein;
}
function taste(c) { const a = R && R.a; if (!a || a.zu || a.art !== 'tippen' || a.ein.length > 18) return; a.ein += c; SFX.tipp(); tippZeigen(); }
function loesch() { const a = R && R.a; if (!a || a.zu || !a.ein) return; a.ein = a.ein.slice(0, -1); SFX.tipp(); tippZeigen(); }
function fertig() {
  const a = R && R.a; if (!a || a.zu || a.art !== 'tippen') return;
  const e = K.putz(a.ein), u = K.pruefe(a, e); if (!u) return;
  if (R.art === 'pruefung') {
    R.prot.push({ a, e, ok: u === 'ok' }); a.zu = true; SFX.tipp();
    if (u === 'ok') { R.gut++; K.merke(z(), a.inf, a.p); gibLicht(1); } else fehler(a);
    A.save(); R.i++; R.a = null;
    return zeige();
  }
  if (u === 'ok') { $('.kj .satz').outerHTML = satzHTML(a); return treffer(a, esc(a.satz), a.ton); }
  fehler(a); a.versuch++; SFX.falsch(); tippZeigen('falsch');
  hinweis(a.versuch > 1 ? `Richtig ist ${fr(`<b>${K.mitPron(a.pron, a.form)}</b>`)}. Schreib es einmal ab.` : u === 'akzent' ? 'Fast! Achte auf die Akzente.'
    : K.UNREG[a.inf] ? `${fr(a.inf)} verwandelt sich. Wie heisst es bei ${fr(a.pron)}?` : u === 'stamm' ? `Der Stamm stimmt. Welche Endung gehört zu ${fr(a.pron)}?` : `Nimm ${fr(a.inf)}, streich -er weg und häng die Endung an.`);
}

/* ---- Tabelle: ein Verb ganz */
function zTabelle(a) {
  Object.assign(a, { soll: K.UNREG[a.inf] ? K.formen(a.inf) : K.END, werte: Array(6).fill(''), reihe: 0, rot: Array(6).fill(false), fest: Array(6).fill(false) });
  rahmen(`<h2>Fülle die ganze Tabelle</h2>${verbKarte(a)}<div class="tabelle" id="kj-tab"></div>`, endChips(a, 'kj-tabende'));
  tab();
}
function tab() {
  const a = R.a, st = K.UNREG[a.inf] ? '' : K.stamm(a.inf);
  $('#kj-tab').innerHTML = K.PRON.map((pr, p) => `<button class="${p === a.reihe ? 'an' : ''} ${a.fest[p] ? 'ok' : ''} ${a.rot[p] ? 'rot' : ''}" data-act="kj-reihe" data-v="${p}">${wuerfelHTML(p, 'mini')}<span lang="fr">${p === 0 && K.vokal(K.form(a.inf, 0)) ? "j'" : pr.join('/')}<small>${K.GRUPPE_DE[p]}</small></span><b lang="fr">${st}<i>${a.werte[p]}</i></b></button>`).join('');
}
function tabende(btn) {
  const a = R.a; if (a.zu || a.reihe < 0) return; SFX.tipp(); a.werte[a.reihe] = btn.dataset.v; a.rot[a.reihe] = false;
  const n = [1, 2, 3, 4, 5].map(d => (a.reihe + d) % 6).find(q => !a.werte[q] || a.rot[q]); a.reihe = n == null ? -1 : n; tab();
  if (a.reihe < 0) setTimeout(() => { if (R && R.a === a && $('#kj-tab')) pruefTab(); }, 280);
}
function pruefTab() {
  const a = R.a; a.rot = a.werte.map((w, p) => w !== a.soll[p]); a.fest = a.rot.map(x => !x); const f = a.rot.filter(Boolean).length;
  if (!f) { tab(); return treffer(a, `${a.versuch === 0 && !K.gesperrt(z(), z().thema) ? 'Ohne Fehler: drei Lichter. ' : ''}${fr(a.inf)} heisst «${esc(a.de)}».`, a.tonTab); }
  if (!a.versuch) { a.rot.forEach((x, p) => { if (x) K.schief(z(), a.inf, p); }); A.save(); }
  a.versuch++; SFX.falsch(); a.reihe = a.rot.indexOf(true); tab(); hinweis(`${f === 1 ? 'Eine Zeile stimmt' : `${f} Zeilen stimmen`} noch nicht. Verbessere ${f === 1 ? 'die rote' : 'die roten'}.`);
}

/* ---- Ergebnis */
function ergebnis() {
  const n = R.liste.length, pr = R.art === 'pruefung', tabl = R.art === 'tabelle', s = z(), neu = !R.fertig;
  if (neu) { R.fertig = true; if (pr) { s.pruef.push({ d: heute(), gut: R.gut, n }); s.pruef = s.pruef.slice(-20); } A.save(); }
  const gemischt = s.thema === 'er' || s.thema === 'alle';
  seite('ergebnis', `<div class="erg"><img src="${bild('h_leg_leo')}" alt="" class="erg-leo"><div class="erg-t"><h1>${pr ? 'Prüfung fertig' : tabl ? 'Tabelle fertig' : 'Training geschafft'}</h1>
    ${tabl ? '' : `<p class="erg-z"><b>${R.gut}</b> von ${n} ${pr ? 'richtig' : 'beim ersten Versuch'}</p>`}
    ${pr ? `<ul class="prot">${R.prot.map(({ a, e, ok }) => `<li class="${ok ? 'ok' : 'nein'}"><button class="rund mini" data-act="kj-sag" data-v="${a.ton}" aria-label="Anhören">${IC.ton}</button><span lang="fr">${pronVor(a)}${ok ? '' : `<s>${esc(e)}</s> `}${teil(a.inf, a.p)}</span><small>${esc(a.de)}</small></li>`).join('')}</ul>${gemischt ? '<p class="klein">Die -er-Verben waren aus dem Prüfungstopf. Rechts steht, was sie heissen.</p>' : ''}` : ''}
    <div class="erg-unten"><div class="erg-k">${kisteHTML(lampen(s.kisten > 0), s.kisten ? 'wackelt' : '')}<span>${s.kisten ? `<b>${s.kisten === 1 ? 'Die Kiste ist voll!' : `${s.kisten} Kisten sind voll!`}</b>` : kisteText()}</span></div>
    <div class="knoepfe">${s.kisten ? `<button class="knopf gross" data-act="kj-kiste">Kiste öffnen</button>` : `<button class="knopf gross" data-act="kj-start" data-v="${R.art}">Nochmals</button>`}<button class="knopf hell" data-act="home">Zur Übersicht</button></div></div></div></div>`);
  if (neu) { SFX.fanfare(); if (pr && R.gut === n) A.leo([{ pause: 900 }, 'kj_examen_top']); else if (R.kisten) A.leo([{ pause: 900 }, 'kj_kiste']); }
}

/* ------------------------------------------------------------------ Der Trick (Erklärung zum Anfassen) */
const TRICK = ['Stamm', 'Endung', 'Jedes Verb', 'Hören', 'Verwandler'];
function trickRahmen(inhalt, weiter = true, links = '<span></span>') {
  seite('trick', `<header class="lauf"><button class="rund" data-act="home" aria-label="Schliessen">${IC.zu}</button><ol class="schritte">${TRICK.map((t, i) => `<li><button class="${i === T.s ? 'an' : i < T.s ? 'war' : ''}" data-act="kj-schritt" data-v="${i}" ${i === T.s ? 'aria-current="step"' : ''}>${t}</button></li>`).join('')}</ol></header>
    <main class="aufgabe">${inhalt}</main><footer class="unten"><div class="rueck">${links}<button class="knopf" id="kj-tw" data-act="kj-schritt" data-v="${T.s + 1}" ${weiter ? '' : 'disabled'}>${T.s === 4 ? 'Los, trainieren' : 'Weiter'} ${IC.weiter}</button></div></footer>`);
}
function trickZeigen() {
  if (T.s === 0) {
    trickRahmen(`<h2>Der Stamm ist der Held</h2><p class="lead">Schneide bei ${fr('<b>regarder</b>')} (schauen) das <b>-er</b> weg. Was übrig bleibt, verändert sich nie.</p>
      <div class="schnitt" id="kj-schnitt" lang="fr"><span>regard</span><button data-act="kj-schneid" aria-label="-er abschneiden">${IC.schere}</button><i>er</i></div><p class="lead" id="kj-nach">Tippe auf die Schere.</p>`, false);
  } else if (T.s === 1) {
    trickRahmen(`<h2>Die Endung ist der Anzug des Helden</h2><p class="lead">Zu jeder Person gehört eine Endung. Tippe alle sechs an.</p>
      <p class="satz gross" lang="fr" id="kj-an">regard<span class="luecke"></span></p><div class="personen">${K.PRON.map((pr, p) => `<button data-act="kj-person" data-v="${p}">${wuerfelHTML(p, 'mini')}<span lang="fr">${pr.join('/')}<small>${K.GRUPPE_DE[p]}</small></span><b lang="fr"></b></button>`).join('')}</div>`, false);
  } else if (T.s === 2) {
    trickRahmen(`<h2>Das klappt auch bei unbekannten Verben</h2><p class="lead">In der Prüfung kommen bewusst Verben, die du nicht kennst.</p><div id="kj-jedes"></div>`, true, `<span><button class="knopf hell" data-act="kj-anderes">${IC.neu} Anderes Verb</button></span>`); jedes();
  } else if (T.s === 3) {
    trickRahmen(`<h2>Vier Formen klingen genau gleich</h2><p class="lead">-e, -es und -ent hört man nicht. Schau darum immer auf die Person.</p>
      <div class="klang">${[['k_trick_gleich', [0, 1, 2, 5]], ['k_trick_4', [3]], ['k_trick_5', [4]]].map(([t, g]) => `<button data-act="kj-sag" data-v="${t}">${IC.ton}<span>${g.map(p => `<b lang="fr">${K.GRUPPE[p]} ${teil('regarder', p)}</b>`).join('')}</span></button>`).join('')}</div>`);
  } else {
    trickRahmen(`<h2>${fr('Être')} und ${fr('avoir')} sind Verwandler</h2><p class="lead">Sie haben keinen festen Stamm. Diese zwölf Formen müssen sitzen.</p>
      <div class="verw"><figure><img src="${bild('h_etre_0')}" alt="Le Métamorphe, der Verwandler"><figcaption lang="fr">Le Métamorphe</figcaption></figure><table><thead><tr><th></th>${K.GRUND.map(v => `<th lang="fr"><button data-act="kj-sag" data-v="${v === 'être' ? 'k_etre_tab' : 'k_avoir_tab'}">${v}${IC.ton}<small>${K.BEDEUTUNG[v]}</small></button></th>`).join('')}</tr></thead><tbody>${K.PRON.map((pr, p) => `<tr><td lang="fr">${pr.join('/')}<small>${K.GRUPPE_DE[p]}</small></td><td lang="fr">${K.form('être', p)}</td><td lang="fr">${p === 0 ? "<i>j'</i>" : ''}${K.form('avoir', p)}</td></tr>`).join('')}</tbody></table></div>
      <p class="achtung"><b>Falle:</b> ${fr('ils <b>sont</b>')} = sie sind, ${fr('ils <b>ont</b>')} = sie haben.</p>`);
  }
}
function schritt(s) {
  if (s > 4) { z().trick = true; A.save(); T = null; return runde('training'); }
  T = { s, an: {}, verb: T && T.verb }; SFX.tipp(); trickZeigen(); window.scrollTo(0, 0);
  if (s === 4) A.leo(['kj_verwandler']);
}
function jedes() {
  const v = T.verb = wahl(D.verben.filter(x => x.stufe === 'neu' && !x.pruef && x !== T.verb));
  $('#kj-jedes').innerHTML = `${verbKarte({ inf: v.inf, de: v.de, neu: true, tonInf: v.id })}<div class="tabelle fest">${K.PRON.map((pr, p) => `<div style="--i:${p}">${wuerfelHTML(p, 'mini')}<span lang="fr">${p === 0 && K.vokal(v.inf) ? "j'" : pr.join('/')}<small>${K.GRUPPE_DE[p]}</small></span><b lang="fr">${K.stamm(v.inf)}<i>${K.END[p]}</i></b></div>`).join('')}</div>`;
  vorlesen(v.id, 150);
}
async function schneide() {
  const s = $('#kj-schnitt'); if (!s || s.classList.contains('ab')) return;
  s.classList.add('ab'); ton(900, 0, 0.12, 'square', 0.05, 300); await warte(560); if (!$('#kj-nach')) return;
  s.classList.add('weg');
  $('#kj-nach').innerHTML = `${fr('<b>regard-</b>')} ist der Stamm. Er bleibt bei allen Personen gleich.`; $('#kj-tw').disabled = false;
}
function personZeigen(b) {
  const p = +b.dataset.v; T.an[p] = 1; $$('.personen button').forEach(x => x.classList.remove('an')); b.classList.add('an', 'war'); $('b', b).textContent = `-${K.END[p]}`;
  $('#kj-an').innerHTML = `<span>${K.PRON[p][0]} </span>${teil('regarder', p)}`; SFX.gut(p); A.say([`k_trick_${p + 1}`]);
  if (Object.keys(T.an).length === 6) $('#kj-tw').disabled = false;
}

/* ------------------------------------------------------------------ Kiste öffnen (Ebene über allem) */
let O = null;                                                  // { h, art } = was in der offenen Kiste steckt
const stufeVon = id => K.STUFEN[z().hat[id]] || '';
const figBild = (id, klein, stufe = stufeVon(id)) => `<img class="fig ${stufe}" src="${bild(klein ? `${id}_k` : id)}" alt="${esc(HELD[id].name)}">`;
const zeileVon = h => (h.p == null ? '' : `<p class="schild-v" lang="fr">${K.pronText(h.pron, K.form(TEAM[h.team].verb, h.p))}${teil(TEAM[h.team].verb, h.p)}${h.rest ? ` ${esc(h.rest)}` : ''}</p>`);
function ebene(html) { szene.innerHTML = `<div class="kj">${html}</div>`; szene.classList.add('open'); document.body.classList.add('kj-ebene'); }
function zu() { O = null; szene.innerHTML = ''; szene.classList.remove('open'); document.body.classList.remove('kj-ebene'); }
function kiste() {
  if (!z().kisten) return;
  SFX.tipp(); O = { };
  new Image().src = bild('h_kiste_offen');
  ebene(`<div class="oeff" style="--g:${STUFE.normal[1]}"><button class="rund schliess" data-act="kj-zu" aria-label="Später öffnen">${IC.zu}</button><p class="oeff-t">Tippe auf die Kiste</p><button class="oeff-k" data-act="kj-auf" aria-label="Kiste öffnen">${kisteHTML(lampen(true), '', true)}</button></div>`);
}
async function auf() {
  const o = $('.oeff', szene); if (!o || !O || O.art) return;
  const r = K.ziehe(z(), D); if (!r) return zu();
  A.save();                                                    // ab jetzt gehört die Figur dem Kind, auch wenn es die App schliesst
  const h = HELD[r.id], g = r.art === 'neu' ? STUFE[h.stufe] : STUFE[r.art]; O = { h, art: r.art };
  const vor = new Image(); vor.src = bild(h.id);
  o.style.setProperty('--g', g[1]); $('.oeff-t', o).textContent = ''; $('.schliess', o).remove();
  $('.kiste', o).classList.add('bebt'); SFX.beben(); A.leo([]);
  await Promise.all([warte(950), vor.decode ? vor.decode().catch(() => {}) : 0]); if (!o.isConnected) return;
  SFX.auf(); o.classList.add('blitzt'); $('.oeff-k', o).innerHTML = `<img class="k-offen" src="${bild('h_kiste_offen')}" alt="">`; await warte(260); if (!o.isConnected) return;
  o.insertAdjacentHTML('beforeend', `<div class="strahlen"></div><div class="oeff-f">${figBild(h.id, false, r.art === 'gold' || r.art === 'kristall' ? r.art : r.art === 'stern' ? 'kristall' : '')}</div>`); await warte(1400); if (!o.isConnected) return;
  o.classList.add('da'); SFX.fanfare(); konfetti(o, g[1]);
  const s = z(), mehr = s.kisten > 0, hin = r.art === 'neu' && h.p != null, wunsch = r.art === 'doppelt' && s.blitze >= K.BLITZE && K.mission(s, D);
  const text = r.art === 'doppelt' ? (s.blitze >= K.BLITZE ? `Du hast ${s.blitze} Blitze. Hol dir dafür eine Figur, die dir fehlt!` : `Du hast ${s.blitze === 1 ? 'einen Blitz' : `${s.blitze} Blitze`}. Für drei bekommst du eine Figur nach Wahl.`)
    : r.art === 'stern' ? `Alles gesammelt! Du hast schon ${s.sterne === 1 ? 'einen Stern' : `${s.sterne} Sterne`}.` : esc(h.text);
  o.insertAdjacentHTML('beforeend', `<div class="schild"><span class="stufe">${g[0]}</span><h2 lang="fr">${esc(h.name)}</h2>${zeileVon(h)}<p>${text}</p>
    <button class="knopf gross" data-act="${hin ? 'kj-hin' : wunsch ? 'kj-wunsch' : mehr ? 'kj-kiste' : 'kj-hin'}">${hin ? 'Im Raum aufstellen' : wunsch ? 'Figur aussuchen' : mehr ? 'Nächste Kiste' : 'Ins Hauptquartier'} ${IC.weiter}</button></div>`);
  const vorweg = { neu: h.stufe === 'legendaer' ? 'kj_legende' : s.offen % 3 === 1 ? 'kj_held' : '', doppelt: 'kj_doppelt', gold: 'kj_gold', kristall: 'kj_kristall', stern: '' }[r.art];
  A.leo([{ pause: 900 }, vorweg, vorweg && { pause: 150 }, h.id].filter(Boolean));
}
function konfetti(w, farbe) {
  if (A.reduced() || !w) return; const c = document.createElement('div'); c.className = 'konf';
  c.innerHTML = Array.from({ length: 46 }, (_, i) => `<i style="--x:${(Math.random() * 120 - 60).toFixed(0)}vw;--y:${(Math.random() * -70 - 10).toFixed(0)}vh;--r:${(Math.random() * 900).toFixed(0)}deg;--d:${(Math.random() * 0.25).toFixed(2)}s;background:${[farbe, '#FFC83A', '#F07A1A', '#8BD66A', '#fff'][i % 5]}"></i>`).join('');
  w.append(c); setTimeout(() => c.remove(), 2600);
}
function detail(id) {
  const h = HELD[id], st = stufeVon(id) || h.stufe; O = { art: 'detail' };
  ebene(`<div class="oeff da detail" style="--g:${STUFE[st][1]}"><button class="rund schliess" data-act="kj-zu" aria-label="Schliessen">${IC.zu}</button><div class="strahlen"></div><div class="oeff-f">${figBild(id)}</div>
    <div class="schild"><span class="stufe">${STUFE[st][0]}</span><h2 lang="fr">${esc(h.name)}</h2>${zeileVon(h)}<p>${esc(h.text)}</p><button class="knopf hell" data-act="kj-sag" data-v="${id}">${IC.ton} Anhören</button></div></div>`);
  A.say([id]);
}

/* ------------------------------------------------------------------ Hauptquartier */
let raum = '', gewaehlt = null, zuletzt = null;                // offener Raum, Figur in der Hand, zuletzt aufgestellte (hüpft einmal)
const stehtIn = t => imTeam(t).filter(h => z().steht.includes(h.id));
const blitzeHTML = () => { const n = z().blitze; return n && K.fehlt(z(), D, h => h.p != null).length ? `<span class="blitze" aria-label="${n} Blitze">${IC.blitz}<b>${n}</b></span>` : ''; };
function qgHTML() {
  const s = z(), st = K.stapel(s, D), m = K.mission(s, D), teams = D.teams.filter(t => t.etage === 1), leg = D.helden.filter(h => h.team === 'leg');
  const fehlen = K.fehlt(s, D).length, gold = D.helden.filter(h => s.hat[h.id] >= 1).length, kristall = D.helden.filter(h => s.hat[h.id] === 2).length;
  return `<div class="kj seite qg"><header class="kopf"><button class="rund" data-act="home" aria-label="Zurück">${IC.zurueck}</button><h1>Hauptquartier</h1>${blitzeHTML()}<span class="zaehler">${K.anzahl(s)} / ${D.helden.length}</span></header>
    <div class="plan"><img src="${bild('h_qg')}" alt="Das geheime Hauptquartier unter dem Teich mit acht Räumen">${teams.map((t, i) => {
      const da = stehtIn(t.id), ruft = st.some(id => HELD[id].team === t.id), [x, y, b, h] = RAEUME[i];
      return `<button class="raumfeld ${da.length === 6 ? 'voll' : ''} ${da.length || ruft ? 'offen' : ''} ${ruft ? 'ruft' : ''}" data-act="kj-raum" data-v="${t.id}" style="left:${x}%;top:${y}%;width:${b}%;height:${h}%" aria-label="Raum ${t.verb}, ${da.length} von 6 Figuren">
        <span class="raum-mini">${da.map(f => figBild(f.id, true)).join('')}</span><span class="rs">${m === t.id && da.length < 6 ? IC.ziel : ''}<b lang="fr">${t.verb}</b>${da.length}/6</span></button>`; }).join('')}</div>
    <div class="legenden" aria-label="Legenden">${leg.map(h => (h.id in s.hat ? `<button data-act="kj-gross" data-v="${h.id}">${figBild(h.id, true)}<span lang="fr">${esc(h.name)}</span></button>` : `<span class="leer"><img src="${bild(`${h.id}_k`)}" alt=""><span>Legende</span></span>`)).join('')}</div>
    <p class="qg-info">${fehlen ? '<b>Ein Raum, ein Verb.</b> Sechs Helden stehen für sechs Personen. Ist der Raum voll, ist das Verb fertig konjugiert.' : gold < D.helden.length ? `<b>Alle Figuren gefunden!</b> Jede Kiste macht jetzt eine Figur zu Gold: ${gold} von ${D.helden.length}.` : kristall < D.helden.length ? `<b>Alles in Gold!</b> Jede Kiste macht jetzt eine Figur zu Kristall: ${kristall} von ${D.helden.length}.` : `<b>Alles aus Kristall!</b> Jede Kiste bringt jetzt einen Stern. Du hast ${s.sterne}.`}</p>
    ${s.kisten ? `<button class="knopf gross mitte" data-act="kj-kiste">Kiste öffnen ${IC.weiter}</button>` : st.length ? `<button class="knopf gross mitte" data-act="kj-raum" data-v="${HELD[st[0]].team}">${st.length === 1 ? 'Figur' : `${st.length} Figuren`} aufstellen ${IC.weiter}</button>` : `<button class="knopf gross mitte" data-act="kj-start" data-v="training">Weiter trainieren ${IC.weiter}</button>`}</div>`;
}
/* Ein Raum: sechs Plätze für sechs Personen. Wer eine Figur in der Hand hat, tippt auf ihren Platz; für drei Blitze holt man
   sich eine fehlende Figur durch Tippen auf ihren leeren Platz. */
function raumHTML() {
  const s = z(), t = TEAM[raum], figs = imTeam(raum), da = stehtIn(raum), voll = da.length === 6, st = K.stapel(s, D).filter(id => HELD[id].team === raum);
  if (!st.includes(gewaehlt)) gewaehlt = st[0] || null;
  const holen = !gewaehlt && !voll && s.blitze >= K.BLITZE, anders = K.stapel(s, D).find(id => HELD[id].team !== raum), sucht = K.mission(s, D) === raum, w = gewaehlt && HELD[gewaehlt];
  const zeile = w ? `<p><b>${esc(w.name)}</b> ${/ et |^Les /.test(w.name) ? 'zeigen' : 'zeigt'} ${fr(`«${K.mitPron(w.pron, K.form(t.verb, w.p))}»`)}. Tippe auf den richtigen Platz.</p><div class="ab-figs">${st.map(id => `<button class="${gewaehlt === id ? 'an' : ''}" data-act="kj-nimm" data-v="${id}" aria-label="${esc(HELD[id].name)}">${figBild(id, true)}</button>`).join('')}</div>`
    : voll ? `<p><b>Team komplett!</b> Du hast ${fr(`«${t.verb}»`)} fertig konjugiert. Tippe eine Figur an, um sie gross zu sehen.</p><button class="knopf hell" data-act="kj-sag" data-v="${t.id === 'etre' ? 'k_etre' : t.id === 'avoir' ? 'k_avoir' : `k_${t.id}`}_tab">${IC.ton} Alle Formen hören</button>`
      : holen ? `<p><b>Du hast ${s.blitze} Blitze.</b> Tippe auf einen leeren Platz und hol dir die Figur für drei Blitze.</p>`
        : `<p>Noch ${6 - da.length} ${6 - da.length === 1 ? 'Platz ist' : 'Plätze sind'} frei. ${sucht ? 'Dieses Team wird gesucht: Jede zweite Kiste kommt von hier.' : 'Sollen die Kisten eher dieses Team bringen?'}</p>${sucht ? '' : `<button class="knopf hell" data-act="kj-mission" data-v="${raum}">${IC.ziel} Dieses Team suchen</button>`}`;
  return `<div class="kj seite raumansicht"><header class="kopf"><button class="rund" data-act="kj-qg" aria-label="Zurück">${IC.zurueck}</button><h1><span lang="fr">${t.verb}</span> <small>${t.de}</small></h1>${blitzeHTML()}<span class="zaehler">${da.length} / 6</span></header>
    <div class="raum ${voll ? 'voll' : ''}" style="--t:${t.farbe}"><img class="raum-bg" src="${bild(`r_${raum}`)}" alt="Raum des Teams ${t.verb}">${figs.map((f, i) => {
      const steht = s.steht.includes(f.id);
      return `<button class="platz p${i} ${steht ? 'da' : ''} ${gewaehlt || holen ? 'frei' : ''} ${zuletzt === f.id ? 'neu' : ''}" data-act="${steht ? 'kj-gross' : 'kj-platz'}" data-v="${f.id}" aria-label="${steht ? esc(f.name) : `Platz für ${K.GRUPPE[f.p]}`}">${steht ? `<span class="steher" style="--i:${i}">${figBild(f.id)}</span>` : `<span class="steher"><img class="schatten" src="${bild(f.id)}" alt=""></span>`}<span class="plak" lang="fr">${steht ? (f.p ? `${K.GRUPPE[f.p]} ` : K.pronText('je', K.form(t.verb, 0))) + teil(t.verb, f.p) : `${f.p || !K.vokal(K.form(t.verb, 0)) ? `${K.GRUPPE[f.p]} ` : "j'"}…`}</span></button>`;
    }).join('')}</div>
    <div class="ablage">${zeile}${!w && anders ? `<button class="knopf" data-act="kj-raum" data-v="${HELD[anders].team}">Nächste Figur aufstellen ${IC.weiter}</button>` : !w && s.kisten ? `<button class="knopf" data-act="kj-kiste">Kiste öffnen ${IC.weiter}</button>` : ''}</div></div>`;
}
function raumZeigen() { wurzel.innerHTML = raumHTML(); zuletzt = null; }
function inRaum(t, id = null) { raum = t; gewaehlt = id; zuletzt = null; zu(); A.nav('kjraum'); }
function platz(id) {
  const s = z(), h = HELD[id];
  if (gewaehlt) {
    const w = HELD[gewaehlt];
    if (!K.stelle(s, D, gewaehlt, h.p)) { SFX.falsch(); melde(`${esc(w.name)} ${/ et |^Les /.test(w.name) ? 'gehören' : 'gehört'} zu ${fr(`«${w.pron}»`)}.`); return; }
    id = gewaehlt; gewaehlt = null;
  } else if (!K.wuensche(s, D, id)) {
    melde(s.blitze ? `${s.blitze === 1 ? 'Ein Blitz' : `${s.blitze} Blitze`} von dreien. Fülle eine Kiste, dann kommt die nächste Figur.` : 'Fülle eine Kiste, dann kommt die nächste Figur.'); return;
  }
  A.save(); zuletzt = id; SFX.steht(); raumZeigen();
  const voll = stehtIn(raum).length === 6;
  A.leo([{ pause: 250 }, id].concat(voll ? [{ pause: 300 }, 'kj_equipe'] : []));
  if (voll) setTimeout(() => { if (A.view() !== 'kjraum') return; SFX.fanfare(); konfetti($('.raum'), TEAM[raum].farbe); }, 350);
}
let mt = 0;
function melde(t) { $('.kj-melde')?.remove(); document.body.insertAdjacentHTML('beforeend', `<div class="kj kj-melde" role="status">${t}</div>`); clearTimeout(mt); mt = setTimeout(() => $('.kj-melde')?.remove(), 3400); }

/* ------------------------------------------------------------------ Bedienung */
const TUN = {
  leo: () => A.say([wahl(['kj_hallo_01', 'kj_hallo_02', 'kj_baron'])]),
  thema: b => { z().thema = b.dataset.v; A.save(); SFX.tipp(); A.render(); },
  start: b => { SFX.tipp(); const v = b.dataset.v; if (v === 'trick') { R = null; T = { s: 0, an: {} }; A.nav('kjlauf'); } else runde(v); },
  info: () => melde(K.bedarf(z()) > K.LAMPEN ? 'Heute hast du schon drei Kisten gefüllt. Für die nächste braucht jedes Licht zwei Treffer.' : 'Jede richtige Antwort beim ersten Versuch macht ein Licht an.'),
  kiste, auf, zu, sag: b => A.say([b.dataset.v]),
  ende, waehle, tabende, taste: b => taste(b.dataset.v), loesch, fertig,
  reihe: b => { const a = R.a; if (a.zu || a.fest[+b.dataset.v]) return; a.reihe = +b.dataset.v; tab(); },
  weiter: () => { A.stopp(); R.i++; R.a = null; zeige(); window.scrollTo(0, 0); },
  schritt: b => schritt(+b.dataset.v), anderes: () => { SFX.tipp(); jedes(); }, schneid: schneide, person: personZeigen,
  hin: () => { const h = O && O.h; if (h && h.p != null && O.art === 'neu') inRaum(h.team, h.id); else { zu(); A.nav('kjqg'); } },
  wunsch: () => inRaum(K.mission(z(), D)),
  qg: () => { SFX.tipp(); zu(); A.nav('kjqg'); }, raum: b => { SFX.tipp(); inRaum(b.dataset.v); }, nimm: b => { gewaehlt = b.dataset.v; SFX.tipp(); raumZeigen(); },
  platz: b => platz(b.dataset.v), gross: b => detail(b.dataset.v),
  mission: b => { z().mission = b.dataset.v; A.save(); SFX.tipp(); raumZeigen(); melde(`Jede zweite Kiste bringt jetzt jemanden aus dem Team ${fr(`«${TEAM[b.dataset.v].verb}»`)}.`); },
};
return {
  homeHTML, anteil, zu, offen: () => szene.classList.contains('open'),
  klick(act, b) { const f = TUN[act.slice(3)]; if (f) f(b); },
  /* Ansicht zeichnen; ohne laufende Runde (z. B. «Vorwärts» im Browser) zurück zur Startseite */
  render(name) {
    if (name === 'kjqg') wurzel.innerHTML = qgHTML();
    else if (name === 'kjraum' && raum) raumZeigen();
    else if (name === 'kjlauf' && T) trickZeigen();
    else if (name === 'kjlauf' && R) zeige();
    else return false;
    return true;
  },
  verlassen() { R = null; T = null; },
  /* PC-Tastatur: schreiben, Enter = weiter, Ziffern = Auswahl */
  taste(e) {
    if (szene.classList.contains('open')) { if (e.key === 'Escape' && O && (!O.art || O.art === 'detail')) zu(); return; }
    if (A.view() !== 'kjlauf') return;
    const weiter = $('[data-act="kj-weiter"]');
    if (e.key === 'Enter') { if (weiter) TUN.weiter(); else if (R && R.a && R.a.art === 'tippen') fertig(); else return; e.preventDefault(); return; }
    if (!R || !R.a) return;
    if (R.a.art === 'tippen') { if (e.key === 'Backspace') loesch(); else if (/^[a-zàâäçéèêëîïôöùûü']$/i.test(e.key)) taste(e.key.toLowerCase()); else return; e.preventDefault(); return; }
    const c = /^[1-6]$/.test(e.key) && $$('.kj .wahlchip')[+e.key - 1];
    if (c && !c.disabled) { c.click(); e.preventDefault(); }
  },
};
};
})();
