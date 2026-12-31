# rigman.py in.glb out.glb height : put a T- or A-posed Meshy person on the game's own soldier skeleton (lite-security.glb), clips included.
import sys,json,struct,numpy as np
from scipy.spatial import cKDTree
CAST='/home/claude/r/rel/cms/cast/'
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b[20+n+8:]
def acc(j,B,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=CT[a['componentType']];c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',0) or c*np.dtype(t).itemsize
    r=np.stack([np.frombuffer(B,t,c,o+k*s) for k in range(a['count'])]).astype(float)
    if a.get('normalized'):r=np.maximum(r/np.iinfo(t).max,-1)
    return r
def world(j,i,par):
    from scipy.spatial.transform import Rotation as Ro
    M=np.eye(4)
    while i is not None:
        n=j['nodes'][i];m=np.eye(4)
        if 'matrix' in n:m=np.array(n['matrix']).reshape(4,4).T
        else:m[:3,:3]=Ro.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()*np.array(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0])
        M=m@M;i=par.get(i)
    return M
def parents(j):return {c:i for i,n in enumerate(j['nodes']) for c in n.get('children',[])}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
src,out,H=sys.argv[1],sys.argv[2],float(sys.argv[3])
# target soldier, in bind space
sj,sB=load(CAST+'security.glb');sp=parents(sj);sn=[i for i,n in enumerate(sj['nodes']) if 'mesh' in n][0];pr=sj['meshes'][0]['primitives'][0];sk=sj['skins'][0]
IBM=acc(sj,sB,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);JM=np.linalg.inv(IBM);names=[sj['nodes'][k]['name'].split(':')[-1].replace('mixamorig','').strip('_') for k in sk['joints']]
SP=acc(sj,sB,pr['attributes']['POSITION']);SJ=acc(sj,sB,pr['attributes']['JOINTS_0']).astype(int);SW=acc(sj,sB,pr['attributes']['WEIGHTS_0']);SN=acc(sj,sB,pr['attributes']['NORMAL'])
if 'v' in sys.argv:print(names);print(np.round(SP.min(0),2),np.round(SP.max(0),2));print({n:np.round(JM[i,:3,3],3).tolist() for i,n in enumerate(names)})
u=(SP.max(0)-SP.min(0))[1]/1.75 # units per metre
J={n:JM[i,:3,3]/u for i,n in enumerate(names)};T=SP/u;floor=T[:,1].min()
# source
j,B=load(src);par=parents(j);n0=[i for i,n in enumerate(j['nodes']) if 'mesh' in n][0];p=j['meshes'][0]['primitives'][0];W=world(j,n0,par)
P=acc(j,B,p['attributes']['POSITION'])@W[:3,:3].T+W[:3,3];N=acc(j,B,p['attributes']['NORMAL'])@np.linalg.inv(W[:3,:3]);N/=np.linalg.norm(N,axis=1,keepdims=True).clip(1e-9);UV=acc(j,B,p['attributes']['TEXCOORD_0']);I=acc(j,B,p['indices']).astype(int).reshape(-1,3)
if j['accessors'][p['attributes']['TEXCOORD_0']].get('normalized') is None and UV.max()>2:UV/=4095.
ext=j['materials'][0]['pbrMetallicRoughness']['baseColorTexture'].get('extensions',{}).get('KHR_texture_transform')
if ext:UV=UV*np.array(ext.get('scale',[1,1]))+np.array(ext.get('offset',[0,0]))
k=1.75/(P[:,1].max()-P[:,1].min());P=P*k;P[:,1]-=P[:,1].min();P[:,0]-=(np.percentile(P[(P[:,1]>1.5)][:,0],50));P[:,1]+=floor
def bend(P,N,c,a0,a1,w,sx): # turn about z through c by weights
    ang=np.arctan2(a1[1],a1[0])-np.arctan2(a0[1],a0[0]);ang=(ang+np.pi)%(2*np.pi)-np.pi;t=ang*w;co,si=np.cos(t),np.sin(t);d=P-c
    P=P.copy();P[:,0]=c[0]+d[:,0]*co-d[:,1]*si;P[:,1]=c[1]+d[:,0]*si+d[:,1]*co;M=N.copy();M[:,0]=N[:,0]*co-N[:,1]*si;M[:,1]=N[:,0]*si+N[:,1]*co;return P,M,np.degrees(ang)
HERO='hero' in sys.argv;GM={}
if HERO: # how far each point is from the fingertips, walking along the cloth
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import dijkstra
    _k=np.round(P,5);_u,_inv=np.unique(_k,axis=0,return_inverse=True);_inv=_inv.ravel();_e=_inv[np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]])];_l=np.linalg.norm(_u[_e[:,0]]-_u[_e[:,1]],axis=1)+1e-7;_g=coo_matrix((_l,(_e[:,0],_e[:,1])),shape=(len(_u),)*2).tocsr()
    for sd in('Left','Right'):
        sg=np.sign(J[sd+'Arm'][0]);tip=int(np.argmax(_u[:,0]*sg));GM[sd]=dijkstra(_g,directed=False,indices=tip)[_inv]/1.05
for side,s in(('Left',1),('Right',-1)):
    sh=J[side+'Arm'];ha=J[side+'Hand'];tip=T[np.argmax(T[:,0]*s)];sg=np.sign(sh[0]) # model's left is +x
    far=P[np.argsort(-P[:,0]*sg)[:max(8,len(P)//200)]].mean(0)
    # shoulder joint of this person: same height share, a little inside the armpit
    band=P[np.abs(P[:,1]-(floor+.62*1.75))<.03];
    c=np.array([sh[0],sh[1],P[(np.abs(P[:,1]-sh[1])<.05)&(np.abs(P[:,0])<.12)][:,2].mean()]);d0=far-c
    L=np.linalg.norm(d0[:2]);ax=d0[:2]/L;q=(P-c)[:,:2]@ax;off=np.abs((P-c)[:,0]*ax[1]-(P-c)[:,1]*ax[0]);w=ss(-.02,.14,q)*ss(.0,.05,(P[:,0]*sg)-abs(sh[0])*.72)
    ta=(ha-sh)[:2]
    # hanging arms: legs and hips must stay put
    slope=ax[1]/abs(ax[0]) if ax[0] else 0;line=c[1]+(P[:,0]-c[0])*ax[1]/ax[0];w*=ss(.20,.13,np.abs(P[:,1]-line)*abs(ax[0]))
    if HERO:
        Lr=np.linalg.norm(P[np.argmax(P[:,0]*sg)][:2]-c[:2]);GM[side]=(GM[side],Lr);w=ss(Lr+.075,Lr-.075,GM[side][0])
    P,N,a=bend(P,N,c,d0,ta,w,sg)
    # length: reach the same fingertips
    dirn=ta/np.linalg.norm(ta);q=(P-c)[:,:2]@dirn;Lt=((T-sh)[:,:2]@dirn)[T[:,0]*sg>abs(sh[0])].max();Ls=q[P[:,0]*sg>abs(sh[0])].max();g=(Lt/Ls-1)*w*np.clip(q,0,None);P[:,0]+=dirn[0]*g;P[:,1]+=dirn[1]*g
    zt=(T[(T[:,0]*sg>.45)])[:,2].mean();zs=P[P[:,0]*sg>.45][:,2].mean();P[:,2]+=(zt-zs)*w
    # leg: ankles over the skeleton's ankles
    hp=J[side+'UpLeg'];an=J[side+'Foot'];f=P[(P[:,1]<floor+.22)&(P[:,1]>floor+.12)&(P[:,0]*sg>0)].mean(0);w=ss(hp[1]-.02,hp[1]-.16,P[:,1])*(P[:,0]*sg>0);P,N,b=bend(P,N,hp,f-hp,an-hp,w,sg)
    zt=T[(T[:,1]<floor+.22)&(T[:,1]>floor+.12)&(T[:,0]*sg>0)][:,2].mean();P[:,2]+=(zt-f[2])*ss(hp[1],an[1],P[:,1])*(P[:,0]*sg>0)
    print(side,'arm turned',round(a),'leg',round(b,1),'reach',round(Lt/Ls,2))
P[:,1]+=floor-P[:,1].min()
m=(P[:,1]>.95+floor)&(P[:,1]<1.3+floor)&(np.abs(P[:,0])<.12);mt=(T[:,1]>.95+floor)&(T[:,1]<1.3+floor)&(np.abs(T[:,0])<.12);dz=np.median(T[mt][:,2])-np.median(P[m][:,2]);P[:,2]+=dz*ss(.2,.8,P[:,1]-floor)*(np.abs(P[:,0])<.3)
# weights from the soldier's own skin, nearest points with a similar facing
D=np.zeros((len(SP),len(names)));np.add.at(D,(np.arange(len(SP))[:,None],SJ),SW);tr=cKDTree(np.c_[T,SN*.05]);d,ix=tr.query(np.c_[P,N*.05],k=12);w=1/(d+.004)**2;w/=w.sum(1,keepdims=True);U=np.einsum('nk,nkj->nj',w,D[ix])
key=np.round(P,4);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();nu=inv.max()+1;c=np.bincount(inv)[:,None];V=np.zeros((nu,U.shape[1]));np.add.at(V,inv,U);V/=c
E=np.unique(np.sort(inv[np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]])],1),axis=0);E=E[E[:,0]!=E[:,1]];deg=np.bincount(E.ravel(),minlength=nu)[:,None].clip(1)
for _ in range(6):
    A=np.zeros_like(V);np.add.at(A,E[:,0],V[E[:,1]]);np.add.at(A,E[:,1],V[E[:,0]]);V=.5*V+.5*A/deg
U=V[inv];o=np.argsort(-U,1)[:,:4];ww=np.take_along_axis(U,o,1);ww/=ww.sum(1,keepdims=True)
# --- a person seen up close: joints that bend where joints are, and hands that close
if 'hero' in sys.argv:
    ji={n:i for i,n in enumerate(names)};G=np.zeros_like(U);G[np.arange(len(U))[:,None],o]=ww;cur=1.9
    for side in('Left','Right'):
        sh,el,wr=(J[side+k] for k in('Arm','ForeArm','Hand'));sg=np.sign(sh[0]);d=(wr-sh);L=np.linalg.norm(d[:2]);ax=d[:2]/L;q=(P-sh)[:,:2]@ax;qe=(el-sh)[:2]@ax;tipq=q[(P[:,0]*sg>abs(wr[0]))].max();off=(P[:,1]-(sh[1]+q*ax[1]))
        gm,Lr=GM[side];arm=gm<Lr+.06;t=ss(Lr+.05,Lr-.085,gm) # how much of a point is arm at all
        f=ss(qe-.045,qe+.045,q);h=ss(L-.035,L+.02,q);A3=np.zeros_like(G);A3[:,ji[side+'Arm']]=1-f;A3[:,ji[side+'ForeArm']]=f*(1-h);A3[:,ji[side+'Hand']]=f*h
        body=G.copy()
        for k in('Arm','ForeArm','Hand','HandMiddle4'):body[:,ji[side+k]]*=(1-np.clip(t*1.2,0,1))
        body/=body.sum(1,keepdims=True).clip(1e-6);G=body*(1-t[:,None])+A3*t[:,None]
        # fingers: rolled up along an arc from the knuckles. The thumb is the part that sticks out forward.
        hand=(q>L)&arm;hl=tipq-L;kn=L+hl*.5;mid=np.median(P[hand&(q<kn)][:,2]);thumb=(P[:,2]-mid>.036)&(q<L+hl*.72);fi=hand&(q>kn-.012)&~thumb
        s_=np.clip(q-kn,0,None);r=(hl*.5)/cur;a=s_/r;thick=off-np.median(off[fi]);x=kn+r*np.sin(a)+thick*np.sin(a);y=np.median(off[fi])-r*(1-np.cos(a))+thick*np.cos(a)
        w=ss(kn-.012,kn+.006,q)*fi;nq=q*(1-w)+x*w;ny=off*(1-w)+y*w;up=np.array([-ax[1],ax[0]]);up=up*np.sign(up[1])
        P[:,0]+=((nq-q)*ax[0]);P[:,1]+=((nq-q)*ax[1])+(ny-off);aw=-a*w*sg;co,si=np.cos(aw),np.sin(aw);nx=N[:,0]*co-N[:,1]*si;N[:,1]=N[:,0]*si+N[:,1]*co;N[:,0]=nx
        print(side,'hand',hand.sum(),'fingers',fi.sum(),'thumb',(thumb&hand).sum(),'len',round(hl,3))
    o=np.argsort(-G,1)[:,:4];ww=np.take_along_axis(G,o,1);ww/=ww.sum(1,keepdims=True)
# write: the soldier's file with this body in it
lj,lB=load(CAST+'lite-security.glb');lj=json.loads(json.dumps(lj));lp=lj['meshes'][0]['primitives'][0];keep=set()
for a in lj['animations']:
    for s in a['samplers']:keep|={s['input'],s['output']}
keep.add(lj['skins'][0]['inverseBindMatrices']);blob=b'';bv=[];ac=[];mp={}
def push(raw,**v):
    global blob
    blob+=b'\0'*(-len(blob)%4);bv.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(raw),**v));blob+=raw;return len(bv)-1
for i in sorted(keep):
    a=dict(lj['accessors'][i]);v=lj['bufferViews'][a['bufferView']];n=a['count']*NC[a['type']]*np.dtype(CT[a['componentType']]).itemsize;o0=v.get('byteOffset',0)+a.get('byteOffset',0);a['bufferView']=push(lB[o0:o0+n]);a.pop('byteOffset',None);mp[i]=len(ac);ac.append(a)
for a in lj['animations']:
    for s in a['samplers']:s['input']=mp[s['input']];s['output']=mp[s['output']]
lj['skins'][0]['inverseBindMatrices']=mp[lj['skins'][0]['inverseBindMatrices']]
wb=np.round(ww*255).astype(int);wb[:,0]+=255-wb.sum(1)
def A(x,t,ct,target=34962,_s=0,**k):
    ac.append(dict(bufferView=push(x.tobytes(),target=target,**(dict(byteStride=_s) if _s else {})),componentType=ct,count=len(x),type=t,**k));return len(ac)-1
Q=(P*u).astype(np.float32);lj['meshes'][0]['primitives']=[dict(attributes=dict(POSITION=A(Q,'VEC3',5126,min=Q.min(0).tolist(),max=Q.max(0).tolist()),NORMAL=A(np.c_[np.round(N*127),np.zeros(len(N))].astype(np.int8),'VEC3',5120,_s=4,normalized=True),TEXCOORD_0=A(np.round(np.clip(UV,0,1)*65535).astype(np.uint16),'VEC2',5123,normalized=True),JOINTS_0=A(o.astype(np.uint8),'VEC4',5121),WEIGHTS_0=A(wb.astype(np.uint8),'VEC4',5121,normalized=True)),indices=A(I.astype(np.uint16).ravel(),'SCALAR',5123,34963),material=0)]
assert [lj['nodes'][k]['name'] for k in lj['skins'][0]['joints']]==[sj['nodes'][k]['name'] for k in sk['joints']],'joint order'
lI=acc(*load(CAST+'lite-security.glb'),load(CAST+'lite-security.glb')[0]['skins'][0]['inverseBindMatrices']);assert np.abs(lI-acc(sj,sB,sk['inverseBindMatrices'])).max()<1e-3,'bind'
im=[];tx=[]
def tex(t):
    if t is None:return None
    g=j['images'][j['textures'][t['index']]['source']];v=j['bufferViews'][g['bufferView']];o=v.get('byteOffset',0);im.append(dict(bufferView=push(B[o:o+v['byteLength']]),mimeType=g['mimeType']));tx.append(dict(source=len(im)-1));return dict(index=len(tx)-1)
mt=j['materials'][0];pb=mt['pbrMetallicRoughness'];np_=dict(baseColorTexture=tex(pb.get('baseColorTexture')),metallicRoughnessTexture=tex(pb.get('metallicRoughnessTexture')),metallicFactor=(1 if 'hero' in sys.argv else .35),roughnessFactor=1);nt=tex(mt.get('normalTexture'));lj['materials']=[dict(name='skin',pbrMetallicRoughness={k:v for k,v in np_.items() if v is not None},**({'normalTexture':nt} if nt else {}))]
lj.update(accessors=ac,bufferViews=bv,images=im,textures=tx);lj.pop('samplers',None);lj['extensionsUsed']=lj['extensionsRequired']=['KHR_mesh_quantization'];blob+=b'\0'*(-len(blob)%4);lj['buffers']=[dict(byteLength=len(blob))]
js=json.dumps(lj,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob);print(out,len(I),'tris',(28+len(js)+len(blob))>>10,'KB')
