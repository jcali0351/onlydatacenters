"""Transparent study equations. Outputs are scenarios, never safety or legal approvals."""
import math
import struct
import hashlib

SENSORS=((4.2,730),(6.5,540),(9.8,365),(11.4,270),(18.5,180),(8,180),
         (22,90),(5.4,60),(12,90),(6.8,365),(15,180),(13.2,120))

def check(*xs,lo=0,hi=1e15):
    if any(type(x) not in (int,float) or not lo<=x<=hi or not math.isfinite(x) for x in xs):
        raise ValueError('Invalid finite input or unit range')

def positive(*xs):
    check(*xs,lo=1e-10)

def count(*xs,hi=1000000):
    if any(type(x) is not int or not 1<=x<=hi for x in xs):
        raise ValueError('Invalid count')

def convergence(positive_days,negative_lr=None,claim=0,prior=.15):
    """One observation per channel. Evidence weights are uncalibrated scenario inputs."""
    check(prior,lo=1e-8,hi=1-1e-8)
    if claim not in (0,.5,1):
        raise ValueError('Claim index')
    negatives=negative_lr or {}
    if set(positive_days)&set(negatives):
        raise ValueError('Duplicate sensor')
    parts=[0.0]*12
    mask=0
    for k,age in positive_days.items():
        count(k,hi=12)
        check(age)
        lr,half=SENSORS[k-1]
        parts[k-1]=math.log(lr)*2**(-age/half)
        mask |= 1<<(k-1)
    for k,lr in negatives.items():
        count(k,hi=12)
        check(lr,lo=1e-8,hi=1)
        parts[k-1]=math.log(lr)
    odds=math.log(prior/(1-prior))+math.fsum(parts)
    prob=1/(1+math.exp(-odds))
    fingerprint=hashlib.sha256(struct.pack('<14dH',prior,claim,*parts,mask)).hexdigest()
    return dict(mask=mask,log_odds=odds,weights=parts,probability=prob,
                divergence=prob-claim,stamp=fingerprint,calibrated=False)

def sar(vv_db,vh_db,base_db,ndvi,d_ndvi,*,bare_days=0,passes=1,
        albedo=0,yard_delta=0,temp_delta=None,local_hour=None):
    check(vv_db,vh_db,base_db,yard_delta,lo=-120,hi=120)
    check(ndvi,lo=-1,hi=1)
    check(d_ndvi,lo=-2,hi=2)
    check(albedo,hi=1)
    check(bare_days)
    count(passes)
    bdr=vv_db-vh_db
    rvi=4/(1+10**(bdr/10))
    delta=vv_db-base_db
    stage=None
    if ndvi>.4 and rvi>.45 and abs(delta)<1.5:
        stage=0
    if d_ndvi<=-.25 and -5<=delta<=-1.8 and bare_days>=60:
        stage=1
    if delta>=4.5 and bdr>=6 and passes>=3:
        stage=2
    if albedo>.42 and yard_delta>=3:
        stage=3
    if temp_delta is not None:
        check(temp_delta,lo=-150,hi=150)
        check(local_hour,hi=23.99999999)
        if (local_hour>=22 or local_hour<=5) and temp_delta>=3:
            stage=4
    return dict(stage=stage,rvi=rvi,bdr_db=bdr,delta_db=delta)

def cusum(samples,baseline,slack=1,threshold=8):
    """Use one normalized orbit series at a time."""
    check(baseline,lo=-120,hi=120)
    check(slack)
    positive(threshold)
    up=down=0
    changes=[]
    for index,x in enumerate(samples):
        check(x,lo=-120,hi=120)
        up=max(0,up+x-baseline-slack)
        down=max(0,down+baseline-x-slack)
        if max(up,down)>=threshold:
            changes.append((index,1 if up>down else -1))
            up=down=0
    return changes

def optical(km,pairs=12,waves=14,gbps=800,campuses=2,sync_params=70e9,
            efficiency=.92,compute_ms=1000,alpha=.20,spans=1,group_index=1.4682,
            fec_us=0,roadm_us=0,tx_dbm=0,splice_margin_db=3,nf_db=5):
    positive(km,group_index,compute_ms)
    count(pairs,waves,spans)
    count(campuses,hi=6)
    if campuses<2 or gbps not in (800,1600):
        raise ValueError('Topology')
    check(efficiency,lo=.01,hi=1)
    check(fec_us,roadm_us,sync_params,alpha,splice_margin_db,nf_db)
    check(tx_dbm,lo=-100,hi=100)
    rtt=2*(km*1000*group_index/299792458+(fec_us+roadm_us)*1e-6)
    loss=alpha*km/spans+splice_margin_db
    osnr=tx_dbm-loss-nf_db-10*math.log10(spans)+58
    bdp=rtt*gbps*1e9/8
    bps=pairs*waves*gbps*1e9
    collective=2*(campuses-1)*(2*sync_params/(bps*efficiency/8)/campuses+rtt)
    return dict(rtt_ms=1000*rtt,span_loss_db=loss,osnr_db=osnr,
                margin_db=osnr-(22.5 if gbps==800 else 26.8),cd_ps_nm=17*km,
                pmd_ps=.08*math.sqrt(km),bdp_bytes=bdp,headroom_bytes=2.5*bdp,
                capacity_tbps=bps/1e12,allreduce_ms=1000*collective,
                utilization_factor=compute_ms/(compute_ms+collective*1000))

def power_chain(rack_kw,volts,resistance_mohm,efficiencies,chip_count=72,joules_per_chip=400):
    positive(rack_kw,volts)
    count(chip_count)
    check(resistance_mohm,joules_per_chip)
    if not efficiencies:
        raise ValueError('No stages')
    check(*efficiencies,lo=.01,hi=1)
    current=rack_kw*1000/volts
    eff=math.prod(efficiencies)
    return dict(amps=current,loss_w=current**2*resistance_mohm/1000,efficiency=eff,
                input_kw=rack_kw/eff,hold_ms=chip_count*joules_per_chip/rack_kw)

def footprint(rack_kg,width_m,depth_m,feet,area_per_rack_m2,pad_mm,effective_depth_mm,fc_mpa):
    """Illustrative interior pad term only. No plate, anchor or construction recommendations."""
    positive(rack_kg,width_m,depth_m,area_per_rack_m2,pad_mm,effective_depth_mm,fc_mpa)
    count(feet)
    if area_per_rack_m2<width_m*depth_m:
        raise ValueError('Allocated area below footprint')
    b0=4*(pad_mm+effective_depth_mm)
    return dict(foot_n=9.80665*rack_kg/feet,kg_m2=rack_kg/(width_m*depth_m),
                distributed_kg_m2=rack_kg/area_per_rack_m2,
                illustrative_term_n=.75*.33*math.sqrt(fc_mpa)*b0*effective_depth_mm,
                design_approval=False)

def rk4(step,a,b,dt):
    p,q=step(a,b)
    r,s=step(a+p*dt/2,b+q*dt/2)
    u,v=step(a+r*dt/2,b+s*dt/2)
    x,y=step(a+u*dt,b+v*dt)
    return a+dt*(p+2*r+2*u+x)/6,b+dt*(q+2*s+2*v+y)/6

def cooling(chips=72,watts=1500,litres=20,die_j_k=120,thermal_k_w=.025,
            inlet_c=45,flow_kg_s=0,seconds=30,threshold_c=95,trace=False):
    count(chips)
    positive(watts,litres,die_j_k,thermal_k_w)
    check(inlet_c,threshold_c,hi=200)
    check(flow_kg_s,hi=500)
    check(seconds,lo=.01,hi=120)
    dt=.01
    if dt*(1/(thermal_k_w*die_j_k)+chips/(thermal_k_w*4180*litres)+flow_kg_s/litres)>1:
        raise ValueError('Time step too large for this loop')
    def slope(tj,fluid):
        heat=(tj-fluid)/thermal_k_w
        return ((watts-heat)/die_j_k,(chips*heat-flow_kg_s*4180*(fluid-inlet_c))/(4180*litres))
    tj,fluid=inlet_c+watts*thermal_k_w,inlet_c
    marks={k:(0 if tj>=k else None) for k in (85,105)}
    hit=0 if tj>=threshold_c else None
    rows=[[0,tj,fluid]]
    for i in range(round(seconds/dt)):
        tj,fluid=rk4(slope,tj,fluid,dt)
        if hit is None and tj>=threshold_c:
            hit=(i+1)*dt
        if trace and ((i+1)%10==0 or i+1==round(seconds/dt)):rows.append([(i+1)*dt,tj,fluid])
    out=dict(threshold_seconds=hit,at85_s=marks[85],at105_s=marks[105],junction_c=tj,coolant_c=fluid)
    if trace:out['profiles']=rows
    return out

def swing(events,*,duration_ms=10000,system_mva=100000,inertia_s=5,hz=60,damping=1000,
          droop=.05,governor_s=.5,ffr=0,synthetic=0,pf=.95,short_mva=15000):
    """Simulate supplied load-rejection scenarios. Events are (start_ms,end_ms,sag,MW,MVAr)."""
    positive(system_mva,inertia_s,hz,droop,governor_s,short_mva)
    check(ffr,damping,synthetic)
    check(pf,lo=.1,hi=1)
    count(duration_ms,hi=10000)
    if len(events)>100:
        raise ValueError('Too many intervals')
    changes={}
    for start,end,sag,mw,mvar in events:
        if not 0<=start<end<=duration_ms or type(start)!=int or type(end)!=int:
            raise ValueError('Time interval')
        check(sag,hi=1)
        check(mw,hi=system_mva)
        check(mvar,lo=-short_mva,hi=short_mva)
        for time,sign in ((start,1),(end,-1)):
            changes.setdefault(time,[]).append((sign*sag,sign*mw,sign*mvar))
    mass=2*inertia_s*system_mva/hz+synthetic
    gain=system_mva/(droop*hz)
    kvar=math.tan(math.acos(pf))
    sag=lost=reactive=f=mechanical=peak=0
    hi=lo=1
    result=[]
    def slope(delta,p):
        return ((p+lost-(damping+ffr)*delta)/mass,(-gain*delta-p)/governor_s)
    for ms in range(duration_ms):
        for ds,dm,dq in changes.get(ms,()):
            sag+=ds
            lost+=dm
            reactive+=dq
        v=min(1.35,max(0,1-sag+(reactive+lost*kvar)/short_mva))
        hi=max(hi,v)
        lo=min(lo,v)
        f,mechanical=rk4(slope,f,mechanical,.001)
        if not math.isfinite(f) or not math.isfinite(mechanical):
            raise ValueError('Unstable model')
        peak=max(peak,f)
        result.append((ms+1,hz+f,v,lost))
    return dict(samples=result,peak_hz=hz+peak,min_pu=lo,max_pu=hi)

def geomagnetic(kp,baseline_v_km,latitude_factor,resistivity_ratio,line_km,winding_ohm,ground_ohm):
    check(kp,hi=9)
    check(latitude_factor,line_km,ground_ohm,baseline_v_km)
    positive(resistivity_ratio,winding_ohm)
    field=baseline_v_km*10**(.35*(kp-5))*latitude_factor*math.sqrt(resistivity_ratio)
    return dict(field_proxy=field,current_proxy=field*line_km/(winding_ohm+3*ground_ohm),
                calibrated=False)

def orbital(mw,radiator_k,sink_k=250,pv=.28,bus=.93,eclipse=.1,emissivity=.88,
            contact=.25,gbps=100,spares=1.2,compute_kg=1000,kg_m2=12,overhead=.15):
    positive(mw,radiator_k,sink_k,gbps)
    check(emissivity,pv,bus,lo=.01,hi=1)
    check(contact,hi=1)
    check(spares,lo=1,hi=10)
    check(eclipse,overhead,hi=.9999)
    check(compute_kg,kg_m2)
    if radiator_k<=sink_k:
        raise ValueError('No net heat rejection')
    watts=mw*1e6
    solar=watts/(bus*1361*pv*(1-eclipse))
    radiator=watts/(2*emissivity*5.670374419e-8*(radiator_k**4-sink_k**4))
    return dict(solar_m2=solar,radiator_m2=radiator,compute_and_radiator_kg=compute_kg*spares+kg_m2*radiator,
                downlink_tb_day=gbps*86400*contact/8000,effective_mw=mw*(1-overhead))

def discounted_path(mw,wait_years,capex_per_mw,mwh_cost,revenue_per_mw_year,discount=.08,
                    utilization=.9,performance=1,extra_capex=0):
    positive(mw)
    check(wait_years,capex_per_mw,mwh_cost,revenue_per_mw_year,extra_capex)
    check(discount,utilization,performance,hi=1)
    flows=[-capex_per_mw*mw-extra_capex]
    net=mw*utilization*(revenue_per_mw_year*performance-8760*mwh_cost)
    for y in range(1,11):
        flows.append(net*min(1,max(0,y-wait_years)))
    return dict(cash_flows=flows,npv=math.fsum(v/(1+discount)**i for i,v in enumerate(flows)))

def frontier(paths,launch_kg,launch_price):
    if set(paths)!={'grid','federation','gas','nuclear','orbit'}:
        raise ValueError('Five scenarios required')
    positive(launch_kg)
    check(launch_price)
    out={k:discounted_path(**v) for k,v in paths.items()}
    zero=out['orbit']['npv']
    out['orbit']['npv']-=launch_price*launch_kg
    out['orbit']['cash_flows'][0]-=launch_price*launch_kg
    return dict(paths=out,crossover_per_kg=(zero-out['grid']['npv'])/launch_kg)
