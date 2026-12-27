import re
src=open('route.py').read().split("S=[('Lakeside'")[0];exec(src)
import numpy as np,math,json,shapely
from scipy.ndimage import map_coordinates,gaussian_filter
D=np.load('dem13.npz');H=gaussian_filter(D['H'],1.2);n=256*8192
def alt(lo,la):
    a=(lo+180)/360*n-int(D['ox'])-.5;b=(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n-int(D['oy'])-.5;return map_coordinates(H,[b,a],order=1)
S=[('Lakeside',28.2209,83.9573,0),('Hemja',28.2719,83.9471,0),('Phedi',28.2917,83.8717,0),('Naudanda',28.2817,83.8635,0),('Lumle',28.2993,83.8023,0),('Nayapul',28.2985,83.7679,0),('Birethanti',28.3095,83.7748,1),('Syauli Bazar',28.3399,83.8020,1),('Kimche',28.3563,83.8047,1),('New Bridge',28.3985,83.8256,1),('Jhinu Danda',28.4096,83.8241,1),('Chhomrong',28.4185,83.8183,1),('Sinuwa',28.4353,83.8385,1),('Bamboo',28.4570,83.8569,1),('Dovan',28.4699,83.8699,1),('Himalaya',28.4848,83.8887,1),('Deurali',28.4976,83.8983,1),('Machhapuchhre Base Camp',28.5247,83.9036,1),('Annapurna Base Camp',28.5306,83.8780,1)]
pts=[];pl=[];tot=0;mode=None;prev=None
for i,(nm_,la,lo,ft) in enumerate(S):
    if i==0:build(False);mode=0;prev=near(la,lo);pts=[(prev[0]/1e6,prev[1]/1e6)];pl.append((nm_,0));continue
    if ft!=mode:build(ft);mode=ft
    B=near(la,lo);r=go(prev if prev in G else near(prev[1]/1e6,prev[0]/1e6),B)
    # names sit beside the way: keep the point of the way that is closest to the name
    q=[(x/1e6,y/1e6) for x,y in r[0]];pts+=q[1:];tot+=r[1];pl.append((nm_,len(pts)-1));prev=B;print(nm_,round(r[1]),round(tot))
# drop there-and-back spurs caused by a name lying off the way
idx={};keep=[];lab={j:a for a,j in pl}
i=0;out=[];names=[]
seen={}
for i,p in enumerate(pts):
    k=(round(p[0],5),round(p[1],5))
    if k in seen and len(out)-seen[k]<400:
        cut=seen[k];moved=[(a,min(j,cut)) for a,j in names];names=moved;out=out[:cut+1];seen={(round(q[0],5),round(q[1],5)):m for m,q in enumerate(out)}
    else:seen[k]=len(out);out.append(p)
    if i in lab:names.append((lab[i],len(out)-1))
P=np.array(out);L=np.hypot(np.diff(P[:,0])*98000,np.diff(P[:,1])*110830);cum=np.r_[0,np.cumsum(L)];print('km',cum[-1]/1000,[(a,round(cum[j]/1000,1)) for a,j in names])
must={j for _,j in names};ls=[0]
def simp(a,b):
    if b-a<2:return []
    A,Bp=P[a]*[98000,110830],P[b]*[98000,110830];v=Bp-A;l=np.hypot(*v)or 1;Q=P[a+1:b]*[98000,110830]-A;d=np.abs(Q[:,0]*v[1]-Q[:,1]*v[0])/l if l>1 else np.hypot(*Q.T);m=int(d.argmax())
    return simp(a,a+1+m)+[a+1+m]+simp(a+1+m,b) if d[m]>14 else []
ks=sorted(must|{0,len(P)-1});I=[]
for a,b in zip(ks,ks[1:]):I+=[a]+simp(a,b)
I.append(len(P)-1);A=alt(P[I,0],P[I,1]);pos={j:k for k,j in enumerate(I)}
json.dump(dict(p=[v for k,j in enumerate(I) for v in(round((P[j,0]-83.7)*1e5),round((P[j,1]-28.17)*1e5),round(float(A[k])))],km=[round(float(cum[j])/1000,2) for j in I],n=[[a,pos[j]] for a,j in names]),open('route.json','w'),separators=(',',':'))
print(len(I),'pts',len(open('route.json').read()))
# relief picture for the travel card and the map
W,E_,So,N_=83.70,84.02,28.17,28.56;w=640;h=round(w*(N_-So)*110830/((E_-W)*98000));lo,la=np.meshgrid(np.linspace(W,E_,w),np.linspace(N_,So,h));Zz=alt(lo,la)
gy,gx=np.gradient(Zz,(N_-So)*110830/h,(E_-W)*98000/w);li=np.clip(.78+(-gx*.55-gy*-.55)*.55,.35,1.25)
c=np.array([[700,150,178,112],[1100,168,190,120],[1900,122,158,98],[3000,96,132,92],[3700,150,146,112],[4400,168,158,146],[5000,236,240,248],[8200,255,255,255]],float)
rgb=np.stack([np.interp(Zz,c[:,0],c[:,k]) for k in(1,2,3)],-1)*li[...,None]
from PIL import Image;im=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8));im.save('relief.jpg',quality=80);print(im.size);import os;print(os.path.getsize('relief.jpg'))
from PIL import ImageDraw;d=ImageDraw.Draw(im);d.line([((x-W)/(E_-W)*w,(N_-y)/(N_-So)*h) for x,y in P[I]],fill=(255,210,60),width=3);[d.text(((P[j,0]-W)/(E_-W)*w+5,(N_-P[j,1])/(N_-So)*h),a,fill=(0,0,0)) for a,j in names];im.save('relief_t.png')
