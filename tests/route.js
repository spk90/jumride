// The trail in every stretch must lie on the real line to base camp, and the travel cards must join up with it.
const H=require('./h.js');(async()=>{const g=await H.open({});await g.p.evaluate(()=>new Promise(r=>__g.loadMaps(['nayapul','chhomrong','sanctuary'],r)));let bad=0;
for(const [ch,name] of [[5,'Pokhara'],[7,'Nayapul'],[8,'Chhomrong'],[6,'Sanctuary']]){const r=await g.p.evaluate(ch=>{__g.startScene(ch,{mission:true,mounted:true});const Z=__e('ZONE'),S=__e('STRETCHES').find(q=>q.ch===ch),kx=111320*Math.cos(Z.lat*Math.PI/180),ll=(x,y)=>[Z.lat+y/110830,Z.lng+x/kx];
  const L=[];for(let i=0;i<__e('ROUTE_DATA').km.length;i++){const p=__e('routeLL')(i);L.push([(p[0]-Z.lng)*kx,(p[1]-Z.lat)*110830])}
  const off=(x,y)=>{let b=1e9;for(let i=1;i<L.length;i++){const a=L[i-1],c=L[i],ex=c[0]-a[0],ey=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*ex+(y-a[1])*ey)/((ex*ex+ey*ey)||1)));b=Math.min(b,Math.hypot(a[0]+ex*t-x,a[1]+ey*t-y))}return b};
  const m=__g.CITY.main,D=[];for(let d=0;d<m[m.length-1][2];d+=20){const q=__g.along(m,d);D.push(off(q.x,q.y))}D.sort((a,b)=>a-b);const e=__g.CITY.nodes[__g.CITY.goal];
  const o=[(S.out[1]-Z.lng)*kx,(S.out[0]-Z.lat)*110830];return {metres:m[m.length-1][2]|0,medianOff:D[D.length>>1]|0,p90:D[D.length*.9|0]|0,cardStartsFromEnd:Math.hypot(o[0]-e.x,o[1]-e.y)|0}},ch);
 const ok=r.medianOff<25&&r.cardStartsFromEnd<150;if(!ok)bad++;console.log(ok?'ok  ':'FAIL',name,JSON.stringify(r))}
console.log(bad?'FAILED':'ALL PASS');await g.close()})()
