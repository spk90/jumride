/* SOFT CLOUDS AROUND THE PEAKS.
   Real cloud banks in kilometres: a noise in three dimensions, walked through ray by ray, lit by the sun and
   stopped where a mountain stands in the way, so a cloud can be behind one peak and in front of another.
   They are far away, so their picture hardly depends on where you stand. It is therefore painted once all the
   way round into a texture, a few columns in each frame, while the finished picture is on screen; when the new one
   is ready the old one melts into it. That is why they cost so little.
   CLOUDS.tier: 2 full, 1 simple (a quarter of the pixels, half the steps), 0 off. Only colours come from outside. */
window.CLOUDS=(function(){
  var T,R,quad,cam,scn,mat,dome,noise,A=null,B=null,C=null,col=0,fade=1,tier=2,hurry=0,wind=0,
    SIZE=[null,[1024,160,26,16],[2048,320,48,9]],LO=-1.5,HI=38;   /* width, height, steps, seconds for one picture; the band of sky in degrees */
  var MAP='const float LO='+LO.toFixed(1)+',HI='+HI.toFixed(1)+';';
  function noise3(){ /* 64 x 64 x 64, repeats in every direction. red: billows, green: small billows */
    var N=64,out=new Uint8Array(N*N*N*2),s=7;function rnd(){s=(s*16807)%2147483647;return s/2147483647;}
    function cells(n){var p=new Float32Array(n*n*n*3);for(var i=0;i<p.length;i++)p[i]=rnd();return function(x,y,z){ /* 1 at a point, 0 far from all */
      x*=n;y*=n;z*=n;var X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),b=9;
      for(var k=-1;k<2;k++)for(var j=-1;j<2;j++)for(var i=-1;i<2;i++){var a=((X+i+n)%n+n*((Y+j+n)%n+n*((Z+k+n)%n)))*3,dx=X+i+p[a]-x,dy=Y+j+p[a+1]-y,dz=Z+k+p[a+2]-z,d=dx*dx+dy*dy+dz*dz;if(d<b)b=d;}
      return Math.max(0,1-Math.sqrt(b));};}
    var c=[cells(4),cells(8),cells(16)],o=0;
    for(var z=0;z<N;z++)for(var y=0;y<N;y++)for(var x=0;x<N;x++){var u=x/N,v=y/N,w=z/N,a=c[1](u,v,w);out[o++]=255*Math.min(1,(c[0](u,v,w)*.62+a*.38)*1.25);out[o++]=255*Math.min(1,(a*.4+c[2](u,v,w)*.6)*1.25);}
    var t=new T.Data3DTexture(out,N,N,N);t.format=T.RGFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t;
  }
  var MARCH='precision highp sampler3D;uniform sampler3D n3;uniform sampler2D peaks;uniform sampler2D hills;uniform float range;uniform vec3 sunD;uniform float cover;uniform float go;uniform float seed;uniform vec2 size;uniform float steps;uniform vec2 slab;varying vec2 vUv;'+MAP
    +'float wide(vec3 p){return texture(n3,vec3(p.x*.021+go*.004,.37,p.z*.021)).r;}'
    +'float dens(vec3 p,bool fine){float h=(p.y-slab.x)/(slab.y-slab.x);if(h<0.||h>1.)return 0.;'
      +'float w=wide(p),top=mix(.35,1.,smoothstep(.35,.75,w)),pr=smoothstep(0.,.10,h)*(1.-smoothstep(top*.45,top,h));'
      +'vec3 q=p*vec3(.135,.17,.135)+vec3(go*.012,go*.002,0.);float d=texture(n3,q).r*(.12+1.5*w)*pr-(1.-cover+range*.075*smoothstep(.70,.95,-p.z/length(p.xz)));'
      +'if(d<=0.)return 0.;if(fine)d-=(1.-texture(n3,q*3.7+vec3(go*.02,0.,0.)).g)*.34*(1.-smoothstep(0.,.42,d));return clamp(d*6.5,0.,1.);}'
    +'void main(){vec2 uv=gl_FragCoord.xy/size;float az=uv.x*6.2831853,el=radians(mix(LO,HI,uv.y*(.4+.6*uv.y)));vec3 dir=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));'
      +'gl_FragColor=vec4(0.);if(el<.012)return;'
      +'float stopAt=52.;if(range>.5){float a=degrees(az);if(a>310.)a-=360.;float v=(degrees(el)+1.6)/23.1;if(v<1.){vec4 m=a<50.?textureLod(peaks,vec2((a+50.)/100.,v),0.):textureLod(hills,vec2((a-50.)/260.,v),0.);if(m.a>.5)stopAt=min(stopAt,4.5*pow(19.5556,m.b));}}'
      +'float t0=max((slab.x-.8)/dir.y,7.),t1=min((slab.y-.8)/dir.y,stopAt);if(t1<=t0)return;'
      +'float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+seed),ratio=pow(t1/t0,1./steps),t=t0,T=1.,L=0.,G=0.,W=0.,D=0.;'
      +'for(int i=0;i<64;i++){if(float(i)>=steps||T<.02)break;float dt=t*(ratio-1.);vec3 p=dir*(t+dt*j);p.y+=.8;'
        +'float d=dens(p,true)*smoothstep(7.,13.,t)*(1.-smoothstep(42.,52.,t));'
        +'if(d>.004){float o=dens(p+sunD*.22,true)*.32+dens(p+sunD*.6,false)*.5+dens(p+sunD*1.3,false)*.9;'
          +'float li=exp(-o*2.6)*.78+exp(-o*.55)*.22,am=.45+.55*smoothstep(slab.x,slab.y,p.y+.5),a=1.-exp(-d*dt*2.1),w=T*a;L+=w*li;G+=w*am;D+=w*t;W+=w;T*=1.-a;}'
        +'t+=dt;}'
      +'float a=1.-T;if(W>0.)D/=W;gl_FragColor=vec4(L,G,D/52.*a,a);}';
  var DOME='uniform sampler2D a;uniform sampler2D b;uniform float k;uniform float show;uniform vec3 cloud0;uniform vec3 cloud1;uniform vec3 fogC;uniform vec3 glow;uniform vec3 sunD;varying vec3 vP;'+MAP
    +'void main(){vec3 d=normalize(vP);float el=degrees(asin(clamp(d.y,-1.,1.)));if(el<LO||el>HI)discard;float q=(el-LO)/(HI-LO),v=(-.4+sqrt(.16+2.4*q))/1.2,u=atan(d.x,-d.z)/6.2831853;'
      +'vec4 c=mix(texture2D(a,vec2(u,v)),texture2D(b,vec2(u,v)),k);if(c.a<.004)discard;vec3 m=c.rgb/c.a;float s=max(dot(d,sunD),0.);'
      +'vec3 shade=mix(cloud0,fogC,.30)*(.55+.45*m.g),lit=cloud1*1.06;vec3 x=mix(shade,lit,clamp(m.r*1.15,0.,1.));'
      +'x+=glow*(pow(s,6.)*.45+pow(s,40.)*.9)*(.25+m.r)*(1.15-c.a*.6);'              /* a bright rim when the sun is behind them */
      +'x=mix(x,fogC,(1.-exp(-m.b*52./30.))*.62);'                                    /* and the air in front of the far ones */
      +'float al=c.a*show*smoothstep(HI,HI-9.,el);gl_FragColor=vec4(min(x,vec3(1.))*al,al);}';
  function target(){var s=SIZE[tier],t=new T.WebGLRenderTarget(s[0],s[1],{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.ClampToEdgeWrapping});t.scissorTest=true;return t;}
  function drop(){[A,B,C].forEach(function(t){if(t)t.dispose();});A=B=C=null;}
  function init(three,renderer,scene,colours){
    T=three;R=renderer;noise=noise3();cam=new T.OrthographicCamera(-1,1,1,-1,0,1);scn=new T.Scene();
    mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,blending:T.NoBlending,uniforms:{n3:{value:noise},peaks:{value:null},hills:{value:null},range:{value:0},sunD:{value:new T.Vector3(0,1,0)},cover:{value:.5},go:{value:0},seed:{value:0},size:{value:new T.Vector2()},steps:{value:48},slab:{value:new T.Vector2(2.7,5.2)}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:MARCH});
    quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;scn.add(quad);
    dome=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({side:T.BackSide,transparent:true,premultipliedAlpha:true,depthWrite:false,fog:false,
      uniforms:{a:{value:null},b:{value:null},k:{value:0},show:{value:0},cloud0:colours.cloud0,cloud1:colours.cloud1,fogC:colours.fog,glow:colours.glow,sunD:{value:colours.sun}},
      vertexShader:'varying vec3 vP;void main(){vP=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*500.,1.);gl_Position=vec4(p.xy,p.w*.99998,p.w);}',fragmentShader:DOME}));
    dome.frustumCulled=false;dome.renderOrder=1.5;dome.visible=false;scene.add(dome);dome.layers.enable(1);
  }
  function columns(n){ /* paint the next n columns of the picture being made */
    var s=SIZE[tier],U=mat.uniforms;n=Math.min(n,s[0]-col);
    var was=R.getRenderTarget(),ac=R.autoClear,sh=R.shadowMap.autoUpdate;R.autoClear=false;R.shadowMap.autoUpdate=false;
    U.size.value.set(s[0],s[1]);U.steps.value=s[2];C.scissor.set(col,0,n,s[1]);R.setRenderTarget(C);R.render(scn,cam);
    R.setRenderTarget(was);R.autoClear=ac;R.shadowMap.autoUpdate=sh;col+=n;
  }
  var env=null;
  function begin(){ /* the weather of the next picture is fixed when it is started, so its columns fit together */
    var U=mat.uniforms;col=0;U.go.value=wind;U.seed.value=(U.seed.value+.618)%1;U.sunD.value.copy(env.sun);U.cover.value=env.cover;U.range.value=env.peaks?1:0;U.peaks.value=env.peaks||null;U.hills.value=env.hills||null;U.slab.value.set(env.low,env.high);
  }
  function turn(){var t=A;A=B;B=C;C=t||target();fade=0;begin();}
  /* e: {on, tier, sun (direction to the light), cover 0..1, low, high (km), peaks, hills (textures) or null, jump: draw anew now} */
  function frame(e,dt){
    env=e;var want=e.on?e.tier:0;
    if(want!==tier||!C&&want){tier=want;drop();if(!tier){dome.visible=false;return;}C=target();begin();hurry=2;}
    if(!tier){dome.visible=false;return;}
    if(e.jump){begin();hurry=Math.max(hurry,1);}
    wind+=dt;var s=SIZE[tier],n=hurry?Math.ceil(s[0]/40):Math.max(1,Math.ceil(s[0]*Math.min(dt,.05)/s[3]));
    columns(n);
    if(col>=s[0]){turn();if(hurry)hurry--;}
    show(dt);
  }
  function show(dt){var s=SIZE[tier],U=dome.material.uniforms;fade=Math.min(1,fade+dt/(hurry?.6:s[3]));dome.visible=!!B;if(!B)return;U.a.value=(A||B).texture;U.b.value=B.texture;U.k.value=fade;U.show.value=Math.min(1,U.show.value+dt/1.5);}
  function fill(e){ /* behind the loading screen: the whole picture at once */
    env=e;tier=e.on?e.tier:0;drop();if(!tier){dome.visible=false;return;}C=target();begin();columns(SIZE[tier][0]);B=C;C=target();fade=1;hurry=0;begin();dome.material.uniforms.show.value=1;show(0);
  }
  return {init:init,frame:frame,fill:fill,get tier(){return tier;},get dome(){return dome;},get col(){return col;},get hurry(){return hurry;},SIZE:SIZE,pictures:function(){return [A,B,C];}};
})();
