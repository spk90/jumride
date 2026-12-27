import requests,io,math,numpy as np,concurrent.futures as cf
from PIL import Image
Z=13;n=2**Z
def px(lon,lat):
    r=math.radians(lat);return (lon+180)/360*n*256,(1-math.asinh(math.tan(r))/math.pi)/2*n*256
x0,y1=px(83.69,28.16);x1,y0=px(84.10,28.57)
tx=range(int(x0//256),int(x1//256)+1);ty=range(int(y0//256),int(y1//256)+1)
def g(p):
    r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{p[0]}/{p[1]}.png',timeout=60);r.raise_for_status()
    a=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float32);return p,a[...,0]*256+a[...,1]+a[...,2]/256-32768
H=np.zeros((len(ty)*256,len(tx)*256),np.float32)
with cf.ThreadPoolExecutor(12) as ex:
    for (a,b),t in ex.map(g,[(a,b) for a in tx for b in ty]):H[(b-ty[0])*256:(b-ty[0]+1)*256,(a-tx[0])*256:(a-tx[0]+1)*256]=t
np.savez('dem13.npz',H=H,ox=tx[0]*256,oy=ty[0]*256,Z=Z);print(H.shape,H.min(),H.max())
