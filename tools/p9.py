import json,base64
W='/home/user/work/'
t=open(W+'v7.html',encoding='utf8').read()
js=open(W+'build9/valley.js',encoding='utf8').read()
rd=lambda f:open(W+'n1/'+f).read()
def R(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:120]);t=t.replace(a,b)
rel='data:image/jpeg;base64,'+base64.b64encode(open(W+'n1/relief.jpg','rb').read()).decode()
R("var RANGE_DATA=","var NAYAPUL_DATA="+rd('nayapul.json')+";\nvar CHHOMRONG_DATA="+rd('chhomrong.json')+";\nvar ROUTE_DATA="+rd('route.json')+";\nvar RELIEF_URL='"+rel+"';\nvar RANGE_DATA=")
# chapters
R("   {name:'Annapurna Base Camp',lat:28.5306,lng:83.8780,alt:4130,sub:'4,130 m'}]}\n];","""   {name:'Annapurna Base Camp',lat:28.5306,lng:83.8780,alt:4130,sub:'4,130 m'}]},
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
];""")
R("chapters:[0,1,2,4,5,6]}","chapters:[0,1,2,4,5,6,7,8]}")
# zones
R("['Annapurna Base Camp',0,0]]}\n};","""['Annapurna Base Camp',0,0]]},
  nayapul:{data:NAYAPUL_DATA,S0:1400,lat:28.3093,lng:83.7747,base:NAYAPUL_DATA.base,start:[-503,-758,0.1],road0:[-503,-758],exit:[800,880],title:['Nayapul','1,010 m · the trek starts here'],
    signs:[[14,'Nayapul','the trek starts'],[-24,'Ghandruk','up the valley']],
    places:[['Nayapul',-520,-900],['Modi river',-300,-420],['Birethanti',60,150],['Modi valley',700,800]]},
  chhomrong:{data:CHHOMRONG_DATA,S0:2080,lat:28.4150,lng:83.8195,base:CHHOMRONG_DATA.base,start:[340,-1270,0.2],road0:[340,-1270],exit:[0,1180],high:true,title:['The hanging bridge','1,600 m · Chhomrong is up the hill'],
    signs:[[14,'Jhinu bridge','one at a time'],[-24,'Chhomrong','2,170 m']],
    places:[['New Bridge',350,-1400],['Jhinu bridge',350,-890],['Jhinu Danda',430,-580],['Chhomrong',-60,300],['Lower Chhomrong',0,1100]]}
};""")
R("ZONES[ch.alpine?'sanctuary':'lakeside']","ZONES[ch.zone||(ch.alpine?'sanctuary':'lakeside')]")
R("/* ================= FREE ROAM, THEN THE ABC MISSION","TOKENVALLEY/* ================= FREE ROAM, THEN THE ABC MISSION")
t=t.replace("TOKENVALLEY",js+"\n")
# heights: three rings, and bridges
R("  if(x>=D.x0&&y>=D.y0&&x<=D.x0+D.g*(D.nx-1)&&y<=D.y0+D.g*(D.ny-1))return gridY(","  if(D.br){var b=bridgeAt(x,y);if(b)return b.y;}\n  if(x>=D.x0&&y>=D.y0&&x<=D.x0+D.g*(D.nx-1)&&y<=D.y0+D.g*(D.ny-1))return gridY(")
R("  return gridY(C.ch,D.cnx,D.cny,D.cx0,D.cy0,D.cg,D.cq||10,x,y);","  if(D.mh&&x>=D.mx0&&y>=D.my0&&x<=D.mx0+D.mg*(D.mnx-1)&&y<=D.my0+D.mg*(D.mny-1))return gridY(C.mh,D.mnx,D.mny,D.mx0,D.my0,D.mg,D.mq,x,y);\n  return gridY(C.ch,D.cnx,D.cny,D.cx0,D.cy0,D.cg,D.cq||10,x,y);")
R("ck:D.ck?b64Array(Uint8Array,D.ck):null,","ck:D.ck?b64Array(Uint8Array,D.ck):null,mh:D.mh?b64Array(Int16Array,D.mh):null,mk:D.mk?b64Array(Uint8Array,D.mk):null,")
R("return e[2]===0||D.alpine;","return e[2]===0||D.alpine||D.valley;")
R("if(CITY_DATA.alpine)alpineColor(x,y,v.y,a[k]/q,c);else cityGroundColor(kinds[k],x,y,c);if(g>20&&!CITY_DATA.alpine){","if(TR)TR.push(kinds[k]===4?1:kinds[k]===5?-1:0);if(CITY_DATA.alpine)alpineColor(x,y,v.y,a[k]/q,c);else if(CITY_DATA.valley)valleyColor(kinds[k],x,y,v.y,a[k]/q,c);else cityGroundColor(kinds[k],x,y,c);if(g>20&&!CITY_DATA.alpine&&!CITY_DATA.valley){")
R("v=new THREE.Vector3(),wet=true;","v=new THREE.Vector3(),wet=true,TR=CITY_DATA.valley?[]:null,rel=CITY_DATA.alpine||CITY_DATA.valley;")
R("U.push(x/6,(CITY_DATA.alpine?y+a[k]/q:y)/6);","U.push(x/6,(rel?y+a[k]/q:y)/6);")
R("if(!CITY_DATA.alpine&&P[e*3+1]<-1","if(!rel&&P[e*3+1]<-1")
R("geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setIndex(I);\n    var m=","geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(TR)geo.setAttribute('terr',new THREE.Float32BufferAttribute(TR,1));geo.setIndex(I);\n    var m=")
R("  gridTiles(C.h,C.k,D.nx,D.ny,D.x0,D.y0,D.g,D.q||50,D.alpine?50:34,null,m);\n","""  if(D.valley)m=fieldMaterial();
  gridTiles(C.h,C.k,D.nx,D.ny,D.x0,D.y0,D.g,D.q||50,D.alpine?50:34,null,m);
  if(D.mh){var mx=D.mx0+D.mg*(D.mnx-1),my=D.my0+D.mg*(D.mny-1);
    gridTiles(C.mh,C.mk,D.mnx,D.mny,D.mx0,D.my0,D.mg,D.mq,40,function(x,y){return x>=D.x0&&x<x1&&y>=D.y0&&y<y1;},m);
    gridTiles(C.ch,C.ck,D.cnx,D.cny,D.cx0,D.cy0,D.cg,D.cq,60,function(x,y){return x>=D.mx0&&x<mx&&y>=D.my0&&y<my;},peakMaterial());return;}
""")
# walking rules
R("return cityY(x,y)>0.3&&!insideHouse","return dryAt(x,y)&&!insideHouse")
R("  if(cityY(x,y)<0.3){ /* the shore */\n    if(cityY(x,oy)>=0.3)y=oy;else if(cityY(ox,y)>=0.3)x=ox;","""  if(CITY_DATA.br&&(i=bridgeAt(ox,oy))&&i.t*i.L>1&&(1-i.t)*i.L>1){ /* rails on a bridge */
    var bb=i.b,bl=i.L,ux=(bb[2]-bb[0])/bl,uy=(bb[3]-bb[1])/bl,of=(x-bb[0])*uy-(y-bb[1])*ux,mxo=bb[4]/2-0.45;if(Math.abs(of)>mxo){var cf=clamp(of,-mxo,mxo)-of;x+=uy*cf;y-=ux*cf;hit=hit||0.3;}}
  if(!dryAt(x,y)){ /* the shore */
    if(dryAt(x,oy))y=oy;else if(dryAt(ox,y))x=ox;""")
R("  if(isAlpine()&&state.speed>0.2){ /* too steep to climb */\n    var up=cityY(x+Math.sin(state.rel)*2,y+Math.cos(state.rel)*2)-cityY(x,y);if(up>1.7){","  if((isAlpine()||isValley())&&state.speed>0.2){ /* too steep to climb */\n    var up=cityY(x+Math.sin(state.rel)*2,y+Math.cos(state.rel)*2)-cityY(x,y);if(Math.abs(up)>1.7&&(up>0||isValley()&&up<-2.6)&&!(isValley()&&nearestStreet(x,y).d<3.4)){")
# building, light, water
R("  if(isAlpine()){buildSanctuary();return;}","  if(isAlpine()){buildSanctuary();return;}\n  if(isValley()){buildValley();return;}")
R("SKY.near=ch.alpine?500:ch.town?140:95;SKY.far=ch.alpine?26000:ch.town?5200:400;","SKY.near=ch.alpine?500:ch.valley?160:ch.town?140:95;SKY.far=ch.alpine?26000:ch.valley?30000:ch.town?5200:400;")
R("camera.far=ch.alpine?17000:ch.town?8200:1500;camera.updateProjectionMatrix();sky.scale.setScalar(ch.alpine?19:ch.town?9.2:1);","camera.far=ch.alpine?17000:ch.valley?38000:ch.town?8200:1500;camera.updateProjectionMatrix();sky.scale.setScalar(ch.alpine?19:ch.valley?42:ch.town?9.2:1);")
R("if(!ch.alpine)buildRange();return;}","if(!ch.alpine&&!ch.valley)buildRange();return;}")
i=t.index("  var m=new THREE.ShaderMaterial({uniforms:{uT:uTime,noise:{value:cloudNoise}",t.index("function buildSunsetRiver(){"));j=t.index("  world.add(new THREE.Mesh(g,m));",i)
body=t[i:j];t=t[:i]+"  world.add(new THREE.Mesh(g,riverMaterial()));"+t[j+len("  world.add(new THREE.Mesh(g,m));"):]
R("function buildSunsetRiver(){","function riverMaterial(){\n"+body.replace("  var m=new","  return new",1)+"}\nfunction buildSunsetRiver(){")
# village roofs with two slopes
R("    /* flat roof */\n    var pts=p.map(","""    if(isValley()&&n===4){ /* village roofs have two slopes, slate or painted tin */
      rc.setHex([0x6f7680,0x5f86b0,0x7c8590,0x4a7fb4,0x8c5a44,0x66707a][Math.floor(r()*6)]).multiplyScalar(0.85+r()*0.25);
      var l0=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),l1=Math.hypot(p[2][0]-p[1][0],p[2][1]-p[1][1]),s0=l0>=l1?0:1,A=[0,1,2,3].map(function(z){return p[(s0+z)%4];}),sp=Math.min(l0,l1),rise=Math.min(2.6,sp*0.3),ln=Math.max(l0,l1);
      var ul=[(A[1][0]-A[0][0])/ln,(A[1][1]-A[0][1])/ln],us=[(A[2][0]-A[1][0])/sp,(A[2][1]-A[1][1])/sp],ov=0.55;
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
    var pts=p.map(""")
R("  var G=partGeo([[geo,0x55783a","  farCrowns(geo,near);\n}\nfunction farCrowns(geo,near){\n  var C=CITY,d=new THREE.Object3D();\n  var G=partGeo([[geo,0x55783a")
R("  all.frustumCulled=false;world.add(all);C.far=all;","  all.frustumCulled=false;world.add(all);C.far=all;",1)
R("var p=resample(smoothLine(r.p,r.k<2?2:1),5),T=360","var vl=isValley(),p=resample(smoothLine(r.p,r.k<2?2:1),vl?2:5),T=360")
R(":[-r.w/2,0,r.w/2];",":vl?[-r.w/2,-r.w/6,r.w/6,r.w/2]:[-r.w/2,0,r.w/2];")
R("(r.k===1?0.07:0.045),r.k===0","(vl?0.1:r.k===1?0.07:0.045),r.k===0")
R("  SIGNS.forEach(function(g,i){var X=(i%2)*512","  signSet().forEach(function(g,i){var X=(i%2)*512")
R("var i=q.i%SIGNS.length,u0","var i=q.i%signSet().length,u0")
# small map
R("  if(!D.alpine){x.fillStyle='#8fb56a';","  if(D.valley){var kc={3:'#e3d8c0',4:'#d9dba6',5:'#a9c48c',0:'#dde2b8',6:'#7fb4d6'};for(var vj=0;vj<D.ny;vj++)for(var vi=0;vi<D.nx;vi++){x.fillStyle=kc[CITY.k[vj*D.nx+vi]]||'#e3d8c0';x.fillRect(X(D.x0+(vi-0.5)*D.g),Y(D.y0+(vj+0.5)*D.g),D.g*MS+1,D.g*MS+1);}}\n  if(!D.alpine&&!D.valley){x.fillStyle='#8fb56a';")
R("x.lineWidth=D.alpine?3:[4.5,2.4,1.4,1][k];if(D.alpine)","x.lineWidth=D.alpine?3:[4.5,2.4,1.4,1][k];if(D.valley&&k===3)x.lineWidth=2.2;if(D.alpine||D.valley&&k===3)")
R("x.fillStyle=intro||isAlpine()?","x.fillStyle=intro||isAlpine()||isValley()?");R("if(intro&&!isAlpine()){","if(intro&&!isAlpine()&&!isValley()){")
R("var q,i;for(i=0;i<14;i++){q=mainAt(d,off);if(cityFree(","var q,i,vl=isValley();for(i=0;i<(vl?70:14);i++){q=mainAt(d%Math.max(1,CITY.mainL),off);if((!vl||nearestStreet(q.dx,q.s-CITY_S0).d>(r||1.5)+1.5)&&cityFree(")
# sound
R("town=isTown()&&!isAlpine(),high=isAlpine()","town=isTown()&&!isAlpine()&&!isValley(),high=isAlpine(),valley=isValley()")
R("clamp(0.17-state.dx*0.006,0.05,0.3):0)","clamp(0.17-state.dx*0.006,0.05,0.3):valley?clamp(0.5-riverNear()/420,0.02,0.5):0)")
R("    else if(high){snd.nextBell=2.5+","    else if(high||valley){snd.nextBell=(valley?5:2.5)+")
R("near:high?0.45:0.6,pan:","near:high?0.45:valley?0.35:0.6,pan:")
# the mission runs through the real stretches
R("    }else if(e.type==='leaveTown'&&isAlpine()){winGame();\n    }else if(e.type==='leaveTown'){simEvents.length=0;var mo=state.mounted;fadeTo(function(){startScene(4,{mission:true,mounted:mo});});return;","    }else if(e.type==='leaveTown'){simEvents.length=0;nextStretch();return;")
R("      if(state.chapter===4&&state.mission.on){simEvents.length=0;var mw=state.mounted;fadeTo(function(){setHour(DAWN);startScene(6,{mission:true,mounted:mw});});return;}\n","")
R("if(isAlpine())resetHorse();","if(isTown())resetHorse();")
R("posAt(state.s,state.dx,_p);\n  camPos.set(","posAt(state.s,state.dx,_p);\n  camPos.set(",1)
R('<div id="mapLayer" class="behind">','''<div id="travel"><canvas id="travelMap"></canvas><div id="travelTop"><b id="travelTitle"></b><span id="travelAlt"></span><small id="travelKm"></small></div><div id="travelCredit">© OpenStreetMap contributors</div></div>
<div id="mapLayer" class="behind">''')
R("  .iconBtn{pointer-events:auto;","  #travel{position:fixed;inset:0;z-index:60;opacity:0;pointer-events:none;transition:opacity .45s;background:#5f7f58}#travel.on{opacity:1;pointer-events:auto}#travelMap{position:absolute;inset:0;width:100%;height:100%}\n  #travelTop{position:absolute;top:calc(20px + env(safe-area-inset-top,0px));left:0;right:0;text-align:center;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.7);font-weight:800}#travelTop b{display:block;font-size:clamp(20px,4vw,34px);padding:0 16px}#travelAlt{font-size:clamp(18px,3vw,26px);color:#ffd98a}#travelTop small{display:block;font-size:14px;opacity:.9}#travelCredit{position:absolute;right:10px;bottom:8px;color:#fff;font-size:11px;font-weight:700;text-shadow:0 1px 4px #000}\n  .iconBtn{pointer-events:auto;")
R("$('pauseBtn').addEventListener('click',togglePause);","$('pauseBtn').addEventListener('click',togglePause);\n$('travel').addEventListener('click',function(){if(travelling)travelling.skip();});")
R("  if(e.code==='KeyF'){toggleFps();return;}","  if(travelling&&(e.code==='Enter'||e.code==='Space')){e.preventDefault();travelling.skip();return;}\n  if(e.code==='KeyF'){toggleFps();return;}")
# the map's own line follows the real way too
r=json.loads(rd('route.json'))['p'];px=lambda lo,la:(round(359+(lo-83.957)*51.2,1),round(252-(la-28.21)*109.4,1))
import math
pts=[px(83.7+r[i]/1e5,28.17+r[i+1]/1e5) for i in range(0,len(r),3)];o=[pts[0]]
for p in pts:
    if math.dist(p,o[-1])>1:o.append(p)
R('<polyline points="359,252 349,217" fill="none" stroke="#2e6da8" stroke-width="5" stroke-linecap="round"/>','<polyline points="'+' '.join('%s,%s'%p for p in o)+'" fill="none" stroke="#2e6da8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>')
open('/home/user/src/game.html','w',encoding='utf8').write(t);print(len(t),o[-1])
