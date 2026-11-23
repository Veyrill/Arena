// ===== MUZYKA W TLE =====
// 5 utworów generowanych w przeglądarce (Web Audio, bez plików). Grają po kolei w pętli, cicho pod dźwiękami walki:
// każdy utwór 2 razy, potem kilka sekund ciszy i następny. Startuje przy pierwszym kliknięciu / klawiszu (blokada autoodtwarzania).
// Zapis nut: jeden token = ósemka; nuta (np. D5) zaczyna dźwięk, '-' przedłuża poprzedni, '.' = cisza.
// Akordy (jeden na takt) dają bas, arpeggio i plamę (pad). Bas: R = pryma, 3 = tercja, 5 = kwinta, O = oktawa.
// Arpeggio: 0–3 = dźwięki akordu (3 = pryma oktawę wyżej), c = cały akord (szarpnięcie). Perkusja: k = bęben ramowy, s = miotełka, h = grzechotka.
// Brzmienie akustyczne, nie chiptune: flet (melodia), lutnia i harfa (szarpane), smyczki (pad), miękki bas; wszystko w lekkim pogłosie.
// Głośność: Settings → Music volume (localStorage 'arena_mvol', 0–100).

const SONGS = [
  // 1. HEARTHSIDE – d-moll, spokojnie, ciepło (jak przy ognisku w obozie)
  { n: 'Hearthside', bpm: 84, S: 8, lead: 'flute', leadV: .16, bass: 'R . . . 5 . . .', arp: '0 1 2 1 3 1 2 1', arpT: 'lute', arpV: .07, pad: true, padV: .018,
    chords: 'Dm C Bb C Dm F C Dm Bb F C Dm Bb C Dm Dm',
    mel: ['A4 - D5 - E5 F5 E5 D5', 'E5 - - . C5 D5 E5 G5', 'F5 - D5 - Bb4 - C5 D5', 'E5 - - - . . . .',
          'A4 - D5 - E5 F5 G5 A5', 'A5 - G5 F5 E5 - F5 G5', 'E5 - C5 - D5 E5 C5 -', 'D5 - - - . . . .',
          'F5 - - G5 F5 E5 D5 -', 'C5 - F5 - A5 - G5 F5', 'E5 - - D5 C5 - D5 E5', 'F5 - E5 - D5 - . .',
          'D5 - F5 - Bb5 - A5 G5', 'G5 - E5 - C5 - E5 G5', 'F5 - E5 D5 E5 - A4 -', 'D5 - - - - - . .'] },
  // 2. OPEN ROAD – G-dur, żwawy marsz (wyruszanie na wyprawę)
  { n: 'Open Road', bpm: 104, S: 8, lead: 'flute', leadV: .15, bass: 'R . R . 5 . O .', arp: '0 2 1 2 0 2 1 2', arpT: 'lute', arpV: .06, drums: 'k . h . s . h .',
    chords: 'G D Em C G D C D Em C G D C D G G',
    mel: ['G4 B4 D5 - G5 - D5 B4', 'A4 - F#4 A4 D5 - C5 A4', 'B4 - E5 - G5 - F#5 E5', 'E5 - D5 C5 D5 - - .',
          'G4 B4 D5 - G5 - D5 B4', 'F#5 - E5 D5 A4 - D5 -', 'E5 - G5 - E5 D5 C5 E5', 'D5 - - - . . . .',
          'G5 - F#5 E5 B4 - E5 -', 'E5 - D5 C5 G4 - C5 -', 'D5 - B4 G4 B4 - D5 -', 'A4 - B4 C5 D5 - - .',
          'E5 - G5 - E5 - C5 -', 'F#5 - A5 - F#5 - D5 -', 'G5 - D5 B4 D5 - B4 A4', 'G4 - - - - - . .'] },
  // 3. OLD FOREST – a-moll, wolno i tajemniczo (las, lochy)
  { n: 'Old Forest', bpm: 72, S: 8, lead: 'flute', leadV: .15, bass: 'R - - - - - - -', bassV: .2, pad: true, padV: .025, arp: '0 . 1 . 2 . 1 .', arpV: .07, arpT: 'harp', arpO: 5,
    chords: 'Am G F E Am G F E Dm Am E Am F G E Am',
    mel: ['E5 - - - A4 - B4 C5', 'B4 - - - D5 - - .', 'C5 - A4 - F4 - A4 C5', 'B4 - - - G#4 - - .',
          'E5 - - - A5 - G5 E5', 'D5 - - - B4 - D5 -', 'C5 - - B4 A4 - C5 -', 'B4 - - - - - . .',
          'A4 - D5 - F5 - E5 D5', 'C5 - - - E5 - - .', 'B4 - G#4 - B4 - D5 -', 'C5 - - - A4 - - .',
          'A4 - C5 - F5 - E5 D5', 'D5 - B4 - G4 - B4 D5', 'E5 - - - G#4 - B4 -', 'A4 - - - - - . .'] },
  // 4. RIVERBANK – F-dur, bardzo spokojnie (łowienie, odpoczynek)
  { n: 'Riverbank', bpm: 66, S: 8, lead: 'harp', leadV: .2, bass: 'R - - - 5 - - -', bassV: .18, pad: true, padV: .022, arp: '0 1 2 3 2 1 0 1', arpT: 'harp', arpV: .045,
    chords: 'F Am Bb C F Am Bb C Dm Bb F C Bb C F F',
    mel: ['C5 - - - A4 - C5 -', 'E5 - - - C5 - - .', 'D5 - - - F5 - D5 -', 'C5 - - - - - . .',
          'A4 - C5 - F5 - E5 F5', 'E5 - - - C5 - A4 -', 'Bb4 - D5 - F5 - E5 D5', 'C5 - - - - - . .',
          'D5 - F5 - A5 - G5 F5', 'F5 - - - D5 - - .', 'C5 - A4 - C5 - F5 -', 'E5 - - - G5 - - .',
          'F5 - - D5 - - Bb4 -', 'C5 - - E5 - - G5 -', 'A5 - G5 - F5 - E5 -', 'F5 - - - - - . .'] },
  // 5. TAVERN LIGHTS – C-dur, walc 3/4 (gospoda, nagrody)
  { n: 'Tavern Lights', bpm: 132, S: 6, lead: 'flute', leadV: .15, bass: 'R . . . . .', bassV: .22, arp: '. . c . c .', arpT: 'lute', arpV: .05, drums: 'k . h . h .',
    chords: 'C F G C Am Dm G C F C G Am F G C C',
    mel: ['C5 - E5 - G5 -', 'A5 - - - G5 F5', 'D5 - - - B4 -', 'C5 - - - . .',
          'E5 - A5 - G5 -', 'F5 - - - E5 D5', 'B4 - D5 - G5 -', 'E5 - - - . .',
          'F5 - A5 - C6 -', 'G5 - - - E5 -', 'D5 - G5 - F5 -', 'E5 - - - C5 -',
          'A4 - C5 - F5 -', 'D5 - B4 - D5 -', 'C5 - E5 - G5 -', 'C5 - - - . .'] }
];
export const SONG_NAMES = SONGS.map(s => s.n);

// ---------- GŁOŚNOŚĆ ----------
let MV = .4;
try { const v = localStorage.getItem('arena_mvol'); if (v !== null && v !== '' && !isNaN(+v)) MV = Math.max(0, Math.min(1, +v / 100)); } catch (e) {}
const LEVEL = .25;   // 100% suwaka = nadal cicho, pod dźwiękami walki
export const getMusVol = () => Math.round(MV * 100);
export function setMusVol(p) { MV = Math.max(0, Math.min(100, +p || 0)) / 100; try { localStorage.setItem('arena_mvol', Math.round(MV * 100)); } catch (e) {}
  if (OUT) OUT.gain.setTargetAtTime(MV * LEVEL, AC.currentTime, .05); }

// ---------- NUTY → ZDARZENIA ----------
const NT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => { const m = /^([A-G])([b#]?)(\d)$/.exec(s); return m ? 12 * (+m[3] + 1) + NT[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null; };
const hz = m => 440 * 2 ** ((m - 69) / 12);
const chordOf = (name, oct) => { const m = /^([A-G][b#]?)(m?)$/.exec(name), r = midi(m[1] + oct); return [r, r + (m[2] ? 3 : 4), r + 7, r + 12]; };
const toks = s => s.trim().split(/\s+/);
// linia nut z tokenów (takt po takcie); get(token, takt) → midi albo tablica midi (akord); '-' przedłuża wszystkie dźwięki poprzedniego tokenu
function line(bars, S, get, k, out) { let cur = [];
  bars.forEach((str, b) => { const t = toks(str); if (t.length !== S) console.warn('music: takt', b + 1, 'ma', t.length, 'tokenów zamiast', S, str);
    t.forEach((x, i) => { if (x === '-') { cur.forEach(n => n.d++); return; } cur = []; if (x === '.') return;
      const m = get(x, b); [].concat(m ?? []).forEach(v => { const n = { s: b * S + i, d: 1, m: v, k }; cur.push(n); out.push(n); }); }); }); }
function build(song) {
  const S = song.S, ch = toks(song.chords), B = ch.length, rep = p => Array(B).fill(p), ev = [];
  line(song.mel, S, x => midi(x), 'lead', ev);
  line(rep(song.bass), S, (x, b) => { const c = chordOf(ch[b], 2); return { R: c[0], 3: c[1], 5: c[2], O: c[3] }[x]; }, 'bass', ev);
  if (song.arp) line(rep(song.arp), S, (x, b) => { const c = chordOf(ch[b], song.arpO || 4); return x === 'c' ? c.slice(0, 3) : c[+x]; }, 'arp', ev);
  { const g = {}; ev.forEach(e => { if (e.k === 'arp') e.st = (g[e.s] = (g[e.s] ?? -1) + 1) * .018; }); }   // akord naraz = szarpnięcie (kolejne struny co 18 ms)
  if (song.pad) ch.forEach((c, b) => chordOf(c, 4).slice(0, 3).forEach(m => ev.push({ s: b * S, d: S, m, k: 'pad' })));
  if (song.drums) for (let b = 0; b < B; b++) toks(song.drums).forEach((x, i) => { if (x !== '.') ev.push({ s: b * S + i, d: 1, k: x }); });
  ev.sort((a, b) => a.s - b.s);
  return { ev, len: B * S };
}

// ---------- INSTRUMENTY ----------
// obwiednia: atak → lekki spadek → wybrzmienie po końcu nuty; zwraca chwilę, w której można zatrzymać oscylatory
const envAt = (g, t, d, v, a, r) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(v * .7, t + a, .25); g.gain.setTargetAtTime(0, t + Math.max(a, d), r / 3); return t + Math.max(a, d) + r * 2 + .05; };
const WAVES = new WeakMap();   // fale okresowe (barwy) – jedne na kontekst
const wave = (c, k, re) => { let m = WAVES.get(c); if (!m) WAVES.set(c, m = {}); return m[k] || (m[k] = c.createPeriodicWave(new Float32Array(re.length), new Float32Array(re))); };
const NOISE = new WeakMap();   // bufor szumu – jeden na kontekst
const noiseBuf = c => { let b = NOISE.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate * .3, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NOISE.set(c, b); } return b; };
function noise(c, dst, t, dur, v, type, f) { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseBuf(c);
  fl.type = type; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl).connect(g).connect(dst); s.start(t); s.stop(t + dur + .02); }
// FLET: prawie czysty ton (mało alikwotów), miękki atak, vibrato wchodzące po chwili, cichy szum oddechu na początku
function flute(c, dst, f, t, d, v) {
  const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
  o.setPeriodicWave(wave(c, 'flute', [0, 1, .22, .07, .025])); o.frequency.value = f;
  lfo.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .004, t + Math.min(.45, d)); lfo.connect(lg).connect(o.frequency);
  const end = envAt(g, t, d, v, .07, .18); o.connect(g).connect(dst); o.start(t); lfo.start(t); o.stop(end); lfo.stop(end);
  noise(c, dst, t, .09, v * .12, 'bandpass', Math.min(f * 3, 6000)); }
// LUTNIA: piła przez filtr, który szybko się domyka (szarpnięcie struny), krótkie wybrzmienie
function lute(c, dst, f, t, d, v) {
  const o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(), tail = Math.max(d, .5);
  o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.Q.value = 1.5;
  fl.frequency.setValueAtTime(Math.min(f * 8, 5000), t); fl.frequency.exponentialRampToValueAtTime(Math.max(f * 1.2, 300), t + .35);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setTargetAtTime(0, t + .004, tail / 3.5);
  o.connect(fl).connect(g).connect(dst); o.start(t); o.stop(t + tail * 1.6 + .05); }
// HARFA: trójkąt + cicha oktawa (sinus), długie, miękkie wybrzmienie
function harp(c, dst, f, t, d, v) {
  const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain(), tail = Math.max(d, .9);
  o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = .25;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setTargetAtTime(0, t + .006, tail / 3);
  o.connect(g); o2.connect(g2).connect(g); g.connect(dst); o.start(t); o2.start(t); o.stop(t + tail * 1.8); o2.stop(t + tail * 1.8); }
// SMYCZKI (pad): dwie lekko rozstrojone piły mocno przytłumione filtrem, powolny atak i zanik
function strings(c, dst, f, t, d, v) {
  const fl = c.createBiquadFilter(), g = c.createGain(); fl.type = 'lowpass'; fl.frequency.value = 900; fl.connect(g).connect(dst);
  const end = envAt(g, t, d, v, .6, .9);
  for (const det of [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(fl); o.start(t); o.stop(end); } }
// BAS: sinus z odrobiną alikwotów (ciepły, bez brzęczenia)
function bass(c, dst, f, t, d, v) {
  const o = c.createOscillator(), g = c.createGain(); o.setPeriodicWave(wave(c, 'bass', [0, 1, .3, .08])); o.frequency.value = f;
  const end = envAt(g, t, d * .92, v, .015, .12); o.connect(g).connect(dst); o.start(t); o.stop(end); }
// BĘBEN RAMOWY: niski, miękki „bum” (bez twardego kliknięcia stopy)
function drum(c, dst, t) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(58, t + .2);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.connect(g).connect(dst); o.start(t); o.stop(t + .4); }
// POGŁOS: odpowiedź impulsowa z zanikającego szumu (stereo, ok. 2,4 s) – sala z drewna i kamienia
const IRS = new WeakMap();
function reverbIR(c) { let b = IRS.get(c); if (b) return b; const len = Math.floor(c.sampleRate * 2.4); b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  IRS.set(c, b); return b; }
// szyna: sucho + pogłos; melodia i arpeggio dostają jeszcze ciche echo (3 ósemki), smyczki i perkusja – bez echa
function makeBus(c, out) {
  const lead = c.createGain(), soft = c.createGain(), rv = c.createConvolver(), rvIn = c.createGain(), wet = c.createGain();
  const delay = c.createDelay(2), fb = c.createGain(), lp = c.createBiquadFilter(), dw = c.createGain();
  rv.buffer = reverbIR(c); wet.gain.value = .32; rvIn.connect(rv).connect(wet).connect(out);
  fb.gain.value = .22; lp.type = 'lowpass'; lp.frequency.value = 1800; dw.gain.value = .12;
  lead.connect(out); lead.connect(rvIn); lead.connect(delay); delay.connect(lp).connect(fb).connect(delay); delay.connect(dw).connect(out);
  soft.connect(out); soft.connect(rvIn);
  return { dry: out, lead, soft, delay }; }
const PLAY = { flute, lute, harp };
function playEv(c, bus, e, t, sd, song) { const d = e.d * sd;
  switch (e.k) {
    case 'lead': PLAY[song.lead](c, bus.lead, hz(e.m), t, d * .95, song.leadV); break;
    case 'bass': bass(c, bus.dry, hz(e.m), t, d, song.bassV ?? .22); break;
    case 'arp': PLAY[song.arpT || 'harp'](c, bus.lead, hz(e.m), t + (e.st || 0), d * .9, song.arpV ?? .05); break;
    case 'pad': strings(c, bus.soft, hz(e.m), t, d, song.padV ?? .025); break;
    case 'k': drum(c, bus.soft, t); break;
    case 's': noise(c, bus.soft, t, .12, .035, 'bandpass', 2500); break;   // miotełka
    case 'h': noise(c, bus.soft, t, .05, .014, 'bandpass', 5000); break;   // grzechotka
  } }

// ---------- ODTWARZANIE (planowanie z wyprzedzeniem) ----------
const LOOPS = 2, GAP = 3;   // każdy utwór 2 razy, potem 3 s ciszy
let AC = null, OUT = null, BUS = null, st = null, timer = null, si = 0;
function startSong(t0) { const song = SONGS[si], sd = 60 / song.bpm / 2; BUS.delay.delayTime.setValueAtTime(sd * 3, Math.max(t0, AC.currentTime)); st = { song, sd, ...build(song), i: 0, loop: 0, t0 }; }
function tick() {
  if (!st) return; const now = AC.currentTime, ahead = now + (document.hidden ? 1.6 : .35);   // ukryte okno: przeglądarka rzadziej woła timer – planujemy dalej
  for (let guard = 0; guard < 2000; guard++) {
    if (st.i >= st.ev.length) { st.loop++; st.i = 0; st.t0 += st.len * st.sd;
      if (st.loop >= LOOPS) { si = (si + 1) % SONGS.length; startSong(st.t0 + GAP); } continue; }
    const e = st.ev[st.i], t = st.t0 + e.s * st.sd; if (t > ahead) break;
    if (MV > 0 && t >= now - .02) playEv(AC, BUS, e, t, st.sd, st.song); st.i++;   // spóźnione nuty (np. po uśpieniu okna) pomijamy
  } }
// start przy pierwszej interakcji gracza (przeglądarka / Electron nie pozwala grać dźwięku przed kliknięciem)
export function startMusic() {
  const go = () => { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); OUT = AC.createGain(); OUT.gain.value = MV * LEVEL; OUT.connect(AC.destination); BUS = makeBus(AC, OUT); }
    if (AC.state === 'suspended') AC.resume();
    if (!timer) { startSong(AC.currentTime + .5); timer = setInterval(tick, 100); }
    if (AC.state === 'running') ['pointerdown', 'keydown'].forEach(n => removeEventListener(n, go, true)); };
  ['pointerdown', 'keydown'].forEach(n => addEventListener(n, go, true));
}
// PODGLĄD / TESTY: jeden przebieg utworu i (0–4) wyrenderowany offline → AudioBuffer (stereo)
export function renderSong(i, sr = 22050) { const song = SONGS[i], sd = 60 / song.bpm / 2, b = build(song), c = new OfflineAudioContext(2, Math.ceil((b.len * sd + 3) * sr), sr);
  const out = c.createGain(); out.connect(c.destination); const bus = makeBus(c, out); bus.delay.delayTime.value = sd * 3;
  b.ev.forEach(e => playEv(c, bus, e, .1 + e.s * sd, sd, song)); return c.startRendering(); }
