"""Rig the six standing townspeople and drive them with the motion capture in cast/security.glb.
Writes cast/town-<role>.glb: same mesh and texture as lite-<role>.glb, plus a skeleton and clips."""
import sys,json,struct,numpy as np
import json,struct,numpy as np
from scipy.spatial.transform import Rotation as Ro
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);return j,b[20+n+8:]
def acc(j,B,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=CT[a['componentType']];c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',0)
    if s and s!=c*np.dtype(t).itemsize:return np.stack([np.frombuffer(B,t,c,o+k*s) for k in range(a['count'])]).astype(float)
    r=np.frombuffer(B,t,a['count']*c,o).reshape(-1,c).astype(float)
    if a.get('normalized'):r/=np.iinfo(t).max
    return r
class Src:
    def __init__(s,p):
        s.j,s.B=load(p);N=s.j['nodes'];s.name=[x.get('name','').replace('mixamorig:','').replace('mixamorig_','') for x in N];s.par=[-1]*len(N)
        for i,x in enumerate(N):
            for c in x.get('children',[]):s.par[c]=i
        s.order=[];st=[i for i in range(len(N)) if s.par[i]<0]
        while st:i=st.pop();s.order.append(i);st+=N[i].get('children',[])
        s.T=np.array([x.get('translation',[0,0,0]) for x in N],float);s.R=np.array([x.get('rotation',[0,0,0,1]) for x in N],float);s.S=np.array([x.get('scale',[1,1,1]) for x in N],float)
    def fk(s,T,R):
        W=[None]*len(T)
        for i in s.order:
            M=np.eye(4);M[:3,:3]=Ro.from_quat(R[i]).as_matrix()*s.S[i];M[:3,3]=T[i];W[i]=M if s.par[i]<0 else W[s.par[i]]@M
        return np.array(W)
    def clip(s,k,n=None):
        a=s.j['animations'][k];ch=[(c['target']['node'],c['target']['path'],acc(s.j,s.B,a['samplers'][c['sampler']]['input'])[:,0],acc(s.j,s.B,a['samplers'][c['sampler']]['output'])) for c in a['channels']]
        d=max(c[2][-1] for c in ch);t0=min(c[2][0] for c in ch);n=n or int(round((d-t0)*30))+1;out=[]
        for t in np.linspace(t0,d,n):
            T,R=s.T.copy(),s.R.copy()
            for nd,path,ti,v in ch:
                q=np.clip(np.searchsorted(ti,t)-1,0,max(0,len(ti)-2));u=0 if len(ti)<2 else np.clip((t-ti[q])/(ti[q+1]-ti[q]),0,1);x=v[q];y=v[min(q+1,len(v)-1)]
                if path=='rotation':y=y if x@y>=0 else -y;z=x*(1-u)+y*u;R[nd]=z/np.linalg.norm(z)
                elif path=='translation':T[nd]=x*(1-u)+y*u
            out.append(s.fk(T,R))
        return d-t0,np.array(out)

from scipy.interpolate import PchipInterpolator
import os
C=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','cms','cast','');OUT=sys.argv[1] if len(sys.argv)>1 else C
A=np.array
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def unit(v):return v/np.linalg.norm(v)
def align(a,b):
    a,b=unit(a),unit(b);c=np.cross(a,b);n=np.linalg.norm(c)
    return np.eye(3) if n<1e-8 else Ro.from_rotvec(c/n*np.arctan2(n,a@b)).as_matrix()
def rx(a):return Ro.from_euler('x',a).as_matrix()   # + pitches the top of a bone forward
def ry(a):return Ro.from_euler('y',a).as_matrix()
def rz(a):return Ro.from_euler('z',a).as_matrix()
def part(M,k):return Ro.from_rotvec(Ro.from_matrix(M).as_rotvec()*k).as_matrix()
def dseg(P,a,b):
    d=b-a;t=np.clip((P-a)@d/(d@d),0,1);return np.linalg.norm(P-a-t[:,None]*d,axis=1),t
def cut(P,I,y):  # points where the mesh crosses a height
    o=[]
    for a,b in((0,1),(1,2),(2,0)):
        p,q=P[I[:,a]],P[I[:,b]];m=(p[:,1]-y)*(q[:,1]-y)<0;t=((y-p[m,1])/(q[m,1]-p[m,1]))[:,None];o.append(p[m]*(1-t)+q[m]*t)
    return np.concatenate(o)
def mesh(path):
    j,B=load(path);pr=[p for m in j['meshes'] for p in m['primitives']][0]
    P=acc(j,B,pr['attributes']['POSITION']);I=acc(j,B,pr['indices']).astype(int).reshape(-1,3);return j,B,pr,P,I
def mid(c):return A([(c[:,0].min()+c[:,0].max())/2,c[0,1],(c[:,2].min()+c[:,2].max())/2])
def leg(P,I,side,ys):
    out=[];ref=None
    for y in ys:
        c=cut(P,I,y);x=np.sort(c[:,0]);g=np.diff(x);k=(len(x)//10)+np.argmax(g[len(x)//10:-(len(x)//10)]) ;s=(x[k]+x[k+1])/2
        if g[k]<.006:s=np.median(x) if ref is None else ref
        ref=s;out.append(mid(c[c[:,0]>s] if side>0 else c[c[:,0]<s]))
    return out
# ---- source motion
S=Src(C+'security.glb');SI={n:i for i,n in enumerate(S.name)};sb=S.fk(S.T,S.R)
rot=lambda M:M[...,:3,:3]/np.linalg.norm(M[...,:3,:3],axis=-2,keepdims=True)
_,_,_,SP,SF=mesh(C+'security.glb')
sleg={s:leg(SP,SF,s,(.14,.5)) for s in(1,-1)}
def source(k):
    d,F=S.clip(k);D={n:np.array([rot(f[i])@rot(sb[i]).T for f in F]) for n,i in SI.items()};pos={n:F[:,i,:3,3] for n,i in SI.items()};return d,D,pos
WALK,RUN=source(0),source(1)
# ---- people.  arm = [shoulder, elbow, wrist, fingertip]
WHO={
 'activist':dict(px=0,H=1.65,crotch=.72,prop=lambda P:ss(.10,.19,P[:,2])*ss(.80,.86,P[:,1])),
 'neighbor':dict(px=0.02,H=1.75,crotch=.75,prop=lambda P:ss(.10,.18,P[:,2])*ss(.95,1.0,P[:,1])*ss(1.4,1.33,P[:,1])),
 'organizer':dict(px=-0.08,H=1.75,crotch=.74,arm={'L':[(.15,1.40,-.08),(.30,1.31,-.02),(.38,1.41,.10),(.44,1.52,.2)]},prop=lambda P:ss(-.165,-.20,P[:,0])*ss(1.36,1.42,P[:,1])),
 'planner':dict(px=-0.02,H=1.75,crotch=.73,arm={'R':[(-.215,1.40,-.10),(-.245,1.12,-.10),(-.235,.87,-.02),(-.22,.74,.02)]},prop=lambda P:ss(.10,.07,dseg(P,A([.02,.95,.17]),A([.15,1.25,.03]))[0])*ss(-.02,.02,P[:,2])),
 'chair':dict(px=0.01,H=1.65,crotch=.68,prop=lambda P:ss(.105,.135,P[:,2])*ss(.80,.84,P[:,1])*ss(1.12,1.07,P[:,1])),
 'councilor':dict(px=0.0,H=1.65,crotch=.70,arm={'R':[(-.16,1.31,-.10),(-.205,1.05,-.10),(-.22,.85,-.06),(-.19,.67,-.02)]},prop=lambda P:ss(.10,.07,dseg(P,A([.15,1.08,.05]),A([.05,1.13,.24]))[0])*ss(.05,.09,P[:,2])),
}
BONES=['Hips','Spine','Chest','Neck','Head','UpLegL','LegL','FootL','ToeL','UpLegR','LegR','FootR','ToeR','ArmL','ForeL','HandL','ArmR','ForeR','HandR','Prop']
PAR={'Hips':None,'Spine':'Hips','Chest':'Spine','Neck':'Chest','Head':'Neck','Prop':'Chest'}
for s in'LR':PAR.update({'UpLeg'+s:'Hips','Leg'+s:'UpLeg'+s,'Foot'+s:'Leg'+s,'Toe'+s:'Foot'+s,'Arm'+s:'Chest','Fore'+s:'Arm'+s,'Hand'+s:'Fore'+s})
SRC={'Hips':'Hips','Spine':'Spine','Chest':'Spine2','Neck':'Neck','Head':'Head'}
for s,l in(('L','Left'),('R','Right')):SRC.update({'UpLeg'+s:l+'UpLeg','Leg'+s:l+'Leg','Foot'+s:l+'Foot','Toe'+s:l+'ToeBase','Arm'+s:l+'Arm','Fore'+s:l+'ForeArm','Hand'+s:l+'Hand'})
BI={b:i for i,b in enumerate(BONES)}
def rig(role):
    w=WHO[role];H=w['H'];j,B,pr,P,I=mesh(C+f'lite-{role}.glb');J={}
    pel=mid(cut(P,I,.55*H))if role in('organizer',)else None
    ring=lambda y:cut(P,I,y)
    c=ring(w['crotch']+.06);c=c[np.abs(c[:,0]-np.median(c[:,0]))<.2];pc=mid(c)
    pc[0]=w['px'];J['Hips']=A([pc[0],.555*H,pc[2]])
    feet={}
    for s,k in(('L',1),('R',-1)):
        an,kn=leg(P,I,k,(.085*H,.29*H));J['Leg'+s]=kn;J['Foot'+s]=an+A([0,-.03,0]);J['UpLeg'+s]=A([pc[0]+k*.088*H/1.75,.515*H,pc[2]])
        near=np.linalg.norm(P[:,[0,2]]-an[[0,2]],axis=1);oth=1e9
        f=P[(P[:,1]<.05)&((P[:,0]>(J.get('FootL',an)[0]+0)*0+pc[0]*0-9))]
        feet[s]=an
    mids=(feet['L'][0]+feet['R'][0])/2;foot={}
    for s,k in(('L',1),('R',-1)):
        f=P[(P[:,1]<.045)&((P[:,0]-mids)*k>0)];h=J['Foot'+s];r=(f-h)[:,[0,2]];front=r[np.argsort(np.linalg.norm(r,axis=1))[-max(4,len(r)//12):]];front=front[front[:,1]>0];d=front.mean(0);d=d/np.linalg.norm(d);L=(r@d).max()
        foot[s]=A([d[0],0,d[1]]);J['Toe'+s]=A([h[0]+d[0]*L*.62,.03,h[2]+d[1]*L*.62])
    tz=mid(cut(P,I,.80*H)[lambda c:0] if 0 else P[(np.abs(P[:,1]-.8*H)<.04)&(np.abs(P[:,0]-pc[0])<.13)])[2]
    hd=P[P[:,1]>.93*H];hc=mid(hd)
    J['Spine']=A([pc[0],.625*H,(pc[2]*2+tz)/3]);J['Chest']=A([(pc[0]+hc[0])/2,.72*H,tz]);J['Neck']=A([hc[0],.835*H,(tz+hc[2])/2]);J['Head']=A([hc[0],.875*H,hc[2]-.01]);J['Prop']=J['Chest']+A([0,0,.15])
    arm={k:A(v,float) for k,v in w.get('arm',{}).items()}
    for s,k in(('L',1),('R',-1)):
        a=arm.get(s,A([(k*.18,.80*H,tz),(k*.22,.65*H,tz),(k*.2,.6*H,tz+.1),(k*.2,.55*H,tz+.15)]));J['Arm'+s],J['Fore'+s],J['Hand'+s]=a[:3]
    # ---- weights
    n=len(P);W=np.zeros((n,len(BONES)));x,y,z=P.T
    cr=w['crotch'];leg_=ss(cr+.17,cr-.03,y)                       # hips to thigh
    hipx=pc[0]+(mids-pc[0])*ss(cr,.1,y);sidef=lambda soft:ss(-soft,soft,x-hipx)
    # below the crotch pick a side by which leg axis is closer
    dl=np.minimum(dseg(P,J['UpLegL'],J['LegL'])[0],dseg(P,J['LegL'],J['FootL'])[0]);dr=np.minimum(dseg(P,J['UpLegR'],J['LegR'])[0],dseg(P,J['LegR'],J['FootR'])[0])
    soft=.008+.05*ss(cr-.06,cr+.05,y);L=ss(-1,1,(dr-dl)/(2*soft));low=y<.13;L[low]=(x[low]>mids).astype(float)
    for s,sh in(('L',L),('R',1-L)):
        kn,an,to=J['Leg'+s],J['Foot'+s],J['Toe'+s];k=ss(kn[1]+.075,kn[1]-.075,y)
        a=ss(an[1]+.055,an[1]-.005,y);t=ss(-.025,.03,(P-to)@foot[s])*a
        g=leg_*sh;W[:,BI['UpLeg'+s]]+=g*(1-k);W[:,BI['Leg'+s]]+=g*k*(1-a);W[:,BI['Foot'+s]]+=g*k*a*(1-t);W[:,BI['Toe'+s]]+=g*k*a*t
    up=1-leg_;a=ss(J['Hips'][1],J['Spine'][1]+.07,y);b=ss(J['Spine'][1]+.03,J['Chest'][1]+.05,y);c=ss(J['Neck'][1]-.035,J['Neck'][1]+.03,y)*ss(.17,.11,np.abs(x-J['Neck'][0]));d=ss(J['Head'][1]-.02,J['Head'][1]+.04,y)*ss(.24,.17,np.abs(x-J['Neck'][0]))
    if role=='activist':  # long hair hangs over the shoulders; keep the ends with the chest
        c*=1
    W[:,0]+=up*(1-a);W[:,1]+=up*a*(1-b);W[:,2]+=up*a*b*(1-c);W[:,3]+=up*a*b*c*(1-d);W[:,4]+=up*a*b*c*d
    for s,q in arm.items():
        d0,t0=dseg(P,q[0],q[1]);d1,_=dseg(P,q[1],q[2]);d2,t2=dseg(P,q[2],q[3]);k=1 if s=='L' else -1
        m=np.maximum.reduce([ss(.115,.075,d0)*ss(.02,.35,t0),ss(.105,.075,d1),ss(.10,.075,d2)])
        if role=='organizer':m=np.maximum(m,ss(.30,.36,x)*(y>1.2));d2=d2
        if role in('planner','councilor'):edge=(.172 if role=='planner' else .150);m*=np.where(y<.80*H-.1,ss(edge-.012,edge+.012,x*k),ss(edge-.06,edge+.03,x*k))
        el=ss(-.05,.05,(P-q[1])@unit(unit(q[2]-q[1])+unit(q[1]-q[0])));wr=ss(-.03,.03,(P-q[2])@unit(unit(q[3]-q[2])+unit(q[2]-q[1])))
        W*=(1-m)[:,None];W[:,BI['Arm'+s]]+=m*(1-el);W[:,BI['Fore'+s]]+=m*el*(1-wr);W[:,BI['Hand'+s]]+=m*el*wr
    if 'prop' in w:m=w['prop'](P);W*=(1-m)[:,None];W[:,BI['Prop']]+=m
    # smooth over the welded surface so seams move together, then keep the best four
    key=np.round(P,4);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();nu=inv.max()+1;cnt=np.bincount(inv)[:,None]
    U=np.zeros((nu,len(BONES)));np.add.at(U,inv,W);U/=cnt;E=np.unique(np.sort(inv[np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]])],1),axis=0);E=E[E[:,0]!=E[:,1]]
    rigid=U[:,BI['Prop']]>.97
    for _ in range(2):
        N=np.zeros_like(U);np.add.at(N,E[:,0],U[E[:,1]]);np.add.at(N,E[:,1],U[E[:,0]]);deg=np.bincount(E.ravel(),minlength=nu)[:,None].clip(1);V=.6*U+.4*N/deg;V[rigid]=U[rigid];U=V
    W=U[inv];o=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,o,1);ww/=ww.sum(1,keepdims=True)
    # trouser legs that were modelled touching: drop the few faces that bridge them
    sd=W[:,[BI[b+'L'] for b in('UpLeg','Leg','Foot','Toe')]].sum(1)-W[:,[BI[b+'R'] for b in('UpLeg','Leg','Foot','Toe')]].sum(1)
    bad=(np.ptp(sd[I],axis=1)>(.45 if role=='chair' else 1.0))&(y[I].max(1)<cr+(-.03 if role=='chair' else .03));print('  bridging faces removed',bad.sum());I=I[~bad]
    return dict(role=role,w=w,H=H,j=j,B=B,pr=pr,P=P,I=I,J=J,foot=foot,arm=arm,o=o,ww=ww)
# ---- posing: G holds world rotations, root the hips position
def solve(R,G,root):
    J=R['J'];pos={};
    for b in BONES:
        p=PAR[b];pos[b]=root if p is None else pos[p]+G[p]@(J[b]-J[p])
    return pos
def skin(R,G,root,sel=slice(None),prop=None):
    pos=solve(R,G,root);
    if prop is not None:pos['Prop']=pos['Prop']+G['Chest']@prop
    M=np.array([G[b] for b in BONES]);T=np.array([pos[b]-G[b]@R['J'][b] for b in BONES]);P=R['P'][sel];o=R['o'][sel];w=R['ww'][sel]
    return np.einsum('nk,nkij,nj->ni',w,M[o],P)+np.einsum('nk,nki->ni',w,T[o])
def rest():return{b:np.eye(3) for b in BONES}
def ik(R,G,root,s,ankle,footrot,pole=A([0,0,1.])):
    J=R['J'];h=root+G['Hips']@(J['UpLeg'+s]-J['Hips']);u0=J['Leg'+s]-J['UpLeg'+s];l0=J['Foot'+s]-J['Leg'+s];a,b=np.linalg.norm(u0),np.linalg.norm(l0);v=ankle-h;d=min(np.linalg.norm(v),(a+b)*.9995);v=unit(v)
    pl=unit(pole-v*(pole@v));ca=np.clip((a*a+d*d-b*b)/(2*a*d),-1,1);k=h+v*a*ca+pl*a*np.sqrt(1-ca*ca);G['UpLeg'+s]=align(u0,k-h)
    G['Leg'+s]=align(l0,h+v*d-k);G['Foot'+s]=footrot;G['Toe'+s]=footrot
def cap(R,src,run):
    d,D,pos=src;J=R['J'];n=len(D['Hips']);F=[];sc=R['H']/1.75;arm=R['arm'];hold=R['role'];women=hold in('activist','chair','councilor')
    Afix={}
    for s,k in(('L',1),('R',-1)):
        an,kn=sleg[k];hip=sb[SI[('Left' if s=='L' else 'Right')+'UpLeg']][:3,3];Afix['UpLeg'+s]=align(J['Leg'+s]-J['UpLeg'+s],kn-hip);Afix['Leg'+s]=align(J['Foot'+s]+A([0,.03,0])-J['Leg'+s],an-kn);y=np.arctan2(R['foot'][s][0],R['foot'][s][2]);Afix['Foot'+s]=Afix['Toe'+s]=ry(-y+k*.12)
    for i in range(n):
        G={}
        for b in('Hips','Spine','Chest','Neck','Head'):G[b]=D[SRC[b]][i]
        # carrying something: the chest twists less, and the head stays level and looks ahead
        c=G['Chest'];G['Chest']=part(c,.62 if not arm or hold=='organizer' else .85);G['Spine']=part(G['Spine'],.8);
        if run:G['Chest']=rx(-.05)@G['Chest']
        G['Neck']=part(G['Chest'],.55);G['Head']=part(G['Chest'],.75 if hold=='organizer' else .25)
        if women:G['Hips']=part(G['Hips'],1.12)
        for b in Afix:G[b]=D[SRC[b]][i]@Afix[b]
        for s in'LR':
            if s in arm:
                q=arm[s];l='Left' if s=='L' else 'Right';u=pos[l+'ForeArm'][i]-pos[l+'Arm'][i];f=pos[l+'Hand'][i]-pos[l+'ForeArm'][i];k=1 if s=='L' else -1
                u=unit(u);u[0]=max(u[0]*k,.10)*k;f=unit(f);f[0]=max(f[0]*k,.02)*k
                if hold!='organizer':  # sleeves modelled against the jacket: keep a natural but smaller swing
                    u=unit(u*(.42 if run else .8)+A([k*.03,-1,0])*(.58 if run else .2));f=unit(f*(.55 if run else .85)+A([0,-.9,.25])*(.45 if run else .15))
                G['Arm'+s]=align(q[1]-q[0],u);G['Fore'+s]=align(q[2]-q[1],f);G['Hand'+s]=G['Fore'+s] if hold=='organizer' else align(q[3]-q[2],unit(f+A([0,-.15,0])))
            else:
                for b in('Arm','Fore','Hand'):G[b+s]=G['Chest']
        G['Prop']=G['Chest'];h=(pos['Hips'][i]-pos['Hips'].mean(0))*sc;F.append([G,J['Hips']+A([h[0],h[1],h[2]]),A([0.,(.012 if run else .004)*np.sin(4*np.pi*i/(n-1)),0])])
    fs=np.where((R['P'][:,1]<.09))[0];V=np.array([skin(R,g,r,fs) for g,r,_ in F]);low=V[:,:,1].min(1)
    if run:
        k=np.minimum(low-low.min(),1);off=np.full(n,low.min())
        # keep both flight phases, press the planted foot onto the road
        st=low<low.min()+.03;off=np.where(st,low,low.min())
    else:off=low.copy()
    e=off[:-1]
    for _ in range(2 if run else 1):e=(np.roll(e,1)+2*e+np.roll(e,-1))/4
    off=np.append(e,e[0])
    for i in range(n):F[i][1]=F[i][1]-A([0,off[i],0])
    dt=d/(n-1);v=[]
    for i in range(1,n-1):
        q=V[i,:,1]<low[i]+.012
        if low[i]<low.min()+(.02 if run else 1):v.append(-np.median(V[i+1,q,2]-V[i-1,q,2])/(2*dt))
    return d,F,float(np.median(v)*d)
def idle(R,proto=False):
    J=R['J'];n=61 if proto else 121;d=2.0 if proto else 6.0;F=[];org=R['role']=='organizer'
    for i in range(n):
        t=2*np.pi*i/(n-1);G=rest();s1=np.sin(t)
        if proto:
            p=.5-.5*np.cos(2*t);sx=.022*s1;root=J['Hips']+A([sx,-.012-.03*(1-p),0]);G['Hips']=rz(-.03*s1);G['Spine']=rx(.02+.03*(1-p))@rz(-.015*s1);G['Chest']=rx(.05*(1-p))@ry(.05*s1)@rz(.03*s1);G['Neck']=part(G['Chest'],.6);G['Head']=rx(-.05*p+.03)@ry(.06*np.sin(t+.6));pr=A([0,.085*p,.02*p])
            if org:pr=A([0,.004*p,0])
        else:
            sway=np.sin(t)*.7+np.sin(2*t+1)*.3;br=.5-.5*np.cos(2*t);root=J['Hips']+A([.02*sway,-.008-.004*abs(sway),.004*np.sin(t+1)]);G['Hips']=rz(-.028*sway)@ry(.03*np.sin(t+.5));G['Spine']=rz(.018*sway);G['Chest']=rx(-.018*br)@rz(.022*sway)@ry(-.02*np.sin(t+.5));G['Neck']=part(G['Chest'],.5);look=.30*(ss(.18,.28,i/(n-1))-ss(.45,.55,i/(n-1)))-.24*(ss(.6,.7,i/(n-1))-ss(.86,.96,i/(n-1)));look*=.25 if org else 1;G['Head']=ry(look)@rx(.02*np.sin(2*t));G['Neck']=G['Neck']@ry(look*.4);pr=A([0,.004*br,0])
        for s in'LR':
            for b in('Arm','Fore','Hand'):G[b+s]=G['Chest']
            if s in R['arm']:
                if org:
                    a=.32*np.sin(2*t+.4) if proto else .06*np.sin(2*t);G['Arm'+s]=G['Chest']@rz(a*.55);G['Fore'+s]=G['Chest']@rz(a);G['Hand'+s]=G['Fore'+s]@rz(a*.5)
                else:G['Arm'+s]=part(G['Chest'],.4)@rx(-.02*s1);G['Fore'+s]=G['Hand'+s]=G['Arm'+s]@rx(-.03*np.sin(t+.8))
            ik(R,G,root,s,J['Foot'+s],np.eye(3))
        G['Prop']=G['Chest'];F.append([G,root,pr])
    return d,F,0
def limbs(R,G,k):  # loose arms for people whose arms are free
    for s,q in R['arm'].items():
        a=k if s=='L' else -k*.7;sd=1 if s=='L' else -1;u=unit(A([sd*.75,.25+a*.4,.35*a+.1]));f=unit(A([sd*.5,.6-a*.3,.4]));B=G['Chest'];G['Arm'+s]=align(q[1]-q[0],B@u);G['Fore'+s]=align(q[2]-q[1],B@f);G['Hand'+s]=G['Fore'+s]
def air(R):
    n=19;F=[]
    for i in range(n):
        t=2*np.pi*i/(n-1);G=rest();G['Spine']=rx(.1+.1*np.sin(t));G['Chest']=rx(.2+.12*np.sin(t));G['Neck']=rx(.1);G['Head']=rx(.05-.2*np.sin(t))
        for s,p in(('L',0),('R',np.pi)):
            a=.65*np.sin(t+p);k=.75+.5*np.sin(t+p+1.2);G['UpLeg'+s]=rx(-.3-a)@rz(.12 if s=='L' else -.12);G['Leg'+s]=rx(-.3-a+k)@rz(.1 if s=='L' else -.1);G['Foot'+s]=G['Toe'+s]=G['Leg'+s]@rx(.25)
            for b in('Arm','Fore','Hand'):G[b+s]=G['Chest']
        limbs(R,G,np.sin(t));G['Prop']=G['Chest'];F.append([G,R['J']['Hips'].copy(),A([0,.05*np.sin(t),.03])])
    return .6,F,0
def getup(R):
    J=R['J'];H=R['H']/1.75;hy=J['Hips'][1];hz=J['Hips'][2];T=[0,.3,.65,1.0,1.35,1.8]
    #    hip height, hip z, hip pitch, curl, foot z, foot lift, foot pitch, arm reach
    K=A([[.155,-.55,-1.571,0,.36,.08,-1.35,0],[.155,-.55,-1.15,1.05,.14,.02,-.35,.5],[.19,-.42,-.45,1.35,.01,0,0,1],[.42,-.20,.45,.70,0,0,0,.6],[.72,-.06,.42,.30,0,0,0,.25],[hy/H-.006,0,0,0,0,0,0,0]]);f=PchipInterpolator(T,K);n=55;F=[]
    for i in range(n):
        t=1.8*i/(n-1);h,zz,pt,cu,fz,fl,fp,ar=f(t);G=rest();G['Hips']=rx(pt);G['Spine']=rx(pt+cu*.4);G['Chest']=rx(pt+cu*.85);G['Neck']=rx((pt+cu)*.8);G['Head']=rx((pt+cu)*.35 if t>.3 else pt+cu*(1-.65*t/.3) );roll=.10*np.sin(np.pi*np.clip((t-.4)/1.1,0,1));G['Hips']=rz(roll)@G['Hips'];G['Spine']=rz(roll*.7)@G['Spine']
        root=A([J['Hips'][0]+.5*roll*.3,h*H,hz+zz*H])
        for s,k in(('L',1),('R',-1)):
            for b in('Arm','Fore','Hand'):G[b+s]=G['Chest']
            if s in R['arm']:
                q=R['arm'][s];b=G['Chest'];u=unit(A([k*(.25+.1*ar),-.9,-.1-.5*ar]));g=b@unit(A([k*.1,-.9,.05-.1*ar]));up_=b@u
                for _ in range(14):  # rest the hand on the ground, never through it
                    G['Arm'+s]=align(q[1]-q[0],up_);G['Fore'+s]=align(q[2]-q[1],g);G['Hand'+s]=G['Fore'+s];pp=solve(R,G,root)
                    if (pp['Hand'+s]+G['Hand'+s]@(q[3]-q[2]))[1]>.05:break
                    up_=unit(up_+A([k*.05,.12,-.05]));g=unit(g+A([k*.05,.14,-.02]))
                e=ss(1.35,1.8,t);G['Arm'+s]=part(G['Arm'+s],1-e);G['Fore'+s]=part(G['Fore'+s],1-e);G['Hand'+s]=part(G['Hand'+s],1-e)
            stag=.10*k*np.sin(np.pi*np.clip((t-.2)/1.5,0,1))
            ik(R,G,root,s,J['Foot'+s]+A([0,fl*1.0+(0 if fp==0 else -np.sin(fp)*.03),fz*H+stag]),rx(fp),pole=G['Hips']@A([0,.0,1.])+A([0,.6,.2]))
        G['Prop']=G['Chest'];F.append([G,root,A([0,.17,-.04])*np.sin(np.pi*np.clip(t/1.5,0,1))**.7*(0 if R['role']in('planner','councilor','organizer') else 1)])
    return 1.8,F,0
def flat(R):  # the first get-up frame, stood upright, so a tumbling body can settle straight into it
    d,F,_=getup(R);G,root,pr=F[0];q=rx(np.pi/2);return .1,[[{b:q@g for b,g in G.items()},R['J']['Hips'].copy(),pr]]*2,0
def write(R,clips):
    j=json.loads(json.dumps(R['j']));B=bytearray(R['B'][:j['buffers'][0]['byteLength']])
    def add(a,ty,ct,norm=False,mm=False,target=None):
        while len(B)%4:B.append(0)
        a=np.ascontiguousarray(a);v={'buffer':0,'byteOffset':len(B),'byteLength':a.nbytes}
        if target:v['target']=target
        j['bufferViews'].append(v);B.extend(a.tobytes());q={'bufferView':len(j['bufferViews'])-1,'componentType':ct,'count':len(a),'type':ty}
        if norm:q['normalized']=True
        if mm:q['min']=[float(a.min())];q['max']=[float(a.max())]
        j['accessors'].append(q);return len(j['accessors'])-1
    [p for m in j['meshes'] for p in m['primitives']][0]['indices']=add(R['I'].astype(np.uint16).ravel(),'SCALAR',5123,target=34963)
    w=np.round(R['ww']*255).astype(int);w[:,0]+=255-w.sum(1);at=[p for m in j['meshes'] for p in m['primitives']][0]['attributes'];o=np.where(w>0,R['o'],0)
    at['JOINTS_0']=add(o.astype(np.uint8),'VEC4',5121,target=34962);at['WEIGHTS_0']=add(w.astype(np.uint8),'VEC4',5121,True,target=34962)
    N0=len(j['nodes']);J=R['J']
    for b in BONES:
        p=PAR[b];j['nodes'].append({'name':b,'translation':[float(v) for v in(J[b]-(J[p] if p else 0))]})
    for i,b in enumerate(BONES):
        if PAR[b]:j['nodes'][N0+BI[PAR[b]]].setdefault('children',[]).append(N0+i)
    ib=np.array([np.block([[np.eye(3),-J[b][:,None]],[np.zeros((1,3)),1]]).T for b in BONES],np.float32).reshape(-1,16)
    j['skins']=[{'joints':[N0+i for i in range(len(BONES))],'skeleton':N0,'inverseBindMatrices':add(ib,'MAT4',5126)}]
    mn=[i for i,x in enumerate(j['nodes'][:N0]) if 'mesh' in x][0];j['nodes'][mn]['skin']=0;j['scenes'][j.get('scene',0)]['nodes'].append(N0)
    j['animations']=[]
    for name,(d,F,stride) in clips.items():
        n=len(F);ti=add(np.linspace(0,d,n).astype(np.float32),'SCALAR',5126,mm=True);an={'name':name,'channels':[],'samplers':[]}
        def ch(node,path,val,ty):an['samplers'].append({'input':ti,'output':add(val,ty,5122 if path=='rotation' else 5126,path=='rotation'),'interpolation':'LINEAR'});an['channels'].append({'sampler':len(an['samplers'])-1,'target':{'node':N0+BI[node],'path':path}})
        for b in BONES:
            p=PAR[b];q=np.array([Ro.from_matrix(f[0][b] if p is None else f[0][p].T@f[0][b]).as_quat() for f in F])
            for i in range(1,n):
                if q[i]@q[i-1]<0:q[i]*=-1
            if np.abs(q[:,:3]).max()>1e-4:ch(b,'rotation',np.round(q*32767).astype(np.int16),'VEC4')
        ch('Hips','translation',np.array([f[1] for f in F],np.float32),'VEC3')
        pr=np.array([J['Prop']-J['Chest']+f[2] for f in F],np.float32);ch('Prop','translation',pr,'VEC3')
        ft=[solve(R,f[0],f[1])['FootL'][2]-f[1][2] for f in F];an['extras']={'stride':round(stride,4),'lead':round(int(np.argmax(ft))/max(1,n-1),4) if stride else 0};j['animations'].append(an)
    while len(B)%4:B.append(0)
    j['buffers'][0]['byteLength']=len(B);s=json.dumps(j,separators=(',',':')).encode();s+=b' '*(-len(s)%4)
    open(OUT+f"town-{R['role']}.glb",'wb').write(struct.pack('<III',0x46546C67,2,28+len(s)+len(B))+struct.pack('<II',len(s),0x4E4F534A)+s+struct.pack('<II',len(B),0x004E4942)+bytes(B))
if __name__=='__main__':
    import pickle;ALL={}
    for r in WHO:
        R=rig(r);cl={'Idle':idle(R),'Walk':cap(R,WALK,False),'Run':cap(R,RUN,True),'Protest':idle(R,True),'Air':air(R),'Flat':flat(R),'GetUp':getup(R)};write(R,cl)
        print(r,'stride walk',round(cl['Walk'][2],2),'run',round(cl['Run'][2],2),os.path.getsize(OUT+f'town-{r}.glb')//1024,'KB',{k:v.round(2).tolist() for k,v in R['J'].items() if k in('Hips','LegL','FootL','ToeL','LegR','FootR','ToeR','Head')})
