"""Render the public manufacturing atlas from the reviewed offline registers."""
import json
import math
import re
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
PAGE = "manufacturing.html"
COUNTRIES = dict(
    AE="United Arab Emirates", AU="Australia", BE="Belgium", BG="Bulgaria",
    BR="Brazil", CA="Canada", CH="Switzerland", CN="China", CO="Colombia",
    CR="Costa Rica", CZ="Czechia", DE="Germany", ES="Spain", FI="Finland",
    FR="France", GB="United Kingdom", HU="Hungary", IE="Ireland", IN="India",
    IT="Italy", KR="South Korea", MX="Mexico", MY="Malaysia", NO="Norway",
    PL="Poland", RO="Romania", SE="Sweden", SK="Slovakia", TH="Thailand",
    US="United States", VN="Vietnam", ZA="South Africa",
)
CATEGORIES = {
    "compute_rack": "Compute & racks", "enclosure_floor": "Enclosures & floors",
    "generation_backup": "Backup generation", "liquid_cooling": "Cooling",
    "metering_acoustics": "Metering & acoustics", "network_optics": "Networks & optics",
    "power_800v_ups": "Power & UPS", "transformer_substation": "Transformers & substations",
    None: "Category unknown",
}
STATUS = {"operating": "Operating", "planned": "Planned",
          "under_construction": "Under construction", None: "Unconfirmed"}
# Only link dossiers present in the published Foundry catalogue.
DOSSIERS = {"caterpillar", "hpe", "lenovo", "schneider-electric", "sel", "supermicro", "vertiv"}
# One published example per matching maker and equipment family. Nothing in the
# register identifies the place of assembly of a specific SKU.
EXAMPLES = {
    ("caterpillar", "generation_backup"): ("caterpillar-c175-20", "C175-20"),
    ("hpe", "compute_rack"): ("dl380", "ProLiant DL380 Gen11"),
    ("lenovo", "compute_rack"): ("neptune", "Neptune Vera Rubin NVL72"),
    ("schneider-electric", "power_800v_ups"): ("schneider-electric-gvpm125kh", "Galaxy VXL power module"),
    ("schneider-electric", "enclosure_floor"): ("schneider-electric-ar9550b2", "NetShelter SX Advanced 42U"),
    ("sel", "transformer_substation"): ("sel-sel-487e", "SEL-487E protection relay"),
    ("supermicro", "compute_rack"): ("dlc2", "DLC-2 · HGX B300"),
    ("vertiv", "liquid_cooling"): ("vertiv-xdu-1350", "Liebert XDU 1350"),
}
# ABB discloses one product family collectively for five expansion sites.
GROUPED = {"abb-przasnysz", "abb-rakovski", "abb-ratingen", "abb-skien", "abb-vaasa"}


def url(value):
    parts = urlsplit(value)
    if parts.scheme != "https" or not parts.hostname or parts.username or parts.password:
        raise ValueError("Expected a public HTTPS source")
    return value


def projection(seed, geo):
    points = geo["points"]
    plants = seed["plants"]
    if len(points) != len(plants) or set(points) != {p["plant_id"] for p in plants}:
        raise ValueError("Check manufacturing location coverage")
    rows = []
    for p in plants:
        key = p["plant_id"]
        pt = points[key]
        if (pt["precision"] not in {"city", "region", "country"}
                or not all(math.isfinite(pt[k]) and abs(pt[k]) <= limit
                           for k, limit in (("lat", 90), ("lon", 180)))):
            raise ValueError("Invalid map point for " + key)
        basis = "group" if key in GROUPED else p["category_basis"]
        rows.append(dict(
            id=key, maker=p["manufacturer"], name=p["facility_name"],
            location=p["city"] or p["place_as_stated"] or p["region"] or COUNTRIES[p["country_iso2"]],
            country=COUNTRIES[p["country_iso2"]], cc=p["country_iso2"],
            family=CATEGORIES[p["category_slug"]], basis=basis,
            category=p["category_slug"] if basis == "plant" else None,
            example=EXAMPLES.get((p["vendor_id"], p["category_slug"])) if basis == "plant" else None,
            product=p["product_text"] if basis == "plant" else None,
            status=p["operating_status"] or "unknown", phase=STATUS[p["operating_status"]],
            date=p["status_as_of"], checked=p["verified_on"], source=url(p["source_url"]),
            kind=p["source_type"].replace("_", " ").capitalize(),
            vendor=p["vendor_id"] if p["vendor_id"] in DOSSIERS else None,
            lat=pt["lat"], lon=pt["lon"], precision=pt["precision"],
            center=pt["label"], georef=url(pt["source"]),
        ))
    return rows


def script_data(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False).replace("<", "\\u003c")


def render():
    import conduit
    geo = json.loads((HERE / "locations.json").read_bytes())
    seed = json.loads((HERE / "seed_manufacturing_plants.json").read_bytes())
    rows = projection(seed, geo)
    land = json.loads((HERE.parent / "wave3/wave3/land.json").read_bytes())
    credits = " · ".join(f'<a href="{escape(url(c["url"]))}">{escape(c["name"])}</a>' for c in geo["credits"])
    records = []
    for row in rows:
        item = row["product"] or {"company": "Manufacturer category only", "group": "Multi-plant category only",
                                  None: "Product unspecified"}.get(row["basis"], "Product unspecified")
        record = (row["maker"], row["name"], row["location"], row["country"], item,
                  row["phase"] + (" · " + row["date"] if row["date"] else ""))
        records.append("<tr>" + "".join(f"<td>{escape(s)}</td>" for s in record)
                       + f'<td><a href="{escape(row["source"])}">Source</a></td></tr>')
    path = "/" + PAGE
    values = dict(HEAD=conduit.head(path), BAR=conduit.bar(path), CANONICAL=conduit.ORIGIN + path,
                  CARD=conduit.CARD, DATA=script_data({"plants": rows, "land": land}),
                  TABLE="".join(records), CREDITS=credits, COUNT=str(len(rows)),
                  MAKERS=str(len({r["maker"] for r in rows})), COUNTRIES=str(len({r["cc"] for r in rows})),
                  DOCUMENTED=str(sum(bool(r["product"]) for r in rows)),
                  CHECKED=escape(seed["as_of_utc"][:10]))
    markup = (HERE / "atlas.html").read_text(encoding="utf-8")
    return re.sub(r"@@([A-Z]+)@@", lambda m: values[m[1]], markup).encode("utf-8")
