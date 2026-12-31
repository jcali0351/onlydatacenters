# robot_split.py spider|rack in.glb out.glb : cut a full-detail robot into parts, each with its pivot at the joint
import sys,json,struct,numpy as np
kind,src,out=sys.argv[1:4]
raw=open(src,'rb').read();jl=struct.unpack('<I',raw[12:16])[0];j=json.loads(raw[20:20+jl]);B=memoryview(raw)[28+jl:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];return np.frombuffer(B,t,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
p=j['meshes'][0]['primitives'][0];P=acc(p['attributes']['POSITION']).astype('f4');U=acc(p['attributes']['TEXCOORD_0']);I=acc(p['indices']).reshape(-1,3).astype(np.int64);C=(P[I[:,0]]+P[I[:,1]]+P[I[:,2]])/3
parts={}
def rotY(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]],'f4')
def rotZ(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]],'f4')
if kind=='spider':
    def segd(X,a,b):
        d=b-a;t=np.clip(((X-a)@d)/(d@d),0,1);return np.linalg.norm(X-a-t[:,None]*d,axis=1)
    leg=np.zeros(len(C),int)-1;az=np.arctan2(.653,.757)
    for q,(sx,sz) in enumerate(((1,1),(-1,1),(1,-1),(-1,-1))):
        X=C*np.array([sx,1,sz]);u=X[:,0]*.757+X[:,2]*.653;v=X[:,0]*.653-X[:,2]*.757;L=np.stack([u,C[:,1],v],1)
        H,K,A=np.array([.356,-.085,0.]),np.array([.722,.262,0.]),np.array([1.085,-.53,0.])
        dh=segd(L,H,K);da=segd(L,K,np.array([1.15,-.72,0]));inq=(X[:,0]>0)&(X[:,2]>0)
        body=(X[:,0]<.41)&(X[:,2]<.44)&(C[:,1]>.165)
        near=inq&~body&(((dh<.125)&(u>.31)&(np.abs(v)<.12))|((da<.2)&(u>.62)))
        kh=(H-K)/np.linalg.norm(H-K);ka=(A-K)/np.linalg.norm(A-K);side=(L-K)@(ka-kh)
        s=np.where(side>0,1,0);s=np.where((s==1)&(C[:,1]<-.485),2,s);leg[near]=s[near]+10*q
    T=(C[:,1]>.478)&(np.abs(C[:,0])<.2)
    parts['body']=(leg<0)&~T,np.eye(3),np.zeros(3);parts['turret']=T,np.eye(3),np.array([0,.478,-.17])
    # one leg serves all four: the model is symmetric. Leg frame: +X outward, Y up.
    R=rotY(az)
    for n,k,o in (('femur',0,(.356,-.085)),('shin',1,(.722,.262)),('foot',2,(1.085,-.53))):parts[n]=leg==k,R,np.array([o[0],o[1],0])
else:
    x,y,z=C.T;ax=np.abs(x);cls=np.full(len(C),0)
    head=(y>.665)&(ax<.2);arm=(ax>.212)&(y>.38)&(y<.588)|(ax>.31)&(y>.3);lg=((y<.04)&(ax>.155))|((y<-.1))
    J={'torso':(0,-.02,-.1),'head':(0,.66,-.09)};
    parts['torso']=~(head|arm|lg),np.eye(3),np.array(J['torso']);parts['head']=head,np.eye(3),np.array(J['head'])
    for s,S in ((1,'L'),(-1,'R')):
        q=x*s>0;a=rotZ(-s*1.12)
        parts['arm'+S]=arm&q&(ax<=.4),a,a@np.array([s*.235,.52,-.12]);parts['fore'+S]=arm&q&(ax>.4),a,a@np.array([s*.4,.52,-.12])
        parts['leg'+S]=lg&q&(y>-.385),np.eye(3),np.array([s*.2,-.03,-.09]);parts['shin'+S]=lg&q&(y<=-.385),np.eye(3),np.array([s*.2,-.4,-.06])
blob=bytearray();views=[];accs=[];meshes=[];nodes=[]
def put(b):
    while len(blob)%4:blob.append(0)
    views.append({'buffer':0,'byteOffset':len(blob),'byteLength':len(b)});blob.extend(b);return len(views)-1
def A(x,t,mm=False):
    v=put(x.tobytes());a={'bufferView':v,'componentType':5125 if x.dtype==np.uint32 else 5126,'count':len(x),'type':t}
    if mm:a['min']=x.min(0).tolist();a['max']=x.max(0).tolist()
    accs.append(a);return len(accs)-1
for n,(m,R,o) in parts.items():
    f=I[m];u,inv=np.unique(f,return_inverse=True);q=(P[u]@np.asarray(R,'f4').T-np.asarray(o,'f4')).astype('<f4');pr={'attributes':{'POSITION':A(q,'VEC3',True),'TEXCOORD_0':A(U[u].astype('<f4'),'VEC2')},'indices':A(inv.reshape(-1).astype('<u4'),'SCALAR'),'material':0}
    meshes.append({'name':n,'primitives':[pr]});nodes.append({'name':n,'mesh':len(meshes)-1});print(n,len(f),np.round(q.min(0),2),np.round(q.max(0),2))
m=j['materials'][p['material']];imgs=[];tx=[]
for i in j['images']:v=j['bufferViews'][i['bufferView']];imgs.append({'mimeType':i['mimeType'],'bufferView':put(bytes(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))})
g={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':[m],'textures':[{'source':t['source']} for t in j['textures']],'images':imgs,'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
while len(blob)%4:blob.append(0)
g['buffers'][0]['byteLength']=len(blob);js=json.dumps(g).encode();js+=b' '*(-len(js)%4);open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+bytes(blob))
