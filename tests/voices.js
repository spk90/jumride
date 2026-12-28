// Voices and the crowd at Lakeside: every spoken line has a recording, people talk, and the street is busy.
const h=require('./h');(async()=>{
  const g=await h.open({init:"addEventListener('DOMContentLoaded',()=>{})"}),p=g.p;let bad=0;const ok=(c,t)=>{console.log(c?'ok  ':'FAIL',t);if(!c)bad++};
  await p.evaluate(()=>{__e('initAudio()')});
  await p.waitForFunction('MAPS.voices',{timeout:20000});
  const miss=await p.evaluate(()=>{const V=MAPS.voices,L=__e('LINES'),C=__e('CHATS'),S=__e('STORY'),m=[],need=i=>{if(!V[i])m.push(i)};
    for(const k in L)L[k].forEach((_,i)=>k==='monk'?need(k+(i+1)):['m','f'].forEach(x=>need(k+(i+1)+x)));
    for(const k in C)C[k].forEach((c,n)=>c.forEach((_,i)=>['m','f'].forEach(x=>need(k+(n+1)+'abcd'[i]+x))));
    __e('CALLS').forEach((_,i)=>['m','f'].forEach(x=>need('sell'+(i+1)+x)));
    for(const w in S.people)['lines','idle'].forEach(k=>(S.people[w][k]||[]).forEach(l=>need(l.id)));need('end1');need('end2');need('end3');need('crowd');return m});
  ok(!miss.length,'every line has a recording '+miss);
  const dec=await p.evaluate(async()=>{const o=[];for(const id of Object.keys(MAPS.voices)){const d=await new Promise(r=>{__e('withClip')(id,b=>r([b.duration,b.getChannelData(0).reduce((m,v)=>Math.max(m,Math.abs(v)),0)]));setTimeout(()=>r(null),4000)});if(!d||d[0]<0.3||d[1]<0.05)o.push(id+':'+d)}return o});
  ok(!dec.length,'every recording opens and is not silent '+dec);
  const r=await p.evaluate(async()=>{const s=__g.state,n=__e('nearestStreet')(-150,40),q=[n.x,n.y];__g.setHour(9);s.mode='playing';s.opening=0;await goTo(q[0],q[1],0);s.mounted=false;__e("LIFE.fill=2;LIFE.look=0");
    window.EV=[];s.at=[q[0],q[1]];const old=__e('hearVoice');window.__hv=old;__e("hearVoice=function(e,k){EV.push([e.id,k,T]);__hv(e,k);}");
    step(4);__e('LIFE').list.filter(a=>a.pals).slice(0,1).forEach(a=>{s.dx=a.x+4;s.s=a.y+__g.S0});const L=()=>__e('LIFE').list.filter(a=>a.t<=5);const n0=L().length;step(60*30,false);const talk=EV.slice();step(1);
    const i=__g.renderer.info.render;return {n0,n:L().length,still:L().filter(a=>a.still).length,busy:__e('LIFE').busy,ev:talk.map(e=>e[0]+(e[1]<1?'~':'')),at:s.at,calls:i.calls,tris:i.triangles}});
  console.log(JSON.stringify(r));
  ok(r.n>=70,'a busy street: '+r.n+' people');ok(r.ev.filter(e=>!e.endsWith('~')).length>=3,'people talk near you');ok(r.ev.filter(e=>e.endsWith('~')).length>=3,'voices further off');
  await g.shot('voices');
  const t=await p.evaluate(async()=>{const o={};__e("sayAloud('didi1')");await new Promise(r=>setTimeout(r,300));o.on=!!__e('voice');__e("hideTalk()");o.off=!__e('voice');return o});
  ok(t.on&&t.off,'a story line is spoken, and stops when the talk closes');
  ok(!(await p.evaluate(()=>document.getElementById('err').textContent)),'no error');
  console.log(bad?bad+' FAILED':'ALL PASS');await g.close()})().catch(e=>{console.log('CRASH',e);process.exit(1)});
