"""Prevede input/osm_raw.json na kompaktni GeoJSON vrstvy pro web (deploy/data/).

Vse orizne hranici katastru obce Podbrezi a k budovam priradi cisla popisna
z adresnich bodu (v CR jsou adresy v OSM mapovany jako samostatne uzly).
"""
import json
import pathlib
from collections import Counter

RAW = pathlib.Path("input/osm_raw.json")
OUTDIR = pathlib.Path("deploy/data")
PREC = 6
CASTI = {"Podbřezí", "Chábory", "Lhota Netřeba"}


def ring(el):
    return [[round(p["lon"], PREC), round(p["lat"], PREC)] for p in el.get("geometry") or []]


def boundary_rings(els):
    """Slozi vnejsi prstence hranice obce z clenu administrativni relace."""
    rel = next((x for x in els if x["type"] == "relation"
                and (x.get("tags") or {}).get("name") == "Podbřezí"), None)
    if rel is None:
        raise SystemExit("hranice obce nenalezena v OSM datech")
    segs = [[(p["lon"], p["lat"]) for p in m["geometry"]]
            for m in rel["members"] if m.get("role") in ("outer", "") and m.get("geometry")]
    rings, cur = [], segs.pop(0)
    while segs:
        for i, s in enumerate(segs):
            if s[0] == cur[-1]:
                cur += s[1:]
                segs.pop(i)
                break
            if s[-1] == cur[-1]:
                cur += s[::-1][1:]
                segs.pop(i)
                break
        else:
            rings.append(cur)
            cur = segs.pop(0)
    rings.append(cur)
    return rings


def inside(rings, lon, lat):
    """Ray casting pres vsechny prstence hranice."""
    for r in rings:
        hit = False
        for i in range(len(r) - 1):
            x1, y1 = r[i]
            x2, y2 = r[i + 1]
            if (y1 > lat) != (y2 > lat) and lon < x1 + (lat - y1) / (y2 - y1) * (x2 - x1):
                hit = not hit
        if hit:
            return True
    return False


def centroid(coords):
    return (sum(c[0] for c in coords) / len(coords), sum(c[1] for c in coords) / len(coords))


def main():
    els = json.loads(RAW.read_text(encoding="utf-8"))["elements"]
    rings = boundary_rings(els)
    stats = Counter()

    # Adresy filtrujeme podle nazvu casti obce (RUIAN), ne podle polygonu:
    # v Chaborich vede administrativni hranice v OSM ~17 m od radky adresnich bodu.
    adresy = []
    for el in els:
        t = el.get("tags") or {}
        if el["type"] == "node" and t.get("addr:housenumber") and t.get("addr:place") in CASTI:
            adresy.append({"lon": el["lon"], "lat": el["lat"],
                           "cp": t["addr:housenumber"], "cast": t["addr:place"]})

    buildings, waterways, roads, areas = [], [], [], []
    for el in els:
        t = el.get("tags") or {}
        if el["type"] != "way":
            continue
        g = ring(el)
        if len(g) < 2:
            continue
        cx, cy = centroid(g)
        v_katastru = inside(rings, cx, cy)

        if "building" in t:
            if len(g) < 4:
                continue
            props = {}
            # priradi adresni bod lezici uvnitr pudorysu budovy
            for a in adresy:
                if inside([[(p[0], p[1]) for p in g]], a["lon"], a["lat"]):
                    props["cp"] = a["cp"]
                    props["cast"] = a["cast"]
                    a["prirazeno"] = True
                    break
            if not v_katastru and "cp" not in props:
                stats["mimo_katastr"] += 1
                continue
            if t.get("name"):
                props["name"] = t["name"]
            for k in ("building", "amenity", "tourism", "historic", "religion"):
                if t.get(k) and t[k] != "yes":
                    props[k] = t[k]
            buildings.append({"type": "Feature", "properties": props,
                              "geometry": {"type": "Polygon", "coordinates": [g]}})
            stats["budovy"] += 1
        elif not v_katastru:
            stats["mimo_katastr"] += 1
        elif t.get("waterway") in ("river", "stream"):
            waterways.append({"type": "Feature",
                              "properties": {"name": t.get("name", ""), "typ": t["waterway"]},
                              "geometry": {"type": "LineString", "coordinates": g}})
            stats["vodni_toky"] += 1
        elif t.get("highway"):
            roads.append({"type": "Feature",
                          "properties": {"h": t["highway"], "name": t.get("name", "")},
                          "geometry": {"type": "LineString", "coordinates": g}})
            stats["cesty"] += 1
        elif t.get("landuse") == "cemetery" or t.get("leisure") == "nature_reserve" \
                or t.get("boundary") == "protected_area":
            if len(g) < 4:
                continue
            areas.append({"type": "Feature",
                          "properties": {"name": t.get("name", ""),
                                         "typ": t.get("landuse") or t.get("leisure") or "chranene"},
                          "geometry": {"type": "Polygon", "coordinates": [g]}})
            stats["plochy"] += 1

    # adresni body bez budovy (napr. zamerene jen bodove) zustanou jako samostatna vrstva
    volne = [{"type": "Feature",
              "properties": {"cp": a["cp"], "cast": a["cast"]},
              "geometry": {"type": "Point",
                           "coordinates": [round(a["lon"], PREC), round(a["lat"], PREC)]}}
             for a in adresy if not a.get("prirazeno")]

    hranice = {"type": "Feature", "properties": {"name": "Podbřezí"},
               "geometry": {"type": "Polygon",
                            "coordinates": [[[round(x, PREC), round(y, PREC)] for x, y in r]
                                            for r in rings]}}

    OUTDIR.mkdir(parents=True, exist_ok=True)
    layers = {"budovy": buildings, "vodni_toky": waterways, "cesty": roads,
              "plochy": areas, "adresy": volne}
    for name, feats in layers.items():
        path = OUTDIR / f"{name}.geojson"
        path.write_text(json.dumps({"type": "FeatureCollection", "features": feats},
                                   ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{path}: {len(feats)} prvku, {path.stat().st_size // 1024} kB")
    (OUTDIR / "hranice.geojson").write_text(
        json.dumps(hranice, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    s_cp = sum(1 for b in buildings if "cp" in b["properties"])
    print(f"budov s cislem popisnym: {s_cp}/{len(buildings)}, volnych adresnich bodu: {len(volne)}")
    print(f"adres celkem v katastru: {len(adresy)}")
    print(dict(stats))


if __name__ == "__main__":
    main()
