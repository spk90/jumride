/* ================= THE DAY =================
   world.hour runs from 0 to 24. It is one shared record, apart from the
   players, so friends will see the same sky. A full day takes DAY_MINUTES of
   real time; the night passes faster than the day.
   DAY_KEYS holds the look of the sky and light at certain hours, and every
   moment in between is a blend of its two neighbours. */
var DAY_MINUTES=30,NIGHT_SPEED=2.6,DAWN=5.2,GOLDEN=17.55;
var worldClock={hour:DAWN};
function hourRate(h){ /* game hours per real second */
  var base=(15+9/NIGHT_SPEED)/(DAY_MINUTES*60);return h>=19.5||h<4.5?base*NIGHT_SPEED:base;
}
function tickDay(dt){worldClock.hour=(worldClock.hour+dt*hourRate(worldClock.hour))%24;}
var DAY_FIELDS=['fog','lo0','lo1','md0','md1','top','glow','sunC','hemiS','hemiG','fill','cloud0','cloud1','snowLit','snowMid','snowSh','water','wLo','wHi'];
/* numbers: sun, hemi and fill strength, exposure, stars, lamps, sunlight line on the peaks (0 lit to the foot, 1 dark), brightness of painted things */
var DAY_KEYS=[
 {h:0,   c:[0x232c4a,0x1f2948,0x28355a,0x131b38,0x182344,0x090f24,0x101828,0x9db6f0,0x5a70b4,0x2a2c44,0x5a6cae,0x1b2340,0x2a3558,0x5a6a9c,0x46548a,0x2c3764,0x0c1830,0x26345c,0x141d3c],n:[1.0,1.35,0.5,1.12,1,1,1,0.42]},
 {h:4.3, c:[0x2a3452,0x26304f,0x364264,0x182142,0x202b50,0x0c1330,0x141c30,0x9db6f0,0x5f74b6,0x2c2e46,0x5f70b0,0x202948,0x303c60,0x5a6a9c,0x46548a,0x323e6c,0x0e1b34,0x2c3a62,0x182244],n:[0.9,1.35,0.5,1.12,1,1,1,0.42]},
 {h:4.95,c:[0x59597e,0x545a86,0xb98088,0x38437a,0x5f5a8c,0x18244e,0x5a3428,0xffb090,0x7c86c4,0x3a3850,0x7a7cb8,0x3c4470,0x8a6c8c,0xb88a9c,0x8480b0,0x4a5690,0x1a2c4a,0x6a6890,0x2e3c70],n:[0.12,1.5,0.6,1.12,0.6,0.9,1,0.55]},
 {h:5.45,c:[0x9a8198,0x7c7ca8,0xffa070,0x5a6aa4,0xc08a98,0x2c4280,0x9a5028,0xffa070,0x9a9cd4,0x5a4a50,0xb09cc0,0x6a6694,0xffa27c,0xffb255,0xe08a78,0x6a70a8,0x264460,0xd09a90,0x5a6ca4],n:[0.7,1.65,0.7,1.1,0.12,0.7,0.75,0.72]},
 {h:6.0, c:[0xdcaa9a,0xa8a0c2,0xffb866,0x8498c8,0xe8aa96,0x456cac,0xa86030,0xff9c56,0xb8b8e0,0x7a6250,0xe0c0cc,0xa090b0,0xffb884,0xffc060,0xf09a70,0x8488b8,0x305868,0xf8c098,0x8098c4],n:[2.4,1.8,0.85,1.08,0,0.3,0.12,0.88]},
 {h:7.0, c:[0xe8cdb2,0xbccbe0,0xffdca0,0x9cb8e0,0xdccfc8,0x4e84c4,0x80603c,0xffcc92,0xc8d2ec,0x8a7860,0xe8dcd8,0xc4c4d8,0xffe4c0,0xffe0b0,0xf0b898,0x90a0cc,0x346a78,0xf2dcc0,0x90b4dc],n:[3.3,2.0,0.95,1.05,0,0.05,0,0.96]},
 {h:9.5, c:[0xcddfe9,0xb6d4ea,0xdce8ea,0x86b6e2,0xa0c6e6,0x3a7ac4,0x504838,0xffefd6,0xd4e6f8,0x94886e,0xdce8f0,0xd0dcea,0xffffff,0xffffff,0xdfe6f4,0x9cb4d8,0x2f7488,0xc4dcea,0x7cb0e0],n:[3.3,1.85,0.75,0.97,0,0,0,1]},
 {h:13,  c:[0xd0e2ec,0xb8d8ee,0xdce8ec,0x84b8e6,0x9cc8ea,0x3476c4,0x484438,0xfff8ea,0xd8eaf8,0x988c70,0xdce8f0,0xd4e0ec,0xffffff,0xffffff,0xe4ebf6,0xa4bcdc,0x2c7890,0xc8e0ee,0x78b0e4],n:[3.4,1.8,0.7,0.95,0,0,0,1]},
 {h:15.8,c:[0xe0d6c4,0xc0cee0,0xffe6b8,0x90b0d8,0xc4cad4,0x4078b8,0x70583c,0xffe0ac,0xd2dcec,0x94805e,0xe4dcd8,0xccccd8,0xfff0d4,0xffeccc,0xecc4a8,0x94a4cc,0x2f6a78,0xeed8bc,0x84a8d4],n:[3.6,1.95,0.8,1.0,0,0,0,1]},
 {h:17.4,c:[0xeabb98,0xcaa2ae,0xffb870,0x8e93bc,0xdca294,0x4a6a9e,0x8c4c1e,0xffbe80,0xc9c4e6,0x8a6a4c,0xe6cfe0,0xa08aac,0xffb688,0xffd2a4,0xe39a90,0x7f82b2,0x295e66,0xf2c7a3,0x809ecc],n:[3.8,2.1,0.95,1.08,0,0.3,0,0.95]},
 {h:18.3,c:[0xc08a92,0x8a7aa8,0xff9058,0x60639c,0xb87490,0x30427c,0xa04820,0xff8448,0xa29cd2,0x6a5250,0xc8a0b8,0x6e6090,0xff946c,0xff9a58,0xc87080,0x666a9e,0x24455a,0xd89484,0x606a9c],n:[1.8,1.75,0.8,1.1,0.06,0.75,0.35,0.78]},
 {h:19.0,c:[0x5e5274,0x4c4c78,0xa05c6c,0x363e70,0x624a78,0x182450,0x502818,0xc08aa0,0x767cb8,0x3e3850,0x7e74a8,0x3c4068,0x906078,0x906488,0x6e6496,0x444e84,0x182a46,0x685e84,0x343e6c],n:[0.12,1.5,0.6,1.12,0.6,1,1,0.55]},
 {h:19.8,c:[0x2a3252,0x262f4e,0x364062,0x182142,0x202b50,0x0c1330,0x141c30,0x9db6f0,0x5f74b6,0x2c2e46,0x5f70b0,0x202948,0x303c60,0x5a6a9c,0x46548a,0x323e6c,0x0e1b34,0x2c3a62,0x182244],n:[0.9,1.35,0.5,1.12,1,1,1,0.42]}
];
DAY_KEYS.forEach(function(k){k.v=k.c.map(rawCol);});
/* the blend for this moment; the sky, water and peaks read these directly */
var DAY={};DAY_FIELDS.forEach(function(f){DAY[f]={value:new THREE.Color()};});
var DAYN={stars:{value:0},warm:{value:0},line:{value:0},moon:{value:new THREE.Vector3(0,1,0)},rs:{value:new THREE.Vector3(1,0,0)}},LAMP={value:0};
var paintMats=[];                                   /* signs, flags: things the light does not reach by itself */
function sunAt(h){var a=(h-6)/12;return [(97+a*166)*Math.PI/180,a>=0&&a<=1?58*Math.sin(a*Math.PI):a<0?a*95:(1-a)*95];}
var _dc=new THREE.Color(),dayShown=-1;
function applyDay(){
  var h=worldClock.hour,i=0,K=DAY_KEYS;while(i<K.length-1&&K[i+1].h<=h)i++;
  var a=K[i],b=K[(i+1)%K.length],bh=i===K.length-1?24:b.h,t=(h-a.h)/(bh-a.h),n=a.n.map(function(v,j){return lerp(v,b.n[j],t);});
  DAY_FIELDS.forEach(function(f,j){DAY[f].value.copy(a.v[j]).lerp(b.v[j],t);});
  var s=sunAt(h),night=h<4.95||h>=19;
  SUN_SKY.copy(dirFrom(s[0],s[1]));
  DAYN.moon.value.copy(dirFrom((h<12?232:148)*Math.PI/180,42));
  /* shadows move in small steps, so they do not crawl */
  var hs=Math.round(h*40)/40,sl=sunAt(hs);
  if(night)SUN_LIGHT.copy(DAYN.moon.value);else SUN_LIGHT.copy(dirFrom(sl[0],Math.max(15,sl[1])));
  DAYN.rs.value.copy(dirFrom(s[0],clamp(s[1],9,40)));
  DAYN.stars.value=n[4];LAMP.value=n[5];DAYN.warm.value=smooth(5.2,5.5,h)*(1-smooth(6.3,7.3,h))+smooth(16.4,17.6,h)*(1-smooth(18.6,19,h));DAYN.line.value=n[6];
  /* the same colours, for the parts three.js lights */
  function set(c,f){c.copy(DAY[f].value).convertSRGBToLinear();}
  set(sun.color,'sunC');sun.intensity=n[0];set(hemi.color,'hemiS');set(hemi.groundColor,'hemiG');hemi.intensity=n[1];set(fill.color,'fill');fill.intensity=n[2];
  set(scene.fog.color,'fog');renderer.toneMappingExposure=n[3];
  paintMats.forEach(function(p){p.m.color.copy(p.c).multiplyScalar(n[7]);if(p.lit)p.m.color.lerp(p.c,LAMP.value*0.6);});
  if(houseMat)houseMat.emissiveIntensity=LAMP.value*1.15;
  if(lampGlow)lampGlow.forEach(function(m){m.visible=LAMP.value>0.02;m.material.opacity=LAMP.value*m.userData.k;});
  var w=smooth(5.2,5.8,h)*(1-smooth(6.6,7.6,h))+smooth(16,17.4,h)*(1-smooth(18.4,19,h));$('sunsetGlow').style.opacity=w.toFixed(2);
}
var houseMat=null,lampGlow=null,dayT=0;
function dayFrame(dt){
  if(!isSunset())return;
  if(state.mode==='playing'&&!state.mission.offer)tickDay(dt);
  dayT-=dt;if(dayT<=0||Math.abs(worldClock.hour-dayShown)>0.05){dayT=0.1;dayShown=worldClock.hour;applyDay();}
}
function setHour(h){worldClock.hour=h;dayT=0;if(isSunset())applyDay();}
function clockText(){var h=worldClock.hour,m=Math.floor(h*12)*5,H=Math.floor(m/60),k=H%12||12;return (h>=5.8&&h<18.4?'☀ ':'☾ ')+k+':'+('0'+m%60).slice(-2)+(H<12?' am':' pm');}
/* after a scene is built: find what glows, and what must dim at night */
function prepareDay(){
  paintMats=[];var seen=new Set();
  world.traverse(function(o){var m=o.material;if(!m||Array.isArray(m)&&!m.length)return;(Array.isArray(m)?m:[m]).forEach(function(q){
    if(q.isMeshBasicMaterial&&!q.transparent&&!seen.has(q)){seen.add(q);paintMats.push({m:q,c:q.color.clone(),lit:!!q.userData.lit});}});});
  applyDay();
}
function softDot(){
  var cv=document.createElement('canvas');cv.width=cv.height=64;var x=cv.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,'rgba(255,226,160,1)');g.addColorStop(0.25,'rgba(255,196,110,.5)');g.addColorStop(1,'rgba(255,160,70,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  var t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function buildLamps(spots){ /* [[map x, map y, height]]: a light on each pole and a warm pool on the road below */
  lampGlow=[];if(!spots.length)return;
  var P=[],Q=[],U=[],I=[],tex=softDot();
  spots.forEach(function(s){var y=cityY(s[0],s[1]);P.push(s[0],y+s[2],-(s[1]+CITY_S0));
    var r=8,b=Q.length/3;[[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]].forEach(function(c){var X=s[0]+c[0]*r,Y=s[1]+c[1]*r;Q.push(X,cityY(X,Y)+0.24,-(Y+CITY_S0));U.push(c[0]/2+0.5,c[1]/2+0.5);});
    [0,1,3,4].forEach(function(a){I.push(b+a,b+a+1,b+a+3,b+a+1,b+a+4,b+a+3);});});
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
  var pt=new THREE.Points(g,new THREE.PointsMaterial({map:tex,size:3.2,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));pt.userData.k=1;
  var h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.Float32BufferAttribute(Q,3));h.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));h.setIndex(I);
  var pool=new THREE.Mesh(h,new THREE.MeshBasicMaterial({map:softDot(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-8}));pool.userData.k=0.55;pool.renderOrder=12;
  [pt,pool].forEach(function(m){m.renderOrder=12;world.add(m);lampGlow.push(m);});
}
