"""Makes a plain picture look like an old print: brown, soft, grainy, scratched, with a cream border.
The picture area is 720 x 480, 30 pixels from the left and the top: the ending in js/game.js counts on that."""
import random,sys
from PIL import Image,ImageDraw,ImageFilter,ImageOps
im=Image.open(sys.argv[1]).convert('L').resize((720,480),Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.7))
im=ImageOps.autocontrast(im,cutoff=1)
im=ImageOps.colorize(im,'#2c160a','#fbeccb','#a87a4c')
random.seed(4)
noise=Image.effect_noise((720,480),38).convert('RGB')
im=Image.blend(im,noise,0.1)
d=ImageDraw.Draw(im,'RGBA')
for _ in range(26):
    x,y=random.random()*720,random.random()*480
    d.line((x,y,x+random.uniform(-6,6),y+random.uniform(10,34)),fill=(255,244,220,80))
d.line((598,0,576,480),fill=(255,244,220,150),width=1)
edge=Image.new('L',(720,480),0);ImageDraw.Draw(edge).ellipse((-140,-120,860,600),fill=255)
im=Image.composite(im,Image.blend(im,Image.new('RGB',im.size,'#4a2a14'),0.45),edge.filter(ImageFilter.GaussianBlur(70)))
card=Image.new('RGB',(780,560),'#f3e8ce');card.paste(im,(30,30));card.save(sys.argv[2],quality=86)
