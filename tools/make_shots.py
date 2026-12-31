import sys;sys.path.insert(0,'tools');from make_blasts import *
S={k:onset(rd(D+k+'.ogg')) for k in['shot_01','shot_02','shot_03','bang_01','bang_03','bang_06','bang_07','bang_09','cannon_01','cannon_02','cannon_04','cannon_05']};S={k:v/np.abs(v).max() for k,v in S.items()}
# family: crack rate, body rate, body low-pass, body weight, thump Hz, thump weight, dry decay, tail seconds, tail weight, action clack, length
F=dict(r556=(1.25,.95,3400,.8,88,.55,15,.75,.20,.10,.62),r762=(1.0,1.2,2500,1.0,72,.75,12,.9,.24,.12,.72),smg=(1.5,.78,4200,.6,120,.4,21,.5,.13,.13,.45),pistol=(.92,1.3,2700,1.05,62,.9,9,1.1,.30,.05,.95),shotgun=(.78,1.55,2100,1.2,50,1.0,7.5,1.25,.34,0,1.15),heavy=(.74,1.6,1900,1.25,43,1.15,8,1.4,.36,.10,1.1))
cr=['shot_01','shot_02','shot_03'];bo=['bang_01','bang_07','bang_03','cannon_01','cannon_04','cannon_02']
for n,(c,b,lp,bw,th,tw,dec,tail,wet,cl,L) in F.items():
    for i in range(3):
        j=rng.uniform(.96,1.05);t=np.arange(int(L*SR))/SR
        click=np.zeros(len(t));m=int(.0022*SR);click[:m]=rng.standard_normal(m)*np.linspace(1,0,m)
        crack=filt(slow(S[cr[i]],1/(c*j)),'highpass',700);body=filt(slow(S[bo[(i+(3 if n in('shotgun','heavy','pistol') else 0))%6]],b*j),'lowpass',lp);thump=np.sin(2*np.pi*(th*.62*t+th*.9*(1-np.exp(-t*30))/30))*np.exp(-t*dec*1.3)
        x=mixd(L,[(click,.8,0),(crack,.95,.0006),(body,bw,.0015),(thump,tw,.001)]);x*=np.exp(-t*dec*.42)*.8+.2*np.exp(-t*3.2)
        w=room(x,tail,1700)[:len(t)];x=x/np.abs(x).max()+w/np.abs(w).max()*wet
        if cl:
            for at,f in((.034,3600),(.058,2500)):l=int(.016*SR);p=int(at*SR);x[p:p+l]+=filt(rng.standard_normal(l),'bandpass',[f*.7,f*1.4])*np.exp(-np.arange(l)/l*6)*cl*2
        save(x,f'cms/cast/snd-{n}-{i+1}.mp3',.95,'3')
