"""Stahne budovy a vybrane objekty z OpenStreetMap pres Overpass API do input/."""
import json
import pathlib
import urllib.request

ENDPOINTS = [
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]
OUT = pathlib.Path("input/osm_raw.json")

# Bbox s rezervou kolem katastru Podbrezi (Podbrezi, Skalka, Chabory, Lhota Netreba).
# Prvky ze sousednich obci odfiltruje build_geodata.py podle hranice katastru.
BBOX = "50.2500,16.1820,50.2800,16.2500"

QUERY = f"""
[out:json][timeout:180];
(
  way["building"]({BBOX});
  node["addr:housenumber"]({BBOX});
  way["waterway"]({BBOX});
  node["historic"]({BBOX});
  node["amenity"]({BBOX});
  node["tourism"]({BBOX});
  node["natural"~"tree|spring"]({BBOX});
  way["historic"]({BBOX});
  way["landuse"="cemetery"]({BBOX});
  way["leisure"="nature_reserve"]({BBOX});
  way["boundary"="protected_area"]({BBOX});
  way["highway"~"^(primary|secondary|tertiary|unclassified|residential|living_street|service|track|path|footway)$"]({BBOX});
  relation["boundary"="administrative"]["admin_level"="8"]["name"="Podbřezí"];
);
out geom;
"""


def main():
    data = urllib.parse.urlencode({"data": QUERY}).encode()
    last = None
    for url in ENDPOINTS:
        req = urllib.request.Request(url, data=data, headers={"User-Agent": "podbrezi-web/1.0"})
        try:
            with urllib.request.urlopen(req, timeout=200) as resp:
                payload = json.load(resp)
            break
        except Exception as exc:
            print(f"selhalo {url}: {exc}")
            last = exc
    else:
        raise SystemExit(f"vsechny endpointy selhaly: {last}")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    print(f"elements: {len(payload['elements'])} -> {OUT}")


if __name__ == "__main__":
    main()
