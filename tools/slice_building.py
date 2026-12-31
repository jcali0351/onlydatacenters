# slice.py in.glb out.glb scale cell [texSize] : cut a finished building along a grid. The picture stays whole; every cell becomes one piece the game can knock out.
import sys,json,struct,io,numpy as np
from PIL import Image
sys.argv,A=['x'],sys.argv;src=open('/home/claude/work/rigman.py').read();exec(src[:src.index("src,out,H=")])
inp,out,scale,cell=A[1],A[2],float(A[3]),float(A[4]);tx=int(A[5]) if len(A)>5 else 2048;DOORS=[[float(v) for v in d.split(',')] for d in A[6:]] # x0,x1,y0,y1,leaves (meters, seen from the front)
j,B=load(inp);par=parents(j);n0=[i for i,n in enumerate(j['nodes']) if 'mesh' in n][0];p=j['meshes'][0]['primitives'][0];W=world(j,n0,par)
P=acc(j,B,p['attributes']['POSITION'])@W[:3,:3].T+W[:3,3];N=acc(j,B,p['attributes']['NORMAL'])@np.linalg.inv(W[:3,:3]);N/=np.linalg.norm(N,axis=1,keepdims=True).clip(1e-9);UV=acc(j,B,p['attributes']['TEXCOORD_0']);I=acc(j,B,p['indices']).astype(int).reshape(-1,3)
if j['accessors'][p['attributes']['TEXCOORD_0']].get('normalized') is None and UV.max()>2:UV/=4095.
mat=j['materials'][0];bt=mat['pbrMetallicRoughness']['baseColorTexture'];ext=bt.get('extensions',{}).get('KHR_texture_transform')
if ext:UV=UV*np.array(ext.get('scale',[1,1]))+np.array(ext.get('offset',[0,0]))
P=P*scale;lo,hi=P.min(0),P.max(0);P-=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2];lo,hi=P.min(0),P.max(0);dim=hi-lo
im=j['images'][j['textures'][bt['index']].get('source',0)] if 'source' in j['textures'][bt['index']] else j['images'][list(j['textures'][bt['index']]['extensions'].values())[0]['source']]
v=j['bufferViews'][im['bufferView']];img=Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB').resize((tx,tx),Image.LANCZOS);px=np.asarray(img)/255.
nc=np.maximum(1,np.round(dim/cell)).astype(int);cs=dim/nc
V=np.concatenate([P,N,UV],1);tris=V[I] # n,3,8
def clip(tris,ax,x):
    d=tris[:,:,ax]-x;s=np.where(np.abs(d)<1e-4,0,np.sign(d));cross=(s.min(1)<0)&(s.max(1)>0)
    if not cross.any():return tris
    new=[]
    for t,dd in zip(tris[cross],d[cross]):
        for side in(1,-1):
            poly=[]
            for a in range(3):
                b=(a+1)%3;da,db=dd[a]*side,dd[b]*side
                if da>=0:poly.append(t[a])
                if da*db<0:u=da/(da-db);poly.append(t[a]+(t[b]-t[a])*u)
            for q in range(1,len(poly)-1):new.append([poly[0],poly[q],poly[q+1]])
    return np.concatenate([tris[~cross],np.array(new)])
# Each door is lifted out of the front wall as its own piece, so the picture on it is the real one.
leaves=[]
for x0,x1,y0,y1,nl,*force in DOORS:
    t=tris[:,:,:3];a,b,c_=t[:,0],t[:,1],t[:,2];D=(b[:,1]-c_[:,1])*(a[:,0]-c_[:,0])+(c_[:,0]-b[:,0])*(a[:,1]-c_[:,1]);D=np.where(np.abs(D)<1e-9,1e9,D);zs=[]
    for fx in np.linspace(.12,.88,6):
        for fy in np.linspace(.12,.88,6):
            mx,my=x0+(x1-x0)*fx,y0+(y1-y0)*fy;w0=((b[:,1]-c_[:,1])*(mx-c_[:,0])+(c_[:,0]-b[:,0])*(my-c_[:,1]))/D;w1=((c_[:,1]-a[:,1])*(mx-c_[:,0])+(a[:,0]-c_[:,0])*(my-c_[:,1]))/D;w2=1-w0-w1;hit=(w0>=0)&(w1>=0)&(w2>=0)
            if hit.any():zs.append(float((w0*a[:,2]+w1*b[:,2]+w2*c_[:,2])[hit].max()))
    zf=force[0] if force else float(np.percentile(zs,60));print(np.round(np.percentile(zs,[0,25,50,75,100]),2),end=' ')
    near=((tris[:,:,0].max(1)>x0)&(tris[:,:,0].min(1)<x1)&(tris[:,:,1].max(1)>y0)&(tris[:,:,1].min(1)<y1)&(tris[:,:,2].max(1)>zf-1.6)&(tris[:,:,2].min(1)<zf+.4));rest,mine=tris[~near],tris[near]
    for ax,v in[(0,x0),(0,x1),(1,y0),(1,y1)]+[(0,x0+(x1-x0)*k/nl) for k in range(1,int(nl))]:mine=clip(mine,ax,v)
    m=mine[:,:,:3].mean(1);print('near',near.sum(),'cut',len(mine),end=' ');inside=(m[:,0]>x0)&(m[:,0]<x1)&(m[:,1]>y0)&(m[:,1]<y1)&(m[:,2]>zf-1.6)&(m[:,2]<zf+.4);tris=np.concatenate([rest,mine[~inside]]);dr=mine[inside];m=m[inside];dr,m=dr[m[:,2]>zf-.32],m[m[:,2]>zf-.32]
    for k in range(int(nl)):
        a0,a1=x0+(x1-x0)*k/nl,x0+(x1-x0)*(k+1)/nl;q=dr[(m[:,0]>=a0)&(m[:,0]<a1)];leaves.append((q,[round(v,3) for v in(a0,a1,y0,y1,zf)]))
    print('door at z',round(zf,2),'triangles',len(dr))
for ax in range(3): # clip against every grid plane on this axis
    for k in range(1,nc[ax]):
        x=lo[ax]+k*cs[ax];d=tris[:,:,ax]-x;s=np.where(np.abs(d)<1e-4,0,np.sign(d));cross=(s.min(1)<0)&(s.max(1)>0)
        if not cross.any():continue
        keep=[tris[~cross]];new=[]
        for t,dd in zip(tris[cross],d[cross]):
            for side in(1,-1):
                poly=[]
                for a in range(3):
                    b=(a+1)%3;da,db=dd[a]*side,dd[b]*side
                    if da>=0:poly.append(t[a])
                    if da*db<0:u=da/(da-db);poly.append(t[a]+(t[b]-t[a])*u)
                for q in range(1,len(poly)-1):new.append([poly[0],poly[q],poly[q+1]])
        tris=np.concatenate(keep+[np.array(new)])
shell=len(tris)
ar=np.linalg.norm(np.cross(tris[:,1,:3]-tris[:,0,:3],tris[:,2,:3]-tris[:,0,:3]),axis=1);tris=tris[ar>1e-5];ar=ar[ar>1e-5]
c=np.clip(((tris[:,:,:3].mean(1)-lo)/cs).astype(int),0,nc-1);key=c[:,0]*10000+c[:,1]*100+c[:,2]
# a crumb of a cell joins its largest neighbour
while True:
    ks,ct=np.unique(key,return_counts=True);area={k:ar[key==k].sum() for k in ks};small=[k for k in ks if area[k]<cell*cell*.12];done=True
    for k in sorted(small,key=lambda k:area[k]):
        x,y,z=k//10000,k//100%100,k%100;nb=[(x+a)*10000+(y+b)*100+z+d for a,b,d in[(0,-1,0),(1,0,0),(-1,0,0),(0,0,1),(0,0,-1),(0,1,0)]];nb=[q for q in nb if q in area and q!=k]
        if nb:key[key==k]=max(nb,key=lambda q:area[q]);done=False;break
    if done:break
o=np.argsort(key,kind='stable');tris,key=tris[o],key[o];nshell=len(tris)
for k,(q,_) in enumerate(leaves):tris=np.concatenate([tris,q]) if len(q) else tris;key=np.concatenate([key,np.full(len(q),10**7+k)])
flat=tris.reshape(-1,8);flat[:,3:6]/=np.linalg.norm(flat[:,3:6],axis=1,keepdims=True).clip(1e-9)
r=np.round(flat*[2000]*1 if 0 else np.c_[flat[:,:3]*2000,flat[:,3:6]*100,flat[:,6:]*8000]).astype(np.int64);_,first,inv=np.unique(r,axis=0,return_index=True,return_inverse=True);U=flat[first];inv=inv.reshape(-1)
cells=[];doors=[];ks=np.unique(key)
for k in ks:
    w=np.where(key==k)[0]
    if k>=10**7:doors.append(leaves[k-10**7][1]+[int(w[0]*3),int(len(w)*3)]);continue
    q=tris[w][:,:,:3].reshape(-1,3);a,b=q.min(0),q.max(0);uvm=tris[w][:,:,6:].mean(1)%1;col=np.median(px[np.clip((uvm[:,1]*tx).astype(int),0,tx-1),np.clip((uvm[:,0]*tx).astype(int),0,tx-1)],0)
    cells.append([round(float(x),3) for x in [*((a+b)/2),*np.maximum(b-a,.12)]]+[int(w[0]*3),int(len(w)*3),int(col[0]*255)<<16|int(col[1]*255)<<8|int(col[2]*255)])
blob=b'';bv=[];ac=[]
def push(x,t,ct,**k):
    global blob
    blob+=b'\0'*(-len(blob)%4);d=x.tobytes();v=dict(buffer=0,byteOffset=len(blob),byteLength=len(d))
    if k.pop('stride',0):v['byteStride']=x.itemsize*x.shape[1]
    bv.append(v);blob+=d;ac.append(dict(bufferView=len(bv)-1,componentType=ct,count=len(x),type=t,**k));return len(ac)-1
Q=U[:,:3].astype(np.float32);nn=np.c_[np.round(U[:,3:6]*127),np.zeros(len(U))].astype(np.int8)
prim=dict(attributes=dict(POSITION=push(Q,'VEC3',5126,min=Q.min(0).tolist(),max=Q.max(0).tolist()),NORMAL=push(nn,'VEC3',5120,normalized=True,stride=1),TEXCOORD_0=push(U[:,6:].astype(np.float32),'VEC2',5126)),material=0)
prim['indices']=push(inv.astype(np.uint32),'SCALAR',5125)
buf=io.BytesIO();img.save(buf,'JPEG',quality=80);d=buf.getvalue();blob+=b'\0'*(-len(blob)%4);bv.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(d)));blob+=d;blob+=b'\0'*(-len(blob)%4)
js=json.dumps(dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name='building',mesh=0,extras=dict(cells=cells,doors=doors,size=[round(float(x),2) for x in dim]))],meshes=[dict(primitives=[prim])],materials=[dict(doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.8))],textures=[dict(source=0,sampler=0)],samplers=[dict(magFilter=9729,minFilter=9987)],images=[dict(bufferView=len(bv)-1,mimeType='image/jpeg')],extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(blob))]),separators=(',',':')).encode();js+=b' '*(-len(js)%4)
open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob);print(out.split('/')[-1],'size',np.round(dim,1),'cells',len(cells),'tris',len(tris),'KB',(28+len(js)+len(blob))>>10)
