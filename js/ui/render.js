// sloty ekwipunku, główny render, pętla łowienia, zakładanie i sprzedaż
import { dl, stxt, MAX_LVL, NAV_ICO, SKILL_COST, __set_lastLvl, __set_live, __set_lvlGo, __set_lvlWait, __set_treeExt, __set_treeKey, clampPan, descAt, dropTip, flashNav, ico, invIco, isMaxed, lastLvl, live, lvlGo, lvlTag, lvlWait, matIco, navLocks, rankOf, renderActSide, renderBuffs, renderFishSide, renderInfo, renderPortrait, reqOk, skillRefund, slotIco, spDot, treeExt, treeKey, xpNeed } from './items.js';
import { timberMig, boneRingMig, mammothMig, mig1207, isCraftEq, popSet, $, ASSETS_DIR, BAG, BAGS, BAG_CRAFT, bagOf, bagGot, canCraftBag, makeBag, FSPDS, FSPD_BASE, FSPD_UNL, BAG_SLOTS, BANNER, DISHES, GEAR_RECIPES, INV_START, LAY_NEW, PULSE_FROM, PULSE_TO, SCROLLS, UNLOCK, __set_bagPage, __set_craftQty, actsOn, bagPage, canCraftGear, canCraftScroll, craftQty, craftSel, craftTab, curDun, dProgOf, dunLvlOk, dunProg, eatFood, gearRecipeOf, giveMat, giveMatQuiet, goldAmt, goldIco, goldTgt, guideCap, guidesGot, invCap, invFree, invFullMsg, knowsRecipe, locOpen, matQty, mobOpen, newRecipes, renderCook, scrollIco, setHead, spIco, uiIco, updateCookBar, useScroll } from './core.js';
import { tkOpen, pediaCount, DESIGN_KINDS, HUNTER_SET, KING_SET, LURE_HOOD_ON, SPECIAL_DROPS, __set_holdGold, __set_sdOpen, checkSetFx, designItem, fSpent, fbOpen, fishSpDot, fishTabsOn, floatText, ftOpen, fub, fxLayer, fxQueue, holdGold, holdXp, knowsDesign, levelUpBurst, makeDesign, makeRecipe, releaseGold, renderTut, sayMute, sdOpen } from './fishing_fx.js';
import { CHEST, addCatch, catchRange, catchSecs, catchTimeTip, effBycatch, effDouble, effPulse, effTreasure, effTriple, fishBonusRows, fishT, frailHp, giveChest, isBoss, openChest, renderDebuffs, renderFightTut, renderFishTree, renderPBuffs, swipeBar } from './fishing_bonus.js';
import { RAGE_MAX, FIGHTBOX, __set_dpsHist, __set_heroBackT, abLvl, ultOf, abTrainable, applySettings, cost, dfight, dpsHist, dsel, dview, esc, heroBackT, hpPct, loreHtml, price, renderAbilTab, renderAtkSlot, renderBarAbils, renderSettings, renderXpSide, setDps, setRage } from './abilities.js';
import { DUN_TIX_GIFT, unl, unlInit, storySlots, curMob, dunDrops, dunFightBtn, dunTix, fmtCd, questEv, renderArt, renderQuestSide, seriesMax, seriesN } from './quests.js';
import { mobXp, winTag } from './combat.js';
import { againMain, renderBest, cmpGear, deadMob, dunRes, endExp, expRes, fightOn, heroIco, mobIco, mobImg, mobPick, refreshTip, seriesRun, seriesTot, skipFight } from './fight.js';
import { CRIT_C, CRIT_CAP, CRIT_K, HP_MUL, busy, currentZoom, der, dloc, dunMsgClosed, eact, eloc, eq1, eq2, equipPage, esel, fishing, gear, inv, lastMob, locUnlocked, me, mstats, panX, panY, sellMode, setCurrentZoom, setEquipPage, setLastMob, setPanDrag, setPanMoved, setPanX, setPanY, setShowInfo, setShowNoRodMsg, showNoRodMsg, ub, up, upgTree, upgradeItem, view } from '../state.js';
import { ROD_TIERS, canFish, fishPower, gearLevel, gearMaxLevel, hasRod, isRod, isUpgradable, makeHook, makeRod, previewGear, upgradeCost } from '../fishing.js';
import { CENTER_MAX, CENTER_RAGE, STORY, CRAFT_EQ, LOCS, ACTS, ACT_START, ALL_LOCS, DEV, DUNS, FISH, FISH_SETS, FIXED_ITEMS, I, MATS, SKILL_ICON_CENTER, SL, UPG, makeFixed, makeUnique, upgBranch, upgPos } from '../data.js';
import { ARMOR_K, armorRed } from '../combat.js';
import { saveGame } from '../save.js';
import { charLvlSnd } from '../skillfx.js';
// SLOTY EKWIPUNKU (aktualna strona 1 / 2) + przyciski stron. Wydzielone z render(), żeby przy podniesieniu sprzętu wędkarskiego
// (przeciąganie) dało się przełączyć stronę bez przebudowy plecaka – inaczej przeciągany przedmiot zniknąłby spod kursora.
// PLACEHOLDERY PUSTYCH SLOTÓW: wyszarzona, przygaszona ikona typowego przedmiotu danego slotu (strona 1 – walka, strona 2 – łowienie)
const SLOT_PH = {
  1: { weapon: 'weapon/weapon_sword.png', helm: 'helm/helm_helmet.png', armor: 'armor/armor_chainmail.png', shield: 'shield/shield_wood.png', gloves: 'gloves/gloves_leather.png',
       ring: 'ring/ring_ring.png', ring2: 'ring/ring_ring.png', amulet: 'amulet/amulet_emerald.png', boots: 'boots/boots_leather.png', trinket: 'trinket/trinket_chalice.png' },
  2: { weapon: 'fishing_rods/rod1.png', helm: 'fishing_gear/helm_boonie.png', armor: 'fishing_gear/armor_parka.png', lantern: 'fishing_gear/lantern.png', hook: 'fishing_hook/fhook1.png',
       ring: 'fishing_gear/ring_whisker.png', ring2: 'fishing_gear/ring_whisker.png', amulet: 'fishing_gear/amulet_whisker.png', boots: 'fishing_gear/boots_wellies.png', trinket: 'fishing_gear/trinket_whisker_charm.png' }
};
// ZNACZKI NA POLU PRZEDMIOTU (plecak i okno łupu): torba = kremowy plus w prawym dolnym rogu (rozszerzenie plecaka),
// sprzęt = szewron w lewym górnym rogu: zielony ^ lepszy, czerwony v gorszy niż założony (cmpGear) – tylko w plecaku (cmp = false w oknie łupu)
const cellMarks = (i, cmp = true) => (i.isBag ? `<img class="bagplus" src="${ASSETS_DIR}/ui/bag_plus.png" alt="">` : '')
  + (!cmp ? '' : (c => c > 0 ? `<img class="upg" src="${ASSETS_DIR}/ui/cmp_up.png" alt="" title="Better than equipped">` : c < 0 ? `<img class="upg dn" src="${ASSETS_DIR}/ui/cmp_dn.png" alt="" title="Worse than equipped">` : '')(cmpGear(i)));
const slotPh = k => { const f = (SLOT_PH[equipPage] || {})[k]; return f ? `<img class="slph" src="${ASSETS_DIR}/${f}" alt="" draggable="false" onerror="this.remove()">` : ''; };
function renderSlots() {
  const currentEq = (equipPage === 1) ? eq1 : eq2;
  const fpVal = fishPower();
  const fpTip = `<b>FP</b>Fishing power. Comes from fishing gear on page 2 and the Fishing Skill Tree. Each fish requires a minimum amount of FP to be caught.<br>Now: ${fpVal} FP`;
  // na stronie 2 (rybak) slot pod wędką to slot haczyka zamiast rękawic
  const slotNames = { hook: 'Hook', lantern: 'Lantern', ring2: 'Ring' };
  // przed wyborem imienia i klasy (me.clsPick) okno postaci jest puste: bez bohatera, jego cienia (eqbase) i bez założonej broni (Rusty Sword pokazuje się po Accept)
  const slotHtml = (k, tall) => { const i = me.clsPick ? null : currentEq[k];
    return `<div class="slot${tall ? ' tall' : ''}${i ? ' r' + i.r : ''}"${i ? '' : ` title="${slotNames[k] || SL[k][1]}${equipPage === 2 ? ' (Fishing)' : ''}"`} data-t="${k}" data-slot="${k}"${i ? ` draggable="true" data-it="eq:${k}"` : ''}>${i ? slotIco(i) : slotPh(k)}</div>`; };   // przedmiot albo szary placeholder slotu
  const fpBox = `<div class="ph fpbox"><span class="lb" data-tip="${fpTip}">FP: ${fpVal}</span></div>`;
  const shieldK = equipPage === 2 ? 'lantern' : 'shield', glovesK = equipPage === 2 ? 'hook' : 'gloves';   // strona 2 (rybak): latarnia zamiast tarczy, haczyk zamiast rękawic
  if (LAY_NEW) {
    // UKŁAD NEW – OKNO POSTACI: po lewej hełm, zbroja, rękawice, buty; po prawej amulet, 2 pierścienie, talizman (kolumny od górnej do dolnej krawędzi portretu);
    // w środku bohater w pełnej postaci (32 px ×6, portret dopasowany do sylwetki), pod nim broń i tarcza obok siebie (strona 2: haczyk, latarnia, FP w rogu portretu)
    $('slots').innerHTML = `<div class="eqside eql">${['helm', 'armor', glovesK, 'boots'].map(k => slotHtml(k)).join('')}</div>`
      + `<div class="eqhero">${equipPage === 2 ? fpBox : ''}${me.clsPick ? '' : '<i class="eqbase"></i>' + heroIco(192)}`
      // podpis pod postacią: imię i „Level X Warrior” (pusty przed wyborem klasy)
      + (me.clsPick ? '' : `<div class="eqname"><b>${esc(me.name || 'Hero')}</b><span>Level ${me.lvl} ${me.cls ? me.cls[0].toUpperCase() + me.cls.slice(1) : 'Warrior'}</span></div>`) + `</div>`
      + `<div class="eqbot">${slotHtml('weapon')}${slotHtml(shieldK)}</div>`
      + `<div class="eqside eqr">${['amulet', 'ring', 'ring2', 'trinket'].map(k => slotHtml(k)).join('')}</div>`;
  } else {
    // CLASSIC: siatka 3 kolumny – lewa: (FP) / broń / rękawice / 2. pierścień; środek: hełm / zbroja (wysoka) / buty; prawa: amulet / tarcza / pierścień / talizman
    $('slots').innerHTML = ['', 'helm', 'amulet', 'weapon', 'armor', shieldK, glovesK, 'ring', 'ring2', 'boots', 'trinket'].map((k, idx) =>
      !k ? (idx === 0 && equipPage === 2 ? fpBox : '<div class="ph"></div>') : slotHtml(k, k === 'armor')).join('');
  }

  document.querySelectorAll('.eq-page-btn').forEach((btn, idx) => { btn.classList.toggle('on', equipPage === idx + 1); btn.disabled = busy; });
  { const t = document.querySelector('.eqsw-t'); if (t) { t.textContent = equipPage === 2 ? 'FISHING' : 'COMBAT'; document.querySelectorAll('.eqsw-dots i').forEach((d, i) => d.classList.toggle('on', equipPage === i + 1)); document.querySelectorAll('.eqsw-a').forEach(b => b.disabled = busy); } }   // przełącznik stron (układ New)
}

// WEJŚCIE DO WALKI (makieta 1A): bohater wjeżdża z lewej, przeciwnik z prawej (260 ms, z lekkim odbiciem), potem paski HP zjeżdżają z góry (180 ms)
let fbIntroMob = null;
function fightIntro() {
  const ar = FIGHTBOX.querySelector('.arena'); if (!ar) return;
  const [L, , R] = ar.children, ease = 'cubic-bezier(.2,.8,.3,1.1)';
  [[L, -1], [R, 1]].forEach(([c, d]) => { if (c) c.animate([{ translate: `${d * 300}px 0`, opacity: 0 }, { opacity: 1, offset: .4 }, { translate: '0 0', opacity: 1 }], { duration: 260, easing: ease, fill: 'backwards' }); });
  // paski HP: układ New – ramki postaci w górnych rogach (#uf1 / #uf2), Classic – paski pod postaciami
  const bars = FIGHTBOX.querySelectorAll('.uf'); (bars.length ? bars : ar.querySelectorAll('.hpw'))
    .forEach(h => h.animate([{ translate: '0 -40px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 180, delay: 220, easing: 'ease-out', fill: 'backwards' }));
}
function render() {
  timberMig();   // Timber Shield → Wildwood Pendant (projekt nauczony / wylosowany / w plecaku)
  boneRingMig();   // Bone Helm → Bone Ring (to samo)
  mammothMig();   // Frostbite Gloves → Mammoth Tusk Charm (to samo)
  mig1207();   // craftowany ekwipunek bez wymaganego poziomu + nowy quest „Reach level 3” (przesunięcie postępu fabuły)
  unlInit();   // jednorazowa migracja odblokowań fabuły (stare zapisy)
  storySlots();   // +miejsca w plecaku za zaliczone story questy (2, 4, 10)
  // RAGE PRZED WALKĄ (2026-12-08): poza walką pasek Rage pokazuje, z iloma Rage zaczniesz następną walkę (Battle Ready: 10 za rangę)
  if (!fightOn && !busy) { const v = Math.min(RAGE_MAX, CENTER_RAGE * (upgTree.centerHp || 0)), f = $('rg1'), t = $('rgp1'); if (f) f.style.width = v / RAGE_MAX * 100 + '%'; if (t) t.textContent = v; }
  const d = der(), g = gear(), r = Math.round;

  document.querySelectorAll('#nav button').forEach(btn => {
    btn.classList.toggle('on', btn.dataset.v === view);   // (zakładka Raids usunięta z gry)
    // PASSIVES: czerwony bąbelek z liczbą Skill Pointów do wydania na ikonie zakładki (zamiast kropki) – widoczny, dopóki są punkty (nie znika po najechaniu);
    // ta sama liczba co przy złocie (punkty z niepokazanych jeszcze poziomów dochodzą razem z animacją level-upu), powyżej 99 → „99+”
    if (btn.dataset.v === 'upg') {
      btn.classList.remove('new');
      const spN = Math.max(0, me.sp - Math.max(0, me.lvl - lastLvl)), ni = btn.querySelector('.navi');
      let c = ni && ni.querySelector('.navc');
      if (spN > 0 && ni) { if (!c) { c = document.createElement('span'); c.className = 'navc'; ni.appendChild(c); } c.textContent = spN > 99 ? '99+' : spN; }
      else if (c) c.remove();
    }
    if (btn.dataset.v === 'abil') btn.classList.toggle('new', abTrainable());   // ABILITIES: czerwona kropka, gdy jest umiejętność do wytrenowania (znika po Train)
    if (btn.dataset.v === 'fish') btn.classList.toggle('new', fishSpDot());   // Fishing Skill Points do wydania
    btn.disabled = busy || (fishing.active && btn.dataset.v === 'exp');
  });

  ['exp', 'art', 'upg', 'abil', 'dun', 'craft', 'fish', 'cook', 'set', 'best'].forEach(k => {
    const el = $('v-' + k);
    if (el) el.style.display = (k === view) ? 'block' : 'none';
  });

  const popupContainer = $('popup-container');
  let popupHtml = '';
  // ikony w popupach = ikony zakładek z menu (NAV_ICO): Artifacts – Upgrade Token, Dungeons – kamienna brama (ui/nav), wędka – Tackle Upgrade (rod1); 32 px
  const popIco = (k, ic) => `<img class="popico" src="${ASSETS_DIR}/${ic || NAV_ICO[k]}" alt="" draggable="false">`;   // ic = własna ikona (np. Fight Speed)
  if (me.unlPop) popupHtml += `<div class="popup-msg"><span class="pops">${popIco(me.unlPop.v, me.unlPop.ic)}<span><b>${me.unlPop.t}</b> unlocked!</span></span><button onclick="window.closeUnlPop()">X</button></div>`;   // FABUŁA: quest odblokował mechanikę (Abilities, Passives, Tackle Upgrade, Cooking)
  if (unl('quests') && !me.questMsgClosed) popupHtml += `<div class="popup-msg"><span class="pops">${popIco('art')}<span><b>Quests</b> and <b>Artifacts</b> unlocked!</span></span><button onclick="window.closeQuestMsg()">X</button></div>`;
  // START LOCHÓW: za wbicie 10 poziomu jednorazowo 3 Dungeon Tickety (me.tixGift = już dane; starsze postacie 10+ dostają je przy pierwszym wczytaniu)
  if (me.lvl >= 10 && !me.tixGift) { me.tixGift = 1; for (let n = 0; n < DUN_TIX_GIFT; n++) giveMatQuiet('dungeon_ticket'); say(`<b>Dungeons unlocked!</b> +${DUN_TIX_GIFT} <b class="t${MATS.dungeon_ticket.r}">${MATS.dungeon_ticket.name}s</b>`, 'crit'); }
  if (me.lvl >= 10 && !dunMsgClosed) popupHtml += `<div class="popup-msg"><span class="pops">${popIco('dun')}<span><b>Dungeons</b> unlocked! +${DUN_TIX_GIFT} Dungeon Tickets</span></span><button onclick="window.closeDunMsg()">X</button></div>`;
  // NOWE DRZEWKO PASSIVES: stary zapis dostał zwrot wszystkich skill pointów (save.js, me.treeMsg = ile)
  if (me.treeMsg) popupHtml += `<div class="popup-msg"><span class="pops">${popIco('upg')}<span><b>New Passives tree!</b> Your ${me.treeMsg} skill point${me.treeMsg === 1 ? ' was' : 's were'} refunded</span></span><button onclick="window.closeTreeMsg()">X</button></div>`;
  if (showNoRodMsg) popupHtml += `<div class="popup-msg"><span class="pops">${popIco('upgrade')}<span>${hasRod() ? 'Equip a rod on equipment page 2!' : 'You do not have a fishing rod!'}</span></span><button onclick="window.closeNoRodMsg()">X</button></div>`;

  if (popupContainer.innerHTML !== popupHtml) {
    const had = new Set([...popupContainer.querySelectorAll('.popup-msg')].map(m => m.textContent));
    popupContainer.innerHTML = popupHtml;
    // OKIENKA „unlocked!” (makieta 3B): nowe okienko spada z góry i raz się odbija (320 ms); te, które już były, stoją w miejscu
    popupContainer.querySelectorAll('.popup-msg').forEach(m => { if (!had.has(m.textContent)) m.animate([{ translate: '0 -80px', opacity: 0 }, { translate: '0 0', opacity: 1, offset: .6 }, { translate: '0 -8px', offset: .8 }, { translate: '0 0' }], { duration: 320, easing: 'ease-in' }); });
  }

  renderSlots();

  renderBuffs();

  // MAKS. POZIOM 80: pasek pełny, fioletowy, napis „MAX”
  // HOLD: po wygranej pasek XP / poziom pokazują stare wartości, dopóki nie dolecą kulki XP (holdXp), potem dopiero aktualne
  let showLvl = holdXp ? holdXp.lvl : me.lvl, showXp = holdXp ? holdXp.xp : me.xp;
  // LEVEL UP z opóźnieniem 0,5 s: najpierw pasek XP dobija do pełna na starym poziomie, po chwili nowy poziom i animacja
  if (showLvl > lastLvl && !lvlGo) {
    if (!lvlWait) __set_lvlWait(setTimeout(() => { __set_lvlWait(null); __set_lvlGo(true); render(); }, 500));
    showLvl = lastLvl; showXp = xpNeed(lastLvl);
  }
  __set_lvlGo(false);
  if (showLvl >= MAX_LVL) { me.xp = 0; $('lvl').textContent = `Level ${showLvl} · MAX`; $('xpf').style.width = '100%'; $('xpf').style.background = 'var(--c3)'; }
  else { $('lvl').textContent = `Level ${showLvl} · XP ${showXp}/${xpNeed(showLvl)}`; $('xpf').style.width = Math.min(100, showXp / xpNeed(showLvl) * 100) + '%'; $('xpf').style.background = ''; }
  if (LAY_NEW) { const xt = $('xptx'); if (xt) xt.textContent = showLvl >= MAX_LVL ? 'MAX' : `${showXp} / ${xpNeed(showLvl)}`; }   // liczby XP w środku paska
  // poziom: <span>Level</span> + <b>numer</b> – w kółku na pasku XP widać sam numer (pełny opis w dymku)
  if (LAY_NEW) { const xl = $('xplv'); if (xl) { xl.innerHTML = `<span>Level </span><b>${showLvl}</b>`; xl.dataset.tip = `<b>Level ${showLvl}</b>${showLvl >= MAX_LVL ? 'Max level' : `XP ${showXp} / ${xpNeed(showLvl)}`}`; const xb = document.querySelector('#xpdock .xpbar'); if (xb) xb.dataset.tip = xl.dataset.tip; } }   // ten sam dymek na pasku XP (liczby XP tylko w dymku)   // układ New: poziom nad paskiem XP pod walką
  if (showLvl > lastLvl) {
    const bar = $('xpf').parentElement;
    bar.classList.remove('lvlup'); void bar.offsetWidth; bar.classList.add('lvlup');
    setTimeout(() => bar.classList.remove('lvlup'), 1100);
    // mała animacja przy napisie „Level N”: złote pulsowanie napisu + wylatujące w górę „LVL UP! +1 Skill Point”
    const xlv = LAY_NEW && $('xplv'), L = xlv && xlv.offsetParent ? xlv : $('lvl'); L.classList.remove('lvlpop'); void L.offsetWidth; L.classList.add('lvlpop');
    setTimeout(() => L.classList.remove('lvlpop'), 1400);
    let rc = L.getBoundingClientRect();
    if (LAY_NEW && !(xlv && xlv.offsetParent)) { const b = bar.getBoundingClientRect(); rc = { left: b.left + b.width / 2 - 48, top: b.top - 110, width: 96, height: 96 }; }   // odznaka ukryta (cienki pasek XP na dole): wybuch nad środkiem paska
    // duży napis „LVL UP!” + pod nim przyrost każdej statystyki (bez Skill Point – licznik SP i tak się zmienia)
    const dl = showLvl - lastLvl;
    charLvlSnd();   // dźwięk awansu postaci (Kalimba) – razem z animacją
    if (LAY_NEW) levelUpBurst(rc, dl);   // układ New: wybuch z odznaki poziomu (pierścienie, promienie, „LEVEL UP”, chipy statystyk)
    else floatText(`<span class="fx-lvl">LVL UP!</span>${['Strength', 'Dexterity', 'Vitality'].map(n => `<span class="fx-lvst">+${dl} ${n}</span>`).join('')}`, rc.left + 120, rc.top - 96, false);   // nad napisem, nie zasłania go
  }
  __set_lastLvl(showLvl);

  const UB = ub(), G0 = window.G_GLOBAL;
  const tips = {
    'Strength': `Each point: +${+(d.strDmg * 100).toFixed(2)}% weapon damage (now +${Math.round((d.strMul - 1) * 100)}%, ×${d.strMul.toFixed(2)}). From items: +${g.str}, from upgrades: +${UB.str}. Scroll of Strength: +10%.`,
    'Dexterity': `Raises critical hit chance: Dexterity / (Dexterity + ${CRIT_K} × level + ${CRIT_C}). Now: ${+d.crit.toFixed(1)}%, max ${CRIT_CAP}%${d.critSet ? ` (+${d.critSet}% from set bonus)` : ''}. Every point above ${CRIT_K * me.lvl + CRIT_C} (50% at your level) adds +0.1% critical damage instead (now ${d.critOver} points, ×${d.critMul.toFixed(2)}).`
      + `  The higher your level, the more Dexterity you need. Scroll of Dexterity: +10%.${UB.dexPct ? ` Unholy Grace: +${+UB.dexPct.toFixed(2)}%.` : ''}`,
    'Vitality': `Each point: +${+d.hpPer.toFixed(2)} health (now +${Math.round(d.con * d.hpPer)}).`,
    'Health': `(40 + Vitality×${+d.hpPer.toFixed(2)} + level×10) ×${HP_MUL}${UB.hpPct ? `, +${+UB.hpPct.toFixed(2)}% from skills` : ''}${d.foodPct ? `, +${d.foodPct}% from food` : ''} = ${d.hp}.`,
    'Damage': `${g.dmin ? 'Weapon' : 'Fists'} ${d.wmin}-${d.wmax} × ${d.strMul.toFixed(2)} (${d.str} Strength)${UB.edmg ? `, +${UB.edmg}% from upgrades` : ''}. Each hit is a random value in this range, crit ×${d.critMul.toFixed(2)}.`,
    'Armor': `Reduces damage taken by Armor / (Armor + ${ARMOR_K} × enemy level), max 50%. Against a level ${me.lvl} enemy: ${Math.round(armorRed(d.arm, me.lvl) * 100)}%.${UB.armPct ? ` Thick Skin: +${UB.armPct}% armor from items.` : ''}${d.armSet ? ` Set bonus: +${d.armSet} Armor.` : ''}`,
    'Crit chance': `Chance for a hit dealing ×${d.critMul.toFixed(2)} damage. Dexterity / (Dexterity + ${CRIT_K} × level + ${CRIT_C}) = ${+(d.crit - d.critSet).toFixed(1)}%, max ${CRIT_CAP}%.${d.critSet ? ` Set bonus: +${d.critSet}% (above the limit).` : ''}`,
    'Crit damage': `Critical hits deal ${Math.round(d.critMul * 100)}% damage: base 180% + 0.1% for every point of Dexterity above ${CRIT_K * me.lvl + CRIT_C} (the amount needed for 50% crit chance at your level). Now ${d.critOver} points above.${d.critDmgSet ? ` Set bonus: +${d.critDmgSet}%.` : ''}${UB.critBonus ? ` Bloodlust: +${UB.critBonus}% on top.` : ''}`
  };
  // PANEL STATYSTYK (wariant E): dwie sekcje z nagłówkiem (ATTRIBUTES / COMBAT), kropkowana linia od nazwy do wartości, duże pogrubione liczby
  const sRow = ([k, n, v]) => {
    const c = k && cost(k), ok = k && G0 >= c;
    // przycisk (+) owinięty w <span data-tip>, żeby dymek działał też na wyłączonym przycisku
    return `<div class="sr${k ? ' at' : ''}"><span class="lb" data-tip="<b>${n}</b>${tips[n]}">${n}</span><i class="sdot"></i><b class="sv">${v}</b>${k ? `<span class="plusw" data-tip="${(ok ? `Cost: ${goldAmt(c)}` : `Missing ${goldAmt(c - G0)} (cost: ${goldAmt(c)})`).replace(/"/g, '&quot;')}"><button class="plus" data-k="${k}"${busy || !ok ? ' disabled' : ''}${!busy && !ok ? ' data-nogold' : ''}>+</button></span>` : ''}</div>`;
  };
  { const at = [['str', 'Strength', d.str], ['dex', 'Dexterity', d.dex], ['con', 'Vitality', d.con]].map(sRow).join('');
    const cb = [[0, 'Damage', r(d.min) + '-' + r(d.max)], [0, 'Health', d.hp], [0, 'Armor', d.arm], [0, 'Crit chance', r(d.crit) + '%'], [0, 'Crit damage', Math.round(d.critMul * 100) + '%']].map(sRow).join('');
    if (LAY_NEW) {
      // układ New: dwie kolumny bez nagłówków – Strength, Dexterity, Vitality, Damage | Armor, Crit chance, Crit damage, Health (Damage i Health wyróżnione)
      const key = row => sRow(row).replace('class="sr', 'class="sr key');   // Damage / Health – wyróżnione (większa wartość)
      $('stats').innerHTML = `<div class="stcol">${at}${key([0, 'Damage', r(d.min) + '-' + r(d.max)])}</div>`
        + `<div class="stcol">${[[0, 'Armor', d.arm], [0, 'Crit chance', r(d.crit) + '%'], [0, 'Crit damage', Math.round(d.critMul * 100) + '%']].map(sRow).join('')}${key([0, 'Health', d.hp])}</div>`;
      // ZAKŁADKA STATS (przycisk Stats pod lewą kolumną, w miejscu plecaka): ikona (assets/skills albo assets/ui/stat_* dla Damage i Armor, 16 px ×2), nazwa, wartość, „+” przy atrybutach; pełny opis w dymku; Damage i Health wyróżnione
      const ST = [
        { k: 'str', n: 'Strength', ic: 'ui/stat_str', v: d.str }, { k: 'dex', n: 'Dexterity', ic: 'ui/stat_dex', v: d.dex },
        { k: 'con', n: 'Vitality', ic: 'skill_plus_vit', v: d.con },
        { n: 'Damage', ic: 'ui/stat_damage', v: r(d.min) + '-' + r(d.max), key: 1 }, { n: 'Health', ic: 'skill_con', v: d.hp, key: 1 },
        { n: 'Armor', ic: 'ui/stat_armor', v: d.arm }, { n: 'Crit chance', ic: 'skill_crit', v: r(d.crit) + '%' },
        { n: 'Crit damage', ic: 'skill_mark', v: Math.round(d.critMul * 100) + '%' }];
      const plusB = k => { const c = cost(k), ok = G0 >= c; return `<span class="plusw" data-tip="${(ok ? `Cost: ${goldAmt(c)}` : `Missing ${goldAmt(c - G0)} (cost: ${goldAmt(c)})`).replace(/"/g, '&quot;')}"><button class="plus" data-k="${k}"${busy || !ok ? ' disabled' : ''}${!busy && !ok ? ' data-nogold' : ''}>+</button></span>`; };
      const ico = s => `<img class="stic" src="${ASSETS_DIR}/${s.ic.includes('/') ? s.ic : 'skills/' + s.ic}.png" alt="" draggable="false">`, tip = s => `data-tip="<b>${s.n}</b>${tips[s.n]}"`;
      const box = document.querySelector('.stnew');
      if (box) box.innerHTML = [['Attributes', ST.slice(0, 3)], ['Combat', ST.slice(3)]].map(([h, g]) => `<h6>${h}</h6>${g.map(s => `<div class="str${s.key ? ' key' : ''}">${ico(s)}<span class="stn" ${tip(s)}>${s.n}</span><b>${s.v}</b>${s.k ? plusB(s.k) : '<i class="stpl"></i>'}</div>`).join('')}`).join('');
    } else $('stats').innerHTML = '<h6 class="sth">ATTRIBUTES</h6>' + at + '<h6 class="sth">COMBAT</h6>' + cb; }
  // skill pointy nad złotem – widoczne tylko, gdy gracz ma co najmniej 1
  const spEl = $('sp');
  { const spShow = Math.max(0, me.sp - Math.max(0, me.lvl - lastLvl));   // punkty z poziomów jeszcze niepokazanych (XP leci / opóźnienie level-upu) dochodzą razem z animacją
    if (spEl) { spEl.hidden = spShow < 1; spEl.innerHTML = `<b>${spShow} ${spIco(16)}</b>`; } }   // tylko liczba + gwiazda (bez napisu)
  $('gold').innerHTML = LAY_NEW ? `<b>${goldIco(32)}<span>${holdGold ?? window.G_GLOBAL}</span></b>` : `<b>${holdGold ?? window.G_GLOBAL} ${goldIco(16)}</b>`;   // New: moneta 32 px przed liczbą (pasek plecaka)   // tylko liczba + moneta (bez napisu)   // holdGold: stara kwota, dopóki nie dolecą monety   // panel pod ekwipunkiem: ikona monety
  $('inv').innerHTML = inv.map((i, n) => `<div class="cell r${i.r || 0}${i.fresh ? ' new' : ''}${i.req && me.lvl < i.req ? ' noreq' : ''}" draggable="true" data-n="${n}" data-it="inv:${n}">${invIco(i)}${(i.qty && i.qty > 1) || (i.isScroll && i.qty > 1) ? `<span class="qty">${i.qty}</span>` : ''}${cellMarks(i)}</div>`).join('');
  { const free = invFree(), cap = invCap(); if (free > 0 && free !== Infinity) $('inv').insertAdjacentHTML('beforeend', '<div class="cell em"></div>'.repeat(free));   // wolne miejsca (bez kłódek)
    const ic = $('invcap'); if (ic) { ic.textContent = cap === Infinity ? '' : `${inv.length} / ${cap}`; ic.classList.toggle('full', inv.length >= cap); }
    if (LAY_NEW) {   // TORBY: komórki dzielone po 36; widać tylko bieżącą torbę, reszta jako zakładki (kropka = nowe przedmioty w innej torbie)
      // torba zawsze pełne 4 rzędy: miejsca ponad pojemność plecaka = zablokowane (ciemne, bez akcji) – odblokowuje je np. Light Bag
      { const n = $('inv').children.length, pad = (BAG_SLOTS - n % BAG_SLOTS) % BAG_SLOTS || (n ? 0 : BAG_SLOTS); if (pad) $('inv').insertAdjacentHTML('beforeend', '<div class="cell lk"></div>'.repeat(pad)); }
      const cells = [...$('inv').children], pages = Math.max(1, Math.ceil(cells.length / BAG_SLOTS)); __set_bagPage(Math.min(bagPage, pages - 1));
      cells.forEach((c, i) => { c.hidden = Math.floor(i / BAG_SLOTS) !== bagPage; });
      const bt = $('bagtabs'); if (bt) bt.innerHTML = pages < 2 ? '' : Array.from({ length: pages }, (_, p) => { const part = cells.slice(p * BAG_SLOTS, (p + 1) * BAG_SLOTS);
        return `<button data-bag="${p}" class="${p === bagPage ? 'on' : ''}${p !== bagPage && part.some(c => c.classList.contains('new')) ? ' nb' : ''}">Bag ${p + 1} <em>${part.filter(c => !c.classList.contains('em') && !c.classList.contains('lk')).length}/${BAG_SLOTS}</em></button>`; }).join(''); } }
  document.body.dataset.floc = view == 'exp' && eloc != null && ALL_LOCS[eloc] ? ALL_LOCS[eloc].n.toLowerCase().replace(/\s+/g, '_') : view;   // lokacja walki (forest, graveyard… / dun) – tło walki 'By location' w CSS
  $('sellbtn').classList.toggle('on', sellMode);document.body.classList.toggle('selling', sellMode);   // kursor monety na całym ekranie (CSS body.selling)
  $('sellbtn').innerHTML = goldIco(16) + (sellMode ? ' Click an item' : ' Sell');

  if (view === 'art') renderArt();
  if (view === 'best') renderBest();
  renderStory();   // FABUŁA: panel pod wyborem krain (tylko Expedition, menu krain)   // BESTIARY: księga przeciwników z wypraw   // ARTIFACTS: ulepszenia za Upgrade Token
  const meatCount = (inv.find(x => x.mat && x.sl == 'meat') || {}).qty || 0;
  const clawCount = (inv.find(x => x.mat && x.sl === 'claw') || {}).qty || 0;
  const canCraft = meatCount >= 2 && clawCount >= 1 && window.G_GLOBAL >= 200;


  // WYTWARZANIE – zakładki: Scrolls i Fishing Gear (Pierścień i Amulet, po 25 FP)
  // zwój: wynik + materiały + złoto (wiersz recipeRow)
  // CRAFTING – układ A: po lewej lista przepisów (zielone tło = da się zrobić, czerwone = brakuje), po prawej szczegóły wybranego
  // przepisu: duża ikona, nazwa, efekt, składniki „masz / potrzeba”, licznik ilości (− / + / Max) i przycisk Craft.
  // Ikony w natywnej skali pikseli: zwoje (24 px) ×2 / ×3, materiały, złoto i sprzęt (16 px) ×2 / ×3 / ×4.
  const fixedIco = (k, px) => ico(makeFixed(k)).replace(/width:\d+px;height:\d+px/, `width:${px}px;height:${px}px`);
  const learnedGear = GEAR_RECIPES.filter(r => knowsDesign(r.to) && !isCraftEq(r.to));   // zakładka Fishing: bez ekwipunku z przepisów
  // zakładka Gear (craftTab 'eq'): ekwipunek z przepisów (CRAFT_EQ w data.js) – tylko nauczone przepisy da się wybrać
  const crList = craftTab === 'eq' ? CRAFT_EQ.filter(r => knowsDesign(r.to)).map(r => 'gear:' + r.to).concat(BAG_CRAFT.map(k => 'bag:' + k)) : craftTab === 'gear' ? learnedGear.map(r => 'gear:' + r.to) : Object.keys(SCROLLS).map(k => 'scroll:' + k);
  if (!crList.includes(craftSel[craftTab])) craftSel[craftTab] = crList[0];
  const crInfo = id => {   // dane przepisu: ikony, nazwa, rzadkość, efekt, składniki, złoto, ile razy da się zrobić
    const [t, k] = id.split(':');
    if (t === 'scroll') { const d = SCROLLS[k], mats = d.mats.map(([m, q]) => ({ ico: matIco(m, 32, 26), it: 'mat:' + m, name: MATS[m].name, have: matQty(m), need: q }));
      return { r: 2, name: d.name, ico: px => scrollIco(k, px === 'L' ? 72 : 48), it: 'craft:scroll_' + k, eff: `Use: <b class="t1" style="display:inline">+10% ${d.stat}</b> for 30 minutes`, mats, gold: d.gold, can: canCraftScroll(k), go: `window.craftScroll('${k}')`, key: 'scroll:' + k }; }
    if (t === 'bag') { const b = BAGS[k], c = b.craft, got = bagGot(k), mats = c.mats.map(([m, q]) => ({ ico: matIco(m, 32, 26), it: 'mat:' + m, name: MATS[m].name, have: matQty(m), need: q }));   // torba z craftingu (raz w grze)
      return { r: b.r, name: b.name, ico: px => ico(makeBag(k), px === 'L' ? 64 : 48), it: 'bag:' + k, one: 1,
        eff: `Backpack · Use: <b class="t1" style="display:inline">+${b.slots} backpack slots</b>` + (got ? `<br><span style="color:var(--mut)">Already crafted (one per game)</span>` : '<br><span style="color:var(--mut)">One per game</span>'),
        mats, gold: c.gold, can: canCraftBag(k), go: `window.craftBag('${k}')`, key: 'bag:' + k }; }
    const r = gearRecipeOf(k);
    if (k === 'rod') return { r: ROD_TIERS[0].r, name: ROD_TIERS[0].name, ico: px => ico(makeRod()).replace(/width:\d+px;height:\d+px/, `width:${px === 'L' ? 64 : 48}px;height:${px === 'L' ? 64 : 48}px`), it: 'rod:new',
      eff: `Fishing Rod · FP <b class="t2" style="display:inline">${ROD_TIERS[0].fp}</b>`, mats: r.mats.map(([m, q]) => ({ ico: matIco(m, 32, 26), it: 'mat:' + m, name: MATS[m].name, have: matQty(m), need: q })), gold: r.gold, can: canCraftGear('rod'), go: `window.craftGear('rod')`, key: 'gear:rod' };
    const it = FIXED_ITEMS[k], slot = it.sl === 'lantern' ? 'Lantern' : (SL[it.sl] ? SL[it.sl][1] : it.sl);
    const sk = Object.keys(FISH_SETS).find(x => FISH_SETS[x].pieces.includes(k));
    const mats = [...(r.from ? [{ ico: fixedIco(r.from, 32), it: 'fixed:' + r.from, name: FIXED_ITEMS[r.from].name, have: inv.filter(x => x.fixed === r.from).length, need: 1 }] : []),
      ...r.mats.map(([m, q]) => ({ ico: matIco(m, 32, 26), it: 'mat:' + m, name: MATS[m].name, have: matQty(m), need: q }))];
    const eqx = it.crafted ? makeFixed(k) : null, eqR = it.crafted ? CRAFT_EQ.find(x => x.to === k) : null;   // ekwipunek z przepisu: slot, poziom, biom + statystyki
    return { r: it.r, name: it.name, ico: px => fixedIco(k, px === 'L' ? 64 : 48), it: 'fixed:' + k, eff: it.crafted ? `${slot} · ${eqR.biome}<div class="crst">${dl(eqx)}${stxt(eqx.s)}</div>`
      : `Fishing ${slot} · FP <b class="t2" style="display:inline">${it.fp}</b>` + (sk ? `<br><span style="color:#e69500">Set: ${FISH_SETS[sk].name}</span>` : ''),
      mats, gold: r.gold, can: canCraftGear(k), go: `window.craftGear('${k}')`, key: 'gear:' + k };
  };
  const crMax = o => Math.max(0, Math.min(o.one ? (o.can ? 1 : 0) : Infinity, ...o.mats.map(m => Math.floor(m.have / m.need)), o.gold ? Math.floor(window.G_GLOBAL / o.gold) : Infinity));
  const crItem = id => { const o = crInfo(id), ok = o.can;
    return `<div class="crli ${ok ? 'ok' : 'no'}${craftSel[craftTab] === id ? ' sel' : ''}" data-crsel="${id}"><div class="cell r${o.r}" data-it="${o.it}">${o.ico('S')}</div><b class="t${o.r}">${o.name}</b></div>`; };
  let crDet = '';
  if (craftSel[craftTab]) {
    const o = crInfo(craftSel[craftTab]), mx = crMax(o), q = __set_craftQty(Math.max(1, Math.min(craftQty, mx || 1)));
    crDet = `<div class="crdet"><div class="crhd"><div class="cell r${o.r}" data-it="${o.it}">${o.ico('L')}</div><div><b class="t${o.r}" style="font-size:15px">${o.name}</b><div class="creff">${o.eff}</div></div></div>`
      + `<div class="crsec">Required</div>`
      + o.mats.map(m => `<div class="crmat" data-it="${m.it}">${m.ico}<span>${m.name}</span><em class="${m.have >= m.need * q ? 'ok' : 'no'}">${m.have} / ${m.need * q}</em></div>`).join('')
      + (o.gold ? `<div class="crmat" data-tip="<b>Gold</b>You have: ${window.G_GLOBAL}">${goldIco(32)}<span>Gold</span><em class="${window.G_GLOBAL >= o.gold * q ? 'ok' : 'no'}">${o.gold * q}</em></div>` : '')
      + `<div class="crft"><button data-crq="-1"${q <= 1 ? ' disabled' : ''}>-</button><b class="crqn">${q}</b><button data-crq="1"${q >= mx ? ' disabled' : ''}>+</button><button data-crq="max"${mx <= 1 ? ' disabled' : ''}>Max</button>`
      + `<button class="crgo" data-btn="${o.key}" onclick="window.craftMany(${q},'${o.key.split(':')[0]}','${o.key.split(':')[1]}')"${o.can && !busy ? '' : ' disabled'}${!o.can && !busy && o.gold && window.G_GLOBAL < o.gold * q && o.mats.every(m => m.have >= m.need * q) ? ' data-nogold' : ''}>Craft</button></div></div>`;
  } else crDet = `<div class="crdet"><small style="color:var(--mut)">${craftTab === 'eq' ? 'No gear designs learned yet. Defeat a boss for the first time or fight enemies of its area to find Crafting Designs.' : 'No crafting designs learned yet. Find Crafting Designs while fishing or as story quest rewards.'}</small></div>`;
  // GEAR – kafelki: wiersz na biom, po lewej 2 przepisy od zwykłych przeciwników (5% każdy), po prawej (z odstępem) przepis z pierwszego zabicia bossa;
  // nieznany przepis = czarna sylwetka z „?” (dymek: skąd wypada), znany = ikona w ramce rzadkości (zielone tło = da się zrobić)
  const crGrid = () => `<div class="crgrid">` + [...new Set(CRAFT_EQ.map(r => r.biome))].map(b => `<div class="crgb">${b}</div>` + CRAFT_EQ.filter(r => r.biome === b).map(r => {
    const it = FIXED_ITEMS[r.to], id = 'gear:' + r.to, L = LOCS.find(l => l.n === b), src = r.boss ? `First ${L.mobs[L.mobs.length - 1].n} kill` : `${b} enemies (5%)`;
    if (!knowsDesign(r.to)) return `<div class="cell crt lock${r.boss ? ' crb' : ''}" data-tip="<b>???</b><br>Crafting Design<br><span style='color:var(--mut)'>Drops from: ${src}</span>">${fixedIco(r.to, 48)}</div>`;
    return `<div class="cell r${it.r} crt${r.boss ? ' crb' : ''}${canCraftGear(r.to) ? ' ok' : ''}${craftSel[craftTab] === id ? ' sel' : ''}" data-crsel="${id}" data-it="fixed:${r.to}">${fixedIco(r.to, 48)}</div>`; }).join('')).join('')
    // wiersz Bags: torby z craftingu (przepis znany od razu, każda raz w grze; zrobiona = przygaszona)
    + `<div class="crgb">Bags</div>` + BAG_CRAFT.map(k => { const id = 'bag:' + k, got = bagGot(k);
      return `<div class="cell r${BAGS[k].r} crt${canCraftBag(k) ? ' ok' : ''}${craftSel[craftTab] === id ? ' sel' : ''}" data-crsel="${id}" data-it="bag:${k}"${got ? ' style="opacity:.45"' : ''}>${ico(makeBag(k), 48)}</div>`; }).join('') + `</div>`;
  const craftSt = (($('body-craft') || document).querySelector('.crlist') || {}).scrollTop || 0;   // pozycja przewinięcia listy Crafting
  $('body-craft').innerHTML = `<div class="crwrap"><div><div class="ctabs"><button data-ctab="eq" class="${craftTab === 'eq' ? 'on' : ''}">Gear</button><button data-ctab="gear" class="${craftTab === 'gear' ? 'on' : ''}">Fishing</button><button data-ctab="scrolls" class="${craftTab === 'scrolls' ? 'on' : ''}">Scrolls</button></div>`
    + (craftTab === 'eq' ? crGrid() : `<div class="crlist rlist">${crList.map(crItem).join('')}</div>`) + `</div>${crDet}</div>`;
  { const nl = $('body-craft').querySelector('.crlist'); if (nl) nl.scrollTop = craftSt; }
  renderCook(); updateCookBar();


  // SPECIAL DROPS: klikany przycisk w prawym górnym rogu panelu łowienia (przy zaznaczonej rybie, która ma specjalne dropy).
  // Kliknięcie otwiera/zamyka okienko z listą dodatkowych łupów z tej ryby (jak z regionu) i szansą w %; okienko zamyka też "X".
  // Drop jest ukryty ("???"), dopóki gracz go nie wyłowi. Najechanie na pozycję: wyłowiony → pełny opis przedmiotu, ukryty → "???".
  // za mało FP na zaznaczoną rybę (np. zdjęty sprzęt) → zaznaczenie przeskakuje na najlepszą rybę, którą nadal można łowić
  // (tylko gdy nie trwa łowienie; łowienie i tak zatrzyma się przy następnym braniu). Brak żadnej dostępnej – zaznaczenie zostaje.
  if (!fishing.active) {
    const cur = FISH.find(x => x.id === fishing.sel), best = [...FISH].reverse().find(canFish);
    if (cur && !canFish(cur) && best && best.id !== cur.id) { fishing.sel = best.id; __set_sdOpen(false); }
  }
  const sd = SPECIAL_DROPS[fishing.sel];
  // szansa po mnożniku ryby (FISH[].dr), np. 2% × 0.45 = 0.9%; 100% (np. haczyk z pierwszego karpia) bez zmian
  const sdF = FISH.find(x => x.id === fishing.sel), dropPct = p => p >= 100 ? p : +(p * ((sdF && sdF.dr) || 1)).toFixed(2);
  // SPECIAL DROPS POD RYBĄ (zawsze widoczne, bez zakładki): rząd komórek – odkryty drop = ikona w ramce rzadkości (dymek przedmiotu),
  // nieodkryty = przerywana ramka ze znakiem „?”; pod każdą komórką szansa w %
  const sdCells = sd ? `<div class="fdrops-lbl">Special drops</div><div class="fdrops">` + sd.map((x, n) => {
    const k = DEV || x.got();   // DEV: wszystkie dropy odkryte (tylko podgląd – losowanie dropów bez zmian)
    const pic = k ? `<img src="${ASSETS_DIR}/${x.img}" alt="" draggable="false" style="width:32px;height:32px;image-rendering:pixelated" onerror="this.outerHTML='<span style=&quot;font-size:22px&quot;>${x.e}</span>'">` : uiIco('ui_question', '❔', 32, 'opacity:.4');
    return `<div class="fdrop" ${k ? `data-it="sdrop:${fishing.sel}:${n}"` : `data-tip="<b>???</b>Not discovered yet<br>Chance: ${dropPct(x.pct)}%"`}>`
      + `<div class="cell${k ? ' r' + x.r : ' undisc'}">${pic}</div><small>${dropPct(x.pct)}%</small></div>`;
  }).join('') + `</div>` : '';
  // ZAKŁADKI jako kwadratowe ikony (nazwa w dymku po najechaniu): 1) „i” – Fishing Bonuses, 2) miniaturka drzewka – Skill tree, 3) haczyk (zwykły, common – fhook1) – Special drops
  // dot = czerwona kropka w prawym górnym rogu (np. drzewko: są Fishing Skill Points do wydania)
  const tabBtn = (on, txt, fn, icon, dot) => `<span data-tip="<b>${txt}</b>" style="display:inline-flex;position:relative">${dot ? '<i style="position:absolute;top:-4px;right:-4px;width:12px;height:12px;border-radius:50%;background:#e53935;box-shadow:0 0 5px 2px #e5393588;animation:newglow .9s infinite alternate;pointer-events:none;z-index:1"></i>' : ''}<button onclick="${fn}" aria-label="${txt}" style="width:40px;height:40px;padding:0;display:flex;align-items:center;justify-content:center;border:1px solid ${on ? 'var(--ac)' : 'var(--bd)'};border-radius:8px;background:${on ? 'color-mix(in srgb,var(--ac) 35%,var(--card))' : 'var(--card)'}">${icon}</button></span>`;   // jak reszta UI: neutralna ramka, aktywny / najechany = pomarańczowy akcent
  const hookIco = `<img src="${ASSETS_DIR}/fishing_hook/fhook1.png" alt="" style="display:block;width:32px;height:32px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:22px\\'>🪝</span>'">`;
  // zakładki w prawym górnym rogu panelu łowienia: Skill tree (drzewko umiejętności łowienia) i Special drops
  // ikony (i, drzewko, Special drops) widać dopiero po pierwszym złowionym Crucian Carp (DEV: od razu)
  const tkOn = unl('tackle'), backBtn = fn => `<button onclick="${fn}" style="height:40px;padding:0 14px;font-weight:800;font-size:14px;border-radius:8px;background:var(--ac);color:var(--on-ac);border:1px solid var(--ac);box-shadow:0 2px 8px color-mix(in srgb,var(--ac) 45%,transparent)">Back to fishing</button>`;
  const sdTab = !fishTabsOn() && !tkOn ? '' : `<div style="position:absolute;top:6px;right:8px;display:flex;gap:6px">${ftOpen ? backBtn('window.toggleFishTree(false)') : tkOpen ? backBtn('window.toggleTackle(false)') : ''}${fishTabsOn() ? tabBtn(fbOpen, 'Fishing Bonuses', 'window.toggleFishBonuses()', uiIco('ui_info', 'ℹ️', 32)) + tabBtn(ftOpen, 'Fishing Skill Tree', 'window.toggleFishTree()', uiIco('ui_skills', '⭐', 32), fishSpDot()) : ''}${tkOn ? tabBtn(tkOpen, 'Tackle Upgrade', 'window.toggleTackle()', `<img src="${ASSETS_DIR}/fishing_rods/rod1.png" alt="" style="display:block;width:32px;height:32px;image-rendering:pixelated">`).replace('<span ', '<span id="tk-tab" ') : ''}</div>`;   // zakładka Special drops usunięta – dropy są na stałe pod rybą (sdCells)
  // panel łowienia: zamiast poziomu i XP – Twoje FP i wymagane FP zaznaczonej ryby (na czerwono, gdy za mało)
  const selFish = FISH.find(x => x.id === fishing.sel);
  const fpOk = canFish(selFish);
  // pasek łowienia: transition:none – szerokość ustawia płynnie pętla requestAnimationFrame (updateFishUI), bez animacji CSS „cofającej” pasek
  // okienko Fishing Bonuses (pod przyciskami, jak Special drops): tabela nazwa – wartość – źródło
  const fbBox = fbOpen ? `<div style="position:absolute;top:52px;right:8px;z-index:5;min-width:240px;background:var(--card);border:1px solid var(--bd);border-radius:10px;padding:8px 10px 10px;box-shadow:0 4px 14px #0006">`
    + `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px"><b>Fishing Bonuses</b><button onclick="window.toggleFishBonuses(false)" title="Close" style="padding:0 7px;font-weight:700;line-height:20px">X</button></div>`
    + (() => { const f = FISH.find(x => x.id === fishing.sel);
      return `<div data-tip="${catchTimeTip(f)}" style="display:flex;align-items:center;gap:8px;padding:6px 8px;margin-bottom:8px;border-radius:8px;background:color-mix(in srgb,var(--bd) 35%,var(--card));cursor:help">`
        + `<span style="font-size:18px">⏱</span><div style="flex:1;line-height:1.25"><small style="color:var(--mut)">Time per catch · ${f ? f.name : ''}</small><br><b style="font-size:15px">${catchRange(f)}</b></div></div>`; })()
    + `<div style="font-size:14px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.05em;margin-bottom:2px">Bonuses</div>`
    + `<table style="width:100%;border-collapse:collapse;font-size:14px">` + fishBonusRows().map(([n, v, tip]) => `<tr data-tip="${tip}" style="border-top:1px solid var(--bd);cursor:help"><td style="padding:4px 6px 4px 0"><b>${n}</b></td><td style="padding:4px 0;text-align:right;font-weight:700;color:#e69500;white-space:nowrap">${v}</td></tr>`).join('') + `</table></div>` : '';
  // zakładka Skill tree: nagłówek z punktami, łączną szansą na podwójny połów i resetem; plansza w renderFishTree()
  // przycisk „Back to fishing” jest w rzędzie ikon (obok „i”) – patrz sdTab
  const treeHead = `<div style="display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding-right:330px"><div><b>Fishing Skill Tree</b></div>`
    + `<div><b>Fishing Skill Points:</b> <b class="t2" style="display:inline">${fishing.sp || 0}</b></div>`
    + `<span data-tip="<b>Reset fishing skills</b>Refunds all purchased skills.<br>Refund: ${fSpent()} Fishing Skill Point${fSpent() === 1 ? '' : 's'}" style="display:inline-flex"><button onclick="window.resetFishTree()"${fSpent() ? '' : ' disabled'} style="font-size:14px">↺ Reset</button></span></div>`;
  // TACKLE UPGRADE (widok w panelu Fishing, wariant A): założona wędka i haczyk obok siebie – obecny → po ulepszeniu, koszt, Upgrade.
  // Wędki w użyciu (łowienie trwa) nie da się ulepszyć – przycisk wyszarzony z dymkiem; haczyk można zawsze. Brak sprzętu w slocie – napis.
  const tkCol = (sl, lab) => {
    const it = eq2[sl], id = sl === 'weapon' ? 'tk-rod' : 'tk-hook';
    if (!it) return `<div id="${id}" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:10px;padding-top:30px"><div class="slot" style="width:80px;height:80px;display:flex;align-items:center;justify-content:center;cursor:default">${uiIco('ui_question', '❔', 32, 'opacity:.4')}</div><small style="color:var(--mut)">No ${lab} equipped</small></div>`;
    const lvl = gearLevel(it), max = lvl >= gearMaxLevel(it), prev = max ? null : previewGear(it), c = upgradeCost(lvl);
    const have = (inv.find(x => x.mat && x.sl === c.mat) || {}).qty || 0, inUse = sl === 'weapon' && fishing.active;
    const tile = (x, t, k) => `<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><div class="slot${x ? ' r' + x.r : ''}" ${x ? `data-it="${k}"` : ''} style="width:80px;height:80px;display:flex;align-items:center;justify-content:center;cursor:default">${x ? ico(x) : ''}</div><small style="color:var(--mut)">${t}</small></div>`;
    return `<div id="${id}" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:10px"><b class="t${it.r}" style="font-size:22px">${it.name}</b>`
      + `<div style="display:flex;align-items:flex-start;gap:12px">${tile(it, 'Current', 'eq2:' + sl)}<div style="height:80px;display:flex;align-items:center">${uiIco('ui_arrow', '➡️')}</div>${tile(prev, max ? 'Max level' : 'Upgraded', 'tkprev:' + sl)}</div>`
      + (max ? `<button disabled style="width:200px">Max level</button>`
        : `<div style="display:flex;align-items:center;gap:6px;${have < c.qty ? 'color:#e53935' : ''}">${matIco(c.mat, 26, 22)}<span>${MATS[c.mat].name} ${have} / ${c.qty}</span></div>`
          + `<span ${inUse ? 'data-tip="<b>Currently fishing</b>Stop fishing to upgrade your rod."' : ''} style="display:inline-flex"><button class="tk-up" onclick="window.upgradeEq('${sl}')"${have < c.qty || busy || inUse ? ' disabled' : ''} style="width:200px">Upgrade</button></span>`)
      + `</div>`;
  };
  const tackleView = `<div style="padding-right:330px;margin-bottom:18px"><b>Tackle Upgrade</b></div><div style="display:flex;gap:24px;align-items:flex-start;width:100%;padding-bottom:8px">${tkCol('weapon', 'rod')}<div style="width:2px;align-self:stretch;background:var(--bd)"></div>${tkCol('hook', 'hook')}</div>`;
  if (tkOpen) $('body-fish').innerHTML = sdTab + fbBox + tackleView; else
  if (ftOpen) $('body-fish').innerHTML = sdTab + fbBox + treeHead; else
  // blok z tekstem ma min. wysokość pod ikonami (i / drzewko / haczyk), żeby „Go fishing” (100% szerokości) zawsze zaczynał się PONIŻEJ nich
  $('body-fish').innerHTML = sdTab + fbBox + `<div style="display:flex;flex-direction:column;align-items:flex-start;gap:8px"><div style="display:flex;flex-direction:column;gap:8px;${fishTabsOn() ? 'min-height:44px' : ''}"><div><span class="lb" data-tip="<b>Fishing Skill Points</b>Spend them in the Fishing Skill Tree.<br>Gained by reading a Fishing Guide."><b>Fishing Skill Points:</b></span> <b class="t2" style="display:inline">${fishing.sp || 0}</b></div>${fub().glowUnlock ? `<div><span class="lb" data-tip="<b>Fishing Guides</b>Click the fish when it glows to get a Fishing Guide.<br>Each fish gives a limited number."><b>${selFish ? guidesGot(selFish.id) : 0} / ${selFish ? guideCap(selFish.id) : 0}</b> Fishing Guides</span></div>` : ''}</div><button id="fish-toggle-btn" style="background:${fishing.active ? 'var(--ac)' : 'var(--card)'};color:${fishing.active ? '#fff' : 'var(--tx)'};border-color:${fishing.active ? 'var(--ac)' : 'var(--bd)'};font-weight:700;width:100%">${fishing.active ? 'Fishing...' : 'Go fishing'}</button></div>`;
  // RYBA + PASEK + LICZNIK: stały kontener pod #body-fish – NIE jest przebudowywany przy render() (np. klik w „Special drops”),
  // więc animacja pulsowania i pasek postępu nie restartują się. Sprite w ramce podmienia się tylko przy zmianie ryby.
  let fishLive = $('fish-live');
  if (!fishLive) {
    fishLive = document.createElement('div'); fishLive.id = 'fish-live';
    fishLive.style.cssText = 'display:flex;flex-direction:column;align-items:flex-start;gap:8px;margin-top:8px';
    fishLive.innerHTML = `<div id="fish-avatar"></div><div class="xpbar" style="width:100%"><i id="fish-prog" style="width:0;background:var(--ac);transition:none"></i></div><small id="fish-info" style="color:var(--mut)"></small><div id="fish-drops" style="width:100%"></div>`;
    $('body-fish').after(fishLive);
  }
  // data-avfish (NIE data-fish – ten atrybut obsługuje kliknięcie „wybierz rybę” w bocznym menu)
  // dopóki gracz NIE założy pierwszej wędki (strona 2 ekwipunku), w dużym oknie zamiast ryby jest „?” (ta sama grafika co nieodkryte dropy).
  // fishing.rodSeen ustawia się raz, przy pierwszym założeniu – potem zostaje, nawet gdy wędka zostanie zdjęta.
  if (!fishing.rodSeen && Object.values(eq2).some(isRod)) fishing.rodSeen = true;
  const avKey = selFish ? selFish.id + (fishing.rodSeen ? '' : ':?') : '';
  const avEl = $('fish-avatar');
  if (avEl.dataset.avfish !== avKey) {
    avEl.dataset.avfish = avKey;
    avEl.innerHTML = !selFish ? '' : `<div class="cell${fishing.rodSeen ? ' r' + (MATS[selFish.id].r || 0) : ''} fish-av-frame" onclick="window.clickFishAvatar()"${fishing.rodSeen ? '' : ' style="display:flex;align-items:center;justify-content:center"'}>${fishing.rodSeen ? matIco(selFish.id, 160, 120) : uiIco('ui_question', '❔', 112, 'opacity:.5')}</div>`;
  }
  avEl.classList.toggle('idle', !fishing.active);
  const avFr = avEl.querySelector('.fish-av-frame'); if (avFr) avFr.title = fishing.active ? 'Click to stop fishing' : 'Click to start fishing';
  // dropy pod rybą: przebudowa tylko przy zmianie (bez migania ikon przy każdym braniu)
  let fdEl = $('fish-drops'); if (!fdEl) { fdEl = document.createElement('div'); fdEl.id = 'fish-drops'; fdEl.style.width = '100%'; fishLive.appendChild(fdEl); }
  if (fdEl.dataset.html !== sdCells) { fdEl.dataset.html = sdCells; fdEl.innerHTML = sdCells; }
  fishLive.style.display = ftOpen || tkOpen ? 'none' : 'flex';   // w zakładce Skill tree i Tackle Upgrade chowamy rybę i pasek (łowienie trwa dalej w tle)
  renderFishTree();
  const fishToggleBtn = $('fish-toggle-btn');
  if (fishToggleBtn) fishToggleBtn.onclick = toggleFishing;
  updateFishUI();
  renderFishSide();
  renderActSide();
  renderXpSide();   // licznik postępu umiejętności po lewej
  renderQuestSide();   // questy (tylko w Expedition, po prawej)
  renderTut();   // samouczek ulepszania wędki (dymek)
  renderFightTut();   // samouczek pierwszej walki (reflektor + dymek)
  renderAtkSlot();   // slot 1: ikona obecnej broni
  renderBarAbils(); if (view === 'abil') renderAbilTab();   // ABILITIES: pasek + zakładka
  applySettings(); if (view === 'set') renderSettings();   // SETTINGS
  renderPortrait(); navLocks();

  const cRank = upgTree.centerHp || 0, isBought = cRank > 0, cMax = cRank >= CENTER_MAX;   // Battle Ready: ranga 0–3
  // elementy dymka skilli (kolory jak w WoW: złoty opis, biały nagłówek "Next rank:", zielony koszt)
  const skTitle = t => `<b style='font-size:23px;margin-bottom:2px'>${t}</b>`;
  const skRank = t => `<div style='color:#a39880;font-size:15px;margin-bottom:6px'>${t}</div>`;
  const skDesc = t => `<div style='color:#ffd100'>${t}</div>`;
  const skNext = t => `<div style='margin-top:12px;font-weight:700;color:#fff'>Next rank:</div><div style='color:#ffd100'>${t}</div>`;
  const skCost = `<div style='margin-top:12px;color:#3fdc3f'>Cost: ${SKILL_COST} ${spIco(16)} skill point</div>`;
  const T = upgTree.nodes,
  P0 = { center: { x: 0, y: 0 } };
  // tylko gałąź Twojej klasy, przestawiona poziomo w prawo (upgPos); kopie nodów z nowymi x / y
  const shown = UPG.filter(n => upgBranch(n) === (me.cls || 'warrior')).map(n => Object.assign({}, n, upgPos(n)));
  // PLANSZA: zwykła 2800 × 800 (środek X = 1400, Y = 400); WARRIOR (nody z br, układ „15”): rozmiar z zasięgu nodów (+ zapas),
  // Fortitude na środku dolnej krawędzi (X = połowa szerokości, Y = 160 px nad dołem planszy).
  // FC = punkt planszy (y, nad Fortitude) widoczny na środku okna przy pan = 0 – Fortitude stoi wtedy ok. 130 px nad dolną krawędzią okna (przy obecnym zoomie) – nad paskiem Skill Points.
  const fan = shown.some(n => n.br), fanW = Math.max(...shown.map(n => Math.abs(n.x))) + 200, fanH = Math.max(...shown.map(n => -n.y)) + 360;
  const BW = fan ? 2 * fanW : 2800, BH = fan ? fanH : 800, X = fan ? fanW : 1400, Y = fan ? fanH - 160 : 400;
  const FC = fan ? Math.max(60, Math.round(((($('treeContainer') || {}).clientHeight || innerHeight - 380) / 2 - 130) / currentZoom)) : 0;
  const FAN_COL = { war: '#e3b452', ber: '#e0483a', exe: '#a35ae0', gua: '#4f96e8' };   // kolor kupionej linii / pasków rang wg ścieżki
  // paski rang (pionowa kolumna po prawej stronie dużego noda): wypełnione od dołu, w kolorze ścieżki
  const pips = n => { const r = rankOf(n.id), m = n.max || 1; return Array.from({ length: m }, (_, i) => `<i${m - 1 - i < r ? ` style="background:${FAN_COL[n.pt]}"` : ''}></i>`).join(''); };
  shown.forEach(n => P0[n.id] = n);   // całe drzewko widoczne od początku (dawniej ścieżki odkrywały się dopiero po kupieniu Shatter / Determination – pole vis zostaje w data.js, ale nie jest już używane)
  const corners = [];   // (dawniej zablokowany róg – przy jednej gałęzi niepotrzebny)   // zablokowany róg (lewa góra); prawy dół i lewy dół zajęły nowe odnogi
  const lockTip = '<b>Locked</b><br>Coming in future updates';
  // node jest dostępny dopiero po kupieniu poprzedniego (req), przy wystarczającej ilości złota
  // nody ph („Coming soon” / „Locked”) też można kupić (bez efektu) – liczy się tylko wymaganie, ranga i skill pointy
  const nst = n => isMaxed(n.id) ? 'bought' : (!reqOk(n) || me.sp < SKILL_COST || busy) ? (T[n.id] ? 'bought' : 'disabled') : 'avail';
  const ln = (a, b, cls) => `<line x1="${X + a.x}" y1="${Y + a.y}" x2="${X + b.x}" y2="${Y + b.y}" class="upg-line ${cls}"></line>`;
  // MACKI: linie od finałów do Torment oplatają dwie splecione, fioletowe macki (sinusoidy po obu stronach linii,
  // zbiegające się przy końcach). Przygaszone, dopóki Torment nie jest kupiony; po zakupie świecą.
  const tentacle = (a, b, on) => {
    const x1 = X + a.x, y1 = Y + a.y, x2 = X + b.x, y2 = Y + b.y, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    const nx = -dy / L, ny = dx / L, waves = Math.max(2, Math.round(L / 45)), N = 60;
    const path = (ph, amp) => Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N, env = Math.sin(Math.PI * t) ** 0.7, o = amp * env * Math.sin(2 * Math.PI * waves * t + ph);
      return (i ? 'L' : 'M') + (x1 + dx * t + nx * o).toFixed(1) + ' ' + (y1 + dy * t + ny * o).toFixed(1);
    }).join(' ');
    const col = on ? '#c58bff' : '#7a4fb0', glow = on ? 'filter:drop-shadow(0 0 3px #b06cff)' : 'opacity:.75';
    return `<g style="${glow}" fill="none" stroke-linecap="round"><path d="${path(0, 7)}" stroke="${col}" stroke-width="3"/><path d="${path(Math.PI, 7)}" stroke="${col}" stroke-width="2.5"/><path d="${path(Math.PI / 2, 3)}" stroke="#2a1840" stroke-width="1.5"/></g>`;
  };
  // STRUGI KRWI: linie od finałów do Endure oplatają dwie falujące strugi krwi (grubsza i cieńsza) z ciemną żyłką
  // i kroplami skapującymi w dół. Przygaszone, dopóki Endure nie jest kupiony; po zakupie jasnoczerwone z poświatą.
  const bloodVein = (a, b, on) => {
    const x1 = X + a.x, y1 = Y + a.y, x2 = X + b.x, y2 = Y + b.y, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    const nx = -dy / L, ny = dx / L, waves = Math.max(1.5, L / 70), N = 60;
    const pt = (t, ph, amp) => { const env = Math.sin(Math.PI * t) ** 0.6, o = amp * env * (Math.sin(2 * Math.PI * waves * t + ph) + 0.35 * Math.sin(2 * Math.PI * waves * 2.3 * t + ph * 1.7)); return [x1 + dx * t + nx * o, y1 + dy * t + ny * o]; };
    const path = (ph, amp) => Array.from({ length: N + 1 }, (_, i) => { const [x, y] = pt(i / N, ph, amp); return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }).join(' ');
    const col = on ? '#e3342b' : '#6e1212', dark = on ? '#7a0c0c' : '#3a0808', fx = on ? 'filter:drop-shadow(0 0 3px #ff3b2f)' : 'opacity:.8';
    // krople: co ~55 px wisząca kropla pod grubszą strugą (kształt łezki skierowanej w dół)
    const drops = Array.from({ length: Math.max(1, Math.floor(L / 55)) }, (_, k) => {
      const t = (k + 0.6) / Math.max(1, Math.floor(L / 55) + 0.2); if (t >= 0.95) return '';
      const [x, y] = pt(t, 0, 6), h = 5 + (k % 3) * 2;
      return `<path d="M${x.toFixed(1)} ${(y + 2).toFixed(1)} q2.6 ${h * 0.6} 0 ${h} q-2.6 ${-h * 0.4} 0 ${-h}" fill="${col}"/>`;
    }).join('');
    return `<g style="${fx}" fill="none" stroke-linecap="round"><path d="${path(0, 6)}" stroke="${col}" stroke-width="4"/><path d="${path(Math.PI * 0.8, 4)}" stroke="${col}" stroke-width="2"/><path d="${path(0, 6)}" stroke="${dark}" stroke-width="1.2"/>${drops}</g>`;
  };
  // LASERY: linie od finałów ścieżek maga do Master of All Elements – widoczne DOPIERO po kupieniu Master of All Elements
  // (wcześniej zwykła przerywana linia). Jasne promienie w kolorze ścieżki, z której wychodzą (Lightning – żółty, Fire – czerwono-
  // pomarańczowy, Water – turkusowy): pulsująca szeroka poświata + promień + biały rdzeń + płynące „pakiety energii” i iskry na końcach.
  const LASER_COL = { l0_8: ['#ffd84a', '#fff6c0'], l1_8: ['#ff6a1a', '#ffd0a0'], l2_8: ['#2ad0c0', '#d4fff0'] };
  const laser = (a, b, on, f) => {
    if (!on) return '';
    const [col, core] = LASER_COL[f] || ['#c8aaff', '#ffffff'], x1 = X + a.x, y1 = Y + a.y, x2 = X + b.x, y2 = Y + b.y;
    const L = (w, c, o, extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}" ${extra}/>`;
    const spark = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="${core}" class="laserspark" style="filter:drop-shadow(0 0 8px ${col})"/>`;
    return `<g style="filter:drop-shadow(0 0 10px ${col}) drop-shadow(0 0 4px ${col})">`
      + L(26, col, .25, 'class="laserpulse"') + L(12, col, .9) + L(5, core, 1)
      + L(5, '#ffffff', .95, 'stroke-dasharray="6 34" class="laserflow"')   // płynące pakiety energii (od finału ścieżki do Master of All Elements)
      + spark(x1, y1) + spark(x2, y2) + `</g>`;
  };
  // WARRIOR (wygląd B): kupiona linia (oba końce kupione, rodzic wymaksowany) = ciągła miętowa 4 px; pozostałe = szare kropki 3 px
  const fanLn = (a, b, n, f) => {
    const p = `x1="${X + a.x}" y1="${Y + a.y}" x2="${X + b.x}" y2="${Y + b.y}"`;
    return T[n.id] && isMaxed(f) ? `<line ${p} stroke="#a9e8c8" stroke-width="4"/>` : `<line ${p} stroke="#4b4656" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>`;
  };
  const lines = fan ? shown.map(n => [n.from].concat(n.fromX || []).map(f => fanLn(P0[f], n, n, f)).join('')).join('') : corners.map(([x, y]) => ln(P0.center, { x, y }, 'off')).join('') +
    shown.map(n => [n.from].concat(n.fromX || []).map(f => ln(P0[f], n, T[n.id] && isMaxed(f) ? 'on' : 'off') + (n.id === 'ag' ? tentacle(P0[f], n, !!T[n.id]) : n.id === 'dj' ? bloodVein(P0[f], n, !!T[n.id]) : n.id === 'lj' ? laser(P0[f], n, !!T[n.id], f) : '')).join('')).join('');
  // dymek: przy nodach z rangami – ranga, obecny efekt i efekt następnej rangi; wymagania mówią o wymaksowaniu poprzedniego
  // DYMEK SKILLA w stylu WoW: większa nazwa, szara ranga, opis działania na złoto,
  // wyraźnie oddzielona sekcja "Next rank:", koszt na zielono (tylko gdy można jeszcze dokupić)
  const tipOf = n => {
    // nowy skill bez działania (soon): nazwa, ranga, opis 1. rangi i szary dopisek „Coming soon”
    if (n.soon) return skTitle(n.n) + (n.k === 'b' ? skRank(`Rank ${rankOf(n.id)}/${n.max || 1}`) : '') + skDesc(descAt(n, 1)) + `<div style='margin-top:12px;color:#a39880'>Coming soon</div>` + (isMaxed(n.id) ? '' : skCost);
    // pusty „Locked” (bez działania): ranga + koszt; łącznik między ścieżkami – dodatkowo wymaganie (oba sąsiednie skille wymaksowane)
    if (n.ph) return (n.reqN === 2 && n.reqAny ? lockTip + `<br><br>Requires: ${n.reqAny.map(id => (P0[id] || {}).n).join(' and ')} (max rank)` : lockTip) + `<br>Rank ${rankOf(n.id)}/${n.max || 1}` + (isMaxed(n.id) ? '' : skCost);
    const r = rankOf(n.id), mx = n.max || 1, big = n.k === 'b';
    // etykieta w prawym górnym rogu dymka: "Debuff" (fioletowa – Sunder, Withering, Curse of the Void) albo "Buff" (zielona – Terror)
    const lab = n.debuff ? ['Debuff', '#c58bff'] : n.buff ? ['Buff', '#5fcf70'] : null;
    const tag = lab ? `<span style='position:absolute;top:12px;right:14px;font-size:14px;font-weight:700;color:${lab[1]}'>${lab[0]}</span>` : '';
    let t = tag + (lab ? `<b style='font-size:23px;margin-bottom:2px;padding-right:72px'>${n.n}</b>` : skTitle(n.n)) + (big ? skRank(`Rank ${r}/${mx}`) : '');
    t += skDesc(descAt(n, Math.max(1, r)));
    if (r && r < mx && typeof n.d === 'function') t += skNext(descAt(n, r + 1));
    return isMaxed(n.id) ? t : t + skCost;   // bez dopisków "Requires ..." – wymagania widać po zablokowanym nodzie
  };
  // klasy noda: small = mały node, cap = skill na końcu ścieżki (większy), soon = nowy skill bez działania (szary)
  // has = kupiona co najmniej 1 ranga (aureola), lock = pusty zablokowany node bez ikony (miejsce na przyszły skill)
  // skille „Coming soon” (soon) też bez ikony – puste kółko jak Locked (2026-12-07; dawne zastępcze ikony innych skilli zostają w data.js na później)
  // max = wymaksowany (ramka C: jasnozłota aureola z pomarańczowym konturem, makieta mockups/drzewko-start)
  // near = pasek rang widoczny (2026-12-08): node ma rangę, da się go kupić albo dzieli go od niego jeden mały node, który już da się kupić –
  // dalsze nody bez pustych pasków
  const near = n => !!(rankOf(n.id) || reqOk(n) || [n.req, ...(n.reqAny || [])].some(id => { const q = id && UPG.find(u => u.id === id); return q && q.k === 's' && reqOk(q); }));
  const ncls = (n, st) => `upg-node${n.k == 's' ? ' small' : ''}${n.k === 'b' && near(n) ? ' near' : ''}${n.cap ? ' cap' : ''}${n.soon ? ' soon' : ''}${rankOf(n.id) ? ' has' : ''}${isMaxed(n.id) ? ' max' : ''}${n.ph && !n.soon ? ' lock' : ''} ${st}`;
  const rkSeg = (r, m) => Array.from({ length: m }, (_, i) => `<i${i < r ? ' class="on"' : ''}></i>`).join('');   // segmenty paska rang (kupione = złote)
  const nodes = shown.map(n => {
    const st = nst(n);
    // licznik rang (np. 1/3, 1/1) w prawym dolnym rogu każdego dużego noda: ciemne tło, wyraźna obwódka;
    // złoty = wymaksowany, biały = częściowo kupiony, szary = nic nie kupione
    const rk = rankOf(n.id), mx = n.max || 1, bcol = rk >= mx ? '#f2c200' : rk ? '#ffffff' : '#a39880';
    // WARRIOR (wariant K3, 2026-12-08): pierścień w kolorze stanu (.ring) i pasek rang z segmentów (.rkbar) pod każdym dużym nodem – także przy „Coming soon” i pustych „Locked”
    const badge = fan ? (n.k === 'b' ? `<i class="ring"></i><div class="rkbar">${rkSeg(rk, mx)}</div>` : '') : n.k === 'b' && !n.ph ? `<div class="rkb" style="position:absolute;right:-9px;bottom:-9px;min-width:26px;padding:1px 4px;border-radius:7px;background:#120d08;border:1.5px solid ${bcol};color:${bcol};font-size:14px;font-weight:800;line-height:14px;text-align:center;box-shadow:0 0 4px #000;z-index:1">${rk}/${mx}</div>` : '';
    return `<div class="${ncls(n, st)}" data-id="${n.id}" style="left:${X + n.x}px;top:${Y + n.y}px" data-tip="${tipOf(n)}"${st == 'avail' ? ` onclick="window.buyNode('${n.id}')"` : ''}><span class="ic">${n.ph ? '' : n.ic}</span>${badge}</div>`;
  }).join('') + corners.map(([x, y]) => `<div class="upg-node disabled" style="left:${X + x}px;top:${Y + y}px" data-tip="${lockTip}"><span class="ic"></span></div>`).join('');
  // BATTLE READY (środkowy node, 3 rangi): stan jak przy innych nodach z rangami – częściowo kupiony bez punktów = „bought” (aureola), nie szary
  const centerState = cMax ? 'bought' : (me.sp < SKILL_COST || busy) ? (isBought ? 'bought' : 'disabled') : 'avail';
  const brTxt = r => `Start each combat with ${CENTER_RAGE * r} Rage`;
  const centerTip = skTitle('Battle Ready') + skRank(`Rank ${cRank}/${CENTER_MAX}`) + skDesc(brTxt(Math.max(1, cRank)))
    + (isBought && !cMax ? skNext(brTxt(cRank + 1)) : '') + (cMax ? '' : skCost);
  const cCls = `upg-node center-node near${isBought ? ' has' : ''}${cMax ? ' max' : ''} ${centerState}`;

  // przycisk resetu skilli: aktywny tylko, gdy coś jest kupione (i nie trwa walka)
  const rb = $('skillreset'), refund = skillRefund();
  if (rb) {
    rb.disabled = busy || refund === 0;
    // dymek w stylu opisów przedmiotów (obsługiwany przez wspólny system data-tip, działa też na wyłączonym przycisku)
    $('skillresetw').dataset.tip = `<b>Reset skills</b>Refunds all purchased skills, including "Battle Ready".<br>Refund: ${refund} skill point${refund === 1 ? '' : 's'}` + (busy ? '<br>Unavailable during combat' : refund ? '' : '<br>No skills purchased');
  }

  // ikona środkowego skilla (piorun) z assets/skills – SKILL_ICON_CENTER z data.js (gdy brak pliku: ⚡)
  // zasięg przeciągania planszy = rozmiar widocznego drzewka (+ zapas) – przeliczany z przybliżeniem przy każdym ruchu
  __set_treeExt({ x: Math.max(300, ...shown.map(n => Math.abs(n.x))) + 120, y: Math.max(200, ...shown.map(n => Math.abs(n.y))) + 120 });
  const key = shown.map(n => n.id).join(',');
  const tcOld = $('treeContent');
  if (tcOld && key === treeKey) {
    // AKTUALIZACJA W MIEJSCU: zmieniamy tylko stan nodów, dymki, liczniki rang i linie – obrazki ikon zostają nietknięte
    $('treeLines').innerHTML = lines;
    shown.forEach(n => {
      const el = tcOld.querySelector(`[data-id="${n.id}"]`); if (!el) return;
      const st = nst(n);
      el.className = ncls(n, st);
      el.dataset.tip = tipOf(n);
      el.removeAttribute('onclick'); el.onclick = st == 'avail' ? () => window.buyNode(n.id) : null;
      const rkEl = el.querySelector('.rkbar'); if (rkEl) rkEl.innerHTML = rkSeg(rankOf(n.id), n.max || 1);
      const b = el.querySelector('.rkb');
      if (b) { const rk = rankOf(n.id), mx = n.max || 1, c = rk >= mx ? '#f2c200' : rk ? '#ffffff' : '#a39880'; b.textContent = `${rk}/${mx}`; b.style.borderColor = c; b.style.color = c; }
    });
    const ce = tcOld.querySelector('[data-id="center"]');
    if (ce) {
      ce.className = cCls; ce.dataset.tip = centerTip;
      const crk = ce.querySelector('.rkbar'); if (crk) crk.innerHTML = rkSeg(cRank, CENTER_MAX);
      ce.removeAttribute('onclick'); ce.onclick = centerState == 'avail' ? () => window.buyUpg('centerHp') : null;
      const ub0 = ce.querySelector('.upg-badge'); if (ub0) ub0.style.display = isBought ? 'none' : '';
    }
    tcOld.style.transform = `translate(${panX}px,${panY}px) scale(${currentZoom})`;
  } else {
  __set_treeKey(key);
  $('body-upg').innerHTML = `<div class="upg-tree-container${fan ? ' fan' : ''}" id="treeContainer"><div class="upg-tree-content" id="treeContent" style="left:50%;top:50%;width:${BW}px;height:${BH}px;margin:${FC - Y}px 0 0 ${-X}px;transform-origin:${X}px ${Y - FC}px;transform:translate(${panX}px,${panY}px) scale(${currentZoom})"><svg class="upg-svg-lines" id="treeLines" viewBox="0 0 ${BW} ${BH}">${lines}</svg><div class="${cCls}" data-id="center" style="top:${Y}px;left:${X}px" data-tip="${centerTip}"${centerState == 'avail' ? ` onclick="window.buyUpg('centerHp')"` : ''}><span class="ic">${fan ? `<img src="${ASSETS_DIR}/skills/round/skill_battle_ready.png" alt="">` : SKILL_ICON_CENTER}</span><div class="upg-badge"${isBought ? ' style="display:none"' : ''}>1</div>${fan ? `<i class="ring"></i><div class="rkbar">${rkSeg(cRank, CENTER_MAX)}</div>` : ''}</div>${nodes}</div></div>`;
  }

  const container = $('treeContainer');
  // LICZNIK SKILL POINTÓW: pasek na dole planszy (poza treeContent, więc stoi w miejscu przy przesuwaniu i przybliżaniu)
  // ta sama liczba co przy złocie (punkty z poziomów jeszcze niepokazanych dochodzą razem z animacją level-upu)
  if (container) {
    const spN = Math.max(0, me.sp - Math.max(0, me.lvl - lastLvl));
    let bar = container.querySelector('.sp-bar');
    if (!bar) { bar = document.createElement('div'); container.appendChild(bar); }
    bar.className = `sp-bar${spN ? '' : ' zero'}`;
    bar.innerHTML = `<img src="${ASSETS_DIR}/ui/ui_sp.png" alt="">` + (spN ? `<span><b>${spN}</b> Skill Point${spN === 1 ? '' : 's'} to spend</span>` : '<span>No Skill Points left - level up to earn more</span>');
  }
  if (container) {
    container.onmousedown = e => {
      e.preventDefault();
      setPanMoved(false);
      setPanDrag({ x: e.clientX, y: e.clientY, px: panX, py: panY });
    };
    container.onwheel = e => {
      e.preventDefault();
      // przybliżanie względem ŚRODKA obecnego widoku: punkt planszy na środku ekranu zostaje na miejscu
      // (pozycja na ekranie = pan + punkt × zoom, więc przy zmianie zoomu pan skalujemy tym samym współczynnikiem)
      // WARRIOR (układ „15”): najmniejsze przybliżenie = całe drzewko w oknie (od Fortitude po szczyt, + zapas), zamiast stałego 0.5
      const topY = Math.min(...shown.map(n => n.y)), fanH = -topY + 170, fanW2 = 2 * Math.max(...shown.map(n => Math.abs(n.x))) + 170;
      const zMin = fan ? Math.min(0.5, container.clientHeight / fanH, container.clientWidth / fanW2) : 0.5;
      const z0 = currentZoom;
      setCurrentZoom(e.deltaY < 0 ? Math.min(2.5, currentZoom + 0.15) : Math.max(zMin, currentZoom - 0.15));
      const k = currentZoom / z0; setPanX(panX * k); setPanY(panY * k);
      clampPan();
      const tc = $('treeContent');
      if (tc) tc.style.transform = `translate(${panX}px,${panY}px) scale(${currentZoom})`;
    };
  }

  const back = (a, t) => `<div class="row"><button data-a="${a}" class="bkac"${busy ? ' disabled' : ''}>Back</button><b>${t}</b></div>`, D = curDun(), N = D.mobs.length;   // każdy Back (lista przeciwników, lochy, walka w lochu) – pomarańczowy, jak Auto i Back w oknie walki
  // lista lokacji Aktu 1 (dokładnie jak wcześniej)
  // lokacja jest zablokowana, dopóki nie pokonasz bossa (czerwona poświata) poprzedniej lokacji
  // lokacje wybranego aktu; data-i = indeks w ALL_LOCS (wspólny dla wszystkich aktów: Akt 1 = 0–4, Akt 2 = 5–9, Akt 3 = 10–14)
  const actI = actsOn() ? (eact ?? 0) : 0, off = ACT_START[actI];
  const BIOME_IMG = { Forest: 'biome_forest', Graveyard: 'biome_graveyard', Tundra: 'biome_tundra', Desert: 'biome_desert', Volcano: 'biome_volcano',
    Swamp: 'biome_swamp', 'Lost Jungle': 'biome_lost_jungle', 'Mountain Pass': 'biome_mountain_pass', 'Orc Warcamp': 'biome_orc_warcamp', 'Abyssal Rift': 'biome_abyssal_rift' };   // obrazy krain w assets/biomes, 128×64 (pozostałe – kolor + emoji, do czasu grafik); wspólne dla kart (układ New) i kafelków (układ Classic)
  const locTiles = `<div class="tiles">` + ACTS[actI].locs.map((l, j) => { const i = off + j; return !locOpen(i)
    ? `<div class="tile lock"><span class="ic">${l.e}</span><b>${l.n}</b></div>`   // zablokowana kraina: bez podpowiedzi „Defeat: …” (nie pokazujemy, którego bossa trzeba pokonać)
    : (l.bg || BIOME_IMG[l.n]) ? `<button class="tile biome" data-a="eloc" data-i="${i}"${fishing.active ? ' disabled' : ''} style="--biome:url(${ASSETS_DIR}/biomes/${l.bg || BIOME_IMG[l.n]}.png)"><b>${l.n}</b></button>`   // KAFELEK Z GRAFIKĄ KRAINY (data.js: bg) zamiast emoji
    : `<button class="tile" data-a="eloc" data-i="${i}"${fishing.active ? ' disabled' : ''}><span class="ic">${l.e}</span><b>${l.n}</b></button>`; }).join('') + `</div>`;
  // KARTY (jedyny wybór krain w układzie New): ścieżka aktów I → II → III (klik = zmiana aktu, tylko odblokowane), pod nią 5 wysokich kart krain; obraz krainy ×4 albo kolor + emoji
  const cards = () => { const L = ACTS[actI].locs || [], COLS = ['#2c4a24', '#3a2f4a', '#2a4a5e', '#6a5428', '#6a2a1c'], lockA = busy || fishing.active;
    const prog = i => Math.min(5, ((me.eprog || {})[i]) || 0), curI = Math.max(...L.map((_, j) => locOpen(off + j) ? off + j : -1));
    const actOpen = k => k === 0 || (actsOn() && (UNLOCK() || ACT_START[k] <= locUnlocked));
    const steps = ACTS.map((a, k) => `<button class="lstep${k === actI ? ' on' : ''}"${actOpen(k) && !lockA && k !== actI ? ` data-act="${k}"` : ''}${actOpen(k) ? '' : ' disabled'}><img src="${ASSETS_DIR}/ui/act_${k + 1}.png" alt="Act ${k + 1}" draggable="false"></button>`).join('');   // TABLICZKI: sama cyfra aktu ×3 w złotej ramce (assets/ui/act), bez napisu ACT, kół i linii
    // przesunięcie kadru w poziomie (px na ekranie, wielokrotność 4 = 1 piksel obrazka ×4): karta pokazuje tylko środek obrazka, a sfinks / krater leżą bardziej w prawo
    const BIOME_BX = {};   // (Desert / Volcano mają już własne kadry kart – lista zostaje na przyszłe krainy bez pliku _card)
    // osobny pionowy kadr do karty (84×128 z obrazka 128×128, w grze ×2 = 168×256): widać ok. 4× więcej niż z pasa 128×64 ×4; plik <obraz>_card.png
    const BIOME_CARD = new Set(['Forest', 'Graveyard', 'Tundra', 'Desert', 'Volcano', 'Swamp', 'Lost Jungle', 'Mountain Pass', 'Orc Warcamp', 'Abyssal Rift']);
    const cs = L.map((l, j) => { const i = off + j, open = locOpen(i), pr = prog(i), bg0 = l.bg || BIOME_IMG[l.n], tall = bg0 && BIOME_CARD.has(l.n), bg = tall ? bg0 + '_card' : bg0;
      const inner = `<span class="lart${bg ? ' img' : ''}" style="--c:${COLS[j % 5]};${bg ? `--img:url(${ASSETS_DIR}/biomes/${bg}.png)` : ''}${!tall && BIOME_BX[l.n] ? `;--bx:${BIOME_BX[l.n]}px` : ''}">${bg ? '' : `<span class="em">${l.e}</span>`}</span>`
        + `<span class="foot"><b>${l.n}</b>${open ? '' : '<small>Locked</small>'}<span class="pips">${[0, 1, 2, 3, 4].map(k => `<i class="${k < pr ? 'd' : ''}"></i>`).join('')}</span></span>`;
      const cls = `lcard${open ? '' : ' lock'}${i === curI ? ' cur' : ''}${pr >= 5 ? ' done' : ''}`;
      return open && !fishing.active ? `<button class="${cls}" data-a="eloc" data-i="${i}">${inner}</button>` : `<div class="${cls}">${inner}</div>`; }).join('');
    return `<div id="loccards"><div class="lsteps">${steps}</div><div class="lcards">${cs}</div></div>`; };
  // placeholdery Aktu 2 i 3: 5 zablokowanych lokacji
  const lockedLocs = `<div class="tiles">` + Array.from({ length: 5 }, () => `<div class="tile lock"><b>???</b><small>Coming soon</small></div>`).join('') + `</div>`;
  $('body-exp').innerHTML = eloc == null ? (
      ACTS[actI].locs ? (LAY_NEW ? cards() : locTiles) : lockedLocs
    ) : LAY_NEW ? mobPick(back) : back('eback', `${ALL_LOCS[eloc].e} ${ALL_LOCS[eloc].n}`) + `<div class="tiles mobt">` + ALL_LOCS[eloc].mobs.map((m, i) => `<button class="tile${i == esel ? ' sel' : ''}${i == ALL_LOCS[eloc].mobs.length - 1 ? ' boss' : ''}${mobOpen(eloc, i) ? '' : ' mlock'}" data-a="esel" data-i="${i}"${busy || fishing.active || !mobOpen(eloc, i) ? ' disabled' : ''}>${lvlTag(m, i == ALL_LOCS[eloc].mobs.length - 1)}${winTag(m)}${mobIco(m, 64)}<b>${m.n}</b><small>+${mobXp(m)} XP</small></button>`).join('') + `</div>`;
  { const h = document.querySelector('#v-dun h2'); if (h) h.textContent = dloc != null && curDun().raid ? 'Raids' : 'Dungeons'; }
  // ZAKŁADKA RAIDS: kafelki raidów (od req poziomu); kliknięcie otwiera raid w widoku lochu (ten sam mechanizm: kolejni bossowie, przerwy, opisy)
  { const rb = $('body-raid'); if (rb) rb.innerHTML = `<div class="grid9">` + DUNS.map((X, i) => [X, i]).filter(([X]) => X.raid).map(([X, i]) => !dunLvlOk(i)
      ? `<div class="tile lock"><span class="ic">${X.e}</span><b>${X.n}</b><small style="color:var(--ac);font-weight:700">From level ${X.req}</small></div>`
      : `<button class="tile" data-a="rloc" data-i="${i}"><span class="ic">${X.e}</span><b>${X.n}</b><small>${Math.min(dProgOf(i), X.mobs.length)}/${X.mobs.length}</small></button>`).join('') + `</div>`; }
  const DL = DUNS.map((X, i) => i).filter(i => !DUNS[i].raid);   // zakładka Dungeons: bez raidów
  // WYBÓR LOCHU (wariant G): prosta lista – jeden wiersz na loch: pasek z lewej w kolorze akcentu (wspólny dla wszystkich), nazwa, zakres poziomów (wejście–poziom bossa),
  // kropki postępu (po jednej na przeciwnika) i status po prawej (CLEARED / x/N / LEVEL n). Bez ikon. Zablokowane przyciemnione i nieklikalne,
  // bez podświetlania żadnego lochu (kliknięcie od razu wchodzi do lochu). Kliknięcie wiersza otwiera listę przeciwników lochu.
  $('body-dun').innerHTML = dloc == null ? `<div class="dlist">` + DL.map(i => {
        const X = DUNS[i], N = X.mobs.length, pr = Math.min(dProgOf(i), N), ok = dunLvlOk(i), c = 'var(--ac)';   // jeden wspólny kolor (akcent gry) dla wszystkich lochów
        const lv = `Level ${X.req || 10}–${Math.max(...X.mobs.map(m => m.l || 0))}`;
        const pips = X.mobs.map((_, k) => `<span class="dpip${k < pr ? ' on' : ''}"></span>`).join('');
        const st = !ok ? `<span class="dpill lck">LEVEL ${X.req || 10}</span>` : pr >= N ? `<span class="dpill def">CLEARED</span>` : `<span class="dpill rdy">${pr}/${N}</span>`;
        const inner = `<b class="dnm">${X.n}</b><span class="dlv">${lv}</span><span class="dpg">${pips}</span><span class="dst">${st}</span>`;
        return ok ? `<button class="drow" style="--dc:${c}" data-a="dloc" data-i="${i}">${inner}</button>` : `<div class="drow lck" style="--dc:${c}">${inner}</div>`; }).join('') + `</div>` : (dfight ? back('dfback', dunRes && !fightOn ? '' : `${D.e} ${D.n}`) + (dunRes && !fightOn ? `<div class="dres">${dunRes.win ? '<span class="resv win">VICTORY</span><span class="ress">THE ENEMY HAS FALLEN</span>' : '<span class="resv lose">DEFEAT</span><span class="ress">YOU HAVE FALLEN</span>'}</div>` : '') : back('dback', `${D.e} ${D.n} · ${Math.min(dunProg(), N)}/${N}`))
      // UKŁAD 2B (scena): LEWO – oglądany przeciwnik (dview) w dużym podglądzie na tle w szachownicę (jak wybór przeciwnika w Expedition),
      // pod nim 3 miniatury przeciwników (każdego można kliknąć, żeby zobaczyć dropy; walczyć tylko z kolejnym niepokonanym = dprog, dalsi wyszarzeni);
      // PRAWO – special drops jako lista z nazwami, opis (lore), na dole bilety i FIGHT z kosztem
      + (dfight ? `<div id="dunfight-slot"></div>` : (() => { const v = Math.min(dview, N - 1), vm = D.mobs[v], dP = dunProg();
        const thumbs = D.mobs.map((m, i) => `<button class="tile dmob${i === v ? ' sel' : ''}${i > dP ? ' dlock' : ''}" data-a="dsel" data-i="${i}"${busy ? ' disabled' : ''}>${mobIco(m, 64)}<b>${m.n}</b></button>`).join('');
        return `<div class="dun2"><div class="dleft"><div class="dstage${v > dP ? ' dlock' : ''}">${lvlTag(vm, false)}${winTag(vm)}<div class="pvbig">${mobIco(vm, 192)}</div><b class="dsnm">${vm.n}</b></div>`
          + `<div class="dthumbs">${thumbs}</div></div>`
          + `<div class="dright"><div class="dundrops">${dunDrops(vm, v)}</div><div class="dlorebox">${loreHtml(v)}</div>${dunFightBtn(v)}</div></div>`; })());
  // okno walki: w trybie walki lochu przeniesione DO karty lochu (zamiast listy przeciwników), w pozostałych przypadkach na swoim miejscu nad plecakiem
  if (view == 'dun' && dloc != null && dfight && $('dunfight-slot')) $('dunfight-slot').appendChild(FIGHTBOX);
  else if (LAY_NEW) { if (FIGHTBOX.parentNode !== $('mcol')) $('mcol').insertBefore(FIGHTBOX, $('xpdock')); }   // walka nad paskiem XP   // układ New: plecak jest w prawej kolumnie – walka zostaje w środku
  else if (FIGHTBOX.parentNode !== $('invcard').parentNode || FIGHTBOX.nextElementSibling !== $('invcard')) $('invcard').before(FIGHTBOX);

  const m = curMob(); FIGHTBOX.hidden = !m || (view == 'dun' && !dfight);   // loch: okno walki tylko po kliknięciu Fight
  { const show = FIGHTBOX.hidden || !FIGHTBOX.offsetParent ? null : m; if (show && show !== fbIntroMob) fightIntro(); fbIntroMob = show; }   // WEJŚCIE DO WALKI: tylko gdy okno walki pojawia się z nowym przeciwnikiem (seria / Auto z tym samym – bez animacji)
  // WYPRAWA: po kliknięciu przeciwnika znikają plecak i karta wyboru przeciwnika (zostaje samo okno walki z Back w lewym górnym rogu);
  // wracają po Collect / Back. Podczas łowienia wszystko zostaje (złowione ryby lecą do plecaka).
  if ((view != 'exp' || !m) && expRes) { endExp(); setTimeout(render, 0); }   // wyjście z ekranu wyniku bez Collect: łup i tak trafia do plecaka
  // (plecak zostaje widoczny pod oknem walki)
  const expFight = view == 'exp' && !!m && !fishing.active;
  if (expFight) $('v-exp').style.display = 'none';
  $('fbackrow').style.display = view == 'exp' && m ? 'flex' : 'none';
  $('fbackrow').firstChild.disabled = busy;   // w trakcie walki nieaktywny
  // po walce: Back znika, w jego miejscu napis wyniku – VICTORY (złoty) / DEFEAT (czerwony) z małym podpisem pod spodem
  const showRes = !!(expRes && !fightOn);
  $('fbackrow').firstChild.style.display = showRes ? 'none' : '';
  $('fres').innerHTML = showRes ? (expRes.win ? '<span class="resv win">VICTORY</span><span class="ress">THE ENEMY HAS FALLEN</span>' : '<span class="resv lose">DEFEAT</span><span class="ress">YOU HAVE FALLEN</span>') : '';   // duży napis + mały podpis (jak w RPG)
  $('loot').hidden = !(expRes && expRes.win && !fightOn);
  // układ New: tabliczka łupu – rząd przedmiotów, pod nim kula XP + liczba i moneta + liczba (bez napisu XP)
  if (!$('loot').hidden && LAY_NEW) $('loot').innerHTML = `<div class="li">${expRes.loot.length
    ? expRes.loot.map((i, n) => `<div class="cell r${i.r || 0}" data-it="loot:${n}">${invIco(i)}${i.qty > 1 ? `<span class="qty">${i.qty}</span>` : ''}${cellMarks(i, false)}</div>`).join('')
    : expRes.had ? '' : `<small>No loot</small>`}</div>`
    + `<div class="lr">${expRes.xp ? `<span class="x"><img src="${ASSETS_DIR}/ui/ui_xp.png" alt="" draggable="false"><b>+${expRes.xp}</b></span>` : ''}<span class="g"><img src="${ASSETS_DIR}/ui/ui_coin.png" alt="" draggable="false"><b>+${expRes.gold}</b></span></div>`;
  else if (!$('loot').hidden) $('loot').innerHTML = (expRes.loot.length
    ? expRes.loot.map((i, n) => `<div class="cell r${i.r || 0}" data-it="loot:${n}">${invIco(i)}${i.qty > 1 ? `<span class="qty">${i.qty}</span>` : ''}${cellMarks(i, false)}</div>`).join('')   // tylko podgląd (dymek, Shift = porównanie) – bez zakładania
    : expRes.had ? '' : `<small>No loot</small>`)
    + `<div class="rw">${expRes.xp ? `<span style="color:#8e44ad">+${expRes.xp} XP</span>` : ''}<span style="color:#e69500">+${expRes.gold} ${goldIco(16)}</span></div>`   // pod łupem: +XP i +złoto;
  // walka niżej: pas na górze okna walki zarezerwowany na ikony buffów (lewo) i debuffów (prawo) – 6 px odstępu + 36 px kafelek,
  // żeby nie zasłaniały postaci ani nazwy przeciwnika
  const arenaEl = $('fightbox').querySelector('.arena');
  if (arenaEl) {   // walka niżej o tyle, żeby pod licznikiem DMG / TURN zmieścił się rząd debuffów (36 px) – nic nie nachodzi na przeciwnika
    const lw = $('logwrap'); arenaEl.style.paddingTop = '38px';
    if (lw && lw.parentElement === FIGHTBOX && lw.offsetHeight) arenaEl.style.paddingTop = Math.max(38, lw.offsetTop + lw.offsetHeight + 4 + 36 + 2 - arenaEl.offsetTop) + 'px';
  }
  if (m) {
    const fmEl = $('fm');
    if (fmEl) {
      fmEl.innerHTML = mobIco(m, 128);   // grafika przeciwnika (pixel art) albo emoji
      { const pn = $('pname'); if (pn) pn.textContent = me.name || 'You'; }   // nazwa postaci zamiast „You”
      const fpEl = $('fp'), hk = me.cls || 'warrior'; if (fpEl && fpEl.dataset.hero !== hk) { fpEl.dataset.hero = hk; fpEl.innerHTML = heroIco(128); }   // postać gracza (raz – nie miga przy odświeżaniu)
      fmEl.classList.toggle('boss', isBoss(m));
      fmEl.classList.toggle('dead', deadMob === m && (fightOn || !!(view == 'dun' ? dunRes : expRes)));   // pokonany wróg nie wraca na ekranie wyniku
    }
    $('nm').innerHTML = `${m.n}${lvlTag(m, isBoss(m))}`;
    if (LAY_NEW) { setHead(document.querySelector('#uf1 .hd'), `hero/hero_${me.cls || 'warrior'}`, 5, 33); setHead(document.querySelector('#uf2 .hd'), mobImg(m), 5, 33); }   // ramki postaci: same głowy (×5)   // statystyki przeciwnika – ikona „i” w prawym górnym rogu okna walki (obok listy dropów)
    const s = mstats(m);
    $('info').style.display = 'none';   // dawny rozwijany panel statystyk – zastąpiony dymkiem ikony „i”
    if (lastMob !== m && !busy) __set_live(null);   // inny przeciwnik → panel znów pokazuje statystyki bazowe
    renderInfo(m);
    // przycisk „Show battle log” (absolutnie pod przeciwnikiem) zjeżdża pod panel ℹ️, gdy ten jest otwarty
    { const lw = $('logwrap'); if (lw && lw.parentElement !== FIGHTBOX) FIGHTBOX.appendChild(lw); }
    { let db = $('dropbtn'); if (!db) { db = document.createElement('div'); db.id = 'dropbtn'; db.innerHTML = `<img src="${ASSETS_DIR}/ui/tup_plunder.png" alt="" draggable="false" onerror="this.outerHTML='🎁'">`; }
      if (db.parentElement !== FIGHTBOX) FIGHTBOX.appendChild(db); db.hidden = view !== 'exp'; db.dataset.tip = dropTip(m); }
    // STATYSTYKI PRZECIWNIKA: ikona „i” (assets/ui/ui_info.png, jak w Fishing) na lewo od listy dropów – po najechaniu dymek z grafiką i statystykami
    { let ib = $('infobtn'); if (!ib) { ib = document.createElement('div'); ib.id = 'infobtn'; ib.innerHTML = uiIco('ui_info', 'ℹ️', 32); }
      if (ib.parentElement !== FIGHTBOX) FIGHTBOX.appendChild(ib); ib.classList.toggle('solo', view !== 'exp'); renderInfo(m); }   // dymek ze statystykami (bez rozwijanego panelu)   // LISTA DROPÓW – tylko wyprawa (lochy mają własny panel dropów)   // DPS meter (ramka ze smokami) w prawym górnym rogu okna walki – stała pozycja, niezależna od paska i panelu ℹ️
    if (lastMob !== m && !busy) { setLastMob(m); setShowInfo(false); renderDebuffs({}); (__set_dpsHist([]), __set_heroBackT(0), setDps({}, 0)); const h0 = frailHp(s.hp);
      // Elemental Barrier widoczna już przed walką: niebieska końcówka paska i HP + tarcza / maks. HP (bez ikony buffa)
      const sh0 = Math.round(d.hp * (ub().barrier || 0) / 100), tot = d.hp + sh0;
      { const u0 = ub(), N = u0.elemMaster ? 4 : 5, pv = {};   // podgląd przed walką: ikony energii z ich stosami startowymi (wszystkie 1)
        if (u0.bolt) pv.bolt = { st: 1, tip: `Stacks: 1/${N}<br>At ${N} stacks a lightning bolt strikes your enemy` };
        if (u0.fire) pv.fire = { st: 1, tip: `Stacks: 1/${N}<br>At ${N} stacks they detonate for ${+u0.fire.toFixed(2)}% of the enemy maximum health` };
        if (u0.water) pv.water = { st: 1, tip: `Stacks: 1/${N}<br>At ${N} stacks you heal for ${+u0.water.toFixed(2)}% of your maximum health` };
        renderPBuffs(pv); }
      $('hp1').style.width = d.hp / tot * 100 + '%'; $('sh1').style.left = d.hp / tot * 100 + '%'; $('sh1').style.width = sh0 / tot * 100 + '%';
      $('hp2').style.width = (h0 / Math.round(s.hp) * 100) + '%'; $('ht1').textContent = tot + '/' + d.hp; $('ht2').textContent = h0 + '/' + Math.round(s.hp); hpPct(1, d.hp, d.hp); hpPct(2, h0, Math.round(s.hp)); setRage(Math.min(RAGE_MAX, CENTER_RAGE * (upgTree.centerHp || 0)));   /* podgląd przeciwnika: Rage na start walki (Battle Ready), było 0 */ swipeBar(null); }
  }
  { const dcd = view == 'dun' && m && dsel >= 0 && !dunTix() ? 1 : 0;   // loch: brak Dungeon Ticket → przycisk nieaktywny (czerwona 1 przy bilecie)
    const done = expRes && !fightOn;   // wyprawa po walce: Collect (wygrana) / Back (przegrana)
    $('go').disabled = done ? busy : fightOn ? skipFight : (busy || fishing.active || dcd > 0);
    const tix = view == 'dun' && !done && !fightOn;   // loch przed walką (także po walce – kolejna): AUTO z kosztem jak Fight! (wariant T2) – bilet + 1, bez biletu szary z czerwoną 1
    if (tix) $('go').innerHTML = `Auto ${matIco('dungeon_ticket', 32, 22)}<span${dcd > 0 ? ' class="dno"' : ''}>1</span>`;
    else $('go').textContent = done ? (againMain() ? 'Fight again' : expRes.win ? 'Collect' : 'Back') : 'Auto';   // wygrana na wyprawie: Fight again (wariant B), Collect – pod spodem (#again)
    $('go').classList.toggle('gotix', tix);
    $('go').dataset.st = !done && !fightOn && !(dcd > 0) ? 'start' : '';   // start = przed walką (atak / umiejętność zaczyna walkę ręcznie, Auto – automatycznie)
    $('go').style.visibility = !done && !fightOn && !m ? 'hidden' : '';   // bez wybranego przeciwnika – brak przycisku (miejsce zostaje)
    // BATTLE SERIES: przyciski 2x / 3x / 4x obok Auto (tylko wyprawa, po kupnie ulepszenia; w trakcie serii – postęp „Fight 2/3”)
    { let sr = $('series'); if (!sr) { sr = document.createElement('div'); sr.id = 'series'; $('go').insertAdjacentElement('afterend', sr); }
      const show = view == 'exp' && seriesMax() > 1 && m && !done;
      sr.hidden = !show;
      if (show) sr.innerHTML = fightOn && seriesTot > 1 ? `<span class="serp">Fight ${seriesRun}/${seriesTot}</span>`
        : Array.from({ length: seriesMax() - 1 }, (_, i) => i + 2).map(n => `<button data-ser="${n}" class="${seriesN() === n ? 'on' : ''}"${busy ? ' disabled' : ''} data-tip="<b>Battle Series</b>Auto fights ${n} times in a row. Loot and rewards are collected together at the end. The series stops if you lose.">${n}x</button>`).join(''); }
    // COLLECT pod Fight again (wariant B): drugorzędny przycisk (styl jak 2x / Battle Series) – łup do plecaka i powrót do wyboru przeciwnika (fight.js, collectExp)
    { let ag = $('again'); if (!ag) { ag = document.createElement('div'); ag.id = 'again';
        ag.innerHTML = `<button onclick="window.collectExp()" data-tip="<b>Collect</b>Puts the loot in your Backpack and goes back to choosing an enemy.">Collect</button>`; $('gorow').appendChild(ag); }
      ag.hidden = !againMain(); if (!ag.hidden) ag.querySelector('button').disabled = busy; }
    // PRĘDKOŚĆ WALKI na lewo od Auto: tylko stopnie odblokowane story questami (FSPD_UNL); klik = wybór (zapis w postaci, me.fspd), klik w aktywny = powrót do podstawy (1.5x).
    // Działa od razu, także w trwającej walce (od następnego ruchu). Brak odblokowanych stopni → brak przycisków.
    { const ok = FSPDS.filter(v => v > FSPD_BASE && unl(FSPD_UNL[v]));
      if (!ok.includes(me.fspd)) me.fspd = FSPD_BASE; window.FIGHT_SPD = me.fspd;   // podstawa 1.5x albo stopień nieodblokowany / usunięty (stare 1x, 1.5x, 3.5x) → 1.5x
      if (me.fspd > FSPD_BASE && !(me.fspdSeen || []).includes(me.fspd)) me.fspdSeen = [...(me.fspdSeen || []), me.fspd];   // stopień już używany (np. sprzed pulsowania) = kliknięty
      let fs = $('fspd'); if (!fs) { fs = document.createElement('div'); fs.id = 'fspd'; $('go').insertAdjacentElement('beforebegin', fs);
        fs.addEventListener('click', e => { const b = e.target.closest('button[data-dspd]'); if (!b) return; const v = +b.dataset.dspd;
          me.fspd = me.fspd === v ? FSPD_BASE : v; window.FIGHT_SPD = me.fspd; me.fspdSeen = [...new Set([...(me.fspdSeen || []), v])];   // fspdSeen = kliknięte stopnie (koniec pulsowania)
          fs.querySelectorAll('button').forEach(x => { x.classList.toggle('on', +x.dataset.dspd === me.fspd); x.classList.toggle('new', !me.fspdSeen.includes(+x.dataset.dspd)); }); }); }
      const key = ok.join(); if (fs.dataset.k !== key) { fs.dataset.k = key; fs.innerHTML = ok.map(v => `<button data-dspd="${v}" data-tip="<b>Fight speed ${v}x</b>Shorter pauses and faster animations. Same hits and turns. Click again to go back to normal speed.">${v}x</button>`).join(''); }
      fs.hidden = !ok.length;
      fs.querySelectorAll('button').forEach(x => { x.classList.toggle('on', +x.dataset.dspd === me.fspd); x.classList.toggle('new', !(me.fspdSeen || []).includes(+x.dataset.dspd)); });   // NOWY stopień pulsuje złotem do końca pierwszej walki po odblokowaniu albo do kliknięcia (fight.js; mockups/fspd_pulse.html, wariant A)
      fs.style.visibility = $('go').style.visibility; }
  }   // AUTO: przed walką i w jej trakcie – gra walczy sama wg Battle Plan
  refreshTip();
  checkSetFx();   // efekt po osiągnięciu progu bonusu setowego (2/4, 4/4)
}

function scheduleCatch(from = Date.now()) {
  // czas brania: losowo w zakresie ryby (FISH[].t), skrócony przez drzewko i sety, min. 2 s – ten sam wzór co catchRange()
  const fs = FISH.find(x => x.id === fishing.sel), sec = catchSecs(I(...fishT(fs)), fs);
  fishing.startAt = from; fishing.nextAt = from + sec * 1000;
  // moment pulsowania ryby: losowo między 20% a 80% paska (albo brak, jeśli nie trafi w PULSE_CHANCE)
  // brak pulsowania, gdy z tej ryby zdobyto już limit Fishing Guide
  fishing.pulseAt = guidesGot(fishing.sel) < guideCap(fishing.sel) && Math.random() < effPulse() ? from + sec * 1000 * (PULSE_FROM + Math.random() * (PULSE_TO - PULSE_FROM)) : 0;
  fishing.pulseDone = false;
}

// UKRYTY PITY COUNTER (gracz go nie widzi): każdy losowany drop z ryby ma licznik nieudanych prób (fishing.pity[klucz]).
// Gdy licznik dojdzie do 3 × średniej liczby prób (100 / szansa), drop jest gwarantowany: 2% → najpóźniej przy 150. próbie,
// 5% → 60, 10% → 30, 1% → 300. Po każdym dropie (naturalnym lub z pity) licznik wraca do 0. Działa też offline.
const PITY_MULT = 3;
let dropMult = 1;   // mnożnik szans łowionej ryby (FISH[].dr) – ustawiany w fishTick przed losowaniem dropów
function roll(key, pct) {
  pct *= dropMult;   // np. Shark: 5% × 0.45 = 2.25%; pity liczy się od tej obniżonej szansy (3 × średnia)
  fishing.pity = fishing.pity || {};
  const n = (fishing.pity[key] || 0) + 1;
  if (Math.random() * 100 < pct || n >= Math.ceil(PITY_MULT * 100 / pct)) { fishing.pity[key] = 0; return true; }
  fishing.pity[key] = n; return false;
}

// działa niezależnie od zakładki; po powrocie do karty nadrabia zaległe ryby.
// Każde "branie" = 100% sukcesu: zaznaczona ryba zawsze trafia do plecaka (bez XP i poziomu łowienia).
// Jeśli FP spadnie poniżej wymagań ryby (np. zdjęty haczyk), łowienie się zatrzymuje (DEV: bez wymagań).
// upTo = do kiedy liczymy brania (offline: czas powrotu, maks. 8 h po zapisie); offline = bez efektów i z dużym limitem pętli
function fishTick(upTo = Date.now(), offline = false) {
  if (!fishing.active) return false;
  let caught = false, guard = 0;
  while (upTo >= fishing.nextAt && guard++ < (offline ? 50000 : 500)) {
    caught = true;
    const f = FISH.find(x => x.id === fishing.sel);
    dropMult = (f && f.dr) || 1;
    const snap = offline ? null : new Map(inv.map(x => [x, x.qty || 1]));   // stan plecaka przed braniem – do efektów (co nowego wpadło)
    let nFish = 1, byId = null;   // byId = ryba z bycatchu (do efektu)
    if (!canFish(f)) {
      fishing.active = false;
      say(`Not enough FP to catch ${f ? f.name : 'this fish'} (requires ${f ? f.fp : 0} FP). Fishing stopped.`, 'miss');
      break;
    }
    {
      giveMat(f.id);
      fishing.caught = fishing.caught || {};
      // pierwszy złowiony Crucian Carp: odblokowuje ikony panelu łowienia (i, drzewko, Special drops) i daje 1 Fishing Skill Point
      if (f.id === 'fish_carp' && !fishing.caught.fish_carp) {
        fishing.sp = (fishing.sp || 0) + 1;
        say('<b>First catch!</b> +1 Fishing Skill Point. The Fishing Skill Tree is now available.', 'crit');
      }
      fishing.caught[f.id] = true;   // złowiona choć raz
      // Fishing Skill Tree: szansa na podwójny połów – druga sztuka tej samej ryby (special dropy losowane tylko raz)
      if (Math.random() * 100 < effTriple()) { giveMat(f.id); giveMat(f.id); nFish = 3; say(`<b>Triple catch!</b> +2 ${f.name}`, 'crit'); }   // Triple Catch (przed Double)
      else if (Math.random() * 100 < effDouble()) { giveMat(f.id); nFish = 2; say(`<b>Double catch!</b> +1 ${f.name}`, 'crit'); }
      // Treasure chance: Sunken Chest do plecaka
      if (Math.random() * 100 < effTreasure()) { giveChest(); say(`<b>Treasure!</b> Found a <b class="t${CHEST.r}">${CHEST.name}</b>!`, 'crit'); }
      addCatch(f.id, nFish);   // Fishpedia: licznik i progi
      questEv('fish', nFish, f.id);   // QUEST: złowione ryby
      // BYCATCH: dodatkowa losowa gorsza ryba (bez special dropów), liczona do Fishpedii
      if (Math.random() * 100 < effBycatch(f)) {
        const low = FISH.slice(0, FISH.indexOf(f)), bf = low[Math.floor(Math.random() * low.length)]; byId = bf.id;
        giveMat(bf.id); addCatch(bf.id, 1); questEv('fish', 1, bf.id);
        fishing.caught = fishing.caught || {}; fishing.caught[bf.id] = true;
        say(`<b>Bycatch!</b> +1 <b class="t${MATS[bf.id].r || 0}">${bf.name}</b>`, 'crit');
      }
      // jednorazowo: pierwszy złowiony karaś daje Haczyk wędkarski
      if (f.id === 'fish_carp' && !fishing.hookGiven) {
        fishing.hookGiven = true;
        const h = makeHook(); h.fresh = 1; inv.push(h);
        say(`Found: <b class="t${h.r}">${h.name}</b>!`, 'crit');
      }
      // special drop: przepis Cooked Crucian Carp – 5% przy złowionym karasiu, JEDNORAZOWO (special dropy wypadają tylko raz)
      if (f.id === 'fish_carp' && !fishing.recipeCarp && roll('recipeCarp', 5)) {
        fishing.recipeCarp = true;
        const rc = makeRecipe('cooked_carp'); rc.fresh = 1; inv.push(rc);
        say(`Found: <b class="t${rc.r}">${rc.name}</b>!`, 'crit');
      }
      // special drop: kapelusz Angler Boonie – 2% przy złowionym Dorszu, jednorazowo
      if (f.id === 'fish_cod' && !fishing.boonie && roll('boonie', 2)) {
        fishing.boonie = true;
        const bh = makeFixed('boonie'); bh.fresh = 1; inv.push(bh);
        say(`Found: <b class="t${bh.r}">${bh.name}</b>!`, 'crit');
      }
      // special drop: kalosze Angler Wellies – 2% przy złowionym Dorszu, jednorazowo
      if (f.id === 'fish_cod' && !fishing.wellies && roll('wellies', 2)) {
        fishing.wellies = true;
        const wl = makeFixed('wellies'); wl.fresh = 1; inv.push(wl);
        say(`Found: <b class="t${wl.r}">${wl.name}</b>!`, 'crit');
      }
      // special drop: płaszcz Angler Parka – 2% przy złowionym Dorszu, jednorazowo
      if (f.id === 'fish_cod' && !fishing.parka && roll('parka', 2)) {
        fishing.parka = true;
        const pk = makeFixed('parka'); pk.fresh = 1; inv.push(pk);
        say(`Found: <b class="t${pk.r}">${pk.name}</b>!`, 'crit');
      }
      // special drop: latarnia Angler Lantern – 2% przy złowionym Dorszu, jednorazowo
      if (f.id === 'fish_cod' && !fishing.lantern && roll('lantern', 2)) {
        fishing.lantern = true;
        const lt = makeFixed('lantern'); lt.fresh = 1; inv.push(lt);
        say(`Found: <b class="t${lt.r}">${lt.name}</b>!`, 'crit');
      }
      // special drop: przepis Cooked Cod – 5% przy złowionym Dorszu, jednorazowo
      if (f.id === 'fish_cod' && !fishing.recipeCod && roll('recipeCod', 5)) {
        fishing.recipeCod = true;
        const rc = makeRecipe('cooked_cod'); rc.fresh = 1; inv.push(rc);
        say(`Found: <b class="t${rc.r}">${rc.name}</b>!`, 'crit');
      }
      // materiał: Eye of Cod (uncommon) – 5% przy KAŻDYM złowionym Dorszu (wielokrotnie, łączy się w stos)
      if (f.id === 'fish_cod' && roll('eye_of_cod', 5)) { fishing.codEye = true; giveMat('eye_of_cod'); }
      // special drop: przepis Grilled Catfish (rare) – 5% przy złowionym Sumie, jednorazowo
      if (f.id === 'fish_catfish' && !fishing.recipeCatfish && roll('recipeCatfish', 5)) {
        fishing.recipeCatfish = true;
        const rc = makeRecipe('grilled_catfish'); rc.fresh = 1; inv.push(rc);
        say(`Found: <b class="t${rc.r}">${rc.name}</b>!`, 'crit');
      }
      // special drop: talizman Catfish Whisker Charm (rare) – 2% przy złowionym Sumie, jednorazowo
      if (f.id === 'fish_catfish' && !fishing.whiskerCharm && roll('whiskerCharm', 2)) {
        fishing.whiskerCharm = true;
        const wc = makeFixed('whisker_charm'); wc.fresh = 1; inv.push(wc);
        say(`Found: <b class="t${wc.r}">${wc.name}</b>!`, 'crit');
      }
      // materiał: Łuska suma – 2% przy KAŻDYM złowionym Sumie (wielokrotnie, łączy się w stos)
      if (f.id === 'fish_catfish' && roll('catfish_scale', 6)) {   // 6% × dr 0.5 = 3% (było 1%)
        fishing.catfishScale = true; giveMat('catfish_scale'); }
      // special dropy: 4 projekty Crafting Design (rare) – po 10% przy złowionym Sumie, każdy jednorazowo
      for (const k of DESIGN_KINDS) {
        if (f.id === 'fish_catfish' && !fishing['design_' + k] && roll('design_' + k, 10)) {
          fishing['design_' + k] = true;
          const dz = makeDesign(k); dz.fresh = 1; inv.push(dz);
          say(`Found: <b class="t${dz.r}">${dz.name}</b>!`, 'crit');
        }
      }
      // special dropy: Catfish Whisker Amulet i Ring (rare) – po 2% przy złowionym Sumie, każdy jednorazowo
      for (const [key, flag] of [['whisker_amulet', 'whiskerAmulet'], ['whisker_ring', 'whiskerRing']]) {
        if (f.id === 'fish_catfish' && !fishing[flag] && roll(flag, 2)) {
          fishing[flag] = true;
          const it = makeFixed(key); it.fresh = 1; inv.push(it);
          say(`Found: <b class="t${it.r}">${it.name}</b>!`, 'crit');
        }
      }
      // special drop: przepis Grilled Barracuda (rare) – 5% przy złowionej Barrakudzie, jednorazowo
      if (f.id === 'fish_barracuda' && !fishing.recipeBarracuda && roll('recipeBarracuda', 5)) {
        fishing.recipeBarracuda = true;
        const rc = makeRecipe('steamed_barracuda'); rc.fresh = 1; inv.push(rc);
        say(`Found: <b class="t${rc.r}">${rc.name}</b>!`, 'crit');
      }
      // materiał: Kieł barrakudy (rare) – 2% przy KAŻDEJ złowionej Barrakudzie (wielokrotnie, łączy się w stos)
      if (f.id === 'fish_barracuda' && roll('barracuda_fang', 2)) { fishing.barracudaFang = true; giveMat('barracuda_fang'); }
      // special drop: projekt Crafting Design: Ring of the Tide (epic) – 2% przy złowionej Barrakudzie, jednorazowo
      if (f.id === 'fish_barracuda' && !fishing.design_tide_ring && roll('design_tide_ring', 2)) {
        fishing.design_tide_ring = true;
        const dz = makeDesign('tide_ring'); dz.fresh = 1; inv.push(dz);
        say(`Found: <b class="t${dz.r}">${dz.name}</b>!`, 'crit');
      }
      // special dropy: przepisy Anglerfish Stew (epic), Shark Stew (epic), Abyssal Broth (legendary) – po 5%, każdy jednorazowo
      for (const [fid, rk, flag] of [['fish_anglerfish', 'anglerfish_stew', 'recipeAnglerfish'], ['fish_shark', 'shark_steak', 'recipeShark'], ['fish_leviathan', 'abyssal_broth', 'recipeLeviathan']]) {
        if (f.id === fid && !fishing[flag] && roll(flag, 5)) {
          fishing[flag] = true;
          const rc = makeRecipe(rk); rc.fresh = 1; inv.push(rc);
          say(`Found: <b class="t${rc.r}">${rc.name}</b>!`, 'crit');
        }
      }
      // COOKING: pierwszy przepis z ryby odblokowuje zakładkę Cooking + okienko „Cooking unlocked!” + samouczek Cooking (fishing_bonus.js)
      if (!unl('cook') && inv.some(i => i && i.isRecipe)) {
        me.unl = me.unl || {}; me.unl.cook = 1; me.unlPop = { t: 'Cooking', v: 'cook' };
        if (!me.tutCook) me.tutCook = 1;
        setTimeout(() => flashNav('cook'));   // po render() – przycisk Cooking już widoczny
      }
      // special drop: naszyjnik Anglerfish Lure Necklace (epic) – 5% przy złowionej Żabnicy, jednorazowo
      if (f.id === 'fish_anglerfish' && !fishing.lureNecklace && roll('lureNecklace', 5)) {
        fishing.lureNecklace = true;
        const nk = makeFixed('lure_necklace'); nk.fresh = 1; inv.push(nk);
        say(`Found: <b class="t${nk.r}">${nk.name}</b>!`, 'crit');
      }
      // materiał: Light of Anglerfish (epic) – 3% przy KAŻDEJ złowionej Żabnicy (wielokrotnie, łączy się w stos)
      if (f.id === 'fish_anglerfish' && roll('light_of_anglerfish', 3)) { fishing.anglerLight = true; giveMat('light_of_anglerfish'); }
      // special dropy: 4 projekty Crafting Design (epic) do kompletu Sea Raider – po 10% przy złowionej Żabnicy (Anglerfish), każdy jednorazowo (jak projekty z Suma)
      for (const k of HUNTER_SET) {
        if (f.id === 'fish_anglerfish' && !fishing['design_' + k] && roll('design_' + k, 10)) {
          fishing['design_' + k] = true;
          const dz = makeDesign(k); dz.fresh = 1; inv.push(dz);
          say(`Found: <b class="t${dz.r}">${dz.name}</b>!`, 'crit');
        }
      }
      // materiał: Shark Fin (epic) – 5% przy KAŻDYM złowionym Rekinie (wielokrotnie, łączy się w stos); ulepszenie wędki i haczyka rare → epic
      if (f.id === 'fish_shark' && roll('shark_fin', 5)) { fishing.sharkFin = true; giveMat('shark_fin'); }
      // special drop: talizman Shark Eye Trophy (epic) – 3% przy złowionym Rekinie, jednorazowo (pity: najpóźniej 100. Rekin)
      if (f.id === 'fish_shark' && !fishing.sharkEye && roll('sharkEye', 3)) {
        fishing.sharkEye = true;
        const se = makeFixed('shark_eye'); se.fresh = 1; inv.push(se);
        say(`Found: <b class="t${se.r}">${se.name}</b>!`, 'crit');
      }
      // materiał: Pearl of the Deep (legendary) – 5% przy KAŻDYM złowionym Lewiatanie (wielokrotnie, łączy się w stos)
      if (f.id === 'fish_leviathan' && roll('pearl_of_the_deep', 5)) { fishing.deepPearl = true; giveMat('pearl_of_the_deep'); }
      // special dropy: komplet Sea King (legendary) – po 2% przy złowionym Lewiatanie, każda część jednorazowo
      for (const [key, flag] of KING_SET) {
        if (f.id === 'fish_leviathan' && !fishing[flag] && roll(flag, 2)) {
          fishing[flag] = true;
          const it = makeFixed(key); it.fresh = 1; inv.push(it);
          say(`Found: <b class="t${it.r}">${it.name}</b>!`, 'crit');
        }
      }
      // special drop: unikat Abyssal Lure Hood – 1% przy złowionym Lewiatanie, jednorazowo
      if (LURE_HOOD_ON && f.id === 'fish_leviathan' && !fishing.lureHood && roll('lureHood', 1)) {   // TYMCZASOWO wyłączony
        fishing.lureHood = true;
        const st = makeUnique('lure_hood'); st.fresh = 1; inv.push(st);
        say(`Found: <b class="t${st.r}">${st.name}</b>!`, 'crit');
      }
      say(`Caught: <b class="t${MATS[f.id].r || 0}">${f.name}</b>`);
      // efekty: najpierw ryba, potem wszystko inne, co przybyło w plecaku (special dropy, materiały, haczyk…)
      if (snap) {
        const ev = [{ k: 'fish', id: f.id, n: nFish, name: f.name, r: MATS[f.id].r || 0 }];
        inv.forEach(x => { if (x.mat && x.sl === f.id) return; const q = (x.qty || 1) - (snap.has(x) ? snap.get(x) : 0); if (q <= 0) return;
          if (byId && x.mat && x.sl === byId) { ev.push({ k: 'bycatch', id: byId, name: x.name, r: x.r || 0 }); if (q > 1) ev.push({ k: 'item', it: x, qty: q - 1 }); }   // bycatch: osobny efekt (mała lecąca ryba)
          else ev.push({ k: 'item', it: x, qty: q }); });
        fxQueue.unshift(...ev);
      }
    }
    // następna ryba: przy łowieniu na żywo (spóźnienie < 1 s) pasek startuje od zera TERAZ;
    // przy nadrabianiu zaległych ryb (karta była w tle) liczymy dalej od czasu poprzedniego brania, żeby nie zgubić ryb
    scheduleCatch(!offline && Date.now() - fishing.nextAt < 1000 ? Date.now() : fishing.nextAt);
  }
  return caught;
}

function updateFishUI() {
  const bar = $('fish-prog'), info = $('fish-info');
  if (!bar || !info) return;
  if (fishing.active) {
    const p = Math.min(1, Math.max(0, (Date.now() - fishing.startAt) / (fishing.nextAt - fishing.startAt)));
    bar.style.width = (p * 100) + '%';
    bar.parentElement.classList.toggle('tense', p > 0.9);   // ostatnie 10% paska: „napięta żyłka” (drganie)
    const txt = `Next fish in: ${Math.max(0, Math.ceil((fishing.nextAt - Date.now()) / 1000))} s`;
    if (info.textContent !== txt) info.textContent = txt;
    // ryba pulsuje od wylosowanego momentu do złowienia (chyba że gracz już ją kliknął)
    const av = $('fish-avatar'), on = !!fishing.pulseAt && !fishing.pulseDone && Date.now() >= fishing.pulseAt;
    if (av && av.classList.contains('pulse') !== on) { av.classList.toggle('pulse', on); const fr = av.querySelector('.fish-av-frame'); if (fr) fr.title = on ? 'Click to get a Fishing Guide!' : 'Click to stop fishing'; }
  } else {
    bar.style.width = '0';
    bar.parentElement.classList.remove('tense');
    const av = $('fish-avatar'); if (av) av.classList.remove('pulse');   // bez łowienia ryba nigdy nie świeci
    info.textContent = '';
  }
}

function toggleFishing() {
  if (!eq2['weapon'] || !eq2['weapon'].isFishGear) {
    // powiadomienie zostaje do kliknięcia X (jak przy Lochach)
    setShowNoRodMsg(true); render();
    return;
  }
  // start łowienia tylko przy wystarczającym FP dla zaznaczonej ryby (DEV: bez wymagań)
  const selF = FISH.find(x => x.id === fishing.sel);
  if (!fishing.active && !canFish(selF)) {
    say(`Not enough FP to catch ${selF ? selF.name : 'this fish'} (requires ${selF ? selF.fp : 0} FP, you have ${fishPower()} FP).`, 'miss');
    return;
  }
  fishing.active = !fishing.active;
  if (fishing.active) { setShowNoRodMsg(false); scheduleCatch(); say('Started fishing...', 'miss'); }
  else say('Stopped fishing.', 'miss');
  render();
}

// DWA PIERŚCIENIE: przedmioty mają sl 'ring', a ekwipunek ma sloty 'ring' i 'ring2' (oba na stronie 1 i 2).
// slotFits – czy przedmiot pasuje do slotu (pierścień także do ring2); ringSlot – kliknięty pierścień idzie do pierwszego wolnego slotu, gdy oba zajęte – podmienia GORSZY (mniejsza suma statystyk, jak simItemVal w Battle simulatorze; remis → pierwszy)
const slotFits = (i, s) => !!i && (s === i.sl || (i.sl === 'ring' && s === 'ring2'));
const ringVal = it => Object.values(it.s || {}).reduce((a, v) => a + (+v || 0), 0);   // suma statystyk pierścienia (także FP na stronie łowienia)
const ringSlot = e => !e.ring ? 'ring' : !e.ring2 ? 'ring2' : ringVal(e.ring2) < ringVal(e.ring) ? 'ring2' : 'ring';
// nowy przedmiot trafia do slotu, a stary wraca w to samo miejsce plecaka; slot = docelowy slot przy przeciąganiu (pierścień: ring / ring2)
function swapIn(n, eqObj, i, slot) {
  if (i.req && me.lvl < i.req) { say(`<b class="t${i.r}">${i.name}</b> requires level ${i.req}.`, 'miss'); render(); return; }   // wymagany poziom postaci
  const sl = slot || (i.sl === 'ring' ? ringSlot(eqObj) : i.sl);
  const old = eqObj[sl];
  eqObj[sl] = i;
  if (old) inv.splice(n, 1, old); else inv.splice(n, 1);
  render();
}

function equip(n) {
  if (busy) return; const i = inv[n]; if (!i || i.mat) return;
  if (i.isScroll) { useScroll(n); return; }
  if (i.isFood) { eatFood(n); return; }   // danie: zjedzenie = buff do maks. HP
  if (i.isChest) { openChest(n); return; }   // Sunken Chest: otwarcie (1 sztuka)
  if (i.isRecipe) {   // przepis: uczy gotowania dania w zakładce Cooking i znika z plecaka (jeśli już znany – nic się nie dzieje)
    if (knowsRecipe(i.kind)) { say(`You already know this recipe.`, 'miss'); return; }
    fishing.recipes = fishing.recipes || {}; fishing.recipes[i.kind] = true; newRecipes.add('cook:' + i.kind);   // przebłysk na wierszu przepisu
    inv.splice(n, 1);
    say(`Learned: <b class="t${i.r}">${DISHES[i.kind].name}</b> – now cookable in Cooking!`, 'crit');
    render(); flashNav('cook'); return;
  }
  if (i.isBag) {   // torba: +miejsca w plecaku (BAGS w core.js), zużywa przedmiot
    inv.splice(n, 1); me.invCap = (me.invCap || INV_START) + bagOf(i).slots; me.bagUsed = 1;
    say(`<b class="t${i.r}">${i.name}</b> used – backpack now has <b>${me.invCap}</b> slots.`, 'crit');
    saveGame(); render(); return;
  }
  if (i.isBanner) {   // War Banner: Battle Series +1 (maks. x4), zużywa przedmiot
    if (seriesMax() >= BANNER.max + 1) { say('Battle Series is already at maximum (x' + seriesMax() + ').', 'miss'); return; }
    inv.splice(n, 1); me.tup = me.tup || {}; me.tup.series = (me.tup.series || 0) + 1; me.series = seriesMax();   // od razu zaznaczona najwyższa seria
    say(`<b class="t${i.r}">${i.name}</b> used – <b>Battle Series x${seriesMax()}</b> unlocked! Choose it next to the Auto button.`, 'crit');
    saveGame(); render(); return;
  }
  if (i.isGuide) {   // Fishing Guide: zużywa 1 sztukę, +1 Fishing Skill Point
    if (i.qty > 1) i.qty--; else inv.splice(n, 1);
    fishing.sp = (fishing.sp || 0) + 1;
    say(`Read: <b class="t${i.r}">${i.name}</b> – +1 Fishing Skill Point (now ${fishing.sp}).`, 'crit');
    render(); return;
  }
  if (i.isDesign) {   // projekt: uczy przepisu w craftingu i znika z plecaka (jeśli już znany – nic się nie dzieje)
    if (knowsDesign(i.kind)) { say(`You already know this design.`, 'miss'); return; }
    fishing.designs = fishing.designs || {}; fishing.designs[i.kind] = true; newRecipes.add('gear:' + i.kind);   // przebłysk na wierszu przepisu
    inv.splice(n, 1);
    say(`Learned: <b class="t${designItem(i.kind).r}">${designItem(i.kind).name}</b> – now craftable in Crafting → ${isCraftEq(i.kind) ? 'Gear' : 'Fishing'}!`, 'crit');
    if (i.kind === 'rod' && (!me.tutCraft || me.tutCraft === 1)) { me.tutCraft = 1; popSet(null); }   // projekt wędki → samouczek craftingu trwa (fishing_bonus.js); plecak zamknięty – nie zasłania Crafting
    render(); flashNav('craft'); return;
  }
  delete i.fresh;
  if (equipPage === 2) {
    if (!i.isFishGear) return;
    swapIn(n, eq2, i); return;
  }
  // sprzęt wędkarski kliknięty na stronie 1 → przełącz ekwipunek na stronę 2 (kolejne kliknięcie zakłada przedmiot)
  if (i.isFishGear) { setEquipPage(2); render(); return; }
  swapIn(n, eq1, i);
}

function unequip(s) {
  if (busy || (fishing.active && equipPage === 2 && s === 'weapon')) {
    if (fishing.active && equipPage === 2 && s === 'weapon') {
      say('You cannot remove the rod while fishing!', 'miss');
    }
    return;
  }
  const currentEq = (equipPage === 1) ? eq1 : eq2;
  if (!currentEq[s]) return; if (invFree() < 1) { invFullMsg(1); return; }   // pełny plecak – nie da się zdjąć
  inv.push(currentEq[s]); delete currentEq[s]; render();
}

function sell(n, from) {   // from = miejsce sprzedaży: przycisk Sell przy upuszczeniu; przy kliknięciu w trybie Sell – komórka przedmiotu
  const i = inv[n]; if (!i || i.noSell) return;
  const cell = document.querySelector(`#inv [data-n="${n}"]`), rc = from || (cell ? cell.getBoundingClientRect() : null), g = price(i);   // pozycja przed odświeżeniem plecaka
  if (rc) __set_holdGold(holdGold ?? window.G_GLOBAL);   // panel Gold czeka, aż monety dolecą
  window.G_GLOBAL += g; if (i.qty > 1) i.qty--; else inv.splice(n, 1); render();
  if (rc) flyCoins(rc, g);
}
// SPRZEDAŻ: monety wylatują z miejsca sprzedanego przedmiotu prosto do panelu Gold (jak nagroda za walkę); panel podskakuje, „+złoto”
function flyCoins(rc, gold) {
  const target = goldTgt(); if (!target || !target.offsetParent) { releaseGold(); return; }
  const b = target.getBoundingClientRect(), n = Math.max(1, Math.min(5, Math.round(1 + gold / 40))), size = 32;
  setTimeout(releaseGold, 1500);
  for (let k = 0; k < n; k++) {
    const e = document.createElement('div'); e.className = 'fx-fly'; e.style.width = e.style.height = size + 'px'; e.innerHTML = goldIco(32);
    const sx = rc.left + rc.width / 2 - size / 2 + (Math.random() - .5) * 20, sy = rc.top + rc.height / 2 - size / 2 + (Math.random() - .5) * 20;
    const tx = b.right - 28 - size / 2 + (Math.random() - .5) * 16, ty = b.top + b.height / 2 - size / 2;
    e.style.left = sx + 'px'; e.style.top = sy + 'px'; e.style.opacity = '0'; fxLayer().appendChild(e);
    e.animate([{ transform: 'translate(0,0) scale(.8)', opacity: 0 }, { transform: `translate(${(tx - sx) * .08}px,${(ty - sy) * .08}px) scale(1)`, opacity: 1, offset: .1 },
      { transform: `translate(${tx - sx}px,${ty - sy}px) scale(.7)`, opacity: .9 }], { duration: 595, delay: k * 49, easing: 'ease-in', fill: 'both' }).onfinish = () => {
      e.remove();
      if (k === n - 1) { releaseGold(); const el = goldTgt(); el.classList.remove('rwpop'); void el.offsetWidth; el.classList.add('rwpop'); floatText(`<span style="color:#f2c200">+${gold}</span>`, b.right - 40, b.top - 4); }
    };
  }
}

// ZA MAŁO ZŁOTA (makieta 4C): klik w wyłączony przycisk, któremu brakuje tylko złota (data-nogold: + przy statystykach, Craft, ulepszenia Artifacts za złoto) –
// przycisk trzęsie się na boki (300 ms), nad nim unosi się czerwony napis „Not enough gold”. Wyłączony przycisk nie dostaje „click”, więc słuchamy pointerdown
// (przy pointer-events:none, jak .plus:disabled, trafienie idzie w opakowanie – szukamy przycisku w środku)
let noGoldT = 0;
document.addEventListener('pointerdown', e => {
  if (e.button !== 0 || busy) return;
  const t = e.target.closest && e.target.closest('[data-nogold], .plusw'), b = t && (t.matches('[data-nogold]') ? t : t.querySelector(':scope > [data-nogold]'));
  if (!b || !b.disabled || !b.offsetParent) return;
  b.getAnimations().forEach(a => a.id === 'nogold' && a.cancel());
  const sh = b.animate([{ translate: '0 0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '-4px 0' }, { translate: '4px 0' }, { translate: '0 0' }], { duration: 300, easing: 'linear' }); sh.id = 'nogold';
  if (performance.now() - noGoldT < 700) return; noGoldT = performance.now();   // napis najwyżej raz na 0,7 s (szybkie klikanie nie zasypuje ekranu)
  const r = b.getBoundingClientRect(), d = document.createElement('div');
  d.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top - 22}px;translate:-50% 0;white-space:nowrap;pointer-events:none;font-size:16px;color:#ff6b6b;text-shadow:2px 2px 0 #000,0 0 3px #000`;
  d.textContent = 'Not enough gold'; fxLayer().appendChild(d);
  d.animate([{ transform: 'translateY(6px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .2 }, { transform: 'translateY(0)', opacity: 1, offset: .7 }, { transform: 'translateY(-14px)', opacity: 0 }], { duration: 1000, easing: 'ease-out' }).finished.catch(() => {}).then(() => d.remove());
}, true);

function buy(k) {
  const c = cost(k); if (busy || window.G_GLOBAL < c) return;
  window.G_GLOBAL -= c; up[k]++; me[k]++; render();
}

function say(t, c) {
  if (sayMute) return;   // postęp offline: bez setek wpisów w logu (podsumowanie pokazuje okno While you were away)
  const p = document.createElement('p'); p.className = c || ''; p.innerHTML = t;
  $('log').appendChild(p);$('log').scrollTop = 1e9;
}
export { PITY_MULT, SLOT_PH, buy, dropMult, equip, fishTick, flyCoins, render, renderSlots, ringSlot, roll, say, scheduleCatch, sell, slotFits, slotPh, swapIn, toggleFishing, unequip, updateFishUI };

// FABUŁA (wariant J3): widoczna w Expedition tylko na wyborze krain (eloc == null). me.story = { i: numer questu, c: licznik wygranych od startu questu }.
// Postęp: kill – me.story.c, gold – złoto w plecaku, str – łączna siła z Attributes, mat – materiał w plecaku, ablv – poziom umiejętności, lvl – poziom postaci,
// hp – maks. zdrowie, fish – złowione q.fish od startu questu (me.story.f0 = licznik Fishpedii przy starcie), ult – wytrenowany Ultimate (0/1), stat2 – większa z Strength / Dexterity.
// Claim aktywny dopiero po zapełnieniu paska.
export const storyVal = q => {
  const d = () => der(), S = me.story || {};
  if (S.dv != null && STORY[S.dv] === q) return q.n;   // PANEL „Complete”: pasek pełny dla questu nr S.dv (po Claim / przeskoku nieaktualne)
  switch (q.k) {
    case 'kill': return S.c || 0;
    case 'gold': return Math.floor(window.G_GLOBAL || 0);
    case 'str': return Math.round(d().str);
    case 'mat': return matQty(q.mat);
    case 'ablv': return (me.abils && me.abils[q.ab]) ? abLvl(q.ab).l : 0;
    case 'lvl': return me.lvl;
    case 'hp': return Math.round(d().hp);
    case 'fish': { const n = pediaCount(q.fish); if (S.f0 == null) S.f0 = n; return Math.max(0, n - S.f0); }
    case 'ult': return ultOf() ? 1 : 0;
    case 'stat2': return Math.round(Math.max(d().str, d().dex));
  }
  return 0;
};
function renderStory() {
  const card = $('v-story'); if (!card) return;
  const on = view === 'exp' && eloc == null && !me.clsPick; card.hidden = !on; card.style.display = on ? '' : 'none'; if (!on) return;
  me.story = me.story || { i: 0, c: 0 }; const q = STORY[me.story.i];
  if (!q) { $('body-story').innerHTML = `<div class="send">More quests soon</div>`; return; }
  const v = storyVal(q), f = Math.min(1, v / q.n);
  $('body-story').innerHTML = `<div class="sq"><div class="sbox"><img src="${ASSETS_DIR}/${q.ic}" alt="" draggable="false"></div><div class="stx">`
    + `<div class="slbl">QUEST ${me.story.i + 1}</div><div class="sgoal">${q.g}</div>`
    + `<div class="sbar${f >= 1 ? ' done' : ''}"><i style="width:${f * 100}%"></i><b>${Math.min(v, q.n)} / ${q.n}</b></div>`
    + `<div class="sft">${q.un || q.rw ? `<div class="sun"><span>${q.un ? 'Unlocks' : 'Reward'}</span>${q.rwIc ? `<img src="${ASSETS_DIR}/${q.rwIc}" alt="" draggable="false" style="width:32px;height:32px;image-rendering:pixelated;align-self:center">` : ''}<b>${q.un || q.rw}</b></div>` : ''}<button class="sclaim" data-story-claim${f >= 1 ? '' : ' disabled'}>Claim</button></div></div></div>`;
}
