// Artifacts (Upgrade Token), questy, Battle Series, loch – powtarzanie
import { ABILS, dsel, myAb, ultOf } from './abilities.js';
import { $, ASSETS_DIR, BANNER, INV_START, makeBag, markBag, LAY_NEW, UNLOCK, curDun, dKey, dunProg, giveMatQuiet, goldIco, mobOpen, uiIco } from './core.js';
import { MAX_LVL, __set_spDot, matIco, placeQuestSide, spDot, xpNeed } from './items.js';
import { render, say } from './render.js';
import { busy, dloc, eloc, eq1, eq2, esel, fishing, inv, me, upgTree, upgradeItem, view } from '../state.js';
import { pediaCount } from './fishing_fx.js';
import { gearLevel, isRod } from '../fishing.js';
import { STORY, ALL_LOCS, DEV, FISH, FIXED_ITEMS, I, MATS, TOKEN_UPG, devFlag } from '../data.js';
import { saveGame } from '../save.js';
// ===== ULEPSZENIA ZA UPGRADE TOKEN (zakładka Artifacts) =====
// 5 kafelków w rzędzie: nazwa, poziom, efekt teraz → po ulepszeniu, przycisk z kosztem (liczba + ikona Upgrade Token). Kupno zabiera tokeny z plecaka.
// Zapis: me.tup = { plunder, lore, bounty, couriers, medic: poziom }. Efekty:
//   Plunder +5% złota z wypraw / poz., Battle Lore +5% XP z wypraw / poz., Bounty Board +1 quest w puli / poz.,
//   Swift Couriers −3 min odnowienia questów / poz., Dungeon Explorer −10% przerwy po walce w lochu / poz.
const tupLvl = k => (me.tup && me.tup[k]) || 0;
const tupVal = k => { const u = TOKEN_UPG.find(x => x.k === k); return u ? u.per * tupLvl(k) : 0; };   // suma efektu (np. 15 = +15%)
const artTokens = () => (inv.find(x => x.mat && x.sl === 'upgrade_token') || {}).qty || 0;
const tupFmt = (u, l) => `${u.sign}${u.per * l}${u.unit}`;
function renderArt() {
  const body = $('body-art'); if (!body) return;
  const tok = artTokens();
  // u.gold = ulepszenie za złoto (Battle Series), inaczej koszt w Upgrade Token; u.fmt = własny zapis efektu (np. x2)
  const fx = (u, l) => u.fmt ? u.fmt(l) : l ? tupFmt(u, l) : '0' + u.unit;
  const tiles = TOKEN_UPG.map(u => { const l = tupLvl(u.k), mx = l >= u.max, c = mx ? 0 : (u.gold || u.cost)[l], can = u.gold ? window.G_GLOBAL >= c : tok >= c;
    return `<div class="tupc${mx ? ' max' : ''}"><div class="tupico"><img src="${ASSETS_DIR}/${u.img}" alt="" onerror="this.remove()"></div><b class="tupn">${u.n}</b><span class="tupl">${l} / ${u.max}</span>`
      + `<div class="tupd">${u.d}</div><div class="tupe">${fx(u, l)}${mx ? '' : ` <span>→</span> <em>${fx(u, l + 1)}</em>`}</div>`
      + `<button class="bkac tupbtn" onclick="window.tupBuy('${u.k}')"${mx || !can || busy ? ' disabled' : ''}${u.gold && !mx && !can && !busy ? ' data-nogold' : ''}>${mx ? 'MAX' : u.gold ? c.toLocaleString('en-US') + goldIco(18) : c + matIco('upgrade_token', 32, 24)}</button></div>`; }).join('');
  body.innerHTML = `<div class="tuptok">${matIco('upgrade_token', 32, 24)}<b>${tok}</b> Upgrade Tokens</div><div class="tuprow">${tiles}</div>`;
}
// kupno poziomu: zabiera koszt w Upgrade Token (albo w złocie – Battle Series); Bounty Board od razu dokłada quest do puli, Swift Couriers skraca obecny licznik
window.tupBuy = k => {
  const u = TOKEN_UPG.find(x => x.k === k); if (!u || busy) return;
  const l = tupLvl(k); if (l >= u.max) return;
  if (u.gold) { const c = u.gold[l]; if (window.G_GLOBAL < c) return; window.G_GLOBAL -= c; }
  else { const c = u.cost[l], ti = inv.findIndex(x => x.mat && x.sl === 'upgrade_token');
    if (ti < 0 || inv[ti].qty < c) return;
    if ((inv[ti].qty -= c) <= 0) inv.splice(ti, 1); }
  me.tup = me.tup || {}; me.tup[k] = l + 1;
  if (k === 'bounty' && me.quests && me.quests.list) addQuest();
  if (k === 'couriers' && me.quests && me.quests.t) me.quests.t -= u.per * 60e3;
  say(`<b>${u.n}</b> upgraded to level ${l + 1}`);
  saveGame(); render(); tupFx(TOKEN_UPG.indexOf(u));
};
// KUPNO ULEPSZENIA (makieta 1B): kafelek podskakuje, przechodzi po nim pas światła, poziom „x / y” i licznik tokenów mrugają (×1,3, jaśniej)
function tupFx(k) {
  const t = document.querySelectorAll('#body-art .tupc')[k]; if (!t || !t.offsetParent) return;
  t.animate([{ translate: '0 0' }, { translate: '0 -10px', offset: .35 }, { translate: '0 0', offset: .75 }, { translate: '0 -2px' }, { translate: '0 0' }], { duration: 360, easing: 'ease-out' });
  t.style.position = 'relative'; t.style.overflow = 'hidden';
  const sh = document.createElement('div'); sh.style.cssText = 'position:absolute;top:-20px;bottom:-20px;left:-80px;width:50px;background:linear-gradient(90deg,#fff0,#fff6,#fff0);transform:skewX(-20deg);pointer-events:none'; t.appendChild(sh);
  sh.animate([{ left: '-80px' }, { left: t.offsetWidth + 40 + 'px' }], { duration: 450, delay: 120, easing: 'ease-in-out', fill: 'backwards' }).finished.then(() => { sh.remove(); t.style.position = t.style.overflow = ''; });
  const pop = el => { if (!el) return; el.style.display = 'inline-block'; el.animate([{ scale: 1, filter: 'brightness(1)' }, { scale: 1.3, filter: 'brightness(1.6)', offset: .3 }, { scale: 1, filter: 'brightness(1)' }], { duration: 500, easing: 'ease-out' }); };
  pop(t.querySelector('.tupl')); pop(document.querySelector('#body-art .tuptok b'));
}
// BATTLE SERIES: wybrana liczba walk z rzędu (me.series = 2 / 3 / 4; brak = 1), maks. = poziom (me.tup.series, z War Banner) + 1
const seriesMax = () => DEV ? BANNER.max + 1 : tupLvl('series') + 1;   // DEV: Battle Series od razu pełna (2x / 3x / 4x), bez War Banner
const seriesN = () => Math.max(1, Math.min(me.series || 1, seriesMax()));
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ser]'); if (!b || busy) return;
  const n = +b.dataset.ser; me.series = seriesN() === n ? 1 : n; saveGame(); render(); });   // klik w zaznaczony = wyłączenie (1 walka)
delete me.arts; delete me.artSlots;   // stary zapis: dane usuniętych artefaktów

// ===== QUESTY =====
// Co 30 min można wylosować nową pulę: 3 losowe z 6 rodzajów. Po upływie czasu w nagłówku pojawia się przycisk Reset –
// nowe questy dopiero po jego kliknięciu (do tego czasu stare dalej się liczą). Questów się NIE aktywuje – wszystkie 3 liczą się od razu, równolegle.
// Nagroda: dokładnie 1 Upgrade Token (materiał, na razie bez zastosowania) – od razu do plecaka, gdy licznik dojdzie do celu.
// Bez złota, XP i przedmiotów. Liczą się prawdziwe walki (wyprawa i loch, bez symulacji szans) oraz łowienie.
// Reset kasuje nieukończone questy (postęp przepada). Ultimate: tylko gdy gracz ma wytrenowany Ultimate.
const QUEST_LVL = 5;   // dawny próg questów (5 poziom) – dziś questy odblokowuje quest 6 fabuły (Defeat Bear) (unl('quests')); zostaje tylko dla zgodności importów
// ODBLOKOWANIA Z FABUŁY (STORY, pole unl): abil = Abilities, upg = Passives, quests = Quests + Artifacts, tackle = Tackle Upgrade. cook = Cooking – z pierwszego przepisu z ryby.
// Mechanika jest dostępna, gdy quest, który ją odblokowuje, został zaliczony (Claim), albo gdy me.unl[k] ustawiła migracja starego zapisu. DEV „odblokuj wszystko” – zawsze.
// Wyjątek: Cooking (cook) NIE jest nagrodą fabuły – odblokowuje go pierwszy przepis z ryby (render.js, cookUnlock), więc tylko me.unl.cook albo DEV.
const unl = k => { if (k === 'cook') return UNLOCK() || !!(me.unl && me.unl.cook); const i = STORY.findIndex(q => q.unl === k); return UNLOCK() || i < 0 || ((me.story && me.story.i) || 0) > i || !!(me.unl && me.unl[k]); };
// MIGRACJA (jednorazowo na zapis, me.unlV): stara postać ma od razu to, czego już używała – wytrenowana umiejętność, punkt w drzewku Passives,
// questy dzienne, ulepszona wędka albo 15+ złowionych Crucian Carp, przepis (nauczony, w plecaku albo już wylosowany).
function unlInit() {
  if (me.unlV) return; me.unlV = 1; const u = me.unl = me.unl || {};
  if (me.abils && Object.keys(me.abils).length) u.abil = 1;
  if (upgTree.centerHp > 0 || Object.keys(upgTree.nodes || {}).length) u.upg = 1;
  if (me.quests) u.quests = 1;
  if ([...inv, ...Object.values(eq1), ...Object.values(eq2), upgradeItem].some(i => i && isRod(i) && gearLevel(i) >= 1) || pediaCount('fish_carp') >= 15) u.tackle = 1;
  if ((fishing.recipes && Object.keys(fishing.recipes).length) || fishing.recipeCarp || inv.some(i => i && i.isRecipe)) u.cook = 1;
}
// TORBY ZA STORY QUESTY (STORY.bag – questy 2, 4, 10: Small Pouch, Traveler Bag, Adventurer Bag): każdy quest tylko raz (me.slotQ[nr questu]).
// Wołane przy każdym render() – działa po Claim, dla starych zapisów (questy już zaliczone) i po przeskoku w Panelu.
// Stary zapis, który dostał już za quest dawne +2 miejsca (me.slotQ[j]), torby nie dostaje.
const storySlots = () => { const si = (me.story && me.story.i) || 0;
  STORY.forEach((q, j) => { if (!q.bag || si <= j || (me.slotQ && me.slotQ[j])) return; me.slotQ = me.slotQ || {}; me.slotQ[j] = 1;
    markBag(q.bag); const it = makeBag(q.bag); it.fresh = 1; inv.push(it); }); };
// liczba questów w puli (3 + Bounty Board) i czas do nowej puli (30 min − Swift Couriers)
const questN = () => 3 + tupVal('bounty');
const questReset = () => (30 - tupVal('couriers')) * 60e3;
const QUEST_KINDS = {
  safe: { r: [5, 7], t: n => `Win ${n} fights without dropping below 50% health` },
  crit: { r: [17, 27], t: n => `Land ${n} critical hits` },
  fast: { r: [6, 8], t: n => `Win ${n} fights in 4 turns or less` },
  ult: { r: [7, 10], t: n => `Use your Ultimate ${n} times`, ok: () => !!ultOf() },
  fish: { r: [20, 40], t: (n, q) => `Catch ${n}× ${MATS[q.fish] ? MATS[q.fish].name : 'fish'}` },   // ryba: tylko złowiona już choć raz (nic → Crucian Carp)
  atk: { r: [30, 50], t: n => `Use basic Attack ${n} times` },
  // seria wygranych: przegrana zeruje postęp (questLost)
  streak: { r: [8, 12], t: n => `Win ${n} fights in a row` },
  // 3 krytyki w jednej walce – liczy się raz na walkę (przy trzecim krytyku)
  crit3: { r: [2, 3], t: n => `Land 3 critical hits in one fight, ${n} times` },
  // obrażenia: cel = losowo 40–60 × poziom gracza w chwili losowania (lvl: 1)
  dmg: { r: [40, 60], lvl: 1, t: n => `Deal ${n} damage` },
  // umiejętności (wszystko poza zwykłym atakiem, także buffy i Ultimate) i wydany Rage – tylko gdy gracz ma jakąś umiejętność
  abil: { r: [25, 40], t: n => `Use abilities ${n} times`, ok: () => hasAbil() },
  rage: { r: [300, 500], t: n => `Spend ${n} Rage`, ok: () => hasAbil() },
};
const hasAbil = () => Object.keys(ABILS).some(id => myAb(id) && me.abils && me.abils[id]);
function genQuests() {
  const kinds = Object.keys(QUEST_KINDS).filter(k => !QUEST_KINDS[k].ok || QUEST_KINDS[k].ok());
  for (let i = kinds.length - 1; i > 0; i--) { const j = I(0, i); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  const caught = FISH.filter(f => fishing.caught && fishing.caught[f.id]).map(f => f.id);
  me.quests = { v: 2, t: Date.now() + questReset(), list: kinds.slice(0, questN()).map(k => newQuest(k, caught)) };
}
function newQuest(k, caught) {
  const q = { k, need: I(...QUEST_KINDS[k].r) * (QUEST_KINDS[k].lvl ? me.lvl : 1), got: 0 };
  if (k === 'fish') q.fish = caught.length ? caught[I(0, caught.length - 1)] : 'fish_carp';
  return q;
}
// Bounty Board: dodatkowy quest od razu po kupnie (rodzaj, którego nie ma jeszcze w puli)
function addQuest() {
  const have = me.quests.list.map(q => q.k), caught = FISH.filter(f => fishing.caught && fishing.caught[f.id]).map(f => f.id);
  const free = Object.keys(QUEST_KINDS).filter(k => !have.includes(k) && (!QUEST_KINDS[k].ok || QUEST_KINDS[k].ok()));
  if (free.length) me.quests.list.push(newQuest(free[I(0, free.length - 1)], caught));
}
function ensureQuests() { if (!me.quests || me.quests.v !== 2 || !me.quests.list) genQuests(); me.quests.list.forEach(q => { if (q.got >= q.need && q.col == null) q.col = 1; }); }   // stary zapis: ukończone questy miały nagrodę od razu (col = 1)   // v: 2 – stary zapis (Kill X×) → nowa pula; po czasie NIE losuje sama (przycisk Reset)
// RESET: dostępny dopiero po upływie 30 min (nie w trakcie walki) – nowa pula 3 questów
window.resetQuests = () => { if (busy || !me.quests || Date.now() < me.quests.t) return; me.quests.list.forEach(questCollectOne); genQuests(); render(); };   // nieodebrane nagrody trafiają do plecaka przed nową pulą
// nagłówek panelu: licznik do resetu albo (po czasie) czerwony przycisk NEW QUESTS (jak Collect / Auto)
const questHead = () => Date.now() >= me.quests.t ? `<button class="qreset" onclick="window.resetQuests()" title="Reset quests – draw ${questN()} new quests">New quests</button>` : fmtCd(me.quests.t - Date.now());
// XP z nagrody (poza walką też): awanse jak po walce (+1 do statystyk, +1 skill point)
function addXp(x) {
  if (me.lvl >= MAX_LVL) return 0;
  me.xp += x;
  while (me.lvl < MAX_LVL && me.xp >= xpNeed(me.lvl)) { me.xp -= xpNeed(me.lvl); me.lvl++; me.str += 1; me.dex += 1; me.con += 1; me.sp++; __set_spDot(true); say(`<b>Level up: ${me.lvl}!</b> +1 skill point`, 'crit'); }
  return x;
}
// postęp questów: k = rodzaj, n = ile, fish = id ryby (quest łowienia liczy tylko swoją rybę); cel osiągnięty → +1 Upgrade Token od razu
// po upływie czasu (przed kliknięciem Reset) questy dalej się liczą
// UKOŃCZONY QUEST (makieta 4A): ramka wiersza dwa razy błyska na złoto (700 ms), przycisk Collect wyskakuje z odbiciem (320 ms).
// qFlash: quest → czas startu błysku (null = jeszcze niewidoczny, np. zamknięty panel – błyśnie przy pierwszym pokazaniu).
// Panel jest przebudowywany przy render(), więc animacja wznawia się od miejsca, w którym była (currentTime), zamiast startować od nowa.
const qFlash = new Map();
function questFlash(left) {
  if (!qFlash.size) return; const rows = $('body-quest-side').querySelectorAll('.qrow'), now = performance.now();
  left.forEach((q, i) => { if (!qFlash.has(q)) return; const row = rows[i]; if (!row || !row.offsetParent) return;
    const t0 = qFlash.get(q) ?? now, el = now - t0; qFlash.set(q, t0); if (el >= 700) { qFlash.delete(q); return; }
    const off = { borderColor: 'var(--bd)', boxShadow: 'none' }, on = { borderColor: '#ffe680', boxShadow: '0 0 14px #f2c200aa' }, end = { borderColor: '#f2c200', boxShadow: 'inset 0 0 0 1px #f2c20066' };   // end = wygląd ukończonego (.qdone)
    row.animate([off, on, off, on, end], { duration: 700 }).currentTime = el;
    const b = row.querySelector('.qcol'); if (b && el < 320) b.animate([{ scale: .4, opacity: 0 }, { scale: 1.2, opacity: 1, offset: .6 }, { scale: 1 }], { duration: 320, easing: 'ease-out' }).currentTime = el; });
}
addEventListener('arena:questsopen', () => { if (qFlash.size && me.quests) questFlash(questsLeft()); });   // okno Quests (układ New) właśnie otwarte
function questEv(k, n = 1, fish) {
  const Q = me.quests; if (!unl('quests') || !Q || Q.v !== 2) return;
  let ch = false;
  for (const q of Q.list) {
    if (q.k !== k || q.got >= q.need || (k === 'fish' && q.fish !== fish)) continue;
    q.got = Math.min(q.need, q.got + n); ch = true;
    if (q.got >= q.need) { q.col = 0; qFlash.set(q, null); say(`<b>Quest complete!</b> ${QUEST_KINDS[k].t(q.need, q)} – collect your <b class="t${MATS.upgrade_token.r}">${MATS.upgrade_token.name}</b> in the Quests panel`, 'crit'); }   // nagroda czeka na przycisk Collect
  }
  if (ch) renderQuestSide();
}
// przegrana walka: quest „Win N fights in a row” wraca do zera (ukończony zostaje)
function questLost() { const Q = me.quests; if (!Q || Q.v !== 2) return; let ch = false; for (const q of Q.list) if (q.k === 'streak' && q.got < q.need && q.got) { q.got = 0; ch = true; } if (ch) renderQuestSide(); }
function renderQuestSide() {
  const side = $('quest-side'); if (!side) return;
  side.hidden = (!LAY_NEW && view !== 'exp') || !unl('quests'); if (side.hidden) return;   // po questcie 6 fabuły (unl); w układzie New na każdej zakładce (panel Quests po lewej)
  ensureQuests();
  placeQuestSide();
  const Q = me.quests, cd = side.querySelector('[data-questcd]'), left = questsLeft();
  if (cd) cd.innerHTML = left.length ? questHead() : '';   // wszystko zrobione – licznik / Reroll tylko w okienku niżej
  // wiersz: opis, pasek postępu, licznik; po prawej nagroda (Upgrade Token, dymek jak materiał). Ukończone questy znikają od razu.
  const rows = left.map(q => {
    const K = QUEST_KINDS[q.k];
    const done = q.got >= q.need, i = me.quests.list.indexOf(q);
    return `<div class="qrow${done ? ' qdone' : ''}"><div class="qtx"><b>${K.t(q.need, q)}</b><div class="qbar"><i style="width:${q.got / q.need * 100}%"></i></div>${done ? `<button class="bkac qcol" onclick="window.questCollect(${i})">Collect</button>` : `<small>${q.got}/${q.need}</small>`}</div>`
      + `<div class="qic" data-it="mat:upgrade_token">${matIco('upgrade_token', 32, 24)}</div></div>`;   // ukończony: Collect pod paskiem (zamiast licznika)
  }).join('');
  // brak questów do zrobienia: lekko wyszarzone okienko z samym przyciskiem Reroll (aktywny dopiero po upływie czasu, wcześniej odlicza)
  $('body-quest-side').innerHTML = rows || `<div class="qempty"><small>All quests completed</small>${qRerollBtn()}</div>`;
  questFlash(left);
  questDock();
}
// PRZYCISK QUESTS (układ New, pasek na dole prawej kolumny): złota plakietka z liczbą questów do odebrania (Collect),
// zielona plakietka ze strzałką, gdy można wylosować nowe questy (New quests); przy którejkolwiek ikona tokena pulsuje (.qpulse).
// Wołane z renderQuestSide i co sekundę (panel.js) – reset staje się dostępny z upływem czasu, bez render().
const RESET_SVG = '<svg viewBox="0 0 8 7" width="16" height="14" shape-rendering="crispEdges"><path fill="#fff" d="M2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM6 0h1v1h-1zM1 1h1v1h-1zM5 1h1v1h-1zM6 1h1v1h-1zM0 2h1v1h-1zM4 2h1v1h-1zM5 2h1v1h-1zM6 2h1v1h-1zM0 3h1v1h-1zM0 4h1v1h-1zM7 4h1v1h-1zM1 5h1v1h-1zM6 5h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1z"/></svg>';   // strzałka w kółko, pixel art 8×8 ×2
function questDock() {
  const b = LAY_NEW && $('lpq'); if (!b) return;
  const on = unl('quests') && me.quests && me.quests.v === 2 && me.quests.list;
  const n = on ? questsLeft().filter(q => q.got >= q.need).length : 0, rs = on && Date.now() >= me.quests.t;
  const i = b.querySelector('i'); if (i && i.textContent !== (n ? String(n) : '')) i.textContent = n ? String(n) : '';
  b.classList.toggle('dot', n > 0);
  let u = b.querySelector('u.qrs'); if (rs && !u) { b.insertAdjacentHTML('beforeend', `<u class="qrs">${RESET_SVG}</u>`); } else if (!rs && u) u.remove();
  b.classList.toggle('qpulse', n > 0 || !!rs);
  b.title = [n ? `${n} ${n === 1 ? 'quest' : 'quests'} done – Collect` : '', rs ? 'New quests ready' : ''].filter(Boolean).join(' · ') || 'Quests';
}
// questy do pokazania: nieukończone + ukończone, ale nieodebrane (przycisk Collect); odebrane znikają
const questsLeft = () => me.quests.list.filter(q => QUEST_KINDS[q.k] && (q.got < q.need || q.col === 0));
// COLLECT: odebranie nagrody za ukończony quest – 1 Upgrade Token do plecaka
const questCollectOne = q => { if (!q || q.got < q.need || q.col !== 0) return false; q.col = 1; giveMatQuiet('upgrade_token'); say(`+1 <b class="t${MATS.upgrade_token.r}">${MATS.upgrade_token.name}</b>`, 'crit'); return true; };
window.questCollect = i => { if (me.quests && questCollectOne(me.quests.list[i])) { saveGame(); render(); } };
const qRerollBtn = () => { const rdy = Date.now() >= me.quests.t;
  return `<button class="qreroll" onclick="window.resetQuests()"${rdy ? '' : ' disabled'}><span data-qrr>${rdy ? 'New quests' : fmtCd(me.quests.t - Date.now())}</span></button>`; };
// WIERSZ WALKI (układ 2B, wariant T2): po lewej ile masz biletów, po prawej FIGHT z kosztem w przycisku (1 bilet);
// aktywny dla wybranego przeciwnika (pokonanego albo kolejnego niepokonanego), gdy masz bilet. 0 biletów: liczby na czerwono, przycisk nieaktywny.
function dunFightBtn(i) {
  const ok = dsel === i && dsel >= 0, n = dunTix(), T = MATS.dungeon_ticket;
  return `<div class="dfrow"><span class="dwal" data-it="mat:dungeon_ticket">${matIco('dungeon_ticket', 32, 22)}<b${n ? '' : ' class="dno"'}>${n}</b><span>${T.name}s</span></span>`
    + `<button class="dfbtn" data-a="dfight" data-tip="<b>${T.name}</b>1 ticket per fight<br>You have: ${n}"${!ok || !n || busy || fishing.active ? ' disabled' : ''}>Fight! ${matIco('dungeon_ticket', 32, 22)}<span${n ? '' : ' class="dno"'}>1</span></button></div>`;
}
// SPECIAL DROPS jako lista (układ 2B): ikona w ramce rzadkości, nazwa w kolorze rzadkości, szansa; dymek przedmiotu po najechaniu na wiersz
function dunDrops(m, mi) {
  const sd = m.sd || [];
  if (!sd.length) return `<div class="fdrops-lbl">Special drops</div><small style="color:var(--mut)">None</small>`;
  return `<div class="fdrops-lbl">Special drops</div><div class="ddlist">` + sd.map((x, n) => {
    const u = FIXED_ITEMS[x.k], low = u.req && me.lvl < u.req;   // przedmioty z lochów zawsze widoczne (bez „?”)
    const pic = `<img src="${ASSETS_DIR}/${u.img}" alt="" draggable="false" style="width:32px;height:32px;image-rendering:pixelated" onerror="this.outerHTML='<span style=&quot;font-size:22px&quot;>${u.e}</span>'">`;
    return `<div class="ddr" data-it="dsd:${mi}:${n}"><div class="cell r${u.r}${low ? ' noreq' : ''}">${pic}</div><b class="t${u.r}">${u.name}</b><em class="t${u.r}">${x.pct}%</em></div>`;   // bez wymaganego poziomu (widać go w dymku)
  }).join('') + `</div>`;
}   // przeciwnik, którego dropy widać w lewym panelu lochu (można kliknąć każdego)
const curMob = () => view == 'exp' ? (eloc != null && esel >= 0 && mobOpen(eloc, esel) ? ALL_LOCS[eloc].mobs[esel] : null) : view == 'dun' ? (dloc != null && dsel >= 0 && dsel <= dunProg() && dsel < curDun().mobs.length ? curDun().mobs[dsel] : null) : null;
// LOCH – powtarzanie walk: każdy pokonany (i kolejny niepokonany) przeciwnik może być atakowany wielokrotnie.
// Od 2026-11-29 bez przerw (cooldownów): każda walka w lochu kosztuje 1 Dungeon Ticket, zabierany przy STARCIE walki (przegrana też go zużywa).
// Bilet: wspólny dla wszystkich lochów, dropi tylko z przeciwników wypraw od 10 poziomu (items.js, TICKET_DROP).
const DUN_TIX_GIFT = 3;   // bilety na start za wbicie 10 poziomu (render.js, me.tixGift)
const dunTix = () => (inv.find(x => x.mat && x.sl === 'dungeon_ticket') || {}).qty || 0;
const useTicket = () => { const i = inv.findIndex(x => x.mat && x.sl === 'dungeon_ticket'); if (i < 0) return false; if ((inv[i].qty || 1) > 1) inv[i].qty--; else inv.splice(i, 1); return true; };
const fmtCd = ms => { const t = Math.ceil(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };

// NAZWA → GRAFIKA (akt 1): jedna grafika na nazwę z NAMES (data.js)
const NAME_SPRITE = {
  Sword: 'weapon_sword', Axe: 'weapon_axe', Mace: 'weapon_mace',
  Tunic: 'armor_tunic', Chainmail: 'armor_chainmail', Cuirass: 'armor_cuirass',
  'Plate Armor': 'armor_plate', 'Scale Mail': 'armor_scale', Brigandine: 'armor_brigandine',   // akt 2
  'Leather Vest': 'armor_vest', 'Hide Armor': 'armor_hide', 'Studded Leather': 'armor_studded', Tabard: 'armor_tabard', Lamellar: 'armor_lamellar', Breastplate: 'armor_breastplate',   // akt 1 – nowe zbroje (2026-12-08)
  Hood: 'helm_hood', Cap: 'helm_cap', Helmet: 'helm_helmet',
  'Kettle Hat': 'helm_kettle', 'Fur Hat': 'helm_fur', 'Wolf Hood': 'helm_wolf', 'Chain Coif': 'helm_coif', Circlet: 'helm_circlet', 'Nasal Helm': 'helm_nasal', 'Bucket Helm': 'helm_bucket',   // akt 1 – nowe hełmy (2026-12-08)
  'Knight Helm': 'helm_knight', 'Drake Helm': 'helm_drake', 'Shadow Helm': 'helm_shadow',   // akt 2
  Band: 'ring_band', Ring: 'ring_ring', Signet: 'ring_signet',
  Chalice: 'trinket_chalice', 'Stone of Hope': 'trinket_stone', 'Lucky Clover': 'trinket_clover',
  'Leather Boots': 'boots_leather', 'Steel Boots': 'boots_steel', 'Fur Boots': 'boots_fur',
  'Work Boots': 'boots_work', 'Hide Boots': 'boots_hide', 'Studded Boots': 'boots_studded', 'Chain Boots': 'boots_chain', 'Laced Boots': 'boots_laced', 'Hobnail Boots': 'boots_hobnail', 'Iron Greaves': 'boots_greaves',   // akt 1 – nowe buty (2026-12-08)
  'Leather Gloves': 'gloves_leather', 'Steel Gauntlets': 'gloves_steel', 'Fur Mittens': 'gloves_fur',
  'Chain Gloves': 'gloves_chain', 'Hide Gloves': 'gloves_hide', 'Knuckle Gloves': 'gloves_knuckle', 'Riding Gloves': 'gloves_riding', 'Iron Gauntlets': 'gloves_iron',   // akt 1 – nowe rękawice (2026-12-08)
  'Wooden Shield': 'shield_wood', 'Ruby Shield': 'shield_ruby', 'Emerald Shield': 'shield_emerald',
  'Knight Shield': 'shield_knight', 'Drake Shield': 'shield_drake', 'Shadow Shield': 'shield_shadow',   // akt 2
  'Emerald Amulet': 'amulet_emerald', 'Frost Amulet': 'amulet_frost', 'Ruby Amulet': 'amulet_ruby'
};
export { unl, unlInit, storySlots, questDock, DUN_TIX_GIFT, NAME_SPRITE, QUEST_KINDS, QUEST_LVL, addQuest, addXp, artTokens, curMob, dunDrops, dunFightBtn, dunTix, ensureQuests, fmtCd, genQuests, hasAbil, newQuest, qRerollBtn, questCollectOne, questEv, questHead, questLost, questN, questReset, questsLeft, renderArt, useTicket, renderQuestSide, seriesMax, seriesN, tupFmt, tupLvl, tupVal };
