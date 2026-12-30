"""Response contracts for the isolated 20-tool study."""
import json
import math
import re

# Key, JSON type, data basis. Keep these descriptions in sync with the guide.
FIELDS = {
    'search_facilities': ('facilities', 'array', 'Atlas facility projection'),
    'get_metro_intelligence': ('assumptions', 'object', 'Published metro screening inputs'),
    'compare_hardware_racks': ('systems', 'array', 'Rack source sheets'),
    'get_moratorium_status': ('records', 'array', 'Policy references and review dates'),
    'simulate_rack_physics': ('it_kw', 'number', 'Rack inputs and classroom power model'),
    'get_live_grid_pulse': ('as_of_utc', 'string', 'Dated regional demand snapshot'),
    'get_utility_large_load_tariff': ('schedule', 'object', 'Unverified tariff exercise'),
    'audit_ordinance_covenants': ('clauses', 'array', 'Illustrative model ordinance'),
    'simulate_fiscal_pilot_roi': ('jurisdiction', 'string', 'Illustrative fiscal worksheet'),
    'lookup_entity_dockets': ('records', 'array', 'Filing references under review'),
    'get_forensic_convergence_dossier': ('effects', 'array', 'Uncalibrated evidence exercise'),
    'get_sentinel_sar_timeline': ('regions', 'array', 'Regional Copernicus archive'),
    'simulate_grid_cascade_ridethrough': ('results', 'object', 'Modeled response at 1 ms intervals'),
    'design_scale_across_fabric': ('results', 'object', 'Optical link worksheet'),
    'evaluate_800v_sst_and_slab': ('results', 'object', 'Conversion and floor load worksheet'),
    'get_live_nerve_hazards': ('streams', 'object', 'Dated public agency observations'),
    'search_infrastructure_jobs': ('rows', 'array', 'Public Careers snapshot'),
    'query_public_forum_evidence': ('topics', 'array', 'Editorial forum reading list'),
    'search_hardware_skus_and_prices': ('items', 'array', 'Parts catalog and dated seller offers'),
    'validate_and_price_bom': ('sha256', 'string', 'Parts catalog, compatibility rules and priced lines'),
}
TYPES = {'array': list, 'object': dict, 'string': str, 'number': (int, float)}
FORBIDDEN = re.compile(r'\b(?:peeringdb|pdb|nets|ix)\b', re.I)


def prepare(tools):
    if len(tools) != len(FIELDS) or {t['name'] for t in tools} != FIELDS.keys():
        raise ValueError('Incomplete study registry')
    for item in tools:
        key, kind, basis = FIELDS[item['name']]
        item['description'] += ' Preview only. ' + basis + '.'
        item['outputSchema'] = dict(type='object', required=[key, 'provenance'], properties={
            key: {'type': kind},
            'provenance': {'type': 'object', 'required': ['basis', 'preview'], 'additionalProperties': False,
                           'properties': {'basis': {'const': basis}, 'preview': {'const': True}}},
        })


def inspect(value):
    if isinstance(value, dict):
        for key, nested in value.items():
            inspect(key)
            inspect(nested)
    elif isinstance(value, (tuple, list)):
        for item in value:
            inspect(item)
    elif isinstance(value, str):
        if FORBIDDEN.search(value):
            raise LookupError()
    elif isinstance(value, float) and not math.isfinite(value):
        raise LookupError()


def project(name, result):
    key, kind, basis = FIELDS[name]
    if not isinstance(result, dict) or isinstance(result.get(key), bool) or not isinstance(result.get(key), TYPES[kind]):
        raise LookupError()
    inspect(result)
    return json.loads(json.dumps(dict(result, provenance=dict(basis=basis, preview=True)), allow_nan=False))
