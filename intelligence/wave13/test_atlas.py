"""Exercise the published manufacturing page offline, including its no-script register."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

import pytest


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PLANTS = json.loads((HERE / "seed_manufacturing_plants.json").read_bytes())["plants"]
GEO = json.loads((HERE / "locations.json").read_bytes())
CANONICAL = "https://odcmatrix.com/manufacturing.html"
# Verified against the published dossier titles. A seed vendor ID alone is insufficient.
VENDORS = {
    "Caterpillar": "caterpillar", "Hewlett Packard Enterprise": "hpe",
    "Lenovo": "lenovo", "Schneider Electric": "schneider-electric",
    "SEL": "sel", "Supermicro": "supermicro", "Vertiv": "vertiv",
}


@pytest.fixture(scope="module")
def atlas():
    with pytest.MonkeyPatch.context() as patch:
        patch.syspath_prepend(str(HERE.parent))
        from wave13 import atlas
        yield atlas


@pytest.fixture(scope="module")
def markup(atlas):
    return atlas.render().decode("utf-8")


@pytest.fixture(scope="module")
def records(markup):
    data, = re.findall(r'<script type="application/json" id="cv-data">(.*?)</script>', markup, re.S)
    payload = json.loads(data)
    assert payload["land"]
    table, = re.findall(r"<noscript>.*?(<table>.*?</table>)", markup, re.S)
    fallback = ElementTree.fromstring(table).findall("tbody/tr")
    assert len(PLANTS) == len(payload["plants"]) == len(fallback)
    return list(zip(PLANTS, payload["plants"], fallback))


def test_atlas_is_complete_and_discoverable(markup):
    assert not re.search(r"@@\w+@@", markup)
    assert f'<link rel="canonical" href="{CANONICAL}">' in markup
    assert f'<meta property="og:url" content="{CANONICAL}">' in markup
    assert '<a href="/manufacturing.html" aria-current="page"' in markup
    assert markup.count('<h1>') == 1 and 'Tenshi Systems' in markup
    for name in ("directory.html", "methodology.html", "tech/vendors", "tech/hardware", "tools/bom-studio"):
        assert f'href="/{name}"' in markup
    for credit in GEO["credits"]:
        assert f'href="{credit["url"]}"' in markup
    for asset in ("css/odc-convoy.css", "js/odc-convoy-globe.js", "js/odc-convoy.js"):
        assert f'"/static/{asset}' in markup
        path = ROOT / "static" / asset
        assert path.is_file() and path.stat().st_size > 0


def test_controls_and_labels_point_to_existing_elements(markup):
    ids = re.findall(r'\sid="(cv-[\w-]+)"', markup)
    assert len(ids) == len(set(ids))
    targets = re.findall(r'\s(?:for|aria-controls|aria-labelledby|href)="#?(cv-[\w-]+)"', markup)
    script = (ROOT / "static/js/odc-convoy.js").read_text(encoding="utf-8")
    targets.extend("cv-" + key for key in re.findall(r"\$\('([\w-]+)'\)", script))
    assert set(targets) <= set(ids)


def test_status_date_never_inherits_source_check_date(records):
    phases = {None: "Unconfirmed", "planned": "Planned", "operating": "Operating",
              "under_construction": "Under construction"}
    for plant, row, fallback in records:
        status = plant["operating_status"]
        assert row["status"] == (status or "unknown")
        assert row["phase"] == phases[status]
        assert row["date"] == plant["status_as_of"]
        assert row["checked"] == plant["verified_on"]
        assert fallback[5].text == phases[status] + (" · " + row["date"] if row["date"] else "")


def test_only_plant_evidence_names_a_product(records):
    for plant, row, fallback in records:
        basis = plant["category_basis"]
        if "five plants together" in (plant["status_note"] or ""):
            assert row["basis"] == "group" and row["product"] is None
            assert fallback[4].text == "Multi-plant category only"
            continue
        assert row["basis"] == basis
        if basis == "plant":
            assert row["product"] == fallback[4].text == plant["product_text"]
        else:
            assert row["product"] is None
            assert fallback[4].text == ("Manufacturer category only" if basis == "company" else "Product unspecified")


def test_each_source_stays_with_its_plant_and_dossier(records):
    for plant, row, fallback in records:
        assert row["id"] == plant["plant_id"]
        assert row["maker"] == fallback[0].text == plant["manufacturer"]
        assert row["name"] == fallback[1].text == plant["facility_name"]
        assert row["location"] == fallback[2].text == (plant["city"] or plant["place_as_stated"])
        assert row["source"] == fallback[6].find("a").get("href") == plant["source_url"]
        assert row["vendor"] == VENDORS.get(row["maker"])
        point = GEO["points"][row["id"]]
        assert row["georef"] == point["source"]
        assert row["center"] == point["label"]
        assert all(row[k] == point[k] for k in ("lat", "lon", "precision"))
        for href in (row["georef"], row["source"]):
            parts = urlsplit(href)
            assert parts.scheme == "https" and parts.hostname and "." in parts.hostname
            assert not parts.username and not parts.password and not re.search(r"\s", href)
    assert {row["vendor"] for _, row, _ in records if row["vendor"]} == set(VENDORS.values())


def test_circuit_directory_uses_exact_public_maker_and_plant_ids(records):
    source = (ROOT / "static/circuit/foundry.js").read_text(encoding="utf-8")
    manifest, = re.findall(r"const locations = (\{.*?\});", source, re.S)
    directory = json.loads(manifest)
    assert set(directory) == set(VENDORS.values())
    for vendor, entries in directory.items():
        points = {row["id"]: row for _, row, _ in records if row["vendor"] == vendor}
        assert len(points) == len(entries)
        assert {vendor + "-" + slug for slug, _ in entries} == set(points)
        for slug, text in entries:
            point = points[vendor + "-" + slug]
            assert text.startswith(point["location"]) and text.endswith(" · " + point["cc"])


def test_product_examples_require_a_maker_and_plant_category(records, atlas):
    seen = set()
    for plant, row, _ in records:
        category = plant["category_slug"] if row["basis"] == "plant" else None
        assert row["category"] == category
        key = (row["vendor"], category)
        if row["example"]:
            sku, text = row["example"]
            assert key in atlas.EXAMPLES and category and row["vendor"] and row["product"]
            assert (sku, text) == atlas.EXAMPLES[key] and re.fullmatch("[a-z0-9-]+", sku)
            seen.add(key)
        else:
            assert key not in atlas.EXAMPLES
    assert seen == set(atlas.EXAMPLES)


def test_malformed_source_coverage_and_coordinates_rejected(atlas):
    plant = PLANTS[0]
    key = plant["plant_id"]
    for href in ("http://example.org/", "/relative", "https://user:pass@example.org/"):
        with pytest.raises(ValueError):
            atlas.url(href)
    with pytest.raises(ValueError):
        atlas.projection({"plants": [plant]}, {"points": {}})
    for change in ({"lat": 91}, {"lon": -181}, {"lat": float("nan")}, {"precision": "factory"}):
        with pytest.raises(ValueError):
            atlas.projection({"plants": [plant]}, {"points": {key: GEO["points"][key] | change}})


def test_embedded_json_cannot_close_its_script_element(atlas):
    label = "R&D </script><b>Łódź</b>"
    encoded = atlas.script_data(label)
    assert "<" not in encoded
    assert json.loads(encoded) == label
