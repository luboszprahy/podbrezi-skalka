/* Kontrola konzistence webu. Spouštět z kořene projektu: node src/check_site.js */
const fs = require('fs');
const path = require('path');

const DEPLOY = path.join(__dirname, '..', 'deploy');
let chyb = 0;

const ok = (t) => console.log(`  OK   ${t}`);
const err = (t) => { console.log(`  CHYBA ${t}`); chyb++; };
const zkus = (podminka, t) => (podminka ? ok(t) : err(t));

function cti(rel) {
  const p = path.join(DEPLOY, rel);
  if (!fs.existsSync(p)) { err(`chybí soubor ${rel}`); return null; }
  return fs.readFileSync(p, 'utf8');
}

console.log('\n== Soubory ==');
const html = cti('index.html');
const zamek = cti('zamek-skalka.html');
const css = cti('styles.css');
const js = cti('app.js');
['index.html', 'zamek-skalka.html', 'styles.css', 'app.js', 'nav.js'].forEach((f) =>
  zkus(fs.existsSync(path.join(DEPLOY, f)), `${f} existuje`));

console.log('\n== Data ==');
const geo = {};
for (const jm of ['budovy', 'cesty', 'vodni_toky', 'plochy', 'adresy', 'hranice']) {
  const raw = cti(`data/${jm}.geojson`);
  if (!raw) continue;
  try {
    geo[jm] = JSON.parse(raw);
    const n = geo[jm].features ? geo[jm].features.length : 1;
    ok(`${jm}.geojson — validní JSON, ${n} prvků`);
  } catch (e) { err(`${jm}.geojson není validní JSON: ${e.message}`); }
}

zkus(geo.budovy && geo.budovy.features.length >= 390,
  `budov ≥ 390 (je ${geo.budovy ? geo.budovy.features.length : '?'})`);
const sCp = geo.budovy ? geo.budovy.features.filter((f) => f.properties.cp).length : 0;
const volne = geo.adresy ? geo.adresy.features.length : 0;
zkus(sCp + volne >= 265, `adres celkem ≥ 265 (je ${sCp} v půdorysech + ${volne} bodů)`);

let mista = null;
const rawMista = cti('data/mista.json');
if (rawMista) {
  try { mista = JSON.parse(rawMista); ok('mista.json — validní JSON'); }
  catch (e) { err(`mista.json není validní JSON: ${e.message}`); }
}

if (mista) {
  console.log('\n== Obsah míst ==');
  const m = mista.mista;
  zkus(m.length >= 20, `ověřených míst ≥ 20 (je ${m.length})`);
  zkus(m.every((x) => x.zdroje && x.zdroje.length), 'každé místo má alespoň jeden zdroj');
  zkus(m.every((x) => x.popis && x.popis.length), 'každé místo má popis');
  zkus(m.every((x) => mista.kategorie[x.kategorie]), 'každé místo má kategorii z číselníku');
  zkus(new Set(m.map((x) => x.id)).size === m.length, 'id míst jsou unikátní');
  const mimo = m.filter((x) => {
    const [la, lo] = x.souradnice;
    return !(la > 50.24 && la < 50.29 && lo > 16.17 && lo < 16.26);
  });
  zkus(mimo.length === 0, `souřadnice v rozsahu obce (mimo: ${mimo.map((x) => x.id).join(', ') || 'žádné'})`);
  zkus(m.filter((x) => x.osada === 'Skalka').length >= 6,
    `míst na Skalce ≥ 6 (je ${m.filter((x) => x.osada === 'Skalka').length})`);

  // čísla popisná u míst musí existovat v OSM datech
  if (geo.budovy && geo.adresy) {
    const znamaCp = new Set([
      ...geo.budovy.features.filter((f) => f.properties.cp).map((f) => f.properties.cp),
      ...geo.adresy.features.map((f) => f.properties.cp),
    ]);
    const chybne = m.filter((x) => x.cp && !znamaCp.has(x.cp)).map((x) => `${x.id} (čp. ${x.cp})`);
    zkus(chybne.length === 0, `čp. u míst existují v OSM datech (${chybne.join(', ') || 'vše sedí'})`);
  }
}

console.log('\n== Zapečená data (data.js) ==');
const dataJs = cti('data.js');
if (dataJs) {
  const telo = dataJs.replace(/^[\s\S]*?window\.DATA\s*=\s*/, '').replace(/;\s*$/, '');
  let zapecene = null;
  try { zapecene = JSON.parse(telo); ok('data.js je validní'); }
  catch (e) { err(`data.js se nedá načíst: ${e.message}`); }

  if (zapecene) {
    const ocekavane = ['mista', 'budovy', 'cesty', 'vodni_toky', 'plochy', 'adresy', 'hranice'];
    const chybi = ocekavane.filter((k) => !zapecene[k]);
    zkus(chybi.length === 0, `obsahuje všechny části (chybí: ${chybi.join(', ') || 'nic'})`);

    // musí se shodovat se zdrojem v data/, jinak je vygenerovaný ze staré verze
    const nesedi = ocekavane.filter((k) => {
      const soubor = k === 'mista' ? 'data/mista.json' : `data/${k}.geojson`;
      const raw = fs.readFileSync(path.join(DEPLOY, soubor), 'utf8');
      return JSON.stringify(JSON.parse(raw)) !== JSON.stringify(zapecene[k]);
    });
    zkus(nesedi.length === 0, nesedi.length
      ? `data.js je ZASTARALÝ oproti data/ (${nesedi.join(', ')}) — spusť: python src/build_data_js.py`
      : 'data.js odpovídá zdrojům v data/');
  }
}

console.log('\n== Vhodnost pro poslání mailem ==');
{
  const vsechny = [];
  (function projdi(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach((p) => {
      const cela = path.join(dir, p.name);
      if (p.isDirectory()) projdi(cela);
      else vsechny.push(cela);
    });
  })(DEPLOY);

  const zakazane = ['.cmd', '.bat', '.exe', '.com', '.ps1', '.vbs', '.scr', '.msi', '.jar'];
  const spustitelne = vsechny.filter((p) => zakazane.includes(path.extname(p).toLowerCase()));
  zkus(spustitelne.length === 0,
    `deploy/ neobsahuje spustitelné soubory (${spustitelne.map((p) => path.basename(p)).join(', ') || 'čisté'})`);

  // komentáře pryč, jinak by test našel vlastní vysvětlivku o fetch()
  const kod = [html, zamek, js, cti('nav.js')].filter(Boolean).join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  zkus(!/\bfetch\s*\(|XMLHttpRequest/.test(kod),
    'kód nepoužívá fetch/XHR (jinak by web nefungoval z file://)');
  zkus(!/src="https:\/\//.test(html || ''),
    'index.html nenačítá skripty z CDN (Leaflet je uložen lokálně)');
  zkus(fs.existsSync(path.join(DEPLOY, 'assets', 'leaflet', 'leaflet.js')),
    'Leaflet je součástí balíčku');
  zkus(fs.existsSync(path.join(DEPLOY, 'ZACNETE-TADY.txt')), 'přiložen návod pro příjemce');

  const mb = vsechny.reduce((s, p) => s + fs.statSync(p).size, 0) / 1024 / 1024;
  zkus(mb < 20, `velikost deploy/ pod 20 MB (je ${mb.toFixed(1)} MB)`);
}

console.log('\n== Fotografie ==');
if (mista) {
  const odkazovane = [
    ...mista.mista.flatMap((m) => (m.fotky || []).map((f) => f.soubor)),
    ...(mista.galerie_obec || []).map((f) => f.soubor),
  ];
  const unikatni = [...new Set(odkazovane)];
  zkus(unikatni.length >= 12, `fotek zapojených do obsahu ≥ 12 (je ${unikatni.length})`);
  const chybejici = [];
  unikatni.forEach((s) => [400, 800, 1200].forEach((w) => {
    if (!fs.existsSync(path.join(DEPLOY, 'assets', 'foto', `${s}-${w}.jpg`))) {
      chybejici.push(`${s}-${w}`);
    }
  }));
  zkus(chybejici.length === 0, `všechny varianty fotek existují (chybí: ${chybejici.join(', ') || 'nic'})`);
  zkus(fs.existsSync(path.join(DEPLOY, 'assets', 'foto', 'zamek-skalka-1-2000.jpg')),
    'široká varianta úvodní fotky existuje');
  zkus(Boolean(mista.foto_autor), `uveden autor fotografií (${mista.foto_autor || '—'})`);
  const bezPopisu = odkazovane.length - [
    ...mista.mista.flatMap((m) => (m.fotky || []).filter((f) => f.popis)),
    ...(mista.galerie_obec || []).filter((f) => f.popis),
  ].length;
  zkus(bezPopisu === 0, `každá fotka má popis (bez popisu: ${bezPopisu})`);
}

console.log('\n== Stránka zámku ==');
if (zamek) {
  const roky = [...zamek.matchAll(/<span class="rok">([^<]+)<\/span>/g)].map((x) => x[1]);
  zkus(roky.length >= 18, `časová osa zámku má ≥ 18 položek (je ${roky.length})`);
  ['Temno', 'Koniáš', 'Mladot', 'sv. Jana Nepomuckého', 'Machovc', 'Neratov']
    .forEach((t) => zkus(zamek.includes(t), `stránka zmiňuje „${t}“`));
  zkus(/<table class="tabulka">/.test(zamek), 'obsahuje přehled držitelů');
  zkus(zamek.includes('nepřístupný'), 'uvádí, že zámek není přístupný');
  const zdrojeZamek = (zamek.match(/<li><a href="http/g) || []).length;
  zkus(zdrojeZamek >= 8, `uvádí ≥ 8 odkazovaných zdrojů (je ${zdrojeZamek})`);
}

console.log('\n== Kotvy navigace ==');
if (html) {
  const idcka = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]));
  const kotvy = [...html.matchAll(/href="#([^"]+)"/g)].map((x) => x[1]);
  const rozbite = kotvy.filter((k) => k && !idcka.has(k));
  zkus(rozbite.length === 0, `všechny kotvy míří na existující id (rozbité: ${rozbite.join(', ') || 'žádné'})`);

  const idZamku = new Set([...(zamek || '').matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]));
  const mezistrankove = [
    ...[...html.matchAll(/href="zamek-skalka\.html#([^"]+)"/g)].map((x) => x[1]),
    ...[...(zamek || '').matchAll(/href="index\.html#([^"]+)"/g)].map((x) => ({ i: x[1] })),
  ];
  const spatne = mezistrankove
    .filter((k) => (typeof k === 'string' ? !idZamku.has(k) : !idcka.has(k.i)));
  zkus(spatne.length === 0, `odkazy mezi stránkami míří na existující id (${spatne.length} chybných)`);

  // id, na která sahá app.js, musí být v HTML
  const zJs = [...(js || '').matchAll(/\bel\('([^']+)'\)/g)].map((x) => x[1]);
  const chybejici = [...new Set(zJs)].filter((i) => !idcka.has(i));
  zkus(chybejici.length === 0, `id používaná v app.js existují v HTML (chybí: ${chybejici.join(', ') || 'nic'})`);
}

console.log('\n== Styly ==');
if (css && html) {
  const tridyHtml = new Set([...html.matchAll(/class="([^"]+)"/g)]
    .flatMap((x) => x[1].split(/\s+/)).filter(Boolean));
  const klicove = ['hlavicka', 'hero', 'sekce', 'mapa-mrizka', 'dlazdice', 'detail', 'osa'];
  zkus(klicove.every((t) => tridyHtml.has(t)), 'klíčové třídy jsou v HTML');
  zkus(klicove.every((t) => css.includes(`.${t}`)), 'klíčové třídy mají styl v CSS');
  zkus(!/--[a-z-]+:\s*#[0-9a-f]*[g-z]/i.test(css), 'v CSS nejsou neplatné hodnoty barev');
}

console.log(`\n${chyb === 0 ? 'OK — všechny kontroly prošly.' : `SELHALO — ${chyb} chyb.`}\n`);
process.exit(chyb === 0 ? 0 : 1);
