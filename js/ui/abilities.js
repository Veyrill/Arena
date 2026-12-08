// zakup statystyk, pasek HP, umiejętności, Battle Plan, Settings, DPS, Rage, panel lochu
import { DEBUFFS } from './fishing_bonus.js';
import { PBGS, paintTreeBg, $, ASSETS_DIR, BGKS, FBGS, FONTS, LAY, LAY_FS, LAY_NEW, LVBS, LVFS, NAVSZS, NUMFS, STORNS, curDun, dKey } from './core.js';
import { curMob } from './quests.js';
import { rankOf, sizeIco } from './items.js';
import { render, say } from './render.js';
import { fightOn, refreshTip } from './fight.js';
import { busy, der, eq1, me, ub, up } from '../state.js';
import { xpWin, ALL_LOCS, RAR, UPG } from '../data.js';
import { saveGame } from '../save.js';
import { attackSnd, getVol, levelUpSnd, readySnd, setVol, shineFx } from '../skillfx.js';
import { getMusVol, setMusVol } from '../music.js';
// KUPOWANIE STATYSTYK: cena wielomianowa 15 + 3 × n² (n = ile razy ta statystyka była już kupiona): 15, 18, 27, 42, 63 … 10. ≈ 315, 20. ≈ 1215, 30. ≈ 2715
const cost = k => 15 + 3 * up[k] ** 2;
// XP za przeciwnika: (poziom×20+10) × 0.7, wyjątki ze stałym XP (fxp): Lynx 12, Bear 120
// XP ZA PRZECIWNIKA: m.l × 20 + 10 (xpWin w data.js) × XP_MUL 0.7 – liczbę walk na awans ustawia krzywa xpNeedOf (data.js)
const XP_MUL = 0.7;   // XP z przeciwników −30% (2026-12-01); próg awansu (xpNeedOf) bez zmian, więc na poziom trzeba ok. 43% więcej walk
// KARA ZA SŁABSZEGO PRZECIWNIKA (2026-12-07): przeciwnik 2+ poziomy niżej od postaci daje mniej XP – −20% za każdy poziom różnicy
// (2 poziomy niżej = 60%, 3 = 40%, 4 i więcej = 20%, nie mniej); przeciwnik 1 poziom niżej, równy lub wyższy – pełne XP. Działa też w lochach.
const XP_LOW_FROM = 2, XP_LOW_STEP = 0.2, XP_LOW_MIN = 0.2;
const xpLowMul = (m, lvl = me.lvl) => { const d = lvl - m.l; return d < XP_LOW_FROM ? 1 : Math.max(XP_LOW_MIN, 1 - XP_LOW_STEP * d); };
// fxp = stałe XP z data.js (Lynx 12, Bear 120) zamiast wzoru; lvl = poziom postaci (symulator awansów podaje własny)
const xpOf = (m, lvl = me.lvl) => Math.max(1, Math.round((m.fxp ?? xpWin(m.l) * XP_MUL) * xpLowMul(m, lvl)));   // także w DEV
// WARTOŚĆ przedmiotu (sprzedaż, Value w dymku) = 50% wartości bazowej (priceBase); sklep liczy cenę od wartości bazowej, więc ceny w sklepie bez zmian
const priceBase = i => i.val !== undefined ? i.val : Math.round((4 + me.lvl * 5) * RAR[i.r][1] ** 2);
const price = i => Math.max(1, Math.round(priceBase(i) * 0.5));
let dsel = -1;   // wybrany przeciwnik w lochu (można wybrać tylko kolejnego niepokonanego = dprog)
const FIGHTBOX = document.getElementById('fightbox');   // stała referencja – okno walki bywa przenoszone do karty lochu
// PASEK HP: jasnoczerwony ślad zadanych obrażeń (.hpg; gracz: hp1/hg1, przeciwnik: hp2/hg2).
// Po trafieniu ślad stoi TRAIL_HOLD ms, potem płynnie zjeżdża do poziomu HP (w ok. TRAIL_TIME s). Kolejny cios w trakcie zjazdu NIE zatrzymuje go –
// ślad dalej płynie w dół, tylko do nowego celu. Postój jest tylko wtedy, gdy ślad zdążył już dojść do paska. Leczenie: ślad od razu równy paskowi.
const TRAIL_HOLD = 200, TRAIL_TIME = 0.25;
const trails = [['hp1', 'hg1'], ['hp2', 'hg2']].map(([a, g]) => ({ A: $(a), G: $(g), w: 100, hold: 0 }));
let trailT0 = performance.now();
(function trailLoop(t) {
  const dt = Math.min(0.1, (t - trailT0) / 1000); trailT0 = t;
  trails.forEach(r => {
    if (!r.A || !r.G) return;
    const target = parseFloat(r.A.style.width) || 0;
    if (target >= r.w - 0.05) { r.w = target; r.hold = 0; }            // leczenie / brak zmiany: ślad = pasek
    else {
      if (!r.hold) r.hold = t + TRAIL_HOLD;                               // nowa strata po bezczynności → krótki postój
      if (t >= r.hold) r.w = Math.max(target, r.w - Math.max((r.w - target) * dt / TRAIL_TIME * 3, 20 * dt));   // płynny zjazd, bez zatrzymań przy kolejnych ciosach
      if (r.w - target < 0.05) { r.w = target; r.hold = 0; }
    }
    r.G.style.width = r.w + '%';
  });
  requestAnimationFrame(trailLoop);
})(performance.now());
// WALKA RĘCZNA – ATAK (slot 1 paska umiejętności): w Twojej turze walka czeka (waitAttack), slot świeci; klik w slot albo klawisz 1 = atak (doAttack).
// Ikona slotu = obecna broń (strona 1 ekwipunku), bez broni – pięść. Skip w trakcie walki wykonuje czekający atak i dalej walka idzie sama.
let atkResolve = null, atkQueued = false;   // atkQueued: atak kliknięty przed walką – walka startuje i od razu go używa
const atkSlot = () => document.querySelector('#skillbar .sk[data-key="1"]');
// atkQueued = id umiejętności → użyta od razu po starcie walki
function waitAttack() { if (atkQueued) { if (typeof atkQueued === 'string' && fightIo) fightIo.act = atkQueued; atkQueued = false; return Promise.resolve(); } const s = atkSlot(); if (s) s.classList.add('ready'); const pr = new Promise(r => { atkResolve = r; }); refreshAb(); return pr; }
// SKILL PRZED WALKĄ: klik w skill (albo jego klawisz), gdy walka jeszcze nie trwa, a przycisk pokazuje Fight! → startuje walkę i od razu używa tego ruchu
function useSkillOrStart() { if (atkResolve) return doAttack(); const go = $('go'); if (!fightOn && !busy && go && !go.disabled && go.dataset.st === 'start' && curMob()) { atkQueued = true; go.onclick(); if (!fightOn) atkQueued = false; } }   // walka nie ruszyła (np. przerwa po walce) – nie zostawiaj ataku w kolejce
function doAttack() { if (!atkResolve) return; const f = atkResolve; atkResolve = null; const s = atkSlot(); if (s) s.classList.remove('ready'); f(); refreshAb(); }
function renderAtkSlot() {
  const s = atkSlot(); if (!s) return;
  const w = eq1.weapon, key = (w ? 'w:' + (w.name || '') + (w.ic || '') + (w.img || '') : 'fist');
  // OPIS ZWYKŁEGO ATAKU (dymek na slocie 1) – jak przy umiejętnościach; obrażenia = aktualne obrażenia postaci
  { const d = der(); s.dataset.tip = `<b>Attack</b>Cost: none<br>Generates: ${RAGE_HIT + rageGenB()} Rage<br>Cooldown: none<br>Strikes with your ${w ? 'weapon' : 'fists'} for ${Math.round(d.min)}–${Math.round(d.max)} damage. Uses your turn.<br>Use it when you have no Rage for abilities.`; s.removeAttribute('title'); }
  if (s.dataset.k === key) return; s.dataset.k = key;
  s.classList.add('atk');
  s.innerHTML = (w ? sizeIco(w, 64) : fistIco(64)) + '<span class="kb">1</span>';   // broń 16 px ×4 = 64 px (jak ikony umiejętności 32 px ×2)
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#skillbar .sk[data-key="1"]')) useSkillOrStart(); });
addEventListener('keydown', e => { if (e.key === '1' && !e.repeat && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && (atkResolve || (!fightOn && !FIGHTBOX.hidden))) { e.preventDefault(); useSkillOrStart(); } });
// PASEK HP: procent HP na środku paska (gracz: hpp1 – samo HP bez tarczy, przeciwnik: hpp2)
// ABILITIES (aktywne umiejętności): kupowane w zakładce Abilities, używane z paska umiejętności (sloty 2–R).
// me.abils = { id: true } – wykupione; me.bar = { klawisz slotu: id } – rozmieszczenie na pasku (przeciąganie myszką między slotami).
// cost = koszt w Rage, mul = mnożnik średnich obrażeń broni, cd = odnowienie w turach (1 = w kolejnej Twojej turze znowu gotowe), lvl = wymagany poziom.
// ROTACJA WARRIORA: Pommel Strike (opener, +Rage) → Battle Fury (buff do odnawiania) → Heavy Slash (spam) → Decapitate (execute); bez Rage – zwykły atak (slot 1)
// gain = Rage za użycie; free = nie zabiera tury (po nim działasz dalej); buffT = tury buffa; need: 'exec' = wróg poniżej 20% HP (Revenge usunięty z gry – stary zapis: pusty slot, ignorowany w me.abils)
const ABILS = {
  // lvB = % dodatkowych obrażeń umiejętności na poziomie 1–5 (mnoży obrażenia), lvC = zmiana kosztu w Rage na poziomie 1–5
  overhead: { n: 'Heavy Slash', ico: '💥', img: 'ab_overhead', cost: 30, mul: 1.4, cd: 1, lvl: 3, lvB: [0, 4, 9, 15, 22, 30, 39, 49, 61, 75], lvAdd: true, lvC: [0, 0, 0, 0, 0, 0, 0, 0, 0, -5], d: 'Slash your opponent for 140% weapon damage.',
    // MORPH (po 5 poziomie, wybór na stałe): zastępuje umiejętność – nazwa, opis, mnożnik; heal = % zadanych obrażeń jako leczenie, critUp = % wyższa szansa i obrażenia krytyka
    morph: {
      cruel: { n: 'Cruel Blow', img: 'ab_overhead_cruel', mul: 2.5, critUp: 20, d: 'Strike for 250% weapon damage. Its critical hit chance and critical damage are 20% higher.' },
      siphon: { n: 'Siphoning Strike', img: 'ab_overhead_siphon', mul: 2.5, heal: 10, d: 'Strike for 250% weapon damage and heal for 10% of the damage dealt.' }
    } },
  // lvG = zmiana generowanego Rage na poziomie 1–5 (Pommel Strike: 25 → 30 na 5 poziomie); lvAdd = bonus lvB dodawany do % obrażeń broni (60% → 80 / 100 / 120 / 160%), bez lvAdd – mnożony
  pommel: { n: 'Pommel Strike', ico: '🗡️', img: 'ab_pommel', cost: 0, gain: 25, mul: 0.6, cd: 4, lvl: 6, lvB: [0, 6, 13, 21, 30, 40, 52, 66, 82, 100], lvAdd: true, lvG: [0, 0, 0, 0, 0, 0, 0, 0, 0, 5], d: 'Slam the hilt into your foe for 60% weapon damage and gain 25 Rage.',
    // markD = Mark of Death na wrogu (Twój następny cios +markD%), crip = wróg zadaje crip% mniej obrażeń przez cripT swoich tur
    morph: {
      mark: { n: 'Marking Strike', img: 'ab_pommel_mark', markD: 20, d: 'Slam the hilt into your foe for 160% weapon damage and gain 30 Rage. Marks the enemy with Mark of Death: your next hit against it deals 20% more damage.' },
      cripple: { n: 'Crippling Strike', img: 'ab_pommel_cripple', crip: 10, cripT: 3, d: 'Slam the hilt into your foe for 160% weapon damage and gain 30 Rage. Cripples the enemy: it deals 10% less damage for 3 turns.' }
    } },
  // buffD = % obrażeń z buffa (Battle Fury: 10% → 15 / 25 / 40 / 60%), lvF = dodatek do buffD na poziomie 1–5, lvT = dodatkowe tury buffa (6 tur na 5 poziomie)
  fury: { n: 'Call to Arms', ico: '📯', img: 'ab_fury', cost: 15, cd: 0, cdBuff: true, lvl: 9, free: true, buffT: 5, buffD: 10, lvF: [0, 1, 3, 6, 10, 16, 23, 31, 40, 50], lvT: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1], d: 'Instant: does not end your turn. For 5 turns you deal 10% more damage and attacks generate 2 more Rage.',
    // dexUp = % wyższa Dexterity na czas buffa (szansa na krytyk liczona od podniesionej Dexterity)
    morph: {
      cry: { n: 'Battlecry', img: 'ab_fury_cry', dexUp: 20, d: 'Instant: does not end your turn. For 6 turns you deal 60% more damage, your Dexterity is 20% higher and attacks generate 2 more Rage.' },
      // Rally: bez kosztu Rage; odnowienie = czas buffa (cdBuff), jak w Battle Fury i Battlecry
      free: { n: 'Rally', img: 'ab_fury_free', cost: 0, d: 'Instant: does not end your turn. Costs no Rage. For 6 turns you deal 60% more damage and attacks generate 2 more Rage.' }
    } },
  // ULTIMATE (build): raz na walkę, gracz wybiera tylko jeden z trzech (me.abils – pierwszy wytrenowany blokuje pozostałe). hits = liczba ciosów, rend = krwawienie (% zadanych obrażeń przez rendT tur), stunT = ogłuszenie na N tur wroga
  storm: { n: 'Bladestorm', ico: '🌪️', img: 'ab_storm', cost: 60, mul: 1.2, hits: 3, cd: 0, lvl: 20, ult: true, d: 'Three strikes in a row, each for 120% weapon damage with its own chance to crit. Once per fight.' },
  split: { n: 'Skullsplitter', ico: '🪓', img: 'ab_split', cost: 60, mul: 3, rend: 0.5, rendT: 10, cd: 0, lvl: 20, ult: true, d: 'A crushing blow for 300% weapon damage. The wound bleeds for 50% of the damage dealt over 10 turns. Once per fight.' },
  quake: { n: 'Earthshaker', ico: '🔨', img: 'ab_quake', cost: 60, mul: 1.5, stunT: 2, cd: 0, lvl: 20, ult: true, d: 'Smash the ground for 150% weapon damage and stun the enemy for 2 turns. Once per fight.' },
  // execP = próg HP wroga (%), poniżej którego można użyć; lvE = dodatek do progu na poziomie 1–5 (20% → 25% na 10 poziomie); obrażenia 200% → 220 / 240 / 280 / 350%
  decap: { n: 'Decapitate', ico: '💀', img: 'ab_decap', cost: 25, mul: 2, cd: 0, lvl: 15, need: 'exec', execP: 20, lvB: [0, 11, 23, 36, 50, 66, 83, 102, 124, 150], lvAdd: true, lvE: [0, 0, 0, 0, 0, 0, 0, 0, 0, 5], d: 'A finishing blow for 200% weapon damage. Only when the enemy is below 20% health.',
    morph: {
      verdict: { n: 'Final Verdict', img: 'ab_decap_verdict', mul: 4.5, d: 'A finishing blow for 450% weapon damage. Only when the enemy is below 20% health.' },
      reach: { n: "Executioner's Reach", img: 'ab_decap_reach', execP: 30, d: 'A finishing blow for 350% weapon damage. Only when the enemy is below 30% health.' }
    } }
};
// KLASA: każda umiejętność należy do klasy (cls; brak = 'warrior'). Zakładka Abilities i pasek pokazują tylko umiejętności klasy gracza (me.cls).
const abCls = a => a.cls || 'warrior';
const myAb = id => !!ABILS[id] && abCls(ABILS[id]) === (me.cls || 'warrior');
const BAR_KEYS = ['2', '3', '4', '5', 'Q', 'W', 'E', 'R'];   // slot 1 = zwykły atak (stały); slot Tab usunięty
// obrażenia umiejętności dla aktualnych statystyk: zakres obrażeń postaci × mnożnik (losowane w walce jak zwykły atak), np. "6–10"
// POZIOM UMIEJĘTNOŚCI → efekt (na razie tylko Heavy Slash): kopia umiejętności z kosztem i mnożnikiem dla jej obecnego poziomu
// mk = klucz morpha (domyślnie wybrany przez gracza: me.morph[id]); morph nadpisuje nazwę, opis i mnożnik (koszt zostaje z 5 poziomu)
// IKONA UMIEJĘTNOŚCI: obrazek z assets/skills/abilities/<img>.png (brak pliku albo brak img → emoji ico); morph używa ikony bazowej
const abIco = (a, cls) => a.img ? `<span class="${cls} img"><img src="${ASSETS_DIR}/skills/abilities/${a.img}.png" alt="" onerror="this.parentNode.classList.remove('img');this.outerHTML='${a.ico}'"></span>` : `<span class="${cls}">${a.ico}</span>`;
// BLADE CONTROL (Warrior): Ultimate tańszy o 5 / 10 / 15 Rage – nakładane na koszt z poziomu umiejętności / morpha
// STEADY SWING (Warrior): Heavy Slash i morphy tańsze o 5 / 10 / 15 Rage; REINFORCEMENTS: Call to Arms i morphy trwają 1 / 2 / 3 tury dłużej
// (odnowienie Call to Arms = czas trwania buffa, więc rośnie razem z nim; opis „For N turns” poprawiany na nową liczbę tur)
const abEff = (id, mk) => {
  const r = abEff0(id, mk); if (!r) return r;
  const U = (r.ult || id === 'overhead' || id === 'fury') ? ub() : null; if (!U) return r;
  const cut = r.ult ? U.ultCut || 0 : id === 'overhead' ? U.ohCut || 0 : 0, ext = id === 'fury' ? U.furyExt || 0 : 0;
  if (!cut && !ext) return r;
  const o = Object.assign({}, r, { cost: Math.max(0, r.cost - cut) });
  if (ext && o.buffT) { o.buffT += ext; if (o.cdBuff) o.cd = o.buffT; o.d = String(o.d).replace(/For \d+ turns/, `For ${o.buffT} turns`); }
  return o;
};
// MOUNTING FURY (Warrior): zwykły atak +2 / +3 / +4 Rage (ranga + 1)
const rageGenB = () => { const r = ub().rageGen || 0; return r ? r + 1 : 0; };
const abEff0 = (id, mk = me.morph && me.morph[id]) => {
  const a = ABILS[id]; if (!a || !(a.lvB || a.lvC || a.lvG || a.lvF || a.lvT || a.lvE)) return a; const l = abLvl(id).l - 1;
  const e = Object.assign({}, a, { cost: a.cost + ((a.lvC || [])[l] || 0), mul: !a.mul ? a.mul : a.lvAdd ? a.mul + ((a.lvB || [])[l] || 0) / 100 : a.mul * (1 + ((a.lvB || [])[l] || 0) / 100), gain: a.gain ? a.gain + ((a.lvG || [])[l] || 0) : a.gain,
    buffD: a.buffD ? a.buffD + ((a.lvF || [])[l] || 0) : a.buffD, buffT: a.buffT ? a.buffT + ((a.lvT || [])[l] || 0) : a.buffT,
    execP: a.execP ? a.execP + ((a.lvE || [])[l] || 0) : a.execP });
  const m = mk && a.morph && a.morph[mk], r = m ? Object.assign(e, m, { cost: 'cost' in m ? m.cost : a.cost + ((a.lvC || [])[AB_MAX_LVL - 1] || 0) }) : e;   // Rally: koszt 0
  if (r.cdBuff) r.cd = r.buffT;   // Battle Fury (i morphy): odnowienie = czas trwania buffa
  return r;
};
// MORPH: dostępny po 5 poziomie wytrenowanej umiejętności, która ma warianty i jeszcze nie ma wybranego
const canMorph = id => { const a = ABILS[id]; return !!(a && a.morph && me.abils && me.abils[id] && abLvl(id).l >= AB_MAX_LVL && !(me.morph && me.morph[id])); };
const abDmg = a => { if (!a.mul) return ''; const d = der(); return `${Math.round(d.min * a.mul)}–${Math.round(d.max * a.mul)}`; };
// POZIOMY UMIEJĘTNOŚCI (na razie bez efektu): rosną od używania w walce. me.abXp = { id: liczba użyć }.
// Progi (takie same dla każdej umiejętności): lvl 2 po 10 użyciach, lvl 3 po kolejnych 40, lvl 4 po 150, lvl 5 po 400 – razem 600; maks. lvl 5.
const AB_LVL_NEED = [5, 10, 20, 35, 50, 70, 100, 130, 180], AB_MAX_LVL = 10,   // 10 poziomów, razem nadal 600 użyć (dawniej 5 poziomów: 10/40/150/400)
  abNeed = l => AB_LVL_NEED[l - 1];   // użycia z poziomu l na l+1
// RĘCZNE LEVELOWANIE: me.abLv = { id: poziom } – poziom rośnie dopiero po kliknięciu „+” (pasek pełny, poza walką).
// me.abXp = łączna liczba użyć; użycia ponad pełny pasek się nie liczą. Stary zapis (bez me.abLv): poziom wyliczony z użyć, jak dawniej.
const abCum = l => AB_LVL_NEED.slice(0, l - 1).reduce((s, v) => s + v, 0);   // użycia potrzebne, żeby dojść do poziomu l
function abLvl(id) {
  const u = (me.abXp && me.abXp[id]) || 0;
  me.abLv = me.abLv || {};
  if (!me.abLv[id]) { let l = 1, r = u; while (l < AB_MAX_LVL && r >= abNeed(l)) { r -= abNeed(l); l++; } me.abLv[id] = l; }   // migracja starego zapisu
  const l = Math.min(AB_MAX_LVL, me.abLv[id]), need = l < AB_MAX_LVL ? abNeed(l) : 0, cur = need ? Math.max(0, Math.min(need, u - abCum(l))) : 0;
  return { l, cur, need, ready: !!need && cur >= need };   // cur/need = postęp do następnego poziomu; ready = pasek pełny → „+”
}
// „+” przy pasku po lewej: awans umiejętności (nie w trakcie walki)
window.abLevelUp = id => {
  if (fightOn || busy) return;
  const v = abLvl(id); if (!v.ready) return;
  me.abLv[id] = v.l + 1;
  if (me.tutAbLv === 1) me.tutAbLv = 3;   // samouczek levelowania: „+” kliknięty → krok 2 (opis)
  document.querySelectorAll('#skillbar .sk').forEach(s => delete s.dataset.built);   // pasek: nowy opis / koszt
  say(`<b>${abEff(id).n}</b> reached <b>Lvl ${v.l + 1}</b>!`, 'crit');
  saveGame(); render();
  // AWANS: złoty połysk wiersza treningu z napisem „Lvl N!” i iskrami, połysk slotu na pasku umiejętności, retro fanfara
  shineFx(document.querySelector(`#xp-side .xpr[data-id="${id}"]`), true, `Lvl ${v.l + 1}!`);
  shineFx([...document.querySelectorAll('#skillbar .sk.ab')].find(x => x.dataset.ab === id), true); levelUpSnd();
  abUpFx(id);
};
// wygląd (wariant E): romby pod nazwą = poziom (zapalone / wszystkie 5); na dole napis „Next level: x / y” i cienka linia postępu wzdłuż dolnej krawędzi dymka
// ULTIMATE: bez poziomów – bez rombów, bez paska „Next level” i bez naliczania użyć
const abPips = id => { if (ABILS[id] && ABILS[id].ult) return ''; return `<span class="ablvl">Lvl ${abLvl(id).l}</span>`; };   // poziom jako tekst „Lvl 3” (zamiast rombów)
const abLvlBar = id => { if (ABILS[id] && ABILS[id].ult) return ''; const v = abLvl(id); return v.need ? `<div class="abnext">${v.ready ? 'Ready to level up (+ on the left)' : `Next level: ${v.cur} / ${v.need}`}</div><div class="abedge"><i style="width:${v.cur / v.need * 100}%"></i></div>` : `<div class="abnext">Maxed</div>`; };   // poziom 5: sam napis Maxed (bez paska)
// użycie w walce: +1; po awansie napis „LVL X!” nad slotem
function abUse(id) {
  if (ABILS[id] && ABILS[id].ult) return;   // Ultimate się nie levelują
  if (abLvl(id).ready || !abLvl(id).need) return;   // pasek pełny (czeka na „+”) albo maks. poziom – użycia się nie liczą
  me.abXp = me.abXp || {}; me.abXp[id] = Math.max(me.abXp[id] || 0, abCum(abLvl(id).l)) + 1;
  renderXpSide();   // licznik postępu po lewej
  if (abLvl(id).ready) { shineFx(document.querySelector(`#xp-side .xpr[data-id="${id}"]`)); readySnd(); }   // pasek treningu właśnie się zapełnił: połysk + „ding-ding”
  const s = [...document.querySelectorAll('#skillbar .sk.ab')].find(x => x.dataset.ab === id);
  if (s) { s.dataset.tip = abTip(id); refreshTip(); }
}
// LICZNIK POSTĘPU UMIEJĘTNOŚCI (po lewej od gry): wytrenowane umiejętności Twojej klasy poniżej 5 poziomu (bez Ultimate i bez wymaxowanych);
// ikona (bez klawisza i kosztu), „Lv N” i pasek postępu do następnego poziomu – bez liczb
function renderXpSide() {
  const el = $('xp-side'); if (!el) return;
  const ids = Object.keys(ABILS).filter(id => myAb(id) && !ABILS[id].ult && me.abils && me.abils[id] && abLvl(id).need).sort((x, y) => ABILS[x].lvl - ABILS[y].lvl);
  el.hidden = !ids.length; if (!ids.length) { el.innerHTML = ''; el.dataset.k = ''; return; }
  // SAMOUCZEK LEVELOWANIA (fishing_bonus.js): pierwsza umiejętność z pełnym paskiem → me.tutAbLv = 1, nazwa do dymku w me.tutAbLvN
  if (!me.tutAbLv) { const r = ids.find(id => abLvl(id).ready); if (r) { me.tutAbLv = 1; me.tutAbLvN = abEff(r).n; } }
  // BEZ MIGANIA: przebudowa HTML tylko, gdy zmienił się skład wierszy (umiejętności, poziomy, gotowość, blokada „+”);
  // w pozostałych przypadkach (np. każde użycie umiejętności w walce) – tylko szerokość pasków i dymki, ikony zostają te same
  const key = ids.map(id => { const v = abLvl(id); return `${id}:${v.l}:${v.ready ? 1 : 0}:${abEff(id).n}`; }).join('|') + (fightOn || busy ? '#b' : '');
  if (el.dataset.k === key && el.children.length === ids.length) {
    ids.forEach(id => { const r = el.querySelector(`.xpr[data-id="${id}"]`); if (!r) return; const v = abLvl(id), b = r.querySelector('.xpb i');
      if (b) b.style.width = v.cur / v.need * 100 + '%'; r.dataset.tip = abTip(id); });
    return;
  }
  el.dataset.k = key;
  el.innerHTML = ids.map(id => { const v = abLvl(id), a = abEff(id);
    return `<div class="xpr${v.ready ? ' ready' : ''}" data-id="${id}" data-tip="${abTip(id).replace(/"/g, '&quot;')}">${abIco(a, 'xpi')}<div class="xpt"><b>Lvl ${v.l}</b><div class="xpb"><i style="width:${v.cur / v.need * 100}%"></i></div></div>`
      + (v.ready ? `<button class="xpup" onclick="window.abLevelUp('${id}')"${fightOn || busy ? ' disabled' : ''} data-tip="${fightOn || busy ? 'Not during a fight' : `Level up to Lvl ${v.l + 1}`}">+</button>` : '<span class="xpup0"></span>') + `</div>`; }).join('');
}
const abTip = (id, mk) => { const a = mk ? abEff(id, mk) : abEff(id), dm = abDmg(a), d0 = ABILS[id];
  // opis liczony na żywo: % obrażeń broni wg poziomu umiejętności (np. Heavy Slash 140% → 245% na 5 poziomie)
  let desc = a.d === d0.d && a.mul && a.mul !== d0.mul ? a.d.replace(`${Math.round(d0.mul * 100)}%`, `${Math.round(a.mul * 100)}%`) : a.d;
  if (a.d === d0.d && a.buffD && a.buffD !== d0.buffD) desc = desc.replace(`${d0.buffD}% more damage`, `${a.buffD}% more damage`);   // Battle Fury: % obrażeń wg poziomu
  if (a.d === d0.d && a.execP && a.execP !== d0.execP) desc = desc.replace(`below ${d0.execP}% health`, `below ${a.execP}% health`);   // Decapitate: próg HP wg poziomu
  if (a.d === d0.d && a.buffT && a.buffT !== d0.buffT) desc = desc.replace(`For ${d0.buffT} turns`, `For ${a.buffT} turns`);
  if (a.d === d0.d && a.gain && a.gain !== d0.gain) desc = desc.replace(`gain ${d0.gain} Rage`, `gain ${a.gain} Rage`);   // generowany Rage wg poziomu (Pommel Strike 25 → 30)
  // nagłówek dymka: nazwa (+ poziom) po lewej, koszt i odnowienie w prawym górnym rogu
  const cdT = a.ult ? 'once per fight' : a.cd ? a.cd + ' turn' + (a.cd === 1 ? '' : 's') : 'none';
  return `<span class="tiph"><span><b${a.ult ? ' style="color:#ffd36b"' : ''}>${a.n}</b>${abPips(id)}</span><span class="tipc">${a.gain ? `<em class="gen">+${a.gain} Rage</em>` : `<em>${a.cost} Rage</em>`}<i>CD: ${cdT}</i></span></span>${desc}${dm ? `<br>Deals <b style="display:inline;font-size:inherit;color:#ff8080">${dm}</b> damage${a.hits ? ` × ${a.hits}` : ''}.` : ''}${a.ult ? '<br><span style="color:#ffd36b">Ultimate: you can train only one.</span>' : ''}${abLvlBar(id)}`; };
let fightIo = null;   // io trwającej walki: io.rage (Rage), io.cd (odnowienia), io.act (wybrany ruch)
// pasek: ikony umiejętności w slotach 2–R (przebudowa tylko, gdy zmieni się rozmieszczenie – nie miga)
function renderBarAbils() {
  if (!me.bar) me.bar = {};
  // stary zapis: umiejętność na usuniętym slocie Tab → na ostatni wolny slot (od R w lewo); brak wolnego → zostaje tylko wykupiona (do przeciągnięcia z Abilities)
  if (me.bar.Tab) { const id = me.bar.Tab; delete me.bar.Tab; const k = [...BAR_KEYS].reverse().find(x => !me.bar[x]); if (k && !Object.values(me.bar).includes(id)) me.bar[k] = id; }
  BAR_KEYS.forEach(k => {
    const s = document.querySelector(`#skillbar .sk[data-key="${k}"]`); if (!s) return;
    const id = me.abils && me.abils[me.bar[k]] && myAb(me.bar[k]) ? me.bar[k] : null, sig = id || '';   // tylko umiejętności Twojej klasy   // usunięta umiejętność (np. stary Revenge w zapisie) = pusty slot
    if (id) s.dataset.tip = abTip(id);   // dymek zawsze aktualny (obrażenia zależą od statystyk)
    if (s.dataset.ab === sig && s.dataset.built) { const c = id && s.querySelector('.abc'); if (c) { const e = abEff(id); c.textContent = e.gain ? '+' + e.gain : e.cost; c.classList.toggle('gen', !!e.gain); } return; }   // koszt zależy od poziomu umiejętności
    s.dataset.ab = sig; s.dataset.built = 1;
    s.classList.toggle('ab', !!id); s.draggable = !!id;
    if (id) { s.dataset.tip = abTip(id); } else delete s.dataset.tip;
    s.innerHTML = (id ? `${abIco(abEff(id), 'ic')}<span class="abc${abEff(id).gain ? ' gen' : ''}">${abEff(id).gain ? '+' + abEff(id).gain : abEff(id).cost}</span><span class="abcd"></span>` : '') + `<span class="kb">${k}</span>`;
  });
  refreshAb();
}
// stan slotów: przed walką świecą tylko te, których można użyć od razu (Rage = 0: darmowe, bez warunku); w walce szary, gdy nie Twoja tura / za mało Rage / odnowienie (licznik tur na slocie)
function refreshAb() {
  const fighting = !!fightIo;
  BAR_KEYS.forEach(k => {
    const s = document.querySelector(`#skillbar .sk[data-key="${k}"]`); if (!s) return;
    const id = s.dataset.ab; if (!id) { s.classList.remove('off'); return; }
    const cd = fighting && fightIo.cd ? fightIo.cd[id] || 0 : 0;
    { const pc = s._pcd || 0; s._pcd = cd; if (fighting && pc > 0 && pc !== Infinity && !cd) abReadyFx(s); }   // koniec odnowienia w walce: błysk slotu
    const a = abEff(id), ok = !fighting ? (!a.cost && !a.need) : !!(atkResolve && (fightIo.rage || 0) >= a.cost && !cd && (!a.need || (fightIo.ready && fightIo.ready[a.need])));
    s.classList.toggle('proc', fighting && ok && !!a.need);   // Decapitate: slot pulsuje, gdy się zapali
    s.classList.toggle('off', !ok);
    { const b = s.querySelector('.abc'); if (b) b.classList.toggle('norage', !!cd || (!!a.cost && (fighting ? fightIo.rage || 0 : 0) < a.cost)); }   // za mało Rage albo odnowienie → plakietka kosztu bez koloru
    const c = s.querySelector('.abcd'); if (c) { c.textContent = cd === Infinity ? 'USED' : cd ? cd : ''; c.classList.toggle('used', cd === Infinity); }   // ult po użyciu: USED do końca walki
  });
}
// UMIEJĘTNOŚĆ GOTOWA: biały błysk slotu (220 ms) i pop ikony ×1.2 (250 ms), gdy skończy się odnowienie
function abReadyFx(s) {
  const w = document.createElement('div'); w.style.cssText = 'position:absolute;inset:0;border-radius:6px;background:#fff;pointer-events:none;z-index:2';
  s.appendChild(w); w.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 220, easing: 'ease-out' }).finished.catch(() => {}).then(() => w.remove());
  const ic = s.querySelector('.ic'); if (ic) ic.animate([{ scale: 1 }, { scale: 1.2, offset: .4 }, { scale: 1 }], { duration: 250, easing: 'ease-out' });
}
// AWANS UMIEJĘTNOŚCI (wiersz po lewej): biały błysk ikony, nowy numer „Lvl N” wbity jak pieczątka (duży → normalny, złoty → zwykły), pasek opada do zera
function abUpFx(id) {
  const row = document.querySelector(`#xp-side .xpr[data-id="${id}"]`); if (!row || !row.offsetParent) return;   // maks. poziom: wiersz znika
  const ic = row.querySelector('.xpi'), l = row.querySelector('.xpt b'), bar = row.querySelector('.xpb i');
  if (ic) { const w = document.createElement('div'); w.style.cssText = 'position:absolute;inset:0;background:#fff;pointer-events:none'; ic.appendChild(w); w.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 250 }).finished.catch(() => {}).then(() => w.remove()); }
  if (l) l.style.transformOrigin = 'left center';
  if (l) l.animate([{ scale: 2.4, opacity: 0, color: '#ffd24a' }, { scale: 1, opacity: 1, color: '#ffd24a', offset: .5 }, { scale: 1, color: 'var(--tx)' }], { duration: 500, easing: 'ease-in' });
  if (bar) bar.animate([{ width: '100%' }, { width: bar.style.width || '0%' }], { duration: 300, easing: 'ease-in' });
}
// użycie umiejętności (klik w slot / klawisz): w Twojej turze – zamiast zwykłego ataku; przed walką – startuje walkę (Rage = 0, więc bez ruchu)
function useAbility(id) {
  const a = abEff(id); if (!a) return;   // koszt wg poziomu umiejętności
  if (atkResolve && fightIo) { if ((fightIo.rage || 0) < a.cost || (fightIo.cd && fightIo.cd[id]) || (a.need && !(fightIo.ready && fightIo.ready[a.need]))) return; fightIo.act = id; doAttack(); return; }
  const go = $('go'); if (!fightOn && !busy && go && !go.disabled && go.dataset.st === 'start' && curMob()) { if (!a.cost && !a.need) atkQueued = id; go.onclick(); }   // darmowa (np. Pommel Strike) – walka startuje i od razu jej używa
}
document.addEventListener('click', e => {
  const s = e.target.closest && e.target.closest('#skillbar .sk.ab'); if (s && s.dataset.ab) useAbility(s.dataset.ab);
});
addEventListener('keydown', e => {
  if (e.repeat || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || FIGHTBOX.hidden) return;
  const k = e.key.length === 1 ? e.key.toUpperCase() : ''; if (!BAR_KEYS.includes(k)) return;
  e.preventDefault();
  const id = me.bar && me.bar[k]; if (id && me.abils && me.abils[id] && myAb(id)) useAbility(id);
});
// PRZECIĄGANIE na pasku: złap umiejętność i upuść na inny slot (2–R) – zamiana miejsc (na pusty slot = przeniesienie)
let abDragKey = null;
{ const sb = document.getElementById('skillbar');
  sb.addEventListener('dragstart', e => { const s = e.target.closest('.sk.ab'); if (!s || fightIo) { e.preventDefault(); return; } abDragKey = s.dataset.key; e.dataTransfer.setData('text/plain', 'ab'); e.dataTransfer.effectAllowed = 'move'; e.stopPropagation(); });
  sb.addEventListener('dragover', e => { if (!abDragKey) return; const s = e.target.closest('.sk'); sb.querySelectorAll('.sk.abover').forEach(x => x !== s && x.classList.remove('abover')); if (s && BAR_KEYS.includes(s.dataset.key)) { e.preventDefault(); s.classList.add('abover'); } });
  sb.addEventListener('drop', e => {
    if (!abDragKey) return; e.preventDefault(); e.stopPropagation();
    const s = e.target.closest('.sk'), to = s && s.dataset.key;
    if (to && BAR_KEYS.includes(to) && to !== abDragKey) { const a = me.bar[abDragKey], b = me.bar[to]; if (b) me.bar[abDragKey] = b; else delete me.bar[abDragKey]; me.bar[to] = a; renderBarAbils(); saveGame(); }
    abDragKey = null; sb.querySelectorAll('.abover').forEach(x => x.classList.remove('abover'));
  });
  sb.addEventListener('dragend', () => { abDragKey = null; sb.querySelectorAll('.abover').forEach(x => x.classList.remove('abover')); });
}
// ZAKŁADKA ABILITIES: lista umiejętności – wymagany poziom, koszt w Rage, odnowienie; Learn (na razie za darmo)
// ZAKŁADKA ABILITIES: rząd kafelków (od najniższego wymaganego poziomu) – duża ikona, nazwa, romby poziomu, przycisk Train, opis.
// Dymek na ikonie = pełny opis jak na pasku. Niedostępne (za niski poziom): wyszarzone, kłódka z wymaganym poziomem.
function renderAbilTab() {
  const el = $('body-abil'); if (!el) return;
  const subs = `<div class="absubs"><button class="absub${abSub === 'list' ? ' on' : ''}" onclick="window.abSubTab('list')">Abilities</button><button class="absub${abSub === 'plan' ? ' on' : ''}" onclick="window.abSubTab('plan')">Battle Plan</button></div>`;   // podzakładki
  if (abSub === 'plan') { el.innerHTML = subs + renderPlanTab(); planDnD(el); return; }
  const ult = ultOf();
  const card = ([id, a0]) => {
    const a = me.abils && me.abils[id] ? abEff(id) : a0;   // po morphie: nowa nazwa / ikona
    const has = me.abils && me.abils[id], lvOk = me.lvl >= a.lvl, other = a.ult && ult && ult !== id;
    return `<div class="abcard${a.ult ? ' ult' : ''}${has ? ' has' : lvOk && !other ? '' : ' lock'}">`
      + `<div class="abtile" data-tip="${abTip(id).replace(/"/g, '&quot;')}">${abIco(a, 'abti')}${lvOk ? '' : `<span class="ablock">Lv ${a.lvl}</span>`}</div>`
      + `<b class="abnm">${a.n}</b>${has ? abPips(id) : ''}`
      + (has ? (canMorph(id) ? `<button class="abtrain abmorph" onclick="window.morphPick('${id}')"${busy ? ' disabled' : ''}>Morph</button>` : `<span class="abok">${me.morph && me.morph[id] ? 'Morphed' : 'Learned'}</span>`) : other ? `<span class="abnot">Not chosen</span>` : `<button class="abtrain" onclick="window.learnAbil('${id}')"${lvOk && !busy ? '' : ' disabled'}>Train</button>`)
      + `</div>`;
  };
  const all = Object.entries(ABILS).filter(e => myAb(e[0])).sort((x, y) => x[1].lvl - y[1].lvl);   // tylko umiejętności Twojej klasy
  if (!all.length) { el.innerHTML = `<small style="color:var(--mut)">No abilities for the ${(me.cls || 'warrior')[0].toUpperCase() + (me.cls || 'warrior').slice(1)} class yet.</small>`; return; }
  // zwykłe umiejętności, potem grupa ULTIMATE (złota ramka, „choose one”)
  // WYBÓR MORPHA (po kliknięciu Morph): dwa warianty obok siebie z „OR” między nimi; Choose = wybór na stałe, Cancel = zamknij
  const mp = abMorphPick && canMorph(abMorphPick) ? abMorphPick : null;
  const mcard = k => { const m = abEff(mp, k); return `<div class="abcard"><div class="abtile" data-tip="${abTip(mp, k).replace(/"/g, '&quot;')}">${abIco(m, 'abti')}</div>`
    + `<b class="abnm">${m.n}</b><button class="abtrain" onclick="window.morphAbil('${mp}','${k}')"${busy ? ' disabled' : ''}>Choose</button></div>`; };
  const morphBox = !mp ? '' : `<div class="abmorphg"><div class="abulth">MORPH · ${ABILS[mp].n.toUpperCase()}</div>`   // jak sekcja ULTIMATE: linia z napisem + 2 duże kafelki z OR; opis tylko w dymku
    + `<div class="abgrid">${Object.keys(ABILS[mp].morph).map(mcard).join('<span class="abor">OR</span>')}</div>`
    + `<button class="abmcancel" onclick="window.morphPick(null)">Cancel</button></div>`;
  el.innerHTML = subs + `<div class="abgrid abmain">${all.filter(e => !e[1].ult).map(card).join('')}</div>` + morphBox
    + (!all.some(e => e[1].ult) ? '' : `<div class="abultg"><div class="abulth">ULTIMATE</div><div class="abgrid abmain abultrow">${all.filter(e => e[1].ult).map(card).join('')}</div></div>`);   // sekcja ULTIMATE (jak zwykłe umiejętności: linia z napisem ULTIMATE + 3 duże kafelki)
}
// czy jest jakaś umiejętność Twojej klasy do wytrenowania: wymagany poziom osiągnięty, jeszcze nie wytrenowana; ultimate – tylko dopóki nie wybrano buildu
const abTrainable = () => Object.keys(ABILS).some(id => myAb(id) && me.lvl >= ABILS[id].lvl && !(me.abils && me.abils[id]) && !(ABILS[id].ult && ultOf()));
const ultOf = () => Object.keys(ABILS).find(k => ABILS[k].ult && myAb(k) && me.abils && me.abils[k]);   // wybrany ultimate (build) albo undefined
let abMorphPick = null;   // id umiejętności, dla której otwarty jest wybór morpha
window.morphPick = id => { abMorphPick = id; render(); };
window.morphAbil = (id, k) => {
  if (busy || !canMorph(id) || !ABILS[id].morph[k]) return;
  me.morph = me.morph || {}; me.morph[id] = k; abMorphPick = null;
  document.querySelectorAll('#skillbar .sk').forEach(s => delete s.dataset.built);   // pasek: nowa ikona po morphie
  say(`<b>${ABILS[id].n}</b> morphed into <b>${ABILS[id].morph[k].n}</b>!`, 'crit');
  saveGame(); render();
};
// BATTLE PLAN (zakładka w Abilities): kolejność i warunki umiejętności używanych automatycznie po kliknięciu Auto.
// me.plan = [{ id, off, wait (czekaj na Call to Arms), keep (zostaw Rage na Decapitate), hp (Siphoning: tylko przy moim HP ≤ hp%), when (ult: asap/cta/ehp), save (ult: oszczędzaj Rage) }]
// sprawdzane od lewej: pierwsza gotowa umiejętność spełniająca swoje opcje = użyta; nic → Attack. Każda umiejętność ma tylko opcje, które mają dla niej sens.
const PLAN_ORDER = ['decap', 'storm', 'split', 'quake', 'fury', 'pommel', 'overhead'];   // domyślna kolejność nowego planu
const PLAN_KEEP_HP = 35;   // Keep Rage for Decapitate: działa, gdy wróg ma ≤ 35% HP (tuż przed progiem egzekucji)
const planDef = id => { const s = { id }; if (ABILS[id].ult) { s.save = true; s.when = id === 'split' ? 'ehp' : 'asap'; } return s; };
// plan bez nieznanych / niewytrenowanych umiejętności; nowo wytrenowane dopisane (wg domyślnej kolejności)
function planGet() {
  const ok = id => !!ABILS[id] && myAb(id) && !!(me.abils && me.abils[id]);
  let pl = (Array.isArray(me.plan) ? me.plan : []).filter(s => s && ok(s.id));
  const have = new Set(pl.map(s => s.id));
  const add = Object.keys(ABILS).filter(id => ok(id) && !have.has(id)).sort((x, y) => (PLAN_ORDER.indexOf(x) + 1 || 99) - (PLAN_ORDER.indexOf(y) + 1 || 99));
  add.forEach(id => { const s = planDef(id), at = PLAN_ORDER.indexOf(id); const j = pl.findIndex(o => PLAN_ORDER.indexOf(o.id) > at); if (!Array.isArray(me.plan) || at < 0 || j < 0) pl.push(s); else pl.splice(j, 0, s); });
  pl.forEach(s => { delete s.c; if (s.hp) s.hp = PLAN_MY_HP; if (ABILS[s.id].ult && !s.when) s.when = s.id === 'split' ? 'ehp' : 'asap'; });   // stary zapis: warunki z suwaków usunięte
  me.plan = pl; return pl;
}
// które opcje ma dana umiejętność
const planOpts = id => {
  const a = abEff(id), has = x => !!(me.abils && me.abils[x]);
  return { wait: id === 'overhead' && has('fury'), keep: (id === 'overhead' || id === 'pommel') && has('decap'), hp: id === 'overhead' && !!a.heal,
    when: !!a.ult, ehp: id === 'split', cta: !!a.ult && has('fury'), save: !!a.ult };
};
const PLAN_WHEN = { asap: 'as soon as possible', cta: 'with Call to Arms', ehp: 'while enemy HP ≥ 50%' };
const PLAN_MY_HP = 50;   // Siphoning: „my HP is below 50%”
const planChip = s => {   // opis ustawień (dymek kropki na karcie)
  if (s.off) return "Don't use";
  const o = planOpts(s.id), t = [];
  if (o.when) t.push('Use ' + (PLAN_WHEN[s.when] || PLAN_WHEN.asap));
  if (o.save && s.save) t.push('Save Rage for Ultimate');
  if (o.wait && s.wait) t.push('Wait for Call to Arms');
  if (o.keep && s.keep) t.push('Keep Rage for Decapitate');
  if (o.hp && s.hp) t.push(`My HP below ${PLAN_MY_HP}%`);
  return t.join('<br>');
};
let abSub = 'list', abPlanSel = null, planDrag = null;   // podzakładka Abilities / Battle Plan; otwarta karta; przeciągana karta
window.abSubTab = t => { abSub = t; abPlanSel = null; render(); };
window.planOpen = i => { abPlanSel = abPlanSel === i ? null : i; render(); };
window.planSet = (i, k, v) => {
  const s = planGet()[i]; if (!s) return;
  if (k === 'when') s.when = v;
  else if (k === 'hp') s.hp = s.hp ? 0 : PLAN_MY_HP;
  else s[k] = !s[k];
  saveGame(); render();
};
window.planReset = () => { me.plan = null; abPlanSel = null; planGet(); saveGame(); render(); };
function renderPlanTab() {
  const pl = planGet();
  if (!pl.length) return `<small style="color:var(--mut)">Train an ability first – then set the order in which Auto uses it.</small>`;
  const isSet = s => { const o = planOpts(s.id); return (o.wait && s.wait) || (o.keep && s.keep) || (o.hp && s.hp) || (o.when && s.when !== 'asap'); };
  const card = (s, i) => { const a = abEff(s.id), tip = planChip(s);
    return `<div class="bpc${abPlanSel === i ? ' sel' : ''}${s.off ? ' off' : ''}${a.ult ? ' ult' : ''}" draggable="true" data-pi="${i}" onclick="window.planOpen(${i})">`
      + `<span class="bpn">${i + 1}</span><span data-tip="${abTip(s.id).replace(/"/g, '&quot;')}">${abIco(a, 'bpi')}</span><b>${a.n}</b>`
      + (isSet(s) || s.off ? `<span class="bpdot${s.off ? ' skip' : ''}" data-tip="${tip}"></span>` : '') + `</div><span class="bpa">›</span>`; };
  const atk = `<div class="bpc atk"><span class="bpn">∞</span><span class="bpi img"><img src="${ASSETS_DIR}/weapon/weapon_sword.png" alt=""></span><b>Attack</b></div>`;
  let pop = '';
  const s = abPlanSel !== null && pl[abPlanSel];
  if (s) {
    // okienko przypięte do karty (strzałka ustawiana w planDnD): lewo – ikona, nazwa, Don't use; prawo – opcje jako zdanie z „tickerami”
    const a = abEff(s.id), o = planOpts(s.id), i = abPlanSel, rows = [];
    const chk = (k, txt) => `<label class="bpck${s[k] ? ' on' : ''}"><input type="checkbox"${s[k] ? ' checked' : ''} onchange="window.planSet(${i},'${k}')"><span>${txt}</span></label>`;
    if (o.when) rows.push(`<div class="bppl">${['asap', ...(o.cta ? ['cta'] : []), ...(o.ehp ? ['ehp'] : [])].map(w => `<span class="${(s.when || 'asap') === w ? 'on' : ''}" onclick="window.planSet(${i},'when','${w}')">${PLAN_WHEN[w]}</span>`).join('')}</div>`);
    if (o.save) rows.push(chk('save', `save Rage for it <i>(${a.cost})</i>`));
    if (o.wait) rows.push(chk('wait', 'Call to Arms is active'));
    if (o.keep) rows.push(chk('keep', 'it leaves Rage for Decapitate'));
    if (o.hp) rows.push(chk('hp', `my HP is below ${PLAN_MY_HP}%`));
    const q = s.off ? 'Auto never uses it.' : !rows.length ? 'Auto uses it as soon as it is ready.' : o.when ? 'Auto uses it:' : 'Auto uses it when:';
    pop = `<div class="bpop"><div class="bplf">${abIco(a, 'bpi')}<b>${a.n}</b><button class="bpoff${s.off ? ' on' : ''}" onclick="window.planSet(${i},'off')">${s.off ? 'Not used' : "Don't use"}</button></div>`
      + `<div class="bprt${s.off ? ' dis' : ''}"><span class="bpq">${q}</span>${s.off ? '' : rows.join('')}</div></div>`;
  }
  return `<div class="bpflow">${pl.map(card).join('')}${atk}</div>${pop}<button class="bpreset" onclick="window.planReset()">Reset plan</button>`;
}
// przeciąganie kart planu (zmiana kolejności)
function planDnD(el) {
  const pop = el.querySelector('.bpop'), sc = el.querySelector('.bpc.sel');   // strzałka okienka pod wybraną kartą
  if (pop && sc) pop.style.setProperty('--ax', (sc.getBoundingClientRect().left - pop.getBoundingClientRect().left + sc.offsetWidth / 2 - 8) + 'px');
  el.querySelectorAll('.bpc[data-pi]').forEach(c => {
    c.addEventListener('dragstart', e => { planDrag = +c.dataset.pi; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'p'); } catch (x) {} c.classList.add('drag'); });
    c.addEventListener('dragend', () => { planDrag = null; el.querySelectorAll('.bpc').forEach(x => x.classList.remove('drag', 'over')); });
    c.addEventListener('dragover', e => { if (planDrag === null) return; e.preventDefault(); c.classList.add('over'); });
    c.addEventListener('dragleave', () => c.classList.remove('over'));
    c.addEventListener('drop', e => { e.preventDefault(); const from = planDrag, to = +c.dataset.pi; planDrag = null; if (from === null || from === to) return;
      const pl = planGet(); const [m] = pl.splice(from, 1); pl.splice(to, 0, m); abPlanSel = abPlanSel === from ? to : null; saveGame(); render(); });
  });
}
window.learnAbil = id => {
  const a = ABILS[id]; if (!a || !myAb(id) || busy || me.lvl < a.lvl || (me.abils && me.abils[id])) return;
  if (a.ult && ultOf()) return;   // ultimate: tylko jeden build
  me.abils = me.abils || {}; me.abils[id] = true; me.bar = me.bar || {};
  for (const k in me.bar) if (!ABILS[me.bar[k]]) delete me.bar[k];   // sloty po usuniętych umiejętnościach są wolne
  if (!Object.values(me.bar).includes(id)) { const k = a.ult && !me.bar.R ? 'R' : !me.bar['2'] ? '2' : BAR_KEYS.find(x => !me.bar[x]); if (k) me.bar[k] = id; }   // ultimate domyślnie na R (ostatni slot)   // domyślnie slot 2 (zajęty → pierwszy wolny)
  saveGame(); render();
};
// SETTINGS (zakładka Settings): me.opts – zapisywane razem z grą.
// hpVals: true = pasek HP pokazuje procent + dokładne HP (np. 140/153), false = same procenty (domyślnie)
const opt = k => { const o = me.opts || {}; return k in o ? o[k] : { hpVals: false }[k]; };   // domyślnie same procenty
function applySettings() { document.body.classList.toggle('hpv-off', !opt('hpVals')); }
function renderSettings() {
  const el = $('body-set'); if (!el) return; const v = opt('hpVals');
  el.innerHTML = `<div class="setrow"><div><b>Health bar</b><small>What the health bars show in fights.</small></div>`
    + `<div class="setopt"><button data-hpv="0" class="${v ? '' : 'on'}">Percent</button><button data-hpv="1" class="${v ? 'on' : ''}">Percent + values</button></div></div>`
    // GŁOŚNOŚĆ: suwak 0–100% (dźwięki walki i umiejętności), zapis w localStorage 'arena_vol'; puszczenie suwaka odtwarza próbny dźwięk ciosu
    + `<div class="setrow" style="margin-top:8px"><div><b>Sound volume</b><small>Volume of fight and ability sounds. 0% turns the sound off.</small></div>`
    + `<div class="setopt" style="align-items:center;gap:12px"><input type="range" id="setvol" min="0" max="100" step="5" value="${getVol()}" style="width:220px;accent-color:var(--gold)"><b id="setvolv" style="min-width:52px;text-align:right">${getVol()}%</b></div></div>`
    // MUZYKA: suwak 0–100% (muzyka w tle), zapis w localStorage 'arena_mvol'
    + `<div class="setrow" style="margin-top:8px"><div><b>Music volume</b><small>Quiet background music. 0% turns the music off.</small></div>`
    + `<div class="setopt" style="align-items:center;gap:12px"><input type="range" id="setmvol" min="0" max="100" step="5" value="${getMusVol()}" style="width:220px;accent-color:var(--gold)"><b id="setmvolv" style="min-width:52px;text-align:right">${getMusVol()}%</b></div></div>`
    + `<div class="setrow" style="margin-top:8px"><div><b>Display mode</b><small>${window.arenaApp ? 'Play in a window or on the full screen. F11 also switches it.' : 'Play in a window or on the full screen (in the browser it resets after reloading the page).'}</small></div>`
    + `<div class="setopt"><button data-fsm="0" class="${isFull() ? '' : 'on'}">Windowed</button><button data-fsm="1" class="${isFull() ? 'on' : ''}">Fullscreen</button></div></div>`
    + `<div class="setrow" style="margin-top:8px"><div><b>Layout (test)</b><small>Classic or full screen panels with the fight in the middle. The page reloads.</small></div>`
    + `<div class="setopt"><button data-lay="classic" class="${LAY === 'classic' ? 'on' : ''}">Classic</button><button data-lay="fs" class="${LAY_FS ? 'on' : ''}">Full screen</button><button data-lay="new" class="${LAY_NEW ? 'on' : ''}">New</button></div></div>`
    // TŁO PASSIVES (test, 2026-12-08): tło planszy drzewka, localStorage 'arena_pbg' (generator w core.js)
    + `<div class="setrow" style="margin-top:8px"><div><b>Passives background (test)</b><small>Background of the Passives board. Changes right away.</small></div>`
    + `<div class="setopt" style="flex-wrap:wrap">${PBGS.map(([k, n]) => `<button data-pbg="${k}" class="${document.body.dataset.pbg === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>`
    + `<div class="setrow" style="margin-top:8px"><div><b>Font (test)</b><small>Pick the most readable font. Changes right away.</small></div>`
    + `<div class="setopt">${FONTS.map(([k, n]) => `<button data-font="${k}" class="${document.body.dataset.font === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>`
    + `<div class="setrow" style="margin-top:8px"><div><b>Number font (test)</b><small>Font of numbers (stats, gold, XP, health, damage). Text keeps its font. Changes right away.</small></div>`
    + `<div class="setopt">${NUMFS.map(([k, n]) => `<button data-numf="${k}" class="${document.body.dataset.numf === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>`
    + (LAY_NEW ? `<div class="setrow" style="margin-top:8px"><div><b>Slot frames (test)</b><small>Ornate equipment slots colored by item rarity.</small></div>`
      + `<div class="setopt"><button data-slotf="on" class="${document.body.dataset.slotf === 'on' ? 'on' : ''}">On</button><button data-slotf="off" class="${document.body.dataset.slotf === 'off' ? 'on' : ''}">Off</button></div></div>` : '')
    + (LAY_NEW ? `<div class="setrow" style="margin-top:8px"><div><b>Menu size</b><small>Size of the menu buttons on the left. Only in a big window. Changes right away.</small></div>`
      + `<div class="setopt">${NAVSZS.map(([k, n]) => `<button data-navsz="${k}" class="${document.body.dataset.navsz === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>` : '')
    + (LAY_NEW ? `<div class="setrow" style="margin-top:8px"><div><b>Corner ornaments</b><small>Decorative gold corners on the panels.</small></div>`
      + `<div class="setopt"><button data-orn="on" class="${document.body.dataset.orn === 'on' ? 'on' : ''}">On</button><button data-orn="off" class="${document.body.dataset.orn === 'off' ? 'on' : ''}">Off</button></div></div>` : '')
    + (LAY_NEW ? `<div class="setrow" style="margin-top:8px"><div><b>Panel ornaments (test)</b><small>Decoration of the Stats and Expedition panels. Changes right away.</small></div>`
      + `<div class="setopt">${STORNS.map(([k, n]) => `<button data-storn="${k}" class="${document.body.dataset.storn === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>` : '')
    + (LAY_NEW ? `<div class="setrow" style="margin-top:8px"><div><b>Fight background (test)</b><small>Wall and floor behind the fight. Changes right away.</small></div>`
      + `<div class="setopt">${FBGS.map(([k, n]) => `<button data-fbg="${k}" class="${document.body.dataset.fbg === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>` : '')
    + (LAY_NEW ? `<div class="setrow" style="margin-top:8px"><div><b>Level badge (test)</b><small>Frame of the level number on the XP bar. Changes right away.</small></div>`
      + `<div class="setopt" style="flex-wrap:wrap">${LVBS.map(([k, n]) => `<button data-lvb="${k}" class="${document.body.dataset.lvb === k ? 'on' : ''}" style="display:inline-flex;align-items:center;gap:6px">${k === 'circle' ? '' : `<img src="${ASSETS_DIR}/ui/level/ui_level_${k}.png" alt="" style="width:32px;height:32px;image-rendering:pixelated">`}${n}</button>`).join('')}</div></div>` : '')
    + (LAY_NEW ? `<div class="setrow" style="margin-top:8px"><div><b>Level number (test)</b><small>Font of the level number in the badge on the XP bar. Changes right away.</small></div>`
      + `<div class="setopt">${LVFS.map(([k, n]) => `<button data-lvf="${k}" class="${document.body.dataset.lvf === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>` : '')
    + (LAY_NEW ? `<div class="setrow" style="margin-top:8px"><div><b>Background (test)</b><small>Color behind the panels. Changes right away.</small></div>`
      + `<div class="setopt" style="flex-wrap:wrap">${BGKS.map(([k, n]) => `<button data-bgk="${k}" class="${document.body.dataset.bgk === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>` : '');
}
// TRYB WYŚWIETLANIA (Settings → Display mode): Windowed / Fullscreen.
// Aplikacja (Electron): przez window.arenaApp z preload.js – zmienia tryb okna, zapamiętuje go w pliku ustawień i przywraca przy starcie (F11 też działa).
// Przeglądarka: Fullscreen API (tylko po kliknięciu; po odświeżeniu strony wraca okno).
const isFull = () => window.arenaApp ? !!window.arenaApp.isFullscreen() : !!document.fullscreenElement;
const setFull = v => {
  if (window.arenaApp) return window.arenaApp.setFullscreen(v);
  try { if (v && !document.fullscreenElement) document.documentElement.requestFullscreen(); else if (!v && document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fsm]'); if (b) setFull(b.dataset.fsm === '1'); });
if (window.arenaApp) window.arenaApp.onFullscreen(() => renderSettings());   // zmiana (np. F11) → przyciski w Settings od razu aktualne
document.addEventListener('fullscreenchange', () => renderSettings());
document.addEventListener('input', e => {   // Settings → Sound volume: zmiana od razu
  if (e.target.id === 'setmvol') { setMusVol(e.target.value); const l = $('setmvolv'); if (l) l.textContent = getMusVol() + '%'; return; }   // Music volume
  if (e.target.id !== 'setvol') return; setVol(e.target.value); const l = $('setvolv'); if (l) l.textContent = getVol() + '%';
});
document.addEventListener('change', e => { if (e.target.id === 'setvol') attackSnd(false); });   // próbny dźwięk po puszczeniu suwaka
document.addEventListener('click', e => {   // Settings → Slot frames (test): zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-slotf]'); if (!b) return;   // button – body też ma data-slotf
  document.body.dataset.slotf = b.dataset.slotf; try { localStorage.setItem('arena_slotf', b.dataset.slotf); } catch (er) {} renderSettings();
});
document.addEventListener('click', e => {   // Settings → Corner ornaments: zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-orn]'); if (!b) return;   // button – body też ma data-orn
  document.body.dataset.orn = b.dataset.orn; try { localStorage.setItem('arena_orn', b.dataset.orn); } catch (er) {} renderSettings();
});
document.addEventListener('click', e => {   // Settings → Menu size: zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-navsz]'); if (!b) return;   // button – body też ma data-navsz
  document.body.dataset.navsz = b.dataset.navsz; try { localStorage.setItem('arena_navsz', b.dataset.navsz); } catch (er) {} renderSettings();
});
document.addEventListener('click', e => {   // Settings → Stats ornaments (test): zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-storn]'); if (!b) return;   // button – body też ma data-storn
  document.body.dataset.storn = b.dataset.storn; try { localStorage.setItem('arena_storn', b.dataset.storn); } catch (er) {} renderSettings();
});
document.addEventListener('click', e => {   // Settings → Passives background (test): zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-pbg]'); if (!b) return;   // button – body też ma data-pbg
  document.body.dataset.pbg = b.dataset.pbg; try { localStorage.setItem('arena_pbg', b.dataset.pbg); } catch (er) {} renderSettings(); paintTreeBg($('treeContainer'));
});
document.addEventListener('click', e => {   // Settings → Fight background (test): zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-fbg]'); if (!b) return;   // button – body też ma data-fbg
  document.body.dataset.fbg = b.dataset.fbg; try { localStorage.setItem('arena_fbg', b.dataset.fbg); } catch (er) {} renderSettings();
});
document.addEventListener('click', e => {   // Settings → Level badge (test): zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-lvb]'); if (!b) return;   // button – body też ma data-lvb
  document.body.dataset.lvb = b.dataset.lvb; try { localStorage.setItem('arena_lvb', b.dataset.lvb); } catch (er) {} renderSettings();
});
document.addEventListener('click', e => {   // Settings → Level number (test): zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-lvf]'); if (!b) return;   // button – body też ma data-lvf
  document.body.dataset.lvf = b.dataset.lvf; try { localStorage.setItem('arena_lvf', b.dataset.lvf); } catch (er) {} renderSettings();
});
document.addEventListener('click', e => {   // Settings → Background (test): zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-bgk]'); if (!b) return;   // button – body też ma data-bgk
  document.body.dataset.bgk = b.dataset.bgk; try { localStorage.setItem('arena_bgk', b.dataset.bgk); } catch (er) {} renderSettings();
});
document.addEventListener('click', e => {   // Settings → Number font (test): zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-numf]'); if (!b) return;   // button – body też ma data-numf
  document.body.dataset.numf = b.dataset.numf; try { localStorage.setItem('arena_numf', b.dataset.numf); } catch (er) {} renderSettings();
});
document.addEventListener('click', e => {   // Settings → Font (test): zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-font]'); if (!b) return;   // button – body też ma data-font
  document.body.dataset.font = b.dataset.font; try { localStorage.setItem('arena_font', b.dataset.font); } catch (er) {}
  renderSettings();
});
document.addEventListener('click', e => {   // Settings → Layout (test): zapis i przeładowanie strony
  const b = e.target.closest && e.target.closest('[data-lay]'); if (!b || b.dataset.lay === LAY) return;   // classic / fs / new
  try { localStorage.setItem('arena_layout', b.dataset.lay); } catch (er) {}
  saveGame(); location.reload();
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-hpv]'); if (!b) return;
  me.opts = Object.assign({}, me.opts, { hpVals: b.dataset.hpv === '1' }); saveGame(); render();
});
// DPS METER (nad „Show battle log”): suma Twoich obrażeń / liczba Twoich tur, np. „320 dmg / t”.
// Dymek: każde źródło (Attack, umiejętności, Lightning Bolt, Fire Energy, Burning, Bleed, Death Sentence) – ikona, pasek, na turę (suma) i % udziału.
const fmtN = v => v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(1) + 'K' : Math.round(v).toLocaleString('en-US');
// ikona źródła obrażeń w dymku: Attack = obecna broń, umiejętność = jej ikona, pasywka = ikona z drzewka (brak pliku → emoji)
const DPS_PAS = { 'Lightning Bolt': 'bolt', 'Fire Energy': 'fire', 'Burning': 'burn', 'Bleed': 'bleed', 'Death Sentence': 'doom', 'Deep Wound': 'rend', 'Bleeding': 'rend' };
// ATAK BEZ BRONI: pięść (assets/weapon/weapon_fist.png, pixel art 16 px; pokazywana ×2 / ×4); brak pliku → 👊
const fistIco = px => `<img src="${ASSETS_DIR}/weapon/weapon_fist.png" alt="" style="display:block;width:${px}px;height:${px}px;image-rendering:pixelated" onerror="this.outerHTML='👊'">`;
function dpsIco(k, wpx = 32) {   // wpx: rozmiar ikony broni (16 px ×2 = 32 px – lista i historia)
  const box = c => `<span class="dpi">${c}</span>`;
  if (k === 'Attack') return box(eq1.weapon ? sizeIco(eq1.weapon, wpx) : fistIco(wpx));
  const ab = Object.keys(ABILS).map(id => abEff(id)).find(a => a.n === k); if (ab) return box(ab.img ? `<img src="${ASSETS_DIR}/skills/abilities/${ab.img}.png" alt="" onerror="this.outerHTML='${ab.ico}'">` : ab.ico);   // także nazwy po morphie (np. Siphoning Strike)
  const d = DEBUFFS[DPS_PAS[k]];
  return box(d ? `<img src="${ASSETS_DIR}/skills/curses/${d[0]}.png" alt="" onerror="this.outerHTML='${d[2] || '✦'}'">` : '✦');
}
// wiersz jak w meterach z MMO: ikona | pasek (długość względem najlepszego źródła) z nazwą | suma obrażeń w walce
// (licznik DMG / TURN w oknie walki usunięty – łączne obrażenia na turę są w nagłówku panelu DPS)
// PANEL DPS – stała wysokość: tyle wierszy, ile źródeł obrażeń może mieć postać (Attack, umiejętności zadające obrażenia z paska,
// pasywki: Bleed, Lightning Bolt, Fire Energy, Burning, Death Sentence; Skullsplitter → Bleeding); puste miejsca = ciemne wiersze
const dpsRowsMax = () => { const U = ub(), bar = Object.values(me.bar || {}).filter(id => me.abils && me.abils[id] && ABILS[id] && myAb(id));
  return Math.max(3, 1 + bar.filter(id => !ABILS[id].free).length + bar.filter(id => ABILS[id].rend).length + ['lacerate', 'bolt', 'fire', 'burn', 'doom'].filter(k => U[k]).length); };
// DYMKI ikon w panelu DPS (historia i lista) – takie same jak na liczniku umiejętności po lewej (abTip); Attack = dymek slotu 1,
// Bleeding = Skullsplitter, pasywki (Death Sentence, Lightning Bolt, Fire Energy, Burning, Bleed) = nazwa i opis noda z Passives na obecnej randze
const DPS_NODE = { 'Death Sentence': 'ds', 'Lightning Bolt': 'l0_3', 'Fire Energy': 'l1_3', 'Burning': 'l1_7' };
const dpsTip = k => {
  if (k === 'Attack') { const s = atkSlot(); return (s && s.dataset.tip) || '<b>Attack</b>'; }
  const id = k === 'Bleeding' ? 'split' : Object.keys(ABILS).find(i => (abEff(i) || {}).n === k);
  if (id && ABILS[id]) return abTip(id);
  const n = UPG.find(x => x.id === DPS_NODE[k]) || (k === 'Bleed' ? UPG.find(x => x.eff && x.eff.lacerate) : null);
  if (!n) return `<b>${k}</b>`;
  const r = Math.max(1, rankOf(n.id)), mx = n.max || 1;
  return `<b>${n.n}</b>${typeof n.d === 'function' ? n.d(r) : n.d}<br><span style='color:var(--mut)'>Rank ${rankOf(n.id)}/${mx}</span>`;
};
const tipAttr = k => `data-tip="${dpsTip(k).replace(/"/g, '&quot;')}"`;
// HISTORIA RUCHÓW nad listą obrażeń: 5 ostatnich Twoich ruchów (ikona, strzałka ›, obrażenia pod ikoną; krytyk – złota liczba; umiejętność bez obrażeń, np. Call to Arms – bez liczby)
let dpsHist = [], heroBackT = 0;   // heroBackT: chwila, w której bohater wrócił na miejsce po swoim ruchu (samouczek: damage meter dopiero potem)
const histHtml = (L = dpsHist.slice(-5)) => {   // 5 ostatnich ruchów (ikony 32 px); L – inna historia (Last fight)
  return `<div class="dphist">${L.length ? L.map((h, i) => (i ? '<span class="dpar">›</span>' : '') + `<div class="dphc" ${tipAttr(h.k)}>${dpsIco(h.k, 32)}<em class="${h.cr ? 'cr' : ''}">${h.dm == null ? '&nbsp;' : fmtN(h.dm)}</em></div>`).join('') : '<small>No moves yet</small>'}</div>`; };
// ostatni stan metera w walce (obrażenia wg źródła, Twoje tury) – po walce trafia do me.lastFight
let dpsLast = { by: {}, turns: 0 };
function setDps(by, turns) {
  dpsLast = { by: { ...(by || {}) }, turns };
  { const ds = $('dps-side'); if (ds && ds.classList.contains('lf')) return; }   // panel pokazuje Last fight / No fights yet – reset przy wyborze przeciwnika go nie czyści
  dpsWrite(by, turns, dpsHist.slice(-5));
}
// LAST FIGHT (układ New): po walce meter zostaje z danymi ostatniej walki (przygaszony, napis „Last fight”);
// przed pierwszą walką – „No fights yet”. Widoczność i klasa .lf: renderActSide (items.js)
function showLastFight(lf) {
  const h = $('dps-lf');
  if (h) { h.hidden = false; h.innerHTML = lf ? 'Last fight' : ''; h.classList.toggle('none', !lf); }   // sam napis, bez nazwy przeciwnika i wyniku
  if (lf) { dpsWrite(lf.by, lf.turns, lf.hist || []); return; }
  { const v = $('dps-tot'); if (v) v.textContent = '–'; }
  { const ps = $('body-dps-side'); if (ps) ps.innerHTML = `<div class="dpst dpnone"><b>No fights yet</b>Your damage will show here<br>after your first fight</div>`; }
}
function dpsWrite(by, turns, hist) {
  const ent = Object.entries(by || {}).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]);
  const tot = ent.reduce((a, e) => a + e[1], 0), top = ent.length ? ent[0][1] : 1;
  { const v = $('dps-tot'); if (v) v.textContent = turns ? fmtN(tot / turns) : '–'; }   // nagłówek panelu: sama liczba (podpis „average damage per turn” jest w index.html)   // nagłówek panelu DPS (prawy górny róg): łączne obrażenia na turę
  const rows = ent.map(([k, v]) => `<div class="dprow" ${tipAttr(k)}>${dpsIco(k)}<div class="dpbar"><i style="width:${v / top * 100}%"></i><span class="dpn">${k}</span>`
    + `<span class="dpv">${fmtN(v)}</span></div></div>`).join('');
  // PANEL DPS (zamiast dymka nad kafelkiem): szczegóły w karcie po prawej, widocznej w trakcie walki
  const nr = dpsRowsMax(), empty = '<div class="dprow dpe"><span class="dpi"></span><div class="dpbar"></div></div>'.repeat(Math.max(0, nr - ent.length));
  { const ps = $('body-dps-side'); if (ps) ps.innerHTML = histHtml(hist) + `<div class="dpst" style="min-height:${nr * 37 - 3}px">${rows}${empty}`
    + `</div>`; }   // bez podpisu Total; stała wysokość (puste wiersze) – panel nie rośnie w trakcie walki
}
// RAGE (pasek pod zdrowiem bohatera): 0–100, na start walki 0; każdy zwykły atak gracza +RAGE_HIT (na razie nic nie zużywa rage)
const RAGE_MAX = 100, RAGE_HIT = 8;
const setRage = v => { const f = $('rg1'), t = $('rgp1'); if (f) f.style.width = v / RAGE_MAX * 100 + '%'; if (t) t.textContent = v; if (fightIo) { fightIo.rage = v; refreshAb(); } };
const hpPct = (i, cur, max) => { const e = $('hpp' + i); if (e) e.textContent = Math.max(0, Math.round(max ? cur / max * 100 : 0)) + '%'; const v = $('hpv' + i); if (v) v.textContent = Math.max(0, Math.round(cur)) + '/' + Math.round(max); };   // % na środku, dokładne HP przy lewej krawędzi
let dfight = false, dJustBeat = false;   // dfight = okno lochu zamienione w walkę; dJustBeat = właśnie pokonany pierwszy raz (po Back → wybór następnego)
let dview = 0;
// OPIS PRZECIWNIKA W LOCHU: przy PIERWSZYM obejrzeniu danego przeciwnika tekst pojawia się powoli (litera po literze, LORE_MS ms na znak).
// Reszta tekstu jest od razu zarezerwowana (niewidoczna), więc ramka nie rośnie i nic nie skacze. Klik w tekst = pokaż od razu.
// Obejrzani przeciwnicy zapisani w me.loreSeen (save) – kolejne wizyty pokazują cały tekst od razu.
const LORE_MS = 31;
let loreAnim = null, loreTimer = null;   // loreAnim = { i: indeks przeciwnika, t0: start animacji }
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function loreHtml(i) {
  const L = curDun().mobs[i] && curDun().mobs[i].lore; if (!L) return '';
  me.loreSeen = me.loreSeen || {};
  if (!me.loreSeen[dKey(i)]) { me.loreSeen[dKey(i)] = 1; loreAnim = { i, t0: performance.now() }; }
  const n = loreAnim && loreAnim.i === i ? Math.floor((performance.now() - loreAnim.t0) / LORE_MS) : L.length;
  if (n >= L.length) { if (loreAnim && loreAnim.i === i) loreAnim = null; return `<p class="dunlore">${esc(L)}</p>`; }
  if (!loreTimer) loreTimer = setInterval(loreTick, 30);
  return `<p class="dunlore" id="dunlore" style="cursor:pointer" title="Click to show all"><span>${esc(L.slice(0, n))}</span><span style="opacity:0">${esc(L.slice(n))}</span></p>`;
}
function loreTick() {
  const el = $('dunlore');
  if (!loreAnim || !el) { clearInterval(loreTimer); loreTimer = null; if (el && !loreAnim) el.removeAttribute('id'); return; }
  const L = curDun().mobs[loreAnim.i].lore, n = Math.floor((performance.now() - loreAnim.t0) / LORE_MS);
  if (n >= L.length) { el.innerHTML = esc(L); el.removeAttribute('id'); el.style.cursor = ''; el.removeAttribute('title'); loreAnim = null; clearInterval(loreTimer); loreTimer = null; return; }
  el.firstChild.textContent = L.slice(0, n); el.lastChild.textContent = L.slice(n);
}
// LEWY PANEL LOCHU: special dropy (jak u ryb: „?” do pierwszego zdobycia, potem grafika; DEV – wszystko odkryte), losowy przedmiot wg rzadkości, XP i złoto
// (SKLEP usunięty z gry – zakładkę zastąpiła zakładka Artifacts; wędki na razie nie da się zdobyć)
// najdalej pokonany przeciwnik wyprawy: ostatnia lokacja z postępem (me.eprog) → ostatni pokonany w niej przeciwnik
function bestBeatenMob() {
  const ep = me.eprog || {};
  for (let li = ALL_LOCS.length - 1; li >= 0; li--) { const n = Math.min(ep[li] || 0, ALL_LOCS[li].mobs.length); if (n > 0) return ALL_LOCS[li].mobs[n - 1]; }
  return null;
}

// settery: zmienne tej części zmieniane w innych częściach (importy są tylko do odczytu)
export function __set_dpsHist(v) { return (dpsHist = v); }
export function __set_heroBackT(v) { return (heroBackT = v); }
export function __set_fightIo(v) { return (fightIo = v); }
export function __set_dJustBeat(v) { return (dJustBeat = v); }
export function __set_atkQueued(v) { return (atkQueued = v); }
export function __set_dfight(v) { return (dfight = v); }
export function __set_dsel(v) { return (dsel = v); }
export function __set_dview(v) { return (dview = v); }
export { dpsLast, showLastFight, ABILS, AB_LVL_NEED, AB_MAX_LVL, BAR_KEYS, DPS_NODE, DPS_PAS, FIGHTBOX, LORE_MS, PLAN_KEEP_HP, PLAN_MY_HP, PLAN_ORDER, PLAN_WHEN, RAGE_HIT, RAGE_MAX, TRAIL_HOLD, TRAIL_TIME, abCls, abCum, abDmg, abDragKey, abEff, abEff0, abIco, abLvl, abLvlBar, abMorphPick, abNeed, abPips, abPlanSel, abSub, abTip, abTrainable, abUse, applySettings, atkQueued, atkResolve, atkSlot, bestBeatenMob, canMorph, cost, dJustBeat, dfight, doAttack, dpsHist, dpsIco, dpsRowsMax, dpsTip, dsel, dview, esc, fightIo, fistIco, fmtN, heroBackT, histHtml, hpPct, isFull, loreAnim, loreHtml, loreTick, loreTimer, myAb, opt, planChip, planDef, planDnD, planDrag, planGet, planOpts, price, priceBase, rageGenB, refreshAb, renderAbilTab, renderAtkSlot, renderBarAbils, renderPlanTab, renderSettings, renderXpSide, setDps, setFull, setRage, tipAttr, trailT0, trails, ultOf, useAbility, useSkillOrStart, waitAttack, xpOf };
