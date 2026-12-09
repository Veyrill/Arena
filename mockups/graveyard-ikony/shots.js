// Makieta ikon Graveyard w grze (tryb DEV, Crafting -> Gear): podmiana Bone Ring / Gravewalker Boots / Skullcrusher na kolejne warianty
// Uruchom: npx electron mockups/graveyard-ikony/shots.js -> gra_<wariant>.png w tym folderze
const path = require('path');
const fs = require('fs');
const L = require('../../tools/trailer/lib');
const HERE = __dirname;
const VARS = ['0_obecny', 'A_jasniej', 'B_duzo_jasniej', 'C_jasniej_kontur'];
L.app.whenReady().then(async () => {
  const win = L.makeWin(); const errs = [];
  win.webContents.on('console-message', (e, l, m) => { if (l >= 3) errs.push(m); });
  // tryb DEV (osobny zapis arena_save_dev) z zapisem lv16 – bez wyboru klasy, wszystkie zakladki odblokowane; uklad New
  const sv = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'saves', 'arena_save_lv16_20261123-1701.json'), 'utf8')); sv.me.name = 'Brann'; sv.t = Date.now();
  sv.fishing = sv.fishing || {}; sv.fishing.designs = {}; sv.fishing.recipes = {};   // zadnego nauczonego przepisu – odkrywa je sam tryb DEV
  await win.loadFile(path.join(L.ROOT, 'index.html'));
  await L.js(win, `localStorage.clear(); localStorage.setItem('arena_dev', '1'); localStorage.setItem('arena_save_dev', ${JSON.stringify(JSON.stringify(sv))}); localStorage.setItem('arena_layout', 'new'); localStorage.setItem('arena_dev_unlockall', '1'); sessionStorage.setItem('arena_slot', '1'); 1`);
  await win.loadFile(path.join(L.ROOT, 'index.html')); await L.sleep(1800);
  await L.js(win, `window.alert = () => {}; window.confirm = () => false; ['closeTreeMsg', 'closeQuestMsg', 'closeUnlPop', 'closeDunMsg'].forEach(f => { try { window[f] && window[f](); } catch (e) {} }); 1`);
  await L.tab(win, 'craft'); await L.sleep(900);
  await L.js(win, `(() => { const t = [...document.querySelectorAll('[onclick]')].find(e => /wildwood_pendant/.test(e.getAttribute('onclick'))); t && t.click(); return !!t; })()`); await L.sleep(500);
  for (const v of VARS) {
    await L.js(win, `(() => { const M = { ring_bone: 'ring', boots_gravewalker: 'boots', weapon_skullcrusher: 'mace' };
      document.querySelectorAll('img').forEach(i => { for (const k in M) if (i.src.includes(k) || i.dataset.gk === k) { i.dataset.gk = k; i.src = 'mockups/graveyard-ikony/' + M[k] + '_${v}.png'; } }); return 1; })()`);
    await L.sleep(400);
    fs.writeFileSync(path.join(HERE, `gra_${v}.png`), (await win.webContents.capturePage()).toPNG());
  }
  console.log('BLEDY KONSOLI:', errs.join(' | ') || 'brak');
  L.app.quit();
});
