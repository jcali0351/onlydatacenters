"""Offline checks for geographic context on the manufacturing map."""
import json
import re
from pathlib import Path


BASE = Path(__file__).resolve().parent
DATA = json.loads((BASE / "locations.json").read_text(encoding="utf-8"))
POINTS = DATA["points"]
PLANTS = json.loads((BASE / "seed_manufacturing_plants.json").read_text(encoding="utf-8"))["plants"]


def test_each_plant_has_exactly_one_place_reference():
    assert len(POINTS) == len(PLANTS)
    assert set(POINTS) == {p["plant_id"] for p in PLANTS}
    assert {c["url"] for c in DATA["credits"]} >= {
        "https://www.geonames.org/",
        "https://creativecommons.org/licenses/by/4.0/",
    }
    for key, p in POINTS.items():
        assert -90 <= p["lat"] <= 90 and -180 <= p["lon"] <= 180, key
        assert p["label"].strip(), key
        assert p["precision"] in {"city", "region", "country"}, key
        assert re.fullmatch(r"https://www\.geonames\.org/[1-9]\d*/", p["source"]), key


def test_regions_are_never_promoted_to_city_points():
    regions = {p["plant_id"] for p in PLANTS if not p["city"]}
    regions.update({"modine-airedale-rockbridge", "janitza-lahnau", "munters-bowin", "munters-little-island"})
    for key in regions:
        assert POINTS[key]["precision"] == "region", key


def test_same_place_is_not_offset_to_imply_a_specific_factory():
    places = {}
    for plant in PLANTS:
        point = POINTS[plant["plant_id"]]
        key = point["source"]
        places.setdefault(key, (plant["country_iso2"], point))
        assert places[key] == (plant["country_iso2"], point)


def test_ambiguous_towns_resolve_to_the_manufacturers_locality():
    expected = {
        "hitachi-energy-mount-pleasant": 5202286,  # Westmoreland County
        "modine-airedale-rockbridge": 4782531,  # Virginia
        "munters-ronchi": 3169015,  # Ronchi dei Legionari
        "munters-little-island": 2962858,  # Cork, not Waterford
        "vertiv-nove-mesto": 3058477,  # Nové Mesto nad Váhom
        "vertiv-pune": 1274914,  # Chakan
        "cummins-ranjangaon": 1258437,  # Ranjangaon Ganpati
    }
    for key, geoname_id in expected.items():
        assert POINTS[key]["source"] == f"https://www.geonames.org/{geoname_id}/"
