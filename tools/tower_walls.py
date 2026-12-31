# towerbake.py in.glb out.npz/png prefix roofY : straight tower walls with the original facade pictured on them. Roof stays geometry.
import sys,json,struct,io,numpy as np
from PIL import Image
from scipy.spatial import ConvexHull
from scipy import ndimage as ND
src,out,PX=sys.argv[1],sys.argv[2],int(sys.argv[3]);TI=[float(x) for x in sys.argv[4].split(',')]  # tier heights, bottom..roof
raw=open(src,'rb').read();jl=struct.unpack('<I',raw[12:16])[0];j=json.loads(raw[20:20+jl]);B=memoryview(raw)[28+jl:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];return np.frombuffer(B,t,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
p=j['meshes'][0]['primitives'][0];P=acc(p['attributes']['POSITION']);U=acc(p['attributes']['TEXCOORD_0']);I=acc(p['indices']).reshape(-1,3);m=j['materials'][p['material']];im=j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']];v=j['bufferViews'][im['bufferView']]
tex=np.asarray(Image.open(io.BytesIO(bytes(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))).convert('RGB'));H,W=tex.shape[:2]
N=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
# several samples per face so walls have no pinholes
S=[];C=[];M=[]
for w in ((1/3,1/3,1/3),(.75,.125,.125),(.125,.75,.125),(.125,.125,.75)):
    S.append(P[I[:,0]]*w[0]+P[I[:,1]]*w[1]+P[I[:,2]]*w[2]);uc=U[I[:,0]]*w[0]+U[I[:,1]]*w[1]+U[I[:,2]]*w[2];C.append(tex[np.clip((uc[:,1]%1*H).astype(int),0,H-1),np.clip((uc[:,0]%1*W).astype(int),0,W-1)]);M.append(N)
S=np.concatenate(S);C=(np.concatenate(C)/255.)**2.2;M=np.concatenate(M)
walls=[];caps=[]
for lo,hi in zip(TI[:-1],TI[1:]):
    s=S[(S[:,1]>lo+.02)&(S[:,1]<hi-.02)&(np.abs(M[:,1])<.5)];q=s[:,[0,2]];
    # robust outline: per direction, the 99.5% support
    A=np.linspace(0,2*np.pi,72,endpoint=False);D=np.stack([np.cos(A),np.sin(A)],1);sup=np.array([np.quantile(q@d,.996) for d in D]);
    pts=[]
    ok=np.ones(72,bool)
    from scipy.spatial import HalfspaceIntersection
    hs=HalfspaceIntersection(np.c_[D,-sup],q.mean(0));h=ConvexHull(hs.intersections);poly=hs.intersections[h.vertices]
    # merge short edges and nearly straight corners
    ch=True
    while ch and len(poly)>4:
        ch=False;e=np.linalg.norm(np.roll(poly,-1,0)-poly,axis=1);i=int(e.argmin());
        if e[i]<float(sys.argv[5]):
            a,b,c,d=poly[i-1],poly[i],poly[(i+1)%len(poly)],poly[(i+2)%len(poly)];r=b-a;t=c-d;dt=r[0]*t[1]-r[1]*t[0]
            if abs(dt)>1e-6:
                k=((d-a)[0]*t[1]-(d-a)[1]*t[0])/dt;x=a+r*k
                if np.linalg.norm(x-(b+c)/2)<.09:poly[i]=x;poly=np.delete(poly,(i+1)%len(poly),0);ch=True;continue
            poly[i]=(b+c)/2;poly=np.delete(poly,(i+1)%len(poly),0);ch=True
    print('tier %.2f..%.2f'%(lo,hi),'walls',len(poly),np.round(poly,2).tolist() if len(poly)<9 else '')
    caps.append((poly,hi));c0=poly.mean(0)
    for i in range(len(poly)):
        a,b=poly[i],poly[(i+1)%len(poly)];L=np.linalg.norm(b-a);T=(b-a)/L;nn=np.array([T[1],-T[0]])
        if nn@(a-c0)<0:a,b=b,a;T=-T;nn=np.array([T[1],-T[0]])
        w=max(2,int(round(L*PX)));hh=int(round((hi-lo)*PX));SS=2;x=(S[:,[0,2]]-a)@T;dp=(a@nn)-S[:,[0,2]]@nn;sel=(x>=0)&(x<L)&(S[:,1]>=lo)&(S[:,1]<hi)&(dp<.2)&((M[:,[0,2]]@nn)>.0)
        gx=(x[sel]/L*w*SS).astype(int);gy=((hi-S[sel,1])/(hi-lo)*hh*SS).astype(int).clip(0,hh*SS-1);dq=dp[sel];sh=(.55+.45*(M[sel][:,[0,2]]@nn))*np.clip(1-np.maximum(dq-.012,0)*5,.35,1);cc=C[sel]*sh[:,None]
        o=np.argsort(-dq,kind='stable');t=np.zeros((hh*SS,w*SS,4));t[gy[o],gx[o],:3]=cc[o];t[gy[o],gx[o],3]=1;al=t[...,3].reshape(hh,SS,w,SS).mean((1,3));r=(t[...,:3]*t[...,3:]).reshape(hh,SS,w,SS,3).mean((1,3))/np.maximum(al,1e-6)[...,None];ii=ND.distance_transform_edt(al<=0,return_distances=False,return_indices=True);r=r[ii[0],ii[1]]
        walls.append(dict(a=a,b=b,lo=lo,hi=hi,n=nn,img=r,cov=(al>0).mean()))
print('coverage min %.2f mean %.2f'%(min(w['cov'] for w in walls),np.mean([w['cov'] for w in walls])))
# pack rows
AW=2048;x=y=rh=0;pos=[]
for w in walls:
    hh,ww=w['img'].shape[:2]
    if x+ww+4>AW:x=0;y+=rh+4;rh=0
    pos.append((x+2,y+2));x+=ww+4;rh=max(rh,hh)
AH=1<<int(np.ceil(np.log2(y+rh+4)));at=np.zeros((AH,AW,3));mk=np.zeros((AH,AW),bool)
for w,(x,y) in zip(walls,pos):hh,ww=w['img'].shape[:2];at[y:y+hh,x:x+ww]=w['img'];mk[y:y+hh,x:x+ww]=1
ii=ND.distance_transform_edt(~mk,return_distances=False,return_indices=True);at=at[ii[0],ii[1]];Image.fromarray((np.clip(at,0,1)**(1/2.2)*255).astype('u1')).save(out+'-wall.png');print('atlas',AW,AH)
V=[];UV=[];NN=[];IX=[]
for w,(x,y) in zip(walls,pos):
    hh,ww=w['img'].shape[:2];b0=len(V);a,b=w['a'],w['b'];V+=[[a[0],w['lo'],a[1]],[b[0],w['lo'],b[1]],[b[0],w['hi'],b[1]],[a[0],w['hi'],a[1]]];UV+=[[x/AW,(y+hh)/AH],[(x+ww)/AW,(y+hh)/AH],[(x+ww)/AW,y/AH],[x/AW,y/AH]];NN+=[[w['n'][0],0,w['n'][1]]]*4
    f=np.cross(np.array(V[b0+1])-V[b0],np.array(V[b0+2])-V[b0]);IX+=[[b0,b0+1,b0+2],[b0,b0+2,b0+3]] if f[[0,2]]@w['n']>0 else [[b0,b0+2,b0+1],[b0,b0+3,b0+2]]
if len(walls)>20: # round towers: smooth normals around the curve
    ce=np.array(V)[:,[0,2]].mean(0);NN=[[*(np.array([q[0],q[2]])-ce),] for q in V];NN=[[a/np.hypot(a,b),0,b/np.hypot(a,b)] for a,b in NN]
for (poly,hi),w in zip(caps,[None]*len(caps)):
    b0=len(V);g=pos[0]
    for q in poly:V.append([q[0],hi,q[1]]);UV.append([(g[0]+4)/AW,(g[1]+4)/AH]);NN.append([0,1,0])
    for i in range(1,len(poly)-1):
        f=np.cross(np.array(V[b0+i])-V[b0],np.array(V[b0+i+1])-V[b0]);IX.append([b0,b0+i,b0+i+1] if f[1]>0 else [b0,b0+i+1,b0+i])
np.savez(out+'-wall.npz',V=np.array(V,'f4'),UV=np.array(UV,'f4'),N=np.array(NN,'f4'),I=np.array(IX,'u4'));print('tris',len(IX))
