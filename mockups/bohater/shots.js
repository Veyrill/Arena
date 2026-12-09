// Makieta bohatera w grze: podmiana hero_warrior.png na animowany APNG (oddech) i wersje na akty.
// Uruchom: npx electron mockups/bohater/shots.js  -> zrzuty gra_<wersja>.png i klipy (folder roboczy) do film.mp4
const path = require('path');
const fs = require('fs');
const L = require('../../tools/trailer/lib');
const HERE = __dirname;
const swap = f => `(() => { window.__hero = 'mockups/bohater/${f}'; if (!window.__heroT) window.__heroT = setInterval(() => {
  document.querySelectorAll('img[src*="hero/hero_warrior"]').forEach(i => { i.src = window.__hero; });
  document.querySelectorAll('[style*="hero/hero_warrior"]').forEach(e => { e.style.backgroundImage = 'url(' + window.__hero + ')'; });
}, 50); return 1; })()`;
async function toFight(win) {   // Graveyard → Necromancer → Fight (bez Auto: bohater stoi i oddycha)
  await L.tab(win, 'exp'); await L.sleep(400);
  await L.js(win, `document.querySelectorAll('.lcard')[1].click(), 1`); await L.sleep(400);
  await L.js(win, `document.querySelectorAll('.pkr')[4].click(), 1`); await L.sleep(300);
  await L.js(win, `document.querySelector('.pvgo').click(), 1`); await L.sleep(900);
}
L.app.whenReady().then(async () => {
  const win = L.makeWin(); const errs = [];
  win.webContents.on('console-message', (e, level, msg) => { if (level >= 3) errs.push(msg); });
  const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
  for (const k of ['akt1', 'akt2', 'akt3', 'end']) {
    if (only && !only.includes(k)) continue;
    await L.openGame(win, { edit: require('../../tools/trailer/trailer_save') });
    await L.js(win, `document.getElementById('tr-cur') && document.getElementById('tr-cur').remove(), 1`);
    await L.js(win, swap(`anim_${k}_B.png`)); await toFight(win);
    fs.writeFileSync(path.join(HERE, `gra_${k}.png`), (await win.webContents.capturePage()).toPNG());
    if (k === 'akt2') for (const v of ['A', 'B', 'C']) {   // klip 4 s dla kazdego tempa oddechu
      await L.js(win, swap(`anim_akt2_${v}.png`)); await L.sleep(300);
      const stop = L.rec(win, 'hero_' + v); await L.sleep(4200); await stop();
    }
    if (k !== 'akt2') { const stop = L.rec(win, 'hero_' + k); await L.sleep(4200); await stop(); }
    console.log('ok', k);
  }
  console.log('BLEDY KONSOLI:', errs.length ? errs.join(' | ') : 'brak');
  L.app.quit();
});
