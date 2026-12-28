// Decks you can walk on: up the steps of a cafe, onto its deck, to the water side, and off again. Horses stay outside.
const h=require('./h');(async()=>{const g=await h.open(),p=g.p;let bad=0;const ok=(c,t)=>{console.log(c?'ok  ':'FAIL',t);if(!c)bad++};
await p.click('#sunsetRideBtn');await p.waitForFunction("__g.state.mode==='playing'",{timeout:60000});
const r=await p.evaluate(async()=>{const s=__g.state,C=__e('CITY'),out=[];s.opening=0;s.mission.talk=null;const foot=()=>__e('footY()');
 const walk=(tx,ty,n=400)=>{for(let i=0;i<n;i++){const dx=tx-s.dx,dy=ty-(s.s-__g.S0);if(Math.hypot(dx,dy)<.35)break;s.rel=Math.atan2(dx,dy);__g.input.forward=true;step(1,false)}__g.input.forward=false;s.speed=0;step(3,false);return Math.hypot(tx-s.dx,ty-(s.s-__g.S0))};
 for(let n=0;n<C.cafeAt.length;n++){const q=C.cafeAt[n],at=(x,z)=>[q[0]-Math.cos(q[2])*x+Math.sin(q[2])*z,q[1]+Math.sin(q[2])*x+Math.cos(q[2])*z];
  await goTo(...at(0,10),0);s.mounted=false;__e('LIFE.list.slice().forEach(lifeDrop)');s.foot=null;step(2,false);const d1=walk(...at(0,5.2)),f=foot();const d2=walk(...at(0,10));
  await goTo(...at(7,-3.1),0);s.mounted=false;const d3=walk(...at(3,-3.1)),b=foot();out.push([n,+d1.toFixed(1),+(f-q[3]).toFixed(2),+d2.toFixed(1),+d3.toFixed(1),+(b-q[3]).toFixed(2)])}
 const q=C.cafeAt[0],at=(x,z)=>[q[0]-Math.cos(q[2])*x+Math.sin(q[2])*z,q[1]+Math.sin(q[2])*x+Math.cos(q[2])*z];await goTo(...at(0,11),0);s.mounted=true;const hd=walk(...at(0,4.5),200);return {out,hd,n:C.cafeAt.length}});
console.log(JSON.stringify(r));ok(r.n>=10,'cafes along the lake: '+r.n);ok(r.out.filter(o=>o[2]>.05&&o[2]<.2).length>=r.n-1,'front decks can be walked on');ok(r.out.filter(o=>o[5]>.05&&o[5]<.2).length>=r.n*.7,'water decks too');ok(r.hd>1,'the horse stays outside');
ok(!(await p.evaluate(()=>document.getElementById('err').textContent)),'no error');console.log(bad?bad+' FAILED':'ALL PASS');await g.close()})().catch(e=>{console.log('CRASH',e);process.exit(1)});
