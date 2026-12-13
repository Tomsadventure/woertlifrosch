/* Konjugieren – der Lern-Kern ohne Bildschirm: regelmässige -er-Verben, être, avoir, Kisten und Sammelfiguren.
   Regeln und Zahlen dahinter: Docs/Konzept_Konjugieren.md. Geprüft von Scripts/test.mjs, Bildschirme: konjugieren.js,
   Daten: konj_daten.js (window.KONJ = { verben, saetze, teams, helden }, erzeugt von Scripts/daten.py).
   z = Lernstand (S.konj), D = Daten, rnd = Zufall 0 … 1 (für die Tests austauschbar), heute = 'JJJJ-MM-TT'. */
(root => {
'use strict';
/* ------------------------------------------------------------------ Formen */
const PRON = [['je'], ['tu'], ['il', 'elle', 'on'], ['nous'], ['vous'], ['ils', 'elles']];
const PRON_DE = { je: 'ich', tu: 'du', il: 'er', elle: 'sie', on: 'man, wir', nous: 'wir', vous: 'ihr / Sie', ils: 'sie (Mehrzahl)', elles: 'sie (Mehrzahl, nur weiblich)' };
// Die sechs Personen wie in der Tabelle im Buch (il/elle/on), dazu die deutsche Reihe (er/sie/es)
const GRUPPE = ['je', 'tu', 'il/elle/on', 'nous', 'vous', 'ils/elles'], GRUPPE_DE = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie'];
const END = ['e', 'es', 'e', 'ons', 'ez', 'ent'];
const UNREG = { 'être': ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], 'avoir': ['ai', 'as', 'a', 'avons', 'avez', 'ont'] };
const GRUND = ['être', 'avoir'], BEDEUTUNG = { 'être': 'sein', 'avoir': 'haben' };
const stamm = inf => inf.slice(0, -2);
const form = (inf, p) => (UNREG[inf] ? UNREG[inf][p] : stamm(inf) + END[p]);
const formen = inf => END.map((e, p) => form(inf, p));
/* j' vor Vokal und stummem h (alle h-Verben der Liste haben ein stummes h: habiter, habiller, hésiter) */
const vokal = f => /^[aeiouyh]/i.test(f.normalize('NFD'));
const mitPron = (pron, f) => (pron === 'je' && vokal(f) ? `j'${f}` : `${pron} ${f}`);
const pronText = (pron, f) => (pron === 'je' && vokal(f) ? "j'" : `${pron} `);
const person = pron => PRON.findIndex(l => l.includes(pron));
const topfVon = inf => (UNREG[inf] ? inf : 'er');             // unter welchem Namen der Stand geführt wird
const wahl = (a, rnd) => a[Math.floor(rnd() * a.length)];
const mische = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* --------------------------------------------------------------- Lernstand
   So viele Treffer, bis eine Form als sicher gilt: être und avoir sind die Grundlage und brauchen mehr. */
const ZIEL = { er: 3, 'être': 5, avoir: 5 };
const LAMPEN = 6, VOLLE = 3, SPAET = 2;                       // 6 Lampen je Kiste; die ersten 3 Kisten am Tag zu 6 Treffern, danach doppelt so viele
const GRUND_LICHTER = 12;                                     // sitzt être bzw. avoir ganz: höchstens so viele Lichter am Tag aus diesem Thema allein
const MISSION = 0.5, SELTEN = 0.28, SCHUTZ = 2, BLITZE = 3, LEGENDE = 15;
const STUFEN = ['', 'gold', 'kristall'];                      // hat[id] = 0 normal, 1 Gold, 2 Kristall
function blank() {
  return { stand: { er: [0, 0, 0, 0, 0, 0], 'être': [0, 0, 0, 0, 0, 0], avoir: [0, 0, 0, 0, 0, 0] }, gesehen: {}, wieder: [], nr: 0, tabellen: 0, letzte: '',
    licht: 0, kisten: 0, offen: 0, tag: { d: '', k: 0, g: 0 }, hat: {}, steht: [], blitze: 0, pech: 0, mission: '', sterne: 0, thema: 'er', trick: false,
    pruef: [] };
}
const ganz = (x, max) => Math.max(0, Math.min(max, Math.floor(+x) || 0));
/* Gespeicherten Stand prüfen und ergänzen: Unbekanntes fällt weg, neue Figuren oder Verben stören nicht */
function laden(d, D) {
  const z = blank();
  if (!d || typeof d !== 'object') return z;
  const ids = new Set(D.helden.map(h => h.id)), obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  for (const k of Object.keys(ZIEL)) z.stand[k] = z.stand[k].map((_, p) => ganz((obj(d.stand)[k] || [])[p], ZIEL[k]));
  const namen = new Set([...D.verben.map(v => v.inf), ...D.saetze.map(s => s.id)]);
  for (const [k, n] of Object.entries(obj(d.gesehen))) if (namen.has(k) && n > 0) z.gesehen[k] = ganz(n, 1e9);
  z.wieder = (Array.isArray(d.wieder) ? d.wieder : []).filter(w => w && UNREG[w.inf] && w.p >= 0 && w.p < 6).slice(0, 12).map(w => ({ inf: w.inf, p: ganz(w.p, 5), nr: ganz(w.nr, 1e9) }));
  for (const k of ['nr', 'tabellen', 'kisten', 'offen', 'blitze', 'pech', 'sterne']) z[k] = ganz(d[k], 1e9);
  z.licht = ganz(d.licht, LAMPEN * SPAET - 1);
  z.letzte = typeof d.letzte === 'string' ? d.letzte : '';
  const t = obj(d.tag); z.tag = { d: typeof t.d === 'string' ? t.d : '', k: ganz(t.k, 1e6), g: ganz(t.g, 1e6) };
  for (const [id, s] of Object.entries(obj(d.hat))) if (ids.has(id)) z.hat[id] = ganz(s, 2);
  z.steht = [...new Set(Array.isArray(d.steht) ? d.steht : [])].filter(id => id in z.hat);
  z.mission = D.teams.some(x => x.id === d.mission) ? d.mission : '';
  z.thema = ['er', 'etre', 'avoir', 'alle'].includes(d.thema) ? d.thema : 'er';
  z.trick = !!d.trick;
  z.pruef = (Array.isArray(d.pruef) ? d.pruef : []).filter(x => x && x.n > 0).slice(-20).map(x => ({ d: String(x.d || ''), gut: ganz(x.gut, 99), n: ganz(x.n, 99) }));
  return z;
}
const istSicher = (z, k, p) => z.stand[k][p] >= ZIEL[k];
const sichere = (z, k) => [0, 1, 2, 3, 4, 5].filter(p => istSicher(z, k, p)).length;
const merke = (z, inf, p) => { const k = topfVon(inf); z.stand[k][p] = Math.min(ZIEL[k], z.stand[k][p] + 1); };
/* Fehler bei être oder avoir: ein Punkt zurück, und genau diese Form kommt bald nochmals */
function schief(z, inf, p) {
  if (!UNREG[inf]) return;
  z.stand[inf][p] = Math.max(0, z.stand[inf][p] - 1);
  if (!z.wieder.some(x => x.inf === inf && x.p === p)) z.wieder.push({ inf, p, nr: z.nr });
  z.wieder = z.wieder.slice(-12);
}

/* ---------------------------------------------------------------- Aufgaben
   être und avoir müssen sitzen. Darum kommen sie in jeder Runde vor: bei den -er-Verben zwei von sechs (Prüfung: drei von zehn),
   bei «Alles» jede zweite Aufgabe; bei den Tabellen jede dritte bzw. jede zweite. Die erste Aufgabe ist dort immer ein -er-Verb. */
function mischung(z, thema, n, rnd = Math.random) {
  if (thema === 'etre' || thema === 'avoir') return Array(n).fill(thema === 'etre' ? 'être' : 'avoir');
  const v = mische(GRUND, rnd);
  if (n === 1) { const jede = thema === 'er' ? 3 : 2; z.tabellen++; return [z.tabellen % jede ? 'er' : GRUND[(z.tabellen / jede) % 2 ? 0 : 1]]; }
  const l = Array(n).fill('er'), plaetze = [];
  if (thema === 'alle') for (let i = 1; i < n; i += 2) plaetze.push(i);
  else for (let i = 1; i + 1 < n; i += 3) plaetze.push(i + Math.floor(rnd() * 2));   // in jedem Dreierblock nach der ersten Aufgabe eine
  plaetze.forEach((i, j) => { l[i] = v[j % 2]; });
  return l;
}
/* Das am längsten nicht gesehene zuerst; nie Gesehenes ist immer zuvorderst (unter Gleichen entscheidet der Zufall) */
function aeltestes(z, liste, name, rnd) {
  const alt = Math.min(...liste.map(x => z.gesehen[name(x)] || 0));
  const x = wahl(liste.filter(y => (z.gesehen[name(y)] || 0) === alt), rnd);
  z.gesehen[name(x)] = Math.max(1, z.nr);
  return x;
}
/* Eine Person, die noch unsicher ist, kommt öfter; nie zweimal nacheinander dieselbe. war (Prüfung) = was in dieser Runde schon kam:
   dort kommen zuerst alle sechs Personen einmal dran */
function personFuer(z, k, erlaubt, rnd, war = []) {
  const oft = p => war.filter(x => x === `${k}${p}`).length, min = Math.min(...erlaubt.map(oft));
  const l = erlaubt.filter(p => `${k}${p}` !== z.letzte && oft(p) === min);
  return wahl((l.length ? l : erlaubt).flatMap(p => Array(1 + ZIEL[k] - z.stand[k][p]).fill(p)), rnd);
}
/* art: wuerfel, satz, wer, tippen, tabelle · verb: 'er', 'être', 'avoir' · o.pruefung: nur für die Prüfung reservierte Verben
   o.thema: bei être/avoir kommt Schiefgegangenes zuerst wieder, frühestens zwei Aufgaben später (nie in der Prüfung)
   o.war: Formen dieser Prüfung («être3»), damit keine zweimal kommt */
function aufgabe(z, D, art, verb, o = {}, rnd = Math.random) {
  z.nr++;
  const a = { art, versuch: 0, zu: false };
  if (verb === 'er') {
    let p = null, l = D.verben.filter(v => !!v.pruef === !!o.pruefung);
    if (art === 'tabelle') l = l.filter(v => v.tab);
    else {
      p = personFuer(z, 'er', art === 'wer' ? [1, 3, 4, 5] : [0, 1, 2, 3, 4, 5], rnd, o.war);      // «je» und «il» haben dieselbe Form: dort nicht fragen
      l = l.filter(v => v.pron.some(x => person(x) === p));
    }
    const v = aeltestes(z, l, x => x.inf, rnd);
    Object.assign(a, { inf: v.inf, de: v.de, rest: `${v.rest}.`, satz: v.satz, neu: v.stufe === 'neu', tonInf: v.id });
    if (p != null) { a.p = p; a.pron = v.pron.find(x => person(x) === p); a.ton = `${v.id}_${a.pron}`; }
    if (v.tab) a.tonTab = `${v.id}_tab`;
  } else {
    let inf = verb, p = null;
    if (art !== 'tabelle') {
      const i = o.pruefung ? -1 : z.wieder.findIndex(x => z.nr - x.nr > 1 && (o.thema === 'er' || o.thema === 'alle' || x.inf === inf) && `${x.inf}${x.p}` !== z.letzte);
      if (i >= 0) ({ inf, p } = z.wieder.splice(i, 1)[0]); else p = personFuer(z, inf, [0, 1, 2, 3, 4, 5], rnd, o.war);
    }
    const id = inf === 'être' ? 'k_etre' : 'k_avoir';
    Object.assign(a, { inf, de: BEDEUTUNG[inf], neu: false, tonInf: id, tonTab: `${id}_tab` });
    if (p != null) {
      const s = aeltestes(z, D.saetze.filter(x => x.inf === inf && x.p === p), x => x.id, rnd);
      Object.assign(a, { p, pron: s.pron, rest: s.rest, satz: s.de, ton: s.id });
    }
  }
  if (a.p != null) { a.form = form(a.inf, a.p); z.letzte = `${topfVon(a.inf)}${a.p}`; }
  return a;
}
/* Vier Formen zur Wahl; bei être/avoir ist immer die Form des anderen Verbs dabei (il est / il a) */
function wahlSatz(a, rnd = Math.random) {
  const eigene = mische([...new Set(formen(a.inf))].filter(f => f !== a.form), rnd);
  const fremd = UNREG[a.inf] ? [form(a.inf === 'être' ? 'avoir' : 'être', a.p)] : [];
  return mische([a.form, ...fremd, ...eigene].slice(0, 4), rnd);
}
/* Vier Pronomen zur Wahl, keines ausser dem gesuchten passt zur Form */
function wahlWer(a, rnd = Math.random) {
  const andere = mische([0, 1, 2, 3, 4, 5].filter(q => form(a.inf, q) !== a.form), rnd).slice(0, 3);
  return mische([a.pron, ...andere.map(q => wahl(PRON[q], rnd))], rnd);
}
const putz = t => t.toLowerCase().trim().replace(/[’`´‘]/g, "'").replace(/\s+/g, ' ');
const ohneAkzent = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '');
/* Geschriebene Antwort: '' leer · 'ok' (mit oder ohne Pronomen) · 'akzent' · 'stamm' (Stamm stimmt, Endung nicht) · 'falsch' */
function pruefe(a, text) {
  let e = putz(text);
  if (!e) return '';
  const vorne = [`${a.pron} `, "j'", 'je '].find(x => (x === `${a.pron} ` || a.pron === 'je') && e.startsWith(x) && e.length > x.length);
  if (e !== a.form && vorne) e = e.slice(vorne.length).trim();
  if (e === a.form) return vorne === 'je ' && vokal(a.form) ? 'falsch' : 'ok';
  if (ohneAkzent(e) === ohneAkzent(a.form)) return 'akzent';
  return !UNREG[a.inf] && e.startsWith(stamm(a.inf)) ? 'stamm' : 'falsch';
}

/* ------------------------------------------------------------------ Kisten */
function neuerTag(z, heute) { if (z.tag.d !== heute) { z.tag = { d: heute, k: 0, g: 0 }; z.licht = Math.min(z.licht, LAMPEN - 1); } }
const bedarf = z => (z.tag.k < VOLLE ? LAMPEN : LAMPEN * SPAET);
const bisKiste = z => Math.max(1, bedarf(z) - z.licht);
/* Lampe i: 0 aus, 1 halb, 2 an */
const lampe = (z, i) => { const je = bedarf(z) / LAMPEN, n = z.licht - i * je; return n >= je ? 2 : n > 0 ? 1 : 0; };
/* Sitzen im Thema être bzw. avoir alle sechs Formen, gibt es dort am Tag nur noch zwölf Lichter (sonst liesse es sich ewig wiederholen) */
const gesperrt = (z, thema) => (thema === 'etre' || thema === 'avoir') && sichere(z, thema === 'etre' ? 'être' : 'avoir') === 6 && z.tag.g >= GRUND_LICHTER;
/* n Lichter; zurück: { licht, kisten } = angegangene Lichter und dabei voll gewordene Kisten */
function treffer(z, thema, heute, n = 1) {
  neuerTag(z, heute);
  let licht = 0, kisten = 0;
  for (let i = 0; i < n; i++) {
    if (gesperrt(z, thema)) break;
    if ((thema === 'etre' || thema === 'avoir') && sichere(z, thema === 'etre' ? 'être' : 'avoir') === 6) z.tag.g++;
    licht++; z.licht++;
    if (z.licht >= bedarf(z)) { z.licht = 0; z.kisten++; z.tag.k++; kisten++; }
  }
  return { licht, kisten };
}

/* -------------------------------------------------------- Sammeln: eine Kiste = eine Figur
   Mission: die Hälfte der Kisten kommt aus dem gesuchten Team · nach zwei Doppelten nacheinander sicher eine neue · jede 15. Kiste
   eine neue Legende · drei Doppelte = drei Blitze = eine fehlende Figur nach Wahl. Ist alles da: jede Kiste macht eine Figur zu Gold,
   danach zu Kristall, nie doppelt; danach gibt es Sterne. Kommt eine neue Etage dazu, bringen die Kisten wieder neue Figuren. */
const fehlt = (z, D, f = () => true) => D.helden.filter(h => !(h.id in z.hat) && f(h));
const teamVoll = (z, D, t) => !fehlt(z, D, h => h.team === t).length;
const mission = (z, D) => { const t = D.teams.find(x => x.id === z.mission); return t && !teamVoll(z, D, t.id) ? t.id : (D.teams.find(x => !teamVoll(z, D, x.id)) || { id: '' }).id; };
const anzahl = z => Object.keys(z.hat).length;
const stapel = (z, D) => D.helden.filter(h => h.p != null && h.id in z.hat && !z.steht.includes(h.id)).map(h => h.id);
function ziehe(z, D, rnd = Math.random) {
  if (z.kisten < 1) return null;
  z.kisten--; z.offen++;
  const leg = h => h.team === 'leg', legenden = fehlt(z, D, leg);
  if (!fehlt(z, D).length) {
    const stufe = [0, 1].find(s => D.helden.some(h => z.hat[h.id] === s));
    if (stufe == null) { z.sterne++; return { id: wahl(D.helden, rnd).id, art: 'stern' }; }
    const h = wahl(D.helden.filter(x => z.hat[x.id] === stufe), rnd);
    z.hat[h.id] = stufe + 1;
    return { id: h.id, art: STUFEN[stufe + 1] };
  }
  let h;
  if (z.offen % LEGENDE === 0 && legenden.length) h = wahl(legenden, rnd);
  else {
    const m = mission(z, D), aus = m && rnd() < MISSION ? x => x.team === m : x => !leg(x), selten = rnd() < SELTEN;
    const kandidaten = D.helden.filter(x => aus(x) && (x.stufe !== 'normal') === selten);
    h = wahl(kandidaten.length ? kandidaten : D.helden.filter(aus), rnd);
    if (h.id in z.hat && z.pech >= SCHUTZ) h = wahl(fehlt(z, D, aus).length ? fehlt(z, D, aus) : fehlt(z, D), rnd);
  }
  if (h.id in z.hat) { z.blitze++; z.pech++; return { id: h.id, art: 'doppelt' }; }
  z.hat[h.id] = 0; z.pech = 0;
  if (h.p == null) z.steht.push(h.id);                         // Legenden haben keinen Platz im Raum zu suchen
  return { id: h.id, art: 'neu' };
}
/* Drei Blitze gegen eine fehlende Figur nach Wahl (Legenden gibt es nur aus Kisten) */
function wuensche(z, D, id) {
  const h = D.helden.find(x => x.id === id);
  if (!h || h.p == null || id in z.hat || z.blitze < BLITZE) return false;
  z.blitze -= BLITZE; z.hat[id] = 0; z.steht.push(id);
  return true;
}
function stelle(z, D, id, p) {
  const h = D.helden.find(x => x.id === id);
  if (!h || h.p !== p || !(id in z.hat) || z.steht.includes(id)) return false;
  z.steht.push(id);
  return true;
}

const api = { PRON, PRON_DE, GRUPPE, GRUPPE_DE, END, UNREG, GRUND, BEDEUTUNG, ZIEL, LAMPEN, VOLLE, SPAET, GRUND_LICHTER, BLITZE, LEGENDE, STUFEN,
  stamm, form, formen, vokal, mitPron, pronText, person, topfVon, wahl, mische, blank, laden, istSicher, sichere, merke, schief, mischung, aufgabe, wahlSatz,
  wahlWer, putz, pruefe, neuerTag, bedarf, bisKiste, lampe, gesperrt, treffer, fehlt, teamVoll, mission, anzahl, stapel, ziehe, wuensche, stelle };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Konj = api;
})(typeof window !== 'undefined' ? window : globalThis);
