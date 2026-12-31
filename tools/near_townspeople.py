import sys,json,struct,numpy as np,subprocess
from scipy.spatial import cKDTree
src=open('tools/rig_enemy.py').read();sys.argv=['x'];exec(src[:src.index("src,out,H=")])
for r in["activist","neighbor","organizer","planner","chair","councilor"]:
    subprocess.run(['node','tools/gun_pack.mjs',CAST+r+'.glb',f'build/n-{r}.glb','18000','1024','82'],stdout=subprocess.DEVNULL,env={**__import__('os').environ,'CREASE':'80'})
    j,B=load(f'build/n-{r}.glb');n0=[i for i,n in enumerate(j['nodes']) if 'mesh' in n][0];p=j['meshes'][0]['primitives'][0];W=world(j,n0,parents(j));P=acc(j,B,p['attributes']['POSITION'])@W[:3,:3].T+W[:3,3];N=acc(j,B,p['attributes']['NORMAL']);N/=np.linalg.norm(N,axis=1,keepdims=True).clip(1e-9);U=acc(j,B,p['attributes']['TEXCOORD_0']);I=acc(j,B,p['indices']).astype(int).ravel()
    ext=j['materials'][0]['pbrMetallicRoughness']['baseColorTexture'].get('extensions',{}).get('KHR_texture_transform')
    if ext:U=U*np.array(ext.get('scale',[1,1]))+np.array(ext.get('offset',[0,0]))
    tj,tB=load(CAST+f'town-{r}.glb');q=tj['meshes'][0]['primitives'][0]['attributes'];T=acc(tj,tB,q['POSITION']);TN=acc(tj,tB,q['NORMAL']);TJ=acc(tj,tB,q['JOINTS_0']).astype(int);TW=acc(tj,tB,q['WEIGHTS_0']);D=np.zeros((len(T),TJ.max()+1));np.add.at(D,(np.arange(len(T))[:,None],TJ),TW)
    d,ix=cKDTree(np.c_[T,TN*.04]).query(np.c_[P,N*.04],k=6);w=1/(d+.003)**2;w/=w.sum(1,keepdims=True);V=np.einsum('nk,nkj->nj',w,D[ix]);o=np.argsort(-V,1)[:,:4];ww=np.take_along_axis(V,o,1);ww/=ww.sum(1,keepdims=True);wb=np.round(ww*255).astype(int);wb[:,0]+=255-wb.sum(1)
    blob=b'';bv=[];ac=[]
    def push(raw,**v):
        global blob
        blob+=b'\0'*(-len(blob)%4);bv.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(raw),**v));blob+=raw;return len(bv)-1
    def A(x,t,ct,_s=0,**k):ac.append(dict(bufferView=push(x.tobytes(),**(dict(byteStride=_s) if _s else {})),componentType=ct,count=len(x),type=t,**k));return len(ac)-1
    x=P.astype(np.float32);g=j['images'][j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']];v=j['bufferViews'][g['bufferView']];ob=v.get('byteOffset',0)
    pr=dict(attributes=dict(POSITION=A(x,'VEC3',5126,min=x.min(0).tolist(),max=x.max(0).tolist()),NORMAL=A(np.c_[np.round(N*127),np.zeros(len(N))].astype(np.int8),'VEC3',5120,normalized=True,_s=4),TEXCOORD_0=A(np.round(np.clip(U,0,1)*65535).astype(np.uint16),'VEC2',5123,normalized=True),_BI=A(o.astype(np.uint8),'VEC4',5121),_BW=A(wb.astype(np.uint8),'VEC4',5121,normalized=True)),indices=A(I.astype(np.uint16),'SCALAR',5123),material=0);im=push(B[ob:ob+v['byteLength']])
    blob+=b'\0'*(-len(blob)%4);js=json.dumps(dict(asset=dict(version='2.0'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0)],meshes=[dict(primitives=[pr])],materials=[dict(pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.82))],images=[dict(bufferView=im,mimeType=g['mimeType'])],textures=[dict(source=0)],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(blob))]),separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    open(f'build/near-{r}.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob);print(r,len(I)//3,len(P),(len(js)+len(blob))>>10,'KB')
