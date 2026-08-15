# PRD — Informační web obce Podbřezí (se sekcí Skalka)

## 1. Účel

Moderní statický informační web obce Podbřezí (okres Rychnov nad Kněžnou,
Královéhradecký kraj) s těžištěm v interaktivním průvodci po osadě **Skalka** —
co je zde k vidění, včetně mapy s popiskem na úroveň jednotlivých objektů
a čísel popisných.

Není to náhrada oficiálního webu obce (podbrezi.cz) ani úřední deska. Je to
turisticko-informační prezentace.

## 2. Cílová skupina

| Skupina | Co potřebuje |
|---|---|
| Návštěvník / turista | Co vidět, kde to je, jak se tam dostat, otevřeno / zavřeno |
| Obyvatel obce | Historie vlastní obce, orientace v částech obce a čp. |
| Zájemce o historii | Doložená fakta se zdroji (zámek, židovská komunita, Jirásek) |

## 3. Funkční požadavky

### FR-1 Obsah o obci
- Základní údaje: 593 obyvatel (2025), 323 m n. m., 7,87 km², první zmínka 1388,
  PSČ 518 03, Vesnice roku Královéhradeckého kraje 2006.
- Členění: střediskové vesnice Podbřezí a Lhota + osady Skalka, Přímy, Chábory,
  Studánka, Netřeba, Škutina. Úředně 3 části: Podbřezí, Chábory, Lhota Netřeba.
- Popis obecního znaku (kmen břízy, dvě jehnědy, zelené listy).

### FR-2 Sekce Skalka — interaktivní průvodce
- Interaktivní mapa (Leaflet + OpenStreetMap) obce a Skalky.
- **Vrstva ověřených míst** (~20 bodů) — každé s vlastní kartou: název, kategorie,
  datace, popis 2–6 vět, souřadnice, odkaz na zdroj, případně čp.
- **Vrstva všech budov** z OpenStreetMap (394 půdorysů) s čísly popisnými
  (241 přiřazených + 29 samostatných adresních bodů, celkem 270 adres).
  U domů bez ověřených informací se zobrazuje pouze `Podbřezí čp. X` / název
  části obce. Žádné vymyšlené popisy.
- Vyhledávání podle čísla popisného a názvu místa.
- Filtr podle kategorie (památka, sakrální, příroda, služby, archeologie).
- Obousměrné propojení seznam ↔ mapa (klik v seznamu vycentruje mapu a naopak).

### FR-3 Tematické sekce
- Památky, Příroda, Historie (časová osa), Praktické informace, Zdroje.

### FR-4 Nefunkční
- Statické soubory, bez build kroku, bez backendu — otevřít `deploy/index.html`.
- Responzivní (mobil ≥ 360 px), plná čeština, přístupné (kontrast, klávesnice).
- Externí závislost pouze Leaflet z CDN a OSM dlaždice — vyžaduje internet.
- Bez sledovacích skriptů a cookies.

## 4. Zdroje dat

| Data | Zdroj | Licence |
|---|---|---|
| Půdorysy budov, čp., cesty, vodní toky | OpenStreetMap (Overpass API) | ODbL |
| Mapové dlaždice | OpenStreetMap | ODbL / CC-BY-SA |
| Faktografie míst | Wikipedie, podbrezi.cz, hrady.cz, hkregion.cz, region-orlickehory.cz | citováno u každého místa |

## 5. Rozsah — co web NEobsahuje

- Úřední desku, formuláře, aktuality obce (patří na podbrezi.cz).
- Fotografie (nemám licencované snímky) — nahrazeno CSS ilustracemi a mapou.
- Popisy soukromých obytných domů bez veřejně doložených informací.

## 6. Akceptační kritéria

1. `deploy/index.html` se otevře v prohlížeči bez chyb v konzoli.
2. Mapa zobrazí ≥ 20 pinů ověřených míst a ≥ 390 půdorysů budov.
3. Vyhledání „56" najde bývalou synagogu, vyhledání „hřbitov" židovský hřbitov.
4. Každé ověřené místo má uvedený zdroj.
5. Layout drží na šířce 360 px i 1920 px.
