"""AUTOMAT GŁÓW – liczy środek głowy w każdym sprite postaci i zapisuje go w js/heads.js (blok HEAD_AUTO).
Głowa jest potrzebna do okrągłych portretów (ramki HP w walce, górny pasek): portret pokazuje tylko głowę.

Uruchomienie (z folderu gry, raz po dodaniu nowego przeciwnika / bohatera):
    python tools/heads.py
Wymaga: Python 3 + Pillow (pip install pillow).

Skrypt nadpisuje TYLKO blok HEAD_AUTO. Ręczne poprawki są w HEAD_MAN (js/heads.js) i mają pierwszeństwo – skrypt ich nie rusza.

Algorytm:
 1) środek ciała = średnia kolumna nieprzezroczystych pikseli w dolnych 2/3 sylwetki,
 2) pas głowy = 11/32 wysokości od pierwszego nieprzezroczystego rzędu,
 3) w każdym rzędzie pasa ciągły odcinek pikseli najbliższy środkowi ciała (pomija laski, broń, rogi z boku),
 4) środek głowy = średnia środków odcinków (x), środek pasa (y)."""
import glob, json, os, re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # folder gry (tools/..)
OUT = os.path.join(ROOT, 'js', 'heads.js')

def head(path):
    im = Image.open(path).convert('RGBA'); w, h = im.size; A = im.getchannel('A').load()
    op = lambda x, y: A[x, y] > 40
    rows = [y for y in range(h) if any(op(x, y) for x in range(w))]
    if not rows: return [w // 2, h // 4]
    y0, y1 = rows[0], rows[-1]
    xs = [x for y in range(y0 + (y1 - y0) // 3, y1 + 1) for x in range(w) if op(x, y)]
    cxB = sum(xs) / len(xs) if xs else w / 2
    band = max(6, round(h * 11 / 32)); cs, ry = [], []
    for y in range(y0, min(h, y0 + band)):
        best, x = None, 0
        while x < w:
            if not op(x, y): x += 1; continue
            a = x
            while x < w and op(x, y): x += 1
            m = (a + x - 1) / 2
            if best is None or abs(m - cxB) < abs(best - cxB): best = m
        if best is not None: cs.append(best); ry.append(y)
    cx = sum(cs) / len(cs) if cs else w / 2
    cy = (ry[0] + ry[-1]) / 2 if ry else h / 4
    return [round(cx, 1), round(cy, 1)]

auto = {}
for p in sorted(glob.glob(os.path.join(ROOT, 'assets', 'enemies', '*.png')) + glob.glob(os.path.join(ROOT, 'assets', 'hero', 'hero_*.png'))):
    rel = os.path.relpath(p, os.path.join(ROOT, 'assets')).replace('\\', '/')[:-4]
    auto[rel] = head(p)

src = open(OUT, encoding='utf-8').read()
block = 'export const HEAD_AUTO = {\n' + ''.join(f"  '{k}': [{v[0]}, {v[1]}],\n" for k, v in auto.items()) + '};'
src = re.sub(r'export const HEAD_AUTO = \{.*?\n\};', lambda m: block, src, count=1, flags=re.S)
open(OUT, 'w', encoding='utf-8').write(src)
print(f'HEAD_AUTO: {len(auto)} sprite(s) -> {OUT}')
