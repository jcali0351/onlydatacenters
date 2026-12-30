"""Screening models with explicit assumptions and no private inputs."""
from math import radians,sin,cos,asin,sqrt,isfinite
from datetime import date

AXES=('speed_to_power','lmp_cost','policy_safety','fiber_ixp','climate_water','latency_pop')
PRESETS={'training':(35,30,10,10,10,5),'inference':(10,10,10,25,5,40),'enterprise':(10,15,35,15,20,5)}

def distance(lat1,lon1,lat2,lon2):
    a,b,c,d=map(radians,(lat1,lon1,lat2,lon2))
    h=sin((a-c)/2)**2+cos(a)*cos(c)*sin((b-d)/2)**2
    return 12742*asin(sqrt(min(1,max(0,h))))

def rtt_ms(km):
    if not isfinite(km) or km<0:raise ValueError('Distance')
    return 2*1.35*km/200

def sync_seconds(gb,gbps,efficiency=.85):
    if not (0<gb<=1e8 and gbps in (400,1600) and 0<efficiency<=1):raise ValueError('Link')
    return gb*8/(gbps*efficiency)

def score(city,weights):
    if len(weights)!=6 or not all(isfinite(x) and 0<=x<=100 for x in weights) or not sum(weights):
        raise ValueError('Weights')
    # A neutral estimate cannot move a weighted score towards either extreme.
    return round(sum((city[k] if city[k] is not None else 50)*w for k,w in zip(AXES,weights))/sum(weights),3)

def rack_physics(kw,racks,cooling,bus):
    if type(racks) is not int or not 1<=racks<=10000 or not isfinite(kw) or kw<=0:
        raise ValueError('Rack quantity')
    pue,wue={'dry':(1.12,.04),'wet':(1.18,1.8),'air':(1.42,1.8)}[cooling]
    voltage={'415V AC':415,'480V AC':480,'800V DC':800}[bus]
    factor=1 if bus.endswith('DC') else sqrt(3)*.95
    it=kw*racks
    return dict(racks=racks,it_kw=it,facility_kw=round(it*pue,4),pue=pue,water_l_day=round(it*24*wue,2),
                ideal_rack_amps=round(1000*kw/(voltage*factor),2),power_bus=bus,
                assumptions='Continuous load. AC is balanced three-phase at 0.95 power factor. Study only. Verify electrical compatibility independently.')

def review_status(row,as_of=None):
    day=(as_of or date.today()).isoformat()
    if row.get('expiration_date') and row['expiration_date']<=day:return 'REVIEW'
    if row.get('effective_date') and row['effective_date']>day:return 'SCHEDULED'
    return row['status']
