# Implementační plán — web obce Podbřezí

Stav jednotlivých kroků sleduje `STATUS.md`.

---

1. **Kostra projektu a rešerše** — co: adresáře `input/ src/ deploy/ runs/ viz/`,
   webová rešerše obce a Skalky.
   verify: adresáře existují; z rešerše je ≥ 15 doložených objektů se zdrojem.
   edge cases: nedostupný zdroj → nahradit jiným, fakt bez zdroje nepoužít.
   risk: nepřesná faktografie z druhotných zdrojů → křížově ověřit min. 2 zdroji.
   **HOTOVO**

2. **Stažení OSM dat** — co: `src/fetch_osm.py` → `input/osm_raw.json` přes Overpass API.
   verify: `python src/fetch_osm.py` vypíše `elements: > 1000`; soubor > 1 MB.
   edge cases: Overpass 504 → fallback na další endpoint (4 endpointy v seznamu).
   risk: bbox nepokryje celý katastr → ověřeno rozsahem adresních bodů.
   **HOTOVO** (1343 prvků)

3. **Převod na GeoJSON** — co: `src/build_geodata.py` → `deploy/data/{budovy,cesty,`
   `vodni_toky,plochy,adresy,hranice}.geojson`; ořez hranicí katastru z relace 440073,
   přiřazení čp. z adresních uzlů point-in-polygon.
   verify: skript vypíše `adres celkem v katastru: 270`, `budov s cislem popisnym: 241/394`;
   `budovy.geojson` < 200 kB.
   edge cases: adresa mimo polygon hranice (Chábory, offset ~17 m) → adresy filtrovat
   podle `addr:place`, ne podle polygonu; budova bez čp. → zůstane bez popisku.
   risk: špatné poskládání prstenců hranice → ověřeno uzavřeností (537 bodů, closed).
   **HOTOVO**

4. **Kurátorovaný obsah míst** — co: `deploy/data/mista.json` — pole objektů
   `{id, nazev, kategorie, cp, souradnice, datace, perex, popis[], zdroje[]}`,
   ≥ 20 položek pokrývajících Skalku i zbytek obce.
   verify: `python -c "import json;d=json.load(open('deploy/data/mista.json',encoding='utf-8'));`
   `print(len(d['mista']), all(m['zdroje'] for m in d['mista']))"` → `20+ True`;
   všechny souřadnice uvnitř bboxu 50.25–50.28 / 16.18–16.25.
   edge cases: místo bez přesných GPS → dopočítat z OSM prvku, ne odhadovat naslepo.
   risk: faktická chyba v popisu → každý údaj má `zdroje`.
   **HOTOVO**

5. **HTML kostra** — co: `deploy/index.html` — sekce Úvod, O obci, Skalka (mapa),
   Památky, Příroda, Historie, Praktické info, Zdroje; sticky navigace.
   verify: otevřít v prohlížeči, projít všechny kotvy v navigaci — každá scrolluje
   na existující sekci; kontrola kotev v `node src/check_site.js` bez chyb.
   edge cases: dlouhé názvy v navigaci na mobilu → hamburger menu.
   risk: rozbité kotvy → kontrolní skript porovná `href="#x"` s `id="x"`.
   **HOTOVO**

6. **Vzhled** — co: `deploy/styles.css` — paleta bříza/opuka/les, typografie,
   grid, responzivita, dark mode přes `prefers-color-scheme`.
   verify: manuálně v prohlížeči na šířkách 360, 768, 1440 px — žádný horizontální
   scroll stránky, mapa vysoká ≥ 400 px, karty čitelné.
   edge cases: velmi úzký displej → jednosloupcový layout.
   risk: mapa se nevykreslí bez explicitní výšky kontejneru.
   **HOTOVO**

7. **Mapová logika** — co: `deploy/app.js` — Leaflet, vrstvy (budovy, cesty, voda,
   plochy, hranice, ověřená místa), popupy, filtry, fulltext, sync seznam ↔ mapa.
   verify: v prohlížeči — (a) klik na pin otevře popup se správným názvem,
   (b) hledání „56" vybere bývalou synagogu, (c) filtr „Příroda" zobrazí jen
   přírodní místa, (d) klik v seznamu vycentruje mapu, (e) konzole bez chyb.
   edge cases: offline → mapa zůstane šedá, seznam míst musí fungovat dál;
   GeoJSON se nenačte → zobrazit hlášku, nespadnout.
   risk: 394 polygonů zpomalí mobil → vykreslit přes `canvas` renderer.
   **HOTOVO**

8. **Kontrolní skript** — co: `src/check_site.js` — ověří existenci souborů,
   validitu JSON/GeoJSON, shodu kotev navigace a `id` sekcí, počty prvků.
   verify: `node src/check_site.js` → `OK` a nenulový výstup u všech kontrol;
   po umělém poškození `mista.json` skončí nenulovým exit kódem.
   edge cases: chybějící soubor → jasná chybová hláška, ne stack trace.
   risk: skript bude testovat jen existenci, ne obsah → kontrolovat i počty.
   **HOTOVO**

9. **Manuální smoke test v prohlížeči** — co: spustit `python -m http.server`
   nad `deploy/` a projít web.
   verify: načtení bez chyb, mapa s dlaždicemi, ≥ 20 pinů, ≥ 390 půdorysů,
   fungující vyhledávání čp.
   edge cases: `file://` protokol blokuje `fetch` GeoJSON → proto lokální server;
   do README uvést, že se web má servírovat, ne otevírat jako soubor.
   risk: CORS/file:// past — ošetřit fallbackem s hláškou.
   **HOTOVO**

10. **Dokumentace** — co: `CLAUDE.md` (účel, struktura, příkazy, konvence),
    `README.md` (jak spustit, jak aktualizovat data), `STATUS.md`.
    verify: podle README dokáže třetí osoba web spustit a přegenerovat data.
    edge cases: žádné.
    risk: zastaralé příkazy v dokumentaci → uvádět jen ověřené.
   **HOTOVO**