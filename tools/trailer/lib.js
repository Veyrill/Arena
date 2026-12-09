// TRAILER – wspólne narzędzia nagrywania (Electron, okno poza ekranem 1920×1080).
// Gra działa w osobnym folderze danych (nie rusza zapisów gracza), z zapisem lv16 z saves/, układem New
// i odblokowaną całą zawartością (arena_nrm_unlockall). Przyciski DEV / New game / Panel są ukryte.
// Klatki: zdarzenie 'paint' trzyma ostatni obraz, zegar 30 kl./s wysyła go do ffmpeg (stały czas filmu = czas rzeczywisty).
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn, execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const W = 1920, H = 1080, FPS = 30;
const WORK = process.env.TRAILER_WORK || path.join(require('os').tmpdir(), 'grindborn_trailer');
fs.mkdirSync(WORK, { recursive: true });
const FFMPEG = process.env.FFMPEG || execSync('python -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"').toString().trim();

app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.setPath('userData', path.join(WORK, 'userdata'));

process.on('unhandledRejection', e => { console.error('BLAD', e); app.exit(1); });
const tab = (win, t) => js(win, `(document.querySelector('button[data-t="${t}"],button[data-v="${t}"]') || {}).click ? (document.querySelector('button[data-t="${t}"],button[data-v="${t}"]').click(), 1) : 0`);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// okno poza ekranem; last = ostatnia namalowana klatka (BGRA)
function makeWin() {
  const win = new BrowserWindow({ width: W, height: H, show: false, useContentSize: true, enableLargerThanScreen: true, frame: false, backgroundColor: '#000000',
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  win.setContentSize(W, H);
  win.webContents.setFrameRate(FPS);
  win.last = null;
  win.webContents.on('paint', (e, dirty, img) => { const s = img.getSize(); if (s.width === W && s.height === H) { win.last = img; win.fresh = true; } });   // bez kopiowania – bitmapa dopiero przy zapisie klatki
  return win;
}

// nagranie: rec(win, 'nazwa') → stop() zwraca obietnicę zakończenia pliku
function rec(win, name) {
  const out = path.join(WORK, 'clips', name + '.mp4');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '12', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now(); let n = 0, on = true, buf = null;
  const tick = () => {
    if (!on) return;
    const want = Math.floor((Date.now() - t0) / (1000 / FPS));
    // klatka = ostatni obraz; gdy enkoder nie nadąża (kolejka > 4 klatek), powtarzamy poprzednią zamiast kopiować nową
    while (n < want) {
      if (win.last && (win.fresh || !buf) && ff.stdin.writableLength < 4 * W * H * 4) { buf = win.last.toBitmap(); win.fresh = false; }
      if (buf) ff.stdin.write(buf); n++;
    }
    setTimeout(tick, 8);
  };
  tick();
  return () => new Promise(res => { on = false; ff.on('close', () => { console.log('clip', name, (n / FPS).toFixed(1) + 's'); res(out); }); ff.stdin.end(); });
}

async function shot(win, name) {
  const img = await win.webContents.capturePage();
  const f = path.join(WORK, 'shots', name + '.png'); fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, img.toPNG()); console.log('shot', f);
}

const js = (win, code) => win.webContents.executeJavaScript(code, true);

// sztuczny kursor (offscreen nie rysuje kursora systemu): grafika kursora gry, podąża za mouseMove
const CURSOR_JS = `(() => { if (document.getElementById('tr-cur')) return;
  const c = document.createElement('img'); c.id = 'tr-cur'; c.src = 'assets/ui/cursor.png';
  c.style.cssText = 'position:fixed;left:-100px;top:-100px;width:32px;height:32px;image-rendering:pixelated;pointer-events:none;z-index:2147483647;transition:transform .08s';
  document.body.appendChild(c);
  addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
  addEventListener('mousedown', () => c.style.transform = 'scale(.85)', true);
  addEventListener('mouseup', () => c.style.transform = '', true); })()`;

// płynny ruch myszy do (x, y) i klik
let mx = W / 2, my = H / 2;
async function moveTo(win, x, y, ms = 450) {
  const steps = Math.max(1, Math.round(ms / 16)), sx = mx, sy = my;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    mx = sx + (x - sx) * e; my = sy + (y - sy) * e;
    win.webContents.sendInputEvent({ type: 'mouseMove', x: Math.round(mx), y: Math.round(my) });
    await sleep(16);
  }
}
async function click(win, x, y, ms) {
  if (x !== undefined) await moveTo(win, x, y, ms);
  // klik = element pod kursorem (.click() w stronie) + wciśnięcie sztucznego kursora; prawdziwe mouseDown/Up gubiły się, gdy gra przerysowywała listę
  const px = Math.round(mx), py = Math.round(my);
  await js(win, `(() => { const c = document.getElementById('tr-cur'); if (c) { c.style.transform = 'scale(.85)'; setTimeout(() => c.style.transform = '', 110); }
    const e = document.elementFromPoint(${px}, ${py}); if (e) e.click(); return 1; })()`);
  await sleep(100);
}
// środek elementu (selektor CSS); null = brak
const center = (win, sel) => js(win, `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; })()`);
async function clickSel(win, sel, ms) { const c = await center(win, sel); if (!c) { console.warn('brak elementu', sel); return false; } await click(win, c[0], c[1], ms); return true; }
async function hoverSel(win, sel, ms) { const c = await center(win, sel); if (!c) { console.warn('brak elementu', sel); return false; } await moveTo(win, c[0], c[1], ms); return true; }
async function key(win, k) { win.webContents.sendInputEvent({ type: 'keyDown', keyCode: k }); win.webContents.sendInputEvent({ type: 'char', keyCode: k }); await sleep(40); win.webContents.sendInputEvent({ type: 'keyUp', keyCode: k }); }

// gra gotowa do nagrania: zapis lv16 w slocie 1, układ New, wszystko odblokowane, bez przycisków DEV
async function openGame(win, opts = {}) {
  const sv = JSON.parse(fs.readFileSync(path.join(ROOT, 'saves', opts.save || 'arena_save_lv16_20261123-1701.json'), 'utf8'));
  sv.me.name = opts.name || 'Brann'; sv.t = Date.now();   // imię bohatera w trailerze; t = teraz (bez okna postępu offline)
  if (opts.edit) opts.edit(sv);
  const save = JSON.stringify(sv);
  await win.loadFile(path.join(ROOT, 'index.html'));
  await js(win, `localStorage.clear(); localStorage.setItem('arena_save_1', ${JSON.stringify(save)}); localStorage.setItem('arena_layout', 'new');
    localStorage.setItem('arena_nrm_unlockall', '1'); ${opts.extra || ''} sessionStorage.setItem('arena_slot', '1'); 1`);
  await win.loadFile(path.join(ROOT, 'index.html'));
  await sleep(1500);
  await js(win, `(() => { const s = document.createElement('style'); s.textContent = '#devbtn,#newgamebtn,#devpbtn{display:none!important}'; document.head.appendChild(s);
    window.alert = () => {}; window.confirm = () => false;
    ['closeTreeMsg', 'closeQuestMsg', 'closeUnlPop', 'closeDunMsg'].forEach(f => { try { window[f] && window[f](); } catch (e) {} }); 1 })()`);
  await js(win, CURSOR_JS);
  await sleep(500);
}

module.exports = { tab, app, W, H, FPS, WORK, ROOT, FFMPEG, sleep, makeWin, rec, shot, js, moveTo, click, clickSel, hoverSel, key, center, openGame, CURSOR_JS };
