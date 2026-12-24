"""Conform captured v5 plates and two render negatives to the assembly EDL."""
from functools import lru_cache
from pathlib import Path
import csv
import hashlib
import json
import os
import subprocess as sp
import sys

from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parents[2]
EXPECTED_LOGO_B_SHA256 = "59ffd1daee89d8270555c06643f3856a895a184ef1f11f14cc3adce95464e640"
EXPECTED_DARKMATTER_MARK_SHA256 = "27f9e43880caf9e19b7cadd11bef0643f2b80272a964ca2cc43ef6ebfce779e5"


def _verify_canonical_asset(rel_path: str, expected_sha256: str) -> Path:
    path = REPO_ROOT / rel_path
    if not path.is_file():
        raise FileNotFoundError(f"Canonical brand asset missing: {rel_path}")
    actual = hashlib.sha256(path.read_bytes()).hexdigest()
    if actual != expected_sha256:
        raise ValueError(
            f"Canonical brand asset SHA-256 mismatch for {rel_path}: "
            f"expected {expected_sha256}, got {actual}"
        )
    manifest_path = REPO_ROOT / "assets" / "brand-provenance.json"
    if manifest_path.is_file():
        manifest = json.loads(manifest_path.read_text())
        entry = next((item for item in manifest.get("assets", []) if item["path"] == rel_path), None)
        if entry is None or entry["sha256"] != actual:
            raise ValueError(f"Manifest provenance mismatch for {rel_path}")
    return path


def _load_font(size: int, index: int, scale: int) -> ImageFont.FreeTypeFont:
    mac_font = Path("/System/Library/Fonts/HelveticaNeue.ttc")
    if mac_font.is_file():
        return ImageFont.truetype(str(mac_font), size * scale, index=index)
    fallback = REPO_ROOT / "assets" / "fonts" / ("Lato-Heavy.ttf" if index >= 10 else "Lato-Regular.ttf")
    return ImageFont.truetype(str(fallback), size * scale)


def build_end_card(width: int, height: int, scale: int) -> Image.Image:
    """Build the Darkmatter closing end card from verified canonical Decapod Labs assets."""
    logo_path = _verify_canonical_asset("assets/logo-b.png", EXPECTED_LOGO_B_SHA256)
    mark_path = _verify_canonical_asset("assets/icons/darkmatter-mark.png", EXPECTED_DARKMATTER_MARK_SHA256)

    end = Image.new("RGBA", (width, height), (7, 11, 19, 255))

    # Official Darkmatter mark centered above the title lockup inside a machined squircle frame.
    mark = Image.open(mark_path).convert("RGBA")
    mark_size = 92 * scale
    mark_scaled = mark.resize((mark_size, mark_size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (mark_size, mark_size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, mark_size - 1, mark_size - 1), radius=22 * scale, fill=255
    )
    mark_x = (width - mark_size) // 2
    mark_y = 134 * scale
    end.paste(mark_scaled, (mark_x, mark_y), mask)
    ImageDraw.Draw(end, "RGBA").rounded_rectangle(
        (mark_x, mark_y, mark_x + mark_size - 1, mark_y + mark_size - 1),
        radius=22 * scale,
        outline=(56, 189, 248, 88),
        width=max(1, scale),
    )

    # Official Decapod Labs dark-surface wordmark (logo-b.png) preserving exact aspect ratio.
    raw_logo = Image.open(logo_path).convert("RGBA")
    logo_bbox = raw_logo.getchannel("A").getbbox()
    assert logo_bbox is not None
    logo_cropped = raw_logo.crop(logo_bbox)
    logo_w = 248 * scale
    logo_h = round(logo_cropped.height * logo_w / logo_cropped.width)
    logo_scaled = logo_cropped.resize((logo_w, logo_h), Image.Resampling.LANCZOS)
    end.alpha_composite(logo_scaled, ((width - logo_w) // 2, 540 * scale))

    draw = ImageDraw.Draw(end, "RGBA")
    draw.line(
        [(width // 2 - 28 * scale, 514 * scale), (width // 2 + 28 * scale, 514 * scale)],
        fill=(56, 189, 248, 150),
        width=max(1, scale),
    )

    def draw_centered(words: str, y: int, size: int, col: str = "#edf6ff", index: int = 0) -> None:
        color = tuple(bytes.fromhex(col[1:])) + (255,)
        draw.text(
            (640 * scale, y * scale),
            words,
            anchor="mm",
            font=_load_font(size, index, scale),
            fill=color,
            stroke_width=scale,
            stroke_fill=(3, 9, 19, 145),
        )

    draw_centered("Darkmatter v5.0.0", 296, 56, index=10)
    draw_centered("See what your agents built.", 374, 32)
    draw_centered("decapodlabs.ai/darkmatter/", 456, 23, col="#38bdf8")
    return end.convert("RGB")


def main() -> None:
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

    main_stream = stream('picture' if full else 'preview')
    before, after = stream('original'), stream('pinned')
    codec = ['-c:v','prores_ks','-profile:v','3','-pix_fmt','yuv422p10le','-c:a','pcm_s24le'] if full else [
        '-c:v','libx264','-crf','16','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k']
    dest = out/('Twelve-Frames-4K60.mov' if full else 'review.mp4')
    enc = sp.Popen(args+['-y',*raw,'-s',f'{W}x{H}','-r','60','-i','-','-f','f32le','-ar','48000','-ac','2',
        '-i',str(out/'final.raw'),'-vf','scale=out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709',
        '-color_trc','bt709',*codec,str(dest)],stdin=sp.PIPE)
    positions = {i:(x,y) for i,x,y in json.loads((out/'input.json').read_text())['edit']}
    for i in range(1,1891):
        positions.setdefault(i,positions[i-1])

    @lru_cache(6)
    def plate(name):
        return Image.open(out/(name+'.png')).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)

    @lru_cache(None)
    def font(size,index):
        return _load_font(size, index, scale)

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

    end = build_end_card(W, H, scale)
    edl=list(csv.reader((out/'final.csv').open()))
    assert len(edl)==2880
    for i,(row,im) in enumerate(zip(edl,main_stream,strict=True)):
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


if __name__ == '__main__':
    main()
