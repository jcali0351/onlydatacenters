"""Build the forum link index from public source files, without any database access.

Run this file from a source checkout and ship the JSON with the forum service.
The released catalog is distinct from Wave 11 candidates awaiting promotion.
"""
import json
from pathlib import Path
import re
import sys

FORUM = Path(__file__).resolve().parent
INTELLIGENCE = FORUM.parent
sys.path.insert(0, str(INTELLIGENCE))
from wave8.scripts.seed_hardware import catalog

OUTPUT = FORUM / 'services/public_entities.json'


def build():
    systems = json.loads((INTELLIGENCE / 'wave3/wave3/seed.json').read_bytes())['systems']
    fields = (0, 1, 2, 4, 5, 6, 7, 11, 12)
    hardware = catalog([tuple(row[i] for i in fields) for row in systems])
    result = {'sku': {}, 'facility': {}}
    for row in hardware:
        result['sku'][row['sku_id']] = row['sku_name']
    points = json.loads((INTELLIGENCE.parent / 'data/site/points.json').read_bytes())
    ident = points['cols'].index('id')
    name = points['cols'].index('name')
    for row in points['rows']:
        key = row[ident]
        # Use the same expanded public name as the Atlas projection.
        result['facility'][key] = 'MSK Internet Exchange' if key == 'n8087158048' else row[name]
    for rows in result.values():
        for key, label in rows.items():
            if not re.fullmatch('[a-z0-9][a-z0-9-]{0,99}', key) or not label.strip():
                raise ValueError('Unexpected public entity key or label')
    return result


if __name__ == '__main__':
    records = build()
    OUTPUT.write_text(json.dumps(records, indent=2, sort_keys=True, ensure_ascii=False)+'\n',
                      encoding='utf8', newline='\n')
    print({k:len(v) for k,v in records.items()})
