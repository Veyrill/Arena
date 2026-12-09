// Zrzuty gry (uklad New, 1920x1080) z kazdym wariantem tla zamiast muru. Uruchom: npx electron mockups/tlo-gry/shots.js [--only=D,E]
const path = require('path');
const fs = require('fs');
const L = require('../../tools/trailer/lib');
const HERE = __dirname;
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const VARS = [['0_obecne', null], ...'ABCDEFGHIJKLMNOPQ'.split('').map(k => [k, `bg_${k}.png`])].filter(([k]) => !ONLY.length || ONLY.includes(k));
L.app.whenReady().then(async () => {
  const win = L.makeWin();
  for (const [k, f] of VARS) {
    await L.openGame(win, { edit: require('../../tools/trailer/trailer_save') });
    await L.js(win, `document.getElementById('tr-cur') && document.getElementById('tr-cur').remove(), 1`);
    // to samo co mur w index.html: obraz 320x180 x6 + ta sama winieta
    if (f) await L.js(win, `(() => { const s = document.createElement('style'); s.textContent = 'html:has(body.lay-new[data-bgk=brick])::before{background:radial-gradient(ellipse at center,transparent 40%,rgba(0,0,0,.6) 100%),url(mockups/tlo-gry/${f}) 0 0/1920px 1080px no-repeat !important}'; document.head.appendChild(s); return 1; })()`);
    for (const t of ['exp', 'fish']) {
      await L.tab(win, t); await L.sleep(900);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(HERE, `gra_${k}_${t}.png`), img.toPNG()); console.log('shot', k, t);
    }
  }
  L.app.quit();
});
