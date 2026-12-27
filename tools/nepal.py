# Makes the map of the whole of Nepal: python3 -I nepal.py OUTDIR
# Needs divarea.pq and kuthi.pq (Overture divisions and water, see fetch_overture.py) and ne_10m_rivers_lake_centerlines.json (Natural Earth).
import requests,io,math,json,sys,os,numpy as np,concurrent.futures as cf,shapely,pyarrow.parquet as pq
from PIL import Image
from shapely import wkb
from shapely.geometry import shape,box,LineString,Point
from shapely.ops import unary_union,polygonize,linemerge
from scipy.ndimage import gaussian_filter,map_coordinates,distance_transform_edt
OUT=sys.argv[1];LO0,LO1,LA0,LA1=79.7,88.5,26.1,30.75;W=2400;K=math.cos(math.radians(28.4));H=round(W*(LA1-LA0)/((LO1-LO0)*K))
def picture(LO0,LO1,LA0,LA1,W,Z): # the land seen from above, coloured by height
    H=round(W*(LA1-LA0)/((LO1-LO0)*K));n=2**Z
    def px(lon,lat):r=np.radians(lat);return (np.asarray(lon)+180)/360*n*256,(1-np.arcsinh(np.tan(r))/math.pi)/2*n*256
    x0,y1=px(LO0,LA0);x1,y0=px(LO1,LA1);tx=range(int(x0//256),int(x1//256)+1);ty=range(int(y0//256),int(y1//256)+1)
    def g(p):
        r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{p[0]}/{p[1]}.png',timeout=60);r.raise_for_status()
        a=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float32);return p,a[...,0]*256+a[...,1]+a[...,2]/256-32768
    D=np.zeros((len(ty)*256,len(tx)*256),np.float32)
    with cf.ThreadPoolExecutor(12) as ex:
        for (a,b),q in ex.map(g,[(a,b) for a in tx for b in ty]):D[(b-ty[0])*256:(b-ty[0]+1)*256,(a-tx[0])*256:(a-tx[0]+1)*256]=q
    lon,lat=np.meshgrid(LO0+(np.arange(W)+.5)/W*(LO1-LO0),LA1-(np.arange(H)+.5)/H*(LA1-LA0));u,v=px(lon,lat)
    h=map_coordinates(gaussian_filter(D,.8),[v-ty[0]*256-.5,u-tx[0]*256-.5],order=1)
    m=(LA1-LA0)/H*110830;gy,gx=np.gradient(gaussian_filter(h,.6),m);sh=np.clip(.92+(-gx*.55+gy*.75)*(.95 if Z<10 else .6),.55,1.3)
    stops=[(0,(178,196,120)),(250,(160,187,110)),(700,(134,176,98)),(1500,(108,154,86)),(2400,(108,135,86)),(3300,(150,146,112)),(4200,(178,166,146)),(5000,(222,220,222)),(6000,(247,248,252)),(9000,(255,255,255))]
    e=[s[0] for s in stops];return lon,lat,np.stack([np.interp(h,e,[s[1][i] for s in stops]) for i in range(3)],-1)*sh[...,None]
lon,lat,rgb=picture(LO0,LO1,LA0,LA1,W,9)
# ---- borders. The outline is Nepal's official one, with Limpiyadhura, Lipulekh and Kalapani
R=pq.read_table('divarea.pq',columns=['geometry','country','subtype','class','names']).to_pylist()
geo=lambda f:unary_union([wkb.loads(r['geometry']) for r in R if f(r)])
NP=geo(lambda r:r['subtype']=='country' and r['country']=='NP');IN=geo(lambda r:r['subtype']=='country' and r['country']=='IN' and r['class']=='land').intersection(box(80.3,29.9,81.2,30.6)).buffer(0)
kali=unary_union([wkb.loads(r['geometry']) for r in pq.read_table('kuthi.pq').to_pylist() if (r['names']or{}).get('primary') in('काली नदी','Mahakali River')])
l=list(linemerge(kali).geoms) if kali.geom_type!='LineString' and linemerge(kali).geom_type!='LineString' else [linemerge(kali)]
top=max((c for q in l for c in(q.coords[0],q.coords[-1])),key=lambda c:c[1]);cut=[LineString([top,(top[0]-.05,top[1]+.09)])]+l
parts=list(polygonize(unary_union([IN.boundary]+cut+[NP.boundary.intersection(box(80.3,29.9,81.2,30.6))])));tip=[p for p in parts if IN.buffer(1e-6).contains(p.representative_point()) and p.contains(Point(80.93,30.24))]
print('tip km2',[round(p.area*K*110.83**2) for p in tip]);NP=unary_union([NP]+[p.buffer(.0008) for p in tip]).buffer(.0005).buffer(-.0005)
kaski=geo(lambda r:r['subtype']=='county' and r['country']=='NP' and any('Kaski' in str(x) or 'कास्की' in str(x) for x in[r['names']]));print('kaski',kaski.area*K*110.83**2)
s=open(os.path.join(OUT,'route.js')).read();rt=json.loads(s[s.index(',')+1:s.rindex(')')])['p'];line=LineString([(83.7+rt[i]/1e5,28.17+rt[i+1]/1e5) for i in range(0,len(rt),3)])
OPEN=unary_union([kaski,line.buffer(.05)]).intersection(NP);OPEN=OPEN.buffer(.02).buffer(-.02)
prov=[wkb.loads(r['geometry']) for r in R if r['subtype']=='region' and r['country']=='NP' and r['class']=='land']
inner=unary_union([p.boundary for p in prov]).difference(NP.boundary.buffer(.02))
ri=[]
for f in json.load(open('ne_10m_rivers_lake_centerlines.json'))['features']:
    if not f['geometry']:continue
    q=shape(f['geometry']).intersection(NP)
    if not q.is_empty:ri.append((q,f['properties'].get('scalerank',9)))
mask=lambda P:shapely.contains_xy(P,lon.ravel(),lat.ravel()).reshape(lon.shape)
for P in(NP,OPEN):shapely.prepare(P)
inn,op=mask(NP),mask(OPEN);gray=rgb.mean(-1,keepdims=True)
lock=gray*.5+rgb*.08+np.array([98,94,92]);out=gray*.2+np.array([196,186,166])
d=distance_transform_edt(~inn)[...,None];out=out*(1-.35*np.exp(-d/14))
a=np.where(op[...,None],rgb*1.04,np.where(inn[...,None],lock,out));Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(os.path.join(OUT,'nepal.jpg'),quality=80,progressive=True)
ob=[round(v,3) for v in OPEN.bounds];near=picture(ob[0],ob[2],ob[1],ob[3],1300,12)[2];Image.fromarray(np.clip(near,0,255).astype(np.uint8)).save(os.path.join(OUT,'open.jpg'),quality=78,progressive=True)
def enc(G,tol,least=0):
    o=[]
    for q in getattr(G,'geoms',[G]):
        for r in([q.exterior] if q.geom_type=='Polygon' else [q]):
            r=r.simplify(tol)
            if r.length>least:o.append([round(v) for c in r.coords for v in((c[0]-LO0)*1e4,(c[1]-LA0)*1e4)])
    return o
def lines(G):
    G=linemerge(G) if G.geom_type=='MultiLineString' else G;return G
data=dict(near=ob,box=[LO0,LO1,LA0,LA1],border=enc(NP,.0025,.1),open=enc(OPEN,.002,.1),prov=enc(lines(inner),.004,.05),rivers=sum([enc(lines(q),.003,.05) for q,_ in ri],[]))
t="MAP('nepal',%s);\n"%json.dumps(data,separators=(',',':'));open(os.path.join(OUT,'nepal.js'),'w').write(t);print(H,len(t),{k:len(v) for k,v in data.items()},os.path.getsize(os.path.join(OUT,'nepal.jpg')))
