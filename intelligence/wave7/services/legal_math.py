"""Deterministic scenario models. No network, filesystem or wall clock in computations."""
from datetime import date
import hashlib
import json
import math
import re
import sqlite3

NOTICE = ("Structured public-record synthesis and deterministic engineering/fiscal modeling for "
          "informational use—not formal legal advice or representation. "
          "Verify all figures against the cited primary docket or statute.")
AIR_SOURCE = "https://www.epa.gov/title-v-operating-permits/who-has-obtain-title-v-permit"
EU_SOURCE = "https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=CELEX%3A02024R1364-20240517"
DE_SOURCE = "https://www.gesetze-im-internet.de/enefg/__11.html"
REPORT = "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A52026DC0500"

def number(value, key, low=0, high=1e12, *, integer=False):
    if (type(value) not in (int, float) or not low <= value <= high or
            not math.isfinite(value) or (integer and type(value) is not int)):
        raise ValueError(key)
    return value

def option(value, allowed, key):
    if value not in allowed:
        raise ValueError(key)
    return value

def switches(*args):
    if any(type(v) is not bool for v in args):
        raise ValueError("Expected true or false")

def clean(s):
    if not isinstance(s,str) or not s.strip() or len(s)>500 or any(ord(c)<32 for c in s):
        raise ValueError("Expected a single line of text")
    return s.strip()

def citation(url):
    url=clean(url)
    if not url.startswith('https://') or not url[8:].split('/')[0] or any(c in url for c in ' @\\'):
        raise ValueError("Missing HTTPS citation")
    return url

def money(x):
    return round(x, 2)

def load_row(db,table,slug,*,study=False):
    option(table,('utility_large_load_tariffs','ordinance_covenant_clauses',
                  'statutory_regimes','entity_docket_links'),'table')
    switches(study)
    cur=db.execute(f"SELECT * FROM {table} WHERE slug=? AND (record_status='reviewed' OR ?)",(slug,study))
    row=cur.fetchone()
    if row is None:
        raise LookupError(slug)
    return dict(zip([col[0] for col in cur.description],row))

def simulate_tariff_exposure(tariff, it_mw=100, pue=1.25, power_factor=.95,
        utilization=.9, ramp_years=None, credit='IG', stall=False, early_exit=False,
        hot_month=False, and_pricing=False, td_kw_mo=0, gen_kw_mo=None, energy_mwh_usd=0,
        incremental_kw_mo=0, surcharge_kwh=0, term_years=None, discount=.05,
        households=100000, ciac_usd=0, stranded_plant_usd=0, exit_rule=None,
        exit_cap_months=None, collateral_months=None, t_and_d_floor=None,
        gen_floor=None, apply_peak=None, contracted_group_mw=None):
    """USD. Monthly demand and energy are separate. Model a new load at one site.
    Annualized flat months use 730 hours. Costs accrue at year end except upfront cash.
    Security is refundable and is never added to nominal costs or counted twice.
    """
    row=dict(tariff)
    def get(k, fallback=0):
        return row[k] if row.get(k) is not None else fallback
    def value(v,k,default=0):
        return get(k,default) if v is None else v
    switches(stall,early_exit,hot_month,and_pricing)
    if apply_peak is not None:
        switches(apply_peak)
    option(credit,('IG','Non-IG'),'credit')
    number(it_mw,'it_mw',0,1000000)
    number(pue,'pue',1,5)
    number(power_factor,'power_factor',.01,1)
    number(utilization,'utilization',0,1)
    number(discount,'discount',0,1)
    number(households,'households',1,1e10,integer=True)
    meter=it_mw*pue
    mva=meter/power_factor
    basis=option(row['trigger_basis'],('meter_mw','meter_mva','it_mw'),'trigger_basis')
    trigger=number(row['min_trigger'],'min_trigger',.000001)
    amount={'meter_mw':meter,'meter_mva':mva,'it_mw':it_mw}[basis]
    cmp=option(get('trigger_operator','>='),('>','>='),'trigger_operator')
    meets=amount>trigger if cmp=='>' else amount>=trigger
    key=row.get('slug')
    if key=='pa' and contracted_group_mw is not None:
        meets |= number(contracted_group_mw,'contracted_group_mw',meter)>=75
    qualified=meets and utilization>=number(get('min_load_factor'),'min_load_factor',0,1)
    years=number(value(term_years,'term_years',15),'term_years',1,50,integer=True)
    ramp=number(value(ramp_years,'ramp_years'),'ramp_years',0,years,integer=True)
    if key=='nc' and meter>100 and term_years is None:
        years=15
    td=number(value(t_and_d_floor,'min_demand_ratchet_td'),'td_floor',0,1)
    gen=number(value(gen_floor,'min_demand_ratchet_gen'),'gen_floor',0,1)
    gen_rate=value(gen_kw_mo,'fixed_kw_mo_charge_usd')
    for n in (td_kw_mo,gen_rate,energy_mwh_usd,incremental_kw_mo,surcharge_kwh,ciac_usd,
              stranded_plant_usd,get('upfront_fee_per_mw_usd'),get('upfront_fee_exempt_mw'),
              get('collateral_per_mw_usd'),get('non_ig_collateral_per_mw_usd')):
        number(n,'charges')
    td_rate=td_kw_mo+(incremental_kw_mo if and_pricing else 0)
    collateral_rate=get('collateral_per_mw_usd')
    if credit=='Non-IG':
        collateral_rate=get('non_ig_collateral_per_mw_usd',collateral_rate)
    months=number(value(collateral_months,'collateral_months'),'collateral_months',0,600,integer=True)
    rule=option(value(exit_rule,'exit_fee_rule','none'),
                ('full_remaining_term','capped_months','unamortized_ciac','none'),'exit_rule')
    cap=number(value(exit_cap_months,'exit_fee_cap_months',0),'exit_cap_months',0,600,integer=True)
    if rule=='capped_months' and not cap:
        raise ValueError("exit_cap_months")
    reset=bool(get('ratchet_resets_on_peak')) if apply_peak is None else apply_peak
    fee=max(0,meter-get('upfront_fee_exempt_mw'))*get('upfront_fee_per_mw_usd')
    upfront=(fee+ciac_usd) if qualified else 0
    def floors(y):
        if key=='pa' and y>5 and t_and_d_floor is None and gen_floor is None:
            return (.5,.5) if y<=10 else (0,0)
        if key=='oh' and meter>25 and y>ramp and t_and_d_floor is None and gen_floor is None:
            base=min(.85*meter,15+.85*(min(meter,75)-25)+max(0,meter-75))
            return base/meter,base/meter
        return td,gen
    # A separate demand-only fee stream allows full-term and capped exits
    # to use the actual remaining years, including scheduled floor changes.
    def commitment(y):
        t,g=floors(y)
        return meter*1000*(td_rate*t+gen_rate*g)*min(1,y/max(1,ramp)) if qualified else 0
    full_floor=max(commitment(y) for y in range(1,years+1))
    secured=max(collateral_rate*meter,full_floor*months) if qualified else 0
    def exit_at(y):
        if not qualified or y>=years or rule=='none':
            return 0
        if rule=='unamortized_ciac':
            return ciac_usd*(years-y)/years
        left=min((years-y)*12,cap if rule=='capped_months' else years*12)
        return sum(commitment(y+i//12+1) for i in range(left))
    rows=[]
    cash=npv=minimum=min_npv=upfront
    history=[]
    last=min(5,years) if early_exit else years
    exposed=0
    for y in range(1,years+1):
        ramp_factor=min(1,y/max(1,ramp))
        use=min(utilization,.5) if stall and y>=3 else utilization
        util=use*ramp_factor
        t,g=floors(y)
        due=energy=floor_cost=mwh=uncovered=0
        detail=[]
        if qualified and y<=last:
            for m in range(1,13):
                hot=hot_month and (y,m)==(1,7)
                peak=meter*util*(1.12 if hot else 1)
                historic=max(history[-11:],default=0) if reset else 0
                t_min=max(meter*ramp_factor*t,historic*(.85 if key=='oh' else t))
                g_min=max(meter*ramp_factor*g,historic*(.85 if key=='oh' else g))
                floor=1000*(t_min*td_rate+g_min*gen_rate)
                demand=1000*(max(t_min,peak)*td_rate+max(g_min,peak)*gen_rate)
                dynamic=peak*730*(energy_mwh_usd+1000*surcharge_kwh)
                due+=demand
                energy+=dynamic
                mwh+=peak*730
                floor_cost+=floor
                uncovered+=max(0,1000*meter*ramp_factor*(td_rate+gen_rate)-demand)
                history.append(peak)
                detail.append(dict(month=m,peak_mw=peak,prior_peak_mw=historic,
                     td_min_mw=t_min,gen_min_mw=g_min,floor_usd=money(floor)))
        exit_cost=exit_at(y) if early_exit and y==last else 0
        net=due+energy+exit_cost
        cash+=net
        npv+=net/(1+discount)**y
        minimum+=floor_cost+exit_cost
        min_npv+=(floor_cost+exit_cost)/(1+discount)**y
        if y==3:
            exposed=uncovered
        rows.append(dict(year=y,energy_mwh=mwh,demand_usd=money(due),floor_usd=money(floor_cost),
                         energy_usd=money(energy),exit_usd=money(exit_cost),cash_usd=money(net),
                         collateral_usd=money(secured) if y<=last else 0,
                         exit_exposure_usd=money(exit_at(y)) if y<=last else 0,
                         gap_usd=money(uncovered),months=detail))
    alerts=[]
    if reset: alerts.append('Check the preceding 11 monthly peaks.')
    if row.get('allows_bess_1cp_shave')==0: alerts.append('No battery peak-shaving credit assumed.')
    if rule!='none': alerts.append('Exit settlement depends on the remaining commitment.')
    if upfront or secured: alerts.append('Separate nonrefundable cash from credit support.')
    if and_pricing: alerts.append('Compare embedded and incremental charges for double counting.')
    if get('requires_ups_ridethrough'): alerts.append('Check ride-through testing with the utility.')
    def levelized(u):
        if not qualified or not meter:
            return None
        t,g=floors(years)
        demand=1000*meter*(td_rate*max(t,u)+gen_rate*max(g,u))
        return money((demand+upfront/(years*12))/(meter*u*730)+energy_mwh_usd+1000*surcharge_kwh)
    base=1000*meter*(td_rate+gen_rate)
    coverage=min(full_floor/base,1) if base and qualified else None
    grade=None if coverage is None else 'ABCDEF'[sum(coverage<x for x in (.95,.85,.75,.60,.40))]
    return dict(notice=NOTICE,source_url=citation(row['source_url']),record_status=get('record_status','study'),
        model='Illustrative partial bill. Missing charges excluded. Confirm the applicable contract.',
        missing_terms=[k for k in ('term_years','exit_fee_rule','min_demand_ratchet_td','min_demand_ratchet_gen',
          'upfront_fee_per_mw_usd','collateral_per_mw_usd','fixed_kw_mo_charge_usd') if row.get(k) is None],
        meter_mw=meter,meter_mva=mva,trigger_value=amount,meets_size=meets,applicable=qualified,
        upfront_usd=money(upfront),collateral_usd=money(secured),monthly_floor_usd=money(full_floor),
        nominal_usd=money(cash),npv_usd=money(npv),minimum_usd=money(minimum),minimum_npv_usd=money(min_npv),
        year3_unsecured_plant_usd=money(max(0,stranded_plant_usd-upfront-max(secured,exit_at(3)))) if qualified else None,
        year3_monthly_gap_per_household_usd=money(exposed/12/households),floor_coverage_grade=grade,
        reference_usd_mwh_60=levelized(.6),reference_usd_mwh_90=levelized(.9),alerts=alerts,annual=rows)

def simulate_permit_physics(it_mw=100, pue=1.25, gen_mw=3, redundancy='N+1',
        load_frac=1, test_hours=50, outage_hours=0, tier='Tier 2', attainment='Attainment',
        distance_ft=500, barrier_ft=0, fan_lwa=110, plant_lwc=120, generator_lwa=118,
        nox_g_kwh=None, co_g_kwh=None, pm25_g_kwh=None, retrofit_usd_per_kw=None,
        source_ft=8, receiver_ft=5, barrier_at=.5, other_nox_tpy=0):
    """Per-engine annual hours. Band inputs are aggregate sound powers for this scenario.
    A single edge diffraction screen is not a certified octave-band propagation study.
    """
    number(it_mw,'it_mw',0,1e6)
    number(pue,'pue',1,5)
    number(gen_mw,'gen_mw',.001,1e4)
    number(load_frac,'load_frac',0,1)
    for v in (test_hours,outage_hours,test_hours+outage_hours):
        number(v,'hours',0,8760)
    number(distance_ft,'distance_ft',100,5280)
    number(barrier_ft,'barrier_ft',0,24)
    number(barrier_at,'barrier_at',.01,.99)
    for v in (source_ft,receiver_ft):
        number(v,'equipment height',0,1000)
    for v in (fan_lwa,plant_lwc,generator_lwa):
        number(v,'sound power',0,250)
    number(other_nox_tpy,'other_nox_tpy')
    factors={'Tier 2':6.4,'Tier 4':.67,'Tier 4 Final SCR':.67}
    option(tier,factors,'tier')
    thresholds={'Attainment':100,'Serious':50,'Severe':25,'Extreme':10}
    cap=thresholds[option(attainment,thresholds,'attainment')]
    option(redundancy,('N','N+1','2N'),'redundancy')
    duty=math.ceil(it_mw*pue/gen_mw)
    count={'N':duty,'N+1':duty+1 if duty else 0,'2N':2*duty}[redundancy]
    kw=count*gen_mw*1000
    hours=test_hours+outage_hours
    def rate(factor):
        return kw*load_frac*number(factor,'emission_factor')/907184.74
    nox=rate(factors[tier] if nox_g_kwh is None else nox_g_kwh)
    tpy=nox*hours+other_nox_tpy
    remaining=cap-other_nox_tpy
    crossing=max(0,remaining/nox) if nox else (0 if remaining<=0 else None)
    below=None if remaining<=0 else min(8760,math.ceil(crossing)-1) if crossing is not None else 8760
    def sound(db,frequency,alpha,ft):
        d=ft*.3048
        a=d*barrier_at
        b=d-a
        line=source_ft+(receiver_ft-source_ft)*barrier_at
        loss=0
        if barrier_ft>line:
            over=math.hypot(a,(barrier_ft-source_ft)*.3048)+math.hypot(b,(barrier_ft-receiver_ft)*.3048)
            diff=max(0,over-math.hypot(d,(source_ft-receiver_ft)*.3048))
            loss=min(20,10*math.log10(3+40*diff*frequency/343))
        return db-20*math.log10(d)-8-alpha*d/1000-loss,loss
    def sample(ft):
        a,la=sound(fan_lwa,1000,2,ft)
        c,lc=sound(plant_lwc,100,.25,ft)
        gen=sound(generator_lwa,1000,2,ft)[0]
        return dict(distance_ft=ft,dba=a,dbc=c,barrier_a_db=la,barrier_c_db=lc,
            generator_test_dba=10*math.log10(10**(a/10)+10**(gen/10)) if count else a)
    return dict(notice=NOTICE,source_url=AIR_SOURCE,n_gens=count,nox_tpy=tpy,threshold_tpy=cap,
        co_tpy=None if co_g_kwh is None else rate(co_g_kwh)*hours,
        pm25_tpy=None if pm25_g_kwh is None else rate(pm25_g_kwh)*hours,
        threshold_hours=crossing,whole_hours_below_threshold=below,
        max_legal_hours_before_title_v=None,at_or_above_threshold=tpy>=cap,
        screening_note='Annual scenario only. Potential to emit, other sources, local rules and enforceable permit limits need review. No legal operating hours or synthetic-minor status inferred.',
        retrofit_usd=None if retrofit_usd_per_kw is None else money(kw*number(retrofit_usd_per_kw,'retrofit')),
        acoustic_note='Outdoor screening at representative 1 kHz and 100 Hz bands. Supply aggregate sound powers. Indoor response and legal compliance require site measurements.',
        lot_line=sample(distance_ft),curve=[sample(100*52.8**(i/80)) for i in range(81)])

def simulate_fiscal_pilot(shell_musd, silicon_musd, refresh_years=5, abatement_pct=0,
        state='custom', refresh_pause=False, real_rate_pct=1, equipment_rate_pct=1,
        sales_rate_pct=0, exempt_pct=0, assessment_floor_musd=0, outlay_musd=0,
        households=10000, discount=.05, acres=100, annual_mwh=None, comparison_annual_usd=None,
        tariff_annual_usd=None, revenue_target_usd=0, source_url=None):
    """Rates are explicit scenario inputs in percentage points, not inferred state tax law.
    Replace the in-service cohort at refresh. State sales tax is separate from local receipts.
    """
    switches(refresh_pause)
    option(refresh_years,(3,4,5),'refresh_years')
    number(refresh_years,'refresh_years',3,5,integer=True)
    for v in (shell_musd,silicon_musd,assessment_floor_musd,outlay_musd):
        number(v,'million USD',0,1e8)
    for v in (abatement_pct,exempt_pct,real_rate_pct,equipment_rate_pct,sales_rate_pct):
        number(v,'percent',0,100)
    number(households,'households',1,1e10,integer=True)
    number(discount,'discount',0,1)
    number(acres,'acres',.001)
    number(revenue_target_usd,'revenue_target_usd')
    if annual_mwh is not None:
        number(annual_mwh,'annual_mwh',.001)
    if comparison_annual_usd is not None:
        number(comparison_annual_usd,'comparison_annual_usd')
    if tariff_annual_usd is not None and len(tariff_annual_usd)!=20:
        raise ValueError("Expected twenty annual tariff payments")
    if state!='custom' and not source_url:
        raise ValueError("Provide the local tax source for a named jurisdiction")
    schedule=(1,.7,.45,.25,.15)
    outlay=outlay_musd*1e6
    rows=[]
    npv=-outlay
    floor_required=0
    silicon=silicon_musd*1e6
    paid=foregone=cost10=0
    cohort=1
    paused=False
    for year in range(1,21):
        replacement=year-cohort>=refresh_years
        if replacement and refresh_pause and year>=6 and not paused:
            replacement=False
            paused=True
        if replacement:
            cohort=year
        age=year-cohort
        base=silicon*schedule[min(age,4)]
        building=shell_musd*1e6*1.02**(year-1)
        assessed=max(base,assessment_floor_musd*1e6)
        real=building*real_rate_pct/100
        gross=real+assessed*equipment_rate_pct/100
        discount_usd=gross*abatement_pct/100
        net=gross-discount_usd
        sales=silicon*sales_rate_pct/100 if not age else 0
        waived=sales*exempt_pct/100
        foregone+=waived
        billed=net+sales-waived
        paid+=billed
        tariff=0 if tariff_annual_usd is None else number(tariff_annual_usd[year-1],'annual tariff')
        if year<=10:
            cost10+=billed+tariff
        npv+=net/(1+discount)**year
        if (real+base*equipment_rate_pct/100)*(1-abatement_pct/100)<revenue_target_usd and floor_required is not None:
            if abatement_pct==100 or equipment_rate_pct==0:
                floor_required=None
            else:
                floor_required=max(floor_required,(revenue_target_usd/(1-abatement_pct/100)-real)*100/equipment_rate_pct)
        rows.append(dict(year=year,refresh=replacement,gear_age=age,real_assessment_usd=money(building),
             depreciated_it_usd=money(base),it_assessment_usd=money(assessed),gross_local_usd=money(gross),
             pilot_discount_usd=money(discount_usd),net_local_usd=money(net),
             sales_tax_forgone_usd=money(waived),sales_tax_paid_usd=money(sales-waived),
             net_per_household_usd=money(net/households),per_acre_usd=money(net/acres),
             per_mwh_usd=money(net/annual_mwh) if annual_mwh else None,
             versus_alternative_usd=money(net-comparison_annual_usd) if comparison_annual_usd is not None else None,
             corporate_tax_usd=money(billed),tariff_usd=money(tariff)))
    return dict(notice=NOTICE,jurisdiction=clean(state),source_url=citation(source_url) if source_url else None,
        model='User-specified tax scenario. The shell stays in service over the full 20 years. Outlays are paid at inception.',
        annual=rows,initial_outlay_usd=money(outlay),npv_usd=money(npv),foregone_usd=money(foregone),
        corporate_tax_usd=money(paid),combined_ten_year_usd=money(cost10),
        minimum_it_assessment_usd=None if floor_required is None else math.ceil(floor_required))

def validate_eu_eed_compliance(it_kw, facility_mwh, it_mwh, potable_m3, reclaimed_m3,
        renewable_mwh, reuse_mwh, floor_m2, *, as_of, commissioned,
        connection_kw=None, rated_thermal_input_kw=None, renewable_electricity_fraction=None):
    """Compare the metrics with published indicators. Separate nameplate IT,
    rated thermal input, nonredundant connection and electricity procurement.
    """
    for v in (facility_mwh,it_mwh,floor_m2):
        number(v,'positive input',.000001)
    for v in (it_kw,potable_m3,reclaimed_m3,renewable_mwh,reuse_mwh):
        number(v,'nonnegative input')
    if max(it_mwh,renewable_mwh,reuse_mwh)>facility_mwh:
        raise ValueError('Energy exceeds facility input')
    now=date.fromisoformat(as_of)
    start=date.fromisoformat(commissioned)
    if start>now:
        raise ValueError('Start after assessment')
    pue=facility_mwh/it_mwh
    erf=reuse_mwh/facility_mwh
    ref=renewable_mwh/facility_mwh
    new=start>=date(2026,7,1)
    applicable=None if connection_kw is None else number(connection_kw,'connection_kw')>=300
    heat=None if rated_thermal_input_kw is None else number(rated_thermal_input_kw,'thermal input')>1000
    pue_limit=1.2 if new else 1.3 if now>=date(2030,7,1) else 1.5 if now>=date(2027,7,1) else None
    erf_target=.20 if start>=date(2028,7,1) else .15 if start>=date(2027,7,1) else .10 if new else None
    due=date(start.year+2,start.month,28 if start.month==2 and start.day==29 else start.day) if new else None
    electricity=1 if now>=date(2027,1,1) else .5 if now>=date(2024,1,1) else None
    if renewable_electricity_fraction is not None:
        number(renewable_electricity_fraction,'electricity_fraction',0,1)
    def meets(v,target,minimum=True):
        if not applicable or target is None or v is None:
            return None
        return v>=target if minimum else v<=target
    return dict(notice=NOTICE,source_url=EU_SOURCE,reference_url=REPORT,
        pue=pue,wue_l_kwh=(potable_m3+reclaimed_m3)/it_mwh,erf=erf,ref=ref,
        floor_m2=floor_m2,eu_reporting_size=it_kw>=500,eu_waste_heat_review=heat,
        small_hall_pue_reference=1.64 if 500<=it_kw<1000 else None,
        de=dict(source_url=DE_SOURCE,meets_connection_size=applicable,
             new_build=new,performance_due=due.isoformat() if due else None,
             grace_period=bool(due and now<due),pue_limit=pue_limit,erf_target=erf_target,
             renewable_electricity_target=electricity,pue_target_met=meets(pue,pue_limit,False),
             erf_target_met=meets(erf,erf_target),electricity_target_met=meets(renewable_electricity_fraction,electricity)),
        note='Size and design screens only. Review legal exceptions, annual averages, feasibility and heat network agreements. REF alone does not establish electricity procurement.')

def evaluate_ordinance_covenants(posture_or_pillar_map, it_mw=100, *, db, study=False):
    """Numbered model language. The scenario estimates are additive and editable."""
    number(it_mw,'it_mw',0,1e6)
    prefs=posture_or_pillar_map
    if isinstance(prefs,str):
        prefs={i:prefs for i in range(1,11)}
    if not isinstance(prefs,dict) or len(prefs)!=10 or {str(k) for k in prefs}!={str(i) for i in range(1,11)}:
        raise ValueError('Exactly ten pillar choices required')
    clauses=[]
    gaps=[]
    for i in range(1,11):
        choice=option(prefs.get(i,prefs.get(str(i))),('expedited','balanced','protective'),'posture')
        row=load_row(db,'ordinance_covenant_clauses',f'{i}-{choice}',study=study)
        if choice=='expedited':
            gaps.append(i)
        clauses.append(row)
    def total(name):
        return round(math.fsum(c[name] for c in clauses),6)
    capex=total('capex_delta_per_mw_usd')
    numbered=[f"{c['pillar']}. {c['model_legal_text']} [{c['precedent_citation']}] {citation(c['source_url'])}"
              for c in clauses]
    return dict(notice=NOTICE,clauses=clauses,source_url=clauses[0]['source_url'],
        term_sheet='Draft terms for discussion\n'+NOTICE+'\n\n'+'\n\n'.join(numbered),
        gap_score=10*len(gaps),gaps=gaps,capex_per_mw_usd=capex,capex_delta_usd=money(capex*it_mw),
        opex_delta_pct=total('opex_delta_pct'),schedule_weeks_delta=total('schedule_weeks_delta'),
        basis='Scenario deltas against balanced terms. Precedents illustrate topics. The drafted terms are proposals.')

REQUESTS={
 'County Planning':'applications, deed and ownership exhibits, amendments, staff findings, hearing minutes and signed conditions',
 'Water Authority':'service agreements, withdrawal limits, monthly demand estimates, reuse studies and drought plans',
 'State DEQ':'permit applications, emissions inventories, test logs, modeling files and monitoring reports',
 'State Commerce/Tax':'incentive applications, public cost studies, signed awards, payment schedules and clawback reports',
 'PUC':'tariff sheets, service petitions, testimony, cost allocation studies, financial assurances and final orders',
 'Federal EPA/USACE/FERC':'public permit files, impact studies, compliance findings, correspondence and final orders',
 'EU/UK EIR':'environmental assessments, emissions records, water balances, waste heat studies and permit decisions'
}

def build_foia_request(jurisdiction,agency,project,*,db,study=False,recipient=None,period=None):
    code=clean(jurisdiction).upper()
    row=load_row(db,'statutory_regimes','records-'+code,study=study)
    option(agency,REQUESTS,'agency')
    if (code in ('EU','UK'))!=(agency=='EU/UK EIR') or (code=='FED')!=(agency=='Federal EPA/USACE/FERC'):
        raise ValueError('Select a records law and authority from the same jurisdiction')
    office=clean(recipient) if recipient is not None else agency
    period_text=' for '+clean(period) if period is not None else ''
    body=(f"To the records custodian at {office},\n\n"
          f"Under {row['citation']}, I request existing records about {clean(project)}{period_text}. "
          f"Please include {REQUESTS[agency]}. I prefer searchable electronic copies in their existing formats.\n\n"
          f"{row['response_rule']} {row['fee_rule']} {row['disclosure_rule']} "
          "Please list the legal grounds for each withholding, release reasonably separable material and explain the available review process. "
          "If you need more detail to locate these records, please contact me.\n\nThank you.")
    return dict(notice=NOTICE,source_url=citation(row['source_url']),citation=row['citation'],
                record_status=row['record_status'],letter=body,checklist=REQUESTS[agency])

def canonical(payload):
    # A single encoding for all callers. Disallow keys that would collide in JSON.
    def check(v):
        if isinstance(v,dict):
            if any(type(k) is not str for k in v):
                raise ValueError('JSON keys must be strings')
            for x in v.values():
                check(x)
        elif isinstance(v,list):
            for x in v:
                check(x)
        elif type(v) not in (str,int,bool,float,type(None)):
            raise ValueError('Only JSON primitives accepted')
    check(payload)
    return json.dumps(payload,sort_keys=True,allow_nan=False,separators=(',',':'),ensure_ascii=False)

def exhibit_citation_hash(module_slug,parameters,data_timestamp,summary_text,citation_line,source_url):
    if not isinstance(parameters,dict):
        raise ValueError('Expected an input object')
    fields=[clean(module_slug),clean(data_timestamp),summary_text,clean(citation_line),citation(source_url)]
    if not isinstance(summary_text,str) or not summary_text.strip():
        raise ValueError('Summary required')
    return hashlib.sha256(canonical(['ODC7',*fields,parameters]).encode('utf8')).hexdigest()

def record_exhibit(db,module_slug,parameters,data_timestamp,summary_text,citation_line,source_url):
    # Request letters may carry a home address. Keep their verification local.
    if module_slug not in ('tariff','fiscal-ledger','covenants','permit-physics','global-compliance','dockets'):
        raise ValueError('Only public model results can be logged')
    def public_fields(obj):
        if isinstance(obj,dict):
            for key,value in obj.items():
                if re.search(r'address|e.?mail|phone|contact|requester|personal|signature|recipient|letter|password|token',str(key),re.I):
                    raise ValueError('Private field')
                public_fields(value)
        elif isinstance(obj,(list,tuple)):
            for item in obj:
                public_fields(item)
        elif isinstance(obj,str) and ('@' in obj or re.search(r'\b\d{3}[-. ]\d{3}[-. ]\d{4}\b',obj)):
            raise ValueError('Private contact data')
    public_fields([parameters,summary_text,citation_line,data_timestamp])
    digest=exhibit_citation_hash(module_slug,parameters,data_timestamp,summary_text,citation_line,source_url)
    db.execute("""INSERT INTO legal_exhibit_ledger
      (exhibit_hash,module_slug,parameters_json,summary_text,citation_line,data_timestamp,source_url)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(exhibit_hash) DO NOTHING""",
      (digest,module_slug,canonical(parameters),summary_text,citation_line,data_timestamp,source_url))
    return digest

def verify_exhibit(db,digest):
    row=db.execute("""SELECT module_slug,parameters_json,data_timestamp,summary_text,citation_line,source_url
       FROM legal_exhibit_ledger WHERE exhibit_hash=?""",(digest,)).fetchone()
    if not row:
        return False
    try:
        return digest==exhibit_citation_hash(row[0],json.loads(row[1]),*row[2:])
    except (ValueError,TypeError):
        return False
