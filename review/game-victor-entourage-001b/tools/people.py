"""Measured joints (metres, Blender axes) and the few rules each companion needs. Left side only: the right is mirrored."""
import math
import numpy as np
A=np.array
def sash_weights(P,W,B,ss,smooth,J):
    x,y,z=P.T
    # the hands and sleeves take nothing from the legs or hips, the body nothing from the forearms
    far=ss(.215,.245,np.abs(x))*ss(1.30,1.20,z)*ss(.70,.74,z)
    for s,k in(('L',1),('R',-1)):
        side=(x*k>0);armb=[B[b+s] for b in('Clav','Arm','Fore','Hand')]
        m=far*side;keep=W[:,armb].sum(1).clip(1e-6);W2=np.zeros_like(W);W2[:,armb]=W[:,armb]/keep[:,None];ok=keep>.02;W=np.where((ok)[:,None],W*(1-m[:,None])+W2*m[:,None],W)
        body=ss(.19,.16,np.abs(x))*ss(1.30,1.2,z);W[:,[B['Fore'+s],B['Hand'+s]]]*=(1-body)[:,None]
    # no weight may cross to the other leg
    for s,k in(('L',1),('R',-1)):
        m=ss(-.02,.02,x*k)*ss(.80,.70,z)+ss(.9,.7,z)*0;low=ss(.80,.72,z);f=1-low*(1-ss(-.012,.012,x*k))
        W[:,[B[b+s] for b in('UpLeg','Leg','Foot','Toe')]]*=f[:,None]
    W=W/W.sum(1,keepdims=True).clip(1e-6);m=(ss(.70,.78,z)*ss(1.12,1.04,z)*ss(.215,.20,np.abs(x)))[:,None]   # the jacket's skirt bends as one cloth
    return W*(1-m)+smooth(W,14)*m
def sash_after(P,W,B,ss,smooth,J):
    x,y,z=P.T
    m=ss(.018,.034,x)*ss(.192,.178,x)*ss(1.10,1.04,z)*ss(.585,.60,z)*np.where(z>.76,ss(-.143,-.150,y),ss(-.118,-.130,y));m=smooth(m[:,None],1)[:,0]
    low=ss(.95,.80,z);W=W*(1-m)[:,None];W[:,B['SashA']]+=m*(1-low);W[:,B['SashB']]+=m*low;return W
def sash_cloth(F,loop,g):
    """The sash hangs from the knot, is pushed forward by the left thigh and lags a little behind it."""
    a=[]
    for G,r in F:
        d=G['Hips'].T@G['UpLegL']@A([0,0,-1.]);a.append(max(0,math.atan2(-d[1],-d[2])))
    a=A(a);b=a.copy()
    for i in range(len(a)*(2 if loop else 1)):
        k=i%len(a);q=b[k-1] if(k or loop) else a[0];b[k]=q+(a[k]-q)*.45
    u=np.maximum(a*.92,b)
    for i,(G,r) in enumerate(F):
        G['SashA']=G['Hips']@g['rx'](-u[i]*.72);G['SashB']=G['Hips']@g['rx'](-u[i]*.50)
def skin_tone(c):return (c[...,0]>.16)&(c[...,0]>c[...,2]*1.25)
def leather(c):return np.clip(c.mean(-1,keepdims=True)*.16,.02,.10)*A([1,.98,.96])
PAN={'SkirtF':0,'SkirtFL':45,'SkirtL':90,'SkirtBL':135,'SkirtB':180,'SkirtBR':225,'SkirtR':270,'SkirtFR':315}   # heading of each panel, 0 is the front
WAIST,HEM,UNDER=.99,.27,.31
def share(f):
    """How much each of the two panels beside a heading carries of the cloth there, and how squarely it faces that way."""
    n=list(PAN);a=[PAN[q] for q in n];i=max(range(len(a)),key=lambda q:(-((f-a[q])%360)));j=(i+1)%len(a);t=((f-a[i])%360)/((a[j]-a[i])%360);g=lambda u:u*u*(3-2*u);c=lambda q:math.cos(math.radians(f-a[q]))
    return{n[i]:(g(1-t),c(i)),n[j]:(g(t),c(j))}
def out_of(a):a=math.radians(a);return A([math.sin(a),-math.cos(a),0])
def radius(z,a):
    """Dress half width at a height, measured from the model: wider to the sides than front to back."""
    k=np.clip((WAIST-z)/(WAIST-HEM),0,1);s=abs(math.sin(math.radians(a)));return (.14+.085*k**.7)*s+(.135+.04*k)*(1-s)
def free_legs(o,J):
    """The supplied figure is one solid: shoes joined at the toes, legs joined to a flat underside of the dress.
    Part the shoes, cut the legs free, carry them up inside the dress, and raise the underside to make a dark hollow."""
    import bmesh
    from mathutils import Vector
    b=bmesh.new();b.from_mesh(o.data);uv=b.loops.layers.uv.active
    def axis(c,s):
        a,z=J['Leg'+s],J['Foot'+s];t=(a[2]-c.z)/(a[2]-z[2]);p=a+(z-a)*t;return math.hypot(c.x-p[0],c.y-p[1])
    near=lambda c:min(axis(c,'L'),axis(c,'R'))
    def flat(f):
        k=f.loops;return k[0][uv].uv.copy()
    cloth=flat(min((f for f in b.faces if abs(f.normal.z)<.3),key=lambda f:(f.calc_center_median()-Vector((.19,0,.5))).length))
    def paint(faces,one=None):      # a new face takes one single colour, its neighbour's or the one given: no new picture is needed
        for f in faces:
            t=one or next((x[uv].uv.copy() for l in f.loops for x in l.vert.link_loops if x.face not in faces),cloth)
            for l in f.loops:l[uv].uv=t
    # 1. shoes
    low=[f for f in b.faces if f.calc_center_median().z<.13];g=list({v for f in low for v in f.verts})+list({e for f in low for e in f.edges})+low
    bmesh.ops.bisect_plane(b,geom=g,dist=1e-5,plane_co=Vector((0,0,0)),plane_no=Vector((1,0,0)))
    cut=[e for e in b.edges if all(abs(v.co.x)<2e-5 and v.co.z<.2 for v in e.verts)];nshoe=len(cut)
    if cut:bmesh.ops.split_edges(b,edges=cut)
    b.edges.ensure_lookup_table();op=[e for e in b.edges if e.is_boundary and all(abs(v.co.x)<2e-5 and v.co.z<.2 for v in e.verts)]
    if op:paint(set(bmesh.ops.holes_fill(b,edges=op,sides=0)['faces']))
    # 2. legs: everything close to a leg below the underside
    top=UNDER
    leg=[f for f in b.faces if (lambda c:c.z<top and (near(c)<.062 or c.z<.25))(f.calc_center_median())];ls=set(leg)
    rim=[e for e in b.edges if len(e.link_faces)==2 and (e.link_faces[0] in ls)!=(e.link_faces[1] in ls)];bmesh.ops.split_edges(b,edges=rim)
    ls={f for f in b.faces if f.is_valid and (lambda c:c.z<top and (near(c)<.062 or c.z<.25))(f.calc_center_median())}
    edge=[e for e in b.edges if e.is_boundary and e.link_faces[0] in ls and e.verts[0].co.z>.2];hole=[e for e in b.edges if e.is_boundary and e.link_faces[0] not in ls and .2<e.verts[0].co.z<.45]
    fill=set(bmesh.ops.holes_fill(b,edges=hole,sides=0)['faces']);paint(fill,cloth)
    for h in(.42,.52,.62):
        r=bmesh.ops.extrude_edge_only(b,edges=edge);vs=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)];edge=[e for e in r['geom'] if isinstance(e,bmesh.types.BMEdge)]
        for s,k in(('L',1),('R',-1)):
            q=[v for v in vs if v.co.x*k>0]
            if not q:continue
            m=sum((v.co for v in q),Vector())/len(q);p,f=(J['Leg'+s],J['Foot'+s]) if h<J['Leg'+s][2] else (J['UpLeg'+s],J['Leg'+s]);t=(p[2]-h)/(p[2]-f[2]);c=p+(f-p)*t
            for v in q:
                d=Vector((v.co.x-m.x,v.co.y-m.y,0));d=d.normalized()*min(.062 if h<.5 else .046,max(.042,d.length*1.03)) if d.length>1e-6 else d;v.co=Vector((c[0],c[1],h))+d
        paint({f for f in r['geom'] if isinstance(f,bmesh.types.BMFace)})
    # 3. the hollow: lift the middle of the underside, keep its outer ring at the hem
    b.normal_update();inner=[v for v in b.verts if v.link_faces and v.normal.z<-.35 and .285<v.co.z<.40 and math.hypot(v.co.x,v.co.y)<.84*float(radius(HEM,math.degrees(math.atan2(v.co.x,-v.co.y)))) and not any(f in ls for f in v.link_faces)
           and (o.name=='LOD0' or not any(f.normal.z>-.3 for f in v.link_faces))]      # on the coarse levels some of these points are also the hem: lifting one notches the dress
    paint({f for v in inner for f in v.link_faces},cloth)
    for v in inner:v.co.z+=.17;v.co.x*=.80;v.co.y*=.80
    bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>3]);bmesh.ops.recalc_face_normals(b,faces=b.faces)
    for f in b.faces:f.smooth=True
    b.to_mesh(o.data);b.free();print('surgery',o.name,'shoe cut',nshoe,'leg rim',len(rim),'hollow points',len(inner),'triangles',len(o.data.polygons))
MID=lambda z:np.interp(z,[.70,.766,.835,.905,.957,1.044,1.131,1.2],[.265,.25,.235,.203,.19,.16,.141,.14])   # halfway between sleeve and dress
def dress_weights(P,W,B,ss,smooth,J):
    x,y,z=P.T
    for s,k in(('L',1),('R',-1)):
        # hair and bodice take nothing from the arms, sleeves nothing from the dress
        arms=[B[b+s] for b in('Clav','Arm','Fore','Hand')];body=ss(.125,.10,np.abs(x))*ss(1.02,1.06,z);W[:,arms[1:]]*=(1-body)[:,None]
        below=ss(1.20,1.15,z)*ss(.68,.70,z);ins=below*(np.abs(x)<MID(z));W[:,arms[1:]]*=(1-ins)[:,None]
        arm=below*(x*k>MID(z));keep=W[:,arms[1:]];t=keep.sum(1);W2=np.zeros_like(W);W2[:,arms[1:]]=keep/t.clip(1e-6)[:,None];lost=t<.02;W2[lost]=0;W2[lost,B['Hand'+s]]=(z[lost]<J['Hand'+s][2]);W2[lost,B['Fore'+s]]=(z[lost]>=J['Hand'+s][2])
        W=W*(1-arm[:,None])+W2*arm[:,None]
    hair=ss(.085,.105,y)*ss(1.17,1.20,z)*ss(.17,.14,np.abs(x));h=ss(1.34,1.52,z);n_=ss(1.22,1.38,z)*(1-h);H=np.zeros_like(W);H[:,B['Head']]=h;H[:,B['Neck']]=n_;H[:,B['Chest']]=1-h-n_;W=W*(1-hair[:,None])+H*hair[:,None]
    return W/W.sum(1,keepdims=True).clip(1e-6)
def leg_parts(P):
    """The freed legs are their own pieces of surface: nothing else ends below the knee."""
    pt=WHO['gala']['part'];return{s:np.isin(pt,[q for q in np.unique(pt) if P[pt==q][:,2].max()<.66 and P[pt==q][:,2].min()<.2 and P[pt==q][:,0].mean()*k>0]) for s,k in(('L',1),('R',-1))}
def dress_after(P,W,B,ss,smooth,J):
    x,y,z=P.T;free=ss(WAIST,WAIST-.16,z);lg=leg_parts(P);print('leg points',{k:int(v.sum()) for k,v in lg.items()})
    a=np.degrees(np.arctan2(x,-y))%360;names=list(PAN);ang=A([PAN[n] for n in names]);S=np.zeros_like(W)
    for i,n in enumerate(names):
        lo=(ang[i]-ang[i-1])%360;hi=(ang[(i+1)%len(ang)]-ang[i])%360;d=(a-ang[i]+180)%360-180;f=np.where(d<0,1+d/lo,1-d/hi).clip(0,1);S[:,B[n]]=f*f*(3-2*f)*free
    S[:,B['Hips']]=1-free;S/=S.sum(1,keepdims=True);top=(ss(1.02,.97,z)*((z>.68)&(np.abs(x)<MID(z))|(z<=.68)))[:,None];W=W*(1-top)+S*top
    for s,m in lg.items():
        t=ss(-.015,-.055,y)*ss(.10,.06,z);ft=ss(.19,.11,z);kn=ss(.43,.53,z);R=np.zeros_like(W);R[:,B['UpLeg'+s]]=kn;R[:,B['Leg'+s]]=(1-kn)*(1-ft);R[:,B['Foot'+s]]=ft*(1-t);R[:,B['Toe'+s]]=ft*t;W[m]=R[m]
    return W
def dress_cloth(F,loop,g):
    """Each panel hangs straight and is pushed out just far enough to clear both legs; it gives way at once and settles slowly."""
    J=g['J'];need=[]
    for G,root in F:
        pos=g['solve'](G,root);Hi=G['Hips'].T;row=[]
        pts=[]
        for s in'LR':
            a,b,c=(Hi@(pos[k+s]-root)+J['Hips'] for k in('UpLeg','Leg','Foot'))
            pts+=[(a+(b-a)*t,.062) for t in np.linspace(.62,1,6)]+[(b+(c-b)*t,.06-.012*t) for t in np.linspace(.1,1,9)]
        row=dict.fromkeys(PAN,0.)
        for p,r in pts:
            if not HEM-.05<p[2]<WAIST-.12:continue
            for u in range(10):      # the edge of the leg all the way round
                x_,y_=p[0]+r*math.cos(u*math.pi/5),p[1]+r*math.sin(u*math.pi/5);f=math.degrees(math.atan2(x_,-y_))%360;push=math.hypot(x_,y_)+.036-float(radius(p[2],f))
                if push<=0:continue
                sh=share(f);k=sum((v*c)**2 for v,c in sh.values())
                for n,(v,c) in sh.items():row[n]=max(row[n],math.atan2(push*v*c/k,WAIST-p[2]))      # the two panels beside the leg clear it together
        row=list(row.values())
        need.append(row)
    need=A(need);n=len(need);cur=need[0].copy();out=need.copy()
    for i in range(n*(2 if loop else 1)):
        k=i%n;cur=np.maximum(need[k],cur+(need[k]-cur)*.16);out[k]=cur
    sm=out.copy()
    for _ in range(2):
        a=np.roll(sm,1,0);b=np.roll(sm,-1,0)
        if loop:a[0]=sm[-2];b[-1]=sm[1]
        else:a[0]=sm[0];b[-1]=sm[-1]
        sm=np.maximum((a+2*sm+b)/4,need*.97)
    if loop:sm[-1]=sm[0]
    for (G,root),row in zip(F,sm):
        for (nm,a),q in zip(PAN.items(),row):G[nm]=G['Hips']@g['rv'](np.cross(out_of(a),[0,0,1.]),float(q))
WHO={
'enforcer':dict(file='companion-tang',label='Tang suit companion',
 joints=dict(Hips=(0,.01,1.0),Spine=(0,.005,1.13),Chest=(0,.012,1.29),Neck=(0,.045,1.525),Head=(0,.02,1.60),HeadTop=(0,0,1.84),
  ClavL=(.03,.04,1.475),ArmL=(.195,.045,1.44),ForeL=(.277,.042,1.19),HandL=(.322,-.012,.945),TipL=(.302,-.05,.76),
  UpLegL=(.095,.012,.945),LegL=(.155,.01,.51),FootL=(.232,.082,.105),ToeL=(.255,-.06,.035),ToeEndL=(.27,-.165,.03),
  SashA=(.09,-.15,1.11),SashB=(.10,-.158,.87),SashTip=(.105,-.16,.61)),
 extra={'SashA':'Hips','SashB':'SashA'},next={'SashA':'SashB'},tips={'SashB':'SashTip'},late=('SashA','SashB'),
 stance=dict(width=.165,toe=11,drop=-.002,arm=.05,elbow=-.20,hand=.03),weights=sash_weights,after=sash_after,cloth=sash_cloth,
 repaint=dict(where=lambda p:p.z<.11,what=skin_tone,to=leather),
 greet=dict(upper=(-.42,-.42,-.80),fore=(-.34,-.93,.10),hand=(-.36,-.93,-.02),roll=1.15),
 walk=dict(chest=.7,swing=.85,out=.27,outf=.20,drop=.018,width=.115)),
'gala':dict(file='companion-evening',label='Evening dress companion',shift=-.008,
 joints=dict(Hips=(0,-.01,.93),Spine=(0,-.025,1.06),Chest=(0,-.018,1.21),Neck=(0,.04,1.425),Head=(0,.025,1.495),HeadTop=(0,.02,1.74),
  ClavL=(.025,.035,1.375),ArmL=(.155,.03,1.352),ForeL=(.215,.026,1.12),HandL=(.285,0,.90),TipL=(.332,-.022,.74),
  UpLegL=(.082,-.002,.90),LegL=(.066,.01,.48),FootL=(.044,.036,.125),ToeL=(.042,-.035,.022),ToeEndL=(.042,-.084,.015),
  **{n:tuple(out_of(a)*radius(WAIST,a)+A([0,-.01,WAIST])) for n,a in PAN.items()},**{n+'Tip':tuple(out_of(a)*radius(HEM,a)+A([0,-.005,HEM])) for n,a in PAN.items()}),
 extra={n:'Hips' for n in PAN},tips={n:n+'Tip' for n in PAN},late=tuple(PAN),
 stance=dict(width=.062,toe=7,drop=.001,arm=.05,elbow=-.16,hand=.03),surgery=free_legs,own_weights=True,inside=leg_parts,repaint=dict(where=lambda p:p.z<.045,what=skin_tone,to=leather),weights=dress_weights,after=dress_after,cloth=dress_cloth,
 greet=dict(upper=(-.34,-.36,-.87),fore=(-.38,-.91,.14),hand=(-.42,-.90,.0),roll=1.15),
 walk=dict(chest=.7,swing=.6,out=.17,outf=.30,drop=.034,width=.045,stride=.74)),
}
