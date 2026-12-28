# Paints the mountains seen from Lakeside: python3 -I panorama.py OUTDIR
# Every point of the picture holds which way the ground faces (red, green) and how far it is (blue). The game lights it as the day goes by.
import requests,io,math,sys,os,numpy as np,concurrent.futures as cf
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates,median_filter
OUT=sys.argv[1];LA,LO,EYE=28.2095,83.9575,805.;EX=1.0;Z=12;n=2**Z*256;kx=111320*math.cos(math.radians(LA));ky=110830
D0,D1=4500.,88000.;A0,A1=-1.6,13.4       # metres; degrees above the horizon in the picture
def px(lon,lat):r=np.radians(lat);return (np.asarray(lon)+180)/360*n,(1-np.arcsinh(np.tan(r))/math.pi)/2*n
x0,y1=px(LO-D1/kx-.03,LA-.5);x1,y0=px(LO+D1/kx+.03,LA+D1/ky+.03);tx=range(int(x0//256),int(x1//256)+1);ty=range(int(y0//256),int(y1//256)+1)
C='/tmp/pano12.npy'
if os.path.exists(C):H=np.load(C)
else:
    def g(p):
        r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{p[0]}/{p[1]}.png',timeout=60);r.raise_for_status()
        a=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float32);return p,a[...,0]*256+a[...,1]+a[...,2]/256-32768
    H=np.zeros((len(ty)*256,len(tx)*256),np.float32)
    with cf.ThreadPoolExecutor(16) as ex:
        for (a,b),t in ex.map(g,[(a,b) for a in tx for b in ty]):H[(b-ty[0])*256:(b-ty[0]+1)*256,(a-tx[0])*256:(a-tx[0]+1)*256]=t
    md=median_filter(H,5);H=np.where(np.abs(H-md)>220,md,H);np.save(C,H)
ox,oy=tx[0]*256,ty[0]*256;m=40075017*math.cos(math.radians(28.5))/n
H=gaussian_filter(H,.6);print(H.shape,'m/px',round(m,1),H.max())
# summits the radar rounded off: the two tails of Machhapuchhre, and the big ones
V,U=np.mgrid[0:H.shape[0],0:H.shape[1]].astype(np.float32)
def cone(la,lo,top,s,r,find=0):
    u,v=px(lo,la);u,v=float(u)-ox,float(v)-oy
    w=int(r/m)+2;a,b=int(v),int(u);S=(slice(a-w,a+w),slice(b-w,b+w))
    if find:q=int(find/m);T=H[a-q:a+q,b-q:b+q];i=np.unravel_index(T.argmax(),T.shape);v,u=a-q+i[0],b-q+i[1];top=max(top,T.max())
    d=np.hypot(U[S]-u,V[S]-v)*m;an=np.arctan2(V[S]-v,U[S]-u);rid=1+.13*np.sin(an*4+la*99+d*.0011)+.07*np.sin(an*9+lo*77-d*.002)
    H[S]=np.maximum(H[S],top-s*rid*d*(1-.25*np.clip(d/r,0,1)))
c=(28.4972,83.9462);u_=(.48,.88);u,v=px(c[1],c[0]);S=np.hypot(U-(float(u)-ox),V-(float(v)-oy))*m<900
t=((U-(float(u)-ox))*u_[0]-(V-(float(v)-oy))*u_[1])*m;H-=np.where(S,np.exp(-(t/170)**2)*200*np.exp(-(np.hypot(U-(float(u)-ox),V-(float(v)-oy))*m/520)**2),0)
for s,top in((400,6950),(-330,6993)):cone(c[0]+s*u_[1]/ky,c[1]+s*u_[0]/kx,top,1.5,1500)
for la,lo,top in((28.5186,83.8064,7219),(28.5147,83.8497,6441),(28.5961,83.8203,8091),(28.585,83.9903,7555),(28.5377,84.0828,7525),(28.5358,84.1214,7937),(28.4978,84.1861,6983),(28.6967,83.4875,8167),(28.5497,84.5597,8163)):cone(la,lo,top,1.15,1000,1300)
# no walls steeper than ice can hold: fills the holes the radar left in the big faces
raw=H.copy()
for k in range(26):
    for ax in(0,1):
        for q in(1,-1):H=np.maximum(H,np.roll(H,q,ax)-1.32*m)
I=np.ones(H.shape,bool);I[30:-30,30:-30]=False;H=np.where(I,raw,H)      # np.roll wraps around the edges
rng=np.random.default_rng(4);hi=np.clip((H-3600)/1500,0,1)
def noise(w):
    a=rng.random((int(H.shape[0]*m/w)+3,int(H.shape[1]*m/w)+3),dtype=np.float32);return map_coordinates(a,[V*m/w+.5,U*m/w+.5],order=2)
for w,am in((900,120),(420,65),(200,34)):r=1-np.abs(noise(w)*2-1);H+=hi*am*(r*r-.45)
gy,gx=np.gradient(H,m)
def at(F,lon,lat):u,v=px(lon,lat);return map_coordinates(F,[v-oy-.5,u-ox-.5],order=1,mode='nearest')
d=[D0]
while d[-1]<D1:d.append(d[-1]+max(28,d[-1]*.0016))
d=np.array(d);grow=lambda D:1+(EX-1)*np.clip((D-5000)/11000,0,1);ex=grow(d);print('samples',len(d))
def view(a0,a1,W,Hh,name,q):
    SS=2;W2,H2=W*SS,Hh*SS;rows=np.radians(A1-(np.arange(H2)+.5)/H2*(A1-A0));acc=np.zeros((Hh,W,4),np.float64)
    out=np.zeros((H2,W2,4),np.float32)
    for c0 in range(0,W2,512):
        az=np.radians(a0+(np.arange(c0,min(W2,c0+512))+.5)/W2*(a1-a0))
        lon=LO+np.sin(az)[:,None]*d/kx;lat=LA+np.cos(az)[:,None]*d/ky;h=at(H,lon,lat)
        lift=np.arctan((h-EYE-d*d/14.6e6)*ex/d);cm=np.maximum.accumulate(lift,1)
        for i in range(len(az)):
            k=np.searchsorted(cm[i],rows);ok=k<len(d);k=np.minimum(k,len(d)-1)
            k0=np.maximum(k-1,0);f=np.clip((rows-lift[i][k0])/np.maximum(lift[i][k]-lift[i][k0],1e-9),0,1);D=d[k0]+(d[k]-d[k0])*f
            lo=LO+np.sin(az[i])*D/kx;la=LA+np.cos(az[i])*D/ky;e=grow(D);nx=-at(gx,lo,la)*e;ny=at(gy,lo,la)*e;l=np.sqrt(nx*nx+ny*ny+1)   # picture rows grow southward: +gy is the north part flipped
            o=out[:,c0+i];o[:,0]=nx/l;o[:,1]=ny/l;o[:,2]=np.log(D/D0)/math.log(D1/D0);o[:,3]=ok
    a=out.reshape(Hh,SS,W,SS,4);w=a[...,3:4];s=w.sum((1,3));c=(a[...,:3]*w).sum((1,3))/np.maximum(s,1e-6);al=s[...,0]/SS/SS
    for y in range(Hh-2,-1,-1): # carry the ridge colour a little into the sky, so edges stay clean
        e=al[y]==0;c[y][e]=c[y+1][e]
    im=np.dstack([c[...,0]*127.5+127.5,c[...,1]*127.5+127.5,c[...,2]*255,al*255]);im=Image.fromarray(np.clip(im+.5,0,255).astype(np.uint8),'RGBA')
    im.save(os.path.join(OUT,name),quality=q,method=6,exact=True);print(name,im.size,os.path.getsize(os.path.join(OUT,name)))
    return c,al
c,al=view(-50,50,4096,1024,'peaks.webp',88)
view(50,310,2048,256,'hills.webp',88)
# a quick look at how it will be lit
nx,ns=c[...,0],c[...,1];ny=np.sqrt(np.clip(1-nx*nx-ns*ns,0,1));L=np.clip(nx*.6+ns*.45+ny*.5,0,1);dist=D0*np.exp(c[...,2]*math.log(D1/D0))
an=np.radians(A1-(np.arange(1024)+.5)/1024*(A1-A0))[:,None];h=EYE+np.tan(an)*dist/EX+dist**2/14.6e6
sn=np.clip((h-4200)/900,0,1)*np.clip((ny-.18)/.2,0,1);col=np.array([95,110,80])*(1-sn[...,None])+np.array([255,255,255])*sn[...,None];col=col*(.35+.8*L[...,None])
f=1-np.exp(-dist/26000*np.exp(-(h-800)/2300));col=col*(1-f[...,None])+np.array([190,212,235])*f[...,None];sky=np.array([110,165,225]);col=col*al[...,None]+sky*(1-al[...,None])
Image.fromarray(np.clip(col,0,255).astype(np.uint8)).resize((2048,512)).save('/tmp/pano.jpg')

w=c.shape[1]
Image.fromarray(np.clip(col,0,255).astype(np.uint8)).crop((900,60,2700,760)).save('/tmp/panoz.jpg',quality=90)
import base64
open(os.path.join(OUT,'peaks.js'),'w').write("MAP('peaks',{"+",".join("%s:'data:image/webp;base64,%s'"%(k,base64.b64encode(open(os.path.join(OUT,k+'.webp'),'rb').read()).decode()) for k in('peaks','hills'))+"});\n")
for k in('peaks','hills'):os.remove(os.path.join(OUT,k+'.webp'))
