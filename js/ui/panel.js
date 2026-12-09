// ID przedmiotów, Panel DEV, postęp offline, edytor UI, ekran startowy
import { deliverLoot, gameConfirm, tip2 } from './fight.js';
import { $, ASSETS_DIR, BAG, BAGS, bagOf, BANNER, DISHES, GUIDE, LAY, RECIPES, SCROLLS, giveMatQuiet, makeBag, makeBanner, makeDish, savedAt } from './core.js';
import { RCOL, __set_fxQueue, __set_offlineLog, __set_sayMute, fub, fxQueue, makeDesign, makeRecipe, offlineLog, pediaCount, playFx, rareBanner, sayMute } from './fishing_fx.js';
import { CHEST, makeChest } from './fishing_bonus.js';
import { ABILS, AB_LVL_NEED, AB_MAX_LVL, BAR_KEYS, dsel, esc, myAb, renderSettings } from './abilities.js';
import { curMob, fmtCd, questDock, questHead, renderQuestSide } from './quests.js';
import { MAX_LVL, buildNav, matIco, mk, renderBuffs, sizeIco } from './items.js';
import { fishTick, render, say, scheduleCatch, updateFishUI } from './render.js';
import { openSim } from './combat.js';
import { DEV, DEV_TIME, FISH, FIXED_ITEMS, MATS, PANEL_KEY, STORY, UNIQUES, devFlag, makeFixed, makeUnique, setTimeOff } from '../data.js';
import { HOOK_TIERS, ROD_TIERS, makeHook, makeRod } from '../fishing.js';
import { buffDexEnd, buffStrEnd, busy, dloc, fishing, foodBuff, inv, me, view } from '../state.js';
import { SAVE_KEY, SAVE_SLOTS, SLOT, chooseSlot, deleteSlot, resetSave, saveGame, slotInfo, startAutosave } from '../save.js';
import { btnSnd, hoverSnd, typeSnd } from '../skillfx.js';
// ===== ID PRZEDMIOTÓW =====
// Każdy rodzaj przedmiotu ma stałe, unikalne ID (niewidoczne w grze). Rozpiska: plik ITEM_IDS.md. Spawn po ID: panel DEV.
// ZASADA: każdy NOWY przedmiot dostaje tu ID w swoim zakresie; istniejących ID nie zmieniamy ani nie używamy ponownie.
//   1000–1999 ekwipunek losowy (baza z NAMES, rzadkość i poziom przy spawnie)   2000–2999 przedmioty z lochów
//   3000–3999 sprzęt wędkarski (stałe, wędki 31xx, haczyki 32xx)               4000–4999 unikaty
//   5000–5999 materiały (51xx ryby, 52xx materiały z ryb, 53xx tokeny)                        6000–6999 przedmioty użytkowe (zwoje, jedzenie, przepisy, projekty…)
const ITEM_REG = [];
const regI = (id, cat, name, make, opts = {}) => ITEM_REG.push(Object.assign({ id, cat, name, make }, opts));
regI(1000, 'Equipment', 'Rusty Sword', () => ({ sl: 'weapon', r: 0, name: 'Rusty Sword', ic: 'sword_bronze', rust: 1, s: {}, d: [4, 6], dv: 2 }));
[['weapon', ['Sword', 'Axe', 'Mace']], ['helm', ['Helmet', 'Hood', 'Cap']], ['armor', ['Chainmail', 'Cuirass', 'Tunic']], ['boots', ['Leather Boots', 'Steel Boots', 'Fur Boots']],
 ['ring', ['Ring', 'Signet', 'Band']], ['amulet', ['Emerald Amulet', 'Frost Amulet', 'Ruby Amulet']], ['trinket', ['Chalice', 'Stone of Hope', 'Lucky Clover']],
 ['shield', ['Wooden Shield', 'Ruby Shield', 'Emerald Shield']], ['gloves', ['Leather Gloves', 'Steel Gauntlets', 'Fur Mittens']]]
  .flatMap(([sl, bs]) => bs.map(b => [sl, b])).forEach(([sl, b], k) => regI(1001 + k, 'Equipment (random stats)', b, (r = 0) => mk([r], sl, b), { sl, base: b, rar: true }));
// akt 2 – zbroje (1028–1030)
['Plate Armor', 'Scale Mail', 'Brigandine'].forEach((b, k) => regI(1028 + k, 'Equipment (random stats)', b, (r = 0) => mk([r], 'armor', b), { sl: 'armor', base: b, rar: true }));
// akt 2 – tarcze (1031–1033)
['Knight Shield', 'Drake Shield', 'Shadow Shield'].forEach((b, k) => regI(1031 + k, 'Equipment (random stats)', b, (r = 0) => mk([r], 'shield', b), { sl: 'shield', base: b, rar: true }));
// akt 2 – hełmy (1034–1036)
['Knight Helm', 'Drake Helm', 'Shadow Helm'].forEach((b, k) => regI(1034 + k, 'Equipment (random stats)', b, (r = 0) => mk([r], 'helm', b), { sl: 'helm', base: b, rar: true }));
// akt 1 – nowe hełmy (1037–1043, 2026-12-08); przy dropie Nasal / Bucket tylko od Rare, reszta tylko Common / Uncommon
['Kettle Hat', 'Fur Hat', 'Wolf Hood', 'Chain Coif', 'Circlet', 'Nasal Helm', 'Bucket Helm'].forEach((b, k) => regI(1037 + k, 'Equipment (random stats)', b, (r = 0) => mk([r], 'helm', b), { sl: 'helm', base: b, rar: true }));
// akt 1 – nowe zbroje (1044–1049, 2026-12-08); przy dropie Breastplate tylko od Rare, reszta tylko Common / Uncommon
['Leather Vest', 'Hide Armor', 'Studded Leather', 'Tabard', 'Lamellar', 'Breastplate'].forEach((b, k) => regI(1044 + k, 'Equipment (random stats)', b, (r = 0) => mk([r], 'armor', b), { sl: 'armor', base: b, rar: true }));
// akt 1 – nowe rękawice (1050–1054, 2026-12-08); przy dropie Iron Gauntlets tylko od Rare, reszta tylko Common / Uncommon
['Chain Gloves', 'Hide Gloves', 'Knuckle Gloves', 'Riding Gloves', 'Iron Gauntlets'].forEach((b, k) => regI(1050 + k, 'Equipment (random stats)', b, (r = 0) => mk([r], 'gloves', b), { sl: 'gloves', base: b, rar: true }));
// akt 1 – nowe buty (1055–1061, 2026-12-08); przy dropie Iron Greaves tylko od Rare, reszta tylko Common / Uncommon
['Work Boots', 'Hide Boots', 'Studded Boots', 'Chain Boots', 'Laced Boots', 'Hobnail Boots', 'Iron Greaves'].forEach((b, k) => regI(1055 + k, 'Equipment (random stats)', b, (r = 0) => mk([r], 'boots', b), { sl: 'boots', base: b, rar: true }));
['forgotten_edge', 'forgotten_cuirass', 'forgotten_pendant', 'forgotten_aegis'].forEach((k, n) => regI(2001 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
['chitin_carapace', 'silkstep_boots', 'spider_eye_charm'].forEach((k, n) => regI(2005 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));   // zestaw pająka (Spider Servant)
['widow_spear', 'widow_ring', 'widowgrip_gauntlets', 'widow_helm'].forEach((k, n) => regI(2008 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));   // zestaw Widow (Spider Queen)
regI(2012, 'Dungeon', FIXED_ITEMS.widows_heart.name, () => makeFixed('widows_heart'), { fixed: 'widows_heart' });   // Widows Heart (Spider Queen, 0.4%)
regI(2013, 'Dungeon', FIXED_ITEMS.forgotten_fang.name, () => makeFixed('forgotten_fang'), { fixed: 'forgotten_fang' });   // Forgotten Fang (Spiderling, 2%)
regI(2014, 'Dungeon', FIXED_ITEMS.chitin_halberd.name, () => makeFixed('chitin_halberd'), { fixed: 'chitin_halberd' });   // Chitin Halberd (Spider Servant, 6%)
// dropy z bossów lochów 2–6 (2015–2026): Grand Champion, The Withered Queen, The Undying Wyrm, The Tyrant King, The Grove Wyrm – po 20%
['champion_gladius', 'arena_helm', 'victor_shield', 'withered_crown', 'wyrmbone_axe', 'ribcage_plate', 'soul_lantern', 'fang_club', 'tyrant_hide', 'amber_heart', 'spirit_scepter', 'wisp_ring']
  .forEach((k, n) => regI(2015 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// dropy z Juggernauta (The Proving Grounds, 20% każdy) – 2027–2029
['juggernaut_plate', 'titan_maul', 'war_tags'].forEach((k, n) => regI(2027 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// dropy z Pit Fightera (The Proving Grounds, 20% każdy) – 2031–2033 (2030 = Pit Trident, usunięty – ID nie używać ponownie)
['iron_cestus', 'pit_greaves', 'arena_token'].forEach((k, n) => regI(2031 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// dropy z Garden Hound i Briar Knight (The Thorn Garden, 20% każdy) – 2034–2039
['golden_collar', 'rosethorn_gauntlets', 'thornstep_boots', 'thornblade', 'briar_plate', 'briar_shield'].forEach((k, n) => regI(2034 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// dropy z Bone Drake (The Wyrm Graveyard, 20% każdy) – 2040–2042
['drake_skull_helm', 'drake_fang', 'bonewing_boots'].forEach((k, n) => regI(2040 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// dropy z Grave Keeper (The Wyrm Graveyard, 20% każdy) – 2043–2045 (2045: Dragon Scale Shield zamiast Tombstone Shield, który nigdy nie wyszedł poza DEV)
['keeper_staff', 'gravedigger_gloves', 'dragon_scale_shield'].forEach((k, n) => regI(2043 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// dropy z Razorclaw Raptor i Thunderhorn (The Lost Valley, 20% każdy) – 2046–2050
['razorclaw_gauntlets', 'raptor_boots', 'frill_shield', 'thunderhorn_helm', 'thunder_egg'].forEach((k, n) => regI(2046 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// dropy z Spirit Wolf (The Spirit Forest, 20% każdy) – 2051–2053
['ghostfang_gauntlets', 'snowstalker_boots', 'moonstone'].forEach((k, n) => regI(2051 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// dropy z Spirit Stag (The Spirit Forest, 20% każdy) – 2054–2056
['stag_helm', 'glade_shield', 'stag_heart'].forEach((k, n) => regI(2054 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// zbroje bossów: The Withered Queen (Withered Gown), The Grove Wyrm (Grovewyrm Scale Mail) – 2057–2058
['withered_gown', 'grovewyrm_scale_mail'].forEach((k, n) => regI(2057 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// pierścienie: Grand Champion (Champion Signet), Garden Hound (Thornband), Grave Keeper (Ouroboros Ring) – 2059–2061
['champion_signet', 'thornband', 'ouroboros_ring'].forEach((k, n) => regI(2059 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
// pierścienie: Razorclaw Raptor (Lava Ring), Spirit Wolf (Frostfang Band) – 2062–2063
['lava_ring', 'frostfang_band'].forEach((k, n) => regI(2062 + n, 'Dungeon', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
['boonie', 'wellies', 'parka', 'lantern', 'whisker_charm', 'whisker_amulet', 'whisker_ring', 'seasoned_cap', 'seasoned_parka', 'seasoned_wellies', 'seasoned_lantern',
 'hunter_helmet', 'hunter_parka', 'hunter_wellies', 'hunter_lantern', 'tide_ring', 'lure_necklace', 'shark_eye', 'king_crown', 'king_plate', 'king_boots', 'king_lantern']
  .forEach((k, n) => regI(3001 + n, 'Fishing gear', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
[0, 1, 2, 3, 4].forEach(r => regI(3101 + r, 'Fishing rod', ROD_TIERS[r].name, () => Object.assign(makeRod(), { r, name: ROD_TIERS[r].name, fp: ROD_TIERS[r].fp }), { rod: r }));
[0, 1, 2, 3, 4].forEach(r => regI(3201 + r, 'Fishing hook', HOOK_TIERS[r].name, () => Object.assign(makeHook(), { r, name: HOOK_TIERS[r].name, fp: HOOK_TIERS[r].fp }), { hook: r }));
regI(4001, 'Unique', UNIQUES.lure_hood.name, () => makeUnique('lure_hood'), { unique: 'lure_hood' });
const matI = (id, k) => regI(id, 'Material', MATS[k].name, () => ({ sl: MATS[k].sl, r: MATS[k].r || 0, name: MATS[k].name, mat: 1, qty: 1, val: MATS[k].val, s: {} }), { mat: k, stack: true });
['meat', 'claw', 'bone', 'skull'].forEach((k, n) => matI(5001 + n, k));
matI(5005, 'wood');   // Wood (Forest, 10%)
['frost_shard', 'ice_dragon_scale', 'scarab_shell', 'sphinx_eye', 'obsidian', 'ember_core'].forEach((k, n) => matI(5006 + n, k));   // Tundra / Desert / Volcano + materiały z bossów
['fish_carp', 'fish_cod', 'fish_catfish', 'fish_barracuda', 'fish_anglerfish', 'fish_shark', 'fish_leviathan'].forEach((k, n) => matI(5101 + n, k));
['eye_of_cod', 'catfish_scale', 'barracuda_fang', 'light_of_anglerfish', 'pearl_of_the_deep', 'shark_fin'].forEach((k, n) => matI(5201 + n, k));
matI(5301, 'upgrade_token');   // 53xx – tokeny (nagrody z questów)
matI(5302, 'dungeon_ticket');   // bilet do lochów (drop z wypraw od 10 poziomu)
['str', 'dex'].forEach((k, n) => regI(6001 + n, 'Scroll', SCROLLS[k].name, () => ({ isScroll: true, kind: k, name: SCROLLS[k].name, val: 0, noSell: true, qty: 1 }), { scroll: k, stack: true }));
const DISH_KEYS = ['cooked_carp', 'cooked_cod', 'grilled_catfish', 'steamed_barracuda', 'anglerfish_stew', 'shark_steak', 'abyssal_broth'];
DISH_KEYS.forEach((k, n) => regI(6101 + n, 'Food', DISHES[k].name, () => makeDish(k), { food: k, stack: true }));
DISH_KEYS.forEach((k, n) => regI(6201 + n, 'Recipe', RECIPES[k].name, () => makeRecipe(k), { recipe: k }));
['seasoned_cap', 'seasoned_parka', 'seasoned_wellies', 'seasoned_lantern', 'hunter_helmet', 'hunter_parka', 'hunter_wellies', 'hunter_lantern', 'tide_ring']
  .forEach((k, n) => regI(6301 + n, 'Crafting Design', makeDesign(k).name, () => makeDesign(k), { design: k }));
regI(6310, 'Crafting Design', makeDesign('rod').name, () => makeDesign('rod'), { design: 'rod' });   // projekt wędki Stick and String (nagroda za quest 5 fabuły)
// EKWIPUNEK Z PRZEPISÓW (Crafting → Gear): przedmioty 8001–8010, ich projekty 6311–6320 (ta sama kolejność co CRAFT_EQ w data.js)
const CRAFT_EQ_KEYS = ['timber_shield', 'bearclaw_gauntlets', 'bone_helm', 'skullcrusher', 'frostbound_boots', 'dragonscale_armor', 'scarab_plate', 'eye_of_the_sphinx', 'obsidian_edge', 'ember_ring'];
CRAFT_EQ_KEYS.forEach((k, n) => regI(8001 + n, 'Crafted gear', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
CRAFT_EQ_KEYS.forEach((k, n) => regI(6311 + n, 'Crafting Design', makeDesign(k).name, () => makeDesign(k), { design: k }));
// drugi zwykły przepis biomu: przedmioty 8011–8015, projekty 6321–6325
const CRAFT_EQ_KEYS2 = ['wolfhide_cap', 'gravewalker_boots', 'frostbite_gloves', 'scarab_helm', 'magma_gauntlets'];
CRAFT_EQ_KEYS2.forEach((k, n) => regI(8011 + n, 'Crafted gear', FIXED_ITEMS[k].name, () => makeFixed(k), { fixed: k }));
CRAFT_EQ_KEYS2.forEach((k, n) => regI(6321 + n, 'Crafting Design', makeDesign(k).name, () => makeDesign(k), { design: k }));
// Wildwood Pendant (przepis Forest zamiast Timber Shield – 8001 / 6311 zarezerwowane): przedmiot 8016, projekt 6326
regI(8016, 'Crafted gear', FIXED_ITEMS.wildwood_pendant.name, () => makeFixed('wildwood_pendant'), { fixed: 'wildwood_pendant' });
regI(6326, 'Crafting Design', makeDesign('wildwood_pendant').name, () => makeDesign('wildwood_pendant'), { design: 'wildwood_pendant' });
// Bone Ring (przepis Graveyard zamiast Bone Helm – 8003 / 6313 zostają dla starych zapisów): przedmiot 8017, projekt 6327
regI(8017, 'Crafted gear', FIXED_ITEMS.bone_ring.name, () => makeFixed('bone_ring'), { fixed: 'bone_ring' });
regI(6327, 'Crafting Design', makeDesign('bone_ring').name, () => makeDesign('bone_ring'), { design: 'bone_ring' });
// Mammoth Tusk Charm (przepis Tundra zamiast Frostbite Gloves – 8013 / 6323 zostają dla starych zapisów): przedmiot 8018, projekt 6328
regI(8018, 'Crafted gear', FIXED_ITEMS.mammoth_charm.name, () => makeFixed('mammoth_charm'), { fixed: 'mammoth_charm' });
regI(6328, 'Crafting Design', makeDesign('mammoth_charm').name, () => makeDesign('mammoth_charm'), { design: 'mammoth_charm' });
regI(6401, 'Other', GUIDE.name, () => ({ isGuide: 1, sl: 'guide', r: GUIDE.r, name: GUIDE.name, qty: 1, val: GUIDE.val, s: {} }), { guide: true, stack: true });
regI(6402, 'Other', CHEST.name, () => makeChest(), { chest: true, stack: true });
regI(6403, 'Other', BANNER.name, () => makeBanner(), { banner: true });   // War Banner – Battle Series +1
Object.keys(BAGS).forEach(k => regI(BAGS[k].id, 'Other', BAGS[k].name, () => makeBag(k), { bag: true }));   // torby 6405–6412 (+miejsca w plecaku wg rzadkości; 6404 Backpack Strap – usunięty, zarezerwowane)
// ID z istniejącego przedmiotu (np. z plecaka) – do przyszłych zapisów, statystyk, logów; w grze niewidoczne
function itemId(i) {
  if (!i) return 0;
  const f = x => (ITEM_REG.find(x) || {}).id || 0;
  if (i.fixed) return f(e => e.fixed === i.fixed);
  if (i.unique) return f(e => e.unique === i.unique);
  if (i.mat) return f(e => e.mat && MATS[e.mat].sl === i.sl);
  if (i.isScroll) return f(e => e.scroll === (i.kind || 'str'));
  if (i.isFood) return f(e => e.food === i.kind);
  if (i.isRecipe) return f(e => e.recipe === i.kind);
  if (i.isDesign) return f(e => e.design === i.kind);
  if (i.isGuide) return 6401;
  if (i.isBanner) return 6403;
  if (i.isBag) return bagOf(i).id;
  if (i.isChest) return 6402;
  if (i.isFishGear && i.sl === 'weapon') return f(e => e.rod === i.r);
  if (i.isFishGear && i.sl === 'hook') return f(e => e.hook === i.r);
  if (i.rust) return 1000;
  return f(e => e.base && e.sl === i.sl && i.name.endsWith(e.base));
}
window.ITEM_REG_LIST = () => ITEM_REG.map(e => ({ id: e.id, cat: e.cat, name: e.name, rar: !!e.rar, stack: !!e.stack }));   // do generowania rozpiski
window.itemId = itemId;
if (DEV) window.ITEM_REG_CHECK = () => ITEM_REG.filter(e => itemId(e.make(1)) !== e.id).map(e => e.id);   // test: każde ID odczytuje się z powrotem z przedmiotu
// spawn po ID (panel DEV): rzadkość r – tylko ekwipunek losowy (1001–1027), poziom = aktualny poziom postaci; qty – przedmioty w stosach
function spawnItem(id, r = 0, qty = 1) {
  const e = ITEM_REG.find(x => x.id === id); if (!e) return null;
  let it = null;
  for (let q = 0; q < (e.stack ? qty : 1); q++) {
    if (e.mat) { giveMatQuiet(e.mat); it = it || e.make(); continue; }
    const o = e.make(r); o.fresh = 1;
    const same = e.stack && inv.find(x => itemId(x) === id && !x.mat);
    if (same) { same.qty = (same.qty || 1) + 1; same.fresh = 1; } else inv.push(o);
    it = it || o;
  }
  return it;
}

// ===== PANEL (DEV i zwykła gra) =====
// Przycisk „🧪 Panel” obok „DEV: ON”: przewijanie czasu, eksport / import zapisu, przełączniki przeciwników, ustawianie statystyk.
{
  document.head.insertAdjacentHTML('beforeend', '<style>#devpbtn{position:fixed;left:126px;bottom:12px;z-index:60;font-weight:700;font-size:14px}#devpanel{position:fixed;left:12px;bottom:52px;z-index:61;width:300px;max-height:calc(100vh - 70px);overflow:auto;background:var(--card);border:2px solid var(--ac);border-radius:12px;padding:10px 12px;box-shadow:0 6px 24px #0007;font-size:14px}#devpanel h4{margin:10px 0 6px;font-size:14px;text-transform:uppercase;letter-spacing:.06em;color:var(--ac)}#devpanel .dvrow{display:flex;flex-wrap:wrap;gap:5px;align-items:center}#devpanel button{font-size:14px;padding:3px 8px;background:var(--ac);color:var(--on-ac);border-color:var(--ac);font-weight:700}#devpanel button:disabled{opacity:.5}#devpanel label{display:flex;align-items:center;gap:6px;margin:3px 0;cursor:url(assets/ui/cursor_t1_hover.png) 1 1,pointer}#devpanel .dvgrid{display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center}#devpanel input[type=number],#devpanel select{width:100%;box-sizing:border-box;padding:2px 4px;font:inherit}</style>');
  const pb = document.createElement('button'); pb.id = 'devpbtn'; pb.textContent = 'Panel'; document.body.appendChild(pb);
  let open = false;
  const setFlag = (k, v) => { try { localStorage.setItem(PANEL_KEY + k, v ? '1' : '0'); } catch (e) {} };
  // STORY QUESTS: ◀ / ▶ i lista – przeskok do questu fabuły; Complete – pełny pasek obecnego questu (Claim w grze robi resztę: nagroda, okienka, samouczki).
  // Przeskok naprzód odblokowuje mechaniki pominiętych questów (me.unl), bez tokenów, biletów i przedmiotów; cofnięcie zostawia odblokowane.
  const storyI = () => (me.story && me.story.i) || 0;
  const storyRow = () => { const i = storyI(), n = STORY.length, done = i >= n, S = me.story || {};
    return `<h4>Story quests</h4><div class="dvrow" style="flex-wrap:nowrap"><button data-dva="sprev"${i <= 0 || busy ? ' disabled' : ''}>◀</button>`
      + `<select data-dv="sjump" style="flex:1 1 0;min-width:0;width:auto">${STORY.map((q, k) => `<option value="${k}"${k === i ? ' selected' : ''}>${k + 1}. ${q.g}</option>`).join('')}<option value="${n}"${done ? ' selected' : ''}>All done</option></select>`
      + `<button data-dva="snext"${done || busy ? ' disabled' : ''}>▶</button></div>`
      + `<div class="dvrow" style="margin-top:6px"><button data-dva="sdone"${done || S.dv === i || busy ? ' disabled' : ''}>Complete</button><small style="color:var(--mut)">fill progress, then Claim in game</small></div>`; };
  const storyJump = k => {
    if (busy) return; const S = me.story = me.story || { i: 0, c: 0 }; k = Math.max(0, Math.min(STORY.length, k));
    for (let j = S.i; j < k; j++) if (STORY[j].unl) { me.unl = me.unl || {}; me.unl[STORY[j].unl] = 1; }   // pominięte questy: tylko odblokowania
    S.i = k; S.c = 0; delete S.dv; delete S.f0; const q = STORY[k]; if (q && q.k === 'fish') S.f0 = pediaCount(q.fish);   // quest z łowieniem liczy ryby od teraz
    say(`DEV: story quest ${k < STORY.length ? k + 1 + ' – ' + STORY[k].g : 'all done'}`); saveGame(); render(); draw(); };
  const fmtOff = ms => { const m = Math.round(ms / 60000); return m <= 0 ? '0 min' : (m >= 60 ? Math.floor(m / 60) + ' h ' : '') + (m % 60 ? m % 60 + ' min' : ''); };
  const draw = () => {
    let p = $('devpanel');
    if (!open) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement('div'); p.id = 'devpanel'; document.body.appendChild(p); }
    const num = (k, v) => `<input type="number" data-dv="${k}" value="${v}" min="0">`;
    p.innerHTML = `<div class="dvrow" style="justify-content:flex-end"><button data-dva="close">X</button></div>`
      + `<h4>Time skip</h4><div class="dvrow"><button data-dvt="10">+10 min</button><button data-dvt="60">+1 h</button><button data-dvt="480">+8 h</button><button data-dvt="1440">+24 h</button><button data-dva="treset">Reset</button></div>`
      + `<small style="color:var(--mut)">Time shift: +${fmtOff(DEV_TIME.off)}</small>`
      + `<h4>Save</h4><div class="dvrow"><button data-dva="export">⬇ Export</button><button data-dva="import">⬆ Import</button><input type="file" id="dvfile" accept=".json,application/json" hidden></div>`
      + `<h4>UI editor</h4><div class="dvrow"><button data-dva="uied">Open UI editor</button><small style="color:var(--mut)">move and resize texts</small></div>`
      + `<h4>Spawn item</h4><div class="dvgrid"><span>Item ID</span><input type="number" data-dv="sid" value="${p.dataset.sid || 1001}" min="1000"><span>Rarity</span><select data-dv="srar">${['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'].map((n, r) => `<option value="${r}"${+(p.dataset.srar || 0) === r ? ' selected' : ''}>${n}</option>`).join('')}</select><span>Quantity</span><input type="number" data-dv="sqty" value="${p.dataset.sqty || 1}" min="1"></div>`
      + `<div class="dvrow" style="margin-top:6px"><button data-dva="spawn">Spawn</button><small style="color:var(--mut)">rarity: IDs 1001–1036, qty: stackables</small></div>`
      + `<h4>Progress</h4><label><input type="checkbox" data-dvf="unlockall"${devFlag('unlockall', false) ? ' checked' : ''}> Unlock all content</label>`
      + `<div class="dvrow" style="margin-top:6px"><button data-dva="abmax">Max all abilities</button><small style="color:var(--mut)">learn + level 5</small></div>`
      + storyRow()
      + `<h4>Balance</h4><div class="dvrow"><button data-dva="sim">Battle simulator</button><small style="color:var(--mut)">win chance and time vs act 1</small></div>`
      + `<h4>Enemies</h4><label><input type="checkbox" data-dvf="onehp"${devFlag('onehp', true) ? ' checked' : ''}> 1 HP enemies</label>`
      + `<h4>Character</h4><div class="dvgrid"><span>Level</span>${num('lvl', me.lvl)}<span>Gold</span>${num('gold', Math.floor(window.G_GLOBAL))}<span>Strength</span>${num('str', me.str)}<span>Dexterity</span>${num('dex', me.dex)}<span>Vitality</span>${num('con', me.con)}<span>Skill Points</span>${num('sp', me.sp)}</div>`
      + `<div class="dvrow" style="margin-top:6px"><button data-dva="apply">Apply</button><small style="color:var(--mut)">base stats, without items</small></div>`;
  };
  pb.onclick = () => { open = !open; draw(); };
  document.addEventListener('click', e => {
    if (open && e.target.closest('[data-story-claim]')) setTimeout(draw);   // Claim w grze → sekcja Story quests pokazuje nowy quest
    const p = $('devpanel'); if (!p || !p.contains(e.target)) return;
    const t = e.target.closest('[data-dvt]'), a = e.target.closest('[data-dva]');
    if (t) {   // przewinięcie czasu: łowienie liczone jak powrót po nieobecności (okno „While you were away”, limit AFK Fishing)
      if (busy) return;
      const before = Date.now();
      setTimeOff(DEV_TIME.off + +t.dataset.dvt * 60000);
      processOffline(before); render(); draw(); return;
    }
    if (!a) return;
    const act = a.dataset.dva;
    if (act === 'close') { open = false; draw(); }
    else if (act === 'sim') { open = false; draw(); openSim(); }   // SYMULATOR WALK: osobne szerokie okno
    else if (act === 'treset') { setTimeOff(0); render(); draw(); }
    else if (act === 'sprev') storyJump(storyI() - 1);
    else if (act === 'snext') storyJump(storyI() + 1);
    else if (act === 'sdone') { if (busy || storyI() >= STORY.length) return; me.story.dv = storyI(); say(`DEV: story quest ${storyI() + 1} completed – Claim it in Expedition`); saveGame(); render(); draw(); }
    else if (act === 'abmax') {   // wszystkie umiejętności Twojej klasy wytrenowane (bez wymogu poziomu) i na 5 poziomie; Ultimate – tylko już wybrany (build)
      if (busy) return;
      const ids = Object.keys(ABILS).filter(id => myAb(id) && (!ABILS[id].ult || (me.abils && me.abils[id])));
      me.abils = me.abils || {}; me.bar = me.bar || {}; me.abXp = me.abXp || {};
      const full = AB_LVL_NEED.reduce((s, v) => s + v, 0);   // 600 użyć = poziom 10
      for (const id of ids) {
        if (!me.abils[id]) { me.abils[id] = true; if (!Object.values(me.bar).includes(id)) { const k = BAR_KEYS.find(x => !me.bar[x]); if (k) me.bar[k] = id; } }
        me.abXp[id] = Math.max(me.abXp[id] || 0, full); me.abLv = me.abLv || {}; me.abLv[id] = AB_MAX_LVL;
      }
      document.querySelectorAll('#skillbar .sk').forEach(s => delete s.dataset.built);
      say(`DEV: ${ids.length} abilities maxed.`); saveGame(); render();
    }
    else if (act === 'export') {   // zapis do pliku JSON (najpierw aktualny stan)
      saveGame();
      const txt = localStorage.getItem(SAVE_KEY) || '{}', d = new Date(Date.now()), pad = x => String(x).padStart(2, '0');
      const name = `grindborn_save_lv${me.lvl}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
      const url = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
      const l = document.createElement('a'); l.href = url; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      say(`Save exported (${name})`);
    }
    else if (act === 'import') $('dvfile').click();
    else if (act === 'spawn') {   // spawn przedmiotu po ID (rozpiska: ITEM_IDS.md)
      const g = k => p.querySelector(`[data-dv="${k}"]`).value;
      p.dataset.sid = g('sid'); p.dataset.srar = g('srar'); p.dataset.sqty = g('sqty');
      const it = spawnItem(Math.floor(+g('sid')), +g('srar'), Math.max(1, Math.floor(+g('sqty') || 1)));
      if (it) say(`DEV: spawned <b class="t${it.r || 0}">${it.name}</b> (ID ${Math.floor(+g('sid'))})`); else say(`DEV: no item with ID ${g('sid')}`, 'miss');
      render(); draw();
    }
    else if (act === 'apply') {   // ustawienie statystyk postaci (podstawowe, bez przedmiotów)
      const v = k => { const e2 = p.querySelector(`[data-dv="${k}"]`); return Math.max(0, Math.floor(+e2.value || 0)); };
      me.lvl = Math.min(MAX_LVL, Math.max(1, v('lvl'))); me.xp = 0;
      window.G_GLOBAL = v('gold'); me.str = v('str'); me.dex = v('dex'); me.con = v('con'); me.sp = v('sp');
      say(`DEV: level ${me.lvl}, gold ${window.G_GLOBAL}, STR ${me.str} / DEX ${me.dex} / VIT ${me.con}, ${me.sp} skill points`);
      render(); draw();
    }
  });
  document.addEventListener('change', e => {
    const p = $('devpanel'); if (!p || !p.contains(e.target)) return;
    if (e.target.dataset.dvf) { setFlag(e.target.dataset.dvf, e.target.checked); render(); return; }
    if (e.target.dataset.dv === 'sjump') { storyJump(+e.target.value); return; }   // STORY QUESTS: wybór questu z listy
    if (e.target.id === 'dvfile' && e.target.files[0]) {   // import: wczytanie pliku, nadpisanie zapisu DEV i restart gry
      const f = e.target.files[0], rd = new FileReader();
      rd.onload = () => {
        try { JSON.parse(rd.result); } catch (er) { alert('This file is not a valid Grindborn save.'); return; }
        if (!confirm(`Load save "${f.name}"? Your current ${DEV ? 'DEV ' : ''}game will be replaced.`)) return;
        resetSave();   // blokuje autozapis, żeby nie nadpisał importu przed przeładowaniem
        try { localStorage.setItem(SAVE_KEY, rd.result); } catch (er) {}
        location.reload();
      };
      rd.readAsText(f);
    }
  });
}

// ŁOWIENIE: sprawdzanie brań co 100 ms (ryba trafia do plecaka najwyżej 0,1 s po czasie, niezależnie od zakładki),
// a pasek postępu odświeża się co klatkę (requestAnimationFrame) – płynnie, bez skoków co sekundę
setInterval(() => { if (fishTick()) { render(); playFx(); } }, 100);
(function fishBarLoop() { updateFishUI(); requestAnimationFrame(fishBarLoop); })();

// QUESTY: co sekundę licznik do resetu; po czasie – przycisk Reset w nagłówku (nowa pula dopiero po kliknięciu)
setInterval(() => {
  if (!me.quests || !me.quests.t) return;
  questDock();   // plakietki na przycisku Quests (licznik do odebrania, New quests gotowe)
  const rr = document.querySelector('#quest-side .qreroll');   // okienko „All quests completed”: odliczanie na przycisku, po czasie – aktywny NEW QUESTS
  if (rr) { if (Date.now() >= me.quests.t) { if (rr.disabled) renderQuestSide(); } else rr.querySelector('[data-qrr]').textContent = fmtCd(me.quests.t - Date.now()); return; }
  const e = document.querySelector('#quest-side [data-questcd]'); if (!e) return;
  if (Date.now() >= me.quests.t) { if (!e.querySelector('.qreset')) e.innerHTML = questHead(); return; }
  e.textContent = fmtCd(me.quests.t - Date.now());
}, 1000);

let buffWasActive = false, strWas = false, dexWas = false, foodWas = false;
setInterval(() => {
  const now = Date.now(), strOn = now < buffStrEnd, dexOn = now < buffDexEnd, foodOn = now < foodBuff.end;
  if (strOn || dexOn || foodOn || buffWasActive) renderBuffs();   // także raz po wygaśnięciu – czyści wiersz
  if ((strWas && !strOn) || (dexWas && !dexOn) || (foodWas && !foodOn)) render();   // zwój albo jedzenie wygasło – odśwież statystyki
  strWas = strOn; dexWas = dexOn; foodWas = foodOn; buffWasActive = strOn || dexOn || foodOn;
}, 1000);

buildNav();
// nagłówek karty ulepszania (w index.html jest jeszcze stara nazwa "Rod Upgrade")
const upgH = document.querySelector('#v-upgrade h2'); if (upgH) upgH.textContent = 'Tackle Upgrade';
// panel łowienia bez nagłówka „Fishing” (nazwa jest już w zakładce w lewym menu)
const fishH = document.querySelector('#v-fish h2'); if (fishH) fishH.remove();
delete me.shop; delete me.shopTier;   // stary zapis: dane usuniętego sklepu
delete me.mobB;   // stary zapis: usunięte kwadraty +50% XP / złota przeciwnika
// ===== POSTĘP OFFLINE =====
// Po powrocie do gry: jeśli przy zapisie trwało łowienie i jest AFK Fishing, liczymy brania od zapisu do teraz (maks. 1–3 h, zależnie od rangi) – z dropami, Fishpedią itd.
// Wynik w oknie „While you were away”; rzadkie dropy (epic+) dostają baner po kliknięciu Collect. Krótka nieobecność (< 1 min) – bez okna.
// AFK FISHING: postęp offline działa TYLKO po kupieniu keystone „AFK Fishing” w Fishing Skill Tree (limit w godzinach: fub().afk – 1 / 2 / 3 h).
// Bez niego: po powrocie łowienie trwa dalej, ale pasek startuje od zera – ryby z czasu nieobecności przepadają.
const fmtHours = h => { const m = Math.round(h * 60); return m % 60 ? (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`) : `${m / 60} h`; };   // 1.333 h → „1 h 20 min”
function processOffline(t0) {
  if (!t0 || !fishing.active) return;
  const OFFLINE_CAP_H = fub().afk, OFFLINE_CAP = OFFLINE_CAP_H * 3600 * 1000;
  if (!OFFLINE_CAP_H) { scheduleCatch(Date.now()); return; }
  const now = Date.now(), end = Math.min(now, t0 + OFFLINE_CAP), away = now - t0;
  const snap = new Map(inv.map(x => [x, x.qty || 1])), cnt0 = { ...(fishing.count || {}) }, sp0 = fishing.sp || 0;
  __set_offlineLog({ pedia: [] }); __set_sayMute(true);
  try { fishTick(end, true); } finally { __set_sayMute(false); }
  const pedia = offlineLog.pedia; __set_offlineLog(null); __set_fxQueue([]);
  if (fishing.active && end < now) scheduleCatch(now);   // limit 8 h: dalej łowimy od teraz
  const fish = FISH.map(f => ({ f, n: pediaCount(f.id) - (cnt0[f.id] || 0) })).filter(x => x.n > 0);
  const items = [];
  inv.forEach(x => { if (x.mat && FISH.some(f => f.id === x.sl)) return; const q = (x.qty || 1) - (snap.has(x) ? snap.get(x) : 0); if (q > 0) items.push({ it: x, q }); });
  saveGame();
  if (away < 60000 || (!fish.length && !items.length)) return;
  const h = Math.floor(away / 3600000), m = Math.floor(away % 3600000 / 60000), time = h ? `${h} h ${m} min` : `${m} min`;
  const total = fish.reduce((a, x) => a + x.n, 0);
  let i = 0;
  const cell = (inner, r, qty, attr) => `<div class="cell r${r} fx-in${r >= 3 ? ' rare' : ''}" style="--fc:${RCOL(r)};animation-delay:${(i++) * 70}ms" ${attr}>${inner}${qty > 1 ? `<span class="qty">${qty}</span>` : ''}</div>`;
  const ov = document.createElement('div'); ov.id = 'offline-ov';
  ov.innerHTML = `<div class="off-box"><h2>While you were away</h2>`
    + `<div style="color:var(--mut)">You were away for <b style="color:var(--tx)">${time}</b>${end < now ? ` (fishing counts up to ${fmtHours(OFFLINE_CAP_H)})` : ''}</div>`
    + `<div class="off-sec">Fish caught: <span style="color:var(--ac)">${total}</span></div><div class="off-grid">${fish.map(x => cell(matIco(x.f.id, 40, 28), MATS[x.f.id].r || 0, x.n, `data-tip="<b>${x.f.name}</b>Caught: ${x.n}"`)).join('')}</div>`
    + (items.length ? `<div class="off-sec">Loot</div><div class="off-grid">${items.map(x => cell(sizeIco(x.it, 40), x.it.r || 0, x.q, `data-it="inv:${inv.indexOf(x.it)}"`)).join('')}</div>` : '')
    + (pedia.length ? `<div class="off-sec">Fishpedia</div>${pedia.map(t => `<div style="color:#f2c200">${t}</div>`).join('')}` : '')
    + (fishing.sp > sp0 ? `<div style="margin-top:6px">Fishing Skill Points: <b class="t2" style="display:inline">+${fishing.sp - sp0}</b></div>` : '')
    + (!fishing.active ? `<div style="margin-top:8px;color:var(--hp)">Fishing stopped: not enough FP.</div>` : '')
    + `<button id="off-ok" style="margin-top:16px;width:100%;font-weight:700;background:var(--ac);color:var(--on-ac);border-color:var(--ac)">Collect</button></div>`;
  document.body.appendChild(ov);
  $('off-ok').onclick = () => {
    ov.remove(); const tip = $('tip'); if (tip) tip.style.display = 'none'; tip2.style.display = 'none';
    items.filter(x => (x.it.r || 0) >= 3 && !x.it.mat).forEach(x => rareBanner(x.it));   // rzadkie JEDNORAZOWE dropy: baner po kolei
  };
}
processOffline(savedAt);
startAutosave();
// DŹWIĘK PRZYCISKÓW (Soft click): tylko prawdziwe kliknięcia myszą (e.detail > 0 – bez Enter / spacji i kliknięć z kodu, np. Accept po Enter);
// rodzaj: czerwony przycisk akcji (Fight, Collect, Auto…) / zakładka menu i ikony w doku / X zamykający okno / zwykły; zablokowany – przy wciśnięciu
const redBg = (() => { let set = null; return () => { if (set) return set; const cs = getComputedStyle(document.body), d = document.createElement('i'); document.body.appendChild(d); set = new Set();
  for (const v of ['--act', '--acthov', '--b1', '--b1hov']) { const c = cs.getPropertyValue(v).trim(); if (c) { d.style.color = c; set.add(getComputedStyle(d).color); } } d.remove(); return set; }; })();
const btnKind = b => b.matches('.popx') || b.textContent.trim() === 'X' ? 'close' : b.closest('#nav, #dock') ? 'tab' : redBg().has(getComputedStyle(b).backgroundColor) ? 'main' : 'btn';
document.addEventListener('click', e => { if (!e.detail) return; const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled) btnSnd(btnKind(b)); }, true);
// zablokowany przycisk: przeglądarka wysyła zdarzenie do rodzica, więc szukamy przycisku pod kursorem
document.addEventListener('pointerdown', e => { if (e.button) return; const b = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.tagName === 'BUTTON'); if (b && b.disabled || e.target.closest && e.target.closest('.plusw:has(.plus:disabled)')) btnSnd('locked'); }, true);   // .plus:disabled ma pointer-events:none – klik trafia w .plusw
// NEW GAME: kasuje zapis bieżącego trybu (DEV i zwykła gra mają osobne zapisy) i zaczyna od nowa
const newBtn = document.createElement('button');
newBtn.id = 'newgamebtn'; newBtn.textContent = 'New game'; newBtn.title = 'Deletes the save of this mode and starts over';
newBtn.onclick = () => gameConfirm(`Start a new ${DEV ? 'DEV ' : ''}game? Your current ${DEV ? 'DEV ' : ''}save will be deleted.`, 'New game', resetSave);
document.body.appendChild(newBtn);
// niezebrany łup z wyprawy (strona odświeżona przed Collect) → plecak
inv.forEach(x => { if (x.mat && x.sl === 'gold_medal') { x.sl = 'upgrade_token'; x.name = MATS.upgrade_token.name; } });   // stary zapis: Gold Medal → Upgrade Token
if (me.pendLoot) { deliverLoot(me.pendLoot); delete me.pendLoot; }
render();
// WYBÓR KLASY (nowa gra / po resecie): ekran wyszarzony, 3 karty – Warlock, Mage, Warrior. Na razie da się wybrać tylko Warrior.
// Klik w kartę = zaznaczenie, Accept = zapis klasy (me.cls) i zamknięcie okna. Do czasu Accept okno wraca po odświeżeniu strony.
const clsIco = f => `<img src="${ASSETS_DIR}/hero/${f}.png" alt="" draggable="false" style="display:block;width:128px;height:128px;image-rendering:pixelated">`;   // sprite klasy 32×32 → 128 px
const CLASSES = [
  { k: 'warlock', n: 'Warlock', ico: clsIco('hero_warlock'), d: 'Curses and shadow magic. Weakens enemies over time.', lock: true },   // lock: klasa jeszcze niedostępna (Coming soon) – gra skupia się na Warriorze
  { k: 'warrior', n: 'Warrior', ico: clsIco('hero_warrior'), d: 'Steel and fury. Strong attacks fueled by Rage.' },   // w środku, zaznaczony od razu
  { k: 'mage', n: 'Mage', ico: clsIco('hero_mage'), d: 'Elemental spells: fire, frost and lightning.', lock: true }
];
function showClassPick() {
  document.head.insertAdjacentHTML('beforeend', '<style>'
    + '#clsov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center}'
    + '#clsbox{background:var(--card);color:var(--tx);border:4px solid #111;border-radius:10px;box-shadow:0 6px 0 rgba(0,0,0,.4);padding:26px 34px 24px;text-align:center;max-width:94vw}'
    + '#clsbox h2{margin:0 0 4px;font-size:24px;letter-spacing:.06em}#clsbox#clsbox h2{font-size:48px!important;line-height:1;letter-spacing:2px}'   // tytuł 48 px (3× m6x11), bez podtytułu
    + '.clsrow{display:flex;gap:26px;justify-content:center;margin:22px 0 24px;flex-wrap:wrap}'
    + '.clsc{position:relative;width:170px;min-height:260px;padding:14px 12px;box-sizing:border-box;border:4px solid #111;border-radius:8px;background:var(--bg);display:flex;flex-direction:column;align-items:center;gap:8px;cursor:url(assets/ui/cursor_t1_hover.png) 1 1,pointer;transition:transform .12s,box-shadow .12s}'
    + '.clsc:not(.lock):hover{transform:translateY(-3px)}'
    + '.clsc.on{border-color:var(--corner);box-shadow:0 0 0 3px var(--corner),0 0 18px var(--corner)}'   // wybrana klasa: złota ramka
    + '.clsc b{font-size:18px}.clsc small{color:var(--mut);font-size:14px;line-height:1.35}'
    + '.clsc.lock{cursor:url(assets/ui/cursor_t1_no.png) 1 1,not-allowed;transform:scale(.92)}.clsc.lock>*{opacity:.45}.clsc.lock>img{opacity:.6;filter:grayscale(1)}'   // zablokowana klasa: szara, mniejsza, przygaszona
    + '.clsc .clk{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-8deg);white-space:nowrap;padding:4px 10px;font-size:14px;font-weight:800;letter-spacing:.1em;color:#fff;background:#2a2430;border:2px solid #111;border-radius:3px;box-shadow:0 2px 0 rgba(0,0,0,.4);opacity:1}'   // pieczątka COMING SOON na środku karty
    + '.clsname{display:flex;flex-direction:column;align-items:center;gap:6px;margin:0 0 18px}.clsname label{font-size:14px;font-weight:700;letter-spacing:.08em;color:var(--mut);text-transform:uppercase}'
    + '#clsnm{width:260px;padding:8px 12px;font:700 18px inherit;font-family:inherit;text-align:center;color:var(--tx);background:var(--bg);border:3px solid #111;border-radius:8px;outline:none}#clsnm:focus{border-color:#111;box-shadow:none}'
    + '#clsnm#clsnm{width:420px;height:60px;padding:0 14px 4px;font-size:32px!important;line-height:1}'   // większe pole imienia: tekst 32 px (2× m6x11), mieści 16 znaków
    + '#clsok{font-size:16px;font-weight:700;padding:6px 26px;background:var(--ac);color:var(--on-ac);border-color:var(--ac)}#clsok:disabled{opacity:.4;cursor:url(assets/ui/cursor_t1.png) 1 1,default}'
    + '</style>');
  const ov = document.createElement('div'); ov.id = 'clsov';
  ov.innerHTML = `<div id="clsbox"><h2>CHOOSE YOUR CLASS</h2><div class="clsrow">`
    + CLASSES.map(c => `<div class="clsc${c.lock ? ' lock' : ''}" data-cls="${c.k}">${c.ico}<b>${c.n}</b><small>${c.d}</small>${c.lock ? '<span class="clk">COMING SOON</span>' : ''}</div>`).join('')
    + `</div><div class="clsname"><label for="clsnm">Character name</label><input id="clsnm" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Enter a name"></div><button id="clsok" disabled>Accept</button></div>`;
  document.body.appendChild(ov);
  // NAZWA POSTACI: 2–16 znaków (litery, cyfry, spacja, - i _); Accept aktywny, gdy wybrana klasa i poprawna nazwa
  let pick = null;
  const nm = $('clsnm'), clean = v => v.replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, ' ').slice(0, 16);
  const okName = () => nm.value.trim().length >= 2;
  const upd = () => { $('clsok').disabled = !(pick && okName()); };
  ov.querySelectorAll('.clsc:not(.lock)').forEach(el => el.onclick = () => {
    pick = el.dataset.cls; ov.querySelectorAll('.clsc').forEach(x => x.classList.toggle('on', x === el)); upd(); nm.focus();
  });
  { const only = CLASSES.filter(c => !c.lock); if (only.length === 1) { pick = only[0].k; ov.querySelector(`.clsc[data-cls="${pick}"]`).classList.add('on'); } }   // jedyna dostępna klasa – zaznaczona od razu, wystarczy wpisać imię
  setTimeout(() => nm.focus(), 50);   // kursor od razu w polu imienia
  nm.oninput = () => { const c = clean(nm.value); if (c !== nm.value) nm.value = c; upd(); };
  nm.onkeydown = e => { e.stopPropagation();
    // dźwięk pisania (Soft tick): litera / spacja / Backspace – tylko gdy coś się zmieni (pełne pole, puste pole = cisza); Enter – gdy Accept aktywny
    const v = nm.value, sel = nm.selectionStart !== nm.selectionEnd;
    if (e.key === 'Enter') { if (!$('clsok').disabled) { typeSnd('enter'); $('clsok').click(); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat && e.key.length === 1) return;
    if (e.key === 'Backspace' || e.key === 'Delete') { if (v || sel) typeSnd('del'); return; }
    if (e.key.length === 1 && (v.length < 16 || sel) && clean(e.key)) typeSnd(e.key === ' ' ? 'space' : 'key');
  };   // klawisze nie trafiają do skrótów gry
  $('clsok').onclick = () => { if (!pick || !okName()) return; me.cls = pick; me.name = nm.value.trim(); delete me.clsPick; me.tutFight = 1; me.firstWpn = 0; saveGame(); ov.remove(); render(); };   // tutFight = 1: nowa postać → samouczek pierwszej walki
}
if (me.clsPick && SLOT) showClassPick();   // bez slotu (ekran startowy) wyboru klasy jeszcze nie ma


// ===== EDYTOR UI (Panel → UI editor) =====
// Najedź na napis (przerywana ramka) i kliknij – okienko po prawej: rozmiar fontu (przy fontach pikselowych tylko rozmiary z siatki),
// wyrównanie, przesunięcie (przeciąganie myszą albo strzałki, Shift = 4 px), kolor. Domyślnie zmienia się tylko kliknięty element;
// z listy można wybrać szerszą grupę (selektor CSS, np. „.pvnm > .pvxp” = nagroda XP u każdego przeciwnika).
// Zapis: localStorage 'arena_uied' = { selektor: { fs, ta, dx, dy, c } } – działa też po odświeżeniu, niezależnie od zapisu gry.
// „Copy CSS” kopiuje reguły do schowka – po wklejeniu w czacie Claude wpisuje je na stałe do index.html.
const UIED_KEY = 'arena_uied';
let uiedData = (() => { try { return JSON.parse(localStorage.getItem(UIED_KEY)) || {}; } catch (e) { return {}; } })();
const UIED_BOOST = ':not(#_u1):not(#_u2):not(#_u3):not(#_u4):not(#_u5)';   // podbija ważność ponad reguły gry (także te z !important)
const uiedRule = (sel, o, boost) => {
  const p = [];
  if (o.fs) p.push(`font-size:${o.fs}px!important`);
  if (o.ta) p.push(`text-align:${o.ta}!important`);
  if (o.dx || o.dy) p.push(`translate:${o.dx || 0}px ${o.dy || 0}px!important`);
  if (o.c) p.push(`color:${o.c}!important`);
  return p.length ? `${boost ? sel + UIED_BOOST : sel}{${p.join(';')}}` : '';
};
const uiedOk = s => { if (!s || typeof s !== 'string' || !s.trim()) return false; try { document.querySelector(s); return true; } catch (e) { return false; } };
const uiedApply = () => {
  for (const k in uiedData) if (!uiedOk(k)) delete uiedData[k];
  let st = document.getElementById('uied-css'); if (!st) { st = document.createElement('style'); st.id = 'uied-css'; document.head.appendChild(st); }
  st.textContent = Object.entries(uiedData).map(([s, o]) => uiedRule(s, o, true)).filter(Boolean).join('\n');
};
const uiedSave = () => { for (const k in uiedData) if (!uiedRule(k, uiedData[k])) delete uiedData[k]; try { localStorage.setItem(UIED_KEY, JSON.stringify(uiedData)); } catch (e) {} uiedApply(); };
uiedApply();
{
  document.head.insertAdjacentHTML('beforeend', '<style>'
    + '#uied{position:fixed;right:16px;top:70px;z-index:300;width:320px;padding:12px 14px;background:#1e1610;border:2px solid #000;box-shadow:inset 0 0 0 1px #5a4c32,0 8px 24px #000a;color:#f1e5cc;font:14px/1.35 "Cascadia Mono",Consolas,monospace;letter-spacing:0}'
    + '#uied.left{right:auto;left:16px}#uied *{font-family:inherit;letter-spacing:0}'
    + '#uied .uh{display:flex;align-items:center;gap:6px;margin-bottom:6px}#uied .uh b{flex:1;font-size:16px;color:#ecd29c}'
    + '#uied .us{color:#b3a083;font-size:13px;margin-bottom:8px}#uied .ur{display:flex;align-items:center;gap:6px;margin:6px 0}#uied .ur>span{width:52px;color:#b3a083}'
    + '#uied button{all:unset;cursor:url(assets/ui/cursor_t1_hover.png) 1 1,pointer;white-space:nowrap;padding:3px 8px;background:#3a2b1f;border:1px solid #000;box-shadow:inset 0 0 0 1px #5e4930;color:#f1e5cc;font-size:13px}#uied button:hover{background:#4a3a24}#uied button.on{background:#c8962e;color:#2a1808}'
    + '#uied button::before{display:none!important}#uied select,#uied textarea{width:100%;box-sizing:border-box;background:#120d08;color:#f1e5cc;border:1px solid #5e4930;font-size:12px}#uied textarea{height:110px;margin-top:6px}'
    + '#uied input[type=color]{width:36px;height:24px;padding:0;border:1px solid #000;background:none}#uied input[type=number]{width:56px;box-sizing:border-box;padding:2px 4px;background:#120d08;color:#f1e5cc;border:1px solid #5e4930;font:inherit;font-size:13px}#uied hr{border:0;border-top:1px dashed #5a4c32;margin:8px 0}'
    + '#uied-hl i.gl{border:0;background:#ff3ea5;box-shadow:0 0 0 1px #0006}#uied-hl i.gm{border:0;background:none;color:#ff3ea5;font:11px/1 monospace;text-shadow:1px 1px 0 #000;white-space:nowrap}#uied-hl{position:fixed;inset:0;pointer-events:none;z-index:299}#uied-hl i{position:fixed;box-sizing:border-box;border:2px solid #ffd23c;box-shadow:0 0 0 1px #000}#uied-hl i.hv{border:2px dashed #7fd6ff}'
    + 'body.uied-on,body.uied-on *{cursor:crosshair!important}body.uied-on #uied,body.uied-on #uied *{cursor:url(assets/ui/cursor_t1.png) 1 1,default!important}body.uied-on #uied button{cursor:url(assets/ui/cursor_t1_hover.png) 1 1,pointer!important}'
    + '</style>');
  let on = false, sel = '', cands = [], hov = null, drag = null, copied = '';
  // LINIE POMOCNICZE (jak w Figmie): przy przeciąganiu krawędzie i środek elementu przyciągają się (do 5 px) do krawędzi / środków rodzica,
  // przodków i sąsiadów; różowa linia = wyrównanie. Alt = bez przyciągania. Po przesunięciu strzałkami linie widać przez chwilę (bez przyciągania).
  let gl = [], glEnd = 0;
  const rc = r => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
  const refsOf = el => {
    const out = new Set(), par = el.parentElement;
    for (let a = par, k = 0; a && a !== document.body && k < 4; a = a.parentElement, k++) out.add(a);   // rodzic i przodkowie (środek panelu = symetria)
    const idA = el.closest('[id]:not(body)'); if (idA && idA !== el) out.add(idA);
    if (par) [...par.children].forEach(c => out.add(c));   // rodzeństwo
    if (par && par.parentElement) [...par.parentElement.children].forEach(c => out.add(c));   // rodzeństwo rodzica
    let moving = []; try { moving = [...document.querySelectorAll(sel)]; } catch (e) {}
    return [...out].filter(x => x !== el && !el.contains(x) && !moving.some(m => m === x || m.contains(x)) && !mine(x)).map(x => x.getBoundingClientRect()).filter(r => r.width > 2 && r.height > 2).slice(0, 80).map(rc);
  };
  // dopasowanie: najbliższa para (krawędź / środek elementu ↔ krawędź / środek odniesienia) w osi x i y; tol = próg przyciągania
  const align = (r, refs, tol) => {
    const xs = q => [q.l, (q.l + q.r) / 2, q.r], ys = q => [q.t, (q.t + q.b) / 2, q.b];
    let bx = null, by = null;
    for (const f of refs) { for (const a of xs(r)) for (const c of xs(f)) { const d = c - a; if (Math.abs(d) <= tol && (!bx || Math.abs(d) < Math.abs(bx))) bx = d; }
      for (const a of ys(r)) for (const c of ys(f)) { const d = c - a; if (Math.abs(d) <= tol && (!by || Math.abs(d) < Math.abs(by))) by = d; } }
    return [bx || 0, by || 0];
  };
  // linie dla dokładnych wyrównań (po przyciągnięciu): pionowe – od góry do dołu obu prostokątów, poziome – od lewej do prawej
  const lines = (r, refs) => {
    const out = [], xs = q => [q.l, (q.l + q.r) / 2, q.r], ys = q => [q.t, (q.t + q.b) / 2, q.b], seen = new Set();
    for (const f of refs) {
      for (const a of xs(r)) for (const c of xs(f)) if (Math.abs(c - a) < 0.6) { const k = 'v' + Math.round(c); if (seen.has(k)) continue; seen.add(k); out.push({ v: 1, x: c, a: Math.min(r.t, f.t), b: Math.max(r.b, f.b) }); }
      for (const a of ys(r)) for (const c of ys(f)) if (Math.abs(c - a) < 0.6) { const k = 'h' + Math.round(c); if (seen.has(k)) continue; seen.add(k); out.push({ v: 0, y: c, a: Math.min(r.l, f.l), b: Math.max(r.r, f.r) }); }
    }
    return out;
  };
  const box = document.createElement('div'); box.id = 'uied'; const hl = document.createElement('div'); hl.id = 'uied-hl';
  const mine = el => el && el.closest && el.closest('#uied,#uied-hl');
  // klasy stanu (zaznaczony, rzadkość…) pomijane w selektorze – zmiana ma obejmować grupę, nie jeden stan
  const STATE = /^(on|sel|hov|new|cur|lock|lk|dis|disabled|main|active|open|r\d|t\d|navflash)$/;
  const cls = el => [...el.classList].filter(c => !STATE.test(c)).map(c => '.' + CSS.escape(c)).join('');
  const nm = el => el.id ? '#' + CSS.escape(el.id) : cls(el);
  const count = s => { try { return document.querySelectorAll(s).length; } catch (e) { return 0; } };
  // selektor tylko dla tego jednego elementu: ścieżka w górę (tag + klasy, :nth-child gdy rodzeństwo jest takie samo)
  // aż do najbliższego przodka z id albo do chwili, gdy selektor pasuje do dokładnie 1 elementu
  const uniq = el => {
    const parts = []; let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cur.id) { parts.unshift('#' + CSS.escape(cur.id)); break; }
      let s = cur.tagName.toLowerCase() + cls(cur); const par = cur.parentElement;
      if (par && [...par.children].filter(c => c.matches(s)).length > 1) s += `:nth-child(${[...par.children].indexOf(cur) + 1})`;
      parts.unshift(s);
      if (count(parts.join(' > ')) === 1) break;
      cur = par;
    }
    let s = parts.join(' > ');
    // zakotwiczenie w najbliższym przodku z id – żeby selektor nie złapał później podobnego napisu na innym ekranie
    if (!s.startsWith('#')) { const a = cur && cur.parentElement && cur.parentElement.closest('[id]:not(body)'); if (a && count(`#${CSS.escape(a.id)} ${s}`) === 1) s = `#${CSS.escape(a.id)} ${s}`; }
    return count(s) === 1 ? s : '';
  };
  // kandydaci na grupę: najpierw „tylko ten element”, potem coraz szersze (rodzic > klasa, przodek z id, sama klasa)
  const candsOf = el => {
    const out = [], own = cls(el) || el.tagName.toLowerCase(), par = el.parentElement;
    if (el.id) out.push('#' + CSS.escape(el.id)); else { const u = uniq(el); if (u) out.push(u); }
    if (par && par !== document.body && nm(par)) out.push(`${nm(par)} > ${own}`);
    const anc = el.parentElement && el.parentElement.closest('[id]:not(body)');
    if (anc && anc !== par) out.push(`#${CSS.escape(anc.id)} ${own}`);
    if (cls(el)) out.push(cls(el));
    return [...new Set(out)].filter(s => count(s) > 0);
  };
  const steps = () => { const f = document.body.dataset.font; return /^(m6x11|pixelop|m5x7)$/.test(f) ? [16, 32, 48, 64] : f === 'pixeloid' ? [18, 27, 36, 45, 54] : null; };
  const first = () => { try { return sel && document.querySelector(sel); } catch (e) { return null; } };
  const curFs = () => { const o = uiedData[sel] || {}; if (o.fs) return o.fs; const el = first(); return el ? Math.round(parseFloat(getComputedStyle(el).fontSize)) : 16; };
  const set = (k, v) => { if (!sel) return; const o = uiedData[sel] = Object.assign({}, uiedData[sel]); if (v === '' || v == null || v === 0) delete o[k]; else o[k] = v; uiedSave(); draw(); };
  const draw = () => {
    const o = uiedData[sel] || {}, st = steps(), n = Object.keys(uiedData).length;
    box.innerHTML = `<div class="uh"><b>UI editor</b><button data-u="side" title="Move this window to the other side">⇄</button><button data-u="close">Done</button></div>`
      + `<div class="us">Hover and click any text. Drag it with the mouse or use arrows (Shift = 4 px). Pink lines = aligned (snaps within 5 px, hold Alt to drag freely). Esc = deselect / close.</div>`
      + (sel ? `<label class="us" style="display:block;margin:0">What changes (pick a wider group to change all similar)</label><select data-u="cand">${cands.map(s => { const n = count(s); return `<option value="${s.replace(/"/g, '&quot;')}"${s === sel ? ' selected' : ''}>${n === 1 ? 'Only this one' : 'All ' + n + ' similar'} · ${s}</option>`; }).join('')}</select>`
        + `<div class="ur"><span>Size</span><button data-u="fs" data-v="-1">−</button><input type="number" data-u="fsn" min="6" max="300" step="1" value="${curFs()}"> px<button data-u="fs" data-v="1">+</button>${o.fs ? '<button data-u="fs0">auto</button>' : ''}</div>`
        + `<div class="us" style="margin:0">${st ? `pixel font: only ${st.join(' / ')} px stay sharp` : 'any size'}</div>`
        + `<div class="ur"><span>Align</span>${[['left', 'Left'], ['center', 'Center'], ['right', 'Right'], ['', 'auto']].map(([v, t]) => `<button data-u="ta" data-v="${v}"${(o.ta || '') === v ? ' class="on"' : ''}>${t}</button>`).join('')}</div>`
        + `<div class="ur"><span>Move</span>x<input type="number" data-u="mvx" step="1" value="${o.dx || 0}">y<input type="number" data-u="mvy" step="1" value="${o.dy || 0}">${o.dx || o.dy ? '<button data-u="mv0">0</button>' : ''}</div>`
        + `<div class="ur"><span>Color</span><input type="color" data-u="c" value="${o.c || '#f1e5cc'}">${o.c ? '<button data-u="c0">auto</button>' : ''}</div>`
        + `<div class="ur"><button data-u="reset">Reset this group</button></div>` : '')
      + `<hr><div class="ur"><button data-u="copy">Copy CSS</button><button data-u="resetall">Reset all</button><small style="color:#b3a083">${n} group${n === 1 ? '' : 's'} changed</small></div>`
      + (copied ? `<div class="us" style="margin:4px 0 0">Copied – paste it to Claude in the chat.</div><textarea readonly>${copied}</textarea>` : '');
  };
  // ramki: przerywana – pod kursorem, złota – wszystkie elementy wybranej grupy
  const frame = () => {
    if (!on) return;
    let h = '';
    const add = (el, c) => { const r = el.getBoundingClientRect(); if (r.width || r.height) h += `<i class="${c}" style="left:${r.left - 2}px;top:${r.top - 2}px;width:${r.width + 4}px;height:${r.height + 4}px"></i>`; };
    if (sel) { try { document.querySelectorAll(sel).forEach(el => add(el, '')); } catch (e) {} }
    if (hov && document.contains(hov) && !drag) add(hov, 'hv');
    if (drag || Date.now() < glEnd) for (const g of gl) h += g.v ? `<i class="gl" style="left:${g.x}px;top:${g.a}px;width:1px;height:${g.b - g.a}px"></i>` : `<i class="gl" style="left:${g.a}px;top:${g.y}px;width:${g.b - g.a}px;height:1px"></i>`;
    if (drag && drag.moved) { const o = uiedData[sel] || {}, el = first(); if (el) { const r = el.getBoundingClientRect(); h += `<i class="gm" style="left:${r.left}px;top:${r.bottom + 6}px">x ${o.dx || 0} · y ${o.dy || 0}</i>`; } }   // podpis przesunięcia pod elementem
    hl.innerHTML = h; requestAnimationFrame(frame);
  };
  // domyślnie zaznaczony jest tylko kliknięty element; całą grupę wybiera się z listy Group
  const pick = el => { cands = candsOf(el); sel = cands.find(s => count(s) === 1) || cands[0] || ''; copied = ''; draw(); };
  const open = () => { if (on) return; on = true; document.body.classList.add('uied-on'); document.body.append(box, hl); draw(); requestAnimationFrame(frame); };
  const close = () => { endDrag(false); on = false; sel = ''; hov = null; copied = ''; document.body.classList.remove('uied-on'); box.remove(); hl.remove(); };
  window.uiedOpen = open;
  // przycisk w Panelu
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-dva="uied"]')) open(); });
  // w trybie edycji kliknięcia w grze tylko wybierają element (gra ich nie dostaje); pointerup NIE jest tu blokowany – kończy przeciąganie niżej
  for (const t of ['click', 'dblclick', 'mousedown', 'mouseup', 'contextmenu', 'dragstart']) addEventListener(t, e => { if (on && !mine(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  const putMove = (dx, dy) => { if (!sel) return; const o = uiedData[sel] = Object.assign({}, uiedData[sel], { dx, dy }); if (!dx) delete o.dx; if (!dy) delete o.dy; };
  // koniec przeciągania: zapis (albo cofnięcie do pozycji sprzed przeciągania – Esc w trakcie)
  const endDrag = cancel => { if (!drag) return; const d = drag; drag = null; gl = []; if (cancel) putMove(d.dx, d.dy); if (d.moved || cancel) { uiedSave(); draw(); } };
  addEventListener('pointerdown', e => {
    if (!on || mine(e.target) || e.button !== 0) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const el = e.target;
    let inSel = false; try { inSel = !!(sel && el.closest(sel)); } catch (er) {}
    if (!inSel) pick(el);
    if (!sel) return;
    const o = uiedData[sel] || {};
    const el0 = first(); drag = { x: e.clientX, y: e.clientY, dx: o.dx || 0, dy: o.dy || 0, moved: false, r0: el0 ? rc(el0.getBoundingClientRect()) : null, refs: el0 ? refsOf(el0) : [] }; gl = [];
  }, true);
  addEventListener('pointermove', e => {
    if (!on) return;
    if (drag) {
      if (!(e.buttons & 1)) { endDrag(false); return; }   // przycisk puszczony poza oknem – przeciąganie się kończy
      const mx = e.clientX - drag.x, my = e.clientY - drag.y;
      if (!drag.moved && Math.abs(mx) < 3 && Math.abs(my) < 3) return;   // drgnięcie przy kliknięciu nie przesuwa
      drag.moved = true; let nx = Math.round(drag.dx + mx), ny = Math.round(drag.dy + my);
      if (drag.r0) { const sh = (q, x, y) => ({ l: q.l + x, r: q.r + x, t: q.t + y, b: q.b + y }), r = sh(drag.r0, nx - drag.dx, ny - drag.dy);
        if (!e.altKey) { const [sx, sy] = align(r, drag.refs, 5); nx += Math.round(sx); ny += Math.round(sy); }   // przyciąganie do najbliższej linii
        gl = lines(sh(drag.r0, nx - drag.dx, ny - drag.dy), drag.refs); }
      putMove(nx, ny); uiedApply(); return;
    }
    hov = mine(e.target) ? null : e.target;
  }, true);
  addEventListener('pointerup', e => { if (!on) return; if (drag) endDrag(false); if (!mine(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('pointercancel', () => endDrag(true), true);
  addEventListener('blur', () => endDrag(false));
  // klawisze: strzałki przesuwają, Esc odznacza / zamyka; skróty gry (1–5, Q W E R, Esc → pauza) w tym czasie nie działają
  addEventListener('keydown', e => {
    if (!on || (e.key !== 'Escape' && e.target.closest && e.target.closest('#uied input,#uied select,#uied textarea'))) return;
    if (e.key === 'Escape' && document.activeElement && mine(document.activeElement)) document.activeElement.blur();   // Esc działa też z pola Copy CSS / listy Group
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); if (drag) endDrag(true); if (sel) { sel = ''; cands = []; copied = ''; draw(); } else close(); return; }   // Esc: przerywa przeciąganie (wraca na miejsce), potem odznacza, potem zamyka
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d && sel && !drag) { e.preventDefault(); const k = e.shiftKey ? 4 : 1, o = uiedData[sel] || {}; uiedData[sel] = Object.assign({}, o, { dx: (o.dx || 0) + d[0] * k, dy: (o.dy || 0) + d[1] * k }); uiedSave(); draw(); const el = first(); if (el) { gl = lines(rc(el.getBoundingClientRect()), refsOf(el)); glEnd = Date.now() + 900; } }   // linie wyrównania widoczne chwilę po ruchu strzałką
  }, true);
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-u]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
    const u = b.dataset.u, o = uiedData[sel] || {};
    if (u === 'close') close();
    else if (u === 'side') box.classList.toggle('left');
    else if (u === 'fs') { const c = curFs(), dir = +b.dataset.v, st = steps();
      const v = st ? (dir > 0 ? st.find(x => x > c) : [...st].reverse().find(x => x < c)) || c : Math.max(8, c + dir); set('fs', v); }
    else if (u === 'fs0') set('fs', 0);
    else if (u === 'ta') set('ta', b.dataset.v);
    else if (u === 'mv0') { uiedData[sel] = Object.assign({}, o); delete uiedData[sel].dx; delete uiedData[sel].dy; uiedSave(); draw(); }
    else if (u === 'c0') set('c', '');
    else if (u === 'reset') { delete uiedData[sel]; uiedSave(); draw(); }
    else if (u === 'resetall') { if (confirm('Reset all UI editor changes?')) { uiedData = {}; uiedSave(); draw(); } }
    else if (u === 'copy') {
      copied = `/* EDYTOR UI – zmiany do wpisania na stałe (layout: ${LAY}, font: ${document.body.dataset.font}) */\n` + Object.entries(uiedData).map(([s, x]) => uiedRule(s, x)).filter(Boolean).join('\n');
      try { navigator.clipboard.writeText(copied); } catch (er) {}
      draw(); const ta = box.querySelector('textarea'); if (ta) ta.select();
    }
  });
  box.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.u === 'cand') { sel = t.value; draw(); }
    else if (t.dataset.u === 'c') set('c', t.value);
    else if (t.dataset.u === 'fsn') { const v = Math.round(+t.value); if (v >= 6) set('fs', Math.min(300, v)); else draw(); }   // wpisana wielkość w px (Enter / wyjście z pola)
    else if (t.dataset.u === 'mvx' || t.dataset.u === 'mvy') { const o = uiedData[sel] || {}, v = Math.round(+t.value) || 0; putMove(t.dataset.u === 'mvx' ? v : o.dx || 0, t.dataset.u === 'mvy' ? v : o.dy || 0); uiedSave(); draw(); }   // wpisane przesunięcie w px
  });
  box.addEventListener('input', e => { if (e.target.dataset.u === 'c') { uiedData[sel] = Object.assign({}, uiedData[sel], { c: e.target.value }); uiedApply(); } });
}

// ===== EKRAN STARTOWY I PANEL PAUZY (Esc) =====
// EKRAN STARTOWY: pokazuje się po uruchomieniu gry, zanim gracz wybierze slot (save.js → SLOT = 0). Gdy slot jest wybrany, gra startuje od razu.
// Tło: scena areny (assets/ui/fight/bg_arena.png) skalowana CAŁKOWITĄ wielokrotnością tak, żeby przykryła okno; winieta; logo; menu na środku.
// Play – lista 3 slotów (SELECT CHARACTER): zajęty slot = portret, imię, poziom i klasa, akt i lokacja, czas gry; Play / kosz;
//   pusty slot = New Character (gra przeładowuje się na tym slocie i pokazuje wybór klasy). Kosz – pytanie, potem usunięcie zapisu slotu.
// Settings – te same ustawienia co w zakładce Settings (#body-set przeniesiony na chwilę do okienka). Credits – okienko z podziękowaniami.
// Quit – zamyka okno Electrona (w przeglądarce przycisku nie ma). Klawisze: Enter = główny przycisk, Esc = zamknięcie okienka / powrót.
// PANEL PAUZY: Esc w grze (gdy nie ma otwartego plecaka / Quests – te Esc zamyka jak dotąd). Gra NIE staje (walki, łowienie, cooldowny lecą dalej).
// Resume / Esc – zamknięcie; Settings – jak wyżej; Main Menu – zapis i powrót do ekranu startowego; Quit Game – zapis i zamknięcie okna (tylko Electron).
const GAME_VER = 'v0.1 demo';
const TITLE_BG = { img: ASSETS_DIR + '/ui/fight/bg_arena.png', w: 240, h: 160, top: 25 };   // dawne tło ekranu startowego (zostaje w eksporcie, ekran używa teraz biomów)
const TITLE_BIOMES = ['forest', 'lost_jungle', 'desert', 'tundra', 'volcano'], TITLE_STEP = 8000;   // tło ekranu startowego: Forest → Lost Jungle → Desert → Tundra → Volcano, potem znów od Forest; zmiana co 8 s
const TRASH_SVG = '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" width="24" height="24"><path fill="currentColor" d="M2 0h4v1h2v1H0V1h2zM1 3h6v5H1zM2 4v3h1V4zm3 0v3h1V4z"/></svg>';
const fmtPlayed = ms => { const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
const fmtAgo = t => { if (!t) return ''; const d0 = new Date(); d0.setHours(0, 0, 0, 0); const days = Math.ceil((d0 - t) / 864e5);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`; };
const CLASP = n => `url(${ASSETS_DIR}/ui/stats/${n}.svg)`;
// PRZYCISKI MENU: jedna lista dla podniesienia (CSS niżej) i dźwięku najechania – menu główne, lista postaci (Select Character), panel pauzy,
// przyciski okienek (Settings / Credits / Delete Character). Nowe przyciski w tym stylu dodawaj tutaj, żeby wygląd i dźwięk się nie rozjechały.
const TSCR_LIFT = ':is(.tmenu,.tslots,.trow) .tb';
// DŹWIĘK NAJECHANIA (Soft tick): raz przy wejściu kursora na przycisk, tylko mysz
function tscrHover(el) { el.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest(TSCR_LIFT); if (b && el.contains(b) && !b.contains(e.relatedTarget)) hoverSnd(); }); }
// wspólne style (klasa .tscr = ekran startowy i panel pauzy) – wstawiane raz
let tscrCss = false;
function addTscrCss() {
  if (tscrCss) return; tscrCss = true;
  document.head.insertAdjacentHTML('beforeend', '<style>'
    + '.tscr{position:fixed;inset:0;z-index:10000;overflow:hidden;color:var(--tx);font-family:"Pixelify Sans",sans-serif;user-select:none}'
    + '.tscr [hidden]{display:none!important}'   // menu / lista slotów przełączane atrybutem hidden
    + '.tscr .tb{position:relative;display:flex;align-items:center;justify-content:center;width:380px;height:min(64px,6vh);min-height:48px;padding:0;font:600 26px "Pixelify Sans",sans-serif;color:#f1e5cc;letter-spacing:1px;cursor:url(assets/ui/cursor_t1_hover.png) 1 1,pointer;'
    + 'background:linear-gradient(#3a2b1e,#2a1f15);border:3px solid #000;border-radius:0;box-shadow:inset 0 0 0 2px #5a4632,inset 0 -6px 0 #1c140d,0 4px 0 #000}'
    + '.tscr .tb:hover{color:#fff;box-shadow:inset 0 0 0 2px #c4a170,inset 0 -6px 0 #1c140d,0 4px 0 #000}'
    // MENU (ekran startowy, pauza) i LISTA POSTACI (Select Character): najechanie = przycisk lekko się podnosi (3 px, cień pod nim rośnie) zamiast podświetlenia;
    // bez strzałki – ::before to złote narożniki przycisku, zostają bez zmian
    + '.tscr ' + TSCR_LIFT + '{transition:transform .08s steps(2),box-shadow .08s steps(2)}'
    // podniesienie NATYCHMIAST (bez przejścia) – przy szybkim przejechaniu myszką przejście 80 ms nie zdążyło ruszyć przycisku; opadanie po zjechaniu zostaje płynne (80 ms)
    + '.tscr ' + TSCR_LIFT + ':hover{transition:none}'
    // BEZ DRGANIA: podniesiony przycisk odsłaniał dolne 3 px – kursor tam „spadał” z przycisku, przycisk opadał pod kursor i znowu się podnosił.
    // Niewidoczny pasek pod podniesionym przyciskiem (tylko przy najechaniu) trzyma najechanie, dopóki kursor jest w jego starym miejscu.
    + '.tscr ' + TSCR_LIFT + ':hover::after{content:"";position:absolute;left:-3px;right:-3px;top:-3px;bottom:-8px}'
    + '.tscr ' + TSCR_LIFT + ':hover{transform:translateY(-3px);box-shadow:inset 0 0 0 2px #5a4632,inset 0 -6px 0 #1c140d,0 7px 0 #000;color:#f1e5cc;border-color:#000}'   // border-color: ogólne button:hover w grze barwi ramkę – tu zostaje czarna
    + '.tscr ' + TSCR_LIFT + '.main:hover{box-shadow:inset 0 0 0 2px #f6e2b4,inset 0 -6px 0 #9a7a48,0 7px 0 #000;color:#1a1206}'
    + '.tscr .tslots .tb.del:hover{color:#e08a7a}'   // kosz: bez rozjaśniania ikony, tylko podniesienie
    + '.tscr .tb:active{transform:translateY(2px);box-shadow:inset 0 0 0 2px #c4a170,inset 0 -4px 0 #1c140d,0 2px 0 #000}'
    + '.tscr .tb.main{color:#1a1206;font-size:30px;background:linear-gradient(#e6c88e,#c4a170);box-shadow:inset 0 0 0 2px #f6e2b4,inset 0 -6px 0 #9a7a48,0 4px 0 #000}'
    + '.tscr .tb.main:hover{background:linear-gradient(#f0d8a4,#d2b07c)}.tscr ' + TSCR_LIFT + '.main:hover{background:linear-gradient(#e6c88e,#c4a170)}'
    + '.tscr ' + TSCR_LIFT + ':active{transform:translateY(1px);box-shadow:inset 0 0 0 2px #5a4632,inset 0 -4px 0 #1c140d,0 2px 0 #000}.tscr ' + TSCR_LIFT + '.main:active{box-shadow:inset 0 0 0 2px #f6e2b4,inset 0 -4px 0 #9a7a48,0 2px 0 #000}'   // wciśnięcie: przycisk w dół
    + '.tscr .tb.del{width:56px;height:56px;min-height:0;color:#e08a7a}.tscr .tb.del:hover{color:#ffb0a0}.tscr .tb.quit{color:#e8a090}'
    // okna z klamrami: grafitowe jak plecak
    + '.tscr .tframe{position:relative;background:#1c1c1e;border:3px solid #000;box-shadow:inset 0 0 0 2px #5a4c32,0 6px 0 #000}'
    + `.tscr .tframe::before{content:"";position:absolute;inset:-6px;pointer-events:none;background:${CLASP('clasp_top')} center top/180px 30px no-repeat,${CLASP('clasp_nd_tl')} left top/30px no-repeat,${CLASP('clasp_nd_tr')} right top/30px no-repeat,${CLASP('clasp_nd_bl')} left bottom/30px no-repeat,${CLASP('clasp_nd_br')} right bottom/30px no-repeat}`
    // okienka nad ekranem (Settings, Credits, pytania)
    + '.tscr .tdim{position:absolute;inset:0;z-index:2;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}'
    + '.tscr .twin{padding:30px 34px 26px;max-height:84vh;display:flex;flex-direction:column;gap:16px;user-select:text}'
    + '.tscr .twin h2{margin:0;text-align:center;font:700 28px Silkscreen,monospace;color:#ecd29c;letter-spacing:3px;text-shadow:3px 3px 0 #000}'
    + '.tscr .twin .tbody{overflow:auto;padding-right:6px}.tscr .twin p{margin:0 0 10px;font-size:18px;line-height:1.45;color:#d8ccb4}.tscr .twin p b{color:#ecd29c}'
    + '.tscr .twin .trow{display:flex;gap:14px;justify-content:center}.tscr .twin .tb{width:220px;height:52px;min-height:0;font-size:22px}'
    + '</style>');
}
// okienka nad ekranem (Settings / Credits / pytania) – wspólne dla ekranu startowego i pauzy
function tscrWins(root) {
  let win = null;
  const close = () => { if (!win) return; const bs = win.querySelector('#body-set'); if (bs) $('v-set').appendChild(bs); win.remove(); win = null; };
  const open = (title, body, btns) => { close();
    win = document.createElement('div'); win.className = 'tdim'; win.innerHTML = `<div class="twin tframe"><h2>${title}</h2><div class="tbody"></div><div class="trow">${btns}</div></div>`;
    if (typeof body === 'string') win.querySelector('.tbody').innerHTML = body; else win.querySelector('.tbody').appendChild(body);
    win.onclick = e => { if (e.target === win) close(); };   // klik obok okienka = zamknij
    root.appendChild(win); return win; };
  const settings = () => { open('Settings', $('body-set'), '<button class="tb main" data-t="back">Back</button>');
    win.querySelector('.twin').style.width = 'min(900px,90vw)'; renderSettings(); };
  const credits = () => open('Credits', `<div style="width:min(560px,80vw);text-align:center">`
    + `<p><b>Grindborn</b><br>Game design and code: Veyrill</p>`
    + `<p><b>Pixel art</b><br>Made with PixelLab</p>`
    + `<p><b>Music and sounds</b><br>Generated live in the game (Web Audio)</p>`
    + `<p><b>Fonts</b> (SIL Open Font License)<br>Pixelify Sans, Silkscreen, Teko, Alegreya Sans, Bebas Neue, Barlow Condensed, Bungee, Cascadia Mono, Pixeloid Sans (GGBotNet)<br>Pixel Operator by Jayvee Enaguas (CC0)<br>m5x7 and m6x11 by Daniel Linssen</p>`
    + `<p>Thank you for playing!</p></div>`, '<button class="tb main" data-t="back">Back</button>');
  // ustawienia: po kliknięciu odśwież zaznaczenie przycisków (render() gry nie rysuje Settings, gdy zakładka nie jest otwarta)
  root.addEventListener('click', e => { if (win && win.querySelector('#body-set') && e.target.closest('#body-set')) setTimeout(() => { if (win) renderSettings(); }, 0); });
  return { open, close, settings, credits, get win() { return win; } };
}
function showTitle() {
  if (SLOT) return;   // slot wybrany (po Play / New Character) – od razu gra
  addTscrCss();
  document.head.insertAdjacentHTML('beforeend', '<style>'
    + '#title{background:#141210}'
    // TŁO: biomy z listy TITLE_BIOMES, dwie warstwy – nowa wjeżdża nad starą (przenikanie 1,6 s), każda przesuwa się powoli w bok
    + '#title .tbgs{position:absolute;inset:0;overflow:hidden;z-index:0}'   // własny kontekst warstw – rosnący z-index biomów nie wychodzi nad menu
    + '#title .tbio{position:absolute;left:0;top:0;background-repeat:no-repeat;image-rendering:pixelated;transition:opacity 1.6s}#title .tbio.off{opacity:0}#title .tbio.now{transition:none}'
    // winieta łagodniejsza niż przy starym tle (rogi bez czarnych plam) + miękki cień za logo, żeby podpis był czytelny na jasnych biomach
    + '#title .tvig{position:absolute;inset:0;z-index:1;background:radial-gradient(ellipse 60% 70% at 50% 55%,rgba(0,0,0,.2) 0,rgba(0,0,0,.4) 70%,rgba(0,0,0,.55) 100%)}'
    + '#title .tvig::after{content:"";position:absolute;left:50%;top:28%;width:1100px;height:330px;margin:-165px 0 0 -550px;background:radial-gradient(closest-side,rgba(0,0,0,.55),rgba(0,0,0,0))}'
    + '#title .tin,#title .tslots,#title .tver{z-index:2}'
    + '#title .tin{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(5vh,54px)}'
    // LOGO: obrazek pixel art (assets/ui/logo_grindborn.png, 90×15, wariant A5 z mockups/logo/logo_A.html), skala całkowita liczona w logoFit()
    + '#title .tlogo{display:block;image-rendering:pixelated}'
    + '#title .tmenu{display:flex;flex-direction:column;gap:min(1.7vh,18px)}'
    + '#title .tver{position:absolute;bottom:18px;left:24px;color:#b3a083;font-size:18px;text-shadow:2px 2px 0 #000}'
    // SELECT CHARACTER: nagłówek + 3 paski slotów
    + '#title .tslots{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(4vh,44px)}'
    + '#title .thd{font:700 min(54px,5vh) Silkscreen,monospace;color:#ecd29c;letter-spacing:4px;text-shadow:4px 4px 0 #000,-3px 0 0 #000,3px 0 0 #000,0 -3px 0 #000,0 3px 0 #000}'
    + '#title .tlist{display:flex;flex-direction:column;gap:min(3vh,34px)}'
    + '#title .tslot{width:1000px;height:min(176px,16vh);min-height:124px;padding:0 30px;display:flex;align-items:center;gap:30px}'
    + '#title .tslot.empty{background:rgba(28,28,30,.72);box-shadow:inset 0 0 0 2px #3a332a,0 6px 0 #000}#title .tslot.empty::before{opacity:.45}'
    + '#title .tsn{width:30px;text-align:center;font:700 28px Silkscreen,monospace;color:#7a6a52}'
    + '#title .tport{width:min(128px,11vh);height:min(128px,11vh);flex:none;background:#2e2218;border:3px solid #000;box-shadow:inset 0 0 0 2px #463526;display:flex;align-items:center;justify-content:center}'
    + '#title .tport img{width:96px;height:96px;image-rendering:pixelated}#title .tport b{font:700 48px Silkscreen,monospace;color:#5a4c32;text-shadow:3px 3px 0 #000}'
    + '#title .tport img.tq{width:64px;height:64px;opacity:.55}'   // pusty slot: znak zapytania z gry (ui_question.png, 64 px = natywnie ×4) zamiast „+”
    + '#title .ttx{flex:1;font-size:21px;line-height:1.5;color:#f1e5cc}#title .ttx .tnm{font:600 34px "Pixelify Sans",sans-serif;color:#ecd29c;line-height:1.25}#title .ttx i{font-style:normal;color:#b3a083}'
    + '#title .tslot.empty .tnm{color:#b3a083}'
    + '#title .tgap{display:inline-block;width:18px}'   // odstęp między informacjami w slocie (zamiast kropki)
    + '#title .tbt{display:flex;gap:12px}#title .tslot .tb{height:56px;min-height:0;font-size:24px}#title .tslot .tb.main{width:200px;font-size:26px}#title .tslot .tb.new{width:268px}'
    + '#title .tback{position:absolute;left:60px;bottom:50px;width:200px;height:56px;min-height:0;font-size:24px}'
    + '</style>');
  // (logo: obrazek assets/ui/logo_grindborn.png zamiast napisu Silkscreen; klasa .tlogo zostaje, ale wygląd ma własny – patrz CSS wyżej)
  const ov = document.createElement('div'); ov.id = 'title'; ov.className = 'tscr';
  ov.innerHTML = `<div class="tbgs"><div class="tbio"></div><div class="tbio off"></div></div><div class="tvig"></div><div class="tin">`
    + `<div><img class="tlogo" src="${ASSETS_DIR}/ui/logo_grindborn.png" alt="GRINDBORN" draggable="false"></div>`   // (podpis „A COZY PIXEL RPG” usunięty)
    + `<div class="tmenu"><button class="tb main" data-t="play">Play</button><button class="tb" data-t="set">Settings</button>`
    + `<button class="tb" data-t="cred">Credits</button>${window.arenaApp ? '<button class="tb" data-t="quit">Quit</button>' : ''}</div></div>`
    + `<div class="tslots" hidden></div><div class="tver">${GAME_VER}${DEV ? ' · DEV' : ''}</div>`;
  document.body.appendChild(ov);
  const menu = ov.querySelector('.tin'), slots = ov.querySelector('.tslots'), W = tscrWins(ov);
  // logo: największa całkowita skala (1 px logo = k px ekranu), która mieści się w 60% szerokości i 16% wysokości okna (1920×1080 → ×11, 1280×720 → ×7)
  const logo = ov.querySelector('.tlogo');
  const logoFit = () => { const k = Math.max(2, Math.min(Math.floor(innerWidth * .6 / 90), Math.floor(innerHeight * .16 / 15)));
    logo.style.width = 90 * k + 'px'; logo.style.height = 15 * k + 'px'; };
  logoFit(); addEventListener('resize', logoFit);
  // TŁO – BIOMY Z LISTY TITLE_BIOMES (po ostatnim wraca do pierwszego): najmniejsza całkowita skala biomu (128x64), która przykrywa okno; nadmiar szerokości (P) = zakres przesuwu,
  // więc obrazek zawsze zakrywa cały ekran (bez czarnych pasów). Co TITLE_STEP ms następny biom wjeżdża nad poprzedni.
  const L = [...ov.querySelectorAll('.tbio')]; let bi = 0, cur = 0, z = 1;
  const size = () => { const W = innerWidth, H = innerHeight, k = Math.max(Math.ceil(W / 128), Math.ceil(H / 64));
    return { k, w: 128 * k, h: 64 * k, P: 128 * k - W, top: Math.round((H - 64 * k) / 2) }; };
  const pan = el => { const s = size(); el.style.width = s.w + 'px'; el.style.height = s.h + 'px'; el.style.top = s.top + 'px'; el.style.backgroundSize = `${s.w}px ${s.h}px`;
    if (el._pan) el._pan.cancel();
    el._pan = el.animate([{ transform: `translateX(${-s.P}px)` }, { transform: 'translateX(0)' }], { duration: TITLE_STEP + 2000, easing: `steps(${Math.max(1, s.P)})`, fill: 'forwards' }); };
  const setBio = (el, n) => el.style.backgroundImage = `url(${ASSETS_DIR}/biomes/biome_${TITLE_BIOMES[n]}.png)`;
  setBio(L[0], 0); pan(L[0]);
  const next = () => { if (!document.contains(ov)) return clearInterval(tm);
    bi = (bi + 1) % TITLE_BIOMES.length; const nx = L[1 - cur];
    nx.classList.add('now', 'off'); setBio(nx, bi); nx.style.zIndex = ++z; pan(nx);
    void nx.offsetWidth; nx.classList.remove('now', 'off');   // wymuszone przeliczenie stylu – przenikanie rusza od zera (bez requestAnimationFrame)
    cur = 1 - cur; };
  const tm = setInterval(next, TITLE_STEP);
  addEventListener('resize', () => pan(L[cur]));
  // lista slotów (rysowana od nowa po każdej zmianie, np. usunięciu postaci)
  const drawSlots = () => {
    slots.innerHTML = `<div class="thd">SELECT CHARACTER</div><div class="tlist">${Array.from({ length: SAVE_SLOTS }, (_, i) => { const n = i + 1, s = slotInfo(n);
      if (!s) return `<div class="tslot tframe empty"><div class="tsn">${n}</div><div class="tport"><img class="tq" src="${ASSETS_DIR}/ui/ui_question.png" alt="" draggable="false"></div>`
        + `<div class="ttx"><div class="tnm">Empty slot</div><i>Start a new adventure</i></div><div class="tbt"><button class="tb new" data-t="slot" data-n="${n}">New Character</button></div></div>`;
      const cls = s.cls[0].toUpperCase() + s.cls.slice(1), ago = fmtAgo(s.t);
      return `<div class="tslot tframe"><div class="tsn">${n}</div><div class="tport"><img src="${ASSETS_DIR}/hero/hero_${esc(s.cls)}.png" alt="" draggable="false"></div>`
        // bez aktu i biomu; zamiast kropek między informacjami – odstęp (.tgap)
        + `<div class="ttx"><div class="tnm">${esc(s.name)}</div><i>Level</i> ${s.lvl} ${cls}<br><i>Played ${fmtPlayed(s.played)}${ago ? '<span class="tgap"></span>' + ago : ''}</i></div>`
        + `<div class="tbt"><button class="tb main" data-t="slot" data-n="${n}">Play</button><button class="tb del" data-t="del" data-n="${n}" data-tip="Delete character">${TRASH_SVG}</button></div></div>`;
    }).join('')}</div><button class="tb tback" data-t="menu">Back</button>`;
  };
  let delN = 0;   // slot czekający na potwierdzenie usunięcia
  const act = {
    play: () => { drawSlots(); menu.hidden = true; slots.hidden = false; },
    menu: () => { slots.hidden = true; menu.hidden = false; },
    slot: b => chooseSlot(+b.dataset.n),   // przeładowanie gry na tym slocie (pusty slot → wybór klasy)
    del: b => { delN = +b.dataset.n; const s = slotInfo(delN); if (!s) return;
      W.open('Delete Character', `<p style="text-align:center">Delete <b>${esc(s.name)}</b> (Level ${s.lvl})?<br>This cannot be undone.</p>`,
        '<button class="tb" data-t="back">Cancel</button><button class="tb main" data-t="wipe">Delete</button>'); },
    wipe: () => { if (delN) deleteSlot(delN); delN = 0; W.close(); drawSlots(); },
    set: W.settings, cred: W.credits, back: W.close,
    quit: () => window.close()
  };
  ov.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b && act[b.dataset.t]) act[b.dataset.t](b); });
  tscrHover(ov);   // dźwięk najechania na przyciski menu i listy postaci
  // klawisze: Enter = główny przycisk (w menu: Play; na liście slotów: pierwszy zajęty slot), Esc = zamknij okienko / wróć do menu;
  // skróty gry (atak, zakładki…) są zablokowane, dopóki ekran jest widoczny
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea')) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); if (W.win) W.close(); else if (!slots.hidden) act.menu(); }
    else if (e.key === 'Enter') { e.preventDefault(); const m = (W.win || (slots.hidden ? menu : slots)).querySelector('.tb.main'); if (m && m.dataset.t !== 'wipe') m.click(); } }, true);   // usunięcia postaci nie da się potwierdzić Enterem
}
showTitle();
// PANEL PAUZY (Esc w grze)
let pauseEl = null, pauseW = null;
function closePause() { if (!pauseEl) return; pauseW.close(); pauseEl.remove(); pauseEl = pauseW = null; }
function openPause() {
  addTscrCss();
  if (!document.getElementById('pausecss')) document.head.insertAdjacentHTML('beforeend', '<style id="pausecss">'
    + '#pause .pdim{position:absolute;inset:0;background:rgba(10,8,6,.72)}'
    + '#pause .pwin{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:44px 50px 46px;display:flex;flex-direction:column;align-items:center;gap:18px}'
    + `#pause .pwin::before{background:${CLASP('clasp_top')} center top/180px 30px no-repeat,${CLASP('clasp_bot')} center bottom/180px 30px no-repeat,${CLASP('clasp_nd_tl')} left top/30px no-repeat,${CLASP('clasp_nd_tr')} right top/30px no-repeat,${CLASP('clasp_nd_bl')} left bottom/30px no-repeat,${CLASP('clasp_nd_br')} right bottom/30px no-repeat}`
    + '#pause h2{margin:0;text-align:center;font:700 40px Silkscreen,monospace;color:#ecd29c;letter-spacing:4px;text-shadow:4px 4px 0 #000,-3px 0 0 #000,3px 0 0 #000,0 -3px 0 #000,0 3px 0 #000}'
    + '#pause .psm{color:#b3a083;font-size:18px;text-align:center}'
    + '#pause .tmenu{display:flex;flex-direction:column;gap:18px}#pause .tmenu .tb{width:340px;height:60px;min-height:0;font-size:26px}#pause .tmenu .tb.main{font-size:28px}'
    + '</style>');
  pauseEl = document.createElement('div'); pauseEl.id = 'pause'; pauseEl.className = 'tscr';
  pauseEl.innerHTML = `<div class="pdim"></div><div class="pwin tframe"><h2>PAUSED</h2><div class="psm">Fights and timers keep running</div>`
    + `<div class="tmenu"><button class="tb main" data-t="res">Resume</button><button class="tb" data-t="set">Settings</button>`
    + `<button class="tb" data-t="menu">Main Menu</button>${window.arenaApp ? '<button class="tb quit" data-t="quit">Quit Game</button>' : ''}</div></div>`;
  document.body.appendChild(pauseEl); pauseW = tscrWins(pauseEl);
  const tip = $('tip'); if (tip) tip.style.display = 'none';   // dymek spod kursora nie zostaje nad panelem
  const act = {
    res: closePause, set: pauseW.settings, back: pauseW.close,
    menu: () => { saveGame(); try { sessionStorage.removeItem('arena_slot'); } catch (e) {} location.reload(); },   // zapis i powrót do ekranu startowego
    quit: () => { saveGame(); window.close(); }
  };
  pauseEl.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b && act[b.dataset.t]) act[b.dataset.t](b); });
  tscrHover(pauseEl);
}
// Esc: otwiera / zamyka panel pauzy. Gdy otwarty jest plecak / Quests, Esc zamyka je jak dotąd (obsługa wyżej), panel się nie otwiera.
// Bez slotu (ekran startowy), przy wyborze klasy i w polach tekstowych – nic. Dopóki panel jest otwarty, skróty gry są zablokowane.
addEventListener('keydown', e => {
  if (!SLOT || document.getElementById('clsov') || (e.target.closest && e.target.closest('input,textarea,select'))) return;
  if (pauseEl) { e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); if (pauseW.win) pauseW.close(); else closePause(); }
    else if (e.key === 'Enter' && !pauseW.win) { e.preventDefault(); closePause(); }
    return; }
  if (e.key !== 'Escape' || e.popClosed || document.body.matches('.pop-bag,.pop-q')) return;
  e.preventDefault(); e.stopImmediatePropagation(); openPause();
}, true);
export { CLASP, CLASSES, DISH_KEYS, GAME_VER, ITEM_REG, TITLE_BG, TRASH_SVG, UIED_BOOST, UIED_KEY, addTscrCss, btnKind, buffWasActive, closePause, clsIco, dexWas, fishH, fmtAgo, fmtHours, fmtPlayed, foodWas, itemId, matI, newBtn, openPause, pauseEl, pauseW, processOffline, redBg, regI, showClassPick, showTitle, spawnItem, strWas, tscrCss, tscrWins, uiedApply, uiedData, uiedOk, uiedRule, uiedSave, upgH };
