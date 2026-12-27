# Makes the Pokhara map files: python3 -I pokhara.py OUTDIR
# One base file (heights, roads, lake, a small box for every house) and one
# file for each 800 m square (real house outlines and trees).
import pyarrow.parquet as pq,shapely,math,json,base64,numpy as np,collections,sys,os
from shapely import wkb,STRtree
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union,nearest_points
from scipy.ndimage import gaussian_filter,map_coordinates,median_filter
OUT=sys.argv[1];rs=np.random.RandomState(7);LAT0,LON0=28.2095,83.9575
kx=111320*math.cos(math.radians(LAT0));ky=110830
P=lambda g:shapely.transform(g,lambda a:(a[:,:2]-[LON0,LAT0])*[kx,ky])
X0,X1,Y0,Y1=-4400,2000,-2000,4400;G=10;T=400;BIG=800
CX0,CX1,CY0,CY1=-8000,5600,-5200,8000;CG=200
HOME=box(-480,-800,880,1360);PAG=(-1251,-938);BARAHI=(-388,-225)
R=box(X0,Y0,X1,Y1);RB=box(CX0,CY0,CX1,CY1)
nm=lambda x:(x['names']or{}).get('primary')
def L(f):
    o=[]
    for r in pq.read_table(f+'.pq').to_pylist():
        r['g']=P(wkb.loads(r['geometry']))
        if r['g'].intersects(RB):o.append(r)
    return o
big=lambda g:max(getattr(g,'geoms',[g]),key=lambda q:q.area)
water=[x for x in L('water') if x['g'].geom_type in('Polygon','MultiPolygon')]
lake=big(max((x['g'] for x in water),key=lambda g:g.area));print('lake km2',round(lake.area/1e6,2))
# ---- heights
D=np.load('dem13.npz');H=D['H'];md=median_filter(H,5);H=np.where(np.abs(H-md)>60,md,H);n=256*2**13
Hs=[gaussian_filter(H,s/16.8) for s in(22,60)]
def dem(x,y,k):
    x=np.asarray(x,float);y=np.asarray(y,float);lon=LON0+x/kx;lat=np.radians(LAT0+y/ky)
    a=(lon+180)/360*n-int(D['ox']);b=(1-np.arcsinh(np.tan(lat))/math.pi)/2*n-int(D['oy'])
    return map_coordinates(Hs[k],[b-.5,a-.5],order=1,mode='nearest')-797.5
def grid(x0,x1,y0,y1,g):return np.meshgrid(np.arange(x0,x1+1,g,float),np.arange(y0,y1+1,g,float))
FX,FY=grid(X0,X1,Y0,Y1,G);CX,CY=grid(CX0,CX1,CY0,CY1,CG)
def sdf(X,Y):
    pts=shapely.points(X.ravel(),Y.ravel());b=lake.boundary;shapely.prepare(lake);shapely.prepare(b)
    d=shapely.distance(pts,b);return np.where(shapely.contains(lake,pts),-d,d).reshape(X.shape)
def shore(h,d):
    land=np.clip(h,.45+np.clip(d,0,30)*.03,.5+np.maximum(d,0)*.16+np.maximum(d-60,0)*.6)
    return np.where(d<0,np.maximum(-2.6,-.35+d*.16),land)
# ---- roads
W={'primary':8.4,'secondary':8.4,'tertiary':8.4,'trunk':8.4,'residential':5,'unclassified':5,'living_street':5,'service':4,'track':3,'pedestrian':3.4,'footway':2.2,'path':2,'cycleway':2,'steps':2}
KIND={'primary':0,'secondary':0,'tertiary':0,'trunk':0,'residential':1,'unclassified':1,'living_street':1,'service':1,'track':2,'pedestrian':3,'footway':3,'path':3,'cycleway':3,'steps':3}
segs=[];cnt=collections.Counter();key=lambda c:(round(c[0]*5),round(c[1]*5));inl=lake.buffer(-3)
for x in L('seg'):
    if x['class'] not in W:continue
    g=x['g'].intersection(R)
    for q in getattr(g,'geoms',[g]):
        if q.geom_type!='LineString' or q.length<1 or inl.intersection(q).length>12:continue
        c=[tuple(p) for p in q.coords];segs.append((x['class'],nm(x),c))
        for k in {key(p) for p in c}:cnt[k]+=1
roads=[]
for c,name,co in segs:
    piece=[co[0]]
    for i,p in enumerate(co[1:],1):
        piece.append(p)
        if i==len(co)-1 or cnt[key(p)]>1:
            ls=LineString(piece);piece=[p]
            if ls.length<.3:continue
            roads.append((c,name,ls.simplify(.35)))
print('roads',len(roads),'km',round(sum(l.length for *_,l in roads)/1000))
# the ground: roads lie level across a slope, the shore is clean, the pagoda stands on a flat top
fd,cd=sdf(FX,FY),sdf(CX,CY);fh=dem(FX,FY,0)
rt=STRtree([l for *_,l in roads]);pts=shapely.points(FX.ravel(),FY.ravel());idx,dist=rt.query_nearest(pts,max_distance=17,return_distance=True,all_matches=False)
q=[roads[i][2].interpolate(roads[i][2].project(pts[j])) for i,j in zip(idx[1],idx[0])];rx=np.array([[p.x,p.y] for p in q])
hh=dem(rx[:,0],rx[:,1],0)*.5+dem(rx[:,0],rx[:,1],1)*.5;wd=np.array([W[roads[i][0]] for i in idx[1]])/2
f=fh.ravel();k=1-np.clip((dist-wd-1.2)/9,0,1);k=k*k*(3-2*k);f[idx[0]]=f[idx[0]]*(1-k)+hh*k;fh=f.reshape(FX.shape)
d=np.hypot(FX-PAG[0],FY-PAG[1]);k=1-np.clip((d-42)/70,0,1);k=k*k*(3-2*k);top=float(dem([PAG[0]],[PAG[1]],0)[0])-3;fh=fh*(1-k)+top*k
fh=shore(fh,fd);ch=shore(dem(CX,CY,1),cd)
KS=CG//G
for r,row in((0,1),(fh.shape[0]-1,1),(0,0),(fh.shape[1]-1,0)):
    v=fh[r,:] if row else fh[:,r];a=v[::KS].copy()
    for i in range(len(a)-1):
        for j in range(KS):v[i*KS+j]=a[i]*(1-j/KS)+a[i+1]*j/KS
i0,j0=(Y0-CY0)//CG,(X0-CX0)//CG;s=fh[::KS,::KS];ch[i0:i0+s.shape[0],j0:j0+s.shape[1]]=s
print('heights',fh.min(),fh.max(),ch.max())
# ---- buildings
half={0:5.7,1:2.9,2:2.2,3:1.5}
rb=[l.buffer(half[KIND[c]],quad_segs=3) for c,_,l in roads];ct=STRtree(rb)
mains=[l for c,_,l in roads if KIND[c]==0];lanes=[l for c,_,l in roads if KIND[c]==1];mt,lt=STRtree(mains),STRtree(lanes)
def near(t,ls,g):
    i,dd=t.query_nearest(g,return_distance=True,all_matches=False);return ls[int(i[0])],float(dd[0])
B=[];lost=0
for x in L('building'):
    g=big(x['g']);c=g.centroid
    if g.area<14 or not R.buffer(-12).contains(c) or lake.contains(c) or math.dist((c.x,c.y),BARAHI)<65 or math.dist((c.x,c.y),PAG)<62:continue
    g=Polygon(g.exterior);a0=g.area;hit=[rb[i] for i in ct.query(g,'intersects')]
    if hit:
        g=g.difference(unary_union(hit))
        if g.is_empty:lost+=1;continue
        g=big(g)
        if g.area<14 or g.area<a0*.3:lost+=1;continue
    g=shapely.set_precision(Polygon(g.exterior).simplify(.6),.25)
    if g.is_empty:continue
    g=Polygon(big(g).exterior)
    if g.area<12 or not g.is_valid:continue
    B.append([shapely.geometry.polygon.orient(g,1),x.get('num_floors')])
tree=STRtree([b[0] for b in B]);drop=set()
for i,j in zip(*tree.query([b[0] for b in B],'intersects')):
    if i<j and i not in drop and j not in drop and B[i][0].intersection(B[j][0]).area>.35*min(B[i][0].area,B[j][0].area):drop.add(i if B[i][0].area<B[j][0].area else j)
B=[b for i,b in enumerate(B) if i not in drop];ht=STRtree([b[0] for b in B])
tiles=collections.defaultdict(list);far=[];shops=0
cell=lambda x,y,s:(int((x-X0)//s),int((y-Y0)//s))
hx=[]
for g,nf in B:
    co=list(g.exterior.coords)[:-1];ar=g.area;m1,dm=near(mt,mains,g);l1,dl=near(lt,lanes,g);front=-1;c=g.centroid
    if (dm<9 or dl<4) and ar>22:
        road=m1 if dm<9 else l1;best=1e9
        for i in range(len(co)):
            a,b2=np.array(co[i]),np.array(co[(i+1)%len(co)]);e=b2-a;l=np.hypot(*e)
            if l<2.6:continue
            nrm=np.array([e[1],-e[0]])/l;m=(a+b2)/2;q=np.array(nearest_points(Point(m),road)[1].coords[0])-m;d=np.hypot(*q)
            if d>.1 and nrm@q/d>.55 and d-l*.15<best:best=d-l*.15;front=i
        if front>=0 and dm>=9 and rs.rand()>(.55 if dm<140 else .16):front=-1
    r=rs.rand()
    if nf:f=int(min(7,max(1,nf)))
    elif ar<26:f=1
    elif dm<30:f=3+int(r*2.4) if ar<260 else 3+int(r*3.2)
    elif ar<60:f=1+int(r*2)
    else:f=2+int(r*2.7)
    if fh[int((c.y-Y0)/G),int((c.x-X0)/G)]>150:f=min(f,2+int(r*1.3))
    mr=list(g.minimum_rotated_rectangle.exterior.coords);d1=math.dist(mr[0],mr[1]);d2=math.dist(mr[1],mr[2])
    if min(d1,d2)<9 and max(d1,d2)>50:f=1
    shops+=front>=0;q=[(round(x*4),round(y*4)) for x,y in co];rec=[f,front,q[0][0],q[0][1]]
    for i in range(1,len(q)):rec+=[q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]]
    tiles[cell(c.x,c.y,T)].append(rec);hx.append((c.x,c.y))
    fill=math.sqrt(ar/max(1,d1*d2));mc=((mr[0][0]+mr[2][0])/2,(mr[0][1]+mr[2][1])/2);an=math.atan2(mr[1][1]-mr[0][1],mr[1][0]-mr[0][0])%math.pi
    far+=[(round((mc[0]-X0)*10)).to_bytes(2,'little'),(round((mc[1]-Y0)*10)).to_bytes(2,'little'),bytes([min(255,round(d1*fill*4)),min(255,round(d2*fill*4)),round(an/math.pi*255)%256,min(6,f)])]
print('buildings',len(B),'lost',lost,'dropped',len(drop),'shops',shops)
# ---- what the ground is: 0 grass 1 dense town 2 shore 3 yards 4 fields 5 forest
lu=[(x['class'],x['subtype'],x['g'].buffer(0)) for f in('land','land_use') for x in L(f) if x['g'].geom_type in('Polygon','MultiPolygon')]
poly=lambda t:[g for c,s,g in lu if (c in t or s in t) and g.area>50]
forest=unary_union(poly({'forest','wood','scrub'}));farm=unary_union(poly({'farmland','agriculture','meadow'}));park=unary_union(poly({'park','grass','recreation_ground','pitch','garden','camp_site','grassland'}))
def rast(g,X,Y):
    if g.is_empty:return np.zeros(X.shape,bool)
    shapely.prepare(g);return shapely.contains_xy(g,X.ravel(),Y.ravel()).reshape(X.shape)
def noise(X,Y,s,seed):
    a=gaussian_filter(np.random.RandomState(seed).rand(256,256),1.2);a=(a-a.min())/(a.max()-a.min());return map_coordinates(a,[(Y/s)%255,(X/s)%255],order=1)
allc=np.array([[x['g'].centroid.x,x['g'].centroid.y] for x in L('building')])
def kinds(X,Y,h,d,g):
    gy,gx=np.gradient(h,g);sl=np.hypot(gx,gy);k=np.zeros(X.shape,np.uint8);nn=noise(X,Y,90,2)
    hb,_,_=np.histogram2d(allc[:,1],allc[:,0],bins=[np.append(Y[:,0]-g/2,Y[-1,0]+g/2),np.append(X[0]-g/2,X[0,-1]+g/2)]);de=gaussian_filter(hb,22/g)/(g*g)*1e4
    k[(sl>.14)&(nn>.45)]=4;k[(sl>.14)&(nn<=.45)|(sl>.6)]=5;k[rast(farm,X,Y)]=4;k[rast(forest,X,Y)]=5
    k[(de>7)&(k!=5)]=3;k[(de>18)&(k!=5)]=1
    if g==G:k[rast(park,X,Y)]=0;k[np.hypot(X-PAG[0],Y-PAG[1])<70]=0
    k[(d<5)]=2;return k
fk=kinds(FX,FY,fh,fd,G);ck=kinds(CX,CY,ch,cd,CG);print('kinds',np.bincount(fk.ravel()),np.bincount(ck.ravel()))
# ---- trees
clr=STRtree([l.buffer(W[c]/2+1.3) for c,_,l in roads]);inner=lake.buffer(3);shapely.prepare(inner);shapely.prepare(forest);shapely.prepare(park)
TR=collections.defaultdict(list);occ=set();cand=[]
for x in L('land'):
    if x['class']=='tree':cand.append((x['g'].x,x['g'].y,2))
N=int((X1-X0)*(Y1-Y0)*.0088);C=rs.uniform([X0+7,Y0+7],[X1-7,Y1-7],(N,2));ij=((C-[X0,Y0])/G).round().astype(int);kk=fk[ij[:,1],ij[:,0]];dd=fd[ij[:,1],ij[:,0]]
sl=np.hypot(*np.gradient(fh,G));ss=sl[ij[:,1],ij[:,0]]
hm=HOME.buffer(150);inh=shapely.contains_xy(hm,C[:,0],C[:,1]);pk=rast(park,C[:,:1],C[:,1:]).ravel()
pr=np.where(kk==5,.62,np.where(kk==4,.035,np.where(kk==3,.07,np.where(kk==1,.05,.07))));pr=np.where(inh&(kk!=5),.085,pr);pr=np.where(pk,.1,pr);pr=np.where((dd<22)&(dd>0),np.maximum(pr,.3),pr);pr=np.where(dd<4,0,pr)
C=C[rs.rand(N)<pr];cand+=[(a,b,2.6) for a,b in C]
ps=shapely.points([(a,b) for a,b,_ in cand]);bad=set(clr.query(ps,'intersects')[0].tolist())
bad|=set(ht.query(ps,'dwithin',distance=2.4)[0].tolist());wet=shapely.contains(inner,ps)
for i,(a,b,_) in enumerate(cand):
    c=(int(a//5),int(b//5))
    if i in bad or wet[i] or c in occ or not(X0+6<a<X1-6 and Y0+6<b<Y1-6) or math.dist((a,b),PAG)<58:continue
    occ.add(c);TR[cell(a,b,T)].append((a,b))
print('trees',sum(map(len,TR.values())))
b64=lambda a:base64.b64encode(a if isinstance(a,bytes) else a.tobytes()).decode()
# heights as small steps: each point against its neighbours (left+below-diagonal)
q=np.round(fh*20).astype(int);pred=np.zeros_like(q);pred[0,1:]=q[0,:-1];pred[1:,0]=q[:-1,0];pred[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1]
z=(q-pred).ravel();z=np.where(z>=0,2*z,-2*z-1);by=bytearray()
for v in z.tolist():
    while v>127:by.append(v&127|128);v>>=7
    by.append(v)
rl=fk.ravel();cut=np.flatnonzero(np.diff(rl))+1;st=np.r_[0,cut];ln=np.diff(np.r_[st,len(rl)]);rk=bytearray()
for v,l in zip(rl[st].tolist(),ln.tolist()):
    while l>0:m=min(l,32);rk.append(v<<5|m-1);l-=m
nr=Polygon(lake.buffer(14,quad_segs=2).simplify(2.5).exterior);wat=[round(v) for p in nr.exterior.coords[:-1] for v in p]
data=dict(hills=1,x0=X0,y0=Y0,g=G,nx=FX.shape[1],ny=FX.shape[0],q=20,hz=b64(bytes(by)),kz=b64(bytes(rk)),tile=T,piece=BIG,
 cx0=CX0,cy0=CY0,cg=CG,cnx=CX.shape[1],cny=CX.shape[0],cq=10,ch=b64(np.round(ch*10).astype('<i2')),ck=b64(ck),
 roads=[[KIND[c],round(W[c]*10)]+[round(v*5) for p in l.coords for v in p] for c,_,l in roads],far=b64(b''.join(far)),w=wat)
def put(n,d):
    s="MAP('%s',%s);\n"%(n,json.dumps(d,separators=(',',':')));p=os.path.join(OUT,n+'.js');os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w').write(s);return len(s)
print('base',put('pokhara/base',data),{k:len(json.dumps(v,separators=(',',':'))) for k,v in data.items() if hasattr(v,'__len__')})
sz=[];K=BIG//T
for i in range((X1-X0)//BIG):
    for j in range((Y1-Y0)//BIG):
        b=[tiles.get((i*K+u,j*K+v),[]) for v in range(K) for u in range(K)];t=[]
        for v in range(K):
            for u in range(K):
                o=TR.get((i*K+u,j*K+v),[]);x,y=X0+(i*K+u)*T,Y0+(j*K+v)*T
                t.append(b64(bytes(int(min(255,(w-e)*256/T)) for a,c in o for w,e in((a,x),(c,y)))))
        sz.append(put('pokhara/%d_%d'%(i,j),dict(b=b,t=t)))
print('pieces',len(sz),'total',sum(sz),'max',max(sz))
np.savez('pk/pk.npz',fh=fh,fk=fk)
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
fig=plt.figure(figsize=(12,12));plt.imshow(fk[::-1],extent=(X0,X1,Y0,Y1),cmap='tab10',alpha=.6);plt.contour(FX,FY,fh,20,colors='k',linewidths=.4)
for c,_,l in roads:plt.plot(*l.xy,'rygb'[KIND[c]] if KIND[c]<4 else 'k',lw=1.6-KIND[c]*.35)
hx=np.array(hx);plt.plot(hx[:,0],hx[:,1],'k.',ms=.6);plt.savefig('pk/pk.png',dpi=75,bbox_inches='tight')
