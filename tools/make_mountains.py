import pyarrow.parquet as pq,shapely,math,json,base64,numpy as np,collections
from shapely import wkb
from shapely.geometry import Polygon,LineString,box
from shapely.ops import unary_union
from scipy.ndimage import gaussian_filter,map_coordinates
D=np.load('dem2.npz');H=D['H'];n=256*2**int(D['Z'])
b64=lambda a:base64.b64encode(a.tobytes()).decode()
def raw(lon,lat,F):
    a=(lon+180)/360*n-D['ox'];b=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-D['oy'];return map_coordinates(F,[b-.5,a-.5],order=1,mode='nearest')
# ---- zone: Machhapuchhre Base Camp to Annapurna Base Camp, true size, origin at ABC
LAT0,LON0=28.5306,83.8780;kx=111320*math.cos(math.radians(LAT0));ky=110830;BASE=3500
P=lambda g:shapely.transform(g,lambda a:(a[:,:2]-[LON0,LAT0])*[kx,ky])
X0,X1,Y0,Y1,G=-500,3400,-1000,700,20;CX0,CX1,CY0,CY1,CG=-9000,12000,-6500,9500,100
Hs=gaussian_filter(H,30/33.6)
def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def sharpen(X,Y,h):
    # the radar heights round off sharp tops: put the known summits back
    def cone(px,py,top,s,r):
        d=np.hypot(X-px,Y-py);return top-s*d*(1-.25*np.clip(d/r,0,1))
    m=np.array([(83.9462-LON0)*kx,(28.4972-LAT0)*ky]);u=np.array([.48,.88])
    t=(X-m[0])*u[0]+(Y-m[1])*u[1];w=(X-m[0])*u[1]-(Y-m[1])*u[0];r=np.hypot(t,w)
    h=np.where(r<900,h-np.exp(-(t/170)**2-(w/520)**2)*330,h)          # the notch
    for s,top in((330,6993),(-330,6940)):h=np.maximum(h,cone(*(m+u*s),top,1.75,900))  # the two tails
    for la,lo,top,sl in((28.5186,83.8064,7219,1.1),(28.5147,83.8497,6441,1.2),(28.5961,83.8203,8091,1.2),(28.585,83.9903,7555,1.1),(28.5350,83.9147,5663,1.1)):
        px,py=(lo-LON0)*kx,(la-LAT0)*ky;d=np.hypot(X-px,Y-py)
        if d.min()>200:continue
        k=np.unravel_index(np.argmax(np.where(d<1300,h,-1)),h.shape);h=np.maximum(h,cone(X[k],Y[k],max(top,h[k]),sl,800))
    return h
def grid(x0,x1,y0,y1,g):return np.meshgrid(np.arange(x0,x1+1,g,float),np.arange(y0,y1+1,g,float))
FX,FY=grid(X0,X1,Y0,Y1,G);CX,CY=grid(CX0,CX1,CY0,CY1,CG)
fh=raw(LON0+FX/kx,LAT0+FY/ky,Hs)-BASE;ch=sharpen(CX,CY,raw(LON0+CX/kx,LAT0+CY/ky,H))-BASE
k=CG//G;i0,j0=(Y0-CY0)//CG,(X0-CX0)//CG
for r,row in((0,1),(fh.shape[0]-1,1),(0,0),(fh.shape[1]-1,0)):
    v=fh[r,:] if row else fh[:,r];a=v[::k].copy()
    for i in range(len(a)-1):
        for j in range(k):v[i*k+j]=a[i]*(1-j/k)+a[i+1]*j/k
s=fh[::k,::k];ch[i0:i0+s.shape[0],j0:j0+s.shape[1]]=s
L=lambda f:pq.read_table('abc/'+f+'.pq').to_pylist()
R=box(X0+20,Y0+20,X1-20,Y1-20);cnt=collections.Counter();key=lambda c:(round(c[0]*5),round(c[1]*5));segs=[]
for x in L('seg'):
    g=P(wkb.loads(x['geometry'])).intersection(R)
    for q in getattr(g,'geoms',[g]):
        if q.geom_type=='LineString' and q.length>4:
            c=[tuple(p) for p in q.coords];segs.append(c)
            for z in {key(p) for p in c}:cnt[z]+=1
roads=[]
for co in segs:
    piece=[co[0]]
    for i,p in enumerate(co[1:],1):
        piece.append(p)
        if i==len(co)-1 or cnt[key(p)]>1:
            ls=LineString(piece);piece=[p]
            if ls.length>.3:roads.append(ls.simplify(.5))
clear=unary_union([r.buffer(1.9) for r in roads]);B=[]
for x in L('bld'):
    g=P(wkb.loads(x['geometry'])).difference(clear)
    if g.is_empty or not R.contains(g):continue
    g=max(getattr(g,'geoms',[g]),key=lambda q:q.area).minimum_rotated_rectangle
    if g.area<14:continue
    c=list(shapely.geometry.polygon.orient(g,1).exterior.coords)[:-1];q=[(round(a*4),round(b*4)) for a,b in c];rec=[1,-1,*q[0]]
    for i in range(1,4):rec+=[q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]]
    B.append(rec)
data=dict(alpine=1,base=BASE,x0=X0,y0=Y0,g=G,nx=FX.shape[1],ny=FX.shape[0],q=25,h=b64(np.round(fh*25).astype('<i2')),
 cx0=CX0,cy0=CY0,cg=CG,cnx=CX.shape[1],cny=CX.shape[0],cq=5,ch=b64(np.round(ch*5).astype('<i2')),
 roads=[[3,26]+[round(v*5) for p in r.coords for v in p] for r in roads],b=B,t=[],w=[])
print('fine',fh.min(),fh.max(),'coarse',ch.min()+BASE,ch.max()+BASE,'roads',len(roads),sum(r.length for r in roads),'b',len(B),'len',len(json.dumps(data)))
print([[ [round(v) for v in r.coords[0]],[round(v) for v in r.coords[-1]],round(r.length)] for r in roads])
json.dump(data,open('abc.json','w'),separators=(',',':'))
# ---- the view from Pokhara: rays from Lakeside, 0.25 degrees apart
la,lo=28.2095,83.9575;akx=111320*math.cos(math.radians(28.4));A=np.radians(np.arange(-52,52.01,.25));N=40;rr=9000*(66/9)**(np.arange(N)/(N-1))
AZ,RR=np.meshgrid(A,rr,indexing='ij')
v=np.zeros_like(AZ)
for t in np.linspace(-.5,.5,7):  # take the highest point in each cell, so ridges stay sharp
    r2=RR*(66/9)**(t/(N-1))
    for da in(-.05,0,.05):v=np.maximum(v,raw(lo+np.sin(AZ+math.radians(da))*r2/akx,la+np.cos(AZ+math.radians(da))*r2/ky,H))
ang=(v-800)/RR;print('angles',[(round(math.degrees(A[i])),round(math.degrees(math.atan(ang[i].max())),1)) for i in range(0,len(A),16)])
json.dump(dict(a0=-52,da=.25,na=len(A),nr=N,h=b64(np.round(v).astype('<i2'))),open('range.json','w'),separators=(',',':'))
