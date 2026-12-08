// rdzeń walki, szansa wygranej, Battle simulator
import { say } from './render.js';
import { $, goldIco } from './core.js';
import { frailHp, renderDebuffs, renderPBuffs, swipeBar } from './fishing_bonus.js';
import { ABILS, AB_MAX_LVL, BAR_KEYS, PLAN_KEEP_HP, RAGE_HIT, RAGE_MAX, __set_dpsHist, __set_heroBackT, abEff, abNeed, abUse, cost, dpsHist, heroBackT, hpPct, myAb, planGet, planOpts, refreshAb, setDps, setRage, xpOf } from './abilities.js';
import { questEv, tupVal } from './quests.js';
import { SKILL_COST, __set_live, dropPool, isMaxed, live, mk, renderInfo, reqOk, xpNeed } from './items.js';
import { AUTO_SPEED, FIGHT_SLOW, FIGHT_TAKT, boltFx, debuffPop, dmgPop, eskPop, fireFx, fxMs, healFx, killFx, skipFight } from './fight.js';
import { CRIT_CAP, der, eq1, equipPage, me, mstats, setEquipPage, ub, up, upgTree } from '../state.js';
import { dreadHowlSnd, hitSnd, hurtFx, hurtSnd, impactFx, playSkill } from '../skillfx.js';
import { hit } from '../combat.js';
import { CENTER_MAX, CENTER_RAGE, DEV, DUN, LOCS, UPG, makeFixed } from '../data.js';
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
    if (UI) __set_live({ mob, M, hp: mh });   // panel ℹ️ czyta stąd aktualne statystyki wroga
    // pasek HP gracza: stała skala = maks. HP + tarcza ze startu – tarcza działa jak dodatkowe zdrowie (niebieska końcówka skraca się jak HP);
    // napis = HP + tarcza / maks. HP (np. 1100/1000)
    const upd = !UI ? () => {} : () => { if (live) { live.hp = Math.max(0, mh); renderInfo(mob); } { const hw = Math.max(0, ph) / barTot * 100; $('hp1').style.width = hw + '%'; $('sh1').style.left = hw + '%'; $('sh1').style.width = sh / barTot * 100 + '%'; } $('hp2').style.width = Math.max(0, mh / M.hp * 100) + '%'; $('ht1').textContent = Math.max(0, Math.round(ph + sh)) + '/' + p.hp; $('ht2').textContent = Math.max(0, Math.round(mh)) + '/' + Math.round(M.hp); hpPct(1, ph, p.hp); hpPct(2, mh, M.hp); };
    let rageBar = Math.min(RAGE_MAX, CENTER_RAGE * (upgTree.centerHp || 0)); if (UI) { setRage(rageBar); swipeBar(null); }   // RAGE: nowa walka = pusty pasek; Battle Ready (środek drzewka): +10 Rage na start za rangę
    const abCd = {}; io.cd = abCd;   // ABILITIES: odnowienia w tej walce (tury)
    // DPS METER: rejestr obrażeń zadanych wrogowi wg źródła (bez nadwyżki ponad pozostałe HP) i licznik Twoich tur
    const dmgBy = {}; let pTurns = 0;
    const dr = (src, v) => { dmgBy[src] = (dmgBy[src] || 0) + Math.max(0, v); if (UI) { setDps(dmgBy, pTurns); if (v > 0) questEv('dmg', v); } return v; };   // QUEST „Deal N damage”: wszystko, co liczy damage meter (ciosy, krwawienie, ogień, pioruny)   // DPS METER: pełne obrażenia ciosu (także nadwyżka ponad HP wroga – np. krytyk Ultimate kończący walkę liczy się w całości, jak liczba nad wrogiem)
    if (UI) (__set_dpsHist([]), __set_heroBackT(0), setDps({}, 0));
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
    let warcry = U.warcry ? 4 : 0, endured = false;
    let mActs = 0, intimT = 0;   // UMIEJĘTNOŚĆ PRZECIWNIKA (mob.esk, np. Boar – Dread Howl): tury, w których wróg działał; Intimidated – ile Twoich ataków jeszcze osłabionych
    const intimTip = () => `Deals ${mob.esk.p}% less damage<br>Attacks left: ${intimT}`;
    // RUCHY SPECJALNE (mob.swipe – Double Swipe, mob.esk – Dread Howl; data.js): ruch w turze wroga nr turn, potem co every tur
    // ZAPOWIEDŹ pod wrogiem (nazwa ruchu + segmenty): najbliższy ruch, gdy zostało ≤ warn tur wroga – co turę zapala się jeden segment, wszystkie = ruch w następnej turze
    const moveNext = (S, m) => m < S.turn ? S.turn : S.every ? S.turn + Math.ceil((m + 1 - S.turn) / S.every) * S.every : Infinity;   // nr najbliższej tury ruchu po m turach wroga
    const moveNow = S => !!S && moveNext(S, mActs - 1) === mActs;   // ta tura wroga (mActs) = ruch S
    const moveTip = S => S === mob.swipe ? `${S.hits} hits of ${Math.round(S.mul * 100)}% damage` : `Your next ${S.n} attacks deal ${S.p}% less damage`;
    const swipeWarn = () => { if (!UI) return; let S = null, k = Infinity;
      for (const X of [mob.swipe, mob.esk]) if (X) { const kx = moveNext(X, mActs) - mActs; if (kx < k) { S = X; k = kx; } }
      const w = S ? (S.warn || 3) : 0; swipeBar(S && k <= w ? { name: S.name, on: w + 1 - k, of: w, full: k === 1,
      tip: `<b>${S.name}</b>${moveTip(S)}<br>${k === 1 ? 'Next turn!' : `In ${k} turns`}` } : null); };
    swipeWarn();   // ruch już w 1.–3. turze wroga – zapowiedź od początku walki   // War Cry: 4 pierwsze ataki (+15% obrażeń); Endure: raz na walkę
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
    let mark = 0, critCap = CRIT_CAP;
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
        // Intimidated (od wroga, np. Dread Howl Boara): ten atak (także umiejętność) −p% obrażeń; −1 do licznika
        if (intimT > 0) { const f = 1 - mob.esk.p / 100; A = Object.assign({}, A, { min: A.min * f, max: A.max * f }); intimT--;
          if (intimT) pbuf.intim = { st: intimT, tip: intimTip() }; else delete pbuf.intim; renderPBuffs(pbuf); }
        if (firstHit && U.firstDmg) { const f = 1 + U.firstDmg / 100; A = Object.assign({}, A, { min: A.min * f, max: A.max * f }); }
        // Rage Within: bonus wg aktualnie straconego zdrowia; ikona na pasku buffów tylko gdy bonus > 0
        if (U.rage) {
          const rb = rageBonus();
          if (rb > 0) { const f = 1 + rb / 100; A = Object.assign({}, A, { min: A.min * f, max: A.max * f }); pbuf.rage = { tip: `Damage +${rb}%<br>Health lost: ${rageLost()}%` }; }
          else delete pbuf.rage;
          renderPBuffs(pbuf);
        }
        // Blood Frenzy: poniżej 50% zdrowia +5% / 10% / 15% szansy na krytyk (ponad limit 50%, jak Curse of the Void); ikona na pasku buffów, gdy działa
        if (U.frenzy) {
          if (ph < p.hp * 0.5) { A = Object.assign({}, A, { crit: A.crit + U.frenzy }); pbuf.frenzy = { tip: `Critical hit chance +${U.frenzy}%<br>While below 50% health` }; }
          else delete pbuf.frenzy;
          renderPBuffs(pbuf);
        }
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
        let abDealt = 0, stopMs = 0, critDealt = 0;   // critDealt: obrażenia z krytyków tej tury (Vampiric Strikes)
          // stopMs: suma zamrożeń klatki (hit-stop) z trafień tej tury; suma obrażeń umiejętności (Skullsplitter: krwawienie od tej sumy)
        const hrec = { k: ab ? ab.n : execute ? 'Death Sentence' : 'Attack', dm: 0, cr: false }; if (UI) dpsHist.push(hrec);   // HISTORIA RUCHÓW (panel DPS)
        // ANIMACJA UMIEJĘTNOŚCI (skillfx.js): bohater rusza od razu, obrażenia liczone dopiero w chwili trafienia (fx.hits); bez animacji – stary wyskok
        const fx = UI ? playSkill(ab ? ab.n : 'Attack', fp, fm, { gain: ab && ab.gain }) : null;   // zwykły atak też ma animację (doskok + małe cięcie)
        if (fx && fx.hits.length) yield fxMs(fx.hits[0]);
        for (let h = 0, nh = ab && ab.hits || 1; h < nh && mh > 0; h++) {   // Bladestorm: 3 ciosy, każdy z osobną szansą na krytyk
          if (h) yield fx && fx.hits[h] ? fxMs(fx.hits[h] - fx.hits[h - 1]) : 230;
          // dźwięk trafienia (retro, skillfx.js) – w chwili ciosu, bo dopiero teraz wiadomo, czy był krytyk; każde cięcie Bladestorm osobno
          const dm = hit('You', mob.n, A, M, fx ? null : fp, (t, c) => say(t, c)); if (UI) hitSnd(ab ? ab.n : 'Attack', hit.crit); if (UI && hit.crit) { questEv('crit'); if (++fCrits === 3) questEv('crit3'); } abDealt += Math.min(dm, Math.max(0, mh)); if (hit.crit) critDealt += Math.min(dm, Math.max(0, mh)); hrec.dm += dm; hrec.cr = hrec.cr || hit.crit; mh -= dr(ab ? ab.n : execute ? 'Death Sentence' : 'Attack', dm); if (UI) { if (fx && dm > 0) stopMs += impactFx(fp, fm, hit.crit); dmgPop(fm, dm, hit.crit, ab ? 'ab' : 'out'); upd(); if (mh <= 0) killFx(fm, mob, stopMs); }   // pasek HP wroga spada od razu przy trafieniu (nie dopiero po powrocie bohatera)   // umiejętność: żółta liczba (krytyk – żółta w formacie krytyka)   // QUEST: krytyk = +1 do questa
          // BLADESTORM: każdy cios oprócz ostatniego liczy się osobno dla pasywek „za cios / za krytyk” (ostatni obsługuje kod niżej, jak przy zwykłym ataku);
          if (h < nh - 1 && mh > 0) {
            if (U.mark && mark < 5) { mark++; updCrit(); deb.mark = { st: mark, tip: `Your critical hit chance against the enemy: +${U.mark * mark}% (${mark}/5)` }; curses(); }
            if (U.lacerate && hit.crit) { bleed = Math.min(bleedMax, bleed + 1); bleedT = bleedDur; deb.bleed = bleedInfo(); renderDebuffs(deb); }
          }
        }   // fp = Twoja postać wyskakuje do ataku; liczba obrażeń nad wrogiem
        if (fx) { yield fxMs(Math.max(0, fx.end - (fx.hits[fx.hits.length - 1] || 0))) + stopMs; yield 'sync'; }   // + zamrożenia klatki (animacja stała, więc wraca później)   // ANIMACJA: bohater wraca na miejsce; 'sync' = od teraz liczy się takt, więc wróg rusza pełny takt później (także w AUTO)
        __set_heroBackT(performance.now());   // bohater już na miejscu (samouczek: krok z damage meterem 0,5 s później)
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
        // Vampiric Strikes: leczenie za U.critLs% obrażeń z krytyków tej tury (także umiejętności i każdy cios Bladestorm), nie ponad maks. HP
        if (U.critLs && ph > 0 && critDealt > 0) {
          const hv = Math.max(0, Math.min(p.hp - ph, Math.round(critDealt * U.critLs / 100)));
          if (hv > 0) {
            yield 200;
            if (UI) { healFx(fp); dmgPop(fp, hv, false, 'heal'); }
            { const h0 = ph; if (UI) for (let i = 1; i <= 8; i++) { ph = Math.round(h0 + hv * i / 8); upd(); yield 35; } ph = h0 + hv; }
            say(`<b>Vampiric Strikes</b> heals you for <b>${hv}</b> health.`, 'crit'); upd();
          }
        }
        if (ab && ab.markD && mh > 0) { markD = ab.markD; deb.mdeath = { tip: `Your next hit against it deals ${markD}% more damage` }; renderDebuffs(deb); }   // Marking Strike
        if (ab && ab.crip && mh > 0) { cripT = ab.cripT; cripP = ab.crip; deb.crip = { st: cripT, tip: `Deals ${cripP}% less damage<br>Turns left: ${cripT}` }; renderDebuffs(deb); }   // Crippling Strike
        if (ab && ab.stunT && mh > 0) { stunT = ab.stunT; deb.stun = { st: stunT, tip: `Loses its turn<br>Turns left: ${stunT}` }; renderDebuffs(deb); }   // Earthshaker: ogłuszenie
        // Battle Fervor: krytyk Heavy Slash (i morphów) → U.hsStun% szansy, że wróg traci następną turę
        if (act === 'overhead' && ab && hit.crit && U.hsStun && mh > 0 && Math.random() * 100 < U.hsStun) {
          stunT = Math.max(stunT, 1); deb.stun = { st: stunT, tip: `Loses its turn<br>Turns left: ${stunT}` }; renderDebuffs(deb); say(`<b>Battle Fervor!</b> ${mob.n} is stunned.`, 'crit'); }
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
        // UMIEJĘTNOŚĆ PRZECIWNIKA: w turze esk (turn, potem co every) zamiast ciosu – debuff na Tobie (to nie atak: Crippling, Soothing Tide, Water, Withering bez zmian)
        mActs++;
        if (moveNow(mob.esk)) { const E = mob.esk; intimT = E.n; pbuf.intim = { st: intimT, tip: intimTip() }; renderPBuffs(pbuf);
          say(`${mob.n} uses <b>${E.name}</b>! You are <b>Intimidated</b>: your next ${E.n} attacks deal ${E.p}% less damage.`, 'crit');
          if (UI) { fm.classList.remove('eskfx'); void fm.offsetWidth; fm.classList.add('eskfx'); eskPop(fm, E.name); setTimeout(() => debuffPop(fp, 'Intimidated'), 350 * (window.FIGHT_TEMPO || 1)); dreadHowlSnd(); }   // napis nad Tobą chwilę po okrzyku   // ikona umiejętności nad przeciwnikiem   // dźwięk: na razie jedyna umiejętność przeciwnika = Dread Howl
          swipeWarn(); turn ^= 1; upd(); continue; }
        // Crippling Strike: wróg zadaje cripP% mniej obrażeń przez cripT swoich ataków
        const Mc = cripT > 0 ? Object.assign({}, M, { min: M.min * (1 - cripP / 100), max: M.max * (1 - cripP / 100) }) : M;
        if (cripT > 0) { cripT--; if (cripT) deb.crip = { st: cripT, tip: `Deals ${cripP}% less damage<br>Turns left: ${cripT}` }; else delete deb.crip; renderDebuffs(deb); }
        const SW = moveNow(mob.swipe) ? mob.swipe : null;   // Double Swipe: ta tura = atak specjalny
        if (SW) say(`${mob.n} uses <b>${SW.name}</b>!`, 'crit');
        for (let h = 0, nh = SW ? SW.hits : 1; h < nh && ph > 0; h++) {
          if (h) yield 260;   // przerwa między ciosami serii
          const Mh = SW ? Object.assign({}, Mc, { min: Mc.min * SW.mul, max: Mc.max * SW.mul }) : Mc;
        { const dm = hit(mob.n, 'You', Mh, p, fm, (t, c) => say(t, c));
          // Elemental Barrier: tarcza pochłania obrażenia (najpierw tarcza, potem zdrowie)
          const ab = Math.min(sh, dm); if (ab > 0) { sh -= ab; say(`Elemental Barrier absorbs <b>${ab}</b>${sh ? ` (${sh} left)` : ' – the shield breaks!'}`, 'miss'); }
          ph -= dm - ab; phMin = Math.min(phMin, ph);   // QUEST: najniższe HP w walce
          // Unstoppable (Berserker): krytyk wroga w Ciebie = +10 / 20 / 30 Rage (maks. 100)
          if (hit.crit && U.critRage && ph > 0) { rageBar = Math.min(RAGE_MAX, rageBar + U.critRage); if (UI) setRage(rageBar); say(`<b>Unstoppable!</b> +${U.critRage} Rage`, 'crit'); }
          if (UI) { if (ab) dmgPop(fp, ab, false, 'shield'); if (!ab || dm > ab) dmgPop(fp, dm - ab, hit.crit, 'in'); hurtSnd(hit.crit); hurtFx(fp, hit.crit); } } upd(); }   // koniec serii ciosów (Double Swipe)   // dźwięk i feedback otrzymanych obrażeń: błysk + odrzut (krytyk wroga – mocniej)   // pochłonięte – niebieska liczba   // fm = wróg wyskakuje do ataku; liczba obrażeń nad Tobą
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
      if (turn == 1 && ph > 0) swipeWarn();   // Double Swipe: odliczanie po turze wroga
      turn ^= 1; upd();
    }
    if (UI) swipeBar(null);   // koniec walki – zapowiedź znika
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
const simReward = (m, exp) => ({ xp: Math.round(xpOf(m) * (1 + (exp ? tupVal('lore') : 0) / 100)), gold: Math.round(m.l * 3 * (1 + (exp ? tupVal('plunder') : 0) / 100)) });
// ===== TYPOWA POSTAĆ (symulator) =====
// Postać na poziomie L z tym, co gracz zwykle ma po drodze przez akt 1 (bez lochów, questów, jedzenia, craftingu):
//  • statystyki: start 10 + 1 za każdy awans, do tego statystyki kupione za złoto z walk (po równo Strength / Dexterity / Vitality, zawsze najtańsza);
//    złoto = walki potrzebne na każdy poziom × złoto za wygraną z najlepszego przeciwnika do tego poziomu;
//  • sprzęt: start = Rusty Sword; potem KAŻDA wygrana walka po drodze losuje drop jak w grze (szansa na przedmiot z dropPool, przedmiot z mk()
//    na poziomie postaci w chwili walki, pierwszy łup = Common broń z samouczka); gracz zakłada przedmiot, jeśli jest lepszy (suma statystyk / obrażenia);
//  • Passives: wszystkie skill pointy (L − 1), kupowane po kolei wg drzewka (Battle Ready 3/3, potem ścieżki od góry);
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
    for (let l = 1; l < L; l++) { const m = farm(l), f = xpNeed(l) / xpOf(m, l); fights += f; gold += f * m.l * 3; cum[l + 1] = fights; }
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
    while (me.sp >= SKILL_COST && upgTree.centerHp < CENTER_MAX) { me.sp -= SKILL_COST; upgTree.centerHp++; }   // Battle Ready do 3/3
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
const mobXp = m => xpOf(m);   // XP pokazywane na kafelku (kwadraty +50% XP / złota usunięte 2026-11-30)
const winTag = m => DEV ? (() => { const w = winChance(m); return `<span class="mwin" style="color:${w >= 80 ? '#3fdc3f' : w >= 40 ? '#e6a700' : '#e53935'}">${w}%</span>`; })() : '';
export { SIM_EQ_SL, SIM_EXTRA_S, SIM_TIME_MUL, diffColor, fightGen, mobXp, openSim, rDBOut, rPBOut, sayOut, simFights, simItemVal, simPut, simReward, simRun, simSnap, simTypical, simWith, winCache, winChance, winHp, winKey, winTag };
