# Prompty PixelLab – ekwipunek z przepisów (Crafting → Gear)

Referencje w natywnym rozmiarze 16×16 (zmniejszone bezstratnie z ikon gry 64 px): folder `notatki/pixellab_ref16/`.

## Ustawienia (wspólne)

- **Narzędzie:** PixelLab → **Create image (style reference)**
- **Rozmiar:** 16×16
- **Tło:** przezroczyste
- **Widok:** side, przedmiot na środku
- **Kontur:** single color black outline
- **Style reference:** plik 16×16 z `notatki/pixellab_ref16/` (podany przy przedmiocie)
- **Po wygenerowaniu:** zapisz ×4 (64 px, nearest neighbor) do folderu slotu w `assets/`

## Forest

### 1. Wildwood Pendant – amulet, Uncommon (ID 8016)
- Style reference: `notatki/pixellab_ref16/amulet_emerald_16.png`
- Prompt:
```
wooden pendant with green leaf gem on cord
```
- Zapis: `assets/amulet/amulet_wildwood.png`

### 2. Wolfhide Cap – hełm, Uncommon (ID 8011)
- Style reference: `notatki/pixellab_ref16/helm_hood_16.png`
- Prompt:
```
grey wolf fur cap with ears
```
- Zapis: `assets/helm/helm_wolfhide.png`

### 3. Bearclaw Gauntlets – rękawice, Rare, przepis z bossa Bear (ID 8002)
- Style reference: `notatki/pixellab_ref16/gloves_fur_16.png`
- Prompt:
```
brown fur gauntlets with bear claws
```
- Zapis: `assets/gloves/gloves_bearclaw.png`

## Graveyard (dodatkowo)

### Bone Ring – pierścień, Uncommon (ID 8017, zamiast Bone Helm)
- Style reference: `notatki/pixellab_ref16/ring_band_16.png`
- Prompt:
```
bone ring with small skull
```
- Zapis: `assets/ring/ring_bone.png`

## Wskazówki

- Generuj kilka wersji i wybieraj te, które da się rozpoznać po samym kształcie (liść na sznurku, uszy wilka, pazury, czaszka).
- Najwyżej ok. 6 kolorów na przedmiot – przy 16 px więcej detalu to szum.
- Rare (Bearclaw Gauntlets) może mieć więcej detalu niż Uncommon.
- Po zapisaniu plików daj znać – podłączę je w `js/data.js` (pole `img`).
