// node look.js tag W H  "x,y,headingDeg[,cam]" ...
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');
const [,,tag,W,H,...pts]=process.argv;
(async()=>{let t=fs.readFileSync('/home/user/src/game.html','utf8');const i=t.lastIndexOf('\nframe();');
t=t.slice(0,i)+"\nwindow.__g={state,renderer,scene,camera,input,updatePlaying,handleSimEvents,updateHUD,missionFrame,animateAvatar,placeAvatar,updateAmbient,updateParticles,updateCamera,cullChunks,startScene,camPos,camTarget,cityY,mainAt,get CITY_S0(){return CITY_S0},setHour,dayFrame};"+t.slice(i+9);
const f=`/home/user/work/lk_${tag}.html`;fs.writeFileSync(f,t);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+W,height:+H}});p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').slice(0,400)));p.on('console',m=>{if(m.type()=='error')console.log('CON',m.text().slice(0,500))});
const t0=Date.now();await p.goto('file://'+f);await p.waitForFunction('window.__g',{timeout:30000});console.log('load ms',Date.now()-t0);
await p.evaluate(c=>__g.startScene(c),+(process.env.CH||5));let n=0;
for(const q of pts){const a=q.split(',').map(Number);const r=await p.evaluate(a=>{const g=__g,s=g.state,S0=g.CITY_S0;if(a[0]===999){const m=g.mainAt(a[1],0);a=[m.dx,m.s-S0,m.h*180/Math.PI+a[2],a[3],a[4],a[5]];}document.getElementById('banner').style.display='none';s.rideIn=0;if(a[5])g.setHour(a[5]);s.dx=a[0];s.s=a[1]+(+S0);s.rel=a[2]*Math.PI/180;s.camYaw=-s.rel;s.mission.wait=99;if(a[4])s.mission.on=true;
 g.camPos.set(a[0]-Math.sin(s.rel)*11,g.cityY(a[0],a[1])+4.6,-s.s+Math.cos(s.rel)*11);g.camTarget.set(a[0]+Math.sin(s.rel)*12,g.cityY(a[0],a[1])+2.3,-s.s-Math.cos(s.rel)*12);
 for(let i=0;i<40;i++){window.T=(window.T||0)+1/60;g.updatePlaying(1/60,T);g.handleSimEvents();g.updateHUD(1/60);g.missionFrame(1/60);g.animateAvatar(1/60,T);g.placeAvatar(1/60,T,false);g.updateAmbient(1/60,T);g.updateCamera(1/60,T);}
 if(a[3]){g.camera.position.set(a[0],a[3],-s.s+a[3]*.9);g.camera.lookAt(a[0]+Math.sin(s.rel)*60,0,-s.s-Math.cos(s.rel)*60)}
 g.cullChunks(s.s);g.renderer.info.reset();g.renderer.render(g.scene,g.camera);return {at:[s.dx|0,s.s-S0|0],calls:g.renderer.info.render.calls,tris:g.renderer.info.render.triangles,err:document.getElementById('err').textContent}},a);console.log(q,JSON.stringify(r));
 await p.screenshot({path:`/home/user/work/lk_${tag}_${n++}.png`,timeout:90000});}
await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)})
