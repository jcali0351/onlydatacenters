"""Calculate one explicitly hypothetical case, without person or company identifiers."""
from ..services import wave8_physics as m

LABELS=('Recorded land deal','Grid agreement','Permit filing','Crane notice',
        'Radar observations','Optical change','Thermal reading','Regional demand',
        'Network service','Rights of way','Field records','Hiring activity')

def model(params):
    if not isinstance(params,dict) or set(params)!={'signals','prior','claim'}:
        raise ValueError('Invalid case')
    series=params['signals']
    if not isinstance(series,list) or len(series)!=len(LABELS):raise ValueError('Expected twelve channels')
    m.check(params['claim'],lo=0,hi=1)
    ages={}
    counter={}
    for k,item in enumerate(series,1):
        if item is None:continue
        if type(item) is not int or not -1<=item<=3650:raise ValueError('Expected days, -1 or null')
        if item==-1:counter[k]=.5
        else:ages[k]=item
    result=m.convergence(ages,counter,params['claim'],params['prior'])
    cases=[]
    for k in sorted(set(ages)|set(counter)):
        remaining=m.convergence({i:v for i,v in ages.items() if i!=k},
           {i:v for i,v in counter.items() if i!=k},params['claim'],params['prior'])
        cases.append(dict(index=k,change=result['probability']-remaining['probability']))
    result['effects']=sorted(cases,key=lambda q:abs(q['change']),reverse=True)
    return result
