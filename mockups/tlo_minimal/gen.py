# Minimalistyczne tło walki: kilka kolorów z palety gry (ciemny ciepły brąz), proste kształty, piksel ×7.
# Tło ma nie przyciągać wzroku – tylko „ściana / dal” i „ziemia”, lekko jaśniejsze od paneli gry,
# żeby ciemni przeciwnicy (Bear, Boar) nadal odcinali się od tła.
import os, random
import numpy as np
from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))
W, H, FEET = 138, 90, 61   # ×7 = 966×630, linia stóp 428 px

def hexc(s): return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)
def ell(cx, cy, rx, ry):
    y, x = np.mgrid[0:H, 0:W]; return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1

def make(P, trees=False, light=False, seed=5):
    C = {k: hexc(v) for k, v in P.items()}; rnd = random.Random(seed)
    cv = np.zeros((H, W, 3), np.uint8)
    hz = FEET - 7                       # horyzont – trochę nad stopami
    cv[:hz] = C['wall']
    cv[:10] = C['wall_top']             # ciemniejszy pas u góry (jak w scenie Classic)
    if light:                           # słaba, schodkowa poświata za środkiem sceny
        for rx, ry, k in [(60, 34, 'wall_l1'), (38, 22, 'wall_l2')]:
            m = ell(W / 2, hz, rx, ry); m[hz:] = False; cv[m] = C[k]
    if trees:                           # sylwetki drzew – jeden odcień od ściany, bez obrysów i detali
        for x in list(range(2, 44, 13)) + list(range(96, 140, 13)):
            x += rnd.randint(-2, 2); w = rnd.choice([2, 3])
            cv[12:hz, x:x + w] = C['tree']
            cv[ell(x + w / 2, rnd.randint(10, 16), rnd.randint(6, 9), rnd.randint(5, 7))[:, :] & (np.mgrid[0:H, 0:W][0] < hz)] = C['tree']
        for x in range(44, 96, 17):     # w środku tylko niskie, bardzo słabe kształty
            cv[ell(x + rnd.randint(-3, 3), hz, rnd.randint(7, 10), rnd.randint(3, 5)) & (np.mgrid[0:H, 0:W][0] < hz)] = C['tree']
    cv[hz:] = C['floor']                # ziemia
    cv[hz] = C['line']                  # linia horyzontu
    cv[hz + 1] = C['floor_hi']          # jasny brzeg ziemi
    if light:
        for rx, ry, k in [(58, 9, 'floor_l1'), (36, 5, 'floor_l2')]:
            m = ell(W / 2, FEET + 1, rx, ry); m[:hz + 2] = False; cv[m] = C[k]
    cv[FEET + 10:] = C['floor_dk']      # ziemia bliżej widza – ciemniej (schodek)
    cv[FEET + 18:] = C['floor_dk2']
    for _ in range(18):                 # kilka kresek na ziemi – ledwo widoczne
        x, y = rnd.randint(2, W - 6), rnd.randint(hz + 3, FEET + 8)
        if not light or not ell(W / 2, FEET + 1, 58, 9)[y, x]: cv[y, x:x + rnd.randint(2, 4)] = C['floor_mark']
    return Image.fromarray(cv)

BROWN = dict(wall_top='#3a322b', wall='#443b33', wall_l1='#4a4037', wall_l2='#50463c', tree='#3d352e',
             line='#2e2722', floor_hi='#6a5d4e', floor='#5a4f42', floor_l1='#615547', floor_l2='#685b4c',
             floor_mark='#51473c', floor_dk='#4d443a', floor_dk2='#413a32')
OLIVE = dict(wall_top='#33352c', wall='#3c3f34', wall_l1='#42453a', wall_l2='#484c3f', tree='#35382e',
             line='#282a23', floor_hi='#646249', floor='#55543f', floor_l1='#5c5b45', floor_l2='#63624b',
             floor_mark='#4c4b39', floor_dk='#474735', floor_dk2='#3c3c2e')
SLATE = dict(wall_top='#30323a', wall='#393b44', wall_l1='#3f414b', wall_l2='#454852', tree='#33353e',
             line='#25262c', floor_hi='#625c57', floor='#53504c', floor_l1='#5a5651', floor_l2='#615c57',
             floor_mark='#4a4743', floor_dk='#45423f', floor_dk2='#3a3836')
out = {
 'M1': make(BROWN),                          # dwa pasy: dal + ziemia
 'M2': make(BROWN, trees=True),              # + ledwo widoczne sylwetki drzew
 'M3': make(BROWN, light=True),              # + słaba poświata na środku
 'M4': make(BROWN, trees=True, light=True),  # sylwetki + poświata
 'M5': make(OLIVE, trees=True),              # oliwkowy las – sylwetki drzew, bez poświaty (jednolita ściana i ziemia); w grze: assets/ui/fight/bg_forest_olive.png
 'M6': make(SLATE, trees=True, light=True),  # chłodny łupek (np. noc / jaskinia)
}
for k, im in out.items(): im.save(os.path.join(D, f'{k}.png'))
for k, im in out.items():
    a = np.array(im, float); L = np.sort((a @ [.299, .587, .114]).ravel())
    print(k, 'jasnosc min/50%/max:', int(L[0]), int(L[len(L) // 2]), int(L[-1]), 'kolorow:', len({tuple(p) for p in np.array(im).reshape(-1, 3)}))
