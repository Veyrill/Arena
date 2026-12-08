// samouczek pierwszej walki, czas łowienia, bonusy łowienia, ikony debuffów
import { FUPG, PEDIA_TIERS, RCOL, __set_fbOpen, __set_sdOpen, doubleCatch, fCanBuy, fMaxed, fRank, fSpent, fbOpen, fishTabsOn, floatText, ftOpen, fub, fxLayer, fxQueue, offlineLog, knowsDesign, pct1, pediaCount, pediaStep, rewardTxt, sdOpen } from './fishing_fx.js';
import { popSet, $, ASSETS_DIR, BAG_SLOTS, LAY_NEW, PULSE_CHANCE, __set_bagPage, bagPage, canCraftGear, craftSel, craftTab, gearRecipeOf, giveMatQuiet, matQty } from './core.js';
import { ABILS, FIGHTBOX, atkResolve, dpsHist, esc, heroBackT } from './abilities.js';
import { matIco } from './items.js';
import { render, say } from './render.js';
import { expRes, fightOn, refreshTip, skipFight, tip2, toLands } from './fight.js';
import { busy, eloc, eq1, eq2, esel, fishing, inv, me, ub, view } from '../state.js';
import { ALL_LOCS, FISH, FISH_SETS, FIXED_ITEMS, GEAR_SETS, MATS, UNIQUES } from '../data.js';
import { HOOK_TIERS, ROD_TIERS } from '../fishing.js';
// ===== SAMOUCZEK: PIERWSZA WALKA =====
// Tylko nowa postać: me.tutFight = 1 ustawiane po Accept w oknie wyboru klasy; 2 = ukończony albo pominięty (zapis w save). Stare zapisy (brak pola) – bez samouczka.
// Przyciemnienie (#tutdim: SVG z dziurami nad podświetlonymi elementami, nie blokuje kliknięć) + pulsująca ramka głównego celu (#tuthole)
// + spokojniejsze ramki elementów dodatkowych (.tutx) + dymek (#tutfb) z numerem kroku i „Skip tutorial”.
// Krok 1: karta / kafelek Forest (poza Expedition – przycisk Expedition w menu).
// Krok 2: przycisk FIGHT; dodatkowo podświetlone: przeciwnik na liście, jego grafika i statystyki (Classic: kafelek przeciwnika).
// Krok 3: ekran walki – slot 1 (atak ręczny, domyślny sposób); dodatkowo scena walki.
// me.tutFight = 3 po starcie walki: krok 4 – damage meter (po pierwszym ruchu, czeka na Understood, też po końcu walki), krok 5 – przycisk Auto (tylko w ręcznej walce; znika po Auto / Got it / końcu walki).
// Po walce: krok 6 – Collect (łup pod przyciskiem), krok 7 – przycisk plecaka (układ New), krok 8 – kliknij broń w plecaku (= założenie).
// Broń z samouczka: pierwszy łup nowej postaci to zawsze Common broń (me.firstWpn: 0 = jeszcze nie dana), oznaczona it.tut.
// Przegrana (brak broni z samouczka) → wraca do kroku 1. Koniec: broń z samouczka założona.
window.skipFightTut = () => { me.tutFight = 2; renderFightTut(); };
let ftTgt = null, ftExtra = [], ftMid = 0;   // ftMid: 0 = kroki 4–5 jeszcze nie pokazane, 1 = damage meter odhaczony (Next), 2 = Auto przedstawione (koniec kroków w walce)
window.ftNext = () => { ftMid++; renderFightTut(); };
// SAMOUCZEK BESTIARY: me.tutBest = 1 po Claim questa „Reach 20 Strength” (nagroda: odblokowana zakładka Bestiary), 2 = ukończony / pominięty.
// Ten sam wygląd co samouczek walki (#tutdim / #tuthole / #tutfb). Krok 1: przycisk Bestiary w menu; 2: lista przeciwników; 3: progi nagród; 4: łączny bonus.
// btStep (0–2) = krok wewnątrz zakładki, nie jest zapisywany (po wczytaniu gry samouczek wraca do listy przeciwników)
let btStep = 0;
window.skipBestTut = () => { me.tutBest = 2; renderFightTut(); };
// SAMOUCZEK QUESTA (po samouczku walki): me.tutQuest = 1 – podświetlony panel fabuły z Got it (→ 2).
// me.tutClaim = 1 po 3. wygranej z Lynx (Collect przenosi na ekran z questem) – podświetlony Claim, koniec po kliknięciu (fight.js → 2).
// SAMOUCZEK WĘDKI: me.tutCraft = 1 po Claim questa 5 (projekt wędki w plecaku, fight.js), 2 = koniec / pominięty.
// Krok 1: otwórz plecak, 2: kliknij projekt (= nauka przepisu, plecak się zamyka), 3: Crafting w menu, 4: zakładka Fishing,
// 5: przepis Stick and String (gdy nie jest zaznaczony), potem Craft albo – brak zasobów – czego brakuje i „wróć tu, gdy będziesz gotowy” (Got it = koniec).
// SAMOUCZEK ŁOWIENIA: me.tutFish = 1 po wytworzeniu pierwszej wędki (core.js), 2 = koniec. Krok 1: Fishing w menu, 2: plecak, 3: kliknij wędkę (= założenie),
// 4: Go fishing, 5: opis łowienia (Got it).
window.skipFishTut = () => { me.tutFish = 2; renderFightTut(); };
window.tfNext = () => { me.tutFish = 2; renderFightTut(); };
let tfBag = false;   // plecak zamknięty raz po założeniu wędki (nie zasłania Go fishing)
window.skipCraftTut = () => { me.tutCraft = 2; renderFightTut(); };
window.tcNext = () => { me.tutCraft = 2; renderFightTut(); };
window.tqNext = () => { me.tutQuest = 2; renderFightTut(); };
window.btNext = () => { if (++btStep > 2) me.tutBest = 2; renderFightTut(); };
// SAMOUCZEK QUESTÓW: me.tutQs = 1 po Claim questa 4 fabuły (Have 2 Wood – fight.js), 2 = ukończony / pominięty. Wygląd jak samouczek Bestiary.
// Krok 1: przycisk Quests (układ New; Classic – Expedition w menu, panel questów jest tylko tam), 2: lista questów, 3: nagroda i Collect, 4: licznik / New quests.
// qsStep (0–2) = krok wewnątrz otwartego panelu, nie jest zapisywany; zamknięcie panelu wraca do kroku 1
let qsStep = 0;
window.skipQsTut = () => { me.tutQs = 2; renderFightTut(); };
window.qsNext = () => { if (++qsStep > 2) me.tutQs = 2; renderFightTut(); };
// SAMOUCZEK ABILITIES: me.tutAb = 1 po Claim questa „Reach level 3” (fight.js), 2 = ukończony / pominięty. Wygląd jak samouczek Bestiary.
// Krok 1: Abilities w menu, 2: Train przy Heavy Slash (przed 3 poziomem – „wróć na 3 poziomie”, Next), 3: Rage i Battle Plan (Got it).
let abStep = 0;   // 1 = gracz kliknął Next w kroku 2 (Heavy Slash jeszcze zablokowany); nie jest zapisywany
window.skipAbTut = () => { me.tutAb = 2; renderFightTut(); };
window.abNext = () => { if (abStep === 0 && !(me.abils && me.abils.overhead)) abStep = 1; else me.tutAb = 2; renderFightTut(); };   // Next w kroku 2 (Heavy Slash zablokowany) → krok 3; Got it → koniec
// SAMOUCZEK LEVELOWANIA UMIEJĘTNOŚCI: me.tutAbLv = 1, gdy pierwsza umiejętność ma pełny pasek treningu (abilities.js, renderXpSide), 3 = „+” kliknięty, 2 = koniec.
// Krok 1: przycisk „+” w panelu treningu (po prawej; w walce zablokowany – samouczek czeka), 2: skąd biorą się poziomy (Got it).
window.skipAbLvTut = () => { me.tutAbLv = 2; renderFightTut(); };
window.abLvNext = () => { me.tutAbLv = 2; renderFightTut(); };
// SAMOUCZEK PASSIVES: me.tutPas = 1 po Claim questa 3 (Reach 20 Strength), 2 = koniec. Krok 1: Passives w menu, 2: skill pointy i środek drzewka, 3: ścieżki (Got it).
let pasStep = 0;
window.skipPasTut = () => { me.tutPas = 2; renderFightTut(); };
window.pasNext = () => { if (++pasStep > 1) me.tutPas = 2; renderFightTut(); };
// SAMOUCZEK COOKING: me.tutCook = 1 po pierwszym przepisie z ryby (render.js – razem z odblokowaniem Cooking), 2 = koniec.
// Krok 1: plecak, 2: kliknij przepis (= nauka), 3: Cooking w menu, 4: danie i Cook – jedzenie daje buff na czas (Got it). Przepis już znany → od kroku 3.
window.skipCookTut = () => { me.tutCook = 2; renderFightTut(); };
window.ckNext = () => { me.tutCook = 2; renderFightTut(); };
// trwa jakaś skończona animacja w arenie (doskok, trafienie, liczby obrażeń)? zapętlone (np. oddech) się nie liczą
const ftArenaAnim = () => { const ar = document.querySelector("#fightbox .arena"); return !!ar && document.getAnimations().some(a => { const t = a.effect && a.effect.target; return a.playState === "running" && t && t.nodeType === 1 && ar.contains(t) && isFinite(a.effect.getComputedTiming().endTime); }); };
const ftVis = e => e && e.isConnected && e.offsetParent && !e.disabled && e.style.visibility !== 'hidden';
function renderFightTut() {
  if (me.tutFight === 1 && busy) me.tutFight = 3;
  const tw = () => Object.values(eq1).find(i => i && i.tut), tl = () => (expRes && expRes.loot || []).some(i => i.tut), ti = () => inv.findIndex(i => i.tut);
  if (me.tutFight === 3 && !busy) { const w = tw(); if (w) { delete w.tut; me.tutFight = 2; me.tutQuest = 1; requestAnimationFrame(toLands); } else if (!tl() && ti() < 0) me.tutFight = 1; }   // założona → koniec; przegrana (brak łupu) → od nowa
  let tipOn = false, txt = '', step = 1, nxt = '', ftHold = false, tot = 8, skipFn = 'skipFightTut', nxFn = 'ftNext'; ftTgt = null; ftExtra = [];
  if (me.tutFight === 1) ftMid = 0;   // przegrana → kroki w walce pokażą się znowu
  if (me.tutFight === 3 && !me.clsPick && ftMid < 2) {   // DAMAGE METER (krok 4) czeka na Understood – także gdy walka skończyła się po jednym ciosie; potem AUTO (krok 5) tylko w trakcie ręcznej walki
    if (ftMid === 0) { const d = $('dps-side'); if (ftVis(d) && dpsHist.length) ftHold = true;   /* meter czeka na swoją kolejkę – kroki po walce jeszcze nie */
      if (ftVis(d) && dpsHist.length && heroBackT && performance.now() - heroBackT >= 500 && (atkResolve || !fightOn) && !ftArenaAnim()) { step = 4;   /* po turze przeciwnika: slot 1 znowu gotowy (albo walka skończona) i w arenie nic się już nie rusza */ ftTgt = d; nxt = 'Understood';
      txt = 'This is your <b>Damage meter</b>. The big number is your <b>average damage</b>, below is the damage of each move.'; }
      else if (!busy && !dpsHist.length) ftMid = 2; }   // po walce bez widocznego metera (np. inna zakładka) – nie blokuj dalszych kroków
    if (ftMid === 1) { const go = $('go'); if (fightOn && !skipFight && ftVis(go)) { step = 5; ftTgt = go; nxt = 'Got it';
      txt = 'Press <b>Auto</b> and the battle plays out by itself.'; }
      else if (!fightOn || skipFight) ftMid = 2; }   // walka skończona / już w trybie auto → Auto pominięte
  }
  if (!ftTgt && !ftHold && me.tutFight === 3 && !busy && !me.clsPick) {
    const n = ti(), bag = $('lpc'), bagOpen = !bag || !bag.offsetParent || bag.classList.contains('on');
    if (tl() && view === 'exp') { step = 6; const go = $('go'); if (ftVis(go)) { ftTgt = go; ftExtra = [...document.querySelectorAll('[data-it^="loot:"]')].filter(e => e.offsetParent); }
      txt = 'Victory! You found new <b>gear</b>. Hover over it to see its stats, then press <b>Collect</b> to put it in your <b>Backpack</b>.'; }
    else if (n >= 0 && !bagOpen) { step = 7; ftTgt = bag; txt = 'Open your <b>Backpack</b>.'; }
    else if (n >= 0) { step = 8; ftTgt = document.querySelector(`#inv .cell[data-n="${n}"]`);
      if (ftTgt && ftTgt.hidden && LAY_NEW) { const pg = Math.floor([...$('inv').children].indexOf(ftTgt) / BAG_SLOTS); if (pg >= 0 && pg !== bagPage) { __set_bagPage(pg); render(); return; } }   // broń w innej torbie (pełny plecak) → pokaż tę torbę
      if (ftTgt && !ftTgt.offsetParent) ftTgt = null;
      txt = `Click the <b>${esc(inv[n].name || 'item')}</b> to equip it.`; }
  }
  else if (me.tutFight === 1 && !me.clsPick) {
    if (view !== 'exp') { ftTgt = document.querySelector('#nav button[data-v="exp"]'); txt = 'Open <b>Expedition</b> to start your first fight.'; }
    else if (esel >= 0) { step = 3; const go = $('go'), sk = document.querySelector('#skillbar .sk[data-key="1"]');
      if (go && ftVis(go) && go.dataset.st === 'start' && ftVis(sk)) { ftTgt = sk; ftExtra = [document.querySelector('#fightbox .arena')].filter(Boolean); }
      txt = 'Click your <b>Attack</b> in slot <b>1</b> to start the fight &ndash; each click is one move.'; }
    else if (eloc == null) { ftTgt = document.querySelector('#body-exp button[data-a="eloc"][data-i="0"]'); txt = 'Click <b>Forest</b> to start your first <b>Expedition</b>.'; }
    else { step = 2; ftTgt = document.querySelector('#body-exp .pvgo:not([disabled])');
      if (ftTgt) { ftExtra = ['.pkr.sel', '.pvbig', '.pvgrid'].map(q => document.querySelector('#body-exp ' + q)).filter(Boolean);
        txt = `This is the <b>${esc((ALL_LOCS[eloc].mobs[+ftTgt.dataset.i] || {}).n || 'enemy')}</b>, your first enemy. Check its stats, then press <b>FIGHT</b>.`; }
      else { ftTgt = document.querySelector('#body-exp .tile[data-a="esel"]:not([disabled])'); txt = 'Pick an enemy to face it.'; } }
  }
  const onLands = view === 'exp' && eloc == null && !busy && !me.clsPick && me.tutFight !== 1 && me.tutFight !== 3;
  if (!ftTgt && !ftHold && onLands && me.tutClaim === 1 && me.story && me.story.i === 0) {   // quest 1 zaliczony → Claim
    tot = 1; ftTgt = document.querySelector('#v-story [data-story-claim]:not([disabled])');   // bez dodatkowej ramki panelu – zagnieżdżone dziury w przyciemnieniu (evenodd) znowu by je zaciemniły
    txt = 'Quest complete! Press <b>Claim</b> to get your reward.'; }
  else if (!ftTgt && !ftHold && onLands && me.tutQuest === 1) {   // pierwszy quest – opis panelu
    tot = 1; nxFn = 'tqNext'; ftTgt = $('v-story'); nxt = 'Got it';
    txt = 'This is your <b>quest</b>. Defeat <b>3 Lynx</b> in the <b>Forest</b>, then come back here and press <b>Claim</b> for the reward.'; }
  if (!ftTgt && !ftHold && me.tutCraft === 1 && me.tutFight !== 1 && me.tutFight !== 3 && !busy && !me.clsPick) {   // SAMOUCZEK WĘDKI
    tot = 5; skipFn = 'skipCraftTut'; nxFn = 'tcNext';   // wybór przepisu i Craft / opis – oba krok 5 (przepis zwykle jest już zaznaczony)
    const q = s => document.querySelector('#body-craft ' + s), R = gearRecipeOf('rod');
    if (!knowsDesign('rod')) {   // projekt jeszcze w plecaku
      const n = inv.findIndex(i => i && i.isDesign && i.kind === 'rod'), bag = $('lpc'), bagOpen = !bag || !bag.offsetParent || bag.classList.contains('on');
      if (n < 0) me.tutCraft = 2;   // projekt sprzedany / zniknął – koniec
      else if (!bagOpen) { ftTgt = bag; txt = 'Quest reward: a <b>Crafting Design</b>! Open your <b>Backpack</b>.'; }
      else { step = 2; ftTgt = document.querySelector(`#inv .cell[data-n="${n}"]`);
        if (ftTgt && ftTgt.hidden && LAY_NEW) { const pg = Math.floor([...$('inv').children].indexOf(ftTgt) / BAG_SLOTS); if (pg >= 0 && pg !== bagPage) { __set_bagPage(pg); render(); return; } }
        if (ftTgt && !ftTgt.offsetParent) ftTgt = null;
        tipOn = true; txt = 'Click the <b>Crafting Design</b>. It teaches you how to make the <b>Stick and String</b>, your first Fishing Rod.'; } }
    else if (view !== 'craft') { step = 3; ftTgt = document.querySelector('#nav button[data-v="craft"]'); if (ftTgt && ftTgt.hidden) ftTgt = null;
      txt = 'You learned the design! The rod is now in <b>Crafting</b>. Open it.'; }
    else if (craftTab !== 'gear') { step = 4; ftTgt = q('[data-ctab="gear"]'); txt = 'Fishing gear is in the <b>Fishing</b> tab.'; }
    else if (craftSel.gear !== 'gear:rod') { step = 5; ftTgt = q('[data-crsel="gear:rod"]'); txt = 'Click the <b>Stick and String</b>.'; }
    else if (canCraftGear('rod')) { step = 5; ftTgt = q('.crgo:not([disabled])');   // dodatkowe ramki: co craftujemy (.crhd) i za co (.crmat – materiały i złoto)
      ftExtra = [q('.crhd'), ...document.querySelectorAll('#body-craft .crmat')].filter(Boolean);
      const need = R.mats.map(([m, n]) => `<b>${n} ${MATS[m].name}</b>`).concat(R.gold ? [`<b>${R.gold} gold</b>`] : []).join(' and ');
      txt = `You are crafting the <b>Stick and String</b>, a Fishing Rod. It costs ${need}. You have everything, press <b>Craft</b>.`; }
    else { step = 5; ftTgt = q('.crdet'); nxt = 'Got it';
      const need = R.mats.map(([m, n]) => `<b>${n} ${MATS[m].name}</b>`).concat(R.gold ? [`<b>${R.gold} gold</b>`] : []).join(' and ');
      txt = `To craft it you need ${need}. ${R.mats.some(([m]) => m === 'wood') ? 'Wood drops from enemies in the <b>Forest</b>. ' : ''}Come back here when you are ready.`; }
  }
  if (!ftTgt && !ftHold && me.tutFish === 1 && me.tutCraft !== 1 && me.tutFight !== 1 && me.tutFight !== 3 && !busy && !me.clsPick) {   // SAMOUCZEK ŁOWIENIA
    tot = 5; skipFn = 'skipFishTut'; nxFn = 'tfNext';
    const rodOn = !!(eq2.weapon && eq2.weapon.isFishGear), bag = $('lpc'), bagOpen = !bag || !bag.offsetParent || bag.classList.contains('on');
    if (view !== 'fish') { ftTgt = document.querySelector('#nav button[data-v="fish"]'); if (ftTgt && ftTgt.hidden) ftTgt = null;
      txt = 'Your <b>Fishing Rod</b> is ready! Open <b>Fishing</b>.'; }
    else if (!rodOn) { const n = inv.findIndex(i => i && i.isFishGear && i.sl === 'weapon');
      if (n < 0) me.tutFish = 2;   // brak wędki w plecaku – koniec
      else if (!bagOpen) { step = 2; ftTgt = bag; txt = 'Open your <b>Backpack</b>.'; }
      else { step = 3; ftTgt = document.querySelector(`#inv .cell[data-n="${n}"]`);
        if (ftTgt && ftTgt.hidden && LAY_NEW) { const pg = Math.floor([...$('inv').children].indexOf(ftTgt) / BAG_SLOTS); if (pg >= 0 && pg !== bagPage) { __set_bagPage(pg); render(); return; } }
        if (ftTgt && !ftTgt.offsetParent) ftTgt = null;
        txt = `Click the <b>${esc(inv[n].name || 'rod')}</b> to equip it.`; } }
    else if (!fishing.active) { if (!tfBag && bagOpen && bag) { tfBag = true; popSet(null); }
      step = 4; ftTgt = $('fish-toggle-btn'); txt = 'Press <b>Go fishing</b>.'; }
    else { step = 5; ftTgt = ($('fish-prog') && $('fish-prog').parentElement) || $('fish-toggle-btn'); nxt = 'Got it';   // cały pasek łowienia (fish-prog = samo wypełnienie)
      txt = 'Your hero is fishing! When the bar fills up, a fish is caught and goes to your <b>Backpack</b>. It keeps going while you do other things.'; }
  }
  if (!ftTgt && !ftHold && me.tutBest === 1 && me.tutFight !== 1 && me.tutFight !== 3 && !busy && !me.clsPick) {   // SAMOUCZEK BESTIARY
    tot = 4; skipFn = 'skipBestTut'; nxFn = 'btNext';
    const q = s => document.querySelector('#body-best ' + s);
    if (view !== 'best') { ftTgt = document.querySelector('#nav button[data-v="best"]'); if (ftTgt && ftTgt.hidden) ftTgt = null;
      txt = 'Quest reward: the <b>Bestiary</b> is unlocked! Open it.'; }
    else if (btStep === 0) { step = 2; ftTgt = q('.bcols'); nxt = 'Next';
      txt = 'Every enemy you defeat in an <b>Expedition</b> is added here. Click an enemy to open its page.'; }
    else if (btStep === 1) { step = 3; ftTgt = q('.tiers'); nxt = 'Next';
      txt = 'Each enemy gives a bonus at <b>1, 5, 10, 25 and 50 wins</b>. More wins, more rewards.'; }
    else { step = 4; ftTgt = q('.bbon'); nxt = 'Got it';
      txt = 'Your total <b>Bestiary bonus</b> from all enemies. It is added to your stats for good.'; }
  }
  if (!ftTgt && !ftHold && me.tutQs === 1 && me.tutFight !== 1 && me.tutFight !== 3 && !busy && !me.clsPick) {   // SAMOUCZEK QUESTÓW
    tot = 4; skipFn = 'skipQsTut'; nxFn = 'qsNext';
    const side = $('quest-side'), open = LAY_NEW ? document.body.classList.contains('pop-q') : view === 'exp' && side && !side.hidden;
    if (!open) { qsStep = 0; ftTgt = LAY_NEW ? $('lpq') : document.querySelector('#nav button[data-v="exp"]'); if (ftTgt && !ftTgt.offsetParent) ftTgt = null;
      txt = LAY_NEW ? 'Quest reward: <b>Quests</b> are unlocked! Open them here.' : 'Quest reward: <b>Quests</b> are unlocked! Open <b>Expedition</b> to see them.'; }
    else if (qsStep === 0) { step = 2; ftTgt = $('body-quest-side'); nxt = 'Next';
      txt = 'These are your <b>quests</b>. They all count at the same time, you do not need to start them.'; }
    else if (qsStep === 1) { step = 3; ftTgt = document.querySelector('#body-quest-side .qic') || $('body-quest-side'); nxt = 'Next';
      txt = 'Every quest gives an <b>Upgrade Token</b>. When a quest is done, press <b>Collect</b>. The gold number on the Quests button shows how many are waiting.'; }
    else { step = 4; ftTgt = document.querySelector('#quest-side [data-questcd]:not(:empty)') || document.querySelector('#quest-side .qreroll') || $('body-quest-side'); nxt = 'Got it';
      txt = 'When this timer runs out, press <b>New quests</b> to get a fresh set. A green arrow on the Quests button tells you they are ready. Unfinished quests are lost.'; }
  }
  const tutFree = () => !ftTgt && !ftHold && me.tutFight !== 1 && me.tutFight !== 3 && me.tutCraft !== 1 && me.tutFish !== 1 && !busy && !me.clsPick;
  const navT = v => { const b = document.querySelector(`#nav button[data-v="${v}"]`); return b && !b.hidden ? b : null; };
  if (tutFree() && me.tutAb === 1) {   // SAMOUCZEK ABILITIES
    tot = 3; skipFn = 'skipAbTut'; nxFn = 'abNext';
    const q = s => document.querySelector('#body-abil ' + s), hs = q('.abtrain[onclick*=overhead]'), card = hs && hs.closest('.abcard');
    const learned = !!(me.abils && me.abils.overhead);
    if (view !== 'abil') { abStep = learned ? 1 : 0; ftTgt = navT('abil'); txt = 'Quest reward: <b>Abilities</b> are unlocked! Open them.'; }
    else if (!learned && abStep === 0) { step = 2;
      if (me.lvl >= ABILS.overhead.lvl && hs && !hs.disabled) { ftTgt = hs; if (card) ftExtra = [card]; txt = 'Train <b>Heavy Slash</b>, your first ability. It goes straight onto your skill bar.'; }
      else { ftTgt = card; nxt = 'Next'; txt = `<b>Heavy Slash</b> unlocks at <b>level ${ABILS.overhead.lvl}</b>. Come back here and press <b>Train</b> when you reach it.`; } }
    else { step = 3; ftTgt = q('.absubs') || card; nxt = 'Got it';
      txt = 'Abilities cost <b>Rage</b>, which fills up during a fight. In <b>Battle Plan</b> you can choose when each ability is used in Auto fights.'; }
  }
  if (tutFree() && (me.tutAbLv === 1 || me.tutAbLv === 3)) {   // SAMOUCZEK LEVELOWANIA UMIEJĘTNOŚCI
    tot = 2; skipFn = 'skipAbLvTut'; nxFn = 'abLvNext';
    if (me.tutAbLv === 1) { const r = document.querySelector('#xp-side .xpr.ready'), b = r && r.querySelector('.xpup:not(:disabled)');
      if (!r) { const xs = $('xp-side'); if (xs && xs.offsetParent && xs.children.length) me.tutAbLv = 2; }   // panel widoczny, a nic nie czeka na „+” (np. DEV) – koniec; panel ukryty – czekamy
      else if (b && b.offsetParent) { ftTgt = b; ftExtra = [r]; txt = `<b>${esc(me.tutAbLvN || 'Your ability')}</b> is ready to level up! Press <b>+</b> to make it stronger.`; } }
    else { const xs = $('xp-side'); if (xs && xs.offsetParent) { step = 2; ftTgt = xs; nxt = 'Got it';
      txt = 'Abilities gain experience every time you use them in a fight. When the bar is full, press <b>+</b> to level up. Higher levels make the ability stronger.'; } }
  }
  if (tutFree() && me.tutPas === 1) {   // SAMOUCZEK PASSIVES
    tot = 3; skipFn = 'skipPasTut'; nxFn = 'pasNext';
    if (view !== 'upg') { pasStep = 0; ftTgt = navT('upg'); txt = 'Quest reward: <b>Passives</b> are unlocked! Open them.'; }
    else if (pasStep === 0) { step = 2; ftTgt = document.querySelector('#body-upg .center-node'); nxt = 'Next';
      const sp = $('sp'); if (sp && sp.offsetParent) ftExtra = [sp];
      txt = 'Every level gives you a <b>skill point</b>. Spend them here, starting from the <b>center</b> of the tree.'; }
    else { step = 3; ftTgt = $('treeContainer'); nxt = 'Got it';
      txt = 'Each path gives different bonuses. Hover a node to see what it does.'; }
  }
  if (tutFree() && me.tutCook === 1) {   // SAMOUCZEK COOKING
    tot = 4; skipFn = 'skipCookTut'; nxFn = 'ckNext';
    const n = inv.findIndex(i => i && i.isRecipe), known = fishing.recipes && Object.keys(fishing.recipes).length;
    if (!known && n >= 0) {   // przepis jeszcze w plecaku
      const bag = $('lpc'), bagOpen = !bag || !bag.offsetParent || bag.classList.contains('on');
      if (!bagOpen) { ftTgt = bag; txt = 'Quest reward: a <b>Recipe</b>! Open your <b>Backpack</b>.'; }
      else { step = 2; ftTgt = document.querySelector(`#inv .cell[data-n="${n}"]`);
        if (ftTgt && ftTgt.hidden && LAY_NEW) { const pg = Math.floor([...$('inv').children].indexOf(ftTgt) / BAG_SLOTS); if (pg >= 0 && pg !== bagPage) { __set_bagPage(pg); render(); return; } }
        if (ftTgt && !ftTgt.offsetParent) ftTgt = null;
        tipOn = true; txt = 'Click the <b>Recipe</b> to learn it.'; } }
    else if (!known) me.tutCook = 2;   // przepis sprzedany / zniknął – koniec
    else if (view !== 'cook') { step = 3; ftTgt = navT('cook'); txt = '<b>Cooking</b> is unlocked! Open it.'; }
    else { step = 4; ftTgt = document.querySelector('#body-cook .rlist') ; nxt = 'Got it';
      txt = 'Cook fish into food here. Eat it from your <b>Backpack</b> for a <b>buff</b> that lasts for a while.'; }
  }
  document.body.classList.toggle('tut-tip', !!ftTgt && (tipOn || (step === 3 || step === 6 || step === 8)));   // tipOn: dymek projektu wędki w samouczku craftingu (krok 2)   // dymek przedmiotu (mouseover) nad przyciemnieniem i w złotej ramce
  let dim = $('tutdim'), hole = $('tuthole'), bub = $('tutfb');
  document.querySelectorAll('.tutx').forEach(e => e.remove());
  if (!ftTgt) { dim?.remove(); hole?.remove(); bub?.remove(); return; }
  if (!dim) { document.body.insertAdjacentHTML('beforeend', '<svg id="tutdim"><path fill-rule="evenodd"/></svg>'); dim = $('tutdim'); }
  if (!hole) { hole = document.createElement('div'); hole.id = 'tuthole'; document.body.appendChild(hole); }
  ftExtra.forEach(() => { const x = document.createElement('div'); x.className = 'tutx'; document.body.appendChild(x); });
  if (!bub) { bub = document.createElement('div'); bub.id = 'tutfb'; document.body.appendChild(bub); }
  const html = tot === 1 ? `<div>${txt}</div>${nxt ? `<div class="nxr"><button class="nx" onclick="window.${nxFn}()">${nxt}</button></div>` : ''}` : `<div class="st">STEP ${step} OF ${tot}</div><div>${txt}</div><div class="ft"><span class="dots">${Array.from({ length: tot }, (_, i) => `<i${i < step ? ' class="on"' : ''}></i>`).join('')}</span><button onclick="window.${skipFn}()">Skip tutorial</button></div>${nxt ? `<div class="nxr"><button class="nx" onclick="window.${nxFn}()">${nxt}</button></div>` : ''}`;
  if (bub.dataset.h !== html) { bub.innerHTML = html; bub.dataset.h = html; }
  placeFightTut();
}
// pozycja przyciemnienia, ramek i dymka (co klatkę – cele mogą się przesunąć)
function placeFightTut() {
  const dim = $('tutdim'), hole = $('tuthole'), bub = $('tutfb'); if (!dim || !hole || !bub || !ftTgt) return;
  if (!ftTgt.isConnected || ftExtra.some(e => !e.isConnected)) { renderFightTut(); return; }
  const p = 8, box = e => { const r = e.getBoundingClientRect(); return [r.left - p, r.top - p, r.width + 2 * p, r.height + 2 * p]; };
  const set = (el, b) => Object.assign(el.style, { left: b[0] + 'px', top: b[1] + 'px', width: b[2] + 'px', height: b[3] + 'px' });
  const main = box(ftTgt), ex = ftExtra.map(box);
  set(hole, main); document.querySelectorAll('.tutx').forEach((x, i) => ex[i] && set(x, ex[i]));
  // dziura w całości wewnątrz innej dziury (np. „+” w wierszu umiejętności) – pomijana: przy evenodd zostałaby z powrotem przyciemniona (ramka zostaje)
  const inB = (a, b) => a[0] >= b[0] && a[1] >= b[1] && a[0] + a[2] <= b[0] + b[2] && a[1] + a[3] <= b[1] + b[3];
  const holes = [main, ...ex].filter((b, i, all) => !all.some((o, j) => j !== i && inB(b, o) && (j < i || !inB(o, b))));   // dwie identyczne – zostaje pierwsza
  dim.querySelector('path').setAttribute('d', `M0 0H${innerWidth}V${innerHeight}H0Z` + holes.map(b => `M${b[0]} ${b[1]}h${b[2]}v${b[3]}h${-b[2]}Z`).join(''));
  // DYMEK: nie zasłania podświetlonych elementów ani otwartego okna (plecak). Kolejno: z prawej, pod, z lewej, nad celem;
  // gdy miejsce koliduje z czymś ważnym – dymek przesuwa się za ten element (wtedy bez strzałki); pierwsza pozycja mieszcząca się w oknie wygrywa
  const r = ftTgt.getBoundingClientRect(), w = bub.offsetWidth, h = bub.offsetHeight, g = 30, M = 6;
  const pw = $('popwin'), avoid = [main, ...ex].map(b => ({ l: b[0], t: b[1], r: b[0] + b[2], b: b[1] + b[3] }));
  if (pw && pw.getClientRects().length && document.body.matches('.pop-bag,.pop-q')) { const q = pw.getBoundingClientRect(); avoid.push({ l: q.left, t: q.top, r: q.right, b: q.bottom }); }
  const hit = (x, y) => avoid.find(a => x < a.r + 4 && x + w > a.l - 4 && y < a.b + 4 && y + h > a.t - 4);
  const cy = r.top + r.height / 2 - 40, cx = r.left + r.width / 2 - w / 2;   // 40 = wysokość strzałki bocznej od góry dymku
  const cands = [['right', r.right + g, cy], ['below', cx, r.bottom + g], ['left', r.left - g - w, cy], ['above', cx, r.top - g - h]];
  let pick = null;
  for (const [side, x0, y0] of cands) {
    let x = side === 'right' || side === 'left' ? x0 : Math.max(M, Math.min(innerWidth - w - M, x0)), y = side === 'below' || side === 'above' ? y0 : Math.max(M, Math.min(innerHeight - h - M, y0)), far = false, a;
    for (let k = 0; k < 6 && (a = hit(x, y)); k++) { far = true; if (side === 'right') x = a.r + g; else if (side === 'left') x = a.l - g - w; else if (side === 'below') y = a.b + g; else y = a.t - g - h; }
    if (!hit(x, y) && x >= M && y >= M && x + w <= innerWidth - M && y + h <= innerHeight - M) { pick = [side, x, y, far]; break; }
  }
  if (!pick) pick = ['below', Math.max(M, Math.min(innerWidth - w - M, cx)), Math.max(M, Math.min(innerHeight - h - M, r.bottom + g)), false];
  const [side, x, y, far] = pick;
  bub.className = 'tf-' + side + (far ? ' tf-far' : '');
  bub.style.left = x + 'px'; bub.style.top = y + 'px';
  bub.style.setProperty('--ax', Math.max(20, Math.min(w - 44, r.left + r.width / 2 - x - 12)) + 'px');   // strzałka nad / pod środkiem celu
  bub.style.setProperty('--ay', Math.max(16, Math.min(h - 40, r.top + r.height / 2 - y - 12)) + 'px');   // strzałka boczna na wysokości środka celu
}
let ftT = 0;
const ftLoop = t => { if ((me.tutFight === 1 || me.tutFight === 3 || me.tutBest === 1 || me.tutQs === 1 || me.tutAb === 1 || me.tutAbLv === 1 || me.tutAbLv === 3 || me.tutPas === 1 || me.tutCook === 1 || me.tutQuest === 1 || me.tutClaim === 1 || me.tutCraft === 1 || me.tutFish === 1) && (!(ftTgt && ftTgt.isConnected) || t - ftT > 150)) { ftT = t; renderFightTut(); } else placeFightTut(); requestAnimationFrame(ftLoop); };
requestAnimationFrame(ftLoop);   // start w następnej klatce (expRes itd. są zadeklarowane niżej w module); co 150 ms ponowne sprawdzenie kroku (np. otwarcie plecaka nie woła render()); brak celu → szukaj co klatkę
document.head.insertAdjacentHTML('beforeend', `<style>
/* Dread Howl (umiejętność przeciwnika): krótki czerwony błysk wroga */
.eskfx{animation:eskfx .6s steps(6)}@keyframes eskfx{0%,100%{filter:none}35%{filter:drop-shadow(0 0 8px #e53935) brightness(1.35)}}
#tutdim{position:fixed;inset:0;width:100%;height:100%;z-index:58;pointer-events:none}#tutdim path{fill:rgba(8,5,3,.74)}
#tuthole,.tutx{position:fixed;z-index:58;pointer-events:none;border:4px solid #ffd27a;box-shadow:0 0 0 8px rgba(255,210,122,.25)}
.tutx{border-color:rgba(255,210,122,.55);box-shadow:none}
#tutfb{position:fixed;z-index:59;width:360px;padding:18px 22px;font-size:21px;line-height:1.25;color:#f1e4c8;background:#2a1d14;border:4px solid #0d0906;box-shadow:inset 0 0 0 3px #7a5530,inset 0 0 0 6px #3b2a1c,0 10px 0 rgba(0,0,0,.45)}
#tutfb b{color:inherit;font-weight:normal}
#tutfb .st{font-size:16px;color:#a08c6a;margin-bottom:6px;letter-spacing:1px}
#tutfb .ft{display:flex;justify-content:space-between;align-items:center;margin-top:12px}
#tutfb .ft button{font:inherit;font-size:17px;color:#a08c6a;background:none;border:0;padding:0;min-width:0;cursor:url(assets/ui/cursor_t1_hover.png) 1 1,pointer;box-shadow:none}
#tutfb .ft button:hover{color:#f1e4c8}
#tutfb .ft button::before,#tutfb .ft button::after{display:none!important}
#tutfb .ft button{white-space:nowrap}
/* przycisk Understood / Got it pod kropkami – czerwony jak Collect / Auto */
#tutfb .nxr{display:flex;justify-content:center;margin-top:12px}
#tutfb .nxr .nx{font:inherit;font-size:18px;text-transform:uppercase;letter-spacing:.05em;min-width:0;padding:8px 22px 10px;cursor:url(assets/ui/cursor_t1_hover.png) 1 1,pointer;background:var(--act,#87434d);color:var(--acttx,#fbf0ea);border:2px solid #000;border-radius:3px;box-shadow:inset 0 2px 0 var(--acthi,#c07a83),inset 0 -4px 0 var(--actlo,#45202a)}
#tutfb .nxr .nx:hover{background:var(--acthov,#954e58)}#tutfb .nxr .nx:active{translate:0 3px}#tutfb .nxr .nx::before,#tutfb .nxr .nx::after{display:none!important}
#tutfb .dots{display:flex;gap:6px}#tutfb .dots i{width:10px;height:10px;background:#5a3e24;display:block}#tutfb .dots i.on{background:#ffd27a}
#tutfb::before{content:"";position:absolute;border:12px solid transparent}
#tutfb.tf-right::before{right:100%;top:var(--ay,28px);border-left:0;border-right-color:#7a5530}
#tutfb.tf-left::before{left:100%;top:var(--ay,28px);border-right:0;border-left-color:#7a5530}
#tutfb.tf-far::before{display:none}
#tutfb.tf-below::before{bottom:100%;left:var(--ax,40px);border-top:0;border-bottom-color:#7a5530}
#tutfb.tf-above::before{top:100%;left:var(--ax,40px);border-bottom:0;border-top-color:#7a5530}
body.tut-tip #tip,body.tut-tip #tip2{z-index:61!important;box-shadow:0 0 0 4px #ffd27a,0 0 0 10px rgba(255,210,122,.25)!important}
</style>`);

function addCatch(id, n) {
  fishing.count = fishing.count || {}; fishing.pedia = fishing.pedia || {};
  fishing.count[id] = pediaCount(id) + n;
  let t;
  while ((t = PEDIA_TIERS[pediaStep(id)]) && pediaCount(id) >= t.n) {
    fishing.pedia[id] = pediaStep(id) + 1;
    if (t.sp) fishing.sp = (fishing.sp || 0) + t.sp;
    if (t.fp) fishing.pediaFp = (fishing.pediaFp || 0) + t.fp;
    const nm = FISH.find(x => x.id === id).name;
    say(`<b>Fishpedia:</b> ${t.n} ${nm} caught! ${rewardTxt(t)}`, 'crit');
    fxQueue.push({ k: 'pedia', txt: `Fishpedia: ${t.n} ${nm}`, sub: rewardTxt(t) });
    if (offlineLog) offlineLog.pedia.push(`<b>${t.n} ${nm}</b>: ${rewardTxt(t)}`);
  }
}
// FISHPEDIA w bocznej liście „Fish selection”: pod każdą złowioną rybą licznik i cienki pasek do następnego progu.
// Dymek: wszystkie progi z ✔ i nagrodami. Ryby nigdy nie złowione – bez paska (dalej „???”).
function pediaLine(f) {
  if (!fishTabsOn() || !pediaCount(f.id)) return '';
  const c = pediaCount(f.id), st = pediaStep(f.id), t = PEDIA_TIERS[st], prev = st ? PEDIA_TIERS[st - 1].n : 0;
  const tip = `<b>Fishpedia: ${f.name}</b>Caught: ${c}` + PEDIA_TIERS.map((x, i) => `<br>${i < st ? '<span style=\'color:#3fdc3f\'>✔</span>' : '<span style=\'color:var(--mut)\'>○</span>'} ${x.n} caught: ${rewardTxt(x)}`).join('');
  return `<div data-tip="${tip}" style="cursor:help;margin-top:3px;width:120px">`
    + (t ? `<div class="xpbar" style="height:5px;margin:0"><i style="width:${Math.min(100, (c - prev) / (t.n - prev) * 100)}%;background:var(--ac)"></i></div><small style="color:var(--mut);font-size:14px">📖 ${c} / ${t.n}</small>`
         : `<small style="color:#f2c200;font-weight:700;font-size:14px">📖 ${c} · Complete</small>`) + `</div>`;
}
window.toggleFishBonuses = v => { __set_fbOpen(v === undefined ? !fbOpen : v); if (fbOpen) __set_sdOpen(false); render(); };
// CZAS ŁOWIENIA: losowo w zakresie ryby (FISH[].t, np. Carp 10–20 s, Leviathan 25–35 s) × (1 − % skrócenia z drzewka i setów); min. MIN_CATCH s.
// Skrócenie „Fishing time -X%” jest PROCENTOWE (działa tak samo na każdej rybie); łącznie maks. 90%.
// Wędki NIE skracają czasu. BASE_MIN / BASE_MAX – zapas, gdyby ryba nie miała t.
const BASE_MIN = 7, BASE_MAX = 14, MIN_CATCH = 2;   // czasy ryb (FISH[].t) skrócone o 30% (zaokrąglone do pełnych sekund)
const fishT = f => (f && f.t) || [BASE_MIN, BASE_MAX];
const timeCut = () => Math.min(90, fub().time + setFx().time + gearFx().time);   // −% czasu łowienia z drzewka i bonusów setowych
const catchSecs = (base, f) => Math.max(MIN_CATCH, base * (1 - timeCut() / 100));
// zakres czasu łowienia ryby, np. „6.4–12.8 s” (tabela „i”)
const catchRange = f => { const a = pct1(catchSecs(fishT(f)[0], f)), b = pct1(catchSecs(fishT(f)[1], f)); return a === b ? `${a} s` : `${a}–${b} s`; };
// szanse PO bonusie FP (maks. 100%). Pulsowanie wymaga Basic Training (bez niego 0%).
const effDouble = () => Math.min(100, doubleCatch());
// BYCATCH: szansa, że przy braniu wpadnie DODATKOWO losowa GORSZA ryba (niżej na liście FISH niż łowiona).
// Bazowo 0%; źródła: drzewko (fub().bycatch) i bonusy setowe (setFx().bycatch). Na Crucian Carp zawsze 0% (nie ma gorszej ryby).
// Bycatch NIE losuje special dropów tej ryby; liczy się do Fishpedii.
const bycatchBase = () => fub().bycatch + setFx().bycatch + gearFx().bycatch;
const effBycatch = f => !f || FISH.indexOf(f) <= 0 ? 0 : Math.min(100, bycatchBase());
// TRIPLE CATCH: szansa na 3 sztuki łowionej ryby naraz (losowana przed Double Catch; jeśli wypadnie – Double Catch już nie). Bazowo 0%.
const effTriple = () => Math.min(100, fub().triple + setFx().triple + gearFx().triple);
// TREASURE CHANCE: szansa przy braniu na Sunken Chest (skrzynia z rybami, otwierana kliknięciem w plecaku). Bazowo 0%.
const effTreasure = () => Math.min(100, fub().treasure + setFx().treasure + gearFx().treasure);
// SUNKEN CHEST: przedmiot (stos qty). Otwarcie: 1–3 losowe gatunki ryb, każdy po 5–10 sztuk – tylko do NAJLEPSZEJ ryby, jaką gracz
// KIEDYKOLWIEK ZŁOWIŁ (fishing.caught; samo FP się nie liczy – kto nie złowił Catfisha, nie dostanie go ze skrzyni; brak złowionych = Crucian Carp).
// Ryby ze skrzyni nie liczą się do Fishpedii i nie losują dropów. Otwarcie: animacja – ryby wylatują z komórki skrzyni do swoich komórek.
const CHEST = { name: 'Sunken Chest', r: 2, val: 100, e: '🧰', img: 'materials/sunken_chest.png' };   // pixel art 16×16 (plik 64×64); emoji = zapas, gdy brak pliku
const chestIco = px => `<img class="px" src="${ASSETS_DIR}/${CHEST.img}" alt="" style="width:${px}px;height:${px}px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:${Math.round(px * 0.68)}px\\'>${CHEST.e}</span>'">`;
const makeChest = () => ({ isChest: 1, sl: 'chest', r: CHEST.r, name: CHEST.name, qty: 1, val: CHEST.val, s: {} });
function giveChest() {
  const have = inv.find(x => x.isChest);
  if (have) { have.qty = (have.qty || 1) + 1; have.fresh = 1; } else { const c = makeChest(); c.fresh = 1; inv.push(c); }
}
const CHEST_MAT_CHANCE = 0.2;
const CHEST_MATS = { fish_cod: 'eye_of_cod', fish_catfish: 'catfish_scale', fish_barracuda: 'barracuda_fang', fish_anglerfish: 'light_of_anglerfish', fish_shark: 'shark_fin', fish_leviathan: 'pearl_of_the_deep' };
function openChest(n) {
  const i = inv[n];
  const top = Math.max(0, ...FISH.map((g, j) => fishing.caught && fishing.caught[g.id] ? j : 0)), pool = FISH.slice(0, top + 1);
  const kinds = Math.min(pool.length, 1 + Math.floor(Math.random() * 3)), pick = [...pool].sort(() => Math.random() - 0.5).slice(0, kinds);
  const cell = document.querySelector(`#inv [data-n="${n}"]`), from = cell ? cell.getBoundingClientRect() : null;   // pozycja skrzyni przed przebudową plecaka
  if (i.qty > 1) i.qty--; else inv.splice(n, 1);
  const res = pick.map(f => { const q = 5 + Math.floor(Math.random() * 6); for (let j = 0; j < q; j++) giveMatQuiet(f.id); return { f, q }; });
  // 20%: dodatkowo 1 materiał z ryby – tylko z ryb złowionych choć raz (Eye of Cod, Catfish Scale, Barracuda Fang, Light of Anglerfish, Shark Fin, Pearl of the Deep)
  const mats = Object.keys(CHEST_MATS).filter(fid => fishing.caught && fishing.caught[fid]).map(fid => CHEST_MATS[fid]);
  if (mats.length && Math.random() < CHEST_MAT_CHANCE) { const m = mats[Math.floor(Math.random() * mats.length)]; giveMatQuiet(m); res.push({ f: { id: m, name: MATS[m].name }, q: 1 }); }
  say(`Opened <b class="t${CHEST.r}">${CHEST.name}</b>: ${res.map(({ f, q }) => `+${q} <b class="t${MATS[f.id].r || 0}">${f.name}</b>`).join(', ')}`, 'crit');
  render();
  if (from) chestBurst(from, res);
}
// ANIMACJA OTWARCIA: skrzynia podskakuje i błyska, z jej komórki wystrzeliwują ryby (do 4 na gatunek) – najpierw w górę wachlarzem,
// potem lecą do swoich komórek w plecaku (komórka podskakuje); nad skrzynią po kolei napisy „+7 Cod”.
function chestBurst(from, res) {
  const L = fxLayer(), cx = from.left + from.width / 2, cy = from.top + from.height / 2;
  const flash = document.createElement('div'); flash.className = 'fx-chestopen'; flash.innerHTML = chestIco(56);
  flash.style.left = cx + 'px'; flash.style.top = cy + 'px'; L.appendChild(flash); setTimeout(() => flash.remove(), 700);
  let k = 0;
  res.forEach(({ f, q }, gi) => {
    const n = inv.findIndex(x => x.mat && x.sl === f.id), cell = n >= 0 ? document.querySelector(`#inv [data-n="${n}"]`) : null;
    const b = (cell || $('invcard')).getBoundingClientRect(), tx = b.left + b.width / 2, ty = b.top + b.height / 2;
    for (let j = 0; j < Math.min(q, 4); j++, k++) {
      const e = document.createElement('div'); e.className = 'fx-fly'; e.style.width = e.style.height = '40px'; e.innerHTML = matIco(f.id, 40, 30);
      e.style.left = (cx - 20) + 'px'; e.style.top = (cy - 20) + 'px'; e.style.opacity = '0'; L.appendChild(e);
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, dist = 60 + Math.random() * 50, px = Math.cos(ang) * dist, py = Math.sin(ang) * dist;
      e.animate([
        { transform: 'translate(0,0) scale(.3) rotate(0deg)', opacity: 0 },
        { transform: `translate(${px}px,${py}px) scale(1) rotate(${(Math.random() - 0.5) * 60}deg)`, opacity: 1, offset: .4 },
        { transform: `translate(${tx - cx}px,${ty - cy}px) scale(.5) rotate(0deg)`, opacity: .3 }
      ], { duration: 900, delay: k * 70, easing: 'ease-in-out', fill: 'both' }).onfinish = () => {
        e.remove(); const c = n >= 0 ? document.querySelector(`#inv [data-n="${n}"]`) : null;
        if (c) { c.classList.remove('fx-pop'); void c.offsetWidth; c.classList.add('fx-pop'); }
      };
    }
    floatText(`<span style="color:${MATS[f.id].r ? RCOL(MATS[f.id].r) : '#fff'}">+${q} ${f.name}</span>`, cx, from.top - 6 - gi * 22, false, 150 + gi * 250);
  });
}
document.head.insertAdjacentHTML('beforeend', '<style>.fx-chestopen{position:absolute;transform:translate(-50%,-50%);font-size:40px;filter:drop-shadow(0 0 10px #f2c200);animation:chestopen .7s ease-out forwards}'
  + '@keyframes chestopen{0%{transform:translate(-50%,-50%) scale(1)}25%{transform:translate(-50%,-60%) scale(1.35) rotate(-8deg)}45%{transform:translate(-50%,-50%) scale(1.2) rotate(8deg)}100%{transform:translate(-50%,-50%) scale(1.6);opacity:0}}</style>');
const effPulse = () => fub().glowUnlock ? Math.min(1, PULSE_CHANCE + fub().glow / 100) : 0;
// LISTA BONUSÓW: [nazwa, wartość, dymek z rozbiciem]. Nowy bonus = nowy wiersz tutaj.
// BONUSY SETOWE: ile części danego setu jest założonych (strona 2 ekwipunku) i suma aktywnych efektów
// ALL_SETS = sety wędkarskie (FISH_SETS, strona 2 – eq2) + bojowe (GEAR_SETS, strona 1 – eq1)
const ALL_SETS = Object.assign({}, FISH_SETS, GEAR_SETS);
const setEq = k => GEAR_SETS[k] ? eq1 : eq2;
const setOf = i => i && i.fixed ? Object.keys(ALL_SETS).find(k => ALL_SETS[k].pieces.includes(i.fixed)) : null;
const setCount = k => ALL_SETS[k].pieces.filter(p => Object.values(setEq(k)).some(i => i && i.fixed === p)).length;
// BONUSY Z PRZEDMIOTÓW (strona 2 ekwipunku): fx z FIXED_ITEMS / UNIQUES (data.js) oraz ROD_TIERS / HOOK_TIERS (fishing.js, wg rzadkości)
const itemFx = i => !i || !i.isFishGear ? null : i.fixed ? FIXED_ITEMS[i.fixed] && FIXED_ITEMS[i.fixed].fx : i.unique ? UNIQUES[i.unique] && UNIQUES[i.unique].fx
  : i.sl === 'weapon' ? ROD_TIERS[i.r] && ROD_TIERS[i.r].fx : i.sl === 'hook' ? HOOK_TIERS[i.r] && HOOK_TIERS[i.r].fx : null;
const gearFx = () => {
  const t = { time: 0, dbl: 0, bycatch: 0, triple: 0, treasure: 0 };
  Object.values(eq2).forEach(i => { const f = itemFx(i); if (f) for (const e in f) t[e] += f[e]; });
  return t;
};
// linie bonusów w dymku przedmiotu (zielone, pod FP)
const FX_TXT = { time: v => `Fishing time -${v}%`, dbl: v => `+${v}% Double Catch`, triple: v => `+${v}% Triple Catch`, treasure: v => `+${v}% Treasure chance`, bycatch: v => `+${v}% Bycatch chance` };
const fxLines = i => { const f = itemFx(i); return f ? Object.keys(f).map(e => `<br><span style="color:#3fdc3f">${FX_TXT[e](f[e])}</span>`).join('') : ''; };
const setFx = () => {
  const t = { time: 0, dbl: 0, bycatch: 0, triple: 0, treasure: 0 };
  for (const k in FISH_SETS) { const c = setCount(k); FISH_SETS[k].bonus.forEach(b => { if (c >= b.n) for (const e in b.eff) t[e] += b.eff[e]; }); }
  return t;
};
// dymek przedmiotu z setu (styl WoW): nazwa setu (x/4), części (założone – kolor tekstu, brakujące – szare), bonusy (aktywne zielone, nieaktywne szare)
const setTip = i => {
  const k = setOf(i); if (!k) return '';
  const S = ALL_SETS[k], c = setCount(k), worn = p => Object.values(setEq(k)).some(x => x && x.fixed === p);
  return `<br><br><b style="color:#e69500">${S.name} (${c}/${S.pieces.length})</b>`
    + S.pieces.map(p => `<br><span style="color:${worn(p) ? 'var(--tx)' : 'var(--mut)'};${worn(p) ? '' : 'opacity:.7'}">${FIXED_ITEMS[p].name}</span>`).join('')
    + '<br>' + S.bonus.map(b => `<br><span style="color:${c >= b.n ? '#3fdc3f' : 'var(--mut)'}">(${b.n}) Set: ${b.d}</span>`).join('');
};
// CZAS BRANIA wybranej ryby – NIE bonus, tylko informacja: osobny blok NAD tabelą bonusów (inny wygląd: ikona ⏱, neutralny kolor)
const catchTimeTip = f => `<b>Time per catch</b>Base (${f ? f.name : ''}): ${fishT(f)[0]}–${fishT(f)[1]} s`
  + (timeCut() ? `<br>Fishing time reduction: -${pct1(timeCut())}%` : '') + `<br><span style='color:var(--mut)'>Minimum ${MIN_CATCH} s</span>`;
const fishBonusRows = () => {
  const f = FISH.find(x => x.id === fishing.sel), mut = t => `<br><span style='color:var(--mut)'>${t}</span>`;
  const split = (name, base, src, eff, cap) => `<b>${name}</b>${pct1(base)}% (${src})` + (pct1(base) > pct1(eff) ? mut(`Capped at ${cap}%`) : '');
  return [
    // osobny wiersz: łączne procentowe skrócenie czasu łowienia (drzewko + sety), z rozbiciem w dymku
    ['Fishing time reduction', timeCut() ? `-${pct1(timeCut())}%` : '0%', `<b>Fishing time reduction</b>Shortens every catch by this percent.`
      + `<br>Skill Tree: -${pct1(fub().time)}%<br>Gear: -${pct1(gearFx().time)}%<br>Set bonus: -${pct1(setFx().time)}%` + mut('Max -90%')],
    ['Double catch', `${pct1(effDouble())}%`, split('Double catch', doubleCatch(), 'Skill Tree + gear + set bonus', effDouble(), 100)],
    ['Triple catch', `${pct1(effTriple())}%`, `<b>Triple catch</b>Chance to catch three fish at once.<br>${pct1(effTriple())}% (Skill Tree + gear + set bonus)` + mut('Rolled before Double catch.')],
    ['Treasure chance', `${pct1(effTreasure())}%`, `<b>Treasure chance</b>Chance to find a Sunken Chest with each catch.<br>${pct1(effTreasure())}% (Skill Tree + gear + set bonus)` + mut('A chest holds 1–3 kinds of fish, 5–10 each.')],
    ['Bycatch chance', `${pct1(effBycatch(f))}%`, `<b>Bycatch chance</b>Chance to also catch a random lower fish.<br>${FISH.indexOf(f) <= 0 ? `<span style='color:var(--mut)'>Not possible on ${f ? f.name : 'this fish'} (no lower fish).</span>` : `${pct1(bycatchBase())}% (Skill Tree + gear + set bonus)`}`
      + mut('Bycatch fish do not roll special drops.<br>Counts toward Fishpedia.')],
    // wiersz pulsowania widać dopiero po Basic Training (Fishing Guide = niespodzianka)
    ...(fub().glowUnlock ? [['Glowing fish chance', `${pct1(effPulse() * 100)}%`, split('Glowing fish chance', PULSE_CHANCE * 100 + fub().glow, 'base', effPulse() * 100, 100)]] : [])
  ];
};

// PLANSZA DRZEWKA ŁOWIENIA – kopia zwykłych Skills: kontener .upg-tree-container (380 px), przeciąganie myszką, przybliżanie kółkiem.
// Plansza ma rozmiar ości (F_BW × F_BH); na start Basic Training jest przy lewej krawędzi okna. Własny stan przesuwania / przybliżenia.
// Budowana RAZ, potem tylko aktualizacja stanów nodów.
const F_PAD = 90, F_BW = Math.max(...FUPG.map(n => n.x)) + 2 * F_PAD, F_BH = 2 * (Math.max(...FUPG.map(n => Math.abs(n.y))) + F_PAD);
const F_OX = F_PAD, F_OY = F_BH / 2;   // pozycja (0,0) na planszy
let fPanX = 0, fPanY = 0, fZoom = 1, fDrag = null, fPanMoved = false, fPanInit = false;
// zasięg przesuwania (px przy zoomie 1): cała ość + zapas, żeby skrajne węzły (Basic Training, głowa) dało się przewinąć aż na środek okna i dalej
const F_EXT = { x: F_BW / 2 + 100, y: F_BH / 2 + 60 };
const fClamp = () => { fPanX = Math.max(-F_EXT.x * fZoom, Math.min(F_EXT.x * fZoom, fPanX)); fPanY = Math.max(-F_EXT.y * fZoom, Math.min(F_EXT.y * fZoom, fPanY)); };
const fApply = () => { const c = $('ftContent'); if (c) c.style.transform = `translate(${fPanX}px,${fPanY}px) scale(${fZoom})`; };
document.addEventListener('mousemove', e => {
  if (!fDrag) return;
  const dx = e.clientX - fDrag.x, dy = e.clientY - fDrag.y;
  if (Math.abs(dx) + Math.abs(dy) > 4) fPanMoved = true;
  fPanX = fDrag.px + dx; fPanY = fDrag.py + dy; fClamp(); fApply();
  const tip = $('tip'); if (tip) tip.style.display = 'none'; tip2.style.display = 'none';
});
document.addEventListener('mouseup', () => { if (fDrag) { fDrag = null; setTimeout(() => { fPanMoved = false; }, 0); } });
// klasy węzła: center (Basic Training), fkey (keystone – kręgosłup), fl-t / fl-g (żebra)
// RAMKI: wszystko, co idzie środkiem (kręgosłup i keystones) – pomarańczowe; żebra w górę i w dół – żółte
const fNodeCls = n => `upg-node${n.center ? ' center-node' : ''}${n.k === 's' ? ' small' : ''}${n.k === 'key' ? ' fkey' : ''}${n.lane === 't' || n.lane === 'g' ? ' fl-' + n.lane : ''}`;
document.head.insertAdjacentHTML('beforeend', '<style>'
  + '#fish-tree .upg-node.fkey{border-color:#e8793a!important;box-shadow:0 0 12px 2px #e8793a77}'
  + '#fish-tree .upg-node.fl-t,#fish-tree .upg-node.fl-g{border-color:#f2c200!important}'
  + '</style>');
function renderFishTree() {
  let box = $('fish-tree');
  if (!box) {
    box = document.createElement('div'); box.id = 'fish-tree'; box.style.marginTop = '8px';
    const X = F_OX, Y = F_OY;
    const nodes = FUPG.map(n => `<div class="${fNodeCls(n)}" data-fid="${n.id}" style="left:${X + n.x}px;top:${Y + n.y}px"><span class="ic">${n.ic}</span>`
      // licznik rang przy Basic Training i węzłach do kupienia (zapowiedzi i kręgosłup bez licznika)
      + (n.k === 's' || (n.ph && n.k !== 'key') ? '</div>' : `<div class="rkb" style="position:absolute;right:-9px;bottom:-9px;min-width:26px;padding:1px 4px;border-radius:7px;background:#120d08;border:1.5px solid #a39880;color:#a39880;font-size:14px;font-weight:800;line-height:14px;text-align:center;box-shadow:0 0 4px #000;z-index:1"></div></div>`)).join('');
    // linie: prosto od węzła wymaganego (req) do węzła; wszystkie w jednym kolorze (jak w zwykłych Skills)
    const lines = FUPG.filter(n => n.req).map(n => { const q = FUPG.find(x => x.id === n.req);
      return `<line data-fln="${q.id}|${n.id}" x1="${X + q.x}" y1="${Y + q.y}" x2="${X + n.x}" y2="${Y + n.y}" class="upg-line off"></line>`; }).join('');
    box.innerHTML = `<small style="color:var(--mut)">Mouse wheel: zoom · drag: pan the board</small><div class="upg-tree-container" id="ftContainer" style="margin-top:6px"><div class="upg-tree-content" id="ftContent" style="left:50%;top:50%;width:${F_BW}px;height:${F_BH}px;margin:${-F_BH / 2}px 0 0 ${-F_BW / 2}px"><svg class="upg-svg-lines" viewBox="0 0 ${F_BW} ${F_BH}">${lines}</svg>${nodes}</div></div>`;
    ($('fish-live') || $('body-fish')).after(box);
    const cont = $('ftContainer');
    cont.onmousedown = e => { e.preventDefault(); fPanMoved = false; fDrag = { x: e.clientX, y: e.clientY, px: fPanX, py: fPanY }; };
    cont.onwheel = e => {
      e.preventDefault();
      // przybliżanie względem środka widoku (jak w zwykłych Skills)
      const z0 = fZoom; fZoom = e.deltaY < 0 ? Math.min(2.5, fZoom + 0.15) : Math.max(0.5, fZoom - 0.15);
      const k = fZoom / z0; fPanX *= k; fPanY *= k; fClamp(); fApply();
    };
    fApply();
  }
  box.style.display = view === 'fish' && ftOpen ? 'block' : 'none';
  if (box.style.display === 'none') return;
  // pierwsze otwarcie: Basic Training przy lewej krawędzi okna (110 px od brzegu)
  if (!fPanInit) { const cw = $('ftContainer').clientWidth; if (cw) { fPanInit = true; fPanX = 110 - cw / 2 - (F_OX - F_BW / 2); fClamp(); fApply(); } }
  // stany nodów (jak w zwykłych Skills): bought = wymaksowany, avail = można kupić, disabled = brak punktów / wymagań
  const skTitle = t => `<b style='font-size:23px;margin-bottom:2px'>${t}</b>`, skRank = t => `<div style='color:#a39880;font-size:15px;margin-bottom:6px'>${t}</div>`;
  FUPG.forEach(n => {
    const el = box.querySelector(`[data-fid="${n.id}"]`); if (!el) return;
    const r = fRank(n.id), mx = n.max || 1, st = fMaxed(n) ? 'bought' : fCanBuy(n) ? 'avail' : (r ? 'bought' : 'disabled');
    el.className = `${fNodeCls(n)} ${st}`;
    el.onclick = fCanBuy(n) ? () => window.buyFishNode(n.id) : null;
    const b = el.querySelector('.rkb');
    if (b) { const c = r >= mx ? '#f2c200' : r ? '#ffffff' : '#a39880'; b.textContent = `${r}/${mx}`; b.style.borderColor = c; b.style.color = c; }
    // wymóg wydanych punktów (keystones): na zielono, gdy spełniony, na czerwono, gdy nie
    const spentReq = n.minSpent ? `<div style='margin-top:8px;color:${fSpent() >= n.minSpent ? '#3fdc3f' : '#e53935'}'>Requires ${n.minSpent} points spent in this tree (${Math.min(fSpent(), n.minSpent)}/${n.minSpent})</div>` : '';
    // zapowiedź: tylko nazwa ścieżki i „coming soon” (+ wymóg punktów przy keystone)
    if (n.ph) { el.dataset.tip = skTitle(n.n) + (mx > 1 ? skRank(`Rank 0/${mx}`) : '') + `<div style='color:#a39880'>${n.d()}</div>` + spentReq; return; }
    // dymek w stylu WoW: nazwa, ranga (duże), obecny efekt, „Next rank:”, koszt
    el.dataset.tip = skTitle(n.n) + (mx > 1 ? skRank(`Rank ${r}/${mx}`) : '') + `<div style='color:#ffd100'>${n.d(Math.max(1, r))}</div>`
      + (r && r < mx ? `<div style='margin-top:12px;font-weight:700;color:#fff'>Next rank:</div><div style='color:#ffd100'>${n.d(r + 1)}</div>` : '')
      + spentReq + (fMaxed(n) ? '' : `<div style='margin-top:12px;color:#3fdc3f'>Cost: 1 Fishing Skill Point</div>`);
  });
  // linia świeci, gdy oba końce są kupione
  box.querySelectorAll('[data-fln]').forEach(l => { const [a, b] = l.dataset.fln.split('|'), on = fRank(a) > 0 && fRank(b) > 0; l.classList.toggle('on', on); l.classList.toggle('off', !on); });
}

const isBoss = m => ALL_LOCS.some(l => l.mobs[l.mobs.length - 1] === m);
// IKONY DEBUFFÓW w prawym górnym rogu okna walki (zamiast wpisów w logu). Curse of Frailty nie ma ikony.
// st = stosy (liczba w prawym dolnym rogu, tylko dla debuffów, które się kumulują), tip = opis w dymku
const DEBUFFS = {
  // buff Call to Arms i morphów: ta sama ikona co umiejętność (assets/skills/abilities, ścieżka względem folderu curses)
  fury: ['../abilities/ab_fury', 'Call to Arms', '📯'], cry: ['../abilities/ab_fury_cry', 'Battlecry', '📯'], rfury: ['../abilities/ab_fury_free', 'Rally', '🚩'],
  // mdeath / crip: morphy Pommel Strike (Marking Strike / Crippling Strike)
  stun: ['debuff_stun', 'Stunned', '💫'], mdeath: ['debuff_mark_of_death', 'Mark of Death', '🎯'], crip: ['debuff_crippled', 'Crippled', '🩼'], rend: ['curse_lacerate', 'Bleeding', '🩸'],   // Earthshaker / Skullsplitter (brak pliku → emoji)   // buff gracza (brak pliku → 📯)
  sunder: ['curse_sunder', 'Curse of Frailty'], exhaust: ['curse_cripple', 'Curse of Withering'], expose: ['curse_exposed', 'Exposed Weakness'], mark: ['curse_shadow_mark', 'Curse of the Void'], agony: ['curse_agony', 'Torment'], warcry: ['skill_war_cry', 'War Cry', '📯'], rage: ['skill_rage_within', 'Rage Within', '😤'], frenzy: ['skill_relentless_fury', 'Blood Frenzy', '🩸'], fervor: ['skill_battle_fervor', 'Battle Fervor', '🔥'],
  intim: ['debuff_intimidated', 'Intimidated', '😨'],
  reap: ['curse_terror', 'Terror'], fire: ['skill_combustion', 'Fire Energy', '🔥'], water: ['skill_tidal_renewal', 'Water Energy', '💧'], tide: ['skill_soothing_tide', 'Soothing Tide', '🌊'], burn: ['skill_lingering_flames', 'Burning', '♨️'], bolt: ['skill_lightning_bolt', 'Lightning Energy', '⚡'], bleed: ['curse_lacerate', 'Bleeding'], doom: ['curse_death', 'Death Sentence']
};
// id = 'debuffs' (wróg, prawy górny róg) albo 'pbuffs' (gracz, lewy górny róg) – ta sama ikona, stosy i dymek
function renderAuras(id, list) {
  let el = $(id);
  if (!el) {
    el = document.createElement('div'); el.id = id;
    el.style.cssText = `position:absolute;top:6px;${id === 'pbuffs' ? 'left' : 'right'}:8px;display:flex;gap:4px;z-index:2`;
    $('fightbox').appendChild(el);
  }
  // pod wierszem Back / Victory (wyprawa) – ikony nie zasłaniają przycisku; bez tego wiersza (lochy) jak dawniej 6 px od góry
  { const fr = $('fbackrow'); let t = fr && fr.style.display !== 'none' ? fr.offsetTop + fr.offsetHeight + 4 : 6;
    // debuffy wroga (prawy górny róg) pod licznikiem DMG / TURN – licznik ich nie zasłania
    const lw = $('logwrap'); if (id === 'debuffs' && lw && lw.parentElement === FIGHTBOX && lw.offsetHeight) t = Math.max(t, lw.offsetTop + lw.offsetHeight + 4);
    // debuffy wroga zawsze pod ikonami „i” / skrzynia (prawy górny róg) – ikony ich nie zasłaniają (także w lochu)
    const ib = $('infobtn'); if (id === 'debuffs' && ib && ib.parentElement === FIGHTBOX && ib.offsetHeight) t = Math.max(t, ib.offsetTop + ib.offsetHeight + 4);
    el.style.top = t + 'px'; }
  // obwódka: czerwona = debuff na wrogu, zielona = buff gracza
  const bc = id === 'pbuffs' ? '#3fbf4f' : '#e53935', PDEB = ['intim'];   // PDEB: debuffy od wroga na graczu – też czerwona obwódka
  // ikony to pixel art 32×32 (plik 128 px = ×4) → wyświetlane dokładnie 32×32 (skala całkowita) bez wygładzania, żeby piksele były równe
  // STAŁA KOLEJNOŚĆ ikon (buffy i debuffy): ikona pojawiająca się / znikająca nie przestawia pozostałych
  const ORD = ['intim', 'stun', 'mdeath', 'crip', 'rend', 'fury', 'cry', 'rfury', 'warcry', 'rage', 'fervor', 'reap', 'bolt', 'fire', 'water', 'tide', 'sunder', 'exhaust', 'expose', 'mark', 'burn', 'bleed', 'doom', 'agony'];
  const pos = k => { const i = ORD.indexOf(k); return i < 0 ? 99 : i; };
  el.innerHTML = Object.entries(list || {}).sort((a, b) => pos(a[0]) - pos(b[0])).map(([k, v]) => `<div data-tip="<b>${DEBUFFS[k][1]}</b>${v.tip}" style="position:relative;box-sizing:content-box;width:32px;height:32px;border:2px solid ${PDEB.includes(k) ? '#e53935' : bc};border-radius:4px;overflow:hidden;box-shadow:0 0 4px #0008">`
    + `<img src="${ASSETS_DIR}/skills/curses/${DEBUFFS[k][0]}.png" alt="" style="display:block;width:32px;height:32px;image-rendering:pixelated" onerror="this.outerHTML='<span style=&quot;display:flex;align-items:center;justify-content:center;height:100%;font-size:18px&quot;>${DEBUFFS[k][2] || '✨'}</span>'">`
    + (v.st ? `<span style="position:absolute;right:2px;bottom:0;font-size:14px;font-weight:800;color:#fff;text-shadow:0 0 2px #000,0 0 3px #000,1px 1px 0 #000">${v.st}</span>` : '') + `</div>`).join('');
  refreshTip();   // jeśli kursor stoi na ikonie, dymek od razu pokazuje nowe wartości (bez ruszania myszką)
}
const renderDebuffs = deb => renderAuras('debuffs', deb);
const renderPBuffs = buf => renderAuras('pbuffs', buf);
// ZAPOWIEDŹ ataku specjalnego wroga (Bear – Double Swipe): pod wrogiem nazwa ataku + segmenty (jeden na turę); w = { name, on, of, full, tip } albo null = ukryta
const swipeBar = w => { const b = $('swb'); if (!b) return; b.style.visibility = w ? 'visible' : 'hidden'; b.classList.toggle('full', !!(w && w.full));
  if (w) { $('swn').textContent = w.name; $('sws').innerHTML = Array.from({ length: w.of }, (_, i) => `<u class="${i < w.on ? 'on' : ''}"></u>`).join(''); b.dataset.tip = w.tip; } else delete b.dataset.tip; refreshTip(); };
// Curse of Frailty: HP, z którym wróg zaczyna walkę (maks. HP zostaje pełne, np. 196/205)
const frailHp = max => Math.max(1, Math.round(max * (1 - (ub().efrail || 0) / 100)));
export { swipeBar, ALL_SETS, BASE_MAX, BASE_MIN, CHEST, CHEST_MATS, CHEST_MAT_CHANCE, DEBUFFS, FX_TXT, F_BH, F_BW, F_EXT, F_OX, F_OY, F_PAD, MIN_CATCH, addCatch, bycatchBase, catchRange, catchSecs, catchTimeTip, chestBurst, chestIco, effBycatch, effDouble, effPulse, effTreasure, effTriple, fApply, fClamp, fDrag, fNodeCls, fPanInit, fPanMoved, fPanX, fPanY, fZoom, fishBonusRows, fishT, frailHp, ftArenaAnim, ftExtra, ftLoop, ftMid, ftT, ftTgt, ftVis, fxLines, gearFx, giveChest, isBoss, itemFx, makeChest, openChest, pediaLine, placeFightTut, renderAuras, renderDebuffs, renderFightTut, renderFishTree, renderPBuffs, setCount, setEq, setFx, setOf, setTip, timeCut };
