# Generator tla gry (uklad New, zamiast muru z cegiel). Natywnie 320x180, w grze x6 = 1920x1080.
# Malo detali: duze plamy, schodkowe gradienty z ditheringiem Bayera, niski kontrast (tlo lezy pod panelami).
# Widac glownie dol ekranu (pod srodkowym panelem) i prawy dolny rog – tam jest najwiecej ksztaltow.
# Uzycie: python gen.py  -> bg_A.png … bg_G.png (potem node shots.js -> zrzuty w grze)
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


def fill_ridge(px, r, col, top=None):
    c = hexc(col)
    for x in range(W):
        for y in range(max(0, int(r[x])), H): px[x, y] = c


def sky(px, ramp, k, p=1.6):
    r = [hexc(c) for c in ramp]
    for y in range(H):
        for x in range(W): px[x, y] = pick(r, (y / k) ** p, x, y)


def var_d(rng):
    # D: jaskinia – ciemna skala, sople z sufitu, nierowne dno, cieple swiatlo od dolu (ognisko poza kadrem)
    im = Image.new('RGB', (W, H)); px = im.load()
    rock = [hexc(c) for c in ('#0c0907', '#120d0a', '#19120d', '#221810', '#2d1f14', '#3a2818')]
    for y in range(H):
        for x in range(W):
            d = math.hypot((x - W * 0.55) / 1.6, y - H * 1.05)
            px[x, y] = pick(rock, 0.15 + 0.75 * max(0.0, 1 - d / 140) ** 1.5, x, y)
    top = hexc('#0a0706'); x = -4
    while x < W:   # sople: odwrocone trojkaty
        h = rng.randint(8, 34) if rng.random() < .6 else rng.randint(3, 10); w = rng.randint(4, 9)
        for yy in range(h):
            half = int(w * (1 - yy / h))
            for xx in range(x - half, x + half + 1):
                if 0 <= xx < W: px[xx, yy] = top
        x += rng.randint(6, 16)
    for xx in range(W): px[xx, 0] = top; px[xx, 1] = top
    fill_ridge(px, ridge(rng, 166, 5, ((0.03, 1), (0.08, .5), (0.2, .25))), '#0e0a08')
    for _ in range(7):   # stalagmity na dnie
        x0, h, w = rng.randrange(W), rng.randint(6, 14), rng.randint(6, 10)
        for yy in range(h):
            half = int(w * yy / h)
            for xx in range(x0 - half, x0 + half + 1):
                if 0 <= xx < W and 0 <= 166 - h + yy < H: px[xx, 166 - h + yy] = hexc('#0e0a08')
    return im


def var_e(rng):
    # E: jezioro noca (motyw lowienia) – niebo, ciemny brzeg na horyzoncie, woda z poziomymi refleksami
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0b0d14', '#10131c', '#151a24', '#1b222c', '#222b34', '#2a343a'), 112)
    fill_ridge(px, ridge(rng, 112, 5, ((0.02, 1), (0.05, .5), (0.13, .2))), '#0f1216')
    water = [hexc(c) for c in ('#0b0e13', '#0f1319', '#13191f', '#182027')]
    for y in range(116, H):
        for x in range(W): px[x, y] = pick(water, 0.75 - 0.6 * (y - 116) / (H - 116), x, y)
    for xx in range(W): px[xx, 115] = hexc('#0f1216')
    for _ in range(60):   # refleksy: krotkie poziome kreski, gesciej po prawej (tam tlo widac)
        y = rng.randint(118, H - 2); x0 = int(W * (0.45 + 0.55 * rng.random() ** 0.6)); ln = rng.randint(3, 14)
        c = hexc(rng.choice(('#26313a', '#2e3a42')))
        for xx in range(x0 - ln // 2, x0 + ln // 2):
            if 0 <= xx < W: px[xx, y] = c
    return im


def var_f(rng):
    # F: pagorki i zamek – cieply zmierzch, dwa pasma lagodnych wzgorz, sylwetka zamku na dalszym wzgorzu (prawy dol)
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0e0c0e', '#141012', '#1b1515', '#231b17', '#2d2219', '#38291c'), 130)
    far = ridge(rng, 132, 7, ((0.012, 1), (0.03, .4)))
    fill_ridge(px, far, '#1d1a15')
    cx = 262; base = int(far[cx]) + 2; c = hexc('#151310')
    def rect(x0, y0, w, h):
        for yy in range(y0, y0 + h):
            for xx in range(x0, x0 + w):
                if 0 <= xx < W and 0 <= yy < H: px[xx, yy] = c
    rect(cx - 14, base - 10, 28, 10)                       # mur
    for tx, th in ((-16, 17), (-3, 22), (11, 15)):         # wieze
        rect(cx + tx, base - th, 6, th)
        for k in (0, 2, 4): rect(cx + tx + k, base - th - 1, 1, 1)   # blanki
    for k in range(-14, 14, 3): rect(cx + k, base - 11, 2, 1)
    fill_ridge(px, ridge(rng, 152, 6, ((0.014, 1), (0.035, .5))), '#141310')
    fill_ridge(px, ridge(rng, 168, 4, ((0.02, 1), (0.05, .4))), '#0d0c0a')
    return im


def var_g(rng):
    # G: ruiny – mgla, ziemia, polamane kolumny i jeden lezacy blok (sylwetki)
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0d0c0c', '#121110', '#181614', '#1f1c18', '#27231d', '#302a22'), 140)
    ground = 160; c = hexc('#100e0c'); c2 = hexc('#1a1714')
    fill_ridge(px, ridge(rng, ground, 2, ((0.03, 1), (0.09, .5))), '#100e0c')
    def col(x0, h, w, cc, broken):
        for yy in range(ground - h, ground + 2):
            for xx in range(x0, x0 + w):
                if 0 <= xx < W and 0 <= yy < H: px[xx, yy] = cc
        for xx in range(x0 - 1, x0 + w + 1):   # glowica / baza o 1 px szersza
            for yy in (ground - h, ground):
                if 0 <= xx < W and 0 <= yy < H: px[xx, yy] = cc
        if broken:   # ulamany szczyt: schodkowo zjedzony
            for i in range(w):
                for yy in range(ground - h, ground - h + rng.randint(0, 5)):
                    if 0 <= x0 + i < W: px[x0 + i, yy] = px[x0 + i, max(0, ground - h - 6)]
    for x0, h, w, cc, br in ((24, 52, 13, c2, 1), (78, 28, 12, c2, 1), (236, 62, 14, c2, 0),
                             (4, 36, 14, c, 1), (200, 44, 15, c, 1), (290, 72, 16, c, 0)):
        col(x0, h, w, cc, br)
    for yy in range(ground - 6, ground):   # lezacy blok
        for xx in range(150, 178): px[xx, yy] = c
    return im


if __name__ == '__main__':
    # JASNOSC: pod winieta gry ciemne palety znikaly – mnoznik jasnosci na koniec (odcienie bez zmian)
    for k, fn, seed, mul in (('A', var_a, 5, 1.9), ('B', var_b, 9, 1.7), ('C', var_c, 4, 1.9),
                             ('D', var_d, 2, 1.8), ('E', var_e, 6, 1.9), ('F', var_f, 8, 1.9), ('G', var_g, 3, 1.9)):
        im = fn(random.Random(seed)).point(lambda v: min(255, int(v * mul)))
        im.save(os.path.join(HERE, f'bg_{k}.png'))
    print('ok')
