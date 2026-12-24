#!/usr/bin/env python3
"""Reproducible editorial social covers for Decapod Labs founder essays.

The official Decapod wordmark and the exact crab mascot used on the Clack
homepage are imported from this repository. Do not draw or invent substitutes.
Requires Pillow and CairoSVG, already installed in site-bootstrap.yml.
"""
import hashlib
from io import BytesIO
from math import cos, pi, sin
from pathlib import Path
import random

from PIL import Image, ImageDraw, ImageFont
try:
    import cairosvg
except OSError:
    cairosvg = None

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
CANVAS = (1200, 630)
SERIF_CANDIDATES = (
    Path("/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"),
    Path("/System/Library/Fonts/Supplemental/Georgia.ttf"),
    Path("/System/Library/Fonts/Supplemental/Times New Roman.ttf"),
)
SANS_CANDIDATES = (
    Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
    ASSETS / "fonts" / "Lato-Regular.ttf",
    Path("/System/Library/Fonts/Supplemental/Arial.ttf"),
)

LOGO = ASSETS / "logo-a.png"  # Official high-contrast wordmark on light paper
EXPECTED_LOGO_A_SHA256 = "d8709478c718a204e8e35bd989709b856077c52b7256b472677fbe8ea6b74499"
CLACK_MASCOT = ASSETS / "mascot.svg"  # Exact asset used by /clack/index.html


def _resolve_font(candidates):
    for candidate in candidates:
        if candidate.is_file():
            return str(candidate)
    raise SystemExit(f"Required font missing; checked: {[str(c) for c in candidates]}")


SERIF = _resolve_font(SERIF_CANDIDATES)
SANS = _resolve_font(SANS_CANDIDATES)


def font(path, size):
    return ImageFont.truetype(path, size)


def draw_garden(draw, flip=False):
    """Botanical corner tracery, subordinate to the original brand artwork."""
    olive = (137, 140, 107)
    olive_light = (205, 212, 184)
    stem = [(40, 116), (78, 134), (110, 155), (155, 173),
            (194, 206), (241, 230)]

    def transform(pt):
        x, y = pt
        return (1200 - x, 630 - y) if flip else (x, y)

    draw.line([transform(p) for p in stem], fill=olive, width=2, joint="curve")
    leaves = (
        (77, 137, -65, 1.0),
        (105, 151, 64, 1.1),
        (145, 172, -58, 1.0),
        (179, 194, 67, .95),
        (211, 215, -48, .8),
    )
    for x, y, angle, size in leaves:
        a = angle * pi / 180
        axis = (cos(a), sin(a))
        perpendicular = (-axis[1], axis[0])
        length, spread = 33 * size, 13 * size
        tip = (x + axis[0]*length, y + axis[1]*length)
        middle = (x + axis[0]*length*.57, y + axis[1]*length*.57)
        points = [
            (x, y),
            (middle[0] + perpendicular[0]*spread,
             middle[1] + perpendicular[1]*spread),
            tip,
            (middle[0] - perpendicular[0]*spread,
             middle[1] - perpendicular[1]*spread),
        ]
        draw.polygon([transform(p) for p in points],
                     fill=(229, 230, 212), outline=olive)
        draw.line([transform((x, y)), transform(tip)], fill=olive_light, width=1)

    def blossom(x, y):
        for i in range(5):
            a = i * 2 * pi / 5
            cx, cy = x + 18*cos(a), y + 18*sin(a)
            p, q = transform((cx-11, cy-8)), transform((cx+11, cy+8))
            draw.ellipse((min(p[0],q[0]), min(p[1],q[1]),
                          max(p[0],q[0]), max(p[1],q[1])),
                         fill=(253, 248, 230), outline=(173, 153, 122), width=1)
        cx, cy = transform((x, y))
        draw.ellipse((cx-5, cy-5, cx+5, cy+5), fill=(186, 116, 65))

    blossom(65, 112)


def official_art():
    actual_sha = hashlib.sha256(LOGO.read_bytes()).hexdigest()
    assert actual_sha == EXPECTED_LOGO_A_SHA256, f"Official logo-a.png digest mismatch: {actual_sha}"
    wordmark = Image.open(LOGO).convert("RGBA")
    bbox = wordmark.getchannel("A").getbbox()
    assert bbox is not None, "Official wordmark has no opaque pixels"
    wordmark = wordmark.crop(bbox)
    wordmark.thumbnail((290, 86), Image.Resampling.LANCZOS)

    if cairosvg is not None:
        svg_bytes = CLACK_MASCOT.read_bytes()
        mascot_png = cairosvg.svg2png(bytestring=svg_bytes, output_width=180,
                                     output_height=150)
        mascot = Image.open(BytesIO(mascot_png)).convert("RGBA")
    else:
        mascot = Image.open(ASSETS / "mascot.png").convert("RGBA")
    bbox = mascot.getchannel("A").getbbox()
    assert bbox is not None, "Official Clack mascot has no opaque pixels"
    mascot = mascot.crop(bbox)
    mascot.thumbnail((134, 114), Image.Resampling.LANCZOS)
    return wordmark, mascot


def render(slug, title_lines, font_sizes, accent, wordmark, mascot):
    rng = random.Random(397)
    ink = (34, 29, 29)
    canvas = Image.new("RGB", CANVAS, (251, 248, 241))
    draw = ImageDraw.Draw(canvas)

    # Restrained print grain and double bookplate rule.
    for _ in range(9000):
        x, y = rng.randrange(1200), rng.randrange(630)
        draw.point((x, y), fill=rng.choice([(246,242,234), (240,236,225)]))
    draw.rounded_rectangle((31, 26, 1169, 604), radius=18,
                           outline=accent, width=2)
    draw.rounded_rectangle((39, 34, 1161, 596), radius=14,
                           outline=(216, 204, 186), width=1)
    draw_garden(draw)
    draw_garden(draw, flip=True)

    # Official Decapod wordmark, with logo-a chosen for ivory background.
    canvas.paste(wordmark, ((1200-wordmark.width)//2, 61), wordmark)
    draw.line([(448, 153), (752, 153)],
              fill=(196, 181, 157), width=1)

    # Official Clack mascot: small publisher's crest, never recreated by hand.
    cx, cy = 600, 226
    draw.ellipse((cx-70, cy-67, cx+70, cy+67), fill=(250, 239, 225),
                 outline=(221, 204, 185), width=1)
    canvas.paste(mascot, (cx-mascot.width//2, cy-mascot.height//2), mascot)

    def center(text, y, fsize):
        face = font(SERIF, fsize)
        bbox = draw.textbbox((0, 0), text, font=face)
        width = bbox[2] - bbox[0]
        assert width < 1000, (slug, text, width)
        draw.text(((1200-width)//2, y), text, font=face, fill=ink)

    y_positions = (330, 418)
    for line, y, size in zip(title_lines, y_positions, font_sizes):
        center(line, y, size)

    draw.line([(492, 532), (572, 532)], fill=accent, width=2)
    draw.ellipse((593, 525, 607, 539), outline=accent, width=2)
    draw.line([(628, 532), (708, 532)], fill=accent, width=2)
    draw.text((98, 562), "FOUNDER ESSAY", font=font(SANS, 12),
              fill=(94, 81, 74))
    date = "ALEX H. RABER  /  NOVEMBER 2026"
    face = font(SANS, 12)
    w = draw.textbbox((0, 0), date, font=face)[2]
    draw.text((1102-w, 562), date, font=face,
              fill=(94, 81, 74))

    destination = ASSETS / (slug + "-social.png")
    canvas.save(destination, format="PNG", optimize=True)
    with Image.open(destination) as im:
        assert im.format == "PNG" and im.size == CANVAS
    assert destination.stat().st_size > 10000
    print("Rendered official-brand essay preview:", destination.name)


if __name__ == "__main__":
    wordmark, mascot = official_art()
    render("tbop", ("The Burden of", "Proof"), (73, 88),
           (187, 92, 47), wordmark, mascot)
    render("tecr", ("The End of", "Continuous Rework"), (74, 65),
           (113, 125, 81), wordmark, mascot)
