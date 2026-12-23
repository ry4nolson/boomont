import json,urllib.request,laspy,io,math,time,numpy as np,multiprocessing as mp
h=json.load(open('hier.json'));H=h['H'];R=6378137;LAT0,LON0=30.0860,-94.1018;MLAT=111132.0;MLON=111320.0*math.cos(math.radians(LAT0))
C=1.5;X0,Y0=-15100,-15700;W,Hh=int((6800+15100)/C),int((12000+15700)/C)
def one(k):
    for i in range(6):
        try:
            r=urllib.request.urlopen('https://s3-us-west-2.amazonaws.com/usgs-lidar-public/USGS_LPC_TX_Neches_B1_2016_LAS_2018/ept-data/%s.laz'%k,timeout=60).read();break
        except Exception as e: time.sleep(1+i)
    else:return k,None
    l=laspy.read(io.BytesIO(r));c=np.asarray(l.classification);m=np.isin(c,(1,2,9,17));x=np.asarray(l.x)[m];y=np.asarray(l.y)[m];z=np.asarray(l.z)[m];c=c[m];I=np.asarray(l.intensity)[m]
    gx=((np.degrees(x/R)-LON0)*MLON-X0)/C;gy=(-(np.degrees(2*np.arctan(np.exp(y/R))-math.pi/2)-LAT0)*MLAT-Y0)/C
    gx=gx.astype(np.int32);gy=gy.astype(np.int32);m=(gx>=0)&(gx<W)&(gy>=0)&(gy<Hh)&(z>-5)&(z<220)
    if not m.any():return k,0
    gx,gy,z,c,I=gx[m],gy[m],(z[m]*20).astype(np.int16),c[m],I[m];a,b0=gx.min(),gy.min();w=gx.max()-a+1;hh=gy.max()-b0+1;ix=(gy-b0)*w+gx-a;n=w*hh
    top=np.full(n,-32000,np.int16);np.maximum.at(top,ix,z);g=c==2;lo=np.full(n,32000,np.int16);np.minimum.at(lo,ix[g],z[g]);s=np.bincount(ix[g],I[g],n).astype(np.float32);q=np.bincount(ix[g],minlength=n).astype(np.uint16);wat=np.zeros(n,bool);wat[ix[c==9]]=1
    return k,(a,b0,top.reshape(hh,w),lo.reshape(hh,w),s.reshape(hh,w),q.reshape(hh,w),wat.reshape(hh,w))
if __name__=='__main__':
    K=sorted((k for k in H if int(k.split('-')[0])<=8),key=lambda k:-H[k]);print(len(K),W,Hh,flush=True)
    import os
    from concurrent.futures import ProcessPoolExecutor
    p=ProcessPoolExecutor(3);list(p.map(abs,range(3)))   # start small, before the big arrays exist
    new=not os.path.exists('lidar.done');done=set() if new else set(open('lidar.done').read().split())
    def mm(n,d,v):
        if new:
            a=np.lib.format.open_memmap(n,'w+',d,(Hh,W))
            if v:a[:]=v
            return a
        return np.load(n,mmap_mode='r+')
    T=mm('lT.npy',np.int16,-32000);L=mm('lL.npy',np.int16,32000);S=mm('lS.npy',np.float32,0);Q=mm('lC.npy',np.uint16,0);A=mm('lA.npy',bool,0);t=time.time()
    K=[k for k in K if k not in done];log=open('lidar.done','a');bad=0
    for b0 in range(0,len(K),12):
        for k,r in p.map(one,K[b0:b0+12]):
            if r is None:bad+=1;continue
            if r:
                a,b,tt,ll,ss,qq,ww=r;sl=np.s_[b:b+tt.shape[0],a:a+tt.shape[1]];T[sl]=np.maximum(T[sl],tt);L[sl]=np.minimum(L[sl],ll);S[sl]+=ss;Q[sl]+=qq;A[sl]|=ww
            log.write(k+'\n')
        log.flush()
        if b0%120==0:print(b0,int(time.time()-t),bad,flush=True)
    I=np.lib.format.open_memmap('lI.npy','w+',np.uint16,(Hh,W));H2=np.lib.format.open_memmap('lQ.npy','w+',np.uint8,(Hh,W))
    for r in range(0,Hh,500):I[r:r+500]=S[r:r+500]/np.maximum(Q[r:r+500],1);H2[r:r+500]=np.minimum(Q[r:r+500],255)
    print('done',bad,time.time()-t)
