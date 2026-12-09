# Makieta: jasniejsze wersje ikony Wildwood Pendant (assets/amulet/amulet_wildwood.png, 16 px x4)
# Uruchom z folderu gry: python mockups/wisior/gen.py -> wisior_<wariant>.png (64 px) w tym folderze
from PIL import Image, ImageEnhance
import colorsys, os
D = os.path.dirname(os.path.abspath(__file__))
base = Image.open(os.path.join(D, '..', '..', 'assets', 'amulet', 'amulet_wildwood.png')).convert('RGBA').resize((16, 16), Image.NEAREST)

def bright(im, k, sat=1.0, lift=0):
    """Rozjasnienie: mnoznik jasnosci k (HSV value), nasycenie sat, lift = podniesienie najciemniejszych tonow"""
    out = im.copy(); px = out.load()
    for y in range(16):
        for x in range(16):
            r, g, b, a = px[x, y]
            if not a: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            v = min(1, v * k + lift * (1 - v)); s = min(1, s * sat)
            px[x, y] = tuple(round(c * 255) for c in colorsys.hsv_to_rgb(h, s, v)) + (a,)
    return out

def outline(im, col=(20, 12, 10, 255)):
    """Czarny kontur 1 px dookola (jak reszta ikon w grze) – tylko na pustych pikselach obok przedmiotu"""
    out = im.copy(); px = im.load(); po = out.load()
    for y in range(16):
        for x in range(16):
            if px[x, y][3]: continue
            if any(0 <= x + dx < 16 and 0 <= y + dy < 16 and px[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): po[x, y] = col
    return out

V = {
    '0_obecny': base,
    'A_jasniej': bright(base, 1.35),
    'B_duzo_jasniej': bright(base, 1.6, lift=.08),
    'C_jasniej_kontur': outline(bright(base, 1.45, lift=.05)),
    'D_cieplo_kontur': outline(bright(base, 1.5, sat=1.15, lift=.1)),
}
for k, im in V.items(): im.resize((64, 64), Image.NEAREST).save(os.path.join(D, f'wisior_{k}.png'))
print('ok')
