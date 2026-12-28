/* THE COVER: the picture you see while the game loads. Painted here with code, so it is there at once
   and belongs to nobody else: dusk over an old Newari square, pagodas, brick, lamps and the Annapurnas.
   COVER.paint(canvas) draws it for any screen; COVER.step(name,part) moves the bar. No game code in here. */
window.COVER=(function(){
  var L=null;
  function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  function paint(cv,soft){
    var W=cv.clientWidth||innerWidth,H=cv.clientHeight||innerHeight,D=Math.min(2,window.devicePixelRatio||1);cv.width=W*D;cv.height=H*D;
    var x=cv.getContext('2d'),r=rng(11),u=H/900,i,j,k;x.scale(D,D);
    function grad(x0,y0,x1,y1,s){var g=x.createLinearGradient(x0,y0,x1,y1);s.forEach(function(c){g.addColorStop(c[0],c[1]);});return g;}
    function poly(p,f){x.fillStyle=f;x.beginPath();p.forEach(function(q,n){n?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);});x.closePath();x.fill();}
    function glow(cx,cy,R,c,a){var g=x.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,c);g.addColorStop(1,'rgba(255,120,40,0)');x.globalAlpha=a;x.globalCompositeOperation='lighter';x.fillStyle=g;x.fillRect(cx-R,cy-R,R*2,R*2);x.globalCompositeOperation='source-over';x.globalAlpha=1;}
    /* sky */
    x.fillStyle=grad(0,0,0,H*0.66,[[0,'#2b2a6e'],[0.28,'#5d4299'],[0.52,'#b45a9c'],[0.72,'#f07f7e'],[0.88,'#ffae6e'],[1,'#ffd08a']]);x.fillRect(0,0,W,H);
    glow(W*0.5,H*0.56,H*0.62,'rgba(255,170,90,.75)',0.8);
    for(i=0;i<70;i++){x.fillStyle='rgba(255,255,255,'+(0.2+r()*0.6)+')';x.fillRect(r()*W,r()*H*0.2,1.4*u,1.4*u);}
    /* clouds: soft heaps, lit from below */
    function cloud(cx,cy,s,n){for(var pass=0;pass<3;pass++){x.beginPath();for(var a=0;a<n;a++){var t=a/(n-1)*2-1,q=rng(a*7+n+cx|0),R=s*(0.20+0.20*(1-t*t)+q()*0.09)*(1-pass*0.15),X=cx+t*s*1.5+(q()-0.5)*s*0.15,Y=cy-(1-t*t)*s*0.24*q()+[0.07,0,-0.05][pass]*s;
        x.moveTo(X+R*1.5,Y);x.ellipse(X,Y,R*1.5,R*0.62,0,0,7);}
      x.fillStyle=grad(0,cy-s*0.45,0,cy+s*0.35,[['rgba(255,170,140,.75)','rgba(255,150,110,.85)'],['rgba(196,100,170,.7)','rgba(240,130,140,.75)'],['rgba(120,78,170,.75)','rgba(178,98,170,.55)']][pass].map(function(c,n){return [n,c];}));x.fill();}}
    cloud(W*0.36,H*0.12,150*u,11);cloud(W*0.63,H*0.2,120*u,9);cloud(W*0.5,H*0.055,95*u,8);cloud(W*0.82,H*0.09,130*u,9);cloud(W*0.12,H*0.24,120*u,9);cloud(W*0.47,H*0.27,72*u,7);
    /* the Annapurnas: Machhapuchhre in the middle, its light side to the west */
    function peak(px,py,w,base,seed){var k;var q=rng(seed),A=[[px-w,base]],B=[[px,py]],n=9;
      for(k=1;k<n;k++){var t=k/n;A.push([px-w*(1-t)+(q()-0.5)*w*0.10,base+(py-base)*Math.pow(t,1.15)+(q()-0.5)*w*0.07]);}
      A.push([px,py]);for(k=1;k<n;k++){t=k/n;B.push([px+w*t+(q()-0.5)*w*0.10,py+(base-py)*Math.pow(t,0.88)+(q()-0.5)*w*0.07]);}B.push([px+w,base]);
      var m=[[px,py]];for(k=1;k<=8;k++)m.push([px+(k%2?0.10:-0.02)*w*(0.5+k/9)+w*0.04*k/8,py+(base-py)*k/8]);
      poly(A.concat(B),'#7762b0');poly(A.concat(m),grad(0,py,0,base,[[0,'#ffe3c4'],[0.35,'#ffb99a'],[0.75,'#b97aa8'],[1,'#8a65a8']]));
      poly(B.concat(m.slice().reverse()),grad(0,py,0,base,[[0,'#9a7cc4'],[0.4,'#7762b0'],[1,'#6d59a4']]));
      for(k=0;k<16;k++){var a=0.12+q()*0.7,side=q()<0.55?-1:1,sx=px+side*w*a*0.8*q(),sy=py+(base-py)*(a+0.05),l=w*(0.05+q()*0.12);if(Math.abs(sx-px)/w>a*0.75)continue;
        poly([[sx,sy],[sx+side*l*0.5,sy+l*1.1],[sx+side*l*0.15,sy+l*0.75],[sx-side*l*0.2,sy+l*1.2]],side<0?'rgba(150,96,150,.55)':'rgba(70,56,130,.45)');}}
    var bs=H*0.60;peak(W*0.5-330*u,H*0.375,210*u,bs,3);peak(W*0.5+330*u,H*0.36,230*u,bs,8);peak(W*0.5-160*u,H*0.40,170*u,bs,5);peak(W*0.5+190*u,H*0.41,150*u,bs,9);peak(W*0.5+15*u,H*0.262,205*u,bs,2);
    /* hills, each row nearer and darker */
    [[0.545,'#8a63a6',26,1],[0.585,'#6a4f98',30,2],[0.63,'#4d3d80',30,3],[0.675,'#382f66',22,4]].forEach(function(h){var p=[[0,H]],q=rng(h[3]*31),a=q()*9,b=q()*9;for(i=0;i<=80;i++){var X=i/80*W,z=(X-W/2)/u;p.push([X,H*h[0]-(Math.sin(z*0.006+a)+Math.sin(z*0.0137+b)*0.55+Math.sin(z*0.045+a)*0.10)*h[2]*u]);}p.push([W,H]);
      poly(p,h[1]);x.fillStyle=grad(0,H*h[0],0,H*(h[0]+0.075),[[0,'rgba(255,160,140,0)'],[1,'rgba(255,150,140,.20)']]);x.fillRect(0,H*(h[0]-0.05),W,H*0.13);});
    /* lights of the town below */
    for(i=0;i<150;i++){var lx=r()*W,ly=H*(0.655+r()*0.075);x.fillStyle=r()<0.7?'rgba(255,196,110,.85)':'rgba(255,150,90,.7)';x.fillRect(lx,ly,2.2*u,2.2*u);}

    /* one tier of a pagoda roof: a wide low roof with curled corners, struts and little bells under it */
    function tier(cx,y,w,h,lit){var k,j;var c=w*0.5,e=h*0.32;
      for(k=-4;k<=4;k++){var X=cx+k*w*0.095;x.strokeStyle='#5b2320';x.lineWidth=w*0.012;x.beginPath();x.moveTo(X*0.62+cx*0.38,y+h*0.62);x.lineTo(X,y+h*0.03);x.stroke();}
      poly([[cx-c-e*0.7,y-e*0.62],[cx-c+e*0.2,y+h*0.05],[cx+c-e*0.2,y+h*0.05],[cx+c+e*0.7,y-e*0.62],[cx+c*0.42,y-h],[cx-c*0.42,y-h]],grad(cx-c,0,cx+c,0,[[0,'#3a2a4a'],[0.5,'#54385a'],[1,'#2c2140']]));
      x.save();x.beginPath();x.moveTo(cx-c-e*0.7,y-e*0.62);x.lineTo(cx-c+e*0.2,y+h*0.05);x.lineTo(cx+c-e*0.2,y+h*0.05);x.lineTo(cx+c+e*0.7,y-e*0.62);x.lineTo(cx+c*0.42,y-h);x.lineTo(cx-c*0.42,y-h);x.closePath();x.clip();
      for(j=0;j<9;j++){var ty=y-h+(j/9)*h*1.06;x.fillStyle='rgba(20,12,34,.38)';x.fillRect(cx-c-e,ty,w+2*e,h*0.022);for(k=0;k<w/(h*0.13);k++){x.fillStyle=((k*7+j*5)%4)?'rgba(255,170,140,.05)':'rgba(255,170,140,.15)';x.fillRect(cx-c-e+k*h*0.15+(j%2)*h*0.07,ty+h*0.02,h*0.12,h*0.09);}}
      x.restore();
      x.strokeStyle='#e0a04a';x.lineWidth=Math.max(1,h*0.045);x.beginPath();x.moveTo(cx-c-e*0.7,y-e*0.62);x.lineTo(cx-c+e*0.2,y+h*0.05);x.lineTo(cx+c-e*0.2,y+h*0.05);x.lineTo(cx+c+e*0.7,y-e*0.62);x.stroke();
      for(k=0;k<=14;k++){x.fillStyle=k%2?'#ffc861':'#c98435';x.fillRect(cx-c+k*w/14-h*0.02,y+h*0.07,h*0.04,h*0.09);}
      if(lit)glow(cx,y+h*0.5,w*0.55,'rgba(255,150,60,.55)',0.55);}
    function bricks(X,Y,w,h,s,a,b){var k,j;x.fillStyle=grad(X,Y,X+w,Y,[[0,a],[1,b]]);x.fillRect(X,Y,w,h);x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();var q=rng(X+w|0);
      for(j=0;j*s<h;j++){x.fillStyle='rgba(40,14,24,.30)';x.fillRect(X,Y+j*s,w,Math.max(0.7,s*0.14));for(k=-1;k*s*2.3<w;k++){var bx=X+k*s*2.3+(j%2)*s*1.15,t=q();if(t<0.34){x.fillStyle=t<0.17?'rgba(255,150,100,.13)':'rgba(40,10,24,.17)';x.fillRect(bx,Y+j*s,s*2.2,s*0.9);}x.fillStyle='rgba(40,14,24,.26)';x.fillRect(bx,Y+j*s,Math.max(0.7,s*0.12),s);}}x.restore();}
    /* a carved window (aankhi jhyal): a lattice in a deep wooden frame */
    function win(cx,cy,w,h,on){var k;poly([[cx-w*0.78,cy-h*0.62],[cx+w*0.78,cy-h*0.62],[cx+w*0.62,cy-h*0.48],[cx-w*0.62,cy-h*0.48]],'#4a231d');poly([[cx-w*0.74,cy+h*0.6],[cx+w*0.74,cy+h*0.6],[cx+w*0.6,cy+h*0.48],[cx-w*0.6,cy+h*0.48]],'#4a231d');
      x.fillStyle='#38191a';x.fillRect(cx-w*0.58,cy-h*0.5,w*1.16,h);x.fillStyle='#6e3524';x.fillRect(cx-w*0.52,cy-h*0.45,w*1.04,h*0.9);x.fillStyle=on?'#ffb24d':'#2a1420';x.fillRect(cx-w*0.42,cy-h*0.38,w*0.84,h*0.76);
      if(on)glow(cx,cy,w*1.5,'rgba(255,160,70,.6)',0.55);x.save();x.beginPath();x.rect(cx-w*0.42,cy-h*0.38,w*0.84,h*0.76);x.clip();x.strokeStyle='#4a2119';x.lineWidth=Math.max(1,w*0.035);for(k=-8;k<9;k++){x.beginPath();x.moveTo(cx+k*w*0.12-h*0.4,cy-h*0.4);x.lineTo(cx+k*w*0.12+h*0.4,cy+h*0.4);x.stroke();x.beginPath();x.moveTo(cx+k*w*0.12+h*0.4,cy-h*0.4);x.lineTo(cx+k*w*0.12-h*0.4,cy+h*0.4);x.stroke();}x.restore();
      x.fillStyle='#8a4a2c';x.fillRect(cx-w*0.03,cy-h*0.4,w*0.06,h*0.8);for(k=0;k<7;k++){x.fillStyle='#a8643a';x.beginPath();x.arc(cx-w*0.48+k*w*0.16,cy-h*0.55,w*0.04,0,7);x.fill();}}
    function temple(cx,base,s,n,on){var k;var w=s,y=base-s*0.42;bricks(cx-s*0.30,y,s*0.60,s*0.42,s*0.022,'#8a3a34','#6a2a34');for(k=-1;k<2;k++){x.fillStyle=k?'#4a1f1c':(on?'#e8742a':'#3a1a1c');x.fillRect(cx+k*s*0.17-s*0.05,y+s*0.13,s*0.10,s*0.29);}for(k=0;k<6;k++){x.fillStyle='#7a3a26';x.fillRect(cx-s*0.30+k*s*0.114,y,s*0.028,s*0.42);}if(on)glow(cx,y+s*0.28,s*0.4,'rgba(255,110,40,.6)',0.6);
      for(var a=0;a<n;a++){var hh=s*0.21*(1-a*0.10);tier(cx,y,w*1.02,hh,on);var bw=w*0.36,by=y-hh-s*0.10;if(a<n-1){bricks(cx-bw/2,by,bw,s*0.115,s*0.02,'#8a3a34','#5f2632');for(k=0;k<5;k++){x.fillStyle=k%2?'#f08a35':'#3c1a1c';x.fillRect(cx-bw*0.42+k*bw*0.18,by+s*0.03,bw*0.10,s*0.055);}}y=by;w*=0.72;}
      y+=s*0.10;poly([[cx-s*0.035,y],[cx+s*0.035,y],[cx+s*0.012,y-s*0.09],[cx,y-s*0.17],[cx-s*0.012,y-s*0.09]],'#f2b84a');x.fillStyle='#ffd98a';x.beginPath();x.arc(cx,y-s*0.045,s*0.03,0,7);x.fill();}
    /* a white stupa with watching eyes, far down the hill */
    function stupa(cx,base,s){var k;x.fillStyle='#b9a0c0';x.fillRect(cx-s*0.75,base-s*0.14,s*1.5,s*0.16);x.fillStyle=grad(cx-s,0,cx+s,0,[[0,'#ffe0cc'],[0.5,'#e9c3cf'],[1,'#8f78b0']]);x.beginPath();x.ellipse(cx,base-s*0.12,s*0.62,s*0.50,0,Math.PI,0);x.fill();x.fillStyle='#f0b64c';x.fillRect(cx-s*0.14,base-s*0.84,s*0.28,s*0.24);x.fillStyle='#fff3dc';x.fillRect(cx-s*0.12,base-s*0.77,s*0.24,s*0.09);x.fillStyle='#2b2a6e';x.fillRect(cx-s*0.085,base-s*0.745,s*0.055,s*0.035);x.fillRect(cx+s*0.03,base-s*0.745,s*0.055,s*0.035);
      for(k=0;k<8;k++){x.fillStyle=k%2?'#d9932f':'#ffcf6b';x.fillRect(cx-s*(0.115-k*0.012),base-s*(0.89+k*0.045),s*(0.23-k*0.024),s*0.045);}}
    var narrow=W/H<0.8,mid=W*0.5;
    stupa(mid-(narrow?70:175)*u,H*0.762,(narrow?70:88)*u);temple(mid+(narrow?90:165)*u,H*0.80,(narrow?150:190)*u,2,true);
    /* the square: stone steps going down, wet with evening light */
    x.fillStyle=grad(0,H*0.77,0,H,[[0,'#5a3a5e'],[0.4,'#3b2848'],[1,'#1d1530']]);poly([[0,H*0.86],[W*0.3,H*0.79],[W*0.7,H*0.79],[W,H*0.86],[W,H],[0,H]],grad(0,H*0.78,0,H,[[0,'#6b4666'],[0.35,'#452d50'],[1,'#1b132c']]));
    for(j=0;j<9;j++){var yy=H*(0.80+j*j*0.0031+j*0.004);x.fillStyle='rgba(18,10,28,.45)';x.fillRect(0,yy,W,(1+j*0.35)*u);x.fillStyle='rgba(255,170,130,.10)';x.fillRect(0,yy-2*u,W,1.6*u);for(k=-14;k<15;k++){var tt=(k+(j%2)*0.5)/14;x.fillStyle='rgba(18,10,28,.32)';x.fillRect(mid+tt*W*(0.55+j*0.05),yy,1.4*u,(j*0.0062+0.007)*H);}}
    glow(mid,H*0.86,W*0.32,'rgba(255,140,80,.35)',0.5);
    /* left: the great pagoda. right: an old brick house */
    var px=narrow?-10*u:Math.max(150*u,W*0.13),ps=(narrow?400:520)*u;temple(px,H*0.90,ps,3,true);
    var hx=narrow?W-105*u:W-Math.max(330*u,W*0.235),hw=W-hx+20*u,hy=H*0.40;
    bricks(hx,hy,hw,H*0.6,13*u,'#a8483a','#6b2836');x.fillStyle=grad(hx,0,hx+60*u,0,[[0,'rgba(255,170,110,.30)'],[1,'rgba(255,170,110,0)']]);x.fillRect(hx,hy,60*u,H*0.6);
    [[0.505,true],[0.715,false]].forEach(function(row,n){for(k=0;k<3;k++){var wx=hx+(92+k*150)*u;if(wx<W+80*u)win(wx,H*row[0],(n?74:84)*u,(n?104:112)*u,n?k===1:k!==1);}x.fillStyle='#4a231d';x.fillRect(hx-8*u,H*(row[0]+0.095),hw,9*u);x.fillStyle='#8a4a2c';for(k=0;k<hw/(16*u);k++)x.fillRect(hx-4*u+k*16*u,H*(row[0]+0.095)+9*u,7*u,7*u);});
    /* its roof */
    poly([[hx-86*u,hy+14*u],[hx-64*u,hy+34*u],[W+30*u,hy+34*u],[W+30*u,hy-116*u],[hx+64*u,hy-116*u]],'#3c2844');x.save();x.beginPath();x.moveTo(hx-86*u,hy+14*u);x.lineTo(hx-64*u,hy+30*u);x.lineTo(W+30*u,hy+30*u);x.lineTo(W+30*u,hy-116*u);x.lineTo(hx+64*u,hy-116*u);x.closePath();x.clip();var qr=rng(77);
    for(j=0;j<10;j++)for(k=-1;k<hw/(20*u)+8;k++){var bx=hx-100*u+k*21*u+(j%2)*10*u,by=hy-116*u+j*15*u,t=qr();x.fillStyle=['#5a3850','#6d4154','#4a3050','#7d4a56'][t*4|0];x.beginPath();x.moveTo(bx,by);x.lineTo(bx+20*u,by);x.lineTo(bx+20*u,by+10*u);x.quadraticCurveTo(bx+10*u,by+19*u,bx,by+10*u);x.fill();}x.restore();
    x.fillStyle='#e0a04a';x.fillRect(hx-66*u,hy+30*u,hw+70*u,4*u);for(k=0;k<hw/(34*u)+2;k++){x.strokeStyle='#4a231d';x.lineWidth=6*u;x.beginPath();x.moveTo(hx+(k*34)*u,hy+66*u);x.lineTo(hx+(k*34-22)*u,hy+34*u);x.stroke();}
    /* prayer flags: blue, white, red, green, yellow */
    function flags(ax,ay,bx,by,sag,s,n){var k;var P=function(t){return [ax+(bx-ax)*t,ay+(by-ay)*t+Math.sin(t*Math.PI)*sag];};x.strokeStyle='rgba(40,24,50,.8)';x.lineWidth=1.4*u;x.beginPath();for(k=0;k<=40;k++){var q=P(k/40);k?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);}x.stroke();
      for(k=0;k<n;k++){var a=P((k+0.12)/n),b=P((k+0.86)/n),w=Math.sin(k*1.7)*s*0.16;x.fillStyle=['#2f6fd0','#f4efe6','#d63a3a','#2f9a50','#f5c23c'][k%5];x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.quadraticCurveTo(b[0]+w,b[1]+s*0.6,b[0]+w*0.6,b[1]+s);x.quadraticCurveTo((a[0]+b[0])/2+w,(a[1]+b[1])/2+s*1.12,a[0]+w*0.5,a[1]+s*0.98);x.closePath();x.fill();x.fillStyle='rgba(60,20,60,.18)';x.fillRect((a[0]*0.7+b[0]*0.3),(a[1]+b[1])/2+s*0.3,(b[0]-a[0])*0.45,s*0.07);x.fillRect((a[0]*0.7+b[0]*0.3),(a[1]+b[1])/2+s*0.5,(b[0]-a[0])*0.45,s*0.07);}}
    flags(px+ps*0.20,H*0.90-ps*1.10,hx+70*u,hy-112*u,95*u,32*u,narrow?13:26);flags(px+ps*0.42,H*0.90-ps*0.66,hx-60*u,hy+10*u,120*u,22*u,narrow?14:30);
    /* marigolds hanging from the eaves */
    function garland(ax,ay,len){var k;for(k=0;k<len;k++){x.fillStyle=k%3?'#f79a1d':'#ffc62e';x.beginPath();x.arc(ax+Math.sin(k*0.6)*2*u,ay+k*11*u,7.5*u,0,7);x.fill();x.fillStyle='rgba(150,50,10,.35)';x.beginPath();x.arc(ax+2*u+Math.sin(k*0.6)*2*u,ay+(k*11+2)*u,4*u,0,7);x.fill();}}
    for(k=0;k<8;k++)garland(hx+(14+k*75)*u,hy+38*u,k%2?3:5);
    /* diyo lamps along the steps */
    function diyo(cx,cy,s){glow(cx,cy-s*0.5,s*5.5,'rgba(255,170,70,.75)',0.75);x.fillStyle='#7a3520';x.beginPath();x.ellipse(cx,cy,s*0.95,s*0.42,0,0,Math.PI);x.fill();x.fillStyle='#a8522f';x.beginPath();x.ellipse(cx,cy,s*0.95,s*0.24,0,0,7);x.fill();x.fillStyle='#ff9d2e';x.beginPath();x.moveTo(cx,cy-s*1.75);x.quadraticCurveTo(cx+s*0.5,cy-s*0.6,cx,cy-s*0.05);x.quadraticCurveTo(cx-s*0.5,cy-s*0.6,cx,cy-s*1.75);x.fill();x.fillStyle='#fff2b8';x.beginPath();x.ellipse(cx,cy-s*0.5,s*0.16,s*0.42,0,0,7);x.fill();}
    for(k=0;k<9;k++){diyo(mid+(k-4)*W*0.045,H*0.806,4.5*u);}for(k=0;k<7;k++){var z=k/6;diyo(W*(0.29-z*0.17),H*(0.825+z*0.115),(6+z*10)*u);diyo(W*(0.71+z*0.17),H*(0.825+z*0.115),(6+z*10)*u);}
    /* the corners stay dark, for the words */
    x.fillStyle=grad(0,H*0.62,0,H,[[0,'rgba(20,10,34,0)'],[1,'rgba(16,8,30,.88)']]);x.fillRect(0,H*0.6,W,H*0.4);x.fillStyle=grad(0,0,0,H*0.3,[[0,'rgba(24,14,54,.45)'],[1,'rgba(24,14,54,0)']]);x.fillRect(0,0,W,H*0.3);
  }
  /* what is loading, and how much of the whole each part is. Measured, not made up: file sizes and build times */
  var PARTS=[['engine',14],['game',10],['land',16],['streets',12],['world',18],['near',12],['people',8],['light',10]],have={};
  function step(name,part){have[name]=part===undefined?1:part;var t=0,a=0;PARTS.forEach(function(p){t+=p[1];a+=p[1]*(have[p[0]]||0);});var k=a/t;
    var el=document.getElementById('loadFill');if(el){el.style.transform='scaleX('+k.toFixed(3)+')';document.getElementById('loadPct').textContent=Math.round(k*100)+'%';
      var w={engine:'Opening the gate',game:'Opening the gate',land:'Raising the Annapurnas',streets:'Laying the streets of Pokhara',world:'Building the houses',near:'Planting trees and flags',people:'Teaching everyone to say namaste',light:'Lighting the lamps'},n='';PARTS.some(function(p){if((have[p[0]]||0)<1){n=w[p[0]];return true;}});document.getElementById('loadWhat').textContent=n||'Ready';
      Array.prototype.forEach.call(document.querySelectorAll('#loadLamps i'),function(d,i,l){d.classList.toggle('on',k>=(i+1)/l.length-0.001);});}
    return k;}
  var touch=window.matchMedia&&matchMedia('(pointer:coarse)').matches;
  /* the Nepali lines still have to be checked by sujal */
  var TIPS=[['बिहान सबेरै माछापुच्छ्रे सुनौलो देखिन्छ।','Be up before sunrise. Machhapuchhre turns gold first.'],
    ['ताल बाराही मन्दिर जान डुङ्गा चाहिन्छ।','Tal Barahi stands on an island. Take a boat from the ghat.'],
    ['भालु देख्नुभयो भने नदौड्नुहोस्।','If you meet a bear, do not run. Back away slowly.'],
    ['सबैलाई नमस्ते भन्नुहोस्।',touch?'Say namaste to people, and they answer.':'Press N to say namaste. People answer.'],
    ['सराङकोटबाट प्याराग्लाइडिङ गर्नुहोस्।','The wind lifts you over Sarangkot around midday.'],
    ['बाटो बिर्सनुभयो? नक्सा हेर्नुहोस्।',touch?'Lost? Tap the map, pick a place and follow the blue line.':'Lost? Press M, pick a place and follow the blue line.']];
  function start(){
    L=document.getElementById('loading');if(!L)return;var cv=document.getElementById('cover'),p=document.getElementById('petals'),r=rng(5),i,h='';
    paint(cv);window.addEventListener('resize',function(){if(!L.classList.contains('off'))paint(cv);});
    for(i=0;i<26;i++){var s=9+r()*15;h+='<i style="left:'+(r()*104-2).toFixed(1)+'%;width:'+s.toFixed(0)+'px;height:'+(s*0.8).toFixed(0)+'px;background:'+['#ff8fa8','#ffb3c0','#ff9a2e','#ffc45c','#f2647e'][i%5]+';animation-duration:'+(9+r()*9).toFixed(1)+'s,'+(2.6+r()*3).toFixed(1)+'s;animation-delay:-'+(r()*18).toFixed(1)+'s,-'+(r()*4).toFixed(1)+'s"></i>';}
    p.innerHTML=h;h='';for(i=0;i<12;i++)h+='<i></i>';document.getElementById('loadLamps').innerHTML=h;
    var n=Math.floor(Math.random()*TIPS.length);function tip(){var t=TIPS[n++%TIPS.length];document.getElementById('tipNe').textContent=t[0];document.getElementById('tipEn').textContent=t[1];}tip();var iv=setInterval(function(){if(L.classList.contains('off'))clearInterval(iv);else tip();},5200);
    step('engine',0.15);
  }
  return {paint:paint,step:step,start:start,parts:PARTS,tips:TIPS};
})();
COVER.start();
