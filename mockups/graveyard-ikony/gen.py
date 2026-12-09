# Makieta: jasniejsze ikony przepisow Graveyard (Bone Ring, Gravewalker Boots, Skullcrusher), 16 px x4
# Uruchom z folderu gry: python mockups/graveyard-ikony/gen.py -> <ikona>_<wariant>.png (64 px) w tym folderze
from PIL import Image
import colorsys, os
D = os.path.dirname(os.path.abspath(__file__))
ICONS = {'ring': 'ring/ring_bone.png', 'boots': 'boots/boots_gravewalker.png', 'mace': 'weapon/weapon_skullcrusher.png'}

def bright(im, k, lift=0):
    """jasnosc (HSV value) x k, lift podnosi najciemniejsze tony; czarny kontur zostaje czarny"""
    out = im.copy(); px = out.load()
    for y in range(16):
        for x in range(16):
            r, g, b, a = px[x, y]
            if not a or max(r, g, b) < 12: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            v = min(1, v * k + lift * (1 - v))
            px[x, y] = tuple(round(c * 255) for c in colorsys.hsv_to_rgb(h, s, v)) + (a,)
    return out

def black_outline(im):
    """kontur czysto czarny: najciemniejsze piksele brzegu -> #000, plus 1 px dookola tam, gdzie konturu brak"""
    out = im.copy(); px = im.load(); po = out.load()
    for y in range(16):
        for x in range(16):
            if px[x, y][3]:
                edge = any(not (0 <= x + dx < 16 and 0 <= y + dy < 16) or not px[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                if edge and sum(px[x, y][:3]) < 150: po[x, y] = (0, 0, 0, 255)
            elif any(0 <= x + dx < 16 and 0 <= y + dy < 16 and px[x + dx, y + dy][3] and sum(px[x + dx, y + dy][:3]) >= 150 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                po[x, y] = (0, 0, 0, 255)
    return out

for k, f in ICONS.items():
    base = Image.open(os.path.join(D, '..', '..', 'assets', f)).convert('RGBA').resize((16, 16), Image.NEAREST)
    L = .12 if k == 'boots' else 0   # buty prawie czarne – samo mnozenie jasnosci nic nie daje, wiec mocniej podnosimy ciemne tony
    V = {'0_obecny': base, 'A_jasniej': bright(base, 1.35, L), 'B_duzo_jasniej': bright(base, 1.6, .06 + L),
         'C_jasniej_kontur': black_outline(bright(base, 1.45, .04 + L))}
    for v, im in V.items(): im.resize((64, 64), Image.NEAREST).save(os.path.join(D, f'{k}_{v}.png'))
print('ok')
