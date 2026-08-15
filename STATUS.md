# STATUS — web obce Podbřezí

Aktualizováno: 15. 8. 2026

## Hotovo

Všech 10 kroků z `PLAN.md`. Web je funkční a otestovaný.

| Krok | Stav | Výsledek |
|---|---|---|
| 1. Kostra + rešerše | hotovo | adresáře podle standardu, 22 doložených objektů |
| 2. Stažení OSM dat | hotovo | `input/osm_raw.json`, 1343 prvků |
| 3. Převod na GeoJSON | hotovo | 394 budov, 270 adres, 132 cest, 33 toků, hranice |
| 4. Obsah míst | hotovo | `deploy/data/mista.json` — 22 míst, každé se zdroji |
| 5. HTML kostra | hotovo | 8 sekcí, sticky navigace, hamburger na mobilu |
| 6. Vzhled | hotovo | paleta bříza/opuka/les, dark mode, responzivní |
| 7. Mapová logika | hotovo | Leaflet, filtry, fulltext, sync seznam ↔ mapa, detail |
| 8. Kontrolní skript | hotovo | `node src/check_site.js` → OK (22 kontrol) |
| 9. Smoke test | hotovo | ověřeno v Chrome, viz níže |
| 10. Dokumentace | hotovo | `CLAUDE.md`, `README.md`, tento soubor |

## Co bylo ověřeno v prohlížeči

- Načtení bez chyb v konzoli, mapa s dlaždicemi OSM.
- 22 pinů ověřených míst, 394 půdorysů budov (241 s čp.) + 29 adresních bodů.
- Hover nad domem → tooltip „Podbřezí čp. 5"; klik → popup s hláškou,
  že veřejně doložené informace nejsou.
- Klik na dům čp. 56 → popup bývalé synagogy s odkazem na detail.
- Vyhledání „56" → 1 výsledek (Bývalá synagoga), na mapě zůstane 1 pin.
- Filtr Příroda → 4 místa a 4 piny.
- Přepínač půdorysů domů zapíná/vypíná vrstvu.
- Klik v seznamu → mapa doletí na místo a otevře popup; položka se zvýrazní.
- Detail: popis, tabulka faktů, tlačítka Ukázat na mapě / Navigovat, zdroje.
- Šířka 390 px: bez horizontálního přesahu, hamburger menu, jednosloupcový layout.

## Opravené chyby

- Mapa měla po změně rozměrů kontejneru zastaralou velikost → kliknutí
  a tooltipy mířily vedle. Vyřešeno `ResizeObserver` + `invalidateSize()`.
- Adresy v Cháborech vypadávaly kvůli offsetu administrativní hranice v OSM
  → filtrování podle `addr:place` místo podle polygonu (39 domů navíc).
- Prázdná datace se vykreslovala jako osamocená pomlčka.

## Známá omezení

- Web vyžaduje internet (Leaflet z CDN, dlaždice OSM).
- Zámek Skalka je soukromý a nepřístupný — web na to upozorňuje.
- Bez fotografií; nemám licencované snímky obce.
- U běžných obytných domů se zobrazuje pouze číslo popisné. Veřejná data
  o nich neexistují a nic se nedomýšlí.
- Zřícenina Chábory, poutní místo Studánka a Chlum leží podle hranice
  v OSM těsně za katastrem — na webu označeny jako „v blízkém okolí".

## Možné další kroky (neproběhlo, nebylo zadáno)

- Fotografie objektů (potřeba vyřešit licence).
- Shlukování pinů (Leaflet.markercluster) — v centru obce se překrývají.
- Doplnění dalších míst do `mista.json` podle kroniky obce.

## Publikace

Web je veřejně dostupný na <https://luboszprahy.github.io/podbrezi-skalka/>
(repozitář `luboszprahy/podbrezi-skalka`, veřejný).

GitHub Pages servíruje větev `gh-pages`, do které se obsah `deploy/` dostává
příkazem `git subtree push --prefix deploy origin gh-pages`. Postup je
v `README.md`. Ověřeno na živé adrese: 22 pinů, 15 dlaždic, 28 zdrojů,
dlaždice mapy se načítají, konzole bez chyb.
