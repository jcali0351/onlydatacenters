"""Public readings and hypothetical calculations only. No member writes."""
import os
from datetime import datetime,timezone
from . import labs

NAMES=['get_forensic_convergence_dossier','get_sentinel_sar_timeline','simulate_grid_cascade_ridethrough',
       'design_scale_across_fabric','evaluate_800v_sst_and_slab','get_live_nerve_hazards',
       'search_infrastructure_jobs','query_public_forum_evidence']
KEYS=['grid-cascade','scale-across','800v-sst']
def tools(spec,string,enum):
    def lab(i,title):
        return spec(NAMES[i],title+' Classroom model. Check the worksheet assumptions before use.',{
            name:dict(type='number',minimum=lo,maximum=hi,default=start,description=label+' · step '+str(step))
            for name,(label,start,lo,hi,step) in labs.FIELDS[KEYS[i-2]].items()})
    return [
        spec(NAMES[0],'Explore one hypothetical evidence signal. No facility-specific finding.',
            dict(channel=dict(type='integer',minimum=1,maximum=12),days=dict(type='integer',minimum=0,maximum=3650),
                 prior=dict(type='number',minimum=.001,maximum=.999))),
        spec(NAMES[1],'Read the available regional Copernicus pass archive, including dates and primary links.',dict(region=string(48))),
        lab(2,'Estimate load transfers after a short dip.'),lab(3,'Estimate latency and optical margins.'),
        lab(4,'Estimate conversion losses and thermal buffer time.'),
        spec(NAMES[5],'Read USGS and NOAA public snapshots with source times. No emergency warnings.',{}),
        spec(NAMES[6],'Search current employer openings. A missing pay range is unknown.',
            dict(query=string(80),paid=dict(type='boolean'),page=dict(type='integer',minimum=0,maximum=700))),
        spec(NAMES[7],'Search editorial questions and public references. Member messages are excluded.',
            dict(query=string(96),channel=enum('field-intel','grid-silicon','law-civic','careers-trades')))]

def execute(name,args):
    i=NAMES.index(name)
    if i==0:
        from ..scripts.forensic_bayesian_fuser import model
        signals=[None]*12
        signals[args.get('channel',3)-1]=args.get('days',30)
        return dict(hypothetical=True,method='/forensics/correlate',
                    **model(dict(signals=signals,claim=.5,prior=args.get('prior',.15))))
    if i==1:
        from ..routers.observations import catalog
        data=catalog()
        rows=[r for r in data['regions'] if args.get('region','').casefold() in r['name'].casefold()]
        if not rows:raise LookupError()
        return dict(updated=data['updated'],regions=rows)
    if 2<=i<=4:
        key=KEYS[i-2]
        values={**labs.defaults(key),**args}
        result=labs.solve(key,values)
        result.pop('samples',None)
        data=dict(hypothetical=True,worksheet='/sim/'+key,inputs=values,results=result)
        if key=='grid-cascade':
            data.update(modeled=True,step_ms=1,reference=labs.GRID_REFERENCE)
        return data
    if i==5:
        from ..routers.observatory import observation
        return observation()
    if i==6:
        from ..scripts.index_openings import search_snapshot
        path=os.getenv('ODC_PUBLIC_OPENINGS','/var/lib/odc-jobs/openings.json')
        return search_snapshot(path,datetime.now(timezone.utc),args.get('query',''),
                               paid=args.get('paid',False),page=args.get('page',0))
    # Only the editorial source list, with no reader or account lookup.
    from forum.routers.wave8_forum import THREADS, KEYS as columns
    topics=[]
    for row in THREADS:
        topic=dict(zip(columns,row,strict=True))
        if args.get('channel') and args['channel']!=topic['channel']:continue
        if args.get('query','').casefold() in ' '.join(row[2:5]).casefold():
            topics.append({k:topic[k] for k in ('slug','channel','anchor','question','source','url')})
    return dict(topics=topics,scope='Editorial reading list')
