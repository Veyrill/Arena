# Generator tla gry (uklad New, zamiast muru z cegiel). Natywnie 320x180, w grze x6 = 1920x1080.
# Malo detali: duze plamy, schodkowe gradienty z ditheringiem Bayera, niski kontrast (tlo lezy pod panelami).
# Widac glownie dol ekranu (pod srodkowym panelem) i prawy dolny rog – tam jest najwiecej ksztaltow.
# Uzycie: python gen.py  -> bg_A.png, bg_B.png, bg_C.png (potem node shots.js -> zrzuty w grze)
import math, os, random
from PIL import Image

W, H = 320, 180
HERE = os.path.dirname(os.path.abspath(__file__))
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def pick(ramp, v, x, y):
    v = max(0.0, min(0.9999, v)) * (len(ramp) - 1)
    i = int(v); f = v - i
    if i >= len(ramp) - 1: return ramp[-1]
    return ramp[i + 1] if f * 16 > BAYER[y % 4][x % 4] + 0.5 else ramp[i]


def ridge(rng, base, amp, freqs):
    ph = [rng.uniform(0, 6.28) for _ in freqs]
    return [base - sum(a * math.sin(x * f + p) for (f, a), p in zip(freqs, ph)) * amp for x in range(W)]


def var_a(rng):
    # A: zmierzch – ciemne niebo, przygaszony cieply pas nad horyzontem, trzy pasma gor w dolnej polowie
    sky = [hexc(c) for c in ('#0e0c10', '#131016', '#1a141a', '#22181c', '#2c1e1e', '#36241f')]
    im = Image.new('RGB', (W, H)); px = im.load()
    for y in range(H):
        for x in range(W): px[x, y] = pick(sky, (y / 125) ** 1.6, x, y)
    for base, amp, fr, col in ((128, 10, ((0.019, 1), (0.043, .5), (0.1, .15)), '#241a1c'),
                               (146, 11, ((0.015, 1), (0.037, .5), (0.085, .2)), '#1a1316'),
                               (164, 8, ((0.024, 1), (0.055, .45), (0.12, .2)), '#110d0e')):
        r = ridge(rng, base, amp, fr); c = hexc(col)
        for x in range(W):
            for y in range(max(0, int(r[x])), H): px[x, y] = c
    return im


def var_b(rng):
    # B: drewniana sciana karczmy – szerokie poziome deski roznej dlugosci, jedna linia slojow na niektorych
    wood = [hexc(c) for c in ('#120d09', '#18110c', '#1f160f', '#271b12', '#302116')]
    seam = hexc('#0a0705')
    im = Image.new('RGB', (W, H)); px = im.load()
    ph = 12
    for row in range(H // ph + 1):
        y0 = row * ph; x = -rng.randint(0, 60); planks = []
        while x < W:
            ln = rng.randint(50, 110); planks.append((x, x + ln, rng.uniform(-.12, .12), rng.random() < .5, rng.randint(3, 8))); x += ln
        for (a, b, tone, grain, gy) in planks:
            for y in range(y0, min(H, y0 + ph)):
                for xx in range(max(0, a), min(W, b)):
                    if y == y0 or xx == a: px[xx, y] = seam; continue
                    v = 0.5 + tone - 0.12 * ((y - y0) / ph)   # deska ciemnieje ku dolowi (cien nastepnej)
                    v *= 0.75 + 0.25 * (1 - abs(xx - W / 2) / (W / 2))   # boki ciemniejsze
                    if grain and y == y0 + gy and a + 6 < xx < b - 6: v -= 0.18
                    px[xx, y] = pick(wood, v, xx, y)
            # gwozdzie: dwa ciemne punkty przy laczeniu desek (jedyny drobny detal)
            if 0 <= a + 3 < W:
                for yy in (y0 + 3, y0 + ph - 3):
                    if yy < H: px[a + 3, yy] = hexc('#3a2a1c')
    return im


def var_c(rng):
    # C: las o zmierzchu – ciemne niebo, mgla nad lasem, dwa rzedy sylwetek swierkow na dole
    sky = [hexc(c) for c in ('#0c0d10', '#111316', '#16181a', '#1d1e1e', '#252421', '#2d2a24')]
    im = Image.new('RGB', (W, H)); px = im.load()
    for y in range(H):
        for x in range(W): px[x, y] = pick(sky, (y / 135) ** 1.6, x, y)
    for base, hmin, hmax, step, col in ((152, 16, 34, 9, '#1b1c19'), (170, 14, 30, 12, '#0d0e0d')):
        c = hexc(col); x = rng.randint(-6, 0)
        while x < W + 10:
            h = rng.randint(hmin, hmax); w = h // 2 + 1
            for yy in range(h):
                half = int(w * yy / h)
                for xx in range(x - half, x + half + 1):
                    if 0 <= xx < W and 0 <= base - h + yy < H: px[xx, base - h + yy] = c
            x += rng.randint(step - 3, step + 3)
        for y in range(base, H):
            for xx in range(W): px[xx, y] = c
    return im


if __name__ == '__main__':
    # JASNOSC: pod winieta gry ciemne palety znikaly – mnoznik jasnosci na koniec (odcienie bez zmian)
    for k, fn, seed, mul in (('A', var_a, 5, 1.9), ('B', var_b, 9, 1.7), ('C', var_c, 4, 1.9)):
        im = fn(random.Random(seed)).point(lambda v: min(255, int(v * mul)))
        im.save(os.path.join(HERE, f'bg_{k}.png'))
    print('ok')
