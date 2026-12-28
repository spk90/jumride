// The street at Hallan Chowk: painted houses, signs, parked bikes, wires and a clean crossing. node tests/town.js
const H=require('./h.js');let bad=0;const ok=(c,l)=>{console.log(c?'ok  ':'FAIL',l);if(!c)bad++};
(async()=>{const g=await H.open({}),ev=(f,a)=>g.p.evaluate(f,a),errs=[];g.p.on('console',m=>{if(m.type()==='error'||/shader|program/i.test(m.text()))errs.push(m.text().slice(0,300))});
await ev(()=>{__g.startScene(5,{on:true});__g.state.mission.wait=1e9});await g.p.waitForFunction("__g.state.mode==='playing'");
const r=await ev(async()=>{const G=__g,q=G.nearestStreet(22,500);await goTo(q.x,q.y,0);const s0=G.state.s,x0=G.state.dx;step(120);
 const A=TOWN.AREA,houses=[],town=[];G.CITY.tl.forEach(t=>{(t.houses||[]).forEach(b=>{if(b.kit)houses.push(b)});if(t.town)town.push(...t.town)});
 let onRoad=0,inHouse=0,cap=0,bikes=0;const M=new (__e('THREE').Matrix4)(),TM=__e('TM');
 G.CITY.tl.forEach(t=>t.detail&&t.detail.children.forEach(m=>{if(m.material===TM.cap)cap+=m.geometry.index.count/3;
   if(m.isInstancedMesh&&(TOWN.made().bike.includes(m.geometry)||TOWN.made().less.includes(m.geometry)))for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const X=M.elements[12],Y=-M.elements[14]-G.S0,s=G.nearestStreet(X,Y);bikes++;if(s.d<s.g[2]-2.2)onRoad++;if(__e('insideHouse')(X,Y))inHouse++}}));
 const R=G.renderer;R.info.reset();R.render(G.scene,G.camera);
 return {houses:houses.length,floors:houses.reduce((m,b)=>Math.max(m,b.f),0),far:houses.filter(b=>Math.hypot(b.x-A[0],b.y-A[1])>A[2]).length,old:G.CITY.tl.some(t=>t.detail&&(t.houses||[]).some(b=>!b.kit&&Math.hypot(b.x-A[0],b.y-A[1])<A[2])),parts:town.length,bikes,onRoad,inHouse,cap,moved:Math.hypot(G.state.s-s0,G.state.dx-x0),signs:TOWN.SIGNS.length,calls:R.info.render.calls,tris:R.info.render.triangles,err:document.getElementById('err').textContent}});
ok(r.houses>40&&!r.far&&!r.old,r.houses+' houses from the new kit, all inside the zone, none of the old kind left there');
ok(r.floors<=5&&r.floors>=4,'the tallest has '+r.floors+' floors');
ok(r.bikes>30&&!r.onRoad&&!r.inHouse,r.bikes+' parked bikes, '+r.onRoad+' in the driving lane, '+r.inHouse+' in a house');
ok(r.cap>0,'crossings have their own piece of tar');
ok(r.moved<0.05,'the horse stands still ('+r.moved.toFixed(3)+' m)');
ok(r.calls<460&&r.tris<1.35e6,'cost: '+r.calls+' draws, '+(r.tris/1000|0)+'k triangles');
const back=await ev(async()=>{const n=()=>__g.renderer.info.memory.geometries;const a=n();for(let i=0;i<2;i++){await goTo(1764,372,0);step(10);await goTo(22,500,0);step(10)}return [a,n()]});
ok(back[1]<=back[0]+60,'leaving and coming back keeps memory level ('+back+')');
ok(!errs.length&&!r.err,'no errors '+(errs[0]||r.err));
await g.close();console.log(bad?'FAILED':'PASS');process.exit(bad?1:0)})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)})
