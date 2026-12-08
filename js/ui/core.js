import { __set_sayMute, floatText, flyMade, flyToInv, knowsDesign, sayMute } from './fishing_fx.js';
import { flashNav, matIco, wpnDmg } from './items.js';
import { render, say, toggleFishing } from './render.js';
import { CRAFT_EQ, TOKEN_UPG, DEV, SL, NAMES, RAR, ST, LOCS, ACTS, ALL_LOCS, ACT_START, DUN, DUNS, UPG, upgBranch, upgPos, SKILL_ICON_CENTER, MATS, FISH, FISH_LOCKED, R, I, P, UNIQUES, makeUnique, FIXED_ITEMS, makeFixed, FISH_SETS, GEAR_SETS, namesFor, devFlag, DEV_TIME, PANEL_KEY, setTimeOff } from '../data.js';
import { me, eq1, eq2, inv, G, up, upgTree, fishing, upgradeItem, equipPage, currentZoom, panX, panY, panMoved, panDrag, view, eloc, esel, dloc, dprog, busy, cdEnd, sellMode, drag, lastMob, showInfo, showDunUnlockMsg, dunMsgClosed, showNoRodMsg, buffStrEnd, lastMouseE, setEquipPage, setView, setEloc, setEsel, setDloc, setDprog, setBusy, setSellMode, setLastMouseE, setDrag, setPanDrag, setPanMoved, setPanX, setPanY, setCurrentZoom, setShowInfo, setLastMob, setShowDunUnlockMsg, setDunMsgClosed, setShowNoRodMsg, setCdEnd, setBuffStrEnd, buffDexEnd, setBuffDexEnd, foodBuff, setUpgradeItem, eact, actsUnlocked, setEact, setActsUnlocked, locUnlocked, setLocUnlocked, gear, der, ub, mstats, HP_MUL, ENEMY_HP, CRIT_K, CRIT_C, CRIT_CAP } from '../state.js';
import { hasRod, upgradeRod, upgradeGear, upgradeCost, makeRod, makeHook, isRod, isUpgradable, gearLevel, gearMaxLevel, previewGear, fishPower, canFish, ROD_TIERS, HOOK_TIERS } from '../fishing.js';
import { hit, armorRed, ARMOR_K } from '../combat.js';
import { loadGame, saveGame, resetSave, startAutosave, SAVE_KEY, SLOT, SAVE_SLOTS, slotInfo, chooseSlot, deleteSlot } from '../save.js';
import { headOf } from '../heads.js';   // środek głowy w sprite – okrągłe portrety (układ New)
import { playSkill, impactFx, deathFx, attackSnd, hitSnd, hurtSnd, hurtFx, readySnd, levelUpSnd, shineFx, getVol, setVol, typeSnd, btnSnd } from '../skillfx.js';   // animacje umiejętności + dźwięk walki, głośność (Settings → Sound volume)
import { startMusic, getMusVol, setMusVol } from '../music.js';   // muzyka w tle (5 utworów w pętli), głośność: Settings → Music volume
startMusic();

// Nazwa folderu z grafikami (obok index.html). Jeśli u Ciebie to "assety", zmień tutaj.
const ASSETS_DIR = 'assets';
// Grafiki broni w assets/weapon (nazwy plików bez .png): pixel art 16×16 (plik 64×64) – miecz, buława, topór.
// Grafika wynika z nazwy broni (Sword → miecz, Mace → młot, Axe → dwustronny topór; Dagger usunięty – stare → miecz); stare zapisy (sword_iron itp.) też dostają nową grafikę wg nazwy
const WEAPON_SPRITES = ['weapon_sword', 'weapon_mace', 'weapon_axe'];
const weaponSprite = i => WEAPON_SPRITES.includes(i.ic) ? i.ic : /Axe/.test(i.name || '') ? 'weapon_axe' : /Mace|Hammer/.test(i.name || '') ? 'weapon_mace' : 'weapon_sword';   // stary Dagger → miecz
// Grafiki amuletów w assets/amulet (nazwy plików bez .png). Amulet z dropu losuje jedną z nich.
const AMULET_SPRITES = ['amulet_emerald', 'amulet_frost', 'amulet_ruby'];
// Grafiki zbroi w assets/armor (nazwy plików bez .png) – pixel art 16×16, jak reszta przedmiotów.
// AKT 1: pixel art 16×16 (plik 64×64); grafika wynika z nazwy zbroi (Tunic / Chainmail / Cuirass), stare zapisy też dostają nową grafikę wg nazwy.
const ARMOR_SPRITES = ['armor_tunic', 'armor_chainmail', 'armor_cuirass', 'armor_plate', 'armor_scale', 'armor_brigandine'];   // akt 2: Plate Armor / Scale Mail / Brigandine
// Grafiki hełmów w assets/helm – AKT 1, pixel art 16×16; grafika wg nazwy (Hood / Cap / Helmet), stare zapisy (tile000…) też wg nazwy.
const HELM_SPRITES = ['helm_hood', 'helm_cap', 'helm_helmet', 'helm_knight', 'helm_drake', 'helm_shadow'];   // akt 2: Knight / Drake / Shadow Helm
// Grafiki pierścieni w assets/ring – AKT 1, pixel art 16×16; grafika wg nazwy (Band / Ring / Signet), stare zapisy (tile390…) też wg nazwy.
const RING_SPRITES = ['ring_band', 'ring_ring', 'ring_signet'];
// Grafiki talizmanów w assets/trinket – pixel art 16×16; grafika wg nazwy (Chalice / Stone of Hope / Lucky Clover).
// Stare zapisy (Talisman, Relic, Amulet of Fate – nazwy już nie losowane) dostają kamień.
const TRINKET_SPRITES = ['trinket_chalice', 'trinket_stone', 'trinket_clover'];
const trinketSprite = i => TRINKET_SPRITES.includes(i.ic) ? i.ic : /Chalice/.test(i.name || '') ? 'trinket_chalice' : /Clover/.test(i.name || '') ? 'trinket_clover' : 'trinket_stone';
const ringSprite = i => RING_SPRITES.includes(i.ic) ? i.ic : /Band/.test(i.name || '') ? 'ring_band' : /Signet/.test(i.name || '') ? 'ring_signet' : 'ring_ring';
const helmSprite = i => HELM_SPRITES.includes(i.ic) ? i.ic : /Knight Helm/.test(i.name || '') ? 'helm_knight' : /Drake Helm/.test(i.name || '') ? 'helm_drake' : /Shadow Helm/.test(i.name || '') ? 'helm_shadow' : /Hood/.test(i.name || '') ? 'helm_hood' : /Cap/.test(i.name || '') ? 'helm_cap' : 'helm_helmet';
const armorSprite = i => ARMOR_SPRITES.includes(i.ic) ? i.ic : /Plate Armor/.test(i.name || '') ? 'armor_plate' : /Scale Mail/.test(i.name || '') ? 'armor_scale' : /Brigandine/.test(i.name || '') ? 'armor_brigandine' : /Chainmail/.test(i.name || '') ? 'armor_chainmail' : /Cuirass/.test(i.name || '') ? 'armor_cuirass' : 'armor_tunic';
// Grafiki butów w assets/boots (nazwy plików bez .png). Buty z dropu losują jedną z nich.
const BOOTS_SPRITES = ['boots_leather', 'boots_steel', 'boots_fur'];
// Grafiki rękawic w assets/gloves (nazwy plików bez .png). Rękawice z dropu losują jedną z nich.
const GLOVES_SPRITES = ['gloves_leather', 'gloves_steel', 'gloves_fur'];
// Grafiki tarcz w assets/shield (nazwy plików bez .png). Tarcza z dropu losuje jedną z nich.
const SHIELD_SPRITES = ['shield_wood', 'shield_ruby', 'shield_emerald', 'shield_knight', 'shield_drake', 'shield_shadow'];   // akt 2: Knight / Drake / Shadow Shield

const $ = id => document.getElementById(id);
// BEZ EMOJI: gra nie pokazuje emoji (wyglądają jak z systemu, nie z gry). Dane i stare kody mają emoji jako zapasowe ikony – filtr usuwa je
// z całego wyświetlanego tekstu (ekrany, dymki, log, onerror). Zostają znaki typograficzne: strzałki, ↺, ✓, ✔, ★, ✦.
const EMO = '[\\u{1F000}-\\u{1FAFF}\\u{2600}-\\u{2604}\\u{2606}-\\u{26FF}\\u{2700}-\\u{2712}\\u{2715}-\\u{2725}\\u{2727}-\\u{27BF}\\u{2B50}\\u{2B55}\\u{231A}\\u{231B}\\u{23E9}-\\u{23FA}\\u{FE0F}\\u{200D}\\u{20E3}]';
const EMO_HAS = new RegExp(EMO, 'u'), EMO_CUT = new RegExp(`(?:${EMO})+ ?`, 'gu');   // emoji + jedna spacja po nim („🌲 Forest” → „Forest”)
const noEmo = t => (t && EMO_HAS.test(t) ? t.replace(EMO_CUT, '') : t);
const deEmoji = root => { if (root.nodeType === 3) { const v = noEmo(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; return; }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const v = noEmo(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } };
deEmoji(document.body);
new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') deEmoji(m.target); else m.addedNodes.forEach(n => (n.nodeType === 1 || n.nodeType === 3) && deEmoji(n)); } })
  .observe(document.body, { childList: true, subtree: true, characterData: true });
// UKŁAD „FULL SCREEN” (TEST, Settings → Layout): 5 kolumn na cały ekran – menu | ekwipunek | walka + plecak | Quests + DPS | Abilities.
// Włączony w localStorage 'arena_layout' = 'fs' (przełącznik przeładowuje stronę). Klasa body.lay-fs + przeniesienie paneli bocznych do kolumny #rcol.
// UKŁAD „NEW” (TEST, Settings → Layout, wg makiety mockups/uklad-walki.html): 1920×1080 – górny pasek | zakładki | postać + questy | widok zakładki | plecak + panel kontekstu | pasek XP.
// localStorage 'arena_layout' = 'new'. Klasa body.lay-new; istniejące elementy są tylko PRZENOSZONE do nowych kolumn (render() szuka ich po id, więc działa bez zmian).
// CZCIONKA (TEST, Settings → Font): pixel = Pixelify Sans (obecna), big = Pixelify Sans większa, mix = tekst Alegreya Sans + nagłówki i liczby Pixelify, clean = Alegreya Sans
const FONTS = [['pixel', 'Pixel'], ['big', 'Pixel large'], ['mix', 'Mixed'], ['clean', 'Clean'], ['cascadia', 'Cascadia Mono'], ['pixeloid', 'Pixeloid Sans'], ['pixelop', 'Pixel Operator'], ['m5x7', 'm5x7'], ['m6x11', 'm6x11']];   // cascadia – assets/fonts/CascadiaMono.ttf
// domyślna czcionka: m6x11 (tekst i liczby). Jednorazowo przestawia też wybór zapamiętany z testów (znacznik 'arena_font_v' = 3)
const FONT = (() => { try { if (localStorage.getItem('arena_font_v') !== '3') { localStorage.setItem('arena_font', 'm6x11'); localStorage.setItem('arena_numf', 'm6x11'); localStorage.setItem('arena_font_v', '3'); }
  const f = localStorage.getItem('arena_font'); return FONTS.some(x => x[0] === f) ? f : 'm6x11'; } catch (e) { return 'm6x11'; } })();
document.body.dataset.font = FONT;
// CZCIONKA LICZB (TEST, Settings → Number font): m6x11 jak tekst (domyślna) / Teko Num – Teko z cyframi równej szerokości / Bebas Neue / Barlow Condensed (assets/fonts, SIL OFL) dla liczb – statystyki, podgląd przeciwnika, złoto, XP, paski HP, liczby obrażeń;
// tekst zostaje w czcionce z „Font”. localStorage 'arena_numf' = 'teko' / 'bebas' / 'barlow' / 'cascadia' (bez zmiany)
// TŁO STRONY (TEST, Settings → Background, układ New): ściana z cegieł z pochodniami (domyślnie, wariant F1 z mockups/tlo/tla.html), czarne albo kolor palety; localStorage 'arena_bgk'
const BGKS = [['brick', 'Brick wall'], ['bricks2', 'Small bricks'], ['blocks', 'Stone blocks'], ['cobble', 'Cobblestone'], ['diamond', 'Diamond tiles'], ['stitch', 'Stitch'], ['black', 'Black'], ['palette', 'Palette color']];
document.body.dataset.bgk = (() => { try { const v = localStorage.getItem('arena_bgk'); return BGKS.some(x => x[0] === v) ? v : 'brick'; } catch (e) { return 'brick'; } })();
// ODZNAKA POZIOMU NA PASKU XP (TEST, Settings → Level badge, układ New): 'circle' = dotychczasowe koło, a–h = ramki z PixelLab (assets/ui/level); localStorage 'arena_lvb'
const LVBS = [['circle', 'Circle'], ['a', 'A'], ['b', 'B'], ['c', 'C'], ['d', 'D'], ['e', 'E'], ['f', 'F'], ['g', 'G'], ['h', 'H']];
document.body.dataset.lvb = (() => { try { const v = localStorage.getItem('arena_lvb'); return LVBS.some(x => x[0] === v) ? v : 'd'; } catch (e) { return 'd'; } })();
// CZCIONKA LICZBY POZIOMU W RAMCE (TEST, Settings → Level number): Silkscreen Bold / Bungee / jak reszta liczb; localStorage 'arena_lvf'
const LVFS = [['silk', 'Silkscreen'], ['bungee', 'Bungee'], ['num', 'Same as numbers']];
document.body.dataset.lvf = (() => { try { const v = localStorage.getItem('arena_lvf'); return LVFS.some(x => x[0] === v) ? v : 'silk'; } catch (e) { return 'silk'; } })();
// OZDOBNE ROGI PANELI (Settings → Corner ornaments, układ New): 'on' (domyślnie) / 'off' = dawne romby; localStorage 'arena_orn'
document.body.dataset.orn = (() => { try { return localStorage.getItem('arena_orn') === 'off' ? 'off' : 'on'; } catch (e) { return 'on'; } })();
// PRĘDKOŚĆ WALKI: 1 / 1.5 / 2 / 2.5 / 3× – krótsze pauzy między ruchami i szybsze animacje umiejętności; balans bez zmian (te same ciosy i tury).
// PODSTAWA = 1.5x (FSPD_BASE, 2026-12-07) – zwykła prędkość walki, bez przycisku; dawne 1x nie istnieje. Przyciski = stopnie odblokowane story questami
// (FSPD_UNL = klucz w STORY): spd15 „Reach level 10” → 2x, spd2 „Defeat Spiderling” → 2.5x, spd25 „Reach 80 Strength or Dexterity” → 3x (spd3 nieużywany, 3.5x usunięte).
// Wybór zapisany w postaci (me.fspd); przyciski obok Auto (render.js). window.FIGHT_SPD = prędkość w użyciu (ustawiana przy każdym render()).
const FSPDS = [1.5, 2, 2.5, 3];
const FSPD_BASE = 1.5;
const FSPD_UNL = { 2: 'spd15', 2.5: 'spd2', 3: 'spd25' };
window.FIGHT_SPD = FSPD_BASE;
// ORNAMENTY PANELU STATYSTYK (TEST, Settings → Stats ornaments, układ New): clasp (domyślnie) / rule / step / off; localStorage 'arena_storn'
const STORNS = [['clasp', 'Clasp'], ['rule', 'Rule'], ['step', 'Step'], ['off', 'Off']];
// TŁO WALKI (TEST, Settings → Fight background, układ New): loc (domyślnie – tło wg lokacji, body[data-floc]; lokacja bez własnego tła = classic) / classic (gradienty) / bricks / dungeon / arena – pikselowe obrazy assets/ui/fight/bg_*.png; localStorage 'arena_fbg'
const FBGS = [['loc', 'By location'], ['classic', 'Classic'], ['bricks', 'Bricks'], ['dungeon', 'Dungeon'], ['arena', 'Arena'], ['forest', 'Forest'], ['olive', 'Olive forest'], ['plum', 'Plum forest']];
document.body.dataset.fbg = (() => { try { const v = localStorage.getItem('arena_fbg'); return FBGS.some(x => x[0] === v) ? v : 'loc'; } catch (e) { return 'loc'; } })();
document.body.dataset.storn = (() => { try { const v = localStorage.getItem('arena_storn'); return STORNS.some(x => x[0] === v) ? v : 'clasp'; } catch (e) { return 'clasp'; } })();
// TŁO PASSIVES (TEST, Settings → Passives background, 2026-12-08, makieta mockups/passives-tlo): now = dawny fiolet z kropkami (CSS),
// pozostałe rysowane pikselowo na canvasie (1 piksel = 3 px) pod rozmiar planszy; tło stoi w miejscu przy przesuwaniu drzewka; localStorage 'arena_pbg'
const PBGS = [['now', 'Classic'], ['sky', 'Night sky'], ['stone', 'Stone floor'], ['wood', 'War table'], ['parch', 'Parchment'], ['rune', 'Rune circle'], ['dusk', 'Dusk'], ['cave', 'Crystal cave']];
document.body.dataset.pbg = (() => { try { const v = localStorage.getItem('arena_pbg'); return PBGS.some(x => x[0] === v) ? v : 'now'; } catch (e) { return 'now'; } })();
const pbgCache = {};
function pbgDraw(k, W, H) {
  const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const dith = (x, y, t) => t > BAY[(y & 3) * 4 + (x & 3)];   // dithering Bayera 4×4: true = drugi kolor (t 0..1)
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const sx = W / 150, sy = H / 146, n = a => Math.round(a * sx * sy);   // makieta 150 × 146 px – pozycje i liczby elementów skalowane do planszy
  const vign = (px, py, m = 1) => { const dx = (px - W / 2) / (W / 2), dy = (py - H / 2) / (H / 2); return Math.max(0, Math.min(1, (Math.hypot(dx, dy) - .55) * 1.6 * m)); };
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d'), d = ctx.createImageData(W, H);
  const put = (px, py, col) => { px |= 0; py |= 0; if (px < 0 || py < 0 || px >= W || py >= H) return; const i = (py * W + px) * 4, q = hex(col); d.data[i] = q[0]; d.data[i + 1] = q[1]; d.data[i + 2] = q[2]; d.data[i + 3] = 255; };
  const all = f => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, f(x, y)); };
  const r = rng(7);
  if (k === 'sky') {   // nocne niebo: granat, mgławica z ditheringu, gwiazdy
    all((x, y) => { const neb = Math.max(0, 1 - Math.hypot((x - 40 * sx - y * .5) / (34 * sx), (y - 50 * sy) / (60 * sy))) * .8 + Math.max(0, 1 - Math.hypot((x - 120 * sx) / (40 * sx), (y - 110 * sy) / (30 * sy))) * .6;
      let q = dith(x, y, y / H * .9) ? '#1a1530' : '#121a2c'; if (dith(x, y, neb * .7)) q = '#2a2348'; if (dith(x, y, neb * .35 - .05)) q = '#3a2f5c'; if (dith(x, y, vign(x, y))) q = '#0b0d18'; return q; });
    for (let i = 0; i < n(170); i++) { const x = r() * W, y = r() * H, b = r(); put(x, y, b > .85 ? '#fff4d0' : b > .5 ? '#9fb0d8' : '#5d6890'); }
    for (let i = 0; i < n(9); i++) { const x = r() * W | 0, y = r() * H | 0; [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b], j) => put(x + a, y + b, j ? '#8aa0d0' : '#ffffff')); }
  } else if (k === 'stone') {   // kamienna posadzka: płyty z fugą, pęknięcia
    const T = 18, tone = {};
    all((x, y) => { const row = Math.floor(y / T), off = row % 2 ? T / 2 : 0, col = Math.floor((x + off) / T), key = row + ',' + col; if (!(key in tone)) tone[key] = r();
      const lx = (x + off) % T, ly = y % T, t = tone[key]; let q = t > .66 ? '#2c2a30' : t > .33 ? '#28262c' : '#252328';
      if (lx === 0 || ly === 0) q = '#141216'; else if (lx === 1 || ly === 1) q = '#36333b'; if (dith(x, y, vign(x, y, 1.2))) q = '#121014'; return q; });
    for (let i = 0; i < n(7); i++) { let x = r() * W | 0, y = r() * H | 0; for (let s2 = 0; s2 < 9; s2++) { put(x, y, '#18161b'); x += r() > .5 ? 1 : 0; y += r() > .4 ? 1 : -1; } }
  } else if (k === 'wood') {   // stół wojenny: deski ze słojami, łączenia, gwoździe
    const P = 12, pl = []; for (let i = 0; i <= H / P; i++) pl.push({ o: r() * 40, t: r(), cut: (20 + r() * 110) * sx | 0 });
    all((x, y) => { const p = pl[Math.floor(y / P)], ly = y % P, g = Math.sin((x + p.o) / 9 + ly * 1.3 + Math.sin(x / 23) * 2);
      let q = p.t > .5 ? '#3a2a1e' : '#35261b'; if (g > .75) q = '#2e2017'; else if (g < -.85) q = '#433022';
      if (ly === 0) q = '#160f0a'; if (ly === 1) q = '#4a3626'; if (x === p.cut && ly) q = '#160f0a'; if (dith(x, y, vign(x, y, 1.1))) q = '#170f0a'; return q; });
    for (let i = 0; i < H / P; i++) [pl[i].cut + 3, pl[i].cut - 4].forEach(nx => { const ny = i * P + 4; put(nx, ny, '#6b5a4a'); put(nx + 1, ny, '#2a1d14'); put(nx, ny + 1, '#2a1d14'); });
  } else if (k === 'parch') {   // pergamin: jasny papier, plamy, przypalone brzegi
    all((x, y) => { const st = Math.max(0, 1 - Math.hypot((x - 30 * sx) / (25 * sx), (y - 100 * sy) / (20 * sy))) + Math.max(0, 1 - Math.hypot((x - 118 * sx) / (22 * sx), (y - 35 * sy) / (18 * sy)));
      let q = '#b9a27a'; if (dith(x, y, .25 + Math.sin(x / 7 + y / 11) * .1)) q = '#b29a71'; if (dith(x, y, st * .6)) q = '#a68c62';
      const v = vign(x, y, 1.6); if (dith(x, y, v)) q = '#8a6c45'; if (dith(x, y, v - .45)) q = '#4a3420'; return q; });
    for (let i = 0; i < n(120); i++) put(r() * W, r() * H, '#9c8459');
  } else if (k === 'rune') {   // runiczny krąg: łupek, koncentryczne kręgi i znaki (środek nisko, jak Battle Ready po otwarciu drzewka)
    const cx = W / 2, cy = H * .82, u = Math.min(sx, sy);
    all((x, y) => { const dd = Math.hypot(x - cx, y - cy); let q = dith(x, y, .3) ? '#1c1b22' : '#1a1920';
      if (dith(x, y, Math.max(0, 1 - dd / (55 * u)) * .8)) q = '#23222c';
      [40, 46, 85, 88, 130].forEach((R, j) => { if (Math.abs(dd - R * u) < .55) q = j === 1 || j === 3 ? '#34313f' : '#2b2935'; });
      const a = Math.atan2(y - cy, x - cx), tick = Math.abs(((a / Math.PI * 24) % 1 + 1) % 1 - .5) < .07;
      if (dd > 40 * u && dd < 46 * u && tick) q = '#4a4458'; if (dith(x, y, vign(x, y))) q = '#111016'; return q; });
    for (let i = 0; i < n(40); i++) put(r() * W, r() * H, '#3b3747');
  } else if (k === 'dusk') {   // zmierzch nad polem bitwy: gradient nieba, wzgórza, iskry, flagi
    const hill = x => 112 * sy + Math.sin(x / 13) * 6 + Math.sin(x / 5) * 2, hill2 = x => 124 * sy + Math.sin(x / 9 + 2) * 5;
    all((x, y) => { const t = y / H; let q = '#1b1426'; if (dith(x, y, (t - .3) * 1.6)) q = '#2b1a2e'; if (dith(x, y, (t - .6) * 2.2)) q = '#4a2630';
      if (y > hill(x)) q = '#140f18'; if (y > hill2(x)) q = '#0d0a10'; if (dith(x, y, vign(x, y) * .8)) q = '#0f0b14'; return q; });
    for (let i = 0; i < n(40); i++) { const x = r() * W, y = (40 + r() * 80) * sy; put(x, y, r() > .5 ? '#ff9a4a' : '#d0603a'); if (r() > .6) put(x, y + 1, '#7a3028'); }
    [[22 * sx | 0, 1], [128 * sx | 0, -1]].forEach(([fx, s2]) => { const by = hill(fx) | 0; for (let q = 0; q < 14; q++) put(fx, by - q, '#0d0a10'); for (let q = 0; q < 6; q++) for (let j = 0; j < 4 - (q > 3); j++) put(fx + s2 * (1 + j), by - 13 + q, '#0d0a10'); });
  } else if (k === 'cave') {   // jaskinia: ciemna skała, kryształy przy brzegach
    all((x, y) => { const v = Math.sin(x / 6 + Math.sin(y / 9) * 2) + Math.sin(y / 7 + x / 15); let q = v > 1 ? '#1d1f26' : v < -1 ? '#15161c' : '#191a21'; if (dith(x, y, vign(x, y, 1.3))) q = '#0e0f13'; return q; });
    const cr = (bx, by, h, dir) => { for (let q = 0; q < h; q++) { const w = Math.max(0, 2 - (q > h - 3 ? q - (h - 3) : 0)); for (let j = -w; j <= w; j++) put(bx + j + (dir * q / 3 | 0), by - q, j < 0 ? '#3fb0a0' : j === 0 ? '#9ef0dc' : '#1f6e68'); } };
    [[8, 140, 14, -1], [15, 143, 9, 1], [138, 30, 12, 1], [144, 36, 7, -1], [130, 144, 10, -1], [4, 40, 8, 1]].forEach(([x, y, h, dir]) => cr(x * sx | 0, y * sy | 0, h, dir));
    for (let i = 0; i < n(30); i++) put(r() * W, r() * H, '#2a4a50');
  }
  ctx.putImageData(d, 0, 0); return c.toDataURL();
}
// nakłada wybrane tło na planszę Passives (el = #treeContainer); 'now' = tło z CSS
function paintTreeBg(el) {
  if (!el) return; const k = document.body.dataset.pbg;
  if (k === 'now' || !el.classList.contains('fan')) { el.style.background = ''; el.style.imageRendering = ''; delete el.dataset.pbgKey; return; }
  const W = Math.ceil(el.clientWidth / 3), H = Math.ceil(el.clientHeight / 3); if (!W || !H) return;
  const key = k + W + 'x' + H; if (el.dataset.pbgKey === key) return;
  const url = pbgCache[key] || (pbgCache[key] = pbgDraw(k, W, H));
  el.dataset.pbgKey = key; el.style.imageRendering = 'pixelated';
  el.style.background = `#000 url(${url}) 0 0 / ${W * 3}px ${H * 3}px no-repeat`;
}
// RAMKI SLOTÓW EKWIPUNKU (TEST, Settings → Slot frames, układ New): 'on' (domyślnie) = ramki PixelLab w kolorze rzadkości, 'off' = dawne sloty; localStorage 'arena_slotf'
document.body.dataset.slotf = (() => { try { return localStorage.getItem('arena_slotf') === 'off' ? 'off' : 'on'; } catch (e) { return 'on'; } })();
const NUMFS = [['teko', 'Teko'], ['bebas', 'Bebas Neue'], ['barlow', 'Barlow Condensed'], ['pixeloid', 'Pixeloid Sans'], ['pixelop', 'Pixel Operator'], ['m5x7', 'm5x7'], ['m6x11', 'm6x11'], ['cascadia', 'Same as text']];
document.body.dataset.numf = (() => { try { const v = localStorage.getItem('arena_numf'); return NUMFS.some(x => x[0] === v) ? v : 'm6x11'; } catch (e) { return 'm6x11'; } })();   // domyślnie m6x11 (jak tekst)
// ROZMIAR LEWEGO MENU (Settings → Menu size, układ New, tylko okno > 1700×760): s = Small / m = Medium (domyślnie) / l = Large; localStorage 'arena_navsz', CSS w index.html
const NAVSZS = [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']];
document.body.dataset.navsz = (() => { try { const v = localStorage.getItem('arena_navsz'); return NAVSZS.some(x => x[0] === v) ? v : 'm'; } catch (e) { return 'm'; } })();
// PALETA: tylko Cottage (zmienne w index.html, body.lay-new); dawny wybór 'arena_pal' usunięty
try { localStorage.removeItem('arena_pal'); localStorage.removeItem('arena_pal_v'); } catch (e) {}
const LAY = (() => { try { return localStorage.getItem('arena_layout') || 'classic'; } catch (e) { return 'classic'; } })();
const LAY_FS = LAY === 'fs', LAY_NEW = LAY === 'new';
if (LAY_NEW) {
  document.body.classList.add('lay-new');
  const w = document.querySelector('.wrap'), main = w && [...w.children].find(e => e.tagName === 'DIV' && !e.id && e.querySelector('#fightbox, #invcard'));
  const eqCard = w && [...w.children].find(e => e.classList.contains('card') && e.querySelector('#slots'));
  if (w && main && eqCard) {
    main.id = 'mcol';
    const mk = (tag, id, html = '') => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; return e; };
    // A – górny pasek: logo, poziom / XP (tekst), buffy, Skill Points, złoto
    // A – górny pasek: logo, głowa, poziom + pasek XP pod nim, złoto (buffy i Skill Points schowane – SP widać w Passives)
    const top = mk('header', 'topbar', `<div class="tlogo">GRINDBORN</div><div id="tb-who"></div><div id="tb-buffs"></div><span class="tsp"></span><div id="tb-cur"></div>`);
    w.prepend(top);
    $('tb-who').append($('lvl')); $('tb-buffs').append($('buffs-container')); $('tb-cur').append($('sp'), $('gold'));
    // pasek XP: pod walką, przyklejony do dołu ekranu (środkowa kolumna), nad jego środkiem obecny poziom; tekst poziomu w górnym pasku schowany
    { const xp = eqCard.querySelector('.xpbar'); if (xp) { const d = mk('div', 'xpdock', '<div id="xplv"></div>'); xp.insertAdjacentHTML('beforeend', '<span id="xptx"></span>'); d.append(xp); main.append(d); } }
    // C – lewa kolumna: okno ekwipunku, a pod nim zawsze widoczne statystyki
    const l = mk('div', 'lcol'); eqCard.before(l);
    l.append(eqCard, mk('div', 'stats-tab', '<div class="stnew stsheet"></div>'));
    // OKNO WYSKAKUJĄCE (prawy dolny róg, nad paskiem przycisków): plecak albo lista questów – otwierane przyciskami Backpack / Quests z paska
    const pop = mk('div', 'popwin', '<button class="popx">X</button>'); w.appendChild(pop); pop.append($('invcard'), $('quest-side'), mk('div', 'qlocked', 'Quests unlock at level 5.'));
    $('invcard').append(mk('div', 'invfoot')); $('invfoot').append($('sellbtn')); $('stats-tab').append($('gold'));   // ZŁOTO (2026-12-03): prawy dolny róg okna statystyk – zawsze widoczne, bez otwierania plecaka   // Sell w prawym dolnym rogu okna plecaka (X zajmuje prawy górny)
    $('invcard').prepend(mk('div', 'bagbar'));   // pusty pas u góry okna plecaka na X (X nie wchodzi na sloty)
    eqCard.id = 'eqcard'; eqCard.firstElementChild.classList.add('eqhead');   // górny wiersz okna postaci: przyciski stron 1 / 2
    // PRZEŁĄCZNIK STRON (układ New): „‹ COMBAT ›” / „‹ FISHING ›” ze strzałkami i kropkami stron zamiast przycisków 1 / 2 (obie strzałki przełączają na drugą stronę)
    eqCard.firstElementChild.insertAdjacentHTML('beforeend', `<div class="eqsw"><div class="eqsw-row"><button class="eqsw-a" data-dir="-1">&lt;</button><span class="eqsw-t">COMBAT</span><button class="eqsw-a" data-dir="1">&gt;</button></div><div class="eqsw-dots"><i class="on"></i><i></i></div></div>`);
    eqCard.querySelectorAll('.eqsw-a').forEach(b => { b.onclick = () => window.setEquipPage(equipPage === 1 ? 2 : 1); });
    $('invcard').querySelector('h2').insertAdjacentHTML('afterend', '<div id="bagtabs"></div>');
    // F – prawa kolumna: wybór aktu / ryby, Training (licznik umiejętności), damage meter (w walce)
    const r = mk('div', 'rcol'); w.appendChild(r); r.append($('act-side'), $('fish-side'), $('xp-side'), $('dps-side'));   // Training nad damage meterem
    // PASEK PRZYCISKÓW (dół prawej kolumny): Backpack i Quests otwierają okno wyskakujące; czerwona kropka na Quests = quest do odebrania
    r.append(mk('div', 'dock', `<button id="lpc" data-lp="bag"><img src="${ASSETS_DIR}/materials/light_bag.png" alt="Backpack" draggable="false"></button>`
      + `<button id="lpq" data-lp="quests"><img src="${ASSETS_DIR}/materials/upgrade_token.png" alt="Quests" draggable="false"><i></i></button>`));   // ikony 16 px ×3
    // D – walka: ramki postaci (głowa, imię, HP, Rage) w górnych rogach areny
    const fb = $('fightbox');
    const sides = fb.querySelectorAll('.arena>div');
    // .ufb ma też klasę arena – paski HP / Rage zachowują swoje style (.arena .bar); querySelector('.arena') nadal znajduje właściwą arenę (jest wcześniej w DOM)
    const uf = (id, side) => { const f = mk('div', id, '<div class="ufpf"><i class="hd"></i></div><div class="ufb arena"></div>'); f.className = 'uf'; fb.appendChild(f);
      const b = f.querySelector('.ufb'), d = sides[side]; if (d) [...d.children].filter(e => !e.classList.contains('fig')).forEach(e => b.appendChild(e)); return f; };
    uf('uf1', 0); uf('uf2', 2);   // 0 = gracz, 2 = przeciwnik (1 = napis VS)
    if (sides[1]) sides[1].textContent = '';   // bez napisu „VS” między walczącymi (odstęp zostaje)
  }
}
// PORTRET Z GŁOWĄ (układ New): tło = sprite ×k, przesunięte tak, żeby środek głowy (js/heads.js) był w środku kółka o promieniu R
const setHead = (el, path, k, R) => { if (!el || !path) return; const p = String(path).replace(/\.png$/, ''), [cx, cy] = headOf(p);
  const bg = `url(${ASSETS_DIR}/${p}.png)`; if (el.dataset.hp === p) return; el.dataset.hp = p;
  el.style.backgroundImage = bg; el.style.backgroundSize = `${32 * k}px ${32 * k}px`;
  el.style.backgroundPosition = `${Math.round(R - (cx + .5) * k)}px ${Math.round(R - (cy + .5) * k)}px`; };
// PASEK PRZYCISKÓW (układ New): Backpack / Quests otwierają okno wyskakujące w prawym dolnym rogu; drugi klik albo Esc – zamyka
// okno przyklejone prawym dolnym rogiem do lewego górnego rogu klikniętej ikony (plecak przy ikonie plecaka, questy przy ikonie tokena); X lub Esc – zamyka
let popKey = null, popClosing = null;
const popPlace = () => { const w = $('popwin'), b = popKey && document.querySelector(`#dock [data-lp="${popKey}"]`); if (!w || !b) return; const r = b.getBoundingClientRect();
  w.style.right = Math.max(4, innerWidth - r.left + 7) + 'px'; w.style.bottom = Math.max(4, innerHeight - r.top + 7) + 'px'; };   // prawy dolny róg okna 7 px od lewego górnego rogu ikony
const popSet = k => { const was = popKey, w0 = $('popwin');
  if (was === 'bag' && k !== 'bag' && sellMode) { setSellMode(false); render(); }   // TRYB SPRZEDAŻY: zamknięcie plecaka (X, Esc, ikona, przełączenie na Quests) wyłącza Sell
  // ZAMYKANIE (X, drugi klik w ikonę, Esc): odwrotność otwierania – okno „chowa się” do ikony (150 ms), dopiero potem znika
  if (!k && was && w0 && w0.animate && !popClosing) { popKey = null; document.querySelectorAll('#dock [data-lp]').forEach(x => x.classList.remove('on'));
    popClosing = w0.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.02)', opacity: 1, offset: .2 }, { transform: 'scale(.55)', opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' });
    popClosing.onfinish = () => { popClosing.cancel(); popClosing = null; if (!popKey) document.body.classList.remove('pop-bag', 'pop-q'); }; return; }
  if (popClosing) { popClosing.onfinish = null; popClosing.cancel(); popClosing = null; }   // ponowne otwarcie w trakcie zamykania – przerwij chowanie
  popKey = k; document.body.classList.toggle('pop-bag', k === 'bag'); document.body.classList.toggle('pop-q', k === 'quests'); document.querySelectorAll('#dock [data-lp]').forEach(x => x.classList.toggle('on', x.dataset.lp === k)); popPlace();
  // OKNO „WYRASTA” Z IKONY (origin awareness): powiększenie od prawego dolnego rogu, który stoi przy klikniętej ikonie – 150 ms
  if (k === 'quests' && k !== was) dispatchEvent(new Event('arena:questsopen'));   // quests.js: błysk ukończonego questa, który czekał na otwarcie okna
  const w = $('popwin'); if (k && k !== was && w && w.animate) w.animate([{ transform: 'scale(.55)', opacity: 0 }, { transform: 'scale(1.02)', opacity: 1, offset: .8 }, { transform: 'none', opacity: 1 }], { duration: 150, easing: 'ease-out' }); };
addEventListener('resize', popPlace);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#dock [data-lp]'); if (b) return popSet(b.classList.contains('on') ? null : b.dataset.lp); if (e.target.closest && e.target.closest('#popwin .popx')) popSet(null); });
// EFEKT PRESS: po puszczeniu przycisku z listy – krótkie odbicie w górę (klasa fx-rel, CSS w index.html)
const PRESS_SEL = '#dock button,.pvgo,#go,#skillbar .sk,.lstep,[data-bag],#sellbtn,.popx,.plus';
const pressRel = b => { b.classList.remove('fx-rel'); void b.offsetWidth; b.classList.add('fx-rel'); setTimeout(() => b.classList.remove('fx-rel'), 120); };
document.addEventListener('pointerup', e => { const b = e.button === 0 && e.target.closest && e.target.closest(PRESS_SEL); if (!b || b.disabled) return; pressRel(b);
  const at = ['bag', 'k', 'v', 'key', 'act'].find(a => b.dataset[a] != null), val = at && b.dataset[at], cls = b.classList[0];
  if (at) setTimeout(() => { const n = !b.isConnected && [...document.querySelectorAll(`[data-${at}="${val}"]`)].find(x => x.offsetParent && (!cls || x.classList.contains(cls) || at === 'bag')); if (n) pressRel(n); }, 0); });   // przyciski przerysowane po kliknięciu (zakładki Bag, plusy) – odbicie na nowym przycisku
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.matches('.pop-bag,.pop-q')) { popSet(null); e.popClosed = true; } });   // popClosed: to Esc nie otwiera już panelu pauzy
// PLECAK W UKŁADZIE NEW: torba = 5 rzędów × 8 = 40 miejsc; więcej miejsc (lub przedmiotów w DEV) → kolejne torby jako zakładki
const BAG_SLOTS = 40;   // torba: 8 kolumn × 5 rzędów
let bagPage = 0;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#bagtabs [data-bag]'); if (!b) return; bagPage = +b.dataset.bag; render(); });
if (LAY_FS) {
  document.body.classList.add('lay-fs');
  const w = document.querySelector('.wrap'), main = w && [...w.children].find(e => e.tagName === 'DIV' && !e.id && e.querySelector('#fightbox, #invcard'));
  if (main) main.id = 'mcol';
  if (w) { const r = document.createElement('div'); r.id = 'rcol'; w.appendChild(r); ['fish-side', 'act-side', 'quest-side', 'dps-side'].forEach(id => { const e = $(id); if (e) r.appendChild(e); }); }
}
// Własne ikony interfejsu (pixel art 16×16, plik 64×64) z assets/ui; gdy pliku brak – emoji. 32 px = ×2, ostre piksele.
// ZŁOTO: ikona monety (pixel art 16×16, assets/ui/ui_coin.png – PixelLab) – przy cenach, Value, panelu Gold, przycisku Sell; brak pliku → 💰
// cel lecących monet: licznik złota, a gdy jest schowany (zamknięty plecak w układzie New) – przycisk plecaka
const goldTgt = () => { const g = $('gold'); return g && g.offsetParent ? g : ($('lpc') && $('lpc').offsetParent ? $('lpc') : g); };
const goldIco = (px = 16) => `<img src="${ASSETS_DIR}/ui/ui_coin.png" alt="" draggable="false" style="width:${px}px;height:${px}px;image-rendering:pixelated;vertical-align:-3px" onerror="this.outerHTML='💰'">`;
// kwota + moneta w dymku: moneta tuż przy liczbie (2 px), wyśrodkowana w pionie względem cyfr
const goldAmt = n => `<span style="display:inline-flex;align-items:center;gap:2px;vertical-align:bottom">${n}${goldIco(16).replace('vertical-align:-3px', 'vertical-align:0')}</span>`;
// SKILL POINT: ikona gwiazdy (pixel art 16×16, assets/ui/ui_sp.png) – panel Skill Points, koszt skilla w dymku, animacja level-upu.
// Atrybuty w apostrofach, żeby ikonę dało się wstawić do data-tip="…"; brak pliku → ikona znika.
const spIco = (px = 16) => `<img src='${ASSETS_DIR}/ui/ui_sp.png' alt='' draggable='false' style='width:${px}px;height:${px}px;image-rendering:pixelated;vertical-align:-3px' onerror='this.remove()'>`;
const uiIco = (f, e, px = 32, extra = '') => `<img src="${ASSETS_DIR}/ui/${f}.png" alt="" style="display:block;width:${px}px;height:${px}px;image-rendering:pixelated;${extra}" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:28px\\'>${e}</span>'">`;
const slp = ms => new Promise(r => setTimeout(r, ms));

window.G_GLOBAL = G;
// ZAPIS GRY: wczytanie zapisu (save.js) zanim cokolwiek się narysuje; savedAt = czas poprzedniego zapisu (0 = nowa gra) – do postępu offline
const savedAt = loadGame();
if (!savedAt) me.clsPick = true;   // WYBÓR KLASY: nowa gra (także po New game / resecie) → okno wyboru klasy na starcie, aż gracz kliknie Accept
if (!me.cls && !me.clsPick) me.cls = 'warrior';   // stary zapis bez klasy = Warrior (bez okna)
// stary zapis: Fire Lord pokonany, gdy Akt 2 jeszcze nie istniał → od razu odblokuj pierwszą lokację Aktu 2
if (actsUnlocked && locUnlocked < ACT_START[1]) setLocUnlocked(ACT_START[1]);
// POSTĘP W LOKACJI: me.eprog[indeks lokacji] = ilu przeciwników po kolei pokonano; przeciwnik i dostępny, gdy i <= eprog.
// Stary zapis (bez eprog): wszystkie odblokowane dotąd lokacje w całości dostępne. Nowa gra: od pierwszego przeciwnika.
if (!me.eprog) { me.eprog = {}; if (savedAt) for (let li = 0; li <= locUnlocked; li++) me.eprog[li] = ALL_LOCS[li] ? ALL_LOCS[li].mobs.length : 0; }
// DEV: „Unlock all content” (panel DEV) – wszystkie akty, lokacje, przeciwnicy i loch dostępne od razu
const UNLOCK = () => devFlag('unlockall', false);
const locOpen = i => UNLOCK() || i <= locUnlocked;
const actsOn = () => UNLOCK() || actsUnlocked;
const mobOpen = (li, i) => UNLOCK() || i <= ((me.eprog || {})[li] || 0);
// LOCHY: dloc = indeks lochu w DUNS (0 = Spider's Den, 1 = The Proving Grounds). curDun() = otwarty loch (poza lochem: pierwszy).
// Postęp: Spider's Den – dprog (jak dawniej, zgodność z zapisem), kolejne lochy – me.dprogs[d]. Przerwy i opisy: klucz 'i' (Den) albo 'd:i' (kolejne).
const curDun = () => DUNS[dloc ?? 0] || DUN;
const dProgOf = d => d ? ((me.dprogs || {})[d] || 0) : dprog;
const setDProgOf = (d, v) => { if (d) { me.dprogs = me.dprogs || {}; me.dprogs[d] = v; } else setDprog(v); };
const dKey = i => (dloc ? dloc + ':' : '') + i;
const dunProg = () => UNLOCK() ? curDun().mobs.length : dProgOf(dloc ?? 0);
const dunLvlOk = (d = dloc ?? 0) => UNLOCK() || me.lvl >= (DUNS[d].req || 10);
// stary zapis: w lochu było 10 przeciwników, teraz jest 1 → postęp nie większy niż liczba przeciwników
if (dprog > DUN.mobs.length) setDprog(DUN.mobs.length);
// przedmioty o stałych statystykach: wymagany poziom zawsze aktualny z FIXED_ITEMS (np. komplet Forgotten: 10 → 12)
[eq1, eq2].forEach(e => Object.values(e).forEach(i => { if (i && i.fixed && FIXED_ITEMS[i.fixed] && FIXED_ITEMS[i.fixed].req) i.req = FIXED_ITEMS[i.fixed].req; }));
inv.forEach(i => { if (i && i.fixed && FIXED_ITEMS[i.fixed] && FIXED_ITEMS[i.fixed].req) i.req = FIXED_ITEMS[i.fixed].req; });
// stary zapis: przedmioty usunięte z gry (klucz fixed nie istnieje już w FIXED_ITEMS, np. Pit Trident) – znikają z plecaka i ekwipunku
for (let n = inv.length - 1; n >= 0; n--) if (inv[n] && inv[n].fixed && !FIXED_ITEMS[inv[n].fixed]) inv.splice(n, 1);
[eq1, eq2].forEach(e => Object.keys(e).forEach(k => { if (e[k] && e[k].fixed && !FIXED_ITEMS[e[k].fixed]) delete e[k]; }));
// stary zapis: bronie z obrażeniami jako mnożnik (np. ×1.4–2.0) albo ze starym wzorem → nowe obrażenia wg poziomu postaci (Rusty Sword: 3-6)
{ const fixW = i => {
    if (i && i.d && !i.fixed && !i.rust && i.dv === 2) { i.d = [Math.max(1, Math.round(i.d[0] * 0.9)), Math.max(2, Math.round(i.d[1] * 0.9))]; i.dv = 3; }   // broń z poprzedniej wersji: −10% obrażeń
    if (i && i.d && !i.fixed && (i.d[1] <= 5 || i.d[0] % 1 || (i.dv !== 3 && !i.rust))) { i.d = i.rust ? [4, 6] : wpnDmg(me.lvl); i.dv = 3; }
    if (i && i.rust && i.d) i.d = [4, 6]; };   // Rusty Sword: zawsze 4-6
  [eq1, eq2].forEach(e => Object.values(e).forEach(fixW)); inv.forEach(fixW); }

// zmiana setu ekwipunku zablokowana podczas walki
window.setEquipPage = p => { if (busy) return; setEquipPage(p); render(); };
window.closeDunMsg = () => { setDunMsgClosed(true); render(); };
window.closeQuestMsg = () => { me.questMsgClosed = 1; render(); };   // popup „Quests unlocked!” (od 5 poziomu) – zamknięcie zapisane w postaci
window.closeUnlPop = () => { me.unlPop = null; render(); };   // popup „X unlocked!” po Claim questu fabuły (me.unlPop = { t: nazwa, v: zakładka })
window.closeNoRodMsg = () => { setShowNoRodMsg(false); render(); };
window.closeTreeMsg = () => { me.treeMsg = 0; render(); };   // okienko „New Passives tree!” (zwrot punktów po zmianie drzewka)
window.upgradeRod = () => { upgradeRod(render, t => say(t)); };
// ulepszenie wędki albo haczyka ze slotu ulepszania (zakładka Tackle Upgrade)
window.upgradeGear = () => { upgradeGear(render, (t, c) => say(t, c)); };
// Tackle Upgrade w panelu Fishing: ulepszenie założonej wędki ('weapon') albo haczyka ('hook'); wędki w użyciu (łowienie) nie
window.upgradeEq = sl => { const it = eq2[sl]; if (!it || busy || (sl === 'weapon' && fishing.active)) return; upgradeGear(render, (t, c) => say(t, c), it); };
window.removeUpgradeItem = () => {
  if (upgradeItem) {
    inv.push(upgradeItem);
    setUpgradeItem(null);
    render();
  }
};

// ZWOJE: kind = rodzaj zwoju. Każdy daje +10% statystyki na 30 min. Stare zwoje bez "kind" traktujemy jako siły.
const SCROLLS = {
  str: { name: 'Scroll of Strength', stat: 'Strength', e: '📜', img: 'scrolls/scroll_str.png', mats: [['meat', 2], ['claw', 1]], gold: 200 },
  dex: { name: 'Scroll of Dexterity', stat: 'Dexterity', e: '📃', img: 'scrolls/scroll_dex.png', mats: [['bone', 2], ['skull', 1]], gold: 500 }
};
// grafika zwoju: pixel art 24×24 (plik 96 px) → wyświetlać w wielokrotności 24 (24 / 48 px), bez wygładzania; brak pliku → emoji
const scrollIco = (k, px) => `<img src="${ASSETS_DIR}/${SCROLLS[k].img}" alt="" draggable="false" style="width:${px}px;height:${px}px;image-rendering:pixelated;vertical-align:middle" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:${Math.round(px * 0.7)}px\\'>${SCROLLS[k].e}</span>'">`;
const scrollKind = i => i.kind || 'str';
const canCraftScroll = k => { const d = SCROLLS[k]; return d.mats.every(([m, q]) => matQty(m) >= q) && window.G_GLOBAL >= d.gold; };

window.craftScroll = (k = 'str') => {
  const d = SCROLLS[k];
  if (busy || !d || !canCraftScroll(k)) return;
  d.mats.forEach(([m, q]) => { const it = inv.find(x => x.mat && x.sl === m); it.qty -= q; if (it.qty <= 0) inv.splice(inv.indexOf(it), 1); });
  window.G_GLOBAL -= d.gold;
  const existingScroll = inv.find(x => x.isScroll && scrollKind(x) === k);
  if (existingScroll) {
    existingScroll.qty = (existingScroll.qty || 1) + 1;
    existingScroll.fresh = 1;
  } else {
    inv.push({ isScroll: true, kind: k, name: d.name, val: 0, noSell: true, qty: 1, fresh: 1 });
  }
  say(`Crafted: <b class="t2">${d.name}</b>!`, 'crit');
  render();
  flyToInv('scroll:' + k, inv.find(x => x.isScroll && scrollKind(x) === k));   // zwój wlatuje do plecaka
};

// aktywna zakładka w Wytwarzaniu, wybrany przepis w każdej zakładce i licznik ilości (układ A: lista + szczegóły)
let craftTab = 'eq';   // domyślna zakładka Crafting: Gear (kolejność kart: Gear / Fishing / Scrolls)
const craftSel = { scrolls: 'scroll:str', gear: null };
let craftQty = 1;
// Craft xN: wykonuje przepis N razy z rzędu (przerywa, gdy zabraknie materiałów); licznik wraca do 1
window.craftMany = (n, t, k) => { const can = () => t === 'scroll' ? canCraftScroll(k) : t === 'bag' ? canCraftBag(k) : canCraftGear(k);
  for (let i = 0; i < n && !busy && can(); i++) t === 'scroll' ? window.craftScroll(k) : t === 'bag' ? window.craftBag(k) : window.craftGear(k);
  craftQty = 1; render(); };

// Sprzęt wędkarski z Wytwarzania (Niezwykły, 25 FP – było 20, zakładany na stronie 2). Zawsze ta sama grafika co na ikonie przepisu.
// mats = potrzebne materiały [id, ilość], gold = koszt w złocie
const CRAFT_FISH = {
  ring:   { name: 'Uncommon Ring', ic: 390, mats: [['meat', 10], ['fish_carp', 10]], gold: 1000 },
  amulet: { name: 'Uncommon Amulet', ic: 'amulet_frost', mats: [['bone', 10], ['fish_carp', 10]], gold: 1000 }
};
const CRAFT_FISH_FP = 25;   // FP Uncommon Ring / Amulet z craftingu (save.js ma tę samą wartość do przeliczania starych zapisów)
function makeCraftFish(sl) {
  const d = CRAFT_FISH[sl];
  return { sl, r: 1, name: d.name, isFishGear: 1, fp: CRAFT_FISH_FP, s: {}, d: null, ic: d.ic };
}
const matQty = k => (inv.find(x => x.mat && x.sl === k) || {}).qty || 0;
const canCraftFish = sl => { const d = CRAFT_FISH[sl]; return d.mats.every(([k, q]) => matQty(k) >= q) && window.G_GLOBAL >= d.gold; };

// CRAFTING – Fishing Gear: przepisy sprzętu. Każdy przepis: from = przedmiot z plecaka (zużywany; brak = przepis tylko z materiałów),
// to = wynik, mats = lista [materiał, ilość]. Przepis widać i działa dopiero po nauce projektu Crafting Design dla wyniku (to).
//   Seasoned Angler (rare) = część Angler (uncommon) + 5 Catfish Scale
//   Sea Raider (epic)      = część Seasoned Angler (rare) + 5 Light of Anglerfish
//   Ring of the Tide (epic) = 9 Eye of Cod + 9 Catfish Scale + 9 Barracuda Fang + 9 Light of Anglerfish (bez przedmiotu bazowego)
const ROD_DESIGN_GOLD = 200, ROD_DESIGN_CH = 0.07;   // projekt wędki Stick and String: koszt craftingu (złoto); ROD_DESIGN_CH – dawna szansa dropu w Forest (już nieużywana, projekt to nagroda za quest 5)
const GEAR_RECIPES = [
  { to: 'rod', gold: ROD_DESIGN_GOLD, mats: [['wood', 2]] },   // Stick and String – 200 złota + 2 Wood (projekt i drewno z Forest)
  { from: 'boonie', to: 'seasoned_cap', mats: [['catfish_scale', 5]] },
  { from: 'parka', to: 'seasoned_parka', mats: [['catfish_scale', 5]] },
  { from: 'wellies', to: 'seasoned_wellies', mats: [['catfish_scale', 5]] },
  { from: 'lantern', to: 'seasoned_lantern', mats: [['catfish_scale', 5]] },
  { from: 'seasoned_cap', to: 'hunter_helmet', mats: [['light_of_anglerfish', 5]] },
  { from: 'seasoned_parka', to: 'hunter_parka', mats: [['light_of_anglerfish', 5]] },
  { from: 'seasoned_wellies', to: 'hunter_wellies', mats: [['light_of_anglerfish', 5]] },
  { from: 'seasoned_lantern', to: 'hunter_lantern', mats: [['light_of_anglerfish', 5]] },
  { to: 'tide_ring', mats: [['eye_of_cod', 9], ['catfish_scale', 9], ['barracuda_fang', 9], ['light_of_anglerfish', 9]] },   // po 9 (6 + 50%, zaokr. w górę)
  ...CRAFT_EQ   // ekwipunek z przepisów (Crafting → Gear) – data.js
];
// MIGRACJA (raz na zapis, me.migTimber): przepis Forest Timber Shield → Wildwood Pendant – nauczony projekt, wylosowany projekt (cdGot)
// i projekty leżące w plecaku przechodzą na wisior; zrobione już Timber Shield zostają (działają jak dotąd)
function timberMig() { if (me.migTimber) return; me.migTimber = 1; const o = 'timber_shield', n = 'wildwood_pendant';
  if (fishing.designs && fishing.designs[o]) { fishing.designs[n] = fishing.designs[o]; delete fishing.designs[o]; }
  if (me.cdGot && me.cdGot[o]) { me.cdGot[n] = 1; delete me.cdGot[o]; }
  inv.forEach(i => { if (i && i.isDesign && i.kind === o) { i.kind = n; i.r = FIXED_ITEMS[n].r; i.name = 'Crafting Design: ' + FIXED_ITEMS[n].name; } }); }
// MIGRACJA 2026-12-07 (raz na zapis, me.mig1207):
//  • ekwipunek z przepisów (Crafting → Gear) nie ma już wymaganego poziomu – zrobione wcześniej sztuki tracą zapisane req (plecak i oba zestawy);
//  • nowy quest fabuły nr 3 „Reach level 3” (STORY w data.js) – zapis, który przeszedł już quest „Have 50 gold” (story.i ≥ 2), przesuwa się o 1
//    (nowy quest uznany za zaliczony), numery torb za questy (me.slotQ) też; Bestiary przeszło z questa 1 na „Reach 20 Strength” – kto je miał, zachowuje (me.unl.best)
function mig1207() { if (me.mig1207) return; me.mig1207 = 1;
  [...inv, ...Object.values(eq1), ...Object.values(eq2)].forEach(i => { if (i && i.fixed && FIXED_ITEMS[i.fixed] && FIXED_ITEMS[i.fixed].crafted) delete i.req; });
  const S = me.story; if (!S) return;
  if (S.i >= 1) { me.unl = me.unl || {}; me.unl.best = 1; }
  if (S.i >= 2) { S.i++; if (me.slotQ) { const q = {}; for (const k in me.slotQ) q[+k >= 2 ? +k + 1 : k] = me.slotQ[k]; me.slotQ = q; } } }
const isCraftEq = k => !!(FIXED_ITEMS[k] && FIXED_ITEMS[k].crafted);   // przedmiot z zakładki Gear (nie sprzęt wędkarski)
const gearRecipeOf = to => GEAR_RECIPES.find(r => r.to === to);
const hasFixed = k => inv.some(x => x.fixed === k);   // składnik musi leżeć w plecaku (założony na stronie 2 się nie liczy)
const canCraftGear = to => { const r = gearRecipeOf(to); return !!r && knowsDesign(to) && (!r.from || hasFixed(r.from)) && r.mats.every(([m, q]) => matQty(m) >= q) && (!r.gold || window.G_GLOBAL >= r.gold); };
window.craftGear = to => {
  if (busy || !canCraftGear(to)) return;
  const r = gearRecipeOf(to);
  if (r.from) inv.splice(inv.findIndex(x => x.fixed === r.from), 1);    // stary odpowiednik znika z plecaka
  r.mats.forEach(([k, q]) => { const m = inv.find(x => x.mat && x.sl === k); m.qty -= q; if (m.qty <= 0) inv.splice(inv.indexOf(m), 1); });
  if (r.gold) window.G_GLOBAL -= r.gold;
  const it = to === 'rod' ? makeRod() : makeFixed(to); it.fresh = 1; inv.push(it);
  if (to === 'rod' && me.tutCraft === 1) me.tutCraft = 2;   // wędka wytworzona – koniec samouczka wędki
  if (to === 'rod' && !me.tutFish) me.tutFish = 1;   // pierwsza wędka → samouczek łowienia (fishing_bonus.js)
  say(`Crafted: <b class="t${it.r}">${it.name}</b>!`, 'crit');
  render();
  flyToInv('gear:' + to, it);   // przedmiot wlatuje do plecaka
};
window.craftFish = sl => {
  const d = CRAFT_FISH[sl];
  if (busy || !d || !canCraftFish(sl)) return;
  d.mats.forEach(([k, q]) => { const m = inv.find(x => x.mat && x.sl === k); m.qty -= q; if (m.qty <= 0) inv.splice(inv.indexOf(m), 1); });
  window.G_GLOBAL -= d.gold;
  const it = makeCraftFish(sl); it.fresh = 1; inv.push(it);
  say(`Crafted: <b class="t${it.r}">${it.name}</b>!`, 'crit');
  render();
};

function useScroll(n) {
  const i = inv[n];
  if (!i || !i.isScroll) return;

  if (i.qty && i.qty > 1) {
    i.qty--;
  } else {
    inv.splice(n, 1);
  }

  const k = scrollKind(i);
  if (k === 'dex') setBuffDexEnd(Date.now() + 30 * 60 * 1000); else setBuffStrEnd(Date.now() + 30 * 60 * 1000);
  say(`Scroll used! ${SCROLLS[k].stat} increased by 10% for 30 minutes.`, 'crit');
  render();
}

// jak giveMat, ale bez wpisu „Loot” w logu (np. otwieranie Sunken Chest – jeden zbiorczy wpis)
function giveMatQuiet(k) { const m = sayMute; __set_sayMute(true); try { giveMat(k); } finally { __set_sayMute(m); } }
function giveMat(k) {
  const d = MATS[k], mt = inv.find(x => x.mat && x.sl == d.sl);
  if (mt) { mt.qty++; mt.fresh = 1; }
  else {
    // nowy materiał trafia zaraz za ostatnim materiałem z tej samej grupy (ulepszacze obok ulepszaczy, ryby obok ryb)
    const item = { sl: d.sl, r: d.r || 0, name: d.name, mat: 1, qty: 1, val: d.val, s: {}, fresh: 1 };
    let at = -1;
    inv.forEach((x, n) => { if (x.mat && MATS[x.sl] && MATS[x.sl].grp === d.grp) at = n; });
    if (at >= 0) inv.splice(at + 1, 0, item); else inv.push(item);
  }
  say(`Loot: <b class="t${d.r || 0}">${d.name}</b>`);
}

// SPECIAL DROPS (panel łowienia): dodatkowe łupy z danej ryby – każdy można otrzymać tylko RAZ. pct = szansa w %, item() = przedmiot do opisu w dymku, got() = czy już wyłowiony
// PRZEPISY (zwoje): nie są materiałem ani ekwipunkiem – na razie nic nie robią (w przyszłości gotowanie jedzenia z ryb). Można je sprzedać.
// wspólny sprite zwoju: przepisy kulinarne (RECIPES) i projekty Crafting Design
const DESIGN_IMG = 'materials/crafting_design.png';
const RECIPES = {
  cooked_carp: { name: 'Recipe: Cooked Crucian Carp', r: 1, val: 50, img: DESIGN_IMG, e: '📜' },
  cooked_cod: { name: 'Recipe: Cooked Cod', r: 1, val: 50, img: DESIGN_IMG, e: '📜' },
  grilled_catfish: { name: 'Recipe: Grilled Catfish', r: 2, val: 100, img: DESIGN_IMG, e: '📜' },
  // przepis z Barrakudy (rare) – 5%, jednorazowo
  steamed_barracuda: { name: 'Recipe: Grilled Barracuda', r: 2, val: 100, img: DESIGN_IMG, e: '📜' },
  // przepisy z Żabnicy i Rekina (epic) oraz Lewiatana (legendary) – po 5%, jednorazowo
  anglerfish_stew: { name: 'Recipe: Anglerfish Stew', r: 3, val: 200, img: DESIGN_IMG, e: '📜' },
  shark_steak: { name: 'Recipe: Shark Stew', r: 3, val: 200, img: DESIGN_IMG, e: '📜' },
  abyssal_broth: { name: 'Recipe: Abyssal Broth', r: 4, val: 400, img: DESIGN_IMG, e: '📜' }
};
// LISTA PRZEPISÓW (Crafting i Cooking): przepisy jeden pod drugim w przewijanej liście (.rlist), każdy jako wiersz:
// ikona wyniku | nazwa + składniki (ikona i „masz/potrzeba”) | przycisk. Za mało materiałów → wiersz i nazwa na czerwono.
// Dymek wiersza: wynik (nazwa, opis) i lista materiałów z ilościami (zielone = wystarczy, czerwone = brakuje), koszt w złocie.
// newRecipes: świeżo wyuczone przepisy (klucz 'cook:kind' / 'gear:kind') – przy pierwszym pokazaniu przez wiersz przelatuje przebłysk.
const newRecipes = new Set(), newRecipeTimers = new Set();
document.head.insertAdjacentHTML('beforeend', '<style>'
  + '.rlist{display:flex;flex-direction:column;gap:6px;max-height:330px;overflow-y:auto;padding-right:4px}'
  // Cooking i Crafting: lista ma od razu pełną (maksymalną) wysokość – okno nie rośnie przy nauce kolejnych przepisów, nowe dochodzą w środku
  + '.rlist.rfix{height:330px;box-sizing:border-box}'
  + '.rrow{position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;padding:6px 8px;border:1px solid var(--bd);border-radius:8px;background:var(--card);cursor:url(assets/ui/cursor_t1.png) 1 1,help;flex:none}'
  // brak składników: stonowana czerwień (--lack = czerwień zmieszana z kolorem tekstu), delikatna ramka i ledwo widoczne tło
  + ':root{--lack:color-mix(in srgb,#e53935 55%,var(--tx))}'
  + '.rrow.lack{border-color:color-mix(in srgb,#e53935 30%,var(--bd));background:color-mix(in srgb,#e53935 3%,var(--card))}'
  + '.rrow button{margin-left:auto;flex:none}'
  // pasek przewijania listy w stylu gry: wąski, zaokrąglony, kolor ramek (var(--bd)), po najechaniu akcent (var(--ac)); tło przezroczyste
  + '.rlist{padding-right:6px}.rlist::-webkit-scrollbar-button{display:none;width:0;height:0}'   // bez strzałek na końcach paska
  // standardowe scrollbar-color tylko tam, gdzie nie ma ::-webkit-scrollbar (Firefox) – w Chrome nadpisałoby styl i przywróciło strzałki
  + '@supports not selector(::-webkit-scrollbar){.rlist{scrollbar-width:auto;scrollbar-color:var(--bd) transparent}}'
  + '.rlist::-webkit-scrollbar{width:14px}.rlist::-webkit-scrollbar-track{background:color-mix(in srgb,var(--bd) 25%,transparent);border-radius:8px}'
  + '.rlist::-webkit-scrollbar-thumb{background:var(--bd);border-radius:8px;border:2px solid color-mix(in srgb,var(--bd) 60%,#000);min-height:30px}'
  + '.rlist::-webkit-scrollbar-thumb:hover{background:var(--ac)}'
  // wiersz kompaktowy (Cooking i Crafting): sama ikona wyniku, składniki po prawej (każdy z własnym dymkiem), przycisk
  + '.rrow.rlock>.cell{filter:grayscale(.8);opacity:.6}'
  + '.rrow.compact{cursor:url(assets/ui/cursor_t1.png) 1 1,default}.rrow.compact .rmats{margin-left:auto;display:flex;gap:10px;align-items:center}'
  + '.rrow.compact .rmats>span{display:inline-flex;align-items:center;gap:4px;font-weight:700;cursor:url(assets/ui/cursor_t1.png) 1 1,help}.rrow.compact button{margin-left:12px}'
  + '.rrow.rnew::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-10%;width:14px;pointer-events:none;'
  + 'background:linear-gradient(90deg,transparent,rgba(255,255,255,.95) 45%,#fff6d0 50%,rgba(255,255,255,.95) 55%,transparent);'
  + 'filter:drop-shadow(0 0 4px #fff3b0);transform:skewX(-20deg);animation:rowshine 1s ease-in-out 2}'
  + '@keyframes rowshine{from{left:-10%}to{left:108%}}'
  + '</style>');
// o = { key, r, ico, name, desc, mats: [{ ico, name, have, need }], gold, can, btn, onclick, vis (czy zakładka jest widoczna) }
function recipeRow(o) {
  if (o.compact) return recipeRowCompact(o);
  const enough = o.mats.every(m => m.have >= m.need) && (!o.gold || window.G_GLOBAL >= o.gold);
  const isNew = newRecipes.has(o.key);
  // licznik do zgaszenia przebłysku startuje dopiero, gdy wiersz jest naprawdę widoczny (otwarta zakładka); do tego czasu czeka
  if (isNew && o.vis && !newRecipeTimers.has(o.key)) { newRecipeTimers.add(o.key); setTimeout(() => { newRecipes.delete(o.key); newRecipeTimers.delete(o.key); }, 2100); }
  const tip = `<b class='t${o.r}'>${o.name}</b>${o.desc || ''}<br><br><b>Materials:</b>`
    + o.mats.map(m => `<br><span style='color:${m.have >= m.need ? '#3fdc3f' : '#e53935'}'>${m.name}: ${Math.min(m.have, m.need)}/${m.need}</span>`).join('')
    + (o.gold ? `<br><span style='color:${window.G_GLOBAL >= o.gold ? '#3fdc3f' : '#e53935'}'>Gold: ${o.gold}</span>` : '');
  return `<div class="rrow${enough ? '' : ' lack'}${isNew ? ' rnew' : ''}" data-tip="${tip}">`
    + `<div class="cell r${o.r}" style="width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center">${o.ico}</div>`
    + `<div style="min-width:0"><b class="${enough ? 't' + o.r : ''}" style="${enough ? '' : 'color:#e53935'}">${o.name}</b>`
    + `<div style="display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:4px;font-size:14px">`
    + o.mats.map(m => `<span style="display:inline-flex;align-items:center;gap:3px;${m.have >= m.need ? '' : 'color:#e53935'}">${m.ico}${Math.min(m.have, m.need)}/${m.need}</span>`).join('')
    + (o.gold ? `<span style="${window.G_GLOBAL >= o.gold ? '' : 'color:#e53935'}">${goldIco(16)} ${o.gold}</span>` : '') + `</div></div>`
    + `<button data-btn="${o.key}" onclick="${o.onclick}"${o.can && !busy ? '' : ' disabled'}>${o.btn}</button></div>`;
}
const matRow = (k, need) => ({ ico: matIco(k, 22, 18), name: MATS[k].name, have: matQty(k), need, it: 'mat:' + k });
// wiersz kompaktowy: ikona wyniku (dymek wyniku przez data-it) i jego nazwa, po prawej składniki – ikona 32 px + „masz/potrzeba”,
// każdy z dymkiem materiału (data-it); brak materiałów → wiersz i liczba na czerwono
function recipeRowCompact(o) {
  const enough = o.mats.every(m => m.have >= m.need) && (!o.gold || window.G_GLOBAL >= o.gold);
  const isNew = newRecipes.has(o.key);
  if (isNew && o.vis && !newRecipeTimers.has(o.key)) { newRecipeTimers.add(o.key); setTimeout(() => { newRecipes.delete(o.key); newRecipeTimers.delete(o.key); }, 2100); }
  const gold = o.gold ? `<span data-tip="<b>Gold</b>Cost: ${o.gold}<br>You have: ${window.G_GLOBAL}" style="${window.G_GLOBAL >= o.gold ? '' : 'color:var(--lack)'}">${goldIco(16)} ${o.gold}</span>` : '';
  return `<div class="rrow compact${enough && !o.req ? '' : ' lack'}${o.req ? ' rlock' : ''}${isNew ? ' rnew' : ''}">`
    + `<div class="cell r${o.r}" style="width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;cursor:help" data-it="${o.it}">${o.ico}</div>`
    + `<b class="${enough && !o.req ? 't' + o.r : ''}" style="min-width:0;${enough && !o.req ? '' : 'color:var(--lack)'}">${o.name}${o.xp ? ` <small style="color:var(--mut);font-weight:400">+${o.xp} XP</small>` : ''}`
    + `${o.req ? `<br><small style="color:var(--lack);font-weight:700">${o.req}</small>` : ''}</b>`   // nazwa w pustym miejscu (kolor rarity; brak materiałów – czerwona)
    + `<div class="rmats">` + o.mats.map(m => `<span data-it="${m.it}" style="${m.have >= m.need ? '' : 'color:var(--lack)'}">${m.big}${Math.min(m.have, m.need)}/${m.need}</span>`).join('') + gold + `</div>`
    + `<button data-btn="${o.key}" onclick="${o.onclick}"${o.can && !busy ? '' : ' disabled'}>${o.btn}</button></div>`;
}
// COOKING (zakładka pod Tackle Upgrade): przepis z ryby (Recipe: …) kliknięty w plecaku uczy gotowania dania (fishing.recipes[kind]).
// Każde danie = COOK_QTY (10) sztuk odpowiadającej ryby. Danie: przedmiot isFood, łączy się w stos (qty), rzadkość jak przepis.
// Wartość sprzedaży = wartość 10 ryb × 1.2. e = emoji (placeholder grafiki).
// EFEKT: kliknięcie dania w plecaku = zjedzenie → +hp% maks. Health na FOOD_MIN minut (foodBuff w state.js, liczone w der()).
// Kolejne przepisy dają po +5% więcej (5 / 10 / … / 35%). Aktywny jest tylko JEDEN buff z jedzenia – nowe danie zastępuje poprzednie.
const COOK_QTY = 10, FOOD_MIN = 30;
// POZIOM GOTOWANIA 1–50 (fishing.cookLvl, fishing.cookXp – zapisywane z grą). Każde ugotowane danie daje DISHES[].xp.
// XP na kolejny poziom: 20 × poziom^1.5 (1→2: 20, 10→11: 632, 49→50: 6860; razem ~134 000 XP). Na 50 pasek pełny, XP się nie zbiera.
const COOK_MAX = 50;
const cookLvl = () => fishing.cookLvl || 1, cookXp = () => fishing.cookXp || 0;
const cookNeed = l => Math.round(20 * l ** 1.5);
function addCookXp(x) {
  if (cookLvl() >= COOK_MAX) return;
  fishing.cookXp = cookXp() + x; fishing.cookLvl = cookLvl();
  while (fishing.cookLvl < COOK_MAX && fishing.cookXp >= cookNeed(fishing.cookLvl)) {
    fishing.cookXp -= cookNeed(fishing.cookLvl); fishing.cookLvl++;
    say(`<b>Cooking level up!</b> You are now level <b>${fishing.cookLvl}</b>.`, 'crit'); flashNav('cook');
  }
  if (fishing.cookLvl >= COOK_MAX) fishing.cookXp = 0;
}
// PASEK POZIOMU w nagłówku karty Cooking (obok napisu „Cooking”, przez całą szerokość, wypełnia się w prawo):
// „Lv 3” | gruby pasek z napisem „93 / 104 XP” w środku (na 50: „Max level”). Element #cook-head jest w <h2> karty (index.html).
// Budowany RAZ – potem tylko zmiana szerokości (płynna animacja), liczby XP „doliczają się”, przy awansie pasek dobiega do końca,
// błyska i startuje od zera; nad paskiem wylatuje „+160 XP” albo „Level 4!”.
let cookShown = null;   // { l, xp } – to, co aktualnie pokazuje pasek (do animacji)
function updateCookBar() {
  const head = $('cook-head'); if (!head) return;
  if (!head.querySelector('.cbar')) head.innerHTML = `<b class="clv">Lv 1</b><span class="cbar"><i></i><span class="ctxt"></span></span>`;
  const cbar = head.querySelector('.cbar'), bar = cbar.querySelector('i'), txt = head.querySelector('.ctxt'), lvEl = head.querySelector('.clv');
  const l = cookLvl(), x = cookXp(), max = l >= COOK_MAX;
  const pctOf = (lv, xp) => lv >= COOK_MAX ? 100 : Math.min(100, xp / cookNeed(lv) * 100);
  const label = (lv, xp) => lv >= COOK_MAX ? 'Max level' : `${Math.round(xp)} / ${cookNeed(lv)} XP`;
  const prev = cookShown; cookShown = { l, xp: x };
  if (!prev || (prev.l === l && prev.xp === x)) {
    if (!prev || !cbar.dataset.anim) { bar.style.transition = 'none'; bar.style.width = pctOf(l, x) + '%'; txt.textContent = label(l, x); lvEl.textContent = `Lv ${l}`; }
    return;
  }
  // liczby XP doliczają się przez 0.6 s
  const countTo = (lv, from, to) => { const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 600); txt.textContent = label(lv, from + (to - from) * k); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
  cbar.dataset.anim = 1; setTimeout(() => { delete cbar.dataset.anim; }, l > prev.l ? 1200 : 650);
  if (l > prev.l) {
    // awans: dobicie do końca → złoty błysk → od zera do nowej wartości
    bar.style.transition = 'width .5s ease-out'; bar.style.width = '100%'; countTo(prev.l, prev.xp, cookNeed(prev.l));
    setTimeout(() => {
      cbar.classList.remove('lvup'); void cbar.offsetWidth; cbar.classList.add('lvup');
      lvEl.textContent = `Lv ${l}`; bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth;
      bar.style.transition = 'width .6s ease-out'; bar.style.width = pctOf(l, x) + '%'; if (max) txt.textContent = label(l, x); else countTo(l, 0, x);
    }, 520);
  } else { bar.style.transition = 'width .6s ease-out'; bar.style.width = pctOf(l, x) + '%'; countTo(l, prev.xp, x); }
  // „+XP” / „Level X!” wylatuje nad paskiem
  const r = cbar.getBoundingClientRect();
  if (r.width) floatText(`<span style="color:#3fdc3f">${l > prev.l ? `Level ${l}!` : `+${x - prev.xp} XP`}</span>`, r.left + r.width / 2, r.top - 6);
}
document.head.insertAdjacentHTML('beforeend', '<style>'
  + '#cook-head .clv{font-size:15px;white-space:nowrap}'
  + '#cook-head .cbar{position:relative;flex:1;height:20px;border-radius:10px;background:color-mix(in srgb,var(--bd) 55%,transparent);overflow:hidden;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--bd) 80%,#000)}'
  + '#cook-head .cbar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#3fdc3f,#a8e05f);border-radius:10px;box-shadow:0 0 8px #3fdc3f66}'
  + '#cook-head .ctxt{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;color:var(--tx);text-shadow:0 0 3px var(--card),0 0 3px var(--card)}'
  + '#cook-head .cbar.lvup{animation:cbarup .7s ease-out}@keyframes cbarup{0%{box-shadow:0 0 0 0 #f2c200}40%{box-shadow:0 0 14px 4px #f2c200}100%{box-shadow:0 0 0 0 #f2c20000}}'
  // kliknięcie „Cook”: lekkie wciśnięcie i odbicie z zieloną poświatą
  + '.rrow button.cookpress{animation:cookpress .35s ease-out}@keyframes cookpress{0%{transform:scale(1)}35%{transform:scale(.88)}70%{transform:scale(1.08);box-shadow:0 0 10px 2px #3fdc3f88}100%{transform:scale(1)}}'
  + '</style>');
const DISHES = {
  cooked_carp: { name: 'Cooked Crucian Carp', fish: 'fish_carp', e: '🍳', img: 'food/cooked_carp.png', hp: 5, xp: 10, lvl: 1 },
  cooked_cod: { name: 'Cooked Cod', fish: 'fish_cod', e: '🍽️', img: 'food/cooked_cod.png', hp: 10, xp: 25, lvl: 3 },
  grilled_catfish: { name: 'Grilled Catfish', fish: 'fish_catfish', e: '🍢', img: 'food/grilled_catfish.png', hp: 15, xp: 45, lvl: 6 },
  steamed_barracuda: { name: 'Grilled Barracuda', fish: 'fish_barracuda', e: '🥘', img: 'food/grilled_barracuda.png', hp: 20, xp: 75, lvl: 10 },
  anglerfish_stew: { name: 'Anglerfish Stew', fish: 'fish_anglerfish', e: '🍲', img: 'food/anglerfish_stew.png', hp: 25, xp: 110, lvl: 15 },
  shark_steak: { name: 'Shark Stew', fish: 'fish_shark', e: '🥩', img: 'food/shark_stew.png', hp: 30, xp: 160, lvl: 20 },
  abyssal_broth: { name: 'Abyssal Broth', fish: 'fish_leviathan', e: '🥣', img: 'food/abyssal_broth.png', hp: 35, xp: 250, lvl: 25 }
};
// NAZWY DAŃ: uncommon = „Cooked …”, rare = „Grilled …”, epic = „… Stew” (klucz shark_steak zostaje – nazwa to Shark Stew) (klucz steamed_barracuda zostaje dla zgodności zapisów – nazwa to Grilled Barracuda).
// Przedmioty w zapisie mają nazwę w sobie – po wczytaniu bierzemy aktualną z RECIPES / DISHES (np. Steamed Barracuda → Grilled Barracuda).
[...inv, upgradeItem].forEach(i => { if (!i) return; if (i.isRecipe && RECIPES[i.kind]) i.name = RECIPES[i.kind].name; if (i.isFood && DISHES[i.kind]) i.name = DISHES[i.kind].name; });
// zjedzenie dania: zużywa 1 sztukę, ustawia (lub zastępuje) buff z jedzenia na 30 min
function eatFood(n) {
  const i = inv[n], d = DISHES[i.kind]; if (!d) return;
  const had = Date.now() < foodBuff.end ? foodBuff.kind : null;
  if (i.qty > 1) i.qty--; else inv.splice(n, 1);
  Object.assign(foodBuff, { kind: i.kind, pct: d.hp, end: Date.now() + FOOD_MIN * 60 * 1000 });
  say(`Ate <b class="t${i.r}">${d.name}</b>: +${d.hp}% max Health for ${FOOD_MIN} minutes.` + (had && had !== i.kind ? ` (replaces ${DISHES[had].name})` : ''), 'crit');
  render(); dispatchEvent(new Event('arena:ate'));   // animacja ikony buffa (items.js)
}
const knowsRecipe = k => !!(fishing.recipes && fishing.recipes[k]);
// WYMAGANY POZIOM GOTOWANIA (DISHES[].lvl): 1 / 3 / 6 / 10 / 15 / 20 / 25. Przepis da się poznać zawsze, ugotować – dopiero od tego poziomu.
const cookLvlOk = k => (fishing.cookLvl || 1) >= (DISHES[k].lvl || 1);
const makeDish = k => ({ isFood: 1, kind: k, sl: 'food', r: RECIPES[k].r, name: DISHES[k].name, qty: 1, val: Math.round(MATS[DISHES[k].fish].val * COOK_QTY * 1.2), s: {} });
// ikona dania: pixel art z assets/food/ (16×16, plik 64×64), jeśli danie ma img; inaczej (albo gdy brak pliku) emoji
const dishIco = (k, px = 48) => { const d = DISHES[k], em = `<span class="ic" style="font-size:${Math.round(px * 0.68)}px;line-height:1">${d.e}</span>`;
  return d.img ? `<img class="px" src="${ASSETS_DIR}/${d.img}" alt="" style="width:${px}px;height:${px}px;image-rendering:pixelated" onerror="this.outerHTML=this.dataset.em" data-em='${em.replace(/'/g, '&#39;')}'>` : em; };
const canCook = k => knowsRecipe(k) && cookLvlOk(k) && matQty(DISHES[k].fish) >= COOK_QTY;
window.cook = k => {
  if (busy || !canCook(k)) return;
  const f = DISHES[k].fish, m = inv.find(x => x.mat && x.sl === f);
  m.qty -= COOK_QTY; if (m.qty <= 0) inv.splice(inv.indexOf(m), 1);
  const have = inv.find(x => x.isFood && x.kind === k);
  if (have) { have.qty = (have.qty || 1) + 1; have.fresh = 1; } else { const d = makeDish(k); d.fresh = 1; inv.push(d); }
  say(`Cooked: <b class="t${RECIPES[k].r}">${DISHES[k].name}</b>! +${DISHES[k].xp} Cooking XP`, 'crit');
  addCookXp(DISHES[k].xp);
  render();
  flyToInv('cook:' + k, inv.find(x => x.isFood && x.kind === k));   // danie wlatuje do plecaka
  const btn = document.querySelector(`[data-btn="cook:${k}"]`);   // render() przebudował listę – animacja na nowym przycisku
  if (btn) { btn.classList.add('cookpress'); setTimeout(() => btn.classList.remove('cookpress'), 400); }
};
// zakładka Cooking: wyuczone przepisy w przewijanej liście – sama ikona dania, po prawej 10 ryb (z dymkiem), przycisk Cook
function renderCook() {
  const el = $('body-cook'); if (!el) return;
  const st = (el.querySelector('.rlist') || {}).scrollTop || 0;   // pozycja przewinięcia – przywracana po przebudowie listy (klik „Cook”)
  const known = Object.keys(DISHES).filter(knowsRecipe);
  el.innerHTML = known.length ? `<div class="rlist rfix">` + known.map(k => recipeRow({
    compact: 1, key: 'cook:' + k, r: RECIPES[k].r, ico: dishIco(k, 44), it: 'dish:' + k, name: DISHES[k].name, xp: DISHES[k].xp,
    req: cookLvlOk(k) ? '' : `Requires Cooking level ${DISHES[k].lvl}`,
    mats: [{ ...matRow(DISHES[k].fish, COOK_QTY), big: matIco(DISHES[k].fish, 32, 26) }], can: canCook(k), btn: 'Cook', onclick: `window.cook('${k}')`, vis: view === 'cook'
  })).join('') + `</div>`
    : `<div class="rlist rfix"><small style="color:var(--mut)">No recipes learned yet. Find recipes while fishing.</small></div>`;
  const nl = el.querySelector('.rlist'); if (nl) nl.scrollTop = st;
}
// FISHING GUIDE (rare, grafika assets/materials/fishing_guide.png; gdy brak pliku – emoji 📖): kliknięcie w plecaku zużywa 1 sztukę i daje +1 Fishing Skill Point (fishing.sp).
// Łączy się w stos (qty). Na razie bez źródła zdobycia (tylko plecak DEV) i bez zastosowania punktów.
const GUIDE = { name: 'Fishing Guide', r: 2, val: 50, e: '📖', img: 'materials/fishing_guide.png' };
// WAR BANNER (ID 6403): jeden na akt – 2% z każdego przeciwnika danego aktu (tylko wyprawa); po wypadnięciu sztandaru w akcie
// ten akt już go nie daje (me.banAct[a] = 1, zapisywane w chwili dropu). Razem 3 sztuki → Battle Series x2 → x3 → x4.
const BANNER = { name: 'War Banner', r: 3, val: 300, e: '🚩', img: 'materials/war_banner.png', ch: 0.02, max: 3 };
const makeBanner = () => ({ isBanner: 1, sl: 'banner', r: BANNER.r, name: BANNER.name, val: BANNER.val, s: {} });
const bannerAct = m => ACTS.findIndex(a => a.locs.some(l => l.mobs.includes(m)));   // -1 = poza aktami (np. loch)
const bannerDropOk = m => { const a = bannerAct(m); return a >= 0 && !(me.banAct && me.banAct[a]); };
// PLECAK (wersja A): na start 11 miejsc, maks. 37 (siatka ma 40 pól, ostatnie 3 zostają puste); każdy przedmiot / stos = 1 miejsce; DEV – bez limitu. Puste miejsca widać jako wolne pola (bez kłódek).
// Miejsca z torby zależą od jej rzadkości (BAG_RSL): Common +2, Uncommon +3, Rare +4, Epic +5.
// Źródła (razem +26): torby z dropu po jednej na akt (Light Bag C, Sturdy Bag R, Explorer Pack E), torby z craftingu (Leather Satchel C, Reinforced Satchel R),
// torby za story questy 2, 4, 10 (Small Pouch C, Traveler Bag U, Adventurer Bag R – STORY.bag w data.js, daje je storySlots w quests.js).
// Stare zapisy: miejsca już dodane po dawnych wartościach (torby +5 / +4, questy +2) zostają bez zmian.
// Pełny plecak: walka (wyprawa i loch) się nie zaczyna, a sprzętu nie da się zdjąć – trzeba sprzedać albo użyć przedmiotów.
// Łup z innych źródeł (łowienie, crafting, gotowanie, nagrody) trafia do plecaka nawet ponad limit (nic nie przepada) – licznik świeci na czerwono.
// TORBY (kliknięcie w plecaku = +miejsca, przedmiot znika). Każda torba TYLKO RAZ w całej grze (me.bagsGot[klucz] = 1 w chwili dropu / craftu).
//   act = torba z dropu: 3% z każdego przeciwnika tego aktu na wyprawie (Light Bag – akt 1, Sturdy Bag – akt 2, Explorer Pack – akt 3)
//   craft = torba z Crafting → Gear (wiersz Bags; przepis znany od razu): materiały + złoto
//   quest = torba za story quest (indeks w STORY), trafia do plecaka po Claim
// Stary zapis: me.bagGot (dawny Light Bag z dowolnego przeciwnika) = Light Bag zdobyty; torba bez pola bag = Light Bag.
// Dawny Backpack Strap (ID 6404) usunięty, ID zarezerwowane.
const INV_START = 11;
const invCap = () => DEV ? Infinity : (me.invCap || INV_START);
const invFree = () => invCap() - inv.length;
const BAG_RSL = [2, 3, 4, 5];   // miejsca wg rzadkości torby: Common, Uncommon, Rare, Epic
const BAGS = {
  light:     { id: 6405, name: 'Light Bag', r: 0, val: 50, act: 0, ch: 0.03 },
  sturdy:    { id: 6406, name: 'Sturdy Bag', r: 2, val: 400, act: 1, ch: 0.03 },
  explorer:  { id: 6407, name: 'Explorer Pack', r: 3, val: 800, act: 2, ch: 0.03 },
  satchel:   { id: 6408, name: 'Leather Satchel', r: 0, val: 50, craft: { mats: [['wood', 2], ['meat', 2]], gold: 200 } },
  rsatchel:  { id: 6409, name: 'Reinforced Satchel', r: 2, val: 400, craft: { mats: [['frost_shard', 5], ['bone', 5], ['wood', 5]], gold: 300 } },
  pouch:     { id: 6410, name: 'Small Pouch', r: 0, val: 50, quest: 1 },      // story quest 2
  traveler:  { id: 6411, name: 'Traveler Bag', r: 1, val: 150, quest: 3 },    // story quest 4
  adventurer:{ id: 6412, name: 'Adventurer Bag', r: 2, val: 400, quest: 9 }   // story quest 10
};
Object.values(BAGS).forEach(b => b.slots = BAG_RSL[b.r]);
const BAG = { e: '👜', img: 'materials/light_bag.png' };   // wspólna ikona toreb (na razie jedna grafika, kolor ramki = rzadkość)
const bagKey = i => (i && i.bag) || 'light', bagOf = i => BAGS[bagKey(i)];
const makeBag = (k = 'light') => ({ isBag: 1, bag: k, sl: 'bag', r: BAGS[k].r, name: BAGS[k].name, val: BAGS[k].val, s: {} });
const bagGot = k => !!((me.bagsGot && me.bagsGot[k]) || (k === 'light' && me.bagGot));
const bagHeld = (k, extra = []) => [...inv, ...(me.pendLoot || []), ...extra].some(x => x && x.isBag && bagKey(x) === k);
const markBag = k => { me.bagsGot = me.bagsGot || {}; me.bagsGot[k] = 1; };
// torby z dropu możliwe od przeciwnika m (tylko wyprawa, akt przeciwnika = akt torby)
const bagDrops = (m, extra = []) => DEV ? [] : Object.keys(BAGS).filter(k => BAGS[k].act != null && BAGS[k].act === bannerAct(m) && !bagGot(k) && !bagHeld(k, extra));
// torby z craftingu: znane od razu; da się zrobić raz (potem wiersz pokazuje „Crafted”)
const BAG_CRAFT = Object.keys(BAGS).filter(k => BAGS[k].craft);
const canCraftBag = k => { const c = BAGS[k].craft; return !!c && !bagGot(k) && c.mats.every(([m, q]) => matQty(m) >= q) && window.G_GLOBAL >= (c.gold || 0); };
window.craftBag = k => {
  if (busy || !canCraftBag(k)) return;
  const c = BAGS[k].craft;
  c.mats.forEach(([m, q]) => { const x = inv.find(y => y.mat && y.sl === m); x.qty -= q; if (x.qty <= 0) inv.splice(inv.indexOf(x), 1); });
  window.G_GLOBAL -= c.gold || 0; markBag(k);
  const it = makeBag(k); it.fresh = 1; inv.push(it);
  say(`Crafted: <b class="t${it.r}">${it.name}</b>!`, 'crit');
  render(); flyToInv('bag:' + k, it);
};
for (let k = inv.length - 1; k >= 0; k--) if (inv[k] && inv[k].isStrap) inv.splice(k, 1);   // stare zapisy: usunięty Backpack Strap znika z plecaka
const invFullMsg = need => {   // komunikat o pełnym plecaku: dymek w prawym górnym rogu + mignięcie nagłówka plecaka
  // jedno okienko naraz: kolejne kliknięcia tylko odświeżają tekst, czas 3,5 s od nowa i lekko je podbijają (wcześniej każde kliknięcie dokładało nowe – mogły zasłonić prawą stronę)
  const pc = $('popup-container'); if (pc) { let d = pc.querySelector('.popup-msg.invfull');
    if (!d) { d = document.createElement('div'); d.className = 'popup-msg invfull'; pc.appendChild(d); }
    else d.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 180, easing: 'ease-out' });
    d.innerHTML = `<span><b>Backpack full!</b> Sell or use items to free ${need > 1 ? need + ' slots' : 'a slot'}.</span>`;
    clearTimeout(d._t); d._t = setTimeout(() => d.remove(), 3500); }
  const h = $('invcap'); if (h) { h.classList.remove('flash'); void h.offsetWidth; h.classList.add('flash'); }
};
// PULSUJĄCA RYBA (panel łowienia): przy każdym braniu sprite ryby nad paskiem zaczyna pulsować w losowym momencie
// między PULSE_FROM a PULSE_TO paska (0.2–0.8) i pulsuje aż do złowienia ryby. Kliknięcie w pulsującą rybę = +1 Fishing Guide.
// PULSE_CHANCE = szansa, że w danym braniu ryba w ogóle zapulsuje (0.5 = 50% cykli łowienia).
const PULSE_FROM = 0.2, PULSE_TO = 0.8, PULSE_CHANCE = 0.5;
// LIMIT Fishing Guide z jednej ryby: 10 z każdej (razem 70).
// Po osiągnięciu limitu ta ryba już nie pulsuje. Licznik: fishing.guides[id ryby].
const guideCap = fid => 10;   // limit Fishing Guide: 10 z każdej ryby (7 ryb = 70 guidów)
const guidesGot = fid => (fishing.guides && fishing.guides[fid]) || 0;
function giveGuide() {
  const g = inv.find(x => x.isGuide);
  if (g) { g.qty = (g.qty || 1) + 1; g.fresh = 1; }
  else inv.push({ isGuide: 1, sl: 'guide', r: GUIDE.r, name: GUIDE.name, qty: 1, val: GUIDE.val, s: {}, fresh: 1 });
  say(`Found: <b class="t${GUIDE.r}">${GUIDE.name}</b>!`, 'crit');
}
// czy ryba właśnie pulsuje (można kliknąć po Fishing Guide)
const fishGlowing = () => fishing.active && !!fishing.pulseAt && !fishing.pulseDone && Date.now() >= fishing.pulseAt && guidesGot(fishing.sel) < guideCap(fishing.sel);
// KLIK W DUŻĄ RYBĘ: nie łowisz → start łowienia; ryba pulsuje → Fishing Guide; łowisz, ryba nie pulsuje → stop łowienia
window.clickFishAvatar = () => {
  if (!fishGlowing()) { toggleFishing(); return; }
  fishing.pulseDone = true;
  fishing.guides = fishing.guides || {}; fishing.guides[fishing.sel] = guidesGot(fishing.sel) + 1;
  giveGuide();
  render();
  // ANIMACJA: Fishing Guide wylatuje z okna ryby do swojej komórki w plecaku (albo do ikony plecaka), komórka podskakuje, obok „+1 Fishing Guide”
  const fr = document.querySelector('#fish-avatar .fish-av-frame'); if (fr && fr.offsetParent) flyMade(fr, inv.find(x => x.isGuide));
};
document.head.insertAdjacentHTML('beforeend', '<style>'
  + '.fdrops-lbl{font-size:14px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.05em;margin:4px 0 4px}'
  + '.fdrops{display:flex;flex-wrap:wrap;gap:8px}.fdrop{display:flex;flex-direction:column;align-items:center;gap:2px;cursor:url(assets/ui/cursor_t1.png) 1 1,help}'
  + '.fdrop .cell{width:44px;height:44px;display:flex;align-items:center;justify-content:center;cursor:url(assets/ui/cursor_t1.png) 1 1,help}.fdrop .cell.undisc{border-style:dashed}'
  + '.fdrop small{font-size:14px;font-weight:700;color:var(--c2)}'
  + '</style>');
document.head.insertAdjacentHTML('beforeend', '<style>@keyframes fishpulse{0%,100%{transform:scale(1);filter:drop-shadow(0 0 0 #f2c20000)}50%{transform:scale(1.12);filter:drop-shadow(0 0 10px #f2c200)}}'
  + '#fish-avatar{display:flex;justify-content:center;width:100%;padding:6px 0;user-select:none}#fish-avatar img,#fish-avatar .ic{transition:opacity .2s}'
  + '#fish-avatar.idle img,#fish-avatar.idle .ic{opacity:.55}'
  // ramka ryby (180 px, sprite 160 px = ×10 siatki 16×16 – większa ryba, wypełnia stałą wysokość karty): jak komórka plecaka (tło karty, zaokrąglona obwódka w kolorze rzadkości ryby); kursor zawsze „palec wskazujący”
  + '#fish-avatar .fish-av-frame{width:180px;height:180px;flex:none;border-radius:12px;cursor:url(assets/ui/cursor_t1_hover.png) 1 1,pointer}#fish-avatar.pulse img,#fish-avatar.pulse .ic{animation:fishpulse .6s ease-in-out infinite}</style>');

// settery: zmienne tej części zmieniane w innych częściach (importy są tylko do odczytu)
export function __set_bagPage(v) { return (bagPage = v); }
export function __set_craftQty(v) { return (craftQty = v); }
export function __set_craftTab(v) { return (craftTab = v); }
export { PBGS, paintTreeBg, timberMig, mig1207, FSPDS, FSPD_BASE, FSPD_UNL, BAGS, BAG_CRAFT, bagKey, bagOf, bagDrops, bagGot, markBag, canCraftBag, isCraftEq, $, AMULET_SPRITES, ARMOR_SPRITES, ASSETS_DIR, BAG, BAG_SLOTS, BANNER, BGKS, BOOTS_SPRITES, COOK_MAX, COOK_QTY, CRAFT_FISH, CRAFT_FISH_FP, DESIGN_IMG, DISHES, EMO, EMO_CUT, EMO_HAS, FBGS, FONT, FONTS, FOOD_MIN, GEAR_RECIPES, GLOVES_SPRITES, GUIDE, HELM_SPRITES, INV_START, LAY, LAY_FS, LAY_NEW, LVBS, LVFS, NAVSZS, NUMFS, PRESS_SEL, PULSE_CHANCE, PULSE_FROM, PULSE_TO, RECIPES, RING_SPRITES, ROD_DESIGN_CH, ROD_DESIGN_GOLD, SCROLLS, SHIELD_SPRITES, STORNS, TRINKET_SPRITES, UNLOCK, WEAPON_SPRITES, actsOn, addCookXp, armorSprite,  bagPage, bannerAct, bannerDropOk, canCook, canCraftFish, canCraftGear, canCraftScroll, cookLvl, cookLvlOk, cookNeed, cookShown, cookXp, craftQty, craftSel, craftTab, curDun, dKey, dProgOf, deEmoji, dishIco, dunLvlOk, dunProg, eatFood, fishGlowing, gearRecipeOf, giveGuide, giveMat, giveMatQuiet, goldAmt, goldIco, goldTgt, guideCap, guidesGot, hasFixed, helmSprite, invCap, invFree, invFullMsg, knowsRecipe, locOpen, makeBag, makeBanner, makeCraftFish, makeDish, matQty, matRow, mobOpen, newRecipeTimers, newRecipes, noEmo, popClosing, popKey, popPlace, popSet, pressRel, recipeRow, recipeRowCompact, renderCook, ringSprite, savedAt, scrollIco, scrollKind, setDProgOf, setHead, slp, spIco, trinketSprite, uiIco, updateCookBar, useScroll, weaponSprite };
