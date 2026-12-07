// ===== ANIMACJE UMIEJĘTNOŚCI I DŹWIĘK W WALCE =====
// Ruch bohatera (Web Animations API), efekty (cięcia, iskry, fale, ikony) i dźwięki generowane w przeglądarce (Web Audio, bez plików).
// playSkill(nazwa, fp, fm) uruchamia animację i zwraca czasy (ms, już z tempem walki): hits = chwile trafień, end = koniec animacji.
// Rdzeń walki (ui.js, fightGen) czeka do chwili trafienia i dopiero wtedy liczy obrażenia – liczba pojawia się razem z uderzeniem.
// Tempo animacji stałe (AUTO przyspiesza tylko pauzy między ruchami). Głośność: Settings → Sound volume (localStorage 'arena_vol', 0–100).
const A = 'assets/';

// ---------- GŁOŚNOŚĆ ----------
let VOL = 0.7;
try { const v = localStorage.getItem('arena_vol'); if (v !== null && v !== '' && !isNaN(+v)) VOL = Math.max(0, Math.min(1, +v / 100)); } catch (e) {}
export const getVol = () => Math.round(VOL * 100);
export function setVol(p) { VOL = Math.max(0, Math.min(100, +p || 0)) / 100; try { localStorage.setItem('arena_vol', Math.round(VOL * 100)); } catch (e) {} if (MG) MG.gain.value = VOL; }

// ---------- DŹWIĘK (Web Audio) ----------
let AC = null, MG = null;   // MG = główna głośność (wszystkie dźwięki przechodzą przez nią)
const ac = () => { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); MG = AC.createGain(); MG.gain.value = VOL; MG.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; };
const on = () => VOL > 0;
// ROZGRZANIE DŹWIĘKU: AudioContext tworzony przy pierwszym kliknięciu w grze (tworzenie trwa ok. 60 ms – wcześniej robił to pierwszy cios w walce i dawał zacięcie)
addEventListener('pointerdown', () => { try { if (on()) ac(); } catch (e) {} }, { once: true, capture: true });
// LOSOWA WYSOKOŚĆ: każde odtworzenie dźwięku (SFX.*) losuje mnożnik częstotliwości ±12% – ciosy nie brzmią identycznie (głośność stała)
let PR = 1;
const noise = (c, dur) => { const b = c.createBuffer(1, Math.max(1, c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; };
const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); };
const tone = (type, f0, f1, dur, vol, at = 0, filt) => { if (!on()) return; const c = ac(), t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0 * PR, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1 * PR, t + dur); env(g, t, .01, vol, dur);
  let n = o; if (filt) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; o.connect(f); n = f; } n.connect(g).connect(MG); o.start(t); o.stop(t + dur + .05); };
const hiss = (dur, vol, f0, f1, type = 'bandpass', q = 1.2, at = 0) => { if (!on()) return; const c = ac(), t = c.currentTime + at, n = noise(c, dur), f = c.createBiquadFilter(), g = c.createGain();
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0 * PR, t); f.frequency.exponentialRampToValueAtTime(f1 * PR, t + dur); env(g, t, dur * .35, vol, dur); n.connect(f).connect(g).connect(MG); n.start(t); n.stop(t + dur); };
// ryk wojownika: piła z vibrato i opadającą wysokością + szum gardła (Battlecry)
const roar = (at, dur) => { if (!on()) return; const c = ac(), t = c.currentTime + at, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(150 * PR, t); o.frequency.linearRampToValueAtTime(190 * PR, t + dur * .3); o.frequency.exponentialRampToValueAtTime(110 * PR, t + dur);
  lfo.frequency.value = 28; lg.gain.value = 9; lfo.connect(lg).connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 800; f.Q.value = 1.5;
  env(g, t, .05, .45, dur); o.connect(f).connect(g).connect(MG); o.start(t); lfo.start(t); o.stop(t + dur + .05); lfo.stop(t + dur + .05);
  hiss(dur, .25, 1200, 600, 'bandpass', 2, at); };
export const SFX = {
  whoosh: (v = .35, d = .22) => hiss(d, v, 400, 3200),
  swish: () => hiss(.12, .25, 900, 4000),
  hit: () => { tone('triangle', 220, 90, .15, .5); hiss(.07, .3, 2000, 3000, 'highpass') },
  heavy: () => { tone('triangle', 140, 45, .3, .9); hiss(.09, .5, 1500, 2500, 'highpass') },
  thud: () => { tone('sine', 110, 50, .16, .9); tone('square', 70, 40, .08, .25, 0, 400) },
  crit: () => { tone('triangle', 160, 40, .35, 1); hiss(.12, .6, 1200, 4000, 'highpass'); tone('sine', 1400, 900, .25, .15, .02) },
  horn: () => { tone('sawtooth', 110, 0, .7, .22, 0, 900); tone('sawtooth', 165, 0, .7, .16, .05, 900); tone('sawtooth', 220, 0, .5, .1, .25, 1200) },
  // Battlecry: dwa uderzenia bębna wojennego + ryk + niski róg (kwinta)
  cry: () => { tone('sine', 90, 40, .25, 1); hiss(.08, .4, 300, 150, 'lowpass', .7); tone('sine', 90, 40, .25, 1, .18); hiss(.08, .4, 300, 150, 'lowpass', .7, .18);
    roar(.32, .7); tone('sawtooth', 73, 0, .9, .22, .3, 700); tone('sawtooth', 110, 0, .9, .18, .3, 700); tone('sawtooth', 146, 0, .7, .1, .45, 900) },
  rally: () => { tone('triangle', 523, 0, .18, .3); tone('triangle', 659, 0, .18, .3, .12); tone('triangle', 784, 0, .3, .3, .24) },
  charge: () => { tone('sawtooth', 55, 110, .5, .25, 0, 500); hiss(.5, .2, 200, 900, 'bandpass', 2) },
  slam: () => { tone('sine', 70, 28, .7, 1); hiss(.6, .5, 300, 80, 'lowpass', .7) },
  drip: () => tone('sine', 900, 380, .09, .25),
  heal: () => { tone('sine', 880, 0, .25, .2); tone('sine', 1320, 0, .3, .15, .08) },
  mark: () => { tone('sine', 300, 600, .25, .3); tone('sine', 450, 900, .25, .2, .05) },
  chain: () => { for (let k = 0; k < 4; k++) tone('square', 1800 - k * 200, 900, .05, .12, k * .05, 3000) },
  rageUp: () => tone('square', 330, 660, .12, .12, 0, 1500),
  exec: () => { tone('sine', 55, 30, .8, 1); tone('sine', 1250, 1150, .9, .18, .05); hiss(.2, .5, 2500, 600, 'bandpass', .8) },
  stun: () => { for (let k = 0; k < 3; k++) tone('sine', 1500 + k * 300, 0, .12, .12, k * .08) }
};
// każdy dźwięk z SFX dostaje własną losową wysokość (wszystkie warstwy jednego dźwięku – ten sam mnożnik, więc brzmi spójnie)
// wyjątek: róg / okrzyk / fanfara buffów (Call to Arms, Battlecry, Rally) brzmią zawsze tak samo – bez losowej wysokości
const FIXED_PITCH = ['horn', 'cry', 'rally'];
for (const key of Object.keys(SFX).filter(k => !FIXED_PITCH.includes(k))) { const f = SFX[key]; SFX[key] = (...a) => { PR = 1 + (Math.random() - .5) * .24; try { f(...a); } finally { PR = 1; } }; }
// ---------- DŹWIĘKI TRAFIEŃ – STYL RETRO (8-bit) ----------
// Grane przez rdzeń walki w chwili trafienia, bo dopiero wtedy wiadomo, czy był krytyk. Animacje grają tylko świsty i efekty (krople, ogłuszenie, znaki).
// pseudo-8-bitowy szum: krótkie prostokąty o losowej wysokości co 12 ms
const crunch = (dur, v, at = 0) => { for (let i = 0; i < dur / .012; i++) tone('square', 200 + Math.random() * 2200, 0, .012, v * (1 - i * .012 / dur), at + i * .012, 4000); };
// cios: spadający prostokąt + chrupiący szum; w = ciężar 0–1 (dłużej i niżej); krytyk: krótki „power-up” (dwa wysokie dźwięki) + niski bas
const retroHit = (w, crit) => { tone('square', 520 - w * 200, 90 - w * 30, .1 + w * .1, .34, 0, 3000); crunch(.06 + w * .08, .24);
  if (crit) { tone('square', 880, 0, .06, .16, .02, 4000); tone('square', 1175, 0, .08, .14, .07, 4000); tone('square', 110, 55, .3, .2, 0, 1200); } };
// ciężar ciosu i dodatek wg umiejętności (nazwa jak w grze; Death Sentence i zwykły atak = 'Attack')
const HIT_W = { 'Attack': .1, 'Heavy Slash': .55, 'Cruel Blow': .6, 'Siphoning Strike': .55, 'Pommel Strike': .3, 'Marking Strike': .3, 'Crippling Strike': .3,
  'Decapitate': .85, 'Final Verdict': .85, "Executioner's Reach": .85, 'Bladestorm': .35, 'Skullsplitter': 1, 'Earthshaker': .9 };
const EXEC = ['Decapitate', 'Final Verdict', "Executioner's Reach"];   // egzekucje: dodatkowe długie dudnienie
const rndPitch = f => { PR = 1 + (Math.random() - .5) * .24; try { f(); } catch (e) {} finally { PR = 1; } };   // losowa wysokość ±12% (głośność stała)
export function hitSnd(name, crit) { rndPitch(() => { retroHit(HIT_W[name] ?? .3, crit); if (EXEC.includes(name)) tone('sine', 50, 28, .7, .8); }); }
// otrzymane obrażenia (wróg trafia Ciebie): retro „ouch” – spadający dźwięk; krytyk: dłuższy, niższy + basowe uderzenie
export function hurtSnd(crit) { rndPitch(() => { tone('square', 660, 165, .18, .28, 0, 3000); crunch(.05, .17);
  if (crit) { tone('square', 990, 110, .32, .25, .05, 3000); tone('square', 82, 41, .35, .28, 0, 1000); } }); }
// OBRAŻENIA BOHATERA – feedback: czerwony błysk sylwetki i odrzut w lewo (od wroga); krytyk wroga – mocniejszy odrzut, dłuższy błysk i drgnięcie areny
// BAZOWY FILTR sprite'a (np. cień z CSS) BEZ trwających animacji: getComputedStyle oddaje też chwilowy kolor z animacji
// (czerwony błysk obrażeń, biały błysk trafienia) – poświata Call to Arms trzymała wtedy różowy kolor do końca. Czysta kopia elementu nie ma animacji.
function baseFilter(el) { const c = el.cloneNode(false); c.style.cssText += ';position:absolute;visibility:hidden;pointer-events:none'; el.parentNode.appendChild(c);
  const f = getComputedStyle(c).filter; c.remove(); return f && f !== 'none' ? f : ''; }
export function hurtFx(fp, crit) {
  if (!fp || !fp.offsetParent) return; const im = fp.querySelector('img'), s = (im || fp).getBoundingClientRect().width / 224 || 1;
  fp.animate([{ transform: 'none' }, { transform: `translateX(${-(crit ? 30 : 18) * s}px)`, offset: .25 }, { transform: 'none' }], { duration: crit ? 420 : 340, easing: 'ease-out' });
  if (im) im.animate([{ filter: 'brightness(1.8) sepia(1) hue-rotate(-40deg) saturate(4)' }, { filter: 'brightness(1.8) sepia(1) hue-rotate(-40deg) saturate(4)', offset: .5 }, { filter: baseFilter(im) || 'none' }], { duration: crit ? 260 : 170, easing: 'steps(2)' });
  if (crit) { const a = fp.closest('.arena'); if (a) a.animate([0, 1, 2, 3, 4].map(i => ({ transform: i === 4 ? 'none' : `translate(${(i % 2 ? -1 : 1) * 6 * (1 - i / 4)}px,${(i % 2 ? 1 : -1) * 2}px)` })), { duration: 240, easing: 'steps(5)' }); }
}
// ---------- TRAFIENIE BOHATERA (bez dźwięku – dźwięk ciosu gra hitSnd) ----------
// Biały błysk wroga + ZAMROŻENIE KLATKI (hit-stop): animacje w oknie walki stają na chwilę w pozie uderzenia.
// Krytyk: dłuższy stop, łuk cięcia, złote iskry, lekkie przybliżenie areny i wstrząs. Zwraca długość stopu w ms (rdzeń walki dolicza ją do animacji).
export const HIT_STOP = 0, CRIT_STOP = 150;   // zwykłe ciosy i umiejętności bez zamrożenia (wyglądało jak lag), tylko krytyk
export function impactFx(fp, fm, crit) {
  if (!fm || !fm.offsetParent) return 0;
  const im = sprite(fm), base = baseFilter(im), W = 'brightness(0) invert(1)';
  im.animate([{ filter: `${W} ${base}` }, { filter: `${W} ${base}`, offset: .55 }, { filter: base || 'none' }], { duration: 130 });   // biały błysk (trzyma się podczas stopu)
  const ar = fm.closest('.arena') || fm.parentElement, box = fm.closest('#fightbox') || ar, stop = crit ? CRIT_STOP : HIT_STOP;
  if (crit) { const c = ctr(fm), k = { s: c.w / 224, fm, T: 1 };
    slash(k, { color: '#fffbe8', glow: '#ffd24a', size: 260, thick: 18, dur: 260 }); sparks(k, '#ffd24a', 16, 2, 90); }
  // pauza wszystkich animacji okna walki i warstwy efektów (bez liczb obrażeń – te lecą dalej)
  const L = layer(), frozen = !stop ? [] : document.getAnimations().filter(a => { const t = a.effect && a.effect.target;
    return t && t.nodeType === 1 && a.playState === 'running' && !t.classList.contains('dmgnum') && (box.contains(t) || L.contains(t)); });
  frozen.forEach(a => a.pause());
  setTimeout(() => frozen.forEach(a => { if (a.playState === 'paused') a.play(); }), stop);
  if (crit && ar) {   // wstrząs + przybliżenie (dodawane do transformacji areny, grają podczas stopu)
    const r = ar.getBoundingClientRect(), c = ctr(fm); ar.style.transformOrigin = `${c.x - r.left}px ${c.y - r.top}px`;
    ar.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)', offset: .15 }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out', composite: 'add' });
    ar.animate([0, 1, 2, 3, 4, 5, 6].map(i => ({ transform: i === 6 ? 'none' : `translate(${(i % 2 ? -1 : 1) * 9 * (1 - i / 6)}px,${((i % 3) - 1) * 4.5 * (1 - i / 6)}px)` })), { duration: 320, easing: 'steps(7)', composite: 'add' });
  }
  return stop;
}
// ---------- ŚMIERĆ PRZECIWNIKA („Dusza”, bez dźwięku) ----------
// Wróg robi się jasną sylwetką z poświatą, unosi się, wydłuża i rozpływa w górę razem z iskierkami (ok. 1,3 s).
// Animacje na samym #fm (nie na obrazku) – przebudowa obrazka przy odświeżeniu ekranu ich nie przerywa. Po animacji wroga ukrywa klasa .dead (ui.js).
export function deathFx(fm) {
  if (!fm || !fm.offsetParent) return;
  const c = ctr(fm), s = c.w / 224, W = 'brightness(0) invert(1)', O = '50% 100%';
  // BEZ ZACIĘĆ: biały kolor z poświatą ustawiany RAZ (filtr z rozmytym cieniem animowany co klatkę liczy się na głównym wątku,
  // więc każde przerysowanie ekranu wyniku w trakcie śmierci dawało lag); animowane są tylko transform i opacity – te liczy kompozytor
  fm.style.filter = `${W} drop-shadow(0 0 14px #ffe08a)`; fm.style.willChange = 'transform, opacity';
  const mv = fm.animate([{ transform: 'none', opacity: 1, transformOrigin: O }, { transform: 'none', opacity: 1, offset: .25, transformOrigin: O },
    { transform: `translateY(${-30 * s}px) scale(.9,1.1)`, opacity: .9, offset: .55, transformOrigin: O }, { transform: `translateY(${-90 * s}px) scale(.2,1.5)`, opacity: 0, transformOrigin: O }], { duration: 1300, easing: 'ease-in' });
  const clr = () => { fm.style.filter = ''; fm.style.willChange = ''; }; mv.finished.then(clr, clr);   // po animacji (albo jej przerwaniu) filtr znika – wróg w następnej walce wygląda normalnie
  for (let i = 0; i < 6; i++) setTimeout(() => { for (let j = 0; j < 6; j++) {   // iskierki lecące w górę
    const col = ['#fff', '#ffe08a', '#fff3c0'][j % 3], d = add(`left:${c.x + (Math.random() - .5) * 120 * s}px;top:${c.y - i * 14 * s + (Math.random() - .5) * 120 * s}px;width:4px;height:4px;background:${col};box-shadow:0 0 4px #ffe08a`);
    d.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${-(60 + Math.random() * 60) * s}px)`, opacity: 0 }], { duration: 900 + Math.random() * 400, easing: 'ease-out' }).finished.then(() => d.remove()); } }, 330 + i * 120);
}
// DŹWIĘK POKONANIA PRZECIWNIKA (wariant A „Soft poof” z mockups/defeat_sounds.html) – zgrany z animacją deathFx (1,3 s):
// 0 s (biały błysk) – cichy podmuch i niski „blip”; od 0,33 s (dusza się unosi) – narastający, przytłumiony szum jak dym,
// najgłośniej ok. 1,08 s (dusza najszybciej odlatuje), cisza dokładnie przy 1,3 s (dusza znika). Wysokość zawsze ta sama.
export function deathSnd() { if (!on()) return; try { hiss(.18, .18, 1600, 500, 'lowpass', .8); tone('sine', 360, 200, .15, .1, 0);
  const c = ac(), t = c.currentTime + .33, d = 1.3 - .33, n = noise(c, d), f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'lowpass'; f.Q.value = .7; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1400, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .75); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  n.connect(f).connect(g).connect(MG); n.start(t); n.stop(t + d); } catch (e) {} }
// ---------- PISANIE (pole Character name): Soft tick – ciche kliknięcie; osobno litera, spacja, Backspace i Enter ----------
// krótki atak (3 ms) zamiast zwykłego 10 ms – inaczej kliknięcie się rozmywa; wysokość losowa ±8%
const tick = (type, f0, f1, dur, v, at = 0) => { const c = ac(), t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0 * PR, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1 * PR, t + dur); env(g, t, .003, v, dur); o.connect(g).connect(MG); o.start(t); o.stop(t + dur + .05); };
const tickN = (dur, v, f0, f1) => { const c = ac(), t = c.currentTime, n = noise(c, dur), f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(f0 * PR, t); f.frequency.exponentialRampToValueAtTime(f1 * PR, t + dur); env(g, t, Math.max(.001, dur * .05), v, dur); n.connect(f).connect(g).connect(MG); n.start(t); n.stop(t + dur); };
export function typeSnd(kind) { if (!on()) return; try { PR = 1 + (Math.random() - .5) * .16;
  if (kind === 'key') { tickN(.018, .35, 3500, 3000); tick('sine', 1800, 1200, .02, .08); }
  else if (kind === 'space') tickN(.025, .35, 2200, 1800);
  else if (kind === 'del') { tickN(.02, .3, 2000, 2600); tick('sine', 900, 1300, .03, .07); }
  else if (kind === 'enter') { woodTok(600, .14); wTone('sine', 784, 0, .35, .1, .03, .35); wTone('sine', 784 * 3.1, 0, .07, .023, .03, .21); }   // Enter: drewniane „tok” + nuta kalimby (zestaw Wood, 2026-12-05)
} catch (e) {} finally { PR = 1; } }
// ---------- PRZYCISKI: główny czerwony / zamknięcie X / zablokowany – Soft click; zwykły i zakładka menu – drewniane „tok” (zestaw Wood) ----------
const tickF = (type, f0, f1, dur, v, filt) => { const c = ac(), t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0 * PR, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1 * PR, t + dur); env(g, t, .003, v, dur);
  let n = o; if (filt) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; o.connect(f); n = f; } n.connect(g).connect(MG); o.start(t); o.stop(t + dur + .05); };
export function btnSnd(kind) { if (!on()) return; try { PR = 1 + (Math.random() - .5) * .12;   // wysokość losowa ±6%
  if (kind === 'main') { tickN(.02, .45, 2600, 2000); tickF('sine', 700, 450, .05, .16); }
  else if (kind === 'tab') woodTok(760, .14);   // zakładka menu / ikona doku: ciche drewniane „tok” (zestaw Wood, 2026-12-05)
  else if (kind === 'close') { tickN(.02, .35, 2400, 3200); tickF('sine', 600, 900, .04, .08); }
  else if (kind === 'locked') tickF('square', 140, 120, .08, .1, 900);
  else woodTok(520, .22);   // zwykły przycisk: drewniane „tok” (zestaw Wood, 2026-12-05)
} catch (e) {} finally { PR = 1; } }
// NAJECHANIE NA PRZYCISK MENU (ekran startowy) – wariant A „Soft tick” z mockups/hover_sounds.html: bardzo ciche, suche „tyk”,
// lżejsze niż kliknięcie (btnSnd); wysokość losowa ±4%, żeby szybkie przesuwanie myszką nie brzmiało jak seria;
// limit: najwyżej jeden dźwięk na 40 ms (bardzo szybkie przejechanie przez kilka przycisków nie robi „karabinu”)
let hoverAt = 0;
export function hoverSnd() { if (!on()) return; const now = performance.now(); if (now - hoverAt < 40) return; hoverAt = now; try { PR = 1 + (Math.random() - .5) * .08; tickN(.012, .18, 3600, 3200); tick('sine', 1500, 1300, .015, .04); } catch (e) {} finally { PR = 1; } }
// ---------- TRENING UMIEJĘTNOŚCI: gotowa do awansu / awans ----------
// GŁOS ZWIERZĘCIA (umiejętności przeciwników): piła z drżeniem wysokości (jitter) → chropowatość (AM, prostokąt 20–70 Hz) → filtry formantów (samogłoska)
// pts = krzywa wysokości [[0–1, Hz]...]; fm = formanty [[Hz, Q, głośność]...]; sub = podton oktawę niżej (dudnienie); breath = szum oddechu
function beastVoice({ pts, dur, v = .5, at = 0, fm, rough = .5, roughHz = 40, jit = 0, breath = .2, sub = 0, atk = .03 }) {
  if (!on()) return; const c = ac(), t = c.currentTime + at, out = c.createGain(), am = c.createGain(), mix = c.createGain();
  env(out, t, atk, v, dur);
  const osc = (mul, g) => { const o = c.createOscillator(), og = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(pts[0][1] * mul * PR, t);
    pts.slice(1).forEach(([k, hz]) => o.frequency.exponentialRampToValueAtTime(hz * mul * PR, t + k * dur));
    if (jit) { const n = noise(c, dur + .1), lp = c.createBiquadFilter(), jg = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 18; jg.gain.value = jit * mul * 6; n.connect(lp).connect(jg).connect(o.frequency); n.start(t); n.stop(t + dur + .1); }
    og.gain.value = g; o.connect(og).connect(mix); o.start(t); o.stop(t + dur + .05); };
  osc(1, 1); if (sub) osc(.5, sub);
  if (breath) { const n = noise(c, dur), hp = c.createBiquadFilter(), bg = c.createGain(); hp.type = 'highpass'; hp.frequency.value = 600; bg.gain.value = breath; n.connect(hp).connect(bg).connect(mix); n.start(t); n.stop(t + dur); }
  am.gain.value = 1 - rough / 2; const l = c.createOscillator(), lg = c.createGain(); l.type = 'square'; l.frequency.value = roughHz; lg.gain.value = rough / 2; l.connect(lg).connect(am.gain); l.start(t); l.stop(t + dur + .05);
  mix.connect(am);
  fm.forEach(([hz, q, g]) => { const f = c.createBiquadFilter(), fg = c.createGain(); f.type = 'bandpass'; f.frequency.value = hz * PR; f.Q.value = q; fg.gain.value = g; am.connect(f).connect(fg).connect(out); });
  out.connect(MG);
}
// DREAD HOWL (Boar): głuche uderzenie + niskie, ciężkie warczenie z dudnieniem (makieta mockups/dread_howl_sounds.html, wariant E5); losowa wysokość ±12%
export function dreadHowlSnd() { rndPitch(() => { tone('sine', 55, 30, .35, .45);
  beastVoice({ pts: [[0, 55], [.5, 64], [1, 48]], dur: 1.2, v: .8, fm: [[320, 3, 1.5], [800, 4, .8], [2200, 6, .2]], rough: .95, roughHz: 22, jit: 6, breath: .45, sub: 1.2, atk: .25 }); }); }
// GOTOWA DO AWANSU (pasek treningu pełny; zestaw Muted z mockups/ui_sounds_calm.html, 2026-12-05 – wcześniej retro „ding-ding”):
// 2 ciepłe, stłumione tony w górę (E-B) z pogłosem, ok. 0,5 s; wysokość losowa ±3%
export function readySnd() { if (!on()) return; PR = 1 + (Math.random() - .5) * .06; try { wTone('triangle', 659, 0, .35, .1, 0, .4, 1800, .01); wTone('triangle', 988, 0, .45, .08, .09, .4, 1800, .01); } catch (e) {} finally { PR = 1; } }
// AWANS UMIEJĘTNOŚCI (2026-12-05, wcześniej retro fanfara): mniejsza wersja kalimby z awansu postaci – 2 nuty w górę (G-C), ten sam pogłos, ok. 0,5 s
// (softTone i pogłos są niżej – funkcja woła je dopiero po załadowaniu modułu)
export function levelUpSnd() { try { [[784, 0], [1047, .09]].forEach(([f, at]) => { softTone(f, .45, .15, at, .35); softTone(f * 3.1, .07, .035, at, .2); }); } catch (e) {} }
// POGŁOS (echo sali): splot z zanikającym szumem ok. 1,6 s, tworzony raz przy pierwszym użyciu; wysyłka przez RV (idzie do MG, więc słucha Sound volume)
let RV = null;
const rv = () => { if (RV) return RV; const c = ac(), len = c.sampleRate * 1.6, b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  const cv = c.createConvolver(); cv.buffer = b; RV = c.createGain(); RV.gain.value = .35; RV.connect(cv).connect(MG); return RV; };
// ton z częścią sygnału w pogłos (wet 0–1): f0 → f1 (0 = stała wysokość), filtr dolnoprzepustowy filt (0 = bez), atak atk; wysokość × PR (losowa, gdy ustawiona)
const wTone = (type, f0, f1, dur, vol, at = 0, wet = 0, filt = 0, atk = .002) => { if (!on()) return; const c = ac(), t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0 * PR, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1 * PR, t + dur); env(g, t, atk, vol, dur);
  let n = o; if (filt) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; o.connect(f); n = f; }
  n.connect(g).connect(MG); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(rv()); } o.start(t); o.stop(t + dur + .05); };
// miękki ton (sinus, atak 2 ms) – kalimba w awansach
const softTone = (f, dur, vol, at, wet) => wTone('sine', f, 0, dur, vol, at, wet);
// DREWNIANE „TOK” (zestaw Wood z mockups/ui_sounds_calm.html): sinus z szybkim spadkiem wysokości + bardzo krótki stłumiony szum (pudło)
const woodTok = (f, v, at = 0) => { if (!on()) return; wTone('sine', f * 1.5, f, .05, v, at);
  const c = ac(), t = c.currentTime + at, n = noise(c, .012), fl = c.createBiquadFilter(), g = c.createGain();
  fl.type = 'bandpass'; fl.Q.value = 3; fl.frequency.setValueAtTime(f * 3 * PR, t); fl.frequency.exponentialRampToValueAtTime(f * 2.5 * PR, t + .012); env(g, t, .001, v * 1.2, .012);
  n.connect(fl).connect(g).connect(MG); n.start(t); n.stop(t + .012); };
// AWANS POSTACI (wariant S „Kalimba” z mockups/levelup_sounds3.html, 2026-12-05; wcześniej C „War horn”): 3 drewniane nuty kalimby w górę (C-E-G)
// z cichym alikwotem „drewna” i wysokie C na końcu, delikatny pogłos (ok. 0,7 s); spokojny, nie pikselowy; wysokość zawsze ta sama
export function charLvlSnd() { try { [[523, 0], [659, .09], [784, .18]].forEach(([f, at]) => { softTone(f, .5, .16, at, .35); softTone(f * 3.1, .08, .04, at, .2); });
  softTone(1047, .6, .08, .27, .4); } catch (e) {} }
// połysk elementu: złota poświata + jasny pas przesuwający się w poprzek; big – do tego napis (np. „Lvl 3!”) i iskry
export function shineFx(el, big, label) {
  if (!el || !el.offsetParent) return; const r = el.getBoundingClientRect();
  el.animate([{ boxShadow: '0 0 0 0 #ffd24a00' }, { boxShadow: `0 0 0 2px #ffd24a, 0 0 ${big ? 22 : 12}px #ffd24a`, offset: .25 }, { boxShadow: '0 0 0 0 #ffd24a00' }], { duration: big ? 1100 : 700, easing: 'ease-out' });
  const band = add(`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;overflow:hidden;border-radius:4px`, '<i style="position:absolute;top:0;bottom:0;width:40%;left:-45%;background:linear-gradient(90deg,transparent,#fff8,transparent)"></i>');
  band.firstChild.animate([{ left: '-45%' }, { left: '110%' }], { duration: big ? 700 : 500, easing: 'ease-out' }).finished.then(() => band.remove());
  if (!big) return;
  if (label) { const t = add(`left:${r.left + r.width / 2}px;top:${r.top - 6}px;color:#ffd24a;font-weight:700;font-size:22px;white-space:nowrap;text-shadow:0 2px 0 #000,0 0 4px #000,1px 0 0 #000,-1px 0 0 #000`, label);
    t.animate([{ transform: 'translate(-50%,6px) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-8px) scale(1.25)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-14px) scale(1)', opacity: 1, offset: .6 }, { transform: 'translate(-50%,-40px)', opacity: 0 }], { duration: 1400, easing: 'ease-out' }).finished.then(() => t.remove()); }
  for (let i = 0; i < 12; i++) { const s = add(`left:${r.left + Math.random() * r.width}px;top:${r.top + r.height / 2}px;width:6px;height:6px;background:#ffe08a;box-shadow:0 0 6px #ffd24a`);
    s.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.random() * 40 - 20}px,${-30 - Math.random() * 40}px)`, opacity: 0 }], { duration: 600 + Math.random() * 400, easing: 'ease-out' }).finished.then(() => s.remove()); }
}
// zwykły atak (też próbny dźwięk suwaka głośności w Settings)
export function attackSnd(crit) { hitSnd('Attack', crit); }

// ---------- WARSTWA EFEKTÓW ----------
const layer = () => { let l = document.getElementById('sfx-layer'); if (!l) { l = document.createElement('div'); l.id = 'sfx-layer'; l.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:69;overflow:hidden'; document.body.appendChild(l); } return l; };
const add = (css, html = '') => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;pointer-events:none;' + css; d.innerHTML = html; layer().appendChild(d); return d; };
const sprite = f => (f && (f.querySelector('img, .ic') || f)) || null;
const ctr = el => { const r = sprite(el).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };

// ---------- ODTWARZANIE ----------
// Każda umiejętność: funkcja (k) planująca efekty w czasie; zwraca { hits: [ms], end: ms } w czasie bazowym (tempo 1).
// k.at(ms, fn) – zaplanuj; k.X – odległość skoku do wroga; k.s – skala (sprite 224 px = 1).
// o.gain = ile Rage daje umiejętność (napis „+25 Rage” przy Pommel Strike)
const ANIM_SLOW = 1.2;   // wszystkie animacje (także zwykły atak i Call to Arms) 20% wolniej
const ATTACK_MS = 380;   // długość animacji zwykłego ataku ('Attack' poniżej) – wzorzec tempa dla wszystkich umiejętności
export function playSkill(name, fp, fm, o = {}) {
  const run = SK[name]; if (!run || !fp || !fm || !fp.offsetParent || !fm.offsetParent) return null;
  // animacje zawsze w pełnym tempie (także w AUTO – przyspieszone były nieczytelne); AUTO skraca tylko pauzy między ruchami
  // TEMPO: każda animacja (także buffy Call to Arms / Battlecry / Rally) trwa tyle co zwykły atak (ATTACK_MS).
  // Długość animacji znamy dopiero po run(k), więc: run startuje w tempie 1, opóźnione kroki (k.at) czekają w kolejce,
  // a po run ustawiamy k.T i przyspieszamy animacje, które run już uruchomił (playbackRate).
  const hc = ctr(fp), fc = ctr(fm), s = hc.w / 224, queue = [];
  const k = { T: 1, s, fp, fm, o, X: Math.max(40, fc.x - hc.x - 136 * s), home: hc, arena: fp.closest('.arena') || fp.parentElement, box: fp.closest('#fightbox') || fp.closest('.arena'),
    at: (ms, fn) => { const go = () => setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, ms * k.T); queue.push(go); } };
  const pre = new Set(document.getAnimations());
  let r; try { r = run(k); } catch (e) { console.error(e); return null; }
  const T = ANIM_SLOW * (r.end > 0 ? ATTACK_MS / r.end : 1) / (window.FIGHT_SPD || 1);   // także Call to Arms / Battlecry / Rally: tyle co zwykły atak (dawniej Call to Arms 1,5× wolniej)   // FIGHT_SPD: Settings → Fight speed (test)
  k.T = T; document.getAnimations().forEach(a => { if (!pre.has(a)) a.playbackRate = 1 / T; });
  const q = queue.splice(0); k.at = (ms, fn) => setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, ms * k.T); q.forEach(go => go());
  return { hits: r.hits.map(v => v * T), end: r.end * T, icon: (r.icon || 0) * T };   // icon = chwila pojawienia się ikony nad bohaterem (buffy) – wtedy gra pokazuje też ikonę buffa w rogu
}

// ruch bohatera: klatki [x, y, skalaX, skalaY, offset]; x/y w px (y skalowane), dur w ms (tempo 1)
const move = (k, frames, dur, easing = 'cubic-bezier(.3,0,.3,1)') => k.fp.animate(frames.map(f => ({ transform: `translate(${f[0]}px,${f[1] * k.s}px) scale(${f[2] || 1},${f[3] || 1})`, offset: f[4] })), { duration: dur * k.T, easing });
const shake = (k, p = 6, dur = 280) => k.arena && k.arena.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: i === 5 ? 'none' : `translate(${(i % 2 ? -1 : 1) * p * (1 - i / 5)}px,${(i % 3 - 1) * p / 2}px)` })), { duration: dur * k.T, easing: 'steps(6)' });
const knock = (k, d = 26) => k.fm.animate([{ transform: 'none' }, { transform: `translateX(${d * k.s}px)`, offset: .25 }, { transform: 'none' }], { duration: 360 * k.T, easing: 'ease-out' });
function slash(k, { color = '#fff8e0', glow = '#ffe08a', size = 220, from = -70, to = 80, dx = -10, dy = -10, dur = 260, thick = 14, flat = 1 } = {}) {
  const c = ctr(k.fm), S = size * k.s, d = add(`left:${c.x + dx * k.s - S / 2}px;top:${c.y + dy * k.s - S * flat / 2}px;width:${S}px;height:${S * flat}px`,
    `<i style="position:absolute;inset:0;border-radius:50%;border-top:${thick * k.s}px solid ${color};border-right:${thick * k.s / 2}px solid ${glow};filter:drop-shadow(0 0 6px ${glow})"></i>`);
  d.animate([{ opacity: 0, transform: `rotate(${from}deg) scale(.6)` }, { opacity: 1, offset: .25 }, { opacity: 0, transform: `rotate(${to}deg) scale(1.1)` }], { duration: dur * k.T, easing: 'ease-out' }).finished.then(() => d.remove()); }
function ring(k, el, color, size = 260, dur = 600, dy = 30, flat = .35, width = 6) {
  const c = ctr(el), S = size * k.s, d = add(`left:${c.x - S / 2}px;top:${c.y + dy * k.s - S * flat / 2}px;width:${S}px;height:${S * flat}px`, `<i style="position:absolute;inset:0;border-radius:50%;border:${width}px solid ${color};box-shadow:0 0 14px ${color}"></i>`);
  d.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: dur * k.T, easing: 'ease-out' }).finished.then(() => d.remove()); }
function sparks(k, color = '#ffe08a', n = 10, spread = 1.4, dist = 70) {
  const c = ctr(k.fm); for (let i = 0; i < n; i++) { const d = add(`left:${c.x - 20 * k.s}px;top:${c.y - 10 * k.s}px;width:8px;height:8px;background:${color};box-shadow:0 0 6px ${color}`);
    const a = Math.random() * Math.PI * spread - Math.PI * (spread / 2 + .5), r = dist * k.s * (.5 + Math.random());
    d.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px)`, opacity: 0 }], { duration: 380 * k.T, easing: 'ease-out' }).finished.then(() => d.remove()); } }
// napis nad postacią (np. „+25 Rage”) – bez nazw umiejętności pod liczbami obrażeń
function text(k, el, t, color, size = 22) { const c = ctr(el), d = add(`left:${c.x}px;top:${c.y - c.h * .75}px;transform:translateX(-50%);z-index:2;color:${color};font-weight:700;font-size:${size}px;white-space:nowrap;text-shadow:0 2px 0 #000,0 0 4px #000,1px 0 0 #000,-1px 0 0 #000`, t);
  d.animate([{ transform: 'translate(-50%,8px)', opacity: 0 }, { transform: 'translate(-50%,-6px)', opacity: 1, offset: .15 }, { opacity: 1, offset: .7 }, { transform: 'translate(-50%,-40px)', opacity: 0 }], { duration: 1100 * k.T, easing: 'ease-out' }).finished.then(() => d.remove()); }
// ikona efektu wyskakuje nad postacią (buff nad bohaterem, klątwa nad wrogiem)
function icon(k, el, src, hold = 900) { const c = ctr(el), S = 64, d = add(`left:${c.x - S / 2}px;top:${c.y - c.h * .5 - S - 26}px;width:${S}px;height:${S}px`, `<img src="${A}${src}.png" alt="" style="width:${S}px;height:${S}px;image-rendering:pixelated;display:block">`);
  d.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 1, offset: .2 }, { transform: 'scale(1)', offset: .35 }, { opacity: 1, offset: .8 }, { opacity: 0, transform: 'translateY(-16px)' }], { duration: hold * k.T }).finished.then(() => d.remove()); }
function aura(k, color, dur = 900) { const h = sprite(k.fp); if (!h || !h.animate) return; const base = baseFilter(h);
  h.animate([{ filter: base || 'none' }, { filter: `drop-shadow(0 0 10px ${color}) drop-shadow(0 0 22px ${color}) ${base}`, offset: .3 }, { filter: base || 'none' }], { duration: dur * k.T }); }
// Siphoning Strike: zielone cząstki lecą prosto od wroga do miejsca, gdzie bohater stoi na starcie
function drain(k) { const a = ctr(k.fm), b = k.home; for (let i = 0; i < 8; i++) { const oy = Math.random() * 60 - 30, d = add(`left:${a.x - 20 * k.s}px;top:${a.y - 20 * k.s + oy}px;width:8px;height:8px;background:#7fe08a;box-shadow:0 0 8px #7fe08a`);
    const dx = b.x - a.x + 20 * k.s, dy = b.y - a.y + 10 * k.s - oy;
    d.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 1, offset: .9 }, { transform: `translate(${dx}px,${dy}px) scale(.3)`, opacity: 0 }], { duration: (420 + i * 50) * k.T, easing: 'ease-in' }).finished.then(() => d.remove()); } }
function bleed(k, n = 5) { for (let i = 0; i < n; i++) k.at(i * 140, () => { const c = ctr(k.fm), d = add(`left:${c.x + (Math.random() * 80 - 40) * k.s}px;top:${c.y - 60 * k.s}px;width:8px;height:12px;background:#c8261b;box-shadow:0 0 4px #ff3b2b;border-radius:50% 50% 50% 50% / 60% 60% 40% 40%`);
    d.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${120 * k.s}px)`, opacity: 0 }], { duration: 600 * k.T, easing: 'ease-in' }).finished.then(() => d.remove()); SFX.drip(); }); }
function stunStars(k) { const c = ctr(k.fm); for (let i = 0; i < 3; i++) { const d = add(`left:${c.x}px;top:${c.y - c.h * .55}px;color:#ffe08a;font-size:26px;font-weight:700;text-shadow:0 2px 0 #000`, '★');
    d.animate(Array.from({ length: 9 }, (_, j) => { const a = (j / 8) * Math.PI * 2 + i * 2.1; return { transform: `translate(calc(-50% + ${Math.cos(a) * 50 * k.s}px),${Math.sin(a) * 14}px)`, opacity: j === 8 ? 0 : 1 }; }), { duration: 1300 * k.T }).finished.then(() => d.remove()); } SFX.stun(); }
function darken(k, dur = 700) { if (!k.box) return; const r = k.box.getBoundingClientRect(), d = add(`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:radial-gradient(ellipse at 65% 60%,transparent 20%,#000c 75%);z-index:-1`);
  d.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: dur * k.T }).finished.then(() => d.remove()); }
function shock(k) { const c = ctr(k.fm), x = c.x - 140 * k.s, y = c.y + c.h * .45, w = add(`left:${x}px;top:${y}px;width:40px;height:16px;border-radius:50%;border:6px solid #c9a06a;box-shadow:0 0 14px #c9a06a`);
  w.animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: `scale(${12 * k.s},2.2)`, opacity: 0 }], { duration: 600 * k.T, easing: 'ease-out' }).finished.then(() => w.remove());
  for (let i = 0; i < 14; i++) { const r = add(`left:${x + (Math.random() * 200 - 60) * k.s}px;top:${y}px;width:10px;height:10px;background:#6a5a44;border:2px solid #000`);
    r.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${Math.random() * 60 - 30}px,${-50 - Math.random() * 80}px)`, offset: .5 }, { transform: `translate(${Math.random() * 80 - 40}px,0)`, opacity: 0 }], { duration: 700 * k.T, easing: 'ease-out' }).finished.then(() => r.remove()); } }
// Skullsplitter: pionowa linia cięcia przez wroga i rozstąpienie się sprite'a na dwie połówki
function cleave(k) { const c = ctr(k.fm), d = add(`left:${c.x - 10 * k.s - 6}px;top:${c.y - c.h * .75}px;width:12px;height:${c.h * 1.35}px;background:linear-gradient(#fff0,#fff 20%,#ffd0c8 70%,#ff3b2b);box-shadow:0 0 14px #ff3b2b;transform-origin:50% 0`);
  d.animate([{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: .35 }, { transform: 'scaleY(1) scaleX(.3)', opacity: 0 }], { duration: 420 * k.T, easing: 'ease-out' }).finished.then(() => d.remove()); }
function splitFoe(k) { const b = k.fm.querySelector('img'); if (!b) return; const r = b.getBoundingClientRect(); b.style.visibility = 'hidden';
  const half = (clip, dx, rot) => { const h = b.cloneNode(); h.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;image-rendering:pixelated;visibility:visible;clip-path:${clip};filter:drop-shadow(0 6px 0 #0008)`; layer().appendChild(h);
    return h.animate([{ transform: 'none' }, { transform: `translate(${dx * k.s}px,6px) rotate(${rot}deg)`, offset: .25 }, { transform: `translate(${dx * k.s}px,6px) rotate(${rot}deg)`, offset: .6 }, { transform: 'none' }], { duration: 650 * k.T, easing: 'ease-out' }).finished.then(() => h.remove()); };
  Promise.all([half('inset(0 50% 0 0)', -14, -4), half('inset(0 0 0 50%)', 14, 4)]).finally(() => b.style.visibility = ''); }

// ---------- RUCHY ----------
// wyskok łukiem na wroga (Heavy Slash i pochodne): trafienie po 520 ms
function leap(k, o) { const X = k.X, hi = o.high || 1;
  move(k, [[0, 0, 1, 1, 0], [-26, 8, 1.06, .9, .14], [X * .53, -120 * hi, .96, 1.06, .32], [X * .93, -40, 1, 1, .44], [X, 6, 1.08, .92, .5], [X * .97, 0, 1, 1, .62], [0, 0, 1, 1, 1]], 1050);
  k.at(140, () => SFX.whoosh(.4, .26)); k.at(440, () => slash(k, o.slash)); k.at(520, o.hit);
  return { hits: [520], end: 1050 }; }
// Pommel Strike – SZARŻA BARKIEM: bohater pochyla się i rusza z pełną prędkością, zostawiając pomarańczowe smugi; wpada w wroga barkiem i rękojeścią,
// wróg zostaje odepchnięty daleko w tył (kurz spod stóp) i wraca; „+Rage” nad bohaterem. extra = znak Marking / Crippling Strike
function afterimages(k, n = 6, every = 30) { const img = k.fp.querySelector('img'); if (!img) return;
  for (let i = 0; i < n; i++) k.at(i * every, () => { const r = img.getBoundingClientRect(), c = add(`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;opacity:.55`, '');
    const im = img.cloneNode(); im.style.cssText = `width:${r.width}px;height:${r.height}px;image-rendering:pixelated;filter:sepia(1) hue-rotate(-20deg) saturate(3) brightness(1.2)`; c.appendChild(im);
    c.animate([{ opacity: .55 }, { opacity: 0 }], { duration: 260 * k.T, easing: 'ease-out' }).finished.then(() => c.remove()); }); }
function dustAt(k, n = 10) { const c = ctr(k.fm); for (let i = 0; i < n; i++) { const d = add(`left:${c.x + (Math.random() * 120 - 60) * k.s}px;top:${c.y + c.h * .42}px;width:10px;height:10px;background:#8a7354;border:2px solid #000`);
  d.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.random() * 80 - 40}px,${-20 - Math.random() * 30}px)`, opacity: 0 }], { duration: 500 * k.T, easing: 'ease-out' }).finished.then(() => d.remove()); } }
function pommel(k, extra) { const X = k.X;
  move(k, [[0, 0, 1, 1, 0], [-14, 10, 1.12, .84, .2], [X - 40 * k.s, 6, 1.14, .86, .4], [X - 10 * k.s, 0, 1.06, .94, .48], [X - 30 * k.s, 0, 1, 1, .62], [0, 0, 1, 1, 1]], 880);
  k.at(170, () => { afterimages(k); SFX.whoosh(.35, .22); });
  k.at(420, () => { k.fm.animate([{ transform: 'none' }, { transform: `translateX(${80 * k.s}px)`, offset: .25 }, { transform: `translateX(${80 * k.s}px)`, offset: .45 }, { transform: 'none' }], { duration: 720 * k.T, easing: 'ease-out' });
    dustAt(k); shake(k, 5, 260); });
  k.at(680, () => { SFX.rageUp(); if (k.o.gain) text(k, k.fp, `+${k.o.gain} Rage`, '#ffb067'); });
  if (extra) k.at(760, () => extra());
  return { hits: [420], end: extra ? 960 : 880 }; }
// dwa skrzyżowane cięcia (X): Final Verdict i Executioners Reach
function xCut(k) { darken(k, 1100);
  k.at(220, () => move(k, [[0, 0, 1, 1, 0], [-24, 8, 1.06, .9, .25], [k.X, -20, 1.12, .9, .4], [k.X, 0, 1, 1, .75], [0, 0, 1, 1, 1]], 950));
  k.at(480, () => { SFX.swish(); slash(k, { color: '#fff', glow: '#ffd24a', size: 300, from: -110, to: -20, thick: 12, dur: 260 }); });
  k.at(560, () => slash(k, { color: '#fff', glow: '#ff3b2b', size: 300, from: 20, to: 110, thick: 12, dur: 260 }));
  k.at(650, () => { knock(k); shake(k, 14, 460); sparks(k, '#ffd24a', 20, 2, 120); });
  return { hits: [650], end: 1170 }; }

const SK = {
  // zwykły atak: szybki doskok, małe cięcie, lekki odrzut wroga (dźwięk ciosu gra rdzeń walki – zależy od krytyka)
  // zwykły atak – najczęstsza animacja, więc najkrótsza (zasada „frequency of use”): 380 ms, trafienie po 160 ms
  'Attack': k => { const X = k.X;
    move(k, [[0, 0, 1, 1, 0], [-16 * k.s, 0, .95, 1.03, .2], [X - 20 * k.s, 0, 1.06, .94, .42], [X - 30 * k.s, 0, 1, 1, .58], [0, 0, 1, 1, 1]], 380);   // wyraźniejszy odwrót przed doskokiem
    k.at(60, () => SFX.whoosh(.25, .12)); k.at(120, () => slash(k, { size: 170, thick: 10, dur: 160 }));
    k.at(160, () => { knock(k, 16); sparks(k, '#ffe08a', 6, 1.2, 50); });
    return { hits: [160], end: 380 }; },
  'Heavy Slash': k => leap(k, { hit: () => { knock(k); shake(k); sparks(k); } }),
  'Cruel Blow': k => leap(k, { high: 1.3, slash: { color: '#ffd0c8', glow: '#ff3b2b', size: 250, thick: 18 }, hit: () => { knock(k); shake(k, 10, 360); sparks(k, '#ff6a4a', 16, 1.6, 90); } }),
  'Siphoning Strike': k => leap(k, { slash: { color: '#e0ffe0', glow: '#5fdc6f' }, hit: () => { knock(k); shake(k); drain(k); k.at(520, () => SFX.heal()); } }),
  'Pommel Strike': k => pommel(k),
  'Marking Strike': k => pommel(k, () => { icon(k, k.fm, 'skills/curses/curse_shadow_mark'); ring(k, k.fm, '#b06cff', 200, 600, -40, 1, 4); SFX.mark(); }),
  'Crippling Strike': k => pommel(k, () => { icon(k, k.fm, 'skills/curses/curse_cripple'); ring(k, k.fm, '#9aa0a6', 220, 700, 105, .3, 6); SFX.chain(); }),
  'Call to Arms': k => { move(k, [[0, 0, 1, 1, 0], [0, 6, 1.08, .9, .2], [0, -14, .96, 1.08, .45], [0, 0, 1, 1, 1]], 700); SFX.horn(); aura(k, '#ff8a3a', 1000);
    ring(k, k.fp, '#ffb030', 280, 700, 105); k.at(200, () => { ring(k, k.fp, '#ff5a3a', 320, 700, 105); icon(k, k.fp, 'skills/curses/skill_battle_fury', 1000); }); return { hits: [], end: 900, icon: 200 }; },
  'Battlecry': k => { move(k, [[0, 0, 1, 1, 0], [-10, 4, 1.04, .94, .2], [0, -8, 1.08, 1.06, .4], [0, 0, 1, 1, 1]], 700); SFX.cry(); aura(k, '#ffd24a', 900);
    for (let i = 0; i < 3; i++) k.at(i * 130, () => ring(k, k.fp, '#ffd24a', 200 + i * 40, 550, -20, 1.1, 5));
    k.at(300, () => icon(k, k.fp, 'skills/curses/ab_fury_cry', 1000)); return { hits: [], end: 1000, icon: 300 }; },
  'Rally': k => { move(k, [[0, 0, 1, 1, 0], [0, -10, .97, 1.05, .35], [0, 0, 1, 1, 1]], 600); SFX.rally(); aura(k, '#bfe060', 900); ring(k, k.fp, '#bfe060', 260, 650, 105);
    k.at(160, () => ring(k, k.fp, '#ffd24a', 300, 650, 105));
    const c = ctr(k.fp); for (let i = 0; i < 10; i++) { const d = add(`left:${c.x + (Math.random() * 120 - 60) * k.s}px;top:${c.y + 60 * k.s}px;width:6px;height:6px;background:#e8ff9a;box-shadow:0 0 6px #bfe060`);
      d.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${-140 * k.s}px)`, opacity: 0 }], { duration: (600 + Math.random() * 300) * k.T, easing: 'ease-out' }).finished.then(() => d.remove()); }
    k.at(150, () => icon(k, k.fp, 'skills/curses/ab_fury_free', 1000)); return { hits: [], end: 900, icon: 150 }; },
  'Decapitate': k => { darken(k, 1000);
    k.at(220, () => move(k, [[0, 0, 1, 1, 0], [-20, 6, 1.06, .92, .25], [k.X, 0, 1.12, .9, .4], [k.X, 0, 1, 1, .75], [0, 0, 1, 1, 1]], 900));
    k.at(480, () => { SFX.swish(); slash(k, { color: '#ffffff', glow: '#ff3b2b', size: 320, from: -10, to: 10, flat: .25, thick: 10, dur: 320, dy: -30 }); });
    k.at(570, () => { knock(k); shake(k, 12, 420); sparks(k, '#ff3b2b', 18, 1.8, 110); });
    return { hits: [570], end: 1120 }; },
  'Final Verdict': xCut,
  "Executioner's Reach": xCut,
  'Bladestorm': k => { const X = k.X;
    move(k, [[0, 0, 1, 1, 0], [-20, 6, 1.06, .92, .12], [X - 20 * k.s, -6, 1.1, .92, .25], [X + 10 * k.s, -30, 1, 1, .4], [X - 30 * k.s, 0, 1, 1, .55], [X, -10, 1, 1, .7], [0, 0, 1, 1, 1]], 1250);
    const cuts = [[-70, 80, '#fff8e0'], [100, 250, '#ffe08a'], [200, 340, '#ffffff']], hits = [];
    cuts.forEach(([f, t, c], i) => { const t0 = 250 + i * 220; k.at(t0, () => { SFX.swish(); slash(k, { color: c, from: f, to: t, size: 230, dur: 200 }); });
      k.at(t0 + 70, () => { knock(k, 12); sparks(k, '#ffe08a', 8); if (i === 2) shake(k, 8, 320); }); hits.push(t0 + 70); });
    return { hits, end: 1250 }; },
  'Skullsplitter': k => { const X = k.X;
    move(k, [[0, 0, 1, 1, 0], [-10, 6, 1.06, .92, .08], [-14, 6, 1.06, .92, .14], [-8, 6, 1.06, .92, .2], [-14, 6, 1.06, .92, .26], [-10, 6, 1.06, .92, .34], [X - 30 * k.s, 0, 1.12, .9, .45], [X - 30 * k.s, 0, 1, 1, .75], [0, 0, 1, 1, 1]], 1400, 'linear');
    aura(k, '#ff3b2b', 600); SFX.charge(); k.at(470, () => SFX.whoosh(.45, .18)); k.at(630, () => cleave(k));
    k.at(690, () => { splitFoe(k); shake(k, 14, 460); sparks(k, '#ff3b2b', 16, 1.4, 100); });
    k.at(1140, () => { icon(k, k.fm, 'skills/curses/curse_lacerate', 1100); bleed(k, 6); });
    return { hits: [690], end: 1400 }; },
  'Earthshaker': k => {
    move(k, [[0, 0, 1, 1, 0], [0, 10, 1.1, .85, .18], [60 * k.s, -150, .94, 1.1, .45], [90 * k.s, 10, 1.15, .82, .6], [90 * k.s, 0, 1, 1, .75], [0, 0, 1, 1, 1]], 1150);
    k.at(220, () => SFX.whoosh(.35, .3)); k.at(690, () => { SFX.slam(); shake(k, 16, 600); shock(k); });
    k.at(800, () => knock(k, 18)); k.at(950, () => { stunStars(k); icon(k, k.fm, 'skills/curses/debuff_stun', 1100); });
    return { hits: [800], end: 1150 }; }
};

// ---------- PASSIVES: KUPNO RANGI NODA (makieta mockups/klik-skilla/dzwieki-s3.html, wybrane 2026-12-07) ----------
// DŹWIĘK S3.4 „Krótki i suchy”: szybkie „puf” + krótki czysty dźwięk (wyżej z każdą rangą), mało pogłosu – nie męczy przy klikaniu wielu nodów;
// wymaksowanie = twarde „bum” z trzaskiem i krótki akord. Wysokość losowa ±6% (jak przyciski).
// MAŁY NODE (+3 statystyki, 1 ranga) – wariant M4 „Mały puf” (makieta mockups/klik-skilla/male-nody.html, wybrany 2026-12-07):
// zmniejszone „puf” z S3.4, wyżej i ciszej, z drewnianym „tok” (wysokość zależna od statystyki: Strength / Dexterity / Vitality).
const NODE_ST_F = { str: 784, dex: 988, con: 1175 };
export function nodeSnd(r, big, st) { if (!on()) return; try { PR = 1 + (Math.random() - .5) * .12;
  if (st) { wTone('sine', 260, 110, .07, .3); hiss(.04, .09, 3500, 1500, 'bandpass', .8); woodTok((NODE_ST_F[st] || 784) * .7, .18, .01); }
  else if (big) { wTone('sine', 110, 35, .35, .9); hiss(.12, .4, 4000, 800, 'highpass', .7); hiss(.3, .25, 800, 100, 'lowpass', .7); [784, 1175, 1568].forEach((f, i) => wTone('sine', f, 0, .45, .08, .04 + i * .025, .15)); }
  else { wTone('sine', 180, 70, .1, .5); hiss(.06, .14, 2500, 900, 'bandpass', .8); wTone('sine', [1175, 1319, 1568][r - 1] || 1568, 0, .18, .09, .02, .12); }
} catch (e) {} finally { PR = 1; } }
// EFEKT C „Wybuch” (bez napisów): node podskakuje, ikona błyska na biało, licznik rang pulsuje; na płótnie nad ekranem: kula światła,
// dwie fale (złota, biała), promienie gwiazdy i kolorowe iskry (kwadraty, lekka grawitacja). big = wymaksowanie: więcej wszystkiego + trzęsienie planszy.
// Płótno (position:fixed, cały ekran, bez klikania) tworzone raz; pętla rysowania działa tylko, gdy są cząstki. Rozmiar efektu × przybliżenie planszy (k).
let NFX = null;
const nfxCanvas = () => {
  if (NFX) return NFX;
  const c = document.createElement('canvas'); c.id = 'node-fx'; c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9000';
  document.body.appendChild(c); NFX = { c, cx: c.getContext('2d'), parts: [], rings: [], rays: [], run: false }; return NFX;
};
const nfxLoop = () => {
  const N = NFX, { c, cx } = N, dpr = devicePixelRatio || 1, W = innerWidth, H = innerHeight;
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
  N.rings = N.rings.filter(g => g.a > .02); N.rings.forEach(g => { g.r += g.vr; g.vr *= .93; g.a *= g.glow ? .88 : .94;
    if (g.glow) { const gr = cx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r); gr.addColorStop(0, `rgba(255,255,255,${g.a})`); gr.addColorStop(.5, `rgba(255,233,160,${g.a * .6})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.beginPath(); cx.arc(g.x, g.y, g.r, 0, 6.28); cx.fill(); }
    else { cx.globalAlpha = g.a; cx.strokeStyle = g.col; cx.lineWidth = g.w; cx.beginPath(); cx.arc(g.x, g.y, g.r, 0, 6.28); cx.stroke(); cx.globalAlpha = 1; } });
  N.rays = N.rays.filter(r => r.a > .03); N.rays.forEach(r => { r.len += (r.max - r.len) * .25; r.a *= .9; cx.globalAlpha = r.a; cx.strokeStyle = '#fff6c8'; cx.lineWidth = r.w; cx.beginPath(); cx.moveTo(r.x + Math.cos(r.ang) * r.r0, r.y + Math.sin(r.ang) * r.r0); cx.lineTo(r.x + Math.cos(r.ang) * r.len, r.y + Math.sin(r.ang) * r.len); cx.stroke(); cx.globalAlpha = 1; });
  N.parts = N.parts.filter(p => p.life > 0); N.parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vx *= .95; p.vy = p.vy * .95 + p.g; p.life--; cx.globalAlpha = Math.min(1, p.life / 25); cx.fillStyle = p.c; cx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.s, p.s); cx.globalAlpha = 1; });
  if (N.parts.length || N.rings.length || N.rays.length) requestAnimationFrame(nfxLoop); else { N.run = false; cx.clearRect(0, 0, W, H); }
};
// small = mały node: efekt o połowę mniejszy niż przy dużym nodzie (k jak dla dużego × 0,5), 60% iskier, bez trzęsienia planszy.
export function nodeFx(el, big, col = '#e0483a', small = false) {
  if (!el || !el.offsetParent) return;
  if (small) big = false;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, k = small ? Math.max(.25, r.width / 64) : Math.max(.35, r.width / 96), rnd = (a, b) => a + Math.random() * (b - a);
  // node: podskok, biały błysk, puls licznika rang
  el.animate([{ transform: 'translate(-50%,-50%) scale(.82)' }, { transform: 'translate(-50%,-50%) scale(1.22)', offset: .55 }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 320, easing: 'cubic-bezier(.3,1.8,.5,1)' });
  const fl = document.createElement('div'); fl.style.cssText = 'position:absolute;inset:0;border-radius:50%;background:#fff;pointer-events:none;z-index:2'; el.appendChild(fl);
  fl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' }).finished.then(() => fl.remove());
  const rk = el.querySelector('.rk'); if (rk) rk.animate([{ transform: 'translateX(-50%) scale(1)' }, { transform: 'translateX(-50%) scale(1.6)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 300 });
  if (big) { const tc = document.getElementById('treeContainer'); if (tc) tc.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: i === 5 ? 'none' : `translate(${(i % 2 ? -1 : 1) * 4}px,${(i % 3 - 1) * 2}px)` })), { duration: 280, easing: 'steps(6)' }); }
  // płótno: kula światła, fale, promienie, iskry
  const N = nfxCanvas();
  N.rings.push({ x, y, r: 30 * k, vr: (big ? 8 : 6) * k, a: 1, glow: 1 }, { x, y, r: 48 * k, vr: (big ? 9 : 6) * k, a: .9, w: 6 * k, col: '#ffcc44' });
  setTimeout(() => { N.rings.push({ x, y, r: 48 * k, vr: (big ? 12 : 8) * k, a: .6, w: 3 * k, col: '#ffffff' }); if (!N.run) { N.run = true; requestAnimationFrame(nfxLoop); } }, 90);
  const nr = big ? 16 : 10; for (let i = 0; i < nr; i++) N.rays.push({ x, y, ang: i / nr * 6.28 + rnd(-.1, .1), r0: 40 * k, len: 0, max: rnd(90, big ? 230 : 150) * k, a: 1, w: 4 * k });
  for (let i = 0; i < (big ? 80 : 35) * (small ? .6 : 1); i++) { const ang = rnd(0, 6.28), sp = rnd(3, big ? 13 : 8) * k; N.parts.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: rnd(35, 70), s: Math.max(2, Math.round([3, 4][i % 2] * k)), c: ['#ffd84a', '#ff8a1a', '#fff1b8', col][i % 4], g: .12 * k }); }
  if (!N.run) { N.run = true; requestAnimationFrame(nfxLoop); }
}
