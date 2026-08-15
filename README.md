# Podbřezí a Skalka — informační web

Statický web obce Podbřezí (okres Rychnov nad Kněžnou) s interaktivním
průvodcem po osadě Skalka.

**Živá verze: <https://luboszprahy.github.io/podbrezi-skalka/>**

## Spuštění lokálně

```powershell
python -m http.server 8765 --directory deploy
```

Pak otevřít <http://localhost:8765/>.

Nebo jednodušeji: dvojklik na **`Spustit web.cmd`** v kořeni projektu.

Web jde ale otevřít i **prostým dvojklikem na `deploy/index.html`** — data jsou
zapečena v `data.js` a mapová knihovna je uložena lokálně, takže žádný server
není potřeba. Server se hodí jen při vývoji.

## Nasazení

Web běží na GitHub Pages z větve `gh-pages`, která obsahuje **obsah adresáře
`deploy/`** v kořeni. Po jakékoli změně webu:

```powershell
git add -A
git commit -m "popis zmeny"
git push
git subtree push --prefix deploy origin gh-pages
```

Poslední řádek je ten, který skutečně publikuje — samotný `git push` aktualizuje
jen zdrojovou větev `main`. Nasazení trvá zhruba minutu.

Obsah `deploy/` funguje i na jakémkoli jiném statickém hostingu (Netlify, FTP
webhostingu). Není potřeba PHP, databáze ani build. Web vyžaduje připojení
k internetu — mapové dlaždice a knihovna Leaflet se načítají z CDN.

## Přidání nového místa na mapu

Otevřít `deploy/data/mista.json` a přidat položku do pole `mista`:

```json
{
  "id": "kratky-identifikator",
  "nazev": "Název místa",
  "kategorie": "pamatka",
  "osada": "Skalka",
  "cp": "12",
  "souradnice": [50.2634, 16.2132],
  "datace": "18. století",
  "pristupnost": "volně přístupné",
  "perex": "Jedna věta do náhledu.",
  "popis": ["První odstavec.", "Druhý odstavec."],
  "fakta": [["Popisek", "Hodnota"]],
  "zdroje": [{ "nazev": "Název zdroje", "url": "https://..." }]
}
```

Povinné je `id`, `nazev`, `kategorie`, `souradnice`, `perex`, `popis`, `zdroje`.
Volitelné `cp`, `fakta`, `hvezda` (zvýrazní dlaždici i pin), `mimo_katastr`.
Dostupné kategorie jsou v témže souboru v objektu `kategorie`.

Po úpravě **vždy** přegenerovat zapečená data a spustit kontrolu:

```powershell
python src/build_data_js.py
node src/check_site.js
```

## Aktualizace mapových podkladů

Data budov, cest a adres pocházejí z OpenStreetMap. Přegenerování:

```powershell
python src/fetch_osm.py       # stáhne aktuální data (Overpass API, může trvat)
python src/build_geodata.py   # převede na GeoJSON do deploy/data/
python src/build_data_js.py   # POVINNÉ — zapeče data do deploy/data.js
node src/check_site.js
```

## Poslání webu e-mailem

```powershell
python src/build_zip.py
```

Vznikne `podbrezi-web.zip` (~7,4 MB). Příjemce ho rozbalí a klikne na
`index.html` — nic neinstaluje. V archivu není nic spustitelného, takže ho
poštovní servery nezablokují. Návod pro příjemce je v archivu jako
`ZACNETE-TADY.txt`.

## Licence dat

Mapové podklady, půdorysy budov a čísla popisná: © přispěvatelé
[OpenStreetMap](https://www.openstreetmap.org/copyright), licence ODbL.
Texty čerpají z veřejných zdrojů citovaných u každého místa.
