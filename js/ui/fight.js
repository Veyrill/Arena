// efekty walki, przebieg walki, nagrody, wybór przeciwnika
import { fightGen, mobXp, winTag } from './combat.js';
import { knowsRecipe, makeBag, BAGS, $, ASSETS_DIR, LAY_NEW, popSet, SCROLLS, UNLOCK, __set_craftQty, __set_craftTab, craftQty, craftSel, craftTab, curDun, dKey, dProgOf, dunLvlOk, dunProg, giveMatQuiet, goldIco, invFree, invFullMsg, locOpen, makeCraftFish, makeDish, mobOpen, setDProgOf, slp } from './core.js';
import { SPECIAL_DROPS, makeDesign, makeRecipe, pediaCount, __set_holdGold, __set_holdXp, floatText, flyReward, fxLayer, holdGold, holdXp, rareBanner } from './fishing_fx.js';
import { FX_TXT, isBoss, itemFx, renderDebuffs, renderPBuffs, setOf, setTip } from './fishing_bonus.js';
import { dpsLast, FIGHTBOX, __set_atkQueued, __set_dJustBeat, __set_dfight, __set_dpsHist, __set_dsel, __set_dview, __set_fightIo, __set_heroBackT, atkQueued, dJustBeat, dfight, doAttack, dpsHist, dsel, dview, fightIo, heroBackT, loreAnim, loreTick, price, refreshAb, setDps, waitAttack, xpOf } from './abilities.js';
import { QUEST_LVL, curMob, dunTix, questEv, questLost, seriesN, tupVal, useTicket } from './quests.js';
import { MAX_LVL, STAT_ORDER, gearHead, flashNav, __set_live, __set_spDot, cardRaw, clampPan, dl, dropPool, dropTip, live, lvlTag, mk, quoteLine, rollDrops, sgn, sizeIco, skillRefund, spDot, uniqueTag, xpNeed } from './items.js';
import { buy, equip, render, renderSlots, say, sell, slotFits, swapIn, unequip } from './render.js';
import { actsUnlocked, bestBonus, bestInit, busy, cdEnd, currentZoom, dloc, drag, eloc, eq1, eq2, equipPage, fishing, inv, lastMouseE, locUnlocked, me, mstats, panDrag, panX, panY, sellMode, setActsUnlocked, setBusy, setCdEnd, setDloc, setDrag, setEact, setEloc, setEquipPage, setEsel, setLastMob, setLastMouseE, setLocUnlocked, setPanDrag, setPanMoved, setPanX, setPanY, setSellMode, setShowDunUnlockMsg, setShowInfo, setUpgradeItem, setView, showDunUnlockMsg, showInfo, upgTree, upgradeItem, view } from '../state.js';
import { FIXED_ITEMS, ACTS, ACT_START, ALL_LOCS, STORY, BEST_FLAT, BEST_N, BEST_TIERS, bestRew, bestRewTxt, DEV, DUNS, LOCS, MATS, SL, ST, bestTier, devFlag, makeFixed } from '../data.js';
import { deathFx, deathSnd } from '../skillfx.js';
import { isRod, isUpgradable, makeRod, previewGear } from '../fishing.js';
// LICZBY OBRAŻEŃ: nad trafioną postacią wylatuje „37” (bez minusa) i znika w górę. Twoje ciosy – białe, ciosy wroga w Ciebie – czerwone,
// krwawienie – małe ciemnoczerwone. KRYTYK: „37!”, większy i grubszy, w kolorze zwykłego ciosu (żółty = piorun), widoczny dłużej (1,6 s zamiast 1 s). Przy Skip – bez liczb.
// LASERY do Master of All Elements (drzewko skilli): pulsująca poświata kupionych promieni
document.head.insertAdjacentHTML('beforeend', '<style>.laserpulse{animation:laserpulse 1.4s ease-in-out infinite}@keyframes laserpulse{0%,100%{opacity:.2;stroke-width:20px}50%{opacity:.5;stroke-width:32px}}'
  + '.laserflow{animation:laserflow .6s linear infinite}@keyframes laserflow{to{stroke-dashoffset:-40}}'
  + '.laserspark{animation:laserspark .9s ease-in-out infinite}@keyframes laserspark{0%,100%{opacity:.6}50%{opacity:1}}</style>');
// ANIMACJA PIORUNA (Lightning Bolt): zygzak z góry okna walki prosto w przeciwnika – żółto-biały, z poświatą;
// 2 mignięcia, potem gaśnie (~0.5 s). Przeciwnik na moment rozbłyskuje na biało. Przy Skip – bez animacji.
document.head.insertAdjacentHTML('beforeend', '<style>'
  + '.boltfx{position:fixed;pointer-events:none;z-index:69;overflow:visible;animation:boltfx .25s linear forwards}'   // 2× szybciej (było 0.5 s)
  + '@keyframes boltfx{0%{opacity:0}8%{opacity:1}22%{opacity:.25}34%{opacity:1}70%{opacity:.9}100%{opacity:0}}'
  + '.boltflash{position:fixed;pointer-events:none;z-index:68;border-radius:50%;background:radial-gradient(circle,#fffbe0cc 0%,#ffe45c66 35%,transparent 70%);animation:boltflash .23s ease-out forwards}'
  + '@keyframes boltflash{0%{opacity:0;transform:scale(.4)}15%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.3)}}'
  + '.fig.zap{filter:brightness(2.6) saturate(.3) drop-shadow(0 0 8px #ffe45c);transition:filter .05s}'
  + '</style>');
// WYBUCH FIRE ENERGY (Combustion): pomarańczowo-czerwona kula ognia rozszerzająca się na przeciwniku + czerwony błysk sprite'a
document.head.insertAdjacentHTML('beforeend', '<style>'
  + '.firefx{position:fixed;pointer-events:none;z-index:68;border-radius:50%;background:radial-gradient(circle,#fff3c4 0%,#ffb12b 25%,#ff5a1a 50%,#c0180088 68%,transparent 75%);animation:firefx .55s ease-out forwards}'
  + '@keyframes firefx{0%{opacity:0;transform:scale(.2)}15%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:scale(1.5)}}'
  + '.fig.burnfx{filter:brightness(1.6) sepia(1) saturate(4) hue-rotate(-20deg);transition:filter .05s}'
  + '</style>');
// LECZENIE (Water Energy): zielono-niebieska poświata na postaci gracza
document.head.insertAdjacentHTML('beforeend', '<style>.fig.healfx{filter:drop-shadow(0 0 10px #3fdc6f) drop-shadow(0 0 4px #5aa9ff) brightness(1.25);transition:filter .1s}</style>');
function healFx(fig) {
  if (!fig || !fig.offsetParent) return;
  fig.classList.add('healfx'); setTimeout(() => fig.classList.remove('healfx'), 380);
}
function fireFx(fig) {
  if (!fig || !fig.offsetParent) return;
  const r = (fig.querySelector('img, .ic') || fig).getBoundingClientRect(), e = document.createElement('div'), fs = Math.max(r.width, r.height) * 1.5;   // rozmiar od sprite'a, nie od całej kolumny
  e.className = 'firefx'; e.style.width = e.style.height = fs + 'px';
  e.style.left = (r.left + r.width / 2 - fs / 2) + 'px'; e.style.top = (r.top + r.height / 2 - fs / 2) + 'px';
  fxLayer().appendChild(e); setTimeout(() => e.remove(), 580);
  fig.classList.add('burnfx'); setTimeout(() => fig.classList.remove('burnfx'), 180);
}
function boltFx(fig) {
  if (!fig || !fig.offsetParent) return;
  const r = fig.getBoundingClientRect(), box = $('fightbox').getBoundingClientRect();
  const x = r.left + r.width / 2, yEnd = r.top + r.height * 0.45, yTop = Math.max(box.top + 4, r.top - 120), H = yEnd - yTop, W = 90;
  // zygzak: 7 odcinków z losowym wychyleniem w bok, ostatni punkt dokładnie w przeciwniku; 1 krótka odnoga
  const pts = [[W / 2, 0]];
  for (let i = 1; i < 7; i++) pts.push([W / 2 + (Math.random() - .5) * 46, H * i / 7]);
  pts.push([W / 2, H]);
  const path = pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ');
  const b = pts[3], br = `M${b[0].toFixed(1)} ${b[1].toFixed(1)} L${(b[0] + (Math.random() < .5 ? -1 : 1) * 22).toFixed(1)} ${(b[1] + H * 0.16).toFixed(1)} L${(b[0] + (Math.random() - .5) * 30).toFixed(1)} ${(b[1] + H * 0.27).toFixed(1)}`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'boltfx'); svg.setAttribute('width', W); svg.setAttribute('height', H);
  svg.style.left = (x - W / 2) + 'px'; svg.style.top = yTop + 'px';
  svg.innerHTML = `<g fill="none" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px #ffd84a) drop-shadow(0 0 2px #fff)">`
    + `<path d="${path}" stroke="#3a2600" stroke-width="9" opacity=".55"/><path d="${br}" stroke="#3a2600" stroke-width="6" opacity=".45"/>`   // ciemny obrys – widoczny też na jasnym tle
    + `<path d="${path}" stroke="#ffc400" stroke-width="6"/><path d="${br}" stroke="#ffc400" stroke-width="3.5"/>`
    + `<path d="${path}" stroke="#fffbe0" stroke-width="3"/><path d="${br}" stroke="#fffbe0" stroke-width="1.6"/></g>`;
  const fl = document.createElement('div'); fl.className = 'boltflash';
  const fs = Math.max(r.width, r.height) * 1.2; fl.style.width = fl.style.height = fs + 'px'; fl.style.left = (x - fs / 2) + 'px'; fl.style.top = (yEnd - fs / 2) + 'px';
  fxLayer().appendChild(fl); fxLayer().appendChild(svg);
  fig.classList.add('zap'); setTimeout(() => fig.classList.remove('zap'), 70);
  setTimeout(() => { svg.remove(); fl.remove(); }, 260);
}
const popStack = new Map();   // postać → [czas ostatniej liczby, ile liczb w serii]
// TEMPO WALKI: wszystkie pauzy między ruchami ×FIGHT_SLOW (1 = bez spowolnienia; było 1.3 – o 30% wolniej, zmiana 2026-12-07: krótsze walki)
const FIGHT_SLOW = 1;
// czas animacji umiejętności (ms rzeczywiste, już z tempem) → wartość do `yield` w fightGen (pętla walki mnoży pauzy przez FIGHT_SLOW × tempo)
const fxMs = ms => ms / (FIGHT_SLOW * (window.FIGHT_TEMPO || 1));
function dmgPop(fig, v, crit, kind) {
  if (!fig || !fig.offsetParent) return;
  // BŁYSK: przeciwnik na ułamek sekundy mocno się rozjaśnia (krwawienie, podpalenie, piorun); ciosy bohatera dostają biały błysk z impactFx (skillfx.js)
  if (fig.id === 'fm' && kind !== 'heal' && kind !== 'shield' && !((kind === 'out' || kind === 'ab') && fig.querySelector('img')) && v > 0) fig.animate([{ filter: 'brightness(2.4) saturate(.55)' }, { filter: 'none' }], { duration: 130, easing: 'ease-out' });   // rozjaśnienie (kolor zostaje), 0.1 s
  const r = fig.getBoundingClientRect(), e = document.createElement('div');
  // kilka liczb nad tą samą postacią w odstępie < 0.5 s – każda kolejna 24 px wyżej (maks. 2 poziomy w górę, potem od nowa); nigdy wyżej niż górna krawędź okna walki
  const now = performance.now(), ps = popStack.get(fig) || [0, 0], lvl = now - ps[0] < 500 ? (ps[1] + 1) % 3 : 0; popStack.set(fig, [now, lvl]);   // maks. 3 poziomy (0 / 24 / 48 px), potem znowu od dołu – przy szybkim klikaniu liczby nie uciekają w górę
  e.className = 'dmgnum ' + (crit ? 'crit ' : '') + kind; e.textContent = (kind === 'heal' ? '+' : '') + Math.round(v) + (crit ? '!' : '');   // krytyk zawsze z wykrzyknikiem   // bez znaku minus; leczenie z plusem
  e.style.left = (r.left + r.width / 2 + (Math.random() - .5) * 34) + 'px'; const fb = FIGHTBOX.getBoundingClientRect(); e.style.top = Math.max(r.top - 14 - lvl * 24, fb.top + 50, 40) + 'px';   // tuż nad postacią (kolejne w serii wyżej)
  fxLayer().appendChild(e); setTimeout(() => e.remove(), crit ? 2200 : 1450);
}
// UMIEJĘTNOŚĆ PRZECIWNIKA (np. Dread Howl): w chwili rzucenia nad przeciwnikiem wyskakuje ikona umiejętności (32 px ×2 = 64 px) i po chwili znika
// plik: assets/skills/curses/enemy_<nazwa>.png (Dread Howl → enemy_dread_howl) – ta sama ikona dla każdego przeciwnika z tą umiejętnością; brak pliku → nic
function eskPop(fig, name) {
  if (!fig || !fig.offsetParent) return;
  const r = fig.getBoundingClientRect(), fb = FIGHTBOX.getBoundingClientRect(), e = document.createElement('img');
  e.src = `${ASSETS_DIR}/skills/curses/enemy_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.png`; e.alt = ''; e.className = 'eskpop'; e.onerror = () => e.remove();
  e.style.left = (r.left + r.width / 2) + 'px'; e.style.top = Math.max(r.top - 72, fb.top + 8) + 'px';   // tuż nad przeciwnikiem, nie wyżej niż górna krawędź okna walki
  fxLayer().appendChild(e); setTimeout(() => e.remove(), 1550 * (window.FIGHT_TEMPO || 1));   // w Auto krócej (jak animacje wyskoku)
}
// DEBUFF NA GRACZU (np. Intimidated od Dread Howl): czerwony napis z nazwą debuffu unosi się nad bohaterem, jak liczby obrażeń (makieta D1, bez strzałki)
function debuffPop(fig, name) {
  if (!fig || !fig.offsetParent) return;
  const r = fig.getBoundingClientRect(), fb = FIGHTBOX.getBoundingClientRect(), e = document.createElement('div');
  e.className = 'dmgnum debuff'; e.textContent = name;
  e.style.left = (r.left + r.width / 2) + 'px'; e.style.top = Math.max(r.top - 14, fb.top + 50, 40) + 'px';   // tuż nad postacią (jak dmgPop)
  fxLayer().appendChild(e); setTimeout(() => e.remove(), 1450);
}
document.head.insertAdjacentHTML('beforeend', '<style>.dmgnum.debuff{color:#ff5a4f}.eskpop{position:fixed;z-index:70;width:64px;height:64px;image-rendering:pixelated;pointer-events:none;transform:translate(-50%,0);filter:drop-shadow(0 2px 0 #000) drop-shadow(0 0 6px #e5393599);animation:eskpop calc(1.45s * var(--ftempo,1)) ease-out forwards}'
  + '@keyframes eskpop{0%{opacity:0;transform:translate(-50%,12px) scale(.5)}15%{opacity:1;transform:translate(-50%,0) scale(1.15)}25%{transform:translate(-50%,0) scale(1)}75%{opacity:1;transform:translate(-50%,-6px)}100%{opacity:0;transform:translate(-50%,-14px)}}</style>');
document.head.insertAdjacentHTML('beforeend', '<style>.dmgnum{position:fixed;z-index:70;transform:translate(-50%,0);font-weight:900;font-size:22px;pointer-events:none;white-space:nowrap;text-shadow:0 2px 0 #000,0 0 4px #000,1px 0 0 #000,-1px 0 0 #000;animation:dmgup 1.3s ease-out forwards}.dmgnum.out{color:#fff}.dmgnum.ab{color:#ffe14d}.dmgnum.shield{color:#5aa9ff}.dmgnum.bolt{color:#ffd84a}.dmgnum.fire{color:#ff7a1a}.dmgnum.burn{color:#ff9a3c;font-size:16px}.dmgnum.heal{color:#3fdc6f}.dmgnum.in{color:#ff5a4f}.dmgnum.bleed{color:#c0392b;font-size:16px}.dmgnum.crit.out,.dmgnum.crit.ab{font-size:44px;line-height:1;text-align:center}.dmgnum.crit{font-size:34px;letter-spacing:1px;-webkit-text-stroke:1.5px #000;paint-order:stroke fill;text-shadow:0 3px 0 #000,0 0 6px #000,2px 0 0 #000,-2px 0 0 #000;animation:dmgcrit 2.1s ease-out forwards}@keyframes dmgup{0%{opacity:0;transform:translate(-50%,6px) scale(.8)}15%{opacity:1;transform:translate(-50%,-6px) scale(1.05)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-46px) scale(1)}}@keyframes dmgcrit{0%{opacity:0;transform:translate(-50%,6px) scale(.6)}12%{opacity:1;transform:translate(-50%,-10px) scale(1.35)}25%{transform:translate(-50%,-14px) scale(1.1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-56px) scale(1)}}</style>');

// GRAFIKI PRZECIWNIKÓW: każdy przeciwnik szuka pliku assets/enemies/enemy_<nazwa>.png – nazwa małymi literami,
// spacje i inne znaki → „_” (Falcon → enemy_falcon, Ice Dragon → enemy_ice_dragon, Spider Servant → enemy_spider_servant).
// m.img (jeśli ustawione) ma pierwszeństwo. Brak pliku → stare emoji (m.e); nieudane pliki zapamiętane w MOB_MISS,
// żeby przy kolejnych odświeżeniach ekranu nie pytać serwera ponownie (od razu emoji, bez mrugania).
const mobImg = m => m.img || `enemies/enemy_${m.n.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}.png`;
window.MOB_MISS = window.MOB_MISS || new Set();
// BOHATER: pixel art 32×32 z assets/hero/hero_<klasa>.png (w oknie walki 128 px = ×4, ostre piksele); brak pliku → 🧙
const heroIco = px => `<img src="${ASSETS_DIR}/hero/hero_${me.cls || 'warrior'}.png" alt="" draggable="false" style="display:block;margin:0 auto;width:${px}px;height:${px}px;object-fit:contain;image-rendering:pixelated" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='${ASSETS_DIR}/hero/basic_hero.png'}else this.outerHTML='🧙'">`;   // sprite wybranej klasy (hero_warrior / hero_mage / hero_warlock); brak pliku → basic_hero → 🧙
const mobIco = (m, px) => MOB_MISS.has(mobImg(m))
  ? `<span class="ic">${m.e}</span>`
  : `<img src="${ASSETS_DIR}/${mobImg(m)}" alt="" draggable="false" style="display:block;margin:0 auto;width:${px}px;height:${px}px;object-fit:contain;image-rendering:pixelated" onerror="MOB_MISS.add('${mobImg(m)}');this.outerHTML='<span class=\\'ic\\'>${m.e}</span>'">`;

// AUTO ▶▶ (przycisk #go): przed walką albo w jej trakcie – gra sama wybiera ruchy (Battle Plan), z animacjami i logiem, o 30% szybciej
// paski HP pokazują wynik końcowy (przegrany 0 HP, zwycięzca – pozostałe HP), potem normalnie nagrody / porażka
let fightOn = false, skipFight = false;   // skipFight = tryb auto po kliknięciu Skip
let seriesRun = 1, seriesTot = 1;   // BATTLE SERIES: która walka serii / ile walk w serii
const AUTO_SPEED = 0.7;
// TAKT: odstęp między zdarzeniami walki (ms, ×FIGHT_SLOW; w Auto ×AUTO_SPEED) – ok. 0,47 s ręcznie, 0,33 s w Auto
const FIGHT_TAKT = 360;
// tempo animacji wyskoku postaci (combat.js) – w Auto szybciej, żeby ruchy na siebie nie nachodziły
const fightTempo = t => { if (window.FIGHT_TEMPO !== t) { window.FIGHT_TEMPO = t; document.documentElement.style.setProperty('--ftempo', t); } };   // SKIP: walka toczy się sama o 30% szybciej (pauzy ×0.7)
// WYPRAWA – wynik ostatniej walki: { win, loot: [przedmioty], had }. Póki jest ustawiony, nad przyciskiem widać łup,
// a przycisk to „Collect” (wygrana) / „Back” (przegrana): kliknięcie odznacza przeciwnika → wraca wybór przeciwnika.
// Łup trafia do plecaka dopiero po Collect (albo przy każdym innym wyjściu z ekranu wyniku: Back, inny przeciwnik, inna zakładka).
// Do tego czasu leży w me.pendLoot (zapisywane razem z postacią) – po odświeżeniu strony trafia do plecaka przy wczytaniu gry.
let expRes = null;
// WYBÓR PRZECIWNIKA W BIOMIE (układ New, wariant „lista + podgląd”, tło S5): po lewej lista przeciwników biomu, po prawej podgląd wybranego
// (duży sprite na tle w drobną szachownicę, nazwa, poziom, bonusy, statystyki, przycisk Drops z listą dropów w dymku, FIGHT; bez nagrody XP / złota).
// epick = podglądany przeciwnik (kliknięcie wiersza), FIGHT = dawne kliknięcie kafelka (data-a="esel" → okno walki).
// Zablokowani (niepokonany poprzedni): czarna sylwetka, „???”, kłódka – nie da się ich podejrzeć.
function mobPick(back) {   // back = przycisk Back z render()
  const L = ALL_LOCS[eloc], mobs = L.mobs, prog = UNLOCK() ? mobs.length : Math.min(mobs.length, (me.eprog || {})[eloc] || 0);
  if (!(epick >= 0 && epick < mobs.length && mobOpen(eloc, epick))) epick = Math.min(prog, mobs.length - 1);   // domyślnie: następny do pokonania
  const r = Math.round, off = busy || fishing.active, last = mobs.length - 1;
  const rows = mobs.map((m, i) => { const open = mobOpen(eloc, i), boss = i === last;
    const inner = `<span class="pkic${open ? '' : ' sil'}">${mobIco(m, 64)}</span><span class="pkt"><b>${open ? m.n : '???'}</b>`
      + `<small>${lvlTag(m, boss)}</small></span>`   // sam poziom (XP za walkę – w innym miejscu, bez kropki)
      + '<span></span>';   // bez fajek przy pokonanych i bez kłódek przy zablokowanych (sylwetka i ??? wystarczą)
    return open ? `<button class="pkr${i === epick ? ' sel' : ''}" data-a="epick" data-i="${i}"${off ? ' disabled' : ''}>${inner}</button>` : `<div class="pkr lk">${inner}</div>`; }).join('');
  const m = mobs[epick], s = mstats(m);
  const ST = [['Health', 'skill_con', r(s.hp)], ['Damage', 'ui/stat_damage', r(s.min) + '-' + r(s.max)], ['Armor', 'ui/stat_armor', r(s.arm)], ['Crit chance', 'skill_crit', r(s.crit) + '%']];
  return back('eback', `${L.e} ${L.n}`)   // bez licznika „x / y defeated”
    + `<div class="mobpick"><div class="pklist">${rows}</div><div class="epv">`
    + `<span class="pvdrop" data-tip="${dropTip(m).replace(/"/g, '&quot;')}"><img src="${ASSETS_DIR}/ui/tup_plunder_light.png" alt="" draggable="false">Drops</span>`   // jaśniejsza skrzynia (wariant L4 z mockups/drops_jasne.html: jaśniejsza paleta + jasna obwódka 1 px) – ciemna ginęła na brązowym przycisku
    + `<div class="pvbig">${mobIco(m, 192)}</div><div class="pvdet">`
    + `<div class="pvh"><span class="pvbon"></span><div class="pvnm"><b>${m.n}</b><span class="pvxp">+${mobXp(m)} XP${winTag(m)}</span></div><i></i></div>`   // po lewej bonusy XP / Gold (44 px), nazwa i XP za walkę na środku (poziom tylko na liście; % wygranej – tylko DEV)
    + `<div class="pvgrid">${ST.map(([n, ic, v]) => `<div class="pvst"><img src="${ASSETS_DIR}/${ic.includes('/') ? ic : 'skills/' + ic}.png" alt="" draggable="false"><span>${n}</span><b>${v}</b></div>`).join('')}</div>`
    + `<button class="pvgo" data-a="esel" data-i="${epick}"${off ? ' disabled' : ''}>FIGHT</button></div></div></div>`;
}
// ŚMIERĆ WROGA zaraz po ostatnim ciosie (po zamrożeniu klatki), a nie dopiero po powrocie bohatera; drugi raz się nie odpala
// BESTIARY: wygrana z przeciwnikiem wyprawy – licznik, najszybsza wygrana (tury); nowy próg → bonus z BEST_REW (flat albo %, % rośnie z biomem) (komunikat, napis nad przeciwnikiem, kropka na zakładce)
// FABUŁA: wygrana w Expedition z przeciwnikiem z aktywnego questu „kill” → +1 do licznika questu
function storyWin(mob) { const S = me.story = me.story || { i: 0, c: 0 }, q = STORY[S.i]; if (q && q.k === 'kill' && q.mob === mob.n) S.c = (S.c || 0) + 1; }
function bestWin(mob, turns) {
  const B = bestInit(), o = B[mob.n] = B[mob.n] || { k: 0 }, t0 = bestTier(o.k);
  o.k++; if (turns > 0 && (!o.t || turns < o.t)) o.t = turns;
  if (bestTier(o.k) > t0) { const kn = bestRewTxt(bestRew(mob, t0));   // nagroda nowego progu, np. +1 Dexterity / +0.1% armor
    say(`Bestiary: <b>${mob.n}</b> ${o.k} ${o.k === 1 ? 'win' : 'wins'} – <b>${kn}</b>`, 'crit');
    const r = ($('fm') || document.body).getBoundingClientRect(); floatText(`<span style="color:#ffd36b">Bestiary</span><br><span style="font-size:14px;color:#fff">${kn}</span>`, r.left + r.width / 2, r.top + 10, false, 700);
    flashNav('best'); }
}
// BESTIARY (zakładka w ADVENTURE): księga – lewa strona = przeciwnicy wybranego aktu wg krain (czarna sylwetka i ??? do pierwszej wygranej),
// prawa = wpis wybranego przeciwnika: nazwa, poziom, kraina, najszybsza wygrana, wygrane i progi 1/5/10/25/50 (nagrody z BEST_REW: flat Strength / Dexterity / Vitality, potem %).
// bestAct = wybrany akt (null = akt najdalszej krainy z postępem), bestSel = nazwa wybranego przeciwnika
let bestAct = null, bestSel = null;
const bestActOf = li => ACT_START.filter(s => li >= s).length - 1;
function renderBest() {
  const el = $('body-best'); if (!el) return;
  const B = bestInit(), bb = bestBonus(), wins = m => (B[m.n] && B[m.n].k) || 0;
  if (bestAct == null) { const ls = Object.keys(me.eprog || {}).filter(k => me.eprog[k] > 0).map(Number); bestAct = ls.length ? bestActOf(Math.max(...ls)) : 0; }
  const li0 = ACT_START[bestAct], li1 = ACT_START[bestAct + 1] ?? ALL_LOCS.length, lands = ALL_LOCS.slice(li0, li1), mobs = lands.flatMap(l => l.mobs);
  let m = mobs.find(x => x.n === bestSel); if (!m) { m = mobs[0]; bestSel = m.n; }
  const ico = (x, px) => `<span class="ico${wins(x) ? '' : ' sil'}">${mobIco(x, px)}</span>`;
  const found = mobs.filter(x => wins(x)).length;
  // wspólny bonus ze wszystkich przeciwników: wiersz flat (Strength / Dexterity / Vitality) i wiersz procentów (armor / health / damage)
  const bon = BEST_FLAT.map(k => `<span><b>+${bb[k]}</b> ${BEST_N[k]}</span>`).join('') + ['arm', 'hp', 'dmg'].map(k => `<span><b>+${bb[k]}%</b> ${BEST_N[k]}</span>`).join('');   // siatka 3×2: kolumny wyrównane
  const left = `<div class="bttl">BESTIARY</div>`
    + `<div class="bacts">${ACT_START.map((_, i) => `<button data-bact="${i}"${i === bestAct ? ' class="on"' : ''}>Act ${i + 1}</button>`).join('')}</div>`
    + `<div class="bsum"><span>Discovered <b>${found} / ${mobs.length}</b></span></div><div class="bsum"><div class="bpb g"><i style="width:${found / mobs.length * 100}%"></i></div></div>`
    + `<div class="bbon" data-tip="<b>Bestiary bonus</b>All acts together. Every enemy gives a bonus at ${BEST_TIERS.join(' / ')} wins.">${bon}</div>`
    + `<div class="bcols">` + lands.map(l => `<div style="break-inside:avoid"><div class="blnd"><b>${l.n.toUpperCase()}</b><span>${l.mobs.filter(x => wins(x)).length} / ${l.mobs.length}</span></div>`
      + l.mobs.map(x => `<div class="bli${x === m ? ' sel' : ''}${wins(x) ? '' : ' no'}" data-bsel="${x.n}">${ico(x, 32)}<span>${wins(x) ? x.n : '???'}</span><span class="k">${wins(x) || ''}</span></div>`).join('') + '</div>').join('') + '</div>'
    + `<div class="pnum">- ${bestAct * 2 + 1} -</div>`;
  const k = wins(m), o = B[m.n] || {}, t = bestTier(k), land = ALL_LOCS.find(l => l.mobs.includes(m));
  const nx = BEST_TIERS[t], pv = t ? BEST_TIERS[t - 1] : 0;
  const prog = nx ? `<div class="kills"><span>Wins: <b>${k}</b></span><div class="bpb"><i style="width:${(k - pv) / (nx - pv) * 100}%"></i></div><span class="mut">next at ${nx}</span></div>`
    : `<div class="kills"><span>Wins: <b>${k}</b></span><span style="color:#a8741a">Complete</span></div>`;
  const tiers = BEST_TIERS.map((n, i) => `<div class="tier${k >= n ? ' done' : ''}"><span class="ck">${k >= n ? '✔' : '○'}</span>${n} ${n === 1 ? 'win' : 'wins'}: <b>${bestRewTxt(bestRew(m, i))}</b></div>`).join('');
  let right;
  if (!k) right = `<div class="bent"><div class="hd"><div class="pic">${ico(m, 128)}</div><div><h3>???</h3><div class="meta">Lvl ${m.l} · ???</div></div></div>`
    + `<div class="locked">Defeat this enemy in an Expedition to start its entry.</div><div class="tiers">${tiers}</div></div>`;
  else {
    right = `<div class="bent"><div class="hd"><div class="pic">${ico(m, 128)}</div><div><h3>${m.n}</h3><div class="meta">Lvl ${m.l} · ${land ? land.n : ''} ${isBoss(m) ? '<span class="boss">BOSS</span>' : ''}</div>`
      + (o.t ? `<div class="meta" style="margin-top:4px">Fastest win: <b>${o.t} ${o.t === 1 ? 'turn' : 'turns'}</b></div>` : '') + `</div></div>`
      + prog
      + `<div class="tiers">${tiers}</div>`
      + `<div class="meta">Bonus from this enemy:${BEST_TIERS.slice(0, t).map((_, i) => `<b style="display:block;color:#2f7a3c;margin-left:12px">${bestRewTxt(bestRew(m, i))}</b>`).join('')}</div></div>`; }   // każda statystyka w osobnej linii
  el.innerHTML = `<div class="bbook"><div class="bpage l">${left}</div><div class="bpage r">${right}<div class="pnum">- ${bestAct * 2 + 2} -</div></div></div>`;
}
function killFx(f, mob, delay) { if (!f || deadMob === mob) return; deadMob = mob; setTimeout(() => { if (deadMob === mob && document.contains(f)) { f.classList.add('dead'); if (f.offsetParent) deathSnd(); deathFx(f); } }, delay); }   // dźwięk tylko gdy animacja się odpala (okno walki widoczne)
// LOCH – ZMIANA PRZECIWNIKA (makieta 1A): stary przeciwnik wyjeżdża w stronę przeciwną do kliknięcia (160 ms), nowy wjeżdża z drugiej strony (220 ms, lekkie przestrzelenie),
// nazwa pojawia się chwilę później, wiersze dropów i opis wchodzą po kolei (co 40 ms). dunSwap = trwa wyjazd (kolejne kliknięcia czekają).
let dunSwap = false;
function dunSlideOut(dir) {
  const st = document.querySelector('#body-dun .dstage'); if (!st || !st.offsetParent) return Promise.resolve();
  const spr = st.querySelector('.pvbig'), nm = st.querySelector('.dsnm');
  if (nm) nm.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
  return spr ? spr.animate([{ translate: '0 0', opacity: 1 }, { translate: `${-dir * 260}px 0`, opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}) : Promise.resolve();
}
function dunSlideIn(dir) {
  const st = document.querySelector('#body-dun .dstage'); if (!st) return;
  const spr = st.querySelector('.pvbig'), nm = st.querySelector('.dsnm');
  if (spr) spr.animate([{ translate: `${dir * 260}px 0`, opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1.1)' });
  if (nm) nm.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 160, delay: 120, fill: 'backwards' });
  [...document.querySelectorAll('#body-dun .ddr'), document.querySelector('#body-dun .dlorebox')].filter(Boolean)
    .forEach((r, k) => r.animate([{ opacity: 0, translate: '12px 0' }, { opacity: 1, translate: '0 0' }], { duration: 160, delay: k * 40, fill: 'backwards', easing: 'ease-out' }));
}
// ZUŻYCIE BILETU (makieta 3B): bilet na klikniętym przycisku (Fight! w lochu / Auto) „wciska się” i gaśnie, a nad nim wylatuje czerwone „-1” (0,8 s).
// Przycisk znika przy starcie walki (render), więc animacja idzie na kopii ikony w warstwie efektów. tixFrom = { r: prostokąt ikony, h: jej HTML } sprzed render().
let tixFrom = null;
const tixSrc = el => { const i = el && el.offsetParent && el.querySelector('img'); return i ? { r: i.getBoundingClientRect(), h: i.outerHTML } : null; };
function tixFx(src) {
  if (!src || !src.r.width) return; const L = fxLayer(), { r } = src;
  const g = document.createElement('div'); g.innerHTML = src.h; g.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;z-index:60`; L.appendChild(g);
  g.animate([{ scale: 1, filter: 'brightness(1)', opacity: 1 }, { scale: .75, filter: 'brightness(.6)', opacity: 1, offset: .35 }, { scale: 1, filter: 'brightness(1)', opacity: 0 }], { duration: 420, easing: 'ease-out' }).finished.then(() => g.remove());
  const m = document.createElement('div'); m.textContent = '-1'; m.style.cssText = `position:fixed;left:${r.left + r.width / 2 - 10}px;top:${r.top - 26}px;font:700 26px m6x11,monospace;color:#e5534b;text-shadow:2px 2px 0 #000;pointer-events:none;z-index:60`; L.appendChild(m);
  m.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0', offset: .25 }, { opacity: 0, translate: '0 -26px' }], { duration: 800 }).finished.then(() => m.remove());
}
// LOCH – otwarcie z listy: wybrany kolejny niepokonany przeciwnik
function dunOpen(d) { if (dunLvlOk(d)) { setDloc(d); __set_dfight(false); const pr = dProgOf(d), n = DUNS[d].mobs.length; __set_dsel(pr < n && !fishing.active ? pr : -1); __set_dview(Math.min(pr, n - 1)); } }
// WEJŚCIE DO LOCHU (makieta 3A): czarna nakładka na karcie lochu – fadeBlack(karta, ms, true) zaciemnia, (…, false) rozjaśnia i usuwa nakładkę
// (nakładka w warstwie efektów, bo render() przebudowuje zawartość karty; przy rozjaśnianiu bierze nowy rozmiar karty – panel lochu jest wyższy niż lista)
let dunFade = false, fadeEl = null;
function fadeBlack(card, ms, on) {
  if (on) { if (fadeEl) fadeEl.remove(); fadeEl = document.createElement('div'); fadeEl.style.cssText = 'position:fixed;background:#000;pointer-events:none;z-index:50'; fxLayer().appendChild(fadeEl); }
  const e = fadeEl; if (!e) return Promise.resolve();
  const r = card.getBoundingClientRect(); Object.assign(e.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  return e.animate([{ opacity: on ? 0 : 1 }, { opacity: on ? 1 : 0 }], { duration: ms, fill: 'forwards' }).finished.catch(() => {}).then(() => { if (!on) { e.remove(); if (fadeEl === e) fadeEl = null; } });
}
// ZMIANA AKTU (makieta 2B): karty krain odjeżdżają w bok (160 ms), nowe wjeżdżają z drugiej strony (220 ms) – wyższy akt z prawej. actSwap = trwa wyjazd.
// clipBox: na czas animacji #loccards przycina karty (z marginesem na cień), żeby nie wjeżdżały na sąsiednie panele
let actSwap = false;
const clipBox = (el, on) => { if (el) { el.style.overflow = on ? 'clip' : ''; el.style.overflowClipMargin = on ? '16px' : ''; } };
// PUNKT ATRYBUTU (makieta 5A): po kupnie liczba przy atrybucie podskakuje (×1,25, jaśniej), a po jej lewej wylatuje zielone „+1” (0,8 s)
function statFx(k) {
  const btn = [...document.querySelectorAll(`.plus[data-k="${k}"]`)].find(b => b.offsetParent), row = btn && btn.closest('.str, .sr'), v = row && row.querySelector('b'); if (!v || !v.offsetParent) return;
  v.style.display = 'inline-block'; v.animate([{ scale: 1, filter: 'brightness(1)' }, { scale: 1.25, filter: 'brightness(1.6)', offset: .3 }, { scale: 1, filter: 'brightness(1)' }], { duration: 500, easing: 'ease-out' });
  const r = v.getBoundingClientRect(), m = document.createElement('div'); m.textContent = '+1';
  m.style.cssText = `position:fixed;left:${r.left - 34}px;top:${r.top + r.height / 2 - 13}px;font:700 24px m6x11,monospace;color:#5fcf70;text-shadow:2px 2px 0 #000;pointer-events:none;z-index:60`; fxLayer().appendChild(m);
  m.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0', offset: .25 }, { opacity: 0, translate: '0 -26px' }], { duration: 800 }).finished.then(() => m.remove());
}
let epick = -1;   // WYBÓR PRZECIWNIKA: podglądany przeciwnik w biomie (lista + podgląd, układ New)
let deadMob = null;   // ŚMIERĆ PRZECIWNIKA: wróg pokonany w ostatniej walce – na ekranie wyniku zostaje ukryty (klasa .dead na #fm) do Collect / Back / nowej walki
let dunRes = null;   // LOCH: wynik ostatniej walki ({ win }) – napis VICTORY / DEFEAT nad oknem walki w lochu; znika po Back albo przy nowej walce
// ŁUP PO COLLECT: każdy przedmiot spod przycisku Collect leci łukiem (jak ryba) do swojej komórki w plecaku,
// a gdy okno plecaka jest zamknięte (układ New) – do ikony plecaka w prawym dolnym rogu; cel „podskakuje”. srcs = [{ rect, item }] zebrane PRZED render().
function flyLoot(srcs) {
  const L = fxLayer(), h = 24, bagOpen = $('invcard') && $('invcard').offsetParent, dock = $('lpc');
  srcs.forEach(({ rect: a, item }, k) => {
    const n = item._mk ? inv.findIndex(x => x.mat && x.sl === item._mk) : inv.indexOf(item);
    const cell = bagOpen && n >= 0 ? document.querySelector(`#inv [data-n="${n}"]`) : null, tgt = cell || (dock && dock.offsetParent ? dock : $('invcard'));
    if (!tgt || !tgt.offsetParent) return;
    const b = tgt.getBoundingClientRect(), sx = a.left + a.width / 2 - h, sy = a.top + a.height / 2 - h, tx = b.left + b.width / 2 - h, ty = b.top + b.height / 2 - h;
    const e = document.createElement('div'); e.className = 'fx-fly'; e.style.width = e.style.height = h * 2 + 'px'; e.innerHTML = sizeIco(item, h * 2);
    e.style.left = sx + 'px'; e.style.top = sy + 'px'; e.style.opacity = '0'; L.appendChild(e);
    const mx = (tx - sx) / 2, my = Math.min(0, ty - sy) / 2 - 90;
    e.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${mx}px,${my}px) scale(.9)`, opacity: 1, offset: .45 }, { transform: `translate(${tx - sx}px,${ty - sy}px) scale(.45)`, opacity: .3 }],
      { duration: 750, delay: k * 90, easing: 'ease-in', fill: 'both' }).onfinish = () => { e.remove(); tgt.classList.remove('fx-pop'); void tgt.offsetWidth; tgt.classList.add('fx-pop'); };
  });
}
function deliverLoot(list) {   // łup → plecak: sprzęt jako przedmiot, materiały przez giveMat (doliczane do stosu, bez wpisu w logu)
  for (const it of list || []) { if (it._mk) for (let q = 0; q < (it.qty || 1); q++) giveMatQuiet(it._mk); else inv.push(it); }   // stos materiałów = qty sztuk
}
// POWRÓT NA EKRAN GŁÓWNY EXPEDITION (karty krain + panel fabuły): bez krainy i przeciwnika, zamknięte okno plecaka / questów
function toLands() { setView('exp'); setEloc(null); setEsel(-1); epick = -1; popSet(null); render(); }
function endExp() {   // zamyka ekran wyniku i oddaje niezebrany łup do plecaka
  if (expRes) deliverLoot(expRes.loot);
  delete me.pendLoot; expRes = null;
}
// EKRAN WYNIKU WYPRAWY (wariant B, 2026-12-07): po wygranej główny przycisk (#go, w miejscu Auto) = Fight again, pod nim drugorzędny Collect (#again);
// po przegranej #go = Back. Wyjątki – #go zostaje Collect, bez Fight again: samouczek pierwszej walki (tutFight 3: Collect → plecak → założenie broni)
// i zaliczony quest 1 (3. Lynx – Collect przenosi na ekran z questem, samouczek pokaże Claim)
const tutCollect = () => { const S = me.story; return me.tutFight === 3 || !!(S && S.i === 0 && (S.c || 0) >= STORY[0].n && !me.tutClaim); };
const againMain = () => view == 'exp' && !!expRes && expRes.win && !fightOn && !tutCollect();
const lootFly = () => expRes && expRes.win ? [...document.querySelectorAll('[data-it^="loot:"]')].filter(c => c.offsetParent).map(c => ({ rect: c.getBoundingClientRect(), item: expRes.loot[+c.dataset.it.split(':')[1]] })).filter(x => x.item) : [];
// COLLECT / BACK: łup do plecaka, odznaczony przeciwnik (powrót do wyboru); lastMob = null → przy następnym wyborze pełne HP i tarcza
window.collectExp = () => {
  if (fightOn || !expRes || view != 'exp') return;
  const fly = lootFly(); endExp(); setEsel(-1); setLastMob(null);
  const S = me.story;   // quest 1 fabuły zaliczony (3. Lynx) → od razu na ekran z questem, samouczek pokaże Claim
  if (S && S.i === 0 && (S.c || 0) >= STORY[0].n && !me.tutClaim) { me.tutClaim = 1; toLands(); return; }
  render(); flyLoot(fly);   // łup wlatuje do plecaka
};
// FIGHT AGAIN: łup do plecaka (jak Collect) i od razu kolejna walka z tym samym przeciwnikiem (z Battle Series)
window.fightAgain = () => {
  if (!againMain()) return;
  const fly = lootFly(); endExp(); setLastMob(null); render(); flyLoot(fly);   // lastMob = null → pełne HP i tarcza jak po zwykłym Collect
  setTimeout(() => startFight({}), Math.max(0, cdEnd - Date.now()));   // po walce 1 s przerwy (cdEnd) – start, gdy minie
};
$('go').onclick = async ev => {
  if (fightOn) { if (!skipFight) { skipFight = true; $('go').disabled = true; doAttack(); } return; }   // AUTO w trakcie walki: gra dalej sama (ruchy wg Battle Plan), z animacjami, o 30% szybciej
  if (expRes && view == 'exp') return againMain() ? window.fightAgain() : window.collectExp();   // wygrana: Fight again; przegrana / samouczek: Back / Collect
  return startFight(ev);
};
// START WALKI (wyprawa i loch) – dawna druga połowa $('go').onclick; wołane też przez Fight again
async function startFight(ev) {
  const mob = curMob(); if (!mob || busy || fishing.active || Date.now() < cdEnd) return;
  if (view == 'dun' && !dunTix()) return;   // loch: bez Dungeon Ticket walka się nie zaczyna
  { const need = view == 'exp' && ev ? seriesN() : 1; if (invFree() < need) { invFullMsg(need); return; } }   // PEŁNY PLECAK: walka się nie zaczyna (1 wolne miejsce na walkę, seria = tyle miejsc, ile walk)
  if (view == 'dun') { const src = tixSrc($('go').classList.contains('gotix') ? $('go') : null) || tixFrom; tixFrom = null; useTicket(); tixFx(src); }   // loch: 1 bilet zabierany przy starcie walki (także gdy przegrasz)
  dunRes = null;   // nowa walka – stary napis VICTORY / DEFEAT znika
  // BATTLE SERIES: Auto na wyprawie z wybraną serią (2x–4x) = kilka walk z rzędu z tym samym przeciwnikiem, łup i nagrody zbierane razem
  const runs = view == 'exp' && ev ? seriesN() : 1; seriesTot = runs; seriesRun = 1;
  const allLoot = []; let totXp = 0, totGold = 0, wins = 0;
  deadMob = null; { const f = $('fm'); if (f) f.classList.remove('dead'); }   // nowa walka: wróg znowu widoczny
  setBusy(true); fightOn = true; skipFight = !!ev; $('log').innerHTML = '';   // kliknięcie Auto przed walką (ev) → walka od razu w trybie auto; start z ataku / umiejętności (bez ev) → ręcznie
  __set_live(null);   // nowa walka – panel ℹ️ startuje od wartości bazowych
  // try/finally: nawet jeśli w trakcie walki pojawi się błąd, gra zawsze odblokuje klikanie (busy = false)
  try {
   for (let run = 0; run < runs; run++) {
    if (run) { deadMob = null; { const f = $('fm'); if (f) f.classList.remove('dead'); } seriesRun = run + 1; fightOn = true; skipFight = true; $('log').innerHTML = ''; __set_live(null); renderDebuffs({}); renderPBuffs({}); (__set_dpsHist([]), __set_heroBackT(0), setDps({}, 0)); await slp(700); }   // kolejna walka serii – od nowa, pełne HP
    render();
    const io = { sim: false, manual: true }; __set_fightIo(io);
    { const sb = $('skillbar'); if (sb) sb.classList.add('fighting'); }   // w trakcie walki slot ataku jest szary poza Twoją turą   // manual: atak gracza dopiero po kliknięciu slotu 1 / klawisza 1 (symulacja szans – bez czekania)
    let lastBeat = performance.now();   // start walki = pierwszy takt: Auto czeka jeden takt przed pierwszym ciosem (pełne HP obu stron widać na starcie)   // TAKTY: każde zdarzenie walki (Twój ruch, ruch wroga, efekt) startuje równy takt po poprzednim
    for (const ms of fightGen(mob, io)) {
      const tempo = (skipFight ? AUTO_SPEED : 1) / (window.FIGHT_SPD || 1); fightTempo(tempo);   // FIGHT_SPD: Settings → Fight speed (test), 1–3×
      if (ms === 'wait') { if (!skipFight) await waitAttack(); continue; }   // Auto: bez osobnej pauzy – odstęp robi takt
      if (ms === 'sync') { lastBeat = performance.now(); continue; }   // koniec animacji bohatera: następny takt liczony od tej chwili (animacja nie zjada przerwy przed ruchem wroga)
      if (ms === 'beat' || (ms && ms.beat)) { const t = lastBeat + FIGHT_TAKT * (ms.beat || 1) * FIGHT_SLOW * tempo - performance.now(); if (t > 0) await slp(t); lastBeat = performance.now(); continue; }
      await slp(ms * FIGHT_SLOW * tempo);   // krótkie pauzy wewnątrz zdarzenia (Bladestorm, animacje leczenia)
    }   // pauzy między ciosami; po Skip – gra sama „klika” (Battle Plan), pauzy ×0.7
    const { ph } = io.res, upd = io.upd;
    fightOn = false;
    if (ph > 0) killFx($('fm'), mob, 0);   // wygrana (np. wróg padł od krwawienia): animacja śmierci, jeśli nie ruszyła już przy ostatnim ciosie
    const loot = [];   // łup tej walki (pokazywany pod przyciskiem Collect na wyprawie)
    let rwXp = 0, rwGold = 0;   // nagroda tej walki (napis pod łupem)
    if (ph > 0) {
      const expB = view == 'exp';   // Plunder / Battle Lore: tylko wyprawy (nie lochy)
      const xp = Math.round(xpOf(mob) * (1 + (expB ? tupVal('lore') : 0) / 100)), rewardGold = Math.round(mob.l * 3 * (1 + (expB ? tupVal('plunder') : 0) / 100));
      const gainXp = me.lvl >= MAX_LVL ? 0 : xp;   // na 80 poziomie XP już się nie zbiera
      __set_holdGold(window.G_GLOBAL); __set_holdXp({ lvl: me.lvl, xp: me.xp });   // panel Gold i pasek XP czekają na animację
      rwXp = gainXp; rwGold = rewardGold;
      window.G_GLOBAL += rewardGold; me.xp += gainXp; say(`<b>Victory!</b> ${gainXp ? `+${xp} XP, ` : ''}+${rewardGold} gold`);
      setTimeout(() => flyReward(rewardGold, gainXp), 60);   // animacja: złoto do panelu Gold, XP do paska doświadczenia (po odświeżeniu ekranu)
      while (me.lvl < MAX_LVL && me.xp >= xpNeed(me.lvl)) { me.xp -= xpNeed(me.lvl); me.lvl++; me.str += 1; me.dex += 1; me.con += 1; me.sp++;   /* awans: +1 do każdej statystyki (było +2) */ __set_spDot(true); say(`<b>Level up: ${me.lvl}!</b> +1 skill point`, 'crit'); }
      if (me.lvl >= 10 && !showDunUnlockMsg) setShowDunUnlockMsg(true);
      // special dropy z lochu (stałe przedmioty, np. Forgotten Edge z pierwszego przeciwnika lochu – Spiderling)
      // MAKS. JEDEN special drop na walkę: jedno losowanie, szanse się sumują (np. 12 + 7 + 5 + 10 = 34% na cokolwiek)
      let gotSd = 0;   // loch: special drop = jedyny drop z tej walki
      if (view == 'dun' && mob.sd && mob.sd.length) {
        let roll = Math.random() * 100, x = null;
        for (const d of mob.sd) { if (roll < d.pct) { x = d; break; } roll -= d.pct; }
        if (x) { gotSd = 1;
          const it = makeFixed(x.k); it.fresh = 1; inv.push(it); me.found = me.found || {}; me.found[x.k] = 1;
          say(`<b>Special drop:</b> <b class="t${it.r}">${it.name}</b>!`, 'crit');
          rareBanner(Object.assign({}, it, { big: true, html: `<div class="fx-b-ico cell r${it.r}">${sizeIco(it, 64)}</div><b class="t${it.r}" style="font-size:22px">${it.name}</b>` }));   // duży baner z błyskiem – bez napisu „RARE DROP!”, tylko ikona i nazwa (22 px)
        }
      }
      // ŁUP: osobne losowanie na każdy typ (rollDrops – ekwipunek z ochroną przed pechem, materiał, przedmioty specjalne)
      if (view == 'exp' && me.firstWpn === 0) { me.firstWpn = 1; const it = mk([0], 'weapon', undefined, 0); it.tut = 1; it.fresh = 1; loot.push(it); say(`Loot: <b class="t${it.r}">${it.name}</b>`); }   // SAMOUCZEK: pierwszy łup nowej postaci = Common broń
      else if (!gotSd) rollDrops(dropPool(mob, view == 'exp' ? [...allLoot, ...loot] : [], loot));
      if (view == 'dun') {
        const di = curDun().mobs.indexOf(mob), dd = dloc ?? 0;
        if (di === dProgOf(dd)) { setDProgOf(dd, di + 1); __set_dJustBeat(true); }   // pierwszy raz pokonany → następny zostanie wybrany po Back
        storyWin(mob);   // FABUŁA: questy „Defeat Spiderling / Spider Servant / Spider Queen” liczą też wygrane w lochu
      }
      // postęp w lokacji: pokonanie kolejnego przeciwnika odblokowuje następnego w tej samej lokacji
      { const li = ALL_LOCS.findIndex(l => l.mobs.includes(mob)); if (li >= 0) { const mi = ALL_LOCS[li].mobs.indexOf(mob); me.eprog = me.eprog || {}; if (mi === (me.eprog[li] || 0)) me.eprog[li] = mi + 1; if (view == 'exp') { bestWin(mob, io.res.turns); storyWin(mob); } } }   // BESTIARY: tylko wyprawy
      if (io.res.phMin >= io.res.hp * 0.5) questEv('safe');   // QUEST: wygrana bez spadku poniżej 50% HP
      if (io.res.turns <= 4) questEv('fast');   // QUEST: wygrana w maks. 4 Twoich turach
      questEv('streak');   // QUEST: seria wygranych
      // pokonanie bossa lokacji (ostatni przeciwnik) odblokowuje następną lokację
      const bossLoc = ALL_LOCS.findIndex(l => l.mobs[l.mobs.length - 1] === mob);
      if (bossLoc >= 0 && bossLoc === locUnlocked && bossLoc + 1 < ALL_LOCS.length) {
        setLocUnlocked(bossLoc + 1);
        const na = ACT_START.indexOf(bossLoc + 1);   // pierwsza lokacja nowego aktu
        say(na > 0 ? `<b>${ACTS[na].n} unlocked!</b> ${ALL_LOCS[bossLoc + 1].e} ${ALL_LOCS[bossLoc + 1].n} is now available.` : `<b>Location unlocked: ${ALL_LOCS[bossLoc + 1].e} ${ALL_LOCS[bossLoc + 1].n}!</b>`, 'crit');
      }
      // pierwsze pokonanie Fire Lorda (ostatni boss Aktu 1) odblokowuje menu aktów
      const lastLoc = LOCS[LOCS.length - 1];
      if (!actsUnlocked && mob === lastLoc.mobs[lastLoc.mobs.length - 1]) {
        setActsUnlocked(true); setEact(0);
        say('<b>Act 1 complete!</b> Act selection unlocked in Expedition.', 'crit');
      }
    } else { say('<b>You lost.</b> Get stronger and try again.'); questLost(); }   // QUEST: przegrana zeruje serię wygranych
    if (view == 'dun') dunRes = { win: ph > 0 };   // LOCH: napis wyniku nad oknem walki
    me.lastFight = { mob: mob.n, win: ph > 0, by: dpsLast.by, turns: dpsLast.turns, hist: dpsHist.slice(-5).map(h => ({ ...h })) };   // LAST FIGHT: meter po walce (zapis gry)
    for (const it of loot) { const same = it._mk && allLoot.find(x => x._mk === it._mk); if (same) same.qty = (same.qty || 1) + (it.qty || 1); else allLoot.push(it); }   // materiały w stos (np. 3× Meat jako jedno pole)
    totXp += rwXp; totGold += rwGold; if (ph > 0) wins++;
    if (view == 'exp') me.pendLoot = allLoot;   // zapis gry: łup całej serii czeka na Collect
    if (ph <= 0) break;   // przegrana przerywa serię
   }
    if (view == 'exp') { expRes = { win: wins > 0, loot: allLoot, had: allLoot.length > 0, xp: totXp, gold: totGold }; if (!allLoot.length) delete me.pendLoot; if (runs > 1) say(`<b>Battle Series:</b> ${wins}/${runs} fights won`, 'crit'); }   // pendLoot: ta sama tablica – zapis gry   // had: był łup (po założeniu wszystkiego nie piszemy „No loot”)
  } catch (err) {
    console.error('Combat error:', err);
    say('An error occurred during combat (see console, F12).', 'miss');
  } finally {
    __set_fightIo(null); refreshAb();   // ABILITIES: po walce sloty znów normalne
    { const sb = $('skillbar'); if (sb) sb.classList.remove('fighting'); } __set_atkQueued(false);
    fightOn = false; skipFight = false; fightTempo(1);
    { const fs = $('fspd'); if (fs && !fs.hidden) me.fspdSeen = [...new Set([...(me.fspdSeen || []), ...[...fs.querySelectorAll('button')].map(b => +b.dataset.dspd)])]; }   // PRĘDKOŚĆ WALKI: nowe stopnie pulsują tylko do końca pierwszej walki (albo do kliknięcia)
    setBusy(false); setCdEnd(Date.now() + 1000); render();
  }
}

const tipEl = document.createElement('div'); tipEl.id = 'tip'; document.body.appendChild(tipEl);

function placeTip(x, y) {
  tipEl.style.display = 'block';
  tipEl.style.left = Math.max(4, Math.min(x + 14, innerWidth - tipEl.offsetWidth - 8)) + 'px';
  tipEl.style.top = Math.max(4, Math.min(y + 14, innerHeight - tipEl.offsetHeight - 8)) + 'px';
}

// jeden dymek dla wszystkiego: przedmioty (data-it) oraz opisy (data-tip: statystyki, (+), FP, nody skilli)
function updateTip(x, y, target) {
  tip2.style.display = 'none';   // drugi dymek (porównywarka) – tylko gdy porównujemy
  if (drag || panDrag || !target || !target.closest) { tipEl.style.display = 'none'; return; }
  const tt = target.closest('[data-tip]');
  if (tt) {
    tipEl.innerHTML = tt.dataset.tip;
    tipEl.style.borderColor = tt.classList.contains('upg-node') ? 'var(--c2)' : 'var(--c0)';
    placeTip(x, y);
    // Info / Drops w oknie walki (układ New): dymek stoi pod przyciskiem, wyrównany do prawej krawędzi okna walki – nie wchodzi pod powiadomienia po prawej
    if (LAY_NEW && (tt.id === 'dropbtn' || tt.id === 'infobtn' || tt.classList.contains('pvdrop'))) { const b = tt.getBoundingClientRect(), f = (tt.closest('#fightbox') || tt.closest('.epv') || tt).getBoundingClientRect();
      tipEl.style.left = Math.max(4, f.right - 14 - tipEl.offsetWidth) + 'px'; tipEl.style.top = Math.min(b.bottom + 6, innerHeight - tipEl.offsetHeight - 8) + 'px'; }
    return;
  }
  const t = target.closest('[data-it]');
  let i = null;
  if (t) {
    const it = t.dataset.it;
    if (it === 'upgrade') i = upgradeItem;
    else if (it === 'upgprev') i = isUpgradable(upgradeItem) ? previewGear(upgradeItem) : null;
    else if (it.startsWith('eq2:')) i = eq2[it.slice(4)];   // Tackle Upgrade w Fishing: założona wędka / haczyk
    else if (it.startsWith('tkprev:')) { const g = eq2[it.slice(7)]; i = isUpgradable(g) ? previewGear(g) : null; }   // … i jej wersja po ulepszeniu
    else if (it.startsWith('fixed:')) i = makeFixed(it.split(':')[1]);
    else if (it.startsWith('bag:')) i = makeBag(it.split(':')[1]);   // torba w Crafting → Gear (wiersz Bags)
    else if (it === 'rod:new') i = makeRod();   // wynik przepisu wędki (Crafting → Fishing Gear)
    else if (it.startsWith('dish:')) i = makeDish(it.split(':')[1]);   // danie w zakładce Cooking   // przepisy craftingu sprzętu: Seasoned Angler, Sea Raider (wynik i składnik)
    else if (it === 'craft:ring' || it === 'craft:amulet') i = makeCraftFish(it.split(':')[1]);
    else if (it.startsWith('craft:scroll_')) { const k = it.split('_')[1]; i = { isScroll: true, kind: k, name: SCROLLS[k].name, val: 0, noSell: true, qty: 1 }; }
    else if (it.startsWith('mat:')) {
      // składnik przepisu: ten sam opis co materiał w plecaku (z aktualną ilością, jeśli go masz)
      const k = it.split(':')[1], d = MATS[k];
      i = inv.find(x => x.mat && x.sl === k) || { sl: k, r: d.r || 0, name: d.name, mat: 1, qty: 0, val: d.val, s: {} };
    }
    else if (it.startsWith('loot:')) i = expRes?.loot?.[+it.split(':')[1]] || null;   // łup pod przyciskiem Collect
    else if (it.startsWith('dsd:')) { const [, m, n] = it.split(':'), x = curDun().mobs[+m]?.sd?.[+n]; i = x ? makeFixed(x.k) : null; }
    else if (it.startsWith('sdrop:')) { const [, f, n] = it.split(':'); i = SPECIAL_DROPS[f]?.[+n]?.item() || null; }
    else if (it.startsWith('fishsel:')) {
      // ten sam opis co ryba w plecaku (z aktualną ilością, jeśli ją masz)
      const k = it.split(':')[1], d = MATS[k];
      i = inv.find(x => x.mat && x.sl === k) || { sl: k, r: d.r || 0, name: d.name, mat: 1, qty: 0, val: d.val, s: {} };
    }
    else {
      const parts = it.split(':');
      i = parts[0] == 'inv' ? inv[+parts[1]] : ((equipPage === 1 ? eq1 : eq2)[parts[1]]);
    }
  }
  if (!i) { tipEl.style.display = 'none'; return; }
  if (i.fresh && t.dataset.it.startsWith('inv:')) { delete i.fresh; t.classList.remove('new'); }   // czerwona kropka znika po najechaniu
  // plecak, sklep, dropy: porównanie z założonym – tylko z wciśniętym Shift; bez Shift zwykły dymek z podpowiedzią
  const cmp = t && /^(inv|dsd|sdrop|fixed|loot):/.test(t.dataset.it) ? cmpCard(i) : null;   // loot: łup pod przyciskiem Collect
  tipEl.style.borderColor = 'var(--c0)';
  const qh = '';
  if (cmp && shiftDown) { tipEl.innerHTML = qh + cmp.left; if (cmp.right) { tip2.innerHTML = cmp.right; placeTip2(x, y); } else placeTip(x, y); }
  else { tipEl.innerHTML = qh + card(i, cmp ? 'Hold Shift to compare' : ''); placeTip(x, y); }
}

// DYMEK PRZEDMIOTU: „Value” zawsze w prawym dolnym rogu (stopka); hint = podpis po lewej w stopce (np. Hold Shift to compare)
function moveVal(html, hint = '') {
  // podpowiedź (Hold Shift to compare) zaraz pod nazwą przedmiotu – w miejscu pustej linii pod nazwą
  // dymek sprzętu (nagłówek z ikoną, gearHead): podpowiedź pod nagłówkiem, cena bez słowa „Value” – sama liczba z monetą wyrównaną do środka cyfr
  const gear = html.includes('<!--ghd-->');
  if (hint) html = gear ? html.replace('<!--ghd-->', `<div class="cmphint">${hint}</div>`) : html.replace(/^(<b[^>]*>.*?<\/b>(?:<span[^>]*>Unique<\/span>)?)(<br>)?/, `$1<div class="cmphint" style="margin:2px 0 6px">${hint}</div>`);
  const m = html.match(/<br>Value: ([^<]*)/);
  if (!m) return html;
  return html.replace(m[0], '') + (gear ? `<div class="tfoot"><span class="tval gval">${m[1]}${goldIco(16)}</span></div>` : `<div class="tfoot"><span class="tval">Value: ${m[1]} ${goldIco(16)}</span></div>`);
}
const card = (i, hint) => moveVal(cardRaw(i), hint);
// PORÓWNYWARKA: dwa dymki obok siebie – po LEWEJ nowy przedmiot (każda statystyka z różnicą względem założonego: zielone +, czerwone −),
// po PRAWEJ założony przedmiot z napisem „Equipped” (bojowy → ekwipunek strona 1, wędkarski → strona 2). Broń: różnica średnich obrażeń.
const tip2 = document.createElement('div'); tip2.id = 'tip2'; document.body.appendChild(tip2);
document.head.insertAdjacentHTML('beforeend', '<style>#tip2{position:fixed;display:none;z-index:50;background:var(--card);border:1px solid var(--bd);border-radius:10px;padding:12px;font-size:18px;line-height:1.35;max-width:315px;pointer-events:none;box-shadow:0 4px 14px #0006}#tip2 b{display:block;font-size:19px}.cmpd{font-weight:800;margin-left:6px}.cmphint{font-size:14px;color:var(--mut);font-style:italic}.tfoot{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;margin-top:6px}.tval{margin-left:auto;white-space:nowrap}.eqlbl{font-size:14px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);margin-bottom:4px}</style>');
// LEPSZY PRZEDMIOT (zielona strzałka w rogu komórki plecaka): suma wszystkich statystyk przedmiotu BEZ pancerza
// (Strength, Dexterity, Vitality, … + średnie obrażenia broni) większa niż przedmiotu założonego w tym slocie; pusty slot = lepszy.
// Pierścień porównujemy ze słabszym z dwóch założonych. Sprzęt wędkarski (strona 2) – porównanie FP.
const statSum = i => Object.entries((i && i.s) || {}).reduce((a, [k, v]) => k === 'arm' ? a : a + (+v || 0), 0) + (i && i.d ? (i.d[0] + i.d[1]) / 2 : 0);
// cmpGear: +1 = lepszy (zielona ▲), -1 = gorszy (czerwona ▼), 0 = taki sam / nie dotyczy (bez strzałki)
function cmpGear(i) {
  if (!i || !i.sl || i.mat || i.isScroll || i.isRecipe || i.isDesign || i.isGuide || i.isFood || i.isChest || i.isBanner || i.isBag) return 0;
  if (!SL[i.sl] && !i.isFishGear) return 0;   // tylko sloty ekwipunku
  const E = i.isFishGear ? eq2 : eq1, val = x => i.isFishGear ? (x.fp || 0) : statSum(x);
  let cur = E[i.sl];
  if (i.sl === 'ring') { if (!E.ring || !E.ring2) return 1; cur = val(E.ring) <= val(E.ring2) ? E.ring : E.ring2; }
  if (!cur) return 1;
  const a = val(i), b = val(cur); if (a !== b) return a > b ? 1 : -1;
  if (i.isFishGear) return 0;
  // remis (np. oba przedmioty mają sam Armor): decyduje Armor
  const ra = +((i.s || {}).arm) || 0, rb = +((cur.s || {}).arm) || 0; return ra > rb ? 1 : ra < rb ? -1 : 0;
}
const isBetter = i => cmpGear(i) > 0;
const cmpEq = i => !i || !i.sl || i.mat || i.isScroll || i.isRecipe || i.isDesign || i.isGuide || i.isFood || i.isChest || i.isBanner || i.isBag ? undefined : (i.isFishGear ? eq2 : eq1)[i.sl] || null;   // null = pusty slot (porównanie z niczym)
const cdiff = (v, u = '') => { v = +(+v).toFixed(1); return v ? `<span class="cmpd" style="color:${v > 0 ? '#3fdc3f' : '#e53935'}">${v > 0 ? '+' : '−'}${Math.abs(v)}${u}</span>` : ''; };
// opis nowego przedmiotu z różnicami (ten sam układ co zwykły dymek)
function cmpLeft(i, cur) {
  const reqL = i.req ? `<br><span style="color:${me.lvl >= i.req ? 'var(--tx)' : 'var(--lack)'}">Requires level ${i.req}</span>` : '';
  if (i.isFishGear) {
    const fa = itemFx(cur) || {}, fb = itemFx(i) || {};
    const fx = Object.keys(fb).map(e => `<br><span style="color:#3fdc3f">${FX_TXT[e](fb[e])}</span>${cdiff(fb[e] - (fa[e] || 0), '%')}`).join('')
      + Object.keys(fa).filter(e => !fb[e]).map(e => `<br><span style="color:var(--mut)">${FX_TXT[e](0)}</span>${cdiff(-fa[e], '%')}`).join('');
    return `<b class="t${i.r}">${i.name}</b>${uniqueTag(i)}${reqL}<br>FP: <b class="t2" style="display:inline">${i.fp || 0}</b>${cdiff((i.fp || 0) - ((cur && cur.fp) || 0))}${fx}${i.sl !== 'weapon' ? setTip(i) : ''}<br>Value: ${price(i)}${quoteLine(i)}`;
  }
  const avg = x => x && x.d ? (x.d[0] + x.d[1]) / 2 : 0, sa = (cur && cur.s) || {}, sb = i.s || {};
  const dmg = i.d ? `${dl(i).replace(/<br>$/, '')}${cdiff(avg(i) - avg(cur))}` : (cur && cur.d ? `<span style="color:var(--mut)">0 Damage</span>${cdiff(-avg(cur))}` : '');
  const keys = STAT_ORDER.concat([...Object.keys(sa), ...Object.keys(sb)].filter(k => !STAT_ORDER.includes(k))).filter((k, n, a) => a.indexOf(k) === n && (sa[k] || sb[k]));
  const st = keys.map(k => sb[k] ? `${sgn(k)}${sb[k]} ${ST[k]}${cdiff(sb[k] - (sa[k] || 0))}` : `<span style="color:var(--mut)">${sgn(k)}0 ${ST[k]}</span>${cdiff(-sa[k])}`).join('<br>');
  return `${gearHead(i)}${reqL.replace(/^<br>(.*)$/, '$1<br>')}${dmg}${dmg && st ? '<br>' : ''}${st}${setTip(i)}${setOf(i) ? '<br>' : ''}<br>Value: ${price(i)}`;
}
function cmpCard(i) { const cur = cmpEq(i); return cur === undefined || cur === i ? null : { left: moveVal(cmpLeft(i, cur)), right: cur ? `<div class="eqlbl">Equipped</div>` + card(cur) : null }; }
// dwa dymki obok siebie (lewy = nowy, prawy = założony); razem mieszczą się w oknie
// SHIFT: wciśnięcie / puszczenie od razu przełącza dymek (zwykły ↔ porównanie) pod kursorem
let shiftDown = false;
addEventListener('keydown', e => { if (e.key === 'Shift' && !shiftDown) { shiftDown = true; refreshTip(); } });
addEventListener('keyup', e => { if (e.key === 'Shift') { shiftDown = false; refreshTip(); } });
addEventListener('blur', () => { if (shiftDown) { shiftDown = false; refreshTip(); } });   // np. Alt+Tab z wciśniętym Shift
function placeTip2(x, y) {
  tipEl.style.display = 'block'; tip2.style.display = 'block';
  const w = tipEl.offsetWidth + 8 + tip2.offsetWidth, x0 = Math.max(4, Math.min(x + 14, innerWidth - w - 8));
  tipEl.style.left = x0 + 'px'; tip2.style.left = (x0 + tipEl.offsetWidth + 8) + 'px';
  tipEl.style.top = Math.max(4, Math.min(y + 14, innerHeight - tipEl.offsetHeight - 8)) + 'px';
  tip2.style.top = Math.max(4, Math.min(y + 14, innerHeight - tip2.offsetHeight - 8)) + 'px';
}

// po każdym renderze sprawdź, co jest teraz pod kursorem (np. po zamianie przedmiotów)
function refreshTip() {
  if (!lastMouseE) return;
  updateTip(lastMouseE.clientX, lastMouseE.clientY, document.elementFromPoint(lastMouseE.clientX, lastMouseE.clientY));
}

document.addEventListener('mousemove', e => {
  setLastMouseE(e);
  if (panDrag) {
    const dx = e.clientX - panDrag.x, dy = e.clientY - panDrag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) setPanMoved(true);
    setPanX(panDrag.px + dx); setPanY(panDrag.py + dy); clampPan();
    const tc = $('treeContent');
    if (tc) tc.style.transform = `translate(${panX}px,${panY}px) scale(${currentZoom})`;
    tipEl.style.display = 'none'; tip2.style.display = 'none';
    return;
  }
  updateTip(e.clientX, e.clientY, e.target);
});

document.addEventListener('mouseup', () => {
  if (panDrag) { setPanDrag(null); setTimeout(() => setPanMoved(false), 0); }
});

// PRZECIĄGANIE MYSZKĄ BEZ NATYWNEGO DRAG & DROP: w trakcie natywnego przeciągania przeglądarka pokazuje systemowy kursor (nie da się go zmienić).
// Dlatego dla myszy: wciśnięcie na elemencie draggable i ruch > 5 px → własne przeciąganie (kopia elementu za kursorem, kursor = zaciśnięta rękawica),
// a do istniejącego kodu trafiają te same zdarzenia co wcześniej (dragstart / dragenter / dragover / dragleave / drop / dragend) z prostym dataTransfer.
// Natywne przeciąganie myszką jest blokowane. Dotyk – bez zmian (natywnie).
{ let src = null, sx = 0, sy = 0, on = false, ghost = null, over = null, dt = null, offX = 0, offY = 0, lastPt = 'mouse';
  const mkDT = () => { const d = {}; return { setData: (k, v) => { d[k] = v; }, getData: k => d[k] || '', clearData: () => {}, setDragImage() {}, effectAllowed: 'all', dropEffect: 'none', types: [], files: [] }; };
  const fire = (el, type, x, y) => { if (!el) return false; const ev = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperties(ev, { dataTransfer: { value: dt }, clientX: { value: x }, clientY: { value: y } }); return !el.dispatchEvent(ev); };   // true = preventDefault
  const stop = () => { if (ghost) ghost.remove(); ghost = null; document.body.classList.remove('dragging'); src = null; on = false; over = null; dt = null; };
  window.addEventListener('pointerdown', e => { lastPt = e.pointerType; if (e.button !== 0 || e.pointerType !== 'mouse') return; const t = e.target.closest && e.target.closest('[draggable="true"]'); if (!t) return;
    src = t; sx = e.clientX; sy = e.clientY; const r = t.getBoundingClientRect(); offX = e.clientX - r.left; offY = e.clientY - r.top; }, true);
  window.addEventListener('dragstart', e => { if (e.isTrusted && lastPt === 'mouse') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);   // natywne przeciąganie myszką – wyłączone
  window.addEventListener('pointermove', e => {
    if (!src) return;
    if (!on) { if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 6) return;
      dt = mkDT(); if (fire(src, 'dragstart', e.clientX, e.clientY)) { src = null; dt = null; return; }   // np. skill w trakcie walki – nie wolno
      on = true; document.body.classList.add('dragging'); getSelection && getSelection().removeAllRanges();
      const r = src.getBoundingClientRect(); ghost = src.cloneNode(true); ghost.removeAttribute('id'); ghost.classList.add('dragghost');
      Object.assign(ghost.style, { position: 'fixed', left: '0', top: '0', width: r.width + 'px', height: r.height + 'px', margin: '0', zIndex: 1000, pointerEvents: 'none', opacity: '.85' });
      document.body.appendChild(ghost); }
    ghost.style.transform = `translate(${e.clientX - offX}px,${e.clientY - offY}px)`;
    const t = document.elementFromPoint(e.clientX, e.clientY);
    if (t !== over) { fire(over, 'dragleave', e.clientX, e.clientY); fire(t, 'dragenter', e.clientX, e.clientY); over = t; }
    fire(t, 'dragover', e.clientX, e.clientY);
  }, true);
  window.addEventListener('pointerup', e => {
    if (!src) return; if (!on) { src = null; return; }
    const s0 = src, t = document.elementFromPoint(e.clientX, e.clientY);
    if (t) fire(t, 'drop', e.clientX, e.clientY);
    fire(s0, 'dragend', e.clientX, e.clientY); stop();
    const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };   // kliknięcie zaraz po upuszczeniu – ignorowane (tylko w tej chwili)
    window.addEventListener('click', eat, true); setTimeout(() => window.removeEventListener('click', eat, true), 0);
  }, true);
  window.addEventListener('blur', () => { if (on) { fire(src, 'dragend', 0, 0); stop(); } });
}
// czy podczas bieżącego przeciągania strona ekwipunku została automatycznie przełączona na 2 (wtedy po upuszczeniu – pełny render)
let dragPageSwitch = false;

document.addEventListener('dragstart', e => {
  const t = e.target.closest('[data-it]');
  if (!t) return;
  setDrag(t.dataset.it);
  e.dataTransfer.setData('text/plain', t.dataset.it);

  const parts = t.dataset.it.split(':');
  const item = parts[0] === 'inv' ? inv[+parts[1]] : parts[0] === 'upgrade' ? upgradeItem : (equipPage === 1 ? eq1 : eq2)[parts[1]];
  // PODNIESIENIE sprzętu wędkarskiego (z plecaka albo ze slotu ulepszania) na stronie 1 → ekwipunek przełącza się na stronę 2,
  // żeby od razu było widać sloty, do których pasuje. Przebudowujemy tylko sloty (renderSlots), plecak zostaje nietknięty.
  if (item && item.isFishGear && equipPage === 1 && !busy && (parts[0] === 'inv' || parts[0] === 'upgrade')) {
    setEquipPage(2); renderSlots(); dragPageSwitch = true;
  }
  if (item && !item.mat && !item.isScroll && !item.isRecipe && !item.isDesign && !item.isGuide && !item.isFood && !item.isChest && !item.isBanner && !item.isBag) {
    document.querySelectorAll('.slot[data-slot]').forEach(s => {
      if (slotFits(item, s.dataset.slot)) s.classList.add('ok'); else s.classList.add('no');   // pierścień pasuje do obu slotów
    });
    // slot ulepszania wędki: podświetla się tak samo jak slot wędki, gdy trzymamy wędkę (inne przedmioty – przygaszony)
    const us = document.querySelector('.upgrade-drop-slot');
    if (us && parts[0] !== 'upgrade') us.classList.add(isUpgradable(item) ? 'ok' : 'no');   // wędka albo haczyk
  }
  if (sellMode) $('sellbtn').classList.add('over');
});

document.addEventListener('dragend', () => {
  setDrag(null);
  document.querySelectorAll('.slot').forEach(s => s.classList.remove('ok', 'no', 'over'));
  $('sellbtn').classList.remove('over');
  // strona przełączona przy podniesieniu: odśwież całość (statystyki, FP), nawet jeśli przedmiot upuszczono poza slotem
  if (dragPageSwitch) { dragPageSwitch = false; render(); }
});

document.addEventListener('dragover', e => {
  e.preventDefault();
  const s = e.target.closest('.slot[data-slot], .upgrade-drop-slot');
  if (s && drag) e.dataTransfer.dropEffect = 'move';
});

document.addEventListener('drop', e => {
  e.preventDefault();
  // PLECAK: przeciągnięcie przedmiotu na inną komórkę plecaka = zamiana miejsc (na pustą część plecaka – nic się nie dzieje)
  const invCell = e.target.closest('#inv .cell[data-n]');
  if (invCell && drag && drag.startsWith('inv:')) {
    const a = +drag.split(':')[1], b = +invCell.dataset.n;
    if (a !== b && inv[a] && inv[b]) { [inv[a], inv[b]] = [inv[b], inv[a]]; render(); }
    setDrag(null);
    return;
  }
  const s = e.target.closest('.slot[data-slot]');
  const upgSlot = e.target.closest('.upgrade-drop-slot');
  const sellB = e.target.closest('#sellbtn');

  // wędka przeciągnięta ze slotu ulepszania do plecaka
  if (drag === 'upgrade') {
    if (e.target.closest('#invcard')) window.removeUpgradeItem();
    // wędka / haczyk ze slotu ulepszania prosto na pasujący slot w ekwipunku (strona 2) – zamiana miejscami
    else if (s && upgradeItem && equipPage === 2 && s.dataset.slot === upgradeItem.sl) {
      const sl = upgradeItem.sl;
      if (fishing.active && sl === 'weapon') say('You cannot change the rod while fishing!', 'miss');
      else {
        const old = eq2[sl];
        eq2[sl] = upgradeItem;
        setUpgradeItem(old && old.isFishGear ? old : null);
        render();
      }
    }
    setDrag(null);
    return;
  }

  if (sellB && drag) {
    const parts = drag.split(':');
    if (parts[0] === 'inv') sellAsk(+parts[1], sellB.getBoundingClientRect());   // upuszczony na Sell – monety lecą z przycisku Sell
    setDrag(null);
    return;
  }

  if (drag && drag.startsWith('eq:') && e.target.closest('#invcard')) {
    unequip(drag.split(':')[1]);
    setDrag(null);
    return;
  }

  if (upgSlot && drag) {
    const parts = drag.split(':');
    if (parts[0] === 'inv') {
      const idx = +parts[1];
      const i = inv[idx];
      if (isUpgradable(i)) {   // slot przyjmuje wędki i haczyki
        if (upgradeItem) inv.push(upgradeItem);
        inv.splice(idx, 1);
        setUpgradeItem(i);
        render();
      }
    } else if (parts[0] === 'eq' && equipPage === 2) {
      // wędka / haczyk z ekwipunku (strona 2) prosto do slotu ulepszania – zamiana miejscami
      const i = eq2[parts[1]];
      if (isUpgradable(i)) {
        if (fishing.active && isRod(i)) say('You cannot remove the rod while fishing!', 'miss');
        else {
          const old = upgradeItem;
          // poprzedni przedmiot ze slotu ulepszania wraca na to miejsce tylko, jeśli pasuje (wędka↔wędka, haczyk↔haczyk); inaczej do plecaka
          if (old && old.sl === i.sl) eq2[parts[1]] = old; else { delete eq2[parts[1]]; if (old) inv.push(old); }
          setUpgradeItem(i);
          render();
        }
      }
    }
    setDrag(null);
    return;
  }

  if (s && drag) {
    const parts = drag.split(':');
    if (parts[0] === 'inv') {
      const idx = +parts[1];
      const i = inv[idx];
      const targetSlot = s.dataset.slot;

      if (i && !i.mat && !i.isScroll && !i.isRecipe && !i.isDesign && !i.isGuide && !i.isFood && !i.isChest && !i.isBanner && !i.isBag) {
        if (equipPage === 2) {
          if (fishing.active && targetSlot === 'weapon') {
            say('You cannot change the rod while fishing!', 'miss');
            setDrag(null);
            return;
          }
          if (i.isFishGear && slotFits(i, targetSlot)) {   // wędka → slot broni, haczyk → slot haczyka, pierścień → ring / ring2
            delete i.fresh;
            swapIn(idx, eq2, i, targetSlot);
          }
        } else {
          if (slotFits(i, targetSlot) && !i.isFishGear) {
            delete i.fresh;
            swapIn(idx, eq1, i, targetSlot);
          }
        }
      }
    }
  }
  setDrag(null);
});

document.addEventListener('click', e => {
  const t = e.target; if (!t.closest) return;
  if (t.closest('[data-a=info]')) { setShowInfo(!showInfo); render(); return; }
  if (t.closest('#dunlore')) { if (loreAnim) loreAnim.t0 = -1e9; loreTick(); return; }   // klik w pojawiający się opis lochu – pokaż cały od razu

  const btn = t.closest('#nav button');
  if (btn && !busy) {
    const targetView = btn.dataset.v;
    if (fishing.active && targetView === 'exp') return;
    const changed = view !== targetView;   // do animacji zmiany zakładki (niżej)
    setView(targetView);
    setEloc(null); setEsel(-1); setDloc(null);
    if (targetView === 'craft') __set_craftTab('eq');   // wejście w Crafting = zakładka Gear
    // automatyczna zmiana setu ekwipunku
    if (targetView === 'fish') setEquipPage(2);
    else if (targetView === 'exp') setEquipPage(1);
    render();
    // ZMIANA ZAKŁADKI (makieta 2A): nowa zakładka wchodzi z przezroczystości i unosi się o 10 px (180 ms); ponowne kliknięcie tej samej – bez animacji
    if (changed) { const v = $('v-' + targetView); if (v && v.offsetParent) v.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 180, easing: 'ease-out' }); }
    return;
  }

  // wybór ryby do łowienia (zablokowane placeholdery nie mają data-fish)
  // zakładki Wytwarzania
  const ct = t.closest('[data-ctab]');
  if (ct) { __set_craftTab(ct.dataset.ctab); __set_craftQty(1); render(); return; }
  // Crafting: wybór przepisu z listy i licznik ilości (− / + / Max)
  const cs = t.closest('[data-crsel]');
  if (cs) { if (craftSel[craftTab] !== cs.dataset.crsel) __set_craftQty(1); craftSel[craftTab] = cs.dataset.crsel; render(); return; }
  const cq = t.closest('[data-crq]');
  if (cq && !cq.disabled) { __set_craftQty(cq.dataset.crq === 'max' ? 999 : craftQty + +cq.dataset.crq); render(); return; }

  // wybór aktu w bocznym menu Wyprawy
  const ac = t.closest('[data-act]');
  if (ac && !busy && !fishing.active) { const k = +ac.dataset.act, go = () => { setEact(k); setEloc(null); setEsel(-1); render(); };
    if (actSwap) return; const lc = document.querySelector('#loccards .lcards'), old = [...document.querySelectorAll('#loccards .lstep')].findIndex(x => x.classList.contains('on'));
    if (!lc || !lc.offsetParent || old < 0) { go(); return; }
    actSwap = true; const dir = k > old ? 1 : -1; clipBox(lc.parentElement, true);
    lc.animate([{ translate: '0 0', opacity: 1 }, { translate: `${-dir * 300}px 0`, opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}).then(() => {
      actSwap = false; go(); const n = document.querySelector('#loccards .lcards'); if (!n) return; clipBox(n.parentElement, true);
      n.animate([{ translate: `${dir * 300}px 0`, opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1.1)' }).finished.catch(() => {}).then(() => clipBox(n.parentElement, false)); });
    return; }

  const sc = t.closest('[data-story-claim]'); if (sc && !sc.disabled) {   // FABUŁA: Claim – quest zaliczony, nagroda, następny (licznik od zera)
    const r = sc.getBoundingClientRect(); floatText('<span style="color:#ffd36b">Quest complete!</span>', r.left + r.width / 2, r.top, false, 900);
    const first = me.story.i === 0, q = STORY[me.story.i]; if (first) me.tutClaim = 2; me.story.i++; me.story.c = 0;
    const nq = STORY[me.story.i]; delete me.story.f0; if (nq && nq.k === 'fish') me.story.f0 = pediaCount(nq.fish);   // quest z łowieniem liczy ryby od teraz
    if (q && q.give === 'rodDesign') { const it = makeDesign('rod'); it.fresh = 1; inv.push(it); fishing.rodDesignGot = true; if (!me.tutCraft) me.tutCraft = 1; say('Quest reward: ' + it.name + ' added to your Backpack'); }   // quest 5: projekt wędki do plecaka
    if (q && q.bag) say(`Quest reward: <b class="t${BAGS[q.bag].r}">${BAGS[q.bag].name}</b> added to your Backpack`, 'crit');   // torbę wkłada storySlots (quests.js) przy render()
    if (q && q.mats) q.mats.forEach(([k, n]) => { for (let j = 0; j < n; j++) giveMatQuiet(k); say(`Quest reward: ${n} ${MATS[k].name}${n > 1 ? 's' : ''}`); });   // Upgrade Tokeny / Dungeon Tickets do plecaka
    let nav = null;
    if (q && q.unl) {   // odblokowanie mechaniki + okienko „X unlocked!” + samouczek (fishing_bonus.js / fishing_fx.js)
      me.unl = me.unl || {}; me.unl[q.unl] = 1;
      nav = { abil: 'abil', upg: 'upg', quests: 'art', tackle: 'fish', cook: 'cook', best: 'best' }[q.unl];   // Tackle Upgrade jest w Fishing (ikona w rzędzie zakładek)
      if (q.unl !== 'quests') me.unlPop = { t: q.un, v: nav, ic: q.unIc };   // unIc = własna ikona okienka (Fight Speed)   // Quests + Artifacts mają własne okienko (render.js, questMsgClosed)
      if (q.unl === 'abil' && !me.tutAb) me.tutAb = 1;
      if (q.unl === 'best' && !me.tutBest) me.tutBest = 1;   // Bestiary – nagroda za „Reach 20 Strength” + samouczek Bestiary
      if (q.unl === 'upg' && !me.tutPas) me.tutPas = 1;
      if (q.unl === 'quests' && !me.tutQs) me.tutQs = 1;
      if (q.unl === 'tackle' && !me.tutRod) me.tutRod = 1;
      if (q.unl === 'cook' && !me.tutCook) me.tutCook = 1;
    }
    render(); if (nav) flashNav(nav); return; }
  const bs = t.closest('[data-bsel]'); if (bs) { bestSel = bs.dataset.bsel; render(); return; }   // BESTIARY: wybór wpisu
  const ba = t.closest('[data-bact]'); if (ba) { bestAct = +ba.dataset.bact; bestSel = null; render(); return; }   // BESTIARY: zmiana aktu
  const fc = t.closest('[data-fish]');
  if (fc && !fishing.active) { fishing.sel = fc.dataset.fish; render(); return; }

  const b = t.closest('button[data-a]');
  if (b && !busy) {
    const a = b.dataset.a;
    if (a == 'eloc') { if (locOpen(+b.dataset.i)) { setEloc(+b.dataset.i); epick = -1; } }
    else if (a == 'epick') { if (mobOpen(eloc, +b.dataset.i)) epick = +b.dataset.i; }   // podgląd przeciwnika (lista + podgląd)
    else if (a == 'eback') { setEloc(null); setEsel(-1); epick = -1; }
    else if (a == 'fback') { setEsel(-1); endExp(); setLastMob(null); }   // Back w lewym górnym rogu okna walki (wyprawa) → wybór przeciwnika + plecak
    else if (a == 'esel') { if (mobOpen(eloc, +b.dataset.i)) { setEsel(+b.dataset.i); endExp(); setLastMob(null); } }   // zablokowany (niepokonany poprzedni) – nie da się wybrać
    else if (a == 'dloc' && !dunFade && b.closest('.card')) { dunFade = true; const card = b.closest('.card'); fadeBlack(card, 150, true).then(() => { dunFade = false; dunOpen(+b.dataset.i || 0); render(); fadeBlack(card, 200, false); }); return; }   // WEJŚCIE DO LOCHU (makieta 3A): zaciemnienie 150 ms → panel lochu wyłania się z czerni 200 ms
    else if (a == 'dloc') { if (!dunFade) dunOpen(+b.dataset.i || 0); }
    else if (a == 'dsel') {   // każdy: podgląd dropów; walka z każdym pokonanym i kolejnym niepokonanym
      const n = +b.dataset.i, old = Math.min(dview, curDun().mobs.length - 1), pick = () => { __set_dview(n); __set_dsel(n <= dunProg() && !fishing.active ? n : -1); };
      if (n !== old) { if (!dunSwap) { dunSwap = true; const dir = n > old ? 1 : -1; dunSlideOut(dir).then(() => { dunSwap = false; pick(); render(); dunSlideIn(dir); }); } return; }   // ZMIANA PRZECIWNIKA (1A): stary wyjeżdża, potem nowy wjeżdża
      pick();
    }
    else if (a == 'dback') { const wasRaid = curDun().raid; setDloc(null); __set_dsel(-1); __set_dfight(false); if (wasRaid) setView('raid'); }   // z raidu wraca do zakładki Raids
    else if (a == 'rloc') { const d = +b.dataset.i; if (dunLvlOk(d)) { setView('dun'); setDloc(d); __set_dfight(false); const pr = dProgOf(d), n = DUNS[d].mobs.length; __set_dsel(pr < n && !fishing.active ? pr : -1); __set_dview(Math.min(pr, n - 1)); } }   // RAIDS: otwarcie raidu
    else if (a == 'dfight') {   // Fight pod Special drops: karta lochu zamienia się w walkę i walka startuje od razu
      if (dsel >= 0 && dsel === Math.min(dview, curDun().mobs.length - 1) && dunTix() > 0 && !fishing.active) { tixFrom = tixSrc(b); __set_dfight(true); render(); setTimeout(() => $('go').onclick(), 0); return; }
    }
    else if (a == 'dfback') {   // Back z walki → z powrotem lista przeciwników i dropy
      __set_dfight(false); dunRes = null;
      __set_dJustBeat(false);   // po pokonaniu zostaje wybrany TEN SAM przeciwnik – na następnego gracz klika sam
    }
    render(); return;
  }

  const pl = t.plus || t.closest('.plus');
  if (pl) { const k = pl.dataset.k, v0 = me[k]; buy(k); if (me[k] > v0) setTimeout(() => statFx(k), 0); return; }   // po innych handlerach kliknięcia, które jeszcze przerysowują panel

  const c = t.closest('.cell[data-n]');
  if (c) { return sellMode ? sellAsk(+c.dataset.n) : equip(+c.dataset.n); }

  const s = t.closest('.slot[data-it]');
  if (s) { unequip(s.dataset.slot); }
});

$('sellbtn').onclick = () => { setSellMode(!sellMode); render(); };
// LOG WALKI: domyślnie ukryty; przycisk pod przeciwnikiem (po prawej) pokazuje / chowa go (wybór zapamiętany do końca sesji)
// (przycisk „Show battle log” usunięty – log walki jest nadal zapisywany w ukrytym #log, ale nie da się go już otworzyć)

// reset skilli: zwraca wszystkie skill pointy wydane w drzewku i cofa wszystkie węzły (łącznie z "Surprise Attack")
$('skillreset').onclick = () => {
  const refund = skillRefund();
  if (busy || !refund) return;
  me.sp += refund; __set_spDot(true);
  upgTree.centerHp = 0;
  for (const k in upgTree.nodes) delete upgTree.nodes[k];
  say(`Skills reset. Refunded <b>${refund}</b> skill point${refund === 1 ? '' : 's'}.`, 'crit');
  render();
};

// POTWIERDZENIE W GRZE zamiast natywnego confirm(): w Electronie (Windows) systemowe okno zabiera fokus klawiatury
// i po nim nie da się pisać w polach gry (np. imię postaci po New game), dopóki nie zrobi się Alt+Tab
function gameConfirm(msg, okTx = 'OK', onOk) {
  const ov = document.createElement('div'); ov.id = 'gcf-ov';
  ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#000b;display:flex;align-items:center;justify-content:center';
  ov.innerHTML = `<div class="off-box" style="max-width:420px;text-align:center"><div style="line-height:20px">${msg}</div>`
    + `<div style="display:flex;gap:12px;justify-content:center;margin-top:18px"><button data-gc="0">Cancel</button>`
    + `<button data-gc="1" style="background:var(--act);color:var(--acttx);border:2px solid #000;box-shadow:inset 0 2px 0 var(--acthi),inset 0 -4px 0 var(--actlo)">${okTx}</button></div></div>`;
  const close = ok => { ov.remove(); document.removeEventListener('keydown', key, true); if (ok) onOk(); };
  const key = e => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); close(e.key === 'Enter'); } };   // Enter = potwierdź, Esc = anuluj
  ov.onclick = e => { const b = e.target.closest('[data-gc]'); if (b) close(b.dataset.gc === '1'); else if (e.target === ov) close(false); };
  document.addEventListener('keydown', key, true); document.body.appendChild(ov); ov.querySelector('[data-gc="1"]').focus();
}
// SPRZEDAŻ RZADKICH PRZEDMIOTÓW: unikaty, ekwipunek z przepisów (Crafting → Gear / Fishing), sprzęt wędkarski z jednorazowych dropów, wędki, haczyki i torby
// pytają o potwierdzenie (gameConfirm). Przedmioty z lochów (FIXED_ITEMS z grafiką w dungeon/) dropią wielokrotnie – sprzedają się od razu.
const sellKeep = i => !!(i && (i.unique || i.isBag || i.isFishGear || (i.fixed && FIXED_ITEMS[i.fixed] && !String(FIXED_ITEMS[i.fixed].img || '').startsWith('dungeon/'))));
function sellAsk(n, from) {
  const i = inv[n]; if (!i || i.noSell) return;
  if (!sellKeep(i)) return sell(n, from);
  gameConfirm(`Sell <b class="t${i.r}" style="display:inline">${i.name}</b> for ${goldIco(16)} ${price(i)}?<br><span style="color:var(--mut)">This item drops only once or is crafted.</span>`, 'Sell',
    () => { const k = inv.indexOf(i); if (k >= 0) sell(k, from); });   // indeks na nowo – plecak mógł się zmienić, gdy okno było otwarte
}
// Przycisk DEV: przełącza tryb i restartuje grę od zera (WYŁ = pusto, WŁ = wszystkie materiały itd.)
const devBtn = $('devbtn');
if (devBtn) {
  devBtn.textContent = DEV ? 'DEV: ON' : 'DEV: OFF';
  devBtn.classList.toggle('on', DEV);
  devBtn.onclick = () => {
    const msg = DEV
      ? 'Turn DEV mode off? You will go back to your normal game. DEV and normal games are saved separately.'
      : 'Turn DEV mode on? You will switch to the DEV game (999 of every material, 100,000 gold, etc.). DEV and normal games are saved separately.';
    gameConfirm(msg, DEV ? 'Turn off' : 'Turn on', () => { try { localStorage.setItem('arena_dev', DEV ? '0' : '1'); } catch (e) {} location.reload(); });
  };
}
export { againMain, debuffPop, eskPop, toLands, renderBest, AUTO_SPEED, FIGHT_SLOW, FIGHT_TAKT, boltFx, card, cdiff, cmpCard, cmpEq, cmpGear, cmpLeft, deadMob, deliverLoot, devBtn, dmgPop, dragPageSwitch, dunRes, endExp, epick, expRes, fightOn, fightTempo, fireFx, flyLoot, fxMs, gameConfirm, healFx, heroIco, isBetter, killFx, mobIco, mobImg, mobPick, moveVal, placeTip, placeTip2, popStack, refreshTip, seriesRun, seriesTot, shiftDown, skipFight, statSum, tip2, tipEl, updateTip };
