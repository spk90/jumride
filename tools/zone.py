# makes the data for one real, full-size valley stretch: python3 -I zone.py nayapul|chhomrong
import pyarrow.parquet as pq,shapely,math,json,base64,numpy as np,collections,sys
from shapely import wkb,STRtree
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union,nearest_points,substring
from scipy.ndimage import gaussian_filter,map_coordinates,median_filter,gaussian_filter1d
Z={'nayapul':dict(o=(28.3093,83.7747),f=(-800,1600,-1400,1720),m=(-2400,3200,-3000,3800),c=(-9000,14000,-6000,32000),cg=200,seed=3),
   'chhomrong':dict(o=(28.4150,83.8195),f=(-480,960,-2080,1520),m=(-2080,2560,-3680,3200),c=(-9000,16000,-8000,21000),cg=160,seed=5)}
name=sys.argv[1];z=Z[name];LAT0,LON0=z['o'];rs=np.random.RandomState(z['seed'])
kx=111320*math.cos(math.radians(LAT0));ky=110830
P=lambda g:shapely.transform(g,lambda a:(a[:,:2]-[LON0,LAT0])*[kx,ky])
X0,X1,Y0,Y1=z['f'];G=10;MG=40;CG=z['cg'];MX0,MX1,MY0,MY1=z['m'];CX0,CX1,CY0,CY1=z['c']
for a,b in((X0,MX0),(X1,MX0),(Y0,MY0),(Y1,MY0)):assert (a-b)%MG==0
def snap(o,v):return o+math.floor((v-o)/CG)*CG
CX0=MX0-math.ceil((MX0-CX0)/CG)*CG;CY0=MY0-math.ceil((MY0-CY0)/CG)*CG
assert (MX1-MX0)%CG==0 and (MY1-MY0)%CG==0
CX1=CX0+math.ceil((CX1-CX0)/CG)*CG;CY1=CY0+math.ceil((CY1-CY0)/CG)*CG
R=box(X0+14,Y0+14,X1-14,Y1-14);RB=box(X0-400,Y0-400,X1+400,Y1+400)
def load(f):
    D=np.load(f);H=D['H'];md=median_filter(H,5);H=np.where(np.abs(H-md)>150,md,H);return H,int(D['ox']),int(D['oy']),256*2**int(D['Z'])
d13=load('dem13.npz');d12=load('../osm/dem2.npz')
def raw(X,Y,d,F):
    lon=LON0+X/kx;lat=np.radians(LAT0+Y/ky);H,ox,oy,n=d
    return map_coordinates(F,[(1-np.arcsinh(np.tan(lat))/math.pi)/2*n-oy-.5,(lon+180)/360*n-ox-.5],order=1,mode='nearest')
S={s:gaussian_filter(d13[0],s/16.8) for s in(18,34)}
H18=lambda X,Y:raw(np.asarray(X,float),np.asarray(Y,float),d13,S[18]);H34=lambda X,Y:raw(np.asarray(X,float),np.asarray(Y,float),d13,S[34])
L=lambda f:[dict(r,g=P(wkb.loads(r['geometry']))) for r in pq.read_table(f+'.pq').to_pylist()]
nm=lambda x:(x['names']or{}).get('primary')
# ---- rivers: a line, a width, and a level that only ever falls
riv=[]
for x in L('water'):
    if x['class'] not in('river','stream') or not x['g'].intersects(RB) or x['g'].geom_type!='LineString':continue
    g=x['g'].intersection(RB)
    for q in getattr(g,'geoms',[g]):
        if q.length<60:continue
        big=x['class']=='river' and 'Modi' in (nm(x)or'');w=26 if big else 11 if x['class']=='river' else 3.2
        n=int(q.length//10)+2;p=np.array([q.interpolate(t,normalized=True).coords[0] for t in np.linspace(0,1,n)]);p[1:-1]=np.stack([gaussian_filter1d(p[:,0],1.5),gaussian_filter1d(p[:,1],1.5)],1)[1:-1]
        d=np.stack([H18(p[:,0]+a,p[:,1]+b) for a in(-20,0,20) for b in(-20,0,20)]).min(0)
        if d[0]<d[-1]:p=p[::-1];d=d[::-1]
        lv=np.minimum.accumulate(d);lv=gaussian_filter1d(lv,4);riv.append((w,p,lv,LineString(p)))
print('rivers',[(w,round(l.length),round(v[0]),round(v[-1])) for w,p,v,l in riv])
def grid(x0,x1,y0,y1,g):return np.meshgrid(np.arange(x0,x1+1,g,float),np.arange(y0,y1+1,g,float))
FX,FY=grid(X0,X1,Y0,Y1,G);MX,MY=grid(MX0,MX1,MY0,MY1,MG);CX,CY=grid(CX0,CX1,CY0,CY1,CG)
w=np.clip((np.maximum.reduce([X0-MX,MX-X1,Y0-MY,MY-Y1,0*MX]))/400,0,1)
fh=H18(FX,FY);mh=H18(MX,MY)*(1-w)+H34(MX,MY)*w
ch=raw(CX,CY,d12,d12[0]);inb=(CX>MX0-3000)&(CX<MX1+3000)
def cone(X,Y,px,py,top,s,r):d=np.hypot(X-px,Y-py);return top-s*d*(1-.25*np.clip(d/r,0,1))
def sharpen(X,Y,h): # sharp summits the radar rounded off, as in the Sanctuary
    m=np.array([(83.9462-LON0)*kx,(28.4972-LAT0)*ky]);u=np.array([.48,.88]);t=(X-m[0])*u[0]+(Y-m[1])*u[1];v=(X-m[0])*u[1]-(Y-m[1])*u[0]
    h=np.where(np.hypot(t,v)<900,h-np.exp(-(t/170)**2-(v/520)**2)*330,h)
    for s,top in((330,6993),(-330,6940)):h=np.maximum(h,cone(X,Y,*(m+u*s),top,1.75,900))
    for la,lo,top,sl in((28.5186,83.8064,7219,1.1),(28.5147,83.8497,6441,1.2),(28.5961,83.8203,8091,1.2)):
        px,py=(lo-LON0)*kx,(la-LAT0)*ky;d=np.hypot(X-px,Y-py);k=np.unravel_index(np.argmax(np.where(d<1300,h,-1)),h.shape);h=np.maximum(h,cone(X,Y,X[k],Y[k],max(top,h[k]),sl,900))
    return h
ch=sharpen(CX,CY,ch)
# ---- roads, cut where they meet; bridges come out as their own pieces
W={'trunk':8.4,'primary':8.4,'secondary':8.4,'tertiary':6.5,'unclassified':5,'residential':4.5,'service':4,'track':3.4,'footway':2.6,'path':2.6,'steps':2.8,'pedestrian':3,None:2.4}
KIND={'trunk':0,'primary':0,'secondary':0,'tertiary':1,'unclassified':1,'residential':1,'service':1,'track':2}
key=lambda c:(round(c[0]*5),round(c[1]*5));segs=[];br=[];cnt=collections.Counter()
for x in L('seg'):
    g=x['g']
    if not g.intersects(R) or x['class'] not in W:continue
    for f in x['road_flags']or[]:
        if 'is_bridge' in f['values']:
            a,b=f['between'] or(0,1);q=substring(g,a,b,normalized=True)
            if q.length>5 and R.contains(q):br.append((x['class'],q))
    c=[tuple(p) for p in g.coords]
    # bends right at the bridge ends, so decks start where roads do
    ci=g.intersection(R)
    for q in getattr(ci,'geoms',[ci]):
        if q.geom_type=='LineString' and q.length>3:
            c=[tuple(p) for p in q.coords];segs.append((x['class'],nm(x),c))
            for k in {key(p) for p in c}:cnt[k]+=1
roads=[]
for c,n,co in segs:
    piece=[co[0]]
    for i,p in enumerate(co[1:],1):
        piece.append(p)
        if i==len(co)-1 or cnt[key(p)]>1:
            ls=LineString(piece);piece=[p]
            if ls.length>.3:roads.append((c,n,ls.simplify(.4)))
R3=unary_union([l.buffer(w/2+2) for w,p,v,l in riv if w>5])
have=unary_union([q.buffer(12) for _,q in br]) if br else Polygon()
for c,n,ls in roads: # a road over a river with no bridge on the map still needs one
    q=ls.intersection(R3)
    for s in getattr(q,'geoms',[q]):
        if s.geom_type=='LineString' and s.length>6 and s.length<90 and not have.contains(s):
            a,b=sorted(ls.project(Point(s.coords[i])) for i in(0,-1));br.append((c,substring(ls,max(0,a-7),min(ls.length,b+7))));have=have.union(br[-1][1].buffer(12))
bu=[]
for c,q in br:
    a,b=q.coords[0],q.coords[-1];l=math.dist(a,b)
    if l<6 or any(math.dist(a,o[0])+math.dist(b,o[1])<12 or math.dist(a,o[1])+math.dist(b,o[0])<12 for o in bu):continue
    lv=max([0]+[r[2][np.argmin(np.hypot(*(r[1]-np.array(q.interpolate(.5,normalized=True).coords[0])).T))] for r in riv if r[3].distance(q)<15 and r[0]>5]+[0])
    ha,hb=float(H34([a[0]],[a[1]])[0]),float(H34([b[0]],[b[1]])[0])
    if lv:ha,hb=max(ha,lv+3.2),max(hb,lv+3.2)
    bu.append((a,b,max(3.0,W[c]+.8),ha,hb,KIND.get(c,3)))
print('bridges',[(round(math.dist(a,b)),k,round(ha),round(hb)) for a,b,w,ha,hb,k in bu])
# ---- cut the river beds and lay the roads level across the slope
rl=[(c,l) for c,_,l in roads];rt=STRtree([l for _,l in rl])
pts=shapely.points(FX.ravel(),FY.ravel());idx,dist=rt.query_nearest(pts,return_distance=True,all_matches=False)
near=dist<17;q=[rl[i][1].interpolate(rl[i][1].project(pts[j])) for i,j in zip(idx[1][near],idx[0][near])]
rx=np.array([[p.x,p.y] for p in q]);hh=H34(rx[:,0],rx[:,1]);wd=np.array([W[rl[i][0]] for i in idx[1][near]])/2
f=fh.ravel();jj=idx[0][near];dn=dist[near];k=1-np.clip((dn-wd-1.2)/8,0,1);k=k*k*(3-2*k);f[jj]=f[jj]*(1-k)+hh*k;fh=f.reshape(FX.shape)
wet=np.zeros(FX.shape,bool)
def carve(X,Y,h,fine):
    global wet
    p0=shapely.points(X.ravel(),Y.ravel());o=h.ravel().copy();g=X[0,1]-X[0,0]
    for w,p,v,l in riv:
        d=shapely.distance(p0,l);m=d<w/2+(60 if w>5 else 14)
        t=np.array([l.project(q) for q in p0[m]]) if m.any() else np.zeros(0)
        if not len(t):continue
        lv=np.interp(t/l.length,np.linspace(0,1,len(v)),v);e=d[m]-w/2;deep=1.8 if w>5 else .7
        bed=lv-deep*np.clip(1-e/3,0,1);bank=np.maximum(lv+.5+np.maximum(e,0)*.05,np.minimum(o[m],lv+.8+np.maximum(e-4,0)*(.55 if w>5 else 1)))
        o[m]=np.where(e<(2 if fine else g*.3),bed,bank)
        if fine and w>5:wet.ravel()[np.flatnonzero(m)[e<1.5]]=True
    return o.reshape(X.shape)
fh=carve(FX,FY,fh,True);mh=carve(MX,MY,mh,False)
for a,b,w,ha,hb,k in bu: # the ground meets each end of a bridge
    u=np.array(b)-np.array(a);u=u/np.hypot(*u)
    for e,he,sg in((a,ha,-1),(b,hb,1)):
        al=((FX-e[0])*u[0]+(FY-e[1])*u[1])*sg;la=np.abs((FX-e[0])*u[1]-(FY-e[1])*u[0]);d=np.maximum(np.maximum(-al-11,al-9),la-w/2-7)
        k2=1-np.clip(d/12,0,1);k2=np.where(al<-11,0,k2);fh=fh*(1-k2)+he*k2;wet&=~((k2>.9)&(al>-1))
def seam(inner,k,outer,ox,oy,x0,y0,g):
    for r,row in((0,1),(inner.shape[0]-1,1),(0,0),(inner.shape[1]-1,0)):
        v=inner[r,:] if row else inner[:,r];a=v[::k].copy()
        for i in range(len(a)-1):
            for j in range(k):v[i*k+j]=a[i]*(1-j/k)+a[i+1]*j/k
    s=inner[::k,::k];i0,j0=round((y0-oy)/g),round((x0-ox)/g);outer[i0:i0+s.shape[0],j0:j0+s.shape[1]]=s
seam(fh,MG//G,mh,MX0,MY0,X0,Y0,MG);seam(mh,CG//MG,ch,CX0,CY0,MX0,MY0,CG)
BASE=int(min(fh.min(),mh.min())//10*10-20);print('base',BASE,'fine',fh.min(),fh.max(),'coarse max',ch.max())
# ---- houses
clear=unary_union([l.buffer(W[c]/2+.8) for c,_,l in roads]+[LineString([a,b]).buffer(4) for a,b,*_ in bu]+[l.buffer(w/2+5) for w,p,v,l in riv if w>5])
main=unary_union([l for c,_,l in roads if KIND.get(c,3)<=1] or [l for c,_,l in roads]);foot=unary_union([l for c,_,l in roads]);B=[];hs=[];shops=0
for x in L('building'):
    g=x['g']
    if not g.intersects(R):
        continue
    g=max(getattr(g,'geoms',[g]),key=lambda q:q.area);a0=g.area
    if a0<12 or not R.contains(g):continue
    if g.intersects(clear):
        g=g.difference(clear)
        if g.is_empty:continue
        g=max(getattr(g,'geoms',[g]),key=lambda q:q.area)
        if g.area<max(12,a0*.4):continue
    g=g.minimum_rotated_rectangle
    if any(math.hypot(g.centroid.x-q[0],g.centroid.y-q[1])<q[2] and g.intersection(q[3]).area>.2*g.area for q in hs):continue
    if g.intersects(clear.buffer(-.7)):continue
    hs.append((g.centroid.x,g.centroid.y,30,g));c=list(shapely.geometry.polygon.orient(g,1).exterior.coords)[:-1];ar=g.area;front=-1;dm=g.distance(main);df=g.distance(foot)
    if (dm<7 or df<3.2) and ar>24:
        road=main if dm<7 else foot;be=1e9
        for i in range(4):
            a,b=np.array(c[i]),np.array(c[(i+1)%4]);e=b-a;l=np.hypot(*e)
            if l<2.8:continue
            nr=np.array([e[1],-e[0]])/l;m=(a+b)/2;q=np.array(nearest_points(Point(m),road)[1].coords[0])-m;d=np.hypot(*q)
            if d>.1 and nr@q/d>.6 and d<be:be=d;front=i
    r=rs.rand();fl=1 if ar<32 else (2+int(r*2.2) if dm<14 else 1+int(r*1.8))
    q=[(round(a*4),round(b*4)) for a,b in c];rec=[fl,front,*q[0]];shops+=front>=0
    for i in range(1,4):rec+=[q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]]
    B.append(rec)
print('houses',len(B),'fronts',shops)
# ---- what grows where: 0 grass 1 village 3 yard 4 terraced fields 5 forest 6 river
lu=[(x['class'],x['subtype'],x['g'].buffer(0)) for f in('land','land_use') for x in L(f) if x['g'].geom_type in('Polygon','MultiPolygon') and x['g'].intersects(box(MX0-3000,MY0-3000,MX1+3000,MY1+3000))]
def u(t):return unary_union([g for c,s,g in lu if c in t])
forest,farm,vill=u({'wood','forest','scrub'}),u({'farmland','farmyard','meadow'}),u({'residential'})
bx=np.array([q[:2] for q in hs]) if hs else np.zeros((1,2))
def rast(g,X,Y):
    if g.is_empty:return np.zeros(X.shape,bool)
    shapely.prepare(g);return shapely.contains_xy(g,X.ravel(),Y.ravel()).reshape(X.shape)
from scipy.ndimage import zoom
def noise(X,Y,s,seed):
    r=np.random.RandomState(seed);a=gaussian_filter(r.rand(256,256),1.2);a=(a-a.min())/(a.max()-a.min());return map_coordinates(a,[(Y/s)%255,(X/s)%255],order=1)
def kinds(X,Y,h,g):
    gy,gx=np.gradient(h,g);sl=np.hypot(gx,gy);k=np.zeros(X.shape,np.uint8);F=rast(forest,X,Y);A=rast(farm,X,Y);V=rast(vill,X,Y)
    n=noise(X,Y,90,2);k[:]=np.where((sl<.62)&(h<2350)&(n>.42),4,5);k[(sl>=.62)]=5;k[(sl<.35)&(k==5)&(n<.3)]=0;k[A]=4;k[F]=5;k[V&~F]=3
    k[(h>3700)]=0;return k
fk=kinds(FX,FY,fh,G);mk=kinds(MX,MY,mh,MG);ck=kinds(CX,CY,ch,CG)
hd,_,_=np.histogram2d(bx[:,1],bx[:,0],bins=[np.append(FY[:,0]-5,FY[-1,0]+5),np.append(FX[0]-5,FX[0,-1]+5)]);hd=gaussian_filter(hd,1.6);fk[(hd>.012)&(fk!=5)|(hd>.03)]=3
fk[wet]=6;print('kinds',np.bincount(fk.ravel()),np.bincount(mk.ravel()))
# ---- trees: thick in the forest near the way, a few round the houses and fields
clr=unary_union([l.buffer(W[c]/2+1.6) for c,_,l in roads]+[l.buffer(w/2+3) for w,p,v,l in riv]+[LineString([a,b]).buffer(5) for a,b,*_ in bu]);shapely.prepare(clr)
ht=STRtree([q[3] for q in hs]);T=[];occ=set()
for a,b in rs.uniform([X0+10,Y0+10],[X1-10,Y1-10],(60000,2)):
    p=Point(a,b);k=fk[round((b-Y0)/G),round((a-X0)/G)];d=foot.distance(p);pr={5:.75 if d<140 else .3,4:.035,3:.05,0:.12}.get(k,0)
    c=(int(a//5),int(b//5))
    if rs.rand()>pr or c in occ or len(T)>5200 or d>420 or clr.contains(p) or len(ht.query(p.buffer(2.4))):continue
    occ.add(c);T.append((a,b))
b64=lambda a:base64.b64encode(a.tobytes()).decode()
i16=lambda a,q:b64(np.round((a-BASE)*q).astype('<i2'))
data=dict(valley=1,base=BASE,x0=X0,y0=Y0,g=G,nx=FX.shape[1],ny=FX.shape[0],q=20,h=i16(fh,20),k=b64(fk),
 mx0=MX0,my0=MY0,mg=MG,mnx=MX.shape[1],mny=MX.shape[0],mq=8,mh=i16(mh,8),mk=b64(mk),
 cx0=CX0,cy0=CY0,cg=CG,cnx=CX.shape[1],cny=CX.shape[0],cq=4,ch=i16(ch,4),ck=b64(ck),
 roads=[[KIND.get(c,3),round(W[c]*10)]+[round(v*5) for p in l.coords for v in p] for c,_,l in roads],
 b=B,t=[round(v*5) for p in T for v in p],w=[],
 br=[[round(float(v),1) for v in(*a,*b,w,ha-BASE,hb-BASE)]+[k] for a,b,w,ha,hb,k in bu],
 rv=[[w]+[round(float(v),1) for q,lv in zip(p[::2],l[::2]) for v in(*q,lv-BASE)] for w,p,l,_ in riv])
assert (np.abs((ch-BASE)*4)<32767).all() and ((mh-BASE)*8<32767).all()
s=json.dumps(data,separators=(',',':'));open(name+'.json','w').write(s);print('bytes',len(s),{k:len(json.dumps(v)) for k,v in data.items() if hasattr(v,'__len__')},'trees',len(T),'roads',len(roads))
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
fig=plt.figure(figsize=(9,11));plt.contourf(FX,FY,fh,40,cmap='terrain')
for c,_,l in roads:plt.plot(*l.xy,'k' if KIND.get(c,3)<2 else 'r',lw=1)
for q in hs:plt.plot(q[0],q[1],'b.',ms=2)
for a,b,*_ in bu:plt.plot([a[0],b[0]],[a[1],b[1]],'m',lw=4)
rt2=json.load(open('route_raw.json'))
for x in rt2:
    p=np.array(x['p']);plt.plot((p[:,0]-LON0)*kx,(p[:,1]-LAT0)*ky,'y',lw=2,alpha=.6)
plt.xlim(X0,X1);plt.ylim(Y0,Y1);plt.gca().set_aspect('equal');plt.savefig(name+'.png',dpi=70)
