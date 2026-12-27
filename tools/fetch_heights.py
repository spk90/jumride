import requests,io,math,numpy as np
from PIL import Image
LAT0,LON0=28.2095,83.9575
kx=111320*math.cos(math.radians(LAT0));ky=110830
Z=13;n=2**Z
def px(lon,lat):
    r=math.radians(lat);return (lon+180)/360*n*256,(1-math.asinh(math.tan(r))/math.pi)/2*n*256
x0,y1=px(LON0-4400/kx,LAT0-2800/ky);x1,y0=px(LON0+2800/kx,LAT0+4600/ky)
tx0,tx1,ty0,ty1=int(x0//256),int(x1//256),int(y0//256),int(y1//256)
H=np.zeros(((ty1-ty0+1)*256,(tx1-tx0+1)*256),np.float32)
for ty in range(ty0,ty1+1):
    for tx in range(tx0,tx1+1):
        r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png',timeout=60);r.raise_for_status()
        a=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float32)
        H[(ty-ty0)*256:(ty-ty0+1)*256,(tx-tx0)*256:(tx-tx0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
np.savez('dem.npz',H=H,ox=tx0*256,oy=ty0*256,Z=Z)
def at(x,y):
    a,b=px(LON0+x/kx,LAT0+y/ky);return H[int(b-ty0*256),int(a-tx0*256)]
print(H.shape,H.min(),H.max())
for nm,p in dict(start=(0,-215),lake=(-600,300),island=(-390,-225),hallan=(20,500),north=(0,1200),pagoda=(-1251,-938),sarangkot=(-870,3790),east=(800,300),se=(800,-700)).items():print(nm,at(*p))
