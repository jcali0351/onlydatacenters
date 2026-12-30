"""Build a public, numeric-only historical projection. Never copy site metadata."""
from pathlib import Path
from datetime import datetime,timezone
import argparse,json,sys
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from wave4.connectors.eia930_grid import readings,REGIONS

def materialize(history,forecast,projects,capacity,grid,out):
    now=datetime.now(timezone.utc)
    obs=readings(history,forecast,now)
    series=[]
    for code in REGIONS:
        subset=[r for r in obs if r['region_code']==code][-24:]
        if len(subset)!=24:
            raise ValueError(code)
        series+=subset
    by_name={p['name']:p for p in projects}
    annual=[]
    for fid,meta in capacity['sites'].items():
        site=by_name[meta['name']]
        dates=sorted(site['timeline'],key=lambda item:item['date'])
        for year in range(2022,2031):
            known=[d for d in dates if d['date']<=str(year)+'-12-31' and not d['projected']]
            if not known:
                continue
            online=(known[-1]['power_mw'] or 0) if year<2026 else meta['operating_mw']
            # Future milestones are proposals. Only an observed increase can enter the operating total.
            projected=[d for d in dates if d['projected'] and d['date']<=str(year)+'-12-31']
            base=meta['buildout_mw'] if year>=2026 and 'construction' in meta['status'].lower() else online
            proposed=max([0]+[d['power_mw'] or 0 for d in projected])
            building=max(0,base-online)
            queue=max(0,proposed-online-building)
            if online+building+queue:
                annual.append([fid,year,online,building,queue,'https://odcmatrix.com'+meta['path']])
    rates={k:[d['price']['industrial']/100,d['price']['this']] for k,d in grid['us_states'].items()
           if d.get('price',{}).get('industrial') is not None}
    out.mkdir(exist_ok=True)
    for name,values in [('eia',series),('annual',annual),('rates',rates)]:
        (out/(name+'.json')).write_text(json.dumps(values,separators=(',',':'))+'\n',encoding='utf8')
    print(len(series),'hourly records',len(annual),'site-years',len(rates),'rates')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for name in ('region_data','fuel_data','epoch_dc','capacity','grid'):
        parser.add_argument(name,type=Path)
    a=parser.parse_args()
    materialize(*(json.loads(path.read_bytes()) for path in vars(a).values()),root/'data')
