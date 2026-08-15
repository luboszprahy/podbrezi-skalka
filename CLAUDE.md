# CLAUDE.md — web obce Podbřezí

## Účel

Statický informační web obce **Podbřezí** (okres Rychnov nad Kněžnou) s hlavní
sekcí věnovanou osadě **Skalka**. Obsahuje interaktivní mapu s ověřenými místy
a s půdorysy všech budov v katastru včetně čísel popisných.

Neoficiální turisticko-informační prezentace. Oficiální web obce je podbrezi.cz.

## Struktura

```
input/    osm_raw.json          surová data z Overpass API (nepřepisovat ručně)
          drive-download-*/     originály fotek — v .gitignore, drž zálohu mimo git
src/      fetch_osm.py          stažení dat z OpenStreetMap
          build_geodata.py      převod na GeoJSON vrstvy do deploy/data/
          photo_survey.py       přehled fotek (EXIF, GPS) + náhledy do runs/nahledy/
          build_photos.py       výběr fotek → zmenšeniny do deploy/assets/foto/
          check_site.js         kontrola konzistence webu
deploy/   index.html            hlavní stránka obce
          zamek-skalka.html     samostatná kapitola o zámku (statická, bez JS)
          styles.css            sdílené styly obou stránek
          app.js                mapa a interakce (jen index)
          nav.js                rozbalovací menu (obě stránky)
          data/*.geojson        generované vrstvy — negenerovat ručně
          data/mista.json       RUČNĚ psaný obsah ověřených míst + odkazy na fotky
          assets/foto/          zmenšeniny 400/800/1200 px (+2000 px pro úvodní)
runs/     nahledy/              pracovní náhledy fotek — v .gitignore
viz/                            zatím nevyužito
PRD.md PLAN.md STATUS.md        zadání, plán, stav
```

## Příkazy

Vše se spouští **z kořene projektu**, cesty jsou relativní.

```powershell
python src/fetch_osm.py        # aktualizace dat z OSM (jen když je potřeba)
python src/build_geodata.py    # přegenerování GeoJSON vrstev
python src/photo_survey.py     # náhledy nových fotek pro výběr
python src/build_photos.py     # zmenšeniny vybraných fotek (seznam VYBER ve skriptu)
node src/check_site.js         # kontroly — musí skončit "OK"
python -m http.server 8765 --directory deploy   # spuštění webu
```

Web **musí** běžet přes HTTP server. Otevřený jako `file://` neprojde CORS
a GeoJSON se nenačte (skript v takovém případě zobrazí hlášku).

## Konvence

- **Čeština všude** — v UI, komentářích i názvech proměnných v `app.js`
  (`vykresliSeznam`, `stav`, `vrstvaBudov`). Držet to.
- **Bez build kroku, bez frameworku.** Jediná externí závislost je Leaflet 1.9.4
  z CDN + dlaždice OpenStreetMap.
- **Žádný vymyšlený obsah.** Každé místo v `mista.json` má pole `zdroje`
  s odkazy. U domů bez veřejně doložených informací se zobrazí jen číslo
  popisné a explicitní věta, že informace nejsou k dispozici.
- Nové místo = nová položka v `deploy/data/mista.json`; nic dalšího se needituje,
  web se z ní vygeneruje sám (dlaždice, pin, seznam, galerie, sekce Zdroje).
- **Fotky.** Do `deploy/assets/foto/` nikdy nekopíruj originály — přidej soubor
  do seznamu `VYBER` v `src/build_photos.py` a skript vygeneruje varianty.
  V `mista.json` se pak odkazuje jen slug bez rozměru (`"soubor": "zamek-skalka-1"`).
  Každá fotka musí mít `popis` — slouží zároveň jako `alt` text.
- **Fotky ověřuj, než je popíšeš.** Snímky nemají GPS. Místo se určuje podle
  toho, co je na nich vidět (cedule, informační panely, znak obce), a podle
  časové návaznosti v rámci jedné procházky. Co nelze určit, popiš obecně.
- Kategorie míst jsou v `mista.json` v objektu `kategorie` — `check_site.js`
  ověřuje, že každé místo používá existující klíč.

## Pasti, na které se už narazilo

- **Overpass API často vrací 504.** `fetch_osm.py` proto zkouší čtyři endpointy
  po sobě. `overpass.osm.ch` je regionální (jen Švýcarsko) a vrátí 0 prvků —
  nepoužívat.
- **Adresy v ČR jsou v OSM samostatné uzly,** ne tagy na budovách.
  `build_geodata.py` je přiřazuje k půdorysům přes point-in-polygon.
- **Administrativní hranice v Cháborech vede ~17 m vedle řady adresních bodů.**
  Adresy se proto filtrují podle `addr:place`, ne podle polygonu hranice —
  jinak zmizí 39 domů v Cháborech.
- **Leaflet potřebuje `invalidateSize()`** při změně rozměrů kontejneru mapy,
  jinak kliknutí a tooltipy míří vedle. Řeší `ResizeObserver` v `postavMapu()`.
- Canvas renderer throttluje hover na ~32 ms — automatizované testy hoveru
  musí mezi událostmi čekat, jinak vypadají jako by tooltipy nefungovaly.
