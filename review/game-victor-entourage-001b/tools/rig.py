"""Step 2 of 2. blender -b --factory-startup --python rig.py -- WORKDIR NAME OUTDIR
Skeleton, skin weights and clips for a companion prepared by prep.py. Blender axes: Z up, the face looks to -Y, the person's left is +X.
Walk: the project's own capture (cms/cast/security.glb), retargeted, feet locked to the floor. Idle, TurnLeft, TurnRight, Greet: written here."""
import bpy,sys,os,json,math
import numpy as np
from mathutils import Matrix,Vector
wd,name,out=sys.argv[-3:];here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here)
from people import WHO
C=WHO[name];A=np.array;FPS=30
bpy.ops.wm.open_mainfile(filepath=f'{wd}/{name}-prep.blend');S=bpy.context.scene;S.render.fps=FPS
L=[bpy.data.objects[f'LOD{i}'] for i in range(3)]
if 'shift' in C:
    for q in L:q.data.transform(Matrix.Translation((C['shift'],0,0)))
def parts(me):
    """Number of the connected piece each point belongs to."""
    p=list(range(len(me.vertices)))
    def f(i):
        while p[i]!=i:p[i]=p[p[i]];i=p[i]
        return i
    for e in me.edges:
        a,b=f(e.vertices[0]),f(e.vertices[1])
        if a!=b:p[a]=b
    return np.array([f(i) for i in range(len(p))])
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def unit(v):v=A(v,float);return v/np.linalg.norm(v)
def rv(a,t):return A(Matrix.Rotation(float(t),3,Vector(a)))
rx=lambda t:rv((1,0,0),t);ry=lambda t:rv((0,1,0),t);rz=lambda t:rv((0,0,1),t)      # rx +: a standing bone leans forward, a hanging one swings back
def align(a,b):return A(Vector(a).rotation_difference(Vector(b)).to_matrix())
def part(M,k):
    q=Matrix(M).to_quaternion();ax,an=q.to_axis_angle();an=(an+math.pi)%(2*math.pi)-math.pi;return rv(ax,an*k)
# ---- skeleton
J={k:A(v,float) for k,v in C['joints'].items()}
for k in list(J):
    if k.endswith('L') and k[:-1]+'R' not in J:J[k[:-1]+'R']=J[k]*A([-1,1,1])
PAR={'Root':None,'Hips':'Root','Spine':'Hips','Chest':'Spine','Neck':'Chest','Head':'Neck'}
for s in'LR':PAR.update({'Clav'+s:'Chest','Arm'+s:'Clav'+s,'Fore'+s:'Arm'+s,'Hand'+s:'Fore'+s,'UpLeg'+s:'Hips','Leg'+s:'UpLeg'+s,'Foot'+s:'Leg'+s,'Toe'+s:'Foot'+s})
PAR.update(C.get('extra',{}));BONES=list(PAR);J['Root']=A([0,0,0.])
TIP={'Head':'HeadTop','HandL':'TipL','HandR':'TipR','ToeL':'ToeEndL','ToeR':'ToeEndR',**C.get('tips',{})}
NEXT={'Hips':'Spine','Spine':'Chest','Chest':'Neck','Neck':'Head'}
for s in'LR':NEXT.update({'Clav'+s:'Arm'+s,'Arm'+s:'Fore'+s,'Fore'+s:'Hand'+s,'UpLeg'+s:'Leg'+s,'Leg'+s:'Foot'+s,'Foot'+s:'Toe'+s})
NEXT.update(C.get('next',{}))
ad=bpy.data.armatures.new(name);arm=bpy.data.objects.new(name,ad);S.collection.objects.link(arm)
bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=arm;arm.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for b in BONES:
    e=ad.edit_bones.new(b);e.head=J[b];e.tail=J[TIP[b]] if b in TIP else J[NEXT[b]] if b in NEXT else J[b]+A([0,0,.15])
    if PAR[b]:e.parent=ad.edit_bones[PAR[b]]
    e.use_deform=b not in('Root',)+tuple(C.get('late',()))
bpy.ops.object.mode_set(mode='OBJECT')
if 'surgery' in C:
    for q in L:C['surgery'](q,J)
# ---- weights: bone heat on the close model, a few rules for clothing, smoothed over the surface, four per point
BI={b:i for i,b in enumerate(BONES)}
RAW=[]
def weigh(o,like=None):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);arm.select_set(True);bpy.context.view_layer.objects.active=arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO' if like is None else 'ARMATURE')
    me=o.data;P=A([v.co[:] for v in me.vertices]);n=len(P);Wt=np.zeros((n,len(BONES)));gi={g.index:BI.get(g.name) for g in o.vertex_groups}
    for v in me.vertices:
        for g in v.groups:
            if gi[g.group] is not None:Wt[v.index,gi[g.group]]=g.weight
    if like is None:RAW[:]=[P.copy(),Wt.copy()]
    else:   # a lighter level starts from the close model's weights at the nearest point
        from mathutils.kdtree import KDTree
        k=KDTree(len(RAW[0]))
        for i,c in enumerate(RAW[0]):k.insert(c,i)
        k.balance();Wt=RAW[1][[k.find(c)[1] for c in P]].copy()
    print('unweighted',int((Wt.sum(1)<.01).sum()));C['part']=parts(me)
    E=A([e.vertices[:] for e in me.edges]);deg=np.bincount(E.ravel(),minlength=n)[:,None].clip(1)
    def smooth(U,k,f=.5):
        for _ in range(k):
            N=np.zeros_like(U);np.add.at(N,E[:,0],U[E[:,1]]);np.add.at(N,E[:,1],U[E[:,0]]);U=(1-f)*U+f*N/deg
        return U
    Wt/=Wt.sum(1,keepdims=True).clip(1e-6);Wt=C['weights'](P,Wt,BI,ss,smooth,J);Wt=smooth(Wt,3)
    Wt=C['after'](P,Wt,BI,ss,smooth,J) if 'after' in C else Wt
    idx=np.argsort(-Wt,1)[:,:4];w4=np.take_along_axis(Wt,idx,1);w4/=w4.sum(1,keepdims=True)
    o.vertex_groups.clear();vg=[o.vertex_groups.new(name=b) for b in BONES]
    for i in range(n):
        for b,w in zip(idx[i],w4[i]):
            if w>.004:vg[b].add([i],float(w),'REPLACE')
    return P,idx,w4
P,idx,w4=weigh(L[0]);o=L[0];INSIDE=C['inside'](P) if 'inside' in C else None
for q in L[1:]:
    if C.get('own_weights'):weigh(q,L[0]);continue
    q.vertex_groups.clear();m=q.modifiers.new('t','DATA_TRANSFER');m.object=o;m.use_vert_data=True;m.data_types_verts={'VGROUP_WEIGHTS'};m.vert_mapping='POLYINTERP_NEAREST'
    for b in BONES:q.vertex_groups.new(name=b)
    bpy.ops.object.select_all(action='DESELECT');q.select_set(True);bpy.context.view_layer.objects.active=q;bpy.ops.object.modifier_apply(modifier='t')
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL',limit=4);bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL',lock_active=False)
    q.parent=arm;q.modifiers.new('Armature','ARMATURE').object=arm
# ---- posing. G: each bone's world turn away from the rest pose; root: where the hips are
def rest():return{b:np.eye(3) for b in BONES}
def solve(G,root):
    pos={'Root':np.zeros(3),'Hips':root}
    for b in BONES:
        if b not in pos:p=PAR[b];pos[b]=pos[p]+G[p]@(J[b]-J[p])
    return pos
def yaw_of(R,f):
    g=R@f;return math.atan2(g[1],g[0])-math.atan2(f[1],f[0])
def ik(G,root,s,ankle,R,toe=None,pole=None):
    h=root+G['Hips']@(J['UpLeg'+s]-J['Hips']);u0=J['Leg'+s]-J['UpLeg'+s];l0=J['Foot'+s]-J['Leg'+s];a,b=np.linalg.norm(u0),np.linalg.norm(l0);v=ankle-h;dd=np.linalg.norm(v);d=min(dd,(a+b)*.9985);over=max(0,dd-d);v=unit(v)
    f=unit(G['Hips']@A([0,-1,0])+R@FWD[s]) if pole is None else pole;pl=unit(f-v*(f@v));ca=np.clip((a*a+d*d-b*b)/(2*a*d),-1,1);k=h+v*a*ca+pl*a*math.sqrt(1-ca*ca)
    hy=yaw_of(G['Hips'],A([0,-1,0.]));fy=(yaw_of(R,FWD[s])-hy+math.pi)%(2*math.pi)-math.pi;Ru,Rl=rz(hy+.2*fy),rz(hy+.7*fy)
    G['UpLeg'+s]=align(Ru@u0,k-h)@Ru;G['Leg'+s]=align(Rl@l0,h+v*d-k)@Rl;G['Foot'+s]=R;G['Toe'+s]=R if toe is None else toe
    return over
SOLE={};FWD={}
for s,k in(('L',1),('R',-1)):
    near=np.nonzero((P[:,2]<.03)&(P[:,0]*k>0))[0];q=P[near];c=q.mean(0);u,_,vt=np.linalg.svd((q-c)[:,:2],full_matrices=False);d=vt[0] if vt[0][1]<0 else -vt[0];FWD[s]=A([d[0],d[1],0]);SOLE[s]=(q,idx[near],w4[near])
print('toe out',{s:round(math.degrees(math.atan2(f[0],-f[1])),1) for s,f in FWD.items()})
def sole(G,pos,s):
    q,ix,w=SOLE[s];M=A([G[b] for b in BONES]);t=A([pos[b]-G[b]@J[b] for b in BONES]);return np.einsum('nk,nkij,nj->ni',w,M[ix],q)+np.einsum('nk,nki->ni',w,t[ix])
ST=C['stance'];stand={};turn0={}
for s,k in(('L',1),('R',-1)):
    a=math.atan2(FWD[s][0],-FWD[s][1]);turn0[s]=rz(math.radians(ST['toe'])*k-a);stand[s]=A([k*ST['width'],J['Foot'+s][1]+ST.get('y',0),J['Foot'+s][2]])
DROP=ST['drop']
def arms(G,lift=0,sw=0):
    for s,k in(('L',1),('R',-1)):
        B=G['Chest'];G['Clav'+s]=B;G['Arm'+s]=B@rx(-.03+sw*k)@ry(k*ST['arm'])@rz(0);G['Fore'+s]=G['Arm'+s]@rx(ST['elbow']);G['Hand'+s]=G['Fore'+s]@rx(ST.get('hand',.04))
def stood(t,T=6.0):
    """Quiet standing at time t of a T second loop: breath, a slow shift of weight, a look to each side."""
    p=2*math.pi*t/T;G=rest();sw=.75*math.sin(p)+.25*math.sin(2*p+1)-.25*math.sin(1);br=.5-.5*math.cos(3*p if T>5 else 2*p);u=t/T
    look=.34*(ss(.16,.26,u)-ss(.42,.52,u))-.28*(ss(.58,.68,u)-ss(.84,.94,u));dip=.10*(ss(.5,.56,u)-ss(.6,.68,u))
    root=J['Hips']+A([.022*sw,ST.get('lean',0),-DROP-.003*abs(sw)]);G['Hips']=ry(.026*sw)@rz(.02*sw);G['Spine']=ry(-.012*sw)@rx(-.01);G['Chest']=rx(-.012*br)@ry(-.022*sw)@rz(.05*look);G['Neck']=rz(.4*look)@rx(.3*dip);G['Head']=rz(look)@rx(dip+.006*br)@ry(-.01*sw)
    arms(G);br_=.012*br
    for s,k in(('L',1),('R',-1)):G['Clav'+s]=G['Chest']@ry(-k*br_);G['Arm'+s]=G['Clav'+s]@ry(k*(ST['arm']+br_))@rx(-.02+.012*math.sin(p+k));G['Fore'+s]=G['Arm'+s]@rx(ST['elbow']+.015*math.sin(p+1+k));G['Hand'+s]=G['Fore'+s]@rx(ST.get('hand',.04))
    for s in'LR':ik(G,root,s,stand[s],turn0[s])
    return G,root
def cloth(F,loop):C['cloth'](F,loop,globals())
def idle():return[stood(i/FPS) for i in range(181)],True,{}
def blend(a,b,k):return part(b@a.T,k)@a
def greet():
    """A small courteous nod while the right hand opens towards the guest, then back to standing."""
    F=[];n=105
    for i in range(n):
        t=i/(n-1);G,root=stood(0);e=ss(.04,.34,t)*(1-ss(.66,.96,t));nd=ss(.14,.34,t)*(1-ss(.44,.66,t));late=ss(.10,.38,t)*(1-ss(.68,.98,t))
        G['Spine']=rx(.05*nd)@G['Spine'];G['Chest']=rz(-.07*e)@rx(.10*nd)@G['Chest'];G['Neck']=rx(.17*nd)@G['Neck'];G['Head']=rz(-.06*e)@rx(.28*nd)@G['Head']
        B=G['Chest'];
        for b in('Clav','Arm','Fore','Hand'):G[b+'L']=B@G[b+'L']
        q=C['greet'];u=B@align(J['ForeR']-J['ArmR'],q['upper']);f=B@rv(q['fore'],q['roll']*.45)@align(J['HandR']-J['ForeR'],q['fore']);h=B@rv(q['hand'],q['roll'])@align(J['TipR']-J['HandR'],q['hand'])
        for b,g,k in(('ArmR',u,e),('ForeR',f,ss(0,1,.75*e+.25*late)),('HandR',h,ss(0,1,.6*e+.4*late))):G[b]=blend(B@G[b],g,k)
        G['ClavR']=B@ry(.05*e)
        for s in'LR':ik(G,root,s,stand[s],turn0[s])
        F.append((G,root))
    return F,False,{}
def turn(sign):
    """A quarter turn on the spot in three steps. The Root bone carries the 90 degrees; feet stay where they are put down."""
    n=52;Y=sign*math.pi/2;a,b=('L','R') if sign>0 else('R','L');F=[]
    plan={a:[(.06,.34,0,.62),(.70,.94,.62,1)],b:[(.36,.66,0,1)]}
    for i in range(n):
        t=i/(n-1);body=ss(.06,.90,t);yaw=Y*body;G,root=stood(0);lead=Y*.22*math.sin(math.pi*ss(.0,.8,t));G0=dict(G);R=rz(yaw);over=0
        sup=(ss(.02,.14,t)-ss(.30,.42,t))*(-1 if a=='L' else 1)+(ss(.32,.44,t)-ss(.60,.72,t))*(1 if a=='L' else -1)+(ss(.64,.76,t)-ss(.88,1.,t))*(-1 if a=='L' else 1)
        loc=root+A([.032*sup,0,-.014*math.sin(math.pi*ss(0,1,t))]);root=R@loc
        for k,m in(('Hips',0),('Spine',.15),('Chest',.35),('Neck',.8),('Head',1.15)):G[k]=R@rz(lead*m)@ry((.03 if k=='Hips' else -.01)*sup)@G[k]
        for s in'LR':
            sw=.10*math.sin(2*math.pi*t)*(1 if s=='L' else -1)*sign
            for q in('Clav','Arm','Fore','Hand'):G[q+s]=G['Chest']@rx(0 if q=='Clav' else sw*(.5 if q=='Arm' else .8))@G0[q+s]
        for s in(a,b):
            y=0;lift=0;tip=0
            for t0,t1,y0,y1 in plan[s]:
                if t>=t0:k=ss(t0,t1,t);y=y0+(y1-y0)*k;lift=.055*math.sin(math.pi*k)**1.0;tip=.22*math.sin(2*math.pi*min(1,k*1.0))*(.5 if k>.5 else 1)
            Q=rz(Y*y);an=Q@(stand[s]*A([1,1,0]))+A([0,0,stand[s][2]+lift]);fr=Q@turn0[s]@rv(np.cross(FWD[s],[0,0,1]),-tip*(lift>.001))
            ik(G,root,s,an,fr);an=an+A([0,0,max(0,(.002 if lift>.001 else 0)-sole(G,solve(G,root),s)[:,2].min())]);over=max(over,ik(G,root,s,an,fr))
        G['Root']=R;F.append((G,root))
    return F,False,{'yaw_degrees':90*sign}
def walk():
    c=json.load(open(here+'/../source/walk-capture.json'));D={k:A(v) for k,v in c['rot'].items()};pos={k:A(v) for k,v in c['pos'].items()};r0={k:A(v) for k,v in c['rest'].items()};n=len(D['Hips']);Wc=C['walk'];F=[]
    side={'L':'Left','R':'Right'};sc=(J['UpLegL'][2])/(r0['LeftUpLeg'][2]);dt=c['duration']/(n-1)
    mx=pos['Hips'].mean(0)
    for i in range(n):
        G=rest();G['Hips']=D['Hips'][i];G['Spine']=part(D['Spine'][i],.9);G['Chest']=part(D['Spine2'][i],Wc['chest']);G['Neck']=part(G['Chest'],.45);G['Head']=part(G['Chest'],.15)
        for s,k in(('L',1),('R',-1)):
            l=side[s];G['Clav'+s]=part(D[l+'Shoulder'][i],.5)
            for b,x,y,tx,ty in(('Arm',l+'Arm',l+'ForeArm','Arm','Fore'),('Fore',l+'ForeArm',l+'Hand','Fore','Hand')):
                al=align(J[ty+s]-J[tx+s],r0[y]-r0[x]);G[b+s]=D[x][i]@al
            # sleeves need room: swing in the fore-and-aft plane, a little away from the body
            B=part(G['Chest'],.5)
            for b,nx in(('Arm','Fore'),('Fore','Hand')):
                v0=J[nx+s]-J[b+s];v=unit(G[b+s]@v0);v=A([0,v[1]*Wc['swing'],v[2]]);v=unit(v);out_=Wc['out'] if b=='Arm' else Wc['outf'];v=unit(v+A([k*out_,0,0]));G[b+s]=align(v0,v)
            G['Hand'+s]=G['Fore'+s]@rx(.05)
            for b,x,y,ty in(('UpLeg',l+'UpLeg',l+'Leg','Leg'),('Leg',l+'Leg',l+'Foot','Foot')):
                v0=J[ty+s]-J[b+s];al=align(v0,r0[y]-r0[x]);G[b+s]=D[x][i]@al
            k_=Wc.get('stride',1)
            for b,x in(('UpLeg','UpLeg'),('Leg','Leg')):G[b+s]=part(D[l+x][i],k_)@(D[l+x][i].T@G[b+s])
            G['Foot'+s]=part(D[l+'Foot'][i],k_)@turn0[s];G['Toe'+s]=part(D[l+'ToeBase'][i],k_)@turn0[s]
        h=(pos['Hips'][i]-mx)*sc;F.append([G,J['Hips']+A([h[0],0,h[2]])])
    def soles():
        return{s:A([sole(G,solve(G,r),s) for G,r in F]) for s in'LR'}
    V=soles();low={s:V[s][:,:,2].min(1) for s in'LR'};g=np.minimum(low['L'],low['R']);e=g[:-1]
    for _ in range(2):e=(np.roll(e,1)+2*e+np.roll(e,-1))/4
    e=np.append(e,e[0])
    for i in range(n):F[i][1]=F[i][1]-A([0,0,e[i]+Wc['drop']])
    V=soles();m=n-1
    foot={s:A([solve(G,r)['Foot'+s] for G,r in F])[:m] for s in'LR'}
    con={};vel={}
    for s in'LR':
        z=V[s][:m,:,2];z=z-np.minimum(z.min(1),.03)[:,None]*0;lo=z.min(1);ve=[]
        for i in range(m):
            q=(V[s][i,:,2]<lo[i]+.008)&(V[s][(i+1)%m,:,2]<lo[(i+1)%m]+.008)
            d=V[s][(i+1)%m]-V[s][i];ve.append(d[q].mean(0)[:2] if q.any() else d.mean(0)[:2])
        ve=A(ve);vel[s]=ve
        other='R' if s=='L' else 'L';lo2=V[other][:m,:,2].min(1)
        # planted: the foot moves back with the floor and is close to it
        con[s]=(lo<.02+min(0,0)+lo.min())&(ve[:,1]>0)
    sp=float(np.median(np.concatenate([vel[s][con[s],1] for s in'LR'])));print('contact frames',{s:int(con[s].sum()) for s in'LR'},'of',m,'speed',round(sp/dt,3),'m/s')
    new={s:foot[s].copy() for s in'LR'}
    for s in'LR':
        k=con[s];start=[i for i in range(m) if k[i] and not k[i-1]];runs=[]
        for a0 in start:
            r=[a0]
            while k[(r[-1]+1)%m] and len(r)<m:r.append((r[-1]+1)%m)
            runs.append(r)
        r=max(runs,key=len);res=np.zeros((m,3));seq=[(r[0]+i)%m for i in range(m)];c_=np.zeros(3);acc=[c_.copy()]
        for i in r:c_=c_-A([vel[s][i,0],vel[s][i,1]-sp,0]);acc.append(c_.copy())
        acc=A(acc);ns=len(acc);acc-=acc[:ns].mean(0)
        for q in range(m):
            if q<ns:res[seq[q]]=acc[q]
            else:u=ss(0,1,(q-ns+1)/(m-ns+1));res[seq[q]]=acc[-1]*(1-u)+acc[0]*u
        lo=V[s][:m,:,2].min(1);zc=np.zeros(m)
        for q in range(ns):zc[seq[q]]=-lo[seq[q]]
        for q in range(ns,m):u=ss(0,1,(q-ns+1)/(m-ns+1));zc[seq[q]]=max(-lo[seq[ns-1]]*(1-u)-lo[seq[0]]*u,.032*math.sin(math.pi*(q-ns+1)/(m-ns+1))**.5-lo[seq[q]])
        res[:,2]=zc;new[s]+=res;print(s,'planted',ns,'largest correction m',np.abs(res).max(0).round(3))
        off=new[s][:,0].mean();new[s][:,0]+=(Wc['width']*(1 if s=='L' else -1)-off)
    hold={s:[i for i in range(m) if con[s][i]] for s in'LR'}
    for it in range(8):
        over=0
        for i in range(n):
            for s in'LR':over=max(over,ik(F[i][0],F[i][1],s,new[s][i%m],F[i][0]['Foot'+s],F[i][0]['Toe'+s]))
        V=soles();left=0
        for s in'LR':   # measure the finished pose and take out what slide is left, sharing the closing error over the swing
            k=con[s];a0=next(i for i in range(m) if k[i] and not k[i-1]);ns=1
            while k[(a0+ns)%m]:ns+=1
            c_=np.zeros(2);acc=[c_.copy()]
            for q in range(ns):
                i=(a0+q)%m;v0,v1=V[s][i],V[s][(i+1)%m];g=(v0[:,2]<v0[:,2].min()+.008)&(v1[:,2]<v1[:,2].min()+.008);d=(v1-v0)[g].mean(0) if g.any() else A([0,sp,0]);e_=A([d[0],d[1]-sp]);left=max(left,np.abs(e_).max());c_=c_-e_;acc.append(c_.copy())
            acc=A(acc);acc-=acc[:ns].mean(0)
            for q in range(m):
                i=(a0+q)%m;u=ss(0,1,(q-ns)/(m-ns)) if q>ns else 0
                new[s][i,:2]+=acc[q] if q<=ns else acc[-1]*(1-u)+acc[0]*u
                lo=V[s][i,:,2].min()
                if q<ns:new[s][i,2]-=lo
                elif lo<.002:new[s][i,2]+=.002-lo
        if it in(0,7):print('contact: pass',it,'largest slide per frame, mm',round(left*1000,1))
    V=soles()
    print('contact: leg short of reach by mm',round(over*1000,1))
    F[-1]=[dict(F[0][0]),F[0][1].copy()]
    return[tuple(f) for f in F],True,{'speed_mps':round(sp/dt,3),'stride_m':round(sp*m,3),'contact':{s:np.nonzero(con[s])[0].tolist() for s in'LR'}}
CL={};meta={}
for nm,fn in(('Idle',idle),('Walk',walk),('TurnLeft',lambda:turn(1)),('TurnRight',lambda:turn(-1)),('Greet',greet)):
    F,loop,info=fn();cloth(F,loop);CL[nm]=(F,loop);meta[nm]={'frames':len(F),'seconds':round((len(F)-1)/FPS,3),'loop':loop,**info}
# ---- keys
RB={b:arm.data.bones[b].matrix_local.to_3x3() for b in BONES}
for b in arm.pose.bones:b.rotation_mode='QUATERNION'
arm.animation_data_create();dur=json.load(open(here+'/../source/walk-capture.json'))['duration'];dur=round(dur*FPS)/FPS
for nm,(F,loop) in CL.items():
    act=bpy.data.actions.new(nm);act.use_fake_user=True;arm.animation_data.action=act;last={}
    for i,(G,root) in enumerate(F):
        fr=i if nm!='Walk' else i*dur*FPS/(len(F)-1)
        for b in BONES:
            p=PAR[b];W=Matrix(G[b])@RB[b];W0=(Matrix(G[p])@RB[p]) if p else Matrix.Identity(3);B0=(RB[p].inverted()@RB[b]) if p else RB[b]
            q=(B0.inverted()@W0.inverted()@W).to_quaternion()
            if b in last and last[b].dot(q)<0:q.negate()
            last[b]=q;pb=arm.pose.bones[b];pb.rotation_quaternion=q;pb.keyframe_insert('rotation_quaternion',frame=fr,group=b)
            if b=='Hips':
                pb.location=RB['Hips'].inverted()@(Matrix(G['Root']).inverted()@Vector(root)-Vector(J['Hips']));pb.keyframe_insert('location',frame=fr,group=b)
    fc=[c for l in act.layers for st in l.strips for cb in st.channelbags for c in cb.fcurves]
    for c in fc:
        for k in c.keyframe_points:k.interpolation='LINEAR'
    act.use_frame_range=True;act.frame_start=0;act.frame_end=len(F)-1 if nm!='Walk' else dur*FPS
meta['Walk']['seconds']=round(dur,3)
if INSIDE:   # do the legs stay inside the dress? From every hidden leg point a level ray outwards must meet cloth.
    from mathutils.bvhtree import BVHTree
    legs=np.logical_or(*INSIDE.values());tri=[tuple(f.vertices) for f in o.data.polygons if not legs[f.vertices[0]]];chk=np.nonzero(legs&(P[:,2]>.36))[0]
    for nm,(F,_) in CL.items():
        worst=0;tot=0;seen=[]
        for G,root in F[::2 if nm=='Walk' else 6]:
            pos=solve(G,root);M=A([G[b] for b in BONES]);t=A([pos[b]-G[b]@J[b] for b in BONES]);Q=np.einsum('nk,nkij,nj->ni',w4,M[idx],P)+np.einsum('nk,nki->ni',w4,t[idx])
            tree=BVHTree.FromPolygons(Q.tolist(),tri);hem=pos['Hips']+G['Hips']@(A([0,0,.36])-J['Hips']);c=pos['Hips'];out_=0;m_=0
            for i in chk:
                if Q[i,2]<hem[2]:continue
                d=A([Q[i,0]-c[0],Q[i,1]-c[1],0]);d/=max(1e-6,np.linalg.norm(d));m_+=1;hit=tree.ray_cast(Vector(Q[i]),Vector(d),.6)[0] is None;out_+=hit;seen+=[(round(float(P[i,2]),2),round(float(Q[i,2]-hem[2]),2))] if hit else []
            worst=max(worst,out_);tot+=m_
        meta[nm]['leg_points_outside_dress']=int(worst);print('dress',nm,'leg points outside, worst frame',worst,'tested',tot,sorted(set(seen))[:8])
# ---- materials and export
def repaint(q,img,rule):
    """Recolour part of a baked picture by where its triangles are on the body."""
    w,h=img.size;X=np.empty(w*h*4,np.float32);img.pixels.foreach_get(X);X=X.reshape(h,w,4);uv=q.data.uv_layers[0].data;vs=q.data.vertices;hit=0
    for f in q.data.polygons:
        if rule['where'](f.center):
            t=A([uv[i].uv[:] for i in f.loop_indices])*[w,h];lo=np.maximum(np.floor(t.min(0)-3),0).astype(int);up=np.minimum(np.ceil(t.max(0)+3),[w,h]).astype(int)
            if (up<=lo).any() or (up-lo).max()>w*.08:continue   # never a face that spans the picture
            c=X[lo[1]:up[1],lo[0]:up[0],:3];m=rule['what'](c);hit+=int(m.sum());c[m]=rule['to'](c[m])
    img.pixels.foreach_set(X.ravel());img.update();return hit
SIZE=[(2048,1024,512),(1024,512,256),(512,256,None)]
for i,q in enumerate(L):
    m=q.data.materials[0];m.name=f'{C["file"]} material';N=m.node_tree;T=N.nodes;b=[x for x in T if x.type=='BSDF_PRINCIPLED'][0]
    if 'repaint' in C:print('repainted points',repaint(q,T['color'].image,C['repaint']))
    for key,sz in zip(('color','normal','rough'),SIZE[i]):
        g=T[key].image
        if sz is None:continue
        if g.size[0]!=sz:g.scale(sz,sz)
        g.pack()
    N.links.new(T['color'].outputs[0],b.inputs['Base Color']);b.inputs['Metallic'].default_value=0
    if SIZE[i][2]:
        x=T.new('ShaderNodeSeparateColor');N.links.new(T['rough'].outputs[0],x.inputs[0]);N.links.new(x.outputs['Green'],b.inputs['Roughness'])
    else:b.inputs['Roughness'].default_value=.62
    nm_=T.new('ShaderNodeNormalMap');N.links.new(T['normal'].outputs[0],nm_.inputs[1]);N.links.new(nm_.outputs[0],b.inputs['Normal']);T.remove(T['metal'])
    if i==2 and not SIZE[i][2]:T.remove(T['rough'])
    q.name=q.data.name=C['label'] if i==0 else f'{C["label"]} LOD{i}'
arm.name=C['file'];arm['clips']=json.dumps(meta);arm.animation_data.action=bpy.data.actions['Idle'];S.frame_start=0;S.frame_end=180;S.frame_set(0)
for i,q in enumerate(L):q.hide_render=q.hide_viewport=i>0
bpy.ops.outliner.orphans_purge(do_recursive=True);os.makedirs(out,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=f'{wd}/{C["file"]}.blend',compress=True)
for i,q in enumerate(L):
    for z in L:z.hide_viewport=z is not q
    bpy.ops.object.select_all(action='DESELECT');q.hide_set(False);q.select_set(True);arm.select_set(True);bpy.context.view_layer.objects.active=arm
    f=f'{out}/{C["file"]}{"" if i==0 else f"-lod{i}"}.glb'
    bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_animation_mode='ACTIONS',export_image_format='JPEG',export_image_quality=86,export_jpeg_quality=86,export_force_sampling=True,export_frame_range=False,export_optimize_animation_size=True,export_def_bones=False,export_extras=True,export_influence_nb=4,export_yup=True)
    print('GLB',os.path.basename(f),os.path.getsize(f))
json.dump(meta,open(f'{wd}/{C["file"]}-clips.json','w'),indent=1);print('DONE')
