t=open('/home/user/work/v6.html',encoding='utf8').read()
js=open('/home/user/work/build7/sound.js',encoding='utf8').read()
def R(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:110]);t=t.replace(a,b)
i=t.index("/* evening soundscape: river below");j=t.index("/* ================= POKHARA LAKESIDE (stand-in",i);t=t[:i]+t[j:]
i=t.index("var audioCtx=null,masterGain=null,windGain=null,muted=false;");j=t.index("function tone(freq,dur",i);t=t[:i]+js+t[j:]
R("  if(windGain)windGain.gain.value=0.03+clamp(state.speed/34,0,1)*0.08;\n","")
i=t.index("  if(riverGain){var ev=");j=t.index("  flutterFlags.forEach(",i);t=t[:i]+"  soundFrame(dt,t);\n"+t[j:]
R("var beat=Math.floor(ph/Math.PI);","var beat=hoofBeats(ph/6.2832,hsp);")
R("state.lastHoof=beat;if(isSunset()&&(isCity()?!state.offRoad:Math.abs(state.dx)<4.8))clop(0.12+speedF*0.16);else thump(0.1+speedF*0.2);\n        if(hsp>15){",
  "state.lastHoof=beat;hoofFall(beat,isSunset()&&!isAlpine()&&(isCity()?!state.offRoad:Math.abs(state.dx)<4.8),speedF);\n        if(hsp>15&&beat%2===0){")
i=t.index("  muted=!muted;\n  this.textContent=");j=t.index("});",i);t=t[:i]+"  setMuted(!muted);\n"+t[j:]
R("$('pauseBtn').addEventListener('click',togglePause);","$('pauseBtn').addEventListener('click',togglePause);\n$('muteBtn').addEventListener('click',function(){setMuted(!muted);this.blur();});showMuted();")
R("musicAudio.preload='auto';","musicAudio.preload='auto';musicAudio.muted=muted;")
R('        <button class="iconBtn" id="pauseBtn"','        <button class="iconBtn" id="muteBtn" aria-label="Turn sound off"></button>\n        <button class="iconBtn" id="pauseBtn"')
R("  if(e.code==='KeyV'){","  if(e.code==='KeyU'){if(!e.repeat)setMuted(!muted);return;}\n  if(e.code==='KeyV'){")
R("V view · N namaste","V view · U sound · N namaste")
R("  STEP 5 (the day)","""  STEP 6 (sound)
    Wind, hooves, bells, water, birds, crickets and far-off music are all made
    by code, search "= SOUND =". SOUND_MIX sets how loud each one is.

  STEP 5 (the day)""")
open('/home/user/src/game.html','w',encoding='utf8').write(t);print(len(t))
