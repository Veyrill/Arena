// ===== MUZYKA W TLE =====
// 5 utworów ambient generowanych w przeglądarce (Web Audio, bez plików). Grają po kolei w pętli, cicho pod dźwiękami walki.
// Bez uderzeń i ostrych początków: każdy dźwięk powoli narasta i powoli gaśnie. Akordy jako miękkie klawisze + plama, pod spodem
// cichy bas-bordun i szum wiatru, nad nimi rzadkie, szklane nuty z gamy – w każdym przebiegu trochę inne (losowane z ziarnem).
// Każdy utwór trwa ok. 2,5–3 min (kilka przebiegów progresji), potem kilka sekund ciszy i następny.
// Startuje przy pierwszym kliknięciu / klawiszu (blokada autoodtwarzania). Głośność: Settings → Music volume (localStorage 'arena_mvol', 0–100).

// S = ósemek w takcie, chords = akord na takt, comp = ósemki, na których pianino uderza akord (pierwsze – pełne, kolejne ciszej),
// scale = gama melodii (półtony od toniki), tonic = tonika (midi), dens = gęstość nut dzwonków 0–1, bassAlt = kwinta basu na 3. mierze
const SONGS = [
  // 1. EMBERS – d-moll (dorycka), ciepło jak przy ognisku
  { n: 'Embers', bpm: 46, S: 8, chords: 'Dm9 G9 Fmaj7 Cmaj9 Dm9 Bbmaj7 Gm9 A7sus4', comp: [0], scale: [0, 2, 3, 5, 7, 9, 10], tonic: 62, dens: .3 },
  // 2. LONG ROAD – G-dur, spokojny ruch do przodu (wyprawa)
  { n: 'Long Road', bpm: 52, S: 8, chords: 'Gmaj9 Em9 Cmaj9 D6 Gmaj9 Bm7 Cmaj9 Dsus4', comp: [0], scale: [0, 2, 4, 7, 9], tonic: 67, dens: .35 },
  // 3. MOSSY STONES – a-moll, wolno i tajemniczo (las, lochy)
  { n: 'Mossy Stones', bpm: 40, S: 8, chords: 'Am9 Fmaj7 Dm9 E7sus4 Am9 Cmaj7 Fmaj9 E7', comp: [0], scale: [0, 2, 3, 5, 7, 8, 11], tonic: 69, dens: .25 },
  // 4. STILL WATER – F-dur (lidyjska), bardzo spokojnie (łowienie)
  { n: 'Still Water', bpm: 38, S: 8, chords: 'Fmaj9 Am7 Bbmaj9 Csus2 Fmaj9 Dm9 Bbmaj7 C6', comp: [0], scale: [0, 2, 4, 7, 9, 11], tonic: 65, dens: .25 },
  // 5. LANTERN HALL – C-dur, walc 3/4 (gospoda, odpoczynek)
  { n: 'Lantern Hall', bpm: 56, S: 6, chords: 'Cmaj7 Am9 Dm9 G7sus4 Cmaj7 Em7 Fmaj9 G6', comp: [0], scale: [0, 2, 4, 5, 7, 9], tonic: 72, dens: .3 }
];
export const SONG_NAMES = SONGS.map(s => s.n);

// ---------- GŁOŚNOŚĆ ----------
let MV = .4;
try { const v = localStorage.getItem('arena_mvol'); if (v !== null && v !== '' && !isNaN(+v)) MV = Math.max(0, Math.min(1, +v / 100)); } catch (e) {}
const LEVEL = .3;   // 100% suwaka = nadal cicho, pod dźwiękami walki
export const getMusVol = () => Math.round(MV * 100);
export function setMusVol(p) { MV = Math.max(0, Math.min(100, +p || 0)) / 100; try { localStorage.setItem('arena_mvol', Math.round(MV * 100)); } catch (e) {}
  if (OUT) OUT.gain.setTargetAtTime(MV * LEVEL, AC.currentTime, .05); }

// ---------- AKORDY I NUTY ----------
const NT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const Q = { '': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14],
  9: [0, 4, 7, 10, 14], add9: [0, 4, 7, 14], sus2: [0, 2, 7], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9] };
const hz = m => 440 * 2 ** ((m - 69) / 12);
// akord → { root: pitch class, iv: interwały, voice: układ dla pianina (bez prymy, w zakresie E3–E5, od dołu) }
function chord(name) { const m = /^([A-G])([b#]?)(.*)$/.exec(name), root = NT[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), iv = Q[m[3]];
  if (!iv) console.warn('music: nieznany akord', name);
  const voice = (iv || [0, 4, 7]).filter(x => x !== 0).map(x => { let n = 48 + root + x; while (n < 53) n += 12; while (n > 76) n -= 12; return n; }).sort((a, b) => a - b);
  return { root, iv: iv || [0, 4, 7], voice }; }
// ziarniste losowanie (ten sam utwór i przebieg = te same nuty)
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// jeden przebieg progresji → zdarzenia { s: ósemka, d: długość w ósemkach, k: rodzaj, m: midi, v: siła 0–1, p: panorama }
function build(song, pass) {
  const S = song.S, ch = song.chords.trim().split(/\s+/).map(chord), B = ch.length, r = rng(song.bpm * 7919 + pass * 104729 + song.tonic), ev = [];
  // gama melodii w zakresie ok. G4–D6
  const sc = []; for (let o = -12; o <= 24; o += 12) song.scale.forEach(x => { const n = song.tonic + o + x; if (n >= 67 && n <= 86) sc.push(n); }); sc.sort((a, b) => a - b);
  let mi = Math.floor(sc.length / 2);   // bieżąca pozycja melodii w gamie
  ch.forEach((c, b) => { const s0 = b * S;
    // pianino: akord na pierwszej ósemce (pełny), potem lżejsze powtórzenia (comp); dźwięki rozrzucone o kilka ms (jak palce)
    song.comp.forEach((cs, j) => { const nxt = song.comp[j + 1] ?? S, v = j ? .55 + r() * .15 : .85;
      c.voice.forEach((m, k) => ev.push({ s: s0 + cs, off: k * .06 + r() * .03, d: nxt - cs, k: 'ep', m, v: v * (k ? .8 : 1) })); });
    ev.push({ s: s0, d: S, k: 'air', m: 0, v: 1 });   // szum wiatru pod całym taktem
    // plama i bas
    { const pr = 48 + c.root + (c.root < 5 ? 12 : 0); ev.push({ s: s0, d: S, k: 'pad', m: pr, v: 1 }, { s: s0, d: S, k: 'pad', m: pr + 7, v: .8 }); }   // plama: pusta kwinta (pryma + kwinta)
    const bm = 36 + c.root; if (song.bassAlt) { const h = Math.floor(S / 2); ev.push({ s: s0, d: h, k: 'bass', m: bm, v: 1 }, { s: s0 + h, d: S - h, k: 'bass', m: bm + (c.iv.includes(7) ? 7 : 0) - (bm + 7 > 50 ? 12 : 0), v: .8 }); }
    else ev.push({ s: s0, d: S, k: 'bass', m: bm, v: 1 });
    // dzwonki: co druga para taktów gra (pytanie), druga odpoczywa (odpowiedź = cisza / pojedyncza nuta) – nie zagaduje
    const active = (b >> 1) % 2 === (pass % 2), dens = song.dens * (active ? 1 : .25);
    const W = S === 6 ? [.7, .1, .4, .1, .45, .15] : [.6, .1, .35, .12, .5, .1, .35, .15];
    let last = null;
    for (let i = 0; i < S; i++) { if (r() > W[i] * dens * 1.6) { if (last) last.d++; continue; }
      mi = Math.max(0, Math.min(sc.length - 1, mi + [-2, -1, -1, 0, 1, 1, 2][Math.floor(r() * 7)]));
      // mocne części taktu: przyciągnij do dźwięku akordu
      let m = sc[mi]; if (i % 4 === 0) { const ct = sc.filter(n => c.iv.some(x => (n - c.root - x) % 12 === 0)); if (ct.length) m = ct.reduce((a, n) => Math.abs(n - m) < Math.abs(a - m) ? n : a, ct[0]); mi = sc.indexOf(m); }
      last = { s: s0 + i, d: 1, k: 'bell', m, v: .6 + r() * .4, p: (r() - .5) * .6 }; ev.push(last); }
  });
  ev.sort((a, b) => a.s - b.s);
  return { ev, len: B * S };
}

// ---------- INSTRUMENTY ----------
const IRS = new WeakMap();   // pogłos: zanikający szum stereo (ok. 3,4 s) – miękka, duża sala
function reverbIR(c) { let b = IRS.get(c); if (b) return b; const len = Math.floor(c.sampleRate * 3.4); b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * .35; d[i] = lp * Math.pow(1 - i / len, 2.6); } }
  IRS.set(c, b); return b; }
// MIĘKKIE KLAWISZE: sinus + cichy trójkąt przez filtr, powolne narastanie (bez uderzenia), długie wygaszanie
function ep(c, dst, f, t, d, v) {
  const o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), fl = c.createBiquadFilter(), g = c.createGain();
  o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f; o2.detune.value = 4; g2.gain.value = .3; fl.type = 'lowpass'; fl.frequency.value = 1300;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .7); g.gain.setTargetAtTime(v * .55, t + .7, 1.5); g.gain.setTargetAtTime(0, t + d, .9);
  o.connect(fl); o2.connect(g2).connect(fl); fl.connect(g).connect(dst); const end = t + d + 4; o.start(t); o2.start(t); o.stop(end); o2.stop(end); }
// SZKŁO: czysty sinus z cichą oktawą, łagodne wejście (ok. 0,25 s) i długie wybrzmienie – jak palec na brzegu kieliszka
function bell(c, dst, f, t, d, v) {
  const o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), g = c.createGain(); o.frequency.value = f; o2.frequency.value = f * 2; g2.gain.value = .12;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .25); g.gain.setTargetAtTime(0, t + .25, 1 + d * .2);
  o.connect(g); o2.connect(g2).connect(g); g.connect(dst); const end = t + 6 + d; o.start(t); o2.start(t); o.stop(end); o2.stop(end); }
// WIATR: szum przez wąski filtr, którego częstotliwość powoli faluje; wchodzi i schodzi łagodnie (takty na siebie zachodzą)
const NOISE = new WeakMap();
const noiseBuf = c => { let b = NOISE.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NOISE.set(c, b); } return b; };
function air(c, dst, t, d, v) {
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
  s.buffer = noiseBuf(c); s.loop = true; fl.type = 'bandpass'; fl.Q.value = 1.2; fl.frequency.value = 700; lfo.frequency.value = .07 + Math.random() * .05; lg.gain.value = 300; lfo.connect(lg).connect(fl.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 2); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0, t + d + 2);
  s.connect(fl).connect(g).connect(dst); const end = t + d + 2.1; s.start(t, Math.random() * 1.5); lfo.start(t); s.stop(end); lfo.stop(end); }
// PLAMA: trzy rozstrojone piły mocno przytłumione, bardzo powolne wejście i zejście, filtr lekko „oddycha”
function pad(c, dst, f, t, d, v) {
  const fl = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); fl.type = 'lowpass'; fl.frequency.value = 520; fl.Q.value = .5;
  lfo.frequency.value = .13; lg.gain.value = 140; lfo.connect(lg).connect(fl.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(1.4, d * .5)); g.gain.setValueAtTime(v, t + d - .2); g.gain.linearRampToValueAtTime(0, t + d + 1.2);
  fl.connect(g).connect(dst); const end = t + d + 1.3;
  for (const det of [-9, 0, 9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(fl); o.start(t); o.stop(end); }
  lfo.start(t); lfo.stop(end); }
// BAS: miękki sinus z odrobiną drugiej harmonicznej
function bass(c, dst, f, t, d, v) {
  const o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), g = c.createGain(); o.frequency.value = f; o2.frequency.value = f * 2; g2.gain.value = .18;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .9); g.gain.setTargetAtTime(v * .7, t + .9, 2); g.gain.setTargetAtTime(0, t + d, .8);
  o.connect(g); o2.connect(g2).connect(g); g.connect(dst); const end = t + d + 3.5; o.start(t); o2.start(t); o.stop(end); o2.stop(end); }
// szyna: wszystko przez łagodny filtr (bez ostrych góry), pianino i dzwonki mocniej w pogłos
function makeBus(c, out) {
  const tone = c.createBiquadFilter(), rv = c.createConvolver(), wet = c.createGain(), dry = c.createGain(), send = c.createGain();
  tone.type = 'lowpass'; tone.frequency.value = 5200; tone.connect(out);
  rv.buffer = reverbIR(c); wet.gain.value = .5; send.connect(rv).connect(wet).connect(tone);
  dry.connect(tone);
  const mk = (dv, sv) => { const g = c.createGain(), a = c.createGain(), b = c.createGain(); a.gain.value = dv; b.gain.value = sv; g.connect(a).connect(dry); g.connect(b).connect(send); return g; };
  return { ep: mk(1, .5), bell: mk(.6, .9), pad: mk(1, .4), bass: mk(1, .05), air: mk(.8, .5) }; }
function playEv(c, bus, e, t, sd) { const d = e.d * sd, f = hz(e.m);
  switch (e.k) {
    case 'ep': ep(c, bus.ep, f, t + (e.off || 0), d, .07 * e.v); break;
    case 'bell': { let dst = bus.bell; if (e.p && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = e.p; p.connect(bus.bell); dst = p; } bell(c, dst, f, t, d, .05 * e.v); break; }
    case 'pad': pad(c, bus.pad, f, t, d, .022 * e.v); break;
    case 'bass': bass(c, bus.bass, f, t, d, .085 * e.v); break;
    case 'air': air(c, bus.air, t, d, .018); break;
  } }

// ---------- ODTWARZANIE (planowanie z wyprzedzeniem) ----------
const SONG_SEC = 160, GAP = 4;   // ok. 2,5–3 min na utwór (pełne przebiegi), potem 4 s ciszy
let AC = null, OUT = null, BUS = null, st = null, timer = null, si = 0;
function startSong(t0) { const song = SONGS[si], sd = 60 / song.bpm / 2, b = build(song, 0); st = { song, sd, ...b, i: 0, pass: 0, passes: Math.max(2, Math.round(SONG_SEC / (b.len * sd))), t0 }; }
function tick() {
  if (!st) return; const now = AC.currentTime, ahead = now + (document.hidden ? 1.6 : .4);   // ukryte okno: przeglądarka rzadziej woła timer – planujemy dalej
  for (let guard = 0; guard < 4000; guard++) {
    if (st.i >= st.ev.length) { st.pass++; st.t0 += st.len * st.sd;
      if (st.pass >= st.passes) { si = (si + 1) % SONGS.length; startSong(st.t0 + GAP); }
      else { st.ev = build(st.song, st.pass).ev; st.i = 0; } continue; }
    const e = st.ev[st.i], t = st.t0 + e.s * st.sd; if (t > ahead) break;
    if (MV > 0 && t >= now - .02) playEv(AC, BUS, e, t, st.sd); st.i++;   // spóźnione nuty (np. po uśpieniu okna) pomijamy
  } }
// start przy pierwszej interakcji gracza (przeglądarka / Electron nie pozwala grać dźwięku przed kliknięciem)
export function startMusic() {
  const go = () => { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); OUT = AC.createGain(); OUT.gain.value = MV * LEVEL; OUT.connect(AC.destination); BUS = makeBus(AC, OUT); }
    if (AC.state === 'suspended') AC.resume();
    if (!timer) { startSong(AC.currentTime + .5); timer = setInterval(tick, 100); }
    if (AC.state === 'running') ['pointerdown', 'keydown'].forEach(n => removeEventListener(n, go, true)); };
  ['pointerdown', 'keydown'].forEach(n => addEventListener(n, go, true));
}
// PODGLĄD / TESTY: utwór i (0–4) wyrenderowany offline (kolejne przebiegi przez ok. sec sekund) → AudioBuffer (stereo)
export function renderSong(i, sr = 22050, sec = 70) { const song = SONGS[i], sd = 60 / song.bpm / 2, len0 = build(song, 0).len * sd, passes = Math.max(1, Math.round(sec / len0));
  const c = new OfflineAudioContext(2, Math.ceil((passes * len0 + 4) * sr), sr), out = c.createGain(); out.connect(c.destination); const bus = makeBus(c, out);
  for (let p = 0; p < passes; p++) build(song, p).ev.forEach(e => playEv(c, bus, e, .1 + p * len0 + e.s * sd, sd)); return c.startRendering(); }
