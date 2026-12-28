// Test helper: serves the game folder, stops its own draw loop, and hands the inside of the game to the test.
const fs=require('fs'),path=require('path'),http=require('http');
let pw;try{pw=require('playwright')}catch(e){pw=require('/opt/node22/lib/node_modules/playwright')}
const ROOT=path.join(__dirname,'..'),TYPE={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg'};
exports.OUT=process.env.OUT||'/tmp';
exports.open=async(o={})=>{
  const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0].replace(/\/$/,'/index.html')));
    if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
    let b=fs.readFileSync(f);
    if(f.endsWith('js/game.js')){let t=b.toString();const i=t.lastIndexOf('})();');t=t.slice(0,i)+"\nwindow.__e=function(c){return eval(c)};"+t.slice(i);if(!o.live)t=t.replace('\n  frame();\n','\n  window.__ready=1;\n');b=t}
    r.writeHead(200,{'content-type':TYPE[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b)});
  await new Promise(r=>srv.listen(0,r));
  const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--expose-gc']});
  const ctx=await b.newContext({viewport:{width:o.w||1100,height:o.h||640},hasTouch:!!o.touch});if(o.init)await ctx.addInitScript(o.init);
  const make=async()=>{const p=await ctx.newPage();
  p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').slice(0,500)));p.on('console',m=>{if(m.type()=='error')console.log('CON',m.text().slice(0,400))});
  const t0=Date.now();await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(o.live?"document.getElementById('loading').classList.contains('off')":'window.__ready',{timeout:60000});
  console.log('loaded in',Date.now()-t0,'ms');
  await p.evaluate(()=>{
    const N=['state','renderer','scene','camera','input','PATH','CITY','CITY_START','CITY_S0','CITY_DATA','muted','masterGain','audioCtx','worldClock','LAMP','DAYN','DAY','travelling','camPos','camTarget','LIFE','PARK','eAction','NET','PHOTO','netFrame','doE','TILE','midBlocks','tileJob','MAPS','updatePlaying','handleSimEvents','updateHUD','missionFrame','animateAvatar','placeAvatar','updateAmbient','updateParticles','updateCamera','cullChunks','startScene','snapshotPlayer','startChapterReal','cityY','insideHouse','cityFree','routeFrom','along','nearestStreet','mainAt','dryAt','dayFrame','setHour','runTileJobs','settleTiles','filesNear','loadMaps','openMap','drawMinimap','kindAt','cullTiles'];
    window.__g=new Proxy({},{get:(_,k)=>k==='S0'?__e('CITY_S0'):__e('typeof '+k+'==="undefined"?undefined:'+k)});
    window.T=0;
    window.step=(n,draw=true)=>{const g={};N.forEach(k=>g[k]=__g[k]);const st=g.state;for(let i=0;i<n;i++){T+=1/60;if(st.mode==='playing'){g.updatePlaying(1/60,T);g.handleSimEvents();if(draw)g.updateHUD(1/60)}g.dayFrame(1/60);g.missionFrame(1/60);
      if(draw){g.animateAvatar(1/60,T);g.placeAvatar(1/60,T,false);g.netFrame(1/60,T);g.updateAmbient(1/60,T);g.updateParticles(1/60);__e('heroFrame')(1/60,T);g.updateCamera(1/60,T)}}
      if(draw&&draw!=='move'){g.cullChunks(st.s);for(let i=0;i<20;i++)g.runTileJobs(8);__e('cloudFrame')(1/60);g.renderer.render(g.scene,g.camera)}
      return {mode:st.mode,x:+st.dx.toFixed(1),y:+(st.s-__g.CITY_S0).toFixed(1),v:+st.speed.toFixed(1),on:st.mounted,mis:st.mission.on,offer:st.mission.offer,err:document.getElementById('err').textContent,place:(document.getElementById('banner')||{}).textContent||''}};
    window.goTo=async(x,y,deg)=>{const g=__g,s=g.state;s.dx=x;s.s=y+g.CITY_S0;if(deg!==undefined)s.rel=deg*Math.PI/180;s.speed=0;s.camYaw=-s.rel;
      if(g.CITY.tl){await new Promise(r=>g.loadMaps(g.filesNear(x,y,1000),r));g.settleTiles(560,900)}
      const h=g.cityY(x,y);g.camPos.set(x-Math.sin(s.rel)*11,h+4.6,-s.s+Math.cos(s.rel)*11);g.camTarget.set(x+Math.sin(s.rel)*12,h+2.3,-s.s-Math.cos(s.rel)*12)};
  });
  return {p,step:(n,d)=>p.evaluate(([n,d])=>step(n,d),[n,d]),shot:n=>p.screenshot({path:exports.OUT+'/'+n+'.png',timeout:90000})}};
  return Object.assign(await make(),{more:make,close:async()=>{await b.close();srv.close()}});
};
