import { TOKEN_UPG, DEV, SL, NAMES, RAR, ST, LOCS, ACTS, ALL_LOCS, ACT_START, DUN, DUNS, UPG, upgBranch, upgPos, SKILL_ICON_CENTER, MATS, FISH, FISH_LOCKED, R, I, P, UNIQUES, makeUnique, FIXED_ITEMS, makeFixed, FISH_SETS, GEAR_SETS, namesFor, devFlag, DEV_TIME, PANEL_KEY, setTimeOff } from './data.js';
import { me, eq1, eq2, inv, G, up, upgTree, fishing, upgradeItem, equipPage, currentZoom, panX, panY, panMoved, panDrag, view, eloc, esel, dloc, dprog, busy, cdEnd, sellMode, drag, lastMob, showInfo, showDunUnlockMsg, dunMsgClosed, showNoRodMsg, buffStrEnd, lastMouseE, setEquipPage, setView, setEloc, setEsel, setDloc, setDprog, setBusy, setSellMode, setLastMouseE, setDrag, setPanDrag, setPanMoved, setPanX, setPanY, setCurrentZoom, setShowInfo, setLastMob, setShowDunUnlockMsg, setDunMsgClosed, setShowNoRodMsg, setCdEnd, setBuffStrEnd, buffDexEnd, setBuffDexEnd, foodBuff, setUpgradeItem, eact, actsUnlocked, setEact, setActsUnlocked, locUnlocked, setLocUnlocked, gear, der, ub, mstats, HP_MUL, ENEMY_HP, CRIT_K, CRIT_C, CRIT_CAP } from './state.js';
import { hasRod, upgradeRod, upgradeGear, upgradeCost, makeRod, makeHook, isRod, isUpgradable, gearLevel, gearMaxLevel, previewGear, fishPower, canFish, ROD_TIERS, HOOK_TIERS } from './fishing.js';
import { hit, armorRed, ARMOR_K } from './combat.js';
import { loadGame, saveGame, resetSave, startAutosave, SAVE_KEY, SLOT, SAVE_SLOTS, slotInfo, chooseSlot, deleteSlot } from './save.js';
import { headOf } from './heads.js';   // środek głowy w sprite – okrągłe portrety (układ New)
import { playSkill, impactFx, deathFx, attackSnd, hitSnd, hurtSnd, hurtFx, readySnd, levelUpSnd, shineFx, getVol, setVol, typeSnd, btnSnd } from './skillfx.js';   // animacje umiejętności + dźwięk walki, głośność (Settings → Sound volume)
import { startMusic, getMusVol, setMusVol } from './music.js';   // muzyka w tle (5 utworów w pętli), głośność: Settings → Music volume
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
// TŁO STRONY (TEST, Settings → Background, układ New): czarne (domyślnie na czas testu) albo kolor palety; localStorage 'arena_bgk'
const BGKS = [['black', 'Black'], ['palette', 'Palette color']];
document.body.dataset.bgk = (() => { try { const v = localStorage.getItem('arena_bgk'); return BGKS.some(x => x[0] === v) ? v : 'black'; } catch (e) { return 'black'; } })();
// ODZNAKA POZIOMU NA PASKU XP (TEST, Settings → Level badge, układ New): 'circle' = dotychczasowe koło, a–h = ramki z PixelLab (assets/ui/level); localStorage 'arena_lvb'
const LVBS = [['circle', 'Circle'], ['a', 'A'], ['b', 'B'], ['c', 'C'], ['d', 'D'], ['e', 'E'], ['f', 'F'], ['g', 'G'], ['h', 'H']];
document.body.dataset.lvb = (() => { try { const v = localStorage.getItem('arena_lvb'); return LVBS.some(x => x[0] === v) ? v : 'd'; } catch (e) { return 'd'; } })();
// CZCIONKA LICZBY POZIOMU W RAMCE (TEST, Settings → Level number): Silkscreen Bold / Bungee / jak reszta liczb; localStorage 'arena_lvf'
const LVFS = [['silk', 'Silkscreen'], ['bungee', 'Bungee'], ['num', 'Same as numbers']];
document.body.dataset.lvf = (() => { try { const v = localStorage.getItem('arena_lvf'); return LVFS.some(x => x[0] === v) ? v : 'silk'; } catch (e) { return 'silk'; } })();
// OZDOBNE ROGI PANELI (Settings → Corner ornaments, układ New): 'on' (domyślnie) / 'off' = dawne romby; localStorage 'arena_orn'
document.body.dataset.orn = (() => { try { return localStorage.getItem('arena_orn') === 'off' ? 'off' : 'on'; } catch (e) { return 'on'; } })();
// ORNAMENTY PANELU STATYSTYK (TEST, Settings → Stats ornaments, układ New): clasp (domyślnie) / rule / step / off; localStorage 'arena_storn'
const STORNS = [['clasp', 'Clasp'], ['rule', 'Rule'], ['step', 'Step'], ['off', 'Off']];
// TŁO WALKI (TEST, Settings → Fight background, układ New): classic (gradienty, domyślnie) / bricks / dungeon / arena – pikselowe obrazy assets/ui/fight/bg_*.png; localStorage 'arena_fbg'
const FBGS = [['classic', 'Classic'], ['bricks', 'Bricks'], ['dungeon', 'Dungeon'], ['arena', 'Arena']];
document.body.dataset.fbg = (() => { try { const v = localStorage.getItem('arena_fbg'); return FBGS.some(x => x[0] === v) ? v : 'classic'; } catch (e) { return 'classic'; } })();
document.body.dataset.storn = (() => { try { const v = localStorage.getItem('arena_storn'); return STORNS.some(x => x[0] === v) ? v : 'clasp'; } catch (e) { return 'clasp'; } })();
// RAMKI SLOTÓW EKWIPUNKU (TEST, Settings → Slot frames, układ New): 'on' (domyślnie) = ramki PixelLab w kolorze rzadkości, 'off' = dawne sloty; localStorage 'arena_slotf'
document.body.dataset.slotf = (() => { try { return localStorage.getItem('arena_slotf') === 'off' ? 'off' : 'on'; } catch (e) { return 'on'; } })();
const NUMFS = [['teko', 'Teko'], ['bebas', 'Bebas Neue'], ['barlow', 'Barlow Condensed'], ['pixeloid', 'Pixeloid Sans'], ['pixelop', 'Pixel Operator'], ['m5x7', 'm5x7'], ['m6x11', 'm6x11'], ['cascadia', 'Same as text']];
document.body.dataset.numf = (() => { try { const v = localStorage.getItem('arena_numf'); return NUMFS.some(x => x[0] === v) ? v : 'm6x11'; } catch (e) { return 'm6x11'; } })();   // domyślnie m6x11 (jak tekst)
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
    const top = mk('header', 'topbar', `<div class="tlogo">ARENA</div><i class="hd tbhead"></i><div id="tb-who"></div><div id="tb-buffs"></div><span class="tsp"></span><div id="tb-cur"></div>`);
    w.prepend(top);
    $('tb-who').append($('lvl')); $('tb-buffs').append($('buffs-container')); $('tb-cur').append($('sp'), $('gold'));
    // pasek XP: pod walką, przyklejony do dołu ekranu (środkowa kolumna), nad jego środkiem obecny poziom; tekst poziomu w górnym pasku schowany
    { const xp = eqCard.querySelector('.xpbar'); if (xp) { const d = mk('div', 'xpdock', '<div id="xplv"></div>'); xp.insertAdjacentHTML('beforeend', '<span id="xptx"></span>'); d.append(xp); main.append(d); } }
    // C – lewa kolumna: okno ekwipunku, a pod nim zawsze widoczne statystyki
    const l = mk('div', 'lcol'); eqCard.before(l);
    l.append(eqCard, mk('div', 'stats-tab', '<div class="stnew stsheet"></div>'));
    // OKNO WYSKAKUJĄCE (prawy dolny róg, nad paskiem przycisków): plecak albo lista questów – otwierane przyciskami Backpack / Quests z paska
    const pop = mk('div', 'popwin', '<button class="popx">X</button>'); w.appendChild(pop); pop.append($('invcard'), $('quest-side'), mk('div', 'qlocked', 'Quests unlock at level 5.'));
    $('invcard').append(mk('div', 'invfoot')); $('invfoot').append($('gold'), $('sellbtn'));   // ZŁOTO: w dolnym pasku plecaka, po lewej (naprzeciw Sell)   // Sell w prawym dolnym rogu okna plecaka (X zajmuje prawy górny)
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
  // ZAMYKANIE (X, drugi klik w ikonę, Esc): odwrotność otwierania – okno „chowa się” do ikony (150 ms), dopiero potem znika
  if (!k && was && w0 && w0.animate && !popClosing) { popKey = null; document.querySelectorAll('#dock [data-lp]').forEach(x => x.classList.remove('on'));
    popClosing = w0.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.02)', opacity: 1, offset: .2 }, { transform: 'scale(.55)', opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' });
    popClosing.onfinish = () => { popClosing.cancel(); popClosing = null; if (!popKey) document.body.classList.remove('pop-bag', 'pop-q'); }; return; }
  if (popClosing) { popClosing.onfinish = null; popClosing.cancel(); popClosing = null; }   // ponowne otwarcie w trakcie zamykania – przerwij chowanie
  popKey = k; document.body.classList.toggle('pop-bag', k === 'bag'); document.body.classList.toggle('pop-q', k === 'quests'); document.querySelectorAll('#dock [data-lp]').forEach(x => x.classList.toggle('on', x.dataset.lp === k)); popPlace();
  // OKNO „WYRASTA” Z IKONY (origin awareness): powiększenie od prawego dolnego rogu, który stoi przy klikniętej ikonie – 150 ms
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
window.closeNoRodMsg = () => { setShowNoRodMsg(false); render(); };
window.upgradeRod = () => { upgradeRod(render, t => say(t)); };
// ulepszenie wędki albo haczyka ze slotu ulepszania (zakładka Tackle Upgrade)
window.upgradeGear = () => { upgradeGear(render, (t, c) => say(t, c)); };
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
let craftTab = 'scrolls';
const craftSel = { scrolls: 'scroll:str', gear: null };
let craftQty = 1;
// Craft xN: wykonuje przepis N razy z rzędu (przerywa, gdy zabraknie materiałów); licznik wraca do 1
window.craftMany = (n, t, k) => { const can = () => t === 'scroll' ? canCraftScroll(k) : canCraftGear(k);
  for (let i = 0; i < n && !busy && can(); i++) t === 'scroll' ? window.craftScroll(k) : window.craftGear(k);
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
const ROD_DESIGN_GOLD = 500, ROD_DESIGN_CH = 0.05;   // projekt wędki Stick and String: koszt craftingu (złoto) i szansa dropu w Forest
const GEAR_RECIPES = [
  { to: 'rod', gold: ROD_DESIGN_GOLD, mats: [['wood', 5]] },   // Stick and String – 500 złota + 5 Wood (projekt i drewno z Forest)
  { from: 'boonie', to: 'seasoned_cap', mats: [['catfish_scale', 5]] },
  { from: 'parka', to: 'seasoned_parka', mats: [['catfish_scale', 5]] },
  { from: 'wellies', to: 'seasoned_wellies', mats: [['catfish_scale', 5]] },
  { from: 'lantern', to: 'seasoned_lantern', mats: [['catfish_scale', 5]] },
  { from: 'seasoned_cap', to: 'hunter_helmet', mats: [['light_of_anglerfish', 5]] },
  { from: 'seasoned_parka', to: 'hunter_parka', mats: [['light_of_anglerfish', 5]] },
  { from: 'seasoned_wellies', to: 'hunter_wellies', mats: [['light_of_anglerfish', 5]] },
  { from: 'seasoned_lantern', to: 'hunter_lantern', mats: [['light_of_anglerfish', 5]] },
  { to: 'tide_ring', mats: [['eye_of_cod', 9], ['catfish_scale', 9], ['barracuda_fang', 9], ['light_of_anglerfish', 9]] }   // po 9 (6 + 50%, zaokr. w górę)
];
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
function giveMatQuiet(k) { const m = sayMute; sayMute = true; try { giveMat(k); } finally { sayMute = m; } }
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
  + '.rrow{position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;padding:6px 8px;border:1px solid var(--bd);border-radius:8px;background:var(--card);cursor:help;flex:none}'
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
  + '.rrow.compact{cursor:default}.rrow.compact .rmats{margin-left:auto;display:flex;gap:10px;align-items:center}'
  + '.rrow.compact .rmats>span{display:inline-flex;align-items:center;gap:4px;font-weight:700;cursor:help}.rrow.compact button{margin-left:12px}'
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
  render();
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
// PLECAK (wersja A): na start 11 miejsc (+5 z Light Bag) (każdy przedmiot / stos = 1 miejsce); DEV – bez limitu. Puste miejsca widać jako wolne pola (bez kłódek).
// Pełny plecak: walka (wyprawa i loch) się nie zaczyna, a sprzętu nie da się zdjąć – trzeba sprzedać albo użyć przedmiotów.
// Łup z innych źródeł (łowienie, crafting, gotowanie, nagrody) trafia do plecaka nawet ponad limit (nic nie przepada) – licznik świeci na czerwono.
// LIGHT BAG (ID 6405, common): +5 miejsc w plecaku po kliknięciu; 3% z każdego przeciwnika (wyprawa i lochy), wypada TYLKO RAZ w całej grze
// (me.bagGot = 1 w chwili dropu – potem znika z puli i z listy dropów). Dawny Backpack Strap (ID 6404) usunięty, ID zarezerwowane.
const INV_START = 11;
const invCap = () => DEV ? Infinity : (me.invCap || INV_START);
const invFree = () => invCap() - inv.length;
const BAG = { name: 'Light Bag', r: 0, val: 50, e: '👜', img: 'materials/light_bag.png', ch: 0.03, slots: 5 };
const makeBag = () => ({ isBag: 1, sl: 'bag', r: BAG.r, name: BAG.name, val: BAG.val, s: {} });
const bagDropOk = (extra = []) => !DEV && !me.bagGot && ![...inv, ...(me.pendLoot || []), ...extra].some(x => x && x.isBag);
for (let k = inv.length - 1; k >= 0; k--) if (inv[k] && inv[k].isStrap) inv.splice(k, 1);   // stare zapisy: usunięty Backpack Strap znika z plecaka
const invFullMsg = need => {   // komunikat o pełnym plecaku: dymek w prawym górnym rogu + mignięcie nagłówka plecaka
  const pc = $('popup-container'); if (pc) { const d = document.createElement('div'); d.className = 'popup-msg'; d.innerHTML = `<span><b>Backpack full!</b> Sell or use items to free ${need > 1 ? need + ' slots' : 'a slot'}.</span>`; pc.appendChild(d); setTimeout(() => d.remove(), 3500); }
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
};
document.head.insertAdjacentHTML('beforeend', '<style>'
  + '.fdrops-lbl{font-size:14px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.05em;margin:4px 0 4px}'
  + '.fdrops{display:flex;flex-wrap:wrap;gap:8px}.fdrop{display:flex;flex-direction:column;align-items:center;gap:2px;cursor:help}'
  + '.fdrop .cell{width:44px;height:44px;display:flex;align-items:center;justify-content:center;cursor:help}.fdrop .cell.undisc{border-style:dashed}'
  + '.fdrop small{font-size:14px;font-weight:700;color:var(--c2)}'
  + '</style>');
document.head.insertAdjacentHTML('beforeend', '<style>@keyframes fishpulse{0%,100%{transform:scale(1);filter:drop-shadow(0 0 0 #f2c20000)}50%{transform:scale(1.12);filter:drop-shadow(0 0 10px #f2c200)}}'
  + '#fish-avatar{display:flex;justify-content:center;width:100%;padding:6px 0;user-select:none}#fish-avatar img,#fish-avatar .ic{transition:opacity .2s}'
  + '#fish-avatar.idle img,#fish-avatar.idle .ic{opacity:.55}'
  // ramka ryby (180 px, sprite 160 px = ×10 siatki 16×16 – większa ryba, wypełnia stałą wysokość karty): jak komórka plecaka (tło karty, zaokrąglona obwódka w kolorze rzadkości ryby); kursor zawsze „palec wskazujący”
  + '#fish-avatar .fish-av-frame{width:180px;height:180px;flex:none;border-radius:12px;cursor:pointer}#fish-avatar.pulse img,#fish-avatar.pulse .ic{animation:fishpulse .6s ease-in-out infinite}</style>');
// ===== EFEKTY ŁOWIENIA (lecąca ryba, liczby nad rybą, „x2!”, baner rzadkiego dropu, napięty pasek) =====
// fishTick() wrzuca zdarzenia do fxQueue, a playFx() odtwarza je PO render() (żeby komórki plecaka już istniały).
let fxQueue = [], offlineLog = null, sayMute = false;
const RCOL = r => r >= 5 ? '#e53935' : r === 4 ? '#f2c200' : `var(--c${r || 0})`;
const RNAME = ['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'];
document.head.insertAdjacentHTML('beforeend', '<style>'
  + '#fx-layer{position:fixed;inset:0;pointer-events:none;z-index:300;overflow:hidden}'
  + '.fx-fly{position:absolute;width:64px;height:64px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 6px #0008)}'
  + '.fx-float{position:absolute;transform:translate(-50%,0);font-weight:800;font-size:16px;white-space:nowrap;text-align:center;text-shadow:0 1px 0 #000,0 0 6px #000;animation:fxup 2.2s ease-out forwards}'
  + '.fx-float.big{font-size:34px;color:#f2c200;font-weight:900}'
  + '.fx-float .fx-lvl{display:block;font-size:32px;font-weight:900;color:#f2c200;letter-spacing:1px;text-shadow:0 2px 0 #000,0 0 10px #f2c20088}'
  + '.fx-float .fx-lvst{display:block;font-size:15px;color:#3fdc3f;line-height:1.25;text-shadow:1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,0 0 6px #000}'
  + '.xporb{display:block;width:16px;height:16px;background:url(' + ASSETS_DIR + '/ui/ui_xp.png) center/100% no-repeat;image-rendering:pixelated}'   // kula XP: sprite 16×16 (PixelLab)
  + '.rwpop{animation:rwpop .45s ease-out}@keyframes rwpop{0%{transform:scale(1);box-shadow:none}35%{transform:scale(1.05);box-shadow:0 0 14px 3px #f2c20088}100%{transform:scale(1);box-shadow:none}}'
  + '@keyframes fxup{0%{opacity:0;transform:translate(-50%,10px) scale(.6)}15%{opacity:1;transform:translate(-50%,0) scale(1.18)}30%{transform:translate(-50%,-6px) scale(1)}75%{opacity:1;transform:translate(-50%,-44px)}100%{opacity:0;transform:translate(-50%,-64px)}}'
  + '.fx-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--fc) 55%,transparent),transparent 65%);animation:fxflash 1s ease-out forwards}'
  + '@keyframes fxflash{0%{opacity:0}15%{opacity:1}100%{opacity:0}}'
  + '.fx-banner{position:absolute;left:50%;top:38%;display:flex;align-items:center;gap:16px;padding:14px 24px;background:var(--card);border:2px solid var(--fc);border-radius:14px;box-shadow:0 0 34px var(--fc),0 8px 30px #000a;animation:fxban 1.9s ease-out forwards}'
  + '.fx-banner.big{animation-duration:2.6s;padding:18px 30px}.fx-banner.big .fx-b-ico{animation:fxglow .5s ease-in-out infinite alternate}'
  + '@keyframes fxban{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.12)}22%{transform:translate(-50%,-50%) scale(1)}85%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-62%) scale(.95)}}'
  + '@keyframes fxglow{from{box-shadow:0 0 6px var(--fc)}to{box-shadow:0 0 22px 4px var(--fc)}}'
  + '.fx-b-head{font-size:26px;font-weight:900;letter-spacing:2px;color:var(--fc);text-shadow:0 1px 0 #000,0 0 8px #0008}'
  + '.fx-b-ico{width:76px;height:76px;flex:none;display:flex;align-items:center;justify-content:center}'
  + ':is(.cell,#lpc).fx-pop{animation:fxpop .35s ease-out}@keyframes fxpop{0%{transform:scale(1)}40%{transform:scale(1.28)}100%{transform:scale(1)}}'
  + '#fish-live .xpbar.tense{animation:fxtense .11s linear infinite;box-shadow:0 0 8px var(--ac)}'
  + '@keyframes fxtense{0%,100%{transform:translate(0,0)}25%{transform:translate(-1px,0)}75%{transform:translate(1px,0)}}'
  + '#fish-avatar.catch .fish-av-frame{animation:fxcatch .4s ease-out}@keyframes fxcatch{0%{transform:scale(1)}30%{transform:scale(.86)}65%{transform:scale(1.08)}100%{transform:scale(1)}}'
  // okno While you were away
  + '#offline-ov{position:fixed;inset:0;z-index:250;background:#000b;display:flex;align-items:center;justify-content:center}'
  + '.off-box{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:18px 22px;max-width:540px;width:calc(100% - 32px);max-height:86vh;overflow:auto;box-shadow:0 10px 40px #000c;animation:fxin .35s ease-out both}'
  + '.off-box h2{margin:0 0 4px}.off-sec{margin:14px 0 6px;font-weight:700}.off-grid{display:flex;flex-wrap:wrap;gap:6px}'
  + '.off-grid .cell{width:52px;height:52px;position:relative;display:flex;align-items:center;justify-content:center;cursor:help}'
  + '.off-grid .cell.rare{box-shadow:0 0 10px 2px var(--fc)}'
  + '.fx-setglow{position:absolute;border-radius:10px;border:2px solid #3fdc3f;box-shadow:0 0 10px 2px #3fdc3f99,inset 0 0 8px #3fdc3f66;animation:fxsetg 1.4s ease-out both}'
  + '.fx-setglow.full{border:3px solid #f2c200;box-shadow:0 0 14px 4px #f2c200aa,inset 0 0 10px #f2c20077;animation:fxsetf 2s ease-out both}'
  + '.fx-setfull{font-size:20px;color:#f2c200;animation:fxshine .5s ease-in-out 3 alternate}@keyframes fxshine{from{text-shadow:0 1px 0 #000,0 0 6px #000}to{text-shadow:0 1px 0 #000,0 0 14px #f2c200}}'
  + '.fx-spark{position:absolute;color:#f2c200;font-size:14px;text-shadow:0 0 6px #f2c200;transform:translate(-50%,-50%);animation:fxspark .9s ease-out forwards}@keyframes fxspark{0%{opacity:1;transform:translate(-50%,-50%) scale(.6)}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1.1)}}'
  + '@keyframes fxsetg{0%{opacity:0;transform:scale(1.25)}20%{opacity:1;transform:scale(1)}70%{opacity:1}100%{opacity:0}}'
  + '@keyframes fxsetf{0%{opacity:0;transform:scale(1.25)}15%{opacity:1;transform:scale(1)}35%{transform:scale(1.05)}50%{transform:scale(1)}80%{opacity:1}100%{opacity:0}}'
  + '.fx-in{animation:fxin .35s ease-out both}@keyframes fxin{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}'
  + '</style>');
function fxLayer() { let l = $('fx-layer'); if (!l) { l = document.createElement('div'); l.id = 'fx-layer'; document.body.appendChild(l); } return l; }
// LEVEL UP (układ New, wariant A „wybuch z odznaki”): z odznaki poziomu na pasku XP wychodzą 2 złote pierścienie i 10 promieni,
// nad nią napis „LEVEL UP”, obok po kolei 3 napisy (ikona statystyki + „+N” + skrót, bez ramki); wartości w panelu statystyk błyskają na zielono. rc = prostokąt odznaki.
function levelUpBurst(rc, dl) {
  const L = fxLayer(), cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
  const el = (css, html = '') => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;pointer-events:none;z-index:60;' + css; d.innerHTML = html; L.appendChild(d); return d; };
  for (let k = 0; k < 2; k++) { const r = el(`left:${cx - 40}px;top:${cy - 40}px;width:80px;height:80px;border:4px solid #e0c48e;border-radius:50%;box-shadow:0 0 14px #e0c48e`);
    r.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 700, delay: k * 140, easing: 'ease-out', fill: 'both' }).finished.then(() => r.remove()); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + Math.PI / 2, d = el(`left:${cx - 3}px;top:${cy - 13}px;width:6px;height:26px;background:#ecd29c;box-shadow:0 0 8px #ecd29c`);
    d.animate([{ transform: `rotate(${a}rad) translateY(-20px)`, opacity: 1 }, { transform: `rotate(${a}rad) translateY(-90px)`, opacity: 0 }], { duration: 600, easing: 'ease-out', fill: 'both' }).finished.then(() => d.remove()); }
  const t = el(`left:${cx}px;top:${cy - 140}px;white-space:nowrap;font:700 34px 'Silkscreen',monospace;color:#ecd29c;letter-spacing:2px;text-shadow:3px 3px 0 #000,0 0 14px #ecd29c88`, 'LEVEL UP');
  t.animate([{ transform: 'translateX(-50%) translateY(30px) scale(.4)', opacity: 0 }, { transform: 'translateX(-50%) translateY(0) scale(1.2)', opacity: 1, offset: .15 }, { transform: 'translateX(-50%) scale(1)', offset: .25 }, { transform: 'translateX(-50%)', opacity: 1, offset: .8 }, { transform: 'translateX(-50%) translateY(-30px)', opacity: 0 }], { duration: 2200, fill: 'both' }).finished.then(() => t.remove());
  [['skill_str', 'STR', 'Strength'], ['skill_dex', 'DEX', 'Dexterity'], ['skill_con', 'VIT', 'Vitality']].forEach(([ic, ab, name], i) => setTimeout(() => {
    const ch = el(`left:${cx + (i - 1) * 120}px;top:${cy - 92}px;display:flex;align-items:center;gap:6px`,   /* sam tekst z ikoną, bez ramki */
      `<img src="${ASSETS_DIR}/skills/${ic}.png" alt="" style="width:32px;height:32px;image-rendering:pixelated;display:block"><b style="font:26px/1 'Teko Num',sans-serif;color:#7fe08a;text-shadow:2px 2px 0 #000">+${dl}</b><span style="font-size:13px;color:var(--tx);text-shadow:2px 2px 0 #000,0 0 4px #000">${ab}</span>`);
    ch.animate([{ transform: 'translateX(-50%) scale(0)', opacity: 0 }, { transform: 'translateX(-50%) scale(1.2)', opacity: 1, offset: .12 }, { transform: 'translateX(-50%) scale(1)', offset: .2 }, { transform: 'translateX(-50%)', opacity: 1, offset: .8 }, { transform: 'translateX(-50%) translateY(-24px)', opacity: 0 }], { duration: 2000, fill: 'both' }).finished.then(() => ch.remove());
    // wartość w panelu statystyk błyska na zielono (wiersz o tej nazwie)
    const row = [...document.querySelectorAll('.stsheet .str')].find(r => (r.querySelector('.stn') || {}).textContent === name), v = row && row.querySelector('b');
    if (v) v.animate([{ color: '#7fe08a', transform: 'scale(1.35)' }, { color: '#7fe08a', transform: 'scale(1)', offset: .5 }, { color: '' }], { duration: 700, easing: 'ease-out' });
  }, 300 + i * 130));
}
// tekst wylatujący w górę (x, y = środek, współrzędne okna)
function floatText(html, x, y, big, delay = 0) {
  setTimeout(() => {
    const e = document.createElement('div'); e.className = 'fx-float' + (big ? ' big' : ''); e.innerHTML = html;
    e.style.left = x + 'px'; e.style.top = y + 'px'; fxLayer().appendChild(e); setTimeout(() => e.remove(), 2300);   // napis widoczny 2.2 s (było 1.5 s)
  }, delay);
}
// ryba leci łukiem z dużego okna do swojej komórki w plecaku; komórka „podskakuje”
// small = bycatch: mniejsza ryba (40 px) startuje z prawego dolnego rogu okna ryby, leci niższym łukiem
function flyFish(id, delay, small) {
  const fr = document.querySelector('#fish-avatar .fish-av-frame'); if (!fr || !fr.offsetParent) return;
  const n = inv.findIndex(x => x.mat && x.sl === id), c0 = n >= 0 ? document.querySelector(`#inv [data-n="${n}"]`) : null, dock = $('lpc');
  // cel: widoczna komórka ryby w plecaku; gdy okno plecaka zamknięte (układ New) albo ryba jest w innej torbie – ikona plecaka w prawym dolnym rogu
  // (ukryta komórka ma prostokąt 0,0 – ryba leciała w lewy górny róg)
  const tgt = c0 && c0.offsetParent ? c0 : dock && dock.offsetParent ? dock : $('invcard'); if (!tgt || !tgt.offsetParent) return;
  const a = fr.getBoundingClientRect(), b = tgt.getBoundingClientRect(), h = small ? 20 : 32;
  const sx = (small ? a.right - 24 : a.left + a.width / 2) - h, sy = (small ? a.bottom - 24 : a.top + a.height / 2) - h, tx = b.left + b.width / 2 - h, ty = b.top + b.height / 2 - h;
  const e = document.createElement('div'); e.className = 'fx-fly'; e.innerHTML = matIco(id, h * 2, small ? 30 : 48);
  if (small) { e.style.width = e.style.height = h * 2 + 'px'; }
  e.style.left = sx + 'px'; e.style.top = sy + 'px'; e.style.opacity = '0'; fxLayer().appendChild(e);
  const mx = (tx - sx) / 2, my = Math.min(0, ty - sy) / 2 - (small ? 50 : 90);
  e.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${mx}px,${my}px) scale(.9)`, opacity: 1, offset: .45 }, { transform: `translate(${tx - sx}px,${ty - sy}px) scale(.45)`, opacity: .3 }],
    { duration: 750, delay, easing: 'ease-in', fill: 'both' }).onfinish = () => {
    e.remove();
    const c = tgt === c0 ? document.querySelector(`#inv [data-n="${n}"]`) : tgt;   // komórka (po przerysowaniu plecaka) albo ikona plecaka
    if (c) { c.classList.remove('fx-pop'); void c.offsetWidth; c.classList.add('fx-pop'); }
  };
}
// NAGRODA ZA WALKĘ: z przeciwnika (#fm) wylatują monety do panelu Gold i kulki XP do paska doświadczenia (prosto do celu).
// Liczba monet / kulek rośnie z nagrodą (2–7). Cel po trafieniu „podskakuje” i świeci; obok wylatuje napis +złoto / +XP.
// holdGold / holdXp = wartości pokazywane do czasu dolecenia nagrody (null = pokazuj aktualne)
let holdGold = null, holdXp = null;
const releaseGold = () => { if (holdGold !== null) { holdGold = null; render(); } };
const releaseXp = () => { if (holdXp !== null) { holdXp = null; render(); } };
// from = opcjonalny prostokąt startu (DOMRect), np. przycisk Complete questa; domyślnie przeciwnik w oknie walki
function flyReward(gold, xp, from) {
  setTimeout(() => { releaseGold(); releaseXp(); }, 1500);   // zabezpieczenie: zawsze pokaż aktualne wartości najpóźniej po 1,5 s
  const src = $('fm'); if (!from && (!src || !src.offsetParent)) { releaseGold(); releaseXp(); return; }
  const a = from || src.getBoundingClientRect(), sx0 = a.left + a.width / 2, sy0 = a.top + a.height / 2;
  const shoot = (n, target, make, size, onHit, delay0, right) => {   // right = cel przy prawej krawędzi (liczba złota)
    if (!target || !target.offsetParent) { onHit(null); return; }
    const b = target.getBoundingClientRect(), tx0 = right ? b.right - 28 : b.left + b.width / 2, ty0 = b.top + b.height / 2;
    for (let k = 0; k < n; k++) {
      const e = document.createElement('div'); e.className = 'fx-fly'; e.style.width = e.style.height = size + 'px'; e.innerHTML = make();
      const jx = (Math.random() - .5) * 50, jy = (Math.random() - .5) * 30;   // rozrzut startu – monety „wysypują się” z przeciwnika
      const sx = sx0 + jx - size / 2, sy = sy0 + jy - size / 2, tx = tx0 - size / 2 + (Math.random() - .5) * 16, ty = ty0 - size / 2;
      e.style.left = sx + 'px'; e.style.top = sy + 'px'; e.style.opacity = '0'; fxLayer().appendChild(e);
      // lot prosto do celu (bez łuku i odbicia w górę), 30% szybciej niż wcześniej
      e.animate([{ transform: 'translate(0,0) scale(.8)', opacity: 0 }, { transform: `translate(${(tx - sx) * .08}px,${(ty - sy) * .08}px) scale(1)`, opacity: 1, offset: .1 },
        { transform: `translate(${tx - sx}px,${ty - sy}px) scale(.7)`, opacity: .9 }],
        { duration: 595, delay: delay0 + k * 49, easing: 'ease-in', fill: 'both' }).onfinish = () => { e.remove(); if (k === n - 1) onHit(b); };
    }
  };
  const pop = el => { el.classList.remove('rwpop'); void el.offsetWidth; el.classList.add('rwpop'); };
  const nG = Math.max(2, Math.min(7, Math.round(2 + gold / 25))), nX = Math.max(2, Math.min(7, Math.round(2 + xp / 120)));
  if (gold > 0) shoot(nG, goldTgt(), () => goldIco(32), 32, b => { releaseGold(); if (b) { pop(goldTgt()); floatText(`<span style="color:#f2c200">+${gold}</span>`, b.right - 40, b.top - 4); } }, 0, true); else releaseGold();
  const bar = $('xpf') && $('xpf').parentElement;
  if (xp > 0) shoot(nX, bar, () => '<i class="xporb" style="width:32px;height:32px"></i>', 32, b => { releaseXp(); if (b) pop($('xpf').parentElement); }, 126); else releaseXp();   // bez napisu „+X XP” nad paskiem
}
// CRAFTING / COOKING: wytworzony przedmiot spada z ikony przepisu (wiersz z przyciskiem data-btn=key) prosto w dół do swojej komórki w plecaku; komórka „podskakuje”, nad przepisem wylatuje napis „+1 nazwa” w kolorze rzadkości. Wywoływać PO render().
function flyToInv(key, item) {
  if (!item) return;
  const btn = document.querySelector(`[data-btn="${key}"]`), src = btn && btn.closest('.rrow, .crdet') ? btn.closest('.rrow, .crdet').querySelector('.cell') : null;
  if (!src || !src.offsetParent) return;
  const n = inv.indexOf(item), c0 = n >= 0 ? document.querySelector(`#inv [data-n="${n}"]`) : null, dock = $('lpc');
  // cel: widoczna komórka w plecaku; gdy okno plecaka zamknięte (układ New) albo przedmiot jest w innej torbie – ikona plecaka (jak ryba i łup)
  const tgt = c0 && c0.offsetParent ? c0 : dock && dock.offsetParent ? dock : $('invcard'); if (!tgt || !tgt.offsetParent) return;
  const a = src.getBoundingClientRect(), b = tgt.getBoundingClientRect(), h = 24;
  const sx = a.left + a.width / 2 - h, sy = a.top + a.height / 2 - h, tx = b.left + b.width / 2 - h, ty = b.top + b.height / 2 - h;
  const e = document.createElement('div'); e.className = 'fx-fly'; e.style.width = e.style.height = h * 2 + 'px'; e.innerHTML = sizeIco(item, h * 2);
  e.style.left = sx + 'px'; e.style.top = sy + 'px'; e.style.opacity = '0'; fxLayer().appendChild(e);
  // lot prosto do celu (bez łuku w górę jak przy rybie) – przyspiesza jak spadający przedmiot
  e.animate([{ transform: 'translate(0,0) scale(1.1)', opacity: 1 }, { transform: `translate(${tx - sx}px,${ty - sy}px) scale(.6)`, opacity: .4 }],
    { duration: 600, easing: 'cubic-bezier(.55,0,1,.6)', fill: 'both' }).onfinish = () => {
    e.remove();
    const c = tgt === c0 ? document.querySelector(`#inv [data-n="${n}"]`) : tgt;   // komórka (po przerysowaniu plecaka) albo ikona plecaka
    if (c) { c.classList.remove('fx-pop'); void c.offsetWidth; c.classList.add('fx-pop'); }
  };
  floatText(`<span style="color:${item.r ? RCOL(item.r) : '#fff'}">+1 ${item.name}</span>`, a.left + a.width / 2 + 60, a.top + a.height / 2, false, 250);   // obok ikony, z opóźnieniem – nie nachodzi na „+XP” nad paskiem Cooking
}
// BANER RZADKIEGO DROPU (epic i lepsze, tylko jednorazowe – nie materiały): błysk w kolorze rzadkości + karta „EPIC DROP!” na środku ekranu; kolejka – po jednym
const bannerQ = []; let bannerBusy = false;
function rareBanner(it) { bannerQ.push(it); if (!bannerBusy) nextBanner(); }
function nextBanner() {
  const it = bannerQ.shift(); if (!it) { bannerBusy = false; return; }
  bannerBusy = true;
  const r = it.r || 0, big = r >= 4 || it.big, L = fxLayer();
  const fl = document.createElement('div'); fl.className = 'fx-flash'; fl.style.setProperty('--fc', RCOL(r)); L.appendChild(fl);
  const b = document.createElement('div'); b.className = 'fx-banner' + (big ? ' big' : ''); b.style.setProperty('--fc', RCOL(r));
  b.innerHTML = it.html || `<div class="fx-b-ico cell r${r}">${sizeIco(it, 64)}</div><div><div class="fx-b-head">${RNAME[r]} DROP!</div><b class="t${r}" style="font-size:18px">${it.name}</b></div>`;   // it.html = własna treść (np. SET COMPLETE!)
  L.appendChild(b);
  setTimeout(() => fl.remove(), 1000);
  setTimeout(() => { b.remove(); nextBanner(); }, big ? 2600 : 1900);
}
// EFEKT BONUSU SETOWEGO: po założeniu części, która przekracza próg bonusu setu.
//  • próg częściowy (np. 2/4): delikatna zielona poświata na slotach części setu + zielony napis nad ekwipunkiem „Angler (2/4)” i bonus
//  • komplet (4/4): to samo, ale bardziej „flashy” – złota pulsująca poświata, większy złoty napis z listą wszystkich bonusów (bez gwiazdek, banera i błysku ekranu)
// Stan poprzedni (setTierPrev) zapamiętany przy pierwszym render() – wczytanie zapisu nie wywołuje efektu.
let setTierPrev = null;
function checkSetFx() {
  const now = {}; for (const k in ALL_SETS) now[k] = setCount(k);
  if (setTierPrev) for (const k in ALL_SETS) {
    const S = ALL_SETS[k], c = now[k], p = setTierPrev[k] || 0;
    const hit = S.bonus.filter(b => p < b.n && c >= b.n).pop();
    if (hit) setFxShow(k, c >= S.pieces.length);
  }
  setTierPrev = now;
}
function setFxShow(k, full) {
  const S = ALL_SETS[k], c = setCount(k), L = fxLayer(), E = setEq(k);
  // poświata na slotach (nakładka w warstwie efektów – przetrwa przebudowę slotów przy kolejnym render())
  if (equipPage === (GEAR_SETS[k] ? 1 : 2)) S.pieces.forEach((p, i) => {
    const sl = FIXED_ITEMS[p].sl, cell = E[sl] && E[sl].fixed === p ? document.querySelector(`#slots [data-it="eq:${sl}"]`) : null;
    if (!cell) return;
    const r = cell.getBoundingClientRect(), g = document.createElement('div');
    g.className = 'fx-setglow' + (full ? ' full' : ''); g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;animation-delay:${i * 90}ms`;
    L.appendChild(g); setTimeout(() => g.remove(), full ? 2100 : 1500);
  });
  // napis nad ekwipunkiem (jak przy 2/4); przy komplecie większy, złoty, z listą wszystkich bonusów
  const box = $('slots'), r = box ? box.getBoundingClientRect() : null;
  if (!r) return;
  const x = r.left + r.width / 2, y = r.top + 20;
  if (full) {
    const lines = S.bonus.map(b => `<br><span style="color:#3fdc3f;font-size:14px">Set: ${b.d}</span>`).join('');
    floatText(`<span class="fx-setfull">${S.name} (${c}/${S.pieces.length})</span>${lines}`, x, y, false);
  } else {
    floatText(`<span style="color:#e69500">${S.name} (${c}/${S.pieces.length})</span><br><span style="color:#3fdc3f;font-size:14px">Set: ${S.bonus.filter(b => c >= b.n).pop().d}</span>`, x, y);
  }
}
// odtwarza zdarzenia z fxQueue (wywoływane po render())
function playFx() {
  let q = fxQueue; fxQueue = [];
  if (!q.length) return;
  // karta była w tle i nadrobiła wiele ryb naraz → bez setek lecących ryb: jeden zbiorczy napis na gatunek, rzadkie dropy i Fishpedia zostają
  if (q.filter(e => e.k === 'fish').length > 3) {
    const sum = {};
    q.filter(e => e.k === 'fish').forEach(e => { sum[e.id] = sum[e.id] || { ...e, n: 0 }; sum[e.id].n += e.n; });
    q = [...Object.values(sum).map(e => ({ ...e, bulk: 1 })), ...q.filter(e => (e.k === 'item' && (e.it.r || 0) >= 3 && !e.it.mat) || e.k === 'pedia')];   // bycatch w tle: bez animacji
  }
  const fr = document.querySelector('#fish-avatar .fish-av-frame'), a = fr && fr.offsetParent ? fr.getBoundingClientRect() : null;
  let k = 0;   // kolejne napisy jeden po drugim (co 0.3 s), żeby się nie nakładały
  q.forEach(e => {
    if (e.k === 'fish') {
      if (!a) return;
      if (!e.bulk) for (let i = 0; i < e.n; i++) flyFish(e.id, i * 180);
      const av = $('fish-avatar'); av.classList.remove('catch'); void av.offsetWidth; av.classList.add('catch');
      clearTimeout(av._catchT); av._catchT = setTimeout(() => av.classList.remove('catch'), 450);   // zdejmij klasę po animacji – inaczej po powrocie z zakładki (display:none → flex) animacja odpala się ponownie
      floatText(`<span style="color:${e.r ? RCOL(e.r) : '#fff'}">+${e.n} ${e.name}</span>`, a.left + a.width / 2, a.top - 8, false, 300 * k++);
      if (e.n > 1 && !e.bulk) floatText('x2!', a.right + 26, a.top + 30, true);
    } else if (e.k === 'bycatch') {
      // BYCATCH: mniejsza ryba leci do plecaka chwilę po głównej + napis „Bycatch! +1 Cod”
      if (!a) return;
      flyFish(e.id, 260, true);
      floatText(`<span style="color:#3fdc3f">Bycatch!</span> <span style="color:${e.r ? RCOL(e.r) : '#fff'}">+1 ${e.name}</span>`, a.left + a.width / 2, a.bottom - 30, false, 260);   // niżej niż „+1 Shark”, żeby się nie nakładały
    } else if (e.k === 'item') {
      // duży popup tylko dla JEDNORAZOWYCH dropów (sety, przepisy, designy, unikaty); materiały (wypadają wielokrotnie) – napis nad rybą
      if ((e.it.r || 0) >= 3 && !e.it.mat) rareBanner(e.it);
      else if (a) floatText(`<span style="color:${e.it.r ? RCOL(e.it.r) : '#fff'}">+${e.qty} ${e.it.name}</span>`, a.left + a.width / 2, a.top - 8, false, 300 * k++);
    } else if (e.k === 'pedia' && a) {
      floatText(`<span style="color:#f2c200">${e.txt}</span><br><span style="font-size:14px;color:#fff">${e.sub}</span>`, a.left + a.width / 2, a.top + a.height / 2, false, 300 * k++);
    }
  });
}
const makeRecipe = k => ({ isRecipe: 1, kind: k, sl: 'recipe', r: RECIPES[k].r, name: RECIPES[k].name, val: RECIPES[k].val, s: {} });
// CRAFTING DESIGNS (zwoje, rare): kliknięcie w plecaku uczy przepisu w Crafting → Fishing Gear i zużywa zwój.
// kind = klucz przedmiotu wynikowego (FIXED_ITEMS); nauczone przepisy: fishing.designs[kind] = true. Special drop z Suma (10%, jednorazowo, każdy osobno).
const DESIGN_KINDS = ['seasoned_cap', 'seasoned_parka', 'seasoned_wellies', 'seasoned_lantern'];
// rzadkość projektu = rzadkość przedmiotu, którego uczy (Seasoned Angler: rare, Sea Raider: epic); wartość: rare 100, epic 200
// PROJEKT WĘDKI (kind 'rod'): uczy craftingu Stick and String (szara wędka) za 500 złota. 5% z każdego przeciwnika w Forest, tylko raz
// (po zdobyciu – fishing.rodDesignGot – znika z puli dropów, nawet zanim gracz go przeczyta). ID 6310.
const designItem = k => k === 'rod' ? { r: ROD_TIERS[0].r, name: ROD_TIERS[0].name, fp: ROD_TIERS[0].fp, sl: 'weapon' } : FIXED_ITEMS[k];   // dane przedmiotu wynikowego
const makeDesign = k => ({ isDesign: 1, kind: k, sl: 'design', r: designItem(k).r, name: `Crafting Design: ${designItem(k).name}`, val: k === 'rod' ? 50 : designItem(k).r >= 3 ? 200 : 100, s: {} });
const rodDesignInPool = () => !(fishing.rodDesignGot || (fishing.designs && fishing.designs.rod));
const knowsDesign = k => !!(fishing.designs && fishing.designs[k]);
// komplet Sea Raider (epic) – z Żabnicy (Anglerfish) wypadają PROJEKTY Crafting Design do tych przedmiotów (po 10%, każdy jednorazowo, flaga: fishing['design_' + klucz]),
// tak jak projekty Seasoned Angler z Suma. Przedmioty wykonuje się potem w Crafting → Fishing Gear: część Seasoned Angler + 5 Light of Anglerfish (GEAR_RECIPES).
const HUNTER_SET = ['hunter_helmet', 'hunter_parka', 'hunter_wellies', 'hunter_lantern'];
// komplet Sea King (legendary) – special drop z Lewiatana: [klucz przedmiotu, flaga „już wyłowiony”], każda część 2%, jednorazowo
const KING_SET = [['king_crown', 'kingCrown'], ['king_plate', 'kingPlate'], ['king_boots', 'kingBoots'], ['king_lantern', 'kingLantern']];
const SPECIAL_DROPS = {
  fish_carp: [
    { name: 'Fishing Hook', r: 0, img: 'fishing_hook/fhook1.png', e: '🪝', pct: 100, item: () => makeHook(), got: () => fishing.hookGiven },
    { name: RECIPES.cooked_carp.name, r: RECIPES.cooked_carp.r, img: RECIPES.cooked_carp.img, e: '📜', pct: 5, item: () => makeRecipe('cooked_carp'), got: () => fishing.recipeCarp }
  ],
  fish_cod: [
    { name: FIXED_ITEMS.boonie.name, r: FIXED_ITEMS.boonie.r, img: FIXED_ITEMS.boonie.img, e: FIXED_ITEMS.boonie.e, pct: 2, item: () => makeFixed('boonie'), got: () => fishing.boonie },
    { name: FIXED_ITEMS.wellies.name, r: FIXED_ITEMS.wellies.r, img: FIXED_ITEMS.wellies.img, e: FIXED_ITEMS.wellies.e, pct: 2, item: () => makeFixed('wellies'), got: () => fishing.wellies },
    { name: FIXED_ITEMS.parka.name, r: FIXED_ITEMS.parka.r, img: FIXED_ITEMS.parka.img, e: FIXED_ITEMS.parka.e, pct: 2, item: () => makeFixed('parka'), got: () => fishing.parka },
    { name: FIXED_ITEMS.lantern.name, r: FIXED_ITEMS.lantern.r, img: FIXED_ITEMS.lantern.img, e: FIXED_ITEMS.lantern.e, pct: 2, item: () => makeFixed('lantern'), got: () => fishing.lantern },
    { name: RECIPES.cooked_cod.name, r: RECIPES.cooked_cod.r, img: RECIPES.cooked_cod.img, e: '📜', pct: 5, item: () => makeRecipe('cooked_cod'), got: () => fishing.recipeCod },
    // materiał Eye of Cod (uncommon) – 5%, wielokrotnie (na liście odkrywa się po pierwszym dropie)
    { name: MATS.eye_of_cod.name, r: MATS.eye_of_cod.r, img: MATS.eye_of_cod.img, e: MATS.eye_of_cod.e, pct: 5, item: () => ({ sl: 'eye_of_cod', r: 1, name: MATS.eye_of_cod.name, mat: 1, qty: 1, val: MATS.eye_of_cod.val, s: {} }), got: () => fishing.codEye }
  ],
  // SUM (Catfish) – kolejność: od najczęstszego; w grupach: projekty, przepis, materiał, komplet Catfish Whisker (talizman, amulet, pierścień)
  fish_catfish: [
    ...DESIGN_KINDS.map(k => ({ name: makeDesign(k).name, r: 2, img: DESIGN_IMG, e: '📘', pct: 10, item: () => makeDesign(k), got: () => !!fishing['design_' + k] })),
    { name: RECIPES.grilled_catfish.name, r: RECIPES.grilled_catfish.r, img: RECIPES.grilled_catfish.img, e: '📜', pct: 5, item: () => makeRecipe('grilled_catfish'), got: () => fishing.recipeCatfish },
    { name: MATS.catfish_scale.name, r: MATS.catfish_scale.r, img: MATS.catfish_scale.img, e: MATS.catfish_scale.e, pct: 6, item: () => ({ sl: 'catfish_scale', r: 2, name: MATS.catfish_scale.name, mat: 1, qty: 1, val: MATS.catfish_scale.val, s: {} }), got: () => fishing.catfishScale },
    { name: FIXED_ITEMS.whisker_charm.name, r: FIXED_ITEMS.whisker_charm.r, img: FIXED_ITEMS.whisker_charm.img, e: FIXED_ITEMS.whisker_charm.e, pct: 2, item: () => makeFixed('whisker_charm'), got: () => fishing.whiskerCharm },
    { name: FIXED_ITEMS.whisker_amulet.name, r: FIXED_ITEMS.whisker_amulet.r, img: FIXED_ITEMS.whisker_amulet.img, e: FIXED_ITEMS.whisker_amulet.e, pct: 2, item: () => makeFixed('whisker_amulet'), got: () => fishing.whiskerAmulet },
    { name: FIXED_ITEMS.whisker_ring.name, r: FIXED_ITEMS.whisker_ring.r, img: FIXED_ITEMS.whisker_ring.img, e: FIXED_ITEMS.whisker_ring.e, pct: 2, item: () => makeFixed('whisker_ring'), got: () => fishing.whiskerRing }
  ],
  // BARRAKUDA (Barracuda) – od najczęstszego: przepis (5%, jednorazowo), materiał Barracuda Fang (2%, wielokrotnie – na liście odkrywa się po pierwszym dropie),
  // projekt Crafting Design: Ring of the Tide (2%, jednorazowo)
  fish_barracuda: [
    { name: RECIPES.steamed_barracuda.name, r: RECIPES.steamed_barracuda.r, img: RECIPES.steamed_barracuda.img, e: '📜', pct: 5, item: () => makeRecipe('steamed_barracuda'), got: () => fishing.recipeBarracuda },
    { name: MATS.barracuda_fang.name, r: MATS.barracuda_fang.r, img: MATS.barracuda_fang.img, e: MATS.barracuda_fang.e, pct: 2, item: () => ({ sl: 'barracuda_fang', r: 2, name: MATS.barracuda_fang.name, mat: 1, qty: 1, val: MATS.barracuda_fang.val, s: {} }), got: () => fishing.barracudaFang },
    // projekt Crafting Design: Ring of the Tide (epic) – 2%, jednorazowo
    { name: makeDesign('tide_ring').name, r: FIXED_ITEMS.tide_ring.r, img: DESIGN_IMG, e: '📘', pct: 2, item: () => makeDesign('tide_ring'), got: () => !!fishing.design_tide_ring }
  ],
  // ŻABNICA (Anglerfish) – od najczęstszego: 4 projekty Crafting Design (epic) do kompletu Sea Raider (po 10%, każdy jednorazowo),
  // naszyjnik Anglerfish Lure Necklace (5%, jednorazowo), materiał Light of Anglerfish (3%, wielokrotnie)
  fish_anglerfish: [
    ...HUNTER_SET.map(k => ({ name: makeDesign(k).name, r: FIXED_ITEMS[k].r, img: DESIGN_IMG, e: '📘', pct: 10, item: () => makeDesign(k), got: () => !!fishing['design_' + k] })),
    // przepis Anglerfish Stew (epic) – 5%, jednorazowo
    { name: RECIPES.anglerfish_stew.name, r: RECIPES.anglerfish_stew.r, img: RECIPES.anglerfish_stew.img, e: '📜', pct: 5, item: () => makeRecipe('anglerfish_stew'), got: () => fishing.recipeAnglerfish },
    // naszyjnik Anglerfish Lure Necklace (epic) – 5%, jednorazowo
    { name: FIXED_ITEMS.lure_necklace.name, r: FIXED_ITEMS.lure_necklace.r, img: FIXED_ITEMS.lure_necklace.img, e: FIXED_ITEMS.lure_necklace.e, pct: 5, item: () => makeFixed('lure_necklace'), got: () => fishing.lureNecklace },
    // materiał Light of Anglerfish (3%, wielokrotnie – na liście odkrywa się po pierwszym dropie)
    { name: MATS.light_of_anglerfish.name, r: MATS.light_of_anglerfish.r, img: MATS.light_of_anglerfish.img, e: MATS.light_of_anglerfish.e, pct: 3, item: () => ({ sl: 'light_of_anglerfish', r: 3, name: MATS.light_of_anglerfish.name, mat: 1, qty: 1, val: MATS.light_of_anglerfish.val, s: {} }), got: () => fishing.anglerLight }
  ],
  // REKIN (Shark) – materiał Shark Fin (epic, 5%, wielokrotnie – na liście odkrywa się po pierwszym dropie); ulepszenie wędki i haczyka rare → epic
  fish_shark: [
    // przepis Shark Stew (epic) – 5%, jednorazowo
    { name: RECIPES.shark_steak.name, r: RECIPES.shark_steak.r, img: RECIPES.shark_steak.img, e: '📜', pct: 5, item: () => makeRecipe('shark_steak'), got: () => fishing.recipeShark },
    { name: MATS.shark_fin.name, r: MATS.shark_fin.r, img: MATS.shark_fin.img, e: MATS.shark_fin.e, pct: 5, item: () => ({ sl: 'shark_fin', r: 3, name: MATS.shark_fin.name, mat: 1, qty: 1, val: MATS.shark_fin.val, s: {} }), got: () => fishing.sharkFin },
    // talizman Shark Eye Trophy (epic, 70 FP) – 3%, jednorazowo
    { name: FIXED_ITEMS.shark_eye.name, r: FIXED_ITEMS.shark_eye.r, img: FIXED_ITEMS.shark_eye.img, e: FIXED_ITEMS.shark_eye.e, pct: 3, item: () => makeFixed('shark_eye'), got: () => fishing.sharkEye }
  ],
  fish_leviathan: [
    // przepis Abyssal Broth (legendary) – 5%, jednorazowo
    { name: RECIPES.abyssal_broth.name, r: RECIPES.abyssal_broth.r, img: RECIPES.abyssal_broth.img, e: '📜', pct: 5, item: () => makeRecipe('abyssal_broth'), got: () => fishing.recipeLeviathan },
    // materiał Pearl of the Deep (legendary) – 5%, wielokrotnie (na liście odkrywa się po pierwszym dropie)
    { name: MATS.pearl_of_the_deep.name, r: MATS.pearl_of_the_deep.r, img: MATS.pearl_of_the_deep.img, e: MATS.pearl_of_the_deep.e, pct: 5, item: () => ({ sl: 'pearl_of_the_deep', r: 4, name: MATS.pearl_of_the_deep.name, mat: 1, qty: 1, val: MATS.pearl_of_the_deep.val, s: {} }), got: () => fishing.deepPearl },
    // komplet Sea King (legendary) – każda część 2%, jednorazowo
    ...KING_SET.map(([k, flag]) => ({ name: FIXED_ITEMS[k].name, r: FIXED_ITEMS[k].r, img: FIXED_ITEMS[k].img, e: FIXED_ITEMS[k].e, pct: 2, item: () => makeFixed(k), got: () => fishing[flag] })),
    // Abyssal Lure Hood (unikat, 1%) – TYMCZASOWO usunięty z gry (nie wypada i nie ma go na liście Special drops)
  ]
};
const LURE_HOOD_ON = false;   // Abyssal Lure Hood tymczasowo usunięty z gry (true = przywraca drop)
let sdOpen = false;   // czy okienko "Special drops" jest otwarte
window.toggleSpecialDrops = v => { sdOpen = v === undefined ? !sdOpen : v; if (sdOpen) { ftOpen = false; fbOpen = false; } render(); };
// (USUNIĘTE) mnożnik z nadwyżki FP – FP służy już tylko do odblokowywania ryb; bonusy w „i” to czyste wartości z drzewka i setów.
const pct1 = v => +v.toFixed(1);   // ładny zapis liczb: 1.2, 36, 0.6

// FISHING SKILL TREE (zakładka z ikoną drzewka w panelu łowienia): plansza jak w zwykłych Skills – przeciąganie myszką, przybliżanie kółkiem.
// Węzły FUPG (jak UPG w data.js): x, y = pozycja na planszy (0,0 = środek), max = liczba rang, req = wymagany wymaksowany węzeł,
// eff = efekt JEDNEJ rangi (sumuje się: ranga × eff, liczy fub()). Każda ranga kosztuje 1 Fishing Skill Point (fishing.sp).
// Kupione rangi: fishing.skills[id].
const GUIDE_ICO = `<img src="${ASSETS_DIR}/${GUIDE.img}" alt="" style="display:block;width:32px;height:32px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\'>${GUIDE.e}</span>'">`;
// UKŁAD „FISHBONE” (ość): Basic Training to ogon po lewej; w prawo biegnie KRĘGOSŁUP z samych KEYSTONES (k: 'key', pomarańczowa ramka)
// co 250 px – 4 kręgi (skrócone: 70 guidów + 1 za pierwszego karpia + 14 z Fishpedii = 85 punktów = Basic Training + 4 × 21). Każdy keystone ma 3 rangi.
// Wymagania keystone: poprzedni keystone wymaksowany (req) ORAZ wydane punkty w tym drzewku (minSpent): key0 – 0, key1 – 15, key2 – 30, key3 – 45.
// Z każdego kręgu wychodzą dwa ŻEBRA po 3 węzły, skośnie w tył: w górę ścieżka Tide (lane: 't'), w dół Treasure (lane: 'g') – żółte ramki.
// Wszystkie węzły działają: Basic Training, 4 keystones (AFK Fishing, Swift Angler, Night Shift, Swift Angler II) i ich żebra (85 punktów = całe drzewko).
// Pozycje: x w prawo od Basic Training, y = 0 to kręgosłup (ujemne = w górę).
const F_LANE = { t: 'Tide', g: 'Treasure', key: 'Keystone' };
const F_KEY_STEP = 15;   // co ile wydanych punktów odblokowuje się kolejny keystone
const FUPG = [
  { id: 'basic', x: 0, y: 0, n: 'Basic Training', max: 1, ic: GUIDE_ICO, center: 1, d: () => 'Unlocks glowing fish.<br>Click a glowing fish to get a Fishing Guide.', eff: { glowUnlock: 1 } }
];
(() => {
  const ph = (id, req, x, y, k, lane, extra) => FUPG.push({ id, req, x, y, k, lane, ph: 1, n: 'Locked', max: 1, ic: '', d: () => `${F_LANE[lane]} – coming soon`, eff: {}, ...extra });
  let x = 0, prev = 'basic';
  for (let v = 0; v < 4; v++) {
    x += 250; ph(`key${v}`, prev, x, 0, 'key', 'key', { max: 3, minSpent: F_KEY_STEP * v }); prev = `key${v}`;   // krąg (keystone), 3 rangi
    [['t', -1], ['g', 1]].forEach(([lane, sg]) => {                                                                // żebra: góra Tide, dół Treasure
      let p = `key${v}`;
      for (let r = 0; r < 3; r++) { const id = `rib${v}${lane}${r}`; ph(id, p, x - 48 * (r + 1), sg * 78 * (r + 1), 'b', lane); p = id; }
    });
  }
  // PIERWSZY KEYSTONE (key0): AFK Fishing – postęp łowienia offline: 1 h za rangę (1/3 → 1 h, 2/3 → 2 h, 3/3 → 3 h)
  Object.assign(FUPG.find(n => n.id === 'key0'), { ph: 0, n: 'AFK Fishing', ic: '<span class="ic" style="font-size:26px">💤</span>',
    d: r => `Unlocks AFK fishing.<br>Fishing continues while you are away (up to ${r} h).`, eff: { afk: 1 } });
  // ŻEBRA KRĘGÓW 0–2 (AFK Fishing, Swift Angler, Night Shift) – każdy węzeł 3 rangi, wymaga wymaksowania poprzedniego (pierwszy – AFK Fishing 3/3):
  //   góra (Tide):     Double Catch (+0.5%/r, maks. 1.5%) → Triple Catch (+0.2%/r, maks. 0.6%) → AFK Time (+20 min/r, maks. +1 h)
  //   dół (Treasure):  Double Catch (+0.5%/r, maks. 1.5%) → Triple Catch (+0.2%/r, maks. 0.6%) → Sunken Chest (+0.33%/r, maks. 1%)
  const ftImg = (f, e, badge) => `<span style="position:relative;display:inline-flex"><img src="${ASSETS_DIR}/ui/${f}.png" alt="" style="width:32px;height:32px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\'>${e}</span>'">`
    + (badge ? `<b style="position:absolute;right:-8px;top:-8px;font-size:14px;line-height:12px;padding:0 3px;border-radius:5px;background:#120d08;color:#f2c200">${badge}</b>` : '') + `</span>`;
  const fx2 = x => +x.toFixed(2);
  const NODES = {
    dbl: { n: 'Double Catch', ic: ftImg('ft_double', '🐟', '×2'), d: r => `+${fx2(0.5 * r)}% chance to catch two fish`, eff: { dbl: 0.5 } },
    triple: { n: 'Triple Catch', ic: ftImg('ft_double', '🐟', '×3'), d: r => `+${fx2(0.2 * r)}% chance to catch three fish`, eff: { triple: 0.2 } },
    afk: { n: 'AFK Time', ic: ftImg('ft_time', '⏳'), d: r => `+${20 * r} min AFK fishing time`, eff: { afk: 1 / 3 } },
    bycatch: { n: 'Bycatch', ic: ftImg('ft_lowerfish', '🐟'), d: r => `+${r}% chance to also catch a random lower fish`, eff: { bycatch: 1 } },
    chest: { n: 'Sunken Chest', ic: `<img class="px" src="${ASSETS_DIR}/materials/sunken_chest.png" alt="" style="width:32px;height:32px;image-rendering:pixelated">`, d: r => `+${fx2(r / 3)}% chance to find a Sunken Chest`, eff: { treasure: 1 / 3 } }
  };
  // ten sam układ żeber dla kręgów 0, 1 i 2 (AFK Fishing, Swift Angler, Night Shift)
  // krąg 2 (Night Shift): na końcu górnego żebra Bycatch (+1%/r, maks. 3%) zamiast AFK Time
  // krąg 3 (Swift Angler II): żebra takie same jak w kręgu 1 (góra: Double → Triple → AFK Time, dół: Double → Triple → Sunken Chest)
  [0, 1, 2, 3].forEach(v => [[`rib${v}t0`, 'dbl'], [`rib${v}t1`, 'triple'], [`rib${v}t2`, v === 2 ? 'bycatch' : 'afk'], [`rib${v}g0`, 'dbl'], [`rib${v}g1`, 'triple'], [`rib${v}g2`, 'chest']]
    .forEach(([id, k]) => Object.assign(FUPG.find(n => n.id === id), { ph: 0, max: 3, ...NODES[k] })));
  // DRUGI KEYSTONE (key1): Swift Angler – Fishing time -3% za rangę (3 / 6 / 9%); wymaga AFK Fishing 3/3 i 15 wydanych punktów
  Object.assign(FUPG.find(n => n.id === 'key1'), { ph: 0, n: 'Swift Angler', ic: ftImg('ft_time', '⏳'),
    d: r => `Fishing time -${3 * r}%`, eff: { time: 3 } });
  // TRZECI KEYSTONE (key2): Night Shift – +1 h AFK fishing za rangę (maks. 3/3 = +3 h); wymaga Swift Angler 3/3 i 30 wydanych punktów
  Object.assign(FUPG.find(n => n.id === 'key2'), { ph: 0, n: 'Night Shift', ic: '<span class="ic" style="font-size:26px">🌙</span>',
    d: r => `+${r} h AFK fishing time`, eff: { afk: 1 } });
  // CZWARTY KEYSTONE (key3): Swift Angler II – Fishing time -5% za rangę (5 / 10 / 15%); wymaga Night Shift 3/3 i 45 wydanych punktów
  Object.assign(FUPG.find(n => n.id === 'key3'), { ph: 0, n: 'Swift Angler II', ic: ftImg('ft_time', '⏳'),
    d: r => `Fishing time -${5 * r}%`, eff: { time: 5 } });
})();
// suma efektów kupionych węzłów (jak ub() w state.js). dbl = % podwójnego połowu, glow = % do szansy na pulsowanie, time = −s czasu brania, fp = +FP
const fub = () => {
  const t = { glowUnlock: 0, dbl: 0, glow: 0, time: 0, fp: 0, afk: 0, bycatch: 0, triple: 0, treasure: 0 };   // afk = limit łowienia offline w godzinach (0 = brak AFK)
  FUPG.forEach(n => { const r = (fishing.skills && fishing.skills[n.id]) || 0; if (r) for (const k in n.eff) t[k] += n.eff[k] * r; });
  return t;
};
const fRank = id => (fishing.skills && fishing.skills[id]) || 0;
const fMaxed = n => fRank(n.id) >= (n.max || 1);
const fReqOk = n => (!n.req || fMaxed(FUPG.find(x => x.id === n.req))) && fSpent() >= (n.minSpent || 0);   // + wymagane wydane punkty (keystones)
const fCanBuy = n => !n.ph && !fMaxed(n) && fReqOk(n) && (fishing.sp || 0) >= 1;   // zablokowane zapowiedzi (ph) nie do kupienia
// czerwona kropka (ikona drzewka i zakładka Fishing): jest punkt do wydania i coś, na co da się go wydać
// ikony panelu łowienia i drzewko dostępne po pierwszym złowionym Crucian Carp (DEV: od razu)
const fishTabsOn = () => DEV || !!(fishing.caught && fishing.caught.fish_carp);
const fishSpDot = () => fishTabsOn() && FUPG.some(fCanBuy);
const fSpent = () => FUPG.reduce((a, n) => a + fRank(n.id), 0);
const doubleCatch = () => pct1(fub().dbl + setFx().dbl + gearFx().dbl);   // % podwójnego połowu z drzewka i bonusów setowych
// zapis ze starego drzewka (Chain of rings): rangi węzłów, których już nie ma, wracają jako Fishing Skill Points
if (fishing.skills) for (const id in fishing.skills) if (!FUPG.some(n => n.id === id)) { fishing.sp = (fishing.sp || 0) + fishing.skills[id]; delete fishing.skills[id]; }
fishing.treeFp = fub().fp;   // start gry: FP z już kupionych węzłów
let ftOpen = false;   // czy zakładka Skill tree jest otwarta (zamiast zwykłego widoku łowienia)
window.toggleFishTree = v => { ftOpen = v === undefined ? !ftOpen : v; if (ftOpen) sdOpen = false; render(); };
window.buyFishNode = id => {
  const n = FUPG.find(x => x.id === id);
  if (!n || fPanMoved || !fCanBuy(n)) return;
  fishing.sp--; fishing.skills = fishing.skills || {}; fishing.skills[id] = fRank(id) + 1;
  fishing.treeFp = fub().fp;   // FP z drzewka (liczone w fishPower() w fishing.js)
  say(`Learned: <b>${n.n}</b>${(n.max || 1) > 1 ? ` (rank ${fRank(id)})` : ''}`, 'crit');
  render();
};
window.resetFishTree = () => {
  const n = fSpent(); if (!n) return;
  fishing.sp = (fishing.sp || 0) + n; fishing.skills = {}; fishing.treeFp = 0;
  say(`Fishing skills reset. Refunded <b>${n}</b> Fishing Skill Point${n === 1 ? '' : 's'}.`, 'crit'); render();
};

// FISHING BONUSES: okienko z tabelą aktualnych bonusów do łowienia (przycisk „i” w prawym górnym rogu panelu łowienia)
let fbOpen = false;
// ===== FISHPEDIA =====
// fishing.count[id] = ile sztuk danej ryby złowiono (z double catch), fishing.pedia[id] = ile progów już odebrano.
// Progi (każda ryba osobno): 10 szt. → +1 Fishing Skill Point, 50 → +2 FP, 250 → +3 FP, 1000 → +1 Fishing Skill Point i +5 FP.
// Razem 14 Fishing Skill Points (z 70 guidami i pierwszym karpiem: 85 = całe drzewko) i 70 FP (fishing.pediaFp, liczone w fishPower()).
const PEDIA_TIERS = [{ n: 10, sp: 1 }, { n: 50, fp: 2 }, { n: 250, fp: 3 }, { n: 1000, sp: 1, fp: 5 }];
const pediaCount = id => (fishing.count && fishing.count[id]) || 0;
const pediaStep = id => (fishing.pedia && fishing.pedia[id]) || 0;
const rewardTxt = t => [t.sp ? `+${t.sp} Fishing Skill Point` : '', t.fp ? `+${t.fp} FP` : ''].filter(Boolean).join(', ');
// dolicza n złowionych sztuk i od razu przyznaje osiągnięte progi
// ===== SAMOUCZEK: ULEPSZ WĘDKĘ =====
// Start: gracz złowił łącznie TUT_CARP Crucian Carp (licznik Fishpedii). me.tutRod: brak/0 = nie zaczęty, 1 = trwa, 3 = wędka ulepszona – dymek o haczyku, 2 = ukończony lub pominięty (zapis w save).
// Dymek (#tutbub) prowadzi krok po kroku: zakładka Tackle Upgrade → przeciągnij wędkę do slotu → złów brakujące karasie → kliknij Upgrade.
// Po ulepszeniu wędki: dymek przy slocie „Your hook can be upgraded the same way!” – znika po ✕, po wyjściu z zakładki albo po włożeniu haczyka do slotu.
// Koniec: dowolna wędka gracza ma rzadkość ≥ uncommon. Stare zapisy z już ulepszoną wędką – samouczek od razu oznaczony jako ukończony (bez dymka).
// X w dymku = pomiń samouczek.
const TUT_CARP = 15;
const rodUpgraded = () => [...inv, ...Object.values(eq1), ...Object.values(eq2), upgradeItem].some(i => isRod(i) && gearLevel(i) >= 1);
window.skipTut = () => { me.tutRod = 2; renderTut(); };
let tutTgt = null, tutSide = 'right';
function renderTut() {
  if (!me.tutRod && rodUpgraded()) me.tutRod = 2;
  if (!me.tutRod && pediaCount('fish_carp') >= TUT_CARP) me.tutRod = 1;
  if (me.tutRod === 1 && rodUpgraded()) me.tutRod = 3;   // wędka ulepszona → dymek o haczyku
  if (me.tutRod === 3 && (view !== 'upgrade' || isUpgradable(upgradeItem) && !isRod(upgradeItem))) me.tutRod = 2;   // wyjście z zakładki albo haczyk w slocie = koniec
  let txt = ''; tutTgt = null;
  if (me.tutRod === 3) { tutTgt = document.querySelector('#body-upgrade [data-upgrade-slot]'); tutSide = 'left'; txt = 'Your <b>hook</b> can be<br>upgraded the same way!'; }
  else if (me.tutRod === 1 && !busy) {
    const slot = document.querySelector('#body-upgrade [data-upgrade-slot]'), ub = document.querySelector('#body-upgrade button[onclick*="upgradeGear"]');
    const c = upgradeCost(gearLevel(upgradeItem)), have = (inv.find(x => x.mat && x.sl === c.mat) || {}).qty || 0;
    if (view !== 'upgrade') { tutTgt = document.querySelector('#nav button[data-v="upgrade"]'); tutSide = 'right'; txt = '<b>Your rod can be upgraded!</b><br>Open Tackle Upgrade.'; }
    else if (fishing.active) { tutTgt = slot; tutSide = 'left'; txt = 'Stop fishing first.<br>A rod in use cannot be upgraded.'; }
    else if (!isRod(upgradeItem)) { tutTgt = slot; tutSide = 'left'; txt = upgradeItem ? 'Put your <b>rod</b> here<br>instead of the hook.' : 'Drag your <b>rod</b> here<br>from your equipment.'; }
    else if (ub && have < c.qty) { tutTgt = ub; tutSide = 'below'; txt = `Catch more ${MATS[c.mat].name}:<br><b>${have} / ${c.qty}</b>`; }
    else if (ub) { tutTgt = ub; tutSide = 'below'; txt = 'Click <b>Upgrade</b>!'; }
  }
  let bub = $('tutbub');
  if (!tutTgt) { if (bub) bub.remove(); return; }
  if (!bub) { bub = document.createElement('div'); bub.id = 'tutbub'; document.body.appendChild(bub); }
  const html = `<button onclick="window.skipTut()" title="Close">✕</button><div>${txt}</div>`;
  if (bub.dataset.h !== html) { bub.innerHTML = html; bub.dataset.h = html; }
  bub.className = 'tb-' + tutSide; placeTut();
}
// pozycja dymka przy celu (co klatkę – cel może się przesunąć po przewinięciu / zmianie układu)
function placeTut() {
  const bub = $('tutbub'); if (!bub || !tutTgt) return;
  if (!tutTgt.isConnected) { renderTut(); return; }
  const r = tutTgt.getBoundingClientRect(), w = bub.offsetWidth, h = bub.offsetHeight;
  let side = tutSide; if (side === 'right' && r.right + w + 24 > innerWidth) side = 'below';   // wąski ekran: menu poziome → dymek pod przyciskiem
  if (side === 'left' && r.left - w - 24 < 0) side = 'below';
  bub.className = 'tb-' + side;
  const x = side === 'right' ? r.right + 14 : side === 'left' ? r.left - w - 14 : r.left + r.width / 2 - w / 2;
  const y = side === 'below' ? r.bottom + 12 : r.top + r.height / 2 - h / 2;
  bub.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px'; bub.style.top = Math.max(6, y) + 'px';
}
(function tutLoop() { placeTut(); requestAnimationFrame(tutLoop); })();
document.head.insertAdjacentHTML('beforeend', `<style>
#tutbub{position:fixed;z-index:60;max-width:220px;padding:8px 26px 8px 11px;border-radius:9px;background:var(--ac);color:var(--on-ac);font-size:14px;line-height:1.35;box-shadow:0 4px 14px #0006;pointer-events:none}
#tutbub button{pointer-events:auto;position:absolute;top:3px;right:3px;padding:0 5px;min-width:0;border:0;background:none;color:inherit;font-size:14px;line-height:18px;cursor:pointer;opacity:.75}
#tutbub::before{content:"";position:absolute;border:8px solid transparent}
#tutbub.tb-right::before{right:100%;top:50%;margin-top:-8px;border-right-color:var(--ac)}
#tutbub.tb-left::before{left:100%;top:50%;margin-top:-8px;border-left-color:var(--ac)}
#tutbub.tb-below::before{bottom:100%;left:50%;margin-left:-8px;border-bottom-color:var(--ac)}
#tutbub.tb-right{animation:tbR .8s ease-in-out infinite alternate}#tutbub.tb-left{animation:tbL .8s ease-in-out infinite alternate}#tutbub.tb-below{animation:tbB .8s ease-in-out infinite alternate}
@keyframes tbR{to{translate:5px 0}}@keyframes tbL{to{translate:-5px 0}}@keyframes tbB{to{translate:0 5px}}
</style>`);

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
// trwa jakaś skończona animacja w arenie (doskok, trafienie, liczby obrażeń)? zapętlone (np. oddech) się nie liczą
const ftArenaAnim = () => { const ar = document.querySelector("#fightbox .arena"); return !!ar && document.getAnimations().some(a => { const t = a.effect && a.effect.target; return a.playState === "running" && t && t.nodeType === 1 && ar.contains(t) && isFinite(a.effect.getComputedTiming().endTime); }); };
const ftVis = e => e && e.isConnected && e.offsetParent && !e.disabled && e.style.visibility !== 'hidden';
function renderFightTut() {
  if (me.tutFight === 1 && busy) me.tutFight = 3;
  const tw = () => Object.values(eq1).find(i => i && i.tut), tl = () => (expRes && expRes.loot || []).some(i => i.tut), ti = () => inv.findIndex(i => i.tut);
  if (me.tutFight === 3 && !busy) { const w = tw(); if (w) { delete w.tut; me.tutFight = 2; } else if (!tl() && ti() < 0) me.tutFight = 1; }   // założona → koniec; przegrana (brak łupu) → od nowa
  let txt = '', step = 1, nxt = '', ftHold = false; ftTgt = null; ftExtra = [];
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
      if (ftTgt && ftTgt.hidden && LAY_NEW) { const pg = Math.floor([...$('inv').children].indexOf(ftTgt) / BAG_SLOTS); if (pg >= 0 && pg !== bagPage) { bagPage = pg; render(); return; } }   // broń w innej torbie (pełny plecak) → pokaż tę torbę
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
  document.body.classList.toggle('tut-tip', !!ftTgt && (step === 3 || step === 6 || step === 8));   // dymek przedmiotu (mouseover) nad przyciemnieniem i w złotej ramce
  let dim = $('tutdim'), hole = $('tuthole'), bub = $('tutfb');
  document.querySelectorAll('.tutx').forEach(e => e.remove());
  if (!ftTgt) { dim?.remove(); hole?.remove(); bub?.remove(); return; }
  if (!dim) { document.body.insertAdjacentHTML('beforeend', '<svg id="tutdim"><path fill-rule="evenodd"/></svg>'); dim = $('tutdim'); }
  if (!hole) { hole = document.createElement('div'); hole.id = 'tuthole'; document.body.appendChild(hole); }
  ftExtra.forEach(() => { const x = document.createElement('div'); x.className = 'tutx'; document.body.appendChild(x); });
  if (!bub) { bub = document.createElement('div'); bub.id = 'tutfb'; document.body.appendChild(bub); }
  const html = `<div class="st">STEP ${step} OF 8</div><div>${txt}</div><div class="ft"><span class="dots">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<i${n <= step ? ' class="on"' : ''}></i>`).join('')}</span><button onclick="window.skipFightTut()">Skip tutorial</button></div>${nxt ? `<div class="nxr"><button class="nx" onclick="window.ftNext()">${nxt}</button></div>` : ''}`;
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
  dim.querySelector('path').setAttribute('d', `M0 0H${innerWidth}V${innerHeight}H0Z` + [main, ...ex].map(b => `M${b[0]} ${b[1]}h${b[2]}v${b[3]}h${-b[2]}Z`).join(''));
  // DYMEK: nie zasłania podświetlonych elementów ani otwartego okna (plecak). Kolejno: z prawej, pod, z lewej, nad celem;
  // gdy miejsce koliduje z czymś ważnym – dymek przesuwa się za ten element (wtedy bez strzałki); pierwsza pozycja mieszcząca się w oknie wygrywa
  const r = ftTgt.getBoundingClientRect(), w = bub.offsetWidth, h = bub.offsetHeight, g = 30, M = 6;
  const pw = $('popwin'), avoid = [main, ...ex].map(b => ({ l: b[0], t: b[1], r: b[0] + b[2], b: b[1] + b[3] }));
  if (pw && pw.offsetParent && document.body.matches('.pop-bag,.pop-q')) { const q = pw.getBoundingClientRect(); avoid.push({ l: q.left, t: q.top, r: q.right, b: q.bottom }); }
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
const ftLoop = t => { if ((me.tutFight === 1 || me.tutFight === 3) && (!(ftTgt && ftTgt.isConnected) || t - ftT > 150)) { ftT = t; renderFightTut(); } else placeFightTut(); requestAnimationFrame(ftLoop); };
requestAnimationFrame(ftLoop);   // start w następnej klatce (expRes itd. są zadeklarowane niżej w module); co 150 ms ponowne sprawdzenie kroku (np. otwarcie plecaka nie woła render()); brak celu → szukaj co klatkę
document.head.insertAdjacentHTML('beforeend', `<style>
#tutdim{position:fixed;inset:0;width:100%;height:100%;z-index:58;pointer-events:none}#tutdim path{fill:rgba(8,5,3,.74)}
#tuthole,.tutx{position:fixed;z-index:58;pointer-events:none;border:4px solid #ffd27a;box-shadow:0 0 0 8px rgba(255,210,122,.25)}
.tutx{border-color:rgba(255,210,122,.55);box-shadow:none}
#tutfb{position:fixed;z-index:59;width:360px;padding:18px 22px;font-size:21px;line-height:1.25;color:#f1e4c8;background:#2a1d14;border:4px solid #0d0906;box-shadow:inset 0 0 0 3px #7a5530,inset 0 0 0 6px #3b2a1c,0 10px 0 rgba(0,0,0,.45)}
#tutfb b{color:inherit;font-weight:normal}
#tutfb .st{font-size:16px;color:#a08c6a;margin-bottom:6px;letter-spacing:1px}
#tutfb .ft{display:flex;justify-content:space-between;align-items:center;margin-top:12px}
#tutfb .ft button{font:inherit;font-size:17px;color:#a08c6a;background:none;border:0;padding:0;min-width:0;cursor:pointer;box-shadow:none}
#tutfb .ft button:hover{color:#f1e4c8}
#tutfb .ft button::before,#tutfb .ft button::after{display:none!important}
#tutfb .ft button{white-space:nowrap}
/* przycisk Understood / Got it pod kropkami – czerwony jak Collect / Auto */
#tutfb .nxr{display:flex;justify-content:center;margin-top:12px}
#tutfb .nxr .nx{font:inherit;font-size:18px;text-transform:uppercase;letter-spacing:.05em;min-width:0;padding:8px 22px 10px;cursor:pointer;background:var(--act,#87434d);color:var(--acttx,#fbf0ea);border:2px solid #000;border-radius:3px;box-shadow:inset 0 2px 0 var(--acthi,#c07a83),inset 0 -4px 0 var(--actlo,#45202a)}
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
window.toggleFishBonuses = v => { fbOpen = v === undefined ? !fbOpen : v; if (fbOpen) sdOpen = false; render(); };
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
  sunder: ['curse_sunder', 'Curse of Frailty'], exhaust: ['curse_cripple', 'Curse of Withering'], expose: ['curse_exposed', 'Exposed Weakness'], mark: ['curse_shadow_mark', 'Curse of the Void'], agony: ['curse_agony', 'Torment'], warcry: ['skill_war_cry', 'War Cry', '📯'], rage: ['skill_rage_within', 'Rage Within', '😤'], fervor: ['skill_battle_fervor', 'Battle Fervor', '🔥'],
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
  const bc = id === 'pbuffs' ? '#3fbf4f' : '#e53935';
  // ikony to pixel art 32×32 (plik 128 px = ×4) → wyświetlane dokładnie 32×32 (skala całkowita) bez wygładzania, żeby piksele były równe
  // STAŁA KOLEJNOŚĆ ikon (buffy i debuffy): ikona pojawiająca się / znikająca nie przestawia pozostałych
  const ORD = ['stun', 'mdeath', 'crip', 'rend', 'fury', 'cry', 'rfury', 'warcry', 'rage', 'fervor', 'reap', 'bolt', 'fire', 'water', 'tide', 'sunder', 'exhaust', 'expose', 'mark', 'burn', 'bleed', 'doom', 'agony'];
  const pos = k => { const i = ORD.indexOf(k); return i < 0 ? 99 : i; };
  el.innerHTML = Object.entries(list || {}).sort((a, b) => pos(a[0]) - pos(b[0])).map(([k, v]) => `<div data-tip="<b>${DEBUFFS[k][1]}</b>${v.tip}" style="position:relative;box-sizing:content-box;width:32px;height:32px;border:2px solid ${bc};border-radius:4px;overflow:hidden;box-shadow:0 0 4px #0008">`
    + `<img src="${ASSETS_DIR}/skills/curses/${DEBUFFS[k][0]}.png" alt="" style="display:block;width:32px;height:32px;image-rendering:pixelated" onerror="this.outerHTML='<span style=&quot;display:flex;align-items:center;justify-content:center;height:100%;font-size:18px&quot;>${DEBUFFS[k][2] || '✨'}</span>'">`
    + (v.st ? `<span style="position:absolute;right:2px;bottom:0;font-size:14px;font-weight:800;color:#fff;text-shadow:0 0 2px #000,0 0 3px #000,1px 1px 0 #000">${v.st}</span>` : '') + `</div>`).join('');
  refreshTip();   // jeśli kursor stoi na ikonie, dymek od razu pokazuje nowe wartości (bez ruszania myszką)
}
const renderDebuffs = deb => renderAuras('debuffs', deb);
const renderPBuffs = buf => renderAuras('pbuffs', buf);
// Curse of Frailty: HP, z którym wróg zaczyna walkę (maks. HP zostaje pełne, np. 196/205)
const frailHp = max => Math.max(1, Math.round(max * (1 - (ub().efrail || 0) / 100)));
// KUPOWANIE STATYSTYK: cena wielomianowa 15 + 3 × n² (n = ile razy ta statystyka była już kupiona): 15, 18, 27, 42, 63 … 10. ≈ 315, 20. ≈ 1215, 30. ≈ 2715
const cost = k => 15 + 3 * up[k] ** 2;
// XP za przeciwnika: poziom×20+10 (Lynx = 30)
// XP ZA PRZECIWNIKA: m.l × 20 + 10, a od ok. 20 poziomu postaci mnożnik tak, by awans nie wymagał więcej niż ~8.5 walk z przeciwnikami na Twoim poziomie
// (mnożnik = wymagane XP / (8.5 × XP przeciwnika na Twoim poziomie), min. 1: poziom 20 ≈ ×1.01, 30 ≈ ×1.2, 40 ≈ ×1.38, 60 ≈ ×1.74, 79 ≈ ×2.08)
const XP_FIGHTS_CAP = 8.5;
const xpMul = (L = me.lvl) => Math.max(1, (120 * L + 3 * L * L - 70) / ((L * 20 + 10) * XP_FIGHTS_CAP));
const xpOf = m => Math.round((m.l * 20 + 10) * xpMul());   // także w DEV (Lynx = 30 XP; dawne 1000 XP w DEV usunięte – poziom ustawia się w panelu DEV)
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
  quake: { n: 'Earthshaker', ico: '🔨', img: 'ab_quake', cost: 60, mul: 1.5, stunT: 4, cd: 0, lvl: 20, ult: true, d: 'Smash the ground for 150% weapon damage and stun the enemy for 4 turns. Once per fight.' },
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
  document.querySelectorAll('#skillbar .sk').forEach(s => delete s.dataset.built);   // pasek: nowy opis / koszt
  say(`<b>${abEff(id).n}</b> reached <b>Lvl ${v.l + 1}</b>!`, 'crit');
  saveGame(); render();
  // AWANS: złoty połysk wiersza treningu z napisem „Lvl N!” i iskrami, połysk slotu na pasku umiejętności, retro fanfara
  shineFx(document.querySelector(`#xp-side .xpr[data-id="${id}"]`), true, `Lvl ${v.l + 1}!`);
  shineFx([...document.querySelectorAll('#skillbar .sk.ab')].find(x => x.dataset.ab === id), true); levelUpSnd();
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
  el.hidden = !ids.length; if (!ids.length) { el.innerHTML = ''; return; }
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
    const a = abEff(id), ok = !fighting ? (!a.cost && !a.need) : !!(atkResolve && (fightIo.rage || 0) >= a.cost && !cd && (!a.need || (fightIo.ready && fightIo.ready[a.need])));
    s.classList.toggle('proc', fighting && ok && !!a.need);   // Decapitate: slot pulsuje, gdy się zapali
    s.classList.toggle('off', !ok);
    { const b = s.querySelector('.abc'); if (b) b.classList.toggle('norage', !!cd || (!!a.cost && (fighting ? fightIo.rage || 0 : 0) < a.cost)); }   // za mało Rage albo odnowienie → plakietka kosztu bez koloru
    const c = s.querySelector('.abcd'); if (c) { c.textContent = cd === Infinity ? 'USED' : cd ? cd : ''; c.classList.toggle('used', cd === Infinity); }   // ult po użyciu: USED do końca walki
  });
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
    + `<div class="setrow" style="margin-top:8px"><div><b>Font (test)</b><small>Pick the most readable font. Changes right away.</small></div>`
    + `<div class="setopt">${FONTS.map(([k, n]) => `<button data-font="${k}" class="${document.body.dataset.font === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>`
    + `<div class="setrow" style="margin-top:8px"><div><b>Number font (test)</b><small>Font of numbers (stats, gold, XP, health, damage). Text keeps its font. Changes right away.</small></div>`
    + `<div class="setopt">${NUMFS.map(([k, n]) => `<button data-numf="${k}" class="${document.body.dataset.numf === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>`
    + (LAY_NEW ? `<div class="setrow" style="margin-top:8px"><div><b>Slot frames (test)</b><small>Ornate equipment slots colored by item rarity.</small></div>`
      + `<div class="setopt"><button data-slotf="on" class="${document.body.dataset.slotf === 'on' ? 'on' : ''}">On</button><button data-slotf="off" class="${document.body.dataset.slotf === 'off' ? 'on' : ''}">Off</button></div></div>` : '')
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
      + `<div class="setopt">${BGKS.map(([k, n]) => `<button data-bgk="${k}" class="${document.body.dataset.bgk === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>` : '');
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
document.addEventListener('click', e => {   // Settings → Stats ornaments (test): zmiana od razu
  const b = e.target.closest && e.target.closest('button[data-storn]'); if (!b) return;   // button – body też ma data-storn
  document.body.dataset.storn = b.dataset.storn; try { localStorage.setItem('arena_storn', b.dataset.storn); } catch (er) {} renderSettings();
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
const histHtml = () => { const L = dpsHist.slice(-5);   // 5 ostatnich ruchów (ikony 32 px)
  return `<div class="dphist">${L.length ? L.map((h, i) => (i ? '<span class="dpar">›</span>' : '') + `<div class="dphc" ${tipAttr(h.k)}>${dpsIco(h.k, 32)}<em class="${h.cr ? 'cr' : ''}">${h.dm == null ? '&nbsp;' : fmtN(h.dm)}</em></div>`).join('') : '<small>No moves yet</small>'}</div>`; };
function setDps(by, turns) {
  const ent = Object.entries(by || {}).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]);
  const tot = ent.reduce((a, e) => a + e[1], 0), top = ent.length ? ent[0][1] : 1;
  { const v = $('dps-tot'); if (v) v.textContent = turns ? fmtN(tot / turns) : '–'; }   // nagłówek panelu: sama liczba (podpis „average damage per turn” jest w index.html)   // nagłówek panelu DPS (prawy górny róg): łączne obrażenia na turę
  const rows = ent.map(([k, v]) => `<div class="dprow" ${tipAttr(k)}>${dpsIco(k)}<div class="dpbar"><i style="width:${v / top * 100}%"></i><span class="dpn">${k}</span>`
    + `<span class="dpv">${fmtN(v)}</span></div></div>`).join('');
  // PANEL DPS (zamiast dymka nad kafelkiem): szczegóły w karcie po prawej, widocznej w trakcie walki
  const nr = dpsRowsMax(), empty = '<div class="dprow dpe"><span class="dpi"></span><div class="dpbar"></div></div>'.repeat(Math.max(0, nr - ent.length));
  { const ps = $('body-dps-side'); if (ps) ps.innerHTML = histHtml() + `<div class="dpst" style="min-height:${nr * 37 - 3}px">${rows}${empty}`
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
      + `<button class="bkac tupbtn" onclick="window.tupBuy('${u.k}')"${mx || !can || busy ? ' disabled' : ''}>${mx ? 'MAX' : u.gold ? c.toLocaleString('en-US') + goldIco(18) : c + matIco('upgrade_token', 32, 24)}</button></div>`; }).join('');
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
  saveGame(); render();
};
// BATTLE SERIES: wybrana liczba walk z rzędu (me.series = 2 / 3 / 4; brak = 1), maks. = poziom (me.tup.series, z War Banner) + 1
const seriesMax = () => tupLvl('series') + 1;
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
const QUEST_LVL = 5;   // questy dostępne od 5 poziomu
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
  while (me.lvl < MAX_LVL && me.xp >= xpNeed(me.lvl)) { me.xp -= xpNeed(me.lvl); me.lvl++; me.str += 1; me.dex += 1; me.con += 1; me.sp++; spDot = true; say(`<b>Level up: ${me.lvl}!</b> +1 skill point`, 'crit'); }
  return x;
}
// postęp questów: k = rodzaj, n = ile, fish = id ryby (quest łowienia liczy tylko swoją rybę); cel osiągnięty → +1 Upgrade Token od razu
// po upływie czasu (przed kliknięciem Reset) questy dalej się liczą
function questEv(k, n = 1, fish) {
  const Q = me.quests; if (me.lvl < QUEST_LVL || !Q || Q.v !== 2) return;
  let ch = false;
  for (const q of Q.list) {
    if (q.k !== k || q.got >= q.need || (k === 'fish' && q.fish !== fish)) continue;
    q.got = Math.min(q.need, q.got + n); ch = true;
    if (q.got >= q.need) { q.col = 0; say(`<b>Quest complete!</b> ${QUEST_KINDS[k].t(q.need, q)} – collect your <b class="t${MATS.upgrade_token.r}">${MATS.upgrade_token.name}</b> in the Quests panel`, 'crit'); }   // nagroda czeka na przycisk Collect
  }
  if (ch) renderQuestSide();
}
// przegrana walka: quest „Win N fights in a row” wraca do zera (ukończony zostaje)
function questLost() { const Q = me.quests; if (!Q || Q.v !== 2) return; let ch = false; for (const q of Q.list) if (q.k === 'streak' && q.got < q.need && q.got) { q.got = 0; ch = true; } if (ch) renderQuestSide(); }
function renderQuestSide() {
  const side = $('quest-side'); if (!side) return;
  side.hidden = (!LAY_NEW && view !== 'exp') || me.lvl < QUEST_LVL; if (side.hidden) return;   // od 5 poziomu; w układzie New na każdej zakładce (panel Quests po lewej)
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
  if (LAY_NEW) { const b = $('lpq'); if (b) b.classList.toggle('dot', left.some(q => q.got >= q.need)); }   // czerwona kropka: jest quest do odebrania
}
// questy do pokazania: nieukończone + ukończone, ale nieodebrane (przycisk Collect); odebrane znikają
const questsLeft = () => me.quests.list.filter(q => QUEST_KINDS[q.k] && (q.got < q.need || q.col === 0));
// COLLECT: odebranie nagrody za ukończony quest – 1 Upgrade Token do plecaka
const questCollectOne = q => { if (!q || q.got < q.need || q.col !== 0) return false; q.col = 1; giveMatQuiet('upgrade_token'); say(`+1 <b class="t${MATS.upgrade_token.r}">${MATS.upgrade_token.name}</b>`, 'crit'); return true; };
window.questCollect = i => { if (me.quests && questCollectOne(me.quests.list[i])) { saveGame(); render(); } };
const qRerollBtn = () => { const rdy = Date.now() >= me.quests.t;
  return `<button class="qreroll" onclick="window.resetQuests()"${rdy ? '' : ' disabled'}><span data-qrr>${rdy ? 'New quests' : fmtCd(me.quests.t - Date.now())}</span></button>`; };
// przycisk Fight pod Special drops: aktywny dla wybranego przeciwnika (pokonanego albo kolejnego niepokonanego), z licznikiem przerwy po wygranej
function dunFightBtn(i) {
  const ok = dsel === i && dsel >= 0, cd = ok ? dunCd(i) : 0;   // przycisk zawsze na dole panelu dropów (margin-top:auto), w tym samym miejscu dla każdego przeciwnika
  return `<button class="dfbtn" data-a="dfight"${!ok || cd || busy || fishing.active ? ' disabled' : ''}>${cd ? `<span class="dcd" data-cd="${i}">${fmtCd(cd)}</span>` : 'Fight!'}</button>`;
}
function dunDrops(m, mi) {
  const sd = m.sd || [];
  const cells = sd.length ? `<div class="fdrops-lbl">Special drops</div><div class="fdrops">` + sd.map((x, n) => {
    const u = FIXED_ITEMS[x.k], k = true;   // przedmioty z lochów zawsze widoczne (bez „?”)
    const pic = k ? `<img src="${ASSETS_DIR}/${u.img}" alt="" draggable="false" style="width:32px;height:32px;image-rendering:pixelated" onerror="this.outerHTML='<span style=&quot;font-size:22px&quot;>${u.e}</span>'">` : uiIco('ui_question', '❔', 32, 'opacity:.4');
    return `<div class="fdrop" ${k ? `data-it="dsd:${mi}:${n}"` : `data-tip="<b>???</b>Not discovered yet<br>Chance: ${x.pct}%"`}><div class="cell${k ? ' r' + u.r : ' undisc'}${k && u.req && me.lvl < u.req ? ' noreq' : ''}">${pic}</div><small>${x.pct}%</small></div>`;
  }).join('') + `</div>` : `<div class="fdrops-lbl">Special drops</div><small style="color:var(--mut)">None</small>`;
  return cells;   // bez nagłówka z nazwą przeciwnika
}   // przeciwnik, którego dropy widać w lewym panelu lochu (można kliknąć każdego)
const curMob = () => view == 'exp' ? (eloc != null && esel >= 0 && mobOpen(eloc, esel) ? ALL_LOCS[eloc].mobs[esel] : null) : view == 'dun' ? (dloc != null && dsel >= 0 && dsel <= dunProg() && dsel < curDun().mobs.length ? curDun().mobs[dsel] : null) : null;
// LOCH – powtarzanie walk: każdy pokonany (i kolejny niepokonany) przeciwnik może być atakowany wielokrotnie.
// Zwykły tryb: po WYGRANEJ 1 h przerwy dla tego przeciwnika (me.dcd[i] = koniec przerwy, zapisywane w save). DEV: bez przerw.
const DUN_CD = 3600e3;
const dunCd = i => DEV && !devFlag('dcd', false) ? 0 : Math.max(0, ((me.dcd || {})[dKey(i)] || 0) - Date.now());
const fmtCd = ms => { const t = Math.ceil(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };

// NAZWA → GRAFIKA (akt 1): jedna grafika na nazwę z NAMES (data.js)
const NAME_SPRITE = {
  Sword: 'weapon_sword', Axe: 'weapon_axe', Mace: 'weapon_mace',
  Tunic: 'armor_tunic', Chainmail: 'armor_chainmail', Cuirass: 'armor_cuirass',
  'Plate Armor': 'armor_plate', 'Scale Mail': 'armor_scale', Brigandine: 'armor_brigandine',   // akt 2
  Hood: 'helm_hood', Cap: 'helm_cap', Helmet: 'helm_helmet',
  'Knight Helm': 'helm_knight', 'Drake Helm': 'helm_drake', 'Shadow Helm': 'helm_shadow',   // akt 2
  Band: 'ring_band', Ring: 'ring_ring', Signet: 'ring_signet',
  Chalice: 'trinket_chalice', 'Stone of Hope': 'trinket_stone', 'Lucky Clover': 'trinket_clover',
  'Leather Boots': 'boots_leather', 'Steel Boots': 'boots_steel', 'Fur Boots': 'boots_fur',
  'Leather Gloves': 'gloves_leather', 'Steel Gauntlets': 'gloves_steel', 'Fur Mittens': 'gloves_fur',
  'Wooden Shield': 'shield_wood', 'Ruby Shield': 'shield_ruby', 'Emerald Shield': 'shield_emerald',
  'Knight Shield': 'shield_knight', 'Drake Shield': 'shield_drake', 'Shadow Shield': 'shield_shadow',   // akt 2
  'Emerald Amulet': 'amulet_emerald', 'Frost Amulet': 'amulet_frost', 'Ruby Amulet': 'amulet_ruby'
};
// OBRAŻENIA BRONI: średnia = (5 + poziom × 1.5) × 1.3 × losowo 0.8–1.2; ROZRZUT losowy: max = min × 1.05…1.9
// (np. 34-36 albo 34-65 przy tym samym poziomie). Średnia nie zależy od rozrzutu – wąska broń ma wyższe minimum, szeroka niższe.
function wpnDmg(lvl) { const avg = (5 + lvl * 1.5) * 1.3 * 0.9 * R(0.8, 1.2),   /* ×0.9: broń −10% obrażeń (poza bronią z lochów) */ k = R(1.05, 1.9), mn = 2 * avg / (1 + k); return [Math.max(1, Math.round(mn)), Math.max(2, Math.round(mn * k))]; }   // deklaracja funkcji – dostępna też w migracji na górze pliku
const ARM_TIER = [1, 1.8, 2.8, 4.2, 5.9];
const WPN_RAR = [1, 1.05, 1.12, 1.2, 1.3];   // mnożnik obrażeń broni za rzadkość: common, uncommon, rare, epic, legendary (tylko nowe przedmioty; stare bronie bez zmian)   // mnożnik pancerza za rzadkość: common, uncommon, rare, epic, legendary
// AKT PRZEDMIOTU (tylko wygląd): akt lokacji przeciwnika; przeciwnik spoza wyprawy (loch) / brak → akt najlepszego pokonanego przeciwnika
const actOfMob = m => { const li = m ? ALL_LOCS.findIndex(l => l.mobs.includes(m)) : -1; return li < 0 ? (m === bestBeatenMob() ? 0 : actOfMob(bestBeatenMob())) : ACT_START.filter(s => s <= li).length - 1; };
function mk(pool, fSl, fBase, act) {   // fSl / fBase = wymuszony slot i nazwa bazowa (spawn po ID w panelu DEV); act = akt (0 = akt 1) – decyduje o nazwie i grafice
  let r = Math.min(4, P(pool)), sl = fSl || P(Object.keys(SL));   // losowe przedmioty: maks. legendarne – mityczne są tylko unikaty
  const onlyCommon = pool.length === 1 && pool[0] === 0;
  while (!fSl && onlyCommon && (sl === 'amulet' || sl === 'ring' || sl === 'trinket')) sl = P(Object.keys(SL));
  while (!fSl && (sl == 'amulet' || sl == 'ring' || sl == 'trinket') && r === 0) sl = P(Object.keys(SL));
  const s = {}, j = () => R(0.8, 1.2); let d = null;   // losowy mnożnik 0.8–1.2 (jak pula statystyk) – obrażenia broni i pancerz
  if (sl == 'weapon') {
    // obrażenia broni rosną z POZIOMEM (losowo 0.8–1.2) i lekko z RZADKOŚCIĄ (WPN_RAR: zielona +5%, niebieska +12%…); Strength mnoży je: × (1 + STR/100)
    d = wpnDmg(me.lvl).map((v, n) => Math.max(n + 1, Math.round(v * WPN_RAR[r])));
  } else if (sl !== 'amulet' && sl !== 'ring' && sl !== 'trinket') {
    // pancerz: własny mnożnik za rzadkość (szary 1 → złoty 5.9) – pełny złoty zestaw na 80 poziomie ≈ 3000 pancerza
    s.arm = Math.max(1, Math.round((2 + me.lvl * 1.3) * { helm: 1, armor: 1.4, shield: 1.1, boots: .6, gloves: .7 }[sl] * j() * ARM_TIER[r]));
  }
  // STATYSTYKI Z PULI: szare – brak; zielone / niebieskie / fioletowe / złote – 1, 2 albo 3 losowe statystyki, które DZIELĄ wspólną pulę
  // (np. zielony z pulą 10: 10 Vitality albo 5 Vitality + 5 Strength). Pula = (1 + poziom × 0.9) × POOL[r]
  // – o 50% mniej niż dawna suma statystyk (dawniej: 1 / 2 / 3 / 3 statystyki po pełnej wartości).
  const POOL = [0, 0.7, 1.4, 2, 3.2];   // CAŁKOWITY mnożnik puli statystyk za rzadkość: common, uncommon, rare, epic, legendary (było 0 / 0.7 / 1.9 / 3.9 / 5.1)
  if (r > 0) {
    // losowy mnożnik puli 0.8–1.2: przedmioty z tego samego poziomu i rzadkości różnią się siłą (nie każdy kolejny to pewny upgrade)
    const pool = Math.max(1, Math.round((1 + me.lvl * .9) * POOL[r] * j()));
    const keys = ['str', 'dex', 'con'].sort(() => Math.random() - .5).slice(0, Math.min(I(1, 3), pool));
    const w = keys.map(() => 0.4 + Math.random()), sw = w.reduce((a, b) => a + b, 0);
    let left = pool;
    keys.forEach((k, n) => { const v = n === keys.length - 1 ? left : Math.max(1, Math.min(left - (keys.length - 1 - n), Math.round(pool * w[n] / sw))); s[k] = v; left -= v; });
  }
  // po angielsku przymiotnik stoi przed rzeczownikiem: "Rare Sword"
  const base = fBase || P(namesFor(act, sl)), o = { sl, r, name: (r ? RAR[r][0] + ' ' : '') + base, s, d };
  if (d) o.dv = 3;   // wersja wzoru obrażeń broni (migracja starych zapisów); 3 = −10% obrażeń
  o.ic = NAME_SPRITE[base] || 0;   // grafika zgodna z nazwą (tabela NAME_SPRITE)
  return o;
}

// Ikona materiału: grafika z assets, jeśli materiał ma "img" w MATS (np. Crucian Carp → assets/fish/1.png),
// w przeciwnym razie emoji. Gdy pliku nie ma, w jego miejscu pojawia się emoji. px = rozmiar grafiki, fs = rozmiar emoji.
// Sprite'y materiałów to pixel art 16×16 (plik 64×64), więc skalujemy je ostro (pixelated) – w 48 px to dokładnie ×3.
const matIco = (k, px = 48, fs = 32) => {
  const d = MATS[k];
  if (!d.img) return `<span class="ic" style="font-size:${fs}px">${d.e}</span>`;
  return `<img class="px" src="${ASSETS_DIR}/${d.img}" alt="" style="width:${px}px;height:${px}px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:${fs}px\\'>${d.e}</span>'">`;
};

const ico = (i, size) => {
  if (i.mat) return matIco(i.sl, 48, 32);
  if (i.isScroll) return scrollIco(scrollKind(i), 48);
  if (i.isBag) return `<img class="px" src="${ASSETS_DIR}/${BAG.img}" alt="" style="width:${size || 48}px;height:${size || 48}px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:${Math.round((size || 48) * 0.6)}px\\'>${BAG.e}</span>'">`;
  if (i.isBanner) return `<img class="px" src="${ASSETS_DIR}/${BANNER.img}" alt="" style="width:${size || 48}px;height:${size || 48}px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:32px\\'>${BANNER.e}</span>'">`;   // War Banner
  if (i.isGuide) return `<img class="px" src="${ASSETS_DIR}/${GUIDE.img}" alt="" style="width:48px;height:48px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:32px\\'>${GUIDE.e}</span>'">`;   // pixel art 16×16 (plik 64×64)
  if (i.isFood) return dishIco(i.kind, size || 48);   // danie z Cooking: emoji (placeholder)
  if (i.isChest) return chestIco(size || 48);   // Sunken Chest: pixel art assets/materials/sunken_chest.png
  // przepis: grafika z assets/recipes/ (jeśli brak pliku – emoji zwoju)
  if (i.isDesign) return `<img class="px" src="${ASSETS_DIR}/${DESIGN_IMG}" alt="" style="width:${size || 48}px;height:${size || 48}px" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:32px\\'>📘</span>'">`;
  if (i.isRecipe) { const d = RECIPES[i.kind]; return `<img class="px" src="${ASSETS_DIR}/${d.img}" alt="" style="width:${size || 48}px;height:${size || 48}px" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:32px\\'>${d.e}</span>'">`; }
  // unikat: własna grafika z assets/unique/ (pixel art 16×16 jak haczyk → 48 px = ×3, w slocie 64 px = ×4, zawsze ostro)
  if (i.unique) { const u = UNIQUES[i.unique]; return `<img class="px" src="${ASSETS_DIR}/${u.img}" alt="" style="width:48px;height:48px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:32px\\'>${u.e}</span>'">`; }
  // przedmiot o stałych statystykach: własna grafika (pixel art 16×16 jak haczyk → 48 px = ×3, 64 px = ×4, zawsze ostro)
  if (i.fixed) { const u = FIXED_ITEMS[i.fixed]; return `<img class="px" src="${ASSETS_DIR}/${u.img}" alt="" style="width:48px;height:48px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:32px\\'>${u.e}</span>'">`; }
  if (i.isFishGear && i.sl === 'hook') {
    // grafiki haczyka: fhook1..fhook6 = zwykły, niezwykły, rzadki, epicki, legendarny, mityczny
    const n = Math.min(6, (i.r || 0) + 1);
    return `<img class="px" src="${ASSETS_DIR}/fishing_hook/fhook${n}.png" alt="" style="width:${size || 48}px;height:${size || 48}px" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:32px\\'>🪝</span>'">`;
  }
  if (i.isFishGear && i.sl === 'weapon') {
    // grafiki wędek: rod1..rod6 = zwykła, niezwykła, rzadka, epicka, legendarna, mityczna
    // 48 px w plecaku (siatka 16×16 → ×3), 56 px w slocie broni (odrobinę mniejsza niż miecz)
    const n = Math.min(6, (i.r || 0) + 1), px = size || 48;
    return `<img class="px" src="${ASSETS_DIR}/fishing_rods/rod${n}.png" alt="" style="width:${px}px;height:${px}px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:32px\\'>🎣</span>'">`;
  }
  if (i.sl === 'trinket') return `<img class="px" src="${ASSETS_DIR}/trinket/${trinketSprite(i)}.png" alt="" style="width:48px;height:48px;image-rendering:pixelated" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:32px\\'>${SL.trinket[0]}</span>'">`;   // talizman: pixel art 16×16 (assets/trinket)
  let folder = i.sl, filename = '';
  if (folder === 'amulet') filename = `${AMULET_SPRITES.includes(i.ic) ? i.ic : AMULET_SPRITES[0]}.png`;   // assets/amulet/amulet_*.png (stare numery → pierwsza grafika)
  else if (folder === 'boots') filename = `${BOOTS_SPRITES.includes(i.ic) ? i.ic : BOOTS_SPRITES[0]}.png`;   // assets/boots/boots_*.png (stare numery → pierwsza grafika)
  else if (folder === 'gloves') filename = `${GLOVES_SPRITES.includes(i.ic) ? i.ic : GLOVES_SPRITES[0]}.png`;   // assets/gloves/gloves_*.png (stare numery → pierwsza grafika)
  else if (folder === 'ring') filename = `${ringSprite(i)}.png`;   // assets/ring/ring_*.png (16×16)
  else if (folder === 'armor') filename = `${armorSprite(i)}.png`;   // assets/armor/armor_*.png (16×16)
  else if (folder === 'shield') filename = `${SHIELD_SPRITES.includes(i.ic) ? i.ic : SHIELD_SPRITES[0]}.png`;   // assets/shield/shield_*.png (stare numery → pierwsza grafika)
  else if (folder === 'helm') filename = `${helmSprite(i)}.png`;   // assets/helm/helm_*.png (16×16)
  else if (folder === 'weapon') filename = `${weaponSprite(i)}.png`;   // assets/weapon/weapon_*.png (16×16)
  else filename = `tile${i.ic}.png`;
  // broń (miecz, buława, topór) to pixel art 16×16 – w 48 px skala ×3, ostro (pixelated)
  // rękawice też są na siatce 32×32 – pokazujemy je w 64 px (dokładnie ×2), żeby piksele były równe i sprite nie „drgał”
  const imgStyle = folder === 'gloves' ? 'width:64px;height:64px;image-rendering:pixelated' : folder === 'weapon' || folder === 'armor' ? 'width:48px;height:48px;image-rendering:pixelated' : 'width:48px;height:48px';
  return `<img class="px${i.rust ? ' rust' : ''}" src="${ASSETS_DIR}/${folder}/${filename}" alt="" style="${imgStyle}" onerror="this.outerHTML='<span class=\\'ic\\' style=\\'font-size:32px\\'>${SL[i.sl] ? SL[i.sl][0] : '🎒'}</span>'">`;
};

// ROZMIARY SPRITE'ÓW – jeden standard:
//  • EKWIPUNEK (sloty): 64 px – lekko większe niż w plecaku. Siatka 16×16 → ×4, 32×32 → ×2: zawsze ostre piksele.
//  • PLECAK: 48 px dla WSZYSTKICH przedmiotów (także zbroja i rękawice) → równe kafelki i równe wiersze.
//    Siatka 32×32 (zbroja, rękawice, miecze, unikaty) w 48 px = ×1,5 → skalowanie gładkie (bez nierównych pikseli); reszta ostra.
// !important nadpisuje regułę miecza 64 px z index.html. Emoji (placeholdery) bez zmian.
const GRID32 = i => !i.fixed && !i.unique && i.sl === 'gloves';   // broń i zbroje są już 16×16 (ostre w 48 / 64 px)   // stałe przedmioty i unikaty są 16×16
const sizeIco = (i, base) => {
  const px = base;
  const sharp = !GRID32(i) || px % 32 === 0;
  return ico(i).replace(/width:\d+px;\s*height:\d+px(;\s*image-rendering:\w+)?/, `width:${px}px!important;height:${px}px!important;image-rendering:${sharp ? 'pixelated' : 'auto'}`);
};
const slotIco = i => sizeIco(i, 64);
const invIco = i => sizeIco(i, 48);
// czerwona kropka „nowy” w plecaku: mniejsza i wewnątrz kafelka (nie wychodzi na sąsiednie)
document.head.insertAdjacentHTML('beforeend', '<style>#lvl{display:inline-block;transform-origin:left center}#lvl.lvlpop{animation:lvlpop 1.3s ease-out}@keyframes lvlpop{0%{transform:scale(1)}15%{transform:scale(1.18);color:#f2c200;text-shadow:0 0 10px #f2c200aa}55%{transform:scale(1.05);color:#f2c200;text-shadow:0 0 6px #f2c20077}100%{transform:scale(1)}}</style>');
document.head.insertAdjacentHTML('beforeend', '<style>.cell.new::after{top:3px;right:3px;width:8px;height:8px}</style>');
// poziom przeciwnika w prawym górnym rogu kafelka (wyprawa, loch) i panelu przeciwnika w oknie walki; boss – czerwony
document.head.insertAdjacentHTML('beforeend', '<style>.tile{position:relative}.arena>div:last-child{position:relative}.mlvl{position:absolute;top:4px;right:6px;font-size:14px;font-weight:700;color:var(--mut);line-height:1}.mlvl.b{color:#e0524a}.tile.mlock{filter:grayscale(1);opacity:.45;cursor:default}.mwin{position:absolute;bottom:4px;right:6px;font-size:14px;font-weight:800;line-height:1}.arena .mlvl{top:-2px;right:0}.dunwrap{display:flex;gap:12px;align-items:stretch;margin-top:8px}.dundrops{flex:1;min-width:0;border:1px solid var(--bd);border-radius:10px;padding:10px 12px;min-height:200px;display:flex;flex-direction:column}.dunlore{margin:12px 0 10px;padding-top:10px;border-top:1px solid var(--bd);font-size:14px;line-height:1.5;font-style:italic;color:#b08d57}.bkac{background:var(--ac);color:var(--on-ac);border-color:var(--ac);font-weight:700}.dunmobs{display:flex;flex-direction:column;gap:8px;width:190px;flex:none}.tile.dmob{min-height:96px}.tile.dmob .ic{font-size:40px}.tile.dmob.dlock{filter:grayscale(1);opacity:.45}.tile.dmob.dcool{opacity:.7}.tile.dmob.dcool small{color:var(--ac);font-weight:700}.cell.noreq::before{content:"";position:absolute;inset:0;border-radius:6px;background:rgba(217,75,75,.38);box-shadow:inset 0 0 10px rgba(217,75,75,.8);pointer-events:none;z-index:1}.dfbtn{display:block;margin:auto auto 0;flex:none;min-width:96px;padding:5px 14px;font-weight:800;font-size:14px;background:var(--ac);color:var(--on-ac);border-color:var(--ac)}.dfbtn:disabled{opacity:.55}#dunfight-slot{margin-top:8px}#dunfight-slot #fightbox{border:0;box-shadow:none;padding:0;margin:0;background:none}.dunline{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--bd);font-size:14px}@media(max-width:600px){.dunwrap{flex-direction:column}.dunmobs{width:100%}}</style>');
// poziom przeciwnika w rogu kafelka i okna walki – w kolorze trudności (diffColor); boss rozpoznawalny po czerwonej ramce kafelka
const lvlTag = (m, boss) => `<span class="mlvl" style="color:${diffColor(m)}">Lv ${m.l}</span>`;

const dl = i => i.d ? i.d[0] + '-' + i.d[1] + ' Damage' + (Object.values(i.s).some(v => v) ? '<br>' : '') : '';   // bez średniej w nawiasie
// statystyki przedmiotu zawsze w tej samej kolejności: Armor, Strength, Dexterity, Vitality
const STAT_ORDER = ['arm', 'str', 'dex', 'con'];
const sgn = k => k === 'arm' ? '' : '+';   // pancerz bez „+” („4 Armor”), pozostałe statystyki z plusem („+3 Strength”)
const stxt = s => STAT_ORDER.concat(Object.keys(s).filter(k => !STAT_ORDER.includes(k))).filter(k => s[k]).map(k => sgn(k) + s[k] + ' ' + ST[k]).join('<br>');

// CYTATY przedmiotów mitycznych (kursywa na dole dymka): unikaty – z UNIQUES, mityczna wędka i haczyk – tutaj
const UNIQUE_COLOR = '#f0b44c';   // kolor napisu "Unique" (inny niż czerwona nazwa mitycznego przedmiotu)
// NAPIS "Unique" pod nazwą KAŻDEGO mitycznego przedmiotu (r = 5): unikaty, mityczna wędka, mityczny haczyk i każdy przyszły mityczny przedmiot
const uniqueTag = i => i.r === 5 ? `<span style="color:${UNIQUE_COLOR};font-weight:700">Unique</span>` : '';
const quoteOf = i => i.unique ? UNIQUES[i.unique].quote
  : i.r === 5 && i.isFishGear && i.sl === 'weapon' ? 'Even the abyss bites, if you wait long enough.'
  : i.r === 5 && i.isFishGear && i.sl === 'hook' ? 'Once it bites, it never lets go.' : '';
const quoteLine = i => quoteOf(i) ? `<br><i style="color:${UNIQUE_COLOR};opacity:.9">"${quoteOf(i)}"</i>` : '';
const cardRaw = i => i.mat ? `<b class="t${i.r || 0}">${i.name}${i.qty > 1 ? ' ×' + i.qty : ''}</b><br>Material${MATS[i.sl].desc ? '<br>' + MATS[i.sl].desc : ''}<br>Source: ${MATS[i.sl].source}<br>Value: ${price(i)}` :
  i.isBag ? `<b class="t${i.r}">${i.name}</b><br>Use: <span class="t1" style="font-weight:700">+${BAG.slots} backpack slots</span> (${invCap() === Infinity ? 'unlimited' : invCap() + ' → ' + (invCap() + BAG.slots)})<br><small style="color:var(--mut)">Click to use</small>` :
  i.isBanner ? `<b class="t${i.r}">${i.name}</b><br>Use: Battle Series ${seriesMax() >= BANNER.max + 1 ? '<span style="color:var(--mut)">already at maximum (x' + seriesMax() + ')</span>' : `x${seriesMax()} → <b class="t1" style="display:inline">x${seriesMax() + 1}</b>`}<br><span style="color:var(--mut)">Auto fights several times in a row (buttons next to Auto, Expedition only). Loot is collected together at the end.</span><br>Value: ${price(i)}` :
  i.isGuide ? `<b class="t${i.r}">${i.name}${i.qty > 1 ? ' ×' + i.qty : ''}</b><br>Use: gain 1 Fishing Skill Point<br><span style="color:var(--mut)">Spend it in the Fishing Skill Tree</span><br>Value: ${price(i)}` :
  i.isScroll ? `<b class="t2">${i.name}</b>${i.qty > 1 ? ' ×' + i.qty : ''}<br>Increases ${SCROLLS[scrollKind(i)].stat} by 10% for 30 minutes<br>Cannot be sold` :
  i.isDesign ? `<b class="t${i.r}">${i.name}</b><br>Crafting Design<br>Use: learn to craft (Crafting → Fishing Gear)${designTip(i.kind)}${knowsDesign(i.kind) ? '<br><span style="color:var(--mut)">Already learned</span>' : ''}<br><br>Value: ${price(i)}` :
  i.isChest ? `<b class="t${i.r}">${i.name}</b><br>Chest<br><span style="color:#3fdc3f">Use: open to get 1–3 kinds of fish, 5–10 each</span><br><span style="color:#3fdc3f">20% chance: 1 fish material</span><br><span style="color:var(--mut)">Only fish (and their materials) you have caught at least once.</span><br>Value: ${price(i)}` :
  i.isFood ? `<b class="t${i.r}">${i.name}</b><br>Food<br><span style="color:#3fdc3f">Use: +${DISHES[i.kind].hp}% max Health for ${FOOD_MIN} minutes</span><br><span style="color:var(--mut)">Only one food buff can be active.</span><br>Value: ${price(i)}` :
  i.isRecipe ? `<b class="t${i.r}">${i.name}</b><br>Recipe<br>Use: learn to cook (Cooking)<br><br><b class="t${i.r}" style="display:inline">${DISHES[i.kind].name}</b><br>Ingredients: ${COOK_QTY}× ${MATS[DISHES[i.kind].fish].name}<br><span style="color:${cookLvlOk(i.kind) ? 'var(--tx)' : 'var(--lack)'}">Requires Cooking level ${DISHES[i.kind].lvl}</span>${knowsRecipe(i.kind) ? '<br><span style="color:var(--mut)">Already learned</span>' : ''}<br><br>Value: ${price(i)}` :
  i.unique ? `<b class="t${i.r}">${i.name}</b>${uniqueTag(i)}<br>${i.isFishGear ? 'Fishing ' : ''}${SL[i.sl] ? SL[i.sl][1] : ''}<br>FP: <b class="t2" style="display:inline">${i.fp || 0}</b>${fxLines(i)}<br>Value: ${price(i)}${quoteLine(i)}` :
  i.isFishGear && i.sl !== 'weapon' ? `<b class="t${i.r}">${i.name}</b>${uniqueTag(i)}<br>FP: <b class="t2" style="display:inline">${i.fp || 0}</b>${fxLines(i)}${setTip(i)}${setOf(i) ? '<br>' : ''}<br>Value: ${price(i)}${quoteLine(i)}` :
  i.isFishGear ? `<b class="t${i.r}">${i.name}</b>${uniqueTag(i)}<br>FP: <b class="t2" style="display:inline">${i.fp || 0}</b>${fxLines(i)}<br>Value: ${price(i)}${quoteLine(i)}` :
  `<b class="t${i.r}">${i.name}</b>${uniqueTag(i)}${i.req ? `<br><span style="color:${me.lvl >= i.req ? 'var(--tx)' : 'var(--lack)'}">Requires level ${i.req}</span>` : ''}<br>${dl(i)}${stxt(i.s)}${setTip(i)}${setOf(i) ? '<br>' : ''}<br>Value: ${price(i)}`;

// SKILL POINTS: każdy skill w drzewku kosztuje dokładnie 1 skill point (złoto nie jest już używane)
const SKILL_COST = 1;
const MAX_LVL = 80;
// XP NA AWANS: 120 × poziom + 3 × poziom² − 70 – Lv1: 53 (2 × Lynx = 60 → 2 poziom z lekką nadwyżką), Lv10: 1430, Lv40: 9530, Lv79: ≈28 130
// (przy przeciwniku z własnego poziomu: 1–10 ≈ 50 walk, 70–80 ≈ 171 walk – ok. 3× dłużej)
const xpNeed = L => 120 * L + 3 * L * L - 70;
window.buyUpg = (id) => {
  if (busy || panMoved || me.sp < SKILL_COST || (id === 'centerHp' && upgTree.centerHp)) return;
  me.sp -= SKILL_COST;
  if (id === 'centerHp') {
    upgTree.centerHp = 1;
  } else {
    upgTree.nodes[id] = 1;
  }
  render();
};

// czy węzeł jest kupiony; 'center' = "Surprise Attack" (trzymane osobno w upgTree.centerHp)
const hasNode = id => id === 'center' ? upgTree.centerHp > 0 : !!upgTree.nodes[id];
// RANGI: upgTree.nodes[id] = kupiona ranga (0..max). maxOf = liczba rang noda (domyślnie 1).
const rankOf = id => id === 'center' ? (upgTree.centerHp ? 1 : 0) : (upgTree.nodes[id] || 0);
const maxOf = id => id === 'center' ? 1 : ((UPG.find(u => u.id === id) || {}).max || 1);
const isMaxed = id => rankOf(id) >= maxOf(id);
// opis noda dla danej rangi (d może być tekstem albo funkcją rangi)
const descAt = (n, r) => typeof n.d === 'function' ? n.d(Math.max(1, r)) : n.d;
// wymagania: poprzedni node WYMAKSOWANY (req) albo co najmniej reqN wymaksowanych z listy reqAny (Death Sentence: 2 z 3)
const reqOk = n => n.reqAny ? n.reqAny.filter(isMaxed).length >= (n.reqN || 1) : (!n.req || isMaxed(n.req));

// zwrot przy resecie: po 1 skill poincie za każdy kupiony skill (łącznie z "Surprise Attack")
const skillRefund = () => ((upgTree.centerHp ? 1 : 0) + UPG.reduce((a, n) => a + (upgTree.nodes[n.id] || 0), 0)) * SKILL_COST;   // 1 SP za każdą rangę

window.buyNode = id => {
  if (panMoved || busy) return;
  const node = UPG.find(n => n.id === id), T = upgTree.nodes;
  // wymagany wymaksowany poprzedni node, brak zablokowanych (ph), ranga poniżej maksimum, co najmniej 1 skill point
  if (!node || node.ph || isMaxed(id) || !reqOk(node) || me.sp < SKILL_COST) return;
  me.sp -= SKILL_COST;
  T[id] = (T[id] || 0) + 1;   // +1 ranga
  render();
};

const NAV = [['exp', 'Expedition'], ['art', 'Artifacts'], ['craft', 'Crafting'], ['upg', 'Passives'], ['abil', 'Abilities'], ['dun', 'Dungeons'], ['fish', 'Fishing'], ['upgrade', 'Tackle Upgrade'], ['cook', 'Cooking'], ['set', 'Settings']];   // Tackle = sprzęt wędkarski (wędka + haczyk)
// spDot: czerwona kropka przy zakładce Skills, gdy są skill pointy do wydania. Znika po najechaniu myszką,
// wraca, gdy gracz dostanie nowe skill pointy (awans, reset skilli).
let spDot = false;
// przebłysk zakładki w lewym menu (np. Crafting po nauce Crafting Design): cienki, błyszczący pasek światła
// przelatuje skośnie przez cały przycisk od lewej do prawej (2 przejścia). Pasek to ::after z gradientem (biel → przezroczystość).
document.head.insertAdjacentHTML('beforeend', '<style>'
  + '#nav button.navflash{position:relative;overflow:hidden}'
  + '#nav button.navflash::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-20%;width:12px;pointer-events:none;'
  + 'background:linear-gradient(90deg,transparent,rgba(255,255,255,.95) 45%,#fff6d0 50%,rgba(255,255,255,.95) 55%,transparent);'
  + 'filter:drop-shadow(0 0 4px #fff3b0);transform:skewX(-20deg);animation:navshine .9s ease-in-out 2}'
  + '@keyframes navshine{from{left:-20%}to{left:115%}}'
  + '</style>');
function flashNav(v) {
  const b = document.querySelector(`#nav button[data-v=${v}]`); if (!b) return;
  b.classList.remove('navflash'); void b.offsetWidth; b.classList.add('navflash');
  setTimeout(() => b.classList.remove('navflash'), 1850);
}
// dymek Crafting Design: co dokładnie powstanie – nazwa, slot, FP, set (z bonusami) i przepis
function designTip(k) {
  if (k === 'rod') return `<br><br><b class="t${ROD_TIERS[0].r}" style="display:inline">${ROD_TIERS[0].name}</b><br>Fishing Rod<br>FP: <b class="t2" style="display:inline">${ROD_TIERS[0].fp}</b><br><br>Recipe:<br>• 5 Wood<br>• ${ROD_DESIGN_GOLD} gold`;
  const it = FIXED_ITEMS[k], rc = gearRecipeOf(k), slot = it.sl === 'lantern' ? 'Lantern' : (SL[it.sl] ? SL[it.sl][1] : it.sl);
  const sk = Object.keys(FISH_SETS).find(x => FISH_SETS[x].pieces.includes(k)), S = sk ? FISH_SETS[sk] : null;
  return `<br><br><b class="t${it.r}" style="display:inline">${it.name}</b><br>Fishing ${slot}<br>FP: <b class="t2" style="display:inline">${it.fp}</b>`
    + (S ? `<br><span style="color:#e69500">Set: ${S.name}</span>` + S.bonus.map(b => `<br><span style="color:#3fdc3f">(${b.n}) Set: ${b.d}</span>`).join('') : '')
    + (rc ? `<br><br>Recipe:${rc.from ? `<br>• ${FIXED_ITEMS[rc.from].name}` : ''}` + rc.mats.map(([m, q]) => `<br>• ${q}× ${MATS[m].name}`).join('') : '');
}
// PORTRET nad zakładkami: głowa postaci (wycinek sprite'a klasy, ×5) w kółku, poziom w pomarańczowym kółku w prawym dolnym rogu; dymek = nazwa, klasa, poziom
function renderPortrait() {
  const el = $('portrait'); if (!el) return;
  const f = el.querySelector('.pt-face'), lv = el.querySelector('.pt-lv');
  // pierwsze uruchomienie / nowa gra: dopóki klasa nie jest wybrana, kółko jest puste (bez postaci i poziomu)
  const pn = $('ptname'); if (pn) pn.textContent = me.clsPick ? '' : (me.name || 'Hero');   // nazwa postaci pod kółkiem (pusta przed wyborem klasy)
  if (me.clsPick) { f.style.backgroundImage = 'none'; f.dataset.src = ''; lv.style.display = 'none'; delete el.dataset.tip; return; }
  lv.style.display = '';
  const cls = me.cls || 'warrior', src = `${ASSETS_DIR}/hero/hero_${cls}.png`;
  if (f.dataset.src !== src) { f.dataset.src = src; f.style.backgroundImage = `url("${src}")`; }
  lv.textContent = me.lvl;
  el.dataset.tip = `<b>${me.name || 'Hero'}</b>${cls[0].toUpperCase() + cls.slice(1)} · Level ${me.lvl}`;
}
// ZAKŁADKI ODBLOKOWYWANE: Cooking – po znalezieniu pierwszego przepisu (drop, plecak albo nauczony); Tackle Upgrade – po złowieniu 15 Crucian Carp (licznik Fishpedii, jak dymek samouczka)
const recipeFound = () => !!(fishing.recipes && Object.keys(fishing.recipes).length) || Object.keys(fishing).some(k => /^recipe[A-Z]/.test(k) && fishing[k]) || inv.some(i => i && i.isRecipe);
const NAV_GROUPS = [['ADVENTURE', ['exp', 'dun', 'art']], ['CHARACTER', ['abil', 'upg']], ['PROFESSIONS', ['fish', 'upgrade', 'cook', 'craft']], ['', ['set']]];   // grupy w menu ('' = linia oddzielająca)
const NAV_ICO = { exp: 'weapon/weapon_sword.png', dun: 'enemies/enemy_spider_queen.png', art: 'materials/upgrade_token.png', abil: 'skills/abilities/ab_overhead.png', upg: 'ui/ui_skills.png',
  fish: 'fish/fish_carp.png', upgrade: 'fishing_rods/rod1.png', cook: 'food/cooked_carp.png', craft: 'materials/crafting_design.png' };   // brak wpisu (Settings) → ⚙️
const NAV_LOCK = { cook: () => !recipeFound(), upgrade: () => pediaCount('fish_carp') < TUT_CARP, art: () => me.lvl < QUEST_LVL, dun: () => me.lvl < 10 && !UNLOCK() };   // Artifacts – od 5 poziomu, razem z Quests; Dungeons – od 10 poziomu (DEV „odblokuj wszystko” pokazuje zawsze)
function navLocks() {
  for (const k in NAV_LOCK) {
    const hide = NAV_LOCK[k](), b = document.querySelector(`#nav button[data-v="${k}"]`); if (b) b.hidden = hide;
    if (hide && view === k) { setView('exp'); requestAnimationFrame(render); }   // ukryta zakładka nie może być otwarta
  }
  // nagłówek grupy znika, gdy wszystkie jej zakładki są ukryte
  document.querySelectorAll('#nav .navg').forEach(h => { let e = h.nextElementSibling, any = false; while (e && e.tagName === 'BUTTON') { if (!e.hidden) any = true; e = e.nextElementSibling; } h.hidden = !any; });
}
function buildNav() {
  // MENU ZAKŁADEK (wersja A): lista z ikoną 32 px przy każdej zakładce, w grupach ADVENTURE / CHARACTER / PROFESSIONS, Settings osobno na dole.
  // Ikony z istniejących grafik (pixel art 16 px ×2, ikony 32 px ×1); Settings – emoji ⚙️, dopóki nie ma grafiki zębatki.
  const nm = Object.fromEntries(NAV), btn = k => `<button data-v="${k}"><span class="navi">${NAV_ICO[k] ? `<img src="${ASSETS_DIR}/${NAV_ICO[k]}" alt="">` : '⚙️'}</span><span class="navn">${nm[k]}</span></button>`;
  $('nav').innerHTML = `<div id="portrait"><div class="pt-face"></div><span class="pt-lv"></span></div><b id="ptname"></b>`   // PORTRET: kółko z głową postaci + poziom (prawy dół)
    + NAV_GROUPS.map(([g, ks]) => (g ? `<h6 class="navg">${g}</h6>` : '<hr class="navsep">') + ks.map(btn).join('')).join('');
  const sb = document.querySelector('#nav button[data-v=upg]');
  if (sb) sb.addEventListener('mouseenter', () => { spDot = false; sb.classList.remove('new'); });
}

let lastLvl = me.lvl, lvlWait = null, lvlGo = false;   // lvlWait / lvlGo – opóźnienie animacji level-upu (0,5 s)

function renderBuffs() {
  // aktywny zwój pod ekwipunkiem: ikona + nazwa + czas w JEDNEJ linii (bez zawijania); szczegóły w dymku po najechaniu
  // BEZ MIGANIA: wiersze budujemy od nowa tylko, gdy zmienia się zestaw buffów; co sekundę podmieniamy wyłącznie tekst czasu (.buff-t)
  const now = Date.now(), fmt = end => { const t = Math.max(0, Math.ceil((end - now) / 1000)), m = Math.floor(t / 60), sc = t % 60; return `${m}:${sc < 10 ? '0' : ''}${sc}`; };
  const row = (k, end) => {
    const d = SCROLLS[k];
    return `<div data-tip="<b>${d.name}</b>Increases ${d.stat} by 10%" style="background:color-mix(in srgb,var(--c2) 15%,var(--card));border:1px solid var(--bd);border-radius:6px;padding:4px 8px;font-size:14px;display:flex;align-items:center;gap:6px;margin-bottom:4px;white-space:nowrap;cursor:help">${scrollIco(k, 24)}<b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${d.name}</b><span class="t2 buff-t" data-end="${end}">${fmt(end)}</span></div>`;
  };
  // buff z jedzenia: ikona dania (32 px = dokładnie ×2 siatki 16×16 – ostry pixel art) + nazwa + czas; dymek: +% maks. HP
  const food = () => { const d = DISHES[foodBuff.kind];
    return `<div data-tip="<b>${d.name}</b>Increases maximum Health by ${foodBuff.pct}%" style="background:color-mix(in srgb,#3fdc3f 12%,var(--card));border:1px solid var(--bd);border-radius:6px;padding:2px 8px;font-size:14px;display:flex;align-items:center;gap:6px;margin-bottom:4px;white-space:nowrap;cursor:help">${dishIco(foodBuff.kind, 32)}<b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${d.name}</b><span class="t2 buff-t" data-end="${foodBuff.end}">${fmt(foodBuff.end)}</span></div>`; };
  const strOn = now < buffStrEnd, dexOn = now < buffDexEnd, foodOn = now < foodBuff.end && DISHES[foodBuff.kind];
  const key = [strOn ? buffStrEnd : 0, dexOn ? buffDexEnd : 0, foodOn ? foodBuff.kind + ':' + foodBuff.end : 0].join('|');
  const box = $('buffs-container');
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.innerHTML = (strOn ? row('str', buffStrEnd) : '') + (dexOn ? row('dex', buffDexEnd) : '') + (foodOn ? food() : '');
  } else box.querySelectorAll('.buff-t').forEach(e => { const t = fmt(+e.dataset.end); if (e.textContent !== t) e.textContent = t; });
}

// boczne menu wyboru ryby (na prawo od karty Łowienie)
function renderFishSide() {
  const side = $('fish-side');
  if (!side) return;
  side.hidden = view !== 'fish';
  if (view !== 'fish') return;
  const fp = fishPower();
  // placeholder ? (ta sama grafika ui_question co w Tackle Upgrade) – ryba, do której brakuje FP (nazwa i ikona ukryte), oraz jeszcze niewymyślone ryby; wymagane FP na czerwono
  const lockRow = need => `<div class="fish-row"><div class="cell lock">${uiIco('ui_question', '❔', 32, 'opacity:.4')}</div><div><small style="color:var(--hp)">Requires ${need} FP</small></div></div>`;
  // ryba złowiona choć raz, ale za mało FP: widać sprite i nazwę (wyszarzone), wymagane FP na czerwono; nie da się jej wybrać
  const knownLockRow = f => { const rr = MATS[f.id].r || 0; return `<div class="fish-row" style="opacity:.55"><div class="cell r${rr}" data-it="fishsel:${f.id}" style="cursor:not-allowed;filter:grayscale(.85)">${matIco(f.id, 48, 32)}</div><div><b class="t${rr}">${f.name}</b><br><small style="color:var(--hp)">Requires ${f.fp} FP</small>${pediaLine(f)}</div></div>`; };
  const rows = FISH.map(f => {
    if (!canFish(f)) return fishing.caught && fishing.caught[f.id] ? knownLockRow(f) : lockRow(f.fp);   // za mało FP: złowiona kiedyś → wyszarzona, nigdy → ??? (DEV: zawsze odblokowana)
    const rr = MATS[f.id].r || 0;
    // podczas łowienia ryby nie da się zmienić (brak data-fish = brak kliknięcia), dopóki gracz sam nie zatrzyma łowienia
    const lk = fishing.active && fishing.sel !== f.id;
    return `<div class="fish-row"><div class="cell r${rr}${fishing.sel === f.id ? ' sel' : ''}"${fishing.active ? '' : ` data-fish="${f.id}"`} data-it="fishsel:${f.id}"${lk ? ' style="opacity:.45;cursor:not-allowed"' : ''}>${matIco(f.id, 48, 32)}</div><div><b class="t${rr}">${f.name}</b><br><small>Requires: <b class="t2">${f.fp} FP</b></small>${pediaLine(f)}</div></div>`;
  }).join('') + FISH_LOCKED.map(lockRow).join('');
  $('body-fish-side').innerHTML = `<div class="fish-list">${rows}</div>`;
}

// boczne menu wyboru aktu (na prawo, jak wybór ryby) – tylko w Wyprawie i dopiero po pokonaniu Fire Lorda
const dpsSideOn = () => (view === 'exp' || view === 'dun') && !!curMob() && (fightOn || (view === 'exp' && !!expRes) || (view === 'dun' && dfight && !!dunRes));
// Questy: pod wyborem aktu (jeśli widoczny); panel DPS stoi w prawym dolnym rogu ekranu (CSS, position: fixed)
const sideBelow = (side, up) => { side.style.top = up && !up.hidden && getComputedStyle(up).position === 'absolute' ? (up.offsetTop + up.offsetHeight + 10) + 'px' : '10px'; };
function placeQuestSide() { const side = $('quest-side'); if (side && !side.hidden) sideBelow(side, $('act-side')); }
function renderActSide() {
  const side = $('act-side');
  if (!side) return;
  // PANEL DPS: w trakcie walki (i na ekranie wyniku, do Collect / Back) zamiast wyboru aktu; także w lochach i raidach
  { const ds = $('dps-side'); if (ds) ds.hidden = !dpsSideOn(); }
  side.hidden = !(view === 'exp' && actsOn()) || dpsSideOn() || LAY_NEW;   // układ New: akt zmienia ścieżka aktów nad kartami krain
  if (side.hidden) return;
  const cur = eact ?? 0, lock = busy || fishing.active;
  // IKONA AKTU: złota cyfra rzymska pixel art (assets/ui/act_1–3.png, wysokość 10 px ×2); zablokowany akt – ta sama cyfra, wyszarzona
  // akt dostępny, gdy odblokowana jest jego pierwsza lokacja (Akt 2 – po pokonaniu Fire Lorda, Akt 3 – po pokonaniu Abyss Lorda)
  $('body-act-side').innerHTML = `<div class="fish-list">` + ACTS.map((a, i) => { const open = UNLOCK() || ACT_START[i] <= locUnlocked, pl = ALL_LOCS[ACT_START[i] - 1], pb = pl ? pl.mobs[pl.mobs.length - 1] : null;
    return `<div class="fish-row"><div class="cell${i === cur ? ' sel' : ''}${lock || !open ? ' lock' : ''}"${lock || !open ? '' : ` data-act="${i}"`}><img class="actn${open ? '' : ' off'}" src="${ASSETS_DIR}/ui/act_${i + 1}.png" alt="${['I', 'II', 'III'][i]}" draggable="false"></div><div><b>${a.n}</b></div></div>`; }).join('') + `</div>`;   // sama nazwa aktu (bez „5 locations”)
}

// INFO PRZECIWNIKA (ℹ️): w walce pokazuje AKTUALNE statystyki wroga (klątwy: Withering, Sunder…).
// live = stan bieżącej / ostatniej walki z tym przeciwnikiem.
let live = null;
// DRZEWKO SKILLI: treeKey = zestaw widocznych nodów z ostatniej pełnej budowy planszy; treeExt = zasięg planszy (px, przy zoomie 1)
let treeKey = '', treeExt = { x: 1200, y: 400 };
// pozycja planszy przycięta tak, żeby dało się dojechać do każdego noda (zasięg rośnie z przybliżeniem)
function clampPan() {
  const mx = treeExt.x * currentZoom, my = treeExt.y * currentZoom;
  setPanX(Math.max(-mx, Math.min(mx, panX))); setPanY(Math.max(-my, Math.min(my, panY)));
}
// UPGRADE TOKEN Z WALKI: tylko WYPRAWY, od Necromancera – każdy taki przeciwnik ma 1% szansy na Upgrade Token po wygranej, ZAMIAST przedmiotu z ekwipunku.
// Lochy: bez tokena (wypadają z nich tylko special dropy). mobMats = lista do panelu ℹ️ (materiały + token tylko u przeciwników z wypraw).
const TOKEN_DROP = 0.01;
// token dopiero od Necromancera (boss Graveyard) – on i wszyscy kolejni przeciwnicy wypraw (także Akty 2 i 3); wcześniejsi (Forest, szkielety) bez tokena
const EXP_MOBS = ALL_LOCS.flatMap(l => l.mobs), TOKEN_FROM = EXP_MOBS.findIndex(x => x.n === 'Necromancer');
const tokenMob = m => { const i = EXP_MOBS.indexOf(m); return i >= 0 && i >= TOKEN_FROM; };
const mobMats = m => [...(m.mats || []), ...(tokenMob(m) ? [['upgrade_token', TOKEN_DROP]] : [])];
// LISTA DROPÓW (wyprawa): ikona skrzyni (assets/ui/tup_plunder.png) w prawym górnym rogu okna walki, w wierszu Back;
// dymek po najechaniu: materiały przeciwnika i Upgrade Token z szansami (ikona, nazwa, %)
// OSOBNE LOSOWANIA NA KAŻDY TYP ŁUPU (od 2026-11-26; dawniej jedno losowanie na walkę):
//  • ekwipunek: GEAR_CH (80%) + OCHRONA PRZED PECHEM: każda walka bez ekwipunku +GEAR_PITY (10 pkt proc.), drop ekwipunku zeruje licznik (me.gearDry);
//    przeciwnik bez materiałów (na razie Tundra → Volcano): GEAR_SOLO (90%), żeby pustych walk też było ok. 10%;
//  • materiał: jedno losowanie MAT_CH (45%), który materiał – w proporcji szans z data.js (np. Meat 20 : Wood 10);
//  • przedmioty specjalne (Upgrade Token, Light Bag, War Banner, projekt wędki): każdy własne losowanie ze swoją szansą.
// Średnio: ekwipunek ok. 82% walk (maks. 2 walki z rzędu bez), materiał 45%, walka bez niczego (poza złotem i XP) ok. 10%.
const GEAR_CH = 0.80, GEAR_PITY = 0.10, GEAR_SOLO = 0.90, MAT_CH = 0.45;
function dropPool(mob, extra = [], loot = []) {   // loot = łup bieżącej walki (wyprawa)
  const exp = view == 'exp', P = [], put = (it, crit) => { it.fresh = 1; if (exp) loot.push(it); else inv.push(it); say(`Loot: <b class="t${it.r}">${it.name}</b>`, crit); };
  if (exp && LOCS[0].mobs.includes(mob) && rodDesignInPool()) P.push({ p: ROD_DESIGN_CH, k: 'design', give: () => { fishing.rodDesignGot = true; put(makeDesign('rod'), 'crit'); } });
  if (exp && bannerDropOk(mob)) P.push({ p: BANNER.ch, k: 'banner', give: () => { me.banAct = me.banAct || [0, 0, 0]; me.banAct[bannerAct(mob)] = 1; put(makeBanner(), 'crit'); } });
  if (bagDropOk(extra)) P.push({ p: BAG.ch, k: 'bag', give: () => { me.bagGot = 1; put(makeBag(), 'crit'); } });
  const mats = (mob.mats || []), mw = mats.reduce((a, x) => a + x[1], 0);   // materiały: jedno losowanie MAT_CH, podział wg szans z data.js
  for (const [k, ch] of mobMats(mob)) if (exp || k != 'upgrade_token') P.push({ p: k == 'upgrade_token' ? ch : MAT_CH * ch / mw, grp: k == 'upgrade_token' ? '' : 'mat', k, give: () => { if (!exp) return giveMat(k); const d = MATS[k]; loot.push({ sl: d.sl, r: d.r || 0, name: d.name, mat: 1, qty: 1, val: d.val, s: {}, _mk: k }); say(`Loot: <b class="t${d.r || 0}">${d.name}</b>`); } });   // _mk: klucz materiału (po Collect → giveMat)
  const g0 = mats.length ? GEAR_CH : GEAR_SOLO;   // p0 = szansa bazowa (lista Drops), p = z ochroną przed pechem
  if (mob.drop && mob.drop.length) P.push({ p: Math.min(1, g0 + (mats.length ? GEAR_PITY * (me.gearDry || 0) : 0)), p0: g0, grp: 'gear', k: 'gear', give: () => put(mk(mob.drop, me.lvl < 10 && Math.random() < 0.10 ? 'weapon' : undefined, undefined, actOfMob(mob))) });   // poniżej 10 poziomu: +10 pkt proc. szansy, że przedmiot to broń
  return P;
}
// losowanie łupu z puli dropPool: każdy typ osobno (opis przy GEAR_CH)
function rollDrops(P) {
  for (const d of P) if (d.grp !== 'mat') { const hit = Math.random() < d.p; if (d.grp === 'gear') me.gearDry = hit ? 0 : (me.gearDry || 0) + 1; if (hit) d.give(); }
  const M = P.filter(d => d.grp === 'mat'); let roll = Math.random();
  if (M.length) { const x = M.find(d => (roll -= d.p) < 0); if (x) x.give(); }
}
const dropTip = m => { const L = mobMats(m), rd = LOCS[0].mobs.includes(m) && rodDesignInPool(), dz = rd ? makeDesign('rod') : null, bd = bannerDropOk(m), bz = bd ? makeBanner() : null;
  const pool = dropPool(m), gp = (pool.find(d => d.k == 'gear') || {}).p0, mp = k => (pool.find(d => d.k == k) || {}).p || 0;   // szanse jak w losowaniu (dropPool), ekwipunek – bazowa bez ochrony przed pechem
  // wiersze jako [rodzina, rzadkość, szansa %, html] – sortowanie: rodzinami (0 ekwipunek, 1 materiały, 2 przedmioty specjalne),
  // w rodzinie od najsłabszej rzadkości do najlepszej (najlepsza na dole), przy tej samej rzadkości – od najbardziej prawdopodobnego
  const row = (icn, cls, name, p, f = 0, r = 0) => [f, r, p, `<span class='drrow'>${icn}<span class='${cls}'>${name}</span><em>${+p.toFixed(1)}%</em></span>`];
  const rows = (gp ? [0, 1, 2, 3, 4, 5].map(r => [r, m.drop.filter(x => Math.min(5, x) === r).length / m.drop.length]).filter(([, f]) => f)   // osobny wiersz na każdą rzadkość z puli przeciwnika (Common / Uncommon / Rare …)
    .map(([r, f]) => row(`<img src="${ASSETS_DIR}/weapon/weapon_sword.png" alt="" style="display:block;image-rendering:pixelated" onerror="this.outerHTML='🗡️'">`, `t${r}`, `${RAR[r][0]} Equipment`, gp * f * 100, 0, r)) : [])   // ikona: Sword (16 px ×2)
    .concat(L.filter(([k]) => mp(k)).map(([k]) => row(matIco(k, 32, 24), `t${MATS[k].r || 0}`, MATS[k].name, mp(k) * 100, 1, MATS[k].r || 0)))
    .concat(rd ? [row(ico(dz, 32), `t${dz.r}`, dz.name, ROD_DESIGN_CH * 100, 2, dz.r)] : [])   // + projekt wędki (Forest, dopóki nie zdobyty)
    .concat(bd ? [row(ico(bz, 32), `t${bz.r}`, bz.name, BANNER.ch * 100, 2, bz.r)] : [])   // + War Banner (dopóki nie wypadł w tym akcie)
    .concat(bagDropOk() ? (bz2 => [row(ico(bz2, 32), `t${bz2.r}`, bz2.name, BAG.ch * 100, 2, bz2.r)])(makeBag()) : []);
  // drhd: pusty znacznik dymku dropów (style #tip:has(.drhd)); bez napisu DROPS, linii i rombów
  return `<span class='drhd'></span>` + (rows.length ? rows.sort((a, b) => a[0] - b[0] || a[1] - b[1] || b[2] - a[2]).map(r => r[3]).join('') : '<small>No drops</small>'); };
function renderInfo(m) {
  const r = Math.round, d = der(), s = mstats(m);
  const L = live && live.mob === m ? live : null, c = L ? L.M : s;
  const B = (l, v) => `<span>${l} <b>${v}</b></span>`;
  const ch = (base, now) => r(now);   // tylko aktualna wartość (bez dopisku z różnicą)
  // szanse na rzadkość przedmiotu z tego przeciwnika (z puli drop): np. „Common 70%, Uncommon 30%”
  const dropTxt = (m.drop && m.drop.length) ? [0, 1, 2, 3, 4].map(r => [r, m.drop.filter(x => Math.min(4, x) === r).length]).filter(([, n]) => n).map(([r, n]) => `<span class='t${r}' style='display:inline'>${RAR[r][0]} ${Math.round(n / m.drop.length * 100)}%</span>`).join(', ') : '—';
  const eCon = Math.max(1, r((s.hp / HP_MUL / ENEMY_HP - 40 - (m.sl ?? m.l) * 10) / 4));   // Vitality przeciwnika: HP bez mnożnika HP_MUL
  const hit = v => Math.max(1, r(v * (1 - armorRed(d.arm, m.l))));   // pancerz: % redukcji wg poziomu przeciwnika (maks. 50%)
  $('info').innerHTML = '<div>' + B('Strength', ch(s.str, c.str)) + B('Dexterity', r(s.dex)) + B('Vitality', eCon) +
    B('Item drop', dropTxt) + '</div><div>' +   // materiały i Upgrade Token – w liście dropów (ikona skrzyni w prawym górnym rogu okna walki)
    B('Damage', ch(s.min, c.min) + '–' + ch(s.max, c.max)) + B('Armor', ch(s.arm, c.arm)) + B('Crit chance', r(s.crit) + '%') +
    B('Hits you for', ch(hit(s.min), hit(c.min)) + '–' + ch(hit(s.max), hit(c.max))) + '</div>';
  // DYMEK „i” (wariant A – karta): grafika przeciwnika 96 px w ciemnej ramce, nazwa + poziom, pod spodem lista statystyk
  const ib = $('infobtn'); if (ib) { const R = (l, v) => `<span class='etrow'><span>${l}</span><b>${v}</b></span>`;
    ib.dataset.tip = `<span class='etpic'>${mobIco(m, 96)}</span><span class='ethead'><b>${m.n}</b>${lvlTag(m, isBoss(m))}</span>`
      + R('Damage', ch(s.min, c.min) + '–' + ch(s.max, c.max)) + R('Hits you for', ch(hit(s.min), hit(c.min)) + '–' + ch(hit(s.max), hit(c.max)))
      + R('Health', r(s.hp)) + R('Armor', ch(s.arm, c.arm)) + R('Crit chance', r(s.crit) + '%'); }
}

// SLOTY EKWIPUNKU (aktualna strona 1 / 2) + przyciski stron. Wydzielone z render(), żeby przy podniesieniu sprzętu wędkarskiego
// (przeciąganie) dało się przełączyć stronę bez przebudowy plecaka – inaczej przeciągany przedmiot zniknąłby spod kursora.
// PLACEHOLDERY PUSTYCH SLOTÓW: wyszarzona, przygaszona ikona typowego przedmiotu danego slotu (strona 1 – walka, strona 2 – łowienie)
const SLOT_PH = {
  1: { weapon: 'weapon/weapon_sword.png', helm: 'helm/helm_helmet.png', armor: 'armor/armor_chainmail.png', shield: 'shield/shield_wood.png', gloves: 'gloves/gloves_leather.png',
       ring: 'ring/ring_ring.png', ring2: 'ring/ring_ring.png', amulet: 'amulet/amulet_emerald.png', boots: 'boots/boots_leather.png', trinket: 'trinket/trinket_chalice.png' },
  2: { weapon: 'fishing_rods/rod1.png', helm: 'fishing_gear/helm_boonie.png', armor: 'fishing_gear/armor_parka.png', lantern: 'fishing_gear/lantern.png', hook: 'fishing_hook/fhook1.png',
       ring: 'fishing_gear/ring_whisker.png', ring2: 'fishing_gear/ring_whisker.png', amulet: 'fishing_gear/amulet_whisker.png', boots: 'fishing_gear/boots_wellies.png', trinket: 'fishing_gear/trinket_whisker_charm.png' }
};
const slotPh = k => { const f = (SLOT_PH[equipPage] || {})[k]; return f ? `<img class="slph" src="${ASSETS_DIR}/${f}" alt="" draggable="false" onerror="this.remove()">` : ''; };
function renderSlots() {
  const currentEq = (equipPage === 1) ? eq1 : eq2;
  const fpVal = fishPower();
  const fpTip = `<b>FP</b>Fishing power. Comes from fishing gear on page 2 and the Fishing Skill Tree. Each fish requires a minimum amount of FP to be caught.<br>Now: ${fpVal} FP`;
  // na stronie 2 (rybak) slot pod wędką to slot haczyka zamiast rękawic
  const slotNames = { hook: 'Hook', lantern: 'Lantern', ring2: 'Ring' };
  const slotHtml = (k, tall) => { const i = currentEq[k];
    return `<div class="slot${tall ? ' tall' : ''}${i ? ' r' + i.r : ''}"${i ? '' : ` title="${slotNames[k] || SL[k][1]}${equipPage === 2 ? ' (Fishing)' : ''}"`} data-t="${k}" data-slot="${k}"${i ? ` draggable="true" data-it="eq:${k}"` : ''}>${i ? slotIco(i) : slotPh(k)}</div>`; };   // przedmiot albo szary placeholder slotu
  const fpBox = `<div class="ph fpbox"><span class="lb" data-tip="${fpTip}">FP: ${fpVal}</span></div>`;
  const shieldK = equipPage === 2 ? 'lantern' : 'shield', glovesK = equipPage === 2 ? 'hook' : 'gloves';   // strona 2 (rybak): latarnia zamiast tarczy, haczyk zamiast rękawic
  if (LAY_NEW) {
    // UKŁAD NEW – OKNO POSTACI: po lewej hełm, zbroja, rękawice, buty; po prawej amulet, 2 pierścienie, talizman (kolumny od górnej do dolnej krawędzi portretu);
    // w środku bohater w pełnej postaci (32 px ×6, portret dopasowany do sylwetki), pod nim broń i tarcza obok siebie (strona 2: haczyk, latarnia, FP w rogu portretu)
    $('slots').innerHTML = `<div class="eqside eql">${['helm', 'armor', glovesK, 'boots'].map(k => slotHtml(k)).join('')}</div>`
      + `<div class="eqhero">${equipPage === 2 ? fpBox : ''}<i class="eqbase"></i>${heroIco(192)}`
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

function render() {
  const d = der(), g = gear(), r = Math.round;

  document.querySelectorAll('#nav button').forEach(btn => {
    btn.classList.toggle('on', btn.dataset.v === view);   // (zakładka Raids usunięta z gry)
    if (btn.dataset.v === 'upg') btn.classList.toggle('new', spDot && me.sp > 0);
    if (btn.dataset.v === 'abil') btn.classList.toggle('new', abTrainable());   // ABILITIES: czerwona kropka, gdy jest umiejętność do wytrenowania (znika po Train)
    if (btn.dataset.v === 'fish') btn.classList.toggle('new', fishSpDot());   // Fishing Skill Points do wydania
    btn.disabled = busy || (fishing.active && btn.dataset.v === 'exp');
  });

  ['exp', 'art', 'upg', 'abil', 'upgrade', 'dun', 'craft', 'fish', 'cook', 'set'].forEach(k => {
    const el = $('v-' + k);
    if (el) el.style.display = (k === view) ? 'block' : 'none';
  });

  const popupContainer = $('popup-container');
  let popupHtml = '';
  // ikony w popupach = ikony zakładek z menu (NAV_ICO): Artifacts – Upgrade Token, Dungeons – Spider Queen, wędka – Tackle Upgrade (rod1); 32 px, natywna skala
  const popIco = k => `<img class="popico" src="${ASSETS_DIR}/${NAV_ICO[k]}" alt="" draggable="false">`;
  if (me.lvl >= QUEST_LVL && !me.questMsgClosed) popupHtml += `<div class="popup-msg"><span class="pops">${popIco('art')}<span><b>Quests</b> and <b>Artifacts</b> unlocked!</span></span><button onclick="window.closeQuestMsg()">X</button></div>`;
  if (me.lvl >= 10 && !dunMsgClosed) popupHtml += `<div class="popup-msg"><span class="pops">${popIco('dun')}<span><b>Dungeons</b> unlocked!</span></span><button onclick="window.closeDunMsg()">X</button></div>`;
  if (showNoRodMsg) popupHtml += `<div class="popup-msg"><span class="pops">${popIco('upgrade')}<span>${hasRod() ? 'Equip a rod on equipment page 2!' : 'You do not have a fishing rod!'}</span></span><button onclick="window.closeNoRodMsg()">X</button></div>`;

  if (popupContainer.innerHTML !== popupHtml) {
    popupContainer.innerHTML = popupHtml;
  }

  renderSlots();

  renderBuffs();

  // MAKS. POZIOM 80: pasek pełny, fioletowy, napis „MAX”
  // HOLD: po wygranej pasek XP / poziom pokazują stare wartości, dopóki nie dolecą kulki XP (holdXp), potem dopiero aktualne
  let showLvl = holdXp ? holdXp.lvl : me.lvl, showXp = holdXp ? holdXp.xp : me.xp;
  // LEVEL UP z opóźnieniem 0,5 s: najpierw pasek XP dobija do pełna na starym poziomie, po chwili nowy poziom i animacja
  if (showLvl > lastLvl && !lvlGo) {
    if (!lvlWait) lvlWait = setTimeout(() => { lvlWait = null; lvlGo = true; render(); }, 500);
    showLvl = lastLvl; showXp = xpNeed(lastLvl);
  }
  lvlGo = false;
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
    const L = LAY_NEW && $('xplv') ? $('xplv') : $('lvl'); L.classList.remove('lvlpop'); void L.offsetWidth; L.classList.add('lvlpop');
    setTimeout(() => L.classList.remove('lvlpop'), 1400);
    const rc = L.getBoundingClientRect();
    // duży napis „LVL UP!” + pod nim przyrost każdej statystyki (bez Skill Point – licznik SP i tak się zmienia)
    const dl = showLvl - lastLvl;
    if (LAY_NEW) levelUpBurst(rc, dl);   // układ New: wybuch z odznaki poziomu (pierścienie, promienie, „LEVEL UP”, chipy statystyk)
    else floatText(`<span class="fx-lvl">LVL UP!</span>${['Strength', 'Dexterity', 'Vitality'].map(n => `<span class="fx-lvst">+${dl} ${n}</span>`).join('')}`, rc.left + 120, rc.top - 96, false);   // nad napisem, nie zasłania go
  }
  lastLvl = showLvl;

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
    return `<div class="sr${k ? ' at' : ''}"><span class="lb" data-tip="<b>${n}</b>${tips[n]}">${n}</span><i class="sdot"></i><b class="sv">${v}</b>${k ? `<span class="plusw" data-tip="${(ok ? `Cost: ${goldAmt(c)}` : `Missing ${goldAmt(c - G0)} (cost: ${goldAmt(c)})`).replace(/"/g, '&quot;')}"><button class="plus" data-k="${k}"${busy || !ok ? ' disabled' : ''}>+</button></span>` : ''}</div>`;
  };
  if (LAY_NEW) setHead(document.querySelector('#topbar .tbhead'), `hero/hero_${me.cls || 'warrior'}`, 3, 18);   // głowa bohatera w górnym pasku (×3)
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
      const plusB = k => { const c = cost(k), ok = G0 >= c; return `<span class="plusw" data-tip="${(ok ? `Cost: ${goldAmt(c)}` : `Missing ${goldAmt(c - G0)} (cost: ${goldAmt(c)})`).replace(/"/g, '&quot;')}"><button class="plus" data-k="${k}"${busy || !ok ? ' disabled' : ''}>+</button></span>`; };
      const ico = s => `<img class="stic" src="${ASSETS_DIR}/${s.ic.includes('/') ? s.ic : 'skills/' + s.ic}.png" alt="" draggable="false">`, tip = s => `data-tip="<b>${s.n}</b>${tips[s.n]}"`;
      const box = document.querySelector('.stnew');
      if (box) box.innerHTML = [['Attributes', ST.slice(0, 3)], ['Combat', ST.slice(3)]].map(([h, g]) => `<h6>${h}</h6>${g.map(s => `<div class="str${s.key ? ' key' : ''}">${ico(s)}<span class="stn" ${tip(s)}>${s.n}</span><b>${s.v}</b>${s.k ? plusB(s.k) : '<i class="stpl"></i>'}</div>`).join('')}`).join('');
    } else $('stats').innerHTML = '<h6 class="sth">ATTRIBUTES</h6>' + at + '<h6 class="sth">COMBAT</h6>' + cb; }
  // skill pointy nad złotem – widoczne tylko, gdy gracz ma co najmniej 1
  const spEl = $('sp');
  { const spShow = Math.max(0, me.sp - Math.max(0, me.lvl - lastLvl));   // punkty z poziomów jeszcze niepokazanych (XP leci / opóźnienie level-upu) dochodzą razem z animacją
    if (spEl) { spEl.hidden = spShow < 1; spEl.innerHTML = `<b>${spShow} ${spIco(16)}</b>`; } }   // tylko liczba + gwiazda (bez napisu)
  $('gold').innerHTML = LAY_NEW ? `<b>${goldIco(32)}<span>${holdGold ?? window.G_GLOBAL}</span></b>` : `<b>${holdGold ?? window.G_GLOBAL} ${goldIco(16)}</b>`;   // New: moneta 32 px przed liczbą (pasek plecaka)   // tylko liczba + moneta (bez napisu)   // holdGold: stara kwota, dopóki nie dolecą monety   // panel pod ekwipunkiem: ikona monety
  $('inv').innerHTML = inv.map((i, n) => `<div class="cell r${i.r || 0}${i.fresh ? ' new' : ''}${i.req && me.lvl < i.req ? ' noreq' : ''}" draggable="true" data-n="${n}" data-it="inv:${n}">${invIco(i)}${(i.qty && i.qty > 1) || (i.isScroll && i.qty > 1) ? `<span class="qty">${i.qty}</span>` : ''}${(c => c > 0 ? '<b class="upg" title="Better than equipped">▲</b>' : c < 0 ? '<b class="upg dn" title="Worse than equipped">▼</b>' : '')(cmpGear(i))}</div>`).join('');
  { const free = invFree(), cap = invCap(); if (free > 0 && free !== Infinity) $('inv').insertAdjacentHTML('beforeend', '<div class="cell em"></div>'.repeat(free));   // wolne miejsca (bez kłódek)
    const ic = $('invcap'); if (ic) { ic.textContent = cap === Infinity ? '' : `${inv.length} / ${cap}`; ic.classList.toggle('full', inv.length >= cap); }
    if (LAY_NEW) {   // TORBY: komórki dzielone po 36; widać tylko bieżącą torbę, reszta jako zakładki (kropka = nowe przedmioty w innej torbie)
      // torba zawsze pełne 4 rzędy: miejsca ponad pojemność plecaka = zablokowane (ciemne, bez akcji) – odblokowuje je np. Light Bag
      { const n = $('inv').children.length, pad = (BAG_SLOTS - n % BAG_SLOTS) % BAG_SLOTS || (n ? 0 : BAG_SLOTS); if (pad) $('inv').insertAdjacentHTML('beforeend', '<div class="cell lk"></div>'.repeat(pad)); }
      const cells = [...$('inv').children], pages = Math.max(1, Math.ceil(cells.length / BAG_SLOTS)); bagPage = Math.min(bagPage, pages - 1);
      cells.forEach((c, i) => { c.hidden = Math.floor(i / BAG_SLOTS) !== bagPage; });
      const bt = $('bagtabs'); if (bt) bt.innerHTML = pages < 2 ? '' : Array.from({ length: pages }, (_, p) => { const part = cells.slice(p * BAG_SLOTS, (p + 1) * BAG_SLOTS);
        return `<button data-bag="${p}" class="${p === bagPage ? 'on' : ''}${p !== bagPage && part.some(c => c.classList.contains('new')) ? ' nb' : ''}">Bag ${p + 1} <em>${part.filter(c => !c.classList.contains('em') && !c.classList.contains('lk')).length}/${BAG_SLOTS}</em></button>`; }).join(''); } }
  $('sellbtn').classList.toggle('on', sellMode);$('sellbtn').innerHTML = goldIco(16) + (sellMode ? ' Click an item' : ' Sell');

  if (view === 'art') renderArt();   // ARTIFACTS: ulepszenia za Upgrade Token
  const meatCount = (inv.find(x => x.mat && x.sl == 'meat') || {}).qty || 0;
  const clawCount = (inv.find(x => x.mat && x.sl === 'claw') || {}).qty || 0;
  const canCraft = meatCount >= 2 && clawCount >= 1 && window.G_GLOBAL >= 200;

  // koszt ulepszenia wędki / haczyka (materiał i ilość z upgradeCost, liczone od poziomu przedmiotu w slocie)
  const upLvl = isUpgradable(upgradeItem) ? gearLevel(upgradeItem) : 0;
  const upCost = upgradeCost(upLvl), upMat = MATS[upCost.mat], requiredFish = upCost.qty;
  const carpCount = (inv.find(x => x.mat && x.sl === upCost.mat) || {}).qty || 0;
  const canUpgradeRod = isUpgradable(upgradeItem) && carpCount >= requiredFish;

  // WYTWARZANIE – zakładki: Scrolls i Fishing Gear (Pierścień i Amulet, po 25 FP)
  // zwój: wynik + materiały + złoto (wiersz recipeRow)
  // CRAFTING – układ A: po lewej lista przepisów (zielone tło = da się zrobić, czerwone = brakuje), po prawej szczegóły wybranego
  // przepisu: duża ikona, nazwa, efekt, składniki „masz / potrzeba”, licznik ilości (− / + / Max) i przycisk Craft.
  // Ikony w natywnej skali pikseli: zwoje (24 px) ×2 / ×3, materiały, złoto i sprzęt (16 px) ×2 / ×3 / ×4.
  const fixedIco = (k, px) => ico(makeFixed(k)).replace(/width:\d+px;height:\d+px/, `width:${px}px;height:${px}px`);
  const learnedGear = GEAR_RECIPES.filter(r => knowsDesign(r.to));
  const crList = craftTab === 'gear' ? learnedGear.map(r => 'gear:' + r.to) : Object.keys(SCROLLS).map(k => 'scroll:' + k);
  if (!crList.includes(craftSel[craftTab])) craftSel[craftTab] = crList[0];
  const crInfo = id => {   // dane przepisu: ikony, nazwa, rzadkość, efekt, składniki, złoto, ile razy da się zrobić
    const [t, k] = id.split(':');
    if (t === 'scroll') { const d = SCROLLS[k], mats = d.mats.map(([m, q]) => ({ ico: matIco(m, 32, 26), it: 'mat:' + m, name: MATS[m].name, have: matQty(m), need: q }));
      return { r: 2, name: d.name, ico: px => scrollIco(k, px === 'L' ? 72 : 48), it: 'craft:scroll_' + k, eff: `Use: <b class="t1" style="display:inline">+10% ${d.stat}</b> for 30 minutes`, mats, gold: d.gold, can: canCraftScroll(k), go: `window.craftScroll('${k}')`, key: 'scroll:' + k }; }
    const r = gearRecipeOf(k);
    if (k === 'rod') return { r: ROD_TIERS[0].r, name: ROD_TIERS[0].name, ico: px => ico(makeRod()).replace(/width:\d+px;height:\d+px/, `width:${px === 'L' ? 64 : 48}px;height:${px === 'L' ? 64 : 48}px`), it: 'rod:new',
      eff: `Fishing Rod · FP <b class="t2" style="display:inline">${ROD_TIERS[0].fp}</b>`, mats: r.mats.map(([m, q]) => ({ ico: matIco(m, 32, 26), it: 'mat:' + m, name: MATS[m].name, have: matQty(m), need: q })), gold: r.gold, can: canCraftGear('rod'), go: `window.craftGear('rod')`, key: 'gear:rod' };
    const it = FIXED_ITEMS[k], slot = it.sl === 'lantern' ? 'Lantern' : (SL[it.sl] ? SL[it.sl][1] : it.sl);
    const sk = Object.keys(FISH_SETS).find(x => FISH_SETS[x].pieces.includes(k));
    const mats = [...(r.from ? [{ ico: fixedIco(r.from, 32), it: 'fixed:' + r.from, name: FIXED_ITEMS[r.from].name, have: inv.filter(x => x.fixed === r.from).length, need: 1 }] : []),
      ...r.mats.map(([m, q]) => ({ ico: matIco(m, 32, 26), it: 'mat:' + m, name: MATS[m].name, have: matQty(m), need: q }))];
    return { r: it.r, name: it.name, ico: px => fixedIco(k, px === 'L' ? 64 : 48), it: 'fixed:' + k, eff: `Fishing ${slot} · FP <b class="t2" style="display:inline">${it.fp}</b>` + (sk ? `<br><span style="color:#e69500">Set: ${FISH_SETS[sk].name}</span>` : ''),
      mats, gold: r.gold, can: canCraftGear(k), go: `window.craftGear('${k}')`, key: 'gear:' + k };
  };
  const crMax = o => Math.max(0, Math.min(...o.mats.map(m => Math.floor(m.have / m.need)), o.gold ? Math.floor(window.G_GLOBAL / o.gold) : Infinity));
  const crItem = id => { const o = crInfo(id), ok = o.can;
    return `<div class="crli ${ok ? 'ok' : 'no'}${craftSel[craftTab] === id ? ' sel' : ''}" data-crsel="${id}"><div class="cell r${o.r}" data-it="${o.it}">${o.ico('S')}</div><b class="t${o.r}">${o.name}</b></div>`; };
  let crDet = '';
  if (craftSel[craftTab]) {
    const o = crInfo(craftSel[craftTab]), mx = crMax(o), q = craftQty = Math.max(1, Math.min(craftQty, mx || 1));
    crDet = `<div class="crdet"><div class="crhd"><div class="cell r${o.r}" data-it="${o.it}">${o.ico('L')}</div><div><b class="t${o.r}" style="font-size:15px">${o.name}</b><div class="creff">${o.eff}</div></div></div>`
      + `<div class="crsec">Required</div>`
      + o.mats.map(m => `<div class="crmat" data-it="${m.it}">${m.ico}<span>${m.name}</span><em class="${m.have >= m.need * q ? 'ok' : 'no'}">${m.have} / ${m.need * q}</em></div>`).join('')
      + (o.gold ? `<div class="crmat" data-tip="<b>Gold</b>You have: ${window.G_GLOBAL}">${goldIco(32)}<span>Gold</span><em class="${window.G_GLOBAL >= o.gold * q ? 'ok' : 'no'}">${o.gold * q}</em></div>` : '')
      + `<div class="crft"><button data-crq="-1"${q <= 1 ? ' disabled' : ''}>-</button><b class="crqn">${q}</b><button data-crq="1"${q >= mx ? ' disabled' : ''}>+</button><button data-crq="max"${mx <= 1 ? ' disabled' : ''}>Max</button>`
      + `<button class="crgo" data-btn="${o.key}" onclick="window.craftMany(${q},'${o.key.split(':')[0]}','${o.key.split(':')[1]}')"${o.can && !busy ? '' : ' disabled'}>Craft</button></div></div>`;
  } else crDet = `<div class="crdet"><small style="color:var(--mut)">No crafting designs learned yet. Find Crafting Designs while fishing or fighting in the Forest.</small></div>`;
  const craftSt = (($('body-craft') || document).querySelector('.crlist') || {}).scrollTop || 0;   // pozycja przewinięcia listy Crafting
  $('body-craft').innerHTML = `<div class="crwrap"><div><div class="ctabs"><button data-ctab="scrolls" class="${craftTab === 'scrolls' ? 'on' : ''}">Scrolls</button><button data-ctab="gear" class="${craftTab === 'gear' ? 'on' : ''}">Fishing Gear</button></div>`
    + `<div class="crlist rlist">${crList.map(crItem).join('')}</div></div>${crDet}</div>`;
  { const nl = $('body-craft').querySelector('.crlist'); if (nl) nl.scrollTop = craftSt; }
  renderCook(); updateCookBar();

  const rodMax = isUpgradable(upgradeItem) && upLvl >= gearMaxLevel(upgradeItem);   // mityczny = koniec ulepszania
  const prev = isUpgradable(upgradeItem) && !rodMax ? previewGear(upgradeItem) : null;
  // TACKLE UPGRADE podczas łowienia: wędka łowi (nie da się jej zdjąć ani włożyć do slotu ulepszania) – komunikat wyjaśnia dlaczego
  const fishingNote = fishing.active ? `
      <div style="width:100%;padding:6px 8px;border:1px solid var(--ac);border-radius:8px;background:color-mix(in srgb,var(--ac) 12%,var(--card));text-align:center">
        <b style="color:var(--ac)">Currently fishing...</b><br><small style="color:var(--mut)">Stop fishing to upgrade your rod.</small>
      </div>` : '';
  $('body-upgrade').innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;gap:12px;width:100%">
      <div style="display:flex;align-items:flex-start;justify-content:center;gap:12px">
        <div style="display:flex;flex-direction:column;align-items:center;gap:4px">
          <div class="slot upgrade-drop-slot${upgradeItem ? ' r' + upgradeItem.r : ''}" data-upgrade-slot="1" ${upgradeItem ? 'data-it="upgrade" draggable="true"' : ''} style="width:64px;height:64px;display:flex;align-items:center;justify-content:center;cursor:pointer;position:relative" ${upgradeItem ? `onclick="window.removeUpgradeItem()"` : 'title="Drag a rod or hook here"'}>
            ${upgradeItem ? ico(upgradeItem) : uiIco('ui_plus', '➕')}
          </div>
          <small style="color:var(--mut)">Current</small>
        </div>
        <div style="height:64px;display:flex;align-items:center">${uiIco('ui_arrow', '➡️')}</div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:4px">
          <div class="slot${prev ? ' r' + prev.r : ''}" ${prev ? 'data-it="upgprev"' : ''} style="width:64px;height:64px;display:flex;align-items:center;justify-content:center;cursor:default">
            ${prev ? ico(prev) : rodMax ? '' : uiIco('ui_question', '❔', 32, 'opacity:.4')}
          </div>
          <small style="color:var(--mut)">Upgraded</small>
        </div>
      </div>${fishingNote}
      ${upgradeItem && rodMax ? `
        <div style="width:100%;margin-top:4px;padding-top:8px;border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:6px">
          <div class="t5" style="text-align:center;font-weight:700">Max level</div>
          <button disabled style="width:100%">Upgrade</button>
        </div>
      ` : upgradeItem ? `
        <div style="width:100%;margin-top:4px;padding-top:8px;border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:6px">
          <div style="display:flex;align-items:center;gap:4px;${carpCount < requiredFish ? 'color:#e53935' : ''}">${matIco(upCost.mat, 26, 26)}<span>${upMat.name} ${carpCount} / ${requiredFish}</span></div>
          <button onclick="window.upgradeGear()"${!canUpgradeRod || busy ? ' disabled' : ''} style="width:100%">Upgrade</button>
        </div>
      ` : ''}
    </div>`;

  // SPECIAL DROPS: klikany przycisk w prawym górnym rogu panelu łowienia (przy zaznaczonej rybie, która ma specjalne dropy).
  // Kliknięcie otwiera/zamyka okienko z listą dodatkowych łupów z tej ryby (jak z regionu) i szansą w %; okienko zamyka też "X".
  // Drop jest ukryty ("???"), dopóki gracz go nie wyłowi. Najechanie na pozycję: wyłowiony → pełny opis przedmiotu, ukryty → "???".
  // za mało FP na zaznaczoną rybę (np. zdjęty sprzęt) → zaznaczenie przeskakuje na najlepszą rybę, którą nadal można łowić
  // (tylko gdy nie trwa łowienie; łowienie i tak zatrzyma się przy następnym braniu). Brak żadnej dostępnej – zaznaczenie zostaje.
  if (!fishing.active) {
    const cur = FISH.find(x => x.id === fishing.sel), best = [...FISH].reverse().find(canFish);
    if (cur && !canFish(cur) && best && best.id !== cur.id) { fishing.sel = best.id; sdOpen = false; }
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
  const sdTab = !fishTabsOn() ? '' : `<div style="position:absolute;top:6px;right:8px;display:flex;gap:6px">${ftOpen ? `<button onclick="window.toggleFishTree(false)" style="height:40px;padding:0 14px;font-weight:800;font-size:14px;border-radius:8px;background:var(--ac);color:var(--on-ac);border:1px solid var(--ac);box-shadow:0 2px 8px color-mix(in srgb,var(--ac) 45%,transparent)">Back to fishing</button>` : ''}${tabBtn(fbOpen, 'Fishing Bonuses', 'window.toggleFishBonuses()', uiIco('ui_info', 'ℹ️', 32))}${tabBtn(ftOpen, 'Fishing Skill Tree', 'window.toggleFishTree()', uiIco('ui_skills', '⭐', 32), fishSpDot())}</div>`;   // zakładka Special drops usunięta – dropy są na stałe pod rybą (sdCells)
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
  fishLive.style.display = ftOpen ? 'none' : 'flex';   // w zakładce Skill tree chowamy rybę i pasek (łowienie trwa dalej w tle)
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

  const isBought = upgTree.centerHp > 0;
  // elementy dymka skilli (kolory jak w WoW: złoty opis, biały nagłówek "Next rank:", zielony koszt)
  const skTitle = t => `<b style='font-size:23px;margin-bottom:2px'>${t}</b>`;
  const skRank = t => `<div style='color:#a39880;font-size:15px;margin-bottom:6px'>${t}</div>`;
  const skDesc = t => `<div style='color:#ffd100'>${t}</div>`;
  const skNext = t => `<div style='margin-top:12px;font-weight:700;color:#fff'>Next rank:</div><div style='color:#ffd100'>${t}</div>`;
  const skCost = `<div style='margin-top:12px;color:#3fdc3f'>Cost: ${SKILL_COST} ${spIco(16)} skill point</div>`;
  const T = upgTree.nodes, X = 1400, Y = 400,   // X = połowa szerokości planszy (2800 px – miejsce na 3 dodatkowe małe nody w ścieżkach)
  P0 = { center: { x: 0, y: 0 } };
  // tylko gałąź Twojej klasy, przestawiona poziomo w prawo (upgPos); kopie nodów z nowymi x / y
  const shown = UPG.filter(n => upgBranch(n) === (me.cls || 'warrior')).map(n => Object.assign({}, n, upgPos(n)));
  shown.forEach(n => P0[n.id] = n);   // całe drzewko widoczne od początku (dawniej ścieżki odkrywały się dopiero po kupieniu Shatter / Determination – pole vis zostaje w data.js, ale nie jest już używane)
  const corners = [];   // (dawniej zablokowany róg – przy jednej gałęzi niepotrzebny)   // zablokowany róg (lewa góra); prawy dół i lewy dół zajęły nowe odnogi
  const lockTip = '<b>Locked</b><br>Coming in future updates';
  // node jest dostępny dopiero po kupieniu poprzedniego (req), przy wystarczającej ilości złota
  const nst = n => isMaxed(n.id) ? 'bought' : (n.ph || !reqOk(n) || me.sp < SKILL_COST || busy) ? (T[n.id] ? 'bought' : 'disabled') : 'avail';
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
  const lines = corners.map(([x, y]) => ln(P0.center, { x, y }, 'off')).join('') +
    shown.map(n => [n.from].concat(n.fromX || []).map(f => ln(P0[f], n, T[n.id] && isMaxed(f) ? 'on' : 'off') + (n.id === 'ag' ? tentacle(P0[f], n, !!T[n.id]) : n.id === 'dj' ? bloodVein(P0[f], n, !!T[n.id]) : n.id === 'lj' ? laser(P0[f], n, !!T[n.id], f) : '')).join('')).join('');
  // dymek: przy nodach z rangami – ranga, obecny efekt i efekt następnej rangi; wymagania mówią o wymaksowaniu poprzedniego
  // DYMEK SKILLA w stylu WoW: większa nazwa, szara ranga, opis działania na złoto,
  // wyraźnie oddzielona sekcja "Next rank:", koszt na zielono (tylko gdy można jeszcze dokupić)
  const tipOf = n => {
    // łącznik między ścieżkami (placeholder): „Locked” + wymaganie – oba sąsiednie skille wymaksowane
    if (n.ph) return n.reqN === 2 && n.reqAny ? lockTip + `<br><br>Requires: ${n.reqAny.map(id => (P0[id] || {}).n).join(' and ')} (max rank)` : lockTip;
    const r = rankOf(n.id), mx = n.max || 1, big = n.k === 'b';
    // etykieta w prawym górnym rogu dymka: "Debuff" (fioletowa – Sunder, Withering, Curse of the Void) albo "Buff" (zielona – Terror)
    const lab = n.debuff ? ['Debuff', '#c58bff'] : n.buff ? ['Buff', '#5fcf70'] : null;
    const tag = lab ? `<span style='position:absolute;top:12px;right:14px;font-size:14px;font-weight:700;color:${lab[1]}'>${lab[0]}</span>` : '';
    let t = tag + (lab ? `<b style='font-size:23px;margin-bottom:2px;padding-right:72px'>${n.n}</b>` : skTitle(n.n)) + (big ? skRank(`Rank ${r}/${mx}`) : '');
    t += skDesc(descAt(n, Math.max(1, r)));
    if (r && r < mx && typeof n.d === 'function') t += skNext(descAt(n, r + 1));
    return isMaxed(n.id) ? t : t + skCost;   // bez dopisków "Requires ..." – wymagania widać po zablokowanym nodzie
  };
  const nodes = shown.map(n => {
    const st = nst(n);
    // licznik rang (np. 1/3, 1/1) w prawym dolnym rogu każdego dużego noda: ciemne tło, wyraźna obwódka;
    // złoty = wymaksowany, biały = częściowo kupiony, szary = nic nie kupione
    const rk = rankOf(n.id), mx = n.max || 1, bcol = rk >= mx ? '#f2c200' : rk ? '#ffffff' : '#a39880';
    const badge = n.k === 'b' && !n.ph ? `<div class="rkb" style="position:absolute;right:-9px;bottom:-9px;min-width:26px;padding:1px 4px;border-radius:7px;background:#120d08;border:1.5px solid ${bcol};color:${bcol};font-size:14px;font-weight:800;line-height:14px;text-align:center;box-shadow:0 0 4px #000;z-index:1">${rk}/${mx}</div>` : '';
    return `<div class="upg-node${n.k == 's' ? ' small' : ''} ${st}" data-id="${n.id}" style="left:${X + n.x}px;top:${Y + n.y}px" data-tip="${tipOf(n)}"${st == 'avail' ? ` onclick="window.buyNode('${n.id}')"` : ''}><span class="ic">${n.ph ? '' : n.ic}</span>${badge}</div>`;
  }).join('') + corners.map(([x, y]) => `<div class="upg-node disabled" style="left:${X + x}px;top:${Y + y}px" data-tip="${lockTip}"><span class="ic"></span></div>`).join('');
  const centerState = isBought ? 'bought' : (me.sp < SKILL_COST || busy ? 'disabled' : 'avail');
  const centerTip = skTitle('Fortitude') + skRank(`Rank ${isBought ? 1 : 0}/1`) + skDesc('Maximum health +5%.') + (isBought ? '' : skCost);

  // przycisk resetu skilli: aktywny tylko, gdy coś jest kupione (i nie trwa walka)
  const rb = $('skillreset'), refund = skillRefund();
  if (rb) {
    rb.disabled = busy || refund === 0;
    // dymek w stylu opisów przedmiotów (obsługiwany przez wspólny system data-tip, działa też na wyłączonym przycisku)
    $('skillresetw').dataset.tip = `<b>Reset skills</b>Refunds all purchased skills, including "Fortitude".<br>Refund: ${refund} skill point${refund === 1 ? '' : 's'}` + (busy ? '<br>Unavailable during combat' : refund ? '' : '<br>No skills purchased');
  }

  // ikona środkowego skilla (piorun) z assets/skills – SKILL_ICON_CENTER z data.js (gdy brak pliku: ⚡)
  // zasięg przeciągania planszy = rozmiar widocznego drzewka (+ zapas) – przeliczany z przybliżeniem przy każdym ruchu
  treeExt = { x: Math.max(300, ...shown.map(n => Math.abs(n.x))) + 120, y: Math.max(200, ...shown.map(n => Math.abs(n.y))) + 120 };
  const key = shown.map(n => n.id).join(',');
  const tcOld = $('treeContent');
  if (tcOld && key === treeKey) {
    // AKTUALIZACJA W MIEJSCU: zmieniamy tylko stan nodów, dymki, liczniki rang i linie – obrazki ikon zostają nietknięte
    $('treeLines').innerHTML = lines;
    shown.forEach(n => {
      const el = tcOld.querySelector(`[data-id="${n.id}"]`); if (!el) return;
      const st = nst(n);
      el.className = `upg-node${n.k == 's' ? ' small' : ''} ${st}`;
      el.dataset.tip = tipOf(n);
      el.removeAttribute('onclick'); el.onclick = st == 'avail' ? () => window.buyNode(n.id) : null;
      const b = el.querySelector('.rkb');
      if (b) { const rk = rankOf(n.id), mx = n.max || 1, c = rk >= mx ? '#f2c200' : rk ? '#ffffff' : '#a39880'; b.textContent = `${rk}/${mx}`; b.style.borderColor = c; b.style.color = c; }
    });
    const ce = tcOld.querySelector('[data-id="center"]');
    if (ce) {
      ce.className = `upg-node center-node ${centerState}`; ce.dataset.tip = centerTip;
      ce.removeAttribute('onclick'); ce.onclick = centerState == 'avail' ? () => window.buyUpg('centerHp') : null;
      const ub0 = ce.querySelector('.upg-badge'); if (ub0) ub0.style.display = isBought ? 'none' : '';
    }
    tcOld.style.transform = `translate(${panX}px,${panY}px) scale(${currentZoom})`;
  } else {
  treeKey = key;
  $('body-upg').innerHTML = `<div class="upg-tree-container" id="treeContainer"><div class="upg-tree-content" id="treeContent" style="left:50%;top:50%;width:2800px;height:800px;margin:-400px 0 0 -1400px;transform:translate(${panX}px,${panY}px) scale(${currentZoom})"><svg class="upg-svg-lines" id="treeLines" viewBox="0 0 2800 800">${lines}</svg><div class="upg-node center-node ${centerState}" data-id="center" style="top:50%;left:50%" data-tip="${centerTip}"${centerState == 'avail' ? ` onclick="window.buyUpg('centerHp')"` : ''}><span class="ic">${SKILL_ICON_CENTER}</span><div class="upg-badge"${isBought ? ' style="display:none"' : ''}>1</div></div>${nodes}</div></div>`;
  }

  const container = $('treeContainer');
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
      const z0 = currentZoom;
      setCurrentZoom(e.deltaY < 0 ? Math.min(2.5, currentZoom + 0.15) : Math.max(0.5, currentZoom - 0.15));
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
    ) : LAY_NEW ? mobPick(back) : back('eback', `${ALL_LOCS[eloc].e} ${ALL_LOCS[eloc].n}`) + `<div class="tiles mobt">` + ALL_LOCS[eloc].mobs.map((m, i) => `<button class="tile${i == esel ? ' sel' : ''}${i == ALL_LOCS[eloc].mobs.length - 1 ? ' boss' : ''}${mobOpen(eloc, i) ? '' : ' mlock'}" data-a="esel" data-i="${i}"${busy || fishing.active || !mobOpen(eloc, i) ? ' disabled' : ''}>${lvlTag(m, i == ALL_LOCS[eloc].mobs.length - 1)}${winTag(m)}${mobBTag(m)}${mobIco(m, 64)}<b>${m.n}</b><small>+${mobXp(m)} XP</small></button>`).join('') + `</div>`;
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
      // LEWO: dropy oglądanego przeciwnika (dview), PRAWO: kolumna przeciwników (każdego można kliknąć, żeby zobaczyć dropy;
      // walczyć można tylko z kolejnym niepokonanym = dprog, dalsi zablokowani do czasu pokonania poprzedniego)
      + (dfight ? `<div id="dunfight-slot"></div>` : `<div class="dunwrap"><div class="dunmobs">` + D.mobs.map((m, i) => {
        const dP = dunProg(), cd = i <= dP ? dunCd(i) : 0, st = i > dP ? 'lock' : cd ? 'cool' : 'open', on = i === Math.min(dview, N - 1);
        // bez XP i bez kłódki: zablokowani są tylko wyszarzeni; pod nazwą jedynie licznik przerwy; ostatni przeciwnik bez czerwonej obwódki
        const sub = st === 'cool' ? `<small class="dcd" data-cd="${i}">${fmtCd(cd)}</small>` : '';
        return `<button class="tile dmob${on ? ' sel' : ''}${st === 'lock' ? ' dlock' : ''}${st === 'cool' ? ' dcool' : ''}" data-a="dsel" data-i="${i}"${busy ? ' disabled' : ''}>${lvlTag(m, false)}${winTag(m)}${mobIco(m, 64)}<b>${m.n}</b>${sub}</button>`;
      }).join('') + `</div><div class="dundrops">${dunDrops(D.mobs[Math.min(dview, N - 1)], Math.min(dview, N - 1))}${loreHtml(Math.min(dview, N - 1))}${dunFightBtn(Math.min(dview, N - 1))}</div></div>`);
  // okno walki: w trybie walki lochu przeniesione DO karty lochu (zamiast listy przeciwników), w pozostałych przypadkach na swoim miejscu nad plecakiem
  if (view == 'dun' && dloc != null && dfight && $('dunfight-slot')) $('dunfight-slot').appendChild(FIGHTBOX);
  else if (LAY_NEW) { if (FIGHTBOX.parentNode !== $('mcol')) $('mcol').insertBefore(FIGHTBOX, $('xpdock')); }   // walka nad paskiem XP   // układ New: plecak jest w prawej kolumnie – walka zostaje w środku
  else if (FIGHTBOX.parentNode !== $('invcard').parentNode || FIGHTBOX.nextElementSibling !== $('invcard')) $('invcard').before(FIGHTBOX);

  const m = curMob(); FIGHTBOX.hidden = !m || (view == 'dun' && !dfight);   // loch: okno walki tylko po kliknięciu Fight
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
    ? expRes.loot.map((i, n) => `<div class="cell r${i.r || 0}" data-it="loot:${n}">${invIco(i)}${i.qty > 1 ? `<span class="qty">${i.qty}</span>` : ''}</div>`).join('')
    : expRes.had ? '' : `<small>No loot</small>`}</div>`
    + `<div class="lr">${expRes.xp ? `<span class="x"><img src="${ASSETS_DIR}/ui/ui_xp.png" alt="" draggable="false"><b>+${expRes.xp}</b></span>` : ''}<span class="g"><img src="${ASSETS_DIR}/ui/ui_coin.png" alt="" draggable="false"><b>+${expRes.gold}</b></span></div>`;
  else if (!$('loot').hidden) $('loot').innerHTML = (expRes.loot.length
    ? expRes.loot.map((i, n) => `<div class="cell r${i.r || 0}" data-it="loot:${n}">${invIco(i)}${i.qty > 1 ? `<span class="qty">${i.qty}</span>` : ''}</div>`).join('')   // tylko podgląd (dymek, Shift = porównanie) – bez zakładania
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
    if (lastMob !== m && !busy) live = null;   // inny przeciwnik → panel znów pokazuje statystyki bazowe
    renderInfo(m);
    // przycisk „Show battle log” (absolutnie pod przeciwnikiem) zjeżdża pod panel ℹ️, gdy ten jest otwarty
    { const lw = $('logwrap'); if (lw && lw.parentElement !== FIGHTBOX) FIGHTBOX.appendChild(lw); }
    { let db = $('dropbtn'); if (!db) { db = document.createElement('div'); db.id = 'dropbtn'; db.innerHTML = `<img src="${ASSETS_DIR}/ui/tup_plunder.png" alt="" draggable="false" onerror="this.outerHTML='🎁'">`; }
      if (db.parentElement !== FIGHTBOX) FIGHTBOX.appendChild(db); db.hidden = view !== 'exp'; db.dataset.tip = dropTip(m); }
    // STATYSTYKI PRZECIWNIKA: ikona „i” (assets/ui/ui_info.png, jak w Fishing) na lewo od listy dropów – po najechaniu dymek z grafiką i statystykami
    { let ib = $('infobtn'); if (!ib) { ib = document.createElement('div'); ib.id = 'infobtn'; ib.innerHTML = uiIco('ui_info', 'ℹ️', 32); }
      if (ib.parentElement !== FIGHTBOX) FIGHTBOX.appendChild(ib); ib.classList.toggle('solo', view !== 'exp'); renderInfo(m); }   // dymek ze statystykami (bez rozwijanego panelu)   // LISTA DROPÓW – tylko wyprawa (lochy mają własny panel dropów)   // DPS meter (ramka ze smokami) w prawym górnym rogu okna walki – stała pozycja, niezależna od paska i panelu ℹ️
    if (lastMob !== m && !busy) { setLastMob(m); setShowInfo(false); renderDebuffs({}); (dpsHist = [], heroBackT = 0, setDps({}, 0)); const h0 = frailHp(s.hp);
      // Elemental Barrier widoczna już przed walką: niebieska końcówka paska i HP + tarcza / maks. HP (bez ikony buffa)
      const sh0 = Math.round(d.hp * (ub().barrier || 0) / 100), tot = d.hp + sh0;
      { const u0 = ub(), N = u0.elemMaster ? 4 : 5, pv = {};   // podgląd przed walką: ikony energii z ich stosami startowymi (wszystkie 1)
        if (u0.bolt) pv.bolt = { st: 1, tip: `Stacks: 1/${N}<br>At ${N} stacks a lightning bolt strikes your enemy` };
        if (u0.fire) pv.fire = { st: 1, tip: `Stacks: 1/${N}<br>At ${N} stacks they detonate for ${+u0.fire.toFixed(2)}% of the enemy maximum health` };
        if (u0.water) pv.water = { st: 1, tip: `Stacks: 1/${N}<br>At ${N} stacks you heal for ${+u0.water.toFixed(2)}% of your maximum health` };
        renderPBuffs(pv); }
      $('hp1').style.width = d.hp / tot * 100 + '%'; $('sh1').style.left = d.hp / tot * 100 + '%'; $('sh1').style.width = sh0 / tot * 100 + '%';
      $('hp2').style.width = (h0 / Math.round(s.hp) * 100) + '%'; $('ht1').textContent = tot + '/' + d.hp; $('ht2').textContent = h0 + '/' + Math.round(s.hp); hpPct(1, d.hp, d.hp); hpPct(2, h0, Math.round(s.hp)); setRage(0); }
  }
  { const dcd = view == 'dun' && m && dsel >= 0 ? dunCd(dsel) : 0;   // loch: przerwa po wygranej → przycisk z licznikiem
    const done = expRes && !fightOn;   // wyprawa po walce: Collect (wygrana) / Back (przegrana)
    $('go').disabled = done ? busy : fightOn ? skipFight : (busy || fishing.active || dcd > 0);
    $('go').textContent = done ? (expRes.win ? 'Collect' : 'Back') : fightOn ? 'Auto' : dcd > 0 ? `Next fight in ${fmtCd(dcd)}` : 'Auto';
    $('go').dataset.st = !done && !fightOn && !(dcd > 0) ? 'start' : '';   // start = przed walką (atak / umiejętność zaczyna walkę ręcznie, Auto – automatycznie)
    $('go').style.visibility = !done && !fightOn && !m ? 'hidden' : '';   // bez wybranego przeciwnika – brak przycisku (miejsce zostaje)
    // BATTLE SERIES: przyciski 2x / 3x / 4x obok Auto (tylko wyprawa, po kupnie ulepszenia; w trakcie serii – postęp „Fight 2/3”)
    { let sr = $('series'); if (!sr) { sr = document.createElement('div'); sr.id = 'series'; $('go').insertAdjacentElement('afterend', sr); }
      const show = view == 'exp' && seriesMax() > 1 && m && !done;
      sr.hidden = !show;
      if (show) sr.innerHTML = fightOn && seriesTot > 1 ? `<span class="serp">Fight ${seriesRun}/${seriesTot}</span>`
        : Array.from({ length: seriesMax() - 1 }, (_, i) => i + 2).map(n => `<button data-ser="${n}" class="${seriesN() === n ? 'on' : ''}"${busy ? ' disabled' : ''} data-tip="<b>Battle Series</b>Auto fights ${n} times in a row. Loot and rewards are collected together at the end. The series stops if you lose.">${n}x</button>`).join(''); }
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
// slotFits – czy przedmiot pasuje do slotu (pierścień także do ring2); ringSlot – kliknięty pierścień idzie do pierwszego wolnego slotu, gdy oba zajęte – podmienia pierwszy
const slotFits = (i, s) => !!i && (s === i.sl || (i.sl === 'ring' && s === 'ring2'));
const ringSlot = e => !e.ring ? 'ring' : !e.ring2 ? 'ring2' : 'ring';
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
  if (i.isBag) {   // Light Bag: +5 miejsc w plecaku, zużywa przedmiot
    inv.splice(n, 1); me.invCap = (me.invCap || INV_START) + BAG.slots; me.bagUsed = 1;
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
    say(`Learned: <b class="t${designItem(i.kind).r}">${designItem(i.kind).name}</b> – now craftable in Crafting → Fishing Gear!`, 'crit');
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
  if (rc) holdGold = holdGold ?? window.G_GLOBAL;   // panel Gold czeka, aż monety dolecą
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

function buy(k) {
  const c = cost(k); if (busy || window.G_GLOBAL < c) return;
  window.G_GLOBAL -= c; up[k]++; me[k]++; render();
}

function say(t, c) {
  if (sayMute) return;   // postęp offline: bez setek wpisów w logu (podsumowanie pokazuje okno While you were away)
  const p = document.createElement('p'); p.className = c || ''; p.innerHTML = t;
  $('log').appendChild(p);$('log').scrollTop = 1e9;
}

// ===== RDZEŃ WALKI =====
// Jedna logika walki dla prawdziwej walki i dla symulacji (szansa wygranej w DEV). Generator: `yield ms` = pauza animacji.
// io.sim = true → bez ekranu, logu i animacji, przeciwnik zawsze z prawdziwym HP; wynik w io.res = { ph, mh, rounds }.
const sayOut = (t, c) => say(t, c), rPBOut = b => renderPBuffs(b), rDBOut = d => renderDebuffs(d);
function* fightGen(mob, io) {
    const UI = !io.sim, p = der(io.over), M = mstats(mob, io.sim), fp = UI ? $('fp') : null, fm = UI ? $('fm') : null;
    const say = UI ? sayOut : () => {}, renderPBuffs = UI ? rPBOut : () => {}, renderDebuffs = UI ? rDBOut : () => {};   // symulacja: bez ekranu i logu
    p.lvl = me.lvl; M.lvl = mob.l;   // poziomy do wzoru pancerza (redukcja liczona od poziomu atakującego)
    // kto zaczyna: zawsze Ty (walkę rozpoczyna Twój atak / umiejętność)
    let turn = 0;
    let ph = p.hp, mh = frailHp(M.hp), rounds = 0, phMin = ph;   // Curse of Frailty: wróg zaczyna z obniżonym HP (maks. HP bez zmian)
    // ELEMENTAL BARRIER: tarcza = % maks. HP (3.33% za rangę); obrażenia od wroga najpierw zdejmują tarczę, potem zdrowie
    let sh = Math.round(p.hp * (ub().barrier || 0) / 100);
    const barTot = p.hp + sh;   // skala paska HP gracza na całą walkę: maks. HP + tarcza ze startu (tarcza = dodatkowe zdrowie)
    if (UI) live = { mob, M, hp: mh };   // panel ℹ️ czyta stąd aktualne statystyki wroga
    // pasek HP gracza: stała skala = maks. HP + tarcza ze startu – tarcza działa jak dodatkowe zdrowie (niebieska końcówka skraca się jak HP);
    // napis = HP + tarcza / maks. HP (np. 1100/1000)
    const upd = !UI ? () => {} : () => { if (live) { live.hp = Math.max(0, mh); renderInfo(mob); } { const hw = Math.max(0, ph) / barTot * 100; $('hp1').style.width = hw + '%'; $('sh1').style.left = hw + '%'; $('sh1').style.width = sh / barTot * 100 + '%'; } $('hp2').style.width = Math.max(0, mh / M.hp * 100) + '%'; $('ht1').textContent = Math.max(0, Math.round(ph + sh)) + '/' + p.hp; $('ht2').textContent = Math.max(0, Math.round(mh)) + '/' + Math.round(M.hp); hpPct(1, ph, p.hp); hpPct(2, mh, M.hp); };
    let rageBar = 0; if (UI) setRage(0);   // RAGE: nowa walka = pusty pasek
    const abCd = {}; io.cd = abCd;   // ABILITIES: odnowienia w tej walce (tury)
    // DPS METER: rejestr obrażeń zadanych wrogowi wg źródła (bez nadwyżki ponad pozostałe HP) i licznik Twoich tur
    const dmgBy = {}; let pTurns = 0;
    const dr = (src, v) => { dmgBy[src] = (dmgBy[src] || 0) + Math.max(0, v); if (UI) { setDps(dmgBy, pTurns); if (v > 0) questEv('dmg', v); } return v; };   // QUEST „Deal N damage”: wszystko, co liczy damage meter (ciosy, krwawienie, ogień, pioruny)   // DPS METER: pełne obrażenia ciosu (także nadwyżka ponad HP wroga – np. krytyk Ultimate kończący walkę liczy się w całości, jak liczba nad wrogiem)
    if (UI) (dpsHist = [], heroBackT = 0, setDps({}, 0));
    const abReady = {}; io.ready = abReady; let furyT = 0, stunT = 0, rendT = 0, rendD = 0, markD = 0, cripT = 0, cripP = 0;   // markD: Mark of Death (% do następnego ciosu), cripT/cripP: Crippling Strike (tury wroga, % mniej obrażeń)   // stunT: Earthshaker (tury wroga do pominięcia); rendT/rendD: Skullsplitter (tury krwawienia, obrażenia na turę)   // abReady.crit = Revenge (tura po krytyku wroga), abReady.exec = Decapitate (wróg < 20% HP); furyT = tury Battle Fury
    const abOk = id => { const a = abEff(id); return !!a && rageBar >= a.cost && !abCd[id] && (!a.need || !!abReady[a.need]); };
    // BATTLE PLAN (Skip): pierwsza umiejętność z planu, która jest gotowa i spełnia warunki; noFree = Battle Fury już użyty w tej turze
    // Save Rage: dopóki Ultimate nieużyty (i jego warunek „Enemy HP ≥” jeszcze możliwy), inne umiejętności z kosztem nie schodzą poniżej kosztu Ultimate
    const planPick = noFree => {
      const pl = planGet(), eh = mh / M.hp * 100, myh = ph / p.hp * 100;
      const us = pl.find(s => ABILS[s.id].ult), ds = pl.find(s => s.id === 'decap');
      // Save Rage: dopóki Ultimate nieużyty (i jego „Enemy HP ≥ 50%” jeszcze możliwe), inne umiejętności z kosztem nie schodzą poniżej kosztu Ultimate
      const saving = us && us.save && !us.off && abCd[us.id] !== Infinity && !(us.when === 'ehp' && eh < 50) ? abEff(us.id).cost : 0;
      const decapCost = ds && !ds.off ? abEff('decap').cost : 0, cta = pl.some(x => x.id === 'fury' && !x.off);   // Call to Arms wyłączony w planie → nie ma na co czekać
      for (const s of pl) {
        if (s.off || !abOk(s.id)) continue;
        const a = abEff(s.id), o = planOpts(s.id);
        if (noFree && a.free) continue;
        if (o.when && s.when === 'ehp' && eh < 50) continue;
        if (o.when && s.when === 'cta' && o.cta && cta && !(furyT > 0)) continue;
        if (o.wait && s.wait && cta && !(furyT > 0)) continue;
        if (o.keep && s.keep && decapCost && eh <= PLAN_KEEP_HP && rageBar - a.cost < decapCost) continue;
        if (o.hp && s.hp && myh > s.hp) continue;
        if (saving && !a.ult && a.cost > 0 && rageBar - a.cost < saving) continue;
        return s.id;
      }
      return 'atk';
    };
    // BATTLE FURY: furyP = % obrażeń (wg poziomu), furyDex = % wyższej Dexterity (Battlecry) – szansa na krytyk przeliczona od podniesionej Dexterity
    let furyP = 0, furyDex = 0; const critRaw0 = p.critRaw;
    let furyKey = 'fury'; const furyK = () => furyKey;   // ikona buffa: morphy Battle Fury mają własną nazwę w dymku (Battlecry / Rally)
    const furyTip = () => `Damage +${furyP}%${furyDex ? `<br>Dexterity +${furyDex}%` : ''}<br>Attacks generate +2 Rage<br>Turns left: ${furyT}`;
    // crit z Dexterity: r = 100·D / (D + X) → przy D × f: r' = 100·f / (f + 100/r − 1)
    const furyCrit = on => { p.critRaw = on && furyDex && critRaw0 > 0 ? 100 * (1 + furyDex / 100) / (1 + furyDex / 100 + 100 / critRaw0 - 1) : critRaw0; updCrit(); };
    upd(); say(`Fight against: ${mob.e} ${mob.n}!`);
    // KLĄTWY (Curses): stan na czas tej jednej walki
    const U = ub(), baseArm = M.arm;
    let sunder = 0, bleed = 0, bleedT = 0, doomSaid = false, firstHit = true, fCrits = 0;   // firstHit – Determination; fCrits – krytyki w tej walce (quest crit3)
    let warcry = U.warcry ? 4 : 0, endured = false;   // War Cry: 4 pierwsze ataki (+15% obrażeń); Endure: raz na walkę
    p.critBonus = U.critBonus || 0;   // Bloodlust: krytyk +10% / 20% / 30% obrażeń
    // SUNDER: zmniejszenie pancerza na cios i limit (w %), liczba stosów = limit / zmniejszenie na cios
    const sPer = U.sunder ? 2 * U.sunder - 1 : 0, sCap = sPer ? 3 * sPer + (U.sunderCap || 0) : 0, sMax = sPer ? Math.floor(sCap / sPer) : 0;
    // EXHAUSTION: po każdym ataku wroga zabiera mu 1% AKTUALNEJ siły. Liczymy tylko, ile razy zadziałało (stosy),
    // a odjętą siłę liczymy na bieżąco. Obrażenia wroga = Siła×0.6 + 2, więc ciosy słabną proporcjonalnie.
    // TERROR (kontynuacja Withering): cała siła zabrana przez Withering trafia do bohatera (buff gracza).
    const eStr0 = M.str, eMin0 = M.min, eMax0 = M.max, pMin0 = p.min, pMax0 = p.max;
    let exhaust = 0;
    const strNow = () => eStr0 * (1 - (U.exhaust || 0) / 100) ** exhaust;   // aktualna siła wroga (Withering: 0.33% za rangę)
    const exLost = () => eStr0 - strNow();          // ile siły zabrało Withering
    const applyStr = () => {
      if (U.reap) { p.min = pMin0 + exLost() * p.strDmg * p.wmin; p.max = pMax0 + exLost() * p.strDmg * p.wmax; }   // Terror: obrażenia za punkt siły jak Twoja Strength
    };
    const fmt = v => v.toFixed(1);
    const pbuf = {};   // buffy gracza w walce (lewy górny róg okna walki)
    if (warcry) pbuf.warcry = { st: warcry, tip: `Damage +15%<br>Attacks left: ${warcry}` };   // War Cry widoczny od początku walki
    if (sh > 0) say(`<b>Elemental Barrier:</b> shield of ${sh}.`, 'miss');
    // LIGHTNING BOLT: Lightning Energy – 1 stos na start, +1 po każdym Twoim ataku; przy 5 – piorun i powrót do 1
    // COMBUSTION: Fire Energy – +1 stos po każdym Twoim krytyku; przy 5 wybuch (5% / 10% / 15% maks. HP wroga) i 0 stosów.
    // LINGERING FLAMES: wybuch podpala wroga – Burning: 1% maks. HP wroga na początku każdej jego tury, przez 5 tur (nowy wybuch odnawia 5 tur)
    let fire = ub().fire ? 1 : 0, burnT = 0;   // Fire Energy: 1 stos na start (jak Lightning), po wybuchu wraca do 1
    // TIDAL RENEWAL: Water Energy – +1 stos za każdy atak wroga; przy 5 leczenie (2% / 4% / 6% maks. HP), stosy wracają do 0.
    // SOOTHING TIDE: leczenie daje +40% pancerza na 2 kolejne ataki wroga (tideT = ile ataków zostało)
    let water = ub().water ? 1 : 0, tideT = 0;   // Water Energy: 1 stos na start, po leczeniu wraca do 1
    const pArm0 = p.arm;
    // MASTER OF ALL ELEMENTS: Incantations (Lightning / Fire / Water) przy 4 stosach zamiast 5
    const EN = ub().elemMaster ? 4 : 5;
    const waterTip = () => `Stacks: ${water}/${EN}<br>At ${EN} stacks you heal for ${+(ub().water || 0).toFixed(2)}% of your maximum health`;
    const fireTip = () => `Stacks: ${fire}/${EN}<br>At ${EN} stacks they detonate for ${+(ub().fire || 0).toFixed(2)}% of the enemy maximum health`;
    let bolt = ub().bolt ? 1 : 0, boltN = 0, boltTip = () => `Stacks: ${bolt}/${EN}<br>At ${EN} stacks a lightning bolt strikes your enemy`;
    if (bolt) pbuf.bolt = { st: bolt, tip: boltTip() };
    // Fire / Water Energy: ikona od początku walki (0 stosów), po wybuchu / leczeniu wraca do „0” zamiast znikać – nic nie przeskakuje
    if (U.fire) pbuf.fire = { st: fire, tip: fireTip() };
    if (U.water) pbuf.water = { st: water, tip: waterTip() };
    renderPBuffs(pbuf);
    // odświeża ikonę Withering na wrogu i (jeśli kupiony) Terror na graczu – te same stosy, ta sama siła
    const strTips = () => {
      deb.exhaust = { st: exhaust, tip: `Strength: -${fmt(exLost())}` };
      curses();
      if (U.reap) { pbuf.reap = { st: exhaust, tip: `Strength: +${fmt(exLost())}` }; renderPBuffs(pbuf); }
    };
    const bleedMax = U.fester ? 3 : 1, bleedDur = U.fester ? 4 : 3;   // Festering Wounds: do 3 stosów, +1 tura
    const bleedInfo = () => ({ st: bleedMax > 1 ? bleed : 0, tip: `Loses ${3 * bleed}% of max health per turn<br>Turns left: ${bleedT}` });
    p.critPen = U.rend ? 0.5 : 0;   // Soul Sunder: krytyk ignoruje 50% pancerza
    // MARK OF SHADOWS: każdy Twój cios +U.mark% szansy na krytyk (maks. 5 stosów), może przekroczyć limit 50%
    // szansa na krytyk w walce = min(limit 50%, wzór z Dexterity i poziomu) + Curse of the Void
    // RAGE WITHIN: za każdy stracony 1% zdrowia (pełne procenty od maks. HP) +0.2% / 0.4% / 0.6% obrażeń – liczone od nowa przy każdym Twoim ataku
    let mark = 0, critCap = CRIT_CAP, fervor = 0;
    const rageLost = () => Math.max(0, Math.min(100, Math.floor((1 - Math.max(0, ph) / p.hp) * 100)));   // % straconego zdrowia (0–100)
    const rageBonus = () => U.rage ? Math.round(0.2 * U.rage * rageLost() * 10) / 10 : 0;   // % dodatkowych obrażeń
    const updCrit = () => { p.crit = Math.min(critCap, p.critRaw) + (p.critSet || 0) + (U.mark || 0) * mark; };   // + bonus setowy (ponad limit)
    // aktywne debuffy na wrogu (ikony w rogu okna walki)
    const deb = {};
    // STATYSTYKI WROGA liczone od nowa po każdej zmianie klątw: Sunder (pancerz), Withering (siła → obrażenia), Torment (wszystko)
    // AGONY: za każdą klątwę na wrogu (ikona debuffu) −10% jego statystyk: Strength, obrażenia, Dexterity, Armor, Crit chance
    // MIST VEIL: szansa wroga na krytyk −3 / −6 / −9 pkt proc. (min. 0%) – od początku walki
    M.crit = Math.max(0, M.crit - (U.critDown || 0));
    const eDex0 = M.dex, eCrit0 = M.crit;
    const agF = () => U.agony ? Math.max(0, 1 - 0.1 * Object.keys(deb).filter(k => k !== 'expose' && k !== 'stun' && k !== 'rend').length) : 1;   // ikona Exposed Weakness nie jest klątwą
    const recalcEnemy = () => {
      const ag = agF(), k = (strNow() * 0.6 + 2) / (eStr0 * 0.6 + 2);
      M.arm = baseArm * (1 - sPer * sunder / 100) * ag;
      M.min = eMin0 * k * ag; M.max = eMax0 * k * ag;
      M.str = strNow() * ag; M.dex = eDex0 * ag; M.crit = eCrit0 * ag;   // M.str / M.dex – dla panelu ℹ️
    };
    // po każdej zmianie klątw: przelicz wroga i odśwież ikony debuffów (Torment działa bez własnej ikony na pasku buffów)
    const curses = () => { recalcEnemy(); renderDebuffs(deb); };
    renderDebuffs(deb);
    say('You strike first.', 'miss');
    while (ph > 0 && mh > 0 && rounds++ < 200) {   // limit 200 rund (było 120) – długie walki z przeciwnikami Aktu 3
      if (turn == 0) { for (const k in abCd) if (abCd[k] > 0) abCd[k]--; if (UI) refreshAb(); }   // odnowienie: −1 na początku każdej Twojej tury
      if (turn == 0) abReady.exec = mh < M.hp * ((abEff('decap').execP || 20) / 100);   // Decapitate: wróg poniżej progu (20% → 25% na 10 poziomie; Executioner's Reach 30%)
      if ((io.manual || io.plan) && turn == 0) {   // io.plan: symulator walk – ruchy jak w Auto (Battle Plan)
        // UMIEJĘTNOŚCI BEZ TURY (Battle Fury): użyta → efekt od razu, a walka dalej czeka na Twój ruch w tej samej turze
        let planFree = 0;   // Battle Plan: maks. 1 Battle Fury na turę
        for (;;) {
          if (UI) refreshAb();
          yield 'wait';
          if (skipFight || io.plan) { io.act = planPick(planFree > 0); if (ABILS[io.act] && ABILS[io.act].free) planFree++; }   // SKIP: ruch wybiera Battle Plan
          const fa = io.act; if (!(fa && ABILS[fa] && ABILS[fa].free)) break;
          io.act = 'atk';
          if (abOk(fa)) { yield { beat: 0.5 }; const a = abEff(fa); if (UI) abUse(fa);
            // ANIMACJA buffa (Call to Arms / Battlecry / Rally) – walka czeka, aż bohater skończy ruch (resztę poświaty widać już przy kolejnym ruchu)
            const fx = UI ? playSkill(a.n, fp, fm) : null; if (fx) yield fxMs(fx.icon);   // ikona buffa w rogu okna walki pojawia się w tej samej chwili co ikona nad bohaterem
            if (UI) { dpsHist.push({ k: a.n, dm: null }); setDps(dmgBy, pTurns); } rageBar -= a.cost; abCd[fa] = a.cd; if (UI) { setRage(rageBar); questEv('abil'); if (a.cost > 0) questEv('rage', a.cost); } furyT = a.buffT; furyP = a.buffD || 0; furyDex = a.dexUp || 0; furyKey = { 'Battlecry': 'cry', 'Rally': 'rfury' }[a.n] || 'fury'; furyCrit(true); pbuf[furyK()] = { st: furyT, tip: furyTip() }; renderPBuffs(pbuf); say(`<b>${a.n}!</b>${a.cost ? ` (−${a.cost} Rage)` : ''}`, 'crit');
            if (fx) { yield fxMs(Math.max(0, fx.end * 0.7 - fx.icon)); yield 'sync'; } }   // reszta animacji, potem pełny takt do następnego ruchu
        }
      } else yield 'beat';   // TAKT: tura wroga zaczyna się równy takt po Twoim ruchu (WALKA RĘCZNA: w Twojej turze walka czeka na atak – slot 1 / klawisz 1)
      if (turn == 0) {
        yield 'beat';   // TAKT: Twój ruch – równy odstęp od poprzedniego (także gdy klikasz szybko)
        // Death Sentence: wróg poniżej 20% HP – każdy Twój cios ma szansę go zabić (6.67% za rangę, 20% przy 3/3)
        const doom = U.doom && mh < M.hp * 0.2;
        if (doom && !doomSaid) { doomSaid = true; deb.doom = { tip: `${+U.doom.toFixed(2)}% chance to kill on hit` }; curses(); }
        const execute = doom && Math.random() * 100 < U.doom;
        let A = execute ? Object.assign({}, p, { force: Math.ceil(mh), forceTag: 'DEATH SENTENCE!' }) : p;
        // Determination: pierwszy Twój atak w walce zadaje +10% / 20% / 30% obrażeń
        // War Cry: +15% obrażeń przy 4 pierwszych atakach
        if (warcry > 0) {
          A = Object.assign({}, A, { min: A.min * 1.15, max: A.max * 1.15 }); warcry--;
          if (warcry) pbuf.warcry = { st: warcry, tip: `Damage +15%<br>Attacks left: ${warcry}` }; else delete pbuf.warcry;
          renderPBuffs(pbuf);
        }
        if (firstHit && U.firstDmg) { const f = 1 + U.firstDmg / 100; A = Object.assign({}, A, { min: A.min * f, max: A.max * f }); }
        // Battle Fervor: +U.fervor% obrażeń za każdy wcześniejszy cios w walce (maks. 5 stosów)
        // Rage Within: bonus wg aktualnie straconego zdrowia; ikona na pasku buffów tylko gdy bonus > 0
        if (U.rage) {
          const rb = rageBonus();
          if (rb > 0) { const f = 1 + rb / 100; A = Object.assign({}, A, { min: A.min * f, max: A.max * f }); pbuf.rage = { tip: `Damage +${rb}%<br>Health lost: ${rageLost()}%` }; }
          else delete pbuf.rage;
          renderPBuffs(pbuf);
        }
        if (fervor) { const f = 1 + U.fervor * fervor / 100; A = Object.assign({}, A, { min: A.min * f, max: A.max * f }); }
        // Exposed Weakness: min. 2 klątwy na wrogu (Burning się nie liczy) → +U.expose% obrażeń; ikona na wrogu, gdy aktywne
        if (U.expose) {
          const on = Object.keys(deb).filter(k => k !== 'expose' && k !== 'burn' && k !== 'stun' && k !== 'rend').length >= 2;
          if (on && !deb.expose) { deb.expose = { tip: `Takes ${U.expose}% more damage from you (2+ curses)` }; curses(); }
          else if (!on && deb.expose) { delete deb.expose; curses(); }
          if (on) { const f = 1 + U.expose / 100; A = Object.assign({}, A, { min: A.min * f, max: A.max * f }); }
        }
        // Mark of Death (Marking Strike): ten cios +markD% obrażeń, znak znika
        if (markD && !A.force) { const f = 1 + markD / 100; A = Object.assign({}, A, { min: A.min * f, max: A.max * f }); markD = 0; delete deb.mdeath; renderDebuffs(deb); }
        // ABILITY wybrana w tej turze (klik / klawisz): zamiast zwykłego ataku; koszt w Rage, odnowienie, obrażenia = mnożnik × średnie obrażenia broni
        const act = io.act || 'atk'; io.act = 'atk';
        const ab = act !== 'atk' && !(ABILS[act] || {}).free && abOk(act) ? abEff(act) : null;   // koszt i obrażenia wg poziomu umiejętności
        if (furyT > 0 && !A.force) { const f = 1 + furyP / 100; A = Object.assign({}, A, { min: A.min * f, max: A.max * f }); }   // Battle Fury: +furyP% obrażeń (także umiejętności)
        if (ab && ab.need) delete abReady[ab.need];
        if (ab && UI) abUse(act);   // poziom umiejętności: +1 użycie
        if (ab) { A = Object.assign({}, A, { min: A.min * ab.mul, max: A.max * ab.mul });   // umiejętność: losowo z zakresu obrażeń × mnożnik
           if (ab.critUp) { const f = 1 + ab.critUp / 100; A = Object.assign({}, A, { crit: A.crit * f, critMul: (A.critMul || 1.8) * f }); }   // Cruel Blow: szansa i obrażenia krytyka ×1.2
           rageBar -= ab.cost; abCd[act] = ab.cd; if (UI) { setRage(rageBar); questEv('abil'); if (ab.cost > 0) questEv('rage', ab.cost); } say(`<b>${ab.n}!</b> (${ab.gain ? '+' + ab.gain : '−' + ab.cost} Rage)`, 'crit'); }
        firstHit = false;
        pTurns++;   // DPS METER: Twoja tura
        let abDealt = 0, stopMs = 0;   // stopMs: suma zamrożeń klatki (hit-stop) z trafień tej tury; suma obrażeń umiejętności (Skullsplitter: krwawienie od tej sumy)
        const hrec = { k: ab ? ab.n : execute ? 'Death Sentence' : 'Attack', dm: 0, cr: false }; if (UI) dpsHist.push(hrec);   // HISTORIA RUCHÓW (panel DPS)
        // ANIMACJA UMIEJĘTNOŚCI (skillfx.js): bohater rusza od razu, obrażenia liczone dopiero w chwili trafienia (fx.hits); bez animacji – stary wyskok
        const fx = UI ? playSkill(ab ? ab.n : 'Attack', fp, fm, { gain: ab && ab.gain }) : null;   // zwykły atak też ma animację (doskok + małe cięcie)
        if (fx && fx.hits.length) yield fxMs(fx.hits[0]);
        for (let h = 0, nh = ab && ab.hits || 1; h < nh && mh > 0; h++) {   // Bladestorm: 3 ciosy, każdy z osobną szansą na krytyk
          if (h) yield fx && fx.hits[h] ? fxMs(fx.hits[h] - fx.hits[h - 1]) : 230;
          // dźwięk trafienia (retro, skillfx.js) – w chwili ciosu, bo dopiero teraz wiadomo, czy był krytyk; każde cięcie Bladestorm osobno
          const dm = hit('You', mob.n, A, M, fx ? null : fp, (t, c) => say(t, c)); if (UI) hitSnd(ab ? ab.n : 'Attack', hit.crit); if (UI && hit.crit) { questEv('crit'); if (++fCrits === 3) questEv('crit3'); } abDealt += Math.min(dm, Math.max(0, mh)); hrec.dm += dm; hrec.cr = hrec.cr || hit.crit; mh -= dr(ab ? ab.n : execute ? 'Death Sentence' : 'Attack', dm); if (UI) { if (fx && dm > 0) stopMs += impactFx(fp, fm, hit.crit); dmgPop(fm, dm, hit.crit, ab ? 'ab' : 'out'); upd(); if (mh <= 0) killFx(fm, mob, stopMs); }   // pasek HP wroga spada od razu przy trafieniu (nie dopiero po powrocie bohatera)   // umiejętność: żółta liczba (krytyk – żółta w formacie krytyka)   // QUEST: krytyk = +1 do questa
          // BLADESTORM: każdy cios oprócz ostatniego liczy się osobno dla pasywek „za cios / za krytyk” (ostatni obsługuje kod niżej, jak przy zwykłym ataku);
          // nowe stosy Battle Fervor działają już od następnego ciosu tej samej serii
          if (h < nh - 1 && mh > 0) {
            const boost = (f0, f1) => { A = Object.assign({}, A, { min: A.min * f1 / f0, max: A.max * f1 / f0 }); };
            if (U.fervor && fervor < 5) { boost(1 + U.fervor * fervor / 100, 1 + U.fervor * (fervor + 1) / 100); fervor++; pbuf.fervor = { st: fervor, tip: `Damage +${U.fervor * fervor}% (${fervor}/5)` }; renderPBuffs(pbuf); }
            if (U.mark && mark < 5) { mark++; updCrit(); deb.mark = { st: mark, tip: `Your critical hit chance against the enemy: +${U.mark * mark}% (${mark}/5)` }; curses(); }
            if (U.lacerate && hit.crit) { bleed = Math.min(bleedMax, bleed + 1); bleedT = bleedDur; deb.bleed = bleedInfo(); renderDebuffs(deb); }
          }
        }   // fp = Twoja postać wyskakuje do ataku; liczba obrażeń nad wrogiem
        if (fx) { yield fxMs(Math.max(0, fx.end - (fx.hits[fx.hits.length - 1] || 0))) + stopMs; yield 'sync'; }   // + zamrożenia klatki (animacja stała, więc wraca później)   // ANIMACJA: bohater wraca na miejsce; 'sync' = od teraz liczy się takt, więc wróg rusza pełny takt później (także w AUTO)
        heroBackT = performance.now();   // bohater już na miejscu (samouczek: krok z damage meterem 0,5 s później)
        if (UI) questEv(ab ? (ab.ult ? 'ult' : '') : 'atk');   // QUEST: zwykły atak / użycie Ultimate
        if (!ab) { rageBar = Math.min(RAGE_MAX, rageBar + RAGE_HIT + (furyT > 0 ? 2 : 0) + (U.rageGen ? U.rageGen + 1 : 0)); if (UI) setRage(rageBar); }   // RAGE: +8 za zwykły atak (+2 z Battle Fury, +2/3/4 z Mounting Fury), maks. 100
        if (ab && ab.gain) { rageBar = Math.min(RAGE_MAX, rageBar + ab.gain); if (UI) setRage(rageBar); }   // Pommel Strike +25 (+30 na 5 poziomie)
        if (ab && ab.ult) { abCd[act] = Infinity; if (UI) refreshAb(); }   // ULTIMATE: raz na walkę
        if (ab && ab.rend && mh > 0) { rendT = ab.rendT; rendD = Math.max(1, Math.round(abDealt * ab.rend / ab.rendT)); deb.rend = { st: rendT, tip: `Loses ${rendD} health per turn<br>Turns left: ${rendT}` }; renderDebuffs(deb); }   // Skullsplitter: krwawienie
        // Siphoning Strike: leczenie za ab.heal% zadanych obrażeń (nie ponad maks. HP), pasek wypełnia się stopniowo jak przy Water Energy
        if (ab && ab.heal && ph > 0 && abDealt > 0) {
          const hv = Math.max(0, Math.min(p.hp - ph, Math.round(abDealt * ab.heal / 100)));
          if (hv > 0) {
            yield 200;
            if (UI) { healFx(fp); dmgPop(fp, hv, false, 'heal'); }
            { const h0 = ph; if (UI) for (let i = 1; i <= 8; i++) { ph = Math.round(h0 + hv * i / 8); upd(); yield 35; } ph = h0 + hv; }
            say(`<b>${ab.n}</b> heals you for <b>${hv}</b> health.`, 'crit'); upd();
          }
        }
        if (ab && ab.markD && mh > 0) { markD = ab.markD; deb.mdeath = { tip: `Your next hit against it deals ${markD}% more damage` }; renderDebuffs(deb); }   // Marking Strike
        if (ab && ab.crip && mh > 0) { cripT = ab.cripT; cripP = ab.crip; deb.crip = { st: cripT, tip: `Deals ${cripP}% less damage<br>Turns left: ${cripT}` }; renderDebuffs(deb); }   // Crippling Strike
        if (ab && ab.stunT && mh > 0) { stunT = ab.stunT; deb.stun = { st: stunT, tip: `Loses its turn<br>Turns left: ${stunT}` }; renderDebuffs(deb); }   // Earthshaker: ogłuszenie
        // Lightning Bolt: +1 stos po ataku; przy 5 stosach piorun (15% / 30% / 45% średnich obrażeń, bez redukcji pancerza), potem 1 stos
        if (bolt && mh > 0) {
          bolt++;
          if (bolt >= EN) {
            // KOLEJNOŚĆ: najpierw zwykły cios (liczba + pasek HP wroga), lekka pauza, dopiero potem piorun
            upd(); pbuf.bolt = { st: EN, tip: boltTip() }; renderPBuffs(pbuf);
            yield { beat: 0.8 };   // TAKT (krótszy): piorun jako osobne zdarzenie po zwykłym ciosie
            // Overcharge: każdy kolejny piorun o U.boltGrow% mocniejszy od POPRZEDNIEGO (mnoży się: przy 1/3 – ×1, ×1.2, ×1.44 …)
            const bd = Math.max(1, Math.round((p.min + p.max) / 2 * U.bolt / 100 * (1 + (U.boltGrow || 0) / 100) ** boltN)); boltN++;
            if (UI) { boltFx(fm); yield 55; }   // animacja pioruna (2× szybsza) – obrażenia w chwili trafienia
            mh -= dr('Lightning Bolt', bd); if (UI) dmgPop(fm, bd, false, 'bolt');
            say(`<b>Lightning Incantation</b> strikes ${mob.n} for <b>${bd}</b> damage!`, 'crit');
            bolt = 1; upd();
            yield 210;   // piorun gaśnie (~0.25 s), zanim walka pójdzie dalej
          }
          pbuf.bolt = { st: bolt, tip: boltTip() }; renderPBuffs(pbuf);
        }
        // Fire Incantation: krytyk → +1 Fire Energy; przy 5 (4 z Master of All Elements) – wybuch za U.fire% maks. HP wroga, potem 1 stos (+ Lingering Flames: Burning na 5 tur)
        if (U.fire && hit.crit && mh > 0) {
          fire++;
          if (fire >= EN) {
            // KOLEJNOŚĆ: zwykły cios (krytyk) → lekka pauza → wybuch Fire Energy (po piorunie, jeśli oba w tej samej turze)
            upd(); pbuf.fire = { st: EN, tip: fireTip() }; renderPBuffs(pbuf);
            yield { beat: 0.8 };   // TAKT (krótszy): wybuch Fire Energy jako osobne zdarzenie
            const fd = Math.max(1, Math.round(M.hp * U.fire / 100));
            mh -= dr('Fire Energy', fd); if (UI) { fireFx(fm); dmgPop(fm, fd, false, 'fire'); }
            say(`<b>Fire Energy detonates</b> on ${mob.n} for <b>${fd}</b> damage!`, 'crit');
            fire = 1;
            if (U.burn && mh > 0) { burnT = 5; deb.burn = { st: burnT, tip: `Loses 1% of max health per turn<br>Turns left: ${burnT}` }; curses(); say(`${mob.n} is <b>Burning</b>!`, 'crit'); }
            upd();
            yield 480;   // kula ognia (~0.55 s)
          }
          pbuf.fire = { st: fire, tip: fireTip() };
          renderPBuffs(pbuf);
        }
        // Battle Fervor: stos po każdym ciosie (działa od następnego)
        if (U.fervor && fervor < 5) { fervor++; pbuf.fervor = { st: fervor, tip: `Damage +${U.fervor * fervor}% (${fervor}/5)` }; renderPBuffs(pbuf); }
        // Sunder: każdy Twój cios zdejmuje sPer% pancerza wroga (ranga 1/2/3: 1% / 3% / 5%), maks. 3 stosy (3% / 9% / 15%);
        // (Exposed Weakness nie zmienia już limitu – daje +15% obrażeń przy min. 2 klątwach)
        if (sPer && sunder < sMax && mh > 0) { sunder++; deb.sunder = { st: sunder, tip: `Armor -${sPer * sunder}% (${sunder}/${sMax})` }; curses(); }
        // Curse of the Void: stos po każdym Twoim ciosie (działa od następnego ciosu)
        if (U.mark && mark < 5 && mh > 0) { mark++; updCrit(); deb.mark = { st: mark, tip: `Your critical hit chance against the enemy: +${U.mark * mark}% (${mark}/5)` }; curses(); }
        // Lacerate: krytyk = krwawienie (z Festering Wounds stosy się sumują)
        if (U.lacerate && hit.crit && mh > 0) { bleed = Math.min(bleedMax, bleed + 1); bleedT = bleedDur; deb.bleed = bleedInfo(); renderDebuffs(deb); }

        // KONIEC TWOJEJ TURY: Battle Fury −1 tura
        if (furyT > 0) { furyT--; if (furyT) pbuf[furyK()] = { st: furyT, tip: furyTip() }; else { delete pbuf[furyK()]; furyCrit(false); } renderPBuffs(pbuf); }   // koniec buffa: Dexterity (crit) wraca
      } else {
        let dot = false;   // TAKT: było krwawienie / podpalenie → cios wroga w osobnym (krótszym) takcie
        // krwawienie zadaje obrażenia na początku tury wroga: 3% maks. HP za każdy stos
        // Burning (Lingering Flames): 1% maks. HP wroga na początku jego tury, 5 tur
        if (burnT > 0) {
          const bd = Math.max(1, Math.round(M.hp * 0.01));
          mh -= dr('Burning', bd); burnT--; if (UI) dmgPop(fm, bd, false, 'burn');
          if (burnT) deb.burn = { st: burnT, tip: `Loses 1% of max health per turn<br>Turns left: ${burnT}` }; else delete deb.burn;
          curses(); upd();
          if (mh <= 0) break;
          dot = true;
        }
        if (bleedT > 0) {
          const bd = Math.max(1, Math.round(M.hp * 0.03 * bleed));
          dot = true; mh -= dr('Bleed', bd); bleedT--; if (!bleedT) bleed = 0; if (UI) dmgPop(fm, bd, false, 'bleed');
          if (bleed) deb.bleed = bleedInfo(); else delete deb.bleed;   // krwawienie minęło – ikona znika
          renderDebuffs(deb); upd();
          if (mh <= 0) break;
        }
        // Skullsplitter: krwawienie „Bleeding” (stała kwota co turę wroga; ikona assets/skills/curses/curse_lacerate.png – krople krwi)
        if (rendT > 0) {
          dot = true; mh -= dr('Bleeding', rendD); rendT--; if (UI) dmgPop(fm, rendD, false, 'bleed');
          if (rendT) deb.rend = { st: rendT, tip: `Loses ${rendD} health per turn<br>Turns left: ${rendT}` }; else delete deb.rend;
          renderDebuffs(deb); upd();
          if (mh <= 0) break;
        }
        if (dot && !(stunT > 0)) yield { beat: 0.6 };   // TAKT: najpierw obrażenia z efektów, potem cios wroga
        // Earthshaker: ogłuszony wróg nie atakuje (po krwawieniu / podpaleniu), tura wraca do Ciebie
        if (stunT > 0) { stunT--; if (stunT) deb.stun = { st: stunT, tip: `Loses its turn<br>Turns left: ${stunT}` }; else delete deb.stun; renderDebuffs(deb); say(`${mob.n} is stunned and loses its turn.`, 'miss'); turn ^= 1; upd(); continue; }   // bez pauzy – od razu Twój kolejny ruch (kilka ataków z rzędu)
        // Crippling Strike: wróg zadaje cripP% mniej obrażeń przez cripT swoich ataków
        const Mc = cripT > 0 ? Object.assign({}, M, { min: M.min * (1 - cripP / 100), max: M.max * (1 - cripP / 100) }) : M;
        if (cripT > 0) { cripT--; if (cripT) deb.crip = { st: cripT, tip: `Deals ${cripP}% less damage<br>Turns left: ${cripT}` }; else delete deb.crip; renderDebuffs(deb); }
        { const dm = hit(mob.n, 'You', Mc, p, fm, (t, c) => say(t, c));
          // Elemental Barrier: tarcza pochłania obrażenia (najpierw tarcza, potem zdrowie)
          const ab = Math.min(sh, dm); if (ab > 0) { sh -= ab; say(`Elemental Barrier absorbs <b>${ab}</b>${sh ? ` (${sh} left)` : ' – the shield breaks!'}`, 'miss'); }
          ph -= dm - ab; phMin = Math.min(phMin, ph);   // QUEST: najniższe HP w walce
          if (UI) { if (ab) dmgPop(fp, ab, false, 'shield'); if (!ab || dm > ab) dmgPop(fp, dm - ab, hit.crit, 'in'); hurtSnd(hit.crit); hurtFx(fp, hit.crit); } }   // dźwięk i feedback otrzymanych obrażeń: błysk + odrzut (krytyk wroga – mocniej)   // pochłonięte – niebieska liczba   // fm = wróg wyskakuje do ataku; liczba obrażeń nad Tobą
        // Endure: pierwszy raz, gdy HP spadnie do zera – powrót z 30% maks. HP (raz na walkę)
        if (ph <= 0 && U.endure && !endured) {
          endured = true; ph = 0; upd();                    // pasek zatrzymuje się na 0…
          yield 500;
          say('<b>Endure!</b> You rise again with 30% of your health.', 'crit');
          const target = Math.round(p.hp * 0.3);              // …i stopniowo wypełnia się do 30%
          for (let i = 1; i <= 8; i++) { ph = Math.round(target * i / 8); upd(); yield 35; }
        }
        // Soothing Tide: po każdym ataku wroga −1 tura buffa; koniec → pancerz wraca do normy
        if (tideT > 0) { tideT--; if (tideT) pbuf.tide = { st: tideT, tip: `Armor +${U.tide}%<br>Turns left: ${tideT}` }; else { delete pbuf.tide; p.arm = pArm0; } renderPBuffs(pbuf); }
        // Water Incantation: atak wroga → +1 Water Energy; przy 5 (4 z Master of All Elements) – leczenie (nie ponad maks. HP), potem 1 stos
        if (U.water && ph > 0) {
          water++;
          if (water >= EN) {
            // KOLEJNOŚĆ: atak wroga (liczba + pasek HP) → lekka pauza → leczenie
            upd(); pbuf.water = { st: EN, tip: waterTip() }; renderPBuffs(pbuf);
            yield { beat: 0.8 };   // TAKT (krótszy): leczenie Water Energy jako osobne zdarzenie
            const hv = Math.max(0, Math.min(p.hp - ph, Math.max(1, Math.round(p.hp * U.water / 100))));
            if (UI) { healFx(fp); dmgPop(fp, hv, false, 'heal'); }
            // pasek HP i liczba wypełniają się stopniowo (8 kroków, ~0.3 s) – jak przy Endure; symulacja od razu
            { const h0 = ph; if (UI) for (let i = 1; i <= 8; i++) { ph = Math.round(h0 + hv * i / 8); upd(); yield 35; } ph = h0 + hv; }
            say(`<b>Water Energy</b> heals you for <b>${Math.max(0, hv)}</b> health.`, 'crit');
            water = 1;
            if (U.tide) { tideT = 2; p.arm = pArm0 * (1 + U.tide / 100); pbuf.tide = { st: tideT, tip: `Armor +${U.tide}%<br>Turns left: ${tideT}` }; }   // Soothing Tide: +40% pancerza
            upd();
            yield 380;   // poświata leczenia
          }
          pbuf.water = { st: water, tip: waterTip() };
          renderPBuffs(pbuf);
        }
        // Withering: po każdym swoim ataku wróg traci 1% aktualnej siły
        if (U.exhaust && ph > 0) {
          exhaust++; applyStr(); strTips();
        }
      }
      turn ^= 1; upd();
    }
    io.res = { ph, mh, rounds, phMin, hp: p.hp, turns: pTurns }; io.upd = upd;   // phMin / turns – questy
}

// SZANSA WYGRANEJ (tylko DEV): 300 symulowanych walk tą samą logiką co prawdziwa walka (fightGen), przeciwnik z prawdziwym HP.
// Wynik zapamiętany, dopóki nie zmienią się Twoje statystyki / skille / buffy (klucz = statystyki + drzewko).
let winCache = {}, winKey = '', winHp = {};
function winChance(mob, over) {   // over = podmieniony slot (porównywarka przedmiotów w DEV)
  const d = der(), key = JSON.stringify([d, me.lvl, upgTree]);
  if (key !== winKey) { winKey = key; winCache = {}; winHp = {}; }
  const id = mob.n + '|' + mob.l + (over ? '|' + JSON.stringify(over) : '');
  if (winCache[id] !== undefined) return winCache[id];
  const N = 300, maxHp = der(over).hp; let w = 0, hpLeft = 0;
  for (let n = 0; n < N; n++) { const io = { sim: true, over }; for (const _ of fightGen(mob, io)); if (io.res.ph > 0) { w++; hpLeft += Math.min(1, io.res.ph / maxHp); } }
  winHp[id] = w ? hpLeft / w : 0;   // średnio ile HP zostaje po wygranej (0–1) – do koloru „szary”
  return (winCache[id] = Math.round(w / N * 100));
}
// ===== SYMULATOR WALK (Panel → Battle simulator) =====
// N walk OBECNĄ postacią (statystyki, sprzęt, Passives, umiejętności, buffy) z każdym przeciwnikiem aktu 1 i lochu Spider's Den.
// Ruchy jak w Auto (Battle Plan) albo sam zwykły atak. Bez wpływu na grę: io.sim = bez ekranu, logu, questów, treningu umiejętności i Damage metera.
// CZAS WALKI: takty Auto (FIGHT_TAKT × FIGHT_SLOW × AUTO_SPEED) × SIM_TIME_MUL + SIM_EXTRA_S – animacje ciosów i umiejętności (w symulacji ich nie ma).
// Kalibracja 2026-11-26 na prawdziwych walkach Auto (Bear 4.5 s, Necromancer 7.0 s, Scorpion 16.1 s): rzeczywisty czas ≈ 2.3 × takty + 0.2 s. Bez czasu na kliknięcie Collect.
const SIM_TIME_MUL = 2.3, SIM_EXTRA_S = 0.2;
function simFights(mob, N, plan) {
  const maxHp = der().hp, k = FIGHT_SLOW * AUTO_SPEED; let w = 0, turns = 0, hpL = 0, ms = 0;
  for (let n = 0; n < N; n++) {
    const io = { sim: true, plan }; let t = 0, lb = 0;
    for (const y of fightGen(mob, io)) {
      if (y === 'sync') lb = t;
      else if (y === 'beat' || (y && y.beat)) { t = Math.max(t, lb + FIGHT_TAKT * (y.beat || 1) * k); lb = t; }
      else if (typeof y === 'number') t += y * k;
    }
    ms += t; turns += io.res.turns || 0; if (io.res.ph > 0) { w++; hpL += Math.min(1, io.res.ph / maxHp); }
  }
  return { win: w / N, turns: turns / N, hp: w ? hpL / w : 0, sec: ms / N / 1000 * SIM_TIME_MUL + SIM_EXTRA_S };
}
// nagroda za wygraną (jak w walce na wyprawie: Battle Lore / Plunder i bonusy przeciwnika; loch – bez bonusów)
const simReward = (m, exp) => { const b = exp ? mobB(m) : {};
  return { xp: Math.round(xpOf(m) * (1 + ((exp ? tupVal('lore') : 0) + (b.x ? MOB_B_PCT : 0)) / 100)), gold: Math.round(m.l * 3 * (1 + ((exp ? tupVal('plunder') : 0) + (b.g ? MOB_B_PCT : 0)) / 100)) }; };
// ===== TYPOWA POSTAĆ (symulator) =====
// Postać na poziomie L z tym, co gracz zwykle ma po drodze przez akt 1 (bez lochów, questów, jedzenia, craftingu):
//  • statystyki: start 10 + 1 za każdy awans, do tego statystyki kupione za złoto z walk (po równo Strength / Dexterity / Vitality, zawsze najtańsza);
//    złoto = walki potrzebne na każdy poziom × złoto za wygraną z najlepszego przeciwnika do tego poziomu;
//  • sprzęt: start = Rusty Sword; potem KAŻDA wygrana walka po drodze losuje drop jak w grze (szansa na przedmiot z dropPool, przedmiot z mk()
//    na poziomie postaci w chwili walki, pierwszy łup = Common broń z samouczka); gracz zakłada przedmiot, jeśli jest lepszy (suma statystyk / obrażenia);
//  • Passives: wszystkie skill pointy (L − 1), kupowane po kolei wg drzewka (Fortitude, potem ścieżki od góry);
//  • umiejętności: wszystkie dostępne do poziomu L (jeden Ultimate – pierwszy z listy), poziom umiejętności z liczby użyć ≈ 2 na walkę od nauki;
//  • loch Spider's Den (dw = wygrane z każdym przeciwnikiem lochu, 0 = bez lochu): od 10 poziomu, po kolei Spiderling → Spider Servant → Spider Queen;
//    przeciwnik liczy się, jeśli postać zbudowana do tej chwili ma z nim min. 30% wygranych (40 próbnych walk) – przegrane nie mają przerwy 1 h, więc gracz próbuje do skutku;
//    każda wygrana = jedno losowanie special dropu jak w grze (tabela sd, maks. 1 przedmiot), przedmiot zakładany, jeśli lepszy i wolno go nosić (req); bonusy setów liczą się same.
// Budowa i walki odbywają się na podmienionym stanie (me, eq1, upgTree, up) – prawdziwa postać wraca zawsze w finally, zapis gry nietknięty.
const SIM_EQ_SL = ['weapon', 'helm', 'armor', 'shield', 'gloves', 'boots', 'ring', 'ring2', 'amulet', 'trinket'];
const simSnap = () => JSON.parse(JSON.stringify({ me, eq1, upgTree, up, pg: equipPage }));
function simPut(s) {   // wstawia stan w miejsce obiektów z state.js (te same referencje – reszta kodu widzi zmianę)
  for (const [o, v] of [[me, s.me], [eq1, s.eq1], [upgTree, s.upgTree], [up, s.up]]) { for (const k of Object.keys(o)) delete o[k]; Object.assign(o, JSON.parse(JSON.stringify(v))); }
  setEquipPage(s.pg);
}
function simWith(s, fn) { if (!s) return fn(); const real = simSnap(); try { simPut(s); return fn(); } finally { simPut(real); } }
const simItemVal = it => !it ? -1 : Object.values(it.s || {}).reduce((a, v) => a + v, 0) + (it.d ? (it.d[0] + it.d[1]) / 2 * 3 : 0);   // „widać, że lepszy”: suma statystyk + pancerz, broń wg średnich obrażeń
function simTypical(L, dw = 0) {
  const real = simSnap();
  try {
    const keep = { cls: me.cls, opts: me.opts, name: me.name };
    for (const k of Object.keys(me)) delete me[k];
    Object.assign(me, keep, { lvl: L, xp: 0, str: 9 + L, dex: 9 + L, con: 9 + L, sp: L - 1 });
    setEquipPage(1);
    const mobs = LOCS.flatMap(l => l.mobs), farm = l => mobs.filter(m => m.l <= l).pop() || mobs[0];
    // walki i złoto do poziomu L (zawsze najlepszy przeciwnik do danego poziomu – tak jak w Min to level up)
    let gold = 0, fights = 0; const cum = [0, 0];
    for (let l = 1; l < L; l++) { const m = farm(l), f = xpNeed(l) / ((m.l * 20 + 10) * xpMul(l)); fights += f; gold += f * m.l * 3; cum[l + 1] = fights; }
    for (const k of Object.keys(up)) up[k] = 0;
    for (;;) { const k = ['str', 'dex', 'con'].sort((a, b) => up[a] - up[b])[0], c = cost(k); if (gold < c) break; gold -= c; up[k]++; me[k]++; }
    // sprzęt: dropy z kolejnych walk (fights = wygrane do poziomu L; walka nr j odbywa się na poziomie lvAt(j))
    for (const k of Object.keys(eq1)) delete eq1[k];
    eq1.weapon = { sl: 'weapon', r: 0, name: 'Rusty Sword', ic: 'sword_bronze', rust: 1, s: {}, d: [4, 6], dv: 2 };   // jak w nowej grze (state.js)
    let items = 0;
    const lvAt = j => { let l = 1; while (l < L && cum[l + 1] <= j) l++; return l; };
    const wear = it => { const k = it.sl === 'ring' ? (!eq1.ring ? 'ring' : !eq1.ring2 ? 'ring2' : simItemVal(eq1.ring) <= simItemVal(eq1.ring2) ? 'ring' : 'ring2') : it.sl;
      if (!eq1[k] || simItemVal(it) > simItemVal(eq1[k])) eq1[k] = it; };
    for (let j = 0; j < Math.round(fights); j++) {
      const l = lvAt(j), m = farm(l); me.lvl = l;
      if (j === 0) { items++; wear(mk([0], 'weapon', undefined, 0)); }   // SAMOUCZEK: pierwszy łup = Common broń
      else { const gp = (dropPool(m).find(d => d.k == 'gear') || {}).p || 0, hit = Math.random() < gp; me.gearDry = hit ? 0 : (me.gearDry || 0) + 1; if (hit) { items++; wear(mk(m.drop, l < 10 && Math.random() < 0.10 ? 'weapon' : undefined, undefined, 0)); } }
    }
    me.lvl = L;
    // Passives
    upgTree.centerHp = 0; upgTree.nodes = {};
    if (me.sp >= SKILL_COST) { me.sp -= SKILL_COST; upgTree.centerHp = 1; }
    for (let g = 0; g < 500 && me.sp >= SKILL_COST; g++) { const n = UPG.find(n => !n.ph && !isMaxed(n.id) && reqOk(n)); if (!n) break; me.sp -= SKILL_COST; upgTree.nodes[n.id] = (upgTree.nodes[n.id] || 0) + 1; }
    // umiejętności
    me.abils = {}; me.bar = {}; me.abLv = {}; me.abXp = {};
    for (const id of Object.keys(ABILS).filter(id => myAb(id) && ABILS[id].lvl <= L).sort((a, b) => ABILS[a].lvl - ABILS[b].lvl)) {
      const a = ABILS[id]; if (a.ult && Object.keys(me.abils).some(x => ABILS[x].ult)) continue;
      me.abils[id] = true; const k = a.ult && !me.bar.R ? 'R' : BAR_KEYS.find(x => !me.bar[x]); if (k) me.bar[k] = id;
      if (!a.ult) { const uses = Math.round(2 * (fights - (cum[Math.max(1, a.lvl)] || 0))); let l = 1, r = uses; while (l < AB_MAX_LVL && r >= abNeed(l)) { r -= abNeed(l); l++; } me.abLv[id] = l; me.abXp[id] = uses; }
    }
    // loch Spider's Den
    const dun = [];
    if (dw > 0 && L >= 10) for (const m of DUN.mobs) {
      if (simFights(m, 40, true).win < .3) break;   // za silny – dalsze komnaty zamknięte
      const got = [];
      for (let n = 0; n < dw; n++) { let roll = Math.random() * 100; const x = m.sd.find(d => (roll -= d.pct) < 0);
        if (x) { const it = makeFixed(x.k); got.push(it.name); if (!it.req || it.req <= L) wear(it); } }
      dun.push({ n: m.n, got });
    }
    const out = simSnap(); out.info = { fights: Math.round(fights), bought: up.str + up.dex + up.con, items, dun };
    return out;
  } finally { simPut(real); }
}
let simRun = 0;
function openSim() {
  if (!$('simcss')) document.head.insertAdjacentHTML('beforeend', '<style id="simcss">'
    + '#simov{position:fixed;inset:0;z-index:9000;background:#000b;display:flex;align-items:center;justify-content:center}'
    + '#simbox{width:1180px;max-width:96vw;max-height:94vh;overflow:auto;background:var(--card);border:2px solid #000;box-shadow:inset 0 0 0 2px var(--fr1,#bf9d6e),inset 0 0 0 4px #000;padding:16px 20px}'
    + '#simbox h3{margin:0 0 4px;font-weight:normal;letter-spacing:2px;text-transform:uppercase;color:var(--gold)}#simbox .sm{color:var(--mut);line-height:20px}'
    + '#simbox .sr{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0}#simbox .sr button.on{box-shadow:inset 0 0 0 2px var(--corner,#d8b98a)}'
    + '#simbox .sr input{width:56px;font:inherit;font-size:18px;text-align:center;background:#0003;color:inherit;border:2px solid var(--bd);padding:2px}'
    + '#simbox .ssum{margin:8px 0 0;padding:8px 12px;background:#0002;border-left:4px solid var(--corner,#d8b98a);line-height:22px}#simbox .ssum:empty{display:none}'
    + '#simbox table{width:100%;border-collapse:collapse;margin-top:8px}#simbox th{font-weight:normal;color:var(--mut);text-align:right;padding:4px 8px;border-bottom:2px solid var(--bd)}#simbox th:first-child,#simbox td:first-child{text-align:left}'
    + '#simbox td{padding:3px 8px;text-align:right;border-bottom:1px solid #0004;white-space:nowrap}#simbox tr.loc td{color:var(--gold);letter-spacing:2px;text-transform:uppercase;text-align:left;padding-top:10px}'
    + '#simbox tr.cur td{background:#ffffff0d}#simbox .x{float:right}</style>');
  const ov = document.createElement('div'); ov.id = 'simov'; document.body.appendChild(ov);
  // who: 'me' = obecna postać, 'typ' = typowa postać na poziomie tL (5 wylosowanych postaci, walki dzielone po równo – mniej przypadku w sprzęcie)
  let N = 300, plan = true, who = 'me', tL = me.lvl, dw = 3, chars = null, out = [];   // dw = wygrane w Spider's Den z każdym przeciwnikiem lochu
  const TYP_N = 5;
  const charsFor = () => who === 'me' ? [null] : (chars && chars.L === tL && chars.dw === dw ? chars.list : (chars = { L: tL, dw, list: Array.from({ length: TYP_N }, () => simTypical(tL, dw)) }).list);
  const desc = () => {
    const cs = charsFor(), st = cs.map(c => simWith(c, () => { const d = der(); return { hp: d.hp, min: d.min, max: d.max, arm: d.arm, crit: d.crit }; })), avg = k => st.reduce((a, s) => a + s[k], 0) / st.length;
    const lv = who === 'me' ? me.lvl : tL, need = xpNeed(lv), left = who === 'me' ? Math.max(1, need - me.xp) : need;
    let t = `${who === 'me' ? 'Your current character' : `Typical character (average of ${TYP_N})`}: level ${lv}, HP ${Math.round(avg('hp'))}, damage ${Math.round(avg('min'))}–${Math.round(avg('max'))}, armor ${Math.round(avg('arm'))}, crit ${avg('crit').toFixed(1)}%. XP to next level: ${left} of ${need}.`;
    if (who === 'typ') { const c = cs[0], it = SIM_EQ_SL.map(k => c.eq1[k]).filter(Boolean);
      t += `<br>Example gear: ${it.map(i => `<span class="t${i.r}">${i.name}${i.d ? ` ${i.d[0]}–${i.d[1]}` : ''}</span>`).join(', ')}.`
        + `<br>Stats ${c.me.str} / ${c.me.dex} / ${c.me.con} (${c.info.bought} bought with gold from about ${c.info.fights} fights), ${Object.keys(c.me.abils).length} abilities, ${c.info.items} items dropped on the way, all ${tL - 1} skill points in Passives. No quests or food.`
        + `<br>Spiders Den: ${!dw ? 'not used' : tL < 10 ? 'opens at level 10' : !c.info.dun.length ? 'too strong (under 30% wins vs Spiderling)' : c.info.dun.map(x => `${dw} wins vs ${x.n} (${x.got.length ? x.got.join(', ') : 'no drop'})`).join(', ')}.`; }
    return { t, left };
  };
  const draw = () => {
    const D = desc();
    ov.innerHTML = `<div id="simbox"><button class="x" data-sim="close">X</button><h3>Battle simulator</h3>`
      + `<div class="sr">Character <button data-sim="who" data-v="me" class="${who === 'me' ? 'on' : ''}">Current</button><button data-sim="who" data-v="typ" class="${who === 'typ' ? 'on' : ''}">Typical at level</button>`
      + `<input type="number" min="1" max="30" value="${tL}" data-simlv>${who === 'typ' ? '<button data-sim="reroll">New random gear</button>' : ''}`
      + (who === 'typ' ? `<span style="width:16px"></span>Dungeon gear ${[[0, 'None'], [3, '3 wins each'], [10, '10 wins each']].map(([v, t]) => `<button data-sim="dw" data-v="${v}" class="${v === dw ? 'on' : ''}">${t}</button>`).join('')}` : '') + `</div>`
      + `<div class="sm">${D.t}<br>Each enemy: ${N} simulated fights (same combat logic as the game, enemy with real HP). Time per fight = real Auto speed, without clicking Collect.</div>`
      + `<div class="sr">Fights per enemy ${[100, 300, 1000].map(v => `<button data-sim="n" data-v="${v}" class="${v === N ? 'on' : ''}">${v}</button>`).join('')}`
      + `<span style="width:16px"></span>Moves <button data-sim="plan" data-v="1" class="${plan ? 'on' : ''}">Battle Plan (Auto)</button><button data-sim="plan" data-v="0" class="${plan ? '' : 'on'}">Attack only</button>`
      + `<span style="width:16px"></span><button data-sim="run" style="background:var(--b1);color:var(--b1tx)">Run</button><button data-sim="copy">Copy as text</button><span class="sm" data-simst></span></div>`
      + `<div class="ssum" data-simsum></div>`
      + `<table><thead><tr><th>Enemy</th><th>Lv</th><th>Win</th><th>Turns</th><th>HP left</th><th>Sec / fight</th><th>XP / win</th><th>Gold / win</th><th>Fights to level up</th><th>Min to level up</th></tr></thead><tbody data-simtb></tbody></table></div>`;
    const inp = ov.querySelector('[data-simlv]');
    inp.onchange = () => { tL = Math.max(1, Math.min(30, Math.round(+inp.value) || 1)); who = 'typ'; draw(); };
    inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') inp.onchange(); };   // klawisze nie trafiają do skrótów gry (pasek umiejętności)
  };
  // lista: krainy aktu 1 + loch Spider's Den (DUN)
  const rows = [...LOCS.map(l => ({ n: l.n, exp: true, mobs: l.mobs })), { n: DUN.n, exp: false, mobs: DUN.mobs }];
  const run = () => {
    const id = ++simRun, tb = ov.querySelector('[data-simtb]'), stEl = ov.querySelector('[data-simst]'), sum = ov.querySelector('[data-simsum]');
    tb.innerHTML = ''; sum.innerHTML = ''; out = [];
    const cs = charsFor(), lv = who === 'me' ? me.lvl : tL, left = desc().left, per = Math.max(1, Math.round(N / cs.length)), res = [];
    const all = rows.flatMap(g => [{ head: g.n }, ...g.mobs.map(m => ({ m, exp: g.exp }))]); let i = 0;
    const step = () => {
      if (id !== simRun || !document.body.contains(ov)) return;   // zamknięte okno albo nowe uruchomienie – przerwij
      const e = all[i++];
      if (!e) { stEl.textContent = 'Done.'; sum.innerHTML = summary(res, lv); return; }
      if (e.head) { tb.insertAdjacentHTML('beforeend', `<tr class="loc"><td colspan="10">${e.head}</td></tr>`); out.push('', e.head); return setTimeout(step, 0); }
      // średnia z postaci (typowa: 5 postaci po N/5 walk); nagroda liczona na podmienionej postaci (XP zależy od jej poziomu)
      const rs = cs.map(c => simWith(c, () => ({ R: simFights(e.m, per, plan), rw: simReward(e.m, e.exp) }))), av = k => rs.reduce((a, x) => a + x.R[k], 0) / rs.length;
      const R = { win: av('win'), turns: av('turns'), sec: av('sec'), hp: rs.reduce((a, x) => a + x.R.hp * x.R.win, 0) / Math.max(1e-9, rs.reduce((a, x) => a + x.R.win, 0)) }, rw = rs[0].rw, xpF = rw.xp * R.win;   // średnio XP na walkę (przegrane bez nagrody)
      const fights = xpF > 0 ? Math.ceil(left / xpF) : Infinity, mins = fights * R.sec / 60;
      res.push({ m: e.m, exp: e.exp, win: R.win, mins, fights });
      const col = R.win >= .99 && R.hp > .8 ? 'var(--mut)' : R.win >= .8 ? '#2fae3f' : R.win >= .4 ? '#d49a00' : '#e53935';
      const cells = [e.m.n, e.m.l, Math.round(R.win * 100) + '%', R.turns.toFixed(1), Math.round(R.hp * 100) + '%', R.sec.toFixed(1), rw.xp, rw.gold, isFinite(fights) ? fights : '–', isFinite(mins) ? mins.toFixed(1) : '–'];
      tb.insertAdjacentHTML('beforeend', `<tr${e.m.l === lv ? ' class="cur"' : ''}>${cells.map((c, j) => `<td${j === 2 ? ` style="color:${col}"` : ''}>${c}</td>`).join('')}</tr>`);
      out.push(cells.join('\t')); stEl.textContent = `Running… ${i} / ${all.length}`; setTimeout(step, 0);
    };
    step();
  };
  // PODSUMOWANIE (najważniejsze liczby): ściana = pierwszy przeciwnik wyprawy poniżej 70% wygranych; najszybszy awans = najmniej minut do poziomu (min. 70% wygranych)
  const summary = (res, lv) => {
    const ex = res.filter(r => r.exp), wall = ex.find(r => r.win < .7), ok = ex.filter(r => r.win >= .7 && isFinite(r.mins)), best = ok.sort((a, b) => a.mins - b.mins)[0];
    const lastOk = wall ? ex[ex.indexOf(wall) - 1] : ex[ex.length - 1];
    return `<b>Wall:</b> ${wall ? `${wall.m.n} (Lv ${wall.m.l}) – ${Math.round(wall.win * 100)}% wins` : 'none, every enemy of act 1 is 70%+'}`
      + `${lastOk ? ` · <b>Strongest safe enemy:</b> ${lastOk.m.n} (Lv ${lastOk.m.l})` : ''}`
      + `<br><b>Fastest level up:</b> ${best ? `${best.m.n} – ${best.fights} fights, ${best.mins.toFixed(1)} min` : 'no enemy with 70%+ wins'}`
      + ` · level ${lv}${wall && wall.m.l <= lv ? ' <span style="color:#e53935">– the wall is at or below your level</span>' : ''}`;
  };
  draw();
  ov.onclick = e => { const b = e.target.closest('[data-sim]'); if (!b) { if (e.target === ov) ov.remove(); return; }
    const k = b.dataset.sim;
    if (k === 'close') { simRun++; ov.remove(); }
    else if (k === 'n') { N = +b.dataset.v; draw(); }
    else if (k === 'plan') { plan = b.dataset.v === '1'; draw(); }
    else if (k === 'who') { who = b.dataset.v; simRun++; draw(); }
    else if (k === 'reroll') { chars = null; simRun++; draw(); }
    else if (k === 'dw') { dw = +b.dataset.v; simRun++; draw(); }
    else if (k === 'run') run();
    else if (k === 'copy') { const t = `Battle simulator – ${desc().t.replace(/<br>/g, ' | ').replace(/<[^>]+>/g, '')} ${N} fights, ${plan ? 'Battle Plan' : 'Attack only'}\n${(ov.querySelector('[data-simsum]').innerText || '').trim()}\nEnemy\tLv\tWin\tTurns\tHP left\tSec\tXP\tGold\tFights to lvl\tMin to lvl` + out.join('\n');
      try { navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch (er) { console.log(t); } }
  };
}
window.openSim = openSim;
// TRUDNOŚĆ (kolor poziomu „Lv X”): szary – bardzo słaby (≥99% wygranych i średnio >80% HP zostaje), zielony ≥80%, żółty 40–80%, czerwony <40%
function diffColor(mob) {
  const w = winChance(mob), h = winHp[mob.n + '|' + mob.l] || 0;
  return w >= 99 && h > 0.8 ? 'var(--mut)' : w >= 80 ? '#2fae3f' : w >= 40 ? '#d49a00' : '#e53935';
}
// BONUSY PRZECIWNIKA: 2 kwadraty nad kafelkiem każdego przeciwnika z wyprawy (lochy bez bonusów). Każda wygrana z nim ma 10% szansy
// na odblokowanie każdego zablokowanego kwadratu (ikony zawsze widoczne, zablokowane – wyszarzone): XP (orb XP) = +50% XP z tego przeciwnika, Gold = +50% złota. Zapis: me.mobB[nazwa] = { x: 1, g: 1 }.
const MOB_B_CH = 0.10, MOB_B_PCT = 50;
const mobB = m => (me.mobB && me.mobB[m.n]) || {};
const mobXp = m => Math.round(xpOf(m) * (1 + (mobB(m).x ? MOB_B_PCT / 100 : 0)));   // XP pokazywane na kafelku (z bonusem)
const mobBTag = m => { const b = mobB(m), lk = `<br><span style='color:var(--mut)'>Locked – each victory has a ${MOB_B_CH * 100}% chance to unlock it</span>`;
  return `<span class="mbon"><i class="mbq mbx${b.x ? ' on' : ''}" data-tip="<b>XP bonus</b>+${MOB_B_PCT}% XP from ${m.n}${b.x ? '' : lk}"><i class="xporb"></i></i>`
    + `<i class="mbq mbg${b.g ? ' on' : ''}" data-tip="<b>Gold bonus</b>+${MOB_B_PCT}% gold from ${m.n}${b.g ? '' : lk}">${goldIco(16)}</i></span>`; };   // moneta 16 px (natywna skala) w kwadracie 24 px
const winTag = m => DEV ? (() => { const w = winChance(m); return `<span class="mwin" style="color:${w >= 80 ? '#3fdc3f' : w >= 40 ? '#e6a700' : '#e53935'}">${w}%</span>`; })() : '';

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
// TEMPO WALKI: wszystkie pauzy między ruchami ×FIGHT_SLOW (1.3 = o 30% wolniej); wyskok postaci, liczby obrażeń i błysk też wolniejsze o 30%
const FIGHT_SLOW = 1.3;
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
    + `<span class="pvdrop" data-tip="${dropTip(m).replace(/"/g, '&quot;')}"><img src="${ASSETS_DIR}/ui/tup_plunder.png" alt="" draggable="false">Drops</span>`
    + `<div class="pvbig">${mobIco(m, 192)}</div><div class="pvdet">`
    + `<div class="pvh"><span class="pvbon">${mobBTag(m)}</span><div class="pvnm"><b>${m.n}</b><span class="pvxp">+${mobXp(m)} XP${winTag(m)}</span></div><i></i></div>`   // po lewej bonusy XP / Gold (44 px), nazwa i XP za walkę na środku (poziom tylko na liście; % wygranej – tylko DEV)
    + `<div class="pvgrid">${ST.map(([n, ic, v]) => `<div class="pvst"><img src="${ASSETS_DIR}/${ic.includes('/') ? ic : 'skills/' + ic}.png" alt="" draggable="false"><span>${n}</span><b>${v}</b></div>`).join('')}</div>`
    + `<button class="pvgo" data-a="esel" data-i="${epick}"${off ? ' disabled' : ''}>FIGHT</button></div></div></div>`;
}
// ŚMIERĆ WROGA zaraz po ostatnim ciosie (po zamrożeniu klatki), a nie dopiero po powrocie bohatera; drugi raz się nie odpala
function killFx(f, mob, delay) { if (!f || deadMob === mob) return; deadMob = mob; setTimeout(() => { if (deadMob === mob && document.contains(f)) { f.classList.add('dead'); deathFx(f); } }, delay); }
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
function endExp() {   // zamyka ekran wyniku i oddaje niezebrany łup do plecaka
  if (expRes) deliverLoot(expRes.loot);
  delete me.pendLoot; expRes = null;
}
$('go').onclick = async ev => {
  if (fightOn) { if (!skipFight) { skipFight = true; $('go').disabled = true; doAttack(); } return; }   // AUTO w trakcie walki: gra dalej sama (ruchy wg Battle Plan), z animacjami, o 30% szybciej
  if (expRes && view == 'exp') { const fly = expRes.win ? [...document.querySelectorAll('[data-it^="loot:"]')].filter(c => c.offsetParent).map(c => ({ rect: c.getBoundingClientRect(), item: expRes.loot[+c.dataset.it.split(':')[1]] })).filter(x => x.item) : [];
    endExp(); setEsel(-1); setLastMob(null); render(); flyLoot(fly); return; }   // Collect: łup wlatuje do plecaka   // Collect (łup → plecak) / Back; lastMob = null → przy następnym wyborze pełne HP i tarcza
  const mob = curMob(); if (!mob || busy || fishing.active || Date.now() < cdEnd) return;
  if (view == 'dun' && dunCd(curDun().mobs.indexOf(mob)) > 0) return;   // loch: przerwa 1 h po wygranej
  { const need = view == 'exp' && ev ? seriesN() : 1; if (invFree() < need) { invFullMsg(need); return; } }   // PEŁNY PLECAK: walka się nie zaczyna (1 wolne miejsce na walkę, seria = tyle miejsc, ile walk)
  dunRes = null;   // nowa walka – stary napis VICTORY / DEFEAT znika
  // BATTLE SERIES: Auto na wyprawie z wybraną serią (2x–4x) = kilka walk z rzędu z tym samym przeciwnikiem, łup i nagrody zbierane razem
  const runs = view == 'exp' && ev ? seriesN() : 1; seriesTot = runs; seriesRun = 1;
  const allLoot = []; let totXp = 0, totGold = 0, wins = 0;
  deadMob = null; { const f = $('fm'); if (f) f.classList.remove('dead'); }   // nowa walka: wróg znowu widoczny
  setBusy(true); fightOn = true; skipFight = !!ev; $('log').innerHTML = '';   // kliknięcie Auto przed walką (ev) → walka od razu w trybie auto; start z ataku / umiejętności (bez ev) → ręcznie
  live = null;   // nowa walka – panel ℹ️ startuje od wartości bazowych
  // try/finally: nawet jeśli w trakcie walki pojawi się błąd, gra zawsze odblokuje klikanie (busy = false)
  try {
   for (let run = 0; run < runs; run++) {
    if (run) { deadMob = null; { const f = $('fm'); if (f) f.classList.remove('dead'); } seriesRun = run + 1; fightOn = true; skipFight = true; $('log').innerHTML = ''; live = null; renderDebuffs({}); renderPBuffs({}); (dpsHist = [], heroBackT = 0, setDps({}, 0)); await slp(700); }   // kolejna walka serii – od nowa, pełne HP
    render();
    const io = { sim: false, manual: true }; fightIo = io;
    { const sb = $('skillbar'); if (sb) sb.classList.add('fighting'); }   // w trakcie walki slot ataku jest szary poza Twoją turą   // manual: atak gracza dopiero po kliknięciu slotu 1 / klawisza 1 (symulacja szans – bez czekania)
    let lastBeat = performance.now();   // start walki = pierwszy takt: Auto czeka jeden takt przed pierwszym ciosem (pełne HP obu stron widać na starcie)   // TAKTY: każde zdarzenie walki (Twój ruch, ruch wroga, efekt) startuje równy takt po poprzednim
    for (const ms of fightGen(mob, io)) {
      const tempo = skipFight ? AUTO_SPEED : 1; fightTempo(tempo);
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
      const mb = expB ? mobB(mob) : {}, mbX = mb.x ? MOB_B_PCT : 0, mbG = mb.g ? MOB_B_PCT : 0;   // bonusy przeciwnika (+50% XP / złota, tylko wyprawa) – sumują się z Plunder / Battle Lore
      const xp = Math.round(xpOf(mob) * (1 + ((expB ? tupVal('lore') : 0) + mbX) / 100)), rewardGold = Math.round(mob.l * 3 * (1 + ((expB ? tupVal('plunder') : 0) + mbG) / 100));
      // po nagrodzie: 10% szansy na odblokowanie każdego zablokowanego kwadratu (działa od następnej walki)
      if (expB) { const B = me.mobB = me.mobB || {}, o = B[mob.n] = B[mob.n] || {}, nw = [];
        if (!o.x && Math.random() < MOB_B_CH) { o.x = 1; nw.push(`+${MOB_B_PCT}% XP`); }
        if (!o.g && Math.random() < MOB_B_CH) { o.g = 1; nw.push(`+${MOB_B_PCT}% gold`); }
        if (nw.length) { say(`<b>${mob.n}</b> bonus unlocked: ${nw.join(', ')}`, 'crit'); { const r = ($('fm') || document.body).getBoundingClientRect(); floatText(`<span style="color:#ffd36b">Bonus unlocked!</span><br><span style="font-size:14px;color:#fff">${nw.join(' · ')}</span>`, r.left + r.width / 2, r.top + 10, false, 700); } } }
      const gainXp = me.lvl >= MAX_LVL ? 0 : xp;   // na 80 poziomie XP już się nie zbiera
      holdGold = window.G_GLOBAL; holdXp = { lvl: me.lvl, xp: me.xp };   // panel Gold i pasek XP czekają na animację
      rwXp = gainXp; rwGold = rewardGold;
      window.G_GLOBAL += rewardGold; me.xp += gainXp; say(`<b>Victory!</b> ${gainXp ? `+${xp} XP, ` : ''}+${rewardGold} gold`);
      setTimeout(() => flyReward(rewardGold, gainXp), 60);   // animacja: złoto do panelu Gold, XP do paska doświadczenia (po odświeżeniu ekranu)
      while (me.lvl < MAX_LVL && me.xp >= xpNeed(me.lvl)) { me.xp -= xpNeed(me.lvl); me.lvl++; me.str += 1; me.dex += 1; me.con += 1; me.sp++;   /* awans: +1 do każdej statystyki (było +2) */ spDot = true; say(`<b>Level up: ${me.lvl}!</b> +1 skill point`, 'crit'); }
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
        if (!DEV || devFlag('dcd', false)) { me.dcd = me.dcd || {}; me.dcd[dKey(di)] = Date.now() + DUN_CD * (1 - tupVal('medic') / 100); }   // przerwa 1 h (Dungeon Explorer: −10% / poziom) dla tego przeciwnika (DEV: bez przerwy)
        if (di === dProgOf(dd)) { setDProgOf(dd, di + 1); dJustBeat = true; }   // pierwszy raz pokonany → następny zostanie wybrany po Back
      }
      // postęp w lokacji: pokonanie kolejnego przeciwnika odblokowuje następnego w tej samej lokacji
      { const li = ALL_LOCS.findIndex(l => l.mobs.includes(mob)); if (li >= 0) { const mi = ALL_LOCS[li].mobs.indexOf(mob); me.eprog = me.eprog || {}; if (mi === (me.eprog[li] || 0)) me.eprog[li] = mi + 1; } }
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
    fightIo = null; refreshAb();   // ABILITIES: po walce sloty znów normalne
    { const sb = $('skillbar'); if (sb) sb.classList.remove('fighting'); } atkQueued = false;
    fightOn = false; skipFight = false; fightTempo(1);
    setBusy(false); setCdEnd(Date.now() + 1000); render();
  }
};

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
    else if (it.startsWith('fixed:')) i = makeFixed(it.split(':')[1]);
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
  if (hint) html = html.replace(/^(<b[^>]*>.*?<\/b>(?:<span[^>]*>Unique<\/span>)?)(<br>)?/, `$1<div class="cmphint" style="margin:2px 0 6px">${hint}</div>`);
  const m = html.match(/<br>Value: ([^<]*)/);
  if (!m) return html;
  return html.replace(m[0], '') + `<div class="tfoot"><span class="tval">Value: ${m[1]} ${goldIco(16)}</span></div>`;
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
  return `<b class="t${i.r}">${i.name}</b>${uniqueTag(i)}${reqL}<br>${dmg}${dmg && st ? '<br>' : ''}${st}${setTip(i)}${setOf(i) ? '<br>' : ''}<br>Value: ${price(i)}`;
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
    if (parts[0] === 'inv') sell(+parts[1], sellB.getBoundingClientRect());   // upuszczony na Sell – monety lecą z przycisku Sell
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
    setView(targetView);
    setEloc(null); setEsel(-1); setDloc(null);
    if (targetView === 'craft') craftTab = 'scrolls';
    // automatyczna zmiana setu ekwipunku
    if (targetView === 'fish' || targetView === 'upgrade') setEquipPage(2);
    else if (targetView === 'exp') setEquipPage(1);
    render();
    return;
  }

  // wybór ryby do łowienia (zablokowane placeholdery nie mają data-fish)
  // zakładki Wytwarzania
  const ct = t.closest('[data-ctab]');
  if (ct) { craftTab = ct.dataset.ctab; craftQty = 1; render(); return; }
  // Crafting: wybór przepisu z listy i licznik ilości (− / + / Max)
  const cs = t.closest('[data-crsel]');
  if (cs) { if (craftSel[craftTab] !== cs.dataset.crsel) craftQty = 1; craftSel[craftTab] = cs.dataset.crsel; render(); return; }
  const cq = t.closest('[data-crq]');
  if (cq && !cq.disabled) { craftQty = cq.dataset.crq === 'max' ? 999 : craftQty + +cq.dataset.crq; render(); return; }

  // wybór aktu w bocznym menu Wyprawy
  const ac = t.closest('[data-act]');
  if (ac && !busy && !fishing.active) { setEact(+ac.dataset.act); setEloc(null); setEsel(-1); render(); return; }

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
    else if (a == 'dloc') { const d = +b.dataset.i || 0; if (dunLvlOk(d)) { setDloc(d); dfight = false; const pr = dProgOf(d), n = DUNS[d].mobs.length; dsel = pr < n && !fishing.active ? pr : -1; dview = Math.min(pr, n - 1); } }   // otwarcie: wybrany kolejny niepokonany
    else if (a == 'dsel') { const n = +b.dataset.i; dview = n; dsel = n <= dunProg() && !fishing.active ? n : -1; }   // każdy: podgląd dropów; walka z każdym pokonanym i kolejnym niepokonanym
    else if (a == 'dback') { const wasRaid = curDun().raid; setDloc(null); dsel = -1; dfight = false; if (wasRaid) setView('raid'); }   // z raidu wraca do zakładki Raids
    else if (a == 'rloc') { const d = +b.dataset.i; if (dunLvlOk(d)) { setView('dun'); setDloc(d); dfight = false; const pr = dProgOf(d), n = DUNS[d].mobs.length; dsel = pr < n && !fishing.active ? pr : -1; dview = Math.min(pr, n - 1); } }   // RAIDS: otwarcie raidu
    else if (a == 'dfight') {   // Fight pod Special drops: karta lochu zamienia się w walkę i walka startuje od razu
      if (dsel >= 0 && dsel === Math.min(dview, curDun().mobs.length - 1) && !dunCd(dsel) && !fishing.active) { dfight = true; render(); setTimeout(() => $('go').onclick(), 0); return; }
    }
    else if (a == 'dfback') {   // Back z walki → z powrotem lista przeciwników i dropy
      dfight = false; dunRes = null;
      dJustBeat = false;   // po pokonaniu zostaje wybrany TEN SAM przeciwnik – na następnego gracz klika sam
    }
    render(); return;
  }

  const pl = t.plus || t.closest('.plus');
  if (pl) { buy(pl.dataset.k); return; }

  const c = t.closest('.cell[data-n]');
  if (c) { return sellMode ? sell(+c.dataset.n) : equip(+c.dataset.n); }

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
  me.sp += refund; spDot = true;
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
['fish_carp', 'fish_cod', 'fish_catfish', 'fish_barracuda', 'fish_anglerfish', 'fish_shark', 'fish_leviathan'].forEach((k, n) => matI(5101 + n, k));
['eye_of_cod', 'catfish_scale', 'barracuda_fang', 'light_of_anglerfish', 'pearl_of_the_deep', 'shark_fin'].forEach((k, n) => matI(5201 + n, k));
matI(5301, 'upgrade_token');   // 53xx – tokeny (nagrody z questów)
['str', 'dex'].forEach((k, n) => regI(6001 + n, 'Scroll', SCROLLS[k].name, () => ({ isScroll: true, kind: k, name: SCROLLS[k].name, val: 0, noSell: true, qty: 1 }), { scroll: k, stack: true }));
const DISH_KEYS = ['cooked_carp', 'cooked_cod', 'grilled_catfish', 'steamed_barracuda', 'anglerfish_stew', 'shark_steak', 'abyssal_broth'];
DISH_KEYS.forEach((k, n) => regI(6101 + n, 'Food', DISHES[k].name, () => makeDish(k), { food: k, stack: true }));
DISH_KEYS.forEach((k, n) => regI(6201 + n, 'Recipe', RECIPES[k].name, () => makeRecipe(k), { recipe: k }));
['seasoned_cap', 'seasoned_parka', 'seasoned_wellies', 'seasoned_lantern', 'hunter_helmet', 'hunter_parka', 'hunter_wellies', 'hunter_lantern', 'tide_ring']
  .forEach((k, n) => regI(6301 + n, 'Crafting Design', makeDesign(k).name, () => makeDesign(k), { design: k }));
regI(6310, 'Crafting Design', makeDesign('rod').name, () => makeDesign('rod'), { design: 'rod' });   // projekt wędki Stick and String (Forest, 5%, jednorazowo)
regI(6401, 'Other', GUIDE.name, () => ({ isGuide: 1, sl: 'guide', r: GUIDE.r, name: GUIDE.name, qty: 1, val: GUIDE.val, s: {} }), { guide: true, stack: true });
regI(6402, 'Other', CHEST.name, () => makeChest(), { chest: true, stack: true });
regI(6403, 'Other', BANNER.name, () => makeBanner(), { banner: true });   // War Banner – Battle Series +1
regI(6405, 'Other', BAG.name, () => makeBag(), { bag: true });   // Light Bag – +5 miejsc w plecaku (6404 Backpack Strap – usunięty, zarezerwowane)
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
  if (i.isBag) return 6405;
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
  document.head.insertAdjacentHTML('beforeend', '<style>#devpbtn{position:fixed;left:126px;bottom:12px;z-index:60;font-weight:700;font-size:14px}#devpanel{position:fixed;left:12px;bottom:52px;z-index:61;width:300px;max-height:calc(100vh - 70px);overflow:auto;background:var(--card);border:2px solid var(--ac);border-radius:12px;padding:10px 12px;box-shadow:0 6px 24px #0007;font-size:14px}#devpanel h4{margin:10px 0 6px;font-size:14px;text-transform:uppercase;letter-spacing:.06em;color:var(--ac)}#devpanel .dvrow{display:flex;flex-wrap:wrap;gap:5px;align-items:center}#devpanel button{font-size:14px;padding:3px 8px;background:var(--ac);color:var(--on-ac);border-color:var(--ac);font-weight:700}#devpanel button:disabled{opacity:.5}#devpanel label{display:flex;align-items:center;gap:6px;margin:3px 0;cursor:pointer}#devpanel .dvgrid{display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center}#devpanel input[type=number],#devpanel select{width:100%;box-sizing:border-box;padding:2px 4px;font:inherit}</style>');
  const pb = document.createElement('button'); pb.id = 'devpbtn'; pb.textContent = 'Panel'; document.body.appendChild(pb);
  let open = false;
  const setFlag = (k, v) => { try { localStorage.setItem(PANEL_KEY + k, v ? '1' : '0'); } catch (e) {} };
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
      + `<h4>Balance</h4><div class="dvrow"><button data-dva="sim">Battle simulator</button><small style="color:var(--mut)">win chance and time vs act 1</small></div>`
      + `<h4>Enemies</h4><label><input type="checkbox" data-dvf="onehp"${devFlag('onehp', true) ? ' checked' : ''}> 1 HP enemies</label>${DEV ? `<label><input type="checkbox" data-dvf="dcd"${devFlag('dcd', false) ? ' checked' : ''}> Dungeon cooldowns (1 h)</label>` : ''}`
      + `<h4>Character</h4><div class="dvgrid"><span>Level</span>${num('lvl', me.lvl)}<span>Gold</span>${num('gold', Math.floor(window.G_GLOBAL))}<span>Strength</span>${num('str', me.str)}<span>Dexterity</span>${num('dex', me.dex)}<span>Vitality</span>${num('con', me.con)}<span>Skill Points</span>${num('sp', me.sp)}</div>`
      + `<div class="dvrow" style="margin-top:6px"><button data-dva="apply">Apply</button><small style="color:var(--mut)">base stats, without items</small></div>`;
  };
  pb.onclick = () => { open = !open; draw(); };
  document.addEventListener('click', e => {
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
      const name = `arena_save_lv${me.lvl}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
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
    if (e.target.id === 'dvfile' && e.target.files[0]) {   // import: wczytanie pliku, nadpisanie zapisu DEV i restart gry
      const f = e.target.files[0], rd = new FileReader();
      rd.onload = () => {
        try { JSON.parse(rd.result); } catch (er) { alert('This file is not a valid Arena save.'); return; }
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
  const rr = document.querySelector('#quest-side .qreroll');   // okienko „All quests completed”: odliczanie na przycisku, po czasie – aktywny NEW QUESTS
  if (rr) { if (Date.now() >= me.quests.t) { if (rr.disabled) renderQuestSide(); } else rr.querySelector('[data-qrr]').textContent = fmtCd(me.quests.t - Date.now()); return; }
  const e = document.querySelector('#quest-side [data-questcd]'); if (!e) return;
  if (Date.now() >= me.quests.t) { if (!e.querySelector('.qreset')) e.innerHTML = questHead(); return; }
  e.textContent = fmtCd(me.quests.t - Date.now());
}, 1000);
// LOCH: co sekundę odliczanie przerw na kafelkach i przycisku walki; po końcu przerwy – pełne odświeżenie
setInterval(() => {
  if (view != 'dun' || dloc == null || busy) return;
  let ended = false;
  document.querySelectorAll('#body-dun .dcd').forEach(e => { const ms = dunCd(+e.dataset.cd); if (ms <= 0) ended = true; else e.textContent = fmtCd(ms); });
  const go = $('go'), m = curMob();
  if (m && dsel >= 0) { const ms = dunCd(dsel); if (ms > 0) go.textContent = `Next fight in ${fmtCd(ms)}`; else if (go.textContent.startsWith('Next fight')) ended = true; }   // przerwa właśnie minęła – jednorazowe odświeżenie (wcześniej: co sekundę, bo przycisk ma teraz napis Auto)
  if (ended) render();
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
  offlineLog = { pedia: [] }; sayMute = true;
  try { fishTick(end, true); } finally { sayMute = false; }
  const pedia = offlineLog.pedia; offlineLog = null; fxQueue = [];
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
    + '.clsc{position:relative;width:170px;min-height:260px;padding:14px 12px;box-sizing:border-box;border:4px solid #111;border-radius:8px;background:var(--bg);display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer;transition:transform .12s,box-shadow .12s}'
    + '.clsc:not(.lock):hover{transform:translateY(-3px)}'
    + '.clsc.on{border-color:var(--corner);box-shadow:0 0 0 3px var(--corner),0 0 18px var(--corner)}'   // wybrana klasa: złota ramka
    + '.clsc b{font-size:18px}.clsc small{color:var(--mut);font-size:14px;line-height:1.35}'
    + '.clsc.lock{cursor:not-allowed;transform:scale(.92)}.clsc.lock>*{opacity:.45}.clsc.lock>img{opacity:.6;filter:grayscale(1)}'   // zablokowana klasa: szara, mniejsza, przygaszona
    + '.clsc .clk{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-8deg);white-space:nowrap;padding:4px 10px;font-size:14px;font-weight:800;letter-spacing:.1em;color:#fff;background:#2a2430;border:2px solid #111;border-radius:3px;box-shadow:0 2px 0 rgba(0,0,0,.4);opacity:1}'   // pieczątka COMING SOON na środku karty
    + '.clsname{display:flex;flex-direction:column;align-items:center;gap:6px;margin:0 0 18px}.clsname label{font-size:14px;font-weight:700;letter-spacing:.08em;color:var(--mut);text-transform:uppercase}'
    + '#clsnm{width:260px;padding:8px 12px;font:700 18px inherit;font-family:inherit;text-align:center;color:var(--tx);background:var(--bg);border:3px solid #111;border-radius:8px;outline:none}#clsnm:focus{border-color:#111;box-shadow:none}'
    + '#clsnm#clsnm{width:420px;height:60px;padding:0 14px 4px;font-size:32px!important;line-height:1}'   // większe pole imienia: tekst 32 px (2× m6x11), mieści 16 znaków
    + '#clsok{font-size:16px;font-weight:700;padding:6px 26px;background:var(--ac);color:var(--on-ac);border-color:var(--ac)}#clsok:disabled{opacity:.4;cursor:default}'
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
    + '#uied button{all:unset;cursor:pointer;white-space:nowrap;padding:3px 8px;background:#3a2b1f;border:1px solid #000;box-shadow:inset 0 0 0 1px #5e4930;color:#f1e5cc;font-size:13px}#uied button:hover{background:#4a3a24}#uied button.on{background:#c8962e;color:#2a1808}'
    + '#uied button::before{display:none!important}#uied select,#uied textarea{width:100%;box-sizing:border-box;background:#120d08;color:#f1e5cc;border:1px solid #5e4930;font-size:12px}#uied textarea{height:110px;margin-top:6px}'
    + '#uied input[type=color]{width:36px;height:24px;padding:0;border:1px solid #000;background:none}#uied input[type=number]{width:56px;box-sizing:border-box;padding:2px 4px;background:#120d08;color:#f1e5cc;border:1px solid #5e4930;font:inherit;font-size:13px}#uied hr{border:0;border-top:1px dashed #5a4c32;margin:8px 0}'
    + '#uied-hl i.gl{border:0;background:#ff3ea5;box-shadow:0 0 0 1px #0006}#uied-hl i.gm{border:0;background:none;color:#ff3ea5;font:11px/1 monospace;text-shadow:1px 1px 0 #000;white-space:nowrap}#uied-hl{position:fixed;inset:0;pointer-events:none;z-index:299}#uied-hl i{position:fixed;box-sizing:border-box;border:2px solid #ffd23c;box-shadow:0 0 0 1px #000}#uied-hl i.hv{border:2px dashed #7fd6ff}'
    + 'body.uied-on,body.uied-on *{cursor:crosshair!important}body.uied-on #uied,body.uied-on #uied *{cursor:default!important}body.uied-on #uied button{cursor:pointer!important}'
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
const TITLE_BG = { img: ASSETS_DIR + '/ui/fight/bg_arena.png', w: 240, h: 160, top: 25 };   // top: ile pikseli (natywnych) góry ściany ucinamy
const TRASH_SVG = '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" width="24" height="24"><path fill="currentColor" d="M2 0h4v1h2v1H0V1h2zM1 3h6v5H1zM2 4v3h1V4zm3 0v3h1V4z"/></svg>';
const fmtPlayed = ms => { const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
const fmtAgo = t => { if (!t) return ''; const d0 = new Date(); d0.setHours(0, 0, 0, 0); const days = Math.ceil((d0 - t) / 864e5);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`; };
const CLASP = n => `url(${ASSETS_DIR}/ui/stats/${n}.svg)`;
// wspólne style (klasa .tscr = ekran startowy i panel pauzy) – wstawiane raz
let tscrCss = false;
function addTscrCss() {
  if (tscrCss) return; tscrCss = true;
  document.head.insertAdjacentHTML('beforeend', '<style>'
    + '.tscr{position:fixed;inset:0;z-index:10000;overflow:hidden;color:var(--tx);font-family:"Pixelify Sans",sans-serif;user-select:none}'
    + '.tscr [hidden]{display:none!important}'   // menu / lista slotów przełączane atrybutem hidden
    + '.tscr .tb{position:relative;display:flex;align-items:center;justify-content:center;width:380px;height:min(64px,6vh);min-height:48px;padding:0;font:600 26px "Pixelify Sans",sans-serif;color:#f1e5cc;letter-spacing:1px;cursor:pointer;'
    + 'background:linear-gradient(#3a2b1e,#2a1f15);border:3px solid #000;border-radius:0;box-shadow:inset 0 0 0 2px #5a4632,inset 0 -6px 0 #1c140d,0 4px 0 #000}'
    + '.tscr .tb:hover{color:#fff;box-shadow:inset 0 0 0 2px #c4a170,inset 0 -6px 0 #1c140d,0 4px 0 #000}'
    + '.tscr .tmenu .tb:hover::before{content:"";position:absolute;left:28%;border:9px solid transparent;border-left:12px solid #ecd29c;margin-left:-12px}'   // strzałka przy najechaniu (menu)
    + '.tscr .tb:active{transform:translateY(2px);box-shadow:inset 0 0 0 2px #c4a170,inset 0 -4px 0 #1c140d,0 2px 0 #000}'
    + '.tscr .tb.main{color:#1a1206;font-size:30px;background:linear-gradient(#e6c88e,#c4a170);box-shadow:inset 0 0 0 2px #f6e2b4,inset 0 -6px 0 #9a7a48,0 4px 0 #000}'
    + '.tscr .tb.main:hover{background:linear-gradient(#f0d8a4,#d2b07c)}.tscr .tmenu .tb.main:hover::before{border-left-color:#1a1206}'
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
    + `<p><b>Arena</b><br>Game design and code: Veyrill</p>`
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
    + '#title .tbg{position:absolute;inset:0;background-repeat:no-repeat;image-rendering:pixelated}'
    + '#title .tvig{position:absolute;inset:0;background:radial-gradient(ellipse 60% 70% at 50% 55%,rgba(0,0,0,0) 0,rgba(0,0,0,.55) 70%,rgba(0,0,0,.85) 100%)}'
    + '#title .tin{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(5vh,54px)}'
    + '#title .tlogo{width:auto;text-align:center;padding-left:6px;font:700 min(150px,14vh)/1 Silkscreen,monospace;color:#ecd29c;letter-spacing:6px;text-shadow:6px 6px 0 #000,-4px 0 0 #000,4px 0 0 #000,0 -4px 0 #000,0 4px 0 #000,10px 12px 0 rgba(0,0,0,.5)}'
    + '#title .tsub{margin-top:min(2vh,22px);text-align:center;padding-left:8px;font:700 min(26px,2.4vh) Silkscreen,monospace;color:#c4a170;letter-spacing:8px;text-shadow:3px 3px 0 #000}'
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
    + '#title .tslot.empty .tport{opacity:.6}'
    + '#title .ttx{flex:1;font-size:21px;line-height:1.5;color:#f1e5cc}#title .ttx .tnm{font:600 34px "Pixelify Sans",sans-serif;color:#ecd29c;line-height:1.25}#title .ttx i{font-style:normal;color:#b3a083}'
    + '#title .tslot.empty .tnm{color:#b3a083}'
    + '#title .tbt{display:flex;gap:12px}#title .tslot .tb{height:56px;min-height:0;font-size:24px}#title .tslot .tb.main{width:200px;font-size:26px}#title .tslot .tb.new{width:268px}'
    + '#title .tback{position:absolute;left:60px;bottom:50px;width:200px;height:56px;min-height:0;font-size:24px}'
    + '</style>');
  // (tytuł: width:auto – bez tego dziedziczył szerokość 90 px z logo górnego paska i wystawał w prawo; padding-left = letter-spacing, żeby napis był na środku)
  const ov = document.createElement('div'); ov.id = 'title'; ov.className = 'tscr';
  ov.innerHTML = `<div class="tbg"></div><div class="tvig"></div><div class="tin">`
    + `<div><div class="tlogo">ARENA</div><div class="tsub">A COZY PIXEL RPG</div></div>`
    + `<div class="tmenu"><button class="tb main" data-t="play">Play</button><button class="tb" data-t="set">Settings</button>`
    + `<button class="tb" data-t="cred">Credits</button>${window.arenaApp ? '<button class="tb" data-t="quit">Quit</button>' : ''}</div></div>`
    + `<div class="tslots" hidden></div><div class="tver">${GAME_VER}${DEV ? ' · DEV' : ''}</div>`;
  document.body.appendChild(ov);
  const menu = ov.querySelector('.tin'), slots = ov.querySelector('.tslots'), W = tscrWins(ov);
  // tło: najmniejsza całkowita skala, która przykrywa okno (po ucięciu góry ściany)
  const bg = ov.querySelector('.tbg');
  const fit = () => { const W = innerWidth, H = innerHeight, B = TITLE_BG;
    const k = Math.max(Math.ceil(W / B.w), Math.ceil(H / (B.h - B.top)));
    bg.style.backgroundImage = `url(${B.img})`; bg.style.backgroundSize = `${B.w * k}px ${B.h * k}px`;
    bg.style.backgroundPosition = `${Math.round((W - B.w * k) / 2)}px ${-B.top * k}px`; };
  fit(); addEventListener('resize', fit);
  // lista slotów (rysowana od nowa po każdej zmianie, np. usunięciu postaci)
  const drawSlots = () => {
    slots.innerHTML = `<div class="thd">SELECT CHARACTER</div><div class="tlist">${Array.from({ length: SAVE_SLOTS }, (_, i) => { const n = i + 1, s = slotInfo(n);
      if (!s) return `<div class="tslot tframe empty"><div class="tsn">${n}</div><div class="tport"><b>+</b></div>`
        + `<div class="ttx"><div class="tnm">Empty slot</div><i>Start a new adventure</i></div><div class="tbt"><button class="tb new" data-t="slot" data-n="${n}">New Character</button></div></div>`;
      const cls = s.cls[0].toUpperCase() + s.cls.slice(1), ago = fmtAgo(s.t);
      return `<div class="tslot tframe"><div class="tsn">${n}</div><div class="tport"><img src="${ASSETS_DIR}/hero/hero_${esc(s.cls)}.png" alt="" draggable="false"></div>`
        + `<div class="ttx"><div class="tnm">${esc(s.name)}</div><i>Level</i> ${s.lvl} ${cls} <i>· Act ${s.act}${s.loc ? ' · ' + esc(s.loc) : ''}</i><br><i>Played ${fmtPlayed(s.played)}${ago ? ' · ' + ago : ''}</i></div>`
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
