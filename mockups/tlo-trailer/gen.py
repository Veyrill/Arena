# Generator tla plansz trailera (tytulowa / koncowa). Natywnie 320x180, na ekranie x6 = 1920x1080.
# Malo detali: duze plamy koloru, gradient schodkowy z ditheringiem Bayera, srodek (miejsce na logo) najspokojniejszy.
# Uzycie: python gen.py  -> bg_A/B/C.png (natywne), plansza_A/B/C.png (makieta 1920x1080 z logo), porownanie.png
import math, os, random
from PIL import Image, ImageDraw, ImageFont

W, H, S = 320, 180, 6
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
# strefa logo i napisow (natywne px) – bez jasnych punktow
LOGO_BOX = (70, 50, 250, 125)


def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def ramp_pick(ramp, v, x, y):
    # v 0..1 -> kolor z rampy; przejscia miedzy sasiednimi kolorami ditherem 4x4
    v = max(0.0, min(0.9999, v)) * (len(ramp) - 1)
    i = int(v); f = v - i
    if i >= len(ramp) - 1: return ramp[-1]
    return ramp[i + 1] if f * 16 > BAYER[y % 4][x % 4] + 0.5 else ramp[i]


def ridge(rng, base, amp, freqs):
    # linia grzbietu: suma kilku sinusow (gladkie, duze ksztalty)
    ph = [rng.uniform(0, 6.28) for _ in freqs]
    return [base - sum(a * math.sin(x * f + p) for (f, a), p in zip(freqs, ph)) * amp for x in range(W)]


def var_a(rng):
    # A: nocne niebo + 3 pasma gor (dalsze jasniejsze i mniej kontrastowe)
    sky = [hexc(c) for c in ('#0b0c16', '#111222', '#18172a', '#22192c', '#30202c', '#3e2a2c')]
    im = Image.new('RGB', (W, H)); px = im.load()
    for y in range(H):
        for x in range(W):
            px[x, y] = ramp_pick(sky, (y / 128) ** 1.4, x, y)
    for (base, amp, fr, col) in ((122, 9, ((0.021, 1), (0.047, .5), (0.11, .18)), '#2a1d28'),
                                 (140, 10, ((0.017, 1), (0.041, .55), (0.09, .2)), '#1b1420'),
                                 (158, 8, ((0.026, 1), (0.06, .45), (0.13, .2)), '#0f0b10')):
        r = ridge(rng, base, amp, fr); c = hexc(col)
        for x in range(W):
            for y in range(max(0, int(r[x])), H): px[x, y] = c
    stars(rng, px, 22, ('#5a5872', '#7a7690'), 75)
    return im


def var_b(rng):
    # B: duze ciosane kamienie (16x12 px natywnie), niski kontrast, cieple swiatlo pochodni z bokow
    im = Image.new('RGB', (W, H)); px = im.load()
    mortar = hexc('#0d0a08')
    stone = [hexc(c) for c in ('#120e0c', '#1a1512', '#231c17', '#2e231a', '#3d2c1e', '#4e3622')]
    torches = [(22, 62), (W - 23, 62)]
    bw, bh = 32, 18
    shade = {}
    for y in range(H):
        row = y // bh; off = (bw // 2) * (row % 2)
        for x in range(W):
            col = (x + off) // bw
            if (y % bh == 0) or ((x + off) % bw == 0):
                px[x, y] = mortar; continue
            k = (row, col)
            if k not in shade: shade[k] = rng.uniform(-0.05, 0.05)
            # swiatlo: suma dwoch pochodni, opada z odlegloscia; tlo ciemne
            l = 0.12 + shade[k]
            for tx, ty in torches:
                d = math.hypot((x - tx) * 0.8, y - ty)
                l += 0.85 * max(0.0, 1 - d / 150) ** 1.6
            # krawedz kamienia: gorny i lewy brzeg odrobine jasniejszy (jedna linia, bez detalu)
            if y % bh == 1 or (x + off) % bw == 1: l += 0.05
            l *= 0.55 + 0.45 * (1 - (y / H) ** 2)   # dol ciemniejszy
            px[x, y] = ramp_pick(stone, l, x, y)
    for tx, ty in torches: torch(px, tx, ty)
    return im


def torch(px, tx, ty):
    # malutka pochodnia: uchwyt 2x7 + plomien 3x4 (jedyny jasny punkt, daleko od logo)
    # uchwyt 2x9 + miska 4x2 + plomien 4x6 (jedyny jasny punkt, daleko od logo)
    for y in range(ty + 2, ty + 11): px[tx, y] = hexc('#2b1d12'); px[tx + 1, y] = hexc('#3a2716')
    for x in range(tx - 1, tx + 3): px[x, ty] = hexc('#4a3220'); px[x, ty + 1] = hexc('#2b1d12')
    F = ['.oo.', 'oyyo', 'ryyr', '.yo.', '.o..', '..o.']   # od dolu do gory
    C = {'o': '#f0a040', 'y': '#f8d878', 'r': '#c8602a'}
    for dy, row in enumerate(F):
        for dx, ch in enumerate(row):
            if ch in C: px[tx - 1 + dx, ty - 1 - dy] = hexc(C[ch])


def var_c(rng):
    # C: niebo + pas mgly nad lasem + dwa rzedy sylwetek swierkow
    sky = [hexc(c) for c in ('#090d14', '#0e141e', '#131c28', '#1a2532', '#233040', '#2c3a48')]
    im = Image.new('RGB', (W, H)); px = im.load()
    for y in range(H):
        for x in range(W):
            px[x, y] = ramp_pick(sky, (y / 140) ** 1.5, x, y)
    for (base, hmin, hmax, step, col) in ((150, 14, 30, 9, '#18212c'), (165, 12, 26, 12, '#0a0e14')):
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
    stars(rng, px, 18, ('#4e5a6e', '#6a768a'), 70)
    return im


def stars(rng, px, n, cols, ymax):
    k = 0
    while k < n:
        x, y = rng.randrange(W), rng.randrange(ymax)
        if LOGO_BOX[0] <= x <= LOGO_BOX[2] and LOGO_BOX[1] - 15 <= y <= LOGO_BOX[3]: continue
        px[x, y] = hexc(rng.choice(cols)); k += 1


def current():
    # obecne tlo planszy: mur gry x3 + przyciemnienie (jak w tools/trailer/overlay.js)
    im = Image.open(os.path.join(ROOT, 'assets/ui/bg/bg_brick_wall.png')).convert('RGB').resize((1920, 1080), Image.NEAREST)
    dark = Image.new('RGB', im.size, (13, 10, 7)); mask = Image.new('L', im.size); m = mask.load()
    for y in range(0, 1080, 4):
        for x in range(0, 1920, 4):
            d = math.hypot((x - 960) / 960, (y - 540) / 540) / 0.75
            a = int(255 * (0.55 + 0.37 * min(1, d)))
            for yy in range(4):
                for xx in range(4): m[x + xx, y + yy] = a
    return Image.composite(dark, im, mask)


def card(bg_big, sub='A cozy pixel-art RPG', sub2='One warrior. Countless monsters. One growing backpack.'):
    # makieta planszy tytulowej jak w trailerze: logo x8, napisy m6x11 (55 i 33 px), cien
    im = bg_big.copy(); d = ImageDraw.Draw(im); d.fontmode = '1'
    logo = Image.open(os.path.join(ROOT, 'assets/ui/logo_grindborn.png')).convert('RGBA').resize((720, 120), Image.NEAREST)
    f1 = ImageFont.truetype(os.path.join(ROOT, 'assets/fonts/m6x11.ttf'), 55)
    f2 = ImageFont.truetype(os.path.join(ROOT, 'assets/fonts/m6x11.ttf'), 33)
    top = (1080 - (120 + 44 + 55 + 44 + 33)) // 2
    sh = Image.new('RGBA', logo.size, (0, 0, 0, 0)); sh.putalpha(logo.getchannel('A'))
    im.paste((0, 0, 0), (600, top + 8), sh.getchannel('A')); im.paste(logo, (600, top), logo)
    for txt, f, y, col, o in ((sub, f1, top + 164, (240, 220, 174), 4), (sub2, f2, top + 263, (194, 178, 155), 3)):
        w = d.textlength(txt, font=f); x = int(960 - w / 2)
        d.text((x + o, y + o), txt, font=f, fill=(0, 0, 0)); d.text((x, y), txt, font=f, fill=col)
    return im


if __name__ == '__main__':
    cards = [('0_obecne', card(current()))]
    for k, fn, seed in (('A', var_a, 7), ('B', var_b, 3), ('C', var_c, 11)):
        bg = fn(random.Random(seed)); bg.save(os.path.join(HERE, f'bg_{k}.png'))
        cards.append((k, card(bg.resize((W * S, H * S), Image.NEAREST))))
    for k, im in cards: im.save(os.path.join(HERE, f'plansza_{k}.png'))
    grid = Image.new('RGB', (1920, 1080))
    for i, (k, im) in enumerate(cards):
        grid.paste(im.resize((960, 540), Image.BOX), ((i % 2) * 960, (i // 2) * 540))
    d = ImageDraw.Draw(grid); f = ImageFont.truetype(os.path.join(ROOT, 'assets/fonts/m6x11.ttf'), 33)
    for i, (k, _) in enumerate(cards):
        d.text(((i % 2) * 960 + 16, (i // 2) * 540 + 12), 'obecne' if k.startswith('0') else 'Wariant ' + k, font=f, fill=(255, 230, 120))
    grid.save(os.path.join(HERE, 'porownanie.png'))
    print('ok')
