"""Measured joints (metres, Blender axes) and the few rules each companion needs. Left side only: the right is mirrored."""
import math
import numpy as np
A=np.array
def sash_weights(P,W,B,ss,smooth,J):
    x,y,z=P.T
    # the hands and sleeves take nothing from the legs or hips, the body nothing from the forearms
    far=ss(.215,.245,np.abs(x))*ss(1.30,1.20,z)*ss(.70,.74,z)
    for s,k in(('L',1),('R',-1)):
        side=(x*k>0);armb=[B[b+s] for b in('Clav','Arm','Fore','Hand')]
        m=far*side;keep=W[:,armb].sum(1).clip(1e-6);W2=np.zeros_like(W);W2[:,armb]=W[:,armb]/keep[:,None];ok=keep>.02;W=np.where((ok)[:,None],W*(1-m[:,None])+W2*m[:,None],W)
        body=ss(.19,.16,np.abs(x))*ss(1.30,1.2,z);W[:,[B['Fore'+s],B['Hand'+s]]]*=(1-body)[:,None]
    # no weight may cross to the other leg
    for s,k in(('L',1),('R',-1)):
        m=ss(-.02,.02,x*k)*ss(.80,.70,z)+ss(.9,.7,z)*0;low=ss(.80,.72,z);f=1-low*(1-ss(-.012,.012,x*k))
        W[:,[B[b+s] for b in('UpLeg','Leg','Foot','Toe')]]*=f[:,None]
    W=W/W.sum(1,keepdims=True).clip(1e-6);m=(ss(.70,.78,z)*ss(1.12,1.04,z)*ss(.215,.20,np.abs(x)))[:,None]   # the jacket's skirt bends as one cloth
    return W*(1-m)+smooth(W,14)*m
def sash_after(P,W,B,ss,smooth,J):
    x,y,z=P.T
    m=ss(.018,.034,x)*ss(.192,.178,x)*ss(1.10,1.04,z)*ss(.585,.60,z)*np.where(z>.76,ss(-.143,-.150,y),ss(-.118,-.130,y));m=smooth(m[:,None],1)[:,0]
    low=ss(.95,.80,z);W=W*(1-m)[:,None];W[:,B['SashA']]+=m*(1-low);W[:,B['SashB']]+=m*low;return W
def sash_cloth(F,loop,g):
    """The sash hangs from the knot, is pushed forward by the left thigh and lags a little behind it."""
    a=[]
    for G,r in F:
        d=G['Hips'].T@G['UpLegL']@A([0,0,-1.]);a.append(max(0,math.atan2(-d[1],-d[2])))
    a=A(a);b=a.copy()
    for i in range(len(a)*(2 if loop else 1)):
        k=i%len(a);q=b[k-1] if(k or loop) else a[0];b[k]=q+(a[k]-q)*.45
    u=np.maximum(a*.92,b)
    for i,(G,r) in enumerate(F):
        G['SashA']=G['Hips']@g['rx'](-u[i]*.72);G['SashB']=G['Hips']@g['rx'](-u[i]*.50)
def skin_tone(c):return (c[...,0]>.16)&(c[...,0]>c[...,2]*1.25)
def leather(c):return np.clip(c.mean(-1,keepdims=True)*.16,.02,.10)*A([1,.98,.96])
WHO={
'enforcer':dict(file='companion-tang',label='Tang suit companion',
 joints=dict(Hips=(0,.01,1.0),Spine=(0,.005,1.13),Chest=(0,.012,1.29),Neck=(0,.045,1.525),Head=(0,.02,1.60),HeadTop=(0,0,1.84),
  ClavL=(.03,.04,1.475),ArmL=(.195,.045,1.44),ForeL=(.277,.042,1.19),HandL=(.322,-.012,.945),TipL=(.302,-.05,.76),
  UpLegL=(.095,.012,.945),LegL=(.155,.01,.51),FootL=(.232,.082,.105),ToeL=(.255,-.06,.035),ToeEndL=(.27,-.165,.03),
  SashA=(.09,-.15,1.11),SashB=(.10,-.158,.87),SashTip=(.105,-.16,.61)),
 extra={'SashA':'Hips','SashB':'SashA'},next={'SashA':'SashB'},tips={'SashB':'SashTip'},late=('SashA','SashB'),
 stance=dict(width=.165,toe=11,drop=-.002,arm=.05,elbow=-.20,hand=.03),weights=sash_weights,after=sash_after,cloth=sash_cloth,
 repaint=dict(where=lambda p:p.z<.11,what=skin_tone,to=leather),
 greet=dict(upper=(-.42,-.42,-.80),fore=(-.34,-.93,.10),hand=(-.36,-.93,-.02),roll=1.15),
 walk=dict(chest=.7,swing=.85,out=.27,outf=.20,drop=.018,width=.115)),
}
