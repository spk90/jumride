// The ending: finds the place, matches the photo, ties the flag. node tests/ending.js [W H tag]
const H=require('./h.js');const [,,W=1280,HH=720,tag='end']=process.argv;let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n,x===undefined?'':x);if(!c)bad++};
(async()=>{const g=await H.open({w:+W,h:+HH,touch:+W<900}),p=g.p;await p.evaluate(()=>{__g.startScene(6,{mission:true,mounted:true});__e('storyGoal()')});await p.waitForFunction("__g.state.mode==='playing'");
const E=()=>p.evaluate(()=>{const m=__g.state.mission;return {ph:m.end&&m.end.phase,h:m.end&&+m.end.h.toFixed(2),done:!!m.done,act:__g.eAction(),mode:__g.state.mode,err:document.getElementById('err').textContent}});
await p.evaluate(async()=>{__g.setHour(9.5);await goTo(100,48,60);step(40)});let e=await E();ok('no prompt while far away',e.act!=='match',e.act);await g.shot('lk_'+tag+'_0');
await p.evaluate(async()=>{await goTo(116,42,60);step(10)});e=await E();ok('prompt at the place',e.act==='match');
await p.keyboard.press('KeyE');await g.step(8);e=await E();ok('photo is up',e.ph==='match',e.h);await g.shot('lk_'+tag+'_1');
const k=e.h>0?'ArrowLeft':'ArrowRight';await p.keyboard.down(k);let n=0;while(n++<60){await g.step(6,false);e=await E();if(Math.abs(e.h)<0.06||e.ph!=='match')break}await p.keyboard.up(k);await g.step(3);await g.shot('lk_'+tag+'_2');
await g.step(40);e=await E();ok('turning matches the photo',e.ph==='there',n);await g.step(150);await g.shot('lk_'+tag+'_3');await g.step(250);e=await E();ok('time to tie',e.ph==='tie');await g.shot('lk_'+tag+'_4');
if(+W<900)await p.locator('#endAct').click();else await p.keyboard.press('KeyE');await g.step(90);e=await E();ok('tying',e.ph==='tying');await g.shot('lk_'+tag+'_5');await g.step(300);await g.shot('lk_'+tag+'_6');e=await E();ok('wind',e.ph==='wind');
await g.step(420);await g.shot('lk_'+tag+'_7');await g.step(260);await p.waitForTimeout(1100);await g.step(2);e=await E();ok('the end',e.mode==='won'&&e.done);await g.shot('lk_'+tag+'_8');
await p.locator('#nextBtn').click();await g.step(60);e=await E();ok('you can stay',e.mode==='playing'&&!e.err&&e.act!=='match',e.act);await g.shot('lk_'+tag+'_9');console.log(bad?'FAILED '+bad:'ALL PASS');await g.close();process.exit(bad?1:0)})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)});
