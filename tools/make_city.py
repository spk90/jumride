import pyarrow.parquet as pq,shapely,math,json,base64,numpy as np,collections,sys
from shapely import wkb,STRtree
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union,nearest_points
from scipy.ndimage import gaussian_filter,map_coordinates
rs=np.random.RandomState(7)
LAT0,LON0=28.2095,83.9575
kx=111320*math.cos(math.radians(LAT0));ky=110830
P=lambda g:shapely.transform(g,lambda a:(a[:,:2]-[LON0,LAT0])*[kx,ky])
def L(n,c):return pq.read_table(n+'.pq',columns=['geometry','names','class','subtype']+c).to_pylist()
nm=lambda x:(x['names']or{}).get('primary')
X0,X1,Y0,Y1=-480,880,-800,1360;G=10
CX0,CX1,CY0,CY1=-4000,2400,-2400,4200;CG=40
R=box(X0,Y0,X1,Y1)
# ---- lake
lake=max((P(wkb.loads(x['geometry'])) for x in L('water',[]) if x['class']=='lake'),key=lambda g:g.area)
lake=max(getattr(lake,'geoms',[lake]),key=lambda g:g.area)
print('lake km2',lake.area/1e6,'holes',[(round(Polygon(h).area),[round(v) for v in Polygon(h).centroid.coords[0]]) for h in lake.interiors])
# ---- heights
D=np.load('dem.npz');H=D['H'];n=256*2**int(D['Z'])
mpp=math.cos(math.radians(LAT0))*40075017/n
Hs=[gaussian_filter(H,s/mpp) for s in(22,60)]
def dem(x,y,k):
    lon=LON0+x/kx;lat=np.radians(LAT0+y/ky)
    a=(lon+180)/360*n-D['ox'];b=(1-np.arcsinh(np.tan(lat))/math.pi)/2*n-D['oy']
    return map_coordinates(Hs[k],[b-.5,a-.5],order=1,mode='nearest')-797.5
def grid(x0,x1,y0,y1,g):
    xs=np.arange(x0,x1+1,g,float);ys=np.arange(y0,y1+1,g,float);return np.meshgrid(xs,ys)
def sdf(X,Y):
    pts=shapely.points(X.ravel(),Y.ravel());b=lake.boundary;shapely.prepare(lake);shapely.prepare(b)
    d=shapely.distance(pts,b);return np.where(shapely.contains(lake,pts),-d,d).reshape(X.shape)
def height(X,Y):
    out=np.maximum.reduce([X0-X,X-X1,Y0-Y,Y-Y1,np.zeros_like(X)])
    w=np.clip(out/250,0,1);h=dem(X,Y,1)*(1-w)+dem(X,Y,0)*w
    d=sdf(X,Y);land=np.clip(h,.45+np.clip(d,0,30)*.03,.5+np.maximum(d,0)*.16+np.maximum(d-60,0)*.6)
    return np.where(d<0,np.maximum(-2.6,-.35+d*.16),land),d
FX,FY=grid(X0,X1,Y0,Y1,G);fh,fd=height(FX,FY)
CX,CY=grid(CX0,CX1,CY0,CY1,CG);ch,cd=height(CX,CY)
# seam: outer edge of the fine grid lies on the coarse grid's edges
k=CG//G
def ci(x,y):return int((y-CY0)//CG),int((x-CX0)//CG)
for (r,line) in((0,'r'),(fh.shape[0]-1,'r'),(0,'c'),(fh.shape[1]-1,'c')):
    v=fh[r,:] if line=='r' else fh[:,r];a=v[::k].copy()
    for i in range(len(a)-1):
        for j in range(k):v[i*k+j]=a[i]*(1-j/k)+a[i+1]*j/k
i0,j0=ci(X0,Y0);i1,j1=ci(X1,Y1);ch[i0:i1+1,j0:j1+1]=fh[::k,::k]
# ---- roads
W={'primary':8.4,'secondary':8.4,'tertiary':8.4,'trunk':8.4,'residential':5,'unclassified':5,'living_street':5,'service':4,'track':3,'pedestrian':3.4,'footway':2.2,'path':2,'cycleway':2,'steps':2}
KIND={'primary':0,'secondary':0,'tertiary':0,'trunk':0,'residential':1,'unclassified':1,'living_street':1,'service':1,'track':2,'pedestrian':3,'footway':3,'path':3,'cycleway':3,'steps':3}
segs=[];cnt=collections.Counter();key=lambda c:(round(c[0]*5),round(c[1]*5))
for x in L('seg',[]):
    if x['class'] not in W:continue
    g=P(wkb.loads(x['geometry']))
    if not g.intersects(R) or lake.buffer(-3).intersection(g).length>12:continue
    c=[tuple(p) for p in g.coords];segs.append((x['class'],nm(x),c))
    for q in {key(p) for p in c}:cnt[q]+=1
roads=[];cls=collections.Counter()
for c,name,co in segs:
    piece=[co[0]]
    for i,p in enumerate(co[1:],1):
        piece.append(p)
        if i==len(co)-1 or cnt[key(p)]>1:
            ls=LineString(piece);piece=[p]
            if ls.length<.3 or not ls.intersects(R):continue
            ls=ls.simplify(.35);roads.append((c,name,ls));cls[c]+=1
print('roads',len(roads),cls)
W2={c:w for c,w in W.items()}
clear=unary_union([ls.buffer({0:5.7,1:2.9,2:2.2,3:1.5}[KIND[c]],quad_segs=3) for c,_,ls in roads if c!='steps'])
main=unary_union([ls for c,_,ls in roads if KIND[c]==0]);lanes=unary_union([ls for c,_,ls in roads if KIND[c]==1])
shapely.prepare(clear);shapely.prepare(main);shapely.prepare(lanes)
# ---- buildings
B=[];lost=0
for x in L('bld',['height','num_floors']):
    g=P(wkb.loads(x['geometry']))
    g=max(getattr(g,'geoms',[g]),key=lambda q:q.area)
    if g.centroid.x<-340 and -270<g.centroid.y<-180:continue
    if not R.buffer(-12).contains(g.centroid) or g.area<14 or lake.contains(g.centroid):continue
    g=Polygon(g.exterior)
    a0=g.area
    if clear.intersects(g):
        g=g.difference(clear)
        if g.is_empty:lost+=1;continue
        g=max(getattr(g,'geoms',[g]),key=lambda q:q.area)
        if g.area<14 or g.area<a0*.3:lost+=1;continue
    g=Polygon(g.exterior).simplify(.6)
    g=shapely.set_precision(g,.25)
    if g.is_empty:continue
    g=max(getattr(g,'geoms',[g]),key=lambda q:q.area);g=Polygon(g.exterior)
    if g.area<12 or not g.is_valid:continue
    B.append([shapely.geometry.polygon.orient(g,1),x['num_floors'],nm(x),x['class']])
tree=STRtree([b[0] for b in B]);drop=set()
for i,b in enumerate(B):
    for j in tree.query(b[0]):
        if j!=i and j not in drop and i not in drop:
            ia=b[0].intersection(B[j][0]).area
            if ia>.35*min(b[0].area,B[j][0].area):drop.add(i if b[0].area<B[j][0].area else j)
B=[b for i,b in enumerate(B) if i not in drop]
allb=unary_union([b[0] for b in B]);shapely.prepare(allb)
out=[];shops=0;fl=collections.Counter()
for g,nf,name,c in B:
    co=list(g.exterior.coords)[:-1];dm=g.distance(main);dl=g.distance(lanes);ar=g.area
    front=-1
    if (dm<9 or dl<4) and ar>22:
        road=main if dm<9 else lanes;best=1e9
        for i in range(len(co)):
            a,b2=np.array(co[i]),np.array(co[(i+1)%len(co)]);e=b2-a;l=np.hypot(*e)
            if l<2.6:continue
            nrm=np.array([e[1],-e[0]])/l;m=(a+b2)/2;q=np.array(nearest_points(Point(m),road)[1].coords[0])-m;d=np.hypot(*q)
            if d<.1:continue
            if nrm@q/d>.55 and d-l*.15<best:best=d-l*.15;front=i
        if front>=0 and dm>=9 and rs.rand()>(.55 if g.distance(main)<140 else .16):front=-1
    r=rs.rand()
    if nf:f=int(min(7,max(1,nf)))
    elif ar<26:f=1
    elif dm<30:f=3+int(r*2.4) if ar<260 else 3+int(r*3.2)
    elif ar<60:f=1+int(r*2)
    else:f=2+int(r*2.7)
    mr=g.minimum_rotated_rectangle.exterior.coords;d1=math.dist(mr[0],mr[1]);d2=math.dist(mr[1],mr[2])
    if min(d1,d2)<9 and max(d1,d2)>50:f=1
    fl[f]+=1;shops+=front>=0
    q=[(round(x*4),round(y*4)) for x,y in co];rec=[f,front,q[0][0],q[0][1]]
    for i in range(1,len(q)):rec+=[q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]]
    out.append(rec)
print('buildings',len(out),'lost',lost,'dropped',len(drop),'shops',shops,'pts',sum(len(r)//2-1 for r in out),fl)
# ---- ground kinds
def rast(polys,X,Y,buf=0):
    if not polys:return np.zeros(X.shape,bool)
    u=unary_union(polys);shapely.prepare(u);return shapely.contains(u,shapely.points(X.ravel(),Y.ravel())).reshape(X.shape)
lu=[(x['class'],x['subtype'],P(wkb.loads(x['geometry'])).buffer(0)) for x in L('landuse',[])+L('land',[]) if True]
poly=lambda t:[g for c,s,g in lu if (c in t or s in t) and g.area>50]
forest=poly({'forest','wood','scrub'});farm=poly({'farmland','agriculture','meadow'});park=poly({'park','grass','recreation_ground','pitch','garden','camp_site','grassland'})
allB=[P(wkb.loads(x['geometry'])).centroid for x in L('bld',[])]
bx=np.array([[p.x,p.y] for p in allB])
def dens(X,Y,g,sig):
    h,_,_=np.histogram2d(bx[:,1],bx[:,0],bins=[np.append(Y[:,0]-g/2,Y[-1,0]+g/2),np.append(X[0]-g/2,X[0,-1]+g/2)]);return gaussian_filter(h,sig/g)/(g*g)*1e4
def kinds(X,Y,d,g):
    k=np.zeros(X.shape,np.uint8);de=dens(X,Y,g,22)
    k[rast(farm,X,Y)]=4;k[rast(forest,X,Y)]=5;k[(de>9)&(k!=5)]=3;k[(de>18)&(k!=5)]=1
    if g==G:k[rast(park,X,Y)]=0
    k[(d<5)]=2;return k
fk=kinds(FX,FY,fd,G);ck=kinds(CX,CY,cd,CG);print('kinds',np.bincount(fk.ravel()),np.bincount(ck.ravel()))
# ---- trees
clr=unary_union([ls.buffer(W[c]/2+1.3) for c,_,ls in roads]);shapely.prepare(clr)
F=unary_union(forest);PK=unary_union(park);shapely.prepare(F);shapely.prepare(PK);inner=lake.buffer(3);shapely.prepare(inner)
T=[]
def ok(p,m):return not clr.contains(p) and not inner.contains(p) and allb.distance(p)>m and R.buffer(-6).contains(p)
for x in L('land',[]):
    if x['class']=='tree':
        p=P(wkb.loads(x['geometry']))
        if ok(p,.8):T.append((p.x,p.y))
osmT=len(T)
C=rs.uniform([X0,Y0],[X1,Y1],(26000,2))
lakeb=lake.boundary
occ=set((int(a//5),int(b//5)) for a,b in T)
for a,b in C:
    p=Point(a,b)
    inF=F.contains(p);inP=PK.contains(p);prob=.5 if inF else .10 if inP else .085
    d=lakeb.distance(p)
    if d<22:prob=max(prob,.32)
    if rs.rand()>prob or (int(a//5),int(b//5)) in occ:continue
    if ok(p,2.6):T.append((a,b));occ.add((int(a//5),int(b//5)))
print('trees',osmT,len(T))
# ---- water outline
near=lake.buffer(14,quad_segs=2).simplify(2.5);near=Polygon(near.exterior)
wat=[round(v) for p in near.exterior.coords[:-1] for v in p]
isl=[P(wkb.loads(x['geometry'])) for x in L('land',[]) if nm(x) and 'arahi' in nm(x)]
print('island',isl,'water pts',len(wat)//2)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
names=sorted({n for _,n,ls in roads if n});
data=dict(x0=X0,y0=Y0,g=G,nx=FX.shape[1],ny=FX.shape[0],h=b64(np.round(fh*50).astype('<i2')),k=b64(fk),
 cx0=CX0,cy0=CY0,cg=CG,cnx=CX.shape[1],cny=CX.shape[0],ch=b64(np.round(ch*10).astype('<i2')),ck=b64(ck),
 roads=[[KIND[c],round(W[c]*10)]+[round(v*5) for p in ls.coords for v in p] for c,_,ls in roads],
 b=out,t=[round(v*5) for p in T for v in p],w=wat)
s=json.dumps(data,separators=(',',':'));open('city.json','w').write(s);print('bytes',len(s),{k:len(json.dumps(v,separators=(',',':'))) for k,v in data.items() if k in('h','k','ch','ck','roads','b','t','w')})
nr=[(n,[round(v) for v in ls.interpolate(.5,normalized=True).coords[0]]) for c,n,ls in roads if KIND[c]==0 and ls.centroid.y>1000];print(nr[:20])
