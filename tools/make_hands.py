# hands.py: gloved hands and sleeves for the first-person view, sculpted as smooth blended volumes and meshed. Metres. Right hand grips at the origin; left hand carries a fore-end whose centre is the origin.
import numpy as np,json,struct,sys
from skimage.measure import marching_cubes
V=lambda *a:np.array(a,float)
def cap(P,a,b,ra,rb):
    d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def ell(P,c,r,ax=None):
    q=P-c
    if ax is not None:q=q@ax
    k=np.linalg.norm(q/r,axis=-1);return (k-1)*min(r)
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def frame(z,up):z=z/np.linalg.norm(z);x=np.cross(up,z);x/=np.linalg.norm(x);return np.stack([x,np.cross(z,x),z],1)
def chain(P,pts,rs):
    d=None
    for a,b,ra,rb in zip(pts[:-1],pts[1:],rs[:-1],rs[1:]):
        e=cap(P,V(*a),V(*b),ra,rb);d=e if d is None else smin(d,e,.004)
    return d
noise=lambda P,f,s:np.sin(P[...,0]*f+s)*np.sin(P[...,1]*f*1.13+s*2.1)*np.sin(P[...,2]*f*.91+s*3.7)
def hand(P,side):
    if side=='R':
        F=[]
        for i,(y,z,r) in enumerate([(-.030,.000,.0112),(-.0525,.006,.0110),(-.0735,.013,.0100)]):
            F.append(chain(P,[(.040,y+.002,.020+z),(.0385,y,-.016+z),(.016,y-.001,-.037+z),(-.014,y-.002,-.031+z),(-.026,y-.003,-.012+z)],[r*1.12,r*1.05,r*.98,r*.93,r*.86]))
        F.append(chain(P,[(.041,-.010,.016),(.0385,-.004,-.020),(.030,.000,-.046),(.014,.001,-.060)],[.0122,.0113,.0103,.0088]))
        T=chain(P,[(.024,-.030,.046),(-.006,-.008,.040),(-.026,.004,.014),(-.0285,.006,-.014)],[.0165,.0145,.0125,.0105])
        palm=smin(ell(P,V(.033,-.045,.032),(.0165,.041,.030),frame(V(.05,0,1),V(0,1,0))),cap(P,V(.02,-.02,.047),V(.028,-.07,.056),.016,.018),.02);palm=smin(palm,cap(P,V(.018,-.016,.044),V(-.004,-.012,.044),.0145,.012),.014)
        w0,w1,e=V(.030,-.052,.056),V(.047,-.083,.118),V(.150,-.285,.52)
    else:
        F=[]
        for i,(z,r) in enumerate([(-.034,.0108),(-.0115,.0114),(.0115,.0110),(.0325,.0098)]):
            k=[0,.002,.001,-.003][i];F.append(chain(P,[(.004,-.046,z*.9+.004),(.030,-.043+k,z),(.0445,-.018,z-.002),(.0425,.008+k,z-.003),(.031,.022+k,z-.003)],[r*1.15,r*1.05,r,r*.94,r*.86]))
        T=chain(P,[(-.022,-.046,.034),(-.040,-.026,.018),(-.0445,-.002,-.006),(-.0395,.016,-.022)],[.0165,.0138,.0122,.0104])
        palm=smin(ell(P,V(-.006,-.050,.006),(.031,.0165,.043)),cap(P,V(-.018,-.052,.028),V(.004,-.056,.040),.0165,.0165),.02)
        w0,w1,e=V(-.012,-.057,.040),V(-.050,-.096,.100),V(-.265,-.330,.44)
    f=F[0]
    for g in F[1:]:f=smin(f,g,.0022)
    d=smin(palm,f,.009);d=smin(d,T,.011)
    # knuckle guard: a raised plate over the back of the hand
    d=smin(d,cap(P,w0,w1,.0275,.0245),.02);ax=(w1-w0)/np.linalg.norm(w1-w0);t=(P-w0)@ax;L=np.linalg.norm(w1-w0)
    rad=np.linalg.norm(P-w0-t[...,None]*ax,axis=-1);strap=np.maximum(np.abs(t-L*.62)-.010,rad-.0288);d=smin(d,strap,.0025);cuff=np.maximum(np.abs(t-L*1.02)-.013,rad-.0325);d=smin(d,cuff,.003)
    # sleeve with folds that bunch near the cuff
    s=w1+(w1-w0)*.10;D=e-s;SL=np.linalg.norm(D);u=D/SL;q=(P-s)@u;pr=np.linalg.norm(P-s-q[...,None]*u,axis=-1);tt=np.clip(q/SL,0,1);R=.0375+.030*tt**.8
    fold=(.0034*np.sin(q*150+4.2*noise(P,34,1.))*np.exp(-q*4.5)+.0042*np.sin(q*52+5*noise(P,20,2.3))+.0035*noise(P,46,.7))*np.clip(q*30,0,1)
    sl=np.maximum(np.maximum(pr-R-fold,-q),q-SL);band=np.maximum(np.abs(q-.011)-.011,pr-.0405);sl=smin(sl,band,.003);hole=np.maximum(pr-.031,q-.03);sl=np.maximum(sl,-hole)
    return d,sl,(P-s)@u
def norm(f,P,h=6e-4):
    g=np.stack([f(P+V(*(h*np.eye(3)[k])))-f(P-V(*(h*np.eye(3)[k]))) for k in range(3)],-1);return g/np.linalg.norm(g,axis=-1,keepdims=True).clip(1e-9)
def build(side):
    lo,hi=(V(-.05,-.37,-.085),V(.235,.03,.55)) if side=='R' else (V(-.35,-.42,-.06),V(.075,.05,.47));h=.00225;n=np.ceil((hi-lo)/h).astype(int);out=[]
    vol=[np.empty(n,np.float32) for _ in range(2)];y,z=lo[1]+np.arange(n[1])*h,lo[2]+np.arange(n[2])*h
    for i in range(n[0]):
        P=np.stack(np.meshgrid(lo[0]+i*h,y,z,indexing='ij'),-1)[0];a,b,_=hand(P,side);vol[0][i]=a;vol[1][i]=b
    for k in range(2):
        f=lambda P,k=k:hand(P,side)[k];v,F,_,_=marching_cubes(vol[k],0,spacing=(h,)*3);v=v+lo;v-=f(v)[:,None]*norm(f,v);N=norm(f,v);F=F[:,::-1] if np.einsum('ij,ij->i',np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]),N[F[:,0]]).mean()<0 else F
        both=lambda P:np.minimum(*hand(P,side)[:2]);ao=np.ones(len(v))
        for s in(.004,.009,.018,.034):ao-=.30*np.clip(1-both(v+N*s)/s,0,1)
        # the thing being held darkens the palm
        ao=np.clip(ao,.16,1);q=hand(v,side)[2]
        if k==0:c=np.tile(V(.052,.054,.058),(len(v),1));back=np.clip((N@(V(1,.25,.2) if side=='R' else V(-.5,-.75,0))/1.05-.35)*2,0,1)[:,None];c=c*(1-back)+V(.115,.105,.082)*back
        else:
            c=np.tile(V(.135,.142,.098),(len(v),1));m=noise(v,40,3.)+.6*noise(v,83,1.);c=np.where((m>.22)[:,None],V(.075,.088,.052),c);c=np.where((m<-.26)[:,None],V(.215,.190,.128),c)
        out.append((v,N,np.c_[c*ao[:,None],np.full(len(v),float(k))],F))
    o=0;Vv,Nn,C,I=[],[],[],[]
    for v,N,c,F in out:Vv.append(v);Nn.append(N);C.append(c);I.append(F+o);o+=len(v)
    return map(np.concatenate,(Vv,Nn,C,I))
blob=b'';bv=[];ac=[];me=[];nd=[]
def push(x,t,ct,**k):
    global blob
    blob+=b'\0'*(-len(blob)%4);r=x.tobytes();bv.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(r)));blob+=r;ac.append(dict(bufferView=len(bv)-1,componentType=ct,count=len(x),type=t,**k));return len(ac)-1
for s in'RL':
    v,N,c,F=build(s);v=v.astype(np.float32);print(s,len(v),len(F));me.append(dict(primitives=[dict(attributes=dict(POSITION=push(v,'VEC3',5126,min=v.min(0).tolist(),max=v.max(0).tolist()),NORMAL=push(N.astype(np.float32),'VEC3',5126),COLOR_0=push(c.astype(np.float32),'VEC4',5126)),indices=push(F.astype(np.uint32).ravel(),'SCALAR',5125),material=0)]));nd.append(dict(name='hand'+s,mesh=len(me)-1))
blob+=b'\0'*(-len(blob)%4);js=json.dumps(dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0,1])],nodes=nd,meshes=me,materials=[dict(pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.75))],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(blob))])).encode();js+=b' '*(-len(js)%4)
open('build/hands-hi.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
