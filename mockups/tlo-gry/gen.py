# Generator tla gry (uklad New, zamiast muru z cegiel). Natywnie 320x180, w grze x6 = 1920x1080.
# Malo detali: duze plamy, schodkowe gradienty z ditheringiem Bayera, niski kontrast (tlo lezy pod panelami).
# Widac glownie dol ekranu (pod srodkowym panelem) i prawy dolny rog – tam jest najwiecej ksztaltow.
# Uzycie: python gen.py  -> bg_A.png … bg_Q.png (potem node shots.js -> zrzuty w grze)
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


# ---------- KRAJOBRAZY W STYLU MELVOR (H–Q): ksztalty na dole ekranu, mało detali ----------
def pines(px, rng, base, hmin, hmax, step, col, x0=-6, x1=W + 10):
    c = hexc(col); x = x0 + rng.randint(0, 4)
    while x < x1:
        h = rng.randint(hmin, hmax); w = h // 2 + 1
        for yy in range(h):
            half = int(w * yy / h)
            for xx in range(x - half, x + half + 1):
                if 0 <= xx < W and 0 <= base - h + yy < H: px[xx, base - h + yy] = c
        x += rng.randint(step - 3, step + 3)
    for y in range(base, H):
        for xx in range(max(0, x0), min(W, x1)): px[xx, y] = c


def rect(px, x0, y0, w, h, col):
    c = hexc(col) if isinstance(col, str) else col
    for yy in range(y0, y0 + h):
        for xx in range(x0, x0 + w):
            if 0 <= xx < W and 0 <= yy < H: px[xx, yy] = c


def glow(px, cx, cy, rad, col, k=0.5, sx=2):
    # miekka poswiata: siła w 8 schodkach, ułamek schodka rozkładany ditherem Bayera (bez twardej krawędzi)
    c = hexc(col)
    for y in range(max(0, cy - rad), min(H, cy + rad)):
        for x in range(max(0, int(cx - rad * sx)), min(W, int(cx + rad * sx))):
            d = math.hypot((x - cx) / sx, y - cy) / rad
            if d >= 1: continue
            a8 = k * (1 - d) ** 2 * 8; b = int(a8)
            if (a8 - b) * 16 > BAYER[y % 4][x % 4] + 0.5: b += 1
            a = b / 8
            if a <= 0: continue
            o = px[x, y]; px[x, y] = tuple(int(o[i] + (c[i] - o[i]) * a) for i in range(3))


def var_h(rng):
    # H: nocny las i gory z zorza (najblizej Melvor)
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0a0d16', '#0d1420', '#111a28', '#152230', '#1a2a36', '#20323a'), 125)
    for i in range(3):   # zorza: kilka poziomych pasow lekkiej zieleni
        glow(px, rng.randint(80, 260), rng.randint(45, 80), 22, '#2c4a44', 0.45, 5)   # szeroki, plaski pas
    fill_ridge(px, ridge(rng, 118, 14, ((0.016, 1), (0.04, .5), (0.1, .2))), '#18222c')
    fill_ridge(px, ridge(rng, 136, 10, ((0.02, 1), (0.05, .4))), '#121a22')
    pines(px, rng, 158, 12, 26, 8, '#0d1318')
    pines(px, rng, 174, 10, 22, 11, '#080b0e')
    return im


def var_i(rng):
    # I: dolina z kreta rzeka (rzeka jasniejsza, odbija niebo)
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0d0c12', '#121119', '#181620', '#201c25', '#2a2329', '#342b2c'), 120)
    fill_ridge(px, ridge(rng, 116, 10, ((0.015, 1), (0.04, .5))), '#211b22')
    fill_ridge(px, ridge(rng, 132, 6, ((0.02, 1), (0.05, .5))), '#18141a')
    river = hexc('#2b2730')
    for y in range(132, H):   # rzeka: wezsza w oddali, szersza blisko, wije sie
        t = (y - 132) / (H - 132); cx = 200 + 40 * math.sin(t * 3.2) - 60 * t; w = 2 + 26 * t ** 1.5
        for x in range(int(cx - w), int(cx + w) + 1):
            if 0 <= x < W and px[x, y] == hexc('#18141a'): px[x, y] = river
    pines(px, rng, 176, 8, 18, 10, '#0e0b10', 0, 120)
    return im


def var_j(rng):
    # J: jesienne wzgorza i wiatrak
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#100c0b', '#16110e', '#1e1611', '#281c13', '#332315', '#3e2a17'), 128)
    hill = ridge(rng, 138, 7, ((0.013, 1), (0.035, .4)))
    fill_ridge(px, hill, '#2a1e14')
    cx = 250; b = int(hill[cx])
    for yy in range(22):   # wiezyczka wiatraka (trapez)
        half = 3 + yy // 6; rect(px, cx - half, b - 22 + yy, half * 2 + 1, 1, '#140f0b')
    for a in (0.6, 2.17, 3.74, 5.31):   # 4 skrzydla
        for r in range(2, 16):
            x = int(cx + math.cos(a) * r); y = int(b - 20 + math.sin(a) * r)
            rect(px, x, y, 1, 1, '#140f0b')
            if r > 6: rect(px, int(x + math.cos(a + 1.57) * 2), int(y + math.sin(a + 1.57) * 2), 1, 1, '#140f0b')
    fill_ridge(px, ridge(rng, 156, 6, ((0.016, 1), (0.04, .5))), '#1d150f')
    fill_ridge(px, ridge(rng, 171, 4, ((0.022, 1), (0.06, .4))), '#120d0a')
    return im


def var_k(rng):
    # K: klify nad morzem z latarnia (maly cieply punkt po prawej)
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0a0c12', '#0e121a', '#131822', '#191f29', '#20262e', '#282d33'), 122)
    water = [hexc(c) for c in ('#0b0e13', '#10141a', '#151a20')]
    for y in range(122, H):
        for x in range(W): px[x, y] = pick(water, 0.9 - (y - 122) / 70, x, y)
    cliff = [125 - (0 if x < 220 else min(46, (x - 220) * 1.4 + 6 * math.sin(x * .3))) for x in range(W)]
    for x in range(200, W):
        for y in range(int(cliff[x]), H): px[x, y] = hexc('#0e1014')
    lx = 284; ly = int(cliff[lx])
    for yy in range(22):
        half = 3 - yy // 9; rect(px, lx - half, ly - yy - 1, half * 2 + 1, 1, '#0a0b0e')
    rect(px, lx - 2, ly - 26, 5, 3, '#f0c070'); glow(px, lx, ly - 25, 14, '#6a5030', 0.4)
    for _ in range(30):
        y = rng.randint(126, H - 2); x0 = rng.randint(0, 200); rect(px, x0, y, rng.randint(3, 10), 1, '#1c232b')
    return im


def var_l(rng):
    # L: osniezone szczyty o zmierzchu (zimny fiolet, sniezne czapy)
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0c0b14', '#11101b', '#171523', '#1e1a2a', '#272030', '#302633'), 125)
    r = ridge(rng, 128, 22, ((0.018, 1), (0.05, .45), (0.12, .2)))
    fill_ridge(px, r, '#211d2a')
    snow = hexc('#3a3646')
    for x in range(W):   # snieg: kilka px pod grzbietem tam, gdzie wysoko
        if r[x] < 118:
            for y in range(int(r[x]), int(r[x]) + int((118 - r[x]) / 2.5) + 1): px[x, y] = snow
    fill_ridge(px, ridge(rng, 148, 9, ((0.02, 1), (0.05, .4))), '#16131d')
    pines(px, rng, 172, 8, 18, 9, '#0c0a10')
    return im


def var_m(rng):
    # M: wydmy o zmierzchu i daleka piramida
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#110c0b', '#18110e', '#211711', '#2c1e14', '#382616', '#442e18'), 125)
    far = ridge(rng, 132, 4, ((0.015, 1), (0.04, .4)))
    fill_ridge(px, far, '#2e2015')
    cx = 262; b = int(far[cx]) + 1
    for yy in range(18): rect(px, cx - yy, b - 18 + yy, yy * 2 + 1, 1, '#24190f' if True else 0)
    for yy in range(18): rect(px, cx, b - 18 + yy, yy + 1, 1, '#1c130c')   # ciemniejsza strona
    fill_ridge(px, ridge(rng, 150, 9, ((0.012, 1), (0.03, .6))), '#22180f')
    fill_ridge(px, ridge(rng, 168, 7, ((0.017, 1), (0.04, .5))), '#160f0a')
    return im


def var_n(rng):
    # N: daleki wulkan z czerwona poswiata
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0d0a0a', '#130e0d', '#1a1210', '#221612', '#2b1a13', '#331e14'), 125)
    cx = 255
    for y in range(78, H):
        half = (y - 78) * 1.5 + 4
        for x in range(int(cx - half), int(cx + half) + 1):
            if 0 <= x < W: px[x, y] = hexc('#1c1312')
    rect(px, cx - 4, 78, 9, 1, '#a84a22'); glow(px, cx, 74, 22, '#6a2a16', 0.45)
    for k in range(4): rect(px, cx - 1 + (k % 2), 70 - k * 4, 2, 2, '#2a1c18')   # dym
    fill_ridge(px, ridge(rng, 146, 8, ((0.016, 1), (0.045, .5))), '#140e0d')
    fill_ridge(px, ridge(rng, 166, 5, ((0.022, 1), (0.06, .4))), '#0c0909')
    return im


def var_o(rng):
    # O: bagno – mgla, martwe drzewa, woda
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0c0c0c', '#111210', '#161814', '#1c1e18', '#22241c', '#292a20'), 130)
    for y in range(150, H):
        for x in range(W): px[x, y] = pick([hexc('#121310'), hexc('#171913')], (y - 150) / 40, x, y)
    c = hexc('#0c0e0b')
    for x0, h in ((30, 44), (96, 30), (176, 38), (244, 52), (300, 34)):
        rect(px, x0, 152 - h, 3, h, c)
        for k in range(3):   # galezie: krotkie ukosy
            yb = 152 - h + 6 + k * 9; d = 1 if k % 2 else -1
            for i in range(6 + k * 2): rect(px, x0 + 1 + d * i, yb - i // 2, 1, 1, c)
    pines(px, rng, 176, 4, 9, 7, '#0a0c09')
    for _ in range(20):
        y = rng.randint(152, H - 6); x0 = rng.randrange(W); rect(px, x0, y, rng.randint(4, 12), 1, '#1e211a')
    return im


def var_p(rng):
    # P: miasteczko o zmierzchu – sylwetki dachow, kilka cieplych okien (prawy dol)
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0d0c10', '#121117', '#18161d', '#1f1b22', '#282127', '#31282a'), 125)
    fill_ridge(px, ridge(rng, 128, 9, ((0.014, 1), (0.04, .4))), '#1f1a1f')
    c = hexc('#120f12'); x = 150
    while x < W:
        w = rng.randint(14, 24); h = rng.randint(14, 26); b = 168
        rect(px, x, b - h, w, h + 12, c)
        for yy in range(w // 2 + 1): rect(px, x + yy, b - h - (w // 2) + yy, w - 2 * yy, 1, c)   # dach
        if rng.random() < .7: rect(px, x + w // 2 - 1, b - h + 5, 3, 3, '#8a6030')               # okno
        if rng.random() < .4: rect(px, x + w - 5, b - h - w // 2 + 2, 2, 5, c)                  # komin
        x += w + rng.randint(1, 5)
    pines(px, rng, 170, 8, 20, 9, '#0e0c0e', -6, 150)
    rect(px, 0, 168, W, 12, '#0e0c0e')
    return im


def var_q(rng):
    # Q: droga w gory – sciezka od dolu ku przeleczy, gory po bokach
    im = Image.new('RGB', (W, H)); px = im.load()
    sky(px, ('#0d0c11', '#121118', '#18161f', '#1f1b25', '#27212a', '#30282d'), 122)
    fill_ridge(px, ridge(rng, 120, 18, ((0.017, 1), (0.045, .4))), '#1e1a23')
    fill_ridge(px, ridge(rng, 142, 8, ((0.02, 1), (0.05, .45))), '#17141b')
    road = hexc('#26212a')
    for y in range(142, H):
        t = (y - 142) / (H - 142); cx = 230 - 30 * t + 10 * math.sin(t * 5); w = 1 + 18 * t ** 1.4
        for x in range(int(cx - w), int(cx + w) + 1):
            if 0 <= x < W: px[x, y] = road
    pines(px, rng, 178, 8, 20, 9, '#0d0b0f', -6, 140)
    return im


if __name__ == '__main__':
    # JASNOSC: pod winieta gry ciemne palety znikaly – mnoznik jasnosci na koniec (odcienie bez zmian)
    for k, fn, seed, mul in (('A', var_a, 5, 1.9), ('B', var_b, 9, 1.7), ('C', var_c, 4, 1.9),
                             ('D', var_d, 2, 1.8), ('E', var_e, 6, 1.9), ('F', var_f, 8, 1.9), ('G', var_g, 3, 1.9),
                             ('H', var_h, 1, 1.9), ('I', var_i, 2, 1.9), ('J', var_j, 3, 1.9), ('K', var_k, 4, 1.9), ('L', var_l, 5, 1.9),
                             ('M', var_m, 6, 1.9), ('N', var_n, 7, 1.9), ('O', var_o, 8, 1.9), ('P', var_p, 9, 1.9), ('Q', var_q, 10, 1.9)):
        im = fn(random.Random(seed)).point(lambda v: min(255, int(v * mul)))
        im.save(os.path.join(HERE, f'bg_{k}.png'))
    print('ok')
