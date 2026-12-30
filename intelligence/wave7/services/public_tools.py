"""Four read-only extensions. Every result names its source and limitations."""
from . import legal_math as m
import os

NAMES=['get_utility_large_load_tariff','audit_ordinance_covenants',
       'simulate_fiscal_pilot_roi','lookup_entity_dockets']
FISCAL=['MODEL'] if os.getenv('ODC_PUBLIC_LESSONS') else ['VA','TX','ME','AZ','IN','OH']

def tools(spec,string,enum):
    size=dict(type='number',minimum=.01,maximum=100000)
    amount=dict(type='number',minimum=0,maximum=1e7)
    posture=enum('balanced','protective','expedited')
    choices={str(i):posture for i in range(1,11)}
    return [
        spec(NAMES[0],'Inspect a utility schedule and its scenario thresholds. Use the utility slug or exact name.',
             dict(utility_or_iso=string(110),it_mw=size,pue=dict(type='number',minimum=1,maximum=5)),['utility_or_iso','it_mw']),
        spec(NAMES[1],'Compare proposed development conditions against a balanced example.',
             dict(posture_or_pillar_map=dict(anyOf=[posture,dict(type='object',properties=choices,
               required=list(choices),additionalProperties=False)]),it_mw=size),['posture_or_pillar_map']),
        spec(NAMES[2],'Compare modeled county receipts. Both local rates default to an illustrative one percent.',
             dict(state=enum(*FISCAL),shell_musd=amount,silicon_musd=amount,refresh_years=dict(type='integer',minimum=3,maximum=5),
               abatement_pct=dict(type='number',minimum=0,maximum=100)),
             ['state','shell_musd','silicon_musd','refresh_years','abatement_pct']),
        spec(NAMES[3],'Find docket references by project, party, jurisdiction or filing identifier.',
             dict(query=string(96),confirmed_only=dict(type='boolean')),['query'])
    ]

def execute(name,args):
    from ..routers.wave7_legal import database,preview,catalog
    from ..routers.public_records import filing_rows
    if not preview():raise LookupError()
    common=dict(study=preview(),notice=m.NOTICE)
    if name==NAMES[0]:
        needle=args['utility_or_iso'].casefold()
        matched=[r for r in catalog().values() if needle in
                 (r['slug'].casefold(),r['utility'].casefold(),r['jurisdiction'].casefold())]
        if len(matched)!=1:raise LookupError()
        ref=matched[0]
        v=m.simulate_tariff_exposure(ref,args['it_mw'],pue=args.get('pue',1.25))
        return dict(**common,source_url=ref['source_url'],schedule=ref,
            meter_mw=v['meter_mw'],meter_mva=v['meter_mva'],meets_size=v['meets_size'],
            scope='Default power factor 0.95. A size threshold does not establish which tariff applies.')
    if name==NAMES[1]:
        with database() as db:
            value=m.evaluate_ordinance_covenants(db=db,study=preview(),**args)
            return dict(value,study=preview())
    if name==NAMES[2]:
        with database() as db:
            regime=m.load_row(db,'statutory_regimes','policy-US-'+('FED' if args['state']=='MODEL' else args['state']),study=preview())
        value=m.simulate_fiscal_pilot(source_url=regime['source_url'],**args)
        return dict(value,study=preview(),assumptions='Both rates 1%, no sales tax, no local outlay. The citation provides context only.')
    if name!=NAMES[3]:raise ValueError('Unknown study')
    needle=args['query'].casefold()
    found=[r for r in filing_rows() if
       (not args.get('confirmed_only') or r['confidence_tier']=='confirmed_filing')
       and any(needle in (r[k] or '').casefold() for k in
           ('jurisdiction','docket_id','county','project','applicant','parent_operator'))]
    if not found:raise LookupError()
    return dict(**common,source_url=found[0]['source_url'],records=found,
        scope='A confirmed filing alone does not establish project ownership.')
