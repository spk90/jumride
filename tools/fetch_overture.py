import sys,re,io,json,concurrent.futures as cf,urllib.parse,struct
import requests,pyarrow.parquet as pq,pyarrow as pa
B='https://overturemaps-us-west-2.s3.amazonaws.com/';R='release/2026-12-16.0/'
X0,X1,Y0,Y1=83.90,84.00,28.18,28.26
S=requests.Session();S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=40,max_retries=4))
def ls(p):
    o=[];t=None
    while 1:
        q={'list-type':'2','prefix':R+p}
        if t:q['continuation-token']=t
        x=S.get(B,params=q,timeout=60).text
        o+=[(k,int(s)) for k,s in re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>',x)]
        m=re.search(r'<NextContinuationToken>([^<]+)',x)
        if not m:return o
        t=m[1]
def rng(k,a,b):
    r=S.get(B+urllib.parse.quote(k),headers={'Range':f'bytes={a}-{b-1}'},timeout=90);assert r.status_code==206,r.status_code;return r.content
class F(io.RawIOBase):
    def __init__(s,k,n,tail):s.k,s.n,s.p,s.t=k,n,0,tail
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def read(s,c=-1):
        a=s.p;b=s.n if c is None or c<0 else min(s.n,a+c);s.p=b
        t0=s.n-len(s.t)
        if a>=t0:return s.t[a-t0:b-t0]
        return rng(s.k,a,b) if b>a else b''
def one(kn):
    k,n=kn;t=rng(k,max(0,n-300000),n);L=struct.unpack('<I',t[-8:-4])[0]+8
    if L>len(t):t=rng(k,n-L,n)
    f=pq.ParquetFile(F(k,n,t));md=f.metadata;hit=[]
    ix={md.schema.column(i).path:i for i in range(md.num_columns)}
    for g in range(md.num_row_groups):
        st={c:md.row_group(g).column(ix['bbox.'+c]).statistics for c in('xmin','xmax','ymin','ymax')}
        if st['xmin'].min<=X1 and st['xmax'].max>=X0 and st['ymin'].min<=Y1 and st['ymax'].max>=Y0:hit.append(g)
    if not hit:return None
    f=pq.ParquetFile(F(k,n,t),pre_buffer=True);tb=f.read_row_groups(hit)
    import pyarrow.compute as pc
    b=tb['bbox'].combine_chunks();g=lambda c:pc.struct_field(b,c)
    m=pc.and_(pc.and_(pc.less_equal(g('xmin'),X1),pc.greater_equal(g('xmax'),X0)),pc.and_(pc.less_equal(g('ymin'),Y1),pc.greater_equal(g('ymax'),Y0)))
    return tb.filter(m)
p,out=sys.argv[1:3];fs=ls(p);print(p,len(fs),'files',sum(n for _,n in fs)>>20,'MB',flush=True)
with cf.ThreadPoolExecutor(24) as ex:r=[t for t in ex.map(one,fs) if t is not None and t.num_rows]
if r:
    t=pa.concat_tables(r,promote_options='default');pq.write_table(t,out);print(out,t.num_rows)
else:print(out,'none')
