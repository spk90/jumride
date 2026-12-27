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
  c.lerp(_cg.setHex(0x7c7468),smooth(0.42,0.6,1-up)*0.75);
  c.lerp(_cg.setHex(0x6f6a70),smooth(3700,4500,alt+(n-0.5)*500));
  c.lerp(_cg.setHex(0xf3f3fa),smooth(4400,5200,alt+(n-0.5)*700)*smooth(0.34,0.58,up+smooth(5200,7000,alt)*0.14));
  return c;
}
function fieldMaterial(){ /* hillside fields are cut into steps: the steps are drawn, not built */
  var m=new THREE.MeshLambertMaterial({vertexColors:true,map:grainTex});
  m.onBeforeCompile=function(s){
    s.vertexShader='attribute float terr;varying float vT;varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position;vT=terr;');
    s.fragmentShader='varying float vT;varying vec3 vWP;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'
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
    world.add(g);
  });
}
function buildRivers(){
  var o=newGeo();CITY.riverPts=[];
  CITY_DATA.rv.forEach(function(r){
    var w=r[0]+(r[0]>5?3:1.5),p=[],i,b0=o.P.length/3,l=0;for(i=1;i<r.length;i+=3)p.push([r[i],r[i+1],r[i+2]]);
    p.forEach(function(q,i){var a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],tx=b[0]-a[0],ty=b[1]-a[1],m=Math.hypot(tx,ty)||1;if(i)l+=Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]);
      [-1,1].forEach(function(s,c){o.P.push(q[0]+ty/m*s*w/2,q[2]+0.12,-(q[1]-tx/m*s*w/2+CITY_S0));o.N.push(0,1,0);o.U.push(c*w/7.5,l/9);});
      if(i<p.length-1){var e=b0+i*2;o.I.push(e,e+1,e+2,e+1,e+3,e+2);}if(r[0]>5)CITY.riverPts.push([q[0],q[1],r[0]]);});
  });
  world.add(new THREE.Mesh(geoOf(o),riverMaterial()));
}
function riverNear(){var d=1e9;(CITY.riverPts||[]).forEach(function(p){d=Math.min(d,Math.hypot(p[0]-state.dx,p[1]-state.s+CITY_S0)-p[2]/2);});return d;}
function buildValley(){
  var C=CITY,D=CITY_DATA,i,q,d,hi=ZONE.high;kids=[];walkers=[];C.taken=[];signQuads=[];
  buildHouses();buildRivers();buildBridges();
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
  plant(broadleafGeo(),br,1.05,2.1,hi?[0xe8f4e0,0xd2e4c4,0xc4dcc0]:[0xffffff,0xf4ecc0,0xd8ecc0],true,0.15,125);
  plant(bananaGeo(),ban,0.9,1.4,[0xffffff,0xf0f8d8],true,0.1,140);
  for(i=0;i<9000&&gr.length<2600;i++){q=mainAt(rand(0,C.mainL),0);tx=q.dx+rand(-34,34);ty=q.s-CITY_S0+rand(-34,34);k=kindAt(tx,ty);if(k===6||!cityFree(tx,ty,0.5))continue;ns=nearestStreet(tx,ty);if(ns.d<(ns.g[2]||1.3)+1.1)continue;
    if(i%14===0){rocks.push([ty+CITY_S0,tx]);colliders.push({s:ty+CITY_S0,dx:tx,r:0.7});}else gr.push([ty+CITY_S0,tx]);}
  plant(bladesGeo(9,0.5,0.7,0x4d6b2a,0xa9bc5c),gr,0.7,1.4,[0xffffff,0xf4e8b0],false,0,60);
  plant(rockGeo(),rocks,0.4,1,[0xffffff,0xe0dcd4],true,0.1,130);
  valleyWoods(br.concat(ban));
  buildLamps(C.houses.filter(function(b,i){return i%2===0;}).map(function(b){return [b.p[0][0]+0.3,b.p[0][1]+0.3,2.6];}));
  buildCityMap();
}
function valleyWoods(near){ /* the hills across the valley, covered in simple crowns */
  var D=CITY_DATA,C=CITY,spots=[],i,r=mulberry32(21),geo=new THREE.IcosahedronGeometry(1,0),d=new THREE.Object3D(),c=new THREE.Color(),x1=D.x0+D.g*(D.nx-1),y1=D.y0+D.g*(D.ny-1),tr={};
  D.t.forEach(function(v,i){if(i%2===0)tr[Math.floor(v/80)+','+Math.floor(D.t[i+1]/80)]=1;});
  for(i=0;i<60000&&spots.length<4500;i++){var x=D.x0-700+r()*(x1-D.x0+1400),y=D.y0-700+r()*(y1-D.y0+1400),inn=x>D.x0&&x<x1&&y>D.y0&&y<y1,k=inn?kindAt(x,y):C.mk[Math.round((y-D.my0)/D.mg)*D.mnx+Math.round((x-D.mx0)/D.mg)];
    if(k!==5&&!(k===4&&r()<0.05))continue;if(inn&&(tr[Math.floor(x/16)+','+Math.floor(y/16)]||nearestStreet(x,y).d<24||insideHouse(x,y)))continue;spots.push([x,y,inn?3+r()*2.4:5+r()*5]);}
  var im=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({flatShading:true}),spots.length);
  spots.forEach(function(q,i){d.position.set(q[0],cityY(q[0],q[1])+q[2]*0.45,-(q[1]+CITY_S0));d.rotation.y=i;d.scale.set(q[2],q[2]*0.9,q[2]);d.updateMatrix();im.setMatrixAt(i,d.matrix);im.setColorAt(i,c.setHex([0x46653a,0x587a42,0x3a5834][i%3]));});
  im.frustumCulled=false;world.add(im);farCrowns(geo,near);
}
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
function travelTo(a,b,title,build){ /* a, b: [lat,lng]; build() makes the next stretch while the card covers the screen */
  var i0=routeNear(a[0],a[1]),i1=Math.max(routeNear(b[0],b[1]),i0+1),el=$('travel'),cv=$('travelMap');
  state.mode='moving';$('travelTitle').textContent=title;el.classList.add('on');drawTravel(cv,i0,i1,0);
  setTimeout(function(){
    build();state.mode='moving';
    var T=clamp(3+(ROUTE_DATA.km[i1]-ROUTE_DATA.km[i0])*0.05,3.2,5.5)*1000,t0=performance.now();
    travelling={skip:function(){t0=-1e9;}};
    (function step(){var u=clamp((performance.now()-t0)/T,0,1);drawTravel(cv,i0,i1,u*u*(3-2*u));
      if(u<1)requestAnimationFrame(step);else{travelling=null;setTimeout(function(){el.classList.remove('on');state.mode='playing';},t0<0?0:500);}})();
  },520);
}
function nextStretch(){ /* the mission, stretch by stretch */
  var i=STRETCHES.findIndex(function(q){return q.ch===state.chapter;}),A=STRETCHES[i],B=STRETCHES[i+1],mo=state.mounted;
  if(!B){winGame();return;}
  travelTo(A.out,B.in,B.name,function(){if(B.hour!==undefined)setHour(B.hour);startScene(B.ch,{mission:true,mounted:mo});});
}
var STRETCHES=[
  {ch:5,in:[28.2076,83.9574],out:[28.2209,83.9573],name:'Pokhara'},
  {ch:7,in:[28.2985,83.7679],out:[28.3173,83.7829],name:'Nayapul to Birethanti',hour:9.2},
  {ch:8,in:[28.4016,83.8243],out:[28.4257,83.8195],name:'Jhinu bridge to Chhomrong',hour:15.6},
  {ch:6,in:[28.5247,83.9036],out:[28.5306,83.8780],name:'Machhapuchhre Base Camp',hour:DAWN}];
/* names for lodges and shops on the trail, all made up */
var TRAIL_SIGNS=[['नदी किनार लज','River Bend Lodge','#17508a','#ffffff'],['चिया पसल','Tea shop','#2f6b3c','#fff3c9'],['दाल भात','Rice and lentils','#a32a22','#ffe08a'],['Two Peaks Lodge','Rooms · Hot shower','#f0e2c4','#7a2a1a'],
  ['किराना पसल','General store','#e0b23a','#4a2208'],['Blue Roof Lodge','Hot lemon · Pancakes','#0f5c60','#e9fff8'],['Porter Gear','Sticks · Hats · Socks','#c5531c','#fff6e6'],['Grandma’s Kitchen','आमाको भान्सा','#8a1f3d','#ffeef0']];
function signSet(){return isValley()?TRAIL_SIGNS:SIGNS;}
