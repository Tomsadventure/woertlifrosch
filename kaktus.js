/* Les Cactus Rigolos – das Album von Unité 3 (seit 2026-12-05, Docs/Konzept_Unite3.md, Docs/App.md → Unité 3).
   Aus dem abgenommenen Klick-Muster (Muster/kaktus) übernommen:
   - Päckchen: mit dem Finger über den oberen Rand ziehen (oder antippen), der Stapel gleitet heraus, jede Karte wird mit
     Antippen aufgedeckt – vorher verrät der Rand die Stufe (selten: Funken, legendär: Gold und Zittern, mystisch: Nebel).
   - Album: Umschlag, Mystiques/Légendes, 8 Familien-Doppelseiten, Checkliste und Puzzle des Fests. Neue Sticker liegen in
     der Ablage und werden selbst eingeklebt: antippen (das Album blättert zu ihrem Platz, der leuchtet) und den Platz
     antippen – oder den Sticker auf den Platz ziehen. S.klebt = eingeklebt (wie im Englisch-Heft).
   - Ton (Web Audio, ohne Dateien), Kippen (Lagesensor, Maus, sonst Wiegen) und FX (Funken, Nebel, Konfetti).
   app.js ruft window.KaktusModul(A) einmal auf; A = die Teile der App, die das Album braucht. */
(function () {
'use strict';
window.KaktusModul = function (A) {
const L = A.L, esc = A.esc, img = A.img;
const ART = { normal: { tag: '', name: 'Normal' }, selten: { tag: '★', name: 'Selten' }, legendaer: { tag: '★★', name: 'Legendär' }, mystisch: { tag: '★★★', name: 'Mystisch' } };
const LINIE = { selten: 'kaktus_selten', legendaer: 'kaktus_legende', mystisch: 'kaktus_mystique' };
const reduced = () => A.reduced();
const MITTE = .42;                               // Höhe der grossen Karte (Anteil der Bildschirmhöhe)
const sleep = ms => new Promise(r => setTimeout(r, reduced() ? Math.min(ms, 60) : ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SAGUARO = '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><path d="M50 90V14"/><path d="M50 62H29V36"/><path d="M50 48H71V24"/></g></svg>';
const STERN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z" fill="#fff"/></svg>';
const BIRNE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.8.6 1.1 1.3 1.1 2.2h5c0-.9.3-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>';
const FAM_CODES = ['SPO', 'ROU', 'MUS', 'GOU', 'PEN', 'VOY', 'NOU', 'HER'];
const famVon = code => A.familien().find(f => f.id === code) || { id: code, titel: code, de: '', f1: '#E8501F', f2: '#FF9F2E', dunkel: '#9A2D0B', wissen: ['', ''] };
const seitenBild = code => (code === 'SPO' ? 'k3_page_sportifs' : `k3_page_${code.toLowerCase()}`);

/* ================================================================ Ton (Web Audio, ohne Dateien; im Bus der App-Klänge) */
const Ton = (() => {
  let kettenCtx = null, master = null;
  function kette(c, out) {
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .2;
    const g = c.createGain(); g.gain.value = 1.4; g.connect(comp); comp.connect(out);
    return g;
  }
  function rauschen(c) {
    if (!c.__r) { const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; c.__r = b; }
    return c.__r;
  }
  function noise(c, o, t, dur, { typ = 'bandpass', f = 3000, f2, q = 1, peak = .3, a = .004 } = {}) {
    const s = c.createBufferSource(); s.buffer = rauschen(c); s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = typ; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(fl); fl.connect(g); g.connect(o); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  }
  function ton(c, o, t, f, dur, { typ = 'sine', f2, peak = .2, a = .005, det = 0 } = {}) {
    const os = c.createOscillator(); os.type = typ; os.frequency.setValueAtTime(f, t); if (f2) os.frequency.exponentialRampToValueAtTime(f2, t + dur); os.detune.value = det;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    os.connect(g); g.connect(o); os.start(t); os.stop(t + dur + .05);
  }
  const SFX = {
    tap: (c, o, t) => ton(c, o, t, 700, .07, { peak: .07, typ: 'triangle' }),
    knister: (c, o, t) => { for (let i = 0; i < 4; i++) noise(c, o, t + i * .02 + Math.random() * .012, .035, { f: 2600 + Math.random() * 4200, q: 2.2, peak: .11 }); },
    reiss: (c, o, t, x = 1) => { noise(c, o, t, .1, { f: 1700 + Math.random() * 1300, f2: 800, q: .8, peak: .2 * x }); noise(c, o, t + .015, .05, { f: 5200, q: 3, peak: .08 * x }); },
    ratsch: (c, o, t) => { noise(c, o, t, .34, { f: 3300, f2: 650, q: .7, peak: .5, a: .002 }); noise(c, o, t, .14, { typ: 'highpass', f: 5200, peak: .16 }); },
    wusch: (c, o, t, x = 1) => noise(c, o, t, .55, { f: 450, f2: 2600, q: .9, peak: .17 * x, a: .16 }),
    flip: (c, o, t) => { noise(c, o, t, .13, { f: 2100, f2: 4200, q: 1.2, peak: .15 }); ton(c, o, t + .06, 880, .07, { peak: .05, typ: 'triangle' }); },
    spannung: (c, o, t, art) => {
      if (art === 'selten') [0, .16, .32, .48, .64].forEach((d, i) => ton(c, o, t + d, 1046 * Math.pow(1.122, i), .3, { peak: .05, typ: 'triangle' }));
      else if (art === 'legendaer') {
        for (let i = 0; i < 22; i++) noise(c, o, t + i * .075, .07, { f: 190, q: 1.3, peak: .1 + i * .007 });
        ton(c, o, t, 98, 1.75, { f2: 196, typ: 'sawtooth', peak: .06, a: 1.4 });
      } else if (art === 'mystisch') {
        [0, 7, 12].forEach(n => { const f = 110 * Math.pow(2, n / 12); ton(c, o, t, f, 2.7, { typ: 'sawtooth', peak: .03, a: 2, det: -9 }); ton(c, o, t, f, 2.7, { typ: 'sawtooth', peak: .03, a: 2, det: 9 }); });
        noise(c, o, t, 2.7, { f: 700, f2: 3600, q: 6, peak: .09, a: 2.2 });
      }
    },
    selten: (c, o, t) => [1568, 1976, 2349, 3136].forEach((f, i) => { ton(c, o, t + i * .07, f, .65, { peak: .09 }); ton(c, o, t + i * .07, f * 2.01, .4, { peak: .025 }); }),
    gold: (c, o, t) => {
      [[523, 659, 784], [587, 740, 880], [784, 988, 1175, 1568]].forEach((acc, j) => acc.forEach(f => ton(c, o, t + j * .16, f, j === 2 ? 1.3 : .2, { typ: 'sawtooth', peak: .045, a: .012 })));
      noise(c, o, t + .32, 1, { typ: 'highpass', f: 6200, peak: .05 });
    },
    mystisch: (c, o, t) => {
      [880, 1318, 1760, 2637].forEach((f, i) => { ton(c, o, t + i * .11, f, 1.9, { peak: .07 }); ton(c, o, t + i * .11, f * 1.5, 1.4, { peak: .02 }); });
      ton(c, o, t, 58, 1.7, { f2: 41, peak: .32, a: .02 });
      noise(c, o, t, 1.3, { f: 6000, f2: 1400, q: 4, peak: .05 });
    },
    abziehen: (c, o, t) => noise(c, o, t, .24, { f: 1400, f2: 4800, q: 1.5, peak: .15, a: .07 }),
    kleben: (c, o, t) => { ton(c, o, t, 150, .15, { f2: 68, peak: .36, a: .002 }); noise(c, o, t, .09, { typ: 'lowpass', f: 900, peak: .22 }); },
  };
  function play(name, ...args) {
    const b = A.audio();                         // { ctx, out } – null, wenn die Klänge aus sind
    if (!b || b.ctx.state !== 'running') return;
    if (kettenCtx !== b.ctx) { kettenCtx = b.ctx; master = kette(b.ctx, b.out); }
    try { SFX[name](b.ctx, master, b.ctx.currentTime + .005, ...args); } catch (e) { /* Ton ist Beigabe */ }
  }
  return { play };
})();

/* ================================================================ Kippen (Lagesensor, Maus, sonst Wiegen) – nur solange Päckchen oder Album offen sind */
const Kipp = { rx: 0, ry: 0, tx: 0, ty: 0, last: -1e9, ori: null, halt: false, an: false, raf: 0 };
addEventListener('pointermove', e => {
  if (!Kipp.an || Kipp.halt || e.pointerType === 'touch') return;
  Kipp.tx = (e.clientY / innerHeight - .5) * -14; Kipp.ty = (e.clientX / innerWidth - .5) * 20; Kipp.last = performance.now();
}, { passive: true });
function lage(e) {
  if (e.beta == null || !Kipp.an) return;
  if (!Kipp.ori) Kipp.ori = { b: e.beta, g: e.gamma };
  Kipp.tx = clamp((e.beta - Kipp.ori.b) * -.7, -14, 14); Kipp.ty = clamp((e.gamma - Kipp.ori.g) * .9, -20, 20); Kipp.last = performance.now();
}
let lageGefragt = false;
function lageErlauben() {                       // iPad fragt einmal (muss in einem Tippen passieren)
  if (lageGefragt) return; lageGefragt = true;
  const DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === 'function') DOE.requestPermission().then(s => { if (s === 'granted') addEventListener('deviceorientation', lage); }).catch(() => {});
  else addEventListener('deviceorientation', lage);
}
function schleife(t) {
  Kipp.raf = 0;
  if (!Kipp.an) return;
  if (t - Kipp.last > 2200) { Kipp.tx = Math.sin(t / 1300) * 7; Kipp.ty = Math.cos(t / 1700) * 11; }
  Kipp.rx += (Kipp.tx - Kipp.rx) * .07; Kipp.ry += (Kipp.ty - Kipp.ry) * .07;
  const r = document.documentElement.style;
  r.setProperty('--rx', Kipp.rx.toFixed(2)); r.setProperty('--ry', Kipp.ry.toFixed(2));
  r.setProperty('--mx', (50 + Kipp.ry * 2.6).toFixed(1) + '%'); r.setProperty('--my', (50 - Kipp.rx * 3).toFixed(1) + '%');
  Kipp.raf = requestAnimationFrame(schleife);
}
function kippen(an) {
  Kipp.an = an && !reduced();
  if (Kipp.an && !Kipp.raf) Kipp.raf = requestAnimationFrame(schleife);
}

/* ================================================================ FX: Funken, Nebel, Konfetti (Canvas) */
const FX = (() => {
  let cv = null, cx = null, teile = [], raf = 0, dpr = 1;
  const FARBEN = { selten: ['#8FE9FF', '#C9F6FF', '#FFFFFF', '#A99BFF'], gold: ['#FFE38A', '#FFD045', '#FFF6D0', '#FFB52E'],
    myst: ['#C77DFF', '#7DF9FF', '#E0AAFF', '#5BE7FF', '#FFFFFF'], weiss: ['#FFFFFF', '#FFF6D0', '#DFF7FF'], riss: ['#FFF6D0', '#FFE38A', '#FFFFFF'] };
  function setup(el) { cv = el; cx = el.getContext('2d'); teile = []; groesse(); }
  function groesse() { if (!cv) return; dpr = Math.min(2, devicePixelRatio || 1); cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; }
  addEventListener('resize', groesse);
  const los = () => { if (!raf && !reduced()) raf = requestAnimationFrame(schritt); };
  function funken(x, y, art, n, kraft = 1, streu = 0) {
    const f = FARBEN[art];
    for (let i = 0; i < n; i++) {
      const w = Math.random() * Math.PI * 2, v = (1.4 + Math.random() * 5) * kraft;
      teile.push({ typ: 'funke', x: x + (Math.random() - .5) * streu, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 1.3, g: .07, r: 1.2 + Math.random() * 2.6, l: 0, L: 45 + Math.random() * 50, c: f[i % f.length] });
    }
    los();
  }
  function rand(r, art, n) {                       // Funken entlang eines Rechtecks (Kartenrand)
    const f = FARBEN[art];
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 * (r.width + r.height); let x, y;
      if (u < r.width) { x = r.left + u; y = r.top; } else if (u < r.width + r.height) { x = r.right; y = r.top + u - r.width; }
      else if (u < 2 * r.width + r.height) { x = r.right - (u - r.width - r.height); y = r.bottom; } else { x = r.left; y = r.bottom - (u - 2 * r.width - r.height); }
      teile.push({ typ: 'funke', x, y, vx: (Math.random() - .5) * 1.5, vy: -.4 - Math.random() * 1.6, g: -.01, r: 1 + Math.random() * 2, l: 0, L: 30 + Math.random() * 40, c: f[i % f.length] });
    }
    los();
  }
  function konfetti(n) {
    const W = cv ? cv.clientWidth : innerWidth, f = ['#FFE38A', '#FFD045', '#FFFFFF', '#FFB52E', '#F2652B'];
    for (let i = 0; i < n; i++) teile.push({ typ: 'konf', x: Math.random() * W, y: -20 - Math.random() * 240, vx: (Math.random() - .5) * 1.6, vy: 2 + Math.random() * 2.5, g: .015,
      w: 6 + Math.random() * 6, h: 9 + Math.random() * 8, a: Math.random() * 6, va: (Math.random() - .5) * .3, l: 0, L: 260, c: f[i % f.length] });
    los();
  }
  function nebel(x, y, n, rad) {
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 6.28, d = rad * (.75 + Math.random() * .6);   // als Ring um die Karte, nicht darauf
      teile.push({ typ: 'nebel', x: x + Math.cos(w) * d, y: y + Math.sin(w) * d * .7, vx: (Math.random() - .5) * .6, vy: -.15 - Math.random() * .35,
        r: 50 + Math.random() * 100, l: 0, L: 170 + Math.random() * 130, c: Math.random() < .55 ? '170,90,255' : '60,220,255' });
    }
    los();
  }
  function schritt() {
    raf = 0;
    if (!cx || !cv.isConnected) { teile = []; return; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    teile = teile.filter(p => ++p.l < p.L);
    cx.globalCompositeOperation = 'lighter';
    for (const p of teile) {
      const k = 1 - p.l / p.L;
      if (p.typ === 'funke') {
        p.vx *= .985; p.vy = p.vy * .985 + p.g; p.x += p.vx; p.y += p.vy;
        cx.globalAlpha = k; cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r * (.5 + k * .5), 0, 6.283); cx.fill();
        if (k > .3) { cx.globalAlpha = (k - .3) * .17; cx.beginPath(); cx.arc(p.x, p.y, p.r * 3.2, 0, 6.283); cx.fill(); }
      } else if (p.typ === 'nebel') {
        p.x += p.vx; p.y += p.vy;
        const a = Math.sin(Math.PI * p.l / p.L) * .12, g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(${p.c},${a})`); g.addColorStop(1, `rgba(${p.c},0)`);
        cx.globalAlpha = 1; cx.fillStyle = g; cx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
    }
    cx.globalCompositeOperation = 'source-over';
    for (const p of teile) {
      if (p.typ !== 'konf') continue;
      p.vy += p.g; p.x += p.vx + Math.sin(p.l / 12) * .6; p.y += p.vy; p.a += p.va;
      cx.save(); cx.globalAlpha = Math.min(1, (p.L - p.l) / 40); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(1, Math.cos(p.l / 7));
      cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore();
    }
    cx.globalAlpha = 1;
    if (teile.length) raf = requestAnimationFrame(schritt);
  }
  return { setup, funken, rand, konfetti, nebel };
})();

/* ================================================================ Karten */
function kcHTML(id) {
  const s = A.karte(id), f = famVon(s.team), quer = s.format === 'quer';
  return `<div class="kc ${s.art}${quer ? ' quer' : ''}" style="--f1:${f.f1};--f2:${f.f2}">
    <div class="kc-bild"><img src="${img(id)}" alt="" draggable="false" onerror="this.remove()"></div><div class="kc-fx"></div>
    <div class="kc-band"><span class="kc-name" lang="fr">${esc(s.titel)}</span></div><span class="kc-num">${A.nr(id)}</span>
    ${ART[s.art].tag ? `<span class="kc-rar">${ART[s.art].tag}</span>` : ''}
    ${s.art === 'legendaer' ? ['tl', 'tr', 'bl', 'br'].map(e => `<i class="ecke ${e}">◆</i>`).join('') : ''}</div>`;
}
/* Karte in einem Blatt der App (Tauschen, Sticker ansehen): cls = '', 'big' oder 'mini' */
const karteHTML = (id, cls = '') => `<span class="kcard ${A.karte(id).format === 'quer' ? 'quer' : 'hoch'} ${cls}">${kcHTML(id)}</span>`;
const RUECK = `<div class="seite hinten kr"><div class="emb">${SAGUARO}</div><div class="lcr">LES CACTUS RIGOLOS</div></div>`;

/* ================================================================ Päckchen */
const root = () => document.getElementById('pack-root');
let KP = null;
function umriss() {                         // gezackte Naht oben und unten, Kerbe links auf Höhe des Risses
  const p = [], n = 28, z = 1.4;
  for (let i = 0; i <= n; i++) p.push(`${(i / n * 100).toFixed(2)}% ${i % 2 ? z : 0}%`);
  for (let i = n; i >= 0; i--) p.push(`${(i / n * 100).toFixed(2)}% ${(100 - (i % 2 ? z : 0)).toFixed(2)}%`);
  p.push('0% 14.6%', '2.6% 13.2%', '0% 11.8%');
  return `polygon(${p.join(',')})`;
}
function risslinie() { const p = [], n = 26; for (let i = 0; i <= n; i++) p.push([i / n * 100, 13.2 + (i % 2 ? .8 : -.8)]); return p; }
function packFace() {
  return `<div class="kx-face"><div class="kx-folie"></div><div class="kx-knitter"></div>
    <div class="kx-bildfeld"><img src="${img('k3_pochette')}" alt="" draggable="false" onerror="this.remove()"></div>
    <div class="kx-logo goldtext"><span>LES CACTUS</span><b>RIGOLOS</b></div>
    <div class="kx-abz zahl"><span><b>${L.PACK_SIZE}</b>STICKERS</span></div><div class="kx-abz holo">${STERN}</div>
    <div class="kx-naht oben"></div><div class="kx-naht unten"></div>
    <div class="kx-regenbogen"></div><div class="kx-glanz"></div></div>`;
}
/* Ein Päckchen öffnen: gezogen wird jetzt, eingeklebt (gespeichert) erst beim Aufreissen – wer vorher schliesst, behält es */
function packOeffnen(n) {
  const kind = A.nextPackKind(n);
  if (!kind) return;
  const ids = L.drawPack(A.karten(n)), have = A.S().stickers;
  KP = { n, kind, ids, neu: ids.map(id => !have.includes(id)), phase: 'zu', p: 0, idx: 0, busy: false, offen: false, drin: false };
  const r = root();
  r.innerHTML = `<div class="kx" role="dialog" aria-modal="true" aria-label="Päckchen"><div class="kx-spot"></div><div class="kx-dim"></div><div class="kx-strahlen"></div>
    <p class="kx-titel">${kind === 'special' ? 'Pochette spéciale!' : 'Ein Päckchen für dich!'}</p>
    <div class="kx-szene"><div class="kx-pack ${kind === 'special' ? 'spezial' : ''}">
      <div class="kx-teil kx-koerper">${packFace()}</div><div class="kx-teil kx-streifen">${packFace()}</div>
      <div class="kx-risslicht"></div><div class="kx-licht"></div><div class="kx-finger"></div>
    </div></div>
    ${ids.map((id, i) => `<div class="ks3${A.karte(id).format === 'quer' ? ' quer' : ''}" data-i="${i}" style="visibility:hidden"><div class="dreh">${RUECK}<div class="seite vorn">${kcHTML(id)}</div></div>
      <span class="ks3-tag ${KP.neu[i] ? 'neu' : 'dop'}">${KP.neu[i] ? 'Neu' : 'Doppelt'}</span>${A.karte(id).format === 'quer'
        ? `<span class="ks3-titel"><b>${A.nr(id)}</b> <span lang="fr">${esc(A.karte(id).titel)}</span></span>` : ''}</div>`).join('')}
    <p class="kx-name"></p><div class="kx-tags"></div>
    <div class="kx-ende"><p></p><div class="reihe"></div></div>
    <p class="kx-hint">Zieh mit dem Finger über den oberen Rand – oder tippe aufs Päckchen</p>
    <button class="kx-x" data-act="ka-pack-zu" aria-label="Schliessen">${A.ICON.close}</button><canvas class="fx"></canvas></div>`;
  r.classList.add('open');
  const st = r.querySelector('.kx');
  KP.el = { st, szene: st.querySelector('.kx-szene'), pack: st.querySelector('.kx-pack'), streifen: st.querySelector('.kx-streifen'),
    koerper: st.querySelector('.kx-koerper'), licht: st.querySelector('.kx-risslicht'), hint: st.querySelector('.kx-hint'), titel: st.querySelector('.kx-titel'),
    karten: [...st.querySelectorAll('.ks3')], name: st.querySelector('.kx-name'), tags: st.querySelector('.kx-tags'), ende: st.querySelector('.kx-ende'),
    strahlen: st.querySelector('.kx-strahlen') };
  const u = umriss(), rl = risslinie();
  st.querySelectorAll('.kx-face').forEach(f => f.style.setProperty('--umriss', u));
  const oben = `polygon(0% -20%,100% -20%,${rl.slice().reverse().map(([x, y]) => `${x}% ${y}%`).join(',')})`;
  const unten = `polygon(${rl.map(([x, y]) => `${x}% ${y}%`).join(',')},100% 120%,0% 120%)`;
  KP.el.streifen.style.clipPath = KP.el.streifen.style.webkitClipPath = oben;
  KP.el.koerper.style.clipPath = KP.el.koerper.style.webkitClipPath = unten;
  FX.setup(st.querySelector('.fx'));
  KP.el.karten.forEach((el, i) => { el.style.zIndex = 9 - i; });
  stapelLage('drin');
  bindRiss();
  st.addEventListener('pointerup', e => {                 // Tippen auf der Bühne: aufdecken bzw. weglegen
    if (!KP || KP.phase !== 'karten' || KP.busy || e.target.closest('button')) return;
    if (KP.offen) weglegen(); else aufdecken();
  });
  kippen(true);
  A.ids(ids);                                              // Bilder und Namen schon laden
}
function packZu() {
  if (!KP) return false;
  KP = null;
  const r = root(); r.classList.remove('open'); r.innerHTML = '';
  if (A.viewName() !== 'album') kippen(false);
  return true;
}
function masse() {
  const st = KP.el.st.getBoundingClientRect(), sz = KP.el.szene.getBoundingClientRect(), kw = KP.el.karten[0].offsetWidth;
  return { W: st.width, H: st.height, kw, kh: kw * 1.5, pack: { x: sz.left - st.left, y: sz.top - st.top, w: sz.width, h: sz.height } };
}
/* Lage einer Karte über ihren Mittelpunkt (cx, cy), Grösse s, Drehung r */
function setze(el, cx, cy, s = 1, r = 0) {
  const w = el.offsetWidth, h = el.offsetHeight;
  el.style.setProperty('--pos', `translate(${(cx - w / 2).toFixed(1)}px, ${(cy - h / 2).toFixed(1)}px) rotate(${r}deg) scale(${s})`);
}
function stapelLage(wo) {
  const m = masse();
  KP.el.karten.forEach((el, i) => {
    const j = i - KP.idx; if (j < 0) return;
    const dx = j * 1.6, dy = j * 2.2;
    if (wo === 'drin') setze(el, m.W / 2 + dx, m.pack.y + m.pack.h * .135 + m.kh / 2 + dy);
    if (wo === 'raus') setze(el, m.W / 2 + dx, m.pack.y + m.pack.h * .135 + m.kh / 2 - Math.min(m.kh * .55, m.pack.y + m.pack.h * .135 - 14) + dy);
    if (wo === 'mitte') setze(el, m.W / 2 + dx, m.H * MITTE + dy);
  });
}
function bindRiss() {
  const sz = KP.el.szene;
  let start = null;
  sz.addEventListener('pointerdown', e => {
    if (!KP || KP.phase !== 'zu') return;
    lageErlauben();
    start = { x: e.clientX, y: e.clientY, p: KP.p, moved: 0 };
    Kipp.halt = true;
    try { sz.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    Ton.play('knister');
  });
  sz.addEventListener('pointermove', e => {
    if (!start || !KP || KP.phase !== 'zu') return;
    const w = sz.getBoundingClientRect().width, dx = Math.abs(e.clientX - start.x);
    start.moved = Math.max(start.moved, dx, Math.abs(e.clientY - start.y));
    const p = clamp(start.p + dx / (w * .8), 0, 1);
    if (p > KP.p) {
      if (Math.floor(p * 20) > Math.floor(KP.p * 20)) Ton.play('reiss', .7 + Math.random() * .5);
      KP.el.pack.classList.add('reisst');
      setRiss(p);
      if (p >= 1) { start = null; aufgerissen(); }
    }
  });
  const ende = () => {
    if (!start || !KP || KP.phase !== 'zu') { start = null; return; }
    const s = start; start = null; Kipp.halt = false;
    if (s.moved < 8) return autoRiss();                 // nur getippt: reisst von selbst auf
    if (KP.p > .45) return autoRiss();                   // mehr als halb: den Rest von selbst
    zurueck();
  };
  sz.addEventListener('pointerup', ende); sz.addEventListener('pointercancel', ende);
}
function setRiss(p) {
  KP.p = p;
  KP.el.streifen.style.transform = `rotate(${(p * 9).toFixed(2)}deg) translateY(${(-p * 3).toFixed(2)}%)`;
  KP.el.licht.style.width = (p * 100).toFixed(1) + '%';
  KP.el.licht.style.opacity = Math.min(1, p * 2.2).toFixed(2);
}
async function autoRiss() {
  if (!KP || KP.phase !== 'zu') return;
  const kp = KP;
  kp.el.pack.classList.add('reisst');
  const von = kp.p, t0 = performance.now(), dauer = 650 * (1 - von) + 120;
  await new Promise(fertig => {
    (function f(t) {
      if (KP !== kp) return fertig();
      const p = clamp(von + (1 - von) * ((t - t0) / dauer), 0, 1);
      if (Math.floor(p * 20) > Math.floor(kp.p * 20)) Ton.play('reiss', .8 + Math.random() * .4);
      setRiss(p);
      if (p < 1) requestAnimationFrame(f); else fertig();
    })(t0);
  });
  if (KP === kp) aufgerissen();
}
function zurueck() {
  const st = KP.el.streifen;
  st.style.transition = 'transform .25s'; setRiss(0);
  setTimeout(() => { st.style.transition = ''; }, 260);
  KP.el.pack.classList.remove('reisst');
}
async function aufgerissen() {
  if (!KP || KP.phase !== 'zu') return;
  const kp = KP;
  kp.phase = 'offen'; Kipp.halt = false;
  if (!kp.drin) { kp.drin = true; A.packEinlegen(kp.n, kp.ids, kp.kind); }   // jetzt gehören die Karten dem Kind (gespeichert)
  const { pack, streifen, licht, hint, titel, karten, szene } = kp.el;
  pack.classList.add('offen', 'ruhig'); streifen.classList.add('weg'); licht.style.opacity = 0;
  hint.style.opacity = 0; titel.style.opacity = 0;
  Ton.play('ratsch');
  const m = masse();
  FX.funken(m.W / 2, m.pack.y + m.pack.h * .13, 'riss', 34, 1, m.pack.w * .8);
  await sleep(380); if (KP !== kp) return;
  karten.forEach(el => { el.style.visibility = ''; el.style.transition = 'transform .8s cubic-bezier(.2,.75,.2,1)'; });
  stapelLage('raus'); Ton.play('wusch');
  await sleep(950); if (KP !== kp) return;
  szene.classList.add('faellt');
  karten.forEach((el, i) => { el.style.transition = 'transform .65s cubic-bezier(.3,.7,.2,1)'; el.style.zIndex = 30 - i; });
  stapelLage('mitte'); Ton.play('wusch', .6);
  await sleep(700); if (KP !== kp) return;
  karten.forEach(el => { el.style.transition = ''; });
  kp.phase = 'karten';
  hint.textContent = 'Tippe auf die Karte!'; hint.style.opacity = 1;
}
async function aufdecken() {
  const kp = KP, i = kp.idx, id = kp.ids[i], s = A.karte(id), el = kp.el.karten[i], art = s.art, m = masse();
  kp.busy = true; kp.el.hint.style.opacity = 0;
  if (art !== 'normal') {
    el.classList.add('ahnung-' + art);
    Ton.play('spannung', art);
    const rect = () => el.querySelector('.hinten').getBoundingClientRect();
    if (art === 'selten') { FX.rand(rect(), 'selten', 26); await sleep(900); }
    if (art === 'legendaer') {
      kp.el.strahlen.classList.add('an');
      for (let t = 0; t < 4; t++) { FX.rand(rect(), 'gold', 16); await sleep(420); }
      await sleep(30);
    }
    if (art === 'mystisch') {
      kp.el.st.classList.add('dunkel');
      FX.nebel(m.W / 2, m.H * MITTE, 26, m.kw * .9);
      for (let t = 0; t < 5; t++) { FX.rand(rect(), 'myst', 14); await sleep(500); }
      setze(el, m.W / 2, m.H * MITTE - 34, 1, 1);           // dort hört das Schweben auf – kein Sprung beim Umdrehen
      await sleep(120);
    }
    if (KP !== kp) return;
    el.classList.remove('ahnung-' + art);
    el.classList.add('langsam');
  }
  el.classList.add('gedreht'); Ton.play('flip');
  await sleep(art === 'normal' ? 320 : 560); if (KP !== kp) return;
  el.classList.add('gross', art);
  el.style.transition = 'transform .45s cubic-bezier(.3,1.4,.4,1)';
  const quer = el.classList.contains('quer');               // Querformat: nach dem Umdrehen in die Waagrechte kippen
  if (quer) kp.el.karten.slice(i + 1).forEach(k => { k.style.transition = 'opacity .25s'; k.style.opacity = 0; });   // der hohe Stapel schaute oben und unten hervor
  setze(el, m.W / 2, m.H * MITTE - (art === 'mystisch' ? 18 : 0), 1.08, quer ? -90 : 0);
  const cy = m.H * MITTE;
  if (art === 'normal') FX.funken(m.W / 2, cy, 'weiss', 14, .7);
  if (art === 'selten') { Ton.play('selten'); FX.funken(m.W / 2, cy, 'selten', 50, 1.2); }
  if (art === 'legendaer') { Ton.play('gold'); FX.funken(m.W / 2, cy, 'gold', 70, 1.4); FX.konfetti(110); }
  if (art === 'mystisch') { Ton.play('mystisch'); FX.funken(m.W / 2, cy, 'myst', 90, 1.5); FX.nebel(m.W / 2, cy, 14, m.kw); }
  const lines = kp.neu[i] && LINIE[art] && A.voiceOn() ? [A.fp(LINIE[art]), { pause: 150 }] : [];
  A.say(lines.concat([id]));
  const kmitte = cy - (art === 'mystisch' ? 18 : 0), halb = (quer ? m.kw : m.kh) * 1.08 / 2, unten = kmitte + halb;
  kp.el.name.innerHTML = `<span lang="fr">${esc(s.titel)}</span><small>${esc(s.de)}</small>`;
  kp.el.name.style.top = Math.max(8, kmitte - halb - 76) + 'px'; kp.el.name.classList.add('an');
  kp.el.tags.innerHTML = `<em class="${kp.neu[i] ? 'neu' : 'dop'}">${kp.neu[i] ? 'Neu!' : 'Doppelt'}</em>${art !== 'normal' ? `<em class="${art}">${ART[art].tag} ${ART[art].name}</em>` : ''}`;
  kp.el.tags.style.top = (unten + 16) + 'px'; kp.el.tags.classList.add('an');
  await sleep(450); if (KP !== kp) return;
  kp.offen = true; kp.busy = false;
}
/* Grösse so, dass alle n Karten nebeneinander Platz haben; da = wie viele schon unten liegen (die Reihe wächst aus der Mitte) */
/* Reihe unten beim Aufdecken: Grösse so, dass alle n Karten nebeneinander Platz haben; da = wie viele schon liegen (wächst aus der Mitte) */
function fanLage(i, n, m, da = n) {
  const s = Math.min(.3, (m.W - 32 - (n - 1) * 12) / (n * m.kw)), gap = m.kw * s + 12;
  return [m.W / 2 + (i - (da - 1) / 2) * gap, m.H - m.kh * s / 2 - 46, s, 0];
}
/* Querformat liegt in der Reihe waagrecht: so breit wie eine hohe Karte, unten bündig */
function kartenLage(i, n, m, da) {
  const [x, y, s, r] = fanLage(i, n, m, da);
  if (!KP.el.karten[i].classList.contains('quer')) return [x, y, s, r];
  return [x, y + (m.kh - m.kw * 2 / 3) / 2 * s, s * 2 / 3, r - 90];
}
/* Schluss-Fächer mitten im freien Raum zwischen Titel und Text/Knöpfen; je Karte [x, y, Grösse, Drehung, Schild-Faktor].
   Eine Reihe, wenn die Karten dort mindestens 120 px breit werden; sonst zwei (oben 3, unten 2), wenn sie dort deutlich grösser
   werden (Handy, iPad hoch). Liegende Karten (Querformat) kommen bei zwei Reihen bevorzugt nach unten, wo eine Lücke frei ist,
   und dürfen bis 1.5-mal so breit werden wie eine hohe – sonst bricht ihr Name auf dem kleinen iPhone in drei Zeilen. */
function faecher(m) {
  const n = KP.ids.length, q = KP.el.karten.map(k => k.classList.contains('quer'));
  const unten = m.ende || m.H - 140, frei = unten - 56, zeile = m.kh + 62;      // Karte + «Neu»-Schild (vor dem Verkleinern)
  const rand = (z, grad) => { const t = (z - 1) / 2 * grad * Math.PI / 180; return m.kw * Math.cos(t) + m.kh * Math.sin(t); };
  // die äussersten Karten sind gedreht und brauchen mehr Breite (Browser-Test 2026-12-05: iPad hoch ragten sie hinaus)
  const s1 = Math.min(.62, (m.W - 32 - (n - 1) * 12) / ((n - 1) * m.kw + rand(n, 5)));
  const k = Math.ceil(n / 2);
  const s2 = Math.min(.62, (m.W - 32 - (k - 1) * 12) / ((k - 1) * m.kw + rand(k, 3)), (frei - 40) / (2 * zeile));
  const eine = n < 4 || (s1 * m.kw >= 120 && s2 < s1 * 1.15);
  const alle = [...Array(n).keys()], ord = [...alle].sort((a, b) => q[a] - q[b] || a - b);
  const reihen = eine ? [alle] : [ord.slice(0, k).sort((a, b) => a - b), ord.slice(k).sort((a, b) => a - b)];
  const s = eine ? s1 : s2, grad = eine ? 5 : 3, kw = m.kw * s, kh = m.kh * s, hz = zeile * s + 14, lage = [];
  reihen.forEach((ids, r) => {
    const nr = ids.length, mitte = (nr - 1) / 2, nq = ids.filter(i => q[i]).length;
    const platz = m.W - 56 - (nr - 1) * 12 - (rand(nr, grad) - m.kw) * s - nr * kw;   // liegende Karten nicht bis an den Rand
    const f = nq ? Math.min(1.5, 1 + Math.max(0, platz) / (nq * kw)) : 1;
    const breit = ids.map(i => q[i] ? kw * f : kw);
    let x = m.W / 2 - (breit.reduce((a, b) => a + b, 0) + (nr - 1) * 12) / 2;
    const yr = eine ? (56 + unten) / 2 - 18 : 56 + (frei - 2 * hz) / 2 + kh / 2 + r * hz;   // Mitte einer hohen Karte
    ids.forEach((i, j) => {
      const w = breit[j], cx = x + w / 2, d = j - mitte, y = yr + Math.abs(d) * (eine ? 10 : 6);
      x += w + 12;
      lage[i] = q[i] ? [cx, y + (kh - w * 2 / 3) / 2, s * f * 2 / 3, d * grad - 90, 1.5 / f] : [cx, y, s, d * grad, 1];
    });
  });
  return lage;
}
async function weglegen() {
  const kp = KP, i = kp.idx, el = kp.el.karten[i], m = masse(), n = kp.ids.length;
  kp.busy = true; kp.offen = false;
  kp.el.name.classList.remove('an'); kp.el.tags.classList.remove('an');
  kp.el.st.classList.remove('dunkel'); kp.el.strahlen.classList.remove('an');
  el.classList.remove('gross');
  kp.el.karten.slice(i + 1).forEach(k => { k.style.opacity = ''; });
  el.style.transition = 'transform .5s cubic-bezier(.3,.7,.2,1)'; el.style.zIndex = 40 + i;
  setze(el, ...kartenLage(i, n, m, i + 1));
  kp.el.karten.slice(0, i).forEach((k, j) => { k.style.transition = 'transform .4s cubic-bezier(.3,.7,.2,1)'; setze(k, ...kartenLage(j, n, m, i + 1)); });
  el.classList.add('imfan');
  Ton.play('wusch', .5);
  kp.idx++;
  await sleep(420); if (KP !== kp) return;
  if (kp.idx < n) { kp.busy = false; return; }
  kp.phase = 'ende';
  kp.el.st.classList.add('fertig');
  kp.el.st.classList.add('fanschrift');           // Namen und Nummern: Schrift gegen das Verkleinern gerechnet, mindestens 11.5 px
  endeZeigen(true); m.ende = kp.el.ende.offsetTop - 12;   // Text und Knöpfe schon einsetzen: ihre Höhe begrenzt den Fächer
  const lage = faecher(m);
  kp.el.karten.forEach((k, j) => {
    const l = lage[j];
    k.style.setProperty('--fan', l[2].toFixed(3)); k.style.setProperty('--tag', l[4].toFixed(3));
    k.style.transition = 'transform .7s cubic-bezier(.3,.8,.25,1)'; setze(k, ...l);
  });
  Ton.play('wusch', .7);
  await sleep(500); if (KP !== kp) return;
  endeZeigen();
  kp.busy = false;
}
function endeZeigen(nurFuellen) {
  const kp = KP, n = kp.ids.length, neu = kp.neu.filter(Boolean).length, mehr = A.packsPending(kp.n);
  kp.el.ende.querySelector('p').textContent = `${n} Karten · ${neu} neu${n - neu ? ` · ${n - neu} doppelt` : ''}`;
  kp.el.ende.querySelector('.reihe').innerHTML = `<button class="btn gold" data-act="ka-pack-album">${neu ? 'Einkleben' : 'Zum Album'}</button>
    ${mehr ? `<button class="btn" data-act="ka-pack-noch">Nächstes Päckchen (${mehr})</button>` : ''}`;
  if (!nurFuellen) kp.el.ende.classList.add('an');
}
/* Leertaste / Enter im Päckchen */
function packTaste() {
  if (!KP || KP.busy) return;
  if (KP.phase === 'zu') autoRiss();
  else if (KP.phase === 'karten') { if (KP.offen) weglegen(); else aufdecken(); }
}

/* ================================================================ Album
   Seiten (je Doppelseite links und rechts): 0 Umschlag (allein), 1/2 Mystiques/Légendes, je Familie zwei Seiten,
   zuletzt Checkliste und das Puzzle des Fests. Breiter Bildschirm: Doppelseite, sonst eine Seite. */
const KA = { n: 3, p: 0, sel: null, busy: false, frisch: new Set(), swipe: null, zug: null, klickWeg: 0, richtung: 0 };
/* Plätze in Prozent der Seitenbreite (cqw): [links, oben]; Familie: Écusson, Équipe (quer), 10 Figuren (die erste ist der Star) */
const POS = {
  famL: [[12, 18], [39, 18.2], [12, 56], [39, 56], [66, 56], [12, 94], [39, 94], [66, 94]],
  famR: [[12, 18], [39, 18], [66, 18], [12, 56]],
  myst: [[17, 22], [53, 22], [17, 73], [53, 73]],
  leg: [[12, 22], [39, 22], [66, 22], [12, 62], [39, 62], [66, 62]],
};
function seiten(n = KA.n) {
  const k = A.karten(n), von = c => k.filter(s => s.team === c).map(s => s.id);
  const P = [{ art: 'umschlag', ids: [] }, { art: 'myst', ids: von('MYS'), f: famVon('MYS') }, { art: 'leg', ids: von('LEG'), f: famVon('LEG') }];
  FAM_CODES.forEach(c => { const ids = von(c), f = famVon(c); P.push({ art: 'famL', f, ids: ids.slice(0, 8), alle: ids }, { art: 'famR', f, ids: ids.slice(8), alle: ids }); });
  P.push({ art: 'liste', ids: [] }, { art: 'fest', ids: von('FEST'), f: famVon('FEST') });
  return P;
}
const seiteVon = (id, P = seiten()) => Math.max(0, P.findIndex(p => p.ids.includes(id)));
const doppel = () => innerWidth >= 700 && innerWidth > innerHeight * .9;
const links = p => (p === 0 ? 0 : p % 2 ? p : p - 1);
function sicht(p = KA.p, P = seiten()) {
  if (!doppel()) return [p];
  if (p === 0) return [0];
  const l = links(p);
  return [l, l + 1 < P.length ? l + 1 : null];
}
const geklebt = id => A.S().klebt.includes(id);
const ablage = (n = KA.n) => { const S = A.S(); return S.stickers.filter(id => { const s = A.karte(id); return s && s.unit === n && !S.klebt.includes(id); }).reverse(); };
const zahlGeklebt = (n = KA.n) => A.karten(n).filter(s => geklebt(s.id)).length;

function platzHTML(id, [x, y], cls = '') {
  const s = A.karte(id), quer = s.format === 'quer', st = `left:${x}cqw;top:${y}cqw`;
  if (geklebt(id)) {
    const inhalt = s.team === 'FEST' ? `<img class="puzzle-bild" src="${img(id)}" alt="${esc(s.de)}" draggable="false">` : kcHTML(id);
    return `<div class="ka-platz voll ${quer ? 'quer' : ''} ${cls} ${s.team === 'FEST' ? 'puzzle' : ''} ${KA.frisch.has(id) ? 'frisch' : ''}" data-id="${id}" style="${st}" role="button" aria-label="${esc(s.titel)}">${inhalt}</div>`;
  }
  const da = A.S().stickers.includes(id);
  return `<div class="ka-platz leer ${s.art} ${quer ? 'quer' : ''} ${cls} ${da ? 'da' : ''} ${KA.sel === id ? 'ziel' : ''}" data-id="${id}" style="${st}" role="button" aria-label="Platz ${A.nr(id)}: ${esc(s.titel)}">
    <span class="pn">${A.nr(id)}</span><span class="ps">${SAGUARO}</span>${ART[s.art].tag ? `<span class="pr">${ART[s.art].tag}</span>` : ''}<span class="pt" lang="fr">${esc(s.titel)}</span></div>`;
}
function bandHTML(p, links) {
  const f = p.f, zahl = p.alle ? `${p.alle.filter(geklebt).length}/${p.alle.length}` : `${p.ids.filter(geklebt).length}/${p.ids.length}`;
  if (links) return `<div class="ka-wappen"><span>${SAGUARO}</span></div><div class="ka-band"><div class="ka-bt"><b lang="fr">${esc(f.titel)}</b><span>${esc(f.de)}</span></div><i>${zahl}</i></div>`;
  return `<div class="ka-band"><span>${esc(f.de)}</span><i>${zahl}</i></div>`;
}
const infoHTML = (f, st) => `<div class="ka-info" style="${st}"><span class="birne">${BIRNE}</span><b lang="fr">${esc(f.wissen[0])}</b><span>${esc(f.wissen[1])}</span></div>`;
function seiteHTML(P, k, einzeln) {
  const p = P[k];
  if (!p) return '<section class="ka-seite leer-seite"></section>';
  const cls = `ka-seite ${k === 0 ? '' : k % 2 ? 'links' : 'rechts'} ${einzeln ? 'einzeln' : ''} s-${p.art}`;   // ungerade = linke Seite
  if (p.art === 'umschlag') {
    return `<section class="${cls} umschlag"><img class="ka-umschlag" src="${img('k3_umschlag')}" alt="" onerror="this.remove()">
      <div class="ka-titelei"><span class="ka-klein">Album officiel · Unité 3</span><b class="goldtext">Les Cactus<br>Rigolos</b></div>
      <span class="ka-ecke">${A.karten(KA.n).length} stickers</span><span class="ka-fuss">Wörtli-Frosch · Französisch mit Léo</span></section>`;
  }
  if (p.art === 'myst' || p.art === 'leg') {
    const gross = p.art === 'myst';
    return `<section class="${cls}" style="--f1:${p.f.f1};--f2:${p.f.f2};--fd:${p.f.dunkel}">${bandHTML(p, true)}
      ${p.ids.map((id, i) => platzHTML(id, POS[p.art][i], gross ? 'gross' : '')).join('')}
      ${gross ? `<p class="ka-stufe">★★★ Mystisch – ultra selten</p>` : `<p class="ka-stufe">★★ Legendär – super selten</p>${infoHTML(p.f, 'left:8cqw;top:104.5cqw;width:84cqw;min-height:20cqw')}`}</section>`;
  }
  if (p.art === 'famL' || p.art === 'famR') {
    const l = p.art === 'famL';
    return `<section class="${cls}" style="--bg:url(${img(seitenBild(p.f.id))});--f1:${p.f.f1};--f2:${p.f.f2};--fd:${p.f.dunkel}"><div class="ka-schleier"></div>
      ${bandHTML(p, l)}${p.ids.map((id, i) => platzHTML(id, POS[p.art][i])).join('')}${l ? '' : infoHTML(p.f, 'left:39cqw;top:56cqw')}</section>`;
  }
  if (p.art === 'liste') {
    const S = A.S();
    return `<section class="${cls}" style="--f1:#1F5E5B;--f2:#2FB3A6;--fd:#0B3B38"><div class="ka-band"><div class="ka-bt"><b>Checkliste</b><span>Alle ${A.karten(KA.n).length} Sticker</span></div></div>
      <div class="ka-liste">${A.karten(KA.n).map(s => { const drin = S.klebt.includes(s.id), da = !drin && S.stickers.includes(s.id), k = S.dup[s.id] || 0;
        return `<button class="kl ${drin ? 'drin' : da ? 'da' : ''} ${k ? 'dup' : ''} ${A.nr(s.id) > 99 ? 'n3' : ''} ${s.art}" data-act="ka-zu" data-id="${s.id}" aria-label="Nummer ${A.nr(s.id)}${drin ? ', eingeklebt' : da ? ', in der Ablage' : ''}"><b>${A.nr(s.id)}</b>${drin ? '<i>✓</i>' : da ? '<i>●</i>' : ''}${k ? `<u>+${k}</u>` : ''}</button>`; }).join('')}</div>
      <p class="kl-legende"><span><i>✓</i> eingeklebt</span><span><i class="da">●</i> in der Ablage</span><span><u>+2</u> Doppelte</span></p></section>`;
  }
  // Fest: 9 Puzzleteile (3 × 3) ergeben zusammen ein grosses Bild
  return `<section class="${cls}" style="--f1:${p.f.f1};--f2:${p.f.f2};--fd:${p.f.dunkel}"><div class="ka-band"><span lang="fr"><b>${esc(p.f.titel)}</b></span><i>${p.ids.filter(geklebt).length}/${p.ids.length}</i></div>
    <p class="ka-puzzle-t">${esc(p.f.de)} – ein Puzzle aus 9 Stickern</p>
    <div class="ka-puzzle">${p.ids.map((id, i) => platzHTML(id, [8 + 28 * (i % 3), 0 + 18.6667 * Math.floor(i / 3)], 'pz')).join('')}</div>
    ${infoHTML(p.f, 'left:8cqw;top:104cqw;width:84cqw;min-height:24cqw')}</section>`;
}
/* Gerüst des Albums (render() der App); albumZeigen füllt Seiten und Ablage */
function albumHTML(n, tabs) {
  KA.n = n;
  const marken = [[0, '📖', 'Umschlag'], [1, '★', 'Mystiques und Légendes']].concat(FAM_CODES.map((c, k) => [3 + 2 * k, `<i style="--f1:${famVon(c).f1};--f2:${famVon(c).f2}"></i>`, famVon(c).de]), [[19, '✓', 'Checkliste'], [20, '🎉', famVon('FEST').de]]);
  return `<div class="ka" id="ka">
    <header class="bar ka-bar"><button class="icon-btn" data-act="home" aria-label="Zurück">${A.ICON.back}</button><h1 class="bar-title goldtext">Les Cactus Rigolos</h1>
      <span class="count" id="ka-zahl" aria-label="eingeklebt">${zahlGeklebt(n)}/${A.karten(n).length}</span></header>
    ${tabs}
    <nav class="ka-marken" aria-label="Inhalt">${marken.map(([p, ic, t]) => `<button class="km" data-act="ka-gehe" data-p="${p}" aria-label="${esc(t)}" title="${esc(t)}">${ic}</button>`).join('')}</nav>
    <div class="ka-buehne" id="ka-buehne"><button class="ka-blatt zurueck" data-act="ka-blatt" data-d="-1" aria-label="Zurückblättern">${A.ICON.prev}</button>
      <div class="ka-buch" id="ka-buch"></div>
      <button class="ka-blatt vor" data-act="ka-blatt" data-d="1" aria-label="Weiterblättern">${A.ICON.next}</button></div>
    <p class="ka-hinweis" id="ka-hinweis"></p>
    <div class="ka-ablage" id="ka-ablage"></div><canvas class="fx"></canvas></div>`;
}
function groesse() {
  const ka = document.getElementById('ka'), b = document.getElementById('ka-buehne');
  if (!ka || !b) return;
  const r = b.getBoundingClientRect(), d = doppel() && KA.p !== 0 ? 2 : 1;
  const breit = (r.width - (doppel() ? 130 : 24)) / (doppel() ? 2 : 1), hoch = (r.height - 8) * .75;
  const pw = Math.max(150, Math.floor(Math.min(breit, hoch)));   // nie grösser als die Bühne (iPhone SE: sonst über Marken und Ablage)
  ka.style.setProperty('--pw', pw + 'px');
  ka.classList.toggle('doppel', doppel());
  ka.classList.toggle('zwei', d === 2);
}
function albumZeigen(neu) {
  const ka = document.getElementById('ka');
  if (!ka) return;
  const P = seiten();
  KA.p = clamp(KA.p, 0, P.length - 1);
  if (doppel()) KA.p = links(KA.p);
  groesse();
  const s = sicht(KA.p, P), buch = document.getElementById('ka-buch');
  buch.innerHTML = s.map(k => seiteHTML(P, k, s.length === 1)).join('');
  buch.classList.remove('rein-vor', 'rein-zurueck');
  if (KA.richtung && !reduced()) { void buch.offsetWidth; buch.classList.add(KA.richtung > 0 ? 'rein-vor' : 'rein-zurueck'); }
  KA.richtung = 0;
  ablageZeigen();
  groesse();                                       // nochmals: die Ablage (Päckchen-Knopf) macht die Bühne kleiner
  namenEinpassen(buch);
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => namenEinpassen());
  const zahl = document.getElementById('ka-zahl'); if (zahl) zahl.textContent = `${zahlGeklebt()}/${A.karten(KA.n).length}`;
  ka.querySelectorAll('[data-act="ka-blatt"]').forEach(b => { b.disabled = +b.dataset.d < 0 ? KA.p === 0 : s[s.length - 1] == null || s[s.length - 1] >= P.length - 1; });
  ka.querySelectorAll('.ka-marken .km').forEach(b => b.classList.toggle('on', s.includes(+b.dataset.p)));
  hinweis();
  if (neu) {                                       // Album frisch geöffnet: Leinwand, Ziehen, Kippen
    FX.setup(ka.querySelector('.fx'));
    bindAlbum(ka);
    kippen(true);
  }
}
function ablageZeigen() {
  const box = document.getElementById('ka-ablage');
  if (!box) return;
  const ids = ablage(), offen = A.packsPending(KA.n), dups = A.pageDups(KA.n);
  box.innerHTML = `<div class="ka-at"><b>${ids.length ? `${ids.length} neue Sticker` : A.S().klebt.some(id => A.karten(KA.n).some(s => s.id === id)) ? 'Alles eingeklebt' : 'Noch keine Sticker'}</b></div>
    <div class="ka-reihe">${ids.length ? ids.map(id => `<div class="ka-trag ${KA.sel === id ? 'gewaehlt' : ''} ${A.karte(id).format === 'quer' ? 'quer' : ''}" data-id="${id}" role="button" aria-label="${esc(A.karte(id).titel)}">${kcHTML(id)}<span class="ka-tn">${A.nr(id)}</span></div>`).join('')
      : `<span class="leer">${offen ? 'Öffne deine Päckchen!' : 'Übe mit Léo – dann gibt es neue Päckchen.'}</span>`}</div>
    <div class="ka-knoepfe">${offen ? `<button class="btn gold" data-act="open-pack" data-unit="${KA.n}">${A.ICON.pack}<span>Päckchen (${offen})</span></button>` : ''}
      ${ids.length > 1 ? '<button class="btn" data-act="ka-alle">Alle einkleben</button>' : ''}
      <button class="btn" data-act="trade-open" data-unit="${KA.n}">${A.ICON.swap}<span>Tauschen · ${dups}</span></button></div>`;
}
function hinweis(text) {
  const h = document.getElementById('ka-hinweis');
  if (!h) return;
  h.textContent = text || (KA.sel ? `Jetzt auf den leuchtenden Platz Nr. ${A.nr(KA.sel)} – tippen oder hinziehen!` : ablage().length ? 'Tippe einen Sticker an – oder zieh ihn auf seinen Platz.' : '');
}
const platzEl = id => document.querySelector(`#ka-buch .ka-platz[data-id="${id}"]`);
/* Name einer eingeklebten Karte ins Band einpassen (Sichtprüfung a6: auf dem Handy ist das Band nur 35–52 px breit, ein langes
   Wort brach mitten drin um, «Sportiv / e»). Passt jedes Wort des Titels und deckt das Band höchstens gut die Hälfte der Karte,
   bleibt er; sonst steht der Kurzname da, wie auf den Stickern von Unité 1 und 2 (der volle Titel kommt beim Antippen).
   Passt auch der nicht, wird die Schrift etwas kleiner (bis 9.5 px), erst dann wird an einer Silbe mit Strich getrennt
   (iPhone SE, bis 9 px). */
const zuBreit = n => n.scrollWidth > n.clientWidth + .5;
const zuHoch = n => n.closest('.kc-band').offsetHeight > n.closest('.kc').offsetHeight * .55;   // Band deckt mehr als gut die Hälfte
const VOKAL = /[aeiouyàâäéèêëîïôöùûüœæ]/i, BUCHST = /\p{L}/u, PAAR = /^(bl|br|ch|cl|cr|dr|fl|fr|gl|gn|gr|ph|pl|pr|qu|th|tr|vr)$/i;
function silben(t) {                                // weiche Trennstellen (U+00AD): V|CV, VC|CV, V|CCV, VC|CCV (festes Paar), VCC|CV
  return t.split(/(\s+|-)/).map(w => {
    const v = i => VOKAL.test(w[i] || ''), k = i => BUCHST.test(w[i] || '') && !v(i);
    let aus = w[0] || '';
    for (let i = 1; i < w.length; i++) {
      const ok = i >= 2 && i <= w.length - 3 && BUCHST.test(w[i - 1]) && BUCHST.test(w[i]) && (
        (v(i - 1) && k(i) && v(i + 1)) ||
        (v(i - 2) && k(i - 1) && k(i) && v(i + 1) && !PAAR.test(w[i - 1] + w[i])) ||
        (v(i - 1) && k(i) && k(i + 1) && v(i + 2) && PAAR.test(w[i] + w[i + 1])) ||
        (v(i - 2) && k(i - 1) && k(i) && k(i + 1) && v(i + 2) && PAAR.test(w[i] + w[i + 1])) ||
        (v(i - 3) && k(i - 2) && k(i - 1) && k(i) && v(i + 1) && !PAAR.test(w[i - 1] + w[i])));
      aus += (ok ? '\u00AD' : '') + w[i];
    }
    return aus;
  }).join('');
}
function namenEinpassen(wo = document.getElementById('ka-buch')) {
  if (!wo) return;
  wo.querySelectorAll('.ka-platz.voll .kc-name').forEach(n => {
    const s = A.karte(n.closest('.ka-platz').dataset.id), kc = n.closest('.kc'), num = kc.querySelector('.kc-num'), rar = kc.querySelector('.kc-rar');
    if (rar && kc.clientWidth) {                    // Stern der Stufe läge auf der Nummer (iPhone SE, Sichtprüfung a7): weg, der Rand zeigt die Stufe
      rar.style.display = '';
      if (num.offsetLeft + num.offsetWidth + 2 > rar.offsetLeft) rar.style.display = 'none';
    }
    n.style.fontSize = ''; n.textContent = s.titel;
    if (!n.clientWidth || (!zuBreit(n) && !zuHoch(n)) || !s.kurz) return;
    n.textContent = s.kurz;
    const px0 = parseFloat(getComputedStyle(n).fontSize), passt = () => !zuBreit(n) && !zuHoch(n);
    for (let px = px0; px >= 9.5; px -= .5) { n.style.fontSize = px + 'px'; if (passt()) return; }   // ganze Wörter, etwas kleiner
    n.textContent = silben(s.kurz);
    for (let px = px0; px >= 9; px -= .5) { n.style.fontSize = px + 'px'; if (passt()) return; }     // dann an Silben getrennt
  });
}
function blaettern(d, ziel) {
  if (KA.busy) return;
  const P = seiten();
  let nach = ziel != null ? ziel : doppel() ? (KA.p === 0 ? (d > 0 ? 1 : 0) : links(KA.p) + 2 * d) : KA.p + d;
  nach = clamp(nach, 0, P.length - 1);
  if (doppel()) nach = links(nach);
  if (nach === (doppel() ? links(KA.p) : KA.p)) return;
  KA.richtung = nach > KA.p ? 1 : -1;
  KA.p = nach;
  A.fx('blaettern');
  albumZeigen();
}
function waehle(id) {
  KA.sel = KA.sel === id ? null : id;
  document.querySelectorAll('#ka-ablage .ka-trag').forEach(t => t.classList.toggle('gewaehlt', t.dataset.id === KA.sel));
  if (!KA.sel) { document.querySelectorAll('#ka-buch .ka-platz.ziel').forEach(p => p.classList.remove('ziel')); hinweis(); return; }
  Ton.play('tap');
  const p = seiteVon(id);
  if (!sicht().includes(p)) blaettern(0, p); else albumZeigen();
  A.say(id);
}
function bindAlbum(ka) {
  ka.addEventListener('pointerdown', e => {
    const t = e.target.closest('.ka-trag');
    if (t) {
      KA.zug = { id: t.dataset.id, el: t, x: e.clientX, y: e.clientY, flug: null };
      try { t.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      return;
    }
    if (e.target.closest('#ka-buch')) KA.swipe = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  ka.addEventListener('pointermove', e => {
    const z = KA.zug;
    if (!z) return;
    if (!z.flug && Math.hypot(e.clientX - z.x, e.clientY - z.y) > 8) {
      if (KA.sel !== z.id) { KA.sel = null; waehle(z.id); }            // blättert zur Seite des Stickers
      const p = platzEl(z.id), r = p ? p.getBoundingClientRect() : z.el.getBoundingClientRect();
      z.flug = document.createElement('div'); z.flug.className = 'ka-flug';
      z.flug.style.cssText = `width:${r.width}px;height:${r.height}px;--kw:${r.width}px;transform-origin:50% 50%`;
      z.flug.innerHTML = kcHTML(z.id); ka.appendChild(z.flug);
      z.w = r.width; z.h = r.height;
      const kc = document.querySelector(`#ka-ablage .ka-trag[data-id="${z.id}"] .kc`); if (kc) kc.style.visibility = 'hidden';
      Ton.play('abziehen');
    }
    if (z.flug) z.flug.style.transform = `translate(${e.clientX - z.w / 2}px, ${e.clientY - z.h * .62}px) rotate(-4deg) scale(1.12)`;
  });
  const los = e => {
    const z = KA.zug; KA.zug = null;
    const sw = KA.swipe; KA.swipe = null;
    if (sw && !z) {                                        // Wischen auf dem Buch = blättern
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy) && performance.now() - sw.t < 800) { KA.klickWeg = performance.now(); blaettern(dx < 0 ? 1 : -1); }
      return;
    }
    if (!z || !z.flug) return;                             // nur getippt: das macht der Klick
    const p = platzEl(z.id), r = z.flug.getBoundingClientRect(), pad = 30;
    const q = p && p.getBoundingClientRect();
    const drauf = q && e.clientX > q.left - pad && e.clientX < q.right + pad && e.clientY > q.top - pad && e.clientY < q.bottom + pad;
    z.flug.remove();
    const kc = document.querySelector(`#ka-ablage .ka-trag[data-id="${z.id}"] .kc`); if (kc) kc.style.visibility = '';
    KA.klickWeg = performance.now();                       // der Klick nach dem Ziehen zählt nicht als Antippen
    if (drauf) kleben(z.id, r, true);                      // daneben losgelassen: bleibt gewählt, der Platz leuchtet weiter
  };
  ka.addEventListener('pointerup', los); ka.addEventListener('pointercancel', los);
  ka.addEventListener('click', e => {
    if (performance.now() - KA.klickWeg < 450 || e.target.closest('[data-act]')) return;
    const t = e.target.closest('.ka-trag'); if (t) return waehle(t.dataset.id);
    const p = e.target.closest('#ka-buch .ka-platz');
    if (!p) return;
    const id = p.dataset.id;
    if (p.classList.contains('voll')) { Ton.play('tap'); return A.zeigeKarte(id); }
    if (A.S().stickers.includes(id)) return kleben(id);        // man hat ihn (in der Ablage): gleich einkleben
    if (!reduced()) p.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200);
    hinweis(KA.sel ? `Das ist Platz ${A.nr(id)} – dein Sticker gehört auf Platz ${A.nr(KA.sel)}.` : `Nr. ${A.nr(id)} hast du noch nicht. Öffne Päckchen oder tausche Doppelte!`);
    A.say(id);
  });
}
async function kleben(id, von, gezogen) {
  const s = A.karte(id), S = A.S();
  if (KA.busy || S.klebt.includes(id) || !S.stickers.includes(id)) return;
  let platz = platzEl(id);
  if (!platz) { KA.p = seiteVon(id); albumZeigen(); platz = platzEl(id); }
  if (!platz) return;
  KA.busy = true;
  const trag = document.querySelector(`#ka-ablage .ka-trag[data-id="${id}"]`);
  von = von || (trag ? trag.querySelector('.kc').getBoundingClientRect() : platz.getBoundingClientRect());
  const z = platz.getBoundingClientRect();
  platz.classList.remove('ziel');
  const flug = document.createElement('div'); flug.className = 'ka-flug';
  flug.style.cssText = `width:${z.width}px;height:${z.height}px;--kw:${z.width}px;transform-origin:0 0`;
  flug.innerHTML = kcHTML(id); document.getElementById('ka').appendChild(flug);
  if (trag) trag.classList.add('weg');
  if (!gezogen) Ton.play('abziehen');
  const s0 = von.width / z.width, mx = (von.left + z.left) / 2, my = Math.min(von.top, z.top) - 40;
  try {
    await flug.animate([
      { transform: `translate(${von.left}px, ${von.top}px) rotate(-6deg) scale(${s0})` },
      { transform: `translate(${mx}px, ${my}px) rotate(4deg) scale(1.18)`, offset: .55 },
      { transform: `translate(${z.left}px, ${z.top}px) rotate(0deg) scale(1)` },
    ], { duration: reduced() ? 1 : 720, easing: 'cubic-bezier(.3,.6,.25,1)', fill: 'forwards' }).finished;
  } catch (e) { /* abgebrochen */ }
  S.klebt.push(id); S.neu = S.neu.filter(x => x !== id); A.save();
  KA.frisch.add(id); if (KA.sel === id) KA.sel = null;
  flug.remove();
  KA.busy = false;
  albumZeigen();
  const neu = platzEl(id);
  if (neu) {
    neu.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(.96)' }, { transform: 'scale(1)' }], { duration: reduced() ? 1 : 300, easing: 'ease-out' });
    const c = neu.getBoundingClientRect();
    if (s.art === 'normal') FX.funken(c.left + c.width / 2, c.top + c.height / 2, 'weiss', 12, .6);
    else { Ton.play('selten'); FX.funken(c.left + c.width / 2, c.top + c.height / 2, s.art === 'mystisch' ? 'myst' : s.art === 'legendaer' ? 'gold' : 'selten', 40, 1); }
  }
  Ton.play('kleben');
  A.say([{ pause: 200 }, id]);
  A.checkComplete(KA.n);
}
function alleKleben() {
  const ids = ablage();
  if (!ids.length) return;
  const S = A.S();
  ids.forEach(id => { if (!S.klebt.includes(id)) { S.klebt.push(id); KA.frisch.add(id); } });
  S.neu = S.neu.filter(x => !ids.includes(x)); KA.sel = null; A.save();
  albumZeigen();
  Ton.play('kleben'); Ton.play('selten');
  A.checkComplete(KA.n);
}
/* Album öffnen bei Sticker id (nach dem Päckchen: der erste neue), sonst wo man war */
function albumBei(id) { if (id) { KA.p = seiteVon(id); KA.sel = null; } }

/* Klicks mit data-act="ka-…" (onClick der App leitet sie hierher) */
function klick(act, b) {
  switch (act) {
    case 'ka-pack-zu': packZu(); A.packZuNach(); break;
    case 'ka-pack-album': { const n = KP ? KP.n : KA.n, erst = KP ? KP.ids.find((id, i) => KP.neu[i]) : null; packZu(); albumBei(erst); A.zumAlbum(n); break; }
    case 'ka-pack-noch': { const n = KP.n; packZu(); packOeffnen(n); break; }
    case 'ka-blatt': blaettern(+b.dataset.d); break;
    case 'ka-gehe': Ton.play('tap'); blaettern(0, +b.dataset.p); break;
    case 'ka-zu': { const id = b.dataset.id; if (A.S().stickers.includes(id) && !geklebt(id)) { KA.sel = null; waehle(id); } else blaettern(0, seiteVon(id)); break; }
    case 'ka-alle': alleKleben(); break;
  }
}
function taste(e) {
  if (KP) {
    if (e.key === 'Escape') { packZu(); A.packZuNach(); }
    else if (e.key === ' ' || e.key === 'Enter') packTaste();
    e.preventDefault();
    return true;
  }
  if (A.viewName() === 'album' && document.getElementById('ka')) {
    if (e.key === 'ArrowRight') { blaettern(1); e.preventDefault(); return true; }
    if (e.key === 'ArrowLeft') { blaettern(-1); e.preventDefault(); return true; }
    if (e.key === 'Escape' && KA.sel) { waehle(KA.sel); return true; }
  }
  return false;
}
addEventListener('resize', () => { if (document.getElementById('ka') && !KA.busy) albumZeigen(); });

return { karteHTML, packOeffnen, packZu, packOffen: () => !!KP, albumHTML, albumZeigen, ablage, klick, taste, kippen,
  seiten, seiteVon, zustand: () => ({ KP: KP && { phase: KP.phase, idx: KP.idx, busy: KP.busy, offen: KP.offen, ids: KP.ids }, KA: { p: KA.p, sel: KA.sel } }) };
};
})();
