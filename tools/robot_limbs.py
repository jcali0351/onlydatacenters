# robosplit.py: cut a solid robot into the ten limbs the game animates, arms hanging, metres, feet on the ground.
import sys,json,struct,numpy as np
sys.argv=['rigman']+sys.argv[1:]
src=open('tools/rig_enemy.py').read();exec(src[:src.index("src,out,H=")])
def rotz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def go(inp,out,K,cx,J,cls,hang,floor):
    j,B=load(inp);n0=[i for i,n in enumerate(j['nodes']) if 'mesh' in n][0];p=j['meshes'][0]['primitives'][0];W=world(j,n0,parents(j))
    P=acc(j,B,p['attributes']['POSITION'])@W[:3,:3].T+W[:3,3];N=acc(j,B,p['attributes']['NORMAL']);N/=np.linalg.norm(N,axis=1,keepdims=True).clip(1e-9);U=acc(j,B,p['attributes']['TEXCOORD_0']);I=acc(j,B,p['indices']).astype(int).reshape(-1,3)
    ext=j['materials'][0]['pbrMetallicRoughness']['baseColorTexture'].get('extensions',{}).get('KHR_texture_transform');
    if ext:U=U*np.array(ext.get('scale',[1,1]))+np.array(ext.get('offset',[0,0]))
    lab=np.array([cls(*c) for c in P[I].mean(1)]);blob=b'';bv=[];ac=[];meshes=[];nodes=[]
    def push(raw,**v):
        nonlocal blob
        blob+=b'\0'*(-len(blob)%4);bv.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(raw),**v));blob+=raw;return len(bv)-1
    def A(x,t,ct,**k):ac.append(dict(bufferView=push(x.tobytes()),componentType=ct,count=len(x),type=t,**k));return len(ac)-1
    PAR=dict(head='torso',armL='torso',armR='torso',legL='torso',legR='torso',foreL='armL',foreR='armR',shinL='legL',shinR='legR');R={n:np.eye(3) for n in J};R.update({k:rotz(v) for k,v in hang.items()})
    order=['torso','head','armL','armR','legL','legR','foreL','foreR','shinL','shinR'];piv={}
    for n in order: # joints after the limbs above them have been turned
        q=PAR.get(n);piv[n]=np.array(J[n],float) if q is None else piv[q]+R[q]@(np.array(J[n],float)-np.array(J[q],float))
    for n in order:
        t=I[lab==n];v,ix=np.unique(t,return_inverse=True);x=((P[v]-J[n])@R[n].T*K).astype(np.float32);q=PAR.get(n)
        meshes.append(dict(name=n,primitives=[dict(attributes=dict(POSITION=A(x,'VEC3',5126,min=x.min(0).tolist(),max=x.max(0).tolist()),NORMAL=A((N[v]@R[n].T).astype(np.float32),'VEC3',5126),TEXCOORD_0=A(U[v].astype(np.float32),'VEC2',5126)),indices=A(ix.ravel().astype(np.uint16),'SCALAR',5123),material=0)]))
        at=(piv[n]-piv[q])*K if q else np.array([0,(piv[n][1]-floor)*K,0]);nodes.append(dict(name=n,mesh=len(meshes)-1,translation=[float(z) for z in at],children=[]));print(n,len(t),end=' ')
    for n,q in PAR.items():nodes[order.index(q)]['children'].append(order.index(n))
    for n in nodes:
        if not n['children']:n.pop('children')
    im=[];tx=[]
    def tex(t):
        g=j['images'][j['textures'][t['index']]['source']];v=j['bufferViews'][g['bufferView']];o=v.get('byteOffset',0);im.append(dict(bufferView=push(B[o:o+v['byteLength']]),mimeType=g['mimeType']));tx.append(dict(source=len(im)-1));return dict(index=len(tx)-1)
    m=j['materials'][0];b=m['pbrMetallicRoughness'];mats=[dict(pbrMetallicRoughness=dict(baseColorTexture=tex(b['baseColorTexture']),metallicRoughnessTexture=tex(b['metallicRoughnessTexture']),metallicFactor=.6,roughnessFactor=1),normalTexture=tex(m['normalTexture']))]
    blob+=b'\0'*(-len(blob)%4);js=json.dumps(dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0])],nodes=nodes,meshes=meshes,materials=mats,images=im,textures=tx,accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(blob))]),separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob);print(out,(len(js)+len(blob))>>10,'KB')
def riot(x,y,z):
    u=x-.05
    if y>.62 and abs(u)<.13 or y>.73 and abs(u)<.2:return'head'
    if x<-.5 and y>-.6:return'foreR'
    if x>.58 and y>-.02:return'foreL'
    if y>.16 and u<-.22:return'foreR' if x<-.48 else'armR'
    if y>.16 and u>.22:return'armL'
    if (y<.1 and abs(u)>.13) or y<-.1:return('shin' if y<-.28 else'leg')+('L' if u>0 else'R')
    return'torso'
go('build/riotbot.glb','build/bot-riot.glb',1.38,.05,dict(torso=(.05,.06,-.2),head=(.05,.64,-.15),armR=(-.27,.55,-.2),foreR=(-.48,.33,-.12),armL=(.37,.55,-.2),foreL=(.57,.36,-.15),legR=(-.17,.02,-.2),shinR=(-.3,-.29,-.15),legL=(.28,.02,-.2),shinL=(.4,-.29,-.15)),riot,dict(armL=-.62,foreL=-.95,legL=-.2,shinL=-.2,legR=.2,shinR=.2),-.895)
def scrap(x,y,z):
    if y>.655:return'head' if -.14<x<.25 else'torso'
    if x<-.27 and y<.56 or x<-.225 and y<.5 and y>.25:return'foreR' if y<.1 else'armR'
    if x>.33 and -.36<y<.57:return'foreL' if y<.17 else'armL'
    if y<.04 and (x<-.1 or x>.125) or y<-.1:return('shin' if y<(-.41 if x>.05 else -.36) else'leg')+('L' if x>.05 else'R')
    return'torso'
go('build/scrap.glb','build/bot-scrap.glb',1.2,.04,dict(torso=(.03,.06,-.04),head=(.05,.62,-.05),armR=(-.3,.5,-.05),foreR=(-.42,.06,-.03),armL=(.37,.5,-.05),foreL=(.53,.16,-.03),legR=(-.12,0,-.02),shinR=(-.14,-.37,0),legL=(.24,0,-.02),shinL=(.24,-.41,0)),scrap,dict(armL=-.2,foreL=-.25,armR=.1,foreR=.05),-.945)
