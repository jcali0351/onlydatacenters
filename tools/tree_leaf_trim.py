# leaftrim.py prefix atlas tile : trims each leaf card to an octagon around its leaves. Card order becomes: one per cluster, then the rest.
import sys,numpy as np
from PIL import Image
pre,AT,TS=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);z=np.load(pre+'-leaf.npz');A=np.asarray(Image.open(pre+'-leaf.png'))[...,3]/255.;per=AT//TS;n=len(z['V'])//4;V=[];U=[];N=[];O=[];I=[];area=0
order=[i for k in range(3) for i in range(k,n,3)]
for q in order:
    sy,sx=q//per,q%per;m=A[sy*TS:(sy+1)*TS,sx*TS:(sx+1)*TS]>.06;yy,xx=np.nonzero(m);x=(xx+.5)/TS;y=1-(yy+.5)/TS;e=1.6/TS
    # half planes: x,y bounds and diagonals
    x0,x1,y0,y1=max(0,x.min()-e),min(1,x.max()+e),max(0,y.min()-e),min(1,y.max()+e);a,b=(x+y).min()-1.5*e,(x+y).max()+1.5*e;c,d=(x-y).min()-1.5*e,(x-y).max()+1.5*e
    P=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
    for nx,ny,k in ((1,1,b),(-1,-1,-a),(1,-1,d),(-1,1,-c)):
        R=[]
        for i in range(len(P)):
            p,r=P[i],P[(i+1)%len(P)];fp=nx*p[0]+ny*p[1]-k;fr=nx*r[0]+ny*r[1]-k
            if fp<=0:R.append(p)
            if fp*fr<0:t=fp/(fp-fr);R.append((p[0]+(r[0]-p[0])*t,p[1]+(r[1]-p[1])*t))
        P=R
    p=np.array(P);area+=.5*abs(np.dot(p[:,0],np.roll(p[:,1],-1))-np.dot(p[:,1],np.roll(p[:,0],-1)));b0=len(V)
    w=np.stack([(1-p[:,0])*(1-p[:,1]),p[:,0]*(1-p[:,1]),p[:,0]*p[:,1],(1-p[:,0])*p[:,1]],1);s=slice(q*4,q*4+4)
    V+=list(w@z['V'][s]);U+=list(w@z['UV'][s]);nn=w@z['N'][s];N+=list(nn/np.linalg.norm(nn,axis=1,keepdims=True));O+=list(w@z['AO'][s]);I+=[(b0,b0+i,b0+i+1) for i in range(1,len(p)-1)]
    if q==order[n//3-1]:lead=len(I)
np.savez(pre+'-leaf2.npz',V=np.array(V,'f4'),UV=np.array(U,'f4'),N=np.array(N,'f4'),AO=np.array(O,'f4'),I=np.array(I,'u4'),L=np.array([lead]));print(pre,'card area kept %.2f'%(area/n),'verts',len(V),'tris',len(I),'lead',lead)
