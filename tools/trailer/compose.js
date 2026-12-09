// TRAILER – montaż ujęć z <WORK>/clips w jeden film: promo/Grindborn_trailer.mp4
// Uruchom: node tools/trailer/compose.js   (po npx electron tools/trailer/record.js)
// Przejścia: krótkie przenikanie (XF s). Ujęcie „hook” = środek walki powiększony ×2 (nearest neighbor – ostre piksele).
// Steam: 1920×1080, 30 kl./s, H.264 + AAC (cicha ścieżka – gra nie ma jeszcze dźwięku), stały bitrate 8 Mb/s (Steam zaleca 5000+ kb/s; sam pixel art skompresowałby się do ~1,4 Mb/s).
const path = require('path');
const fs = require('fs');
const { execSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const WORK = process.env.TRAILER_WORK || path.join(require('os').tmpdir(), 'grindborn_trailer');
const FFMPEG = process.env.FFMPEG || execSync('python -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"').toString().trim();
const OUT = path.join(ROOT, 'promo', 'Grindborn_trailer.mp4');
const XF = 0.3;

// [ujęcie, początek s, koniec s, filtr dodatkowy]
const CUTS = [
  ['hook', 0.6, 7.0, 'crop=960:540:588:108,scale=1920:1080:flags=neighbor'],
  ['title', 0.4, 4.2],   // od 0,4 s – plansza już w pełni zakryła grę
  ['exped', 0.3, 6.9],
  ['fight', 0.2, 10.9],
  ['gear', 0.2, 5.9],
  ['build', 0.2, 7.3],
  ['best', 0.3, 4.6],
  ['dun', 0.3, 4.6],
  ['fish', 0.3, 6.4],
  ['end', 0.4, 5.2]
];

const args = ['-y', '-loglevel', 'error'];
CUTS.forEach(([n]) => args.push('-i', path.join(WORK, 'clips', n + '.mp4')));
const f = [];
CUTS.forEach(([n, a, b, extra], i) => f.push(`[${i}:v]trim=${a}:${b},setpts=PTS-STARTPTS,fps=30,format=yuv420p${extra ? ',' + extra : ''},setsar=1[v${i}]`));
let prev = 'v0', t = CUTS[0][2] - CUTS[0][1];
for (let i = 1; i < CUTS.length; i++) {
  const off = (t - XF).toFixed(3), o = i === CUTS.length - 1 ? 'vx' : 'x' + i;
  f.push(`[${prev}][v${i}]xfade=transition=fade:duration=${XF}:offset=${off}[${o}]`);
  prev = o; t = t - XF + (CUTS[i][2] - CUTS[i][1]);
}
f.push(`[vx]fade=t=out:st=${(t - 0.8).toFixed(3)}:d=0.8[vout]`);
args.push('-f', 'lavfi', '-t', t.toFixed(3), '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
args.push('-filter_complex', f.join(';'), '-map', '[vout]', '-map', `${CUTS.length}:a`,
  '-c:v', 'libx264', '-preset', 'slow', '-b:v', '8M', '-minrate', '8M', '-maxrate', '8M', '-bufsize', '16M', '-x264-params', 'nal-hrd=cbr', '-pix_fmt', 'yuv420p', '-r', '30', '-profile:v', 'high',
  '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', OUT);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const r = spawnSync(FFMPEG, args, { stdio: 'inherit' });
if (r.status) process.exit(r.status);
console.log('gotowe:', OUT, t.toFixed(1) + ' s');
