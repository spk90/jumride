// Homestays and saving: talk, eat, sleep, wake, reload, continue. node tests/home.js [W H]
const H=require('./h.js');const [,,W=1280,HH=720]=process.argv;let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n,x===undefined?'':x);if(!c)bad++};
(async()=>{const g=await H.open({w:+W,h:+HH,touch:+W<900}),p=g.p;let n=0;
for(const c of [7,8,6]){await p.evaluate(c=>{__g.setHour(17);__g.startScene(c,{mission:true,mounted:true});__e('storyGoal()')},c);await p.waitForFunction("__g.state.mode==='playing'");
 const hs=await p.evaluate(()=>__g.CITY.homes.map(h=>[Math.round(h.x),Math.round(h.y),h.en]));ok('homes in '+c,hs.length===(c===7?1:2),JSON.stringify(hs));
 for(let i=0;i<hs.length;i++){await p.evaluate(async i=>{const h=__g.CITY.homes[i],q=__e('homeAt')(h,13,-2);await goTo(q[0],q[1],(h.h*180/Math.PI+180)%360);step(60)},i);await g.shot('lk_hm_'+n++);
  let r=await p.evaluate(()=>[__g.eAction(),document.getElementById('err').textContent]);ok(hs[i][2]+' talk',r[0]==='talk',r);
  const near=await p.evaluate(i=>{const h=__g.CITY.homes[i],q=__e('homeAt')(h,8.6,1.4);return [__g.cityFree(q[0],q[1],0.6),+(h.y0-__g.cityY(q[0],q[1])).toFixed(1)]},i);ok(' wake spot is free',near[0],near[1]);
  for(let k=0;k<4;k++){await p.keyboard.press('KeyE');await g.step(20);if(k===1&&i===0)await g.shot('lk_hm_'+n++)}
  r=await p.evaluate(()=>[!!__g.state.mission.rest,__g.state.mission.talk]);ok(' goes to bed',r[0]&&!r[1]);await g.step(100);await g.step(200);await g.shot('lk_hm_'+n++);await g.step(330);
  r=await p.evaluate(()=>({rest:__g.state.mission.rest,h:__g.worldClock.hour,on:__g.state.mission.on,s:localStorage.getItem('trekking-in-nepal'),mode:__g.state.mode,err:document.getElementById('err').textContent}));ok(' morning',!r.rest&&r.h>6&&r.h<7&&r.on&&r.s&&!r.err,r.h);}}
const s0=await p.evaluate(()=>JSON.parse(localStorage.getItem('trekking-in-nepal')));ok('save says where',s0.z===6,s0.place);
await p.close();const q=await g.more();await q.step(3);const t=await q.p.evaluate(()=>{const b=document.getElementById('continueBtn');return [!b.classList.contains('hidden'),b.textContent]});ok('continue button after reload',t[0],t[1]);await q.shot('lk_hm_title');
await q.p.click('#continueBtn');await q.p.waitForFunction("__g.state.mode==='playing'");await q.step(20);const e=await q.p.evaluate(()=>({x:__g.state.dx,y:__g.state.s-__g.CITY_S0,on:__g.state.mission.on,ph:__g.state.mission.photo,ch:__g.state.chapter,tip:__g.CITY.tip}));ok('back where you slept',Math.hypot(e.x-s0.x,e.y-s0.y)<3&&e.on&&e.ch===6,JSON.stringify(e));
await q.p.evaluate(()=>{const d=__e('SAVE').rec;d.z=5;d.x=-150;d.y=300;d.hx=-148;d.hy=302;d.m.step=1;__e('continueGame')()});await q.p.waitForFunction("__g.state.mode==='playing'");await q.step(60);const f=await q.p.evaluate(()=>[__g.state.chapter,Math.round(__g.state.dx),__g.state.mission.step,document.getElementById('goalEn').textContent]);ok('continue in Pokhara',f[0]===5&&Math.abs(f[1]+150)<12&&f[2]===1,JSON.stringify(f));
console.log(bad?'FAILED '+bad:'ALL PASS',n);await g.close();process.exit(bad?1:0)})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)});
