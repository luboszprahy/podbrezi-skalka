"""Prevede vybrane fotky z input/ na webove varianty v deploy/assets/foto/.

Ke kazde fotce vznikne 1600 / 800 / 400 px varianta (delsi strana). EXIF se
zahazuje (vcetne pripadne GPS), orientace se predem aplikuje.
"""
import pathlib

from PIL import Image, ImageOps

SRC = pathlib.Path("input/drive-download-20260815T141549Z-1-001")
OUT = pathlib.Path("deploy/assets/foto")
SIRKY = [1200, 800, 400]
KVALITA = {2000: 74, 1200: 74, 800: 74, 400: 72}

# uvodni fotka se roztahuje pres celou sirku okna, potrebuje vetsi variantu
HERO = "zamek-skalka-1"

# zdrojovy soubor -> vystupni slug (poradi v ramci mista urcuje cislo v nazvu)
VYBER = [
    ("IMG_20241225_151441.jpg", "zamek-skalka-1"),
    ("IMG_20241225_151622.jpg", "zamek-skalka-2"),
    ("IMG_20241225_151555.jpg", "zamek-skalka-3"),
    ("IMG_20241225_152849.jpg", "zidovsky-hrbitov-1"),
    ("IMG_20251122_133110.jpg", "zidovsky-hrbitov-2"),
    ("IMG_20241225_152946.jpg", "zidovsky-hrbitov-3"),
    ("IMG_20251122_133625.jpg", "zidovsky-hrbitov-4"),
    ("IMG_20241225_152906.jpg", "zidovsky-hrbitov-5"),
    ("IMG_20241225_152926.jpg", "zlaty-potok-1"),
    ("IMG_20241225_152136.jpg", "zlaty-potok-2"),
    ("IMG_20241225_152154.jpg", "naucna-stezka-1"),
    ("IMG_20241225_152836.jpg", "naucna-stezka-2"),
    ("IMG_20241225_151115.jpg", "hostinec-skalka-1"),
    ("IMG_20241225_151312.jpg", "obec-1"),
    ("IMG_20241225_151337.jpg", "obec-2"),
    ("IMG_20241225_151100.jpg", "obec-3"),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    celkem = 0
    for zdroj, slug in VYBER:
        cesta = SRC / zdroj
        if not cesta.exists():
            raise SystemExit(f"chybi zdrojova fotka {cesta}")
        with Image.open(cesta) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            for sirka in (SIRKY + [2000] if slug == HERO else SIRKY):
                kopie = im.copy()
                kopie.thumbnail((sirka, sirka), Image.LANCZOS)
                cil = OUT / f"{slug}-{sirka}.jpg"
                kopie.save(cil, "JPEG", quality=KVALITA[sirka], optimize=True,
                           progressive=True)
                celkem += cil.stat().st_size
        print(f"{slug:24s} <- {zdroj}")

    print(f"\n{len(VYBER)} fotek, {len(VYBER) * len(SIRKY)} souboru, "
          f"{celkem / 1024 / 1024:.1f} MB v {OUT}")


if __name__ == "__main__":
    main()
