// Cost of a frame at a few places: node tests/perf.js. The pixel times are for a computer with no graphics card, so only compare them with each other.
const H=require('./h.js');(async()=>{const g=await H.open({w:1280,h:720});const C=(process.env.CH||'5').split(',').map(Number);
await g.p.evaluate(()=>new Promise(r=>__g.loadMaps(['nayapul','chhomrong','sanctuary'],r)));
for(const c of C){await g.p.evaluate(c=>{const t=performance.now();__g.startScene(c);window.B=performance.now()-t},c);
 for(const d of [20,300,700,1200])console.log(c,d,JSON.stringify(await g.p.evaluate(async d=>{const g=__g,m=g.mainAt(d,0),s=g.state;await goTo(m.dx,m.s-g.CITY_S0,m.h*180/Math.PI);step(3);let js=0,rd=0,n=10;for(let i=0;i<n;i++){const a=performance.now();g.animateAvatar(.016,T);g.placeAvatar(.016,T);g.updateAmbient(.016,T);g.updateCamera(.016,T);__e('runTileJobs')(3);const b=performance.now();g.renderer.info.reset();g.renderer.render(g.scene,g.camera);g.renderer.getContext().finish();js+=b-a;rd+=performance.now()-b}
  return {build:B|0,js:+(js/n).toFixed(2),render:+(rd/n).toFixed(0),calls:g.renderer.info.render.calls,ktris:g.renderer.info.render.triangles/1000|0}},d)))}
if(process.env.LEAK){const m=[];for(let i=0;i<8;i++)m.push(await g.p.evaluate(async i=>{__g.startScene([5,7,8,6][i%4]);step(3);await new Promise(r=>setTimeout(r,200));gc();return [performance.memory.usedJSHeapSize/1e6|0,__g.renderer.info.memory.geometries,__g.renderer.info.memory.textures].join('/')},i));console.log('heap MB/geometries/textures after each scene',m.join('  '))}
await g.close()})()
