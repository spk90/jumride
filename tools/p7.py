t=open('/home/user/work/v5.html',encoding='utf8').read()
rd=lambda p:open(p,encoding='utf8').read()
def R(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:110]);t=t.replace(a,b)
# ---- sky: colours come from DAY
i=t.index("var skyMat=new THREE.ShaderMaterial(");j=t.index("var sky=new THREE.Mesh(",i)
t=t[:i]+"""var skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:rawCol(0x3d7fb8)},mid:{value:rawCol(0x9fcbe4)},bot:{value:rawCol(0xf2ddba)},
    eve:{value:0},sun:{value:new THREE.Vector3(0,0,-1)},cloud:{value:null},uT:{value:0}},
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform vec3 top;uniform vec3 mid;uniform vec3 bot;uniform float eve;uniform vec3 sun;uniform sampler2D cloud;uniform float uT;varying vec3 vP;'
   +'uniform vec3 fog;uniform vec3 lo0;uniform vec3 lo1;uniform vec3 md0;uniform vec3 md1;uniform vec3 dtop;uniform vec3 glow;uniform vec3 cloud0;uniform vec3 cloud1;uniform float stars;uniform vec3 moon;'
   +'void main(){vec3 d=normalize(vP);float h=d.y;vec3 c=h>0.10?mix(mid,top,smoothstep(0.10,0.45,h)):mix(bot,mid,smoothstep(-0.05,0.10,h));'
   +'if(eve>.5){float s=max(dot(d,sun),0.);float az=dot(normalize(d.xz),normalize(sun.xz))*.5+.5;'
   +'c=mix(fog,mix(lo0,lo1,az*az),smoothstep(-.02,.06,h));c=mix(c,mix(md0,md1,az*az),smoothstep(.05,.27,h));c=mix(c,dtop,smoothstep(.2,.75,h));'
   +'c+=glow*pow(s,7.)*.42+glow*pow(s,60.)*.6;'
   +'if(stars>.01&&h>0.){vec3 g=d*150.;vec3 q=floor(g);float r=fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.5);vec3 f=fract(g)-.5;'
     +'c+=stars*step(.988,r)*smoothstep(.42,.05,length(f))*(.55+.45*sin(uT*2.+r*900.))*smoothstep(.02,.25,h)*vec3(.95,.96,1.);'
     +'float m=dot(d,moon);c+=stars*(vec3(1.,.98,.90)*smoothstep(.99935,.9996,m)+vec3(.30,.36,.55)*pow(max(m,0.),180.)*.6);}'
   +'vec2 u=d.xz/(max(h,0.)+.16);u=vec2(u.x*.8+u.y*.35,u.y*.8-u.x*.35)*vec2(.10,.26)+vec2(uT*.0012,0.);'
   +'float n=texture2D(cloud,u).r*.62+texture2D(cloud,u*2.9+.3).r*.38;float k=smoothstep(.44,.66,n)*smoothstep(.03,.17,h);'
   +'vec3 cc=mix(cloud0,cloud1,.25+.75*az*az);cc+=glow*pow(s,10.)*.5;c=mix(c,cc,k*.8);'
   +'float up=smoothstep(-.03,.02,sun.y);c=mix(c,vec3(1.,.96,.84),smoothstep(.9989,.9993,s)*up);c+=vec3(1.,.8,.5)*pow(s,900.)*.6*up;}'
   +'gl_FragColor=vec4(c,1.0);}'});
"""+t[j:]
# ---- theme
i=t.index("    setSunFor(ch);skyMat.uniforms.day.value");j=t.index("  }else{",i)
t=t[:i]+"""    setSunFor(ch);var U=skyMat.uniforms;U.eve.value=1;U.sun.value=SUN_SKY;U.dtop=DAY.top;U.stars=DAYN.stars;U.moon=DAYN.moon;
    ['fog','lo0','lo1','md0','md1','glow','cloud0','cloud1'].forEach(function(f){U[f]=DAY[f];});
    scene.fog.near=SKY.near;scene.fog.far=SKY.far;sun.shadow.bias=-0.0015;sun.shadow.normalBias=0.25;
"""+t[j:]
i=t.index("  var az=(ch.town?258:293)*Math.PI/180;");j=t.index("  SKY.near=ch.alpine",i);t=t[:i]+t[j:]
R("var SUN_SKY=dirFrom(SUN_AZ,8.5)","var SUN_SKY=dirFrom(SUN_AZ,8.5)")
i=t.index("function setSunFor(ch){") ; t=t[:i]+rd('/home/user/work/build6/day.js')+t[i:]
R("  sunSprite.visible=false; /*","  houseMat=null;lampGlow=null;paintMats=[];\n  sunSprite.visible=false; /*")
# ---- water
W="sun:{value:SUN_SKY},fogC:{value:rawCol(SKY.fog)}}"
R(W,"sun:{value:SUN_SKY},fogC:DAY.fog,deep:DAY.water,wLo:DAY.wLo,wHi:DAY.wHi,sunC:DAY.sunC,moon:DAYN.moon,stars:DAYN.stars}")
R("sun:{value:SUN_SKY},\n      fogC:{value:new THREE.Color().setHex(SKY.fog,THREE.LinearSRGBColorSpace)}}","sun:{value:SUN_SKY},fogC:DAY.fog,deep:DAY.water,wLo:DAY.wLo,wHi:DAY.wHi,sunC:DAY.sunC,moon:DAYN.moon,stars:DAYN.stars}")
R("uniform vec3 sun;uniform vec3 fogC;varying","uniform vec3 sun;uniform vec3 fogC;uniform vec3 deep;uniform vec3 wLo;uniform vec3 wHi;uniform vec3 sunC;uniform vec3 moon;uniform float stars;varying",2)
R("mix(vec3(.95,.78,.64),vec3(.50,.62,.80),smoothstep(.02,.45,R.y))","mix(wLo,wHi,smoothstep(.02,.45,R.y))")
R("mix(vec3(.16,.37,.40),skyc,.22+.72*f);c+=vec3(1.,.80,.50)*pow(max(dot(R,sun),0.),70.)*1.1;","mix(deep,skyc,.22+.72*f);c+=sunC*(pow(max(dot(R,sun),0.),70.)*1.1*smoothstep(-.03,.03,sun.y)+stars*pow(max(dot(R,moon),0.),90.)*.7);")
R("mix(vec3(.96,.70,.50),vec3(.52,.52,.68),smoothstep(.02,.5,R.y))","mix(wLo,wHi,smoothstep(.02,.5,R.y))")
R("mix(vec3(.24,.40,.42),skyc,.3+.65*f);c+=vec3(1.,.72,.42)*pow(max(dot(normalize(R),sun),0.),40.)*.9;","mix(deep,skyc,.3+.65*f);c+=sunC*(pow(max(dot(normalize(R),sun),0.),40.)*.9*smoothstep(-.03,.03,sun.y)+stars*pow(max(dot(normalize(R),moon),0.),60.)*.6);")
R("c=mix(c,vec3(.95,.93,.9),smoothstep(.66,.8,a*.6+b*.5)*.5);","c=mix(c,mix(wLo,vec3(1.),.5),smoothstep(.66,.8,a*.6+b*.5)*.5);")
# ---- the painted range, lit live
i=t.index("  var N=g.attributes.normal,sunV=dirFrom(SUN_AZ,14),");j=t.index("  rangeMesh.frustumCulled=false;",i)
t=t[:i]+"""  /* what each point is made of (snow, low forest, haze); the light on it is worked out as it is drawn */
  var N=g.attributes.normal;
  for(i=0;i<A*Rn;i++){
    k=i*3;var ny=N.array[k+1],y=pos[k+1];
    if(ny<0){N.array[k]*=-1;N.array[k+1]*=-1;N.array[k+2]*=-1;ny=-ny;}
    var n2=fbm(pos[k]*0.05+7,pos[k+2]*0.05+7,2);
    col[k]=smooth(44,72,alt[i]+(n2-0.5)*30)*smooth(0.34,0.5,ny+(n2-0.5)*0.4+y*0.0009);
    col[k+1]=1-smooth(22,52,alt[i]);
    col[k+2]=clamp(0.84-smooth(-14,80,y)*0.76,0.08,0.9);
  }
  g.setAttribute('kind',new THREE.BufferAttribute(col,3));
  rangeMesh=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,
    uniforms:{fogC:DAY.fog,lit:DAY.snowLit,mid:DAY.snowMid,sh:DAY.snowSh,rs:DAYN.rs,line:DAYN.line},
    vertexShader:'attribute vec3 kind;varying vec3 vK;varying vec3 vN;varying float vY;void main(){vK=kind;vN=normal;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 fogC;uniform vec3 lit;uniform vec3 mid;uniform vec3 sh;uniform vec3 rs;uniform float line;varying vec3 vK;varying vec3 vN;varying float vY;void main(){'
      +'float ly=line*290.-40.;float up=smoothstep(ly-14.,ly+26.,vY);'                 /* at dawn the sun touches the summits first */
      +'float l=clamp(dot(normalize(vN),rs)*1.75-.02,0.,1.)*up;'
      +'vec3 snow=mix(mix(sh,mid,smoothstep(0.,.45,l)),lit,smoothstep(.35,.95,l));'
      +'vec3 c=mix(sh*vec3(.58,.58,.63),lit*vec3(.60,.53,.55),l);c=mix(c,snow,vK.x);c=mix(c,mix(sh*vec3(.56,.68,.60),lit*vec3(.55,.66,.52),l),vK.y);'
      +'gl_FragColor=vec4(mix(c,fogC,vK.z),1.);}'}));
"""+t[j:]
# ---- sunrise on the real mountains
R("D.alpine?new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}):m)","D.alpine?peakMaterial():m)")
R("function buildCityGround(){","""function peakMaterial(){ /* real peaks: first light catches the summits while the valley is still dark */
  var m=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true});
  m.onBeforeCompile=function(s){s.uniforms.rs=DAYN.rs;s.uniforms.line=DAYN.line;s.uniforms.warm=DAYN.warm;s.uniforms.gold=DAY.snowLit;
    s.vertexShader='varying vec3 vWP;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nvWP=position;');
    s.fragmentShader='varying vec3 vWP;uniform vec3 rs;uniform float line;uniform float warm;uniform vec3 gold;\\n'+s.fragmentShader.replace('#include <opaque_fragment>',
      'float ly=line*4200.+300.;float up=smoothstep(ly-250.,ly+350.,vWP.y);vec3 wn=normalize(cross(dFdx(vWP),dFdy(vWP)));float gl=max(dot(wn,rs),0.);'
      +'outgoingLight=mix(outgoingLight,diffuseColor.rgb*pow(gold,vec3(2.4))*(.3+.95*gl),up*warm*.92*smoothstep(0.,.4,gl));\\n#include <opaque_fragment>');};
  return m;
}
function buildCityGround(){""")
# ---- windows and lamps at night
R("  var cv=document.createElement('canvas');cv.width=cv.height=1024;var x=cv.getContext('2d'),r=mulberry32(31),i,j,k;","  var cv=document.createElement('canvas');cv.width=cv.height=1024;var x=cv.getContext('2d'),r=mulberry32(31),i,j,k;\n  var ev=document.createElement('canvas');ev.width=ev.height=1024;var e=ev.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,1024,1024); /* what shines at night */")
R("      x.fillStyle=g;x.fillRect(wx,wy,w,h);\n","      x.fillStyle=g;x.fillRect(wx,wy,w,h);\n      if(lit||(i*7+j*11)%9<3){var eg=e.createLinearGradient(0,wy,0,wy+h);eg.addColorStop(0,'#ffcf80');eg.addColorStop(1,'#d07c30');e.fillStyle=eg;e.fillRect(wx,wy,w,h);e.fillStyle='#000';e.fillRect(wx+w/2-2,wy,4,h);}\n")
R("x.fillStyle=g2;x.fillRect(X2+8,Y2+20,112,104);","x.fillStyle=g2;x.fillRect(X2+8,Y2+20,112,104);if(ty)night2.push([X2+8,Y2+20]);")
R("  for(j=0;j<2;j++)for(i=0;i<8;i++){var X2=i*128","  var night2=[];\n  for(j=0;j<2;j++)for(i=0;i<8;i++){var X2=i*128")
R("t2.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t2;","t2.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());\n  e.globalAlpha=0.75;night2.forEach(function(q){e.drawImage(cv,q[0],q[1],112,104,q[0],q[1],112,104);});\n  var t3=new THREE.CanvasTexture(ev);t3.colorSpace=THREE.SRGBColorSpace;t3.wrapS=THREE.RepeatWrapping;t2.night=t3;return t2;")
R("  var m=new THREE.MeshLambertMaterial({vertexColors:true,map:facadeTexture()});","  var ft=facadeTexture(),m=houseMat=new THREE.MeshLambertMaterial({vertexColors:true,map:ft,emissive:0xffffff,emissiveMap:ft.night,emissiveIntensity:0});")
R("if(m.map)m.map.dispose();","if(m.map)m.map.dispose();if(m.emissiveMap)m.emissiveMap.dispose();")
R("map:signAtlas(),color:0xe6ddd2})","map:signAtlas(),color:0xe6ddd2,userData:{lit:true}})")
R("  var wire=[],prev=null;","  var wire=[],prev=null,lamps=[];")
R("C.taken.push([q.dx,q.s,0.6]);\n","C.taken.push([q.dx,q.s,0.6]);lamps.push([q.dx,q.s-CITY_S0,6.7]);\n")
R("  var wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wire,3));world.add(","  lamps.push([-189,-120,3.2],[-196,-40,3.2]);buildLamps(lamps);\n  var wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wire,3));world.add(")
R("  C.farSeg=[];buildCityMap();","  buildLamps(C.houses.map(function(b){return [b.p[0][0]+0.3,b.p[0][1]+0.3,2.6];}));\n  C.farSeg=[];buildCityMap();")
# ---- run it
R("  cullChunks(0);\n}\nfunction cullChunks","  if(ch.theme==='sunset')prepareDay();\n  cullChunks(0);\n}\nfunction cullChunks")
R("    missionFrame(dt);\n","    dayFrame(dt);\n    missionFrame(dt);\n")
R("  timerVal.textContent=fmtTime(state.time);","  timerVal.textContent=isSunset()?clockText():fmtTime(state.time);")
R("function startSunsetRide(){startScene(5);}  /* the front button: free roam in Pokhara */","function startSunsetRide(){setHour(DAWN);startScene(5);}  /* the front button: before sunrise, free roam in Pokhara */")
R("$('sunsetOnlyBtn').addEventListener('click',function(){startScene(4);});","$('sunsetOnlyBtn').addEventListener('click',function(){setHour(GOLDEN);startScene(4);});")
R("fadeTo(function(){startScene(6,{mission:true,mounted:mw});});","fadeTo(function(){setHour(DAWN);startScene(6,{mission:true,mounted:mw});});")
R("if((state.chapter===4||state.chapter===6)&&state.mission.on)startScene(5)","if((state.chapter===4||state.chapter===6)&&state.mission.on)startSunsetRide()")
R("  state.chapter=5;\n  if(!PATH","  state.chapter=5;setHour(DAWN+0.25);\n  if(!PATH")
R("  mission:pl.mission.on,","  mission:pl.mission.on,",0)
R('<div class="route">Pokhara · golden hour</div>','<div class="route">Pokhara · before sunrise</div>')
R("+' m of road · golden hour':'golden hour')","+' m of road':'almost there')")
R("body.sunset #sunsetGlow{opacity:1}","body:not(.sunset) #sunsetGlow{opacity:0!important}")
R("  STEP 4 (the mountains)","""  STEP 5 (the day)
    worldClock.hour drives the sky, light, water, peaks, windows and lamps.
    Colours for each hour are in DAY_KEYS, search "THE DAY". DAY_MINUTES sets
    how long a full day takes.

  STEP 4 (the mountains)""")
R("t=(i+j*3)%5,lit=r()<0.2;","t=(i+j*3)%5,lit=r()<0.2;   /* lit: only after dark, see e */")
R("if(lit){g.addColorStop(0,'#ffd98a');g.addColorStop(1,'#e59a45');}else{g.addColorStop(0,'#a9bccb');g.addColorStop(1,'#61737f');}","g.addColorStop(0,'#a9bccb');g.addColorStop(1,'#61737f');")
R("#goArrow{top:calc(104px + env(safe-area-inset-top,0px))}","#goArrow{left:27%;top:calc(108px + env(safe-area-inset-top,0px))}")
R("  state.chapter=idx;\n  if(!PATH||","  state.chapter=idx;toast.classList.remove('show');\n  if(!PATH||")
R("function missionFrame(dt){","function missionFrame(dt){\n  $('goArrow').style.visibility=state.mode==='playing'?'':'hidden';")
open('/home/user/src/game.html','w',encoding='utf8').write(t);print(len(t))
