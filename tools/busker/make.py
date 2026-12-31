# the guitar player's songs, out of a real steel string guitar. somebody at meta recorded every fret on every string three ways and gave it away (cc0)
# git clone https://github.com/facebookincubator/Meta-open-sound, then
# python3 tools/busker/make.py Meta-open-sound/systems/instruments/meta-steel-guitar/ogg
# needs numpy, ffmpeg and node. songs.js says what gets played, this plays it: how hard, how sloppy, and when a string quits. writes web/sounds/busk-*.mp3
import json,subprocess,sys,os,numpy as np
H=os.path.dirname(os.path.abspath(__file__));S=sys.argv[1].rstrip('/')+'/';SR=44100
A=json.loads(subprocess.run(['node',H+'/songs.js','json'],capture_output=True,check=True,text=True).stdout);OPEN=A['OPEN'];NAMES=['LowE','A','D','G','B','HighE'];PC=['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B']
have=set(os.listdir(S));cache={};info=[]
def load(e,m,v):
    k=(e,m,v)
    if k in cache:return cache[k]
    def fn(m,v):return f"INSGuitarSteel_String{NAMES[e]}_Vel0{v}_{PC[m%12]}{m//12-1}_01.ogg"
    f=fn(m,v);sh=0
    if f not in have:
        for d in(1,-1,2,-2):
            if fn(m-d,v) in have:f=fn(m-d,v);sh=d;break
        else:raise SystemExit('missing '+f)
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',S+f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    # pitch it really is, from a stretch after the pick
    f0=440*2**((m-sh-69)/12);a=x[int(.25*SR):int(1.45*SR)];n=1<<19;sp=np.abs(np.fft.rfft(a*np.hanning(len(a)),n));cs=[]
    for h in(1,2,3):
        lo,hi=[int(f0*h*2**(c/1200)*n/SR) for c in(-60,60)];i=lo+np.argmax(sp[lo:hi]);cs.append((sp[i],1200*np.log2(i*SR/n/(f0*h))))
    c=max(cs)[1]
    env=np.abs(x);on=int(np.argmax(env>env.max()*.12));x=x[max(0,on-int(.004*SR)):]
    info.append((f,round(c,1),round(on/SR,3),sh));cache[k]=(x,sh*100-c,np.abs(x[:int(.4*SR)]).max(),float(np.sqrt((x[:SR]**2).mean())));return cache[k]
def at(x,cents):
    r=2**(cents/1200);t=np.arange(int(len(x)/r)-2)*r;i=t.astype(int);f=t-i;return x[i]*(1-f)+x[i+1]*f
def play(s,seed):
    rng=np.random.default_rng(seed);q=30/s['bpm'];P=s['meter']*2;R=16*P*q;E=R+3.5;out=np.zeros(int((E+7)*SR));evs=[]
    for b,B in enumerate(s['bars']):
        for k,v in enumerate(B['ev']):
            if not v['n']:continue
            t0=(E if b==16 else (b*P+k)*q);wob=rng.normal(0,.005);es=sorted(map(int,v['n']))
            up=s['how']=='strum' and k%2;es=es[::-1] if up else es
            for j,e in enumerate(es):
                fr=v['n'][str(e)];tune=v['t']==e
                if b==16:gap=.055*j;vel=2;g=.8
                elif s['how']=='strum':
                    gap=(.011 if up else .013)*j;bass=k==0 and j==0
                    vel=3 if k==0 and j==0 else 2 if k in(0,2,6) else 1;g=(.95 if bass else [.62,0,.85,0,.6,.5,.85,.52][k])*(1-.04*j)
                else:
                    gap=0 if tune or len(es)==1 else .004*j
                    if tune:vel,g=2,1.05
                    elif j==0 and k%4==0 and s['how']=='pick' or k==0:vel,g=(2,.8 if k==0 else .62)
                    else:vel,g=1,(.5 if s['how']=='pick' else .42)
                evs.append([t0+max(-.004,wob)+gap+rng.normal(0,.0025),e,fr,vel,g*10**(rng.normal(0,.9)/20),b])
    evs.sort(key=lambda z:z[0])
    for i,(t,e,fr,vel,g,b) in enumerate(evs):
        stop=None
        for t2,e2,f2,_,_,b2 in evs[i+1:]:
            if e2==e:stop=t2;break
        # hand comes off when the chord changes: fretted notes quit, open ones ring
        if fr and b<16:
            nb=next((x for x in range(b+1,17) if s['bars'][x]['ch']!=s['bars'][b]['ch'] ),None)
            if nb is not None and nb<16:
                off=nb*P*q-.02;stop=off if stop is None else min(stop,off)
        if b<16:stop=min(stop,R+2.6) if stop is not None and stop<E else R+2.6
        x,c,pk,rms=load(e,OPEN[e]+fr,vel);y=at(x,c+rng.normal(0,2))*g*(.055/rms)
        n0=int((t+.01)*SR)
        if stop is not None:
            d=int((stop-t)*SR);fd=int((.03 if stop<R else .9)*SR)
            if stop>=R:d-=fd
            if len(y)>d>0:y=y[:d+fd].copy();m=min(fd,len(y)-d);y[d:d+m]*=np.cos(np.linspace(0,np.pi/2,m))**2
        n1=min(len(out),n0+len(y));out[n0:n1]+=y[:n1-n0]
    # a little bit of outside: two soft bounces off the bridge
    w=out.copy()
    for d,g in((.021,.10),(.047,.06)):
        k=int(d*SR);w[k:]+=g*np.convolve(out,np.ones(9)/9,'same')[:-k]
    w*=.5/np.sqrt((w[:int(R*SR)]**2).mean())*.25;w=np.tanh(w*1.0)/1.0
    m=int(1.5*SR);w[-m:]*=np.linspace(1,0,m)
    return w,R,E
if __name__=='__main__':
    o=H+'/../../web/sounds'
    for i,s in enumerate(A['songs']):
        w,R,E=play(s,409+i);pk=np.abs(w).max();raw=(w*32767).clip(-32768,32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-map_metadata','-1','-b:a','80k',f'{o}/busk-{i}.mp3'],input=raw,check=True)
        print(s['n'],'round',round(R,3),'end at',round(E,3),'peak',round(pk,2),os.path.getsize(f'{o}/busk-{i}.mp3'))
    c=sorted(info,key=lambda z:-abs(z[1]));print(len(info),'samples. furthest off pitch before fixing',c[:5],'late start',max(z[2] for z in info),'shifted',[z for z in info if z[3]])
