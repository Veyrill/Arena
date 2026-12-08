// generowanie przedmiotów, ikony, dymki, drzewko Passives, nawigacja, dropy
import { NAME_SPRITE, curMob, seriesMax, unl } from './quests.js';
import { isCraftEq, $, AMULET_SPRITES, ASSETS_DIR, BAG, BANNER, BOOTS_SPRITES, COOK_QTY, DESIGN_IMG, DISHES, FOOD_MIN, GLOVES_SPRITES, GUIDE, LAY_NEW, RECIPES, ROD_DESIGN_CH, ROD_DESIGN_GOLD, SCROLLS, SHIELD_SPRITES, UNLOCK, actsOn, armorSprite, BAGS, bagDrops, bagOf, markBag, bannerAct, bannerDropOk, cookLvlOk, dishIco, gearRecipeOf, giveMat, helmSprite, invCap, knowsRecipe, makeBag, makeBanner, ringSprite, scrollIco, scrollKind, trinketSprite, uiIco, weaponSprite } from './core.js';
import { TUT_CARP, fxLayer, knowsDesign, makeDesign, pediaCount, rodDesignInPool } from './fishing_fx.js';
import { chestIco, fxLines, isBoss, pediaLine, setOf, setTip } from './fishing_bonus.js';
import { bestBeatenMob, dfight, price, showLastFight } from './abilities.js';
import { render, say } from './render.js';
import { diffColor } from './combat.js';
import { dunRes, expRes, fightOn, mobIco } from './fight.js';
import { CENTER_MAX, xpNeedOf, makeFixed, CRAFT_EQ, CRAFT_EQ_CH, CRAFT_EQ_CH_LOC, ACTS, ACT_START, ALL_LOCS, FISH, FISH_LOCKED, FISH_SETS, FIXED_ITEMS, I, LOCS, MATS, P, R, RAR, SL, ST, UNIQUES, UPG, namesFor } from '../data.js';
import { ENEMY_HP, HP_MUL, buffDexEnd, buffStrEnd, busy, currentZoom, der, eact, fishing, foodBuff, inv, locUnlocked, me, mstats, panMoved, panX, panY, setPanX, setPanY, setView, upgTree, view } from '../state.js';
import { ROD_TIERS, canFish, fishPower, hasRod } from '../fishing.js';
import { armorRed } from '../combat.js';
import { nodeFx, nodeSnd } from '../skillfx.js';   // efekt i dźwięk kupna rangi w Passives
// OBRAŻENIA BRONI: średnia = (5 + poziom × 1.5) × 1.3 × losowo 0.8–1.2; ROZRZUT losowy: max = min × 1.05…1.9
// (np. 34-36 albo 34-65 przy tym samym poziomie). Średnia nie zależy od rozrzutu – wąska broń ma wyższe minimum, szeroka niższe.
function wpnDmg(lvl) { const avg = (5 + lvl * 1.5) * 1.3 * 0.9 * R(0.8, 1.2),   /* ×0.9: broń −10% obrażeń (poza bronią z lochów) */ k = R(1.05, 1.9), mn = 2 * avg / (1 + k); return [Math.max(1, Math.round(mn)), Math.max(2, Math.round(mn * k))]; }   // deklaracja funkcji – dostępna też w migracji na górze pliku
const ARM_TIER = [1, 1.8, 2.8, 4.2, 5.9];
const WPN_RAR = [1, 1.05, 1.12, 1.2, 1.3];   // mnożnik obrażeń broni za rzadkość: common, uncommon, rare, epic, legendary (tylko nowe przedmioty; stare bronie bez zmian)   // mnożnik pancerza za rzadkość: common, uncommon, rare, epic, legendary
// AKT PRZEDMIOTU (tylko wygląd): akt lokacji przeciwnika; przeciwnik spoza wyprawy (loch) / brak → akt najlepszego pokonanego przeciwnika
const actOfMob = m => { const li = m ? ALL_LOCS.findIndex(l => l.mobs.includes(m)) : -1; return li < 0 ? (m === bestBeatenMob() ? 0 : actOfMob(bestBeatenMob())) : ACT_START.filter(s => s <= li).length - 1; };
const ACC_SL = ['ring', 'amulet', 'trinket'];   // akcesoria (bez pancerza i obrażeń)
const pickW = L => { let x = Math.random() * L.reduce((a, [, w]) => a + w, 0); for (const [k, w] of L) if ((x -= w) < 0) return k; return L[L.length - 1][0]; };   // losowanie z wagami [[klucz, waga], …]
function mk(pool, fSl, fBase, act, accW = 1) {   // fSl / fBase = wymuszony slot i nazwa bazowa (spawn po ID w panelu DEV); act = akt (0 = akt 1) – decyduje o nazwie i grafice
  // accW = waga slotów Ring / Amulet / Talisman przy ZIELONYM (Uncommon) przedmiocie – reszta slotów ma wagę 1 (Forest i Graveyard: ACC_W)
  let r = Math.min(4, P(pool)), sl = fSl || (r === 1 && accW !== 1 ? pickW(Object.keys(SL).map(k => [k, ACC_SL.includes(k) ? accW : 1])) : P(Object.keys(SL)));   // losowe przedmioty: maks. legendarne – mityczne są tylko unikaty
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
document.head.insertAdjacentHTML('beforeend', '<style>.tile{position:relative}.arena>div:last-child{position:relative}.mlvl{position:absolute;top:4px;right:6px;font-size:14px;font-weight:700;color:var(--mut);line-height:1}.mlvl.b{color:#e0524a}.tile.mlock{filter:grayscale(1);opacity:.45;cursor:url(assets/ui/cursor_t1.png) 1 1,default}.mwin{position:absolute;bottom:4px;right:6px;font-size:14px;font-weight:800;line-height:1}.arena .mlvl{top:-2px;right:0}.dunwrap{display:flex;gap:12px;align-items:stretch;margin-top:8px}.dundrops{flex:1;min-width:0;border:1px solid var(--bd);border-radius:10px;padding:10px 12px;min-height:200px;display:flex;flex-direction:column}.dunlore{margin:12px 0 10px;padding-top:10px;border-top:1px solid var(--bd);font-size:14px;line-height:1.5;font-style:italic;color:#b08d57}.bkac{background:var(--ac);color:var(--on-ac);border-color:var(--ac);font-weight:700}.dunmobs{display:flex;flex-direction:column;gap:8px;width:190px;flex:none}.tile.dmob{min-height:96px}.tile.dmob .ic{font-size:40px}.tile.dmob.dlock{filter:grayscale(1);opacity:.45}.tile.dmob.dcool{opacity:.7}.tile.dmob.dcool small{color:var(--ac);font-weight:700}.cell.noreq::before{content:"";position:absolute;inset:0;border-radius:6px;background:rgba(217,75,75,.38);box-shadow:inset 0 0 10px rgba(217,75,75,.8);pointer-events:none;z-index:1}.dfbtn{display:block;margin:auto auto 0;flex:none;min-width:96px;padding:5px 14px;font-weight:800;font-size:14px;background:var(--ac);color:var(--on-ac);border-color:var(--ac)}.dfbtn:disabled{opacity:.55}#dunfight-slot{margin-top:8px}#dunfight-slot #fightbox{border:0;box-shadow:none;padding:0;margin:0}.dunline{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--bd);font-size:14px}@media(max-width:600px){.dunwrap{flex-direction:column}.dunmobs{width:100%}}</style>');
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
// DYMEK SPRZĘTU (wariant B): nagłówek z ikoną w ramce w kolorze rzadkości, obok nazwa i typ (Weapon, Helmet…).
// Znacznik <!--ghd--> = koniec nagłówka: moveVal (fight.js) wstawia tam podpowiedź „Hold Shift to compare” i rozpoznaje po nim dymek sprzętu (styl w index.html).
const gearHead = i => `<div class="ghd"><div class="gic t${i.r}">${sizeIco(i, 48)}</div><div><b class="t${i.r}">${i.name}</b>${uniqueTag(i)}<span class="gty">${SL[i.sl] ? SL[i.sl][1] : ''}</span></div></div><!--ghd-->`;
const reqLine = i => i.req ? `<span style="color:${me.lvl >= i.req ? 'var(--tx)' : 'var(--lack)'}">Requires level ${i.req}</span><br>` : '';
const cardRaw = i => i.mat ? `<b class="t${i.r || 0}">${i.name}${i.qty > 1 ? ' ×' + i.qty : ''}</b><br>Material${MATS[i.sl].desc ? '<br>' + MATS[i.sl].desc : ''}<br>Source: ${MATS[i.sl].source}<br>Value: ${price(i)}` :
  i.isBag ? `<b class="t${i.r}">${i.name}</b><br>Use: <span class="t1" style="font-weight:700">+${bagOf(i).slots} backpack slots</span> (${invCap() === Infinity ? 'unlimited' : invCap() + ' → ' + (invCap() + bagOf(i).slots)})<br><small style="color:var(--mut)">Click to use</small>` :
  i.isBanner ? `<b class="t${i.r}">${i.name}</b><br>Use: Battle Series ${seriesMax() >= BANNER.max + 1 ? '<span style="color:var(--mut)">already at maximum (x' + seriesMax() + ')</span>' : `x${seriesMax()} → <b class="t1" style="display:inline">x${seriesMax() + 1}</b>`}<br><span style="color:var(--mut)">Auto fights several times in a row (buttons next to Auto, Expedition only). Loot is collected together at the end.</span><br>Value: ${price(i)}` :
  i.isGuide ? `<b class="t${i.r}">${i.name}${i.qty > 1 ? ' ×' + i.qty : ''}</b><br>Use: gain 1 Fishing Skill Point<br><span style="color:var(--mut)">Spend it in the Fishing Skill Tree</span><br>Value: ${price(i)}` :
  i.isScroll ? `<b class="t2">${i.name}</b>${i.qty > 1 ? ' ×' + i.qty : ''}<br>Increases ${SCROLLS[scrollKind(i)].stat} by 10% for 30 minutes<br>Cannot be sold` :
  i.isDesign ? `<b class="t${i.r}">${i.name}</b><br>Crafting Design<br>Use: learn to craft (Crafting → ${isCraftEq(i.kind) ? 'Gear' : 'Fishing'})${designTip(i.kind)}${knowsDesign(i.kind) ? '<br><span style="color:var(--mut)">Already learned</span>' : ''}<br><br>Value: ${price(i)}` :
  i.isChest ? `<b class="t${i.r}">${i.name}</b><br>Chest<br><span style="color:#3fdc3f">Use: open to get 1–3 kinds of fish, 5–10 each</span><br><span style="color:#3fdc3f">20% chance: 1 fish material</span><br><span style="color:var(--mut)">Only fish (and their materials) you have caught at least once.</span><br>Value: ${price(i)}` :
  i.isFood ? `<b class="t${i.r}">${i.name}</b><br>Food<br><span style="color:#3fdc3f">Use: +${DISHES[i.kind].hp}% max Health for ${FOOD_MIN} minutes</span><br><span style="color:var(--mut)">Only one food buff can be active.</span><br>Value: ${price(i)}` :
  i.isRecipe ? `<b class="t${i.r}">${i.name}</b><br>Recipe<br>Use: learn to cook (Cooking)<br><br><b class="t${i.r}" style="display:inline">${DISHES[i.kind].name}</b><br>Ingredients: ${COOK_QTY}× ${MATS[DISHES[i.kind].fish].name}<br><span style="color:${cookLvlOk(i.kind) ? 'var(--tx)' : 'var(--lack)'}">Requires Cooking level ${DISHES[i.kind].lvl}</span>${knowsRecipe(i.kind) ? '<br><span style="color:var(--mut)">Already learned</span>' : ''}<br><br>Value: ${price(i)}` :
  i.unique ? `<b class="t${i.r}">${i.name}</b>${uniqueTag(i)}<br>${i.isFishGear ? 'Fishing ' : ''}${SL[i.sl] ? SL[i.sl][1] : ''}<br>FP: <b class="t2" style="display:inline">${i.fp || 0}</b>${fxLines(i)}<br>Value: ${price(i)}${quoteLine(i)}` :
  i.isFishGear && i.sl !== 'weapon' ? `<b class="t${i.r}">${i.name}</b>${uniqueTag(i)}<br>FP: <b class="t2" style="display:inline">${i.fp || 0}</b>${fxLines(i)}${setTip(i)}${setOf(i) ? '<br>' : ''}<br>Value: ${price(i)}${quoteLine(i)}` :
  i.isFishGear ? `<b class="t${i.r}">${i.name}</b>${uniqueTag(i)}<br>FP: <b class="t2" style="display:inline">${i.fp || 0}</b>${fxLines(i)}<br>Value: ${price(i)}${quoteLine(i)}` :
  `${gearHead(i)}${reqLine(i)}${dl(i)}${stxt(i.s)}${setTip(i)}${setOf(i) ? '<br>' : ''}<br>Value: ${price(i)}`;

// SKILL POINTS: każdy skill w drzewku kosztuje dokładnie 1 skill point (złoto nie jest już używane)
const SKILL_COST = 1;
const MAX_LVL = 80;
// XP NA AWANS: płynna krzywa z data.js (xpNeedOf) – Lv1: 60 (2 × Lynx), Lv10: 680, Lv30: 2740, Lv79: 7950
const xpNeed = xpNeedOf;
window.buyUpg = (id) => {
  if (busy || panMoved || me.sp < SKILL_COST || (id === 'centerHp' && upgTree.centerHp >= CENTER_MAX)) return;
  me.sp -= SKILL_COST;
  if (id === 'centerHp') {
    upgTree.centerHp = (upgTree.centerHp || 0) + 1;   // Battle Ready: +1 ranga (maks. CENTER_MAX)
  } else {
    upgTree.nodes[id] = 1;
  }
  render();
  if (id === 'centerHp') nodeBuyFx('center', upgTree.centerHp, upgTree.centerHp >= CENTER_MAX);   // mocniejszy efekt przy 3/3
  else nodeBuyFx(id, 1, true);
};

// czy węzeł jest kupiony; 'center' = Battle Ready (ranga trzymana osobno w upgTree.centerHp)
const hasNode = id => id === 'center' ? upgTree.centerHp > 0 : !!upgTree.nodes[id];
// RANGI: upgTree.nodes[id] = kupiona ranga (0..max). maxOf = liczba rang noda (domyślnie 1).
const rankOf = id => id === 'center' ? (upgTree.centerHp || 0) : (upgTree.nodes[id] || 0);
const maxOf = id => id === 'center' ? CENTER_MAX : ((UPG.find(u => u.id === id) || {}).max || 1);
const isMaxed = id => rankOf(id) >= maxOf(id);
// opis noda dla danej rangi (d może być tekstem albo funkcją rangi)
const descAt = (n, r) => typeof n.d === 'function' ? n.d(Math.max(1, r)) : n.d;
// wymagania: poprzedni node WYMAKSOWANY (req) albo co najmniej reqN wymaksowanych z listy reqAny (Death Sentence: 2 z 3)
const reqOk = n => n.reqAny ? n.reqAny.filter(isMaxed).length >= (n.reqN || 1) : (!n.req || isMaxed(n.req));

// zwrot przy resecie: po 1 skill poincie za każdą kupioną rangę (łącznie z Battle Ready)
const skillRefund = () => ((upgTree.centerHp || 0) + UPG.reduce((a, n) => a + (upgTree.nodes[n.id] || 0), 0)) * SKILL_COST;   // 1 SP za każdą rangę

window.buyNode = id => {
  if (panMoved || busy) return;
  const node = UPG.find(n => n.id === id), T = upgTree.nodes;
  // wymagany wymaksowany poprzedni node, ranga poniżej maksimum, co najmniej 1 skill point
  // nody bez działania (ph: „Coming soon” i puste „Locked”) też przyjmują punkty – na razie bez efektu, ranga się zapisuje
  if (!node || isMaxed(id) || !reqOk(node) || me.sp < SKILL_COST) return;
  me.sp -= SKILL_COST;
  T[id] = (T[id] || 0) + 1;   // +1 ranga
  render();
  nodeBuyFx(id, T[id], isMaxed(id), node.pt, node.k === 's' ? Object.keys(node.eff || {})[0] || 'str' : null);
};
// EFEKT KUPNA RANGI (skillfx.js): wybuch C na nodzie w kolorze ścieżki + dźwięk S3.4; big = wymaksowany (mocniejszy efekt i dźwięk)
// st = statystyka małego noda (str / dex / con): wtedy lekki efekt (połowa wybuchu, bez trzęsienia) i dźwięk M4 „Mały puf”
const NODE_COL = { war: '#e3b452', ber: '#e0483a', exe: '#a35ae0', gua: '#4f96e8' };   // jak FAN_COL w render.js
function nodeBuyFx(id, rank, big, pt, st) {
  nodeSnd(rank, big, st);
  const el = document.querySelector(`#treeContent [data-id="${id}"]`); if (el) nodeFx(el, big, NODE_COL[pt] || NODE_COL.war, !!st);
}

const NAV = [['exp', 'Expedition'], ['art', 'Artifacts'], ['craft', 'Crafting'], ['upg', 'Passives'], ['abil', 'Abilities'], ['dun', 'Dungeons'], ['best', 'Bestiary'], ['fish', 'Fishing'], ['cook', 'Cooking'], ['set', 'Settings']];   // Tackle = sprzęt wędkarski (wędka + haczyk)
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
  if (k === 'rod') return `<br><br><b class="t${ROD_TIERS[0].r}" style="display:inline">${ROD_TIERS[0].name}</b><br>Fishing Rod<br>FP: <b class="t2" style="display:inline">${ROD_TIERS[0].fp}</b><br><br>Recipe:<br>• ${gearRecipeOf('rod').mats[0][1]} Wood<br>• ${ROD_DESIGN_GOLD} gold`;
  const it = FIXED_ITEMS[k], rc = gearRecipeOf(k), slot = it.sl === 'lantern' ? 'Lantern' : (SL[it.sl] ? SL[it.sl][1] : it.sl);
  const rcTxt = rc ? `<br><br>Recipe:${rc.from ? `<br>• ${FIXED_ITEMS[rc.from].name}` : ''}` + rc.mats.map(([m, q]) => `<br>• ${q}× ${MATS[m].name}`).join('') + (rc.gold ? `<br>• ${rc.gold} gold` : '') : '';
  if (it.crafted) { const x = makeFixed(k); return `<br><br><b class="t${it.r}" style="display:inline">${it.name}</b><br>${slot}<br>${dl(x)}${stxt(x.s)}` + rcTxt; }   // ekwipunek z przepisu (Crafting → Gear)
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
// ZAKŁADKI ODBLOKOWYWANE: patrz NAV_LOCK niżej (questy fabuły). recipeFound – czy gracz ma jakikolwiek przepis
const recipeFound = () => !!(fishing.recipes && Object.keys(fishing.recipes).length) || Object.keys(fishing).some(k => /^recipe[A-Z]/.test(k) && fishing[k]) || inv.some(i => i && i.isRecipe);
const NAV_GROUPS = [['', ['exp', 'upg', 'abil', 'best', 'art', 'fish', 'cook', 'craft', 'dun']], ['', ['set']]];   // kolejność zakładek od góry (bez nagłówków grup – nowa kolejność miesza dawne ADVENTURE / CHARACTER / PROFESSIONS)   // grupy w menu ('' = linia oddzielająca)
const NAV_ICO = { exp: 'ui/nav/nav_exp.png', dun: 'ui/nav/nav_dun.png', art: 'materials/upgrade_token.png', best: 'ui/nav/nav_best.png', abil: 'skills/abilities/ab_overhead.png', upg: 'ui/ui_skills.png',
  fish: 'fish/fish_carp.png', upgrade: 'fishing_rods/rod1.png', cook: 'ui/nav/nav_cook.png', craft: 'materials/crafting_design.png', set: 'ui/nav/nav_set.png' };   // ikony menu z PixelLab: assets/ui/nav (16 px zapisane ×4, w menu 32 px = ×2); brak wpisu → ⚙️
// FISHING: widoczny od nauki projektu wędki Stick and String (craft wędki odblokowany); stary zapis – też gdy ma wędkę albo złowił już rybę.
// CRAFTING: widoczny, gdy jest co wytworzyć – nauczony jakikolwiek Crafting Design (zwoje się nie liczą, są dostępne od początku).
const fishNavOn = () => knowsDesign('rod') || hasRod() || !!(fishing.caught && Object.keys(fishing.caught).length);
const craftNavOn = () => !!(fishing.designs && Object.keys(fishing.designs).some(k => fishing.designs[k]));
const NAV_LOCK = { fish: () => !fishNavOn() && !UNLOCK(), craft: () => !craftNavOn() && !UNLOCK(), abil: () => !unl('abil'), upg: () => !unl('upg'), cook: () => !unl('cook'), upgrade: () => !unl('tackle'), art: () => !unl('quests'), best: () => !unl('best') };   // Abilities, Passives, Quests + Artifacts, Tackle Upgrade, Cooking – nagrody za questy fabuły (unl w quests.js); Dungeons – zawsze widoczne (wejście do lochu nadal od 10 poziomu, DUN.req); Bestiary – quest „Reach Heavy Slash level 3”, Passives – quest „Reach 20 Strength” (unl 'best' / 'upg')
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
    + NAV_GROUPS.map(([g, ks], i) => (g ? `<h6 class="navg">${g}</h6>` : i ? '<hr class="navsep">' : '') + ks.map(btn).join('')).join('');   // pierwsza grupa bez nagłówka – bez linii pod portretem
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
  // UKŁAD NEW: górny wiersz buffów jest ukryty – buff z jedzenia jako ikona pod portretem postaci w oknie walki (też poza walką); w rogu minuty do końca, szczegóły w dymku
  if (LAY_NEW) { const fbx = $('fightbox'); let fb = $('foodbuf');
    if (!foodOn || !fbx) { if (fb) fb.remove(); }
    else { if (!fb) { fb = document.createElement('div'); fb.id = 'foodbuf'; fbx.appendChild(fb); }
      const k2 = foodBuff.kind + ':' + foodBuff.end + ':' + foodBuff.pct;
      if (fb.dataset.key !== k2) { fb.dataset.key = k2; fb.dataset.tip = `<b>${DISHES[foodBuff.kind].name}</b>Increases maximum Health by ${foodBuff.pct}%`; fb.innerHTML = dishIco(foodBuff.kind, 32) + '<span class="fbt"></span>'; }
      const m = `${Math.max(1, Math.ceil((foodBuff.end - now) / 60000))}m`, t = fb.querySelector('.fbt'); if (t.textContent !== m) t.textContent = m; } }
}
// ZJEDZENIE DANIA (makieta 3B): ikona buffa pod portretem wyskakuje (0 → ×1,3 → 1), rośnie z niej zielona obręcz, kilka zielonych iskier
function foodFx() {
  const fb = $('foodbuf'); if (!fb || !fb.offsetParent) return;
  fb.animate([{ scale: 0 }, { scale: 1.3, offset: .6 }, { scale: 1 }], { duration: 300, easing: 'ease-out' });
  const r = fb.getBoundingClientRect(), ring = document.createElement('div');
  ring.style.cssText = `position:fixed;left:${r.left - 2}px;top:${r.top - 2}px;width:${r.width + 4}px;height:${r.height + 4}px;box-sizing:border-box;border:3px solid #5fcf70;border-radius:6px;pointer-events:none`;
  fxLayer().appendChild(ring); ring.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 1.8 }], { duration: 400, easing: 'ease-out' }).finished.catch(() => {}).then(() => ring.remove());
  for (let k = 0; k < 10; k++) { const d = document.createElement('div'), a = Math.random() * Math.PI * 2, rr = 20 + Math.random() * 30;
    d.style.cssText = `position:fixed;left:${r.left + r.width / 2 - 3}px;top:${r.top + r.height / 2 - 3}px;width:6px;height:6px;background:#7fe08a;pointer-events:none`; fxLayer().appendChild(d);
    d.animate([{ translate: '0 0', opacity: 1 }, { translate: `${Math.cos(a) * rr}px ${Math.sin(a) * rr}px`, opacity: 0 }], { duration: 450 + Math.random() * 200, easing: 'ease-out' }).finished.catch(() => {}).then(() => d.remove()); }
}
addEventListener('arena:ate', () => setTimeout(foodFx, 0));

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
  { const ds = $('dps-side'); if (ds) {
    // LAST FIGHT (układ New): poza walką w Expedition / Dungeons meter zostaje z ostatnią walką; przed pierwszą walką „No fights yet”
    // (stary zapis bez me.lastFight, a już z postępem – panel ukryty do następnej walki)
    const lf = me.lastFight, lfOn = LAY_NEW && !dpsSideOn() && (view === 'exp' || view === 'dun') && (!!lf || !Object.keys(me.eprog || {}).length);
    ds.hidden = !dpsSideOn() && !lfOn; ds.classList.toggle('lf', lfOn);
    if (!lfOn) { ds.lfShown = undefined; const h = $('dps-lf'); if (h) h.hidden = true; }
    else if (ds.lfShown !== (lf || null)) { ds.lfShown = lf || null; showLastFight(lf); } } }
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
// DUNGEON TICKET: każdy przeciwnik WYPRAWY, gdy postać ma co najmniej 10 poziom – osobne losowanie 10% (niezależne od reszty łupu). Lochy: bez biletu.
const TICKET_DROP = 0.10, TICKET_LVL = 10;
const ticketMob = m => me.lvl >= TICKET_LVL && EXP_MOBS.includes(m);
const mobMats = m => [...(m.mats || []), ...(m.bossMat ? [m.bossMat] : []), ...(tokenMob(m) ? [['upgrade_token', TOKEN_DROP]] : []), ...(ticketMob(m) ? [['dungeon_ticket', TICKET_DROP]] : [])];   // bossMat = materiał z bossa (data.js)
// LISTA DROPÓW (wyprawa): ikona skrzyni (assets/ui/tup_plunder.png) w prawym górnym rogu okna walki, w wierszu Back;
// dymek po najechaniu: materiały przeciwnika i Upgrade Token z szansami (ikona, nazwa, %)
// OSOBNE LOSOWANIA NA KAŻDY TYP ŁUPU (od 2026-11-26; dawniej jedno losowanie na walkę):
//  • ekwipunek: GEAR_CH (80%) + OCHRONA PRZED PECHEM: każda walka bez ekwipunku +GEAR_PITY (10 pkt proc.), drop ekwipunku zeruje licznik (me.gearDry);
//    przeciwnik bez materiałów (na razie Akty 2 i 3): GEAR_SOLO (90%), żeby pustych walk też było ok. 10%;
//  • materiał: jedno losowanie MAT_CH (45%; własne mob.matCh: Forest 60%, Tundra / Desert / Volcano 50%), który materiał – w proporcji szans z data.js (np. Meat 1 : Wood 1);
//  • materiał z bossa (mob.bossMat, 20%): osobne losowanie, niezależne od zwykłego materiału;
//  • przedmioty specjalne (Upgrade Token, Light Bag, War Banner, projekt wędki): każdy własne losowanie ze swoją szansą.
// Średnio: ekwipunek ok. 82% walk (maks. 2 walki z rzędu bez), materiał 45%, walka bez niczego (poza złotem i XP) ok. 10%.
const GEAR_CH = 0.80, GEAR_PITY = 0.10, GEAR_SOLO = 0.90, MAT_CH = 0.45;
// AKCESORIA WCZEŚNIEJ (2026-12-03): zielony przedmiot z Forest / Graveyard ma o 20% większą szansę być Ring / Amulet / Talisman niż każdy inny slot
// (waga 1.2 zamiast 1 → razem 3.6 / 9.6 = 37.5% zamiast 33.3%)
const ACC_W = 1.2, ACC_W_LOCS = ['Forest', 'Graveyard'];
const accWOf = mob => LOCS.some(l => ACC_W_LOCS.includes(l.n) && l.mobs.includes(mob)) ? ACC_W : 1;
// OCHRONA PRZED PECHEM dla materiałów z osobnym losowaniem (mob.matSolo – Forest: Meat i Wood): po MAT_PITY walkach bez materiału kolejna daje go na 100%
const MAT_PITY = 2;
// PRZEPIS NA EKWIPUNEK (Crafting Design, Crafting → Gear): boss biomu aktu 1 = przepis bossowy na 100% (czyli przy pierwszym zabiciu),
// zwykły przeciwnik biomu = każdy zwykły przepis osobno CRAFT_EQ_CH (7%, Forest 10% – CRAFT_EQ_CH_LOC); każdy tylko raz (me.cdGot[klucz] po dropie, także gdy jeszcze nie przeczytany)
// OCHRONA PRZED PECHEM (2026-12-07): każdy zwykły przepis ma osobny licznik walk bez niego (me.cdDry[klucz], liczą się tylko walki z przeciwnikami jego biomu);
// po CRAFT_EQ_PITY walkach bez przepisu kolejna (10.) daje go na 100%; drop zeruje licznik (przepis i tak wypada tylko raz)
const CRAFT_EQ_PITY = 9;
// zwraca listę { k, p } (pusta, gdy nic nie zostało do zdobycia); p = szansa bazowa (lista Drops), ochrona przed pechem – w dropPool
const eqDesignFor = mob => { const l = LOCS.find(x => x.mobs.includes(mob)); if (!l) return [];
  const boss = l.mobs[l.mobs.length - 1] === mob ? 1 : 0;
  return CRAFT_EQ.filter(r => r.biome === l.n && r.boss === boss && !knowsDesign(r.to) && !(me.cdGot && me.cdGot[r.to]))
    .map(r => ({ k: r.to, p: boss ? 1 : CRAFT_EQ_CH_LOC[l.n] ?? CRAFT_EQ_CH })); };
function dropPool(mob, extra = [], loot = []) {   // loot = łup bieżącej walki (wyprawa)
  const exp = view == 'exp', P = [], put = (it, crit) => { it.fresh = 1; if (exp) loot.push(it); else inv.push(it); say(`Loot: <b class="t${it.r}">${it.name}</b>`, crit); };
  // projekt wędki Stick and String nie wypada już z przeciwników – nagroda za quest 5 fabuły (STORY)
  if (exp && bannerDropOk(mob)) P.push({ p: BANNER.ch, k: 'banner', give: () => { me.banAct = me.banAct || [0, 0, 0]; me.banAct[bannerAct(mob)] = 1; put(makeBanner(), 'crit'); } });
  if (exp) eqDesignFor(mob).forEach(cd => P.push({ p: ((me.cdDry || {})[cd.k] || 0) >= CRAFT_EQ_PITY ? 1 : cd.p, p0: cd.p, k: 'cdesign', ck: cd.k, give: () => { me.cdGot = me.cdGot || {}; me.cdGot[cd.k] = 1; put(makeDesign(cd.k), 'crit'); } }));
  if (exp) bagDrops(mob, extra).forEach(bk => P.push({ p: BAGS[bk].ch, k: 'bag', bk, give: () => { markBag(bk); put(makeBag(bk), 'crit'); } }));   // torba aktu (raz w grze)
  const mats = (mob.mats || []), mw = mats.reduce((a, x) => a + x[1], 0);   // materiały: jedno losowanie MAT_CH, podział wg szans z data.js
  const own = k => mob.matSolo || k == 'upgrade_token' || k == 'dungeon_ticket' || (mob.bossMat && mob.bossMat[0] == k);   // własne losowanie (token, materiał z bossa) – reszta w jednym losowaniu materiału
  for (const [k, ch] of mobMats(mob)) if (exp || (k != 'upgrade_token' && k != 'dungeon_ticket')) P.push({ p: own(k) ? (mob.matSolo && ((me.matDry || {})[k] || 0) >= MAT_PITY ? 1 : ch) : (mob.matCh ?? MAT_CH) * ch / mw, p0: own(k) ? ch : undefined, dry: mob.matSolo ? k : '', grp: own(k) ? '' : 'mat', k, give: () => { if (!exp) return giveMat(k); const d = MATS[k]; loot.push({ sl: d.sl, r: d.r || 0, name: d.name, mat: 1, qty: 1, val: d.val, s: {}, _mk: k }); say(`Loot: <b class="t${d.r || 0}">${d.name}</b>`); } });   // _mk: klucz materiału (po Collect → giveMat)
  const g0 = mats.length ? GEAR_CH : GEAR_SOLO;   // p0 = szansa bazowa (lista Drops), p = z ochroną przed pechem
  if (mob.drop && mob.drop.length) P.push({ p: Math.min(1, g0 + (mats.length ? GEAR_PITY * (me.gearDry || 0) : 0)), p0: g0, grp: 'gear', k: 'gear', give: () => put(mk(mob.drop, me.lvl < 10 && Math.random() < 0.10 ? 'weapon' : undefined, undefined, actOfMob(mob), accWOf(mob))) });   // poniżej 10 poziomu: +10 pkt proc. szansy, że przedmiot to broń
  return P;
}
// losowanie łupu z puli dropPool: każdy typ osobno (opis przy GEAR_CH)
function rollDrops(P) {
  for (const d of P) if (d.grp !== 'mat') { const hit = Math.random() < d.p; if (d.grp === 'gear') me.gearDry = hit ? 0 : (me.gearDry || 0) + 1; if (d.dry) { me.matDry = me.matDry || {}; me.matDry[d.dry] = hit ? 0 : (me.matDry[d.dry] || 0) + 1; } if (d.k === 'cdesign') { me.cdDry = me.cdDry || {}; me.cdDry[d.ck] = hit ? 0 : (me.cdDry[d.ck] || 0) + 1; } if (hit) d.give(); }
  const M = P.filter(d => d.grp === 'mat'); let roll = Math.random();
  if (M.length) { const x = M.find(d => (roll -= d.p) < 0); if (x) x.give(); }
}
const dropTip = m => { const L = mobMats(m),  bd = bannerDropOk(m), bz = bd ? makeBanner() : null;
  const pool = dropPool(m), gp = (pool.find(d => d.k == 'gear') || {}).p0, mp = k => (d => d ? d.p0 ?? d.p : 0)(pool.find(d => d.k == k));   // szanse jak w losowaniu (dropPool), ekwipunek – bazowa bez ochrony przed pechem
  // wiersze jako [rodzina, rzadkość, szansa %, html] – sortowanie: rodzinami (0 ekwipunek, 1 materiały, 2 przedmioty specjalne),
  // w rodzinie od najsłabszej rzadkości do najlepszej (najlepsza na dole), przy tej samej rzadkości – od najbardziej prawdopodobnego
  const row = (icn, cls, name, p, f = 0, r = 0) => [f, r, p, `<span class='drrow'>${icn}<span class='${cls}'>${name}</span><em>${+p.toFixed(1)}%</em></span>`];
  const rows = (gp ? [0, 1, 2, 3, 4, 5].map(r => [r, m.drop.filter(x => Math.min(5, x) === r).length / m.drop.length]).filter(([, f]) => f)   // osobny wiersz na każdą rzadkość z puli przeciwnika (Common / Uncommon / Rare …)
    .map(([r, f]) => row(`<img src="${ASSETS_DIR}/weapon/weapon_sword.png" alt="" style="display:block;image-rendering:pixelated" onerror="this.outerHTML='🗡️'">`, `t${r}`, `${RAR[r][0]} Equipment`, gp * f * 100, 0, r)) : [])   // ikona: Sword (16 px ×2)
    .concat(L.filter(([k]) => mp(k)).map(([k]) => row(matIco(k, 32, 24), `t${MATS[k].r || 0}`, MATS[k].name, mp(k) * 100, 1, MATS[k].r || 0)))
    .concat(eqDesignFor(m).map(cd => (z => row(ico(z, 32), `t${z.r}`, z.name, cd.p * 100, 2, z.r))(makeDesign(cd.k))))   // + przepis na ekwipunek (Crafting → Gear)
    .concat(bd ? [row(ico(bz, 32), `t${bz.r}`, bz.name, BANNER.ch * 100, 2, bz.r)] : [])   // + War Banner (dopóki nie wypadł w tym akcie)
    .concat(view == 'exp' ? bagDrops(m).map(bk => (bz2 => row(ico(bz2, 32), `t${bz2.r}`, bz2.name, BAGS[bk].ch * 100, 2, bz2.r))(makeBag(bk))) : []);   // + torba aktu (dopóki nie wypadła)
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

// settery: zmienne tej części zmieniane w innych częściach (importy są tylko do odczytu)
export function __set_spDot(v) { return (spDot = v); }
export function __set_lvlWait(v) { return (lvlWait = v); }
export function __set_lvlGo(v) { return (lvlGo = v); }
export function __set_lastLvl(v) { return (lastLvl = v); }
export function __set_treeExt(v) { return (treeExt = v); }
export function __set_treeKey(v) { return (treeKey = v); }
export function __set_live(v) { return (live = v); }
export { gearHead, reqLine, ARM_TIER, EXP_MOBS, GEAR_CH, GEAR_PITY, GEAR_SOLO, GRID32, MAT_CH, MAX_LVL, NAV, NAV_GROUPS, NAV_ICO, NAV_LOCK, SKILL_COST, STAT_ORDER, TOKEN_DROP, TOKEN_FROM, UNIQUE_COLOR, WPN_RAR, actOfMob, buildNav, cardRaw, clampPan, descAt, designTip, dl, dpsSideOn, dropPool, dropTip, flashNav, hasNode, ico, invIco, isMaxed, lastLvl, live, lvlGo, lvlTag, lvlWait, matIco, maxOf, mk, mobMats, navLocks, placeQuestSide, quoteLine, quoteOf, rankOf, recipeFound, renderActSide, renderBuffs, renderFishSide, renderInfo, renderPortrait, reqOk, rollDrops, sgn, sideBelow, sizeIco, skillRefund, slotIco, spDot, stxt, tokenMob, treeExt, treeKey, uniqueTag, wpnDmg, xpNeed };
