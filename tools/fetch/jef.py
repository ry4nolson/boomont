import json,urllib.request,os,sys,time,numpy as np,laspy
from concurrent.futures import ProcessPoolExecutor
from s2w import utm,LAT0,LON0,MLAT,MLON
C=1.5;X0,Y0=-15100,-15700;W,H=14600,22200
# utm -> local, fitted: good to a few cm over this area
gx,gy=np.meshgrid(np.linspace(-16000,8000,25),np.linspace(-17000,19000,37));E,N=utm(LAT0-gy/MLAT,LON0+gx/MLON);E0,N0=utm(LAT0,LON0)
f=lambda E,N:np.stack([np.ones_like(E),E,N,E*E,E*N,N*N],-1)
e,n=(E-E0).ravel()/1e4,(N-N0).ravel()/1e4;KX=np.linalg.lstsq(f(e,n),gx.ravel(),rcond=None)[0];KY=np.linalg.lstsq(f(e,n),gy.ravel(),rcond=None)[0]
def one(k):
    fn='jt/'+k.split('_')[-1]
    for i in range(6):
        try:urllib.request.urlretrieve('https://tnris-data-warehouse.s3.us-east-1.amazonaws.com/'+k,fn);break
        except Exception as ex:time.sleep(2)
    top=low=None
    with laspy.open(fn) as r:
        h=r.header;pts=[]
        e=np.array([h.x_min,h.x_max,h.x_min,h.x_max]);n=np.array([h.y_min,h.y_min,h.y_max,h.y_max]);F=f((e-E0)/1e4,(n-N0)/1e4);ax=((F@KX).min()-X0)/C;ay=((F@KY).min()-Y0)/C;a,b=int(ax)-1,int(ay)-1;w=int(((F@KX).max()-X0)/C)-a+3;hh=int(((F@KY).max()-Y0)/C)-b+3
        top=np.full(w*hh,-32000,np.int16);low=np.full(w*hh,32000,np.int16)
        for p in r.chunk_iterator(3000000):
            c=np.asarray(p.classification);m=(c!=7)&(c!=18)&(c!=12);F=f((np.asarray(p.x)[m]-E0)/1e4,(np.asarray(p.y)[m]-N0)/1e4).astype(np.float64);z=np.asarray(p.z)[m];c=c[m]
            i=((F@KX-X0)/C).astype(np.int32)-a;j=((F@KY-Y0)/C).astype(np.int32)-b;ok=(i>=0)&(j>=0)&(i<w)&(j<hh)&(z>-5)&(z<220);q=j[ok]*w+i[ok];z=(z[ok]*20).astype(np.int16);np.maximum.at(top,q,z);g=c[ok]==2;np.minimum.at(low,q[g],z[g])
    os.remove(fn);return k,a,b,top.reshape(hh,w),low.reshape(hh,w)
if __name__=='__main__':
    os.makedirs('jt',exist_ok=True);L=[k for k,_ in json.load(open('jl.json'))];p=ProcessPoolExecutor(3);list(p.map(abs,range(3)))
    new=not os.path.exists('jef.done');done=set() if new else set(open('jef.done').read().split())
    if new:
        for n,v in(('T',-32000),('L',32000)):
            a=np.lib.format.open_memmap(f'm{n}.npy','w+',np.int16,(H,W));o=np.load(f'l{n}.npy',mmap_mode='r');a[:o.shape[0]]=o;a[o.shape[0]:]=v;a.flush()
    T=np.load('mT.npy',mmap_mode='r+');G=np.load('mL.npy',mmap_mode='r+');L=[k for k in L if k not in done];t=time.time();log=open('jef.done','a')
    for s in range(0,len(L),6):
        for k,a,b,tt,ll in p.map(one,L[s:s+6]):
            i0,j0=max(a,0),max(b,0);i1,j1=min(W,a+tt.shape[1]),min(H,b+tt.shape[0])
            if i1>i0 and j1>j0:
                sl=np.s_[j0:j1,i0:i1];ss=np.s_[j0-b:j1-b,i0-a:i1-a];T[sl]=np.maximum(T[sl],tt[ss]);G[sl]=np.minimum(G[sl],ll[ss])
            log.write(k+'\n')
        log.flush();print(s+6,len(L),int(time.time()-t),flush=True)
    print('done',flush=True)
