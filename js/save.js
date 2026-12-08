// ZAPIS GRY (localStorage). Osobny zapis dla trybu DEV i dla zwykłej gry, więc przełączanie DEV nie kasuje postępu.
// Zapisywane: postać (me), oba zestawy ekwipunku, plecak, złoto, drzewko skilli, cały stan łowienia (w tym Fishpedia),
// postęp Wyprawy / Lochów, aktywne zwoje i przedmiot w slocie Tackle Upgrade.
// t = czas zapisu – po powrocie do gry liczymy z niego postęp offline (ui.js → processOffline).
import { DEV, FIXED_ITEMS, ALL_LOCS, ACT_START, xpNeedOf, xpNeedOld } from './data.js';
import { ROD_TIERS, HOOK_TIERS } from './fishing.js';
import {
  me, eq1, eq2, inv, up, upgTree, fishing, upgradeItem, locUnlocked, actsUnlocked, dprog, buffStrEnd, buffDexEnd, dunMsgClosed, foodBuff,
  setLocUnlocked, setActsUnlocked, setDprog, setBuffStrEnd, setBuffDexEnd, setUpgradeItem, setDunMsgClosed
} from './state.js';

// SLOTY ZAPISU: 3 osobne postacie (arena_save_1..3, w DEV arena_save_dev_1..3). Wybrany slot trzyma sessionStorage 'arena_slot'
// (ekran startowy → Play → slot → przeładowanie strony; po zamknięciu gry sessionStorage znika, więc start zawsze od menu).
// Bez wybranego slotu gra niczego nie wczytuje i niczego nie zapisuje (pod ekranem startowym jest tylko „pusta” gra).
export const SAVE_SLOTS = 3;
const BASE = DEV ? 'arena_save_dev' : 'arena_save';
export const slotKey = n => `${BASE}_${n}`;
export const SLOT = (() => { try { const n = +sessionStorage.getItem('arena_slot'); return n >= 1 && n <= SAVE_SLOTS ? n : 0; } catch (e) { return 0; } })();
export const SAVE_KEY = SLOT ? slotKey(SLOT) : '';
// MIGRACJA: stary pojedynczy zapis (sprzed slotów) → slot 1
try { const old = localStorage.getItem(BASE); if (old && !localStorage.getItem(slotKey(1))) { localStorage.setItem(slotKey(1), old); localStorage.removeItem(BASE); } } catch (e) {}
// wybór slotu: zapamiętanie w sessionStorage i przeładowanie (gra wczytuje się od nowa z tego slotu)
export function chooseSlot(n) { try { sessionStorage.setItem('arena_slot', String(n)); } catch (e) {} location.reload(); }
export function deleteSlot(n) { try { localStorage.removeItem(slotKey(n)); } catch (e) {} }
// skrót zapisu do karty slotu (bez wczytywania gry): imię, poziom, klasa, akt i lokacja, czas gry, czas ostatniego zapisu; null = pusty slot
export function slotInfo(n) {
  let s = null; try { s = JSON.parse(localStorage.getItem(slotKey(n)) || 'null'); } catch (e) {}
  if (!s || !s.v || !s.me || s.me.clsPick) return null;   // clsPick = postać jeszcze nie utworzona (okno wyboru klasy nie zamknięte)
  const li = Math.max(0, Math.min(s.locUnlocked || 0, ALL_LOCS.length - 1));
  return { name: s.me.name || 'Hero', lvl: s.me.lvl || 1, cls: s.me.cls || 'warrior', t: s.t || 0, played: s.played || 0,
    act: ACT_START.filter(a => a <= li).length, loc: ALL_LOCS[li] ? ALL_LOCS[li].n : '' };
}
// CZAS GRY: liczony tylko, gdy okno gry jest widoczne (co autozapis, maks. 60 s naraz – np. po uśpieniu komputera)
let played = 0, tick = Date.now();
const addPlayed = () => { const now = Date.now(); if (document.visibilityState === 'visible') played += Math.max(0, Math.min(now - tick, 60000)); tick = now; };
const SAVE_VER = 1;
const SAVE_EVERY = 5000;   // autozapis co 5 s (+ przy zamknięciu / zminimalizowaniu karty)

// Stare zapisy: FP sprzętu rybackiego przeliczane z AKTUALNYCH tabel (po zmianach balansu przedmioty w zapisie mają stare FP).
// fixed → FIXED_ITEMS, wędka → ROD_TIERS, haczyk → HOOK_TIERS, Uncommon Ring / Amulet z craftingu → 25 (CRAFT_FISH_FP w ui.js). Unikaty bez zmian.
const syncFp = i => {
  if (!i || !i.isFishGear || i.unique) return;
  if (i.fixed && FIXED_ITEMS[i.fixed]) i.fp = FIXED_ITEMS[i.fixed].fp;
  else if (i.sl === 'weapon' && ROD_TIERS[i.r]) { i.fp = ROD_TIERS[i.r].fp; i.name = ROD_TIERS[i.r].name; }   // nazwa też z tabeli (Common Rod → Uncommon Rod)
  else if (i.sl === 'hook' && HOOK_TIERS[i.r]) { i.fp = HOOK_TIERS[i.r].fp; i.name = HOOK_TIERS[i.r].name; }
  else if ((i.sl === 'ring' || i.sl === 'amulet') && i.r === 1) i.fp = 25;
};
// podmienia zawartość obiektu, zachowując TEN SAM obiekt (inne moduły trzymają do niego referencję)
const fill = (dst, src) => { Object.keys(dst).forEach(k => delete dst[k]); Object.assign(dst, src || {}); };

let disabled = !SLOT;   // bez slotu (ekran startowy) i po „New game” nie zapisujemy nic

export function saveGame() {
  if (disabled) return;
  addPlayed();
  const s = {
    v: SAVE_VER, xpv: 2, tv: 8, t: Date.now(), played,   // xpv 2 = płynna krzywa XP (xpNeedOf); tv 3 = drzewko Passives w układzie „15” (3 ścieżki schodzące się na szczycie); tv 4 = start drzewka jako romb 6 nodów; tv 5 = drugi romb na każdej ścieżce; tv 6 = romby na całej długości ścieżek; tv 7 = Reinforcements i Unstoppable zamienione miejscami; tv 8 = węzeł w środku startowego rombu zamiast linii na krzyż
    me, eq1, eq2, inv, gold: window.G_GLOBAL, up, upgTree, fishing, upgradeItem,
    locUnlocked, actsUnlocked, dprog, buffStrEnd, buffDexEnd, dunMsgClosed, foodBuff
  };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { console.warn('Save failed', e); }
}

// Wczytuje zapis (jeśli jest). Zwraca czas poprzedniego zapisu (ms) albo 0, gdy to nowa gra.
export function loadGame() {
  if (!SLOT) return 0;
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { console.warn('Save is corrupted – starting a new game', e); }
  if (!s || !s.v) return 0;
  played = s.played || 0; tick = Date.now();
  fill(foodBuff, s.foodBuff || { kind: null, pct: 0, end: 0 });
  // stary zapis (bez xpv): XP na pasku przeliczone na nową krzywą – zostaje ten sam procent paska
  if (!s.xpv && s.me && s.me.lvl) s.me.xp = Math.min(xpNeedOf(s.me.lvl) - 1, Math.round((s.me.xp || 0) / xpNeedOld(s.me.lvl) * xpNeedOf(s.me.lvl)));
  fill(me, s.me); fill(eq1, s.eq1); fill(eq2, s.eq2); fill(up, s.up); fill(upgTree, s.upgTree); fill(fishing, s.fishing);
  // NOWE DRZEWKO (wachlarz): stary zapis (bez tv) → całe drzewko cofnięte, wszystkie wydane skill pointy wracają (1 SP za rangę + Fortitude);
  // me.treeMsg = liczba zwróconych punktów → jednorazowe okienko „New Passives tree!” (render.js)
  // tv 3 (grudzień 2026): układ „15” – nody zmieniły miejsca i wymagania, więc zapis z tv < 3 też dostaje pełny zwrot
  // tv 4 (grudzień 2026): start drzewka przebudowany w romb – małe nody pnia dostały nowe id, więc też pełny zwrot
  // tv 5: drugi romb na każdej ścieżce – zniknęły małe nody na środkowych liniach, też pełny zwrot
  // tv 6: ścieżki z rombami co drugi punkt (aż do szczytu), bez pętli – też pełny zwrot
  // tv 7: Reinforcements i Unstoppable zamienione miejscami – małe nody przy nich mają nowe id, też pełny zwrot
  // tv 8: start drzewka – węzeł w środku rombu zamiast skosów na krzyż i bocznych małych nodów, też pełny zwrot
  if ((s.tv || 0) < 8) {
    const back = (upgTree.centerHp || 0) + Object.values(upgTree.nodes || {}).reduce((a, r) => a + (+r || 0), 0);
    upgTree.centerHp = 0; upgTree.nodes = {};
    if (back) { me.sp = (me.sp || 0) + back; me.treeMsg = back; }
  }
  inv.length = 0; (s.inv || []).forEach(i => inv.push(i));
  if (typeof s.gold === 'number') window.G_GLOBAL = s.gold;
  // dawny slot Tackle Upgrade (zakładka usunięta 2026-12-07 – ulepszanie założonego sprzętu w Fishing): przedmiot ze slotu wraca do plecaka
  setUpgradeItem(null); if (s.upgradeItem) inv.push(s.upgradeItem);
  [...inv, ...Object.values(eq1), ...Object.values(eq2), s.upgradeItem].forEach(syncFp);
  setLocUnlocked(s.locUnlocked || 0); setActsUnlocked(!!s.actsUnlocked); setDprog(s.dprog || 0);
  setBuffStrEnd(s.buffStrEnd || 0); setBuffDexEnd(s.buffDexEnd || 0); setDunMsgClosed(!!s.dunMsgClosed);
  return s.t || 0;
}

// Nowa gra: kasuje zapis TEGO trybu (DEV albo zwykłego) i przeładowuje stronę
export function resetSave() {
  disabled = true;
  try { if (SAVE_KEY) localStorage.removeItem(SAVE_KEY); } catch (e) {}
  location.reload();
}

export function startAutosave() {
  setInterval(saveGame, SAVE_EVERY);
  window.addEventListener('beforeunload', saveGame);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveGame(); });
}
