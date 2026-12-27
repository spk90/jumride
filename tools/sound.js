/* ================= SOUND =================
   Everything you hear is made here by the browser: no recordings, nothing to
   download. SOUND_MIX says how loud each thing is; change a number to change
   the balance. soundFrame() runs ten times a second and only turns volumes up
   and down, by where you are, how fast you go and the hour. */
var SOUND_MIX={wind:0.42,hoof:0.8,harness:0.07,bell:0.5,music:0.44,lake:0.30,river:0.5,crickets:0.09,birds:0.10};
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
  /* the far-off tune: one way in, a little direct and mostly echo */
  S.musicPan=panNode(echo);N.music=gainNode(0,S.musicPan);S.musicF=filterNode('lowpass',1900,0.3,N.music);N.musicDry=gainNode(0.18);N.music.connect(N.musicDry);
  S.breath=white;snd=S;
}
function playBuf(buf,vol,rate,pan,echo,delay){
  if(!audioCtx||!snd||muted||document.hidden)return;
  var s=audioCtx.createBufferSource(),g=audioCtx.createGain(),p=panNode(echo?snd.echo:masterGain);
  s.buffer=buf;s.playbackRate.value=rate||1;g.gain.value=vol;if(p.pan)p.pan.value=clamp(pan||0,-1,1);
  s.connect(g);g.connect(p);if(echo&&echo<1){var d=gainNode(vol*(1-echo));s.connect(d);}
  s.start(audioCtx.currentTime+(delay||0));
}
/* ---- hooves: four beats at a walk, two at a trot, a rolling run at a gallop ---- */
var GAITS=[[0,0.25,0.5,0.75],[0,0.07,0.5,0.57],[0,0.13,0.3,0.42]];
function hoofBeats(cycle,speed){ /* how many hoof falls have happened by this point of the stride */
  var g=GAITS[speed<8?0:speed<15?1:2],w=Math.floor(cycle),f=cycle-w,n=w*4,i;for(i=0;i<4;i++)if(g[i]<=f)n++;return n;
}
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
  var N=snd.n,now=audioCtx.currentTime,h=worldClock.hour,warm=isSunset(),town=isTown()&&!isAlpine(),high=isAlpine(),live=state.mode==='playing'?1:0.4,sp=clamp(state.speed/24,0,1);
  function to(g,v,k){g.gain.setTargetAtTime(v*live,now,k||0.35);}
  var gust=0.5+0.5*Math.sin(t*0.31)*Math.sin(t*0.13+1)+0.18*Math.sin(t*0.9+2);gust=clamp(gust,0,1);
  var night=warm?clamp(smooth(18.4,19.6,h)+1-smooth(4.6,5.6,h),0,1):0,day=warm?smooth(5,5.7,h)*(1-smooth(18,18.9,h)):1;
  to(N.wind,SOUND_MIX.wind*(high?0.27+gust*0.42:0.14+gust*0.22)+sp*0.1,0.5);
  snd.windF.frequency.setTargetAtTime(260+gust*(high?420:240)+sp*420,now,0.5);
  to(N.whistle,SOUND_MIX.wind*(high?gust*gust*0.16:0),0.8);snd.whistleF.frequency.setTargetAtTime(640+gust*520,now,0.8);
  var lake=town?clamp(1-(cityY(state.dx,state.s-CITY_S0)-0.2)/4.5,0,1):0;                              /* small waves near the shore */
  snd.wash+=step;to(N.lake,SOUND_MIX.lake*lake*(0.35+0.65*Math.pow(0.5+0.5*Math.sin(snd.wash*1.5+Math.sin(snd.wash*0.37)*2),2)),0.2);
  to(N.river,SOUND_MIX.river*(warm&&!isTown()?clamp(0.17-state.dx*0.006,0.05,0.3):0));
  to(N.crickets,SOUND_MIX.crickets*night*(high?0.25:1),0.8);
  if(state.mode!=='playing')return;
  /* birds by day, busiest at dawn */
  snd.nextBird-=step;if(snd.nextBird<0){snd.nextBird=(h>5&&h<7.5?0.7:2.2)+Math.random()*(high?14:4);if(day>0.3&&!high&&!muted)chirp();}
  /* bells: the island temple in town, grazing yaks up high */
  snd.nextBell-=step;if(snd.nextBell<0){
    if(town){var b=hearFrom(TEMPLE_AT[0],TEMPLE_AT[1],1500);snd.nextBell=(h>4.8&&h<8||h>17.3&&h<19.5?11:26)+Math.random()*12;if(night<0.95||h>4.4&&h<6)playBuf(snd.temple,SOUND_MIX.bell*(0.12+b.near*b.near),1,b.pan,0.6);}
    else if(high){snd.nextBell=2.5+Math.random()*7;var side=Math.random()*1.6-0.8,r=0.85+Math.random()*0.3;playBuf(snd.yak,SOUND_MIX.bell*(0.5+Math.random()*0.5),r,side,0.6);if(Math.random()<0.6)playBuf(snd.yak,SOUND_MIX.bell*0.45,r,side,0.6,0.32+Math.random()*0.2);}
    else snd.nextBell=8;}
  /* music far away: from the lakeside street in town, lone flute in the hills. Your own songs come first. */
  var own=typeof musicAudio!=='undefined'&&!musicAudio.paused,m=town?hearFrom(MUSIC_AT[0],MUSIC_AT[1],1300):{near:high?0.45:0.6,pan:high?0.3:0};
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
