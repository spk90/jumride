/* THE POKHARA BUILDING KIT: painted concrete houses with balconies, flat roofs, tanks, signs, wires and parked bikes.
   What a street in Pokhara is made of was learned from photos; every shape, name and picture here is our own.
   TOWN.mine(x,y) says which houses use it: for now only the street at Hallan Chowk, until the owner approves the look.
   TOWN.house() writes one house into plain lists of numbers; the game turns them into a few meshes for each piece of map. */
window.TOWN=(function(){
  var T,H={},M=null,AREA=[22,500,135];   /* middle and radius of the street that is done */
  function rnd(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
  function canvas(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  function pick(r,a){return a[Math.floor(r()*a.length)];}
  var FONT='"Noto Sans Devanagari","Nirmala UI","Kohinoor Devanagari",Mangal,sans-serif';

  /* ---------- pictures ---------- */
  /* walls: 8 x 8 squares of 3 m. The top two rows are shops, five rows of windows, the last row is plain stuff.
     Alpha says how much of the wall paint shows: 1 = all of it, 0.5 = none (glass, wood, metal keep their own colour). */
  var PLAIN={plaster:0,cement:1,brick:2,tile:3,rust:4,tin:5,roof:6,door:7};
  function wallPictures(S){
    var W=S*8,cv=canvas(W,W),mk=canvas(W,W),gl=canvas(W/2,W/2),x=cv.getContext('2d',{willReadFrequently:true}),m=mk.getContext('2d',{willReadFrequently:true}),e=gl.getContext('2d'),r=rnd(5),i,j,k,U=S/3;   /* U: one metre */
    e.scale(0.5,0.5);e.fillStyle='#000';e.fillRect(0,0,W,W);x.fillStyle='#ece9e2';x.fillRect(0,0,W,W);m.fillStyle='#fff';m.fillRect(0,0,W,W);
    for(i=0;i<9000;i++){x.fillStyle=r()<0.55?'rgba(92,80,66,.05)':'rgba(255,255,255,.09)';x.fillRect(r()*W,r()*W,1+r()*S*0.06,1+r()*S*0.09);}
    function own(X,Y,w,h){m.fillStyle='#000';m.fillRect(X,Y,w,h);}
    function solid(c,X,Y,w,h){x.fillStyle=c;x.fillRect(X,Y,w,h);own(X,Y,w,h);}
    function streaks(X,Y,w,n,len){for(var q=0;q<n;q++){var a=X+r()*w,l=len*(0.3+r()*0.7),g=x.createLinearGradient(0,Y,0,Y+l);g.addColorStop(0,'rgba(50,46,40,'+(0.10+r()*0.22).toFixed(2)+')');g.addColorStop(1,'rgba(50,46,40,0)');x.fillStyle=g;x.fillRect(a,Y,1+r()*U*0.09,l);}}
    function glass(X,Y,w,h,curtain,light){
      var g=x.createLinearGradient(X,Y,X+w*0.6,Y+h);g.addColorStop(0,'#7d95a6');g.addColorStop(0.45,'#34434f');g.addColorStop(1,'#1f2a33');x.fillStyle=g;x.fillRect(X,Y,w,h);own(X,Y,w,h);
      x.fillStyle='rgba(205,225,238,.20)';x.beginPath();x.moveTo(X+w*0.15,Y);x.lineTo(X+w*0.42,Y);x.lineTo(X+w*0.12,Y+h);x.lineTo(X,Y+h);x.lineTo(X,Y+h*0.5);x.fill();
      if(curtain){x.fillStyle=curtain;x.globalAlpha=0.62;x.fillRect(X,Y,w*0.24,h);x.fillRect(X+w*0.78,Y,w*0.22,h);x.globalAlpha=1;for(var q=0;q<5;q++){x.fillStyle='rgba(0,0,0,.14)';x.fillRect(X+q*w*0.05,Y,w*0.015,h);x.fillRect(X+w*0.79+q*w*0.045,Y,w*0.015,h);}}
      if(light){var o=e.createLinearGradient(0,Y,0,Y+h);o.addColorStop(0,'#ffd08a');o.addColorStop(1,'#b8702e');e.fillStyle=o;e.fillRect(X,Y,w,h);}
    }
    function frame(c,X,Y,w,h,t,bars,cross){solid(c,X-t,Y-t,w+2*t,t);solid(c,X-t,Y+h,w+2*t,t);solid(c,X-t,Y,t,h);solid(c,X+w,Y,t,h);
      e.fillStyle='#000';for(var q=1;q<bars;q++){solid(c,X+w*q/bars-t/2,Y,t,h);e.fillRect(X+w*q/bars-t/2,Y,t,h);}if(cross){solid(c,X,Y+h*cross,w,t*0.8);e.fillRect(X,Y+h*cross,w,t*0.8);}}
    function sunshade(X,Y,w){x.fillStyle='rgba(20,16,12,.34)';x.fillRect(X-U*0.1,Y,w+U*0.2,U*0.20);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(X-U*0.14,Y-U*0.09,w+U*0.28,U*0.05);x.fillStyle='rgba(60,50,42,.40)';x.fillRect(X-U*0.14,Y-U*0.04,w+U*0.28,U*0.05);}
    /* windows */
    var WOOD=['#5d3a22','#6e4527','#4a2d1c'],ALU=['#d9dcdc','#c3c8ca','#5b4a3c'],CUR=['#c9b48a','#a9554a','#d8d2c2','#6f8fa6',null,null];
    for(j=2;j<7;j++)for(i=0;i<8;i++){
      var X=i*S,Y=j*S,lit=(i*5+j*3)%7<3,cur=CUR[(i*3+j)%6],wx,wy,w,h;
      x.fillStyle='rgba(70,60,50,.16)';x.fillRect(X,Y+S-U*0.10,S,U*0.03);
      if(j===2){ /* sliding window in a metal frame */
        w=U*(i%3===0?2.1:1.6);h=U*1.35;wx=X+(S-w)/2;wy=Y+U*0.75;glass(wx,wy,w,h,cur,lit);frame(ALU[i%3],wx,wy,w,h,U*0.055,i%3===0?3:2);sunshade(wx,wy-U*0.06,w);
      }else if(j===3){ /* wood, three wings, iron bars */
        w=U*1.75;h=U*1.45;wx=X+(S-w)/2;wy=Y+U*0.7;glass(wx,wy,w,h,cur,lit);frame(WOOD[i%3],wx,wy,w,h,U*0.09,3,0.3);x.fillStyle='rgba(30,30,32,.8)';for(k=1;k<10;k++)if(i%2)x.fillRect(wx+w*k/10,wy,U*0.018,h);sunshade(wx,wy-U*0.1,w);
      }else if(j===4){ /* a door to the balcony and a window beside it */
        w=U*0.85;h=U*2.15;wx=X+U*0.28;wy=Y+S-U*0.12-h;solid(WOOD[(i+1)%3],wx,wy,w,h);x.fillStyle='rgba(0,0,0,.22)';x.fillRect(wx+w*0.14,wy+h*0.08,w*0.72,h*0.36);x.fillRect(wx+w*0.14,wy+h*0.52,w*0.72,h*0.38);x.fillStyle='#caa24a';x.fillRect(wx+w*0.84,wy+h*0.5,U*0.05,U*0.09);
        if(i%3===0){glass(wx+w*0.14,wy+h*0.08,w*0.72,h*0.4,cur,lit);}
        var w2=U*1.15,h2=U*1.25,x2=X+U*1.5;glass(x2,wy,w2,h2,cur,lit);frame(i%2?WOOD[i%3]:ALU[i%2],x2,wy,w2,h2,U*0.06,2);
      }else if(j===5){ /* two small windows, a pipe, an air conditioner */
        [0.3,1.75].forEach(function(o,q){var w=U*0.95,h=U*1.2,wx=X+U*o,wy=Y+U*0.85;glass(wx,wy,w,h,q?cur:null,lit&&q);frame(ALU[(i+q)%3],wx,wy,w,h,U*0.05,2);sunshade(wx,wy-U*0.05,w);streaks(wx,wy+h,w,5,U*0.8);});
        if(i%4===1){solid('#e4e2da',X+U*0.35,Y+U*2.25,U*0.8,U*0.5);x.fillStyle='#8d8f8c';x.beginPath();x.arc(X+U*0.62,Y+U*2.5,U*0.19,0,7);x.fill();}
        if(i%3===0)solid('#8e8b84',X+U*1.45,Y,U*0.08,S);
      }else{ /* a wide glass front, green or blue */
        w=U*2.6;h=U*2.0;wx=X+U*0.2;wy=Y+U*0.5;glass(wx,wy,w,h,null,lit);x.fillStyle=i%2?'rgba(40,120,110,.35)':'rgba(40,90,150,.35)';x.fillRect(wx,wy,w,h);frame('#b9bfc1',wx,wy,w,h,U*0.045,4,0.5);
      }
      streaks(X,Y+S*0.02,S,9,S*0.55);
    }
    /* shops: 16 different ones, seen from the street */
    var CLOTH=['#b8322f','#d99a2b','#2f6a8f','#7b3f86','#3e8653','#d5632f','#e6dfd0','#23374f','#c65f86','#2c2c30'];
    for(j=0;j<2;j++)for(i=0;i<8;i++){
      X=i*S;Y=j*S;k=j*8+i;var L=U*0.14,I=S-2*L,top=U*0.32,ht=S-top;
      solid('#77716a',X,Y,S,S);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(X+S-L*0.4,Y,L*0.4,S);
      if(k%5===2){ /* shutter down */
        for(var a=0;a<22;a++){x.fillStyle=['#6d8791','#8b8f92','#4f7d6d'][k%3];x.fillRect(X+L,Y+top+a*ht/22,I,ht/22);x.fillStyle='rgba(255,255,255,.20)';x.fillRect(X+L,Y+top+a*ht/22,I,ht/66);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(X+L,Y+top+(a+0.82)*ht/22,I,ht/110);}
        streaks(X+L,Y+top,I,12,ht);continue;}
      var g=x.createLinearGradient(0,Y+top,0,Y+S);g.addColorStop(0,'#5a4a3a');g.addColorStop(0.3,'#2f2720');g.addColorStop(1,'#16120f');x.fillStyle=g;x.fillRect(X+L,Y+top,I,ht);   /* the dark inside */
      x.fillStyle='rgba(255,226,170,.85)';x.fillRect(X+S*0.3,Y+top+U*0.10,S*0.4,U*0.045);
      var ty=k%4,q,p;
      if(ty===0){ /* clothes on three rails */
        for(p=0;p<2;p++){x.fillStyle='#8b8b88';x.fillRect(X+L,Y+top+U*(0.25+p*1.15),I,U*0.03);for(q=0;q<15;q++){var cw=I/15,hh=U*(0.75+r()*0.35);x.fillStyle=pick(r,CLOTH);x.beginPath();x.moveTo(X+L+q*cw,Y+top+U*(0.36+p*1.15));x.lineTo(X+L+(q+0.5)*cw,Y+top+U*(0.27+p*1.15));x.lineTo(X+L+(q+1)*cw,Y+top+U*(0.36+p*1.15));x.lineTo(X+L+(q+0.96)*cw,Y+top+U*(0.3+p*1.15)+hh);x.lineTo(X+L+(q+0.04)*cw,Y+top+U*(0.3+p*1.15)+hh);x.fill();x.fillStyle='rgba(0,0,0,.20)';x.fillRect(X+L+(q+0.7)*cw,Y+top+U*(0.38+p*1.15),cw*0.26,hh*0.9);}}
      }else if(ty===1){ /* shelves full of small things */
        for(p=0;p<6;p++){var sy=Y+top+U*(0.55+p*0.36);x.fillStyle='#7d6a52';x.fillRect(X+L,sy,I,U*0.03);for(q=0;q<26;q++){var bw=I/26,bh=U*(0.10+r()*0.19);x.fillStyle=pick(r,['#c8452f','#e4b43c','#e9e4d6','#3b78a8','#5b9a55','#d77a3a','#8a4b7c','#f0efe9']);x.fillRect(X+L+q*bw,sy-bh,bw*0.86,bh);}}
        solid('#8a7a62',X+L,Y+S-U*0.55,I*0.62,U*0.55);x.fillStyle='rgba(180,210,225,.4)';x.fillRect(X+L+U*0.06,Y+S-U*0.5,I*0.55,U*0.2);
      }else if(ty===2){ /* tea and food: a table, a stove, a lamp */
        x.fillStyle='#7c5b3a';x.fillRect(X+L,Y+top+U*0.3,I,U*0.9);for(q=0;q<7;q++){x.fillStyle=pick(r,['#d9cfb8','#a6472e','#5b7f9b','#d8a53d']);x.fillRect(X+L+U*0.1+q*U*0.37,Y+top+U*0.42,U*0.27,U*0.36);}
        x.fillStyle='#b8bcbc';x.fillRect(X+L+U*0.15,Y+S-U*0.95,U*1.1,U*0.08);x.fillStyle='#5e5148';x.fillRect(X+L+U*0.2,Y+S-U*0.87,U*1.0,U*0.87);x.fillStyle='#c9cdcd';x.beginPath();x.arc(X+L+U*0.5,Y+S-U*1.02,U*0.2,Math.PI,0);x.fill();x.fillRect(X+L+U*0.85,Y+S-U*1.18,U*0.25,U*0.22);
        x.fillStyle='#b23a2c';x.fillRect(X+L+U*1.65,Y+S-U*0.62,U*0.42,U*0.07);x.fillRect(X+L+U*1.65,Y+S-U*1.0,U*0.06,U*1.0);x.fillRect(X+L+U*2.0,Y+S-U*0.6,U*0.05,U*0.6);x.fillStyle='#ffe6a8';x.beginPath();x.arc(X+S*0.6,Y+top+U*0.3,U*0.09,0,7);x.fill();
      }else{ /* a glass door and a window with things in it */
        glass(X+L,Y+top,I,ht,null,false);x.fillStyle='rgba(255,214,140,.34)';x.fillRect(X+L,Y+top,I,ht);frame('#a8aeb0',X+L+U*0.05,Y+top+U*0.05,I-U*0.1,ht-U*0.1,U*0.05,3);for(q=0;q<9;q++){x.fillStyle=pick(r,CLOTH);x.fillRect(X+L+U*0.15+(q%3)*U*0.24,Y+S-U*(0.5+Math.floor(q/3)*0.45),U*0.18,U*0.3);}}
      e.globalAlpha=0.7;e.drawImage(cv,X+L,Y+top,I,ht,X+L,Y+top,I,ht);e.globalAlpha=1;
    }
    /* plain stuff */
    Y=7*S;for(i=0;i<8;i++)if(i)own(i*S,Y,S,S);
    x.fillStyle='#a19d95';x.fillRect(S,Y,S,S);x.save();x.beginPath();x.rect(S,Y,S,S);x.clip();for(k=0;k<90;k++){var px=S+r()*S,py=Y+r()*S,pr=U*(0.15+r()*0.6),pg=x.createRadialGradient(px,py,0,px,py,pr),pc=r()<0.5?'70,66,60':'214,210,200';pg.addColorStop(0,'rgba('+pc+',.13)');pg.addColorStop(1,'rgba('+pc+',0)');x.fillStyle=pg;x.fillRect(px-pr,py-pr,pr*2,pr*2);}for(k=0;k<1500;k++){x.fillStyle=r()<0.5?'rgba(60,58,54,.12)':'rgba(230,228,220,.12)';x.fillRect(S+r()*S,Y+r()*S,1.5,1.5);}x.restore();x.fillStyle='rgba(60,56,50,.16)';x.fillRect(S,Y+S*0.02,S,1.5);streaks(S,Y,S,8,S*0.8);
    x.fillStyle='#b9aa9a';x.fillRect(2*S,Y,S,S);for(j=0;j<27;j++)for(k=-1;k<13;k++){var b=150+r()*46|0;x.save();x.beginPath();x.rect(2*S,Y,S,S);x.clip();x.fillStyle='rgb('+b+','+(b*0.56|0)+','+(b*0.42|0)+')';x.fillRect(2*S+k*S/12+(j%2)*S/24,Y+j*S/27,S/12-1.6,S/27-1.6);x.restore();}
    for(j=0;j<12;j++)for(k=0;k<12;k++){x.fillStyle=(j+k)%2?'#d9d8d2':'#5a6064';x.fillRect(3*S+k*S/12,Y+j*S/12,S/12,S/12);}
    for(i=4;i<6;i++){for(k=0;k<40;k++){var s=0.5+0.5*Math.sin(k/40*Math.PI*2*10);x.fillStyle=i===4?'rgb('+(118+s*56|0)+','+(82+s*42|0)+','+(62+s*32|0)+')':'rgb('+(150+s*70|0)+','+(156+s*70|0)+','+(160+s*70|0)+')';x.fillRect(i*S+k*S/40,Y,S/40+1,S);}
      for(k=0;k<(i===4?90:26);k++){x.fillStyle=i===4?(r()<0.5?'rgba(196,190,182,.30)':'rgba(96,46,24,.36)'):'rgba(140,78,44,.34)';x.fillRect(i*S+r()*S*0.9,Y+r()*S*0.8,U*(0.05+r()*0.3),U*(0.1+r()*0.8));}for(k=1;k<3;k++){x.fillStyle='rgba(30,24,20,.35)';x.fillRect(i*S,Y+k*S/3,S,2);}}
    m.fillStyle='#fff';m.fillRect(5*S,Y,S,S);   /* tin sheets can be painted */
    x.fillStyle='#8f8b83';x.fillRect(6*S,Y,S,S);for(k=0;k<260;k++){x.fillStyle=r()<0.5?'rgba(52,50,46,.13)':'rgba(206,200,188,.13)';x.beginPath();x.arc(6*S+r()*S,Y+r()*S,U*(0.05+r()*0.35),0,7);x.fill();}
    x.fillStyle='#4e3421';x.fillRect(7*S,Y,S,S);x.fillStyle='#2f2119';for(k=0;k<4;k++)x.fillRect(7*S+S*0.08+k*S*0.23,Y+S*0.08,S*0.17,S*0.84);
    /* put the two together */
    var A=x.getImageData(0,0,W,W),B=m.getImageData(0,0,W,W).data,D=A.data;for(k=3;k<D.length;k+=4)D[k]=128+(B[k-3]>>1);
    var t=new T.DataTexture(new Uint8Array(D.buffer),W,W,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true;
    var n=new T.CanvasTexture(gl);n.flipY=false;n.colorSpace=T.SRGBColorSpace;
    return [t,n];
  }
  /* things you can see through: railings, washing, plants, iron rods. Eight rows; each is 4 m wide and repeats */
  var CUT={bars:0,posts:1,cross:2,pipes:3,wash:4,plants:5,rods:6,goods:7};
  function cutPicture(){
    var cv=canvas(1024,1024),x=cv.getContext('2d'),r=rnd(8),i,k,C=['#c23a34','#e7e3d8','#2f6da0','#e0a53a','#4b8a5c','#7e4a8c','#27303a','#d77f9b','#9db7c8'];
    function rail(y,a){x.fillStyle=a||'#fff';x.fillRect(0,y,1024,9);}
    rail(8);rail(112);for(i=0;i<32;i++)x.fillRect(i*32+12,8,7,110);
    rail(138);rail(240);x.fillStyle='#fff';for(i=0;i<18;i++){var X=(i+0.5)*1024/18;x.beginPath();x.ellipse(X,176,13,20,0,0,7);x.ellipse(X,214,17,24,0,0,7);x.fill();x.fillRect(X-7,144,14,98);}
    rail(264);rail(368);x.strokeStyle='#fff';x.lineWidth=6;for(i=0;i<16;i++){x.beginPath();x.moveTo(i*64,270);x.lineTo(i*64+64,370);x.moveTo(i*64+64,270);x.lineTo(i*64,370);x.stroke();}
    for(k=0;k<3;k++)rail(394+k*40);for(i=0;i<5;i++){x.fillStyle='#fff';x.fillRect(i*204.8+4,394,11,106);}
    x.fillStyle='#555';x.fillRect(0,516,1024,3);
    for(i=0;i<17;i++){var X2=10+i*60,w=34+r()*18,h=50+r()*58;x.fillStyle=C[(i*5+3)%9];if(i%3===0){x.fillRect(X2,518,w,h);x.fillStyle='rgba(255,255,255,.25)';x.fillRect(X2,518+h*0.7,w,6);}
      else if(i%3===1){x.beginPath();x.moveTo(X2+8,518);x.lineTo(X2+w-8,518);x.lineTo(X2+w+7,544);x.lineTo(X2+w-3,552);x.lineTo(X2+w-7,544);x.lineTo(X2+w-7,518+h*0.8);x.lineTo(X2+7,518+h*0.8);x.lineTo(X2+7,544);x.lineTo(X2+3,552);x.lineTo(X2-7,544);x.fill();}
      else{x.fillRect(X2,518,w,12);x.fillRect(X2,518,w*0.42,h);x.fillRect(X2+w*0.58,518,w*0.42,h);}}
    for(i=0;i<9;i++){var X3=30+i*114;x.fillStyle=['#9c4f2f','#7b3f28','#b9b4a8'][i%3];x.beginPath();x.moveTo(X3-4,726);x.lineTo(X3+54,726);x.lineTo(X3+46,765);x.lineTo(X3+4,765);x.fill();
      for(k=0;k<120;k++){var a=r()*6.28,d=Math.sqrt(r())*44;x.fillStyle=k>84&&i%2?['#d2417a','#c9372f','#e58f2c'][i%3]:['#3f6b33','#557f3d','#2f5529'][k%3];x.beginPath();x.ellipse(X3+25+Math.cos(a)*d,698+Math.sin(a)*d*0.62,7,4,a,0,7);x.fill();}}
    x.fillStyle='#fff';for(i=0;i<20;i++){x.fillRect(i*51+10+r()*14,776+r()*30,5,118);}
    for(i=0;i<26;i++){x.fillStyle=C[(i*4+1)%9];var h3=70+r()*42;x.fillRect(i*39.4,904,36,h3);x.fillStyle='rgba(0,0,0,.18)';x.fillRect(i*39.4+25,904,11,h3);x.fillStyle='rgba(255,255,255,.2)';x.fillRect(i*39.4+3,904+h3*0.3,20,5);}
    var t=new T.CanvasTexture(cv);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=4;return t;
  }
  /* made-up shops; the owner checks the Nepali */
  var SIGNS=[['मोबाइल पसल','Two Bars Mobile','#1d4f91','#ffffff'],['जुत्ता पसल','Left & Right Shoes','#b32d25','#ffffff'],['कपडा पसल','Blue Thread Clothes','#f3efe4','#1f4f8f'],['औषधि पसल','Green Lane Pharmacy','#ffffff','#178048'],
    ['चिया नास्ता','Second Cup Tea','#2c6b3a','#fff3c9'],['खाजा घर','Hot Plate Snacks','#e2b32e','#7a1a12'],['मोमो','Steam Lid Momo','#a3241f','#ffe28a'],['सिलाई केन्द्र','Straight Stitch Tailor','#5b2d74','#ffe9b5'],
    ['किताब पसल','Dog-Ear Books','#40265e','#ffe08a'],['फलफूल पसल','Ripe Today Fruit','#e9742b','#ffffff'],['भाँडा पसल','Copper Pot Kitchenware','#f4f1e8','#a3241f'],['कफी','Red Oar Coffee','#0f5c60','#e9fff8'],
    ['होटल','Slow Buffalo Rooms','#17508a','#ffffff'],['ट्रेकिङ','Two Boots Trekking','#e8eef0','#12467e'],['साइकल भाडामा','Loose Chain Bikes','#23272e','#8fe0a0'],['सैलुन','Sharp Side Salon','#d9d9e4','#5a1f6b'],
    ['दूध दही','White Pail Dairy','#e6f2fa','#1d5c9a'],['हार्डवेयर','Bent Nail Hardware','#d8a12c','#241a10'],['फोटो स्टुडियो','Say Namaste Photos','#111418','#ffd54a'],['चश्मा पसल','Clear View Glasses','#ffffff','#b3261e'],
    ['पश्मिना','Warm Goat Shawls','#8a1f3d','#ffeef0'],['थाङ्का','Gold Line Thangka','#5b1f1c','#f4c542'],['किराना पसल','Corner General Store','#1f7a4d','#ffffff'],['मिठाई पसल','Sugar Thread Sweets','#f2c53d','#8a1f1a'],
    ['झोला पसल','Long Way Bags','#c5531c','#fff6e6'],['घडी पसल','Half Past Watches','#20344f','#e9d9a4'],['कम्प्युटर','Loose Key Computers','#2b7fc3','#ffffff'],['प्याराग्लाइडिङ','High Thermal Flights','#1c86b8','#ffffff'],
    ['योग','Rooftop Yoga','#e8dff0','#5b3a86'],['लन्ड्री','Dry By Noon Laundry','#ffffff','#1c86b8'],['बेकरी','Yak & Crumb Bakery','#7a3b1d','#ffe9c2'],['भान्सा घर','Full Plate Kitchen','#9c1f1a','#ffffff']];
  function signPicture(){
    var cv=canvas(1024,2048),x=cv.getContext('2d'),r=rnd(3);x.textAlign='center';
    SIGNS.forEach(function(g,i){var X=(i%2)*512,Y=(i>>1)*128,f=i%3;x.fillStyle=g[2];x.fillRect(X,Y,512,128);
      if(f===0){x.fillStyle=g[3];x.globalAlpha=0.9;x.fillRect(X,Y+92,512,36);x.globalAlpha=1;}else if(f===1){x.fillStyle=g[3];x.globalAlpha=0.16;x.beginPath();x.arc(X+60,Y+64,46,0,7);x.arc(X+452,Y+64,46,0,7);x.fill();x.globalAlpha=1;}else{x.strokeStyle=g[3];x.lineWidth=5;x.strokeRect(X+7,Y+7,498,114);}
      x.fillStyle=g[3];var s=62;do{x.font='800 '+s+'px '+FONT;s-=2;}while(x.measureText(g[0]).width>440);x.fillText(g[0],X+256,Y+(f===0?68:66));
      if(f===0)x.fillStyle=g[2];s=30;do{x.font='700 '+s+'px system-ui,"Segoe UI",sans-serif';s-=1;}while(x.measureText(g[1]).width>460);x.fillText(g[1],X+256,Y+(f===0?120:107));
      for(var k=0;k<16;k++){x.fillStyle='rgba(40,34,28,'+(0.03+r()*0.07).toFixed(2)+')';x.fillRect(X+r()*500,Y,2+r()*9,128);}});
    var t=new T.CanvasTexture(cv);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
  }
  /* ---------- materials, made once ---------- */
  function mats(){
    if(M)return M;
    var p=wallPictures(H.phone?128:256),wall=new T.MeshLambertMaterial({vertexColors:true,map:p[0],emissive:0xffffff,emissiveMap:p[1],emissiveIntensity:0}),sg=signPicture();
    wall.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 wt=texture2D(map,vMapUv);float ink=clamp(wt.a*2.-1.,0.,1.);diffuseColor.rgb*=wt.rgb;')
      .replace('#include <color_fragment>','vec3 vc=vColor.rgb;float lum=max(vc.r,max(vc.g,vc.b));diffuseColor.rgb*=mix(vec3(lum),vc,ink);');};   /* bare things keep their colour but still get the darkening */
    wall.customProgramCacheKey=function(){return 'town';};
    M={wall:wall,cut:new T.MeshLambertMaterial({vertexColors:true,map:cutPicture(),alphaTest:0.45,side:T.DoubleSide}),
      sign:new T.MeshLambertMaterial({map:sg,emissive:0xffffff,emissiveMap:sg,emissiveIntensity:0.16,side:T.DoubleSide}),
      dark:new T.MeshBasicMaterial({color:0x0d0b0a,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-8}),
      bits:new T.MeshLambertMaterial({vertexColors:true}),bike:[bikeGeo(),scootGeo()],less:[farBike(0),farBike(1)],tank:tankGeos()};
    return M;
  }
  /* ---------- shapes ---------- */
  function list(){return {P:[],N:[],U:[],C:[],I:[]};}
  /* a face from four corners, seen from the front: bottom left, bottom right, top right, top left. col: [r,g,b]; lo, hi darken the bottom and the top */
  function face(o,a,b,c,d,n,u0,v0,u1,v1,col,lo,hi){
    var e=o.P.length/3,q=[a,b,c,d],i,k;lo=lo===undefined?1:lo;hi=hi===undefined?1:hi;
    for(i=0;i<4;i++){o.P.push(q[i][0],q[i][2],-(q[i][1]+H.S0));o.N.push(n[0],n[2]||0,-n[1]);k=i<2?lo:hi;o.C.push(col[0]*k,col[1]*k,col[2]*k);}
    o.U.push(u0,v1,u1,v1,u1,v0,u0,v0);o.I.push(e,e+1,e+2,e,e+2,e+3);   /* pictures count from the top */
  }
  function cell(i,j){var g=0.0016;return [i/8+g,j/8+g,(i+1)/8-g,(j+1)/8-g];}
  function rgb(h,k){var c=H.col.setHex(h);k=k||1;return [c.r*k,c.g*k,c.b*k];}
  /* one wall as a small ruler: at(u,out,y) = u metres along it, out metres in front of it */
  function ruler(a,b){var ex=b[0]-a[0],ey=b[1]-a[1],l=Math.hypot(ex,ey);ex/=l;ey/=l;var R={l:l,n:[ey,-ex],e:[ex,ey]};R.at=function(u,q,y){return [a[0]+ex*u+ey*q,a[1]+ey*u-ex*q,y];};return R;}
  function slab(o,R,u0,u1,q0,q1,y0,y1,col,kind,ends){ /* a box standing out from a wall */
    var c=cell(kind===undefined?PLAIN.plaster:kind,7),n=R.n,A=R.at;
    face(o,A(u0,q1,y0),A(u1,q1,y0),A(u1,q1,y1),A(u0,q1,y1),n,c[0],c[1],c[2],c[1]+(c[3]-c[1])*Math.min(1,(y1-y0)/3),col);
    face(o,A(u0,q1,y1),A(u1,q1,y1),A(u1,q0,y1),A(u0,q0,y1),[0,0,1],c[0],c[1],c[2],c[3],col);
    face(o,A(u0,q0,y0),A(u1,q0,y0),A(u1,q1,y0),A(u0,q1,y0),[0,0,-1],c[0],c[1],c[2],c[3],[col[0]*0.55,col[1]*0.55,col[2]*0.55]);
    if(ends!==false){var e=R.e;face(o,A(u1,q1,y0),A(u1,q0,y0),A(u1,q0,y1),A(u1,q1,y1),e,c[0],c[1],c[2],c[3],col,0.9,0.9);face(o,A(u0,q0,y0),A(u0,q1,y0),A(u0,q1,y1),A(u0,q0,y1),[-e[0],-e[1]],c[0],c[1],c[2],c[3],col,0.9,0.9);}
  }
  function strip(o,R,u0,u1,q,y0,y1,row,col,shift){var v0=row/8+0.004,v1=(row+1)/8-0.004;face(o,R.at(u0,q,y0),R.at(u1,q,y0),R.at(u1,q,y1),R.at(u0,q,y1),R.n,shift+u0/4,v0,shift+u1/4,v1,col);}
  function part(l){var g=H.part(l);g.userData.keep=true;return g;}
  function wheel(z,R){var t=new T.TorusGeometry(R-0.045,0.05,5,14);t.rotateY(Math.PI/2);var d=new T.CylinderGeometry(R*0.42,R*0.42,0.05,8);d.rotateZ(Math.PI/2);var s=new T.CylinderGeometry(R*0.9,R*0.9,0.012,10);s.rotateZ(Math.PI/2);return [[t,0x17171a,0,R,z,1,1,1],[d,0x9a9ca0,0,R,z,1,1,1],[s,0x4b4d52,0,R,z,1,1,1]];}
  /* a parked motorbike and a scooter, nose to -z. White parts take the paint of the bike */
  function bikeGeo(){var B=new T.BoxGeometry(1,1,1),S=new T.SphereGeometry(0.5,8,6),C=new T.CylinderGeometry(0.5,0.5,1,7);
    return part(wheel(-0.66,0.30).concat(wheel(0.62,0.30),[[S,0xffffff,0,0.86,-0.14,0.30,0.30,0.58],[B,0x2a2b30,0,0.84,0.34,0.25,0.09,0.66],[B,0x2a2b30,0,0.90,0.62,0.2,0.07,0.2],[B,0xffffff,0,0.74,0.62,0.17,0.16,0.42],[B,0x55585e,0,0.46,0.02,0.24,0.34,0.36],[C,0x7b7e84,0,0.60,-0.10,0.2,0.22,0.2],[B,0x2a2b30,0,0.66,-0.2,0.06,0.36,0.08,0,0.5],
      [C,0xa9adb3,0.09,0.62,-0.56,0.045,0.72,0.045,0,-0.42],[C,0xa9adb3,-0.09,0.62,-0.56,0.045,0.72,0.045,0,-0.42],[C,0x1d1d20,0,1.02,-0.42,0.04,0.68,0.04,0,0,Math.PI/2],[S,0xf4ecd2,0,0.90,-0.56,0.19,0.2,0.14],[B,0xffffff,0,0.65,-0.68,0.12,0.03,0.36],
      [C,0xb4b7bb,0.17,0.36,0.42,0.08,0.72,0.08,0,1.45],[S,0x1d1d20,0.25,1.19,-0.40,0.12,0.09,0.03],[S,0x1d1d20,-0.25,1.19,-0.40,0.12,0.09,0.03],[B,0xb3261e,0,0.62,0.90,0.17,0.13,0.02],[B,0xd0301f,0,0.78,0.86,0.14,0.05,0.04],[C,0x55585e,-0.16,0.20,0.12,0.03,0.42,0.03,0,0,0.5]]));}
  function scootGeo(){var B=new T.BoxGeometry(1,1,1),S=new T.SphereGeometry(0.5,8,6),C=new T.CylinderGeometry(0.5,0.5,1,7);
    return part(wheel(-0.60,0.23).concat(wheel(0.52,0.23),[[S,0xffffff,0,0.56,0.40,0.38,0.46,0.86],[B,0x2c2d32,0,0.80,0.32,0.28,0.10,0.72],[B,0xffffff,0,0.30,-0.10,0.34,0.08,0.52],[S,0xffffff,0,0.66,-0.44,0.42,0.80,0.24,0,-0.2],[S,0xffffff,0,0.42,-0.60,0.2,0.2,0.42],[S,0xffffff,0,1.02,-0.40,0.32,0.22,0.24],[S,0xf4ecd2,0,1.02,-0.52,0.19,0.11,0.06],
      [C,0x1d1d20,0,1.08,-0.34,0.04,0.66,0.04,0,0,Math.PI/2],[C,0x1d1d20,0.23,1.21,-0.36,0.02,0.24,0.02],[C,0x1d1d20,-0.23,1.21,-0.36,0.02,0.24,0.02],[S,0x1d1d20,0.23,1.33,-0.36,0.12,0.09,0.03],[S,0x1d1d20,-0.23,1.33,-0.36,0.12,0.09,0.03],[B,0xb3261e,0,0.52,0.84,0.17,0.13,0.02],[B,0xd0301f,0,0.66,0.80,0.18,0.06,0.05],[C,0x8d9095,0.17,0.28,0.46,0.08,0.46,0.08,0,1.5]]));}
  /* the same two from further off: a tenth of the shapes */
  function farBike(sc){var B=new T.BoxGeometry(1,1,1),C=new T.CylinderGeometry(0.5,0.5,1,8);function w(z,r){return [C,0x232327,0,r,z,r*2,0.09,r*2,0,0,Math.PI/2];}
    return part(sc?[w(-0.60,0.23),w(0.52,0.23),[B,0xffffff,0,0.54,0.40,0.32,0.38,0.80],[B,0x2a2b30,0,0.80,0.32,0.27,0.10,0.70],[B,0xffffff,0,0.30,-0.10,0.34,0.08,0.52],[B,0xffffff,0,0.68,-0.45,0.36,0.72,0.14,0,-0.2],[B,0x2a2b30,0,1.08,-0.34,0.66,0.05,0.05]]
      :[w(-0.66,0.30),w(0.62,0.30),[B,0xffffff,0,0.85,-0.14,0.26,0.26,0.50],[B,0x2a2b30,0,0.85,0.42,0.24,0.10,0.78],[B,0xffffff,0,0.74,0.62,0.17,0.16,0.42],[B,0x55585e,0,0.46,0,0.22,0.40,0.42],[B,0xa9adb3,0,0.62,-0.56,0.2,0.72,0.05,0,-0.42],[B,0x2a2b30,0,1.02,-0.42,0.68,0.05,0.05]]);}
  function tankGeos(){var B=new T.BoxGeometry(1,1,1),C=new T.CylinderGeometry(0.5,0.5,1,9,1,true),D=new T.ConeGeometry(0.5,0.22,9,1,true);
    return [part([[B,0xa8755a,0,0.35,0,1.05,0.7,1.05],[C,0xffffff,0,1.35,0,1.16,1.3,1.16],[C,0xe8e8e8,0,1.25,0,1.2,0.06,1.2],[D,0xffffff,0,2.1,0,1.16,1,1.16],[C,0xd8d8d8,0,2.22,0,0.36,0.12,0.36]])];}

  /* ---------- one house ---------- */
  var PAINT=[0xe9b4b2,0xa4d2c2,0xf0dfb8,0xe0975e,0xf1ece0,0xf1ece0,0xa9c7de,0xe9c766,0xc6b4d6,0xc56c4e,0xb9cf9b,0xf3d9c4,0x8fb7a5,0xe7e2d4],TRIM=[0xb23f33,0xf4f0e6,0x3a6d9f,0x7a4329,0xf4f0e6,0x3f8a78,0xd98a3a],
    SUN=[0x2f78b4,0x2b9a9a,0xe9e4d6,0xe9e4d6,0xc8472f,0x3d6fa8,0xd9b23a,0x4d8a5a],TANKS=[0x26262a,0x26262a,0x26262a,0x2f6a48,0xc4c8cb,0x3c6ea6];
  function mine(x,y){return Math.hypot(x-AREA[0],y-AREA[1])<AREA[2];}
  function floors(b,l){var r=rnd((b[0]*13.7|0)*7919^(b[1]*11.3|0)*104729),q=r();return l<4?1+(q<0.3?1:0):l<6.5?(q<0.4?2:3):q<0.07?2:q<0.42?3:q<0.80?4:5;}   /* how high: mostly three to five */
  function house(b,out){
    var r=rnd((b.x*17|0)*92821^(b.y*13|0)*68917),p=b.p,n=p.length,o=out.wall,cut=out.cut,i,j,k,paint=rgb(pick(r,PAINT),0.86+r()*0.12),trim=rgb(pick(r,TRIM),0.92),raw=r()<0.5,bare=r()<0.09,frame=b.f>3&&r()<0.13,white=[1,1,1],win=2+Math.floor(r()*4),
      side=raw||bare?(r()<0.6?PLAIN.cement:PLAIN.brick):PLAIN.plaster,base=b.base,top=b.top,full=frame?2:b.f,rail=Math.floor(r()*4),railC=r()<0.5?trim:rgb(pick(r,[0xf4f0e6,0x3b3b40,0x9aa0a4])),cols=[];if(win===4)win=2;
    for(i=0;i<n;i++){
      var a=p[i],d=p[(i+1)%n];if(Math.hypot(d[0]-a[0],d[1]-a[1])<0.06)continue;
      var R=ruler(a,d),A=R.at,l=R.l,nb=Math.max(1,Math.round(l/3)),w=l/nb,front=i===b.front,seen=front||!raw&&r()<0.4,g0=Math.min(b.lo,base),bal=front&&b.f>1&&l>3.2;
      for(k=0;k<full;k++)for(j=0;j<nb;j++){
        var y0=k?base+k*3:g0,y1=base+(k+1)*3+(k===full-1&&!frame?0.45:0),c;
        if(front&&k===0)continue;
        if(l<2||(!front&&(r()<(raw?0.62:0.35))))c=cell(seen?(b.f>2&&front?PLAIN.plaster:PLAIN.plaster):side,7);
        else c=cell(Math.floor(r()*8),bal&&k?(j%2||nb<2?4:win):front?win:(r()<0.5?5:2));
        var tint=seen&&!bare?paint:side===PLAIN.plaster?paint:white,plainSide=side!==PLAIN.plaster&&!seen;
        if(plainSide&&c[1]<7/8)tint=rgb(0xa9a49a);
        face(o,A(j*w,0,y0),A((j+1)*w,0,y0),A((j+1)*w,0,y1),A(j*w,0,y1),R.n,c[0],c[1],c[2],c[3],tint,k?1:0.55,bal&&k<full-1?0.72:1);
      }
      /* a dark line where the wall meets the ground */
      if(l>1){var before=p[(i+n-1)%n],after=p[(i+2)%n],turn=function(q,c){return (q[0]-c[0])*R.n[0]+(q[1]-c[1])*R.n[1]>0.05?1:-1;},u0=turn(before,a)*1.6,u1=l-turn(after,d)*1.6,   /* mitred at the corners, so it runs round the house */
        low=function(u,q){var v=A(u,q,0);v[2]=H.y(v[0],v[1])+0.13;return v;};if(u1>u0)soft(out.dark,low(0,0),low(l,0),low(u1,1.6),low(u0,1.6),front?0.62:0.5);}
      if(!front){if(!frame&&l>2&&r()<0.4)slab(o,R,0,l,0,0.12,base+3*(b.f>1?1:0)+2.9,base+3*(b.f>1?1:0)+3.08,rgb(0xb9b4aa),PLAIN.cement,false);continue;}
      shopFront(b,out,R,r,trim,paint);
      /* balconies: a slab, a railing, posts, washing, plants */
      if(bal){
        var deep=0.95+r()*0.35,fill=r()<0.4,post=Math.max(1,Math.round(l/3.6)),run=frame?b.f:b.f+(r()<0.7?0:0);
        for(k=1;k<=run;k++){var y=base+k*3;
          slab(o,R,-0.05,l+0.05,0,deep+0.08,y-0.17,y+0.03,k%2||fill?trim:paint,PLAIN.plaster);
          if(k===run&&!frame){if(r()<0.85)strip(cut,R,0,l,deep,y+0.45,y+1.4,rail,railC,r());slab(o,R,-0.05,l+0.05,0,deep+0.08,y+0.02,y+0.45,paint,PLAIN.plaster);break;}
          if(k<full){
            if(fill)slab(o,R,0,l,deep-0.08,deep,y+0.03,y+0.5,paint,PLAIN.plaster,false);
            strip(cut,R,0,l,deep,y+(fill?0.5:0.05),y+(fill?1.02:1.0),rail,railC,r());
            [0,l].forEach(function(u,q){var v0=rail/8+0.004,v1=(rail+1)/8-0.004;face(cut,A(u,0,y+0.03),A(u,deep,y+0.03),A(u,deep,y+1),A(u,0,y+1),[R.e[0]*(q?1:-1),R.e[1]*(q?1:-1)],0,v0,deep/4,v1,railC);});
            if(r()<0.42){var u0=r()*l*0.4,uw=Math.min(l-u0,2.5+r()*2.5);strip(cut,R,u0,u0+uw,deep+0.06,y+1.0-0.95*(r()<0.5?1:0)+0.7,y+1.0-0.95*0+0.95,CUT.wash,white,r());}
            if(r()<0.5){var p0=r()*l*0.5;strip(cut,R,p0,Math.min(l,p0+1.5+r()*3),deep+0.03,y+0.85,y+1.65,CUT.plants,white,r());}
          }}
        for(j=0;j<=post;j++){var pu=Math.min(l-0.13,Math.max(0.13,l*j/post));cols.push(pu);slab(o,R,pu-0.13,pu+0.13,deep-0.26,deep,base+3,base+(frame?b.f:full)*3,j%2&&!fill?trim:paint,PLAIN.plaster);if(b.f>2||r()<0.5)slab(o,R,pu-0.14,pu+0.14,deep-0.28,deep,g0,base+3,paint,PLAIN.plaster);}
      }
    }
    roof(b,out,r,paint,trim,frame,rail,railC);
  }
  function soft(o,a,b,c,d,k){var e=o.P.length/3;[a,b,c,d].forEach(function(q,i){o.P.push(q[0],q[2],-(q[1]+H.S0));o.C.push(1,1,1,i<2?k:0);});o.I.push(e,e+2,e+1,e,e+3,e+2,e,e+1,e+2,e,e+2,e+3);}
  /* the ground floor: open shops, a sign over each one, cloth against the sun, things hung outside */
  function shopFront(b,out,R,r,trim,paint){
    var o=out.wall,cut=out.cut,l=R.l,A=R.at,m=R.at(l/2,1,0),yg=Math.max(H.y(R.at(0,1,0)[0],R.at(0,1,0)[1]),H.y(R.at(l,1,0)[0],R.at(l,1,0)[1])),g0=Math.min(b.lo,b.base),nb=Math.max(1,Math.round(l/3.1)),w=l/nb,j,hi=b.base+3,white=[1,1,1],ye=Math.min(yg+2.95,hi+0.35);
    if(l<2){var c0=cell(PLAIN.plaster,7);face(o,A(0,0,g0),A(l,0,g0),A(l,0,hi),A(0,0,hi),R.n,c0[0],c0[1],c0[2],c0[3],paint,0.55,1);return;}
    for(j=0;j<nb;j++){
      var k=Math.floor(r()*16),c=cell(k%8,k>>3),u0=j*w,u1=u0+w,um=(u0+u1)/2;
      face(o,A(u0,0,yg),A(u1,0,yg),A(u1,0,ye),A(u0,0,ye),R.n,c[0],c[1],c[2],c[3],white,0.8,0.86);
      if(yg>g0+0.05)slab(o,R,u0,u1,-0.02,0.16,g0,yg+0.14,rgb(0x9b968c),PLAIN.cement,false);
      if(hi>ye+0.02){var c1=cell(PLAIN.plaster,7);face(o,A(u0,0,ye),A(u1,0,ye),A(u1,0,hi),A(u0,0,hi),R.n,c1[0],c1[1],c1[2],c1[1]+0.03,paint,0.8,0.8);}
      sign(out.sign,R,um,1.28,yg+3.12,w*0.94,0.74,shop(b,r));                                       /* the board over the shop */
      if(b.f>2&&r()<0.36)sign(out.sign,R,um,1.34,b.base+6.5,Math.min(2.6,w*0.9),0.66,shop(b,r));      /* and another shop upstairs */
      if(r()<0.42){var hy=b.base+4.0+r()*2.2,hn=1+Math.floor(r()*2.6),q;for(q=0;q<hn;q++)jut(out.sign,R,u0+0.1,1.35,1.45,hy+q*0.46,0.42,Math.floor(r()*32));}   /* boards that stick out into the street */
      if(r()<0.62){ /* cloth */
        var s=rgb(pick(r,SUN),0.92),dp=1.5+r()*1.0,y1=yg+2.66,y2=yg+2.12+r()*0.2,cc=cell(PLAIN.plaster,7),mid=(y1+y2)/2-0.10;
        face(o,A(u0+0.05,dp*0.5,mid),A(u1-0.05,dp*0.5,mid),A(u1-0.05,0.02,y1),A(u0+0.05,0.02,y1),[R.n[0]*0.4,R.n[1]*0.4,0.9],cc[0],cc[1],cc[2],cc[3],s);face(o,A(u0+0.05,dp,y2),A(u1-0.05,dp,y2),A(u1-0.05,dp*0.5,mid),A(u0+0.05,dp*0.5,mid),[R.n[0]*0.3,R.n[1]*0.3,0.95],cc[0],cc[1],cc[2],cc[3],s);
        var u=[s[0]*0.5,s[1]*0.5,s[2]*0.5];face(o,A(u1-0.05,dp*0.5,mid-0.01),A(u0+0.05,dp*0.5,mid-0.01),A(u0+0.05,0.02,y1-0.01),A(u1-0.05,0.02,y1-0.01),[0,0,-1],cc[0],cc[1],cc[2],cc[3],u);face(o,A(u1-0.05,dp,y2-0.01),A(u0+0.05,dp,y2-0.01),A(u0+0.05,dp*0.5,mid-0.01),A(u1-0.05,dp*0.5,mid-0.01),[0,0,-1],cc[0],cc[1],cc[2],cc[3],u);
        face(o,A(u0+0.05,dp,y2-0.2),A(u1-0.05,dp,y2-0.2),A(u1-0.05,dp,y2),A(u0+0.05,dp,y2),R.n,cc[0],cc[1],cc[2],cc[1]+0.02,s,0.8,0.95);
        [u0+0.1,u1-0.1].forEach(function(v){slab(o,R,v-0.025,v+0.025,dp-0.07,dp-0.02,yg,y2,rgb(0x6b5a45),PLAIN.cement);});}
      if((k&3)===0&&k%5!==2||r()<0.16)strip(cut,R,u0+0.2,u1-0.2,0.42,yg+1.05,yg+2.05,CUT.goods,white,r());                     /* clothes hung out in front */
      if(r()<0.4)out.bits.push([A(um+(r()-0.5)*w*0.5,0.62,yg),R.n,Math.floor(r()*4)]);
    }
  }
  /* no shop twice on one house, nor on two houses side by side (each house keeps to its own half of the list) */
  function shop(b,r){var u=b.shops=b.shops||[],h=Math.abs(Math.floor(b.x/14)+Math.floor(b.y/14))%2*16,i,k;for(k=0;k<40;k++){i=h+Math.floor(r()*16);if(u.length>15)i=Math.floor(r()*32);if(u.indexOf(i)<0)break;}u.push(i);return i;}
  function sign(o,R,u,q,y,w,h,i){var a=R.at,u0=(i%2)/2+0.002,v0=(i>>1)/16+0.002,c=[1,1,1];q=Math.min(q,1.4);
    face(o,a(u-w/2,q,y-h/2),a(u+w/2,q,y-h/2),a(u+w/2,q+0.10,y+h/2),a(u-w/2,q+0.10,y+h/2),R.n,u0,v0,u0+0.496,v0+0.0585,c);}
  function jut(o,R,u,q0,w,y,h,i){var a=R.at,u0=(i%2)/2+0.002,v0=(i>>1)/16+0.002,c=[1,1,1],e=R.e;   /* readable from both sides */
    face(o,a(u,q0+w,y),a(u,q0,y),a(u,q0,y+h),a(u,q0+w,y+h),e,u0,v0,u0+0.496,v0+0.0585,c);face(o,a(u-0.05,q0,y),a(u-0.05,q0+w,y),a(u-0.05,q0+w,y+h),a(u-0.05,q0,y+h),[-e[0],-e[1]],u0,v0,u0+0.496,v0+0.0585,c);}
  /* the roof: flat concrete with a wall or a railing, a stair room, a tank, a tin shed, washing, iron rods for the floor to come */
  function roof(b,out,r,paint,trim,frame,rail,railC){
    var p=b.p,n=p.length,o=out.wall,cut=out.cut,i,y=b.top,white=[1,1,1],c=cell(PLAIN.roof,7),full=frame?2:b.f;
    var v=p.map(function(q){return new T.Vector2(q[0],q[1]);}),tri=T.ShapeUtils.triangulateShape(v,[]);
    var bx=[1e9,1e9,-1e9,-1e9];p.forEach(function(q){bx[0]=Math.min(bx[0],q[0]);bx[1]=Math.min(bx[1],q[1]);bx[2]=Math.max(bx[2],q[0]);bx[3]=Math.max(bx[3],q[1]);});
    function plate(h,k){var e=o.P.length/3;p.forEach(function(q){o.P.push(q[0],h,-(q[1]+H.S0));o.N.push(0,1,0);o.C.push(k,k,k);o.U.push(c[0]+(c[2]-c[0])*(q[0]-bx[0])/(bx[2]-bx[0]+0.01),c[1]+(c[3]-c[1])*(q[1]-bx[1])/(bx[3]-bx[1]+0.01));});tri.forEach(function(t){o.I.push(e+t[0],e+t[1],e+t[2]);});}
    var l0=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),l1=Math.hypot(p[2][0]-p[1][0],p[2][1]-p[1][1]),box=n===4,cx=b.x,cy=b.y,R=null,in0=1e9;
    if(frame){ /* floors without walls yet: bare slabs on columns, rods on top */
      for(var k=full;k<=b.f;k++){plate(b.base+k*3+0.02,0.95);for(i=0;i<n;i++){var a=p[i],d=p[(i+1)%n];if(Math.hypot(d[0]-a[0],d[1]-a[1])<0.5)continue;var Q=ruler(a,d),m=Math.max(1,Math.round(Q.l/3.8));
        slab(o,Q,0,Q.l,-0.1,0.12,b.base+k*3-0.22,b.base+k*3+0.02,rgb(0xbdb8ae),PLAIN.cement,false);
        for(var j=0;j<=m;j++){var u=Math.max(0.15,Math.min(Q.l-0.15,Q.l*j/m));if(k<b.f)slab(o,Q,u-0.14,u+0.14,-0.3,-0.02,b.base+k*3,b.base+k*3+2.8,white,PLAIN.cement);else strip(cut,Q,u-0.2,u+0.2,-0.15,b.base+k*3,b.base+k*3+1.2,CUT.rods,rgb(0x6e4433),r());}}}
      return;}
    plate(y-0.42,0.9);
    for(i=0;i<n;i++){a=p[i];d=p[(i+1)%n];if(Math.hypot(d[0]-a[0],d[1]-a[1])<0.6)continue;Q=ruler(a,d);var cc=cell(PLAIN.plaster,7);
      slab(o,Q,0,Q.l,-0.14,0.06,y-0.12,y,trim,PLAIN.plaster,false);
      face(o,Q.at(Q.l,-0.12,y-0.42),Q.at(0,-0.12,y-0.42),Q.at(0,-0.12,y-0.1),Q.at(Q.l,-0.12,y-0.1),[-Q.n[0],-Q.n[1]],cc[0],cc[1],cc[2],cc[1]+0.02,paint,0.6,0.9);
      if(i!==b.front)strip(cut,Q,0,Q.l,-0.06,y,y+0.75,rail,railC,r());
      if(r()<0.35)for(var z=0;z<=1;z++)strip(cut,Q,z?Q.l-0.45:0.05,z?Q.l-0.05:0.45,-0.12,y,y+1.0+r()*0.5,CUT.rods,rgb(0x6e4433),r());
      if(Q.l>3&&(!R||Q.l>R.l))R=Q;}
    if(!R||!box||Math.min(l0,l1)<4.5){if(H.inside(cx,cy)===b)out.tank.push([cx,y-0.42,cy,rgb(pick(r,TANKS)),r()*6]);return;}
    var W=Math.min(l0,l1),back=-W;
    /* the stair room, painted like the house, with a tank on top */
    var sw=2.7,s0=r()<0.5?0.3:R.l-sw-0.3,h=2.35;slab2(o,R,s0,s0+sw,back+0.3,back+3.0,y-0.42,y-0.42+h,paint);
    var t=R.at(s0+sw/2,back+1.6,0);if(r()<0.8)out.tank.push([t[0],y-0.42+h+0.14,t[1],rgb(pick(r,TANKS)),r()*6]);
    if(r()<0.6){t=R.at(R.l-(s0+sw/2),back+1.3,0);out.tank.push([t[0],y-0.42,t[1],rgb(pick(r,TANKS)),r()*6]);}
    if(r()<0.4&&R.l>8){ /* a tin roof on posts: rusted, blue or grey */
      var f0=s0<1?R.l*0.45:0.4,f1=f0+R.l*0.48,rust=r()<0.5,q0=-0.5,q1=-Math.min(W-0.6,4.5),tn=cell(rust?PLAIN.rust:PLAIN.tin,7),tc=rust?white:rgb(pick(r,[0x5f93c4,0xc9ccca,0x74a58a,0xc9ccca])),yl=y+1.75,yh=y+2.35;
      face(o,R.at(f0,q0+0.5,yl),R.at(f1,q0+0.5,yl),R.at(f1,q1,yh),R.at(f0,q1,yh),[R.n[0]*0.15,R.n[1]*0.15,0.98],tn[0],tn[1],tn[2],tn[3],tc);face(o,R.at(f1,q0+0.5,yl-0.02),R.at(f0,q0+0.5,yl-0.02),R.at(f0,q1,yh-0.02),R.at(f1,q1,yh-0.02),[0,0,-1],tn[0],tn[1],tn[2],tn[3],[0.45,0.45,0.45]);
      [f0+0.1,f1-0.1].forEach(function(u){slab(o,R,u-0.05,u+0.05,q0-0.1,q0,y-0.42,yl,rgb(0x6b5a45),PLAIN.cement);slab(o,R,u-0.05,u+0.05,q1,q1+0.1,y-0.42,yh,rgb(0x6b5a45),PLAIN.cement);});}
    else if(r()<0.7)strip(cut,R,0.8,Math.min(R.l-0.6,7),-1.6-r()*1.5,y+0.35,y+1.45,CUT.wash,white,r());
    if(r()<0.4)strip(cut,R,0.4,R.l-0.4,-0.4,y-0.4,y+0.55,CUT.plants,white,r());
  }
  function slab2(o,R,u0,u1,q0,q1,y0,y1,col){var c=cell(PLAIN.plaster,7),d=cell(5,5),A=R.at,n=R.n,e=R.e,k=[0.96,0.96,0.96];
    face(o,A(u0,q1,y0),A(u1,q1,y0),A(u1,q1,y1),A(u0,q1,y1),n,d[0],d[1],d[2],d[3],col);face(o,A(u1,q0,y0),A(u0,q0,y0),A(u0,q0,y1),A(u1,q0,y1),[-n[0],-n[1]],c[0],c[1],c[2],c[3],col);
    face(o,A(u1,q1,y0),A(u1,q0,y0),A(u1,q0,y1),A(u1,q1,y1),e,c[0],c[1],c[2],c[3],col);face(o,A(u0,q0,y0),A(u0,q1,y0),A(u0,q1,y1),A(u0,q0,y1),[-e[0],-e[1]],c[0],c[1],c[2],c[3],col);
    slab(o,R,u0-0.2,u1+0.2,q0-0.2,q1+0.2,y1,y1+0.14,k,PLAIN.cement);}

  /* ---------- a piece of map becomes a few meshes ---------- */
  function geo(o){var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.P,3));if(o.N.length){g.setAttribute('normal',new T.Float32BufferAttribute(o.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(o.U,2));}
    g.setAttribute('color',new T.Float32BufferAttribute(o.C,o.N.length?3:4));g.setIndex(o.I);return g;}
  function start(){return {wall:list(),cut:list(),sign:list(),dark:list(),tank:[],bits:[],bikes:[[],[]]};}
  /* rows of parked bikes along the kerb in front of the shops; street(x,y) gives the road, free(x,y) says if there is room */
  var BIKE=[0x1c1c20,0x1c1c20,0xb3261e,0x2a55a0,0xd8d9d6,0x3a3f46,0x86919a,0x8c1f2c,0x1d6f86];
  function bikes(b,out,street,free){
    if(b.front<0)return;var r=rnd((b.x*31|0)^(b.y*57|0)*7),p=b.p,R=ruler(p[b.front],p[(b.front+1)%p.length]);if(R.l<4||r()<0.25)return;
    for(var u=0.6,left=4+Math.floor(r()*7);u<R.l-0.5;u+=0.74+r()*0.16){if(left--<0){u+=1.6+r()*2.5;left=4+Math.floor(r()*6);}
      var a=R.at(u,1,0),q=street(a[0],a[1]),w=q.g[2],dx=a[0]-q.x,dy=a[1]-q.y,d=Math.hypot(dx,dy);if(q.g[3]>1||d>14||d<w+1.2)continue;dx/=d;dy/=d;
      var k=w+0.75,x=q.x+dx*k,y=q.y+dy*k,s=street(x,y);if(s.d<s.g[2]+0.6||!free(x,y))continue;
      out.bikes[r()<0.55?0:1].push({x:x,y:y,h:Math.atan2(-dx,-dy)+(r()-0.5)*0.22+(r()<0.12?Math.PI:0),c:pick(r,BIKE),lean:0.10+r()*0.05});}
  }
  function meshes(out,add){
    var m=mats(),d=new T.Object3D(),c=new T.Color(),r=[];
    function M1(l,mat,cast,far){if(!l.I.length)return;var o=new T.Mesh(geo(l),mat);o.castShadow=cast;o.receiveShadow=true;add(o);r.push({m:o,far:far,cast:cast});return o;}
    M1(out.wall,m.wall,true,1e9);M1(out.cut,m.cut,true,230);M1(out.sign,m.sign,false,420);var k=M1(out.dark,m.dark,false,160);if(k){k.receiveShadow=false;k.renderOrder=5;}
    if(out.tank.length){var im=new T.InstancedMesh(m.tank[0],m.bits,out.tank.length);out.tank.forEach(function(q,i){d.position.set(q[0],q[1],-(q[2]+H.S0));d.rotation.set(0,q[4],0);d.updateMatrix();im.setMatrixAt(i,d.matrix);im.setColorAt(i,c.setRGB(q[3][0],q[3][1],q[3][2]));});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();add(im);r.push({m:im,far:420,cast:true});}
    /* parked bikes: every part of one close by, the light shape further off. tick() sorts them again as you move */
    out.bikes.forEach(function(l,i){if(!l.length)return;
      var set=[[m.bike[i],Math.min(l.length,40)],[m.less[i],l.length]].map(function(q){var im=new T.InstancedMesh(q[0],m.bits,q[1]);im.setColorAt(0,c.setHex(0xffffff));im.castShadow=im.receiveShadow=true;im.frustumCulled=false;im.count=0;add(im);return im;});
      l.forEach(function(q){d.position.set(q.x,H.y(q.x,q.y)+0.1,-(q.y+H.S0));d.rotation.set(0,-q.h,q.lean,'YXZ');d.updateMatrix();q.m=d.matrix.clone();});
      var lx=1e9,ly=1e9;function tick(x,y){if(Math.hypot(x-lx,y-ly)<3)return;lx=x;ly=y;var n=[0,0];
        l.forEach(function(q){var e=Math.hypot(q.x-x,q.y-y),k=e<18&&n[0]<40?0:1;if(e>150)return;set[k].setMatrixAt(n[k],q.m);set[k].setColorAt(n[k]++,c.setHex(q.c));});
        set.forEach(function(im,k){im.count=n[k];im.visible=n[k]>0;im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;});}
      r.push({tick:tick,far:150});});
    d.rotation.order='XYZ';return r;
  }
  /* ---------- wires: thick bundles from pole to pole, loops on the pole, lines across to the houses ---------- */
  function wires(poles,fronts){
    var P=[],r=rnd(77);
    function line(a,b,sag,n){for(var i=0;i<n;i++)[i/n,(i+1)/n].forEach(function(t){P.push(a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t-Math.sin(t*Math.PI)*sag,-(a[1]+(b[1]-a[1])*t+H.S0));});}
    poles.forEach(function(q,i){
      if(!mine(q.x,q.y))return;var z=q.top,n=poles[i+1],k;
      if(n&&n.line===q.line&&Math.hypot(n.x-q.x,n.y-q.y)<34)for(k=0;k<11;k++){var o=(r()-0.5)*0.5,h=-0.5-r()*1.4;line([q.x+o,q.y,z+h],[n.x+o,n.y,n.top+h+(r()-0.5)*0.3],0.5+r()*1.3,9);}
      for(k=0;k<7;k++){var R=0.22+r()*0.3,cy=z-0.7-r()*1.7,a0=r()*6,c=Math.cos(a0),s=Math.sin(a0),e=0.7+r()*0.6;for(var j=0;j<10;j++)[j,j+1].forEach(function(t){var a=t/10*6.283;P.push(q.x+Math.cos(a)*R*c+0.12*c,cy+Math.sin(a)*R*e,-(q.y+Math.cos(a)*R*s+0.12*s+H.S0));});}
      fronts.filter(function(f){return Math.hypot(f.x-q.x,f.y-q.y)<26;}).slice(0,9).forEach(function(f){if(r()<0.75)for(var j=0;j<2;j++)line([q.x,q.y,z-0.6-r()*0.8],[f.x+(r()-0.5)*2,f.y+(r()-0.5)*2,f.h+r()*0.8],0.4+r()*0.9,7);});
    });
    if(!P.length)return null;var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));return new T.LineSegments(g,new T.LineBasicMaterial({color:0x17171a}));
  }
  return {AREA:AREA,SIGNS:SIGNS,init:function(t,h){T=t;for(var k in h)H[k]=h[k];H.col=new T.Color();},mine:mine,floors:floors,start:start,house:house,bikes:bikes,meshes:meshes,wires:wires,mats:mats,made:function(){return M;}};
})();
