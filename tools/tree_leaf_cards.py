# leafbake.py name in.glb outprefix K tile atlas : split a tree into wood + leaf cards photographed from the original
import sys,json,struct,io,numpy as np
from PIL import Image
from scipy.cluster.vq import kmeans2
from scipy.spatial import cKDTree
from scipy import ndimage as ND
Image.MAX_IMAGE_PIXELS=None
name,src,out,K,TS,AT=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6])
raw=open(src,'rb').read();jl=struct.unpack('<I',raw[12:16])[0];j=json.loads(raw[20:20+jl]);B=memoryview(raw)[28+jl:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
    assert not v.get('byteStride') or v['byteStride']==n*np.dtype(t).itemsize
    return np.frombuffer(B,t,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
p=j['meshes'][0]['primitives'][0];P=acc(p['attributes']['POSITION']);U=acc(p['attributes']['TEXCOORD_0']);I=acc(p['indices']).reshape(-1,3)
m=j['materials'][p['material']];im=j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']];v=j['bufferViews'][im['bufferView']]
tex=np.asarray(Image.open(io.BytesIO(bytes(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))).convert('RGB'));H,W=tex.shape[:2]
C=(P[I[:,0]]+P[I[:,1]]+P[I[:,2]])/3;uc=(U[I[:,0]]+U[I[:,1]]+U[I[:,2]])/3
N=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
rgb=tex[np.clip((uc[:,1]%1*H).astype(int),0,H-1),np.clip((uc[:,0]%1*W).astype(int),0,W-1)].astype(np.float32)/255
r,g,b=rgb.T;sat=1-rgb.min(1)/(rgb.max(1)+1e-6);y=C[:,1]
leaf={'oak':(g>r*1.12)&(sat>.3)&(y>-.3),'maple':(r>g*1.7)&(sat>.5)&(y>-.55),'pine':(g>r*1.04)&(y>-.58),'birch':(g>r*1.08)&(sat>.25)&(y>-.74),'cherry':(r>g*1.25)&(b>g*1.05)&(y>-.5)}[name]
vox=np.floor((C+1)*24).astype(np.int64);key=vox[:,0]*4096+vox[:,1]*64+vox[:,2];n=np.bincount(key,minlength=4096*50);l=np.bincount(key,weights=leaf,minlength=4096*50);fr=(l/np.maximum(n,1))[key]
wood=(~leaf)&(fr<.72)|(fr<.06);wood&=~(leaf&(fr>=.06))
fol=(fr>=.06)&(leaf|(fr>.3))
print(name,'faces',len(I),'leaf %.2f'%leaf.mean(),'wood %.2f'%wood.mean())
# wood subset -> glb, without loose scraps
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
_,wv=np.unique(np.round(P*4000).astype(np.int32)@np.array([1,10007,100140049],dtype=np.int64),return_inverse=True);wv=wv.reshape(-1);ww=wv[I[wood]];cn,lab=connected_components(coo_matrix((np.ones(len(ww)*2),(np.r_[ww[:,0],ww[:,1]],np.r_[ww[:,1],ww[:,2]])),shape=(wv.max()+1,)*2),directed=False)
sz=np.bincount(lab[ww[:,0]],minlength=cn);keep=sz[lab[ww[:,0]]]>max(1500,.004*len(ww));print('scraps dropped %.3f'%(1-keep.mean()));tmp=np.flatnonzero(wood);wood[tmp[~keep]]=False
wi=I[wood];u,inv=np.unique(wi,return_inverse=True);wp=P[u].astype('<f4');wu=U[u].astype('<f4');vn=np.zeros((wv.max()+1,3),np.float32);fa=np.cross(P[wi[:,1]]-P[wi[:,0]],P[wi[:,2]]-P[wi[:,0]]);[np.add.at(vn,wv[wi[:,q]],fa) for q in range(3)];vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-20;wn=vn[wv[u]].astype('<f4');wx=inv.reshape(-1).astype('<u4')
mk=np.zeros((H,W),bool)
for a_,b_,c_ in ((1/3,1/3,1/3),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7),(1,0,0),(0,1,0),(0,0,1)):
    q=U[I[wood]];q=q[:,0]*a_+q[:,1]*b_+q[:,2]*c_;mk[np.clip((q[:,1]%1*H).astype(int),0,H-1),np.clip((q[:,0]%1*W).astype(int),0,W-1)]=True
lk=np.zeros((H,W),bool);lk[np.clip((uc[~wood][:,1]%1*H).astype(int),0,H-1),np.clip((uc[~wood][:,0]%1*W).astype(int),0,W-1)]=True
mk=ND.binary_closing(mk,iterations=2)&~(lk&~mk);ii=ND.distance_transform_edt(~mk,return_distances=False,return_indices=True);tex=tex[ii[0],ii[1]]
jpg=io.BytesIO();Image.fromarray(tex).save(jpg,'JPEG',quality=95);parts=[wp.tobytes(),wu.tobytes(),wx.tobytes(),jpg.getvalue(),wn.tobytes()];off=[];blob=b''
for q in parts:off.append(len(blob));blob+=q+b'\0'*(-len(q)%4)
g_={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':[{'attributes':{'POSITION':0,'TEXCOORD_0':1,'NORMAL':3},'indices':2,'material':0}]}],'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.9}}],'textures':[{'source':0}],'images':[{'bufferView':3,'mimeType':'image/jpeg'}],
'accessors':[{'bufferView':0,'componentType':5126,'count':len(wp),'type':'VEC3','min':wp.min(0).tolist(),'max':wp.max(0).tolist()},{'bufferView':1,'componentType':5126,'count':len(wu),'type':'VEC2'},{'bufferView':2,'componentType':5125,'count':len(wx),'type':'SCALAR'},{'bufferView':4,'componentType':5126,'count':len(wn),'type':'VEC3'}],'bufferViews':[{'buffer':0,'byteOffset':o,'byteLength':len(q)} for o,q in zip(off,parts)],'buffers':[{'byteLength':len(blob)}]}
js=json.dumps(g_).encode();js+=b' '*(-len(js)%4);open(out+'-wood-full.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+blob)
# far trunk source: one color and normal per point, so it can be simplified without texture seams
fw=wv[I[wood]];fu,fi=np.unique(fw,return_inverse=True);fi=fi.reshape(-1,3);cs=np.zeros((wv.max()+1,3));ct=np.zeros(wv.max()+1)
for q in range(3):np.add.at(cs,fw[:,q],rgb[wood]**2.2);np.add.at(ct,fw[:,q],1)
fp=np.zeros((wv.max()+1,3));fp[wv]=P;np.savez(out+'-far.npz',P=fp[fu].astype('f4'),N=vn[fu].astype('f4'),C=(cs[fu]/ct[fu,None]).astype('f4'),I=fi.astype('u4'))
# cards
fc,fn,fk=C[fol],N[fol],rgb[fol];lin=fk**2.2
rng=np.random.default_rng(4);s=fc[rng.choice(len(fc),min(60000,len(fc)),False)];ce,_=kmeans2(s*np.array([1,1.25,1]),K,iter=40,minit='++',seed=3);ce/=np.array([1,1.25,1])
d,ix=cKDTree(ce).query(fc,k=3);mid=np.array([np.median(fc[:,0]),np.quantile(fc[:,1],.35),np.median(fc[:,2])])
per=AT//TS;atlas=np.zeros((AT,AT,4),np.float32);quads=[];slot=0
rad=np.linalg.norm(fc-mid,axis=1);R=np.quantile(rad,.97)
for k in range(K):
    sel=np.zeros(len(fc),bool)
    for q in range(3):sel|=(ix[:,q]==k)&(d[:,q]<d[:,0]*1.3+.004)
    if sel.sum()<300:continue
    c=fc[sel];nn=fn[sel];cc=lin[sel];o=np.median(c,0);dr=o-mid;dr[1]*=.35;dr/=np.linalg.norm(dr)+1e-6
    a=dr;up=np.array([0,1.,0]);t=np.cross(up,a);t/=np.linalg.norm(t)+1e-6;a2=np.cross(t,up)
    tilt=rng.uniform(-.25,.25);u1=up*np.cos(tilt)+t*np.sin(tilt);t1=t*np.cos(tilt)-up*np.sin(tilt)
    for (X,Y,Zv) in ((t1,u1,a2),(a2,u1,-t1),(t1,-a2,up)):
        if slot>=per*per:raise SystemExit('atlas full')
        px,py,pz=(c-o)@X,(c-o)@Y,(c-o)@Zv;lo=[np.quantile(px,.002),np.quantile(py,.002)];hi=[np.quantile(px,.998),np.quantile(py,.998)]
        w=max(hi[0]-lo[0],1e-3);h=max(hi[1]-lo[1],1e-3);cx,cy=(lo[0]+hi[0])/2,(lo[1]+hi[1])/2;S=2;G=TS*S;pad=3*S
        gx=((px-lo[0])/w*(G-2*pad)+pad).astype(int);gy=((hi[1]-py)/h*(G-2*pad)+pad).astype(int);ok=(gx>=0)&(gx<G)&(gy>=0)&(gy<G)
        # shade: facing the card or the sky is brighter, deeper leaves are darker
        lit=nn@Zv*.45+nn[:,1]*.75+(nn@X)*.35;lit=np.clip((lit+.25)/.95,0,1);lit=lit*lit*(3-2*lit);dep=(pz-pz.min())/(np.ptp(pz)+1e-6);sh=(.22+1.05*lit)*(.45+.65*dep)
        ok&=np.abs(pz)<np.quantile(np.abs(pz),.62)
        od=np.argsort(pz[ok],kind='stable');T=np.zeros((G,G,4),np.float32);T[gy[ok][od],gx[ok][od],:3]=(cc*sh[:,None])[ok][od];T[gy[ok][od],gx[ok][od],3]=1
        # close pinholes, never widen the outline
        for _ in range(2):
            hole=(T[...,3]==0)&(ND.uniform_filter(T[...,3],3)>.6);wsum=ND.uniform_filter(T[...,3],3)
            for q in range(3):
                f=ND.uniform_filter(T[...,q]*T[...,3],3)/np.maximum(wsum,1e-6);T[...,q][hole]=f[hole]
            T[...,3][hole]=1
        A=T[...,3].reshape(TS,S,TS,S).mean((1,3));Q=(T[...,:3]*T[...,3:]).reshape(TS,S,TS,S,3).mean((1,3))/np.maximum(A,1e-6)[...,None]
        e=A<=0;ii=ND.distance_transform_edt(e,return_distances=False,return_indices=True);Q=Q[ii[0],ii[1]]
        sy,sx=slot//per,slot%per;atlas[sy*TS:(sy+1)*TS,sx*TS:(sx+1)*TS,:3]=Q;atlas[sy*TS:(sy+1)*TS,sx*TS:(sx+1)*TS,3]=A
        pw=w*TS/(TS-6)/2;ph=h*TS/(TS-6)/2;q0=o+X*cx+Y*cy
        quads.append(([q0-X*pw-Y*ph,q0+X*pw-Y*ph,q0+X*pw+Y*ph,q0-X*pw+Y*ph],[sx/per,sy/per],k));slot+=1
# keep the average brightness of the original leaves
al=atlas[...,3]>.5;gain=.72*lin.mean()/atlas[...,:3][al].mean();atlas[...,:3]*=gain;print('gain %.2f'%gain)
img=np.concatenate([np.clip(atlas[...,:3],0,1)**(1/2.2),atlas[...,3:]],2);Image.fromarray((img*255).astype(np.uint8)).save(out+'-leaf.png')
V=[];UV=[];NN=[];AO=[];e=.5/AT
for q,(u0,v0),k in quads:
    for i,(a,b_) in enumerate(((0,1),(1,1),(1,0),(0,0))):
        pnt=np.array(q[i]);V.append(pnt);UV.append([u0+a/per+(e if a==0 else -e),v0+b_/per+(e if b_==0 else -e)]);nr=(pnt-mid)/R;nq=nr*.75+np.array([0,.45,0]);NN.append(nq/(np.linalg.norm(nq)+1e-6));AO.append(np.clip(.5+.6*np.linalg.norm(nr),.5,1.06))
np.savez(out+'-leaf.npz',V=np.array(V,'f4'),UV=np.array(UV,'f4'),N=np.array(NN,'f4'),AO=np.array(AO,'f4'));print('cards',len(quads),'tris',len(quads)*2)
