// TRAILER – nagranie ujęć z gry (każde ujęcie = osobny plik w <WORK>/clips). Montaż: node tools/trailer/compose.js
// Uruchom: npx electron tools/trailer/record.js            (wszystkie ujęcia)
//          npx electron tools/trailer/record.js --only=hook,exped   (tylko wybrane)
const L = require('./lib');
const O = require('./overlay');
const { sleep, js } = L;

const only = ((process.argv.find(a => a.startsWith('--only=')) || '').slice(7)).split(',').filter(Boolean);
// środki wszystkich elementów pasujących do selektora
const centers = (win, sel) => js(win, `[...document.querySelectorAll(${JSON.stringify(sel)})].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.x + r.width / 2, r.y + r.height / 2])`);
const byText = (win, sel, re) => js(win, `(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(e => ${re}.test(e.textContent)); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
const goTab = async (win, t) => { await L.tab(win, t); await sleep(500); };
const cursor = (win, on) => js(win, `(document.getElementById('tr-cur') || {}).style && (document.getElementById('tr-cur').style.display = '${on ? '' : 'none'}'), 1`);
const cap = (win, t, sub) => js(win, O.caption(t, sub));
const waitFightEnd = async (win, max = 25000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < max) { if (await js(win, `/again|collect|back/i.test((document.getElementById('go') || {}).textContent || '')`)) return true; await sleep(200); }
  return false;
};
const startFight = async (win, land, mob, viaMouse) => {
  await goTab(win, 'exp'); await js(win, `window.collectExp && document.getElementById('go') && /collect|again/i.test(document.getElementById('go').textContent) && window.collectExp(), 1`);
  await sleep(300);
  await js(win, `document.querySelectorAll('.lcard')[${land}].click(), 1`); await sleep(500);
  await js(win, `document.querySelectorAll('.pkr')[${mob}].click(), 1`); await sleep(400);
  if (!viaMouse) { await js(win, `document.querySelector('.pvgo').click(), 1`); await sleep(600); }
};

const SCENES = {
  // 1. HAK: od razu walka z bossem Tundry (bez napisów – pierwsze sekundy Steam pokazuje bez dźwięku i w mikro-trailerze)
  async hook(win) {
    await startFight(win, 2, 4); await cursor(win, false);
    const stop = L.rec(win, 'hook');
    await sleep(400); await js(win, `document.getElementById('go').click(), 1`);
    await sleep(7500); await stop();
    await waitFightEnd(win); await cursor(win, true);
  },
  // 2. PLANSZA TYTUŁOWA
  async title(win) {
    await js(win, O.card(O.LOGO + '<div class="t1">A cozy pixel-art RPG</div><div class="t2">One warrior. Countless monsters. One growing backpack.</div>'));
    const stop = L.rec(win, 'title'); await sleep(4200); await stop();
    await js(win, O.card(null)); await sleep(400);
  },
  // 3. WYPRAWA: karty krain w aktach I–III
  async exped(win) {
    await goTab(win, 'exp'); await js(win, `window.collectExp && /collect|again/i.test((document.getElementById('go')||{}).textContent||'') && window.collectExp(), 1`);
    await sleep(300); await L.moveTo(win, 1300, 900, 10);
    const stop = L.rec(win, 'exped');
    await cap(win, 'Explore three acts', 'Hand-drawn lands full of monsters');
    for (const c of await centers(win, '.lcard')) { await L.moveTo(win, c[0], c[1] - 40, 330); await sleep(120); }
    const st = await centers(win, '.lstep');
    await L.click(win, st[1][0], st[1][1], 400); await sleep(250);
    for (const c of (await centers(win, '.lcard')).slice(0, 5)) { await L.moveTo(win, c[0], c[1] - 40, 300); await sleep(80); }   // akt III nie ma jeszcze grafik krain – pomijamy
    await sleep(500); await stop(); await cap(win, '');
    await js(win, `document.querySelectorAll('.lstep')[0].click(), 1`);
  },
  // 4. WALKA: wybór przeciwnika (Graveyard) i walka na Auto aż do łupu
  async fight(win) {
    await startFight(win, 1, 0, true);
    const stop = L.rec(win, 'fight');
    await cap(win, 'Fight with abilities and Rage', 'Play every turn yourself or let Auto follow your Battle Plan');
    const pk = await centers(win, '.pkr');
    for (const i of [1, 2, 3, 4]) { await L.click(win, pk[i][0], pk[i][1], 280); await sleep(220); }
    const f = await L.center(win, '.pvgo'); await L.click(win, f[0], f[1], 350); await sleep(500);
    const g = await L.center(win, '#go'); await L.click(win, g[0], g[1], 350);
    await L.moveTo(win, 1300, 960, 500);
    await waitFightEnd(win, 30000); await sleep(2200);
    await stop(); await cap(win, '');
    await js(win, `window.collectExp && window.collectExp(), 1`); await sleep(500);
  },
  // 5. EKWIPUNEK: dymki przedmiotów
  async gear(win) {
    await goTab(win, 'exp'); await L.moveTo(win, 700, 700, 10);
    const stop = L.rec(win, 'gear');
    await cap(win, 'Loot better gear', 'Six rarities, unique items and dungeon sets');
    for (const s of ['weapon', 'amulet', 'armor', 'ring']) {
      const c = await L.center(win, `.slot[data-t="${s}"],.slot[data-v="${s}"],.slot[data-sl="${s}"]`) || await js(win, `(() => { const e = [...document.querySelectorAll('.slot')].find(e => Object.values(e.dataset).includes('${s}')); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
      if (c) { await L.moveTo(win, c[0], c[1], 380); await sleep(950); }
    }
    await stop(); await cap(win, ''); await L.moveTo(win, 1300, 960, 10);
  },
  // 6. UMIEJĘTNOŚCI + PASSIVES
  async build(win) {
    await L.moveTo(win, 102, 700, 10);
    const stop = L.rec(win, 'build');
    await cap(win, 'Build your Warrior', 'Level up abilities and pick your path in the Passives tree');
    const a = await byText(win, 'button', '/^Abilities$/'); await L.click(win, a[0], a[1], 350); await sleep(300);
    for (const c of (await centers(win, '#v-abil .sk, .abcard, [onclick*="abLevelUp"], [onclick*="learnAbil"]')).slice(0, 4)) { await L.moveTo(win, c[0], c[1], 300); await sleep(350); }
    const p = await byText(win, 'button', '/Passives/'); await L.click(win, p[0], p[1], 450); await sleep(500);
    await L.moveTo(win, 1066, 420, 600); await sleep(1300);
    await stop(); await cap(win, '');
  },
  // 7. BESTIARY
  async best(win) {
    await L.moveTo(win, 102, 700, 10);
    const stop = L.rec(win, 'best');
    await cap(win, 'Fill the Bestiary', 'Every monster you study makes you stronger');
    const b = await byText(win, 'button', '/^Bestiary$/'); await L.click(win, b[0], b[1], 350); await sleep(500);
    await L.moveTo(win, 1000, 300, 600); await L.moveTo(win, 1200, 300, 700); await sleep(1500);
    await stop(); await cap(win, '');
  },
  // 8. LOCHY
  async dun(win) {
    await L.moveTo(win, 102, 700, 10);
    const stop = L.rec(win, 'dun');
    await cap(win, 'Raid six dungeons', 'Short runs, tough bosses and their own loot');
    const b = await byText(win, 'button', '/^Dungeons$/'); await L.click(win, b[0], b[1], 350); await sleep(500);
    for (let y = 165; y <= 450; y += 57) { await L.moveTo(win, 1000, y, 220); await sleep(90); }
    await sleep(900);
    await stop(); await cap(win, '');
  },
  // 9. ŁOWIENIE: wybór Catfish i start
  async fish(win) {
    await L.moveTo(win, 102, 700, 10);
    const stop = L.rec(win, 'fish');
    await cap(win, 'Fish while you sleep', 'AFK fishing with its own skill tree, rods and Fishpedia');
    const b = await byText(win, 'button', '/^Fishing$/'); await L.click(win, b[0], b[1], 350); await sleep(500);
    const cf = await byText(win, '#v-fish *, .fsel, div', '/^\\s*Catfish\\s*Requires/'); if (cf) { await L.click(win, cf[0], cf[1], 450); await sleep(300); }
    const g = await L.center(win, '#fish-toggle-btn'); await L.click(win, g[0], g[1], 450);
    await L.moveTo(win, 1300, 960, 600); await sleep(3200);
    await stop(); await cap(win, '');
    await js(win, `document.getElementById('fish-toggle-btn').click(), 1`);
  },
  // 10. CRAFTING / COOKING
  async craft(win) {
    await L.moveTo(win, 102, 800, 10);
    const stop = L.rec(win, 'craft');
    await cap(win, 'Cook, craft and upgrade', 'Turn monster parts and fish into gear and food');
    const b = await byText(win, 'button', '/^Crafting$/'); await L.click(win, b[0], b[1], 350); await sleep(400);
    for (const c of (await centers(win, '#v-craft .cell, #v-craft button')).slice(0, 5)) { await L.moveTo(win, c[0], c[1], 260); await sleep(160); }
    await sleep(900);
    await stop(); await cap(win, '');
  },
  // 11. PLANSZA KOŃCOWA
  async end(win) {
    await cursor(win, false);
    await js(win, O.card(O.LOGO + '<div class="t2">Offline · Single-player · No microtransactions</div><div class="t3">Coming soon to Steam</div>'));
    const stop = L.rec(win, 'end'); await sleep(5200); await stop();
    await js(win, O.card(null)); await cursor(win, true);
  }
};

L.app.whenReady().then(async () => {
  const win = L.makeWin();
  for (const [k, f] of Object.entries(SCENES)) {
    if (only.length && !only.includes(k)) continue;
    console.log('== scena', k);
    // każde ujęcie od świeżo wczytanej gry (stan po poprzednim, np. porażka z bossem, nie blokuje następnego)
    await L.openGame(win, { edit: require('./trailer_save') });
    await js(win, O.install);
    await sleep(800);
    try { await f(win); } catch (e) { console.error('scena', k, e); await L.shot(win, 'err_' + k); }
    await sleep(300);
  }
  L.app.quit();
});
