"""Private teaching models. Values are assumptions, not compliance settings."""
import math
from . import wave9_physics as m

# label, default, lower, upper, step. These values are a study worksheet.
GRID={
 'mw':('Transfer case (MW)',4069,100,8000,1),
 'initial':('Initial share (%)',73,10,95,1),
 'minV':('Dip floor (pu)',.62,.05,1,.01),
 'dip':('Dip duration (ms)',170,20,500,1),
 'storage':('Buffer (J per chip)',65,0,1000,1),
 'power':('Chip demand (W)',1500,500,3000,1),
 'inertia':('System inertia (s)',5,2,12,.1),
 'support':('Reactive support (%)',0,0,100,1)}
FIBER={
 'km':('Assumed fiber distance (km)',100,1,3000,1),
 'campuses':('Campuses',2,2,6,1),
 'pairs':('Fiber pairs',12,1,48,1),
 'waves':('Wavelengths per pair',14,1,80,1),
 'gbps':('Line rate (Gb/s)',800,800,1600,800),
 'spans':('Amplified spans',2,1,80,1),
 'alpha':('Loss (dB/km)',.20,.1,.4,.01),
 'sync':('Parameters (billions)',70,1,1500,1),
 'compute':('Step compute (ms)',1000,10,15000,1),
 'buffer':('Per-channel buffer (MB)',512,1,8192,1)}
RACK={
 'kw':('Load at chips (kW)',108,40,650,1),
 'chips':('Chips per rack',72,24,768,1),
 'storage':('Energy per chip (J)',400,0,1200,1),
 'ac':('Assumed AC efficiency (%)',82,70,99,.1),
 'dc':('Assumed DC efficiency (%)',87.4,70,99,.1),
 'mass':('Rack mass (kg)',1815,400,4500,1),
 'width':('Rack width (mm)',600,400,1300,10),
 'depth':('Rack depth (mm)',1200,600,1800,10),
 'thick':('Slab thickness (in)',8,6,12,.25),
 'concrete':('Concrete strength (MPa)',30,20,75,1),
 'inlet':('Initial coolant (°C)',45,15,60,1),
 'water':('Loop volume (L)',20,5,300,1),
 'flow':('Remaining flow (kg/s)',0,0,12,.1),
 'limit':('Junction marker (°C)',95,60,130,1)}
FRONTIER={
 'mw':('IT capacity (MW)',10,1,200,1),
 'wait':('Grid wait (years)',4,0,10,.5),
 'rate':('Discount rate (%)',8,0,25,.5),
 'kwh':('Grid price (¢/kWh)',8,1,50,.1),
 'income':('Annual revenue ($M/MW)',7,1,100,.1),
 'launch':('Launch price ($/kg)',100,0,5000,5),
 'radiator':('Radiator (K)',340,280,450,1),
 'density':('Panel mass (kg/m²)',12,1,50,.5)}
FIELDS={'grid-cascade':GRID,'scale-across':FIBER,'800v-sst':RACK,'frontier-arbitrage':FRONTIER}

def defaults(key):return {k:a[1] for k,a in FIELDS[key].items()}

def validate(key,v):
    if key not in FIELDS or type(v) is not dict or v.keys()!=FIELDS[key].keys():
        raise ValueError('Unknown study inputs')
    for k,(_,_,lo,hi,step) in FIELDS[key].items():
        m.check(v[k],lo=lo,hi=hi)
        delta=(v[k]-lo)/step
        if abs(delta-round(delta))>1e-7:raise ValueError('Invalid increment')
    return {k:int(x) if type(FIELDS[key][k][4]) is int else x for k,x in v.items()}

GRID_REFERENCE = {
    'date': '2026-07-22',
    'scope': 'Northern Virginia',
    'reported_steps_mw': [2970, 1099],
    'reported_approximate_totals_mw': {'PJM': 3800, 'NERC': 3900},
    'sources': {
        'PJM event review': 'https://insidelines.pjm.com/pjm-dominion-review-large-load-transfer-event/',
        'NERC paper, page 13': 'https://www.nerc.com/globalassets/our-work/white-papers/white-paper-large-load-disturbance-performance.pdf#page=13',
        'PJM filing ER27-522': 'https://www.pjm.com/pjmfiles/directory/etariff/FercDockets/9995/20261116-er27-522-000.pdf',
        'NERC project 2026-03': 'https://www.nerc.com/standards/reliability-standards-under-development/2026-03-computational-loads-disturbance-performance',
        'ERCOT NOGRR282': 'https://www.ercot.com/mktrules/issues/NOGRR282',
        'NERC PRC-029-2': 'https://www.nerc.com/standards/reliability-standards/prc/prc-029-2',
    },
}


def cascade(v):
    """Model a dip, two optional transfer intervals, then a simplified reconnect."""
    wait=1000*v['storage']/v['power']
    clear=500+v['dip']
    first=v['mw']*v['initial']/100 if v['minV']<.75 and v['dip']>wait+80 else 0
    # Linear bus sensitivity for the exercise, not a measured impedance.
    reactive=first*1.1*(1-v['support']/100)
    pu=1+(reactive+first*math.tan(math.acos(.95)))/15000
    second=v['mw']-first if pu>1.15 else 0
    intervals=[(500,clear,1-v['minV'],0,0),(clear,clear+180,0,0,reactive),
        (clear+101,clear+3000,0,second,0)]
    if first:intervals.append((500+80+math.ceil(wait),clear+2600,0,first,0))
    data=m.swing(intervals,duration_ms=6000,inertia_s=v['inertia'])
    data.update(first=first,second=second,hold=wait,clear=clear)
    return data

def fiber(v):
    return m.optical(v['km'],pairs=v['pairs'],waves=v['waves'],gbps=v['gbps'],
        campuses=v['campuses'],alpha=v['alpha'],spans=v['spans'],
        compute_ms=v['compute'],sync_params=v['sync']*1e9,fec_us=8,roadm_us=4)

def rack(v):
    ac=m.power_chain(v['kw'],415,0,[v['ac']/100])
    dc=m.power_chain(v['kw'],800,0,[v['dc']/100],v['chips'],v['storage'])
    w,h=v['width']/1000,v['depth']/1000
    load=m.footprint(v['mass'],w,h,4,3,150,v['thick']*25.4-40,v['concrete'])
    heat=m.cooling(chips=v['chips'],watts=v['kw']*1000/v['chips'],
        litres=v['water'],inlet_c=v['inlet'],flow_kg_s=v['flow'],threshold_c=v['limit'],trace=True)
    stages=[dict(path=path,input_kw=v['kw']/eff) for path,eff in [('Sidecar',.851),('Row',.863)]]
    return dict(ac=ac,dc=dc,load=load,heat=heat,stages=stages)

def economics(v):
    mw=v['mw']
    thermal=m.orbital(mw,v['radiator'],kg_m2=v['density'],compute_kg=mw*1000)
    # Include the solar array for this exercise. Excludes additional hardware.
    kg=thermal['compute_and_radiator_kg']+thermal['solar_m2']*2
    def path(years,capex,power,performance):
        return dict(mw=mw,wait_years=years,capex_per_mw=capex*1e6,mwh_cost=power,
          revenue_per_mw_year=v['income']*1e6,discount=v['rate']/100,performance=performance)
    variants={'grid':path(v['wait'],12,10*v['kwh'],1),'federation':path(2,14,90,.90),
        'gas':path(3,17,105,1),'nuclear':path(7,25,75,1),'orbit':path(2,24,0,.85)}
    case=m.frontier(variants,kg,v['launch'])
    crossover=[]
    for i in range(11):
        alternate=m.discounted_path(**dict(variants['grid'],wait_years=i))
        crossover.append((case['paths']['orbit']['npv']+kg*v['launch']-alternate['npv'])/kg)
    return dict(**case,thermal=thermal,kg=kg,curve=crossover)

def solve(key,v):
    clean=validate(key,v)
    return {'grid-cascade':cascade,'scale-across':fiber,'800v-sst':rack,
        'frontier-arbitrage':economics}[key](clean)
