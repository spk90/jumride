/* THE HERO: the person you play. One jointed figure, six looks, and all of its movement.
   It faces -z, its feet are at height 0, and one unit is one metre.
   HERO.make(look,colours) gives {g,J}; HERO.move(h,p,dt) moves it. p says what the person is doing, in plain
   numbers (speed, how far they came, sitting or not), so the same code moves you, your friends and the picture
   on the choosing screen. Feet are planted: a foot on the ground goes back exactly as fast as you go forward. */
window.HERO=(function(){
  var T,partGeo,mat,B,S,cache={},topiMap=null;
  function init(three,pg,topi){T=three;partGeo=pg;mat=new T.MeshLambertMaterial({vertexColors:true});B=new T.BoxGeometry(1,1,1);S=new T.SphereGeometry(1,14,11);topiMap=topi;}
  function lathe(p,n){return new T.LatheGeometry(p.map(function(q){return new T.Vector2(q[0],q[1]);}),n||12);}
  function limb(a,b,L){var k='l'+a+'_'+b+'_'+L;return cache[k]=cache[k]||lathe([[0.001,-L-b*0.9],[b*0.72,-L-b*0.62],[b,-L],[(a+b)/2*1.05,-L*0.45],[a,0],[a*0.72,a*0.62],[0.001,a*0.9]],10);}
  function tube(a,b,h){var k='t'+a+'_'+b+'_'+h;return cache[k]=cache[k]||new T.CylinderGeometry(a,b,h,14,1,true);}
  function ring(r,t){var k='r'+r+'_'+t;return cache[k]=cache[k]||new T.TorusGeometry(r,t,7,18).rotateX(Math.PI/2);}
  /* sizes: where each joint sits on the one before it */
  var LEN={hipY:0.935,hipX:0.092,thigh:0.43,shin:0.42,foot:0.085,upper:0.285,fore:0.255,shX:0.205};
  /* ---- the six ----  A main colour, C trousers, D second colour. swatches are the colours you can choose for A */
  var LOOKS=[
    {id:'swag',name:'Swaggy',ne:'स्टाइलिस',line:'Leather jacket, shades, a board on the back.',perk:'Best on the skateboard, when skating arrives',A:0x26242b,C:0x3a5a86,D:0xf2efe8,skin:0xb98257,hair:0x17120f,sw:[0x26242b,0x7a2430,0x2b3f66,0x5b4632,0x2f5a48],walk:{sway:0.055,arm:0.5,bounce:1.35,lean:0.03,out:0.10},idle:'cool'},
    {id:'trad',name:'Traditional',ne:'परम्परागत',line:'Daura suruwal, Dhaka topi and prayer beads.',perk:'More people greet you first',A:0xe9dfc9,C:0xe9dfc9,D:0x2c2a33,skin:0xb07a50,hair:0x1a1512,sw:[0xe9dfc9,0xc9b18a,0x9fb0a0,0xb7a3b5,0x8c9cb8],walk:{sway:0.02,arm:0.28,bounce:0.8,lean:0,out:0.06},idle:'calm'},
    {id:'trek',name:'Trekker',ne:'पदयात्री',line:'Puffer jacket, big pack, headlamp and boots.',perk:'Runs 40% longer before getting tired',A:0xe8702a,C:0x3d434b,D:0x1f7a8c,skin:0xc08a60,hair:0x2a1c14,sw:[0xe8702a,0xd83a34,0x2f7fb0,0x3f9e4d,0xe6b52c],walk:{sway:0.03,arm:0.34,bounce:1,lean:-0.05,out:0.12},idle:'straps'},
    {id:'hero',name:'Village hero',ne:'गाउँको हिरो',line:'Rolled sleeves and a khukuri on the belt.',perk:'The horse gallops 30% longer',A:0x4f7fa8,C:0x5a4a38,D:0xb5342c,skin:0x9c6a44,hair:0x14100d,sw:[0x4f7fa8,0xa84a3a,0x5f8a4a,0xd9c79a,0x6d5a86],walk:{sway:0.035,arm:0.48,bounce:1.05,lean:0.02,out:0.13},idle:'hip'},
    {id:'bike',name:'Biker',ne:'बाइकर',line:'Riding jacket, gloves, helmet in hand.',perk:'Potholes slow the wheels less',A:0x2b2d33,C:0x2a2c31,D:0xe0392b,skin:0xb47e55,hair:0x18120e,sw:[0x2b2d33,0x8c1f24,0x1f4a7a,0xd9d5cc,0x3d5a3a],walk:{sway:0.045,arm:0.36,bounce:1.05,lean:0.02,out:0.16},idle:'helmet'},
    {id:'monk',name:'Monk',ne:'भिक्षु',line:'Maroon and saffron robes, and a quiet step.',perk:'Welcome in the temples, when they open',A:0x7a1f2a,C:0x7a1f2a,D:0xf0941f,skin:0xa9764c,hair:0x4a3528,sw:[0x7a1f2a,0xc9581c,0xe08a1e,0x5a2430,0x8a4a2a],walk:{sway:0.012,arm:0.16,bounce:0.6,lean:0,out:0.05},idle:'beads'}];
  function look(id){for(var i=0;i<LOOKS.length;i++)if(LOOKS[i].id===id)return LOOKS[i];return LOOKS[2];}
  function dark(c,k){var q=new T.Color(c);q.multiplyScalar(k);return q.getHex();}
  function light(c,k){var q=new T.Color(c);q.lerp(new T.Color(0xffffff),k);return q.getHex();}

  /* ---- what each joint wears: lists of [shape,colour,x,y,z, sx,sy,sz, flat, turn x, turn z] ---- */
  function parts(L,A){
    var id=L.id,sk=L.skin,C=L.C===L.A?A:L.C,D=L.D,P={pelvis:[],spine:[],chest:[],neck:[],head:[],upL:[],foL:[],haL:[],upR:[],foR:[],haR:[],thL:[],shL:[],ftL:[],thR:[],shR:[],ftR:[]},i,a,puff=id==='trek',robe=id==='monk',daura=id==='trad',lea=id==='swag'||id==='bike';
    var A2=dark(A,0.72),fat=puff?1.16:lea?1.07:daura?1.04:1;
    /* head and face */
    P.neck.push([limb(0.052,0.058,0.09),sk,0,0.09,0.005,1,1,1]);
    P.head.push([S,sk,0,0.135,0,0.112,0.138,0.124],[S,sk,0,0.078,-0.016,0.095,0.084,0.101],[S,sk,0,0.118,-0.124,0.017,0.026,0.022],[S,dark(sk,0.93),0,0.100,-0.130,0.021,0.014,0.016]);
    [-1,1].forEach(function(s){P.head.push([S,dark(sk,0.9),s*0.112,0.118,0.012,0.016,0.034,0.024],[S,0xf6f1ea,s*0.045,0.146,-0.1075,0.0225,0.0150,0.014],[S,0x2a1a10,s*0.044,0.146,-0.1175,0.0115,0.0125,0.0065],[S,0xffffff,s*0.040,0.151,-0.1235,0.0034,0.0034,0.0024],
      [B,id==='monk'?0x3a2a20:L.hair,s*0.046,0.178,-0.114,0.044,0.0095,0.014,0,0.25,s*0.07]);});
    P.head.push([B,dark(sk,0.52),0,0.066,-0.1145,0.046,0.0065,0.008],[S,dark(sk,0.78),0,0.057,-0.111,0.024,0.0085,0.010]);
    /* hair, hats */
    var cap=cache.cap=cache.cap||new T.SphereGeometry(1,16,10,0,6.2832,0,Math.PI*0.52),H=L.hair;
    if(robe)P.head.push([cap,dark(sk,0.84),0,0.142,0.004,0.1135,0.1350,0.1255,0,0.50]);
    else P.head.push([cap,H,0,0.150,0.012,0.1190,0.1420,0.1300,0,0.50],[S,H,0,0.118,0.052,0.112,0.105,0.088],[B,H,-0.108,0.140,-0.022,0.012,0.060,0.040],[B,H,0.108,0.140,-0.022,0.012,0.060,0.040]);
    if(id==='swag'){for(i=0;i<7;i++)P.head.push([S,i%2?H:0x2a201a,(i-3)*0.025,0.262-Math.abs(i-3)*0.007,-0.066+Math.abs(i-3)*0.012,0.028,0.034,0.058,0,-0.5,(i-3)*-0.12]);
      [-1,1].forEach(function(s){P.head.push([B,0x0c0c10,s*0.047,0.146,-0.1290,0.070,0.042,0.010,0,0.04,s*0.04],[B,0x3a4a66,s*0.055,0.154,-0.1345,0.036,0.010,0.002,0,0.04,s*0.3],[B,0x0c0c10,s*0.103,0.150,-0.06,0.010,0.012,0.12]);});P.head.push([B,0x0c0c10,0,0.152,-0.1290,0.03,0.008,0.010]);}
    if(id==='hero')for(i=0;i<6;i++)P.head.push([S,H,(i-2.5)*0.030,0.240-Math.abs(i-2.5)*0.009,-0.086+Math.abs(i-2.5)*0.013,0.027,0.028,0.038,0,-0.3,(i-2.5)*-0.15]);
    if(id==='bike')P.head.push([S,H,0.02,0.252,-0.070,0.086,0.030,0.056,0,-0.2,0.14]);
    if(puff){P.head.push([cap,D,0,0.186,0.006,0.124,0.126,0.136],[tube(0.125,0.127,0.052),dark(D,0.72),0,0.206,0.004,1,1,1.09],[tube(0.129,0.129,0.020),0x20242a,0,0.216,0.003,1,1,1.09],[B,0x2a2e35,0,0.216,-0.143,0.050,0.034,0.030],[S,0xfff3c0,0,0.216,-0.160,0.015,0.013,0.007]);}
    /* the trunk */
    var trunk=cache.trunk=cache.trunk||lathe([[0.146,-0.175],[0.152,-0.06],[0.176,0.08],[0.186,0.150],[0.168,0.212],[0.110,0.252],[0.056,0.272]],16),waist=cache.waist=cache.waist||lathe([[0.142,-0.10],[0.139,0],[0.146,0.10],[0.150,0.16]],16);
    P.chest.push([trunk,A,0,0,0,fat,1,0.66*fat]);P.spine.push([waist,A,0,0,0,fat,1,0.70*fat]);P.pelvis.push([S,robe||daura?A:C,0,0.0,0,0.150,0.108,0.112]);
    if(puff){for(i=0;i<5;i++)P[i<3?'chest':'spine'].push([S,i%2?A:light(A,0.10),0,i<3?0.170-i*0.105:0.105-(i-3)*0.105,-0.004,[0.212,0.206,0.192,0.182,0.180][i],0.066,[0.152,0.150,0.142,0.138,0.136][i]]);P.chest.push([ring(0.075,0.034),light(A,0.08),0,0.262,-0.002,1.05,1.5,1.0],[B,0x2a2e35,0,0.03,-0.150,0.010,0.34,0.012,0,-0.05]);
      /* the pack */
      P.chest.push([B,D,0,0.03,0.245,0.30,0.44,0.17],[B,dark(D,0.75),0,-0.03,0.345,0.23,0.20,0.06],[B,light(D,0.12),0,0.255,0.235,0.28,0.05,0.19],[limb(0.062,0.062,0.32),0xd9a441,0.16,0.325,0.235,1,1,1,0,0,Math.PI*-0.5],[B,0x20242a,-0.10,0.325,0.235,0.02,0.135,0.135],[B,0x20242a,0.10,0.325,0.235,0.02,0.135,0.135]);
      [-1,1].forEach(function(s){P.chest.push([B,dark(D,0.65),s*0.112,0.09,-0.142,0.040,0.29,0.018,0,-0.10],[B,dark(D,0.65),s*0.112,0.232,0.03,0.040,0.022,0.30,0,0.12],[limb(0.030,0.030,0.10),0x9fd0d8,s*0.175,0.02,0.25,1,1,1]);});}
    if(lea){[-1,1].forEach(function(s){P.chest.push([B,A2,s*0.052,0.165,-0.122,0.040,0.150,0.016,0,-0.30,s*0.26],[B,A2,s*0.074,0.252,-0.02,0.030,0.050,0.16,0,0,s*-0.4],[B,A2,s*0.100,-0.10,-0.122,0.070,0.012,0.010,0,0,s*0.3]);});
      P.chest.push([B,id==='swag'?0xf1ede4:0x4a4d55,0,0.150,-0.118,0.060,0.19,0.012,0,-0.20],[B,0xb9bcc2,0.018,-0.05,-0.1285,0.008,0.21,0.006,0,0.02]);P.spine.push([B,0xb9bcc2,0.018,0.05,-0.1120,0.008,0.20,0.006],[tube(0.156,0.158,0.050),A2,0,-0.075,0,1,1,0.76]);
      P.pelvis.push([tube(0.150,0.152,0.036),0x1a1512,0,0.052,0,1,1,0.76],[B,0xd8b45a,0,0.052,-0.117,0.042,0.034,0.010]);}
    if(id==='swag'){ /* the skateboard on the back */
      P.chest.push([B,0xe8a23a,0,0.02,0.158,0.175,0.60,0.018,0,0,0.42],[S,0xe8a23a,-0.124,0.294,0.158,0.0875,0.080,0.009],[S,0xe8a23a,0.122,-0.254,0.158,0.0875,0.080,0.009],[B,0xd63a4a,0,0.02,0.169,0.05,0.62,0.004,0,0,0.42],[B,0x2a2a30,0.03,0.02,-0.127,0.030,0.40,0.012,0,0,0.80]);
      [[-0.088,0.215],[0.086,-0.175]].forEach(function(q){P.chest.push([B,0xb9bcc2,q[0],q[1],0.182,0.15,0.026,0.030,0,0,0.42]);[-1,1].forEach(function(s){P.chest.push([S,0xf6f1ea,q[0]+s*0.074,q[1]+s*0.033,0.200,0.018,0.027,0.027]);});});}
    if(id==='bike'){P.chest.push([B,D,-0.098,0.03,-0.121,0.030,0.33,0.012,0,-0.08],[B,0xf2efe8,-0.070,0.03,-0.125,0.012,0.33,0.010,0,-0.08],[B,D,0,0.13,0.128,0.27,0.040,0.012]);}
    if(daura){ /* the daura: crossed front with ties, a long skirt; a dark waistcoat, the patuka and beads */
      P.chest.push([trunk,D,0,-0.004,0.002,fat*1.05,1.0,0.74*fat],[B,A,0,0.150,-0.118,0.080,0.22,0.030,0,-0.16],[B,dark(A,0.84),0.010,0.150,-0.1335,0.008,0.20,0.006,0,-0.16,0.30],[tube(0.062,0.070,0.045),A,0,0.266,-0.002,1,1,1]);
      for(i=0;i<3;i++)P.chest.push([S,0xd8b45a,0.014,0.030-i*0.055,-0.1395+i*0.006,0.008,0.008,0.006]);
      P.spine.push([waist,D,0,0.035,0.006,fat*1.05,0.9,0.75*fat],[tube(0.172,0.176,0.085),0xd9762b,0,-0.055,0,1,1,0.80],[tube(0.1755,0.1765,0.020),0xb3202a,0,-0.055,0,1,1,0.80]);
      P.pelvis.push([cache.skirt=cache.skirt||lathe([[0.205,-0.245],[0.186,-0.12],[0.160,0.02],[0.146,0.05]],16),A,0,0,0,1,1,0.80]);}
    if(robe){P.pelvis.push([cache.robe=cache.robe||lathe([[0.196,-0.42],[0.184,-0.2],[0.160,0],[0.150,0.09]],18),A,0,0,0,1,1,0.84]);P.spine.push([tube(0.152,0.156,0.06),D,0,-0.065,0,1,1,0.76]);
      /* the saffron cloth over one shoulder */
      [[0.252,0.15,D],[0.258,0.018,light(D,0.35)],[0.256,0.05,light(D,0.10)]].forEach(function(q,n){P.chest.push([tube(q[0],q[0],q[1]),q[2],0.004,0.052+(n===1?0.066:0),0,1,1,0.62,0,0,-0.80]);});P.chest.push([S,D,-0.186,0.196,0,0.070,0.044,0.112]);}
    if(id==='hero'){P.chest.push([B,A2,0,0.03,-0.1255,0.026,0.36,0.010,0,-0.05],[B,light(A,0.12),-0.05,0.238,-0.092,0.075,0.050,0.020,0,-0.3,0.5],[B,light(A,0.12),0.05,0.238,-0.092,0.075,0.050,0.020,0,-0.3,-0.5],[S,sk,0,0.232,-0.080,0.036,0.040,0.026]);
      for(i=0;i<10;i++){a=i/9*2-1;P.chest.push([S,i%2?D:light(D,0.18),a*0.105,0.262-(1-a*a)*0.03,-0.055-(1-a*a)*0.055,0.030,0.030,0.028]);}P.chest.push([B,D,0.088,0.10,-0.132,0.060,0.26,0.016,0,-0.10,0.06],[B,light(D,0.18),0.088,0.00,-0.139,0.060,0.02,0.016,0,-0.10,0.06]);
      P.pelvis.push([tube(0.153,0.155,0.042),0x3a2416,0,0.052,0,1,1,0.76],[B,0xc9a24a,0,0.052,-0.119,0.046,0.040,0.010],
        /* the khukuri in its sheath */
        [B,0x4a2a18,0.165,-0.005,-0.010,0.026,0.070,0.15,0,0.55],[B,0x4a2a18,0.165,-0.080,0.090,0.026,0.085,0.15,0,0.95],[S,0xd8b45a,0.165,-0.140,0.150,0.016,0.022,0.024],[limb(0.016,0.020,0.075),0x2a1a10,0.165,0.052,-0.075,1,1,1,0,0.55],[S,0xd8b45a,0.165,0.068,-0.088,0.022,0.012,0.022]);}
    if(daura||robe){ /* prayer beads */for(i=0;i<22;i++){a=i/21*Math.PI*2;P.chest.push([S,i%7?0x6b3a22:0xb3202a,Math.sin(a)*0.092,0.150+Math.cos(a)*0.112,Math.cos(a)>0.55?-0.045-(1-Math.cos(a))*0.10:-0.148-(robe?0.008:0.004)+Math.max(0,Math.cos(a))*0.06,0.0115,0.0115,0.0115]);}}
    /* arms */
    [['L',-1],['R',1]].forEach(function(q){var s=q[1],k=q[0],bare=id==='hero',shirt=robe&&s>0?sk:A,sl=puff?1.42:lea?1.18:daura?1.12:1.10,u=P['up'+k],f=P['fo'+k],h=P['ha'+k],glove=id==='bike'?0x1c1d21:sk;
      u.push([limb(0.058,0.046,LEN.upper),shirt,0,0,0,sl,1,sl]);if(puff)for(i=0;i<4;i++)u.push([S,i%2?A:light(A,0.10),0,-0.02-i*0.074,0,0.082-i*0.003,0.046,0.082-i*0.003]);if(lea)u.push([S,A2,0,0.012,0,0.074,0.056,0.076]);if(id==='bike')u.push([B,D,s*0.062,-0.10,0,0.008,0.14,0.040]);
      if(bare)u.push([tube(0.060,0.062,0.062),light(A,0.16),0,-LEN.upper+0.045,0,1,1,1]);
      f.push([limb(0.047,0.033,LEN.fore-0.01),bare||robe?sk:A,0,0,0,bare||robe?1:sl,1,bare||robe?1:sl]);if(puff)for(i=0;i<3;i++)f.push([S,i%2?light(A,0.10):A,0,-0.03-i*0.074,0,0.067-i*0.004,0.044,0.067-i*0.004]);if(lea)f.push([tube(0.046,0.048,0.034),A2,0,-LEN.fore+0.030,0,1,1,1]);if(daura)f.push([tube(0.042,0.044,0.026),dark(A,0.86),0,-LEN.fore+0.022,0,1,1,1]);
      if(id==='swag'&&s<0)f.push([tube(0.045,0.045,0.026),0xd8d8dc,0,-LEN.fore+0.004,0,1,1,1]);
      h.push([S,glove,0,-0.040,0,0.021,0.046,0.038],[S,glove,-s*0.004,-0.088,-0.004,0.0185,0.030,0.034],[S,glove,-s*0.012,-0.110,-0.006,0.016,0.020,0.031],[limb(0.0125,0.0105,0.045),glove,-s*0.010,-0.030,-0.036,1,1,1,0,0.42,0]);
      if(id==='bike'&&s<0){ /* the helmet hangs from this hand, and goes on the head when you ride */
        var hm=function(y,z,q){return [[S,D,0,y,z,0.150,0.158,0.172],[B,0x15161a,0,y+0.006,z-0.118,0.215,0.086,0.115],[B,0xf2efe8,0,y+0.004,z+0.012,0.036,0.318,0.346],[B,0x9fb6cc,0.03,y+0.028,z-0.1765,0.11,0.014,0.004]];};P.hang=hm(-0.262,0);P.worn=hm(0.142,0.006);}
      if(robe&&s>0)for(i=0;i<9;i++){a=i/9*6.283;h.push([S,0x6b3a22,Math.sin(a)*0.030,-0.125+Math.cos(a)*0.040,-0.012,0.0095,0.0095,0.0095]);}});
    /* legs */
    [['L',-1],['R',1]].forEach(function(q){var s=q[1],k=q[0],t=P['th'+k],h=P['sh'+k],f=P['ft'+k],w=daura?1.0:id==='hero'?1.08:1,tr=robe?A:C;
      t.push([limb(0.084,0.061,LEN.thigh),tr,0,0,0,w*(robe?1.12:1),1,w*(robe?1.12:1)]);h.push([limb(0.062,daura?0.040:0.047,LEN.shin-0.02),robe?sk:tr,0,0,0,robe?0.86:w,1,robe?0.86:w]);if(robe)h.push([tube(0.080,0.094,0.27),A,0,-0.10,0,1,1,1],[tube(0.0945,0.0955,0.022),D,0,-0.226,0,1,1,1]);
      if(id==='swag')h.push([tube(0.054,0.056,0.034),light(C,0.32),0,-LEN.shin+0.050,0,1,1,1]);if(id==='hero')h.push([tube(0.060,0.062,0.05),dark(C,0.8),0,-LEN.shin+0.135,0,1,1,1]);
      if(id==='bike'){t.push([S,0x15161a,0,-LEN.thigh+0.005,-0.038,0.058,0.085,0.036]);h.push([limb(0.062,0.058,0.20),0x17181c,0,-LEN.shin+0.215,0,1,1,1]);}if(puff)h.push([limb(0.059,0.056,0.10),0x5a3a22,0,-LEN.shin+0.115,0,1,1,1]);
      var sand=robe||id==='trad'&&false,shoe=id==='swag'?0xf2efe8:puff?0x6b4527:id==='bike'?0x17181c:id==='trad'?0x3a2416:id==='hero'?0x4a3020:sk,sole=id==='swag'?0xffffff:0x1c1815;
      if(sand)f.push([S,sk,0,-0.045,-0.052,0.040,0.028,0.104],[S,sk,0,-0.020,0.018,0.036,0.044,0.044],[B,0x4a2f1c,0,-0.074,-0.045,0.086,0.018,0.235],[B,0x4a2f1c,0,-0.026,-0.085,0.084,0.010,0.028]);
      else f.push([S,shoe,0,-0.040,-0.068,0.048,0.042,0.112],[S,shoe,0,-0.022,0.018,0.046,0.054,0.056],[B,sole,0,-0.073,-0.038,0.088,0.024,0.216],[S,sole,0,-0.073,-0.142,0.044,0.012,0.040]);
      if(id==='swag')f.push([B,0xd63a4a,s*0.045,-0.040,-0.03,0.006,0.012,0.10]);if(puff)f.push([B,0xe0c080,0,-0.004,-0.075,0.040,0.010,0.050,0,0.5]);});
    return P;
  }
  /* ---- putting it together ---- */
  function make(id,A){
    var L=look(id),P=parts(L,A===undefined||A===null?L.A:A),g=new T.Group(),J={},h={g:g,J:J,L:L,A:A,s:{ph:0,v:0,lean:0,turn:0,run:0,air:0,sit:0,t:Math.random()*9,q:{}}};
    function add(n,on,x,y,z){var m=P[n]&&P[n].length?new T.Mesh(partGeo(P[n]),mat):new T.Group();m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;on.add(m);J[n]=m;return m;}
    var pe=add('pelvis',g,0,LEN.hipY+0.02,0),sp=add('spine',pe,0,0.105,0),ch=add('chest',sp,0,0.215,0),ne=add('neck',ch,0,0.262,0.004),he=add('head',ne,0,0.078,-0.004);
    [['L',-1],['R',1]].forEach(function(q){var k=q[0],s=q[1],u=add('up'+k,ch,s*LEN.shX,0.178,0),f=add('fo'+k,u,0,-LEN.upper,0);add('ha'+k,f,0,-LEN.fore,0);var t=add('th'+k,pe,s*LEN.hipX,-0.02,0),c=add('sh'+k,t,0,-LEN.thigh,0);add('ft'+k,c,0,-LEN.shin,0);});
    if(L.id==='bike'){add('hang',J.haL,0,0,0);add('worn',he,0,0,0);J.worn.visible=false;}
    if(L.id==='trad'&&topiMap){var tp=topiMap(0.118);tp.position.set(0,0.262,0.004);tp.scale.set(1,0.80,1.10);he.add(tp);}
    g.rotation.order='YXZ';return h;
  }
  function drop(h){h.g.traverse(function(o){if(o.isMesh&&o.material===mat)o.geometry.dispose();});if(h.g.parent)h.g.parent.remove(h.g);}

  /* ---- a two-bone reach: turn joint a (in its parent's space) and bend joint b so that the end meets the goal ---- */
  var _x,_u,_n,_m0,_m1,_v;
  function reach(a,b,l1,l2,goal,sign,hx,hy,hz){
    if(!_x){_x=new T.Vector3();_u=new T.Vector3();_n=new T.Vector3();_v=new T.Vector3();_m0=new T.Matrix4();_m1=new T.Matrix4();}
    _u.copy(goal).sub(a.position);var d=Math.min(l1+l2-0.002,Math.max(Math.abs(l1-l2)+0.02,_u.length()));_u.normalize();
    var c=(l1*l1+l2*l2-d*d)/(2*l1*l2),bend=sign*(Math.PI-Math.acos(Math.max(-1,Math.min(1,c))));b.rotation.set(bend,0,0);
    _v.set(0,(-l1-l2*Math.cos(bend))/d,-l2*Math.sin(bend)/d).normalize();_x.set(1,0,0);_n.crossVectors(_x,_v);_m0.makeBasis(_x,_v,_n);
    _x.set(hx,hy,hz);_x.addScaledVector(_u,-_x.dot(_u)).normalize();_n.crossVectors(_x,_u);_m1.makeBasis(_x,_u,_n);
    _m0.transpose();_m1.multiply(_m0);a.quaternion.setFromRotationMatrix(_m1);
  }
  function smooth(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);}
  function mix(a,b,k){return a+(b-a)*k;}
  /* ---- one step. length: how far one full step (left and right) carries you at this speed; down: the part of it a foot is on the ground ---- */
  function gait(v){var r=smooth(2.7,4.3,v);return {run:r,length:mix(0.62+0.42*v,1.02+0.40*v,r),down:mix(0.60-0.03*Math.min(v,3),mix(0.36,0.27,smooth(4.5,7.5,v)),r)};}
  /* where a foot is at moment u of its step: z ahead of the hip, y above the ground, tilt of the sole */
  function foot(u,a,d,r,o){
    u-=Math.floor(u);
    if(u<d){var s=u/d,e=Math.max(0,(s-0.62)/0.38);o.z=a*(1-2*s);o.y=0.105*e*e;o.tilt=0.30*(1-r)*Math.max(0,1-s*5)-0.85*e*e;}
    else{var w=(u-d)/(1-d),k=w*w*(3-2*w),up=Math.sin(Math.PI*Math.pow(w,mix(0.80,0.62,r)));o.z=-a+2*a*mix(w,k,0.75)+Math.sin(w*Math.PI)*0.05*r;o.y=mix(0.105*(1-w)*(1-w),0.105*(1-w),r)+up*mix(0.085,0.30,r);o.tilt=mix(-0.85*(1-w)*(1-w)+0.30*w*w*(1-r),-1.25*(1-smooth(0.15,0.95,w)),r);}
    return o;
  }
  var _f={},_g;
  function set(j,x,y,z,k){j.rotation.x+=(x-j.rotation.x)*k;j.rotation.y+=(y-j.rotation.y)*k;j.rotation.z+=(z-j.rotation.z)*k;}
  /* p: {v speed, back, air (0..1), vy, turn (-1..1), kind:'foot'|'boat'|'wheels'|'wing'|'ride', pull, fold, hands:[left,right] goals in the chest's parent... , wave} */
  function move(h,p,dt){
    var J=h.J,s=h.s,L=h.L,w=L.walk,k=Math.min(1,dt*12),q=Math.min(1,dt*7),i;_g=_g||new T.Vector3();s.t+=dt;var t=s.t,kind=p.kind||'foot',breath=Math.sin(t*1.7);
    var v=Math.abs(p.v||0);s.v+=(v-s.v)*Math.min(1,dt*14);v=s.v;s.turn+=((p.turn||0)-s.turn)*q;var acc=((p.v||0)-(s.pv||0))/Math.max(dt,0.001);s.pv=p.v||0;s.acc=(s.acc||0)+(Math.max(-8,Math.min(8,acc))-(s.acc||0))*Math.min(1,dt*5);
    s.air+=((p.air||0)-s.air)*Math.min(1,dt*14);
    if(J.worn){J.worn.visible=kind!=='foot';J.hang.visible=kind==='foot';}
    if(kind!=='foot'){sit(h,p,dt,t,breath);return;}
    var G=gait(v),on=smooth(0.12,0.75,v),r=G.run,a=G.length*G.down/2,dir=(p.v||0)<0?-1:1;s.ph+=dir*Math.abs(p.v||0)*dt/G.length;var ph=s.ph,tau=6.2832;
    /* hips: over the standing foot when you walk, a spring when you run */
    var mid=Math.cos(2*tau*(ph-G.down/2)),bob=on*mix(-0.030+0.016*w.bounce*mid,-0.075-0.040*w.bounce*mid,r),drop=(1-on)*0.006*breath-s.air*0.02;
    J.pelvis.position.y=LEN.hipY+0.02+bob+drop;J.pelvis.position.x=on*(1-r)*w.sway*Math.sin(tau*(ph-0.07))*-1;
    var leanF=-(on*(0.03+0.05*r+0.022*v*r*0.8)+s.acc*0.012)+w.lean*0.5,side=-s.turn*on*(0.05+0.02*v);
    set(J.pelvis,leanF*0.35,on*mix(0.10,0.16,r)*Math.sin(tau*ph+1.57)*-1,on*(1-r)*w.sway*0.9*Math.sin(tau*(ph-0.07))+side,1);
    set(J.spine,leanF*0.5+0.012*breath*(1-on),on*0.08*Math.sin(tau*ph+1.57),-J.pelvis.rotation.z*0.8,1);set(J.chest,leanF*0.5+0.018*breath*(1-on)+w.lean*0.5,on*mix(0.13,0.24,r)*Math.sin(tau*ph+1.57)+s.turn*0.05,-J.pelvis.rotation.z*0.25+side*0.4,1);
    set(J.neck,-leanF*0.6,-J.chest.rotation.y*0.4,0,1);set(J.head,-leanF*0.5+0.02*Math.sin(t*0.6)*(1-on),-J.chest.rotation.y*0.5+s.turn*0.22+(1-on)*0.24*Math.sin(t*0.37)*Math.sin(t*0.23),0,q);
    /* legs: feet first, then the knees follow */
    for(i=0;i<2;i++){var n=i?'R':'L',sd=i?1:-1;foot(ph+(i?0.5:0),a,G.down,r,_f);
      var st=(L.idle==='cool'||L.idle==='hip'?0.045:0.015),fz=_f.z*on+(1-on)*(sd<0?st:-st*0.6),fy=_f.y*on,ti=_f.tilt*on;
      if(s.air>0.01){fz=mix(fz,sd<0?0.24:-0.10,s.air);fy=mix(fy,sd<0?0.26:0.12,s.air);ti=mix(ti,-0.5,s.air);}
      if(p.ground&&s.air<0.5)fy+=Math.max(-0.16,Math.min(0.22,p.ground(sd*LEN.hipX,fz)))*(1-s.air);
      var spread=(1-on)*(L.idle==='cool'?0.075:L.idle==='hip'||L.idle==='helmet'?0.06:0.025)-on*0.035;
      _g.set(sd*(LEN.hipX+spread)-J.pelvis.position.x,LEN.foot+fy-J.pelvis.position.y,-fz);_g.applyEuler(_inv(J.pelvis.rotation));
      reach(J['th'+n],J['sh'+n],LEN.thigh,LEN.shin,_g,-1,1,0,sd*mix(0.16,0.04,on));
      J['ft'+n].rotation.set(-J['sh'+n].rotation.x-tiltOf(J['th'+n])-J.pelvis.rotation.x+ti,sd*-0.10*(1-on),0);}
    /* arms swing against the legs */
    var amp=mix(w.arm,0.95,r)*on,el=mix(0.18+0.25*on,1.62,r);
    for(i=0;i<2;i++){n=i?'R':'L';sd=i?1:-1;var c=Math.cos(tau*(ph+(i?0.5:0)));
      var hold=L.idle==='helmet'&&!i?0.35:1,ax=(-c*amp*hold+0.06*r)*(1-s.air)+s.air*0.7,ez=sd*(w.out+0.03+s.air*0.75+0.01*breath),fx=(el+Math.max(0,-c)*0.35*amp)*hold+s.air*0.5;
      if(on<0.98||L.idle==='straps'&&r<0.5)ax=idleArm(h,i,sd,ax,ez,fx,L.idle==='straps'?Math.max(1-on,(1-r)*0.999):1-on,k,breath,t);
      else{set(J['up'+n],ax,sd*-0.12*r,ez,k*1.6>1?1:k*1.6);set(J['fo'+n],fx,0,sd*-0.35*r,k*1.6>1?1:k*1.6);set(J['ha'+n],0.15,0,0,k);}
    }
    if(p.wave>0)wave(h,p.wave,t);
  }
  function tiltOf(j){return Math.atan2(2*(j.quaternion.w*j.quaternion.x+j.quaternion.y*j.quaternion.z),1-2*(j.quaternion.x*j.quaternion.x+j.quaternion.y*j.quaternion.y));}
  var _e;function _inv(r){_e=_e||new T.Euler();_e.set(-r.x,-r.y,-r.z,'ZYX');return _e;}
  /* how each one stands: [shoulder x,y,z, elbow x,y,z] for the left and the right arm */
  var STAND={cool:[[-0.10,0.30,-0.22,0.62,0,0.55],[-0.10,-0.30,0.22,0.62,0,-0.55]],calm:[[0.42,-0.55,-0.05,1.18,0,0.55],[0.46,0.55,0.05,1.12,0,-0.60]],straps:[[0.50,-0.35,-0.16,2.12,0,0.25],[0.50,0.35,0.16,2.12,0,-0.25]],
    hip:[[0.02,0,-0.14,0.22,0,0],[-0.42,-0.35,0.62,1.25,0,-0.75]],helmet:[[0.02,0,-0.20,0.18,0,0],[-0.30,-0.40,0.55,1.35,0,-0.70]],beads:[[0.30,-0.50,-0.06,1.20,0,0.55],[0.55,0.45,0.08,1.45,0,-0.50]]};
  function idleArm(h,i,sd,ax,ez,fx,m,k,b,t){var A=STAND[h.L.idle][i],n=i?'R':'L',J=h.J,j=Math.min(1,k*0.9),live=h.L.idle==='beads'&&i?Math.sin(t*2.2)*0.05:0;
    set(J['up'+n],mix(ax,A[0]+b*0.012,m),A[1]*m,mix(ez,A[2],m),j);set(J['fo'+n],mix(fx,A[3]+live,m),0,A[5]*m,j);set(J['ha'+n],mix(0.15,h.L.idle==='calm'?0.3:0.1,m)+live*2,0,0,j);return ax;}
  function wave(h,a,t){ /* namaste: both palms together in front of the chest, a small bow */
    var J=h.J,m=smooth(0,1,Math.min(1,a*3)),i,n,sd;m=Math.min(m,h.s.wv=Math.min(1,(h.s.wv||0)+0.07));if(a<0.05)h.s.wv=0;
    _q0=_q0||new T.Quaternion();_q1=_q1||new T.Quaternion();
    for(i=J.hang?1:0;i<2;i++){n=i?'R':'L';sd=i?1:-1;   /* the biker's other hand holds the helmet */
      var u=J['up'+n],f=J['fo'+n];u.updateMatrix();f.updateMatrix();_g.set(0,-LEN.fore,0).applyMatrix4(f.matrix).applyMatrix4(u.matrix);
      _g.x=mix(_g.x,sd*0.024,m);_g.y=mix(_g.y,-0.015,m);_g.z=mix(_g.z,-0.235,m);reach(u,f,LEN.upper,LEN.fore,_g,1,1,sd*0.9*m,0);_q0.copy(u.quaternion).multiply(f.quaternion).invert();_e=_e||new T.Euler();_e.set(Math.PI-0.12,0,0,'XYZ');_q1.setFromEuler(_e);J['ha'+n].quaternion.slerp(_q0.multiply(_q1),m);}
    J.chest.rotation.x-=0.06*m;J.neck.rotation.x-=0.12*m;}
  var _q0,_q1;
  /* sitting: in a boat, on a motorbike, under a wing, in the saddle. goals for hands and feet are given in the figure's own space */
  function sit(h,p,dt,t,b){
    var J=h.J,s=h.s,k=Math.min(1,dt*9),kind=p.kind,i,n,sd,lean=p.lean||0;J.pelvis.position.x=0;J.pelvis.position.y=p.seat===undefined?LEN.hipY+0.02:p.seat;
    set(J.pelvis,lean*0.35,p.twist||0,p.roll||0,k);set(J.spine,lean*0.45+0.01*b,0,0,k);set(J.chest,lean*0.35+0.014*b,-(p.twist||0)*0.5,-(p.roll||0)*0.6,k);set(J.neck,-lean*0.45,0,0,k);set(J.head,-lean*0.6,(p.turn||0)*0.3,0,k);
    h.g.updateMatrixWorld(true);_m2=_m2||new T.Matrix4();_m3=_m3||new T.Matrix4();_m3.copy(h.g.matrixWorld).invert();
    for(i=0;i<2;i++){n=i?'R':'L';sd=i?1:-1;
      if(p.feet){_g.copy(p.feet[i]);_m2.multiplyMatrices(_m3,J.pelvis.matrixWorld).invert();_g.applyMatrix4(_m2);reach(J['th'+n],J['sh'+n],LEN.thigh,LEN.shin,_g,-1,1,0,sd*(p.open||0));J['ft'+n].rotation.set(-J['sh'+n].rotation.x-tiltOf(J['th'+n])-J.pelvis.rotation.x+(p.heel||0),0,0);}
      if(p.hands){_g.copy(p.hands[i]);_m2.multiplyMatrices(_m3,J.chest.matrixWorld).invert();_g.applyMatrix4(_m2);reach(J['up'+n],J['fo'+n],LEN.upper,LEN.fore+0.05,_g,1,1,sd*(p.elbow===undefined?0.35:p.elbow),0);J['ha'+n].rotation.set(0.25,0,0);}
    }
  }
  var _m2,_m3;
  return {init:init,make:make,drop:drop,move:move,reach:reach,gait:gait,foot:foot,looks:LOOKS,look:look,LEN:LEN,smooth:smooth};
})();
