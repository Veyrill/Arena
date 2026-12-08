# Generator makiet zroznicowanego muru (tlo ukladu New). Natywnie 640x360, w grze x3 = 1920x1080.
# Uzycie: python gen.py  -> wall_A.png, wall_B.png, wall_C.png w tym folderze
import random, os
from PIL import Image

W, H = 640, 360
MORTAR = (11, 9, 8)
HERE = os.path.dirname(os.path.abspath(__file__))


def clamp(v):
    return max(0, min(255, int(round(v))))


def noise_field(rng, cw, ch, cells_x, cells_y):
    # niska czestotliwosc: siatka losowych wartosci -1..1, interpolacja dwuliniowa
    g = [[rng.uniform(-1, 1) for _ in range(cells_x + 2)] for _ in range(cells_y + 2)]
    def f(x, y):
        fx, fy = x / cw * cells_x, y / ch * cells_y
        ix, iy = int(fx), int(fy); tx, ty = fx - ix, fy - iy
        tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty)
        a = g[iy][ix] * (1 - tx) + g[iy][ix + 1] * tx
        b = g[iy + 1][ix] * (1 - tx) + g[iy + 1][ix + 1] * tx
        return a * (1 - ty) + b * ty
    return f


def make(variant, seed):
    rng = random.Random(seed)
    im = Image.new('RGB', (W, H), MORTAR)
    px = im.load()
    zone = noise_field(rng, W, H, 6, 4)     # wieksze plamy: cieplejsze / ciemniejsze strefy muru
    damp = noise_field(rng, W, H, 9, 5)     # wilgoc / mech
    row_h = 8
    for row in range(H // row_h + 1):
        y0 = row * row_h
        # dlugosci cegiel w rzedzie
        if variant == 'C':
            x = -rng.choice([0, 4, 8, 12])
            widths = []
            while x < W:
                w = rng.choice([12, 16, 16, 16, 20, 24, 24, 32])
                widths.append((x, w)); x += w
        else:
            off = 0 if row % 2 == 0 else -8
            widths = [(off + i * 16, 16) for i in range(W // 16 + 2)]
        for (x0, bw) in widths:
            cx, cy = x0 + bw // 2, y0 + row_h // 2
            z = zone(max(0, min(W - 1, cx)), min(H - 1, cy))
            base = 24 + rng.uniform(-5, 6)                      # jasnosc cegly
            base += z * (7 if variant in ('B', 'C') else 3)
            warm = rng.uniform(-1.5, 2.5) + (z * 2 if variant == 'C' else 0)
            kind = 'brick'
            r = rng.random()
            if variant == 'C' and r < 0.06: kind = 'stone'     # szary kamien wstawiony w mur
            if variant == 'C' and 0.06 <= r < 0.10: kind = 'red'
            if variant in ('B', 'C') and r > 0.985: kind = 'hole'
            if variant == 'B' and 0.96 < r <= 0.985: kind = 'cracked'
            proud = variant == 'C' and rng.random() < 0.05      # wystajaca cegla (mocniejsze swiatlo)
            col = [base + 6 + warm, base - 1, base - 4 - warm * 0.5]   # ten sam cieply braz co obecny kafelek (R-B ok. 10)
            if kind == 'stone': col = [base + 3, base + 4, base + 7]
            if kind == 'red': col = [base + 12, base - 1, base - 5]
            chip = rng.random() < (0.35 if variant != 'A' else 0.2)
            chip_corner = rng.choice([(0, 0), (1, 0), (0, 1), (1, 1)])
            crack_x = x0 + rng.randint(3, max(3, bw - 4))
            for yy in range(1, row_h):
                for xx in range(1, bw):
                    X, Y = x0 + xx, y0 + yy
                    if not (0 <= X < W and 0 <= Y < H): continue
                    c = list(col)
                    if yy == 1: c = [v + (9 if proud else 6) for v in c]          # gorna krawedz w swietle
                    elif yy == row_h - 1: c = [v - 5 for v in c]                  # dolny cien
                    elif xx == bw - 1 and proud: c = [v - 6 for v in c]
                    else:
                        n = rng.random()
                        if n < 0.07: c = [v - 4 for v in c]                      # drobne plamki
                        elif n < 0.10: c = [v + 2 for v in c]
                    if chip:
                        ex = xx <= 1 if chip_corner[0] == 0 else xx >= bw - 2
                        ey = yy <= 1 if chip_corner[1] == 0 else yy >= row_h - 2
                        if ex and ey: c = list(MORTAR)
                    if kind == 'hole':
                        d = 6 if yy <= 2 or xx <= 1 else 3                        # wybita cegla: ciemna dziura z cieniem u gory
                        c = [MORTAR[0] + d, MORTAR[1] + d - 1, MORTAR[2] + d - 1]
                    if kind == 'cracked':
                        cxp = crack_x + (yy - 4) // 2 * (1 if seed % 2 else -1)
                        if X == cxp and 1 < yy < row_h - 1: c = [v - 12 for v in c]
                    if variant == 'B':
                        dv = damp(X, Y)
                        wet = max(0, dv - 0.25) * 1.6 + max(0, (Y - H * 0.7) / (H * 0.3)) * 0.5
                        c = [c[0] - 8 * wet, c[1] - 6 * wet, c[2] - 6 * wet]      # wilgoc przyciemnia
                        if dv > 0.45 and rng.random() < (dv - 0.45) * 2.2:        # mech
                            c = [c[0] - 6, c[1] + 9, c[2] - 4]
                    px[X, Y] = tuple(clamp(v) for v in c)
            # pekniecie zaprawy / wykruszona zaprawa w B
    if variant == 'B':
        # kilka dluzszych pekniec przez kilka cegiel
        for _ in range(7):
            x, y = rng.randint(0, W - 1), rng.randint(0, H - 1)
            for _ in range(rng.randint(14, 30)):
                if 0 <= x < W and 0 <= y < H:
                    p = px[x, y]
                    if p != MORTAR: px[x, y] = tuple(clamp(v - 10) for v in p)
                y += 1; x += rng.choice([-1, 0, 0, 1])
    return im


if __name__ == '__main__':
    for v, s in (('A', 11), ('B', 23), ('C', 37)):
        im = make(v, s)
        im.save(os.path.join(HERE, f'wall_{v}.png'))
        print('ok', v)
