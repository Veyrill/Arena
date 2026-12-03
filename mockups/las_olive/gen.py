# Warianty minimalistycznego lasu w stylu Olive forest: płaskie kolory (bez poświaty i gradientów),
# kilka odcieni oliwki, piksel ×7 (138×90 → 966×630). Różnią się tylko sylwetkami.
import os, random
import numpy as np
from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))
W, H, FEET = 138, 90, 61
HZ = FEET - 7          # horyzont
Y, X = np.mgrid[0:H, 0:W]

def hexc(s): return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)
P = {k: hexc(v) for k, v in dict(
    top='#33352c', wall='#3c3f34', far='#393c31', tree='#35382e', near='#30332a',
    line='#282a23', floor_hi='#646249', floor='#55543f', mark='#4c4b39', rock='#5e5d47', rock_sh='#4a4938',
    floor_dk='#474735', floor_dk2='#3c3c2e').items()}

def ell(cx, cy, rx, ry): return ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 <= 1
def tri(cx, ytop, ybot, half):   # trójkąt (świerk) – szerokość rośnie w dół
    t = np.clip((Y - ytop) / max(1, ybot - ytop), 0, 1)
    return (Y >= ytop) & (Y <= ybot) & (np.abs(X - cx) <= t * half + .5)
SKY = Y < HZ

def base(top=True):
    cv = np.zeros((H, W, 3), np.uint8); cv[:] = P['wall']
    if top: cv[:10] = P['top']
    return cv

def ground(cv, rnd, marks=18, rocks=0, tufts=0):
    cv[HZ:] = P['floor']; cv[HZ] = P['line']; cv[HZ + 1] = P['floor_hi']
    cv[FEET + 10:] = P['floor_dk']; cv[FEET + 18:] = P['floor_dk2']
    for _ in range(marks):
        x, y = rnd.randint(2, W - 6), rnd.randint(HZ + 3, FEET + 8); cv[y, x:x + rnd.randint(2, 4)] = P['mark']
    for _ in range(rocks):   # płaskie kamyki: 2 kolory
        x, y = rnd.randint(4, W - 8), rnd.randint(HZ + 4, FEET + 7)
        cv[y, x:x + 4] = P['rock']; cv[y + 1, x - 1:x + 5] = P['rock_sh']
    for _ in range(tufts):   # kępki trawy przy horyzoncie (2 piksele w górę)
        x = rnd.randint(1, W - 3); cv[HZ - 2:HZ, x] = P['tree']; cv[HZ - 1, x + 1] = P['tree']

def trees_round(cv, rnd, col, xs, y0=12, crown=(6, 9)):   # pień + okrągła korona
    for x in xs:
        w = rnd.choice([2, 3]); cv[y0:HZ, x:x + w] = col
        cv[ell(x + w / 2, rnd.randint(y0 - 2, y0 + 4), rnd.randint(*crown), rnd.randint(crown[0] - 1, crown[1] - 2)) & SKY] = col

def F1(rnd):   # obecne Olive forest – okrągłe korony po bokach, niskie krzaki w środku
    cv = base()
    trees_round(cv, rnd, P['tree'], [x + rnd.randint(-2, 2) for x in list(range(2, 44, 13)) + list(range(96, 140, 13))])
    for x in range(44, 96, 17): cv[ell(x + rnd.randint(-3, 3), HZ, rnd.randint(7, 10), rnd.randint(3, 5)) & SKY] = P['tree']
    ground(cv, rnd); return cv

def F2(rnd):   # świerki – trójkątne sylwetki, dwa rozmiary
    cv = base()
    for x in [3, 15, 27, 40, 99, 111, 123, 135]:
        x += rnd.randint(-2, 2); top = rnd.randint(8, 18); cv[tri(x, top, HZ - 2, rnd.randint(6, 8)) | ((abs(X - x) <= 0) & (Y >= HZ - 3) & SKY)] = P['tree']
    for x in range(52, 90, 9): cv[tri(x + rnd.randint(-2, 2), rnd.randint(34, 40), HZ - 1, 4)] = P['far']
    ground(cv, rnd); return cv

def F3(rnd):   # dwa plany: dalekie drzewa (prawie niewidoczne) + bliższe po bokach
    cv = base()
    trees_round(cv, rnd, P['far'], [x + rnd.randint(-2, 2) for x in range(4, 136, 9)], y0=16, crown=(4, 6))
    trees_round(cv, rnd, P['tree'], [x + rnd.randint(-1, 1) for x in [4, 18, 30, 106, 118, 131]], y0=8, crown=(7, 10))
    ground(cv, rnd); return cv

def F4(rnd):   # grube pnie przy brzegach jako rama, środek pusty
    cv = base(top=False)
    for x0, w in [(-2, 9), (14, 5), (118, 5), (130, 10)]:
        cv[0:HZ + 1, max(0, x0):x0 + w] = P['near']
        cv[HZ - 2:HZ + 1, max(0, x0 - 2):x0 + w + 2] = P['near']   # rozszerzenie u nasady
    cv[ell(10, 0, 26, 9)] = P['near']; cv[ell(128, 0, 26, 9)] = P['near']   # korony uciete u góry
    for x in range(30, 110, 11): cv[18:HZ, x + rnd.randint(-2, 2):x + 2] = P['far']
    ground(cv, rnd); return cv

def F5(rnd):   # gęste zarośla wzdłuż horyzontu + kilka smukłych pni
    cv = base()
    for x in [6, 22, 38, 100, 116, 132]: cv[14:HZ, x + rnd.randint(-2, 2):x + 2] = P['tree']
    bush = np.zeros((H, W), bool)
    for x in range(0, W + 8, 7): bush |= ell(x + rnd.randint(-2, 2), HZ, rnd.randint(5, 8), rnd.randint(4, 8 if (x < 40 or x > 98) else 5))
    cv[bush & SKY] = P['tree']
    ground(cv, rnd, tufts=0); return cv

def F6(rnd):   # korony u góry jako falisty pas (sklepienie lasu) + pnie
    cv = base(top=False)
    canopy = Y < 8
    for x in range(-4, W + 8, 6): canopy |= ell(x + rnd.randint(-1, 1), rnd.randint(6, 12), rnd.randint(5, 8), rnd.randint(3, 6))
    cv[canopy] = P['tree']
    for x in [4, 17, 31, 45, 92, 106, 120, 133]: cv[8:HZ, x + rnd.randint(-2, 2):x + 3] = P['tree']
    ground(cv, rnd); return cv

def F7(rnd):   # F1 + kamyki i kępki trawy (więcej życia na ziemi, nadal płasko)
    cv = F1(rnd); ground(cv, rnd, rocks=5, tufts=22); return cv

def F8(rnd):   # sama polana: tylko daleka linia lasu przy horyzoncie (najprostszy)
    cv = base()
    band = (Y >= HZ - 10) & SKY
    edge = np.zeros((H, W), bool)
    for x in range(0, W + 6, 5): edge |= ell(x + rnd.randint(-1, 1), HZ - 10, rnd.randint(3, 5), rnd.randint(2, 5))
    cv[(band | edge) & SKY] = P['far']
    for x in [3, 16, 122, 134]: cv[4:HZ, x:x + 3] = P['tree']   # pojedyncze pnie przy brzegach
    ground(cv, rnd); return cv

# PALETY – ta sama jasność i nasycenie co oliwka, zmienia się tylko odcień (osobno „ściana” i „ziemia”)
import colorsys
OLIVE = {k: v.copy() for k, v in P.items()}
FLOOR_KEYS = {'floor_hi', 'floor', 'mark', 'rock', 'rock_sh', 'floor_dk', 'floor_dk2'}
def recolor(hw, hf, sat):   # hw / hf = odcień ściany / ziemi w stopniach, sat = mnożnik nasycenia
    out = {}
    for k, c in OLIVE.items():
        h, l, s_ = colorsys.rgb_to_hls(*(c / 255))
        r, g, b = colorsys.hls_to_rgb((hf if k in FLOOR_KEYS else hw) / 360, l, min(1, s_ * sat))
        out[k] = np.array([round(r * 255), round(g * 255), round(b * 255)], np.uint8)
    return out
PALS = {
 'olive': OLIVE,
 'moss':  recolor(110, 75, 1.0),    # chłodniejsza zieleń, mech
 'teal':  recolor(170, 50, 1.0),    # morski, wilgotny las
 'slate': recolor(220, 35, .8),     # szaroniebieski – noc
 'plum':  recolor(280, 30, .8),     # fioletowy zmierzch
 'rust':  recolor(18, 38, 1.2),     # jesień, rdza
 'brown': recolor(30, 34, .7),      # brąz paneli gry
}
for pal, pc in PALS.items():
    P.clear(); P.update(pc)
    for i, f in enumerate([F1, F2, F3, F4, F5, F6, F7, F8], 1):
        cv = f(random.Random(5)); Image.fromarray(cv).save(os.path.join(D, f'L{i}_{pal}.png'))
print('palety:', list(PALS))
