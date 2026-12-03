# Tła walki dla biomów aktu 1 w stylu Olive forest: płaskie kolory, bez poświaty, sylwetki o 1–2 odcienie od ściany,
# piksel ×7 (138×90 → 966×630), linia stóp y=61, horyzont y=54. Każdy biom: 3 kształty × 2 palety.
import os, random, colorsys
import numpy as np
from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))
W, H, FEET = 138, 90, 61
HZ = FEET - 7
Y, X = np.mgrid[0:H, 0:W]
SKY = Y < HZ

def hexc(s): return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)
def ell(cx, cy, rx, ry): return ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 <= 1
def rect(x0, y0, x1, y1): return (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)
def tri(cx, ytop, ybot, half):
    t = np.clip((Y - ytop) / max(1, ybot - ytop), 0, 1)
    return (Y >= ytop) & (Y <= ybot) & (np.abs(X - cx) <= t * half + .5)
def poly(pts):
    from PIL import ImageDraw
    im = Image.new('L', (W, H)); ImageDraw.Draw(im).polygon(pts, fill=1); return np.array(im, bool)

def pal(wall, floor, sat=1.0, extra=None):
    # wspólna struktura jasności (jak Olive forest), odcień ściany / ziemi podany w stopniach
    L = dict(top=.19, wall=.226, far=.212, tree=.196, near=.176, line=.152,
             floor_hi=.34, floor=.29, mark=.26, rock=.32, rock_sh=.255, floor_dk=.245, floor_dk2=.21)
    S = dict(top=.09, wall=.10, far=.10, tree=.09, near=.09, line=.09,
             floor_hi=.15, floor=.15, mark=.15, rock=.12, rock_sh=.13, floor_dk=.14, floor_dk2=.13)
    out = {}
    for k in L:
        h = (floor if k in ('floor_hi', 'floor', 'mark', 'rock', 'rock_sh', 'floor_dk', 'floor_dk2') else wall) / 360
        r, g, b = colorsys.hls_to_rgb(h, L[k], min(1, S[k] * sat))
        out[k] = np.array([round(r * 255), round(g * 255), round(b * 255)], np.uint8)
    for k, v in (extra or {}).items(): out[k] = hexc(v)
    return out

def base(P, top=True):
    cv = np.zeros((H, W, 3), np.uint8); cv[:] = P['wall']
    if top: cv[:10] = P['top']
    return cv

def ground(cv, P, rnd, marks=18, rocks=0):
    cv[HZ:] = P['floor']; cv[HZ] = P['line']; cv[HZ + 1] = P['floor_hi']
    cv[FEET + 10:] = P['floor_dk']; cv[FEET + 18:] = P['floor_dk2']
    for _ in range(marks):
        x, y = rnd.randint(2, W - 6), rnd.randint(HZ + 3, FEET + 8); cv[y, x:x + rnd.randint(2, 4)] = P['mark']
    for _ in range(rocks):
        x, y = rnd.randint(4, W - 8), rnd.randint(HZ + 4, FEET + 7)
        cv[y, x:x + 4] = P['rock']; cv[y + 1, x - 1:x + 5] = P['rock_sh']

SIDES = lambda: list(range(2, 40, 12)) + list(range(100, 140, 12))   # pozycje przy brzegach (środek wolny dla postaci)

# ---------------- GRAVEYARD ----------------
def grave(cx, h, w=4):   # nagrobek z zaokrągloną górą
    return rect(cx - w, HZ - h + w, cx + w + 1, HZ + 1) | (ell(cx, HZ - h + w, w + .4, w) & (Y <= HZ - h + w))
def cross(cx, h):
    return rect(cx - 1, HZ - h, cx + 1, HZ + 1) | rect(cx - 3, HZ - h + 3, cx + 3, HZ - h + 5)
def deadtree(cx, top, rnd, col, cv):   # pień + kilka gałęzi ukośnych (linie 1 px)
    cv[rect(cx - 1, top, cx + 2, HZ + 1)] = col
    for _ in range(4):
        y = rnd.randint(top + 2, top + 18); d = rnd.choice([-1, 1]); ln = rnd.randint(5, 9)
        for i in range(ln):
            x, yy = cx + d * (i + 1), y - i // 2
            if 0 <= x < W: cv[yy, x] = col

def G1(P, rnd):   # nagrobki i krzyże wzdłuż horyzontu + martwe drzewa po bokach
    cv = base(P)
    for x in [8, 128]: deadtree(x, 10, rnd, P['tree'], cv)
    m = np.zeros((H, W), bool)
    for x in range(4, W, 11):
        if 44 < x < 94: continue
        m |= grave(x + rnd.randint(-2, 2), rnd.randint(9, 13)) if rnd.random() < .6 else cross(x, rnd.randint(10, 14))
    for x in range(50, 92, 14): m |= grave(x, 6, 3)            # w środku niskie, dalekie
    cv[m & SKY] = P['tree']
    ground(cv, P, rnd); return cv
def G2(P, rnd):   # krypta w dali + płot z prętów na całej szerokości
    cv = base(P)
    crypt = rect(52, 24, 86, HZ) | poly([(48, 25), (69, 12), (90, 25)])
    cv[crypt] = P['far']; cv[rect(65, 38, 73, HZ)] = P['wall']   # wejście
    for x in range(1, W, 4): cv[rect(x, 36, x + 1, HZ)] = P['tree']; cv[rect(x, 34, x + 1, 36) & (X % 8 == 1)] = P['tree']
    cv[rect(0, 39, W, 40)] = P['tree']; cv[rect(0, 50, W, 51)] = P['tree']
    ground(cv, P, rnd); return cv
def G3(P, rnd):   # pagórek z krzyżami + jedno wielkie martwe drzewo
    cv = base(P)
    hill = ell(100, HZ + 4, 60, 16) & SKY
    cv[hill] = P['far']
    for x, h in [(84, 18), (98, 24), (112, 22), (124, 16)]: cv[cross(x, h) & SKY] = P['tree']   # krzyże na pagórku
    deadtree(16, 6, rnd, P['near'], cv); deadtree(30, 22, rnd, P['tree'], cv)
    m = np.zeros((H, W), bool)
    for x in [44, 58]: m |= grave(x, 7, 3)
    cv[m & SKY] = P['tree']
    ground(cv, P, rnd); return cv

# ---------------- TUNDRA ----------------
def T1(P, rnd):   # świerki przy brzegach + zaspy przy horyzoncie
    cv = base(P)
    for x in SIDES():
        x += rnd.randint(-2, 2); cv[tri(x, rnd.randint(8, 16), HZ - 1, rnd.randint(6, 8))] = P['tree']
    drift = np.zeros((H, W), bool)
    for x in range(0, W + 8, 9): drift |= ell(x + rnd.randint(-2, 2), HZ, rnd.randint(7, 11), rnd.randint(2, 4))
    cv[drift & SKY] = P['far']
    ground(cv, P, rnd, marks=10); return cv
def T2(P, rnd):   # góry lodowe w dali (postrzępione trójkąty) + kilka świerków
    cv = base(P)
    mt = np.zeros((H, W), bool)
    for x, top, half in [(10, 14, 30), (40, 22, 26), (72, 18, 30), (104, 12, 32), (134, 20, 26)]: mt |= tri(x, top, HZ, half)
    cv[mt & SKY] = P['far']
    for x in [6, 20, 118, 131]: cv[tri(x + rnd.randint(-1, 1), rnd.randint(20, 26), HZ - 1, 5)] = P['tree']
    ground(cv, P, rnd, marks=10); return cv
def T3(P, rnd):   # lodowe kolce i bryły
    cv = base(P)
    for x in [4, 13, 22, 33, 106, 116, 125, 134]: cv[tri(x + rnd.randint(-1, 1), rnd.randint(18, 32), HZ, rnd.randint(2, 4))] = P['tree']
    for x in range(44, 96, 12): cv[tri(x + rnd.randint(-2, 2), rnd.randint(38, 44), HZ, 3)] = P['far']
    ground(cv, P, rnd, marks=8, rocks=4); return cv

# ---------------- DESERT ----------------
def cactus(cx, top, col, cv):
    cv[rect(cx - 1, top, cx + 2, HZ + 1)] = col
    cv[rect(cx - 5, top + 8, cx - 3, top + 14)] = col; cv[rect(cx - 5, top + 13, cx - 1, top + 15)] = col
    cv[rect(cx + 3, top + 5, cx + 5, top + 11)] = col; cv[rect(cx + 1, top + 10, cx + 5, top + 12)] = col
def D1(P, rnd):   # łagodne wydmy + kaktusy po bokach
    cv = base(P)
    dune = np.zeros((H, W), bool)
    for x, rx, ry in [(10, 40, 12), (70, 46, 8), (130, 44, 14)]: dune |= ell(x, HZ + 2, rx, ry)
    cv[dune & SKY] = P['far']
    for x, t in [(10, 26), (26, 34), (114, 30), (128, 24)]: cactus(x, t, P['tree'], cv)
    ground(cv, P, rnd, rocks=3); return cv
def D2(P, rnd):   # piramida i kolumny w dali
    cv = base(P)
    cv[tri(69, 14, HZ, 34) & SKY] = P['far']
    for x in [10, 22, 116, 128]:
        h = rnd.randint(18, 30); cv[rect(x - 2, HZ - h, x + 3, HZ)] = P['tree']; cv[rect(x - 3, HZ - h - 2, x + 4, HZ - h)] = P['tree']
    ground(cv, P, rnd, rocks=3); return cv
def D3(P, rnd):   # skalne płaskowyże (mesy) i łuk skalny
    cv = base(P)
    mesa = rect(0, 26, 30, HZ) | rect(30, 34, 40, HZ) | rect(108, 22, W, HZ) | rect(98, 32, 108, HZ)
    cv[mesa] = P['tree']
    arch = rect(56, 34, 82, 40) | rect(56, 34, 61, HZ) | rect(77, 34, 82, HZ)
    cv[arch & SKY] = P['far']
    ground(cv, P, rnd, rocks=4); return cv

# ---------------- VOLCANO ----------------
def V1(P, rnd):   # stożek wulkanu w dali + płaski słup dymu
    cv = base(P)
    cone = tri(69, 14, HZ, 58) & ~rect(60, 0, 79, 18)
    cv[cone & SKY] = P['far']
    smoke = np.zeros((H, W), bool)
    for i, (dx, y, r) in enumerate([(0, 12, 6), (4, 6, 7), (10, 1, 8)]): smoke |= ell(69 + dx, y, r, r * .7)
    cv[smoke & (Y < 18)] = P['top'] if 'smoke' not in P else P['smoke']
    for x in [6, 130]: cv[tri(x, 30, HZ, 7)] = P['tree']
    ground(cv, P, rnd, rocks=5); return cv
def V2(P, rnd):   # postrzępione skały + szczeliny lawy w ziemi (mały akcent)
    cv = base(P)
    for x in [3, 12, 24, 34, 104, 114, 126, 135]: cv[tri(x + rnd.randint(-1, 1), rnd.randint(14, 30), HZ, rnd.randint(4, 7))] = P['tree']
    for x in range(46, 94, 10): cv[tri(x + rnd.randint(-2, 2), rnd.randint(38, 44), HZ, 5)] = P['far']
    ground(cv, P, rnd, marks=10)
    for x0, y in [(14, HZ + 5), (96, HZ + 8), (60, FEET + 6)]:   # szczeliny: 1 px, nie w miejscu postaci
        for i in range(rnd.randint(6, 10)): cv[y + (i % 3 == 0), x0 + i] = P['lava']
    return cv
def V3(P, rnd):   # bazaltowe kolumny (prostokąty różnej wysokości)
    cv = base(P)
    for x in list(range(0, 40, 5)) + list(range(100, W, 5)):
        h = rnd.randint(14, 34); cv[rect(x, HZ - h, x + 4, HZ)] = P['tree']; cv[rect(x + 4, HZ - h, x + 5, HZ)] = P['near']
    for x in range(44, 96, 7): h = rnd.randint(4, 9); cv[rect(x, HZ - h, x + 5, HZ)] = P['far']
    ground(cv, P, rnd, rocks=4); return cv

BIOMES = {
 'graveyard': ([G1, G2, G3], {'slate': pal(200, 40, .7), 'moss': pal(140, 45, .6)}),
 'tundra':    ([T1, T2, T3], {'ice': pal(205, 205, .9), 'teal': pal(180, 200, .7)}),
 'desert':    ([D1, D2, D3], {'sand': pal(38, 40, 1.4), 'rose': pal(10, 30, 1.0)}),
 'volcano':   ([V1, V2, V3], {'ash': pal(15, 20, .5, {'lava': '#8a4a2a', 'smoke': '#2f2a28'}), 'ember': pal(355, 15, .9, {'lava': '#9a5030', 'smoke': '#32262a'})}),
}
for b, (fs, pals) in BIOMES.items():
    for pn, P in pals.items():
        for i, f in enumerate(fs, 1):
            Image.fromarray(f(P, random.Random(5))).save(os.path.join(D, f'{b}_{i}_{pn}.png'))
print('ok', sum(len(p) * 3 for _, p in BIOMES.values()))
