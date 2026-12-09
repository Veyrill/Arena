# Makieta bohatera: klatki oddechu (3 warianty tempa) i wersje wygladu na akty – wszystko z assets/hero/hero_warrior.png (32x32).
# Uruchom z folderu gry: python mockups/bohater/gen.py  -> pliki PNG / GIF w mockups/bohater
from PIL import Image
import colorsys, os
D = os.path.dirname(os.path.abspath(__file__))
BASE = Image.open(os.path.join(D, '..', '..', 'assets', 'hero', 'hero_warrior.png')).convert('RGBA')

def shift(im, y0, y1, dy=1):
    """Przesuwa wiersze y0..y1 o dy w dol (gorna czesc postaci 'osiada'); reszta bez zmian."""
    out = im.copy(); src = im.crop((0, y0, 32, y1 + 1))
    out.paste((0, 0, 0, 0), (0, y0, 32, y0 + dy))
    clear = Image.new('RGBA', src.size, (0, 0, 0, 0))
    out.paste(clear, (0, y0 + dy)); out.alpha_composite(src, (0, y0 + dy))
    return out

HEAD, UPPER, BODY = (0, 12), (0, 21), (0, 24)   # glowa, glowa + tulow, wszystko do kolan
def breath_frames(im):
    return {
        # A: 2 klatki, wolno – gorna polowa w dol o 1 px
        'A': ([im, shift(im, *UPPER)], [700, 700]),
        # B: 4 klatki – najpierw glowa, potem tulow, potem powrot glowy (miekka fala)
        'B': ([im, shift(im, *HEAD), shift(im, *UPPER), shift(im, *HEAD)], [260, 220, 380, 220]),
        # C: gotowosc do walki – szybciej, w srodku lekkie ugiecie kolan
        'C': ([im, shift(im, *UPPER), shift(im, *BODY), shift(im, *UPPER)], [160, 140, 200, 140]),
    }

def lum(p): return (0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]) / 255

def ramp(cols):
    cs = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in cols]
    def f(t):
        t = max(0, min(1, t)) * (len(cs) - 1); i = min(int(t), len(cs) - 2); k = t - i
        return tuple(round(cs[i][j] * (1 - k) + cs[i + 1][j] * k) for j in range(3))
    return f

def recolor(im, metal, cloth=None, gold=None):
    """Podmiana kolorow wg jasnosci: metal (jasne piksele), cloth (ciemne, plaszcz i skora), gold (najjasniejsze blyski)."""
    out = im.copy(); px = out.load()
    for y in range(32):
        for x in range(32):
            p = px[x, y]
            if p[3] == 0 or p[:3] == (0, 0, 0): continue   # kontur zostaje czarny
            L = lum(p)
            if gold and L > .93: c = gold(1)
            elif cloth and L < .42: c = cloth(L / .42)
            else: c = metal(L)
            px[x, y] = c + (p[3],)
    return out

ACTS = {
    'akt1': ('Act I – skora i zelazo', recolor(BASE, ramp(['#22180f', '#4a3626', '#76604a', '#9c8c74', '#bdb19a']))),
    'akt2': ('Act II – stal (obecny)', BASE),
    'akt3': ('Act III – czarna stal ze zlotem', recolor(BASE, ramp(['#120e16', '#2a2232', '#463a52', '#6a5c78', '#9a8cac']), None, ramp(['#e8b860']))),
    'end':  ('Endgame – zloto', recolor(BASE, ramp(['#2e1c06', '#6a4410', '#a8781e', '#d8ae44', '#fbe7a0']), None, ramp(['#ffffff']))),
}
for k, (_, im) in ACTS.items():
    im.save(os.path.join(D, f'hero_{k}.png'))
    for v, (fr, _) in breath_frames(im).items():   # arkusz klatek (poziomo) do CSS steps()
        sh = Image.new('RGBA', (32 * len(fr), 32))
        for i, f in enumerate(fr): sh.paste(f, (32 * i, 0))
        sh.save(os.path.join(D, f'sheet_{k}_{v}.png'))

# GIF porownawczy: 3 warianty oddechu (obecny bohater) ×6 na tle walki, wspolna os czasu co 20 ms
BG = Image.open(os.path.join(D, '..', '..', 'assets', 'ui', 'fight', 'bg_graveyard.png')).convert('RGBA')
def frame_at(fr, durs, t):
    t %= sum(durs)
    for f, d in zip(fr, durs):
        if t < d: return f
        t -= d
def gif(name, items, S=6, period=2800):
    W = 240 * len(items); out = []
    bg = BG.resize((W, 260), Image.NEAREST) if False else None
    for t in range(0, period, 20):
        c = Image.new('RGBA', (W, 230), (24, 22, 30, 255))
        for i, (fr, durs) in enumerate(items):
            tile = BG.crop((300, 250, 540, 480)).resize((240, 230), Image.NEAREST)
            c.paste(tile, (i * 240, 0))
            c.alpha_composite(frame_at(fr, durs, t).resize((32 * S, 32 * S), Image.NEAREST), (i * 240 + 24, 230 - 32 * S - 18))
        out.append(c.convert('RGB'))
    out[0].save(os.path.join(D, name), save_all=True, append_images=out[1:], duration=20, loop=0, optimize=False)
bf = breath_frames(BASE)
gif('oddech_ABC.gif', [bf['A'], bf['B'], bf['C']])
gif('akty_oddech_B.gif', [breath_frames(im)['B'] for _, im in ACTS.values()], S=5)
# Statyczne porownanie aktow ×8
g = Image.new('RGBA', (4 * 300, 300), (24, 22, 30, 255))
for i, (_, im) in enumerate(ACTS.values()): g.alpha_composite(im.resize((256, 256), Image.NEAREST), (i * 300 + 22, 22))
g.save(os.path.join(D, 'akty.png'))
print('ok')

# APNG (animowany PNG) dla kazdej wersji i wariantu – w makiecie w grze podmieniany zamiast hero_warrior.png, animuje sie wszedzie (img i tla CSS)
for k, (_, im) in ACTS.items():
    for v, (fr, durs) in breath_frames(im).items():
        fr[0].save(os.path.join(D, f'anim_{k}_{v}.png'), save_all=True, append_images=fr[1:], duration=durs, loop=0, disposal=1)
print('apng ok')
