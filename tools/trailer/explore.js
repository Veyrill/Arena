// TRAILER – zrzuty i lista przycisków dla kolejnych kroków (do wyboru ujęć). Uruchom: npx electron tools/trailer/explore.js
const L = require('./lib');
const dump = win => L.js(win, `[...document.querySelectorAll('button,[onclick],.lcard,.mob,[data-i]')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && r.y < 1080; })
  .map(e => { const r = e.getBoundingClientRect(); return e.tagName + '#' + e.id + '.' + (e.className + '').slice(0, 30) + ' "' + e.textContent.trim().slice(0, 20) + '" ' + Math.round(r.x + r.width / 2) + ',' + Math.round(r.y + r.height / 2); }).join('\\n')`);
L.app.whenReady().then(async () => {
  const win = L.makeWin();
  await L.openGame(win, { edit: require('./trailer_save') });
  const steps = (process.argv.find(a => a.startsWith('--steps=')) || '--steps=').slice(8).split('||').filter(Boolean);
  let i = 0;
  for (const s of steps) {
    console.log('>>', s, await L.js(win, `(async () => { ${s} })()`).catch(e => 'ERR ' + e.message));
    await L.sleep(1200);
    await L.shot(win, 'ex_' + (i++));
  }
  console.log(await dump(win));
  L.app.quit();
});
