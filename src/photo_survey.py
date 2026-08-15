"""Prehled vstupnich fotek: rozmery, EXIF cas a GPS + nahledy pro vizualni kontrolu."""
import json
import pathlib

from PIL import Image, ExifTags

SRC = pathlib.Path("input/drive-download-20260815T141549Z-1-001")
NAHLEDY = pathlib.Path("runs/nahledy")
TAGY = {v: k for k, v in ExifTags.TAGS.items()}


def gps(img):
    exif = img.getexif()
    ifd = exif.get_ifd(TAGY["GPSInfo"])
    if not ifd:
        return None
    def stupne(hodnota, ref):
        d, m, s = (float(x) for x in hodnota)
        v = d + m / 60 + s / 3600
        return -v if ref in ("S", "W") else v
    try:
        souradnice = [round(stupne(ifd[2], ifd[1]), 6), round(stupne(ifd[4], ifd[3]), 6)]
    except (KeyError, ZeroDivisionError, TypeError, ValueError):
        return None
    return souradnice if any(souradnice) else None


def main():
    NAHLEDY.mkdir(parents=True, exist_ok=True)
    prehled = []
    for p in sorted(SRC.glob("*.jpg")):
        if p.stat().st_size == 0:
            continue
        with Image.open(p) as img:
            exif = img.getexif()
            zaznam = {
                "soubor": p.name,
                "rozmery": list(img.size),
                "mb": round(p.stat().st_size / 1024 / 1024, 1),
                "poridena": exif.get(TAGY["DateTime"]),
                "pristroj": f'{exif.get(TAGY["Make"], "")} {exif.get(TAGY["Model"], "")}'.strip(),
                "gps": gps(img),
            }
            prehled.append(zaznam)
            nahled = img.copy()
            nahled.thumbnail((760, 760))
            nahled.convert("RGB").save(NAHLEDY / f"{p.stem}.jpg", quality=72)
    print(json.dumps(prehled, ensure_ascii=False, indent=1))
    print(f"\n{len(prehled)} fotek, nahledy v {NAHLEDY}")


if __name__ == "__main__":
    main()
