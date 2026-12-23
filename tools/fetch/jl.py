from s3ls import ls
import urllib.request,struct,json,numpy as np
from concurrent.futures import ThreadPoolExecutor
from s2w import utm,LAT0,LON0,MLAT,MLON
q=[x for x in ls('LCD/collection/stratmap-2017-35cm-50cm-chambers-jefferson-liberty/items/lpc/stratmap-2017-50cm-jefferson_',None) if x[0].endswith('.laz')]
q=[x for x in q if any(('jefferson_'+t) in x[0] for t in('309455','309456','309463','309464','299407','299408'))];print(len(q),sum(z for _,z in q)/1e9)
def hd(k):
    b=urllib.request.urlopen(urllib.request.Request('https://tnris-data-warehouse.s3.us-east-1.amazonaws.com/'+k[0],headers={'Range':'bytes=0-400'}),timeout=60).read()
    mx,mn,my,ny,mz,nz=struct.unpack('<6d',b[179:227]);return k[0],k[1],(mn,ny,mx,my,nz,mz)
with ThreadPoolExecutor(12) as p:h=list(p.map(hd,q))
print(h[0]);E0,N0=utm(LAT0,LON0)
T=np.load('lT.npy',mmap_mode='r');out=[]
for k,z,b in h:
    x0,x1=b[0]-E0,b[2]-E0;y0,y1=N0-b[3],N0-b[1]
    if x1<-15100 or x0>6800 or y1<-15700 or y0>17500:continue
    i0,i1=[int(np.clip((v+15100)/1.5,0,T.shape[1])) for v in(x0,x1)];j0,j1=[int(np.clip((v+15700)/1.5,0,T.shape[0])) for v in(y0,y1)]
    t=T[j0:j1:20,i0:i1:20];c=(t>-30000).mean() if t.size else 0
    if c<.35:out.append((k,z))
print(len(out),sum(z for _,z in out)/1e9);json.dump(out,open('jl.json','w'))
