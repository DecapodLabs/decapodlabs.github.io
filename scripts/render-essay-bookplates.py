#!/usr/bin/env python3
"""Render site-owned, botanical-editorial Open Graph covers for founder essays.

Uses only Pillow and DejaVu fonts already installed in the existing media job.
All motifs are deterministic vector/ink shapes, with no runtime image API.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from math import cos, sin, pi
import random

ASSETS = Path(__file__).resolve().parents[1] / "assets"
SIZE = (1200, 630)
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def render(slug, title_lines, font_size, accent):
    rng = random.Random(99)
    background = (250, 247, 241)
    ink = (39, 36, 32)
    image = Image.new("RGB", SIZE, background)
    d = ImageDraw.Draw(image)

    # Warm printed paper, with very subtle deterministic grain.
    for _ in range(13000):
        xy = (rng.randrange(1200), rng.randrange(630))
        d.point(xy, fill=rng.choice([(237, 233, 226), (244, 240, 233), (248, 244, 237)]))

    def line(points, color, width=2):
        d.line(points, fill=color, width=width, joint="curve")

    d.rounded_rectangle((30, 25, 1170, 605), radius=19, outline=accent, width=2)
    d.rounded_rectangle((38, 33, 1162, 597), radius=12,
                        outline=(197, 186, 165), width=1)

    for x, y in ((55, 50), (1145, 50), (55, 580), (1145, 580)):
        d.ellipse((x-16, y-16, x+16, y+16), outline=(206, 192, 175), width=1)

    def botanical(flip):
        def xy(x, y):
            return (1200-x, 630-y) if flip else (x, y)

        stem = [(46, 150), (88, 159), (123, 177), (163, 198), (212, 226), (261, 266)]
        line([xy(x, y) for x, y in stem], (124, 116, 98))

        leaves = ((82, 160, -68, 1), (115, 174, 65, 1),
                  (145, 190, -52, 1.05), (175, 212, 64, 1),
                  (209, 229, -46, .95), (235, 250, 54, .8))
        for x, y, angle, scale in leaves:
            theta = angle * pi / 180
            axis = (cos(theta), sin(theta))
            perp = (-axis[1], axis[0])
            rx, ry = 29*scale, 11*scale
            tip = (x + axis[0]*rx, y + axis[1]*rx)
            mid = (x + axis[0]*rx*.58, y + axis[1]*rx*.58)
            poly = ((x, y),
                    (mid[0] + perp[0]*ry, mid[1] + perp[1]*ry),
                    tip,
                    (mid[0] - perp[0]*ry, mid[1] - perp[1]*ry))
            d.polygon([xy(*p) for p in poly],
                      fill=(231, 226, 209), outline=(133, 126, 106), width=1)
            line([xy(x, y), xy(*tip)], (155, 143, 126), 1)
            for j in (.45, .65):
                p = (x + axis[0]*rx*j, y + axis[1]*rx*j)
                a = (p[0] + perp[0]*ry*(1-j)*.8, p[1] + perp[1]*ry*(1-j)*.8)
                b = (p[0] - perp[0]*ry*(1-j)*.8, p[1] - perp[1]*ry*(1-j)*.8)
                line([xy(*a), xy(*b)], (187, 174, 153), 1)

        x, y = 60, 130
        for i in range(5):
            angle = 2*pi*i/5
            px, py = x + 14*cos(angle), y + 14*sin(angle)
            a, b = xy(px-10, py-7), xy(px+10, py+7)
            d.ellipse((min(a[0],b[0]), min(a[1],b[1]),
                       max(a[0],b[0]), max(a[1],b[1])),
                      fill=(249, 244, 225), outline=(154, 132, 104), width=1)
        x, y = xy(x, y)
        d.ellipse((x-4, y-4, x+4, y+4), fill=(195, 130, 71))

    botanical(False)
    botanical(True)

    def font(path, size):
        return ImageFont.truetype(path, size)

    def center(text, y, face, fill=ink):
        box = d.textbbox((0, 0), text, font=face)
        d.text((600-(box[2]-box[0])/2, y), text, font=face, fill=fill)

    center("DECAPOD LABS", 64, font(SANS, 18))
    line([(478,102),(722,102)], (183, 173, 158), 1)

    # Small engraved crab crest. A bookplate, not a mascot advertisement.
    cx, cy = 600, 163
    d.ellipse((cx-36,cy-16,cx+36,cy+20), outline=accent, width=2)
    for x in (-1,1):
        ex = cx + 23*x
        line([(ex,cy-13),(ex+33*x,cy-33),(ex+46*x,cy-26)], accent, 3)
        d.arc((cx+33*x-(44 if x<0 else 0), cy-72,
               cx+77*x+(0 if x<0 else 0), cy-29) if x>0 else
              (cx-77,cy-72,cx-33,cy-29),
              250 if x>0 else 10, 530 if x>0 else 290, fill=accent, width=3)
        for i in range(3):
            x0 = cx + x*(26-i*3)
            y0 = cy-5+i*9
            line([(x0,y0),(x0+28*x,y0+5),(x0+42*x,y0+16)], accent, 2)
    d.ellipse((cx-9,cy-7,cx-5,cy-3), fill=accent)
    d.ellipse((cx+5,cy-7,cx+9,cy-3), fill=accent)

    y_title = 227 if len(title_lines) == 2 else 212
    for i, text in enumerate(title_lines):
        center(text, y_title+i*(font_size+8), font(SERIF, font_size))
    y_rule = y_title+len(title_lines)*(font_size+8)+18
    line([(477,y_rule),(560,y_rule)], accent, 2)
    d.ellipse((592,y_rule-5,608,y_rule+11), outline=accent, width=1)
    line([(640,y_rule),(723,y_rule)], accent, 2)

    line([(102,555),(1098,555)], (187,175,159), 1)
    d.text((102,563), "ALEX H. RABER", font=font(SANS,13), fill=(101,89,80))
    date = "NOVEMBER 2026"
    box = d.textbbox((0,0), date, font=font(SANS,13))
    d.text((1098-(box[2]-box[0]),563),date,
           font=font(SANS,13),fill=(101,89,80))

    path = ASSETS / f"{slug}-social.png"
    image.save(path, format="PNG", optimize=True)
    with Image.open(path) as saved:
        assert saved.format == "PNG" and saved.size == (1200,630)
    assert path.stat().st_size > 10000
    print(f"Rendered editorial social cover: {path.name}")


if __name__ == "__main__":
    render("tbop", ("The Burden of", "Proof"), 73, (187,92,47))
    render("tecr", ("The End of", "Continuous Rework"), 65, (112,122,79))
