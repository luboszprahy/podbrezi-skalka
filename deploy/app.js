/* Podbřezí — interaktivní průvodce. Leaflet + GeoJSON z OpenStreetMap. */

const STRED = [50.2625, 16.2140];
const ZOOM = 15;

const stav = {
  data: null,
  mista: [],
  kategorie: {},
  filtr: new Set(),
  hledani: '',
  vybrane: null,
  znacky: new Map(),
};

const el = (id) => document.getElementById(id);

/* ── načtení dat ─────────────────────────────────────────── */

async function nacti(cesta) {
  const r = await fetch(cesta);
  if (!r.ok) throw new Error(`${cesta}: HTTP ${r.status}`);
  return r.json();
}

async function start() {
  zvyrazneniSekci();
  let data;
  try {
    data = await nacti('data/mista.json');
  } catch (e) {
    chyba('Nepodařilo se načíst data o místech. Otevřete web přes lokální server '
        + '(např. <code>python -m http.server</code>), ne přímo ze souboru.');
    console.error(e);
    return;
  }
  stav.data = data;
  stav.mista = data.mista;
  stav.kategorie = data.kategorie;

  postavFiltry();
  postavDlazdice();
  postavGaleriiObce();
  postavOsu();
  postavZdroje();
  postavMapu();
  vykresliSeznam();

  el('hledat').addEventListener('input', (e) => {
    stav.hledani = e.target.value.trim().toLowerCase();
    vykresliSeznam();
    prekresliZnacky();
  });
  document.querySelectorAll('[data-zavrit]').forEach((b) =>
    b.addEventListener('click', zavriDetail));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') zavriDetail();
  });
}

function chyba(html) {
  const p = el('mapa-hlaska');
  p.innerHTML = html;
  p.hidden = false;
}

/* ── zvyrazneni aktivni sekce v navigaci ─────────────────── */

function zvyrazneniSekci() {
  const odkazy = el('nav-odkazy');
  const sekce = [...document.querySelectorAll('main section[id]')];
  const mapaOdkazu = new Map([...odkazy.querySelectorAll('a[href^="#"]')]
    .map((a) => [a.getAttribute('href').slice(1), a]));
  const pozorovatel = new IntersectionObserver((zaznamy) => {
    zaznamy.forEach((z) => {
      const a = mapaOdkazu.get(z.target.id);
      if (a) a.classList.toggle('aktivni', z.isIntersecting);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sekce.forEach((s) => pozorovatel.observe(s));
}

/* ── filtry a seznam ─────────────────────────────────────── */

function postavFiltry() {
  const box = el('filtry');
  Object.entries(stav.kategorie).forEach(([klic, k]) => {
    const b = document.createElement('button');
    b.className = 'filtr';
    b.type = 'button';
    b.textContent = `${k.ikona} ${k.nazev}`;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      if (stav.filtr.has(klic)) stav.filtr.delete(klic);
      else stav.filtr.add(klic);
      b.setAttribute('aria-pressed', String(stav.filtr.has(klic)));
      vykresliSeznam();
      prekresliZnacky();
    });
    box.appendChild(b);
  });
}

function vyhovuje(m) {
  if (stav.filtr.size && !stav.filtr.has(m.kategorie)) return false;
  if (!stav.hledani) return true;
  const h = stav.hledani.replace(/^č\.?p\.?\s*/, '');
  const text = [m.nazev, m.perex, m.osada, m.datace, m.cp ? `čp. ${m.cp}` : '']
    .join(' ').toLowerCase();
  return text.includes(h);
}

function vykresliSeznam() {
  const ul = el('seznam-mist');
  const viditelna = stav.mista.filter(vyhovuje);
  ul.innerHTML = '';
  el('seznam-pocet').textContent =
    `${viditelna.length} ${sklonuj(viditelna.length, 'místo', 'místa', 'míst')} z ${stav.mista.length}`;

  if (!viditelna.length) {
    const li = document.createElement('li');
    li.innerHTML = '<p class="poznamka">Nic nenalezeno. Zkuste jiný výraz — '
      + 'čísla popisných domů najdete přímo v mapě po najetí na půdorys.</p>';
    ul.appendChild(li);
    return;
  }

  viditelna.forEach((m) => {
    const k = stav.kategorie[m.kategorie];
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.className = 'polozka' + (stav.vybrane === m.id ? ' vybrana' : '');
    b.type = 'button';
    b.dataset.id = m.id;
    b.style.borderLeftColor = k.barva;
    b.innerHTML = `<span class="p-ikona" aria-hidden="true">${k.ikona}</span>
      <span><span class="p-nazev">${esc(m.nazev)}</span>
      <span class="p-meta">${esc(m.osada)}${m.cp ? ` · čp. ${esc(m.cp)}` : ''} · ${esc(k.nazev)}</span></span>`;
    b.addEventListener('click', () => vyber(m.id, true));
    li.appendChild(b);
    ul.appendChild(li);
  });
}

function sklonuj(n, a, b, c) {
  if (n === 1) return a;
  if (n >= 2 && n <= 4) return b;
  return c;
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ── dlaždice a osa ──────────────────────────────────────── */

const maDataci = (m) => m.datace && m.datace !== '—';

const FOTO = (soubor, sirka) => `assets/foto/${soubor}-${sirka}.jpg`;

function dlazdice(m) {
  const k = stav.kategorie[m.kategorie];
  const foto = m.fotky?.[0];
  const b = document.createElement('button');
  b.className = 'dlazdice-polozka' + (m.hvezda ? ' hvezda' : '')
    + (foto ? ' s-fotkou' : '');
  b.type = 'button';
  b.innerHTML = `
    ${foto ? `<img class="dlazdice-foto" src="${FOTO(foto.soubor, 400)}"
        srcset="${FOTO(foto.soubor, 400)} 400w, ${FOTO(foto.soubor, 800)} 800w"
        sizes="(max-width: 700px) 100vw, 320px"
        alt="${esc(foto.popis)}" loading="lazy">` : ''}
    <span class="ikona" aria-hidden="true">${k.ikona}</span>
    <h3>${esc(m.nazev)}</h3>
    ${maDataci(m) ? `<span class="datace">${esc(m.datace)}</span>` : ''}
    <p class="perex">${esc(m.perex)}</p>
    <span class="vic">Zobrazit detail →</span>`;
  b.addEventListener('click', () => otevriDetail(m.id));
  return b;
}

function postavGaleriiObce() {
  const box = el('galerie-obec');
  (stav.data.galerie_obec || []).forEach((f) => {
    const fig = document.createElement('figure');
    fig.innerHTML = `
      <a href="${FOTO(f.soubor, 1200)}" target="_blank" rel="noopener">
        <img src="${FOTO(f.soubor, 400)}"
             srcset="${FOTO(f.soubor, 400)} 400w, ${FOTO(f.soubor, 800)} 800w"
             sizes="(max-width: 700px) 100vw, 280px"
             alt="${esc(f.popis)}" loading="lazy">
      </a>
      <figcaption>${esc(f.popis)}</figcaption>`;
    box.appendChild(fig);
  });
}

function postavDlazdice() {
  const naSkalce = stav.mista.filter((m) => m.osada === 'Skalka');
  naSkalce.forEach((m) => el('skalka-dlazdice').appendChild(dlazdice(m)));

  stav.mista.filter((m) => m.kategorie === 'priroda' || m.kategorie === 'archeologie')
    .forEach((m) => el('priroda-dlazdice').appendChild(dlazdice(m)));
}

const OSA = [
  ['doba bronzová', 'Hradiště na Chlumu',
   'Na vrchu Chlum jihozápadně od obce stojí opevněné hradiště. Na svahu směrem '
   + 'k Semechnicím je pohřebiště lidu lužické kultury s popelnicovými hroby. '
   + 'Obec řadí keltské osídlení Chlumu mezi své nejstarší stopy.'],
  ['1360', 'První zmínka o tvrzi Skalka',
   'Tvrz na skalnatém ostrohu nad Zlatým potokem drží Ješek a Půta ze Skalky. '
   + 'Význam panství spočívá v zemědělském hospodářství.'],
  ['1388', 'První písemná zmínka o Podbřezí',
   'Osada byla založena téměř současně se stavbou tvrze, pod protějším návrším '
   + 'porostlým břízami. Odtud pochází jméno, které je v republice ojedinělé.'],
  ['1567', 'Skalka zpět Ostrovským',
   'Po řadě střídajících se držitelů připadá panství opět Ostrovským ze Skalky. '
   + 'Vilém Ostrovský nechává tvrz přestavět na renesanční sídlo.'],
  ['1646', 'Skalku získávají Mladotové',
   'Rod Ostrovských vymírá po meči, panství přechází sňatkem na Jana Mladotu '
   + 'ze Solopisk. Ti drží Skalku dalších více než sto padesát let.'],
  ['1723–1729', 'Léta, do nichž Jirásek zasadil Temno',
   'Od korunovace Karla VI. českým králem po svatořečení Jana Nepomuckého. '
   + 'Úvod románu se odehrává na skaleckém panství.'],
  ['1725', 'Založen židovský hřbitov',
   'Vrchnost vyčleňuje v lese nad potokem místo pro židovské obyvatele Skalky. '
   + 'Jako první je 21. listopadu pochován Lipman. Část pramenů klade vznik '
   + 'hřbitova volněji „kolem roku 1700“ jako dar Mladotů.'],
  ['1736–1739', 'Raně rokoková přestavba zámku',
   'Vzniká dnešní podoba zámku. Kaple sv. Jana Nepomuckého zabírá téměř pětinu '
   + 'objemu budovy, fasáda dostává kontrastní bílo-červené řešení.'],
  ['1800', 'Colloredo-Mansfeldové',
   'Zámek kupuje František Gundakar kníže Colloredo-Mansfeld. Skalka přestává být '
   + 'šlechtickým sídlem a slouží jako obydlí správce panství.'],
  ['1812', 'Postavena synagoga',
   'Dům čp. 56 pod zámkem. Bohoslužby se v něm konají do roku 1888, poté je budova '
   + 'prodána a přestavěna na chudobinec.'],
  ['1848', 'Konec poddanství',
   'Uvolnění poměrů vede k postupnému odchodu židovských rodin ze Skalky. '
   + 'Roku 1863 zaniká pro nedostatek dětí židovská škola.'],
  ['1869', 'Nejvyšší počet obyvatel',
   'V obci žije 1 148 lidí. Následuje dlouhý úbytek — dnes je to zhruba polovina.'],
  ['80. léta 19. stol.', 'Velké povodně na Zlatém potoce',
   'Rozvodněný potok opakovaně silně poškozuje kamennou zeď židovského hřbitova. '
   + 'Zeď je pokaždé znovu opravena.'],
  ['1896–1897', 'Postavena škola',
   'Budova slouží dodnes. Roku 1997 se u příležitosti stého výročí koná úspěšné '
   + 'setkání rodáků.'],
  ['1906', 'Poslední pohřeb na židovském hřbitově',
   'Samuel Kisch; jeho pyramidový náhrobek je podle židovských pravidel vztyčen '
   + 'o rok později. Židovské osídlení Skalky tím zaniká.'],
  ['1908', 'Alois Jirásek na Skalce',
   'Spisovatel navštěvuje zámek a jeho okolí. Atmosféra místa se stane východiskem '
   + 'románu Temno, který vychází knižně roku 1915.'],
  ['1911', 'Zbořena márnice',
   'Při opravě židovského hřbitova je odstraněna polorozpadlá márnice, která '
   + 'sloužila jako vstupní objekt. Roku 1925 je ve vchodu zasazena ozdobná branka.'],
  ['1925', 'Zámek manželům Martincovým',
   'Po pozemkové reformě přechází zámek do soukromých rukou. Roku 1948 ho přebírá '
   + 'stát a zřizuje v něm muzejní expozici k Jiráskovu Temnu.'],
  ['1959–1963', 'Obnova zámku',
   'Objekt získává zpět původní barevnost fasády. Další stavební obnova z prostředků '
   + 'památkové péče následuje v 80. letech.'],
  ['1973', 'Neratovské schodiště',
   'Do zámecké zahrady je přeneseno barokní schodiště z kostela Nanebevzetí Panny '
   + 'Marie v Neratově. Spor o ně později rozhodne Nejvyšší soud.'],
  ['1984', 'Vyhlášena rezervace Skalecký háj',
   '3,14 ha listnatého lesa na vápnitých opukách nad Dědinou je od 5. července '
   + 'chráněno jako přírodní rezervace.'],
  ['1988', 'Židovský hřbitov kulturní památkou',
   'V 90. letech následuje obnova: vyčištění od náletové zeleně, oprava obvodové '
   + 'zdi a znovuvztyčení povalených náhrobků.'],
  ['1990. léta', 'Restituce a prodej zámku',
   'Zámek je vrácen dědicům Emílie Martincové a prodán firmě Proteco, která ho '
   + 'postupně opravuje včetně kaple, myslivny a parku.'],
  ['1998', 'Blesková povodeň',
   'Zlatý potok znovu poškozuje zeď židovského hřbitova. Historickou fotografii '
   + 'poničené zdi otiskuje panel naučné stezky.'],
  ['2000', 'Znak a vlajka obce',
   'Kmen břízy s kořeny, dvě zlaté jehnědy za střediskové vesnice a zelené listy '
   + 'za osady. Uděleno 26. května 2000.'],
  ['2006', 'Vesnice roku Královéhradeckého kraje',
   'Ocenění za práci s mládeží a péči o zeleň.'],
  ['2010–2019', 'Rekonstrukce školy',
   'Škola prochází důkladnou obnovou a vzniká v ní moderní mateřská škola '
   + 's Montessori pedagogikou.'],
];

function postavOsu() {
  // OSA je psaná chronologicky, pořadí se nemění — popisky jako „doba bronzová“
  // nebo „80. léta 19. stol.“ se z letopočtu seřadit nedají.
  const ol = el('osa');
  OSA.forEach(([rok, nadpis, text]) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="rok">${esc(rok)}</span>
      <h3>${esc(nadpis)}</h3><p>${esc(text)}</p>`;
    ol.appendChild(li);
  });
}

function postavZdroje() {
  const videno = new Map();
  stav.mista.forEach((m) => m.zdroje.forEach((z) => {
    if (!videno.has(z.url)) videno.set(z.url, z.nazev);
  }));
  const ul = el('zdroje-seznam');
  [...videno].forEach(([url, nazev]) => {
    const li = document.createElement('li');
    li.innerHTML = `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(nazev)}</a>`;
    ul.appendChild(li);
  });
}

/* ── mapa ────────────────────────────────────────────────── */

let mapa, vrstvaBudov, vrstvaZnacek;

const POPUP = { autoPanPadding: [26, 60], maxWidth: 320 };

function postavMapu() {
  mapa = L.map('mapa-platno', {
    center: STRED, zoom: ZOOM, scrollWheelZoom: false,
    preferCanvas: true, zoomControl: true,
  });
  mapa.on('click', () => mapa.scrollWheelZoom.enable());
  mapa.on('mouseout', () => mapa.scrollWheelZoom.disable());

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '© přispěvatelé <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mapa);

  // Bez toho zůstane po změně rozměrů kontejneru zastaralá velikost mapy
  // a kliknutí i tooltipy míří vedle skutečné polohy prvků.
  new ResizeObserver(() => mapa.invalidateSize()).observe(el('mapa-platno'));

  vrstvaBudov = L.layerGroup().addTo(mapa);
  vrstvaZnacek = L.layerGroup().addTo(mapa);

  nactiPodklad();
  postavZnacky();

  el('prepinac-budovy').addEventListener('change', (e) => {
    if (e.target.checked) mapa.addLayer(vrstvaBudov);
    else mapa.removeLayer(vrstvaBudov);
  });
}

async function nactiPodklad() {
  const styly = {
    hranice: { color: '#8c6f45', weight: 2, dashArray: '7 5', fill: false, interactive: false },
    plochy: { color: '#3f7d4e', weight: 1.5, fillColor: '#3f7d4e', fillOpacity: .18 },
    vodni_toky: { color: '#3d7ea6', weight: 2, opacity: .75, interactive: false },
  };

  for (const [jmeno, styl] of Object.entries(styly)) {
    try {
      const gj = await nacti(`data/${jmeno}.geojson`);
      const vrstva = L.geoJSON(gj, { style: styl, renderer: L.canvas() });
      if (jmeno === 'plochy') {
        vrstva.eachLayer((l) => {
          const p = l.feature.properties;
          if (p.name) l.bindPopup(`<b>${esc(p.name)}</b><br>chráněné území`);
        });
      }
      vrstva.addTo(mapa);
    } catch (e) {
      console.warn(`vrstva ${jmeno} nenačtena`, e);
    }
  }

  try {
    const budovy = await nacti('data/budovy.geojson');
    const adresy = await nacti('data/adresy.geojson');
    vykresliBudovy(budovy, adresy);
  } catch (e) {
    chyba('Nepodařilo se načíst půdorysy budov. Mapa i seznam míst fungují dál.');
    console.error(e);
  }
}

function vykresliBudovy(budovy, adresy) {
  const renderer = L.canvas({ padding: .4 });
  let sCislem = 0;

  L.geoJSON(budovy, {
    renderer,
    style: (f) => {
      const p = f.properties;
      const zvlastni = p.amenity || p.tourism || p.historic || p.building === 'school'
        || p.building === 'chapel';
      return {
        color: zvlastni ? '#8c5a2b' : '#7a7266',
        weight: zvlastni ? 1.6 : 1,
        fillColor: zvlastni ? '#c2a878' : '#9a9184',
        fillOpacity: p.cp ? .55 : .3,
      };
    },
    onEachFeature: (f, l) => {
      const p = f.properties;
      if (p.cp) sCislem++;
      l.bindTooltip(popisekDomu(p), { className: 'dum-popisek', sticky: true, direction: 'top' });
      l.bindPopup(popupDomu(p), POPUP);
    },
  }).addTo(vrstvaBudov);

  L.geoJSON(adresy, {
    pointToLayer: (f, latlng) => L.circleMarker(latlng, {
      renderer, radius: 4, color: '#7a7266', weight: 1,
      fillColor: '#c2a878', fillOpacity: .8,
    }),
    onEachFeature: (f, l) => {
      l.bindTooltip(popisekDomu(f.properties), { className: 'dum-popisek', direction: 'top' });
      l.bindPopup(popupDomu(f.properties), POPUP);
    },
  }).addTo(vrstvaBudov);

  console.info(`budovy: ${budovy.features.length} (${sCislem} s čp.), `
    + `samostatné adresní body: ${adresy.features.length}`);
}

function popisekDomu(p) {
  if (p.name) return esc(p.name);
  if (p.cp) return `${esc(p.cast || 'Podbřezí')} čp. ${esc(p.cp)}`;
  return 'budova bez čísla popisného';
}

const TYPY_BUDOV = {
  school: 'škola', chapel: 'kaple', house: 'rodinný dům', detached: 'rodinný dům',
  farm_auxiliary: 'hospodářské stavení', barn: 'stodola', garage: 'garáž',
  garages: 'garáže', shed: 'kůlna', hut: 'chata', church: 'kostel',
  industrial: 'výrobní objekt', commercial: 'komerční objekt', service: 'technický objekt',
  apartments: 'bytový dům', roof: 'přístřešek', greenhouse: 'skleník',
};

function popupDomu(p) {
  const misto = najdiMistoPodleCp(p.cp);
  const radky = [];
  radky.push(`<b>${popisekDomu(p)}</b>`);
  if (p.cp && p.name) radky.push(`${esc(p.cast || 'Podbřezí')} čp. ${esc(p.cp)}`);
  if (TYPY_BUDOV[p.building]) radky.push(TYPY_BUDOV[p.building]);
  if (misto) {
    radky.push(`<em>${esc(misto.perex)}</em>`);
    radky.push(`<a href="#" data-detail="${esc(misto.id)}">Zobrazit detail →</a>`);
  } else {
    radky.push('<span style="color:#777">O tomto domě nejsou veřejně doložené informace.</span>');
  }
  return radky.join('<br>');
}

function najdiMistoPodleCp(cp) {
  if (!cp) return null;
  return stav.mista.find((m) => m.cp === cp) || null;
}

/* ── značky ověřených míst ───────────────────────────────── */

function ikonaPinu(m, aktivni) {
  const k = stav.kategorie[m.kategorie];
  const velky = m.hvezda ? ' velky' : '';
  return L.divIcon({
    className: 'pin-html',
    html: `<div class="pin${velky}${aktivni ? ' aktivni' : ''}" style="background:${k.barva}">
             <span>${k.ikona}</span></div>`,
    iconSize: m.hvezda ? [34, 34] : [26, 26],
    iconAnchor: m.hvezda ? [17, 32] : [13, 25],
    popupAnchor: [0, -24],
  });
}

function postavZnacky() {
  stav.mista.forEach((m) => {
    const z = L.marker(m.souradnice, {
      icon: ikonaPinu(m, false),
      title: m.nazev,
      alt: m.nazev,
      riseOnHover: true,
    });
    z.bindPopup(`${m.fotky?.length
        ? `<img class="popup-foto" src="${FOTO(m.fotky[0].soubor, 400)}"
             alt="${esc(m.fotky[0].popis)}" loading="lazy">` : ''}
      <b>${esc(m.nazev)}</b><br>${esc(m.perex)}<br>
      <a href="#" data-detail="${esc(m.id)}">Zobrazit detail →</a>`, POPUP);
    z.on('click', () => vyber(m.id, false));
    stav.znacky.set(m.id, z);
    z.addTo(vrstvaZnacek);
  });

  mapa.on('popupopen', (e) => {
    const odkaz = e.popup.getElement().querySelector('[data-detail]');
    if (odkaz) odkaz.addEventListener('click', (ev) => {
      ev.preventDefault();
      otevriDetail(odkaz.dataset.detail);
    });
  });
}

function prekresliZnacky() {
  stav.mista.forEach((m) => {
    const z = stav.znacky.get(m.id);
    if (!z) return;
    const ma = vyhovuje(m);
    if (ma && !vrstvaZnacek.hasLayer(z)) vrstvaZnacek.addLayer(z);
    if (!ma && vrstvaZnacek.hasLayer(z)) vrstvaZnacek.removeLayer(z);
  });
}

function vyber(id, posunMapu) {
  const m = stav.mista.find((x) => x.id === id);
  if (!m) return;
  const predchozi = stav.vybrane;
  stav.vybrane = id;

  [predchozi, id].forEach((i) => {
    const mi = stav.mista.find((x) => x.id === i);
    const z = stav.znacky.get(i);
    if (mi && z) z.setIcon(ikonaPinu(mi, i === id));
  });

  document.querySelectorAll('.polozka').forEach((b) =>
    b.classList.toggle('vybrana', b.dataset.id === id));

  if (posunMapu) {
    mapa.flyTo(m.souradnice, Math.max(mapa.getZoom(), 17), { duration: .6 });
    stav.znacky.get(id)?.openPopup();
  } else {
    const tlacitko = document.querySelector(`.polozka[data-id="${id}"]`);
    tlacitko?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

/* ── detail ──────────────────────────────────────────────── */

let posledniFokus = null;

function otevriDetail(id) {
  const m = stav.mista.find((x) => x.id === id);
  if (!m) return;
  const k = stav.kategorie[m.kategorie];
  posledniFokus = document.activeElement;

  const [lat, lon] = m.souradnice;
  el('detail-telo').innerHTML = `
    <span class="ikona-velka" aria-hidden="true">${k.ikona}</span>
    <span class="odznak">${esc(k.nazev)}</span>
    ${m.mimo_katastr ? '<span class="odznak">v blízkém okolí</span>' : ''}
    <h2 id="detail-nazev">${esc(m.nazev)}</h2>
    <p class="d-datace">${[maDataci(m) ? esc(m.datace) : null, m.cp ? `čp. ${esc(m.cp)}` : null,
        esc(m.osada)].filter(Boolean).join(' · ')}</p>
    <p class="d-pristupnost">${esc(m.pristupnost)}</p>
    ${m.fotky?.length ? `<div class="galerie galerie-detail">${m.fotky.map((f) => `
      <figure>
        <a href="${FOTO(f.soubor, 1200)}" target="_blank" rel="noopener">
          <img src="${FOTO(f.soubor, 800)}" alt="${esc(f.popis)}" loading="lazy">
        </a>
        <figcaption>${esc(f.popis)}</figcaption>
      </figure>`).join('')}
      <p class="poznamka">Foto: ${esc(stav.data.foto_autor)}</p></div>` : ''}
    <div class="d-popis">${m.popis.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    ${m.fakta?.length ? `<ul class="d-fakta">${m.fakta
        .map(([a, b]) => `<li><dfn>${esc(a)}</dfn><span>${esc(b)}</span></li>`).join('')}</ul>` : ''}
    <div class="d-akce">
      ${m.detail_stranka ? `<a class="tlacitko primarni" href="${esc(m.detail_stranka)}">Celá kapitola →</a>` : ''}
      <a class="tlacitko" href="#mapa" data-zamer="${esc(m.id)}">Ukázat na mapě</a>
      <a class="tlacitko" target="_blank" rel="noopener"
         href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}">Navigovat</a>
    </div>
    <div class="d-zdroje">
      <h3>Zdroje</h3>
      <ul>${m.zdroje.map((z) => (z.url
        ? `<li><a href="${esc(z.url)}" target="_blank" rel="noopener">${esc(z.nazev)}</a></li>`
        : `<li>${esc(z.nazev)}</li>`)).join('')}</ul>
    </div>`;

  el('detail').hidden = false;
  document.body.style.overflow = 'hidden';
  // panel se recykluje, jinak by zůstal odrolovaný po předchozím místě
  el('detail').querySelector('.detail-panel').scrollTop = 0;
  el('detail').querySelector('.detail-zavrit').focus({ preventScroll: true });

  el('detail-telo').querySelector('[data-zamer]')?.addEventListener('click', () => {
    zavriDetail();
    setTimeout(() => vyber(m.id, true), 350);
  });
}

function zavriDetail() {
  const d = el('detail');
  if (d.hidden) return;
  d.hidden = true;
  document.body.style.overflow = '';
  posledniFokus?.focus();
}

document.addEventListener('DOMContentLoaded', start);
