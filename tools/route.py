import pyarrow.parquet as pq,struct,heapq,math,json,numpy as np
t=pq.read_table('seg.pq',columns=['class','names','geometry','connectors']).to_pylist()
def ls(b):
    e='<' if b[0]==1 else '>';k,n=struct.unpack(e+'II',b[1:9]);return [struct.unpack_from(e+'dd',b,9+i*16) for i in range(n)]
M=(98100,110830);W={'trunk':1,'primary':1,'secondary':1.05,'tertiary':1.2,'unclassified':1.6,'residential':1.8,'track':2,'path':1.5,'footway':1.5,'steps':1.5}
key=lambda p:(round(p[0]*1e6),round(p[1]*1e6));G={};P={}
def build(foot):
    G.clear()
    for r in t:
        w=W.get(r['class'],2.5)
        if not foot and r['class'] in('path','footway','steps','track',None):continue
        if foot and r['class'] not in('path','footway','steps'):w*=1.5
        g=ls(r['geometry'])
        for a,b in zip(g,g[1:]):
            d=math.hypot((a[0]-b[0])*M[0],(a[1]-b[1])*M[1]);A,B=key(a),key(b)
            G.setdefault(A,[]).append((B,d*w,d,r['class'],(r['names'] or {}).get('primary')));G.setdefault(B,[]).append((A,d*w,d,r['class'],(r['names'] or {}).get('primary')))
def near(la,lo):
    k=(lo*1e6,la*1e6);return min(G,key=lambda q:((q[0]-k[0])*.9)**2+((q[1]-k[1]))**2)
def go(a,b):
    D={a:0};pr={};h=[(0,a)]
    while h:
        d,u=heapq.heappop(h)
        if u==b:break
        if d>D[u]:continue
        for v,w,l,c,n in G[u]:
            if d+w<D.get(v,1e18):D[v]=d+w;pr[v]=(u,l,c,n);heapq.heappush(h,(d+w,v))
    if b not in D:return None
    o=[];u=b;L=0;names={}
    while u!=a:
        v,l,c,n=pr[u];o.append(u);L+=l;names[(c,n)]=names.get((c,n),0)+l;u=v
    o.append(a);return o[::-1],L,sorted(((round(v),k) for k,v in names.items()),key=lambda x:-x[0])[:7]
S=[('Lakeside',28.2209,83.9573),('Hemja',28.2730,83.9400),('Nayapul',28.2985,83.7679),('Birethanti',28.3125,83.7750),('Syauli Bazar',28.3490,83.8080),('Chhomrong',28.4150,83.8170),('Sinuwa',28.4240,83.8290),('Bamboo',28.4480,83.8450),('Dovan',28.4660,83.8570),('Himalaya',28.4860,83.8740),('Deurali',28.4990,83.8900),('MBC',28.5247,83.9036),('ABC',28.5306,83.8780)]
out=[]
for i,(a,b) in enumerate(zip(S,S[1:])):
    build(i>=2);A,B=near(*a[1:]),near(*b[1:])
    r=go(A,B);sl=math.hypot((a[2]-b[2])*M[0],(a[1]-b[1])*M[1])
    print(a[0],'->',b[0],None if not r else (round(r[1]),'straight',round(sl),'snap',round(math.hypot((A[0]/1e6-a[2])*M[0],(A[1]/1e6-a[1])*M[1])),r[2]))
    out.append(dict(a=a[0],b=b[0],p=[(x/1e6,y/1e6) for x,y in r[0]] if r else None))
json.dump(out,open('route_raw.json','w'))
