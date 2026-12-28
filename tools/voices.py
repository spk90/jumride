# Makes the spoken lines, once, on your own computer. Nothing here runs inside the game.
#   python3 -m venv v && v/bin/pip install piper-tts numpy
#   v/bin/python tools/voices.py tools/lines.json NEPALI.onnx ENGLISH.onnx voices/talk.js
# lines.json is a list of [id, who, text]. Nepali voice: Piper "ne-google-medium", trained on OpenSLR 43 (CC BY-SA 4.0).
# English voice: Piper "en-us-libritts-high", trained on LibriTTS (CC BY 4.0). Needs ffmpeg.
# To use a real recording instead, put its mp3 (mono) in place of a line: see REAL below.
import sys,json,base64,subprocess,os
import numpy as np
from piper import PiperVoice,SynthesisConfig
LINES,NE,EN,OUT=sys.argv[1:5]
REAL=os.path.join(os.path.dirname(OUT) or '.','real')          # voices/real/<id>.mp3 always wins
ne=PiperVoice.load(NE);en=PiperVoice.load(EN)
def say(v,t,sp,slow,var=.6):
    c=SynthesisConfig(speaker_id=sp,length_scale=slow,noise_scale=var)
    gap=np.zeros(int(v.config.sample_rate*.16),np.float32);o=[]
    for x in v.synthesize(t,c):o+=[x.audio_float_array,gap]
    a=np.concatenate(o);k=np.flatnonzero(np.abs(a)>.01);a=a[max(0,k[0]-400):k[-1]+1500] if len(k) else a
    return a/max(.05,np.abs(a).max())*.8
def run(a,sr,flt,rate=22050,enc=None):
    r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-af',flt,'-ar',str(rate),'-ac','1']+(enc or ['-f','f32le'])+['-'],input=a.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True).stdout
    return r if enc else np.frombuffer(r,'<f4')
MP3=['-c:a','libmp3lame','-b:a','40k','-f','mp3']
def shift(sr,k,slow=1.0):                                       # lower (or raise) a voice, keep its pace
    return f'asetrate={int(sr*k)},aresample=22050,atempo={slow/k:.4f}'
WARM='highpass=f=90,acompressor=threshold=-18dB:ratio=3:attack=5:release=80,alimiter=limit=0.85'
WHO={ # who: (speaker, how high, pace)
 'momo':(8,.97,1.0),'grandpa':(16,.63,.86),'host':(14,.9,.95),'you':(12,.78,.95),'monk':(7,.68,.9)}
out={};bits=[];sr=ne.config.sample_rate;n=0
for id_,who,text in json.load(open(LINES)):
    p=os.path.join(REAL,id_+'.mp3')
    if os.path.exists(p):out[id_]=open(p,'rb').read();continue
    if who=='trekker':
        for tag,sp in(('m',20),('f',100)):out[id_+tag]=run(say(en,text,sp,1.0),en.config.sample_rate,WARM,enc=MP3)
        continue
    if who in WHO:
        sp,k,pace=WHO[who];a=say(ne,text,sp,1.0);out[id_]=run(a,sr,shift(sr,k,pace)+','+WARM,enc=MP3);continue
    if who=='kid':
        for tag,sp in(('m',2),('f',11)):out[id_+tag]=run(say(ne,text,sp,1.0),sr,shift(sr,1.22,1.05)+','+WARM,enc=MP3)
        continue
    for tag,sp,k in(('f',[1,3,4,5,9,10,13][n%7],1.0),('m',[0,6,12,17,15][n%5],[.7,.76,.73][n%3])):
        a=say(ne,text,sp,.96);out[id_+tag]=run(a,sr,shift(sr,k)+','+WARM,enc=MP3)
    n+=1
# the sound of a busy street: many of them at once, softened, so you hear people and not words
rs=np.random.RandomState(4);L=22050*21;mix=np.zeros(L+22050*8,np.float32);T=[t for _,w,t in json.load(open(LINES)) if w not in('trekker','you','kid')]
for i in range(74):
    k=[1,1,.98,.72,.76,.7,1.15][rs.randint(7)];a=run(say(ne,T[rs.randint(len(T))],rs.randint(18),.95+rs.rand()*.2,.8),sr,shift(sr,k)+',lowpass=f=%d'%(1100+rs.randint(1500)))
    s=rs.randint(L);mix[s:s+len(a)]+=a[:len(mix)-s]*(.25+rs.rand()*.75)
mix[:len(mix)-L]+=mix[L:];mix=mix[:L]                             # the end runs into the beginning, so it loops
out['crowd']=run(mix/np.abs(mix).max()*.8,22050,'aecho=0.8:0.5:60|110:0.25|0.18,volume=0.9',enc=MP3)
open(OUT,'w').write('MAP("voices",{\n'+',\n'.join(json.dumps(k)+':"'+base64.b64encode(v).decode()+'"' for k,v in out.items())+'\n});\n')
print(len(out),'clips',round(os.path.getsize(OUT)/1e6,2),'MB')
