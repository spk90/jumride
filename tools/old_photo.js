// Takes Grandfather's old photo again, from PLACE at base camp. Do this when the land there changes.
// node tools/old_photo.js /tmp/raw.png && python3 tools/old_photo.py /tmp/raw.png maps/photo.jpg
const H=require('../tests/h.js'),out=process.argv[2];
(async()=>{const g=await H.open({w:1080,h:720});await g.p.evaluate(()=>__g.startScene(6));await g.p.waitForFunction("__g.state.mode==='playing'");
await g.p.evaluate(async()=>{const g=__g,P=__e('PLACE');g.setHour(9.5);await goTo(P.x,P.y,119);step(20);
  for(const id of ['hud','bubble','banner','osm','fps'])if(document.getElementById(id))document.getElementById(id).style.display='none';__e('avatar').visible=false;__e('walkerG').visible=false;g.LIFE.kinds.forEach(k=>k.m.visible=false);__e('villagers').forEach(v=>v.g.visible=false);__e('snow').visible=false;
  const c=g.camera,y=g.cityY(P.x,P.y)+P.up;c.fov=P.fov;c.updateProjectionMatrix();c.position.set(P.x,y,-(P.y+g.CITY_S0));c.lookAt(P.x+Math.sin(P.head)*Math.cos(P.pitch),y+Math.sin(P.pitch),-(P.y+g.CITY_S0)-Math.cos(P.head)*Math.cos(P.pitch));g.renderer.render(g.scene,c)});
await g.p.locator('canvas').first().screenshot({path:out,timeout:90000});await g.close()})().catch(e=>{console.log(e.message.slice(0,500));process.exit(1)});
