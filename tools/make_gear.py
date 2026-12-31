# gear3d.py: the wearable gear, sculpted like the hands, in the space of the soldier's T-pose (metres, facing +z) so each piece can hang on its bone.
import os,sys;sys.argv=["x"];src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"make_hands.py")).read();exec(src[:src.index("def hand(P,side)")])
def norm(f,P,h=6e-4):
    g=np.stack([f(P+V(*(h*np.eye(3)[k])))-f(P-V(*(h*np.eye(3)[k]))) for k in range(3)],-1);return g/np.linalg.norm(g,axis=-1,keepdims=True).clip(1e-9)
def rbox(P,c,h,r):
    q=np.abs(P-c)-(np.array(h)-r);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def tor(P,c,R0,r,ax=1):
    q=P-c;a=[i for i in range(3) if i!=ax];return np.hypot(np.hypot(q[...,a[0]],q[...,a[1]])-R0,q[...,ax])-r
def shell(d,t):return np.abs(d)-t
sup=lambda P,c,r,p:(((np.abs((P-c)/r)**p).sum(-1))**(1/p)-1)*min(r)
def mir(P):Q=P.copy();Q[...,0]=np.abs(Q[...,0]);return Q
# every piece returns [(distance, colour part)], parts: 0 cloth 1 hard shell 2 strap 3 trim (takes the rarity colour) 4 lens
def helmet(P):
    Q=mir(P);c=V(0,1.648,-.012);d=sup(P,c,V(.124,.148,.152),2.35);cut=np.maximum(1.612-P[...,1]+.035*np.clip((P[...,2]-.02)/.1,-1,1)*-1,-1);dome=np.maximum(shell(d,.0075),cut);ear=np.maximum(shell(sup(P,V(0,1.60,-.02),V(.127,.12,.13),2.4),.007),np.maximum(np.abs(P[...,2]+.02)-.05-.02*(P[...,1]<1.6),np.maximum(1.555-P[...,1],P[...,1]-1.66)))
    brim=np.maximum(np.maximum(shell(sup(P,V(0,1.655,.0),V(.126,.05,.152),2.6),.006),1.648-P[...,1]),.115-P[...,2]);base=smin(smin(dome,ear,.012),np.maximum(brim,P[...,1]-1.672),.01)
    rail=rbox(Q,V(.127,1.652,-.012),(.008,.011,.055),.004);shroud=rbox(P,V(0,1.735,.118),(.02,.024,.012),.005);strap=np.minimum(np.maximum(shell(sup(P,V(0,1.56,.02),V(.083,.115,.088),2.2),.0035),np.maximum(np.abs(P[...,2]-.03)-.011,P[...,1]-1.6)),9)
    m=np.maximum(np.abs(P[...,1]-1.70)-.031+.35*np.clip(.03-Q[...,0],0,.03),.035-P[...,2]);gog=np.maximum(np.maximum(d-.021,-d-.002),m);el=(np.hypot((Q[...,0]-.049)/.041,(P[...,1]-1.70)/.0225)-1)*.0225;lens=np.maximum(np.maximum(np.maximum(d-.0225,.012-d),el),.03-P[...,2]);gog=np.maximum(gog,-np.maximum(el-.001,.010-d));band=np.maximum(shell(sup(P,V(0,1.70,-.012),V(.1305,.4,.158),2.35),.003),np.maximum(np.abs(P[...,1]-1.70)-.011,P[...,2]-.05))
    return[(base,1),(np.minimum(rail,shroud),3),(np.minimum(strap,band),2),(gog,2),(lens,4)]
def vest(P):
    Q=mir(P);c=V(0,1.235,-.022);body=sup(P,c,V(.192,.32,.142),3.1);h=np.maximum(P[...,1]-1.425,1.035-P[...,1]);torso=np.maximum(np.maximum(shell(body,.012),h),-(cap(Q,V(.215,1.40,-.03),V(.23,1.30,-.03),.085,.07)))
    plate=smin(rbox(P,V(0,1.275,.128),(.125,.14,.021),.016),rbox(P,V(0,1.275,-.176),(.128,.145,.02),.016),.001);strapS=np.maximum(shell(sup(Q,V(.105,1.395,-.025),V(.045,.085,.142),2.6),.012),1.38-P[...,1])
    pou=9*np.ones(P.shape[:-1])
    for x in(-.088,0,.088):pou=np.minimum(pou,rbox(P,V(x,1.135,.158),(.037,.062,.021),.009))
    pou=np.minimum(pou,rbox(P,V(.165,1.13,.06),(.022,.055,.042),.01));pou=np.minimum(pou,rbox(P,V(-.165,1.14,.055),(.02,.045,.05),.01));flap=9*np.ones(P.shape[:-1])
    for x in(-.088,0,.088):flap=np.minimum(flap,rbox(P,V(x,1.178,.163),(.039,.019,.021),.006))
    web=np.maximum(np.abs(((P[...,1]-1.06)%.045)-.0225)-.007,np.maximum(shell(body,.0165),np.maximum(1.06-P[...,1],P[...,1]-1.235)));tagp=rbox(P,V(0,1.365,.150),(.055,.016,.005),.003);radio=smin(rbox(P,V(.115,1.335,.142),(.021,.043,.017),.006),cap(P,V(.128,1.36,.135),V(.132,1.475,.12),.0045,.0035),.002)
    return[(smin(torso,strapS,.012),0),(plate,0),(pou,0),(np.minimum(flap,web),2),(tagp,3),(radio,1)]
def boots(P):
    Q=mir(P);x=.103;foot=smin(ell(Q,V(x,.052,.062),(.047,.043,.112)),ell(Q,V(x,.062,-.035),(.043,.062,.05)),.03);foot=smin(foot,cap(Q,V(x,.07,-.03),V(x*.98,.275,-.036),.049,.058),.03);foot=np.maximum(foot,np.maximum(.013-P[...,1],P[...,1]-.265));sole=np.maximum(np.maximum(smin(sup(Q,V(x,.013,.058),V(.054,.022,.125),3),sup(Q,V(x,.013,-.04),V(.048,.024,.052),3),.02),-P[...,1]),P[...,1]-.027);tread=np.maximum(np.abs(((P[...,2]+.2)%.028)-.014)-.006,rbox(Q,V(x,.005,.04),(.06,.007,.13),.002));sole=np.maximum(sole,-tread)
    lace=9*np.ones(P.shape[:-1])
    for i in range(6):y=.088+i*.027;z=.066-.0*i+(.028 if i==0 else (.008 if i==1 else 0))-.008*i*.4;lace=np.minimum(lace,cap(Q,V(x-.027,y,z-.008),V(x+.027,y+.006,z-.008),.0045,.0045))
    lace=np.maximum(lace,-9);toe=np.maximum(shell(ell(Q,V(x,.054,.066),(.050,.046,.115)),.0035),.118-P[...,2]);toe=np.maximum(toe,.025-P[...,1]);cuff=np.maximum(shell(np.hypot(Q[...,0]-x*.98,P[...,2]+.036)-.0585,.007),np.abs(P[...,1]-.258)-.014);tab=rbox(Q,V(x,.225,-.097),(.012,.032,.005),.003)
    return[(foot,0),(sole,1),(np.minimum(lace,cuff),2),(np.maximum(toe,-foot-.001),1),(tab,3)]
def pack(P):
    Q=mir(P);b=rbox(P,V(0,1.235,-.262),(.145,.2,.075),.045);b=smin(b,rbox(P,V(0,1.165,-.345),(.105,.1,.032),.02),.012);top=smin(rbox(P,V(0,1.405,-.258),(.142,.048,.078),.035),b,.006);side=rbox(Q,V(.163,1.15,-.255),(.028,.085,.05),.018);roll=cap(P,V(-.15,1.49,-.255),V(.15,1.49,-.255),.05,.05);st=np.minimum(np.maximum(shell(roll,.004),np.abs(Q[...,0]-.085)-.01),np.maximum(shell(b,.0045),np.minimum(np.abs(Q[...,0]-.085)-.0105,np.abs(P[...,1]-1.1)-.0085)));zipp=np.maximum(np.maximum(np.abs(P[...,1]-1.235)-.0045,shell(rbox(P,V(0,1.165,-.345),(.105,.1,.032),.02),.004)),P[...,2]+.36);tag=rbox(P,V(0,1.335,-.345),(.045,.018,.006),.003)
    fold=.0025*noise(P,60,1.)+.0016*noise(P,120,2.);return[(smin(top,side,.01)-fold,0),(roll-.003*np.sin(np.hypot(P[...,1]-1.49,P[...,2]+.255)*260)*(np.abs(Q[...,0]-.15)<.06),0),(st,2),(np.minimum(zipp,9),1),(tag,3)]
def gadget(P):
    b=rbox(P,V(0,0,0),(.036,.068,.0195),.009);lip=rbox(P,V(0,.012,.0205),(.028,.030,.004),.003);scr=rbox(P,V(0,.016,.0238),(.0235,.021,.0025),.002);ant=smin(cap(P,V(-.022,.068,-.002),V(-.022,.098,-.002),.0085,.0075),cap(P,V(-.022,.095,-.002),V(-.022,.205,-.002),.0055,.0045),.004);kn=cap(P,V(.014,.068,0),V(.014,.083,0),.0085,.008);kn=np.minimum(kn,cap(P,V(.029,.068,0),V(.029,.079,0),.0055,.0055));key=9*np.ones(P.shape[:-1])
    for i in range(3):
        for k in range(3):key=np.minimum(key,rbox(P,V(-.018+i*.018,-.030-k*.0125,.0205),(.0065,.0042,.0035),.002))
    ptt=rbox(P,V(-.0375,.012,0),(.004,.021,.010),.003);bump=np.minimum(rbox(mir(P),V(.0335,-.062,0),(.0065,.0095,.0205),.004),rbox(mir(P),V(.0335,.061,0),(.0065,.009,.0205),.004));clip=rbox(P,V(0,.01,-.024),(.012,.042,.004),.003);return[(np.minimum(np.minimum(b,lip),clip),1),(np.minimum(np.minimum(ant,kn),key),2),(np.minimum(ptt,bump),3),(scr,4)]
PC={0:V(.155,.160,.112),1:V(.075,.082,.078),2:V(.045,.047,.045),3:V(1,1,1),4:V(.02,.10,.13)}
B=dict(helmet=(helmet,(-.16,1.46,-.21),(.16,1.83,.21),.0024,3200,'Head'),vest=(vest,(-.24,.99,-.24),(.24,1.52,.21),.0030,4600,'Spine2'),boots=(boots,(-.18,-.01,-.13),(.18,.30,.21),.0024,3400,'boots'),pack=(pack,(-.23,.98,-.42),(.23,1.57,-.15),.0032,3400,'Spine2'),gadget=(gadget,(-.055,-.085,-.045),(.055,.225,.045),.0011,2600,'Hips'))
blob=b'';bv=[];ac=[];me=[];nd=[]
def push(x,t,ct,**k):
    global blob
    blob+=b'\0'*(-len(blob)%4);r=x.tobytes();bv.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(r)));blob+=r;ac.append(dict(bufferView=len(bv)-1,componentType=ct,count=len(x),type=t,**k));return len(ac)-1
for name,(fn,lo,hi,h,_,_) in B.items():
    lo,hi=V(*lo),V(*hi);n=np.ceil((hi-lo)/h).astype(int);G=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1);vals=fn(G);allf=lambda P:np.minimum.reduce([d for d,_ in fn(P)]);vol=np.minimum.reduce([d for d,_ in vals]).astype(np.float32)
    v,F,_,_=marching_cubes(vol,0,spacing=(h,)*3);v=v+lo;v-=np.clip(allf(v),-h,h)[:,None]*norm(allf,v,h*.3);N=norm(allf,v,h*.35);F=F[:,::-1] if np.einsum('ij,ij->i',np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]),N[F[:,0]]).mean()<0 else F
    D=fn(v);part=np.array([p for _,p in D])[np.argmin(np.stack([d for d,_ in D]),0)];ao=np.ones(len(v));k=.35 if name=='gadget' else 1
    for s in(.005,.011,.024,.045):ao-=.27*np.clip(1-allf(v+N*s*k)/(s*k),0,1)
    ao=np.clip(ao,.2,1);c=np.stack([PC[p] for p in part])
    if name!='gadget':m=noise(v,46,3.)+.6*noise(v,97,1.);cl=(part==0);c=np.where((cl&(m>.24))[:,None],V(.085,.097,.062),c);c=np.where((cl&(m<-.28))[:,None],V(.235,.208,.142),c)
    c=np.c_[c*ao[:,None],np.where(part==3,1.,np.where(part==4,.75,np.where(part==1,.5,np.where(part==2,.25,0.))))]
    v=v.astype(np.float32);print(name,len(F));me.append(dict(primitives=[dict(attributes=dict(POSITION=push(v,'VEC3',5126,min=v.min(0).tolist(),max=v.max(0).tolist()),NORMAL=push(N.astype(np.float32),'VEC3',5126),COLOR_0=push(c.astype(np.float32),'VEC4',5126)),indices=push(F.astype(np.uint32).ravel(),'SCALAR',5125),material=0)]));nd.append(dict(name=name,mesh=len(me)-1))
blob+=b'\0'*(-len(blob)%4);js=json.dumps(dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=list(range(len(nd))))],nodes=nd,meshes=me,materials=[dict(pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.75))],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(blob))])).encode();js+=b' '*(-len(js)%4)
open('build/gear-hi.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
