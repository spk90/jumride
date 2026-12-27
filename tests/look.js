// Pictures from chosen spots: OUT=dir CH=5 node tests/look.js tag W H "x,y,heading,mission,hour,camHeight" ("999,distance along the main road,heading offset,...")
const H=require('./h.js');const [,,tag,W,Hh,...pts]=process.argv;
(async()=>{const g=await H.open({w:+W,h:+Hh}),ch=+(process.env.CH||5);await g.p.evaluate(c=>__g.startScene(c),ch);await g.p.waitForFunction("__g.state.mode==='playing'");let n=0;
for(const q of pts){const r=await g.p.evaluate(async a=>{let g=__g;if(a[0]===999){const m=g.mainAt(a[1],0);a[0]=m.dx;a[1]=m.s-g.CITY_S0;a[2]+=m.h*180/Math.PI}
  document.getElementById('banner').style.display='none';if(a[4])g.setHour(a[4]);g.state.mission.wait=99;if(a[3])g.state.mission.on=true;const t0=performance.now();await goTo(a[0],a[1],a[2]);const ms=performance.now()-t0;const r=step(40);
  if(a[5]){const s=g.state,c=g.camera;c.position.set(s.dx-Math.sin(s.rel)*a[5]*.6,g.cityY(s.dx,s.s-g.CITY_S0)+a[5],-s.s+Math.cos(s.rel)*a[5]*.6);c.lookAt(s.dx+Math.sin(s.rel)*a[5],g.cityY(s.dx,s.s-g.CITY_S0),-s.s-Math.cos(s.rel)*a[5])}
  g.renderer.info.reset();g.renderer.render(g.scene,g.camera);return {...r,settle:ms|0,calls:g.renderer.info.render.calls,ktris:g.renderer.info.render.triangles/1000|0}},q.split(',').map(Number));
 console.log(q,JSON.stringify(r));await g.shot('lk_'+tag+'_'+n++)}
await g.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)})
