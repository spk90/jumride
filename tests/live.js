// Two and a half minutes of street life in five places: nobody stuck, lost or inside a house. node tests/live.js
const H=require('./h.js');
(async()=>{const g=await H.open({w:640,h:360});for(const [ch,x,y,hr] of [[5,-36,110,10],[5,1700,400,17],[7],[8],[6]]){await g.p.evaluate(()=>new Promise(r=>__g.loadMaps(['nayapul','chhomrong','sanctuary'],r)));await g.p.evaluate(c=>__g.startScene(c),ch);await g.p.waitForFunction("__g.state.mode==='playing'");
console.log(ch,JSON.stringify(await g.p.evaluate(async([x,y,hr])=>{const g=__g;g.state.mission.wait=1e9;g.setHour(hr||10);if(x!==undefined)await goTo(x,y,0);g.state.mission.wait=1e9;const t0=performance.now();let mx=0,still=0,wh=0,inh=0,n=0,says=0;const T={};
for(let i=0;i<60*150;i++){const a=performance.now();g.updatePlaying(1/60,i/60);g.handleSimEvents();mx=Math.max(mx,performance.now()-a);if(i%120===119){const L=g.LIFE.list;n+=L.length;L.forEach(a=>{T[a.t]=(T[a.t]||0)+1;if(a.t>=6&&a.t<10){wh++;if(a.v<.3)still++}if(!a.still&&__e('insideHouse')(a.x,a.y))inh++;if(isNaN(a.x))throw Error('nan')});if(g.LIFE.say)says++}}
for(const k in T)T[k]=+(T[k]/75).toFixed(1);return {msPerStep:+((performance.now()-t0)/9000).toFixed(3),max:+mx.toFixed(1),avg:n/75|0,T,wheelsStopped:+(still/wh).toFixed(2),inHouse:+(inh/n).toFixed(3),says}},[x,y,hr])))}
await g.close()})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)})
