"""Zabali deploy/ do ZIPu vhodneho pro poslani mailem.

Vysledek: podbrezi-web.zip v korenu projektu. Neobsahuje nic spustitelneho,
takze ho postovni servery nezablokuji.
"""
import pathlib
import zipfile

DEPLOY = pathlib.Path("deploy")
OUT = pathlib.Path("podbrezi-web.zip")
LIMIT_MB = 20

# pripony, ktere postovni servery blokuji i uvnitr archivu
ZAKAZANE = {".cmd", ".bat", ".exe", ".com", ".ps1", ".vbs", ".scr", ".msi", ".jar"}


def main():
    soubory = sorted(p for p in DEPLOY.rglob("*") if p.is_file())
    if not soubory:
        raise SystemExit("deploy/ je prazdny")

    problem = [p.name for p in soubory if p.suffix.lower() in ZAKAZANE]
    if problem:
        raise SystemExit(f"v deploy/ jsou spustitelne soubory, mail je zablokuje: {problem}")

    if not (DEPLOY / "data.js").exists():
        raise SystemExit("chybi deploy/data.js — spust nejdriv: python src/build_data_js.py")

    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in soubory:
            z.write(p, p.relative_to(DEPLOY))

    mb = OUT.stat().st_size / 1024 / 1024
    print(f"{OUT}: {len(soubory)} souboru, {mb:.1f} MB")
    if mb > LIMIT_MB:
        print(f"POZOR: nad {LIMIT_MB} MB — nekteré poštovní servery přílohu odmítnou.")
    else:
        print("Velikost je v poradku pro e-mailovou prilohu.")


if __name__ == "__main__":
    main()
