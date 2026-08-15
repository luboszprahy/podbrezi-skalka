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

---

## Etapa 2 — fotografie a kapitola o zámku (15. 8. 2026)

### Fotografie
Uživatel dodal 17 vlastních snímků (vivo X100 Pro, 25. 12. 2024 a 22. 11. 2025)
do `input/`. Bez GPS v EXIF — lokalizace ověřena vizuálně: informační panel
naučné stezky nese znak obce Podbřezí, hostinec má ceduli „HOSTINEC SKALKA".

Vybráno a zapojeno **16 fotek**, ke každé vygenerovány varianty 400/800/1200 px
(+2000 px pro úvodní), EXIF zahozen. Zapojení:
- úvodní fotka na pozadí hlavičky obou stránek,
- náhled v dlaždici u 6 míst,
- galerie v detailu místa (židovský hřbitov má 5 fotek),
- náhled v popupu na mapě,
- galerie „život obce" v sekci O obci,
- galerie na stránce zámku.

Originály (~280 MB) jsou v `.gitignore`, do repozitáře jde jen ~7 MB zmenšenin.

### Samostatná kapitola o zámku
Nová stránka `deploy/zamek-skalka.html` (statická, bez JS kromě menu):
časová osa o **21 položkách** od roku 1305 po dnešek, tabulka držitelů,
sekce o stavbě a kapli sv. Jana Nepomuckého, rozsáhlá část o Jiráskově **Temnu**
(postavy, Koniáš, návštěva Jiráska 1908, film 1950), pověst o dívce s psíkem
a 10 citovaných zdrojů.

### Rozšířená historie obce
Časová osa na hlavní stránce z 18 na **27 položek** — doplněna doba bronzová,
1567, 1723–1729, 1848, povodně 19. stol. i 1998, 1908, 1911, 2010–2019.
Řazení podle pořadí v poli (letopočty jako „80. léta 19. stol." nešly parsovat).

### Upřesněná fakta ze zdroje na místě
Panel naučné stezky (vydala obec) je přesnější než dosavadní zdroje:
židovský hřbitov **založen 1725** (ne „kolem 1700"), první pohřbený **Lipman
† 21. 11. 1725**, **přes 80** dochovaných náhrobků, pohřbeni i židé z Dobrého
a Přepych, 1911 zbořena márnice, 1925 osazena branka, správu vykonává
Matana a. s. Rozpory mezi prameny jsou na webu pojmenovány, ne zamlčeny.

### Opravy
- Úvodní fotka měla špatný výřez (zámek mimo záběr) — upraveno `background-position`.
- Detail místa se otevíral odrolovaný — reset `scrollTop` a `focus({preventScroll})`.
- Menu přesunuto z `app.js` do sdíleného `nav.js` (používají ho obě stránky).

---

## Etapa 3 — přestavba na posílatelný web (15. 8. 2026)

Cíl: příjemce rozbalí ZIP, klikne na `index.html` a web funguje. Bez serveru,
bez Pythonu, bez ničeho spustitelného v příloze.

### Co se změnilo
- `src/build_data_js.py` zapeče `deploy/data/` do `deploy/data.js` (203 kB).
  `app.js` už nepoužívá `fetch()` — čte `window.DATA`.
- Leaflet 1.9.4 stažen do `deploy/assets/leaflet/` (165 kB), pryč z CDN.
  Odpadly i `integrity`/`crossorigin`, které se z `file://` chovají nespolehlivě.
- `deploy/ZACNETE-TADY.txt` — návod pro příjemce.
- `src/build_zip.py` — vyrobí `podbrezi-web.zip` (7,4 MB, 70 souborů) a odmítne
  zabalit cokoli spustitelného.
- `Spustit web.cmd` zůstává v kořeni projektu, **ne** v `deploy/` — poštovní
  servery blokují `.cmd` i uvnitř archivu.

### Ověřeno
Rozbalený ZIP otevřen z `file://` v headless Chrome:
22 pinů, 22 položek seznamu, 15 dlaždic, 27 položek osy, 4 figure v galerii,
4 canvasy mapy, Leaflet inicializován, chybová hláška skrytá, konzole bez chyb.
Stránka zámku: 21 položek osy, 10 řádků tabulky, 3 fotky.
Přes HTTP server beze změny funkční (12 mapových dlaždic načteno).

### Nové kontroly v check_site.js
- `data.js` musí obsahově odpovídat `deploy/data/` (negativní test ověřen —
  po ruční změně `data.js` skript hlásí „ZASTARALÝ")
- v `deploy/` nesmí být spustitelné soubory
- kód nesmí obsahovat `fetch`/`XHR`
- `index.html` nesmí načítat skripty z CDN
- velikost `deploy/` pod 20 MB

### Zbývá potvrdit uživatelem
Dvojklik na `Spustit web.cmd` — nešlo mi ho vyzkoušet, prostředí nedovolí
otevřít nové okno. Samotný příkaz uvnitř ověřen.
