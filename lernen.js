/* Wörtli-Frosch – der Lern-Kern: Lernstand je Wort, Runden zusammenstellen, Antworten prüfen, Puzzles, Sticker.
   Ohne Bildschirm-Code, damit Scripts/test.mjs alles mit Node prüfen kann (window.Lernen bzw. module.exports).
   Gleich aufgebaut wie bei Wörtli-Panda; neu: französische Akzente, Apostroph/Bindestrich im Puzzle, Stickeralbum. */
(function (root) {
'use strict';

/* ============================================================ Lernstand
   Jedes Wort hat eine Stufe 0–5:
   0 neu · 1 kennengelernt (Karte) · 2 einmal erkannt · 3 zweimal erkannt (bereit zum Schreiben)
   4 einmal richtig geschrieben · 5 sicher = in einer späteren Runde nochmals richtig geschrieben (oder im Wörtlitest richtig).
   Erkennen (Hören, Wählen, Memory) bringt ein Wort höchstens auf 3, Schreiben auf 4 und 5. */
const MAX = 5;
const RECOGNIZE = ['hoeren', 'waehlen_fr', 'waehlen_de', 'memory'];
const SPELL = ['puzzle', 'tippen'];

function blank() { return { box: 0, right: 0, wrong: 0, last: 0, r4: -1 }; }

/* kind = Aufgabenart, result = 'first' (beim 1. Versuch richtig) | 'second' (beim 2. Versuch) | 'wrong' (zweimal falsch)
   round = Nummer der Runde (für »in einer späteren Runde«), now = Zeitstempel. Gibt den neuen Stand zurück (Kopie). */
function record(st, kind, result, round, now) {
  const s = Object.assign(blank(), st);
  s.last = now || 0;
  if (result === 'wrong') s.wrong++; else s.right++;
  if (kind === 'karte') { if (s.box === 0) s.box = 1; return s; }
  if (kind === 'test') {
    if (result === 'first') s.box = MAX;
    else if (result === 'wrong') s.box = Math.min(s.box, 2);
    return s;
  }
  if (RECOGNIZE.includes(kind)) {
    if (result === 'first') s.box = Math.max(s.box, Math.min(3, Math.max(s.box, 1) + 1));
    else if (result === 'wrong') s.box = Math.max(1, Math.min(s.box, 3) - 1);
    return s;
  }
  if (SPELL.includes(kind)) {
    if (result === 'first') {
      if (s.box < 4) { s.box = 4; s.r4 = round; }
      else if (s.box === 4 && round !== s.r4) s.box = 5;
    } else if (result === 'wrong' && s.box >= 4) { s.box = 3; s.r4 = -1; }
    return s;
  }
  return s;
}

/* ================================================== Antworten prüfen
   Ohne Gross/klein, Leerzeichen am Rand und Satzzeichen am Ende (»Comment?« = »comment«); ’ = '; »ami / amie« = »ami/amie«.
   Akzente zählen (wie in der Schule) – fehlt nur ein Akzent, sagt onlyAccents() das, damit die App »Achte auf die Akzente« zeigt. */
function norm(s) {
  return String(s == null ? '' : s).normalize('NFC').toLowerCase()
    .replace(/[’‘`´]/g, "'").replace(/…/g, '...').replace(/\s*\.\.\.\s*/g, ' ... ')
    .replace(/\s*\/\s*/g, '/').replace(/\s*'\s*/g, "'").replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ').trim().replace(/[.!?,;:\s]+$/, '').trim();
}
const bare = s => norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
const isRight = (w, input) => w.antworten.some(a => norm(a) === norm(input));
const onlyAccents = (w, input) => !isRight(w, input) && w.antworten.some(a => bare(a) === bare(input));

function lev(a, b) {
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d;
}
/* Wie nah ist die Eingabe? { dist, answer } zur nächsten erlaubten Antwort */
function closest(w, input) {
  const x = norm(input);
  let best = null;
  w.antworten.forEach(a => { const y = norm(a), d = lev(y, x)[y.length][x.length]; if (!best || d < best.dist) best = { dist: d, answer: a }; });
  return best;
}
/* Buchstabe für Buchstabe vergleichen (für die Anzeige nach dem 2. Fehler):
   [{c, s}] mit s = 'ok' | 'falsch' (anderer Buchstabe) | 'fehlt' (hätte da sein müssen) | 'zuviel' (gehört weg) */
function diff(answer, input) {
  const a = norm(answer), b = norm(input), d = lev(a, b), out = [];
  let i = a.length, j = b.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      out.push(a[i - 1] === b[j - 1] ? { c: a[i - 1], s: 'ok' } : { c: a[i - 1], s: 'falsch', got: b[j - 1] }); i--; j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) { out.push({ c: a[i - 1], s: 'fehlt' }); i--; }
    else { out.push({ c: b[j - 1], s: 'zuviel' }); j--; }
  }
  return out.reverse();
}

/* ================================================================ Puzzles */
// Ablenker: zuerst ein Akzent-Zwilling (é/è/e, à/a, ç/c …) – genau das muss man im Französischen üben –, dann ähnliche Buchstaben
const SIMILAR = {
  a: ['à', 'e'], 'à': ['a', 'â'], 'â': ['à', 'a'], e: ['é', 'è'], 'é': ['è', 'e', 'ê'], 'è': ['é', 'ê'], 'ê': ['è', 'é'],
  'ë': ['e', 'é'], i: ['î', 'y'], 'î': ['i', 'ï'], 'ï': ['i', 'î'], o: ['ô', 'u'], 'ô': ['o'], u: ['ù', 'o'], 'ù': ['u', 'û'],
  'û': ['u', 'ù'], c: ['ç', 'k', 's'], 'ç': ['c', 's'], s: ['z', 'c'], z: ['s'], b: ['p', 'd'], p: ['b'], d: ['t', 'b'],
  t: ['d'], g: ['j', 'q'], j: ['g'], q: ['k', 'c'], k: ['c', 'q'], v: ['f', 'w'], f: ['v'], m: ['n'], n: ['m'], r: ['l'],
  l: ['r'], h: ['k'], x: ['s'], y: ['i'], w: ['v'],
};
const LETTER = /[a-zàâäçéèêëîïôöùûüÿœæ0-9]/;
const plain = c => c.normalize('NFD').replace(/[̀-ͯ]/g, '');
function shuffle(a, rnd = Math.random) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/* Buchstaben-Puzzle (Typ »wort«): je Wort eine Gruppe; in der Gruppe Lücken (null) und feste Zeichen (' - /),
   dazu die gemischten Buchstaben und 2–3 Ablenker. Gelegt wird nur, was eine Lücke ist. */
function letterPuzzle(w, rnd = Math.random) {
  const src = norm(w.antworten[0]).replace(/\s*\.\.\.\s*/g, ' ');
  const groups = src.split(' ').map(g => g.split('').map(c => (LETTER.test(c) ? null : c)));
  const letters = src.replace(/ /g, '').split('').filter(c => LETTER.test(c));
  const cand = [...new Set(letters.flatMap(c => SIMILAR[c] || []))].filter(c => !letters.includes(c));
  const accent = shuffle(cand.filter(c => letters.some(l => plain(l) === plain(c))), rnd);
  const other = shuffle(cand.filter(c => !accent.includes(c)), rnd);
  const decoys = (accent.length ? [accent[0]] : []).concat(other, accent.slice(1)).slice(0, letters.length > 6 ? 3 : 2);
  let tiles;
  do { tiles = shuffle(letters.concat(decoys), rnd); } while (tiles.join('') === letters.join('') && letters.length > 1);
  return { groups, answer: letters.join(''), tiles };
}
/* Wort-Puzzle (Typ »phrase« und »satz«): die Wörter in die richtige Reihenfolge; »...« wird ein eigenes Kärtchen,
   das Fragezeichen am Schluss fällt weg (es zählt beim Prüfen ohnehin nicht). */
function wordTokens(s) {
  const t = String(s).replace(/\s*[?!.]+\s*$/, '').replace(/\s*\.\.\.\s*/g, ' … ').trim();
  return t ? t.split(/\s+/) : [];
}
function wordPuzzle(w, rnd = Math.random) {
  const tokens = wordTokens(w.antworten[0]);
  let tiles;
  do { tiles = shuffle(tokens.map((t, i) => ({ t, i })), rnd); } while (tiles.map(x => x.t).join(' ') === tokens.join(' ') && tokens.length > 1);
  return { answer: tokens, tiles };
}
const puzzleKind = w => (w.typ === 'wort' ? 'buchstaben' : 'woerter');

/* ================================================================ Auswahl */
/* 4 Möglichkeiten, wenn möglich aus derselben Liste und vom selben Typ. Nie ein Wort mit gleicher Bedeutung
   (»le salon« / »le séjour« = beide »das Wohnzimmer«) – sonst wären zwei Antworten richtig. */
const sameMeaning = (a, b) => a.de === b.de || norm(a.fr) === norm(b.fr);
function choices(words, target, n = 4, rnd = Math.random) {
  const others = words.filter(w => w.id !== target.id && !sameMeaning(w, target));
  let same = others.filter(w => w.liste === target.liste);
  if (same.length < n - 1) same = others;
  const pref = shuffle(same.filter(w => w.typ === target.typ), rnd);
  const rest = shuffle(same.filter(w => w.typ !== target.typ), rnd);
  return shuffle([target, ...pref.concat(rest).slice(0, n - 1)], rnd);
}

/* ============================================================ Runde mit Léo
   opts: { length (Aufgaben), hilfe: 'auto'|'puzzle'|'tastatur', rnd, now, round }
   Ergebnis: [{ kind, id }] – kind: karte | hoeren | waehlen_fr | waehlen_de | puzzle | tippen */
const DAY = 864e5;
function spellKind(w, box, hilfe) {
  if (w.typ === 'satz') return 'puzzle';
  if (hilfe === 'puzzle') return 'puzzle';
  if (hilfe === 'tastatur') return 'tippen';
  return box >= 4 ? 'tippen' : 'puzzle';
}
function kindFor(w, box, hilfe, rnd) {
  if (box <= 1) return rnd() < 0.5 ? 'hoeren' : 'waehlen_de';
  if (box === 2) return rnd() < 0.6 ? 'waehlen_fr' : 'hoeren';
  return spellKind(w, box, hilfe);
}
function buildSession(words, S, opts) {
  const rnd = opts.rnd || Math.random, now = opts.now || Date.now(), len = opts.length || 10;
  const st = id => (S.w && S.w[id]) || blank();
  const open = words.filter(w => st(w.id).box < MAX)
    .sort((a, b) => st(a.id).box - st(b.id).box || st(a.id).last - st(b.id).last || rnd() - 0.5);
  const fresh = open.filter(w => st(w.id).box === 0);
  const learning = open.filter(w => st(w.id).box > 0);
  const review = words.filter(w => st(w.id).box === MAX).sort((a, b) => st(a.id).last - st(b.id).last);
  const dueReview = review.filter(w => now - st(w.id).last > 3 * DAY);

  // Ein neues Wort kostet 2 Aufgaben (Karte + Hören), alle anderen 1. Zuerst Wörter in Arbeit (tiefste Stufe zuerst),
  // dabei Platz lassen für bis zu 3 neue (bei vielen offenen nur 1) und 2 fällige Wiederholungen; dann auffüllen.
  const cost = w => (st(w.id).box === 0 ? 2 : 1);
  let budget = len;
  const picked = [];
  const take = w => { if (w && !picked.includes(w) && cost(w) <= budget) { picked.push(w); budget -= cost(w); } };
  const reserve = Math.min(fresh.length * 2, learning.length >= len ? 2 : 6);
  const reviewSlots = Math.min(dueReview.length, 2);
  for (const w of learning) { if (budget - reserve - reviewSlots <= 0) break; take(w); }
  dueReview.slice(0, reviewSlots).forEach(take);
  fresh.slice(0, reserve / 2).forEach(take);
  [...learning, ...fresh, ...review].forEach(take);

  const tasks = [];
  picked.forEach(w => {
    const box = st(w.id).box;
    if (box === 0) tasks.push({ kind: 'karte', id: w.id, pair: true }, { kind: 'hoeren', id: w.id });
    else tasks.push({ kind: kindFor(w, box, opts.hilfe, rnd), id: w.id });
  });
  return spread(tasks, rnd);
}
/* Mischen: Karte direkt vor ihr Hören, sonst kein Wort zweimal hintereinander */
function spread(tasks, rnd) {
  const blocks = [];
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].pair) { blocks.push([tasks[i], tasks[i + 1]]); i++; } else blocks.push([tasks[i]]);
  }
  shuffle(blocks, rnd);
  const out = [];
  while (blocks.length) {
    const lastId = out.length ? out[out.length - 1].id : null;
    let k = blocks.findIndex(b => b[0].id !== lastId);
    if (k < 0) k = 0;
    out.push(...blocks.splice(k, 1)[0]);
  }
  return out.map(t => ({ kind: t.kind, id: t.id }));
}

/* Übungen einzeln (vom Startbildschirm): Wörter der gewählten Liste in einer Art, gemischt */
function buildDrill(words, kind, opts) {
  const rnd = (opts && opts.rnd) || Math.random, hilfe = (opts && opts.hilfe) || 'auto', S = (opts && opts.S) || { w: {} };
  const len = (opts && opts.length) || words.length;
  return shuffle(words.slice(), rnd).slice(0, len).map(w => {
    let k = kind;
    if (kind === 'schreiben') k = spellKind(w, ((S.w || {})[w.id] || blank()).box, hilfe);
    if (kind === 'waehlen') k = rnd() < 0.5 ? 'waehlen_fr' : 'waehlen_de';
    return { kind: k, id: w.id };
  });
}
/* Wörtlitest: Deutsch -> Französisch schreiben (Typ »satz« als Wort-Puzzle), ohne Hilfe */
function buildTest(words, count, rnd = Math.random) {
  return shuffle(words.slice(), rnd).slice(0, count || words.length).map(w => ({ kind: 'test', id: w.id }));
}
/* Memory: n Paare Bild <-> französisches Wort (keine zwei Wörter mit gleicher Bedeutung, siehe choices) */
function memoryDeck(words, pairs = 6, rnd = Math.random) {
  const pick = [];
  shuffle(words.slice(), rnd).forEach(w => { if (pick.length < pairs && !pick.some(p => sameMeaning(p, w))) pick.push(w); });
  return shuffle(pick.flatMap(w => [{ id: w.id, side: 'bild' }, { id: w.id, side: 'wort' }]), rnd);
}

/* ============================================================ Stickeralbum
   Jede Unité hat eine Albumseite (Listen.csv → Album). Lernpunkte einer Unité = Summe der Stufen ihrer Wörter.
   Seite »leo« (Unité 1: 56 Wörter x 5 = 280): alle PER_STICKER Punkte gibt es den nächsten normalen Sticker (in der
   Reihenfolge von Stickers.csv; stickers = nur die dieser Seite). Einmal verdient bleibt verdient, auch wenn Stufen wieder
   sinken. Glitzer-Sticker gibt es für Spezielles (Bedingung in Stickers.csv, geprüft in app.js).
   Seite »panini« (Unité 2): siehe unten. */
const PER_STICKER = 10;
const points = (words, W) => words.reduce((s, w) => s + (((W || {})[w.id] || {}).box || 0), 0);
function stickersEarned(stickers, have, pts) {
  const normal = stickers.filter(s => s.art === 'normal');
  const n = Math.min(normal.length, Math.floor(pts / PER_STICKER));
  return normal.slice(0, n).map(s => s.id).filter(id => !have.includes(id));
}
/* Wie viele Punkte noch bis zum nächsten normalen Sticker? null = alle normalen Sticker schon da */
function toNextSticker(stickers, have, pts) {
  const normal = stickers.filter(s => s.art === 'normal');
  const owned = normal.filter(s => have.includes(s.id)).length;
  if (owned >= normal.length) return null;
  return Math.max(1, (owned + 1) * PER_STICKER - pts);
}

/* ======================================================= Panini-Seite (Unité 2)
   Wie ein Panini-Album (Wunsch 2026-10-26): alle PER_PACK Päckchen-Punkte gibt es eine Pochette (Päckchen) mit PACK_SIZE
   Stickern. Päckchen-Punkte = jede richtige Antwort (beim 1. Versuch, in jeder Übung der Unité, Memory: jedes Paar) 1 Punkt
   plus die Lernpunkte (höchster Stand) – so zählt auch freiwilliges Üben, etwa ein Päckchen pro Runde mit Léo.
   Seit 2026-11-15 wie ein echtes Panini-Päckchen (Wunsch des Benutzers: «Selten ist selten, selten bleibt selten»):
   4 normale Sticker und ein Glanzplatz. Auf dem Glanzplatz liegt mit RARITY ein Gold (super selten, etwa jedes 40.
   Päckchen) oder ein Glitzer (selten, etwa jedes 4. Päckchen), sonst auch ein normaler. Also nie zwei seltene in einem
   Päckchen, und es hängt von nichts ab (nicht davon, wie viel man spielt, was man schon hat oder was zuletzt kam).
   Der Glanzplatz ist nicht immer der letzte (die Reihenfolge wird gemischt). Je Art ein zufälliger Sticker – auch einer,
   den man schon hat (Doppelte). Im selben Päckchen kommt keiner zweimal.
   Seit 2026-11-15 abends gibt es dazu ★★★ Diamant (ultra selten, etwa jedes 150. Päckchen; Wunsch des Benutzers: «4 Sticker,
   die dann wirklich selten sind»): die 4 «grossen Momente». Hat eine Seite keine Diamant-Sticker (Englisch-Heft), liegt
   auf dem Glanzplatz dann eben ein normaler.
   Bis 2026-11-14 war jeder Platz einzeln zu 5 % Gold und 20 % Glitzer: im Schnitt 1 Glitzer je Päckchen, Gold in jedem
   5., oft zwei seltene zusammen – und jeder einzelne Gold-Sticker kam sogar häufiger als ein einzelner normaler.
   Doppelte tauscht man bei Léo gegen einen fehlenden Sticker nach Wahl (TRADE = Preis je nach Seltenheit).
   Sind alle Wörter der Unité sicher, gibt es die Pochette spéciale – seit 2026-11-07 ein gewöhnliches Päckchen (PACK_SIZE
   zufällige), nicht mehr alle fehlenden: die Seite füllt sich nie von selbst, Fehlendes ertauscht man (Wunsch des Benutzers).
   Simulation (test.mjs, Docs/App.md): 144 Sticker (seit 2026-10-31 mit England), ein Kind mit 80 % Treffern – die Seite ist meist voll, bevor alle
   Wörter sicher sind. */
const PER_PACK = 10, PACK_SIZE = 5;                  // bis 2026-10-30: 12 (mit England und Captains 144 Sticker, 28 Glitzer)
const RARITY = { diamant: 1 / 150, gold: 1 / 40, glitzer: 1 / 4 };   // je PÄCKCHEN (Glanzplatz), vom seltensten an; bis 2026-11-14 je Platz 0.05/0.20
const TRADE = { normal: 3, glitzer: 5, gold: 8, diamant: 12,       // bis 2026-11-14: 4/6/10 (als die seltenen noch oft aus Päckchen kamen)
  selten: 5, legendaer: 8, mystisch: 12 };                          // Unité 3 «Les Cactus Rigolos» (2026-12-05): gleiche Stufen, eigene Namen
/* Die Kaktus-Karten (Unité 3) heissen selten / legendär / mystisch statt Glitzer / Gold / Diamant – gleiche Stufe, gleiche
   Wahrscheinlichkeit auf dem Glanzplatz (Simulation in test.mjs: die Seite füllt sich ähnlich bald wie die der Frosch-WM). */
const STUFE = { glitzer: 'glitzer', gold: 'gold', diamant: 'diamant', selten: 'glitzer', legendaer: 'gold', mystisch: 'diamant' };
const stufe = card => STUFE[card.art] || 'normal';
const packsFromPoints = pts => Math.floor(pts / PER_PACK);
/* Wie viele Päckchen-Punkte noch bis zum nächsten Päckchen? earned = schon verdiente Päckchen aus Punkten */
const toNextPack = (pts, earned) => Math.max(1, (earned + 1) * PER_PACK - pts);
/* Ein Päckchen ziehen: cards = die Sticker der Seite; Ergebnis = IDs (gemischt). Höchstens ein seltener (der Glanzplatz). */
function glanzArt(r) {
  let sum = 0;
  for (const art of Object.keys(RARITY)) { sum += RARITY[art]; if (r < sum) return art; }
  return 'normal';
}
function drawPack(cards, rnd = Math.random, size = PACK_SIZE) {
  const glanz = glanzArt(rnd()), out = [], n = Math.min(size, cards.length);
  for (let i = 0; i < n; i++) {
    const art = i === 0 ? glanz : 'normal', free = c => !out.includes(c.id);
    let pool = cards.filter(c => stufe(c) === art && free(c));
    if (!pool.length) pool = cards.filter(c => c.art === 'normal' && free(c));
    if (!pool.length) pool = cards.filter(free);
    out.push(pool[Math.floor(rnd() * pool.length)].id);
  }
  return shuffle(out, rnd);
}
/* Einkleben: P = { have: [IDs im Album], dup: {ID: Anzahl Doppelte} } wird verändert. Ergebnis [{ id, neu }] */
function stick(P, ids) {
  return ids.map(id => {
    if (P.have.includes(id)) { P.dup[id] = (P.dup[id] || 0) + 1; return { id, neu: false }; }
    P.have.push(id);
    return { id, neu: true };
  });
}
const dupCount = (dup, ids) => Object.entries(dup || {}).filter(([id]) => !ids || ids.includes(id)).reduce((s, [, n]) => s + n, 0);
const tradeCost = card => TRADE[card.art] || TRADE.normal;
/* Tauschen: tradeCost(card) Doppelte (aus ids = den Stickern dieser Seite) gegen card abgeben – zuerst die, von denen
   man am meisten hat. Gibt false zurück, wenn es nicht geht. */
function trade(P, card, ids) {
  const cost = tradeCost(card);
  if (P.have.includes(card.id) || dupCount(P.dup, ids) < cost) return false;
  for (let k = 0; k < cost; k++) {
    const id = Object.keys(P.dup).filter(x => ids.includes(x) && P.dup[x] > 0).sort((a, b) => P.dup[b] - P.dup[a] || (a < b ? -1 : 1))[0];
    if (--P.dup[id] <= 0) delete P.dup[id];
  }
  P.have.push(card.id);
  return true;
}

const api = { MAX, PER_STICKER, blank, record, norm, bare, isRight, onlyAccents, closest, diff, letterPuzzle, wordPuzzle,
  wordTokens, puzzleKind, choices, buildSession, buildDrill, buildTest, memoryDeck, shuffle, spellKind, points,
  stickersEarned, toNextSticker, PER_PACK, PACK_SIZE, RARITY, TRADE, STUFE, stufe, packsFromPoints, toNextPack, drawPack,
  stick, dupCount, tradeCost, trade };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Lernen = api;
})(typeof window !== 'undefined' ? window : globalThis);
