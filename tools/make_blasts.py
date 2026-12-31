# Big explosions out of the CC0 recordings: crack on top, a slowed cannon for the body, a sub drop, then falling rubble and a rolling tail.
import numpy as np,subprocess,sys
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
SR=44100;D='build/bang/';rng=np.random.default_rng(7)
def rd(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).astype(float)
def slow(x,k):n=int(len(x)*k);return np.interp(np.arange(n)/k,np.arange(len(x)),x)
def filt(x,k,f):return sosfilt(butter(2,f,k,fs=SR,output='sos'),x)
def onset(x):return x[max(0,np.argmax(np.abs(x)>.25*np.abs(x).max())-60):]
def mixd(L,parts):
    o=np.zeros(int(L*SR))
    for x,v,at in parts:i=int(at*SR);m=min(len(x),len(o)-i);o[i:i+m]+=x[:m]*v
    return o
def save(x,name,peak=.95,q='2'):
    x=x/np.abs(x).max();x=np.tanh(x*1.7)/np.tanh(1.7);n=int(.25*SR);x[-n:]*=np.linspace(1,0,n)**2;x=x/np.abs(x).max()*peak;subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a',q,name],input=x.astype(np.float32).tobytes());print(name,round(len(x)/SR,2),'s')
def room(x,t,lp):n=int(t*SR);ir=rng.standard_normal(n)*np.exp(-np.arange(n)/SR*5/t);ir=filt(ir,'lowpass',lp);ir/=np.sqrt((ir**2).sum());return fftconvolve(x,ir)
if __name__=='__main__':
    for i,(a,b,c,k) in enumerate([('cannon_01','bang_01','fw_02',1.75),('cannon_02','bang_03','fw_06',1.6),('cannon_04','bang_07','fw_01',1.95),('cannon_05','bang_09','fw_03',1.85)]):
        A,B,Cc=onset(rd(D+a+'.ogg')),onset(rd(D+b+'.ogg')),onset(rd(D+c+'.ogg'));body=filt(slow(A,k),'lowpass',2600);t=np.arange(int(1.1*SR))/SR;sub=np.sin(2*np.pi*(30*t+26*(1-np.exp(-t*7))/7*1.6))*np.exp(-t*4.2)
        rub=np.zeros(int(1.9*SR))
        for _ in range(70):p=int((.18+rng.exponential(.45))*SR);l=rng.integers(200,1500);
        for _ in range(90):
            p=int((.15+rng.exponential(.42))*SR);l=int(rng.integers(250,1600))
            if p+l<len(rub):rub[p:p+l]+=filt(rng.standard_normal(l),'bandpass',sorted(rng.uniform(300,3200,2)+[0,400]))*np.exp(-np.arange(l)/l*5)*rng.uniform(.1,.5)*np.exp(-p/SR*1.1)
        core=mixd(2.6,[(filt(Cc,'highpass',900),.5,0),(B,.8,.003),(body/np.abs(body).max(),1.15,.006),(sub,.95,.004)]);w=room(core,1.5,900)[:len(core)];o=core+w/np.abs(w).max()*.42;o[:len(rub)]+=rub*.4;save(o,f'cms/cast/snd-blast-{i+1}.mp3')
    A=onset(rd(D+'fw_04.ogg'));L=mixd(1.7,[(filt(slow(onset(rd(D+'cannon_03.ogg')),1.3),'lowpass',4000),1,0),(filt(rng.standard_normal(int(1.5*SR)),'bandpass',[500,5200])*np.exp(-np.arange(int(1.5*SR))/SR*3.4),.3,.02)]);save(L,'cms/cast/snd-launch-1.mp3',.9)
