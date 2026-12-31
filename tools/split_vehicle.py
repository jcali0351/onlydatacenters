# parts.py kind in.glb out.glb : cut a one-piece vehicle into named moving parts, in meters, nose toward +z, standing on the ground.
import sys,json,struct,io,numpy as np
from PIL import Image
kind,inp,out=sys.argv[1:4];sys.argv=['x'];src=open('/home/claude/work/rigman.py').read();exec(src[:src.index("src,out,H=")])
j,B=load(inp);par=parents(j);n0=[i for i,n in enumerate(j['nodes']) if 'mesh' in n][0];p=j['meshes'][0]['primitives'][0];W=world(j,n0,par)
P=acc(j,B,p['attributes']['POSITION'])@W[:3,:3].T+W[:3,3];N=acc(j,B,p['attributes']['NORMAL'])@np.linalg.inv(W[:3,:3]);N/=np.linalg.norm(N,axis=1,keepdims=True).clip(1e-9);UV=acc(j,B,p['attributes']['TEXCOORD_0']);I=acc(j,B,p['indices']).astype(int).reshape(-1,3)
if j['accessors'][p['attributes']['TEXCOORD_0']].get('normalized') is None and UV.max()>2:UV/=4095.
m=P[I].mean(1);x,y,z=m.T
if kind=='ifv':
    k=3.62;tur=(y>np.where((np.abs(z)>.3)|(x>.25),.062,.04))&((x<.41)|(y>.085));gun=tur&(x<-.40)&(y>.07)&(y<.17)&(np.abs(z+.0)<.09);G={'hull':(~tur,(0,0,0)),'turret':(tur&~gun,(-.02,.036,0)),'gun':(gun,(-.40,.118,0))}
if kind=='heli':
    k=7.6;top=(y>.262)&(x<.72)|(y>.17)&(np.hypot(x+.187,z)>.24)&~((x>.68)&(np.abs(z)<.06))&(x<.95);tail=(np.hypot(x-.816,y-.165)<.175)&(np.abs(z)>.022)&(x>.6)&(np.abs(z)<.12)&~((y>.262)&(np.abs(z)>.1));top&=~tail;G={'body':(~top&~tail,(0,0,0)),'rotor':(top,(-.187,.29,0)),'tail':(tail,(.816,.165,float(np.median(z[tail])) if tail.any() else 0))}
if kind=='jet':
    k=8.6;G={'body':(np.ones(len(m),bool),(0,0,0))}
lo=P.min(0);mat=j['materials'][0];bt=mat['pbrMetallicRoughness']['baseColorTexture'];t=j['textures'][bt['index']];im=j['images'][t['source'] if 'source' in t else list(t['extensions'].values())[0]['source']];v=j['bufferViews'][im['bufferView']];img=Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB').resize((2048,2048),Image.LANCZOS)
R=lambda q:np.stack([q[:,2],q[:,1],-q[:,0]],1) # -x nose becomes +z
blob=b'';bv=[];ac=[];me=[];nd=[]
def push(a,ty,ct,**k_):
    global blob
    blob+=b'\0'*(-len(blob)%4);d=a.tobytes();bv.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(d)));blob+=d;ac.append(dict(bufferView=len(bv)-1,componentType=ct,count=len(a),type=ty,**k_));return len(ac)-1
abs_={}
for n,(s,piv) in G.items():
    u,inv=np.unique(I[s],return_inverse=True);c=np.array(piv,float);q=R((P[u]-c)*k).astype(np.float32);at=R(((c-[0,lo[1],0])*k)[None])[0];abs_[n]=at
    if n=='hull' or n=='body':at=R(((np.zeros(3)-[0,lo[1],0])*k)[None])[0]
    me.append(dict(primitives=[dict(attributes=dict(POSITION=push(q,'VEC3',5126,min=q.min(0).tolist(),max=q.max(0).tolist()),NORMAL=push(R(N[u]).astype(np.float32),'VEC3',5126),TEXCOORD_0=push(UV[u].astype(np.float32),'VEC2',5126)),indices=push(inv.reshape(-1).astype(np.uint32),'SCALAR',5125),material=0)]))
    pt={'gun':'turret'}.get(n);nd.append(dict(name=n,mesh=len(me)-1,translation=[float(e) for e in (at-(abs_[pt] if pt else 0))]));print(n,s.sum(),np.round(at,2),np.round(q.min(0),2),np.round(q.max(0),2))
for i,n in enumerate(nd):
    if n['name']=='gun':nd[1]['children']=[i]
b=io.BytesIO();img.save(b,'JPEG',quality=82);d=b.getvalue();blob+=b'\0'*(-len(blob)%4);bv.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(d)));blob+=d;blob+=b'\0'*(-len(blob)%4)
ch={c for n in nd for c in n.get('children',[])}
js=json.dumps(dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[i for i in range(len(nd)) if i not in ch])],nodes=nd,meshes=me,materials=[dict(pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=.25,roughnessFactor=.62))],textures=[dict(source=0)],images=[dict(bufferView=len(bv)-1,mimeType='image/jpeg')],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(blob))]),separators=(',',':')).encode();js+=b' '*(-len(js)%4)
open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob);print(out,(len(blob)>>10),'KB')
