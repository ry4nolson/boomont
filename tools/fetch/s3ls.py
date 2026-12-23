import sys,re,urllib.request,urllib.parse
def ls(prefix,delim='/',b='tnris-data-warehouse',region='us-east-1',cap=20000):
    tok=None;out=[]
    while 1:
        q={'list-type':'2','prefix':prefix,'max-keys':'1000'}
        if delim:q['delimiter']=delim
        if tok:q['continuation-token']=tok
        s=urllib.request.urlopen(f'https://{b}.s3.{region}.amazonaws.com/?'+urllib.parse.urlencode(q),timeout=40).read().decode()
        out+=[(k,int(z)) for k,z in re.findall(r'<Contents><Key>(.*?)</Key>.*?<Size>(\d+)</Size>',s)]+[(k,-1) for k in re.findall(r'<CommonPrefixes><Prefix>(.*?)</Prefix>',s)]
        m=re.search(r'<NextContinuationToken>(.*?)<',s)
        if not m or len(out)>cap:return out
        tok=m[1]
if __name__=='__main__':
    for k,z in ls(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else '/'):print(k,z if z>=0 else '')
