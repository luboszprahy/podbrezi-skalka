"""Zapece obsah deploy/data/ primo do deploy/data.js.

Diky tomu si stranka nemusi nic donacitat pres fetch() a funguje i po otevreni
souboru primo z disku (file://), kde prohlizec fetch ze sousednich souboru blokuje.

Zdrojem pravdy zustava deploy/data/ — data.js je generovany, needitovat rucne.
"""
import json
import pathlib

DATA = pathlib.Path("deploy/data")
OUT = pathlib.Path("deploy/data.js")

CASTI = {
    "mista": "mista.json",
    "budovy": "budovy.geojson",
    "cesty": "cesty.geojson",
    "vodni_toky": "vodni_toky.geojson",
    "plochy": "plochy.geojson",
    "adresy": "adresy.geojson",
    "hranice": "hranice.geojson",
}


def main():
    balik = {}
    for klic, soubor in CASTI.items():
        cesta = DATA / soubor
        if not cesta.exists():
            raise SystemExit(f"chybi {cesta} — spust nejdriv src/build_geodata.py")
        balik[klic] = json.loads(cesta.read_text(encoding="utf-8"))

    telo = json.dumps(balik, ensure_ascii=False, separators=(",", ":"))
    OUT.write_text(
        "/* GENEROVANY SOUBOR — needitovat.\n"
        "   Vznika z deploy/data/ prikazem: python src/build_data_js.py\n"
        "   Data jsou zapecena primo zde, aby web fungoval i z file:// bez serveru. */\n"
        f"window.DATA = {telo};\n",
        encoding="utf-8",
    )

    print(f"{OUT}: {OUT.stat().st_size / 1024:.0f} kB")
    for klic, obsah in balik.items():
        pocet = len(obsah.get("features", obsah.get("mista", []))) or 1
        print(f"  {klic:12s} {pocet:4d} prvku")


if __name__ == "__main__":
    main()
