# Packs the game into one HTML file that opens with a double click: python3 -I tools/one_file.py OUT.html
import re,sys,os,base64,glob
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');rd=lambda p:open(os.path.join(R,p),encoding='utf8').read()
h=rd('index.html');esc=lambda s:s.replace('</script','<\\/script')
maps=''.join(rd(os.path.relpath(p,R)) for p in sorted(glob.glob(os.path.join(R,'maps/**/*.js'),recursive=True)))+rd('voices/talk.js')
g=rd('js/game.js')
for p in glob.glob(os.path.join(R,'maps/*.jpg')):g=g.replace("'maps/"+os.path.basename(p)+"'","'data:image/jpeg;base64,"+base64.b64encode(open(p,'rb').read()).decode()+"'")
PH='data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(R,'maps/photo.jpg'),'rb').read()).decode();h=h.replace('"maps/photo.jpg"','"'+PH+'"')
for f,s in(('js/cover.js',rd('js/cover.js')),('js/three.js',rd('js/three.js')),('js/hero.js',rd('js/hero.js')),('js/clouds.js',rd('js/clouds.js')),('js/town.js',rd('js/town.js')),('js/game.js','window.ONE_FILE=true;\n'+maps+g)):
    tag='<script src="%s"></script>'%f;assert tag in h;h=h.replace(tag,'<script>\n'+esc(s)+'\n</script>')
open(sys.argv[1],'w',encoding='utf8').write(h);print(len(h))
