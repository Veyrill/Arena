// Makieta: kolory paneli (uklad New) dopasowane do tla Night forest. Tylko podmiana zmiennych palety z index.html (body.lay-new{--pa…}).
// Uruchom: npx electron mockups/panele-noc/shots.js  -> zrzuty <wariant>_<ekran>.png i porownanie.png w tym folderze
const path = require('path');
const fs = require('fs');
const L = require('../../tools/trailer/lib');
const HERE = __dirname;

// 0 = obecna paleta Cottage (bez zmian); N1–N3 = nowe palety
const PAL = {
  '0_cottage': '',
  // N1 Lupek: chlodny niebiesko-szary jak gory w tle; zlote naglowki i jagodowe przyciski zostaja jako cieply akcent
  N1_lupek: '--pa:#2a323c;--pb:#212830;--tb1:#303a45;--tb2:#181e25;--fr1:#9fb2c2;--fr2:#465565;--corner:#c4d3de;--tx:#eef2f5;--mut:#aab6c1;--bd:#3d4956;--card:#232b34;'
    + '--b2:#38434f;--b2hi:#55636f;--b2lo:#141920;--b2tx:#eef2f5;--b2hov:#414d5a;--ac:#8fb3a8;--sel:#7fa39a;--selhi:#b8d4cc;--sello:#3c564f',
  // N2 Swierk: ciemna zielen-turkus jak las i zorza; ramki szalwiowe
  N2_swierk: '--pa:#24302d;--pb:#1c2623;--tb1:#2b3a36;--tb2:#141c1a;--fr1:#a3bd9f;--fr2:#425a52;--corner:#c6dabd;--tx:#eef3ea;--mut:#a9b8a8;--bd:#37483f;--card:#1f2a27;'
    + '--b2:#33443f;--b2hi:#4f645d;--b2lo:#121a18;--b2tx:#eef3ea;--b2hov:#3c4f49;--ac:#a9c48f;--sel:#8fae7a;--selhi:#c9ddb5;--sello:#465c38',
  // N3 Noc i zloto: granatowe panele, zlote ramki – kontrast ciepla ramka / zimne tlo
  N3_granat: '--pa:#252b3b;--pb:#1d2230;--tb1:#2c3345;--tb2:#151925;--fr1:#c9a86a;--fr2:#5e4a30;--corner:#e2c48a;--tx:#f3eee2;--mut:#b4b0a6;--bd:#3a4157;--card:#202636;'
    + '--b2:#343c52;--b2hi:#4f5872;--b2lo:#12151f;--b2tx:#f3eee2;--b2hov:#3d4660'
};
const SCREENS = ['exp', 'fight', 'abil', 'fish'];

L.app.whenReady().then(async () => {
  const win = L.makeWin();
  const errs = [];
  win.webContents.on('console-message', (e, level, msg) => { if (level >= 3) errs.push(msg); });
  for (const [k, vars] of Object.entries(PAL)) {
    await L.openGame(win, { edit: require('../../tools/trailer/trailer_save') });
    await L.js(win, `document.getElementById('tr-cur') && document.getElementById('tr-cur').remove(), 1`);
    // + elementy z kolorem wpisanym na sztywno (panel questa #332a23, pas pod scena walki #2d251f) – w makiecie przez zmienne palety
    const FIX = 'body.lay-new #v-story{background:var(--card)}'
      + 'body.lay-new[data-floc=graveyard] #fightbox:not([hidden]){background:linear-gradient(transparent 537px,var(--pb) 537px),#0e0a07 url(assets/ui/fight/bg_graveyard.png) center top/966px 630px no-repeat !important}';
    if (vars) await L.js(win, `(() => { const s = document.createElement('style'); s.textContent = 'body.lay-new{${vars}}' + ${JSON.stringify(FIX)}; document.head.appendChild(s); return 1; })()`);
    for (const t of SCREENS) {
      if (t === 'fight') {   // walka w trakcie: Graveyard → Necromancer → Fight → Auto, zrzut po 3 s
        await L.tab(win, 'exp'); await L.sleep(400);
        await L.js(win, `document.querySelectorAll('.lcard')[1].click(), 1`); await L.sleep(400);
        await L.js(win, `document.querySelectorAll('.pkr')[4].click(), 1`); await L.sleep(300);
        await L.js(win, `document.querySelector('.pvgo').click(), 1`); await L.sleep(500);
        await L.js(win, `document.getElementById('go').click(), 1`); await L.sleep(3000);
      } else { await L.tab(win, t); await L.sleep(900); }
      fs.writeFileSync(path.join(HERE, `${k}_${t}.png`), (await win.webContents.capturePage()).toPNG());
      console.log('shot', k, t);
    }
  }
  console.log('BLEDY KONSOLI:', errs.length ? errs.join(' | ') : 'brak');
  L.app.quit();
});
