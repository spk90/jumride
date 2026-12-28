// Long rides across the map. Every frame is simulated at 60 a second; reports how long the tile work takes in a frame,
// whether ground or houses were ever missing close to the player, and whether far tiles were let go.
const H=require('./h.js');
(async()=>{const g=await H.open({});await g.p.evaluate(()=>__g.startScene(5,{on:true}));let bad=0;
for(const [name,x0,y0,x,y] of [['Lakeside to the Peace Pagoda',-60,-250,-1200,-1000],['Lakeside to Sarangkot',-60,300,-870,3812],['along the lake to Pame',-22,1267,-3000,2650]]){
 const r=await g.p.evaluate(async([x0,y0,x,y])=>{const g=__g,s=g.state,S=g.CITY_S0;s.mission.on=false;__e('setGoal')(x,y,3);const n=g.nearestStreet(x0,y0);await goTo(n.x,n.y,0);s.mounted=true;const q=g.CITY.nodes[g.CITY.goal];
  const total=g.routeFrom(s.dx,s.s-S,1e9).left;let ms=[],cull=[],miss=0,missG=0,t=0,stuck=0,st=0,maxT=0;const run=__e('runTileJobs'),up=__e('updatePlaying'),near=__e('tileDist');const tl=g.CITY.tl;const w0=performance.now();
  for(let f=0;f<60*900;f++){t+=1/60;s.mission.wait=99;s.stamina=100;const X=s.dx,Y=s.s-S;if(Math.hypot(X-q.x,Y-q.y)<14||performance.now()-w0>45000)break;
   if(f%5===0){const r=g.routeFrom(X,Y,60),a=g.along(r,Math.hypot(r[0][0]-X,r[0][1]-Y)>4?2:6);let h=Math.atan2(a.x-X,a.y-Y)-s.rel;h=Math.atan2(Math.sin(h),Math.cos(h));g.input.right=h>.06;g.input.left=h<-.06;g.input.forward=true;g.input.rein=Math.abs(h)>.9;g.input.gallopKey=Math.abs(h)<.35}
   up(1/60,t);g.handleSimEvents();if(s.speed<.6){st++;stuck=Math.max(stuck,st)}else st=0;
   if(f%18===0){const a=performance.now();g.cullTiles();cull.push(performance.now()-a);for(const q of tl){const d=near(q,X,Y);if(d<300&&!q.detail&&f>60)miss++;if(d<500&&!q.ground)missG++}maxT=Math.max(maxT,tl.filter(q=>q.detail).length);await new Promise(r=>setTimeout(r,0))}
   const a=performance.now();run(3);ms.push(performance.now()-a)}
  Object.assign(g.input,{left:false,right:false,forward:false,gallopKey:false,rein:false});
  const S2=a=>{a=a.slice().sort((x,y)=>x-y);return {med:+a[a.length>>1].toFixed(1),p99:+a[a.length*.99|0].toFixed(1),max:+a[a.length-1].toFixed(1),over8:a.filter(v=>v>8).length}};
  return {left:Math.hypot(s.dx-q.x,s.s-S-q.y)|0,total:total|0,sec:t|0,stuck:+(stuck/60).toFixed(1),jobs:S2(ms),cull:S2(cull),missingHouses:miss,missingGround:missG,detail:maxT,houses:g.CITY.houses.length,heapMB:performance.memory.usedJSHeapSize/1e6|0,err:document.getElementById('err').textContent}},[x0,y0,x,y]);
 const ok=r.left<20&&!r.missingGround&&!r.missingHouses&&!r.err&&r.stuck<6;if(!ok)bad++;console.log(ok?'ok  ':'FAIL',name,JSON.stringify(r));await g.p.evaluate(()=>step(2));await g.shot('stream_'+name.split(' ').pop())}
console.log(bad?'FAILED':'ALL PASS');await g.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)})
