"""Attach only reviewed public facility keys to a versioned Atlas build, before publication."""
from contextlib import closing
from pathlib import Path
import argparse
import json
import re
import sqlite3


def with_ids(db, data):
    ids = {}
    for node, facility, name, town, cc in db.execute(
            "SELECT k.node_id, k.facility_id, f.name, f.town, f.cc "
            "FROM twin_located k JOIN facilities f ON f.id=k.facility_id"):
        if not re.fullmatch(r"[A-Za-z0-9_.-]{1,100}", facility):
            raise ValueError("Invalid public facility key")
        if data["places"].get(str(node), data["places"].get(node)) != [name, town, cc]:
            raise ValueError("Atlas built from a different public projection")
        ids[str(node)] = facility
    if len(ids) != len(data["places"]) or len(set(ids.values())) != len(ids):
        raise ValueError("Incomplete facility mapping")
    places = dict(data["places"])
    for node, key in ids.items():
        if key == "n8087158048":
            node = node if node in places else int(node)
            if places[node][0].startswith('MSK-'):
                places[node] = ["MSK Internet Exchange", *places[node][1:]]
    return dict(data, places=places, facility_ids=ids)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("db", type=Path)
    parser.add_argument("catalog", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.output.exists():
        parser.error("Supply a new output path in the staging release")
    with closing(sqlite3.connect(args.db.resolve(strict=True).as_uri() + "?mode=ro", uri=True)) as conn:
        result = with_ids(conn, json.loads(args.catalog.read_bytes()))
    args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(len(result["facility_ids"]), "validated facility keys")
