import requests,io,math,numpy as np,concurrent.futures as cf
from PIL import Image
Z=12;n=2**Z
def px(lon,lat):
    r=math.radians(lat);return (lon+180)/360*n*256,(1-math.asinh(math.tan(r))/math.pi)/2*n*256
x0,y1=px(83.42,28.15);x1,y0=px(84.42,28.76)
tx=range(int(x0//256),int(x1//256)+1);ty=range(int(y0//256),int(y1//256)+1)
def g(p):
    r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{p[0]}/{p[1]}.png',timeout=60);r.raise_for_status()
    a=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float32);return p,a[...,0]*256+a[...,1]+a[...,2]/256-32768
H=np.zeros((len(ty)*256,len(tx)*256),np.float32)
with cf.ThreadPoolExecutor(8) as ex:
    for (a,b),t in ex.map(g,[(a,b) for a in tx for b in ty]):H[(b-ty[0])*256:(b-ty[0]+1)*256,(a-tx[0])*256:(a-tx[0]+1)*256]=t
np.savez('dem2.npz',H=H,ox=tx[0]*256,oy=ty[0]*256,Z=Z);print(H.shape,H.min(),H.max())
for nm,la,lo,real in [('Machhapuchhre',28.4950,83.9489,6993),('Annapurna South',28.5186,83.8064,7219),('Hiunchuli',28.5147,83.8497,6441),('Annapurna I',28.5961,83.8203,8091),('ABC',28.5306,83.8780,4130),('MBC',28.5247,83.9036,3700),('Nayapul',28.298,83.768,1070),('Annapurna III',28.585,83.9903,7555)]:
    a,b=px(lo,la);a=int(a-tx[0]*256);b=int(b-ty[0]*256);w=H[b-25:b+26,a-25:a+26];j=np.unravel_index(w.argmax(),w.shape);print(nm,real,'here',round(float(H[b,a])),'max near',round(float(w.max())),'offset px',j[1]-25,j[0]-25)
