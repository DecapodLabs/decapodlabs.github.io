"""Conform captured v5 plates and two render negatives to the assembly EDL."""
from functools import lru_cache
from pathlib import Path
import csv
import json
import os
import subprocess as sp
import sys

from PIL import Image, ImageDraw, ImageFont

out = Path(os.environ['O'])
full = sys.argv[1] == 'master'
W = 3840 if full else 1280
H = W * 9 // 16
scale = W // 1280
args = ['ffmpeg','-v','error','-nostdin']
raw = ['-f','rawvideo','-pix_fmt','rgb24']
def stream(name):
    proc = sp.Popen(args+['-i',str(out/(name+'.mov')),'-vf',f'scale={W}:{H}:flags=lanczos',*raw,'-'],stdout=sp.PIPE)
    try:
        while block := proc.stdout.read(W*H*3):
            yield Image.frombytes('RGB',(W,H),block)
    finally:
        proc.stdout.close()
        if proc.wait():
            raise RuntimeError(name)

main = stream('picture' if full else 'preview')
before, after = stream('original'), stream('pinned')
codec = ['-c:v','prores_ks','-profile:v','3','-pix_fmt','yuv422p10le','-c:a','pcm_s24le'] if full else [
    '-c:v','libx264','-crf','16','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k']
dest = out/('Twelve-Frames-4K60.mov' if full else 'review.mp4')
enc = sp.Popen(args+['-y',*raw,'-s',f'{W}x{H}','-r','60','-i','-','-f','f32le','-ar','48000','-ac','2',
    '-i',str(out/'final.raw'),'-vf','scale=out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709',
    '-color_trc','bt709',*codec,str(dest)],stdin=sp.PIPE)
ink = Image.new('RGB',(W,H),'#070b13')
positions = {i:(x,y) for i,x,y in json.loads((out/'input.json').read_text())['edit']}
for i in range(1,1891):
    positions.setdefault(i,positions[i-1])

@lru_cache(6)
def plate(name):
    return Image.open(out/(name+'.png')).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)

@lru_cache(None)
def font(size,index):
    return ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc',size*scale,index=index)

def ease(a,b,t):
    v = min(1,max(0,(t-a)/(b-a)))
    return v*v*(3-2*v)

def text(im,words,x,y,size,alpha=1,col='#edf6ff',index=0,anchor='mm'):
    if alpha<=0:
        return
    draw = ImageDraw.Draw(im,'RGBA')
    color = tuple(bytes.fromhex(col[1:]))+(int(255*alpha),)
    draw.text((x*scale,y*scale),words,anchor=anchor,font=font(size,index),fill=color,
              stroke_width=scale,stroke_fill=(3,9,19,int(145*alpha)))

def reframe(im,z,x,y):
    if z==1:
        return im
    return im.transform((W,H),Image.Transform.AFFINE,(1/z,0,x*scale-W/(2*z),0,1/z,y*scale-H/(2*z)),
                        Image.Resampling.BICUBIC)

def mix(a,b,v):
    return b if v>=1 else a if v<=0 else Image.blend(a,b,v)

def pointer(name,i):
    # Headless screenshots omit the OS pointer. Only use real event coordinates.
    im=plate(name).copy()
    x,y=positions[i]
    poly=[(scale*(x+u),scale*(y+v)) for u,v in [(0,0),(1,21),(6,16),(10,24),(14,22),(10,14),(18,14)]]
    ImageDraw.Draw(im).polygon(poly,fill='#f3faff',outline='#030912',width=scale)
    return im

def comparison(im,i):
    t=i%120
    # The reference tick stays at beat three on both passes.
    d=ImageDraw.Draw(im,'RGBA')
    d.rectangle((0,562*scale,W,H),fill=(6,11,19,231))
    d.line((160*scale,635*scale,1120*scale,635*scale),fill='#70839e',width=scale)
    for j in range(5):
        x=(160+240*j)*scale
        d.line((x,624*scale,x,646*scale),fill='#c0d1df',width=2*scale)
    x=(160+8*t)*scale
    d.line((x,618*scale,x,652*scale),fill='#45d3c5',width=4*scale)
    strike=60 if i<2280 else 72
    if i>=2280:
        d.ellipse((634*scale,629*scale,646*scale,641*scale),outline='#c5ccda',width=2*scale)
        text(im,'180',640,676,20,1,'#c5ccda',10)
    if t>=strike:
        x=(160+8*strike)*scale
        d.ellipse((x-6*scale,629*scale,x+6*scale,641*scale),fill='#ffcf89')
        text(im,str(strike+120),x/scale,676,20,1,'#ffcf89',10)
    text(im,'Original' if i<2280 else '+12 frames',160,596,27,1,'#f6fafc',10,'lm')
    text(im,'60 fps',1120,596,20,1,'#a7b9ce',0,'rm')
    return im

brand=Image.open(out/'brand.png').convert('RGB')
brand=brand.resize((404*scale,round(404*scale*brand.height/brand.width)),Image.Resampling.LANCZOS)
end=ink.copy()
end.paste(brand,((W-brand.width)//2,214*scale))
text(end,'Darkmatter v5.0.0',640,337,56,1,index=10)
text(end,'See what your agents built.',640,416,32)
text(end,'decapodlabs.ai/darkmatter/',640,525,23,1,'#45d3c5')
edl=list(csv.reader((out/'final.csv').open()))
assert len(edl)==2880
for i,(row,im) in enumerate(zip(edl,main,strict=True)):
    frame,clock,cut=map(int,row[:3])
    assert (frame,clock)==(i,i*800)
    if i<72:
        im=pointer('live' if i<63 else 'hover',i)
    elif i<144:
        a=ease(81,145,i)
        p=reframe(plate('picked'),1+7*a,640-26*a,360+130*a)
        im=mix(p,im,ease(114,143,i))
    elif 290<i<550:
        text(im,'One cue moved twelve frames.',640,594,43,min(ease(300,334,i),1-ease(496,532,i)))
    elif 600<=i<960:
        text(im,'What moved with it?',640,600,45,min(ease(662,698,i),1-ease(904,946,i)))
    elif cut in (2,3):
        name='picked' if i<1018 else 'nearHover' if i<1026 else 'near' if i<1124 else 'grid3Hover'
        im=pointer(name,i)
    elif cut==4:
        p=pointer('grid3' if i<1763 else 'codeHover',i)
        v=ease(1566,1618,i)*(1-ease(1664,1716,i))
        p=reframe(p,1+.46*v,640-160*v,360+41*v)
        im=mix(im,p,ease(1524,1562,i))
    elif cut==5:
        im=pointer('code' if i<1806 else 'cueHover',i)
    elif cut==6 and i<1871:
        im=pointer('cue' if i<1839 else 'strike' if i<1867 else 'diffHover',i)
    elif 1871<=i<1960:
        # Only show the changed lines. The uncropped diff includes private contact data.
        im=reframe(plate('history'),2.6,554,450)
    elif 1960<=i<2160:
        draw=ImageDraw.Draw(im,'RGBA')
        draw.rectangle((0,553*scale,W,H),fill=(6,11,19,218))
        text(im,'The camera.' if i<2040 else 'The note.',640,620,46)
    elif cut in (7,8):
        im=comparison(next(before if cut==7 else after),i)
    elif cut==6:
        im=reframe(plate('strike'),2.12,583,236)
        ImageDraw.Draw(im,'RGBA').rectangle((0,528*scale,W,H),fill=(6,11,19,241))
        text(im,'You’re looking at the code behind this film.',640,610,37)
    elif i>=2616:
        im=mix(im,plate('live'),ease(2616,2650,i))
        im=mix(im,end,ease(2670,2702,i))
    enc.stdin.write(im.tobytes())
    if i%240==0:
        print(i,flush=True)
enc.stdin.close()
assert next(before,None) is None and next(after,None) is None
assert enc.wait()==0
