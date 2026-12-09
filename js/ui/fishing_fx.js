// efekty łowienia, efekty nagród, Fishpedia, drzewko łowienia, samouczek wędki
import { $, ASSETS_DIR, DESIGN_IMG, GUIDE, RECIPES, goldIco, goldTgt } from './core.js';
import { ALL_SETS, fPanMoved, gearFx, setCount, setEq, setFx } from './fishing_bonus.js';
import { matIco, sizeIco, xpNeed } from './items.js';
import { render, say } from './render.js';
import { busy, eq1, eq2, equipPage, fishing, inv, me, upgradeItem, view } from '../state.js';
import { DEV, FIXED_ITEMS, GEAR_SETS, MATS, makeFixed } from '../data.js';
import { ROD_TIERS, gearLevel, isRod, isUpgradable, makeHook, upgradeCost } from '../fishing.js';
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
  + '.off-grid .cell{width:52px;height:52px;position:relative;display:flex;align-items:center;justify-content:center;cursor:url(assets/ui/cursor_t1.png) 1 1,help}'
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
// LICZNIKI (4B): po dolocie nagrody liczba złota / XP „nabija się” od starej do nowej (600 ms, ease-out) i podskakuje (×1,25, rozbłysk)
// W trakcie nabijania hold* trzyma bieżącą wartość, więc render() w tym czasie pokazuje to samo co licznik.
// Gdy ktoś inny zmieni hold* w trakcie (np. kolejna walka), licznik się przerywa – nowa nagroda zrobi swój.
let gTw = false, xTw = false;
const tween = (ms, step, done) => { const t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / ms); if (step(1 - (1 - k) ** 3) === false) return; k < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); };
const numPop = el => { if (!el) return; el.style.display = 'inline-block'; el.animate([{ scale: 1, filter: 'brightness(1)' }, { scale: 1.25, filter: 'brightness(1.6)', offset: .25 }, { scale: 1, filter: 'brightness(1)' }], { duration: 650, easing: 'ease-out' }); };
const releaseGold = () => {
  if (holdGold === null || gTw) return;
  const from = +holdGold, to = window.G_GLOBAL, sp = () => document.querySelector('#gold span');
  if (!(to > from) || !sp() || !sp().offsetParent) { holdGold = null; render(); return; }   // brak przyrostu / układ Classic – od razu
  gTw = true; let cur = from; numPop(sp());
  tween(600, e => { if (holdGold !== cur) { gTw = false; return false; } cur = holdGold = Math.round(from + (to - from) * e); const s = sp(); if (s) s.textContent = cur; },
    () => { gTw = false; holdGold = null; render(); });
};
const releaseXp = () => {
  if (holdXp === null || xTw) return;
  const h = holdXp, from = h.xp, to = me.xp, need = xpNeed(h.lvl);
  if (h.lvl !== me.lvl || !(to > from) || !$('xptx')) { holdXp = null; render(); return; }   // awans – od razu (animacja Level Up)
  xTw = true; numPop($('xptx'));
  tween(600, e => { if (holdXp !== h) { xTw = false; return false; } h.xp = Math.round(from + (to - from) * e);
    $('xptx').textContent = `${h.xp} / ${need}`; $('xpf').style.width = Math.min(100, h.xp / need * 100) + '%'; },
    () => { xTw = false; holdXp = null; render(); });
};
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
  if (xp > 0) shoot(nX, bar, () => '<i class="xporb" style="width:32px;height:32px"></i>', 32, b => { releaseXp(); if (b) { pop($('xpf').parentElement); floatText(`<span style="color:#c49cfa">+${xp} XP</span>`, b.right - 60, b.top - 4); } }, 126); else releaseXp();   // 4B: napis „+X XP” nad paskiem (jak +złoto)
}
// CRAFTING / COOKING: wytworzony przedmiot spada z ikony przepisu (wiersz z przyciskiem data-btn=key) prosto w dół do swojej komórki w plecaku; komórka „podskakuje”, nad przepisem wylatuje napis „+1 nazwa” w kolorze rzadkości. Wywoływać PO render().
// CRAFTING (makieta 2A): przed wylotem ikona przepisu trzęsie się 0,3 s, błyska na biało i podskakuje – dopiero potem przedmiot leci do plecaka
function flyToInv(key, item) {
  if (!item) return;
  const srcOf = () => { const btn = document.querySelector(`[data-btn="${key}"]`); return btn && btn.closest('.rrow, .crdet') ? btn.closest('.rrow, .crdet').querySelector('.cell') : null; };
  if (!srcOf()) return;
  setTimeout(() => { const s0 = srcOf(); if (!s0 || !s0.offsetParent) return;   // po innych handlerach kliknięcia, które jeszcze przerysowują listę
  s0.animate([{ translate: '0 0' }, { translate: '-3px 0' }, { translate: '3px 0' }, { translate: '-3px 0' }, { translate: '3px 0' }, { translate: '-2px 0' }, { translate: '0 0' }], { duration: 300, easing: 'steps(6)' })
    .finished.catch(() => {}).then(() => { const s1 = srcOf(); if (!s1 || !s1.offsetParent) return;   // render() w trakcie mógł podmienić komórkę – bierzemy aktualną
      const w = document.createElement('div'); w.style.cssText = 'position:absolute;inset:0;background:#fff;pointer-events:none;border-radius:inherit;z-index:2'; s1.appendChild(w);
      w.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 200 }).finished.then(() => w.remove());
      const ic = s1.querySelector('img, .px, span') || s1; ic.animate([{ scale: 1 }, { scale: 1.35, offset: .4 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
      flyMade(s1, item); }); }, 0);
}
function flyMade(src, item) {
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
// PROJEKT WĘDKI (kind 'rod'): uczy craftingu Stick and String (szara wędka) za 200 złota + 2 Wood. Nagroda za quest 5 fabuły (Claim), tylko raz
// (po zdobyciu – fishing.rodDesignGot – znika z puli dropów, nawet zanim gracz go przeczyta). ID 6310.
const designItem = k => k === 'rod' ? { r: ROD_TIERS[0].r, name: ROD_TIERS[0].name, fp: ROD_TIERS[0].fp, sl: 'weapon' } : FIXED_ITEMS[k];   // dane przedmiotu wynikowego
const makeDesign = k => ({ isDesign: 1, kind: k, sl: 'design', r: designItem(k).r, name: `Crafting Design: ${designItem(k).name}`, val: k === 'rod' ? 50 : designItem(k).r >= 3 ? 200 : 100, s: {} });
const rodDesignInPool = () => !(fishing.rodDesignGot || (fishing.designs && fishing.designs.rod));
const knowsDesign = k => DEV || !!(fishing.designs && fishing.designs[k]);   // DEV: wszystkie projekty (Crafting → Gear / Fishing) odkryte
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
window.toggleFishTree = v => { ftOpen = v === undefined ? !ftOpen : v; if (ftOpen) { sdOpen = false; tkOpen = false; } render(); };
// TACKLE UPGRADE w panelu Fishing (makieta mockups/tackle-fishing, wariant A, 2026-12-07): ikona w rzędzie zakładek otwiera widok ulepszania
// założonej wędki i haczyka zamiast ryby (jak Skill tree); „Back to fishing” wraca. Dawna osobna zakładka Tackle Upgrade usunięta z menu.
let tkOpen = false;
window.toggleTackle = v => { tkOpen = v === undefined ? !tkOpen : v; if (tkOpen) { ftOpen = false; sdOpen = false; } render(); };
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
// Start: Claim questu 9 fabuły „Catch 20 Crucian Carp” (fight.js, me.tutRod = 1); TUT_CARP zostaje tylko dla migracji starych zapisów. me.tutRod: brak/0 = nie zaczęty, 1 = trwa, 3 = wędka ulepszona – dymek o haczyku, 2 = ukończony lub pominięty (zapis w save).
// Dymek (#tutbub) prowadzi krok po kroku: zakładka Fishing → ikona Tackle Upgrade (wędka w rzędzie ikon) → złów brakujące materiały → kliknij Upgrade przy wędce.
// Po ulepszeniu wędki: dymek przy haczyku „Your hook can be upgraded the same way!” – znika po ✕, po wyjściu z widoku Tackle Upgrade albo po ulepszeniu haczyka.
// Koniec: dowolna wędka gracza ma rzadkość ≥ uncommon. Stare zapisy z już ulepszoną wędką – samouczek od razu oznaczony jako ukończony (bez dymka).
// X w dymku = pomiń samouczek.
const TUT_CARP = 15;
const rodUpgraded = () => [...inv, ...Object.values(eq1), ...Object.values(eq2), upgradeItem].some(i => isRod(i) && gearLevel(i) >= 1);
window.skipTut = () => { me.tutRod = 2; renderTut(); };
let tutTgt = null, tutSide = 'right', tutHook = 0;
function renderTut() {
  if (!me.tutRod && rodUpgraded()) me.tutRod = 2;
  if (me.tutRod === 1 && rodUpgraded()) { me.tutRod = 3; tutHook = gearLevel(eq2.hook); }   // wędka ulepszona → dymek o haczyku
  if (me.tutRod === 3 && (view !== 'fish' || !tkOpen || gearLevel(eq2.hook) > tutHook)) me.tutRod = 2;   // wyjście z widoku albo ulepszony haczyk = koniec
  let txt = ''; tutTgt = null;
  if (me.tutRod === 3) { tutTgt = document.querySelector('#tk-hook .slot'); tutSide = 'left'; txt = 'Your <b>hook</b> can be<br>upgraded the same way!'; }
  else if (me.tutRod === 1 && !busy) {
    const rod = eq2.weapon, ub = document.querySelector('#tk-rod button.tk-up');
    const c = upgradeCost(gearLevel(rod)), have = (inv.find(x => x.mat && x.sl === c.mat) || {}).qty || 0;
    if (view !== 'fish') { tutTgt = document.querySelector('#nav button[data-v="fish"]'); tutSide = 'right'; txt = '<b>Your rod can be upgraded!</b><br>Open Fishing.'; }
    else if (!tkOpen) { tutTgt = document.querySelector('#tk-tab'); tutSide = 'below'; txt = 'Open <b>Tackle Upgrade</b>.'; }
    else if (!isRod(rod)) { tutTgt = document.querySelector('#tk-rod'); tutSide = 'below'; txt = 'Equip your <b>rod</b> first<br>(equipment, page Fishing).'; }
    else if (fishing.active) { tutTgt = ub; tutSide = 'below'; txt = 'Stop fishing first.<br>A rod in use cannot be upgraded.'; }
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
#tutbub button{pointer-events:auto;position:absolute;top:3px;right:3px;padding:0 5px;min-width:0;border:0;background:none;color:inherit;font-size:14px;line-height:18px;cursor:url(assets/ui/cursor_t1_hover.png) 1 1,pointer;opacity:.75}
#tutbub::before{content:"";position:absolute;border:8px solid transparent}
#tutbub.tb-right::before{right:100%;top:50%;margin-top:-8px;border-right-color:var(--ac)}
#tutbub.tb-left::before{left:100%;top:50%;margin-top:-8px;border-left-color:var(--ac)}
#tutbub.tb-below::before{bottom:100%;left:50%;margin-left:-8px;border-bottom-color:var(--ac)}
#tutbub.tb-right{animation:tbR .8s ease-in-out infinite alternate}#tutbub.tb-left{animation:tbL .8s ease-in-out infinite alternate}#tutbub.tb-below{animation:tbB .8s ease-in-out infinite alternate}
@keyframes tbR{to{translate:5px 0}}@keyframes tbL{to{translate:-5px 0}}@keyframes tbB{to{translate:0 5px}}
</style>`);

// settery: zmienne tej części zmieniane w innych częściach (importy są tylko do odczytu)
export function __set_sayMute(v) { return (sayMute = v); }
export function __set_fbOpen(v) { return (fbOpen = v); }
export function __set_sdOpen(v) { return (sdOpen = v); }
export function __set_holdGold(v) { return (holdGold = v); }
export function __set_holdXp(v) { return (holdXp = v); }
export function __set_offlineLog(v) { return (offlineLog = v); }
export function __set_fxQueue(v) { return (fxQueue = v); }
export { tkOpen, flyMade, DESIGN_KINDS, FUPG, F_KEY_STEP, F_LANE, GUIDE_ICO, HUNTER_SET, KING_SET, LURE_HOOD_ON, PEDIA_TIERS, RCOL, RNAME, SPECIAL_DROPS, TUT_CARP, bannerBusy, bannerQ, checkSetFx, designItem, doubleCatch, fCanBuy, fMaxed, fRank, fReqOk, fSpent, fbOpen, fishSpDot, fishTabsOn, floatText, flyFish, flyReward, flyToInv, ftOpen, fub, fxLayer, fxQueue, holdGold, holdXp, knowsDesign, levelUpBurst, makeDesign, makeRecipe, nextBanner, offlineLog, pct1, pediaCount, pediaStep, placeTut, playFx, rareBanner, releaseGold, releaseXp, renderTut, rewardTxt, rodDesignInPool, rodUpgraded, sayMute, sdOpen, setFxShow, setTierPrev, tutSide, tutTgt };
