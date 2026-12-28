/* ================= GAME CODE STARTS ================= */
(function(){
"use strict";
var errBox=document.getElementById('err');
function showErr(m){errBox.style.display='block';errBox.textContent='Something went wrong: '+m;}
window.addEventListener('error',function(e){showErr(e.message||'error');});
var $=function(id){return document.getElementById(id);};

/* ---------- helpers ---------- */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
var rng=mulberry32(20261227);
function rand(a,b){return a+rng()*(b-a);}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function lerp(a,b,t){return a+(b-a)*t;}
function smooth(a,b,x){var t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
function angleLerp(a,b,t){var d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*t;}
function fmtTime(s){s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2);}
function fmtNum(n){return Math.round(n).toLocaleString('en-GB');}
function havKm(a,b){var R=6371,dLa=(b.lat-a.lat)*Math.PI/180,dLo=(b.lng-a.lng)*Math.PI/180;
  var h=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLo/2)*Math.sin(dLo/2);
  return 2*R*Math.asin(Math.sqrt(h));}

/* ---------- the real map data ----------
   Coordinates resolved at build time (Meta places graph + OpenStreetMap).
   The 3D trail is the real route shape, projected and scaled to ride length. */
/* Pokhara map data. Roads, lake, trees and most buildings: © OpenStreetMap contributors, ODbL,
   via Overture Maps 2026-12-16; other buildings: Google Open Buildings (CC BY 4.0) and Microsoft (ODbL).
   Heights: Terrain Tiles on AWS (Mapzen/Tilezen; SRTM and others). */
var CITY_DATA=null;   /* the map you are on, see MAP FILES and useZone() */
/* what the ground does along each line of sight from Lakeside: highest point, metres */
var RELIEF_URL='maps/relief.jpg';

/* ---------- MAP FILES ----------
   The maps live in their own files in /maps. Each file calls MAP(name,data).
   They are loaded with script tags, so the game also runs from a plain folder
   with no server. Pokhara is one base file plus one file per 800 m square. */
var MAPS=window.MAPS,ROUTE_DATA=null,mapWait={};
function loadMap(name,cb,quiet){
  if(MAPS[name]){if(cb)cb();return;}
  if(mapWait[name]){if(cb)mapWait[name].push(cb);return;}
  mapWait[name]=cb?[cb]:[];var tries=0;
  (function go(){
    var s=document.createElement('script');s.src=(name==='voices'?'voices/talk':'maps/'+name)+'.js';
    s.onload=function(){s.remove();var w=mapWait[name];delete mapWait[name];w.forEach(function(f){f();});};
    s.onerror=function(){s.remove();if(++tries<5)setTimeout(go,600*tries);else{delete mapWait[name];if(!quiet)showErr('part of the map did not load ('+name+'). Check your connection and reload the page.');}};
    document.head.appendChild(s);})();
}
function loadMaps(list,cb){var n=list.length;if(!n)cb();list.forEach(function(q){loadMap(q,function(){if(--n===0)cb();});});}
var CHAPTERS=[
 {id:'ktm',tag:'Prologue · Kathmandu',title:'Airport → ride the city',color:'#e8873a',pin:'gold',
  theme:'city',targetLen:980,altBase:1330,elevScale:0.02,bound:34,
  intro:'You just landed at Tribhuvan International Airport. Your ride is waiting outside. Cross Kathmandu — Boudha, Pashupatinath, Thamel, Durbar Square — and finish at Swayambhunath, the monkey temple.',
  endTitle:'Kathmandu, done!',endSub:'Airport to Swayambhunath, right through the heart of the city. Now the mountains: Chapter 1 starts in Pokhara.',
  stops:[
   {name:'Tribhuvan Airport',lat:27.70066,lng:85.35617,alt:1338,sub:'1,338 m · welcome to Kathmandu'},
   {name:'Boudha Stupa',lat:27.72131,lng:85.36173,alt:1400,sub:'the great white stupa'},
   {name:'Pashupatinath',lat:27.71046,lng:85.34867,alt:1350,sub:'temples on the Bagmati river'},
   {name:'Gaushala',lat:27.70925,lng:85.34642,alt:1345,sub:'the busy crossroads'},
   {name:'Ratna Park',lat:27.70616,lng:85.31512,alt:1340,sub:'into the old city'},
   {name:'Thamel',lat:27.71596,lng:85.31186,alt:1350,sub:'trekking shops & momos'},
   {name:'Durbar Square',lat:27.70429,lng:85.30656,alt:1345,sub:'palaces and pagodas'},
   {name:'Swayambhunath',lat:27.71567,lng:85.28880,alt:1400,sub:'the monkey temple · city complete'}]},
 {id:'abc',tag:'Chapter 1',title:'Pokhara → Annapurna Base Camp',color:'#2e6da8',pin:'blue',
  theme:'abc',targetLen:1750,altBase:800,elevScale:0.016,bound:52,
  intro:'Start at Pokhara Lakeside, ride the Modi Khola valley through Ghorepani and Chhomrong, and climb into the Annapurna Sanctuary to Base Camp at 4,130 m.',
  endTitle:'Annapurna Base Camp!',endSub:'4,130 m, inside the great amphitheatre of Annapurna. Pokhara to ABC, done.',
  stops:[
   {name:'Pokhara Lakeside',lat:28.21045,lng:83.95708,alt:822,sub:'822 m · Phewa Lake'},
   {name:'Nayapul',lat:28.29814,lng:83.76791,alt:1070,sub:'1,070 m · the trail begins'},
   {name:'Birethanti',lat:28.30950,lng:83.77482,alt:1025,sub:'1,025 m · permit check post'},
   {name:'Ulleri',lat:28.35673,lng:83.73538,alt:1960,sub:'1,960 m · the famous stone stairs'},
   {name:'Ghorepani',lat:28.40079,lng:83.70000,alt:2860,sub:'2,860 m · below Poon Hill'},
   {name:'Tadapani',lat:28.39652,lng:83.76527,alt:2630,sub:'2,630 m · rhododendron forest'},
   {name:'Chhomrong',lat:28.41936,lng:83.81808,alt:2170,sub:'2,170 m · gateway to the Sanctuary'},
   {name:'Sinuwa',lat:28.43531,lng:83.83850,alt:2360,sub:'2,360 m'},
   {name:'Bamboo',lat:28.45702,lng:83.85693,alt:2310,sub:'2,310 m · bamboo forest'},
   {name:'Dovan',lat:28.46991,lng:83.86970,alt:2600,sub:'2,600 m · deep in the gorge'},
   {name:'Annapurna Base Camp',lat:28.53072,lng:83.87778,alt:4130,sub:'4,130 m · ABC'}]},
 {id:'ebc',tag:'Chapter 2',title:'Kathmandu → Everest',color:'#b23a30',pin:'red',
  theme:'ebc',targetLen:1650,altBase:2550,elevScale:0.019,bound:52,
  intro:'First the famous mountain flight: Kathmandu to Lukla. Then ride the Khumbu — Phakding, Namche Bazaar, Tengboche, Dingboche — all the way to Everest Base Camp at 5,364 m.',
  endTitle:'Everest Base Camp!',endSub:'5,364 m at the foot of the Khumbu Icefall. Kathmandu to Everest, done.',
  stops:[
   {name:'Lukla',lat:27.68651,lng:86.72883,alt:2860,sub:'2,860 m · Tenzing-Hillary Airport'},
   {name:'Phakding',lat:27.74013,lng:86.71269,alt:2610,sub:'2,610 m · on the Dudh Koshi'},
   {name:'Namche Bazaar',lat:27.80417,lng:86.70980,alt:3440,sub:'3,440 m · Sherpa capital'},
   {name:'Tengboche',lat:27.83581,lng:86.76461,alt:3860,sub:'3,860 m · the great monastery'},
   {name:'Dingboche',lat:27.89352,lng:86.83094,alt:4410,sub:'4,410 m · stone-walled fields'},
   {name:'Thukla',lat:27.92371,lng:86.80551,alt:4620,sub:'4,620 m · memorial pass above'},
   {name:'Gorak Shep',lat:27.98068,lng:86.82893,alt:5160,sub:'5,160 m · last lodges'},
   {name:'Everest Base Camp',lat:27.99966,lng:86.84879,alt:5364,sub:'5,364 m · EBC'}]},
 {id:'flight',tag:'Airplane ride',title:'Kathmandu → Lukla flight',color:'#7a4a8c',pin:'red',
  theme:'flight',targetLen:1500,altBase:1300,elevScale:0.01,bound:70,
  intro:'You are the pilot. Take off from Tribhuvan Airport, climb over the green hills, follow the route east and land on the famous short runway at Lukla. Steer with Left/Right, climb with the Climb button, descend with Descend.',
  endTitle:'Landed at Lukla!',endSub:'One of the world\'s most famous landings — 2,860 m, runway on a mountainside. Now ride Chapter 2 to Everest.',
  stops:[
   {name:'Tribhuvan Airport',lat:27.70066,lng:85.35617,alt:1338,sub:'take-off · Kathmandu'},
   {name:'Lukla Airport',lat:27.68651,lng:86.72883,alt:2860,sub:'2,860 m · landing'}]},
 {id:'pokhara-sunset',tag:'Pokhara road · golden hour',title:'Ride into the sunset',color:'#e8873a',pin:'gold',
  theme:'sunset',targetLen:660,altBase:800,elevScale:0.02,bound:30,
  intro:'One minute on the Pokhara road at sunset. Misty hills, snow peaks, prayer flags, and the Red Kettle above the river.',
  endTitle:'Nayapul at dusk',endSub:'Golden hour on the Pokhara road, done. The momos were worth the ride.',
  stops:[
   {name:'Pokhara Lakeside',lat:28.21045,lng:83.95708,alt:822,sub:'822 m · Phewa Lake behind you'},
   {name:'Hemja',lat:28.27300,lng:83.94000,alt:900,sub:'terraced fields in the last light'},
   {name:'Red Kettle',lat:28.29500,lng:83.85500,alt:980,sub:'above the river · momos & chiya'},
   {name:'Nayapul',lat:28.29814,lng:83.76791,alt:1070,sub:'1,070 m · bridge to the Annapurnas'}]},
 {id:'lakeside',tag:'Pokhara',title:'Free ride at Lakeside',color:'#2e6da8',pin:'blue',town:true,
  theme:'sunset',city:true,targetLen:440,altBase:800,elevScale:0.02,bound:9.3,
  intro:'Ride into Pokhara, on the real map.',endTitle:'',endSub:'',
  stops:[
   {name:'Lakeside',lat:28.2076,lng:83.9574,alt:800,sub:'Fewa Lake'},
   {name:'Hallan Chowk',lat:28.2140,lng:83.9577,alt:809,sub:'the middle of Lakeside'},
   {name:'North Lakeside',lat:28.2209,lng:83.9573,alt:803,sub:'the road out of town'}]},
 {id:'sanctuary',tag:'Annapurna Base Camp',title:'The Annapurna Sanctuary',color:'#2e6da8',pin:'blue',town:true,alpine:true,
  theme:'sunset',city:true,targetLen:440,altBase:3500,elevScale:1,bound:9.3,
  intro:'The last walk, among the real mountains.',endTitle:'Annapurna Base Camp',endSub:'',
  stops:[
   {name:'Machhapuchhre Base Camp',lat:28.5270,lng:83.9055,alt:3700,sub:'3,700 m'},
   {name:'Annapurna Sanctuary',lat:28.5290,lng:83.8920,alt:3950,sub:'the open valley'},
   {name:'Annapurna Base Camp',lat:28.5306,lng:83.8780,alt:4130,sub:'4,130 m'}]},
 {id:'nayapul',tag:'Annapurna trek',title:'Nayapul to Birethanti',color:'#2e6da8',pin:'blue',town:true,valley:true,zone:'nayapul',
  theme:'sunset',city:true,targetLen:440,altBase:1000,elevScale:1,bound:9.3,
  intro:'Where the trek begins, on the real road by the Modi river.',endTitle:'',endSub:'',
  stops:[
   {name:'Nayapul',lat:28.2985,lng:83.7679,alt:1010,sub:'where the trek begins'},
   {name:'Birethanti',lat:28.3095,lng:83.7748,alt:1030,sub:'the bridge over the Modi river'},
   {name:'Modi valley',lat:28.3173,lng:83.7829,alt:1080,sub:'the road up the valley'}]},
 {id:'chhomrong',tag:'Annapurna trek',title:'Jhinu bridge to Chhomrong',color:'#2e6da8',pin:'blue',town:true,valley:true,zone:'chhomrong',
  theme:'sunset',city:true,targetLen:440,altBase:1500,elevScale:1,bound:9.3,
  intro:'Over the long hanging bridge and up to Chhomrong.',endTitle:'',endSub:'',
  stops:[
   {name:'New Bridge',lat:28.4016,lng:83.8243,alt:1550,sub:'the forest path'},
   {name:'Jhinu Danda',lat:28.4096,lng:83.8241,alt:1700,sub:'across the hanging bridge'},
   {name:'Chhomrong',lat:28.4257,lng:83.8195,alt:2150,sub:'the village under Annapurna South'}]}
];
var RIDES={
 horse:{name:'Horse ride',speed:13,fast:23.5,slow:4.5,stamLbl:'Horse stamina',fastCap:'Gallop',slowCap:'Rein',jumpCap:'Jump',canJump:true,chapters:[0,1,2,4,5,6,7,8]},
 car:{name:'Car ride',speed:17,fast:30,slow:6,stamLbl:'Fuel',fastCap:'Speed',slowCap:'Brake',jumpCap:'Hop',canJump:true,chapters:[0]},
 bike:{name:'Bike ride',speed:18,fast:33,slow:6,stamLbl:'Fuel',fastCap:'Throttle',slowCap:'Brake',jumpCap:'Jump',canJump:true,chapters:[0,1,2]},
 vr:{name:'VR bike ride',speed:18,fast:33,slow:6,stamLbl:'Fuel',fastCap:'Throttle',slowCap:'Brake',jumpCap:'Jump',canJump:true,chapters:[0,1,2]},
 plane:{name:'Airplane ride',speed:34,fast:48,slow:24,stamLbl:'Fuel',fastCap:'Full power',slowCap:'Descend',jumpCap:'Climb',canJump:false,chapters:[3]}
};

/* ---------- renderer (performance first) ---------- */
var container=$('scene');
var renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
var PR=Math.min(window.devicePixelRatio||1,window.innerWidth<760?1.25:1.5);
renderer.setPixelRatio(PR);
renderer.setSize(window.innerWidth,window.innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
if('outputColorSpace' in renderer)renderer.outputColorSpace=THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);
var scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xcfe3ea,90,400);
var camera=new THREE.PerspectiveCamera(62,window.innerWidth/window.innerHeight,0.1,1500);
/* sky colours are written straight to the screen, so they match the fog exactly */
var SKY={fog:0xe9b08d,near:95,far:400};
/* The air between you and what you see: far things turn blue first, then the colour of the sky at the horizon.
   A negative fog.near means "real distances": the value is how many metres of air hide about two thirds. */
/* Light scattered by the air: haze between you and the sun glows (Mie), the haze behind you stays cool, and a soft
   fog lies low over the land at dawn and dusk. The sky uses the same glow, so far hills melt into it.
   AIR is shared by every material: three.js copies uniforms, but this vector and this colour hand out themselves. */
function oneOnly(v){v.clone=function(){return v;};return v;}
var AIR={sun:{value:oneOnly(new THREE.Vector3(0,-1,0))},glow:{value:oneOnly(new THREE.Color(0,0,0))},mist:{value:oneOnly(new THREE.Vector2(0,0))}};
Object.keys(THREE.ShaderLib).forEach(function(k){var u=THREE.ShaderLib[k].uniforms;if(u&&u.fogColor){u.airSun=AIR.sun;u.airGlow=AIR.glow;u.airMist=AIR.mist;}});
var AIRLIGHT='uniform vec3 airSun;uniform vec3 airGlow;uniform vec2 airMist;vec3 airlight(vec3 f,vec3 d){float m=max(dot(d,airSun),0.);return f+airGlow*(pow(m,7.)*.42+pow(m,40.)*.35);}\n';
THREE.ShaderChunk.fog_pars_vertex=THREE.ShaderChunk.fog_pars_vertex.replace('varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogW;');
THREE.ShaderChunk.fog_vertex=THREE.ShaderChunk.fog_vertex.replace('vFogDepth =','vFogW=mvPosition.xyz*mat3(viewMatrix);vFogDepth =');
var HAZE='vec3 haze(vec3 c,vec3 f,float o){float t=1.-exp(-o);return mix(c,mix(f*vec3(.60,.76,.92),f,t*t),t);}';
THREE.ShaderChunk.fog_pars_fragment=THREE.ShaderChunk.fog_pars_fragment.replace('varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogW;\n'+AIRLIGHT+HAZE);
THREE.ShaderChunk.fog_fragment=THREE.ShaderChunk.fog_fragment.replace('float fogFactor = smoothstep','if(fogNear<0.)gl_FragColor.rgb=haze(gl_FragColor.rgb,airlight(fogColor,normalize(vFogW)),pow(vFogDepth/-fogNear,1.1)*(1.+airMist.x*exp(-max(cameraPosition.y*.5+vFogW.y*.5,0.)/140.)));\n\t\tfloat fogFactor = fogNear<0. ? 0. : smoothstep');
function rawCol(h){return new THREE.Color().setHex(h,THREE.LinearSRGBColorSpace);}
var skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:rawCol(0x3d7fb8)},mid:{value:rawCol(0x9fcbe4)},bot:{value:rawCol(0xf2ddba)},
    eve:{value:0},soft:{value:0},sun:{value:new THREE.Vector3(0,0,-1)},cloud:{value:null},uT:{value:0}},
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w;}',
  fragmentShader:'uniform vec3 top;uniform vec3 mid;uniform vec3 bot;uniform float eve;uniform vec3 sun;uniform sampler2D cloud;uniform float uT;varying vec3 vP;'
   +'uniform vec3 fog;uniform vec3 lo0;uniform vec3 lo1;uniform vec3 md0;uniform vec3 md1;uniform vec3 dtop;uniform vec3 glow;uniform vec3 cloud0;uniform vec3 cloud1;uniform float stars;uniform vec3 moon;uniform vec2 airMist;uniform float soft;'
   +'void main(){vec3 d=normalize(vP);float h=d.y;vec3 c=h>0.10?mix(mid,top,smoothstep(0.10,0.45,h)):mix(bot,mid,smoothstep(-0.05,0.10,h));'
   +'if(eve>.5){float s=max(dot(d,sun),0.);float az=dot(normalize(d.xz),normalize(sun.xz))*.5+.5;'
   +'c=mix(fog,mix(lo0,lo1,az*az),smoothstep(-.02,.06,h));c=mix(c,mix(md0,md1,az*az),smoothstep(.05,.27,h));c=mix(c,dtop,smoothstep(.2,.75,h));'
   +'if(airMist.y>.01){float b=(1.-az)*(1.-az)*airMist.y;'   /* opposite a low sun: the blue shadow of the Earth, and a rose band above it */
     +'c=mix(c,vec3(.40,.42,.60),b*(1.-smoothstep(.03,.11,h))*.55);c=mix(c,vec3(.93,.62,.66),b*smoothstep(.05,.14,h)*(1.-smoothstep(.16,.34,h))*.5);'
     +'c=mix(c,vec3(1.,.50,.20),airMist.y*pow(az,5.)*(1.-smoothstep(0.,.17,abs(h-.01)))*.42);}'   /* and the long orange line where it sets */
   +'c+=glow*pow(s,7.)*.42+glow*pow(s,60.)*.6;'
   +'if(stars>.01&&h>0.){vec3 g=d*150.;vec3 q=floor(g);float r=fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.5);vec3 f=fract(g)-.5;'
     +'c+=stars*step(.988,r)*smoothstep(.42,.05,length(f))*(.55+.45*sin(uT*2.+r*900.))*smoothstep(.02,.25,h)*vec3(.95,.96,1.);'
     +'float m=dot(d,moon);c+=stars*(vec3(1.,.98,.90)*smoothstep(.99935,.9996,m)+vec3(.30,.36,.55)*pow(max(m,0.),180.)*.6);}'
   +'vec2 u=d.xz/(max(h,0.)+.16);u=vec2(u.x*.8+u.y*.35,u.y*.8-u.x*.35)*vec2(.10,.26)+vec2(uT*.0012,0.);'
   +'float n=texture2D(cloud,u).r*.62+texture2D(cloud,u*2.9+.3).r*.38;float k=smoothstep(.44,.66,n)*smoothstep(.03,.17,h)*(1.-.6*soft);'
   +'vec3 cc=mix(cloud0,cloud1,.25+.75*az*az);cc+=glow*pow(s,10.)*.5;c=mix(c,cc,k*.8);'
   +'float up=smoothstep(-.03,.02,sun.y);c=mix(c,mix(vec3(1.,.78,.46),vec3(1.,.96,.84),smoothstep(.02,.22,sun.y)),smoothstep(mix(.9983,.9989,smoothstep(.02,.3,sun.y)),mix(.9987,.9993,smoothstep(.02,.3,sun.y)),s)*up);c+=vec3(1.,.8,.5)*pow(s,900.)*.6*up;}'
   +'c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/200.;gl_FragColor=vec4(c,1.0);}'});   /* a grain too fine to see, against stripes in the soft colours */
skyMat.uniforms.airMist=AIR.mist;
var sky=new THREE.Mesh(new THREE.SphereGeometry(850,20,14),skyMat);sky.renderOrder=10;sky.frustumCulled=false;scene.add(sky); /* drawn last: only where nothing covers it */
var hemi=new THREE.HemisphereLight(0xbfe0f2,0x6d7a52,0.95);scene.add(hemi);
var sun=new THREE.DirectionalLight(0xfff0d0,2.5);
sun.castShadow=true;var SHADOW=matchMedia('(pointer:coarse)').matches?52:74;   /* metres of soft shadow around you */
sun.shadow.mapSize.setScalar(SHADOW>60?2048:1024);sun.shadow.radius=SHADOW>60?2.4:1.6;
sun.shadow.camera.left=sun.shadow.camera.bottom=-SHADOW;sun.shadow.camera.right=sun.shadow.camera.top=SHADOW;
sun.shadow.camera.near=1;sun.shadow.camera.far=280;sun.shadow.bias=-0.0006;
scene.add(sun);scene.add(sun.target);
var fill=new THREE.DirectionalLight(0xa8c8e8,0.35);fill.position.set(-40,30,60);scene.add(fill);
function makeGlowTexture(){
  var cv=document.createElement('canvas');cv.width=cv.height=128;
  var ctx=cv.getContext('2d');
  var g=ctx.createRadialGradient(64,64,2,64,64,62);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.35,'rgba(255,255,255,.55)');
  g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(cv);
}
var glowTex=makeGlowTexture();
var sunSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffb36b,
  transparent:true,opacity:0.8,depthWrite:false,fog:false}));
sunSprite.scale.set(220,220,1);sunSprite.visible=false;scene.add(sunSprite);
var mistSprites=[],smokeSrc=null;
/* SUN_SKY / SUN_LIGHT live in the sunset scene kit below */
function applyTheme(ch){
  var sunset=ch.theme==='sunset';
  document.body.classList.toggle('sunset',sunset);document.body.classList.toggle('city',!!ch.city);
  houseMat=null;lampGlow=null;paintMats=[];
  sunSprite.visible=false; /* the sun is drawn in the sky itself */
  skyMat.uniforms.eve.value=0;
  if(!sunset){camera.near=0.1;camera.far=1500;camera.updateProjectionMatrix();sky.scale.setScalar(1);}
  if(sunset){
    setSunFor(ch);var U=skyMat.uniforms;U.eve.value=1;U.sun.value=SUN_SKY;U.dtop=DAY.top;U.stars=DAYN.stars;U.moon=DAYN.moon;
    ['fog','lo0','lo1','md0','md1','glow','cloud0','cloud1'].forEach(function(f){U[f]=DAY[f];});
    scene.fog.near=SKY.near;scene.fog.far=SKY.far;sun.shadow.bias=-0.0015;sun.shadow.normalBias=0.25;
  }else{
    skyMat.uniforms.top.value.setHex(0x3d7fb8,THREE.LinearSRGBColorSpace);
    skyMat.uniforms.mid.value.setHex(0x9fcbe4,THREE.LinearSRGBColorSpace);
    skyMat.uniforms.bot.value.setHex(0xf2ddba,THREE.LinearSRGBColorSpace);
    scene.fog.color.setHex(0xcfe3ea);scene.fog.near=90;scene.fog.far=400;
    hemi.color.setHex(0xbfe0f2);hemi.groundColor.setHex(0x6d7a52);hemi.intensity=0.95;
    sun.color.setHex(0xfff0d0);sun.intensity=2.5;sun.shadow.bias=-0.0006;sun.shadow.normalBias=0;
    fill.color.setHex(0xa8c8e8);fill.intensity=0.35;
    renderer.toneMappingExposure=1.12;
  }
}
/* matte light model: looks the same on wood, cloth and stone, and is much cheaper to draw */
function mat(color,rough,flat){return new THREE.MeshLambertMaterial({color:color,flatShading:!!flat});}
var FLAG_COLORS=[0x3a7bd5,0xf2f2f2,0xd64541,0x3f9e4d,0xf4c542];

/* ---------- route path from real coordinates ---------- */
var PATH=null; /* {samples:[{x,z,tx,tz,s,lat,lng}], L, stops(with s), ch, realKm} */
function buildPath(ch){
  if(ch.city)return cityPath(ch);
  var lat0=ch.stops[0].lat,lng0=ch.stops[0].lng;
  var pts=ch.stops.map(function(st){
    return new THREE.Vector3((st.lng-lng0)*98,0,-(st.lat-lat0)*111); /* km */
  });
  if(ch.theme==='flight'){ /* bow the flight path north, like the real route */
    var mid=pts[0].clone().add(pts[1]).multiplyScalar(0.5);mid.z-=16;
    pts=[pts[0],mid,pts[1]];
  }
  var curve=new THREE.CatmullRomCurve3(pts,false,'catmullrom',0.35);
  var raw=curve.getSpacedPoints(520);
  var rawLen=0,i;
  for(i=1;i<raw.length;i++)rawLen+=raw[i].distanceTo(raw[i-1]);
  var scale=ch.targetLen/rawLen;
  var samples=[],sAcc=0;
  for(i=0;i<raw.length;i++){
    var p=raw[i].clone().multiplyScalar(scale);
    if(i>0)sAcc+=p.distanceTo(samples[i-1].v);
    samples.push({v:p,s:sAcc,tx:0,tz:-1,lat:0,lng:0});
  }
  for(i=0;i<samples.length;i++){
    var a=samples[Math.max(0,i-2)].v,b=samples[Math.min(samples.length-1,i+2)].v;
    var dx=b.x-a.x,dz=b.z-a.z,m=Math.hypot(dx,dz)||1;
    samples[i].tx=dx/m;samples[i].tz=dz/m;
    samples[i].lat=lat0-(samples[i].v.z/scale)/111;
    samples[i].lng=lng0+(samples[i].v.x/scale)/98;
  }
  var stops=ch.stops.map(function(st,si){
    var px=(st.lng-lng0)*98*scale,pz=-(st.lat-lat0)*111*scale;
    var best=0,bd=1e18;
    for(var j=0;j<samples.length;j++){
      var d=(samples[j].v.x-px)*(samples[j].v.x-px)+(samples[j].v.z-pz)*(samples[j].v.z-pz);
      if(d<bd){bd=d;best=j;}
    }
    return {name:st.name,lat:st.lat,lng:st.lng,alt:st.alt,sub:st.sub,s:samples[best].s,idx:best};
  });
  for(i=1;i<stops.length;i++)if(stops[i].s<=stops[i-1].s+8)stops[i].s=stops[i-1].s+8;
  var realKm=0;
  for(i=1;i<ch.stops.length;i++)realKm+=havKm(ch.stops[i-1],ch.stops[i]);
  return {samples:samples,L:samples[samples.length-1].s,stops:stops,ch:ch,realKm:realKm,scale:scale};
}
function sampleAt(s){
  if(PATH.flat)return {x:0,z:-s,tx:0,tz:-1,lat:ZONE.lat+(s-CITY_S0)/110830,lng:ZONE.lng};
  var sm=PATH.samples;
  s=clamp(s,0,PATH.L);
  var lo=0,hi=sm.length-1;
  while(hi-lo>1){var mid=(lo+hi)>>1;if(sm[mid].s<=s)lo=mid;else hi=mid;}
  var a=sm[lo],b=sm[hi],t=(s-a.s)/Math.max(0.0001,b.s-a.s);
  return {x:lerp(a.v.x,b.v.x,t),z:lerp(a.v.z,b.v.z,t),
          tx:lerp(a.tx,b.tx,t),tz:lerp(a.tz,b.tz,t),
          lat:lerp(a.lat,b.lat,t),lng:lerp(a.lng,b.lng,t)};
}
function posAt(s,dx,out){ /* dx>0 = right of travel */
  var p=sampleAt(s),rx=-p.tz,rz=p.tx;
  out=out||{};
  out.x=p.x+rx*dx;out.z=p.z+rz*dx;out.tx=p.tx;out.tz=p.tz;out.rx=rx;out.rz=rz;
  out.lat=p.lat;out.lng=p.lng;
  return out;
}
function altAt(s){
  if(PATH.flat)return ZONE.base+(state.fly?state.fly.h:CITY?cityY(state.dx,s-CITY_S0):0);
  var st=PATH.stops;
  if(s<=st[0].s)return st[0].alt;
  for(var i=1;i<st.length;i++)if(s<=st[i].s)
    return lerp(st[i-1].alt,st[i].alt,(s-st[i-1].s)/(st[i].s-st[i-1].s));
  return st[st.length-1].alt;
}
function baseY(s){
  if(PATH.flat)return 0;
  var ch=PATH.ch;
  return (altAt(clamp(s,0,PATH.L))-ch.altBase)*ch.elevScale+Math.sin(s*0.016)*0.7;
}
/* ---- floors to stand on above the ground: decks, stairs, the rooms of the palace. Only on foot ----
   {x,y,h: middle and heading on the map, x0,x1,z0,z1: the rectangle in its own directions, a,b: height at z0 and at z1} */
function footY(){if(state.fly)return state.fly.h;return state.foot!==null&&state.foot!==undefined&&PATH.flat?state.foot:groundY(state.s,state.dx);}
function floorAt(F,x,y,top){ /* the highest floor here that you can step up to */
  var best=-1e9;for(var i=0;i<F.length;i++){var f=F[i],dx=x-f.x,dy=y-f.y;if(dx*dx+dy*dy>f.r2)continue;var c=Math.cos(f.h),s=Math.sin(f.h),lx=-c*dx+s*dy,lz=s*dx+c*dy;if(lx<f.x0||lx>f.x1||lz<f.z0||lz>f.z1)continue;
    var v=lerp(f.a,f.b,(lz-f.z0)/(f.z1-f.z0));if(v<=top&&v>best)best=v;}return best;
}
function addFloor(at,x0,x1,z0,z1,a,b){var F=CITY.floors=CITY.floors||[];F.push({x:at[0],y:at[1],h:at[2],x0:x0,x1:x1,z0:z0,z1:z1,a:a,b:b===undefined?a:b,r2:Math.pow(Math.max(Math.abs(x0),Math.abs(x1)),2)+Math.pow(Math.max(Math.abs(z0),Math.abs(z1)),2)+1});}
function floorSim(dt){
  var F=isCity()&&CITY.floors;if(!F||!F.length||state.mounted||state.veh||state.hopT>0){state.foot=null;state.indoor=null;return;}
  if(Math.hypot(state.s-(F.ls||0),state.dx-(F.lx||0))>5)state.foot=null;F.ls=state.s;F.lx=state.dx;
  var g=groundY(state.s,state.dx),was=state.foot===null||state.foot===undefined?g:state.foot,v=Math.max(g,floorAt(F,state.dx,state.s-CITY_S0,was+0.75));
  state.foot=v===g&&Math.abs(was-g)<0.02?null:v<was?Math.max(v,was-dt*7):Math.min(v,was+dt*5);palaceSim();
}
function groundY(s,dx){
  if(PATH.flat)return cityY(dx,s-CITY_S0)+0.07;
  var ch=PATH.ch,base=baseY(s),ad=Math.abs(dx),rise=0;
  if(ch.theme==='sunset')return base+sunsetRise(s,dx)-0.12;
  if(ch.theme==='city'||ch.theme==='flight'){
    rise=Math.pow(Math.max(0,ad-30),1.3)*(ch.theme==='flight'?0.05:0.028);
  }else if(dx>=0){
    rise=Math.pow(Math.max(0,dx-6),1.25)*0.16;
  }else{
    if(ad<20)rise=-smooth(5,18,ad)*5.2;
    else rise=-5.2+Math.pow(Math.max(0,ad-24),1.25)*0.2;
  }
  var rough=smooth(7,28,ad);
  var p=posAt(clamp(s,0,PATH.L),dx,_tmpPos);
  var noise=(Math.sin(p.x*0.16+p.z*0.11)+Math.sin(p.x*0.05-p.z*0.23+2)*1.6)*rough*0.85;
  return base+rise+noise-0.12;
}
var _tmpPos={};
/* ground height by world xz (builders + camera) via nearest sample */
function groundH(x,z){
  if(PATH.flat)return cityY(x,-z-CITY_S0);
  var sm=PATH.samples,best=0,bd=1e18;
  for(var j=0;j<sm.length;j+=2){
    var d=(sm[j].v.x-x)*(sm[j].v.x-x)+(sm[j].v.z-z)*(sm[j].v.z-z);
    if(d<bd){bd=d;best=j;}
  }
  var p=sm[best],rx=-p.tz,rz=p.tx;
  var dx=(x-p.v.x)*rx+(z-p.v.z)*rz;
  return groundY(p.s,dx);
}
function sdFromXZ(x,z){
  if(PATH.flat)return {s:-z,dx:x};
  var sm=PATH.samples,best=0,bd=1e18;
  for(var j=0;j<sm.length;j++){
    var d=(sm[j].v.x-x)*(sm[j].v.x-x)+(sm[j].v.z-z)*(sm[j].v.z-z);
    if(d<bd){bd=d;best=j;}
  }
  var p=sm[best];
  return {s:p.s,dx:(x-p.v.x)*(-p.tz)+(z-p.v.z)*(p.tx)};
}

/* ================= SUNSET SCENE KIT (step 1 rebuild) =================
   Real bearings: north is -Z, so the peaks below stand where they stand from
   Pokhara, and the road really turns west into the evening sun.
   Everything static is merged per chunk (bakeStatic) so the ride stays fast. */
var uTime={value:0};
var SUN_AZ=293*Math.PI/180;
function dirFrom(az,elDeg){var e=elDeg*Math.PI/180;
  return new THREE.Vector3(Math.sin(az)*Math.cos(e),Math.sin(e),-Math.cos(az)*Math.cos(e));}
var SUN_SKY=dirFrom(SUN_AZ,8.5),SUN_LIGHT=dirFrom(SUN_AZ,23);
function isSunset(){return !!PATH&&PATH.ch.theme==='sunset';}

/* ---------- small tileable noise ---------- */
var NOISE_N=128,noiseGrid=(function(){
  var r=mulberry32(77),a=new Float32Array(NOISE_N*NOISE_N);
  for(var i=0;i<a.length;i++)a[i]=r();return a;})();
function vnoise(x,y,per){
  per=per||NOISE_N;
  var xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi;
  fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  function g(a,b){a=((a%per)+per)%per;b=((b%per)+per)%per;return noiseGrid[b*NOISE_N+a];}
  return lerp(lerp(g(xi,yi),g(xi+1,yi),fx),lerp(g(xi,yi+1),g(xi+1,yi+1),fx),fy);
}
function fbm(x,y,oct){var s=0,a=0.5,n=0;for(var i=0;i<oct;i++){s+=a*vnoise(x,y);n+=a;a*=0.5;x=x*2+17.3;y=y*2+9.1;}return s/n;}
function ridged(x,y,oct){var s=0,a=0.5,n=0;for(var i=0;i<oct;i++){var v=1-Math.abs(vnoise(x,y)*2-1);s+=a*v*v;n+=a;a*=0.5;x=x*2+31.7;y=y*2+5.3;}return s/n;}
function noiseTexture(size,lo,hi,srgb,base){
  var cv=document.createElement('canvas');cv.width=cv.height=size;
  var ctx=cv.getContext('2d'),im=ctx.createImageData(size,size);
  for(var y=0;y<size;y++)for(var x=0;x<size;x++){
    var v=0,a=0.5,n=0,p=base||4;
    for(var o=0;o<5;o++){v+=a*vnoise(x/size*p,y/size*p,p);n+=a;a*=0.55;p*=2;}
    var c=lerp(lo,hi,v/n),i=(y*size+x)*4;
    im.data[i]=im.data[i+1]=im.data[i+2]=c;im.data[i+3]=255;
  }
  ctx.putImageData(im,0,0);
  var t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;
  return t;
}
var cloudNoise=noiseTexture(256,0,255,false,4);
skyMat.uniforms.cloud.value=cloudNoise;

/* ---------- merging: many small meshes become one draw call ---------- */
function bakeable(o){
  var m=o.material;
  return o.isMesh&&!o.isInstancedMesh&&!o.userData.keep&&!Array.isArray(m)&&!m.map&&!m.transparent&&!m.vertexColors
    &&m.side===THREE.FrontSide&&(m.isMeshStandardMaterial||m.isMeshLambertMaterial);
}
var _bv=new THREE.Vector3(),_bn=new THREE.Matrix3(),_ba=new THREE.Vector3(),_bb=new THREE.Vector3();
function bakeGeo(list){ /* [{geo,mat,color,flat}] -> one BufferGeometry */
  var total=0;
  list.forEach(function(e){total+=e.geo.index?e.geo.index.count:e.geo.attributes.position.count;});
  var P=new Float32Array(total*3),N=new Float32Array(total*3),C=new Float32Array(total*3),k=0;
  list.forEach(function(e){
    var pa=e.geo.attributes.position,na=e.geo.attributes.normal,ix=e.geo.index,n=ix?ix.count:pa.count;
    _bn.getNormalMatrix(e.mat);
    for(var i=0;i<n;i++){
      var v=ix?ix.getX(i):i,j=(k+i)*3;
      _bv.fromBufferAttribute(pa,v).applyMatrix4(e.mat);
      P[j]=_bv.x;P[j+1]=_bv.y;P[j+2]=_bv.z;
      _bv.fromBufferAttribute(na,v).applyMatrix3(_bn).normalize();
      N[j]=_bv.x;N[j+1]=_bv.y;N[j+2]=_bv.z;
      C[j]=e.color.r;C[j+1]=e.color.g;C[j+2]=e.color.b;
    }
    if(e.flat)for(i=0;i<n;i+=3){
      j=(k+i)*3;
      _ba.set(P[j+3]-P[j],P[j+4]-P[j+1],P[j+5]-P[j+2]);
      _bb.set(P[j+6]-P[j],P[j+7]-P[j+1],P[j+8]-P[j+2]);
      _ba.cross(_bb).normalize();
      for(var q=0;q<3;q++){N[j+q*3]=_ba.x;N[j+q*3+1]=_ba.y;N[j+q*3+2]=_ba.z;}
    }
    k+=n;
  });
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(P,3));
  g.setAttribute('normal',new THREE.BufferAttribute(N,3));
  g.setAttribute('color',new THREE.BufferAttribute(C,3));
  return g;
}
function bakeList(meshes,rootInv,oneBucket){
  var b={cast:[],plain:[],glow:[]};
  meshes.forEach(function(o){
    var m=o.material,glow=m.emissive&&m.emissive.getHex()!==0;
    var e={geo:o.geometry,mat:new THREE.Matrix4().multiplyMatrices(rootInv,o.matrixWorld),color:m.color,flat:m.flatShading};
    b[glow?'glow':(o.castShadow||oneBucket?'cast':'plain')].push(e);
  });
  var out=[];
  ['cast','plain','glow'].forEach(function(key){
    if(!b[key].length)return;
    var mm=new THREE.Mesh(bakeGeo(b[key]),new THREE.MeshLambertMaterial(key==='glow'
      ?{vertexColors:true,emissive:0xffa63d,emissiveIntensity:1.1}:{vertexColors:true}));
    mm.castShadow=key==='cast';mm.receiveShadow=true;out.push(mm);
  });
  meshes.forEach(function(o){o.parent.remove(o);o.geometry.dispose();});
  return out;
}
function bakeStatic(){
  world.updateMatrixWorld(true);
  var dyn=new Set();
  collectibles.forEach(function(c){dyn.add(c.mesh);});
  obstacles.forEach(function(o){dyn.add(o.mesh);});
  wanderingYaks.forEach(function(y){dyn.add(y.g);});
  villagers.forEach(function(v){dyn.add(v.g);});
  prayerWheels.forEach(function(w){dyn.add(w);});
  var id=new THREE.Matrix4();
  chunks.forEach(function(ch){
    var list=[];
    (function walk(o){
      if(dyn.has(o))return;
      if(bakeable(o))list.push(o);
      o.children.forEach(walk);
    })(ch);
    if(list.length)bakeList(list,id).forEach(function(m){ch.add(m);});
  });
  wanderingYaks.forEach(function(y){bakeJoints(y.g,[y.g.userData.head]);});
  obstacles.forEach(function(o){if(o.type==='yak')bakeJoints(o.mesh,[o.mesh.userData.head]);});
  villagers.forEach(function(v){bakeJoints(v.g,v.armL?[v.armR,v.armL].concat(v.legs):[v.armR]);});
}
/* animated figures: one mesh per moving joint instead of dozens */
function bakeJoints(root,joints){
  root.updateMatrixWorld(true);
  var set=new Set(joints),all=[root].concat(joints),work=[];
  all.forEach(function(J){
    var list=[];
    (function walk(o,top){
      if(!top&&set.has(o))return;
      if(bakeable(o))list.push(o);
      o.children.forEach(function(c){walk(c,false);});
    })(J,true);
    if(list.length)work.push([J,list]);
  });
  work.forEach(function(w){
    var inv=new THREE.Matrix4().copy(w[0].matrixWorld).invert();
    bakeList(w[1],inv,true).forEach(function(m){w[0].add(m);});
  });
}
function partGeo(parts){ /* [geometry,color,x,y,z,sx,sy,sz,flat,rx,rz] */
  return bakeGeo(parts.map(function(a){
    var o=new THREE.Object3D();o.position.set(a[2],a[3],a[4]);o.scale.set(a[5],a[6],a[7]);
    o.rotation.set(a[9]||0,0,a[10]||0);o.updateMatrix();
    return {geo:a[0],color:new THREE.Color(a[1]),mat:o.matrix.clone(),flat:!!a[8]};
  }));
}

/* ---------- shape of the valley ---------- */
var TERR_W=5,TERR_N=12,TERR_0=10;
function terrWob(s){return 1.7*Math.sin(s*0.05)+1.1*Math.sin(s*0.13+2);}
function terrU(s,dx){return dx-terrWob(s)*smooth(9,18,dx);}
function terrDx(s,u){var dx=u;for(var i=0;i<5;i++)dx=u+terrWob(s)*smooth(9,18,dx);return dx;}
function terrStep(k){return k*0.72+k*k*0.03;}
function sunsetRise(s,dx){
  var ad=Math.abs(dx);
  if(dx>=0){
    var u=terrU(s,dx);
    if(u<TERR_0)return 0;
    var f=(u-TERR_0)/TERR_W,k=Math.floor(f);
    if(k>=TERR_N)return terrStep(TERR_N)+Math.pow(u-TERR_0-TERR_W*TERR_N,1.15)*0.07
      +(fbm(s*0.03,u*0.05,2)-0.5)*5*smooth(70,95,u);
    return lerp(terrStep(k),terrStep(k+1),smooth(0,0.14,f-k));
  }
  var y=-smooth(5.6,10.5,ad)*6.1;
  if(ad>21.5)y+=Math.min(4.6,(ad-21.5)*0.75)+Math.pow(Math.max(0,ad-28),1.12)*0.09
    +(fbm(s*0.035,ad*0.05,2)-0.5)*4*smooth(28,55,ad);
  return y;
}
var grainTex=null;
function buildSunsetTerrain(){
  if(!grainTex)grainTex=noiseTexture(256,150,300,true,8);
  var us=[-125,-98,-74,-56,-42,-33,-27.6,-24.5,-21.5,-16,-10.5,-9,-7.5,-5.6,0,5.6,8,TERR_0],k;
  for(k=0;k<TERR_N;k++){us.push(TERR_0+k*TERR_W+0.7);us.push(TERR_0+(k+1)*TERR_W);}
  us.push(78,92,108,130);
  var step=4,sMin=-120,sMax=PATH.L+280,rows=Math.ceil((sMax-sMin)/step)+1;
  var pt=[],p={},r,c;
  for(r=0;r<rows;r++){
    var s=sMin+r*step,sc=clamp(s,0,PATH.L),ex=s-sc;
    for(c=0;c<us.length;c++){
      var dx=us[c]>0?terrDx(sc,us[c]):us[c];
      posAt(sc,dx,p);
      pt.push([p.x+p.tx*ex,groundY(sc,dx),p.z+p.tz*ex]);
    }
  }
  var fields=[0xd8ab4c,0xc79a3c,0xb9a548,0x86983f,0x6d9142,0xb08c50,0xdcb65e].map(function(h){return new THREE.Color(h);});
  var bank=new THREE.Color(0x86974a),soil=new THREE.Color(0xa08455),verge=new THREE.Color(0x8b8a46),
    grass=new THREE.Color(0x6f8a42),wood=new THREE.Color(0x4a6a3e),sand=new THREE.Color(0xa8967a),bed=new THREE.Color(0x6d6a5c);
  var n=(rows-1)*(us.length-1)*6,P=new Float32Array(n*3),C=new Float32Array(n*3),UV=new Float32Array(n*2),i=0,col=new THREE.Color();
  var W=us.length;
  for(r=0;r<rows-1;r++)for(c=0;c<W-1;c++){
    var um=(us[c]+us[c+1])/2,ss=sMin+r*step;
    if(um>TERR_0&&um<TERR_0+TERR_W*TERR_N){
      k=Math.floor((um-TERR_0)/TERR_W);
      var riser=us[c+1]-us[c]<1;
      if(riser)col.copy(bank).lerp(soil,vnoise(ss*0.11,k*3.3)*0.8);
      else col.copy(fields[Math.floor(noiseGrid[(Math.floor(ss/(20+7*(k%3))+k*5+40)*31+k*57)&16383]*fields.length)]);
    }else if(um>0)col.copy(um<TERR_0?verge:grass).lerp(um<TERR_0?soil:wood,um<TERR_0?0.25:smooth(70,110,um)*0.8);
    else if(um>-9)col.copy(verge).lerp(soil,0.35);
    else if(um>-10.5)col.copy(sand);
    else if(um>-21.5)col.copy(bed);
    else if(um>-27.6)col.copy(sand).lerp(grass,um<-24.5?0.7:0.1);
    else col.copy(grass).lerp(wood,0.25+0.6*fbm(ss*0.04,um*0.06,2));
    col.multiplyScalar(0.93+0.14*noiseGrid[(r*131+c*17)&16383]);
    var a=r*W+c,q=[a,a+1,a+W,a+1,a+W+1,a+W];
    for(var j=0;j<6;j++,i++){
      var v=pt[q[j]];
      P[i*3]=v[0];P[i*3+1]=v[1];P[i*3+2]=v[2];
      C[i*3]=col.r;C[i*3+1]=col.g;C[i*3+2]=col.b;
      UV[i*2]=v[0]/7;UV[i*2+1]=v[2]/7;
    }
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(P,3));
  g.setAttribute('color',new THREE.BufferAttribute(C,3));
  g.setAttribute('uv',new THREE.BufferAttribute(UV,2));
  g.computeVertexNormals();
  var m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map:grainTex}));
  m.receiveShadow=true;world.add(m);
}

/* ---------- the road: one painted texture, no smeared vertex colours ---------- */
function roadTexture(lane){ /* 36 m of road before it repeats, so patches do not look stamped */
  var W=512,H=2048,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  var x=cv.getContext('2d'),r=mulberry32(9),i,k;
  var U=function(m){return (m+5.7)/11.4*W;},M=W/11.4,V=H/36;      /* pixels per metre across / along */
  function blob(cx,cy,rx,ry,col){x.fillStyle=col;x.beginPath();
    for(var a=0;a<14;a++){var q=0.72+r()*0.4,an=a/14*6.2832;x.lineTo(cx+Math.cos(an)*rx*q,cy+Math.sin(an)*ry*q);}x.closePath();x.fill();}
  x.fillStyle='#8d7a5c';x.fillRect(0,0,W,H);                    /* dusty shoulder */
  for(i=0;i<9000;i++){x.fillStyle=r()<0.5?'rgba(60,48,34,.35)':'rgba(214,196,160,.35)';
    var e=r()<0.5?r()*U(-4.4):W-r()*U(-4.4);x.fillRect(e,r()*H,1+r()*4,1+r()*4);}
  x.fillStyle=lane?'#716e69':'#6d6a65';   /* black top, bleached by the sun */x.fillRect(U(-4.7),0,9.4*M,H);
  for(i=0;i<52000;i++){var g=76+r()*74|0;x.fillStyle='rgba('+(g+3)+','+g+','+(g-4)+',.40)';
    x.fillRect(U(-4.7)+r()*9.4*M,r()*H,1+r()*2,1+r()*2);}
  [-2.5,2.5].forEach(function(m){                                /* worn wheel tracks */
    var gr=x.createLinearGradient(U(m-1.3),0,U(m+1.3),0);
    gr.addColorStop(0,'rgba(30,30,34,0)');gr.addColorStop(.5,'rgba(34,32,31,.26)');gr.addColorStop(1,'rgba(30,30,34,0)');
    x.fillStyle=gr;x.fillRect(U(m-1.3),0,2.6*M,H);});
  if(!lane){x.fillStyle='rgba(232,226,210,.50)';
  x.fillRect(U(-4.32),0,0.14*M,H);x.fillRect(U(4.18),0,0.14*M,H);
  x.fillStyle='rgba(236,231,216,.62)';for(k=0;k<4;k++)x.fillRect(U(-0.085),(k+0.2)*H/4,0.17*M,H/4*0.38);}
  else for(i=0;i<70;i++)blob(r()<0.5?U(-4.9+r()*0.7):U(4.9-r()*0.7),r()*H,(0.3+r()*0.6)*M,(0.4+r()*1.1)*V,'rgba(141,122,92,.95)'); /* edges eaten away */
  [[-2.6,4,1.5,2.4],[1.9,10.5,1.1,1.5],[-1.0,17,1.5,1.2],[3.0,22,1.0,3.0],[-3.1,27,0.9,1.4],[0.9,32.5,1.7,1.1]].forEach(function(q){
    x.fillStyle='rgba(38,37,38,.26)';                            /* tar repairs, laid over the paint */
    x.beginPath();var w=q[2]*M,h=q[3]*V,cx=U(q[0]),cy=q[1]*V;
    x.moveTo(cx-w*(.9+r()*.1),cy-h*(.9+r()*.1));x.lineTo(cx+w*(.85+r()*.15),cy-h*(.85+r()*.15));
    x.lineTo(cx+w*(.9+r()*.1),cy+h*(.85+r()*.15));x.lineTo(cx-w*(.85+r()*.15),cy+h*(.9+r()*.1));x.closePath();x.fill();
    x.strokeStyle='rgba(20,19,19,.28)';x.lineWidth=2;x.stroke();});
  [0,1].forEach(function(side){var w=2.2*M,X=side?U(4.7)-w:U(-4.7),dg=x.createLinearGradient(side?X+w:X,0,side?X:X+w,0);dg.addColorStop(0,'rgba(168,148,116,.85)');dg.addColorStop(.3,'rgba(160,142,112,.38)');dg.addColorStop(1,'rgba(150,134,108,0)');x.fillStyle=dg;x.fillRect(X,0,w,H);});   /* dust blown in from the sides */
  [[-3.7,13,.45,.8],[2.3,16,.4,.55],[3.9,8,.35,.8],[-1.9,22.5,.4,.5],[-4.2,34,.4,1.0],[4.1,29,.4,.9]].forEach(function(q){
    blob(U(q[0]),q[1]*V,q[2]*M*1.35,q[3]*V*1.3,'rgba(44,42,42,.8)'); /* broken surface showing the dirt */
    blob(U(q[0]),q[1]*V,q[2]*M,q[3]*V,'rgba(84,71,55,.95)');});
  x.strokeStyle='rgba(20,20,22,.42)';x.lineWidth=1.2;
  for(i=0;i<16;i++){var px=U(-4+r()*8),py=r()*H;x.beginPath();x.moveTo(px,py);
    for(k=0;k<7;k++){px+=(r()-.5)*34;py+=8+r()*26;x.lineTo(px,py);}x.stroke();}
  x.fillStyle='rgba(56,56,60,.6)';
  for(i=0;i<1000;i++){var c=[-4.32,-0.1,4.18][i%3];x.fillRect(U(c)+r()*8,r()*H,1+r()*3,1+r()*3);}
  for(i=0;i<950;i++){x.fillStyle='rgba(141,122,92,.6)';x.fillRect((i%2?U(4.62):U(-4.72))+r()*5,r()*H,2+r()*5,2+r()*7);}
  var t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  return t;
}
function buildSunsetRoad(){
  var offs=[-5.7,-4.7,0,4.7,5.7],hs=[-0.13,0.05,0.09,0.05,-0.13],pos=[],uv=[],idx=[],p={};
  var step=2.5,sMin=-110,rows=Math.ceil((PATH.L+270-sMin)/step)+1,W=offs.length,r,c;
  for(r=0;r<rows;r++){
    var s=sMin+r*step,sc=clamp(s,0,PATH.L),ex=s-sc;
    for(c=0;c<W;c++){
      posAt(sc,offs[c],p);
      pos.push(p.x+p.tx*ex,baseY(sc)+hs[c],p.z+p.tz*ex);
      uv.push((offs[c]+5.7)/11.4,s/36);
      if(r<rows-1&&c<W-1){var a=r*W+c;idx.push(a,a+1,a+W,a+1,a+W+1,a+W);}
    }
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  var m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:roadTexture()}));
  m.receiveShadow=true;world.add(m);
}

/* ---------- river that mirrors the evening sky ---------- */
function riverMaterial(edge){ /* edge: the bank shows through the shallow sides */
  return new THREE.ShaderMaterial({transparent:!!edge,uniforms:{uT:uTime,noise:{value:cloudNoise},sun:{value:SUN_SKY},fogC:DAY.fog,deep:DAY.water,wLo:DAY.wLo,wHi:DAY.wHi,sunC:DAY.sunC,moon:DAYN.moon,stars:DAYN.stars},
    vertexShader:'varying vec2 vU;varying vec3 vW;varying float vE;void main(){vE=normal.x;vU=uv;vW=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0);}',
    fragmentShader:'uniform float uT;uniform sampler2D noise;uniform vec3 sun;uniform vec3 fogC;uniform vec3 deep;uniform vec3 wLo;uniform vec3 wHi;uniform vec3 sunC;uniform vec3 moon;uniform float stars;varying vec2 vU;varying vec3 vW;varying float vE;void main(){'
      +'vec2 u=vU*vec2(.5,.35);float a=texture2D(noise,u+vec2(uT*.01,uT*-.09)).r;float b=texture2D(noise,u*2.3+vec2(-uT*.015,uT*-.13)).r;'
      +'float nr=1.-smoothstep(10.,60.,distance(vW,cameraPosition));vec2 rp=vec2(0.);if(nr>0.)rp=(vec2(texture2D(noise,vU*vec2(2.6,1.7)+vec2(uT*.03,-uT*.42)).r,texture2D(noise,vU*vec2(3.7,2.3)+vec2(-uT*.05,-uT*.55)).r)-.5)*nr;a+=rp.x*.5;b+=rp.y*.5;'
      +'vec3 N=normalize(vec3((a-.5)*.5,1.0,(b-.5)*.5));vec3 V=normalize(vW-cameraPosition);vec3 R=reflect(V,N);'
      +'float f=pow(1.0-max(dot(-V,N),0.0),2.0);'
      +'vec3 skyc=mix(wLo,wHi,smoothstep(.02,.5,R.y));'
      +'vec3 c=mix(deep,skyc,.3+.65*f);c+=sunC*(pow(max(dot(normalize(R),sun),0.),40.)*.9*smoothstep(-.03,.03,sun.y)+stars*pow(max(dot(normalize(R),moon),0.),60.)*.6);'
      +'c=mix(c,mix(wLo,vec3(1.),.5),smoothstep(.66,.8,a*.6+b*.5)*.5);'
      +'float d=distance(vW,cameraPosition);gl_FragColor=vec4('+(SKY.near<0?'mix(c,fogC,1.-exp(-d/9000.))':'mix(c,fogC,smoothstep('+SKY.near+'.,'+SKY.far+'.,d))')+','+(edge?'1.-smoothstep(.62,1.,abs(vE)+(a-.5)*.3)*.92':'1.0')+');}'});
}
function buildSunsetRiver(){
  riverMat=null;
  var pos=[],uv=[],idx=[],p={},s0=-110,step=6,rows=Math.ceil((PATH.L+270-s0)/step)+1;
  for(var r=0;r<rows;r++){
    var s=s0+r*step,sc=clamp(s,0,PATH.L),ex=s-sc;
    [-23.5,-8.6].forEach(function(dx,c){posAt(sc,dx,p);
      pos.push(p.x+p.tx*ex,baseY(sc)-5.0,p.z+p.tz*ex);uv.push(c*2,s/9);});
    if(r<rows-1){var a=r*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  world.add(new THREE.Mesh(g,riverMaterial()));
}

/* ---------- the Annapurna range, as it really stands around Lakeside ----------
   tools/panorama.py looked at the real land in every direction and wrote down, for each point of
   the picture, which way the ground faces and how far away it is. Here the light falls on it. */
var rangeMesh=null,rangeTex=null;
function buildRange(){
  if(!rangeTex){rangeTex={};['peaks','hills'].forEach(function(k){
    var im=new Image(),t=rangeTex[k]=new THREE.Texture(im);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;im.onload=function(){t.needsUpdate=true;SOFT.zone=null;};im.src=MAPS.peaks[k];});}
  rangeMesh=new THREE.Group();
  [['peaks',-50,50,21.5],['hills',50,310,21.5]].forEach(function(q){
    var n=Math.ceil((q[2]-q[1])/2.5),pos=[],uv=[],idx=[],i;
    for(i=0;i<=n;i++){var az=lerp(q[1],q[2],i/n)*Math.PI/180;
      [-0.35,0.42].forEach(function(y){pos.push(Math.sin(az),y,-Math.cos(az));uv.push(i/n,0);});if(i<n){var a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    var m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,
      uniforms:{map:{value:rangeTex[q[0]]},fogC:DAY.fog,airSun:AIR.sun,airGlow:AIR.glow,airMist:AIR.mist,lit:DAY.snowLit,mid:DAY.snowMid,sh:DAY.snowSh,rs:DAYN.rs,line:DAYN.line,close:{value:isTown()?1:0}},
      /* always behind everything else, however far the land goes */
      vertexShader:'varying vec3 vP;varying float vU;void main(){vU=uv.x;vP=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*500.,1.);gl_Position=vec4(p.xy,p.w*.99999,p.w);}',
      fragmentShader:'uniform sampler2D map;uniform vec3 fogC;uniform vec3 lit;uniform vec3 mid;uniform vec3 sh;uniform vec3 rs;uniform float line;uniform float close;varying vec3 vP;varying float vU;'+AIRLIGHT+HAZE+'void main(){'
        +'float el=atan(vP.y,length(vP.xz))*57.29578,v=(el+1.6)/15.0;vec4 t=texture2D(map,vec2(vU,clamp(v,.002,.998)));if(v>=1.||t.a<.02)discard;'
        +'float low=smoothstep(-.6,-2.6,el);vec3 N=vec3(t.r*2.-1.,0.,t.g*2.-1.);N.y=sqrt(max(0.,1.-dot(N.xz,N.xz)));N=normalize(mix(N,vec3(0.,1.,0.),low));'
        +'float d=4500.*pow(19.5556,t.b),h=805.+tan(max(el,-1.)*.0174533)*d+d*d/14.6e6;'
        +'float ly=line*9200.-900.;float up=smoothstep(ly-350.,ly+650.,h);'                 /* at dawn the sun touches the summits first */
        +'float l=clamp(dot(N,rs)*1.65+.12,0.,1.)*up;'
        +'float snow=smoothstep(4050.,4900.,h+N.x*260.)*smoothstep(.24,.42,N.y+(h-5500.)*.00006);'
        +'vec3 sc=mix(mix(sh,mid,smoothstep(0.,.42,l)),lit,smoothstep(.30,.85,l));'
        +'vec3 rock=mix(sh*vec3(.62,.60,.62),lit*vec3(.66,.58,.54),l),wood=mix(sh*vec3(.30,.42,.34),lit*vec3(.36,.47,.27),l*.9+.05);'
        +'vec3 c=mix(mix(wood,rock,smoothstep(3300.,4100.,h)),sc,snow);'
        +'float o=pow(d/9000.,1.1)*exp(-max(h-800.,0.)/1250.)*mix(2.2,1.,close);'                /* the air is thick in the valleys and clear up high */
        +'c=haze(c,airlight(fogC,normalize(vP)),o*(1.+airMist.x*.55*exp(-max(h-800.,0.)/900.))+low*1.4);gl_FragColor=vec4(c,t.a);}'}));
    m.frustumCulled=false;m.renderOrder=1;rangeMesh.add(mirrored(m));});
  world.add(rangeMesh);
}

/* ---------- wind: all of it is done on the graphics card ----------
   Gusts travel over the land like waves, so a gust reaches one tree after the other.
   wind(place) gives x and z: the push now, y: how strong the gust is there. It blows towards +x. */
var WIND='uniform float uT;uniform float uG;\nvec3 wind(vec3 o){float g=.5+.5*sin(dot(o.xz,vec2(.05,.03))-uT*.95);float s=.3+.75*g*g+uG;return vec3(s*(.6+.4*sin(uT*1.9+o.x*.23+o.z*.19)),s,s*.35*sin(uT*1.4+o.x*.31+o.z*.11));}\n';
var SWAY={
  tree:'float b=max(0.,position.y-.8)*.2;b*=b;vec3 w=wind(io),off=vec3(w.x,0.,w.z)*b*.17+vec3(sin(uT*5.3+position.y*3.+io.x),sin(uT*4.7+position.x*4.+io.z),sin(uT*6.1+position.z*4.))*b*.018*w.y;',
  grass:'float b=max(0.,position.y);vec3 w=wind(io),off=vec3(w.x+.25*w.y*sin(uT*4.3+io.x*3.+io.z*2.),0.,w.z+.2*w.y*sin(uT*3.7+io.x*2.))*b*.42;vec2 aw=io.xz-uP;float al=length(aw);off+=vec3(aw.x,-.5*al,aw.y)/max(al,.05)*b*.8*(1.-smoothstep(.4,1.5,al));',   /* and it bends away from your feet */
  mast:'float b=step(.13,position.x)*(position.x-.1);vec3 w=wind(io),off=vec3(-.12*b*w.y,.05*sin(uT*3.1+position.y)*b,sin(uT*7.-position.x*8.+position.y*2.1+io.x)*(.16+.22*w.y)+sin(uT*2.3+position.y*.8+io.z)*.3)*vec3(1.,1.,b*1.3);'
};
function swayIn(sh,kind,more){
  sh.uniforms.uT=uTime;sh.uniforms.uG=gust;sh.uniforms.uP=tileU;
  sh.vertexShader='uniform vec2 uP;\n'+WIND+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{vec3 io=instanceMatrix[3].xyz;mat3 im=mat3(instanceMatrix);'+SWAY[kind]
    +'transformed+=(off*im)/max(vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])),vec3(1e-6));'+(more||'')+'}\n#endif');   /* off is in world directions: turned back into the plant's own */
}
function sway(m,kind,more){m.onBeforeCompile=function(sh){swayIn(sh,kind,more);};m.customProgramCacheKey=function(){return 'sway'+kind+(more||'');};return m;}

/* ---------- prayer flags: one draw call, wind done on the graphics card ---------- */
var flagDefs=[];
function flagCloth(){
  var cv=document.createElement('canvas');cv.width=96;cv.height=72;var x=cv.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,96,72);x.fillStyle='rgba(30,24,30,.36)';
  for(var i=0;i<7;i++){x.fillRect(8,8+i*8.6,(i>1&&i<5)?20:80,2.4);if(i>1&&i<5)x.fillRect(68,8+i*8.6,20,2.4);}
  x.fillRect(38,28,20,12);x.fillRect(34,24,6,10);x.fillRect(40,40,3,8);x.fillRect(53,40,3,8); /* wind horse */
  var t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function addFlag(x,y,z,ry,ci){flagDefs.push([x,y,z,ry,ci]);}
function flagMaterial(){
  var m=new THREE.MeshBasicMaterial({map:flagCloth(),side:THREE.DoubleSide});
  m.onBeforeCompile=function(sh){
    sh.uniforms.uT=uTime;sh.uniforms.uG=gust;
    sh.vertexShader=WIND+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfloat wg=wind(instanceMatrix[3].xyz).y,fw=1.0-uv.y;float fp=instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*1.3;'
      +'transformed.z+=fw*((.06+.13*wg)*sin(uT*5.2+fp+uv.x*3.0)+(.02+.05*wg)*sin(uT*8.3-uv.y*5.+uv.x*6.+fp)+.12*wg+.13*sin(uT*1.1+fp*.2)+.1+.22*uG)+uG*fw*(.1*sin(uT*9.1+fp*2.+uv.x*4.5)+.05*sin(uT*14.3+fp*3.+uv.y*5.));transformed.y+=fw*fw*(.07+.16*uG);');
  };
  return m;
}
function buildFlags(){
  if(!flagDefs.length)return;
  var m=flagMaterial();
  var im=new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62,0.5,3,2),m,flagDefs.length),d=new THREE.Object3D(),c=new THREE.Color();
  flagDefs.forEach(function(f,i){d.position.set(f[0],f[1],f[2]);d.rotation.set(0,f[3],0);d.updateMatrix();
    im.setMatrixAt(i,d.matrix);im.setColorAt(i,c.setHex(FLAG_COLORS[f[4]%5]));});
  world.add(im);
}

/* ---------- Pokhara plants: broadleaf trees, banana, bamboo, pines higher up ---------- */
function plant(geo,spots,scLo,scHi,tints,shadow,sink,far,air){ /* air: 'tree' or 'grass' moves in the wind */
  /* grouped by stretch of road, so only the plants near you are drawn */
  var SEG=110,seg={},d=new THREE.Object3D(),c=new THREE.Color(),p={};
  spots.forEach(function(sp){var k=isCity()?Math.floor(sp[0]/90)+','+Math.floor((sp[1]+4000)/90):Math.max(0,Math.floor(sp[0]/SEG));(seg[k]=seg[k]||[]).push(sp);});
  var m=new THREE.MeshLambertMaterial({vertexColors:true});if(air)sway(m,air);
  Object.keys(seg).forEach(function(k){
    var im=new THREE.InstancedMesh(geo,m,seg[k].length);
    seg[k].forEach(function(sp,i){
      var sc=rand(scLo,scHi);posAt(sp[0],sp[1],p);
      d.position.set(p.x,groundY(sp[0],sp[1])-(sink||0)*sc,p.z);
      d.rotation.set(0,rng()*6.28,0);d.scale.set(sc,sc*rand(0.88,1.14),sc);d.updateMatrix();
      im.setMatrixAt(i,d.matrix);im.setColorAt(i,c.setHex(tints[Math.floor(rng()*tints.length)]).multiplyScalar(rand(0.85,1.12)));
    });
    im.castShadow=!!shadow;im.receiveShadow=true;im.computeBoundingSphere();world.add(im);
    var cq=String(k).split(',');
    plantSegs.push({m:im,s:isCity()?(+cq[0]+0.5)*90:(+k+0.5)*SEG,x:isCity()?(+cq[1]+0.5)*90-4000:0,far:far||360,shadow:!!shadow});
  });
}
var plantSegs=[];
function cullPlants(ps){plantSegs.forEach(function(q){var d=Math.abs(q.s-ps)-55;q.m.visible=d<q.far;q.m.castShadow=q.shadow&&d<70;});}
function broadleafGeo(){
  var ico=new THREE.IcosahedronGeometry(1,1),tr=new THREE.CylinderGeometry(0.13,0.24,2.2,6);
  return partGeo([[tr,0x5d4632,0,1,0,1,1,1],[ico,0x55783a,0,3.1,0,1.55,1.2,1.5,1],[ico,0x638845,0.95,2.6,0.35,1,0.85,1,1],
    [ico,0x4b6c35,-0.9,2.7,-0.4,1.1,0.9,1.05,1],[ico,0x6f9449,0.1,4.0,0.1,0.95,0.75,0.95,1]]);
}
function bananaGeo(){
  var P=[],tr=new THREE.CylinderGeometry(0.12,0.17,1.8,6);
  P.push([tr,0x8a9250,0,0.9,0,1,1,1]);
  var g=bakeGeo(P.map(function(a){var o=new THREE.Object3D();o.position.y=0.9;o.updateMatrix();return {geo:tr,color:new THREE.Color(0x8a9250),mat:o.matrix};}));
  var pos=Array.from(g.attributes.position.array),nor=Array.from(g.attributes.normal.array),col=Array.from(g.attributes.color.array);
  var c1=new THREE.Color(0x7fae45),c2=new THREE.Color(0x5e9038);
  for(var i=0;i<8;i++){
    var a=i/8*6.28+(i%2)*0.3,ca=Math.cos(a),sa=Math.sin(a),pr=null,L=1.9+(i%3)*0.3,c=i%2?c1:c2;
    for(var k=0;k<=4;k++){
      var t=k/4,rr=t*L*0.85,y=1.75+Math.sin(t*2.5)*0.95-t*t*0.6,w=0.36*Math.sin(Math.min(1,t*1.15+0.12)*3.0)+0.02;
      var q=[[rr*ca-w*sa,y,rr*sa+w*ca],[rr*ca+w*sa,y,rr*sa-w*ca]];
      if(pr)[[pr[0],pr[1],q[0]],[pr[1],q[1],q[0]],[pr[0],q[0],pr[1]],[pr[1],q[0],q[1]]].forEach(function(tri){
        tri.forEach(function(v){pos.push(v[0],v[1],v[2]);nor.push(ca*0.3,0.9,sa*0.3);col.push(c.r,c.g,c.b);});});
      pr=q;
    }
  }
  var o=new THREE.BufferGeometry();
  o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  o.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return o;
}
function pineGeo(){ /* a chir pine: a tall bare trunk, open tufts on top */
  var tr=new THREE.CylinderGeometry(0.09,0.22,6.2,6),c=new THREE.ConeGeometry(1,1,7);
  return partGeo([[tr,0x6b4a34,0,3,0,1,1,1],[c,0x3f6338,0.1,3.6,0,1.75,1.5,1.7,1],[c,0x4a7040,-0.12,4.7,0.1,1.5,1.5,1.45,1],[c,0x3f6338,0.08,5.8,-0.05,1.15,1.5,1.15,1],[c,0x557c47,0,6.9,0,0.72,1.5,0.72,1]]);
}
function shrubGeo(){var i=new THREE.IcosahedronGeometry(1,0);return partGeo([[i,0x4f7038,0,0.35,0,0.75,0.55,0.7,1],[i,0x608444,0.5,0.28,0.25,0.5,0.42,0.5,1],[i,0x466531,-0.42,0.25,-0.2,0.45,0.4,0.5,1]]);}
function mastGeo(){ var F=new THREE.BoxGeometry(1,1,1,4,1,1); /* a tall pole with one long row of prayer flags down its side, in the five colours */
  var C=new THREE.CylinderGeometry(0.5,0.5,1,6),q=[[C,0x6b4a2c,0,3.4,0,0.11,6.8,0.11],[new THREE.SphereGeometry(0.13,8,6),0xe2ab3c,0,6.86,0,1,1,1],[new THREE.IcosahedronGeometry(1,0),0x8d857d,0,0.08,0,0.6,0.3,0.55,1]],i;
  for(i=0;i<10;i++)q.push([F,FLAG_COLORS[i%5],0.36,6.35-i*0.44,0,0.6,0.42,0.025]);return partGeo(q);
}
/* Poisson disk sampling: points in a square that are never closer than r, and never in rows.
   It throws darts and keeps the ones with room around them; a grid makes that check quick. */
function poisson(size,r,rnd){
  var g=r/1.4143,n=Math.ceil(size/g),cell=new Int32Array(n*n).fill(-1),o=[],k,i,j,tries=Math.ceil(size*size/(r*r)*5);
  for(k=0;k<tries;k++){var x=rnd()*size,y=rnd()*size,ci=Math.floor(x/g),cj=Math.floor(y/g),ok=cell[cj*n+ci]<0;
    for(j=Math.max(0,cj-2);ok&&j<=Math.min(n-1,cj+2);j++)for(i=Math.max(0,ci-2);i<=Math.min(n-1,ci+2);i++){var q=cell[j*n+i];if(q>=0&&(o[q][0]-x)*(o[q][0]-x)+(o[q][1]-y)*(o[q][1]-y)<r*r){ok=false;break;}}
    if(ok){cell[cj*n+ci]=o.length;o.push([x,y]);}}
  return o;
}
function spaced(o,x,y,r){ /* the same rule for points that come one at a time; o remembers them */
  var i=Math.floor(x/r),j=Math.floor(y/r),a,b,k;for(a=-1;a<2;a++)for(b=-1;b<2;b++){k=o[(i+a)+','+(j+b)];if(k&&k.some(function(q){return Math.hypot(q[0]-x,q[1]-y)<r;}))return false;}
  k=i+','+j;(o[k]=o[k]||[]).push([x,y]);return true;
}
function pineLand(x,y,h){return h>70&&vnoise(x*0.007+31,y*0.007)+clamp((h-70)/1000,0,0.4)>0.6;}   /* pines keep together, more of them higher up */
function bladesGeo(n,h,spread,c0,c1){
  var pos=[],nor=[],col=[],r=mulberry32(5),a=new THREE.Color(c0),b=new THREE.Color(c1);
  for(var i=0;i<n;i++){
    var an=r()*6.28,x=(r()-0.5)*spread,z=(r()-0.5)*spread,w=0.05,hh=h*(0.7+r()*0.5),lx=Math.cos(an)*hh*0.35,lz=Math.sin(an)*hh*0.35;
    var A=[x-Math.sin(an)*w,0,z+Math.cos(an)*w],B=[x+Math.sin(an)*w,0,z-Math.cos(an)*w],T=[x+lx,hh,z+lz];
    [A,B,T,B,A,T].forEach(function(v,k){pos.push(v[0],v[1],v[2]);nor.push(0,1,0);var c=(k===2||k===5)?b:a;col.push(c.r,c.g,c.b);});
  }
  var o=new THREE.BufferGeometry();
  o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  o.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return o;
}
function clearOfHouses(s,dx,m){
  return !colliders.some(function(c){return Math.abs(c.s-s)<c.r+m&&Math.abs(c.dx-dx)<c.r+m;});
}
function buildSunsetPlants(){
  var L=PATH.L,i,s,dx,broad=[],pine=[],ban=[],bam=[],rock=[],grass=[],rice=[];
  function far(){return -rand(27,72);}
  for(i=0;i<150&&broad.length<105;i++){
    s=rand(-40,L+190);dx=i%5<3?far():rand(66,112);
    if(i%9===0)dx=rand(8.4,9.6);                       /* a few by the roadside */
    if(!clearOfHouses(clamp(s,0,L),dx,2.6))continue;
    broad.push([clamp(s,0,L),dx]);
    if(Math.abs(dx)<14)colliders.push({s:s,dx:dx,r:0.7});
  }
  for(i=0;i<95;i++)pine.push([rand(0,L),i%2?-rand(52,112):rand(74,122)]);
  colliders.slice().forEach(function(c){
    if(c.r>2.3&&c.r<6&&c.dx>0&&ban.length<34)for(i=0;i<3;i++){
      s=c.s+(i%2?1:-1)*(c.r+rand(1.6,3));dx=c.dx+rand(-1.5,2.5);
      if(s>0&&s<L&&dx>7.4&&clearOfHouses(s,dx,0.7))ban.push([s,dx]);}
  });
  for(i=0;i<40&&bam.length<20;i++){s=rand(20,L);dx=i%3?-rand(24.5,31):rand(8.2,9.4);
    if(clearOfHouses(s,dx,2)){bam.push([s,dx]);if(dx>0)colliders.push({s:s,dx:dx,r:0.8});}}
  for(i=0;i<150;i++)rock.push([rand(0,L),i%3?(rng()<0.5?-rand(8.8,11):-rand(20,25)):rand(6.6,9)]);
  for(i=0;i<1500;i++){s=rand(0,L);dx=rng()<0.45?-rand(5.9,8.8):rand(5.9,9.6);grass.push([s,dx]);}
  for(i=0;i<2600;i++){var k=Math.floor(rand(0,3.99));s=rand(0,L);
    dx=terrDx(s,TERR_0+k*TERR_W+rand(0.9,4.8));
    if(vnoise(s*0.06,k*7.7)>0.42&&clearOfHouses(s,dx,1))rice.push([s,dx]);}
  var cone=new THREE.ConeGeometry(1.35,2.9,7),tr=new THREE.CylinderGeometry(0.13,0.2,1.5,5);
  plant(broadleafGeo(),broad,0.95,1.75,[0xffffff,0xf4ecc0,0xe2f0c8,0xffe2a8],true,0.1,0,'tree');
  plant(partGeo([[tr,0x54402f,0,0.7,0,1,1,1],[cone,0x3f6540,0,2.3,0,1,1,1,1],[cone,0x47704a,0,3.7,0,0.76,0.9,0.76,1],[cone,0x527c50,0,5,0,0.5,0.8,0.5,1]]),
    pine,1.1,2.1,[0xffffff,0xe8f0d0],false,0.1,0,'tree');
  if(ban.length)plant(bananaGeo(),ban,1.0,1.5,[0xffffff,0xf2f4c8],true,0.05,0,'tree');
  var stalk=new THREE.CylinderGeometry(0.05,0.08,6.4,4),leafy=new THREE.IcosahedronGeometry(1,0),bp=[];
  for(i=0;i<9;i++){var an=i*0.7,rr=0.25+0.09*i;bp.push([stalk,0x97a452,Math.cos(an)*rr,3.0,Math.sin(an)*rr,1,1,1,0,Math.sin(an)*0.12,-Math.cos(an)*0.12]);
    if(i%2)bp.push([leafy,i%4===1?0x7fa04a:0x92b058,Math.cos(an)*rr*1.9,4.7+i*0.2,Math.sin(an)*rr*1.9,0.95,1.35,0.95,1]);}
  plant(partGeo(bp),bam,0.8,1.2,[0xffffff,0xf0eebc],true,0.1,0,'tree');
  plant(partGeo([[new THREE.IcosahedronGeometry(1,0),0x9a948a,0,0,0,1,0.72,0.86,1]]),rock,0.25,1.15,[0xffffff,0xd8d0c4],false,-0.15,150);
  plant(bladesGeo(9,0.62,0.7,0x5b6b30,0xb9b45c),grass,0.7,1.5,[0xffffff,0xf4dca0,0xd8f0b0],false,0,75,'grass');
  plant(bladesGeo(12,0.85,0.9,0x8d8a3c,0xe8c062),rice,0.8,1.15,[0xffffff,0xffe6a8],false,0,130,'grass');
}

/* chautari: the shaded resting platform under a pipal tree */
function makeChautari(s,dx){
  var g=new THREE.Group(),st=mat(0x9c9484,1,true),st2=mat(0xb0a691,1,true),i;
  function add(geo,m,x,y,z,sx,sy,sz){var o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(sx)o.scale.set(sx,sy,sz);o.castShadow=true;g.add(o);return o;}
  add(new THREE.BoxGeometry(5.4,1.0,5.4),st,0,0.2,0);add(new THREE.BoxGeometry(5.8,0.16,5.8),st2,0,0.76,0);
  add(new THREE.BoxGeometry(3.4,0.55,3.4),st,0,1.1,0);add(new THREE.BoxGeometry(3.7,0.14,3.7),st2,0,1.42,0);
  add(new THREE.CylinderGeometry(0.42,0.75,4.4,8),mat(0x6b5440,1,true),0,3.4,0);
  var ico=new THREE.IcosahedronGeometry(1,2),lc=[0x5d8440,0x6c9348,0x4f7538,0x7aa050];
  [[0,7.4,0,2.9,2],[2.2,6.4,0.6,2.1,1.6],[-2.1,6.5,-0.7,2.2,1.6],[0.5,6.2,2.2,2,1.5],[-0.4,6.3,-2.3,2.1,1.5],[1,8.5,-0.6,1.7,1.2]]
    .forEach(function(b,k){add(ico,mat(lc[k%4],1,true),b[0],b[1],b[2],b[3],b[4],b[3]);});
  for(i=0;i<3;i++)add(new THREE.SphereGeometry(0.16,7,6),mat(0xe8871e,1),-0.5+i*0.5,1.62,1.55);
  placeSD(g,s,dx,true);
  colliders.push({s:s,dx:dx,r:3.1});
}
/* water buffalo: at 800 m you meet buffalo, not yaks */
function makeBuffalo(c1,c2){
  var g=new THREE.Group(),hide=mat(c1||0x3b3a3f,1),dark=mat(c2||0x2b2a2e,1),i;
  var body=new THREE.Mesh(new THREE.CapsuleGeometry(0.66,1.35,5,12),hide);
  body.rotation.x=Math.PI/2;body.position.y=1.18;body.castShadow=true;g.add(body);
  var hips=new THREE.Mesh(new THREE.SphereGeometry(0.62,12,9),hide);hips.position.set(0,1.28,0.7);hips.castShadow=true;g.add(hips);
  var h=new THREE.Group();h.position.set(0,1.35,-1.35);g.add(h);
  var head=new THREE.Mesh(new THREE.CapsuleGeometry(0.27,0.52,4,10),hide);head.rotation.x=1.1;head.castShadow=true;h.add(head);
  var mz=new THREE.Mesh(new THREE.SphereGeometry(0.21,9,7),dark);mz.position.set(0,-0.22,-0.45);h.add(mz);
  [-1,1].forEach(function(sd){
    var horn=new THREE.Mesh(new THREE.TorusGeometry(0.46,0.065,6,12,2.3),mat(0x6d675c,0.7));
    horn.position.set(sd*0.42,0.34,0.32);horn.rotation.set(-1.15,0,sd>0?-1.2:2.05);h.add(horn);
    var ear=new THREE.Mesh(new THREE.SphereGeometry(0.15,7,6),dark);ear.scale.set(1.5,0.5,0.6);ear.position.set(sd*0.36,0.12,0.12);h.add(ear);
  });
  [[-0.36,-0.75],[0.36,-0.75],[-0.36,0.8],[0.36,0.8]].forEach(function(q){
    var l=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.12,0.95,7),dark);l.position.set(q[0],0.45,q[1]);l.castShadow=true;g.add(l);});
  var t=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.03,0.9,5),dark);t.position.set(0,1.05,1.34);t.userData.keep=true;g.add(t);
  g.userData={head:h,tail:t};
  return g;
}
/* Dhaka topi */
var dhakaTex=null;
function makeTopi(r){
  if(!dhakaTex){
    var cv=document.createElement('canvas');cv.width=256;cv.height=64;var x=cv.getContext('2d'),q=mulberry32(3);
    x.fillStyle='#f2e6d2';x.fillRect(0,0,256,64);
    var cols=['#b3202a','#1f2a44','#d9762b','#2f7a4d','#b3202a'];
    for(var i=0;i<16;i++)for(var j=0;j<4;j++){
      x.fillStyle=cols[(i+j*2)%5];var cx=i*16+8,cy=j*16+8;
      x.beginPath();x.moveTo(cx,cy-9);x.lineTo(cx+8,cy);x.lineTo(cx,cy+9);x.lineTo(cx-8,cy);x.fill();
      x.fillStyle='#f2e6d2';x.fillRect(cx-2,cy-2,4,4);
    }
    dhakaTex=new THREE.CanvasTexture(cv);dhakaTex.colorSpace=THREE.SRGBColorSpace;
  }
  var g=new THREE.CylinderGeometry(r*0.8,r*1.04,r*1.15,16,1),p=g.attributes.position;
  for(var k=0;k<p.count;k++)if(p.getY(k)>0){p.setY(k,p.getY(k)-p.getZ(k)*0.38+p.getX(k)*0.16);} /* taller in front, slightly tipped */
  g.computeVertexNormals();
  var m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:dhakaTex}));m.castShadow=true;
  return m;
}
/* highway sign in Nepali and English */
var NE_FONT='"Noto Sans Devanagari","Kohinoor Devanagari","Nirmala UI",Mangal,FreeSans,sans-serif';
function neSignTexture(ne,en,sub){
  var cv=document.createElement('canvas');cv.width=512;cv.height=256;var x=cv.getContext('2d');
  x.fillStyle='#17613f';x.fillRect(0,0,512,256);x.strokeStyle='#f5f3ea';x.lineWidth=8;x.strokeRect(14,14,484,228);
  x.fillStyle='#fbfaf3';x.textAlign='center';
  x.font='700 '+(ne.length>12?44:78)+'px '+NE_FONT;x.fillText(ne,256,104);
  x.font='800 '+(en.length>14?34:50)+'px "Segoe UI",system-ui,sans-serif';x.fillText(en,256,168);
  x.font='600 30px "Segoe UI",system-ui,sans-serif';x.fillStyle='#ffe08a';x.fillText(sub,256,214);
  var t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function momoSignTexture(){
  var cv=document.createElement('canvas');cv.width=1024;cv.height=256;var x=cv.getContext('2d');
  x.fillStyle='#8c2b21';x.fillRect(0,0,1024,256);x.strokeStyle='#f4c542';x.lineWidth=10;x.strokeRect(14,14,996,228);
  x.textAlign='center';x.fillStyle='#fff3d6';
  x.font='800 104px '+NE_FONT;x.fillText('मोमो घर',270,160);
  x.font='800 82px "Segoe UI",system-ui,sans-serif';x.fillText('MOMO',735,118);x.fillText('HOUSE',735,204);
  var t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;
}
/* villagers for the sunset road: daura and topi, or sari and shawl */
function sunsetVillager(s,dx,kind,id){
  var g=new THREE.Group(),woman=kind?kind==='w':rng()<0.5,legs=[],skin=mat(0xb07a52),i;
  function add(geo,c,x,y,z,sx,sy,sz){var o=new THREE.Mesh(geo,typeof c==='number'?mat(c):c);o.position.set(x,y,z);if(sx)o.scale.set(sx,sy,sz);o.castShadow=true;g.add(o);return o;}
  var coat=woman?[0xb3263a,0xc7422e,0x9b2a5c][Math.floor(rng()*3)]:[0xcfc3a6,0x8a8f98,0x5f6f86][Math.floor(rng()*3)];
  add(new THREE.CapsuleGeometry(0.25,0.42,4,10),coat,0,1.25,0,1,1,0.8);
  if(woman){
    add(new THREE.CylinderGeometry(0.26,0.4,0.98,12),coat,0,0.52,0);
    add(new THREE.CylinderGeometry(0.405,0.41,0.09,12),0xe8b23a,0,0.08,0);
    add(new THREE.TorusGeometry(0.24,0.09,6,14),0x2f7a4d,0,1.5,0,1,1,1).rotation.x=1.45;
    add(new THREE.SphereGeometry(0.22,12,9),0x17120e,0,1.86,-0.05);add(new THREE.SphereGeometry(0.1,8,6),0x17120e,0,1.84,-0.27);
  }else{
    [-0.12,0.12].forEach(function(x){ /* each leg swings from the hip */
      var lg=new THREE.Group();lg.position.set(x,0.88,0);g.add(lg);legs.push(lg);
      var a1=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.08,0.85,8),mat(coat));a1.position.y=-0.43;a1.castShadow=true;lg.add(a1);
      var a2=new THREE.Mesh(new THREE.BoxGeometry(0.13,0.09,0.28),mat(0x3a2a20));a2.position.set(0,-0.83,0.05);lg.add(a2);});
    add(new THREE.BoxGeometry(0.46,0.42,0.34),0x3b3f49,0,1.32,0);
    add(new THREE.SphereGeometry(0.205,12,9),0x17120e,0,1.85,-0.03);
  }
  add(new THREE.SphereGeometry(0.2,12,10),skin,0,1.8,0.03);
  [-0.07,0.07].forEach(function(x){add(new THREE.SphereGeometry(0.026,6,5),0x17110c,x,1.83,0.22);});
  if(!woman){var tp=makeTopi(0.2);tp.position.set(0,1.98,0);tp.rotation.y=Math.PI;g.add(tp);}
  if(id==='grandpa'){ /* white hair and beard, shawl, walking stick */
    add(new THREE.SphereGeometry(0.212,12,9),0xe9e6e0,0,1.84,-0.045);add(new THREE.SphereGeometry(0.11,8,7),0xe9e6e0,0,1.67,0.15,1,1.1,0.7);
    add(new THREE.CapsuleGeometry(0.29,0.26,4,10),0x7c4a34,0,1.34,0,1,1,0.85);add(new THREE.CylinderGeometry(0.025,0.03,1.15,6),0x5a3a26,0.46,0.58,0.22);
  }
  if(id==='tea')add(new THREE.BoxGeometry(0.42,0.72,0.06),0xe9e2d0,0,1.0,0.23);
  if(id==='momo')add(new THREE.BoxGeometry(0.44,0.7,0.06),0xf4c542,0,0.92,0.285).rotation.x=-0.15;
  if(id==='horse')add(new THREE.TorusGeometry(0.23,0.07,6,14),0xb23a30,0,1.53,0).rotation.x=1.5;
  var arms=[-1,1].map(function(sd){
    var a=new THREE.Group();a.position.set(sd*0.3,1.5,0);
    var m=new THREE.Mesh(new THREE.CapsuleGeometry(0.07,0.42,3,7),mat(coat));m.position.y=-0.26;a.add(m);
    var h=new THREE.Mesh(new THREE.SphereGeometry(0.075,8,6),skin);h.position.y=-0.55;a.add(h);
    a.rotation.order='ZXY';g.add(a);return a;});
  var p=placeSD(g,s,dx,false);
  g.rotation.y=rand(0,6.28);
  villagers.push({g:g,armR:arms[0],armL:arms[1],phase:rng()*10,s:s,dx:dx,x:p.x,z:p.z,y:g.position.y,namaste:0,greeted:false,legs:legs});
  return g;
}
/* ================= POKHARA LAKESIDE (stand-in layout until the real map, step 3) =================
   Uses the same walking, riding and drawing code as the sunset road.
   s runs north up Lakeside road; the lake is on the left (west). */
function isTown(){return !!PATH&&!!PATH.ch.town;}
var LAKE_Y=-1.75;
/* ================= THE DAY =================
   world.hour runs from 0 to 24. It is one shared record, apart from the
   players, so friends will see the same sky. A full day takes DAY_MINUTES of
   real time; the night passes faster than the day.
   DAY_KEYS holds the look of the sky and light at certain hours, and every
   moment in between is a blend of its two neighbours. */
var DAY_MINUTES=30,NIGHT_SPEED=2.6,GOLD_SPEED=0.55,DAWN=5.2,GOLDEN=17.55;
var worldClock={hour:DAWN};
function hourRate(h){ /* game hours per real second; the golden hour and the dusk last longer */
  var base=(15+9/NIGHT_SPEED+2/GOLD_SPEED-2)/(DAY_MINUTES*60);return h>=19.5||h<4.5?base*NIGHT_SPEED:h>=17&&h<19?base*GOLD_SPEED:base;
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
 {h:17.4,c:[0xeabb98,0xd4a49c,0xffb260,0x9190c0,0xe2a088,0x5066a6,0x8c4c1e,0xffbe80,0xc9c4e6,0x8a6a4c,0xe6cfe0,0xa08aac,0xffb688,0xffd2a4,0xe39a90,0x7f82b2,0x295e66,0xf2c7a3,0x809ecc],n:[3.8,2.1,0.95,1.08,0,0.3,0,0.95]},
 {h:18.3,c:[0xc48a8a,0xa07ca0,0xff8a44,0x68609f,0xc0708a,0x363c82,0xa04820,0xff8448,0xa29cd2,0x6a5250,0xc8a0b8,0x6e6090,0xff946c,0xff9a58,0xc87080,0x666a9e,0x24455a,0xd89484,0x606a9c],n:[1.8,1.75,0.8,1.1,0.06,0.75,0.35,0.78]},
 {h:19.0,c:[0x625274,0x54497a,0xc0604e,0x3c3c74,0x6e4878,0x1c2256,0x502818,0xc08aa0,0x767cb8,0x3e3850,0x7e74a8,0x3c4068,0x906078,0x906488,0x6e6496,0x444e84,0x182a46,0x685e84,0x343e6c],n:[0.12,1.5,0.6,1.12,0.6,1,1,0.55]},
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
  AIR.sun.value.copy(SUN_SKY);AIR.glow.value.copy(DAY.glow.value).multiplyScalar(smooth(-0.14,0.02,SUN_SKY.y));
  AIR.mist.value.set(1.5*smooth(4.8,5.8,h)*(1-smooth(7,9.5,h))+1.3*smooth(16,17.8,h)*(1-smooth(19.6,21,h)),smooth(5,5.5,h)*(1-smooth(6.2,7,h))*0.8+smooth(16.9,17.9,h)*(1-smooth(18.7,19.3,h)));
  DAYN.stars.value=n[4];LAMP.value=n[5];DAYN.warm.value=smooth(5.2,5.5,h)*(1-smooth(6.3,7.3,h))+smooth(16.4,17.6,h)*(1-smooth(18.6,19,h));DAYN.line.value=n[6];
  /* the same colours, for the parts three.js lights */
  function set(c,f){c.copy(DAY[f].value).convertSRGBToLinear();}
  set(sun.color,'sunC');sun.intensity=n[0];set(hemi.color,'hemiS');set(hemi.groundColor,'hemiG');hemi.intensity=n[1];set(fill.color,'fill');fill.intensity=n[2];
  set(scene.fog.color,'fog');renderer.toneMappingExposure=n[3];
  paintMats.forEach(function(p){p.m.color.copy(p.c).multiplyScalar(n[7]);if(p.lit)p.m.color.lerp(p.c,LAMP.value*0.6);});
  if(palMat)palMat.emissiveIntensity=0.07+LAMP.value*0.12;if(houseMat)houseMat.emissiveIntensity=LAMP.value*1.15;if(TOWN.made())TOWN.made().wall.emissiveIntensity=LAMP.value*1.15;if(farHouseMat)farHouseMat.emissiveIntensity=LAMP.value*0.8;
  if(lampGlow)lampGlow.forEach(function(m){m.visible=LAMP.value>0.02;m.material.opacity=LAMP.value*m.userData.k;});
  var w=smooth(5.2,5.8,h)*(1-smooth(6.6,7.6,h))+smooth(16,17.4,h)*(1-smooth(18.4,19,h));$('sunsetGlow').style.opacity=w.toFixed(2);
}
var houseMat=null,lampGlow=null,dayT=0;
function dayFrame(dt){
  if(!isSunset())return;
  if(state.mode==='playing'&&!state.mission.offer&&!(state.opening>0))tickDay(dt);
  dayT-=dt;if(dayT<=0||Math.abs(worldClock.hour-dayShown)>0.05){dayT=0.1;dayShown=worldClock.hour;applyDay();}
}
function setHour(h){worldClock.hour=h;dayT=0;if(isSunset())applyDay();}
function clockText(){var h=worldClock.hour,m=Math.floor(h*12)*5,H=Math.floor(m/60),k=H%12||12;return (h>=5.8&&h<18.4?'☀ ':'☾ ')+k+':'+('0'+m%60).slice(-2)+(H<12?' am':' pm');}
/* after a scene is built: find what glows, and what must dim at night */
function prepareDay(){
  paintMats=[];var seen=new Set();
  if(tiled()&&isTown())paintMats.push({m:signMat,c:signMat.color.clone(),lit:true}),seen.add(signMat);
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
function setSunFor(ch){
  SKY.near=ch.alpine?500:ch.valley?160:ch.town?-9000:95;SKY.far=ch.alpine?26000:ch.valley?30000:ch.town?5200:400;   /* the real map is seen for kilometres */
  camera.near=ch.town?0.25:0.1;camera.far=ch.alpine?17000:ch.valley?38000:ch.town?12000:1500;camera.updateProjectionMatrix();sky.scale.setScalar(ch.alpine?19:ch.valley?42:ch.town?9.2:1);
}
/* the lake mirrors the hills, the snow peaks and the sky: a second, small picture taken from under the water.
   Only what carries layer 1 is in it. It is renewed every second frame, and not at all when the frame rate is low. */
var MIRROR={cam:null,rt:null,m:new THREE.Matrix4(),on:{value:0},n:0,busy:false};
function mirroredIf(yes,o){return yes?mirrored(o):o;}
function mirrored(o){o.traverse(function(q){q.layers.enable(1);});return o;}
function mirrorFrame(r,sc,cam){
  var M=MIRROR;if(M.busy||cam===M.cam||cam.position.y<LAKE_Y+0.05)return;
  if(quality.level>=2){M.on.value=0;return;}
  if(M.on.value&&(M.n=(M.n+1)%2))return;
  if(!M.rt){M.rt=new THREE.WebGLRenderTarget(640,360,{colorSpace:THREE.SRGBColorSpace,generateMipmaps:false});M.rt.isXRRenderTarget=true;   /* the same colours as on the screen */
    M.cam=new THREE.PerspectiveCamera();M.cam.layers.set(1);[sun,hemi,fill,sky].forEach(function(l){l.layers.enable(1);});}
  var c=M.cam,p=cam.position,e=cam.matrixWorld.elements;
  c.position.set(p.x,2*LAKE_Y-p.y,p.z);c.up.set(e[4],-e[5],e[6]);c.lookAt(p.x-e[8],2*LAKE_Y-p.y+e[9],p.z-e[10]);c.updateMatrixWorld();c.projectionMatrix.copy(cam.projectionMatrix);c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  M.m.set(0.5,0,0,0.5,0,0.5,0,0.5,0,0,0.5,0.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  var was=r.getRenderTarget(),au=r.shadowMap.autoUpdate,sp=sky.position.y;M.busy=true;r.shadowMap.autoUpdate=false;sky.position.y=c.position.y;sky.updateMatrixWorld();
  r.setRenderTarget(M.rt);r.clear();r.render(sc,c);r.setRenderTarget(was);sky.position.y=sp;sky.updateMatrixWorld();r.shadowMap.autoUpdate=au;M.busy=false;M.on.value=1;
}
function depthTexture(){ /* how deep the lake is, from the height grid: 0 at the shore, 1 at 2 m */
  var D=CITY_DATA,C=CITY,n=D.nx*D.ny,a=new Uint8Array(n),i;for(i=0;i<n;i++)a[i]=clamp(-C.h[i]/D.q/2,0,1)*255;
  var t=new THREE.DataTexture(a,D.nx,D.ny,THREE.RedFormat);t.unpackAlignment=1;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
function buildLake(g){
  LAKE_Y=0;riverMat=null;MIRROR.on.value=0;var D=CITY_DATA;   /* heights on this map are counted from the lake */
  var m=new THREE.ShaderMaterial({transparent:true,uniforms:{uT:uTime,noise:{value:cloudNoise},sun:{value:SUN_SKY},fogC:DAY.fog,deep:DAY.water,wLo:DAY.wLo,wHi:DAY.wHi,sunC:DAY.sunC,moon:DAYN.moon,stars:DAYN.stars,
      dep:{value:depthTexture()},box:{value:new THREE.Vector4(D.x0-D.g/2,D.y0-D.g/2,1/(D.g*D.nx),1/(D.g*D.ny))},mir:{value:null},mirM:{value:MIRROR.m},mirOn:MIRROR.on},
    vertexShader:'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0);}',
    fragmentShader:'uniform float uT;uniform sampler2D noise;uniform vec3 sun;uniform vec3 fogC;uniform vec3 deep;uniform vec3 wLo;uniform vec3 wHi;uniform vec3 sunC;uniform vec3 moon;uniform float stars;uniform sampler2D dep;uniform vec4 box;uniform sampler2D mir;uniform mat4 mirM;uniform float mirOn;varying vec3 vW;void main(){'
      +'vec2 u=vW.xz*.045;float a=texture2D(noise,u+vec2(uT*.012,uT*.007)).r;float b=texture2D(noise,u*2.7+vec2(-uT*.017,uT*.013)).r;'
      +'float d=distance(vW,cameraPosition),near=1.-smoothstep(12.,70.,d);vec2 rp=vec2(0.);if(near>0.)rp=(vec2(texture2D(noise,vW.xz*.31+vec2(uT*.05,uT*.031)).r,texture2D(noise,vW.zx*.37+vec2(-uT*.043,uT*.05)).r)-.5)*near;'
      +'float k=.30/(1.+d*.012);vec3 N=normalize(vec3((a-.5)*k+rp.x*.12,1.0,(b-.5)*k+rp.y*.12));vec3 V=normalize(vW-cameraPosition);vec3 R=normalize(reflect(V,N));'
      +'float f=pow(1.0-max(dot(-V,N),0.0),3.0);'
      +'vec2 q=(vec2(vW.x,-vW.z-'+CITY_S0.toFixed(1)+')-box.xy)*box.zw;float z=q.x<0.||q.y<0.||q.x>1.||q.y>1.?1.:texture2D(dep,q).r;'
      +'vec3 skyc=mix(wLo,wHi,smoothstep(.02,.45,R.y));'
      +'if(mirOn>.5){vec4 mp=mirM*vec4(vW,1.);vec2 mu=mp.xy/mp.w+N.xz*vec2(.22,.5)*(.25+.75*smoothstep(4.,60.,d));skyc=texture2D(mir,clamp(mu,.002,.998)).rgb*.94;}'
      +'float calm=smoothstep(.42,.62,texture2D(noise,vW.xz*.0021+uT*.0011).r);'                     /* wind patches: bands of ruffled water between the mirrors */
      +'vec3 body=mix(mix(deep,vec3(.36,.47,.36)*dot(wHi,vec3(.45)),.55),deep,smoothstep(.1,.9,z));'
      +'vec3 c=mix(body,skyc,.34+.60*f);c=mix(c,mix(body,mix(wLo,wHi,.5),.3+.5*f),calm*.38);c+=sunC*(pow(max(dot(R,sun),0.),70.)*1.1*smoothstep(-.03,.03,sun.y)+stars*pow(max(dot(R,moon),0.),90.)*.7);'
      +'float lap=z*2.+(b-.5)*.10+sin(uT*.8+a*9.)*.025;float foam=(1.-smoothstep(.03,.12,abs(lap-.13)))*(1.-smoothstep(30.,110.,d));c=mix(c,mix(wLo,vec3(1.),.55),foam*.7);'
      +'float al=mix(smoothstep(-.02,.30,lap)*.5,1.,max(smoothstep(.10,.5,z),f*.75*smoothstep(.0,.22,z)));'
      +'gl_FragColor=vec4(mix(c,fogC,1.-exp(-d/4500.)),max(al,foam*.6));}'});
  var w=new THREE.Mesh(g,m);w.position.y=LAKE_Y;w.renderOrder=-1;w.onBeforeRender=function(r,sc,cam){mirrorFrame(r,sc,cam);m.uniforms.mir.value=MIRROR.rt&&MIRROR.rt.texture;};world.add(w);
}
/* ---- shop signs share one picture, so all of them are a single draw ---- */
var SIGNS=[['याक बेकरी','Yak & Crumb Bakery','#7a3b1d','#ffe9c2'],['Two Boots Trekking','Maps · Guides · Permits','#17508a','#ffffff'],['चिया पसल','Tea shop','#2f6b3c','#fff3c9'],
  ['Dog-Ear Books','New · Old · Swap','#40265e','#ffe08a'],['Warm Goat Shawls','Shawls · Scarves','#8a1f3d','#ffeef0'],['Long Way Gear','Boots · Bags · Jackets','#c5531c','#fff6e6'],
  ['कागजको डुङ्गा','Paper Boat Rooms','#f0e2c4','#7a2a1a'],['दाल भात','Rice and lentils','#a32a22','#ffe08a'],['Red Oar Café','Coffee · Juice','#0f5c60','#e9fff8'],
  ['किराना पसल','General store','#e0b23a','#4a2208'],['Mountain Bikes','Rent · Repair','#23272e','#8fe0a0'],['Slow Buffalo Rooms','Hot shower','#e9eef0','#1d5c7a'],
  ['तिब्बती कला','Tibetan crafts','#5b1f1c','#f4c542'],['Yoga · Rooftop','Sunrise class','#e8dff0','#5b3a86'],['मोमो','Hot momo','#8c2b21','#ffe08a']];
var signTexAtlas=null,signQuads=[];
function signAtlas(){
  var cv=document.createElement('canvas');cv.width=1024;cv.height=1024;var x=cv.getContext('2d');x.textAlign='center';
  signSet().forEach(function(g,i){var X=(i%2)*512,Y=(i>>1)*128;
    x.fillStyle=g[2];x.fillRect(X,Y,512,128);x.strokeStyle=g[3];x.globalAlpha=.5;x.lineWidth=4;x.strokeRect(X+8,Y+8,496,112);x.globalAlpha=1;
    x.fillStyle=g[3];var fs=56;do{x.font='800 '+fs+'px "Segoe UI",system-ui,'+NE_FONT;fs-=2;}while(x.measureText(g[0]).width>450);
    x.fillText(g[0],X+256,Y+70);x.font='600 27px "Segoe UI",system-ui,'+NE_FONT;x.fillText(g[1],X+256,Y+106);});
  var t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
var signMat=null;
function newSignMat(){return signMat=new THREE.MeshBasicMaterial({map:signAtlas(),color:0xe6ddd2,userData:{lit:true}});}
function signMesh(list){
  var P=[],UV=[],v=new THREE.Vector3();
  list.forEach(function(q){
    q.g.updateMatrixWorld(true);var i=q.i%signSet().length,u0=(i%2)*0.5,v1=1-(i>>1)*0.125,u1=u0+0.5,v0=v1-0.125;
    [[-1,-1,u0,v0],[1,-1,u1,v0],[1,1,u1,v1],[-1,-1,u0,v0],[1,1,u1,v1],[-1,1,u0,v1]].forEach(function(c){
      v.set(q.x+(q.side?0:c[0]*q.w/2),q.y+c[1]*q.h/2,q.z+(q.side?-c[0]*q.side*q.w/2:0)).applyMatrix4(q.g.matrixWorld);
      P.push(v.x,v.y,v.z);UV.push(c[2],c[3]);});
  });
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));
  return new THREE.Mesh(g,signMat);
}
function buildSigns(){if(!tiled())newSignMat();if(signQuads.length)world.add(signMesh(signQuads));}
var B3=new THREE.BoxGeometry(1,1,1);
function box(g,c,x,y,z,sx,sy,sz,noCast){var o=new THREE.Mesh(B3.clone(),typeof c==='number'?mat(c):c);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=!noCast;g.add(o);return o;}
function makeBoat(s,dx,ci,onLand,yaw){
  var g=new THREE.Group(),c=[0xc23b30,0x2f7fb0,0xe2b13a,0x3f8f55,0xd86a2c][ci%5];
  var hull=new THREE.BoxGeometry(1.35,0.5,5,2,1,8),p=hull.attributes.position,i;
  for(i=0;i<p.count;i++){var z=p.getZ(i)/2.5,t=1-Math.pow(Math.abs(z),2.6)*0.86;p.setX(i,p.getX(i)*t*(p.getY(i)<0?0.7:1));p.setY(i,p.getY(i)+z*z*0.38);}
  hull.computeVertexNormals();
  var hm=new THREE.Mesh(hull,mat(c,1,true));hm.castShadow=true;g.add(hm);
  var ins=hull.clone();ins.scale(0.84,0.5,0.88);var im=new THREE.Mesh(ins,mat(0x8a6742,1,true));im.position.y=0.18;g.add(im);
  [-1.1,0.1,1.2].forEach(function(z){box(g,0xb08a58,0,0.36,z,1.05,0.07,0.34,true);});
  var q=posAt(clamp(s,0,PATH.L),dx,{}),ex=s-clamp(s,0,PATH.L);
  g.position.set(q.x+q.tx*ex,onLand?groundY(s,dx)+0.3:LAKE_Y+0.16,q.z+q.tz*ex);g.rotation.y=yaw;if(onLand)g.rotation.z=0.1;
  addProp(g,clamp(s,0,PATH.L));
}
function makeScooter(s,dx,c,yaw){
  var g=new THREE.Group(),w=new THREE.CylinderGeometry(0.27,0.27,0.12,12);w.rotateZ(Math.PI/2);
  [-0.62,0.62].forEach(function(z){var m=new THREE.Mesh(w.clone(),mat(0x1b1b1d));m.position.set(0,0.27,z);m.castShadow=true;g.add(m);});
  box(g,c,0,0.55,0.35,0.36,0.44,0.95);box(g,0x222226,0,0.84,0.32,0.34,0.13,0.85);box(g,c,0,0.4,-0.18,0.34,0.1,0.5);
  var f=box(g,c,0,0.72,-0.52,0.38,0.8,0.12);f.rotation.x=0.22;box(g,0x222226,0,1.12,-0.45,0.7,0.06,0.06);box(g,0xffe9b8,0,0.98,-0.55,0.16,0.14,0.08,true);
  placeSD(g,s,dx,true);g.rotation.y+=yaw||0;
  colliders.push({s:s,dx:dx,r:0.55});
}
/* ---- people ---- */
var kids=[],walkers=[];
/* ================= THE REAL POKHARA =================
   CITY is real map data (OpenStreetMap roads and buildings, real ground
   heights), prepared once and stored in this file. One unit is one metre.
   Here the road coordinates are simply the map: s = metres north (from the
   south edge), dx = metres east, rel = compass heading. So the player record,
   the horse, the camera and multiplayer packets all work unchanged.
   Drawing is split into big tiles so only what is in view is drawn. */
var CITY_S0=800,CITY=null;
function firstSpot(){return ZONE.begin||CITY_START;}   /* where a new game begins: on the blacktop of the main street, the mountains ahead */
var CITY_START,CITY_ROAD0,CITY_EXIT;   /* set by useZone() */
function isCity(){return !!PATH&&!!PATH.flat;}
function b64Array(T,s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);}
function cityPath(ch){
  useZone(ch);
  var L=CITY_DATA.g*(CITY_DATA.ny-1);
  return {flat:true,samples:[],L:L,ch:ch,realKm:1.5,scale:1,stops:ch.stops.map(function(st){
    return {name:st.name,lat:st.lat,lng:st.lng,alt:st.alt,sub:st.sub,s:(st.lat-ZONE.lat)*110830+CITY_S0};})};
}
/* one house: its outline, its walls to bump into, its shop door */
function shopSide(p,cx,cy,all){ /* a house beside a blacktop street opens a shop towards it */
  var g=nearestStreet(cx,cy);if(g.g[3]>1||g.d>22||!all&&(Math.abs(Math.round(cx*7+cy*3))%10)>(g.g[3]?4:7))return -1;
  var best=-1,bd=1e9;for(var i=0;i<p.length;i++){var a=p[i],b=p[(i+1)%p.length],ex=b[0]-a[0],ey=b[1]-a[1],l=Math.hypot(ex,ey);if(l<3)continue;
    var mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,q=nearestStreet(mx,my),vx=q.x-mx,vy=q.y-my,m=Math.hypot(vx,vy)||1;
    if(q.g[3]<2&&m<(q.g[3]?8:13)&&(vx*ey-vy*ex)/l/m>0.6&&m-l*0.15<bd){bd=m-l*0.15;best=i;}}
  return best;
}
function addHouse(r,tile){
  var C=CITY,x=r[2],y=r[3],p=[[x/4,y/4]],i,lo=1e9,hi=-1e9,cx=0,cy=0;
  for(i=4;i<r.length;i+=2){x+=r[i];y+=r[i+1];p.push([x/4,y/4]);}
  p.forEach(function(q){var g=cityY(q[0],q[1]);lo=Math.min(lo,g);hi=Math.max(hi,g);cx+=q[0]/p.length;cy+=q[1]/p.length;});
  var kit=!!tile&&inPokhara()&&TOWN.mine(cx,cy),wd=0;if(kit)p.forEach(function(q,i){var n=p[(i+1)%p.length];wd=Math.max(wd,Math.hypot(n[0]-q[0],n[1]-q[1]));});
  var fl=tile&&inPokhara()&&inPoly(ESTATE,cx,cy)?1:kit?TOWN.floors([cx,cy],wd):Math.min(3,r[0]),base=lerp(lo,hi,0.5),b={p:p,f:fl,front:tile&&inPokhara()&&inPoly(ESTATE,cx,cy)?-1:kit&&p.length<14?shopSide(p,cx,cy,true):r[1]<0&&tile&&p.length<9?shopSide(p,cx,cy):r[1],lo:lo-0.5,base:base,top:base+fl*3+0.45,x:cx,y:cy,tile:tile,kit:kit};
  if(b.front>=0){var a=p[b.front],d=p[(b.front+1)%p.length],l=Math.hypot(d[0]-a[0],d[1]-a[1])||1;b.nr=[(d[1]-a[1])/l,-(d[0]-a[0])/l];b.door=[(a[0]+d[0])/2+b.nr[0]*1.6,(a[1]+d[1])/2+b.nr[1]*1.6];C.shops.push(b);}
  if(tile&&inPokhara()&&(Math.hypot(cx-PALACE_AT[0],cy-PALACE_AT[1])<9||Math.hypot(cx-102,cy+419)<7)){b.gone=true;b.front=-1;return b;}   /* the palace and its lake house are built by hand */
  C.houses.push(b);addWalls(b,p);return b;
}
function addWalls(b,p){
  if(!b.p)b.p=p;
  var C=CITY,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  p.forEach(function(q,j){var n=p[(j+1)%p.length];x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);
    cellsOver(Math.min(q[0],n[0]),Math.min(q[1],n[1]),Math.max(q[0],n[0]),Math.max(q[1],n[1]),function(k){(C.edges[k]=C.edges[k]||[]).push([q[0],q[1],n[0],n[1],b]);});});
  cellsOver(x0,y0,x1,y1,function(k){(C.inCell[k]=C.inCell[k]||[]).push(b);});b.box=[x0,y0,x1,y1];
}
/* heights are stored as small steps from their neighbours, kinds of ground as runs */
function unpackHeights(D){
  var u=b64Array(Uint8Array,D.hz),nx=D.nx,a=new Int16Array(nx*D.ny),n=0,k=0,L=a.length;
  for(;k<L;k++){var v=0,s=0,b;do{b=u[n++];v|=(b&127)<<s;s+=7;}while(b>127);v=v&1?-((v+1)>>1):v>>1;
    a[k]=v+(k<nx?(k?a[k-1]:0):k%nx?a[k-1]+a[k-nx]-a[k-nx-1]:a[k-nx]);}
  return a;
}
function unpackKinds(D){var u=b64Array(Uint8Array,D.kz),a=new Uint8Array(D.nx*D.ny),k=0;for(var i=0;i<u.length;i++){var e=k+(u[i]&31)+1;a.fill(u[i]>>5,k,e);k=e;}return a;}
/* ---- unpack once: heights, walls to bump into, and the street network ---- */
function loadCity(){
  if(CITY)return CITY;
  var D=CITY_DATA,C=CITY=ZONE.loaded={h:D.hz?unpackHeights(D):b64Array(Int16Array,D.h),k:D.kz?unpackKinds(D):D.k?b64Array(Uint8Array,D.k):null,ch:b64Array(Int16Array,D.ch),ck:D.ck?b64Array(Uint8Array,D.ck):null,mh:D.mh?b64Array(Int16Array,D.mh):null,mk:D.mk?b64Array(Uint8Array,D.mk):null,
    edges:{},houses:[],shops:[],inCell:{}};
  /* streets: join the short map pieces into long smooth ribbons */
  var pcs=D.roads.map(function(r){var p=[];for(var i=2;i<r.length;i+=2)p.push([r[i]/5,r[i+1]/5]);return {k:r[0],w:r[1]/10,p:p};});
  var ends={};function kk(k,q){return k+':'+Math.round(q[0]*5)+','+Math.round(q[1]*5);}
  pcs.forEach(function(r){[0,1].forEach(function(e){var q=kk(r.k,e?r.p[r.p.length-1]:r.p[0]);(ends[q]=ends[q]||[]).push(r);});});
  C.roads=[];
  pcs.forEach(function(r){
    if(r.used)return;r.used=true;var line=r.p.slice();
    for(var side=0;side<2;side++){line.reverse();
      for(;;){var a=line[line.length-2],b=line[line.length-1],best=null,bd=0.5;
        (ends[kk(r.k,b)]||[]).forEach(function(o){if(o.used)return;
          var fwd=kk(0,o.p[0])===kk(0,b),q=fwd?o.p:o.p.slice().reverse(),c=q[1],
            d=((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/((Math.hypot(b[0]-a[0],b[1]-a[1])*Math.hypot(c[0]-b[0],c[1]-b[1]))||1);
          if(d>bd){bd=d;best=[o,q];}});
        if(!best)break;best[0].used=true;line=line.concat(best[1].slice(1));}}
    C.roads.push({k:r.k,w:r.w,p:line});
  });
  if(D.w&&D.w.length)[[C.h,D.q||50],[C.ch,D.cq||10]].forEach(function(z){for(var i=0;i<z[0].length;i++)if(z[0][i]<0){var m=-z[0][i]/z[1]/2.6;if(m<1)z[0][i]=-Math.round(2.6*Math.pow(m,1.8)*z[1]);}});   /* a gentle beach under the water */
  levelRoads();
  if(D.b)D.b.forEach(function(r){addHouse(r,null);});   /* after the levelling, so houses stand on the final ground */
  /* the network: every bend is a node; find the way to the edge of town from all of them */
  var N=C.nodes=[],key={},segs=C.segs=[];
  function node(q){var k=kk(0,q);if(key[k]===undefined){key[k]=N.length;N.push({x:q[0],y:q[1],n:[],c:1e9,l:0,to:-1});}return key[k];}
  pcs.forEach(function(r){for(var i=1;i<r.p.length;i++){var a=node(r.p[i-1]),b=node(r.p[i]);if(a===b)continue;
    var l=Math.hypot(N[a].x-N[b].x,N[a].y-N[b].y);N[a].n.push([b,l,r.k,r.w/2]);N[b].n.push([a,l,r.k,r.w/2]);segs.push([a,b,r.w/2,r.k]);}});
  /* which streets pass near each 60 m square, so the nearest one is found at once */
  var G=C.segGrid={};segs.forEach(function(g){var a=N[g[0]],b=N[g[1]];for(var i=Math.floor(Math.min(a.x,b.x)/60);i<=Math.floor(Math.max(a.x,b.x)/60);i++)for(var j=Math.floor(Math.min(a.y,b.y)/60);j<=Math.floor(Math.max(a.y,b.y)/60);j++){var k=i*4096+j;(G[k]=G[k]||[]).push(g);}});
  setGoal(CITY_EXIT[0],CITY_EXIT[1],D.alpine||D.valley?3:0);
  C.gate=C.goal;C.main=routeFrom(CITY_ROAD0[0],CITY_ROAD0[1],1e9);C.mainL=C.main[C.main.length-1][2];
  if(ZONE.north){C.north=wayBetween(ZONE.north[0],ZONE.north[1]);}
  return C;
}
function cellsOver(x0,y0,x1,y1,fn){for(var i=Math.floor(x0/20);i<=Math.floor(x1/20);i++)for(var j=Math.floor(y0/20);j<=Math.floor(y1/20);j++)fn(i*4096+j);}
/* height of the ground, on exactly the triangles that are drawn */
/* A road is a Catmull-Rom curve through its mapped points (centripetal, so it never loops), in steps of about 5 m. */
function roadCurve(p){
  var q=p.filter(function(a,i){return !i||Math.hypot(a[0]-p[i-1][0],a[1]-p[i-1][1])>0.3;}),n=q.length,o,i,k;if(n<3)return resample(p,5);
  o=[q[0].slice(0,2)];
  for(i=0;i<n-1;i++){
    var b=q[i],c=q[i+1],a=q[i-1]||[2*b[0]-c[0],2*b[1]-c[1]],d=q[i+2]||[2*c[0]-b[0],2*c[1]-b[1]],l=Math.hypot(c[0]-b[0],c[1]-b[1]),
      t1=Math.sqrt(Math.hypot(b[0]-a[0],b[1]-a[1])),t2=t1+Math.sqrt(l),t3=t2+Math.sqrt(Math.hypot(d[0]-c[0],d[1]-c[1])),m=Math.max(1,Math.ceil(l/5));
    for(k=1;k<=m;k++){var t=lerp(t1,t2,k/m),r=[0,1].map(function(z){
      var A=lerp(a[z],b[z],t/t1),B=lerp(b[z],c[z],(t-t1)/(t2-t1)),E=lerp(c[z],d[z],(t-t2)/(t3-t2));
      return lerp(lerp(A,B,t/t2),lerp(B,E,(t-t1)/(t3-t1)),(t-t1)/(t2-t1));});o.push(r);}
  }
  for(k=0;k<3;k++)o=o.map(function(b,i){var a=o[i-1],c=o[i+1];return a&&c?[(a[0]+2*b[0]+c[0])/4,(a[1]+2*b[1]+c[1])/4]:b;});   /* takes the pinch out of tight bends */
  return o;
}
/* The ground under a road is made level from side to side and smooth along the way; it runs back into the hill beside it. */
function levelRoads(){
  var D=CITY_DATA,C=CITY,q=D.q||50,nx=D.nx,ny=D.ny,g=D.g,W=new Float32Array(nx*ny),S=new Float32Array(nx*ny),M=new Float32Array(nx*ny),i,j,k,z;if(D.alpine)return;
  C.roads.forEach(function(r){
    if(r.k>1)return;var p=r.c=roadCurve(r.p),n=p.length,h=p.map(function(a){return bridgeAt(a[0],a[1])?null:cityY(a[0],a[1]);}),half=r.k?3:5.7,full=half+g*0.55,end=full+g*1.1,reach=Math.ceil(end/g);
    for(z=0;z<3;z++){var o=h.slice();for(i=1;i<n-1;i++){if(h[i]===null)continue;var sum=0,w=0;for(j=-3;j<4;j++){var v=o[clamp(i+j,0,n-1)],e=4-Math.abs(j);if(v!==null){sum+=v*e;w+=e;}}h[i]=lerp(sum/w,o[i],i<3?1-i/3:n-1-i<3?1-(n-1-i)/3:0);}}
    for(i=0;i<n;i++){if(h[i]===null||h[i]<0.8)continue;var ci=Math.round((p[i][0]-D.x0)/g),cj=Math.round((p[i][1]-D.y0)/g);
      for(j=Math.max(1,cj-reach);j<=Math.min(ny-2,cj+reach);j++)for(k=Math.max(1,ci-reach);k<=Math.min(nx-2,ci+reach);k++){
        var d=Math.hypot(D.x0+k*g-p[i][0],D.y0+j*g-p[i][1]);if(d>end)continue;
        var a=1-smooth(full,end,d),b=a*a/(1+d*d*0.12),x=j*nx+k;W[x]+=b;S[x]+=b*h[i];if(a>M[x])M[x]=a;}}
  });
  for(i=0;i<W.length;i++)if(W[i]>0&&C.h[i]>0.6*q&&!(C.k&&C.k[i]===6))C.h[i]=Math.max(0.5*q,Math.round(lerp(C.h[i],S[i]/W[i]*q,M[i])));
}
/* where the ground between two rows of the road would still show through, the road is lifted over it */
function coverGround(P,from,cols){
  var rows=(P.length/3-from)/cols,i,c,u,v;
  for(i=0;i<rows-1;i++)for(c=0;c<cols-1;c++){var a=(from+i*cols+c)*3,b=a+3,d=a+cols*3,e=d+3,up=0;
    for(u=0;u<=1;u+=0.25)for(v=0;v<=1;v+=0.25){var x=lerp(lerp(P[a],P[b],u),lerp(P[d],P[e],u),v),y=-lerp(lerp(P[a+2],P[b+2],u),lerp(P[d+2],P[e+2],u),v)-CITY_S0,
      s=u+v<=1?P[a+1]+(P[b+1]-P[a+1])*u+(P[d+1]-P[a+1])*v:P[e+1]+(P[d+1]-P[e+1])*(1-u)+(P[b+1]-P[e+1])*(1-v);up=Math.max(up,cityY(x,y)+0.05-s);}
    if(up>0){up=Math.min(up,0.6);P[a+1]+=up;P[b+1]+=up;P[d+1]+=up;P[e+1]+=up;}}
}
function gridY(a,nx,ny,x0,y0,g,q,x,y){
  var u=clamp((x-x0)/g,0,nx-1.001),v=clamp((y-y0)/g,0,ny-1.001),i=Math.floor(u),j=Math.floor(v),k=j*nx+i;u-=i;v-=j;
  var a0=a[k],b=a[k+1],c=a[k+nx],d=a[k+nx+1];
  return (u+v<1?a0+(b-a0)*u+(c-a0)*v:d+(c-d)*(1-u)+(b-d)*(1-v))/q;
}
function cityY(x,y){
  var D=CITY_DATA,C=CITY;
  if(D.br){var b=bridgeAt(x,y);if(b)return b.y;}
  if(x>=D.x0&&y>=D.y0&&x<=D.x0+D.g*(D.nx-1)&&y<=D.y0+D.g*(D.ny-1))return gridY(C.h,D.nx,D.ny,D.x0,D.y0,D.g,D.q||50,x,y);
  if(D.mh&&x>=D.mx0&&y>=D.my0&&x<=D.mx0+D.mg*(D.mnx-1)&&y<=D.my0+D.mg*(D.mny-1))return gridY(C.mh,D.mnx,D.mny,D.mx0,D.my0,D.mg,D.mq,x,y);
  return gridY(C.ch,D.cnx,D.cny,D.cx0,D.cy0,D.cg,D.cq||10,x,y);
}
/* ---- what stops you: walls, water and the edge of the map ---- */
function insideHouse(x,y){
  var l=CITY.inCell[Math.floor(x/20)*4096+Math.floor(y/20)];if(!l)return null;
  for(var n=0;n<l.length;n++){var p=l[n].p,on=false;
    for(var i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])on=!on;
    if(on&&!lets(l[n]))return l[n];}
  return null;
}
function wallGap(x,y,r){ /* nearest wall within r: distance and the way out */
  var best=null,bd=r;
  cellsOver(x-r,y-r,x+r,y+r,function(k){var l=CITY.edges[k];if(l)for(var i=0;i<l.length;i++){var e=l[i];if((e[4].hoof||e[4].z0!==undefined)&&lets(e[4]))continue;var ex=e[2]-e[0],ey=e[3]-e[1],
    t=clamp(((x-e[0])*ex+(y-e[1])*ey)/(ex*ex+ey*ey),0,1),dx=x-e[0]-ex*t,dy=y-e[1]-ey*t,d=Math.hypot(dx,dy);
    if(d<bd&&d>1e-4){bd=d;best=[d,dx/d,dy/d];}}});
  return best;
}
function cityFree(x,y,r){return dryAt(x,y)&&!insideHouse(x,y)&&!wallGap(x,y,r);}
function cityMove(s0,x0){ /* keep the player out of walls and water; slides along them */
  var x=state.dx,y=state.s-CITY_S0,ox=x0,oy=s0-CITY_S0,r=state.veh?VEH[state.veh.kind].r:state.mounted?1.0:0.45,D=CITY_DATA,hit=false,i;
  var bx0=D.x0+14,bx1=D.x0+D.g*(D.nx-1)-14,by0=D.y0+14,by1=D.y0+D.g*(D.ny-1)-14;
  if(x<bx0||x>bx1||y<by0||y>by1){x=clamp(x,bx0,bx1);y=clamp(y,by0,by1);if(state.speed>1)emitSim('edge',{});state.speed*=0.9;}
  state.hoofIn=null;var hz=(state.mounted||state.veh)&&insideHouse(ox,oy);if(hz&&hz.hoof)state.hoofIn=hz;
  for(i=0;i<3;i++){var g=wallGap(x,y,r);if(!g)break;x+=g[1]*(r-g[0]+0.01);y+=g[2]*(r-g[0]+0.01);
    var into=-(Math.sin(state.rel)*g[1]+Math.cos(state.rel)*g[2]);if(into>0.1){hit=into*0.6;
      var tw=Math.sin(state.rel)*g[2]-Math.cos(state.rel)*g[1];state.rel+=(tw>0?-1:1)*(0.012+0.03*into);}}      /* a wall turns you along it, so nobody gets stuck on a corner */
  if(insideHouse(x,y)){x=ox;y=oy;hit=1;}
  if(CITY_DATA.br&&(i=bridgeAt(ox,oy))&&i.t*i.L>1&&(1-i.t)*i.L>1){ /* rails on a bridge */
    var bb=i.b,bl=i.L,ux=(bb[2]-bb[0])/bl,uy=(bb[3]-bb[1])/bl,of=(x-bb[0])*uy-(y-bb[1])*ux,mxo=bb[4]/2-0.45;if(Math.abs(of)>mxo){var cf=clamp(of,-mxo,mxo)-of;x+=uy*cf;y-=ux*cf;hit=hit||0.3;}}
  if(!dryAt(x,y)){ /* the shore */
    if(dryAt(x,oy))y=oy;else if(dryAt(ox,y))x=ox;else{x=ox;y=oy;}hit=hit||0.6;}
  if(state.speed>0.2){ /* too steep to climb */
    var up=cityY(x+Math.sin(state.rel)*2,y+Math.cos(state.rel)*2)-cityY(x,y);if(Math.abs(up)>1.7&&(up>0||!isAlpine()&&up<-2.6)&&!(!isAlpine()&&nearestStreet(x,y).d<3.4)){x=ox;y=oy;hit=1;state.speed=Math.min(state.speed,2);}}
  if(hit)state.speed*=1-0.12*hit;
  state.dx=x;state.s=y+CITY_S0;
}
function lets(b){ /* some walls only stop some of us: hoof = horses and wheels, z0..z1 = only on that floor */
  if(b.hoof)return !(state.mounted||state.veh)||state.hoofIn===b;
  if(b.z0===undefined)return false;var f=footY();return f<b.z0-0.9||f>b.z1-0.3;
}

function cityRay(ax,ay,ah,bx,by,bh){ /* 0..1: how far you see from a to b before a wall */
  var t=1,rx=bx-ax,ry=by-ay;
  cellsOver(Math.min(ax,bx),Math.min(ay,by),Math.max(ax,bx),Math.max(ay,by),function(k){var l=CITY.edges[k];if(l)for(var i=0;i<l.length;i++){
    var e=l[i],sx=e[2]-e[0],sy=e[3]-e[1],q=rx*sy-ry*sx;if(Math.abs(q)<1e-6)continue;
    var u=((e[0]-ax)*sy-(e[1]-ay)*sx)/q,v=((e[0]-ax)*ry-(e[1]-ay)*rx)/q;
    if(u>0&&u<t&&v>=0&&v<=1&&ah+(bh-ah)*u<e[4].top+0.4)t=u;}});
  return t;
}
function cityCamera(v,gy){ /* pull the camera in front of any house in the way */
  var ax=state.dx,ay=state.s-CITY_S0,t=cityRay(ax,ay,gy+2.6,v.x,-v.z-CITY_S0,v.y),l=Math.hypot(v.x-ax,-v.z-CITY_S0-ay);
  if(t<1){t=Math.max(0.12,t-0.7/Math.max(l,0.7));v.x=ax+(v.x-ax)*t;v.z=-(state.s)+(v.z+state.s)*t;v.y=lerp(gy+4.2,v.y,t);}
}
/* ---- finding the way ---- */
function setGoal(x,y,kind){ /* the way from everywhere to the street corner nearest this spot; kind: 0 main roads only, 3 any path */
  var C=CITY,N=C.nodes,cost=[1,1.35,1.9,2.3],goal=0,gd=1e9;N.forEach(function(n,i){n.c=1e9;n.l=0;n.to=-1;if(!n.n.some(function(e){return e[2]<=kind;}))return;var d=Math.hypot(n.x-x,n.y-y);if(d<gd){gd=d;goal=i;}});
  N[goal].c=0;C.goal=goal;var heap=[[0,goal]];
  while(heap.length){ /* Dijkstra with a small binary heap */
    var top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;for(var i=0;;){var m=2*i+1;if(m>=heap.length)break;if(m+1<heap.length&&heap[m+1][0]<heap[m][0])m++;if(heap[m][0]>=heap[i][0])break;var t=heap[i];heap[i]=heap[m];heap[m]=t;i=m;}}
    var u=N[top[1]];if(top[0]>u.c)continue;
    u.n.forEach(function(e){var v=N[e[0]],c=u.c+e[1]*cost[e[2]];if(c<v.c-1e-6){v.c=c;v.l=u.l+e[1];v.to=top[1];
      heap.push([c,e[0]]);for(var i=heap.length-1;i>0;){var q=(i-1)>>1;if(heap[q][0]<=heap[i][0])break;var t=heap[i];heap[i]=heap[q];heap[q]=t;i=q;}}});
  }
  C.tip=null;cityRoute=null;
}
function wayBetween(a,b){ /* a line along the streets from a to b; the goal stays what it was */
  var g=CITY.nodes[CITY.goal];setGoal(b[0],b[1],0);var l=routeFrom(a[0],a[1],1e9);setGoal(g.x,g.y,3);return l;
}
function nearestStreet(x,y){ /* looks in rings of squares around you, nearest first */
  var C=CITY,b=null,bd=1e9,ci=Math.floor(x/60),cj=Math.floor(y/60);
  for(var r=0;r<130&&(r-1)*60<bd;r++)for(var i=-r;i<=r;i++)for(var j=-r;j<=r;j+=(Math.abs(i)===r||!r)?1:2*r){
    var l=C.segGrid[(ci+i)*4096+cj+j];if(l)for(var n=0;n<l.length;n++){var g=l[n],p=C.nodes[g[0]],q=C.nodes[g[1]],ex=q.x-p.x,ey=q.y-p.y,
      t=clamp(((x-p.x)*ex+(y-p.y)*ey)/(ex*ex+ey*ey),0,1),d=Math.hypot(p.x+ex*t-x,p.y+ey*t-y);
      if(d<bd&&(p.to>=0||g[0]===C.goal)){bd=d;b={g:g,t:t,d:d,x:p.x+ex*t,y:p.y+ey*t};}}}
  return b;
}
function routeFrom(x,y,max){ /* [[x,y,metres travelled]...] along streets to the edge of town */
  var N=CITY.nodes,b=nearestStreet(x,y),p=N[b.g[0]],q=N[b.g[1]],dp=Math.hypot(p.x-b.x,p.y-b.y),dq=Math.hypot(q.x-b.x,q.y-b.y),f=[1,1.35,1.9,2.3][b.g[3]];
  var n=p.c+dp*f<q.c+dq*f?b.g[0]:b.g[1],l=n===b.g[0]?dp:dq,out=[[b.x,b.y,0]];
  if(l>0.05)out.push([N[n].x,N[n].y,l]);
  while(N[n].to>=0&&l<max){var m=N[n].to;l+=Math.hypot(N[n].x-N[m].x,N[n].y-N[m].y);n=m;out.push([N[n].x,N[n].y,l]);}
  var tip=CITY.tip;if(tip&&n===CITY.goal&&l<max){l+=Math.hypot(tip[0]-N[n].x,tip[1]-N[n].y);out.push([tip[0],tip[1],l]);out.left=l;return out;}   /* the last steps, off the street, to somebody */
  out.left=l+N[n].l;return out;
}
function along(r,d){ /* point and heading, d metres along a route */
  d=clamp(d,0,r[r.length-1][2]);var i=1;while(i<r.length-1&&r[i][2]<d)i++;
  if(r.length<2)return {x:r[0][0],y:r[0][1],h:0};
  var a=r[i-1],b=r[i],t=(d-a[2])/Math.max(0.001,b[2]-a[2]);
  return {x:lerp(a[0],b[0],t),y:lerp(a[1],b[1],t),h:Math.atan2(b[0]-a[0],b[1]-a[1])};
}
function mainAt(d,off,line){ /* a spot beside the main road (or another line): d metres from the start, off = metres to the right */
  line=line||CITY.main;var a=along(line,d-2.5),b=along(line,d+2.5),q=along(line,d),h=Math.atan2(b.x-a.x,b.y-a.y);
  return {s:q.y+CITY_S0-Math.sin(h)*(off||0),dx:q.x+Math.cos(h)*(off||0),h:h};
}
/* ---- the ground ---- */
function cityGroundColor(k,x,y,c){
  var n=vnoise(x*0.05,y*0.05),m=vnoise(x*0.17+9,y*0.17);
  if(k===1)c.setHex(0xa99c88).lerp(_cg.setHex(0x8f8a80),n);
  else if(k===2)c.setHex(0xa8946c).lerp(_cg.setHex(0x8d9a58),n*0.8);
  else if(k===3)c.setHex(0xb09a70).lerp(_cg.setHex(0x86984e),n);
  else if(k===4)c.setHex(0xc9a850).lerp(_cg.setHex(0x86a04a),m>0.5?1:0.25);
  else if(k===5)c.setHex(0x4e6b3a).lerp(_cg.setHex(0x6d8547),m);
  else c.setHex(0x7f9a4c).lerp(_cg.setHex(0xa3a35a),n*0.7);
  return c;
}
var _cg=new THREE.Color();
/* ================= SIMPLER FAR AWAY =================
   LODS: things with several degrees of detail. Each record is {x,y (its middle), r (half its size), at:[distances], set(level)}.
   lodFrame() runs a few times a second and calls set() only when the level changes. */
var LODS=[];
function addLod(x,y,r,at,set){LODS.push({x:x,y:y,r:r,at:at,set:set,l:-1});}
function lodFrame(){
  var x=state.dx,y=state.s-CITY_S0,near=quality.level>=2?0.6:1;   /* a slow computer changes to the simple shapes sooner */
  LODS.forEach(function(q){var d=(Math.hypot(q.x-x,q.y-y)-q.r)/near,l=0;while(l<q.at.length&&d>q.at[l]-(q.l>l?q.at[l]*0.06:0))l++;if(l!==q.l){q.l=l;q.set(l);}});   /* 6% of slack, so nothing flickers on the line */
}
/* a full square of ground as three lists of triangles: every point, every 2nd, every 4th; skirts hide the seams between neighbours */
function groundLevels(geo,P,w,h,x,y,g){
  var N=P.length/3,I=[],part=[],A=geo.attributes,names=Object.keys(A),lines=[[0,1,w],[(h-1)*w,1,w],[0,w,h],[w-1,w,h]],edge=[],n=N;
  lines.forEach(function(e){edge.push(n);n+=e[2];});
  names.forEach(function(k){var z=A[k].itemSize,o=new Float32Array(n*z);o.set(A[k].array);lines.forEach(function(e,q){for(var i=0;i<e[2];i++)for(var c=0;c<z;c++)o[(edge[q]+i)*z+c]=A[k].array[(e[0]+i*e[1])*z+c]-(k==='position'&&c===1?g*1.2:0);});geo.setAttribute(k,new THREE.BufferAttribute(o,z));});
  function steps(m,st){var o=[];for(var i=0;i<m-1;i+=st)o.push(i);o.push(m-1);return o;}
  [1,2,4].forEach(function(st){
    var X=steps(w,st),Y=steps(h,st),from=I.length,i,j;
    for(j=0;j<Y.length-1;j++)for(i=0;i<X.length-1;i++){var a=Y[j]*w+X[i],b=Y[j]*w+X[i+1],c=Y[j+1]*w+X[i],d=Y[j+1]*w+X[i+1];I.push(a,b,c,b,d,c);}
    lines.forEach(function(e,q){var S=q<2?X:Y;for(i=0;i<S.length-1;i++){var a=e[0]+S[i]*e[1],b=e[0]+S[i+1]*e[1],c=edge[q]+S[i],d=edge[q]+S[i+1];if(q===0||q===3)I.push(a,c,b,b,c,d);else I.push(a,b,c,b,d,c);}});
    part.push([from,I.length-from]);});
  geo.setIndex(I);addLod(x,y,Math.max(w,h)*g/2,[70*g,150*g],function(l){geo.setDrawRange(part[l][0],part[l][1]);});
}
/* many instances spread over the land: cut into squares, so what is behind you costs nothing, and simpler shapes far away */
function spreadOut(list,mat,near,far,cell,at){
  var by={};list.forEach(function(q){var e=q[0].elements,k=Math.floor(e[12]/cell)+','+Math.floor(-e[14]/cell);(by[k]=by[k]||[]).push(q);});
  Object.keys(by).forEach(function(k){var L=by[k],c=k.split(','),im=new THREE.InstancedMesh(near,mat,L.length);L.forEach(function(q,i){im.setMatrixAt(i,q[0]);if(q[1])im.setColorAt(i,q[1]);});im.computeBoundingSphere();world.add(im);
    addLod((+c[0]+0.5)*cell,(+c[1]+0.5)*cell-CITY_S0,cell*0.6,[at],function(l){im.geometry=l?far:near;});});
}
var OCTA=new THREE.OctahedronGeometry(1.13,0);OCTA.rotateY(0.6);
/* the graphics card forgets what is far behind you; it gets it again when you come back */
function letGo(q,m,d,far){if(d<far){q.held=true;return;}if(!q.held||d<far+150)return;q.held=false;if(m.isInstancedMesh)m.dispose();else m.geometry.dispose();}
function gridTiles(a,kinds,nx,ny,x0,y0,g,q,T,skip,mat){
  for(var tj=0;tj<ny-1;tj+=T)for(var ti=0;ti<nx-1;ti+=T){
    var w=Math.min(T,nx-1-ti)+1,h=Math.min(T,ny-1-tj)+1,P=[],N=[],C=[],U=[],I=[],c=new THREE.Color(),i,j,v=new THREE.Vector3(),wet=true,TR=CITY_DATA.valley?[]:null,rel=CITY_DATA.alpine||CITY_DATA.valley;
    for(j=0;j<h;j++)for(i=0;i<w;i++){
      var gi=ti+i,gj=tj+j,k=gj*nx+gi,x=x0+gi*g,y=y0+gj*g;P.push(x,a[k]/q,-(y+CITY_S0));
      var l=a[k-(gi>0?1:0)],r=a[k+(gi<nx-1?1:0)],d=a[k-(gj>0?nx:0)],u=a[k+(gj<ny-1?nx:0)];
      v.set((l-r)/q,2*g,(u-d)/q).normalize();N.push(v.x,v.y,v.z);
      if(TR)TR.push(kinds[k]===4?1:kinds[k]===5?-1:0);if(CITY_DATA.alpine)alpineColor(x,y,v.y,a[k]/q,c);else if(CITY_DATA.valley)valleyColor(kinds[k],x,y,v.y,a[k]/q,c);else cityGroundColor(kinds[k],x,y,c);if(g>20&&!CITY_DATA.alpine&&!CITY_DATA.valley){var sl=smooth(0.2,0.5,1-v.y);c.lerp(_cg.setHex(0x8a7a58),sl*0.5);}C.push(c.r,c.g,c.b);U.push(x/6,(rel?y+a[k]/q:y)/6);
    }
    for(j=0;j<h-1;j++)for(i=0;i<w-1;i++){
      if(skip&&skip(x0+(ti+i)*g,y0+(tj+j)*g))continue;
      var e=j*w+i;if(!rel&&P[e*3+1]<-1&&P[(e+1)*3+1]<-1&&P[(e+w)*3+1]<-1&&P[(e+w+1)*3+1]<-1)continue;
      I.push(e,e+1,e+w,e+1,e+w+1,e+w);}
    if(!I.length)continue;
    var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(TR)geo.setAttribute('terr',new THREE.Float32BufferAttribute(TR,1));
    if(rel&&!mat.flatShading&&I.length===(w-1)*(h-1)*6)groundLevels(geo,P,w,h,x0+(ti+(w-1)/2)*g,y0+(tj+(h-1)/2)*g,g);else geo.setIndex(I);
    var m=mirrored(new THREE.Mesh(geo,mat));m.receiveShadow=true;world.add(m);
  }
}
/* high ground close up: the grain is laid on from three sides, so cliffs do not smear, and the snow has a real edge */
/* snB: the real height of this map's zero, so the snow line is at 4,510 m on every map */
var SNOW_BASE={value:3500};
var CRAG_V='varying vec3 vWP;varying vec3 vWN;\n',CRAG_V2='#include <begin_vertex>\nvWP=position;vWN=normal;';
function cragMap(snowy){return 'vec3 cn=abs(normalize(vWN));vec3 cw=cn*cn*cn*cn;cw/=cw.x+cw.y+cw.z;'
  +'vec3 g1=texture2D(map,vWP.zy*vec2(.017,.034)).rgb*cw.x+texture2D(map,vWP.xz*.03).rgb*cw.y+texture2D(map,vWP.xy*vec2(.017,.034)).rgb*cw.z;'
  +'float g2=texture2D(map,vWP.xz*.0041+vWP.y*.003).g;float steep=1.-smoothstep(.55,.86,cn.y);'
  +'float ck=smoothstep(.30,.52,g1.g/(g2+.25));vec3 dt=mix(vec3(.72+.5*g1.g),vec3(.42+.75*ck),steep);diffuseColor.rgb*=dt*(.78+.45*g2);'
  +'if(steep>.01){float r1=tri(rkT,vWP*.05,cw).b,r2=tri(rkT,vWP*.0085+.4,cw).b;diffuseColor.rgb*=mix(1.,.45+.62*r1+.62*r2,steep);}'
  +(snowy?'float sn=min((vWP.y+snB-4510.)/560.,1.05+(vWP.y+snB-4900.)*.00022)+(g2-.62)*2.6+(g1.g-.6)*1.1+(cn.y-.8)*3.;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.80,.86,.97),vec3(.95,.95,.98),smoothstep(.35,.8,g2+.35*(g1.g-.5))),smoothstep(.0,.16,sn));':'');}
function cragMaterial(snowy){
  var m=new THREE.MeshLambertMaterial({vertexColors:true,map:grainTex});
  m.onBeforeCompile=function(s){s.vertexShader=CRAG_V+s.vertexShader.replace('#include <begin_vertex>',CRAG_V2);
    s.uniforms.snB=SNOW_BASE;s.uniforms.plain=PLAIN;s.uniforms.rkT={value:closeTexture()};s.fragmentShader=CRAG_V+'uniform float snB;uniform sampler2D rkT;\n'+TRI+s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>','#include <color_fragment>\n'+cragMap(snowy));};
  return m;
}
function peakMaterial(){ /* real peaks: first light catches the summits while the valley is still dark */
  var m=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,map:grainTex});
  m.onBeforeCompile=function(s){s.uniforms.rs=DAYN.rs;s.uniforms.line=DAYN.line;s.uniforms.warm=DAYN.warm;s.uniforms.gold=DAY.snowLit;
    s.vertexShader=CRAG_V+s.vertexShader.replace('#include <begin_vertex>',CRAG_V2);
    s.uniforms.snB=SNOW_BASE;s.uniforms.plain=PLAIN;s.uniforms.rkT={value:closeTexture()};s.fragmentShader=CRAG_V+'uniform float snB;uniform sampler2D rkT;uniform vec3 rs;uniform float line;uniform float warm;uniform vec3 gold;\n'+TRI+s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>','#include <color_fragment>\n'+cragMap(true)).replace('#include <opaque_fragment>',
      'float ly=line*4200.+3800.-snB;float up=smoothstep(ly-250.,ly+350.,vWP.y);vec3 wn=normalize(cross(dFdx(vWP),dFdy(vWP)));float gl=max(dot(wn,rs),0.);'
      +'outgoingLight=mix(outgoingLight,diffuseColor.rgb*pow(gold,vec3(2.4))*(.3+.95*gl),up*warm*.92*smoothstep(0.,.4,gl));\n#include <opaque_fragment>');};
  return m;
}
function buildCityGround(){
  var C=loadCity(),D=CITY_DATA;if(!grainTex)grainTex=noiseTexture(256,150,300,true,8);
  var m=new THREE.MeshLambertMaterial({vertexColors:true,map:grainTex}),x1=D.x0+D.g*(D.nx-1),y1=D.y0+D.g*(D.ny-1);
  SNOW_BASE.value=D.base||ZONE.base||0;
  if(D.valley)m=closeUp(fieldMaterial(),1,1.7);else if(D.alpine)m=closeUp(cragMaterial(true),1,1.2);
  if(D.tile){startTiles();buildMid();buildTurf();gridTiles(C.ch,C.ck,D.cnx,D.cny,D.cx0,D.cy0,D.cg,D.cq,40,function(x,y){return x>=D.x0&&x<x1&&y>=D.y0&&y<y1;},m);buildFar();return;}
  gridTiles(C.h,C.k,D.nx,D.ny,D.x0,D.y0,D.g,D.q||50,50,null,m);
  if(D.mh){var mx=D.mx0+D.mg*(D.mnx-1),my=D.my0+D.mg*(D.mny-1);
    gridTiles(C.mh,C.mk,D.mnx,D.mny,D.mx0,D.my0,D.mg,D.mq,40,function(x,y){return x>=D.x0&&x<x1&&y>=D.y0&&y<y1;},m);
    gridTiles(C.ch,C.ck,D.cnx,D.cny,D.cx0,D.cy0,D.cg,D.cq,60,function(x,y){return x>=D.mx0&&x<mx&&y>=D.my0&&y<my;},peakMaterial());return;}
  gridTiles(C.ch,C.ck,D.cnx,D.cny,D.cx0,D.cy0,D.cg,D.cq||10,40,function(x,y){return x>=D.x0&&x<x1&&y>=D.y0&&y<y1;},D.alpine?peakMaterial():m);
}
/* ---- streets: ribbons laid on the ground ---- */
function smoothLine(p,n){for(;n>0;n--){var o=[p[0]];for(var i=0;i<p.length-1;i++){var a=p[i],b=p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=Math.min(0.25,5/Math.max(l,0.01));
  o.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)],[lerp(b[0],a[0],t),lerp(b[1],a[1],t)]);}o.push(p[p.length-1]);p=o;}return p;}
function resample(p,step){var o=[p[0].slice(0,2)],i,k;for(i=1;i<p.length;i++){var a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/step));if(l<0.02)continue;
  for(k=1;k<=n;k++)o.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)]);}return o;}
function ribbon(out,line,offs,lift,vScale,col,l0){
  var n=line.length,l=l0||0,b0=out.P.length/3,W=offs.length;
  for(var i=0;i<n;i++){
    var a=line[Math.max(0,i-1)],b=line[Math.min(n-1,i+1)],tx=b[0]-a[0],ty=b[1]-a[1],m=Math.hypot(tx,ty)||1,q=line[i];if(i)l+=Math.hypot(q[0]-line[i-1][0],q[1]-line[i-1][1]);
    for(var c=0;c<W;c++){var x=q[0]+ty/m*offs[c],y=q[1]-tx/m*offs[c];
      out.P.push(x,cityY(x,y)+lift,-(y+CITY_S0));out.N.push(0,1,0);out.U.push(vScale?c/(W-1):x/4,vScale?l*vScale:y/4);if(col)out.C.push(col.r,col.g,col.b);
      if(i<n-1&&c<W-1){var e=b0+i*W+c;out.I.push(e,e+1,e+W,e+1,e+W+1,e+W);}}
  }
  return l;
}
function geoOf(o){var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.N,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(o.U,2));if(o.C.length)g.setAttribute('color',new THREE.Float32BufferAttribute(o.C,3));g.setIndex(o.I);return g;}
function newGeo(){return {P:[],N:[],U:[],C:[],I:[]};}
function buildCityRoads(){
  if(tiled())return;
  var small={},big={},cols=[0,0x9a948a,0x9c835c,0xb9a98c].map(function(h){return new THREE.Color(h);});
  CITY.roads.forEach(function(r){
    var vl=isValley(),p=r.c?resample(r.c,vl?2:5):resample(smoothLine(r.p,1),vl?2:5),T=360,o=[],cur=null,list=r.k===0?big:small,off=r.k===0?[-5.7,-2.8,0,2.8,5.7]:vl?[-r.w/2,-r.w/6,r.w/6,r.w/2]:[-r.w/2,0,r.w/2];
    /* cut long roads at tile edges, so tiles out of view cost nothing */
    p.forEach(function(q,i){var k=Math.floor(q[0]/T)+','+Math.floor(q[1]/T);if(!cur||cur.k!==k){if(cur)cur.p.push(q);cur={k:k,p:[q]};o.push(cur);}else cur.p.push(q);});
    var l0=0;o.forEach(function(c){if(c.p.length<2)return;l0=ribbon(list[c.k]=list[c.k]||newGeo(),c.p,off,r.k===0?0.1:(vl?0.1:r.k===1?0.07:0.045),r.k===0?1/36:0,r.k===0?null:cols[r.k],l0);});
  });
  var mb=new THREE.MeshLambertMaterial({map:roadTexture(),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),
    ms=new THREE.MeshLambertMaterial({vertexColors:true,map:grainTex,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
  [[small,ms,1],[big,mb,2]].forEach(function(q){Object.keys(q[0]).forEach(function(k){var m=new THREE.Mesh(geoOf(q[0][k]),q[1]);m.receiveShadow=true;m.renderOrder=q[2];world.add(m);});});
}
/* ---- houses: real footprints, with fronts I designed ---- */
function facadeTexture(){ /* 8 windows wide, 6 floors, then 2 rows of shops. 1 cell = 3 x 3 m */
  var cv=document.createElement('canvas');cv.width=cv.height=1024;var x=cv.getContext('2d'),r=mulberry32(31),i,j,k;
  var ev=document.createElement('canvas');ev.width=ev.height=1024;var e=ev.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,1024,1024); /* what shines at night */
  x.fillStyle='#f4efe6';x.fillRect(0,0,1024,1024);
  for(i=0;i<5200;i++){x.fillStyle=r()<0.5?'rgba(90,70,50,.05)':'rgba(255,255,255,.12)';x.fillRect(r()*1024,r()*1024,2+r()*10,2+r()*18);}
  /* rows of brick, faint enough to work under every colour of wall */
  for(j=256;j<1024;j+=8)for(i=-1;i<43;i++){x.fillStyle='rgba('+(r()<0.5?'70,34,20,':'255,214,180,')+(0.05+r()*0.13).toFixed(2)+')';x.fillRect(i*24+(j/8%2)*12+1,j+1,22,6.4);}
  for(j=2;j<8;j++){var Y=j*128;
    x.fillStyle='rgba(120,100,80,.34)';x.fillRect(0,Y+122,1024,6);x.fillStyle='rgba(255,255,255,.55)';x.fillRect(0,Y+116,1024,6);
    for(i=0;i<8;i++){var X=i*128,t=(i+j*3)%5,lit=r()<0.2;   /* lit: only after dark, see e */
      var w=t===3?84:58,h=t===4?92:62,wx=X+64-w/2,wy=Y+(t===4?22:26);
      x.fillStyle='rgba(60,40,30,.25)';x.fillRect(wx-6,wy+h+4,w+16,5);
      var wd=(i+j)%3?'#5c3622':'#75462b';x.fillStyle=wd;x.fillRect(wx-7,wy-7,w+14,h+14);x.fillRect(wx-17,wy-13,w+34,8);x.fillRect(wx-14,wy+h+5,w+28,7); /* carved wood: a wide lintel and sill */
      x.fillStyle='#a87145';for(k=0;k<(w+30)/8;k++)x.fillRect(wx-15+k*8,wy-11,4,4);
      var g=x.createLinearGradient(0,wy,0,wy+h);g.addColorStop(0,'#a9bccb');g.addColorStop(1,'#61737f');
      x.fillStyle=g;x.fillRect(wx,wy,w,h);
      if(lit||(i*7+j*11)%9<3){var eg=e.createLinearGradient(0,wy,0,wy+h);eg.addColorStop(0,'#ffcf80');eg.addColorStop(1,'#d07c30');e.fillStyle=eg;e.fillRect(wx,wy,w,h);e.fillStyle='#000';e.fillRect(wx+w/2-2,wy,4,h);}
      x.fillStyle='#5c3622';x.fillRect(wx+w/2-2,wy,4,h);if(t!==4)x.fillRect(wx,wy+h*0.32,w,3);
      if(t===1){x.strokeStyle='rgba(40,34,34,.75)';x.lineWidth=2;for(k=1;k<6;k++){x.beginPath();x.moveTo(wx+w*k/6,wy);x.lineTo(wx+w*k/6,wy+h);x.stroke();}}
      if(t===4){x.fillStyle='#5b6a74';for(k=0;k<9;k++)x.fillRect(wx-14+k*(w+28)/8.6,wy+h-30,3,34);x.fillRect(wx-16,wy+h-32,w+32,4);}
      if(r()<0.13){x.fillStyle=['#c74d3c','#3f7fb0','#e6b13e'][k%3];x.fillRect(wx-2,wy+h-24,20,26);x.fillStyle='#f2f0ea';x.fillRect(wx+20,wy+h-22,18,20);}
    }}
  var night2=[];
  for(j=0;j<2;j++)for(i=0;i<8;i++){var X2=i*128,Y2=j*128,ty=(i*3+j*5)%4;
    x.fillStyle='#6b6157';x.fillRect(X2,Y2,128,128);
    if(ty===0){for(k=0;k<16;k++){x.fillStyle=k%2?'#4f7f92':'#5f90a3';x.fillRect(X2+8,Y2+22+k*6.4,112,6.4);}}  /* shutter down */
    else{var g2=x.createLinearGradient(0,Y2+18,0,Y2+124);g2.addColorStop(0,'#ffdf9c');g2.addColorStop(1,'#8c5a34');x.fillStyle=g2;x.fillRect(X2+8,Y2+20,112,104);if(ty)night2.push([X2+8,Y2+20]);
      if(ty===1)for(k=0;k<9;k++){x.fillStyle=['#b5273c','#e0a32e','#2f6f8f','#7a3b87','#3f8a57','#d8653a'][(k+i)%6];x.fillRect(X2+12+k*12,Y2+26,10,46+((k*37)%30));}
      if(ty===2)for(k=0;k<18;k++){x.fillStyle=['#c0392b','#f1c40f','#ecf0f1','#2e86ab','#58a55c'][(k*3+i)%5];x.fillRect(X2+14+(k%6)*17,Y2+44+((k/6)|0)*24,13,16);if(k%6===0){x.fillStyle='#5a3a26';x.fillRect(X2+10,Y2+61+((k/6)|0)*24,108,4);}}
      if(ty===3){x.fillStyle='#4a2f22';x.fillRect(X2+16,Y2+84,96,8);[30,62,94].forEach(function(q){x.fillRect(X2+q,Y2+92,5,32);});x.fillStyle='#fff4cf';[34,64,94].forEach(function(q){x.beginPath();x.arc(X2+q,Y2+38,7,0,7);x.fill();});}
    }
    x.fillStyle='rgba(30,22,18,.55)';x.fillRect(X2,Y2,8,128);x.fillRect(X2+120,Y2,8,128);x.fillStyle='#d8cdbb';x.fillRect(X2,Y2+4,128,15);}
  var t2=new THREE.CanvasTexture(cv);t2.colorSpace=THREE.SRGBColorSpace;t2.wrapS=THREE.RepeatWrapping;t2.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  e.globalAlpha=0.75;night2.forEach(function(q){e.drawImage(cv,q[0],q[1],112,104,q[0],q[1],112,104);});
  var t3=new THREE.CanvasTexture(ev);t3.colorSpace=THREE.SRGBColorSpace;t3.wrapS=THREE.RepeatWrapping;t2.night=t3;return t2;
}
function lodgeTexture(){ /* the hills: dry stone or white walls below, wooden boards above, painted window frames. Same cells as facadeTexture */
  var t=facadeTexture(),cv=t.image,x=cv.getContext('2d'),r=mulberry32(52),i,j,k,q;
  for(j=1.98;j<8;j=Math.floor(j)+1){var row=Math.round(j),Y=row===2?256:row*128,ty=row%3;
    for(i=0;i<8;i++){var X=i*128;x.save();x.beginPath();x.rect(X,Y,128,128);
      x.rect(X+26,Y+22,76,row&&84);x.clip('evenodd');
      if(ty===1){x.fillStyle='#8b8377';x.fillRect(X,Y,128,128);for(k=0;k<8;k++)for(q=-1;q<5;q++){var g=130+r()*62|0;x.fillStyle='rgb('+(g+8)+','+g+','+(g-14)+')';x.fillRect(X+q*30+(k%2)*14+r()*4,Y+k*16+1,26+r()*4-2,13.5);}}
      else if(ty===2){for(k=0;k<8;k++){var b=112+r()*26|0;x.fillStyle='rgb('+(b+26)+','+(b-14)+','+(b-52)+')';x.fillRect(X,Y+k*16,128,15);x.fillStyle='#4c2f1c';x.fillRect(X,Y+k*16+15,128,1.4);}}
      else{x.fillStyle='#efe6d6';x.fillRect(X,Y,128,128);x.fillStyle='#b5673d';x.fillRect(X,Y+92,128,36);}
      x.restore();x.strokeStyle=['#2f6d9c','#8a4a24','#2f7d6b'][ty];x.lineWidth=7;x.strokeRect(X+29,Y+23,70,(i+row*3)%5===4?88:68);
    }}
  x.fillStyle='#f4efe6';x.fillRect(0,256,16,128);   /* the plain bit that roofs and awnings use */
  t.needsUpdate=true;return t;
}
var HPAINT=[0xf0dcc0,0xe9cfa0,0xc08a72,0xd9a07c,0xb98268,0xb07a64,0xe3b878,0xf3ead8,0xc08a72,0xe8e0d2,0xd9b08a,0xc9b8a0],HROOF=[0x9f978b,0xa35a42,0xb0a698,0xa35a42,0x8a5442,0x9a5f48];
/* builds one house into o (walls, roof) and fineOf() (shop front, awnings, balconies); r = its own dice, sq = signs, tank = water tanks */
function housePart(b,r,o,fineOf,sq,tank){
  if(b.gone||b.kit)return;
  var c=new THREE.Color(),rc=new THREE.Color(),paints=HPAINT,roofs=HROOF,p=b.p,n=p.length,i;
  function quad(o,a,b,y0a,y0b,y1a,y1b,n,u0,u1,v0,v1,q){var e=o.P.length/3;
    o.P.push(a[0],y0a,-(a[1]+CITY_S0),b[0],y0b,-(b[1]+CITY_S0),b[0],y1b,-(b[1]+CITY_S0),a[0],y1a,-(a[1]+CITY_S0));
    for(var i=0;i<4;i++){o.N.push(n[0],n[2]||0,-n[1]);o.C.push(q.r,q.g,q.b);}o.U.push(u0,v0,u1,v0,u1,v1,u0,v1);o.I.push(e,e+1,e+2,e,e+2,e+3);}
    c.setHex(paints[Math.floor(r()*paints.length)]).multiplyScalar(0.86+r()*0.2);
    var old=!isValley()&&!isAlpine()&&n===4&&Math.min(Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),Math.hypot(p[2][0]-p[1][0],p[2][1]-p[1][1]))>3.6&&r()<0.8;   /* an old brick house with a tiled roof */
    if(old)c.setHex([0xc08a72,0xb07a64,0xcf9a7c,0xb98268,0xe3bc84,0xf3e9d8,0xf3e9d8,0xdcae86,0xc9b8a0][Math.floor(r()*9)]);
    var hill=isValley()||isAlpine();if(hill)c.setHex([0xffffff,0xf4e8d4,0xe9f1f4,0xf6dfc0][Math.floor(r()*4)]);
    var row=Math.floor(r()*(7-b.f)),bay=Math.floor(r()*8);
    for(i=0;i<n;i++){
      var a=p[i],d=p[(i+1)%n],ex=d[0]-a[0],ey=d[1]-a[1],l=Math.hypot(ex,ey);if(l<0.05)continue;
      var nr=[ey/l,-ex/l],nb=Math.max(1,Math.round(l/3)),u0=(bay+i*3)/8,u1=u0+nb/8;if(l<1.7)u1=u0+0.012;
      if(hill){ /* a lodge stands on a dry stone foot */
        quad(o,a,d,b.lo,b.lo,b.base+0.02,b.base+0.02,nr,u0,u1,0.38,0.38+Math.min(0.11,(b.base-b.lo)/24),rc.setHex(0xb8b2a8));
        quad(o,a,d,b.base,b.base,b.top,b.top,nr,u0,u1,row/8,row/8+(b.top-b.base)/24,c);
      }else quad(o,a,d,b.lo,b.lo,b.top,b.top,nr,u0,u1,row/8+(b.lo-b.base)/24,row/8+(b.top-b.base)/24,c);
      if(i===b.front){
        var yg=Math.max(cityY(a[0]+nr[0],a[1]+nr[1]),cityY(d[0]+nr[0],d[1]+nr[1])),f=fineOf(),a2=[a[0]+nr[0]*0.07,a[1]+nr[1]*0.07],d2=[d[0]+nr[0]*0.07,d[1]+nr[1]*0.07];
        var su=Math.floor(r()*8)/8,sv=r()<0.5?6/8:7/8,white=_cg.setHex(0xffffff);
        quad(f,a2,d2,yg-0.3,yg-0.3,yg+2.9,yg+2.9,nr,su,su+nb/8,sv+0.002,sv+0.123,white);
        var PL=0.006,PV=0.985-0.25,parts=Math.max(1,Math.round(l/5)),z;
        for(var pt=0;pt<parts;pt++){ /* awnings: sloped cloth and a hanging edge. PL,PV is a plain bit of wall in the picture */
          if(parts>2&&r()<0.25)continue;
          var aw=1.3+r()*0.5,f0=(pt+0.03)/parts,f1=(pt+0.97)/parts,tint=rc.setHex([0xc7422e,0x2e6da8,0x3f8f55,0xe0a32e,0x9a4a3a,0xd86a2c,0xe8e2d2][Math.floor(r()*7)]).multiplyScalar(0.9);
          var A=[lerp(a2[0],d2[0],f0),lerp(a2[1],d2[1],f0)],B=[lerp(a2[0],d2[0],f1),lerp(a2[1],d2[1],f1)],a3=[A[0]+nr[0]*aw,A[1]+nr[1]*aw],d3=[B[0]+nr[0]*aw,B[1]+nr[1]*aw],e=f.P.length/3;
          f.P.push(A[0],yg+3.0,-(A[1]+CITY_S0),B[0],yg+3.0,-(B[1]+CITY_S0),d3[0],yg+2.5,-(d3[1]+CITY_S0),a3[0],yg+2.5,-(a3[1]+CITY_S0));
          for(z=0;z<4;z++){f.N.push(nr[0]*0.3,0.95,-nr[1]*0.3);f.C.push(tint.r,tint.g,tint.b);f.U.push(PL,PV);}f.I.push(e,e+2,e+1,e,e+3,e+2);
          quad(f,a3,d3,yg+2.24,yg+2.24,yg+2.5,yg+2.5,nr,PL,PL,PV,PV,tint);
        }
        if(b.f>1&&l>3){var g=new THREE.Object3D(),sw=Math.min(4.8,l*0.86);g.position.set((a[0]+d[0])/2+nr[0]*0.14,yg+3.45,-((a[1]+d[1])/2+CITY_S0)-nr[1]*0.14);g.rotation.y=Math.atan2(nr[0],-nr[1]);
          sq.push({g:g,i:Math.floor(r()*14),x:0,y:0,z:0,w:sw,h:sw*0.25});}
        /* balconies */
        if(b.f>2&&r()<0.6)for(var q=2;q<b.f;q++){var by=b.base+q*3-0.05,o1=0.95,a4=[a[0]+nr[0]*o1,a[1]+nr[1]*o1],d4=[d[0]+nr[0]*o1,d[1]+nr[1]*o1],cc=rc.copy(c).multiplyScalar(0.92);
          var e2=f.P.length/3;f.P.push(a[0],by,-(a[1]+CITY_S0),d[0],by,-(d[1]+CITY_S0),d4[0],by,-(d4[1]+CITY_S0),a4[0],by,-(a4[1]+CITY_S0));
          for(z=0;z<4;z++){f.N.push(0,-0.4,0);f.C.push(cc.r*0.6,cc.g*0.6,cc.b*0.6);f.U.push(PL,PV);}f.I.push(e2,e2+1,e2+2,e2,e2+2,e2+3);
          quad(f,a4,d4,by-0.1,by-0.1,by+0.75,by+0.75,nr,PL,PL,PV,PV,cc);}
        
      }
    }
    if(hill&&n===4||old){ /* village roofs have two slopes, slate or painted tin */
      rc.setHex((isAlpine()?[0x3f78b4,0x4a86c0,0x3f78b4,0x3f8f6a,0x4a86c0,0x6f7680]:[0x6f7680,0x5f86b0,0x7c8590,0x4a7fb4,0x8c5a44,0x66707a])[Math.floor(r()*6)]).multiplyScalar(0.85+r()*0.25);if(old)rc.setHex([0x86503e,0x774638,0x925c48][Math.floor(r()*3)]);
      var l0=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),l1=Math.hypot(p[2][0]-p[1][0],p[2][1]-p[1][1]),s0=l0>=l1?0:1,A=[0,1,2,3].map(function(z){return p[(s0+z)%4];}),sp=Math.min(l0,l1),rise=Math.min(old?3.4:2.6,sp*(old?0.34:0.3)),ln=Math.max(l0,l1);
      var ul=[(A[1][0]-A[0][0])/ln,(A[1][1]-A[0][1])/ln],us=[(A[2][0]-A[1][0])/sp,(A[2][1]-A[1][1])/sp],ov=old?0.95:0.55;
      function rp(i,o,side){return [A[i][0]+ul[0]*o+us[0]*side,A[i][1]+ul[1]*o+us[1]*side];}
      var E=[rp(0,-ov,-ov),rp(1,ov,-ov),rp(2,ov,ov),rp(3,-ov,ov)],r0=[(E[0][0]+E[3][0])/2,(E[0][1]+E[3][1])/2],r1=[(E[1][0]+E[2][0])/2,(E[1][1]+E[2][1])/2],yE=b.top-rise*2*ov/sp,yR=b.top+rise;
      quad(o,E[0],E[1],yE,yE,yR,yR,[-us[0]*0.45,-us[1]*0.45,0.85],0.006,0.006,0.735,0.735,rc);
      var fx=function(a,b2,c2,d2,ya,yb,nn){var e=o.P.length/3;[[a,ya],[b2,ya],[c2,yb],[d2,yb]].forEach(function(q){o.P.push(q[0][0],q[1],-(q[0][1]+CITY_S0));o.N.push(nn[0],0.85,-nn[1]);o.C.push(rc.r,rc.g,rc.b);o.U.push(0.006,0.735);});o.I.push(e,e+1,e+2,e,e+2,e+3);};
      o.P.length-=12;o.N.length-=12;o.C.length-=12;o.U.length-=8;o.I.length-=6;
      fx(E[0],E[1],r1,r0,yE,yR,[-us[0]*0.45,-us[1]*0.45]);fx(E[2],E[3],r0,r1,yE,yR,[us[0]*0.45,us[1]*0.45]);
      [[A[3],A[0],r0,-1],[A[1],A[2],r1,1]].forEach(function(q){var e=o.P.length/3;[[q[0],b.top],[q[1],b.top],[q[2],yR-0.05]].forEach(function(v){o.P.push(v[0][0],v[1],-(v[0][1]+CITY_S0));o.N.push(ul[0]*q[3],0,-ul[1]*q[3]);o.C.push(c.r,c.g,c.b);o.U.push(0.006,0.735);});o.I.push(e,e+1,e+2);});
      return;
    }
    /* flat roof */
    var pts=p.map(function(q){return new THREE.Vector2(q[0],q[1]);}),tri=THREE.ShapeUtils.triangulateShape(pts,[]),e0=o.P.length/3;
    rc.setHex(isAlpine()?[0x3f78b4,0x4a86c0,0x3f8f6a][Math.floor(r()*3)]:b.f===1&&r()<0.5?0x7f9db3:roofs[Math.floor(r()*roofs.length)]).multiplyScalar(0.85+r()*0.25);
    p.forEach(function(q){o.P.push(q[0],b.top-0.02,-(q[1]+CITY_S0));o.N.push(0,1,0);o.C.push(rc.r,rc.g,rc.b);o.U.push(0.006,0.735);});
    tri.forEach(function(t){o.I.push(e0+t[0],e0+t[1],e0+t[2]);});
    if(b.f>1&&r()<0.55&&insideHouse(b.x,b.y)===b)tank.push([b.x,b.top,b.y]);
}
function buildHouses(){ /* the valleys: all houses at once, in tiles so that what is out of view costs nothing */
  var T=360,tiles={},fine={},r=mulberry32(77),tank=[];signQuads=[];
  CITY.houses.forEach(function(b){var key=Math.floor(b.x/T)+','+Math.floor(b.y/T);housePart(b,r,tiles[key]=tiles[key]||newGeo(),function(){return fine[key]=fine[key]||newGeo();},signQuads,tank);});
  var m=newHouseMat();
  CITY.tiles=[];
  Object.keys(tiles).forEach(function(k){var g=new THREE.Mesh(geoOf(tiles[k]),m);g.castShadow=g.receiveShadow=true;world.add(g);
    var f=null;if(fine[k]){f=new THREE.Mesh(geoOf(fine[k]),m);f.castShadow=f.receiveShadow=true;world.add(f);}
    var q=k.split(',');CITY.tiles.push({m:g,f:f,x:+q[0]*T,y:+q[1]*T,T:T});});
  world.add(tankMesh(tank));
}
function newHouseMat(){var ft=isValley()||isAlpine()?lodgeTexture():facadeTexture();return houseMat=new THREE.MeshLambertMaterial({vertexColors:true,map:ft,emissive:0xffffff,emissiveMap:ft.night,emissiveIntensity:0});}
function tankMesh(tank){ /* black water tanks on the roofs */
  var g=partGeo([[new THREE.CylinderGeometry(0.62,0.66,1.15,8),0x2b2b2e,0,0.95,0,1,1,1],[new THREE.BoxGeometry(1.5,0.4,1.5),0xb7ada0,0,0.2,0,1,1,1]]),d=new THREE.Object3D();
  var im=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({vertexColors:true}),Math.max(1,tank.length));
  im.count=tank.length;tank.forEach(function(q,i){d.position.set(q[0],q[1],-(q[2]+CITY_S0));d.rotation.y=i;d.updateMatrix();im.setMatrixAt(i,d.matrix);});if(tank.length)im.computeBoundingSphere();return im;
}
/* ================= THE MAP IN PIECES =================
   Pokhara is 6.4 km by 6.4 km, too much to draw at once. It is cut into 400 m
   tiles. Near you a tile has everything: fine ground, streets, houses, trees.
   Farther away there is only a coarse ground, a plain box for each house and
   round crowns for the forest. Tiles are built a little in every frame (see
   runTileJobs) and thrown away when you are far from them.
   Heights, streets and walls you can bump into never depend on the drawing. */
var TILE={T:400,ground:900,detail:560,dropGround:1150,dropDetail:760,far:440,file:1000,dropFile:1500};
var tileJob=null,tileU={value:new THREE.Vector2()},TM=null;   /* TM: materials and shapes the tiles share */
function tiled(){return !!(CITY_DATA&&CITY_DATA.tile);}
/* things far away shrink to nothing where the real ones stand */
function hideNear(m,a,b,extra){
  m.onBeforeCompile=function(s){s.uniforms.uP=tileU;
    s.vertexShader='uniform vec2 uP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed*=smoothstep('+a.toFixed(1)+','+b.toFixed(1)+',distance(instanceMatrix[3].xz,uP));')
      .replace('#include <uv_vertex>','#include <uv_vertex>\n'+(extra||''));};
  m.customProgramCacheKey=function(){return 'near'+a+(extra||'');};return m;
}
/* ---- grass around you: squares of 8 m that move along as you go. The same dice for each square, so the grass is there again when you come back ---- */
var TURF={S:8,N:11,n:44,im:null,at:null};
function buildTurf(){
  var T=TURF,m=sway(new THREE.MeshLambertMaterial({vertexColors:true}),'grass','transformed*=1.-smoothstep(25.,39.,distance(io.xz,uP));');
  T.im=new THREE.InstancedMesh(bladesGeo(8,0.44,0.8,0xb8b8a8,0xffffff),m,T.N*T.N*T.n);T.at=[];T.im.frustumCulled=false;T.im.receiveShadow=true;
  T.im.instanceMatrix.array.fill(0);T.im.setColorAt(0,new THREE.Color(1,1,1));world.add(T.im);
}
function turfSquare(i,j,slot){
  var T=TURF,S=T.S,r=mulberry32((i*92837111^j*689287499)>>>0),d=TURF.d=TURF.d||new THREE.Object3D(),c=TURF.c=TURF.c||new THREE.Color(),cx=(i+0.5)*S,cy=(j+0.5)*S,q=nearestStreet(cx,cy),road=q.d<q.g[2]+S,
    tk=CITY.taken.filter(function(k){return Math.hypot(k[0]-cx,k[1]-CITY_S0-cy)<k[2]+S;}),n,A=T.im.instanceMatrix.array;
  for(n=0;n<T.n;n++){
    var x=(i+r())*S,y=(j+r())*S,a=r(),sc=0.65+r()*0.75,e=n*T.N*T.N+slot,k=kindAt(x,y),h=cityY(x,y),ok=k!==1&&k!==2&&k!==6&&h>0.6&&cityFree(x,y,0.35)&&!tk.some(function(t){return Math.hypot(t[0]-x,t[1]-CITY_S0-y)<t[2];});
    if(ok&&road){q=nearestStreet(x,y);ok=q.d>q.g[2]+0.5;}
    if(!ok){for(k=0;k<16;k++)A[e*16+k]=0;continue;}
    d.position.set(x,h-0.03,-(y+CITY_S0));d.rotation.set(0,a*6.28,0);d.scale.set(sc,sc*(k===4?0.75:1),sc);d.updateMatrix();T.im.setMatrixAt(e,d.matrix);
    landColor(k,x,y,1,h,c);T.im.setColorAt(e,c.multiplyScalar(0.8+a*0.35));
  }
}
function turfDraw(){
  var T=TURF;if(!T.im||T.im.parent!==world||!isCity()||!tiled())return;
  var x=state.dx,y=state.s-CITY_S0,S=T.S,N=T.N,H=(N-1)/2,pi=Math.floor(x/S),pj=Math.floor(y/S),left=5,w,i,j;
  T.im.visible=quality.level<3&&!(state.fly&&state.fly.h-cityY(x,y)>45);if(!T.im.visible)return;
  T.im.count=N*N*(quality.level===2?T.n/2:T.n);
  for(w=0;w<=H&&left;w++)for(j=-w;j<=w&&left;j++)for(i=-w;i<=w&&left;i++){if(Math.max(Math.abs(i),Math.abs(j))!==w)continue;   /* nearest squares first */
    var a=pi+i,b=pj+j,slot=((a%N)+N)%N+N*(((b%N)+N)%N),key=a+','+b;if(T.at[slot]===key)continue;turfSquare(a,b,slot);T.at[slot]=key;left--;}
  if(left<5){T.im.instanceMatrix.needsUpdate=true;T.im.instanceColor.needsUpdate=true;}
}
function startTiles(){ /* once for every new scene */
  var C=CITY,D=CITY_DATA,i,j,n=(D.nx-1)*D.g/D.tile;tileJob=null;
  if(!C.tl){C.tl=[];C.tn=n;for(j=0;j<n;j++)for(i=0;i<n;i++)C.tl.push({i:i,j:j,x:D.x0+i*D.tile,y:D.y0+j*D.tile,houses:null,trees:null,roads:[]});cutRoads();
    C.tl.forEach(function(t){t.home=t.x<880&&t.x>-900&&t.y<1360&&t.y>-1300||C.main.some(function(q){return tileDist(t,q[0],q[1])<30;});});}
  C.tl.forEach(function(t){t.ground=t.detail=null;t.cols=[];t.segs=[];});
  var hm=newHouseMat(),fm=new THREE.MeshLambertMaterial({map:hm.map,emissive:0xffffff,emissiveMap:hm.emissiveMap,emissiveIntensity:0});
  farHouseMat=hideNear(fm,TILE.far,TILE.far+40,'float sx=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);vec2 fu=normal.y>.5?vec2(.006,.735):vec2(uv.x*floor(sx/3.+.5)/8.+floor(mod(instanceMatrix[3].x,8.))/8.,uv.y*length(instanceMatrix[1].xyz)/24.-.08);\n#ifdef USE_MAP\nvMapUv=fu;\n#endif\n#ifdef USE_EMISSIVEMAP\nvEmissiveMapUv=fu;\n#endif\n');
  var ico=new THREE.IcosahedronGeometry(1,0);
  TM={house:hm,sign:newSignMat(),ground:closeUp(fieldMaterial(),1,1.7),
    road:closeUp(new THREE.MeshLambertMaterial({map:roadTexture(),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),0,0.8),
    cap:closeUp(new THREE.MeshLambertMaterial({map:tarTexture(),polygonOffset:true,polygonOffsetFactor:-2.5,polygonOffsetUnits:-8}),0,0.8),
    tar:closeUp(new THREE.MeshLambertMaterial({map:roadTexture(true),polygonOffset:true,polygonOffsetFactor:-1.5,polygonOffsetUnits:-4}),0,0.8),walk:new THREE.MeshLambertMaterial({map:walkTexture()}),bits:new THREE.MeshLambertMaterial({vertexColors:true}),bitsG:streetBits(),pot:potMaterial(),potG:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    lane:closeUp(new THREE.MeshLambertMaterial({vertexColors:true,map:grainTex,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3}),0,1.3),
    tree:sway(new THREE.MeshLambertMaterial({vertexColors:true}),'tree'),wildM:[new THREE.MeshLambertMaterial({vertexColors:true}),sway(new THREE.MeshLambertMaterial({vertexColors:true}),'grass'),sway(new THREE.MeshLambertMaterial({vertexColors:true}),'mast')],treeG:broadleafGeo(),pineG:pineGeo(),wildG:[rockGeo(),shrubGeo(),mastGeo()],pineC:partGeo([[new THREE.ConeGeometry(1,1,6),0x46693c,0,4.9,0,1.7,4.6,1.7,1]]),
    crown:hideNear(new THREE.MeshLambertMaterial({vertexColors:true}),105,125),crownG:partGeo([[ico,0x55783a,0,3.1,0,1.7,1.45,1.7,1]]),crownF:partGeo([[OCTA,0x55783a,0,3.1,0,1.7,1.45,1.7,1]])};
}
var farHouseMat=null;
function fileOf(t){return 'pokhara/'+(t.i>>1)+'_'+(t.j>>1);}
function tileAt(x,y){var C=CITY,D=CITY_DATA,i=Math.floor((x-D.x0)/D.tile),j=Math.floor((y-D.y0)/D.tile);return i<0||j<0||i>=C.tn||j>=C.tn?null:C.tl[j*C.tn+i];}
function colliderLists(){ /* posts and stalls, and the trees of the tiles around you */
  var o=[colliders];if(isCity())o.push(LIFE.cols);if(isCity()&&tiled())for(var i=-1;i<2;i+=2)for(var j=-1;j<2;j+=2){var t=tileAt(state.dx+i*6,state.s-CITY_S0+j*6);if(t&&o.indexOf(t.cols)<0)o.push(t.cols);}return o;}
function tileDist(t,x,y){var T=CITY_DATA.tile;return Math.hypot(Math.max(t.x-x,0,x-t.x-T),Math.max(t.y-y,0,y-t.y-T));}
/* streets are smoothed once, then cut at the tile edges */
function cutRoads(){
  var C=CITY,T=CITY_DATA.tile;
  C.roads.forEach(function(r){
    var p=r.c||resample(smoothLine(r.p,r.k<2?2:1),5),cur=null,l=0;
    p.forEach(function(q,i){if(i)l+=Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]);var t=tileAt(q[0],q[1]);
      if(cur&&cur.t!==t)cur.p.push(q);
      if(!cur||cur.t!==t){cur={t:t,k:r.k,w:r.w,p:[q],l:l};if(t)t.roads.push(cur);}else cur.p.push(q);});
  });
}
/* ---- potholes: where they are is part of the world, so everyone hits the same ones; [x,y,radius,heading] ---- */
function potsOf(t){
  if(t.pots)return t.pots;var r=mulberry32(t.i*7349+t.j*193939+3),o=t.pots=[];
  t.roads.forEach(function(q){
    if(q.k>2||q.p.length<3)return;var left=12+r()*50;
    for(var i=1;i<q.p.length;i++){var a=q.p[i-1],b=q.p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);left-=L;if(left>0||L<0.5)continue;
      var few=r()<0.35?2:1,ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;left=(q.k===0?55:32)+r()*70;
      for(var k=0;k<few;k++){var R=(q.k===0?0.42:0.32)+r()*(q.k===2?0.25:0.42),off=(r()-0.5)*2*Math.max(0.2,Math.min(q.w/2,3.2)-R-0.35),f=r()*Math.min(L,3),x=a[0]+ux*f+uy*off,y=a[1]+uy*f-ux*off;
        if(inPokhara()&&inPoly(ESTATE,x,y)||cityY(x,y)<0.5||CITY_DATA.br&&bridgeAt(x,y)||o.some(function(p){return Math.hypot(p[0]-x,p[1]-y)<p[2]+R+0.5;}))continue;var ns=nearestStreet(x,y);if(ns.g[3]>2||ns.d+R>ns.g[2]+0.2)continue;o.push([x,y,R,Math.atan2(ux,uy)]);}}
  });return o;
}
function potAt(x,y,own){var t=tiled()?tileAt(x,y):null,o=t?potsOf(t):[];for(var i=0;i<o.length;i++)if(Math.hypot(o[i][0]-x,o[i][1]-y)<o[i][2]+own)return o[i];return null;}
/* how they look: a flat square on the road through which you see a real hole. For each point the eye's line is followed
   down to the bottom, or to the broken side if it meets that first. Some hold rain water. */
function potMaterial(){
  var m=new THREE.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-12});
  m.onBeforeCompile=function(s){s.uniforms.skyC=DAY.wHi;
    s.vertexShader='varying vec2 vL;varying vec3 vE;varying float vPh;varying float vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position.xz*2.;vR=length(instanceMatrix[0].xyz)*.5;vPh=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71)*6.28;vE=(cameraPosition-(instanceMatrix*vec4(position,1.)).xyz)*mat3(instanceMatrix);vE.xz/=vR*2.;vE.y/=length(instanceMatrix[1].xyz);');
    s.fragmentShader='uniform vec3 skyC;varying vec2 vL;varying vec3 vE;varying float vPh;varying float vR;float rim(vec2 p){float a=atan(p.y,p.x);return .74+.09*sin(a*2.+vPh)+.05*sin(a*5.+vPh*3.)+.03*sin(a*11.+vPh*7.);}\nfloat gn(vec2 p){return fract(sin(dot(floor(p),vec2(12.99,78.23))+vPh)*4375.85);}\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'
      +'float r0=length(vL),R0=rim(vL),e=R0-r0;vec3 c;float al=1.;'
      +'if(e<0.){float g=gn(vL*vR*34.);al=(1.-smoothstep(0.,.2,-e))*(.35+.65*g);c=mix(vec3(.022,.021,.021),vec3(.085,.078,.068),g);}'          /* crumbs around the edge */
      +'else{vec2 v=-vE.xz/max(vE.y,.02)*(.17/vR);float dp=0.;vec2 q=vL;for(int i=0;i<6;i++){vec2 n=q+v/6.;if(length(n)>rim(n))break;q=n;dp+=.1667;}'
        +'float side=1.-step(.95,dp),g=gn(q*vR*26.),b=gn(q*vR*9.);'
        +'c=side>.5?mix(vec3(.009,.009,.010),vec3(.050,.036,.024),dp)*(.75+.5*g):mix(vec3(.036,.027,.019),vec3(.105,.082,.058),g*.6+b*.4)*mix(.35,1.,smoothstep(0.,.3,rim(q)-length(q)));'
        +'if(side<.5&&sin(vPh*5.)>.1){float w=smoothstep(.1,.22,rim(q)-length(q)+sin(q.x*9.+vPh)*.03);vec3 ev=normalize(vec3(vE.x,vE.y,vE.z));c=mix(c,mix(vec3(.022,.017,.012),skyC*skyC,.16+.5*pow(1.-clamp(ev.y,0.,1.),2.)),w*.9);}}'
      +'diffuseColor=vec4(c,al);if(r0>.99)diffuseColor.a=0.;');};
  m.customProgramCacheKey=function(){return 'pot';};return m;
}
/* ---- what is in a tile: read from its file ---- */
function readTile(t){
  if(t.houses)return true;
  var f=MAPS[fileOf(t)];if(!f)return false;
  var q=(t.j&1)*2+(t.i&1),u=b64Array(Uint8Array,f.t[q]),T=CITY_DATA.tile/256,i;
  t.houses=f.b[q].map(function(r){return addHouse(r,t);});t.trees=[];
  for(i=0;i<u.length;i+=2)t.trees.push([t.x+(u[i]+0.5)*T,t.y+(u[i+1]+0.5)*T]);
  return true;
}
function forgetTile(t){ /* its walls go too */
  var C=CITY;if(!t.houses||t.home)return;
  function out(b){return b.tile!==t;}
  t.houses.forEach(function(b){var q=b.box;cellsOver(q[0],q[1],q[2],q[3],function(k){
    if(C.inCell[k]){C.inCell[k]=C.inCell[k].filter(out);if(!C.inCell[k].length)delete C.inCell[k];}
    if(C.edges[k]){C.edges[k]=C.edges[k].filter(function(e){return e[4].tile!==t;});if(!C.edges[k].length)delete C.edges[k];}});});
  C.houses=C.houses.filter(out);C.shops=C.shops.filter(out);t.houses=t.trees=null;
}
/* ---- the ground ---- */
function landGeo(i0,j0,n,st,low){ /* n x n squares of st*10 m, from the height grid; low adds a second, sunken copy for the edges */
  var C=CITY,D=CITY_DATA,nx=D.nx,ny=D.ny,q=D.q,w=n+1,V=w*w,tot=low?V*2:V+w*4,P=new Float32Array(tot*3),N=new Float32Array(tot*3),K=new Float32Array(tot*3),U=new Float32Array(tot*2),R=new Float32Array(tot),
    c=new THREE.Color(),v=new THREE.Vector3(),g=D.g*st,i,j,e=0;
  for(j=0;j<w;j++)for(i=0;i<w;i++,e++){
    var gi=i0+i*st,gj=j0+j*st,k=gj*nx+gi,x=D.x0+gi*D.g,y=D.y0+gj*D.g,h=C.h[k]/q,kd=C.k[k];
    var L=gi>=st?C.h[k-st]:C.h[k],r=gi+st<nx?C.h[k+st]:C.h[k],d=gj>=st?C.h[k-st*nx]:C.h[k],u=gj+st<ny?C.h[k+st*nx]:C.h[k];
    v.set((L-r)/q,2*g,(u-d)/q).normalize();
    P[e*3]=x;P[e*3+1]=h;P[e*3+2]=-(y+CITY_S0);N[e*3]=v.x;N[e*3+1]=v.y;N[e*3+2]=v.z;
    landColor(kd,x,y,v.y,h,c);K[e*3]=c.r;K[e*3+1]=c.g;K[e*3+2]=c.b;U[e*2]=x/6;U[e*2+1]=(y+(h>8?h:0))/6;
    R[e]=kd===4?1-smooth(0.965,0.988,v.y):kd===5?-1:0;
  }
  function copy(a,b,dy){for(var z=0;z<3;z++){P[b*3+z]=P[a*3+z];N[b*3+z]=N[a*3+z];K[b*3+z]=K[a*3+z];}P[b*3+1]-=dy;U[b*2]=U[a*2];U[b*2+1]=U[a*2+1];R[b]=R[a];}
  if(low)for(i=0;i<V;i++)copy(i,V+i,14);
  else for(i=0;i<w;i++){copy(i,V+i,14);copy(n*w+i,V+w+i,14);copy(i*w,V+2*w+i,14);copy(i*w+n,V+3*w+i,14);}
  var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.setAttribute('color',new THREE.BufferAttribute(K,3));
  geo.setAttribute('uv',new THREE.BufferAttribute(U,2));geo.setAttribute('terr',new THREE.BufferAttribute(R,1));return geo;
}
function landColor(k,x,y,up,h,c){
  cityGroundColor(k,x,y,c);var hill=smooth(8,40,h);
  if(k===5&&hill>0){var m=vnoise(x*0.06,y*0.06+3);c.lerp(_cg.setHex(0x3f6134).lerp(_cg2.setHex(0x5c7d42),m),hill);}
  return c;
}
var _cg2=new THREE.Color();
function sunk(P,a){return P[a*3+1]<-1;}
function buildGroundTile(t){
  var D=CITY_DATA,n=D.tile/D.g,w=n+1,g=landGeo(t.i*n,t.j*n,n,1,false),P=g.attributes.position.array,I=[],i,j;
  for(j=0;j<n;j++)for(i=0;i<n;i++){var e=j*w+i;if(sunk(P,e)&&sunk(P,e+1)&&sunk(P,e+w)&&sunk(P,e+w+1))continue;I.push(e,e+1,e+w,e+1,e+w+1,e+w);}
  if(!I.length){t.ground={add:0};return;}
  var V=w*w;[[0,1,V],[n*w,1,V+w],[0,w,V+2*w],[n,w,V+3*w]].forEach(function(s,z){for(var i=0;i<n;i++){var a=s[0]+i*s[1],b=a+s[1],c=s[2]+i;if(z===0||z===3)I.push(a,c,b,b,c,c+1);else I.push(a,b,c,b,c+1,c);}});
  g.setIndex(I);var m=new THREE.Mesh(g,TM.ground);m.receiveShadow=true;mirrored(m);world.add(m);t.ground=m;
}
/* the coarse ground: one mesh for each 800 m, without the tiles that have fine ground */
var midBlocks=null;
function buildMid(){
  var C=CITY,D=CITY_DATA,B=C.tn/2,n=2*D.tile/40;midBlocks=[];
  for(var j=0;j<B;j++)for(var i=0;i<B;i++){
    var g=landGeo(i*n*4,j*n*4,n,4,true);g.setIndex(new THREE.BufferAttribute(new Uint16Array(n*n*6+n*8*6),1));
    var m=new THREE.Mesh(g,TM.ground);m.receiveShadow=true;mirrored(m);world.add(m);midBlocks.push({i:i,j:j,m:m,dirty:true});}
}
function fineAt(ti,tj){var C=CITY;return ti>=0&&tj>=0&&ti<C.tn&&tj<C.tn&&!!C.tl[tj*C.tn+ti].ground;}
function indexMid(b){
  var n=2*CITY_DATA.tile/40,h=n/2,w=n+1,V=w*w,ix=b.m.geometry.index,I=ix.array,P=b.m.geometry.attributes.position.array,c=0,i,j;
  function open(i,j){return !fineAt(b.i*2+Math.floor(i/h),b.j*2+Math.floor(j/h));}
  function wall(a,e){I[c++]=a;I[c++]=a+V;I[c++]=e;I[c++]=e;I[c++]=a+V;I[c++]=e+V;}
  for(j=0;j<n;j++)for(i=0;i<n;i++){
    if(!open(i,j))continue;var e=j*w+i;if(sunk(P,e)&&sunk(P,e+1)&&sunk(P,e+w)&&sunk(P,e+w+1))continue;
    I[c++]=e;I[c++]=e+1;I[c++]=e+w;I[c++]=e+1;I[c++]=e+w+1;I[c++]=e+w;
    if((i===0||i%h===0)&&!open(i-1,j))wall(e,e+w);if((i+1)%h===0&&!open(i+1,j))wall(e+w+1,e+1);
    if(j%h===0&&!open(i,j-1))wall(e+1,e);if((j+1)%h===0&&!open(i,j+1))wall(e+w,e+w+1);
  }
  ix.needsUpdate=true;b.m.geometry.setDrawRange(0,c);b.m.visible=c>0;b.dirty=false;
}
function groundChanged(t){midBlocks.forEach(function(b){if(Math.abs(b.i*2+0.5-t.i)<2&&Math.abs(b.j*2+0.5-t.j)<2)b.dirty=true;});}
/* the main road: where two one-way halves run side by side each keeps to its own; footpaths where the town is */
function blacktop(big,walk,p,l0){
  var N=CITY.nodes,n=p.length,L=[],Rr=[],W=[[],[]],i,s,b0=big.P.length/3,l=l0;
  for(i=0;i<n;i++){
    var a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)],tx=b[0]-a[0],ty=b[1]-a[1],m=Math.hypot(tx,ty)||1,q=p[i],nx=ty/m,ny=-tx/m,lim=[5.7,5.7],near={};
    for(var u=-1;u<2;u++)for(var v=-1;v<2;v++)(CITY.segGrid[Math.floor((q[0]+u*12)/60)*4096+Math.floor((q[1]+v*12)/60)]||[]).forEach(function(g){near[g[0]+','+g[1]]=g;});
    for(var k in near){var g=near[k];if(g[3]!==0)continue;var A=N[g[0]],B=N[g[1]],sx=B.x-A.x,sy=B.y-A.y,q0=nx*sy-ny*sx;if(Math.abs(q0)<1e-6||Math.abs(tx*sx+ty*sy)/m/(Math.hypot(sx,sy)||1)<0.7)continue;
      var t=((A.x-q[0])*sy-(A.y-q[1])*sx)/q0,w=((A.x-q[0])*ny-(A.y-q[1])*nx)/q0;if(w<-0.02||w>1.02)continue;if(t>1.2)lim[1]=Math.min(lim[1],t/2);else if(t<-1.2)lim[0]=Math.min(lim[0],-t/2);}
    L.push(lim[0]);Rr.push(lim[1]);
    for(s=0;s<2;s++){var o=s?6.75:-6.75,X=q[0]+nx*o,Y=q[1]+ny*o,ok=lim[s]>5.6&&cityY(q[0],q[1])<70&&kindAt(X,Y)===1&&!wallGap(X,Y,0.75)&&!insideHouse(X,Y);
      if(ok)for(k in near){var g2=near[k],A2=N[g2[0]],B2=N[g2[1]],ex=B2.x-A2.x,ey=B2.y-A2.y,t2=clamp(((X-A2.x)*ex+(Y-A2.y)*ey)/((ex*ex+ey*ey)||1),0,1);if(Math.hypot(A2.x+ex*t2-X,A2.y+ey*t2-Y)<g2[2]+(g2[3]===0?1.9:1.1)){ok=false;break;}}
      W[s].push(ok);}
  }
  for(i=1;i<n-1;i++){L[i]=Math.min(L[i],(L[i-1]+L[i+1])/2+0.4);Rr[i]=Math.min(Rr[i],(Rr[i-1]+Rr[i+1])/2+0.4);}
  for(i=0;i<n;i++){
    a=p[Math.max(0,i-1)];b=p[Math.min(n-1,i+1)];tx=b[0]-a[0];ty=b[1]-a[1];m=Math.hypot(tx,ty)||1;q=p[i];if(i)l+=Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]);
    [-L[i],-Math.min(2.8,L[i]*.6),0,Math.min(2.8,Rr[i]*.6),Rr[i]].forEach(function(o,c){var x=q[0]+ty/m*o,y=q[1]-tx/m*o;big.P.push(x,cityY(x,y)+0.1,-(y+CITY_S0));big.N.push(0,1,0);big.U.push((o+5.7)/11.4,l/36);
      if(i<n-1&&c<4){var e=b0+i*5+c;big.I.push(e,e+1,e+5,e+1,e+6,e+5);}});
    if(i===n-1)coverGround(big.P,b0,5);
    for(s=0;s<2;s++)if(i<n-1&&W[s][i]&&W[s][i+1]){ /* kerb stones, then paving */
      var r=p[i+1],c2=p[Math.min(n-1,i+2)],ux=c2[0]-q[0],uy=c2[1]-q[1],um=Math.hypot(ux,uy)||1,sg=s?1:-1,E=walk.P.length/3,len=Math.hypot(r[0]-q[0],r[1]-q[1]);
      [[q,ty/m,-tx/m,l],[r,uy/um,-ux/um,l+len]].forEach(function(h){[[5.85,0,0],[5.85,0.2,0.1],[6.05,0.2,0.2],[7.7,0.2,1],[7.75,-0.1,1]].forEach(function(z,j){var x=h[0][0]+h[1]*sg*z[0],y=h[0][1]+h[2]*sg*z[0];
        walk.P.push(x,cityY(x,y)+z[1],-(y+CITY_S0));walk.N.push(j<1?-h[1]*sg:0,j<1?0.4:1,j<1?h[2]*sg:0);walk.U.push(z[2],h[3]/3);});});
      for(var j=0;j<4;j++){var f=E+j;if(s)walk.I.push(f,f+1,f+5,f+1,f+6,f+5);else walk.I.push(f,f+5,f+1,f+1,f+5,f+6);}}
  }
}
/* where streets meet: one clean piece of tar with rounded corners, so no gravel edge or white line runs across the crossing */
function crossings(t,out){
  var N=CITY.nodes,T=CITY_DATA.tile,R=3.2;
  N.forEach(function(n,ni){
    if(n.x<t.x||n.y<t.y||n.x>=t.x+T||n.y>=t.y+T)return;var arms=n.n.filter(function(e){return e[2]<3;});if(arms.length<3||bridgeAt(n.x,n.y)||cityY(n.x,n.y)<0.8||inPoly(ESTATE,n.x,n.y))return;
    arms=arms.map(function(e){var q=N[e[0]],from=ni,at=e[0],d=e[1],k;   /* the way it really leaves: look at least 7 m along it */
      for(k=0;k<4&&d<7;k++){var nx=q.n.filter(function(z){return z[0]!==from&&z[2]===e[2];});if(nx.length!==1)break;from=at;at=nx[0][0];d+=nx[0][1];q=N[at];}
      var x=q.x-n.x,y=q.y-n.y,l=Math.hypot(x,y)||1;return {x:x/l,y:y/l,a:Math.atan2(y,x),h:e[2]===0?4.75:e[3]*0.84,end:R,l:Math.max(l*0.5,5)};}).sort(function(a,b){return a.a-b.a;});
    var m=arms.length,cs=[],i,k;
    for(i=0;i<m;i++){var a=arms[i],b=arms[(i+1)%m],f=(b.a-a.a+6.28318530718)%6.28318530718,sn=Math.sin(f);if(f<0.35)return;   /* two halves of one road: leave it */
      if(f>2.75){cs.push(null);continue;}
      var s1=(b.h+a.h*Math.cos(f))/sn,s2=(a.h+b.h*Math.cos(f))/sn;if(Math.max(s1,s2)>13)return;cs.push([s1,s2]);a.end=Math.max(a.end,s1+R);b.end=Math.max(b.end,s2+R);}
    var ring=[];
    for(i=0;i<m;i++){a=arms[i];b=arms[(i+1)%m];var c=cs[i],A=function(d){return [n.x+a.x*d-a.y*a.h,n.y+a.y*d+a.x*a.h];},B=function(d){return [n.x+b.x*d+b.y*b.h,n.y+b.y*d-b.x*b.h];};
      ring.push(A(a.end));if(c){var p=A(c[0]+R),x=A(c[0]),q=B(c[1]+R);for(k=0;k<5;k++){var u=k/4;ring.push([lerp(lerp(p[0],x[0],u),lerp(x[0],q[0],u),u),lerp(lerp(p[1],x[1],u),lerp(x[1],q[1],u),u)]);}}
      else{ring.push(A(a.end/2));ring.push(B(b.end/2));}ring.push(B(b.end));}
    var b0=out.P.length/3,w=ring.length;function v(x,y){out.P.push(x,cityY(x,y)+0.125,-(y+CITY_S0));out.N.push(0,1,0);out.U.push(x/8,y/8);}
    v(n.x,n.y);[0.36,0.7,1].forEach(function(z){ring.forEach(function(q){v(lerp(n.x,q[0],z),lerp(n.y,q[1],z));});});
    for(i=0;i<w;i++){var j=(i+1)%w;out.I.push(b0,b0+1+i,b0+1+j);for(k=0;k<2;k++){var o=b0+1+k*w;out.I.push(o+i,o+w+i,o+w+j,o+i,o+w+j,o+j);}}
  });
}
function tarTexture(){ /* plain worn tar, 8 m square, the colour of the road beside it */
  var cv=document.createElement('canvas');cv.width=cv.height=256;var x=cv.getContext('2d'),r=mulberry32(77),i;x.fillStyle='#64615d';x.fillRect(0,0,256,256);
  for(i=0;i<7000;i++){var g=76+r()*74|0;x.fillStyle='rgba('+(g+3)+','+g+','+(g-4)+',.40)';x.fillRect(r()*256,r()*256,1+r()*1.4,1+r()*1.4);}
  for(i=0;i<26;i++){var a=r()*256,b=r()*256,q=14+r()*34,gr=x.createRadialGradient(a,b,0,a,b,q),c=r()<0.5?'40,38,37':'166,150,122';gr.addColorStop(0,'rgba('+c+',.16)');gr.addColorStop(1,'rgba('+c+',0)');x.fillStyle=gr;[-256,0,256].forEach(function(u){[-256,0,256].forEach(function(v){x.save();x.translate(u,v);x.fillRect(a-q,b-q,q*2,q*2);x.restore();});});}
  var t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
function walkTexture(){ /* black and white kerb on the left, grey and red paving on the right */
  var cv=document.createElement('canvas');cv.width=128;cv.height=192;var x=cv.getContext('2d'),r=mulberry32(4),i,j;
  x.fillStyle='#a89f93';x.fillRect(0,0,128,192);x.fillStyle='#ece7da';x.fillRect(0,0,24,96);x.fillStyle='#3a3836';x.fillRect(0,96,24,96);
  for(j=0;j<12;j++)for(i=0;i<6;i++){var g=140+r()*34|0;x.fillStyle=i===2||i===3?'rgb('+(g+22)+','+(g-28)+','+(g-46)+')':'rgb('+(g+10)+','+(g+4)+','+(g-6)+')';x.fillRect(26+i*17,j*16+1,16,14);}
  for(i=0;i<500;i++){x.fillStyle='rgba(60,46,34,.12)';x.fillRect(r()*128,r()*192,1+r()*4,1+r()*4);}
  var t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
/* what stands in front of the shops: flower pots, a table with stools, crates of fruit, sacks and a gas bottle */
function streetBits(){
  var B=new THREE.BoxGeometry(1,1,1),Cy=new THREE.CylinderGeometry(0.5,0.42,1,7),I=new THREE.IcosahedronGeometry(0.5,0),o=[],i,q;
  q=[];for(i=0;i<3;i++){q.push([Cy,0xa8522f,i*0.62-0.62,0.19,0,0.4,0.38,0.4],[I,[0x4f8a3a,0x5d9a40,0x3f7a34][i],i*0.62-0.62,0.62,0,0.6,0.62,0.6,1],[I,[0xe0578a,0xf0b429,0xd94a35][i],i*0.62-0.55,0.86,0.05,0.24,0.2,0.24,1]);}o.push(partGeo(q));
  o.push(partGeo([[B,0x7a5232,0,0.72,0,0.9,0.06,0.7],[B,0x5a3a24,-0.36,0.36,0,0.06,0.72,0.5],[B,0x5a3a24,0.36,0.36,0,0.06,0.72,0.5],[Cy,0xc23b30,-0.85,0.24,0.1,0.36,0.48,0.36],[Cy,0x2f6fb0,0.85,0.24,-0.1,0.36,0.48,0.36],[Cy,0xe8e2d2,-0.15,0.8,0.1,0.1,0.11,0.1],[Cy,0xe8e2d2,0.2,0.8,-0.1,0.1,0.11,0.1]]));
  q=[];for(i=0;i<3;i++){q.push([B,0x9a7448,i*0.68-0.68,0.42,0,0.62,0.26,0.5]);for(var j=0;j<5;j++)q.push([I,[0xe8912a,0xc93a2c,0x7fae3a][i],i*0.68-0.68+(j%3-1)*0.17,0.6,(j%2)*0.2-0.1,0.2,0.2,0.2,1]);}q.push([B,0x6b4a2c,0,0.15,0,2,0.3,0.45]);o.push(partGeo(q));
  o.push(partGeo([[I,0xd8c49a,-0.4,0.3,0,0.62,0.66,0.5,1],[I,0xc9b184,0.1,0.28,0.05,0.6,0.6,0.5,1],[Cy,0xc23b30,0.68,0.34,0,0.36,0.66,0.36],[Cy,0x8a8a86,0.68,0.72,0,0.16,0.12,0.16]]));
  return o;
}
/* ---- everything on it. A generator: every yield is a place to stop until the next frame ---- */
function* detailTile(t){
  var C=CITY,D=CITY_DATA,T=D.tile,g=new THREE.Group(),r=mulberry32(t.i*131+t.j*7919+5),i,n=0,lo=1e9,hi=-1e9;
  for(i=0;i<25;i++){var hy=cityY(t.x+(i%5)*T/4,t.y+Math.floor(i/5)*T/4);lo=Math.min(lo,hy);hi=Math.max(hi,hy);}
  var hilly=hi-lo>14,small=newGeo(),big=newGeo(),tar=newGeo(),walk=newGeo(),cols=[0,0x9a948a,0x9c835c,0xb9a98c].map(function(h){return new THREE.Color(h);});
  function show(m,sh){m.receiveShadow=true;m.castShadow=!!sh;g.add(m);return m;}
  for(i=0;i<t.roads.length;i++){var q=t.roads[i];if(q.p.length<2)continue;var p=hilly?resample(q.p,2.5):q.p,w=q.w;
    if(q.k===0)blacktop(big,walk,p,q.l);
    else if(q.k===1&&inPokhara()&&(inPoly(ESTATE,p[p.length>>1][0],p[p.length>>1][1])||inPoly(ESTATE,(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2)))ribbon(small,p,[-w/2,-w/6,w/6,w/2],0.075,0,cols[3],q.l);   /* the drive of the palace */
    else{var from=tar.P.length/3,top=q.k<3;ribbon(top?tar:small,p,hilly||top?[-w/2,-w/6,w/6,w/2]:[-w/2,0,w/2],hilly?0.1:top?0.075:0.045,top?1/18:0,top?null:cols[q.k],q.l);if(top)coverGround(tar.P,from,4);}   /* every road for wheels is black top; only footpaths are not */
    if((n+=p.length)>160){n=0;yield;}}
  yield;
  if(small.I.length)show(new THREE.Mesh(geoOf(small),TM.lane)).renderOrder=1;
  if(tar.I.length)show(new THREE.Mesh(geoOf(tar),TM.tar)).renderOrder=2;
  if(big.I.length)show(new THREE.Mesh(geoOf(big),TM.road)).renderOrder=3;
  var cap=newGeo();crossings(t,cap);if(cap.I.length)show(new THREE.Mesh(geoOf(cap),TM.cap)).renderOrder=3.5;
  if(walk.I.length)show(new THREE.Mesh(geoOf(walk),TM.walk));
  var pots=potsOf(t);if(pots.length){var pm=new THREE.InstancedMesh(TM.potG,TM.pot,pots.length),pd=new THREE.Object3D(),pu=new THREE.Vector3(),pv=new THREE.Vector3(0,1,0);
    pots.forEach(function(q,i){pu.set(cityY(q[0]-1,q[1])-cityY(q[0]+1,q[1]),2,cityY(q[0],q[1]+1)-cityY(q[0],q[1]-1)).normalize();
      pd.position.set(q[0],cityY(q[0],q[1])+(hilly?0.13:0.11),-(q[1]+CITY_S0));pd.quaternion.setFromUnitVectors(pv,pu);pd.scale.set(q[2]*2.7,1,q[2]*2.7);pd.updateMatrix();pm.setMatrixAt(i,pd.matrix);});
    pm.computeBoundingSphere();show(pm).renderOrder=4;yield;}
  yield;
  var o=newGeo(),f=null,sq=[],tank=[],fo=function(){return f=f||newGeo();},hm=null,fm=null;
  for(i=0;i<t.houses.length;i++){housePart(t.houses[i],r,o,fo,sq,tank);if(i%14===13)yield;}
  if(o.I.length){yield;hm=show(new THREE.Mesh(geoOf(o),TM.house),true);o=null;yield;}
  if(f){fm=show(new THREE.Mesh(geoOf(f),TM.house),true);yield;}
  if(sq.length){g.add(signMesh(sq));yield;}
  if(tank.length)g.add(tankMesh(tank));
  var bit=[[],[],[],[]],bd=new THREE.Object3D();
  t.houses.forEach(function(b){if(b.front<0||b.kit||r()<0.3)return;var a=b.p[b.front],e=b.p[(b.front+1)%b.p.length],l=Math.hypot(e[0]-a[0],e[1]-a[1]);if(l<3.6)return;
    for(var z=1.4;z<l-1.2;z+=3+r()*3){if(r()<0.35)continue;var x=lerp(a[0],e[0],z/l)+b.nr[0]*0.62,y=lerp(a[1],e[1],z/l)+b.nr[1]*0.62;if(nearestStreet(x,y).d<1.6)continue;bd.position.set(x,cityY(x,y)+0.04,-(y+CITY_S0));bd.rotation.set(0,Math.atan2(b.nr[0],-b.nr[1]),0);bd.updateMatrix();bit[Math.floor(r()*4)].push(bd.matrix.clone());}});
  t.bits=[];bit.forEach(function(q,k){if(!q.length)return;var m=new THREE.InstancedMesh(TM.bitsG[k],TM.bits,q.length);q.forEach(function(z,i){m.setMatrixAt(i,z);});m.computeBoundingSphere();show(m);t.bits.push(m);});yield;
  /* trees: full ones near you, a crown each from farther away */
  var near={},TE=CITY_DATA.tile-1.75,tr=t.trees.filter(function(q){return q[0]-t.x>1.75&&q[0]-t.x<TE&&q[1]-t.y>1.75&&q[1]-t.y<TE&&Math.hypot(q[0]-CITY_START[0],q[1]-CITY_START[1]-12)>26&&Math.hypot(q[0]-firstSpot()[0]-6,q[1]-firstSpot()[1]-4)>21&&!C.taken.some(function(k){return Math.hypot(k[0]-q[0],k[1]-CITY_S0-q[1])<k[2]+1.5;})&&spaced(near,q[0],q[1],3.5);});   /* never two trunks closer than 3.5 m, across tile edges too */
  t.cols=tr.map(function(q){return {s:q[1]+CITY_S0,dx:q[0],r:0.4};});yield;
  if(tr.length){
    var d=new THREE.Object3D(),c=new THREE.Color(),seg={},far=[[],[]],tints=[0xffffff,0xf4ecc0,0xe2f0c8];
    for(i=0;i<tr.length;i++){var a=tr[i],y=cityY(a[0],a[1])+0.07,k=Math.floor((a[0]-t.x)/100)+4*Math.floor((a[1]-t.y)/100),wood=y>12?1.15:1,pine=pineLand(a[0],a[1],y)?1:0,sc=(0.95+r()*0.65)*wood,sy=sc*(0.88+r()*0.26),ro=r()*6.28;
      c.setHex(tints[Math.floor(r()*3)]).multiplyScalar(0.85+r()*0.27);
      d.position.set(a[0],y,-(a[1]+CITY_S0));d.rotation.set(0,ro,0);d.scale.setScalar(sc);d.updateMatrix();far[pine].push([d.matrix.clone(),c.clone()]);k+=pine*16;
      d.position.y-=0.1*sc;d.scale.set(sc,sy,sc);d.updateMatrix();(seg[k]=seg[k]||[]).push([d.matrix.clone(),c.clone()]);
      if(i%120===119)yield;}
    far.forEach(function(q,p){if(!q.length)return;var cr=mirrored(new THREE.InstancedMesh(p?TM.pineC:TM.crownG,TM.crown,q.length));q.forEach(function(z,i){cr.setMatrixAt(i,z[0]);cr.setColorAt(i,z[1]);});cr.computeBoundingSphere();g.add(cr);if(!p)t.cr=cr;});yield;
    for(var key in seg){var im=mirrored(new THREE.InstancedMesh(key>15?TM.pineG:TM.treeG,TM.tree,seg[key].length));seg[key].forEach(function(z,i){im.setMatrixAt(i,z[0]);im.setColorAt(i,z[1]);});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();im.visible=false;g.add(im);
      t.segs.push({m:im,x:t.x+(key%4+0.5)*100,s:t.y+(Math.floor(key%16/4)+0.5)*100+CITY_S0,far:125,shadow:true});}
    yield;
  }
  /* the streets built from the Pokhara kit (js/town.js) */
  t.town=null;var kit=t.houses.filter(function(b){return b.kit&&!b.gone;});
  if(kit.length){var tw=TOWN.start();for(i=0;i<kit.length;i++){TOWN.house(kit[i],tw);if(i%6===5)yield;}
    kit.forEach(function(b){TOWN.bikes(b,tw,nearestStreet,function(x,y){return !insideHouse(x,y)&&!wallGap(x,y,0.35)&&!C.taken.some(function(k){return Math.hypot(k[0]-x,k[1]-CITY_S0-y)<k[2]+0.6;})&&!tr.some(function(q){return Math.hypot(q[0]-x,q[1]-y)<1;});});});yield;
    tw.bikes.forEach(function(l){l.forEach(function(q){t.cols.push({s:q.y+CITY_S0,dx:q.x,r:0.5});});});
    var bz=[[],[],[],[]];tw.bits.forEach(function(q){bd.position.set(q[0][0],cityY(q[0][0],q[0][1])+0.2,-(q[0][1]+CITY_S0));bd.rotation.set(0,Math.atan2(q[1][0],-q[1][1]),0);bd.updateMatrix();bz[q[2]].push(bd.matrix.clone());});
    bz.forEach(function(q,k){if(!q.length)return;var m=new THREE.InstancedMesh(TM.bitsG[k],TM.bits,q.length);q.forEach(function(z,i){m.setMatrixAt(i,z);});m.computeBoundingSphere();show(m);t.bits.push(m);});
    t.town=TOWN.meshes(tw,function(m){g.add(m);});yield;}
  /* wild things on open ground: rocks and shrubs, and now and then a flag pole on a height. Same land for everyone: the dice start from the tile */
  var wr=mulberry32((t.i*73856093^t.j*19349663)>>>0),W=[{},{},{}],wd=new THREE.Object3D(),wc=new THREE.Color(),T2=CITY_DATA.tile,room=function(x,y,r){return cityFree(x,y,r)&&nearestStreet(x,y).d>nearestStreet(x,y).g[2]+r+0.8&&!C.taken.some(function(k){return Math.hypot(k[0]-x,k[1]-CITY_S0-y)<k[2]+r;})&&!tr.some(function(q){return Math.abs(q[0]-x)<1.6+r&&Math.abs(q[1]-y)<1.6+r;});};
  function wild(kind,x,y,sc,sy,tint){var h=cityY(x,y),key=Math.floor((x-t.x)/100)+4*Math.floor((y-t.y)/100);wd.position.set(x,h,-(y+CITY_S0));var turn=wr();wd.rotation.set(0,kind===2?turn*0.7-0.35:turn*6.28,0);wd.scale.set(sc,sy,sc);wd.updateMatrix();(W[kind][key]=W[kind][key]||[]).push([wd.matrix.clone(),wc.setHex(0xffffff).multiplyScalar(tint).clone()]);}
  var spots=poisson(T2,15,wr);
  for(i=0;i<spots.length;i++){if(i%30===29)yield;var wx=t.x+spots[i][0],wy=t.y+spots[i][1],wh=cityY(wx,wy),kd=kindAt(wx,wy),dice=wr();
    if(wh<1.2||kd===1||kd===4&&dice>0.12)continue;var steep=Math.abs(cityY(wx+3,wy)-cityY(wx-3,wy))+Math.abs(cityY(wx,wy+3)-cityY(wx,wy-3)),rocky=0.16+Math.min(0.5,steep*0.11);
    if(dice<rocky*(wh>25?1:0.35)){var rs=0.35+wr()*wr()*1.5;if(!room(wx,wy,rs))continue;wild(0,wx,wy,rs,rs*(0.8+wr()*0.5),0.85+wr()*0.25);if(rs>0.6)t.cols.push({s:wy+CITY_S0,dx:wx,r:rs*0.85});}
    else if(dice<0.72){var ss=0.8+wr()*0.9;if(room(wx,wy,0.7))wild(1,wx,wy,ss,ss*(0.8+wr()*0.4),0.85+wr()*0.3);}}
  yield;spots=poisson(T2,120,wr);
  for(i=0;i<spots.length;i++){wx=t.x+spots[i][0];wy=t.y+spots[i][1];wh=cityY(wx,wy);if(wh<60||wh<(cityY(wx+30,wy)+cityY(wx-30,wy)+cityY(wx,wy+30)+cityY(wx,wy-30))/4+0.6||!room(wx,wy,1.2))continue;   /* only where the land stands higher than around it */
    wild(2,wx,wy,1,0.9+wr()*0.3,1);t.cols.push({s:wy+CITY_S0,dx:wx,r:0.3});}
  yield;W.forEach(function(w,kind){for(var key in w){var im=mirroredIf(kind===2,new THREE.InstancedMesh(TM.wildG[kind],TM.wildM[kind],w[key].length));w[key].forEach(function(z,i){im.setMatrixAt(i,z[0]);im.setColorAt(i,z[1]);});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();im.visible=false;g.add(im);
    t.segs.push({m:im,x:t.x+(key%4+0.5)*100,s:t.y+(Math.floor(key/4)+0.5)*100+CITY_S0,far:kind===2?260:95,shadow:true});}});yield;
  world.add(g);t.detail=g;t.hm=hm;t.fm=fm;cullTile(t);
}
function dropDetail(t){if(!t.detail)return;t.detail.traverse(function(o){if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.geometry.userData.keep&&TM.bitsG.indexOf(o.geometry)<0&&o.geometry!==TM.potG&&o.geometry!==TM.treeG&&o.geometry!==TM.crownG&&o.geometry!==TM.crownF&&o.geometry!==TM.pineG&&o.geometry!==TM.pineC&&TM.wildG.indexOf(o.geometry)<0)o.geometry.dispose();});world.remove(t.detail);t.detail=null;t.segs=[];t.cols=[];t.hm=t.fm=t.cr=t.town=null;}
function dropGround(t){if(!t.ground)return;if(t.ground.geometry){t.ground.geometry.dispose();world.remove(t.ground);}t.ground=null;groundChanged(t);}
/* ---- a few times a second: what should be here, and what should not ---- */
function cullTile(t){
  var x=state.dx,y=state.s-CITY_S0,d=tileDist(t,x,y);
  if(t.bits)t.bits.forEach(function(m){m.visible=d<90;});
  if(t.fm){t.fm.visible=d<330;t.fm.castShadow=d<60;}if(t.hm)t.hm.castShadow=d<90;
  if(t.town)t.town.forEach(function(q){if(q.tick)return q.tick(x,y);q.m.visible=d<q.far;q.m.castShadow=q.cast&&d<(q.far<200?40:75);});
  if(t.cr)t.cr.geometry=d>(quality.level>=2?150:260)?TM.crownF:TM.crownG;
  t.segs.forEach(function(q){var e=Math.hypot(q.s-state.s,q.x-x)-70;q.m.visible=e<q.far;q.m.castShadow=e<45;});
}
function cullTiles(){
  var C=CITY,x=state.dx,y=state.s-CITY_S0;
  C.tl.forEach(function(t){
    var d=t.d=tileDist(t,x,y);if(t.detail)cullTile(t);
    if(d>TILE.dropDetail){dropDetail(t);forgetTile(t);}if(d>TILE.dropGround)dropGround(t);
    if(d<TILE.file&&!t.houses)loadMap(fileOf(t));
    if(d<TILE.detail+120)readTile(t);
  });
  /* map files far away are forgotten too; the browser keeps its own copy */
  for(var j=0;j<C.tn;j+=2)for(var i=0;i<C.tn;i+=2){var t=C.tl[j*C.tn+i],cx=t.x+400,cy=t.y+400;if(!window.ONE_FILE&&MAPS[fileOf(t)]&&!t.home&&Math.max(Math.abs(cx-x),Math.abs(cy-y))>TILE.dropFile+400)delete MAPS[fileOf(t)];}
}
function nextTileJob(maxDetail,maxGround){
  var best=null,bd=1e9;
  CITY.tl.forEach(function(t){
    if(!t.ground&&t.d<maxGround&&t.d<bd){bd=t.d;best=[t,0];}
    if(t.ground&&!t.detail&&t.houses&&t.d<maxDetail&&t.d+1<bd){bd=t.d+1;best=[t,1];}});
  if(!best)return null;
  if(!best[1])return (function*(){buildGroundTile(best[0]);groundChanged(best[0]);})();
  return detailTile(best[0]);
}
function runTileJobs(ms){ /* a small slice of building work, every frame */
  if(!isCity())return;
  tileU.value.set(state.dx,-state.s);if(!tiled()||!midBlocks)return;
  var t0=performance.now();
  do{
    if(!tileJob){tileJob=nextTileJob(TILE.detail,TILE.ground);if(!tileJob)break;}
    if(tileJob.next().done)tileJob=null;
  }while(performance.now()-t0<ms);
  if(!tileJob||performance.now()-t0<ms)midBlocks.some(function(b){if(b.dirty){indexMid(b);return performance.now()-t0>ms+1;}return false;});
}
function settleTiles(detail,ground){ /* build what is close, now: only behind a card or before the first picture */
  var j;cullTiles();if(tileJob){while(!tileJob.next().done);tileJob=null;}
  while((j=nextTileJob(detail,ground)))while(!j.next().done);
  midBlocks.forEach(function(b){if(b.dirty)indexMid(b);});tileU.value.set(state.dx,-state.s);
}
function filesNear(x,y,r){var o={};if(!tiled())return [];if(!CITY||!CITY.tl){var D=CITY_DATA,P=D.piece;for(var i=0;i<8;i++)for(var j=0;j<8;j++){var X=D.x0+i*P,Y=D.y0+j*P;if(Math.max(X-x,x-X-P,Y-y,y-Y-P,0)<r)o['pokhara/'+i+'_'+j]=1;}}
  else CITY.tl.forEach(function(t){if((t.home||tileDist(t,x,y)<r)&&!t.houses)o[fileOf(t)]=1;});return Object.keys(o);}
/* ---- far away: a plain box for each house, round crowns for the woods ---- */
function buildFar(){
  var D=CITY_DATA,C=CITY,u=b64Array(Uint8Array,D.far),B=8,P=D.piece,by={},d=new THREE.Object3D(),c=new THREE.Color(),r=mulberry32(12),i,k;
  if(!C.fh){C.fh=[];for(i=0;i<u.length;i+=8)C.fh.push([D.x0+(u[i]|u[i+1]<<8)/10,D.y0+(u[i+2]|u[i+3]<<8)/10,u[i+4]/4,u[i+5]/4,u[i+6]/255*Math.PI,u[i+7]]);}
  C.fh.forEach(function(h){k=Math.floor((h[0]-D.x0)/P)+B*Math.floor((h[1]-D.y0)/P);(by[k]=by[k]||[]).push(h);});
  var box=new THREE.BoxGeometry(1,1,1);box.translate(0,0.5,0);box.setIndex(Array.from(box.index.array).filter(function(v,i){return i<18||i>23;}));box.clearGroups();   /* nobody sees the underside */
  for(k in by){var im=mirrored(new THREE.InstancedMesh(box,farHouseMat,by[k].length));by[k].forEach(function(h,i){
      d.position.set(h[0],cityY(h[0],h[1])-2,-(h[1]+CITY_S0));d.rotation.set(0,h[4],0);d.scale.set(Math.max(3,h[2]),h[5]*3+2.4,Math.max(3,h[3]));d.updateMatrix();im.setMatrixAt(i,d.matrix);im.setColorAt(i,c.setHex(HPAINT[Math.floor(r()*12)]).multiplyScalar(0.86+r()*0.2));});
    im.computeBoundingSphere();world.add(im);}
  /* woods */
  var w={},ico=new THREE.IcosahedronGeometry(1,0),st=48,x,y;
  for(y=D.y0+st/2;y<D.y0+(D.ny-1)*D.g;y+=st)for(x=D.x0+st/2;x<D.x0+(D.nx-1)*D.g;x+=st){var X=x+(r()-0.5)*st,Y=y+(r()-0.5)*st;if(kindAt(X,Y)!==5||r()<0.12)continue;k=Math.floor((x-D.x0)/P)+B*Math.floor((y-D.y0)/P);(w[k]=w[k]||[]).push([X,Y,8+r()*7]);}
  var wm=hideNear(new THREE.MeshLambertMaterial({flatShading:true}),TILE.far,TILE.far+70);
  for(k in w){var iw=new THREE.InstancedMesh(ico,wm,w[k].length);w[k].forEach(function(q,i){d.position.set(q[0],cityY(q[0],q[1])+q[2]*0.1,-(q[1]+CITY_S0));d.rotation.set(0,i,0);d.scale.set(q[2],q[2]*0.72,q[2]);d.updateMatrix();iw.setMatrixAt(i,d.matrix);iw.setColorAt(i,c.setHex([0x4c6a38,0x5b7840,0x3f5d36][i%3]));});iw.computeBoundingSphere();world.add(iw);farWoods(iw,D.x0+(+k%B+0.5)*P,D.y0+(Math.floor(k/B)+0.5)*P);}
  function farWoods(m,x,y){addLod(x,y,P*0.6,[300],function(l){m.geometry=l?OCTA:ico;});}
}
/* ---- Fewa Lake: the real shoreline, seen through a hole in the ground ---- */
function buildFewa(){
  var w=CITY_DATA.w,p=[],i;if(!w.length)return;for(i=0;i<w.length;i+=2)p.push(new THREE.Vector2(w[i],w[i+1]));
  var g=new THREE.ShapeGeometry(new THREE.Shape(p));var a=g.attributes.position;
  for(i=0;i<a.count;i++)a.setXYZ(i,a.getX(i),0,-(a.getY(i)+CITY_S0));
  buildLake(g);
}
/* the lake is only in Pokhara */
/* ---- everything a person placed: temples, stalls, boats, flags, people ---- */
function byLake(obj,x,y,h,r){ /* a chosen spot on the grass by the lake; h: which way it faces */
  if(obj){obj.position.set(x,cityY(x,y),-(y+CITY_S0));obj.rotation.y=Math.PI-h;addProp(obj,y+CITY_S0);}CITY.taken.push([x,y+CITY_S0,r+2]);return {s:y+CITY_S0,dx:x,h:h+Math.PI/2};
}
function putMain(obj,d,off,r){ /* beside the road, turned to face it; steps along until there is room */
  var q,i,vl=isValley();for(i=0;i<(vl?70:14);i++){q=mainAt(d%Math.max(1,CITY.mainL),off);if((!vl||nearestStreet(q.dx,q.s-CITY_S0).d>(r||1.5)+1.5)&&cityFree(q.dx,q.s-CITY_S0,r||1.5)&&!CITY.taken.some(function(t){return Math.hypot(t[0]-q.dx,t[1]-q.s)<t[2]+(r||1.5);}))break;d+=3;}
  CITY.taken.push([q.dx,q.s,r||1.5]);
  if(obj){obj.position.set(q.dx,groundY(q.s,q.dx),-q.s);obj.rotation.y=-q.h+(off>0?-Math.PI/2:Math.PI/2);addProp(obj,q.s);}
  q.d=d;return q;
}
function cityFlags(d,height,line){
  var a=mainAt(d,-5.8,line),b=mainAt(d,5.8,line),pts=[],topA=groundY(a.s,a.dx)+height,topB=groundY(b.s,b.dx)+height,i,poleM=mat(0x5a4030,1);
  [[a,topA],[b,topB]].forEach(function(q){var m=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.1,height,6),poleM);m.position.set(q[0].dx,q[1]-height/2,-q[0].s);m.castShadow=true;addProp(m,q[0].s);colliders.push({s:q[0].s,dx:q[0].dx,r:0.2});});
  function at(t){return [lerp(a.dx,b.dx,t),lerp(topA,topB,t)-0.3-Math.sin(t*Math.PI)*1.15,-lerp(a.s,b.s,t)];}
  for(i=0;i<=16;i++){var q=at(i/16);pts.push(new THREE.Vector3(q[0],q[1],q[2]));}
  addProp(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x3a3a3a})),a.s);
  for(i=0;i<17;i++){var f=at((i+0.5)/17);addFlag(f[0],f[1]-0.26,f[2],Math.atan2(b.s-a.s,b.dx-a.dx),i);}
}
function peacePagoda(){ /* white dome, two round terraces, four golden Buddhas, a golden spire */
  var C=function(a,b,h,n){return new THREE.CylinderGeometry(a,b,h,n||40);},B=new THREE.BoxGeometry(1,1,1),W=0xfdfaf4,W2=0xe9e4da,G=0xe2ab3c,q=[],i,a;
  function put(g,c,x,y,z,sx,sy,sz,f){q.push([g,c,x,y,z,sx,sy,sz,f]);}
  function ring(g,c,y,h){put(g,c,0,y,0,1,h,1);}
  ring(C(34,34.6,1),0xcfc6b6,0.1,1.6);ring(C(27,28,1),W,2.6,4.2);ring(C(28,28,1),W2,4.9,0.5);ring(C(19.5,20.5,1),W,6.9,3.8);ring(C(20.4,20.4,1),W2,8.9,0.45);
  ring(C(14.6,15.2,1),W,10,1.9);put(new THREE.SphereGeometry(13.4,40,18,0,6.3,0,Math.PI/2),W,0,10.8,0,1,0.98,1);
  for(i=0;i<56;i++){a=i/56*6.2832;put(B,W,Math.sin(a)*27.5,5.7,Math.cos(a)*27.5,0.5,1.3,0.5);if(i<40){a=i/40*6.2832;put(B,W,Math.sin(a)*19.9,9.7,Math.cos(a)*19.9,0.45,1.2,0.45);}}
  ring(new THREE.TorusGeometry(27.5,0.2,5,56).rotateX(Math.PI/2),W2,6.35,1);ring(new THREE.TorusGeometry(19.9,0.18,5,48).rotateX(Math.PI/2),W2,10.3,1);
  for(i=0;i<4;i++){a=i*Math.PI/2;var s=Math.sin(a),c=Math.cos(a),r=function(g,col,d,y,w,h,t){var m=g.clone().scale(w,h,t).rotateY(a);put(m,col,s*d,y,c*d,1,1,1);};
    r(B,W,12.8,15,7,9,3);r(B,0x8c3d2a,14.35,14.6,4.2,6.6,0.2);r(new THREE.ConeGeometry(0.72,1,4).rotateY(Math.PI/4),G,12.9,20.4,7.6,2.4,3.6);
    r(new THREE.SphereGeometry(0.5,12,9),G,14.9,16.6,1.7,1.9,1.5);r(new THREE.SphereGeometry(0.5,12,9),G,14.8,14.6,3,3.2,1.8);r(new THREE.SphereGeometry(0.5,12,9),G,15,13,4,1.3,2.4);
    for(var k=0;k<10;k++)r(B,W2,34.8-k*0.78,0.4+k*0.5,6,1,0.9);for(k=0;k<8;k++)r(B,W2,26.3-k*0.8,5.4+k*0.5,5,1,0.9);}
  put(B,W,0,24.6,0,4.4,2.6,4.4);for(i=0;i<9;i++)ring(C(2.35-i*0.22,2.5-i*0.22,1,20),G,26.4+i*0.72,0.5);ring(new THREE.ConeGeometry(0.4,3.6,12),G,34.4,1);
  var x=-1251,y=-938,o=new THREE.Mesh(partGeo(q),new THREE.MeshLambertMaterial({vertexColors:true}));o.position.set(x,cityY(x,y)-0.6,-(y+CITY_S0));o.scale.setScalar(0.84);o.castShadow=o.receiveShadow=true;world.add(o);
  solid('pagoda',x,y,29,22);
}
function solid(key,x,y,r,h){ /* a round wall you cannot walk through; kept from one visit to the next */
  var S=CITY.solids=CITY.solids||{};if(S[key])return;var w=[];for(var i=0;i<16;i++)w.push([x+Math.cos(i*Math.PI/8)*r,y+Math.sin(i*Math.PI/8)*r]);addWalls(S[key]={p:w,top:cityY(x,y)+h,tile:null},w);
}
/* ---- temples: tiered roofs on carved struts (Newari), and the monasteries up the side streets ---- */
var ROOF4=null;
function newariGeo(tiers){
  var B=new THREE.BoxGeometry(1,1,1),R=ROOF4=ROOF4||new THREE.CylinderGeometry(0.30,0.7071,1,4,1).rotateY(Math.PI/4),K=new THREE.ConeGeometry(0.7071,1,4).rotateY(Math.PI/4),S=new THREE.CylinderGeometry(0.5,0.5,1,9),q=[],y=0,i,k;
  function p(g,c,x,Y,z,sx,sy,sz,f,rx,rz){q.push([g,c,x,Y,z,sx,sy,sz,f,rx||0,rz||0]);}
  [9.2,8,6.8].forEach(function(w,i){p(B,[0x8f877a,0x9c9484,0xa89f8e][i],0,i*0.55-0.4,0,w,1.45,w);});y=1.42;
  for(k=0;k<3;k++)p(B,0xb0a794,0,0.1+k*0.5,4.6-k*0.55,2.2,0.42,0.7);
  [-1.5,1.5].forEach(function(x){p(B,0xc8bda6,x,1.0,4.1,0.55,0.9,0.8);p(new THREE.IcosahedronGeometry(0.5,1),0xd8cdb4,x,1.8,4.15,0.62,0.7,0.8,1);});   /* two lions */
  var w=4.4,h=2.9,ro=8.2;
  for(i=0;i<tiers;i++){
    p(B,0x9a4f3c,0,y+h/2,0,w,h,w);p(B,0x4a2a18,0,y+0.1,0,w+0.16,0.2,w+0.16);p(B,0x4a2a18,0,y+h-0.25,0,w+0.2,0.26,w+0.2);p(B,0xd9a441,0,y+h-0.02,0,w+0.26,0.1,w+0.26);
    for(k=0;k<4;k++){var a=k*Math.PI/2,s=Math.sin(a),c=Math.cos(a),f=w/2+0.05;
      if(!i){p(B,0x3a2012,s*f,y+1.05,c*f,c?1.5:0.14,2.1,c?0.14:1.5);p(B,0xd9a441,s*(f+0.06),y+0.95,c*(f+0.06),c?0.9:0.1,1.75,c?0.1:0.9);p(B,0x4a2a18,s*(f+0.05),y+2.25,c*(f+0.05),c?2.3:0.16,0.4,c?0.16:2.3);
        [-1.5,1.5].forEach(function(o){p(B,0x3a2012,s*f+c*o,y+1.4,c*f+s*o,c?0.8:0.12,1,c?0.12:0.8);p(B,0x7a4a2a,s*(f+.05)+c*o,y+1.4,c*(f+.05)+s*o,c?0.5:0.1,0.7,c?0.1:0.5);});}
      else p(B,0x3a2012,s*f,y+h*0.45,c*f,c?w*0.6:0.12,h*0.5,c?0.12:w*0.6);
      for(var o=-1;o<=1;o++)p(B,0x6b3d22,s*(w/2+0.55)+c*o*w*0.36,y+h-0.55,c*(w/2+0.55)+s*o*w*0.36,0.16,1.5,0.16,0,c*0.85,-s*0.85);}    /* carved struts that hold the eaves */
    y+=h;var rh=i===tiers-1?ro*0.42:ro*0.25;
    p(B,0x5a3422,0,y+0.05,0,ro,0.16,ro);p(B,0xb53328,0,y-0.12,0,ro-0.1,0.2,ro-0.1);p(B,0xf3ead0,0,y-0.27,0,ro-0.2,0.1,ro-0.2);
    p(i===tiers-1?K:R,0x8a4a36,0,y+rh/2+0.12,0,ro,rh,ro,1);
    [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function(e){p(B,0xd9a441,e[0]*ro/2,y+0.16,e[1]*ro/2,0.28,0.34,0.28);p(S,0xd9a441,e[0]*(ro/2-0.1),y-0.42,e[1]*(ro/2-0.1),0.2,0.26,0.2);});
    y+=i===tiers-1?rh:rh*0.72;w*=0.62;h=1.5;ro*=0.68;}
  p(S,0xe8b445,0,y+0.15,0,0.7,0.35,0.7);p(new THREE.SphereGeometry(0.5,10,8),0xe8b445,0,y+0.55,0,0.62,0.7,0.62);p(new THREE.ConeGeometry(0.5,1,9),0xe8b445,0,y+1.35,0,0.32,1.3,0.32);
  var g=partGeo(q);g.userData.h=y;return g;
}
function gumbaGeo(){ /* a small monastery */
  var B=new THREE.BoxGeometry(1,1,1),S=new THREE.CylinderGeometry(0.5,0.5,1,12),K=new THREE.CylinderGeometry(0.34,0.7071,1,4,1).rotateY(Math.PI/4),q=[],i,o;
  function p(g,c,x,y,z,sx,sy,sz,f,rx){q.push([g,c,x,y,z,sx,sy,sz,f,rx||0]);}
  p(B,0xb0a794,0,0,0,15,1.4,12);p(B,0xf2ead8,0,2.9,-0.5,12.4,4.6,9);p(B,0x7a2a26,0,5.7,-0.5,12.7,1.1,9.3);p(B,0xe0a83e,0,6.3,-0.5,12.9,0.16,9.5);p(B,0xf2ead8,0,7.4,-1,8.4,2.2,6.4);p(B,0x7a2a26,0,8.8,-1,8.7,0.7,6.7);
  p(K,0xd9a03a,0,9.9,-1,10,1.6,8,1);p(B,0xb53328,0,9.1,-1,9.8,0.16,7.8);p(S,0xe8b445,0,11.2,-1,0.6,1.3,0.6);
  for(i=-2;i<=2;i++){if(i)for(o=0;o<2;o++){p(B,0x2a1c18,i*2.35,2.6+o*0,4.02,1.3,1.9,0.12);p(B,0xf0c050,i*2.35,3.7,4.06,1.6,0.22,0.16);}}
  for(i=-3;i<=3;i+=2){p(S,0x9a2f28,i*1.35,2.7,5.2,0.42,4,0.42);p(B,0x2f6f8f,i*1.35,4.6,5.2,0.9,0.4,0.6);}
  p(B,0x7a2a26,0,5,5,9.6,0.5,1.6);p(B,0xe0a83e,0,5.35,5,9.9,0.16,1.8);p(B,0x8c2f22,0,2.2,4.06,2,3,0.14);p(B,0xe0a83e,0,2.2,4.14,0.12,3,0.06);
  p(new THREE.TorusGeometry(0.5,0.09,6,16),0xe8b445,0,6.5,5,1.2,1.2,1.2);for(i=0;i<3;i++)p(B,0xb8ae9c,0,0.1-i*0.2+0.3,6.2+i*0.45,4,0.4,0.5);
  [-6.6,6.6].forEach(function(x,k){p(S,0x6a4a34,x,5,6.4,0.14,10,0.14);p(B,[0x2f6fb0,0xf3f0e6][k],x+0.42,7,6.4,0.7,5.4,0.04);});
  return partGeo(q);
}
/* ================= THE CAFES BY THE LAKE =================
   Small wooden and brick houses on a deck, between the path and the water. The names are made up.
   +z is the door side, towards the path; -z looks over the lake. Five shapes, eight names. */
var CAFES=[['याक एन्ड कफी','The Shy Yak Café','#7a3b1d','#ffe9c2'],['कागजको डुङ्गा','Paper Boat Café','#1f6f8f','#ffffff'],['सानो माछा','Little Fish Tea House','#2f6b3c','#fff3c9'],['मोमो मुन','Momo Moon','#c0472f','#ffe9b0'],
  ['बादल र कप','Cloud & Cup','#6f86b8','#ffffff'],['रातो बहाना','Red Oar Café','#0f5c60','#e9fff8'],['जुनकिरी','Firefly Garden','#4a3a6e','#ffe08a'],['सुन्तला घर','Orange House','#d9741f','#fff6e6']];
var CAFE_G=null,cafeMat=null,cafeAt=[],cafeBulbs=null;
function cafeShapes(){
  var B=new THREE.BoxGeometry(1,1,1),C=new THREE.CylinderGeometry(0.5,0.5,1,10),T=new THREE.CylinderGeometry(0.36,0.5,1,10),K=new THREE.ConeGeometry(0.5,1,12),P4=new THREE.ConeGeometry(0.7071,1,4).rotateY(Math.PI/4),S=new THREE.SphereGeometry(0.5,12,9),I=new THREE.IcosahedronGeometry(0.5,1),
    G=new THREE.CylinderGeometry(0.5774,0.5774,1,3).rotateZ(Math.PI/2).rotateX(-Math.PI/2),D=new THREE.TorusGeometry(0.5,0.13,7,14),out=[];
  function make(k){
    var q=[],i,j,wall=[0xf3e4c8,0xdff0f2,0xa8624c,0xf2c14e,0xf7dfe2][k],trim=[0x7a4a2c,0x2f7f9a,0x5c3622,0xb5402c,0x7d8fc0][k],roof=[0xa5573f,0x3f8fae,0x8a4636,0xc9553a,0x8fa3d6][k],cloth=[[0xc7422e,0xf7efdd],[0x2f8fb0,0xffffff],[0x3f8f55,0xf7efdd],[0xe8912a,0xfff3d0],[0xe58aa6,0xffffff]][k];
    function p(g,c,x,y,z,sx,sy,sz,f,rx,rz){q.push([g,c,x,y,z,sx,sy,sz,f,rx||0,rz||0]);}
    var W=6.4,Z=4.2,h=2.9;                                                         /* the house: W wide, Z deep */
    p(B,0x9c948a,0,-1.1,0,W+0.5,2.4,Z+0.5);p(B,0x8f877c,0,-1.15,3.9,W+0.9,2.2,3.7);p(B,0xa87b4f,0,-0.02,3.9,W+1,0.12,3.8);                /* stone foot, front deck */
    for(i=0;i<9;i++)p(B,i%2?0xb98a5a:0xa5774a,-W/2-0.1+(i+0.5)*0.75,0.06,3.9,0.7,0.05,3.75);
    p(B,0x6b4a2c,0,-1.4,-4.6,W+1,0.12,0.12);for(i=0;i<4;i++)p(C,0x6b4a2c,-W/2+i*W/3,-1.7,-5.9,0.2,3.6,0.2);
    for(i=0;i<9;i++)p(B,i%2?0xb98a5a:0xa5774a,-W/2-0.1+(i+0.5)*0.75,0.04,-4.2,0.7,0.09,4.2);                                         /* the deck over the water side */
    for(i=0;i<8;i++)p(B,trim,-W/2-0.2+i*0.97,0.55,-6.2,0.09,1,0.09);p(B,trim,0,1.07,-6.2,W+0.7,0.1,0.14);p(B,trim,-W/2-0.3,1.07,-4.3,0.14,0.1,3.9);p(B,trim,-W/2-0.3,0.55,-4.4,0.09,1,0.09);p(B,trim,W/2+0.3,1.07,-5.2,0.14,0.1,2.1);p(B,trim,W/2+0.3,0.55,-4.2,0.09,1.1,0.09);for(i=0;i<5;i++)p(B,0x8f877a,W/2+0.75+i*0.32,-0.12-i*0.24,-3.1,0.4,0.24,1.5);
    p(B,wall,0,h/2,0,W,h,Z);[-1,1].forEach(function(e){[-1,1].forEach(function(f){p(B,trim,e*W/2,h/2,f*Z/2,0.2,h,0.2);});});p(B,trim,0,h,0,W+0.24,0.18,Z+0.24);
    [1,-1].forEach(function(f){ /* a door and two wide windows on each side, a flower box under each */
      p(B,trim,0,1.1,f*(Z/2+0.03),1.3,2.24,0.1);p(B,[0x3f7f8a,0xf2c14e,0x9a3f2c,0x2f7f8a,0xe58aa6][k],0,1.06,f*(Z/2+0.07),1.05,2.06,0.1);p(B,0xffe2a0,0,1.5,f*(Z/2+0.12),0.7,0.8,0.04);p(S,0xe8c05a,0.4,1,f*(Z/2+0.16),0.09,0.09,0.09);
      [-1,1].forEach(function(e){var x=e*2.05;p(B,trim,x,1.6,f*(Z/2+0.03),1.75,1.4,0.1);p(B,0xffe2a0,x,1.6,f*(Z/2+0.07),1.5,1.16,0.08);p(B,trim,x,1.6,f*(Z/2+0.11),0.07,1.16,0.06);p(B,trim,x,1.72,f*(Z/2+0.11),1.5,0.06,0.06);
        p(B,0x7a4a2c,x,0.82,f*(Z/2+0.2),1.6,0.2,0.28);for(j=0;j<5;j++){p(I,0x4f8a3a,x-0.62+j*0.31,0.98,f*(Z/2+0.22),0.3,0.24,0.28);p(I,[0xe0578a,0xf0a429,0xd94a35][(j+k)%3],x-0.62+j*0.31,1.1,f*(Z/2+0.25),0.17,0.15,0.17);}});});
    for(i=0;i<8;i++)p(B,cloth[i%2],-W/2+0.4+i*0.8,2.42,Z/2+0.62,0.8,0.06,1.35,0,0.36);for(i=0;i<8;i++)p(S,cloth[i%2],-W/2+0.4+i*0.8,2.16,Z/2+1.24,0.78,0.34,0.1);            /* striped awning, scalloped edge */
    if(k===0||k===2){ /* tiled gable with a small window */
      p(G,wall,0,h+0.5,0,W,1.62,Z);var sl=Math.atan2(1.72,Z/2+0.55),L=Math.hypot(1.72,Z/2+0.55);[1,-1].forEach(function(f){p(B,roof,0,h+0.72,f*(Z/4+0.28),W+0.9,0.15,L,0,f*sl);for(j=0;j<9;j++)p(B,j%2?0x9b4f39:0xb4654a,-W/2-0.15+j*0.84,h+0.8,f*(Z/4+0.28),0.26,0.13,L,0,f*sl);});p(C,0x7a3f2e,0,h+1.62,0,0.26,W+1,0.26,0,0,Math.PI/2);
      [-1,1].forEach(function(e){p(C,trim,e*(W/2+0.02),h+0.6,0,0.8,0.12,0.8,0,0,Math.PI/2);p(C,0xffe2a0,e*(W/2+0.06),h+0.6,0,0.6,0.12,0.6,0,0,Math.PI/2);});
    }else if(k===1||k===3){p(P4,roof,0,h+1.05,0,W+1.4,2,Z+1.6);p(P4,trim,0,h+0.16,0,W+1.7,0.3,Z+1.9);p(S,0xe8c05a,0,h+2.05,0,0.34,0.4,0.34);}
    else{ /* a roof terrace */
      p(B,0xe8dcc8,0,h+0.12,0,W+0.4,0.14,Z+0.4);[1,-1].forEach(function(f){p(B,trim,0,h+1,f*(Z/2+0.1),W+0.3,0.09,0.09);for(i=0;i<8;i++)p(B,0xffffff,-W/2+i*W/7,h+0.58,f*(Z/2+0.1),0.07,0.84,0.07);});[1,-1].forEach(function(e){p(B,trim,e*(W/2+0.1),h+1,0,0.09,0.09,Z+0.2);for(i=0;i<5;i++)p(B,0xffffff,e*(W/2+0.1),h+0.58,-Z/2+i*Z/4,0.07,0.84,0.07);});
      p(K,cloth[0],-1.7,h+2.5,0,2.5,0.7,2.5);p(C,0xf3ede2,-1.7,h+1.3,0,0.08,2.2,0.08);p(C,0xb98a5a,-1.7,h+0.95,0,1,0.07,1);}
    /* on the roof, so you know it from the water: a cup, a paper boat, a fish, a momo, a cloud with a cup */
    var y=h+(k===4?1.5:k===1||k===3?2.4:2.1),x0=k===4?1.5:0;
    if(k===0){p(T,0xffffff,0,y+0.3,0,1.05,-0.95,1.05);p(C,0x5a3320,0,y+0.75,0,0.9,0.06,0.9);p(D,0xffffff,0.62,y+0.3,0,0.62,0.62,0.7);p(C,0xffffff,0,y-0.22,0,1.6,0.08,1.6);p(I,0xffffff,-0.1,y+1.2,0,0.3,0.4,0.3);p(I,0xffffff,0.12,y+1.62,0,0.22,0.34,0.22);}
    else if(k===1){p(G,0xffffff,0,y+0.5,0,0.22,1.5,1.15);p(B,0xf2f6f8,0,y-0.05,0.42,1.9,0.5,0.06,0,0.5);p(B,0xe3ecf0,0,y-0.05,-0.42,1.9,0.5,0.06,0,-0.5);p(P4,0xffffff,0,y+0.45,0,1.1,1.1,0.5);}
    else if(k===2){p(S,0xf0932b,0,y+0.35,0,1.7,0.9,0.5);p(P4,0xe0701f,-1,y+0.35,0,0.8,0.9,0.16,0,0,-Math.PI/2);p(S,0xffffff,0.5,y+0.5,0.2,0.2,0.2,0.12);p(S,0x1b1512,0.54,y+0.5,0.26,0.1,0.1,0.08);p(S,0xffffff,0.5,y+0.5,-0.2,0.2,0.2,0.12);p(S,0x1b1512,0.54,y+0.5,-0.26,0.1,0.1,0.08);p(K,0xe0701f,0,y+0.95,0,0.6,0.4,0.14);}
    else if(k===3){p(S,0xfff3dc,0,y+0.25,0,1.7,1.1,1.7);for(i=0;i<10;i++){var a=i*0.628;p(S,0xf4e2c0,Math.sin(a)*0.42,y+0.62,Math.cos(a)*0.42,0.2,0.5,0.2);}p(S,0xfff3dc,0,y+0.86,0,0.42,0.34,0.42);[-0.25,0.25].forEach(function(e){p(S,0x3a2418,e,y+0.3,0.8,0.12,0.16,0.1);p(S,0xf2a0a0,e*1.9,y+0.16,0.72,0.2,0.12,0.1);});}
    else{[[0,0,1.2],[-0.62,-0.12,0.8],[0.62,-0.1,0.86],[0.25,0.28,0.8]].forEach(function(e){p(S,0xffffff,x0+e[0],y+0.3+e[1],0,e[2],e[2]*0.8,e[2]*0.8);});p(T,0xe58aa6,x0,y+1.05,0,0.6,-0.55,0.6);p(D,0xe58aa6,x0+0.36,y+1.05,0,0.36,0.36,0.5);}
    /* tables with stools: two in front, three over the water. SEATS below are the stools */
    TABLES.forEach(function(t,n){p(C,0xb98a5a,t[0],0.78,t[1],1,0.07,1);p(C,0x5c3622,t[0],0.42,t[1],0.1,0.72,0.1);p(C,0x5c3622,t[0],0.1,t[1],0.55,0.05,0.55);
      [[0.15,0.1],[-0.2,-0.12]].forEach(function(c){p(C,0xf6f0e4,t[0]+c[0],0.86,t[1]+c[1],0.12,0.11,0.12);});p(C,0xd98a3a,t[0]+0.05,0.88,t[1]-0.28,0.12,0.16,0.12);p(I,0xf0a429,t[0]+0.05,1.02,t[1]-0.28,0.2,0.16,0.2);
      [-1,1].forEach(function(e){p(C,cloth[0],t[0]+e*0.92,0.44,t[1],0.42,0.08,0.42);p(C,0x5c3622,t[0]+e*0.92,0.22,t[1],0.3,0.4,0.3);});
      if(n!==1){p(C,0xf3ede2,t[0],1.5,t[1],0.07,2.9,0.07);for(i=0;i<8;i++){var a=i*Math.PI/4;p(K,cloth[i%2],t[0]+Math.sin(a)*0.02,2.85+i*0.001,t[1]+Math.cos(a)*0.02,2.7-(i%2)*0.5,0.62+(i%2)*0.1,2.7-(i%2)*0.5);}p(S,cloth[0],t[0],3.2,t[1],0.16,0.16,0.16);}});
    [-1,1].forEach(function(e){p(T,0xa8522f,e*(W/2+0.1),0.36,5.5,0.62,-0.6,0.62);p(I,0x4f8a3a,e*(W/2+0.1),0.95,5.5,0.95,0.9,0.95);for(j=0;j<7;j++)p(I,[0xf08a1c,0xf5b52a][j%2],e*(W/2+0.1)+Math.sin(j*2.4)*0.36,1.02+(j%3)*0.14,5.5+Math.cos(j*2.4)*0.36,0.24,0.2,0.24);      /* marigolds */
      p(C,0x5c3622,e*(W/2+0.35),1.5,-6.15,0.09,3.1,0.09);p(C,0x5c3622,e*(W/2+0.35),1.5,5.7,0.09,3.1,0.09);});
    for(i=0;i<4;i++)p(B,0x8f877a,0,-0.2-i*0.24,6+i*0.36,2,0.24,0.42);
    p(B,0x5c3622,0,3.35,Z/2+0.35,3.5,1.02,0.1);p(B,0x5c3622,0,3.35,-Z/2-0.35,3.5,1.02,0.1);
    return partGeo(q);}
  for(var k=0;k<5;k++)out.push(make(k));return out;
}
var TABLES=[[-2.2,4.2],[2.3,4.3],[-2.3,-4.2],[0.15,-4.9],[2.5,-4.1]];
/* the grounds of Ratna Mandir on the real map (OpenStreetMap), and where the palace stands in them */
var ESTATE=[[-83,-400],[-76,-416],[-47,-420],[-26,-402],[97,-421],[164,-432],[192,-421],[229,-414],[258,-414],[262,-395],[214,-352],[201,-346],[180,-337],[106,-316],[62,-306],[31,-294],[16,-281],[-48,-133],[-53,-133],[-155,-178],[-183,-183],[-214,-185],[-98,-371]],PALACE_AT=[119,-360,-1.36];
function inPoly(p,x,y){var on=false;for(var i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])on=!on;return on;}
function cafeSpots(){ /* between the path and the water, where nothing stands yet */
  if(CITY.cafeAt)return CITY.cafeAt;var o=[],y,x,i;
  for(y=-150;y<1400&&o.length<20;y+=6){
    for(x=-330;x<330;x+=3)if(cityY(x,y)<-0.3&&cityY(x+3,y)>=-0.3){
      var gx=cityY(x+12,y)-cityY(x-12,y),gy=cityY(x,y+12)-cityY(x,y-12),h=Math.atan2(gx,gy),sx=Math.sin(h),cy=Math.cos(h),done=false;   /* h: from the lake to the land */
      for(var d=8;d<34&&!done;d+=3){var X=x+sx*d,Y=y+cy*d,lo=1e9,hi=-1e9,ok=true;
        if(o.some(function(q){return Math.hypot(q[0]-X,q[1]-Y)<30;})||inPoly(ESTATE,X,Y)||Math.hypot(X-CITY_START[0],Y-CITY_START[1])<17||CITY.taken.some(function(k){return Math.hypot(k[0]-X,k[1]-CITY_S0-Y)<k[2]+8.5;}))continue;
        for(i=0;i<20&&ok;i++){var a=i*0.314,r=i%2?7.6:5,px=X+Math.cos(a)*r,py=Y+Math.sin(a)*r,g=cityY(px,py),n=nearestStreet(px,py);if(insideHouse(px,py)||wallGap(px,py,1.2)||n.d<n.g[2]+0.7)ok=false;if(r===5){lo=Math.min(lo,g);hi=Math.max(hi,g);if(g<0.25)ok=false;}}
        if(ok&&hi-lo<1.7){o.push([X,Y,h,hi+0.12]);done=true;}}
      if(done)break;}
  }
  return CITY.cafeAt=o;
}
function cafeTexture(){
  var cv=document.createElement('canvas');cv.width=1024;cv.height=1024;var x=cv.getContext('2d');x.textAlign='center';
  CAFES.forEach(function(g,i){var X=(i%2)*512,Y=(i>>1)*128;x.fillStyle=g[2];x.fillRect(X,Y,512,128);x.strokeStyle=g[3];x.globalAlpha=.55;x.lineWidth=5;x.strokeRect(X+9,Y+9,494,110);x.globalAlpha=1;x.fillStyle=g[3];x.font='800 50px "Segoe UI",system-ui,'+NE_FONT;x.fillText(g[0],X+256,Y+64);x.font='700 34px "Segoe UI",system-ui,'+NE_FONT;x.fillText(g[1],X+256,Y+106);});
  var t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
function buildCafes(lamps){
  CAFE_G=CAFE_G||cafeShapes();cafeMat=new THREE.MeshLambertMaterial({vertexColors:true});cafeAt=[];var P=[],U=[],bulbs=[],glow=[];
  cafeSpots().forEach(function(q,n){
    var m=new THREE.Mesh(CAFE_G[n%5],cafeMat),h=q[2],X=q[0],Y=q[1],y0=q[3],s=Math.sin(h),c=Math.cos(h);m.position.set(X,y0,-(Y+CITY_S0));m.rotation.y=Math.PI-h;m.castShadow=m.receiveShadow=true;cityChunk(m,Y+CITY_S0);
    function at(x,z){return [X-c*x+s*z,Y+s*x+c*z];}                               /* from the drawing's own x,z to the map */
    var w=[at(-3.3,-2.2),at(3.3,-2.2),at(3.3,2.2),at(-3.3,2.2)],k='cafe'+n;CITY.solids=CITY.solids||{};if(!CITY.solids[k])addWalls(CITY.solids[k]={p:w,top:y0+4,tile:null},w);
    TABLES.forEach(function(t){var a=at(t[0],t[1]);colliders.push({s:a[1]+CITY_S0,dx:a[0],r:0.5});});CITY.taken.push([X,Y+CITY_S0,8]);
    if(!CITY.solids[k+'d']){var A=[X,Y,h];addWalls(CITY.solids[k+'d']={hoof:true,tile:null},[at(-3.75,-6.35),at(3.75,-6.35),at(3.75,5.85),at(-3.75,5.85)]);
      addFloor(A,-3.7,3.7,2,5.85,y0+0.1);addFloor(A,-3.7,3.7,-6.3,-2,y0+0.1);[-1,1].forEach(function(e){addFloor(A,e<0?-3.85:3.2,e<0?-3.2:3.85,-2.1,2.1,y0+0.1);});addFloor(A,-3.8,3.8,5.8,8.2,y0+0.1,y0-1.1);var sd=at(4.55,-3.1);addFloor([sd[0],sd[1],Math.atan2(-c,s)],-0.8,0.8,-0.95,0.95,y0+0.1,y0-1.15);
      [[at(-3.7,-6.25),at(3.7,-6.25),at(3.7,-6.1),at(-3.7,-6.1)],[at(-3.62,-6.2),at(-3.5,-6.2),at(-3.5,-2.3),at(-3.62,-2.3)],[at(3.5,-6.2),at(3.62,-6.2),at(3.62,-4.1),at(3.5,-4.1)]].forEach(function(p,i){addWalls(CITY.solids[k+'r'+i]={tile:null},p);});}
    var tb=TABLES.map(function(t){return [-1,1].map(function(e){var a=at(t[0]+e*0.92,t[1]),b=at(t[0],t[1]);return [a[0],a[1],Math.atan2(b[0]-a[0],b[1]-a[1]),y0];});});cafeAt.push({x:X,y:Y,t:tb,on:null,n:n});
    var i=n%8,u0=(i%2)*0.5,v1=1-(i>>1)*0.125;[1,-1].forEach(function(f){[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]].forEach(function(e){var a=at(e[0]*1.68*f,f*2.52);P.push(a[0],y0+3.35+e[1]*0.44,-(a[1]+CITY_S0));U.push(u0+(e[0]+1)/4,v1-(1-e[1])/2*0.125);});});
    [[-6.15,1],[5.7,1]].forEach(function(z){for(var j=0;j<=10;j++){var t=j/10,a=at(lerp(-3.55,3.55,t),z[0]);bulbs.push(a[0],y0+3-Math.sin(t*Math.PI)*0.45,-(a[1]+CITY_S0));}});
    [1,-1].forEach(function(f){[[-2.05,1.6,0.75,0.58],[2.05,1.6,0.75,0.58],[0,1.5,0.35,0.4]].forEach(function(v){[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]].forEach(function(e){var a=at(v[0]+e[0]*v[2]*f,f*(v[0]?2.215:2.245));glow.push(a[0],y0+v[1]+e[1]*v[3],-(a[1]+CITY_S0));});});});
    [[0,4.6],[0,-4.6]].forEach(function(z){var a=at(z[0],z[1]);lamps.push([a[0],a[1],Math.max(2,y0+2.7-cityY(a[0],a[1]))]);});
  });
  if(!P.length)return;var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));world.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:cafeTexture(),color:0xe6ddd2,side:THREE.DoubleSide,userData:{lit:true}})));
  cafeBulbs=[bulbs,glow];
}
function cafeLights(){ /* strings of small lamps and warm windows, once it gets dark */
  if(!cafeAt.length||!lampGlow)return;var w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute(cafeBulbs[1],3));w=new THREE.Mesh(w,new THREE.MeshBasicMaterial({color:0xffbe62,transparent:true,depthWrite:false,side:THREE.DoubleSide}));w.userData.k=0.85;world.add(w);lampGlow.push(w);
  [[cafeBulbs[0],0.42,1]].forEach(function(q){var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(q[0],3));
    var m=new THREE.Points(g,new THREE.PointsMaterial({map:softDot(),size:q[1],transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));m.userData.k=q[2];m.renderOrder=12;world.add(m);lampGlow.push(m);});
}
function cafeGuests(dt,px,py){ /* pairs at the tables while the cafe is open; only near you */
  if(!inPokhara()||(LIFE.cafeT=(LIFE.cafeT||0)-dt)>0)return;LIFE.cafeT=0.6;var h=worldClock.hour,open=h>5&&h<22.5;
  cafeAt.forEach(function(f){var d=Math.hypot(f.x-px,f.y-py);if(f.on&&(f.fill!==LIFE.list||!f.on.some(function(a){return LIFE.list.indexOf(a)>=0;})))f.on=null;
    if(f.on||d>58||!open)return;f.on=[];f.fill=LIFE.list;
    f.t.forEach(function(t,i){if((i*7+f.n*3)%5>(quality.level>1?1:3))return;var pr=[];t.forEach(function(q,j){if(pr.length<j)return;var a=lifeAdd((i+j+f.n)%2?LK.sitw:LK.sitm,{g:nearestStreet(q[0],q[1]).g,t:0},q[0],q[1]);if(!a)return;a.x=q[0];a.y=q[1];a.fy=q[3]+0.06;a.h=a.h0=q[2];a.still=true;a.wait=1e9;pr.push(a);f.on.push(a);});pr.forEach(function(a){a.pals=pr;});});});
}
/* ================= RATNA MANDIR =================
   King Mahendra's palace by the lake, in its real grounds. What is known and used here: it was finished in
   2015 BS for Queen Ratna, a cottage of stone, mud and wood without cement, three floors, eleven rooms, stones
   on the roof, a balcony that looks at the lake and Raniban, cane furniture inside, a high wall on the land side,
   a long 38-room building along the road, and a lake house. Its outline is on the map. The arrangement of the
   rooms and the furniture are ours. Local directions: +z looks at the lake, x runs along the front. */
var PAL={W:11.5,D:8.5,H:3.4,rooms:[
  [0,-11.5,-4,0,8.5,'बैठक','Lounge'],[0,-11.5,-4,-8.5,0,'भोजन कक्ष','Dining room'],[0,4,11.5,0,8.5,'सभा कक्ष','Meeting room'],[0,4,11.5,-8.5,0,'अंगरक्षकको कोठा','Room of the king’s guard'],[0,-4,4,-8.5,8.5,'रत्न मन्दिर','The hall'],
  [1,-11.5,-4,0,8.5,'बस्ने कोठा','Sitting room'],[1,-11.5,-4,-8.5,0,'युवराजको सुत्ने कोठा','Crown prince’s bedroom'],[1,4,11.5,0,8.5,'खेल कक्ष','Games room'],[1,4,11.5,-8.5,0,'पाहुना कोठा','Guest bedroom'],
  [2,-11.5,-4,-6,6,'राजाको सुत्ने कोठा','The king’s bedroom'],[2,4,11.5,-6,6,'रानीको सुत्ने कोठा','The queen’s bedroom'],[2,-4,4,-6,8.5,'पूजा कोठा','Prayer room']]};
var palMat=null,palGeo=null,palLamps=[];
function stoneTexture(){ /* round field stones laid in mud */
  var cv=document.createElement('canvas');cv.width=cv.height=512;var x=cv.getContext('2d'),r=mulberry32(12),i,j;x.fillStyle='#8a7a66';x.fillRect(0,0,512,512);
  for(j=0;j<11;j++){var X=-30*(j%2);while(X<512){var w=34+r()*46,h=46.5,g=168+r()*74|0,k=r();x.fillStyle='rgb('+(g+(k<0.3?10:0))+','+(g-4)+','+(g-(k<0.3?26:14))+')';
      [0,512].forEach(function(o){x.beginPath();x.roundRect(X+2-o,j*h+2+r()*2,w-4,h-5,9);x.fill();});x.fillStyle='rgba(255,255,255,.14)';x.fillRect(X+7,j*h+5,w-16,5);x.fillStyle='rgba(50,36,26,.16)';x.fillRect(X+6,j*h+h-11,w-13,5);X+=w;}}
  for(i=0;i<900;i++){x.fillStyle=r()<0.5?'rgba(60,46,32,.10)':'rgba(255,250,235,.12)';x.fillRect(r()*512,r()*512,2+r()*5,2+r()*4);}
  var t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
function palaceShape(){ /* three lists of parts, and the walls, floors and lamps that go with them */
  var B=new THREE.BoxGeometry(1,1,1),Cy=new THREE.CylinderGeometry(0.5,0.5,1,10),S=new THREE.SphereGeometry(0.5,10,8),I=new THREE.IcosahedronGeometry(0.5,1),P4=new THREE.ConeGeometry(0.7071,1,4).rotateY(Math.PI/4),
    st=[],wd=[],fu=[],walls=[],floors=[],lamps=[],glow=[],W=PAL.W,D=PAL.D,H=PAL.H,RY=2*H+5.6,EV=9.4,i,k,m=new THREE.Object3D();
  function put(l,g,c,x,y,z,sx,sy,sz,rx,ry,rz){m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx||0,ry||0,rz||0);m.updateMatrix();l.push({geo:g,color:new THREE.Color(c),mat:m.matrix.clone()});}
  function roofY(z){return 2*H+5.6*(1-Math.abs(z)/EV);}
  function rail(x0,z0,x1,z1,a,b){var l=Math.hypot(x1-x0,z1-z0)||1,nx=(z1-z0)/l*0.06,nz=-(x1-x0)/l*0.06;walls.push([[[x0+nx,z0+nz],[x1+nx,z1+nz],[x1-nx,z1-nz],[x0-nx,z0-nz]],a,b]);}
  /* a wall with real openings. holes: [middle, width, bottom, top, 'w' window | 'd' door]; inn: which side is indoors (0: both) */
  function wall(x0,z0,x1,z1,y,h,holes,thick,inn,poly){
    var l=Math.hypot(x1-x0,z1-z0),a=Math.atan2(-(z1-z0),x1-x0),s=new THREE.Shape(),ux=(x1-x0)/l,uz=(z1-z0)/l;
    if(poly)poly.forEach(function(p,i){s[i?'lineTo':'moveTo'](p[0],p[1]);});else{s.moveTo(0,0);s.lineTo(l,0);s.lineTo(l,h);s.lineTo(0,h);}
    holes.forEach(function(o){var q=new THREE.Path(),b=Math.max(o[2],0.001);q.moveTo(o[0]-o[1]/2,b);q.lineTo(o[0]-o[1]/2,o[3]);q.lineTo(o[0]+o[1]/2,o[3]);q.lineTo(o[0]+o[1]/2,b);s.holes.push(q);});
    var g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).translate(0,0,-0.5);
    if(inn)put(st,g,0xffffff,x0,y,z0,1,1,thick,0,a);
    (inn?[inn]:[1,-1]).forEach(function(e){var o=inn?thick/2+0.02:0.05;put(fu,g,0xf0e4cc,x0+uz*-e*o,y-0.03,z0+ux*e*o,1,1,inn?0.04:0.1,0,a);});
    holes.forEach(function(o){var X=x0+ux*o[0],Z=z0+uz*o[0],w=o[1],t=thick+0.16,yb=y+o[2],hh=o[3]-o[2],L=inn?wd:fu;
      function f(du,yy,wu,hy,tt,c){put(L,B,c||0x5c3622,X+ux*du,yy,Z+uz*du,wu,hy,tt,0,a);}
      f(-w/2,yb+hh/2,0.14,hh+0.1,t);f(w/2,yb+hh/2,0.14,hh+0.1,t);f(0,yb+hh+0.05,w+(inn?0.7:0.2),0.2,t+0.05,0x6b4128);
      if(o[4]==='w'){f(0,yb-0.04,w+0.5,0.14,t+0.16,0x6b4128);f(0,yb+hh/2,0.07,hh,0.07);f(0,yb+hh*0.66,w,0.06,0.07);glow.push([X,yb+hh/2,Z,w,hh,a]);
        if(inn)[-1,1].forEach(function(e){put(wd,B,0x2f6f6a,X+ux*e*(w*0.75)+uz*inn*(thick/2+0.05),yb+hh/2,Z+uz*e*(w*0.75)-ux*inn*(thick/2+0.05),w*0.46,hh,0.06,0,a);});}});
    var cuts=holes.filter(function(o){return o[4]==='d';}).sort(function(p,q){return p[0]-q[0];}),u=0;cuts.concat([[l,0]]).forEach(function(o){var e=o[0]-o[1]/2;if(e-u>0.05){var n=thick/2,p=[[x0+ux*u-uz*n,z0+uz*u+ux*n],[x0+ux*e-uz*n,z0+uz*e+ux*n],[x0+ux*e+uz*n,z0+uz*e-ux*n],[x0+ux*u+uz*n,z0+uz*u-ux*n]];walls.push([p,y,y+H,y+h]);}u=o[0]+o[1]/2;});
  }
  function floor(k,x0,x1,z0,z1,c){floors.push([x0,x1,z0,z1,k*H]);put(fu,B,c||0x9a6a40,(x0+x1)/2,k*H-0.13,(z0+z1)/2,x1-x0,0.24,z1-z0);if(k)put(fu,B,0xf0e4cc,(x0+x1)/2,k*H-0.27,(z0+z1)/2,x1-x0,0.05,z1-z0);for(var x=x0+0.7;x<x1;x+=0.7)put(fu,B,0x7d5430,x,k*H,(z0+z1)/2,0.03,0.012,z1-z0);}
  /* foot, floors, stairs */
  put(st,B,0xcfc6b8,0,-1.35,0,2*W+0.6,2.5,2*D+0.6);put(st,B,0xcfc6b8,0,-1.35,D+1.7,2*W+0.4,2.46,3.3);
  floor(0,-W,W,-D,D);floor(0,-W,W,D,D+3.2,0xa87b4f);
  floor(1,-W,-3.85,-D,D);floor(1,-3.85,-2.1,-0.5,D);floor(1,-3.85,-2.1,-D,-6.3);floor(1,-2.1,W,-D,D);floor(1,-W,W,D,D+3.2,0xa87b4f);
  floor(2,-W,2.1,-D,D);floor(2,2.1,3.85,-0.5,D);floor(2,2.1,3.85,-D,-6.3);floor(2,3.85,W,-D,D);
  [[0,-1],[1,1]].forEach(function(q){var x=q[1]*2.975,Y=q[0]*H,up=q[0]?1:-1;floors.push(q[0]?[2.1,3.85,-6.3,-0.5,H,2*H]:[-3.85,-2.1,-6.3,-0.5,H,0]);
    for(i=0;i<17;i++){var z=q[0]?-6.3+(i+0.5)*0.341:-0.5-(i+0.5)*0.341;put(fu,B,i%2?0x8a5a34:0x94623a,x,Y+(i+0.5)*0.2,z,1.75,0.2,0.36);}
    var e=q[1]*2.1;rail(e,-6.3,e,-0.5,Y,Y+2*H);for(i=0;i<9;i++){var zz=-6.2+i*0.7,yy=Y+(q[0]?(zz+6.3):(-0.5-zz))/5.8*H;put(fu,B,0x5c3622,e,yy+0.5,zz,0.07,1,0.07);put(fu,B,0x5c3622,e,Y+H+0.5,zz,0.07,1,0.07);}
    put(fu,B,0x6b4128,e,Y+H/2+1,-3.4,0.11,0.1,6.75,-up*Math.atan2(H,5.8));put(fu,B,0x6b4128,e,Y+H+1.02,-3.4,0.11,0.09,5.8);
    var fr=q[0]?-6.3:-0.5;rail(Math.min(e,q[1]*3.85),fr,Math.max(e,q[1]*3.85),fr,Y+H,Y+2*H);put(fu,B,0x6b4128,x,Y+H+1.02,fr,1.75,0.09,0.11);for(i=0;i<3;i++)put(fu,B,0x5c3622,e+q[1]*(0.4+i*0.5),Y+H+0.5,fr,0.07,1,0.07);});
  /* outer walls, two floors */
  for(k=0;k<2;k++){var y=k*H,wn=[0.85,2.35];
    wall(-W,D,W,D,y,H,[[2.2,1.5].concat(wn,'w'),[5.3,1.5].concat(wn,'w'),[11.5,k?1.7:2].concat([0,2.5],'d'),[17.7,1.5].concat(wn,'w'),[20.8,1.5].concat(wn,'w'),[8.9,1].concat(wn,'w'),[14.1,1].concat(wn,'w')],0.5,-1);
    wall(-W,-D,W,-D,y,H,[[2.4,1.5].concat(wn,'w'),[5.4,1.5].concat(wn,'w'),[11.5,k?1.4:1.6].concat(k?wn:[0,2.5],k?'w':'d'),[17.6,1.5].concat(wn,'w'),[20.6,1.5].concat(wn,'w')],0.5,1);
    [-1,1].forEach(function(e){wall(e*W,-D,e*W,D,y,H,[[2.6,1.5].concat(wn,'w'),[5.6,1.5].concat(wn,'w'),[11.4,1.5].concat(wn,'w'),[14.4,1.5].concat(wn,'w')],0.5,e>0?1:-1);
      wall(e*4,-D+0.25,e*4,D-0.25,y,H,[[0.95,1.35,0,2.4,'d'],[12.6,1.5,0,2.4,'d']],0.2,0);wall(Math.min(e*4,e*(W-0.25)),0,Math.max(e*4,e*(W-0.25)),0,y,H,[],0.2,0);});}
  /* the top floor, under the roof */
  [-1,1].forEach(function(e){wall(e*W,-EV+0.2,e*W,EV-0.2,2*H,6,[[EV-2.2,1.2,0.8,2.2,'w'],[EV+1.8,1.2,0.8,2.2,'w']],0.5,e>0?1:-1,[[0,0],[2*EV-0.4,0],[EV-0.2,5.3]]);
    wall(e*4,-6,e*4,6,2*H,3,[[8.8,1.5,0,2.2,'d']],0.2,0,[[0,0],[12,0],[12,1.95],[9.6,3.4],[6,5.4],[2.4,3.4],[0,1.95]]);
    wall(-W+0.2,e*6,e>0?-3.4:W-0.2,e*6,2*H,1.9,[],0.12,0);if(e>0){wall(3.4,6,W-0.2,6,2*H,1.9,[],0.12,0);}});
  wall(-3.4,D+0.05,3.4,D+0.05,2*H,3,[[3.4,2.6,0.7,2.3,'w']],0.4,-1,[[0,0],[6.8,0],[6.8,1.2],[3.4,4.1],[0,1.2]]);
  [-1,1].forEach(function(e){put(st,B,0xffffff,e*3.4,2*H+0.6,(D+5)/2+0.6,0.3,1.2,D-4.4);put(fu,B,0xf0e4cc,e*3.23,2*H+0.6,(D+5)/2+0.6,0.05,1.2,D-4.4);rail(e*3.4,5.9,e*3.4,D,2*H,3*H);});
  /* roofs: rows of stone slates over boards */
  var sl=Math.atan2(5.6,EV),L=Math.hypot(5.6,EV)+0.5;
  [1,-1].forEach(function(f){for(i=0;i<16;i++){var t=(i+0.5)/16,z=f*(EV+0.4)*(1-t),yy=2*H+5.6*t-0.1;var hf=f>0&&yy-2*H<4.1?clamp(4*(1-(yy-2*H-0.75)/3.35),0,4.1):0,Q=hf>0.1?[[-1,hf],[1,hf]]:[[0,0]];   /* the front slope is open where the gable stands */
      Q.forEach(function(e){var wi=e[0]?W+1.1-e[1]:2*W+2.2,X=e[0]*(e[1]+wi/2);put(wd,B,[0x6d6a68,0x7b7774,0x62605f,0x757070][(i*3)%4],X,yy+0.16,z,wi,0.14,L/16+0.22,f*(sl-0.07));put(fu,B,0xb98d5c,X-e[0]*0.35,yy+0.03,z,wi-0.7,0.08,L/16+0.12,f*sl);});}
    for(i=0;i<40;i++)if(f<0||Math.abs(-W-0.8+(i*7.3)%(2*W+1.6))>4.6)put(wd,B,[0x8a8683,0x5a5858,0x96908a][i%3],-W-0.8+(i*7.3)%(2*W+1.6),2*H+5.6*(((i*0.37)%1)*0.92+0.03)+0.16,f*(EV+0.3)*(1-(((i*0.37)%1)*0.92+0.03)),0.8,0.13,0.6,f*sl);});
  put(wd,B,0x4f4c4b,0,RY+0.14,0,2*W+2.4,0.24,0.5);
  [-1,1].forEach(function(e){var p=new THREE.Vector3(e*4.15,2*H+0.72,7.9),q=new THREE.Vector3(0,2*H+4.02,2.35),o=new THREE.Object3D();o.position.copy(p).add(q).multiplyScalar(0.5);o.lookAt(q);o.rotateZ(e*0.6);o.scale.set(0.95,0.3,p.distanceTo(q)+0.3);o.updateMatrix();fu.push({geo:B,color:new THREE.Color(0xb98d5c),mat:o.matrix.clone()});});   /* boards along the valley between the two roofs */
  [-1,1].forEach(function(e){[1,-1].forEach(function(f){put(wd,B,0x6b4128,e*(W+0.95),2*H+2.7,f*EV/2,0.12,0.34,L,f*sl);});});
  var s2=Math.atan2(2.95,3.9);[-1,1].forEach(function(e){for(i=0;i<8;i++){var t=(i+0.5)/8;var za=Math.min(8.6,EV*(1-(1.05+3.2*t)/5.6)),zb=D+0.95;put(wd,B,[0x6d6a68,0x7b7774,0x62605f][i%3],e*4*(1-t),2*H+1.05+3.2*t,(za+zb)/2,0.66,0.13,zb-za,0,0,-e*(s2-0.06));put(fu,B,0xb98d5c,e*4*(1-t),2*H+0.95+3.2*t,(za+D)/2+0.1,0.68,0.06,Math.max(0.1,D-za+0.1),0,0,-e*s2);}put(wd,B,0x6b4128,e*2,2*H+2.62,D+1.0,5.1,0.26,0.12,0,0,-e*s2);});put(wd,B,0x4f4c4b,0,2*H+4.3,5.8,0.4,0.2,7.3);
  [-7.4,7.4].forEach(function(x){put(st,B,0xffffff,x,RY+0.6,0,1.2,1.7,0.9);put(wd,B,0x4f4c4b,x,RY+1.5,0,1.5,0.16,1.2);[-0.25,0.25].forEach(function(o){put(wd,Cy,0xa8522f,x+o,RY+1.8,0,0.34,0.5,0.34);});});
  /* the veranda and, above it, the balcony */
  [-11.2,-6.8,-2.4,2.4,6.8,11.2].forEach(function(x){put(st,B,0xffffff,x,0.55,D+3,0.6,1.1,0.6);put(wd,Cy,0x6b4128,x,2.1,D+3,0.26,2.2,0.26);put(wd,B,0x6b4128,x,3.05,D+3,0.9,0.18,0.3);put(wd,Cy,0x6b4128,x,H+1.6,D+3,0.18,3.2,0.18);});
  put(wd,B,0x5c3622,0,3.22,D+3,2*W+0.4,0.24,0.26);put(wd,B,0x5c3622,0,2*H-0.15,D+3,2*W+0.4,0.2,0.22);
  for(i=0;i<9;i++)put(wd,B,[0x6d6a68,0x7b7774,0x62605f][i%3],0,2*H+0.95-i*0.13,D+0.5+i*0.4,2*W+1.8,0.12,0.6,0.28);put(fu,B,0xa87b4f,0,2*H+0.32,D+2,2*W+1.4,0.08,3.7,0.32);
  function bal(x0,z0,x1,z1,y){var l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/0.36);for(var i=0;i<=n;i++)put(wd,B,0x7a4a2c,lerp(x0,x1,i/n),y+0.5,lerp(z0,z1,i/n),0.06,0.94,0.06);put(wd,B,0x6b4128,(x0+x1)/2,y+1,(z0+z1)/2,Math.abs(x1-x0)+0.12,0.1,Math.abs(z1-z0)+0.12);rail(x0,z0,x1,z1,y,y+H);}
  bal(-W+0.2,D+3,W-0.2,D+3,H);bal(-W+0.2,D+0.3,-W+0.2,D+3,H);bal(W-0.2,D+0.3,W-0.2,D+3,H);bal(-W+0.2,D+3,-2.4,D+3,0);bal(2.4,D+3,W-0.2,D+3,0);bal(-W+0.2,D+0.3,-W+0.2,D+3,0);bal(W-0.2,D+0.3,W-0.2,D+3,0);
  floors.push([-2.4,2.4,D+3.1,D+6.2,0,-1.5]);floors.push([-1.6,1.6,-D-2.6,-D+0.1,-1.2,0]);for(i=0;i<7;i++){put(st,B,0xd8d0c2,0,-0.1-i*0.21-0.5,D+3.3+i*0.42,4.8,1,0.5);if(i<5)put(st,B,0xd8d0c2,0,-0.1-i*0.22-0.5,-D-0.4-i*0.42,3.2,1,0.5);}
  /* ---- furniture: cane and carved wood ---- */
  function box(k,c,x,y,z,a,b,d,ry){put(fu,B,c,x,k*H+y,z,a,b,d,0,ry||0);}function block(k,x,z,a,d){walls.push([[[x-a/2,z-d/2],[x+a/2,z-d/2],[x+a/2,z+d/2],[x-a/2,z+d/2]],k*H,k*H+H]);}
  function sofa(k,x,z,ry,w){var c=Math.cos(ry),n=Math.sin(ry);function q(cc,lx,y,lz,a,b,d){box(k,cc,x+c*lx+n*lz,y,z-n*lx+c*lz,a,b,d,ry);}q(0xc79a5b,0,0.2,0,w,0.3,0.8);q(0xa23a34,0,0.42,0.04,w-0.16,0.16,0.7);q(0xc79a5b,0,0.62,-0.38,w,0.7,0.1);q(0xb5483e,0,0.68,-0.3,w-0.2,0.46,0.1);[-1,1].forEach(function(e){q(0xc79a5b,e*w/2,0.42,0,0.1,0.42,0.8);});var t=Math.abs(c)>0.5;block(k,x,z,t?w:0.8,t?0.8:w);}
  function table(k,x,z,a,d,h,c){box(k,c||0x6b4128,x,h,z,a,0.08,d);[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function(e){box(k,0x5c3622,x+e[0]*(a/2-0.1),h/2,z+e[1]*(d/2-0.1),0.08,h,0.08);});block(k,x,z,a,d);}
  function rug(k,x,z,a,d,c){box(k,c,x,0.014,z,a,0.02,d);box(k,0xe8c98a,x,0.02,z,a-0.4,0.02,d-0.4);box(k,c,x,0.026,z,a-0.6,0.02,d-0.6);for(var i=0;i<3;i++)put(fu,P4,0xe8c98a,x,k*H+0.045,z+(i-1)*d*0.27,0.5,0.01,0.5);}
  function pic(k,x,y,z,a,b,ry,n){var c=Math.cos(ry),s=Math.sin(ry);box(k,0xc79a3a,x,y,z,a,b,0.06,ry);function q(cc,lx,ly,w,h,o){box(k,cc,x+c*lx+s*o,y+ly,z-s*lx+c*o,w,h,0.02,ry);}q(0x9cc4dc,0,b*0.12,a-0.16,b*0.6,0.04);q([0x4f7f8f,0x3f7a4a,0x5b6f9a][n%3],0,-b*0.26,a-0.16,b*0.32,0.045);put(fu,P4,0xf6f4f0,x+c*(n%2?0.1:-0.12)*a+s*0.05,k*H+y,z-s*(n%2?0.1:-0.12)*a+c*0.05,Math.abs(c)>0.5?a*0.45:0.02,b*0.4,Math.abs(c)>0.5?0.02:a*0.45);}
  function bed(k,x,z,ry,w,c){var a=Math.cos(ry),n=Math.sin(ry);function q(cc,lx,y,lz,A,b,d){box(k,cc,x+a*lx+n*lz,y,z-n*lx+a*lz,A,b,d,ry);}q(0xc79a5b,0,0.28,0,w,0.24,2.2);q(0xf4efe4,0,0.48,0,w-0.12,0.2,2.1);q(c,0,0.56,0.35,w-0.06,0.12,1.4);[-0.25,0.25].forEach(function(e){q(0xffffff,e*w,0.64,-0.8,w*0.4,0.14,0.42);});q(0xc79a5b,0,0.85,-1.1,w,1.1,0.1);q(0xc79a5b,0,0.5,1.1,w,0.5,0.1);[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function(e){q(0xa87b45,e[0]*w/2,1.1,e[1]*1.1,0.09,2.2,0.09);});q(0xf6eedd,0,2.2,0,w+0.1,0.05,2.3);var t=Math.abs(a)>0.5;block(k,x,z,t?w:2.2,t?2.2:w);}
  function lamp(k,x,z){lamps.push([x,k*H+(k===2?2.7:2.75),z]);put(fu,Cy,0x5c3622,x,k*H+3.05,z,0.03,0.5,0.03);put(fu,S,0xffe6b0,x,k*H+(k===2?2.7:2.75),z,0.36,0.3,0.36);put(fu,Cy,0xc79a3a,x,k*H+(k===2?2.86:2.91),z,0.4,0.05,0.4);}
  function plant(k,x,z){put(fu,Cy,0xa8522f,x,k*H+0.22,z,0.42,0.44,0.42);for(var i=0;i<6;i++)put(fu,I,[0x3f7a34,0x4f8a3a][i%2],x+Math.sin(i*1.05)*0.2,k*H+0.75+(i%3)*0.2,z+Math.cos(i*1.05)*0.2,0.4,0.5,0.4);}
  /* hall */ rug(0,0,3.6,2.6,6,0x8a2f2a);rug(0,0,-4,2.2,5,0x8a2f2a);plant(0,-3.3,7.6);plant(0,3.3,7.6);pic(0,3.85,1.9,3,1.5,1,-Math.PI/2,0);pic(0,3.85,1.9,-3,1.5,1,-Math.PI/2,1);lamp(0,0,3);lamp(0,0,-5);lamp(1,0,3);lamp(1,0,-7.4);rug(1,0,3.6,2.6,6,0x2f5a7a);pic(1,-3.85,1.9,2.6,1.4,1,Math.PI/2,2);
  /* lounge */ rug(0,-7.8,4.4,4.4,4.6,0x8a2f2a);sofa(0,-7.8,1.0,0,2.6);sofa(0,-10.6,4.4,Math.PI/2,2.4);sofa(0,-7.8,7.4,Math.PI,2.4);table(0,-7.8,4.4,1.3,0.8,0.45);plant(0,-10.7,0.7);pic(0,-7.8,2,0.14,1.8,1.1,0,1);lamp(0,-7.8,4.4);
  /* dining */ table(0,-7.8,-4.3,4.6,1.3,0.76);for(i=0;i<8;i++){var cx=-9.4+(i>>1)*1.06,cz=-4.3+(i%2?1.05:-1.05);box(0,0xc79a5b,cx,0.45,cz,0.46,0.07,0.46);box(0,0xc79a5b,cx,0.8,cz+(i%2?0.21:-0.21),0.46,0.66,0.06);box(0,0x8a6236,cx,0.22,cz,0.34,0.42,0.34);put(fu,Cy,0xf4f1ea,cx,0.82,-4.3+(i%2?0.4:-0.4),0.32,0.03,0.32);put(fu,Cy,0xd9a441,cx+0.22,0.86,-4.3+(i%2?0.4:-0.4),0.09,0.14,0.09);}put(fu,S,0xd9a441,-7.8,0.95,-4.3,0.5,0.3,0.5);for(i=0;i<5;i++)put(fu,I,[0xe8912a,0xc93a2c,0xe0b030][i%3],-7.8+Math.sin(i*1.3)*0.13,1.08,-4.3+Math.cos(i*1.3)*0.13,0.18,0.18,0.18);pic(0,-7.8,2,-0.14,1.8,1.1,Math.PI,2);lamp(0,-7.8,-4.3);
  /* meeting room */ rug(0,7.8,4.4,5,5,0x2f5a7a);table(0,7.8,4.4,2.2,1.4,0.6);sofa(0,7.8,1.2,0,3);sofa(0,10.6,4.4,-Math.PI/2,2.4);sofa(0,7.8,7.4,Math.PI,3);pic(0,7.8,2,0.14,2.2,1.3,0,0);plant(0,10.8,0.7);lamp(0,7.8,4.4);
  /* the guard's room */ bed(0,10.2,-2.2,0,1.1,0x5f6f86);table(0,6,-0.8,1.4,0.7,0.76);box(0,0xc79a5b,6,0.45,-1.6,0.46,0.5,0.46);box(0,0x6b4128,10.9,1,-7.6,0.7,2,1);block(0,10.9,-7.6,0.7,1);lamp(0,7.8,-4.3);
  /* sitting room */ rug(1,-7.8,4.4,4.4,4.6,0x3f7a4a);sofa(1,-7.8,1,0,2.4);sofa(1,-10.6,4.4,Math.PI/2,2.4);table(1,-7.8,4.4,1.1,1.1,0.45);plant(1,-10.7,7.5);pic(1,-7.8,2,0.14,1.8,1.1,0,2);lamp(1,-7.8,4.4);
  /* crown prince */ bed(1,-9.4,-1.5,0,1.5,0x2e6da8);rug(1,-7,-4.8,2.6,2.6,0x2f5a7a);table(1,-10.6,-6.4,0.8,1.6,0.76);box(1,0xb23a30,-6,0.28,-1.2,0.9,0.4,0.36);put(fu,S,0xb23a30,-5.45,H+0.6,-1.2,0.3,0.36,0.24);box(1,0x5c3622,-6,0.05,-1.2,1.1,0.06,0.5);lamp(1,-7.8,-4.3);
  /* games room */ table(1,7.8,4.4,2.6,1.4,0.82,0x2f7a4d);[[1,1],[1,-1],[-1,1],[-1,-1],[0,1],[0,-1]].forEach(function(e){put(fu,Cy,0x17120e,7.8+e[0]*1.2,H+0.88,4.4+e[1]*0.6,0.13,0.02,0.13);});[0,1].forEach(function(e){box(1,0x5c3622,7.8,0.9,4.4+(e?0.7:-0.7),2.72,0.14,0.1);box(1,0x5c3622,7.8+(e?1.32:-1.32),0.9,4.4,0.1,0.14,1.5);});for(i=0;i<7;i++)put(fu,S,[0xffffff,0xc42a2a,0xe0b030,0x2a4ac4,0x17120e,0x3f8f55,0xe07a2a][i],7.2+i*0.17,H+0.92,4.3+(i%3)*0.16,0.09,0.09,0.09);table(1,10.4,1.4,0.9,0.9,0.7,0xe8dcc0);sofa(1,7,1,0,2);lamp(1,7.8,4.4);
  /* guest bedroom */ bed(1,9.6,-1.5,0,1.8,0x9b2a5c);rug(1,7,-5,2.6,2.6,0x8a2f2a);box(1,0x6b4128,10.9,1,-6.9,0.7,2,1.4);block(1,10.9,-6.9,0.7,1.4);pic(1,7.4,2,-0.14,1.3,0.9,Math.PI,0);lamp(1,7.8,-4.3);
  /* under the roof */ bed(2,-9.6,-1,Math.PI/2,2,0x8a2f2a);rug(2,-6.6,1,2.8,4,0x8a2f2a);table(2,-8,4.9,1.8,0.7,0.76);lamp(2,-7.8,0);bed(2,9.6,-1,-Math.PI/2,2,0xd98aa0);rug(2,6.6,1,2.8,4,0x9b2a5c);table(2,8,4.9,1.8,0.7,0.76);box(2,0xc9dde6,8,1.3,5.3,0.8,1,0.05);lamp(2,7.8,0);
  /* prayer room, under the front gable */ box(2,0x6b4128,0,0.35,7.6,2.2,0.7,0.8);box(2,0xa2342c,0,0.72,7.6,2.3,0.05,0.9);block(2,0,7.6,2.2,0.8);[-0.8,0,0.8].forEach(function(x,i){put(fu,Cy,0xd9a441,x,2*H+0.82,7.4,0.2,0.12,0.2);put(fu,new THREE.ConeGeometry(0.5,1,7),0xffc04a,x,2*H+0.95,7.4,0.07,0.16,0.07);});for(i=0;i<12;i++)put(fu,I,[0xf08a1c,0xf5b52a][i%2],-0.95+i*0.17,2*H+0.78,7.75,0.16,0.14,0.16);rug(2,0,4.6,2,2.6,0xa2342c);lamp(2,0,1.2);
  return {st:st,wd:wd,fu:fu,walls:walls,floors:floors,lamps:lamps,glow:glow};
}
function buildPalace(lamps){
  var X=PALACE_AT[0],Y=PALACE_AT[1],h=PALACE_AT[2],s=Math.sin(h),c=Math.cos(h),y0=-1e9,i,B=new THREE.BoxGeometry(1,1,1),g;
  function at(x,z){return [X-c*x+s*z,Y+s*x+c*z];}
  [[-12,-9],[12,-9],[-12,12],[12,12],[0,0]].forEach(function(p){var a=at(p[0],p[1]);y0=Math.max(y0,cityY(a[0],a[1]));});y0+=0.3;
  if(!palGeo){var q=palaceShape();palGeo={q:q,st:bakeGeo(q.st),wd:bakeGeo(q.wd),fu:bakeGeo(q.fu)};
    var P=palGeo.st.attributes.position,N=palGeo.st.attributes.normal,U=new Float32Array(P.count*2);for(i=0;i<P.count;i++){var nx=Math.abs(N.getX(i)),ny=Math.abs(N.getY(i)),nz=Math.abs(N.getZ(i)),sd=nx>ny&&nx>nz;U[i*2]=(sd?P.getZ(i):P.getX(i))/2.6;U[i*2+1]=(ny>nx&&ny>nz?P.getZ(i):P.getY(i))/2.6;}palGeo.st.setAttribute('uv',new THREE.BufferAttribute(U,2));}
  g=palGeo;palMat=new THREE.MeshLambertMaterial({vertexColors:true,emissive:0xffb060,emissiveIntensity:0});var sm=new THREE.MeshLambertMaterial({vertexColors:true,map:stoneTexture()}),wm=new THREE.MeshLambertMaterial({vertexColors:true}),G=new THREE.Group();
  [[g.st,sm,1],[g.wd,wm,1],[g.fu,palMat,0]].forEach(function(e){var m=new THREE.Mesh(e[0],e[1]);m.castShadow=!!e[2];m.receiveShadow=true;G.add(m);});
  G.position.set(X,y0,-(Y+CITY_S0));G.rotation.y=Math.PI-h;cityChunk(G,Y+CITY_S0);PAL.y0=y0;PAL.at=at;
  CITY.taken.push([X,Y+CITY_S0,19]);var a=at(0,24);CITY.taken.push([a[0],a[1]+CITY_S0,16]);
  palLamps=[[],[]];g.q.lamps.forEach(function(l){var p=at(l[0],l[2]);palLamps[0].push(p[0],y0+l[1],-(p[1]+CITY_S0));});
  CITY.solids=CITY.solids||{};if(!CITY.solids.palace){var A=[X,Y,h];
    g.q.walls.forEach(function(w){var p=w[0].map(function(v){return at(v[0],v[1]);});addWalls({tile:null,z0:y0+w[1],z1:y0+w[2],top:w[3]?y0+w[3]:undefined},p);});
    g.q.floors.forEach(function(f){addFloor(A,f[0],f[1],f[2],f[3],y0+f[4],f[5]===undefined?undefined:y0+f[5]);});
    addWalls(CITY.solids.palace={hoof:true,tile:null},[at(-12,-9),at(12,-9),at(12,12),at(-12,12)]);}
  [[-12.5,13],[12.5,13],[0,-12]].forEach(function(p){var a=at(p[0],p[1]);lamps.push([a[0],a[1],3]);});
  palaceGrounds(lamps,at);
}
function palaceGrounds(lamps,at){
  var B=new THREE.BoxGeometry(1,1,1),Cy=new THREE.CylinderGeometry(0.5,0.5,1,10),I=new THREE.IcosahedronGeometry(0.5,1),P4=new THREE.ConeGeometry(0.7071,1,4).rotateY(Math.PI/4),K6=new THREE.ConeGeometry(0.5,1,8),q=[],w=[],m=new THREE.Object3D(),i,j,r=mulberry32(8);
  function put(l,g,c,x,y,h,sx,sy,sz,ry,rx){m.position.set(x,h,-(y+CITY_S0));m.rotation.set(rx||0,ry||0,0);m.scale.set(sx,sy,sz);m.updateMatrix();l.push({geo:g,color:new THREE.Color(c),mat:m.matrix.clone()});}
  /* the high wall on the land side, open wherever a way goes through */
  var run=[[262,-395],[214,-352],[201,-346],[180,-337],[106,-316],[62,-306],[31,-294],[16,-281],null,[-48,-133],[-53,-133],[-155,-178],[-178,-182]],first=!CITY.solids.palWall;
  for(i=1;i<run.length;i++){var a=run[i-1],b=run[i];if(!a||!b)continue;var l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/3)),ry=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(j=0;j<n;j++){var t0=j/n,t1=(j+1)/n,x=lerp(a[0],b[0],(t0+t1)/2),y=lerp(a[1],b[1],(t0+t1)/2),nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l,sg,k,sh=-1;if(!inPoly(ESTATE,x+nx*3,y+ny*3)){nx=-nx;ny=-ny;}
      for(k=0;k<10&&sh<0;k+=1.5){sg=nearestStreet(x+nx*k,y+ny*k);if(sg.d>=(sg.g[3]===0?6.6:sg.g[2]+0.35))sh=k;}   /* beside the road, never on it */
      if(sh<0)continue;nx*=sh;ny*=sh;x+=nx;y+=ny;if(insideHouse(x,y)||wallGap(x,y,0.6)&&first)continue;var hy=cityY(x,y);
      put(w,B,0xd8cfc0,x,y,hy+0.7,l/n+0.06,3.4,0.42,ry);put(q,B,0x8a4a36,x,y,hy+2.46,l/n+0.1,0.14,0.72,ry);if(j%2===0)put(w,B,0xc6bcab,lerp(a[0],b[0],t0)+nx,lerp(a[1],b[1],t0)+ny,hy+0.85,0.6,3.7,0.6,ry);
      if(first){var ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,p0=[lerp(a[0],b[0],t0)+nx,lerp(a[1],b[1],t0)+ny],p1=[lerp(a[0],b[0],t1)+nx,lerp(a[1],b[1],t1)+ny];addWalls({tile:null,top:hy+2.4},[[p0[0]-uy*0.2,p0[1]+ux*0.2],[p1[0]-uy*0.2,p1[1]+ux*0.2],[p1[0]+uy*0.2,p1[1]-ux*0.2],[p0[0]+uy*0.2,p0[1]-ux*0.2]]);}}}
  CITY.solids.palWall=true;
  /* the gate, where the drive meets the road */
  var gx=-65,gy=-139.5,gr=Math.atan2(45,102),gh=cityY(gx,gy);[-1,1].forEach(function(e){var x=gx+Math.cos(gr)*e*3.3,y=gy+Math.sin(gr)*e*3.3;put(w,B,0xe4dccd,x,y,gh+1.6,1.1,4.6,1.1,gr);put(q,P4,0x8a4a36,x,y,gh+4.3,1.7,0.9,1.7,gr);colliders.push({s:y+CITY_S0,dx:x,r:0.8});CITY.taken.push([x,y+CITY_S0,3]);
    for(j=0;j<6;j++)put(q,B,0x23272e,gx+Math.cos(gr)*e*2.75-Math.sin(gr)*(0.4+j*0.42),gy+Math.sin(gr)*e*2.75+Math.cos(gr)*(0.4+j*0.42)*-1,gh+1.25,0.07,2.3,0.07,gr);
    person({s:y+CITY_S0+Math.sin(gr+1.57)*1.6,dx:x+Math.cos(gr+1.57)*1.6},'m');lamps.push([x,y,4.9]);});
  put(q,B,0x5c3622,gx,gy,gh+4.35,5.6,0.9,0.3,gr);
  var sg=new THREE.Group();sg.position.set(gx,gh+4.35,-(gy+CITY_S0));sg.rotation.y=gr;world.add(sg);
  var cv=document.createElement('canvas');cv.width=512;cv.height=80;var cx=cv.getContext('2d');cx.fillStyle='#5c3622';cx.fillRect(0,0,512,80);cx.fillStyle='#ffe9b0';cx.textAlign='center';cx.font='800 40px "Segoe UI",system-ui,'+NE_FONT;cx.fillText('रत्न मन्दिर · Ratna Mandir',256,54);var tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
  [0,1].forEach(function(e){var o=new THREE.Mesh(new THREE.PlaneGeometry(5.2,0.8),new THREE.MeshBasicMaterial({map:tx,color:0xe6ddd2,userData:{lit:true}}));o.position.z=e?0.17:-0.17;o.rotation.y=e?0:Math.PI;sg.add(o);});
  /* the lake house, on stilts at the water */
  var hx=102,hy2=-419,hh=2.1+0.4,ha=13*Math.PI/180;for(i=0;i<8;i++){var an=i*Math.PI/4+0.39,x=hx+Math.cos(an)*4.6,y=hy2+Math.sin(an)*4.6;put(q,Cy,0x6b4128,x,y,hh+0.2,0.28,6,0.28);if(i!==1&&i!==2){var b2=an+Math.PI/4,x2=hx+Math.cos(b2)*4.6,y3=hy2+Math.sin(b2)*4.6;put(q,B,0x7a4a2c,(x+x2)/2,(y+y3)/2,hh+0.95,Math.hypot(x2-x,y3-y),0.1,0.1,Math.atan2(y3-y,x2-x));for(j=1;j<8;j++)put(q,B,0x7a4a2c,lerp(x,x2,j/8),lerp(y,y3,j/8),hh+0.48,0.05,0.9,0.05);
      if(first)addWalls({tile:null},[[x,y],[x2,y3],[x2*0.98+hx*0.02,y3*0.98+hy2*0.02],[x*0.98+hx*0.02,y*0.98+hy2*0.02]]);}}
  put(q,new THREE.CylinderGeometry(0.5,0.5,1,8).rotateY(Math.PI/8),0xa87b4f,hx,hy2,hh-0.1,10,0.2,10);put(q,new THREE.ConeGeometry(0.5,1,8,1).rotateY(Math.PI/8),0x6d6a68,hx,hy2,hh+4.2,13,2.4,13);put(q,new THREE.ConeGeometry(0.5,1,8,1).rotateY(Math.PI/8),0x7b7774,hx,hy2,hh+5.4,4.6,1.5,4.6);put(q,B,0x9a6a40,hx,hy2,hh+0.42,3,0.1,1);[-1.2,1.2].forEach(function(e){put(q,B,0x5c3622,hx+e,hy2,hh+0.2,0.1,0.4,0.8);});
  if(first){addFloor([hx,hy2,0],-4.3,4.3,-4.3,4.3,hh);addFloor([hx,hy2+6.3,0],-2,2,-2.2,2.2,hh,Math.max(1.2,cityY(hx,hy2+8.5)-0.1));}for(i=0;i<9;i++)put(q,B,i%2?0x9a7448:0x8a6640,hx,hy2+4.4+i*0.48,lerp(hh,cityY(hx,hy2+8.6),i/8)-0.06,3.6,0.12,0.46);CITY.taken.push([hx,hy2+CITY_S0,10]);
  /* the garden in front: beds of flowers, clipped hedges, stone benches and the children's swings */
  function clear(o,d){var g=nearestStreet(o[0],o[1]);return g.d<g.g[2]+d;}
  [[-9,19],[9,19],[-9,27],[9,27]].forEach(function(p,n){for(i=0;i<34;i++){var u=(i%17)/16*2-1,v=i<17?-1:1,x=p[0]+u*4.4,z=p[1]+v*0.8,o=at(x,z),hq=cityY(o[0],o[1]);if(clear(o,0.6))continue;put(q,I,[0x3f7a34,0x4f8a3a][i%2],o[0],o[1],hq+0.24,0.66,0.6,0.66);put(q,I,[[0xf08a1c,0xf5b52a],[0xd94a6a,0xf3a0b4],[0xf5d23a,0xf08a1c],[0xe8e2f4,0x9a6ac0]][n][i%2],o[0]+(r()-0.5)*0.4,o[1]+(r()-0.5)*0.4,hq+0.56,0.28,0.24,0.28);}});
  for(i=0;i<26;i++){var z=14.6+i*0.72,o=at(0,z),o2=at((i%2?0.55:-0.55),z);put(q,B,[0xb8ad9c,0xa89d8c,0xc4baa8][i%3],o2[0],o2[1],cityY(o2[0],o2[1])+0.03,1.5,0.1,0.62,Math.PI-PALACE_AT[2]);}
  [-4.4,4.4].forEach(function(e){for(i=0;i<16;i++){var o=at(e,15+i*1.15);if(!clear(o,0.8))put(q,B,0x4a7d38,o[0],o[1],cityY(o[0],o[1])+0.35,0.7,0.7,1.2,Math.PI-PALACE_AT[2]);}var b=at(e*1.5,23);put(w,B,0xe4dccd,b[0],b[1],cityY(b[0],b[1])+0.45,1.8,0.14,0.5,Math.PI-PALACE_AT[2]);[-0.7,0.7].forEach(function(k){var d=at(e*1.5+k,23);put(w,B,0xc6bcab,d[0],d[1],cityY(d[0],d[1])+0.2,0.24,0.44,0.44,Math.PI-PALACE_AT[2]);});});
  var sw=at(-19,20),sh=cityY(sw[0],sw[1]);[-1.7,1.7].forEach(function(e){put(q,B,0xb23a30,sw[0]+e,sw[1],sh+1.2,0.1,2.5,0.1);});put(q,B,0xb23a30,sw[0],sw[1],sh+2.4,3.6,0.1,0.1);[-0.8,0.8].forEach(function(e){put(q,B,0xe0a32e,sw[0]+e,sw[1],sh+0.55,0.6,0.06,0.3);[-0.26,0.26].forEach(function(k){put(q,B,0x2a2a2e,sw[0]+e+k,sw[1],sh+1.45,0.03,1.85,0.03);});});
  var G=bakeGeo(w),P=G.attributes.position,N=G.attributes.normal,U=new Float32Array(P.count*2);for(i=0;i<P.count;i++){var sd=Math.abs(N.getX(i))>Math.abs(N.getZ(i)),up=Math.abs(N.getY(i))>0.7;U[i*2]=(up?P.getX(i):sd?P.getZ(i):P.getX(i))/2.8;U[i*2+1]=(up?P.getZ(i):P.getY(i))/2.8;}G.setAttribute('uv',new THREE.BufferAttribute(U,2));
  var a1=new THREE.Mesh(G,new THREE.MeshLambertMaterial({vertexColors:true,map:stoneTexture()})),a2=new THREE.Mesh(bakeGeo(q),new THREE.MeshLambertMaterial({vertexColors:true}));[a1,a2].forEach(function(o){o.castShadow=o.receiveShadow=true;world.add(o);});
}
function palaceLights(){
  if(!lampGlow||!palLamps.length)return;var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(palLamps[0],3));
  var m=new THREE.Points(g,new THREE.PointsMaterial({map:softDot(),size:1.5,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));m.userData.k=1;m.renderOrder=12;m.frustumCulled=false;world.add(m);lampGlow.push(m);
}
function palaceSim(){ /* which room are you in? Indoors you look through your own eyes */
  if(!inPokhara()||!PAL.at){state.indoor=null;return;}var dx=state.dx-PALACE_AT[0],dy=state.s-CITY_S0-PALACE_AT[1],was=state.indoor;if(state.foot===null||dx*dx+dy*dy>260){state.indoor=null;return;}
  var c=Math.cos(PALACE_AT[2]),s=Math.sin(PALACE_AT[2]),x=-c*dx+s*dy,z=s*dx+c*dy,k=clamp(Math.floor((state.foot-PAL.y0+1.2)/PAL.H),0,2),now=null;
  if(Math.abs(x)<PAL.W&&Math.abs(z)<PAL.D)PAL.rooms.some(function(r,i){if(r[0]!==k||x<r[1]||x>r[2]||z<r[3]||z>r[4])return false;now={i:i,np:r[5],en:r[6]};return true;});
  if(!now&&Math.abs(x)<PAL.W&&Math.abs(z)<PAL.D)now=k===1?{i:98,np:'माथिल्लो तला',en:'Upstairs'}:{i:-1};if(!now&&k>0&&z>PAL.D)now={i:99,np:'बरन्डा',en:'The balcony'};
  state.indoor=now;if(now&&now.en&&(!was||was.i!==now.i)&&!(was&&was.i===-1&&PAL.last===now.i)){PAL.last=now.i;emitSim('room',now);}
}
var HOLY=[['n',-388,-225,2,1.25,'barahi'],['n',155,490,2,0.6],['n',530,-482,3,0.72],['n',860,-1032,2,0.9],['n',-881,3855,2,0.7],['n',300,-440,2,0.5],['n',1330,640,2,0.6],['n',-1560,2010,2,0.5],
  ['g',-43,282,0,0.8],['g',497,837,0,1],['g',645,483,0,0.7],['g',323,1045,0,0.75],['g',-2314,2098,0,1.05],['g',1401,3969,0,1]];
function holyPlaces(){
  var C=CITY,geo={},m=new THREE.MeshLambertMaterial({vertexColors:true}),key,W=CITY.holy=CITY.holy||{};
  HOLY.forEach(function(h,n){
    var r=(h[0]==='n'?4.7:7.8)*h[4],spot=W[n];
    if(!spot&&h[5])spot=[h[1],h[2],Math.PI/2];
    for(var k=0;!spot&&k<900;k++){var a=k*2.4,d=Math.sqrt(k)*3.2,x=h[1]+Math.cos(a)*d,y=h[2]+Math.sin(a)*d,st=nearestStreet(x,y);
      if(!dryAt(x,y)||st.d<r+st.g[2]+1||st.d>r+40||Math.abs(cityY(x+r,y)-cityY(x-r,y))+Math.abs(cityY(x,y+r)-cityY(x,y-r))>r*0.9)continue;
      if(C.fh.some(function(q){return Math.hypot(q[0]-x,q[1]-y)<r+Math.max(q[2],q[3])*0.62;}))continue;spot=[x,y,Math.atan2(st.x-x,-(st.y-y))];}
    if(!spot)return;W[n]=spot;
    key=h[0]+h[3];geo[key]=geo[key]||(h[0]==='n'?newariGeo(h[3]):gumbaGeo());
    var o=new THREE.Mesh(geo[key],m),sx=spot[0],sy=spot[1],lo=Math.min(cityY(sx-r,sy),cityY(sx+r,sy),cityY(sx,sy-r),cityY(sx,sy+r)),hi=cityY(sx,sy);
    o.position.set(sx,lerp(lo,hi,0.6),-(sy+CITY_S0));o.rotation.y=spot[2];o.scale.setScalar(h[4]);o.castShadow=o.receiveShadow=true;
    if(h[5]||h[0]==='g')world.add(o);else cityChunk(o,sy+CITY_S0);
    C.taken.push([sx,sy+CITY_S0,r+1]);solid('holy'+n,sx,sy,r*0.96,9*h[4]);
  });
}
function buildCityScene(){
  if(isAlpine()){buildSanctuary();return;}
  if(isValley()){buildValley();return;}
  var C=CITY,i,r=mulberry32(5),d;kids=[];walkers=[];C.taken=[];LAKE_Y=0;
  signQuads=[];C.tl.forEach(function(t){if(t.home)readTile(t);});
  /* Tal Barahi, on its real island */
  var ix=-388,iy=-225;holyPlaces();
  makeStupa(iy+CITY_S0+6,ix+19,0.4);
  for(i=0;i<3;i++)makeBoat(iy+CITY_S0-6+i*5,-346+i,i,false,Math.PI/2+0.2*i);
  peacePagoda();buildPark();buildFlying();
  /* boats: moored in rows along the town shore, and a few out on the water */
  var n=0,y;for(y=-330;y<900&&n<46;y+=6.5){if(vnoise(y*0.03,3)<0.5)continue;
    for(var x=-60;x>-470;x-=2)if(cityY(x,y)<-0.45){makeBoat(y+CITY_S0,x-0.5,n,false,Math.PI/2+rand(-0.25,0.25));n++;break;}}
  for(i=0,n=0;i<200&&n<12;i++){var bx=rand(-460,-215),by=rand(-420,800);if(cityY(bx,by)<-2.2){makeBoat(by+CITY_S0,bx,n,false,rand(0,3));n++;}}
  /* flags over the road */
  [C.main,C.north].forEach(function(line){for(d=60;d<line[line.length-1][2]-40;d+=rand(95,150))cityFlags(d,7.6,line);});
  /* poles and the tangle of wires */
  var wire=[],prev=null,lamps=[],poles=[];
  [C.main,C.north].forEach(function(line){prev=null;for(d=14;d<line[line.length-1][2];d+=28){
    var q,ok=false;[6.4,-6.4,8.2,-8.2].some(function(o){q=mainAt(d,o,line);var x=q.dx,y=q.s-CITY_S0,n=nearestStreet(x,y);return ok=!insideHouse(x,y)&&!wallGap(x,y,0.3)&&n.d>n.g[2]+0.6;});
    if(!ok){prev=null;continue;}
    var g=new THREE.Group();box(g,0x8d8a84,0,3.9,0,0.24,8.2,0.24);box(g,0x6a5a48,0,7.3,0,1.9,0.14,0.14);if(i++%2)box(g,0x4c4f52,0.35,6.1,0.1,0.5,0.7,0.4);
    g.position.set(q.dx,groundY(q.s,q.dx),-q.s);g.rotation.y=-q.h;addProp(g,q.s);colliders.push({s:q.s,dx:q.dx,r:0.25});C.taken.push([q.dx,q.s,0.6]);lamps.push([q.dx,q.s-CITY_S0,6.7]);poles.push({x:q.dx,y:q.s-CITY_S0,top:g.position.y+7.35,line:line});if(TOWN.mine(q.dx,q.s-CITY_S0))g.rotation.z=(i%3-1)*0.035;
    var top=g.position.y+7.35;
    if(prev)for(var w=0;w<5;w++)for(var j=0;j<8;j++)[j/8,(j+1)/8].forEach(function(t){var o=(w-2)*0.4;
      wire.push(lerp(prev[0],q.dx,t)+Math.cos(q.h)*o,lerp(prev[2],top,t)-(w===4?0.9:0)-Math.sin(t*Math.PI)*(0.5+w*0.18),-lerp(prev[1],q.s,t)+Math.sin(q.h)*o);});
    prev=[q.dx,q.s,top];
  }});
  var q;
  lamps.push([-189,-120,3.2],[-196,-40,3.2]);buildCafes(lamps);buildPalace(lamps);buildLamps(lamps);cafeLights();palaceLights();
  var wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wire,3));world.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x2c2a2c})));
  var tangle=TOWN.wires(poles,C.shops.filter(function(b){return b.kit;}).map(function(b){return {x:b.door[0]-b.nr[0]*1.6,y:b.door[1]-b.nr[1]*1.6,h:b.base+3.6};}));if(tangle)world.add(tangle);
  /* the momo stall */
  var st=new THREE.Group();box(st,0x8c2b21,0,0.55,0,3,1.1,1.1);box(st,0xd8c49a,0,1.13,0,3.2,0.1,1.3);
  for(i=0;i<4;i++){var bk=new THREE.Mesh(new THREE.CylinderGeometry(0.46,0.42,0.26,14),mat(i%2?0xc9a86a:0xb8945a));bk.position.set(-0.85,1.32+i*0.27,0);bk.castShadow=true;st.add(bk);}
  [-1.45,1.45].forEach(function(x){box(st,0x6d4a34,x,1.5,-0.5,0.09,3,0.09);});box(st,0xe8873a,0,3.02,0.1,3.8,0.09,2.2).rotation.x=0.13;
  q=byLake(st,-181,-96,-Math.PI/2,2);signQuads.push({g:st,i:14,x:0,y:3.45,z:0.95,w:3.4,h:0.85});[-0.9,0.9].forEach(function(o){colliders.push({s:q.s+Math.cos(q.h)*o,dx:q.dx+Math.sin(q.h)*o,r:0.8});});
  smokeSrc={x:q.dx,y:groundY(q.s,q.dx)+2.4,z:-q.s,s:q.s,soft:true};
  person({s:q.s+2.7,dx:q.dx-0.9},'w','momo').cam=-1.15;
  /* a big tree with a stone seat, and people */
  d=byLake(null,-184,-38,0,3.4);makeChautari(d.s,d.dx);person({s:d.s+1.6,dx:d.dx-4.4},'m','grandpa').cam=-2.7;
  for(i=0;i<4;i++)person(putMain(null,30+i*150+rand(0,40),i%2?-6.4:6.4,0.5),i%2?'w':'m',i===3?'tea':'');
  for(i=0;i<0;i++){var at=25+i*88+rand(0,30);q=person(mainAt(at,i%2?-5.1:5.1),i%3===0?'w':'m');q.walk={dir:i%2?1:-1,d:at,d0:at-26,d1:at+26,off:i%2?-5.1:5.1,v:rand(0.9,1.3)};walkers.push(q);}
  /* children waving from rooftops */
  C.shops.filter(function(b){return b.f<=3&&Math.hypot(b.door[0]-mainNear(b).x,b.door[1]-mainNear(b).y)<9;}).filter(function(b,i){return i%9===2;}).slice(0,6).forEach(function(b){
    for(var j=0;j<2;j++){var kx=b.door[0]-b.nr[0]*2.4+b.nr[1]*(j?0.8:-0.8),ky=b.door[1]-b.nr[1]*2.4-b.nr[0]*(j?0.8:-0.8),g=sunsetVillager(ky+CITY_S0,kx,j?'w':'m'),v=villagers[villagers.length-1];g.scale.setScalar(0.66);v.kid=true;v.y=b.top+0.05;g.position.y=v.y;kids.push(v);}});
  /* scooters outside shops */
  for(i=0;i<26;i++){q=putMain(null,20+i*55+rand(0,20),i%2?-6.6:6.6,0.9);makeScooter(q.s,q.dx,[0xb23a30,0x2e6da8,0xe8e2d2,0x23272e,0x3f8f55,0xe8b23a][i%6],-q.h+rand(-0.4,0.4));}
  /* a cow resting where cows rest */
  var cow=makeBuffalo(0xd9c8ae,0x9a8468);q=putMain(null,330,-5.2,1.6);placeSD(cow,q.s,q.dx,false);cow.position.y-=0.42;cow.rotation.y=1.1;wanderingYaks.push({g:cow,phase:1,s:q.s});colliders.push({s:q.s,dx:q.dx,r:1.3});
  [[26,'Pokhara','welcome'],[300,'Lakeside','Fewa Lake'],[C.mainL-60,'Nayapul','41 km']].forEach(function(z){q=putMain(null,z[0],-7.6,1.9);makeSign(q.s,q.dx,z[1],z[2]).rotation.y=-q.h;});
  buildSigns();
  /* trees, near ones in full and far ones simple; grass by the lake */
  var gr=[],tx,ty;
  if(!tiled())for(i=0;i<9000&&gr.length<2600;i++){tx=rand(-230,60);ty=rand(-420,560);var kd=C.k[Math.round((ty-CITY_DATA.y0)/10)*CITY_DATA.nx+Math.round((tx-CITY_DATA.x0)/10)];
    if((kd===0||kd===2)&&cityFree(tx,ty,0.5)&&nearestStreet(tx,ty).d>(nearestStreet(tx,ty).g[3]===0?6:2.6))gr.push([ty+CITY_S0,tx]);}
  if(!tiled())plant(bladesGeo(9,0.5,0.7,0x5b7b30,0xa9c45c),gr,0.6,1.2,[0xffffff,0xf4e8b0],false,0,60);
  buildCityMap();
}
function mainNear(b){var m=CITY.main,bd=1e9,o={x:0,y:0};for(var i=1;i<m.length;i++){var p=m[i-1],q=m[i],ex=q[0]-p[0],ey=q[1]-p[1],t=clamp(((b.x-p[0])*ex+(b.y-p[1])*ey)/((ex*ex+ey*ey)||1),0,1),d=Math.hypot(p[0]+ex*t-b.x,p[1]+ey*t-b.y);if(d<bd){bd=d;o={x:p[0]+ex*t,y:p[1]+ey*t};}}return o;}
function person(q,kind,id){sunsetVillager(q.s,q.dx,kind,id);var v=villagers[villagers.length-1];v.id=id;colliders.push&&!q.moving;return v;}
/* simple crowns for trees too far away to matter */
function farCrowns(geo,near){
  var d=new THREE.Object3D();
  var G=partGeo([[geo,0x55783a,0,3.1,0,1.7,1.45,1.7,1]]);
  var list=near.map(function(p){d.position.set(p[1],groundY(p[0],p[1]),-p[0]);d.rotation.set(0,p[0],0);d.scale.setScalar(1.25);d.updateMatrix();return [d.matrix.clone()];});
  spreadOut(list,hideNear(new THREE.MeshLambertMaterial({vertexColors:true}),105,125),G,partGeo([[OCTA,0x55783a,0,3.1,0,1.7,1.45,1.7,1]]),800,260);
}
function cullCity(){ /* a few times a second: what is worth drawing from here */
  var C=CITY,x=state.dx,s=state.s;
  if(tiled())cullTiles();else C.tiles.forEach(function(t){var dx=Math.max(t.x-x,0,x-t.x-t.T),dy=Math.max(t.y+CITY_S0-s,0,s-t.y-CITY_S0-t.T),d=Math.hypot(dx,dy);if(t.f){t.f.visible=d<330;t.f.castShadow=d<60;letGo(t,t.f,d,330);}t.m.castShadow=d<90;});
  plantSegs.forEach(function(q){var d=Math.hypot(q.s-s,q.x-x)-64;q.m.visible=d<q.far;q.m.castShadow=q.shadow&&d<45;letGo(q,q.m,d,q.far);});
  tileU.value.set(x,-s);lodFrame();
  chunks.forEach(function(c){c.visible=c.userData.big||Math.hypot(c.userData.cx-x,c.userData.cs-s)<330;});
}
function cityChunk(o,s){ /* props are grouped by where they stand */
  var x=o.position.x,z=-o.position.z,k=Math.floor(x/200)+','+Math.floor(z/200),m=chunks.by=chunks.by||{};
  if(!m[k]){var g=m[k]=new THREE.Group();g.userData.cx=(Math.floor(x/200)+0.5)*200;g.userData.cs=(Math.floor(z/200)+0.5)*200;g.userData.big=x<-330;world.add(g);chunks.push(g);}
  m[k].add(o);return o;
}
function updateCity(dt,t){
  walkers.forEach(function(v){
    var w=v.walk,stop=v.namaste>0||Math.hypot(v.s-state.s,v.dx-state.dx)<2||state.mode!=='playing';
    if(Math.hypot(v.s-state.s,v.dx-state.dx)>150)return;
    if(!stop){w.d+=w.dir*w.v*dt;if(w.d>w.d1)w.dir=-1;if(w.d<w.d0)w.dir=1;}
    var q=mainAt(w.d,w.off);v.s=q.s;v.dx=q.dx;v.x=q.dx;v.z=-q.s;v.y=groundY(q.s,q.dx);v.g.position.x=v.x;v.g.position.z=v.z;v.g.position.y=v.y;
    if(!v.namaste)v.g.rotation.y=angleLerp(v.g.rotation.y,-q.h+(w.dir>0?Math.PI:0),Math.min(1,dt*5));
    v.legs.forEach(function(l,i){l.rotation.x=stop?0:Math.sin(t*5.6*w.v+v.phase+i*Math.PI)*0.42;});
  });
}
/* ---- the glowing trail: follows real streets from wherever you are ---- */
var cityRoute=null,routeT=0,routeAt=[1e9,1e9];
function cityTrail(dt){
  routeT-=dt;var x=state.dx,y=state.s-CITY_S0;
  if(!cityRoute||(routeT<=0&&Math.hypot(x-routeAt[0],y-routeAt[1])>5)){
    routeT=0.2;routeAt=[x,y];cityRoute=routeFrom(x,y,170);
    var p=resample(smoothLine(cityRoute.map(function(q){return [q[0],q[1]];}),2),2.2),P=trail.geometry.attributes.position,U=trail.geometry.attributes.uv,n=Math.min(p.length,P.count/2),l=0,v0=6000-cityRoute.left;
    for(var i=0;i<P.count/2;i++){var k=Math.min(i,n-1),a=p[Math.max(0,k-1)],b=p[Math.min(p.length-1,k+1)],tx=b[0]-a[0],ty=b[1]-a[1],m=Math.hypot(tx,ty)||1,q=p[k];if(k&&i<n)l+=Math.hypot(q[0]-p[k-1][0],q[1]-p[k-1][1]);
      [-1.6,1.6].forEach(function(o,c){var X=q[0]+ty/m*o,Y=q[1]-tx/m*o;P.setXYZ(i*2+c,X,cityY(X,Y)+(isValley()||isAlpine()?0.36:0.2),-(Y+CITY_S0));U.setXY(i*2+c,c,v0+l);});}
    P.needsUpdate=U.needsUpdate=true;
  }
  /* metres of trail already behind you */
  var pr=cityRoute,best=1e9,at=0;for(var j=1;j<pr.length&&pr[j-1][2]<30;j++){var c=pr[j-1],e=pr[j],ex=e[0]-c[0],ey=e[1]-c[1],t=clamp(((x-c[0])*ex+(y-c[1])*ey)/((ex*ex+ey*ey)||1),0,1),d=Math.hypot(c[0]+ex*t-x,c[1]+ey*t-y);if(d<best){best=d;at=c[2]+(e[2]-c[2])*t;}}
  trailU.ps.value=6000-cityRoute.left+at;
  return along(cityRoute,at+(best>12?6:24));
}
/* ---- small map ---- */
var cityMap=null,MS=0.4;
function townMap(){ /* a picture of the 2 km around you, drawn again when you have moved on */
  var D=CITY_DATA,w=1000,h=1160,cx=clamp(Math.round(state.dx/50)*50,D.x0+w,D.x0+(D.nx-1)*D.g-w),cy=clamp(Math.round((state.s-CITY_S0)/50)*50,D.y0+h,D.y0+(D.ny-1)*D.g-h);
  if(state.mode==='title'||state.mode==='moving'){cx=200;cy=280;}
  if(cityMap&&cityMap.town&&Math.abs(cityMap.cx-cx)<300&&Math.abs(cityMap.cy-cy)<300)return;
  var cv=cityMap&&cityMap.town?cityMap.cv:document.createElement('canvas');cv.width=2*w*MS;cv.height=2*h*MS;var x=cv.getContext('2d'),i,k;
  function X(q){return (q-cx+w)*MS;}function Y(q){return (cy+h-q)*MS;}
  var kc=['#dde2b8','#e9e1cf','#e6dcc0','#e6dfc6','#d9dba6','#a9c48c'],S=40;x.fillStyle='#e9e1cf';x.fillRect(0,0,cv.width,cv.height);
  for(var gy=Math.floor((cy-h)/S)*S;gy<cy+h+S;gy+=S)for(var gx=Math.floor((cx-w)/S)*S;gx<cx+w+S;gx+=S){k=kindAt(gx,gy);x.fillStyle=kc[k]||kc[0];x.fillRect(X(gx-S/2),Y(gy+S/2),S*MS+1,S*MS+1);}
  x.fillStyle='#7fb4d6';x.beginPath();for(i=0;i<D.w.length;i+=2)x.lineTo(X(D.w[i]),Y(D.w[i+1]));x.fill();
  x.fillStyle='#8fb56a';x.beginPath();x.arc(X(-388),Y(-225),11,0,7);x.fill();
  x.fillStyle='#cdbfa6';CITY.fh.forEach(function(b){if(Math.abs(b[0]-cx)>w+20||Math.abs(b[1]-cy)>h+20)return;var c=Math.cos(b[4])*MS/2,s=-Math.sin(b[4])*MS/2,a=b[2],d=b[3],px=X(b[0]),py=Y(b[1]);
    x.beginPath();x.moveTo(px+a*c-d*s,py+a*s+d*c);x.lineTo(px+a*c+d*s,py+a*s-d*c);x.lineTo(px-a*c+d*s,py-a*s-d*c);x.lineTo(px-a*c-d*s,py-a*s+d*c);x.fill();});
  x.lineJoin='round';[3,2,1,0].forEach(function(k){x.strokeStyle=['#6b6259','#ffffff','#f3ead8','#f3ead8'][k];x.lineWidth=[4.5,2.4,1.4,1][k];x.beginPath();
    CITY.roads.forEach(function(r){if(r.k!==k)return;if(!r.bb){r.bb=[1e9,1e9,-1e9,-1e9];r.p.forEach(function(p){r.bb=[Math.min(r.bb[0],p[0]),Math.min(r.bb[1],p[1]),Math.max(r.bb[2],p[0]),Math.max(r.bb[3],p[1])];});}
      if(r.bb[2]<cx-w||r.bb[0]>cx+w||r.bb[3]<cy-h||r.bb[1]>cy+h)return;r.p.forEach(function(p,i){if(i)x.lineTo(X(p[0]),Y(p[1]));else x.moveTo(X(p[0]),Y(p[1]));});});x.stroke();});
  cityMap={cv:cv,X:X,Y:Y,town:true,cx:cx,cy:cy};
}
function buildCityMap(){
  if(tiled()){cityMap=null;townMap();return;}
  var D=CITY_DATA,W=D.g*(D.nx-1),H=D.g*(D.ny-1),cv=document.createElement('canvas');cv.width=W*MS;cv.height=H*MS;var x=cv.getContext('2d');
  function X(q){return (q-D.x0)*MS;}function Y(q){return (H-(q-D.y0))*MS;}
  x.fillStyle='#e9e1cf';x.fillRect(0,0,cv.width,cv.height);
  if(D.alpine){for(var gj=0;gj<D.ny-1;gj++)for(var gi=0;gi<D.nx-1;gi++){var gk=gj*D.nx+gi,gh=CITY.h[gk]/D.q,li=clamp(0.62+(CITY.h[gk+1]-CITY.h[gk]-CITY.h[gk+D.nx]+CITY.h[gk])/D.q/D.g*0.35,0.3,1),sn=smooth(700,950,gh);
    x.fillStyle='rgb('+Math.round(lerp(214,250,sn)*li+20)+','+Math.round(lerp(200,250,sn)*li+20)+','+Math.round(lerp(160,255,sn)*li+20)+')';x.fillRect(X(D.x0+gi*D.g),Y(D.y0+(gj+1)*D.g),D.g*MS+1,D.g*MS+1);}}
  x.fillStyle='#7fb4d6';x.beginPath();for(var i=0;i<D.w.length;i+=2)x.lineTo(X(D.w[i]),Y(D.w[i+1]));x.fill();
  if(D.valley){var kc={3:'#e3d8c0',4:'#d9dba6',5:'#a9c48c',0:'#dde2b8',6:'#7fb4d6'};for(var vj=0;vj<D.ny;vj++)for(var vi=0;vi<D.nx;vi++){x.fillStyle=kc[CITY.k[vj*D.nx+vi]]||'#e3d8c0';x.fillRect(X(D.x0+(vi-0.5)*D.g),Y(D.y0+(vj+0.5)*D.g),D.g*MS+1,D.g*MS+1);}}
  if(!D.alpine&&!D.valley){x.fillStyle='#8fb56a';x.beginPath();x.arc(X(-388),Y(-225),11,0,7);x.fill();}
  x.fillStyle='#cdbfa6';CITY.houses.forEach(function(b){x.beginPath();b.p.forEach(function(p){x.lineTo(X(p[0]),Y(p[1]));});x.fill();});
  [3,2,1,0].forEach(function(k){x.strokeStyle=['#6b6259','#ffffff','#f3ead8','#f3ead8'][k];x.lineWidth=D.alpine?3:[4.5,2.4,1.4,1][k];if(D.valley&&k===3)x.lineWidth=2.2;if(D.alpine||D.valley&&k===3)x.strokeStyle='#7a5a3c';x.lineJoin='round';
    CITY.roads.forEach(function(r){if(r.k!==k)return;x.beginPath();r.p.forEach(function(p){x.lineTo(X(p[0]),Y(p[1]));});x.stroke();});});
  cityMap={cv:cv,X:X,Y:Y};
}
function drawCityMap(){ /* like a phone: you in the middle, the way you look is up, your route in blue */
  if(!cityMap)return;
  if(cityMap.town)townMap();
  var W=mm.width,H=mm.height,x=mmCtx,px=cityMap.X(state.dx),py=cityMap.Y(state.s-CITY_S0),z=1.3,h=-state.camYaw,c=Math.cos(h),s=Math.sin(h),oy=H*0.64,on=navOn(),r=on&&routeFrom(state.dx,state.s-CITY_S0,1e9);
  function at(mx,my){mx=(mx-px)*z;my=(my-py)*z;return [W/2+mx*c+my*s,oy-mx*s+my*c];}
  x.fillStyle='#e9e1cf';x.fillRect(0,0,W,H);x.save();x.translate(W/2,oy);x.rotate(-h);x.scale(z,z);x.translate(-px,-py);x.drawImage(cityMap.cv,0,0);
  if(on)[['#0b4fc4',8.5],['#3b8cff',5.5]].forEach(function(q){x.strokeStyle=q[0];x.lineWidth=q[1];x.lineJoin=x.lineCap='round';x.beginPath();x.moveTo(px,py);r.forEach(function(p){x.lineTo(cityMap.X(p[0]),cityMap.Y(p[1]));});x.stroke();});
  x.restore();
  if(!state.mounted&&!state.veh&&horseGap()>8){var hq=at(cityMap.X(state.horseSpot.dx),cityMap.Y(state.horseSpot.s-CITY_S0));if(hq[0]>0&&hq[0]<W&&hq[1]>0&&hq[1]<H){x.font='26px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText('🐎',hq[0],hq[1]);}}
  if(on){var e=r[r.length-1],q=at(cityMap.X(e[0]),cityMap.Y(e[1])),X=clamp(q[0],20,W-20),Y=clamp(q[1],74,H-16);
    x.fillStyle='#e0392b';x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(X,Y-16,12,Math.PI*0.86,Math.PI*0.14);x.lineTo(X,Y+4);x.closePath();x.fill();x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(X,Y-16,4.5,0,7);x.fill();}
  x.save();x.translate(W/2,oy);x.rotate(state.rel-h);x.beginPath();x.moveTo(0,-17);x.lineTo(12,13);x.lineTo(0,6);x.lineTo(-12,13);x.closePath();x.fillStyle='#1a73e8';x.strokeStyle='#fff';x.lineWidth=4;x.stroke();x.fill();x.restore();
  var nx=W-22+0,ny=on?66:22;x.save();x.translate(nx,ny);x.rotate(-h);x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.arc(0,0,15,0,7);x.fill();x.fillStyle='#d0392b';x.beginPath();x.moveTo(0,-12);x.lineTo(5,0);x.lineTo(-5,0);x.fill();x.fillStyle='#8a8f98';x.beginPath();x.moveTo(0,12);x.lineTo(5,0);x.lineTo(-5,0);x.fill();x.restore();
  if(on){var t=navTurn(r);x.fillStyle='#17633f';x.fillRect(0,0,W,46);x.save();x.translate(28,24);x.strokeStyle=x.fillStyle='#fff';x.lineWidth=5;x.lineJoin='round';
    var a=t?clamp(t.a,-2.4,2.4):0;x.beginPath();x.moveTo(0,15);x.lineTo(0,1);var tx=Math.sin(a)*13,ty=1-Math.cos(a)*13;x.lineTo(tx,ty);x.stroke();x.translate(tx,ty);x.rotate(a);x.beginPath();x.moveTo(0,-8);x.lineTo(8,4);x.lineTo(-8,4);x.fill();x.restore();
    x.fillStyle='#fff';x.font='700 25px system-ui,sans-serif';x.textAlign='left';x.textBaseline='middle';x.fillText(navDist(t?t.d:r.left),54,25);
    x.font='600 19px system-ui,sans-serif';x.textAlign='right';x.globalAlpha=0.85;if(t)x.fillText(navDist(r.left),W-10,26);x.globalAlpha=1;}
}
var mapIntroT=0;
/* the name of the place you are in, for the corner of the screen */
var CITY_PLACES=[];
function cityPlace(){var b='',bd=1e9;CITY_PLACES.forEach(function(p){var d=Math.hypot(p[1]-state.dx,p[2]-state.s+CITY_S0);if(d<bd){bd=d;b=p[0];}});return b;}

/* ================= THE ANNAPURNA SANCTUARY =================
   The last walk, from Machhapuchhre Base Camp to Annapurna Base Camp, at
   true size. Every mountain around you is real 3D from height data. It runs
   on the same free-roam code as Pokhara, with its own map (see ZONES). */
var ZONES={
  lakeside:{map:'pokhara/base',S0:2000,lat:28.2095,lng:83.9575,base:797,start:[-189,-172,0.02],begin:[-21.5,-71,-0.24],open:[-619,-907,-0.03],road0:[330,-400],exit:[1905,900],north:[[102,500],[-22,1267]],title:['Pokhara','पोखरा'],
    places:[['Ratna Mandir',-60,-150],['Basundhara Park',705,-560],['Barahi Ghat',-120,-190],['Lakeside',-40,30],['Hallan Chowk',22,500],['Camping Chowk',60,640],['Khahare',90,980],['North Lakeside',0,1230],['Baidam',420,60],['Gaurighat',340,-420],
      ['Damside',830,-1330],['Fewa dam',1090,-1180],['Peace Pagoda',-1251,-938],['Khapaudi',-1700,1990],['Pame',-3000,2650],['Sarangkot',-870,3812],['Paragliding take-off',-1078,3638],['Landing field',-438,1720],['Methlang',665,2125],['Zero Kilometer',1764,372],['Rastra Bank Chowk',1337,-968],['Birauta',1376,-1913],['Gharelu',1322,3999],['Dhungepani',-1661,-885],['Pumdikot',-2890,-1193],['Bhakunde',-3200,2800],['Majhe Pokhari',141,3824]]},
  sanctuary:{map:'sanctuary',S0:1000,lat:28.5306,lng:83.878,base:3500,start:[2660,-396,-1.5],road0:[2693,-400],exit:[36,-2],title:['Machhapuchhre Base Camp','3,700 m · Annapurna is just ahead'],
    places:[['Machhapuchhre Base Camp',2850,-480],['Annapurna Sanctuary',1500,-200],['Annapurna Base Camp',0,0]]},
  nayapul:{map:'nayapul',S0:1400,lat:28.3093,lng:83.7747,start:[-503,-758,0.1],road0:[-503,-758],exit:[800,880],title:['Nayapul','1,010 m · the trek starts here'],
    signs:[[14,'Nayapul','the trek starts'],[-24,'Ghandruk','up the valley']],
    places:[['Nayapul',-520,-900],['Modi river',-300,-420],['Birethanti',60,150],['Modi valley',700,800]]},
  chhomrong:{map:'chhomrong',S0:2080,lat:28.4150,lng:83.8195,start:[340,-1270,0.2],road0:[340,-1270],exit:[0,1180],high:true,title:['The hanging bridge','1,600 m · Chhomrong is up the hill'],
    signs:[[14,'Jhinu bridge','one at a time'],[-24,'Chhomrong','2,170 m']],
    places:[['New Bridge',350,-1400],['Jhinu bridge',350,-890],['Jhinu Danda',430,-580],['Chhomrong',-60,300],['Lower Chhomrong',0,1100]]}
};
function useZone(ch){
  var z=ZONES[ch.zone||(ch.alpine?'sanctuary':'lakeside')];ZONE=z;
  CITY_DATA=MAPS[z.map];if(z.base===undefined)z.base=CITY_DATA.base;CITY=z.loaded||null;CITY_S0=z.S0;CITY_START=z.start;CITY_ROAD0=z.road0;CITY_EXIT=z.exit;CITY_PLACES=z.places;
}
var ZONE=null;
function isAlpine(){return !!PATH&&!!PATH.ch.alpine;}
function alpineColor(x,y,up,h,c){
  var alt=CITY_DATA.base+h,n=vnoise(x*0.012+3,y*0.012),m=vnoise(x*0.004,y*0.004+7);
  c.setHex(0x8b7565).lerp(_cg.setHex(0x5a5566),m);                                    /* rock */
  var grass=(1-smooth(3950,4300,alt+(n-0.5)*260))*smooth(0.55,0.8,up);
  c.lerp(_cg.setHex(n>0.5?0xa8934e:0x7f8547),grass);
  c.lerp(_cg.setHex(0x9a9088),(1-grass)*smooth(0.86,0.96,up)*(1-smooth(4300,4700,alt))*0.8); /* moraine */
  var snow=smooth(4350,5050,alt+(n-0.5)*700)*smooth(0.36,0.6,up+(m-0.5)*0.16+smooth(5200,7000,alt)*0.12);
  c.lerp(_cg.setHex(0xf3f3fa),snow);return c;
}
function rockGeo(){
  var g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position,i;
  for(i=0;i<p.count;i++){var x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=0.78+0.4*vnoise(x*2.1+9,y*2.1+z*3.3+9);p.setXYZ(i,x*k*1.15,y*k*0.75,z*k);}
  return partGeo([[g,0x8d857d,0,0.15,0,1,1,1,1]]);
}
function flagsBetween(a,b,ha,hb,n){ /* a string of prayer flags between two points on the map */
  var ya=cityY(a[0],a[1])+ha,yb=cityY(b[0],b[1])+hb,L=Math.hypot(b[0]-a[0],b[1]-a[1]),i,pts=[],ry=Math.atan2(b[1]-a[1],b[0]-a[0]);n=n||Math.round(L/0.72);
  function at(t){return [lerp(a[0],b[0],t),lerp(ya,yb,t)-Math.sin(t*Math.PI)*L*0.08,-lerp(a[1],b[1],t)-CITY_S0];}
  for(i=0;i<=12;i++){var q=at(i/12);pts.push(new THREE.Vector3(q[0],q[1],q[2]));}
  world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x4a4038})));
  for(i=0;i<n;i++){q=at((i+0.5)/n);addFlag(q[0],q[1]-0.26,q[2],ry,i);}
}
function buildSanctuary(){
  var C=CITY,i,q,d;kids=[];walkers=[];C.taken=[];signQuads=[];
  placeHomes();C.homes.forEach(function(h){C.taken.push([h.x,h.y+CITY_S0,9]);});buildHouses();buildHomes();
  for(d=70;d<C.mainL-60;d+=rand(170,260))cityFlags(d,5.2);
  /* the flag poles of Base Camp, with strings running out to the ground */
  [[-14,-34],[62,30]].forEach(function(p,j){
    var y=cityY(p[0],p[1]),pole=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.12,9,7),mat(0x6d5a48,1));pole.position.set(p[0],y+4.5,-p[1]-CITY_S0);pole.castShadow=true;addProp(pole,0);colliders.push({s:p[1]+CITY_S0,dx:p[0],r:0.3});
    for(i=0;i<7;i++){var a=i/7*6.283+j,e=[p[0]+Math.cos(a)*17,p[1]+Math.sin(a)*17];flagsBetween(p,e,8.8,0.6);}
    for(i=0;i<9;i++){var b=i/9*6.283,m=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.5,0.9),0),mat([0x8d857d,0x7b736e,0xa1978c][i%3],1,true));m.position.set(p[0]+Math.cos(b)*1.1,y+0.3,-p[1]-CITY_S0+Math.sin(b)*1.1);m.castShadow=true;addProp(m,0);}
  });
  /* cairns, yaks, walkers and the two sign boards */
  for(i=0;i<9;i++){q=putMain(null,120+i*285+rand(0,60),i%2?-4.2:4.2,1);[0.62,0.5,0.4,0.28,0.18].forEach(function(r,k){var m=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),mat(k%2?0x9a9088:0x7f7872,1,true));m.position.set(q.dx,groundY(q.s,q.dx)+[0.25,0.85,1.35,1.75,2.02][k],-q.s);m.rotation.y=k;m.castShadow=true;addProp(m,q.s);});colliders.push({s:q.s,dx:q.dx,r:0.5});}
  for(i=0;i<7;i++){q=putMain(null,200+i*330+rand(0,80),(i%2?-1:1)*rand(9,20),2.4);var yk=makeYak();placeSD(yk,q.s,q.dx,false);yk.rotation.y=rand(0,6.28);wanderingYaks.push({g:yk,phase:i*1.7,s:q.s});colliders.push({s:q.s,dx:q.dx,r:1.5});}
  for(i=0;i<9;i++){var at=120+i*280+rand(0,60);q=person(mainAt(at,i%2?-1.7:1.7),i%3===0?'w':'m');q.walk={dir:i%2?1:-1,d:at,d0:at-40,d1:at+40,off:i%2?-1.7:1.7,v:rand(0.8,1.1)};walkers.push(q);}
  [[C.mainL-26,3.4],[C.mainL-14,-3.6],[C.mainL-34,-4],[20,4]].forEach(function(p,j){person(putMain(null,p[0],p[1],0.5),j%2?'w':'m');});
  q=putMain(null,16,-4.6,1.8);makeSign(q.s,q.dx,'Machhapuchhre Base Camp','3,700 m').rotation.y=-q.h;
  q=putMain(null,C.mainL-20,4.4,1.8);makeSign(q.s,q.dx,'Annapurna Base Camp','4,130 m').rotation.y=-q.h;
  buildSigns();buildPlace();buildSteps();buildFalls();wildStart();
  var rocks=[],gr=[],big=[],apart={};
  for(i=0;i<2600;i++){var on=mainAt(rand(0,C.mainL),0),x=on.dx+rand(-90,90),y=on.s-CITY_S0+rand(-90,90),ns=nearestStreet(x,y).d,r=rng();
    if(ns<2.6||!spaced(apart,x,y,4.5)||!cityFree(x,y,1.2)||nearHome(x,y,13)||Math.hypot(x-placeSpot(6,0)[0],y-placeSpot(6,0)[1])<9)continue;
    if(r<0.2){rocks.push([y+CITY_S0,x]);if(ns<30)colliders.push({s:y+CITY_S0,dx:x,r:0.75});}else if(r<0.24&&ns>9){big.push([y+CITY_S0,x]);colliders.push({s:y+CITY_S0,dx:x,r:2.6});}else if(cityY(x,y)<620)gr.push([y+CITY_S0,x]);}
  plant(rockGeo(),rocks,0.45,1.1,[0xffffff,0xe8dfd4,0xcfcad2],true,0.1,150);
  plant(rockGeo(),big,2,3.6,[0xffffff,0xe8dfd4,0xcfcad2],true,0.15,330);
  plant(bladesGeo(11,0.5,0.8,0x8a7a3c,0xd0b566),gr,0.7,1.3,[0xffffff,0xf4e0b0],false,0,75,'grass');
  buildLamps(C.houses.map(function(b){return [b.p[0][0]+0.3,b.p[0][1]+0.3,2.6];}).concat(homeLamps()));
  C.farSeg=[];buildCityMap();
}

/* ================= THE REAL WAY TO BASE CAMP =================
   Two valley stretches at true size, on the real roads and trails: Nayapul to
   Birethanti, and the Jhinu bridge up to Chhomrong. They use the same
   free-roam code as Pokhara (see ZONES). Between stretches the travel card
   draws the whole real way, ROUTE_DATA, on a picture of the real land. */
function isValley(){return !!PATH&&!!PATH.ch.valley;}
function valleyColor(k,x,y,up,h,c){
  var alt=CITY_DATA.base+h,n=vnoise(x*0.011+5,y*0.011),m=vnoise(x*0.06,y*0.06+3);
  if(k===6)return c.setHex(0x8d8a80);
  cityGroundColor(k,x,y,c);
  if(k===5)c.setHex(0x3f6134).lerp(_cg.setHex(0x5c7d42),m);
  c.lerp(_cg.setHex(0x7d7748),smooth(2700,3500,alt+(n-0.5)*500)*0.8);
  c.lerp(_cg.setHex(0x6f6a70),smooth(3700,4500,alt+(n-0.5)*500));
  c.lerp(_cg.setHex(0xf3f3fa),smooth(4400,5200,alt+(n-0.5)*700)*smooth(0.34,0.58,up+smooth(5200,7000,alt)*0.14));
  return c;
}
/* What you see at your feet: grass blades (red) and grit with pebbles (green), over the soft ground colours.
   Drawn once, 512 px for 2.6 m. It fades out with distance, so far ground looks as before and nothing shimmers. */
var closeTex=null,closeMean=[0.5,0.5];
function closeTexture(){
  if(closeTex)return closeTex;
  var N=512,r=mulberry32(912),out=new Uint8Array(N*N*4),k,i;
  [0,1].forEach(function(ch){
    var cv=document.createElement('canvas');cv.width=cv.height=N;var c=cv.getContext('2d');c.fillStyle=ch?'#808080':'#5c5c5c';c.fillRect(0,0,N,N);c.lineCap='round';
    function wrap(x,y,m,draw){for(var a=-1;a<2;a++)for(var b=-1;b<2;b++){var X=x+a*N,Y=y+b*N;if(X>-m&&X<N+m&&Y>-m&&Y<N+m)draw(X,Y);}}
    function grey(v,a){v=Math.round(v);return 'rgba('+v+','+v+','+v+','+(a||1)+')';}
    if(!ch)for(i=0;i<5200;i++)(function(){   /* blades: dark ones first, light ones on top */
      var x=r()*N,y=r()*N,a=r()*6.283,l=9+r()*17,v=50+i/5200*110+r()*50,bx=(r()-0.5)*7,w=1+r()*1.5;c.strokeStyle=grey(v);c.lineWidth=w;
      wrap(x,y,30,function(X,Y){c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo(X+Math.cos(a)*l*0.5+bx,Y+Math.sin(a)*l*0.5-bx,X+Math.cos(a)*l,Y+Math.sin(a)*l);c.stroke();});})();
    else{for(i=0;i<9000;i++)(function(){var x=r()*N,y=r()*N,q=0.5+r()*1.3;c.fillStyle=grey(70+r()*120,0.75);wrap(x,y,4,function(X,Y){c.fillRect(X,Y,q,q);});})();
      for(i=0;i<330;i++)(function(){var x=r()*N,y=r()*N,q=1.6+r()*r()*6,e=0.65+r()*0.35,a=r()*3,v=120+r()*85;   /* a pebble has a dark side and a lit side */
        wrap(x,y,12,function(X,Y){c.fillStyle=grey(48,0.7);c.beginPath();c.ellipse(X+q*0.22,Y+q*0.28,q,q*e,a,0,7);c.fill();c.fillStyle=grey(v);c.beginPath();c.ellipse(X,Y,q*0.92,q*e*0.9,a,0,7);c.fill();c.fillStyle=grey(v+32,0.8);c.beginPath();c.ellipse(X-q*0.2,Y-q*0.22,q*0.5,q*e*0.45,a,0,7);c.fill();});})();}
    var d=c.getImageData(0,0,N,N).data,sum=0;for(k=0;k<N*N;k++){out[k*4+ch]=d[k*4];sum+=d[k*4];}closeMean[ch]=sum/(N*N*255);
  });
  /* blue: broken rock. Every spot belongs to the nearest of some scattered points; a face has its own tilt to the light, the seams are dark */
  function cells(n){var p=[];for(var i=0;i<n*n;i++)p.push([r(),r(),0.35+r()*0.4,r()*6.28]);
    return function(x,y){var u=x/N*n,v=y/N*n,I=Math.floor(u),J=Math.floor(v),a=9,b=9,q=null,qx=0,qy=0;for(var j=-1;j<2;j++)for(var i=-1;i<2;i++){var c=p[((J+j+n)%n)*n+(I+i+n)%n],dx=I+i+c[0]-u,dy=J+j+c[1]-v,d=Math.sqrt(dx*dx+dy*dy);if(d<a){b=a;a=d;q=c;qx=dx;qy=dy;}else if(d<b)b=d;}
      return (q[2]+(qx*Math.cos(q[3])+qy*Math.sin(q[3]))*0.45)*smooth(0,0.13,b-a)+0.1*(1-smooth(0,0.13,b-a));};}
  var big=cells(6),small=cells(19);for(k=0;k<N*N;k++){out[k*4+2]=clamp(big(k%N,k/N|0)*0.62+small(k%N,k/N|0)*0.42,0,1)*255;out[k*4+3]=255;}
  var t=closeTex=new THREE.DataTexture(out,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t;
}
/* grass: 1 picks blades or grit from the ground's own colour, 0 is always grit */
function closeUp(m,grass,amount){
  var was=m.onBeforeCompile,key='close'+grass+'_'+amount+'_'+(m.map?1:0)+(m.vertexColors?1:0)+(was?String(was).length:0);
  m.onBeforeCompile=function(s,rn){if(was)was.call(m,s,rn);
    s.uniforms.cuT={value:closeTexture()};s.uniforms.cuM={value:new THREE.Vector2(closeMean[0],closeMean[1])};
    s.vertexShader='varying vec3 cuP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ncuP=vec3((modelMatrix*vec4(transformed,1.)).xz,-mvPosition.z);');
    s.fragmentShader='uniform sampler2D cuT;uniform vec2 cuM;varying vec3 cuP;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'
      +'{float ca=(1.-smoothstep(14.,46.,cuP.z))*(1.-.8*smoothstep(.5,.75,diffuseColor.b));if(ca>0.){vec2 c1=texture2D(cuT,cuP.xy*.385).rg-cuM;vec2 c2=texture2D(cuT,mat2(.8,.6,-.6,.8)*cuP.xy*.143+.37).rg-cuM;'   /* the second, larger copy hides the repeat */
      +(grass?'float cg=smoothstep(-.01,.05,diffuseColor.g-diffuseColor.r*1.04);':'float cg=0.;')
      +'float cv=mix(c1.g+c2.g*.5,c1.r*1.15+c2.r*.7,cg);diffuseColor.rgb*=1.+ca*'+amount.toFixed(2)+'*cv;'
      +'diffuseColor.rgb*=mix(vec3(1.),vec3(1.+cv*.22,1.+cv*.1,1.-cv*.2),ca*cg);}}');};
  m.customProgramCacheKey=function(){return key;};return m;
}
var PLAIN={value:0};   /* 1 when the frame rate is low: the ground texture then comes from one side only */
var TRI='uniform float plain;vec3 tri(sampler2D t,vec3 p,vec3 w){if(plain>.5)return texture2D(t,p.xz+p.y*.6).rgb;return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}\n';   /* seen from three sides, so nothing is stretched on a steep slope */
function fieldMaterial(){ /* hillside fields are cut into steps: the steps are drawn, not built */
  var m=new THREE.MeshLambertMaterial({vertexColors:true,map:grainTex});
  m.onBeforeCompile=function(s){
    s.uniforms.plain=PLAIN;s.uniforms.rkT={value:closeTexture()};
    s.vertexShader='attribute float terr;varying float vT;varying vec3 vWP;varying vec3 vGN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position;vT=terr;vGN=normal;');
    /* grass, dirt and rock share the ground by slope, with ragged soft borders; snow by height is in cragMap */
    s.fragmentShader='varying float vT;varying vec3 vWP;varying vec3 vGN;uniform sampler2D rkT;\n'+TRI+s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>','#include <color_fragment>\n'
      +'vec3 tn=normalize(vGN),tw=tn*tn;tw*=tw;tw/=tw.x+tw.y+tw.z;vec3 gr=tri(map,vWP*.1667,tw);float g2=texture2D(map,vWP.xz*.0113).g;diffuseColor.rgb*=gr*(.8+.34*g2);'
      +'float sl=1.-tn.y+(g2-.6)*.5+(gr.g-.6)*.12+min(vT,0.)*.05,rk=smoothstep(.43,.53,sl),di=smoothstep(.30,.44,sl)*(1.-rk)*.42;'
      +'if(di>.01)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.19,.10)*(.55+.75*gr.g),di);'
      +'if(rk>.01){float r1=tri(rkT,vWP*.085,tw).b,r2=tri(rkT,vWP*.021+.4,tw).b;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.085,.07,.05),vec3(.42,.34,.24),clamp(r1*.62+r2*.62-.08,0.,1.))*(.8+.35*g2),rk);}'
      +'if(vT>.01){float ty=vWP.y/2.4+sin(vWP.x*.021)*.7+sin(vWP.z*.017+2.)*.7;float w=fwidth(ty);float f=fract(ty);float id=floor(ty);'
      +'float cell=floor(vWP.x*.03+sin(id*2.3)*3.)+floor(vWP.z*.03+id*.7)*7.;float h=fract(sin(id*12.9+cell*4.7)*437.5);'
      +'float a=vT*(1.-smoothstep(.12,.45,w));float riser=smoothstep(.70,.76,f)*(1.-smoothstep(.96,1.,f));'
      +'vec3 crop=h<.45?vec3(.92,1.12,.72):h<.75?vec3(1.32,1.16,.66):vec3(1.12,1.02,.70);'
      +'diffuseColor.rgb*=mix(vec3(1.),mix(crop,vec3(.56,.55,.40),riser),a);}'
      +'else if(vT<-.01){vec2 q=vWP.xz*.42+vec2(vWP.y*.3,vWP.y*.2);float n=sin(q.x+sin(q.y*.8)*1.3)*sin(q.y+sin(q.x*.7+2.)*1.4);float n2=sin(q.x*.23+1.)*sin(q.y*.19);float a=-vT*(1.-smoothstep(.5,2.2,fwidth(q.x)+fwidth(q.y)));'
      +'diffuseColor.rgb*=1.+a*(n*.34+n2*.14-.06);}');};
  return m;
}
/* a bridge is a straight deck between two points; the ground height answers with the deck while you are on it */
function bridgeAt(x,y){
  var B=CITY_DATA.br;if(!B)return null;
  for(var i=0;i<B.length;i++){var b=B[i],ex=b[2]-b[0],ey=b[3]-b[1],L2=ex*ex+ey*ey,t=((x-b[0])*ex+(y-b[1])*ey)/L2;if(t<0||t>1)continue;
    var L=Math.sqrt(L2),off=((x-b[0])*ey-(y-b[1])*ex)/L;if(Math.abs(off)>b[4]/2+0.25)continue;
    _br.b=b;_br.t=t;_br.off=off;_br.L=L;_br.y=lerp(b[5],b[6],t)-(b[7]===3?L*0.02:0)*4*t*(1-t);return _br;}
  return null;
}
var _br={};
function kindAt(x,y){var D=CITY_DATA,i=Math.round((x-D.x0)/D.g),j=Math.round((y-D.y0)/D.g);return i<0||j<0||i>=D.nx||j>=D.ny?0:CITY.k[j*D.nx+i];}
function dryAt(x,y){return CITY_DATA.valley?kindAt(x,y)!==6||!!bridgeAt(x,y):cityY(x,y)>0.3;}
function buildBridges(){
  var wood=mat(0x8a6a48),steel=mat(0x5f6a70),conc=mat(0xb4aea2);
  CITY_DATA.br.forEach(function(b){
    var L=Math.hypot(b[2]-b[0],b[3]-b[1]),n=Math.max(2,Math.round(L/4)),h=Math.atan2(b[2]-b[0],b[3]-b[1]),hang=b[7]===3,g=new THREE.Group(),w=b[4],i,s,ln=[],prev=null,sag=hang?L*0.02:0,top=Math.min(9,2+L*0.035);
    for(i=0;i<=n;i++){var t=i/n,x=lerp(b[0],b[2],t),y=lerp(b[1],b[3],t),z=lerp(b[5],b[6],t)-sag*4*t*(1-t),cb=z+1.25+(hang?top*Math.pow(2*t-1,2):0);
      var P=[-1,1].map(function(q){return [x+Math.cos(h)*q*w/2,z,-(y-Math.sin(h)*q*w/2+CITY_S0),cb];});
      if(prev){var seg=new THREE.Mesh(B3,hang?(i%2?steel:wood):conc);seg.position.set((x+prev.x)/2,(z+prev.z)/2-(hang?0.07:0.28),-((y+prev.y)/2+CITY_S0));seg.rotation.set(Math.atan2(z-prev.z,L/n),-h,0,'YXZ');seg.scale.set(w,hang?0.14:0.5,L/n+0.05);seg.castShadow=seg.receiveShadow=true;g.add(seg);
        for(s=0;s<2;s++){ln.push(prev.P[s][0],prev.P[s][1]+1.1,prev.P[s][2],P[s][0],P[s][1]+1.1,P[s][2]);ln.push(prev.P[s][0],prev.P[s][1]+0.55,prev.P[s][2],P[s][0],P[s][1]+0.55,P[s][2]);if(hang)ln.push(prev.P[s][0],prev.P[s][3],prev.P[s][2],P[s][0],P[s][3],P[s][2]);}}
      for(s=0;s<2;s++)ln.push(P[s][0],P[s][1],P[s][2],P[s][0],hang?P[s][3]:P[s][1]+1.1,P[s][2]);
      if(!i||i===n){for(s=0;s<2;s++){var ph=hang?top+3.6:1.6,po=new THREE.Mesh(B3,hang?steel:conc);po.position.set(P[s][0],z+ph/2-0.6,P[s][2]);po.scale.set(0.5,ph+1.2,0.5);po.castShadow=true;g.add(po);}
        if(hang&&L>20)flagsBetween([P[0][0],-P[0][2]-CITY_S0],[P[1][0],-P[1][2]-CITY_S0],top+2.4,top+2.4);}
      prev={x:x,y:y,z:z,P:P};}
    if(hang&&L>60)for(s=0;s<2;s++)for(i=0;i<Math.min(90,L/1.6);i++){var u=(i+0.5)/Math.min(90,L/1.6);if(s!==(Math.floor(i/6)%2))continue; /* flags tied along the rails, side by side */
      var q=s*2-1;addFlag(lerp(b[0],b[2],u)+Math.cos(h)*q*w/2,lerp(b[5],b[6],u)-sag*4*u*(1-u)+0.95,-(lerp(b[1],b[3],u)-Math.sin(h)*q*w/2+CITY_S0),h+Math.PI/2,i);}
    var lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(ln,3));g.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x4d5256})));
    bakeJoints(g,[]);world.add(g);
  });
}
function buildRivers(){
  var o=newGeo();CITY.riverPts=[];
  CITY_DATA.rv.forEach(function(r){
    var w=r[0]+(r[0]>5?3:1.5),p=[],i,b0=o.P.length/3,l=0;for(i=1;i<r.length;i+=3)p.push([r[i],r[i+1],r[i+2]]);
    p.forEach(function(q,i){var a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],tx=b[0]-a[0],ty=b[1]-a[1],m=Math.hypot(tx,ty)||1;if(i)l+=Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]);
      [-1,1].forEach(function(s,c){o.P.push(q[0]+ty/m*s*w/2,q[2]+0.12,-(q[1]-tx/m*s*w/2+CITY_S0));o.N.push(s,1,0);o.U.push(c*w/7.5,l/9);});
      if(i<p.length-1){var e=b0+i*2;o.I.push(e,e+1,e+2,e+1,e+3,e+2);}if(r[0]>5)CITY.riverPts.push([q[0],q[1],r[0]]);});
  });
  world.add(new THREE.Mesh(geoOf(o),riverMaterial(true)));
}
function riverNear(){var d=1e9;(CITY.riverPts||[]).forEach(function(p){d=Math.min(d,Math.hypot(p[0]-state.dx,p[1]-state.s+CITY_S0)-p[2]/2);});return d;}
function buildValley(){
  var C=CITY,D=CITY_DATA,i,q,d,hi=ZONE.high;kids=[];walkers=[];C.taken=[];signQuads=[];
  placeHomes();C.homes.forEach(function(h){C.taken.push([h.x,h.y+CITY_S0,9]);});buildHouses();buildHomes();buildRivers();buildBridges();
  for(d=90;d<C.mainL-60;d+=rand(150,240)){q=mainAt(d,0);if(!bridgeAt(q.dx,q.s-CITY_S0))cityFlags(d,5.6);}
  /* resting places, walkers, people outside their houses, buffalo in the yards */
  for(i=0;i<4;i++){q=putMain(null,160+i*(C.mainL-300)/4,(i%2?-1:1)*7.5,3);if(Math.abs(cityY(q.dx+3,q.s-CITY_S0)-cityY(q.dx-3,q.s-CITY_S0))<2.6)makeChautari(q.s,q.dx);person({s:q.s+3.4,dx:q.dx},i%2?'w':'m');}
  for(i=0;i<16;i++){var at=40+i*(C.mainL-80)/16+rand(0,40),sd=i%2?-1.5:1.5;q=person(mainAt(at,sd),i%3===0?'w':'m');q.walk={dir:i%2?1:-1,d:at,d0:at-45,d1:at+45,off:sd,v:rand(0.8,1.15)};walkers.push(q);
    if(i%2===0){var bk=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.2,0.62,9),mat(0xb08a52));bk.position.set(0,1.12,-0.36);bk.castShadow=true;q.g.add(bk);}} /* a doko, the carrying basket */
  C.shops.forEach(function(b,i){if(i%5===0&&i<90&&cityFree(b.door[0]+b.nr[0],b.door[1]+b.nr[1],0.5))person({s:b.door[1]+b.nr[1]+CITY_S0,dx:b.door[0]+b.nr[0]},i%2?'w':'m');});
  for(i=0;i<8;i++){var cow=makeBuffalo(i%2?0x3a3634:0xb9a184,0x2c2826);q=putMain(null,120+i*C.mainL/8.6,(i%2?-1:1)*rand(7,13),1.7);placeSD(cow,q.s,q.dx,false);cow.rotation.y=rand(0,6.28);wanderingYaks.push({g:cow,phase:i,s:q.s});colliders.push({s:q.s,dx:q.dx,r:1.4});}
  ZONE.signs.forEach(function(z){q=putMain(null,z[0]<0?C.mainL+z[0]:z[0],-4.8,1.8);makeSign(q.s,q.dx,z[1],z[2]).rotation.y=-q.h;});
  buildSigns();
  /* trees and grass */
  var t=D.t,br=[],ban=[],gr=[],rocks=[],tx,ty,k,ns;
  for(i=0;i<t.length;i+=2){tx=t[i]/5;ty=t[i+1]/5+CITY_S0;if(C.taken.some(function(k){return Math.hypot(k[0]-tx,k[1]-ty)<k[2]+1.5;}))continue;
    (!hi&&kindAt(tx,ty-CITY_S0)!==5&&i%3===0?ban:br).push([ty,tx]);colliders.push({s:ty,dx:tx,r:0.4});}
  plant(broadleafGeo(),br,1.05,2.1,hi?[0xe8f4e0,0xd2e4c4,0xc4dcc0]:[0xffffff,0xf4ecc0,0xd8ecc0],true,0.15,125,'tree');
  plant(bananaGeo(),ban,0.9,1.4,[0xffffff,0xf0f8d8],true,0.1,140,'tree');
  for(i=0;i<9000&&gr.length<2600;i++){q=mainAt(rand(0,C.mainL),0);tx=q.dx+rand(-34,34);ty=q.s-CITY_S0+rand(-34,34);k=kindAt(tx,ty);if(k===6||!cityFree(tx,ty,0.5)||nearHome(tx,ty,12))continue;ns=nearestStreet(tx,ty);if(ns.d<(ns.g[2]||1.3)+1.1)continue;
    if(i%14===0){rocks.push([ty+CITY_S0,tx]);colliders.push({s:ty+CITY_S0,dx:tx,r:0.7});}else gr.push([ty+CITY_S0,tx]);}
  plant(bladesGeo(9,0.5,0.7,0x4d6b2a,0xa9bc5c),gr,0.7,1.4,[0xffffff,0xf4e8b0],false,0,60,'grass');
  plant(rockGeo(),rocks,0.4,1,[0xffffff,0xe0dcd4],true,0.1,130);
  valleyWoods(br.concat(ban));buildSteps();buildFalls();wildStart();
  buildLamps(C.houses.filter(function(b,i){return i%2===0;}).map(function(b){return [b.p[0][0]+0.3,b.p[0][1]+0.3,2.6];}).concat(homeLamps()));
  buildCityMap();
}
function valleyWoods(near){ /* the hills across the valley, covered in simple crowns */
  var D=CITY_DATA,C=CITY,spots=[],i,r=mulberry32(21),geo=new THREE.IcosahedronGeometry(1,0),d=new THREE.Object3D(),c=new THREE.Color(),x1=D.x0+D.g*(D.nx-1),y1=D.y0+D.g*(D.ny-1),tr={};
  D.t.forEach(function(v,i){if(i%2===0)tr[Math.floor(v/80)+','+Math.floor(D.t[i+1]/80)]=1;});
  for(i=0;i<60000&&spots.length<4500;i++){var x=D.x0-700+r()*(x1-D.x0+1400),y=D.y0-700+r()*(y1-D.y0+1400),inn=x>D.x0&&x<x1&&y>D.y0&&y<y1,k=inn?kindAt(x,y):C.mk[Math.round((y-D.my0)/D.mg)*D.mnx+Math.round((x-D.mx0)/D.mg)];
    if(k!==5&&!(k===4&&r()<0.05))continue;if(inn&&(tr[Math.floor(x/16)+','+Math.floor(y/16)]||nearestStreet(x,y).d<24||insideHouse(x,y)))continue;spots.push([x,y,inn?3+r()*2.4:5+r()*5]);}
  spreadOut(spots.map(function(q,i){d.position.set(q[0],cityY(q[0],q[1])+q[2]*0.45,-(q[1]+CITY_S0));d.rotation.y=i;d.scale.set(q[2],q[2]*0.9,q[2]);d.updateMatrix();return [d.matrix.clone(),c.setHex([0x46653a,0x587a42,0x3a5834][i%3]).clone()];}),new THREE.MeshLambertMaterial({flatShading:true}),geo,OCTA,900,420);
  farCrowns(geo,near);
}
/* ---------- stone steps: real slabs on the footpaths, one above the other where it climbs ---------- */
function buildSteps(){
  var C=CITY,seg={},d=new THREE.Object3D(),c=new THREE.Color(),r=mulberry32(64),n=0,m=new THREE.MeshLambertMaterial({map:grainTex}),near={};
  resample(C.main.map(function(q){return [q[0],q[1]];}),20).forEach(function(q){near[Math.floor(q[0]/50)+','+Math.floor(q[1]/50)]=1;});
  C.roads.forEach(function(rd){if(rd.k<2||rd.w>3.4)return;
    var p=resample(smoothLine(rd.p,2),0.92),i;
    for(i=1;i<p.length&&n<9000;i++){var q=p[i],o=p[i-1],l=Math.hypot(q[0]-o[0],q[1]-o[1]);if(l<0.5||!near[Math.floor(q[0]/50)+','+Math.floor(q[1]/50)]||CITY_DATA.br&&bridgeAt(q[0],q[1]))continue;
      var x=(q[0]+o[0])/2,y=(q[1]+o[1])/2,up=(cityY(q[0],q[1])-cityY(o[0],o[1]))/l,st=Math.abs(up)>(isAlpine()?0.17:0.1);if(!st&&r()<(isAlpine()?0.7:0.35))continue;
      var h=Math.atan2(q[0]-o[0],q[1]-o[1]),w=rd.w*(st?1.06:0.55+r()*0.4),k=Math.floor((y+CITY_S0)/90)+','+Math.floor((x+4000)/90),sd=st?0:(r()-0.5)*(rd.w-w);
      d.position.set(x+Math.cos(h)*sd,cityY(x,y)+0.09+Math.min(0.6,Math.abs(up))*0.27-0.17,-(y-Math.sin(h)*sd+CITY_S0));d.rotation.set(0,-h+(st?(r()-0.5)*0.06:(r()-0.5)*0.5),0);d.scale.set(w,0.34,0.95);d.updateMatrix();
      c.setHex([0xb4aca0,0xa39b90,0xc2bab0,0x978f86][Math.floor(r()*4)]);(seg[k]=seg[k]||[]).push([d.matrix.clone(),c.clone()]);n++;}});
  Object.keys(seg).forEach(function(k){var L=seg[k],im=new THREE.InstancedMesh(B3,m,L.length),cq=k.split(',');L.forEach(function(q,i){im.setMatrixAt(i,q[0]);im.setColorAt(i,q[1]);});im.receiveShadow=true;im.computeBoundingSphere();world.add(im);
    plantSegs.push({m:im,s:(+cq[0]+0.5)*90,x:(+cq[1]+0.5)*90-4000,far:170,shadow:false});});
  C.steps=n;
}
/* ---------- waterfalls: found by letting water run down the real slopes near the trail ---------- */
function findFalls(){
  var C=CITY,out=[],all=[],D=CITY_DATA,i,j,k;
  for(k=60;k<C.mainL;k+=70){var a=along(C.main,k);
    for(i=0;i<16;i++)for(j=1;j<=4;j++){var x=a.x+Math.sin(i/16*6.283)*j*95,y=a.y+Math.cos(i/16*6.283)*j*95,p=[[x,y]],top=cityY(x,y),lo=top,ok=true;
      for(var n=0;n<46;n++){var e=6,gx=cityY(x+e,y)-cityY(x-e,y),gy=cityY(x,y+e)-cityY(x,y-e),g=Math.hypot(gx,gy)||1;if(g/2/e<0.62)break;x-=gx/g*4;y-=gy/g*4;lo=cityY(x,y);p.push([x,y]);if(insideHouse(x,y)||n%3===0&&nearestStreet(x,y).d<12||nearHome(x,y,50)){ok=false;break;}}
      var H=top-lo,L=p.length*4;if(!ok||H<34||x<D.x0+30||x>D.x0+D.g*(D.nx-1)-30||y<D.y0+30||y>D.y0+D.g*(D.ny-1)-30)continue;
      /* can you see it from the trail? */
      var vis=0,m=p[Math.floor(p.length/2)],my=cityY(m[0],m[1])+3,ay=cityY(a.x,a.y)+3;for(n=1;n<14;n++){var u=n/14;if(cityY(lerp(a.x,m[0],u),lerp(a.y,m[1],u))>lerp(ay,my,u))vis++;}if(vis)continue;
      all.push({p:p,H:H,k:k,s:Math.min(H,110)*(H/L)-Math.hypot(m[0]-a.x,m[1]-a.y)*0.06});}}
  all.sort(function(a,b){return b.s-a.s;});
  all.forEach(function(f){if(out.length<4&&!out.some(function(o){return Math.hypot(o.p[0][0]-f.p[0][0],o.p[0][1]-f.p[0][1])<260;}))out.push(f);});
  return out;
}
function buildFalls(){
  var C=CITY,L=C.falls=C.falls||findFalls(),P=[],U=[],I=[],M=[],MA=[],i;C.fallPts=[];if(!L.length)return;
  L.forEach(function(f,n){var p=f.p,b0=P.length/3,l=0;
    p.forEach(function(q,i){var a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],tx=b[0]-a[0],ty=b[1]-a[1],m=Math.hypot(tx,ty)||1,w=5+5*i/p.length+Math.sin(i*1.3+n);
      if(i)l+=Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1],cityY(q[0],q[1])-cityY(p[i-1][0],p[i-1][1]));
      [-1,-0.35,0.35,1].forEach(function(s,c){var x=q[0]+ty/m*s*w/2,y=q[1]-tx/m*s*w/2;P.push(x,Math.max(cityY(x,y),cityY(q[0],q[1]))+0.5+(1-s*s)*0.7,-(y+CITY_S0));U.push(c/3,l);
        if(i<p.length-1&&c<3){var e=b0+i*4+c;I.push(e,e+1,e+4,e+1,e+5,e+4);}});});
    var z=p[p.length-1],zy=cityY(z[0],z[1]);C.fallPts.push([z[0],z[1],zy]);
    for(i=0;i<26;i++){M.push(z[0],zy+0.6,-(z[1]+CITY_S0));MA.push(Math.random(),Math.random()*6.28);}});
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  var fogU={uT:uTime,noise:{value:cloudNoise},fogC:DAY.fog,lit:DAY.snowMid};
  var w=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:fogU,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform float uT;uniform sampler2D noise;uniform vec3 fogC;uniform vec3 lit;varying vec2 vU;varying float vD;void main(){float a=texture2D(noise,vec2(vU.x*.55,vU.y*.012-uT*.16)).r;float b=texture2D(noise,vec2(vU.x*1.3+.3,vU.y*.03-uT*.30)).r;float e=smoothstep(0.,.22,vU.x)*smoothstep(1.,.78,vU.x);float k=a*.6+b*.6;'
      +'float al=clamp(e*(.35+1.3*smoothstep(.35,.75,k)),0.,1.)*smoothstep(0.,4.,vU.y);vec3 c=mix(lit*vec3(.55,.68,.78),lit*1.05,smoothstep(.4,.7,k));c=mix(c,fogC,1.-exp(-vD/6000.));gl_FragColor=vec4(c,al);}'}));
  w.renderOrder=3;w.frustumCulled=false;world.add(w);
  var h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.Float32BufferAttribute(M,3));h.setAttribute('ag',new THREE.Float32BufferAttribute(MA,2));
  var mist=new THREE.Points(h,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:uTime,map:{value:glowTex},fogC:DAY.fog,lit:DAY.snowMid},
    vertexShader:'attribute vec2 ag;uniform float uT;varying float vA;void main(){float k=fract(uT*.16+ag.x);vec3 p=position+vec3(sin(ag.y)*k*7.,k*5.5,cos(ag.y)*k*7.);vA=(1.-k)*smoothstep(0.,.15,k);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=min(220.,(3.+k*7.)*520./max(1.,-q.z));gl_Position=projectionMatrix*q;}',
    fragmentShader:'uniform sampler2D map;uniform vec3 fogC;uniform vec3 lit;varying float vA;void main(){gl_FragColor=vec4(mix(lit,fogC,.25),texture2D(map,gl_PointCoord).a*vA*.38);}'}));
  mist.frustumCulled=false;mist.renderOrder=11;world.add(mist);
}
function fallNear(){var d=1e9;(CITY.fallPts||[]).forEach(function(p){d=Math.min(d,Math.hypot(p[0]-state.dx,p[1]-state.s+CITY_S0));});return d;}

/* ================= BEARS AND SNOW LEOPARDS =================
   WILD.a is one plain record: a Himalayan black bear in the forest below
   Chhomrong, a snow leopard on the way to base camp. Go slowly and it leaves.
   Gallop past or come close and it runs at you; stand still and it is only
   showing off. If it catches you, you wake up at a homestay. Nobody is hurt. */
var WILD={a:null,g:null,kind:''};
var WILD_AT={chhomrong:['bear',0.6],sanctuary:['cat',0.5]};
var WILD_SAY={bear:['भालु! नदौड्नुहोस्','A bear! Go slowly, do not run','🐻'],cat:['हिउँ चितुवा! नदौड्नुहोस्','A snow leopard! Go slowly, do not run','🐆'],still:['रोकिनुहोस्! नहल्लिनुहोस्','Stop! Stand still','✋']};
function wildStart(){
  var W=WILD_AT[ZONE&&ZONE.map];WILD.a=null;WILD.g=null;if(!W||!isTown())return;
  for(var i=0;i<60;i++){var d=CITY.mainL*W[1]+(i%2?-1:1)*Math.ceil(i/2)*12,sd=i%4<2?1:-1,q=mainAt(d,sd*24),x=q.dx,y=q.s-CITY_S0;
    if(!cityFree(x,y,8)||nearHome(x,y,120)||nearestStreet(x,y).d<16||Math.abs(cityY(x+3,y)-cityY(x-3,y))>4.5||CITY_DATA.br&&bridgeAt(x,y))continue;
    WILD.kind=W[0];WILD.a={t:W[0],x:x,y:y,hx:x,hy:y,h:q.h,v:0,ph:0,mode:'rest',k:0,calm:0};WILD.g=makeBeast(W[0]);WILD.g.position.set(x,cityY(x,y),-(y+CITY_S0));world.add(WILD.g);return;}
}
function wildSim(dt){
  var a=WILD.a,m=state.mission;if(!a||a.mode==='gone'||m.talk||m.rest||m.end||state.opening>0)return;
  var px=state.dx,py=state.s-CITY_S0,dx=px-a.x,dy=py-a.y,d=Math.hypot(dx,dy),to=Math.atan2(dx,dy),want=0,turn=a.h,sp=Math.abs(state.speed);a.k+=dt;
  function go(mode){a.mode=mode;a.k=0;a.calm=0;emitSim('wild',{mode:mode});}
  if(a.mode==='rest'){want=Math.sin(a.k*0.4)>0.3?0.7:0;turn=Math.hypot(a.x-a.hx,a.y-a.hy)>7?Math.atan2(a.hx-a.x,a.hy-a.y):a.h+0.5*dt*Math.sin(a.k*0.23);if(d<34)go('look');}
  else if(a.mode==='look'){turn=to;a.calm+=sp<(state.mounted?7.5:3.4)?dt:-dt*0.5;
    if(d>62)go('rest');else if(d<8||a.k>1.6&&sp>(state.mounted?9:4.3)&&d<36)go('chase');else if(a.calm>6)go('leave');}
  else if(a.mode==='chase'){turn=to;a.calm=sp<0.6?a.calm+dt:0;want=d>(sp>1?1:3)?11:0;
    if(a.calm>1.1&&d<11)want=0;
    if(a.calm>2.2){go('leave');a.brave=true;}else if(d<2.1&&sp>1&&a.k>0.7){a.mode='gone';caught();return;}else if(a.k>11||d>58)go('leave');}
  else if(a.mode==='leave'){turn=to+Math.PI+(a.t==='bear'?0.5:-0.5);want=a.t==='bear'?3:6;if(d>75||a.k>14){a.mode='gone';}}
  a.h=angleLerp(a.h,turn,Math.min(1,dt*(a.mode==='rest'?1:4)));a.v+=clamp(want-a.v,-dt*14,dt*7);
  var nx=a.x+Math.sin(a.h)*a.v*dt,ny=a.y+Math.cos(a.h)*a.v*dt;
  if(wallGap(nx,ny,0.9)||!dryAt(nx,ny)||insideHouse(nx,ny)){if(a.mode==='chase')go('leave');a.h+=1.2*dt*8;}else{a.x=nx;a.y=ny;}
  a.ph+=a.v*dt*2.1;
}
function caught(){ /* a kind shepherd brings you to the nearest homestay */
  var b=0,bd=1e9;CITY.homes.forEach(function(h,i){var d=Math.hypot(h.x-state.dx,h.y-state.s+CITY_S0);if(d<bd){bd=d;b=i;}});
  if(!CITY.homes.length)return;startRest(b);state.mission.rest.saved=true;emitSim('rest',{});emitSim('caught',{});
}
function makeBeast(kind){ /* faces +z, like the other animals */
  var bear=kind==='bear',g=new THREE.Group(),b=new THREE.Group(),c1=bear?0x3b3431:0xc9c2b4,c2=bear?0x4a413c:0xe6e0d3,ico=new THREE.IcosahedronGeometry(1,2),legs=[];g.add(b);
  function add(to,geo,c,x,y,z,sx,sy,sz){var o=new THREE.Mesh(geo,mat(c,1));o.position.set(x,y,z);if(sx)o.scale.set(sx,sy,sz);o.castShadow=true;to.add(o);return o;}
  if(bear){add(b,ico,c1,0,0.98,-0.35,0.56,0.56,0.72);add(b,ico,c2,0,1.08,0.42,0.52,0.55,0.62);add(b,ico,c1,0,1.02,0,0.5,0.5,0.7);add(b,ico,c1,0,0.95,-1.05,0.12,0.12,0.12);}
  else{add(b,ico,c1,0,0.72,-0.3,0.27,0.29,0.55);add(b,ico,c1,0,0.75,0.3,0.28,0.31,0.5);add(b,ico,c2,0,0.6,0,0.2,0.2,0.6);
    [[0,0.76,-0.78,0.15],[0,0.62,-1.06,0.15],[0,0.52,-1.36,0.15],[0,0.54,-1.66,0.15],[0,0.66,-1.9,0.13]].forEach(function(q,i){add(b,ico,i===4?0x3a3632:c1,q[0],q[1],q[2],0.11,0.11,0.21);});
    var r=mulberry32(8);for(var i=0;i<46;i++){var a=r()*2.5-1.25,z=r()*1.3-0.72,sp=add(b,ico,0x4a4440,Math.sin(a)*0.275,0.74+Math.cos(a)*0.285,z,0.045,0.03,0.06);sp.castShadow=false;}}
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(function(q){var l=new THREE.Group();l.position.set(q[0]*(bear?0.33:0.16),bear?0.8:0.62,q[1]*(bear?0.55:0.45)-(bear?0:0));b.add(l);legs.push(l);
    add(l,ico,c1,0,-0.25,0,bear?0.21:0.1,bear?0.42:0.3,bear?0.23:0.12);add(l,ico,c1,0,bear?-0.68:-0.55,0.06,bear?0.19:0.1,bear?0.12:0.07,bear?0.26:0.15);});
  var h=new THREE.Group();h.position.set(0,bear?1.25:0.92,bear?0.98:0.78);b.add(h);
  if(bear){add(h,ico,c1,0,0,0,0.33,0.31,0.33);add(h,ico,0x6b5140,0,-0.08,0.33,0.15,0.13,0.2);add(h,ico,0x0c0a0a,0,-0.03,0.52,0.06,0.05,0.05);[-1,1].forEach(function(s){add(h,ico,c1,s*0.26,0.25,-0.06,0.13,0.14,0.07);add(h,ico,0xd9a34a,s*0.12,0.06,0.29,0.03,0.03,0.03);});
    [-1,1].forEach(function(s){add(b,B3,0xeee6d2,s*0.16,0.93,1.0,0.3,0.09,0.08).rotation.z=s*0.6;});}                                  /* the white crescent on its chest */
  else{add(h,ico,c1,0,0,0,0.19,0.17,0.19);add(h,ico,c2,0,-0.05,0.16,0.1,0.08,0.09);add(h,ico,0x8a5a55,0,-0.02,0.25,0.03,0.025,0.02);[-1,1].forEach(function(s){add(h,ico,0x5a534c,s*0.13,0.14,-0.03,0.06,0.07,0.03);add(h,ico,0x8fb0a0,s*0.075,0.03,0.165,0.025,0.025,0.02);add(h,ico,0x4a4440,s*0.06,0.13,0.07,0.03,0.02,0.04);});}
  g.userData={b:b,legs:legs,h:h,bear:bear,up:0};g.scale.setScalar(bear?1.25:1.3);bakeJoints(g,[b,h].concat(legs));return g;
}
function wildDraw(dt,t){
  var a=WILD.a,g=WILD.g;if(!a||!g)return;g.visible=a.mode!=='gone';if(!g.visible)return;var u=g.userData,y=cityY(a.x,a.y),f=cityY(a.x+Math.sin(a.h),a.y+Math.cos(a.h)),run=clamp(a.v/7,0,1);
  g.position.set(a.x,lerp(g.position.y,y,Math.min(1,dt*10)),-(a.y+CITY_S0));g.rotation.set(0,Math.PI-a.h,0);
  u.up=lerp(u.up,u.bear&&(a.mode==='look'&&a.k>0.4&&a.k<3.2||a.mode==='chase'&&a.v<0.5)?1:0,Math.min(1,dt*3.5));
  u.b.rotation.x=-u.up*1.05-Math.atan(clamp(f-y,-1,1))*(1-u.up);u.b.position.set(0,u.up*0.2+Math.abs(Math.sin(a.ph))*0.12*run,0);
  u.legs.forEach(function(l,i){l.rotation.x=Math.sin(a.ph+(i===0||i===3?0:Math.PI)*(1-run*0.6))*clamp(a.v*0.4,0,0.85)-(u.up>0.1&&i<2?u.up*0.7:0);});
  u.h.rotation.x=u.up*0.95+(a.mode==='rest'?0.5+0.25*Math.sin(t*0.9):0);u.h.rotation.y=a.mode==='rest'?Math.sin(t*0.6)*0.35:0;
}
function wildGoal(){ /* what the box in the corner says while it looks at you */
  var a=WILD.a;return !a||a.mode!=='look'&&a.mode!=='chase'?null:WILD_SAY[a.mode==='chase'?'still':a.t];
}
function growl(k){for(var i=0;i<3;i++)tone((WILD.kind==='bear'?74:128)+i*9,0.8*k,'sawtooth',0.05*k,(WILD.kind==='bear'?48:70)+i*5,i*0.05);}

/* ---------- the travel card: you watch the real way go by ---------- */
var reliefImg=new Image();reliefImg.src=RELIEF_URL;
function routeLL(i){return [83.7+ROUTE_DATA.p[i*3]/1e5,28.17+ROUTE_DATA.p[i*3+1]/1e5,ROUTE_DATA.p[i*3+2]];}
function routeNear(lat,lng){var b=0,bd=1e9;for(var i=0;i<ROUTE_DATA.km.length;i++){var p=routeLL(i),d=Math.hypot((p[0]-lng)*0.88,p[1]-lat);if(d<bd){bd=d;b=i;}}return b;}
function drawTravel(cv,i0,i1,t){
  var dpr=Math.min(2,window.devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
  var x=cv.getContext('2d'),R=ROUTE_DATA,i,p,a=[1e9,1e9,-1e9,-1e9];x.setTransform(dpr,0,0,dpr,0,0);
  for(i=i0;i<=i1;i++){p=routeLL(i);a=[Math.min(a[0],p[0]),Math.min(a[1],p[1]),Math.max(a[2],p[0]),Math.max(a[3],p[1])];}
  var K=0.884,z=Math.min(W*0.6/((a[2]-a[0])*K+0.004),H*0.46/(a[3]-a[1]+0.004)),z0=W/(0.32*K),zc=Math.max(z0,H/0.39);z=z<zc?Math.max(z0,z):Math.min(z,zc*5);
  var cx=clamp((a[0]+a[2])/2,83.7+W/2/z/K,84.02-W/2/z/K),cy=H/z>0.39?28.365:clamp((a[1]+a[3])/2-H*0.03/z,28.17+H/2/z,28.56-H/2/z);
  function X(l){return W/2+(l-cx)*K*z;}function Y(l){return H/2-(l-cy)*z;}
  x.fillStyle='#5f7f58';x.fillRect(0,0,W,H);if(reliefImg.complete&&reliefImg.naturalWidth)x.drawImage(reliefImg,X(83.7),Y(28.56),0.32*K*z,0.39*z);
  var v=x.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(12,22,36,.55)');v.addColorStop(0.3,'rgba(12,22,36,0)');v.addColorStop(0.8,'rgba(12,22,36,0)');v.addColorStop(1,'rgba(12,22,36,.5)');x.fillStyle=v;x.fillRect(0,0,W,H);
  var km=lerp(R.km[i0],R.km[i1],t),me=null;x.lineJoin=x.lineCap='round';
  function line(from,to,c,w){x.strokeStyle=c;x.lineWidth=w;x.beginPath();for(var i=from;i<=to;i++){var p=routeLL(i);x.lineTo(X(p[0]),Y(p[1]));}if(to<R.km.length-1&&me&&to<i1)x.lineTo(X(me[0]),Y(me[1]));x.stroke();}
  for(i=i0;i<i1;i++)if(R.km[i+1]>=km){var p0=routeLL(i),p1=routeLL(i+1),u=clamp((km-R.km[i])/Math.max(0.001,R.km[i+1]-R.km[i]),0,1);me=[lerp(p0[0],p1[0],u),lerp(p0[1],p1[1],u),lerp(p0[2],p1[2],u)];break;}
  if(!me)me=routeLL(i1);
  line(0,R.km.length-1,'rgba(30,20,10,.45)',7);line(0,R.km.length-1,'rgba(255,255,255,.85)',3);line(0,i,'rgba(90,45,0,.85)',10);line(0,i,'#ffd23e',6);
  x.font='700 '+(W<500?13:15)+'px system-ui,sans-serif';x.textBaseline='middle';var used=[];
  R.n.slice().sort(function(m,n){return (n[1]===i1||n[1]===i0?1:0)-(m[1]===i1||m[1]===i0?1:0);}).forEach(function(n){var p=routeLL(n[1]),px=X(p[0]),py=Y(p[1]);if(px<8||px>W-8||py<70||py>H-60||used.some(function(q){return Math.abs(q[1]-py)<20&&Math.abs(q[0]-px)<130;}))return;used.push([px,py]);
    x.fillStyle=R.km[n[1]]<=km+0.05?'#ffd23e':'#fff';x.strokeStyle='#3a2410';x.lineWidth=2;x.beginPath();x.arc(px,py,5,0,7);x.fill();x.stroke();
    var tw=x.measureText(n[0]).width,left=px+14+tw>W-6;x.lineWidth=4;x.strokeStyle='rgba(20,28,36,.85)';x.strokeText(n[0],left?px-12-tw:px+12,py);x.fillStyle='#fff';x.fillText(n[0],left?px-12-tw:px+12,py);});
  var sx=X(me[0]),sy=Y(me[1])-Math.abs(Math.sin(t*46))*5;x.fillStyle='#e8502e';x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.moveTo(sx,sy+2);x.bezierCurveTo(sx-20,sy-20,sx-13,sy-38,sx,sy-38);x.bezierCurveTo(sx+13,sy-38,sx+20,sy-20,sx,sy+2);x.fill();x.stroke();
  x.fillStyle='#fff';x.beginPath();x.arc(sx,sy-23,6,0,7);x.fill();
  $('travelAlt').textContent=fmtNum(Math.round(me[2]/10)*10)+' m';$('travelKm').textContent=km.toFixed(0)+' km from Lakeside';
}
var travelling=null;
function travelTo(a,b,title,ch,build){ /* a, b: [lat,lng]; ch: the next stretch; build() makes the next stretch while the card covers the screen */
  var i0=routeNear(a[0],a[1]),i1=Math.max(routeNear(b[0],b[1]),i0+1),el=$('travel'),cv=$('travelMap');
  state.mode='moving';$('travelTitle').textContent=title;el.classList.add('on');drawTravel(cv,i0,i1,0);
  setTimeout(function(){loadMap(mapFor(ch),function(){
    build();state.mode='moving';
    var T=clamp(3+(ROUTE_DATA.km[i1]-ROUTE_DATA.km[i0])*0.05,3.2,5.5)*1000,t0=performance.now();
    travelling={skip:function(){t0=-1e9;}};
    (function step(){var u=clamp((performance.now()-t0)/T,0,1);drawTravel(cv,i0,i1,u*u*(3-2*u));
      if(u<1)requestAnimationFrame(step);else{travelling=null;setTimeout(function(){el.classList.remove('on');state.mode='playing';},t0<0?0:500);}})();
  });},520);
}
function nextStretch(){ /* the mission, stretch by stretch */
  var i=STRETCHES.findIndex(function(q){return q.ch===state.chapter;}),A=STRETCHES[i],B=STRETCHES[i+1],mo=state.mounted;
  if(!B){winGame();return;}
  travelTo(A.out,B.in,i?B.name:'End of chapter 1 · '+B.name,B.ch,function(){if(B.hour!==undefined)setHour(B.hour);var had=state.mission;startScene(B.ch,{mission:true,mounted:mo});['step','photo','flag','momo'].forEach(function(k){state.mission[k]=had[k];});storyGoal();showGoal();saveGame();});
}
var STRETCHES=[
  {ch:5,in:[28.2076,83.9574],out:[28.2176,83.9769],name:'Pokhara'},
  {ch:7,in:[28.2985,83.7679],out:[28.3173,83.7829],name:'Nayapul to Birethanti',hour:9.2},
  {ch:8,in:[28.4016,83.8243],out:[28.4257,83.8195],name:'Jhinu bridge to Chhomrong',hour:15.6},
  {ch:6,in:[28.5247,83.9036],out:[28.5306,83.8780],name:'Machhapuchhre Base Camp',hour:DAWN}];
/* names for lodges and shops on the trail, all made up */
var TRAIL_SIGNS=[['गाउने ढुङ्गा लज','Singing Stones Lodge','#17508a','#ffffff'],['चिया पसल','Tea shop','#2f6b3c','#fff3c9'],['दाल भात','Rice and lentils','#a32a22','#ffe08a'],['Grey Langur Lodge','Rooms · Hot shower','#f0e2c4','#7a2a1a'],
  ['किराना पसल','General store','#e0b23a','#4a2208'],['Tin Roof Lodge','Hot lemon · Pancakes','#0f5c60','#e9fff8'],['Porter Gear','Sticks · Hats · Socks','#c5531c','#fff6e6'],['Grandma’s Kitchen','आमाको भान्सा','#8a1f3d','#ffeef0']];
function signSet(){return isValley()?TRAIL_SIGNS:SIGNS;}

/* ================= FREE ROAM, THEN THE ABC MISSION =================
   player.mission = {on, offer, wait}: part of the player record.
   Free roam comes first. After MISSION.after seconds of play (or when you
   reach the end of town) a picture card asks. Saying yes lights the trail. */
var MISSION={card:false,after:60,again:90,
  title:'Annapurna Base Camp',ask:'Carry a prayer flag to the mountains?',yes:'Go!',no:'Keep exploring'};
function newMission(){return {on:false,offer:false,wait:MISSION.after,step:0,talk:null,momo:false,photo:false,flag:false};}
function missionSim(dt){ /* simulation: when to ask, and when the end of the road is reached */
  var m=state.mission;
  if(!isTown()||m.talk||m.rest||m.end||m.done)return;
  var gate=CITY.nodes[CITY.gate],atEnd=Math.hypot(state.dx-gate.x,state.s-CITY_S0-gate.y)<12;
  navSim();
  if(!m.on){if(!MISSION.card)return;
    m.wait-=dt;
    if(atEnd&&m.wait<MISSION.again-15&&m.wait>0)m.wait=0;
    if(m.wait<=0&&state.grounded){m.offer=true;state.speed=0;state.gallop=false;emitSim('offer',{});}
  }else if(atEnd&&!m.left&&!isAlpine()&&storyStep().who===undefined){m.left=true;emitSim('leaveTown',{});}
}
function answerMission(yes){
  var m=state.mission;if(!m.offer)return;
  m.offer=false;m.on=!!yes;if(!yes){m.wait=MISSION.again;m.asked=true;}
  emitSim(yes?'missionOn':'missionLater',{});
}
/* ================= THE STORY: EDIT THE WORDS HERE =================
   Each line is {id, np: Nepali, en: English}. give: something you are handed.
   look: 'fishtail' turns the camera to the mountain while the line is up.
   The spoken lines are in voices/talk.js, by id. tools/voices.py makes that file;
   a real recording goes in voices/real/<id>.mp3 and wins over the made voice. */
var STORY={
  people:{
    momo:{np:'मोमो दिदी',en:'Momo Didi',
      lines:[{id:'didi1',np:'आउनुस्, आउनुस्! तातो मोमो!',en:'Come, come! Hot momos!'},
        {id:'didi2',np:'खानुस्, हिमाल जान बल चाहिन्छ।',en:'Eat. You need strength for the mountains.',give:'momo'},
        {id:'didi3',np:'पिपलमुनि बस्ने हजुरबालाई देख्नुभयो?',en:'Have you seen the grandfather under the pipal tree?'},
        {id:'didi4',np:'उहाँ हरेक दिन माछापुच्छ्रे हेरेर बस्नुहुन्छ। एकचोटि भेट्नुस् न।',en:'He sits and looks at Fishtail every day. Go and meet him.'}],
      idle:[{id:'didi5',np:'हजुरबा उता पिपलमुनि हुनुहुन्छ।',en:'Grandfather is over there, under the pipal tree.'}]},
    grandpa:{np:'हजुरबा',en:'Grandfather',
      lines:[{id:'baje1',np:'नमस्ते नानी। आऊ, एकछिन बस।',en:'Namaste, child. Come, sit a moment.'},
        {id:'baje2',np:'त्यो माछापुच्छ्रेको पछाडि अन्नपूर्ण बेस क्याम्प छ।',en:'Behind that Fishtail is Annapurna Base Camp.',look:'fishtail'},
        {id:'baje3',np:'साथी र म सँगै जाने भनेका थियौँ। म कहिल्यै जान पाइनँ।',en:'My friend and I said we would go together. I never got to go.',look:'fishtail'},
        {id:'baje4',np:'साथीले यो फोटो खिचेर ल्यायो। तिमी राख।',en:'My friend went, and brought me this photo. You keep it.',give:'photo'},
        {id:'baje5',np:'यही ठाउँ खोज, अनि मेरो यो लुङ्दर त्यहाँ बाँधिदेऊ।',en:'Find this same place, and tie my prayer flag there.',give:'flag'},
        {id:'baje6',np:'बिस्तारै जाऊ। हिमाल कतै भाग्दैन।',en:'Go slowly. The mountain is not running away.'}],
      idle:[{id:'baje7',np:'म यहीँ बसेर हेरिरहन्छु।',en:'I will sit right here and keep watching.'}]},
    host:{np:'घरबेटी आमा',en:'Homestay mother',
      lines:[{id:'ama1',np:'नमस्ते! थाक्नुभयो होला। बस्नुस्, बस्नुस्।',en:'Namaste! You must be tired. Sit, sit.'},
        {id:'ama2',np:'तातो दाल भात खानुस्।',en:'Eat some hot dal bhat.',give:'dal'},
        {id:'ama3',np:'आज यहीँ सुत्नुस्। बिहान हिमाल देखिन्छ।',en:'Sleep here tonight. In the morning you will see the mountains.'}]}
  },
  homes:{ /* made-up names. d: how far along the trail (0 to 1), face: compass heading of the view you wake to */
    nayapul:[{d:0.74,face:18,np:'पहेँलो बत्ती होमस्टे',en:'Yellow Lamp Homestay',near:'Birethanti'}],
    chhomrong:[{d:0.36,face:12,np:'दुई बाख्रा होमस्टे',en:'Two Goats Homestay',near:'Jhinu'},{d:0.9,face:17,np:'न्यानो सिरक होमस्टे',en:'Warm Blanket Homestay',near:'Chhomrong'}],
    sanctuary:[{d:0.05,face:127,np:'पहिलो घाम होमस्टे',en:'First Sun Homestay',near:'Machhapuchhre Base Camp'},{d:0.91,face:322,np:'हिउँको झ्याल होमस्टे',en:'Snow Window Homestay',near:'Annapurna Base Camp'}]},
  steps:[{who:'momo',icon:'🥟',np:'मोमो दिदीलाई भेट्नुहोस्',en:'Momo Didi, at her stall'},
    {who:'grandpa',icon:'🌳',np:'पिपलमुनि हजुरबालाई भेट्नुहोस्',en:'Grandfather, under the pipal tree'},
    {leave:true,icon:'🏔️',np:'नयाँपुलतिर जानुहोस्',en:'The road to the mountains'},
    {trek:true,icon:'🏔️',np:'अन्नपूर्ण बेस क्याम्प जानुहोस्',en:'Annapurna Base Camp'},
    {trek:true,icon:'🖼️',np:'फोटोको ठाउँ खोज्नुहोस्',en:'The place in the old photo'}],
  end:{ /* at base camp */
    match:{np:'फोटोसँग मिलाउनुहोस्',en:'Turn until the view fits the photo'},
    there:{id:'end1',np:'यही ठाउँ हो, हजुरबा।',en:'This is the place, Grandfather.'},
    tie:{np:'लुङ्दर बाँध्नुहोस्',en:'Tie his prayer flag'},
    wind:[{id:'end2',np:'हजुरबा, हामी आइपुग्यौँ।',en:'Grandfather, we made it.'},
      {id:'end3',np:'हावाले तपाईंको प्रार्थना लैजाँदैछ।',en:'The wind is carrying your prayer.'}],
    title:'You did it for Grandfather',sub:'Annapurna Base Camp, 4,130 metres. His flag flies here now, looking at Fishtail.'},
  items:{momo:'Hot momos. Full of strength!',photo:'You have Grandfather’s photo',flag:'You have Grandfather’s prayer flag'}
};
/* ---- simulation: where the story is. mission.step counts the steps, mission.talk is the line you are on ---- */
function inPokhara(){return isTown()&&!isValley()&&!isAlpine();}
function storyStep(){var m=state.mission;return m.on?inPokhara()?STORY.steps[Math.min(m.step||0,2)]:STORY.steps[isAlpine()?4:3]:null;}
function storyPerson(id){for(var i=0;i<villagers.length;i++)if(villagers[i].id===id)return villagers[i];return null;}
/* ---- a place you chose on the map comes first; otherwise the map shows the way to the next part of the story ---- */
function navTo(x,y,name){ /* player record: nav = {x,y,name} */
  setGoal(x,y,3);var n=CITY.nodes[CITY.goal];if(Math.hypot(n.x-x,n.y-y)<90&&dryAt(x,y))CITY.tip=[x,y];state.nav={x:x,y:y,name:name};
}
function navStop(){state.nav=null;storyGoal();}
function navSim(){var n=state.nav;if(!n)return;var t=CITY.tip||[CITY.nodes[CITY.goal].x,CITY.nodes[CITY.goal].y];
  if(Math.hypot(t[0]-state.dx,t[1]-state.s+CITY_S0)<(state.mounted?13:7)){navStop();emitSim('arrive',{name:n.name});}}
function navOn(){return isCity()&&!!(state.nav||state.mission.on&&!state.mission.done);}
function navName(){var s=state.nav?null:storyStep();return state.nav?state.nav.name:s?s.en:'';}
function navTurn(r){ /* the next real bend on the way: {d: metres to it, a: how far it turns} */
  for(var i=1;i<r.length-1&&r[i][2]<1500;i++){var d=r[i][2];if(d<7)continue;var a=along(r,d+9).h-along(r,d-9).h;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)>0.7)return {d:d,a:a};}
  return null;
}
function navTime(l){var v=state.mounted?11:state.veh?10:2.8,m=l/v/60;return m<1?'less than a minute':Math.round(m)+' min';}
function navDist(l){return l<1000?Math.max(10,Math.round(l/10)*10)+' m':(l/1000).toFixed(1)+' km';}
function storyGoal(){ /* the map leads to whoever is next, then out of town */
  state.nav=null;
  if(isAlpine()&&state.mission.on){setGoal(PLACE.x,PLACE.y,3);CITY.tip=[PLACE.x,PLACE.y];missionLook(false);return;}
  if(!inPokhara()){setGoal(CITY_EXIT[0],CITY_EXIT[1],3);missionLook(false);return;}
  var s=storyStep(),v=s&&s.who&&storyPerson(s.who);
  if(v){setGoal(v.dx,v.s-CITY_S0,3);CITY.tip=[v.dx,v.s-CITY_S0];}else setGoal(CITY_EXIT[0],CITY_EXIT[1],0);
  missionLook(false);
}
function talkTarget(){ /* somebody with something to say, close enough to hear */
  if(!isTown()||state.mode!=='playing'||state.mission.talk||state.mission.offer||state.opening>0||Math.abs(state.speed)>7)return null;
  var s=storyStep(),best=null,bd=99;
  ['momo','grandpa','host0','host1'].forEach(function(id){var v=storyPerson(id);if(!v)return;var d=Math.hypot(v.dx-state.dx,v.s-state.s),wanted=s&&s.who===id||!s&&id==='momo'||v.home;
    if(d<(wanted?9:state.mounted||state.veh?0:4)&&d<bd){bd=d;best=v;}});
  return best;
}
function startTalk(v){
  var m=state.mission,s=storyStep();if(!s&&v.id==='momo'){m.on=true;m.step=0;m.asked=true;s=storyStep();}
  var due=!!s&&s.who===v.id||!!v.home;m.talk={who:v.home?'host':v.id,pid:v.id,i:0,due:due};if(v.home)m.dal=false;state.speed=0;state.gallop=false;
  emitSim('talk',{});
}
function talkLine(){var k=state.mission.talk;return k?STORY.people[k.who][k.due?'lines':'idle'][k.i]:null;}
function nextLine(){
  var m=state.mission,k=m.talk;if(!k)return;
  if(++k.i<STORY.people[k.who][k.due?'lines':'idle'].length){emitSim('talk',{});return;}
  m.talk=null;if(k.who==='host'){startRest(+k.pid.slice(4));emitSim('rest',{});return;}
  if(k.due)m.step=(m.step||0)+1;emitSim('talkEnd',{step:m.step,due:k.due});
}
function storySim(){ /* things you are handed; you stand still while somebody talks */
  var l=talkLine();if(!l)return false;
  state.speed=0;if(l.give&&!state.mission[l.give]){state.mission[l.give]=true;if(l.give==='momo'||l.give==='dal'){state.stamina=100;state.exhausted=false;}emitSim('give',{what:l.give});}
  return true;
}
/* ---- on screen ---- */
var PHOTO_URL='maps/photo.jpg',FLAG_SVG='<svg viewBox="0 0 120 64" aria-hidden="true"><path d="M4 8q56 22 112 0" fill="none" stroke="#5a3a26" stroke-width="2.5"/><path d="m8 11 18 6-2 26-18-6z" fill="#3a7bd5"/><path d="m29 18 18 3-1 26-18-3z" fill="#f6f4ee"/><path d="m50 21 19 0 0 26-19 0z" fill="#d64541"/><path d="m73 21 18-3 1 26-18 3z" fill="#3f9e4d"/><path d="m94 17 18-6 2 26-18 6z" fill="#f4c542"/></svg>';
var talkCam=0,voice=null,talkPos=new THREE.Vector3();
var clips={},sayNow=null;
function hushVoice(){if(voice){try{voice.stop();}catch(e){}voice=null;}}
function withClip(id,cb){ /* unpack a spoken line the first time it is needed */
  var all=MAPS.voices,c=clips[id];if(!audioCtx||!all||!all[id])return;if(c){if(c.buf)cb(c.buf);else c.wait.push(cb);return;}
  c=clips[id]={buf:null,wait:[cb]};var t=atob(all[id]),n=t.length,u=new Uint8Array(n);while(n--)u[n]=t.charCodeAt(n);
  audioCtx.decodeAudioData(u.buffer,function(b){c.buf=b;c.wait.forEach(function(f){f(b);});c.wait=[];},function(){});
}
function sayAloud(id){ /* a recording, if there is one; never a live voice service */
  var me=sayNow=id;hushVoice();withClip(id,function(b){if(sayNow===me)voice=playBuf(b,SOUND_MIX.story,1,0);});
}
function showTalk(){
  var k=state.mission.talk,l=talkLine(),P=STORY.people[k.who],n=STORY.people[k.who][k.due?'lines':'idle'].length;
  document.body.classList.add('talking','chat');$('talk').classList.remove('hidden');
  $('talkWho').textContent=P.np+' · '+P.en;$('talkNp').textContent=l.np;$('talkEn').textContent=l.en;
  $('talkDots').innerHTML=Array(n+1).join('<i></i>');for(var i=0;i<=k.i;i++)$('talkDots').children[i].className='on';
  $('talkGive').innerHTML=l.give==='photo'?'<img alt="An old photo of Fishtail seen from base camp" src="'+PHOTO_URL+'">':l.give==='flag'?FLAG_SVG:l.give==='momo'||l.give==='dal'?'<span>'+(l.give==='dal'?'🍛':'🥟')+'</span>':'';
  $('talkGive').className=l.give==='dal'?'momo':l.give||'';sayAloud(l.id);
  var hi=k.who==='grandpa'?0.62:1;tone(300*hi,0.12,'triangle',0.07,350*hi);tone(340*hi,0.14,'triangle',0.06,290*hi,0.13);
}
function hideTalk(){document.body.classList.remove('talking','chat');$('talk').classList.add('hidden');sayNow=null;hushVoice();}
function showGoal(){
  var s=storyStep(),g=$('goal'),m=state.mission,w=isTown()&&wildGoal();g.classList.toggle('wild',!!w);if(w)s={icon:w[2],np:w[0],en:w[1]};g.classList.toggle('bag',!w);g.classList.toggle('hidden',!w&&!(s&&(m.photo||m.flag)));if(!s)return;
  $('goalIcon').textContent=s.icon;$('goalNp').textContent=s.np;$('goalEn').textContent=s.en;
  $('photoBtn').classList.toggle('hidden',!m.photo);$('flagIcon').classList.toggle('hidden',!m.flag);$('flagIcon').innerHTML=FLAG_SVG;
}
function togglePhoto(on){var p=$('photoView');if(on===undefined)on=p.classList.contains('hidden');if(on&&!state.mission.photo)return;if(on)$('photoImg').src=PHOTO_URL;p.classList.toggle('hidden',!on);}
function talkCamera(gy){ /* over your shoulder, at the one who is talking; or away to the mountain */
  var k=state.mission.talk,v=k&&storyPerson(k.pid||k.who);if(!v)return false;
  var l=talkLine(),u=Math.atan2(state.dx-v.dx,state.s-v.s),X=v.g.position.x,Z=v.g.position.z,Y=v.g.position.y,cut=talkCam!==k.who+(l.look||'');
  if(l.look){var a=-0.036;if(cut)talkPos.set(X+1.5,Y+15,Z+4);talkPos.y+=0.004;openCam.d.set(Math.sin(a),0.085,-Math.cos(a));camTarget.copy(talkPos).addScaledVector(openCam.d,24);}
  else{u=v.cam===undefined?u+0.42:v.cam;var r=3.1;v.g.rotation.y=angleLerp(v.g.rotation.y,Math.PI-u-0.25,cut?1:0.1);_desired.set(X+Math.sin(u)*r,Y+1.85,Z-Math.cos(u)*r);if(cut)talkPos.copy(_desired);else talkPos.lerp(_desired,0.05);talkPos.y=Math.max(talkPos.y,groundH(talkPos.x,talkPos.z)+1);camTarget.set(X-Math.cos(u)*0.12,Y+1.42,Z-Math.sin(u)*0.12);}
  avatar.visible=avatar.visible&&!state.mounted;walkerG.visible=false;if(beaconRing)beaconRing.visible=beacon.visible=false;   /* you are the camera now */
  talkCam=k.who+(l.look||'');camera.position.copy(talkPos);camera.lookAt(camTarget);
  var f=l.look?30:46;if(Math.abs(camera.fov-f)>.02){camera.fov=f;camera.updateProjectionMatrix();}
  return true;
}

/* ================= HOMESTAYS AND SAVING =================
   STORY.homes says where they stand. The house itself is a normal house of the
   map (so walls, roof and night windows come for free); buildHomes adds the
   porch, the table, the sign and the mother who runs it. Talk to her: you eat,
   sleep and wake at first light, and the game is saved.
   A save is one small plain record, see saveRecord. */
function homeAt(h,f,r){return [h.x+Math.sin(h.h)*f+Math.cos(h.h)*r,h.y+Math.cos(h.h)*f-Math.sin(h.h)*r];}
function placeHomes(){ /* finds the flattest free spot near the wanted distance; once for each stretch */
  var C=CITY,L=STORY.homes[ZONE.map];if(C.homes)return;C.homes=[];if(!L)return;
  L.forEach(function(H){
    var best=null,d,i;
    for(i=-32;i<=32;i++)[-1,1].forEach(function(sd){d=clamp(H.d*C.mainL+i*6,24,C.mainL-20);
      [10,13].forEach(function(off){var q=mainAt(d,sd*off),h={x:q.dx,y:q.s-CITY_S0,h:q.h+(sd>0?-Math.PI/2:Math.PI/2)},lo=1e9,hi=-1e9,bad=false;
        [-3.2,0,3.2,6.5].forEach(function(f){[-5,0,5].forEach(function(r){var p=homeAt(h,f,r),y=cityY(p[0],p[1]);lo=Math.min(lo,y);hi=Math.max(hi,y);if(!cityFree(p[0],p[1],2)||nearestStreet(p[0],p[1]).d<(f<4?3:0.2)||CITY_DATA.br&&bridgeAt(p[0],p[1]))bad=true;});});
        if(isAlpine()&&Math.hypot(h.x-PLACE.x,h.y-PLACE.y)<60)bad=true;
        if(bad)return;var c=hi-lo+Math.abs(i)*0.02+(off>10?0.3:0);if(!best||c<best.c)best={c:c,h:h};});});
    if(!best)return;var h=best.h,p=[homeAt(h,2.8,4.5),homeAt(h,2.8,-4.5),homeAt(h,-2.8,-4.5),homeAt(h,-2.8,4.5)],a=0,lo=1e9,hi=-1e9;
    p.forEach(function(q,k){var n=p[(k+1)%4],y=cityY(q[0],q[1]);a+=q[0]*n[1]-n[0]*q[1];lo=Math.min(lo,y);if(k<2)hi=Math.max(hi,y);hi=Math.max(hi,y-0.6);});if(a<0)p.reverse();
    var b={p:p,f:2,front:-1,lo:lo-0.6,base:hi+0.3,top:hi+6.2,x:h.x,y:h.y,home:true};C.houses.push(b);addWalls(b,p);
    h.y0=b.base;h.np=H.np;h.en=H.en;h.near=H.near;h.face=H.face*Math.PI/180;C.homes.push(h);});
  C.homes.forEach(function(h){ /* no house in the way of the morning view */
    var f0=h.face;for(var i=0;i<14;i++){h.face=f0+(i%2?1:-1)*Math.ceil(i/2)*0.2;var q=wakeSpot(h),y=cityY(q[0],q[1])+2,ok=[-0.3,0,0.3].every(function(a){return cityRay(q[0],q[1],y,q[0]+Math.sin(h.face+a)*45,q[1]+Math.cos(h.face+a)*45,y+4)>=1;});if(ok)return;}h.face=f0;});
}
function homeLamps(){return CITY.homes.map(function(h){var q=homeAt(h,5.4,0);return [q[0],q[1],h.y0+2.4-cityY(q[0],q[1])];});}
function nearHome(x,y,r){return (CITY.homes||[]).some(function(h){return Math.hypot(h.x-x,h.y-y)<r;});}
function buildHomes(){
  var wood=mat(0x7a4a2a,1),dark=mat(0x5a3620,1),stone=mat(0x9c9484,1,true),roof=mat(isAlpine()?0x3f78b4:0x5f7f9c,1),white=mat(0xf6f0e2,1);
  CITY.homes.forEach(function(h,n){
    var g=new THREE.Group(),i;g.position.set(h.x,h.y0,-(h.y+CITY_S0));g.rotation.y=Math.PI-h.h;        /* +z is the front, +x is the left hand of the house */
    function add(geo,m,x,y,z,sx,sy,sz){var o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(sx)o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
    add(B3,stone,0,-1.55,4.05,9.4,3.0,2.5);add(B3,wood,0,-0.02,4.05,9.5,0.12,2.6);                      /* the porch */
    [-4.5,-1.6,1.6,4.5].forEach(function(x){add(B3,dark,x,1.35,5.15,0.16,2.7,0.16);});add(B3,dark,0,2.72,5.15,9.4,0.16,0.18);
    add(B3,roof,0,3.05,4.15,10,0.09,3.1).rotation.x=0.2;
    [0,1,2].forEach(function(k){add(B3,stone,-2.9,-0.28-k*0.3,5.6+k*0.38,1.7,0.3,0.44);});                /* steps down */
    add(B3,wood,2.6,0.75,4.1,2,0.09,0.9);[[1.8,3.8],[3.4,3.8],[1.8,4.4],[3.4,4.4]].forEach(function(q){add(B3,dark,q[0],0.36,q[1],0.09,0.75,0.09);});
    add(B3,wood,2.6,0.45,3.25,2.1,0.08,0.36);add(B3,dark,2.6,0.2,3.25,1.9,0.45,0.1);
    [2.1,3.1].forEach(function(x){add(new THREE.CylinderGeometry(0.27,0.22,0.05,14),mat(0xc9a24a,0.5),x,0.83,4.1);add(new THREE.SphereGeometry(0.15,10,6),white,x,0.85,4.08,1,0.7,1);add(new THREE.SphereGeometry(0.07,8,6),mat(0xe0a32e),x+0.15,0.87,4.2,1,0.6,1);add(new THREE.SphereGeometry(0.07,8,6),mat(0x4f8a3a),x-0.13,0.87,4.22,1,0.6,1);});
    for(i=0;i<6;i++){var x=[-4.3,-3.95,0.4,0.8,4.35,1.2][i];add(new THREE.CylinderGeometry(0.17,0.12,0.26,9),mat(0xa8552f),x,0.18,4.95);add(new THREE.IcosahedronGeometry(0.2,0),mat(i%2?0xe8871e:0xf0b429),x,0.44,4.95);}
    add(B3,mat(0x4f2f1c,1),-2.9,1.15,2.84,1.15,2.2,0.1);add(B3,mat(0xb23a30),-2.9,1.6,2.92,0.9,0.7,0.02);      /* the door and its curtain */
    var bd=add(B3,[dark,dark,dark,dark,new THREE.MeshLambertMaterial({map:textBoardTexture([h.np,h.en],'#7a2a1a','#fff3d6','#ffd98a')}),dark],1.3,3.62,5.62,5.2,1.25,0.1);bd.rotation.x=-0.06;
    var lamp=add(new THREE.SphereGeometry(0.15,10,8),new THREE.MeshBasicMaterial({color:0xffd27a}),0,2.45,5.15);lamp.castShadow=false;
    for(i=0;i<13;i++){var fl=homeAt(h,5.35,(i-6)*0.72);addFlag(fl[0],h.y0+2.42,-fl[1]-CITY_S0,-h.h,i);}
    addProp(g,h.y+CITY_S0);
    var q=homeAt(h,6.9,-1.2);person({s:q[1]+CITY_S0,dx:q[0]},'w','host'+n);var v=villagers[villagers.length-1];v.home=h;v.g.rotation.y=Math.PI-h.h;
  });
}
/* ---- a night's sleep: rest = {t, home}. Dark until 1.6, asleep until 4.4, then the view until 9.5 ---- */
function startRest(i){state.mission.rest={t:0,home:i};state.speed=0;state.gallop=false;}
function wakeSpot(h){return homeAt(h,8.6+3.4*Math.max(0,Math.cos(h.face-h.h)),1.4);}   /* further out when the house would be behind the camera */
function wakeUp(){
  var m=state.mission,h=CITY.homes[m.rest.home],q=wakeSpot(h),k=[q[0]+Math.sin(h.face-0.75)*4,q[1]+Math.cos(h.face-0.75)*4];if(!cityFree(k[0],k[1],1))k=[q[0]+Math.sin(h.face+0.9)*4,q[1]+Math.cos(h.face+0.9)*4];
  state.dx=q[0];state.s=q[1]+CITY_S0;state.rel=h.face;state.mounted=false;state.wantOff=false;state.hopT=0;state.camYaw=-h.face;
  state.horseSpot={s:k[1]+CITY_S0,dx:k[0],rel:h.face+0.3};state.stamina=100;state.exhausted=false;state.hearts=3;m.woke=true;
  if(!Object.keys(NET.friends).length)setHour(6.35);                                                     /* friends share one sky, so then the clock stays */
  saveGame(h.near);
}
function restSim(dt){
  var r=state.mission.rest;if(!r)return false;var t0=r.t;r.t+=dt;state.speed=0;
  if(t0<1.6&&r.t>=1.6){wakeUp();emitSim('asleep',{});}
  if(r.t>5.6&&(input.forward||input.left||input.right)||r.t>9.5){state.mission.rest=null;emitSim('morning',{});return false;}
  return true;
}
function showRest(){ /* every picture: how dark it is */
  var r=state.mission.rest,e=$('night'),o=r?r.t<1.6?r.t/1.4:1-smooth(4.2,6,r.t):0;e.classList.toggle('hidden',!(o>0));if(o>0)e.style.opacity=Math.min(1,o);
}
function restCamera(){
  var r=state.mission.rest;if(!r||r.t<1.6)return false;
  var h=CITY.homes[r.home],a=h.face,t=r.t-4.2,x=state.dx-Math.sin(a)*(4.6-t*0.12)+Math.cos(a)*1.5,y=state.s-CITY_S0-Math.cos(a)*(4.6-t*0.12)-Math.sin(a)*1.5;
  camera.position.set(x,Math.max(cityY(x,y)+1.5,cityY(state.dx,state.s-CITY_S0)+2.1+t*0.09),-y-CITY_S0);
  camera.lookAt(camera.position.x+Math.sin(a),camera.position.y+0.13,camera.position.z-Math.cos(a));
  if(Math.abs(camera.fov-52)>0.02){camera.fov=52;camera.updateProjectionMatrix();}
  talkCam='rest';return true;
}
/* ---- saving: one record, kept in the browser, and on claude.ai also with your own account ---- */
var SAVE={key:'trekking-in-nepal',rec:null,doc:null};
function saveRecord(place){var m=state.mission,h=state.horseSpot||{s:state.s,dx:state.dx,rel:0},r=function(n){return Math.round((n||0)*100)/100;};
  return {v:1,z:state.chapter,x:r(state.dx),y:r(state.s-CITY_S0),h:r(state.rel),on:state.mounted?1:0,hx:r(h.dx),hy:r(h.s-CITY_S0),t:r(worldClock.hour),
    m:{on:m.on?1:0,step:m.step||0,photo:m.photo?1:0,flag:m.flag?1:0,momo:m.momo?1:0,done:m.done?1:0},place:place||ZONE.title[0],when:Date.now()};}
function goodSave(d){return d&&d.v===1&&[5,6,7,8].indexOf(d.z)>=0&&['x','y','h','hx','hy','t','when'].every(function(k){return typeof d[k]==='number'&&isFinite(d[k]);})&&d.m&&typeof d.m==='object'?d:null;}
function saveGame(place){
  if(!isTown())return;var r=SAVE.rec=saveRecord(place);
  try{localStorage.setItem(SAVE.key,JSON.stringify(r));}catch(e){}
  if(SAVE.doc)SAVE.doc.set(r).catch(function(){});
  showContinue();
}
function findSave(){
  try{SAVE.rec=goodSave(JSON.parse(localStorage.getItem(SAVE.key)));}catch(e){}showContinue();
  if(!window.claude||!window.claude.use)return;
  Promise.all([window.claude.use('db'),window.claude.use('user')]).then(function(a){if(!a[0]||!a[1])return;
    return a[1].id().then(function(id){if(!id)return;var doc=a[0].doc('data/users/'+id+'/save');return doc.get().then(function(q){var d=q.exists?goodSave(q.data()):null;
      SAVE.doc=doc;if(d&&(!SAVE.rec||d.when>SAVE.rec.when)){SAVE.rec=d;showContinue();}});});}).catch(function(){});
}
function showContinue(){var b=$('continueBtn'),r=SAVE.rec;b.classList.toggle('hidden',!r);$('sunsetRideBtn').classList.toggle('ghost',!!r);$('sunsetRideBtn').textContent=r?'New game':'Start';$('sunsetRideBtn').style.order=r?0:-1;if(r)b.textContent='Continue · '+String(r.place).slice(0,40);}
function continueGame(){
  var d=SAVE.rec;if(!d)return;setHour(clamp(d.t,0,24));
  startScene(d.z,{mission:!!d.m.on,mounted:!!d.on,saved:d});
}
function putSave(d){ /* called by startScene when the place is ready */
  var m=state.mission;state.dx=d.x;state.s=d.y+CITY_S0;state.rel=d.h;state.mounted=!!d.on;state.horseSpot={s:d.hy+CITY_S0,dx:d.hx,rel:d.h};
  m.on=!!d.m.on;m.step=clamp(d.m.step|0,0,2);['photo','flag','momo','done'].forEach(function(k){m[k]=!!d.m[k];});if(m.done||m.on)m.asked=true;
  if(!isFinite(cityY(d.x,d.y))||insideHouse(d.x,d.y)){state.dx=firstSpot()[0];state.s=firstSpot()[1]+CITY_S0;}
  storyGoal();missionLook(false);if(m.done&&tieRope)tieRope.grow(1.2);
}

/* ================= THE ENDING =================
   PLACE is where the old photo was taken: hold it up, turn until it fits,
   then tie the flag. mission.end = {phase, t, h}: h is how far you still have to turn.
   phases: match, there, tie, tying, wind. */
var PLACE={x:120,y:40,up:2,head:119*Math.PI/180,pitch:6*Math.PI/180,fov:44};
function atPlace(){var m=state.mission;return isAlpine()&&m.on&&!m.end&&state.mode==='playing'&&Math.abs(state.speed)<9&&Math.hypot(state.dx-PLACE.x,state.s-CITY_S0-PLACE.y)<17;}
function placeSpot(f,r){return [PLACE.x+Math.sin(PLACE.head)*f+Math.cos(PLACE.head)*r,PLACE.y+Math.cos(PLACE.head)*f-Math.sin(PLACE.head)*r];}
function startMatch(){
  var m=state.mission,off=angleDiff(state.rel,PLACE.head),q=placeSpot(-6,4);m.photo=m.flag=true;
  if(state.mounted||horseGap()<30)state.horseSpot={s:q[1]+CITY_S0,dx:q[0],rel:PLACE.head};
  state.mounted=false;state.wantOff=false;state.hopT=0;state.speed=0;state.gallop=false;state.s=PLACE.y+CITY_S0;state.dx=PLACE.x;state.rel=PLACE.head;
  m.end={phase:'match',t:0,h:(off<0?-1:1)*clamp(Math.abs(off),0.6,1.5),near:0};
  if(!Object.keys(NET.friends).length&&(worldClock.hour<6.2||worldClock.hour>17.6))setHour(6.6);   /* nobody can match a photo in the dark: you wait for first light */
  emitSim('ending',{phase:'match'});
}
function angleDiff(a,b){var d=(a-b)%(Math.PI*2);return d>Math.PI?d-Math.PI*2:d<-Math.PI?d+Math.PI*2:d;}
function turnPhoto(rad){var e=state.mission.end;if(e&&e.phase==='match')e.h=clamp(e.h+rad,-1.7,1.7);}
function tieFlag(){var e=state.mission.end;if(!e||e.phase!=='tie')return;endPhase('tying');}
function endPhase(ph){var e=state.mission.end;e.phase=ph;e.t=0;if(ph==='tie'){var q=placeSpot(3.7,0);state.dx=q[0];state.s=q[1]+CITY_S0;}emitSim('ending',{phase:ph});}
function endingSim(dt){
  var m=state.mission,e=m.end;if(!e)return false;
  e.t+=dt;state.speed=0;
  if(e.phase==='match'){
    turnPhoto(steer()*0.75*dt);if(e.t>14)e.h*=1-Math.min(1,dt*0.5);       /* a little help after a while */
    if(Math.abs(e.h)<0.09){e.near+=dt;e.h*=1-Math.min(1,dt*4);if(e.near>0.45)endPhase('there');}else e.near=0;
  }else if(e.phase==='there'&&e.t>6)endPhase('tie');
  else if(e.phase==='tying'&&e.t>2.8)endPhase('wind');
  else if(e.phase==='wind'&&e.t>15){m.end=null;m.on=false;m.done=true;m.asked=true;saveGame('Annapurna Base Camp');emitSim('win',{});}
  return true;
}
/* ---- on screen ---- */
var gust={value:0},tieRope=null,endFov=0;
function buildPlace(){ /* two poles on stone heaps, one on each side of the view in the photo */
  tieRope=new THREE.Group();var i,wood=mat(0x6d5a48,1);
  var A=placeSpot(5.4,-4.7),B=placeSpot(5.4,4.7),ya=cityY(A[0],A[1]),yb=cityY(B[0],B[1]),top=Math.max(ya,yb)+3.7;
  [[A,ya],[B,yb]].forEach(function(q){var h=top-q[1]+0.2,po=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.09,h,7),wood);po.position.set(q[0][0],q[1]+h/2,-q[0][1]-CITY_S0);po.castShadow=true;world.add(po);
    for(i=0;i<8;i++){var b=i/8*6.283,k=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.3,0.52),0),mat([0x8d857d,0x7b736e,0xa1978c][i%3],1,true));k.position.set(q[0][0]+Math.cos(b)*0.5,q[1]+0.2,-q[0][1]-CITY_S0+Math.sin(b)*0.5);k.castShadow=true;world.add(k);}
    colliders.push({s:q[0][1]+CITY_S0,dx:q[0][0],r:0.6});});
  /* the rope and its flags grow from the left pole to the right one */
  var n=13,L=Math.hypot(B[0]-A[0],B[1]-A[1]),ry=Math.atan2(B[1]-A[1],B[0]-A[0]),pts=[];
  function at(t){return new THREE.Vector3(lerp(A[0],B[0],t),top-Math.sin(t*Math.PI)*0.75,-lerp(A[1],B[1],t)-CITY_S0);}
  for(i=0;i<=26;i++)pts.push(at(i/26));
  var line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x4a4038})),fl=new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62,0.66,3,3),flagMaterial(),n),d=new THREE.Object3D(),c=new THREE.Color();
  fl.frustumCulled=false;for(i=0;i<n;i++)fl.setColorAt(i,c.setHex(FLAG_COLORS[i%5]));
  tieRope.add(line,fl);world.add(tieRope);
  tieRope.grow=function(u){line.geometry.setDrawRange(0,Math.max(0,Math.ceil(u*27)));for(var i=0;i<n;i++){var t=(i+0.5)/n,k=clamp((u-t)*n*0.6,0.001,1),q=at(t);d.position.copy(q);d.position.y-=0.34*k;d.rotation.set(0,ry,0);d.scale.set(k,k,k);d.updateMatrix();fl.setMatrixAt(i,d.matrix);}fl.instanceMatrix.needsUpdate=true;tieRope.visible=u>0;};
  tieRope.grow(0);
}
function endLine(l){$('endNp').textContent=l?l.np:'';$('endEn').textContent=l?l.en:'';$('endSay').classList.toggle('hidden',!l);if(l&&l.id)sayAloud(l.id);}
function showEnding(ph){
  var E=STORY.end;document.body.classList.toggle('talking',!!ph);document.body.classList.toggle('chat',!!ph);$('ending').classList.toggle('hidden',!ph);
  if(!ph){endLine(null);if(state.mission.done){missionLook(false);setMountUI();}return;}
  $('endAct').classList.toggle('hidden',ph!=='tie');$('endTurn').classList.toggle('hidden',ph!=='match');$('oldPhoto').classList.toggle('hidden',ph!=='match'&&ph!=='there');
  endLine(ph==='match'?E.match:ph==='there'?E.there:ph==='tie'?E.tie:ph==='wind'?E.wind[0]:null);
  if(ph==='match')$('oldPhoto').src=PHOTO_URL;
  if(ph==='there'){sfxBell();thump(0.2);}
  if(ph==='wind'){[523,659,784,1047].forEach(function(f,i){tone(f,2.4,'sine',0.07,null,i*0.22);});if(snd)playBuf(snd.temple,0.4,1,0,0.6);}
}
function endingCamera(dt){
  var e=state.mission.end;if(!e){gust.value=Math.max(gust.value-dt*0.1,state.mission.done?0.35:0);return false;}
  var ph=e.phase,W=window.innerWidth,H=window.innerHeight,ih=Math.min(H*0.62,W*0.94/1.5),k=ih/480,Y=cityY(PLACE.x,PLACE.y),fit=2*Math.atan(Math.tan(PLACE.fov*Math.PI/360)*H/ih)*180/Math.PI,f=62,h=PLACE.head,q,look=PLACE.pitch,y,first=ph==='match'||ph==='there',wide=Math.min(1.35,Math.max(1,1.35*H/W));
  avatar.visible=avatar.visible&&!first;walkerG.visible=!first;if(beaconRing)beaconRing.visible=beacon.visible=false;if(trail)trail.visible=false;
  if(first){var a=ph==='there'?smooth(2.2,5.4,e.t):0;q=[PLACE.x,PLACE.y];y=Y+PLACE.up;h+=ph==='match'?e.h:0;f=lerp(fit,62,a);
    var im=$('oldPhoto');im.style.width=780*k+'px';im.style.left=W/2-390*k+'px';im.style.top=H*0.45-270*k+'px';im.style.opacity=ph==='match'?0.6+0.25*smooth(0.3,0.03,Math.abs(e.h)):(1-smooth(1.4,4.4,e.t));
  }else{var u=ph==='wind'?smooth(0,11,e.t):0;q=placeSpot(lerp(-0.6,1.1,u),lerp(1.5,0,u)*(W<H?0.6:1));y=Y+lerp(2.3,1.75,u);look=lerp(0.03,0.15,u);f=62*wide;walkerG.visible=u<0.55;
    tieRope.grow(ph==='tie'?0:ph==='tying'?e.t/2.5:1.2);if(ph==='wind'){gust.value=0.25+1.5*smooth(0.3,3,e.t)*(0.75+0.25*Math.sin(e.t*1.7));if(e.t>7&&$('endEn').textContent!==STORY.end.wind[1].en)endLine(STORY.end.wind[1]);if(Math.random()<dt*22){var w=placeSpot(rand(0,9),rand(-9,3));spawnParticles(w[0],cityY(w[0],w[1])+rand(1,4),-w[1]-CITY_S0,1,0xffffff,3.5,0.6,2.4,-0.2);}}}
  _desired.set(q[0],Math.max(y,cityY(q[0],q[1])+1.2),-q[1]-CITY_S0);
  if(ph==='match'||ph==='there'||e.t<0.05&&ph==='tie')camera.position.copy(_desired);else camera.position.lerp(_desired,Math.min(1,dt*2.4));
  if(first)look-=Math.atan(0.1*Math.tan(f*Math.PI/360));   /* the photo is held a little above the middle */
  camera.lookAt(camera.position.x+Math.sin(h)*Math.cos(look),camera.position.y+Math.sin(look),camera.position.z-Math.cos(h)*Math.cos(look));
  if(Math.abs(camera.fov-f)>0.02){camera.fov=f;camera.updateProjectionMatrix();}
  talkCam='end';return true;
}

/* ---- the glowing trail: one ribbon on the road, arrows flowing the right way ---- */
var trail=null,trailU={uT:uTime,ps:{value:0},on:{value:0}};
function buildGlowTrail(){
  var pos=[],uv=[],idx=[],p={},step=2.5,rows=isCity()?96:Math.ceil(PATH.L/step)+1,r;
  for(r=0;r<rows;r++){
    var s=Math.min(r*step,PATH.L);
    [-1.6,1.6].forEach(function(dx,c){posAt(s,dx,p);pos.push(p.x,baseY(s)+0.17,p.z);uv.push(c,s);});
    if(r<rows-1){var a=r*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  trail=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:trailU,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float uT;uniform float ps;uniform float on;varying vec2 u;void main(){'
      +'float x=abs(u.x-.5)*2.;float d=u.y-ps;float f=fract((u.y+x*1.5)/4.6-uT*.95);'
      +'float ar=smoothstep(.0,.06,f)*(1.-smoothstep(.40,.48,f))*(1.-smoothstep(.80,.9,x));'
      +'float base=(1.-x*x)*.34;float edge=smoothstep(1.,.86,x)*smoothstep(.76,.9,x)*.6;'
      +'float vis=smoothstep(-3.,3.,d)*(1.-smoothstep(85.,150.,d));'
      +'vec3 c=mix(vec3(1.,.70,.10),vec3(1.,.96,.62),ar);gl_FragColor=vec4(c,clamp(base+edge+ar*.95,0.,1.)*vis*on);}'}));
  trail.frustumCulled=false;trail.renderOrder=14;trail.visible=false;world.add(trail);
}
/* ---- on screen ---- */
function showOffer(){$('offer').classList.remove('hidden');document.body.classList.add('talking');sfxBell();}
function hideOffer(){$('offer').classList.add('hidden');document.body.classList.remove('talking');}
function missionLook(intro){
  var on=state.mission.on&&isSunset();
  document.body.classList.toggle('mission',on);
  document.body.classList.toggle('roam',isTown()&&!on);
  document.body.classList.toggle('asked',!!state.mission.asked&&!state.mission.done);
  if(trail)trail.visible=on&&!isTown();showGoal();
  if(isSunset()){beacon.visible=beaconRing.visible=on&&!isTown();
    var p=posAt(PATH.L-3,0,{}),ge=isCity()&&(CITY.tip?{x:CITY.tip[0],y:CITY.tip[1]}:CITY.nodes[CITY.goal]);beacon.scale.set(1,1,1);beaconRing.scale.set(1,1,1);if(CITY&&isCity()&&CITY.tip){beacon.scale.set(0.3,1,0.3);beaconRing.scale.set(0.36,0.36,1);}if(ge){beacon.position.set(ge.x,cityY(ge.x,ge.y)+42,-ge.y-CITY_S0);beaconRing.position.set(ge.x,cityY(ge.x,ge.y)+0.5,-ge.y-CITY_S0);}
    else beacon.position.set(p.x,groundY(PATH.L-3,0)+42,p.z);if(!ge)beaconRing.position.set(p.x,groundY(PATH.L-3,0)+0.4,p.z);}
  $('minimap').classList.remove('intro');
  if(on&&intro&&!isTown()){mapIntroT=performance.now()+2150;void $('minimap').offsetWidth;$('minimap').classList.add('intro');}
  if(on)buildMinimapBase();
}
var arrowAng=0,arrowEl=null;
function missionFrame(dt){
  $('goArrow').style.visibility=state.mode==='playing'?'':'hidden';
  if(!isSunset())return;
  if(input.forward)$('btnForward').classList.remove('pulse');
  if(isTown())return;                                   /* the way is on the map, not painted in the world */
  if(state.mission.on)beacon.material.opacity=0.3+Math.sin(uTime.value*2.6)*0.07;
  if(state.guide&&(state.mission.on||state.mission.asked||cityY(state.dx,state.s-CITY_S0)<14)){state.guide=false;missionLook(false);}
  var down=state.guide&&state.mode==='playing'&&!(state.opening>0),on=(state.mission.on||down)&&state.mode==='playing';   /* down: the glow leads you off the hill before there is a mission */
  if(down&&trail)trail.visible=true;
  if(!isCity())trailU.ps.value=state.s;trailU.on.value=lerp(trailU.on.value,on?1:0,Math.min(1,dt*2.5));
  if(!on)return;
  var ahead=isCity()?cityTrail(dt):null;if(down)return;
  /* the arrow points from you to the road 28 m ahead on the trail */
  var a=posAt(state.s,state.dx,{}),b=ahead?{x:ahead.x,z:-ahead.y-CITY_S0}:posAt(Math.min(state.s+28,PATH.L),0,{});
  camera.getWorldDirection(_sc);
  var want=Math.atan2(b.x-a.x,-(b.z-a.z))-Math.atan2(_sc.x,-_sc.z);
  arrowAng=angleLerp(arrowAng,want,Math.min(1,dt*8));
  arrowEl=arrowEl||$('goArrowSvg');
  arrowEl.style.transform='rotate('+arrowAng.toFixed(3)+'rad)';
}
function fadeTo(fn){
  var f=$('fade');f.classList.add('on');state.mode='moving';
  setTimeout(function(){fn();f.classList.remove('on');},480);
}

/* ---------- world building (chunked for culling) ---------- */
var world=null,chunks=[],colliders=[],obstacles=[],collectibles=[];
var flutterFlags=[],prayerWheels=[],villagers=[],wanderingYaks=[],clouds=[];
var riverMat=null,beacon=null,beaconRing=null;
var CHUNK=230;
function addProp(obj,s){
  if(isCity())return cityChunk(obj,s);
  var ci=clamp(Math.floor(s/CHUNK),0,chunks.length-1);
  chunks[ci].add(obj);return obj;
}
function disposeWorld(){
  if(!world)return;
  world.traverse(function(o){
    if(o.geometry)o.geometry.dispose();
    if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){
      if(m.map)m.map.dispose();if(m.emissiveMap)m.emissiveMap.dispose();m.dispose();});}
  });
  scene.remove(world);world=null;
}
function buildWorld(chIdx){
  disposeWorld();
  rng=mulberry32(20261227+chIdx*7919);
  var ch=CHAPTERS[chIdx];
  PATH=buildPath(ch);
  applyTheme(ch);
  mistSprites=[];smokeSrc=null;flagDefs=[];rangeMesh=null;plantSegs=[];LODS=[];
  world=new THREE.Group();scene.add(world);
  chunks=[];colliders=[];obstacles=[];collectibles=[];
  flutterFlags=[];prayerWheels=[];villagers=[];wanderingYaks=[];clouds=[];
  if(ch.city)loadCity();cityRoute=null;
  var nChunks=ch.city?0:Math.ceil((PATH.L+160)/CHUNK)+1;
  for(var i=0;i<nChunks;i++){var g=new THREE.Group();g.userData.s=i*CHUNK;world.add(g);chunks.push(g);}
  buildTerrain(ch);buildTrail(ch);
  if(ch.theme==='abc'||ch.theme==='ebc'||ch.theme==='sunset')buildRiver(ch);
  buildPeaks(ch);buildClouds(ch);
  buildVegetation(ch);
  if(ch.theme==='city')buildCity(ch);
  buildStops(ch);
  buildBillboards(ch);
  buildObstacles(ch);
  buildCollectibles(ch);
  if(ch.theme==='sunset'&&!ch.town)buildSunsetPlants();
  buildFlags();
  bakeStatic();
  /* objective beacon */
  beacon=new THREE.Mesh(new THREE.CylinderGeometry(2.6,3.6,90,14,1,true),
    new THREE.MeshBasicMaterial({color:0xffd98a,transparent:true,opacity:0.15,side:THREE.DoubleSide,depthWrite:false}));
  world.add(beacon);
  beaconRing=new THREE.Mesh(new THREE.TorusGeometry(3.4,0.14,8,32),
    new THREE.MeshBasicMaterial({color:0xf4c542,transparent:true,opacity:0.9}));
  beaconRing.rotation.x=Math.PI/2;world.add(beaconRing);
  trail=null;if(ch.theme==='sunset')buildGlowTrail();
  if(ch.theme==='sunset')beacon.visible=beaconRing.visible=false; /* no gamey pillar at golden hour */
  lifeStart();
  if(ch.theme==='sunset')prepareDay();
  if(ch.city&&tiled()){var fs=firstSpot();state.dx=fs[0];state.s=fs[1]+CITY_S0;settleTiles(330,TILE.ground);}
  cullChunks(0);
}
function cullChunks(playerS){
  if(isCity()){cullCity();return;}
  cullPlants(playerS);
  for(var i=0;i<chunks.length;i++)
    chunks[i].visible=Math.abs(chunks[i].userData.s+CHUNK/2-playerS)<520;
}
function buildTerrain(ch){
  if(ch.theme==='sunset'){if(ch.town)buildCityGround();else buildSunsetTerrain();return;}
  var cols=[-125,-88,-62,-44,-31,-22,-15,-9,-5,-2.5,0,2.5,5,9,15,22,31,44,62,88,125];
  var step=7,sMin=-80,sMax=PATH.L+110;
  var rows=Math.floor((sMax-sMin)/step)+1;
  var pos=[],col=[],idx=[],tmp=new THREE.Color(),p={};
  var cGreen=new THREE.Color(0x527a45),cMeadow=new THREE.Color(0x6f9a4e),
      cDry=new THREE.Color(0xa8895a),cRock=new THREE.Color(0x6e7278),
      cSnow=new THREE.Color(0xeef4f8),cUrban=new THREE.Color(0x7d8474);
  for(var r=0;r<rows;r++){
    var s=sMin+r*step,prog=clamp(s/PATH.L,0,1);
    for(var c=0;c<cols.length;c++){
      var dx=cols[c];
      posAt(clamp(s,0,PATH.L),dx,p);
      /* extrapolate beyond ends along tangent */
      var extra=s<0?s:(s>PATH.L?s-PATH.L:0);
      var x=p.x+p.tx*extra,z=p.z+p.tz*extra;
      var y=groundY(clamp(s,0,PATH.L),dx);
      pos.push(x,y,z);
      var above=y-baseY(clamp(s,0,PATH.L));
      if(ch.theme==='sunset'){
        tmp.copy(cGreen).lerp(cMeadow,0.5+0.5*Math.sin(x*0.3+z*0.2));
        tmp.lerp(new THREE.Color(0xc9a24e),0.22); /* golden-hour grass */
        if(dx>8){ /* rice terraces stepping up the right hillside */
          var band=0.5+0.5*Math.sin(y*1.35);
          tmp.lerp(new THREE.Color(band>0.5?0xa8944c:0x55703c),0.5);
        }
        if(dx<-20)tmp.lerp(new THREE.Color(0x4a6b4f),0.5); /* far bank in shade */
        tmp.lerp(cRock,smooth(16,38,above)*0.7);
      }else if(ch.theme==='city'){
        tmp.copy(cUrban).lerp(cGreen,0.35+0.3*Math.sin(x*0.2+z*0.17));
        tmp.lerp(cMeadow,smooth(18,60,Math.abs(dx))*0.7);
      }else if(ch.theme==='flight'){
        tmp.copy(cGreen).lerp(cMeadow,0.5+0.5*Math.sin(x*0.3+z*0.2));
        tmp.lerp(cDry,smooth(0.55,0.95,prog)*0.55);
        tmp.lerp(cRock,smooth(10,30,above));
        tmp.lerp(cSnow,clamp(smooth(34,60,above),0,1));
      }else{
        tmp.copy(cGreen).lerp(cMeadow,0.5+0.5*Math.sin(x*0.3+z*0.2));
        tmp.lerp(cDry,smooth(0.3,0.68,prog));
        tmp.lerp(cRock,smooth(6,22,above)+smooth(0.62,0.88,prog)*0.45);
        var snowLine=ch.theme==='ebc'?0.42:0.68;
        tmp.lerp(cSnow,clamp(smooth(snowLine,1,prog)*0.85+smooth(28,55,above),0,1));
      }
      var v=0.94+rng()*0.12;
      col.push(tmp.r*v,tmp.g*v,tmp.b*v);
    }
  }
  for(var r2=0;r2<rows-1;r2++)for(var c2=0;c2<cols.length-1;c2++){
    var a=r2*cols.length+c2,b=a+1,d=a+cols.length,e=d+1;
    idx.push(a,b,d,b,e,d);
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(idx);g.computeVertexNormals();
  var m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}));
  m.receiveShadow=true;world.add(m);
}
function buildTrail(ch){
  if(ch.theme==='sunset'){if(ch.town)buildCityRoads();else buildSunsetRoad();return;}
  var city=ch.theme==='city',flight=ch.theme==='flight',sunset=ch.theme==='sunset';
  var road=city||sunset;
  var half=city?5.2:(flight?7:(sunset?4.6:3.8));
  var offs=road?[-half-0.9,-half,-half+0.42,-0.62,-0.34,0,0.34,0.62,half-0.42,half,half+0.9]
    :(flight?[-half,-half*0.55,-0.4,0,0.4,half*0.55,half]:[-half,-half*0.5,0,half*0.5,half]),step=road?2.5:5;
  var sMin=flight?-70:-40,sMax=PATH.L+(flight?70:50);
  var rows=Math.floor((sMax-sMin)/step)+1;
  var pos=[],col=[],idx=[],tmp=new THREE.Color(),p={};
  var cA=new THREE.Color(sunset?0x26282c:(city||flight?0x3c4147:0xb59a72)),
      cB=new THREE.Color(sunset?0x1e2023:(city||flight?0x34383e:0x9c8461)),
      cSnow=new THREE.Color(0xdfe8ee),
      cShoulder=new THREE.Color(sunset?0x6e6252:0x8a8d84),
      cEdge=new THREE.Color(0xf2f2f2),cDash=new THREE.Color(sunset?0xf4c542:0xf2ead2);
  for(var r=0;r<rows;r++){
    var s=sMin+r*step,sc=clamp(s,0,PATH.L),prog=clamp(s/PATH.L,0,1);
    for(var c=0;c<offs.length;c++){
      posAt(sc,offs[c],p);
      var extra=s<0?s:(s>PATH.L?s-PATH.L:0);
      pos.push(p.x+p.tx*extra,baseY(sc)+0.05-Math.abs(offs[c])*0.01,p.z+p.tz*extra);
      tmp.copy(cA).lerp(cB,rng());
      if(!city&&!flight&&!sunset)tmp.lerp(cSnow,smooth(ch.theme==='ebc'?0.55:0.8,1,prog)*0.75);
      if(road){
        if(c===0||c===offs.length-1)tmp.copy(cShoulder);          /* gravel shoulder */
        else if(c===1||c===offs.length-2)tmp.copy(cEdge);         /* painted edge line */
        else if(c>=4&&c<=6&&Math.floor(r/3)%2===0)tmp.copy(cDash);/* centre dashes, narrow columns so colour does not bleed across the asphalt */
      }
      if(flight&&c===3&&Math.floor(r/2)%2===0)tmp.setHex(0xf2ead2);
      if(!road&&(c===0||c===offs.length-1))tmp.multiplyScalar(0.85);
      col.push(tmp.r,tmp.g,tmp.b);
    }
  }
  for(var r2=0;r2<rows-1;r2++)for(var c2=0;c2<offs.length-1;c2++){
    var a=r2*offs.length+c2,b=a+1,d=a+offs.length,e=d+1;idx.push(a,b,d,b,e,d);
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(idx);g.computeVertexNormals();
  var m=new THREE.Mesh(g,sunset?new THREE.MeshLambertMaterial({vertexColors:true})
    :new THREE.MeshStandardMaterial({vertexColors:true,roughness:road?0.72:1}));
  m.receiveShadow=true;world.add(m);
  if(flight){ /* runway thresholds */
    [0,PATH.L].forEach(function(rs){
      for(var i=0;i<5;i++){
        posAt(rs,(i-2)*2.4,p);
        var stripe=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.06,7),mat(0xf6f1e2,0.8));
        stripe.position.set(p.x,baseY(rs)+0.1,p.z);
        stripe.rotation.y=Math.atan2(-p.tx,-p.tz);
        world.add(stripe);
      }
    });
  }
}
function buildRiver(ch){
  if(ch.theme==='sunset'){if(ch.town)buildFewa();else buildSunsetRiver();return;}
  riverMat=ch.theme==='sunset'
    ?new THREE.MeshStandardMaterial({color:0xc97a52,roughness:0.14,metalness:0.35,transparent:true,opacity:0.92})
    :new THREE.MeshStandardMaterial({color:0x3f8fb5,roughness:0.25,metalness:0.1,transparent:true,opacity:0.88});
  var step=7,rows=Math.floor((PATH.L+40)/step)+1,pos=[],idx=[],p={};
  for(var r=0;r<rows;r++){
    var s=-20+r*step,sc=clamp(s,0,PATH.L);
    var w=lerp(4.6,2.2,clamp(s/PATH.L,0,1));
    posAt(sc,-13-w,p);pos.push(p.x,baseY(sc)-4.9,p.z);
    posAt(sc,-13+w,p);pos.push(p.x,baseY(sc)-4.9,p.z);
  }
  for(var r2=0;r2<rows-1;r2++){var a=r2*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setIndex(idx);g.computeVertexNormals();
  world.add(new THREE.Mesh(g,riverMat));
}
function buildPeaks(ch){
  if(ch.theme==='sunset'){rangeMesh=null;if(!ch.alpine&&!ch.valley)buildRange();return;}   /* in the Sanctuary the peaks are part of the ground */
  var sunset=ch.theme==='sunset';
  var rockM=mat(sunset?0x6a6f8c:0x4e6276,1,true),snowM=mat(sunset?0xfff1e0:0xf4f8fb,0.9,true),p={};
  if(sunset){
    for(var i2=0;i2<16;i2++){
      var s2=rand(-80,PATH.L+160),side2=i2%3===0?1:-1,dist2=rand(290,440);
      posAt(clamp(s2,0,PATH.L),side2*dist2,p);
      var h2=rand(85,165),r2=rand(65,115);
      var cone2=new THREE.Mesh(new THREE.ConeGeometry(r2,h2,6),rockM);
      cone2.position.set(p.x,baseY(clamp(s2,0,PATH.L))+h2/2-30,p.z);
      cone2.rotation.y=rng()*Math.PI;world.add(cone2);
      var cap2=new THREE.Mesh(new THREE.ConeGeometry(r2*0.46,h2*0.46,6),snowM);
      cap2.position.set(p.x,cone2.position.y+h2/2-h2*0.23+0.6,p.z);
      cap2.rotation.y=cone2.rotation.y;world.add(cap2);
    }
    /* the great Annapurna wall ahead, catching the last light */
    posAt(PATH.L,0,p);
    [[-150,430,190,150],[10,470,235,175],[165,425,175,140]].forEach(function(pk){
      var bx=p.x+p.tx*pk[1]+(-p.tz)*pk[0],bz=p.z+p.tz*pk[1]+(p.tx)*pk[0];
      var big=new THREE.Mesh(new THREE.ConeGeometry(pk[3],pk[2],5),rockM);
      big.position.set(bx,baseY(PATH.L)+pk[2]/2-34,bz);big.rotation.y=rng()*3;world.add(big);
      var bigCap=new THREE.Mesh(new THREE.ConeGeometry(pk[3]*0.48,pk[2]*0.48,5),snowM);
      bigCap.position.set(bx,big.position.y+pk[2]/2-pk[2]*0.24+0.6,bz);
      bigCap.rotation.y=big.rotation.y;world.add(bigCap);
    });
    return;
  }
  var n=ch.theme==='city'?14:26;
  for(var i=0;i<n;i++){
    var s=rand(-60,PATH.L+120),side=i%2?1:-1;
    if(ch.theme==='city')side=-1; /* Himalaya to the north of the valley */
    var dist=rand(250,390);
    posAt(clamp(s,0,PATH.L),side*dist,p);
    var h=ch.theme==='city'?rand(55,95):rand(75,140),r=rand(50,92);
    var cone=new THREE.Mesh(new THREE.ConeGeometry(r,h,6),rockM);
    cone.position.set(p.x,baseY(clamp(s,0,PATH.L))+h/2-26,p.z);
    cone.rotation.y=rng()*Math.PI;world.add(cone);
    var capH=h*0.44;
    var cap=new THREE.Mesh(new THREE.ConeGeometry(r*0.45,capH,6),snowM);
    cap.position.set(p.x,cone.position.y+h/2-capH/2+0.6,p.z);
    cap.rotation.y=cone.rotation.y;world.add(cap);
  }
  if(ch.theme==='abc'||ch.theme==='ebc'){
    /* the great peak at the end of the trail */
    posAt(PATH.L,0,p);
    var big=new THREE.Mesh(new THREE.ConeGeometry(165,320,5),mat(0x66788c,1,true));
    big.position.set(p.x+p.tx*330,baseY(PATH.L)+118,p.z+p.tz*330);
    big.rotation.y=0.5;world.add(big);
    var bigCap=new THREE.Mesh(new THREE.ConeGeometry(80,165,5),snowM);
    bigCap.position.set(big.position.x,big.position.y+82,big.position.z);
    bigCap.rotation.y=0.5;world.add(bigCap);
    if(ch.theme==='abc'){ /* Machhapuchhre fishtail */
      var ms=PATH.L*0.62;posAt(ms,190,p);
      [-26,26].forEach(function(off){
        var ft=new THREE.Mesh(new THREE.ConeGeometry(58,190,5),mat(0x5d7186,1,true));
        ft.position.set(p.x+off,baseY(ms)+62,p.z);
        world.add(ft);
        var fc=new THREE.Mesh(new THREE.ConeGeometry(27,88,5),snowM);
        fc.position.set(p.x+off,baseY(ms)+112,p.z);world.add(fc);
      });
    }
  }
}
function buildClouds(ch){
  if(ch.theme==='sunset')return; /* painted in the sky */
  var cm=new THREE.MeshStandardMaterial({color:ch.theme==='sunset'?0xffd9c0:0xffffff,roughness:1,transparent:true,opacity:ch.theme==='sunset'?0.85:0.92,flatShading:true});
  var n=ch.theme==='flight'?30:20,p={};
  for(var i=0;i<n;i++){
    var g=new THREE.Group(),nb=3+Math.floor(rng()*3);
    for(var j=0;j<nb;j++){
      var b=new THREE.Mesh(new THREE.SphereGeometry(rand(4,9),7,6),cm);
      b.position.set(j*rand(4,7)-nb*3,rand(-1,1.4),rand(-2.5,2.5));
      b.scale.y=0.45;g.add(b);
    }
    var s=rand(-40,PATH.L+60);
    posAt(clamp(s,0,PATH.L),rand(-140,140),p);
    g.position.set(p.x,baseY(clamp(s,0,PATH.L))+rand(ch.theme==='flight'?26:48,ch.theme==='flight'?52:88),p.z);
    g.userData.s=s;
    world.add(g);clouds.push(g);
  }
}
function scatterSD(count,sMin,sMax,dxMin,dxMax,avoidRiver){
  var out=[];
  for(var i=0;i<count;i++){
    var s=rand(sMin,sMax),side=rng()<0.5?-1:1,dx=side*rand(dxMin,dxMax);
    if(avoidRiver&&dx<0&&dx>-22)dx=-rand(23,dxMax);
    out.push({s:s,dx:dx});
  }
  return out;
}
function buildVegetation(ch){
  if(ch.theme==='sunset')return; /* planted after the houses, see buildSunsetPlants */
  var dummy=new THREE.Object3D(),c=new THREE.Color(),p={};
  var city=ch.theme==='city';
  /* pine trees, instanced */
  var treeMax=city?PATH.L:(ch.theme==='ebc'?PATH.L*0.55:PATH.L*0.8);
  var spots=scatterSD(city?90:230,-20,treeMax,city?12:7.5,44,!city);
  var trunkG=new THREE.CylinderGeometry(0.14,0.22,1.6,6);
  var coneG=new THREE.ConeGeometry(1.5,3.4,7);
  var leafM=new THREE.MeshStandardMaterial({roughness:0.95,flatShading:true});
  var trunks=new THREE.InstancedMesh(trunkG,mat(0x5a4030,1),spots.length);
  var layers=[0,1,2].map(function(){return new THREE.InstancedMesh(coneG,leafM.clone(),spots.length);});
  spots.forEach(function(sp,i){
    posAt(sp.s,sp.dx,p);
    var y=groundY(sp.s,sp.dx),sc=rand(0.8,1.7);
    dummy.rotation.set(0,rng()*Math.PI*2,0);dummy.scale.setScalar(sc);
    dummy.position.set(p.x,y-0.3*sc,p.z);dummy.updateMatrix();
    trunks.setMatrixAt(i,dummy.matrix);
    c.setHex(ch.theme==='sunset'&&rng()<0.12?0xa84a2c
      :[0x2e5d3a,0x3a6e42,0x27502f,0x4a7a3c][Math.floor(rng()*4)]);
    for(var L=0;L<3;L++){
      dummy.position.set(p.x,y+(1.0+L*1.25)*sc,p.z);
      dummy.scale.set(sc*(1-L*0.24),sc,sc*(1-L*0.24));
      dummy.updateMatrix();layers[L].setMatrixAt(i,dummy.matrix);layers[L].setColorAt(i,c);
    }
    if(Math.abs(sp.dx)<14)colliders.push({s:sp.s,dx:sp.dx,r:0.7});
  });
  trunks.castShadow=true;world.add(trunks);
  layers.forEach(function(l){l.castShadow=true;world.add(l);});
  /* rocks, instanced */
  var rspots=scatterSD(city?40:170,-20,PATH.L+30,city?9:5.2,46,!city);
  var rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({roughness:1,flatShading:true}),rspots.length);
  rspots.forEach(function(sp,i){
    posAt(sp.s,sp.dx,p);
    var sc=rand(0.35,1.9);
    dummy.position.set(p.x,groundY(sp.s,sp.dx)-sc*0.18,p.z);
    dummy.rotation.set(rng()*3,rng()*3,rng()*3);
    dummy.scale.set(sc,sc*rand(0.6,0.95),sc);dummy.updateMatrix();
    rocks.setMatrixAt(i,dummy.matrix);
    c.setHex(0x7a7e84).multiplyScalar(rand(0.8,1.15));rocks.setColorAt(i,c);
    if(Math.abs(sp.dx)<9&&sc>0.8)colliders.push({s:sp.s,dx:sp.dx,r:sc*0.85});
  });
  rocks.castShadow=true;rocks.receiveShadow=true;world.add(rocks);
  /* grass tufts / flowers, instanced */
  if(!city){
    var tspots=scatterSD(260,-10,PATH.L*0.85,4.2,20,true);
    var tufts=new THREE.InstancedMesh(new THREE.ConeGeometry(0.32,0.85,5),
      new THREE.MeshStandardMaterial({roughness:1,flatShading:true}),tspots.length);
    tspots.forEach(function(sp,i){
      posAt(sp.s,sp.dx,p);
      dummy.position.set(p.x,groundY(sp.s,sp.dx)+0.35,p.z);
      dummy.rotation.set(rand(-0.15,0.15),rng()*3,rand(-0.15,0.15));
      var sc=rand(0.7,1.6);dummy.scale.set(sc,sc,sc);dummy.updateMatrix();
      tufts.setMatrixAt(i,dummy.matrix);
      c.setHex(rng()<0.22?0xe8873a:(rng()<0.5?0x5d8a44:0x87a04e));tufts.setColorAt(i,c);
    });
    world.add(tufts);
  }
  /* trail edge stones, instanced */
  if(ch.theme!=='flight'){
    var n=Math.floor(PATH.L/8);
    var edge=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.32,0),mat(0x8b8d90,1,true),n*2);
    var off=city?6.1:(ch.theme==='sunset'?5.9:4.2);
    for(var i=0;i<n;i++){
      var s=i*8+3;
      [-off,off].forEach(function(dx,k){
        posAt(s,dx,p);
        dummy.position.set(p.x,groundY(s,dx)+0.16,p.z);
        dummy.rotation.set(rng()*3,rng()*3,0);
        dummy.scale.setScalar(rand(0.7,1.3));dummy.updateMatrix();
        edge.setMatrixAt(i*2+k,dummy.matrix);
      });
    }
    world.add(edge);
  }
}
/* ---------- buildings & village life (placed by s/dx on the real route) ---------- */
var roofColors=[0x4f7fa6,0xb23a30,0x2e7d6b,0x7a4a8c,0xc96a2c];
function placeSD(obj,s,dx,faceTrail){
  var p=posAt(clamp(s,0,PATH.L),dx,{});
  obj.position.set(p.x,groundY(s,dx),p.z);
  if(faceTrail)obj.rotation.y=Math.atan2(-p.tx,-p.tz)+(dx>0?-Math.PI/2:Math.PI/2);
  addProp(obj,s);
  return p;
}
function makeHouse(s,dx,scale,stone){
  var g=new THREE.Group();
  var w=rand(4.2,6),d=rand(3.6,5),h=rand(2.6,3.8);
  /* stone foundation sunk into the slope + flat terrace pad: never floating */
  var found=new THREE.Mesh(new THREE.BoxGeometry(w+0.9,3.0,d+0.9),mat(0x8a7f70,1,true));
  found.position.y=-1.32;found.receiveShadow=true;g.add(found);
  var pad=new THREE.Mesh(new THREE.BoxGeometry(w+2.6,0.55,d+2.6),mat(0x9a8a6e,1,true));
  pad.position.y=-0.24;pad.receiveShadow=true;g.add(pad);
  var wall=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
    mat(stone?0x9a958a:[0xd8cfbc,0xcbbfa4,0xe2d8c4,0xbfae92][Math.floor(rng()*4)],0.95));
  wall.position.y=h/2;wall.castShadow=true;wall.receiveShadow=true;g.add(wall);
  var hill=isSunset();
  if(hill){ /* hill-house look: red-mud lower band, wooden porch */
    wall.material.color.setHex([0xf0e6d2,0xe9d7b4,0xf3ead9,0xe2c79a][Math.floor(rng()*4)]);
    var band=new THREE.Mesh(new THREE.BoxGeometry(w+0.06,h*0.34,d+0.06),mat(0xa04e30,1));
    band.position.y=h*0.17;band.castShadow=true;g.add(band);
    var porch=new THREE.Mesh(new THREE.BoxGeometry(w+0.5,0.1,1.5),mat(0x6d4a30,1));
    porch.position.set(0,h*0.86,d/2+0.7);porch.rotation.x=0.16;porch.castShadow=true;g.add(porch);
    for(var pi2=0;pi2<4;pi2++){var pp2=new THREE.Mesh(new THREE.BoxGeometry(0.11,h*0.84,0.11),mat(0x5a3a26,1));
      pp2.position.set((pi2/3-0.5)*(w+0.2),h*0.42,d/2+1.3);pp2.castShadow=true;g.add(pp2);}
  }
  var roof=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.78,rand(1.3,1.9),4),
    mat(roofColors[Math.floor(rng()*roofColors.length)],0.7,true));
  roof.position.y=h+roof.geometry.parameters.height/2-0.05;
  roof.rotation.y=Math.PI/4;roof.scale.set(w/Math.max(w,d),1,d/Math.max(w,d));
  roof.castShadow=true;g.add(roof);
  var door=new THREE.Mesh(new THREE.BoxGeometry(0.9,1.7,0.08),mat(0x5a3a26,0.9));
  door.position.set(rand(-w/4,w/4),0.85,d/2+0.03);g.add(door);
  var win=new THREE.Mesh(new THREE.BoxGeometry(w*0.62,0.72,0.07),
    new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0xffb84d,emissiveIntensity:0.8,roughness:0.4}));
  win.position.set(0,h*0.64,d/2+0.03);
  if(hill){
    [-0.3,0.3].forEach(function(wx){
      var fr=new THREE.Mesh(new THREE.BoxGeometry(0.98,1.0,0.07),mat(0x5a3a26,1));fr.position.set(w*wx,h*0.6,d/2+0.02);g.add(fr);
      var gl=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.72,0.08),win.material);gl.position.set(w*wx,h*0.6,d/2+0.04);g.add(gl);
    });
    door.position.x=0;
  }else g.add(win);
  g.scale.setScalar(scale||1);
  placeSD(g,s,dx,true);
  g.position.y-=0.15;
  colliders.push({s:s,dx:dx,r:Math.max(w,d)*0.62*(scale||1)});
  return g;
}
function makeStupa(s,dx,scale){
  var g=new THREE.Group();
  var base=new THREE.Mesh(new THREE.BoxGeometry(3.6,2.2,3.6),mat(0xe8e2d2,0.95));
  base.position.y=0.4;base.castShadow=true;g.add(base);
  var base2=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.8,2.6),mat(0xf0ead8,0.95));
  base2.position.y=1.85;g.add(base2);
  var dome=new THREE.Mesh(new THREE.SphereGeometry(1.35,16,11,0,Math.PI*2,0,Math.PI/2),mat(0xf6f1e2,0.9));
  dome.position.y=2.22;dome.castShadow=true;g.add(dome);
  var harmika=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.62,0.8),mat(0xc96a2c,0.8));
  harmika.position.y=3.65;g.add(harmika);
  var spire=new THREE.Mesh(new THREE.ConeGeometry(0.42,1.5,10),
    new THREE.MeshStandardMaterial({color:0xd9a441,roughness:0.35,metalness:0.65}));
  spire.position.y=4.65;g.add(spire);
  var eyeM=mat(0x22303c,0.8);
  [-0.2,0.2].forEach(function(ex){
    var eye=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,8),eyeM);
    eye.position.set(ex,3.72,0.42);eye.scale.set(1.4,0.6,0.4);g.add(eye);
  });
  g.scale.setScalar(scale||1);
  placeSD(g,s,dx,false);
  g.rotation.y=rand(0,Math.PI*2);
  colliders.push({s:s,dx:dx,r:2.2*(scale||1)});
  /* prayer wheel */
  var wg=new THREE.Group();
  var post=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.11,1.5,7),mat(0x5a4030,1));
  post.position.y=0.75;wg.add(post);
  var wheel=new THREE.Group();
  var drum=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.85,12),
    new THREE.MeshStandardMaterial({color:0xb87333,roughness:0.4,metalness:0.7}));
  drum.castShadow=true;wheel.add(drum);
  var band=new THREE.Mesh(new THREE.CylinderGeometry(0.44,0.44,0.16,12),mat(0xb23a30,0.7));
  band.position.y=0.1;wheel.add(band);
  var capTop=new THREE.Mesh(new THREE.ConeGeometry(0.55,0.35,10),mat(0xd9a441,0.5));
  capTop.position.y=0.62;wheel.add(capTop);
  wheel.position.y=1.55;wg.add(wheel);
  placeSD(wg,s+3,dx>0?dx-2.4:dx+2.4,false);
  prayerWheels.push(wheel);
  return g;
}
function makePagoda(s,dx,scale){
  var g=new THREE.Group();
  var brick=mat(0x9a4a38,0.95),wood=mat(0x4a2c16,0.9),roofM=mat(0x5d3a26,0.9,true);
  var plinth=new THREE.Mesh(new THREE.BoxGeometry(7.6,2.2,7.6),mat(0x8a8578,1,true));
  plinth.position.y=0.2;plinth.receiveShadow=true;g.add(plinth);
  var body=new THREE.Mesh(new THREE.BoxGeometry(4.6,3.4,4.6),brick);
  body.position.y=2.9;body.castShadow=true;g.add(body);
  var door=new THREE.Mesh(new THREE.BoxGeometry(1.1,2,0.12),wood);
  door.position.set(0,2.2,2.34);g.add(door);
  var win=new THREE.Mesh(new THREE.BoxGeometry(3.2,0.9,0.1),
    new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0xffb84d,emissiveIntensity:0.7}));
  win.position.set(0,3.5,2.34);g.add(win);
  [[6.4,4.9],[4.9,6.6],[3.4,8.2]].forEach(function(tier,i){
    var roof=new THREE.Mesh(new THREE.ConeGeometry(tier[0]*0.72,1.5,4),roofM);
    roof.position.y=tier[1];roof.rotation.y=Math.PI/4;roof.castShadow=true;g.add(roof);
    if(i<2){
      var mid=new THREE.Mesh(new THREE.BoxGeometry(tier[0]*0.52,1.1,tier[0]*0.52),brick);
      mid.position.y=tier[1]+0.75;mid.castShadow=true;g.add(mid);
    }
  });
  var finial=new THREE.Mesh(new THREE.ConeGeometry(0.32,1.1,8),
    new THREE.MeshStandardMaterial({color:0xd9a441,roughness:0.35,metalness:0.65}));
  finial.position.y=9.4;g.add(finial);
  g.scale.setScalar(scale||1);
  placeSD(g,s,dx,true);
  colliders.push({s:s,dx:dx,r:4.4*(scale||1)});
  return g;
}
function makeVillager(s,dx){
  if(isSunset())return sunsetVillager(s,dx);
  var g=new THREE.Group();
  var coat=[0xb23a30,0x2e6da8,0x7a4a8c,0xc96a2c,0x2e7d6b][Math.floor(rng()*5)];
  var body=new THREE.Mesh(new THREE.CapsuleGeometry(0.3,0.75,4,9),mat(coat,0.9));
  body.position.y=0.95;body.castShadow=true;g.add(body);
  var head=new THREE.Mesh(new THREE.SphereGeometry(0.24,11,9),mat(0xb07a52,0.65));
  head.position.y=1.78;g.add(head);
  var hat=new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.29,0.16,11),mat(0x33404c,0.9));
  hat.position.y=1.97;g.add(hat);
  var armR=new THREE.Group();
  var a=new THREE.Mesh(new THREE.CapsuleGeometry(0.09,0.5,3,7),mat(coat,0.9));
  a.position.y=-0.32;armR.add(a);
  armR.position.set(-0.38,1.35,0);armR.rotation.z=-0.25;g.add(armR);
  var p=placeSD(g,s,dx,false);
  g.rotation.y=rand(0,Math.PI*2);
  villagers.push({g:g,armR:armR,phase:rng()*10,s:s,dx:dx,x:p.x,z:p.z,y:g.position.y});
  return g;
}
function textBoardTexture(lines,bg,fg,accent,w,h){
  var cv=document.createElement('canvas');cv.width=w||512;cv.height=h||192;
  var ctx=cv.getContext('2d');
  ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height);
  ctx.strokeStyle=accent;ctx.lineWidth=8;ctx.strokeRect(10,10,cv.width-20,cv.height-20);
  ctx.fillStyle=fg;ctx.textAlign='center';
  var n=lines.length;
  lines.forEach(function(ln,i){
    ctx.font=(i===0?'800 ':'600 ')+(i===0?52:34)+'px Georgia,serif';
    if(i>0)ctx.fillStyle=accent;
    ctx.fillText(ln,cv.width/2,cv.height/2+(i-(n-1)/2)*56+18);
  });
  var tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}
function makeSign(s,dx,text,sub){
  var ne={'Pokhara road':'पोखरा','Hemja':'हेम्जा','Nayapul':'नयाँपुल','Lakeside':'लेकसाइड','Pokhara':'पोखरा','Annapurna Base Camp':'अन्नपूर्ण आधार शिविर','Machhapuchhre Base Camp':'माछापुच्छ्रे आधार शिविर'}[text],hw=isSunset()&&ne;
  var tex=hw?neSignTexture(ne,text,sub):textBoardTexture(sub?[text,sub]:[text],'#4a3520','#f6ead0','#ffd98a');
  var g=new THREE.Group();
  [-1.15,1.15].forEach(function(px){
    var post=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.11,2.6,7),mat(0x5a4030,1));
    post.position.set(px,1.3,0);post.castShadow=true;g.add(post);
  });
  var side=mat(0x4a3520,0.9);
  var board=new THREE.Mesh(new THREE.BoxGeometry(3.3,hw?1.65:1.24,0.1),
    [side,side,side,side,hw?new THREE.MeshBasicMaterial({map:tex,color:0xd8d4cc}):new THREE.MeshLambertMaterial({map:tex}),side]);
  board.position.set(0,hw?2.5:2.2,0.12);board.castShadow=true;g.add(board);
  var p=posAt(clamp(s,0,PATH.L),dx,{});
  g.position.set(p.x,groundY(s,dx),p.z);
  g.rotation.y=Math.atan2(-p.tx,-p.tz); /* board front (+Z) faces the approaching rider */
  addProp(g,s);
  colliders.push({s:s,dx:dx,r:1.2});
  return g;
}
function prayerString(s,height){
  var pL=posAt(clamp(s,0,PATH.L),-6,{}),pR=posAt(clamp(s,0,PATH.L),6,{});
  var poleM=mat(0x5a4030,1);
  [pL,pR].forEach(function(p){
    var pole=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.1,height,6),poleM);
    var sd=sdFromXZ(p.x,p.z);
    pole.position.set(p.x,groundY(sd.s,sd.dx)+height/2,p.z);
    pole.castShadow=true;addProp(pole,s);
  });
  var topY=baseY(clamp(s,0,PATH.L))+height-0.4,pts=[];
  for(var i=0;i<=16;i++){
    var t=i/16;
    pts.push(new THREE.Vector3(lerp(pL.x,pR.x,t),topY-Math.sin(t*Math.PI)*1.15,lerp(pL.z,pR.z,t)));
  }
  addProp(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({color:0x3a3a3a})),s);
  var ry=Math.atan2(-(pR.z-pL.z),pR.x-pL.x);
  for(var j=0;j<17;j++){
    var t2=(j+0.5)/17;
    addFlag(lerp(pL.x,pR.x,t2),topY-Math.sin(t2*Math.PI)*1.15-0.26,lerp(pL.z,pR.z,t2),ry,j);
  }
}
function makeTent(s,dx,color,scale){
  var tent=new THREE.Mesh(new THREE.ConeGeometry(1.9,2.1,4),mat(color,0.85,true));
  tent.scale.setScalar(scale||1);
  placeSD(tent,s,dx,false);
  tent.position.y+=0.95*(scale||1);
  tent.rotation.y=rng()*Math.PI;tent.castShadow=true;
  colliders.push({s:s,dx:dx,r:1.7});
}
function makeAirport(s,dx,big){
  var g=new THREE.Group();
  var term=new THREE.Mesh(new THREE.BoxGeometry(big?34:16,big?7:5,big?12:8),mat(0xd8cfbc,0.9));
  term.position.y=(big?7:5)/2;term.castShadow=true;g.add(term);
  var roof=new THREE.Mesh(new THREE.BoxGeometry((big?34:16)+2,0.7,(big?12:8)+2),mat(0x8c3b2e,0.85));
  roof.position.y=(big?7:5)+0.35;g.add(roof);
  var glass=new THREE.Mesh(new THREE.BoxGeometry((big?34:16)*0.92,2.2,0.15),
    new THREE.MeshStandardMaterial({color:0x7fb8d8,emissive:0x9fd4ea,emissiveIntensity:0.35,roughness:0.25}));
  glass.position.set(0,2.6,(big?12:8)/2+0.05);g.add(glass);
  var signTex=textBoardTexture([big?'TRIBHUVAN INTERNATIONAL AIRPORT':'LUKLA AIRPORT'],'#1f4d6b','#ffffff','#f4c542',1024,128);
  var sign=new THREE.Mesh(new THREE.BoxGeometry(big?26:13,1.7,0.15),
    new THREE.MeshStandardMaterial({map:signTex,emissive:0xffffff,emissiveMap:signTex,emissiveIntensity:0.35}));
  sign.position.set(0,(big?7:5)-0.6,(big?12:8)/2+0.1);g.add(sign);
  /* control tower */
  var tower=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.5,big?15:10,9),mat(0xe8e2d2,0.9));
  tower.position.set(big?-21:-11,(big?15:10)/2,0);tower.castShadow=true;g.add(tower);
  var cab=new THREE.Mesh(new THREE.CylinderGeometry(2.1,1.7,2,9),
    new THREE.MeshStandardMaterial({color:0x2e4a5c,emissive:0x7fb8d8,emissiveIntensity:0.4,roughness:0.3}));
  cab.position.set(big?-21:-11,(big?15:10)+1,0);g.add(cab);
  placeSD(g,s,dx,true);
  colliders.push({s:s,dx:dx,r:big?15:8});
  return g;
}
function buildCity(ch){
  /* dense instanced city blocks both sides of the road */
  var dummy=new THREE.Object3D(),c=new THREE.Color(),p={};
  var spots=[];
  for(var s=26;s<PATH.L-10;s+=rand(11,17)){
    [-1,1].forEach(function(side){
      if(rng()<0.82)spots.push({s:s+rand(-3,3),dx:side*rand(11,17)});
      if(rng()<0.5)spots.push({s:s+rand(-4,4),dx:side*rand(20,29)});
    });
  }
  var bodyG=new THREE.BoxGeometry(1,1,1);
  var bodies=new THREE.InstancedMesh(bodyG,new THREE.MeshStandardMaterial({roughness:0.95}),spots.length);
  var roofs=new THREE.InstancedMesh(new THREE.ConeGeometry(0.78,0.32,4),
    new THREE.MeshStandardMaterial({roughness:0.8,flatShading:true}),spots.length);
  var wins=new THREE.InstancedMesh(new THREE.BoxGeometry(0.66,0.16,0.03),
    new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0xffb84d,emissiveIntensity:0.75}),spots.length);
  var palette=[0xd8b48a,0xc98a6b,0xe2d8c4,0xb7c4c9,0xd9a0a0,0xa8b89a,0xe8c9a0,0x9ab0c4];
  spots.forEach(function(sp,i){
    posAt(sp.s,sp.dx,p);
    var w=rand(5,8),d=rand(5,8),h=rand(4,11);
    var yaw=Math.atan2(-p.tx,-p.tz)+(sp.dx>0?-Math.PI/2:Math.PI/2);
    dummy.rotation.set(0,yaw,0);
    dummy.position.set(p.x,groundY(sp.s,sp.dx)+h/2-0.2,p.z);
    dummy.scale.set(w,h,d);dummy.updateMatrix();
    bodies.setMatrixAt(i,dummy.matrix);
    c.setHex(palette[Math.floor(rng()*palette.length)]);bodies.setColorAt(i,c);
    dummy.position.y=groundY(sp.s,sp.dx)+h+0.6;
    dummy.scale.set(w,rand(2.4,4),d);dummy.rotation.y=yaw+Math.PI/4;dummy.updateMatrix();
    roofs.setMatrixAt(i,dummy.matrix);
    c.setHex(roofColors[Math.floor(rng()*roofColors.length)]);roofs.setColorAt(i,c);
    /* window band facing road */
    var fx=p.x-p.rx*Math.sign(sp.dx)*(d/2+0.04),fz=p.z-p.rz*Math.sign(sp.dx)*(d/2+0.04);
    dummy.position.set(fx,groundY(sp.s,sp.dx)+h*0.62,fz);
    dummy.rotation.set(0,yaw,0);dummy.scale.set(w,h*1.5,1);dummy.updateMatrix();
    wins.setMatrixAt(i,dummy.matrix);
    if(Math.abs(sp.dx)<15)colliders.push({s:sp.s,dx:sp.dx,r:4.6});
  });
  bodies.castShadow=true;bodies.receiveShadow=true;
  world.add(bodies);world.add(roofs);world.add(wins);
  /* airport at the start, runway + parked plane */
  makeAirport(6,26,true);
  var p2=posAt(30,-24,{});
  var runway=new THREE.Mesh(new THREE.BoxGeometry(15,0.12,150),mat(0x3c4147,0.75));
  runway.position.set(p2.x,groundY(30,-24)+0.06,p2.z);
  runway.rotation.y=Math.atan2(-p2.tx,-p2.tz);
  world.add(runway);
  var parked=buildPlaneMesh();
  var p3=posAt(52,-24,{});
  parked.position.set(p3.x,groundY(52,-24)+1.6,p3.z);
  parked.rotation.y=Math.atan2(-p3.tx,-p3.tz)+0.2;
  world.add(parked);
}

/* ---------- THE sunset scene: one polished minute on the Pokhara road ---------- */
function makeMomoHouse(s){
  var dx=-11.5,g=new THREE.Group();
  var cream=mat(0xf0e2c8,0.95),timber=mat(0x5a3a26,0.9),stone=mat(0x8a7f70,1,true);
  /* stone retaining terrace above the river */
  var terrace=new THREE.Mesh(new THREE.BoxGeometry(17,7.4,11),stone);
  terrace.position.y=-3.45;terrace.receiveShadow=true;terrace.castShadow=true;g.add(terrace);
  var deck=new THREE.Mesh(new THREE.BoxGeometry(17.6,0.35,11.6),mat(0xa8895e,1,true));
  deck.position.y=0.32;deck.receiveShadow=true;g.add(deck);
  /* two-storey house, front (+Z local) faces the road */
  var lower=new THREE.Mesh(new THREE.BoxGeometry(9,3.1,6.4),cream);
  lower.position.set(-1.5,2.05,-1.2);lower.castShadow=true;lower.receiveShadow=true;g.add(lower);
  var upper=new THREE.Mesh(new THREE.BoxGeometry(9,2.7,6.4),mat(0xe8d3ae,0.95));
  upper.position.set(-1.5,4.95,-1.2);upper.castShadow=true;g.add(upper);
  var roof=new THREE.Mesh(new THREE.ConeGeometry(6.6,2.3,4),mat(0xb23a30,0.75,true));
  roof.position.set(-1.5,7.4,-1.2);roof.rotation.y=Math.PI/4;roof.scale.set(1.18,1,0.86);
  roof.castShadow=true;g.add(roof);
  var chimney=new THREE.Mesh(new THREE.BoxGeometry(0.55,1.5,0.55),stone);
  chimney.position.set(-4.4,7.6,-2.6);g.add(chimney);
  var signTex=momoSignTexture();
  /* warm windows + door */
  var winM=new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0xffb84d,emissiveIntensity:1.15,roughness:0.4});
  [-4.6,-2.6,0.6,2.4].forEach(function(wx){
    var w1=new THREE.Mesh(new THREE.BoxGeometry(1.25,1.05,0.08),winM);
    w1.position.set(wx,2.35,2.04);g.add(w1);
    var w2=new THREE.Mesh(new THREE.BoxGeometry(1.25,0.95,0.08),winM);
    w2.position.set(wx,5.15,2.04);g.add(w2);
  });
  var door=new THREE.Mesh(new THREE.BoxGeometry(1.15,2.2,0.1),timber);
  door.position.set(-0.9,1.6,2.04);g.add(door);
  /* windows and a sign on the side you ride up to */
  [-1,1].forEach(function(sd){
    [2.35,5.15].forEach(function(wy){[-2.6,0.2].forEach(function(wz){
      var fr=new THREE.Mesh(new THREE.BoxGeometry(0.08,1.3,1.4),timber);fr.position.set(-1.5+sd*4.51,wy,wz);g.add(fr);
      var sw=new THREE.Mesh(new THREE.BoxGeometry(0.12,1.0,1.1),winM);sw.position.set(-1.5+sd*4.53,wy,wz);g.add(sw);
    });});
    var ss=new THREE.Mesh(new THREE.PlaneGeometry(4.4,1.1),new THREE.MeshBasicMaterial({map:signTex,color:0xe8dccc}));
    ss.position.set(-1.5+sd*4.6,3.78,-1.2);ss.rotation.y=sd*Math.PI/2;g.add(ss);
  });
  /* balcony rail */
  var rail=new THREE.Mesh(new THREE.BoxGeometry(9.2,0.09,0.09),timber);
  rail.position.set(-1.5,4.15,2.55);g.add(rail);
  for(var ri=0;ri<11;ri++){
    var bal=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.85,0.07),timber);
    bal.position.set(-5.9+ri*0.88,3.72,2.55);g.add(bal);
  }
  /* the sign */
  var signSide=mat(0x5a3a26,0.9);
  var sign=new THREE.Mesh(new THREE.BoxGeometry(7.6,1.9,0.16),
    [signSide,signSide,signSide,signSide,
     new THREE.MeshStandardMaterial({map:signTex,emissive:0xffffff,emissiveMap:signTex,emissiveIntensity:0.45,roughness:0.7}),
     signSide]);
  sign.position.set(-1.5,6.7,3.05);sign.castShadow=true;g.add(sign);
  /* steamer baskets stacked by the door */
  for(var si2=0;si2<4;si2++){
    var basket=new THREE.Mesh(new THREE.CylinderGeometry(0.52,0.46,0.3,12),mat(0xc9a86a,0.95));
    basket.position.set(3.6,0.68+si2*0.31,2.6);basket.castShadow=true;g.add(basket);
  }
  var lidTop=new THREE.Mesh(new THREE.ConeGeometry(0.55,0.34,12),mat(0xb8945a,0.95));
  lidTop.position.set(3.6,2.05,2.6);g.add(lidTop);
  /* terrace tables + umbrellas */
  [[-5.6,4.2],[-1.8,4.5],[2.2,4.3],[5.8,3.6]].forEach(function(tp,i){
    var table=new THREE.Mesh(new THREE.CylinderGeometry(0.62,0.62,0.09,12),timber);
    table.position.set(tp[0],1.18,tp[1]);table.castShadow=true;g.add(table);
    var leg=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.09,0.75,7),timber);
    leg.position.set(tp[0],0.78,tp[1]);g.add(leg);
    var umb=new THREE.Mesh(new THREE.ConeGeometry(1.45,0.62,9),
      mat([0xe8873a,0x2e7d6b,0xf4c542,0xb23a30][i%4],0.9,true));
    umb.position.set(tp[0],2.62,tp[1]);umb.castShadow=true;g.add(umb);
    var pole=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,1.9,6),timber);
    pole.position.set(tp[0],1.85,tp[1]);g.add(pole);
  });
  /* string lights across the deck */
  var bulbM=new THREE.MeshBasicMaterial({color:0xffd98a});
  [[-7.8,4.9,-7.8,-3.5],[7.8,4.9,7.8,-3.5]].forEach(function(){});
  for(var bi=0;bi<=14;bi++){
    var bt=bi/14;
    var bulb=new THREE.Mesh(new THREE.SphereGeometry(0.11,8,8),bulbM);
    bulb.position.set(lerp(-7.6,7.6,bt),4.35-Math.sin(bt*Math.PI)*0.75,4.9);
    g.add(bulb);
  }
  [-7.6,7.6].forEach(function(px){
    var post=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.09,4.4,7),timber);
    post.position.set(px,2.5,4.9);post.castShadow=true;g.add(post);
  });
  var p=placeSD(g,s,dx,true);
  g.position.y=baseY(clamp(s,0,PATH.L))-0.55; /* deck level with the road, terrace down to the river */
  colliders.push({s:s,dx:dx,r:7.5});
  smokeSrc={x:p.x,y:g.position.y+8.5,z:p.z,s:s};
  /* prayer flags from the roof corner to a tall pole by the road */
  var poleS=s+13,poleP=posAt(poleS,-6.2,{});
  var tallPole=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.11,9.5,7),timber);
  tallPole.position.set(poleP.x,groundY(poleS,-6.2)+4.4,poleP.z);
  tallPole.castShadow=true;addProp(tallPole,poleS);
  var roofPt=new THREE.Vector3(p.x,g.position.y+8.2,p.z);
  var polePt=new THREE.Vector3(poleP.x,groundY(poleS,-6.2)+9.1,poleP.z);
  var pts=[];
  for(var fi=0;fi<=16;fi++){
    var ft=fi/16;
    pts.push(new THREE.Vector3().lerpVectors(roofPt,polePt,ft)
      .add(new THREE.Vector3(0,-Math.sin(ft*Math.PI)*1.3,0)));
  }
  addProp(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({color:0x3a3a3a})),s);
  var fry=Math.atan2(-(polePt.z-roofPt.z),polePt.x-roofPt.x);
  for(var fj=0;fj<22;fj++){
    var ft2=(fj+0.5)/22;
    addFlag(lerp(roofPt.x,polePt.x,ft2),lerp(roofPt.y,polePt.y,ft2)-Math.sin(ft2*Math.PI)*1.3-0.28,lerp(roofPt.z,polePt.z,ft2),fry,fj);
  }
  return g;
}
function buildSunsetScene(ch){
  var stops=PATH.stops,momoS=stops[2].s;
  /* prayer-flag strings over the road */
  [55,165,300,momoS-16,545,PATH.L-28].forEach(function(s){
    if(s>20&&s<PATH.L-8)prayerString(s,6.9);
  });
  /* village houses, firmly on their terraces */
  [[85,11.5,1.05],[118,15,0.95],[150,10.5,1.15],[235,12,1],[268,16,0.9],
   [330,11,1.1],[365,15.5,0.95],[505,11.5,1.05],[540,15,0.9],[585,11,1.1],
   [PATH.L-52,12,1.05],[PATH.L-24,15,0.95]].forEach(function(h){
    makeHouse(h[0],h[1],h[2],false);
  });
  /* far-bank houses across the river, catching the light */
  [[195,-27,1],[420,-28,0.95],[565,-26,1.05]].forEach(function(h){
    makeHouse(h[0],h[1],h[2],false);
  });
  makeStupa(128,9.5,0.95);
  makeStupa(PATH.L-14,9.5,1.15);
  /* signs */
  makeSign(54,7.0,'Pokhara road','golden hour');
  makeSign(stops[1].s+6,6.4,'Hemja','terraced fields');
  makeSign(PATH.L-12,6.4,'Nayapul','1,070 m');
  /* the Red Kettle billboard, then the house itself above the river */
  makeBillboard(momoS-95,1,8);
  makeChautari(252,9.6);
  makeBillboard(575,1,2);
  makeMomoHouse(momoS);
  /* people: waving by the road and on the momo terrace */
  [[70,6.2],[210,6.4],[momoS-24,-6.3],[momoS+18,6.2],[520,6.3],[PATH.L-34,6.2]]
    .forEach(function(v){makeVillager(v[0],v[1]);});
  /* haystacks in the fields */
  for(var hi=0;hi<9;hi++){
    var hs=rand(90,PATH.L-70),hdx=rand(15,26);
    var hay=new THREE.Mesh(new THREE.ConeGeometry(1.5,2.4,9),mat(0xd9a441,1,true));
    placeSD(hay,hs,hdx,false);hay.position.y+=1.0;hay.castShadow=true;
  }
  /* mani walls */
  for(var mi=0;mi<5;mi++){
    var ms=110+mi*118+rand(-16,16),mdx=6.1;
    var wallG=new THREE.Group();
    for(var r2=0;r2<3;r2++)for(var c2=0;c2<5;c2++){
      var stone=new THREE.Mesh(new THREE.BoxGeometry(0.85,0.34,0.5),mat(0x9a958a,1,true));
      stone.position.set((c2-2)*0.88+(r2%2)*0.3,0.2+r2*0.36,rand(-0.05,0.05));
      stone.rotation.y=rand(-0.08,0.08);wallG.add(stone);
    }
    placeSD(wallG,ms,mdx,false);
    var mp=posAt(ms,mdx,{});wallG.rotation.y=Math.atan2(-mp.tx,-mp.tz)+Math.PI/2; /* runs along the road */
    colliders.push({s:ms,dx:mdx,r:2.1});
  }
  /* roadside marker posts, white with red tops */
  var postSpots=[];
  for(var ps=18;ps<PATH.L-6;ps+=15){postSpots.push([ps,-5.35]);postSpots.push([ps+7,5.35]);}
  var dummy=new THREE.Object3D(),pp={};
  var posts=new THREE.InstancedMesh(new THREE.BoxGeometry(0.19,0.9,0.19),mat(0xf2ead2,0.85),postSpots.length);
  var postTops=new THREE.InstancedMesh(new THREE.BoxGeometry(0.21,0.24,0.21),mat(0xb23a30,0.85),postSpots.length);
  postSpots.forEach(function(sp,i){
    posAt(sp[0],sp[1],pp);
    var gy=groundY(sp[0],sp[1]);
    dummy.rotation.set(0,Math.atan2(-pp.tx,-pp.tz),0);dummy.scale.setScalar(1);
    dummy.position.set(pp.x,gy+0.38,pp.z);dummy.updateMatrix();
    posts.setMatrixAt(i,dummy.matrix);
    dummy.position.y=gy+0.88;dummy.updateMatrix();
    postTops.setMatrixAt(i,dummy.matrix);
  });
  posts.castShadow=true;world.add(posts);world.add(postTops);
  /* mist bands drifting over the river and between the hills */
  for(var mi2=0;mi2<11;mi2++){
    var ms2=mi2*(PATH.L/10)+rand(-24,24);
    var overRiver=mi2%3!==2;
    posAt(clamp(ms2,0,PATH.L),overRiver?-42:58,pp);
    var mist=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex.clone(),
      color:0xffe3c8,transparent:true,opacity:overRiver?0.34:0.24,depthWrite:false}));
    mist.scale.set(rand(130,190),rand(15,22),1);mist.renderOrder=12;
    mist.position.set(pp.x,baseY(clamp(ms2,0,PATH.L))+rand(6,15),pp.z);
    world.add(mist);
    mistSprites.push({sp:mist,baseX:pp.x,phase:rng()*10,s:ms2});
  }
}

function buildStops(ch){
  if(ch.theme==='sunset'){if(ch.town)buildCityScene();else buildSunsetScene(ch);return;}
  var city=ch.theme==='city',flight=ch.theme==='flight';
  PATH.stops.forEach(function(v,vi){
    var last=vi===PATH.stops.length-1;
    if(flight){
      if(vi===0)makeAirport(2,26,true);
      else makeAirport(PATH.L-4,22,false);
      makeSign(v.s+8,7.5,v.name,fmtNum(v.alt)+' m');
      prayerString(v.s+(vi===0?26:-18),7);
      return;
    }
    var houses=city?0:(last?3:5);
    for(var i=0;i<houses;i++){
      var side=rng()<0.72?1:-1;
      var dx=side<0?-rand(23,33):rand(9.5,18);
      makeHouse(v.s+rand(-44,44),dx,rand(0.9,1.25),ch.theme==='ebc');
    }
    for(var j=0;j<(city?5:3);j++)
      makeVillager(v.s+rand(-24,24),(rng()<0.5?-1:1)*rand(city?6.4:5,8));
    /* landmark by place */
    var nm=v.name;
    if(nm.indexOf('Boudha')>=0)makeStupa(v.s,13,2.1);
    else if(nm.indexOf('Pashupatinath')>=0){makePagoda(v.s,14,1.2);makePagoda(v.s-14,17,0.8);}
    else if(nm.indexOf('Durbar')>=0){makePagoda(v.s,13,1.25);makePagoda(v.s+15,-14,0.9);makeStupa(v.s-13,-13,0.9);}
    else if(nm.indexOf('Swayambhu')>=0){makeStupa(v.s,11,1.7);prayerString(v.s-8,7.5);}
    else if(nm.indexOf('Thamel')>=0){makeStupa(v.s+6,10,0.8);}
    else if(nm.indexOf('Tengboche')>=0)makePagoda(v.s,13,1.35);
    else if(nm.indexOf('Namche')>=0){for(var k=0;k<6;k++)makeHouse(v.s+rand(-30,30),rand(11,22),1.05,true);makeStupa(v.s,10,1);}
    else if(nm.indexOf('Lukla')>=0){makeAirport(v.s,24,false);makeStupa(v.s+10,9.5,0.9);}
    else if(last&&(ch.theme==='abc'||ch.theme==='ebc')){
      var tentCols=ch.theme==='ebc'?[0xf4c542,0xe8873a,0xf4c542,0xd64541,0xf4c542,0x3a7bd5]
                                   :[0xe8873a,0x3a7bd5,0xd64541,0xf4c542,0x3f9e4d,0xe8873a];
      for(var t=0;t<7;t++)makeTent(v.s+rand(-26,20),(rng()<0.6?1:-1)*rand(8,17),tentCols[t%tentCols.length],rand(0.9,1.3));
      makeStupa(v.s+4,9,1.15);
      if(ch.theme==='ebc'){ /* Khumbu icefall blocks */
        for(var b=0;b<14;b++){
          var bs=v.s+rand(14,90),bdx=rand(-16,16);
          var block=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(1.2,3),0),
            mat(0xcfe4f2,0.55,true));
          placeSD(block,bs,bdx,false);
          block.position.y+=rand(0.4,1.6);
          block.rotation.set(rng()*3,rng()*3,rng()*3);
        }
      }
    }
    else if(!city)makeStupa(v.s+4,9,vi===0?1.3:1);
    if(!last)prayerString(v.s+14,6.4);
    else prayerString(v.s-8,7);
    makeSign(v.s+(last?-10:6),city?7:5.8,v.name,fmtNum(v.alt)+' m');
  });
  if(!city&&!flight){
    /* lodges + mani walls between stops */
    for(var li=0;li<13;li++)makeHouse(rand(70,PATH.L-70),rand(10,17),rand(0.85,1.1),ch.theme==='ebc');
    for(var mi=0;mi<12;mi++){
      var ms=rand(60,PATH.L-60),mdx=(rng()<0.5?-1:1)*rand(5.4,7);
      var wallG=new THREE.Group();
      for(var r2=0;r2<3;r2++)for(var c2=0;c2<5;c2++){
        var stone=new THREE.Mesh(new THREE.BoxGeometry(0.85,0.34,0.5),mat(0x9a958a,1,true));
        stone.position.set((c2-2)*0.88+(r2%2)*0.3,0.2+r2*0.36,rand(-0.05,0.05));
        stone.rotation.y=rand(-0.08,0.08);wallG.add(stone);
      }
      placeSD(wallG,ms,mdx,false);
      var p=posAt(ms,mdx,{});wallG.rotation.y=Math.atan2(-p.tx,-p.tz);
      colliders.push({s:ms,dx:mdx,r:2.2});
    }
    for(var ps=130;ps<PATH.L-40;ps+=rand(150,210))prayerString(ps,rand(5.6,6.8));
  }
  if(city)for(var ps2=90;ps2<PATH.L-30;ps2+=rand(120,170))prayerString(ps2,6.6);
}

/* ---------- roadside billboards (future ad slots) ---------- */
var BILLBOARDS=[
  {bg:'#b23a30',fg:'#fff6e0',accent:'#f4c542',title:'STEAMY LID MOMOS',sub:'Steamed · Fried · Jhol — Thamel',icon:'momo'},
  {bg:'#1f4d6b',fg:'#eaf6ff',accent:'#7fd4ea',title:'EVEREST GEAR',sub:'Boots · Jackets · Trekking Kit',icon:'peak'},
  {bg:'#2e6b34',fg:'#f2ffe8',accent:'#f4c542',title:'HIMALAYA TEA',sub:'Chiya break? Next tea house 2 km',icon:'cup'},
  {bg:'#7a2e4d',fg:'#ffeef6',accent:'#ffb3cd',title:'POKHARA LAKE VIEW',sub:'Boat rides at sunrise · Phewa Tal',icon:'boat'},
  {bg:'#274156',fg:'#fff3d6',accent:'#e8873a',title:'YAK & YETI LODGE',sub:'Warm beds · Hot showers',icon:'peak'},
  {bg:'#8c5a1d',fg:'#fff8e6',accent:'#ffe08a',title:'SAJHA YATAYAT',sub:'Kathmandu — Pokhara — Lukla',icon:'bus'},
  {bg:'#14524a',fg:'#e6fff6',accent:'#8ae8c9',title:'HORSE TREK NEPAL',sub:'Ride the old trails of Nepal',icon:'horse'},
  {bg:'#3d2e6b',fg:'#efeaff',accent:'#c9b8ff',title:'HIMAL AIR',sub:'Kathmandu → Lukla daily',icon:'peak'},
  {bg:'#b23a30',fg:'#fff6e0',accent:'#f4c542',title:'RED KETTLE MOMOS',sub:'Just ahead · above the river',icon:'momo'}
];
function billboardTexture(d){
  var cv=document.createElement('canvas');cv.width=1024;cv.height=448;
  var ctx=cv.getContext('2d');
  ctx.fillStyle=d.bg;ctx.fillRect(0,0,1024,448);
  ctx.fillStyle=d.accent;ctx.fillRect(0,392,1024,56);
  ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=10;ctx.strokeRect(14,14,996,420);
  ctx.save();ctx.translate(150,205);ctx.fillStyle=d.accent;ctx.strokeStyle=d.accent;
  if(d.icon==='momo'){
    [-58,0,58].forEach(function(ox){
      ctx.beginPath();ctx.arc(ox,28,52,Math.PI,0);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.arc(ox,-30,15,0,Math.PI*2);ctx.fill();
    });
    ctx.fillRect(-125,32,250,16);
  }else if(d.icon==='peak'){
    ctx.beginPath();ctx.moveTo(-115,85);ctx.lineTo(-25,-95);ctx.lineTo(35,5);ctx.lineTo(70,-55);ctx.lineTo(125,85);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ffffff';
    ctx.beginPath();ctx.moveTo(-52,-42);ctx.lineTo(-25,-95);ctx.lineTo(2,-42);ctx.lineTo(-12,-55);ctx.lineTo(-25,-38);ctx.lineTo(-38,-55);ctx.closePath();ctx.fill();
  }else if(d.icon==='cup'){
    ctx.fillRect(-70,-30,140,105);
    ctx.lineWidth=17;ctx.beginPath();ctx.arc(88,22,42,-1.2,1.2);ctx.stroke();
    ctx.lineWidth=11;ctx.lineCap='round';
    [-38,0,38].forEach(function(ox){
      ctx.beginPath();ctx.moveTo(ox,-58);
      ctx.bezierCurveTo(ox-22,-92,ox+22,-112,ox,-148);ctx.stroke();
    });
    ctx.fillRect(-92,88,184,14);
  }else if(d.icon==='bus'){
    ctx.fillRect(-118,-72,236,138);
    ctx.fillStyle=d.bg;
    [-82,-28,28].forEach(function(ox){ctx.fillRect(ox,-52,44,52);});
    ctx.fillStyle=d.accent;
    [-68,68].forEach(function(ox){ctx.beginPath();ctx.arc(ox,76,27,0,Math.PI*2);ctx.fill();});
  }else if(d.icon==='boat'){
    ctx.beginPath();ctx.moveTo(-120,38);ctx.lineTo(120,38);ctx.lineTo(78,92);ctx.lineTo(-78,92);ctx.closePath();ctx.fill();
    ctx.fillRect(-6,-118,12,156);
    ctx.beginPath();ctx.moveTo(10,-112);ctx.lineTo(10,30);ctx.lineTo(96,30);ctx.closePath();ctx.fill();
  }else{
    ctx.beginPath();
    ctx.moveTo(-58,105);ctx.lineTo(-34,-38);ctx.lineTo(6,-108);ctx.lineTo(34,-122);
    ctx.lineTo(48,-78);ctx.lineTo(112,-8);ctx.lineTo(96,34);ctx.lineTo(30,22);
    ctx.lineTo(14,105);ctx.closePath();ctx.fill();
    ctx.fillStyle=d.bg;ctx.beginPath();ctx.arc(26,-58,10,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle=d.fg;ctx.textAlign='left';
  ctx.font='900 '+(d.title.length>16?72:90)+'px "Avenir Next","Segoe UI",system-ui,sans-serif';
  ctx.fillText(d.title,300,205);
  ctx.font='600 43px "Avenir Next","Segoe UI",system-ui,sans-serif';
  ctx.globalAlpha=0.92;ctx.fillText(d.sub,302,288);ctx.globalAlpha=1;
  var tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
function makeBillboard(s,side,designIdx){
  var d=BILLBOARDS[designIdx%BILLBOARDS.length];
  var dx=side>0?10.5:-9.5;
  var g=new THREE.Group();
  var poleM=mat(0x4c4f52,0.6);
  [-2.7,2.7].forEach(function(px){
    var pole=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.17,6.4,8),poleM);
    pole.position.set(px,3.2,0);pole.castShadow=true;g.add(pole);
  });
  var tex=billboardTexture(d);
  var frame=mat(0x33383c,0.7);
  var board=new THREE.Mesh(new THREE.BoxGeometry(7.6,3.3,0.18),
    [frame,frame,frame,frame,
     new THREE.MeshStandardMaterial({map:tex,roughness:0.55,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:0.3}),
     mat(0x3c4247,0.8)]);
  board.position.y=5.1;board.castShadow=true;g.add(board);
  var lampM=new THREE.MeshBasicMaterial({color:0xffe9b8});
  for(var i=0;i<5;i++){
    var lamp=new THREE.Mesh(new THREE.SphereGeometry(0.11,8,8),lampM);
    lamp.position.set(-3+i*1.5,6.85,0.55);g.add(lamp);
  }
  var p=posAt(clamp(s,0,PATH.L),dx,{});
  g.position.set(p.x,groundY(s,dx)-1.5,p.z);
  g.rotation.y=Math.atan2(-p.tx,-p.tz)+(side>0?-0.3:0.3);
  addProp(g,s);
  colliders.push({s:s,dx:dx,r:2.6});
}
function buildBillboards(ch){
  if(ch.theme==='flight'||ch.theme==='sunset')return; /* sunset billboards placed by its scene builder */
  var spots=ch.theme==='city'?[34,120,210,320,450,580,720,860]
                             :[40,190,380,580,800,1030,1280,1500];
  spots.forEach(function(s,i){if(s<PATH.L-30)makeBillboard(s,i%2?-1:1,i);});
}
/* ---------- yaks & obstacles ---------- */
function makeYak(){
  var g=new THREE.Group();
  var fur=mat(0x3d2f28,1,true),fur2=mat(0x54403a,1,true);
  var body=new THREE.Mesh(new THREE.CapsuleGeometry(0.72,1.25,5,10),fur);
  body.rotation.x=Math.PI/2;body.position.y=1.25;body.castShadow=true;g.add(body);
  var skirt=new THREE.Mesh(new THREE.CylinderGeometry(0.78,0.92,0.75,10,1,true),fur2);
  skirt.position.y=0.85;g.add(skirt);
  var hump=new THREE.Mesh(new THREE.SphereGeometry(0.5,10,8),fur);
  hump.position.set(0,1.82,-0.45);g.add(hump);
  var headG=new THREE.Group();
  var head=new THREE.Mesh(new THREE.CapsuleGeometry(0.34,0.5,4,9),fur2);
  head.rotation.x=Math.PI/2.4;head.castShadow=true;headG.add(head);
  var muzzle=new THREE.Mesh(new THREE.SphereGeometry(0.26,10,8),mat(0x8a7364,0.9));
  muzzle.position.set(0,-0.28,-0.55);muzzle.scale.set(1,0.8,1);headG.add(muzzle);
  [-1,1].forEach(function(sd){
    var horn=new THREE.Mesh(new THREE.TorusGeometry(0.34,0.06,7,12,Math.PI*0.85),mat(0xd8cfbc,0.7));
    horn.position.set(sd*0.36,0.22,0.05);
    horn.rotation.set(0,sd*0.5,sd>0?-0.4:Math.PI+0.4);
    headG.add(horn);
    var eye=new THREE.Mesh(new THREE.SphereGeometry(0.055,8,8),mat(0x14100c,0.4));
    eye.position.set(sd*0.27,0.08,-0.34);headG.add(eye);
  });
  var bell=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8),
    new THREE.MeshStandardMaterial({color:0xd9a441,roughness:0.35,metalness:0.7}));
  bell.position.set(0,-0.62,-0.2);headG.add(bell);
  headG.position.set(0,1.35,-1.25);g.add(headG);
  var blanket=new THREE.Mesh(new THREE.BoxGeometry(1.15,0.16,1.15),mat(0xb23a30,0.95));
  blanket.position.set(0,1.94,0.25);g.add(blanket);
  [-0.42,0.42].forEach(function(px){
    var sack=new THREE.Mesh(new THREE.SphereGeometry(0.36,9,8),mat(0xc9b48a,1));
    sack.position.set(px,1.72,0.25);sack.scale.y=1.15;g.add(sack);
  });
  [[-0.42,-0.72],[0.42,-0.72],[-0.42,0.78],[0.42,0.78]].forEach(function(lp){
    var leg=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.1,0.95,7),fur);
    leg.position.set(lp[0],0.48,lp[1]);g.add(leg);
  });
  var tail=new THREE.Mesh(new THREE.CapsuleGeometry(0.09,0.7,3,7),fur);
  tail.position.set(0,1.15,1.32);tail.rotation.x=0.35;g.add(tail);
  tail.userData.keep=true;
  g.userData={head:headG,tail:tail};
  return g;
}
function makeCart(){
  var g=new THREE.Group();
  var bed=new THREE.Mesh(new THREE.BoxGeometry(1.7,0.5,2.6),mat(0x2e7d6b,0.8));
  bed.position.y=0.95;bed.castShadow=true;g.add(bed);
  var canopy=new THREE.Mesh(new THREE.CylinderGeometry(0.95,0.95,2.2,10,1,false,0,Math.PI),mat(0xf4c542,0.85));
  canopy.rotation.z=Math.PI/2;canopy.rotation.y=Math.PI/2;canopy.position.y=1.85;g.add(canopy);
  var cab=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.9,0.9),mat(0x274156,0.7));
  cab.position.set(0,1.05,-1.55);cab.castShadow=true;g.add(cab);
  [[-0.75,-1.3],[0.75,-1.3],[-0.75,1],[0.75,1]].forEach(function(wp){
    var wheel=new THREE.Mesh(new THREE.CylinderGeometry(0.36,0.36,0.18,12),mat(0x22262a,0.7));
    wheel.rotation.z=Math.PI/2;wheel.position.set(wp[0],0.36,wp[1]);g.add(wheel);
  });
  var crate=new THREE.Mesh(new THREE.BoxGeometry(1.2,0.7,1),mat(0xc9b48a,0.95));
  crate.position.set(0,1.45,0.5);g.add(crate);
  return g;
}
function buildObstacles(ch){
  if(ch.town)return;
  if(ch.theme==='flight')return;
  if(ch.theme==='sunset'){
    for(var k=0;k<4;k++){
      var s3=120+k*150+rand(-26,26),dx3=k%2?rand(13,19):-rand(25,31);
      var yak=makeBuffalo();
      placeSD(yak,s3,dx3,false);
      yak.rotation.y=rand(0,Math.PI*2);
      wanderingYaks.push({g:yak,phase:rng()*10,s:s3});
    }
    return;
  }
  var city=ch.theme==='city';
  var n=city?11:9;
  for(var i=0;i<n;i++){
    var s=150+i*((PATH.L-300)/n)+rand(-30,30),dx=rand(-2.4,2.4);
    var mesh,type;
    if(city){mesh=makeCart();type='cart';}
    else{mesh=makeYak();type='yak';}
    placeSD(mesh,s,dx,false);
    mesh.rotation.y=rand(0,Math.PI*2);
    obstacles.push({s:s,dx:dx,r:city?1.6:1.45,type:type,hit:false,mesh:mesh,phase:rng()*10});
  }
  for(var j=0;j<(city?8:14);j++){
    var s2=170+j*((PATH.L-320)/14)+rand(-24,24),dx2=rand(-2.6,2.6);
    if(s2>PATH.L-70)break;
    var mesh2,type2;
    if(j%2===0){
      mesh2=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.75,1.05),0),mat(0x777c82,1,true));
      mesh2.castShadow=true;type2=city?'crate':'rock';
      if(city){mesh2.geometry=new THREE.BoxGeometry(1.3,1.1,1.3);mesh2.material=mat(0xa8845a,0.95);}
      placeSD(mesh2,s2,dx2,false);mesh2.position.y+=0.55;
      mesh2.rotation.set(rng()*3,rng()*3,rng()*3);
      obstacles.push({s:s2,dx:dx2,r:1.05,type:type2,hit:false,mesh:mesh2,phase:0});
    }else{
      var logG=new THREE.Group();
      var log=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.38,3.6,9),mat(city?0xe8873a:0x6d4c30,1));
      log.rotation.z=Math.PI/2;log.castShadow=true;logG.add(log);
      if(city){var stripe=new THREE.Mesh(new THREE.CylinderGeometry(0.36,0.36,0.7,9),mat(0xf6f1e2,0.9));
        stripe.rotation.z=Math.PI/2;logG.add(stripe);}
      placeSD(logG,s2,dx2,false);logG.position.y+=0.36;
      var p=posAt(s2,dx2,{});logG.rotation.y=Math.atan2(-p.tx,-p.tz)+rand(-0.25,0.25);
      obstacles.push({s:s2,dx:dx2,r:1.25,type:city?'barrier':'log',hit:false,mesh:logG,phase:0});
    }
  }
  if(!city){
    for(var k=0;k<6;k++){
      var s3=rand(60,PATH.L*0.8),dx3=(rng()<0.5?-1:1)*rand(10,20);
      if(dx3<0)dx3=-rand(24,32);
      var yak=makeYak();
      placeSD(yak,s3,dx3,false);
      yak.rotation.y=rand(0,Math.PI*2);
      wanderingYaks.push({g:yak,phase:rng()*10,s:s3});
    }
  }
}

/* ---------- collectibles ---------- */
function flagStripeTexture(){
  var cv=document.createElement('canvas');cv.width=256;cv.height=160;
  var ctx=cv.getContext('2d');
  var cols=['#3a7bd5','#f2f2f2','#d64541','#3f9e4d','#f4c542'];
  cols.forEach(function(c,i){ctx.fillStyle=c;ctx.fillRect(i*52,0,52,160);});
  var tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}
var flagTex=null;
function makeFlagBundle(){
  if(!flagTex)flagTex=flagStripeTexture();
  var g=new THREE.Group();
  var pole=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.045,1.7,6),mat(0x5a4030,1));
  pole.position.y=-0.5;g.add(pole);
  var f=new THREE.Mesh(new THREE.PlaneGeometry(1.05,0.66),
    new THREE.MeshStandardMaterial({map:flagTex,roughness:0.85,side:THREE.DoubleSide,emissive:0xffffff,emissiveMap:flagTex,emissiveIntensity:0.25}));
  f.position.set(0.3,0.28,0);g.add(f);
  flutterFlags.push({m:f,phase:rng()*10,baseY:0.28,local:true,s:0});
  var ring=new THREE.Mesh(new THREE.TorusGeometry(0.62,0.045,8,22),
    new THREE.MeshBasicMaterial({color:0xffd98a,transparent:true,opacity:0.85}));
  ring.rotation.x=Math.PI/2;ring.position.y=-1.25;g.add(ring);
  g.userData.ring=ring;
  return g;
}
function makeTea(){
  var g=new THREE.Group();
  var pot=new THREE.Mesh(new THREE.SphereGeometry(0.42,13,10),
    new THREE.MeshStandardMaterial({color:0xb87333,roughness:0.35,metalness:0.75}));
  pot.scale.y=0.88;pot.castShadow=true;g.add(pot);
  var lid=new THREE.Mesh(new THREE.ConeGeometry(0.24,0.28,11),mat(0xd9a441,0.5));
  lid.position.y=0.42;g.add(lid);
  var spout=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.12,0.55,8),
    new THREE.MeshStandardMaterial({color:0xb87333,roughness:0.35,metalness:0.75}));
  spout.position.set(-0.45,0.18,0);spout.rotation.z=0.9;g.add(spout);
  var ring=new THREE.Mesh(new THREE.TorusGeometry(0.62,0.045,8,22),
    new THREE.MeshBasicMaterial({color:0xa8d94e,transparent:true,opacity:0.9}));
  ring.rotation.x=Math.PI/2;ring.position.y=-0.85;g.add(ring);
  g.userData.ring=ring;
  return g;
}
function buildCollectibles(ch){
  if(ch.town)return;
  var i,s,dx;
  var nFlags=ch.theme==='flight'?16:(ch.theme==='sunset'?14:32);
  for(i=0;i<nFlags;i++){
    s=70+i*((PATH.L-130)/nFlags)+rand(-12,12);
    dx=Math.sin(i*1.7)*rand(1.2,3.1);
    if(i%6===5)dx=(rng()<0.5?-1:1)*rand(6,10);
    var b=makeFlagBundle();
    var p=posAt(s,dx,{});
    var y=ch.theme==='flight'?baseY(s)+34+Math.sin(i)*8:groundY(s,dx)+1.75;
    b.position.set(p.x,y,p.z);addProp(b,s);
    collectibles.push({s:s,dx:dx,y:y,type:'flag',taken:false,mesh:b,phase:rng()*10});
  }
  for(i=0;i<8;i++){
    s=210+i*((PATH.L-320)/8)+rand(-30,30);
    if(s>PATH.L-60)break;
    dx=rand(-2.6,2.6);
    var t=makeTea();
    var p2=posAt(s,dx,{});
    var y2=ch.theme==='flight'?baseY(s)+36:groundY(s,dx)+1.35;
    t.position.set(p2.x,y2,p2.z);addProp(t,s);
    collectibles.push({s:s,dx:dx,y:y2,type:'tea',taken:false,mesh:t,phase:rng()*10});
  }
}

/* ---------- avatars: car / bike / plane (horse spliced below) ---------- */
var avatar=new THREE.Group();scene.add(avatar);
var carG=null,carWheels=[],bikeG=null,bikeWheels=[],bikeRider=null,planeG=null,propeller=null;
function buildCarMesh(){
  var g=new THREE.Group();
  var paint=new THREE.MeshStandardMaterial({color:0xf2f2f2,roughness:0.35,metalness:0.25});
  var body=new THREE.Mesh(new THREE.BoxGeometry(1.9,0.62,4.3),paint);
  body.position.y=0.72;body.castShadow=true;g.add(body);
  var nose=new THREE.Mesh(new THREE.BoxGeometry(1.8,0.45,0.9),paint);
  nose.position.set(0,0.62,-2.35);g.add(nose);
  var cabin=new THREE.Mesh(new THREE.BoxGeometry(1.66,0.72,2.1),
    new THREE.MeshStandardMaterial({color:0x22303c,roughness:0.2,metalness:0.4}));
  cabin.position.set(0,1.36,0.15);cabin.castShadow=true;g.add(cabin);
  var stripe=new THREE.Mesh(new THREE.BoxGeometry(1.94,0.2,4.32),mat(0xb23a30,0.5));
  stripe.position.y=0.52;g.add(stripe);
  var signTex=textBoardTexture(['TAXI'],'#f4c542','#241703','#241703',256,96);
  var sign=new THREE.Mesh(new THREE.BoxGeometry(0.85,0.34,0.3),
    new THREE.MeshStandardMaterial({map:signTex,emissive:0xffffff,emissiveMap:signTex,emissiveIntensity:0.4}));
  sign.position.set(0,1.92,0.15);g.add(sign);
  [-0.62,0.62].forEach(function(px){
    var hl=new THREE.Mesh(new THREE.SphereGeometry(0.14,10,8),
      new THREE.MeshBasicMaterial({color:0xffe9b8}));
    hl.position.set(px,0.72,-2.82);g.add(hl);
    var tl=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.14,0.06),
      new THREE.MeshBasicMaterial({color:0xd64541}));
    tl.position.set(px,0.78,2.17);g.add(tl);
  });
  carWheels=[];
  [[-0.92,-1.55],[0.92,-1.55],[-0.92,1.5],[0.92,1.5]].forEach(function(wp){
    var wheel=new THREE.Group();
    var tyre=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.3,14),mat(0x1c1f22,0.8));
    tyre.rotation.z=Math.PI/2;tyre.castShadow=true;wheel.add(tyre);
    var hub=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.32,10),mat(0xb8bcc0,0.4));
    hub.rotation.z=Math.PI/2;wheel.add(hub);
    wheel.position.set(wp[0],0.42,wp[1]);g.add(wheel);carWheels.push(wheel);
  });
  return g;
}
function buildBikeMesh(){
  var g=new THREE.Group();
  var frameM=mat(0xb23a30,0.45),darkM=mat(0x22262a,0.7);
  bikeWheels=[];
  [[-1.05],[1.05]].forEach(function(wp){
    var wheel=new THREE.Group();
    var tyre=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.13,9,18),darkM);
    tyre.castShadow=true;wheel.add(tyre);
    for(var i=0;i<3;i++){
      var spoke=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.78,0.05),mat(0xb8bcc0,0.4));
      spoke.rotation.z=i*Math.PI/3;wheel.add(spoke);
    }
    wheel.position.set(0,0.5,wp[0]);g.add(wheel);bikeWheels.push(wheel);
  });
  var tank=new THREE.Mesh(new THREE.SphereGeometry(0.34,12,10),frameM);
  tank.position.set(0,1.08,-0.28);tank.scale.set(0.85,0.8,1.7);tank.castShadow=true;g.add(tank);
  var seat=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.14,0.95),darkM);
  seat.position.set(0,1.12,0.48);g.add(seat);
  var engine=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.5,0.8),mat(0x4c4f52,0.5));
  engine.position.set(0,0.62,0.05);g.add(engine);
  var fork=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,1.15,7),mat(0xb8bcc0,0.4));
  fork.position.set(0,0.95,-0.92);fork.rotation.x=0.42;g.add(fork);
  var bars=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.95,7),darkM);
  bars.rotation.z=Math.PI/2;bars.position.set(0,1.42,-0.72);g.add(bars);
  var lamp=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8),new THREE.MeshBasicMaterial({color:0xffe9b8}));
  lamp.position.set(0,1.22,-0.98);g.add(lamp);
  var exhaust=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.1,1.1,8),
    new THREE.MeshStandardMaterial({color:0xb8bcc0,roughness:0.35,metalness:0.8}));
  exhaust.rotation.x=Math.PI/2;exhaust.position.set(0.3,0.55,0.62);g.add(exhaust);
  /* rider */
  bikeRider=new THREE.Group();bikeRider.position.set(0,1.16,0.32);g.add(bikeRider);
  var jacket=mat(0x1f7a8c,0.85),pants=mat(0x33404c,0.9);
  var torso=new THREE.Mesh(new THREE.CapsuleGeometry(0.29,0.5,5,11),jacket);
  torso.position.set(0,0.55,-0.12);torso.rotation.x=0.42;torso.castShadow=true;bikeRider.add(torso);
  var helmet=new THREE.Mesh(new THREE.SphereGeometry(0.28,14,11),mat(0xf4c542,0.4));
  helmet.position.set(0,1.14,-0.34);helmet.castShadow=true;bikeRider.add(helmet);
  var visor=new THREE.Mesh(new THREE.SphereGeometry(0.26,12,9,0,Math.PI*2,0,Math.PI*0.5),mat(0x22303c,0.25));
  visor.position.set(0,1.16,-0.37);visor.rotation.x=0.9;bikeRider.add(visor);
  [-1,1].forEach(function(sd){
    var arm=new THREE.Mesh(new THREE.CapsuleGeometry(0.1,0.52,4,8),jacket);
    arm.position.set(sd*0.36,0.62,-0.52);arm.rotation.x=1.05;arm.rotation.z=sd*0.3;bikeRider.add(arm);
    var thigh=new THREE.Mesh(new THREE.CapsuleGeometry(0.13,0.42,4,9),pants);
    thigh.position.set(sd*0.3,0.02,-0.28);thigh.rotation.x=1.25;bikeRider.add(thigh);
    var shin=new THREE.Mesh(new THREE.CapsuleGeometry(0.1,0.42,4,8),pants);
    shin.position.set(sd*0.32,-0.42,-0.05);bikeRider.add(shin);
  });
  var pack=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.66,0.28),mat(0xe8873a,0.9));
  pack.position.set(0,0.66,0.24);pack.rotation.x=0.42;bikeRider.add(pack);
  return g;
}
function buildPlaneMesh(){
  var g=new THREE.Group();
  var paint=new THREE.MeshStandardMaterial({color:0xf6f1e2,roughness:0.35,metalness:0.2});
  var fus=new THREE.Mesh(new THREE.CapsuleGeometry(0.95,6.4,6,14),paint);
  fus.rotation.x=Math.PI/2;fus.castShadow=true;g.add(fus);
  var belly=new THREE.Mesh(new THREE.CapsuleGeometry(0.9,6,6,12),mat(0xb23a30,0.5));
  belly.rotation.x=Math.PI/2;belly.position.y=-0.28;belly.scale.set(0.96,0.8,1);g.add(belly);
  var cockpit=new THREE.Mesh(new THREE.SphereGeometry(0.82,14,10),
    new THREE.MeshStandardMaterial({color:0x22303c,roughness:0.2,metalness:0.4}));
  cockpit.position.set(0,0.42,-3.5);cockpit.scale.set(0.95,0.75,1.2);g.add(cockpit);
  var wing=new THREE.Mesh(new THREE.BoxGeometry(11.5,0.18,1.7),paint);
  wing.position.set(0,0.72,-0.7);wing.castShadow=true;g.add(wing);
  [-5.4,5.4].forEach(function(px){
    var tip=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.5,1.5),mat(0xb23a30,0.5));
    tip.position.set(px,0.85,-0.7);g.add(tip);
  });
  var tailWing=new THREE.Mesh(new THREE.BoxGeometry(4.2,0.15,1.1),paint);
  tailWing.position.set(0,0.55,3.9);g.add(tailWing);
  var fin=new THREE.Mesh(new THREE.BoxGeometry(0.16,1.9,1.5),mat(0xb23a30,0.5));
  fin.position.set(0,1.35,3.9);fin.castShadow=true;g.add(fin);
  var nameTex=textBoardTexture(['HIMAL AIR'],'#f6f1e2','#b23a30','#b23a30',512,96);
  [-1,1].forEach(function(sd){
    var name=new THREE.Mesh(new THREE.PlaneGeometry(4.6,0.85),
      new THREE.MeshStandardMaterial({map:nameTex,transparent:false,roughness:0.5}));
    name.position.set(sd*0.97,0.18,-0.4);name.rotation.y=sd*Math.PI/2;g.add(name);
    var winStrip=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.34,3.4),mat(0x22303c,0.3));
    winStrip.position.set(sd*0.94,0.48,0.9);g.add(winStrip);
  });
  propeller=new THREE.Group();
  var bladeM=mat(0x2e2018,0.6);
  [0,Math.PI/2].forEach(function(a){
    var blade=new THREE.Mesh(new THREE.BoxGeometry(0.22,3.4,0.07),bladeM);
    blade.rotation.z=a;propeller.add(blade);
  });
  var spinner=new THREE.Mesh(new THREE.ConeGeometry(0.3,0.7,10),mat(0xf4c542,0.4));
  spinner.rotation.x=-Math.PI/2;propeller.add(spinner);
  propeller.position.set(0,0,-4.55);g.add(propeller);
  g.userData.propeller=propeller;
  [[-0.8,1.6],[0.8,1.6],[0,-3.2]].forEach(function(wp){
    var wheel=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.22,11),mat(0x1c1f22,0.8));
    wheel.rotation.z=Math.PI/2;wheel.position.set(wp[0],-1.25,wp[1]);g.add(wheel);
    var strut=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.8,6),mat(0x8a8d90,0.5));
    strut.position.set(wp[0],-0.85,wp[1]);g.add(strut);
  });
  return g;
}
carG=buildCarMesh();carG.visible=false;avatar.add(carG);
bikeG=buildBikeMesh();bikeG.visible=false;avatar.add(bikeG);
planeG=buildPlaneMesh();planeG.visible=false;avatar.add(planeG);

/* ---------- the horse & rider ---------- */
function stripedTexture(){
  var cv=document.createElement('canvas');cv.width=128;cv.height=128;
  var ctx=cv.getContext('2d');
  var cols=['#b23a30','#e8873a','#f4c542','#2e7d6b','#2e6da8','#b23a30'];
  cols.forEach(function(c,i){ctx.fillStyle=c;ctx.fillRect(0,i*22,128,22);});
  ctx.fillStyle='rgba(255,255,255,.85)';
  for(var i=0;i<8;i++)ctx.fillRect(i*16+4,58,8,8);
  var tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}
var horse=new THREE.Group();       /* moves through world, faces -Z */
var horseBody=new THREE.Group();   /* bobbing / rocking */
horse.add(horseBody);avatar.add(horse);
var HORSE=0.86;   /* a hill horse: smaller than the model it was drawn from */
var legs=[],neckG,headG,tailMesh,riderG,reins,earL,earR;
(function buildHorse(){
  var coat=mat(0x7a4a2c,0.75),coatDark=mat(0x5d3820,0.8),maneM=mat(0x2e2018,0.95),hoofM=mat(0x33302c,0.6);
  var body=new THREE.Mesh(new THREE.CapsuleGeometry(0.58,1.45,6,14),coat);
  body.rotation.x=Math.PI/2;body.position.y=1.52;body.castShadow=true;horseBody.add(body);
  var chest=new THREE.Mesh(new THREE.SphereGeometry(0.56,14,12),coat);
  chest.position.set(0,1.5,-0.78);chest.castShadow=true;horseBody.add(chest);
  var rump=new THREE.Mesh(new THREE.SphereGeometry(0.58,14,12),coat);
  rump.position.set(0,1.58,0.8);rump.castShadow=true;horseBody.add(rump);
  var belly=new THREE.Mesh(new THREE.SphereGeometry(0.54,14,12),coatDark);
  belly.position.set(0,1.32,0.05);belly.scale.set(0.95,0.85,1.7);horseBody.add(belly);
  /* white socks marking on rump */
  var blazePatch=new THREE.Mesh(new THREE.SphereGeometry(0.3,10,8),mat(0xf2ead8,0.9));
  blazePatch.position.set(0.42,1.78,0.95);blazePatch.scale.set(0.5,0.8,1);horseBody.add(blazePatch);

  neckG=new THREE.Group();neckG.position.set(0,1.78,-0.92);horseBody.add(neckG);
  var neck=new THREE.Mesh(new THREE.CapsuleGeometry(0.34,0.85,5,12),coat);
  neck.position.set(0,0.42,-0.28);neck.rotation.x=0.72;neck.castShadow=true;neckG.add(neck);
  /* mane slabs down the crest */
  for(var i=0;i<6;i++){
    var mane=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.55,0.34),maneM);
    var t=i/5;
    mane.position.set(0.14,0.95-t*0.78,-0.62+t*0.62);
    mane.rotation.x=0.72;mane.rotation.z=0.18;
    neckG.add(mane);
  }
  headG=new THREE.Group();headG.position.set(0,0.92,-0.72);neckG.add(headG);
  var skull=new THREE.Mesh(new THREE.CapsuleGeometry(0.27,0.5,5,12),coat);
  skull.rotation.x=1.05;skull.castShadow=true;headG.add(skull);
  var muzzle=new THREE.Mesh(new THREE.CapsuleGeometry(0.19,0.34,4,10),coatDark);
  muzzle.position.set(0,-0.34,-0.42);muzzle.rotation.x=1.15;headG.add(muzzle);
  var blaze=new THREE.Mesh(new THREE.BoxGeometry(0.13,0.62,0.05),mat(0xf6f1e2,0.9));
  blaze.position.set(0,-0.05,-0.42);blaze.rotation.x=0.5;headG.add(blaze);
  [-1,1].forEach(function(sd){
    var nostril=new THREE.Mesh(new THREE.SphereGeometry(0.055,8,8),mat(0x241a12,0.7));
    nostril.position.set(sd*0.1,-0.52,-0.58);headG.add(nostril);
    var eye=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,8),mat(0x17110c,0.3));
    eye.position.set(sd*0.24,0.16,-0.2);headG.add(eye);
    var glint=new THREE.Mesh(new THREE.SphereGeometry(0.02,6,6),new THREE.MeshBasicMaterial({color:0xffffff}));
    glint.position.set(sd*0.27,0.2,-0.24);headG.add(glint);
  });
  function ear(sd){
    var e=new THREE.Group();
    var cone=new THREE.Mesh(new THREE.ConeGeometry(0.1,0.34,7),coat);
    cone.position.y=0.15;e.add(cone);
    var inner=new THREE.Mesh(new THREE.ConeGeometry(0.055,0.22,6),mat(0xc98a7a,0.9));
    inner.position.set(0,0.13,-0.04);e.add(inner);
    e.position.set(sd*0.16,0.42,0.14);e.rotation.z=sd*-0.22;e.rotation.x=-0.15;
    headG.add(e);return e;
  }
  earL=ear(-1);earR=ear(1);
  var forelock=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.34,0.1),maneM);
  forelock.position.set(0,0.42,-0.12);forelock.rotation.x=0.5;headG.add(forelock);
  /* bridle */
  var strapM=mat(0xb23a30,0.7);
  var noseband=new THREE.Mesh(new THREE.TorusGeometry(0.21,0.035,7,16),strapM);
  noseband.position.set(0,-0.38,-0.46);noseband.rotation.x=0.45;headG.add(noseband);
  var browband=new THREE.Mesh(new THREE.TorusGeometry(0.28,0.03,7,16),strapM);
  browband.position.set(0,0.18,-0.14);browband.rotation.x=0.5;headG.add(browband);
  var tassel=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.3,8),mat(0xf4c542,0.9));
  tassel.position.set(0,-0.62,-0.4);tassel.rotation.x=Math.PI;headG.add(tassel);

  /* legs: shoulder/hip pivot -> upper -> knee -> lower -> hoof */
  function leg(x,z,front){
    var hip=new THREE.Group();hip.position.set(x,1.32,z);horseBody.add(hip);
    var upper=new THREE.Mesh(new THREE.CapsuleGeometry(front?0.17:0.21,0.52,4,10),coat);
    upper.position.y=-0.34;upper.castShadow=true;hip.add(upper);
    if(!front){
      var thigh=new THREE.Mesh(new THREE.SphereGeometry(0.3,12,10),coat);
      thigh.position.set(0,-0.18,0.08);thigh.scale.set(0.75,1.25,1.1);hip.add(thigh);
    }
    var knee=new THREE.Group();knee.position.y=-0.68;hip.add(knee);
    var lower=new THREE.Mesh(new THREE.CapsuleGeometry(0.105,0.46,4,9),coatDark);
    lower.position.y=-0.3;lower.castShadow=true;knee.add(lower);
    var sock=new THREE.Mesh(new THREE.CylinderGeometry(0.115,0.12,0.2,9),mat(0xf2ead8,0.9));
    sock.position.y=-0.52;knee.add(sock);
    var hoof=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.145,0.14,10),hoofM);
    hoof.position.set(0,-0.66,-0.02);knee.add(hoof);
    legs.push({hip:hip,knee:knee,front:front,side:x<0?-1:1});
  }
  leg(-0.33,-0.78,true);leg(0.33,-0.78,true);
  leg(-0.36,0.82,false);leg(0.36,0.82,false);

  /* tail */
  tailMesh=new THREE.Group();tailMesh.position.set(0,1.92,1.28);horseBody.add(tailMesh);
  var tailCurve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,0,0),new THREE.Vector3(0,-0.45,0.22),
    new THREE.Vector3(0,-0.95,0.3),new THREE.Vector3(0,-1.35,0.22)]);
  var tail=new THREE.Mesh(new THREE.TubeGeometry(tailCurve,10,0.17,8),maneM);
  tail.castShadow=true;tailMesh.add(tail);
  var tailTip=new THREE.Mesh(new THREE.ConeGeometry(0.16,0.5,8),maneM);
  tailTip.scale.set(1.15,1,1.15);tailTip.position.set(0,-1.5,0.2);tailTip.rotation.x=Math.PI;tailMesh.add(tailTip);

  /* saddle blanket, saddle, stirrups, saddle bags */
  var blanketTex=stripedTexture();
  var blanketM=new THREE.MeshStandardMaterial({map:blanketTex,roughness:0.95});
  var blanket=new THREE.Mesh(new THREE.BoxGeometry(1.24,0.1,1.3),blanketM);
  blanket.position.set(0,2.02,0.08);horseBody.add(blanket);
  [-0.63,0.63].forEach(function(px){
    var panel=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.62,1.24),blanketM);
    panel.position.set(px,1.72,0.08);panel.rotation.z=px<0?0.1:-0.1;horseBody.add(panel);
  });
  var saddle=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.18,0.95),mat(0x6d3f22,0.65));
  saddle.position.set(0,2.14,0.05);saddle.castShadow=true;horseBody.add(saddle);
  var pommel=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8),mat(0x8a5a30,0.6));
  pommel.position.set(0,2.28,-0.42);horseBody.add(pommel);
  var cantle=new THREE.Mesh(new THREE.BoxGeometry(0.66,0.3,0.12),mat(0x6d3f22,0.65));
  cantle.position.set(0,2.3,0.5);cantle.rotation.x=-0.25;horseBody.add(cantle);
  [-1,1].forEach(function(sd){
    var strap=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.62,0.09),mat(0x4a2c16,0.8));
    strap.position.set(sd*0.6,1.78,0.05);horseBody.add(strap);
    var stirrup=new THREE.Mesh(new THREE.TorusGeometry(0.13,0.03,6,14),
      new THREE.MeshStandardMaterial({color:0xb8bcc0,roughness:0.35,metalness:0.8}));
    stirrup.position.set(sd*0.73,1.62,-0.08);horseBody.add(stirrup);
    var bag=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.5,0.62),mat(sd<0?0x2e7d6b:0xb23a30,0.9));
    bag.position.set(sd*0.68,1.78,0.72);bag.castShadow=true;horseBody.add(bag);
    var flap=new THREE.Mesh(new THREE.BoxGeometry(0.27,0.16,0.66),mat(0xf4c542,0.9));
    flap.position.set(sd*0.68,2.02,0.72);horseBody.add(flap);
  });
  /* rolled prayer-flag bundle behind saddle */
  var roll=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.14,0.8,10),blanketM);
  roll.rotation.z=Math.PI/2;roll.position.set(0,2.22,0.78);horseBody.add(roll);

  riderG=new THREE.Group();riderG.position.set(0,2.24,0.10);horseBody.add(riderG);   /* whoever sits here: see THE PERSON */
  var joints=[neckG,headG,tailMesh,riderG];
  legs.forEach(function(l){joints.push(l.hip,l.knee);});
  bakeJoints(horseBody,joints);
  reins=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016,0.016,1,5),mat(0x5a2a1c),4);reins.frustumCulled=false;horseBody.add(reins);
  horse.scale.setScalar(HORSE);riderG.scale.setScalar(1/HORSE);riderG.rotation.order='YXZ';
})();


/* ---------- THE PERSON ----------
   js/hero.js makes the figure and moves its limbs. ME is you: it stands in walkerG
   on the ground and in vehicles, and in riderG in the saddle. LOOKS.pick is which
   of the six you are and LOOKS.tint its colour; both are remembered. */
var walkerG=new THREE.Group(),ME=null,LOOKS={pick:'trek',tint:0,key:'jumride-look'};scene.add(walkerG);walkerG.visible=false;
HERO.init(THREE,partGeo,makeTopi);
TOWN.init(THREE,{S0:2000,y:cityY,part:partGeo,inside:insideHouse,phone:/Mobi|Android/i.test(navigator.userAgent)});
try{(function(){var q=JSON.parse(localStorage.getItem(LOOKS.key)||'null');if(q&&HERO.looks.some(function(l){return l.id===q.id;})){LOOKS.pick=q.id;LOOKS.tint=clamp(q.tint|0,0,4);}})();}catch(e){}
function perk(id){return LOOKS.pick===id;}
function wearLook(id,tint){
  LOOKS.pick=id;LOOKS.tint=tint;if(ME)HERO.drop(ME);ME=HERO.make(id,HERO.look(id).sw[tint]);walkerG.add(ME.g);
  try{localStorage.setItem(LOOKS.key,JSON.stringify({id:id,tint:tint}));}catch(e){}
}
wearLook(LOOKS.pick,LOOKS.tint);
/* the places hands and feet go, in the figure's own space (left, right) */
function V2(x,y,z){return [new THREE.Vector3(-x,y,z),new THREE.Vector3(x,y,z)];}
var SEAT={
  ride:{kind:'ride',seat:0.115,lean:-0.10,open:1.5,elbow:0.25,hands:V2(0.10,0.46,-0.43),feet:V2(0.62,-0.43,-0.15)},
  boat:{kind:'boat',seat:0.92,lean:-0.15,open:0.35,elbow:0.6,hands:V2(0.30,1.22,-0.45),feet:V2(0.13,0.72,-0.66)},
  moto:{kind:'moto',seat:0.93,lean:-0.32,open:0.45,elbow:0.8,hands:V2(0.32,1.22,-0.56),feet:V2(0.19,0.50,-0.10)},
  wing:{kind:'wing',seat:0.92,lean:0.10,open:0.10,elbow:0.8,hands:V2(0.34,1.92,-0.08),feet:V2(0.11,0.74,-0.72)}};
function holdTo(P,dy,dz){if(!P.h0)P.h0=P.hands.map(function(v){return v.clone();});P.hands.forEach(function(v,i){v.copy(P.h0[i]);v.y+=dy;v.z+=dz;});return P;}
var _ga=new THREE.Vector3(),_gb=new THREE.Vector3(),_gc=new THREE.Vector3(),_gq=new THREE.Quaternion(),_gm=new THREE.Matrix4(),_gs=new THREE.Vector3(),_ge=new THREE.Euler(),_gu=new THREE.Vector3(0,1,0);

/* ---------- THE HORSE'S LEGS ----------
   Four feet on their own clocks. The clock runs by the distance covered, so a hoof
   on the ground stays where it was put. gaits(v) gives, for a speed, the length of
   one full stride, the part of it a hoof is down, and when each hoof lands
   (left front, right front, left back, right back). */
var HGAIT=[[0,2.0,0.64,[0.25,0.75,0,0.5]],[2.4,2.6,0.60,[0.25,0.75,0,0.5]],[4.2,3.1,0.46,[0.48,0.98,0,0.5]],[8,4.4,0.36,[0.5,1,0,0.5]],[12,5.6,0.28,[0.52,0.74,0,0.24]],[23.5,8.8,0.17,[0.42,0.55,0,0.12]]];
function gaits(v){for(var i=1;i<HGAIT.length-1&&v>HGAIT[i][0];i++);var a=HGAIT[i-1],b=HGAIT[i],k=clamp((v-a[0])/(b[0]-a[0]),0,1);return {length:lerp(a[1],b[1],k),down:lerp(a[2],b[2],k),at:a[3].map(function(q,j){return lerp(q,b[3][j],k);}),gallop:smooth(7.5,12.5,v),trot:smooth(2.8,4.4,v)*(1-smooth(7.5,12,v))};}
/* R: {body,neck,head,tail,legs:[{hip,knee,front}]}, S: its own clock {ph,v,air}. Returns how the seat moves. */
function horseMove(R,S,v,air,dt,t,graze){
  S.v+=(Math.max(0,v)-S.v)*Math.min(1,dt*9);v=S.v;S.air+=((air?1:0)-S.air)*Math.min(1,dt*9);
  var G=gaits(v),on=smooth(0.1,0.9,v),tau=6.2832,g=G.gallop,T=G.trot,b=R.body;S.ph+=v*dt/G.length;var ph=S.ph,a=Math.min(0.70,G.length/HORSE*G.down/2)*on;
  /* two bounces to a stride in a trot, one long rock in a gallop */
  var pitch=on*(g*lerp(0.045,0.085,smooth(12,23,v))*Math.sin(tau*(ph+0.02))+(1-g)*0.012*Math.sin(tau*2*ph));
  b.position.y=on*(-0.05-0.05*g+T*0.055*Math.cos(tau*2*(ph-0.23))+g*lerp(0.07,0.12,smooth(12,23,v))*Math.cos(tau*(ph-0.86)))+0.045*(1-on)+0.008*Math.sin(t*1.5)*(1-on);
  b.rotation.x=pitch*(1-S.air);b.rotation.z=on*(1-g)*(1-T)*0.018*Math.sin(tau*ph);
  for(var i=0;i<4;i++){var L=R.legs[i],u=ph-G.at[i];u-=Math.floor(u);var z,y=0,d=G.down,hz=L.front?-0.78:0.82;
    if(u<d)z=a*(1-2*u/d);else{var w=(u-d)/(1-d);z=-a+2*a*(w*w*(3-2*w));y=Math.sin(Math.PI*Math.pow(w,0.8))*lerp(0.20,L.front?0.52:0.42,Math.max(g,T*0.6))*on;}
    if(S.air>0.01){z=lerp(z,L.front?0.42:-0.55,S.air);y=lerp(y,L.front?0.62:0.36,S.air);}
    if(L.front)z*=1.0;else z-=0.05*on;
    _ga.set(L.x,0.02+y-b.position.y,hz-z);_ge.set(-b.rotation.x,0,-b.rotation.z,'ZYX');_ga.applyEuler(_ge);
    HERO.reach(L.hip,L.knee,0.68,0.73,_ga,L.front?-1:1,1,0,0);}
  R.neck.rotation.x=graze+on*(g*-0.12+(1-g)*0.02+lerp(0.035,0.10,g)*Math.sin(tau*((g>0.5?1:2)*ph+0.55)))+(1-on)*0.03*Math.sin(t*0.9)-S.air*0.12;
  R.head.rotation.x=-graze*0.7+on*(0.10*g+0.03*Math.sin(tau*ph+1.1))+(1-on)*0.04*Math.sin(t*0.7);
  R.tail.rotation.z=Math.sin(t*2.1)*(0.22-0.12*on)+Math.sin(tau*ph)*0.07*on;R.tail.rotation.x=on*(-0.18-0.42*g)+(1-on)*Math.sin(t*1.3)*0.08+0.05*Math.sin(tau*ph+2)*on;
  /* the seat: the rider rises to the trot, and stands a little out of the saddle in a gallop */
  return {up:on*(T*0.045*(1+Math.cos(tau*(ph-0.23)))+g*(0.05-0.035*Math.cos(tau*(ph-0.80)))),lean:on*(-0.06*T-g*lerp(0.22,0.42,smooth(12,23,v))),give:on*(g*0.07*Math.sin(tau*(ph+0.55))+(1-g)*0.012*Math.sin(tau*2*ph)),G:G,on:on};
}
function hoofCount(S){var G=gaits(S.v),n=0;for(var i=0;i<4;i++)n+=Math.floor(S.ph-G.at[i])+2;return n;}
/* put a person in the saddle: hands to the reins, feet to the stirrups */
function seatRider(h,q,dt,turn){
  var P=SEAT.ride;P.seat=0.115+q.up;P.lean=-0.10+q.lean;P.turn=turn;P.roll=0;holdTo(P,q.up*0.4+q.lean*0.10,q.lean*0.38-q.give);HERO.move(h,P,dt);
}
function reinTo(R,h,rider){ /* two lines from the fists, past the neck, to the bit */
  var m=R.reins;if(!m)return;m.visible=true;R.body.updateMatrixWorld(true);_gm.copy(R.body.matrixWorld).invert();
  for(var i=0;i<2;i++){var sd=i?1:-1;
    if(rider){_ga.set(0,-0.085,-0.01);h.J[i?'haR':'haL'].localToWorld(_ga).applyMatrix4(_gm);}else _ga.set(sd*0.12,2.38,-0.42);
    _gc.set(sd*0.21,-0.36,-0.42);R.head.localToWorld(_gc).applyMatrix4(_gm);_gb.set(sd*0.37,0.42,-0.26);R.neck.localToWorld(_gb).applyMatrix4(_gm);
    [[_ga,_gb],[_gb,_gc]].forEach(function(q,j){_gs.copy(q[1]).sub(q[0]);var l=_gs.length();_gq.setFromUnitVectors(_gu,_gs.normalize());_gs.copy(q[0]).add(q[1]).multiplyScalar(0.5);m.setMatrixAt(i*2+j,_rm.compose(_gs,_gq,_rs.set(1,l,1)));});}
  m.instanceMatrix.needsUpdate=true;
}
var _rm=new THREE.Matrix4(),_rs=new THREE.Vector3(),HR=null,GAIT={ph:0,v:0,air:0},SEATED={up:0,lean:0,give:0};
function horseRig(){return HR=HR||{body:horseBody,neck:neckG,head:headG,tail:tailMesh,reins:reins,legs:legs.map(function(l){return {hip:l.hip,knee:l.knee,front:l.front,x:l.hip.position.x};})};}
/* ---- you, once a frame, after everything else has its place ---- */
var PICK={turn:0,want:0,face:null};
function pickLook(id,tint,quiet){
  var L=HERO.look(id);wearLook(L.id,tint||0);PICK.want=0.0;if(!quiet){PICK.turn=-2.6;state.waveT=1.8;heroVoice();}
  $('whoName').textContent=L.name;$('whoNe').textContent=L.ne;$('whoLine').textContent=L.line;$('whoPerk').textContent=L.perk;
  [].forEach.call($('whoList').children,function(b){var on=b.dataset.id===L.id;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  var c=$('whoTint');while(c.firstChild)c.removeChild(c.firstChild);
  L.sw.forEach(function(q,i){var b=document.createElement('button');b.type='button';b.style.background='#'+('00000'+q.toString(16)).slice(-6);b.className=i===LOOKS.tint?'on':'';b.setAttribute('aria-label','Colour '+(i+1));b.addEventListener('click',function(){var turn=PICK.want;pickLook(L.id,i,true);PICK.want=turn;tone(520+i*60,0.08,'sine',0.05);});c.appendChild(b);});
}
var PITCH={swag:1.04,trad:0.86,trek:1.0,hero:0.93,bike:0.9,monk:0.80};
function heroVoice(){initAudio();withClip('hello1m',function(buf){playBuf(buf,1.4,PITCH[LOOKS.pick],0);});}
function nextLook(n){var i=0;HERO.looks.forEach(function(l,k){if(l.id===LOOKS.pick)i=k;});pickLook(HERO.looks[(i+n+HERO.looks.length)%HERO.looks.length].id,0);}
(function(){
  HERO.looks.forEach(function(l){var b=document.createElement('button');b.type='button';b.dataset.id=l.id;b.textContent=l.name;b.addEventListener('click',function(){pickLook(l.id,l.id===LOOKS.pick?LOOKS.tint:0);});$('whoList').appendChild(b);});
  $('whoPrev').addEventListener('click',function(){nextLook(-1);});$('whoNext').addEventListener('click',function(){nextLook(1);});
  var o=$('sunsetStart'),x=null;   /* drag to turn the person round */
  o.addEventListener('pointerdown',function(e){if(e.target!==o)return;x=e.clientX;o.setPointerCapture(e.pointerId);});
  o.addEventListener('pointermove',function(e){if(x===null)return;PICK.want+=(e.clientX-x)*0.012;x=e.clientX;});
  ['pointerup','pointercancel'].forEach(function(n){o.addEventListener(n,function(){x=null;});});
})();
var POSE=null;   /* set by whatever you sit in: one of SEAT */
function heroFrame(dt,t){
  var inSaddle=state.ride==='horse'&&state.mounted&&state.hopT<=0&&!state.veh,home=inSaddle?riderG:walkerG,eyes=eyesOn();
  if(ME.g.parent!==home)home.add(ME.g);
  riderG.visible=state.mounted;['neck','head'].forEach(function(k){ME.J[k].visible=!eyes;});
  if(state.ride!=='horse')return;
  state.waveT=Math.abs(state.speed)>0.4?0:Math.max(0,(state.waveT||0)-dt);
  if(inSaddle){seatRider(ME,SEATED,dt,steer());if(horse.visible)reinTo(horseRig(),ME,true);}
  else{
    if(horse.visible)reinTo(horseRig(),ME,false);if(!walkerG.visible)return;
    if(POSE){holdTo(POSE,POSE.dy||0,POSE.dz||0);HERO.move(ME,POSE,dt);}
    else{var hop=state.hopT>0,flat=isCity()&&state.grounded&&!hop&&!state.fly&&!(state.foot>groundY(state.s,state.dx)+0.05)&&state.mode==='playing',b=flat?footY():0,c=Math.cos(state.rel),s=Math.sin(state.rel);
      HERO.move(ME,{v:hop||state.mode==='title'?0:state.speed,air:hop?1:state.grounded?0:1,turn:state.mode==='playing'?steer():0,wave:state.waveT,
        ground:flat?function(x,f){return cityY(state.dx+f*s+x*c,state.s-CITY_S0+f*c-x*s)-b;}:null},dt);}
  }
}

/* ---------- particles ---------- */
var PMAX=420;
var pGeo=new THREE.BufferGeometry();
var pPos=new Float32Array(PMAX*3),pCol=new Float32Array(PMAX*3);
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
var spriteCv=document.createElement('canvas');spriteCv.width=spriteCv.height=64;
var sctx=spriteCv.getContext('2d');
var grad=sctx.createRadialGradient(32,32,2,32,32,30);
grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(1,'rgba(255,255,255,0)');
sctx.fillStyle=grad;sctx.fillRect(0,0,64,64);
var spriteTex=new THREE.CanvasTexture(spriteCv);
var points=new THREE.Points(pGeo,new THREE.PointsMaterial({size:0.34,map:spriteTex,vertexColors:true,transparent:true,depthWrite:false,opacity:0.95}));
points.frustumCulled=false;scene.add(points);
var particles=[];
for(var pi=0;pi<PMAX;pi++){particles.push({life:0,x:0,y:-100,z:0,vx:0,vy:0,vz:0,g:0});pPos[pi*3+1]=-100;}
var pCursor=0;
function spawnParticles(x,y,z,count,colorHex,spread,up,life,grav){
  var c=new THREE.Color(colorHex);
  for(var i=0;i<count;i++){
    var p=particles[pCursor];pCursor=(pCursor+1)%PMAX;
    p.x=x;p.y=y;p.z=z;
    p.vx=rand(-spread,spread);p.vz=rand(-spread,spread);p.vy=rand(up*0.4,up);
    p.life=life*rand(0.6,1.15);p.maxLife=p.life;p.g=grav;
    var idx=particles.indexOf(p);
    pCol[idx*3]=c.r;pCol[idx*3+1]=c.g;pCol[idx*3+2]=c.b;
  }
  pGeo.attributes.color.needsUpdate=true;
}
function updateParticles(dt){
  for(var i=0;i<PMAX;i++){
    var p=particles[i];
    if(p.life>0){
      p.life-=dt;p.vy-=p.g*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      if(p.life<=0)p.y=-100;
    }
    pPos[i*3]=p.x;pPos[i*3+1]=p.y;pPos[i*3+2]=p.z;
  }
  pGeo.attributes.position.needsUpdate=true;
}
/* snowfall high up */
var SNOW=500,snowPos=new Float32Array(SNOW*3);
for(var si=0;si<SNOW;si++){snowPos[si*3]=rand(-45,45);snowPos[si*3+1]=rand(0,42);snowPos[si*3+2]=rand(-45,45);}
var snowGeo=new THREE.BufferGeometry();
snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));
var snowMat=new THREE.PointsMaterial({size:0.3,map:spriteTex,color:0xffffff,transparent:true,opacity:0,depthWrite:false});
var snow=new THREE.Points(snowGeo,snowMat);snow.frustumCulled=false;scene.add(snow);


/* ---------- audio ---------- */
/* ================= LIFE =================
   People, animals and traffic. LIFE.list holds plain records (where, which way,
   how fast); lifeSim moves them along the real streets and never touches a
   mesh. lifeDraw puts each record into one shared shape per kind, so a whole
   street of people costs a handful of draws. They live in a ring around you:
   whoever is left behind turns up again somewhere ahead. */
var LINES={ /* [Nepali, meaning]. The owner checks these. */
  hello:[['नमस्ते!','Hello!'],['नमस्ते दाइ!','Hello, brother!'],['नमस्ते, सन्चै?','Hello, all well?']],
  town:[['घोडा त राम्रो छ!','What a fine horse!'],['कता हिँडेको?','Where are you off to?'],['चिया खाने?','Tea?'],['आज हिमाल खुलेको छ!','The mountains are clear today!'],['बिस्तारै है!','Slowly, please!'],['आऊ, बस न।','Come, sit down.'],['आज त गर्मी छ है।','Warm today, isn’t it.']],
  kid:[['दाइ, एक फन्को!','Give me a ride!'],['घोडा! घोडा!','Horse! Horse!'],['बाई बाई!','Bye bye!']],
  hill:[['बिस्तारै, बिस्तारै।','Slowly, slowly.'],['अब टाढा छैन।','Not far now.'],['पानी पिउँदै जानू है।','Keep drinking water.'],['माथि हिउँ परेको छ।','There is snow higher up.']],
  trekker:[['Namaste!',''],['Is this the way to base camp?',''],['Did you see Fishtail this morning?',''],['My legs!','']],
  monk:[['टाशी देलेक।','Good luck and peace.']]
};
/* people talking to each other; one line each in turn. Spoken ids: talk1a, talk1b, ... in the order written here */
var CHATS={
  talk:[[['सन्चै हुनुहुन्छ?','Are you well?'],['सन्चै छु, तपाईंलाई?','I am well, and you?'],['मलाई पनि सन्चै।','I am well too.']],
    [['खाना खानुभयो?','Have you eaten?'],['खाएँ, तपाईंले नि?','I have, and you?'],['अब खान्छु।','I am about to.']],
    [['आज ताल कति शान्त छ!','How calm the lake is today!'],['हो नि, डुङ्गा चढौँ न।','It is. Let’s take a boat.'],['भोलि जाऔँ।','Let’s go tomorrow.']],
    [['माछापुच्छ्रे देख्नुभयो?','Did you see Machhapuchhre?'],['देखेँ, आज साह्रै राम्रो छ।','I did. It is so beautiful today.']],
    [['सुन्तला कति हो?','How much are the oranges?'],['किलोको सय रुपैयाँ।','A hundred rupees a kilo.'],['अलि घटाउनुस् न।','Make it a little less.'],['हुन्छ, लिनुस्।','All right, take them.']],
    [['छोरा कहाँ छ?','Where is your son?'],['स्कुल गएको छ।','He is at school.']],
    [['एक कप चिया पिऔँ न।','Let’s have a cup of tea.'],['हुन्छ, जाऔँ।','Yes, let’s go.']],
    [['भोलि पानी पर्छ होला।','It may rain tomorrow.'],['पर्दैन होला, आकाश खुलेको छ।','I don’t think so. The sky is clear.']]],
  play:[[['ऊ त्यहाँ प्याराग्लाइडर!','Look, a paraglider!'],['खोइ? खोइ?','Where? Where?'],['ऊ माथि!','Up there!']],[['मलाई समात त!','Catch me!'],['पर्ख, म आउँदै छु!','Wait, I’m coming!']]],
  trip:[[['Which café has the best view?',''],['The little one by the water.',''],['Let’s go there, then!','']],[['How far is Sarangkot?',''],['Two hours up, if we go slowly.','']],[['I could stay here forever.',''],['You said that yesterday.','']]]
};
var CALLS=[['चिया, तातो चिया!','Tea, hot tea!'],['सुन्तला लिनुस्, सुन्तला!','Oranges, buy oranges!'],['डुङ्गा चढ्ने हो?','Want a boat ride?']];
var LIFE={chat:null,far:2,list:[],cols:[],kinds:null,say:null,sayWait:4,birds:null,smoke:null,lights:null,fill:0,near:0,engine:null};
var LK={man:0,woman:1,kid:2,trekker:3,doko:4,monk:5,moto:6,taxi:7,bus:8,van:9,dog:10,cow:11,hen:12,goat:13,boat:14,sitm:15,sitw:16};
/* ---- shapes: boxes and balls baked into one, with limbs the graphics card swings ---- */
function lifeGeo(parts){ /* [geo,colour,x,y,z,sx,sy,sz,{l:[pivotY,pivotZ,swing],t:tinted,rx,rz,flat}] */
  var g=partGeo(parts.map(function(p){var o=p[8]||{};return [p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],o.flat,o.rx,o.rz];})),n=g.attributes.position.count,L=new Float32Array(n*3),T=new Float32Array(n),k=0;
  parts.forEach(function(p){var o=p[8]||{},c=p[0].index?p[0].index.count:p[0].attributes.position.count,l=o.l||[0,0,0];for(var i=0;i<c;i++,k++){L[k*3]=l[0];L[k*3+1]=l[1];L[k*3+2]=l[2];T[k]=o.t?1:0;}});
  g.setAttribute('limb',new THREE.BufferAttribute(L,3));g.setAttribute('tint',new THREE.BufferAttribute(T,1));return g;
}
function lifeMat(){
  var m=new THREE.MeshLambertMaterial({vertexColors:true});
  m.onBeforeCompile=function(s){s.vertexShader='attribute vec3 limb;attribute float tint;attribute vec2 mv;\n'+s.vertexShader
    .replace('#include <color_vertex>','vColor.rgb=color.rgb;\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb*=mix(vec3(1.),instanceColor.rgb,tint);\n#endif')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nif(limb.z!=0.){float a=limb.z*sin(mv.x)*mv.y,c=cos(a),q=sin(a);vec2 r=transformed.yz-limb.xy;transformed.yz=limb.xy+vec2(r.x*c-r.y*q,r.x*q+r.y*c);}\ntransformed.y+=abs(cos(mv.x))*.035*mv.y;');};
  m.customProgramCacheKey=function(){return 'life';};return m;
}
function lifeKinds(){
  var B=new THREE.BoxGeometry(1,1,1),S=new THREE.SphereGeometry(0.5,9,7),C=new THREE.CylinderGeometry(0.5,0.5,1,8),T=new THREE.CylinderGeometry(0.34,0.5,1,9),K=new THREE.ConeGeometry(0.5,1,8),I=new THREE.IcosahedronGeometry(0.5,1),W=new THREE.CylinderGeometry(0.5,0.5,1,12).rotateZ(Math.PI/2);
  var skin=0xb07a52,hair=0x17120e;
  function legs(q,c,shoe,h){[-1,1].forEach(function(s){var o={l:[h,0,s*0.62]};q.push([C,c,s*0.11,h*0.54,0,0.19,h*0.92,0.2,o],[B,shoe,s*0.11,0.05,0.05,0.13,0.1,0.28,o]);});}
  function arms(q,c,y,tint){[-1,1].forEach(function(s){var o={l:[y,0,-s*0.5],t:tint};q.push([C,c,s*0.31,y-0.26,0,0.14,0.56,0.14,o],[S,skin,s*0.31,y-0.57,0,0.14,0.14,0.14,{l:[y,0,-s*0.5]}]);});}
  function head(q,y,hc){q.push([S,hc,0,y+0.03,-0.03,0.42,0.42,0.42],[S,skin,0,y,0.03,0.38,0.42,0.38],[S,0x17110c,-0.07,y+0.03,0.21,0.05,0.05,0.04],[S,0x17110c,0.07,y+0.03,0.21,0.05,0.05,0.04]);}
  var man=[];legs(man,0x4c4a4c,0x2c2220,0.88);man.push([T,0xffffff,0,1.18,0,0.56,0.68,0.4,{t:1}],[B,0x3b3f49,0,1.2,0.03,0.44,0.5,0.36]);arms(man,0xffffff,1.48,1);head(man,1.78,hair);
  man.push([T,0xc7422e,0,2.0,-0.01,0.42,0.17,0.42],[T,0xf0e6d0,0,1.95,-0.01,0.43,0.05,0.43],[T,0x2f6f8f,0,2.05,-0.01,0.38,0.05,0.38]);
  var woman=[[T,0xffffff,0,0.52,0,0.86,0.98,0.8,{t:1}],[C,0xe8b23a,0,0.08,0,0.86,0.07,0.8],[S,0xffffff,0,1.22,0,0.5,0.72,0.42,{t:1}],[S,0x2f7a4d,0,1.44,0.02,0.56,0.3,0.46]];arms(woman,0xffffff,1.44,1);head(woman,1.74,hair);woman.push([S,hair,0,1.74,-0.23,0.2,0.24,0.18]);
  var kid=[];legs(kid,0x2c3c66,0x1c1a1c,0.6);kid.push([T,0x9cc4e8,0,0.84,0,0.42,0.5,0.32],[B,0xc7422e,0,0.9,-0.21,0.34,0.4,0.18]);[-1,1].forEach(function(s){kid.push([C,0x9cc4e8,s*0.23,0.82,0,0.1,0.42,0.1,{l:[1.02,0,-s*0.7]}]);});head(kid,1.24,hair);
  var trek=[];legs(trek,0x6a6250,0x5a3a26,0.88);trek.push([T,0xffffff,0,1.18,0,0.54,0.7,0.4,{t:1}],[B,0xffffff,0,1.26,-0.34,0.44,0.74,0.32,{t:1}],[C,0x3f8f55,0,1.7,-0.34,0.24,0.46,0.24,{rz:Math.PI/2}],[B,0x2a2a2e,0,0.98,-0.34,0.46,0.12,0.34]);arms(trek,0xffffff,1.48,1);head(trek,1.78,0x6a4a2a);trek.push([C,0xd8c49a,0,1.97,0,0.62,0.04,0.62],[S,0xd8c49a,0,1.98,0,0.42,0.26,0.42]);
  [-1,1].forEach(function(s){trek.push([C,0x8a8a90,s*0.36,0.62,0.28,0.03,1.2,0.03,{l:[1.48,0,-s*0.5]}]);});
  var doko=[];legs(doko,0x5a4c40,0x3a2a20,0.84);doko.push([T,0xffffff,0,1.14,0.04,0.54,0.66,0.4,{t:1,rx:0.16}],[new THREE.CylinderGeometry(0.5,0.26,1,9),0xb08a50,0,1.36,-0.42,0.8,0.86,0.72],[S,0x5d8a3a,0,1.84,-0.42,0.86,0.5,0.8,{flat:1}],[B,0xe8dcc0,0,1.86,0.02,0.44,0.06,0.42]);arms(doko,0xffffff,1.42,1);head(doko,1.72,hair);
  var monk=[[T,0x7a2430,0,0.62,0,0.8,1.2,0.72],[S,0x7a2430,0,1.24,0,0.56,0.74,0.46],[S,0xe0a030,0.08,1.36,0.04,0.5,0.42,0.44]];arms(monk,0x7a2430,1.46);head(monk,1.76,0x3a2c24);
  function sat(w){ /* sitting at a table, one hand on a cup */
    var q=[],hc=w?hair:0x2a1c14;[-1,1].forEach(function(s){q.push([C,w?0xffffff:0x4c4a4c,s*0.12,0.5,0.2,0.2,0.5,0.2,{rx:Math.PI/2,t:w}],[C,w?0xffffff:0x4c4a4c,s*0.12,0.26,0.42,0.17,0.5,0.17,{t:w}],[B,0x2c2220,s*0.12,0.05,0.47,0.13,0.1,0.27]);});
    q.push([S,0xffffff,0,0.86,0,0.52,0.8,0.42,{t:1}]);if(w)q.push([S,0x2f7a4d,0,1.08,0.02,0.56,0.3,0.44]);else q.push([B,0x3b3f49,0,0.86,0.04,0.42,0.46,0.36]);
    q.push([C,0xffffff,-0.3,0.88,0.06,0.13,0.5,0.13,{t:1,rx:-0.5}],[C,0xffffff,0.3,0.96,0.14,0.13,0.44,0.13,{t:1,rx:-1.2,l:[1.1,0,0.5]}],[S,skin,0.28,0.88,0.36,0.13,0.13,0.13,{l:[1.1,0,0.5]}],[C,0xf4efe4,0.27,0.93,0.43,0.1,0.12,0.1,{l:[1.1,0,0.5]}]);
    head(q,1.38,hc);if(w)q.push([S,hair,0,1.38,-0.23,0.2,0.24,0.18]);else q.push([T,0xc7422e,0,1.6,-0.01,0.42,0.17,0.42],[T,0xf0e6d0,0,1.55,-0.01,0.43,0.05,0.43]);return q;}
  function wheels(q,x,z,r,w){z.forEach(function(Z){(x?[-x,x]:[0]).forEach(function(X){q.push([W,0x1b1b1d,X,r,Z,w,r*2,r*2],[W,0x9a9a9e,X*1.01,r,Z,w*1.04,r*0.9,r*0.9]);});});}
  var moto=[];wheels(moto,0,[-0.66,0.66],0.31,0.12);
  moto.push([B,0xffffff,0,0.74,0.12,0.3,0.26,0.56,{t:1}],[B,0x1c1c20,0,0.8,-0.36,0.28,0.12,0.76],[B,0x3a3a40,0,0.46,0.02,0.26,0.36,0.5],[C,0x9a9a9e,0,0.72,0.56,0.07,0.86,0.07,{rx:-0.36}],[B,0x222226,0,1.08,0.42,0.66,0.05,0.05],[S,0xfff2cc,0,0.9,0.66,0.2,0.2,0.16],[B,0xc22a20,0,0.76,-0.76,0.16,0.08,0.05],
    [T,0x4a6a8f,0,1.22,-0.2,0.48,0.62,0.38,{rx:0.14}],[S,0xc7422e,0,1.74,-0.12,0.42,0.42,0.44],[B,0x16181c,0,1.73,0.08,0.32,0.15,0.08]);
  var motoBare=moto.length-3;
  [-1,1].forEach(function(s){moto.push([C,0x3a3f4c,s*0.2,0.78,0.02,0.17,0.62,0.17,{rx:1.15}],[C,0x3a3f4c,s*0.22,0.48,0.26,0.14,0.5,0.14],[C,0x4a6a8f,s*0.3,1.22,0.1,0.12,0.62,0.12,{rx:-1.05}]);});
  function car(h,bodyC){var q=[];wheels(q,0.68,[-1.15,1.2],0.31,0.18);q.push([B,bodyC,0,0.62,0,1.5,0.5,3.6,{t:1}],[B,bodyC,0,1.02,-0.15,1.42,0.34,2.5,{t:1}],[B,0x20303a,0,1.18,-0.2,1.36,h,2.2],[B,bodyC,0,1.18+h/2,-0.25,1.34,0.08,1.9,{t:1}],[B,0xfff2cc,-0.5,0.68,1.81,0.3,0.16,0.04],[B,0xfff2cc,0.5,0.68,1.81,0.3,0.16,0.04],[B,0xc22a20,-0.56,0.72,-1.81,0.22,0.18,0.04],[B,0xc22a20,0.56,0.72,-1.81,0.22,0.18,0.04],[B,0x2a2a2e,0,0.42,1.8,1.5,0.16,0.12],[B,0x2a2a2e,0,0.42,-1.8,1.5,0.16,0.12]);return q;}
  var taxi=car(0.5,0xffffff);taxi.push([B,0xf4c542,0,1.56,-0.1,0.5,0.16,0.2]);
  var van=[];wheels(van,0.72,[-1.3,1.35],0.33,0.18);van.push([B,0xffffff,0,1.12,0,1.62,1.42,4.1,{t:1}],[B,0x20303a,0,1.45,-0.15,1.66,0.5,3.3],[B,0x20303a,0,1.42,2.03,1.36,0.56,0.06],[B,0xf4c542,0,0.92,0,1.65,0.12,4.12],[B,0xfff2cc,-0.55,0.72,2.07,0.28,0.18,0.04],[B,0xfff2cc,0.55,0.72,2.07,0.28,0.18,0.04],[B,0xc22a20,-0.62,0.8,-2.07,0.2,0.24,0.04],[B,0xc22a20,0.62,0.8,-2.07,0.2,0.24,0.04],[B,0x8a5a34,0,1.95,-0.3,1.2,0.26,1.6],[B,0x2f6fb0,-0.2,2.1,-0.2,0.6,0.24,0.7]);
  var bus=[];wheels(bus,1,[-2.6,2.5],0.48,0.28);bus.push([B,0xffffff,0,1.75,0,2.3,2.3,8.6,{t:1}],[B,0x20303a,0,2.15,-0.3,2.34,0.8,7.2],[B,0x20303a,0,2.1,4.3,2,0.95,0.08],[B,0xf4c542,0,1.45,0,2.35,0.16,8.62],[B,0xc7422e,0,1.2,0,2.35,0.2,8.62],[B,0xc7422e,0,2.95,4.15,2.2,0.34,0.4],[B,0xffffff,0,2.95,4.37,1.5,0.2,0.04],[B,0xfff2cc,-0.8,1.0,4.32,0.36,0.26,0.05],[B,0xfff2cc,0.8,1.0,4.32,0.36,0.26,0.05],[B,0xc22a20,-0.9,1.1,-4.32,0.26,0.3,0.05],[B,0xc22a20,0.9,1.1,-4.32,0.26,0.3,0.05],[B,0x9a9a9e,0,3.0,-0.8,1.9,0.08,5],[B,0x8a5a34,-0.3,3.2,-1.6,1,0.36,1.4],[B,0x3f8f55,0.3,3.2,0.2,0.9,0.36,1.1],[B,0x2a2a2e,0,0.66,4.3,2.3,0.22,0.16]);
  for(var i=0;i<6;i++)bus.push([B,[0x2f6fb0,0xf3f0e6,0xc7422e,0x3f8f55,0xf4c542,0xe8873a][i],-0.9+i*0.36,2.62,4.36,0.3,0.16,0.03]);
  function beast(o){var q=[],b=o.t?0xffffff:o.c,L=o.leg;[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(function(e,i){q.push([C,o.lc||b,e[0]*o.w*0.32,L*0.5,e[1]*o.len*0.36,o.lw,L,o.lw,{l:[L,e[1]*o.len*0.36,(i===0||i===3?1:-1)*0.5],t:o.t}]);});
    q.push([S,b,0,L+o.h*0.38,0,o.w,o.h,o.len*1.14,{t:o.t}],[S,b,0,L+o.h*0.45,o.len*0.3,o.w*0.92,o.h*0.96,o.len*0.5,{t:o.t}]);return q;}
  var dog=beast({t:1,w:0.3,h:0.32,len:0.7,leg:0.32,lw:0.08});dog.push([S,0xffffff,0,0.68,0.44,0.24,0.24,0.28,{t:1}],[S,0xffffff,0,0.63,0.6,0.12,0.11,0.2,{t:1}],[S,0x17110c,0,0.65,0.7,0.06,0.05,0.05],[K,0xffffff,-0.08,0.82,0.42,0.09,0.14,0.06,{t:1}],[K,0xffffff,0.08,0.82,0.42,0.09,0.14,0.06,{t:1}],[C,0xffffff,0,0.68,-0.46,0.06,0.32,0.06,{t:1,rx:-0.7}],[S,0x17110c,-0.06,0.72,0.55,0.035,0.035,0.03],[S,0x17110c,0.06,0.72,0.55,0.035,0.035,0.03]);
  var cow=beast({t:1,w:0.72,h:0.86,len:1.7,leg:0.72,lw:0.17});cow.push([S,0xffffff,0,1.34,0.86,0.5,0.52,0.4,{t:1}],[S,0xffffff,0,1.34,1.14,0.34,0.4,0.62,{t:1}],[S,0x4a3a34,0,1.24,1.4,0.24,0.2,0.18],[K,0xd8ceb8,-0.17,1.6,1.02,0.08,0.3,0.08,{rz:0.5}],[K,0xd8ceb8,0.17,1.6,1.02,0.08,0.3,0.08,{rz:-0.5}],[S,0xffffff,-0.25,1.42,0.98,0.24,0.1,0.1,{t:1}],[S,0xffffff,0.25,1.42,0.98,0.24,0.1,0.1,{t:1}],[C,0xffffff,0,0.98,-0.98,0.06,0.8,0.06,{t:1,rx:-0.1}],[S,0x2a2420,0,0.6,-1.02,0.12,0.2,0.12],[S,0x17110c,-0.15,1.42,1.26,0.05,0.06,0.05],[S,0x17110c,0.15,1.42,1.26,0.05,0.06,0.05],[S,0xffffff,0,1.48,0.4,0.36,0.34,0.4,{t:1}]);
  var hen=[[S,0xffffff,0,0.26,0,0.24,0.26,0.36,{t:1}],[K,0xffffff,0,0.38,-0.2,0.2,0.3,0.16,{t:1,rx:-0.6}],[C,0xe0a030,-0.05,0.08,0,0.025,0.16,0.025],[C,0xe0a030,0.05,0.08,0,0.025,0.16,0.025]],pk={l:[0.3,0.06,0.9]};hen.push([C,0xffffff,0,0.4,0.15,0.09,0.24,0.09,{l:pk.l,t:1}],[S,0xffffff,0,0.52,0.18,0.12,0.12,0.13,{l:pk.l,t:1}],[K,0xe0a030,0,0.51,0.27,0.04,0.09,0.04,{l:pk.l,rx:1.5}],[S,0xc22a20,0,0.6,0.18,0.03,0.09,0.1,{l:pk.l}]);
  var goat=beast({t:1,w:0.36,h:0.44,len:0.9,leg:0.42,lw:0.08});goat.push([S,0xffffff,0,0.86,0.5,0.2,0.4,0.22,{t:1}],[S,0xffffff,0,1.02,0.62,0.18,0.2,0.34,{t:1}],[K,0x6a5c48,-0.06,1.2,0.5,0.05,0.24,0.05,{rx:-0.4}],[K,0x6a5c48,0.06,1.2,0.5,0.05,0.24,0.05,{rx:-0.4}],[K,0xe8e0d0,0,0.88,0.7,0.07,0.16,0.06,{rx:Math.PI}]);
  var cloth=[0xb3263a,0xc7422e,0x9b2a5c,0xe0a32e,0x3f8f8a,0x7a3b87,0x2e6da8],shirt=[0xcfc3a6,0x8a8f98,0x5f6f86,0xe8e2d2,0x9a6a4a,0x6f8a5c],bright=[0xe05a2a,0x2e8fc0,0x3fa060,0xe8b23a,0xb53a6a,0x5a5fb0];
  LIFE.parts={};LIFE.parts[LK.moto]=moto;LIFE.parts[LK.taxi]=taxi;LIFE.motoBare=motoBare;
  return [[man,shirt,34],[woman,cloth,36],[kid,null,16],[trek,bright,30],[doko,shirt.concat(cloth),12],[monk,null,5],[moto,[0xb23a30,0x23272e,0x2e6da8,0xe8e2d2],10],[taxi,[0xf3f1ea,0xf3f1ea,0xe8e2d2],6],[bus,[0x2e8f9a,0x3f8f55,0x3a66b0,0xe0762a],3],[van,[0xe8e2d2,0x3f8f8a,0xf3f1ea],4],[dog,[0xb98a5a,0x3a302a,0xe0d2b8,0x8a6040],7],[cow,[0xe8dcc6,0x6a4a34,0xb9a184,0x2f2a28],4],[hen,[0xb5562a,0xf3ead8,0x7a3a22,0x2a2624],16],[goat,[0xe8dcc6,0x4a3a30,0x9a7a5a],6],[boatParts(true),[0xc23b30,0x2f7fb0,0xe2b13a,0x3f8f55,0xd86a2c],12],[sat(false),shirt.concat(bright),22],[sat(true),cloth.concat(bright),22]]
    .map(function(k){return {geo:lifeGeo(k[0]),tint:k[1],max:k[2]};});
}
function lifeStart(){ /* a new place: fresh meshes, nobody in it yet */
  LIFE.list=[];LIFE.cols=[];LIFE.fill=2;LIFE.say=LIFE.chat=null;LIFE.birds=LIFE.smoke=LIFE.lights=null;$('bubble').classList.remove('on');
  if(!isCity())return;
  LIFE.kinds=LIFE.kinds||lifeKinds();LIFE.mat=LIFE.mat||lifeMat();
  LIFE.kinds.forEach(function(k){
    var g=k.geo.clone();k.mv=new THREE.InstancedBufferAttribute(new Float32Array(k.max*2),2);k.mv.setUsage(THREE.DynamicDrawUsage);g.setAttribute('mv',k.mv);
    var m=k.m=new THREE.InstancedMesh(g,LIFE.mat,k.max);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;
    for(var i=0;i<k.max;i++)m.setColorAt(i,_cg.setHex(0xffffff));world.add(m);k.used=new Array(k.max).fill(null);});
  if(!isAlpine())lifeBirds();if(!isAlpine())lifeSmoke();
  var p=new THREE.BufferGeometry();p.setAttribute('position',new THREE.BufferAttribute(new Float32Array(40*3),3));LIFE.lights=new THREE.Points(p,new THREE.PointsMaterial({map:softDot(),size:2.6,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));LIFE.lights.frustumCulled=false;LIFE.lights.renderOrder=12;world.add(LIFE.lights);
}
/* ---- who belongs here, at this hour ---- */
var TRAFFIC=false;   /* true brings the taxis, buses and vans back */
var CARS=true;      /* the parked cars you can drive; false hides them */
function lifeWant(){
  var h=worldClock.hour,busy=h<4.6||h>22.5?0.14:h<5?0.5:h<6?0.85:h>21?0.55:1,touch=SHADOW>60?1:0.7,q=busy*touch,al=isAlpine(),vl=isValley();
  if(state.fly&&state.fly.h-cityY(state.dx,state.s-CITY_S0)>130)return {ped:0,wheel:0,dog:0,cow:0,hen:0,goat:0,boat:h>5&&h<19.3?11*touch:0};   /* nobody could see them from up there */
  if(al)return {ped:12*q,wheel:0,dog:0,cow:0,hen:0,goat:0};
  if(vl)return {ped:26*q,wheel:TRAFFIC?3*q:0,dog:3,cow:2,hen:10,goat:5};
  return {ped:(LIFE.busy?quality.level>1?74:110:66)*q,wheel:TRAFFIC?15*q:0,dog:6,cow:4,hen:11,goat:4,boat:h>5&&h<19.3?11*touch:0};
}
function pickPed(){var r=Math.random();if(isAlpine())return LK.trekker;if(isValley())return r<0.42?LK.trekker:r<0.68?LK.doko:r<0.8?LK.man:r<0.93?LK.woman:LK.kid;
  return r<0.32?LK.man:r<0.64?LK.woman:r<0.76?LK.kid:r<0.88?LK.trekker:r<0.96?LK.doko:LK.monk;}
function lifeCount(f){var n=0;LIFE.list.forEach(function(a){if(f(a.t))n++;});return n;}
function isPed(t){return t<=LK.monk||t>=LK.sitm;}function isSat(t){return t>=LK.sitm;}function isWheel(t){return t>=LK.moto&&t<=LK.van;}
function lifeAdd(t,b,x,y){
  var k=LIFE.kinds[t],slot=k.used.indexOf(null);if(slot<0)return null;
  var a={t:t,slot:slot,g:b.g,dir:Math.random()<0.5?1:-1,x:x,y:y,h:0,v:0,ph:Math.random()*6,amt:0,wait:0,off:0,ox:0,oy:0,blk:0,said:0,face:null},N=CITY.nodes,A=N[b.g[0]],B=N[b.g[1]];
  a.len=Math.hypot(B.x-A.x,B.y-A.y)||0.1;a.u=(a.dir>0?b.t:1-b.t)*a.len;a.h=Math.atan2((B.x-A.x)*a.dir,(B.y-A.y)*a.dir);a.side=Math.random()<0.5?-1:1;a.out=Math.random();
  a.max=t===LK.moto?8+Math.random()*4:t===LK.bus?6.5:isWheel(t)?7+Math.random()*2.5:t===LK.kid?1.5+Math.random()*0.8:t===LK.dog?1.3+Math.random():t===LK.cow?0.55:t===LK.hen?0.35:t===LK.goat?0.7:0.95+Math.random()*0.45;
  k.used[slot]=a;if(k.tint)k.m.setColorAt(slot,_cg.setHex(k.tint[Math.floor(Math.random()*k.tint.length)]));k.m.instanceColor.needsUpdate=true;
  if(isWheel(t)||t===LK.cow){a.col={s:0,dx:0,r:t===LK.bus?1.7:t===LK.moto?0.5:1.05};LIFE.cols.push(a.col);if(t===LK.bus){a.col2={s:0,dx:0,r:1.5};LIFE.cols.push(a.col2);}}
  LIFE.list.push(a);lifeAim(a);a.x=a.tx;a.y=a.ty;return a;
}
function lifeDrop(a){LIFE.kinds[a.t].used[a.slot]=null;LIFE.list.splice(LIFE.list.indexOf(a),1);[a.col,a.col2].forEach(function(c){if(c)LIFE.cols.splice(LIFE.cols.indexOf(c),1);});if(LIFE.say===a)LIFE.say=null;if(LIFE.chat&&LIFE.chat.who.indexOf(a)>=0)LIFE.chat=null;}
/* one-way halves of the big road: which way does this one run? (we keep left) */
function oneWay(g){
  if(g.ow!==undefined)return g.ow;g.ow=0;if(g[3]!==0)return 0;
  var N=CITY.nodes,A=N[g[0]],B=N[g[1]],l=Math.hypot(B.x-A.x,B.y-A.y)||1,nx=(B.y-A.y)/l,ny=-(B.x-A.x)/l,mx=(A.x+B.x)/2,my=(A.y+B.y)/2;
  [1,-1].forEach(function(s){for(var d=3;d<13&&!g.ow;d+=2){var X=mx+nx*s*d,Y=my+ny*s*d,q=CITY.segGrid[Math.floor(X/60)*4096+Math.floor(Y/60)]||[];
    q.some(function(o){if(o===g||o[3]!==0)return false;var P=N[o[0]],Q=N[o[1]],ex=Q.x-P.x,ey=Q.y-P.y,m=Math.hypot(ex,ey)||1;if(Math.abs((ex*(B.x-A.x)+ey*(B.y-A.y))/m/l)<0.85)return false;
      var t=((X-P.x)*ex+(Y-P.y)*ey)/m/m;if(t<0||t>1||Math.abs((X-P.x)*ey-(Y-P.y)*ex)/m>1.2)return false;g.ow=s;return true;});}});
  return g.ow;   /* 1: the other half lies on the right of the drawn direction, so drive along it */
}
function lifeAim(a){ /* the point this one is walking or driving towards */
  var N=CITY.nodes,g=a.g,A=N[a.dir>0?g[0]:g[1]],B=N[a.dir>0?g[1]:g[0]],t=a.u/a.len,ex=(B.x-A.x)/a.len,ey=(B.y-A.y)/a.len,k=g[3],o;
  if(isWheel(a.t))o=k===0?(oneWay(g)?(a.t===LK.moto?-1.6:0):a.t===LK.moto?-2.9:-2.1):-g[2]*0.42;
  else o=a.side*(k===0?6.3+a.out*0.9:k===1?g[2]+0.2+a.out*0.6:Math.max(0.2,g[2]-0.4)*(0.3+a.out*0.7));
  o+=a.off;a.eh=Math.atan2(ex,ey);a.tx=lerp(A.x,B.x,t)+ey*o;a.ty=lerp(A.y,B.y,t)-ex*o;
}
function lifeNext(a){ /* at a corner: carry on, or turn into another street */
  var N=CITY.nodes,n=a.dir>0?a.g[1]:a.g[0],from=a.dir>0?a.g[0]:a.g[1],w=isWheel(a.t),best=null,bs=-1e9;
  (CITY.segGrid[Math.floor(N[n].x/60)*4096+Math.floor(N[n].y/60)]||[]).forEach(function(g){
    var d=g[0]===n?1:g[1]===n?-1:0;if(!d)return;var o=d>0?g[1]:g[0];if(w&&(g[3]>1||g[3]===1&&a.t===LK.bus))return;if(w&&oneWay(g)===-d)return;
    var h=Math.atan2(N[o].x-N[n].x,N[o].y-N[n].y),turn=Math.abs(Math.atan2(Math.sin(h-a.h),Math.cos(h-a.h))),s=-turn*(w?1.3:0.6)+Math.random()*(w?1.4:2)-(o===from?6:0)-(w?g[3]*0.8:0);if(s>bs){bs=s;best=[g,d];}});
  if(!best)return false;a.g=best[0];a.dir=best[1];var A=N[a.g[0]],B=N[a.g[1]];a.len=Math.hypot(B.x-A.x,B.y-A.y)||0.1;a.u=0;return true;
}
function lakeside(){ /* are you in the streets beside the lake? */
  if(!inPokhara())return false;var x=state.dx,y=state.s-CITY_S0;if(y<-700||y>1500)return false;for(var d=0;d<330;d+=22)if(cityY(x-d,y)<-0.4)return true;return false;}
function sortOf(t){return t===LK.trekker?'trip':t===LK.kid?'play':'talk';}
function pickLike(t){for(var i=0;i<30;i++){var q=pickPed();if(q!==LK.monk&&sortOf(q)===sortOf(t))return q;}return t;}
function lifeSpawn(first){
  var W=lifeWant(),x0=state.dx,y0=state.s-CITY_S0,need=[];
  if(lifeCount(function(t){return t<=LK.monk;})<W.ped)need.push('ped');if(lifeCount(isWheel)<W.wheel)need.push('wheel');['dog','cow','hen','goat'].forEach(function(k){if(lifeCount(function(t){return t===LK[k];})<W[k])need.push(k);});
  if(!need.length)return;var what=need[Math.floor(Math.random()*need.length)],wheel=what==='wheel',R=wheel?170:92,r=first?14+Math.random()*(R-14):R*(0.72+Math.random()*0.28),an=Math.random()*6.2832;
  if(!first&&Math.random()<0.6)an=state.rel+(Math.random()-0.5)*2;      /* more often ahead of you */
  var x=x0+Math.sin(an)*r,y=y0+Math.cos(an)*r,b=nearestStreet(x,y);if(!b||b.d>40)return;var d=Math.hypot(b.x-x0,b.y-y0);if(d<(first?9:R*0.5))return;
  var k=b.g[3],town=isAlpine()||isValley()||kindAt(b.x,b.y)===1;
  if(wheel){if(k>1||k===1&&isTown()&&Math.random()<0.6)return;var t=Math.random(),ty=k===1?(t<0.75?LK.moto:LK.taxi):t<0.46?LK.moto:t<0.7?LK.taxi:t<0.84?LK.van:LK.bus,a=lifeAdd(ty,b,b.x,b.y);if(a&&oneWay(b.g)){a.dir=oneWay(b.g);a.u=(a.dir>0?b.t:1-b.t)*a.len;lifeAim(a);a.x=a.tx;a.y=a.ty;a.h=a.eh;}return;}
  if(!town&&Math.random()<0.8)return;if(isTown()&&town&&k>1&&Math.random()<(LIFE.busy?0.35:0.65))return;              /* most of them are out on the bigger streets */
  if(what==='ped'){
    if(k>1&&b.d>18||LIFE.list.filter(function(q){return isPed(q.t)&&Math.hypot(q.x-b.x,q.y-b.y)<9;}).length>(LIFE.busy?4:2))return;   /* spread out along the paths */
    if(!isAlpine()&&Math.random()<(LIFE.busy?0.42:0.3)&&LIFE.list.filter(function(q){return q.pals;}).length<W.ped*0.45){ /* two or three talking */
      var p=lifeAdd(pickPed(),b,b.x,b.y);if(!p)return;p.wait=1e9;var cx=p.x,cy=p.y;[1,2].forEach(function(i){if(i===2&&Math.random()<0.5)return;var q=lifeAdd(pickLike(p.t),b,b.x,b.y);if(!q)return;q.wait=1e9;q.vo=i%2?!manly(p):manly(p);q.side=p.side;q.x=cx+(i===1?0.95:0.5);q.y=cy+(i===1?0.3:-0.85);q.still=true;});p.still=true;
      var gr=LIFE.list.filter(function(q){return q.still&&Math.hypot(q.x-cx,q.y-cy)<1.4;}),mx=0,my=0;gr.forEach(function(q){mx+=q.x/gr.length;my+=q.y/gr.length;});gr.forEach(function(q){q.h=q.h0=Math.atan2(mx-q.x,my-q.y);q.pals=gr;if(insideHouse(q.x,q.y)||wallGap(q.x,q.y,0.3))q.bad=true;});gr.forEach(function(q){if(q.bad||gr.length<2)lifeDrop(q);});
    }else lifeAdd(pickPed(),b,b.x,b.y);
  }else if(what==='hen'){var hh=(Math.random()-0.5)*3;for(var i=0;i<3+Math.random()*2;i++){var c=lifeAdd(LK.hen,b,b.x,b.y);if(c){c.x+=(Math.random()-0.5)*2.4+hh;c.y+=(Math.random()-0.5)*2.4;c.hx=c.x;c.hy=c.y;}}}
  else{var z=lifeAdd(LK[what],b,b.x,b.y);if(z&&(what==='cow'||what==='dog')&&Math.random()<0.5)z.wait=10+Math.random()*30;}
}
/* ---- the other boats on the lake: each rows to a spot on open water, rests, and rows on ---- */
function wetLine(x,y,X,Y){for(var i=0;i<=8;i++)if(cityY(lerp(x,X,i/8),lerp(y,Y,i/8))>-0.9)return false;return true;}
function boatSpawn(first){
  var W=lifeWant().boat||0,px=state.dx,py=state.s-CITY_S0;if(!W||px>1500||lifeCount(function(t){return t===LK.boat;})>=W)return;
  var r=first?30+Math.random()*330:230+Math.random()*160,a=Math.random()*6.2832,x=px+Math.sin(a)*r,y=py+Math.cos(a)*r;if(cityY(x,y)>-1.1)return;
  var k=LIFE.kinds[LK.boat],slot=k.used.indexOf(null);if(slot<0)return;var b={t:LK.boat,slot:slot,g:[0,0,0,3],x:x,y:y,h:Math.random()*6.28,v:0,ph:0,amt:0,wait:Math.random()*8,tx:x,ty:y,off:0};
  k.used[slot]=b;k.m.setColorAt(slot,_cg.setHex(k.tint[slot%k.tint.length]));k.m.instanceColor.needsUpdate=true;LIFE.list.push(b);
}
function boatStep(a,dt,d){
  if(d>430){lifeDrop(a);return;}
  if(a.wait>0){a.wait-=dt;a.v*=1-dt*0.4;a.amt=lerp(a.amt,0,Math.min(1,dt*2));if(a.wait<=0)for(var i=0;i<12;i++){var r=40+Math.random()*130,q=Math.random()*6.2832,x=a.x+Math.sin(q)*r,y=a.y+Math.cos(q)*r;if(wetLine(a.x,a.y,x,y)){a.tx=x;a.ty=y;break;}}}
  else{var ex=a.tx-a.x,ey=a.ty-a.y,l=Math.hypot(ex,ey);if(l<5){a.wait=4+Math.random()*16;}else{a.h=angleLerp(a.h,Math.atan2(ex,ey),Math.min(1,dt*0.7));a.ph+=dt*4.6;a.amt=lerp(a.amt,1,Math.min(1,dt*2));a.v=lerp(a.v,1.9,Math.min(1,dt*0.5));}}
  var X=a.x+Math.sin(a.h)*a.v*dt,Y=a.y+Math.cos(a.h)*a.v*dt;
  if(d<5&&d>0.1){X+=(a.x-state.dx)/d*dt*1.5;Y+=(a.y-state.s+CITY_S0)/d*dt*1.5;}
  if(cityY(X,Y)<-0.7){a.x=X;a.y=Y;}else{a.wait=0.5;a.v=0;}
}
/* ---- one step of everybody's day ---- */
function lifeSim(dt){
  if((LIFE.look=(LIFE.look||0)-dt)<0){LIFE.look=1;LIFE.busy=lakeside();}
  parkSettle();
  /* wedged in a crowd: after a moment everyone makes way */
  var gone=Math.hypot(state.dx-(LIFE.ax||0),state.s-(LIFE.as||0));LIFE.pass=Math.max(0,(LIFE.pass||0)-dt);
  if(gone>2.5||!input.forward&&!input.left&&!input.right){LIFE.ax=state.dx;LIFE.as=state.s;LIFE.jam=0;}else if((LIFE.jam=(LIFE.jam||0)+dt)>2){LIFE.jam=0;LIFE.pass=3;}
  if(!isCity()||!LIFE.kinds||!LIFE.lights)return;
  var px=state.dx,py=state.s-CITY_S0,i;
  if(Math.hypot(px-LIFE.px,py-LIFE.py)>60)LIFE.fill=1;LIFE.px=px;LIFE.py=py;                     /* you were set down somewhere else */
  if(LIFE.fill>0){LIFE.fill--;LIFE.list.slice().forEach(lifeDrop);for(i=0;i<260;i++)lifeSpawn(true);for(i=0;i<40;i++)boatSpawn(true);}else{lifeSpawn(false);boatSpawn(false);}
  var L=LIFE.list,engine=0,crowd=0;
  for(i=L.length-1;i>=0;i--){
    var a=L[i],dx=a.x-px,dy=a.y-py,d=Math.hypot(dx,dy),w=isWheel(a.t);
    if(a.t===LK.boat){boatStep(a,dt,d);continue;}
    if(isSat(a.t)&&d>72){lifeDrop(a);continue;}
    if(d>(w?215:118)){lifeDrop(a);continue;}
    if(d<40&&!w)crowd+=1-d/40;
    var target=a.max;
    if(a.t===LK.hen){ /* pecks about, and runs from your hooves */
      a.wait-=dt;if(d<3.4&&state.speed>1){a.h=Math.atan2(dx,dy)+(a.slot%3-1)*0.5;a.v=3.4;a.wait=0.7;a.scare=1;}
      else if(a.wait<0){a.wait=0.8+Math.random()*2.5;a.v=Math.random()<0.55?0:0.5;a.scare=0;a.h=Math.hypot(a.x-a.hx,a.y-a.hy)>4?Math.atan2(a.hx-a.x,a.hy-a.y):a.h+(Math.random()-0.5)*2.4;}
      var nx=a.x+Math.sin(a.h)*a.v*dt,ny=a.y+Math.cos(a.h)*a.v*dt;if(a.v&&(wallGap(nx,ny,0.25)||!dryAt(nx,ny)))a.h+=2.4;else{a.x=nx;a.y=ny;}
      a.ph+=dt*(a.v>1?22:a.v?9:5);a.amt=a.v?0.35:1;continue;}
    if(a.greet>0){a.greet-=dt;a.h=angleLerp(a.h,Math.atan2(-dx,-dy),Math.min(1,dt*6));a.amt=lerp(a.amt,0,Math.min(1,dt*8));if(a.still||a.greet>0)continue;}
    if(a.still){if(a.h0!==undefined)a.h=angleLerp(a.h,a.h0,Math.min(1,dt*3));a.ph+=dt*1.7;a.amt=0.13;if(!isPed(a.t))a.amt=0;continue;}
    if(a.wait>0){a.wait-=dt;target=0;}
    else if(!w&&Math.random()<dt*(a.t===LK.dog?0.05:a.t===LK.cow?0.06:0.012))a.wait=2+Math.random()*(a.t===LK.cow?20:6);
    if(w){ /* keep a distance, stop for the horse */
      var sx=Math.sin(a.h),sy=Math.cos(a.h),gap=1e9,long=a.t===LK.bus?4.6:a.t===LK.moto?1.2:2.2,block=false;
      function look(x,y,r){var fx=x-a.x,fy=y-a.y,f=fx*sx+fy*sy,o=Math.abs(fx*sy-fy*sx);if(f>0&&f<16+long&&o<r){gap=Math.min(gap,f-long);return true;}return false;}
      if(!(state.hopT>0))block=look(px,py,1.6)&&gap<5;
      for(var j=0;j<L.length;j++){var b=L[j];if(b===a||Math.abs(b.x-a.x)>22||Math.abs(b.y-a.y)>22)continue;if(isWheel(b.t)?Math.cos(b.h-a.h)>-0.2||true:b.t!==LK.hen)look(b.x,b.y,isWheel(b.t)?(Math.cos(b.h-a.h)<-0.3?0.7:1.35):0.9);}
      target=Math.min(target,Math.max(0,(gap-1.6)*0.9));
      if(a.g[3]===1)target=Math.min(target,5);
      if(block&&a.v<0.6){a.blk+=dt;if(a.blk>1.4&&!(a.honk>0)){a.honk=3.5+Math.random()*3;emitSim('honk',{x:a.x,y:a.y,big:a.t===LK.bus});}if(a.blk>2.5){a.off=lerp(a.off,((px-a.x)*sy-(py-a.y)*sx)>0?-2.4:2.4,Math.min(1,dt));target=1.2;}}
      else{a.blk=Math.max(0,a.blk-dt);if(a.blk===0)a.off=lerp(a.off,0,Math.min(1,dt*0.6));}
      if(a.honk>0)a.honk-=dt;
      if(gap>2&&a.v<0.3)a.stuck=(a.stuck||0)+dt;else if(a.v>1)a.stuck=0;else a.stuck=(a.stuck||0)+dt;if(a.stuck>25&&d>50){lifeDrop(a);continue;}
      var e=(1-d/90)*(0.35+a.v/12);if(e>engine){engine=e;LIFE.eng=a;}
    }else if(d<(a.t===LK.cow?3.4:2.4)&&(isPed(a.t)||a.t===LK.cow||a.t===LK.goat)){if(a.t===LK.cow)a.wait=0;a.off+=(((dx)*Math.cos(a.h)-(dy)*Math.sin(a.h))>0?1:-1)*dt*2.2;a.off=clamp(a.off,-1.8,1.8);}   /* step aside for the horse */
    else a.off*=1-Math.min(1,dt*0.5);
    a.v+=clamp(target-a.v,-dt*(w?9:4),dt*(w?2.6:3));
    a.u+=a.v*dt;if(a.u>=a.len&&!lifeNext(a)){a.dir*=-1;a.u=0;}
    lifeAim(a);
    var vx=a.tx-a.x,vy=a.ty-a.y,k=Math.min(1,dt*(w?3.2:2.4));a.x+=vx*k;a.y+=vy*k;
    if(a.v>0.15){var m=Math.hypot(vx,vy);a.h=angleLerp(a.h,m>0.35?Math.atan2(vx,vy):a.eh,Math.min(1,dt*(w?4:5)));}
    if(!w){a.chk=(a.chk||0)-dt;if(a.chk<0){a.chk=0.25+Math.random()*0.2;var wg=wallGap(a.x,a.y,0.45);if(insideHouse(a.x,a.y)){if(d>40||a.bad>3){lifeDrop(a);continue;}a.bad=(a.bad||0)+1;a.out*=0.4;}else if(wg){a.x+=wg[1]*(0.45-wg[0]);a.y+=wg[2]*(0.45-wg[0]);a.out*=0.8;}if(!dryAt(a.x,a.y)){lifeDrop(a);continue;}}}
    a.ph+=a.v*dt*(isPed(a.t)?(a.t===LK.kid?5:3.6):a.t===LK.cow?3:a.t===LK.dog?7:5);a.amt=w?0:lerp(a.amt,clamp(a.v/1.1,0,1),Math.min(1,dt*6));
    if(a.col){ /* solid, but it never holds you up: lean on it for a moment and you get past */
      if(!a.r0)a.r0=[a.col.r,a.col2&&a.col2.r];a.push=d<a.r0[0]+(a.col2?4.2:1.4)&&state.speed<4&&input.forward?(a.push||0)+dt:Math.max(0,(a.push||0)-dt*0.4);if(a.push>0.8)a.ghost=3;a.ghost=Math.max(0,(a.ghost||0)-dt);
      a.col.r=a.ghost>0||LIFE.pass>0?0.01:a.r0[0];if(a.col2)a.col2.r=a.ghost>0||LIFE.pass>0?0.01:a.r0[1];
      a.col.s=a.y+CITY_S0;a.col.dx=a.x;if(a.col2){a.col.s+=Math.cos(a.h)*2.4;a.col.dx+=Math.sin(a.h)*2.4;a.col2.s=a.y+CITY_S0-Math.cos(a.h)*2.4;a.col2.dx=a.x-Math.sin(a.h)*2.4;}}
  }
  LIFE.engine=engine;LIFE.crowd=crowd;
  cafeGuests(dt,px,py);lifeTalk(dt,px,py);
}
/* ---- talk: people greet you as you pass, and chat among themselves. The nearest gets a bubble; others you only hear ---- */
function manly(a){return a.vo!==undefined?a.vo:a.t===LK.woman?false:a.t===LK.man||a.t===LK.sitm||a.t===LK.doko||a.t===LK.monk?true:a.slot%2===0;}
function lineTime(l){return 1.3+l[0].length*0.075;}
function lifeTalk(dt,px,py){
  var L=LIFE.list,q=LIFE.say,c=LIFE.chat;if(q&&(q.sayT-=dt)<=0)q=LIFE.say=null;
  LIFE.far-=dt;LIFE.sayWait-=dt;L.forEach(function(a){if(a.said>0)a.said-=dt;});if(state.opening||state.mission.talk)return;
  if(c&&!q&&(c.gap-=dt)<0){var a=c.who[c.i%c.who.length];
    if(c.i>=c.lines.length||Math.hypot(a.x-px,a.y-py)>16){LIFE.chat=null;LIFE.sayWait=2+Math.random()*4;}
    else{lifeTell(a,c.lines[c.i],c.id+'abcd'[c.i]+(manly(a)?'m':'f'));c.i++;c.gap=0.25;}}
  if(LIFE.far<0){ /* a voice from somewhere in the street */
    LIFE.far=1.2+Math.random()*(LIFE.busy?2.2:6);var F=L.filter(function(a){var d=Math.hypot(a.x-px,a.y-py);return isPed(a.t)&&a!==q&&d>9&&d<34&&!(c&&c.who.indexOf(a)>=0);}),o=F[Math.floor(Math.random()*F.length)];
    if(o){var v=pickLine(o,LIFE.busy&&o.t<LK.kid&&Math.random()<0.3);emitSim('voice',{id:v[1],x:o.x,y:o.y});}}
  if(LIFE.sayWait>0||q||c)return;LIFE.sayWait=0.8;
  var who=null,wd=perk('trad')?13:9;L.forEach(function(a){if(!isPed(a.t)||a.said>0)return;var d=Math.hypot(a.x-px,a.y-py)-(a.pals?5:0);if(d<wd){wd=d;who=a;}});if(!who)return;
  if(who.pals&&who.pals.length>1&&who.pals.every(function(p){return L.indexOf(p)>=0;})&&!isAlpine()){
    var k=sortOf(who.t),n=Math.floor(Math.random()*CHATS[k].length);if(LIFE.last===k+n)n=(n+1)%CHATS[k].length;LIFE.last=k+n;
    who.pals.forEach(function(p){p.said=45;});LIFE.chat={who:who.pals,lines:CHATS[k][n],id:k+(n+1),i:0,gap:0};return;}
  if(!who.still&&wd<(perk('trad')?9:6)&&Math.abs(state.speed)<4){who.greet=2.6;lifeSay(who,who.t<LK.kid||who.t===LK.doko?Math.random()<(perk('trad')?0.95:0.6)?'hello':null:null);}else lifeSay(who,null);
  LIFE.sayWait=(LIFE.busy?3+Math.random()*4:6+Math.random()*8)*(perk('trad')?0.5:1);
}
function pickLine(a,call){ /* [[Nepali, meaning], which recording] */
  if(call){var j=Math.floor(Math.random()*CALLS.length);return [CALLS[j],'sell'+(j+1)+(manly(a)?'m':'f')];}
  var k=a.set||(a.t===LK.trekker?'trekker':a.t===LK.kid?'kid':a.t===LK.monk?'monk':isValley()||isAlpine()?'hill':'town'),n=Math.floor(Math.random()*LINES[k].length);
  if(!state.mounted&&(k==='town'&&n===0||k==='kid'&&n<2))n=k==='kid'?2:1;                      /* nobody admires a horse you are not on */
  return [LINES[k][n],k+(n+1)+(k==='monk'?'':manly(a)?'m':'f')];
}
function lifeTell(a,line,id){LIFE.say=a;a.said=45;a.line=line;a.sayT=lineTime(line);emitSim('say',{id:id,x:a.x,y:a.y});}
function lifeSay(a,set){a.set=set;var l=pickLine(a);a.set=null;LIFE.chat=null;lifeTell(a,l[0],l[1]);}
function nearPed(){var b=null,bd=5.5;LIFE.list.forEach(function(a){if(!isPed(a.t)||a.hi)return;var d=Math.hypot(a.x-state.dx,a.y-state.s+CITY_S0);if(d<bd){bd=d;b=a;}});return b;}
/* ---- drawing ---- */
var _lo=new THREE.Object3D(),_lv=new THREE.Vector3();
function lifeDraw(dt,t){
  if(!isCity()||!LIFE.lights)return;
  var K=LIFE.kinds,i,n=0,lp=LIFE.lights.geometry.attributes.position,lit=LAMP.value>0.05;
  K.forEach(function(k){k.top=0;});
  LIFE.list.forEach(function(a){
    var k=K[a.t],w=isWheel(a.t),y=cityY(a.x,a.y),st=a.g;
    y+=w?0.1:a.g[3]===0&&isTown()&&!isValley()&&y<70&&Math.abs(a.off)<0.4&&kindAt(a.x,a.y)===1?0.2:0.05;
    if(a.t===LK.boat){y=LAKE_Y+0.1+Math.sin(t*1.2+a.slot)*0.04;_lo.rotation.set(0,Math.PI-a.h,Math.sin(t*0.8+a.slot*2)*0.03,'YXZ');}
    else if(w){var f=a.t===LK.bus?3:1.2,y1=cityY(a.x+Math.sin(a.h)*f,a.y+Math.cos(a.h)*f),y0=cityY(a.x-Math.sin(a.h)*f,a.y-Math.cos(a.h)*f);_lo.rotation.set(-Math.atan2(y1-y0,2*f),Math.PI-a.h,0,'YXZ');y=(y0+y1)/2+0.1;}
    else _lo.rotation.set(0,Math.PI-a.h,0,'YXZ');
    if(a.fy!==undefined)y=a.fy;
    _lo.position.set(a.x,y,-(a.y+CITY_S0));_lo.scale.setScalar(state.mission.talk&&a.t!==LK.boat&&Math.hypot(a.x-camera.position.x,a.y+CITY_S0+camera.position.z)<8?0:a.t===LK.kid?1:0.94+(a.slot%5)*0.03);_lo.updateMatrix();k.m.setMatrixAt(a.slot,_lo.matrix);k.mv.setXY(a.slot,a.ph,a.amt);k.top=Math.max(k.top,a.slot+1);
    if(w&&lit&&n<38){var fw=a.t===LK.bus?4.5:a.t===LK.moto?0.8:2,s=Math.sin(a.h),c=Math.cos(a.h),ww=a.t===LK.moto?0:a.t===LK.bus?0.8:0.5;[-ww,ww].forEach(function(o,j){if(ww||!j)lp.setXYZ(n++,a.x+s*fw+c*o,y+(a.t===LK.bus?1:0.75),-(a.y+c*fw-s*o+CITY_S0));});}
  });
  K.forEach(function(k){for(i=0;i<k.top;i++)if(!k.used[i])k.m.setMatrixAt(i,_lo.matrix.makeScale(0,0,0));k.m.count=k.top;k.m.visible=k.top>0;k.m.instanceMatrix.needsUpdate=true;k.mv.needsUpdate=true;});
  LIFE.lights.geometry.setDrawRange(0,n);lp.needsUpdate=true;LIFE.lights.visible=n>0;LIFE.lights.material.opacity=LAMP.value;
  /* the speech bubble */
  var q=LIFE.say,b=$('bubble');if(!q)b.classList.remove('on');else{_lv.set(q.x,q.fy!==undefined?q.fy+2:cityY(q.x,q.y)+(q.t===LK.kid?1.75:2.35),-(q.y+CITY_S0)).project(camera);
    var on=q.sayT>0&&_lv.z<1&&Math.abs(_lv.x)<0.95&&Math.abs(_lv.y)<0.9&&state.mode==='playing';b.classList.toggle('on',on);if(on)b.style.transform='translate(-50%,-100%) translate('+((_lv.x*0.5+0.5)*innerWidth).toFixed(1)+'px,'+((0.5-_lv.y*0.5)*innerHeight).toFixed(1)+'px)';}
  if(LIFE.birds)birdsFrame(t);if(LIFE.smoke)smokeFrame(t);
}
/* ---- birds: egrets and swifts in loose flocks, black kites circling high ---- */
function lifeBirds(){
  var g=new THREE.BufferGeometry(),P=[0,0,0.5,0.09,0,0,-0.09,0,0, 0.09,0,0,0,0,-0.5,-0.09,0,0, 0.05,0,0.2,1,0,-0.05,0.05,0,-0.2, -0.05,0,0.2,-0.05,0,-0.2,-1,0,-0.05],w=[0,0,0,0,0,0,0,1,0,0,0,1];
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('wing',new THREE.Float32BufferAttribute(w,1));var n=34,ph=new Float32Array(n*2);
  var m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uT:uTime,fogC:DAY.fog,sh:DAY.snowSh,lit:DAY.snowLit},
    vertexShader:'attribute float wing;attribute vec2 fl;uniform float uT;varying float vD;varying float vW;void main(){vec3 p=position;p.y+=wing*sin(uT*fl.x+fl.y)*(fl.x>4.?.55:.16)+wing*.12;vec4 q=viewMatrix*instanceMatrix*vec4(p,1.);vD=-q.z;vW=fl.x>4.?1.:0.;gl_Position=projectionMatrix*q;}',
    fragmentShader:'uniform vec3 fogC;uniform vec3 sh;uniform vec3 lit;varying float vD;varying float vW;void main(){vec3 c=mix(sh*.35,lit*.95,vW);gl_FragColor=vec4(mix(c,fogC,1.-exp(-vD/900.)),1.);}'});
  for(var i=0;i<n;i++){ph[i*2]=i<26?7+Math.random()*3:1.1;ph[i*2+1]=Math.random()*6;}
  g.setAttribute('fl',new THREE.InstancedBufferAttribute(ph,2));var b=LIFE.birds=new THREE.InstancedMesh(g,m,n);b.frustumCulled=false;world.add(b);
}
function birdsFrame(t){
  var b=LIFE.birds,h=worldClock.hour,day=h>5.1&&h<18.9;b.visible=day;if(!day)return;var px=state.dx,py=state.s-CITY_S0,gy=cityY(px,py);
  for(var i=0;i<b.count;i++){var kite=i>=26,f=kite?i:Math.floor(i/9),sp=kite?0.09:0.13+f*0.02,R=kite?45+(i%4)*16:70+f*35,a=t*sp+f*2.1+(kite?0:(i%9)*0.045),cx=Math.round(px/300)*300+(kite?(i%4-1.5)*130:Math.sin(f*2.4+t*0.013)*90-60),cy=Math.round(py/300)*300+(kite?((i>>2)%2?160:-120):Math.cos(f*1.7+t*0.011)*110);
    var x=cx+Math.cos(a)*R+(kite?0:Math.sin(i*7.3+t*0.4)*3.4),y=cy+Math.sin(a)*R*0.8+(kite?0:Math.cos(i*5.1+t*0.5)*3),z=gy+(kite?70+(i%4)*14:20+f*9)+Math.sin(t*0.5+i)*1.6,hd=Math.atan2(-Math.sin(a)*R,Math.cos(a)*R*0.8);
    _lo.position.set(x,z,-(y+CITY_S0));_lo.rotation.set(0,Math.PI-hd,kite?0.3:0.16,'YXZ');_lo.scale.setScalar(kite?1.15:0.62);_lo.updateMatrix();b.setMatrixAt(i,_lo.matrix);}
  b.instanceMatrix.needsUpdate=true;
}
/* ---- smoke from kitchen fires, thickest at breakfast and supper ---- */
function lifeSmoke(){
  var n=9,m=12,P=new Float32Array(n*m*3),A=new Float32Array(n*m*2),i,j;for(i=0;i<n;i++)for(j=0;j<m;j++){A[(i*m+j)*2]=j/m+i*0.13;A[(i*m+j)*2+1]=i/n;P[(i*m+j)*3+1]=-999;}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('ag',new THREE.BufferAttribute(A,2));
  var s=LIFE.smoke=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:uTime,map:{value:glowTex},fogC:DAY.fog,lit:DAY.snowMid,on:{value:1}},
    vertexShader:'attribute vec2 ag;uniform float uT;varying float vA;varying float vD;void main(){float k=fract(uT*.055+ag.x);vec3 p=position;p.y+=k*17.;p.x+=k*k*11.+sin(uT*.6+k*7.+ag.y*20.)*k*1.3;p.z+=k*3.;vA=smoothstep(0.,.08,k)*(1.-k)*(1.-k);vec4 q=viewMatrix*vec4(p,1.);vD=-q.z;gl_PointSize=min(190.,(1.4+k*7.)*520./max(1.,-q.z));gl_Position=projectionMatrix*q;}',
    fragmentShader:'uniform sampler2D map;uniform vec3 fogC;uniform vec3 lit;uniform float on;varying float vA;varying float vD;void main(){float a=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(mix(lit,fogC,.45),a*vA*.30*on*smoothstep(3.,14.,vD));}'}));
  s.frustumCulled=false;s.renderOrder=11;s.userData={at:null,n:n,m:m};world.add(s);
}
function smokeFrame(t){
  var s=LIFE.smoke,u=s.userData,h=worldClock.hour,x=state.dx,y=state.s-CITY_S0;s.material.uniforms.on.value=clamp(0.3+smooth(4.9,5.8,h)*(1-smooth(8.5,10,h))+smooth(16,17.5,h)*(1-smooth(20,21.5,h)),0,1);
  if(u.at&&Math.hypot(u.at[0]-x,u.at[1]-y)<90)return;
  var c=[];for(var i=0;i<260&&c.length<u.n;i++){var q=CITY.houses[Math.floor(Math.random()*CITY.houses.length)];if(!q||!q.p||q.f===undefined||q.f>3)continue;var d=Math.hypot(q.x-x,q.y-y);if(d>30&&d<230)c.push(q);}
  if(!c.length)return;u.at=[x,y];var P=s.geometry.attributes.position;for(i=0;i<u.n;i++)for(var j=0;j<u.m;j++){var e=c[i];if(e)P.setXYZ(i*u.m+j,e.x,e.top+0.3,-(e.y+CITY_S0));else P.setXYZ(i*u.m+j,0,-999,0);}P.needsUpdate=true;
}

/* ================= THINGS YOU CAN TAKE =================
   Rowing boats, a car and motorbikes. PARK holds plain records {id,kind,x,y,h};
   state.veh is the one you are in, or null. E gets in and out of all of them.
   A car and a motorbike stay on real roads; hill paths are for the horse. */
var PARK=[],parkMeshes=[];
var VEH={wing:{r:0.45,take:'Take a paraglider (E)',leave:'Put the wing down (E)',icon:'🪂',colour:'#e8731e'},boat:{r:0.6,take:'Row the boat (E)',leave:'Step ashore (E)',icon:'🚣',colour:'#2f7fb0'},
  car:{r:1.25,max:17,take:'Drive (E)',leave:'Get out (E)',icon:'🚗',colour:'#b23a30'},moto:{r:0.6,max:19,take:'Ride the motorbike (E)',leave:'Get off (E)',icon:'🏍️',colour:'#23272e'}};
function hullGeo(){
  var g=new THREE.BoxGeometry(1.35,0.5,5,2,1,8),p=g.attributes.position,i;
  for(i=0;i<p.count;i++){var z=p.getZ(i)/2.5,t=1-Math.pow(Math.abs(z),2.6)*0.86;p.setX(i,p.getX(i)*t*(p.getY(i)<0?0.7:1));p.setY(i,p.getY(i)+z*z*0.38);}
  g.computeVertexNormals();return g;
}
function boatParts(people){ /* bow towards +z; the oars swing with the stroke */
  var B=new THREE.BoxGeometry(1,1,1),C=new THREE.CylinderGeometry(0.5,0.5,1,7),S=new THREE.SphereGeometry(0.5,9,7),H=hullGeo(),q=[[H,0xffffff,0,0.1,0,1.05,1.05,1.05,{t:1}],[H,0x9a7448,0,0.24,0,0.9,0.72,0.93],[B,0xf3ead8,0,0.33,0,1.44,0.05,3.4]];
  [-1.15,0,1.15].forEach(function(z){q.push([B,0xb08a58,0,0.42,z,1.12,0.07,0.36]);});
  [-1,1].forEach(function(s){var o={l:[0.62,0.2,0.62],rz:s*1.12};q.push([C,0xc9a468,s*1.35,0.46,0.2,0.07,2.7,0.07,o],[B,0xd8b478,s*2.45,-0.04,0.2,0.3,0.7,0.05,o]);});
  if(people){[[0,-0.05,0x5f6f86,0xb8864a],[-0.28,1.2,0xe8731e,0x17120e],[0.28,-1.2,0xe8731e,0x17120e]].forEach(function(e,i){
    q.push([S,e[2],e[0],0.86,e[1],0.52,0.78,0.42],[S,0xb07a52,e[0],1.42,e[1]+0.02,0.36,0.4,0.36],[S,e[3],e[0],1.5,e[1]-0.03,0.39,0.34,0.39]);if(!i)q.push([C,0xd8c49a,e[0],1.63,e[1],0.62,0.04,0.62]);});}
  return q;
}
function carParts(moto){ /* the same shapes as the traffic, but the motorbike has an empty seat */
  var q=LIFE.parts[moto?LK.moto:LK.taxi];return moto?q.slice(0,LIFE.motoBare):q.slice(0,-1);
}
function vehMesh(kind,colour){
  var g=lifeGeo(kind==='boat'?boatParts(false):carParts(kind==='moto')),c=g.attributes.color,t=g.attributes.tint,k=_cg.setHex(colour);
  for(var i=0;i<c.count;i++)if(t.getX(i))c.setXYZ(i,c.getX(i)*k.r,c.getY(i)*k.g,c.getZ(i)*k.b);
  g.setAttribute('mv',new THREE.BufferAttribute(new Float32Array(c.count*2),2));
  var m=new THREE.Mesh(g,LIFE.mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;return m;
}
function shoreNear(x,y){ /* the nearest bit of open water, and which way is out */
  for(var k=1;k<1600;k++){var a=k*2.4,d=Math.sqrt(k)*4,X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d;if(cityY(X,Y)>-0.25)continue;
    var h=0,best=0;for(var i=0;i<16;i++){var q=i*Math.PI/8,v=cityY(X+Math.sin(q)*14,Y+Math.cos(q)*14);if(v<best){best=v;h=q;}}
    return [X,Y,h];}
  return null;
}
function roadside(x,y){ /* a place to park beside a real road */
  for(var k=0;k<900;k++){var a=k*2.4,d=Math.sqrt(k)*3,X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d,n=nearestStreet(X,Y);if(n.g[3]>1||n.d<n.g[2]+1.2||n.d>n.g[2]+3.4||!cityFree(X,Y,1.6)||CITY.taken.some(function(t){return Math.hypot(t[0]-X,t[1]-CITY_S0-Y)<t[2]+2;}))continue;
    var A=CITY.nodes[n.g[0]],B=CITY.nodes[n.g[1]];return [X,Y,Math.atan2(B.x-A.x,B.y-A.y)];}
  return null;
}
function buildPark(){
  PARK=[];parkMeshes=[];if(!isTown()||isValley()||isAlpine())return;
  LIFE.kinds=LIFE.kinds||lifeKinds();LIFE.mat=LIFE.mat||lifeMat();
  function put(kind,q,colour){if(!q)return;var v={id:kind+PARK.length,kind:kind,paint:colour,x:q[0],y:q[1],h:q[2],col:{s:q[1]+CITY_S0,dx:q[0],r:kind==='boat'?0.01:kind==='car'?1.2:0.5}};PARK.push(v);if(kind!=='boat')colliders.push(v.col);CITY.taken.push([v.x,v.y+CITY_S0,2]);
    var m=vehMesh(kind,colour);world.add(m);parkMeshes.push(m);}
  [[-190,-165,0xc23b30],[-196,-150,0x2f7fb0],[-150,430,0xe2b13a],[-1700,1960,0x3f8f55],[-3000,2560,0xd86a2c],[1010,-1130,0x2f7fb0]].forEach(function(q){var s=shoreNear(q[0],q[1]);if(s){s[0]+=PARK.length===1?3:0;put('boat',s,q[2]);jetty(s);}});
  [['car',-36,170,0xb23a30],['moto',10,430,0x23272e],['moto',360,-420,0xb23a30],['car',1010,265,0x2e6da8],['moto',1790,400,0x2e6da8],['moto',-1650,2030,0x3f8f55]].forEach(function(q){if(CARS||q[0]!=='car')put(q[0],roadside(q[1],q[2]),q[3]);});
}
function parkSettle(){ /* houses arrive with the map pieces, so a parked car makes sure of its place once they are here */
  PARK.forEach(function(v){
    if(v.set||v.kind==='boat'||v.kind==='wing'||state.veh===v||Math.hypot(v.x-state.dx,v.y-state.s+CITY_S0)>110)return;v.set=true;if(cityFree(v.x,v.y,1.5))return;
    var q=roadside(v.x,v.y);if(q){v.x=q[0];v.y=q[1];v.h=q[2];v.col.dx=v.x;v.col.s=v.y+CITY_S0;}
  });
}
function jetty(s){ /* a few planks from the shore */
  var B=new THREE.BoxGeometry(1,1,1),q=[],i;for(i=0;i<9;i++)q.push([B,i%2?0x9a7448:0x8a6640,0,0.42,-i*0.62,1.7,0.09,0.56]);for(i=0;i<3;i++)[-0.8,0.8].forEach(function(x){q.push([B,0x6b4a2c,x,-0.4,-i*2.3,0.14,2.1,0.14]);});
  var m=new THREE.Mesh(partGeo(q),TM.bits),x=s[0]-Math.sin(s[2])*0.4+Math.cos(s[2])*1.9,y=s[1]-Math.cos(s[2])*0.4-Math.sin(s[2])*1.9;m.position.set(x,0,-(y+CITY_S0));m.rotation.y=Math.PI-s[2];m.receiveShadow=true;world.add(m);
}
function nearVeh(){var b=null,bd=9;PARK.forEach(function(v){if(v.by)return;var d=Math.hypot(v.x-state.dx,v.y-state.s+CITY_S0);if(d<(v.kind==='boat'?6:v.kind==='wing'?4.4:3.4)&&d<bd){bd=d;b=v;}});return b;}
function landing(){ /* dry ground to step out on */
  for(var d=1.6;d<11;d+=0.8)for(var i=0;i<16;i++){var a=state.rel+Math.PI/2+i*Math.PI/8*(i%2?1:-1),x=state.dx+Math.sin(a)*d,y=state.s-CITY_S0+Math.cos(a)*d;if(cityY(x,y)>0.34&&cityFree(x,y,0.5)&&spotFree(y+CITY_S0,x))return [x,y];}
  return null;
}
function takeVeh(v){
  if(!v)return;state.veh=v;state.dx=v.x;state.s=v.y+CITY_S0;state.rel=v.h;state.speed=0;state.gallop=false;state.stroke=0;v.col.r=0.01;state.fly=v.kind==='wing'?newFlight():null;emitSim('take',{kind:v.kind});setMountUI();
}
function leaveVeh(){
  var v=state.veh,q=null;if(!v)return;
  if(v.kind==='wing'){if(state.fly.on||state.fly.down)emitSim('note',{text:'Land first'});else endFlight('put');return;}
  if(v.kind==='boat'){q=landing();if(!q){emitSim('note',{text:'Row up to the shore first'});return;}}
  else{if(Math.abs(state.speed)>4){emitSim('note',{text:'Slow down first'});return;}q=[[-1,0],[1,0],[0,-1]].map(function(o){return [state.dx+Math.cos(state.rel)*o[0]*2+Math.sin(state.rel)*o[1]*3.2,state.s-CITY_S0-Math.sin(state.rel)*o[0]*2+Math.cos(state.rel)*o[1]*3.2];}).filter(function(p){return cityFree(p[0],p[1],0.5);})[0]||landing();if(!q)return;}
  v.col.r=v.kind==='boat'?0.01:v.kind==='car'?1.2:0.5;state.veh=null;state.speed=0;state.dx=q[0];state.s=q[1]+CITY_S0;emitSim('leave',{kind:v.kind});setMountUI();
}
function vehSim(dt){ /* simulation only: where the boat, car or motorbike goes */
  var v=state.veh,K=VEH[v.kind],turn=steer(),s0=state.s,x0=state.dx,fast=state.gallop||input.gallopKey,sp=state.speed;
  if(v.kind==='wing'){flySim(v,dt,turn,fast);return;}
  if(v.kind==='boat'){
    state.rel+=turn*dt*0.85;var push=0;
    if(input.forward||input.rein){var was=Math.floor(state.stroke);state.stroke+=dt/(fast?0.95:1.3);if(Math.floor(state.stroke)>was)emitSim('oar',{});push=Math.max(0,Math.sin(state.stroke*6.2832))*(fast?8.6:5.6)*(input.rein?-0.5:1);}
    sp+=(push-sp*0.5)*dt;
  }else{
    var n=roadAt(state.dx,state.s-CITY_S0),off=n[0],lim=off>3?3:n[1]===2?7:n[1]===1?11:99;
    if(off>3&&Math.abs(sp)>1){state.offT=(state.offT||0)+dt;if(state.offT>0.6&&!(state.offSaid>0)){state.offSaid=9;emitSim('note',{text:'Roads only. Take the horse for paths and fields'});}}else state.offT=0;state.offSaid=Math.max(0,(state.offSaid||0)-dt);
    var want=input.rein?(sp>0.6?-9:-3.4):input.forward?Math.min(lim,K.max*(fast?1:0.66)):0;
    sp+=clamp(want-sp,-dt*(input.rein?11:sp>lim?16:3.4),dt*(v.kind==='car'?4.4:5.6));
    state.rel+=turn*dt*clamp(sp/5,-1,1)*(v.kind==='car'?1.35:1.6)/(1+Math.abs(sp)*0.035);
  }
  if(state.rel>Math.PI)state.rel-=Math.PI*2;else if(state.rel<-Math.PI)state.rel+=Math.PI*2;
  state.speed=sp;state.s+=sp*Math.cos(state.rel)*dt;state.dx+=sp*Math.sin(state.rel)*dt;
  if(v.kind==='boat'){
    var f=sp<0?-2:2.3,bx=state.dx+Math.sin(state.rel)*f,by=state.s-CITY_S0+Math.cos(state.rel)*f;
    if(cityY(bx,by)>-0.04||cityY(state.dx,state.s-CITY_S0)>-0.08){state.s=s0;state.dx=x0;if(Math.abs(sp)>1.2)emitSim('scrape',{});state.speed=Math.abs(sp)>0.6?-sp*0.25:0;}
    if(!state.barahi&&Math.hypot(state.dx+388,state.s-CITY_S0+225)<48){state.barahi=true;emitSim('barahi',{});}
  }else{
    cityMove(s0,x0);pushOut(v.kind==='car'?1.2:0.55);
    if(roadAt(state.dx,state.s-CITY_S0)[0]>7){state.s=s0;state.dx=x0;state.speed*=0.3;if(!(state.offSaid>0)){state.offSaid=9;emitSim('note',{text:'Roads only. Take the horse for paths and fields'});}}
  }
  v.x=state.dx;v.y=state.s-CITY_S0;v.h=state.rel;v.col.s=state.s;v.col.dx=state.dx;
  if(v.kind!=='boat'){var hole=Math.abs(state.speed)>2.5?potAt(v.x,v.y,v.kind==='car'?0.75:0.3):null;if(hole&&hole!==v.hole){emitSim('pothole',{hard:clamp(Math.abs(state.speed)/14,0.25,1)});state.speed*=perk('bike')?0.92:0.82;}v.hole=hole;}   /* once for each hole */
  state.stamina=clamp(state.stamina+5*dt,0,100);
}
function roadAt(x,y){ /* [how far past the edge of the nearest road for wheels, its kind] */
  var b=[99,0];for(var ci=-1;ci<2;ci++)for(var cj=-1;cj<2;cj++){var l=CITY.segGrid[(Math.floor(x/60)+ci)*4096+Math.floor(y/60)+cj];if(l)for(var i=0;i<l.length;i++){var g=l[i];if(g[3]>2)continue;var A=CITY.nodes[g[0]],B=CITY.nodes[g[1]],ex=B.x-A.x,ey=B.y-A.y,t=clamp(((x-A.x)*ex+(y-A.y)*ey)/(ex*ex+ey*ey||1),0,1),d=Math.hypot(x-A.x-ex*t,y-A.y-ey*t)-g[2];if(d<b[0])b=[d,g[3]];}}
  return b;
}
function pushOut(own){
  colliderLists().forEach(function(l){for(var i=0;i<l.length;i++){var c=l[i],ds=state.s-c.s,dx=state.dx-c.dx;if(c.r<0.1||Math.abs(ds)>9||Math.abs(dx)>9)continue;var r=c.r+own,d=Math.hypot(ds,dx);if(d<r&&d>0.01){state.s=c.s+ds/d*r;state.dx=c.dx+dx/d*r;state.speed*=0.8;}}});
}
/* ================= PARAGLIDING =================
   Take a wing on the slope below Sarangkot, run downhill, fly over Phewa Lake.
   state.fly is a plain record: h height above the lake, vz climb, bank, k how far the
   wing has come up (0 on the grass, 1 overhead), on in the air, down after touching.
   airAt() is the real recipe: wind that blows up the valley and is pushed up by the
   ridge, and warm air rising over sunny ground, where the kites circle. */
var LAUNCH=[-1078,3638],FIELD=[-438,1720];
var THERMALS=[[-1250,3330,1],[-640,3180,0.9],[-1720,2900,1],[-240,2700,0.8],[300,2420,0.8],[-900,2420,0.7]];
function newFlight(){return {h:cityY(state.dx,state.s-CITY_S0),vz:0,bank:0,k:0,on:false,down:false,t:0,wait:0,tip:0,beep:0};}
function airAt(x,y,h){ /* how fast the air itself goes up here, m/s */
  var hr=worldClock.hour,day=smooth(7,9.5,hr)*(1-smooth(16.5,18.5,hr)),g=Math.max(0,cityY(x,y)),a=Math.max(0,h-g),n=clamp((cityY(x,y+45)-cityY(x,y-45))/90,0,0.6),up=(1.6+day*3)*n*1.5*Math.exp(-a/170);
  for(var i=0;i<THERMALS.length;i++){var q=THERMALS[i],d2=(x-q[0])*(x-q[0])+(y-q[1])*(y-q[1]);if(d2<40000)up+=day*q[2]*3.6*Math.exp(-d2/4900)*smooth(8,60,a);}
  return up*(1-smooth(980,1200,h));
}
function wingHome(v){v.x=v.home[0];v.y=v.home[1];v.h=v.home[2];v.stroke=0;v.col.dx=v.x;v.col.s=v.y+CITY_S0;v.col.r=0.5;}
function endFlight(how,hard){
  var v=state.veh,x=state.dx,y=state.s-CITY_S0,q=null,r,i;
  if(how==='water'){for(r=8;r<1500&&!q;r+=8)for(i=0;i<24&&!q;i++){var X=x+Math.sin(i*0.2618)*r,Y=y+Math.cos(i*0.2618)*r;if(cityY(X,Y)>0.4&&cityFree(X,Y,0.8))q=[X,Y];}}
  else if(!cityFree(x,y,0.5)){for(r=1;r<40&&!q;r+=1)for(i=0;i<12&&!q;i++){var X2=x+Math.sin(i*0.5236)*r,Y2=y+Math.cos(i*0.5236)*r;if(cityFree(X2,Y2,0.5))q=[X2,Y2];}}
  if(q){state.dx=q[0];state.s=q[1]+CITY_S0;}else if(how==='put'){state.dx+=Math.cos(state.rel)*2;state.s-=Math.sin(state.rel)*2;}
  state.veh=null;state.fly=null;state.speed=0;wingHome(v);   /* somebody carries the wing back up the hill */
  if(how==='down'&&Math.hypot(state.dx-FIELD[0],state.s-CITY_S0-FIELD[1])<26)how='field';
  emitSim('landed',{how:how,hard:!!hard});setMountUI();
}
function flySim(v,dt,turn,fast){
  var F=state.fly,sp=state.speed,s0=state.s,x0=state.dx,x=state.dx,y=state.s-CITY_S0,D=CITY_DATA,g=Math.max(0,cityY(x,y));F.t+=dt;
  if(!F.on){ /* on the grass: the wing comes up first, then you run */
    if(F.down){sp-=dt*9;F.k=Math.max(0,F.k-dt*0.9);}else{F.k=clamp(F.k+(input.forward?dt/1.4:-dt*0.7),0,1);sp+=clamp((input.forward?F.k>0.55?8.6:1.6:0)-sp,-dt*9,dt*4.6);}
    state.speed=sp=Math.max(0,sp);state.rel+=turn*dt*0.9;state.s+=sp*Math.cos(state.rel)*dt;state.dx+=sp*Math.sin(state.rel)*dt;cityMove(s0,x0);pushOut(0.5);sp=state.speed;
    x=state.dx;y=state.s-CITY_S0;F.h=cityY(x,y);F.bank=lerp(F.bank,0,Math.min(1,dt*4));F.vz=0;
    if(F.down){if(sp<0.7)endFlight('down',F.hard);}
    else if(sp>6.6){var drop=F.h-cityY(x+Math.sin(state.rel)*7,y+Math.cos(state.rel)*7);if(drop>0.9){F.on=true;F.t=0;F.vz=0.9;F.wait=0;emitSim('takeoff',{});}else{F.wait+=dt;if(F.wait>1.6){F.wait=-4;emitSim('flyTip',{text:'Turn downhill, the slope lifts you off'});}}}
  }else{
    F.bank+=(turn*(fast?1.05:0.72)-F.bank)*Math.min(1,dt*2);state.rel+=F.bank*dt*0.95;
    var want=input.rein?7.8:fast?19:input.forward?14.5:11.5;sp+=(want-sp)*Math.min(1,dt*1.1);
    var agl=F.h-g,sink=1.05+(sp-10)*(sp-10)*0.026+F.bank*F.bank*(fast?4.2:1.7);   /* dive and turn together: a spiral, the quick way down */
    if(input.rein&&agl<7)sink*=0.42;
    F.lift=airAt(x,y,F.h);F.vz+=(F.lift-sink-F.vz)*Math.min(1,dt*1.5);F.h+=F.vz*dt;
    state.speed=sp;x+=sp*Math.sin(state.rel)*dt;y+=sp*Math.cos(state.rel)*dt;
    /* near the edge of the map the wind turns you round */
    var x1=D.x0+D.g*(D.nx-1),y1=D.y0+D.g*(D.ny-1),m=Math.min(x-D.x0,x1-x,y-D.y0,y1-y);if(m<320){var to=Math.atan2((D.x0+x1)/2-x,(D.y0+y1)/2-y),df=Math.atan2(Math.sin(to-state.rel),Math.cos(to-state.rel));state.rel+=clamp(df,-1,1)*dt*lerp(1.6,0.5,clamp(m/320,0,1));if(!(F.edge>0)&&Math.abs(df)>0.8){F.edge=15;emitSim('flyTip',{text:'Strong wind out there. It turns you back'});}}F.edge=Math.max(0,(F.edge||0)-dt);
    x=clamp(x,D.x0+20,x1-20);y=clamp(y,D.y0+20,y1-20);state.dx=x;state.s=y+CITY_S0;g=cityY(x,y);
    var b=insideHouse(x,y);if(b&&F.h<b.top+2.4){F.h=Math.min(b.top+2.4,F.h+dt*14);F.vz=Math.max(F.vz,0);state.speed=sp=lerp(sp,6.5,Math.min(1,dt*1.6));}   /* your feet run over the roof and that slows you */
    else if(F.h<Math.max(g,0)+0.12){
      if(g<0.25){endFlight('water');return;}
      if(F.t<2.5){F.h=g+0.12;F.vz=Math.max(F.vz,0.3);}else{F.on=false;F.down=true;F.h=g;F.hard=F.vz<-2.3||sp>15.5;}}
    F.tip-=dt;if(F.t>7&&!F.told){F.told=1;emitSim('flyTip',{text:'Turn left and right. Forward is faster, back is the brake'});}
    if(F.told===1&&F.t>26){F.told=2;emitSim('flyTip',{text:'The air rises where the kites circle. Land on the field with the white ring'});}
    if(agl<28&&g>0.3&&!F.low&&F.t>20){F.low=1;emitSim('flyTip',{text:'Hold back to brake just above the grass'});}
  }
  if(state.rel>Math.PI)state.rel-=Math.PI*2;else if(state.rel<-Math.PI)state.rel+=Math.PI*2;
  if(!state.veh)return;v.x=state.dx;v.y=state.s-CITY_S0;v.h=state.rel;v.stroke=F.h;v.col.dx=v.x;v.col.s=state.s;state.stamina=clamp(state.stamina+5*dt,0,100);
}
/* ---- the wing: an arch of cells, its lines and the seat ---- */
var WING={R:5.4,up:7.4},FLY={wings:null,kites:null};
function wingPoint(u,w){ /* u -1 to 1 along the wing, w 0 front to 1 back */
  var a=u*1.02,c=2.7*(1-0.5*Math.pow(Math.abs(u),3)),r=WING.R+Math.sin(Math.PI*Math.pow(w,0.55))*0.3;
  return [Math.sin(a)*r,Math.cos(a)*r-WING.R,(0.34-w)*c];
}
function wingGeo(colour,accent,pilot){
  var n=18,m=5,P=[],K=[],c=new THREE.Color(),i,j;
  function tri(a,b,d){[a,b,d].forEach(function(q){P.push(q[0],q[1]+(pilot?WING.up:0),q[2]);K.push(c.r,c.g,c.b);});}
  for(i=0;i<n;i++)for(j=0;j<m;j++){var u0=i/n*2-1,u1=(i+1)/n*2-1,e=Math.abs(i-(n-1)/2),A=wingPoint(u0,j/m),B=wingPoint(u1,j/m),C=wingPoint(u1,(j+1)/m),E=wingPoint(u0,(j+1)/m);
    c.setHex(e>6?accent:j===0?0x2b2b33:j>2&&e<3?0xffffff:colour);if(i%2)c.multiplyScalar(0.93);tri(A,E,B);tri(B,E,C);}
  if(pilot){var d=new THREE.BoxGeometry(1,1,1).toNonIndexed(),p=d.attributes.position;[[0,0.75,0,0.5,0.75,0.45,0x2b3a55],[0,0.32,0.45,0.42,0.3,0.9,0x2b2b33],[0,1.3,0,0.3,0.32,0.3,0xe8731e]].forEach(function(q){c.setHex(q[6]);for(i=0;i<p.count;i++){P.push(p.getX(i)*q[3]+q[0],p.getY(i)*q[4]+q[1],p.getZ(i)*q[5]+q[2]);K.push(c.r,c.g,c.b);}});}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.computeVertexNormals();return g;
}
var wingMat=null;
function wingMaterial(){if(!wingMat){wingMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0xffffff,emissiveIntensity:0});
  wingMat.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance=diffuseColor.rgb*.16;');};}return wingMat;}   /* cloth lets a little light through */
function wingMesh(colour,accent){
  var g=new THREE.Group(),w=new THREE.Mesh(wingGeo(colour,accent),wingMaterial()),L=[],i;w.castShadow=true;
  for(i=0;i<9;i++){var u=i/4-1;[0.08,0.62].forEach(function(k){var q=wingPoint(u*0.94,k),sd=u<0?-1:1,e=u===0?0.12:sd*0.26;L.push(q[0],q[1]+WING.up,q[2],e,1.75,0.05);});}
  var lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(L,3));var l=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x3a3a40,transparent:true,opacity:0.7}));
  var B=new THREE.BoxGeometry(1,1,1),seat=new THREE.Mesh(partGeo([[B,0x2b2b33,0,0.62,-0.2,0.52,0.14,0.62],[B,0x2b2b33,0,0.98,-0.42,0.5,0.72,0.16],[B,0xd8432c,0,1.0,-0.52,0.34,0.4,0.08],[B,0x4a4a55,-0.26,1.4,-0.16,0.05,0.75,0.05],[B,0x4a4a55,0.26,1.4,-0.16,0.05,0.75,0.05]]),TM.bits);seat.castShadow=true;
  g.add(w,l,seat);g.userData={wing:w,lines:l,seat:seat};[g,w,l,seat].forEach(function(o){o.frustumCulled=false;});return g;
}
function wingDraw(v,m,me,d,dt,t){
  var fly=me?state.fly:null,by=v.by&&v.stroke>0;m.visible=d<(by?1600:260);if(!m.visible)return;
  var k=fly?fly.k:by?1:0,y=fly?fly.h:by?v.stroke:cityY(v.x,v.y),U=m.userData,bank=fly?fly.bank:0,rock=k*Math.sin(t*1.1)*0.025,a=k*Math.PI/2;
  m.position.set(v.x,y,-(v.y+CITY_S0));m.rotation.set(fly&&fly.on?clamp(-fly.vz*0.03,-0.12,0.12):0,Math.PI-v.h,bank*0.85+rock,'YXZ');
  var bx=v.x-Math.sin(v.h)*6,by2=v.y-Math.cos(v.h)*6,rise=k<1?cityY(bx,by2)-cityY(v.x,v.y):0;
  U.wing.position.set(0,lerp(rise+0.2,WING.up,Math.sin(a)),-6*Math.cos(a));U.wing.scale.y=lerp(0.1,1,k);U.wing.rotation.x=(1-k)*Math.atan(rise/6)-(k>0&&k<1?Math.sin(k*Math.PI)*0.7:0);U.lines.visible=k>0.97;
  if(me){
    var air=fly.on?1:0;walkerG.visible=true;walkerG.position.copy(m.position);walkerG.rotation.set(-m.rotation.x,-v.h,-m.rotation.z,'YXZ');
    fly.sit=lerp(fly.sit||0,air,Math.min(1,dt*2.5));var br=input.rein&&fly.on?0.7:0;
    POSE=null;if(fly.sit>0.35){POSE=SEAT.wing;POSE.dy=-br*0.55;POSE.dz=0;}
    if(fly.on&&fly.vz>0.25){fly.beep-=dt;if(fly.beep<=0){fly.beep=lerp(0.75,0.2,clamp(fly.vz/3.5,0,1));tone(520+fly.vz*110,0.08,'sine',0.028);}}   /* the pilot's climb beeper */
  }
}
/* ---- the hill, the field, and everybody else in the sky ---- */
function buildFlying(){
  FLY.wings=FLY.kites=null;if(!inPokhara()||!TM)return;
  var B=new THREE.BoxGeometry(1,1,1),C=new THREE.CylinderGeometry(0.5,0.5,1,8),i,q=[],h=Math.atan2(cityY(LAUNCH[0]-30,LAUNCH[1])-cityY(LAUNCH[0]+30,LAUNCH[1]),cityY(LAUNCH[0],LAUNCH[1]-30)-cityY(LAUNCH[0],LAUNCH[1]+30));   /* straight down the slope */
  CITY.taken.push([LAUNCH[0],LAUNCH[1]+CITY_S0,20],[LAUNCH[0]+Math.sin(h)*26,LAUNCH[1]+Math.cos(h)*26+CITY_S0,18],[FIELD[0],FIELD[1]+CITY_S0,30]);
  [[0,0xe8731e,0x1f5fa8],[-13,0x2f9bd8,0xf2c33c],[13,0xd6336c,0x5b2a86]].forEach(function(w){var x=LAUNCH[0]+Math.cos(h)*w[0],y=LAUNCH[1]-Math.sin(h)*w[0],v={id:'wing'+PARK.length,kind:'wing',x:x,y:y,h:h,home:[x,y,h],stroke:0,col:{s:y+CITY_S0,dx:x,r:0.5}};
    PARK.push(v);colliders.push(v.col);var m=wingMesh(w[1],w[2]);world.add(m);parkMeshes.push(m);});
  function sock(x,y){var g=cityY(x,y),z=-(y+CITY_S0);q.push([C,0xe8e2d6,x,g+2.6,z,0.09,5.2,0.09]);for(var k=0;k<4;k++)q.push([C,k%2?0xffffff:0xe8582c,x,g+5.0,z-0.35-k*0.5,0.62-k*0.1,0.5,0.62-k*0.1,0,Math.PI/2]);}
  sock(LAUNCH[0]+Math.cos(h)*20+Math.sin(h)*6,LAUNCH[1]-Math.sin(h)*20+Math.cos(h)*6);sock(FIELD[0]+22,FIELD[1]+8);
  for(i=0;i<72;i++){var a=i/72*6.2832,x=FIELD[0]+Math.cos(a)*14,y=FIELD[1]+Math.sin(a)*14;q.push([C,0xffffff,x,cityY(x,y)+0.05,-(y+CITY_S0),1.5,0.12,1.5]);if(i%12===0)for(var j=0;j<4;j++){var X=FIELD[0]+Math.cos(a)*j,Y=FIELD[1]+Math.sin(a)*j;q.push([B,0xe8582c,X,cityY(X,Y)+0.05,-(Y+CITY_S0),1.3,0.12,1.3]);}}
  var m=new THREE.Mesh(partGeo(q),TM.bits);m.castShadow=m.receiveShadow=true;world.add(m);
  var sx=LAUNCH[0]-Math.cos(h)*20,sy=LAUNCH[1]+Math.sin(h)*20,sg=makeSign(sy+CITY_S0,sx,'Paragliding','प्याराग्लाइडिङ');if(sg)sg.rotation.y=-h;
  var W=FLY.wings=new THREE.InstancedMesh(wingGeo(0xffffff,0xe0e0e0,true),wingMaterial(),9),cl=[0xe8582c,0x2f7fd0,0xf2c33c,0x3fae5a,0xd6336c,0xff9a3c,0x7a4fc0,0x33b5b0,0xe03a3a];cl.forEach(function(c,i){W.setColorAt(i,_cg.setHex(c));});W.frustumCulled=false;world.add(W);
  var kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0.5,-0.95,0.16,0,0,0,-0.28,0,0,0.5,0,0,-0.28,0.95,0.16,0,0,0,-0.2,-0.17,0,-0.62,0.17,0,-0.62],3));kg.computeVertexNormals();
  var K=FLY.kites=new THREE.InstancedMesh(kg,new THREE.MeshLambertMaterial({color:0x3a2a1e,side:THREE.DoubleSide}),THERMALS.length*3);K.frustumCulled=false;world.add(K);
}
var _fo=new THREE.Object3D();
function flyingDraw(dt,t){
  var W=FLY.wings,K=FLY.kites;if(!W)return;var h=worldClock.hour,i;W.visible=h>7.4&&h<18;K.visible=h>7&&h<18.4;_fo.rotation.order='YXZ';
  if(W.visible){for(i=0;i<9;i++){var lake=i>6,q=lake?[[-420,1250],[120,1500]][i-7]:THERMALS[i%6],r=lake?170:62+i*9,w=(i%2?1:-1)*(lake?0.06:0.15),a=t*w+i*2.1,x=q[0]+Math.cos(a)*r,y=q[1]+Math.sin(a)*r*(lake?1.4:1),z=(lake?190+i*14:Math.max(0,cityY(q[0],q[1]))+150+i*34)+Math.sin(t*0.05+i*1.9)*55,hd=Math.atan2(-Math.sin(a)*w,Math.cos(a)*w);
      _fo.position.set(x,z,-(y+CITY_S0));_fo.rotation.set(0,Math.PI-hd,(w>0?-1:1)*(lake?0.12:0.36));_fo.scale.setScalar(1);_fo.updateMatrix();W.setMatrixAt(i,_fo.matrix);}W.instanceMatrix.needsUpdate=true;}
  if(K.visible){for(i=0;i<THERMALS.length*3;i++){var c=THERMALS[(i/3)|0],b=t*0.42+i*2.3,R=17+(i%3)*8,gz=Math.max(0,cityY(c[0],c[1]))+75+(i%3)*60+Math.sin(t*0.11+i)*12;
      if(state.fly&&state.fly.on&&Math.hypot(c[0]-state.dx,c[1]-state.s+CITY_S0)<700)gz=Math.max(gz,state.fly.h+14*(i%3)-4);   /* they show you the way at your own height */
      _fo.position.set(c[0]+Math.cos(b)*R,gz,-(c[1]+Math.sin(b)*R+CITY_S0));_fo.rotation.set(0,b+Math.PI,-0.35);_fo.scale.setScalar(1.15);_fo.updateMatrix();K.setMatrixAt(i,_fo.matrix);}K.instanceMatrix.needsUpdate=true;}
}
/* ---- drawing them, and you in them ---- */
/* the car from the driver's seat (on the right, as in Nepal): drawn only for your own eyes, in place of the car */
var CABIN=null;
function cabin(paint){
  if(CABIN&&CABIN.parent===world&&CABIN.userData.paint===paint)return CABIN;if(CABIN&&CABIN.parent)CABIN.parent.remove(CABIN);
  var B=new THREE.BoxGeometry(1,1,1),Cy=new THREE.CylinderGeometry(0.5,0.5,1,14),I=new THREE.IcosahedronGeometry(0.5,1),D=0x26262b,D2=0x35353c,g=new THREE.Group(),m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),q=[
    [B,paint,0,0.93,1.62,1.46,0.08,1.05,0,0.10],[B,paint,-0.5,0.975,1.6,0.05,0.05,0.95,0,0.10],[B,paint,0.5,0.975,1.6,0.05,0.05,0.95,0,0.10],   /* bonnet */
    [B,D,0,0.93,0.86,1.5,0.22,0.52],[B,D2,0,1.05,0.92,1.5,0.03,0.42],[B,D2,0.02,0.86,0.60,0.34,0.24,0.06],[B,0x9fd0c8,0.02,0.90,0.565,0.22,0.09,0.01],   /* dashboard and radio */
    [B,D,-0.33,1.08,0.76,0.36,0.10,0.14],[Cy,0xf2efe4,-0.41,1.085,0.685,0.10,0.01,0.10,0,Math.PI/2],[Cy,0xf2efe4,-0.26,1.085,0.685,0.10,0.01,0.10,0,Math.PI/2],[B,0xd8432c,-0.41,1.10,0.677,0.008,0.045,0.006,0,0,0.5],[B,0xd8432c,-0.26,1.10,0.677,0.008,0.045,0.006,0,0,-0.7],
    [B,paint,-0.77,0.78,0.0,0.07,0.5,1.9],[B,paint,0.77,0.78,0.0,0.07,0.5,1.9],[B,D2,-0.72,1.04,0.0,0.05,0.03,1.7],[B,D2,0.72,1.04,0.0,0.05,0.03,1.7],                /* doors */
    [B,D,-0.73,1.38,0.72,0.055,0.80,0.055,0,-0.62],[B,D,0.73,1.38,0.72,0.055,0.80,0.055,0,-0.62],[B,D,0,1.73,0.42,1.5,0.07,0.10],[B,D,0,1.765,-0.2,1.5,0.03,1.2],       /* pillars and roof */
    [B,D,0.02,1.62,0.46,0.24,0.075,0.03],[B,0xa9c4d4,0.02,1.62,0.443,0.215,0.055,0.006],                                                                         /* mirror */
    [B,D2,-0.33,0.80,0.62,0.05,0.05,0.34,0,0.5]],i;
  for(i=0;i<13;i++){var u=i/12*2-1;q.push([I,i%2?0xf39a1e:0xf6c12c,u*0.62,1.125,1.08-u*u*0.05,0.075,0.055,0.075,1]);}                                     /* marigolds along the dashboard */
  for(i=0;i<15;i++){var w=1-i/7;q.push([B,FLAG_COLORS[i%5],w*0.62,1.685-(1-w*w)*0.03,0.50,0.055,0.045,0.004]);}                                                    /* and little prayer flags on top */
  var b=new THREE.Mesh(partGeo(q),m);b.receiveShadow=true;g.add(b);
  var T=new THREE.TorusGeometry(0.175,0.018,8,26),sl=0xd9a884,ku=0x8a3b2a,wh=new THREE.Mesh(partGeo([[T,0x17171a,0,0,0,1,1,1],[B,0x2b2b31,0,0,0,0.33,0.035,0.02],[B,0x2b2b31,0,-0.085,0,0.035,0.16,0.02],[Cy,0x2b2b31,0,0,0,0.09,0.03,0.09,0,Math.PI/2],
    [I,sl,-0.17,0.05,-0.02,0.075,0.10,0.085],[I,sl,0.17,0.05,-0.02,0.075,0.10,0.085],[Cy,ku,-0.20,-0.09,-0.17,0.085,0.34,0.085,0,0.95],[Cy,ku,0.20,-0.09,-0.17,0.085,0.34,0.085,0,0.95]]),m);   /* wheel, hands and sleeves */
  wh.position.set(-0.33,1.05,0.55);wh.rotation.x=0.42;g.add(wh);g.userData={paint:paint,wheel:wh};world.add(g);return CABIN=g;
}
var JOLT={t:9,k:0};   /* the wheels drop in and spring out again */
function parkDraw(dt,t){JOLT.t+=dt;POSE=null;if(CABIN)CABIN.visible=false;
  if(!parkMeshes.length)return;
  PARK.forEach(function(v,i){
    var m=parkMeshes[i],me=state.veh===v,d=Math.hypot(v.x-state.dx,v.y-state.s+CITY_S0);if(v.kind==='wing'){wingDraw(v,m,me,d,dt,t);return;}m.visible=d<260;if(!m.visible)return;var y,rx=0,rz=0;
    if(v.kind==='boat'){y=LAKE_Y+0.1+Math.sin(t*1.3+i)*0.035;rz=Math.sin(t*0.9+i*2)*0.03;rx=me?-Math.max(0,Math.sin((state.stroke||0)*6.2832))*0.03:0;}
    else{var f=v.kind==='car'?1.25:0.7,a=cityY(v.x+Math.sin(v.h)*f,v.y+Math.cos(v.h)*f),b=cityY(v.x-Math.sin(v.h)*f,v.y-Math.cos(v.h)*f);y=(a+b)/2+0.08;rx=-Math.atan2(a-b,2*f);m.userData.lean=lerp(m.userData.lean||0,me&&v.kind==='moto'?steer()*clamp(state.speed/12,0,1)*0.42:0,Math.min(1,dt*6));rz=v.kind==='moto'?(me?m.userData.lean:-0.16):0;}
    if(me&&JOLT.t<1){var jo=Math.exp(-JOLT.t*6)*Math.sin(JOLT.t*22)*JOLT.k;y-=jo*0.13;rx+=jo*0.05;}
    m.position.set(v.x,y,-(v.y+CITY_S0));m.rotation.set(rx,Math.PI-v.h,rz,'YXZ');
    var mv=m.geometry.attributes.mv;if(v.kind==='boat'){var ph=me?(state.stroke||0)*6.2832+1.2:v.by?(v.stroke||0)*6.2832+1.2:0.4,amp=me||v.by?1:0;if(mv.array[0]!==ph||mv.array[1]!==amp){for(var k=0;k<mv.count;k++){mv.array[k*2]=ph;mv.array[k*2+1]=amp;}mv.needsUpdate=true;}}
    if(me&&v.kind==='car'&&eyesOn()){var cb=cabin(v.paint);cb.visible=true;m.visible=false;cb.position.copy(m.position);cb.rotation.copy(m.rotation);v.turned=lerp(v.turned||0,steer(),Math.min(1,dt*7));cb.userData.wheel.rotation.z=v.turned*0.6;}
    if(me){ /* sit the rider in it */
      walkerG.visible=v.kind!=='car';var up=v.kind==='boat'?-0.42:-0.06,back=v.kind==='boat'?0.05:0.22;
      walkerG.position.set(v.x-Math.sin(v.h)*back,y+up,-(v.y-Math.cos(v.h)*back+CITY_S0));walkerG.rotation.set(-rx,-v.h,-rz,'YXZ');
      var pull=v.kind==='boat'?Math.sin((state.stroke||0)*6.2832+1.2)*0.45:0;
      POSE=SEAT[v.kind==='boat'?'boat':'moto'];POSE.lean=v.kind==='boat'?-0.12+pull*0.5:-0.32;POSE.dz=v.kind==='boat'?-pull*0.42:0;POSE.dy=v.kind==='boat'?-Math.abs(pull)*0.12:0;POSE.turn=steer();
    }
  });
  if(!state.veh&&walkerG.rotation.x){walkerG.rotation.x=walkerG.rotation.z=0;}
}
/* ================= RIDING TOGETHER =================
   Everybody runs their own game and sends out a small record of where they are,
   about 15 times a second. NET.friends holds the records that came in, and
   friendAt() reads them a moment late, so the movement stays smooth.
   A `wire` carries the records: the room of the shared page, or, in one
   browser, a second tab. What comes in is only ever read as numbers and a name. */
var NET={wire:null,me:'',name:'',busy:false,note:'',friends:{},sendT:0,last:'',hi:0,joined:0};
var NET_DELAY=140,NET_COLOURS=['#ff8a3c','#3fa7e0','#5fc25f','#d86ad0','#f2c33c','#ff6b6b'];
function netRecord(){ /* what the others get to know */
  var p=state.player,v=p.veh,h=p.horseSpot||{},r=function(n){return Math.round((n||0)*100)/100;};
  return {g:1,n:NET.name,z:state.chapter,on:/^(playing|moving|photo)$/.test(state.mode)?1:0,x:r(p.dx),y:r(p.s-CITY_S0),h:r(p.rel),v:r(p.speed),j:r(p.jumpY),
    l:LOOKS.pick,q:LOOKS.tint,m:p.mounted?1:0,k:v?PARK.indexOf(v):-1,o:v?r(v.kind==='wing'?(p.fly?p.fly.h:0):p.stroke%1000):0,a:r(h.dx),b:r((h.s||0)-CITY_S0),c:r(h.rel),e:NET.hi,w:Math.round(worldClock.hour*1000)/1000,t:NET.joined};
}
function num(q,lo,hi){q=+q;return isFinite(q)?clamp(q,lo,hi):0;}
function netHear(id,d){ /* a record came in: keep only what we understand */
  if(id===NET.me||!d||d.g!==1)return;
  var f=NET.friends[id];if(!f){if(Object.keys(NET.friends).length>=7)return;f=NET.friends[id]={id:id,buf:[],hi:-1,wave:0,ph:0};}
  f.name=String(d.n||'').replace(/[^\p{L}\p{M}\p{N} ._-]/gu,'').slice(0,16)||'Friend';
  f.buf.push({at:performance.now(),x:num(d.x,-2e4,2e4),y:num(d.y,-2e4,2e4),h:num(d.h,-7,7),v:num(d.v,-40,40),j:num(d.j,0,9),a:num(d.a,-2e4,2e4),b:num(d.b,-2e4,2e4),c:num(d.c,-7,7),o:num(d.o,0,2000)});
  if(f.buf.length>24)f.buf.shift();
  var fresh=f.zone===undefined;f.zone=num(d.z,0,20);f.look=HERO.look(String(d.l||'')).id;f.tint=Math.round(num(d.q,0,4));f.on=!!d.on;f.mounted=!!d.m;f.veh=Math.round(num(d.k,-1,60));f.hour=num(d.w,0,24);f.since=num(d.t,0,1e15);f.seen=performance.now();
  if(f.hi>=0&&d.e!==f.hi)f.wave=3;f.hi=num(d.e,0,1e6);
  if(fresh){showToast(f.name+' is here');tone(659,0.2,'triangle',0.08);tone(880,0.3,'triangle',0.08,null,0.12);netShow();}
}
function netGone(id){var f=NET.friends[id];if(!f)return;if(f.rig)scene.remove(f.rig.all);if(f.v)f.v.by=null;delete NET.friends[id];showToast(f.name+' has left');netShow();}
/* ---- the wires ---- */
function tabWire(code){ /* two tabs of the same browser; also how the tests ride together */
  if(!window.BroadcastChannel)return null;var ch;try{ch=new BroadcastChannel('jumride-'+code);}catch(e){return null;}
  var me='t'+Math.random().toString(36).slice(2,10);
  ch.onmessage=function(e){var d=e.data;if(d&&typeof d.from==='string')d.bye?netGone(d.from):netHear(d.from,d.rec);};
  return {me:me,send:function(r){ch.postMessage({from:me,rec:r});},close:function(){ch.postMessage({from:me,bye:1});ch.close();}};
}
function roomWire(code){ /* the room of the page itself: everyone who has it open and joined */
  if(!window.claude||!window.claude.use)return Promise.resolve(null);
  var late=new Promise(function(r){setTimeout(function(){r(null);},12000);});
  return Promise.race([late,window.claude.use('room').then(function(room){
    if(!room)return null;
    return room.join('ride-'+code).then(function(R){
      var w={me:'',send:function(r){R.presence({ride:r}).catch(function(){});},close:function(){off();R.leave().catch(function(){});}};
      var off=R.onPeers(function(c){
        c.peers.forEach(function(p){if(p.sameTab)w.me=NET.me=p.peer;});
        c.joined.concat(c.updated).forEach(function(p){if(!p.sameTab&&p.kind==='viewer'&&p.presence)netHear(p.peer,p.presence.ride);});
        c.left.forEach(function(p){netGone(p.peer);});
      },function(){netStop('The connection was lost');});
      return w;
    });
  }).catch(function(){return null;})]);
}
/* on a plain website there is no room to meet in yet, so the button stays away until there is a join code. localhost: two tabs, for the tests */
function friendsWork(){return !!(window.claude&&window.claude.use)||location.hostname==='localhost';}
function netStart(){
  if(NET.wire||NET.busy)return;NET.busy=true;NET.name=$('friendName').value.trim().slice(0,16)||'Rider';try{localStorage.setItem('rideName',NET.name);}catch(e){}
  NET.note='Looking for the others…';netShow();
  roomWire('together').then(function(w){
    NET.busy=false;w=w||tabWire('together');if(!w){NET.note='This page cannot connect riders.';netShow();return;}
    NET.wire=w;NET.me=w.me;NET.joined=Date.now();NET.last='';NET.room=!!(window.claude&&w.me===''||w.me[0]!=='t');NET.note='';netShow();
  });
}
function netStop(why){if(NET.wire){NET.wire.close();NET.wire=null;}Object.keys(NET.friends).forEach(netGone);NET.note=why||'';netShow();}
function netFrame(dt,t){
  if(!NET.wire)return;
  NET.sendT-=dt;NET.beat=(NET.beat||0)-dt;
  if(NET.sendT<=0){NET.sendT=0.066;var r=netRecord(),s=JSON.stringify(r);if(s!==NET.last||NET.beat<=0){NET.last=s;NET.beat=1;NET.wire.send(r);}}
  var now=performance.now(),host=null;
  Object.keys(NET.friends).forEach(function(id){var f=NET.friends[id];if(now-f.seen>9000){netGone(id);return;}if(f.on&&(!host||f.since<host.since))host=f;friendFrame(f,dt,t);});
  if(host&&host.since<NET.joined&&host.zone===state.chapter&&!(state.opening>0)&&Math.abs(host.hour-worldClock.hour)>0.03)worldClock.hour=host.hour;   /* one sky: whoever came first keeps the clock */
  NET.hudT=(NET.hudT||0)-dt;if(NET.hudT<=0){NET.hudT=0.5;friendChips();}
}
/* ---- where a friend is, a moment ago ---- */
function friendAt(f){
  var b=f.buf,t=performance.now()-NET_DELAY,i=b.length-1;if(i<0)return null;
  while(i>0&&b[i].at>t)i--;
  var p=b[i],q=b[i+1];
  if(!q){var e=Math.min(0.35,Math.max(0,(t-p.at)/1000));return {x:p.x+Math.sin(p.h)*p.v*e,y:p.y+Math.cos(p.h)*p.v*e,h:p.h,v:p.v,j:p.j,o:p.o,a:p.a,b:p.b,c:p.c};}
  if(Math.hypot(q.x-p.x,q.y-p.y)>25)return q;
  var k=clamp((t-p.at)/Math.max(1,q.at-p.at),0,1);
  return {x:lerp(p.x,q.x,k),y:lerp(p.y,q.y,k),h:angleLerp(p.h,q.h,k),v:lerp(p.v,q.v,k),j:lerp(p.j,q.j,k),o:q.o<p.o?q.o:lerp(p.o,q.o,k),a:q.a,b:q.b,c:q.c};
}
/* ---- a second horse and rider ---- */
function copyRig(root,parts){ /* a copy that shares the shapes; also tells which joint became which */
  var c=root.clone(true),A=[],B=[];root.traverse(function(o){A.push(o);});c.traverse(function(o){B.push(o);});
  return {g:c,parts:parts.map(function(p){return B[A.indexOf(p)];})};
}
function nameTag(text,colour){
  var c=document.createElement('canvas');c.width=256;c.height=64;var x=c.getContext('2d');x.font='700 32px "Segoe UI",system-ui,sans-serif';var w=Math.min(244,x.measureText(text).width+34);
  x.fillStyle=colour;x.beginPath();x.roundRect?x.roundRect(128-w/2,8,w,48,24):x.rect(128-w/2,8,w,48);x.fill();x.fillStyle='#1c120c';x.textAlign='center';x.textBaseline='middle';x.fillText(text,128,33,232);
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:true,transparent:true,fog:false}));s.scale.set(3.2,0.8,1);s.renderOrder=16;return s;
}
function friendRig(f){
  var n=0;for(var i=0;i<f.id.length;i++)n=(n*31+f.id.charCodeAt(i))%997;f.colour=NET_COLOURS[n%NET_COLOURS.length];
  if(ME.g.parent)ME.g.parent.remove(ME.g);   /* the horse is copied without you on it */
  var H=copyRig(horse,[horseBody,neckG,tailMesh,riderG,headG].concat(legs.map(function(l){return l.hip;}),legs.map(function(l){return l.knee;}))),W={g:new THREE.Group()},who=HERO.make(f.look,HERO.look(f.look).sw[f.tint]);W.g.add(who.g);
  H.parts[0].children.filter(function(o){return o.isInstancedMesh;}).forEach(function(o){H.reins=o;o.instanceMatrix=o.instanceMatrix.clone();});
  var coat=new THREE.Color([0x6d6a70,0xd9c7a8,0x4a3a34,0xb9a184][n%4]);
  H.g.traverse(function(o){if(o.isMesh&&o.material.color){o.material=o.material.clone();o.material.color.multiply(coat);}});
  var all=new THREE.Group();all.add(H.g);all.add(W.g);var tag=nameTag(f.name,f.colour);all.add(tag);scene.add(all);f.tagName=f.name+f.look+f.tint;
  H.g.visible=W.g.visible=true;H.parts[3].visible=true;H.g.rotation.order=W.g.rotation.order='YXZ';W.g.rotation.x=W.g.rotation.z=0;
  var N=legs.length;return {all:all,H:H,W:W,tag:tag,who:who,gait:{ph:0,v:0,air:0},horse:{body:H.parts[0],neck:H.parts[1],tail:H.parts[2],head:H.parts[4],reins:H.reins,legs:legs.map(function(l,i){return {hip:H.parts[5+i],knee:H.parts[5+N+i],front:l.front,x:l.hip.position.x};})}};
}
function friendFrame(f,dt,t){
  var q=friendAt(f),near=q&&f.on&&f.zone===state.chapter&&isCity()&&state.mode!=='title';if(q)f.at=q;f.near=near;
  if(!near){if(f.rig)f.rig.all.visible=false;if(f.v){f.v.by=null;if(f.v.kind==='wing')wingHome(f.v);f.v=null;}return;}
  if(!f.rig||f.tagName!==f.name+f.look+f.tint){if(f.rig)scene.remove(f.rig.all);f.rig=friendRig(f);}
  var R=f.rig,H=R.H,W=R.W,P=H.parts,sp=Math.abs(q.v),S=function(y){return -(y+CITY_S0);},fv=PARK[f.veh],gy=fv&&fv.kind==='wing'&&q.o>0?q.o:cityY(q.x,q.y)+Math.max(0,q.j);R.all.visible=true;f.wave=Math.max(0,f.wave-dt);
  /* the boat, car or motorbike they are in is the same one that stands in your town */
  var v=PARK[f.veh]||null;if(v===state.veh)v=null;if(f.v&&f.v!==v){f.v.by=null;if(f.v.kind==='wing')wingHome(f.v);}f.v=v;if(v){v.by=f.id;v.x=q.x;v.y=q.y;v.h=q.h;v.stroke=q.o;v.col.dx=q.x;v.col.s=q.y+CITY_S0;}
  /* the horse: under them, or waiting where they left it */
  var hx=f.mounted?q.x:q.a,hy=f.mounted?q.y:q.b,hh=f.mounted?q.h:q.c,hs=f.mounted?sp:0,g=cityY(hx,hy),c=Math.cos(hh)*3,s=Math.sin(hh)*3;
  H.g.position.set(hx,f.mounted?gy:g,S(hy));H.g.rotation.y=-hh;H.g.rotation.x=f.mounted?clamp(Math.atan2(cityY(hx+s,hy+c)-cityY(hx-s,hy-c),6),-0.4,0.45):0;
  var seat=horseMove(R.horse,R.gait,hs,f.mounted&&q.j>0.05,dt,t,f.mounted?0:Math.max(0,Math.sin(t*0.45+1))*0.5),place=f.mounted?P[3]:W.g;if(R.who.g.parent!==place)place.add(R.who.g);P[3].visible=f.mounted;
  if(f.mounted)seatRider(R.who,seat,dt,0);reinTo(R.horse,R.who,f.mounted);
  /* on foot, or sitting in what they took */
  W.g.visible=!f.mounted&&!(v&&v.kind==='car');var up=0;
  if(W.g.visible){
    var boat=v&&v.kind==='boat',y=boat?LAKE_Y+0.1-0.42:gy+(v?-0.06:0),pull=boat?Math.sin(q.o*6.2832+1.2)*0.45:0;
    W.g.position.set(q.x,y,S(q.y));W.g.rotation.y=-q.h;
    if(v){var ps=SEAT[v.kind]||SEAT.moto;if(boat)ps.lean=-0.12+pull*0.5;holdTo(ps,0,-pull*0.42);HERO.move(R.who,ps,dt);}
    else HERO.move(R.who,{v:q.v,air:q.j>0.05?1:0,wave:f.wave},dt);up=2.0;
  }else up=f.mounted?3.2:2.5;
  var d=Math.hypot(q.x-state.dx,q.y-state.s+CITY_S0),z=clamp(d/16,0.8,5);R.tag.position.set(q.x,gy+up+0.3*z,S(q.y));R.tag.scale.set(2.6*z,0.65*z,1);
  if(f.wave>2.9){tone(523.25,0.3,'sine',0.07);tone(659.25,0.4,'sine',0.06,null,0.1);showToast(f.name+' says Namaste 🙏');f.wave=2.8;}
}
/* ---- on screen ---- */
function friendList(){return Object.keys(NET.friends).map(function(k){return NET.friends[k];});}
function netShow(){
  var on=!!NET.wire,l=friendList();$('friendGo').textContent=NET.busy?'Connecting…':on?'Stop riding together':'Ride together';
  $('friendName').disabled=on||NET.busy;$('friendNote').textContent=NET.note||(on?l.length?l.map(function(f){return f.name;}).join(', ')+(l.length>1?' are':' is')+' riding with you.':'You are in. Now your friend opens the same page and presses Ride together.':'');friendChips();
}
function friendChips(){
  var box=$('friends'),l=NET.wire?friendList():[];while(box.children.length>l.length)box.removeChild(box.lastChild);
  while(box.children.length<l.length){var b=document.createElement('button');b.appendChild(document.createElement('i'));b.appendChild(document.createElement('span'));b.addEventListener('click',function(){goToFriend(this.dataset.id);});box.appendChild(b);}
  l.forEach(function(f,i){var b=box.children[i],q=f.at,d=q?Math.hypot(q.x-state.dx,q.y-state.s+CITY_S0):0;b.dataset.id=f.id;b.firstChild.style.background=f.colour||'#fff';
    b.lastChild.textContent=f.name+(!f.on?' · resting':f.zone!==state.chapter?' · somewhere else':d<1000?' · '+Math.round(d)+' m':' · '+(d/1000).toFixed(1)+' km');b.title='Go to '+f.name;});
}
function goToFriend(id){
  var f=NET.friends[id];if(!f||!f.at||!f.on||state.mode!=='playing'||state.mission.talk||state.opening>0)return;
  if(f.zone!==state.chapter){showToast(f.name+' is on another part of the way');return;}
  if(state.veh)leaveVeh();if(state.veh)return;
  fadeTo(function(){
    var q=f.at,n=nearestStreet(q.x,q.y),x=q.x,y=q.y;
    for(var i=0;i<40;i++){var a=i*2.4,r=3+i*0.35,X=q.x+Math.sin(a)*r,Y=q.y+Math.cos(a)*r;if(cityFree(X,Y,1.1)){x=X;y=Y;break;}if(i===39){x=n.x;y=n.y;}}
    function land(){state.dx=x;state.s=y+CITY_S0;state.rel=Math.atan2(q.x-x,q.y-y);state.speed=0;state.mounted=true;state.camYaw=-state.rel;if(tiled())settleTiles(330,TILE.ground);cullChunks(state.s);setMountUI();placeAvatar(0.016,0,true);state.mode='playing';}
    if(tiled())loadMaps(filesNear(x,y,700),land);else land();
  });
}
/* ================= SOUND =================
   Everything you hear is made here by the browser: no recordings, nothing to
   download. SOUND_MIX says how loud each thing is; change a number to change
   the balance. soundFrame() runs ten times a second and only turns volumes up
   and down, by where you are, how fast you go and the hour. */
var SOUND_MIX={wind:0.42,hoof:0.8,harness:0.07,bell:0.5,music:0.44,lake:0.30,river:0.5,crickets:0.09,birds:0.10,engine:0.30,crowd:0.9,animals:0.34,story:1.7,people:1.6};
var audioCtx=null,masterGain=null,muted=false,snd=null;
try{muted=localStorage.getItem('trek-muted')==='1';}catch(e){}
function initAudio(){
  if(audioCtx){if(audioCtx.state==='suspended'&&!document.hidden)audioCtx.resume();return;}
  try{
    audioCtx=new (window.AudioContext||window.webkitAudioContext)();
    masterGain=audioCtx.createGain();masterGain.gain.value=muted?0:0.9;
    var lim=audioCtx.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=5;lim.attack.value=0.004;lim.release.value=0.25;
    masterGain.connect(lim);lim.connect(audioCtx.destination);
    buildSounds();
  }catch(e){audioCtx=null;snd=null;}
}
/* a buffer drawn by a function of time, with an optional level to bring its peak to */
function makeBuf(sec,peak,draw){
  var sr=audioCtx.sampleRate,n=Math.floor(sec*sr),b=audioCtx.createBuffer(1,n,sr),d=b.getChannelData(0),i,m=0;
  draw(d,n,sr);for(i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));if(peak&&m)for(i=0;i<n;i++)d[i]*=peak/m;return b;
}
function noiseLoop(sec,soft){ /* noise whose end runs into its start, so the loop has no click */
  return makeBuf(sec,0.9,function(d,n,sr){var f=Math.floor(sr*0.5),t=new Float32Array(n+f),a=0,i;for(i=0;i<n+f;i++){var w=Math.random()*2-1;a+=(w-a)*soft;t[i]=soft<1?a:w;}
    for(i=0;i<n;i++)d[i]=t[i];for(i=0;i<f;i++){var k=i/f;d[i]=t[i]*Math.sqrt(k)+t[n+i]*Math.sqrt(1-k);}});
}
function gainNode(v,to){var g=audioCtx.createGain();g.gain.value=v;g.connect(to||masterGain);return g;}
function filterNode(type,f,q,to){var n=audioCtx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(to);return n;}
function loopInto(buf,to){var s=audioCtx.createBufferSource();s.buffer=buf;s.loop=true;s.connect(to);s.start(0,Math.random()*buf.duration);return s;}
function panNode(to){var p=audioCtx.createStereoPanner?audioCtx.createStereoPanner():audioCtx.createGain();p.connect(to);return p;}
function setPan(p,v){if(p.pan)p.pan.setTargetAtTime(clamp(v,-1,1),audioCtx.currentTime,0.15);}
function hoofBuf(hard,k){ /* hard: hoof on the road; soft: on grass and trail */
  return makeBuf(0.16,0.9,function(d,n,sr){var a=0,f=hard?820+k*130:0;for(var i=0;i<n;i++){var t=i/sr,w=Math.random()*2-1;a+=(w-a)*(hard?0.5:0.09);
    d[i]=hard?Math.sin(6.283*f*t*(1-t*1.2))*Math.exp(-t*62)*0.8+Math.sin(6.283*f*2.31*t)*Math.exp(-t*110)*0.35+a*Math.exp(-t*170)*0.8+Math.sin(6.283*150*t)*Math.exp(-t*45)*0.5
      :a*Math.exp(-t*38)*2.2+Math.sin(6.283*(88+k*9)*t*(1-t))*Math.exp(-t*34)*0.9;}});
}
function bellBuf(f,sec,parts){return makeBuf(sec,0.9,function(d,n,sr){parts.forEach(function(p){for(var i=0;i<n;i++){var t=i/sr;d[i]+=Math.sin(6.283*f*p[0]*t)*p[1]*Math.exp(-t*p[2])*Math.min(1,t*700);}});for(var i=n-2000;i<n;i++)d[i]*=(n-i)/2000;});}
function buildSounds(){
  var S={t:0,n:{},hoofHard:[],hoofSoft:[],nextBell:4,nextBird:1,tune:0,tuneAt:2,wash:0},N=S.n;
  var white=noiseLoop(3,1),soft=noiseLoop(5,0.06);
  /* echo from the hills: far sounds go through this */
  var sr=audioCtx.sampleRate,len=Math.floor(sr*2.4),ir=audioCtx.createBuffer(2,len,sr);
  for(var c=0;c<2;c++){var d=ir.getChannelData(c),a=0;for(var i=0;i<len;i++){var k=i/len;a+=((Math.random()*2-1)-a)*(0.65-0.5*k);d[i]=a*Math.pow(1-k,2.6);}}
  var echo=audioCtx.createConvolver();echo.buffer=ir;echo.connect(masterGain);S.echo=echo;
  /* wind: a low body and a thin whistle high up */
  N.wind=gainNode(0);S.windF=filterNode('lowpass',380,0.4,filterNode('highpass',130,0.5,N.wind));loopInto(soft,S.windF);
  N.whistle=gainNode(0);S.whistleF=filterNode('bandpass',900,5,N.whistle);loopInto(white,S.whistleF);
  /* water */
  N.river=gainNode(0);loopInto(white,filterNode('bandpass',620,0.5,N.river));
  N.lake=gainNode(0);loopInto(soft,filterNode('bandpass',480,0.6,N.lake));
  /* crickets */
  var cb=makeBuf(4,0.9,function(d,n,sr){[[4300,0,0.52],[3850,0.21,0.8],[4700,0.37,1.0]].forEach(function(c){for(var t0=c[1];t0<3.8;t0+=c[2])for(var p=0;p<3;p++){
    var st=Math.floor((t0+p*0.045)*sr),m=Math.floor(0.03*sr);for(var k=0;k<m&&st+k<n;k++)d[st+k]+=Math.sin(k/sr*6.2832*c[0])*Math.sin(k/m*Math.PI);}});});
  N.crickets=gainNode(0);loopInto(cb,N.crickets);
  for(i=0;i<4;i++){S.hoofHard.push(hoofBuf(true,i));S.hoofSoft.push(hoofBuf(false,i));}
  S.harness=[3150,3620,2870].map(function(f){return bellBuf(f,0.4,[[1,1,13],[1.52,0.5,18],[2.63,0.25,26]]);});
  S.temple=bellBuf(392,3.6,[[0.5,0.5,0.9],[1,1,1.3],[1.19,0.55,1.7],[1.5,0.4,2.1],[2.02,0.45,2.8],[2.74,0.25,4.2],[3.76,0.12,7]]);
  S.yak=bellBuf(523,0.9,[[1,1,6],[1.47,0.7,8],[2.09,0.45,11],[3.3,0.2,18]]);
  /* the street: an engine that follows the nearest one, voices you cannot make out, horns and animals */
  var eb=makeBuf(1,0.8,function(d,n,sr){var a=0;for(var i=0;i<n;i++){var t=i/sr,p=(t*26)%1,w=Math.random()*2-1;a+=(w-a)*0.22;d[i]=Math.exp(-p*7)*(Math.sin(6.283*78*t)+a*1.3)+Math.sin(6.283*52*t)*0.35;}});
  S.engPan=panNode(masterGain);N.engine=gainNode(0,S.engPan);S.eng=loopInto(eb,filterNode('lowpass',760,0.5,N.engine));
  var vb=makeBuf(6,0.8,function(d,n,sr){for(var v=0;v<9;v++){var f=110+v*23+(v%3)*60,a=0,ph=Math.random()*9,sp=2.2+Math.random()*2.4,k=Math.round(sp*6)/6*6.2832,e=0;for(var i=0;i<n;i++){var t=i/sr,g=Math.max(0,Math.sin(k*t+ph))*Math.max(0,Math.sin(6.2832*t/6*(1+v%4)+v));e+=((Math.random()*2-1)-e)*0.12;d[i]+=(Math.sin(6.2832*Math.round(f*6)/6*t+Math.sin(k*t)*1.4)*0.6+Math.sin(6.2832*Math.round(f*2.02*6)/6*t)*0.35+e)*g;}}});
  N.crowd=gainNode(0);S.murmur=loopInto(vb,gainNode(0.4,filterNode('bandpass',620,0.7,N.crowd)));
  /* the real thing, once the voices are here: many people at once, joined end to start */
  loadMap('voices',function(){withClip('crowd',function(b){var sr=b.sampleRate,c=Math.floor(sr*0.06),f=Math.floor(sr*0.6),q=b.getChannelData(0),n=q.length-2*c-f,
    o=audioCtx.createBuffer(1,n,sr),d=o.getChannelData(0),i;for(i=0;i<n;i++)d[i]=q[c+f+i];for(i=0;i<f;i++){var k=i/f,j=n-f+i;d[j]=d[j]*Math.sqrt(1-k)+q[c+i]*Math.sqrt(k);}
    S.murmur.stop();S.murmur=loopInto(o,N.crowd);});},true);
  S.horn=makeBuf(0.42,0.7,function(d,n,sr){for(var i=0;i<n;i++){var t=i/sr;d[i]=(Math.sign(Math.sin(6.283*415*t))*0.5+Math.sign(Math.sin(6.283*523*t))*0.4)*Math.min(1,t*90)*Math.min(1,(0.42-t)*30)*(t>0.13&&t<0.19?0:1);}});
  S.splash=makeBuf(0.6,0.8,function(d,n,sr){var a=0;for(var i=0;i<n;i++){var t=i/sr;a+=((Math.random()*2-1)-a)*(0.35-0.3*t/0.6);d[i]=a*Math.min(1,t*30)*Math.exp(-t*6);}});
  S.bark=makeBuf(0.2,0.9,function(d,n,sr){var a=0;for(var i=0;i<n;i++){var t=i/sr,f=430+260*Math.sin(Math.min(1,t*9)*3.14);a+=((Math.random()*2-1)-a)*0.4;d[i]=(Math.sin(6.283*f*t)*0.7+Math.sin(6.283*f*2.1*t)*0.4+a*0.7)*Math.sin(Math.min(1,t/0.17)*3.14);}});
  S.moo=makeBuf(1.7,0.9,function(d,n,sr){var p=0;for(var i=0;i<n;i++){var t=i/sr,k=t/1.7,f=118+34*Math.sin(k*3.14);p+=6.283*f/sr;d[i]=(Math.sin(p)+Math.sin(p*2)*0.6+Math.sin(p*3)*0.45+Math.sin(p*5)*0.16)*Math.pow(Math.sin(k*3.14),0.7);}});
  S.cluck=makeBuf(0.14,0.9,function(d,n,sr){for(var i=0;i<n;i++){var t=i/sr,f=760-1500*t;d[i]=(Math.sin(6.283*f*t)+Math.sin(12.566*f*t)*0.5)*Math.sin(Math.min(1,t/0.12)*3.14);}});
  S.crow=makeBuf(1.6,0.9,function(d,n,sr){var p=0;[[0,0.16,620,760],[0.2,0.18,760,840],[0.42,1.05,900,560]].forEach(function(q){for(var i=0;i<q[1]*sr;i++){var k=i/sr/q[1],f=lerp(q[2],q[3],k)+Math.sin(k*40)*9,j=Math.floor(q[0]*sr)+i;p+=6.283*f/sr;d[j]+=(Math.sin(p)+Math.sin(p*2)*0.55+Math.sin(p*3)*0.4)*Math.pow(Math.sin(k*3.14),0.5);}});});
  /* the far-off tune: one way in, a little direct and mostly echo */
  S.musicPan=panNode(echo);N.music=gainNode(0,S.musicPan);S.musicF=filterNode('lowpass',1900,0.3,N.music);N.musicDry=gainNode(0.18);N.music.connect(N.musicDry);
  S.breath=white;snd=S;
}
function playBuf(buf,vol,rate,pan,echo,delay){
  if(!audioCtx||!snd||muted||document.hidden)return;
  var s=audioCtx.createBufferSource(),g=audioCtx.createGain(),p=panNode(echo?snd.echo:masterGain);
  s.buffer=buf;s.playbackRate.value=rate||1;g.gain.value=vol;if(p.pan)p.pan.value=clamp(pan||0,-1,1);
  s.connect(g);g.connect(p);if(echo&&echo<1){var d=gainNode(vol*(1-echo));s.connect(d);}
  s.start(audioCtx.currentTime+(delay||0));return s;
}
function hearVoice(e,k){ /* somebody in the street: louder when close, from the side they are on */
  var h=hearFrom(e.x,e.y,40);if(h.near<=0)return;withClip(e.id,function(b){playBuf(b,SOUND_MIX.people*k*h.near*h.near,0.95+Math.random()*0.1,h.pan);});
}
/* ---- hooves: four beats at a walk, two at a trot, a rolling run at a gallop ---- */
function hoofFall(n,hard,speedF){
  if(!snd)return;var set=hard?snd.hoofHard:snd.hoofSoft,v=(0.42+speedF*0.5)*(n%4===0?1:0.78)*SOUND_MIX.hoof*(hard?0.62:0.95);
  playBuf(set[n%4],v*(0.85+Math.random()*0.3),0.94+Math.random()*0.12,(n%2?0.12:-0.12));
  if(n%2===0)playBuf(snd.harness[(n>>1)%3],SOUND_MIX.harness*(0.5+speedF*0.7)*(0.6+Math.random()*0.6),0.97+Math.random()*0.06,Math.random()*0.4-0.2);
}
/* ---- the far-off music: a bamboo flute and a hand drum ----
   The tunes are my own, on the five-note scale of the hills. Each note is
   [step of the scale, length in beats]; null is a breath. */
var SCALE=[293.66,329.63,369.99,440,493.88,587.33,659.26,739.99,880,987.77];
var TUNES=[
 [[3,1],[4,1],[5,2],[4,1],[3,1],[2,2],[1,1],[2,1],[3,3],[null,1],[3,1],[5,1],[6,2],[5,1],[4,1],[3,4]],
 [[5,2],[6,1],[7,3],[6,1],[5,1],[4,2],[3,2],[null,1],[2,1],[3,1],[4,1],[3,2],[1,1],[0,4]],
 [[0,1],[2,1],[3,2],[3,1],[4,1],[3,2],[2,1],[1,1],[2,3],[null,1],[4,1],[5,1],[4,1],[3,1],[2,2],[1,1],[0,4]],
 [[7,3],[6,1],[5,2],[6,1],[5,1],[4,1],[3,3],[null,1],[4,1],[5,1],[6,1],[5,3],[4,1],[5,4]]
];
function flute(f,t,dur,vol,from){
  var o=audioCtx.createOscillator(),o2=audioCtx.createOscillator(),g=audioCtx.createGain(),g2=audioCtx.createGain(),v=audioCtx.createOscillator(),vg=audioCtx.createGain();
  o.type='triangle';o2.type='sine';g2.gain.value=0.22;o.frequency.setValueAtTime(from||f*0.97,t);o.frequency.exponentialRampToValueAtTime(f,t+(from?0.11:0.06));o2.frequency.value=f*2;
  v.frequency.value=5.1;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f*0.009,t+Math.min(0.5,dur));v.connect(vg);vg.connect(o.frequency);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+0.07);g.gain.setValueAtTime(vol*0.9,t+Math.max(0.08,dur-0.12));g.gain.linearRampToValueAtTime(0,t+dur+0.05);
  o.connect(g);o2.connect(g2);g2.connect(g);g.connect(snd.musicF);
  var b=audioCtx.createBufferSource(),bg=gainNode(0,g),bf=filterNode('bandpass',f*2,2.5,bg);b.buffer=snd.breath;b.loop=true;b.connect(bf);bg.gain.value=0.25; /* breath */
  [o,o2,v,b].forEach(function(x){x.start(t);x.stop(t+dur+0.1);});
}
function drum(t,low,vol){
  var o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.setValueAtTime(low?150:330,t);o.frequency.exponentialRampToValueAtTime(low?78:270,t+0.09);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+(low?0.32:0.12));o.connect(g);g.connect(snd.musicF);o.start(t);o.stop(t+0.35);
}
function playTune(withDrum){ /* returns how long it lasts */
  var T=TUNES[snd.tune++%TUNES.length],b=withDrum?0.34:0.46,t=audioCtx.currentTime+0.1,t0=t,last=0;
  T.forEach(function(n){var d=n[1]*b;if(n[0]!==null){var f=SCALE[n[0]];flute(f,t,d*0.96,0.5,last&&Math.random()<0.4?last:0);last=f;}else last=0;t+=d;});
  if(withDrum)for(var i=0,m=Math.floor((t-t0)/b);i<m;i++){var k=i%6;if(k===0||k===3||k===4)drum(t0+i*b,k!==4,k===0?0.6:0.38);}
  return t-t0;
}
function chirp(){
  var t=audioCtx.currentTime,p=panNode(masterGain),far=0.4+Math.random()*0.6,base=2300+Math.random()*1900,n=2+Math.floor(Math.random()*4),up=Math.random()<0.5;if(p.pan)p.pan.value=Math.random()*1.6-0.8;
  for(var i=0;i<n;i++){var o=audioCtx.createOscillator(),g=audioCtx.createGain(),a=t+i*(0.11+Math.random()*0.03);o.frequency.setValueAtTime(base*(up?0.85:1.15),a);o.frequency.exponentialRampToValueAtTime(base*(up?1.2:0.85),a+0.07);
    g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(SOUND_MIX.birds*far,a+0.012);g.gain.exponentialRampToValueAtTime(0.0002,a+0.085);o.connect(g);g.connect(p);o.start(a);o.stop(a+0.1);}
}
/* where a sound comes from, seen from the camera: how near (0 to 1) and which side */
function hearFrom(x,y,reach){var dx=x-state.dx,dy=y-(state.s-CITY_S0),d=Math.hypot(dx,dy);return {near:Math.max(0,1-d/reach),pan:d<8?0:Math.sin(Math.atan2(dx,dy)+state.camYaw)*0.85};}
var TEMPLE_AT=[-388,-225],MUSIC_AT=[10,420];
function soundFrame(dt,t){
  if(!snd)return;snd.t-=dt;if(snd.t>0)return;var step=0.1-snd.t;snd.t=0.1;
  var N=snd.n,now=audioCtx.currentTime,h=worldClock.hour,warm=isSunset(),town=isTown()&&!isAlpine()&&!isValley(),high=isAlpine(),valley=isValley(),live=state.mode==='playing'?1:0.4,sp=clamp(state.speed/24,0,1);
  function to(g,v,k){g.gain.setTargetAtTime(v*live,now,k||0.35);}
  var gust=0.5+0.5*Math.sin(t*0.31)*Math.sin(t*0.13+1)+0.18*Math.sin(t*0.9+2);gust=clamp(gust,0,1);
  var night=warm?clamp(smooth(18.4,19.6,h)+1-smooth(4.6,5.6,h),0,1):0,day=warm?smooth(5,5.7,h)*(1-smooth(18,18.9,h)):1;
  to(N.wind,SOUND_MIX.wind*(high?0.27+gust*0.42:0.14+gust*0.22)+sp*0.1+(state.fly&&state.fly.on?0.1+sp*0.25:0),0.5);
  snd.windF.frequency.setTargetAtTime(260+gust*(high?420:240)+sp*420,now,0.5);
  to(N.whistle,SOUND_MIX.wind*(high?gust*gust*0.16:0),0.8);snd.whistleF.frequency.setTargetAtTime(640+gust*520,now,0.8);
  var lake=town?clamp(1-(cityY(state.dx,state.s-CITY_S0)-0.2)/4.5,0,1):0;                              /* small waves near the shore */
  snd.wash+=step;to(N.lake,SOUND_MIX.lake*lake*(0.35+0.65*Math.pow(0.5+0.5*Math.sin(snd.wash*1.5+Math.sin(snd.wash*0.37)*2),2)),0.2);
  to(N.river,SOUND_MIX.river*(warm&&!isTown()?clamp(0.17-state.dx*0.006,0.05,0.3):valley||high?Math.max(valley?clamp(0.5-riverNear()/420,0.02,0.5):0,clamp(0.75-fallNear()/160,0,0.75)):0));
  to(N.crickets,SOUND_MIX.crickets*night*(high?0.25:1),0.8);
  if(state.mode!=='playing')return;
  /* birds by day, busiest at dawn */
  snd.nextBird-=step;if(snd.nextBird<0){snd.nextBird=(h>5&&h<7.5?0.7:2.2)+Math.random()*(high?14:4);if(day>0.3&&!high&&!muted)chirp();}
  /* bells: the island temple in town, grazing yaks up high */
  snd.nextBell-=step;if(snd.nextBell<0){
    if(town){var b=hearFrom(TEMPLE_AT[0],TEMPLE_AT[1],1500);snd.nextBell=(h>4.8&&h<8||h>17.3&&h<19.5?11:26)+Math.random()*12;if(night<0.95||h>4.4&&h<6)playBuf(snd.temple,SOUND_MIX.bell*(0.12+b.near*b.near),1,b.pan,0.6);}
    else if(high||valley){snd.nextBell=(valley?5:2.5)+Math.random()*7;var side=Math.random()*1.6-0.8,r=0.85+Math.random()*0.3;playBuf(snd.yak,SOUND_MIX.bell*(0.5+Math.random()*0.5),r,side,0.6);if(Math.random()<0.6)playBuf(snd.yak,SOUND_MIX.bell*0.45,r,side,0.6,0.32+Math.random()*0.2);}
    else snd.nextBell=8;}
  /* the street */
  var en=LIFE.engine||0,mine=state.veh&&state.veh.kind!=='boat'&&state.veh.kind!=='wing';if(mine){en=1;LIFE.eng={x:state.dx,y:state.s-CITY_S0,t:state.veh.kind==='moto'?LK.moto:LK.taxi,v:Math.abs(state.speed)};}to(N.engine,isCity()&&en>0?SOUND_MIX.engine*en*en:0,0.25);if(LIFE.eng&&en>0){var eh=hearFrom(LIFE.eng.x,LIFE.eng.y,90);setPan(snd.engPan,eh.pan);snd.eng.playbackRate.setTargetAtTime((LIFE.eng.t===LK.moto?1.15:0.75)+LIFE.eng.v*0.075,now,0.2);}
  to(N.crowd,isCity()&&town?SOUND_MIX.crowd*clamp((LIFE.crowd||0)/14,0,1)*(state.mission.talk?0.35:1):0,0.8);
  snd.nextBeast=(snd.nextBeast||5)-step;if(snd.nextBeast<0&&isCity()){snd.nextBeast=3+Math.random()*7;
    if(h>4.6&&h<6.6&&Math.random()<0.5&&!high)playBuf(snd.crow,SOUND_MIX.animals*0.22,0.92+Math.random()*0.16,Math.random()*1.6-0.8,0.75);
    else{var an=LIFE.list.filter(function(a){return a.t>=LK.dog&&a.t<=LK.goat;}),ac=an[Math.floor(Math.random()*an.length)];if(ac){var ah=hearFrom(ac.x,ac.y,ac.t===LK.hen?25:80),av=SOUND_MIX.animals*ah.near*ah.near;if(av>0.004){
      if(ac.t===LK.dog)for(var bi=0;bi<2+Math.random()*2;bi++)playBuf(snd.bark,av*0.7,0.9+ac.slot*0.05,ah.pan,0.2,bi*0.28);else if(ac.t===LK.cow)playBuf(snd.moo,av*0.8,0.95+Math.random()*0.1,ah.pan,0.2);else if(ac.t===LK.hen)for(bi=0;bi<4;bi++)playBuf(snd.cluck,av*0.6,0.9+Math.random()*0.3,ah.pan,0,bi*0.17+Math.random()*0.05);else playBuf(snd.moo,av*0.5,2.6+Math.random()*0.3,ah.pan,0.2);}}}}
  /* music far away: from the lakeside street in town, lone flute in the hills. Your own songs come first. */
  var own=typeof musicAudio!=='undefined'&&!musicAudio.paused,m=town?hearFrom(MUSIC_AT[0],MUSIC_AT[1],1300):{near:high?0.45:valley?0.35:0.6,pan:high?0.3:0};
  to(N.music,own?0:SOUND_MIX.music*(0.22+0.6*m.near)*(town&&night>0.5?1.15:1),0.6);setPan(snd.musicPan,m.pan);
  snd.tuneAt-=step;if(snd.tuneAt<0)snd.tuneAt=warm&&!own&&!muted?playTune(town&&h>8&&h<23)+(high?16:9)+Math.random()*8:5;
}
function setMuted(v){
  muted=v;try{localStorage.setItem('trek-muted',v?'1':'0');}catch(e){}
  if(!v)initAudio();if(masterGain)masterGain.gain.setTargetAtTime(v?0:0.9,audioCtx.currentTime,0.03);musicAudio.muted=v;showMuted();
}
function showMuted(){
  $('muteBtn').innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke-linejoin="round"/>'+(muted?'<path d="M16 9.5l5 5M21 9.5l-5 5"/>':'<path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.5 7.5 0 0 1 0 10.4"/>')+'</svg>';
  $('muteBtn').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off');$('muteBtn').setAttribute('aria-pressed',muted);
  $('soundBtn').textContent='Game sounds: '+(muted?'off':'on');
}
document.addEventListener('visibilitychange',function(){if(!audioCtx)return;if(document.hidden)audioCtx.suspend();else audioCtx.resume();});
function tone(freq,dur,type,vol,slideTo,delay){
  if(!audioCtx||muted)return;
  var t=audioCtx.currentTime+(delay||0);
  var o=audioCtx.createOscillator(),g=audioCtx.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(freq,t);
  if(slideTo)o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(0,t);
  g.gain.linearRampToValueAtTime(vol||0.15,t+0.015);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(masterGain);o.start(t);o.stop(t+dur+0.05);
}
function thump(vol){
  if(!audioCtx||muted)return;
  var t=audioCtx.currentTime;
  var len=audioCtx.sampleRate*0.09,buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate);
  var d=buf.getChannelData(0);
  for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
  var src=audioCtx.createBufferSource();src.buffer=buf;
  var f=audioCtx.createBiquadFilter();f.type='lowpass';f.frequency.value=260;
  var g=audioCtx.createGain();g.gain.value=vol;
  src.connect(f);f.connect(g);g.connect(masterGain);src.start(t);
}
var chimeScale=[523.25,587.33,659.25,783.99,880,1046.5];
function sfxCollect(n){var f=chimeScale[n%chimeScale.length];tone(f,0.5,'sine',0.16);tone(f*2,0.35,'sine',0.06,null,0.02);}
function sfxTea(){tone(392,0.4,'triangle',0.16);tone(523.25,0.55,'triangle',0.16,null,0.12);}
function sfxBell(){[659.25,987.77,1318.5].forEach(function(f,i){tone(f,1.6,'sine',0.12/(i+1),null,i*0.03);});}
function sfxHit(){thump(0.5);tone(140,0.35,'sawtooth',0.1,70);}
function sfxJump(){tone(300,0.28,'sine',0.07,560);}
function sfxNeigh(){
  if(!audioCtx||muted)return;
  var t=audioCtx.currentTime;
  var o=audioCtx.createOscillator(),g=audioCtx.createGain(),lfo=audioCtx.createOscillator(),lfoG=audioCtx.createGain();
  o.type='sawtooth';
  o.frequency.setValueAtTime(880,t);
  o.frequency.exponentialRampToValueAtTime(1240,t+0.14);
  o.frequency.exponentialRampToValueAtTime(660,t+0.55);
  lfo.frequency.value=22;lfoG.gain.value=60;
  lfo.connect(lfoG);lfoG.connect(o.frequency);
  var f=audioCtx.createBiquadFilter();f.type='bandpass';f.frequency.value=1100;f.Q.value=1.4;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.07,t+0.06);
  g.gain.exponentialRampToValueAtTime(0.0001,t+0.6);
  o.connect(f);f.connect(g);g.connect(masterGain);
  o.start(t);lfo.start(t);o.stop(t+0.65);lfo.stop(t+0.65);
}


/* ---------- game state ----------
   Architecture, from day one, for future multiplayer:
   - Each player is a plain record in ROUTE coordinates (s = distance along
     the route, dx = sideways offset). No meshes, no DOM, no sound in it.
   - `players` is the list of records; today it holds one local player.
     A friend joining later is another record in this list, fed by the
     network instead of the keyboard, drawn by the same rendering code.
   - Simulation (updatePlaying) only moves records and EMITS events.
     Presentation (handleSimEvents, HUD, camera, avatar animation) reads
     records + events and does the sound / particles / banners.
   - snapshotPlayer() is the tiny packet a network layer would send. */
function createPlayer(id,name){
  return {id:id,name:name,ride:'horse',
    s:8,dx:0,rel:0,speed:0,jumpY:0,jumpV:0,grounded:true,flyH:0,flyV:0,
    stamina:100,hearts:3,flags:0,time:0,checkpoint:0,invuln:0,slowTimer:0,
    gallop:false,exhausted:false,mounted:true,
    horseSpot:{s:9,dx:1.8,rel:0},hopT:0,wantOff:false,mission:newMission(),nav:null};
}
function resetPlayerRecord(pl){
  pl.s=6;pl.dx=0;pl.rel=0;pl.speed=0;
  pl.jumpY=0;pl.jumpV=0;pl.grounded=true;pl.flyH=0;pl.flyV=0;
  pl.stamina=100;pl.hearts=3;pl.flags=0;pl.time=0;
  pl.checkpoint=0;pl.invuln=0;pl.slowTimer=0;pl.gallop=false;pl.exhausted=false;pl.mounted=true;
  pl.horseSpot={s:9,dx:1.8,rel:0};pl.hopT=0;pl.wantOff=false;pl.mission=newMission();pl.nav=null;pl.veh=null;pl.fly=null;pl.barahi=false;
  return pl;
}
function snapshotPlayer(pl){
  return {id:pl.id,ride:pl.ride,s:+pl.s.toFixed(2),dx:+pl.dx.toFixed(2),
    rel:+pl.rel.toFixed(3),speed:+pl.speed.toFixed(2),
    checkpoint:pl.checkpoint,flags:pl.flags,mounted:pl.mounted,mission:pl.mission.on,
    veh:pl.veh?pl.veh.id:null,horse:pl.mounted?null:{s:+pl.horseSpot.s.toFixed(2),dx:+pl.horseSpot.dx.toFixed(2),rel:+pl.horseSpot.rel.toFixed(3)}};
}
var players=[createPlayer('you','You')];
var simEvents=[];
function emitSim(type,data){
  data=data||{};data.type=type;data.playerId=players[0].id;
  simEvents.push(data);
}
/* App/presentation state only: mode, chapter, camera. Sim fields delegate
   to the local player record so rendering always reads the record. */
var state={mode:'title',chapter:5,ride:'horse',player:players[0],
  gaitPhase:0,lastHoof:0,camYaw:0,shake:0,prevMode:'playing'};
['s','dx','rel','speed','jumpY','jumpV','grounded','flyH','flyV','stamina',
 'hearts','flags','time','checkpoint','invuln','slowTimer','gallop','exhausted','mounted','horseSpot','hopT','wantOff','mission','nav','veh','fly','stroke','barahi'
].forEach(function(k){
  Object.defineProperty(state,k,{
    get:function(){return state.player[k];},
    set:function(v){state.player[k]=v;}
  });
});
var input={left:false,right:false,rein:false,gallopKey:false,jumpHeld:false,forward:false};
var hud=$('hud'),altVal=$('altVal'),placeVal=$('placeVal'),objText=$('objText'),objDist=$('objDist'),
  flagCount=$('flagCount'),heartsEl=$('hearts'),timerVal=$('timerVal'),
  staminaFill=$('staminaFill'),progressFill=$('progressFill'),progressWrap=$('progressWrap'),
  banner=$('banner'),bannerTitle=$('bannerTitle'),bannerSub=$('bannerSub'),
  toast=$('toast'),vignette=$('vignette'),btnGallop=$('btnGallop');
var bannerTimer=null,toastTimer=null;
function showBanner(title,sub){
  bannerTitle.textContent=title;bannerSub.textContent=sub;
  banner.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer=setTimeout(function(){banner.classList.remove('show');},3200);
}
function showToast(msg){
  if(!msg)return;
  toast.textContent=msg;toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){toast.classList.remove('show');},2300);
}
function updateHearts(){
  var h='';for(var i=0;i<3;i++)h+=i<state.hearts?'♥':'♡';
  heartsEl.textContent=h;
}
function rideCfg(){return RIDES[state.ride];}
/* what E does right now: one key, one clear meaning at a time */
var HOP=0.62;
/* whistle, and the horse comes to the nearest free ground: after a flight it stands far away on the hill */
function canCall(){return isCity()&&isSunset()&&state.mode==='playing'&&!state.mounted&&!state.veh&&state.hopT<=0&&!state.indoor&&!state.mission.offer&&!state.mission.talk&&!state.mission.rest&&!state.mission.end&&horseGap()>40;}
function callHorse(){
  var x=state.dx,y=state.s-CITY_S0;
  for(var d=5;d<40;d+=1.5)for(var i=0;i<14;i++){var a=state.rel+(i%2?1:-1)*i*0.2244,X=x+Math.sin(a)*d,Y=y+Math.cos(a)*d;if(!cityFree(X,Y,1.3)||!spotFree(Y+CITY_S0,X))continue;
    state.horseSpot={s:Y+CITY_S0,dx:X,rel:a+Math.PI};emitSim('horseCame',{});return true;}
  emitSim('note',{text:'No room for the horse here. Try an open place'});return false;
}
function horseGap(){return Math.hypot(state.s-state.horseSpot.s,state.dx-state.horseSpot.dx);}
function eAction(){
  if(!isSunset()||state.mode!=='playing'||state.hopT>0||state.mission.offer)return '';
  if(state.mission.talk)return 'next';
  if(state.mission.rest)return '';
  if(state.mission.end)return state.mission.end.phase==='tie'?'tie':'';
  if(atPlace())return 'match';
  if(talkTarget())return 'talk';
  if(state.veh)return state.fly&&(state.fly.on||state.fly.down)?'':'leave';
  if(state.mounted)return 'off';
  var nv=isCity()&&nearVeh();if(nv&&(horseGap()>=3.1||Math.hypot(nv.x-state.dx,nv.y-state.s+CITY_S0)<horseGap()))return 'take';
  if(nearMomo())return 'momo';
  return horseGap()<3.1?'on':'';
}
function doE(){
  var a=eAction();
  if(a==='talk')startTalk(talkTarget());
  else if(a==='next')nextLine();
  else if(a==='match')startMatch();
  else if(a==='tie')tieFlag();
  else if(state.mission.end)return;
  else if(a==='off'){state.wantOff=true;state.gallop=false;}   /* the horse is reined in first, then you hop off */
  else if(a==='momo')eatMomo();
  else if(a==='take')takeVeh(nearVeh());
  else if(a==='leave')leaveVeh();
  else if(a==='on')mountHorse();
  else if(canCall())callHorse();
  else if(isSunset()&&state.mode==='playing'&&!state.mounted&&state.hopT<=0&&!state.veh)showToast('Walk up to your horse, a boat or a vehicle');
}
function setMountUI(){
  var foot=isSunset()&&!state.mounted,vk=state.veh&&state.veh.kind;
  $('btnJump').style.visibility=vk?'hidden':'';if(vk==='wing'){$('gallopCap').textContent='Dive';$('reinCap').textContent='Brake';$('staminaLbl').textContent='Flying';return;}$('gallopCap').textContent=vk==='boat'?'Harder':vk?'Fast':foot?'Run':rideCfg().fastCap;
  $('reinCap').textContent=vk&&vk!=='boat'?'Brake':foot?'Back':rideCfg().slowCap;
  $('staminaLbl').textContent=vk==='boat'?'Rowing':vk?'Driving':foot?'Breath':rideCfg().stamLbl;
}
/* stop at the Red Kettle, get off, walk to the terrace and press E */
function nearMomo(){
  return isSunset()&&!isTown()&&state.mode==='playing'&&!state.mounted&&!state.momoDone&&state.dx<-2.4
    &&Math.abs(state.s-PATH.stops[2].s)<11;
}
function eatMomo(){
  if(!nearMomo())return false;
  state.momoDone=true;state.momoT=20;state.speed=0;
  emitSim('momo',{s:state.s,dx:state.dx});
  return true;
}
function nearVillager(){
  if(!isSunset()||state.mode!=='playing')return null;
  for(var i=0;i<villagers.length;i++){var v=villagers[i];
    if(!v.kid&&!v.greeted&&v.g.visible&&(isCity()?Math.hypot(v.dx-state.dx,v.s-state.s)<13:Math.abs(v.dx-state.dx)<16)&&(isCity()||state.mounted?(isCity()||(v.s-state.s>-5&&v.s-state.s<20)):Math.abs(v.s-state.s)<8))return v;}
  return isCity()?nearPed():null;
}
function greet(){
  if(!state.mounted&&!state.veh&&isSunset()&&Math.abs(state.speed)<0.5){if(!(state.waveT>0))heroVoice();state.waveT=1.7;}
  if(NET.wire&&friendList().some(function(f){return f.near&&Math.hypot(f.at.x-state.dx,f.at.y-state.s+CITY_S0)<40;})){NET.hi++;tone(523.25,0.3,'sine',0.07);tone(659.25,0.4,'sine',0.06,null,0.1);showToast('Namaste 🙏');return;}
  var v=nearVillager();if(!v)return;
  if(v.t!==undefined){v.hi=true;v.greet=3.2;state.greets++;lifeSay(v,v.t===LK.trekker?'trekker':v.t===LK.monk?'monk':'hello');emitSim('hi',{});return;}
  v.greeted=true;v.namaste=3;state.greets++;
  emitSim('namaste',{n:state.greets,of:villagers.filter(function(q){return !q.kid;}).length});
}
function toggleEyes(){state.eyes=!state.eyes;LOOK.yaw=LOOK.pitch=0;LOOK.eye=null;if(!state.eyes){freeMouse();camPos.copy(_desired);}
  if(isSunset()&&state.mode==='playing')showToast(state.eyes?(document.body.classList.contains('touch')?'First person. Drag to look around':'First person. Click, then look with the mouse'):'Third person');}
function mountHorse(){
  if(eAction()!=='on')return;
  var h=state.horseSpot;
  state.hopFrom={s:state.s,dx:state.dx};
  state.mounted=true;state.wantOff=false;state.hopT=HOP;
  state.s=h.s;state.dx=h.dx;state.rel=h.rel;state.speed=0;state.gallop=false;
  emitSim('mount',{s:state.s,dx:state.dx});
  setMountUI();
}
function spotFree(s,dx){
  return (isCity()?cityFree(dx,s-CITY_S0,0.6):dx>-5.6)&&!colliderLists().some(function(l){return l.some(function(c){return Math.hypot(c.s-s,c.dx-dx)<c.r+0.7;});});
}
function dismountHorse(){
  /* step down on the left, the side people really use; on the right if that side is blocked */
  var side=[-1,1].filter(function(sd){return spotFree(state.s-sd*1.7*Math.sin(state.rel),state.dx+sd*1.7*Math.cos(state.rel));})[0]||1;
  state.horseSpot={s:state.s,dx:state.dx,rel:state.rel};
  state.s-=side*1.7*Math.sin(state.rel);state.dx+=side*1.7*Math.cos(state.rel);
  state.mounted=false;state.wantOff=false;state.hopT=HOP;state.speed=0;state.gallop=false;
  emitSim('dismount',{s:state.s,dx:state.dx});
  setMountUI();
}
function setAvatar(){
  state.player.ride=state.ride;
  horse.visible=state.ride==='horse';
  carG.visible=state.ride==='car';
  bikeG.visible=state.ride==='bike'||state.ride==='vr';
  planeG.visible=state.ride==='plane';
  document.body.classList.toggle('vr',state.ride==='vr');
  var cfg=rideCfg();
  $('staminaLbl').textContent=cfg.stamLbl;
  $('gallopCap').textContent=cfg.fastCap;
  $('reinCap').textContent=cfg.slowCap;
  $('jumpCap').textContent=cfg.jumpCap;
}
function resetRun(){
  LIFE.fill=2;hideOffer();hideTalk();showEnding(null);$('night').classList.add('hidden');if(tieRope)tieRope.grow(0);if(WILD.a){var wa=WILD.a;wa.x=wa.hx;wa.y=wa.hy;wa.mode='rest';wa.k=wa.v=0;wa.brave=false;}togglePhoto(false);endOpening();state.guide=false;
  resetPlayerRecord(state.player);
  simEvents.length=0;
  if(PATH.ch.theme==='sunset'&&state.ride==='horse'){
    /* standing start: person on foot, horse waiting ahead-right */
    state.mounted=false;state.momoDone=state.momoHint=false;state.momoT=0;state.greets=0;villagers.forEach(function(v){v.greeted=false;v.namaste=0;});
    state.s=6;state.dx=-1.7;
    state.horseSpot={s:10.5,dx:1.9,rel:0};
    if(isTown()){var fs=firstSpot();state.dx=fs[0];state.s=fs[1]+CITY_S0;state.rel=fs[2];if(ZONE.begin)besideHorse(2.75,0.5);else{state.mounted=true;}}
  }
  setMountUI();
  collectibles.forEach(function(c){c.taken=false;c.mesh.visible=true;});
  obstacles.forEach(function(o){o.hit=false;});
  flagCount.textContent='0';updateHearts();
  btnGallop.classList.remove('on');
  /* progress dots */
  progressWrap.querySelectorAll('.cpDot').forEach(function(d){d.remove();});
  PATH.stops.forEach(function(v){
    var d=document.createElement('div');d.className='cpDot';
    d.style.left=(v.s/PATH.L*100)+'%';
    progressWrap.appendChild(d);
  });
  updateBeacon();cullChunks(0);buildMinimapBase();missionLook(false);
}
function updateBeacon(){
  var next=PATH.stops[Math.min(state.checkpoint+1,PATH.stops.length-1)];
  var p=posAt(next.s,0,{});
  var y=(PATH.ch.theme==='flight'?baseY(next.s)+30:groundY(next.s,0));
  beacon.position.set(p.x,y+42,p.z);
  beaconRing.position.set(p.x,y+0.5,p.z);
  var last=state.checkpoint+1>=PATH.stops.length-1;
  objText.innerHTML=(last?'Final leg: <b>'+next.name+'</b>':'Ride to <b>'+next.name+'</b>');
}
var building=false;
function startChapter(chIdx){
  if(building)return;
  building=true;
  initAudio();
  $('introRoute').textContent=CHAPTERS[chIdx].tag;
  $('introTitle').textContent='Loading the trail…';
  $('introText').textContent=CHAPTERS[chIdx].title;
  $('introBtn').classList.add('hidden');
  $('introMapBtn').classList.add('hidden');
  $('introOverlay').classList.remove('hidden');
  setTimeout(function(){
    startChapterReal(chIdx);
    $('introBtn').classList.remove('hidden');
    $('introMapBtn').classList.remove('hidden');
    building=false;
  },40);
}
function startChapterReal(chIdx){
  initAudio();
  state.chapter=chIdx;
  buildWorld(chIdx);
  setAvatar();
  resetRun();
  $('mapLayer').classList.add('behind');
  $('sunsetStart').classList.add('hidden');
  $('introOverlay').classList.add('hidden');
  $('endOverlay').classList.add('hidden');
  $('pauseOverlay').classList.add('hidden');
  $('restOverlay').classList.add('hidden');
  hud.classList.remove('hidden');
  state.mode='playing';
  setMountUI();
  var ch=CHAPTERS[chIdx],first=PATH.stops[0];
  showBanner(first.name,first.sub+' · '+ch.title);
  if(state.ride==='horse')sfxNeigh();
  else if(state.ride==='plane')showToast('Full power! Climb with the Climb button');
  else tone(392,0.25,'triangle',0.1,587);
  placeAvatar(0.016,0,true);
}
function askChapter(chIdx){
  initAudio();
  var ch=CHAPTERS[chIdx];
  if(chIdx===0){startChapter(0);return;}
  state.chapter=chIdx;
  $('introRoute').textContent=ch.tag+' · '+rideCfg().name;
  $('introTitle').textContent=ch.title;
  $('introText').textContent=ch.intro;
  $('introBtn').textContent=state.ride==='plane'?'Take off':'Start riding';
  $('introOverlay').classList.remove('hidden');
}
/* the choosing screen: you stand on the street, facing the camera, with the mountains behind you */
function titleCam(gy){
  var W=window.innerWidth,H=window.innerHeight,tall=W<H,wide=clamp(W/H,1,2.1),c=Math.cos(state.rel),q=Math.sin(state.rel),d=tall?4.7:4.0,side=tall?0.12:-0.42*wide,ly=tall?0.46:1.16;CAM.fov=tall?44:36;
  _desired.set(_p.x-q*d+c*side,gy+(tall?1.0:0.85),_p.z+c*d+q*side);_look.set(_p.x+c*side,gy+ly,_p.z+q*side);
}
function snapTitleCamera(){
  posAt(state.s,state.dx,_p);headingVec(_p2);
  var gy=footY();
  titleCam(gy);camPos.copy(_desired);camTarget.copy(_look);camera.fov=CAM.fov;camera.updateProjectionMatrix();
  camera.position.copy(camPos);camera.lookAt(camTarget);
  placeSun(gy);
}
var _sr=new THREE.Vector3(),_su=new THREE.Vector3(),_sc=new THREE.Vector3();
function placeSun(gy){
  posAt(state.s,state.dx,_p);headingVec(_p2);
  var sunset=PATH&&PATH.ch.theme==='sunset';
  if(sunset){
    /* the sun stands still in the west; it does not swing when you steer.
       The shadow box moves in whole shadow-pixels so shadows never shimmer. */
    var px=SHADOW*2/sun.shadow.mapSize.x,cx=_p.x+_p2.x*SHADOW*.55,cz=_p.z+_p2.z*SHADOW*.55;
    _sr.set(SUN_LIGHT.z,0,-SUN_LIGHT.x).normalize();_su.crossVectors(SUN_LIGHT,_sr);
    _sc.set(cx,gy,cz);
    var a1=_sc.dot(_sr),a2=_sc.dot(_su);
    _sc.addScaledVector(_sr,Math.round(a1/px)*px-a1).addScaledVector(_su,Math.round(a2/px)*px-a2);
    sun.position.copy(_sc).addScaledVector(SUN_LIGHT,130);
    sun.target.position.copy(_sc);
    fill.position.set(_p.x-SUN_LIGHT.x*60+18,gy+34,_p.z-SUN_LIGHT.z*60+18);
    if(rangeMesh)rangeMesh.position.set(_p.x,gy,_p.z);
    sky.position.set(_p.x,gy+4,_p.z);
    return;
  }else{
    sun.position.set(_p.x+70,gy+95,_p.z+42);
    fill.position.set(_p.x-40,gy+40,_p.z+60);
  }
  sun.target.position.set(_p.x,gy,_p.z);
  sky.position.set(_p.x,0,_p.z);
}
function showSunsetFront(){
  state.ride='horse';setAvatar();
  state.chapter=5;setHour(START_HOUR);
  if(!PATH||PATH.ch!==CHAPTERS[5]){
    buildWorld(5);setAvatar();
  }
  document.body.classList.add('sunset');
  resetRun();
  state.mode='title';
  hud.classList.add('hidden');
  $('mapLayer').classList.add('behind');
  $('pauseOverlay').classList.add('hidden');
  $('endOverlay').classList.add('hidden');
  $('introOverlay').classList.add('hidden');
  $('restOverlay').classList.add('hidden');
  $('musicOverlay').classList.add('hidden');
  $('sunsetStart').classList.remove('hidden');
  placeAvatar(0.016,0,true);
  snapTitleCamera();
}
function besideHorse(side,ahead){var c=Math.cos(state.rel),q=Math.sin(state.rel);state.horseSpot={s:state.s+ahead*c-side*q,dx:state.dx+side*c+ahead*q,rel:state.rel};}   /* the horse stands next to you, looking the same way */
function resetHorse(){ /* arriving on foot, your horse stands beside you */
  state.horseSpot={s:state.s+2.2,dx:state.dx-0.4,rel:state.rel};
}
var START_HOUR=8.6;
function startSunsetRide(){setHour(START_HOUR);startScene(5,{begin:true});}  /* the front button: a clear morning, on foot, the horse beside you; nothing moves until you do */
function mapFor(idx){var c=CHAPTERS[idx];return c.city?ZONES[c.zone||(c.alpine?'sanctuary':'lakeside')].map:'route';}
function startScene(idx,opt){
  if(!MAPS[mapFor(idx)]){loadMap(mapFor(idx),function(){startScene(idx,opt);});return;}
  opt=opt||{};
  initAudio();
  state.ride='horse';setAvatar();
  state.chapter=idx;toast.classList.remove('show');
  if(!PATH||PATH.ch!==CHAPTERS[idx]){
    buildWorld(idx);setAvatar();
  }
  document.body.classList.add('sunset');
  resetRun();
  $('sunsetStart').classList.add('hidden');
  $('mapLayer').classList.add('behind');
  $('endOverlay').classList.add('hidden');
  $('introOverlay').classList.add('hidden');
  $('pauseOverlay').classList.add('hidden');
  hud.classList.remove('hidden');
  state.mode='playing';
  headingVec(_p2);
  state.camYaw=Math.atan2(-_p2.x,-_p2.z);
  placeAvatar(0.016,0,true);
  posAt(state.s,state.dx,_p);
  CAM.set=false;CAM.snap=!opt.begin;CAM.ease=opt.begin?1.6:0;state.waveT=0;if(!opt.begin)camPos.set(_p.x+Math.sin(state.camYaw)*11,groundY(state.s,isCity()?state.dx:0)+4.6,_p.z+Math.cos(state.camYaw)*11);
  if(opt.mission){state.mission.on=true;state.mounted=!!opt.mounted;if(isTown())resetHorse();else if(state.mounted)state.dx=0.9;missionLook(false);}
  if(idx===5&&!opt.mission){state.mission.on=true;storyGoal();}      /* the story is there from the start, only on the map */
  if(opt.on){state.mounted=true;setMountUI();}                        /* arrive in the saddle */
  if(opt.saved)putSave(opt.saved);
  if(opt.opening&&isTown()){if(ZONE.open){state.dx=ZONE.open[0];state.s=ZONE.open[1]+CITY_S0;state.rel=ZONE.open[2];state.mounted=true;settleTiles(330,TILE.ground);placeAvatar(0.016,0,true);}startOpening();}
  else if(isTown()){showBanner(ZONE.title[0],ZONE.title[1]);if(opt.begin)setTimeout(function(){if(state.mode==='playing'&&!state.mounted)showToast(document.body.classList.contains('touch')?'Push the stick to walk. Ride gets you on the horse':'W to walk, Shift to run, E to get on the horse');},2600);}
  else if(!opt.mission)showBanner('Pokhara road','Walk up to your horse and press E to ride');
  setMountUI();
}
function showMapMenu(){
  state.mode='title';
  document.body.classList.remove('sunset');
  $('sunsetStart').classList.add('hidden');
  hud.classList.add('hidden');
  $('pauseOverlay').classList.add('hidden');
  $('endOverlay').classList.add('hidden');
  $('introOverlay').classList.add('hidden');
  $('restOverlay').classList.add('hidden');
  var ml=$('mapLayer');ml.classList.remove('behind');
  $('menuSheet').classList.remove('hidden');
  $('mapTitle').classList.remove('hidden');
  $('mapPos').classList.add('hidden');
  if(mapCloseBtn)mapCloseBtn.classList.add('hidden');
  document.body.classList.remove('vr');
  measureMenu();
  window.dispatchEvent(new Event('resize'));
}
var mapCloseBtn=document.createElement('button');
mapCloseBtn.className='primary hidden';
mapCloseBtn.textContent='Back to the ride';
mapCloseBtn.style.cssText='position:absolute;left:50%;transform:translateX(-50%);bottom:calc(56px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));width:min(340px,86vw);z-index:5';
$('mapLayer').appendChild(mapCloseBtn);
mapCloseBtn.addEventListener('click',closeMap);
function openMap(){
  if(state.mode!=='playing'&&state.mode!=='paused'&&state.mode!=='title'||state.mission.talk||state.opening>0)return;
  state.prevMode=state.mode;state.mode='map';
  if(isCity()){openWorld();return;}
  var ml=$('mapLayer');ml.classList.remove('behind');
  $('menuSheet').classList.add('hidden');
  $('mapTitle').classList.add('hidden');
  mapCloseBtn.classList.remove('hidden');
  updateMapPos();
  $('mapPos').classList.remove('hidden');
  measureMenu();
  window.dispatchEvent(new Event('resize'));
}
/* ================= THE BIG MAP =================
   All of Nepal on one screen: drag to move, wheel or pinch to zoom. Only the
   Pokhara and Annapurna part is open; the rest is gray, with a lock. Close up
   you see the real streets. Icons show you and whatever you left standing. */
var NP=null,npImg=null,openImg=null,wm={cx:84,cy:28.3,z:100,vx:0,on:false,ptr:{},moved:0,note:0};
var NP_TOWNS=[['Pokhara','पोखरा',28.2095,83.9575,1],['Kathmandu','काठमाडौं',27.7017,85.3206,1],['Biratnagar','विराटनगर',26.4542,87.2797,2],['Birgunj','वीरगञ्ज',27.0104,84.877,3],['Janakpur','जनकपुर',26.7288,85.9244,2],['Bharatpur','भरतपुर',27.6833,84.4333,3],['Butwal','बुटवल',27.7006,83.4484,3],['Lumbini','लुम्बिनी',27.4697,83.2756,2],['Nepalgunj','नेपालगञ्ज',28.05,81.6167,2],['Surkhet','सुर्खेत',28.6,81.6333,3],['Dhangadhi','धनगढी',28.6852,80.6216,2],['Jumla','जुम्ला',29.2742,82.1838,2],['Ilam','इलाम',26.9117,87.9237,3],['Namche','नाम्चे',27.8069,86.714,3],['Jomsom','जोमसोम',28.7806,83.7228,3],['Gorkha','गोरखा',28,84.6333,3]];
var NP_PEAKS=[['Everest','सगरमाथा',27.9881,86.925,1],['Kanchenjunga','कञ्चनजङ्घा',27.7025,88.1475,1],['Dhaulagiri','धौलागिरी',28.6967,83.4875,1],['Manaslu','मनास्लु',28.5497,84.5597,1],['Annapurna I','अन्नपूर्ण',28.5961,83.8203,2],['Machhapuchhre','माछापुच्छ्रे',28.4972,83.9462,2],['Annapurna South','अन्नपूर्ण दक्षिण',28.5186,83.8064,3],['Annapurna II','अन्नपूर्ण २',28.5358,84.1214,3],['Makalu','मकालु',27.8897,87.0886,2],['Api','अपि',30.0044,80.9328,2]];
var NP_K=0.8797;   /* a degree of longitude against one of latitude, here */
function WX(l){return wm.W/2+(l-wm.cx)*NP_K*wm.z;}
function WY(l){return wm.H/2-(l-wm.cy)*wm.z;}
var NP_LOCAL=null;   /* until (or if never) the map of the whole country is here, the land around you is enough */
function worldBox(){if(NP)return NP.box;var D=CITY_DATA,x0=D.cx0,y0=D.cy0,x1=x0+D.cg*(D.cnx-1),y1=y0+D.cg*(D.cny-1);return [ZONE.lng+x0/98100,ZONE.lng+x1/98100,ZONE.lat+y0/110830,ZONE.lat+y1/110830];}
function worldFit(){var b=worldBox();wm.fit=Math.min(wm.W/((b[1]-b[0])*NP_K),wm.H/(b[3]-b[2]));}
function openWorld(){
  if(!NP)loadMap('nepal',function(){NP=MAPS.nepal;npImg=new Image();npImg.onload=drawWorld;npImg.src='maps/nepal.jpg';openImg=new Image();openImg.onload=drawWorld;openImg.src='maps/open.jpg';if(state.prevMode!=='title')$('worldAll').style.display='';if(wm.on){worldFit();drawWorld();}},true);
  $('worldAll').style.display=NP&&state.prevMode!=='title'?'':'none';
  var ll=playerLatLng();wm.on=true;wm.pick=null;$('world').classList.add('on');document.body.classList.add('mapping');sizeWorld();worldFit();
  var t=navOn()&&state.prevMode!=='title'?(CITY.tip||[CITY.nodes[CITY.goal].x,CITY.nodes[CITY.goal].y]):null,z=Math.min(wm.H,wm.W)/0.03;
  wm.cx=ll.lng;wm.cy=ll.lat;
  if(state.prevMode==='title'){wm.cx=ZONE.lng-0.004;wm.cy=ZONE.lat+0.013;z=Math.min(wm.H/0.062,wm.W/0.05);}
  else if(t){var q=placeLL(t[1]+CITY_S0,t[0]),w=Math.abs(q[0]-ll.lng)*NP_K,v=Math.abs(q[1]-ll.lat);z=Math.min(z,wm.W*0.62/Math.max(w,0.004),wm.H*0.5/Math.max(v,0.004));wm.cx=(q[0]+ll.lng)/2;wm.cy=(q[1]+ll.lat)/2-wm.H*0.06/z;}
  wm.z=z;worldAnim++;worldCard();drawWorld();
}
/* ---- the card at the bottom of the map: where to, how far, and what to do about it ---- */
function worldCard(){
  var title=state.prevMode==='title',p=wm.pick,on=navOn()&&!title,L=0,hint=$('wcSub');
  $('wcGo').classList.toggle('hidden',title||!p);$('wcStart').classList.toggle('hidden',!inPokhara()||!p);$('wcStop').classList.toggle('hidden',title||!!p||!state.nav);
  if(p){$('wcName').textContent=p.name;
    if(!title){var g=[CITY.goal,CITY.tip,state.nav];if(!p.r){navTo(p.x,p.y,p.name);p.r=routeFrom(state.dx,state.s-CITY_S0,1e9);p.l=p.r.left;setGoal(CITY.nodes[g[0]].x,CITY.nodes[g[0]].y,inPokhara()&&!g[1]&&!g[2]?0:3);CITY.tip=g[1];state.nav=g[2];}L=p.l;}
    hint.textContent=title?'Begin your ride right here':navDist(L)+' · '+navTime(L)+(state.mounted?' on the horse':state.veh?'':' on foot');}
  else if(on){L=routeFrom(state.dx,state.s-CITY_S0,1e9).left;$('wcName').textContent=navName();hint.textContent=navDist(L)+' · '+navTime(L)+' · Tap any place to go there';}
  else{$('wcName').textContent=title?'Where do you want to start?':'Where to?';hint.textContent='Tap any place on the map';}
}
function worldTap(px,py){
  var l=(px-wm.W/2)/wm.z/NP_K+wm.cx,a=wm.cy-(py-wm.H/2)/wm.z,x=(l-ZONE.lng)*98100,y=(a-ZONE.lat)*110830,D=CITY_DATA,b=null,bd=34;
  if(x<D.x0+20||y<D.y0+20||x>D.x0+D.g*(D.nx-1)-20||y>D.y0+D.g*(D.ny-1)-20)return false;
  CITY_PLACES.forEach(function(p){var q=Math.hypot(WX(ZONE.lng+p[1]/98100)-px,WY(ZONE.lat+p[2]/110830)-py);if(q<bd){bd=q;b=p;}});
  if(b)wm.pick={x:b[1],y:b[2],name:b[0]};
  else{var n=null,nd=1e9;CITY_PLACES.forEach(function(p){var q=Math.hypot(p[1]-x,p[2]-y);if(q<nd){nd=q;n=p;}});wm.pick={x:x,y:y,name:nd<150?n[0]:(dryAt(x,y)?'Near ':'By the lake near ')+n[0]};}
  worldCard();drawWorld();return true;
}
/* ---- start, or start again, anywhere: the land there is loaded behind a dark screen ---- */
function goPlace(x,y,name){
  if(wm.on)closeMap();initAudio();
  if(state.mode==='title'){setHour(7.2);startScene(5,{});if(state.mode!=='playing')return;}
  if(!inPokhara())return;
  var f=$('fade'),w=$('fadeNote'),was={dx:state.dx,s:state.s,rel:state.rel},done=false;w.textContent=name;f.classList.add('on');w.classList.add('on');state.mode='moving';
  function show(){f.classList.remove('on');w.classList.remove('on');state.mode='playing';}
  var late=setTimeout(function(){if(done)return;done=true;show();showToast('The internet is slow here. Try again in a moment');},25000);
  setTimeout(function(){loadMaps(filesNear(x,y,1000),function(){
    if(done)return;done=true;clearTimeout(late);
    try{landAt(x,y);}catch(e){state.dx=was.dx;state.s=was.s;state.rel=was.rel;}
    storyGoal();show();showBanner(name.replace(/^Near /,''),'');saveGame(name);});},480);
}
function landAt(x,y){ /* on your horse, on the nearest street, looking the way the land opens */
  if(state.fly)wingHome(state.veh);state.fly=null;
  if(state.veh){state.veh.col.r=state.veh.kind==='boat'?0.01:state.veh.kind==='car'?1.2:0.5;state.veh=null;}
  var b=nearestStreet(x,y),A=CITY.nodes[b.g[0]],B=CITY.nodes[b.g[1]],h=Math.atan2(B.x-A.x,B.y-A.y);if(Math.cos(h)<0)h+=Math.PI;
  state.dx=b.x;state.s=b.y+CITY_S0;state.rel=Math.atan2(Math.sin(h),Math.cos(h));state.mounted=true;state.wantOff=false;state.hopT=0;state.speed=0;state.jumpY=0;state.grounded=true;settleTiles(330,TILE.ground);
  for(var i=0;i<60&&!cityFree(state.dx,state.s-CITY_S0,1.1);i++){var r=along(routeFrom(b.x,b.y,60),i);state.dx=r.x;state.s=r.y+CITY_S0;}
  state.camYaw=-state.rel;LIFE.fill=2;placeAvatar(0.016,0,true);posAt(state.s,state.dx,_p);camPos.set(_p.x+Math.sin(state.camYaw)*11,footY()+4.6,_p.z+Math.cos(state.camYaw)*11);setMountUI();cullChunks(state.s);
}
/* ---- the land in one small picture, for behind the streets ---- */
function landPic(){
  var C=CITY,D=CITY_DATA;if(C.land)return C.land;var cv=C.land=document.createElement('canvas'),x,n=D.cnx,m=D.cny,q=D.cq||10,kc=[[214,222,176],[230,222,206],[224,214,186],[226,218,192],[213,215,160],[160,190,130],[127,180,214]];cv.width=n;cv.height=m;x=cv.getContext('2d');var im=x.createImageData(n,m);
  for(var j=0;j<m;j++)for(var i=0;i<n;i++){var k=(m-1-j)*n+i,a=C.ch[k]/q,e=C.ch[k-(i?1:0)]/q,f=C.ch[k-(k>=n?n:0)]/q,l=clamp(0.95+((e-a)-(f-a))/D.cg*-0.9,0.68,1.16),c=kc[C.ck?C.ck[k]:0]||kc[0],o=(j*n+i)*4;im.data[o]=c[0]*l;im.data[o+1]=c[1]*l;im.data[o+2]=c[2]*l;im.data[o+3]=255;}
  x.putImageData(im,0,0);return cv;
}
function closeWorld(){wm.on=false;$('world').classList.remove('on');document.body.classList.remove('mapping');}
function sizeWorld(){var cv=$('worldMap'),d=Math.min(2,window.devicePixelRatio||1);wm.W=cv.clientWidth;wm.H=cv.clientHeight;cv.width=Math.round(wm.W*d);cv.height=Math.round(wm.H*d);wm.d=d;}
function worldClamp(){wm.z=clamp(wm.z,wm.fit*0.95,wm.H/0.003);var b=worldBox(),hw=wm.W/2/wm.z/NP_K,hh=wm.H/2/wm.z;
  wm.cx=hw*2>b[1]-b[0]?(b[0]+b[1])/2:clamp(wm.cx,b[0]+hw,b[1]-hw);wm.cy=hh*2>b[3]-b[2]?(NP?28.4:(b[2]+b[3])/2):clamp(wm.cy,b[2]+hh,b[3]-hh);}
function worldZoom(k,x,y){var l=(x-wm.W/2)/wm.z/NP_K+wm.cx,a=wm.cy-(y-wm.H/2)/wm.z;wm.z*=k;wm.z=clamp(wm.z,wm.fit*0.95,wm.H/0.004);wm.cx=l-(x-wm.W/2)/wm.z/NP_K;wm.cy=a+(y-wm.H/2)/wm.z;drawWorld();}
var worldAnim=0;
function worldFly(lng,lat,z,now){ /* glide there */
  var id=++worldAnim;if(now){wm.cx=lng;wm.cy=lat;wm.z=z;return;}
  var a=[wm.cx,wm.cy,Math.log(wm.z)],b=[lng,lat,Math.log(z)],t0=performance.now();
  (function step(){if(id!==worldAnim||!wm.on)return;var t=clamp((performance.now()-t0)/900,0,1),e=t*t*(3-2*t);wm.z=Math.exp(lerp(a[2],b[2],e));
    /* pan in step with the zoom, so the target stays in sight */
    var f=Math.abs(b[2]-a[2])<0.05?e:(1/wm.z-Math.exp(-a[2]))/(Math.exp(-b[2])-Math.exp(-a[2]));wm.cx=lerp(a[0],b[0],f);wm.cy=lerp(a[1],b[1],f);drawWorld();if(t<1)requestAnimationFrame(step);})();
}
function npLines(x,list,close){x.beginPath();list.forEach(function(l){for(var i=0;i<l.length;i+=2)x[i?'lineTo':'moveTo'](WX(NP.box[0]+l[i]/1e4),WY(NP.box[2]+l[i+1]/1e4));if(close)x.closePath();});}
function npLabel(x,px,py,a,b,size,c,used,left){
  x.font='700 '+size+'px system-ui,'+NE_FONT;var w=Math.max(x.measureText(a).width,b?x.measureText(b).width*0.86:0)+12,h=size*(b?2.2:1.3);
  if(used.some(function(u){return Math.abs(u[0]-px-w/2)<(u[2]+w)/2&&Math.abs(u[1]-py)<(u[3]+h)/2;}))return false;used.push([px+w/2,py,w,h]);
  x.textAlign='left';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=4;x.strokeStyle='rgba(255,252,240,.9)';x.fillStyle=c;
  x.strokeText(a,px+10,py-(b?size*0.5:0));x.fillText(a,px+10,py-(b?size*0.5:0));if(b){x.font='600 '+Math.round(size*0.86)+'px system-ui,'+NE_FONT;x.strokeText(b,px+10,py+size*0.55);x.fillText(b,px+10,py+size*0.55);}return true;}
function townLayer(x){ /* the real streets of Pokhara, from the map in memory */
  var D=MAPS['pokhara/base'],C=ZONES.lakeside.loaded;if(!C||!C.fh)return;
  var Z=ZONES.lakeside,m=wm.z/110830,kx=wm.z*NP_K/98100,ox=WX(Z.lng),oy=WY(Z.lat),X=function(q){return ox+q*kx;},Y=function(q){return oy-q*m;};
  var x0=-ox/kx,x1=(wm.W-ox)/kx,y1=oy/m,y0=(oy-wm.H)/m,a=NP?smooth(4200,6500,wm.z):1,i;if(a<=0||x1<D.x0||x0>D.x0+6400||y1<D.y0||y0>D.y0+6400)return;
  x.save();x.globalAlpha=a;x.beginPath();x.rect(X(D.x0),Y(D.y0+6400),6400*kx,6400*m);x.clip();
  if(!C.big){var cv=C.big=document.createElement('canvas');cv.width=cv.height=640;var c=cv.getContext('2d'),im=c.createImageData(640,640),kc=[[221,226,184],[233,225,207],[230,220,192],[230,223,198],[217,219,166],[169,196,140]];
    for(var j=0;j<640;j++)for(i=0;i<640;i++){var k=(639-j)*D.nx+i,q=kc[C.k[k]]||kc[0],l=clamp(1+(C.h[k+1]-C.h[k]-(C.h[k+D.nx]-C.h[k]))/D.q/D.g*0.35,0.72,1.18),o=(j*640+i)*4;im.data[o]=q[0]*l;im.data[o+1]=q[1]*l;im.data[o+2]=q[2]*l;im.data[o+3]=255*smooth(0,34,Math.min(i,j,639-i,639-j));}
    c.putImageData(im,0,0);}
  x.drawImage(C.big,X(D.x0),Y(D.y0+6400),6400*kx,6400*m);
  x.fillStyle='#7fb4d6';x.beginPath();for(i=0;i<D.w.length;i+=2)x.lineTo(X(D.w[i]),Y(D.w[i+1]));x.fill();
  x.fillStyle='#8fb56a';x.beginPath();x.arc(X(-388),Y(-225),Math.max(2,28*m),0,7);x.fill();
  if(m>0.12){x.fillStyle='#cbbca2';C.fh.forEach(function(b){if(b[0]<x0-20||b[0]>x1+20||b[1]<y0-20||b[1]>y1+20)return;var c=Math.cos(b[4])*m/2,s=-Math.sin(b[4])*m/2,a=b[2],d=b[3],px=X(b[0]),py=Y(b[1]);
    if(m<0.35){x.fillRect(px-a*m/2,py-d*m/2,Math.max(1,a*m),Math.max(1,d*m));return;}
    x.beginPath();x.moveTo(px+a*c-d*s,py+a*s+d*c);x.lineTo(px+a*c+d*s,py+a*s-d*c);x.lineTo(px-a*c+d*s,py-a*s-d*c);x.lineTo(px-a*c-d*s,py-a*s+d*c);x.fill();});}
  x.lineJoin=x.lineCap='round';[3,2,1,0].forEach(function(k){if(k&&m<[0,0.05,0.09,0.13][k])return;x.strokeStyle=['#f3b64a','#ffffff','#fff6e0','#a58f6c'][k];x.lineWidth=Math.max([2,1,0.8,0.7][k],[10,5,3,2][k]*m);if(k===3)x.setLineDash([4,3]);else x.setLineDash([]);x.beginPath();
    C.roads.forEach(function(r){if(r.k!==k)return;var on=false;r.p.forEach(function(p){on=on||p[0]>x0-300&&p[0]<x1+300&&p[1]>y0-300&&p[1]<y1+300;});if(on)r.p.forEach(function(p,i){x[i?'lineTo':'moveTo'](X(p[0]),Y(p[1]));});});x.stroke();});
  x.setLineDash([]);x.restore();
}
var PLACE_ICONS={'Ratna Mandir':'👑','Sarangkot':'🌄','Paragliding take-off':'🪂','Landing field':'🎯','Peace Pagoda':'🛕','Barahi Ghat':'🚣','Lakeside':'☕','Basundhara Park':'🌳','Fewa dam':'💧','Pumdikot':'🔭','Methlang':'🔭','Khapaudi':'🛶','Annapurna Base Camp':'⛺'};
function drawPin(x,px,py,icon,c){x.save();x.translate(px,py);x.fillStyle=c;x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.moveTo(0,0);x.bezierCurveTo(-24,-24,-17,-46,0,-46);x.bezierCurveTo(17,-46,24,-24,0,0);x.fill();x.stroke();x.font='20px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(icon,0,-27);x.restore();}
function drawWorld(){
  if(!wm.on)return;worldClamp();
  var x=$('worldMap').getContext('2d'),b=worldBox(),used=[],z=wm.z,i;x.setTransform(wm.d,0,0,wm.d,0,0);x.fillStyle='#d9cfb8';x.fillRect(0,0,wm.W,wm.H);
  if(!NP||z>5000){var D=CITY_DATA,lx=WX(ZONE.lng+(D.cx0-D.cg/2)/98100),ly=WY(ZONE.lat+(D.cy0+D.cg*(D.cny-0.5))/110830);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(landPic(),lx,ly,D.cnx*D.cg/98100*NP_K*z,D.cny*D.cg/110830*z);}
  else if(npImg&&npImg.complete&&npImg.naturalWidth)x.drawImage(npImg,WX(b[0]),WY(b[3]),(b[1]-b[0])*NP_K*z,(b[3]-b[2])*z);
  if(NP){var near=smooth(300,600,z)*(z>5000?0:1);
  if(near>0&&openImg.complete&&openImg.naturalWidth){var nb=NP.near;x.save();npLines(x,NP.open,true);x.clip();x.globalAlpha=near;x.drawImage(openImg,WX(nb[0]),WY(nb[3]),(nb[2]-nb[0])*NP_K*z,(nb[3]-nb[1])*z);x.restore();}
  x.lineJoin=x.lineCap='round';npLines(x,NP.rivers);x.strokeStyle='rgba(90,130,165,.75)';x.lineWidth=1.6;x.stroke();
  npLines(x,NP.prov);x.strokeStyle='rgba(90,80,90,.4)';x.lineWidth=1.2;x.setLineDash([6,5]);x.stroke();x.setLineDash([]);
  npLines(x,NP.border,true);x.strokeStyle='#fff8e6';x.lineWidth=5;x.stroke();x.strokeStyle='#b23a30';x.lineWidth=2.2;x.stroke();
  if(z<5000){npLines(x,NP.open,true);x.strokeStyle='rgba(255,210,62,.45)';x.lineWidth=9;x.stroke();x.strokeStyle='#ffd23e';x.lineWidth=3;x.stroke();}}
  if(inPokhara())townLayer(x);
  else if(isCity()&&cityMap&&(!NP||z>5000)){var cm=cityMap,X0=cm.X(0),Y0=cm.Y(0),kx=z*NP_K/98100/MS,ky=z/110830/MS;x.drawImage(cm.cv,WX(ZONE.lng)-X0*kx,WY(ZONE.lat)-Y0*ky,cm.cv.width*kx,cm.cv.height*ky);}
  /* the way to base camp */
  var R=ROUTE_DATA;if(z<7000&&(state.mission.on||state.mission.asked||z>900)){x.beginPath();for(i=0;i<R.km.length;i++){var p=routeLL(i);x[i?'lineTo':'moveTo'](WX(p[0]),WY(p[1]));}
    x.strokeStyle='rgba(120,60,0,.7)';x.lineWidth=z>900?7:4;x.stroke();x.strokeStyle='#ffd23e';x.lineWidth=z>900?4:2;x.stroke();}
  var pk=wm.pick,rt=pk&&pk.r?pk.r:navOn()&&state.prevMode!=='title'?routeFrom(state.dx,state.s-CITY_S0,1e9):null;if(rt){x.beginPath();rt.forEach(function(p,i){x[i?'lineTo':'moveTo'](WX(ZONE.lng+p[0]/98100),WY(ZONE.lat+p[1]/110830));});x.strokeStyle='#0b4fc4';x.lineWidth=9;x.stroke();x.strokeStyle='#3b8cff';x.lineWidth=6;x.stroke();}
  /* names */
  var sm=wm.W<600,ll=playerLatLng();used.push([WX(ll.lng),WY(ll.lat)-14,44,60]);
  /* locks on the closed parts */
  if(z<1500)[[29.25,82.2],[28.3,82.2],[27.55,84.9],[27.3,86.6],[28.95,81],[28.35,85.05]].forEach(function(q){var px=WX(q[1]),py=WY(q[0]);used.push([px,py,36,36]);var k=sm?0.8:1;x.save();x.translate(px,py);x.scale(k,k);x.fillStyle='rgba(60,54,66,.82)';x.beginPath();x.arc(0,0,17,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2.4;x.beginPath();x.arc(0,-4,5,Math.PI,0);x.stroke();x.fillStyle='#fff';x.fillRect(-7,-4,14,11);x.restore();});
  if(z>1100&&z<7000)R.n.forEach(function(n){var p=routeLL(n[1]),px=WX(p[0]),py=WY(p[1]);if(px<-80||px>wm.W+80||py<0||py>wm.H)return;if(npLabel(x,px,py,n[0],'',13,'#4a2a10',used)){x.fillStyle='#fff';x.strokeStyle='#4a2a10';x.lineWidth=2;x.beginPath();x.arc(px,py,4,0,7);x.fill();x.stroke();}});
  if(z>4200)CITY_PLACES.forEach(function(q){var px=WX(ZONE.lng+q[1]/98100),py=WY(ZONE.lat+q[2]/110830);if(px<-60||px>wm.W+60||py<-20||py>wm.H+20)return;if(!npLabel(x,px+5,py,q[0],'',sm?13:14,'#3b2c1a',used)&&z<30000)return;
    var ic=PLACE_ICONS[q[0]];x.fillStyle='#fff';x.strokeStyle=ic?'#c2571c':'#6b5a48';x.lineWidth=2;x.beginPath();x.arc(px,py,ic?12:4.5,0,7);x.fill();x.stroke();if(ic){x.font='14px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#000';x.fillText(ic,px,py+1);}});
  if(NP)NP_PEAKS.forEach(function(q){if(z<(q[4]===1?0:q[4]===2?260:900))return;var px=WX(q[3]),py=WY(q[2]);if(npLabel(x,px+4,py,q[1],q[0],sm?12:13,'#33415f',used)){x.fillStyle='#fff';x.strokeStyle='#33415f';x.lineWidth=2;x.beginPath();x.moveTo(px-9,py+6);x.lineTo(px,py-9);x.lineTo(px+9,py+6);x.closePath();x.fill();x.stroke();}});
  if(z<4200)NP_TOWNS.forEach(function(q){if(z<(q[4]===1?0:q[4]===2?130:210))return;var px=WX(q[3]),py=WY(q[2]);if(npLabel(x,px,py,q[1],q[0],q[4]===1?(sm?14:17):13,'#2a2018',used)){x.fillStyle=q[0]==='Pokhara'?'#e8502e':'#5c5560';x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.arc(px,py,q[4]===1?6:4,0,7);x.fill();x.stroke();}});
  /* what you left behind, and you */
  if(pk)drawPin(x,WX(ZONE.lng+pk.x/98100),WY(ZONE.lat+pk.y/110830),'📍','#e0392b');
  else if(rt){var fin=rt[rt.length-1];drawPin(x,WX(ZONE.lng+fin[0]/98100),WY(ZONE.lat+fin[1]/110830),state.nav?'🚩':'💬','#e0392b');}
  if(state.prevMode==='title')return;
  worldIcons().forEach(function(q){var X=WX(q[1]),Y=WY(q[2]);if(z>22000||q[0]==='🐎'||q[0]==='🙂'||q[0]==='🛏️')drawPin(x,X,Y,q[0],q[3]);else{x.fillStyle=q[3];x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.arc(X,Y,5,0,7);x.fill();x.stroke();}});
  var px=WX(ll.lng),py=WY(ll.lat),r=isCity()?state.rel:0;x.save();x.translate(px,py);x.fillStyle='rgba(26,115,232,.22)';x.beginPath();x.arc(0,0,24,0,7);x.fill();x.rotate(r);x.beginPath();x.moveTo(0,-17);x.lineTo(12,13);x.lineTo(0,6);x.lineTo(-12,13);x.closePath();x.fillStyle='#1a73e8';x.strokeStyle='#fff';x.lineWidth=3;x.fill();x.stroke();x.restore();
}
function placeLL(s,dx){return isCity()?[ZONE.lng+dx/98100,ZONE.lat+(s-CITY_S0)/110830]:[playerLatLng().lng,playerLatLng().lat];}
function worldIcons(){var o=[];if(isValley()||isAlpine())(CITY.homes||[]).forEach(function(h){var q=placeLL(h.y+CITY_S0,h.x);o.push(['🛏️',q[0],q[1],'#8a4a24']);});if(!state.mounted&&horseGap()>6){var q=placeLL(state.horseSpot.s,state.horseSpot.dx);o.push(['🐎',q[0],q[1],'#7a4a22']);}PARK.forEach(function(v){if(v===state.veh)return;var q=placeLL(v.y+CITY_S0,v.x);o.push([VEH[v.kind].icon,q[0],q[1],VEH[v.kind].colour]);});friendList().forEach(function(f){if(!f.near)return;var q=placeLL(f.at.y+CITY_S0,f.at.x);o.push(['🙂',q[0],q[1],f.colour||'#ff8a3c']);});return o;}
function inOpen(l,a){var c=false;if(!NP)return false;NP.open.forEach(function(r){for(var i=0,j=r.length-2;i<r.length;j=i,i+=2){var xi=NP.box[0]+r[i]/1e4,yi=NP.box[2]+r[i+1]/1e4,xj=NP.box[0]+r[j]/1e4,yj=NP.box[2]+r[j+1]/1e4;if((yi>a)!==(yj>a)&&l<(xj-xi)*(a-yi)/(yj-yi)+xi)c=!c;}});return c;}
(function(){
  var cv=$('worldMap'),pt=wm.ptr,note=null;
  function list(){return Object.keys(pt).map(function(k){return pt[k];});}
  cv.addEventListener('pointerdown',function(e){worldAnim++;cv.setPointerCapture(e.pointerId);pt[e.pointerId]=[e.clientX,e.clientY];wm.moved=0;});
  cv.addEventListener('pointermove',function(e){var q=pt[e.pointerId];if(!q)return;var l=list();
    if(l.length===2){var o=l[0]===q?l[1]:l[0],d0=Math.hypot(q[0]-o[0],q[1]-o[1]),d1=Math.hypot(e.clientX-o[0],e.clientY-o[1]);wm.cx-=(e.clientX-q[0])/2/wm.z/NP_K;wm.cy+=(e.clientY-q[1])/2/wm.z;pt[e.pointerId]=[e.clientX,e.clientY];worldZoom(d1/Math.max(1,d0),(e.clientX+o[0])/2,(e.clientY+o[1])/2);wm.moved=99;return;}
    wm.moved+=Math.abs(e.clientX-q[0])+Math.abs(e.clientY-q[1]);wm.cx-=(e.clientX-q[0])/wm.z/NP_K;wm.cy+=(e.clientY-q[1])/wm.z;pt[e.pointerId]=[e.clientX,e.clientY];drawWorld();});
  function up(e){if(pt[e.pointerId]&&wm.moved<12&&e.type==='pointerup'){var l=(e.clientX-wm.W/2)/wm.z/NP_K+wm.cx,a=wm.cy-(e.clientY-wm.H/2)/wm.z,n=$('worldNote');
      if(worldTap(e.clientX,e.clientY)){}else if(!inOpen(l,a)){n.textContent='🔒 Not open yet';n.style.left=clamp(e.clientX,90,wm.W-90)+'px';n.style.top=Math.max(70,e.clientY-20)+'px';n.classList.add('on');clearTimeout(note);note=setTimeout(function(){n.classList.remove('on');},1400);}}
    delete pt[e.pointerId];}
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',function(e){e.preventDefault();worldAnim++;worldZoom(Math.exp(-clamp(e.deltaY,-120,120)*0.0024),e.clientX,e.clientY);},{passive:false});
  $('worldIn').addEventListener('click',function(){worldFly(wm.cx,wm.cy,Math.min(wm.H/0.004,wm.z*2.4));});
  $('worldOut').addEventListener('click',function(){worldFly(wm.cx,wm.cy,Math.max(wm.fit,wm.z/2.4));});
  $('worldMe').addEventListener('click',function(){var l=playerLatLng();worldFly(l.lng,l.lat,Math.min(wm.H,wm.W)/0.03);});
  $('worldAll').addEventListener('click',function(){if(NP)worldFly(84.1,28.4,wm.fit);});
  $('worldClose').addEventListener('click',function(){closeMap();});
  $('wcGo').addEventListener('click',function(){var p=wm.pick;if(!p)return;navTo(p.x,p.y,p.name);closeMap();initAudio();tone(659,0.14,'triangle',0.06);});
  $('wcStart').addEventListener('click',function(){var p=wm.pick;if(p)goPlace(p.x,p.y,p.name);});
  $('wcStop').addEventListener('click',function(){navStop();wm.pick=null;worldCard();drawWorld();});
  $('minimap').addEventListener('click',openMap);
  $('startMapBtn').addEventListener('click',openMap);$('pauseStartBtn').addEventListener('click',function(){$('pauseOverlay').classList.add('hidden');state.mode='playing';openMap();});
  window.addEventListener('resize',function(){if(wm.on){sizeWorld();drawWorld();}});
})();
function closeMap(){
  if(wm.on){closeWorld();wm.pick=null;state.mode=state.prevMode==='paused'||state.prevMode==='title'?state.prevMode:'playing';return;}
  $('mapLayer').classList.add('behind');
  mapCloseBtn.classList.add('hidden');
  $('mapPos').classList.add('hidden');
  state.mode=state.prevMode==='paused'?'paused':'playing';
}
function playerLatLng(){
  var p=sampleAt(state.s);if(isCity())p.lng=ZONE.lng+state.dx/98100;
  return {lat:p.lat,lng:p.lng};
}
function updateMapPos(){
  var ll=playerLatLng();
  var place=PATH.stops[state.checkpoint].name;
  var next=PATH.stops[Math.min(state.checkpoint+1,PATH.stops.length-1)];
  $('mapPos').innerHTML='You are near '+place+' · '+fmtNum(altAt(state.s))+' m'
    +'<small>'+ll.lat.toFixed(4)+'° N, '+ll.lng.toFixed(4)+'° E · next: '+next.name+'</small>';
}
function reachCheckpoint(idx){
  state.checkpoint=idx;
  state.stamina=100;state.exhausted=false;
  if(idx>=PATH.stops.length-1){emitSim('win',{idx:idx});return;}
  emitSim('checkpoint',{idx:idx,s:PATH.stops[idx].s});
}
function winGame(){
  state.mode='won';
  sfxBell();if(state.ride==='horse')setTimeout(sfxNeigh,350);
  var ch=CHAPTERS[state.chapter];
  $('endRoute').textContent=ch.tag+' · '+fmtNum(PATH.stops[PATH.stops.length-1].alt)+' m';
  $('endTitle').textContent=ch.endTitle;
  $('endSub').textContent=ch.endSub;
  $('endTime').textContent=fmtTime(state.time);
  $('endFlags').textContent=state.flags;
  var totalFlags=collectibles.filter(function(c){return c.type==='flag';}).length;
  var score=state.flags/Math.max(1,totalFlags)+(state.hearts/3)*0.5+(state.time<170?0.5:state.time<240?0.3:0.1);
  $('endRank').textContent=score>1.55?'Himalaya Legend':score>1.25?'Mountain Rider':score>0.95?'Trail Pro':'Happy Traveller';
  var told=state.chapter===6&&state.mission.done;$('endStats').classList.toggle('hidden',told);$('endOverlay').classList.toggle('story',told);
  if(told){$('endTitle').textContent=STORY.end.title;$('endSub').textContent=STORY.end.sub;$('endRoute').textContent='The end';}
  var nextBtn=$('nextBtn');
  if(state.chapter===0){nextBtn.textContent='Chapter 1: Pokhara → ABC';nextBtn.classList.remove('hidden');}
  else if(state.chapter===1){nextBtn.textContent='Chapter 2: Kathmandu → Everest';nextBtn.classList.remove('hidden');}
  else if(state.chapter===3){nextBtn.textContent='Chapter 2: ride to Everest';nextBtn.classList.remove('hidden');}
  else if(told){nextBtn.textContent='Stay at base camp';nextBtn.classList.remove('hidden');}
  else nextBtn.classList.add('hidden');
  $('againBtn').textContent=state.chapter===4||state.chapter===6?(state.mission.on||told?'Start again in Pokhara':'Ride the sunset again'):'Ride again';
  $('endMapBtn').textContent=state.chapter>=4?'All rides & chapters':'Back to the map';
  setTimeout(function(){$('endOverlay').classList.remove('hidden');},900);
}
function stumble(obs){
  if(state.invuln>0||state.mode!=='playing')return;
  obs.hit=true;
  state.hearts--;
  state.invuln=1.6;state.slowTimer=1.1;
  state.gallop=false;
  emitSim('stumble',{obsType:obs.type,hearts:state.hearts,s:state.s,dx:state.dx});
}
function doJump(){
  if(state.veh)return;
  if(state.mode!=='playing'||!state.grounded||!rideCfg().canJump||state.mission.offer)return;
  state.grounded=false;state.jumpV=!state.mounted?5.2:(state.ride==='horse'?8.6:7.6);
  emitSim('jump',{s:state.s,dx:state.dx});
}

/* ---------- menu wiring ---------- */
var chapterMeta=[];
CHAPTERS.forEach(function(ch,i){
  if(ch.city){chapterMeta.push(null);return;}   /* real map stretches have no length to show */
  var p=buildPath(ch);
  chapterMeta.push(p);
  var el=document.querySelector('[data-meta="'+i+'"]');
  if(el)el.textContent='≈'+Math.round(p.realKm)+' km on the real map · up to '+fmtNum(Math.max.apply(null,ch.stops.map(function(s){return s.alt;})))+' m';
});
function measureMenu(){
  var sheet=$('menuSheet');
  var h=sheet.classList.contains('hidden')?0:sheet.offsetHeight;
  document.documentElement.style.setProperty('--menuH',h+'px');
}
window.addEventListener('resize',measureMenu);
if(window.ResizeObserver)new ResizeObserver(measureMenu).observe($('menuSheet'));
function refreshMenu(){
  var cfg=rideCfg();
  document.querySelectorAll('.rideBtn').forEach(function(b){
    b.classList.toggle('sel',b.dataset.ride===state.ride);
  });
  document.querySelectorAll('[data-chapter]').forEach(function(btn){
    var ci=parseInt(btn.dataset.chapter,10);
    var ok=cfg.chapters.indexOf(ci)>=0;
    if(state.ride==='plane'&&ci===2){ok=true;btn.textContent='Fly Kathmandu → Lukla';}
    else if(ci===0)btn.textContent=state.ride==='car'?'Drive Kathmandu':'Land & ride Kathmandu';
    else if(ci===1)btn.textContent='Ride to ABC';
    else if(ci===2)btn.textContent='Fly to Lukla & ride';
    btn.disabled=!ok;
    if(!ok)btn.textContent=state.ride==='car'?'Car stays in Kathmandu':'Choose a trail ride';
  });
}
document.querySelectorAll('.rideBtn').forEach(function(b){
  b.addEventListener('click',function(){
    initAudio();state.ride=b.dataset.ride;refreshMenu();
    tone(523,0.15,'triangle',0.07,784);
  });
});
document.querySelectorAll('[data-chapter]').forEach(function(btn){
  btn.addEventListener('click',function(){
    var ci=parseInt(btn.dataset.chapter,10);
    if(state.ride==='plane')askChapter(3);
    else askChapter(ci);
  });
});
$('sunsetRideBtn').addEventListener('click',startSunsetRide);
$('continueBtn').addEventListener('click',function(){initAudio();continueGame();});findSave();
$('sunsetOnlyBtn').addEventListener('click',function(){setHour(GOLDEN);startScene(4);});
$('mountBtn').addEventListener('click',function(){initAudio();doE();});
$('momoBtn').addEventListener('click',function(){initAudio();greet();});
$('viewBtn').addEventListener('click',toggleEyes);
$('offerYes').addEventListener('click',function(){initAudio();answerMission(true);});
(function(){var el=$('ending'),x=null;   /* turn with the finger or the mouse */
  el.addEventListener('pointerdown',function(e){x=e.clientX;});window.addEventListener('pointerup',function(){x=null;});
  el.addEventListener('pointermove',function(e){if(x===null)return;turnPhoto((x-e.clientX)*1.6/window.innerWidth);x=e.clientX;});
  $('endAct').addEventListener('click',function(){doE();});})();
$('talk').addEventListener('click',function(){initAudio();nextLine();});
$('photoBtn').addEventListener('click',function(){togglePhoto(true);});$('photoView').addEventListener('click',function(){togglePhoto(false);});
(function(){var n='';try{n=localStorage.getItem('rideName')||'';}catch(e){}$('friendName').value=n;})();
$('friendGo').addEventListener('click',function(){initAudio();NET.wire?netStop():netStart();});
$('friendName').addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Enter')netStart();});
$('friendClose').addEventListener('click',function(){$('friendPanel').classList.add('hidden');});
[$('friendBtn'),$('friendBtn2')].forEach(function(b){if(!friendsWork())b.style.display='none';b.addEventListener('click',function(){netShow();$('friendPanel').classList.remove('hidden');});});
window.addEventListener('pagehide',function(){if(NET.wire)NET.wire.close();});
$('offerNo').addEventListener('click',function(){initAudio();answerMission(false);});
$('abcBtn').addEventListener('click',function(){initAudio();if(state.mode==='playing'&&!state.mission.on)state.mission.wait=0;});
$('sunsetMenuBtn').addEventListener('click',showMapMenu);
$('backSunsetBtn').addEventListener('click',showSunsetFront);
$('pauseSunsetBtn').addEventListener('click',showSunsetFront);
$('introBtn').addEventListener('click',function(){startChapter(state.chapter);});
$('introMapBtn').addEventListener('click',showMapMenu);
$('nextBtn').addEventListener('click',function(){
  if(state.chapter===6&&state.mission.done){$('endOverlay').classList.add('hidden');state.mode='playing';missionLook(false);return;}
  if(state.chapter===0){state.ride=state.ride==='car'?'horse':state.ride;refreshMenu();askChapter(1);}
  else if(state.chapter===1)askChapter(2);
  else if(state.chapter===3){state.ride='horse';refreshMenu();askChapter(2);}
});
$('againBtn').addEventListener('click',function(){if((state.chapter===4||state.chapter===6)&&(state.mission.on||state.mission.done))startSunsetRide();else if(state.chapter>=4)startScene(state.chapter);else startChapter(state.chapter);});
$('endMapBtn').addEventListener('click',showMapMenu);
$('pauseMapBtn').addEventListener('click',showMapMenu);
$('restartBtn').addEventListener('click',function(){if(state.chapter>=4)startScene(state.chapter);else startChapter(state.chapter);});
$('resumeBtn').addEventListener('click',function(){
  if(state.mode==='paused'){state.mode='playing';$('pauseOverlay').classList.add('hidden');}
});
$('restBtn').addEventListener('click',function(){
  var v=PATH.stops[state.checkpoint];
  state.s=v.s+4;state.dx=0;state.rel=0;
  state.hearts=3;state.stamina=100;state.exhausted=false;state.gallop=false;
  state.speed=0;state.jumpY=0;state.jumpV=0;state.grounded=true;
  state.time+=30;state.invuln=2.5;
  updateHearts();btnGallop.classList.remove('on');
  $('restOverlay').classList.add('hidden');
  state.mode='playing';
  showBanner(v.name,'Rested and ready · onward to '+PATH.stops[Math.min(state.checkpoint+1,PATH.stops.length-1)].name);
});
function togglePause(){
  if(state.mode==='playing'){state.mode='paused';$('pauseOverlay').classList.remove('hidden');}
  else if(state.mode==='paused'){state.mode='playing';$('pauseOverlay').classList.add('hidden');}
}
$('pauseBtn').addEventListener('click',togglePause);
$('travel').addEventListener('click',function(){if(travelling)travelling.skip();});
$('muteBtn').addEventListener('click',function(){setMuted(!muted);this.blur();});showMuted();
$('mapBtn').addEventListener('click',openMap);
$('soundBtn').addEventListener('click',function(){
  setMuted(!muted);
});
/* ---------- ride radio: the player's own music files ---------- */
var musicAudio=new Audio();
musicAudio.preload='auto';musicAudio.muted=muted;
var playlist=[],trackIdx=-1;
function renderPlaylist(){
  var ul=$('playlist');ul.innerHTML='';
  playlist.forEach(function(tr,i){
    var li=document.createElement('li');
    li.textContent=(i===trackIdx?'♫ ':'')+tr.name;
    if(i===trackIdx)li.className='on';
    li.addEventListener('click',function(){playTrack(i);});
    ul.appendChild(li);
  });
  $('nowPlaying').textContent=trackIdx>=0?playlist[trackIdx].name:'No songs yet';
  $('playPauseBtn').textContent=(!musicAudio.paused&&trackIdx>=0)?'❚❚':'▶';
}
function playTrack(i){
  if(!playlist.length)return;
  trackIdx=(i+playlist.length)%playlist.length;
  musicAudio.src=playlist[trackIdx].url;
  musicAudio.play().catch(function(){});
  renderPlaylist();
  showToast('♫ '+playlist[trackIdx].name);
}
musicAudio.addEventListener('ended',function(){playTrack(trackIdx+1);});
musicAudio.addEventListener('play',renderPlaylist);
musicAudio.addEventListener('pause',renderPlaylist);
$('chooseMusicBtn').addEventListener('click',function(){$('musicFiles').click();});
$('musicFiles').addEventListener('change',function(){
  var files=Array.prototype.slice.call(this.files||[]);
  if(!files.length)return;
  var startAt=playlist.length;
  files.forEach(function(f){
    playlist.push({name:f.name.replace(/\.[^.]+$/,''),url:URL.createObjectURL(f)});
  });
  this.value='';
  playTrack(startAt);
});
$('playPauseBtn').addEventListener('click',function(){
  if(trackIdx<0){$('musicFiles').click();return;}
  if(musicAudio.paused)musicAudio.play().catch(function(){});
  else musicAudio.pause();
});
$('nextTrackBtn').addEventListener('click',function(){playTrack(trackIdx+1);});
$('prevTrackBtn').addEventListener('click',function(){playTrack(trackIdx-1);});
var musicWasPlaying=false;
$('musicBtn').addEventListener('click',function(){
  renderPlaylist();
  musicWasPlaying=state.mode==='playing';
  if(musicWasPlaying)state.mode='paused';
  $('musicOverlay').classList.remove('hidden');
});
$('closeMusicBtn').addEventListener('click',function(){
  $('musicOverlay').classList.add('hidden');
  if(musicWasPlaying&&state.mode==='paused')state.mode='playing';
  musicWasPlaying=false;
});

/* ---------- input ---------- */
function bindHold(id,on,off){
  var el=$(id);
  function start(e){e.preventDefault();initAudio();el.classList.add('on');on();}
  function end(){el.classList.remove('on');if(off)off();}
  el.addEventListener('pointerdown',start);
  el.addEventListener('pointerup',end);
  el.addEventListener('pointerleave',end);
  el.addEventListener('pointercancel',end);
  el.addEventListener('contextmenu',function(e){e.preventDefault();});
}
bindHold('btnLeft',function(){input.left=true;},function(){input.left=false;});
bindHold('btnRight',function(){input.right=true;},function(){input.right=false;});
bindHold('btnRein',function(){input.rein=true;},function(){input.rein=false;});
bindHold('btnForward',function(){input.forward=true;},function(){input.forward=false;});
bindHold('btnJump',function(){input.jumpHeld=true;doJump();},function(){input.jumpHeld=false;});
btnGallop.addEventListener('click',function(){
  initAudio();
  if(state.mode!=='playing')return;
  if(state.exhausted){showToast('Your horse is out of breath. Go slowly for a moment.');return;}
  state.gallop=!state.gallop;
  btnGallop.classList.toggle('on',state.gallop);
  if(state.gallop)tone(440,0.18,'triangle',0.08,660);
});
/* ================= PHOTO MODE =================
   C, or the camera button. The world holds still, the camera is yours, and the
   picture comes from the same drawing you see. PHOTO.cam is only for looking. */
var PHOTO={on:false,yaw:0,pitch:0,fov:55,look:0,ptr:{},keys:{},shot:null,name:''};
var PHOTO_LOOKS=[['As it is',''],['Warm','sepia(.28) saturate(1.25) contrast(1.04)'],['Old photo','sepia(.85) contrast(1.05) brightness(1.03)'],['Black and white','grayscale(1) contrast(1.1)']];
function openPhoto(){
  if(PHOTO.on||state.mode!=='playing'||state.mission.talk||state.mission.offer||state.opening>0||!isCity())return;
  PHOTO.on=true;state.mode='photo';PHOTO.keys={};PHOTO.ptr={};PHOTO.fov=55;var d=camera.getWorldDirection(_sc);PHOTO.yaw=Math.atan2(d.x,-d.z);PHOTO.pitch=Math.asin(clamp(d.y,-1,1));
  camera.fov=PHOTO.fov;camera.updateProjectionMatrix();document.body.classList.add('photo');$('photoMode').classList.remove('hidden');photoLook(0);tone(880,0.08,'triangle',0.05);
}
function closePhoto(){
  if(!PHOTO.on)return;PHOTO.on=false;state.mode='playing';document.body.classList.remove('photo');$('photoMode').classList.add('hidden');$('shotCard').classList.add('hidden');renderer.domElement.style.filter='';
  camPos.copy(_desired);camera.fov=62;camera.updateProjectionMatrix();state.speed=0;['left','right','forward','rein','gallopKey'].forEach(function(k){input[k]=false;});
}
function photoLook(i){PHOTO.look=i%PHOTO_LOOKS.length;renderer.domElement.style.filter=PHOTO_LOOKS[PHOTO.look][1];$('lookBtn').textContent=PHOTO_LOOKS[PHOTO.look][0];}
function photoFrame(dt){
  var k=PHOTO.keys,f=(k.f?1:0)-(k.b?1:0),r=(k.r?1:0)-(k.l?1:0),u=(k.u?1:0)-(k.d?1:0),v=(k.fast?14:6)*dt,p=camera.position,sy=Math.sin(PHOTO.yaw),cy=Math.cos(PHOTO.yaw);
  p.x+=(sy*f+cy*r)*v;p.z+=(-cy*f+sy*r)*v;p.y+=u*v;
  posAt(state.s,state.dx,_p);var ex=p.x-_p.x,ez=p.z-_p.z,l=Math.hypot(ex,ez);if(l>45){p.x=_p.x+ex/l*45;p.z=_p.z+ez/l*45;}
  var g=groundH(p.x,p.z);p.y=clamp(p.y,g+0.5,g+40);
  var c=Math.cos(PHOTO.pitch);camera.lookAt(p.x+sy*c,p.y+Math.sin(PHOTO.pitch),p.z-cy*c);
  if(Math.abs(camera.fov-PHOTO.fov)>0.01){camera.fov=PHOTO.fov;camera.updateProjectionMatrix();}
}
function takePhoto(){
  renderer.render(scene,camera);var s=renderer.domElement,k=Math.min(1,2000/s.width),w=Math.round(s.width*k),h=Math.round(s.height*k),c=document.createElement('canvas');c.width=w;c.height=h;
  var x=c.getContext('2d');if('filter' in x)x.filter=PHOTO_LOOKS[PHOTO.look][1]||'none';x.drawImage(s,0,0,w,h);x.filter='none';
  var z=Math.max(13,Math.round(h*0.026));x.font='600 '+z+'px "Segoe UI",system-ui,sans-serif';x.textAlign='right';x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=z*0.4;x.fillStyle='#fff8ea';x.fillText(cityPlace()+' · Trekking in Nepal',w-z,h-z);
  PHOTO.shot=c;PHOTO.name='nepal-'+cityPlace().toLowerCase().replace(/[^a-z]+/g,'-')+'.jpg';$('shotImg').src=c.toDataURL('image/jpeg',0.9);$('shotNote').textContent='';$('shotCard').classList.remove('hidden');
  $('flash').classList.remove('go');void $('flash').offsetWidth;$('flash').classList.add('go');tone(1800,0.03,'square',0.05);tone(900,0.05,'square',0.05,null,0.07);
}
function savePhoto(){
  if(!PHOTO.shot)return;var note=function(t){$('shotNote').textContent=t;};
  PHOTO.shot.toBlob(function(b){
    function plain(){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=PHOTO.name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},4000);note('Saved');}
    if(!window.claude||!window.claude.use){plain();return;}
    window.claude.use('downloads').then(function(d){if(!d){note('Press and hold the picture to save it');return;}
      return d.save({filename:PHOTO.name,data:b}).then(function(){note('Saved');},function(e){note(e&&e.code==='declined'?'':'Press and hold the picture to save it');});});
  },'image/jpeg',0.92);
}
(function(){
  var el=$('photoMode'),P=PHOTO,KEY={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',KeyE:'u',KeyQ:'d',ShiftLeft:'fast',ShiftRight:'fast'};
  el.addEventListener('pointerdown',function(e){if(e.target!==el)return;el.setPointerCapture(e.pointerId);P.ptr[e.pointerId]=[e.clientX,e.clientY];});
  el.addEventListener('pointermove',function(e){var q=P.ptr[e.pointerId];if(!q)return;var ids=Object.keys(P.ptr),dx=e.clientX-q[0],dy=e.clientY-q[1];
    if(ids.length===2){var o=P.ptr[ids[0]===String(e.pointerId)?ids[1]:ids[0]],a=Math.hypot(q[0]-o[0],q[1]-o[1]),b=Math.hypot(e.clientX-o[0],e.clientY-o[1]);P.fov=clamp(P.fov*a/Math.max(20,b),12,80);}
    else{var k=P.fov/55*0.0032;P.yaw-=dx*k;P.pitch=clamp(P.pitch+dy*k,-1.2,1.3);}
    P.ptr[e.pointerId]=[e.clientX,e.clientY];});
  ['pointerup','pointercancel'].forEach(function(n){el.addEventListener(n,function(e){delete P.ptr[e.pointerId];});});
  el.addEventListener('wheel',function(e){e.preventDefault();P.fov=clamp(P.fov*(1+clamp(e.deltaY,-120,120)*0.0012),12,80);},{passive:false});
  document.querySelectorAll('#photoMove button').forEach(function(b){var k=b.dataset.k;b.addEventListener('pointerdown',function(e){e.preventDefault();P.keys[k]=true;});['pointerup','pointerleave','pointercancel'].forEach(function(n){b.addEventListener(n,function(){P.keys[k]=false;});});});
  $('photoGo').addEventListener('click',function(){initAudio();openPhoto();});$('photoClose').addEventListener('click',closePhoto);$('shutter').addEventListener('click',takePhoto);$('lookBtn').addEventListener('click',function(){photoLook(P.look+1);});
  $('shotSave').addEventListener('click',savePhoto);$('shotAgain').addEventListener('click',function(){$('shotCard').classList.add('hidden');});
  window.addEventListener('keydown',function(e){
    if(/^(INPUT|TEXTAREA)$/.test(e.target.tagName||''))return;
    if(!P.on){if(e.code==='KeyC'&&!e.repeat&&state.mode==='playing'){openPhoto();e.stopImmediatePropagation();}return;}
    e.stopImmediatePropagation();
    if(KEY[e.code]){P.keys[KEY[e.code]]=true;e.preventDefault();}
    else if((e.code==='Space'||e.code==='Enter')&&!e.repeat){e.preventDefault();if($('shotCard').classList.contains('hidden'))takePhoto();else savePhoto();}
    else if(e.code==='KeyL'&&!e.repeat)photoLook(P.look+1);
    else if(e.code==='Escape'||e.code==='KeyC'){e.preventDefault();if(!$('shotCard').classList.contains('hidden'))$('shotCard').classList.add('hidden');else if(!e.repeat)closePhoto();}
  },true);
  window.addEventListener('keyup',function(e){if(KEY[e.code])P.keys[KEY[e.code]]=false;},true);
})();
/* ================= LOOKING AROUND, AND FIRST PERSON =================
   Drag anywhere on the picture (or move the mouse once you have clicked it, in
   first person) to look. LOOK is only where the eyes point; on foot in first
   person it turns you as well, as in any first-person game. V or VIEW changes
   between first and third person. */
var LOOK={yaw:0,pitch:0,idle:0,id:null,x:0,y:0,eye:null};
function lookBy(dx,dy,k){
  LOOK.idle=0;LOOK.pitch=clamp(LOOK.pitch-dy*k,-1.15,1.15);
  if(state.eyes&&!state.mounted&&!state.veh&&state.mode==='playing'&&!state.mission.talk)state.rel+=dx*k;
  else LOOK.yaw=clamp(LOOK.yaw+dx*k,-3.1,3.1);
}
function lookFrame(dt){ /* the eyes come back to the front by themselves once you ride on */
  LOOK.idle+=dt;if(LOOK.id!==null||document.pointerLockElement)LOOK.idle=Math.min(LOOK.idle,0.6);
  var on=Math.abs(state.speed)>0.6;
  if(on&&!state.eyes&&!state.mounted&&!state.veh&&input.forward&&LOOK.yaw){var d=LOOK.yaw*Math.min(1,dt*3.2);state.rel+=d;LOOK.yaw-=d;}   /* on foot you walk where you look */
  if(on&&LOOK.idle>1.5){var k=Math.min(1,dt*1.8);LOOK.yaw-=LOOK.yaw*k;if(!state.eyes||state.mounted||state.veh)LOOK.pitch-=LOOK.pitch*k;}
}
function eyesOn(){return (!!state.eyes||!!state.indoor)&&isSunset()&&state.hopT<=0&&!(state.opening>0)&&!state.mission.talk&&!state.mission.rest&&!state.mission.end&&state.mode!=='title'&&state.mode!=='won';}
function eyesCamera(dt,t,gy){
  var hd=Math.atan2(_p2.x,-_p2.z),v=state.veh,up,fwd,pitch,bob=0;
  if(v){up=v.kind==='wing'?1.5:v.kind==='boat'?(LAKE_Y+0.1-gy)+1.12:v.kind==='car'?1.36:1.72;fwd=v.kind==='car'?-0.12:v.kind==='boat'?-0.1:0.02;pitch=v.kind==='wing'?-0.2:-0.06;}
  else if(state.mounted){bob=(horseBody.position.y+0.05)*0.6+SEATED.up*0.5;up=2.98+state.jumpY;fwd=0.10;pitch=-0.07;}
  else{var w=Math.abs(state.speed)>0.3&&state.grounded;bob=w?(ME.J.pelvis.position.y-HERO.LEN.hipY)*0.7:0;up=1.68+state.jumpY;fwd=0.12;pitch=0;}
  if(v&&v.kind==='car')pitch+=Math.atan2(cityY(v.x+Math.sin(v.h)*1.25,v.y+Math.cos(v.h)*1.25)-cityY(v.x-Math.sin(v.h)*1.25,v.y-Math.cos(v.h)*1.25),2.5)-0.03;var side=v&&v.kind==='car'?0.33:0;
  LOOK.eye=LOOK.eye===null||Math.abs(state.speed)<0.1&&!state.mounted&&!v?hd:angleLerp(LOOK.eye,hd,Math.min(1,dt*(state.mounted||v?9:22)));
  var y=LOOK.eye+LOOK.yaw,p=clamp(pitch+LOOK.pitch,-1.3,1.3),c=Math.cos(p);
  camPos.set(_p.x+Math.sin(hd)*fwd+Math.cos(hd)*side,gy+up+bob,_p.z-Math.cos(hd)*fwd+Math.sin(hd)*side);
  camera.position.copy(camPos);if(state.shake>0){state.shake-=dt;camera.position.y+=rand(-1,1)*state.shake*0.12;}
  camTarget.set(camPos.x+Math.sin(y)*c*12,camPos.y+Math.sin(p)*12,camPos.z-Math.cos(y)*c*12);camera.lookAt(camTarget);
  state.camYaw=-hd;if(!state.mounted)walkerG.visible=false;
  var f=window.innerWidth<window.innerHeight?80:68;if(Math.abs(camera.fov-f)>0.05){camera.fov=f;camera.updateProjectionMatrix();}
  if(camera.near!==0.06){camera.near=0.06;camera.updateProjectionMatrix();}
}
(function(){
  var el=renderer.domElement,touch=false;el.style.touchAction='none';
  el.addEventListener('pointerdown',function(e){if(LOOK.id!==null||state.mode!=='playing'||PHOTO.on)return;touch=e.pointerType!=='mouse';LOOK.id=e.pointerId;LOOK.x=e.clientX;LOOK.y=e.clientY;try{el.setPointerCapture(e.pointerId);}catch(q){}
    if(!touch&&state.eyes&&el.requestPointerLock&&!document.pointerLockElement){try{var r=el.requestPointerLock();if(r&&r.catch)r.catch(function(){});}catch(q){}}});
  el.addEventListener('pointermove',function(e){if(document.pointerLockElement===el){if(state.mode==='playing')lookBy(e.movementX,e.movementY,0.0024);return;}
    if(e.pointerId!==LOOK.id)return;lookBy(e.clientX-LOOK.x,e.clientY-LOOK.y,touch?0.0062:0.0045);LOOK.x=e.clientX;LOOK.y=e.clientY;});
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){el.addEventListener(n,function(e){if(e.pointerId===LOOK.id)LOOK.id=null;});});
  el.addEventListener('contextmenu',function(e){e.preventDefault();});
})();
function freeMouse(){if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock();}

/* ================= THUMB STICK =================
   On a touch screen one thumb steers and rides: up goes, down slows, sideways turns.
   input.steer is how far it leans, so a small lean is a gentle turn. */
function steer(){return input.steer||((input.right?1:0)-(input.left?1:0));}
(function(){
  var el=$('stick'),nub=$('nub'),id=null,cx=0,cy=0,R=52;
  function touch(){document.body.classList.add('touch');}
  if(window.matchMedia&&matchMedia('(pointer:coarse)').matches)touch();
  window.addEventListener('touchstart',touch,{once:true,passive:true});
  function set(x,y){
    var l=Math.hypot(x,y),k=l>R?R/l:1;x*=k;y*=k;nub.style.transform='translate('+x+'px,'+y+'px)';x/=R;y/=R;
    var a=Math.abs(x)<0.16?0:(Math.abs(x)-0.16)/0.84*(x<0?-1:1);
    input.steer=a;input.left=a<0;input.right=a>0;input.forward=y<-0.28||(l>R*0.6&&y<0.3);input.rein=y>0.55;
  }
  function end(e){if(id===null||e&&e.pointerId!==id)return;id=null;nub.style.transform='';input.steer=0;input.left=input.right=input.forward=input.rein=false;el.classList.remove('on');}
  el.addEventListener('pointerdown',function(e){if(id!==null)return;e.preventDefault();initAudio();id=e.pointerId;el.setPointerCapture(id);var b=el.getBoundingClientRect();cx=b.left+b.width/2;cy=b.top+b.height/2;el.classList.add('on');set(e.clientX-cx,e.clientY-cy);});
  el.addEventListener('pointermove',function(e){if(e.pointerId===id)set(e.clientX-cx,e.clientY-cy);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){el.addEventListener(n,end);});
  el.addEventListener('contextmenu',function(e){e.preventDefault();});window.addEventListener('blur',function(){end();});
})();
var keyMap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'rein',KeyS:'rein'};
function skipOpening(){if(state.opening>0&&state.opening<OPENING.sec-0.8&&state.mode==='playing'){state.opening=0.001;return true;}return false;}
window.addEventListener('pointerdown',skipOpening);
window.addEventListener('keydown',function(e){
  if(state.opening>0&&state.mode==='playing'&&!/^Key[FUPM]$|^Escape$/.test(e.code)){e.preventDefault();if(!e.repeat)skipOpening();return;}
  if(e.code==='Escape'&&!$('photoView').classList.contains('hidden')){e.preventDefault();togglePhoto(false);return;}
  if(state.mode==='playing'&&state.mission.talk&&/^(Enter|Space|KeyE)$/.test(e.code)){e.preventDefault();if(!e.repeat)nextLine();return;}
  if(state.mode==='playing'&&state.mission.offer){
    if(e.code==='Enter'&&!e.repeat){e.preventDefault();answerMission(true);return;}
    if(e.code==='Escape'){e.preventDefault();answerMission(false);return;}
  }
  if(!$('sunsetStart').classList.contains('hidden')&&/^Arrow(Left|Right)$|^Key[AD]$/.test(e.code)){e.preventDefault();nextLook(/Left|A$/.test(e.code)?-1:1);return;}
  if(e.code==='Space'){e.preventDefault();initAudio();
    if(!$('sunsetStart').classList.contains('hidden')){startSunsetRide();return;}
    if(state.mode==='playing'){input.jumpHeld=true;doJump();}return;}
  if(e.code==='Enter'){
    if(!$('sunsetStart').classList.contains('hidden')){startSunsetRide();return;}
    if(!$('introOverlay').classList.contains('hidden'))startChapter(state.chapter);
    return;
  }
  if(travelling&&(e.code==='Enter'||e.code==='Space')){e.preventDefault();travelling.skip();return;}
  if(e.code==='KeyI'){if(!e.repeat)togglePhoto();return;}
  if(e.code==='KeyF'){toggleFps();return;}
  if(e.code==='KeyK'&&!e.repeat&&isSunset()){toggleClouds();return;}
  if(e.code==='KeyU'){if(!e.repeat)setMuted(!muted);return;}
  if(e.code==='KeyV'){toggleEyes();return;}
  if(e.code==='KeyN'){initAudio();greet();return;}
  if(e.code==='KeyE'){if(e.repeat)return;initAudio();doE();return;}
  if(e.code==='KeyH'){if(!e.repeat&&canCall()){initAudio();callHorse();}return;}
  if(e.code==='KeyM'){if(state.mode==='map')closeMap();else openMap();return;}
  if(e.code==='KeyP'||e.code==='Escape'){
    if(state.mode==='map')closeMap();else togglePause();return;
  }
  if(e.code==='KeyW'||e.code==='ArrowUp'){
    input.forward=true;initAudio();e.preventDefault();return;
  }
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){
    input.gallopKey=true;initAudio();return;
  }
  var k=keyMap[e.code];
  if(k){input[k]=true;e.preventDefault();}
});
window.addEventListener('keyup',function(e){
  if(e.code==='Space'){input.jumpHeld=false;return;}
  if(e.code==='KeyW'||e.code==='ArrowUp'){input.forward=false;return;}
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){input.gallopKey=false;return;}
  var k=keyMap[e.code];
  if(k)input[k]=false;
});
window.addEventListener('resize',function(){
  camera.aspect=window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth,window.innerHeight);
});

/* ---------- interactive real map (Meta map control, static fallback) ---------- */
function mountRealMap(){
  var places=[],overlays=[];
  [0,1,2].forEach(function(ci){
    var ch=CHAPTERS[ci];
    ch.stops.forEach(function(st){
      places.push({label:st.name,lat:st.lat,lng:st.lng,locality:'Nepal',pin:ch.pin});
    });
    overlays.push({id:'route'+ci,
      data:{type:'Feature',geometry:{type:'LineString',
        coordinates:ch.stops.map(function(st){return [st.lng,st.lat];})},properties:{}},
      layers:[{id:'route'+ci+'-line',type:'line',source:'route'+ci,
        paint:{'line-color':ch.color,'line-width':4,'line-opacity':0.9}}]});
  });
  overlays.push({id:'flightleg',
    data:{type:'Feature',geometry:{type:'LineString',
      coordinates:[[85.35617,27.70066],[86.72883,27.68651]]},properties:{}},
    layers:[{id:'flightleg-line',type:'line',source:'flightleg',
      paint:{'line-color':'#b23a30','line-width':3,'line-dasharray':[2,2],'line-opacity':0.8}}]});
  function unavailable(){
    $('mapEl').classList.add('hidden');
    $('mapFallback').classList.remove('hidden');
  }
  try{
    if(!window.MapHelpers||!window.HatchMaps){unavailable();return;}
    var map=window.MapHelpers.mountMap($('mapEl'),{
      places:places,overlays:overlays,baseStyle:'light',
      marker:function(place){return '<div class="pin '+(place.pin||'')+'"><i>•</i></div>';}
    },unavailable);
    if(map)$('mapFallback').classList.add('hidden');
  }catch(e){unavailable();}
}
if(document.readyState==='complete')setTimeout(mountRealMap,60);
else window.addEventListener('load',function(){setTimeout(mountRealMap,60);});

/* ---------- minimap: the real route shape, north up ---------- */
var mm=$('minimap'),mmCtx=mm.getContext('2d'),mmBase=null;
function buildMinimapBase(){
  if(isCity())return;
  mmBase=document.createElement('canvas');mmBase.width=mm.width;mmBase.height=mm.height;
  var ctx=mmBase.getContext('2d');
  var sm=PATH.samples,minLat=1e9,maxLat=-1e9,minLng=1e9,maxLng=-1e9;
  sm.forEach(function(p){
    minLat=Math.min(minLat,p.lat);maxLat=Math.max(maxLat,p.lat);
    minLng=Math.min(minLng,p.lng);maxLng=Math.max(maxLng,p.lng);
  });
  var pad=isSunset()?44:22,W=mm.width,H=mm.height;
  var sx=(W-pad*2)/Math.max(0.001,maxLng-minLng),sy=(H-pad*2)/Math.max(0.001,maxLat-minLat);
  var sc=Math.min(sx,sy);
  var ox=(W-(maxLng-minLng)*sc)/2,oy=(H-(maxLat-minLat)*sc)/2;
  mmBase._proj=function(lat,lng){return [ox+(lng-minLng)*sc,H-(oy+(lat-minLat)*sc)];};
  ctx.strokeStyle=PATH.ch.color;ctx.lineWidth=5;ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();
  sm.forEach(function(p,i){
    var q=mmBase._proj(p.lat,p.lng);
    if(i===0)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1]);
  });
  ctx.stroke();
  ctx.strokeStyle='rgba(244,239,228,.9)';ctx.lineWidth=2;ctx.stroke();
  if(isSunset()&&state.mission.on){ /* the way to go, in the same gold as the trail */
    ctx.strokeStyle='rgba(255,196,40,.45)';ctx.lineWidth=20;ctx.stroke();ctx.strokeStyle='#ffd23e';ctx.lineWidth=9;ctx.stroke();
    var eq=mmBase._proj(sm[sm.length-1].lat,sm[sm.length-1].lng);
    ctx.fillStyle='#dfe7f5';ctx.beginPath();ctx.moveTo(eq[0]-30,eq[1]+2);ctx.lineTo(eq[0]-8,eq[1]-32);ctx.lineTo(eq[0]+2,eq[1]-18);ctx.lineTo(eq[0]+12,eq[1]-30);ctx.lineTo(eq[0]+32,eq[1]+2);ctx.fill();
    return;
  }
  PATH.stops.forEach(function(v){
    var q=mmBase._proj(v.lat,v.lng);
    ctx.beginPath();ctx.arc(q[0],q[1],5,0,Math.PI*2);
    ctx.fillStyle='#f4c542';ctx.fill();ctx.strokeStyle='#0d1b26';ctx.lineWidth=2;ctx.stroke();
  });
  ctx.fillStyle='rgba(244,239,228,.9)';ctx.font='800 19px system-ui';ctx.textAlign='left';
  ctx.fillText('N ↑',10,24);
}
function drawMinimap(t){
  if(isCity()){drawCityMap();return;}
  if(!mmBase)return;
  mmCtx.clearRect(0,0,mm.width,mm.height);
  mmCtx.drawImage(mmBase,0,0);
  var ll=playerLatLng(),q=mmBase._proj(ll.lat,ll.lng);
  var p=sampleAt(state.s);
  var hx=p.tx*Math.cos(state.rel)+(-p.tz)*Math.sin(state.rel);
  var hz=p.tz*Math.cos(state.rel)+(p.tx)*Math.sin(state.rel);
  var ang=Math.atan2(hz,hx)+Math.PI/2;
  mmCtx.save();mmCtx.translate(q[0],q[1]);mmCtx.rotate(ang);
  mmCtx.beginPath();mmCtx.moveTo(0,-13);mmCtx.lineTo(8,9);mmCtx.lineTo(0,4.5);mmCtx.lineTo(-8,9);mmCtx.closePath();
  mmCtx.fillStyle='#ff8a5c';mmCtx.strokeStyle='#fff';mmCtx.lineWidth=2.5;mmCtx.fill();mmCtx.stroke();
  mmCtx.restore();
}
/* ================= SIMULATION =================
   Moves player records, emits events. No HUD / sound / particles here. */
var _p={},_p2={};
function headingVec(out){
  var p=sampleAt(state.s);
  var c=Math.cos(state.rel),sn=Math.sin(state.rel);
  out.x=p.tx*c+(-p.tz)*sn;
  out.z=p.tz*c+(p.tx)*sn;
  out.tx=p.tx;out.tz=p.tz;
  return out;
}
/* ---------- the first minute: dark, then the sun finds Fishtail, then the reins are yours ---------- */
var OPENING={sec:17,hours:[[0,4.72],[4,5.1],[11,5.62],[17,5.9]]};
function openingSim(dt){ /* simulation: time runs fast until sunrise */
  var t=OPENING.sec-(state.opening-=dt),K=OPENING.hours,i=0;state.speed=0;
  if(state.opening<=0||(t>1.2&&(input.forward||input.left||input.right||input.gallopKey))){state.opening=0;worldClock.hour=Math.max(worldClock.hour,5.5);emitSim('sunrise',{});return;}
  while(i<K.length-2&&K[i+1][0]<=t)i++;
  worldClock.hour=lerp(K[i][1],K[i+1][1],smooth(K[i][0],K[i+1][0],t)*.5+(t-K[i][0])/(K[i+1][0]-K[i][0])*.5);
}
function startOpening(){state.opening=OPENING.sec;worldClock.hour=OPENING.hours[0][1];document.body.classList.add('opening');showBanner(ZONE.title[0],ZONE.title[1]);
  var d=$('dark');d.style.transition='none';d.style.opacity=1;void d.offsetWidth;d.style.transition='opacity 3.5s';d.style.opacity=0;openCam.set=false;}
function endOpening(){state.opening=0;document.body.classList.remove('opening');}
var openCam={set:false,p:new THREE.Vector3(),d:new THREE.Vector3(),e:new THREE.Vector3()};
/* the camera waits high over the horse, looking at Fishtail, and comes down behind the rider as the light arrives */
function openingCamera(gy){
  var t=OPENING.sec-state.opening,k=smooth(3.5,OPENING.sec-1,t),a=-0.036;
  openCam.p.set(_p.x+2.5,gy+9.5-t*.12,_p.z+15);openCam.d.set(Math.sin(a),0.085,-Math.cos(a));
  openCam.e.copy(_look).sub(_desired).normalize();
  camPos.copy(openCam.p).lerp(_desired,k);camPos.y=Math.max(camPos.y,groundH(camPos.x,camPos.z)+1.6);
  openCam.d.lerp(openCam.e,k).normalize();camTarget.copy(camPos).addScaledVector(openCam.d,24);
  camera.position.copy(camPos);camera.lookAt(camTarget);
  var f=lerp(38,62,k);if(Math.abs(camera.fov-f)>.02){camera.fov=f;camera.updateProjectionMatrix();}
}
var FOOT={walk:2.7,run:5.2,sprint:7.6,back:1.6};   /* metres a second */
function updatePlaying(dt,t){
  var cfg=rideCfg(),ch=PATH.ch,plane=state.ride==='plane';
  state.time+=dt;
  lifeSim(dt);
  if(state.opening>0){openingSim(dt);return;}
  if(state.mission.offer){state.speed=0;return;}                 /* the mission card is open */
  missionSim(dt);if(state.mission.offer)return;
  lookFrame(dt);
  if(storySim()||restSim(dt)||endingSim(dt))return;
  if(isTown())wildSim(dt);if(state.mission.rest)return;
  if(state.veh){vehSim(dt);btnGallop.classList.toggle('on',!!(state.gallop||input.gallopKey));return;}
  if(state.hopT>0){state.hopT-=dt;state.speed=0;return;}      /* mid-hop: getting on or off */
  if(state.wantOff&&state.grounded&&state.speed<1.2){dismountHorse();return;}
  var turn=steer();
  var sunsetScene=ch.theme==='sunset';
  var walking=sunsetScene&&!state.mounted;
  var wantFast=!walking&&(state.gallop||input.gallopKey)&&!(input.rein&&!plane)
    &&(!sunsetScene||input.forward);
  if(wantFast&&state.exhausted)wantFast=false;
  var turnRate=plane?0.55:(wantFast?1.05:1.45);
  state.rel+=walking?turn*2.5*dt:turn*turnRate*dt*(sunsetScene?clamp(0.7+state.speed/30,0.7,1):clamp(state.speed/9,0.35,1));
  if(!turn&&!sunsetScene)state.rel=lerp(state.rel,0,dt*(plane?0.25:0.55)); /* sunset: heading stays where the player put it */
  if(sunsetScene){ /* on foot or on the horse you can turn right round */
    if(state.rel>Math.PI)state.rel-=Math.PI*2;else if(state.rel<-Math.PI)state.rel+=Math.PI*2;
  }else state.rel=clamp(state.rel,-1.15,1.15);

  /* on foot: Shift runs, and if you keep running straight on it grows into a sprint, for as long as you have breath */
  var running=walking&&input.forward&&(input.gallopKey||state.gallop);
  state.sprint=running&&!state.exhausted&&state.speed>4&&Math.abs(turn)<0.7?(state.sprint||0)+dt:0;
  if(walking&&state.speed>FOOT.run+0.6){
    state.stamina-=11*(perk('trek')?0.714:1)*dt;
    if(state.stamina<=0){state.stamina=0;state.exhausted=true;state.sprint=0;}
  }else if(wantFast&&state.speed>cfg.speed){
    state.stamina-=(plane?3.2:6.2*(perk('hero')&&state.ride==='horse'?0.77:1))*dt;
    if(state.stamina<=0){
      state.stamina=0;state.exhausted=true;state.gallop=false;
      emitSim('tired',{});
    }
  }else{
    state.stamina+=(input.rein&&!plane?11:4.6)*dt;
    if(state.exhausted&&state.stamina>32){state.exhausted=false;if(!walking)emitSim('rested',{});}
  }
  state.stamina=clamp(state.stamina,0,100);

  var target;
  if(sunsetScene){
    /* the rider decides: no forward input, no movement */
    if(state.wantOff)target=0;
    else if(walking)target=input.forward?(running?state.sprint>1.1?FOOT.sprint:FOOT.run:FOOT.walk):(input.rein?-FOOT.back:0);
    else if(!input.forward)target=0;
    else target=input.rein?cfg.slow:(wantFast?cfg.fast:cfg.speed);
  }else{
    target=input.rein&&!plane?cfg.slow:(wantFast?cfg.fast:cfg.speed);
  }
  if(state.slowTimer>0){target=Math.min(target,5);state.slowTimer-=dt;}
  if(!plane){
    if(ch.city){if(walking||(state.offRoad=nearestStreet(state.dx,state.s-CITY_S0).d>6))target*=walking?1:0.76;}
    else if(Math.abs(state.dx)>(ch.theme==='city'?6:4.6))target*=0.76;
    if(ch.theme!=='city'&&!ch.town&&state.dx>(sunsetScene?-22:-17.5)&&state.dx<-8.5)target*=0.58; /* river */
    var hc=ch.city?Math.cos(state.rel)*4:4,hs=ch.city?Math.sin(state.rel)*4:0;
    var slope=(groundY(state.s+hc,state.dx+hs)-groundY(state.s-hc,state.dx-hs))/8;
    target*=clamp(1-slope*0.5,0.55,1.18);
  }
  /* a person picks up speed at once; a horse gathers itself: quick into a walk and trot, slower into the gallop */
  if(sunsetScene&&state.ride==='horse'){var up=target>state.speed,rate=walking?(up?9:16):up?(state.speed<8?5.2:state.speed<13?4.2:5):(target===0?8.5:6);state.speed+=clamp(target-state.speed,-rate*dt,rate*dt);}
  else state.speed=lerp(state.speed,target,dt*(target>state.speed?0.8:(target===0?3.4:2.1)));
  var s0=state.s,dx0=state.dx;
  state.s+=state.speed*Math.cos(state.rel)*dt;
  state.dx+=state.speed*Math.sin(state.rel)*dt;
  if(ch.city){cityMove(s0,dx0);floorSim(dt);}
  if(state.s<2)state.s=2;
  if(state.s>PATH.L+26)state.s=PATH.L+26;
  var bound=ch.city?1e9:ch.bound;
  if(state.dx>bound){state.dx=bound;if(!walking)state.rel=Math.min(state.rel,-0.08);}
  if(state.dx<-bound){state.dx=-bound;if(!walking)state.rel=Math.max(state.rel,0.08);}
  if(walking){ /* you walk around the horse, not through it */
    var hh=state.horseSpot,hds=state.s-hh.s,hdx=state.dx-hh.dx,ca=Math.cos(hh.rel),sa=Math.sin(hh.rel);
    var al=clamp(hds*ca+hdx*sa,-1.1,1.1),ox=hds-al*ca,oy=hdx-al*sa,od=Math.hypot(ox,oy);
    if(od<0.95&&od>0.001){state.s=hh.s+al*ca+ox/od*0.95;state.dx=hh.dx+al*sa+oy/od*0.95;}
  }

  if(plane){
    var climb=(input.jumpHeld?13:0)-(input.rein?13:0);
    if(state.s>70&&state.s<PATH.L-130&&state.flyH<30&&!input.rein)climb+=7; /* auto climb-out */
    if(state.s>PATH.L-130)climb-=6; /* final approach */
    state.flyV=lerp(state.flyV,climb,dt*2.2);
    state.flyH=clamp(state.flyH+state.flyV*dt,0,58);
    if(state.s>90&&state.s<PATH.L-90&&state.flyH<7){
      state.flyH=7;emitSim('tooLow',{});
    }
  }else{
    if(state.jumpY<1.1){
      for(var li=0,ls=colliderLists();li<ls.length;li++)for(var i=0;i<ls[li].length;i++){
        var c=ls[li][i],ds=state.s-c.s,ddx=state.dx-c.dx;
        if(Math.abs(ds)>9||c.r<0.1)continue;            /* a tiny one is letting you through */
        var rr=c.r+0.65,d2=ds*ds+ddx*ddx;
        if(d2<rr*rr&&d2>0.0001){
          var d=Math.sqrt(d2);
          state.s=c.s+ds/d*rr;state.dx=c.dx+ddx/d*rr;
          var into=isCity()?Math.max(0,-(Math.sin(state.rel)*ddx+Math.cos(state.rel)*ds)/d):1;state.speed*=1-0.14*into*into;   /* a brush past costs little, a straight bump stops you */
        }
      }
    }
    if(!state.grounded){
      state.jumpV-=23*dt;
      state.jumpY+=state.jumpV*dt;
      if(state.jumpY<=0){
        state.jumpY=0;state.grounded=true;state.jumpV=0;
        emitSim('land',{s:state.s,dx:state.dx});
      }
    }
    if(ch.theme!=='city'&&!ch.town&&state.dx>-17.5&&state.dx<-8.5&&state.grounded&&rng()<0.5){
      posAt(state.s,state.dx,_p);
      spawnParticles(_p.x,footY()+0.4,_p.z,3,0x9fd4ea,1.3,2.2,0.5,8);
    }
  }
  if(state.invuln>0)state.invuln-=dt;
  if(state.momoT>0&&state.mounted){state.momoT-=dt;state.stamina=100;state.exhausted=false;}
  if(sunsetScene&&!ch.town&&!state.momoHint&&state.s>PATH.stops[2].s-42){state.momoHint=true;emitSim('momoAhead',{});}

  var avatarY=plane?baseY(state.s)+state.flyH:footY()+state.jumpY;
  collectibles.forEach(function(c){
    if(c.taken||Math.abs(c.s-state.s)>6)return;
    var ds=c.s-state.s,ddx=c.dx-state.dx;
    if(ds*ds+ddx*ddx<5.2&&Math.abs(c.y-avatarY)<(plane?17:3.4)){
      c.taken=true;c.mesh.visible=false;
      if(c.type==='flag'){
        state.flags++;
        emitSim('collect',{kind:'flag',count:state.flags,x:c.mesh.position.x,y:c.y,z:c.mesh.position.z});
      }else{
        state.stamina=clamp(state.stamina+38,0,100);
        if(state.stamina>32)state.exhausted=false;
        emitSim('collect',{kind:'tea',x:c.mesh.position.x,y:c.y,z:c.mesh.position.z});
      }
    }
  });
  if(!plane)obstacles.forEach(function(o){
    if(o.hit||state.invuln>0||Math.abs(o.s-state.s)>6)return;
    var ds=o.s-state.s,ddx=o.dx-state.dx,rr=o.r+0.62;
    if(ds*ds+ddx*ddx<rr*rr){
      var clearH=(o.type==='log'||o.type==='barrier')?0.72:((o.type==='rock'||o.type==='crate')?1.05:1.75);
      if(state.jumpY<clearH)stumble(o);
      else if(o.type!=='yak'&&o.type!=='cart'){o.hit=true;emitSim('cleanJump',{});}
    }
  });
  var next=PATH.stops[state.checkpoint+1];
  if(next&&!ch.town&&state.s>=next.s-4)reachCheckpoint(state.checkpoint+1);
  btnGallop.classList.toggle('on',wantFast);
  if(ch.city&&!cityFree(state.dx,state.s-CITY_S0,0.2)){state.s=s0;state.dx=dx0;}   /* never pushed into a wall by a tree or a person */
}

/* Presentation layer: turns sim events into sound, particles, HUD. */
function handleSimEvents(){
  while(simEvents.length){
    var e=simEvents.shift(),p;
    if(e.type==='collect'&&e.kind==='flag'){
      flagCount.textContent=e.count;
      sfxCollect(e.count);
      showToast('Prayer flags gathered · '+e.count);
      FLAG_COLORS.forEach(function(fc){spawnParticles(e.x,e.y,e.z,5,fc,1.8,2.6,0.9,4);});
    }else if(e.type==='collect'&&e.kind==='tea'){
      sfxTea();
      showToast(state.ride==='horse'?'Butter tea! Stamina restored':'Chiya stop! Fuel restored');
      spawnParticles(e.x,e.y,e.z,18,0xf4c542,1.6,3,1,3.5);
    }else if(e.type==='checkpoint'){
      var v=PATH.stops[e.idx];
      showBanner(v.name,v.sub);
      showToast('Stamina restored · next: '+PATH.stops[e.idx+1].name);
      sfxBell();
      p=posAt(v.s,0,{});
      FLAG_COLORS.forEach(function(fc){
        spawnParticles(p.x,groundY(v.s,0)+3.4,p.z,14,fc,3.2,4.5,1.3,5);
      });
      updateBeacon();
    }else if(e.type==='win'){
      showEnding(null);
      winGame();
    }else if(e.type==='stumble'){
      updateHearts();
      state.shake=0.55;
      btnGallop.classList.remove('on');
      sfxHit();
      vignette.style.boxShadow='inset 0 0 130px rgba(200,40,25,.75)';
      setTimeout(function(){vignette.style.boxShadow='inset 0 0 120px rgba(180,30,20,0)';},260);
      p=posAt(e.s,e.dx,{});
      spawnParticles(p.x,groundY(e.s,e.dx)+0.6,p.z,16,0xb59a72,2.4,3,0.8,7);
      var names={yak:'A yak blocks the trail!',rock:'You clipped a boulder!',log:'You stumbled on a log!',
        cart:'A tempo cart blocks the road!',crate:'You hit a crate!',barrier:'Road barrier!'};
      if(e.hearts<=0){
        state.mode='rest';
        setTimeout(function(){$('restOverlay').classList.remove('hidden');},650);
      }else showToast((names[e.obsType]||'Stumble!')+' Jump or steer around.');
    }else if(e.type==='jump'){
      sfxJump();
      p=posAt(e.s,e.dx,{});
      spawnParticles(p.x,groundY(e.s,e.dx)+0.3,p.z,9,0xcbb98a,1.6,1.6,0.6,5);
    }else if(e.type==='land'){
      thump(0.3);
      p=posAt(e.s,e.dx,{});
      spawnParticles(p.x,groundY(e.s,e.dx)+0.25,p.z,11,0xcbb98a,1.8,1.4,0.6,5);
    }else if(e.type==='mount'){
      showToast(isTown()||state.mission.on?'':'On horseback. Ride to the Red Kettle');
      sfxNeigh();
      p=posAt(e.s,e.dx,{});
      spawnParticles(p.x,groundY(e.s,e.dx)+0.4,p.z,12,0xcbb98a,1.7,2,0.7,4);
    }else if(e.type==='momoAhead'){
      showToast('Red Kettle on the left. Stop, get off and walk to the terrace.');
    }else if(e.type==='sunrise'){endOpening();showToast('Go wherever you like. Tap the small map for directions');
    }else if(e.type==='tired'){btnGallop.classList.remove('on');showToast(state.ride==='horse'?'Your horse is out of breath. Go slowly for a moment.':'Fuel low. Slow down for a moment.');
    }else if(e.type==='rested')showToast(state.ride==='horse'?'Your horse is ready to gallop again':'Full speed again');
    else if(e.type==='tooLow')showToast('Too low! Climb!');
    else if(e.type==='edge'){if(!state.edgeT||performance.now()>state.edgeT){state.edgeT=performance.now()+6000;showToast('The map ends here for now');}
    }else if(e.type==='arrive'){showBanner(e.name,'You are here');sfxBell();
    }else if(e.type==='offer'){showOffer();
    }else if(e.type==='talk'){if(state.mission.talk)showTalk();
    }else if(e.type==='ending'){showEnding(e.phase);
    }else if(e.type==='wild'){showGoal();if(e.mode==='look'){growl(0.8);sfxNeigh();}else if(e.mode==='chase'){growl(1.5);thump(0.4);state.shake=0.4;}else if(e.mode==='leave'){showToast(WILD.a.brave?'It was only showing off. Well done!':WILD.a.t==='bear'?'The bear walks away. Well done!':'The snow leopard slips away. Well done!');tone(659,0.3,'triangle',0.08);tone(880,0.5,'triangle',0.07,null,0.14);}
    }else if(e.type==='caught'){showGoal();growl(1.2);
    }else if(e.type==='rest'){var rs=state.mission.rest;$('nightNp').textContent=rs&&rs.saved?'गोठालोले तपाईंलाई होमस्टे पुर्‍याए।':'खेल सेभ भयो';$('nightEn').textContent=rs&&rs.saved?'You are safe. A shepherd carried you to the homestay.':'Your game is saved. Sleep well.';hideTalk();document.body.classList.add('talking','chat');
    }else if(e.type==='asleep'){$('minimap').classList.remove('intro');sfxBell();updateHearts();
    }else if(e.type==='morning'){document.body.classList.remove('talking','chat');missionLook(false);setMountUI();showBanner('शुभ बिहानी','Good morning · '+SAVE.rec.place);
    }else if(e.type==='give'){sfxBell();
    }else if(e.type==='talkEnd'){hideTalk();if(!e.due)missionLook(false);if(e.due){storyGoal();missionLook(true);saveGame('Lakeside');tone(659,0.3,'triangle',0.09);tone(880,0.5,'triangle',0.08,null,0.14);if(e.step===2)showToast('Press I to look at the photo');}
    }else if(e.type==='missionOn'){hideOffer();storyGoal();missionLook(true);sfxNeigh();tone(523,0.3,'triangle',0.1);tone(659,0.3,'triangle',0.1,null,0.14);tone(784,0.6,'triangle',0.1,null,0.28);
    }else if(e.type==='missionLater'){hideOffer();missionLook(false);
    }else if(e.type==='leaveTown'){simEvents.length=0;nextStretch();return;
    }else if(e.type==='dismount'){
      showToast('Your horse will wait here');thump(0.25);
    }else if(e.type==='note'){showToast(e.text);
    }else if(e.type==='horseCame'){sfxNeigh();showToast('Your horse heard you');
    }else if(e.type==='takeoff'){showBanner('Sarangkot','सराङकोट · the lake is 600 m below you');sfxBell();
    }else if(e.type==='flyTip'){showToast(e.text);
    }else if(e.type==='landed'){thump(e.hard?0.5:0.25);if(e.hard)state.shake=0.35;if(e.how==='water'){if(snd)playBuf(snd.splash,0.6,0.8);showToast('Splash! A boat brought you to the shore');}else if(e.how==='put')showToast('The wing waits on the grass');
      else if(e.how==='field'){showBanner('Perfect landing','right on the landing field');tone(659,0.3,'triangle',0.09);tone(880,0.5,'triangle',0.08,null,0.14);}else showToast(e.hard?'A bumpy landing! Brake just above the grass next time':'Soft landing. Press H to call your horse');
    }else if(e.type==='take'){showToast(e.kind==='wing'?'Hold forward and run down the hill':e.kind==='boat'?'Hold forward to row. Tal Barahi is the island with the temple':e.kind==='car'?'Forward to drive, Shift to go faster':'Hold on! Shift to go faster');if(e.kind==='boat'){if(snd)playBuf(snd.splash,0.25,0.8);}else{tone(70,0.5,'sawtooth',0.08,110);}
    }else if(e.type==='leave'){showToast(e.kind==='boat'?'The boat waits here for you':'It stays where you leave it');thump(0.25);
    }else if(e.type==='oar'){if(snd)playBuf(snd.splash,0.2+Math.random()*0.08,0.9+Math.random()*0.25,Math.random()*0.3-0.15);var ox=state.dx,oz=-state.s;[-1,1].forEach(function(k){spawnParticles(ox+Math.cos(state.rel)*k*2.2,LAKE_Y+0.1,oz+Math.sin(state.rel)*k*2.2,3,0xdff0f8,0.7,1.3,0.45,5);});
    }else if(e.type==='pothole'){thump(0.25+e.hard*0.35);JOLT.t=0;JOLT.k=e.hard;state.shake=Math.max(state.shake,0.12+e.hard*0.16);
    }else if(e.type==='scrape'){thump(0.3);
    }else if(e.type==='barahi'){showBanner('Tal Barahi','ताल बाराही · the temple on the lake');if(snd)playBuf(snd.temple,0.5,1,0,0.4);
    }else if(e.type==='room'){showToast(e.np+' · '+e.en);
    }else if(e.type==='voice'){hearVoice(e,0.55);
    }else if(e.type==='say'){hearVoice(e,1);var ln=LIFE.say&&LIFE.say.line,bb=$('bubble');if(ln){bb.firstElementChild.textContent=ln[0];bb.lastElementChild.textContent=ln[1];}
    }else if(e.type==='hi'){tone(523.25,0.3,'sine',0.07);tone(659.25,0.4,'sine',0.06,null,0.1);
    }else if(e.type==='honk'){var hk=hearFrom(e.x,e.y,120);if(snd)playBuf(snd.horn,0.16+hk.near*0.3,e.big?0.62:1+Math.random()*0.15,hk.pan);
    }else if(e.type==='namaste'){
      showToast('नमस्ते 🙏 Namaste! Greeted '+e.n+' of '+e.of);tone(523,0.35,'sine',0.1);tone(659,0.5,'sine',0.08,null,0.12);
    }else if(e.type==='momo'){
      showBanner('मोमो','Hot momo with achar. Your horse can gallop for 20 seconds without tiring.');
      sfxTea();
      p=posAt(e.s,e.dx-1.2,{});
      spawnParticles(p.x,groundY(e.s,e.dx)+2.2,p.z,22,0xfff1dc,0.5,1.5,2,-0.4);
    }else if(e.type==='cleanJump'){
      showToast('Clean jump!');tone(784,0.3,'sine',0.1,1046);
    }
  }
}

var hudTimer=0;
function updateHUD(dt){
  staminaFill.style.transform='scaleX('+(state.stamina/100)+')';
  staminaFill.className=state.stamina<28?'low':'';
  staminaFill.id='staminaFill';$('staminaWrap').classList.toggle('rest',isTown()&&state.stamina>94);
  hudTimer-=dt;
  if(hudTimer>0)return;
  hudTimer=0.12;
  var ea=eAction(),nv=nearVillager(),slow=state.speed<4;
  var lbl={off:slow&&(isCity()?state.time>5:state.s>14)?'Get off (E)':'',momo:'Eat momos (E)',talk:'Talk 💬 (E)',match:'Hold up the photo 🖼️ (E)',on:'Ride (E)',take:ea==='take'&&nearVeh()?VEH[nearVeh().kind].take:'',leave:ea==='leave'?(state.veh.kind==='boat'?(landing()?VEH.boat.leave:''):slow?VEH[state.veh.kind].leave:''):''}[ea]||(!ea&&canCall()?'Call your horse (H)':'');
  if(lbl)$('mountBtn').textContent=document.body.classList.contains('touch')?lbl.replace(' (E)',''):lbl;
  $('mountBtn').classList.toggle('hidden',!lbl);
  $('momoBtn').textContent='Namaste 🙏 (N)';$('momoBtn').classList.toggle('hidden',!nv);$('momoBtn').style.marginBottom=lbl?'64px':'';
  $('viewBtn').style.display=isSunset()?'':'none';
  altVal.textContent=fmtNum(altAt(state.s)+(state.ride==='plane'?state.flyH*9:0));
  placeVal.textContent=isCity()?cityPlace():PATH.stops[state.checkpoint].name;
  timerVal.textContent=isSunset()?clockText():fmtTime(state.time);
  progressFill.style.width=(clamp(state.s/PATH.L,0,1)*100)+'%';
  var dots=progressWrap.querySelectorAll('.cpDot');
  dots.forEach(function(d,i){d.classList.toggle('done',i<=state.checkpoint);});
  var next=PATH.stops[state.checkpoint+1];
  if(next){
    var fracLeft=clamp((next.s-state.s)/PATH.L,0,1);
    var km=fracLeft*PATH.realKm;
    objDist.textContent=PATH.ch.theme==='sunset'
      ?(next.s-state.s>1?Math.round(next.s-state.s)+' m of road':'almost there')
      :(km>=1?km.toFixed(1)+' km':Math.round(km*1000)+' m')
      +' on the real map · follow the golden beacon';
  }
  drawMinimap(performance.now()/1000);
}

/* ================= RENDERING / PRESENTATION =================
   Reads player records each frame and draws. Never moves the simulation. */
function animateAvatar(dt,t){
  var speedF=clamp(state.speed/24,0,1);
  if(state.ride==='horse'){
    var hsp=state.mounted?Math.max(0,state.speed):0,graze=(state.mode==='title'||!state.mounted)?Math.max(0,Math.sin(t*0.45))*0.5:0; /* the horse waits where you left it */
    SEATED=horseMove(horseRig(),GAIT,hsp,state.mounted&&!state.grounded,dt,t,graze);
    if(hsp>0.5&&state.grounded&&state.mode==='playing'){
      var beat=hoofCount(GAIT);
      if(beat>state.lastHoof||beat<state.lastHoof-8){
        state.lastHoof=beat;hoofFall(beat,isSunset()&&!isAlpine()&&(isCity()?!state.offRoad:Math.abs(state.dx)<4.8),speedF);
        if(hsp>15&&beat%2===0){
          posAt(state.s,state.dx,_p);
          spawnParticles(_p.x+rand(-0.5,0.5),footY()+0.25,_p.z+rand(-0.5,0.5),3,0xcbb98a,0.9,1.1,0.55,2.5);
        }
      }
    }
  }else if(state.ride==='car'){
    carWheels.forEach(function(w){w.rotation.x-=state.speed*dt/0.42;});
    carG.position.y=Math.sin(t*22)*0.012*speedF;
  }else if(state.ride==='bike'||state.ride==='vr'){
    bikeWheels.forEach(function(w){w.rotation.x-=state.speed*dt/0.5;});
    bikeRider.position.y=1.16+Math.abs(Math.sin(t*17))*0.02*speedF;
  }else if(state.ride==='plane'){
    if(planeG.userData.propeller)planeG.userData.propeller.rotation.z+=dt*(14+state.speed*1.4);
  }
}
function placeAvatar(dt,t,snap){
  var standing=PATH.ch.theme==='sunset'&&state.ride==='horse'&&!state.mounted;
  var hopping=isSunset()&&state.hopT>0&&state.mode==='playing';
  walkerG.visible=standing||hopping;
  if(hopping){ /* an arc between the ground beside the horse and the saddle */
    var g0=state.mounted?state.hopFrom:state,h0=state.horseSpot,k=clamp(state.hopT/HOP,0,1);
    if(state.mounted)k=1-k;                                /* k: 0 on the ground, 1 in the saddle */
    var a0=posAt(g0.s,g0.dx,{}),b0=posAt(h0.s,h0.dx,{});
    var ya=groundY(g0.s,g0.dx),yb=groundY(h0.s,h0.dx)+1.05;
    walkerG.position.set(lerp(a0.x,b0.x,k),lerp(ya,yb,k)+Math.sin(k*Math.PI)*0.55,lerp(a0.z,b0.z,k));
    headingVec(_p2);walkerG.rotation.y=Math.atan2(-_p2.x,-_p2.z);
  }
  if(standing){
    /* person at the player record; horse waiting at horseSpot */
    if(!hopping){
      posAt(state.s,state.dx,_p);headingVec(_p2);
      walkerG.position.set(_p.x,footY()+state.jumpY,_p.z);
      var face=Math.atan2(-_p2.x,-_p2.z);if(state.mode==='title'){PICK.turn=angleLerp(PICK.turn,PICK.want,Math.min(1,dt*6));PICK.face=face+Math.PI+PICK.turn;walkerG.rotation.y=PICK.face;}
      else{if(PICK.face!==null){PICK.face=angleLerp(PICK.face,face,Math.min(1,dt*7));if(Math.abs(Math.sin((PICK.face-face)/2))<0.02||Math.abs(state.speed)>1)PICK.face=null;}walkerG.rotation.y=PICK.face===null?face:PICK.face;}
    }
    var hs2=state.horseSpot;
    posAt(hs2.s,hs2.dx,_p);
    var hp=sampleAt(hs2.s);
    avatar.position.set(_p.x,groundY(hs2.s,hs2.dx),_p.z);
    avatar.rotation.order='YXZ';
    avatar.rotation.y=Math.atan2(-hp.tx,-hp.tz)-hs2.rel;
    avatar.rotation.x=0;avatar.rotation.z=0;
    avatar.visible=true;
    return avatar.rotation.y;
  }
  posAt(state.s,state.dx,_p);
  headingVec(_p2);
  var plane=state.ride==='plane';
  var gy=plane?baseY(state.s)+state.flyH:footY()+state.jumpY;
  avatar.position.set(_p.x,gy,_p.z);
  var yaw=Math.atan2(-_p2.x,-_p2.z);
  avatar.rotation.order='YXZ';
  avatar.rotation.y=yaw;
  if(plane){
    avatar.rotation.x=lerp(avatar.rotation.x,clamp(-state.flyV*0.022,-0.3,0.3),snap?1:dt*4);
    avatar.rotation.z=lerp(avatar.rotation.z,-state.rel*0.85,snap?1:dt*4);
  }else{
    var kc=isCity()?Math.cos(state.rel)*3:3,ks=isCity()?Math.sin(state.rel)*3:0;
    var slope=Math.atan2(groundY(state.s+kc,state.dx+ks)-groundY(state.s-kc,state.dx-ks),6);
    avatar.rotation.x=clamp(slope,-0.4,0.45)+(state.grounded?0:clamp(state.jumpV*0.016,-0.22,0.2));
    var lean=(state.ride==='bike'||state.ride==='vr')?0.5:(state.ride==='car'?0.08:0.16);
    avatar.rotation.z=lerp(avatar.rotation.z,-(isCity()?steer()*0.5:state.rel)*lean*clamp(state.speed/14,0,1.2),snap?1:dt*6);
  }
  avatar.visible=!(state.invuln>0&&Math.floor(t*10)%2===0);
  return yaw;
}

var camPos=new THREE.Vector3(0,8,18),camTarget=new THREE.Vector3();
var _desired=new THREE.Vector3(),_look=new THREE.Vector3();
var CAM={set:false,x:0,y:0,z:0,ease:0,v:new THREE.Vector3(),w:new THREE.Vector3()};
function spring(p,to,v,time,dt){ /* a spring that never overshoots; the same at any frame rate */
  var o=2/time,x=o*dt,e=1/(1+x+0.48*x*x+0.235*x*x*x);['x','y','z'].forEach(function(k){var c=p[k]-to[k],q=(v[k]+o*c)*dt;v[k]=(v[k]-o*q)*e;p[k]=to[k]+(c+q)*e;});
}
function updateCamera(dt,t){
  if(PHOTO.on){photoFrame(dt);placeSun(camera.position.y);return;}
  if(!eyesOn()&&camera.near!==0.1){camera.near=0.1;camera.updateProjectionMatrix();}
  posAt(state.s,state.dx,_p);
  headingVec(_p2);
  var plane=state.ride==='plane';
  var gy=plane?baseY(state.s)+state.flyH:footY();
  if(state.mode==='title'){
    titleCam(gy);camPos.lerp(_desired,Math.min(1,dt*5));camTarget.lerp(_look,Math.min(1,dt*5));
  }else if(state.mode==='won'&&state.mission.done&&isAlpine()){placeSun(gy);return;   /* keep looking at the flag */
  }else if(state.mode==='won'){
    var ang=t*0.35;
    _desired.set(_p.x+Math.sin(ang)*12,gy+5,_p.z+Math.cos(ang)*12);
    _look.set(_p.x,gy+(isAlpine()?5:2.2),_p.z);if(isAlpine())_desired.y=gy+3.4;
    camPos.lerp(_desired,dt*1.8);if(isCity())camPos.y=Math.max(camPos.y,groundH(camPos.x,camPos.z)+1.3);
  }else if(eyesOn()){eyesCamera(dt,t,gy);placeSun(gy);return;
  }else if(state.ride==='vr'){
    /* first-person handlebar view */
    camPos.set(_p.x+_p2.x*0.15,gy+2.55+state.jumpY,_p.z+_p2.z*0.15);
    _look.set(_p.x+_p2.x*14,gy+1.9+state.jumpY,_p.z+_p2.z*14);
    camTarget.copy(_look);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    if(Math.abs(camera.fov-74)>0.1){camera.fov=lerp(camera.fov,74,dt*3);camera.updateProjectionMatrix();}
    placeSun(gy);
    return;
  }else{
    var yaw=Math.atan2(-_p2.x,-_p2.z);
    state.camYaw=angleLerp(state.camYaw,yaw,dt*2.6);
    var vy=state.camYaw-LOOK.yaw,bx=Math.sin(vy),bz=Math.cos(vy);
    var sunsetCam=PATH.ch.theme==='sunset';
    var foot=sunsetCam&&!state.mounted&&!state.veh,fast=clamp(state.speed/24,0,1),dist=plane?24:sunsetCam?foot?lerp(5.0,6.2,clamp((state.speed-3)/4.6,0,1)):lerp(8.2,10.4,fast):13.5+fast*3;
    if(window.innerWidth<window.innerHeight&&sunsetCam)dist*=1.12;
    _desired.set(_p.x+bx*dist,gy+(plane?8:sunsetCam?foot?(isAlpine()?2.1:2.45):(isAlpine()?3.1:3.7):6.3),_p.z+bz*dist);
    if(LOOK.pitch)_desired.y-=LOOK.pitch*dist*0.75;
    if(!plane){
      var cg=groundH(_desired.x,_desired.z)+(foot?1.1:1.7)-Math.max(0,LOOK.pitch)*0.8;
      if(_desired.y<cg)_desired.y=cg;
    }
    if(state.fly){_desired.x+=bx*11*state.fly.k;_desired.z+=bz*11*state.fly.k;_desired.y+=3.6*state.fly.k;}
    if(isCity()&&!(state.fly&&state.fly.on))cityCamera(_desired,gy);
    var ahead=(foot?9:12)*(1-0.5*Math.min(1,Math.abs(LOOK.yaw)));
    _look.set(_p.x-Math.sin(vy)*ahead,gy+(isAlpine()?foot?3.6:4.8:foot?1.55:2.0)+LOOK.pitch*9,_p.z-Math.cos(vy)*ahead);
    /* the camera is on a spring: it is carried along with you, and only the rest swings in softly behind */
    var mx=_p.x-CAM.x,my=gy-CAM.y,mz=_p.z-CAM.z,far=!CAM.set||mx*mx+mz*mz>36;CAM.x=_p.x;CAM.y=gy;CAM.z=_p.z;CAM.set=true;if(far){mx=my=mz=0;CAM.v.set(0,0,0);CAM.w.set(0,0,0);}
    if(CAM.snap){CAM.snap=false;camPos.copy(_desired);camTarget.copy(_look);}   /* arriving somewhere: straight to its place, never through a wall */
    var carry=0.90;camPos.x+=mx*carry;camPos.z+=mz*carry;camPos.y+=my*0.6;camTarget.x+=mx;camTarget.z+=mz;camTarget.y+=my*0.6;
    var stiff=LOOK.idle<0.8?0.07:CAM.ease>0?0.55:0.20;CAM.ease=Math.max(0,CAM.ease-dt);
    spring(camPos,_desired,CAM.v,stiff,dt);spring(camTarget,_look,CAM.w,stiff*0.8,dt);
    if(isCity()){if(!(state.fly&&state.fly.on))cityCamera(camPos,gy);camPos.y=Math.max(camPos.y,groundH(camPos.x,camPos.z)+0.9);}
  }
  if(state.opening>0&&state.mode==='playing'){openingCamera(gy);placeSun(gy);return;}
  if(state.mission.talk&&state.mode==='playing'&&talkCamera(gy)){placeSun(gy);return;}
  if(isTown())showRest();
  if(isTown()&&state.mode==='playing'&&(restCamera()||endingCamera(dt))){placeSun(gy);return;}
  if(talkCam&&state.mode!=='won'){talkCam=0;camPos.copy(_desired);camTarget.copy(_look);camera.fov=62;camera.updateProjectionMatrix();}
  camera.position.copy(camPos);
  if(state.shake>0){
    state.shake-=dt;
    camera.position.x+=rand(-1,1)*state.shake*0.35;
    camera.position.y+=rand(-1,1)*state.shake*0.3;
  }
  if(state.mode!=='playing'||state.ride==='plane')camTarget.lerp(_look,Math.min(1,dt*(LOOK.idle<0.8?14:5)));
  camera.lookAt(camTarget);
  var targetFov=state.mode==='title'?CAM.fov||50:state.mode!=='playing'?62:!state.mounted&&!state.veh&&isSunset()?lerp(60,68,smooth(5.4,7.4,state.speed)):lerp(62,73,smooth(12,23,state.speed));
  if(Math.abs(camera.fov-targetFov)>0.05){
    camera.fov=lerp(camera.fov,targetFov,dt*3);
    camera.updateProjectionMatrix();
  }
  placeSun(gy);
  var prog=clamp(state.s/PATH.L,0,1);
  if(PATH.ch.theme==='sunset'){scene.fog.near=SKY.near;scene.fog.far=SKY.far;}
  else{scene.fog.near=lerp(95,58,prog);scene.fog.far=lerp(420,320,prog);}
  /* snowfall high up */
  var alt=altAt(state.s);
  snowMat.opacity=isAlpine()?0.25+0.6*smooth(3780,4080,alt):smooth(3600,4600,alt)*0.45;
  if(snowMat.opacity>0.01){
    snow.position.set(_p.x,gy,_p.z);
    var arr=snowGeo.attributes.position.array;
    for(var i=0;i<SNOW;i++){
      arr[i*3+1]-=dt*(2.6+(i%5)*0.5);
      if(arr[i*3+1]<0)arr[i*3+1]=42;
    }
    snowGeo.attributes.position.needsUpdate=true;
  }
}
function updateAmbient(dt,t){
  var ps=state.s;
  uTime.value=t;if(isTown())updateCity(dt,t);lifeDraw(dt,t);parkDraw(dt,t);flyingDraw(dt,t);wildDraw(dt,t);turfDraw();skyMat.uniforms.uT.value=t;
  soundFrame(dt,t);
  flutterFlags.forEach(function(f){
    if(!f.local&&Math.abs(f.s-ps)>300)return;
    f.m.rotation.y=Math.sin(t*3.4+f.phase)*0.55;
    if(!f.local)f.m.position.y=f.baseY+Math.sin(t*3+f.phase)*0.045;
  });
  prayerWheels.forEach(function(w){w.rotation.y+=dt*1.6;});
  villagers.forEach(function(v){
    var vd=isCity()?Math.hypot(v.s-ps,v.dx-state.dx):Math.abs(v.s-ps);v.g.visible=vd<(isTown()?115:170);
    if(vd>120)return;
    var near=Math.abs(v.s-ps)<30&&Math.abs(v.dx-state.dx)<26;
    if(v.armL){ /* sunset villagers: watch you pass, and join hands when greeted */
      v.namaste=Math.max(0,v.namaste-dt);
      var joined=v.namaste>0,kk=Math.min(1,dt*8);
      if(v.kid){ /* kids wave with both arms as you go by */
        var wv=Math.abs(v.s-ps)<34; var wz=wv?2.5+Math.sin(t*8+v.phase)*0.45:0.15;
        v.armR.rotation.z=lerp(v.armR.rotation.z,-wz,kk);v.armL.rotation.z=lerp(v.armL.rotation.z,wz,kk);
        v.g.position.y=v.y+(wv?Math.abs(Math.sin(t*6+v.phase))*0.12:0);
        posAt(state.s,state.dx,_p);v.g.rotation.y=Math.atan2(_p.x-v.x,_p.z-v.z);return;
      }
      v.armR.rotation.x=lerp(v.armR.rotation.x,joined?-1.9:Math.sin(t*1.3+v.phase)*0.06,kk);
      v.armL.rotation.x=lerp(v.armL.rotation.x,joined?-1.9:-Math.sin(t*1.3+v.phase)*0.06,kk);
      v.armR.rotation.z=lerp(v.armR.rotation.z,joined?0.52:-0.1,kk);
      v.armL.rotation.z=lerp(v.armL.rotation.z,joined?-0.52:0.1,kk);
      v.g.rotation.x=lerp(v.g.rotation.x,joined&&v.namaste<2.2?0.16:0,kk);
      if(near&&(!v.walk||joined)){posAt(state.s,state.dx,_p);v.g.rotation.y=angleLerp(v.g.rotation.y,Math.atan2(_p.x-v.x,_p.z-v.z),Math.min(1,dt*4));}
      return;
    }
    if(near&&state.mode==='playing'){
      v.armR.rotation.z=-2.5+Math.sin(t*7+v.phase)*0.55;
      posAt(state.s,state.dx,_p);
      v.g.rotation.y=Math.atan2(_p.x-v.x,_p.z-v.z);
    }else{
      v.armR.rotation.z=lerp(v.armR.rotation.z,-0.25+Math.sin(t*1.4+v.phase)*0.1,dt*4);
    }
    v.g.position.y=v.y+Math.abs(Math.sin(t*2+v.phase))*0.03;
  });
  wanderingYaks.forEach(function(y){
    y.g.visible=Math.abs(y.s-ps)<220;
    if(Math.abs(y.s-ps)>220)return;
    y.g.userData.head.rotation.x=0.55+Math.sin(t*0.5+y.phase)*0.4;
    y.g.userData.tail.rotation.z=Math.sin(t*2.6+y.phase)*0.5;
  });
  obstacles.forEach(function(o){
    if(o.type==='yak'&&Math.abs(o.s-ps)<220){
      o.mesh.userData.head.rotation.y=Math.sin(t*0.8+o.phase)*0.4;
      o.mesh.userData.tail.rotation.z=Math.sin(t*3+o.phase)*0.55;
    }
  });
  clouds.forEach(function(c){
    c.position.x+=dt*1.1;
    if(Math.abs(c.userData.s-ps)>700)c.visible=false;else c.visible=true;
  });
  collectibles.forEach(function(c){
    if(c.taken)return;
    c.mesh.visible=Math.abs(c.s-ps)<150;
    if(!c.mesh.visible)return;
    c.mesh.rotation.y+=dt*1.7;
    c.mesh.position.y=c.y+Math.sin(t*2.4+c.phase)*0.16;
    var ring=c.mesh.userData.ring;
    if(ring){var sc=1+Math.sin(t*3.4+c.phase)*0.14;ring.scale.set(sc,sc,1);}
  });
  if(beacon){
    beacon.material.opacity=0.12+Math.sin(t*2.6)*0.05;
    beaconRing.rotation.z+=dt*0.7;
    var bs=1+Math.sin(t*2.6)*0.08;beaconRing.scale.set(bs,bs,1);
  }
  mistSprites.forEach(function(m){
    m.sp.position.x=m.baseX+Math.sin(t*0.07+m.phase)*7;
  });
  if(smokeSrc&&Math.abs(smokeSrc.s-ps)<280&&rng()<0.4){
    spawnParticles(smokeSrc.x,smokeSrc.y,smokeSrc.z,2,0xe8dcc8,0.22,1.7,2.8,-0.55);
  }
  if(riverMat){
    if(PATH.ch.theme==='sunset')riverMat.color.setHSL(0.065,0.62,0.5+Math.sin(t*1.8)*0.04);
    else riverMat.color.setHSL(0.54,0.55,0.42+Math.sin(t*1.8)*0.035);
  }
}

/* ---------- adaptive quality: never laggy ---------- */
/* Watches the real frame rate all through the ride and steps down only as
   far as this device needs: sharpness first, shadows last. */
var quality={frames:0,t0:0,level:0,last:0,done:false};
var QLEVELS=[null,1,0.8,0.8];
function autoQuality(){
  if(quality.done||state.mode!=='playing'||document.hidden){quality.t0=0;return;}
  var now=performance.now();
  if(!quality.t0){quality.t0=now+700;quality.frames=0;return;}
  if(now<quality.t0)return;
  quality.frames++;
  var span=(now-quality.t0)/1000;
  if(span<2)return;
  var fps=quality.frames/span;quality.t0=0;
  if(fps>=46)return;
  if(quality.level>0&&fps<quality.last*1.06&&fps>28){quality.done=true;return;} /* the screen itself is the limit */
  quality.last=fps;quality.level++;
  if(quality.level>=QLEVELS.length){quality.done=true;return;}
  PR=Math.min(PR,QLEVELS[quality.level]);renderer.setPixelRatio(PR);
  if(quality.level===2)PLAIN.value=1;
  if(quality.level===3)sun.castShadow=false;
}

/* ---------- the soft clouds (js/clouds.js): when they show, and in how much detail ----------
   They are the first thing to go: simple when the game first runs slowly, gone when it still does.
   SOFT.hand is your own choice (K, or the button on the pause card): true, false, or null for by itself. */
var SOFT={hand:null,hour:-9,zone:null,phone:matchMedia('(pointer:coarse)').matches};
try{if(localStorage.getItem('jumride-clouds')==='off')SOFT.hand=false;}catch(e){}
CLOUDS.init(THREE,renderer,scene,{cloud0:DAY.cloud0,cloud1:DAY.cloud1,fog:DAY.fog,glow:AIR.glow,sun:AIR.sun.value});
function softTier(){if(!isSunset()||SOFT.hand===false)return 0;var t=SOFT.phone?1:2;return SOFT.hand?t:Math.max(0,Math.min(t,2-quality.level));}
/* fewer clouds in the morning, more after noon, as it really is there; js/clouds.js keeps the great peaks in sight */
function softEnv(){
  var h=worldClock.hour,t=softTier(),z=PATH&&PATH.ch,far=Math.abs(h-SOFT.hour),jump=z!==SOFT.zone||Math.min(far,24-far)>0.12;SOFT.hour=h;SOFT.zone=z;
  return {on:t>0,tier:t,jump:jump,sun:SUN_LIGHT,cover:0.38+0.06*smooth(9,14,h)*(1-smooth(17,20,h)),low:2.5,high:4.7,peaks:rangeMesh&&rangeTex?rangeTex.peaks:null,hills:rangeMesh&&rangeTex?rangeTex.hills:null};
}
function cloudFrame(dt){CLOUDS.frame(softEnv(),dt);skyMat.uniforms.soft.value=CLOUDS.dome.visible?CLOUDS.dome.material.uniforms.show.value:0;}
function toggleClouds(){
  SOFT.hand=softTier()===0;try{localStorage.setItem('jumride-clouds',SOFT.hand?'on':'off');}catch(e){}
  showToast(SOFT.hand?'Soft clouds on':'Soft clouds off');cloudLabel();
}
function cloudLabel(){$('cloudBtn').textContent='Soft clouds: '+(softTier()?'on':'off');}
$('cloudBtn').addEventListener('click',toggleClouds);

/* ---------- FPS counter: the real frame rate on this device ---------- */
var fpsEl=$('fps'),fpsFrames=0,fpsLast=performance.now(),fpsShown=true;
function toggleFps(){
  fpsShown=!fpsShown;
  fpsEl.style.display=fpsShown?'':'none';
}
fpsEl.addEventListener('click',toggleFps);
function updateFps(){
  fpsFrames++;
  var now=performance.now(),span=now-fpsLast;
  if(span>=500){
    var fps=Math.round(fpsFrames*1000/span);
    fpsEl.textContent=fps+' fps · '+(1000/Math.max(1,fps)).toFixed(1)+' ms';
    fpsFrames=0;fpsLast=now;
  }
}

/* ---------- main loop ---------- */
var clock=new THREE.Clock(),elapsed=0,cullTimer=0;
function frame(){
  requestAnimationFrame(frame);
  try{
    var dt=Math.min(clock.getDelta(),0.05);
    elapsed+=dt;
    var t=elapsed;
    if(state.mode==='playing'){updatePlaying(dt,t);handleSimEvents();updateHUD(dt);}
    else if(state.mode==='won'||state.mode==='rest'){
      state.speed=lerp(state.speed,0,dt*1.6);
      state.s+=state.speed*Math.cos(state.rel)*dt;
      if(state.mode==='won'&&!state.mission.done&&rng()<0.06){
        posAt(state.s,state.dx,_p);
        spawnParticles(_p.x+rand(-4,4),footY()+rand(3,6),_p.z+rand(-4,4),
          8,FLAG_COLORS[Math.floor(rng()*5)],2,2.4,1.4,4);
      }
    }else state.speed=lerp(state.speed,0,dt*3);
    if(state.mode!=='playing'||state.mission.talk)freeMouse();
    dayFrame(dt);
    missionFrame(dt);
    animateAvatar(dt,t);
    placeAvatar(dt,t,false);
    updateAmbient(dt,t);
    netFrame(dt,t);
    updateParticles(dt);
    heroFrame(dt,t);updateCamera(dt,t);
    runTileJobs(3);
    autoQuality(dt);
    cullTimer-=dt;
    if(cullTimer<=0){cullTimer=0.3;cullChunks(state.s);}
    cloudFrame(dt);renderer.render(scene,camera);
    updateFps();
  }catch(err){
    showErr(err&&err.message?err.message:String(err));
  }
}
/* init: ONE scene up front — the Pokhara road at sunset.
   The other rides and chapters stay parked behind the menu. */
/* Everything is made ready behind the cover, one part at a time, so the bar can move and nothing is left to load
   when you take your first step: the world, the land around you, the voices, and every material drawn once. */
function boot(){
  if(/\ball\b/.test(location.hash))document.body.classList.add('all');   /* add #all to the address to see the old rides again */
  ROUTE_DATA=MAPS.route;state.chapter=5;
  var jobs=[
    function(){worldClock.hour=START_HOUR;buildWorld(5);setAvatar();resetRun();COVER.step('world');},
    function(){TOWN.mats();},
    function(){settleTiles(TILE.detail,TILE.ground);COVER.step('near');},
    function(next){var t=setTimeout(go,2500);function go(){if(!t)return;clearTimeout(t);t=0;COVER.step('people');next();}loadMap('voices',go,true);return true;},
    function(){refreshMenu();pickLook(LOOKS.pick,LOOKS.tint,true);placeAvatar(0.016,0,true);for(var i=0;i<30;i++)heroFrame(0.05,0);snapTitleCamera();cullChunks(state.s);renderer.compile(scene,camera);COVER.step('light',0.5);},
    function(){CLOUDS.fill(softEnv());cloudFrame(0);},
    function(){ /* look once all the way round: pictures and shapes go to the graphics card now, not in the middle of a ride */
      var q=camera.quaternion.clone(),i;if(!window.SKIP_WARM)for(i=1;i<4;i++){camera.rotateOnWorldAxis(new THREE.Vector3(0,1,0),Math.PI/2);renderer.render(scene,camera);}camera.quaternion.copy(q);camera.updateMatrixWorld();renderer.render(scene,camera);COVER.step('light');},
    function(){var l=$('loading');l.classList.add('off');setTimeout(function(){l.classList.add('gone');},1000);
  frame();
  setTimeout(function(){loadMaps(['nayapul','chhomrong','sanctuary'],function(){});},4000);} /* ready before you ride out of town */
  ],n=0;
  (function next(){if(n>=jobs.length)return;var f=jobs[n++];try{if(f(soon)!==true)soon();}catch(e){showErr(e&&e.message?e.message:String(e));}
    function soon(){requestAnimationFrame(function(){setTimeout(next,0);});}})();   /* let the bar be drawn between the parts */
}
COVER.step('game');
var bootFiles=0;['route','peaks','pokhara/base'].forEach(function(q){loadMap(q,function(){COVER.step('land',++bootFiles/3);if(bootFiles===3)nearFiles();});});
function nearFiles(){
  useZone(CHAPTERS[5]);
  var l=filesNear(firstSpot()[0],firstSpot()[1],1000),n=0;if(!l.length)boot();
  l.forEach(function(q){loadMap(q,function(){COVER.step('streets',++n/l.length);if(n===l.length)boot();});});
}
})();
