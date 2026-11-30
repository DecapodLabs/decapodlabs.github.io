#!/usr/bin/env python3
"""Create the social card and favicon from the verified Decapod avatar."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
A = ROOT / "assets"
avatar = Image.open(A / "mascot-github-avatar.png").convert("RGBA")
assert avatar.size == (1024, 1024)
assert avatar.getchannel("A").getextrema() == (0, 255)
avatar.resize((128,128),Image.Resampling.LANCZOS).save(A/"favicon.png",optimize=True)

card=Image.new("RGB",(1200,630),(255,248,239))
draw=ImageDraw.Draw(card)
draw.rounded_rectangle((47,47,1153,583),radius=39,fill=(255,253,248),outline=(235,211,198),width=2)
bold="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
reg="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
def f(path,size):return ImageFont.truetype(path,size)
draw.text((105,104),"DECAPOD LABS",font=f(bold,36),fill=(27,19,26))
draw.rounded_rectangle((105,167,276,205),radius=18,fill=(255,229,211))
draw.text((123,172),"HARNESS AI",font=f(bold,17),fill=(228,77,48))
draw.text((100,260),"Your ideas.",font=f(bold,71),fill=(22,21,25))
draw.text((100,350),"Your agents.",font=f(bold,71),fill=(237,84,55))
draw.text((104,477),"METACOGNITION · PERSISTENT STATE · PROOF",font=f(bold,18),fill=(89,93,91))
small=avatar.resize((370,370),Image.Resampling.LANCZOS)
card.paste(small,(760,175),small)
card.save(A/"social-preview.png",optimize=True)
print("Favicon and Open Graph art generated from pinned mascot.")


# Essay-specific Open Graph / X preview images.
# These use the website's existing mascot, colors, and fonts; all text is baked
# into the PNG for consistent rendering by social unfurlers.
def render_essay_card(slug: str, lines: tuple[str, ...], accent_line: int, subtitle: str) -> None:
    image = Image.new("RGB", (1200, 630), (255, 249, 240))
    ink = (23, 19, 26)
    coral = (240, 91, 55)
    muted = (88, 71, 80)
    ink_line = (225, 210, 199)
    d = ImageDraw.Draw(image)

    d.rounded_rectangle((45, 45, 1155, 585), radius=34,
                        fill=(255, 253, 250), outline=ink_line, width=2)
    d.rounded_rectangle((45, 45, 1155, 58), radius=6, fill=coral)

    d.text((100, 93), "DECAPOD LABS", font=f(bold, 26), fill=ink)
    d.text((100, 163), "FOUNDER ESSAY", font=f(bold, 15), fill=coral)
    d.line((100, 199, 711, 199), fill=ink_line, width=2)

    # Carry the existing mascot art across both essays without adding a logo.
    d.ellipse((810, 167, 1110, 467), fill=(255, 236, 214))
    d.ellipse((831, 188, 1089, 446), outline=(246, 160, 129), width=3)
    mascot = avatar.resize((312, 312), Image.Resampling.LANCZOS)
    image.paste(mascot, (806, 170), mascot)

    positions = (225, 318) if len(lines) == 2 else (220, 312, 404)
    sizes = (74, 78) if len(lines) == 2 else (63, 64, 72)
    for index, (line, y, font_size) in enumerate(zip(lines, positions, sizes)):
        d.text((100, y), line, font=f(bold, font_size),
               fill=coral if index == accent_line else ink)
    d.text((102, 448 if len(lines) == 2 else 507),
           subtitle, font=f(reg, 20), fill=muted)
    d.line((100, 541, 714, 541), fill=(231, 220, 212), width=1)
    d.text((102, 553), "ALEX H. RABER    /    NOV 2026",
           font=f(bold, 13), fill=muted)

    destination = A / f"{slug}-social.png"
    image.save(destination, format="PNG", optimize=True)
    with Image.open(destination) as result:
        assert result.size == (1200, 630) and result.format == "PNG"
    assert destination.stat().st_size > 10000
    print(f"Rendered {destination.name} for article social cards.")


render_essay_card(
    "tbop", ("THE BURDEN", "OF PROOF."), 1,
    "The agent carries the burden of completion."
)
render_essay_card(
    "tecr", ("THE END OF", "CONTINUOUS", "REWORK."), 2,
    "Stop re-explaining what the project knows."
)

# Render the companion founder-essay bookplates after the existing brand exports.
# This deliberately replaces the prior oversized mascot cards.
import runpy
runpy.run_path(str(ROOT / "scripts" / "render-essay-bookplates.py"), run_name="__main__")
