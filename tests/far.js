// Land that is simple far away and full close by, and that the graphics card forgets behind you: node tests/far.js
const H=require('./h.js');let bad=0;const ok=(c,l)=>{console.log(c?'ok  ':'FAIL',l);if(!c)bad++};
(async()=>{const g=await H.open({w:640,h:360}),ev=(f,a)=>g.p.evaluate(f,a);await ev(()=>new Promise(r=>__g.loadMaps(['nayapul','chhomrong','sanctuary'],r)));
for(const [c,name] of [[7,'Nayapul'],[8,'Chhomrong'],[6,'Sanctuary']]){
 const r=await ev(async c=>{__g.startScene(c,{on:true});const G=__g,s=G.state,L=__e('LODS'),S=G.S0,o={n:L.length,near:0,wrong:0,max:0,tris:0,calls:0,held:0,all:0},len=G.CITY.mainL,seen=new Set();s.mission.on=false;const segs=__e('plantSegs');o.all=segs.length;
  for(let k=0;k<=8;k++){const m=G.mainAt(20+k*(len-40)/8,0);await goTo(m.dx,m.s-S,m.h*57.3);step(2);
   for(const q of L){const d=Math.hypot(q.x-s.dx,q.y-(s.s-S))-q.r;if(d<=0&&q.l!==0)o.near++;if(d>q.at[0]*1.1&&q.l===0)o.wrong++;seen.add(q.l)}
   G.renderer.info.reset();G.renderer.render(G.scene,G.camera);o.tris=Math.max(o.tris,G.renderer.info.render.triangles);o.calls=Math.max(o.calls,G.renderer.info.render.calls);o.held=Math.max(o.held,segs.filter(q=>q.held).length)}
  const m=G.mainAt(20,0);await goTo(m.dx,m.s-S,m.h*57.3);step(3);o.back=segs.filter(q=>q.m.visible).every(q=>q.held);o.levels=[...seen].sort().join('');
  o.err=document.getElementById('err').textContent;return o},c);
 console.log(name,JSON.stringify(r));ok(!r.near,name+': everything you stand in is drawn in full');ok(!r.wrong,name+': far land is drawn simply');ok(c===6||r.levels==='012',name+': all three degrees are used');ok(r.held<r.all*.8&&r.back,name+': what is far behind is let go and comes back');ok(r.tris<520000,name+': at most '+(r.tris/1000|0)+' thousand triangles, '+r.calls+' draws');ok(!r.err,name+': no errors')}
console.log(bad?'FAILED '+bad:'ALL PASS');await g.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
