import urllib.request,re,io,json,concurrent.futures as f,pyarrow.parquet as pq,pyarrow as pa,time
B='https://overturemaps-us-west-2.s3.amazonaws.com/'
class H(io.RawIOBase):
    def __init__(s,k,n): s.k,s.n,s.p=k,n,0; s.tail=s.get(n-3000000,n) if n>3000000 else s.get(0,n); s.t0=max(0,n-3000000)
    def get(s,a,b):
        for i in range(4):
            try: return urllib.request.urlopen(urllib.request.Request(B+s.k,headers={'Range':f'bytes={a}-{b-1}'}),timeout=60).read()
            except Exception as e: err=e; time.sleep(1)
        raise err
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def read(s,n=-1):
        if n<0:n=s.n-s.p
        a=s.p;b=min(s.n,a+n);s.p=b
        if a>=s.t0:return s.tail[a-s.t0:b-s.t0]
        return s.get(a,b)
    def readinto(s,b): d=s.read(len(b)); b[:len(d)]=d; return len(d)
BB=(-94.27,29.98,-94.02,30.22)
def main(theme):
    x=urllib.request.urlopen(B+f'?list-type=2&prefix=release/2026-12-16.0/theme={theme}/').read().decode()
    k=[(a,int(b)) for a,b in re.findall(r'<Key>(.*?)</Key><.*?<Size>(\d+)',x) if a.endswith('parquet')]
    def one(q):
        h=H(*q);p=pq.ParquetFile(h);md=p.metadata;names=[md.row_group(0).column(i).path_in_schema for i in range(md.num_columns)]
        ix={n:names.index('bbox.'+n) for n in['xmin','xmax','ymin','ymax']};hit=[]
        for g in range(md.num_row_groups):
            r=md.row_group(g);s={n:r.column(i).statistics for n,i in ix.items()}
            if s['xmin'].min<BB[2] and s['xmax'].max>BB[0] and s['ymin'].min<BB[3] and s['ymax'].max>BB[1]: hit.append(g)
        if not hit:return None
        return p.read_row_groups(hit)
    out=[]
    with f.ThreadPoolExecutor(12) as ex:
        for t in ex.map(one,k):
            if t is not None: out.append(t);print(t.num_rows,flush=True)
    t=pa.concat_tables(out,promote_options='default');b=t['bbox'].combine_chunks();c=lambda n:b.field(n).to_numpy(zero_copy_only=False)
    m=(c('xmin')<BB[2])&(c('xmax')>BB[0])&(c('ymin')<BB[3])&(c('ymax')>BB[1]);t=t.filter(pa.array(m));print(theme,t.num_rows,t.schema.names);pq.write_table(t,theme.split('/')[-1].split('=')[-1]+'.parquet')
import sys;main(sys.argv[1])
