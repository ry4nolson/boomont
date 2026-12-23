# aerial photo quarter quads -> one local grid, 0.75 m, 4 bands, uint8, on disk
import json,urllib.request,os,sys,numpy as np,rasterio,time,math
from rasterio.windows import Window
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import map_coordinates,zoom
from s2w import utm,LAT0,LON0,MLAT,MLON
C=.75;X0,Y0=-15100,-15700;W,H=29400,44400
L=json.load(open('naip.json'))
def get(k):
    f='naip/'+k[0][-20:]
    if not(os.path.exists(f) and os.path.getsize(f)==k[1]):
        for i in range(5):
            try: urllib.request.urlretrieve('https://tnris-data-warehouse.s3.us-east-1.amazonaws.com/'+k[0],f);break
            except Exception as e:print(e,flush=True);time.sleep(2)
    return f
with ThreadPoolExecutor(6) as p:F=list(p.map(get,L))
print('downloaded',flush=True)
out=np.lib.format.open_memmap('photo.npy','w+',np.uint8,(H,W,4))
for f in F:
    d=rasterio.open(f);a=d.read();t=d.transform;print(f,a.shape,d.crs,tuple(t)[:6],flush=True)
    # local extent of this quad from its corners (utm 15 nad83, near enough to wgs84)
    B=512
    # inverse by brute: test each output block's corners in utm
    for r0 in range(0,H,B):
        ys=Y0+(np.arange(r0,min(H,r0+B)+15,16)+.5)*C
        for c0 in range(0,W,B):
            xs=X0+(np.arange(c0,min(W,c0+B)+15,16)+.5)*C
            cx=np.array([xs[0],xs[-1],xs[0],xs[-1]]);cy=np.array([ys[0],ys[0],ys[-1],ys[-1]])
            E,N=utm(LAT0-cy/MLAT,LON0+cx/MLON);c=(E-t.c)/t.a-.5;r=(N-t.f)/t.e-.5
            if c.max()<0 or r.max()<0 or c.min()>a.shape[2]-1 or r.min()>a.shape[1]-1:continue
            X,Y=np.meshgrid(xs,ys);E,N=utm(LAT0-Y/MLAT,LON0+X/MLON);c=(E-t.c)/t.a-.5;r=(N-t.f)/t.e-.5
            h=min(H,r0+B)-r0;w=min(W,c0+B)-c0
            gi,gj=np.mgrid[0:h,0:w]/16.0
            c=map_coordinates(c,[gi,gj],order=1);r=map_coordinates(r,[gi,gj],order=1)
            ok=(c>0)&(r>0)&(c<a.shape[2]-1.01)&(r<a.shape[1]-1.01)
            if not ok.any():continue
            ci=c[ok].astype(np.int32);ri=r[ok].astype(np.int32);fc=(c[ok]-ci).astype(np.float32);fr=(r[ok]-ri).astype(np.float32)
            v=np.stack([(a[b,ri,ci]*(1-fc)*(1-fr)+a[b,ri,ci+1]*fc*(1-fr)+a[b,ri+1,ci]*(1-fc)*fr+a[b,ri+1,ci+1]*fc*fr) for b in range(4)],-1)
            blk=np.array(out[r0:r0+h,c0:c0+w]);vv=(v+.5).astype(np.uint8);good=vv.max(1)>0;m=np.zeros(ok.shape,bool);m[ok]=good;blk[m]=vv[good];out[r0:r0+h,c0:c0+w]=blk
    del a
out.flush();print('done',flush=True)
